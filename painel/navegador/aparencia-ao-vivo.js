// Roda no navegador, na tela Aparência: mostra as cores e letras antes de salvar.
import { estilo } from "/painel/aparencia.js";
const f = document.getElementById("aparencia"),
  alvo = document.getElementById("cores");
f.cor.addEventListener("input", () => {
  f.usarCor.checked = true;
});
let modoAntes = null; // paleta clara liga o modo claro; voltar a uma viva devolve o modo anterior
for (const r of f.tema)
  r.addEventListener("input", () => {
    f.usarCor.checked = false;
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
};
f.addEventListener("input", mostra);
mostra();
