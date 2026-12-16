// Confere se está tudo certo depois de uma mudança: npm run conferir
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));
const problemas = [];
const roda = (args, previa = "1") =>
  execFileSync(process.execPath, args, { stdio: "pipe", env: { ...process.env, BLOG_PREVIA: previa } });

// 1. Os arquivos de dados estão bem escritos, com um id diferente para cada item e as capas no lugar?
for (const nome of fs.readdirSync("_data").filter((n) => n.endsWith(".json"))) {
  try {
    const dados = JSON.parse(fs.readFileSync(`_data/${nome}`, "utf8"));
    const itens = Array.isArray(dados) ? dados.filter((i) => typeof i === "object") : [];
    if (itens.some((i) => !i.id) || new Set(itens.map((i) => i.id)).size !== itens.length)
      problemas.push(`_data/${nome}: há item sem id ou com id repetido.`);
    for (const i of itens)
      if (i.capa && !fs.existsSync(`capas/${i.capa}`)) problemas.push(`_data/${nome}: falta a capa de "${i.titulo}".`);
  } catch (e) {
    problemas.push(`_data/${nome}: vírgula, aspas ou chave fora do lugar. ${e.message}`);
  }
}

for (const nome of fs.readdirSync("posts").filter((n) => n.endsWith(".md")))
  for (const [, foto] of fs.readFileSync(`posts/${nome}`, "utf8").matchAll(/\(\/fotos\/([\w-]+\.jpg)\)/g))
    if (!fs.existsSync(`fotos/${foto}`)) problemas.push(`posts/${nome}: falta a foto ${foto}.`);

// 2. Os programas estão bem escritos?
for (const pasta of ["config", "painel", "painel/navegador", "js"])
  for (const nome of fs.readdirSync(pasta).filter((n) => n.endsWith(".js")))
    try {
      roda(["--check", `${pasta}/${nome}`]);
    } catch (e) {
      problemas.push(`${pasta}/${nome}: ${e.stderr.toString().split("\n").slice(0, 5).join("\n")}`);
    }

// 3. O blog monta, aqui e na versão para a internet? (numa pasta provisória, sem mexer no que está no ar)
for (const previa of ["1", ""]) {
  const prova = fs.mkdtempSync(path.join(os.tmpdir(), "blog-"));
  try {
    roda(["node_modules/@11ty/eleventy/cmd.cjs", "--quiet", `--output=${prova}`], previa);
  } catch (e) {
    problemas.push(
      `Ao montar as páginas${previa ? "" : " para a internet"}: ${e.stderr.toString().trim().slice(0, 800)}`,
    );
  }
  fs.rmSync(prova, { recursive: true, force: true });
}

console.log(
  problemas.length ? `Encontrei ${problemas.length} problema(s):\n\n- ${problemas.join("\n- ")}` : "Tudo certo.",
);
process.exitCode = problemas.length ? 1 : 0;
