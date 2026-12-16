// O que foi apagado: lista e devolve ao lugar.
import fs from "node:fs/promises";
import path from "node:path";
import { erro, RAIZ } from "./comum.js";
import { gravarItens, lerItens, lerTexto } from "./dados.js";
import { TIPOS } from "./tipos.js";

const LIXEIRA = path.join(RAIZ, "lixeira");
const ITEM = new RegExp(`^(\\d{4}(?:-\\d\\d){5})-(${Object.keys(TIPOS).join("|")})-.+\\.json$`),
  TEXTO = /^(\d{4}(?:-\d\d){5})-(.+\.md)$/;
const hora = (m) => m.replace(/^(\d{4}-\d\d-\d\d)-(\d\d)-(\d\d).*/, "$1 $2:$3");

async function ler(arquivo) {
  const bruto = await fs.readFile(path.join(LIXEIRA, arquivo), "utf8");
  let m;
  if ((m = arquivo.match(TEXTO))) {
    const t = lerTexto(m[2], bruto);
    return { arquivo, tipo: "diario", quando: hora(m[1]), titulo: t.titulo || t.texto.slice(0, 80), id: m[2] };
  }
  const dados = JSON.parse(bruto);
  if ((m = arquivo.match(ITEM)))
    return { arquivo, tipo: m[2], quando: hora(m[1]), titulo: dados.titulo, capa: dados.capa, dados };
  if (arquivo.startsWith("comentario-"))
    return {
      arquivo,
      comentario: true,
      quando: dados.apagado || dados.data,
      titulo: dados.texto.slice(0, 80),
      de: dados.de,
      dados,
    };
  throw new Error("Arquivo desconhecido");
}

// Os apagados há menos tempo primeiro. Arquivos estranhos são ignorados.
export async function listarLixeira() {
  const nomes = await fs.readdir(LIXEIRA).catch(() => []);
  const lidos = await Promise.all(nomes.map((n) => ler(n).catch(() => null)));
  return lidos.filter(Boolean).sort((a, b) => b.quando.localeCompare(a.quando));
}

// Comentários antigos guardavam só o nome do item, sem o tipo.
async function donoDoComentario({ tipo, item, de }) {
  for (const t of tipo ? [tipo] : Object.keys(TIPOS).filter((x) => x !== "diario")) {
    const itens = await lerItens(t),
      dono = itens.find((i) => (item ? i.id === item : i.titulo === de));
    if (dono) return { tipo: t, itens, dono };
  }
  throw erro(404, `Restaure primeiro “${de}”, que também foi apagado.`);
}

export async function restaurar(arquivo) {
  const x = (await listarLixeira()).find((i) => i.arquivo === arquivo);
  if (!x) throw erro(404, "Isso não está mais na lixeira.");
  const daqui = path.join(LIXEIRA, arquivo);
  if (x.tipo === "diario") {
    const destino = path.join(RAIZ, "posts", x.id);
    if (await fs.stat(destino).catch(() => null)) throw erro(400, "Já existe um texto com esse nome no diário.");
    await fs.rename(daqui, destino);
    return;
  }
  if (x.comentario) {
    const { tipo, itens, dono } = await donoDoComentario(x.dados);
    const { id, data, humor, texto } = x.dados;
    dono.sentimentos = [...(dono.sentimentos || []).filter((c) => c.id !== id), { id, data, humor, texto }].sort(
      (a, b) => a.data.localeCompare(b.data),
    );
    await gravarItens(tipo, itens);
  } else {
    const itens = await lerItens(x.tipo);
    if (itens.some((i) => i.id === x.dados.id)) throw erro(400, "Esse item já está no blog.");
    if (x.dados.capa && !(await fs.stat(path.join(RAIZ, "capas", x.dados.capa)).catch(() => null))) delete x.dados.capa;
    await gravarItens(x.tipo, [...itens, x.dados]);
  }
  await fs.rm(daqui);
}
