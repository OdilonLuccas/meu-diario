// Assina um instalador para a atualização pelo GitHub: node app/assinar.mjs <arquivo> <versão 0.20.0> <android|win32>
// Cria <arquivo>.assinatura. A chave particular fica em ~/.config/meu-diario/assinatura/chave.pem (só no computador
// de quem lança as versões); sem ela, nada é assinado e o aviso diz isso.
import { createHash, createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { CHAVE_PUBLICA, mensagemAssinada } from "../config/atualizar.js";

const [arquivo, versao, plataforma] = process.argv.slice(2);
if (
  !arquivo ||
  !/^\d+\.\d+\.\d+$/.test(versao || "") ||
  !(["android", "win32"].includes(plataforma) || /^android-programa-[0-9a-f]{16}$/.test(plataforma || ""))
) {
  console.error("Uso: node app/assinar.mjs <arquivo> <versão 0.20.0> <android|win32|android-programa-<base>>");
  process.exit(2);
}
const caminho = path.join(os.homedir(), ".config/meu-diario/assinatura/chave.pem");
if (!fs.existsSync(caminho)) {
  console.log("Sem a chave de assinatura: este instalador não vai poder ser baixado pelo próprio aplicativo.");
  process.exit(0);
}
const chave = createPrivateKey(fs.readFileSync(caminho));
const sha = createHash("sha256").update(fs.readFileSync(arquivo)).digest("hex");
const msg = Buffer.from(mensagemAssinada(versao, plataforma, sha));
const assinatura = sign(null, msg, chave);
if (!verify(null, msg, createPublicKey(CHAVE_PUBLICA), assinatura)) {
  console.error("A chave de assinatura não combina com a chave pública de config/atualizar.js.");
  process.exit(1);
}
fs.writeFileSync(arquivo + ".assinatura", assinatura.toString("base64") + "\n");
console.log(`Assinado: ${path.basename(arquivo)}.assinatura`);
