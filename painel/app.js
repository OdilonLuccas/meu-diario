// Os arquivos do aplicativo (pasta app): ícone, ficha de instalação e o aviso de "sem ligação".
// Abrem sem entrar, porque o navegador busca alguns deles antes da senha. Nenhum tem dado do diário.
import fs from "node:fs/promises";
import path from "node:path";
import { CODIGO } from "./comum.js";

const TIPOS = {
  ".webmanifest": "application/manifest+json",
  ".js": "text/javascript; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};
const ARQUIVOS = new Set([
  "manifest.webmanifest",
  "sw.js",
  "sem-ligacao.html",
  "nuvem.js",
  "icone.svg",
  "icone-192.png",
  "icone-512.png",
  "icone-mascara.png",
]);

// /sw.js fica na raiz para valer no blog inteiro; o resto em /app/ (ou /blog/app/, como as páginas apontam).
export function arquivoDoApp(caminho) {
  if (caminho === "/sw.js") return "sw.js";
  const m = /^(?:\/blog)?\/app\/([a-z0-9.-]+)$/.exec(caminho);
  return m && ARQUIVOS.has(m[1]) ? m[1] : null;
}

export async function entregaApp(nome, res) {
  const corpo = await fs.readFile(path.join(CODIGO, "app", nome));
  res
    .writeHead(200, {
      "Content-Type": TIPOS[path.extname(nome)],
      "Cache-Control": nome === "sw.js" || nome.endsWith(".webmanifest") ? "no-cache" : "max-age=86400",
      "X-Content-Type-Options": "nosniff",
    })
    .end(corpo);
}

// O que vai no <head> de cada página para o navegador oferecer "Instalar".
export const CABECA_APP =
  '<link rel="manifest" href="/app/manifest.webmanifest"><meta name="theme-color" content="#1f6f5c">' +
  '<link rel="apple-touch-icon" href="/app/icone-192.png">' +
  '<script>if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{})</script>';
