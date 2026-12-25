// Mantém tudo dentro da tela, com qualquer tamanho de tela ou de letra (sem mudar os tamanhos):
// - as caixinhas que abrem (Ajustes, Adicionar, submenus) não saem pela borda e rolam se forem mais altas que a tela;
// - o espaço deixado para o menu de baixo do celular acompanha a altura real dele (nomes em duas linhas com letra grande).
const MARGEM = 8;
const menuDeBaixo = () => {
  const nav = document.querySelector(".barra nav");
  return nav && getComputedStyle(nav).position === "fixed" && nav.offsetHeight ? nav : null;
};
function caber(c) {
  c.style.translate = c.style.maxHeight = c.style.overflowY = c.style.width = "";
  c.classList.remove("apertada");
  let r = c.getBoundingClientRect();
  if (!r.width) return;
  if (r.width > innerWidth - 2 * MARGEM) {
    c.style.width = innerWidth - 2 * MARGEM + "px";
    c.classList.add("apertada"); // os nomes quebram a linha em vez de sair da tela
    r = c.getBoundingClientRect();
  }
  let dx = 0;
  if (r.right > innerWidth - MARGEM) dx = innerWidth - MARGEM - r.right;
  if (r.left + dx < MARGEM) dx = MARGEM - r.left;
  if (dx) c.style.translate = `${Math.round(dx)}px 0`;
  const nav = menuDeBaixo(),
    fundo = nav ? nav.getBoundingClientRect().top : innerHeight,
    livre = fundo - r.top - MARGEM;
  if (r.height > livre && livre > 120) {
    c.style.maxHeight = livre + "px";
    c.style.overflowY = "auto";
  }
}
const caixinhas = (el) => el.querySelectorAll(":scope > .caixinha, :scope > div > .caixinha");
document.addEventListener(
  "toggle",
  (e) => {
    if (e.target.tagName === "DETAILS" && e.target.open) caixinhas(e.target).forEach(caber);
  },
  true,
);
// os submenus do menu de cima, que abrem ao passar o mouse ou com o teclado
for (const tipo of ["pointerenter", "focusin"])
  document.addEventListener(
    tipo,
    (e) => {
      const item = e.target.closest?.(".item");
      if (item) requestAnimationFrame(() => caixinhas(item).forEach(caber));
    },
    true,
  );
addEventListener("resize", () =>
  document.querySelectorAll("details[open]").forEach((d) => caixinhas(d).forEach(caber)),
);

// o espaço do menu de baixo
const nav = document.querySelector(".barra nav");
if (nav && "ResizeObserver" in window)
  new ResizeObserver(() => {
    const m = menuDeBaixo();
    if (m) document.documentElement.style.setProperty("--baixo", m.offsetHeight + "px");
    else document.documentElement.style.removeProperty("--baixo");
  }).observe(nav);

// A fileira de abas de cada parte: quando não cabe, o "Organizar lista" fica só com o ícone (o nome aparece ao passar
// o mouse), as pontas esmaecem para mostrar que há mais abas, e a roda do mouse rola a fileira para o lado.
const sub = document.querySelector(".sub"),
  abas = sub?.querySelector("nav");
if (abas) {
  const pontas = () => {
    abas.classList.toggle("mais-esq", abas.scrollLeft > 2);
    abas.classList.toggle("mais-dir", abas.scrollLeft + abas.clientWidth < abas.scrollWidth - 2);
  };
  const medir = () => {
    sub.classList.remove("apertado");
    if (abas.scrollWidth > abas.clientWidth + 1) sub.classList.add("apertado");
    pontas();
  };
  abas.addEventListener("scroll", pontas, { passive: true });
  abas.addEventListener(
    "wheel",
    (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || abas.scrollWidth <= abas.clientWidth) return;
      abas.scrollLeft += e.deltaY;
      e.preventDefault();
    },
    { passive: false },
  );
  if ("ResizeObserver" in window) new ResizeObserver(medir).observe(sub);
  else addEventListener("resize", medir);
  new MutationObserver(medir).observe(abas, { childList: true });
  document.fonts?.ready.then(medir);
  medir();
}

// Atalhos: Ctrl+K vai para a busca do alto; Ctrl+, abre os Ajustes já com a busca pronta para escrever
if (document.querySelector(".ferramentaria"))
  document.addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || ![",", "k", "K"].includes(e.key)) return;
    e.preventDefault();
    const busca = document.querySelector(".busca-topo input");
    if (e.key !== "," && busca && busca.offsetParent) return (busca.focus(), busca.select());
    const campo = document.getElementById("procurar-ajuste");
    if (campo) return (campo.focus(), campo.select());
    location.href = "/painel/ajustes?procurar=1";
  });

// O menu de cima: a altura de cada linha (a de cima some ao rolar, a das partes fica presa) e as pontas esmaecidas
// quando as partes não cabem na largura (a roda do mouse rola a fileira para o lado)
const barra = document.querySelector(".barra.nova");
if (barra) {
  const topo = barra.querySelector(".linha-topo"),
    partes = barra.querySelector(".linha-partes"),
    fila = partes?.querySelector("nav"),
    raiz = document.documentElement.style;
  const alturas = () => {
    raiz.setProperty("--h-topo", topo.offsetHeight + "px");
    raiz.setProperty("--h-partes", (partes?.offsetHeight || 0) + "px");
  };
  const pontas = () => {
    if (!fila) return;
    fila.classList.toggle("mais-esq", fila.scrollLeft > 2);
    fila.classList.toggle("mais-dir", fila.scrollLeft + fila.clientWidth < fila.scrollWidth - 2);
  };
  if ("ResizeObserver" in window)
    new ResizeObserver(() => {
      alturas();
      pontas();
    }).observe(barra);
  alturas();
  if (fila) {
    fila.addEventListener("scroll", pontas, { passive: true });
    fila.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || fila.scrollWidth <= fila.clientWidth) return;
        fila.scrollLeft += e.deltaY;
        e.preventDefault();
      },
      { passive: false },
    );
    // a parte aberta sempre à vista
    fila.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
    pontas();
  }
}
