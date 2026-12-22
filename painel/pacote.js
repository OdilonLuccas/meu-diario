// Exportar e importar o diário num arquivo só (.meudiario), trancado.
// A chave nasce de três coisas juntas: o nome de entrada, a senha e um código de segurança que o sistema cria na
// hora de exportar e mostra uma única vez. Sem as três, o arquivo não abre (AES-256-GCM, chave pelo scrypt).
// Mexer em qualquer byte do arquivo também impede de abrir.
import { execFile } from "node:child_process";
import { createCipheriv, createDecipheriv, randomBytes, randomInt, scrypt } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { gunzipSync, gzipSync } from "node:zlib";
import { agora, DONO, erro, RAIZ } from "./comum.js";
import { ambienteRclone, rclone, SERVICOS } from "./nuvens.js";
import * as sincronia from "./sincronia.js";
import { copiaAntesDe } from "./copia-local.js";

const CABECA = "MEUDIARIO-PACOTE-1\n";
const PASTAS = ["_data", "posts", "capas", "fotos"];
// só o que é do diário: os arquivos do programa que moram nessas pastas ficam de fora
const DO_DIARIO = (pasta, f) =>
  pasta === "_data"
    ? /^[\w-]+\.json$/.test(f) && f !== "niveis.json"
    : pasta === "posts"
      ? /^[\w.-]+\.md$/.test(f)
      : /^[\w.-]+\.(jpe?g|png|webp|gif)$/i.test(f);
const MAXIMO = 200e6; // o diário aberto não passa disso
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O e 1/I, que se confundem

// O código de segurança: 16 letras e números, em 4 grupos (80 bits de acaso).
export const novoCodigo = () =>
  Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join("")).join("-");
const limpaCodigo = (c) =>
  String(c || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
// o nome entra como na tela de entrar: sem diferença de maiúsculas e acentos
const limpaNome = (n) =>
  String(n || "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const chaveDe = (nome, senha, codigo, sal) =>
  promisify(scrypt)(`${limpaNome(nome)}\0${senha}\0${limpaCodigo(codigo)}`, sal, 32, {
    N: 2 ** 16,
    r: 8,
    p: 1,
    maxmem: 128 * 2 ** 20,
  });

// Monta o arquivo trancado. Devolve { arquivo: Buffer, codigo, quantos }.
export async function exportar(nome, senha) {
  const arquivos = {};
  let quantos = 0;
  for (const pasta of PASTAS)
    for (const f of await fs.readdir(path.join(RAIZ, pasta)).catch(() => []))
      if (DO_DIARIO(pasta, f)) {
        arquivos[`${pasta}/${f}`] = (await fs.readFile(path.join(RAIZ, pasta, f))).toString("base64");
        if (pasta === "posts") quantos++;
      }
  const claro = gzipSync(Buffer.from(JSON.stringify({ versao: 1, quando: agora(), arquivos })));
  const codigo = novoCodigo(),
    sal = randomBytes(16),
    iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", await chaveDe(nome, senha, codigo, sal), iv);
  c.setAAD(Buffer.from(CABECA));
  const dado = Buffer.concat([c.update(claro), c.final()]);
  return { arquivo: Buffer.concat([Buffer.from(CABECA), sal, iv, c.getAuthTag(), dado]), codigo, quantos };
}

// Abre o arquivo. Nome, senha ou código errados (ou arquivo mexido) dão o mesmo aviso, de propósito.
async function abrir(b, nome, senha, codigo) {
  const cab = Buffer.from(CABECA);
  if (b.length < cab.length + 44 || !b.subarray(0, cab.length).equals(cab))
    throw erro(400, "Esse arquivo não é uma exportação do Meu Diário.");
  if (limpaCodigo(codigo).length !== 16) throw erro(400, "O código de segurança tem 16 letras e números.");
  const i = cab.length,
    sal = b.subarray(i, i + 16),
    iv = b.subarray(i + 16, i + 28),
    marca = b.subarray(i + 28, i + 44);
  let claro;
  try {
    const d = createDecipheriv("aes-256-gcm", await chaveDe(nome, senha, codigo, sal), iv);
    d.setAAD(cab);
    d.setAuthTag(marca);
    claro = Buffer.concat([d.update(b.subarray(i + 44)), d.final()]);
  } catch {
    throw erro(403, "Nome, senha ou código de segurança não conferem com os da exportação.");
  }
  const j = JSON.parse(gunzipSync(claro, { maxOutputLength: MAXIMO }).toString("utf8"));
  if (j?.versao !== 1 || !j.arquivos || typeof j.arquivos !== "object") throw erro(400, "Arquivo incompleto.");
  return j;
}

// Troca o diário daqui pelo do arquivo. Antes, guarda uma cópia do que existe (Cópia de segurança, "antes de importar").
// Chamar dentro da fila de gravação do diário.
export async function importar(b, nome, senha, codigo) {
  const j = await abrir(b, nome, senha, codigo);
  const novos = [];
  for (const [k, v] of Object.entries(j.arquivos)) {
    const [pasta, f, ...resto] = k.split("/");
    if (resto.length || !PASTAS.includes(pasta) || !DO_DIARIO(pasta, f) || typeof v !== "string")
      throw erro(400, "O arquivo tem algo que não é do diário. Não mudei nada.");
    novos.push([pasta, f, Buffer.from(v, "base64")]);
  }
  if (!novos.some(([p, f]) => p === "_data" && f === "site.json"))
    throw erro(400, "O arquivo está incompleto. Não mudei nada.");
  await copiaAntesDe("importar");
  for (const pasta of PASTAS) {
    await fs.mkdir(path.join(RAIZ, pasta), { recursive: true });
    for (const f of await fs.readdir(path.join(RAIZ, pasta)))
      if (DO_DIARIO(pasta, f)) await fs.rm(path.join(RAIZ, pasta, f), { force: true });
  }
  for (const [pasta, f, dado] of novos) await fs.writeFile(path.join(RAIZ, pasta, f), dado);
  return { quando: j.quando, textos: novos.filter(([p]) => p === "posts").length };
}

/* ---------- levar o arquivo pela nuvem da sincronização ----------
   As exportações ficam em MeuDiario/exportacoes, ao lado da sincronização (que só mexe em aparelhos/). */
const NOME_ARQUIVO = /^MeuDiario-\d{4}-\d{2}-\d{2}-\d{4}\.meudiario$/;
export const nomeDoArquivo = () =>
  `MeuDiario-${agora()
    .slice(0, 16)
    .replace(/[: ]/g, "-")
    .replace(/-(\d\d)-(\d\d)$/, "-$1$2")}.meudiario`;
const roda = promisify(execFile);
const rc = (...a) =>
  roda(rclone(), a, {
    env: ambienteRclone(),
    timeout: 10 * 60_000,
    maxBuffer: 3e8,
    encoding: "buffer",
    windowsHide: true,
  });

// Onde guardar: { remoto } (nuvem conectada pelo botão) ou { pasta } (pasta do OneDrive/Drive no computador).
export async function nuvemDasExportacoes() {
  if (!DONO) return null;
  const c = await sincronia.config();
  if (!c.ligada) return null;
  return c.remoto
    ? { remoto: `${c.remoto}/exportacoes`, nome: SERVICOS[c.servico]?.nome || "nuvem" }
    : c.pasta
      ? { pasta: path.join(c.pasta, "exportacoes"), nome: "pasta sincronizada" }
      : null;
}
export async function guardarNaNuvem(arquivo, nome) {
  const n = await nuvemDasExportacoes();
  if (!n) throw erro(400, "Ligue a sincronização para guardar na nuvem.");
  if (n.pasta) {
    await fs.mkdir(n.pasta, { recursive: true });
    await fs.writeFile(path.join(n.pasta, nome), arquivo);
  } else {
    const tmp = path.join(os.tmpdir(), `meudiario-${process.pid}-${nome}`);
    await fs.writeFile(tmp, arquivo, { mode: 0o600 });
    await rc("copyto", tmp, `${n.remoto}/${nome}`)
      .catch(() => {
        throw erro(502, "A nuvem não respondeu. Confira a internet e tente de novo.");
      })
      .finally(() => fs.rm(tmp, { force: true }));
  }
  return n.nome;
}
export async function exportacoesNaNuvem() {
  const n = await nuvemDasExportacoes();
  if (!n) return [];
  const nomes = n.pasta
    ? await fs.readdir(n.pasta).catch(() => [])
    : (await rc("lsf", "--files-only", n.remoto).catch(() => ({ stdout: Buffer.from("") }))).stdout
        .toString()
        .split(/\r?\n/);
  return nomes
    .filter((x) => NOME_ARQUIVO.test(x))
    .sort()
    .reverse()
    .slice(0, 20);
}
export async function lerDaNuvem(nome) {
  const n = await nuvemDasExportacoes();
  if (!n || !NOME_ARQUIVO.test(nome || "")) throw erro(404, "Essa exportação não está na nuvem.");
  const b = n.pasta
    ? await fs.readFile(path.join(n.pasta, nome)).catch(() => null)
    : (await rc("cat", `${n.remoto}/${nome}`).catch(() => null))?.stdout;
  if (!b?.length) throw erro(404, "Essa exportação não está na nuvem.");
  return b;
}
