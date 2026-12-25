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
    "/painel/opiniao",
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
  await teste("Primeiros passos: escolher as partes deixa só elas no menu", async () => {
    const titulo = dados("site").titulo,
      todas = [
        "usarLivros",
        "usarFilmes",
        "usarMusicas",
        "usarMetas",
        "usarWeb",
        "usarJogos",
        "usarReceitas",
        "usarEstudos",
      ];
    await enviar("/painel/comecar", { titulo, partesEscolhidas: "sim", usarLivros: "sim", usarEstudos: "sim" });
    const s = dados("site");
    assert.deepEqual(
      todas.filter((k) => s[k]),
      ["usarLivros", "usarEstudos"],
    );
    // sem o passo das partes (quem pula), nada muda nelas
    await enviar("/painel/comecar", { titulo });
    assert.equal(dados("site").usarFilmes, false);
    // de volta como estava, para os outros testes
    await enviar("/painel/comecar", {
      titulo,
      partesEscolhidas: "sim",
      ...Object.fromEntries(todas.map((k) => [k, "sim"])),
    });
    assert.equal(dados("site").usarReceitas, true);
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
  await teste("áudio no texto: guardar, tocar na página e uma linha no papel", async () => {
    const webm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(300, 1)]);
    const r = await pedir("/painel/diario/audio", {
      audio: "data:audio/webm;codecs=opus;base64," + webm.toString("base64"),
    });
    assert.equal(r.status, 200);
    const nome = await r.text();
    assert.match(nome, /^[\w-]+\.webm$/);
    assert.ok(fs.existsSync(path.join(PASTA, "fotos", nome)));
    const falso = await pedir("/painel/diario/audio", {
      audio: "data:audio/webm;base64," + Buffer.alloc(300).toString("base64"),
    });
    assert.equal(falso.status, 400, "aceitou um arquivo que não é áudio");
    await enviar("/painel/diario", {
      titulo: "Com áudio",
      texto: `Escuta.\n\n![Áudio](/fotos/${nome})`,
      data: new Date().toLocaleDateString("sv-SE"),
      onde: "pagina",
    });
    const post = await espera(async () => {
      const link = (await pagina("/blog/")).match(/href="(\/blog\/[^"]+)"[^>]*>[^<]*Com áudio/)?.[1];
      assert.ok(link, "o texto com áudio não apareceu");
      return pagina(link);
    });
    assert.match(
      post,
      new RegExp(`<audio class="audio" controls[^>]*src="/blog/fotos/${nome}"`),
      post.match(/.{0,80}udio.{0,160}/s)?.[0],
    );
    const a = await pedir(`/blog/fotos/${nome}`);
    assert.equal(a.headers.get("content-type"), "audio/webm");
    assert.doesNotMatch(await pagina("/blog/galeria/"), new RegExp(nome), "o áudio entrou na galeria de fotos");
    const ano = new Date().getFullYear();
    assert.match(await pagina(`/painel/livro?ano=${ano}&ver=1`), /Áudio gravado/);
  });
  await teste("Compartilhar do celular: o Web abre com o link e o título", async () => {
    const h = await pagina("/painel/web?link=https%3A%2F%2Fexemplo.com%2Fa&titulo=Uma%20p%C3%A1gina");
    assert.match(h, /value="https:\/\/exemplo\.com\/a"/);
    assert.match(h, /value="Uma página"/);
    assert.doesNotMatch(await pagina("/painel/ajustes"), /Trancar o aplicativo/, "a trava só aparece no celular");
    assert.match(await pagina("/painel/trava"), /só existe no aplicativo do celular/);
  });
  await teste("Livro do ano: capa, números e os textos do mês", async () => {
    const ano = new Date().getFullYear();
    const h = await pagina(`/painel/livro?ano=${ano}&frases=1&listas=1&ver=1`);
    assert.match(h, new RegExp(`<section class="livro-capa">[\\s\\S]*<h1>${ano}</h1>`));
    assert.match(h, /O ano em números/);
    assert.match(h, /Frase de teste/);
  });

  console.log("\nRepetidos");
  await teste("adicionar um filme que já está na fila junta com ele (não fica nas duas prateleiras)", async () => {
    const antes = dados("filmes").length;
    await enviar("/painel/filmes", {
      formato: "filme",
      titulo: "Filme Repetido",
      ano: "1999",
      situacao: "quero assistir",
    });
    await enviar("/painel/filmes", { formato: "filme", titulo: "filme repetido!", situacao: "já vi", nota: "4" });
    const iguais = dados("filmes").filter((f) => /repetido/i.test(f.titulo));
    assert.equal(iguais.length, 1, "ficou guardado duas vezes");
    assert.equal(iguais[0].situacao, "já vi");
    assert.equal(iguais[0].ano, "1999");
    assert.equal(dados("filmes").length, antes + 1);
  });
  await teste("repetidos que chegam de fora (sincronia, versões antigas) viram um só sozinhos", async () => {
    const p = path.join(PASTA, "_data", "filmes.json");
    fs.writeFileSync(
      p,
      JSON.stringify(
        [
          ...dados("filmes"),
          { id: "rep-a", formato: "filme", titulo: "Duas Vezes", situacao: "quero assistir" },
          { id: "rep-b", titulo: "Duas vezes", situacao: "já vi", nota: "5", visto: "2026-12-24" },
        ],
        null,
        2,
      ),
    );
    // qualquer mudança monta as páginas de novo, e a arrumação junta antes
    await enviar("/painel/livros", { titulo: "Livro Qualquer", situacao: "quero ler" });
    await espera(async () => assert.equal(dados("filmes").filter((f) => /duas vezes/i.test(f.titulo)).length, 1));
    const f = dados("filmes").find((f) => /duas vezes/i.test(f.titulo));
    assert.equal(f.situacao, "já vi");
    assert.equal(f.formato, "filme");
    assert.ok(fs.readdirSync(path.join(PASTA, "lixeira")).some((n) => n.includes("rep-a-juntado")));
    // mudar de prateleira na página também nunca deixa dois
    const g = dados("livros").find((l) => l.titulo === "Livro Qualquer");
    fs.writeFileSync(
      path.join(PASTA, "_data", "livros.json"),
      JSON.stringify([...dados("livros"), { ...g, id: "rep-l", situacao: "lido" }], null, 2),
    );
    await enviar("/painel/livros/situacao", { id: g.id, situacao: "lendo" }, 303);
    assert.equal(dados("livros").filter((l) => l.titulo === "Livro Qualquer").length, 1);
  });

  await teste("a regra vale em toda a plataforma: Metas, Estudos e hábitos também não repetem", async () => {
    await enviar("/painel/metas", {
      titulo: "Meta Única",
      formato: "contador",
      alvo: "10",
      unidade: "vezes",
      feito: "2",
      situacao: "em andamento",
    });
    await enviar("/painel/metas", {
      titulo: "meta única",
      formato: "contador",
      alvo: "10",
      unidade: "vezes",
      feito: "5",
      situacao: "em andamento",
    });
    const m = dados("objetivos").filter((x) => /meta única/i.test(x.titulo));
    assert.equal(m.length, 1, "a meta ficou duas vezes");
    await enviar("/painel/estudos", { formato: "matéria", titulo: "Matéria Única" });
    await enviar("/painel/estudos", { formato: "matéria", titulo: "Matéria única" });
    assert.equal(
      dados("estudos").filter((x) => /matéria única/i.test(x.titulo)).length,
      1,
      "a matéria ficou duas vezes",
    );
    // uma prova com o mesmo nome de uma matéria é outra coisa
    await enviar("/painel/estudos", { formato: "prova", titulo: "Matéria Única", data: "2027-03-01" });
    assert.equal(dados("estudos").filter((x) => /matéria única/i.test(x.titulo)).length, 2);
    const { unicos } = await import("../config/repetidos.js");
    assert.deepEqual(unicos(["Ler", "ler ", "Água", "agua", "Correr"]), ["Ler", "Água", "Correr"]);
  });

  console.log("\nEstantes");
  await teste("estilo da estante: escolhido em Personalizar, vale em cada parte", async () => {
    const base = { ordem: "recentes", capas: "medias", legenda: "sim", notas: "sim" };
    assert.match(await pagina("/blog/biblioteca/"), /class="prateleiras" data-estilo="sebo" data-tipo="livros"/);
    assert.match(await pagina("/blog/locadora/"), /class="prateleiras" data-estilo="cinema" data-tipo="filmes"/);
    // Fliperama e Receitas também têm estante, com o próprio estilo
    const f = await pagina("/blog/fliperama/");
    assert.match(f, /data-estilo="gamer" data-tipo="jogos"/);
    assert.match(f, /<section id="estante"/);
    assert.match(await pagina("/blog/receitas/"), /data-estilo="vovo" data-tipo="receitas"/);
    await enviar("/painel/personalizar", { parte: "livros", ...base, estante: "noite" });
    await enviar("/painel/personalizar", { parte: "musicas", ...base, estante: "moderna", discos: "cd" });
    await enviar("/painel/personalizar", { parte: "receitas", ...base, estante: "classica" });
    await enviar("/painel/personalizar", { parte: "filmes", ...base, estante: "lua" }, 400);
    // os estilos feitos para uma parte não valem nas outras
    await enviar("/painel/personalizar", { parte: "filmes", ...base, estante: "vovo" }, 400);
    await enviar("/painel/personalizar", { parte: "jogos", ...base, estante: "pixel" });
    await espera(async () => assert.match(await pagina("/blog/biblioteca/"), /data-estilo="noite"/));
    const d = await espera(async () => {
      const h = await pagina("/blog/discoteca/");
      assert.match(h, /data-estilo="moderna" data-tipo="musicas" data-discos="cd"/);
      return h;
    });
    assert.match(d, /<section id="estante"/);
    // com algo em "Ouvindo agora", o primeiro vai para o aparelho (toca-discos ou de CD)
    if (/class="disco"|class="aparelho"/.test(d)) assert.match(d, /class="aparelho"[^>]*data-cena="c/);
    assert.match(await pagina("/painel/personalizar?parte=musicas"), /name="estante" value="moderna" checked/);
    // de volta ao padrão, para os outros testes
    await enviar("/painel/personalizar", { parte: "livros", padrao: "sim" });
    await enviar("/painel/personalizar", { parte: "musicas", padrao: "sim" });
    await espera(async () => assert.match(await pagina("/blog/receitas/"), /data-estilo="classica"/));
    await enviar("/painel/personalizar", { parte: "receitas", padrao: "sim" });
    await espera(async () => assert.match(await pagina("/blog/fliperama/"), /data-estilo="pixel" data-tipo="jogos"/));
    assert.match(
      await pagina("/painel/personalizar?parte=jogos"),
      /Feitos para[\s\S]*value="gamer"[\s\S]*Outros estilos/,
    );
    await enviar("/painel/personalizar", { parte: "jogos", padrao: "sim" });
  });

  await teste("salvar um ajuste e desfazer: volta como estava", async () => {
    const base = { ordem: "recentes", capas: "medias", legenda: "sim", notas: "sim" };
    await enviar("/painel/personalizar", { parte: "livros", ...base, estante: "nordica" });
    assert.equal(dados("site").categorias.livros.estante, "nordica");
    const r = await enviar("/painel/desfazer-ajuste", {});
    assert.match(r.headers.get("location") || "", /\/painel\/personalizar\?parte=livros/);
    assert.notEqual(dados("site").categorias?.livros?.estante, "nordica");
    assert.match(await pagina("/painel/ajustes"), /voltou como estava/);
    // sem nada para desfazer, só volta para os Ajustes
    assert.match((await enviar("/painel/desfazer-ajuste", {})).headers.get("location") || "", /\/painel\/ajustes/);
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
  await teste("rotina: dias da semana, escala e pausas", async () => {
    const { diaDeEstudo, diaEfetivo, lembretesDeEstudos, motivoDaFolga } = await import(
      path.join(PASTA, "config/estudos.js")
    );
    // 2030-01-05 é sábado; estuda de segunda a sexta
    const util = { dias: [1, 2, 3, 4, 5] };
    assert.equal(diaDeEstudo(util, "2030-01-05"), false);
    assert.equal(diaEfetivo(util, "2030-01-05"), "2030-01-07");
    // escala: 1 dia sim, 1 não, a partir de 2030-01-01
    const escala = { ciclo: { estudo: 1, pausa: 1, desde: "2030-01-01" } };
    assert.deepEqual(
      ["2030-01-01", "2030-01-02", "2030-01-03", "2030-01-04"].map((d) => diaDeEstudo(escala, d)),
      [true, false, true, false],
    );
    // pausa com nome
    const ferias = { pausas: [{ de: "2030-01-02", ate: "2030-01-04", nome: "férias" }] };
    assert.equal(motivoDaFolga(ferias, "2030-01-03"), "férias");
    assert.equal(diaEfetivo(ferias, "2030-01-02"), "2030-01-05");
    // os avisos: nada nos dias livres, tudo no próximo dia de estudo
    const m = [{ formato: "matéria", titulo: "Português", revisoes: [{ assunto: "Crase", data: "2030-01-05" }] }];
    const a = lembretesDeEstudos(m, "2030-01-05", 3, util);
    assert.deepEqual(
      a.map((x) => x.data),
      ["2030-01-07"],
    );
  });
  await teste("Minha rotina: guardar e as revisões seguem", async () => {
    assert.match(await pagina("/painel/rotina"), /Dias da semana em que estudo/);
    const hoje = new Date().getDay();
    const outros = [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== hoje);
    await enviar("/painel/rotina/salvar", { dia: outros.map(String), de: "", ate: "", nome: "" });
    assert.deepEqual(dados("site").rotina.dias, outros);
    await espera(async () => assert.match(await pagina("/blog/estudos/"), /Hoje é dia livre nos estudos/));
    await enviar("/painel/rotina/salvar", { de: "", ate: "" }, 400); // nenhum dia
    await enviar("/painel/rotina/salvar", { dia: ["1"], de: "2030-01-05", ate: "2030-01-01" }, 400);
    await enviar("/painel/rotina/salvar", { dia: ["0", "1", "2", "3", "4", "5", "6"], de: "", ate: "" });
    await espera(async () => assert.doesNotMatch(await pagina("/blog/estudos/"), /Hoje é dia livre/));
  });
  await teste("cartões de revisão: criar, revisar e o intervalo cresce", async () => {
    const m = dados("estudos").find((i) => i.formato === "matéria");
    assert.match(await pagina(`/painel/cartoes?id=${m.id}`), /Nenhum cartão ainda/);
    await enviar("/painel/cartoes/somar", {
      id: m.id,
      frente: "Quando ocorre a crase?",
      verso: "Preposição a + artigo a",
    });
    await enviar("/painel/cartoes/somar", {
      id: m.id,
      frente: "",
      verso: "",
      varios: "Capital do Brasil | Brasília\n2 + 2; 4\nlinha sem resposta",
    });
    const cartoes = dados("estudos").find((i) => i.id === m.id).cartoes;
    assert.equal(cartoes.length, 3);
    await enviar("/painel/cartoes/somar", { id: m.id, frente: "só pergunta", verso: "" }, 400);
    let h = await pagina("/painel/cartoes?revisar");
    assert.match(h, /3 cartões para hoje/);
    const primeiro = h.match(/name="cartao" value="([^"]+)"/)[1];
    let r = await enviar("/painel/cartoes/responder", {
      id: m.id,
      cartao: primeiro,
      resposta: "acertei",
      volta: "/painel/cartoes?revisar",
    });
    assert.equal(r.headers.get("location"), "/painel/cartoes?revisar");
    h = await pagina("/painel/cartoes?revisar");
    const segundo = h.match(/name="cartao" value="([^"]+)"/)[1];
    await enviar("/painel/cartoes/responder", { id: m.id, cartao: segundo, resposta: "errei" });
    const terceiro = (await pagina("/painel/cartoes?revisar")).match(/name="cartao" value="([^"]+)"/)[1];
    await enviar("/painel/cartoes/responder", { id: m.id, cartao: terceiro, resposta: "facil" });
    assert.match(await pagina("/painel/cartoes?revisar"), /Pronto por hoje/);
    const depois = Object.fromEntries(
      dados("estudos")
        .find((i) => i.id === m.id)
        .cartoes.map((c) => [c.id, c]),
    );
    const em = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("sv-SE");
    assert.equal(depois[primeiro].caixa, 1);
    assert.equal(depois[primeiro].proxima, em(2));
    assert.equal(depois[segundo].caixa, 0);
    assert.equal(depois[segundo].proxima, em(1));
    assert.equal(depois[terceiro].caixa, 2);
    assert.equal(depois[terceiro].proxima, em(4));
    await enviar("/painel/cartoes/responder", { id: m.id, cartao: primeiro, resposta: "chute" }, 400);
    // a volta só vai para a própria revisão
    r = await enviar("/painel/cartoes/responder", {
      id: m.id,
      cartao: primeiro,
      resposta: "acertei",
      volta: "https://exemplo.com",
    });
    assert.equal(r.headers.get("location"), "/painel/cartoes?revisar");
    await enviar("/painel/cartoes/apagar", { id: m.id, cartao: primeiro });
    assert.equal(dados("estudos").find((i) => i.id === m.id).cartoes.length, 2);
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

  await teste("resumo da semana: página, contas e o aviso de domingo", async () => {
    const { resumoDaSemana, avisoDaSemana, domingoDaSemana } = await import(path.join(PASTA, "config/semana.js"));
    assert.equal(domingoDaSemana("2030-01-02"), "2030-01-06"); // quarta → domingo
    assert.equal(domingoDaSemana("2030-01-06"), "2030-01-06");
    const r = resumoDaSemana(
      {
        textos: [
          { data: "2030-01-01", humor: ["Alegria"], texto: "um dois três" },
          { data: "2030-01-02", humor: ["Cansaço", "Tristeza"], texto: "quatro" },
          { data: "2029-12-30", humor: ["Alegria"], texto: "fora da semana" },
        ],
        estudos: [
          { formato: "matéria", sessoes: [{ data: "2030-01-03", min: 90 }], revisoes: [{ feita: "2030-01-04" }] },
        ],
        livros: [{ titulo: "Dom Casmurro", terminado: "2030-01-05" }],
      },
      "2030-01-06",
    );
    assert.equal(r.escritos, 2);
    assert.equal(r.palavras, 4);
    assert.deepEqual(r.tons, { bom: 1, meio: 0, dificil: 1 });
    assert.equal(r.estudo, "1 h 30");
    assert.equal(r.revisoes, 1);
    assert.equal(
      avisoDaSemana(r).texto,
      "2 de 7 dias escritos · 1 h 30 de estudo · dias bons e difíceis · terminou Dom Casmurro",
    );
    assert.match(await pagina("/painel/semana"), /dias escritos/);
    assert.match(await pagina("/painel/semana?domingo=2020-01-05"), /Semana seguinte/);
    const aviso = JSON.parse(fs.readFileSync(path.join(PASTA, ".estado/resumo-semana.json"), "utf8"));
    assert.equal(aviso.titulo, "Sua semana no diário");
    assert.equal(aviso.data, domingoDaSemana(new Date().toLocaleDateString("sv-SE")));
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
