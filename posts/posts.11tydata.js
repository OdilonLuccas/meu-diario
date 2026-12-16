// O endereço usa o nome do arquivo, então não muda se o título for editado.
export default {
  layout: "post.njk",
  permalink: (data) => `/posts/${data.page.inputPath.split("/").pop().replace(/\.md$/, "")}/`,
};
