// Transforma o texto guardado (Markdown) no que aparece na folha de escrever.
import MarkdownIt from "markdown-it";

import { comAudio } from "../config/midia.js";
const md = comAudio(new MarkdownIt({ html: true, breaks: true }));
export const paraFolha = (texto) => md.render(texto || "").replaceAll('src="/fotos/', 'src="/blog/fotos/');
