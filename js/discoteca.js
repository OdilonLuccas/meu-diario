// O destaque da Discoteca: botões de ouvir, visor e lista de "onde ouvir". O som fica em tocador.js.
import { relogio, tocador } from "./tocador.js";
const palco = document.getElementById("destaque");

function marca() {
  const f = tocador.faixa,
    { tocando } = tocador;
  let aqui = false;
  for (const b of palco.querySelectorAll("[data-previa]")) {
    const s = f && b.dataset.previa === f.previa;
    b.toggleAttribute("data-tocando", !!s && tocando);
    if (s) aqui = true;
  }
  const p = palco.querySelector(".principal");
  if (p) {
    p.dataset.texto ??= p.textContent;
    p.textContent = aqui && tocando ? "Pausar" : p.dataset.texto;
  }
  palco.classList.toggle("girando", aqui && tocando);
  const v = palco.querySelector(".visor");
  if (v) {
    const estado = !f ? "parado" : tocando ? "tocando" : "pausado";
    v.dataset.estado = estado;
    v.querySelector('[data-v="estado"]').textContent = {
      parado: "Parado",
      tocando: "Tocando agora",
      pausado: "Pausado",
    }[estado];
    v.querySelector('[data-v="nome"]').textContent = f ? [f.nome, f.quem].filter(Boolean).join(", ") : v.dataset.vazio;
  }
  hora();
}
function hora() {
  const h = palco.querySelector('[data-v="hora"]');
  if (h) h.textContent = relogio(tocador.tempo);
}
const fim = new AbortController(); // ao sair da página, para de acompanhar o tocador
tocador.avisos.addEventListener("mudou", marca, { signal: fim.signal });
tocador.avisos.addEventListener("andou", hora, { signal: fim.signal });
addEventListener("pagehide", (e) => {
  if (!e.persisted) fim.abort();
});

// A lista de "onde ouvir" fecha ao escolher, ao clicar fora ou com Esc.
const fechaLista = () => palco.querySelector(".onde details[open]")?.removeAttribute("open");
document.addEventListener("click", (e) => {
  if (!e.target.closest(".onde summary")) fechaLista();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const d = palco.querySelector(".onde details[open]");
    if (d) {
      fechaLista();
      d.querySelector("summary").focus();
    }
  }
});

palco.addEventListener("click", (e) => {
  let b = e.target.closest("[data-previa],[data-primeira]");
  if (!b) return;
  const botoes = [...palco.querySelectorAll("[data-previa]")],
    agora = tocador.faixa?.previa;
  if ("primeira" in b.dataset) b = botoes.find((x) => x.dataset.previa === agora) || botoes[0];
  if (!b) return;
  if (agora === b.dataset.previa) return tocador.alterna();
  tocador.toca(
    botoes.map((x) => ({ ...x.dataset })),
    botoes.indexOf(b),
  );
});

// Ao trocar o item em destaque (vistas.js), o visor acompanha o que está tocando.
palco.addEventListener("cena", marca);
marca();
