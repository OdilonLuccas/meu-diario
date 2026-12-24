// A portaria do blog: confere quem entrou e leva cada pessoa ao próprio diário (diario.js).
// Cada diário é um programa separado, que só enxerga a pasta da pessoa e só atende a portaria.
// Responde apenas neste computador (127.0.0.1). O celular usa a outra porta, pelo Tailscale (celular.js).
import { fork } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { enderecoAtual, NOME, NOME_FACIL, PORTA } from "../config/endereco.js";
import { marcarVistaEm } from "./novidades.js";
import { arquivoDoApp, entregaApp } from "./app.js";
import { hostDoCelular, PORTA_CELULAR } from "./celular.js";
import { CODIGO, doAparelho, erro, lerCorpo } from "./comum.js";
import * as email from "./email.js";
import * as nuvens from "./nuvens.js";
import { prepararPasta } from "./pastas.js";
import * as pessoas from "./pessoas.js";
import * as sincronia from "./sincronia.js";
import * as pacote from "./pacote.js";
import {
  telaAviso,
  telaCriar,
  telaEntrar,
  telaEsqueci,
  telaJuntar,
  telaPerfil,
  telaTrazendo,
  telaTrazerArquivo,
} from "./telas-entrada.js";

const PROGRAMA = path.join(path.dirname(fileURLToPath(import.meta.url)), "diario.js"),
  WINDOWS = process.platform === "win32",
  SOQUETES = fs.mkdtempSync(path.join(os.tmpdir(), "meudiario-")), // só este usuário do computador abre
  PARADO = 30 * 60_000, // sem uso por esse tempo, o diário de quem não é o dono descansa
  SENHA_INTERNA = randomBytes(32).toString("hex"); // só a portaria fala com os diários
const HOSTS = [`${NOME}:${PORTA}`, NOME_FACIL, `${NOME_FACIL}:${PORTA}`, `localhost:${PORTA}`, `127.0.0.1:${PORTA}`];

/* ---------- um programa por diário, ligado quando a pessoa entra ---------- */
const ligados = new Map(); // id: { pronto, filho, usado, abertos }
let trazendo = false; // computador novo: trazendo o diário (da nuvem ou de um arquivo); uma tentativa por vez
function diarioDe(p) {
  let d = ligados.get(p.id);
  if (!d) {
    d = { usado: Date.now(), abertos: 0, dono: p.dono };
    ligados.set(p.id, d);
    d.pronto = liga(p, d);
    d.pronto.catch(() => ligados.get(p.id) === d && ligados.delete(p.id));
  }
  d.usado = Date.now();
  return d;
}
async function liga(p, d) {
  const pasta = await prepararPasta(p),
    soquete = WINDOWS // no Windows, o caminho entre os programas é um "pipe" com nome
      ? `\\\\.\\pipe\\meudiario-${path.basename(SOQUETES)}-${p.id}`
      : path.join(SOQUETES, `${p.id}.sock`);
  if (!WINDOWS) fs.rmSync(soquete, { force: true });
  d.filho = fork(PROGRAMA, {
    cwd: pasta,
    env: {
      ...process.env,
      BLOG_PASTA: pasta,
      BLOG_SOQUETE: soquete,
      BLOG_DONO: p.dono ? "1" : "0",
      BLOG_INTERNA: SENHA_INTERNA,
    },
  });
  d.filho.on("exit", () => ligados.get(p.id) === d && ligados.delete(p.id));
  // a senha ou o nome mudaram em outro computador (sincronia)
  d.filho.on("message", (m) => p.dono && m?.conta && sincronia.contaValida(m.conta) && pessoas.aplicarConta(m.conta));
  await new Promise((ok, falha) => {
    d.filho.once("message", ok);
    d.filho.once("error", falha);
    d.filho.once("exit", () => falha(new Error("O diário não ligou.")));
  });
  return soquete;
}
setInterval(() => {
  for (const [id, d] of ligados)
    if (!d.dono && !d.abertos && Date.now() - d.usado > PARADO) {
      ligados.delete(id);
      d.filho?.kill();
    }
}, 60_000).unref();
function termina() {
  for (const d of ligados.values()) d.filho?.kill();
  fs.rmSync(SOQUETES, { recursive: true, force: true });
  process.exit();
}
process.on("SIGTERM", termina).on("SIGINT", termina);

async function leva(p, req, res, noCelular) {
  const d = diarioDe(p);
  const soquete = await d.pronto;
  const cabecalhos = Object.fromEntries(Object.entries(req.headers).filter(([k]) => !/^(x-blog-|cookie$)/.test(k)));
  if (noCelular) cabecalhos["x-blog-celular"] = "1";
  cabecalhos["x-blog-interna"] = SENHA_INTERNA;
  d.abertos++;
  await new Promise((ok, falha) => {
    const ida = http.request(
      { socketPath: soquete, method: req.method, path: req.url, headers: cabecalhos },
      (volta) => {
        res.writeHead(volta.statusCode, { ...volta.headers, ...res.getHeaders() });
        volta.pipe(res);
        volta.on("end", ok).on("error", falha);
      },
    );
    ida.on("error", falha);
    res.on("close", () => {
      ida.destroy();
      ok();
    });
    req.pipe(ida);
  }).finally(() => {
    d.abertos--;
    d.usado = Date.now();
  });
}

// A conta do perfil principal mudou aqui: a sincronia leva aos outros computadores logo.
const avisaDono = (p) => p.dono && ligados.get(p.id)?.filho?.send("sincronizar");
// A chave do diário na nuvem passa a abrir com a senha nova.
async function senhaMudou(p, senha) {
  if (!p.dono) return;
  await sincronia.trancarChave(senha, p.versao).catch((e) => console.error("Sincronia:", e.message));
  avisaDono(p);
}

// O diário do perfil principal fica ligado desde o começo: é ele que sincroniza, mesmo sem ninguém dentro.
pessoas.todos().then((t) => {
  const dono = t.find((p) => p.dono);
  if (dono) diarioDe(dono).pronto.catch((e) => console.error(e.message));
});

/* ---------- a entrada ---------- */
// Só caminhos do próprio blog, para o endereço não levar a outro site.
const destino = (ir) => (/^\/(blog|painel)(\/|$)/.test(ir || "") ? ir : "/blog/");

async function portaria(req, res, url, noCelular) {
  const html = (codigo, h) =>
    res
      .writeHead(codigo, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Frame-Options": "SAMEORIGIN",
      })
      .end(doAparelho(h));
  const vai = (p) => res.writeHead(303, { Location: p }).end();
  const json = (o) =>
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(o));
  const entra = async (p, ir) => {
    res.setHeader("Set-Cookie", await pessoas.entrada(p, noCelular));
    vai(destino(ir));
  };
  const doApp = req.method === "GET" && arquivoDoApp(url.pathname);
  if (doApp) return entregaApp(doApp, res);
  const eu = await pessoas.quem(req),
    post = req.method === "POST",
    form =
      post && url.pathname === "/trazer-arquivo"
        ? (await pessoas.todos()).length
          ? null // só no primeiro acesso: nem lê o corpo
          : await lerCorpo(req, 210e6)
        : post && /^\/(entrar|criar|sair|perfil|esqueci|juntar)/.test(url.pathname)
          ? await lerCorpo(req, 5000)
          : null,
    pega = (k) => form.get(k) || "";

  switch (url.pathname) {
    case "/criar": {
      const primeiro = !(await pessoas.todos()).length;
      if (!post) return html(200, telaCriar({ primeiro, convite: url.searchParams.get("convite") }));
      try {
        const p = await pessoas.criar(form, noCelular);
        await marcarVistaEm(p.dono ? CODIGO : path.join(CODIGO, "pessoas", p.id)).catch(() => {});
        return await entra(p, "/painel/comecar"); // perfil novo: Primeiros passos
      } catch (e) {
        if (!e.codigo) throw e;
        return html(e.codigo, telaCriar({ primeiro, aviso: e.message, nome: pega("nome"), convite: pega("convite") }));
      }
    }
    case "/entrar": {
      const todos = await pessoas.todos();
      if (!todos.length) return vai("/criar");
      const nomes = noCelular ? [] : todos.map((p) => p.nome), // a lista de nomes só aparece no computador
        ir = post ? pega("ir") : url.searchParams.get("ir");
      if (!post) return eu ? vai(destino(ir)) : html(200, telaEntrar({ nomes, ir }));
      try {
        return await entra(await pessoas.entrar(pega("nome"), pega("senha")), ir);
      } catch (e) {
        if (!e.codigo) throw e;
        return html(e.codigo, telaEntrar({ nomes, ir, nome: pega("nome"), aviso: e.message }));
      }
    }
    case "/esqueci":
    case "/esqueci/codigo": {
      const nomes = noCelular ? [] : (await pessoas.todos()).map((p) => p.nome);
      if (!post) return html(200, telaEsqueci({ nomes }));
      try {
        if (url.pathname === "/esqueci") {
          const { p, codigo } = await pessoas.pedirCodigo(pega("nome"));
          await email.enviar(
            p.email,
            `Código do Meu Diário: ${codigo}`,
            `Olá, ${p.nome}.\n\nO seu código para criar uma senha nova no Meu Diário é: ${codigo}\n\nEle vale por 15 minutos. Se não foi você que pediu, ignore este e-mail: a senha continua a mesma.`,
          );
          return html(200, telaEsqueci({ etapa: "codigo", nome: p.nome, mascara: email.disfarca(p.email) }));
        }
        const p = await pessoas.trocarComCodigo(pega("nome"), pega("codigo"), pega("senha"), pega("repetida"));
        await senhaMudou(p, pega("senha"));
        return await entra(p);
      } catch (e) {
        if (!e.codigo) throw e;
        const etapa = url.pathname === "/esqueci" ? "nome" : "codigo",
          p = (await pessoas.todos()).find((x) => x.nome === pega("nome"));
        const mascara = etapa === "codigo" && p ? email.disfarca(await pessoas.emailDe(p.id)) : "";
        return html(e.codigo, telaEsqueci({ etapa, nome: pega("nome"), aviso: e.message, mascara, nomes }));
      }
    }
    case "/juntar":
    case "/juntar/conectar":
    case "/juntar/espera": {
      // só num computador novo, ainda sem nenhum perfil
      if ((await pessoas.todos()).length || noCelular) return vai("/entrar");
      if (url.pathname === "/juntar/espera") return json(nuvens.espera());
      if (url.pathname === "/juntar/conectar") {
        if (!post) return vai("/juntar");
        return json(
          await nuvens.comecar(pega("servico")).then(
            (u) => ({ url: u }),
            (e) => ({ erro: e.message }),
          ),
        );
      }
      if (!post) return html(200, telaJuntar({}));
      if (trazendo) return html(202, telaTrazendo()); // já há uma tentativa em andamento: não começa outra
      trazendo = true;
      try {
        const lugar = pega("servico") ? await nuvens.guardarConexao(pega("servico")) : sincronia.confereLugar(form);
        pessoas.limitar("juntar", 10); // cada tentativa testa a senha na chave da nuvem
        const conta = await sincronia.contaDaNuvem(lugar, pega("senha"));
        await pessoas.conferirConta(conta, pega("nome"), pega("senha"));
        await sincronia.ligar(lugar, { novo: true, senha: pega("senha"), versao: conta.versao });
        const p = await pessoas.criarDeConta(conta);
        await diarioDe(p).pronto.catch(() => {}); // traz o diário antes de mostrar
        return await entra(p);
      } catch (e) {
        if (!e.codigo) throw e;
        const servico = nuvens.SERVICOS[pega("servico")] ? pega("servico") : "";
        return html(
          e.codigo,
          telaJuntar({
            nome: pega("nome"),
            aviso: e.message,
            servico,
            situacao: servico && (e.vazia ? "vazia" : e.chegando ? "chegando" : e.codigo === 403 ? "senha" : ""),
          }),
        );
      } finally {
        trazendo = false;
      }
    }
    case "/trazer-arquivo": {
      // só num computador novo, ainda sem nenhum perfil: o arquivo vira o diário e o perfil nasce com o nome e a senha
      if ((await pessoas.todos()).length || noCelular) return vai("/entrar");
      if (!post) return html(200, telaTrazerArquivo({}));
      if (trazendo) return html(202, telaTrazendo());
      trazendo = true;
      try {
        pessoas.limitar("importar", 10); // cada tentativa testa nome, senha e código
        const dados = new URLSearchParams({ nome: pega("nome"), senha: pega("senha"), repetida: pega("senha") });
        await pacote.importar(Buffer.from(pega("arquivo"), "base64"), pega("nome"), pega("senha"), pega("codigo"));
        const p = await pessoas.criar(dados, noCelular);
        await diarioDe(p).pronto.catch(() => {}); // monta o diário antes de mostrar
        return await entra(p);
      } catch (e) {
        if (!e.codigo) throw e;
        return html(e.codigo, telaTrazerArquivo({ nome: pega("nome"), aviso: e.message }));
      } finally {
        trazendo = false;
      }
    }
    case "/sair":
      if (!post) return vai("/perfil");
      res.setHeader("Set-Cookie", pessoas.saida(noCelular));
      return vai("/entrar");
  }
  if (!eu) {
    if (req.method !== "GET") throw erro(401, "Sua entrada terminou. Entre de novo em outra aba e tente outra vez.");
    const pagina = /text\/html/.test(req.headers.accept || "") || req.headers["accept"] === "*/*";
    if (!pagina) throw erro(401, "Entre primeiro.");
    return vai(`/entrar?ir=${encodeURIComponent(url.pathname === "/" ? "/blog/" : url.pathname + url.search)}`);
  }
  if (eu.renovar) res.setHeader("Set-Cookie", await pessoas.entrada(eu, noCelular));
  if (url.pathname === "/painel/perfil") return vai("/perfil");
  if (/^\/perfil(\/|$)/.test(url.pathname)) {
    const mostra = async (codigo, aviso, certo) =>
      html(
        codigo,
        telaPerfil({
          eu: {
            ...eu,
            nome: (await pessoas.todos()).find((p) => p.id === eu.id).nome,
            email: await pessoas.emailDe(eu.id),
          },
          envio: eu.dono && !noCelular && (await email.envio()),
          aviso,
          certo,
          todos: eu.dono && (await pessoas.todos()),
          convite: eu.dono && (await pessoas.convite()),
          endereco: enderecoAtual(),
        }),
      );
    if (!post)
      return mostra(
        200,
        {
          nome: "Nome mudado.",
          senha: "Senha trocada.",
          email: "E-mail guardado.",
          inativo: "Pronto.",
          envio: "Pronto: este computador envia os códigos.",
          semenvio: "Envio desligado.",
        }[url.searchParams.get("ok")] || "",
        true,
      );
    try {
      if (url.pathname === "/perfil/nome") {
        await pessoas.mudarNome(eu.id, pega("nome"));
        avisaDono(eu);
        return vai("/perfil?ok=nome");
      }
      if (url.pathname === "/perfil/inativo") {
        await pessoas.mudarInativo(eu.id, pega("inativo"));
        res.setHeader("Set-Cookie", await pessoas.entrada({ ...eu, inativo: +pega("inativo") }, noCelular));
        return vai("/perfil?ok=inativo#inativo");
      }
      if (url.pathname === "/perfil/email") {
        await pessoas.mudarEmail(eu.id, pega("email"));
        avisaDono(eu);
        return vai("/perfil?ok=email#email");
      }
      if (url.pathname === "/perfil/envio" && eu.dono && !noCelular) {
        await email.guardarEnvio(form);
        return vai("/perfil?ok=envio#envio");
      }
      if (url.pathname === "/perfil/envio/apagar" && eu.dono && !noCelular) {
        await email.apagarEnvio();
        return vai("/perfil?ok=semenvio#envio");
      }
      if (url.pathname === "/perfil/senha") {
        const p = await pessoas.mudarSenha(eu.id, pega("atual"), pega("senha"), pega("repetida"));
        res.setHeader("Set-Cookie", await pessoas.entrada(p, noCelular));
        await senhaMudou(p, pega("senha"));
        return vai("/perfil?ok=senha");
      }
      if (url.pathname === "/perfil/convite" && eu.dono) {
        await pessoas.trocarConvite();
        return vai("/perfil#pessoas");
      }
    } catch (e) {
      if (!e.codigo) throw e;
      return mostra(e.codigo, e.message);
    }
    throw erro(404, "Página não encontrada.");
  }
  await leva(eu, req, res, noCelular);
}

const atende = (noCelular) => async (req, res) => {
  // nenhum outro site pode abrir o diário dentro de uma moldura, nem fazer o navegador "adivinhar" o tipo de arquivo
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-Content-Type-Options", "nosniff");
  try {
    // Impede que outros sites abertos no navegador leiam ou alterem o diário.
    const hosts = noCelular ? [await hostDoCelular()].filter(Boolean) : HOSTS,
      { host, origin } = req.headers;
    if (!hosts.includes(host)) throw erro(403, "Endereço não permitido.");
    if (!["GET", "HEAD"].includes(req.method) && origin !== `${noCelular ? "https" : "http"}://${host}`)
      throw erro(403, "Origem não permitida.");
    const url = new URL(req.url, "http://localhost"),
      certo = enderecoAtual();
    // o endereço comprido também vale: é por ele que o aplicativo abre (o navegador só instala em endereço seguro)
    if (!noCelular && req.method === "GET" && ![certo, `http://${NOME}:${PORTA}`].includes(`http://${host}`))
      return res.writeHead(303, { Location: certo + url.pathname + url.search }).end(); // endereço antigo leva ao novo
    await portaria(req, res, url, noCelular);
  } catch (e) {
    if (!e.codigo) console.error(e);
    if (res.headersSent) return res.destroy();
    res
      .writeHead(e.codigo > 0 ? e.codigo : 500, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      })
      .end(telaAviso(e.codigo > 0 ? e.message : "O diário não respondeu. Espere um pouco e tente de novo."));
  }
};
http.createServer(atende(false)).listen(PORTA, "127.0.0.1", () => console.log(`Blog em ${enderecoAtual()}/blog/`));
// o acesso de outros aparelhos (Tailscale) é só do computador com Linux
if (process.platform === "linux")
  http
    .createServer(atende(true))
    .on("error", (e) => console.error("O acesso pelo celular não ligou:", e.message))
    .listen(PORTA_CELULAR, "127.0.0.1");
