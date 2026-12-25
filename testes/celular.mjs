// Parte do app/android/testar-apk.sh: confere o diário rodando DENTRO do celular simulado, pelo endereço que o adb
// repassa (node testes/celular.mjs <porta>). Cria um perfil de teste, abre as páginas e prepara o lembrete.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

// a mesma porta do aplicativo (18090): o diário só aceita pedidos pelo próprio endereço
const PORTA = process.argv[2] || "18090",
  BASE = `http://127.0.0.1:${PORTA}`;
let biscoito = "",
  ok = 0,
  falhas = 0;

const pedir = async (caminho, corpo) => {
  const r = await fetch(BASE + caminho, {
    method: corpo ? "POST" : "GET",
    body: corpo ? new URLSearchParams(corpo) : undefined,
    headers: { ...(biscoito ? { cookie: biscoito } : {}), ...(corpo ? { origin: BASE } : {}) },
    redirect: "manual",
  });
  const novo = r.headers.getSetCookie?.().map((c) => c.split(";")[0]);
  if (novo?.length) biscoito = novo.join("; ");
  return r;
};
const pagina = async (caminho) => {
  const r = await pedir(caminho);
  assert.equal(r.status, 200, `${caminho} respondeu ${r.status}`);
  return r.text();
};
// O celular simulado às vezes engasga (fica lento, a tela não responde): um teste que falha tenta mais uma vez, depois
// de uma pausa. Se passar na segunda, aparece com ⚠ (e é contado em "instáveis"), para a instabilidade não sumir de vista.
let instaveis = 0;
async function teste(nome, fn) {
  try {
    await fn();
    ok++;
    console.log("  ✓", nome);
  } catch (primeiro) {
    await dorme(5000);
    try {
      await fn();
      ok++;
      instaveis++;
      console.log("  ⚠", nome, "(passou na 2ª tentativa:", primeiro.message.split("\n")[0].slice(0, 80) + ")");
    } catch (e) {
      falhas++;
      console.log("  ✗", nome, "\n     ", e.message.split("\n").slice(0, 3).join("\n      "));
    }
  }
}
const espera = async (fn, ms = 60000) => {
  const fim = Date.now() + ms;
  for (;;)
    try {
      return await fn();
    } catch (e) {
      if (Date.now() > fim) throw e;
      await new Promise((r) => setTimeout(r, 1000));
    }
};
const daqui = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("sv-SE");

console.log("\nNo celular simulado");
await teste("primeiro acesso: criar perfil", async () => {
  assert.match(await pagina("/criar"), /Criar perfil/);
  const r = await pedir("/criar", { nome: "Teste", senha: "senha-de-teste", repetida: "senha-de-teste" });
  assert.equal(r.status, 303);
  assert.ok(biscoito, "sem o biscoito de entrada");
});
await teste("boas-vindas curtas", async () => {
  await pedir("/painel/comecar", { titulo: "Diário do teste", tema: "nuvem", modo: "claro" });
  assert.match(await espera(() => pagina("/blog/")), /Diário do teste|Como foi hoje/);
});
for (const p of [
  "/blog/",
  "/blog/biblioteca/",
  "/blog/estudos/",
  "/blog/galeria/",
  "/blog/novidades/",
  "/painel/diario",
])
  await teste(`abre ${p}`, () => pagina(p));
await teste("a versão do celular tem A no fim", async () => assert.match(await pagina("/painel/versoes"), /\d+\.\d+A/));
await teste("escrever o dia", async () => {
  const r = await pedir("/painel/diario/rapido", { texto: "Testando no celular", humor: "Calma" });
  assert.equal(r.status, 303);
});
await teste("Estudos: prova em 3 dias e matéria", async () => {
  const r = await pedir("/painel/configurar", {
    parte: "estudos",
    acao: "pronto",
    prova: "Prova do teste",
    data: daqui(3),
    materias: "Português",
  });
  assert.equal(r.status, 303);
  await espera(async () => assert.match(await pagina("/blog/estudos/"), /Prova do teste/));
});
await teste("ligar o lembrete (escrever e estudos)", async () => {
  const r = await pedir("/painel/lembrete/ligar", { hora: "23:59", escrever: "on", estudos: "on", metas: "on" });
  assert.equal(r.status, 303);
  assert.match(await pagina("/painel/notificacoes"), /Ligado, às 23:59/);
});

// O celular simulado (ADB vem do testar-apk.sh): a janela do aplicativo, a tela do Android e o pacote.
const PACOTE = "app.meudiario.android",
  adb = (...a) => execFileSync(process.env.ADB, a, { encoding: "utf8" }),
  dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const por = (arquivo, nome) => {
  execFileSync(process.env.ADB, ["push", arquivo, "/data/local/tmp/leve.zip"], { stdio: "ignore" });
  adb(
    "shell",
    `run-as ${PACOTE} sh -c 'mkdir -p files/diario/.estado/versoes && cp /data/local/tmp/leve.zip files/diario/.estado/versoes/${nome}'`,
  );
};
// chama a ponte do aplicativo pela janela dele (o aplicativo de teste deixa a janela ser examinada)
// (espera a janela aparecer: depois de religar, o diário e a janela demoram a voltar)
const naJanela = async (js) => {
  const alvo = await espera(async () => {
    const pid = adb("shell", "cat /proc/net/unix").match(/@webview_devtools_remote_(\d+)/)?.[1];
    assert.ok(pid, "não achei a janela do aplicativo");
    adb("forward", "tcp:9339", `localabstract:webview_devtools_remote_${pid}`);
    const alvos = await (await fetch("http://127.0.0.1:9339/json")).json();
    const a = alvos.find((a) => a.url.startsWith("http://127.0.0.1:18090"));
    assert.ok(a, "a janela não está no diário");
    return a;
  }, 120000);
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((ok, erro) => ((ws.onopen = ok), (ws.onerror = erro)));
  ws.send(
    JSON.stringify({
      id: 1,
      method: "Runtime.evaluate",
      params: { expression: js, awaitPromise: true, returnByValue: true },
    }),
  );
  const m = await new Promise((ok) => (ws.onmessage = ok));
  ws.close();
  adb("forward", "--remove", "tcp:9339");
  return JSON.parse(m.data).result?.result?.value;
};
// o que está escrito na tela do celular agora (fora da janela do diário: a trava, a tela da digital)
// (um aviso "… isn't responding" de outro aplicativo do celular simulado é fechado com "Wait")
const naTela = () => {
  // a leitura da tela às vezes falha com o celular simulado ocupado ("null root node"): tenta de novo
  for (let i = 0; ; i++)
    try {
      adb("shell", "uiautomator dump /data/local/tmp/tela.xml");
      break;
    } catch (e) {
      if (i >= 4) throw e;
      execFileSync("sleep", ["2"]);
    }
  const xml = adb("shell", "cat /data/local/tmp/tela.xml");
  const b = xml.match(/resource-id="android:id\/aerr_wait"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
  if (b) {
    adb("shell", `input tap ${(+b[1] + +b[3]) >> 1} ${(+b[2] + +b[4]) >> 1}`);
    return naTela();
  }
  return xml;
};
const digitarPin = async () => {
  await espera(async () => assert.match(naTela(), /lockPassword|auth_credential/), 30000);
  adb("shell", "input text 1234");
  adb("shell", "input keyevent 66");
  await dorme(2500);
};
const entrar = () => pedir("/entrar", { nome: "Teste", senha: "senha-de-teste" });
const versao = async () => {
  let r = await pedir("/painel/versoes");
  if (r.status !== 200) {
    await entrar();
    r = await pedir("/painel/versoes");
  }
  assert.equal(r.status, 200);
  return (await r.text()).match(/Meu Diário ([\d.]+A)/)?.[1];
};
// entra com o perfil de teste também na janela do aplicativo (os pedidos acima usam outro biscoito)
const entrarNaJanela = () =>
  naJanela(
    'fetch("/entrar",{method:"POST",body:new URLSearchParams({nome:"Teste",senha:"senha-de-teste"})}).then(r=>r.status)',
  );
if (process.env.ADB && process.env.LEVE_OK) {
  console.log("\nAtualização leve (só o programa)");
  await teste("o pacote leve aparece pronto para usar", async () => {
    por(process.env.LEVE_OK, "0.99.1.programa.zip");
    // logo depois do lembrete, o diário do celular pode estar religando: espera ele responder
    await espera(async () => {
      const h = await pagina("/painel/versoes");
      assert.match(h, /atualizarPrograma\("0\.99\.1\.programa\.zip"\)/);
      assert.match(h, /sem instalar nada/);
    }, 60000);
  });
  await teste("trocar o programa sem instalar nada", async () => {
    await naJanela('MeuDiarioApp.atualizarPrograma("0.99.1.programa.zip")');
    await dorme(4000);
    await espera(async () => assert.equal(await versao(), "0.99.1A"), 180000);
    assert.doesNotMatch(adb("shell", `run-as ${PACOTE} ls files/diario/.estado`), /programa-(anterior|novo)/);
    assert.match(await pagina("/blog/"), /Diário do teste/, "as anotações sumiram");
  });
  await teste("no automático, o pacote leve entra quando o diário religa", async () => {
    por(process.env.LEVE_AUTO, "0.99.3.programa.zip");
    assert.equal((await pedir("/painel/versoes/modo", { modo: "auto" })).status, 303);
    await espera(async () =>
      assert.match(adb("shell", `run-as ${PACOTE} cat files/trocar-programa.txt`), /0\.99\.3\.programa\.zip/),
    );
    adb("shell", `am force-stop ${PACOTE}`);
    adb("shell", `am start -W -n ${PACOTE}/.Principal`);
    await dorme(4000);
    await espera(async () => assert.equal(await versao(), "0.99.3A"), 180000);
    assert.match(adb("shell", `run-as ${PACOTE} cat files/rede.txt`), /limite/);
    await entrar();
    assert.equal((await pedir("/painel/versoes/modo", { modo: "perguntar" })).status, 303);
    assert.match(await pagina("/painel/versoes"), /value="perguntar" checked/);
  });
  await teste("um pacote com defeito volta sozinho para o anterior", async () => {
    por(process.env.LEVE_QUEBRADO, "0.99.4.programa.zip");
    adb("logcat", "-c");
    await naJanela('MeuDiarioApp.atualizarPrograma("0.99.4.programa.zip")');
    await dorme(4000);
    await espera(async () => assert.equal(await versao(), "0.99.3A"), 180000);
    assert.match(adb("logcat", "-d", "-s", "MeuDiario"), /voltando para o anterior/, "o aplicativo não tentou a troca");
    assert.doesNotMatch(
      await pagina("/painel/versoes"),
      /0\.99\.4\.programa/,
      "o pacote com defeito continuou oferecido",
    );
    assert.doesNotMatch(adb("shell", `run-as ${PACOTE} ls files/diario/.estado`), /programa-(anterior|novo)/);
    assert.match(await pagina("/blog/"), /Diário do teste/, "as anotações sumiram");
  });
}
if (process.env.ADB) {
  console.log("\nCompartilhar, áudio e trava");
  const enviarParaODiario = (extras) =>
    adb("shell", `am start -W -a android.intent.action.SEND -t text/plain ${extras} -n ${PACOTE}/.Principal`);
  await teste("compartilhar um link abre o Web já preenchido", async () => {
    await espera(entrar, 180000);
    await entrarNaJanela();
    enviarParaODiario(
      "--es android.intent.extra.TEXT https://exemplo.com/artigo --es android.intent.extra.SUBJECT Artigo",
    );
    await espera(async () => assert.match(await naJanela("location.href"), /\/painel\/web\?link=https/), 30000);
    assert.equal(await naJanela('document.querySelector("[name=link]").value'), "https://exemplo.com/artigo");
    assert.equal(await naJanela('document.querySelector("[name=titulo]").value'), "Artigo");
  });
  await teste("o botão Uma frase do widget abre o diário no campo da frase do dia", async () => {
    adb("shell", `am start -W -a android.intent.action.VIEW -d meudiario://abrir/blog/frase -n ${PACOTE}/.Principal`);
    // a página abre no começo do diário, com o campo da frase (o foco depende do celular estar desbloqueado)
    await espera(async () => {
      assert.match(await naJanela("location.pathname"), /^\/blog\/$/);
      assert.doesNotMatch(await naJanela("location.search"), /frase/);
      assert.equal(await naJanela("!!document.getElementById('hoje')"), true);
    }, 30000);
  });
  await teste("compartilhar um texto abre uma folha com ele", async () => {
    enviarParaODiario(
      "--es android.intent.extra.TEXT 'Um\ pensamento\ que\ veio\ de\ outro\ aplicativo\ e\ precisa\ ser\ guardado'",
    );
    await espera(
      async () =>
        assert.match(await naJanela('document.getElementById("folha")?.textContent || ""'), /pensamento que veio/),
      30000,
    );
    assert.doesNotMatch(await naJanela("location.search"), /compartilhado/, "recarregar traria de novo");
  });
  await teste("gravar um áudio: o microfone liberado e o áudio guardado", async () => {
    adb("shell", `pm grant ${PACOTE} android.permission.RECORD_AUDIO`);
    await naJanela('location.href = "/painel/diario"');
    await espera(async () => assert.equal(await naJanela('document.getElementById("gravar")?.hidden'), false), 30000);
    // o celular simulado liga sem som (-no-audio): sem microfone de verdade, mas a permissão tem de passar
    const mic = await naJanela(
      'navigator.mediaDevices.getUserMedia({audio:true}).then(f=>(f.getTracks().forEach(t=>t.stop()),"ok"),e=>e.name)',
    );
    assert.notEqual(mic, "NotAllowedError", "o aplicativo não liberou o microfone para o diário");
    const nome = await naJanela(`(async () => {
      const b = new Uint8Array(400); b.set([0x1a, 0x45, 0xdf, 0xa3]);
      const url = await new Promise((ok) => { const l = new FileReader(); l.onload = () => ok(l.result); l.readAsDataURL(new Blob([b], { type: "audio/webm" })); });
      const r = await fetch("/painel/diario/audio", { method: "POST", body: new URLSearchParams({ audio: url }) });
      return r.ok ? r.text() : "erro " + r.status;
    })()`);
    assert.match(nome, /^[\w-]+\.webm$/);
    assert.match(adb("shell", `run-as ${PACOTE} ls files/diario/fotos`), new RegExp(nome));
  });
  await teste("trancar com o PIN do celular", async () => {
    adb("shell", "locksettings set-pin 1234");
    try {
      await naJanela('location.href = "/painel/trava"');
      await espera(async () => assert.equal(await naJanela("MeuDiarioApp.trava()"), "desligada"), 30000);
      await naJanela("MeuDiarioApp.mudarTrava(true)");
      await digitarPin();
      await espera(async () => assert.equal(await naJanela("MeuDiarioApp.trava()"), "ligada"));
      adb("shell", `am force-stop ${PACOTE}`);
      adb("shell", `am start -W -n ${PACOTE}/.Principal`);
      await digitarPin(); // a tela da digital aparece sozinha ao abrir
      await espera(async () => assert.doesNotMatch(naTela(), /O diário está trancado/), 20000);
      await espera(async () => assert.equal(await naJanela("MeuDiarioApp.trava()"), "ligada"), 60000);
      await naJanela("MeuDiarioApp.mudarTrava(false)");
      await digitarPin();
      await espera(async () => assert.equal(await naJanela("MeuDiarioApp.trava()"), "desligada"));
      // ligada de novo e o PIN tirado do celular: a trava sai sozinha, para o diário não ficar preso
      await naJanela("MeuDiarioApp.mudarTrava(true)");
      await digitarPin();
      await espera(async () => assert.equal(await naJanela("MeuDiarioApp.trava()"), "ligada"));
      adb("shell", "locksettings clear --old 1234");
      adb("shell", `am force-stop ${PACOTE}`);
      adb("shell", `am start -W -n ${PACOTE}/.Principal`);
      await espera(async () => assert.equal(await naJanela("MeuDiarioApp.trava()"), "sem-bloqueio"), 60000);
      assert.doesNotMatch(naTela(), /O diário está trancado/);
    } finally {
      try {
        adb("shell", "locksettings clear --old 1234");
      } catch {} // já tirado
    }
  });
}
console.log(
  `  ${ok} passaram${instaveis ? ` (${instaveis} só na 2ª tentativa)` : ""}${falhas ? `, ${falhas} falharam` : ""}.`,
);
process.exit(falhas ? 1 : 0);
