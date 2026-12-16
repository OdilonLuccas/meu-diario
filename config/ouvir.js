// Onde ouvir a música completa. Spotify e YouTube Music abrem a busca já preenchida.
export const SERVICOS = {
  apple: { nome: "Apple Music" },
  spotify: { nome: "Spotify" },
  youtube: { nome: "YouTube Music" },
};
export function ondeOuvir(m, preferido) {
  const q = encodeURIComponent([m.titulo, m.formato === "Artista" ? "" : m.artista].filter(Boolean).join(" "));
  const daApple = /^https:\/\/(music|podcasts)\.apple\.com\//.test(m.link || "");
  const pod = m.formato === "Podcast";
  const url = {
    apple: daApple ? m.link : `https://${pod ? "podcasts" : "music"}.apple.com/br/search?term=${q}`,
    spotify: `https://open.spotify.com/search/${q}`,
    youtube: `https://music.youtube.com/search?q=${q}`,
  };
  const p = Object.hasOwn(SERVICOS, preferido || "") ? preferido : "apple";
  const lista = [p, ...Object.keys(SERVICOS).filter((k) => k !== p)].map((k) => ({
    nome: pod && k === "apple" ? "Apple Podcasts" : SERVICOS[k].nome,
    url: url[k],
  }));
  return m.link && !daApple ? [...lista, { nome: "Meu link", url: m.link }] : lista;
}
