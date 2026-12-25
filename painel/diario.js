// O diário de uma pessoa: mostra as páginas e recebe o que é salvo.
// Só a portaria (servidor.js) fala com ele, depois de conferir quem entrou.
import { comDesfazer, desfazer } from "./desfazer.js";
import fs from "node:fs/promises";
import { timingSafeEqual } from "node:crypto";
import http from "node:http";
import path from "node:path";
import { ENDERECO } from "../config/endereco.js";
import { baixar, buscar } from "./buscar.js";
import * as celular from "./celular.js";
import * as nuvens from "./nuvens.js";
import { conferirSenhaDoDono, emailDe, entrar, limitar } from "./pessoas.js";
import * as email from "./email.js";
import * as sincronia from "./sincronia.js";
import { agora, ANDROID, CODIGO, doAparelho, DONO, erro, esc, LINUX, lerCorpo, lerDados, RAIZ } from "./comum.js";
import { copiar } from "./copia.js";
import { copiaDoDia, restaurarCopia } from "./copia-local.js";
import {
  apagar,
  salvar,
  juntados,
  juntarRepetidos,
  salvarAparencia,
  salvarAudio,
  salvarFoto,
  salvarRapido,
  salvarRedes,
  somarOuvido,
  marcarHabito,
  listar,
} from "./dados.js";
import { restaurar } from "./lixeira.js";
import { avisar, desligarLembrete, ligarLembrete } from "./lembrete.js";
import { montar, naFila, PREVIA } from "./montar.js";
import { naPagina } from "./na-pagina.js";
import { guardarPendente, tirarPendente } from "./pendente.js";
import { paginaAparencia, paginaComecar } from "./tela-aparencia.js";
import { paginaEscrever } from "./tela-escrever.js";
import { paginaPersonalizar, salvarPersonalizar } from "./tela-personalizar.js";
import { paginaExportar } from "./tela-exportar.js";
import { paginaLivro } from "./tela-livro.js";
import { paginaAvisos, salvarAvisos } from "./tela-avisos.js";
import { paginaRotina, salvarRotina } from "./tela-rotina.js";
import { acaoCartoes, paginaCartoes } from "./tela-cartoes.js";
import { paginaSemana } from "./tela-semana.js";
import { paginaTrava } from "./tela-trava.js";
import { TIPOS_AUDIO } from "../config/midia.js";
import { ligado } from "../config/avisos.js";
import { paginaCodigo, paginaPacote } from "./tela-pacote.js";
import * as pacote from "./pacote.js";
import * as atualizacoes from "./atualizacoes.js";
import * as github from "./github-versoes.js";
import * as novidades from "./novidades.js";
import { configurar, salvarComeco } from "./configurar.js";
import { htmlNovidade } from "../config/novidades.js";
import { icsDosEstudos } from "../config/estudos.js";
import { randomUUID } from "node:crypto";
import { mesPassado, paginaRelatorio, temRelatorio } from "./relatorio.js";
import { imagemDoManual, paginaManual } from "./tela-manual.js";
import { casca, pagina, paginaLista } from "./telas.js";
import {
  paginaVersoes,
  paginaAjustes,
  paginaCelular,
  paginaCopia,
  paginaLixeira,
  paginaProcurar,
  paginaSincronia,
  paginaOpiniao,
} from "./telas-extras.js";
import { importarJogos, paginaImportarJogos } from "./importar-jogos.js";
import { importarLivros, paginaImportarLivros } from "./importar-livros.js";
import { NA_PAGINA, TEM_CAPA, TIPOS } from "./tipos.js";

// Arquivos que as telas do painel pedem ao navegador.
const SCRIPTS = {
  "aparencia.js": "config/aparencia.js",
  "aparencia-ao-vivo.js": "painel/navegador/aparencia-ao-vivo.js",
  "editor.js": "painel/navegador/editor.js",
  "escrever.js": "painel/navegador/escrever.js",
  "imagem.js": "painel/navegador/imagem.js",
  "itens.js": "config/itens.js",
  "personalizar.js": "config/personalizar.js",
  "turndown.js": "node_modules/turndown/lib/turndown.browser.es.js",
};
// Só do perfil principal; e o que depende de programas do Linux (systemd, git, Tailscale).
const SO_DO_DONO = ["lembrete", "celular", "sincronia", "versoes"],
  SO_LINUX = ["lembrete", "celular"];
// A cópia no GitHub é só do perfil principal, no Linux; a cópia neste computador é de todos.
const COM_GITHUB = DONO && LINUX;
const TELAS = {
  aparencia: paginaAparencia,
  personalizar: paginaPersonalizar,
  comecar: paginaComecar,
  procurar: paginaProcurar,
  lixeira: paginaLixeira,
  copia: paginaCopia,
  celular: paginaCelular,
  sincronia: paginaSincronia,
  manual: paginaManual,
  exportar: paginaExportar,
  livro: paginaLivro,
  notificacoes: paginaAvisos,
  rotina: paginaRotina,
  cartoes: paginaCartoes,
  semana: paginaSemana,
  trava: paginaTrava,
  relatorio: paginaRelatorio,
  pacote: paginaPacote,
  ajustes: paginaAjustes,
  versoes: paginaVersoes,
  opiniao: paginaOpiniao,
};
const MIME = {
  ".js": "text/javascript; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ...TIPOS_AUDIO,
};

let montadoEm = agora().slice(0, 10);
// Do perfil principal: a sincronia com os outros computadores. Roda ao ligar, a cada 5 minutos e logo depois de salvar.
let ultimoUso = Date.now(); // o último pedido de quem usa o diário (o automático espera ele ficar parado)
let proxima = null,
  quando = 0;
async function sincroniza() {
  proxima = null;
  try {
    const r = await sincronia.sincronizar(naFila);
    if (r.conta) process.send?.({ conta: r.conta });
    if (r.mudou) await naFila(montar);
  } catch (e) {
    console.error("Sincronia:", e.stderr || e.message);
  } finally {
    if (DONO && process.platform === "win32")
      await atualizacoes
        .limparVersoes()
        .then(() => atualizacoes.talvezInstalarSozinho(ultimoUso, naFila))
        .catch((e) => console.error("Atualização:", e.message));
    agenda(5 * 60_000);
  }
}
// remonta as páginas um pouco depois (várias mudanças seguidas viram uma montagem só)
let montagem = null;
function montarDepois(ms = 20_000) {
  clearTimeout(montagem);
  montagem = setTimeout(() => naFila(montar).catch((e) => console.error("Montar:", e.message)), ms);
}
function agenda(ms) {
  if (!DONO || (proxima && quando <= Date.now() + ms)) return; // já marcada para antes
  clearTimeout(proxima);
  quando = Date.now() + ms;
  proxima = setTimeout(sincroniza, ms);
}
process.on("message", (m) => m === "sincronizar" && agenda(3000));
// a primeira montagem espera a sincronia: num computador novo, o diário chega antes de aparecer
const primeira = (async () => {
  if (DONO && (await sincronia.config()).novo) await sincroniza();
  else agenda(5000);
  await naFila(montar);
})().catch((e) => console.error(e));
// a cópia do dia neste computador: logo depois de ligar e, se ficar ligado, a cada 6 horas
const copiaLocal = () =>
  naFila(() => copiaDoDia())
    .catch((e) => console.error("Cópia do dia:", e.message))
    .finally(() => setTimeout(copiaLocal, 6 * 3600_000).unref());
primeira.then(() => setTimeout(copiaLocal, 20_000).unref());
// episódio novo das séries que estou assistindo: um minuto depois de ligar e a cada 6 horas
const series = () =>
  naFila(async () => (await conferirSeries()) && (await montar()))
    .catch((e) => console.error("Séries:", e.message))
    .finally(() => setTimeout(series, 6 * 3600_000).unref());
primeira.then(() => setTimeout(series, 60_000).unref());
// versão nova pelo GitHub (Windows e celular): dois minutos depois de ligar e a cada 12 horas. No modo "Só quando eu
// mandar" ou com a versão fixada, só quando a pessoa pede. Uma versão que chegou pela nuvem também ganha as Novidades.
// celular no automático: baixa sozinho no Wi-Fi; o pacote leve é trocado quando o diário ligar de novo
async function automaticoNoCelular() {
  const p = await atualizacoes.preferencias();
  if (!ANDROID || p.modo !== "auto" || p.fixa) return;
  const s = await github.situacao();
  if (s.encontrada && !s.encontrada.guardada && !s.baixando && (await github.semLimite())) await github.baixar();
  await github.pedirTroca();
}
const versaoNova = async () => {
  try {
    const p = await atualizacoes.preferencias();
    if (p.modo !== "manual" && !p.fixa) await github.procurar();
    await automaticoNoCelular();
    const pronta = await atualizacoes.novaParaOferecer();
    if (pronta) await github.guardarNovidades(pronta.versao);
  } catch (e) {
    console.error("Versão nova:", e.message);
  } finally {
    setTimeout(versaoNova, 12 * 3600_000).unref();
  }
};
if (DONO && (process.platform === "win32" || ANDROID)) primeira.then(() => setTimeout(versaoNova, 120_000).unref());
let desatualizada = false; // há tempo ouvido que a Retrospectiva ainda não mostra

// Os avisos que aparecem no canto do diário (js/dicas.js): só o que precisa da atenção da pessoa.
async function avisos(noCelular) {
  // nos primeiros 7 dias do mês: o relatório do mês que passou (a página some com o aviso depois de vista)
  let relatorio = +agora().slice(8, 10) <= 7 && (await temRelatorio(mesPassado())) ? mesPassado() : undefined;
  const site = await lerDados("site").catch(() => ({}));
  const quer = (k) => ligado(site, k); // Ajustes › Lembretes, avisos e dicas
  let vistas = await novidades.paraMostrar(); // depois de atualizar: as Novidades da versão nova, uma vez
  if (vistas.length && !quer("novidades")) {
    await novidades.marcarVista(); // desligado: conta como visto, para não acumular para quando ligar de novo
    vistas = [];
  }
  if (!quer("relatorio")) relatorio = undefined;
  if (!DONO || noCelular) return { relatorio, novidades: vistas };
  const s = await sincronia.config(),
    perguntar = (await atualizacoes.preferencias()).modo === "perguntar",
    pronta = perguntar && ((await github.levePronto()) || (await atualizacoes.novaParaOferecer())),
    // no celular, a versão achada no GitHub ainda não baixada também é avisada (baixa quando a pessoa toca)
    achada = perguntar && !pronta && ANDROID && (await github.situacao()).encontrada;
  const a = quer("versao") && (pronta || achada);
  return {
    sincronia: quer("sincronia") && s.ligada && s.ultima && !s.ultima.ok,
    atualizacao: a && {
      rotulo: sincronia.rotulo(a.versao),
      versao: a.versao,
      pronta: !!pronta,
      novidades: !!(await github.novidadesDaProxima(a.versao)),
    },
    relatorio,
    novidades: vistas,
  };
}

// Exportar e importar: o nome e a senha precisam ser do perfil deste diário.
const exportacoes = new Map(); // id: { arquivo, nome, quantos, email, ate }: as saídas valem 10 minutos
async function confereQuemExporta(nome, senha) {
  const p = await entrar(String(nome || ""), String(senha || ""));
  const meu = DONO ? p.dono : path.resolve(CODIGO, "pessoas", p.id) === path.resolve(RAIZ);
  if (!meu) throw erro(403, "Use o nome e a senha deste perfil.");
  return p;
}
const exportacao = (id) => {
  const e = exportacoes.get(id || "");
  if (!e || e.ate < Date.now()) throw erro(404, "A exportação venceu. Exporte de novo.");
  return e;
};
// o e-mail do perfil, se este computador também sabe enviar (Gmail limita anexos a 25 MB)
const emailParaMandar = async (e) =>
  e.email && (await email.envio()).ligado && e.arquivo.length < 18e6 ? e.email : "";
const telaDaExportacao = async (id, e, aviso, codigo) =>
  paginaCodigo({
    id,
    codigo,
    aviso,
    quantos: e.quantos,
    nuvem: (await pacote.nuvemDasExportacoes())?.nome,
    email: await emailParaMandar(e),
  });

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
      if (!COM_GITHUB) throw erro(404, "Página não encontrada.");
      await naFila(copiar);
      return "/painel/copia";
    case "/painel/copia/local":
      await lerCorpo(req);
      await naFila(() => copiaDoDia(true));
      return "/painel/copia?ok=feita";
    case "/painel/copia/restaurar": {
      const nome = (await form()).get("nome");
      await naFila(async () => {
        await restaurarCopia(nome);
        await montar();
      });
      return "/painel/copia?ok=restaurada";
    }
    case "/painel/livros/importar": {
      const f = await lerCorpo(req, 20e6);
      let n = 0;
      await naFila(async () => {
        n = await importarLivros(f);
        await montar();
      });
      return `/blog/biblioteca/?ok=salvo&trouxe=${n}`;
    }
    case "/painel/jogos/importar": {
      const f = await form();
      let n = 0;
      await naFila(async () => {
        n = await importarJogos(f);
        await montar();
      });
      return `/blog/fliperama/?ok=salvo&trouxe=${n}`;
    }
    case "/painel/configurar": {
      const f = await form();
      const volta = await naFila(async () => {
        const v = await configurar(f);
        await montar();
        return v;
      });
      return volta;
    }
    case "/painel/habitos": {
      const f = await form();
      await naFila(async () => {
        await marcarHabito(f);
        await montar();
      });
      return "/blog/?ok=salvo#habitos";
    }
    case "/painel/redes": {
      const f = await form();
      await naFila(async () => {
        await salvarRedes(f);
        await montar();
      });
      return "/blog/?ok=salvo#redes";
    }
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
      {
        const f = await form();
        await ligarLembrete(f.get("hora") || "", {
          escrever: f.has("escrever"),
          estudos: f.has("estudos"),
          metas: f.has("metas"),
          semana: f.has("semana"),
        });
      }
      return "/painel/notificacoes?ok=ligado#lembretes";
    case "/painel/lembrete/desligar":
      await desligarLembrete();
      return "/painel/notificacoes?ok=desligado#lembretes";
    case "/painel/lembrete/testar":
      avisar().catch((e) => console.error(e.message));
      return "/painel/notificacoes?ok=teste#lembretes";
    case "/painel/cartoes/somar":
    case "/painel/cartoes/apagar":
    case "/painel/cartoes/responder": {
      const f = await form(),
        nome = caminho.split("/").pop();
      const ir = await naFila(() => acaoCartoes(nome, f));
      // responder é rápido: a página dos Estudos (com a contagem) é remontada uma vez, depois de um tempo parado
      if (nome === "responder") montarDepois();
      else await naFila(montar);
      return ir;
    }
    case "/painel/desfazer-ajuste": {
      let pagina = "";
      await naFila(async () => {
        pagina = await desfazer();
        if (pagina) await montar();
      });
      return pagina || "/painel/ajustes";
    }
    case "/painel/rotina/salvar": {
      const f = await form();
      await naFila(async () => {
        await comDesfazer("/painel/rotina", () => salvarRotina(f));
        await montar(); // a página dos Estudos mostra as revisões nos dias certos
      });
      return "/painel/rotina?ok=salvo";
    }
    case "/painel/avisos/salvar": {
      const f = await form();
      await naFila(async () => {
        await comDesfazer("/painel/notificacoes", () => salvarAvisos(f));
        await montar(); // a retrospectiva e os cartões de primeira vez estão nas páginas montadas
      });
      return f.has("chave") ? "/painel/notificacoes?ok=salvo" : "/painel/notificacoes?ok=salvo#avisos";
    }
    case "/painel/celular/ligar":
      await celular.ligar();
      return "/painel/celular?ok=ligado";
    case "/painel/sincronia/ligar": {
      const f = await form(),
        p = await conferirSenhaDoDono(f.get("senha"));
      const lugar = f.get("servico") ? await nuvens.guardarConexao(f.get("servico")) : sincronia.confereLugar(f);
      await naFila(() => sincronia.ligar(lugar, { senha: f.get("senha"), versao: p.versao }));
      await sincroniza();
      return "/painel/sincronia?ok=ligada";
    }
    case "/painel/atualizar": {
      await lerCorpo(req);
      const a = DONO && (await atualizacoes.novaParaOferecer());
      if (!a) throw erro(404, "Não há versão nova para instalar.");
      if (ANDROID) return "/painel/versoes"; // no celular, o botão de lá pede ao Android para instalar
      // o instalador desliga o diário, troca o programa e abre o diário de novo; as anotações ficam
      await atualizacoes.instalar(a.versao, naFila);
      return "/painel/atualizar";
    }
    case "/painel/versoes/instalar": {
      const v = (await form()).get("versao") || "";
      await atualizacoes.instalar(v, naFila);
      return "/painel/atualizar";
    }
    case "/painel/versoes/modo":
      await atualizacoes.mudarModo((await form()).get("modo"));
      automaticoNoCelular().catch((e) => console.error("Versão nova:", e.message)); // o automático já vale agora
      return "/painel/versoes?ok=modo";
    case "/painel/versoes/fixar":
      await lerCorpo(req);
      await atualizacoes.fixar();
      return "/painel/versoes?ok=fixada";
    case "/painel/versoes/soltar":
      await lerCorpo(req);
      await atualizacoes.soltar();
      return "/painel/versoes?ok=solta";
    case "/painel/versoes/procurar": {
      await lerCorpo(req);
      await sincroniza();
      if (!DONO) return "/painel/versoes?ok=procurada";
      const achou = await github.procurar().catch((e) => ({ erro: e.message }));
      return `/painel/versoes?ok=${achou?.erro ? "semresposta" : "procurada"}`;
    }
    case "/painel/versoes/baixar": {
      await lerCorpo(req);
      if (!DONO) throw erro(403, "Só o perfil principal atualiza o programa.");
      github.baixar().catch((e) => console.error("Versão nova:", e.message)); // segue sozinho; a página mostra quanto falta
      return "/painel/versoes?ok=baixando";
    }
    case "/painel/novidades/vista":
      await lerCorpo(req);
      await novidades.marcarVista();
      return "/painel/novidades/vista";
    case "/painel/pacote/importar": {
      const f = await lerCorpo(req, 210e6);
      limitar("importar", 10); // cada tentativa testa nome, senha e código
      const b =
        f.get("de") === "nuvem"
          ? await pacote.lerDaNuvem(f.get("danuvem"))
          : Buffer.from(f.get("arquivo") || "", "base64");
      await naFila(async () => {
        await pacote.importar(b, f.get("nome"), f.get("senha") || "", f.get("codigo"));
        await montar();
      });
      return "/painel/pacote?ok=importado";
    }
    case "/painel/sincronia/agora":
      await sincroniza();
      return "/painel/sincronia?ok=agora";
    case "/painel/sincronia/desligar":
      await sincronia.desligar();
      return "/painel/sincronia?ok=desligada";
    case "/painel/celular/desligar":
      await celular.desligar();
      return "/painel/celular?ok=desligado";
  }
}

const INTERNA = Buffer.from(process.env.BLOG_INTERNA || "");
delete process.env.BLOG_INTERNA; // os programas que o diário chama (git, rclone) não precisam dela
const responde = async (req, res) => {
  const veio = Buffer.from(String(req.headers["x-blog-interna"] || ""));
  if (!INTERNA.length || veio.length !== INTERNA.length || !timingSafeEqual(veio, INTERNA))
    return res.writeHead(403).end(); // não veio da portaria
  ultimoUso = Date.now(); // qualquer uso conta, também a música tocando
  const noCelular = req.headers["x-blog-celular"] === "1";
  const html = (codigo, h) =>
    res
      .writeHead(codigo, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" })
      .end(doAparelho(h.replaceAll(ENDERECO + "/painel", "/painel"))); // serve em qualquer endereço, também no celular
  const texto = (codigo, t = "") =>
    res.writeHead(codigo, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }).end(t);
  const vai = (p) => res.writeHead(303, { Location: p }).end();
  const json = (o) =>
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(o));
  try {
    const url = new URL(req.url, "http://localhost");
    const [, area, tipo, acao] = url.pathname.split("/");
    const fala = Object.hasOwn(NA_PAGINA, tipo || "") && NA_PAGINA[tipo].includes(acao);
    const cara = area === "painel" && (tipo === "aparencia" || tipo === "comecar") && !acao;
    if (
      (!DONO && SO_DO_DONO.includes(tipo)) ||
      (!LINUX && SO_LINUX.includes(tipo) && !(ANDROID && tipo === "lembrete"))
    )
      throw erro(404, "Página não encontrada.");
    if (req.method === "POST") {
      if (noCelular && ["celular", "lembrete"].includes(tipo)) throw erro(403, "Isso só muda no computador.");
      if (url.pathname === "/painel/personalizar") {
        const form = await lerCorpo(req, 64_000);
        let parte = "";
        await naFila(async () => {
          parte = await comDesfazer(
            `/painel/personalizar?parte=${encodeURIComponent(form.get("parte") || "diario")}`,
            () => salvarPersonalizar(form),
          );
          await montar();
        });
        agenda(15_000);
        return vai(`/painel/personalizar?${parte ? `parte=${parte}&` : ""}ok=salvo`);
      }
      if (url.pathname === "/painel/sincronia/conectar") {
        const f = await lerCorpo(req, 2000);
        return json(
          await nuvens.comecar(f.get("servico")).then(
            (u) => ({ url: u }),
            (e) => ({ erro: e.message }),
          ),
        );
      }
      if (url.pathname === "/painel/pacote/exportar") {
        if (noCelular) throw erro(403, "Exporte pelo computador.");
        const f = await lerCorpo(req, 2000);
        const p = await confereQuemExporta(f.get("nome"), f.get("senha"));
        const r = await naFila(() => pacote.exportar(f.get("nome"), f.get("senha")));
        const id = randomUUID();
        for (const [k, v] of exportacoes) if (v.ate < Date.now()) exportacoes.delete(k);
        const e = {
          arquivo: r.arquivo,
          nome: pacote.nomeDoArquivo(),
          quantos: r.quantos,
          email: await emailDe(p.id),
          ate: Date.now() + 10 * 60_000,
        };
        exportacoes.set(id, e);
        return html(200, await telaDaExportacao(id, e, "", r.codigo));
      }
      if (url.pathname === "/painel/pacote/nuvem" || url.pathname === "/painel/pacote/email") {
        const id = (await lerCorpo(req, 2000)).get("id"),
          e = exportacao(id);
        let aviso;
        if (url.pathname.endsWith("/nuvem"))
          aviso = `Guardado na nuvem (${await pacote.guardarNaNuvem(e.arquivo, e.nome)}), na pasta MeuDiario/exportacoes, com o nome ${e.nome}.`;
        else {
          const para = await emailParaMandar(e);
          if (!para) throw erro(400, "Este computador não envia e-mails, ou o arquivo passa de 18 MB.");
          await email.enviar(
            para,
            `Meu Diário: exportação de ${agora().slice(0, 10).split("-").reverse().join("/")}`,
            `Segue o seu diário exportado, trancado.\n\nPara abrir: Meu Diário > Ajustes > Levar o diário > Importar. Serão precisos o seu nome de entrada, a sua senha e o código de segurança que apareceu na tela na hora de exportar. Por segurança, o código não vai neste e-mail.`,
            [{ filename: e.nome, content: e.arquivo }],
          );
          aviso = `Enviado para ${email.disfarca(para)}.`;
        }
        return html(200, await telaDaExportacao(id, e, aviso));
      }
      if (url.pathname === "/painel/ouvir") {
        const form = await lerCorpo(req, 2000);
        await naFila(async () => {
          if (await somarOuvido(form)) desatualizada = true;
        });
        agenda(60_000);
        return texto(204);
      }
      if (url.pathname === "/painel/diario/guardar") {
        const form = await lerCorpo(req);
        await naFila(() => guardarPendente(form));
        return texto(204);
      }
      if (url.pathname === "/painel/diario/audio") {
        const form = await lerCorpo(req, 22e6);
        return texto(200, await salvarAudio(form));
      }
      if (url.pathname === "/painel/diario/foto") {
        const form = await lerCorpo(req, 6e6);
        return texto(200, await salvarFoto(form));
      }
      // juntar os itens repetidos de uma parte (o aviso na página dela)
      if (area === "painel" && Object.hasOwn(TIPOS, tipo) && acao === "juntar") {
        await lerCorpo(req);
        const n = await naFila(async () => {
          const n = await juntarRepetidos(tipo);
          await montar();
          return n;
        });
        agenda(15_000);
        return vai(`${TIPOS[tipo].ver}?ok=${n ? "juntados" : "salvo"}`);
      }
      const destino = await outrosPedidos(url.pathname, req);
      if (destino) {
        agenda(15_000);
        return vai(destino);
      }
      if (!cara && (area !== "painel" || !Object.hasOwn(TIPOS, tipo) || (acao && acao !== "apagar" && !fala)))
        throw erro(404, "Página não encontrada.");
      const form = await lerCorpo(req);
      const feito = await naFila(async () => {
        const r = await (fala
          ? naPagina(tipo, form, acao)
          : cara
            ? tipo === "comecar"
              ? salvarComeco(form)
              : comDesfazer("/painel/aparencia", () => salvarAparencia(form))
            : acao
              ? apagar(tipo, form.get("id"))
              : salvar(tipo, form));
        if (tipo === "diario") await tirarPendente(form.get("id")); // já está salvo
        await montar();
        return r;
      });
      agenda(15_000);
      return vai(
        acao === "apagar"
          ? `/painel/${tipo}/lista?ok=apagado`
          : tipo === "diario" && feito
            ? `/blog/posts/${encodeURIComponent(feito.replace(/\.md$/, ""))}/?ok=salvo`
            : tipo === "aparencia"
              ? `/painel/aparencia?ok=salvo${/^[a-z]{1,12}$/.test(form.get("aba") || "") ? "#" + form.get("aba") : ""}` // fica na mesma aba
              : `${cara ? "/blog/" : TIPOS[tipo].ver}?ok=${juntados.delete(feito) ? "junto" : "salvo"}${feito && !cara ? `#c${feito}` : ""}`,
      );
    }
    if (url.pathname === "/") return vai("/blog/");
    if (url.pathname === "/painel/sincronia/espera") return json(nuvens.espera());
    if (url.pathname === "/painel/avisos") return json(await avisos(noCelular));
    if (url.pathname === "/painel/novidades/vista") return json({ ok: true });
    if (url.pathname === "/painel/novidades") return vai("/blog/novidades/");
    if (url.pathname === "/painel/lembrete") return vai("/painel/notificacoes#lembretes"); // o endereço antigo
    if (url.pathname === "/painel/novidades/proxima.json") {
      const v = url.searchParams.get("versao") || "";
      const n = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v) && (await github.novidadesDaProxima(v));
      return json(n ? { html: htmlNovidade(n, n.base) } : null);
    }
    {
      const m = /^\/painel\/novidades\/proxima\/([\d.]+)\/[\d.]+\/([\w.-]+)$/.exec(url.pathname),
        f = m && github.midiaDaProxima(m[1], m[2]),
        b = f && (await fs.readFile(f.arquivo).catch(() => null));
      if (m && !b) throw erro(404, "Imagem não encontrada.");
      if (b) return res.writeHead(200, { "Content-Type": f.tipo, "Cache-Control": "max-age=86400" }).end(b);
    }
    if (area === "painel") {
      if (!tipo) return vai("/painel/diario");
      if (url.pathname === "/painel/estudos/agenda.ics")
        return res
          .writeHead(200, {
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": 'attachment; filename="estudos-meu-diario.ics"',
            "Cache-Control": "no-store",
          })
          .end(
            icsDosEstudos(
              await listar("estudos"),
              agora().slice(0, 10),
              new Date(),
              (await lerDados("site").catch(() => ({}))).rotina,
            ),
          );
      if (url.pathname === "/painel/pacote/baixar") {
        const e = exportacao(url.searchParams.get("id"));
        return res
          .writeHead(200, {
            "Content-Type": "application/octet-stream",
            "Content-Disposition": `attachment; filename="${e.nome}"`,
            "Cache-Control": "no-store",
          })
          .end(e.arquivo);
      }
      if (url.pathname === "/painel/atualizar")
        return html(
          200,
          await casca(
            "Atualizando",
            "<h1>Atualizando o Meu Diário</h1><p>Isso leva menos de um minuto. A janela fecha e abre de novo sozinha, já na versão nova.</p>",
          ),
        );
      if (url.pathname === "/painel/pacote")
        return html(
          200,
          await paginaPacote(url.searchParams, {
            sincronia: DONO && (await sincronia.situacao()),
            online: DONO && LINUX,
            naNuvem: await pacote.exportacoesNaNuvem(),
          }),
        );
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
      if (tipo === "jogos" && acao === "importar") return html(200, await paginaImportarJogos());
      if (tipo === "livros" && acao === "importar") return html(200, await paginaImportarLivros());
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
http.createServer(responde).listen(process.env.BLOG_SOQUETE, () => process.send("pronto"));
process.on("disconnect", () => process.exit()); // a portaria fechou
