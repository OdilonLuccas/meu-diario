// Pequenas ferramentas usadas por todo o painel.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CODIGO = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."); // a pasta do programa
export const RAIZ = process.env.BLOG_PASTA || CODIGO; // a pasta das anotações de quem está usando
export const DONO = process.env.BLOG_DONO !== "0"; // a cópia, o lembrete e o celular são só do perfil principal
// Onde o diário está rodando: no Linux (o computador principal), no Windows ou no aplicativo do celular (Android).
export const LINUX = process.platform === "linux";
export const ANDROID = process.platform === "android";
// No celular, as telas falam do celular ("neste celular") em vez do computador.
export const doAparelho = (h) => (ANDROID ? h.replace(/\b([NnDdEe])(ste|stes) computador/g, "$1$2 celular") : h);

export const erro = (codigo, msg) => Object.assign(new Error(msg), { codigo });
export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const agora = () => new Date().toLocaleString("sv-SE"); // AAAA-MM-DD HH:MM:SS, hora local

const arquivoDeDados = (nome) => path.join(RAIZ, "_data", `${nome}.json`);
export const lerDados = async (nome) => JSON.parse(await fs.readFile(arquivoDeDados(nome), "utf8"));
export const gravarDados = (nome, dados) => gravar(arquivoDeDados(nome), JSON.stringify(dados, null, 2) + "\n");

// Troca o arquivo de uma vez, para não deixar nada pela metade.
export async function gravar(arquivo, texto, mode) {
  await fs.writeFile(arquivo + ".tmp", texto, { mode });
  await trocarNome(arquivo + ".tmp", arquivo);
}
// No Windows, o antivírus ou a nuvem às vezes seguram um arquivo por um instante: tenta de novo.
export async function trocarNome(de, para) {
  for (let i = 0; ; i++)
    try {
      return await fs.rename(de, para);
    } catch (e) {
      if (i >= 8 || !["EPERM", "EBUSY", "EACCES"].includes(e.code)) throw e;
      await new Promise((r) => setTimeout(r, 150 * (i + 1)));
    }
}

// O que é apagado vai para a pasta lixeira.
export async function guardarNaLixeira(nome, dados) {
  await fs.mkdir(path.join(RAIZ, "lixeira"), { recursive: true });
  await fs.writeFile(path.join(RAIZ, "lixeira", nome), JSON.stringify(dados, null, 2));
}

export async function lerCorpo(req, limite = 2e6) {
  const partes = [];
  let n = 0;
  for await (const p of req) {
    if ((n += p.length) > limite) throw erro(413, "Texto grande demais.");
    partes.push(p);
  }
  return new URLSearchParams(Buffer.concat(partes).toString("utf8"));
}

// As duas páginas do visual (Cores e letras, Cada parte do diário), com a troca entre elas no topo
export const trocaVisual = (aqui) =>
  `<nav class="troca-visual" aria-label="Visual do diário">${[
    ["aparencia", "Cores e letras", "O diário inteiro: tema, cores, letra, topo e menu"],
    ["personalizar", "Cada parte do diário", "Nomes, ordem, capas e estilo da estante de cada parte"],
  ]
    .map(
      ([u, n, f]) =>
        `<a href="/painel/${u}"${u === aqui ? ' aria-current="page"' : ""}><b>${n}</b><small>${f}</small></a>`,
    )
    .join("")}</nav>`;
