import { ondeFica, soAqui } from "./config/diario.js";
import { HtmlBasePlugin } from "@11ty/eleventy";
import { estilo, lombada } from "./config/aparencia.js";
import { ICONE } from "./config/icone.js";
import { CABECA_APP } from "./painel/app.js";
import { menu } from "./config/menu.js";
import { ENDERECO } from "./config/endereco.js";
import { fontes, rede } from "./config/redes.js";
import { retrospectiva } from "./config/retrospectiva.js";
import { progresso, sugestoes } from "./config/metas.js";
import { horas } from "./config/tempo-redes.js";
import { cssDasCategorias, cssDoDiario, daCategoria, doDiario, ideiaDoDia, ordenar } from "./config/personalizar.js";
import { ondeOuvir } from "./config/ouvir.js";

// Mais novo primeiro. O nome do arquivo guarda a hora; sem hora, fica como o primeiro do dia.
const ordem = (p) => p.date.toISOString().slice(0, 10) + (p.fileSlug.match(/^(\d{6})(-|$)/)?.[1] || "000000");

export default function (cfg) {
  cfg.addPlugin(HtmlBasePlugin);
  for (const d of ["README.md", "docs", "app", "_previa", "_previa-nova", "lixeira", "fotos", "pessoas"])
    cfg.ignores.add(d); // não viram páginas
  cfg.addPassthroughCopy("css");
  cfg.amendLibrary("md", (md) => md.set({ breaks: true })); // Enter quebra a linha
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

  cfg.addCollection("posts", (c) => c.getFilteredByGlob("posts/*.md").sort((a, b) => ordem(b).localeCompare(ordem(a))));
  cfg.addFilter("dataBR", (d) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(d));
  cfg.addFilter("parte", (d, p) =>
    new Intl.DateTimeFormat("pt-BR", { [p]: p === "day" || p === "year" ? "numeric" : "long", timeZone: "UTC" }).format(
      d,
    ),
  );
  cfg.addPassthroughCopy("capas/*.{jpg,png,webp}");
  cfg.addPassthroughCopy("js");
  cfg.addFilter("menu", menu);
  cfg.addNunjucksGlobal("ICONE", ICONE);
  cfg.addNunjucksGlobal("CABECA_APP", CABECA_APP);
  cfg.addNunjucksGlobal("PAINEL", ENDERECO + "/painel"); // usado nos botões de edição
  if (process.env.BLOG_PREVIA !== "1") cfg.addPassthroughCopy("fotos/*.jpg"); // aqui o painel mostra direto da pasta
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
  cfg.addFilter("arquivo", (p) => p.split("/").pop());
  cfg.addFilter("lombada", lombada);
  cfg.addFilter("sobrenome", (a) => a.split(",")[0].trim().split(/\s+/).pop());
  cfg.addFilter("estrelas", (n) => "★".repeat(+n) + "☆".repeat(5 - n));
  cfg.addFilter("dataISO", (d) => d.toISOString().slice(0, 10));
  cfg.addFilter("situacao", (livros, s) => livros.filter((l) => l.situacao === s));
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
  const corpo = (p) => p.rawInput || "";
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
  cfg.addFilter("textoData", (t) =>
    new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(t)),
  );

  return { pathPrefix: "/blog/", markdownTemplateEngine: false, htmlTemplateEngine: "njk" };
}
