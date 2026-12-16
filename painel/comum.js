// Pequenas ferramentas usadas por todo o painel.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

export const erro = (codigo, msg) => Object.assign(new Error(msg), { codigo });
export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const agora = () => new Date().toLocaleString("sv-SE"); // AAAA-MM-DD HH:MM:SS, hora local

const arquivoDeDados = (nome) => path.join(RAIZ, "_data", `${nome}.json`);
export const lerDados = async (nome) => JSON.parse(await fs.readFile(arquivoDeDados(nome), "utf8"));
export const gravarDados = (nome, dados) => gravar(arquivoDeDados(nome), JSON.stringify(dados, null, 2) + "\n");

// Troca o arquivo de uma vez, para não deixar nada pela metade.
export async function gravar(arquivo, texto) {
  await fs.writeFile(arquivo + ".tmp", texto);
  await fs.rename(arquivo + ".tmp", arquivo);
}

// O que é apagado vai para a pasta lixeira.
export async function guardarNaLixeira(nome, dados) {
  await fs.mkdir(path.join(RAIZ, "lixeira"), { recursive: true });
  await fs.writeFile(path.join(RAIZ, "lixeira", nome), JSON.stringify(dados, null, 2));
}
