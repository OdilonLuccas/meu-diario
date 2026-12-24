// Modo leitura (só o texto, letra maior e fundo de papel; fica lembrado neste aparelho) e Ouvir (lê o texto em voz alta).
// Ouvir usa a voz do Android no aplicativo do celular e, no navegador, a voz do próprio sistema (sem internet no Linux,
// com as vozes que estiverem instaladas). Sem nenhuma voz em português, o botão Ouvir não aparece.
const raiz = document.documentElement,
  // nas Páginas do diário, os botões ficam na página aberta (o caderno é uma grade: fora dela, empurrava tudo)
  texto = document.querySelector("main .caderno .aberto") || document.querySelector("main article, main .folha");
if (texto) {
  const caixa = document.createElement("div");
  caixa.className = "botoes-leitura";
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
  caixa.append(b);
  texto.prepend(caixa);
  ouvir(caixa);
}

// O que ler: o texto como aparece, sem os botões, a data e as caixas de senha
function oQueLer() {
  const copia = texto.cloneNode(true);
  copia
    .querySelectorAll('button, form, .botoes-leitura, script, style, figure img, a[href*="/painel/"]')
    .forEach((e) => e.remove());
  return copia.innerText
    .replace(/\n{2,}/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}
// Pedaços curtos: o Chrome para sozinho no meio de falas muito longas
function pedacos(linhas) {
  const saida = [];
  for (const l of linhas)
    for (const frase of l.match(/[^.!?…]+[.!?…]*\s*/g) || [l]) {
      const ultimo = saida.at(-1);
      if (ultimo && ultimo.length + frase.length < 220 && !ultimo.endsWith("\n")) saida[saida.length - 1] += frase;
      else saida.push(frase);
    }
  return saida.map((s) => s.trim()).filter(Boolean);
}

function ouvir(caixa) {
  const app = window.MeuDiarioApp && typeof MeuDiarioApp.ouvir === "function";
  const sintese = "speechSynthesis" in window ? speechSynthesis : null;
  if (!app && !sintese) return;
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "botao-ouvir leve";
  botao.textContent = "Ouvir";
  botao.hidden = !app; // no navegador, só depois de achar uma voz em português
  caixa.prepend(botao);
  let falando = false;
  const marca = (f) => {
    falando = f;
    botao.textContent = f ? "Parar" : "Ouvir";
    botao.setAttribute("aria-pressed", String(f));
  };
  window.aoOuvir = () => marca(false); // o aplicativo avisa quando termina
  const voz = () =>
    sintese
      ?.getVoices()
      .filter((v) => /^pt(-|_|$)/i.test(v.lang))
      .sort(
        (a, b) =>
          /BR/i.test(b.lang) - /BR/i.test(a.lang) ||
          /google|natural|online/i.test(b.name) - /google|natural|online/i.test(a.name),
      )[0];
  if (!app && sintese) {
    const ver = () => (botao.hidden = !voz());
    ver();
    sintese.addEventListener?.("voiceschanged", ver);
  }
  botao.addEventListener("click", () => {
    if (falando) {
      if (app) MeuDiarioApp.pararDeOuvir();
      else sintese.cancel();
      return marca(false);
    }
    const partes = pedacos(oQueLer());
    if (!partes.length) return;
    marca(true);
    if (app) return MeuDiarioApp.ouvir(partes.join("\n"));
    sintese.cancel();
    const v = voz();
    partes.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.voice = v;
      u.lang = v?.lang || "pt-BR";
      if (i === partes.length - 1) u.onend = () => marca(false);
      u.onerror = () => marca(false);
      sintese.speak(u);
    });
  });
  addEventListener("pagehide", () => {
    if (app) MeuDiarioApp.pararDeOuvir();
    else sintese?.cancel();
  });
}
