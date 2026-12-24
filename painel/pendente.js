// O texto que está sendo escrito e ainda não foi salvo. Fica em .estado, só neste computador.
import fs from "node:fs/promises";
import path from "node:path";
import { agora, erro, gravar, RAIZ } from "./comum.js";

const PASTA = path.join(RAIZ, ".estado", "escrevendo");
// Um por texto em edição, e um para o texto novo.
const arquivo = (id) => {
  if (id && !/^[\w.-]+\.md$/.test(id)) throw erro(400, "Texto inválido.");
  return path.join(PASTA, `${id || "novo"}.json`);
};

export const tirarPendente = (id) => fs.rm(arquivo(id), { force: true });
export async function lerPendente(id) {
  try {
    return JSON.parse(await fs.readFile(arquivo(id), "utf8"));
  } catch {
    return null;
  }
}
export async function guardarPendente(f) {
  const id = f.get("id"),
    pega = (k) => (f.get(k) || "").replace(/\r\n/g, "\n");
  if (!pega("texto").trim() && !pega("titulo").trim()) return tirarPendente(id);
  if (f.get("trancar") === "sim") return; // texto que vai ser trancado: nada guardado às claras
  await fs.mkdir(PASTA, { recursive: true, mode: 0o700 });
  const p = { quando: agora().slice(0, 16), humor: f.getAll("humor") };
  for (const k of ["titulo", "texto", "data", "onde", "privado"]) p[k] = pega(k);
  await gravar(arquivo(id), JSON.stringify(p));
}
