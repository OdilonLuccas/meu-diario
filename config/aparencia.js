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
  areia: {
    nome: "Areia",
    claro: true,
    cor: "#efe0c4",
    cor2: "#e9d2b8",
    ar: "#f0dfc0",
    forte: "#86561c",
    livros: ["#e3c89a", "#c9d8b4", "#e8b4a0", "#a9c4d6"],
  },
  salvia: {
    nome: "Sálvia",
    claro: true,
    cor: "#cfe0cc",
    cor2: "#dfe6c8",
    ar: "#cfe3cc",
    forte: "#3d6943",
    livros: ["#b2cfad", "#e9d29a", "#c8b7dc", "#f0b9a8"],
  },
  coral: {
    nome: "Coral",
    claro: true,
    cor: "#ffcfc4",
    cor2: "#ffe1b8",
    ar: "#ffd0c4",
    forte: "#b0392c",
    livros: ["#fbad9c", "#f9d58f", "#a5d4d0", "#c3b5e6"],
  },
  aqua: {
    nome: "Água",
    claro: true,
    cor: "#bfeeea",
    cor2: "#c9e3fb",
    ar: "#bdf0eb",
    forte: "#0e6b67",
    livros: ["#94dcd5", "#f6c99a", "#b4c6f2", "#f3b2c4"],
  },
  baunilha: {
    nome: "Baunilha",
    claro: true,
    cor: "#fbf0cf",
    cor2: "#f6e2c4",
    ar: "#faefcc",
    forte: "#755710",
    livros: ["#f2dc9a", "#e8bfa0", "#bcd7b0", "#b8c8e6"],
  },
  neblina: {
    nome: "Neblina",
    claro: true,
    cor: "#e4e0ec",
    cor2: "#e9e3e0",
    ar: "#e2deeb",
    forte: "#574c76",
    livros: ["#cfc7de", "#e6cfc3", "#bfd6cf", "#d9c3d3"],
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
  cafe: {
    nome: "Café",
    cor: "#6b4430",
    cor2: "#8c5a3c",
    ar: "#e8cdb5",
    livros: ["#6b4430", "#d9a55b", "#5f7d5a", "#a8473a"],
  },
  vinho: {
    nome: "Vinho",
    cor: "#7a1f3d",
    cor2: "#5c2340",
    ar: "#f2b8c8",
    livros: ["#7a1f3d", "#d8a24a", "#3f6d6a", "#b8576b"],
  },
  oceano: {
    nome: "Oceano",
    cor: "#0f6d78",
    cor2: "#164f7a",
    ar: "#a8e3e8",
    livros: ["#0f6d78", "#f2b34a", "#c4505e", "#4c6fa8"],
  },
  terracota: {
    nome: "Terracota",
    cor: "#b5532f",
    cor2: "#8f4a2a",
    ar: "#ffcfb0",
    livros: ["#b5532f", "#3f6f6a", "#e3b04b", "#6a4c7d"],
  },
  oliva: {
    nome: "Oliva",
    cor: "#5d6b2a",
    cor2: "#7a7a32",
    ar: "#dfe5b0",
    livros: ["#5d6b2a", "#d98c3a", "#4a6f8f", "#a8455a"],
  },
  cobalto: {
    nome: "Cobalto",
    cor: "#2a3fa8",
    cor2: "#4a2fa0",
    ar: "#b8c4ff",
    livros: ["#2a3fa8", "#f0b44a", "#2f8f7a", "#c2456a"],
  },
  // Paletas profundas: feitas para o modo escuro (escolher uma liga o escuro)
  noite: {
    nome: "Noite",
    escuro: true,
    cor: "#1e2a4a",
    cor2: "#3a2a5e",
    ar: "#9fb2e8",
    livros: ["#2d3f6e", "#e0b04f", "#7a5aa8", "#3f8f8a"],
  },
  aurora: {
    nome: "Aurora",
    escuro: true,
    cor: "#3b2a6b",
    cor2: "#12695e",
    ar: "#b8a6f0",
    livros: ["#4a3590", "#1f9a86", "#e07a9a", "#e8c35a"],
  },
  musgo: {
    nome: "Musgo",
    escuro: true,
    cor: "#22392f",
    cor2: "#3c4a2a",
    ar: "#a6d0b6",
    livros: ["#2f5a46", "#c9a24a", "#8a5a3c", "#5a7fa0"],
  },
  neon: {
    nome: "Neon",
    escuro: true,
    cor: "#c0267a",
    cor2: "#2a6fd6",
    ar: "#ff9bd0",
    livros: ["#c0267a", "#2a6fd6", "#22b39a", "#f0c03a"],
  },
  carvao: {
    nome: "Carvão",
    escuro: true,
    cor: "#26262b",
    cor2: "#3d3540",
    ar: "#d0c8d8",
    livros: ["#3a3a42", "#b8865a", "#6a7f8f", "#9a5a6a"],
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
// Mais letras: cada uma com o texto e os títulos
Object.assign(LETRAS, {
  arredondada: {
    nome: "Arredondada, amigável",
    texto: "Nunito, system-ui, sans-serif",
    titulo: "Nunito, system-ui, sans-serif",
    escala: 1,
  },
  classica: { nome: "Clássica", texto: "Lora, Georgia, serif", titulo: "Lora, Georgia, serif", escala: 1 },
  revista: {
    nome: "De revista, títulos elegantes",
    texto: "Lora, Georgia, serif",
    titulo: "Playfair, Georgia, serif",
    escala: 1.05,
  },
  maquina: {
    nome: "Máquina de escrever",
    texto: "JetBrains, ui-monospace, monospace",
    titulo: "JetBrains, ui-monospace, monospace",
    escala: 0.95,
  },
});
// O formato da página (Aparência > Formato). O primeiro de cada um é o padrão, que deixa tudo como sempre foi.
export const FORMATO = {
  entrelinha: {
    nome: "Espaço entre as linhas",
    opcoes: {
      normal: { nome: "Normal", v: 1.7 },
      junto: { nome: "Mais junto", v: 1.5 },
      solto: { nome: "Mais solto", v: 1.95 },
    },
  },
  largura: {
    nome: "Largura da página",
    opcoes: {
      normal: { nome: "Normal", v: "62rem" },
      estreita: { nome: "Estreita, como um livro", v: "50rem" },
      larga: { nome: "Larga, para telas grandes", v: "78rem" },
    },
  },
  cantos: { nome: "Cantos", opcoes: { redondos: { nome: "Arredondados" }, retos: { nome: "Retos" } } },
  fundo: {
    nome: "Fundo da página",
    opcoes: {
      liso: { nome: "Liso" },
      pontos: { nome: "Pontinhos" },
      caderno: { nome: "Linhas de caderno" },
      quadriculado: { nome: "Quadriculado" },
    },
  },
  topo: {
    nome: "Topo do diário",
    opcoes: {
      degrade: { nome: "Degradê" },
      liso: { nome: "Uma cor só" },
      listras: { nome: "Listras" },
      foto: { nome: "Uma foto minha" },
    },
  },
  momento: {
    nome: "Cartões do topo",
    opcoes: {
      cartoes: { nome: "Cartões iguais", frase: "Todos do mesmo tamanho, com os nomes alinhados." },
      capas: { nome: "Capas soltas", frase: "Cada capa no seu formato, como um mural." },
    },
  },
  movimento: {
    nome: "Animações",
    opcoes: { normal: { nome: "Normais" }, menos: { nome: "Menos movimento na tela" } },
  },
};
const qual = (site, k) =>
  Object.hasOwn(FORMATO[k].opcoes, site[k] || "") ? site[k] : Object.keys(FORMATO[k].opcoes)[0];
const RETOS =
  "button,.botao,input:not([type=radio]):not([type=checkbox]),textarea,select,.cartao,.ficha fieldset,.caixinha,.dica,.temas label,.pilulas label,.aviso,.capa-item,.torrada";
const TRACO = "color-mix(in srgb, var(--linha) 70%, transparent)";
// As regras extras do formato (os seletores começam com "html body" para valer sobre o estilo.css)
function formato(site) {
  const r = [];
  const largura = FORMATO.largura.opcoes[qual(site, "largura")].v;
  if (largura !== "62rem") r.push(`html body .largura{max-width:${largura}}`);
  if (qual(site, "cantos") === "retos") r.push(`html body :is(${RETOS}){border-radius:0!important}`);
  const fundo = qual(site, "fundo");
  if (fundo === "pontos")
    r.push(`html body{background-image:radial-gradient(${TRACO} 1.2px,transparent 1.6px);background-size:22px 22px}`);
  if (fundo === "caderno")
    r.push(`html body{background-image:repeating-linear-gradient(transparent 0 31px,${TRACO} 31px 32px)}`);
  if (fundo === "quadriculado")
    r.push(
      `html body{background-image:linear-gradient(${TRACO} 1px,transparent 1px),linear-gradient(90deg,${TRACO} 1px,transparent 1px);background-size:26px 26px}`,
    );
  const topo = qual(site, "topo");
  if (topo === "liso") r.push("html body .capa{background:var(--capa)}");
  if (topo === "listras")
    r.push(
      "html body .capa{background:repeating-linear-gradient(135deg,var(--capa) 0 28px,color-mix(in srgb,var(--capa) 82%,var(--capa2)) 28px 56px)}",
    );
  if (qual(site, "momento") === "capas") {
    // o modelo antigo: cada capa no seu formato, alinhadas por baixo; no celular, rolam para o lado
    const m = "html body .momento";
    r.push(
      `${m} .quadro{width:auto;height:8.5rem;aspect-ratio:auto;align-items:flex-end;justify-content:flex-start;padding:0;background:none}`,
      `${m} .quadro img,${m} .quadro.alto img{width:auto;height:auto;max-width:100%;max-height:100%;aspect-ratio:auto;object-fit:fill;border-radius:6px}`,
      `${m} .quadro .capinha,${m} .quadro.alto .capinha{width:auto;height:100%}`,
      `${m} .quadro.conta{width:8.5rem;align-items:flex-start;justify-content:center;padding:1rem;background:var(--papel);border-radius:6px}`,
      `${m} strong{display:block;min-height:0;-webkit-line-clamp:none;line-clamp:none}`,
      `@media(max-width:44rem){${m}{display:flex;flex-wrap:nowrap;overflow-x:auto;padding-bottom:.75rem}${m} li{flex:none;width:8.5rem}}`,
    );
  }
  if (qual(site, "movimento") === "menos")
    r.push(
      "html body *,html body *::before,html body *::after{animation-duration:0.01ms!important;animation-iteration-count:1!important;transition-duration:0.01ms!important;scroll-behavior:auto!important}",
    );
  return r.join("");
}

export const TAMANHOS = {
  normal: { nome: "Normal", v: "1.125rem" },
  grande: { nome: "Grande", v: "1.25rem" },
  maior: { nome: "Bem grande", v: "1.4rem" },
};
export const MODOS = {
  auto: { nome: "Igual ao do computador" },
  claro: { nome: "Sempre claro" },
  escuro: { nome: "Sempre escuro" },
  horario: { nome: "Claro de dia, escuro à noite" },
};
// "Claro de dia, escuro à noite": das 6h às 18h claro, se a pessoa não mudar
export const HORAS = (site) => {
  const h = (v, p) => (Number.isInteger(+v) && +v >= 0 && +v <= 23 && String(v).trim() !== "" ? +v : p);
  return { dia: h(site?.diaComeca, 6), noite: h(site?.noiteComeca, 18) };
};
// O que vai no <head>, antes do estilo: marca a noite no <html> (e confere a cada minuto)
export function scriptDoHorario(site) {
  if (site?.modo !== "horario") return "";
  const { dia, noite } = HORAS(site);
  return `<script>(function(){var d=document.documentElement;function f(){var h=new Date().getHours();d.classList.toggle("noite",${dia}<${noite}?h<${dia}||h>=${noite}:h<${dia}&&h>=${noite})}f();setInterval(f,6e4)})()</script>`;
}

// Datas especiais (Aparência > Cores > Enfeitar nas datas especiais). "hoje" é "AAAA-MM-DD".
function pascoa(ano) {
  const a = ano % 19,
    b = Math.floor(ano / 100),
    c = ano % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    mes = Math.floor((h + l - 7 * m + 114) / 31),
    dia = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(ano, mes - 1, dia);
}
export function epocaDe(site, hoje) {
  if (!site?.epocas) return null;
  const [ano, mes, dia] = hoje.split("-").map(Number),
    md = hoje.slice(5),
    t = Date.UTC(ano, mes - 1, dia),
    p = pascoa(ano),
    dias = (n) => n * 864e5;
  const niver = /^\d\d-\d\d$/.test(site.aniversario || "") ? site.aniversario : "";
  if (niver && md === niver) return { id: "aniversario", enfeite: "🎂🎈🎉", frase: "Feliz aniversário!" };
  if (md >= "12-20" && md <= "12-26") return { id: "natal", enfeite: "🎄⭐🎁", frase: "Feliz Natal!" };
  if (md === "12-31" || md === "01-01") return { id: "anonovo", enfeite: "🎆✨🥂", frase: "Feliz ano novo!" };
  if (t >= p - dias(50) && t <= p - dias(46)) return { id: "carnaval", enfeite: "🎭🎊🥁", frase: "Bom carnaval!" };
  if (t >= p - dias(2) && t <= p) return { id: "pascoa", enfeite: "🐣🍫🌷", frase: "Feliz Páscoa!" };
  if (md >= "06-01" && md <= "06-30") return { id: "saojoao", enfeite: "🌽🔥🎶", frase: "Arraiá! Bom São João!" };
  return null;
}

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

// Nas estantes: cores de livro de verdade (ou as do tema, nos estilos claros), um enfeite na lombada e a letra.
const CORES_ESTANTE = {
  classicas: [
    "#23395b",
    "#7c2d3b",
    "#2e5e4e",
    "#a4552a",
    "#e6d5b8",
    "#4a4e69",
    "#6b705c",
    "#c8962e",
    "#355c7d",
    "#3d405b",
    "#8e5572",
    "#1f4e5f",
  ],
  neon: ["#ff4fa3", "#7c5cff", "#21d4fd", "#ffb627", "#2ee59d", "#ff6b4a", "#b84dff", "#3a86ff"],
};
// As cores de um item na estante: uma para cada família de estilos (clássicas, pastéis do tema e vivas); o CSS
// (css/ambientes.css, "as cores de cada família") escolhe a do estilo, então trocar o estilo muda as cores na hora.
// As listas de estilos de cada família ficam lá.
export function naEstante(item, site) {
  let n = 7;
  for (const c of item.id || item.titulo) n = (n * 31 + c.codePointAt(0)) >>> 0;
  const m = (n >>> 3) % 4,
    proprio = /^#[0-9a-f]{6}$/i.test(item.tom || "") ? item.tom : "";
  const familias = {
    cl: CORES_ESTANTE.classicas,
    pa: tem(TEMAS, site.tema, "mar").livros.concat(["#e9e2d0", "#c9d6cf"]),
    ne: CORES_ESTANTE.neon,
  };
  const cores = Object.entries(familias)
    .map(([k, lista]) => {
      const c = proprio || lista[n % lista.length],
        t = sobre(c);
      return `--c-${k}:${c};--t-${k}:${t === "#ffffff" && k !== "ne" && m % 2 === 0 ? "#f1dca6" : t};`;
    })
    .join("");
  const linhas = Math.min(3, Math.ceil(item.titulo.length / (item.autor && item.titulo.length <= 26 ? 13 : 17)));
  return (
    cores +
    `--w:${(1.6 + linhas * 1.15).toFixed(2)}rem;--h:${12.4 + (n % 5) * 0.5}rem;` +
    `--deco:var(--d${m});--letra:var(--f${(n >>> 5) % 2})`
  );
}

const tem = (o, k, padrao) => (Object.hasOwn(o, k) ? o[k] : o[padrao]);
export function estilo(site) {
  const tema = tem(TEMAS, site.tema, "mar"),
    letra = tem(LETRAS, site.letra, "livro");
  const propria = site.usarCor && /^#[0-9a-f]{6}$/i.test(site.cor || "");
  const minha = (k) => (/^#[0-9a-f]{6}$/i.test(site[k] || "") ? site[k] : undefined);
  // a paleta própria: a cor principal e, se quiser, a segunda do topo e a dos botões
  const cor = propria ? site.cor : tema.cor,
    par = propria ? [minha("cor2"), cor, minha("cor3") || ""] : [tema.cor2, tema.ar, tema.forte];
  const livros = [cor, ...tema.livros.slice(1)];
  const vars = (e) =>
    Object.entries(e && !propria && tema.forte ? paleta(tema.forte, true, undefined, tema.ar) : paleta(cor, e, ...par))
      .map(([k, v]) => `--${k}:${v}`)
      .join(";");
  const base =
    `--texto:${letra.texto};--titulo:${letra.titulo};--escala:${letra.escala};--tamanho:${tem(TAMANHOS, site.tamanho, "normal").v};--entrelinha:${FORMATO.entrelinha.opcoes[qual(site, "entrelinha")].v};` +
    livros.map((c, i) => `--l${i}:${c};--s${i}:${sobre(c)}`).join(";");
  const modo = site.modo,
    extra = formato(site);
  if (modo === "horario")
    return `:root{color-scheme:light;${base};${vars(false)}}:root.noite{color-scheme:dark;${vars(true)}}${extra}`;
  if (modo === "escuro" || modo === "claro")
    return `:root{color-scheme:${modo === "escuro" ? "dark" : "light"};${base};${vars(modo === "escuro")}}${extra}`;
  return `:root{color-scheme:light dark;${base};${vars(false)}}@media(prefers-color-scheme:dark){:root{${vars(true)}}}${extra}`;
}
