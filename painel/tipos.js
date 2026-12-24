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
      { id: "paginas", rotulo: "Quantas páginas tem (opcional)", tipo: "number" },
      { id: "pagina", rotulo: "Página em que parei", tipo: "number", zero: true, so: "lendo" },
      { id: "opiniao", rotulo: "O que achei, ou por que quero ler", tipo: "texto" },
      { id: "frases", rotulo: "Frases que marquei (uma por linha)", tipo: "texto" },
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
      { id: "onde", rotulo: "Onde assistir (ex.: Netflix, Prime Video, cinema)", curto: 40 },
      { id: "com", rotulo: "Quero ver com (opcional: o nome de alguém)", curto: 40 },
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
      { id: "trecho", rotulo: "Um trecho da letra que me marcou (opcional)", tipo: "texto", formatos: "música,CD" },
      { id: "playlists", rotulo: "Minhas playlists (opcional; separe por vírgula, ex.: Treino, Estudar)", curto: 120 },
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
      {
        id: "lembrar",
        rotulo: "Me lembrar desta meta (no horário do Lembrete, em Ajustes)",
        opcoes: ["não", "todo dia", "toda segunda-feira"],
      },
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
      {
        id: "etiquetas",
        rotulo: "Etiquetas (opcional; separe por vírgula, ex.: trabalho, receitas, estudar)",
        curto: 120,
      },
      { id: "opiniao", rotulo: "Por que guardei, ou o que achei", tipo: "texto" },
    ],
  },
  jogos: {
    nome: "Jogos",
    pagina: "o fliperama",
    novo: "Adicionar jogo",
    muda: "Editar jogo",
    ver: "/blog/fliperama/",
    campos: [
      { id: "titulo", rotulo: "Nome do jogo", obrigatorio: true },
      { id: "plataforma", rotulo: "Onde jogo (ex.: Super Nintendo, PlayStation, PC, celular)", curto: 40 },
      { id: "ano", rotulo: "Ano" },
      { id: "situacao", rotulo: "Em que prateleira fica", opcoes: ["quero jogar", "jogando", "zerei"] },
      { id: "nota", rotulo: "Minha nota", opcoes: NOTAS, so: "zerei" },
      { id: "zerado", rotulo: "Zerei em", tipo: "date", so: "zerei" },
      { id: "opiniao", rotulo: "O que achei, ou por que quero jogar", tipo: "texto" },
      { id: "resumo", rotulo: "Do que se trata (a busca preenche)", tipo: "texto" },
    ],
  },
  receitas: {
    nome: "Receitas",
    pagina: "as receitas",
    novo: "Adicionar receita",
    muda: "Editar receita",
    ver: "/blog/receitas/",
    campos: [
      { id: "titulo", rotulo: "Nome da receita", obrigatorio: true },
      { id: "situacao", rotulo: "Em que lista fica", opcoes: ["quero fazer", "já fiz"] },
      { id: "tempo", rotulo: "Tempo de preparo (ex.: 40 min)", curto: 30 },
      { id: "porcoes", rotulo: "Rende (ex.: 4 porções)", curto: 30 },
      { id: "ingredientes", rotulo: "Ingredientes (um por linha)", tipo: "texto" },
      { id: "preparo", rotulo: "Modo de preparo (um passo por linha)", tipo: "texto" },
      { id: "nota", rotulo: "Minha nota", opcoes: NOTAS, so: "já fiz" },
      { id: "feita", rotulo: "Fiz pela primeira vez em", tipo: "date", so: "já fiz" },
      { id: "opiniao", rotulo: "O que achei, dicas e o que mudaria", tipo: "texto" },
      { id: "link", rotulo: "De onde veio (link, opcional)", tipo: "url" },
    ],
  },
  estudos: {
    nome: "Estudos",
    pagina: "os estudos",
    novo: "Adicionar matéria ou prova",
    muda: "Editar",
    ver: "/blog/estudos/",
    campos: [
      { id: "formato", rotulo: "O que é", opcoes: ["matéria", "prova"] },
      { id: "titulo", rotulo: "Nome (da matéria ou da prova)", obrigatorio: true },
      { id: "assuntos", rotulo: "Assuntos (um por linha)", tipo: "texto", formatos: "matéria" },
      { id: "metaHoras", rotulo: "Meta de horas por semana (opcional)", tipo: "number", formatos: "matéria" },
      { id: "data", rotulo: "Data da prova", tipo: "date", formatos: "prova" },
      { id: "banca", rotulo: "Banca e cargo (opcional)", curto: 80, formatos: "prova" },
      { id: "link", rotulo: "Edital (link, opcional)", tipo: "url", formatos: "prova" },
      { id: "detalhes", rotulo: "Anotações (opcional)", tipo: "texto" },
    ],
  },
};
export const TEM_CAPA = ["livros", "filmes", "musicas", "jogos", "receitas"];
// O que dá para mudar direto na página, sem abrir a edição.
export const NA_PAGINA = {
  musicas: ["sentir", "esquecer", "atualizar", "nivel", "ouvido", "situacao"],
  livros: ["sentir", "esquecer", "nivel", "nota", "situacao", "pagina"],
  filmes: ["sentir", "esquecer", "nivel", "nota", "situacao", "andar"],
  metas: ["sentir", "esquecer", "situacao", "somar", "etapa"],
  web: ["nivel", "situacao"],
  jogos: ["sentir", "esquecer", "nivel", "nota", "situacao"],
  receitas: ["sentir", "esquecer", "nivel", "nota", "situacao"],
  estudos: ["estudar", "revisar"],
};

// As partes do diário que dá para desligar (somem do menu). Cada uma: [nome, frase, menu.tipo, cartão do topo ligado a ela]
export const PARTES = {
  usarLivros: ["Biblioteca", "Livros que quero ler, estou lendo e já li.", "livros", "mostrarLivros"],
  usarFilmes: ["Locadora", "Filmes e séries.", "filmes", "mostrarFilmes"],
  usarMusicas: ["Discoteca", "Músicas, álbuns, artistas e podcasts.", "musicas", "mostrarMusicas"],
  usarMetas: ["Metas", "Metas suas: leitura, hábitos, cursos, dinheiro, o que quiser.", "metas", "mostrarMeta"],
  usarWeb: ["Web", "Links para ver depois.", "web", null],
  usarJogos: ["Fliperama", "Jogos que quero jogar, estou jogando e já zerei.", "jogos", "mostrarJogos"],
  usarReceitas: ["Receitas", "Receitas para fazer e as que já fiz.", "receitas", null],
  usarEstudos: [
    "Estudos",
    "Matérias, horas de estudo, questões, revisões e a contagem até a prova.",
    "estudos",
    "mostrarProva",
  ],
};

// Os cartões do topo do diário que podem ser ligados e desligados em Aparência.
export const MOSTRAR = {
  mostrarLivros: "O livro que estou lendo",
  mostrarFilmes: "A série que estou assistindo",
  mostrarMusicas: "As músicas do momento",
  mostrarMeta: 'As metas marcadas com "Mostrar no topo do diário"',
  mostrarJogos: "O jogo que estou jogando",
  mostrarProva: "Quantos dias faltam para a próxima prova",
};
