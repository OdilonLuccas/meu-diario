// As telas do painel: a moldura, os formulários de adicionar e editar e a lista de organizar.
import { avisoDesfazer } from "./desfazer.js";
import { estilo, scriptDoHorario } from "../config/aparencia.js";
import { cssDoDiario, daCategoria } from "../config/personalizar.js";
import { ICONE } from "../config/icone.js";
import { menu } from "../config/menu.js";
import { agora, erro, esc, lerDados } from "./comum.js";
import { listar } from "./dados.js";
import { NOTAS, TEM_CAPA, TIPOS } from "./tipos.js";

// Desenha um campo do formulário, conforme o tipo definido em tipos.js.
function campo(c, v) {
  const at = `name="${c.id}"${c.obrigatorio ? " required" : ""}`,
    so = c.so ? ` data-so="${c.so}"` : c.formatos ? ` data-formatos="${c.formatos}"` : "";
  if (c.tipo === "marca")
    return `<label class="marca"${so}><input type="checkbox" ${at} value="sim"${v ? " checked" : ""}>${c.rotulo}</label>`;
  if (c.opcoes === NOTAS)
    return `<fieldset${so}><legend>${c.rotulo}</legend><div class="notas">${NOTAS.map((n) => `<label${n ? "" : ' class="zero"'}><input type="radio" name="${c.id}" value="${n}" aria-label="${n ? `Nota ${n} de 5` : "Sem nota"}"${String(v || "") === n ? " checked" : ""}>${n ? "<i></i>" : "Sem nota"}</label>`).join("")}</div></fieldset>`;
  if (c.opcoes) {
    const atual = c.opcoes.includes(v) ? v : c.opcoes[0];
    return `<fieldset${so}><legend>${c.rotulo}</legend><div class="pilulas">${c.opcoes.map((o) => `<label><input type="radio" name="${c.id}" value="${o}"${o === atual ? " checked" : ""}>${o === "lido" ? "Já li" : o[0].toUpperCase() + o.slice(1)}</label>`).join("")}</div></fieldset>`;
  }
  const h =
    c.tipo === "texto"
      ? `<textarea ${at}>\n${esc(v)}</textarea>`
      : `<input type="${c.tipo || "text"}" ${at}${c.curto ? ` maxlength="${c.curto}"` : ""}${c.tipo === "number" ? ` min="${c.zero ? 0 : 1}" max="9999999"` : ""} value="${esc(v)}">`;
  return `<label${so}>${c.rotulo}${h}</label>`;
}

// A moldura de todas as telas: cores, menu e conteúdo.
export const casca = async (titulo, corpo, atual) => {
  const site = await lerDados("site").catch(() => ({ titulo: "Blog" }));
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)} · Edição</title><link rel="icon" href="${ICONE}">${scriptDoHorario(site)}<style id="cores">${estilo(site)}</style><style id="estilo-diario">${cssDoDiario(site)}</style><link rel="stylesheet" href="/blog/css/estilo.css"><link rel="stylesheet" href="/blog/css/ambientes.css"><link rel="stylesheet" href="/blog/css/musica.css"><link rel="stylesheet" href="/blog/css/menu.css"></head><body class="painel">
${menu(site, atual, true, "/blog")}<main class="largura">${corpo}</main>${avisoDesfazer()}<script src="/blog/js/dicas.js" defer data-so-avisos></script><script src="/blog/js/caber.js" defer></script></body></html>`;
};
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
<p class="autor">${esc([i.autor || i.artista || i.ano, i.situacao === "lido" ? "já li" : i.situacao, i.data?.split("-").reverse().join("/"), i.onde === "rascunho" && "rascunho", !i.capa && TEM_CAPA.includes(tipo) && "sem capa"].filter(Boolean).join(", "))}</p></div>
<div class="acoes"><a href="/painel/${tipo}?editar=${encodeURIComponent(i.id)}">Editar</a>${botaoApagar(tipo, i.id)}</div></li>`,
        )
        .join("")}</ul>`
    : "<p>Nada por aqui ainda.</p>"
}
<script type="module" src="/painel/editor.js"></script>`,
    t.ver.slice(5),
  );
}

export async function pagina(tipo, q) {
  const t = TIPOS[tipo],
    edita = q.get("editar") ? (await listar(tipo)).find((i) => i.id === q.get("editar")) : null;
  if (q.get("editar") && !edita) throw erro(404, "Esse item não existe mais.");
  const v = edita || {
      data: agora().slice(0, 10),
      situacao: q.get("situacao"),
      formato: q.get("formato"),
      // as sugestões da página Metas abrem o formulário já preenchido
      // (e o Compartilhar do celular abre o Web com o link e o título)
      ...(tipo === "metas" || tipo === "web"
        ? Object.fromEntries(
            t.campos
              .filter((c) => (tipo === "metas" || ["link", "titulo"].includes(c.id)) && q.get(c.id))
              .map((c) => [c.id, q.get(c.id).slice(0, 2000)]),
          )
        : {}),
    },
    capa = TEM_CAPA.includes(tipo),
    site = await lerDados("site");
  const fonte = {
    filmes: "a Wikipédia e o TVmaze",
    livros: "a Apple e a Open Library",
    musicas: "a Apple ou o Deezer",
    jogos: "a Wikipédia",
  }[tipo];
  const busca =
    capa && fonte
      ? `<div><button type="button" id="procurar">${tipo === "musicas" ? "Procurar na internet" : "Procurar capa e informações"}</button>
<p class="dica" id="dizcapa" role="status">Escreva o nome e procure. A busca envia só o nome e ${["filmes", "jogos"].includes(tipo) ? "mais nada" : tipo === "livros" ? "o autor" : "o artista"} para ${fonte}.</p><div class="achadas" id="achadas"></div></div>`
      : "";
  const serie = tipo === "filmes" && v.formato === "série",
    nome = (edita ? t.muda : t.novo).replace("filme", serie ? "série" : "filme");
  const campos = t.campos
    .map((c) => campo(c, v[c.id]) + (["autor", "ano", "artista"].includes(c.id) ? busca : ""))
    .join("\n");
  return casca(
    nome,
    `${voltar(t)}<h1>${nome}</h1>
<div class="editor"><form class="ficha" id="editor" data-tipo="${tipo}" data-tema="${esc(site.tema)}" data-estante="${tipo === "livros" ? esc(daCategoria(site, "livros").estante) : ""}" data-capa="${v.capa ? `/blog/capas/${esc(v.capa)}` : ""}" data-tom="${esc(v.tom)}" method="post" action="/painel/${tipo}"><input type="hidden" name="id" value="${esc(edita?.id)}">
${campos}
${capa ? `${["novaCapa", "tom", "previa", "ref", "capaPropria", "anoDisco", "genero"].map((n) => `<input type="hidden" name="${n}">`).join("")}<fieldset><legend>Usar uma imagem minha como capa</legend><input type="file" id="arquivo" accept="image/*" aria-label="Imagem da capa">${v.capa ? '<label class="marca"><input type="checkbox" name="semCapa" value="sim">Tirar a capa atual</label>' : ""}</fieldset>` : ""}
<div class="acoes"><button>Salvar</button><a href="${t.ver}${edita && tipo !== "diario" ? "#c" + esc(edita.id) : ""}">Cancelar</a></div></form>
<aside class="espelho" aria-label="Prévia"><p class="rotulo">Prévia: como vai ficar no blog</p><div id="espelho"></div>${edita ? `<div class="acoes" style="margin-top:1.5rem">${botaoApagar(tipo, edita.id)}</div>` : ""}</aside></div>
<script type="module" src="/painel/editor.js"></script>`,
    t.ver.slice(5),
  );
}
