// A tela Personalizar: uma aba para o diário (papel, letra, escrita, sentimentos e como os textos aparecem)
// e uma para cada parte (Biblioteca, Locadora, Discoteca, Metas e Web: nomes, ordem, capas e o que mostrar).
import { HUMORES } from "../config/humores.js";
import { LETRAS, lombada } from "../config/aparencia.js";
import { ITENS } from "../config/menu.js";
import {
  CATEGORIAS,
  daCategoria,
  doDiario,
  ESCOLHAS,
  lerCategoria,
  lerFormulario,
  MARCAS,
  BLOCOS_INICIO,
  marcasDe,
  padraoDoMenu,
  TAMANHOS_CAPA,
  estilosDe,
  DISCOS,
  TEXTOS,
  textoDosModelos,
} from "../config/personalizar.js";
import { erro, esc, gravarDados, lerDados, trocaVisual } from "./comum.js";
import { casca } from "./telas.js";
import { TIPOS } from "./tipos.js";

const opcoes = (d, k) => {
  const e = ESCOLHAS[k];
  return `<fieldset><legend>${e.nome}</legend>${Object.entries(e.opcoes)
    .map(([v, nome]) => {
      const l = k === "letra" && LETRAS[v];
      const rotulo = l
        ? `<span><span style="font-family:${esc(l.titulo)};font-size:${l.escala}em">${esc(nome)}</span><br><small style="font-family:${esc(l.texto)}">Hoje acordei cedo e escrevi um pouco.</small></span>`
        : esc(nome);
      return `<label class="marca"><input type="radio" name="${k}" value="${v}"${d[k] === v ? " checked" : ""}>${rotulo}</label>`;
    })
    .join("")}</fieldset>`;
};
const marca = (d, k) => {
  const [nome, frase] = MARCAS[k];
  return `<label class="marca"><input type="checkbox" name="${k}" value="sim"${d[k] ? " checked" : ""}><span>${nome}<br><small>${frase}</small></span></label>`;
};
// O começo do diário: cada bloco com "Mostrar" e as setas para subir e descer (a ordem vai no campo "inicio")
const blocosDoInicio = (d) =>
  `<fieldset class="blocos-inicio" id="s-inicio"><legend>O começo do diário</legend><p class="dica">O que aparece antes dos textos, e em que ordem. Use as setas para subir ou descer.</p><input type="hidden" name="inicio" value="${esc(d.inicio.join(","))}"><ol>${d.inicio
    .map((k) => {
      const [nome, m] = BLOCOS_INICIO[k],
        frase = MARCAS[m][1];
      return `<li data-bloco="${k}"><label class="marca"><input type="checkbox" name="${m}" value="sim"${d[m] ? " checked" : ""}><span>${esc(nome)}<br><small>${esc(frase)}</small></span></label><span class="setas"><button type="button" class="leve" data-sobe aria-label="Subir ${esc(nome)}">↑</button><button type="button" class="leve" data-desce aria-label="Descer ${esc(nome)}">↓</button></span></li>`;
    })
    .join("")}</ol></fieldset>
<script>
{
  const caixa = document.getElementById("s-inicio"),
    lista = caixa.querySelector("ol"),
    campo = caixa.querySelector("[name=inicio]");
  caixa.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sobe], [data-desce]");
    if (!b) return;
    const li = b.closest("li");
    if (b.hasAttribute("data-sobe")) li.previousElementSibling?.before(li);
    else li.nextElementSibling?.after(li);
    campo.value = [...lista.children].map((l) => l.dataset.bloco).join(",");
    b.focus();
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
</script>`;
const texto = (d, k) => {
  const [nome, max, padrao] = TEXTOS[k];
  return `<label>${nome}<input type="text" name="${k}" maxlength="${max}" value="${esc(d[k])}" placeholder="${esc(padrao)}"></label>`;
};

const USAR = {
  livros: "usarLivros",
  filmes: "usarFilmes",
  musicas: "usarMusicas",
  metas: "usarMetas",
  web: "usarWeb",
  jogos: "usarJogos",
  receitas: "usarReceitas",
};
const ic = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
// As abas: o diário e as partes ligadas em Aparência
const abas = (site, atual) =>
  `<nav class="abas" aria-label="O que personalizar">${ITENS.filter(
    (i) => i.tipo === "diario" || (CATEGORIAS[i.tipo] && site[USAR[i.tipo]] !== false),
  )
    .map(
      (i) =>
        `<a href="/painel/personalizar${i.tipo === "diario" ? "" : "?parte=" + i.tipo}"${i.tipo === atual ? ' aria-current="page"' : ""}>${ic(i.d)}<span>${esc(i.tipo === "diario" ? "Diário" : daCategoria(site, i.tipo).nome)}</span></a>`,
    )
    .join("")}</nav>`;
// O estilo da estante: cada opção com um pedacinho da prateleira desenhado, na cor do estilo
const ONDE_ESTANTE = {
  livros: "Estante",
  filmes: "Prateleiras",
  musicas: "Estante",
  jogos: "Estante",
  receitas: "Prateleira",
};
const ABA_ESTANTE = {
  livros: "estante",
  filmes: "prateleiras",
  musicas: "estante",
  jogos: "estante",
  receitas: "estante",
};
const estiloRadio = ([v, [nome, frase]], atual) =>
  `<label class="estilo-estante"><input type="radio" name="estante" value="${v}"${atual === v ? " checked" : ""}><span class="mini-estante prateleiras" data-estilo="${v}" aria-hidden="true"><span><i></i><i></i><i></i><i></i></span><span><i></i><i></i><i></i></span></span><span><b>${esc(nome)}</b><small>${esc(frase)}</small></span></label>`;
// O estilo da estante: os feitos para esta parte primeiro, e a estante de verdade (com os itens da pessoa) por cima,
// mudando na hora em que se escolhe
const estilosDaEstante = (tipo, atual, nome) => {
  const todos = estilosDe(tipo),
    meus = todos.filter(([, e]) => e[2]),
    outros = todos.filter(([, e]) => !e[2]),
    url = ITENS.find((i) => i.tipo === tipo).url;
  return `<fieldset class="estilos-estante" id="s-estante"><legend>Estilo da estante</legend><p class="dica">Vale para a aba ${ONDE_ESTANTE[tipo]}. Toque num estilo para ver como fica, com os seus itens.</p>
<div class="previa-estante"><iframe src="/blog${url}?previa-estante=1&aba=${ABA_ESTANTE[tipo]}" title="Prévia da estante" loading="lazy" tabindex="-1"></iframe></div>
<h3 class="grupo-estilos">Feitos para ${esc(nome)}</h3><div class="lista-estilos">${meus.map((e) => estiloRadio(e, atual)).join("")}</div>
<h3 class="grupo-estilos">Outros estilos</h3><div class="lista-estilos">${outros.map((e) => estiloRadio(e, atual)).join("")}</div></fieldset>`;
};
const radios = (nome, legenda, opcoes, atual) =>
  `<fieldset><legend>${legenda}</legend>${Object.entries(opcoes)
    .map(
      ([v, t]) =>
        `<label class="marca"><input type="radio" name="${nome}" value="${v}"${atual === v ? " checked" : ""}>${esc(t)}</label>`,
    )
    .join("")}</fieldset>`;

// A prévia: até 8 itens da própria pessoa, com a ordem, o tamanho das capas e o que mostrar mudando na hora
async function previa(site, tipo, d) {
  if (!CATEGORIAS[tipo].capas) return "";
  const todos = await lerDados(TIPOS[tipo].arquivo || tipo).catch(() => []),
    itens = (Array.isArray(todos) ? todos : []).slice(-8),
    niveis = tipo === "musicas" ? await lerDados("niveis").catch(() => []) : [],
    secao = Object.keys(d.secoes)[0];
  if (!itens.length) return "";
  const campos = ["id", "titulo", "autor", "artista", "nota", "terminado", "visto", "ano", "nivel", "prazo"],
    dados = itens.map((i) => Object.fromEntries(campos.filter((k) => i[k] != null).map((k) => [k, i[k]])));
  const li = (i) => {
    const sub = i.autor || i.artista || i.ano || "",
      notas = (i.nivel === "favorito" ? "♥ " : "") + (i.nota ? "★".repeat(Math.min(5, +i.nota || 0)) : "");
    return `<li data-id="${esc(i.id)}"><span class="peca" style="${esc(lombada(i, site))}">${i.capa ? `<img src="/blog/capas/${esc(i.capa)}" alt="">` : `<span class="semarte feita" data-cortar><b>${esc(i.titulo)}</b>${sub && typeof sub === "string" ? `<small>${esc(sub)}</small>` : ""}</span>`}</span>${notas.trim() ? `<p class="marcanivel">${esc(notas.trim())}</p>` : ""}<h3>${esc(i.titulo)}</h3><p>${esc(sub)}</p></li>`;
  };
  return `<aside class="amostra-cat" aria-label="Prévia"><p class="rotulo">Prévia, com os seus itens</p><div class="acervo" data-tipo="${tipo}"><p class="amostra-secao" data-secao="${secao}">${esc(d.secoes[secao])}</p><ul class="grade">${itens.map(li).join("")}</ul></div>
<script type="application/json" id="dados-cat">${JSON.stringify({ tipo, itens: dados, niveis }).replaceAll("<", "\\u003c")}</script></aside>`;
}

async function telaCategoria(site, tipo) {
  const d = daCategoria(site, tipo),
    c = CATEGORIAS[tipo],
    menu = padraoDoMenu(tipo),
    url = ITENS.find((i) => i.tipo === tipo).url;
  return `<form class="ficha personalizar categoria" method="post" action="/painel/personalizar"><input type="hidden" name="parte" value="${tipo}">
<div class="cabeca"><h2>${esc(d.nome)}</h2><p class="dica">Vale só para esta parte. <a href="/blog${url}">Ver como está</a></p></div>
${await previa(site, tipo, d)}
<fieldset><legend>Nomes</legend><p class="dica">Em branco, fica o nome de sempre.</p><div class="nomes">
<label>Nome no menu<input type="text" name="nome" maxlength="20" value="${esc(d.nome === menu.nome ? "" : d.nome)}" placeholder="${esc(menu.nome)}"></label>
${Object.entries(menu.secoes)
  .map(
    ([h, n]) =>
      `<label>${esc(n)}<input type="text" name="secao.${h}" maxlength="24" value="${esc(d.secoes[h] === n ? "" : d.secoes[h])}" placeholder="${esc(n)}"></label>`,
  )
  .join("")}</div></fieldset>
${radios("ordem", "Em que ordem aparecem", c.ordens, d.ordem)}
${c.capas ? radios("capas", "Tamanho das capas", TAMANHOS_CAPA, d.capas) : ""}
${c.estante ? estilosDaEstante(tipo, d.estante, d.nome) : ""}
${tipo === "musicas" ? radios("discos", "Na estante de discos", DISCOS, d.discos) : ""}
<fieldset><legend>O que mostrar</legend>${Object.entries(marcasDe(tipo))
    .map(
      ([k, [nome, frase]]) =>
        `<label class="marca"><input type="checkbox" name="${k}" value="sim"${d[k] ? " checked" : ""}><span>${esc(nome)}<br><small>${esc(frase)}</small></span></label>`,
    )
    .join("")}</fieldset>
<div class="acoes"><button>Salvar</button><a href="/painel/personalizar?parte=${tipo}">Desfazer mudanças</a><button class="leve" name="padrao" value="sim" id="padrao" formnovalidate>Voltar ao padrão</button></div></form>
<style id="estilo-cats"></style>
<script type="module">
import { cssDasCategorias, ordenar } from "/painel/personalizar.js";
const f = document.querySelector("form.categoria"), caixa = document.getElementById("dados-cat");
if (caixa) {
  const { tipo, itens, niveis } = JSON.parse(caixa.textContent),
    lista = f.querySelector(".amostra-cat .grade"),
    titulo = f.querySelector(".amostra-secao");
  const muda = () => {
    const c = { ordem: f.elements.ordem.value, capas: f.elements.capas?.value };
    for (const k of ["legenda", "notas"]) c[k] = !!f.elements[k]?.checked;
    const site = { categorias: { [tipo]: c } };
    document.getElementById("estilo-cats").textContent = cssDasCategorias(site);
    for (const i of ordenar(itens, tipo, site, { niveis })) lista.append(lista.querySelector(\`[data-id="\${CSS.escape(i.id)}"]\`));
    const s = f.elements["secao." + titulo.dataset.secao];
    titulo.textContent = s.value.trim() || s.placeholder;
  };
  f.addEventListener("input", muda);
  muda();
}
// a prévia da estante: a própria página da parte, só com a estante, trocando o estilo na hora
const quadro = f.querySelector(".previa-estante iframe");
if (quadro) {
  const aplicar = () => {
    const doc = quadro.contentDocument;
    if (!doc?.body) return;
    for (const p of doc.querySelectorAll(".prateleiras")) p.dataset.estilo = f.elements.estante.value;
    quadro.style.height = Math.min(560, (doc.querySelector(".prateleiras")?.getBoundingClientRect().height || 300) + 24) + "px";
  };
  quadro.addEventListener("load", () => {
    aplicar();
    new ResizeObserver(aplicar).observe(quadro.contentDocument.documentElement);
  });
  f.addEventListener("change", (e) => e.target.name === "estante" && aplicar());
}
</script>`;
}

export async function paginaPersonalizar(q) {
  const site = await lerDados("site"),
    d = doDiario(site),
    parte = Object.hasOwn(CATEGORIAS, q.get("parte") || "") ? q.get("parte") : "diario";
  const ok =
    q.get("ok") === "salvo" ? '<p class="aviso" role="status">Salvo. O diário já está com as suas escolhas.</p>' : "";
  const topo = `<a class="voltar" href="/painel/ajustes">Voltar para os ajustes</a><h1>Cada parte do diário</h1>${ok}
${trocaVisual("personalizar")}
<p class="abertura-ajuste">Escolha a parte. Cada uma tem os próprios nomes, ordem, capas e estilo da estante.</p>
${abas(site, parte)}`;
  const segundoClique = `<script>
// "Voltar ao padrão" pede um segundo clique
document.getElementById("padrao").addEventListener("click", (e) => {
  const b = e.currentTarget;
  if (b.dataset.certeza) return;
  e.preventDefault();
  b.dataset.certeza = "1";
  b.textContent = "Clique de novo para voltar ao padrão";
});
</script>`;
  if (parte !== "diario")
    return casca("Cada parte do diário", topo + (await telaCategoria(site, parte)) + segundoClique, "ajustes");
  return casca(
    "Cada parte do diário",
    `${topo}
<h2 class="sr">Diário</h2>
<nav class="secoes" aria-label="Partes desta página"><a href="#s-folha">Folha e letra</a><a href="#s-escrever">Ao escrever</a><a href="#s-sentimentos">Sentimentos</a><a href="#s-aparece">Como aparece</a></nav>
<form class="ficha personalizar" id="personalizar" method="post" action="/painel/personalizar">
<h2 id="s-folha">Folha e letra</h2>
<div class="amostra" aria-label="Prévia"><p class="rotulo">Prévia</p><article class="folha"><time class="dia" id="amostra-dia" data-grande='<span class="num">23</span> <span>quarta-feira<br>dezembro de 2026</span>'><span class="num">23</span> <span>quarta-feira<br>dezembro de 2026</span></time><h2>Um dia comum</h2><div class="texto"><p>Hoje acordei cedo, fiz café e fiquei olhando a chuva pela janela. Pensei em tudo o que quero fazer no ano que vem.</p></div></article></div>
${opcoes(d, "papel")}${opcoes(d, "letra")}${opcoes(d, "tamanho")}
<h2 id="s-escrever">Ao escrever</h2>
${texto(d, "pergunta")}${texto(d, "dica")}
${opcoes(d, "guardarComo")}${marca(d, "soParaMim")}${marca(d, "foco")}
<label>Meta de palavras por texto (0 = sem meta)<input type="number" name="metaPalavras" min="0" max="20000" step="1" value="${esc(d.metaPalavras)}"></label>
<p class="dica">Com uma meta, a contagem embaixo da folha mostra “120 de 300 palavras”.</p>
<fieldset><legend>Ideias para escrever</legend>${marca(d, "ideias")}
<label>Minhas ideias (uma por linha)<textarea name="listaIdeias" rows="8">\n${esc(d.ideiasEmUso.join("\n"))}</textarea></label>
<p class="dica">Mude, tire ou acrescente. Para voltar às ideias prontas, apague tudo e salve.</p></fieldset>
<fieldset id="s-modelos"><legend>Modelos de texto</legend>
<label>Meus modelos (cada um começa com # e o nome; embaixo, o começo do texto)<textarea name="modelos" rows="12">\n${esc(textoDosModelos(d.modelosEmUso))}</textarea></label>
<p class="dica">Aparecem em “Começar com um modelo”, ao escrever. Vazio, não mostra nenhum.</p></fieldset>
<h2 id="s-sentimentos">Sentimentos</h2>
<p class="dica">Os botões de “Como foi o dia” e dos comentários. Valem para o diário inteiro.</p>
<label>Minha lista de sentimentos (um por linha; pode começar com um emoji, como “😌 Calma”)<textarea name="sentimentos" rows="8" placeholder="${esc(HUMORES.slice(0, 8).join("\n"))}">\n${esc(d.sentimentos.join("\n"))}</textarea></label>
<p class="dica">Vazia, usa a lista pronta (${HUMORES.length} sentimentos). Os já marcados nos textos continuam neles.</p>
${opcoes(d, "ordemSentimentos")}${marca(d, "sentimentosNoRapido")}
<h2 id="s-aparece">Como o diário aparece</h2>
${blocosDoInicio(d)}
${opcoes(d, "textos")}${opcoes(d, "ordem")}${opcoes(d, "data")}
<fieldset id="s-habitos"><legend>Hábitos do dia</legend>
<label>Meus hábitos (um por linha, até 12; ex.: “Beber 2 litros de água”, “Estudar 1 bloco”)<textarea name="habitos" rows="6">\n${esc(d.habitos.join("\n"))}</textarea></label>
<p class="dica">Viram caixinhas no início do diário, para marcar a cada dia, com a sequência de dias seguidos. Vazio, não aparece.</p></fieldset>
<fieldset id="s-redes"><legend>Longe das redes sociais</legend><p class="dica">Para ver o campo no começo do diário, ligue “Tempo nas redes sociais” em <a href="#s-inicio">O começo do diário</a>.</p>
<label>Antes, quanto tempo eu passava por dia nas redes (minutos)<input type="number" name="redesAntes" min="0" max="1440" step="1" value="${esc(d.redesAntes)}"></label>
<p class="dica">Um chute serve (o celular mostra em “Bem-estar digital”). É com ele que o Relatório calcula o tempo que você ganhou.</p></fieldset>
<div class="acoes"><button>Salvar</button><a href="/painel/personalizar">Desfazer mudanças</a><button class="leve" name="padrao" value="sim" id="padrao" formnovalidate>Voltar tudo ao padrão</button></div></form>
<script type="module">
import { cssDoDiario } from "/painel/personalizar.js";
const f = document.getElementById("personalizar"), dia = document.getElementById("amostra-dia");
f.addEventListener("input", () => {
  const diario = Object.fromEntries(["papel", "letra", "tamanho", "data"].map((k) => [k, f.elements[k].value]));
  document.getElementById("estilo-diario").textContent = cssDoDiario({ diario });
  dia.classList.toggle("simples", diario.data === "simples");
  dia.innerHTML = diario.data === "simples" ? "quarta-feira, 23 de dezembro de 2026" : dia.dataset.grande;
});
f.dispatchEvent(new Event("input"));
</script>${segundoClique}`,
    "ajustes",
  );
}

// Devolve a parte salva ("" para o diário), para voltar à mesma aba
export async function salvarPersonalizar(form) {
  const site = await lerDados("site"),
    parte = form.get("parte") || "";
  if (parte) {
    if (!Object.hasOwn(CATEGORIAS, parte)) throw erro(400, "Parte desconhecida.");
    const cats = { ...(site.categorias || {}) };
    if (form.get("padrao") === "sim") delete cats[parte];
    else {
      const r = lerCategoria(parte, form);
      if (r.erro) throw erro(400, r.erro);
      cats[parte] = r.dados;
    }
    if (Object.keys(cats).length) site.categorias = cats;
    else delete site.categorias;
    await gravarDados("site", site);
    return parte;
  }
  if (form.get("padrao") === "sim") delete site.diario;
  else {
    const r = lerFormulario(form);
    if (r.erro) throw erro(400, r.erro);
    site.diario = r.diario;
  }
  await gravarDados("site", site);
  return "";
}
