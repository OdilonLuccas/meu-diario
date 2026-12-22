// O relatório mensal de uso: como foi o mês no diário (constância, palavras, metas), comparado com o mês anterior.
// A Retrospectiva mostra o que aconteceu; o relatório mostra o hábito.
import { agora, esc, lerDados } from "./comum.js";
import { listar, lerItens } from "./dados.js";
import { casca } from "./telas.js";

const MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split(" ");
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MES = /^\d{4}-\d{2}$/;
const nomeDoMes = (m) => `${MESES[+m.slice(5) - 1]} de ${m.slice(0, 4)}`;
const mesAnterior = (m) => {
  const [a, n] = m.split("-").map(Number);
  return n === 1 ? `${a - 1}-12` : `${a}-${String(n - 1).padStart(2, "0")}`;
};
const diasNoMes = (m) => new Date(+m.slice(0, 4), +m.slice(5), 0).getDate();
const palavras = (t) =>
  (t.replace(/!\[[^\]]*\]\([^)]*\)|<[^>]+>|[#*_>`~-]/g, " ").match(/[\p{L}\p{N}]+/gu) || []).length;
const tempo = (seg) => {
  const min = Math.round(seg / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`;
};

async function tudo() {
  const [textos, livros, filmes, musicas, web, metas, ouvidas] = await Promise.all([
    listar("diario"),
    lerItens("livros"),
    lerItens("filmes"),
    lerItens("musicas"),
    lerItens("web"),
    lerDados("metas").catch(() => ({})),
    lerDados("ouvidas").catch(() => ({ tempo: {} })),
  ]);
  return { textos, livros, filmes, itens: [...livros, ...filmes, ...musicas, ...web], metas, ouvidas };
}

// Os números de um mês ("AAAA-MM").
function numeros(mes, d) {
  const no = (data) => typeof data === "string" && data.startsWith(mes);
  const textos = d.textos.filter((t) => no(t.data) && t.onde !== "rascunho");
  const dias = [...new Set(textos.map((t) => t.data))].sort();
  let seq = 0,
    maior = 0,
    antes = null;
  for (const dia of dias) {
    const ontem = antes && new Date(new Date(dia + "T12:00").getTime() - 864e5).toLocaleString("sv-SE").slice(0, 10);
    seq = antes === ontem ? seq + 1 : 1;
    maior = Math.max(maior, seq);
    antes = dia;
  }
  const porDia = new Map();
  for (const t of textos) {
    const s = new Date(t.data + "T12:00").getDay();
    porDia.set(s, (porDia.get(s) || 0) + 1);
  }
  const humores = new Map();
  const comentarios = d.itens.flatMap((i) => i.sentimentos || []).filter((c) => no(c.data));
  for (const h of [...textos.flatMap((t) => t.humor), ...comentarios.flatMap((c) => c.humor || [])])
    humores.set(h, (humores.get(h) || 0) + 1);
  const seg = Object.values(d.ouvidas.tempo?.[mes] || {}).reduce((s, o) => s + (Number(o.seg) || 0), 0);
  const hoje = agora().slice(0, 10);
  const corridos = hoje.startsWith(mes) ? +hoje.slice(8, 10) : diasNoMes(mes);
  return {
    textos: textos.length,
    dias: dias.length,
    corridos,
    maior,
    palavras: textos.reduce((s, t) => s + palavras(t.texto), 0),
    diaPreferido: porDia.size ? SEMANA[[...porDia].sort((a, b) => b[1] - a[1])[0][0]] : "",
    humores: [...humores].sort((a, b) => b[1] - a[1]).slice(0, 3),
    livros: d.livros.filter((l) => l.situacao === "lido" && no(l.terminado)),
    filmes: d.filmes.filter((f) => f.situacao === "já vi" && no(f.visto)),
    comentarios: comentarios.length,
    seg,
  };
}

// Há algo para contar nesse mês?
export async function temRelatorio(mes) {
  const n = numeros(mes, await tudo());
  return !!(n.textos || n.livros.length || n.filmes.length || n.comentarios || n.seg);
}
export const mesPassado = () => mesAnterior(agora().slice(0, 7));

const compara = (agora, antes, unidade = "") => {
  if (antes === undefined || agora === antes) return antes === undefined ? "" : `<small>igual ao mês anterior</small>`;
  const dif = agora - antes;
  return `<small class="${dif > 0 ? "subiu" : "desceu"}">${dif > 0 ? "▲" : "▼"} ${Math.abs(dif)}${unidade} que no mês anterior</small>`;
};

export async function paginaRelatorio(q) {
  const d = await tudo();
  const datas = [
    ...d.textos.map((t) => t.data),
    ...d.livros.map((l) => l.terminado),
    ...d.filmes.map((f) => f.visto),
    ...d.itens.flatMap((i) => (i.sentimentos || []).map((c) => c.data)),
    ...Object.keys(d.ouvidas.tempo || {}),
  ];
  const meses = [
    ...new Set(datas.filter((x) => typeof x === "string" && /^\d{4}-\d{2}/.test(x)).map((x) => x.slice(0, 7))),
  ]
    .sort()
    .reverse();
  const atual = agora().slice(0, 7);
  if (!meses.includes(atual)) meses.unshift(atual);
  const mes = MES.test(q.get("mes") || "") ? q.get("mes") : meses.includes(mesPassado()) ? mesPassado() : atual;
  const n = numeros(mes, d),
    a = numeros(mesAnterior(mes), d),
    temAntes = meses.includes(mesAnterior(mes));
  const ant = (k) => (temAntes ? a[k] : undefined);

  // a meta de livros: o total do ano dividido pelos 12 meses
  const meta = d.metas?.livros,
    porMes = meta && +meta.ano === +mes.slice(0, 4) && meta.total ? meta.total / 12 : 0;
  const lidosNoAno = d.livros.filter(
    (l) =>
      l.situacao === "lido" &&
      typeof l.terminado === "string" &&
      l.terminado.slice(0, 7) <= mes &&
      l.terminado.startsWith(mes.slice(0, 4)),
  ).length;
  const esperado = Math.round(porMes * +mes.slice(5));

  const frase =
    n.dias === 0
      ? "Neste mês o diário ficou em silêncio. Uma frase em Como foi hoje já conta."
      : n.dias >= n.corridos * 0.7
        ? "Que constância! Você escreveu na maior parte dos dias."
        : n.dias >= n.corridos * 0.3
          ? "Bom ritmo. Escrever um pouco a cada dia ajuda a manter o hábito."
          : "Alguns dias registrados. Uma frase por dia já faz diferença no fim do mês.";

  const opcoes = meses
    .map((m) => `<option value="${m}"${m === mes ? " selected" : ""}>${nomeDoMes(m)}</option>`)
    .join("");
  const cartao = (valor, nome, extra = "") => `<li><b>${valor}</b><span>${nome}</span>${extra}</li>`;
  return casca(
    "Relatório do mês",
    `<h1>Relatório de ${nomeDoMes(mes)}</h1>
<form class="nao-imprime escolher-mes" method="get" action="/painel/relatorio"><label>Mês <select name="mes" onchange="this.form.submit()">${opcoes}</select></label><noscript><button>Ver</button></noscript></form>
<p class="frase-relatorio">${frase}</p>
<ul class="relatorio">
${cartao(`${n.dias} de ${n.corridos}`, "dias com registro", compara(n.dias, ant("dias"), n.dias - (a.dias || 0) === 1 || n.dias - (a.dias || 0) === -1 ? " dia" : " dias"))}
${cartao(n.maior, n.maior === 1 ? "dia seguido, no máximo" : "dias seguidos, no máximo")}
${cartao(n.textos, n.textos === 1 ? "texto" : "textos", compara(n.textos, ant("textos")))}
${cartao(n.palavras.toLocaleString("pt-BR"), "palavras escritas", compara(n.palavras, ant("palavras")))}
${cartao(n.livros.length, n.livros.length === 1 ? "livro lido" : "livros lidos", compara(n.livros.length, ant("livros")?.length))}
${cartao(n.filmes.length, n.filmes.length === 1 ? "filme ou série" : "filmes e séries", compara(n.filmes.length, ant("filmes")?.length))}
${cartao(n.seg ? tempo(n.seg) : "0 min", "ouvindo na Discoteca")}
${cartao(n.comentarios, n.comentarios === 1 ? "comentário" : "comentários")}
</ul>
${porMes ? `<h2>Meta de livros de ${esc(meta.ano)}</h2><p>Até o fim de ${MESES[+mes.slice(5) - 1]}, o combinado era ler <b>${esperado}</b>; você leu <b>${lidosNoAno}</b>. ${lidosNoAno >= esperado ? "Meta em dia." : `Faltam ${esperado - lidosNoAno} para ficar em dia.`}</p>` : ""}
${n.humores.length ? `<h2>Como você se sentiu</h2><p>${n.humores.map(([h, v]) => `${esc(h)} (${v} ${v === 1 ? "vez" : "vezes"})`).join(", ")}.</p>` : ""}
${n.diaPreferido ? `<h2>Seu dia de escrever</h2><p>Você mais escreveu às ${n.diaPreferido}s${n.diaPreferido === "sábado" || n.diaPreferido === "domingo" ? "" : "-feiras"}.</p>` : ""}
${n.livros.length || n.filmes.length ? `<h2>O que terminou</h2><p>${[...n.livros.map((l) => `📖 ${esc(l.titulo)}`), ...n.filmes.map((f) => `🎬 ${esc(f.titulo)}`)].join("<br>")}</p>` : ""}
<p class="nao-imprime"><a href="/blog/retrospectiva/">Ver a Retrospectiva</a> · <button type="button" class="leve" onclick="print()">Salvar como PDF</button></p>
<script>try{localStorage.setItem("relatorio-visto","${mes}")}catch{}</script>`,
    "ajustes",
  );
}
