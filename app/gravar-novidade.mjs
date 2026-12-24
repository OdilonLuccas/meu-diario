// Grava a imagem ou a animação de uma Novidade, num diário de exemplo (nunca no seu).
//
//   node app/gravar-novidade.mjs <saída.webm|.webp|.png> <largura> <altura> <página> [passos...]
//
// <página> é um caminho do diário (/blog/estudos/) — liga um diário de exemplo só para isso — ou um endereço inteiro.
// Passos, na ordem:
//   espera:ms            esperar
//   clica:seletor        um anel laranja mostra onde, e clica
//   digita:seletor|texto digita letra a letra (limpa antes)
//   rola:seletor         rola até ali, devagar
//   js:código            roda no navegador (com ; vira um bloco)
//   log:expressão        mostra o resultado aqui
//   recarrega            recarrega a página
//   foto                 tira a foto (.webp/.png) neste momento; sem ele, a foto é tirada no fim
// Com saída .pdf, no fim imprime a página em A4 (para conferir como sai o "Salvar como PDF").
// Opções: --dias=N (dias escritos no exemplo, padrão 40), --celular (tela de toque).
// Precisa do Google Chrome (ou Chromium) e do ffmpeg. Vídeo: WebM VP9, 20 quadros por segundo, sem som.
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { diarioDeExemplo } from "../testes/exemplo.mjs";

const opcoes = process.argv.slice(2).filter((a) => a.startsWith("--"));
const [saida, L, A, pagina, ...passos] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!saida || !/\.(webm|webp|png|pdf)$/.test(saida) || !+L || !+A || !pagina) {
  console.log(
    fs
      .readFileSync(new URL(import.meta.url), "utf8")
      .split("\n")
      .slice(0, 17)
      .join("\n"),
  );
  process.exit(2);
}
const opcao = (n) => opcoes.find((o) => o.startsWith("--" + n))?.split("=")[1] ?? opcoes.includes("--" + n);
const espera = (t) => new Promise((r) => setTimeout(r, t));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "gravar-"));

let diario,
  endereco,
  cabecalhos = {};
if (pagina.startsWith("/")) {
  diario = await diarioDeExemplo({ cheio: true, dias: +opcao("dias") || 40, nome: "Exemplo" });
  endereco = diario.endereco + pagina;
  cabecalhos = { "x-blog-interna": diario.chave };
} else endereco = pagina;

// o Chrome conversa por um cano (sem porta aberta): mensagens JSON separadas por um zero
const chrome = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"].find((c) => {
  try {
    execFileSync("which", [c], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
});
if (!chrome) throw new Error("Não achei o Google Chrome nem o Chromium.");
const nav = spawn(
  chrome,
  [
    "--headless=new",
    "--no-first-run",
    "--hide-scrollbars",
    "--autoplay-policy=no-user-gesture-required",
    "--user-data-dir=" + path.join(temp, "perfil"),
    "--remote-debugging-pipe",
    `--window-size=${L},${A}`,
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] },
);
let n = 0,
  resto = "",
  sessao;
const esperando = new Map(),
  quadros = [];
nav.stdio[4].on("data", (b) => {
  const partes = (resto + b).split("\0");
  resto = partes.pop();
  for (const t of partes) {
    const j = JSON.parse(t);
    if (j.id && esperando.has(j.id)) {
      esperando.get(j.id)(j);
      esperando.delete(j.id);
    } else if (j.method === "Page.screencastFrame") {
      quadros.push({ t: j.params.metadata.timestamp, b: j.params.data });
      cdp("Page.screencastFrameAck", { sessionId: j.params.sessionId });
    } else if (j.method === "Runtime.exceptionThrown")
      console.log("Erro na página:", j.params.exceptionDetails.exception?.description?.split("\n")[0]);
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

try {
  const { targetId } = await cdp("Target.createTarget", { url: "about:blank" }, null);
  ({ sessionId: sessao } = await cdp("Target.attachToTarget", { targetId, flatten: true }, null));
  for (const d of ["Runtime", "Page", "Network"]) await cdp(d + ".enable");
  await cdp("Network.setExtraHTTPHeaders", { headers: cabecalhos });
  await cdp("Emulation.setDeviceMetricsOverride", {
    width: +L,
    height: +A,
    deviceScaleFactor: 1,
    mobile: !!opcao("celular"),
  });
  if (opcao("celular")) await cdp("Emulation.setTouchEmulationEnabled", { enabled: true });
  // sem as dicas do canto, que tapariam a tela
  await cdp("Page.addScriptToEvaluateOnNewDocument", {
    source: `sessionStorage.setItem("dica-vista","1");addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=".dica:not(.aviso-canto){display:none!important}";document.head.append(s)})`,
  });
  await cdp("Page.navigate", { url: endereco });
  await espera(2500);

  const rodar = async (e) => {
    const r = await cdp("Runtime.evaluate", {
      expression: e.includes(";") ? `(async()=>{${e}})()` : `(async()=>(${e}))()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails) console.log("Erro em", e, "→", r.exceptionDetails.exception?.description?.split("\n")[0]);
    return r.result?.value;
  };
  // o "dedo": um anel laranja onde vai clicar
  const anel = (sel) =>
    rodar(`const e=document.querySelector(${JSON.stringify(sel)});if(!e)return"não achei "+${JSON.stringify(sel)};
      e.scrollIntoView({block:"nearest",behavior:"instant"});const r=e.getBoundingClientRect(),a=document.createElement("div");
      a.style.cssText="position:fixed;z-index:99999;pointer-events:none;width:44px;height:44px;border-radius:50%;border:3px solid #ff7a1a;background:rgba(255,122,26,.25);transition:transform .35s,opacity .35s;left:"+(r.left+r.width/2-22)+"px;top:"+(r.top+r.height/2-22)+"px";
      document.body.append(a);setTimeout(()=>{a.style.transform="scale(1.5)";a.style.opacity="0"},350);setTimeout(()=>a.remove(),800);return 1`);
  const foto = async () => Buffer.from((await cdp("Page.captureScreenshot")).data, "base64");
  const video = saida.endsWith(".webm");
  let png;
  if (video) await cdp("Page.startScreencast", { format: "jpeg", quality: 92, everyNthFrame: 1 });
  for (const s of passos) {
    const [tipo, ...r] = s.split(":"),
      arg = r.join(":");
    if (tipo === "espera") await espera(+arg);
    else if (tipo === "js") await rodar(arg);
    else if (tipo === "log") console.log(JSON.stringify(await rodar(arg)));
    else if (s === "recarrega") {
      await cdp("Page.reload");
      await espera(2500);
    } else if (tipo === "clica") {
      const a = await anel(arg);
      if (a !== 1) console.log(a);
      await espera(450);
      await rodar(`document.querySelector(${JSON.stringify(arg)}).click()`);
      await espera(300);
    } else if (tipo === "digita") {
      const [sel, txt] = arg.split("|");
      await anel(sel);
      await rodar(`const el=document.querySelector(${JSON.stringify(sel)});el.focus();el.value="";return 1`);
      for (const ch of txt) {
        await cdp("Input.insertText", { text: ch });
        await espera(55);
      }
    } else if (tipo === "rola") {
      await rodar(`document.querySelector(${JSON.stringify(arg)}).scrollIntoView({block:"start",behavior:"smooth"})`);
      await espera(900);
    } else if (s === "foto") png = await foto();
    else console.log("Passo desconhecido:", s);
  }
  if (video) {
    await espera(1500);
    await cdp("Page.stopScreencast");
    if (!quadros.length) throw new Error("Nenhum quadro gravado.");
    // cada quadro dura até o próximo: a animação fica no ritmo de verdade
    let lista = "";
    quadros.forEach((q, i) => {
      const f = path.join(temp, `${String(i).padStart(5, "0")}.jpg`);
      fs.writeFileSync(f, Buffer.from(q.b, "base64"));
      const dur = i < quadros.length - 1 ? Math.max(0.02, quadros[i + 1].t - q.t) : 1.5;
      lista += `file '${f}'\nduration ${dur.toFixed(3)}\n`;
    });
    lista += `file '${path.join(temp, String(quadros.length - 1).padStart(5, "0") + ".jpg")}'\n`;
    fs.writeFileSync(path.join(temp, "lista.txt"), lista);
    execFileSync("ffmpeg", [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      path.join(temp, "lista.txt"),
      "-vf",
      `fps=20,scale=${L}:-2`,
      "-c:v",
      "libvpx-vp9",
      "-b:v",
      "0",
      "-crf",
      "38",
      "-row-mt",
      "1",
      "-an",
      saida,
    ]);
    console.log(`Pronto: ${saida} (${quadros.length} quadros, ${Math.round(fs.statSync(saida).size / 1024)} KB)`);
  } else if (saida.endsWith(".pdf")) {
    const { data } = await cdp("Page.printToPDF", { paperWidth: 8.27, paperHeight: 11.69, printBackground: true });
    fs.writeFileSync(saida, Buffer.from(data, "base64"));
    console.log(`Pronto: ${saida} (${Math.round(fs.statSync(saida).size / 1024)} KB)`);
  } else {
    png ||= await foto();
    if (saida.endsWith(".png")) fs.writeFileSync(saida, png);
    else {
      fs.writeFileSync(path.join(temp, "f.png"), png);
      execFileSync("ffmpeg", [
        "-y",
        "-loglevel",
        "error",
        "-i",
        path.join(temp, "f.png"),
        "-c:v",
        "libwebp",
        "-quality",
        "82",
        saida,
      ]);
    }
    console.log(`Pronto: ${saida} (${Math.round(fs.statSync(saida).size / 1024)} KB)`);
  }
} finally {
  nav.kill();
  if (nav.exitCode === null) await Promise.race([new Promise((r) => nav.once("exit", r)), espera(3000)]);
  diario?.fechar();
  fs.rmSync(temp, { recursive: true, force: true });
}
