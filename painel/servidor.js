// Liga o blog neste computador: mostra as páginas e recebe o que é salvo. Só responde aqui (127.0.0.1).
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import MarkdownIt from "markdown-it";
import { ENDERECO, NOME, PORTA } from "../config/endereco.js";
import { baixar, buscar } from "./buscar.js";
import { erro, esc, RAIZ } from "./comum.js";
import { apagar, salvar, salvarAparencia, salvarLeitura } from "./dados.js";
import { montar, naFila, PREVIA } from "./montar.js";
import { naPagina } from "./na-pagina.js";
import { paginaAparencia } from "./tela-aparencia.js";
import { casca, pagina, paginaLista } from "./telas.js";
import { NA_PAGINA, TEM_CAPA, TIPOS } from "./tipos.js";

const HOSTS = [`${NOME}:${PORTA}`, `localhost:${PORTA}`, `127.0.0.1:${PORTA}`];
// Arquivos que as telas do painel pedem ao navegador.
const SCRIPTS = {
  "aparencia.js": "config/aparencia.js",
  "aparencia-ao-vivo.js": "painel/navegador/aparencia-ao-vivo.js",
  "editor.js": "painel/navegador/editor.js",
};
const md = new MarkdownIt({ html: true, breaks: true });
const MIME = {
  ".js": "text/javascript; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

async function lerCorpo(req) {
  const partes = [];
  let n = 0;
  for await (const p of req) {
    if ((n += p.length) > 2e6) throw erro(413, "Texto grande demais.");
    partes.push(p);
  }
  return new URLSearchParams(Buffer.concat(partes).toString("utf8"));
}

const primeira = naFila(montar).catch((e) => console.error(e));
http
  .createServer(async (req, res) => {
    const html = (codigo, h) =>
      res.writeHead(codigo, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" }).end(h);
    const vai = (p) => res.writeHead(303, { Location: p }).end();
    try {
      // Impede que outros sites abertos no navegador leiam ou alterem o diário.
      if (!HOSTS.includes(req.headers.host)) throw erro(403, "Endereço não permitido.");
      const url = new URL(req.url, "http://localhost");
      if (req.method === "GET" && req.headers.host !== HOSTS[0]) return vai(ENDERECO + url.pathname + url.search); // endereço antigo leva ao novo
      const [, area, tipo, acao] = url.pathname.split("/");
      const leitura = tipo === "metas" && acao === "leitura";
      const fala = Object.hasOwn(NA_PAGINA, tipo || "") && NA_PAGINA[tipo].includes(acao);
      const cara = area === "painel" && tipo === "aparencia" && !acao;
      if (req.method === "POST") {
        if (!HOSTS.some((h) => req.headers.origin === `http://${h}`)) throw erro(403, "Origem não permitida.");
        if (
          !cara &&
          (area !== "painel" ||
            !Object.hasOwn(TIPOS, tipo) ||
            (acao && acao !== "apagar" && !leitura && !fala && !(tipo === "diario" && acao === "previa")))
        )
          throw erro(404, "Página não encontrada.");
        const form = await lerCorpo(req);
        if (tipo === "diario" && acao === "previa") return html(200, md.render(form.get("texto") || ""));
        const feito = await naFila(async () => {
          const r = await (fala
            ? naPagina(tipo, form, acao)
            : cara
              ? salvarAparencia(form)
              : leitura
                ? salvarLeitura(form)
                : acao
                  ? apagar(tipo, form.get("id"))
                  : salvar(tipo, form));
          await montar();
          return r;
        });
        return vai(
          acao === "apagar"
            ? `/painel/${tipo}/lista?ok=apagado`
            : `${cara ? "/blog/" : TIPOS[tipo].ver}?ok=salvo${leitura ? "#cleitura" : feito && !cara ? `#c${feito}` : ""}`,
        );
      }
      if (url.pathname === "/") return vai("/blog/");
      if (area === "painel") {
        if (!tipo) return vai("/painel/diario");
        if (cara) return html(200, await paginaAparencia(url.searchParams));
        if (tipo === "buscar") {
          const t = url.searchParams.get("tipo"),
            q = (url.searchParams.get("q") || "").trim().slice(0, 200);
          if (!TEM_CAPA.includes(t) || !q) throw erro(400, "Busca inválida.");
          const r = await buscar(t, q, url.searchParams.get("formato")).catch((e) => {
            console.error(e.message);
            throw erro(e.status === 429 ? 429 : 502, "A busca não respondeu.");
          });
          return res
            .writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" })
            .end(JSON.stringify(r));
        }
        if (tipo === "imagem") {
          const i = await baixar(url.searchParams.get("u") || "").catch(() => {
            throw erro(404, "Imagem não encontrada.");
          });
          return res.writeHead(200, { "Content-Type": i.tipo, "X-Content-Type-Options": "nosniff" }).end(i.dados);
        }
        if (Object.hasOwn(SCRIPTS, tipo))
          return res
            .writeHead(200, { "Content-Type": MIME[".js"], "Cache-Control": "no-store" })
            .end(await fs.readFile(path.join(RAIZ, SCRIPTS[tipo])));
        if (Object.hasOwn(TIPOS, tipo) && acao === "lista") return html(200, await paginaLista(tipo, url.searchParams));
        if (!Object.hasOwn(TIPOS, tipo) || acao) throw erro(404, "Página não encontrada.");
        return html(200, await pagina(tipo, url.searchParams));
      }
      if (area !== "blog") throw erro(404, "Página não encontrada.");
      await primeira;
      let alvo = path.join(PREVIA, decodeURIComponent(url.pathname).replace(/^\/blog\/?/, "/"));
      if (alvo !== PREVIA && !alvo.startsWith(PREVIA + path.sep)) throw erro(403, "Endereço não permitido.");
      if (!path.extname(alvo)) alvo = path.join(alvo, "index.html");
      const dados = await fs.readFile(alvo).catch(() => {
        throw erro(404, "Página não encontrada.");
      });
      res
        .writeHead(200, {
          "Content-Type": MIME[path.extname(alvo)] || "application/octet-stream",
          "Cache-Control": "no-store",
        })
        .end(dados);
    } catch (e) {
      if (!e.codigo) console.error(e);
      html(
        Number.isInteger(e.codigo) ? e.codigo : 500,
        await casca(
          "Aviso",
          `<h1>Não deu certo</h1><p>${esc(e.codigo ? e.message : "Erro ao gravar ou montar o blog.")}</p><p>Use o botão Voltar do navegador para não perder o que escreveu.</p>`,
        ),
      );
    }
  })
  .listen(PORTA, "127.0.0.1", () => console.log(`Blog em ${ENDERECO}/blog/`));
