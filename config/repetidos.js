// Regra da plataforma: cada item é único na sua parte. Vale para todas as categorias com itens (Biblioteca,
// Locadora, Discoteca, Fliperama, Receitas, Web, Metas e Estudos) e para listas de nomes, como os hábitos do dia.
// Os textos do Diário ficam de fora: dois textos com o mesmo título são textos diferentes.
// Itens repetidos numa parte (o mesmo livro, filme, jogo... guardado duas vezes). Um lugar só decide se dois itens
// são o mesmo: o mesmo nome (sem acentos, maiúsculas e pontuação) e, quando os dois têm, o mesmo ano, tipo (filme ou
// série; música, álbum...) e autor ou artista. No Web, o mesmo link. Usado ao adicionar (painel/dados.js junta em vez
// de repetir) e para avisar e juntar os que já estão repetidos (a página de cada parte e /painel/<tipo>/juntar).
export const limpa = (t) =>
  String(t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const LINK = (t) =>
  String(t ?? "")
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, "")
    .replace(/[/#?]+$/, "")
    .toLowerCase();
const CONFERIR = ["ano", "formato", "autor", "artista"];
export const PARTES_COM_REPETIDOS = ["livros", "filmes", "musicas", "jogos", "receitas", "web", "metas", "estudos"];

// Uma lista de nomes sem repetidos (hábitos, etiquetas...): "Ler" e "ler " contam como o mesmo; fica o primeiro.
export function unicos(lista) {
  const vistos = new Set();
  return (Array.isArray(lista) ? lista : []).filter((x) => {
    const k = limpa(x);
    return k && !vistos.has(k) && vistos.add(k);
  });
}

export function mesmoItem(tipo, a, b) {
  if (!a || !b || a === b || (a.id && a.id === b.id)) return false;
  if (tipo === "web") return !!LINK(a.link) && LINK(a.link) === LINK(b.link);
  if (!limpa(a.titulo) || limpa(a.titulo) !== limpa(b.titulo)) return false;
  return CONFERIR.every((k) => !limpa(a[k]) || !limpa(b[k]) || limpa(a[k]) === limpa(b[k]));
}

// Os grupos de repetidos: [[item, item], ...]
export function repetidos(tipo, itens) {
  if (!PARTES_COM_REPETIDOS.includes(tipo) || !Array.isArray(itens)) return [];
  const usados = new Set(),
    grupos = [];
  for (const a of itens) {
    if (usados.has(a)) continue;
    const g = [a, ...itens.filter((b) => !usados.has(b) && mesmoItem(tipo, a, b))];
    if (g.length > 1) {
      g.forEach((x) => usados.add(x));
      grupos.push(g);
    }
  }
  return grupos;
}

// Qual situação está mais adiantada (fica a do item que andou mais: "já vi" ganha de "quero assistir")
const ORDEM = {
  livros: ["quero ler", "lendo", "lido"],
  filmes: ["quero assistir", "assistindo", "já vi"],
  musicas: ["ouvindo agora", "ouvi antes"],
  jogos: ["quero jogar", "jogando", "zerei"],
  receitas: ["quero fazer", "já fiz"],
  web: ["ver depois", "visto"],
  metas: ["ainda não comecei", "pausada", "em andamento", "concluída"],
};
const vazio = (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);

// Junta um grupo num item só: o mais adiantado é a base; o que faltar nele vem dos outros; os sentimentos e anotações
// de todos ficam (sem repetir), em ordem de data. Devolve { item, saem: [ids] }.
export function juntar(tipo, grupo) {
  const ordem = ORDEM[tipo] || [],
    pos = (i) => ordem.indexOf(i.situacao);
  const [base, ...outros] = [...grupo].sort((a, b) => pos(b) - pos(a));
  const item = { ...base };
  for (const o of outros) {
    for (const [k, v] of Object.entries(o)) if (k !== "id" && vazio(item[k]) && !vazio(v)) item[k] = v;
    // números que só crescem (o quanto da meta já foi feito): fica o maior
    for (const k of ["feito", "pagina"])
      if (Number.isFinite(+o[k]) && o[k] !== "" && +o[k] > +(item[k] || 0)) item[k] = o[k];
    // as listas de um e do outro ficam juntas, sem repetir (sentimentos, sessões de estudo, revisões, cartões, etapas...)
    for (const k of Object.keys(o))
      if (
        k !== "sentimentos" &&
        k !== "comentarios" &&
        Array.isArray(o[k]) &&
        Array.isArray(item[k]) &&
        item[k] !== o[k]
      ) {
        const vistos = new Set();
        item[k] = [...item[k], ...o[k]].filter((x) => {
          const c = JSON.stringify(x);
          return !vistos.has(c) && vistos.add(c);
        });
      }
    for (const k of ["sentimentos", "comentarios"])
      if (Array.isArray(o[k]) && o[k].length) {
        const todos = [...(item[k] || []), ...o[k]],
          vistos = new Set();
        item[k] = todos
          .filter((x) => {
            const c = JSON.stringify(x);
            return !vistos.has(c) && vistos.add(c);
          })
          .sort((a, b) => String(a?.data || "").localeCompare(String(b?.data || "")));
      }
  }
  return { item, saem: outros.map((o) => o.id) };
}
