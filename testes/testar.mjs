// npm run testar: monta um diário de exemplo do zero numa pasta temporária e confere o principal.
// Não toca nas suas anotações: copia o programa para a pasta temporária e usa só dados inventados.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CODIGO, diarioDeExemplo } from "./exemplo.mjs";

let ok = 0,
  falhas = 0,
  diario,
  PASTA,
  pedir;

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

console.log("Montando um diário de exemplo...");
try {
  diario = await diarioDeExemplo();
  ({ pasta: PASTA, pedir } = diario);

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

  await teste("Fotos: a galeria mostra as fotos dos textos", async () => {
    fs.copyFileSync(path.join(CODIGO, "app/icone-192.png"), path.join(PASTA, "fotos/teste.png"));
    await enviar("/painel/diario", {
      titulo: "Com foto",
      texto: "Olha só.\n\n![Ícone](/fotos/teste.png)",
      data: new Date().toLocaleDateString("sv-SE"),
      onde: "pagina",
    });
    await espera(async () =>
      assert.match(await pagina("/blog/galeria/"), /<img src="\/blog\/fotos\/teste\.png" alt="Ícone"/),
    );
  });
  await teste("Livro do ano: capa, números e os textos do mês", async () => {
    const ano = new Date().getFullYear();
    const h = await pagina(`/painel/livro?ano=${ano}&frases=1&listas=1&ver=1`);
    assert.match(h, new RegExp(`<section class="livro-capa">[\\s\\S]*<h1>${ano}</h1>`));
    assert.match(h, /O ano em números/);
    assert.match(h, /Frase de teste/);
  });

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
  await teste("avisos de Estudos para o celular: revisão amanhã e contagem da prova", async () => {
    const amanha = new Date(Date.now() + 864e5).toLocaleDateString("sv-SE");
    const avisos = await espera(async () => {
      const a = JSON.parse(fs.readFileSync(path.join(PASTA, ".estado/lembrar-estudos.json"), "utf8"));
      assert.ok(
        a.some((x) => x.data === amanha && /1 revisão/.test(x.titulo)),
        "sem a revisão de amanhã",
      );
      return a;
    });
    const { lembretesDeEstudos } = await import(path.join(PASTA, "config/estudos.js"));
    const prova = lembretesDeEstudos([{ formato: "prova", titulo: "TRF", data: "2030-01-10" }], "2030-01-01", 10);
    assert.deepEqual(
      prova.map((x) => x.titulo),
      [
        "TRF: faltam 7 dias",
        "TRF: faltam 6 dias",
        "TRF: faltam 5 dias",
        "TRF: faltam 4 dias",
        "TRF: faltam 3 dias",
        "TRF: faltam 2 dias",
        "TRF: amanhã",
        "Hoje é a prova: TRF",
      ],
    );
    assert.ok(avisos.length <= 120);
  });
  await teste("Levar para a agenda: arquivo .ics com revisões e prova", async () => {
    const r = await pedir("/painel/estudos/agenda.ics");
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-type"), /text\/calendar/);
    const ics = await r.text();
    assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
    assert.match(ics, /SUMMARY:Prova: Prova de exemplo/);
    assert.match(ics, /SUMMARY:Revisar: Crase \(/);
    assert.ok(
      ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75),
      "linha longa demais",
    );
    assert.match(await pagina("/blog/estudos/"), /calendar\.google\.com\/calendar\/render\?action=TEMPLATE/);
  });
  await teste("acertos maiores que questões são recusados", async () => {
    const m = dados("estudos").find((i) => i.formato === "matéria");
    await enviar("/painel/estudos/estudar", { id: m.id, minutos: "10", questoes: "2", acertos: "5" }, 400);
  });

  console.log("\nLembretes, avisos e dicas");
  await teste("a tela abre com tudo ligado", async () => {
    const h = await pagina("/painel/notificacoes");
    assert.match(h, /name="retrospectiva" value="sim" role="switch" checked/);
    assert.match(h, /name="modelos" value="sim" role="switch" checked/);
  });
  await teste("desligar avisos e dicas some com eles", async () => {
    await enviar("/painel/avisos/salvar", { versao: "sim", sincronia: "sim", dicas: "nunca" });
    const site = dados("site");
    assert.equal(site.avisos.retrospectiva, false);
    assert.equal(site.avisos.primeiraVez, false);
    assert.equal(site.dicas, "nunca");
    assert.match(await pagina("/painel/diario"), /data-convite="nao"/);
    await espera(async () => {
      const web = await pagina("/blog/web/");
      assert.doesNotMatch(web, /class="configurar"/, "o cartão de primeira vez continuou");
      assert.match(web, /data-dicas="nunca"/);
      assert.doesNotMatch(await pagina("/blog/"), /class="chamada-retro"/, "o cartão da retrospectiva continuou");
    });
    const a = await (await pedir("/painel/avisos")).json();
    assert.equal(a.relatorio, undefined);
  });
  await teste("uma escolha só (Não mostrar mais) e quando mostrar dicas inválido", async () => {
    await enviar("/painel/avisos/salvar", { chave: "modelos", ligado: "sim" });
    assert.equal(dados("site").avisos.modelos, true);
    await enviar("/painel/avisos/salvar", { chave: "xyz", ligado: "sim" }, 400);
    await enviar("/painel/avisos/salvar", { dicas: "às vezes" }, 400);
  });
  await teste("religar tudo traz de volta", async () => {
    const tudo = Object.fromEntries(
      ["versao", "novidades", "relatorio", "sincronia", "retrospectiva", "primeiraVez", "modelos"].map((k) => [
        k,
        "sim",
      ]),
    );
    await enviar("/painel/avisos/salvar", { ...tudo, dicas: "sempre" });
    await espera(async () => assert.match(await pagina("/blog/web/"), /class="configurar"/));
  });
  await teste("o endereço antigo do Lembrete leva à tela nova", async () => {
    const r = await pedir("/painel/lembrete");
    assert.equal(r.status, 303);
    assert.match(r.headers.get("location"), /\/painel\/notificacoes/);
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
  diario?.fechar();
}
console.log(`\n${ok} testes passaram${falhas ? `, ${falhas} falharam` : ""}.`);
console.log(falhas ? "Há problemas: veja os ✗ acima." : "Tudo certo nos testes.");
process.exit(falhas ? 1 : 0);
