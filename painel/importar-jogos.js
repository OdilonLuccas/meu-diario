// Fliperama: traz os jogos da pasta Jogos (e das listas do RetroArch), para não cadastrar um por um.
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buscar, guardar } from "./buscar.js";
import { erro, esc, RAIZ } from "./comum.js";
import { gravarItens, lerItens } from "./dados.js";
import { casca } from "./telas.js";

const PLATAFORMAS = {
  nds: "Nintendo DS",
  "3ds": "Nintendo 3DS",
  gba: "Game Boy Advance",
  gb: "Game Boy",
  gbc: "Game Boy Color",
  snes: "Super Nintendo",
  sfc: "Super Nintendo",
  smc: "Super Nintendo",
  nes: "Nintendo",
  n64: "Nintendo 64",
  z64: "Nintendo 64",
  v64: "Nintendo 64",
  megadrive: "Mega Drive",
  genesis: "Mega Drive",
  md: "Mega Drive",
  gen: "Mega Drive",
  ps1: "PlayStation",
  psx: "PlayStation",
  ps2: "PlayStation 2",
  psp: "PSP",
  gamecube: "GameCube",
  wii: "Wii",
  pc: "PC",
};
const EXTENSOES =
  /\.(nds|3ds|gba|gbc?|sfc|smc|nes|n64|z64|v64|md|gen|smd|bin|cue|chd|iso|pbp|cso|rvz|gcm|wbfs|desktop|zip|7z)$/i;
const IGNORAR = /^(bios|saves?|states?|screenshots?|system)$/i;

export const PASTA_JOGOS = path.join(os.homedir(), "Jogos");
const RETROARCH = [
  path.join(os.homedir(), ".config/retroarch/playlists"),
  path.join(os.homedir(), ".var/app/org.libretro.RetroArch/config/retroarch/playlists"),
];
const norma = (t) =>
  String(t || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
// "Persona 4 (Áudio JP) (BR) (www.site.com).iso" → "Persona 4"
export const limparNome = (n) =>
  n
    .replace(EXTENSOES, "")
    .replace(/\s*[([][^)\]]*[)\]]/g, "")
    .replace(/[_.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const plataformaDe = (pasta, arquivo) =>
  PLATAFORMAS[norma(pasta).replace(/ /g, "")] ||
  PLATAFORMAS[path.extname(arquivo).slice(1).toLowerCase()] ||
  (/\.desktop$/i.test(arquivo) ? "PC" : "");

async function daPasta(raiz) {
  const achados = [];
  async function anda(dir, fundo, sistema) {
    for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      if (e.name.startsWith(".")) continue;
      if (e.isDirectory()) {
        if (fundo < 2 && !IGNORAR.test(e.name)) await anda(path.join(dir, e.name), fundo + 1, sistema || e.name);
      } else if (EXTENSOES.test(e.name)) {
        let nome = limparNome(e.name);
        if (/\.desktop$/i.test(e.name))
          nome =
            (await fs.readFile(path.join(dir, e.name), "utf8").catch(() => "")).match(/^Name=(.+)$/m)?.[1].trim() ||
            nome;
        if (nome) achados.push({ titulo: nome.slice(0, 120), plataforma: plataformaDe(sistema || "", e.name) });
      }
    }
  }
  await anda(raiz, 0, "");
  return achados;
}
async function doRetroArch() {
  const achados = [];
  for (const dir of RETROARCH)
    for (const n of (await fs.readdir(dir).catch(() => [])).filter((n) => n.endsWith(".lpl"))) {
      const lista = JSON.parse(await fs.readFile(path.join(dir, n), "utf8").catch(() => "{}"));
      const sistema = n.replace(/\.lpl$/, "").replace(/^.* - /, "");
      for (const i of lista.items || [])
        if (i.label) achados.push({ titulo: limparNome(i.label).slice(0, 120), plataforma: sistema.slice(0, 40) });
    }
  return achados;
}

export async function jogosAchados() {
  const vistos = new Set(),
    tenho = new Set((await lerItens("jogos")).map((j) => norma(j.titulo)));
  return [...(await doRetroArch()), ...(await daPasta(PASTA_JOGOS))]
    .filter((j) => {
      const k = norma(j.titulo);
      return k && !vistos.has(k) && vistos.add(k);
    })
    .map((j) => ({ ...j, tenho: tenho.has(norma(j.titulo)) }));
}

export async function paginaImportarJogos() {
  const achados = await jogosAchados(),
    novos = achados.filter((j) => !j.tenho);
  const lista = achados.length
    ? `<form method="post" action="/painel/jogos/importar" class="ficha">
<fieldset><legend>Jogos encontrados</legend><ul class="lista-importar">${achados
        .map(
          (j) =>
            `<li><label class="marca"><input type="checkbox" name="jogo" value="${esc(JSON.stringify([j.titulo, j.plataforma]))}"${j.tenho ? " disabled" : " checked"}>${esc(j.titulo)}${j.plataforma ? ` <small>${esc(j.plataforma)}</small>` : ""}${j.tenho ? " <small>(já está no Fliperama)</small>" : ""}</label></li>`,
        )
        .join("")}</ul></fieldset>
<label class="marca"><input type="checkbox" name="capas" value="sim" checked>Procurar as capas na Wikipédia (envia só o nome de cada jogo)</label>
<p class="dica">Eles entram em "Quero jogar". Depois é só mudar para "Jogando" ou "Zerei" na página.</p>
<div class="barra-salvar"><button class="principal"${novos.length ? "" : " disabled"}>Trazer ${novos.length} ${novos.length === 1 ? "jogo" : "jogos"}</button><a href="/blog/fliperama/">Voltar</a></div></form>`
    : `<p>Não achei jogos. Coloque os jogos em pastas dentro de <code>${esc(PASTA_JOGOS)}</code> (uma pasta por videogame, como <code>SNES</code> ou <code>PS2</code>), ou crie listas no RetroArch.</p><p><a href="/blog/fliperama/">Voltar ao Fliperama</a></p>`;
  return casca(
    "Trazer jogos",
    `<h1>Trazer os jogos do computador</h1><p>Procurei na pasta <code>${esc(PASTA_JOGOS)}</code> e nas listas do RetroArch.</p>${lista}`,
    "jogos",
  );
}

export async function importarJogos(form) {
  const escolhidos = form
    .getAll("jogo")
    .slice(0, 300)
    .map((v) => {
      try {
        const [titulo, plataforma] = JSON.parse(v);
        return { titulo: String(titulo).slice(0, 120).trim(), plataforma: String(plataforma || "").slice(0, 40) };
      } catch {
        throw erro(400, "Lista de jogos inválida.");
      }
    })
    .filter((j) => j.titulo);
  const itens = await lerItens("jogos"),
    tenho = new Set(itens.map((j) => norma(j.titulo))),
    capas = form.get("capas") === "sim";
  let n = 0;
  for (const j of escolhidos) {
    if (tenho.has(norma(j.titulo))) continue;
    tenho.add(norma(j.titulo));
    const item = { id: randomUUID(), titulo: j.titulo, plataforma: j.plataforma, situacao: "quero jogar" };
    if (capas) {
      const achou = (await buscar("jogos", j.titulo).catch(() => []))[0];
      if (achou?.img) {
        item.capa = await guardar(achou.img, path.join(RAIZ, "capas")).catch(() => undefined);
        if (achou.ano) item.ano = achou.ano;
        if (achou.resumo) item.resumo = achou.resumo;
        if (!item.capa) delete item.capa;
      }
    }
    itens.push(item);
    n++;
  }
  await gravarItens("jogos", itens);
  return n;
}
