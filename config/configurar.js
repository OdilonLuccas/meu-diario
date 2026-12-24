// Primeira vez em cada parte: em vez de muitas perguntas ao criar o perfil, cada parte pergunta o que precisa (uma ou
// duas coisas) na primeira vez que a pessoa entra nela. O cartão some quando a pessoa responde, diz "Agora não",
// desliga a parte, ou quando a parte já tem alguma coisa guardada. A resposta fica em site.configurado.
import { SERVICOS } from "./ouvir.js";
import { sugestoes } from "./metas.js";

export const HABITOS_SUGERIDOS = [
  "Beber 2 litros de água",
  "Caminhar",
  "Ler 10 páginas",
  "Estudar 1 bloco",
  "Dormir antes das 23h",
  "Meditar 5 minutos",
];
export const METAS_DE_LEITURA = [6, 12, 24];

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const marca = (nome, valor, texto, ligada) =>
  `<label class="pilula"><input type="checkbox" name="${nome}" value="${esc(valor)}"${ligada ? " checked" : ""}>${esc(texto)}</label>`;
const escolha = (nome, valor, texto, ligada) =>
  `<label class="pilula"><input type="radio" name="${nome}" value="${esc(valor)}"${ligada ? " checked" : ""}>${esc(texto)}</label>`;
const topo = (k, texto, site) =>
  `<label class="chave"><input type="checkbox" role="switch" name="topo" value="sim"${site[k] !== false ? " checked" : ""}><span>${esc(texto)}</span></label>`;
const anoDaMeta = (hoje = new Date()) => hoje.getFullYear() + (hoje.getMonth() === 11 ? 1 : 0);

// O que cada parte pergunta. nome: como a parte é chamada; corpo(site): os campos; desligar: o "Não vou usar".
export const PERGUNTAS = {
  diario: {
    nome: "o diário",
    titulo: "Quer acompanhar alguns hábitos?",
    texto:
      "Escolha os que quiser: eles viram caixinhas aqui no início, para marcar quando fizer. Dá para mudar depois em Personalizar.",
    corpo: () =>
      `<fieldset><legend class="sr">Hábitos</legend><div class="pilulas">${HABITOS_SUGERIDOS.map((h) => marca("habito", h, h)).join("")}</div></fieldset>
<label>Outro hábito (opcional)<input name="outro" maxlength="40" placeholder="Ex.: Tomar sol de manhã"></label>`,
  },
  livros: {
    nome: "a Biblioteca",
    titulo: "Biblioteca",
    texto: "Os livros que você quer ler, está lendo e já leu. Para começar, duas perguntas rápidas.",
    corpo: (site, extra) =>
      `<fieldset><legend>Quantos livros quer ler em ${anoDaMeta()}?</legend><div class="pilulas">${escolha("meta", "0", "Sem meta", true)}${METAS_DE_LEITURA.map((n) => escolha("meta", n, `${n} livros`)).join("")}</div></fieldset>
${topo("mostrarLivros", "Mostrar no topo do diário o livro que estou lendo", site)}
<p class="dica">Já tem uma lista em outro lugar? <a href="/painel/livros/importar">Trazer do Goodreads ou de uma planilha</a>.</p>`,
  },
  filmes: {
    nome: "a Locadora",
    titulo: "Locadora",
    texto:
      "Filmes e séries: o que quer ver, o que está vendo e o que achou. Nas séries que você está vendo, o diário avisa quando sai episódio novo.",
    corpo: (site) => topo("mostrarFilmes", "Mostrar no topo do diário o que estou assistindo", site),
  },
  musicas: {
    nome: "a Discoteca",
    titulo: "Discoteca",
    texto: "Músicas, álbuns, artistas e podcasts, com trechos para ouvir aqui mesmo.",
    corpo: (site) =>
      `<fieldset><legend>Onde você ouve música?</legend><div class="pilulas">${Object.entries(SERVICOS)
        .map(([v, s]) => escolha("ouvirEm", v, s.nome, (site.ouvirEm || "apple") === v))
        .join("")}</div></fieldset>
${topo("mostrarMusicas", "Mostrar no topo do diário o que estou ouvindo", site)}`,
  },
  jogos: {
    nome: "o Fliperama",
    titulo: "Fliperama",
    texto: "Os jogos que quer jogar, está jogando e já zerou.",
    corpo: (site, extra) =>
      `${topo("mostrarJogos", "Mostrar no topo do diário o jogo que estou jogando", site)}${
        extra.linux
          ? `<p class="dica">Tem jogos na pasta Jogos ou no RetroArch? <a href="/painel/jogos/importar">Trazer do computador</a>.</p>`
          : ""
      }`,
  },
  receitas: {
    nome: "as Receitas",
    titulo: "Receitas",
    texto: "As receitas que quer fazer e as que já fez, com ingredientes, modo de preparo e como ficou.",
    corpo: () =>
      `<p class="dica">Comece por uma receita de família: <a href="/painel/receitas">adicionar receita</a>.</p>`,
  },
  estudos: {
    nome: "os Estudos",
    titulo: "Estudos",
    texto: "Para concurso, faculdade ou curso. Responda só o que quiser: dá para completar depois.",
    corpo: (site) =>
      `<div class="duas"><label>Vai fazer uma prova? Qual (opcional)<input name="prova" maxlength="80" placeholder="Ex.: Concurso do TRF"></label><label>Data da prova<input type="date" name="data"></label></div>
<label>Matérias, uma por linha (opcional)<textarea name="materias" rows="3" placeholder="Português&#10;Informática&#10;Direito Administrativo"></textarea></label>
${topo("mostrarProva", "Mostrar no topo do diário os dias até a prova", site)}`,
  },
  metas: {
    nome: "as Metas",
    titulo: "Metas",
    texto:
      "Leitura, exercício, dinheiro, cursos, o que quiser. Escolha uma ideia pronta para começar (dá para mudar tudo antes de salvar), ou crie a sua.",
    corpo: () =>
      `<ul class="ideias-rapidas">${sugestoes()
        .slice(0, 4)
        .map(
          (s) =>
            `<li><a href="/painel/metas?${Object.entries(s)
              .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
              .join("&amp;")}"><span aria-hidden="true">${esc(s.icone)}</span> ${esc(s.titulo)}</a></li>`,
        )
        .join("")}</ul>`,
  },
  web: {
    nome: "a Web",
    titulo: "Web",
    texto: "Vídeos, posts e páginas para ver depois. YouTube, Instagram, TikTok e outros abrem aqui mesmo.",
    corpo: () =>
      `<label>Guarde o primeiro link (opcional)<input type="url" name="link" placeholder="https://…"></label>`,
  },
};
// Quais partes dá para desligar (o "Não vou usar"): a chave em Aparência › Partes
export const CHAVE_DA_PARTE = {
  livros: "usarLivros",
  filmes: "usarFilmes",
  musicas: "usarMusicas",
  metas: "usarMetas",
  web: "usarWeb",
  jogos: "usarJogos",
  receitas: "usarReceitas",
  estudos: "usarEstudos",
};

// O cartão da primeira vez (ou "" se não for para mostrar)
export function cartaoConfigurar(parte, site, itens, extra = {}) {
  const p = PERGUNTAS[parte];
  if (!p || site?.configurado?.[parte] || (Array.isArray(itens) && itens.length)) return "";
  if (site?.avisos?.primeiraVez === false) return ""; // desligado em Ajustes › Lembretes, avisos e dicas
  const semCartoes = `<p class="sem-cartoes"><button class="link" name="acao" value="sem-cartoes" formnovalidate>Não mostrar estas perguntas em nenhuma parte</button></p>`;
  const desligar = CHAVE_DA_PARTE[parte]
    ? `<button class="leve" name="acao" value="desligar" formnovalidate>Não vou usar ${p.nome}</button>`
    : "";
  return `<section class="configurar" aria-labelledby="cfg-${parte}"><form class="ficha" method="post" action="/painel/configurar">
<input type="hidden" name="parte" value="${parte}">
<p class="linha">${parte === "diario" ? "Para começar" : "Primeira vez aqui"}</p><h2 id="cfg-${parte}">${esc(p.titulo)}</h2><p>${esc(p.texto)}</p>
${p.corpo(site || {}, extra)}
<div class="acoes"><button name="acao" value="pronto">Pronto</button><button class="leve" name="acao" value="depois" formnovalidate>Agora não</button>${desligar}</div>
${semCartoes}</form></section>`;
}
export { anoDaMeta };
