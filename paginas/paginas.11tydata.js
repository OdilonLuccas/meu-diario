// O endereço de cada página é o nome do arquivo: biblioteca.njk vira /biblioteca/, e index.njk é a página inicial.
export default {
  permalink: ({ page }) => {
    const nome = page.filePathStem.split("/").pop();
    return nome === "index" ? "/" : `/${nome}/`;
  },
};
