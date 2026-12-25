// A tela Aparência: paletas, letras, formato, o topo do diário e as partes do menu, em abas.
import { FORMATO, LETRAS, MODOS, TAMANHOS, TEMAS } from "../config/aparencia.js";
import { SERVICOS } from "../config/ouvir.js";
import { esc, lerDados, trocaVisual } from "./comum.js";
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
  mostrarJogos: true,
  mostrarProva: true,
  dicas: "sempre",
  ...Object.fromEntries(Object.keys(PARTES).map((k) => [k, true])),
};
export const comPadrao = (site) => ({ ...PADRAO, ...site });

const horas = (s, k, padrao) =>
  Array.from({ length: 24 }, (_, h) => {
    const atual = s[k] === undefined || s[k] === "" ? padrao : +s[k];
    return `<option value="${h}"${atual === h ? " selected" : ""}>${h}h</option>`;
  }).join("");

export function campos(s) {
  // botões de escolher um (pílulas), interruptores e cartões com explicação
  const pilulas = (k, nome, o) =>
    `<fieldset><legend>${nome}</legend><div class="pilulas">${Object.entries(o)
      .map(
        ([v, x]) =>
          `<label><input type="radio" name="${k}" value="${v}"${s[k] === v ? " checked" : ""}>${esc(x.nome)}</label>`,
      )
      .join("")}</div></fieldset>`;
  const cartoes = (k, nome, o, id = "") =>
    `<fieldset${id ? ` id="${id}"` : ""}><legend>${nome}</legend><div class="escolhas">${Object.entries(o)
      .map(
        ([v, [n, frase, extra = ""]]) =>
          `<label class="escolha"><input type="radio" name="${k}" value="${v}"${s[k] === v ? " checked" : ""}>${extra}<b>${n}</b><small>${frase}</small></label>`,
      )
      .join("")}</div></fieldset>`;
  const chave = (k, nome, frase = "") =>
    `<label class="chave"><input type="checkbox" role="switch" name="${k}" value="sim"${s[k] ? " checked" : ""}><span>${nome}${frase && `<small>${frase}</small>`}</span></label>`;
  const formato = (k) =>
    k === "momento"
      ? cartoes(
          k,
          FORMATO[k].nome,
          Object.fromEntries(
            Object.entries(FORMATO[k].opcoes).map(([v, o]) => [
              v,
              [o.nome, o.frase, `<span class="desenho-${v}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>`],
            ]),
          ),
        )
      : pilulas(k, FORMATO[k].nome, FORMATO[k].opcoes);
  return {
    paletas: [
      ["Paletas claras", "claro", "Escolher uma destas liga o modo claro."],
      ["Paletas vivas", "", ""],
      ["Paletas profundas", "escuro", "Feitas para o modo escuro: escolher uma liga o escuro."],
    ]
      .map(
        ([nome, grupo, frase]) =>
          `<fieldset><legend>${nome}</legend>${frase ? `<p class="dica">${frase}</p>` : ""}<div class="temas">${Object.entries(
            TEMAS,
          )
            .filter(([, t]) => (t.claro ? "claro" : t.escuro ? "escuro" : "") === grupo)
            .map(
              ([k, t]) =>
                `<label><span class="cores">${[t.cor, t.cor2, ...t.livros.slice(1)].map((c) => `<i style="background:${c}"></i>`).join("")}</span><input type="radio" name="tema" value="${k}"${grupo ? ` data-${grupo}` : ""}${s.tema === k ? " checked" : ""}>${t.nome}</label>`,
            )
            .join("")}</div></fieldset>`,
      )
      .join("\n"),
    cor: `<details class="mais"${s.usarCor ? " open" : ""}><summary>Montar a minha paleta</summary>
<div class="minhas-cores"><label class="marca"><input type="color" name="cor" value="${esc(s.cor)}">Cor principal (topo e capas)</label>
<label class="marca"><input type="color" name="cor2" value="${esc(s.cor2 || "#8a6fd1")}">Segunda cor (o degradê do topo)</label>
<label class="marca"><input type="color" name="cor3" value="${esc(s.cor3 || "#2f6fb3")}">Cor dos botões e links</label></div>
<p class="dica">Se a cor dos botões ficar difícil de ler, eu ajusto o tom sozinho.</p>
${chave("usarCor", "Usar a minha paleta no lugar da paleta pronta")}</details>`,
    modo: `${pilulas("modo", "Claro ou escuro", MODOS)}<div class="horas-modo" data-so-modo="horario"><label>Fica claro a partir das<select name="diaComeca">${horas(s, "diaComeca", 6)}</select></label><label>e escuro a partir das<select name="noiteComeca">${horas(s, "noiteComeca", 18)}</select></label></div>`,
    epocas: `<fieldset><legend>Datas especiais</legend>${chave("epocas", "Enfeitar o topo nas datas especiais", "Natal, ano novo, carnaval, Páscoa, São João e o seu aniversário.")}<label>Meu aniversário (dia e mês, opcional)<input type="text" name="aniversario" inputmode="numeric" maxlength="5" placeholder="10/11" pattern="\\d{1,2}/\\d{1,2}" value="${esc(s.aniversario ? s.aniversario.split("-").reverse().join("/") : "")}"></label></fieldset>`,
    fotoTopo: `<fieldset id="foto-topo" data-so-topo="foto"><legend>Foto do topo</legend>${s.fotoTopo ? `<img class="previa-topo" src="/blog/fotos/${esc(s.fotoTopo)}" alt="A foto atual do topo">` : ""}<input type="file" id="arquivo-topo" accept="image/*" aria-label="Escolher a foto do topo"><input type="hidden" name="fotoTopoNova"><p class="dica">Uma foto deitada fica melhor. Eu escureço um pouco para o nome continuar legível.</p></fieldset>`,
    letra: `<fieldset class="letras"><legend>Letra</legend><div class="escolhas">${Object.entries(LETRAS)
      .map(
        ([v, x]) =>
          `<label class="escolha"><input type="radio" name="letra" value="${v}"${s.letra === v ? " checked" : ""}><b style="font-family:${esc(x.titulo)};font-size:${x.escala}em">${x.nome}</b><small style="font-family:${esc(x.texto)}">O que penso, o que leio e o que faço.</small></label>`,
      )
      .join("")}</div></fieldset>`,
    f: Object.fromEntries(Object.keys(FORMATO).map((k) => [k, formato(k)])),
    formato: Object.keys(FORMATO)
      .filter((k) => k !== "momento")
      .map(formato)
      .join(""),
    tamanho: pilulas("tamanho", "Tamanho da letra", TAMANHOS),
    ouvir: `<div id="ouvir">${pilulas("ouvirEm", "Onde prefiro ouvir música", SERVICOS)}<p class="dica">Os outros continuam na setinha ao lado do botão de ouvir.</p></div>`,
    partes: `<fieldset id="partes"><legend>Partes do diário que vou usar</legend><p class="dica">O Diário fica sempre. As desligadas somem do menu; o que já foi guardado nelas continua lá.</p><div class="chaves">${Object.entries(
      PARTES,
    )
      .map(([k, [n, frase]]) => chave(k, n, frase))
      .join("")}</div></fieldset>`,
    topo: `<fieldset><legend>Mostrar no topo do diário</legend><div class="chaves">${Object.entries(MOSTRAR)
      .map(([k, r]) => chave(k, r))
      .join("")}</div></fieldset>${formato("momento")}`,
    dicas: cartoes(
      "dicas",
      "Dicas no canto da tela",
      Object.fromEntries(Object.entries(DICAS).map(([v, [n, frase]]) => [v, [n, frase]])),
      "dicas",
    ),
    nome: `<label>Nome do blog<input type="text" name="titulo" required maxlength="60" value="${esc(s.titulo)}"></label>
<label>Frase de abertura<input type="text" name="descricao" maxlength="160" value="${esc(s.descricao)}"></label>`,
    imagemMenu: `<fieldset class="imagem-menu" id="imagem-menu"><legend>Imagem do menu</legend><div class="linha-imagem-menu"><span class="selo-previa" aria-hidden="true">${s.imagemMenu ? `<img src="/blog/fotos/${esc(s.imagemMenu)}" alt="">` : esc((String(s.titulo || "D").trim()[0] || "D").toUpperCase())}</span><label class="botao leve">Escolher imagem<input type="file" id="arquivo-menu" accept="image/*" class="sr"></label>${s.imagemMenu ? `<label class="marca"><input type="checkbox" name="tirarImagemMenu" value="sim">Voltar para a letra</label>` : ""}</div><input type="hidden" name="imagemMenuNova"><p class="dica">Aparece no menu, antes do nome do diário, no lugar da letra. Uma foto ou um desenho quadrado fica melhor; eu recorto o meio.</p></fieldset>`,
  };
}

const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
// As abas: [id, nome, ícone, explicação, conteúdo]
const abas = (c) => [
  [
    "cores",
    "Cores",
    ic(
      "M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.9 1.2-1.8-.5-1-.1-2.2 1.2-2.2H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10zM7.5 12h.01M10 7.5h.01M15 7.5h.01",
    ),
    "Primeiro, claro ou escuro. Depois, uma paleta: ela pinta o topo, os botões e as capas sem foto.",
    `${c.modo}${c.paletas}${c.cor}${c.epocas}`,
  ],
  [
    "letras",
    "Letras",
    ic("M4 19L9.5 5h1L16 19M6.2 14h7.6M17 19v-6.5a2.5 2.5 0 0 1 5 0V19M17 15.5h5"),
    "O estilo da letra de todo o diário, o tamanho e o espaço entre as linhas.",
    `${c.letra}${c.tamanho}${c.f.entrelinha}`,
  ],
  [
    "pagina",
    "Página",
    ic("M5 3h14v18H5zM9 7h6M9 11h6M9 15h4"),
    "O desenho da página: largura, cantos, fundo e animações.",
    `<div class="formato">${c.f.largura}${c.f.cantos}${c.f.fundo}${c.f.movimento}</div>`,
  ],
  [
    "topo",
    "Topo",
    ic("M3 5h18v6H3zM6 15h3v4H6zM11 15h3v4h-3zM16 15h3v4h-3z"),
    "O começo da página do diário: o nome, a frase, o fundo e o que você está fazendo no momento.",
    `<div class="campos">${c.nome}${c.imagemMenu}</div>${c.f.topo}${c.fotoTopo}${c.topo}`,
  ],
  [
    "partes",
    "Menu e dicas",
    ic("M4 6h16M4 12h16M4 18h10"),
    "O que aparece no menu, as dicas no canto da tela e onde tocar música.",
    `${c.partes}${c.dicas}${c.ouvir}`,
  ],
];

export async function paginaAparencia(q) {
  const s = comPadrao(await lerDados("site")),
    c = campos(s),
    lista = abas(c);
  return casca(
    "Cores e letras",
    `<a class="voltar" href="/painel/ajustes">Voltar para os ajustes</a><h1>Cores e letras</h1>
${trocaVisual("aparencia")}
<p class="abertura-ajuste">O visual do diário inteiro. Escolha uma aba: a prévia mostra como fica na hora, e o diário só muda quando você salvar.</p>
<form class="ficha aparencia" id="aparencia" method="post" action="/painel/aparencia">
<div class="abas" role="tablist" aria-label="Partes da aparência">${lista
      .map(
        ([id, nome, icone], i) =>
          `<button type="button" role="tab" id="t-${id}" aria-controls="aba-${id}" aria-selected="${i === 0}" data-aba="${id}">${icone}<span>${nome}</span></button>`,
      )
      .join("")}</div>
<div class="aparencia-corpo"><div class="paineis">${lista
      .map(
        ([id, nome, , frase, corpo], i) =>
          `<section class="painel-aba" role="tabpanel" id="aba-${id}" aria-labelledby="t-${id}"${i ? " hidden" : ""}><h2>${id === "topo" ? "Topo do diário" : nome}</h2><p class="dica">${frase}</p>${corpo}</section>`,
      )
      .join("")}</div>
<aside class="mini" aria-label="Prévia"><p class="rotulo">Prévia</p><div class="mini-tela">
<div class="mini-barra"><b id="mini-nome">${esc(s.titulo)}</b><i></i><i></i><i></i></div>
<div class="mini-capa"><b id="mini-titulo">${esc(s.titulo)}</b><small id="mini-frase">${esc(s.descricao)}</small><div class="mini-cards"><span style="background:var(--l1)"></span><span style="background:var(--l2)"></span><span class="mini-conta">3<small>de 12</small></span></div></div>
<div class="mini-fundo"><div class="mini-folha"><small>23 de dezembro</small><b>Um dia comum</b><p>Hoje acordei cedo, fiz café e fiquei olhando a chuva pela janela.</p><span class="mini-botao">Salvar</span></div></div>
</div></aside></div>
<div class="barra-salvar"><input type="hidden" name="aba" id="aba-aberta" value=""><span id="estado" role="status">${q?.get?.("ok") === "salvo" ? "Salvo. O diário já está com as suas escolhas." : "Nenhuma mudança ainda."}</span><a href="/painel/aparencia">Desfazer</a><button>Salvar</button></div>
</form>
<script type="module" src="/painel/aparencia-ao-vivo.js"></script>
<script>
{
  const f = document.getElementById("aparencia"),
    botoes = [...f.querySelectorAll("[role=tab]")],
    estado = document.getElementById("estado");
  // abre uma aba (pelo botão ou pelo endereço, como /painel/aparencia#dicas)
  const abre = (id, foco) => {
    for (const b of botoes) {
      const sim = b.dataset.aba === id;
      b.setAttribute("aria-selected", String(sim));
      b.tabIndex = sim ? 0 : -1;
      document.getElementById("aba-" + b.dataset.aba).hidden = !sim;
      if (sim && foco) b.focus();
    }
    history.replaceState(null, "", location.pathname + "#" + id); // tira o ?ok=salvo do endereço
    document.getElementById("aba-aberta").value = id;
  };
  for (const b of botoes) b.addEventListener("click", () => abre(b.dataset.aba));
  f.querySelector("[role=tablist]").addEventListener("keydown", (e) => {
    const i = botoes.findIndex((b) => b.getAttribute("aria-selected") === "true"),
      passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (passo) abre(botoes[(i + passo + botoes.length) % botoes.length].dataset.aba, true);
  });
  const h = location.hash.slice(1),
    alvo = h && (document.getElementById("aba-" + h) || document.getElementById(h)),
    painel = alvo && alvo.closest(".painel-aba");
  if (painel) {
    abre(painel.id.slice(4));
    if (alvo !== painel) alvo.scrollIntoView({ block: "start" });
  } else botoes[0].tabIndex = 0;
  // o que mudou e ainda não foi salvo
  let mudou = false;
  f.addEventListener("input", (e) => {
    mudou = true;
    estado.textContent = "Mudanças ainda não salvas.";
    estado.classList.add("mudou");
    if (e.target.name === "titulo") document.getElementById("mini-titulo").textContent = document.getElementById("mini-nome").textContent = e.target.value;
    if (e.target.name === "descricao") document.getElementById("mini-frase").textContent = e.target.value;
  });
  f.addEventListener("submit", () => (mudou = false));
  addEventListener("beforeunload", (e) => mudou && e.preventDefault());
}
</script>`,
    "aparencia",
  );
}

// Primeiros passos: as primeiras escolhas, um passo por vez (abre sozinha depois de criar o perfil; fica em Ajustes).
export async function paginaComecar() {
  const s = comPadrao(await lerDados("site")),
    c = { ...campos(s), valores: s };
  // Só o essencial: o nome, as partes que a pessoa vai usar e as cores. Cada parte pergunta o que precisa na primeira
  // vez que for aberta (config/configurar.js); o resto fica em Ajustes › Aparência e Personalizar. Escolher as partes
  // logo no começo deixa o menu com só o que importa (o diário é o centro; o resto é extra que se liga quando quiser).
  const passos = [
    [
      "Boas-vindas!",
      "Só três escolhas rápidas. O resto o diário pergunta aos poucos, quando você abrir cada parte, e tudo pode ser mudado depois em Ajustes.",
      c.nome,
    ],
    [
      "O que mais você quer guardar?",
      "O Diário fica sempre. Marque só o que vai usar agora: o menu fica mais simples, e dá para ligar as outras depois em Ajustes › Cores e letras › Menu e dicas.",
      `<input type="hidden" name="partesEscolhidas" value="sim"><p class="atalhos-partes"><button type="button" class="leve" data-partes="nenhuma">Só o diário</button><button type="button" class="leve" data-partes="todas">Tudo</button></p>${c.partes.replace(/<legend>[^<]*<\/legend><p class="dica">[^<]*<\/p>/, '<legend class="sr">Partes do diário</legend>')}`,
    ],
    ["Cores", "Escolha as cores. A tela muda na hora para você ver como fica.", `${c.paletas}${c.modo}`],
  ];
  return casca(
    "Primeiros passos",
    `<h1>Primeiros passos</h1><p class="passo-conta" aria-live="polite"></p>
<form class="ficha comecar" id="aparencia" method="post" action="/painel/comecar">
${["letra", "tamanho", ...Object.keys(FORMATO)]
  .map((k) => `<input type="hidden" name="${k}" value="${esc(c.valores?.[k] ?? "")}">`)
  .join("")}
${passos
  .map(
    ([t, frase, corpo], i) =>
      `<section class="passo" data-passo="${i + 1}"><h2>${t}</h2><p>${frase}</p>${corpo}</section>`,
  )
  .join("\n")}
<div class="acoes"><button type="button" class="leve" data-voltar hidden>Voltar</button><button type="button" data-seguir hidden>Próximo</button><button data-fim>Começar a usar</button><a href="/blog/">Pular</a></div></form>
<script type="module" src="/painel/aparencia-ao-vivo.js"></script>
<script>
{
  const f = document.getElementById("aparencia"),
    passos = [...f.querySelectorAll(".passo")],
    partes = [...f.querySelectorAll("#partes input[type=checkbox]")],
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
  // "Só o diário" e "Tudo": marcam ou desmarcam todas as partes de uma vez
  for (const b of f.querySelectorAll("[data-partes]"))
    b.addEventListener("click", () => partes.forEach((p) => (p.checked = b.dataset.partes === "todas")));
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
