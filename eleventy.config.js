import { ondeFica, soAqui } from "./config/diario.js";
import { HtmlBasePlugin } from "@11ty/eleventy";
import { epocaDe, estilo, lombada, naEstante, scriptDoHorario } from "./config/aparencia.js";
import { ICONE } from "./config/icone.js";
import { CABECA_APP } from "./painel/app.js";
import { menu } from "./config/menu.js";
import { ENDERECO } from "./config/endereco.js";
import { fontes, rede } from "./config/redes.js";
import { retrospectiva } from "./config/retrospectiva.js";
import { linhaDoTempo, progresso, sugestoes } from "./config/metas.js";
import { horas } from "./config/tempo-redes.js";
import { BLOCOS, linkAgendaGoogle, resumoDosEstudos } from "./config/estudos.js";
import { repetidos } from "./config/repetidos.js";
import { AUDIO, comAudio } from "./config/midia.js";
import { mapaDoAno } from "./config/ano.js";
import { habitosDoDia } from "./config/habitos.js";
import { cssDasCategorias, cssDoDiario, daCategoria, doDiario, ideiaDoDia, ordenar } from "./config/personalizar.js";
import { ondeOuvir } from "./config/ouvir.js";

// Mais novo primeiro. O nome do arquivo guarda a hora; sem hora, fica como o primeiro do dia.
const ordem = (p) => p.date.toISOString().slice(0, 10) + (p.fileSlug.match(/^(\d{6})(-|$)/)?.[1] || "000000");
import { htmlNovidade, lerNovidades } from "./config/novidades.js";
import { cartaoConfigurar } from "./config/configurar.js";

export default function (cfg) {
  cfg.addPlugin(HtmlBasePlugin);
  for (const d of ["README.md", "docs", "app", "_previa", "_previa-nova", "lixeira", "fotos", "pessoas", "novidades"])
    cfg.ignores.add(d); // não viram páginas
  cfg.addPassthroughCopy("css");
  cfg.amendLibrary("md", (md) => comAudio(md.set({ breaks: true }))); // Enter quebra a linha; áudios viram tocador
  for (const f of [
    "bricolage-grotesque",
    "literata",
    "caveat",
    "atkinson-hyperlegible-next",
    "nunito",
    "lora",
    "playfair-display",
    "jetbrains-mono",
  ])
    cfg.addPassthroughCopy({
      [`node_modules/@fontsource-variable/${f}/files/${f}-latin-wght-normal.woff2`]: `fontes/${f}.woff2`,
    });

  // Rascunhos e textos "Só para mim" aparecem só na prévia local, nunca no site publicado.
  cfg.addPreprocessor("rascunhos", "md", (data) => {
    if (soAqui(data) && process.env.BLOG_PREVIA !== "1") return false;
  });

  // Textos trancados: no lugar do texto, só a caixa cifrada (js/trancado.js abre com a senha extra)
  cfg.addPreprocessor("trancados", "md", (data, conteudo) => {
    if (data.trancado !== true) return;
    const cifra = conteudo.trim().replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    const dica = String(data.dicaSenha || "")
      .slice(0, 80)
      .replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    return `<div class="trancado" data-cifra="${cifra}"${dica ? ` data-dica="${dica}"` : ""}><p>🔒 Texto trancado.</p></div>\n`;
  });

  cfg.addCollection("posts", (c) => c.getFilteredByGlob("posts/*.md").sort((a, b) => ordem(b).localeCompare(ordem(a))));
  cfg.addFilter("dataBR", (d) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(d));
  cfg.addFilter("parte", (d, p) =>
    new Intl.DateTimeFormat("pt-BR", { [p]: p === "day" || p === "year" ? "numeric" : "long", timeZone: "UTC" }).format(
      d,
    ),
  );
  cfg.addPassthroughCopy("capas/*.{jpg,png,webp}");
  cfg.addPassthroughCopy("js");
  // Novidades de cada versão: as imagens e animações, e o texto para a página Novidades
  cfg.addPassthroughCopy("novidades/midia");
  cfg.addGlobalData("novidades", () => lerNovidades(process.cwd()));
  // a primeira vez em cada parte: um cartão com uma ou duas perguntas
  cfg.addFilter("configurarParte", (parte, site, itens) =>
    cartaoConfigurar(parte, site, itens, { linux: process.platform === "linux" }),
  );
  cfg.addFilter("htmlNovidade", (n) => htmlNovidade(n, "/novidades/midia/"));
  cfg.addFilter("menu", menu);
  cfg.addNunjucksGlobal("ICONE", ICONE);
  cfg.addNunjucksGlobal("CABECA_APP", CABECA_APP);
  cfg.addNunjucksGlobal("PAINEL", ENDERECO + "/painel"); // usado nos botões de edição
  if (process.env.BLOG_PREVIA !== "1") cfg.addPassthroughCopy("fotos/*.{jpg,webm,m4a,ogg,mp3}"); // aqui o painel mostra direto da pasta
  cfg.addFilter("rede", rede);
  cfg.addFilter("fontes", fontes);
  cfg.addFilter("videos", (l) => l.filter((i) => ["video", "pe"].includes(rede(i.link).em)));
  cfg.addFilter("retrospectiva", (posts, livros, filmes, musicas, objetivos, ouvidas, redes, site) =>
    retrospectiva(posts, { livros, filmes, musicas, objetivos, ouvidas, redes, antes: doDiario(site).redesAntes }),
  );
  // o campo "redes sociais hoje" do início do diário: os minutos de hoje e o que ganhou nos últimos 7 dias
  cfg.addFilter("redesHoje", (redes, site) => {
    const hoje = new Date().toLocaleString("sv-SE").slice(0, 10),
      semana = new Date(Date.now() - 6 * 864e5).toLocaleString("sv-SE").slice(0, 10),
      antes = doDiario(site).redesAntes,
      dias = Object.entries(redes?.dias || {}).filter(([d]) => d >= semana && d <= hoje),
      ganho = antes ? dias.reduce((s, [, m]) => s + Math.max(0, antes - m), 0) : 0;
    return { hoje: redes?.dias?.[hoje] ?? "", ganho: ganho ? horas(ganho) : "", dias: dias.length };
  });
  cfg.addFilter("scriptDoHorario", scriptDoHorario);
  cfg.addFilter("epoca", (site) => epocaDe(site, new Date().toLocaleString("sv-SE").slice(0, 10)));
  cfg.addFilter("habitosHoje", (habitos, site) =>
    habitosDoDia(doDiario(site).habitos, habitos, new Date().toLocaleString("sv-SE").slice(0, 10)),
  );
  // Meu ano: os dias escritos (sem rascunhos), por quanto escrevi e por como me senti
  // Fotos: todas as fotos dos textos (menos rascunhos e trancados), por mês, as mais novas primeiro
  cfg.addFilter("fotosDoDiario", (posts) => {
    const meses = new Map();
    for (const p of posts) {
      if (onde(p) === "rascunho" || p.data.trancado === true) continue;
      const data = p.date.toISOString().slice(0, 10);
      for (const [, alt, src] of String(p.rawInput || "").matchAll(/!\[([^\]]*)\]\((\/fotos\/[^)\s]+)\)/g)) {
        if (AUDIO.test(src)) continue; // áudios não entram na galeria
        const mes = data.slice(0, 7);
        if (!meses.has(mes)) meses.set(mes, []);
        meses.get(mes).push({ src, alt, data, url: p.url, titulo: p.data.title || "" });
      }
    }
    return [...meses].map(([mes, fotos]) => ({ mes, fotos }));
  });
  cfg.addFilter("mapaDoAno", (posts) =>
    mapaDoAno(
      posts
        .filter((p) => onde(p) !== "rascunho")
        .map((p) => ({
          data: p.date.toISOString().slice(0, 10),
          palavras: p.data.trancado === true ? 0 : (String(p.rawInput || "").match(/[\p{L}\p{N}]+/gu) || []).length,
          humor: Array.isArray(p.data.humor) ? p.data.humor : [],
          url: p.url,
        })),
      new Date().toLocaleString("sv-SE").slice(0, 10),
    ),
  );
  // Estudos: provas, matérias, revisões e a semana (config/estudos.js)
  cfg.addGlobalData("BLOCOS", BLOCOS);
  cfg.addFilter("resumoDosEstudos", (itens, rotina) =>
    resumoDosEstudos(itens, new Date().toLocaleString("sv-SE").slice(0, 10), rotina),
  );
  // de 15/12 a 31/01, o diário lembra que a retrospectiva do ano está pronta
  cfg.addFilter("anoDaRetrospectiva", () => {
    const d = new Date();
    return d.getMonth() === 11 && d.getDate() >= 15 ? d.getFullYear() : d.getMonth() === 0 ? d.getFullYear() - 1 : "";
  });
  cfg.addFilter("ondeOuvir", ondeOuvir);
  cfg.addFilter("estilo", (site) => estilo(site) + cssDoDiario(site) + cssDasCategorias(site));
  cfg.addFilter("doDiario", doDiario); // as escolhas de Personalizar o diário, com os padrões
  cfg.addFilter("ideiaDoDia", (d) => ideiaDoDia(d));
  cfg.addFilter("formato", (l, f) =>
    l.filter((m) =>
      f === "filmes"
        ? m.formato !== "série"
        : f === "outros"
          ? !["Artista", "Podcast"].includes(m.formato)
          : m.formato === f,
    ),
  );
  cfg.addFilter("duracao", (s) =>
    s >= 3600
      ? `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`
      : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`,
  );
  cfg.addFilter("nivel", (n, f) =>
    n === "lido"
      ? "Já li"
      : n === "favorito" && (!f || f === "música" || f === "musicas")
        ? "Favorita"
        : n
          ? n[0].toUpperCase() + n.slice(1)
          : "",
  );
  cfg.addFilter("favoritos", (l) => l.filter((m) => m.nivel === "favorito"));
  cfg.addFilter("juntar", (l) => l.filter(Boolean).join(", "));
  cfg.addFilter("agendaGoogle", linkAgendaGoogle);
  cfg.addFilter("virgulas", (t) =>
    [
      ...new Set(
        String(t || "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    ].slice(0, 12),
  );
  // Web: os links "ver depois" guardados há mais de 30 dias
  cfg.addFilter("esquecidos", (itens) => {
    const limite = new Date(Date.now() - 30 * 864e5).toLocaleString("sv-SE").slice(0, 10);
    return itens.filter((i) => i.guardado && i.guardado <= limite).sort((a, b) => a.guardado.localeCompare(b.guardado));
  });
  // Discoteca (playlists) e Web (etiquetas): os grupos que eu escrevi em cada item, com os itens de cada um
  const grupos = (campo) => (itens) => {
    const m = new Map();
    for (const i of itens)
      for (const nome of String(i[campo] || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)) {
        const k = nome.toLowerCase();
        if (!m.has(k)) m.set(k, { nome, itens: [] });
        if (!m.get(k).itens.includes(i)) m.get(k).itens.push(i);
      }
    return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  };
  cfg.addFilter("playlists", grupos("playlists"));
  cfg.addFilter("paraVerJunto", (itens) => grupos("com")(itens.filter((i) => i.situacao !== "já vi")));
  cfg.addFilter("porEtiqueta", grupos("etiquetas"));
  cfg.addFilter("linhas", (t) =>
    String(t || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean),
  );
  cfg.addFilter("arquivo", (p) => p.split("/").pop());
  cfg.addFilter("lombada", lombada);
  cfg.addFilter("naEstante", naEstante);
  cfg.addFilter("sobrenome", (a) => a.split(",")[0].trim().split(/\s+/).pop());
  cfg.addFilter("estrelas", (n) => "★".repeat(+n) + "☆".repeat(5 - n));
  cfg.addFilter("dataISO", (d) => d.toISOString().slice(0, 10));
  cfg.addFilter("situacao", (livros, s) => livros.filter((l) => l.situacao === s));
  // itens guardados duas vezes (o mesmo filme em "Quero assistir" e "Já vi"): o aviso com o botão Juntar
  cfg.addFilter("repetidos", (itens, tipo) => repetidos(tipo, itens || []));
  cfg.addFilter("rascunhos", (l) => l.filter((p) => onde(p) === "rascunho"));
  cfg.addFilter("porMes", (l) => {
    const g = new Map(),
      nome = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
    for (const p of l) {
      const m = nome.format(p.date);
      g.set(m, [...(g.get(m) || []), p]);
    }
    return [...g];
  });
  // Páginas do diário (config/diario.js diz o que entra)
  const corpo = (p) => (p.data.trancado === true ? "🔒 Texto trancado." : p.rawInput || "");
  const onde = (p) => ondeFica(p.data, corpo(p));
  cfg.addFilter("onde", onde);
  cfg.addFilter("foraRascunhos", (l) => l.filter((p) => onde(p) !== "rascunho"));
  cfg.addFilter("paginas", (l) => l.filter((p) => onde(p) === "pagina"));
  const resumo = (p, n) => {
    const t = corpo(p)
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/^\s*(#+|>|[-*]|\d+\.)\s+/gm, "")
      .replace(/[*_`\\]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t;
  };
  cfg.addFilter("pagina", (l, url) => l.find((p) => p.url === url));
  cfg.addFilter("resumo", resumo);
  cfg.addFilter("nomeDaPagina", (p) => p.data.title || resumo(p, 45) || "Foto");
  // A lista vem do mais novo para o mais antigo; a página 1 é a mais antiga.
  cfg.addFilter("vizinhas", (l, url) => {
    const i = l.findIndex((p) => p.url === url);
    return { numero: l.length - i, antes: l[i + 1], depois: l[i - 1] };
  });
  // O que foi escrito neste mesmo dia, há 1 mês, há 6 meses ou em outros anos
  cfg.addFilter("nesteDia", (l) => {
    const [ano, mes, dia] = new Date().toLocaleDateString("sv-SE").split("-").map(Number);
    return l.flatMap((p) => {
      const d = p.date;
      if (d.getUTCDate() !== dia || onde(p) === "rascunho") return [];
      const meses = (ano - d.getUTCFullYear()) * 12 + mes - 1 - d.getUTCMonth(),
        anos = meses / 12;
      if (meses < 1 || (meses !== 1 && meses !== 6 && meses % 12)) return [];
      return [
        {
          p,
          ha: meses < 12 ? (meses === 1 ? "Há um mês" : "Há 6 meses") : anos === 1 ? "Há um ano" : `Há ${anos} anos`,
        },
      ];
    });
  });
  // quanto cada meta já andou (config/metas.js); os textos vêm da coleção dos posts
  const progressoDe = (m, livros, filmes, posts) =>
    progresso(m, {
      livros,
      filmes,
      textos: (posts || []).map((p) => ({ data: p.date.toISOString().slice(0, 10), onde: p.data.onde })),
    });
  cfg.addFilter("progressoMeta", progressoDe);
  // o gráfico de cada meta: os pontos viram um desenho (SVG) com a linha do que já andou
  cfg.addFilter("graficoMeta", (m, livros, filmes, posts) => {
    const l = linhaDoTempo(m, {
      livros,
      filmes,
      textos: (posts || []).map((p) => ({ data: p.date.toISOString().slice(0, 10), onde: p.data.onde })),
    });
    if (!l) return "";
    const L = 300,
      A = 80,
      n = l.pontos.length - 1,
      xy = l.pontos.map((p, i) => [(i / n) * L, A - (p.feito / l.alvo) * (A - 4) - 2]);
    const linha = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    const nome = (d) =>
      l.porMes
        ? new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" }).format(new Date(d)).replace(".", "")
        : d.slice(8, 10) + "/" + d.slice(5, 7);
    return `<figure class="grafico-meta"><svg viewBox="0 0 ${L} ${A}" preserveAspectRatio="none" role="img" aria-label="Como a meta andou: de ${l.pontos[0].feito} para ${l.pontos[n].feito} de ${l.alvo}"><line x1="0" x2="${L}" y1="2" y2="2" class="alvo"/><polygon points="0,${A} ${linha} ${L},${A}" class="area"/><polyline points="${linha}" class="linha"/></svg><figcaption><span>${nome(l.pontos[0].data)}</span><span>Como andou</span><span>${nome(l.pontos[n].data)}</span></figcaption></figure>`;
  });
  // Personalizar > cada parte: nomes, ordem e o que mostrar (config/personalizar.js)
  cfg.addFilter("daCategoria", (site, tipo) => daCategoria(site, tipo));
  // Discoteca: ordenar(..., niveis). Metas: ordenar(..., livros, filmes, posts), para saber o quanto andou.
  cfg.addFilter("ordenar", (lista, tipo, site, a, b, c) => {
    const extra = tipo === "musicas" ? { niveis: a } : {};
    if (tipo === "metas")
      extra.pct = (m) => {
        const p = progressoDe(m, a, b, c);
        return p && p.alvo ? p.feito / p.alvo : null;
      };
    return ordenar(lista, tipo, site, extra);
  });
  cfg.addFilter("sugestoesMetas", () => sugestoes());
  // as metas marcadas para o topo do diário que ainda não terminaram (no máximo 2, as mais novas)
  cfg.addFilter("metasNoTopo", (metas) =>
    (metas || []).filter((m) => m.inicio && m.situacao !== "concluída").slice(0, 2),
  );
  cfg.addFilter("textoMes", (t) => {
    const s = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(t));
    return s[0].toUpperCase() + s.slice(1);
  });
  cfg.addFilter("textoData", (t) =>
    new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(t)),
  );

  return { pathPrefix: "/blog/", markdownTemplateEngine: false, htmlTemplateEngine: "njk" };
}
