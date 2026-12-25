// Personalizar o diário: as escolhas que valem só para os textos (papel, letra, escrita, sentimentos e como aparecem).
// Ficam em site.json, em "diario". Cada categoria pode ganhar o seu bloco do mesmo jeito.
import { unicos } from "./repetidos.js";
import { LETRAS } from "./aparencia.js";

// Escolhas de uma opção só: { campo: { nome, opcoes: { valor: nome } } }. A primeira opção é a padrão.
export const ESCOLHAS = {
  papel: {
    nome: "Papel das páginas",
    opcoes: {
      liso: "Liso",
      pautado: "Pautado, como caderno",
      quadriculado: "Quadriculado",
      pontilhado: "Pontilhado",
      envelhecido: "Envelhecido, amarelado",
    },
  },
  letra: {
    nome: "Letra dos textos",
    opcoes: {
      igual: "A mesma do resto do diário",
      ...Object.fromEntries(Object.entries(LETRAS).map(([k, l]) => [k, l.nome])),
    },
  },
  tamanho: {
    nome: "Tamanho do texto",
    opcoes: { igual: "O mesmo do resto", menor: "Menor", maior: "Maior", bemmaior: "Bem maior" },
  },
  data: { nome: "Como mostrar a data", opcoes: { grande: "Com o número do dia grande", simples: "Numa linha só" } },
  textos: {
    nome: "No Dia a dia",
    opcoes: {
      misto: "Frases do dia inteiras, páginas em resumo",
      resumo: "Tudo em resumo",
      inteiro: "Tudo inteiro",
    },
  },
  ordem: { nome: "Ordem dos textos", opcoes: { novos: "Mais novos primeiro", antigos: "Mais antigos primeiro" } },
  guardarComo: { nome: "Um texto novo começa como", opcoes: { pagina: "Página do diário", rascunho: "Rascunho" } },
  ordemSentimentos: {
    nome: "Ordem dos sentimentos",
    opcoes: { uso: "Os que mais uso primeiro", lista: "Na ordem da minha lista" },
  },
};

// Os blocos do começo do diário (antes dos textos), na ordem padrão: { chave: [nome, marca que liga e desliga] }
export const BLOCOS_INICIO = {
  rapido: ["Como foi hoje?", "mostrarRapido"],
  habitos: ["Hábitos de hoje", "mostrarHabitos"],
  redes: ["Tempo nas redes sociais", "redes"],
  retro: ["Retrospectiva do ano", "mostrarRetro"],
  nestedia: ["Neste dia", "nesteDia"],
};
// Liga e desliga: { campo: [nome, frase, padrão] }
export const MARCAS = {
  mostrarRapido: ["Como foi hoje?", "A frase do dia, no alto.", true],
  mostrarHabitos: ["Hábitos de hoje", "As caixinhas dos seus hábitos, quando há hábitos na lista.", true],
  mostrarRetro: ["Retrospectiva do ano", "O convite para ver o ano, quando ela fica pronta.", true],
  nesteDia: ["Mostrar “Neste dia”", "Textos escritos no mesmo dia, em meses e anos anteriores.", true],
  sentimentosNoRapido: [
    "Sentimentos no “Como foi hoje?”",
    "Os botões de sentimento logo abaixo da frase do dia.",
    true,
  ],
  soParaMim: ["Textos novos começam como “Só para mim”", "Ficam de fora se o diário for para a internet.", true],
  ideias: ["Mostrar uma ideia para escrever", "Uma por dia, na folha em branco, com o botão “Outra ideia”.", true],
  foco: [
    "Abrir a escrita no modo foco",
    "Só a folha na tela, sem menu nem detalhes. O botão Foco liga e desliga.",
    false,
  ],
  redes: [
    "Acompanhar o tempo nas redes sociais",
    "Um campo no início do diário para anotar os minutos do dia. O Relatório mostra o tempo que você ganhou.",
    false,
  ],
};

// Textos livres: { campo: [nome, tamanho máximo, padrão] }
export const TEXTOS = {
  pergunta: ["Pergunta do topo do diário", 60, "Como foi hoje?"],
  dica: ["Texto de apoio, dentro da caixa", 80, "Uma frase já basta."],
};

export const IDEIAS = [
  "O que fez hoje valer a pena?",
  "Uma coisa pequena que me deixou feliz.",
  "O que aprendi esta semana?",
  "Pelo que sou grato hoje?",
  "Uma conversa que ficou na cabeça.",
  "O que eu faria diferente hoje?",
  "Uma lembrança da infância que voltou.",
  "O que está me preocupando, e o que dá para fazer?",
  "Um lugar onde eu queria estar agora.",
  "O que estou lendo, vendo ou ouvindo, e o que achei.",
  "Uma pessoa que fez diferença na minha vida.",
  "Como está o meu corpo hoje? Dormi bem?",
  "Um objetivo para a próxima semana.",
  "Algo que me deixou com raiva, e por quê.",
  "Uma coisa que eu queria dizer a alguém.",
  "Como eu estava há um ano?",
  "O que me deu energia hoje, e o que me cansou?",
  "Uma decisão que preciso tomar.",
  "Três palavras para o dia de hoje.",
  "Um conselho que eu daria para mim mesmo.",
];

// Modelos de texto: "# Nome" e, nas linhas de baixo, o começo do texto
export const MODELOS = [
  { nome: "3 coisas boas", texto: "Três coisas boas de hoje:\n1. \n2. \n3. " },
  {
    nome: "Resumo da semana",
    texto: "O que marcou a semana:\n\nO que deu certo:\n\nO que quero mudar na próxima:\n",
  },
  {
    nome: "Dia de trabalho",
    texto: "Como foi o trabalho hoje:\n\nO que resolvi:\n\nComo estou saindo (cansaço, ânimo):\n",
  },
  { nome: "Como estou", texto: "Agora eu estou me sentindo:\n\nPor causa de:\n\nO que me ajudaria:\n" },
];
const modelosDoTexto = (t) =>
  String(t || "")
    .replace(/\r/g, "")
    .split(/^# */m)
    .map((b) => b.split("\n"))
    .map(([nome, ...resto]) => ({
      nome: [...nome.trim()].slice(0, 40).join(""),
      texto: resto.join("\n").trim().slice(0, 2000),
    }))
    .filter((m) => m.nome && m.texto)
    .slice(0, 20);
export const textoDosModelos = (lista) => lista.map((m) => `# ${m.nome}\n${m.texto}`).join("\n\n");

export const PADRAO = {
  ...Object.fromEntries(Object.entries(ESCOLHAS).map(([k, e]) => [k, Object.keys(e.opcoes)[0]])),
  ...Object.fromEntries(Object.entries(MARCAS).map(([k, m]) => [k, m[2]])),
  ...Object.fromEntries(Object.entries(TEXTOS).map(([k, t]) => [k, t[2]])),
  metaPalavras: 0,
  redesAntes: 0,
  inicio: Object.keys(BLOCOS_INICIO),
  listaIdeias: [], // vazia: usa IDEIAS
  sentimentos: [], // vazia: usa a lista de config/humores.js
  modelos: null, // vazio: usa MODELOS
  habitos: [], // vazia: sem hábitos no início do diário
};

const linhas = (texto, max, tam) =>
  [
    ...new Set(
      String(texto || "")
        .split("\n")
        .map((l) => [...l.replace(/\s+/g, " ").trim()].slice(0, tam).join(""))
        .filter(Boolean),
    ),
  ].slice(0, max);

// As escolhas do diário, com o padrão no que faltar ou estiver estranho.
export function doDiario(site) {
  const d = { ...PADRAO, ...(site?.diario || {}) };
  for (const [k, e] of Object.entries(ESCOLHAS)) if (!Object.hasOwn(e.opcoes, d[k])) d[k] = PADRAO[k];
  for (const k of Object.keys(MARCAS)) d[k] = !!d[k];
  for (const [k, [, max, padrao]] of Object.entries(TEXTOS))
    d[k] = typeof d[k] === "string" && d[k].trim() ? d[k].slice(0, max) : padrao;
  d.metaPalavras = Math.min(20000, Math.max(0, parseInt(d.metaPalavras, 10) || 0));
  d.redesAntes = Math.min(1440, Math.max(0, parseInt(d.redesAntes, 10) || 0));
  for (const k of ["listaIdeias", "sentimentos"])
    d[k] = Array.isArray(d[k]) ? d[k].filter((x) => typeof x === "string") : [];
  d.ideiasEmUso = d.listaIdeias.length ? d.listaIdeias : IDEIAS;
  d.habitos = Array.isArray(d.habitos) ? unicos(d.habitos.filter((x) => typeof x === "string")).slice(0, 12) : [];
  d.inicio = ordemDoInicio(d.inicio);
  d.modelosEmUso = Array.isArray(d.modelos)
    ? d.modelos.filter((m) => m && typeof m.nome === "string" && typeof m.texto === "string")
    : MODELOS;
  return d;
}

// A ordem dos blocos do começo: os conhecidos, sem repetir; os que faltarem vão para o fim
function ordemDoInicio(lista) {
  const ok = (Array.isArray(lista) ? lista : []).filter(
    (k, i, l) => Object.hasOwn(BLOCOS_INICIO, k) && l.indexOf(k) === i,
  );
  return [...ok, ...Object.keys(BLOCOS_INICIO).filter((k) => !ok.includes(k))];
}
// Lê o formulário da tela Personalizar o diário. Erros voltam como texto.
export function lerFormulario(form) {
  const d = {};
  for (const [k, e] of Object.entries(ESCOLHAS)) {
    if (!Object.hasOwn(e.opcoes, form.get(k) || "")) return { erro: `Escolha uma opção em ${e.nome}.` };
    d[k] = form.get(k);
  }
  for (const k of Object.keys(MARCAS)) d[k] = form.has(k);
  for (const [k, [, max, padrao]] of Object.entries(TEXTOS)) d[k] = (form.get(k) || "").trim().slice(0, max) || padrao;
  const meta = (form.get("metaPalavras") || "0").trim();
  if (!/^\d{1,5}$/.test(meta) || +meta > 20000) return { erro: "A meta de palavras é um número de 0 a 20000." };
  d.metaPalavras = +meta;
  const antes = (form.get("redesAntes") || "0").trim();
  if (!/^\d{1,4}$/.test(antes) || +antes > 1440) return { erro: "O tempo nas redes é um número de 0 a 1440 minutos." };
  d.redesAntes = +antes;
  const ideias = linhas(form.get("listaIdeias"), 200, 200);
  d.listaIdeias = ideias.join("\n") === IDEIAS.join("\n") ? [] : ideias; // igual à lista pronta: segue a do programa
  d.sentimentos = linhas(form.get("sentimentos"), 80, 24);
  d.habitos = unicos(linhas(form.get("habitos"), 40, 40)).slice(0, 12); // cada hábito uma vez só
  d.inicio = ordemDoInicio((form.get("inicio") || "").split(","));
  const modelos = modelosDoTexto(form.get("modelos"));
  d.modelos = textoDosModelos(modelos) === textoDosModelos(MODELOS) ? null : modelos; // igual ao pronto: segue o do programa
  return { diario: d };
}

// A ideia do dia: muda uma vez por dia, na ordem da lista.
export function ideiaDoDia(d, hoje = new Date()) {
  const dia = Math.floor((hoje - new Date(hoje.getFullYear(), 0, 0)) / 86_400_000);
  return d.ideiasEmUso[dia % d.ideiasEmUso.length];
}

// O estilo das páginas do diário: o card do Dia a dia (.folha), a página aberta (.folio) e a folha de escrever (.papel).
const TRACO = "color-mix(in srgb, var(--linha) 85%, transparent)";
const TAMANHO = { menor: 0.92, maior: 1.12, bemmaior: 1.25 };
export function cssDoDiario(site) {
  const d = doDiario(site),
    aqui = "html body :is(.folha,.folio,.papel)",
    r = [];
  if (d.papel === "pautado")
    r.push(
      `${aqui}{background-image:linear-gradient(90deg,transparent 2.6rem,color-mix(in srgb,#d9534f 45%,transparent) 2.6rem 2.7rem,transparent 2.7rem),repeating-linear-gradient(transparent 0 calc(2rem - 1px),${TRACO} calc(2rem - 1px) 2rem);
  if (d.papel === "pautado")
    r.push(
      "html body .folha{padding-left:3.6rem}html body .folio{padding-left:max(3.6rem,clamp(1.5rem,5vw,4rem))}",
    );background-attachment:local}`,
    );
  if (d.papel === "quadriculado")
    r.push(
      `${aqui}{background-image:linear-gradient(${TRACO} 1px,transparent 1px),linear-gradient(90deg,${TRACO} 1px,transparent 1px);background-size:24px 24px}`,
    );
  if (d.papel === "pontilhado")
    r.push(`${aqui}{background-image:radial-gradient(${TRACO} 1.3px,transparent 1.7px);background-size:22px 22px}`);
  if (d.papel === "envelhecido")
    r.push(
      `${aqui}{background-color:color-mix(in srgb,var(--papel) 84%,#c9a165);background-image:radial-gradient(circle at 20% 10%,#ffffff14,transparent 45%),radial-gradient(circle at 90% 95%,#7a4b1a1c,transparent 55%)}`,
    );
  if (d.letra !== "igual") {
    const l = LETRAS[d.letra];
    r.push(`${aqui}{--texto:${l.texto};--titulo:${l.titulo};--escala:${l.escala};font-family:var(--texto)}`);
    r.push(`${aqui} :is(h1,h2,h3,textarea[name=titulo]){font-family:var(--titulo)}`);
  }
  if (TAMANHO[d.tamanho]) {
    const k = TAMANHO[d.tamanho];
    r.push(`html body :is(.folha,.papel) .texto{font-size:calc(var(--tamanho) * ${k})}`);
    r.push(`html body .folio .texto{font-size:calc(1.2rem * var(--escala) * ${k})}`);
  }
  return r.join("");
}

/* ---------- cada categoria: Biblioteca, Locadora, Discoteca, Metas e Web ---------- */
// Os nomes padrão (do menu e das seções) vêm de config/itens.js.
import { ITENS } from "./itens.js";

const ORDENS = {
  recentes: "Os adicionados por último primeiro",
  antigos: "Os adicionados primeiro",
  titulo: "Pelo nome, de A a Z",
};
export const CATEGORIAS = {
  livros: {
    ordens: { ...ORDENS, autor: "Pelo autor, de A a Z", nota: "Pela minha nota", data: "Pela data em que terminei" },
    capas: true,
    estante: "sebo",
  },
  filmes: {
    ordens: { ...ORDENS, ano: "Pelo ano de lançamento", nota: "Pela minha nota", data: "Pela data em que assisti" },
    capas: true,
    estante: "cinema",
  },
  musicas: {
    ordens: { ...ORDENS, autor: "Pelo artista, de A a Z", gosto: "Do que mais gosto" },
    capas: true,
    estante: "loja",
  },
  metas: {
    ordens: { ...ORDENS, prazo: "Pelo prazo mais perto", progresso: "As mais adiantadas primeiro" },
    marcas: {
      ritmo: ["Mostrar o ritmo", "“Em dia” ou “faltam tantos para ficar em dia”, nas metas com começo e prazo."],
      ideias: ["Mostrar as ideias de metas prontas", "As sugestões no fim da página Metas."],
      grafico: ["Mostrar o gráfico", "Uma linha com o quanto cada meta andou, mês a mês (ou semana a semana)."],
    },
  },
  jogos: {
    ordens: { ...ORDENS, ano: "Pelo ano de lançamento", nota: "Pela minha nota", data: "Pela data em que zerei" },
    capas: true,
    estante: "gamer",
  },
  receitas: {
    ordens: { ...ORDENS, nota: "Pela minha nota", data: "Pela data em que fiz" },
    capas: true,
    estante: "vovo",
  },
  web: {
    ordens: ORDENS,
    capas: true,
    marcas: { fontes: ["Mostrar “De onde veio”", "A faixa que separa os links por site (YouTube, Instagram...)."] },
  },
};
// As estantes da Biblioteca, da Locadora, da Discoteca, do Fliperama e das Receitas: o mesmo jeito de escolher
export const ESTILOS_ESTANTE = {
  madeira: ["Madeira clara", "Carvalho claro, com a parede na cor do tema e luz suave."],
  noite: ["Madeira escura", "Nogueira, parede escura e luz quente, como uma sala à noite."],
  classica: ["Biblioteca antiga", "Mogno, parede verde e plaquinhas douradas."],
  moderna: ["Branca e moderna", "Nichos brancos, limpos, com as cores do tema."],
  colorida: ["Colorida", "Cada nicho de uma cor, alegre como quarto de criança."],
  industrial: ["Tijolo e ferro", "Parede de tijolinho, ferro preto e madeira crua."],
  cozinha: ["Cozinha", "Azulejo branco, madeira de tábua de cortar e plaquinha de giz."],
  vitrine: ["Vitrine iluminada", "Fundo escuro e luz na beira das prateleiras, como uma locadora."],
  neon: ["Neon", "Roxo escuro com luzes de neon, como um fliperama."],
  // feitos para uma parte só (o terceiro item diz qual)
  sebo: ["Sebo de esquina", "Papel de parede listrado e antigo, madeira gasta e etiquetas escritas à mão.", "livros"],
  nordica: ["Nórdica", "Pinho bem claro, parede de linho, cantos redondos e livros em tons suaves.", "livros"],
  locadora: ["Locadora anos 90", "Parede azul, prateleiras vermelhas e plaquinhas amarelas de lançamento.", "filmes"],
  cinema: ["Cinema de rua", "Cortina de veludo vermelho e letreiro com lâmpadas, como na marquise.", "filmes"],
  loja: ["Loja de discos", "Caixotes de madeira, divisórias de papelão e pôsteres na parede.", "musicas"],
  setenta: ["Sala anos 70", "Jacarandá, papel de parede de bolinhas laranja e cantos arredondados.", "musicas"],
  gamer: ["Quarto gamer", "Preto fosco, parede de colmeia e fita de LED colorida nas prateleiras.", "jogos"],
  pixel: ["Pixel", "Céu estrelado e prateleiras quadradinhas, como num videogame antigo.", "jogos"],
  vovo: ["Cozinha da vó", "Azulejo azul e branco, madeira rústica e plaquinha bordada.", "receitas"],
  cafe: ["Cafeteria", "Parede de quadro-negro, madeira escura e etiquetas de papel pardo.", "receitas"],
};
// os estilos que uma parte pode usar: os dela primeiro, depois os de todas
export const estilosDe = (tipo) => Object.entries(ESTILOS_ESTANTE).filter(([, [, , so]]) => !so || so === tipo);
const estiloValido = (tipo, v) =>
  Object.hasOwn(ESTILOS_ESTANTE, v || "") && [undefined, tipo].includes(ESTILOS_ESTANTE[v][2]);
export const DISCOS = { vinil: "Discos de vinil, com toca-discos", cd: "CDs, com aparelho de CD" };
export const TAMANHOS_CAPA = { medias: "Médias", pequenas: "Pequenas, cabem mais", grandes: "Grandes" };
const MARCAS_CAPA = {
  legenda: ["Mostrar o nome embaixo de cada capa", "Desligado, ficam só as capas, como uma vitrine."],
  notas: ["Mostrar as notas e os favoritos sobre as capas", "As estrelas e o coração."],
};
// O que o menu tem para esta categoria: { nome, secoes: { âncora: nome } }
export function padraoDoMenu(tipo) {
  const i = ITENS.find((x) => x.tipo === tipo);
  return {
    nome: i.nome,
    secoes: Object.fromEntries(i.subs.filter(([h]) => h && !h.startsWith("/")).map(([h, n]) => [h, n])),
  };
}
export const marcasDe = (tipo) => ({
  ...(CATEGORIAS[tipo].capas ? MARCAS_CAPA : {}),
  ...(CATEGORIAS[tipo].marcas || {}),
});

// As escolhas de uma categoria, com o padrão no que faltar
export function daCategoria(site, tipo) {
  const c = CATEGORIAS[tipo],
    salvo = site?.categorias?.[tipo] || {},
    menu = padraoDoMenu(tipo);
  const d = {
    nome: typeof salvo.nome === "string" && salvo.nome.trim() ? salvo.nome.slice(0, 20) : menu.nome,
    secoes: {},
    ordem: Object.hasOwn(c.ordens, salvo.ordem) ? salvo.ordem : "recentes",
    capas: Object.hasOwn(TAMANHOS_CAPA, salvo.capas) ? salvo.capas : "medias",
  };
  if (c.estante) d.estante = estiloValido(tipo, salvo.estante) ? salvo.estante : c.estante;
  if (tipo === "musicas") d.discos = Object.hasOwn(DISCOS, salvo.discos) ? salvo.discos : "vinil";
  for (const [h, n] of Object.entries(menu.secoes)) {
    const s = salvo.secoes?.[h];
    d.secoes[h] = typeof s === "string" && s.trim() ? s.slice(0, 24) : n;
  }
  for (const k of Object.keys(marcasDe(tipo))) d[k] = salvo[k] !== false;
  return d;
}

// Lê o formulário de uma categoria (campos ordem, capas, nome, secao.<âncora> e as marcas)
export function lerCategoria(tipo, form) {
  const c = CATEGORIAS[tipo],
    menu = padraoDoMenu(tipo),
    p = (k) => (form.get(k) || "").trim(),
    corta = (t, n) => [...t].slice(0, n).join("");
  if (!Object.hasOwn(c.ordens, p("ordem"))) return { erro: "Escolha uma das ordens da lista." };
  const d = { ordem: p("ordem"), secoes: {} };
  if (c.capas) {
    if (!Object.hasOwn(TAMANHOS_CAPA, p("capas"))) return { erro: "Escolha um tamanho de capa." };
    d.capas = p("capas");
  }
  if (c.estante) {
    if (!estiloValido(tipo, p("estante"))) return { erro: "Escolha um estilo de estante." };
    d.estante = p("estante");
  }
  if (tipo === "musicas") {
    if (!Object.hasOwn(DISCOS, p("discos"))) return { erro: "Escolha vinil ou CD." };
    d.discos = p("discos");
  }
  const nome = corta(p("nome"), 20);
  if (nome && nome !== menu.nome) d.nome = nome;
  for (const [h, n] of Object.entries(menu.secoes)) {
    const t = corta(p(`secao.${h}`), 24);
    if (t && t !== n) d.secoes[h] = t;
  }
  for (const k of Object.keys(marcasDe(tipo))) d[k] = form.has(k);
  return { dados: d };
}

// Põe a lista na ordem escolhida. extra: { niveis } para a Discoteca, { pct(m) } para as Metas.
export function ordenar(lista, tipo, site, extra = {}) {
  const { ordem } = daCategoria(site, tipo),
    l = [...(lista || [])].reverse(), // empate: os mais novos primeiro
    texto = (v) => String(v || "").toLocaleLowerCase("pt-BR"),
    porTexto = (f) => (a, b) => !f(a) - !f(b) || texto(f(a)).localeCompare(texto(f(b)), "pt-BR"),
    porMaior = (f) => (a, b) => (f(b) ?? -1) - (f(a) ?? -1);
  const ordens = {
    recentes: null,
    antigos: () => 0,
    titulo: porTexto((i) => i.titulo),
    autor: porTexto((i) => i.autor || i.artista),
    nota: porMaior((i) => (i.nota ? +i.nota : null)),
    data: porTexto((i) => i.terminado || i.visto || i.zerado || i.feita), // AAAA-MM-DD: invertido abaixo
    ano: porMaior((i) => (/^\d{4}/.test(i.ano || "") ? +i.ano.slice(0, 4) : null)),
    gosto: porMaior((i) => {
      const n = (extra.niveis || []).indexOf(i.nivel);
      return i.nivel === "favorito" ? 999 : n < 0 ? null : 100 - n;
    }),
    prazo: porTexto((i) => i.prazo),
    progresso: porMaior((i) => (extra.pct ? extra.pct(i) : null)),
  };
  if (ordem === "antigos") return [...(lista || [])];
  if (ordem === "data")
    return l.sort(
      (a, b) =>
        !(a.terminado || a.visto || a.zerado || a.feita) - !(b.terminado || b.visto || b.zerado || b.feita) ||
        String(b.terminado || b.visto || b.zerado || b.feita || "").localeCompare(
          String(a.terminado || a.visto || a.zerado || a.feita || ""),
        ),
    );
  return ordens[ordem] ? l.sort(ordens[ordem]) : l;
}

// O estilo de cada categoria: tamanho das capas, nomes embaixo e notas
const GRADE = { pequenas: ["7rem", 3], grandes: ["13.5rem", 2] };
export function cssDasCategorias(site) {
  const r = [];
  for (const [tipo, c] of Object.entries(CATEGORIAS)) {
    if (!c.capas) continue;
    const d = daCategoria(site, tipo),
      aqui = `html body .acervo[data-tipo="${tipo}"]`;
    if (GRADE[d.capas]) {
      const [min, cel] = GRADE[d.capas];
      r.push(
        `@media(min-width:44.01rem){${aqui} .grade{grid-template-columns:repeat(auto-fill,minmax(${min},1fr))}}`,
        `@media(max-width:44rem){${aqui} .grade{grid-template-columns:repeat(${cel},minmax(0,1fr))}}`,
      );
    }
    if (!d.legenda) r.push(`${aqui} .grade li>:is(h3,h3+p){display:none}`);
    if (!d.notas) r.push(`${aqui} .marcanivel{display:none}`);
  }
  return r.join("");
}
