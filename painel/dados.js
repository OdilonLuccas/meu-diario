// Lê, confere, grava e apaga as anotações (pastas _data, posts e capas).
import { ondeFica } from "../config/diario.js";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { FORMATO, LETRAS, MODOS, TAMANHOS, TEMAS } from "../config/aparencia.js";
import { SERVICOS } from "../config/ouvir.js";
import { AUDIO, episodios, faixas, guardar, maisOuvidas } from "./buscar.js";
import { agora, erro, gravar, gravarDados, guardarNaLixeira, lerDados, RAIZ } from "./comum.js";
import { limparHumores } from "./humores.js";
import { completarLink } from "./web.js";
import { MOSTRAR, PARTES, TEM_CAPA, TIPOS } from "./tipos.js";

const CAPAS = path.join(RAIZ, "capas"),
  POSTS = path.join(RAIZ, "posts"),
  FOTOS = path.join(RAIZ, "fotos");

/* ---------- ler ---------- */
const arquivoDe = (tipo) => TIPOS[tipo].arquivo || tipo;
export const lerItens = (tipo) => lerDados(arquivoDe(tipo)); // na ordem em que foram adicionados
export const gravarItens = (tipo, itens) => gravarDados(arquivoDe(tipo), itens);

export function lerTexto(nome, bruto) {
  const m = bruto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const pega = (k) => m?.[1].match(new RegExp(`^${k}:[ \\t]*(.*)$`, "m"))?.[1].trim();
  let titulo = pega("title") || "";
  if (titulo.startsWith('"')) titulo = JSON.parse(titulo);
  const humor = pega("humor");
  const texto = (m ? m[2] : bruto).trim();
  return {
    id: nome,
    titulo,
    humor: humor?.startsWith("[") ? JSON.parse(humor) : [],
    data: pega("date") || nome.slice(0, 10),
    onde: ondeFica({ onde: pega("onde"), title: titulo }, texto),
    privado: [pega("privado"), pega("rascunho")].includes("true"),
    texto,
  };
}

// Os mais novos primeiro.
export async function listar(tipo) {
  if (tipo !== "diario") return (await lerItens(tipo)).reverse();
  const nomes = (await fs.readdir(POSTS)).filter((n) => n.endsWith(".md"));
  const textos = await Promise.all(nomes.map(async (n) => lerTexto(n, await fs.readFile(path.join(POSTS, n), "utf8"))));
  const ordem = (i) => i.data + (i.id.match(/^\d{4}-\d\d-\d\d-(\d{6})\b/)?.[1] || "000000"); // data e hora, tiradas do nome
  return textos.sort((a, b) => ordem(b).localeCompare(ordem(a)));
}

/* ---------- salvar ---------- */
// Confere o que veio do formulário com as regras de tipos.js.
function conferir(tipo, form) {
  const item = {};
  for (const c of TIPOS[tipo].campos) {
    if (c.tipo === "humor") {
      item[c.id] = limparHumores(form.getAll(c.id));
      continue;
    }
    const v = (form.get(c.id) ?? (c.opcoes?.[0] || "")).replace(/\r\n/g, "\n").trim();
    if (c.obrigatorio && !v) throw erro(400, `Falta preencher: ${c.rotulo}.`);
    if (c.opcoes && !c.opcoes.includes(v)) throw erro(400, `Valor inválido em ${c.rotulo}.`);
    if (c.tipo === "date" && v && (!/^\d{4}-\d\d-\d\d$/.test(v) || isNaN(new Date(v))))
      throw erro(400, `Data inválida em ${c.rotulo}.`);
    if (c.tipo === "number" && v && !/^[1-9]\d{0,3}$/.test(v)) throw erro(400, `Use um número em ${c.rotulo}.`);
    if (c.tipo === "url" && v && !/^https?:\/\//i.test(v)) throw erro(400, "O link precisa começar com https://");
    item[c.id] = v;
  }
  return item;
}

// A capa pode ser uma imagem do computador, uma achada na busca ou a que já estava lá.
async function escolherCapa(tipo, form, antigo) {
  const nova = form.get("novaCapa"),
    propria = form.get("capaPropria");
  const tom = /^#[0-9a-f]{6}$/.test(form.get("tom") || "") ? form.get("tom") : "";
  if (propria) {
    const dados = Buffer.from(propria.replace(/^data:image\/jpeg;base64,/, ""), "base64");
    if (!TEM_CAPA.includes(tipo) || dados.length < 4 || dados.length > 1.5e6 || dados.readUIntBE(0, 3) !== 0xffd8ff)
      throw erro(400, "Não consegui usar essa imagem.");
    await fs.mkdir(CAPAS, { recursive: true });
    const capa = randomUUID() + ".jpg";
    await fs.writeFile(path.join(CAPAS, capa), dados);
    return { capa, tom };
  }
  if (nova) {
    const capa = await guardar(nova, CAPAS).catch(() => {
      throw erro(502, "Não consegui baixar essa capa. Tente outra, ou salve sem capa.");
    });
    return { capa, tom };
  }
  return antigo?.capa && !form.has("semCapa") ? { capa: antigo.capa, tom: antigo.tom } : {};
}

// Ano, gênero, faixas e episódios que a busca encontrou.
async function completarMusica(item, form, antigo) {
  const nova = form.get("novaCapa"),
    previa = form.get("previa") || "",
    ref = form.get("ref") || "";
  const mesmoFormato = antigo?.formato === item.formato;
  item.ano = nova ? (/^\d{4}$/.test(form.get("anoDisco") || "") ? form.get("anoDisco") : "") : antigo?.ano || "";
  item.genero = nova ? (form.get("genero") || "").slice(0, 60) : antigo?.genero || "";
  if (item.formato === "Artista") item.artista = "";
  item.sentimentos = antigo?.sentimentos || [];
  if (mesmoFormato && antigo.ouvidos) item.ouvidos = antigo.ouvidos;
  if (item.formato === "música") {
    item.previa = AUDIO.test(previa) ? previa : nova ? "" : antigo?.previa || "";
  } else if (nova && /^\d{1,15}$/.test(ref)) {
    const busca =
      item.formato === "CD" ? faixas(ref) : item.formato === "Podcast" ? episodios(ref) : maisOuvidas(item.titulo);
    const r = await busca.catch((e) => {
      console.error(e.message);
      return { faixas: [] };
    });
    item.ref = ref;
    item.faixas = r.faixas;
    item.genero ||= r.genero || "";
    item.link ||= r.link || "";
  } else {
    item.ref = (mesmoFormato && antigo.ref) || "";
    item.faixas = (mesmoFormato && antigo.faixas) || [];
  }
}

async function salvarTexto(id, item) {
  const semAcento = item.titulo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const curto = semAcento
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
  const hora = agora().slice(11).replace(/:/g, "");
  const nome = id || [item.data, hora, curto].filter(Boolean).join("-") + ".md";
  const topo = [
    item.titulo && `title: ${JSON.stringify(item.titulo)}`,
    `date: ${item.data}`,
    item.humor?.length && `humor: ${JSON.stringify(item.humor)}`,
    `onde: ${item.onde}`,
    item.privado && "privado: true",
  ].filter(Boolean);
  await gravar(path.join(POSTS, nome), `---\n${topo.join("\n")}\n---\n\n${item.texto}\n`);
  return nome;
}

// Cria um item novo ou, se vier com id, muda o que já existe.
export async function salvar(tipo, form) {
  const id = form.get("id"),
    item = conferir(tipo, form);
  if (id && !(await listar(tipo)).some((i) => i.id === id)) throw erro(404, "Esse item não existe mais.");
  if (tipo === "diario") return salvarTexto(id, item);

  const itens = await lerItens(tipo),
    antigo = itens.find((i) => i.id === id);
  Object.assign(item, await escolherCapa(tipo, form, antigo));
  if (tipo === "web") await completarLink(item, antigo, CAPAS);
  if (tipo === "musicas") await completarMusica(item, form, antigo);
  else for (const k of ["sentimentos", "nivel"]) if (antigo?.[k]) item[k] = antigo[k]; // o que é marcado na própria página
  if (antigo?.capa && antigo.capa !== item.capa)
    await fs.rm(path.join(CAPAS, path.basename(antigo.capa)), { force: true });

  const pronto = { id: id || randomUUID(), ...item };
  if (antigo) itens[itens.indexOf(antigo)] = pronto;
  else itens.push(pronto);
  await gravarItens(tipo, itens);
  return pronto.id;
}

// O campo "Como foi hoje?" do topo do diário: só o texto e o humor.
export function salvarRapido(form) {
  form.set("data", agora().slice(0, 10));
  const item = conferir("diario", form);
  return salvarTexto("", { ...item, titulo: "", onde: "dia", privado: "sim" });
}

// Foto para usar dentro de um texto. Chega já diminuída pelo navegador.
export async function salvarFoto(form) {
  const dados = Buffer.from((form.get("foto") || "").replace(/^data:image\/jpeg;base64,/, ""), "base64");
  if (dados.length < 4 || dados.length > 3e6 || dados.readUIntBE(0, 3) !== 0xffd8ff)
    throw erro(400, "Não consegui usar essa imagem.");
  await fs.mkdir(FOTOS, { recursive: true });
  const nome = randomUUID() + ".jpg";
  await fs.writeFile(path.join(FOTOS, nome), dados);
  return nome;
}

// Soma o tempo ouvido no mês, para a Retrospectiva.
export async function somarOuvido(form) {
  const item = (await lerItens("musicas")).find((i) => i.id === form.get("id")),
    seg = Math.round(Number(form.get("seg")));
  if (!item || !(seg > 0 && seg <= 300)) return false;
  const { tempo } = await lerDados("ouvidas"),
    mes = (tempo[agora().slice(0, 7)] ??= {});
  mes[item.id] = { nome: item.titulo, seg: (mes[item.id]?.seg || 0) + seg };
  await gravarDados("ouvidas", { tempo });
  return true;
}

export async function salvarLeitura(form) {
  const ano = Number(form.get("ano")),
    total = Number(form.get("total"));
  if (!Number.isInteger(ano) || ano < 2000 || ano > 2100 || !Number.isInteger(total) || total < 1 || total > 999)
    throw erro(400, "Confira o ano e a quantidade de livros.");
  await gravarDados("metas", { ...(await lerDados("metas")), livros: { ano, total } });
}

export async function salvarAparencia(form) {
  const site = await lerDados("site");
  for (const [k, o] of Object.entries({ tema: TEMAS, letra: LETRAS, tamanho: TAMANHOS, modo: MODOS })) {
    if (!Object.hasOwn(o, form.get(k) || "")) throw erro(400, "Escolha uma das opções da lista.");
    site[k] = form.get(k);
  }
  if (Object.hasOwn(SERVICOS, form.get("ouvirEm") || "")) site.ouvirEm = form.get("ouvirEm");
  if (!/^#[0-9a-f]{6}$/i.test(form.get("cor") || "")) throw erro(400, "Cor inválida.");
  site.cor = form.get("cor");
  site.titulo = (form.get("titulo") || "").trim();
  if (!site.titulo) throw erro(400, "O blog precisa de um nome.");
  site.descricao = (form.get("descricao") || "").trim();
  for (const k of ["usarCor", ...Object.keys(MOSTRAR), ...Object.keys(PARTES)]) site[k] = form.has(k);
  for (const [k, [, , , cartao]] of Object.entries(PARTES)) if (!site[k] && cartao) site[cartao] = false; // parte desligada: o cartão dela some
  if (["sempre", "abrir", "nunca"].includes(form.get("dicas"))) site.dicas = form.get("dicas");
  for (const [k, f] of Object.entries(FORMATO)) if (Object.hasOwn(f.opcoes, form.get(k) || "")) site[k] = form.get(k);
  await gravarDados("site", site);
}

/* ---------- apagar ---------- */
export async function apagar(tipo, id) {
  const item = (await listar(tipo)).find((i) => i.id === id);
  if (!item) throw erro(404, "Esse item não existe mais.");
  const marca = agora().replace(/[: ]/g, "-");
  if (tipo === "diario") {
    await fs.mkdir(path.join(RAIZ, "lixeira"), { recursive: true });
    return fs.rename(path.join(POSTS, id), path.join(RAIZ, "lixeira", `${marca}-${id}`));
  }
  await guardarNaLixeira(`${marca}-${tipo}-${id}.json`, item);
  await gravarItens(
    tipo,
    (await lerItens(tipo)).filter((i) => i.id !== id),
  );
}
