// Página Web: o vídeo ou post só é carregado do site de origem depois do clique em "Ver aqui".
const palco = document.getElementById("destaque");
palco.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ver]");
  if (!b) return;
  const q = document.createElement("iframe");
  q.src = b.dataset.ver;
  q.title = b.dataset.titulo;
  q.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  q.allowFullscreen = true;
  q.referrerPolicy = "strict-origin-when-cross-origin";
  // o site embutido não pode trocar a página do blog
  q.sandbox =
    "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-presentation";
  b.replaceWith(q);
  try {
    if (!q.closest(".post") && parent.tocador?.tocando) parent.tocador.alterna(); // não toca dois sons juntos
  } catch {}
});
document.querySelector(".colar")?.addEventListener("submit", (e) => {
  e.target.querySelector("button").textContent = "Guardando…";
  sessionStorage.removeItem("fonte"); // senão o link novo poderia nascer escondido
});

// Filtro por fonte. É uma regra de estilo, então continua valendo quando a lista é atualizada.
const botoes = [...document.querySelectorAll(".fontes [data-fonte]")],
  regra = document.head.appendChild(document.createElement("style"));
function filtra(fonte) {
  if (!botoes.some((b) => b.dataset.fonte === fonte)) fonte = "";
  for (const b of botoes) b.setAttribute("aria-pressed", b.dataset.fonte === fonte);
  const li = `li[data-fonte=${JSON.stringify(fonte)}]`;
  regra.textContent = fonte
    ? `.links li:not(${li.slice(2)}), .acervo section:not(:has(${li})) { display: none }
       .acervo:not(:has(section:not([hidden]) ${li})) .semfonte { display: block }`
    : "";
  fonte ? sessionStorage.setItem("fonte", fonte) : sessionStorage.removeItem("fonte");
}
for (const b of botoes)
  b.addEventListener("click", () => {
    filtra(b.dataset.fonte);
    // o destaque acompanha a fonte escolhida
    if (b.dataset.fonte && !palco.hidden)
      [...document.querySelectorAll(".acervo section:not([hidden]) li")]
        .find((l) => l.dataset.fonte === b.dataset.fonte)
        ?.querySelector("[data-cena]")
        .click();
  });
const guardada = sessionStorage.getItem("fonte") || "",
  aberto = document.getElementById(location.hash.slice(1))?.closest("li");
filtra(aberto && aberto.dataset.fonte !== guardada ? "" : guardada);
