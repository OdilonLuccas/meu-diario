// Novidades: o que mudou em cada versão, com imagens e animações (pasta novidades/ do programa).
// novidades/novidades.json: [{ versao: "0.20", data, titulo, destaques: [{ titulo, texto, midia: "0.20/x.webm", descricao }] }]
// Aparecem na página Novidades, na janela que abre depois de atualizar e no aviso de versão nova.
import fs from "node:fs";
import path from "node:path";

export const NOME_MIDIA = /^\d{1,4}\.\d{1,4}(\.\d{1,4})?\/[\w-]{1,60}\.(webm|mp4|webp|png|jpg|gif)$/;
export const TIPO_MIDIA = {
  ".webm": "video/webm",
  ".mp4": "video/mp4",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".gif": "image/gif",
};
// "v0.20" ou "0.20.1" → "0.20.0" / "0.20.1"
export const versaoDaEtiqueta = (t) => {
  const m = /^v?(\d{1,4})\.(\d{1,4})(?:\.(\d{1,4}))?$/.exec(String(t || ""));
  return m ? `${m[1]}.${m[2]}.${m[3] || 0}` : null;
};
export const daVersao = (lista, versao) =>
  (Array.isArray(lista) ? lista : []).find((n) => versaoDaEtiqueta(n?.versao) === versao) || null;

// Confere o formato, para não mostrar nada estranho (as Novidades da próxima versão vêm da internet)
export function limparNovidade(n) {
  if (!n || typeof n !== "object" || !versaoDaEtiqueta(n.versao)) return null;
  const t = (x, max) => (typeof x === "string" ? x.slice(0, max) : "");
  return {
    versao: t(n.versao, 12),
    data: t(n.data, 40),
    titulo: t(n.titulo, 160),
    destaques: (Array.isArray(n.destaques) ? n.destaques : []).slice(0, 12).map((d) => ({
      titulo: t(d?.titulo, 120),
      texto: t(d?.texto, 600),
      midia: NOME_MIDIA.test(d?.midia || "") ? d.midia : "",
      descricao: t(d?.descricao, 200),
    })),
  };
}

// As Novidades do programa instalado, da versão mais nova para a mais antiga
export function lerNovidades(codigo) {
  try {
    const lista = JSON.parse(fs.readFileSync(path.join(codigo, "novidades", "novidades.json"), "utf8"));
    return lista.map(limparNovidade).filter(Boolean);
  } catch {
    return [];
  }
}

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Uma imagem ou animação (as animações são vídeos curtos, sem som, que se repetem como um GIF)
function midia(d, base) {
  if (!d.midia) return "";
  const src = esc(base + d.midia),
    alt = esc(d.descricao || d.titulo);
  return /\.(webm|mp4)$/.test(d.midia)
    ? `<video class="midia" src="${src}" autoplay loop muted playsinline preload="metadata" aria-label="${alt}"></video>`
    : `<img class="midia" src="${src}" alt="${alt}" loading="lazy">`;
}
// base: onde ficam as imagens ("/blog/novidades/midia/" no programa; a pasta guardada, para a próxima versão)
export function htmlNovidade(n, base) {
  return `<article class="novidade" data-versao="${esc(n.versao)}" id="v${esc(n.versao.replace(/\./g, "-"))}">
<header><h2>Versão ${esc(n.versao)}</h2>${n.data ? `<p class="data">${esc(n.data)}</p>` : ""}${n.titulo ? `<p class="resumo">${esc(n.titulo)}</p>` : ""}</header>
<ul class="destaques">${n.destaques
    .map(
      (d) =>
        `<li${d.midia ? "" : ' class="sem-midia"'}>${midia(d, base)}<div><h3>${esc(d.titulo)}</h3><p>${esc(d.texto)}</p></div></li>`,
    )
    .join("")}</ul></article>`;
}
