// O acesso pelo celular: uma segunda porta, que só o Tailscale alcança.
// O Tailscale liga os aparelhos da mesma conta por um caminho privado; nada fica aberto na internet.
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { PORTA } from "../config/endereco.js";
import { CODIGO, erro, gravar } from "./comum.js";

export const PORTA_CELULAR = PORTA + 1;
const ARQUIVO = path.join(CODIGO, ".estado/celular.json");
const roda = promisify(execFile);
const ler = async () => JSON.parse(await fs.readFile(ARQUIVO, "utf8").catch(() => "{}"));

export async function situacao() {
  const c = await ler();
  return { ligado: !!c.ligado, url: `https://${c.endereco}:${PORTA_CELULAR}` };
}
export async function hostDoCelular() {
  const c = await ler();
  return c.ligado ? `${c.endereco}:${PORTA_CELULAR}` : "";
}

async function guardar(cfg) {
  await fs.mkdir(path.dirname(ARQUIVO), { recursive: true, mode: 0o700 });
  await gravar(ARQUIVO, JSON.stringify(cfg));
  await fs.chmod(ARQUIVO, 0o600);
}

/* ---------- ligar e desligar ---------- */
const tailscale = (...args) => roda("tailscale", args, { timeout: 25_000 });
export async function ligar() {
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
  await guardar({ endereco, ligado: true });
}
export async function desligar() {
  // a partir daqui a porta recusa tudo, mesmo que o Tailscale não responda
  await guardar({ ...(await ler()), ligado: false });
  await tailscale("serve", `--https=${PORTA_CELULAR}`, "off").catch((e) => console.error(e.stderr || e.message));
}
