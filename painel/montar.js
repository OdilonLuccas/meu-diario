// Transforma as anotações em páginas (pasta _previa), depois de cada mudança.
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { RAIZ, trocarNome } from "./comum.js";
import { arrumarRepetidos, completarDados, migrarMetas } from "./dados.js";
import { gravarLembretesDeMetas } from "./lembrete.js";

export const PREVIA = path.join(RAIZ, "_previa");

export async function montar() {
  await completarDados().catch((e) => console.error("Dados:", e.message));
  await gravarLembretesDeMetas().catch((e) => console.error("Lembretes das metas:", e.message));
  await migrarMetas().catch((e) => console.error("Metas:", e.message)); // também o que chega pela sincronia
  // cada item é único: junta os repetidos que chegaram pela sincronia ou ficaram de antes
  await arrumarRepetidos().catch((e) => console.error("Repetidos:", e.message));
  // monta ao lado e só troca no fim: se algo falhar, o blog anterior continua no ar
  const nova = PREVIA + "-nova";
  await fs.rm(nova, { recursive: true, force: true, maxRetries: 5 });
  await new Promise((ok, falha) =>
    execFile(
      process.execPath,
      [path.join(RAIZ, "node_modules/@11ty/eleventy/cmd.cjs"), "--quiet", "--output=_previa-nova"],
      { cwd: RAIZ, env: { ...process.env, BLOG_PREVIA: "1" } },
      (e, _o, se) => (e ? falha(new Error(se || e.message)) : ok()),
    ),
  );
  await fs.rm(PREVIA, { recursive: true, force: true, maxRetries: 5 });
  await trocarNome(nova, PREVIA);
}
let fila = Promise.resolve(); // uma gravação por vez
export const naFila = (f) => (fila = fila.catch(() => {}).then(f));
