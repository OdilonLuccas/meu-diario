// Procurar dentro de uma parte (Biblioteca, Locadora, Discoteca, Metas, Web): esconde o que não combina.
const acervo = document.querySelector(".acervo[data-tipo]");
if (acervo && acervo.querySelector("li")) {
  const nome = document.querySelector("h1.sr")?.textContent.trim() || "esta parte";
  const caixa = document.createElement("div");
  caixa.className = "achar";
  caixa.innerHTML = `<input type="search" aria-label="Procurar em ${nome}" placeholder="Procurar em ${nome}: nome, autor, artista…"><p class="nada" role="status" hidden>Nada encontrado com essa palavra.</p>`;
  acervo.prepend(caixa);
  const campo = caixa.querySelector("input"),
    aviso = caixa.querySelector("p");
  // sem acento e sem maiúscula, para "acucar" achar "Açúcar"
  const simples = (t) =>
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const textoDe = (li) =>
    simples(
      [li.textContent, ...[...li.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label"))].join(" "),
    );
  campo.addEventListener("input", () => {
    const palavras = simples(campo.value).split(/\s+/).filter(Boolean);
    document.body.classList.toggle("achando", palavras.length > 0);
    let algum = false;
    for (const s of acervo.querySelectorAll("section")) {
      let tem = false;
      for (const li of s.querySelectorAll(":scope li")) {
        const t = textoDe(li),
          ok = palavras.every((p) => t.includes(p));
        li.classList.toggle("nao-achado", !ok);
        if (ok && !s.hidden && !s.closest("[hidden]")) tem = true;
      }
      s.classList.toggle("sem-achado", palavras.length > 0 && !tem && !s.querySelector("section"));
      if (tem) algum = true;
    }
    aviso.hidden = !palavras.length || algum;
  });
}
