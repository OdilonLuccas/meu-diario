// Diminui uma imagem do computador antes de enviar. A cópia sai sem a localização gravada pelo celular.
export async function diminui(arquivo, lado) {
  const m = await createImageBitmap(arquivo),
    k = Math.min(1, lado / Math.max(m.width, m.height)),
    c = document.createElement("canvas");
  c.width = m.width * k;
  c.height = m.height * k;
  const x = c.getContext("2d");
  x.fillStyle = "#fff"; // fundo das imagens transparentes
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(m, 0, 0, c.width, c.height);
  return c;
}
