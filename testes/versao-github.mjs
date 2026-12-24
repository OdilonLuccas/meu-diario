// Parte do npm run testar: a atualização pelo GitHub com um GitHub de mentira, fingindo ser o celular.
// node testes/versao-github.mjs <pasta da cópia> [chave particular]
// Sem a chave (fora do computador de quem lança), confere só que um arquivo sem a assinatura certa é recusado.
import assert from "node:assert/strict";
import { createHash, createPrivateKey, sign } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const [PASTA, CHAVE] = process.argv.slice(2);
Object.defineProperty(process, "platform", { value: "android" });
const { mensagemAssinada } = await import(path.join(PASTA, "config/atualizar.js"));
const apk = Buffer.from("um aplicativo de mentira ".repeat(2000));
const sha = createHash("sha256").update(apk).digest("hex");
const assinatura = CHAVE
  ? sign(null, Buffer.from(mensagemAssinada("99.0.0", "android", sha)), createPrivateKey(fs.readFileSync(CHAVE)))
  : Buffer.alloc(64, 7);
let entregar = apk;
globalThis.fetch = async (url) => {
  url = String(url);
  const r = (b, ok = true) => new Response(b, { status: ok ? 200 : 404 });
  if (url.endsWith("/releases/latest"))
    return r(
      JSON.stringify({
        tag_name: "v99.0",
        assets: [
          { name: "MeuDiario-99.0A.apk", size: apk.length, browser_download_url: "https://exemplo/apk" },
          { name: "MeuDiario-99.0A.apk.assinatura", size: 90, browser_download_url: "https://exemplo/ass" },
        ],
      }),
    );
  if (url === "https://exemplo/ass") return r(assinatura.toString("base64"));
  if (url === "https://exemplo/apk") return r(entregar);
  if (url.endsWith("/v99.0/novidades/novidades.json"))
    return r(
      JSON.stringify([{ versao: "99.0", titulo: "x", destaques: [{ titulo: "a", texto: "b", midia: "../x" }] }]),
    );
  return r("", false);
};
const gh = await import(path.join(PASTA, "painel/github-versoes.js"));
const achou = await gh.procurar();
assert.equal(achou?.rotulo, "99.0A");
assert.equal((await gh.novidadesDaProxima("99.0.0")).destaques[0].midia, "", "imagem com caminho estranho passou");
const guardado = path.join(PASTA, ".estado/versoes/99.0.0.apk");
// alterado: recusado
entregar = Buffer.from(apk);
entregar[10] ^= 1;
await assert.rejects(gh.baixar(), /assinatura não confere/);
assert.ok(!fs.existsSync(guardado));
if (CHAVE) {
  entregar = apk;
  await gh.baixar();
  assert.ok(fs.existsSync(guardado), "o arquivo certo não foi guardado");
}
