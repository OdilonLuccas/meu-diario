// Liga o blog neste computador: mostra as páginas e recebe o que é salvo. Só responde aqui (127.0.0.1).
// O celular entra por outra porta, sempre com senha (celular.js).
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { ENDERECO, NOME, PORTA } from "../config/endereco.js";
import { baixar, buscar } from "./buscar.js";
import * as celular from "./celular.js";
import { agora, erro, esc, RAIZ } from "./comum.js";
import { copiar } from "./copia.js";
import { apagar, salvar, salvarAparencia, salvarFoto, salvarLeitura, salvarRapido, somarOuvido } from "./dados.js";
import { restaurar } from "./lixeira.js";
import { avisar, desligarLembrete, ligarLembrete } from "./lembrete.js";
import { montar, naFila, PREVIA } from "./montar.js";
import { naPagina } from "./na-pagina.js";
import { guardarPendente, tirarPendente } from "./pendente.js";
import { paginaAparencia } from "./tela-aparencia.js";
import { paginaEscrever } from "./tela-escrever.js";
import { imagemDoManual, paginaManual } from "./tela-manual.js";
import { casca, pagina, paginaLista, telaEntrar } from "./telas.js";
import { paginaCelular, paginaCopia, paginaLembrete, paginaLixeira, paginaProcurar } from "./telas-extras.js";
import { NA_PAGINA, TEM_CAPA, TIPOS } from "./tipos.js";

const HOSTS = [`${NOME}:${PORTA}`, `localhost:${PORTA}`, `127.0.0.1:${PORTA}`];
// Arquivos que as telas do painel pedem ao navegador.
const SCRIPTS = {
  "aparencia.js": "config/aparencia.js",
  "aparencia-ao-vivo.js": "painel/navegador/aparencia-ao-vivo.js",
  "editor.js": "painel/navegador/editor.js",
  "escrever.js": "painel/navegador/escrever.js",
  "imagem.js": "painel/navegador/imagem.js",
  "turndown.js": "node_modules/turndown/lib/turndown.browser.es.js",
};
const TELAS = {
  aparencia: paginaAparencia,
  procurar: paginaProcurar,
  lixeira: paginaLixeira,
  copia: paginaCopia,
  celular: paginaCelular,
  lembrete: paginaLembrete,
  manual: paginaManual,
};
const MIME = {
  ".js": "text/javascript; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

async function lerCorpo(req, limite = 2e6) {
  const partes = [];
  let n = 0;
  for await (const p of req) {
    if ((n += p.length) > limite) throw erro(413, "Texto grande demais.");
    partes.push(p);
  }
  return new URLSearchParams(Buffer.concat(partes).toString("utf8"));
}

let montadoEm = agora().slice(0, 10);
const primeira = naFila(montar).catch((e) => console.error(e));
let desatualizada = false; // há tempo ouvido que a Retrospectiva ainda não mostra

// Pedidos que não são um simples "salvar". Devolvem para onde ir, ou nada se não for um deles.
async function outrosPedidos(caminho, req) {
  const form = () => lerCorpo(req);
  switch (caminho) {
    case "/painel/lixeira/restaurar": {
      const arquivo = (await form()).get("arquivo");
      await naFila(async () => {
        await restaurar(arquivo);
        await montar();
      });
      return "/painel/lixeira?ok=restaurado";
    }
    case "/painel/copia":
      await lerCorpo(req);
      await naFila(copiar);
      return "/painel/copia";
    case "/painel/diario/rapido": {
      const f = await form();
      await naFila(async () => {
        await salvarRapido(f);
        await montar();
      });
      return "/blog/?ok=salvo";
    }
    case "/painel/diario/descartar": {
      const id = (await form()).get("id");
      await naFila(() => tirarPendente(id));
      return `/painel/diario${id ? `?editar=${encodeURIComponent(id)}` : ""}`;
    }
    case "/painel/lembrete/ligar":
      await ligarLembrete((await form()).get("hora") || "");
      return "/painel/lembrete?ok=ligado";
    case "/painel/lembrete/desligar":
      await desligarLembrete();
      return "/painel/lembrete?ok=desligado";
    case "/painel/lembrete/testar":
      avisar().catch((e) => console.error(e.message));
      return "/painel/lembrete?ok=teste";
    case "/painel/celular/senha": {
      const f = await form();
      await celular.criarSenha(f.get("senha") || "", f.get("repetida") || "");
      return "/painel/celular?ok=senha";
    }
    case "/painel/celular/ligar":
      await celular.ligar();
      return "/painel/celular?ok=ligado";
    case "/painel/celular/desligar":
      await celular.desligar();
      return "/painel/celular?ok=desligado";
  }
}

const responde = (noCelular) => async (req, res) => {
  const html = (codigo, h) =>
    res
      .writeHead(codigo, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" })
      .end(h.replaceAll(ENDERECO + "/painel", "/painel")); // serve em qualquer endereço, também no celular
  const texto = (codigo, t = "") =>
    res.writeHead(codigo, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }).end(t);
  const vai = (p) => res.writeHead(303, { Location: p }).end();
  try {
    // Impede que outros sites abertos no navegador leiam ou alterem o diário.
    const hosts = noCelular ? [celular.hostDoCelular()].filter(Boolean) : HOSTS;
    if (!hosts.includes(req.headers.host)) return texto(403, "Endereço não permitido.");
    const daqui = hosts.some((h) => req.headers.origin === `${noCelular ? "https" : "http"}://${h}`);
    const url = new URL(req.url, "http://localhost");
    if (noCelular && req.method === "POST" && daqui && url.pathname === "/entrar")
      try {
        const entrada = await celular.entrar((await lerCorpo(req, 2000)).get("senha") || "");
        return res.writeHead(303, { Location: "/blog/", "Set-Cookie": entrada }).end();
      } catch (e) {
        if (!e.codigo) throw e;
        return html(e.codigo, await telaEntrar(e.message));
      }
    if (noCelular && !celular.entrou(req)) return html(401, await telaEntrar());
    if (noCelular && req.method === "POST" && daqui && url.pathname === "/sair")
      return res.writeHead(303, { Location: "/", "Set-Cookie": celular.SAIR }).end();
    if (!noCelular && req.method === "GET" && req.headers.host !== HOSTS[0])
      return vai(ENDERECO + url.pathname + url.search); // endereço antigo leva ao novo
    const [, area, tipo, acao] = url.pathname.split("/");
    const leitura = tipo === "metas" && acao === "leitura";
    const fala = Object.hasOwn(NA_PAGINA, tipo || "") && NA_PAGINA[tipo].includes(acao);
    const cara = area === "painel" && tipo === "aparencia" && !acao;
    if (req.method === "POST") {
      if (!daqui) throw erro(403, "Origem não permitida.");
      if (noCelular && ["celular", "lembrete"].includes(tipo)) throw erro(403, "Isso só muda no computador.");
      if (url.pathname === "/painel/ouvir") {
        const form = await lerCorpo(req, 2000);
        await naFila(async () => {
          if (await somarOuvido(form)) desatualizada = true;
        });
        return texto(204);
      }
      if (url.pathname === "/painel/diario/guardar") {
        const form = await lerCorpo(req);
        await naFila(() => guardarPendente(form));
        return texto(204);
      }
      if (url.pathname === "/painel/diario/foto") {
        const form = await lerCorpo(req, 6e6);
        return texto(200, await salvarFoto(form));
      }
      const destino = await outrosPedidos(url.pathname, req);
      if (destino) return vai(destino);
      if (
        !cara &&
        (area !== "painel" || !Object.hasOwn(TIPOS, tipo) || (acao && acao !== "apagar" && !leitura && !fala))
      )
        throw erro(404, "Página não encontrada.");
      const form = await lerCorpo(req);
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
        if (tipo === "diario") await tirarPendente(form.get("id")); // já está salvo
        await montar();
        return r;
      });
      return vai(
        acao === "apagar"
          ? `/painel/${tipo}/lista?ok=apagado`
          : tipo === "diario" && feito
            ? `/blog/posts/${encodeURIComponent(feito.replace(/\.md$/, ""))}/?ok=salvo`
            : `${cara ? "/blog/" : TIPOS[tipo].ver}?ok=salvo${leitura ? "#cleitura" : feito && !cara ? `#c${feito}` : ""}`,
      );
    }
    if (url.pathname === "/") return vai("/blog/");
    if (area === "painel") {
      if (!tipo) return vai("/painel/diario");
      if (Object.hasOwn(TELAS, tipo) && !acao) return html(200, await TELAS[tipo](url.searchParams, noCelular));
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
      if (tipo === "manual" && acao) {
        const imagem = await imagemDoManual(acao);
        return res.writeHead(200, { "Content-Type": MIME[".png"] }).end(imagem);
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
      return html(200, await (tipo === "diario" ? paginaEscrever(url.searchParams) : pagina(tipo, url.searchParams)));
    }
    if (area !== "blog") throw erro(404, "Página não encontrada.");
    await primeira;
    const virou = !tipo && montadoEm !== agora().slice(0, 10); // dia novo: o "Neste dia" muda
    if ((tipo === "retrospectiva" && desatualizada) || virou) {
      desatualizada = false;
      montadoEm = agora().slice(0, 10);
      await naFila(montar);
    }
    let alvo = path.join(PREVIA, decodeURIComponent(url.pathname).replace(/^\/blog\/?/, "/"));
    if (alvo !== PREVIA && !alvo.startsWith(PREVIA + path.sep)) throw erro(403, "Endereço não permitido.");
    if (tipo === "fotos") alvo = path.join(RAIZ, "fotos", path.basename(alvo)); // direto da pasta, sem copiar a cada mudança
    if (!path.extname(alvo)) alvo = path.join(alvo, "index.html");
    const dados = await fs.readFile(alvo).catch(() => {
      throw erro(404, "Página não encontrada.");
    });
    if (path.extname(alvo) === ".html") return html(200, dados.toString("utf8"));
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
};
http.createServer(responde(false)).listen(PORTA, "127.0.0.1", () => console.log(`Blog em ${ENDERECO}/blog/`));
http
  .createServer(responde(true))
  .on("error", (e) => console.error("O acesso pelo celular não ligou:", e.message))
  .listen(celular.PORTA_CELULAR, "127.0.0.1");
