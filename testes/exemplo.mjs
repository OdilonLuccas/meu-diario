// Um diário de exemplo, do zero, numa pasta temporária: usado pelo npm run testar e pelo app/gravar-novidade.mjs.
// Copia o programa (sem as anotações de ninguém) e põe só dados inventados.
import { execFileSync, fork } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CODIGO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const HUMORES = ["Calma", "Alegria", "Foco", "Cansaço", "Esperança", "Saudade"];
const FRASES = [
  "Caminhei de manhã e o dia rendeu.",
  "Li umas páginas antes de dormir.",
  "Dia corrido, mas terminei o que precisava.",
  "Estudei uma hora seguida, sem celular.",
  "Choveu a tarde toda; bom para ler.",
  "Encontrei um amigo que não via há tempos.",
];

function copiarPrograma(pasta) {
  const arquivos = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: CODIGO, encoding: "utf8" })
    .split("\n")
    .filter((f) => f && !/^(_data\/|posts\/|capas\/|fotos\/|pessoas\/|node_modules\/|dist\/|lixeira\/)/.test(f));
  for (const f of arquivos) {
    const de = path.join(CODIGO, f);
    if (!fs.existsSync(de) || fs.statSync(de).isDirectory()) continue;
    fs.mkdirSync(path.dirname(path.join(pasta, f)), { recursive: true });
    fs.copyFileSync(de, path.join(pasta, f));
  }
  for (const f of ["_data/humores.js", "_data/previa.js", "_data/niveis.json", "posts/posts.11tydata.js"]) {
    fs.mkdirSync(path.dirname(path.join(pasta, f)), { recursive: true });
    if (fs.existsSync(path.join(CODIGO, f))) fs.copyFileSync(path.join(CODIGO, f), path.join(pasta, f));
  }
  for (const d of ["capas", "fotos"]) fs.mkdirSync(path.join(pasta, d), { recursive: true });
  fs.symlinkSync(path.join(CODIGO, "node_modules"), path.join(pasta, "node_modules"));
}

async function porDados(pasta, { nome, dias, cheio }) {
  const { comeco } = await import(path.join(pasta, "painel/pastas.js"));
  for (const [k, v] of Object.entries(comeco(nome)))
    fs.writeFileSync(path.join(pasta, "_data", k + ".json"), JSON.stringify(v, null, 2));
  if (cheio)
    for (const f of fs.readdirSync(path.join(CODIGO, "testes/exemplo"))) {
      // o que foi lido ou visto, em datas recentes (para aparecer na Retrospectiva e no Livro do ano)
      const itens = JSON.parse(fs.readFileSync(path.join(CODIGO, "testes/exemplo", f), "utf8"));
      // "@+5" e "@-3" viram datas a partir de hoje (Estudos: sessões, revisões, cartões e prova)
      const datas = (x) =>
        Array.isArray(x)
          ? x.map(datas)
          : x && typeof x === "object"
            ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, datas(v)]))
            : typeof x === "string" && /^@[+-]?\d+$/.test(x)
              ? new Date(Date.now() + +x.slice(1) * 864e5).toLocaleDateString("sv-SE")
              : x;
      itens.splice(0, itens.length, ...datas(itens));
      itens.forEach((i, n) => {
        const d = new Date(Date.now() - (n + 1) * 9 * 864e5).toLocaleDateString("sv-SE");
        if (i.situacao === "lido") i.terminado ||= d;
        if (i.situacao === "já vi") i.visto ||= d;
      });
      fs.writeFileSync(path.join(pasta, "_data", f), JSON.stringify(itens, null, 2));
    }
  const hoje = Date.now();
  // umas fotos de exemplo (imagens do próprio programa), em Páginas do diário
  if (cheio)
    [
      ["novidades/midia/0.19/ano.webp", "Um ano inteiro de quadradinhos"],
      ["app/icone-512.png", "O ícone novo"],
    ].forEach(([f, titulo], n) => {
      const nome = `exemplo-${n}${path.extname(f)}`;
      fs.copyFileSync(path.join(CODIGO, f), path.join(pasta, "fotos", nome));
      const d = new Date(hoje - (n * 20 + 2) * 864e5).toLocaleDateString("sv-SE");
      fs.writeFileSync(
        path.join(pasta, "posts", `${d}-210000.md`),
        `---\ntitle: "${titulo}"\ndate: ${d}\nhumor: ["Alegria"]\nonde: pagina\n---\n\nUma tarde boa.\n\n![${titulo}](/fotos/${nome})\n`,
      );
    });
  for (let i = 0; i < dias; i++) {
    const d = new Date(hoje - i * 86400e3 * (cheio ? 1 : 3)).toLocaleDateString("sv-SE");
    if (cheio && i % 4 === 3) continue; // uns dias sem escrever, como na vida
    fs.writeFileSync(
      path.join(pasta, "posts", `${d}-2000${String(i).padStart(2, "0")}.md`),
      `---\ndate: ${d}\nhumor: ["${HUMORES[i % HUMORES.length]}"]\nonde: dia\n---\n\n${cheio ? FRASES[i % FRASES.length] : `Um dia de exemplo, número ${i}.`}\n`,
    );
  }
}

/** Liga um diário de exemplo. { dias, cheio (livros, filmes, músicas e dias variados), nome, porta } */
export async function diarioDeExemplo({ dias = 12, cheio = false, nome = "Teste", porta } = {}) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), "meudiario-exemplo-"));
  porta ||= 18900 + Math.floor(Math.random() * 500);
  const chave = "exemplo-" + Date.now();
  copiarPrograma(pasta);
  await porDados(pasta, { nome, dias, cheio });
  // um diário recém-criado não mostra as Novidades de versões que nunca usou (como na portaria)
  fs.mkdirSync(path.join(pasta, ".estado"), { recursive: true });
  const versao = JSON.parse(fs.readFileSync(path.join(pasta, "package.json"), "utf8")).version;
  fs.writeFileSync(path.join(pasta, ".estado/novidades-vista.json"), JSON.stringify({ versao }));
  let erros = "";
  const filho = fork(path.join(pasta, "painel/diario.js"), [], {
    cwd: pasta,
    env: { ...process.env, BLOG_PASTA: pasta, BLOG_SOQUETE: String(porta), BLOG_INTERNA: chave, BLOG_DONO: "1" },
    stdio: ["ignore", "ignore", "pipe", "ipc"],
  });
  filho.stderr.on("data", (b) => (erros += b));
  const fechar = () => {
    filho.removeAllListeners("exit");
    filho.kill();
    fs.rmSync(pasta, { recursive: true, force: true });
  };
  try {
    await new Promise((pronto, falhou) => {
      filho.on("message", (m) => m === "pronto" && setTimeout(pronto, 300));
      filho.on("exit", (c) => falhou(new Error("O diário parou (" + c + "): " + erros.slice(-800))));
    });
  } catch (e) {
    fechar();
    throw e;
  }
  const endereco = `http://127.0.0.1:${porta}`;
  const pedir = (caminho, corpo) =>
    fetch(endereco + caminho, {
      method: corpo ? "POST" : "GET",
      // listas viram campos repetidos (dia=1&dia=2), como num formulário
      body: corpo
        ? new URLSearchParams(
            Object.entries(corpo).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, v]])),
          )
        : undefined,
      headers: { "x-blog-interna": chave },
      redirect: "manual",
    });
  return { pasta, porta, chave, endereco, pedir, fechar };
}
