// Descobre o título e a imagem de um link guardado na página Web.
import { randomUUID } from "node:crypto";
import dns from "node:dns/promises";
import fs from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { rede } from "../config/redes.js";

const EXT = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
// Endereços de dentro da casa e deste computador: um link não pode levar o blog até eles.
const DENTRO = new net.BlockList();
for (const [ip, n] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
  ["224.0.0.0", 3],
])
  DENTRO.addSubnet(ip, n, "ipv4");
const publico = ({ address, family }) =>
  family === 4 ? !DENTRO.check(address, "ipv4") : /^[23]/.test(address) && !/^2002:/i.test(address);

async function puxa(endereco, limite, aceita) {
  let u = new URL(endereco);
  for (let i = 0; i < 5; i++) {
    if (!/^https?:$/.test(u.protocol) || u.port) throw new Error("Endereço não permitido");
    const ips = await dns.lookup(u.hostname.replace(/^\[|\]$/g, ""), { all: true });
    if (!ips.length || !ips.every(publico)) throw new Error("Endereço de dentro da rede");
    const r = await fetch(u, {
      redirect: "manual",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; meu-diario/1.0)", "Accept-Language": "pt-BR,pt;q=0.9" },
      signal: AbortSignal.timeout(8000),
    });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      u = new URL(r.headers.get("location"), u);
      continue;
    }
    const tipo = (r.headers.get("content-type") || "").split(";")[0].trim();
    if (!r.ok || !aceita(tipo)) throw new Error(`${u.hostname}: ${r.status} ${tipo}`);
    const partes = [];
    let n = 0;
    for await (const p of r.body) {
      partes.push(p);
      if ((n += p.length) > limite) {
        if (EXT[tipo]) throw new Error("Imagem grande demais");
        break; // numa página, o começo já basta
      }
    }
    return { tipo, dados: Buffer.concat(partes), url: u };
  }
  throw new Error("Redirecionamentos demais");
}

const SINAIS = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const texto = (t) =>
  String(t || "")
    .replace(/&#(x[\da-f]{1,6}|\d{1,7});/gi, (_, n) => {
      const k = Number(/^x/i.test(n) ? "0" + n : n);
      return k > 0 && k < 0x110000 ? String.fromCodePoint(k) : "";
    })
    .replace(/&(\w+);/g, (e, n) => SINAIS[n] ?? e)
    .replace(/\s+/g, " ")
    .trim();

// Serviços que respondem com os dados prontos
const PRONTOS = {
  YouTube: "https://www.youtube.com/oembed?format=json&url=",
  TikTok: "https://www.tiktok.com/oembed?url=",
  Vimeo: "https://vimeo.com/api/oembed.json?url=",
  Spotify: "https://open.spotify.com/oembed?url=",
  Reddit: "https://www.reddit.com/oembed?url=",
};
async function perguntar(link, nome) {
  if (PRONTOS[nome]) {
    const r = await puxa(PRONTOS[nome] + encodeURIComponent(link), 2e5, (t) => /json/.test(t)),
      d = JSON.parse(r.dados.toString("utf8"));
    return { titulo: texto(d.title), autor: texto(d.author_name), img: d.thumbnail_url };
  }
  const r = await puxa(link, 6e5, (t) => /html/.test(t)),
    h = r.dados.toString("utf8"),
    metas = {};
  for (const [tag] of h.matchAll(/<meta\s[^>]*>/gi)) {
    const a = Object.fromEntries(
      [...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1].toLowerCase(), m[2] ?? m[3]]),
    );
    const nome = (a.property || a.name || "").toLowerCase();
    if (nome && a.content) metas[nome] ??= a.content;
  }
  const img = texto(metas["og:image"] || metas["twitter:image"]);
  return {
    titulo: texto(metas["og:title"] || h.match(/<title[^>]*>([^<]*)/i)?.[1]),
    autor: "",
    resumo: texto(metas["og:description"] || metas.description),
    img: img && new URL(img, r.url).href,
  };
}

// Sem resposta do site, o próprio endereço costuma dizer do que se trata.
function peloEndereco(link, nome) {
  const u = new URL(link),
    p = u.pathname.split("/").filter(Boolean);
  if (nome === "Reddit" && p[4]) return p[4].replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  if (nome === "Instagram") return /reel/.test(u.pathname) ? "Reel do Instagram" : "Post do Instagram";
  if (nome === "X") return p[0] ? `Post de @${p[0]}` : "Post do X";
  if (nome === "TikTok") return p[0]?.startsWith("@") ? `Vídeo de ${p[0]}` : "Vídeo do TikTok";
  return nome;
}

// Completa o item antes de guardar. Nunca impede de salvar.
export async function completarLink(item, antigo, capas) {
  const novo = item.link !== antigo?.link,
    { nome } = rede(item.link);
  if (!novo) Object.assign(item, { autor: antigo.autor, capa: antigo.capa, resumo: antigo.resumo });
  if (novo) {
    const d = await perguntar(item.link, nome).catch((e) => console.error("Web:", e.message));
    if (d?.autor) item.autor = d.autor.slice(0, 120);
    if (d?.resumo) item.resumo = d.resumo.slice(0, 400);
    if (!item.titulo || item.titulo === antigo?.titulo) item.titulo = d?.titulo?.slice(0, 200) || "";
    const i = d?.img && (await puxa(d.img, 6e6, (t) => EXT[t]).catch((e) => console.error("Web:", e.message)));
    if (i) {
      item.capa = randomUUID() + EXT[i.tipo];
      await fs.mkdir(capas, { recursive: true });
      await fs.writeFile(path.join(capas, item.capa), i.dados);
    }
  }
  item.titulo ||= peloEndereco(item.link, nome);
  for (const k of ["autor", "capa", "resumo"]) if (!item[k]) delete item[k];
}
