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
      ["", "Últimos textos"],
      ["arquivo", "Todos por mês"],
      ["rascunhos", "Rascunhos", true],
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
];
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function menu(site, atual, edicao, base = "") {
  const links = (i) =>
    i.subs
      .filter((s) => edicao || !s[2])
      .map(([h, n]) => `<a href="${base}${i.url}${h && "#" + h}" data-vai="${h}">${n}</a>`);
  const aqui = ITENS.find((i) => i.url === atual || (i.url === "/" && atual?.startsWith("/posts/")));
  const somar =
    !aqui || !edicao
      ? ""
      : aqui.somar.length === 1
        ? `<a class="botao" href="${PAINEL}/${aqui.somar[0][0]}">${aqui.somar[0][1]}</a>`
        : `<details class="somar"><summary class="botao">Adicionar</summary><div class="caixinha">${aqui.somar.map(([u, n]) => `<a href="${PAINEL}/${u}">${n}</a>`).join("")}</div></details>`;
  return `<header class="barra"><div class="largura"><a class="nomeblog" href="${base}/">${esc(site.titulo)}</a>
<nav aria-label="Principal">${ITENS.map((i) => `<div class="item"><a href="${base}${i.url}"${i === aqui ? ' aria-current="page"' : ""}>${ic(`<path d="${i.d}"/>`)}<span>${i.nome}</span></a><div class="caixinha">${links(i).join("")}</div></div>`).join("")}</nav>
${edicao ? `<a class="aparencia" href="${PAINEL}/aparencia"${atual === "aparencia" ? ' aria-current="page"' : ""}>${ic('<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.3-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10zM7.5 11.5v.01M10.5 7.5v.01M15 7.5v.01"/>')}<span>Aparência</span></a>` : ""}</div></header>
${aqui ? `<div class="sub"><div class="largura"><nav aria-label="Dentro de ${aqui.nome}">${links(aqui).join("")}${edicao ? `<a class="organizar" href="${PAINEL}/${aqui.tipo}/lista">Organizar lista</a>` : ""}</nav>${somar}</div></div>` : ""}`;
}
