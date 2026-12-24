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
async function teste(nome, fn) {
  try {
    await fn();
    ok++;
    console.log("  ✓", nome);
  } catch (e) {
    falhas++;
    console.log("  ✗", nome, "\n     ", e.message.split("\n").slice(0, 3).join("\n      "));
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

// A atualização leve (só o programa): ADB e LEVE_OK/LEVE_QUEBRADO vêm do testar-apk.sh (pacotes 0.99.1 e 0.99.2)
if (process.env.ADB && process.env.LEVE_OK) {
  console.log("\nAtualização leve (só o programa)");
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
  const naJanela = async (js) => {
    const pid = adb("shell", "cat /proc/net/unix").match(/@webview_devtools_remote_(\d+)/)?.[1];
    assert.ok(pid, "não achei a janela do aplicativo");
    adb("forward", "tcp:9339", `localabstract:webview_devtools_remote_${pid}`);
    const alvos = await (await fetch("http://127.0.0.1:9339/json")).json();
    const alvo = alvos.find((a) => a.url.startsWith("http://127.0.0.1:18090"));
    assert.ok(alvo, "a janela não está no diário");
    const ws = new WebSocket(alvo.webSocketDebuggerUrl);
    await new Promise((ok, erro) => ((ws.onopen = ok), (ws.onerror = erro)));
    ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: js } }));
    await new Promise((ok) => (ws.onmessage = ok));
    ws.close();
    adb("forward", "--remove", "tcp:9339");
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
  await teste("o pacote leve aparece pronto para usar", async () => {
    por(process.env.LEVE_OK, "0.99.1.programa.zip");
    const h = await pagina("/painel/versoes");
    assert.match(h, /atualizarPrograma\("0\.99\.1\.programa\.zip"\)/);
    assert.match(h, /sem instalar nada/);
  });
  await teste("trocar o programa sem instalar nada", async () => {
    await naJanela('MeuDiarioApp.atualizarPrograma("0.99.1.programa.zip")');
    await dorme(4000);
    await espera(async () => assert.equal(await versao(), "0.99.1A"), 180000);
    assert.doesNotMatch(adb("shell", `run-as ${PACOTE} ls files/diario/.estado`), /programa-(anterior|novo)/);
    assert.match(await pagina("/blog/"), /Diário do teste/, "as anotações sumiram");
  });
  await teste("um pacote com defeito volta sozinho para o anterior", async () => {
    por(process.env.LEVE_QUEBRADO, "0.99.2.programa.zip");
    adb("logcat", "-c");
    await naJanela('MeuDiarioApp.atualizarPrograma("0.99.2.programa.zip")');
    await dorme(4000);
    await espera(async () => assert.equal(await versao(), "0.99.1A"), 180000);
    assert.match(adb("logcat", "-d", "-s", "MeuDiario"), /voltando para o anterior/, "o aplicativo não tentou a troca");
    assert.doesNotMatch(
      await pagina("/painel/versoes"),
      /0\.99\.2\.programa/,
      "o pacote com defeito continuou oferecido",
    );
    assert.doesNotMatch(adb("shell", `run-as ${PACOTE} ls files/diario/.estado`), /programa-(anterior|novo)/);
    assert.match(await pagina("/blog/"), /Diário do teste/, "as anotações sumiram");
  });
}
console.log(`  ${ok} passaram${falhas ? `, ${falhas} falharam` : ""}.`);
process.exit(falhas ? 1 : 0);
