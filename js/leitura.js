// Modo leitura: só o texto, letra maior e fundo de papel. Fica lembrado neste aparelho.
const raiz = document.documentElement,
  // nas Páginas do diário, o botão fica na página aberta (o caderno é uma grade: fora dela, empurrava tudo)
  texto = document.querySelector("main .caderno .aberto") || document.querySelector("main article, main .folha");
if (texto) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "botao-leitura leve";
  const marca = () => {
    const ligado = raiz.classList.contains("leitura");
    b.textContent = ligado ? "Sair do modo leitura" : "Modo leitura";
    b.setAttribute("aria-pressed", String(ligado));
  };
  if (localStorage.getItem("modo-leitura") === "1") raiz.classList.add("leitura");
  b.addEventListener("click", () => {
    raiz.classList.toggle("leitura");
    localStorage.setItem("modo-leitura", raiz.classList.contains("leitura") ? "1" : "0");
    marca();
  });
  marca();
  texto.prepend(b);
}
