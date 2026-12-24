// Estudos › Cartões de revisão: criar e revisar cartões de pergunta e resposta de cada matéria. As respostas são
// gravadas sem remontar o diário a cada cartão (a página dos Estudos é remontada um pouco depois, de uma vez).
import { randomUUID } from "node:crypto";
import { agora, erro, esc, lerDados } from "./comum.js";
import { gravarItens, lerItens } from "./dados.js";
import { casca } from "./telas.js";
import { cartoesDoDia, diaEfetivo, lerCartoes, responderCartao, RESPOSTAS } from "../config/estudos.js";

const hoje = () => agora().slice(0, 10);
const rotina = async () => (await lerDados("site").catch(() => ({}))).rotina;
const materias = async () => (await lerItens("estudos")).filter((i) => i.formato !== "prova");
const quebras = (t) => esc(t).replace(/\n/g, "<br>");

export async function paginaCartoes(q) {
  return q.get("revisar") !== null ? revisar(q) : organizar(q);
}

async function organizar(q) {
  const lista = await materias(),
    m = lista.find((x) => x.id === q.get("id")) || lista[0];
  if (!m)
    return casca(
      "Cartões de revisão",
      `<h1>Cartões de revisão</h1><p>Primeiro, adicione uma matéria nos Estudos.</p><p><a class="botao" href="/painel/estudos?formato=mat%C3%A9ria">Adicionar matéria</a></p>`,
      "estudos",
    );
  const r = await rotina(),
    d = hoje(),
    cartoes = m.cartoes || [],
    paraHoje = cartoesDoDia([m], d, r).length;
  const ok = { salvo: "Pronto, guardado.", apagado: "Cartão apagado." }[q.get("ok")];
  return casca(
    "Cartões de revisão",
    `<h1>Cartões de revisão</h1>${ok ? `<p class="aviso" role="status">${ok}</p>` : ""}
${lista.length > 1 ? `<nav class="escolher-materia" aria-label="Matérias">${lista.map((x) => `<a href="/painel/cartoes?id=${esc(x.id)}"${x.id === m.id ? ' aria-current="page"' : ""}>${esc(x.titulo)} <small>${(x.cartoes || []).length}</small></a>`).join("")}</nav>` : ""}
<h2>${esc(m.titulo)}</h2>
<p>${cartoes.length ? `${cartoes.length === 1 ? "1 cartão" : cartoes.length + " cartões"}, ${paraHoje ? `<b>${paraHoje} para revisar hoje</b>.` : "nenhum para hoje."}` : "Nenhum cartão ainda. Escreva uma pergunta e a resposta: o diário mostra de novo no dia certo."}${paraHoje ? ` <a class="botao" href="/painel/cartoes?revisar&id=${esc(m.id)}">Revisar agora</a>` : ""}</p>
<form method="post" action="/painel/cartoes/somar" class="ficha cartao"><input type="hidden" name="id" value="${esc(m.id)}">
<label>Pergunta<textarea name="frente" rows="2" maxlength="500" placeholder="Ex.: Quando ocorre a crase?"></textarea></label>
<label>Resposta<textarea name="verso" rows="3" maxlength="1000" placeholder="Ex.: Na junção da preposição a com o artigo a."></textarea></label>
<details><summary>Colar vários de uma vez</summary><label>Um cartão por linha, com a pergunta e a resposta separadas por | (ou ponto e vírgula)<textarea name="varios" rows="6" placeholder="Capital do Brasil | Brasília&#10;2 + 2 | 4"></textarea></label></details>
<div class="acoes"><button>Adicionar</button></div></form>
${
  cartoes.length
    ? `<ul class="lista-cartoes">${cartoes
        .map(
          (c) =>
            `<li><div><b>${quebras(c.frente)}</b><p>${quebras(c.verso)}</p><small>${c.proxima && diaEfetivo(r, c.proxima) > d ? "Volta em " + esc(diaEfetivo(r, c.proxima).split("-").reverse().join("/")) : "Para hoje"}${c.vezes ? ` · revisado ${c.vezes}x${c.erros ? `, errou ${c.erros}` : ""}` : ""}</small></div><form method="post" action="/painel/cartoes/apagar"><input type="hidden" name="id" value="${esc(m.id)}"><input type="hidden" name="cartao" value="${esc(c.id)}"><button class="leve" data-apagar>Apagar</button></form></li>`,
        )
        .join("")}</ul>`
    : ""
}
<p><a href="/blog/estudos/">Voltar para Estudos</a></p>`,
    "estudos",
  );
}

async function revisar(q) {
  const so = q.get("id") || "",
    fila = cartoesDoDia(await lerItens("estudos"), hoje(), await rotina(), so);
  const volta = `/painel/cartoes?revisar${so ? "&id=" + encodeURIComponent(so) : ""}`;
  if (!fila.length)
    return casca(
      "Cartões de revisão",
      `<h1>Cartões de revisão</h1><section class="ficha cartao revisar-cartao fim"><h2>Pronto por hoje!</h2><p>Nenhum cartão para revisar agora. Eles voltam nos próximos dias de estudo.</p><p><a class="botao" href="/blog/estudos/">Voltar para Estudos</a> <a href="/painel/cartoes${so ? "?id=" + esc(so) : ""}">Ver os cartões</a></p></section>`,
      "estudos",
    );
  const { materia, id, cartao: c } = fila[0];
  return casca(
    "Cartões de revisão",
    `<h1>Cartões de revisão</h1><p class="dica">${fila.length === 1 ? "Último cartão de hoje" : `${fila.length} cartões para hoje`} · ${esc(materia)}</p>
<section class="ficha cartao revisar-cartao"><p class="frente">${quebras(c.frente)}</p>
<details><summary class="botao">Mostrar resposta</summary><p class="verso">${quebras(c.verso)}</p>
<form method="post" action="/painel/cartoes/responder" class="respostas"><input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="cartao" value="${esc(c.id)}"><input type="hidden" name="volta" value="${esc(volta)}">${RESPOSTAS.map(
      ([v, nome, frase]) =>
        `<button name="resposta" value="${v}" class="${v === "acertei" ? "" : "leve"}">${nome}<small>${frase}</small></button>`,
    ).join("")}</form></details></section>
<p><a href="/blog/estudos/">Parar por agora</a></p>`,
    "estudos",
  );
}

// As ações (na fila de gravação): devolvem para onde ir depois
export async function acaoCartoes(nome, f) {
  const itens = await lerItens("estudos"),
    m = itens.find((i) => i.id === f.get("id") && i.formato !== "prova");
  if (!m) throw erro(404, "Essa matéria não existe mais.");
  m.cartoes ||= [];
  if (nome === "somar") {
    const novos = [
      ...lerCartoes(f.get("varios")),
      ...(String(f.get("frente") || "").trim() && String(f.get("verso") || "").trim()
        ? [{ frente: f.get("frente").trim().slice(0, 500), verso: f.get("verso").trim().slice(0, 1000) }]
        : []),
    ];
    if (!novos.length) throw erro(400, "Escreva a pergunta e a resposta.");
    if (m.cartoes.length + novos.length > 2000) throw erro(400, "Uma matéria guarda até 2000 cartões.");
    for (const n of novos) m.cartoes.push({ id: randomUUID().slice(0, 8), ...n, caixa: 0, proxima: hoje() });
    await gravarItens("estudos", itens);
    return `/painel/cartoes?id=${encodeURIComponent(m.id)}&ok=salvo`;
  }
  const i = m.cartoes.findIndex((c) => c.id === f.get("cartao"));
  if (i < 0) throw erro(404, "Esse cartão não existe mais.");
  if (nome === "apagar") {
    m.cartoes.splice(i, 1);
    await gravarItens("estudos", itens);
    return `/painel/cartoes?id=${encodeURIComponent(m.id)}&ok=apagado`;
  }
  if (nome === "responder") {
    const r = f.get("resposta");
    if (!RESPOSTAS.some(([v]) => v === r)) throw erro(400, "Resposta inválida.");
    m.cartoes[i] = responderCartao(m.cartoes[i], r, hoje());
    await gravarItens("estudos", itens);
    const volta = String(f.get("volta") || "");
    return /^\/painel\/cartoes\?revisar(&id=[\w%-]{1,80})?$/.test(volta) ? volta : "/painel/cartoes?revisar";
  }
  throw erro(404, "Ação desconhecida.");
}
