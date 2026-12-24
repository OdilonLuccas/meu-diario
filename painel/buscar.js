// Procura e baixa capas em serviços públicos. Só é chamado quando se clica em "Procurar capa".
import fs from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { randomUUID } from "node:crypto";

const DONOS = [
  /^[\w-]+\.mzstatic\.com$/,
  /^covers\.openlibrary\.org$/,
  /^(cdn-images|e-cdns-images)\.dzcdn\.net$/,
  /^([\w-]+\.)*archive\.org$/,
  /^(upload|thumb)\.wikimedia\.org$/,
  /^static\.tvmaze\.com$/,
];
const EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const cab = { "User-Agent": "blog-pessoal/1.0" };

net.setDefaultAutoSelectFamilyAttemptTimeout?.(2000); // o padrão desiste rápido demais em conexões lentas
// Uma falha de conexão ganha uma segunda chance.
const pega = (u, op, ms) => {
  const vai = () => fetch(u, { ...op, headers: cab, signal: AbortSignal.timeout(ms) });
  return vai().catch(() => vai());
};
const ate = (p, ms) => Promise.race([p, new Promise((ok) => setTimeout(ok, ms, []))]); // não espera quem demora

async function json(base, params) {
  const r = await pega(`${base}?${new URLSearchParams(params)}`, {}, 8000);
  if (!r.ok) throw Object.assign(new Error(`${base}: ${r.status}`), { status: r.status });
  return r.json();
}
const ENT = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&amp;": "&", "&nbsp;": " " };
const limpa = (h) =>
  String(h || "")
    .replace(/<br\s*\/?>|<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, n) => {
      const k = Number(/^x/i.test(n) ? "0" + n : n);
      return k > 0 && k < 0x110000 ? String.fromCodePoint(k) : "";
    })
    .replace(/\u00a0/g, " ")
    .replace(/&\w+;/g, (e) => ENT[e] ?? e)
    .replace(/\n{2,}/g, "\n")
    .trim();
const curto = (t, n = 600) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n)) + "…");
export const AUDIO = /^https:\/\/audio-ssl\.itunes\.apple\.com\/[\w\-./%]+$/;
const apple = async (q, media, entity) =>
  (
    await json("https://itunes.apple.com/search", {
      term: q,
      media,
      country: "br",
      limit: 10,
      ...(entity && { entity }),
    })
  ).results
    .filter((i) => i.artworkUrl100)
    .map((i) => ({
      titulo: i.trackName || i.collectionName,
      autor: i.artistName,
      ano: i.releaseDate?.slice(0, 4),
      genero: i.primaryGenreName,
      resumo: curto(limpa(i.description)),
      previa: AUDIO.test(i.previewUrl || "") ? i.previewUrl : "",
      link: media !== "ebook" ? i.trackViewUrl || i.collectionViewUrl : "",
      ref: entity === "album" || entity === "podcast" ? i.collectionId : "",
      img: i.artworkUrl100.replace("100x100bb", "600x600bb"),
    }));
const openLibrary = async (q) =>
  (await json("https://openlibrary.org/search.json", { q, limit: 8, fields: "title,author_name,cover_i" })).docs
    .filter((d) => d.cover_i)
    .map((d) => ({
      titulo: d.title,
      autor: d.author_name?.[0],
      img: `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`,
    }));
async function wikipedia(q, lingua, palavra, filtro = /film|movie|anima|document|telev|série/i) {
  const d = await json(`https://${lingua}.wikipedia.org/w/api.php`, {
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `${q} ${palavra}`,
    gsrlimit: 8,
    prop: "pageimages|description|extracts",
    exintro: 1,
    explaintext: 1,
    exlimit: 8,
    piprop: "thumbnail",
    pithumbsize: 500,
    pilicense: "any",
  });
  return Object.values(d.query?.pages || {})
    .sort((a, b) => a.index - b.index)
    .filter((p) => p.thumbnail && filtro.test(`${p.title} ${p.description || ""}`))
    .map((p) => ({
      titulo: p.title.replace(/ \((filme|film|video game|jogo eletrônico|jogo)[^)]*\)/, ""),
      ano: `${p.title} ${p.description || ""}`.match(/\b(19|20)\d\d\b/)?.[0],
      resumo: p.extract ? curto(p.extract.trim()) + " (Fonte: Wikipédia)" : "",
      img: p.thumbnail.source,
    }));
}

const tvmaze = async (q) =>
  (await json("https://api.tvmaze.com/search/shows", { q }))
    .map((x) => x.show)
    .filter((s) => s.image)
    .map((s) => ({
      titulo: s.name,
      ref: String(s.id),
      ano: s.premiered?.slice(0, 4),
      resumo: s.summary ? curto(limpa(s.summary)) + " (Em inglês. Fonte: TVmaze)" : "",
      img: s.image.medium.replace("medium_portrait", "original_untouched"),
    }));
// O TVmaze tem os cartazes; a Wikipédia tem o nome usado no Brasil e o resumo em português.
async function series(q) {
  const wiki = json("https://pt.wikipedia.org/w/api.php", {
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `${q} série de televisão`,
    gsrlimit: 5,
    prop: "description|extracts|langlinks",
    exintro: 1,
    explaintext: 1,
    exlimit: 5,
    lllang: "en",
    lllimit: 10,
  })
    .then((d) =>
      Object.values(d.query?.pages || {})
        .sort((a, b) => a.index - b.index)
        .find(
          (p) =>
            /s[ée]rie|seriado|telenovela|novela|anime|sitcom|programa/i.test(p.description || "") &&
            !/epis[óo]dio|lista|temporada|personagem/i.test(`${p.title} ${p.description}`),
        ),
    )
    .catch(() => null);
  const [p, lista] = await Promise.all([wiki, tvmaze(q)]);
  if (!p) return lista;
  const nome = p.title.replace(/ \([^)]*\)/, ""),
    outro = p.langlinks?.[0]?.["*"]?.replace(/ \([^)]*\)/, "") || nome;
  const igual = (i) => [norma(nome), norma(outro)].includes(norma(i.titulo));
  let certo = lista.find(igual);
  if (!certo) certo = (await tvmaze(outro).catch(() => [])).find(igual);
  if (!certo) return lista;
  return [
    { ...certo, titulo: nome, resumo: p.extract ? curto(p.extract.trim()) + " (Fonte: Wikipédia)" : certo.resumo },
    ...lista.filter((i) => i.img !== certo.img),
  ];
}

const norma = (t) =>
  String(t || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const deezer = async (q) =>
  (await json("https://api.deezer.com/search/artist", { q, limit: 8 })).data
    .filter((a) => a.picture_xl && !a.picture_xl.includes("/artist//"))
    .map((a) => ({ titulo: a.name, ref: a.id, img: a.picture_xl.replace("1000x1000", "800x800") }));

// Séries "assistindo": há episódio novo depois do que eu parei? (TVmaze; envia só o nome ou o número da série)
export async function episodiosNovos(serie, hoje) {
  const id = /^\d{1,9}$/.test(serie.tvmaze || "")
    ? serie.tvmaze
    : String((await json("https://api.tvmaze.com/singlesearch/shows", { q: serie.titulo })).id || "");
  if (!id) return null;
  const eps = await json(`https://api.tvmaze.com/shows/${id}/episodes`, {});
  const t = +serie.temporada || 1,
    e = +serie.episodio || 0;
  const novos = eps.filter(
    (x) => x.airdate && x.airdate <= hoje && x.number && (x.season > t || (x.season === t && x.number > e)),
  );
  return {
    tvmaze: id,
    novos: novos.length
      ? { quantos: novos.length, primeiro: `T${novos[0].season} E${novos[0].number}`, data: novos.at(-1).airdate }
      : null,
  };
}

export async function buscar(tipo, q, formato) {
  const fontes = {
    livros: () => [apple(q, "ebook"), ate(openLibrary(q), 3500)],
    filmes: () => (formato === "série" ? [series(q)] : [wikipedia(q, "pt", "filme"), wikipedia(q, "en", "film")]),
    jogos: () => [wikipedia(q, "en", "video game", /game|jogo/i), wikipedia(q, "pt", "jogo eletrônico", /jogo|game/i)],
    musicas: () => [
      formato === "Artista"
        ? deezer(q)
        : formato === "Podcast"
          ? apple(q, "podcast", "podcast")
          : formato === "CD"
            ? apple(q, "music", "album")
            : apple(q, "music", "song"),
    ],
  }[tipo];
  if (!fontes) throw new Error("Busca inválida");
  const r = await Promise.allSettled(fontes());
  if (r.every((x) => x.status === "rejected")) throw r[0].reason;
  const vistos = new Set();
  return r
    .flatMap((x) => x.value || [])
    .filter((i) => !vistos.has(i.img) && vistos.add(i.img))
    .slice(0, 14);
}

// Imagens já vistas na busca ficam na memória, para não baixar de novo ao salvar.
const vistas = new Map();
const faixa = (i) => ({
  nome: i.trackName,
  previa: AUDIO.test(i.previewUrl || "") ? i.previewUrl : "",
  seg: Math.round((i.trackTimeMillis || 0) / 1000),
});
export async function faixas(id) {
  const r = await json("https://itunes.apple.com/lookup", { id, entity: "song", country: "br", limit: 100 });
  return { faixas: r.results.filter((i) => i.wrapperType === "track").map(faixa) };
}
// Episódios completos, tocados direto de onde o podcast os publica.
export async function episodios(id) {
  const r = await json("https://itunes.apple.com/lookup", { id, entity: "podcastEpisode", country: "br", limit: 20 });
  return {
    faixas: r.results
      .filter((i) => i.wrapperType === "podcastEpisode")
      .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
      .slice(0, 12)
      .map((i) => ({
        nome: i.trackName,
        previa: /^https:\/\/[^\s"'<>]+$/.test(i.episodeUrl || "") ? i.episodeUrl : "",
        seg: Math.round((i.trackTimeMillis || 0) / 1000),
        data: i.releaseDate.slice(0, 10),
      })),
  };
}
export async function maisOuvidas(nome) {
  const r = await json("https://itunes.apple.com/search", {
    term: nome,
    media: "music",
    entity: "song",
    attribute: "artistTerm",
    country: "br",
    limit: 25,
  });
  const dele = r.results.filter((i) => norma(i.artistName) === norma(nome)),
    vistos = new Set();
  const unicas = dele.filter((i) => {
    const k = norma(i.trackName)
      .replace(/[([-].*/, "")
      .trim();
    return !vistos.has(k) && vistos.add(k);
  });
  const aoVivo = (i) => /\b(live|ao vivo|acoustic|remix|karaoke)\b/i.test(`${i.trackName} ${i.collectionName}`);
  unicas.sort((a, b) => aoVivo(a) - aoVivo(b)); // gravações de estúdio primeiro
  return {
    faixas: unicas.slice(0, 8).map(faixa),
    genero: dele[0]?.primaryGenreName || "",
    link: dele[0]?.artistViewUrl || "",
  };
}

export async function baixar(endereco) {
  if (!vistas.has(endereco)) {
    if (vistas.size >= 60) vistas.delete(vistas.keys().next().value);
    vistas.set(endereco, puxar(endereco));
    vistas.get(endereco).catch(() => vistas.delete(endereco));
  }
  return vistas.get(endereco);
}
async function puxar(endereco) {
  let u = new URL(endereco);
  for (let i = 0; i < 5; i++) {
    // confere cada redirecionamento
    if (u.protocol !== "https:" || u.port || !DONOS.some((d) => d.test(u.hostname)))
      throw new Error("Endereço de imagem não permitido");
    const r = await pega(u, { redirect: "manual" }, 15000);
    if (r.status >= 300 && r.status < 400) {
      u = new URL(r.headers.get("location"), u);
      continue;
    }
    const tipo = r.headers.get("content-type")?.split(";")[0];
    if (!r.ok || !EXT[tipo]) throw new Error(`Imagem indisponível: ${r.status} ${tipo}`);
    const partes = [];
    let n = 0;
    for await (const p of r.body) {
      if ((n += p.length) > 6e6) throw new Error("Imagem grande demais");
      partes.push(p);
    }
    return { tipo, dados: Buffer.concat(partes) };
  }
  throw new Error("Redirecionamentos demais");
}
export async function guardar(endereco, pasta) {
  const { tipo, dados } = await baixar(endereco),
    nome = randomUUID() + EXT[tipo];
  await fs.mkdir(pasta, { recursive: true });
  await fs.writeFile(path.join(pasta, nome), dados);
  return nome;
}
