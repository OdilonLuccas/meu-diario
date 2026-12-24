// Atualizar pelo próprio aplicativo, sem depender do computador principal: procura a versão mais nova na página de
// versões do GitHub (config/atualizar.js), baixa o instalador do aparelho e confere a assinatura antes de guardar.
// Junto, traz as Novidades dessa versão (textos, imagens e animações) para o aviso mostrar o que mudou.
//   Windows: procura e baixa sozinho (fica pronto para "Atualizar agora" ou para o modo automático).
//   Celular: só procura; baixa quando a pessoa toca em "Baixar e atualizar". Se a base do aplicativo instalado for a
//   mesma da versão nova (MEUDIARIO_BASE, que o aplicativo passa), baixa só o pacote leve (o programa, uns 12 MB), que
//   o aplicativo troca sozinho, sem instalar nada; senão, o aplicativo inteiro (uns 70 MB).
import { createHash, createPublicKey, verify } from "node:crypto";
import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  BASE_ANDROID,
  CHAVE_PUBLICA,
  mensagemAssinada,
  NOME_LEVE,
  NOME_NO_GITHUB,
  PLATAFORMA_LEVE,
  REPOSITORIO,
} from "../config/atualizar.js";
import { daVersao, limparNovidade, TIPO_MIDIA, versaoDaEtiqueta } from "../config/novidades.js";
import { CODIGO, erro, gravar, trocarNome } from "./comum.js";
import { maisNova, PASTA_VERSOES, rotulo, versaoInstalada, versoesGuardadas } from "./sincronia.js";

const ESTADO = path.join(CODIGO, ".estado"),
  ARQUIVO = path.join(ESTADO, "github.json"), // a última procura e a versão encontrada
  PROXIMA = path.join(ESTADO, "novidades-proxima"), // as Novidades da versão que ainda vai ser instalada
  PLATAFORMA = ["win32", "android"].includes(process.platform) ? process.platform : null,
  EXT = { win32: ".exe", android: ".apk" }[PLATAFORMA],
  MAXIMO = 300e6, // o instalador
  MAXIMO_MIDIA = 15e6, // cada imagem ou animação das Novidades
  CABECALHO = { "user-agent": "MeuDiario", accept: "application/vnd.github+json" };
// a impressão digital da base deste aplicativo do celular (vazia fora dele ou nos aplicativos antigos)
const BASE =
  PLATAFORMA === "android" && BASE_ANDROID.test(process.env.MEUDIARIO_BASE || "") ? process.env.MEUDIARIO_BASE : "";
const LEVE = ".programa.zip"; // o pacote leve baixado: .estado/versoes/<versão>.programa.zip
const arquivoDe = (v) => path.join(PASTA_VERSOES, `${v.versao}${v.leve ? LEVE : EXT}`);
const ler = async () => JSON.parse(await fs.readFile(ARQUIVO, "utf8").catch(() => "{}"));
const salvar = async (e) => {
  await fs.mkdir(ESTADO, { recursive: true, mode: 0o700 });
  await gravar(ARQUIVO, JSON.stringify(e));
};
const pedir = (url, extra = {}) =>
  fetch(url, { headers: CABECALHO, signal: AbortSignal.timeout(extra.tempo || 20_000), redirect: "follow" });
// O que se sabe agora: { ultima, encontrada: { versao, rotulo, tamanho, ... } | null, baixando, erro }
export async function situacao() {
  const e = await ler(),
    instalada = await versaoInstalada();
  // uma versão encontrada que já foi instalada (ou ficou velha) não vale mais
  if (e.encontrada && !maisNova(e.encontrada.versao, instalada)) e.encontrada = null;
  if (e.encontrada)
    e.encontrada.guardada = e.encontrada.leve
      ? !!(await fs.stat(arquivoDe(e.encontrada)).catch(() => null))
      : (await versoesGuardadas()).some((v) => v.versao === e.encontrada.versao);
  if (e.baixando && Date.now() - e.baixando.desde > 30 * 60_000) e.baixando = null; // ficou pela metade
  return e;
}

// Procura a versão mais nova no GitHub. No Windows, já baixa. Devolve a versão encontrada ou null.
export async function procurar({ baixarJa = PLATAFORMA === "win32" } = {}) {
  if (!PLATAFORMA) return null;
  const e = await ler();
  e.ultima = Date.now();
  try {
    const r = await pedir(`https://api.github.com/repos/${REPOSITORIO}/releases/latest`);
    if (!r.ok) throw new Error(`o GitHub respondeu ${r.status}`);
    const rel = await r.json(),
      versao = versaoDaEtiqueta(rel.tag_name);
    e.erro = null;
    if (!versao || !maisNova(versao, await versaoInstalada())) {
      e.encontrada = null;
      await salvar(e);
      return null;
    }
    const achar = (n) => (rel.assets || []).find((a) => a.name === n);
    // no celular, o pacote leve primeiro (se a base for a mesma); senão, o instalador inteiro
    const leve = BASE && achar(NOME_LEVE(rotulo(versao, ""), BASE));
    const nome = leve ? leve.name : NOME_NO_GITHUB[PLATAFORMA](rotulo(versao, ""));
    const prog = achar(nome),
      ass = achar(nome + ".assinatura");
    if (!prog || !ass || !/^https:\/\//.test(prog.browser_download_url)) {
      e.encontrada = null; // ainda sem o arquivo deste aparelho (ou sem assinatura): não dá para conferir
      await salvar(e);
      return null;
    }
    e.encontrada = {
      versao,
      rotulo: rotulo(versao),
      tamanho: prog.size,
      url: prog.browser_download_url,
      assinatura: ass.browser_download_url,
      pagina: rel.html_url,
      ...(leve ? { leve: true } : {}),
    };
    await salvar(e);
    await guardarNovidades(versao).catch((x) => console.error("Novidades:", x.message));
    if (baixarJa) await baixar();
    return e.encontrada;
  } catch (x) {
    e.erro = x.name === "TimeoutError" ? "O GitHub demorou para responder." : `Não consegui procurar: ${x.message}`;
    await salvar(e);
    throw erro(502, e.erro);
  }
}

// Baixa o instalador encontrado, confere a assinatura e guarda junto das outras versões (fica pronto para instalar).
let baixando = null;
export function baixar() {
  baixando ||= baixa().finally(() => (baixando = null));
  return baixando;
}
async function baixa() {
  const e = await situacao(),
    v = e.encontrada;
  if (!v) throw erro(404, "Não há versão nova para baixar.");
  if (v.guardada) return v;
  if (!(v.tamanho > 0) || v.tamanho > MAXIMO) throw erro(400, "O arquivo da versão nova tem um tamanho estranho.");
  await salvar({ ...e, baixando: { desde: Date.now(), versao: v.versao, tamanho: v.tamanho, leve: !!v.leve } });
  const temp = arquivoDe(v) + ".baixando";
  try {
    const ra = await pedir(v.assinatura);
    const assinatura = Buffer.from((await ra.text()).trim().slice(0, 200), "base64");
    if (!ra.ok || assinatura.length !== 64) throw new Error("a assinatura não veio");

    await fs.mkdir(PASTA_VERSOES, { recursive: true });
    const r = await pedir(v.url, { tempo: 30 * 60_000 });
    if (!r.ok || !r.body) throw new Error(`o GitHub respondeu ${r.status}`);
    const hash = createHash("sha256");
    let total = 0;
    const conta = new Transform({
      transform(pedaco, _, pronto) {
        total += pedaco.length;
        if (total > MAXIMO) return pronto(new Error("o arquivo passou do tamanho esperado"));
        hash.update(pedaco);
        pronto(null, pedaco);
      },
    });
    await pipeline(Readable.fromWeb(r.body), conta, createWriteStream(temp));
    const sha = hash.digest("hex");
    const ok = verify(
      null,
      Buffer.from(mensagemAssinada(v.versao, v.leve ? PLATAFORMA_LEVE(BASE) : PLATAFORMA, sha)),
      createPublicKey(CHAVE_PUBLICA),
      assinatura,
    );
    if (!ok) throw new Error("a assinatura não confere: o arquivo não é do Meu Diário");
    await trocarNome(temp, arquivoDe(v));
    await salvar({ ...(await ler()), baixando: null, erro: null });
    return v;
  } catch (x) {
    await fs.rm(temp, { force: true });
    const msg = `Não consegui baixar a versão ${v.rotulo}: ${x.message}.`;
    await salvar({ ...(await ler()), baixando: null, erro: msg });
    throw erro(502, msg);
  }
}

/* ---------- o pacote leve do celular ---------- */

// O pacote leve já baixado e conferido, mais novo que a versão em uso: { versao, nome } ou null. Os velhos são apagados.
export async function levePronto() {
  if (!BASE) return null;
  const instalada = await versaoInstalada();
  let melhor = null;
  for (const n of await fs.readdir(PASTA_VERSOES).catch(() => [])) {
    const v = n.endsWith(LEVE) && n.slice(0, -LEVE.length);
    if (!v || !/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v)) continue;
    if (!maisNova(v, instalada)) await fs.rm(path.join(PASTA_VERSOES, n), { force: true });
    else if (!melhor || maisNova(v, melhor.versao)) melhor = { versao: v, nome: n };
  }
  return melhor;
}
// O celular está numa rede sem limite de dados (Wi-Fi)? O aplicativo escreve ~/rede.txt ("sem-limite" ou
// "com-limite"); sem ele (aplicativo antigo), vale ter um Wi-Fi ligado.
export async function semLimite() {
  const t = (await fs.readFile(path.join(os.homedir(), "rede.txt"), "utf8").catch(() => "")).trim();
  if (t) return t === "sem-limite";
  return Object.entries(os.networkInterfaces()).some(
    ([n, l]) => /^wlan/.test(n) && l.some((a) => !a.internal && a.family === "IPv4"),
  );
}
// No modo automático do celular: pede ao aplicativo para trocar pelo pacote leve na próxima vez que o diário ligar
// (o aplicativo lê ~/trocar-programa.txt; Servico.java). Devolve o pacote pedido ou null.
export async function pedirTroca() {
  if (PLATAFORMA !== "android") return null;
  const l = await levePronto();
  if (l) await gravar(path.join(os.homedir(), "trocar-programa.txt"), l.nome);
  return l;
}
// Quanto já baixou da versão que está baixando (para a barra de progresso)
export const baixado = async (b) =>
  (await fs.stat(arquivoDe({ versao: b.versao, leve: b.leve }) + ".baixando").catch(() => null))?.size || 0;

/* ---------- as Novidades da próxima versão (para o aviso mostrar o que mudou) ---------- */

// Traz do GitHub as Novidades da versão (o texto e as imagens), uma vez só
export async function guardarNovidades(versao) {
  const pasta = path.join(PROXIMA, versao);
  if (await fs.stat(path.join(pasta, "novidades.json")).catch(() => null)) return;
  const etiqueta = "v" + rotulo(versao, ""),
    base = `https://raw.githubusercontent.com/${REPOSITORIO}/${etiqueta}/novidades`;
  const r = await pedir(`${base}/novidades.json`);
  if (!r.ok) return; // essa versão não tem Novidades
  const n = limparNovidade(daVersao(JSON.parse((await r.text()).slice(0, 200_000)), versao));
  if (!n) return;
  await fs.mkdir(pasta, { recursive: true });
  for (const d of n.destaques) {
    if (!d.midia) continue;
    const m = await pedir(`${base}/midia/${d.midia}`, { tempo: 120_000 }).catch(() => null);
    const b = m?.ok && Buffer.from(await m.arrayBuffer());
    if (!b || b.length > MAXIMO_MIDIA) {
      d.midia = "";
      continue;
    }
    await fs.writeFile(path.join(pasta, d.midia.split("/")[1]), b); // o nome fica como veio ("0.21/a.webp")
  }
  await gravar(path.join(pasta, "novidades.json"), JSON.stringify(n));
  // só as Novidades da versão mais nova ficam
  for (const outra of await fs.readdir(PROXIMA).catch(() => []))
    if (outra !== versao) await fs.rm(path.join(PROXIMA, outra), { recursive: true, force: true });
}
// As Novidades guardadas da versão que vai ser instalada: { ...novidade, base } ou null
export async function novidadesDaProxima(versao) {
  const n = await fs.readFile(path.join(PROXIMA, versao, "novidades.json"), "utf8").catch(() => null);
  return n ? { ...limparNovidade(JSON.parse(n)), base: `/painel/novidades/proxima/${versao}/` } : null;
}
// O arquivo de uma imagem das Novidades da próxima versão: { arquivo, tipo } ou null
export function midiaDaProxima(versao, nome) {
  if (!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(versao) || !/^[\w-]{1,60}\.\w{3,4}$/.test(nome)) return null;
  const tipo = TIPO_MIDIA[path.extname(nome)];
  return tipo ? { arquivo: path.join(PROXIMA, versao, nome), tipo } : null;
}
