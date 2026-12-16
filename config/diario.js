// Onde fica cada texto: "pagina" (Páginas do diário), "rascunho" ou "dia" (frase do Dia a dia).
// A escolha é feita na tela de escrever. Textos antigos, sem essa escolha, são separados pelo
// tamanho: com título, com foto ou com mais letras que este número, viram página.
const LETRAS = 280;
export const ondeFica = (dados, texto) =>
  dados.onde || (dados.title || /!\[[^\]]*\]\(/.test(texto) || texto.trim().length > LETRAS ? "pagina" : "dia");
// O que nunca vai para a internet. "rascunho: true" é como os textos antigos marcavam isso.
export const soAqui = (dados) => !!(dados.privado || dados.rascunho) || dados.onde === "rascunho";
