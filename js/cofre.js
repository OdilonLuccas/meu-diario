// Textos trancados: cifra e decifra no próprio navegador (a senha extra nunca sai daqui).
// Formato guardado no texto: {"v":1,"sal":"…","iv":"…","dados":"…"} (base64), com { md, html } dentro.
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function chave(senha, sal) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: sal, iterations: 310000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function trancar(conteudo, senha) {
  const sal = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const dados = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      await chave(senha, sal),
      new TextEncoder().encode(JSON.stringify(conteudo)),
    ),
  );
  // em pedaços, para não estourar a pilha com textos grandes
  let s = "";
  for (let i = 0; i < dados.length; i += 0x8000) s += String.fromCharCode(...dados.subarray(i, i + 0x8000));
  return JSON.stringify({ v: 1, sal: b64(sal), iv: b64(iv), dados: btoa(s) });
}
// Devolve { md, html } ou null se a senha estiver errada
export async function destrancar(cifra, senha) {
  try {
    const c = typeof cifra === "string" ? JSON.parse(cifra) : cifra;
    const claro = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: deB64(c.iv) },
      await chave(senha, deB64(c.sal)),
      deB64(c.dados),
    );
    return JSON.parse(new TextDecoder().decode(claro));
  } catch {
    return null;
  }
}
// Só o que a folha do diário usa: parágrafos, negrito, itálico, títulos, listas, citações e fotos do próprio diário
const PERMITIDAS = new Set("P BR STRONG B EM I H2 H3 UL OL LI BLOCKQUOTE IMG FIGURE FIGCAPTION".split(" "));
export function limpo(html) {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html"),
    raiz = doc.body.firstChild;
  for (const el of [...raiz.querySelectorAll("*")]) {
    if (!PERMITIDAS.has(el.tagName)) {
      el.replaceWith(...el.childNodes);
      continue;
    }
    for (const a of [...el.attributes])
      if (!(
        el.tagName === "IMG" &&
        (a.name === "alt" || (a.name === "src" && /^\/(blog\/)?fotos\/[\w-]+\.jpg$/.test(a.value)))
      ))
        el.removeAttribute(a.name);
  }
  return raiz.innerHTML;
}
