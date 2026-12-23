// Junta as opções de config/humores.js com as que você escreveu, as mais usadas primeiro.
import { HUMORES } from "../config/humores.js";
import { doDiario } from "../config/personalizar.js";
import { lerDados } from "./comum.js";
import { listar } from "./dados.js";

const igual = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Arruma o que veio do formulário. "calma" e "CALMA" viram "Calma".
export function limparHumores(lista) {
  const feitos = new Map();
  for (const bruto of lista) {
    const t = [...bruto.replace(/[\s,]+/g, " ").trim()].slice(0, 24).join("").trim();
    if (!t || feitos.has(igual(t))) continue;
    feitos.set(igual(t), HUMORES.find((h) => igual(h) === igual(t)) || t[0].toUpperCase() + t.slice(1));
  }
  return [...feitos.values()].slice(0, 12);
}

// Com uma lista própria (Personalizar o diário), só ela aparece; o que já foi marcado nos textos continua neles.
export async function opcoesDeHumor() {
  const d = doDiario(await lerDados("site").catch(() => ({}))),
    propria = d.sentimentos.length > 0,
    base = propria ? d.sentimentos : HUMORES;
  const vezes = new Map(base.map((h) => [h, 0]));
  for (const tipo of ["diario", "livros", "filmes", "musicas", "metas"])
    for (const i of await listar(tipo))
      for (const h of [...(i.humor || []), ...(i.sentimentos || []).flatMap((c) => c.humor || [])])
        if (!propria || vezes.has(h)) vezes.set(h, (vezes.get(h) || 0) + 1);
  const lista = [...vezes];
  if (d.ordemSentimentos === "uso") lista.sort((a, b) => b[1] - a[1]);
  return lista.map(([h]) => h);
}
