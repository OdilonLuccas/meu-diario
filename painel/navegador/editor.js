// Roda no navegador, dentro do painel: busca, prévia ao vivo e cuidados ao sair ou apagar.
import { lombada } from "/painel/aparencia.js";

for (const b of document.querySelectorAll("[data-apagar]"))
  b.addEventListener("click", (e) => {
    if (b.dataset.certeza) return;
    e.preventDefault();
    b.dataset.certeza = "1";
    b.textContent = "Clique de novo para apagar";
    setTimeout(() => {
      delete b.dataset.certeza;
      b.textContent = "Apagar";
    }, 4000);
  });

const f = document.getElementById("editor");
if (f) iniciar();

function el(nome, classe, ...filhos) {
  const e = document.createElement(nome);
  if (classe) e.className = classe;
  e.append(...filhos.filter((x) => x != null && x !== ""));
  return e;
}

function iniciar() {
  const tipo = f.dataset.tipo,
    novo = !f.elements.id.value,
    espelho = document.getElementById("espelho"),
    campo = (n) => f.elements[n]?.value?.trim() || "";
  let capa = f.dataset.capa,
    mudou = false,
    espera;
  const extra = f.autor || f.artista || f.ano;

  /* sair sem salvar */
  f.addEventListener("input", () => {
    mudou = true;
    atualiza();
  });
  f.addEventListener("submit", () => {
    mudou = false;
  });
  addEventListener("beforeunload", (e) => {
    if (mudou) e.preventDefault();
  });

  /* prévia */
  const imagem = (alt = "") => {
    const i = new Image();
    i.src = capa;
    i.alt = alt;
    return i;
  };
  const dataBR = (t) => t.split("-").reverse().join("/");
  function atualiza() {
    for (const e of f.querySelectorAll("[data-so]")) e.hidden = e.dataset.so !== campo("situacao");
    for (const e of f.querySelectorAll("[data-formatos]"))
      e.hidden = !e.dataset.formatos.split(",").includes(campo("formato"));
    if (tipo === "musicas")
      f.titulo.parentElement.firstChild.data =
        { CD: "Nome do álbum ou CD", Artista: "Nome do artista ou banda", Podcast: "Nome do podcast" }[
          campo("formato")
        ] || "Nome da música";
    if (tipo === "musicas")
      f.artista.parentElement.firstChild.data = campo("formato") === "Podcast" ? "Quem apresenta" : "Artista";
    if (tipo === "filmes") {
      // "Assistindo" só faz sentido para séries
      const s = campo("formato") === "série",
        a = f.querySelector("[name=situacao][value=assistindo]");
      a.parentElement.hidden = !s && !a.checked;
      f.titulo.parentElement.firstChild.data = s ? "Nome da série" : "Nome do filme";
      for (const n of ["temporada", "episodio"])
        f[n].parentElement.hidden = !s || campo("situacao") === "quero assistir";
      document.querySelector("h1").textContent = (novo ? "Adicionar " : "Editar ") + (s ? "série" : "filme");
    }
    if (tipo === "diario") {
      clearTimeout(espera);
      espera = setTimeout(textoPronto, 250);
      return;
    }
    const titulo = campo("titulo") || "Título",
      comCapa = capa && !f.semCapa?.checked;
    const cores = lombada(
      { id: campo("id") || "novo", titulo, autor: campo("autor"), tom: comCapa ? f.tom?.value || f.dataset.tom : "" },
      { tema: f.dataset.tema },
    );
    const partes = [];
    if (tipo !== "musicas") {
      const filme = tipo === "filmes",
        meta = tipo === "metas",
        nota = +campo("nota"),
        feito = ["lido", "já vi"].includes(campo("situacao"));
      const frente = comCapa ? imagem() : el("span", "semarte", titulo);
      frente.classList.add("frente");
      const arte = meta ? "" : el("div", "arte " + (filme ? "cartaz" : "livro"), frente),
        fundo = el("div", "fundo", comCapa ? imagem() : "");
      fundo.style.cssText = cores;
      if (arte) arte.style.cssText = cores;
      partes.push(
        el(
          "div",
          "destaque",
          fundo,
          el(
            "div",
            "palco",
            arte,
            el(
              "div",
              "dados",
              el(
                "p",
                "linha",
                [
                  meta ? "Meta" : campo("formato") === "série" ? "Série" : filme ? "Filme" : "Livro",
                  campo("ano"),
                  campo("prazo") && "até " + dataBR(campo("prazo")),
                  campo("formato") === "série" &&
                    campo("situacao") === "assistindo" &&
                    campo("episodio") &&
                    `temporada ${campo("temporada") || 1}, episódio ${campo("episodio")}`,
                ]
                  .filter(Boolean)
                  .join(", "),
              ),
              el("h2", "", titulo),
              campo("autor") ? el("p", "quem", campo("autor")) : "",
              el(
                "p",
                "niveis",
                el(
                  "span",
                  "",
                  campo("situacao") === "lido" ? "Já li" : campo("situacao").replace(/^./, (c) => c.toUpperCase()),
                ),
              ),
              feito && nota ? el("p", "estrelas", "★".repeat(nota) + "☆".repeat(5 - nota)) : "",
              el("p", "motivo solto", campo("opiniao") || campo("detalhes")),
            ),
          ),
        ),
      );
      if (tipo === "livros") {
        const l = el(
          "div",
          "lombada",
          el("span", "t", titulo),
          campo("autor") && titulo.length <= 26
            ? el("span", "a", campo("autor").split(",")[0].trim().split(/\s+/).pop())
            : "",
        );
        l.style.cssText = cores;
        partes.push(el("div", "movel achada", el("ul", "fileira", el("li", "", l))));
      }
    } else {
      const formato = campo("formato"),
        cd = formato === "CD",
        art = formato === "Artista",
        pod = formato === "Podcast";
      const frente = comCapa ? imagem() : el("span", "semarte", titulo);
      frente.classList.add("frente");
      const arte = el(
        "div",
        "arte" + (art ? " redonda" : "") + (cd ? " comcd" : "") + (pod ? " programa" : ""),
        art || pod ? "" : el("span", "bolacha", comCapa ? imagem() : ""),
        frente,
      );
      const fundo = el("div", "fundo", comCapa ? imagem() : "");
      fundo.style.cssText = arte.style.cssText = cores;
      partes.push(
        el(
          "div",
          "destaque",
          fundo,
          el(
            "div",
            "palco",
            arte,
            el(
              "div",
              "dados",
              el("p", "linha", art ? "Artista" : pod ? "Podcast" : cd ? "Álbum" : "Música"),
              el("h2", "", titulo),
              art ? "" : el("p", "quem", campo("artista")),
              el("p", "motivo solto", campo("porque")),
            ),
          ),
        ),
      );
      if (f.previa.value && !cd && !art && !pod) {
        const a = el("audio", "achada");
        a.controls = true;
        a.preload = "none";
        a.src = f.previa.value;
        a.style.width = "100%";
        partes.push(a);
      }
    }
    // o player da prévia não pode recomeçar a cada letra digitada
    const antes = espelho.querySelector("audio"),
      depois = partes.find((p) => p.tagName === "AUDIO");
    if (antes && depois && antes.src === depois.src) {
      espelho.firstChild.replaceWith(partes[0]);
      return;
    }
    espelho.replaceChildren(...partes);
  }
  async function textoPronto() {
    const d = new Date(campo("data") + "T12:00"),
      p = (o) => (isNaN(d) ? "" : new Intl.DateTimeFormat("pt-BR", o).format(d));
    const texto = el("div", "texto");
    try {
      texto.innerHTML = await (
        await fetch("/painel/diario/previa", { method: "POST", body: new URLSearchParams({ texto: f.texto.value }) })
      ).text();
    } catch {
      texto.textContent = f.texto.value;
    }
    if (!f.texto.value.trim()) texto.textContent = "O texto aparece aqui enquanto você escreve.";
    espelho.replaceChildren(
      el(
        "div",
        "folha",
        el(
          "div",
          "dia",
          el("span", "num", p({ day: "numeric" })),
          el("span", "", p({ weekday: "long" }), el("br"), p({ month: "long", year: "numeric" })),
        ),
        campo("titulo") ? el("h2", "", campo("titulo")) : "",
        texto,
      ),
    );
  }

  /* foto no meio do texto: diminui, envia e coloca onde está o cursor */
  const escolhe = document.getElementById("foto"),
    dizfoto = document.getElementById("dizfoto");
  document.getElementById("porfoto")?.addEventListener("click", () => escolhe.click());
  escolhe?.addEventListener("change", async () => {
    const a = escolhe.files[0],
      t = f.texto,
      onde = t.selectionEnd;
    escolhe.value = "";
    if (!a) return;
    dizfoto.hidden = false;
    dizfoto.textContent = "Colocando a foto…";
    try {
      const c = await diminui(a, 1600);
      const r = await fetch("/painel/diario/foto", {
        method: "POST",
        body: new URLSearchParams({ foto: c.toDataURL("image/jpeg", 0.85) }),
      });
      if (!r.ok) throw 0;
      const antes = onde && !t.value.slice(0, onde).endsWith("\n\n") ? "\n\n" : "";
      t.setRangeText(`${antes}![Foto](/fotos/${await r.text()})\n\n`, onde, onde, "end");
      dizfoto.textContent = "Foto colocada. Ela aparece na prévia.";
      t.focus();
      mudou = true;
      atualiza();
    } catch {
      dizfoto.textContent = "Não consegui usar essa foto. Tente um arquivo JPG ou PNG.";
    }
  });

  /* botões de formatação do texto */
  document.getElementById("ferramentas")?.addEventListener("click", (e) => {
    const b = e.target.closest("button"),
      t = f.texto;
    if (!b || b.id) return;
    let { selectionStart: i, selectionEnd: j, value: v } = t;
    if (b.dataset.linha) {
      i = v.lastIndexOf("\n", i - 1) + 1;
      t.setRangeText(
        v
          .slice(i, j)
          .split("\n")
          .map((l) => b.dataset.linha + l)
          .join("\n"),
        i,
        j,
        "end",
      );
    } else {
      t.setRangeText(b.dataset.a + v.slice(i, j) + b.dataset.z, i, j, "end");
      if (i === j) t.selectionEnd = t.selectionStart = i + b.dataset.a.length;
    }
    t.focus();
    mudou = true;
    atualiza();
  });

  /* busca */
  const caixa = document.getElementById("achadas"),
    diz = document.getElementById("dizcapa"),
    procurar = document.getElementById("procurar");
  const limpa = () => {
    for (const n of ["novaCapa", "tom", "previa", "ref", "capaPropria", "anoDisco", "genero"])
      if (f.elements[n]) f.elements[n].value = "";
    if (document.getElementById("arquivo")) document.getElementById("arquivo").value = "";
  };
  procurar?.addEventListener("click", async () => {
    const t = campo("titulo");
    if (!t) {
      diz.textContent = "Escreva o nome primeiro.";
      f.titulo.focus();
      return;
    }
    diz.textContent = "Procurando…";
    caixa.replaceChildren();
    procurar.disabled = true;
    try {
      const r = await fetch(
        "/painel/buscar?" +
          new URLSearchParams({
            tipo,
            formato: campo("formato"),
            q: (t + " " + (tipo === "filmes" || campo("formato") === "Artista" ? "" : extra.value)).trim(),
          }),
      );
      if (r.status === 429) {
        diz.textContent = "O serviço pediu uma pausa. Espere um minuto e tente de novo.";
        return;
      }
      if (!r.ok) throw 0;
      const achados = await r.json();
      diz.textContent = achados.length
        ? "Clique no certo. Role para o lado para ver mais."
        : "Não achei. Tente escrever o nome de outro jeito, ou use uma imagem sua.";
      for (const a of achados) {
        const i = new Image(),
          b = el("input"),
          l = el("label", "", i, b, [a.titulo, a.autor, a.ano].filter(Boolean).join(", "));
        b.type = "radio";
        i.alt = "";
        i.onerror = () => l.remove();
        i.src = "/painel/imagem?u=" + encodeURIComponent(a.img);
        b.name = "escolha";
        b.addEventListener("change", () => {
          limpa();
          f.novaCapa.value = a.img;
          f.tom.value = tom(i);
          f.previa.value = a.previa || "";
          f.ref.value = a.ref || "";
          if (f.anoDisco) {
            f.anoDisco.value = a.ano || "";
            f.genero.value = a.genero || "";
          }
          if (f.semCapa) f.semCapa.checked = false;
          capa = i.src;
          if (novo) f.titulo.value = a.titulo;
          const preenche = (c, v) => {
            if (c && v && (novo || !c.value)) c.value = v;
          };
          preenche(extra, f.ano ? a.ano : a.autor);
          preenche(f.resumo, a.resumo);
          preenche(f.link, a.link);
          diz.textContent =
            "Escolhido. Confira a prévia e clique em Salvar." +
            (a.ref
              ? campo("formato") === "Podcast"
                ? " Os episódios entram ao salvar."
                : " As músicas entram ao salvar."
              : "");
          atualiza();
        });
        caixa.append(l);
      }
    } catch {
      diz.textContent = "Não consegui procurar agora. Confira a internet e tente de novo.";
    } finally {
      procurar.disabled = false;
    }
  });
  if (f.formato)
    for (const r of f.formato)
      r.addEventListener("change", () => {
        if (f.novaCapa.value) {
          limpa();
          capa = f.dataset.capa;
        }
        caixa.replaceChildren();
        diz.textContent = "Escreva o nome e procure para achar a imagem certa.";
        atualiza();
      });
  f.titulo?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && procurar) {
      e.preventDefault();
      procurar.click();
    }
  });

  /* imagem própria: diminui antes de enviar */
  document.getElementById("arquivo")?.addEventListener("change", async (e) => {
    const a = e.target.files[0];
    if (!a) return;
    try {
      const c = await diminui(a, 700);
      for (const n of ["novaCapa", "ref"]) f.elements[n].value = "";
      f.capaPropria.value = capa = c.toDataURL("image/jpeg", 0.86);
      f.tom.value = tom(c);
      for (const r of caixa.querySelectorAll("input")) r.checked = false;
      if (f.semCapa) f.semCapa.checked = false;
      mudou = true;
      atualiza();
    } catch {
      diz.textContent = "Não consegui abrir essa imagem. Tente um arquivo JPG ou PNG.";
    }
  });
  atualiza();
}

async function diminui(arquivo, lado) {
  const m = await createImageBitmap(arquivo),
    k = Math.min(1, lado / Math.max(m.width, m.height)),
    c = el("canvas");
  c.width = m.width * k;
  c.height = m.height * k;
  const x = c.getContext("2d");
  x.fillStyle = "#fff"; // fundo das imagens transparentes
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(m, 0, 0, c.width, c.height);
  return c;
}

function tom(img) {
  // cor mais presente, com preferência pelas mais vivas
  try {
    const c = Object.assign(document.createElement("canvas"), { width: 40, height: 40 }),
      x = c.getContext("2d");
    x.drawImage(img, 0, 0, 40, 40);
    const d = x.getImageData(0, 0, 40, 40).data,
      g = {};
    for (let i = 0; i < d.length; i += 4) {
      const p = [d[i], d[i + 1], d[i + 2]],
        k = p.map((v) => v >> 5).join(),
        s = (Math.max(...p) - Math.min(...p)) / 255;
      const b = (g[k] ??= { n: 0, peso: 0, s: [0, 0, 0] });
      b.n++;
      b.peso += 0.35 + s;
      p.forEach((v, j) => (b.s[j] += v));
    }
    const m = Object.values(g).sort((a, b) => b.peso - a.peso)[0];
    return (
      "#" +
      m.s
        .map((v) =>
          Math.round(v / m.n)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  } catch {
    return "";
  }
}
