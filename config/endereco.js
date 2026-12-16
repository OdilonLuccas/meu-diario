// O endereço do blog neste computador. Para trocar, mude só o NOME e ligue o blog de novo.
// Use letras minúsculas, sem espaço nem acento, e mantenha o final ".localhost":
// esse final sempre aponta para o próprio computador, sem configurar mais nada.
export const NOME = "meudiario.localhost";
export const PORTA = Number(process.env.BLOG_PORTA || 8090);
export const ENDERECO = `http://${NOME}:${PORTA}`;
