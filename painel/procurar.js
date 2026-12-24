// A busca geral: textos, livros, filmes, músicas, metas, comentários e episódios.
import { listar } from "./dados.js";
import { TIPOS } from "./tipos.js";

// Uma letra de cada vez, para o trecho encontrado ficar na mesma posição do texto original.
const simples = (t) =>
  Array.from(String(t ?? ""), (c) =>
    c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().slice(0, c.length).padEnd(c.length),
  ).join("");

// Devolve o trecho em volta da primeira palavra achada, em pedaços: [texto, é o que foi procurado?]
function trecho(texto, palavras) {
  const liso = simples(texto),
    achou = palavras.map((p) => liso.indexOf(p)).filter((i) => i >= 0);
  if (!achou.length) return null;
  const de = Math.max(0, Math.min(...achou) - 60),
    ate = Math.min(texto.length, de + 200),
    pedacos = [];
  let i = de;
  while (i < ate) {
    const p = palavras.filter((x) => liso.startsWith(x, i)).sort((a, b) => b.length - a.length)[0];
    if (p) pedacos.push([texto.slice(i, i + p.length), true]);
    else if (pedacos.length && !pedacos.at(-1)[1]) pedacos.at(-1)[0] += texto[i];
    else pedacos.push([texto[i], false]);
    i += p ? p.length : 1;
  }
  if (de) pedacos.unshift(["…", false]);
  if (ate < texto.length) pedacos.push(["…", false]);
  return pedacos;
}

export async function procurar(q) {
  const palavras = [...new Set(simples(q).split(/\s+/).filter(Boolean))];
  if (!palavras.length) return [];
  const achados = [];
  for (const tipo of Object.keys(TIPOS))
    for (const i of await listar(tipo)) {
      const partes = [
        i.autor || i.artista,
        i.ano,
        i.trancado ? "" : i.texto,
        i.opiniao,
        i.link,
        i.porque,
        i.detalhes,
        ...(i.sentimentos || []).map((c) => c.texto),
        i.resumo,
        i.genero,
        Array.isArray(i.humor) && i.humor.join(", "),
        ...(i.faixas || []).map((f) => f.nome),
      ].filter(Boolean);
      const titulo = i.titulo || (i.trancado ? "🔒 Texto trancado" : i.texto?.slice(0, 60)) || "",
        tudo = simples([titulo, ...partes].join("\n"));
      if (!palavras.every((p) => tudo.includes(p))) continue;
      const noTitulo = palavras.every((p) => simples(titulo).includes(p));
      achados.push({
        tipo,
        titulo,
        capa: i.capa,
        data: i.data,
        noTitulo,
        trecho: (i.titulo || i.texto?.length > 60 ? partes : []).map((p) => trecho(String(p), palavras)).find(Boolean),
        url: tipo === "diario" ? `/blog/posts/${i.id.replace(/\.md$/, "")}/` : `${TIPOS[tipo].ver}#c${i.id}`,
      });
    }
  return achados.sort((a, b) => b.noTitulo - a.noTitulo);
}
