// A cópia de todo dia, neste mesmo computador: protege de um "apaguei sem querer" maior que a Lixeira.
// Uma pasta por dia em .estado/copias, com as anotações, capas e fotos; ficam as últimas 7.
// Restaurar guarda antes uma cópia do que está agora, para dar para voltar atrás.
import fs from "node:fs/promises";
import path from "node:path";
import { agora, erro, RAIZ } from "./comum.js";

const PASTAS = ["_data", "posts", "capas", "fotos"];
const COPIAS = path.join(RAIZ, ".estado", "copias");
const FICAM = 7;
// _data e posts também têm arquivos do programa (humores.js, niveis.json, posts.11tydata.js): esses não voltam
const DO_DIARIO = (pasta, f) =>
  pasta === "_data" ? f.endsWith(".json") && f !== "niveis.json" : pasta === "posts" ? f.endsWith(".md") : true;
const NOME = /^\d{4}-\d{2}-\d{2}( antes de (restaurar|importar|atualizar) \d{2}h\d{2})?$/;

export async function copiasLocais() {
  const nomes = (await fs.readdir(COPIAS).catch(() => [])).filter((n) => NOME.test(n));
  return nomes.sort().reverse();
}

async function copiaPara(nome) {
  const destino = path.join(COPIAS, nome),
    tmp = destino + ".tmp";
  await fs.rm(tmp, { recursive: true, force: true });
  await fs.mkdir(tmp, { recursive: true, mode: 0o700 });
  for (const p of PASTAS) {
    const de = path.join(RAIZ, p);
    if (await fs.stat(de).catch(() => null))
      await fs.cp(de, path.join(tmp, p), {
        recursive: true,
        dereference: true, // no Windows, algumas pastas dos outros perfis são junções
        filter: (f) => !f.endsWith(".tmp"),
      });
  }
  await fs.rm(destino, { recursive: true, force: true });
  await fs.rename(tmp, destino);
}

async function limpar() {
  const todas = await copiasLocais();
  for (const n of todas.filter((n) => !n.includes(" ")).slice(FICAM))
    await fs.rm(path.join(COPIAS, n), { recursive: true, force: true });
  for (const n of todas.filter((n) => n.includes(" ")).slice(2))
    // as "antes de restaurar/importar": as 2 últimas
    await fs.rm(path.join(COPIAS, n), { recursive: true, force: true });
}

// A de hoje, se ainda não existe (ou de novo, com agora = true).
export async function copiaDoDia(agoraMesmo = false) {
  const hoje = agora().slice(0, 10);
  if (!agoraMesmo && (await fs.stat(path.join(COPIAS, hoje)).catch(() => null))) return false;
  await copiaPara(hoje);
  await limpar();
  return true;
}

// Uma cópia do que existe agora, antes de trocar tudo (restaurar uma cópia ou importar um arquivo).
export async function copiaAntesDe(motivo) {
  await copiaPara(`${agora().slice(0, 10)} antes de ${motivo} ${agora().slice(11, 13)}h${agora().slice(14, 16)}`);
  await limpar();
}

// Volta tudo para como estava numa cópia. Chamar dentro da fila de gravação.
export async function restaurarCopia(nome) {
  if (!NOME.test(nome || "") || !(await copiasLocais()).includes(nome)) throw erro(404, "Essa cópia não existe mais.");
  const de = path.join(COPIAS, nome);
  if (!(await fs.stat(path.join(de, "_data", "site.json")).catch(() => null)))
    throw erro(400, "Essa cópia está incompleta. Não mudei nada.");
  await copiaAntesDe("restaurar");
  for (const p of PASTAS) {
    const origem = path.join(de, p),
      alvo = path.join(RAIZ, p);
    if (!(await fs.stat(origem).catch(() => null))) continue;
    // troca só o que é do diário: os arquivos do programa ficam como estão
    for (const f of await fs.readdir(alvo).catch(() => []))
      if (DO_DIARIO(p, f)) await fs.rm(path.join(alvo, f), { recursive: true, force: true });
    await fs.mkdir(alvo, { recursive: true });
    for (const f of await fs.readdir(origem))
      if (DO_DIARIO(p, f)) await fs.cp(path.join(origem, f), path.join(alvo, f), { recursive: true });
  }
  await limpar();
}
