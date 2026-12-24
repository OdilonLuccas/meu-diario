// Biblioteca: traz os livros de um arquivo CSV (o "Export Library" do Goodreads ou uma planilha com Título e Autor).
import { randomUUID } from "node:crypto";
import path from "node:path";
import { buscar, guardar } from "./buscar.js";
import { agora, erro, RAIZ } from "./comum.js";
import { gravarItens, lerItens } from "./dados.js";
import { casca } from "./telas.js";

const norma = (t) =>
  String(t || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// CSV com vírgula ou ponto e vírgula, aspas e quebras de linha dentro das aspas
export function lerCSV(texto) {
  const t = String(texto || "").replace(/^\uFEFF/, ""),
    primeira = t.split("\n")[0],
    sep = (primeira.match(/;/g) || []).length > (primeira.match(/,/g) || []).length ? ";" : ",";
  const linhas = [];
  let linha = [],
    campo = "",
    aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') ((campo += '"'), i++);
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) (linha.push(campo), (campo = ""));
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      linha.push(campo);
      if (linha.some((x) => x.trim())) linhas.push(linha);
      ((linha = []), (campo = ""));
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x.trim())) linhas.push(linha);
  return linhas;
}

const COLUNAS = {
  titulo: ["title", "titulo", "título", "livro", "nome"],
  autor: ["author", "autor", "autora", "autores", "author l-f"],
  situacao: ["exclusive shelf", "shelf", "status", "situacao", "situação", "estante", "prateleira"],
  nota: ["my rating", "rating", "nota", "avaliacao", "avaliação"],
  paginas: ["number of pages", "pages", "paginas", "páginas"],
  terminado: ["date read", "lido em", "terminado", "data de leitura"],
  opiniao: ["my review", "review", "resenha", "opiniao", "opinião"],
};
const SITUACAO = (s) => {
  const v = norma(s);
  if (/^(read|lido|lidos|ja li|leu)$/.test(v)) return "lido";
  if (/(currently|lendo|reading)/.test(v)) return "lendo";
  return "quero ler";
};
const data = (d) => {
  const v = String(d || "").trim();
  let m = v.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
};

// Devolve os livros do arquivo, já no formato da Biblioteca (sem os que já estão nela)
export async function livrosDoCSV(texto) {
  const [cab, ...linhas] = lerCSV(texto);
  if (!cab) throw erro(400, "O arquivo está vazio.");
  const nomes = cab.map((c) => norma(c).replace(/ /g, " "));
  const col = Object.fromEntries(
    Object.entries(COLUNAS).map(([k, lista]) => [k, nomes.findIndex((n) => lista.map(norma).includes(n))]),
  );
  if (col.titulo < 0) throw erro(400, "Não achei a coluna do título (Title ou Título) na primeira linha do arquivo.");
  const tenho = new Set((await lerItens("livros")).map((l) => norma(l.titulo) + "|" + norma(l.autor))),
    vistos = new Set();
  const pega = (l, k) => (col[k] >= 0 ? String(l[col[k]] || "").trim() : "");
  return linhas
    .map((l) => {
      const situacao = SITUACAO(pega(l, "situacao")),
        nota = String(Math.round(+pega(l, "nota") || 0));
      return {
        titulo: pega(l, "titulo").slice(0, 200),
        autor: pega(l, "autor").slice(0, 120),
        situacao,
        ...(situacao === "lido" && +nota >= 1 && +nota <= 5 ? { nota } : {}),
        ...(situacao === "lido" && data(pega(l, "terminado")) ? { terminado: data(pega(l, "terminado")) } : {}),
        ...(/^\d{1,5}$/.test(pega(l, "paginas")) && +pega(l, "paginas") > 0 ? { paginas: pega(l, "paginas") } : {}),
        ...(pega(l, "opiniao")
          ? {
              opiniao: pega(l, "opiniao")
                .replace(/<br\s*\/?>/gi, "\n")
                .slice(0, 4000),
            }
          : {}),
      };
    })
    .filter((l) => {
      const k = norma(l.titulo) + "|" + norma(l.autor);
      return l.titulo && !tenho.has(k) && !vistos.has(k) && vistos.add(k);
    })
    .slice(0, 2000);
}

export async function paginaImportarLivros() {
  return casca(
    "Trazer livros",
    `<a class="voltar" href="/blog/biblioteca/">Voltar para a biblioteca</a><h1>Trazer livros de outro lugar</h1>
<p>Do <b>Goodreads</b>: entre no site, vá em <i>My Books</i> › <i>Import and export</i> › <i>Export Library</i> e baixe o arquivo. Do <b>Skoob</b> ou de uma <b>planilha</b>: salve como CSV com, pelo menos, a coluna <i>Título</i> (e, se tiver, <i>Autor</i>, <i>Status</i>, <i>Nota</i> e <i>Páginas</i>).</p>
<form class="ficha" method="post" action="/painel/livros/importar" id="importar"><input type="hidden" name="csv">
<label>O arquivo (CSV)<input type="file" id="arquivo-csv" accept=".csv,text/csv" required></label>
<p class="dica" id="achei" role="status"></p>
<label class="marca"><input type="checkbox" name="capas" value="sim" checked>Procurar as capas (envia só o título e o autor de cada livro para a Apple e a Open Library; nos primeiros 60)</label>
<p class="dica">Os livros que já estão na biblioteca ficam de fora. "Lido", "lendo" e "quero ler" vão para a prateleira certa.</p>
<div class="barra-salvar"><button class="principal" id="trazer" disabled>Trazer os livros</button></div></form>
<script>
const f = document.getElementById("importar");
document.getElementById("arquivo-csv").addEventListener("change", async (e) => {
  const arq = e.target.files[0];
  if (!arq) return;
  const t = await arq.text();
  f.csv.value = t;
  const n = Math.max(0, t.split(/\\r?\\n/).filter((l) => l.trim()).length - 1);
  document.getElementById("achei").textContent = n ? "O arquivo tem umas " + n + " linhas." : "O arquivo parece vazio.";
  document.getElementById("trazer").disabled = !n;
});
f.addEventListener("submit", () => {
  const b = document.getElementById("trazer");
  b.disabled = true;
  b.textContent = "Trazendo… (com as capas, pode levar alguns minutos)";
});
</script>`,
    "livros",
  );
}

export async function importarLivros(form) {
  const novos = await livrosDoCSV(form.get("csv")),
    capas = form.get("capas") === "sim",
    itens = await lerItens("livros"),
    hoje = agora().slice(0, 10);
  for (const [n, l] of novos.entries()) {
    const item = { id: randomUUID(), ...l, guardado: hoje };
    if (capas && n < 60) {
      const achou = (await buscar("livros", `${l.titulo} ${l.autor}`.trim()).catch(() => []))[0];
      if (achou?.img) {
        const capa = await guardar(achou.img, path.join(RAIZ, "capas")).catch(() => "");
        if (capa) item.capa = capa;
        if (achou.resumo) item.resumo = achou.resumo;
      }
    }
    itens.push(item);
  }
  await gravarItens("livros", itens);
  return novos.length;
}
