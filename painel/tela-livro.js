// Livro do ano: o ano inteiro num livrinho pronto para "Salvar como PDF" ou imprimir. Capa, o ano em números, cada mês
// com as frases do Dia a dia e as Páginas do diário (com as fotos), e no fim os livros lidos, os filmes vistos e as
// metas cumpridas. Textos trancados e rascunhos ficam de fora.
import { esc, lerDados } from "./comum.js";
import { listar } from "./dados.js";
import { casca } from "./telas.js";
import MarkdownIt from "markdown-it";
import { comAudio } from "../config/midia.js";

const md = comAudio(new MarkdownIt({ html: false, breaks: true }), { impresso: true }); // os áudios viram uma linha no papel
const MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split(" ");
const Mes = (m) => MESES[m][0].toUpperCase() + MESES[m].slice(1);
const diaMes = (d) => `${+d.slice(8)} de ${MESES[+d.slice(5, 7) - 1]}`;
const palavras = (t) => (String(t || "").match(/[\p{L}\p{N}]+/gu) || []).length;
const mil = (n) => n.toLocaleString("pt-BR");
const estrelas = (n) => (+n ? "★".repeat(+n) + "☆".repeat(5 - +n) : "");
const fotos = (html) => html.replaceAll('src="/fotos/', 'src="/blog/fotos/');

function maisComuns(lista, n = 3) {
  const conta = new Map();
  for (const x of lista) conta.set(x, (conta.get(x) || 0) + 1);
  return [...conta].sort((a, b) => b[1] - a[1]).slice(0, n);
}

export async function paginaLivro(q) {
  const [textos, livros, filmes, metas, site] = await Promise.all([
    listar("diario"),
    listar("livros"),
    listar("filmes"),
    listar("metas").catch(() => []),
    lerDados("site").catch(() => ({})),
  ]);
  const validos = textos.filter((t) => /^\d{4}-\d\d-\d\d$/.test(t.data) && t.onde !== "rascunho").reverse();
  const anos = [...new Set(validos.map((t) => t.data.slice(0, 4)))].sort().reverse();
  const ano = anos.includes(q.get("ano")) ? q.get("ano") : anos[0] || String(new Date().getFullYear());
  const comFrases = q.get("ver") ? q.get("frases") === "1" : true,
    comListas = q.get("ver") ? q.get("listas") === "1" : true;
  const escolha = `<h1 class="nao-imprime">Livro do ano</h1>
<form class="ficha cartao nao-imprime" method="get" action="/painel/livro">
<p>O ano inteiro num livrinho: capa, o ano em números, cada mês com os seus textos e fotos e, no fim, o que leu, viu e conquistou. Textos trancados e rascunhos ficam de fora.</p>
<label>Ano<select name="ano">${(anos.length ? anos : [ano]).map((a) => `<option${a === ano ? " selected" : ""}>${a}</option>`).join("")}</select></label>
<label class="marca"><input type="checkbox" name="frases" value="1"${comFrases ? " checked" : ""}> Frases do Dia a dia</label>
<label class="marca"><input type="checkbox" name="listas" value="1"${comListas ? " checked" : ""}> Livros, filmes e metas do ano</label>
<input type="hidden" name="ver" value="1"><div class="acoes"><button>Montar o livro</button></div></form>`;
  if (!q.get("ver")) return casca("Livro do ano", escolha, "ajustes");

  const doAno = validos.filter((t) => t.data.startsWith(ano));
  const trancados = doAno.filter((t) => t.trancado).length;
  const abertos = doAno.filter((t) => !t.trancado && (comFrases || t.onde === "pagina"));
  const lidos = livros.filter((l) => l.situacao === "lido" && (l.terminado || "").startsWith(ano));
  const vistos = filmes.filter((f) => f.situacao === "já vi" && (f.visto || "").startsWith(ano));
  const cumpridas = metas.filter((m) => m.situacao === "concluída" && (m.concluida || m.prazo || "").startsWith(ano));
  const dias = new Set(doAno.map((t) => t.data)).size;
  const total = doAno.filter((t) => !t.trancado).reduce((s, t) => s + palavras(t.texto), 0);
  const sentimentos = maisComuns(doAno.flatMap((t) => t.humor || []));

  const meses = MESES.map((_, i) => {
    const mes = `${ano}-${String(i + 1).padStart(2, "0")}`;
    const lista = abertos.filter((t) => t.data.startsWith(mes));
    if (!lista.length) return "";
    const corpo = lista
      .map((t) =>
        t.onde === "pagina"
          ? `<article class="livro-pagina"><p class="quando">${diaMes(t.data)}${t.humor.length ? ` · ${t.humor.map(esc).join(", ")}` : ""}</p>${t.titulo ? `<h3>${esc(t.titulo)}</h3>` : ""}${fotos(md.render(t.texto))}</article>`
          : `<p class="livro-frase"><span>${diaMes(t.data)}${t.humor.length ? ` · ${t.humor.map(esc).join(", ")}` : ""}</span>${esc(t.texto.trim())}</p>`,
      )
      .join("");
    return `<section class="livro-mes"><h2>${Mes(i)}</h2>${corpo}</section>`;
  }).join("");
  const sumario = MESES.map((_, i) => {
    const n = abertos.filter((t) => t.data.startsWith(`${ano}-${String(i + 1).padStart(2, "0")}`)).length;
    return n ? `<li><span>${Mes(i)}</span><span>${n} ${n === 1 ? "texto" : "textos"}</span></li>` : "";
  }).join("");
  const numero = (n, rotulo) => `<li><b>${mil(n)}</b>${rotulo}</li>`;
  const capa = (i) =>
    i.capa
      ? `<img src="/blog/capas/${encodeURIComponent(i.capa)}" alt="">`
      : `<span class="sem-capa" aria-hidden="true"></span>`;
  const listas = comListas
    ? [
        lidos.length &&
          `<section class="livro-lista"><h2>Lidos em ${ano}</h2><ul>${lidos.map((l) => `<li>${capa(l)}<span><b>${esc(l.titulo)}</b>${l.autor ? `<br>${esc(l.autor)}` : ""}${estrelas(l.nota) ? `<br><small>${estrelas(l.nota)}</small>` : ""}${l.opiniao ? `<br><i>${esc(l.opiniao)}</i>` : ""}</span></li>`).join("")}</ul></section>`,
        vistos.length &&
          `<section class="livro-lista"><h2>Vistos em ${ano}</h2><ul>${vistos.map((f) => `<li>${capa(f)}<span><b>${esc(f.titulo)}</b>${f.ano ? ` (${esc(f.ano)})` : ""}${estrelas(f.nota) ? `<br><small>${estrelas(f.nota)}</small>` : ""}${f.opiniao ? `<br><i>${esc(f.opiniao)}</i>` : ""}</span></li>`).join("")}</ul></section>`,
        cumpridas.length &&
          `<section class="livro-lista metas"><h2>Metas cumpridas</h2><ul>${cumpridas.map((m) => `<li><span><b>${m.icone ? esc(m.icone) + " " : ""}${esc(m.titulo)}</b></span></li>`).join("")}</ul></section>`,
      ]
        .filter(Boolean)
        .join("")
    : "";
  const hoje = new Date().toLocaleDateString("sv-SE");
  return casca(
    "Livro do ano",
    `${escolha}
<p class="nao-imprime"><b>${abertos.length}</b> ${abertos.length === 1 ? "texto" : "textos"} de ${ano}${trancados ? ` (${trancados} ${trancados === 1 ? "trancado fica" : "trancados ficam"} de fora)` : ""}. <button type="button" onclick="print()">Salvar como PDF</button></p>
<div class="livro-ano">
<section class="livro-capa"><p>${esc(site.titulo || "Meu diário")}</p><h1>${ano}</h1>${site.descricao ? `<p class="sub-capa">${esc(site.descricao)}</p>` : ""}</section>
<section class="livro-numeros"><h2>O ano em números</h2><ul>${numero(dias, dias === 1 ? "dia escrito" : "dias escritos")}${numero(doAno.length, doAno.length === 1 ? "texto" : "textos")}${numero(total, "palavras")}${numero(lidos.length, lidos.length === 1 ? "livro lido" : "livros lidos")}${numero(vistos.length, vistos.length === 1 ? "filme ou série" : "filmes e séries")}${numero(cumpridas.length, cumpridas.length === 1 ? "meta cumprida" : "metas cumpridas")}</ul>
${sentimentos.length ? `<p>O que mais senti: ${sentimentos.map(([h]) => `<b>${esc(h)}</b>`).join(", ")}.</p>` : ""}
${sumario ? `<h2>Os meses</h2><ol class="livro-sumario">${sumario}</ol>` : ""}</section>
${meses || `<p>Nenhum texto em ${ano}.</p>`}
${listas}
<p class="livro-fim">Feito com o Meu Diário em ${diaMes(hoje)} de ${hoje.slice(0, 4)}.</p>
</div>`,
    "ajustes",
  );
}
