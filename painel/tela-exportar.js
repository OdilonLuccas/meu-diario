// Exportar: junta os textos de um período numa página limpa, pronta para "Salvar como PDF" ou imprimir.
import { esc } from "./comum.js";
import { listar } from "./dados.js";
import { casca } from "./telas.js";
import MarkdownIt from "markdown-it";
import { comAudio } from "../config/midia.js";

const md = comAudio(new MarkdownIt({ html: true, breaks: true }), { impresso: true }); // os áudios viram uma linha no papel
const MES = /^\d{4}-\d{2}$/;
const MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split(" ");
const dataLonga = (d) => {
  const [a, m, dia] = d.split("-");
  return `${+dia} de ${MESES[+m - 1]} de ${a}`;
};
const mesLongo = (m) => `${MESES[+m.slice(5) - 1]} de ${m.slice(0, 4)}`;

export async function paginaExportar(q) {
  const textos = (await listar("diario")).filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.data)).reverse(); // mais antigos primeiro
  const meses = [...new Set(textos.map((t) => t.data.slice(0, 7)))];
  const hoje = new Date().toLocaleString("sv-SE").slice(0, 7);
  const de = MES.test(q.get("de") || "") ? q.get("de") : meses[0] || hoje,
    ate = MES.test(q.get("ate") || "") ? q.get("ate") : meses.at(-1) || hoje,
    rascunhos = q.get("rascunhos") === "1";
  const opcoes = (sel) =>
    (meses.length ? meses : [hoje])
      .map((m) => `<option value="${m}"${m === sel ? " selected" : ""}>${mesLongo(m)}</option>`)
      .join("");
  const escolha = `<h1 class="nao-imprime">Exportar para PDF</h1>
<form class="ficha cartao nao-imprime" method="get" action="/painel/exportar">
<p>Escolha o período. Depois clique em <b>Salvar como PDF</b> e, na janela que abrir, escolha <b>Salvar como PDF</b> em "Destino" (ou uma impressora).</p>
<label>De<select name="de">${opcoes(de)}</select></label><label>Até<select name="ate">${opcoes(ate)}</select></label>
<label class="marca"><input type="checkbox" name="rascunhos" value="1"${rascunhos ? " checked" : ""}> Incluir rascunhos</label>
<input type="hidden" name="ver" value="1"><div class="acoes"><button>Mostrar os textos</button></div></form>`;
  if (!q.get("ver")) return casca("Exportar para PDF", escolha, "ajustes");

  const [a, b] = de <= ate ? [de, ate] : [ate, de];
  const escolhidos = textos.filter(
    (t) => t.data.slice(0, 7) >= a && t.data.slice(0, 7) <= b && (rascunhos || t.onde !== "rascunho"),
  );
  const corpo = escolhidos
    .map(
      (
        t,
      ) => `<article class="exportado"><p class="quando">${dataLonga(t.data)}${t.humor.length ? ` · ${t.humor.map(esc).join(", ")}` : ""}</p>
${t.titulo ? `<h2>${esc(t.titulo)}</h2>` : ""}${md.render(t.texto).replaceAll('src="/fotos/', 'src="/blog/fotos/')}</article>`,
    )
    .join("");
  const periodo = a === b ? mesLongo(a) : `${mesLongo(a)} a ${mesLongo(b)}`;
  return casca(
    "Exportar para PDF",
    `${escolha}
<p class="nao-imprime"><b>${escolhidos.length}</b> ${escolhidos.length === 1 ? "texto" : "textos"} de ${periodo}. <button type="button" onclick="print()">Salvar como PDF</button></p>
<section class="exportar"><h1 class="capa-exportar">Diário<br><small>${periodo}</small></h1>${corpo || "<p>Nenhum texto nesse período.</p>"}</section>`,
    "ajustes",
  );
}
