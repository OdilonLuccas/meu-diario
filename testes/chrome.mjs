// Um Chrome sem janela para os testes de tela: conversa por um cano (sem porta aberta), mensagens JSON separadas por um
// zero. abrirChrome() devolve { cdp, rodar, ir, fechar }.
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export async function abrirChrome({ largura = 1280, altura = 900, cabecalhos = {} } = {}) {
  const chrome = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"].find((c) => {
    try {
      execFileSync("which", [c], { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  });
  if (!chrome) throw new Error("Não achei o Google Chrome nem o Chromium.");
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "telas-"));
  const nav = spawn(
    chrome,
    [
      "--headless=new",
      "--no-first-run",
      "--hide-scrollbars",
      "--user-data-dir=" + path.join(temp, "perfil"),
      "--remote-debugging-pipe",
      `--window-size=${largura},${altura}`,
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] },
  );
  let n = 0,
    resto = "",
    sessao;
  const esperando = new Map(),
    eventos = new Map();
  nav.stdio[4].on("data", (b) => {
    const partes = (resto + b).split("\0");
    resto = partes.pop();
    for (const t of partes) {
      const j = JSON.parse(t);
      if (j.id && esperando.has(j.id)) {
        esperando.get(j.id)(j);
        esperando.delete(j.id);
      } else if (j.method && eventos.has(j.method)) {
        eventos.get(j.method)(j.params);
        eventos.delete(j.method);
      }
    }
  });
  const cdp = (method, params = {}, s = sessao) =>
    new Promise((ok) => {
      esperando.set(++n, ok);
      nav.stdio[3].write(JSON.stringify({ id: n, method, params, ...(s ? { sessionId: s } : {}) }) + "\0");
    }).then((j) => {
      if (j.error) throw new Error(method + ": " + j.error.message);
      return j.result;
    });
  const evento = (nome, ms = 15000) =>
    new Promise((ok) => {
      const t = setTimeout(() => (eventos.delete(nome), ok(null)), ms);
      eventos.set(nome, (p) => (clearTimeout(t), ok(p)));
    });
  const { targetId } = await cdp("Target.createTarget", { url: "about:blank" }, null);
  ({ sessionId: sessao } = await cdp("Target.attachToTarget", { targetId, flatten: true }, null));
  for (const d of ["Runtime", "Page", "Network"]) await cdp(d + ".enable");
  await cdp("Network.setExtraHTTPHeaders", { headers: cabecalhos });
  const rodar = async (e) => {
    const r = await cdp("Runtime.evaluate", {
      expression: e.includes(";") ? `(async()=>{${e}})()` : `(async()=>(${e}))()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split("\n")[0]);
    return r.result?.value;
  };
  const ir = async (url) => {
    const carregou = evento("Page.loadEventFired");
    await cdp("Page.navigate", { url });
    await carregou;
  };
  const fechar = async () => {
    nav.kill();
    await new Promise((r) => (nav.exitCode !== null ? r() : nav.once("exit", r)));
    await new Promise((r) => setTimeout(r, 300)); // o Chrome ainda fecha os arquivos do perfil
    try {
      fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    } catch {}
  };
  return { cdp, rodar, ir, fechar };
}
