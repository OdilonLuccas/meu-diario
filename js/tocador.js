// O tocador: guarda o som, a fila e a barra de baixo.
// Enquanto houver algo na barra, as outras partes do blog abrem numa janela dentro desta página.
// Assim o som não para: a página onde ele toca continua aberta por trás.
const $ = (id) => document.getElementById(id);
const base = new URL("../capas/", import.meta.url);

export const relogio = (s) => {
  const dois = (n) => String(Math.floor(n)).padStart(2, "0");
  return s >= 3600
    ? `${Math.floor(s / 3600)}:${dois((s % 3600) / 60)}:${dois(s % 60)}`
    : `${Math.floor(s / 60)}:${dois(s % 60)}`;
};

// Dentro da janela, a Discoteca usa o tocador da página de fora em vez de criar outro.
function deFora() {
  try {
    return parent !== window ? parent.tocador : null;
  } catch {
    return null;
  }
}
export const tocador = deFora() || (window.tocador = criar());

function criar() {
  const player = $("player"),
    som = new Audio(),
    avisos = new EventTarget(); // "mudou" (faixa, tocar ou pausar) e "andou" (tempo)
  let fila = [],
    atual = -1;
  const conta = (nome) => avisos.dispatchEvent(new Event(nome));

  function mostra() {
    player.classList.toggle("parado", som.paused);
    $("p-toca").setAttribute("aria-label", som.paused ? "Tocar" : "Pausar");
    conta("mudou");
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
    player.classList.toggle("longo", "episodio" in f);
    envia();
    som.src = f.previa;
    ritmo();
    try {
      await som.play();
    } catch (e) {
      if (e.name === "AbortError") return;
      console.warn("Trecho:", e.name, e.message);
      $("p-quem").textContent =
        e.name === "NotAllowedError"
          ? "Aperte o play para ouvir."
          : "Esse trecho não tocou. Confira a internet e tente de novo.";
      mostra();
    }
  }
  const alterna = () => (som.paused ? som.play().catch(() => {}) : som.pause());
  function fecha() {
    som.pause();
    envia();
    atual = -1;
    fila = [];
    player.hidden = true;
    document.body.classList.remove("complayer");
    mostra();
  }

  /* ---------- velocidade e saltos, para podcasts ---------- */
  const RITMOS = [1, 1.25, 1.5, 1.75, 2];
  let vel = 1;
  try {
    vel = RITMOS.find((r) => r === +localStorage.getItem("velocidade")) || 1;
  } catch {}
  function ritmo() {
    som.defaultPlaybackRate = som.playbackRate = "episodio" in (fila[atual] || {}) ? vel : 1;
    $("p-vel").textContent = String(vel).replace(".", ",") + "x";
    $("p-vel").setAttribute("aria-label", "Velocidade: " + $("p-vel").textContent);
  }
  $("p-vel").addEventListener("click", () => {
    vel = RITMOS[(RITMOS.indexOf(vel) + 1) % RITMOS.length];
    try {
      localStorage.setItem("velocidade", vel);
    } catch {}
    ritmo();
  });
  const salta = (s) => {
    if (som.duration) som.currentTime = Math.min(som.duration - 1, Math.max(0, som.currentTime + s));
  };
  $("p-volta15").addEventListener("click", () => salta(-15));
  $("p-mais30").addEventListener("click", () => salta(30));

  /* ---------- tempo ouvido e episódios terminados ---------- */
  const painel = player.dataset.grava, // só existe neste computador, não no blog publicado
    terminados = new Set();
  let relogioDeOuvir = 0, // último instante contado
    ouvido = { id: "", seg: 0 };
  const grava = (caminho, dados) =>
    painel && fetch(painel + caminho, { method: "POST", body: new URLSearchParams(dados), keepalive: true });
  function envia() {
    const { id, seg } = ouvido;
    ouvido = { id: fila[atual]?.item || "", seg: 0 };
    if (id && seg >= 1) grava("/ouvir", { id, seg: Math.round(Math.min(seg, 300)) })?.catch(() => {});
  }
  function contaTempo() {
    const agora = performance.now(),
      passou = (agora - relogioDeOuvir) / 1000;
    relogioDeOuvir = agora;
    if (som.paused || passou > 5) return;
    if (ouvido.id !== fila[atual]?.item) envia();
    ouvido.seg += passou;
    if (ouvido.seg >= 60) envia();
  }
  function termina() {
    const f = fila[atual];
    if (!f || !("episodio" in f) || terminados.has(f.nome)) return;
    terminados.add(f.nome);
    grava("/musicas/ouvido", { id: f.item, episodio: f.nome, valor: "sim" })?.catch(() => {});
    try {
      localStorage.removeItem(chave());
    } catch {}
    conta("mudou");
  }
  addEventListener("pagehide", envia);

  /* ---------- barra de posição ---------- */
  // Episódios longos continuam de onde pararam.
  let arrastando = false,
    guardado = 0;
  const chave = () => "ponto:" + fila[atual]?.previa;
  $("p-barra").addEventListener("input", () => {
    arrastando = true;
  });
  $("p-barra").addEventListener("change", () => {
    if (som.duration) som.currentTime = ($("p-barra").value / 1000) * som.duration;
    arrastando = false;
  });
  som.addEventListener("loadedmetadata", () => {
    try {
      const p = +localStorage.getItem(chave());
      if (som.duration > 120 && p > 5 && p < som.duration - 15) som.currentTime = p;
    } catch {}
  });
  som.addEventListener("timeupdate", () => {
    const d = som.duration || 30;
    if (!arrastando) $("p-barra").value = (som.currentTime / d) * 1000;
    $("p-tempo").textContent = relogio(som.currentTime);
    $("p-total").textContent = relogio(d);
    conta("andou");
    contaTempo();
    if (som.duration > 120 && som.duration - som.currentTime < 30) return termina();
    if (atual < 0 || !(som.duration > 120) || Math.abs(som.currentTime - guardado) < 5) return;
    guardado = som.currentTime;
    try {
      localStorage.setItem(chave(), Math.floor(guardado));
    } catch {}
  });
  for (const e of ["play", "pause"]) som.addEventListener(e, mostra);
  som.addEventListener("pause", envia);
  som.addEventListener("play", () => (relogioDeOuvir = performance.now()));
  som.addEventListener("ended", () => {
    termina();
    if (atual < fila.length - 1) toca(atual + 1);
  });
  $("p-toca").addEventListener("click", alterna);
  $("p-antes").addEventListener("click", () => toca(atual - 1));
  $("p-depois").addEventListener("click", () => toca(atual + 1));
  $("p-fecha").addEventListener("click", fecha);

  /* ---------- janela com as outras partes do blog ---------- */
  const titulo = document.title;
  let janela = null,
    visto = "",
    altura = 0,
    vigia;

  function abre(endereco) {
    altura = scrollY;
    visto = endereco;
    janela = document.createElement("iframe");
    janela.className = "janela";
    janela.title = "Página do blog";
    janela.addEventListener("load", prepara);
    janela.src = endereco;
    document.body.classList.add("comjanela");
    player.before(janela);
    vigia = setInterval(acompanha, 300);
  }
  function volta() {
    clearInterval(vigia);
    janela.remove();
    janela = null;
    document.body.classList.remove("comjanela");
    document.title = titulo;
    scrollTo({ top: altura, behavior: "instant" });
  }
  // O endereço e o título lá em cima acompanham o que está aberto na janela.
  function acompanha() {
    try {
      const { href } = janela.contentWindow.location;
      if (href === "about:blank") return;
      if (href !== visto) history.replaceState({ janela: true }, "", (visto = href));
      document.title = janela.contentDocument.title || titulo;
    } catch {}
  }
  function prepara() {
    acompanha();
    try {
      const d = janela.contentDocument;
      janela.contentWindow.focus();
      // Link para outro site abre em outra aba, para o som continuar.
      d.addEventListener(
        "click",
        (e) => {
          const a = e.target.closest?.("a[href]");
          if (a && /^https?:$/.test(a.protocol) && a.origin !== location.origin) {
            a.target = "_blank";
            a.rel = "noopener";
          }
        },
        true,
      );
      // Um trecho tocado no formulário pausa o que estava na barra.
      d.addEventListener("play", () => som.pause(), true);
    } catch {}
  }
  document.addEventListener("click", (e) => {
    if (atual < 0 || janela || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
      return;
    const a = e.target.closest("a[href]");
    if (!a || a.target || a.origin !== location.origin || a.pathname === location.pathname) return;
    e.preventDefault();
    history.pushState({ janela: true }, "", a.href);
    abre(a.href);
  });
  addEventListener("popstate", (e) => {
    if (e.state?.janela && !janela) abre(location.href);
    else if (!e.state?.janela && janela) volta();
  });

  return {
    avisos,
    alterna,
    toca(lista, i) {
      fila = lista.map((f) => ({ ...f }));
      return toca(i);
    },
    terminados, // episódios que chegaram ao fim desde que a página abriu
    get faixa() {
      return fila[atual];
    },
    get tocando() {
      return atual >= 0 && !som.paused;
    },
    get tempo() {
      return atual < 0 ? 0 : som.currentTime;
    },
  };
}
