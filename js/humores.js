// "Mais opções" nos sentimentos: mostra o resto da lista e deixa escrever um que não está nela.
const simples = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Marca um sentimento e, se ele não existir na lista, cria.
export function marcaHumor(caixa, nome) {
  const t = nome.replace(/[\s,]+/g, " ").trim();
  if (!t) return;
  let c = [...caixa.querySelectorAll("[name=humor]")].find((x) => simples(x.value) === simples(t));
  if (!c) {
    const l = document.createElement("label");
    c = Object.assign(document.createElement("input"), { type: "checkbox", name: "humor" });
    c.value = t[0].toUpperCase() + t.slice(1);
    l.append(c, c.value);
    caixa.querySelector("[data-mais]").before(l);
  }
  c.checked = true;
}
function junta(campo) {
  if (!campo.value.trim()) return;
  marcaHumor(campo.closest("[data-humores]"), campo.value);
  campo.value = "";
  campo.dispatchEvent(new Event("input", { bubbles: true }));
}
document.addEventListener("click", (e) => {
  const mais = e.target.closest("[data-mais]"),
    junto = e.target.closest("[data-juntar]");
  if (mais) {
    const aberto = mais.closest("[data-humores]").classList.toggle("aberto");
    mais.textContent = aberto ? "Menos opções" : "Mais opções";
    mais.setAttribute("aria-expanded", String(aberto));
  } else if (junto) {
    const campo = junto.previousElementSibling;
    junta(campo);
    campo.focus();
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || !e.target.matches?.("[data-novo]")) return;
  e.preventDefault(); // não envia o formulário
  junta(e.target);
});
// Escreveu e foi direto salvar: conta do mesmo jeito.
document.addEventListener("submit", (e) => e.target.querySelectorAll("[data-novo]").forEach(junta), true);
