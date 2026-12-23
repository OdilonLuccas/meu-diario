// O que cada categoria tem: os campos do formulário, as opções e os nomes dos botões.
// É aqui que se acrescenta um campo novo. Veja docs/2-como-modificar.md.
//
// Cada campo aceita:
//   id           nome usado no arquivo de dados (sem espaço nem acento)
//   rotulo       o que aparece escrito na tela
//   tipo         "texto" (várias linhas), "grande" (o do diário), "humor", "date", "number", "url" ou "marca" (caixinha)
//   opcoes       lista de botões para escolher um; o primeiro é o padrão
//   obrigatorio  true se não puder ficar vazio
//   so           só aparece quando a situação for esta
//   formatos     só aparece para estes formatos, separados por vírgula
//   zero         (number) aceita 0
//   curto        tamanho máximo do texto
import { CONTAS, FORMATOS } from "../config/metas.js";
import { lerDados } from "./comum.js";

export const NIVEIS = await lerDados("niveis");
export const NOTAS = ["", "1", "2", "3", "4", "5"];

export const TIPOS = {
  diario: {
    nome: "Diário",
    pagina: "o diário",
    novo: "Escrever no diário",
    muda: "Editar texto",
    ver: "/blog/",
    campos: [
      { id: "titulo", rotulo: "Título (opcional)" },
      { id: "texto", rotulo: "Texto", tipo: "grande", obrigatorio: true },
      { id: "humor", rotulo: "Como foi o dia", tipo: "humor" },
      { id: "data", rotulo: "Data", tipo: "date", obrigatorio: true },
      { id: "onde", rotulo: "Guardar como", opcoes: ["pagina", "rascunho", "dia"] },
      { id: "privado", rotulo: "Só para mim", tipo: "marca" },
    ],
  },
  livros: {
    nome: "Livros",
    pagina: "a biblioteca",
    novo: "Adicionar livro",
    muda: "Editar livro",
    ver: "/blog/biblioteca/",
    campos: [
      { id: "titulo", rotulo: "Título do livro", obrigatorio: true },
      { id: "autor", rotulo: "Autor" },
      { id: "situacao", rotulo: "Em que prateleira fica", opcoes: ["quero ler", "lendo", "lido"] },
      { id: "nota", rotulo: "Minha nota", opcoes: NOTAS, so: "lido" },
      { id: "terminado", rotulo: "Terminei em", tipo: "date", so: "lido" },
      { id: "opiniao", rotulo: "O que achei, ou por que quero ler", tipo: "texto" },
      { id: "resumo", rotulo: "Do que se trata (a busca preenche)", tipo: "texto" },
    ],
  },
  filmes: {
    nome: "Filmes e séries",
    pagina: "a locadora",
    novo: "Adicionar filme",
    muda: "Editar filme",
    ver: "/blog/locadora/",
    campos: [
      { id: "formato", rotulo: "O que é", opcoes: ["filme", "série"] },
      { id: "titulo", rotulo: "Título", obrigatorio: true },
      { id: "ano", rotulo: "Ano" },
      { id: "situacao", rotulo: "Em que prateleira fica", opcoes: ["quero assistir", "assistindo", "já vi"] },
      { id: "temporada", rotulo: "Temporada em que estou", tipo: "number", formatos: "série" },
      { id: "episodio", rotulo: "Episódio em que estou", tipo: "number", formatos: "série" },
      { id: "nota", rotulo: "Minha nota", opcoes: NOTAS, so: "já vi" },
      { id: "visto", rotulo: "Terminei de assistir em", tipo: "date", so: "já vi" },
      { id: "opiniao", rotulo: "O que achei, ou por que quero assistir", tipo: "texto" },
      { id: "resumo", rotulo: "Do que se trata (a busca preenche)", tipo: "texto" },
    ],
  },
  musicas: {
    nome: "Músicas",
    pagina: "a discoteca",
    novo: "Adicionar à discoteca",
    muda: "Editar item da discoteca",
    ver: "/blog/discoteca/",
    campos: [
      { id: "formato", rotulo: "O que é", opcoes: ["música", "CD", "Artista", "Podcast"] },
      { id: "titulo", rotulo: "Nome", obrigatorio: true },
      { id: "artista", rotulo: "Artista", formatos: "música,CD,Podcast" },
      { id: "situacao", rotulo: "Situação", opcoes: ["ouvindo agora", "ouvi antes"] },
      { id: "nivel", rotulo: "Quanto estou gostando", opcoes: ["ainda não sei", ...NIVEIS] },
      { id: "porque", rotulo: "Por que estou ouvindo, ou por que gosto", tipo: "texto" },
      { id: "link", rotulo: "Link para ouvir completa (opcional)", tipo: "url" },
    ],
  },
  metas: {
    nome: "Metas",
    pagina: "as metas",
    novo: "Adicionar meta",
    muda: "Editar meta",
    ver: "/blog/metas/",
    arquivo: "objetivos",
    campos: [
      { id: "titulo", rotulo: "Meta", obrigatorio: true },
      { id: "icone", rotulo: "Ícone (opcional: um emoji, como 📚 🏃 💰 🎓)", curto: 8 },
      { id: "formato", rotulo: "Como acompanhar", opcoes: FORMATOS },
      { id: "conta", rotulo: "O que contar", opcoes: Object.keys(CONTAS), formatos: "conta sozinho" },
      { id: "alvo", rotulo: "Quanto quero alcançar", tipo: "number", formatos: "contador,conta sozinho" },
      { id: "unidade", rotulo: "De quê (ex.: km, horas, reais, páginas)", curto: 30, formatos: "contador" },
      { id: "feito", rotulo: "Quanto já fiz", tipo: "number", zero: true, formatos: "contador" },
      { id: "etapas", rotulo: "Etapas (uma por linha)", tipo: "texto", formatos: "lista de etapas" },
      {
        id: "desde",
        rotulo: "Começo (opcional, serve para o ritmo; nas que contam sozinhas, vazio é 1º de janeiro)",
        tipo: "date",
        formatos: "contador,conta sozinho,lista de etapas",
      },
      { id: "situacao", rotulo: "Situação", opcoes: ["em andamento", "ainda não comecei", "pausada", "concluída"] },
      { id: "prazo", rotulo: "Prazo (opcional)", tipo: "date" },
      { id: "inicio", rotulo: "Mostrar no topo do diário", tipo: "marca" },
      { id: "detalhes", rotulo: "Por que essa meta importa (opcional)", tipo: "texto" },
    ],
  },
  web: {
    nome: "Links",
    pagina: "a página Web",
    novo: "Adicionar link",
    muda: "Editar link",
    ver: "/blog/web/",
    campos: [
      { id: "link", rotulo: "Link", tipo: "url", obrigatorio: true },
      { id: "titulo", rotulo: "Título (se deixar vazio, eu procuro)" },
      { id: "situacao", rotulo: "Em que lista fica", opcoes: ["ver depois", "visto"] },
      { id: "opiniao", rotulo: "Por que guardei, ou o que achei", tipo: "texto" },
    ],
  },
};
export const TEM_CAPA = ["livros", "filmes", "musicas"];
// O que dá para mudar direto na página, sem abrir a edição.
export const NA_PAGINA = {
  musicas: ["sentir", "esquecer", "atualizar", "nivel", "ouvido"],
  livros: ["sentir", "esquecer", "nivel", "nota", "situacao"],
  filmes: ["sentir", "esquecer", "nivel", "nota", "situacao", "andar"],
  metas: ["sentir", "esquecer", "situacao", "somar", "etapa"],
  web: ["nivel", "situacao"],
};

// As partes do diário que dá para desligar (somem do menu). Cada uma: [nome, frase, menu.tipo, cartão do topo ligado a ela]
export const PARTES = {
  usarLivros: ["Biblioteca", "Livros que quero ler, estou lendo e já li.", "livros", "mostrarLivros"],
  usarFilmes: ["Locadora", "Filmes e séries.", "filmes", "mostrarFilmes"],
  usarMusicas: ["Discoteca", "Músicas, álbuns, artistas e podcasts.", "musicas", "mostrarMusicas"],
  usarMetas: ["Metas", "Metas suas: leitura, hábitos, cursos, dinheiro, o que quiser.", "metas", "mostrarMeta"],
  usarWeb: ["Web", "Links para ver depois.", "web", null],
};

// Os cartões do topo do diário que podem ser ligados e desligados em Aparência.
export const MOSTRAR = {
  mostrarLivros: "O livro que estou lendo",
  mostrarFilmes: "A série que estou assistindo",
  mostrarMusicas: "As músicas do momento",
  mostrarMeta: 'As metas marcadas com "Mostrar no topo do diário"',
};
