// O mesmo menu no blog e no painel. Clicar nele sempre leva ao blog.
import { ENDERECO } from "./endereco.js";
const PAINEL = ENDERECO + "/painel";
const ic = (d) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
import { ITENS } from "./itens.js";
export { ITENS };
// Os ajustes, em grupos. Cada item: [endereço, nome, frase da página "Todos os ajustes", só do perfil principal?, só no
// Linux? (true; "ou-android": Linux ou celular; "android": só no celular)]
// Os ajustes, em grupos: [endereço, nome, o que faz, só no perfil principal, só no Linux/Android, palavras da busca]
export const GRUPOS_AJUSTES = [
  [
    "Visual do diário",
    [
      [
        "aparencia",
        "Cores e letras",
        "O visual do diário inteiro: claro ou escuro, as cores, a letra, o topo e o menu.",
        false,
        false,
        "aparência tema modo escuro claro noturno paleta cor fonte letra tamanho largura fundo animação topo foto menu dicas música datas especiais aniversário",
      ],
      [
        "personalizar",
        "Cada parte do diário",
        "Biblioteca, Locadora, Discoteca e as outras: nomes, ordem, capas e o estilo da estante. E a folha do diário.",
        false,
        false,
        "personalizar estante prateleira estilo capa ordem nome aba sentimentos humor ideias modelos hábitos papel folha redes sociais meta palavras",
      ],
      [
        "comecar",
        "Primeiros passos",
        "Refazer as primeiras escolhas, passo a passo.",
        false,
        false,
        "começar início assistente",
      ],
    ],
  ],
  [
    "Lembretes e celular",
    [
      [
        "notificacoes",
        "Lembretes, avisos e dicas",
        "Ligue ou desligue cada lembrete, aviso e dica.",
        false,
        false,
        "notificação alerta lembrar escrever aviso dica",
      ],
      [
        "rotina",
        "Minha rotina",
        "Os dias e horários em que você estuda, usados nos lembretes e na agenda.",
        false,
        false,
        "estudo horário dias semana plantão escala agenda",
      ],
      [
        "celular",
        "Celular e outros PCs",
        "Abrir o diário de longe, pelo Tailscale.",
        true,
        true,
        "telefone tailscale acesso remoto",
      ],
      [
        "trava",
        "Trancar o aplicativo",
        "Pedir a digital ou o PIN do celular para abrir o diário.",
        false,
        "android",
        "digital biometria pin bloqueio",
      ],
    ],
  ],
  [
    "Segurança e cópias",
    [
      [
        "perfil",
        "Meu perfil e senha",
        "Nome, senha, e-mail de recuperação e sair sozinho.",
        false,
        false,
        "conta senha email sair",
      ],
      [
        "copia",
        "Cópia de segurança",
        "As cópias de cada dia e o Voltar para esta.",
        false,
        false,
        "backup restaurar voltar recuperar",
      ],
      ["lixeira", "Lixeira", "O que foi apagado, para trazer de volta.", false, false, "apagado excluído desfazer"],
      [
        "sincronia",
        "Sincronização",
        "O diário igual em todos os computadores, pela nuvem.",
        true,
        false,
        "nuvem onedrive google drive outro computador",
      ],
    ],
  ],
  [
    "Relatórios e exportar",
    [
      [
        "semana",
        "Resumo da semana",
        "Dias escritos, como você se sentiu, estudos e o que terminou.",
        false,
        false,
        "semanal",
      ],
      [
        "relatorio",
        "Relatório do mês",
        "Como foi o seu hábito no mês, comparado com o anterior.",
        false,
        false,
        "mensal números",
      ],
      [
        "livro",
        "Livro do ano",
        "O ano inteiro num livrinho com capa, textos, fotos, livros e metas.",
        false,
        false,
        "retrospectiva",
      ],
      [
        "exportar",
        "Exportar para PDF",
        "Os textos de um período num arquivo para guardar ou imprimir.",
        false,
        false,
        "imprimir pdf",
      ],
      [
        "pacote",
        "Levar o diário",
        "Nuvem, online ou arquivo trancado: o diário em outro lugar.",
        false,
        false,
        "mudar computador arquivo online publicar",
      ],
    ],
  ],
  [
    "Ajuda",
    [
      ["manual", "Manual", "Como usar cada parte do diário, com imagens.", false, false, "ajuda como usar"],
      [
        "opiniao",
        "Contar um problema ou dar uma ideia",
        "Um defeito ou uma sugestão: um formulário curto, em português, no GitHub.",
        false,
        false,
        "problema defeito erro bug sugestão ideia opinião ajuda contato",
      ],
      [
        "novidades",
        "Novidades",
        "O que mudou em cada versão, com imagens e animações.",
        false,
        false,
        "versão mudanças",
      ],
      [
        "versoes",
        "Atualizações e versões",
        "Procurar versões novas e escolher qual versão usar.",
        true,
        false,
        "atualizar versão nova",
      ],
    ],
  ],
];
// Ajustes que ficam dentro de uma página: a busca dos Ajustes leva direto a eles. [nome, endereço, onde fica]
export const ATALHOS_AJUSTES = [
  ["Claro ou escuro", "aparencia#cores", "Cores e letras › Cores"],
  ["Paleta de cores", "aparencia#cores", "Cores e letras › Cores"],
  ["Datas especiais e aniversário", "aparencia#cores", "Cores e letras › Cores"],
  ["Tipo e tamanho da letra", "aparencia#letras", "Cores e letras › Letras"],
  ["Largura, cantos, fundo e animações", "aparencia#pagina", "Cores e letras › Página"],
  ["Nome, frase e foto do topo", "aparencia#topo", "Cores e letras › Topo"],
  ["Partes que aparecem no menu", "aparencia#partes", "Cores e letras › Menu e dicas"],
  ["Dicas no canto da tela", "aparencia#partes", "Cores e letras › Menu e dicas"],
  ["Estilo da estante da Biblioteca", "personalizar?parte=livros#s-estante", "Cada parte › Biblioteca"],
  ["Estilo das prateleiras da Locadora", "personalizar?parte=filmes#s-estante", "Cada parte › Locadora"],
  ["Estilo da estante de discos", "personalizar?parte=musicas#s-estante", "Cada parte › Discoteca"],
  ["Estilo da estante do Fliperama", "personalizar?parte=jogos#s-estante", "Cada parte › Fliperama"],
  ["Estilo da prateleira das Receitas", "personalizar?parte=receitas#s-estante", "Cada parte › Receitas"],
  ["Nomes das partes e das abas", "personalizar?parte=livros", "Cada parte › escolha a parte"],
  ["Ordem e tamanho das capas", "personalizar?parte=livros", "Cada parte › escolha a parte"],
  ["Papel e letra da folha", "personalizar#s-folha", "Cada parte › Diário"],
  ["Ideias e modelos de texto", "personalizar#s-escrever", "Cada parte › Diário"],
  ["Lista de sentimentos", "personalizar#s-sentimentos", "Cada parte › Diário"],
  ["Hábitos do dia", "personalizar#s-habitos", "Cada parte › Diário"],
  ["Longe das redes sociais", "personalizar#s-redes", "Cada parte › Diário"],
  ["Trocar a senha", "perfil", "Segurança e cópias › Meu perfil"],
  ["Voltar uma cópia antiga", "copia", "Segurança e cópias › Cópia de segurança"],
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
  // Menu de cima em duas linhas: (1) o nome do diário, a busca e os Ajustes; (2) as partes, em grupos (o diário, as
  // coleções, a vida e os estudos). Ao rolar, a linha 1 sai e a linha das partes fica presa no alto (css/menu.css).
  const GRUPO = {
      livros: "colecoes",
      filmes: "colecoes",
      musicas: "colecoes",
      jogos: "colecoes",
      receitas: "colecoes",
    },
    grupo = (i) => (i.url === "/" ? "diario" : GRUPO[i.tipo] || "vida");
  const lupa = ic('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>');
  const engrenagem = ic(
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  );
  const titulo = esc(site.titulo),
    selo = esc((String(site.titulo || "D").trim()[0] || "D").toUpperCase());
  return `<header class="barra nova"><div class="largura linha-topo"><a class="nomeblog" href="${base}/"><span class="selo${site.imagemMenu ? " com-imagem" : ""}" aria-hidden="true">${site.imagemMenu ? `<img src="${base}/fotos/${esc(site.imagemMenu)}" alt="">` : selo}</span><span class="titulo-blog">${titulo}</span></a>
${
  edicao
    ? `<form class="busca-topo" role="search" action="${PAINEL}/procurar">${lupa}<input type="search" name="q" placeholder="Buscar em tudo" aria-label="Buscar em tudo: textos, livros, filmes, metas, ajustes" autocomplete="off"><kbd aria-hidden="true">Ctrl K</kbd></form>
<div class="ferramentaria"><a class="botao-icone so-celular" href="${PAINEL}/procurar" aria-label="Buscar" title="Buscar">${lupa}</a><details class="somar menu-ajustes"><summary class="botao-ajustes" title="Ajustes (Ctrl + ,)">${engrenagem}<span>Ajustes</span></summary><div class="caixinha ajustes">${gruposAjustes()
        .map(
          ([g, itens]) =>
            `<div class="grupo"><p>${g}</p>${itens.map(([u, n]) => `<a href="${PAINEL}/${u}">${n}</a>`).join("")}</div>`,
        )
        .join("")}<a class="todos" href="${PAINEL}/ajustes">Todos os ajustes</a></div></details></div>`
    : ""
}</div>
<div class="linha-partes"><div class="largura"><nav aria-label="Partes do diário">${visiveis
    .map(
      (i, k) =>
        `<div class="item${k && grupo(i) !== grupo(visiveis[k - 1]) ? " novo-grupo" : ""}"><a href="${base}${i.url}"${i === aqui ? ' aria-current="page"' : ""}>${ic(`<path d="${i.d}"/>`)}<span>${nomeDe(i)}</span></a></div>`,
    )
    .join("")}${mais}</nav></div></div></header>
${
  aqui
    ? `<div class="sub"><div class="largura"><nav aria-label="Dentro de ${nomeDe(aqui)}">${links(aqui).join("")}</nav>${
        // fora da fileira de abas (que rola para o lado), para nunca ficar cortado; em tela estreita, só o ícone
        edicao
          ? `<a class="organizar" href="${PAINEL}/${aqui.tipo}/lista" title="Organizar lista" aria-label="Organizar lista">${ic('<path d="M4 6h10M4 12h10M4 18h10M18 5v14M15.5 16.5 18 19l2.5-2.5M15.5 7.5 18 5l2.5 2.5"/>')}<span>Organizar lista</span></a>`
          : ""
      }${somar}</div></div>`
    : ""
}`;
}
