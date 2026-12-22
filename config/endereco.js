// O endereço do blog neste computador.
// "diario" só funciona depois de rodar: sudo ./endereco-facil.sh ligar. Antes disso, vale o endereço comprido,
// que não precisa de configuração: o final ".localhost" sempre aponta para o próprio computador.
import fs from "node:fs";

export const NOME = "meudiario.localhost";
export const NOME_FACIL = "diario";
export const PORTA = Number(process.env.BLOG_PORTA || 8090);
export const ENDERECO = `http://${NOME}:${PORTA}`;

const facil = () => PORTA === 8090 && fs.existsSync("/etc/systemd/system/sockets.target.wants/meudiario-porta.socket");
export const enderecoAtual = () => (facil() ? `http://${NOME_FACIL}` : ENDERECO);
