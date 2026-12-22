// O manual dentro do blog (Ajustes, Manual). Os textos ficam na pasta docs, e as imagens também.
import { rotulo, versaoInstalada } from "./sincronia.js";
import fs from "node:fs/promises";
import path from "node:path";
import MarkdownIt from "markdown-it";
import { erro, esc, RAIZ } from "./comum.js";
import { casca } from "./telas.js";

const PARTES = [
  ["1-manual-de-uso.md", "Como usar"],
  ["2-como-modificar.md", "Como modificar"],
  ["3-como-funciona.md", "Como funciona"],
  ["4-copia-de-seguranca.md", "Cópia de segurança"],
];
const md = new MarkdownIt({ html: true });
// Cada título ganha um endereço, igual ao do GitHub, para os links entre os manuais funcionarem.
const endereco = (t) =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
md.renderer.rules.heading_open = (tokens, i) => `<${tokens[i].tag} id="${esc(endereco(tokens[i + 1].content))}">`;

export async function imagemDoManual(nome) {
  if (!/^[\w-]+\.png$/.test(nome)) throw erro(404, "Imagem não encontrada.");
  return fs.readFile(path.join(RAIZ, "docs", nome)).catch(() => {
    throw erro(404, "Imagem não encontrada.");
  });
}

export async function paginaManual(q) {
  const n = Math.max(
      0,
      PARTES.findIndex(([a]) => a[0] === q.get("parte")),
    ),
    texto = await fs.readFile(path.join(RAIZ, "docs", PARTES[n][0]), "utf8"),
    indice = [...texto.replace(/```[\s\S]*?```/g, "").matchAll(/^## (.+)$/gm)].map((m) => m[1]),
    corpo = md
      .render(texto)
      .replace(/src="([\w-]+\.png)"/g, 'src="/painel/manual/$1" loading="lazy"')
      .replace(/href="([1-4])-[\w-]+\.md/g, 'href="/painel/manual?parte=$1');
  const versao = rotulo(await versaoInstalada());
  return casca(
    PARTES[n][1],
    `<p class="versao-app">Meu Diário ${esc(versao)}</p><nav class="partes" aria-label="Manuais">${PARTES.map(([a, nome], i) => `<a href="/painel/manual?parte=${a[0]}"${i === n ? ' aria-current="page"' : ""}>${nome}</a>`).join("")}</nav>
<div class="manual"><nav class="indice" aria-label="Nesta página">${indice.map((t) => `<a href="#${esc(endereco(t))}">${esc(t)}</a>`).join("")}<button type="button" class="leve" onclick="localStorage.removeItem('dicas-fechadas');this.textContent='As dicas voltam no diário.'">Mostrar as dicas de novo</button></nav><article class="texto">${corpo}</article></div>`,
    "ajustes",
  );
}
