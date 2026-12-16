// Cores e letras do blog. Usado pelo gerador, pelo painel e pela prévia no navegador.
// cor e cor2 formam o topo; "ar" dá o tom do fundo claro.
// Paletas claras: topo em tom pastel e "forte" para botões, links e o modo escuro.
export const TEMAS = {
  lavanda: {
    nome: "Lavanda",
    claro: true,
    cor: "#d3c5f5",
    cor2: "#f3cfe4",
    ar: "#ddd0fb",
    forte: "#6746b8",
    livros: ["#b9a5ec", "#f3b7d3", "#a9d3ee", "#f7d999"],
  },
  ceu: {
    nome: "Céu",
    claro: true,
    cor: "#bfdff8",
    cor2: "#d3d9fb",
    ar: "#bfe0fa",
    forte: "#1f66ad",
    livros: ["#9ccbf0", "#f8d58f", "#b5b9f0", "#a8dcc9"],
  },
  menta: {
    nome: "Menta",
    claro: true,
    cor: "#bfe8d4",
    cor2: "#c5e8ee",
    ar: "#bdebd5",
    forte: "#17735a",
    livros: ["#97d8b9", "#f9cfa0", "#a6d5ea", "#f2b5bd"],
  },
  pessego: {
    nome: "Pêssego",
    claro: true,
    cor: "#ffd3b8",
    cor2: "#ffc9cd",
    ar: "#ffd2ba",
    forte: "#b1472a",
    livros: ["#fbb691", "#f7a9b4", "#a9d5c3", "#f6da8e"],
  },
  rosa: {
    nome: "Rosa",
    claro: true,
    cor: "#fbcbdc",
    cor2: "#cfdcfb",
    ar: "#fccbdd",
    forte: "#b03268",
    livros: ["#f5a9c4", "#adc6f5", "#f7d598", "#b6dfca"],
  },
  limao: {
    nome: "Limão",
    claro: true,
    cor: "#fbeb9e",
    cor2: "#d6efb0",
    ar: "#f9eea6",
    forte: "#5f6c10",
    livros: ["#f3dc6c", "#b9dd8a", "#f8b99a", "#a3d3e2"],
  },
  nuvem: {
    nome: "Nuvem",
    claro: true,
    cor: "#e1e7ee",
    cor2: "#d2dee9",
    ar: "#d3dde7",
    forte: "#3d5a78",
    livros: ["#bccad8", "#e8c9b4", "#b7d3c8", "#cfc3de"],
  },
  mar: {
    nome: "Mar",
    cor: "#1a5fa0",
    cor2: "#137a86",
    ar: "#a5cdf0",
    livros: ["#1a5fa0", "#f0b84a", "#2a9d8f", "#d9594c"],
  },
  entardecer: {
    nome: "Entardecer",
    cor: "#9c2f55",
    cor2: "#c24e2c",
    ar: "#ffc4a3",
    livros: ["#9c2f55", "#f2a65a", "#43608f", "#c24e2c"],
  },
  mata: {
    nome: "Mata",
    cor: "#1c6b58",
    cor2: "#4a7a2e",
    ar: "#b5dcae",
    livros: ["#1c6b58", "#e0a526", "#b03a5d", "#2f5d8c"],
  },
  ameixa: {
    nome: "Ameixa",
    cor: "#63397d",
    cor2: "#a5396c",
    ar: "#e6bfe4",
    livros: ["#63397d", "#e6a157", "#3f7d6e", "#c24d78"],
  },
  ipe: {
    nome: "Ipê",
    cor: "#f5bd1f",
    cor2: "#f79a45",
    ar: "#ffe08a",
    livros: ["#f5bd1f", "#3f6b3a", "#8a4b2d", "#2e6f95"],
  },
  goiaba: {
    nome: "Goiaba",
    cor: "#c43a5c",
    cor2: "#a53a7a",
    ar: "#ffb9c6",
    livros: ["#c43a5c", "#4d8b57", "#f0a868", "#51466e"],
  },
  grafite: {
    nome: "Grafite",
    cor: "#38424d",
    cor2: "#50626e",
    ar: "#c3cfd9",
    livros: ["#38424d", "#8e9aa6", "#b5543c", "#5d7f8c"],
  },
};
export const LETRAS = {
  livro: { nome: "De livro", texto: "Literata, Georgia, serif", titulo: "Bricolage, system-ui, sans-serif", escala: 1 },
  limpa: {
    nome: "Limpa, fácil de ler",
    texto: "Atkinson, system-ui, sans-serif",
    titulo: "Atkinson, system-ui, sans-serif",
    escala: 1,
  },
  caderno: {
    nome: "Caderno, títulos à mão",
    texto: "Literata, Georgia, serif",
    titulo: "Caveat, cursive",
    escala: 1.45,
  },
};
export const TAMANHOS = {
  normal: { nome: "Normal", v: "1.125rem" },
  grande: { nome: "Grande", v: "1.25rem" },
  maior: { nome: "Bem grande", v: "1.4rem" },
};
export const MODOS = {
  auto: { nome: "Igual ao do computador" },
  claro: { nome: "Sempre claro" },
  escuro: { nome: "Sempre escuro" },
};

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mistura = (a, b, p) => {
  const x = rgb(a),
    y = rgb(b);
  return hex(x.map((v, i) => v + (y[i] - v) * p));
};
const luz = (h) => {
  const [r, g, b] = rgb(h).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a, b) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const sobre = (f) => (contraste("#ffffff", f) >= 4.5 ? "#ffffff" : "#0c0f12");
// Puxa a cor para o claro ou o escuro até ficar legível sobre os fundos.
function legivel(cor, fundos, rumo) {
  for (let p = 0; p <= 1; p += 0.04) {
    const c = mistura(cor, rumo, p);
    if (fundos.every((f) => contraste(c, f) >= 4.6)) return c;
  }
  return rumo;
}

export function paleta(cor, escuro, cor2 = mistura(cor, "#0c0f12", 0.22), ar = cor, forte = "") {
  const preto = "#0c0f12",
    branco = "#ffffff";
  const fundo = escuro ? mistura("#111418", cor, 0.09) : mistura(branco, ar, forte ? 0.3 : 0.15);
  const papel = escuro ? mistura("#1d2127", cor, 0.12) : branco;
  const tinta = escuro ? mistura("#f1f3f5", ar, 0.1) : mistura(preto, forte || cor, 0.2);
  let capa = escuro ? mistura(cor, preto, 0.22) : cor,
    capa2 = escuro ? mistura(cor2, preto, 0.22) : cor2;
  const pior = (t) => Math.min(contraste(t, capa), contraste(t, capa2));
  const letra = pior(branco) >= pior(preto) ? branco : preto;
  while (pior(letra) < 4.5) {
    const r = letra === branco ? preto : branco;
    capa = mistura(capa, r, 0.08);
    capa2 = mistura(capa2, r, 0.08);
  }
  const base = escuro ? mistura(cor, ar, 0.62) : forte || cor;
  const acao = escuro ? legivel(base, [fundo, papel], branco) : forte || capa;
  return {
    acao,
    "sobre-acao": contraste(branco, acao) >= 4.5 ? branco : preto,
    fundo,
    papel,
    tinta,
    capa,
    capa2,
    "sobre-capa": letra,
    suave: legivel(mistura(tinta, fundo, 0.4), [fundo, papel], escuro ? branco : preto),
    link: legivel(base, [fundo, papel], escuro ? branco : preto),
    linha: mistura(fundo, tinta, 0.18),
  };
}

// Cor e tamanho de cada lombada, caixa ou disco. Sem capa, usa as cores do tema.
export function lombada(item, site) {
  let n = 7;
  for (const c of item.id || item.titulo) n = (n * 31 + c.codePointAt(0)) >>> 0;
  const c = /^#[0-9a-f]{6}$/i.test(item.tom || "") ? item.tom : tem(TEMAS, site.tema, "mar").livros[n % 4];
  const linhas = Math.min(3, Math.ceil(item.titulo.length / (item.autor && item.titulo.length <= 26 ? 13 : 17)));
  return `--c:${c};--t:${sobre(c)};--w:${(1.5 + linhas * 1.15).toFixed(2)}rem;--h:${12.6 + (n % 5) * 0.45}rem`;
}

const tem = (o, k, padrao) => (Object.hasOwn(o, k) ? o[k] : o[padrao]);
export function estilo(site) {
  const tema = tem(TEMAS, site.tema, "mar"),
    letra = tem(LETRAS, site.letra, "livro");
  const propria = site.usarCor && /^#[0-9a-f]{6}$/i.test(site.cor || "");
  const cor = propria ? site.cor : tema.cor,
    par = propria ? [] : [tema.cor2, tema.ar, tema.forte];
  const livros = [cor, ...tema.livros.slice(1)];
  const vars = (e) =>
    Object.entries(e && !propria && tema.forte ? paleta(tema.forte, true, undefined, tema.ar) : paleta(cor, e, ...par))
      .map(([k, v]) => `--${k}:${v}`)
      .join(";");
  const base =
    `--texto:${letra.texto};--titulo:${letra.titulo};--escala:${letra.escala};--tamanho:${tem(TAMANHOS, site.tamanho, "normal").v};` +
    livros.map((c, i) => `--l${i}:${c};--s${i}:${sobre(c)}`).join(";");
  const modo = site.modo;
  if (modo === "escuro" || modo === "claro")
    return `:root{color-scheme:${modo === "escuro" ? "dark" : "light"};${base};${vars(modo === "escuro")}}`;
  return `:root{color-scheme:light dark;${base};${vars(false)}}@media(prefers-color-scheme:dark){:root{${vars(true)}}}`;
}
