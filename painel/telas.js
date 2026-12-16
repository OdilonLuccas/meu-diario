// As telas do painel: a moldura, os formulários de adicionar e editar e a lista de organizar.
import { estilo } from "../config/aparencia.js";
import { menu } from "../config/menu.js";
import { agora, erro, esc, lerDados } from "./comum.js";
import { listar } from "./dados.js";
import { NOTAS, TEM_CAPA, TIPOS } from "./tipos.js";

// Desenha um campo do formulário, conforme o tipo definido em tipos.js.
function campo(c, v) {
  const at = `name="${c.id}"${c.obrigatorio ? " required" : ""}`,
    so = c.so ? ` data-so="${c.so}"` : c.formatos ? ` data-formatos="${c.formatos}"` : "";
  if (c.tipo === "marca")
    return `<label class="marca"><input type="checkbox" ${at} value="sim"${v ? " checked" : ""}>${c.rotulo}</label>`;
  if (c.opcoes === NOTAS)
    return `<fieldset${so}><legend>${c.rotulo}</legend><div class="notas">${NOTAS.map((n) => `<label${n ? "" : ' class="zero"'}><input type="radio" name="${c.id}" value="${n}" aria-label="${n ? `Nota ${n} de 5` : "Sem nota"}"${String(v || "") === n ? " checked" : ""}>${n ? "<i></i>" : "Sem nota"}</label>`).join("")}</div></fieldset>`;
  if (c.tipo === "varios")
    return `<fieldset><legend>${c.rotulo}</legend><div class="pilulas">${c.opcoes.map((o) => `<label><input type="checkbox" name="${c.id}" value="${o}"${v?.includes(o) ? " checked" : ""}>${o}</label>`).join("")}</div></fieldset>`;
  if (c.opcoes) {
    const atual = c.opcoes.includes(v) ? v : c.opcoes[0];
    return `<fieldset><legend>${c.rotulo}</legend><div class="pilulas">${c.opcoes.map((o) => `<label><input type="radio" name="${c.id}" value="${o}"${o === atual ? " checked" : ""}>${o === "lido" ? "Já li" : o[0].toUpperCase() + o.slice(1)}</label>`).join("")}</div></fieldset>`;
  }
  if (c.tipo === "grande")
    return `<div><label for="texto" style="margin-bottom:.4rem">${c.rotulo}</label><div class="ferramentas" id="ferramentas"><button type="button" data-a="**" data-z="**">Negrito</button><button type="button" data-a="*" data-z="*">Itálico</button><button type="button" data-linha="## ">Subtítulo</button><button type="button" data-linha="- ">Lista</button><button type="button" data-linha="&gt; ">Citação</button><button type="button" id="porfoto">Foto</button><input type="file" id="foto" accept="image/*" hidden></div><p class="dica" id="dizfoto" role="status" hidden></p><textarea id="texto" ${at} class="grande">\n${esc(v)}</textarea></div>`;
  const h =
    c.tipo === "texto"
      ? `<textarea ${at}>\n${esc(v)}</textarea>`
      : `<input type="${c.tipo || "text"}" ${at} value="${esc(v)}">`;
  return `<label${so}>${c.rotulo}${h}</label>`;
}

// A moldura de todas as telas: cores, menu e conteúdo.
export const casca = async (titulo, corpo, atual) => {
  const site = await lerDados("site").catch(() => ({ titulo: "Blog" }));
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)} · Edição</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath fill='%231f6f5c' d='M4 6h7v22H4z'/%3E%3Cpath fill='%23e0a526' d='M12 3h7v25h-7z'/%3E%3Cpath fill='%23c2476b' d='M20 9h7v19h-7z'/%3E%3C/svg%3E"><style id="cores">${estilo(site)}</style><link rel="stylesheet" href="/blog/css/estilo.css"><link rel="stylesheet" href="/blog/css/ambientes.css"><link rel="stylesheet" href="/blog/css/musica.css"></head><body class="painel">
${menu(site, atual, true, "/blog")}<main class="largura">${corpo}</main></body></html>`;
};
// A única tela que o celular vê antes da senha. Não mostra nada do diário.
export async function telaEntrar(aviso) {
  const site = await lerDados("site").catch(() => ({}));
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Entrar</title><style>${estilo(site)}
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:1.25rem;background:var(--fundo);color:var(--tinta);font:1.1rem/1.5 system-ui,sans-serif}
form{width:100%;max-width:22rem;display:grid;gap:1rem}h1{margin:0}p{margin:0}label{display:grid;gap:.4rem}input,button{font:inherit;padding:.8rem 1rem;border-radius:8px;border:1.5px solid var(--suave);background:var(--papel);color:inherit}button{background:var(--acao);color:var(--sobre-acao);border:0;font-weight:600}</style></head>
<body><form method="post" action="/entrar"><h1>Entrar</h1>${aviso ? `<p role="alert">${esc(aviso)}</p>` : ""}<label>Senha<input type="password" name="senha" required autofocus autocomplete="current-password"></label><button>Entrar</button></form></body></html>`;
}
const botaoApagar = (tipo, id) =>
  `<form method="post" action="/painel/${tipo}/apagar"><input type="hidden" name="id" value="${esc(id)}"><button class="leve" data-apagar>Apagar</button></form>`;
const voltar = (t) => `<a class="voltar" href="${t.ver}">Voltar para ${t.pagina}</a>`;

export async function paginaLista(tipo, q) {
  const t = TIPOS[tipo],
    itens = await listar(tipo);
  return casca(
    t.nome,
    `${voltar(t)}${q.get("ok") ? '<p class="aviso" role="status">Apagado. Se mudar de ideia, está na <a href="/painel/lixeira">lixeira</a>.</p>' : ""}
<div class="cabecalho"><h1>${tipo === "diario" ? "Meus textos" : "Minhas anotações: " + t.nome.toLowerCase()}</h1><p class="botoes"><a class="botao" href="/painel/${tipo}">${t.novo}</a></p></div>
${
  itens.length
    ? `<ul class="itens">${itens
        .map(
          (
            i,
          ) => `<li>${i.capa ? `<img src="/blog/capas/${esc(i.capa)}" alt="">` : ""}<div><h3>${esc(i.titulo || i.texto?.slice(0, 60))}</h3>
<p class="autor">${esc([i.autor || i.artista || i.ano, i.situacao === "lido" ? "já li" : i.situacao, i.data?.split("-").reverse().join("/"), i.rascunho && "rascunho", !i.capa && TEM_CAPA.includes(tipo) && "sem capa"].filter(Boolean).join(", "))}</p></div>
<div class="acoes"><a href="/painel/${tipo}?editar=${encodeURIComponent(i.id)}">Editar</a>${botaoApagar(tipo, i.id)}</div></li>`,
        )
        .join("")}</ul>`
    : "<p>Nada por aqui ainda.</p>"
}
${tipo === "metas" ? `<div style="max-width:40rem;margin-top:3rem">${await formLeitura()}</div>` : ""}<script type="module" src="/painel/editor.js"></script>`,
    t.ver.slice(5),
  );
}

export async function pagina(tipo, q) {
  const t = TIPOS[tipo],
    edita = q.get("editar") ? (await listar(tipo)).find((i) => i.id === q.get("editar")) : null;
  if (q.get("editar") && !edita) throw erro(404, "Esse item não existe mais.");
  const v = edita || {
      data: agora().slice(0, 10),
      rascunho: true,
      situacao: q.get("situacao"),
      formato: q.get("formato"),
    },
    capa = TEM_CAPA.includes(tipo),
    site = await lerDados("site");
  const fonte = {
    filmes: "a Wikipédia e o TVmaze",
    livros: "a Apple e a Open Library",
    musicas: "a Apple ou o Deezer",
  }[tipo];
  const busca = capa
    ? `<div><button type="button" id="procurar">${tipo === "musicas" ? "Procurar na internet" : "Procurar capa e informações"}</button>
<p class="dica" id="dizcapa" role="status">Escreva o nome e procure. A busca envia só o nome e ${tipo === "filmes" ? "mais nada" : tipo === "livros" ? "o autor" : "o artista"} para ${fonte}.</p><div class="achadas" id="achadas"></div></div>`
    : "";
  const serie = tipo === "filmes" && v.formato === "série",
    nome = (edita ? t.muda : t.novo).replace("filme", serie ? "série" : "filme");
  const campos = t.campos
    .map((c) => campo(c, v[c.id]) + (["autor", "ano", "artista"].includes(c.id) ? busca : ""))
    .join("\n");
  return casca(
    nome,
    `${voltar(t)}<h1>${nome}</h1>
<div class="editor"><form class="ficha" id="editor" data-tipo="${tipo}" data-tema="${esc(site.tema)}" data-capa="${v.capa ? `/blog/capas/${esc(v.capa)}` : ""}" data-tom="${esc(v.tom)}" method="post" action="/painel/${tipo}"><input type="hidden" name="id" value="${esc(edita?.id)}">
${campos}
${capa ? `${["novaCapa", "tom", "previa", "ref", "capaPropria", "anoDisco", "genero"].map((n) => `<input type="hidden" name="${n}">`).join("")}<fieldset><legend>Usar uma imagem minha como capa</legend><input type="file" id="arquivo" accept="image/*" aria-label="Imagem da capa">${v.capa ? '<label class="marca"><input type="checkbox" name="semCapa" value="sim">Tirar a capa atual</label>' : ""}</fieldset>` : ""}
<div class="acoes"><button>Salvar</button><a href="${t.ver}${edita && tipo !== "diario" ? "#c" + esc(edita.id) : ""}">Cancelar</a></div></form>
<aside class="espelho" aria-label="Prévia"><p class="rotulo">Prévia: como vai ficar no blog</p><div id="espelho"></div>${edita ? `<div class="acoes" style="margin-top:1.5rem">${botaoApagar(tipo, edita.id)}</div>` : ""}</aside></div>
<script type="module" src="/painel/editor.js"></script>`,
    t.ver.slice(5),
  );
}

async function formLeitura() {
  const { ano, total } = (await lerDados("metas")).livros;
  return `<h2 id="leitura">Meta de leitura</h2><form class="ficha" method="post" action="/painel/metas/leitura" style="background:var(--papel);padding:1.5rem;border-radius:12px">
<label>Quantos livros<input type="number" name="total" min="1" max="999" required value="${esc(total)}"></label>
<label>Em que ano<input type="number" name="ano" min="2000" max="2100" required value="${esc(ano)}"></label><div class="acoes"><button>Salvar meta de leitura</button></div></form>`;
}
