// A pasta de cada pessoa. O dono usa a pasta principal; os outros ficam em pessoas/<código>.
// Nela ficam só as anotações. O programa é o mesmo para todos, por meio de atalhos.
import fs from "node:fs/promises";
import path from "node:path";
import { CODIGO, gravar } from "./comum.js";

const ATALHOS = [
  "_includes",
  "config",
  "css",
  "docs",
  "js",
  "node_modules",
  "paginas",
  "painel",
  "eleventy.config.js",
  "package.json",
  "_data/humores.js",
  "_data/previa.js",
  "_data/niveis.json",
  "posts/posts.11tydata.js",
];
export const comeco = (nome) => ({
  livros: [],
  filmes: [],
  musicas: [],
  objetivos: [],
  web: [],
  jogos: [],
  receitas: [],
  estudos: [],
  ouvidas: { tempo: {} },
  redes: { dias: {} },
  habitos: { dias: {} },
  metas: { migrado: true }, // as metas ficam em objetivos; quem começa escolhe as suas
  site: {
    titulo: `Diário de ${nome}`,
    descricao: "O que penso, o que leio e o que estou tentando fazer.",
    tema: "nuvem",
    usarCor: false,
    cor: "#1f6f5c",
    modo: "claro",
    letra: "livro",
    tamanho: "normal",
    mostrarLivros: true,
    mostrarMusicas: true,
    mostrarMeta: true,
    mostrarFilmes: true,
    ouvirEm: "apple",
  },
});

export async function prepararPasta(p) {
  if (p.dono) return CODIGO;
  const pasta = path.join(CODIGO, "pessoas", p.id);
  for (const d of ["_data", "posts", "capas", "fotos"])
    await fs.mkdir(path.join(pasta, d), { recursive: true, mode: 0o700 });
  for (const a of ATALHOS) {
    if (process.platform === "win32") {
      await atalhoNoWindows(pasta, a);
      continue;
    }
    const aqui = path.join(pasta, a),
      alvo = path.relative(path.dirname(aqui), path.join(CODIGO, a));
    if ((await fs.readlink(aqui).catch(() => "")) === alvo) continue;
    await fs.rm(aqui, { force: true });
    await fs.symlink(alvo, aqui);
  }
  for (const [nome, dados] of Object.entries(comeco(p.nome))) {
    const arquivo = path.join(pasta, "_data", `${nome}.json`);
    if (!(await fs.stat(arquivo).catch(() => null))) await gravar(arquivo, JSON.stringify(dados, null, 2) + "\n");
  }
  return pasta;
}

// No Windows, atalho de pasta precisa de administrador. Pastas viram "junções", que não precisam; arquivos são copiados.
async function atalhoNoWindows(pasta, a) {
  const aqui = path.join(pasta, a),
    alvo = path.join(CODIGO, a),
    tem = await fs.lstat(aqui).catch(() => null);
  if ((await fs.stat(alvo)).isDirectory()) {
    if (!tem) await fs.symlink(alvo, aqui, "junction");
  } else await fs.copyFile(alvo, aqui); // copia de novo a cada vez: o programa pode ter sido atualizado
}
