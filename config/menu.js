// O mesmo menu no blog e no painel. Clicar nele sempre leva ao blog.
import { ENDERECO } from "./endereco.js";
const PAINEL = ENDERECO + "/painel";
const ic = (d) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
import { ITENS } from "./itens.js";
export { ITENS };
// Os ajustes, em grupos. Cada item: [endereço, nome, frase da página "Todos os ajustes", só do perfil principal?, só no
// Linux? (true; "ou-android": Linux ou celular; "android": só no celular)]
export const GRUPOS_AJUSTES = [
  [
    "Conta e aparência",
    [
      ["perfil", "Meu perfil", "Nome, senha, e-mail de recuperação e sair sozinho."],
      ["aparencia", "Aparência", "Cores, letras, desenho da página, topo do diário e o que aparece no menu."],
      [
        "personalizar",
        "Personalizar",
        "O diário (papel, ideias, sentimentos) e cada parte: nomes, ordem, capas e o que mostrar.",
      ],
      ["comecar", "Primeiros passos", "As primeiras escolhas, passo a passo: nome, aparência, partes e dicas."],
    ],
  ],
  [
    "Meus dados",
    [
      ["semana", "Resumo da semana", "Dias escritos, como você se sentiu, estudos e o que terminou na semana."],
      ["relatorio", "Relatório do mês", "Como foi o seu hábito no mês, comparado com o anterior."],
      ["exportar", "Exportar para PDF", "Os textos de um período num arquivo para guardar ou imprimir."],
      ["livro", "Livro do ano", "O ano inteiro num livrinho com capa, números, textos, fotos, livros e metas."],
      ["pacote", "Levar o diário", "Nuvem, online ou arquivo trancado: as maneiras de ter o diário em outro lugar."],
    ],
  ],
  [
    "Proteção",
    [
      ["copia", "Cópia de segurança", "As cópias de cada dia e o Voltar para esta."],
      ["lixeira", "Lixeira", "O que foi apagado, para trazer de volta."],
      ["sincronia", "Sincronização", "O diário igual em todos os computadores, pela nuvem.", true],
    ],
  ],
  [
    "Avisos e acesso",
    [
      ["notificacoes", "Lembretes, avisos e dicas", "Ligue ou desligue cada lembrete, aviso e dica."],
      ["celular", "Celular e outros PCs", "Abrir o diário de longe, pelo Tailscale.", true, true],
      ["trava", "Trancar o aplicativo", "Pedir a digital ou o PIN do celular para abrir o diário.", false, "android"],
    ],
  ],
  [
    "Sistema e ajuda",
    [
      [
        "versoes",
        "Atualizações e versões",
        "Procurar versões novas, sozinho ou quando você mandar, e qual versão usar.",
        true,
      ],
      ["novidades", "Novidades", "O que mudou em cada versão, com imagens e animações."],
      ["manual", "Manual", "Como usar cada parte do diário, com imagens."],
    ],
  ],
];
// Os grupos que valem para quem está usando (perfil principal ou não; Linux ou Windows), sem grupos vazios.
export const gruposAjustes = () =>
  GRUPOS_AJUSTES.map(([g, itens]) => [
    g,
    itens.filter(
      ([, , , dono, linux]) =>
        (!dono || process.env.BLOG_DONO !== "0") &&
        (!linux ||
          (linux === "android"
            ? process.platform === "android"
            : process.platform === "linux" || (linux === "ou-android" && process.platform === "android"))),
    ),
  ]).filter(([, itens]) => itens.length);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// As partes que dá para desligar em Aparência (painel/tipos.js, PARTES): desligadas, somem do menu.
const DESLIGA = {
  livros: "usarLivros",
  filmes: "usarFilmes",
  musicas: "usarMusicas",
  metas: "usarMetas",
  web: "usarWeb",
  jogos: "usarJogos",
  receitas: "usarReceitas",
  estudos: "usarEstudos",
};
const ligada = (site, i) => !DESLIGA[i.tipo] || site[DESLIGA[i.tipo]] !== false;

export function menu(site, atual, edicao, base = "") {
  // os nomes que a pessoa escolheu em Personalizar (site.categorias), no lugar dos de cima
  const meu = (i) => site?.categorias?.[i.tipo] || {},
    nomeDe = (i) => esc(meu(i).nome || i.nome);
  const links = (i) =>
    i.subs
      .filter((s) => edicao || !s[2])
      .map(([h, n]) => [h, h && !h.startsWith("/") && meu(i).secoes?.[h] ? esc(meu(i).secoes[h]) : n])
      .map(([h, n]) =>
        h.startsWith("/")
          ? `<a href="${base}${h}"${atual === h ? ' aria-current="true"' : ""}>${n}</a>`
          : `<a href="${base}${i.url}${h && "#" + h}" data-vai="${h}">${n}</a>`,
      );
  const aqui = ITENS.find(
    (i) => i.url === atual || (i.url === "/" && /^\/(posts|retrospectiva|caderno|ano|galeria)\//.test(atual)),
  );
  const somar =
    !aqui || !edicao
      ? ""
      : aqui.somar.length === 1
        ? `<a class="botao" href="${PAINEL}/${aqui.somar[0][0]}">${aqui.somar[0][1]}</a>`
        : `<details class="somar"><summary class="botao">Adicionar</summary><div class="caixinha">${aqui.somar.map(([u, n]) => `<a href="${PAINEL}/${u}">${n}</a>`).join("")}</div></details>`;
  const visiveis = ITENS.filter((i) => ligada(site, i) || i === aqui);
  // no celular o menu fica embaixo, com 4 partes e o "Mais" (css: .mais-item); o "Mais" abre as outras
  const mais =
    visiveis.length > 5
      ? `<div class="item mais-item"><button type="button" class="mais-partes" aria-expanded="false" onclick="const a=this.closest('.barra').classList.toggle('mais-aberto');this.setAttribute('aria-expanded',a);this.lastChild.textContent=a?'Fechar':'Mais'">${ic('<circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/>')}<span>Mais</span></button></div>`
      : "";
  // com muitas partes ligadas, o menu fica só com os ícones nas telas médias (o nome aparece ao parar o mouse)
  return `<header class="barra${visiveis.length > 6 ? " muitos" : ""}"><div class="largura"><a class="nomeblog" href="${base}/">${esc(site.titulo)}</a>
<nav aria-label="Principal">${visiveis
    .map(
      (i) =>
        `<div class="item"><a href="${base}${i.url}"${i === aqui ? ' aria-current="page"' : ""} title="${nomeDe(i)}">${ic(`<path d="${i.d}"/>`)}<span>${nomeDe(i)}</span></a><div class="caixinha">${links(i).join("")}</div></div>`,
    )
    .join("")}${mais}</nav>
${
  edicao
    ? `<div class="ferramentaria"><a href="${PAINEL}/procurar">${ic('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>')}<span>Buscar</span></a><details class="somar"><summary>${ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')}<span>Ajustes</span></summary><div class="caixinha ajustes">${gruposAjustes()
        .map(
          ([g, itens]) =>
            `<div class="grupo"><p>${g}</p>${itens.map(([u, n]) => `<a href="${PAINEL}/${u}">${n}</a>`).join("")}</div>`,
        )
        .join("")}<a class="todos" href="${PAINEL}/ajustes">Todos os ajustes</a></div></details></div>`
    : ""
}</div></header>
${aqui ? `<div class="sub"><div class="largura"><nav aria-label="Dentro de ${nomeDe(aqui)}">${links(aqui).join("")}${edicao ? `<a class="organizar" href="${PAINEL}/${aqui.tipo}/lista">Organizar lista</a>` : ""}</nav>${somar}</div></div>` : ""}`;
}
