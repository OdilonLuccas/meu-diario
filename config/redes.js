// Reconhece de que site é um link e como mostrar dentro do blog (página Web).
// "ver" é o endereço para embutir; sem ele, o link abre em outra aba. "em" é o formato da janela.
const pedaco = (u, n) => u.pathname.split("/").filter(Boolean)[n] || "";
const ID = /^[\w-]{5,40}$/;

const REDES = [
  {
    nome: "YouTube",
    site: /(^|\.)(youtube\.com|youtu\.be)$/,
    achar(u) {
      const curto = pedaco(u, 0) === "shorts",
        id = u.hostname.endsWith("youtu.be")
          ? pedaco(u, 0)
          : ["shorts", "live", "embed"].includes(pedaco(u, 0))
            ? pedaco(u, 1)
            : u.searchParams.get("v") || "";
      if (!ID.test(id)) return;
      const inicio = parseInt(u.searchParams.get("t") || u.searchParams.get("start") || "0", 10);
      return {
        em: curto ? "pe" : "video",
        ver: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1${inicio ? `&start=${inicio}` : ""}`,
      };
    },
  },
  {
    nome: "Instagram",
    site: /(^|\.)instagram\.com$/,
    achar(u) {
      const m = u.pathname.match(/\/(p|reels?|tv)\/([\w-]{5,40})/);
      return m && { em: "post", ver: `https://www.instagram.com/p/${m[2]}/embed` };
    },
  },
  {
    nome: "Reddit",
    site: /(^|\.)(reddit\.com|redd\.it)$/,
    achar(u) {
      const m = u.pathname.match(/^\/(?:r|user)\/[\w-]+\/comments\/\w+(?:\/[^/]*)?/);
      return m && { em: "post", ver: `https://embed.reddit.com${m[0]}/` };
    },
  },
  {
    nome: "TikTok",
    site: /(^|\.)tiktok\.com$/,
    achar(u) {
      const m = u.pathname.match(/\/video\/(\d{8,25})/);
      return m && { em: "pe", ver: `https://www.tiktok.com/embed/v2/${m[1]}` };
    },
  },
  {
    nome: "X",
    site: /^(www\.|mobile\.)?(x|twitter)\.com$/,
    achar(u) {
      const m = u.pathname.match(/\/status\/(\d{5,25})/);
      return m && { em: "post", ver: `https://platform.twitter.com/embed/Tweet.html?id=${m[1]}` };
    },
  },
  {
    nome: "Vimeo",
    site: /(^|\.)vimeo\.com$/,
    achar(u) {
      const m = u.pathname.match(/\/(\d{5,15})/);
      return m && { em: "video", ver: `https://player.vimeo.com/video/${m[1]}?autoplay=1` };
    },
  },
  {
    nome: "Spotify",
    site: /^open\.spotify\.com$/,
    achar(u) {
      const m = u.pathname.match(/\/(track|album|playlist|episode|show|artist)\/(\w{10,30})/);
      return m && { em: "som", ver: `https://open.spotify.com/embed/${m[1]}/${m[2]}` };
    },
  },
];

const OUTROS = "Outros sites";
// As fontes que existem na lista, da mais usada para a menos usada: [["YouTube", 3], ...]
export function fontes(lista) {
  const n = new Map();
  for (const i of lista) {
    const { fonte } = rede(i.link);
    n.set(fonte, (n.get(fonte) || 0) + 1);
  }
  return [...n].sort((a, b) => (a[0] === OUTROS) - (b[0] === OUTROS) || b[1] - a[1]);
}

export function rede(link) {
  let u;
  try {
    u = new URL(link);
  } catch {
    return { nome: "Link", fonte: OUTROS, em: "" };
  }
  const r = REDES.find((x) => x.site.test(u.hostname));
  return { nome: r?.nome || u.hostname.replace(/^www\./, ""), fonte: r?.nome || OUTROS, em: "", ...r?.achar(u) };
}
