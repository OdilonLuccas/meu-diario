// A tela Aparência: paletas, letras, tamanhos, nome do blog e o que mostrar no topo.
import { FORMATO, LETRAS, MODOS, TAMANHOS, TEMAS } from "../config/aparencia.js";
import { SERVICOS } from "../config/ouvir.js";
import { esc, lerDados } from "./comum.js";
import { casca } from "./telas.js";
import { MOSTRAR, PARTES } from "./tipos.js";

// Os ajustes que dá para escolher, em pedaços: usados na tela Aparência e nos Primeiros passos.
export const DICAS = {
  sempre: ["O tempo todo", "Uma dica no canto de vez em quando, enquanto você usa."],
  abrir: ["Só ao abrir", "Uma dica quando você abre o diário, e pronto."],
  nunca: ["Não mostrar", "Nenhuma dica. Os avisos importantes continuam."],
};
const PADRAO = {
  ...Object.fromEntries(Object.entries(FORMATO).map(([k, f]) => [k, Object.keys(f.opcoes)[0]])),
  ouvirEm: "apple",
  mostrarFilmes: true,
  dicas: "sempre",
  ...Object.fromEntries(Object.keys(PARTES).map((k) => [k, true])),
};
export const comPadrao = (site) => ({ ...PADRAO, ...site });

export function campos(s) {
  const marca = (k, r, frase = "") =>
    `<label class="marca"><input type="checkbox" name="${k}" value="sim"${s[k] ? " checked" : ""}><span>${r}${frase && `<br><small>${frase}</small>`}</span></label>`;
  const radios = (k, o) =>
    Object.entries(o)
      .map(
        ([v, x]) =>
          `<label class="marca"><input type="radio" name="${k}" value="${v}"${s[k] === v ? " checked" : ""}>${x.nome}</label>`,
      )
      .join("");
  return {
    paletas: [
      ["Paletas claras", "claro", "Escolher uma destas liga o modo claro. Dá para mudar em “Claro ou escuro”."],
      ["Paletas vivas", "", ""],
      ["Paletas profundas", "escuro", "Feitas para o modo escuro: escolher uma liga o escuro."],
    ]
      .map(
        ([nome, grupo, frase]) =>
          `<fieldset><legend>${nome}</legend><div class="temas">${Object.entries(TEMAS)
            .filter(([, t]) => (t.claro ? "claro" : t.escuro ? "escuro" : "") === grupo)
            .map(
              ([k, t]) =>
                `<label><span class="cores">${[t.cor, t.cor2, ...t.livros.slice(1)].map((c) => `<i style="background:${c}"></i>`).join("")}</span><input type="radio" name="tema" value="${k}"${grupo ? ` data-${grupo}` : ""}${s.tema === k ? " checked" : ""}>${t.nome}</label>`,
            )
            .join("")}</div>${frase ? `<p class="dica">${frase}</p>` : ""}</fieldset>`,
      )
      .join("\n"),
    cor: `<fieldset><legend>Minha própria cor</legend><label class="marca"><input type="color" name="cor" value="${esc(s.cor)}">Escolher a cor</label>${marca("usarCor", "Usar a minha cor no lugar da cor principal")}</fieldset>`,
    modo: `<fieldset><legend>Claro ou escuro</legend>${radios("modo", MODOS)}</fieldset>`,
    letra: `<fieldset class="letras"><legend>Letra</legend>${Object.entries(LETRAS)
      .map(
        ([v, x]) =>
          `<label class="marca"><input type="radio" name="letra" value="${v}"${s.letra === v ? " checked" : ""}><span><span style="font-family:${esc(x.titulo)};font-size:${x.escala}em">${x.nome}</span><br><small style="font-family:${esc(x.texto)}">O que penso, o que leio e o que faço.</small></span></label>`,
      )
      .join("")}</fieldset>`,
    formato: Object.entries(FORMATO)
      .map(([k, f]) => `<fieldset><legend>${f.nome}</legend>${radios(k, f.opcoes)}</fieldset>`)
      .join(""),
    tamanho: `<fieldset><legend>Tamanho da letra</legend>${radios("tamanho", TAMANHOS)}</fieldset>`,
    ouvir: `<fieldset id="ouvir"><legend>Onde prefiro ouvir música</legend>${radios("ouvirEm", SERVICOS)}<p class="dica">Os outros continuam na setinha ao lado do botão.</p></fieldset>`,
    partes: `<fieldset id="partes"><legend>Partes do diário que vou usar</legend><p class="dica">O Diário fica sempre. As desligadas somem do menu; o que já foi guardado nelas continua lá.</p>${Object.entries(
      PARTES,
    )
      .map(([k, [n, frase]]) => marca(k, n, frase))
      .join("")}</fieldset>`,
    topo: `<fieldset><legend>Mostrar no topo do diário</legend>${Object.entries(MOSTRAR)
      .map(([k, r]) => marca(k, r))
      .join("")}</fieldset>`,
    dicas: `<fieldset id="dicas"><legend>Dicas no canto da tela</legend>${Object.entries(DICAS)
      .map(
        ([v, [n, frase]]) =>
          `<label class="marca"><input type="radio" name="dicas" value="${v}"${s.dicas === v ? " checked" : ""}><span>${n}<br><small>${frase}</small></span></label>`,
      )
      .join("")}</fieldset>`,
    nome: `<label>Nome do blog<input type="text" name="titulo" required maxlength="60" value="${esc(s.titulo)}"></label>
<label>Frase de abertura<input type="text" name="descricao" maxlength="160" value="${esc(s.descricao)}"></label>`,
  };
}

export async function paginaAparencia(q) {
  const c = campos(comPadrao(await lerDados("site")));
  return casca(
    "Aparência",
    `<a class="voltar" href="/blog/">Voltar para o blog</a><h1>Aparência</h1><p>As cores e letras mudam aqui na hora. O blog só muda quando você salvar.</p>
<nav class="secoes" aria-label="Partes desta página"><a href="#s-cores">Cores</a><a href="#s-letras">Letras</a><a href="#s-formato">Formato</a><a href="#s-mostrar">O que mostrar</a><a href="#s-nome">Nome</a></nav>
<form class="ficha" id="aparencia" method="post" action="/painel/aparencia">
<h2 id="s-cores">Cores</h2>${c.paletas}${c.modo}${c.cor}
<h2 id="s-letras">Letras e leitura</h2>${c.letra}${c.tamanho}
<h2 id="s-formato">Formato da página</h2><div class="formato">${c.formato}</div>
<h2 id="s-mostrar">O que mostrar</h2>${c.partes}${c.topo}${c.dicas}${c.ouvir}
<h2 id="s-nome">Nome do blog</h2>${c.nome}
<div class="acoes"><button>Salvar</button><a href="/painel/aparencia">Desfazer mudanças</a></div></form>
<script type="module" src="/painel/aparencia-ao-vivo.js"></script>`,
    "aparencia",
  );
}

// Primeiros passos: as primeiras escolhas, um passo por vez (abre sozinha depois de criar o perfil; fica em Ajustes).
export async function paginaComecar() {
  const c = campos(comPadrao(await lerDados("site")));
  const passos = [
    [
      "Boas-vindas!",
      "Algumas escolhas rápidas para o diário ficar com a sua cara. Tudo pode ser mudado depois, em Ajustes.",
      c.nome,
    ],
    [
      "Aparência",
      "Escolha as cores e as letras. A tela muda na hora para você ver como fica.",
      `${c.paletas}${c.modo}${c.letra}${c.tamanho}${c.cor}`,
    ],
    [
      "Formato",
      "O jeito da página: fundo, cantos, largura e espaço entre as linhas.",
      `<div class="formato">${c.formato}</div>`,
    ],
    ["O que você vai usar", "Desligue o que não quiser ver no menu.", `${c.partes}${c.ouvir}`],
    ["O topo do diário", "O que aparece logo no começo da página do diário.", c.topo],
    ["Dicas", "As dicas ensinam a usar cada parte do diário.", c.dicas],
  ];
  return casca(
    "Primeiros passos",
    `<h1>Primeiros passos</h1><p class="passo-conta" aria-live="polite"></p>
<form class="ficha comecar" id="aparencia" method="post" action="/painel/comecar">
${passos
  .map(
    ([t, frase, corpo], i) =>
      `<section class="passo" data-passo="${i + 1}"><h2>${t}</h2><p>${frase}</p>${corpo}</section>`,
  )
  .join("\n")}
<div class="acoes"><button type="button" class="leve" data-voltar hidden>Voltar</button><button type="button" data-seguir hidden>Próximo</button><button data-fim>Concluir</button><a href="/blog/">Pular</a></div></form>
<script type="module" src="/painel/aparencia-ao-vivo.js"></script>
<script>
{
  const f = document.getElementById("aparencia"),
    passos = [...f.querySelectorAll(".passo")],
    voltar = f.querySelector("[data-voltar]"),
    seguir = f.querySelector("[data-seguir]"),
    fim = f.querySelector("[data-fim]"),
    conta = document.querySelector(".passo-conta");
  let n = 0;
  const mostra = () => {
    passos.forEach((p, i) => (p.hidden = i !== n));
    voltar.hidden = n === 0;
    seguir.hidden = n === passos.length - 1;
    fim.hidden = n !== passos.length - 1;
    conta.textContent = "Passo " + (n + 1) + " de " + passos.length;
    window.scrollTo(0, 0);
  };
  voltar.addEventListener("click", () => (n--, mostra()));
  seguir.addEventListener("click", () => {
    for (const c of passos[n].querySelectorAll("input")) if (!c.reportValidity()) return;
    n++;
    mostra();
  });
  mostra();
}
</script>`,
    "comecar",
  );
}
