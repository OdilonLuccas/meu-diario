// Estudos: o relógio de blocos curtos. Continua contando se a página for recarregada (guarda no aparelho).
// O destaque do topo é refeito pelo js/vistas.js (evento "cena"): aí os botões são novos e o relógio liga de novo.
let tique = null;
function ligar() {
  const caixa = document.getElementById("relogio"),
    form = document.getElementById("sessao");
  if (!caixa || !form) return;
  clearInterval(tique);
  const CHAVE = "estudos-relogio",
    $ = (id) => document.getElementById(id),
    tempo = $("tempo"),
    comecar = $("comecar"),
    parar = $("parar"),
    terminei = $("terminei"),
    blocos = [...caixa.querySelectorAll("[data-bloco]")];
  // {bloco: minutos, fim: hora do fim (ms) se contando, resta: ms se pausado, materia}
  let e = JSON.parse(localStorage.getItem(CHAVE) || "null") || { bloco: 25 };
  const guarda = () => localStorage.setItem(CHAVE, JSON.stringify(e));
  const resta = () => (e.fim ? Math.max(0, e.fim - Date.now()) : (e.resta ?? e.bloco * 60000));
  const mmss = (ms) => {
    const s = Math.ceil(ms / 1000);
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  const feitos = () => Math.max(1, Math.round((e.bloco * 60000 - resta()) / 60000));
  function anotar(min) {
    form.minutos.value = (+form.minutos.value || 0) + min;
    form.minutos.focus();
  }
  function aviso() {
    try {
      const a = new AudioContext(),
        o = a.createOscillator(),
        g = a.createGain();
      o.connect(g).connect(a.destination);
      o.frequency.value = 660;
      g.gain.setValueAtTime(0.2, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 1.2);
      o.start();
      o.stop(a.currentTime + 1.2);
    } catch {}
    navigator.vibrate?.([300, 150, 300]);
  }
  function mostra() {
    const contando = !!e.fim,
      emCurso = contando || e.resta != null;
    tempo.textContent = mmss(resta());
    comecar.textContent = e.resta != null ? "Continuar" : "Começar";
    comecar.hidden = contando;
    parar.hidden = !contando;
    terminei.hidden = !emCurso;
    for (const b of blocos) {
      b.setAttribute("aria-pressed", String(+b.dataset.bloco === e.bloco));
      b.disabled = emCurso;
    }
    document.title = contando ? `${mmss(resta())} · Estudando` : document.title.replace(/^.*· Estudando$/, "Estudos");
    if (contando && !resta()) {
      // o bloco acabou: anota os minutos e avisa
      anotar(e.bloco);
      e = { bloco: e.bloco, materia: e.materia };
      guarda();
      aviso();
      tempo.textContent = "Pronto!";
      clearInterval(tique);
      tique = null;
      mostra();
    }
  }
  function roda() {
    clearInterval(tique);
    tique = e.fim ? setInterval(mostra, 500) : null;
    mostra();
  }
  if (e.materia && form.elements.id.querySelector(`option[value="${CSS.escape(e.materia)}"]`))
    form.elements.id.value = e.materia;
  for (const b of blocos)
    b.addEventListener("click", () => {
      e = { bloco: +b.dataset.bloco };
      guarda();
      mostra();
    });
  comecar.addEventListener("click", () => {
    e.fim = Date.now() + resta();
    delete e.resta;
    e.materia = form.elements.id.value;
    guarda();
    roda();
  });
  parar.addEventListener("click", () => {
    e.resta = resta();
    delete e.fim;
    guarda();
    roda();
  });
  terminei.addEventListener("click", () => {
    anotar(feitos());
    e = { bloco: e.bloco };
    guarda();
    roda();
  });
  form.addEventListener("submit", () => localStorage.removeItem(CHAVE));
  roda();
}
ligar();
document.getElementById("destaque")?.addEventListener("cena", ligar);
