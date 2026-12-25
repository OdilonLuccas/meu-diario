// Roda no navegador, na tela Aparência: mostra as cores e letras antes de salvar.
import { estilo } from "/painel/aparencia.js";
const f = document.getElementById("aparencia"),
  alvo = document.getElementById("cores");
// na tela curta de boas-vindas não há a cor própria: só as paletas
const usarCor = (v) => f.usarCor && (f.usarCor.checked = v);
f.cor?.addEventListener("input", () => usarCor(true));
let modoAntes = null; // paleta clara liga o modo claro; voltar a uma viva devolve o modo anterior
for (const r of f.tema)
  r.addEventListener("input", () => {
    usarCor(false);
    const quer = "claro" in r.dataset ? "claro" : "escuro" in r.dataset ? "escuro" : "";
    if (quer) {
      modoAntes ??= f.modo.value;
      f.modo.value = quer;
    } else if (modoAntes) {
      f.modo.value = modoAntes;
      modoAntes = null;
    }
  });
const mostra = () => {
  const d = Object.fromEntries(new FormData(f));
  alvo.textContent = estilo(d);
  // "Claro de dia, escuro à noite": a prévia segue a hora de agora
  const h = new Date().getHours(),
    dia = +d.diaComeca,
    noite = +d.noiteComeca;
  document.documentElement.classList.toggle(
    "noite",
    d.modo === "horario" && (dia < noite ? h < dia || h >= noite : h < dia && h >= noite),
  );
  for (const e of f.querySelectorAll("[data-so-modo]")) e.hidden = d.modo !== e.dataset.soModo;
  for (const e of f.querySelectorAll("[data-so-topo]")) e.hidden = d.topo !== e.dataset.soTopo;
};
for (const k of ["cor2", "cor3"]) f[k]?.addEventListener("input", () => usarCor(true));
// a foto do topo: diminuída aqui mesmo (até 1600 px), antes de ir para o diário
f.querySelector("#arquivo-topo")?.addEventListener("change", async (e) => {
  const arq = e.target.files[0];
  if (!arq) return;
  const img = await createImageBitmap(arq).catch(() => null);
  if (!img) return;
  const escala = Math.min(1, 1600 / Math.max(img.width, img.height)),
    c = document.createElement("canvas");
  c.width = Math.round(img.width * escala);
  c.height = Math.round(img.height * escala);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  f.fotoTopoNova.value = c.toDataURL("image/jpeg", 0.82);
  let p = f.querySelector(".previa-topo");
  if (!p) {
    p = document.createElement("img");
    p.className = "previa-topo";
    p.alt = "A nova foto do topo";
    e.target.before(p);
  }
  p.src = f.fotoTopoNova.value;
  f.dispatchEvent(new Event("input"));
});
// a imagem do menu: recortada quadrada (o meio) e diminuída para 256 px aqui mesmo
f.querySelector("#arquivo-menu")?.addEventListener("change", async (e) => {
  const arq = e.target.files[0];
  if (!arq) return;
  const img = await createImageBitmap(arq).catch(() => null);
  if (!img) return;
  const lado = Math.min(img.width, img.height),
    c = document.createElement("canvas");
  c.width = c.height = Math.min(256, lado);
  c.getContext("2d").drawImage(
    img,
    (img.width - lado) / 2,
    (img.height - lado) / 2,
    lado,
    lado,
    0,
    0,
    c.width,
    c.height,
  );
  f.imagemMenuNova.value = c.toDataURL("image/jpeg", 0.88);
  const p = f.querySelector(".selo-previa");
  p.replaceChildren(Object.assign(document.createElement("img"), { src: f.imagemMenuNova.value, alt: "" }));
  if (f.tirarImagemMenu) f.tirarImagemMenu.checked = false;
  f.dispatchEvent(new Event("input"));
});
f.addEventListener("input", mostra);
mostra();
