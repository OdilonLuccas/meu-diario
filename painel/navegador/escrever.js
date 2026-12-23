// A folha do diário: formatação, fotos e cuidados para não perder o texto.
import { diminui } from "/painel/imagem.js";
import "/blog/js/humores.js";
import Turndown from "/painel/turndown.js";

const f = document.getElementById("escrever"),
  folha = document.getElementById("folha"),
  barra = f.querySelector(".grupos"),
  foto = document.getElementById("foto"),
  diz = document.getElementById("diz");
const manda = (comando, valor) => document.execCommand(comando, false, valor);
let mudou = false, // qualquer campo
  mexeu = false, // o texto; sem isso, ele é guardado exatamente como estava
  lugar = null; // onde o cursor estava na folha

/* ---------- da folha para o texto guardado ---------- */
const conversor = new Turndown({ headingStyle: "atx", bulletListMarker: "-", emDelimiter: "*", hr: "---", br: "" });
conversor.addRule("foto", {
  filter: "img",
  replacement: (_, i) => {
    const src = (i.getAttribute("src") || "").replace(/^(https?:\/\/[^/]+)?\/blog\/fotos\//, "/fotos/");
    return src ? `![${(i.alt || "Foto").replace(/[[\]\n]/g, " ")}](${src})` : "";
  },
});
const guarda = () => {
  if (mexeu) f.elements.texto.value = conversor.turndown(folha).replace(/ /g, " ").trim();
};

/* ---------- formatação ---------- */
const dentro = (seletor) => {
  const n = getSelection().anchorNode,
    e = n && (n.nodeType === 1 ? n : n.parentElement)?.closest(seletor);
  return e && folha.contains(e) && e !== folha ? e : null;
};
const bloco = (seletor, nome) => manda("formatBlock", dentro(seletor) ? "p" : nome);
const ACOES = {
  negrito: () => manda("bold"),
  italico: () => manda("italic"),
  subtitulo: () => bloco("h1,h2,h3", "h2"),
  lista: () => listar("insertUnorderedList"),
  numeros: () => listar("insertOrderedList"),
  citacao: () => (dentro("blockquote") ? tiraCitacao() : citar()),
  desfazer: () => manda("undo"),
  refazer: () => manda("redo"),
  foto: () => foto.click(),
  foco: () => focar(!document.body.classList.contains("foco")),
};
// Modo foco: só a folha na tela (o padrão vem de Personalizar o diário)
function focar(liga) {
  document.body.classList.toggle("foco", liga);
  barra.querySelector('[data-acao="foco"]')?.setAttribute("aria-pressed", String(liga));
}
focar(f.hasAttribute("data-foco"));
addEventListener("keydown", (e) => e.key === "Escape" && document.body.classList.contains("foco") && focar(false));
// Ideia para escrever: "Outra ideia" passa para a próxima da lista
const caixaIdeia = document.querySelector(".ideia-escrever");
caixaIdeia?.querySelector("#outra-ideia").addEventListener("click", () => {
  const lista = JSON.parse(caixaIdeia.dataset.ideias),
    agora = document.getElementById("ideia"),
    i = (lista.indexOf(agora.textContent) + 1) % lista.length;
  agora.textContent = lista[i];
  folha.dataset.vazio = lista[i];
});
// A citação é montada aqui, e não pelo navegador: cada um faz de um jeito, e o Firefox não sai dela.
const daFolha = (n) => {
  while (n && n.parentNode !== folha) n = n.parentNode;
  return n;
};
function comCursor(mexe) {
  const { anchorNode: n, anchorOffset: o } = getSelection(); // mover um trecho tira o cursor dele
  mexe();
  getSelection().collapse(n, Math.min(o, n.nodeType === 3 ? n.length : n.childNodes.length));
  folha.dispatchEvent(new Event("input", { bubbles: true }));
}
// O Chrome deixa a lista dentro de um parágrafo; aqui ela sai, e o que vem depois vira parágrafo comum.
function listar(comando) {
  manda(comando);
  const presas = () => folha.querySelector("p > ul, p > ol")?.parentNode;
  if (!presas()) return;
  comCursor(() => {
    for (let p; (p = presas());) p.replaceWith(...p.childNodes);
  });
}
function citar() {
  const { startContainer, endContainer } = getSelection().getRangeAt(0),
    de = daFolha(startContainer),
    ate = daFolha(endContainer) || de;
  if (!de) return;
  comCursor(() => {
    const c = document.createElement("blockquote");
    de.before(c);
    for (let n = de; n;) {
      const proximo = n === ate ? null : n.nextSibling;
      c.append(n);
      n = proximo;
    }
  });
}
function tiraCitacao() {
  const c = dentro("blockquote");
  let linha = getSelection().anchorNode;
  while (linha !== c && linha.parentNode !== c) linha = linha.parentNode;
  comCursor(() => {
    if (linha === c) return c.replaceWith(...c.childNodes);
    const resto = document.createElement("blockquote");
    while (linha.nextSibling) resto.append(linha.nextSibling);
    c.after(linha);
    if (resto.textContent.trim() || resto.querySelector("img")) linha.after(resto);
    if (!c.textContent.trim() && !c.querySelector("img")) c.remove();
  });
}
const LIGADOS = {
  negrito: () => document.queryCommandState("bold") && !dentro("h1,h2,h3"),
  italico: () => document.queryCommandState("italic"),
  subtitulo: () => !!dentro("h1,h2,h3"),
  lista: () => !!dentro("ul"),
  numeros: () => !!dentro("ol"),
  citacao: () => !!dentro("blockquote"),
};
function marca() {
  const s = getSelection(),
    aqui = s.rangeCount && folha.contains(s.anchorNode);
  if (aqui) lugar = s.getRangeAt(0).cloneRange();
  for (const [acao, ligado] of Object.entries(LIGADOS))
    barra.querySelector(`[data-acao=${acao}]`).setAttribute("aria-pressed", String(!!aqui && ligado()));
}
// Volta para a folha no lugar em que o cursor estava, ou no fim do texto.
// O Firefox não põe o cursor sozinho, e sem ele o que se digita se perde.
function volta() {
  const s = getSelection(),
    jaEstava = document.activeElement === folha;
  folha.focus();
  if (jaEstava && s.rangeCount && folha.contains(s.anchorNode)) return;
  s.removeAllRanges();
  if (lugar && folha.contains(lugar.startContainer)) return s.addRange(lugar);
  s.selectAllChildren(folha.lastElementChild || folha);
  s.collapseToEnd();
}
manda("defaultParagraphSeparator", "p");
manda("styleWithCSS", false);
barra.addEventListener("mousedown", (e) => e.preventDefault()); // não tira o cursor do texto
barra.addEventListener("click", (e) => {
  const b = e.target.closest("[data-acao]");
  if (!b) return;
  volta();
  ACOES[b.dataset.acao]();
  marca();
});
document.addEventListener("selectionchange", marca);

folha.addEventListener("keydown", (e) => {
  // Enter numa linha vazia sai da citação
  if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
  const c = dentro("blockquote");
  if (!c || dentro("li")) return;
  if ((dentro("blockquote p, blockquote div") || c).textContent.trim()) return;
  e.preventDefault();
  tiraCitacao();
});

/* ---------- fotos ---------- */
const imagens = (lista) => [...(lista || [])].filter((a) => a.type.startsWith("image/"));
async function colocaFotos(arquivos) {
  for (const a of arquivos) {
    diz.textContent = "Colocando a foto…";
    try {
      const c = await diminui(a, 1600),
        r = await fetch("/painel/diario/foto", {
          method: "POST",
          body: new URLSearchParams({ foto: c.toDataURL("image/jpeg", 0.85) }),
        });
      if (!r.ok) throw 0;
      const src = "/blog/fotos/" + (await r.text());
      volta();
      const vazia = dentro("p");
      manda(
        "insertHTML",
        `${vazia?.textContent.trim() ? "<p><br></p>" : ""}<p><img src="${src}" alt="Foto"></p><p><br></p>`,
      );
      diz.textContent = "";
    } catch {
      diz.textContent = "Não consegui usar essa foto. Tente um arquivo JPG ou PNG.";
      return;
    }
  }
}
foto.addEventListener("change", () => {
  const a = imagens(foto.files);
  colocaFotos(a);
  foto.value = "";
});
// Colar: imagem vira foto; texto entra limpo, sem letras e cores de outros sites.
folha.addEventListener("paste", (e) => {
  e.preventDefault();
  const a = imagens(e.clipboardData.files);
  if (a.length) return colocaFotos(a);
  manda("insertText", e.clipboardData.getData("text/plain"));
});
folha.addEventListener("dragover", (e) => {
  if (e.dataTransfer.types.includes("Files")) e.preventDefault();
});
folha.addEventListener("drop", (e) => {
  const a = imagens(e.dataTransfer.files);
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  colocaFotos(a);
});

/* ---------- título, data e contagem ---------- */
const titulo = f.elements.titulo;
function cresce() {
  titulo.style.height = "auto";
  titulo.style.height = titulo.scrollHeight + "px";
}
titulo.addEventListener("input", () => {
  if (titulo.value.includes("\n")) titulo.value = titulo.value.replace(/\s*\n\s*/g, " ");
  cresce();
});
titulo.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  volta();
});
function mostraDia() {
  const d = new Date(f.elements.data.value + "T12:00"),
    p = (o) => (isNaN(d) ? "" : new Intl.DateTimeFormat("pt-BR", o).format(d)),
    num = Object.assign(document.createElement("span"), { className: "num", textContent: p({ day: "numeric" }) }),
    resto = document.createElement("span");
  const dia = document.getElementById("dia");
  if (dia.classList.contains("simples")) return (dia.textContent = p({ dateStyle: "full" }));
  resto.append(p({ weekday: "long" }), document.createElement("br"), p({ month: "long", year: "numeric" }));
  dia.replaceChildren(num, resto);
}
f.elements.data.addEventListener("input", mostraDia);
function confere() {
  const n = folha.innerText.split(/\s+/).filter(Boolean).length;
  const conta = document.getElementById("conta"),
    meta = +conta.dataset.meta || 0;
  conta.textContent = meta
    ? `${n} de ${meta} palavras${n >= meta ? " ✓ meta do texto alcançada" : ""}`
    : n === 1
      ? "1 palavra"
      : `${n} palavras`;
  folha.classList.toggle("vazia", !n && !folha.querySelector("img,li,h1,h2,h3,blockquote,hr"));
}
folha.addEventListener("input", () => {
  if (!folha.firstElementChild) comeca();
  mexeu = true;
  diz.textContent = "";
  confere();
});
// A folha vazia precisa de um parágrafo, para o texto não nascer solto.
function comeca() {
  if (folha.textContent.trim()) return manda("formatBlock", "p");
  folha.innerHTML = "<p><br></p>";
  if (document.activeElement === folha) getSelection().collapse(folha.firstChild, 0);
}

/* ---------- salvar e sair ---------- */
let enviando = false;
f.addEventListener("input", () => {
  mudou = true;
  clearTimeout(espera);
  espera = setTimeout(reserva, Math.max(0, Math.min(1500, ultima + 10_000 - Date.now())));
});

// Guarda sozinho o que ainda não foi salvo, para não perder nada se o navegador fechar ou faltar energia.
const avisoGuardado = document.getElementById("guardado");
let espera,
  ultima = Date.now(),
  pedido; // o envio em andamento
async function reserva(saindo) {
  clearTimeout(espera);
  if (!mudou || enviando) return;
  guarda();
  mudou = false;
  ultima = Date.now();
  pedido?.abort();
  const este = (pedido = new AbortController()),
    corpo = new URLSearchParams(new FormData(f));
  try {
    const r = await fetch("/painel/diario/guardar", {
      method: "POST",
      body: corpo,
      signal: este.signal,
      keepalive: saindo === true && corpo.toString().length < 60_000,
    });
    if (!r.ok) throw new Error();
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    avisoGuardado.textContent = f.elements.texto.value ? `Guardado às ${hora}, falta salvar` : "";
  } catch {
    if (este !== pedido || enviando) return; // já há um envio mais novo
    mudou = true;
    avisoGuardado.textContent = "O blog não respondeu. Este texto ainda não está guardado.";
    espera = setTimeout(reserva, 5000);
  }
}
document.addEventListener("visibilitychange", () => document.hidden && reserva(true));
f.addEventListener("submit", (e) => {
  guarda();
  if (enviando || !f.elements.texto.value.trim()) {
    e.preventDefault();
    if (enviando) return;
    diz.textContent = "Escreva algo antes de salvar.";
    volta();
    return;
  }
  enviando = true;
  clearTimeout(espera);
  pedido?.abort();
  f.querySelector(".salvar").textContent = "Salvando…";
});
addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  enviando = false;
  f.querySelector(".salvar").textContent = "Salvar";
});
document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
  e.preventDefault();
  f.requestSubmit();
});
addEventListener("beforeunload", (e) => {
  if (mudou && !enviando) e.preventDefault();
});
confirma("apagar");
confirma("descartar");
// Apagar ou descartar pede um segundo clique.
function confirma(id) {
  document.getElementById(id)?.addEventListener("submit", (e) => {
    const b = e.submitter;
    if (b?.dataset.certeza) {
      enviando = true;
      clearTimeout(espera);
      pedido?.abort();
      return;
    }
    e.preventDefault();
    const nome = b.textContent;
    b.dataset.certeza = "1";
    b.textContent = id === "apagar" ? "Clique de novo para apagar" : "Clique de novo para descartar";
    setTimeout(() => {
      delete b.dataset.certeza;
      b.textContent = nome;
    }, 4000);
  });
}

if (!folha.firstElementChild) comeca();
mostraDia();
confere();
cresce();
document.fonts.ready.then(cresce);
addEventListener("resize", cresce);
if (!f.elements.id.value) volta();
