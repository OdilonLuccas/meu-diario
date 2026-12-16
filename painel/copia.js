// A cópia de segurança: envia as anotações para o repositório privado no GitHub.
// Roda pelo botão do painel ou sozinha, uma vez por dia (copia-automatica.sh).
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { agora, erro, gravar, RAIZ } from "./comum.js";

const PASTAS = ["_data", "posts", "capas", "fotos"];
const ESTADO = path.join(RAIZ, ".estado"),
  ULTIMA = path.join(ESTADO, "copia.json");
const roda = promisify(execFile);
const git = async (...args) =>
  (
    await roda("git", args, { cwd: RAIZ, timeout: 180_000, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } })
  ).stdout.trim();

export const ultimaCopia = async () => JSON.parse(await fs.readFile(ULTIMA, "utf8").catch(() => "null"));
export const copiaAutomatica = () =>
  roda("systemctl", ["--user", "is-active", "meudiario-copia.timer"]).then(
    () => true,
    () => false,
  );

// O diário nunca pode ir para um repositório que qualquer um lê.
// Sem se identificar, o GitHub responde 404 para um repositório privado e 200 para um público.
async function confereSePrivado() {
  const destino = await git("remote", "get-url", "--push", "origin").catch(() => "");
  const repo = destino.match(/github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/)?.[1];
  if (!repo) throw erro(400, "Este blog ainda não tem um repositório no GitHub para receber a cópia.");
  const r = await fetch(`https://github.com/${repo}`, { method: "HEAD", signal: AbortSignal.timeout(20_000) }).catch(
    () => {
      throw erro(502, "Sem internet agora.");
    },
  );
  if (r.status !== 404)
    throw erro(
      400,
      r.ok
        ? "O repositório está público. Não enviei nada, para o diário não ficar à vista de todos."
        : "Não consegui confirmar que o repositório é privado. Não enviei nada.",
    );
}

async function envia() {
  if ((await git("rev-parse", "--show-toplevel").catch(() => "")) !== (await fs.realpath(RAIZ)))
    throw erro(400, "Esta pasta ainda não está ligada ao GitHub.");
  await confereSePrivado();
  const pastas = [];
  for (const p of PASTAS) if (await fs.stat(path.join(RAIZ, p)).catch(() => null)) pastas.push(p);
  await git("add", "-A", "--", ...pastas);
  const mudou = (await git("status", "--porcelain", "--", ...pastas)).split("\n").filter(Boolean).length;
  if (mudou) await git("commit", "-q", "-m", `Anotações de ${agora().slice(0, 16)}`, "--", ...pastas);
  await git("push", "-q", "origin", "HEAD").catch((e) => {
    console.error(e.stderr || e.message);
    throw erro(502, "O GitHub não aceitou o envio. As anotações continuam guardadas neste computador.");
  });
  return mudou;
}

export async function copiar() {
  const r = { quando: agora().slice(0, 16), ok: true };
  try {
    r.mudou = await envia();
    r.boa = r.quando;
  } catch (e) {
    if (!e.codigo) console.error(e);
    Object.assign(r, { ok: false, motivo: e.codigo ? e.message : "Algo deu errado ao preparar a cópia." });
    r.boa = (await ultimaCopia())?.boa; // quando foi a última que deu certo
  }
  await fs.mkdir(ESTADO, { recursive: true, mode: 0o700 });
  await gravar(ULTIMA, JSON.stringify(r));
  return r;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const r = await copiar();
  console.log(r.ok ? `Cópia enviada. Arquivos novos ou alterados: ${r.mudou}.` : r.motivo);
  process.exitCode = r.ok ? 0 : 1;
}
