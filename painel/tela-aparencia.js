// A tela Aparência: paletas, letras, tamanhos, nome do blog e o que mostrar no topo.
import { LETRAS, MODOS, TAMANHOS, TEMAS } from "../config/aparencia.js";
import { SERVICOS } from "../config/ouvir.js";
import { esc, lerDados } from "./comum.js";
import { casca } from "./telas.js";
import { MOSTRAR } from "./tipos.js";

export async function paginaAparencia(q) {
  const s = { ouvirEm: "apple", mostrarFilmes: true, ...(await lerDados("site")) };
  const marca = (k, r) =>
    `<label class="marca"><input type="checkbox" name="${k}" value="sim"${s[k] ? " checked" : ""}>${r}</label>`;
  const radios = (k, o) =>
    Object.entries(o)
      .map(
        ([v, x]) =>
          `<label class="marca"><input type="radio" name="${k}" value="${v}"${s[k] === v ? " checked" : ""}>${x.nome}</label>`,
      )
      .join("");
  return casca(
    "Aparência",
    `<a class="voltar" href="/blog/">Voltar para o blog</a><h1>Aparência</h1><p>As cores e letras mudam aqui na hora. O blog só muda quando você salvar.</p>
<form class="ficha" id="aparencia" method="post" action="/painel/aparencia">
${[
  ["Paletas claras", true],
  ["Paletas vivas", false],
]
  .map(
    ([nome, claro]) =>
      `<fieldset><legend>${nome}</legend><div class="temas">${Object.entries(TEMAS)
        .filter(([, t]) => !!t.claro === claro)
        .map(
          ([k, t]) =>
            `<label><span class="cores">${[t.cor, t.cor2, ...t.livros.slice(1)].map((c) => `<i style="background:${c}"></i>`).join("")}</span><input type="radio" name="tema" value="${k}"${claro ? " data-claro" : ""}${s.tema === k ? " checked" : ""}>${t.nome}</label>`,
        )
        .join(
          "",
        )}</div>${claro ? '<p class="dica">Escolher uma destas liga o modo claro. Se preferir, dá para mudar em “Claro ou escuro”, mais abaixo.</p>' : ""}</fieldset>`,
  )
  .join("\n")}
<fieldset><legend>Minha própria cor</legend><label class="marca"><input type="color" name="cor" value="${esc(s.cor)}">Escolher a cor</label>${marca("usarCor", "Usar a minha cor no lugar da cor principal")}</fieldset>
<fieldset><legend>Claro ou escuro</legend>${radios("modo", MODOS)}</fieldset>
<fieldset><legend>Letra</legend>${radios("letra", LETRAS)}</fieldset>
<fieldset><legend>Tamanho da letra</legend>${radios("tamanho", TAMANHOS)}</fieldset>
<fieldset id="ouvir"><legend>Onde prefiro ouvir música</legend>${radios("ouvirEm", SERVICOS)}<p class="dica">Os outros continuam na setinha ao lado do botão.</p></fieldset>
<fieldset><legend>Mostrar no topo do diário</legend>${Object.entries(MOSTRAR)
      .map(([k, r]) => marca(k, r))
      .join("")}</fieldset>
<label>Nome do blog<input type="text" name="titulo" required value="${esc(s.titulo)}"></label>
<label>Frase de abertura<input type="text" name="descricao" value="${esc(s.descricao)}"></label>
<div class="acoes"><button>Salvar</button><a href="/painel/aparencia">Desfazer mudanças</a></div></form>
<script type="module" src="/painel/aparencia-ao-vivo.js"></script>`,
    "aparencia",
  );
}
