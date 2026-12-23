// O mesmo menu no blog e no painel. Clicar nele sempre leva ao blog.
import { ENDERECO } from "./endereco.js";
const PAINEL = ENDERECO + "/painel";
const ic = (d) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// subs: [âncora da seção, nome]. somar: [caminho no painel, nome]. A âncora é o id da seção na página.
const ITENS = [
  {
    url: "/",
    nome: "Diário",
    tipo: "diario",
    d: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 9h6M9 13h6",
    subs: [
      ["", "Dia a dia"],
      ["/caderno/", "Páginas do diário"],
      ["arquivo", "Todos por mês"],
      ["rascunhos", "Rascunhos", true],
      ["/retrospectiva/", "Retrospectiva", true], // começa com barra: é uma página, não uma seção
    ],
    somar: [["diario", "Escrever no diário"]],
  },
  {
    url: "/biblioteca/",
    nome: "Biblioteca",
    tipo: "livros",
    d: "M4 4h4v16H4zM8 6h4v14H8zM13.5 6.5l4-1 3.2 13.5-4 1z",
    subs: [
      ["", "Tudo"],
      ["lendo", "Lendo agora"],
      ["quero", "Quero ler"],
      ["lidos", "Já li"],
      ["favoritos", "Favoritos"],
      ["estante", "Estante"],
    ],
    somar: [["livros", "Adicionar livro"]],
  },
  {
    url: "/locadora/",
    nome: "Locadora",
    tipo: "filmes",
    d: "M3 5h18v14H3zM7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4",
    subs: [
      ["", "Tudo"],
      ["assistindo", "Assistindo"],
      ["quero", "Quero assistir"],
      ["vistos", "Já vi"],
      ["filmes", "Filmes"],
      ["series", "Séries"],
      ["favoritos", "Favoritos"],
      ["prateleiras", "Prateleiras"],
    ],
    somar: [
      ["filmes?formato=filme", "Filme"],
      ["filmes?formato=s%C3%A9rie", "Série"],
    ],
  },
  {
    url: "/discoteca/",
    nome: "Discoteca",
    tipo: "musicas",
    d: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M12 6a6 6 0 0 1 6 6",
    subs: [
      ["", "Tudo"],
      ["agora", "Ouvindo agora"],
      ["artistas", "Artistas"],
      ["podcasts", "Podcasts"],
      ["favoritos", "Favoritos"],
      ["antes", "Ouvi antes"],
    ],
    somar: [
      ["musicas?formato=m%C3%BAsica", "Música"],
      ["musicas?formato=CD", "Álbum"],
      ["musicas?formato=Artista", "Artista"],
      ["musicas?formato=Podcast", "Podcast"],
    ],
  },
  {
    url: "/metas/",
    nome: "Metas",
    tipo: "metas",
    d: "M5 21V4M5 5h13l-3 4 3 4H5",
    subs: [
      ["", "Tudo"],
      ["andamento", "Em andamento"],
      ["depois", "Para depois"],
      ["concluidas", "Concluídas"],
    ],
    somar: [["metas", "Adicionar meta"]],
  },
  {
    url: "/web/",
    nome: "Web",
    tipo: "web",
    d: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c5 5.5 5 12.5 0 18M12 3c-5 5.5-5 12.5 0 18",
    subs: [
      ["", "Tudo"],
      ["depois", "Ver depois"],
      ["videos", "Vídeos"],
      ["favoritos", "Favoritos"],
      ["vistos", "Já vi"],
    ],
    somar: [["web", "Adicionar link"]],
  },
];
// Os ajustes, em grupos. Cada item: [endereço, nome, frase da página "Todos os ajustes", só do perfil principal?, só no Linux?]
export const GRUPOS_AJUSTES = [
  [
    "Conta e aparência",
    [
      ["perfil", "Meu perfil", "Nome, senha, e-mail de recuperação e sair sozinho."],
      ["aparencia", "Aparência", "Cores, letras, tamanho, partes do diário, dicas e o nome do blog."],
      ["comecar", "Primeiros passos", "As primeiras escolhas, passo a passo: nome, aparência, partes e dicas."],
    ],
  ],
  [
    "Meus dados",
    [
      ["relatorio", "Relatório do mês", "Como foi o seu hábito no mês, comparado com o anterior."],
      ["exportar", "Exportar para PDF", "Os textos de um período num arquivo para guardar ou imprimir."],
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
      ["lembrete", "Lembrete", "Um aviso por dia na tela, se você ainda não escreveu.", true, true],
      ["celular", "Celular e outros PCs", "Abrir o diário de longe, pelo Tailscale.", true, true],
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
      ["manual", "Manual", "Como usar cada parte do diário, com imagens."],
    ],
  ],
];
// Os grupos que valem para quem está usando (perfil principal ou não; Linux ou Windows), sem grupos vazios.
export const gruposAjustes = () =>
  GRUPOS_AJUSTES.map(([g, itens]) => [
    g,
    itens.filter(
      ([, , , dono, linux]) => (!dono || process.env.BLOG_DONO !== "0") && (!linux || process.platform === "linux"),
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
};
const ligada = (site, i) => !DESLIGA[i.tipo] || site[DESLIGA[i.tipo]] !== false;

export function menu(site, atual, edicao, base = "") {
  const links = (i) =>
    i.subs
      .filter((s) => edicao || !s[2])
      .map(([h, n]) =>
        h.startsWith("/")
          ? `<a href="${base}${h}"${atual === h ? ' aria-current="true"' : ""}>${n}</a>`
          : `<a href="${base}${i.url}${h && "#" + h}" data-vai="${h}">${n}</a>`,
      );
  const aqui = ITENS.find(
    (i) => i.url === atual || (i.url === "/" && /^\/(posts|retrospectiva|caderno)\//.test(atual)),
  );
  const somar =
    !aqui || !edicao
      ? ""
      : aqui.somar.length === 1
        ? `<a class="botao" href="${PAINEL}/${aqui.somar[0][0]}">${aqui.somar[0][1]}</a>`
        : `<details class="somar"><summary class="botao">Adicionar</summary><div class="caixinha">${aqui.somar.map(([u, n]) => `<a href="${PAINEL}/${u}">${n}</a>`).join("")}</div></details>`;
  return `<header class="barra"><div class="largura"><a class="nomeblog" href="${base}/">${esc(site.titulo)}</a>
<nav aria-label="Principal">${ITENS.filter((i) => ligada(site, i) || i === aqui)
    .map(
      (i) =>
        `<div class="item"><a href="${base}${i.url}"${i === aqui ? ' aria-current="page"' : ""}>${ic(`<path d="${i.d}"/>`)}<span>${i.nome}</span></a><div class="caixinha">${links(i).join("")}</div></div>`,
    )
    .join("")}</nav>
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
${aqui ? `<div class="sub"><div class="largura"><nav aria-label="Dentro de ${aqui.nome}">${links(aqui).join("")}${edicao ? `<a class="organizar" href="${PAINEL}/${aqui.tipo}/lista">Organizar lista</a>` : ""}</nav>${somar}</div></div>` : ""}`;
}
