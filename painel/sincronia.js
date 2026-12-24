// A sincronia: deixa o diário do perfil principal igual em todos os computadores, por uma pasta na nuvem
// (OneDrive, Google Drive ou outra). Cada computador escreve só na própria subpasta, aparelhos/<código>,
// então dois computadores nunca gravam no mesmo arquivo. Cada pedaço do diário (um livro, um texto, uma capa,
// a senha) leva a hora em que mudou; quando o mesmo pedaço mudou em dois lugares, vale o mais novo.
// No Linux, que não tem o aplicativo do OneDrive, a subpasta vai e volta pelo rclone.
//
// Tudo o que vai para a nuvem é cifrado (AES-256-GCM) com uma chave do diário. A chave fica neste computador
// e vai para a nuvem só trancada pela senha (chave.json). Quem abrir a pasta da nuvem sem a senha não lê
// nada, e o que alguém mudar lá sem a chave é recusado.
import { execFile } from "node:child_process";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { agora as agoraTexto, CODIGO, erro, gravar, guardarNaLixeira, RAIZ, trocarNome } from "./comum.js";
import { ambienteRclone, rclone as programaRclone, SERVICOS } from "./nuvens.js";
import { TIPOS } from "./tipos.js";

const ESTADO = path.join(CODIGO, ".estado"),
  CONFIG = path.join(ESTADO, "sincronia.json"),
  CACHE = path.join(ESTADO, "nuvem"), // cópia local da pasta da nuvem, quando ela vem pelo rclone
  PESSOAS = path.join(ESTADO, "pessoas.json");
const roda = promisify(execFile);
// o nome que os outros aparelhos veem (no celular, o aplicativo manda a marca e o modelo)
const nomeDoAparelho = () => process.env.MEUDIARIO_APARELHO || os.hostname();
const QUE_VEM_COM_O_PROGRAMA = new Set(["niveis.json"]);
const MAXIMO = 25e6; // nenhum arquivo da nuvem passa disso
const PROIBIDAS = /(^|[#/])(__proto__|constructor|prototype)($|[#/])/;

/* ---------- a atualização do programa ----------
   Quem gera o instalador (./app/windows/montar-pacote.sh) publica ele na própria subpasta, cifrado com a chave
   do diário (programa.bin). No Windows, uma versão mais nova que a instalada é aberta, conferida e deixada pronta;
   o diário mostra "Atualizar agora". Sem a chave, ninguém consegue pôr outro programa no lugar. */
const VERSOES = path.join(ESTADO, "versoes"), // os instaladores guardados no Windows (<versão>.exe) e no celular (<versão>.apk)
  MAXIMO_PROGRAMA = 300e6;
// Os dois programas que o computador que monta as versões publica: o do Windows e o do celular (Android).
// json: o que o script de montar escreve ({ versao, sha256, arquivo? }); bin: o nome na nuvem; campo: no estado.
const PROGRAMAS = {
  win32: { json: "MeuDiario-Instalador.json", bin: "programa.bin", campo: "programa", ext: ".exe" },
  android: { json: "MeuDiario-Android.json", bin: "programaA.bin", campo: "programaA", ext: ".apk" },
};
const AQUI = PROGRAMAS[process.platform];
const VERSAO = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/,
  SHA = /^[0-9a-f]{64}$/;
const sha256 = (b) => createHash("sha256").update(b).digest("hex");
export const versaoInstalada = async () =>
  JSON.parse(await fs.readFile(path.join(CODIGO, "package.json"), "utf8")).version;
// Regra das versões: a principal aparece como número puro (0.11); a do Windows, de teste, com W no fim (0.11W).
// No celular, com A no fim (0.17A).
export const rotulo = (v, so = process.platform) => v.replace(/\.0$/, "") + ({ win32: "W", android: "A" }[so] || "");
export const maisNova = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};
// O instalador gerado neste computador, se houver: { versao, sha256 } e o caminho do arquivo
async function instaladorDaqui(p) {
  const meta = await lerJson(path.join(CODIGO, "dist", p.json));
  if (!meta || !VERSAO.test(meta.versao) || !SHA.test(meta.sha256)) return null;
  const nome = p.ext === ".exe" ? "MeuDiario-Instalador.exe" : meta.arquivo;
  if (typeof nome !== "string" || !/^MeuDiario-[\w.-]+\.(exe|apk)$/.test(nome)) return null;
  return { meta: { versao: meta.versao, sha256: meta.sha256 }, arquivo: path.join(CODIGO, "dist", nome) };
}
// A atualização já conferida e pronta para instalar: { versao, arquivo }
export const PASTA_VERSOES = VERSOES;
// As versões guardadas neste computador, da mais nova para a mais antiga: [{ versao, arquivo }]
export async function versoesGuardadas() {
  if (!AQUI) return [];
  const lista = [];
  for (const n of await fs.readdir(VERSOES).catch(() => [])) {
    const v = n.slice(0, -AQUI.ext.length);
    if (n.endsWith(AQUI.ext) && VERSAO.test(v)) lista.push({ versao: v, arquivo: path.join(VERSOES, n) });
  }
  return lista.sort((a, b) => (maisNova(a.versao, b.versao) ? -1 : 1));
}
// A versão mais nova guardada, se for mais nova que a instalada: { versao, arquivo }
export async function atualizacaoPronta() {
  const [nova] = await versoesGuardadas();
  return nova && maisNova(nova.versao, await versaoInstalada()) ? nova : null;
}
// Roda em segundo plano (não segura a sincronização): baixa e guarda a versão mais nova, uma vez.
let preparando = null;
function prepararAtualizacao(c, chave, lista) {
  if (!AQUI || preparando) return;
  preparando = prepara(c, chave, lista)
    .catch((e) => console.error("Atualização:", e.message))
    .finally(() => (preparando = null));
}
async function prepara(c, chave, lista) {
  const instalada = await versaoInstalada();
  let melhor = null;
  for (const o of lista) {
    const p = o[AQUI.campo];
    if (!p || !VERSAO.test(p.versao) || !SHA.test(p.sha256) || !maisNova(p.versao, instalada)) continue;
    if (!melhor || maisNova(p.versao, melhor.p.versao)) melhor = { o, p };
  }
  if (!melhor) return;
  const destino = path.join(VERSOES, `${melhor.p.versao}${AQUI.ext}`),
    ja = await fs.readFile(destino).catch(() => null);
  if (ja && sha256(ja) === melhor.p.sha256) return; // já guardada
  const arquivo = path.join(melhor.o.dir, AQUI.bin);
  if (c.remoto)
    // só agora, que há versão mais nova, o instalador é baixado da nuvem
    await rclone("copyto", `${c.remoto}/aparelhos/${melhor.o.aparelho}/${AQUI.bin}`, arquivo).catch(() => {});
  const s = await fs.stat(arquivo).catch(() => null);
  if (!s?.isFile() || s.size > MAXIMO_PROGRAMA) return;
  const exe = decifra(chave, await fs.readFile(arquivo));
  if (!exe || sha256(exe) !== melhor.p.sha256) return; // ainda chegando da nuvem, ou não é do diário
  await fs.mkdir(VERSOES, { recursive: true });
  await escreveArquivo(destino, exe);
}
// Publica cada programa montado neste computador (cifrado) e devolve { programa, programaA } para o estado.
async function publicarPrograma(c, chave, minha) {
  const r = {};
  for (const p of Object.values(PROGRAMAS)) {
    const alvo = path.join(minha, p.bin),
      daqui = await instaladorDaqui(p);
    if (!daqui) {
      await fs.rm(alvo, { force: true });
      delete c[p.campo];
      continue;
    }
    if (c[p.campo]?.sha256 !== daqui.meta.sha256 || !(await fs.stat(alvo).catch(() => null))) {
      const b = await fs.readFile(daqui.arquivo).catch(() => null);
      if (b && sha256(b) === daqui.meta.sha256) {
        await escreveArquivo(alvo, cifra(chave, b));
        c[p.campo] = daqui.meta;
      }
    }
    if (c[p.campo]) r[p.campo] = c[p.campo];
  }
  return r;
}

/* ---------- a configuração deste computador ---------- */
export async function config() {
  const c = JSON.parse(await fs.readFile(CONFIG, "utf8").catch(() => "{}"));
  return { registro: {}, ...c };
}
const guardar = async (c) => {
  await fs.mkdir(ESTADO, { recursive: true, mode: 0o700 });
  await gravar(CONFIG, JSON.stringify(c), 0o600);
};
export async function situacao() {
  const c = await config();
  return {
    ligada: !!c.ligada,
    onde: c.servico ? SERVICOS[c.servico]?.nome || "nuvem" : c.pasta || "",
    ultima: c.ultima || null,
  };
}

// Onde a pasta fica: { remoto, servico } é a nuvem conectada pelo botão (nuvens.js);
// { pasta } é uma pasta deste computador que outro programa mantém igual na nuvem (jeito avançado).
export function confereLugar(form) {
  const pasta = (form.get("pasta") || "").trim();
  if (!pasta || !path.isAbsolute(pasta) || pasta.length > 400) throw erro(400, "Escolha a pasta da nuvem.");
  return { pasta: path.normalize(pasta) };
}

/* ---------- a chave ---------- */
const cifra = (chave, b) => {
  const iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", chave, iv),
    dado = Buffer.concat([c.update(b), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), dado]);
};
const decifra = (chave, b) => {
  try {
    const d = createDecipheriv("aes-256-gcm", chave, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]);
  } catch {
    return null; // outra chave, ou alguém mexeu no arquivo
  }
};
const tranca = (senha, sal) => promisify(scrypt)(senha, sal, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 2 ** 20 });
const chaveDe = (c) => (c.chave ? Buffer.from(c.chave, "base64") : null);
// O nome de cada pedaço na nuvem: não revela o que tem dentro.
const marca = (chave, b) => createHmac("sha256", chave).update(b).digest("hex").slice(0, 40);

// A chave trancada pela senha, na subpasta deste computador. Feita ao ligar e quando a senha muda aqui.
export async function trancarChave(senha, versao) {
  const c = await config();
  if (!c.ligada || !c.chave) return;
  const sal = randomBytes(16),
    minha = path.join(base(c), "aparelhos", c.aparelho);
  await fs.mkdir(minha, { recursive: true });
  const dado = cifra(await tranca(senha, sal), chaveDe(c)).toString("base64");
  await escreveArquivo(path.join(minha, "chave.json"), JSON.stringify({ versao, sal: sal.toString("hex"), dado }));
}
// Abre a chave com a senha, a partir da trancada mais recente na nuvem.
async function abrirChave(c, senha) {
  const trancadas = [];
  for (const o of await subpastas(c)) {
    const t = await lerJson(path.join(o.dir, "chave.json"));
    if (t && Number.isInteger(t.versao) && /^[0-9a-f]{32}$/.test(t.sal) && typeof t.dado === "string")
      trancadas.push(t);
  }
  trancadas.sort((a, b) => b.versao - a.versao);
  for (const t of trancadas.slice(0, 3)) {
    const k = decifra(await tranca(senha, Buffer.from(t.sal, "hex")), Buffer.from(t.dado, "base64"));
    if (k?.length === 32) return k;
  }
  return trancadas.length ? false : null; // false: há diário, mas a senha não abre; null: pasta vazia
}

/* ---------- ligar e desligar ---------- */
// senha: a do perfil principal, para trancar a chave. Se a nuvem já tem um diário, a chave vem de lá.
export async function ligar(lugar, { senha, versao, novo = false }) {
  const antes = await config(),
    c = { ...antes, ...lugar };
  if (lugar.remoto) delete c.pasta;
  else {
    delete c.remoto;
    delete c.servico;
  }
  // outra nuvem: o que veio da anterior não vale mais. Num computador novo (novo), o que acabou de vir de
  // contaDaNuvem já é desta nuvem e fica: o rclone só traz o que faltar.
  if (!novo && (antes.remoto !== c.remoto || antes.servico !== c.servico))
    await fs.rm(CACHE, { recursive: true, force: true });
  c.aparelho ||= randomBytes(8).toString("hex");
  await baixar(c).catch((e) => {
    throw erro(502, "Não consegui abrir a pasta da nuvem: " + motivo(e));
  });
  const daNuvem = await abrirChave(c, senha);
  if (daNuvem === false)
    throw erro(403, "Essa pasta já tem um diário com outra senha. Use a mesma senha do outro computador.");
  if (!daNuvem && novo) throw erro(404, "Não achei nenhum diário nessa pasta.");
  if (daNuvem && c.chave && !daNuvem.equals(chaveDe(c))) c.registro = {}; // outro diário: começa a conta de novo
  c.chave = (daNuvem || chaveDe(c) || randomBytes(32)).toString("base64");
  Object.assign(c, { ligada: true, nome: nomeDoAparelho(), novo: novo || c.novo || false });
  // novo: computador que acabou de entrar. O que já está na nuvem vale mais que o diário vazio que veio com ele.
  await guardar(c);
  await trancarChave(senha, versao);
}
export async function desligar() {
  const c = await config();
  await guardar({ ...c, ligada: false });
}

/* ---------- os pedaços do diário ---------- */
const ARQUIVO_OK = {
  posts: /^[\p{L}\p{N}][\p{L}\p{N}._ -]{0,150}\.md$/u,
  capas: /^[\w-]{1,100}\.(jpe?g|png|webp|gif)$/i,
  fotos: /^[\w-]{1,100}\.(jpe?g|png|webp|gif|webm|m4a|ogg|mp3)$/i, // fotos e áudios dos textos
};
const DADOS_OK = /^[a-z0-9-]{1,40}\.json$/;
// Uma chave que veio de outro computador só vale se for de um desses jeitos (nada de "../").
export function chaveValida(k) {
  if (k === "conta") return true;
  if (typeof k !== "string" || k.length > 300 || PROIBIDAS.test(k)) return false;
  const [, pasta, nome] = /^(_data|posts|capas|fotos)\/([^/\\]+)$/.exec(k.split("#")[0]) || [];
  if (!pasta || nome.includes("..")) return false;
  if (pasta === "_data") return DADOS_OK.test(nome) && !QUE_VEM_COM_O_PROGRAMA.has(nome) && k.includes("#");
  return !k.includes("#") && ARQUIVO_OK[pasta].test(nome);
}

// Uma lista com códigos vira um pedaço por item, mais a ordem. As outras anotações, um pedaço por campo.
function partir(nome, j) {
  if (Array.isArray(j))
    return j.every((x) => x && typeof x === "object" && typeof x.id === "string" && !PROIBIDAS.test(x.id))
      ? { "=ordem": j.map((x) => x.id), ...Object.fromEntries(j.map((x) => [x.id, x])) }
      : { "=tudo": j };
  if (nome === "ouvidas.json" && j && typeof j.tempo === "object") {
    const { tempo, ...resto } = j;
    return { ...resto, ...Object.fromEntries(Object.entries(tempo).map(([k, v]) => [`tempo/${k}`, v])) };
  }
  // um pedaço por dia: dois aparelhos anotando dias diferentes não se atropelam
  if (["redes.json", "habitos.json"].includes(nome) && j && typeof j.dias === "object") {
    const { dias, ...resto } = j;
    return { ...resto, ...Object.fromEntries(Object.entries(dias).map(([k, v]) => [`dias/${k}`, v])) };
  }
  return { ...j };
}
function juntar(partes) {
  if (partes.has("=tudo")) return partes.get("=tudo");
  if (partes.has("=ordem")) {
    const ordem = partes.get("=ordem").filter((id) => partes.has(id)),
      resto = [...partes.keys()].filter((k) => k !== "=ordem" && !ordem.includes(k));
    return [...ordem, ...resto].map((id) => partes.get(id));
  }
  const j = {};
  for (const [k, v] of partes) {
    if (PROIBIDAS.test(k)) continue;
    const [a, b] = k.split("/");
    if (b === undefined) j[a] = v;
    else {
      if (!Object.hasOwn(j, a) || typeof j[a] !== "object") j[a] = {};
      j[a][b] = v;
    }
  }
  return j;
}

async function contaLocal() {
  const d = JSON.parse(await fs.readFile(PESSOAS, "utf8").catch(() => "null"));
  const p = d?.pessoas?.find((x) => x.dono);
  return p && { id: p.id, nome: p.nome, sal: p.sal, hash: p.hash, versao: p.versao, email: p.email || "" };
}
export const contaValida = (c) =>
  !!c &&
  /^[0-9a-f]{16}$/.test(c.id) &&
  typeof c.nome === "string" &&
  c.nome.length <= 30 &&
  /^[0-9a-f]{32}$/.test(c.sal) &&
  /^[0-9a-f]{128}$/.test(c.hash) &&
  Number.isInteger(c.versao) &&
  typeof (c.email ?? "") === "string" &&
  (c.email || "").length <= 250;

async function pedacosLocais() {
  const m = new Map(); // chave: Buffer
  const dados = path.join(RAIZ, "_data");
  for (const nome of await fs.readdir(dados)) {
    if (!DADOS_OK.test(nome) || QUE_VEM_COM_O_PROGRAMA.has(nome)) continue;
    const j = JSON.parse(await fs.readFile(path.join(dados, nome), "utf8"));
    for (const [k, v] of Object.entries(partir(nome, j))) m.set(`_data/${nome}#${k}`, Buffer.from(JSON.stringify(v)));
  }
  for (const pasta of Object.keys(ARQUIVO_OK))
    for (const nome of await fs.readdir(path.join(RAIZ, pasta)).catch(() => []))
      if (ARQUIVO_OK[pasta].test(nome)) m.set(`${pasta}/${nome}`, await fs.readFile(path.join(RAIZ, pasta, nome)));
  const conta = await contaLocal();
  if (conta) m.set("conta", Buffer.from(JSON.stringify(conta)));
  return m;
}

/* ---------- a pasta da nuvem ---------- */
const base = (c) => (c.remoto ? CACHE : c.pasta);
const motivo = (e) => String(e.stderr || e.message).split("\n")[0];
const RAPIDO = ["--transfers", "8", "--checkers", "16"]; // vários arquivos pequenos ao mesmo tempo
const rclone = (...a) =>
  roda(programaRclone(), a, { timeout: 15 * 60_000, maxBuffer: 2e7, env: ambienteRclone(), windowsHide: true });
async function baixar(c) {
  if (!c.remoto) return;
  await fs.mkdir(path.join(CACHE, "aparelhos"), { recursive: true });
  // o instalador (programa.bin, ~50 MB) fica de fora: só é baixado quando é mais novo (prepararAtualizacao)
  await rclone(
    "copy",
    `${c.remoto}/aparelhos`,
    path.join(CACHE, "aparelhos"),
    "--exclude",
    `/${c.aparelho}/**`,
    "--exclude",
    "/*/programa.bin",
    "--exclude",
    "/*/programaA.bin",
    ...RAPIDO,
  ).catch((e) => {
    if (!/directory not found/i.test(e.stderr || "")) throw e; // pasta ainda vazia na nuvem: nada a trazer
  });
}
const enviar = (c) =>
  c.remoto &&
  rclone("sync", path.join(CACHE, "aparelhos", c.aparelho), `${c.remoto}/aparelhos/${c.aparelho}`, ...RAPIDO);

async function lerLimitado(arquivo) {
  const s = await fs.stat(arquivo).catch(() => null);
  return s?.isFile() && s.size <= MAXIMO ? fs.readFile(arquivo).catch(() => null) : null;
}
const lerJson = async (arquivo) => {
  const b = await lerLimitado(arquivo);
  try {
    return b && JSON.parse(b.toString("utf8"));
  } catch {
    return null;
  }
};
const subpastas = async (c) =>
  (await fs.readdir(path.join(base(c), "aparelhos")).catch(() => []))
    .filter((id) => id !== c.aparelho && /^[0-9a-f]{16}$/.test(id))
    .map((id) => ({ aparelho: id, dir: path.join(base(c), "aparelhos", id) }));

// O que cada um dos outros computadores publicou. Arquivo pela metade (a nuvem ainda copiando) fica para a próxima.
async function outros(c, chave) {
  const lista = [];
  for (const o of await subpastas(c)) {
    const b = await lerLimitado(path.join(o.dir, "estado.bin")),
      claro = b && decifra(chave, b);
    let e = null;
    try {
      e = claro && JSON.parse(claro.toString("utf8"));
    } catch {}
    if (e?.pecas && typeof e.pecas === "object") lista.push({ ...e, ...o });
  }
  return lista;
}
async function lerPeca(o, chave, h) {
  if (!/^[0-9a-f]{40}$/.test(h)) return null;
  const b = await lerLimitado(path.join(o.dir, "pecas", h)),
    claro = b && decifra(chave, b);
  return claro && marca(chave, claro) === h ? claro : null;
}

// Para entrar num computador novo: abre a chave com a senha e devolve a conta mais nova da nuvem.
export async function contaDaNuvem(lugar, senha) {
  const c = { ...lugar, aparelho: "-" };
  // computador novo: começa do zero (nada de uma tentativa anterior com outra nuvem). Depois, ligar() aproveita o que
  // foi baixado aqui, sem baixar tudo de novo.
  if (!(await config()).ligada) await fs.rm(CACHE, { recursive: true, force: true });
  await baixar(c).catch((e) => {
    throw erro(502, "Não consegui abrir a pasta da nuvem: " + motivo(e));
  });
  const chave = await abrirChave(c, senha);
  if (chave === null)
    throw Object.assign(
      erro(404, "Não achei nenhum diário nessa pasta. Confira se é a mesma pasta do outro computador."),
      {
        vazia: true,
      },
    );
  if (!chave) throw erro(403, "Nome ou senha errados.");
  let melhor = null;
  for (const o of await outros(c, chave)) {
    const r = o.pecas.conta;
    if (!r || r.apagado || (melhor && melhor.t >= r.t)) continue;
    const b = await lerPeca(o, chave, r.h);
    let conta = null;
    try {
      conta = b && JSON.parse(b.toString("utf8"));
    } catch {}
    if (contaValida(conta)) melhor = { t: r.t, conta };
  }
  if (!melhor)
    throw Object.assign(erro(404, "A pasta ainda está chegando da nuvem. Espere um pouco e tente de novo."), {
      chegando: true,
    });
  return melhor.conta;
}

/* ---------- sincronizar ---------- */
async function escreveArquivo(arquivo, b) {
  await fs.writeFile(arquivo + ".tmp", b);
  await trocarNome(arquivo + ".tmp", arquivo);
}
const carimbo = () => agoraTexto().replace(/[: ]/g, "-"); // o jeito da Lixeira marcar a hora
const tipoDoArquivo = (nome) =>
  Object.entries(TIPOS).find(([k, t]) => `${t.arquivo || k}.json` === nome)?.[0] || nome.replace(".json", "");

// Junta o que veio dos outros com o que há aqui. Roda na fila de gravação do diário, junto com os "salvar".
// Devolve a conta, se ela mudou, e se alguma anotação mudou (para montar as páginas de novo).
async function juntarTudo(c) {
  const agora = Date.now(),
    chave = chaveDe(c),
    reg = c.registro,
    locais = await pedacosLocais(),
    conteudo = new Map(); // marca: Buffer, para publicar

  // 1. o que mudou aqui desde a última vez
  for (const [k, b] of locais) {
    const h = marca(chave, b),
      r = reg[k];
    conteudo.set(h, b);
    if (!r || r.apagado || r.h !== h) reg[k] = { h, t: c.novo && !r ? 0 : agora };
  }
  for (const [k, r] of Object.entries(reg)) if (!locais.has(k) && !r.apagado) reg[k] = { apagado: true, t: agora };

  // 2. para cada pedaço, o mais novo entre os outros computadores
  const vencedores = new Map(),
    vistos = [];
  const deles = await outros(c, chave);
  prepararAtualizacao(c, chave, deles);
  for (const o of deles) {
    vistos.push({ nome: String(o.nome || "Outro computador").slice(0, 60), quando: Number(o.quando) || 0 });
    for (const [k, r] of Object.entries(o.pecas)) {
      if (!chaveValida(k) || !r || !Number.isFinite(r.t) || (!r.apagado && typeof r.h !== "string")) continue;
      const v = vencedores.get(k),
        atual = v?.r || reg[k],
        dono = v?.o.aparelho || c.aparelho;
      if (!atual || r.t > atual.t || (r.t === atual.t && (r.h || "") !== (atual.h || "") && o.aparelho > dono))
        vencedores.set(k, { r, o });
    }
  }

  // 3. traz para cá
  const mudados = new Map(); // arquivo de _data: Map de partes
  let conta = null,
    mudou = false;
  for (const [k, { r, o }] of vencedores) {
    if (r.apagado ? !locais.has(k) : locais.has(k) && r.h === marca(chave, locais.get(k))) {
      reg[k] = { ...r };
      continue;
    }
    let b = null;
    if (!r.apagado) {
      b = await lerPeca(o, chave, r.h);
      if (!b) continue; // ainda não chegou: fica para a próxima
      conteudo.set(r.h, b);
    }
    if (k === "conta") {
      let nova = null;
      try {
        nova = b && JSON.parse(b.toString("utf8"));
      } catch {}
      if (r.apagado || !contaValida(nova)) continue;
      conta = nova;
    } else if (k.startsWith("_data/")) {
      const arquivo = k.slice(0, k.indexOf("#")),
        parte = k.slice(k.indexOf("#") + 1);
      let valor;
      try {
        valor = b && JSON.parse(b.toString("utf8"));
      } catch {
        continue;
      }
      let partes = mudados.get(arquivo);
      if (!partes) {
        partes = new Map();
        for (const [kk, bb] of locais)
          if (kk.startsWith(arquivo + "#")) partes.set(kk.slice(arquivo.length + 1), JSON.parse(bb.toString("utf8")));
        mudados.set(arquivo, partes);
      }
      if (r.apagado) {
        const velho = partes.get(parte);
        // um item apagado em outro computador vai para a Lixeira daqui, de onde dá para trazer de volta
        if (velho && typeof velho === "object" && typeof velho.id === "string" && parte === velho.id)
          await guardarNaLixeira(`${carimbo()}-${tipoDoArquivo(path.basename(arquivo))}-${velho.id}.json`, velho);
        partes.delete(parte);
      } else partes.set(parte, valor);
      mudou = true;
    } else {
      const arquivo = path.join(RAIZ, k);
      await fs.mkdir(path.dirname(arquivo), { recursive: true });
      if (r.apagado) {
        await fs.mkdir(path.join(RAIZ, "lixeira"), { recursive: true });
        const destino = k.startsWith("posts/")
          ? `${carimbo()}-${path.basename(k)}`
          : `${carimbo()}-capa-${path.basename(k)}`;
        await fs.rename(arquivo, path.join(RAIZ, "lixeira", destino)).catch(() => {});
      } else await escreveArquivo(arquivo, b);
      mudou = true;
    }
    reg[k] = { ...r };
  }
  for (const [arquivo, partes] of mudados)
    await gravar(path.join(RAIZ, arquivo), JSON.stringify(juntar(partes), null, 2) + "\n");

  // 4. publica o que este computador tem, cifrado, na própria subpasta
  const minha = path.join(base(c), "aparelhos", c.aparelho),
    pecas = path.join(minha, "pecas");
  await fs.mkdir(pecas, { recursive: true });
  const usados = new Set(),
    ja = new Set(await fs.readdir(pecas));
  for (const r of Object.values(reg)) {
    if (r.apagado) continue;
    usados.add(r.h);
    if (!ja.has(r.h) && conteudo.has(r.h)) await escreveArquivo(path.join(pecas, r.h), cifra(chave, conteudo.get(r.h)));
  }
  // o estado vai por último: assim os outros nunca leem um pedaço que ainda não foi escrito
  const programas = await publicarPrograma(c, chave, minha);
  const estado = JSON.stringify({
    versao: 1,
    nome: c.nome || nomeDoAparelho(),
    quando: agora,
    pecas: reg,
    ...programas,
  });
  await escreveArquivo(path.join(minha, "estado.bin"), cifra(chave, Buffer.from(estado)));
  for (const h of ja) if (!usados.has(h) && /^[0-9a-f]{40}$/.test(h)) await fs.rm(path.join(pecas, h), { force: true });

  // a senha mudou em outro computador: a chave trancada com a senha antiga sai daqui
  const versaoConta = (conta || (await contaLocal()))?.versao ?? 0,
    trancada = await lerJson(path.join(minha, "chave.json"));
  if (trancada && trancada.versao < versaoConta) await fs.rm(path.join(minha, "chave.json"), { force: true });

  c.novo = false;
  c.ultima = { quando: agora, ok: true, aparelhos: vistos };
  return { conta, mudou };
}

let rodando = null;
// fila: a fila de gravação do diário (naFila), para não juntar no meio de um "salvar".
export function sincronizar(fila) {
  return (rodando ||= (async () => {
    const c = await config();
    if (!c.ligada || !c.chave) return { conta: null, mudou: false };
    try {
      await baixar(c);
      const r = await fila(async () => {
        const c2 = await config(); // pode ter mudado enquanto baixava
        if (!c2.ligada) return { conta: null, mudou: false };
        const feito = await juntarTudo(c2);
        await guardar(c2);
        return feito;
      });
      await enviar(await config());
      return r;
    } catch (e) {
      const c3 = await config();
      c3.ultima = { ...(c3.ultima || {}), quando: Date.now(), ok: false, erro: motivo(e).slice(0, 300) };
      await guardar(c3);
      throw e;
    }
  })().finally(() => (rodando = null)));
}
