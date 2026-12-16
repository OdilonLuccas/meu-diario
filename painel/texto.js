// Transforma o texto guardado (Markdown) no que aparece na folha de escrever.
import MarkdownIt from "markdown-it";

const md = new MarkdownIt({ html: true, breaks: true });
export const paraFolha = (texto) => md.render(texto || "").replaceAll('src="/fotos/', 'src="/blog/fotos/');
