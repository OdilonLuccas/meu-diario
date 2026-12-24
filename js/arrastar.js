// Arrumar a estante arrastando: segure um item e solte em outra prateleira para mudar de lista ("Quero ler" →
// "Lendo agora"...). Com o mouse, é só arrastar; no toque, segure um instante e arraste. Salva sozinho.
const estantes = [...document.querySelectorAll(".acervo .prateleiras[data-tipo]")];
const PAINEL = new URL(
  document.querySelector('.ferramentaria a[href*="/painel/"]')?.href || "/painel/",
  location.href,
).pathname.replace(/\/painel\/.*/, "/painel");
let arrasto = null, // { botao, li, fantasma, dx, dy, alvo, tipo, de }
  espera = null, // o toque segurando, antes de começar a arrastar
  engolir = false; // o clique que vem depois de soltar não abre o item

const itemDe = (el) => {
  const b = el?.closest?.(".prateleiras [data-cena]");
  return b && b.closest(".fileira > li:not(.livre):not(.enfeite)") ? b : null;
};

function comeca(b, x, y) {
  const r = b.getBoundingClientRect(),
    fantasma = b.cloneNode(true);
  fantasma.classList.add("fantasma-estante");
  Object.assign(fantasma.style, {
    width: r.width + "px",
    height: r.height + "px",
    left: r.left + "px",
    top: r.top + "px",
  });
  b.closest(".prateleiras").append(fantasma);
  b.closest("li").classList.add("arrastando");
  document.documentElement.classList.add("arrastando-estante");
  arrasto = {
    botao: b,
    fantasma,
    dx: x - r.left,
    dy: y - r.top,
    alvo: null,
    tipo: b.closest(".prateleiras").dataset.tipo,
    de: b.closest(".nicho")?.dataset.situacao || "",
  };
  navigator.vibrate?.(15);
}

function move(x, y) {
  const a = arrasto;
  a.fantasma.style.translate = `${x - a.dx - parseFloat(a.fantasma.style.left)}px ${y - a.dy - parseFloat(a.fantasma.style.top)}px`;
  const alvo = document.elementFromPoint(x, y)?.closest(".nicho[data-situacao]");
  if (alvo === a.alvo) return;
  a.alvo?.classList.remove("alvo-estante");
  a.alvo = alvo && alvo.closest(".prateleiras") === a.botao.closest(".prateleiras") ? alvo : null;
  a.alvo?.classList.toggle("alvo-estante", a.alvo.dataset.situacao !== a.de);
}

async function solta() {
  const a = arrasto;
  arrasto = null;
  a.fantasma.remove();
  a.botao.closest("li")?.classList.remove("arrastando");
  a.alvo?.classList.remove("alvo-estante");
  document.documentElement.classList.remove("arrastando-estante");
  engolir = true;
  setTimeout(() => (engolir = false), 50);
  const para = a.alvo?.dataset.situacao;
  if (!para || para === a.de) return;
  const id = a.botao.dataset.cena.slice(1),
    li = a.botao.closest("li");
  li.classList.add("mudando");
  a.alvo.querySelector(".fileira").prepend(li); // já mostra no lugar novo
  try {
    const r = await fetch(`${PAINEL}/${a.tipo}/situacao`, {
      method: "POST",
      body: new URLSearchParams({ id, situacao: para }),
    });
    if (!r.ok) throw new Error();
    const doc = new DOMParser().parseFromString(await r.text(), "text/html");
    document.dispatchEvent(new CustomEvent("acervo-novo", { detail: { doc, id } }));
  } catch {
    alert("Não consegui mudar de lista. Confira se o diário está ligado e tente de novo.");
    location.reload();
  }
}

if (estantes.length) {
  document.addEventListener("pointerdown", (e) => {
    const b = itemDe(e.target);
    if (!b || e.button) return;
    const x0 = e.clientX,
      y0 = e.clientY;
    if (e.pointerType === "mouse") {
      espera = { b, x0, y0, mouse: true };
    } else {
      espera = { b, x0, y0, t: setTimeout(() => espera && (comeca(b, x0, y0), (espera = null)), 380) };
    }
  });
  document.addEventListener("pointermove", (e) => {
    if (arrasto) return move(e.clientX, e.clientY);
    if (!espera) return;
    const longe = Math.hypot(e.clientX - espera.x0, e.clientY - espera.y0) > 8;
    if (!longe) return;
    if (espera.mouse) {
      comeca(espera.b, espera.x0, espera.y0);
      move(e.clientX, e.clientY);
    } else clearTimeout(espera.t); // mexeu antes da hora: é rolagem
    espera = null;
  });
  const fim = () => {
    if (espera?.t) clearTimeout(espera.t);
    espera = null;
    if (arrasto) solta();
  };
  document.addEventListener("pointerup", fim);
  document.addEventListener("pointercancel", fim);
  // no toque, enquanto arrasta, a página não rola
  document.addEventListener("touchmove", (e) => arrasto && e.cancelable && e.preventDefault(), { passive: false });
  document.addEventListener("dragstart", (e) => itemDe(e.target) && e.preventDefault());
  document.addEventListener("contextmenu", (e) => (arrasto || espera) && itemDe(e.target) && e.preventDefault());
  document.addEventListener(
    "click",
    (e) => engolir && itemDe(e.target) && (e.preventDefault(), e.stopImmediatePropagation()),
    true,
  );
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && arrasto) ((arrasto.alvo = null), solta());
  });
  // a dica, uma vez por estante
  for (const p of estantes) {
    if (!p.querySelector(".nicho[data-situacao]")) continue;
    const d = document.createElement("p");
    d.className = "dica-arrastar";
    d.textContent = matchMedia("(pointer: coarse)").matches
      ? "Dica: segure um item e arraste para outra prateleira para mudar de lista."
      : "Dica: arraste um item para outra prateleira para mudar de lista.";
    p.before(d);
  }
}
