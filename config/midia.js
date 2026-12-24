// Áudios gravados no diário: ficam na pasta das fotos (fotos/<código>.webm, .m4a, .ogg ou .mp3) e entram no texto
// como uma imagem, ![Áudio](/fotos/<código>.webm). Na página, viram um tocador; no PDF e no livro, uma linha.
export const AUDIO = /\.(webm|m4a|ogg|mp3)$/i;
export const TIPOS_AUDIO = { ".webm": "audio/webm", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".mp3": "audio/mpeg" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Ensina um markdown-it a mostrar os áudios (impresso: só uma linha dizendo que ali havia um áudio)
export function comAudio(md, { impresso = false } = {}) {
  const imagem = md.renderer.rules.image || ((t, i, o, _e, s) => s.renderToken(t, i, o));
  md.renderer.rules.image = (tokens, i, o, e, s) => {
    const src = tokens[i].attrGet("src") || "";
    if (!AUDIO.test(src)) return imagem(tokens, i, o, e, s);
    return impresso
      ? `<span class="audio-impresso">🎙 Áudio gravado</span>`
      : `<audio class="audio" controls preload="metadata" src="${esc(src)}"></audio>`;
  };
  return md;
}
// Um áudio gravado no navegador ("data:audio/webm;base64,..."): { dados, ext } ou null se não for áudio de verdade
export function lerAudio(url) {
  const m = /^data:audio\/(webm|ogg|mp4|mpeg)(?:;[^,]*)?;base64,(.+)$/s.exec(url || "");
  if (!m) return null;
  const dados = Buffer.from(m[2], "base64");
  const ext = { webm: ".webm", ogg: ".ogg", mp4: ".m4a", mpeg: ".mp3" }[m[1]];
  const ok =
    (ext === ".webm" && dados.readUInt32BE(0) === 0x1a45dfa3) ||
    (ext === ".ogg" && dados.subarray(0, 4).toString() === "OggS") ||
    (ext === ".m4a" && dados.subarray(4, 8).toString() === "ftyp") ||
    (ext === ".mp3" && (dados.subarray(0, 3).toString() === "ID3" || dados[0] === 0xff));
  return dados.length > 100 && ok ? { dados, ext } : null;
}
