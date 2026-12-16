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
});
