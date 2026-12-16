// O acesso pelo celular: uma segunda porta, sempre com senha, que só o Tailscale alcança.
// O Tailscale liga os aparelhos da mesma conta por um caminho privado; nada fica aberto na internet.
import { execFile } from "node:child_process";
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { PORTA } from "../config/endereco.js";
import { erro, gravar, RAIZ } from "./comum.js";

export const PORTA_CELULAR = PORTA + 1;
const ARQUIVO = path.join(RAIZ, ".estado/celular.json"),
  DIAS = 30;
const roda = promisify(execFile),
  embaralha = promisify(scrypt);
let cfg = JSON.parse(await fs.readFile(ARQUIVO, "utf8").catch(() => "null")) || {};

export const situacao = () => ({
  temSenha: !!cfg.senha,
  ligado: !!cfg.ligado,
  url: `https://${cfg.endereco}:${PORTA_CELULAR}`,
});
export const hostDoCelular = () => (cfg.ligado ? `${cfg.endereco}:${PORTA_CELULAR}` : "");

async function guardar() {
  await fs.mkdir(path.dirname(ARQUIVO), { recursive: true, mode: 0o700 });
  await gravar(ARQUIVO, JSON.stringify(cfg));
  await fs.chmod(ARQUIVO, 0o600);
}

/* ---------- senha e entrada ---------- */
export async function criarSenha(senha, repetida) {
  if (senha.length < 8) throw erro(400, "Use uma senha com 8 letras ou números, no mínimo.");
  if (senha !== repetida) throw erro(400, "As duas senhas não são iguais.");
  const sal = randomBytes(16).toString("hex");
  cfg.senha = { sal, hash: (await embaralha(senha, sal, 64)).toString("hex") };
  cfg.segredo = randomBytes(32).toString("hex"); // senha nova: todos os aparelhos precisam entrar de novo
  await guardar();
}

let erros = []; // horários das senhas erradas
export async function entrar(senha) {
  const agora = Date.now();
  erros = erros.filter((t) => agora - t < 15 * 60_000);
  if (erros.length >= 5) throw erro(429, "Muitas tentativas. Espere 15 minutos.");
  erros.push(agora); // conta antes de conferir, para tentativas ao mesmo tempo não passarem do limite
  const certa = cfg.senha && Buffer.from(cfg.senha.hash, "hex");
  if (!certa || !timingSafeEqual(certa, await embaralha(senha.slice(0, 200), cfg.senha.sal, 64)))
    throw erro(403, "Senha errada.");
  erros = [];
  const ate = String(agora + DIAS * 864e5);
  return `entrada=${ate}.${assina(ate)}; Path=/; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Strict`;
}
export const SAIR = "entrada=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict";
const assina = (t) => createHmac("sha256", cfg.segredo).update(t).digest("hex");

export function entrou(req) {
  const [, ate, marca] = (req.headers.cookie || "").match(/(?:^|; )entrada=(\d{13})\.([0-9a-f]{64})(?:;|$)/) || [];
  return !!(cfg.segredo && marca && +ate > Date.now() && timingSafeEqual(Buffer.from(marca), Buffer.from(assina(ate))));
}

/* ---------- ligar e desligar ---------- */
const tailscale = (...args) => roda("tailscale", args, { timeout: 25_000 });
export async function ligar() {
  if (!cfg.senha) throw erro(400, "Crie a senha primeiro.");
  const s = await tailscale("status", "--json").then(
    (r) => JSON.parse(r.stdout),
    () => null,
  );
  if (!s) throw erro(400, "O Tailscale não está instalado ou está desligado neste computador.");
  const endereco = (s.Self?.DNSName || "").replace(/\.$/, "");
  if (!endereco || !s.Self.Online) throw erro(502, "O Tailscale está sem conexão agora. Tente em outra rede.");
  await tailscale("serve", "--bg", `--https=${PORTA_CELULAR}`, `http://127.0.0.1:${PORTA_CELULAR}`).catch((e) => {
    console.error(e.stdout, e.stderr || e.message);
    throw erro(502, "O Tailscale não deixou ligar o endereço. Confira se o HTTPS está ativo na conta do Tailscale.");
  });
  Object.assign(cfg, { endereco, ligado: true });
  await guardar();
}
export async function desligar() {
  cfg.ligado = false; // a partir daqui a porta recusa tudo, mesmo que o Tailscale não responda
  await guardar();
  await tailscale("serve", `--https=${PORTA_CELULAR}`, "off").catch((e) => console.error(e.stderr || e.message));
}
