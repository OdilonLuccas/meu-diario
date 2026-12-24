// A folha do diário: formatação, fotos e cuidados para não perder o texto.
import { diminui } from "/painel/imagem.js";
import "/blog/js/humores.js";
import Turndown from "/painel/turndown.js";
import { destrancar, limpo, trancar } from "/blog/js/cofre.js";

const f = document.getElementById("escrever"),
  folha = document.getElementById("folha"),
  barra = f.querySelector(".grupos"),
  foto = document.getElementById("foto"),
  diz = document.getElementById("diz");
const manda = (comando, valor) => document.execCommand(comando, false, valor);
let mudou = false, // qualquer campo
  mexeu = false, // o texto; sem isso, ele é guardado exatamente como estava
  lugar = null; // onde o cursor estava na folha

/* ---------- da folha para o texto guardado ---------- */
const conversor = new Turndown({ headingStyle: "atx", bulletListMarker: "-", emDelimiter: "*", hr: "---", br: "" });
conversor.addRule("foto", {
  filter: "img",
  replacement: (_, i) => {
    const src = (i.getAttribute("src") || "").replace(/^(https?:\/\/[^/]+)?\/blog\/fotos\//, "/fotos/");
    return src ? `![${(i.alt || "Foto").replace(/[[\]\n]/g, " ")}](${src})` : "";
  },
});
// os áudios gravados ficam no texto como ![Áudio](/fotos/<código>.webm) (config/midia.js)
conversor.addRule("audio", {
  filter: "audio",
  replacement: (_, a) => {
    const src = (a.getAttribute("src") || "").replace(/^(https?:\/\/[^/]+)?\/blog\/fotos\//, "/fotos/");
    return src ? `![Áudio](${src})` : "";
  },
});
const guarda = () => {
  if (mexeu) f.elements.texto.value = conversor.turndown(folha).replace(/ /g, " ").trim();
};

/* ---------- formatação ---------- */
const dentro = (seletor) => {
  const n = getSelection().anchorNode,
    e = n && (n.nodeType === 1 ? n : n.parentElement)?.closest(seletor);
  return e && folha.contains(e) && e !== folha ? e : null;
};
const bloco = (seletor, nome) => manda("formatBlock", dentro(seletor) ? "p" : nome);
const ACOES = {
  negrito: () => manda("bold"),
  italico: () => manda("italic"),
  subtitulo: () => bloco("h1,h2,h3", "h2"),
  lista: () => listar("insertUnorderedList"),
  numeros: () => listar("insertOrderedList"),
  citacao: () => (dentro("blockquote") ? tiraCitacao() : citar()),
  desfazer: () => manda("undo"),
  refazer: () => manda("redo"),
  foto: () => foto.click(),
  foco: () => focar(!document.body.classList.contains("foco")),
};
// Modo foco: só a folha na tela (o padrão vem de Personalizar o diário)
function focar(liga) {
  document.body.classList.toggle("foco", liga);
  barra.querySelector('[data-acao="foco"]')?.setAttribute("aria-pressed", String(liga));
}
focar(f.hasAttribute("data-foco"));
addEventListener("keydown", (e) => e.key === "Escape" && document.body.classList.contains("foco") && focar(false));
// Ideia para escrever: "Outra ideia" passa para a próxima da lista
const caixaIdeia = document.querySelector(".ideia-escrever");
// Modelos de texto: só entram com a folha vazia (ou trocando um modelo que ainda não foi mexido)
const modelo = document.getElementById("modelo");
let doModelo = "";
modelo?.addEventListener("change", () => {
  const m = JSON.parse(modelo.dataset.modelos)[modelo.value];
  if (folha.innerText.trim() && folha.innerHTML !== doModelo) {
    if (!confirmaTroca()) return void (modelo.value = "");
  }
  folha.innerHTML = m
    ? m.texto
        .split(/\n/)
        .map((l) => `<p>${l.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`) || "<br>"}</p>`)
        .join("")
    : "";
  doModelo = folha.innerHTML;
  folha.dispatchEvent(new Event("input", { bubbles: true }));
  folha.focus();
});
// Convite: com a folha em branco, até 3 modelos à mão logo acima dela (no fim de semana, o resumo da semana primeiro).
// Some ao começar a escrever; "Não mostrar mais" vale para este aparelho.
// (desligado em Ajustes › Lembretes, avisos e dicas: vale em todos os aparelhos)
if (modelo && !folha.innerText.trim() && modelo.dataset.convite !== "nao") {
  const lista = JSON.parse(modelo.dataset.modelos).map((m, i) => ({ ...m, i }));
  const fimDeSemana = [0, 6].includes(new Date().getDay());
  lista.sort((a, b) => fimDeSemana * (/semana/i.test(b.nome) - /semana/i.test(a.nome)));
  const convite = document.createElement("div");
  convite.className = "convite-modelos";
  convite.innerHTML = `<span>Sem saber por onde começar? Use um modelo:</span>`;
  for (const m of lista.slice(0, 3)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "leve";
    b.textContent = m.nome;
    b.addEventListener("click", () => {
      modelo.value = String(m.i);
      modelo.dispatchEvent(new Event("change"));
    });
    convite.append(b);
  }
  const nao = document.createElement("button");
  nao.type = "button";
  nao.className = "link nao-mostrar";
  nao.textContent = "Não mostrar mais";
  nao.addEventListener("click", () => {
    fetch("/painel/avisos/salvar", { method: "POST", body: new URLSearchParams({ chave: "modelos", ligado: "nao" }) })
      .then(() => {
        convite.replaceChildren("Pronto: o convite não aparece mais. Volta em Ajustes › Lembretes, avisos e dicas.");
        setTimeout(() => convite.remove(), 5000);
      })
      .catch(() => convite.remove());
  });
  convite.append(nao);
  folha.before(convite);
  const ver = () => (convite.hidden = !!folha.innerText.trim());
  folha.addEventListener("input", ver);
}
// sem caixas do navegador: um aviso na própria página, e o segundo pedido troca
let pediuTroca = 0;
function confirmaTroca() {
  if (Date.now() - pediuTroca < 8000) return true;
  pediuTroca = Date.now();
  document.getElementById("diz").textContent = "A folha já tem texto. Escolha o modelo de novo para trocar.";
  return false;
}

// Falar em vez de digitar: o reconhecimento de voz do navegador ou, no celular, o do Android
const falar = document.getElementById("falar"),
  Reconhece = window.SpeechRecognition || window.webkitSpeechRecognition;
function escreveFalado(t) {
  if (!t) return;
  folha.focus();
  const antes = folha.innerText.trim() ? " " : "";
  manda("insertText", antes + t.trim());
}
window.aoDitar = (t) => {
  falar.setAttribute("aria-pressed", "false");
  escreveFalado(t);
};
if (falar && window.MeuDiarioApp?.ditar) {
  falar.hidden = false;
  falar.addEventListener("click", () => {
    falar.setAttribute("aria-pressed", "true");
    window.MeuDiarioApp.ditar();
  });
} else if (falar && Reconhece) {
  const r = new Reconhece();
  r.lang = "pt-BR";
  r.continuous = true;
  r.interimResults = false;
  let ouvindo = false;
  r.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++)
      if (e.results[i].isFinal) escreveFalado(e.results[i][0].transcript);
  };
  r.onend = () => {
    ouvindo = false;
    falar.setAttribute("aria-pressed", "false");
  };
  r.onerror = (e) => {
    document.getElementById("diz").textContent =
      e.error === "not-allowed" ? "Permita o microfone para falar." : "Não consegui ouvir. Tente de novo.";
  };
  falar.hidden = false;
  falar.addEventListener("click", () => {
    if (ouvindo) return r.stop();
    ouvindo = true;
    falar.setAttribute("aria-pressed", "true");
    r.start();
  });
}

caixaIdeia?.querySelector("#outra-ideia").addEventListener("click", () => {
  const lista = JSON.parse(caixaIdeia.dataset.ideias),
    agora = document.getElementById("ideia"),
    i = (lista.indexOf(agora.textContent) + 1) % lista.length;
  agora.textContent = lista[i];
  folha.dataset.vazio = lista[i];
});
// A citação é montada aqui, e não pelo navegador: cada um faz de um jeito, e o Firefox não sai dela.
const daFolha = (n) => {
  while (n && n.parentNode !== folha) n = n.parentNode;
  return n;
};
function comCursor(mexe) {
  const { anchorNode: n, anchorOffset: o } = getSelection(); // mover um trecho tira o cursor dele
  mexe();
  getSelection().collapse(n, Math.min(o, n.nodeType === 3 ? n.length : n.childNodes.length));
  folha.dispatchEvent(new Event("input", { bubbles: true }));
}
// O Chrome deixa a lista dentro de um parágrafo; aqui ela sai, e o que vem depois vira parágrafo comum.
function listar(comando) {
  manda(comando);
  const presas = () => folha.querySelector("p > ul, p > ol")?.parentNode;
  if (!presas()) return;
  comCursor(() => {
    for (let p; (p = presas());) p.replaceWith(...p.childNodes);
  });
}
function citar() {
  const { startContainer, endContainer } = getSelection().getRangeAt(0),
    de = daFolha(startContainer),
    ate = daFolha(endContainer) || de;
  if (!de) return;
  comCursor(() => {
    const c = document.createElement("blockquote");
    de.before(c);
    for (let n = de; n;) {
      const proximo = n === ate ? null : n.nextSibling;
      c.append(n);
      n = proximo;
    }
  });
}
function tiraCitacao() {
  const c = dentro("blockquote");
  let linha = getSelection().anchorNode;
  while (linha !== c && linha.parentNode !== c) linha = linha.parentNode;
  comCursor(() => {
    if (linha === c) return c.replaceWith(...c.childNodes);
    const resto = document.createElement("blockquote");
    while (linha.nextSibling) resto.append(linha.nextSibling);
    c.after(linha);
    if (resto.textContent.trim() || resto.querySelector("img")) linha.after(resto);
    if (!c.textContent.trim() && !c.querySelector("img")) c.remove();
  });
}
const LIGADOS = {
  negrito: () => document.queryCommandState("bold") && !dentro("h1,h2,h3"),
  italico: () => document.queryCommandState("italic"),
  subtitulo: () => !!dentro("h1,h2,h3"),
  lista: () => !!dentro("ul"),
  numeros: () => !!dentro("ol"),
  citacao: () => !!dentro("blockquote"),
};
function marca() {
  const s = getSelection(),
    aqui = s.rangeCount && folha.contains(s.anchorNode);
  if (aqui) lugar = s.getRangeAt(0).cloneRange();
  for (const [acao, ligado] of Object.entries(LIGADOS))
    barra.querySelector(`[data-acao=${acao}]`).setAttribute("aria-pressed", String(!!aqui && ligado()));
}
// Volta para a folha no lugar em que o cursor estava, ou no fim do texto.
// O Firefox não põe o cursor sozinho, e sem ele o que se digita se perde.
function volta() {
  const s = getSelection(),
    jaEstava = document.activeElement === folha;
  folha.focus();
  if (jaEstava && s.rangeCount && folha.contains(s.anchorNode)) return;
  s.removeAllRanges();
  if (lugar && folha.contains(lugar.startContainer)) return s.addRange(lugar);
  s.selectAllChildren(folha.lastElementChild || folha);
  s.collapseToEnd();
}
manda("defaultParagraphSeparator", "p");
manda("styleWithCSS", false);
barra.addEventListener("mousedown", (e) => e.preventDefault()); // não tira o cursor do texto
barra.addEventListener("click", (e) => {
  const b = e.target.closest("[data-acao]");
  if (!b) return;
  volta();
  ACOES[b.dataset.acao]();
  marca();
});
document.addEventListener("selectionchange", marca);

folha.addEventListener("keydown", (e) => {
  // Enter numa linha vazia sai da citação
  if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
  const c = dentro("blockquote");
  if (!c || dentro("li")) return;
  if ((dentro("blockquote p, blockquote div") || c).textContent.trim()) return;
  e.preventDefault();
  tiraCitacao();
});

/* ---------- fotos ---------- */
const imagens = (lista) => [...(lista || [])].filter((a) => a.type.startsWith("image/"));
async function colocaFotos(arquivos) {
  for (const a of arquivos) {
    diz.textContent = "Colocando a foto…";
    try {
      const c = await diminui(a, 1600),
        r = await fetch("/painel/diario/foto", {
          method: "POST",
          body: new URLSearchParams({ foto: c.toDataURL("image/jpeg", 0.85) }),
        });
      if (!r.ok) throw 0;
      const src = "/blog/fotos/" + (await r.text());
      volta();
      const vazia = dentro("p");
      manda(
        "insertHTML",
        `${vazia?.textContent.trim() ? "<p><br></p>" : ""}<p><img src="${src}" alt="Foto"></p><p><br></p>`,
      );
      diz.textContent = "";
    } catch {
      diz.textContent = "Não consegui usar essa foto. Tente um arquivo JPG ou PNG.";
      return;
    }
  }
}
foto.addEventListener("change", () => {
  const a = imagens(foto.files);
  colocaFotos(a);
  foto.value = "";
});
// Colar: imagem vira foto; texto entra limpo, sem letras e cores de outros sites.
folha.addEventListener("paste", (e) => {
  e.preventDefault();
  const a = imagens(e.clipboardData.files);
  if (a.length) return colocaFotos(a);
  manda("insertText", e.clipboardData.getData("text/plain"));
});
folha.addEventListener("dragover", (e) => {
  if (e.dataTransfer.types.includes("Files")) e.preventDefault();
});
folha.addEventListener("drop", (e) => {
  const a = imagens(e.dataTransfer.files);
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  colocaFotos(a);
});

/* ---------- Compartilhar (do celular): o texto e as fotos que outro aplicativo mandou ---------- */
if (new URLSearchParams(location.search).has("compartilhado") && window.MeuDiarioApp?.compartilhado) {
  let veio = {};
  try {
    veio = JSON.parse(MeuDiarioApp.compartilhado() || "{}");
  } catch {}
  history.replaceState(null, "", location.pathname); // recarregar a página não traz de novo
  (async () => {
    if (!folha.textContent.trim()) comeca();
    if (veio.texto) {
      volta();
      manda("insertText", veio.texto);
      mexeu = mudou = true;
    }
    const fotos = await Promise.all(
      (veio.fotos || []).map(async (u, i) => {
        const b = await (await fetch(u)).blob();
        return new File([b], `compartilhada-${i}`, { type: b.type });
      }),
    );
    if (fotos.length) {
      await colocaFotos(fotos);
      mexeu = mudou = true;
    }
    confere();
  })();
}

/* ---------- áudio: gravar um recado de voz dentro do texto ---------- */
const gravar = document.getElementById("gravar");
const MAXIMO_AUDIO = 15 * 60; // segundos
if (gravar && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
  gravar.hidden = false;
  let gravador = null,
    relogio = 0;
  const tipo = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4"].find((t) =>
    MediaRecorder.isTypeSupported(t),
  );
  const tempo = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const parar = () => gravador?.state === "recording" && gravador.stop();
  gravar.addEventListener("click", async () => {
    if (gravador?.state === "recording") return parar();
    let fluxo;
    try {
      fluxo = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      diz.textContent = "Não consegui usar o microfone. Confira se o diário tem permissão para usá-lo.";
      return;
    }
    const pedacos = [];
    gravador = new MediaRecorder(fluxo, tipo ? { mimeType: tipo } : {});
    gravador.ondataavailable = (e) => e.data.size && pedacos.push(e.data);
    let s = 0;
    gravar.setAttribute("aria-pressed", "true");
    gravar.title = gravar.ariaLabel = "Parar de gravar";
    diz.textContent = "Gravando… 0:00. Toque de novo para parar.";
    relogio = setInterval(() => {
      s++;
      diz.textContent = `Gravando… ${tempo(s)}. Toque de novo para parar.`;
      if (s >= MAXIMO_AUDIO) parar();
    }, 1000);
    gravador.onstop = async () => {
      clearInterval(relogio);
      fluxo.getTracks().forEach((t) => t.stop());
      gravar.setAttribute("aria-pressed", "false");
      gravar.title = gravar.ariaLabel = "Gravar um áudio";
      const blob = new Blob(pedacos, { type: gravador.mimeType || tipo || "audio/webm" });
      if (s < 1 || !blob.size) return (diz.textContent = "");
      diz.textContent = "Guardando o áudio…";
      try {
        const url = await new Promise((ok, falha) => {
          const l = new FileReader();
          l.onload = () => ok(l.result);
          l.onerror = falha;
          l.readAsDataURL(blob);
        });
        const r = await fetch("/painel/diario/audio", { method: "POST", body: new URLSearchParams({ audio: url }) });
        if (!r.ok) throw 0;
        volta();
        manda(
          "insertHTML",
          `<p><audio controls preload="metadata" src="/blog/fotos/${await r.text()}"></audio></p><p><br></p>`,
        );
        mexeu = mudou = true;
        diz.textContent = "";
      } catch {
        diz.textContent = "Não consegui guardar o áudio. Tente de novo.";
      }
    };
    gravador.start(1000);
  });
}

/* ---------- título, data e contagem ---------- */
const titulo = f.elements.titulo;
function cresce() {
  titulo.style.height = "auto";
  titulo.style.height = titulo.scrollHeight + "px";
}
titulo.addEventListener("input", () => {
  if (titulo.value.includes("\n")) titulo.value = titulo.value.replace(/\s*\n\s*/g, " ");
  cresce();
});
titulo.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  volta();
});
function mostraDia() {
  const d = new Date(f.elements.data.value + "T12:00"),
    p = (o) => (isNaN(d) ? "" : new Intl.DateTimeFormat("pt-BR", o).format(d)),
    num = Object.assign(document.createElement("span"), { className: "num", textContent: p({ day: "numeric" }) }),
    resto = document.createElement("span");
  const dia = document.getElementById("dia");
  if (dia.classList.contains("simples")) return (dia.textContent = p({ dateStyle: "full" }));
  resto.append(p({ weekday: "long" }), document.createElement("br"), p({ month: "long", year: "numeric" }));
  dia.replaceChildren(num, resto);
}
f.elements.data.addEventListener("input", mostraDia);
function confere() {
  const n = folha.innerText.split(/\s+/).filter(Boolean).length;
  const conta = document.getElementById("conta"),
    meta = +conta.dataset.meta || 0;
  conta.textContent = meta
    ? `${n} de ${meta} palavras${n >= meta ? " ✓ meta do texto alcançada" : ""}`
    : n === 1
      ? "1 palavra"
      : `${n} palavras`;
  folha.classList.toggle("vazia", !n && !folha.querySelector("img,audio,li,h1,h2,h3,blockquote,hr"));
}
folha.addEventListener("input", () => {
  if (!folha.firstElementChild) comeca();
  mexeu = true;
  diz.textContent = "";
  confere();
});
// A folha vazia precisa de um parágrafo, para o texto não nascer solto.
function comeca() {
  if (folha.textContent.trim()) return manda("formatBlock", "p");
  folha.innerHTML = "<p><br></p>";
  if (document.activeElement === folha) getSelection().collapse(folha.firstChild, 0);
}

/* ---------- salvar e sair ---------- */
let enviando = false;
f.addEventListener("input", () => {
  mudou = true;
  clearTimeout(espera);
  espera = setTimeout(reserva, Math.max(0, Math.min(1500, ultima + 10_000 - Date.now())));
});

// Guarda sozinho o que ainda não foi salvo, para não perder nada se o navegador fechar ou faltar energia.
const avisoGuardado = document.getElementById("guardado");
let espera,
  ultima = Date.now(),
  pedido; // o envio em andamento
async function reserva(saindo) {
  clearTimeout(espera);
  if (!mudou || enviando) return;
  if (document.getElementById("trancar")?.checked || !aberto) return; // trancado: nada guardado às claras
  guarda();
  mudou = false;
  ultima = Date.now();
  pedido?.abort();
  const este = (pedido = new AbortController()),
    corpo = new URLSearchParams(new FormData(f));
  try {
    const r = await fetch("/painel/diario/guardar", {
      method: "POST",
      body: corpo,
      signal: este.signal,
      keepalive: saindo === true && corpo.toString().length < 60_000,
    });
    if (!r.ok) throw new Error();
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    avisoGuardado.textContent = f.elements.texto.value ? `Guardado às ${hora}, falta salvar` : "";
  } catch {
    if (este !== pedido || enviando) return; // já há um envio mais novo
    mudou = true;
    avisoGuardado.textContent = "O blog não respondeu. Este texto ainda não está guardado.";
    espera = setTimeout(reserva, 5000);
  }
}
document.addEventListener("visibilitychange", () => document.hidden && reserva(true));
/* ---------- textos trancados com senha extra ---------- */
const marcaTrancar = document.getElementById("trancar"),
  senhas = document.getElementById("senhas");
let aberto = !folha.dataset.cifra, // um texto trancado só vira folha depois de aberto com a senha
  cifrado = false;
marcaTrancar?.addEventListener("change", () => (senhas.hidden = !marcaTrancar.checked));
document.getElementById("abrir-texto")?.addEventListener("click", async () => {
  const senha = document.getElementById("senha-abrir").value,
    aviso = document.getElementById("diz-abrir");
  aviso.textContent = "Abrindo…";
  const r = await destrancar(folha.dataset.cifra, senha);
  if (!r) return void (aviso.textContent = "Senha errada.");
  folha.innerHTML = limpo(r.html);
  f.elements.texto.value = r.md;
  for (const id of ["senha-extra", "senha-extra2"]) document.getElementById(id).value = senha;
  folha.hidden = false;
  folha.contentEditable = "true";
  document.getElementById("abrir-edicao").remove();
  aberto = true;
  folha.focus();
});
function quer(trancado) {
  let h = f.elements.trancado;
  if (!h) {
    h = Object.assign(document.createElement("input"), { type: "hidden", name: "trancado", value: "sim" });
    f.append(h);
  }
  h.disabled = !trancado;
}
async function cifraESalva() {
  guarda();
  const senha = document.getElementById("senha-extra").value;
  f.elements.texto.value = await trancar({ md: f.elements.texto.value, html: limpo(folha.innerHTML) }, senha);
  quer(true);
  cifrado = true;
  HTMLFormElement.prototype.submit.call(f); // sem passar de novo pelo "submit" daqui
}

f.addEventListener("submit", (e) => {
  if (marcaTrancar && !cifrado) {
    const trancando = marcaTrancar.checked;
    if (!aberto) {
      // trancado e fechado: o texto continua como está (cifrado); só muda título, data, sentimentos...
      if (!trancando) {
        e.preventDefault();
        diz.textContent = "Para destrancar, abra o texto com a senha primeiro.";
        return;
      }
      quer(true);
    } else if (trancando) {
      e.preventDefault();
      if (enviando) return;
      const s1 = document.getElementById("senha-extra").value,
        s2 = document.getElementById("senha-extra2").value;
      if (s1.length < 4) return void (diz.textContent = "A senha extra precisa de pelo menos 4 letras ou números.");
      if (s1 !== s2) return void (diz.textContent = "As duas senhas não são iguais.");
      const dica = (document.getElementById("dica-senha")?.value || "").toLowerCase();
      if (dica && dica.includes(s1.toLowerCase()))
        return void (diz.textContent = "A dica não pode ter a própria senha: ela fica à vista.");
      guarda();
      if (!f.elements.texto.value.trim()) return void (diz.textContent = "Escreva algo antes de salvar.");
      enviando = true;
      clearTimeout(espera);
      pedido?.abort();
      f.querySelector(".salvar").textContent = "Trancando…";
      cifraESalva().catch(() => {
        enviando = false;
        f.querySelector(".salvar").textContent = "Salvar";
        diz.textContent = "Não consegui trancar. Tente de novo.";
      });
      return;
    } else quer(false);
  }
  guarda();
  if (enviando || !f.elements.texto.value.trim()) {
    e.preventDefault();
    if (enviando) return;
    diz.textContent = "Escreva algo antes de salvar.";
    volta();
    return;
  }
  enviando = true;
  clearTimeout(espera);
  pedido?.abort();
  f.querySelector(".salvar").textContent = "Salvando…";
});
addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  enviando = false;
  f.querySelector(".salvar").textContent = "Salvar";
});
document.addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "s") return;
  e.preventDefault();
  f.requestSubmit();
});
addEventListener("beforeunload", (e) => {
  if (mudou && !enviando) e.preventDefault();
});
confirma("apagar");
confirma("descartar");
// Apagar ou descartar pede um segundo clique.
function confirma(id) {
  document.getElementById(id)?.addEventListener("submit", (e) => {
    const b = e.submitter;
    if (b?.dataset.certeza) {
      enviando = true;
      clearTimeout(espera);
      pedido?.abort();
      return;
    }
    e.preventDefault();
    const nome = b.textContent;
    b.dataset.certeza = "1";
    b.textContent = id === "apagar" ? "Clique de novo para apagar" : "Clique de novo para descartar";
    setTimeout(() => {
      delete b.dataset.certeza;
      b.textContent = nome;
    }, 4000);
  });
}

if (!folha.firstElementChild) comeca();
mostraDia();
confere();
cresce();
document.fonts.ready.then(cresce);
addEventListener("resize", cresce);
if (!f.elements.id.value) volta();
