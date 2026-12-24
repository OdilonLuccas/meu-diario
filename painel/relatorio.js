// O relatório mensal de uso: como foi o mês no diário (constância, palavras, metas), comparado com o mês anterior.
// A Retrospectiva mostra o que aconteceu; o relatório mostra o hábito.
import { agora, esc, lerDados } from "./comum.js";
import { listar, lerItens } from "./dados.js";
import { progresso } from "../config/metas.js";
import { doDiario } from "../config/personalizar.js";
import { MINUTOS_POR_FILME, PAGINAS_POR_HORA, tempoNasRedes } from "../config/tempo-redes.js";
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
  const [textos, livros, filmes, musicas, web, metas, ouvidas, redes, site] = await Promise.all([
    listar("diario"),
    lerItens("livros"),
    lerItens("filmes"),
    lerItens("musicas"),
    lerItens("web"),
    lerItens("metas").catch(() => []),
    lerDados("ouvidas").catch(() => ({ tempo: {} })),
    lerDados("redes").catch(() => ({ dias: {} })),
    lerDados("site").catch(() => ({})),
  ]);
  const antes = doDiario(site).redesAntes;
  return { textos, livros, filmes, itens: [...livros, ...filmes, ...musicas, ...web], metas, ouvidas, redes, antes };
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

// Longe das redes sociais: o que a pessoa anotou no mês e o que isso rendeu
function redes(mes, d) {
  const escritos = d.textos.filter((t) => t.onde !== "rascunho").map((t) => t.data),
    r = tempoNasRedes(d.redes, mes, d.antes, escritos);
  if (!r) return "";
  const c = r.comparacao,
    partes = [
      `<p>Você anotou ${r.dias} ${r.dias === 1 ? "dia" : "dias"}, com ${r.mediaTexto} por dia, em média.</p>`,
      d.antes && r.ganho
        ? `<p class="ganho"><b>${r.ganhoTexto}</b> ganhos de volta, comparando com os ${d.antes} min por dia de antes.</p><p>Esse tempo dá para ler umas ${r.paginas.toLocaleString("pt-BR")} páginas (${PAGINAS_POR_HORA} por hora)${r.filmes ? ` ou ver ${r.filmes} ${r.filmes === 1 ? "filme" : "filmes"} (${MINUTOS_POR_FILME} min cada)` : ""}.</p>`
        : d.antes
          ? `<p>Neste mês o tempo nas redes ficou igual ou acima dos ${d.antes} min por dia de antes.</p>`
          : `<p>Diga em <a href="/painel/personalizar#s-redes">Ajustes › Cada parte do diário</a> quanto usava antes, para ver o tempo que ganhou.</p>`,
      c
        ? `<p>Nos dias com menos redes, você escreveu em ${c.escreveuMenos} de ${c.menos}; nos dias com mais, em ${c.escreveuMais} de ${c.mais}.</p>`
        : "",
    ];
  return `<h2>Longe das redes sociais</h2>${partes.join("")}`;
}

export async function paginaRelatorio(q) {
  const d = await tudo();
  const datas = [
    ...d.textos.map((t) => t.data),
    ...d.livros.map((l) => l.terminado),
    ...d.filmes.map((f) => f.visto),
    ...d.itens.flatMap((i) => (i.sentimentos || []).map((c) => c.data)),
    ...Object.keys(d.ouvidas.tempo || {}),
    ...Object.keys(d.redes.dias || {}),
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

  // as metas: as que contam sozinhas, até o fim do mês do relatório; as outras, só no mês atual (guardam o valor de hoje)
  const hoje = agora().slice(0, 10),
    fimDoMes = `${mes}-${String(diasNoMes(mes)).padStart(2, "0")}`,
    ate = fimDoMes < hoje ? fimDoMes : hoje;
  const metas = d.metas
    .filter((m) => m.situacao !== "pausada" && (m.formato === "conta sozinho" || mes === hoje.slice(0, 7)))
    .map((m) => ({ m, p: progresso(m, d, ate) }))
    .filter(({ m, p }) => p && (!p.de || p.de <= ate) && (!m.prazo || m.prazo.slice(0, 7) >= mes));
  const linhaDaMeta = ({ m, p }) =>
    `<li>${m.icone ? `${esc(m.icone)} ` : ""}<b>${esc(m.titulo)}</b>: ${p.feito} de ${p.alvo}${p.unidade ? ` ${esc(p.unidade)}` : ""}${
      p.pronto
        ? ". Meta alcançada!"
        : p.ritmo
          ? p.ritmo.emDia
            ? `. Em dia (o combinado era ${p.ritmo.esperado}).`
            : `. Faltam ${p.ritmo.falta} para ficar em dia.`
          : "."
    }</li>`;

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
${metas.length ? `<h2>Metas</h2><ul class="metas-relatorio">${metas.map(linhaDaMeta).join("")}</ul>` : ""}
${redes(mes, d)}
${n.humores.length ? `<h2>Como você se sentiu</h2><p>${n.humores.map(([h, v]) => `${esc(h)} (${v} ${v === 1 ? "vez" : "vezes"})`).join(", ")}.</p>` : ""}
${n.diaPreferido ? `<h2>Seu dia de escrever</h2><p>Você mais escreveu às ${n.diaPreferido}s${n.diaPreferido === "sábado" || n.diaPreferido === "domingo" ? "" : "-feiras"}.</p>` : ""}
${n.livros.length || n.filmes.length ? `<h2>O que terminou</h2><p>${[...n.livros.map((l) => `📖 ${esc(l.titulo)}`), ...n.filmes.map((f) => `🎬 ${esc(f.titulo)}`)].join("<br>")}</p>` : ""}
<p class="nao-imprime"><a href="/blog/retrospectiva/">Ver a Retrospectiva</a> · <button type="button" class="leve" onclick="print()">Salvar como PDF</button></p>
<script>try{localStorage.setItem("relatorio-visto","${mes}")}catch{}</script>`,
    "ajustes",
  );
}
