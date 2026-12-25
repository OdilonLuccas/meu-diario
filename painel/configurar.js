// As respostas dos cartões de primeira vez (config/configurar.js) e a tela curta de boas-vindas.
import { unicos } from "../config/repetidos.js";
import { CHAVE_DA_PARTE, PERGUNTAS, anoDaMeta } from "../config/configurar.js";
import { MODOS, TEMAS } from "../config/aparencia.js";
import { SERVICOS } from "../config/ouvir.js";
import { metaDeLeitura } from "../config/metas.js";
import { doDiario } from "../config/personalizar.js";
import { erro, gravarDados, lerDados } from "./comum.js";
import { gravarItens, lerItens, salvar } from "./dados.js";
import { PARTES, TIPOS } from "./tipos.js";

const linhas = (t, max, tam) =>
  [
    ...new Set(
      String(t || "")
        .split(/\r?\n/)
        .map((l) => l.trim().slice(0, tam))
        .filter(Boolean),
    ),
  ].slice(0, max);
const formulario = (o) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

// Devolve para onde ir depois
export async function configurar(form) {
  const parte = form.get("parte") || "",
    acao = form.get("acao") || "pronto";
  if (!Object.hasOwn(PERGUNTAS, parte)) throw erro(400, "Parte desconhecida.");
  if (!["pronto", "depois", "desligar", "sem-cartoes"].includes(acao)) throw erro(400, "Escolha uma das opções.");
  const volta = parte === "diario" ? "/blog/" : TIPOS[parte].ver;

  if (acao === "pronto") {
    const topo = form.has("topo");
    if (parte === "estudos") {
      // primeiro o que pode dar erro (a data), antes de guardar qualquer coisa
      const prova = (form.get("prova") || "").trim().slice(0, 80),
        data = form.get("data") || "";
      if (data && !/^\d{4}-\d{2}-\d{2}$/.test(data)) throw erro(400, "Data da prova inválida.");
      if (prova) await salvar("estudos", formulario({ formato: "prova", titulo: prova, data }));
      for (const m of linhas(form.get("materias"), 15, 60))
        await salvar("estudos", formulario({ formato: "matéria", titulo: m }));
    }
    if (parte === "web" && (form.get("link") || "").trim()) {
      if (!/^https?:\/\/\S+$/i.test(form.get("link").trim()))
        throw erro(400, "Esse link não parece um endereço da internet.");
      await salvar("web", formulario({ link: form.get("link").trim() }));
    }
    if (parte === "livros" && [6, 12, 24].includes(+form.get("meta"))) {
      const ano = anoDaMeta(),
        metas = await lerItens("metas");
      if (!metas.some((m) => m.id === `leitura-${ano}`)) {
        metas.unshift(metaDeLeitura(ano, +form.get("meta"), topo));
        await gravarItens("metas", metas);
      }
    }
    const site = await lerDados("site");
    if (parte === "diario") {
      const escolhidos = form.getAll("habito").map((h) => String(h).trim().slice(0, 40)),
        outro = (form.get("outro") || "").trim().slice(0, 40);
      const habitos = unicos([...escolhidos, outro]).slice(0, 12);
      site.diario = { ...doDiario(site), habitos };
    }
    if (parte === "musicas" && Object.hasOwn(SERVICOS, form.get("ouvirEm") || "")) site.ouvirEm = form.get("ouvirEm");
    const k = {
      livros: "mostrarLivros",
      filmes: "mostrarFilmes",
      musicas: "mostrarMusicas",
      jogos: "mostrarJogos",
      estudos: "mostrarProva",
    }[parte];
    if (k) site[k] = topo;
    site.configurado = { ...(site.configurado || {}), [parte]: "feito" };
    await gravarDados("site", site);
    return volta;
  }
  const site = await lerDados("site");
  if (acao === "sem-cartoes") {
    // nenhuma parte pergunta mais (volta em Ajustes › Lembretes, avisos e dicas)
    site.avisos = { ...(site.avisos || {}), primeiraVez: false };
    await gravarDados("site", site);
    return volta;
  }
  site.configurado = { ...(site.configurado || {}), [parte]: acao };
  if (acao === "desligar" && CHAVE_DA_PARTE[parte]) site[CHAVE_DA_PARTE[parte]] = false;
  await gravarDados("site", site);
  return acao === "desligar" ? "/blog/" : volta;
}

// A tela curta de boas-vindas (Primeiros passos): só o nome e as cores. O resto cada parte pergunta quando for usada.
export async function salvarComeco(form) {
  const site = await lerDados("site");
  const titulo = (form.get("titulo") || "").trim().slice(0, 60);
  if (!titulo) throw erro(400, "O diário precisa de um nome.");
  site.titulo = titulo;
  if (form.has("descricao")) site.descricao = (form.get("descricao") || "").trim().slice(0, 160);
  if (Object.hasOwn(TEMAS, form.get("tema") || "")) site.tema = form.get("tema");
  if (Object.hasOwn(MODOS, form.get("modo") || "")) site.modo = form.get("modo");
  for (const k of ["diaComeca", "noiteComeca"])
    if (/^\d{1,2}$/.test(form.get(k) || "") && +form.get(k) <= 23) site[k] = +form.get(k);
  // as partes que a pessoa escolheu usar (o passo "O que mais você quer guardar?"); sem o passo, ficam como estão
  if (form.has("partesEscolhidas"))
    for (const [k, [, , , cartao]] of Object.entries(PARTES)) {
      site[k] = form.has(k);
      if (!site[k] && cartao) site[cartao] = false; // parte desligada: o cartão dela some do topo
    }
  await gravarDados("site", site);
}
