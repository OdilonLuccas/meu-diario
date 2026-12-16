// Destaque e player. Os trechos vêm da Apple e só carregam quando alguém clica para ouvir.
const $ = (id) => document.getElementById(id);
const palco = $("destaque"),
  player = $("player"),
  som = new Audio();
let fila = [],
  atual = -1;
const relogio = (s) =>
  s >= 3600
    ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`
    : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const base = new URL("../capas/", import.meta.url);

function marca() {
  const f = fila[atual],
    tocando = !som.paused;
  player.classList.toggle("parado", !tocando);
  $("p-toca").setAttribute("aria-label", tocando ? "Pausar" : "Tocar");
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
    v.querySelector('[data-v="hora"]').textContent = relogio(f ? som.currentTime : 0);
  }
}
async function toca(i) {
  atual = i;
  const f = fila[i];
  player.hidden = false;
  document.body.classList.add("complayer");
  $("p-nome").textContent = f.nome;
  $("p-quem").textContent = f.quem || "";
  $("p-capa").hidden = !f.capa;
  if (f.capa) $("p-capa").src = new URL(f.capa, base);
  $("p-antes").disabled = i === 0;
  $("p-depois").disabled = i === fila.length - 1;
  som.src = f.previa;
  try {
    await som.play();
  } catch (e) {
    if (e.name !== "AbortError") {
      console.warn("Trecho:", e.name, e.message);
      $("p-quem").textContent =
        e.name === "NotAllowedError"
          ? "Aperte o play para ouvir."
          : "Esse trecho não tocou. Confira a internet e tente de novo.";
      marca();
    }
  }
}
// Arrastar a barra muda a posição; episódios longos continuam de onde pararam.
let arrastando = false,
  guardado = 0;
$("p-barra").addEventListener("input", () => {
  arrastando = true;
});
$("p-barra").addEventListener("change", () => {
  if (som.duration) som.currentTime = ($("p-barra").value / 1000) * som.duration;
  arrastando = false;
});
const chave = () => "ponto:" + fila[atual]?.previa;
som.addEventListener("loadedmetadata", () => {
  try {
    const p = +localStorage.getItem(chave());
    if (som.duration > 120 && p > 5 && p < som.duration - 15) som.currentTime = p;
  } catch {}
});
som.addEventListener("timeupdate", () => {
  if (atual < 0 || !(som.duration > 120) || Math.abs(som.currentTime - guardado) < 5) return;
  guardado = som.currentTime;
  try {
    localStorage.setItem(chave(), Math.floor(guardado));
  } catch {}
});
const alterna = () => (som.paused ? som.play().catch(() => {}) : som.pause());
for (const e of ["play", "pause"]) som.addEventListener(e, marca);
som.addEventListener("ended", () => {
  if (atual < fila.length - 1) toca(atual + 1);
});
som.addEventListener("timeupdate", () => {
  const d = som.duration || 30;
  if (!arrastando) $("p-barra").value = (som.currentTime / d) * 1000;
  $("p-tempo").textContent = relogio(som.currentTime);
  $("p-total").textContent = relogio(d);
  const h = palco.querySelector('[data-v="hora"]');
  if (h && atual >= 0) h.textContent = relogio(som.currentTime);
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
  const botoes = [...palco.querySelectorAll("[data-previa]")];
  if ("primeira" in b.dataset) b = botoes.find((x) => x.dataset.previa === fila[atual]?.previa) || botoes[0];
  if (!b) return;
  if (fila[atual]?.previa === b.dataset.previa) return alterna();
  fila = botoes.map((x) => ({ ...x.dataset }));
  toca(botoes.indexOf(b));
});
$("p-toca").addEventListener("click", alterna);
$("p-antes").addEventListener("click", () => toca(atual - 1));
$("p-depois").addEventListener("click", () => toca(atual + 1));
$("p-fecha").addEventListener("click", () => {
  som.pause();
  atual = -1;
  fila = [];
  player.hidden = true;
  document.body.classList.remove("complayer");
  marca();
});

// Ao trocar o item em destaque (vistas.js), o visor acompanha o que está tocando.
palco.addEventListener("cena", marca);
