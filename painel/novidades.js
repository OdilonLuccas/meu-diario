// A janela "Novidades" que abre depois de atualizar: mostra, uma vez, o que mudou desde a última versão vista.
// Cada perfil guarda a sua (na pasta .estado das anotações): cada pessoa vê as Novidades uma vez.
import fs from "node:fs/promises";
import path from "node:path";
import { lerNovidades, versaoDaEtiqueta } from "../config/novidades.js";
import { CODIGO, gravar, RAIZ } from "./comum.js";
import { maisNova, versaoInstalada } from "./sincronia.js";

const ARQUIVO = path.join(RAIZ, ".estado", "novidades-vista.json");
const lerVista = async () => JSON.parse(await fs.readFile(ARQUIVO, "utf8").catch(() => "{}")).versao || null;

// As versões (como "0.20") com Novidades para mostrar agora, da mais nova para a mais antiga (no máximo 3).
// Sem nada guardado: o diário acabou de ganhar esta janela, ou é a primeira vez; mostra só a versão em uso.
export async function paraMostrar() {
  const instalada = await versaoInstalada(),
    vista = await lerVista();
  if (vista === instalada) return [];
  return lerNovidades(CODIGO)
    .filter((n) => {
      const v = versaoDaEtiqueta(n.versao);
      return !maisNova(v, instalada) && (vista ? maisNova(v, vista) : v === instalada);
    })
    .slice(0, 3)
    .map((n) => n.versao);
}
export const marcarVista = () => marcarVistaEm(RAIZ);
// Perfil novo: quem acabou de chegar não precisa das Novidades; elas aparecem a partir da próxima versão.
export async function marcarVistaEm(pasta) {
  const arquivo = path.join(pasta, ".estado", "novidades-vista.json");
  await fs.mkdir(path.dirname(arquivo), { recursive: true, mode: 0o700 });
  await gravar(arquivo, JSON.stringify({ versao: await versaoInstalada() }));
}
