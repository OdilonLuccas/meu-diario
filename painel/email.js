// O envio dos e-mails de "esqueci a senha". Usa uma conta de e-mail sua, com uma senha de app
// (no Gmail: myaccount.google.com/apppasswords). Fica só neste computador, em .estado/email.json.
import fs from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { CODIGO, erro, gravar } from "./comum.js";

const ARQUIVO = path.join(CODIGO, ".estado/email.json");
const ler = async () => JSON.parse(await fs.readFile(ARQUIVO, "utf8").catch(() => "null"));

export async function envio() {
  const c = await ler();
  return c ? { ligado: true, usuario: c.usuario, servidor: c.servidor } : { ligado: false };
}
export async function guardarEnvio(form) {
  const usuario = (form.get("usuario") || "").trim(),
    senha = (form.get("senha") || "").replace(/\s+/g, ""), // o Gmail mostra a senha de app em grupos de 4
    servidor = (form.get("servidor") || "smtp.gmail.com").trim();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(usuario)) throw erro(400, "Escreva o e-mail que vai enviar.");
  if (!/^[\w.-]+$/.test(servidor)) throw erro(400, "Servidor inválido.");
  const antigo = await ler();
  const porta = [465, 587, 25, 2525].includes(Number(form.get("porta"))) ? Number(form.get("porta")) : 465;
  const c = { usuario, servidor, porta, senha: senha || (antigo?.usuario === usuario ? antigo.senha : "") };
  if (!c.senha) throw erro(400, "Escreva a senha de app.");
  await transporte(c)
    .verify()
    .catch((e) => {
      throw erro(400, `O e-mail não aceitou a entrada (${String(e.response || e.message).slice(0, 120)}).`);
    });
  await fs.mkdir(path.dirname(ARQUIVO), { recursive: true, mode: 0o700 });
  await gravar(ARQUIVO, JSON.stringify(c), 0o600);
}
export const apagarEnvio = () => fs.rm(ARQUIVO, { force: true });

const transporte = (c) =>
  nodemailer.createTransport({
    host: c.servidor,
    port: c.porta,
    secure: c.porta === 465,
    auth: { user: c.usuario, pass: c.senha },
    connectionTimeout: 20_000,
  });

export async function enviar(para, assunto, texto, anexos = []) {
  const c = await ler();
  if (!c) throw erro(400, "Este computador ainda não envia e-mails.");
  await transporte(c)
    .sendMail({ from: `Meu Diário <${c.usuario}>`, to: para, subject: assunto, text: texto, attachments: anexos })
    .catch((e) => {
      console.error(e.message);
      throw erro(502, "O e-mail não foi enviado. Confira a internet e tente de novo.");
    });
}

// o.....@gmail.com: mostra que é o e-mail certo sem mostrar o endereço inteiro
export const disfarca = (e) => e.replace(/^(.)[^@]*(@.*)$/, (_, a, b) => a + "•••••" + b);
