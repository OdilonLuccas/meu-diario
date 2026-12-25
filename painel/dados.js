// Lê, confere, grava e apaga as anotações (pastas _data, posts e capas).
import { PARTES_COM_REPETIDOS, juntar, mesmoItem, repetidos } from "../config/repetidos.js";
import { lerAudio } from "../config/midia.js";
import { ondeFica } from "../config/diario.js";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { FORMATO, LETRAS, MODOS, TAMANHOS, TEMAS } from "../config/aparencia.js";
import { SERVICOS } from "../config/ouvir.js";
import { listaDeEtapas, metaDeLeitura } from "../config/metas.js";
import { doDiario } from "../config/personalizar.js";
import { AUDIO, episodios, episodiosNovos, faixas, guardar, maisOuvidas } from "./buscar.js";
import { agora, erro, gravar, gravarDados, guardarNaLixeira, lerDados, RAIZ } from "./comum.js";
import { limparHumores } from "./humores.js";
import { completarLink } from "./web.js";
import { MOSTRAR, PARTES, TEM_CAPA, TIPOS } from "./tipos.js";

const CAPAS = path.join(RAIZ, "capas"),
  POSTS = path.join(RAIZ, "posts"),
  FOTOS = path.join(RAIZ, "fotos");

/* ---------- ler ---------- */
const arquivoDe = (tipo) => TIPOS[tipo].arquivo || tipo;
// na ordem em que foram adicionados; uma parte que ainda não tem arquivo (versão nova) está vazia
export const lerItens = (tipo) =>
  lerDados(arquivoDe(tipo)).catch((e) => (e.code === "ENOENT" && tipo !== "diario" ? [] : Promise.reject(e)));
// Regra: cada item é único na sua parte. Toda gravação passa por aqui (formulário, mudar de prateleira, importar,
// restaurar da lixeira...): se dois itens forem o mesmo (config/repetidos.js), viram um só antes de gravar, e o que sai
// vai para a lixeira. A sincronia grava direto no arquivo; o montar() arruma depois (arrumarRepetidos).
export const gravarItens = async (tipo, itens) =>
  gravarDados(arquivoDe(tipo), Array.isArray(itens) ? (await semRepetidos(tipo, itens)).itens : itens);

async function semRepetidos(tipo, itens) {
  const grupos = repetidos(tipo, itens);
  if (!grupos.length) return { itens, n: 0 };
  const marca = agora().replace(/[: ]/g, "-");
  let n = 0;
  for (const grupo of grupos) {
    const { item, saem } = juntar(tipo, grupo);
    for (const o of grupo.filter((g) => saem.includes(g.id)))
      await guardarNaLixeira(`${marca}-${tipo}-${o.id}-juntado.json`, o);
    itens = itens.filter((i) => !saem.includes(i.id)).map((i) => (i.id === item.id ? item : i));
    n += saem.length;
  }
  return { itens, n };
}

// Junta os repetidos de todas as partes (o que chegou pela sincronia ou ficou de versões antigas). Só grava se mudar.
export async function arrumarRepetidos() {
  for (const tipo of PARTES_COM_REPETIDOS) {
    if (!Object.hasOwn(TIPOS, tipo)) continue;
    const itens = await lerItens(tipo);
    if (Array.isArray(itens) && repetidos(tipo, itens).length) await gravarItens(tipo, itens);
  }
}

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
    trancado: pega("trancado") === "true",
    dicaSenha: (() => {
      const d = pega("dicaSenha") || "";
      try {
        return d.startsWith('"') ? JSON.parse(d) : d;
      } catch {
        return "";
      }
    })(),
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
    if (c.tipo === "number" && v && !(c.zero ? /^\d{1,7}$/ : /^[1-9]\d{0,6}$/).test(v))
      throw erro(400, `Use um número inteiro em ${c.rotulo}.`);
    if (c.curto && v.length > c.curto) throw erro(400, `Texto longo demais em ${c.rotulo}.`);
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
    item.trancado && "trancado: true",
    item.trancado && item.dicaSenha && `dicaSenha: ${JSON.stringify(item.dicaSenha)}`,
  ].filter(Boolean);
  await gravar(path.join(POSTS, nome), `---\n${topo.join("\n")}\n---\n\n${item.texto}\n`);
  return nome;
}

// Cria um item novo ou, se vier com id, muda o que já existe.
// Os itens que, ao adicionar, foram juntados com um que já existia (o painel avisa "Já estava na lista")
export const juntados = new Set();

export async function salvar(tipo, form) {
  const id = form.get("id"),
    item = conferir(tipo, form);
  if (id && !(await listar(tipo)).some((i) => i.id === id)) throw erro(404, "Esse item não existe mais.");
  if (tipo === "diario") {
    // trancado: o navegador já mandou o texto cifrado ({"v":1,"sal","iv","dados"}); aqui só confere o formato
    if (form.get("trancado") === "sim") {
      let c;
      try {
        c = JSON.parse(item.texto);
      } catch {}
      const b64 = (x) => typeof x === "string" && /^[A-Za-z0-9+/]+=*$/.test(x);
      if (!c || c.v !== 1 || !b64(c.sal) || !b64(c.iv) || !b64(c.dados))
        throw erro(400, "Não consegui trancar o texto. Tente salvar de novo.");
      item.texto = JSON.stringify({ v: 1, sal: c.sal, iv: c.iv, dados: c.dados });
      item.trancado = true;
      item.dicaSenha = (form.get("dicaSenha") || "").replace(/\s+/g, " ").trim().slice(0, 80);
    }
    return salvarTexto(id, item);
  }
  if (tipo === "metas") conferirMeta(item);

  const itens = await lerItens(tipo);
  let antigo = itens.find((i) => i.id === id),
    alvo = id;
  // Adicionar algo que já está na lista (o mesmo filme de novo, agora em "Já vi"): junta com o que existe, em vez de
  // repetir. O que veio preenchido agora vale; o resto (notas, comentários, capa) fica como estava.
  const igual = !id && PARTES_COM_REPETIDOS.includes(tipo) && itens.find((i) => mesmoItem(tipo, item, i));
  if (igual) {
    for (const [k, v] of Object.entries(igual))
      if (k !== "id" && (item[k] === undefined || item[k] === "" || item[k] === null)) item[k] = v;
    antigo = igual;
    alvo = igual.id;
    juntados.add(igual.id);
  }
  Object.assign(item, await escolherCapa(tipo, form, antigo));
  if (tipo === "web") await completarLink(item, antigo, CAPAS);
  if (tipo === "musicas") await completarMusica(item, form, antigo);
  else
    for (const k of ["sentimentos", "nivel", "feitas", "feitasEm", "historico", "concluida", "sessoes", "revisoes"])
      if (antigo?.[k]) item[k] = antigo[k]; // o que é marcado na própria página
  if (tipo === "metas") marcarConclusao(item);
  item.guardado = antigo?.guardado || agora().slice(0, 10); // quando entrou (Web: "esquecidos há mais de um mês")
  if (tipo === "filmes") {
    // o número da série no TVmaze (vem da busca) serve para avisar de episódio novo
    const ref = form.get("ref") || "";
    if (item.formato === "série" && /^\d{1,9}$/.test(ref)) item.tvmaze = ref;
    else if (item.formato === "série" && antigo?.tvmaze && antigo.titulo === item.titulo) item.tvmaze = antigo.tvmaze;
    if (antigo?.novos && item.formato === "série") item.novos = antigo.novos;
  }
  if (antigo?.capa && antigo.capa !== item.capa)
    await fs.rm(path.join(CAPAS, path.basename(antigo.capa)), { force: true });

  const pronto = { id: alvo || randomUUID(), ...item };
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
// Um áudio gravado na folha (até uns 15 minutos): fica na pasta das fotos, com um nome sorteado
export async function salvarAudio(form) {
  const a = lerAudio(form.get("audio"));
  if (!a || a.dados.length > 15e6) throw erro(400, "Não consegui guardar esse áudio.");
  await fs.mkdir(FOTOS, { recursive: true });
  const nome = randomUUID() + a.ext;
  await fs.writeFile(path.join(FOTOS, nome), a.dados);
  return nome;
}
export async function salvarFoto(form) {
  const dados = Buffer.from((form.get("foto") || "").replace(/^data:image\/jpeg;base64,/, ""), "base64");
  if (dados.length < 4 || dados.length > 3e6 || dados.readUIntBE(0, 3) !== 0xffd8ff)
    throw erro(400, "Não consegui usar essa imagem.");
  await fs.mkdir(FOTOS, { recursive: true });
  const nome = randomUUID() + ".jpg";
  await fs.writeFile(path.join(FOTOS, nome), dados);
  return nome;
}

// Anota os minutos de hoje nas redes sociais (Personalizar > Diário > Longe das redes sociais).
export async function salvarRedes(form) {
  const m = (form.get("minutos") || "").trim();
  if (!/^\d{1,4}$/.test(m) || +m > 1440) throw erro(400, "Escreva os minutos, de 0 a 1440.");
  const redes = await lerDados("redes").catch(() => ({})),
    dias = typeof redes.dias === "object" && redes.dias ? redes.dias : {};
  dias[agora().slice(0, 10)] = +m;
  await gravarDados("redes", { ...redes, dias });
}

// Séries que estou assistindo: confere se saiu episódio novo (a cada 6 horas, com internet). true se mudou algo.
export async function conferirSeries() {
  const itens = await lerItens("filmes"),
    hoje = agora().slice(0, 10);
  let mudou = false;
  for (const s of itens.filter((i) => i.formato === "série" && i.situacao === "assistindo")) {
    const r = await episodiosNovos(s, hoje).catch(() => undefined);
    if (r === undefined) continue; // sem internet ou o TVmaze não respondeu: fica como estava
    const antes = JSON.stringify([s.tvmaze, s.novos]);
    if (r?.tvmaze) s.tvmaze = r.tvmaze;
    if (r?.novos) s.novos = r.novos;
    else delete s.novos;
    if (JSON.stringify([s.tvmaze, s.novos]) !== antes) mudou = true;
  }
  if (mudou) await gravarItens("filmes", itens);
  return mudou;
}

// Hábitos do dia: marca ou desmarca um hábito hoje (só os da lista em Personalizar).
export async function marcarHabito(form) {
  const nome = form.get("habito") || "",
    lista = doDiario(await lerDados("site").catch(() => ({}))).habitos;
  if (!lista.includes(nome)) throw erro(400, "Esse hábito não está na sua lista.");
  const h = await lerDados("habitos").catch(() => ({})),
    dias = typeof h.dias === "object" && h.dias ? h.dias : {},
    hoje = agora().slice(0, 10),
    feitos = new Set(Array.isArray(dias[hoje]) ? dias[hoje] : []);
  if (feitos.has(nome)) feitos.delete(nome);
  else feitos.add(nome);
  if (feitos.size) dias[hoje] = [...feitos];
  else delete dias[hoje];
  await gravarDados("habitos", { ...h, dias });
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

// Cada jeito de acompanhar precisa do seu dado.
// Guarda o dia em que a meta foi concluída (para a Retrospectiva); se voltar a andar, a data sai.
export function marcarConclusao(m) {
  if (m.situacao === "concluída") m.concluida ||= agora().slice(0, 10);
  else delete m.concluida;
}

function conferirMeta(m) {
  if (["contador", "conta sozinho"].includes(m.formato) && !m.alvo) throw erro(400, "Diga quanto quer alcançar.");
  if (m.formato === "lista de etapas" && !listaDeEtapas(m.etapas).length)
    throw erro(400, "Escreva as etapas, uma por linha.");
  if (m.desde && m.prazo && m.desde > m.prazo) throw erro(400, "O começo precisa vir antes do prazo.");
}

// Partes que chegaram numa versão nova (Fliperama, Receitas, Estudos) e anotações novas: o arquivo nasce vazio.
export async function completarDados() {
  const faltam = [
    ...Object.entries(TIPOS)
      .filter(([t]) => t !== "diario")
      .map(([t, d]) => [d.arquivo || t, []]),
    ["redes", { dias: {} }],
    ["habitos", { dias: {} }],
  ];
  for (const [nome, vazio] of faltam)
    if (!(await fs.stat(path.join(RAIZ, "_data", `${nome}.json`)).catch(() => null))) await gravarDados(nome, vazio);
  // os links guardados antes da 0.19 não têm data: contam a partir de hoje
  const web = await lerItens("web");
  if (web.some((i) => !i.guardado)) {
    for (const i of web) i.guardado ||= agora().slice(0, 10);
    await gravarItens("web", web);
  }
}

// Até a 0.17 a meta de leitura ficava à parte (metas.json) e não dava para apagar.
// Ela vira uma meta comum, uma vez só (a marca "migrado" viaja pela sincronia para os outros aparelhos).
export async function migrarMetas() {
  const metas = await lerDados("metas").catch(() => ({}));
  if (metas.migrado) return false;
  const l = metas.livros,
    itens = await lerItens("metas").catch(() => []);
  if (l && Number.isInteger(+l.ano) && +l.total > 0 && !itens.some((i) => i.id === `leitura-${l.ano}`)) {
    const site = await lerDados("site").catch(() => ({}));
    itens.unshift(metaDeLeitura(+l.ano, +l.total, site.mostrarMeta !== false));
    await gravarItens("metas", itens);
  }
  await gravarDados("metas", { ...metas, migrado: true });
  return true;
}

// A foto do topo (Aparência > Topo > Uma foto minha): a nova entra, a antiga vai embora.
async function trocarFotoDoTopo(site, form) {
  const nova = form.get("fotoTopoNova") || "";
  if (!nova) return;
  const nome = await salvarFoto(new URLSearchParams({ foto: nova }));
  if (site.fotoTopo) await fs.rm(path.join(FOTOS, path.basename(site.fotoTopo)), { force: true });
  site.fotoTopo = nome;
}

// A imagem do menu (Aparência > Topo): a nova entra no lugar da antiga; "Voltar para a letra" tira a imagem.
async function trocarImagemDoMenu(site, form) {
  const nova = form.get("imagemMenuNova") || "";
  if (!nova && !form.has("tirarImagemMenu")) return;
  const nome = nova ? await salvarFoto(new URLSearchParams({ foto: nova })) : "";
  if (site.imagemMenu) await fs.rm(path.join(FOTOS, path.basename(site.imagemMenu)), { force: true });
  if (nome) site.imagemMenu = nome;
  else delete site.imagemMenu;
}

export async function salvarAparencia(form) {
  const site = await lerDados("site");
  for (const [k, o] of Object.entries({ tema: TEMAS, letra: LETRAS, tamanho: TAMANHOS, modo: MODOS })) {
    if (!Object.hasOwn(o, form.get(k) || "")) throw erro(400, "Escolha uma das opções da lista.");
    site[k] = form.get(k);
  }
  if (Object.hasOwn(SERVICOS, form.get("ouvirEm") || "")) site.ouvirEm = form.get("ouvirEm");
  for (const k of ["cor", "cor2", "cor3"]) {
    if (!form.has(k) && k !== "cor") continue;
    if (!/^#[0-9a-f]{6}$/i.test(form.get(k) || "")) throw erro(400, "Cor inválida.");
    site[k] = form.get(k);
  }
  for (const k of ["diaComeca", "noiteComeca"])
    if (/^\d{1,2}$/.test(form.get(k) || "") && +form.get(k) <= 23) site[k] = +form.get(k);
  const niver = (form.get("aniversario") || "").trim().match(/^(\d{1,2})\/(\d{1,2})$/);
  if (
    (form.get("aniversario") || "").trim() &&
    (!niver || +niver[1] < 1 || +niver[1] > 31 || +niver[2] < 1 || +niver[2] > 12)
  )
    throw erro(400, "Escreva o aniversário como dia/mês, por exemplo 10/11.");
  site.aniversario = niver ? `${niver[2].padStart(2, "0")}-${niver[1].padStart(2, "0")}` : "";
  await trocarFotoDoTopo(site, form);
  await trocarImagemDoMenu(site, form);
  site.titulo = (form.get("titulo") || "").trim();
  if (!site.titulo) throw erro(400, "O blog precisa de um nome.");
  site.descricao = (form.get("descricao") || "").trim();
  for (const k of ["usarCor", "epocas", ...Object.keys(MOSTRAR), ...Object.keys(PARTES)]) site[k] = form.has(k);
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
