// Confere as telas do diário em vários tamanhos: celular pequeno, letra do sistema maior (como no Android com "tamanho
// da fonte" grande), tablet e notebook com escala de 125% e 150%. Aponta o que passa da borda da tela (a página
// rola para o lado) e textos cortados dentro de botões e campos. Usa um diário de exemplo.
//   node testes/telas.mjs                 todas as páginas, todos os tamanhos
//   node testes/telas.mjs /blog/estudos/  só essas páginas
import { abrirChrome } from "./chrome.mjs";
import { diarioDeExemplo } from "./exemplo.mjs";

// [largura da tela, tamanho da letra (%), é celular]
const TAMANHOS = [
  [320, 100, true],
  [360, 130, true],
  [412, 160, true],
  [412, 200, true],
  [768, 130, true],
  [1024, 100, false], // notebook 1280 com escala de 125%
  [910, 100, false], // notebook 1366 com escala de 150%
];
const pedidas = process.argv.slice(2).filter((a) => a.startsWith("/"));
const diario = await diarioDeExemplo({ cheio: true, dias: 40, nome: "Exemplo" });
const nav = await abrirChrome({ cabecalhos: { "x-blog-interna": diario.chave } });
const espera = (t) => new Promise((r) => setTimeout(r, t));

// as páginas: segue os links do diário, a partir do começo e dos Ajustes
async function paginas() {
  if (pedidas.length) return pedidas;
  const vistas = new Set(),
    // as estantes só aparecem na própria aba: entram pelo endereço com # da aba
    fila = [
      "/blog/",
      "/painel/ajustes",
      "/painel/diario",
      "/blog/biblioteca/#estante",
      "/blog/locadora/#prateleiras",
      "/blog/discoteca/#estante",
      "/blog/fliperama/#estante",
      "/blog/receitas/#estante",
    ];
  while (fila.length && vistas.size < 120) {
    const p = fila.shift();
    if (vistas.has(p)) continue;
    vistas.add(p);
    await nav.ir(diario.endereco + p);
    const links = await nav.rodar(
      `[...document.querySelectorAll("a[href]")].map(a=>new URL(a.href)).filter(u=>u.origin===location.origin).map(u=>u.pathname+u.search)`,
    );
    for (const l of links)
      if (
        !vistas.has(l) &&
        !fila.includes(l) &&
        /^\/(blog|painel)\//.test(l) &&
        !/\/(sair|apagar|baixar|exportar|agenda\.ics|copia\/baixar)|\.(pdf|zip|ics|json|xml|webp|jpg|png|webm|mp3)$|[?&](ano|mes|pagina)=\d/.test(
          l,
        ) &&
        !/\/blog\/\d{4}\/\d{2}\/\d{2}\/[^/]+\/$/.test(l) // um texto basta
      )
        fila.push(l);
  }
  // um texto do diário, de exemplo
  const texto = [...vistas].find((v) => /\/blog\/\d{4}\//.test(v));
  return [...vistas, ...(texto ? [] : [])];
}

const CONFERIR = (largura) => `
const L = ${largura}, achados = [];
const nome = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (e.classList.length ? "." + [...e.classList].slice(0, 2).join(".") : "");
const caminho = (e) => { const p = []; for (let x = e; x && x !== document.body && p.length < 4; x = x.parentElement) p.unshift(nome(x)); return p.join(" > "); };
const rolaDoLado = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return true; } return false; };
const escondido = (e) => { const r = e.getBoundingClientRect(); if (r.width === 0 || r.height === 0 || e.closest(".sr, [aria-hidden=true]")) return true; const fechado = e.closest("details:not([open])"); if (fechado && !e.closest("summary") && fechado !== e) return true; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === "hidden" || c.opacity === "0") return true; } return false; };
if (Math.max(innerWidth, document.documentElement.scrollWidth) > L + 1) achados.push({ tipo: "rola", onde: "a página rola para o lado (" + document.documentElement.scrollWidth + "px)" });
// o que passa da borda (o de fora, não cada filho)
const fora = [...document.body.querySelectorAll("*")].filter((e) => { if (escondido(e) || rolaDoLado(e)) return false; const r = e.getBoundingClientRect(); return (r.right > L + 1 || r.left < -1) && getComputedStyle(e).position !== "fixed"; });
for (const e of fora) if (!fora.includes(e.parentElement)) achados.push({ tipo: "borda", onde: caminho(e), texto: (e.innerText || e.value || "").trim().slice(0, 40), passa: Math.round(Math.max(e.getBoundingClientRect().right - L, -e.getBoundingClientRect().left)) });
// texto cortado: com reticências (…) ou escondido pela caixa (nomes, botões, abas, menus)
for (const e of document.body.querySelectorAll("*")) {
  if (escondido(e) || !e.childNodes.length || e.closest(".galeria, .capas, .estante, .momento, [data-cortar]") /* cortes de propósito */) continue;
  const s = getComputedStyle(e);
  const preso = s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none" || ((s.overflowX === "hidden" || s.overflowX === "clip") && s.whiteSpace === "nowrap");
  if (preso && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2) && e.clientWidth > 0 && (e.innerText || "").trim())
    achados.push({ tipo: "cortado", onde: caminho(e), texto: (e.innerText || "").trim().slice(0, 40) });
}
// cada caixinha que abre (Ajustes, Adicionar...): aberta como a pessoa abriria, tem de caber na tela
for (const d of document.querySelectorAll("details")) {
  const c = d.querySelector(":scope > .caixinha, :scope > div > .caixinha");
  if (!c || escondido(d)) continue;
  d.open = true;
  await new Promise((r) => setTimeout(r, 30));
  const r = c.getBoundingClientRect();
  if (r.right > L + 1 || r.left < -1) achados.push({ tipo: "caixinha", onde: caminho(c), passa: Math.round(Math.max(r.right - L, -r.left)) });
  const nav = document.querySelector(".barra nav"), fundo = nav && getComputedStyle(nav).position === "fixed" ? nav.getBoundingClientRect().top : innerHeight;
  if (r.bottom > fundo + 1 && getComputedStyle(c).overflowY === "visible" && ["sticky", "fixed"].includes(getComputedStyle(d.closest(".barra, .sub") || document.body).position)) achados.push({ tipo: "caixinha alta", onde: caminho(c), texto: "passa do fim da tela" });
  d.open = false;
}
return achados;`;

const lista = await paginas();
console.log(`Conferindo ${lista.length} páginas em ${TAMANHOS.length} tamanhos…`);
const problemas = new Map(); // "onde" → { tipo, texto, vezes: [página tamanho] }
for (const [L, letra, celular] of TAMANHOS) {
  await nav.cdp("Emulation.setDeviceMetricsOverride", { width: L, height: 800, deviceScaleFactor: 1, mobile: celular });
  await nav.cdp("Emulation.setTouchEmulationEnabled", { enabled: celular });
  // a letra do sistema maior: como o Android faz com a janela do aplicativo
  await nav.cdp("Page.setFontSizes", {
    fontSizes: { standard: Math.round((16 * letra) / 100), fixed: Math.round((13 * letra) / 100) },
  });
  for (const p of lista) {
    await nav.ir(diario.endereco + p);
    await espera(150);
    let achados;
    try {
      achados = await nav.rodar(CONFERIR(L));
    } catch (e) {
      console.log("  erro em", p, e.message);
      continue;
    }
    for (const a of achados) {
      const k = a.tipo + " " + a.onde;
      if (!problemas.has(k)) problemas.set(k, { ...a, vezes: [] });
      problemas.get(k).vezes.push(`${p} ${L}px/${letra}%`);
    }
  }
}
await nav.fechar();
await diario.fechar();
if (!problemas.size) {
  console.log("✓ Nenhum problema de tela.");
  process.exit(0);
}
for (const [, a] of [...problemas].sort((x, y) => y[1].vezes.length - x[1].vezes.length)) {
  console.log(`\n✗ ${a.tipo}: ${a.onde}${a.texto ? ` "${a.texto}"` : ""}${a.passa ? ` (passa ${a.passa}px)` : ""}`);
  console.log(`  ${a.vezes.length}x, ex.: ${a.vezes.slice(0, 4).join(" · ")}`);
}
console.log(`\n${problemas.size} problemas.`);
process.exit(1);
