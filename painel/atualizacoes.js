// Atualizações e versões (Windows): como procurar versões novas e qual versão usar.
//   modo "auto": instala sozinho a mais nova, quando o diário fica parado (para não fechar no meio de um texto)
//   modo "perguntar": mostra o aviso "Atualizar agora" (o padrão)
//   modo "manual": só procura e instala quando a pessoa manda
// Fixar uma versão (usar esta): nada é instalado nem oferecido até soltar. Voltar para uma versão mais antiga fixa ela,
// senão a mais nova voltaria sozinha. Antes de instalar qualquer versão, uma cópia das anotações (Cópia de segurança).
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { CODIGO, erro, gravar } from "./comum.js";
import { copiaAntesDe } from "./copia-local.js";
import { maisNova, versaoInstalada, versoesGuardadas } from "./sincronia.js";

const ARQUIVO = path.join(CODIGO, ".estado", "atualizacoes.json");
export const MODOS = ["auto", "perguntar", "manual"];
const GUARDADAS = 3; // além da instalada, ficam as 3 versões mais novas
const PARADO = 15 * 60_000; // no automático: instala depois de 15 minutos sem ninguém mexer

export async function preferencias() {
  const p = JSON.parse(await fs.readFile(ARQUIVO, "utf8").catch(() => "{}"));
  return { modo: MODOS.includes(p.modo) ? p.modo : "perguntar", fixa: typeof p.fixa === "string" ? p.fixa : null };
}
async function guardar(p) {
  await fs.mkdir(path.dirname(ARQUIVO), { recursive: true });
  await gravar(ARQUIVO, JSON.stringify(p), 0o600);
}
export async function mudarModo(modo) {
  if (!MODOS.includes(modo)) throw erro(400, "Escolha um dos modos.");
  await guardar({ ...(await preferencias()), modo });
}
export const fixar = async () => guardar({ ...(await preferencias()), fixa: await versaoInstalada() });
export const soltar = async () => guardar({ ...(await preferencias()), fixa: null });

// A versão nova a oferecer agora: a mais nova guardada, se for mais nova que a instalada e nada estiver fixado.
export async function novaParaOferecer() {
  if (process.platform !== "win32" && process.platform !== "android") return null;
  const p = await preferencias();
  if (p.fixa) return null;
  const [nova] = await versoesGuardadas();
  return nova && maisNova(nova.versao, await versaoInstalada()) ? nova : null;
}

// Instala uma versão guardada (mais nova ou mais antiga). O instalador desliga o diário, troca o programa, deixa as
// anotações e abre o diário de novo. Chamar fora da fila de gravação: a cópia usa a própria fila.
export async function instalar(versao, naFila) {
  // no celular quem instala é o próprio Android (a página chama o aplicativo: MeuDiarioApp.instalar)
  if (process.platform !== "win32") throw erro(400, "Neste computador o programa é atualizado pelo GitHub.");
  const v = (await versoesGuardadas()).find((x) => x.versao === versao);
  if (!v) throw erro(404, "Essa versão não está guardada neste computador.");
  const instalada = await versaoInstalada();
  if (v.versao === instalada) throw erro(400, "Essa já é a versão em uso.");
  await naFila(() => copiaAntesDe("atualizar"));
  // voltar para uma mais antiga: fica fixada nela; ir para uma mais nova: solta
  const antes = await preferencias();
  await guardar({ ...antes, fixa: maisNova(instalada, v.versao) ? v.versao : null });
  spawn(v.arquivo, ["/S"], { detached: true, stdio: "ignore" })
    .on("error", (e) => {
      console.error("O instalador não abriu:", e.message);
      guardar(antes).catch(() => {}); // nada mudou: a escolha anterior volta
    })
    .unref();
}

// Tira as versões guardadas a mais (fica a instalada e as 3 mais novas).
export async function limparVersoes() {
  const instalada = await versaoInstalada();
  const sobram = (await versoesGuardadas()).filter((v) => v.versao !== instalada).slice(GUARDADAS);
  for (const v of sobram) await fs.rm(v.arquivo, { force: true });
}

// No modo automático: instala quando há versão nova e o diário está parado há 15 minutos.
export async function talvezInstalarSozinho(ultimoUso, naFila) {
  if (process.platform !== "win32") return false; // o Android sempre pede a confirmação da pessoa
  if ((await preferencias()).modo !== "auto" || Date.now() - ultimoUso < PARADO) return false;
  const nova = await novaParaOferecer();
  if (!nova) return false;
  await instalar(nova.versao, naFila);
  return true;
}
