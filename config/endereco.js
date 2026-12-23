// O endereço do blog neste computador.
// "diario" só funciona depois de rodar: sudo ./endereco-facil.sh ligar. Antes disso, vale o endereço comprido,
// que não precisa de configuração: o final ".localhost" sempre aponta para o próprio computador.
import fs from "node:fs";

// No aplicativo do celular, o diário abre pelo número do próprio aparelho (o Android não conhece o ".localhost").
export const NOME = process.platform === "android" ? "127.0.0.1" : "meudiario.localhost";
export const NOME_FACIL = "diario";
export const PORTA = Number(process.env.BLOG_PORTA || 8090);
export const ENDERECO = `http://${NOME}:${PORTA}`;

const facil = () => PORTA === 8090 && fs.existsSync("/etc/systemd/system/sockets.target.wants/meudiario-porta.socket");
export const enderecoAtual = () => (facil() ? `http://${NOME_FACIL}` : ENDERECO);
