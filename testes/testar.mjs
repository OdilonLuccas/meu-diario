// npm run testar: monta um diário de exemplo do zero numa pasta temporária e confere o principal.
// Não toca nas suas anotações: copia o programa para a pasta temporária e usa só dados inventados.
import assert from "node:assert/strict";
import { execFileSync, fork } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CODIGO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PASTA = fs.mkdtempSync(path.join(os.tmpdir(), "meudiario-teste-"));
const PORTA = 18900 + Math.floor(Math.random() * 500),
  CHAVE = "teste-" + Date.now();
let ok = 0,
  falhas = 0,
  diario;

async function teste(nome, fn) {
  try {
    await fn();
    ok++;
    console.log("  ✓", nome);
  } catch (e) {
    falhas++;
    console.log("  ✗", nome, "\n     ", e.message.split("\n").slice(0, 4).join("\n      "));
  }
}

// 1. A cópia do programa, sem as anotações de ninguém
function prepararCopia() {
  const arquivos = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: CODIGO, encoding: "utf8" })
    .split("\n")
    .filter((f) => f && !/^(_data\/|posts\/|capas\/|fotos\/|pessoas\/|node_modules\/|dist\/|lixeira\/)/.test(f));
  for (const f of arquivos) {
    const de = path.join(CODIGO, f);
    if (!fs.existsSync(de) || fs.statSync(de).isDirectory()) continue;
    fs.mkdirSync(path.dirname(path.join(PASTA, f)), { recursive: true });
    fs.copyFileSync(de, path.join(PASTA, f));
  }
  for (const f of ["_data/humores.js", "_data/previa.js", "_data/niveis.json", "posts/posts.11tydata.js"]) {
    fs.mkdirSync(path.dirname(path.join(PASTA, f)), { recursive: true });
    if (fs.existsSync(path.join(CODIGO, f))) fs.copyFileSync(path.join(CODIGO, f), path.join(PASTA, f));
  }
  for (const d of ["capas", "fotos"]) fs.mkdirSync(path.join(PASTA, d), { recursive: true });
  fs.symlinkSync(path.join(CODIGO, "node_modules"), path.join(PASTA, "node_modules"));
}
async function dadosDeExemplo() {
  const { comeco } = await import(path.join(PASTA, "painel/pastas.js"));
  for (const [k, v] of Object.entries(comeco("Teste")))
    fs.writeFileSync(path.join(PASTA, "_data", k + ".json"), JSON.stringify(v, null, 2));
  const hoje = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(hoje - i * 86400e3 * 3).toLocaleDateString("sv-SE");
    fs.writeFileSync(
      path.join(PASTA, "posts", `${d}-2000${String(i).padStart(2, "0")}.md`),
      `---\ndate: ${d}\nhumor: ["Calma"]\nonde: dia\n---\n\nUm dia de exemplo, número ${i}.\n`,
    );
  }
}

// 2. O diário ligado, como a portaria faz
function ligar() {
  return new Promise((pronto, falhou) => {
    diario = fork(path.join(PASTA, "painel/diario.js"), [], {
      cwd: PASTA,
      env: { ...process.env, BLOG_PASTA: PASTA, BLOG_SOQUETE: String(PORTA), BLOG_INTERNA: CHAVE, BLOG_DONO: "1" },
      stdio: ["ignore", "ignore", "pipe", "ipc"],
    });
    let erros = "";
    diario.stderr.on("data", (b) => (erros += b));
    diario.on("message", (m) => m === "pronto" && setTimeout(pronto, 300));
    diario.on("exit", (c) => falhou(new Error("O diário parou (" + c + "): " + erros.slice(-800))));
  });
}
const pedir = (caminho, corpo) =>
  fetch(`http://127.0.0.1:${PORTA}${caminho}`, {
    method: corpo ? "POST" : "GET",
    body: corpo ? new URLSearchParams(corpo) : undefined,
    headers: { "x-blog-interna": CHAVE },
    redirect: "manual",
  });
const pagina = async (caminho) => {
  const r = await pedir(caminho);
  assert.equal(r.status, 200, `${caminho} respondeu ${r.status}`);
  return r.text();
};
const enviar = async (caminho, corpo, esperado = 303) => {
  const r = await pedir(caminho, corpo);
  assert.equal(r.status, esperado, `${caminho} respondeu ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r;
};
const dados = (nome) => JSON.parse(fs.readFileSync(path.join(PASTA, "_data", nome + ".json"), "utf8"));
// a montagem das páginas acontece na fila, depois de cada ação: espera a página nova aparecer
async function espera(fn, ms = 20000) {
  const fim = Date.now() + ms;
  for (;;) {
    try {
      return await fn();
    } catch (e) {
      if (Date.now() > fim) throw e;
      await new Promise((r) => setTimeout(r, 400));
    }
  }
}

console.log("Montando um diário de exemplo em", PASTA);
try {
  prepararCopia();
  await dadosDeExemplo();
  await ligar();

  console.log("\nPáginas");
  for (const p of [
    "/blog/",
    "/blog/biblioteca/",
    "/blog/locadora/",
    "/blog/discoteca/",
    "/blog/fliperama/",
    "/blog/receitas/",
    "/blog/estudos/",
    "/blog/metas/",
    "/blog/web/",
    "/blog/ano/",
    "/blog/novidades/",
    "/blog/retrospectiva/",
    "/painel/diario",
    "/painel/ajustes",
    "/painel/aparencia",
    "/painel/personalizar",
    "/painel/comecar",
    "/painel/versoes",
    "/painel/livros",
    "/painel/estudos?formato=mat%C3%A9ria",
    "/painel/livros/importar",
    "/painel/manual",
  ])
    await teste(`abre ${p}`, () => pagina(p));

  console.log("\nPrimeira vez");
  await teste("o início convida para os hábitos", async () =>
    assert.match(await pagina("/blog/"), /Quer acompanhar alguns hábitos/),
  );
  await teste("Estudos: prova e matérias pelo cartão", async () => {
    await enviar("/painel/configurar", {
      parte: "estudos",
      acao: "pronto",
      prova: "Prova de exemplo",
      data: "2030-01-10",
      materias: "Português\nInformática",
    });
    const e = dados("estudos");
    assert.equal(e.filter((i) => i.formato === "matéria").length, 2);
    assert.ok(e.some((i) => i.formato === "prova" && i.data === "2030-01-10"));
  });
  await teste("hábitos escolhidos aparecem no início", async () => {
    await enviar("/painel/configurar", { parte: "diario", acao: "pronto", habito: "Caminhar", outro: "Ler" });
    await espera(async () => assert.match(await pagina("/blog/"), /Hábitos de hoje[\s\S]*Caminhar/));
  });
  await teste("parte desconhecida é recusada", () => enviar("/painel/configurar", { parte: "x", acao: "pronto" }, 400));
  await teste("Não vou usar tira a parte", async () => {
    await enviar("/painel/configurar", { parte: "receitas", acao: "desligar" });
    assert.equal(dados("site").usarReceitas, false);
  });

  console.log("\nDiário");
  await teste("Como foi hoje guarda a frase", async () => {
    const antes = fs.readdirSync(path.join(PASTA, "posts")).length;
    await enviar("/painel/diario/rapido", { texto: "Frase de teste", humor: "Calma" });
    assert.equal(fs.readdirSync(path.join(PASTA, "posts")).length, antes + 1);
  });
  await teste("marcar hábito", async () => {
    await enviar("/painel/habitos", { habito: "Caminhar" });
    assert.ok(Object.values(dados("habitos").dias).some((l) => l.includes("Caminhar")));
  });
  await teste("hábito inventado é recusado", () => enviar("/painel/habitos", { habito: "Voar" }, 400));
  await teste("texto trancado sem o formato certo é recusado", () =>
    enviar("/painel/diario", { titulo: "x", texto: "não cifrado", trancado: "sim", data: "2030-01-01" }, 400),
  );

  console.log("\nEstudos");
  await teste("anotar estudo cria as revisões", async () => {
    const m = dados("estudos").find((i) => i.formato === "matéria");
    await enviar("/painel/estudos/estudar", {
      id: m.id,
      assunto: "Crase",
      minutos: "25",
      questoes: "10",
      acertos: "8",
    });
    const depois = dados("estudos").find((i) => i.id === m.id);
    assert.equal(depois.sessoes.length, 1);
    assert.equal(depois.revisoes.length, 3);
  });
  await teste("acertos maiores que questões são recusados", async () => {
    const m = dados("estudos").find((i) => i.formato === "matéria");
    await enviar("/painel/estudos/estudar", { id: m.id, minutos: "10", questoes: "2", acertos: "5" }, 400);
  });

  console.log("\nNovidades e atualização");
  await teste("Novidades de perfil novo: só depois de atualizar", async () => {
    const a = await (await pedir("/painel/avisos")).json();
    assert.ok(Array.isArray(a.novidades));
    await enviar("/painel/novidades/vista", {});
    assert.deepEqual((await (await pedir("/painel/avisos")).json()).novidades, []);
  });
  await teste("o arquivo das Novidades está certo", async () => {
    const { lerNovidades, NOME_MIDIA } = await import(path.join(PASTA, "config/novidades.js"));
    const lista = lerNovidades(PASTA);
    assert.ok(lista.length, "novidades/novidades.json vazio ou com erro");
    for (const n of lista)
      for (const d of n.destaques)
        if (d.midia) {
          assert.match(d.midia, NOME_MIDIA);
          assert.ok(fs.existsSync(path.join(PASTA, "novidades/midia", d.midia)), "falta " + d.midia);
        }
  });
  await teste("imagem da próxima versão com nome estranho é recusada", async () => {
    const r = await pedir("/painel/novidades/proxima/0.99.0/0.99/..%2F..%2Fsite.json");
    assert.notEqual(r.status, 200);
  });
  await teste("versão do GitHub: arquivo alterado é recusado; o certo é aceito", async () => {
    const chave = path.join(os.homedir(), ".config/meu-diario/assinatura/chave.pem");
    execFileSync(
      process.execPath,
      [path.join(CODIGO, "testes/versao-github.mjs"), PASTA, fs.existsSync(chave) ? chave : ""],
      {
        stdio: "pipe",
      },
    );
  });
} catch (e) {
  falhas++;
  console.log("\n✗", e.message);
} finally {
  diario?.removeAllListeners("exit");
  diario?.kill();
  fs.rmSync(PASTA, { recursive: true, force: true });
}
console.log(`\n${ok} testes passaram${falhas ? `, ${falhas} falharam` : ""}.`);
console.log(falhas ? "Há problemas: veja os ✗ acima." : "Tudo certo nos testes.");
process.exit(falhas ? 1 : 0);
