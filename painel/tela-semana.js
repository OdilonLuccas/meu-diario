// Ajustes › Resumo da semana: como foi a semana no diário (de segunda a domingo). O aviso de domingo abre aqui.
import { agora, esc } from "./comum.js";
import { semanaDe } from "./lembrete.js";
import { casca } from "./telas.js";
import { somaDias } from "../config/estudos.js";
import { domingoDaSemana } from "../config/semana.js";

const curta = (d) => `${+d.slice(8)}/${+d.slice(5, 7)}`;
const TOM = { bom: "dia bom", meio: "no meio", dificil: "dia difícil" };

export async function paginaSemana(q) {
  const hoje = agora().slice(0, 10),
    atual = domingoDaSemana(hoje),
    pedido = q.get("domingo") || "",
    domingo = /^\d{4}-\d\d-\d\d$/.test(pedido) && pedido <= atual ? domingoDaSemana(pedido) : atual;
  const r = await semanaDe(domingo),
    estaSemana = domingo === atual;
  const linha = (rotulo, valor) => (valor ? `<li><span>${rotulo}</span><b>${valor}</b></li>` : "");
  const terminados = [...r.livros.map((t) => "📚 " + t), ...r.filmes.map((t) => "🎬 " + t)];
  return casca(
    "Resumo da semana",
    `<h1>Resumo da semana</h1>
<p class="dica">${estaSemana ? "Esta semana (até agora)" : "Semana"}: de ${curta(r.inicio)} a ${curta(r.domingo)}.</p>
<nav class="semanas" aria-label="Outras semanas"><a href="/painel/semana?domingo=${somaDias(domingo, -7)}">← Semana anterior</a>${estaSemana ? "" : `<a href="/painel/semana?domingo=${somaDias(domingo, 7)}">Semana seguinte →</a>`}</nav>
<section class="ficha cartao"><h2>${r.escritos} de 7 dias escritos</h2>
<ol class="semana-dias" aria-label="Os dias da semana">${r.dias
      .map(
        (d) =>
          `<li class="${d.escreveu ? "escreveu" : ""} ${d.tom}" title="${esc(d.escreveu ? TOM[d.tom] || "escrito" : d.data > hoje ? "ainda não chegou" : "sem texto")}"><small>${d.sem}</small><b>${d.dia}</b><span class="sr">${d.escreveu ? "escrito" + (d.tom ? ", " + TOM[d.tom] : "") : "sem texto"}</span></li>`,
      )
      .join("")}</ol>
<ul class="numeros-semana">${linha("Palavras", r.palavras ? r.palavras.toLocaleString("pt-BR") : "")}${linha("Dias bons", r.tons.bom)}${linha("Dias difíceis", r.tons.dificil)}${linha("O que mais senti", r.sentimentos.map((s) => esc(s.nome)).join(", "))}</ul></section>
${
  r.min || r.revisoes || r.cartoes
    ? `<section class="ficha cartao"><h2>Estudos</h2><ul class="numeros-semana">${linha("Tempo de estudo", r.min ? r.estudo : "")}${linha("Questões", r.questoes ? `${r.questoes}${r.pctAcertos !== null ? ` (${r.pctAcertos}% de acertos)` : ""}` : "")}${linha("Revisões feitas", r.revisoes)}${linha("Cartões revisados", r.cartoes)}</ul></section>`
    : ""
}
${terminados.length ? `<section class="ficha cartao"><h2>Terminei</h2><ul>${terminados.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></section>` : ""}
<p><a class="botao" href="/painel/diario">Escrever sobre a semana</a></p>
<p class="dica">No domingo, o lembrete traz este resumo (Ajustes › Lembretes, avisos e dicas).</p>`,
    "ajustes",
  );
}
