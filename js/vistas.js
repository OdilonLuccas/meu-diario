import { marcaHumor } from "./humores.js";
// Submenus e destaque. "#podcasts" mostra só aquela seção; "#c<id>" põe um item no destaque.
const palco = document.getElementById("destaque"),
  topo = palco || document.querySelector(".capa");
let secoes = [...document.querySelectorAll("[data-vista]")];
const subs = [...document.querySelectorAll(".sub [data-vai]")];
let inicio = palco && [...palco.childNodes].map((n) => n.cloneNode(true));
const cena = (h) => {
  const t = h.startsWith("c") && document.getElementById(h);
  return t && t.content ? t : null;
};
let vista = "";

// No blog público, um submenu sem seção não aparece.
for (const a of subs) if (a.dataset.vai && secoes.length && !secoes.some((s) => s.id === a.dataset.vai)) a.remove();

function rota() {
  if (!secoes.length) return;
  // a prévia da estante (Personalizar) diz a aba pelo endereço, sem # (com #, o navegador rolaria a página de fora)
  const h = location.hash.slice(1) || document.documentElement.dataset.aba || "",
    t = cena(h);
  if (!t) vista = secoes.some((s) => s.id === h) ? h : "";
  for (const s of secoes) s.hidden = vista ? s.id !== vista : s.dataset.vista === "so";
  document.body.classList.toggle("filtrada", !!vista);
  if (topo) topo.hidden = !!vista && !t;
  if (palco && (t || !vista)) {
    palco.replaceChildren(...(t ? [t.content.cloneNode(true)] : inicio.map((n) => n.cloneNode(true))));
    devolve();
    palco.dispatchEvent(new Event("cena"));
  }
  for (const a of subs)
    a.dataset.vai === vista ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
  const ativo = subs.find((a) => a.dataset.vai === vista),
    faixa = ativo?.parentElement;
  if (faixa) faixa.scrollLeft = ativo.offsetLeft - faixa.offsetLeft - 40;
}
function vai(h, suave) {
  if (location.hash.slice(1) !== h) history.pushState(null, "", h ? "#" + h : location.pathname);
  rota();
  scrollTo({
    top: 0,
    behavior: suave && !matchMedia("(prefers-reduced-motion:reduce)").matches ? "smooth" : "instant",
  });
}
// Ao abrir um item da estante, ele sai da prateleira e voa até o destaque no alto (onde o navegador sabe fazer isso)
function voar(b) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion:reduce)").matches) return false;
  b.style.viewTransitionName = "item-aberto";
  const t = document.startViewTransition(() => {
    b.style.viewTransitionName = "";
    vai(b.dataset.cena, false);
    const alvo = palco.querySelector(".arte");
    if (alvo) alvo.style.viewTransitionName = "item-aberto";
  });
  t.finished.finally(() => palco.querySelector(".arte")?.style.removeProperty("view-transition-name"));
  return true;
}
document.addEventListener("click", (e) => {
  for (const d of document.querySelectorAll(".somar[open]")) if (!d.contains(e.target)) d.open = false;
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  const a = e.target.closest("a[data-vai]"),
    b = e.target.closest("[data-cena]");
  if (a && secoes.length && new URL(a.href).pathname === location.pathname) {
    e.preventDefault();
    vai(a.dataset.vai);
    const i = a.closest(".item"); // a lista some depois da escolha
    if (i) {
      i.classList.add("fechado");
      a.blur();
      i.addEventListener("mouseleave", () => i.classList.remove("fechado"), { once: true });
    }
  } else if (b && b.closest(".prateleiras, .mural") && voar(b)) {
    palco.focus({ preventScroll: true });
  } else if (b) {
    vai(b.dataset.cena, true);
    palco.focus({ preventScroll: true });
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const d = document.querySelector(".somar[open]");
  if (d) {
    d.open = false;
    d.querySelector("summary").focus();
  }
  if (document.activeElement?.closest(".item .caixinha"))
    document.activeElement.closest(".item").querySelector("a").focus();
});
palco?.addEventListener("click", (e) => {
  const x = e.target.closest("[data-apagar]");
  if (x && !x.dataset.certeza) {
    e.preventDefault();
    x.dataset.certeza = "1";
    x.textContent = "Clique de novo para apagar";
    setTimeout(() => {
      delete x.dataset.certeza;
      x.textContent = "Apagar";
    }, 4000);
  }
});
// Comentário ainda não guardado: fica na memória ao trocar de item, e o navegador avisa antes de sair.
const rascunhos = new Map();
const formFala = () => palco?.querySelector(".sentir form:not(.historico form)");
function devolve() {
  const f = formFala(),
    r = f && rascunhos.get(f.elements.id.value);
  if (!r) return;
  f.elements.texto.value = r.texto;
  for (const h of r.humor) marcaHumor(f.querySelector("[data-humores]"), h);
}
palco?.addEventListener("input", (e) => {
  const f = formFala();
  if (!f || !f.contains(e.target)) return;
  const r = {
    texto: f.elements.texto.value,
    humor: [...f.querySelectorAll("[name=humor]:checked")].map((c) => c.value),
  };
  r.texto.trim() || r.humor.length ? rascunhos.set(f.elements.id.value, r) : rascunhos.delete(f.elements.id.value);
});
addEventListener("beforeunload", (e) => {
  if ([...rascunhos.values()].some((r) => r.texto.trim())) e.preventDefault();
});

// O campo "Como foi hoje?": avisa antes de perder o que foi escrito e não envia duas vezes.
const rapido = document.getElementById("rapido");
let guardando = false;
rapido?.addEventListener("submit", (e) => {
  if (guardando) return e.preventDefault();
  guardando = true;
  rapido.querySelector("button").textContent = "Guardando…";
});
addEventListener("pageshow", (e) => {
  if (!e.persisted || !rapido) return;
  guardando = false;
  rapido.querySelector("button").textContent = "Guardar";
});
addEventListener("beforeunload", (e) => {
  if (!guardando && rapido?.elements.texto.value.trim()) e.preventDefault();
});

// Aviso que aparece e some sozinho, sem empurrar a página.
const aviso = document.getElementById("salvo");
let some;
function avisa(texto, erro) {
  if (!aviso) return;
  aviso.textContent = texto;
  aviso.classList.toggle("erro", !!erro);
  aviso.hidden = false;
  clearTimeout(some);
  some = setTimeout(
    () => {
      aviso.hidden = true;
    },
    erro ? 8000 : 2500,
  );
}
if (aviso && !aviso.hidden) avisa("Salvo.");

// Os botões do destaque salvam sem recarregar: a música continua e a aba não muda.
let fila = Promise.resolve();
palco?.addEventListener("submit", (e) => {
  const f = e.target,
    botao = e.submitter,
    dados = new URLSearchParams(new FormData(f, botao)),
    acao = new URL(f.action).pathname,
    id = dados.get("id");
  e.preventDefault();
  if (f.dataset.enviando) return;
  if (botao?.hasAttribute("aria-pressed")) {
    // mostra a escolha na hora
    const liga = botao.getAttribute("aria-pressed") !== "true" || botao.name === "situacao";
    for (const b of f.querySelectorAll("[aria-pressed]")) {
      b.setAttribute("aria-pressed", String(b === botao && liga));
      if (b.name === "nota") b.textContent = liga && +b.value <= +botao.value ? "★" : "☆";
    }
  } else {
    f.dataset.enviando = "1";
    if (botao) botao.textContent = "Salvando…";
  }
  fila = fila.then(async () => {
    try {
      const r = await fetch(acao, { method: "POST", body: dados }),
        doc = new DOMParser().parseFromString(await r.text(), "text/html");
      if (!r.ok)
        throw Object.assign(new Error(doc.querySelector("main p")?.textContent || "Não consegui salvar."), {
          meu: true,
        });
      if (acao.endsWith("/sentir") && rascunhos.get(id)?.texto === dados.get("texto").replace(/\r\n/g, "\n"))
        rascunhos.delete(id);
      troca(doc, id);
      avisa("Salvo.");
    } catch (x) {
      rota();
      avisa(x.meu ? x.message : "Não consegui salvar. Confira se o blog está ligado e tente de novo.", true);
    }
  });
});
function troca(doc, id) {
  const y = scrollY,
    abertos = [...palco.querySelectorAll("details")].map((d) => d.open),
    foco = document.activeElement,
    chave = palco.contains(foco) && foco.name ? `[name="${foco.name}"][value="${CSS.escape(foco.value)}"]` : "";
  const antes = palco.querySelector("[name=id]")?.value;
  document.querySelector(".acervo").replaceChildren(...doc.querySelector(".acervo").childNodes);
  secoes = [...document.querySelectorAll("[data-vista]")];
  inicio = [...doc.getElementById("destaque").childNodes];
  if (!location.hash && antes === id && cena("c" + id)) history.replaceState(null, "", "#c" + id); // continua no mesmo item
  rota();
  if (palco.querySelector("[name=id]")?.value === antes) {
    [...palco.querySelectorAll("details")].forEach((d, i) => {
      if (abertos[i] !== undefined && !d.closest(".onde")) d.open = abertos[i];
    });
    if (chave) palco.querySelector(chave)?.focus({ preventScroll: true });
  }
  scrollTo({ top: y, behavior: "instant" });
}

addEventListener("popstate", rota);
// a estante arrumada arrastando (js/arrastar.js) traz a página nova
document.addEventListener("acervo-novo", (e) => troca(e.detail.doc, e.detail.id));
rota();
// Ao abrir direto numa seção, o navegador rolaria até ela; aqui ela já está no topo.
if (location.hash && secoes.length) {
  scrollTo(0, 0);
  addEventListener("load", () => requestAnimationFrame(() => scrollTo(0, 0)), { once: true });
}

// vindo do widget do celular ("Uma frase"): o campo da frase do dia já pronto para escrever
if (new URLSearchParams(location.search).has("frase")) {
  const hoje = document.getElementById("hoje");
  if (hoje) {
    hoje.scrollIntoView({ block: "center" });
    hoje.focus();
  }
  history.replaceState(null, "", location.pathname + location.hash);
}
