// Nas páginas do diário: um texto trancado pede a senha extra e se abre aqui mesmo, sem sair do navegador.
import { destrancar, limpo } from "./cofre.js";
for (const caixa of document.querySelectorAll(".trancado[data-cifra]")) {
  const f = document.createElement("form");
  f.className = "abrir-trancado";
  f.innerHTML =
    '<p>🔒 Este texto está trancado.</p><label>Senha extra<input type="password" autocomplete="off" required></label><button>Abrir</button><span role="status"></span>';
  if (caixa.dataset.dica) {
    const d = document.createElement("p");
    d.className = "dica-senha";
    d.textContent = "Dica: " + caixa.dataset.dica;
    f.querySelector("p").after(d);
  }
  caixa.replaceChildren(f);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const diz = f.querySelector("span");
    diz.textContent = "Abrindo…";
    const r = await destrancar(caixa.dataset.cifra, f.querySelector("input").value);
    if (!r) return void (diz.textContent = "Senha errada.");
    caixa.innerHTML = limpo(r.html);
    caixa.classList.add("aberto");
  });
}
