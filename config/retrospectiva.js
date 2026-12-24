// Junta o que aconteceu em cada mês e em cada ano, para a página Retrospectiva.
const MESES = "Janeiro,Fevereiro,Março,Abril,Maio,Junho,Julho,Agosto,Setembro,Outubro,Novembro,Dezembro".split(",");

const tempo = (seg) => {
  const min = Math.max(1, Math.round(seg / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}`;
};
const conta = (lista) => {
  const n = new Map();
  for (const x of lista) n.set(x, (n.get(x) || 0) + 1);
  return [...n].map(([nome, vezes]) => ({ nome, vezes })).sort((a, b) => b.vezes - a.vezes);
};

// "quando" é o começo da data: "2026" ou "2026-12".
function resumo(quando, { textos, livros, filmes, itens, ouvidas }) {
  const no = (data) => (data || "").startsWith(quando),
    ouvi = new Map();
  for (const [mes, lista] of Object.entries(ouvidas.tempo).filter(([mes]) => no(mes)))
    for (const [id, { nome, seg }] of Object.entries(lista)) {
      const o = ouvi.get(id) || { id, nome, seg: 0 };
      ouvi.set(id, { ...o, nome, seg: o.seg + seg });
    }
  const comentarios = itens.flatMap((i) => i.sentimentos || []).filter((c) => no(c.data)),
    meus = textos.filter((t) => no(t.data)),
    maisOuvi = [...ouvi.values()].sort((a, b) => b.seg - a.seg);
  const r = {
    textos: meus,
    livros: livros.filter((l) => l.situacao === "lido" && no(l.terminado)),
    filmes: filmes.filter((f) => f.situacao === "já vi" && no(f.visto)),
    comentarios: comentarios.length,
    humores: conta([...meus.flatMap((t) => t.humor), ...comentarios.flatMap((c) => c.humor || [])]),
    ouvi: maisOuvi.slice(0, 5).map((o) => ({ ...o, tempo: tempo(o.seg) })),
    ouviTotal: maisOuvi.length ? tempo(maisOuvi.reduce((s, o) => s + o.seg, 0)) : "",
  };
  r.vazio = !(r.textos.length || r.livros.length || r.filmes.length || r.comentarios || r.ouvi.length);
  return r;
}

import { tempoNasRedes } from "./tempo-redes.js";
import { tomDoDia } from "./ano.js";

// Como me senti mês a mês: quantos dias foram bons, no meio ou difíceis (pelos sentimentos marcados no dia).
// Só os meses com algum dia marcado. pct: { bom, meio, dificil } em % dos dias marcados do mês.
function humorPorMes(ano, textos) {
  const porDia = new Map();
  for (const t of textos.filter((t) => t.data.startsWith(ano) && t.humor.length))
    porDia.set(t.data, [...(porDia.get(t.data) || []), ...t.humor]);
  return MESES.map((nome, i) => {
    const mes = `${ano}-${String(i + 1).padStart(2, "0")}`,
      n = { bom: 0, meio: 0, dificil: 0 };
    for (const [d, h] of porDia) if (d.startsWith(mes)) n[tomDoDia(h)]++;
    const total = n.bom + n.meio + n.dificil,
      pct = (x) => (total ? Math.round((x / total) * 100) : 0);
    return { nome, ...n, total, pct: { bom: pct(n.bom), meio: pct(n.meio), dificil: pct(n.dificil) } };
  }).filter((m) => m.total);
}

export function retrospectiva(posts, { livros, filmes, musicas, objetivos, ouvidas, redes, antes }) {
  const textos = posts.map((p) => ({
    url: p.url,
    data: p.date.toISOString().slice(0, 10),
    titulo: p.data.title,
    humor: Array.isArray(p.data.humor) ? p.data.humor : [],
    palavras: p.data.trancado === true ? 0 : (String(p.rawInput || "").match(/[\p{L}\p{N}]+/gu) || []).length,
  }));
  const tudo = { textos, livros, filmes, ouvidas, itens: [...livros, ...filmes, ...musicas, ...objetivos] };
  const datas = [
    ...textos.map((t) => t.data),
    ...livros.map((l) => l.situacao === "lido" && l.terminado),
    ...filmes.map((f) => f.situacao === "já vi" && f.visto),
    ...tudo.itens.flatMap((i) => (i.sentimentos || []).map((c) => c.data)),
    ...Object.keys(ouvidas.tempo),
  ];
  const anos = [...new Set(datas.filter(Boolean).map((d) => d.slice(0, 4)))].sort().reverse();
  return anos.map((ano) => {
    const r = { ano, ...resumo(ano, tudo) },
      meses = MESES.map((nome, i) => ({ nome, ...resumo(`${ano}-${String(i + 1).padStart(2, "0")}`, tudo) }));
    r.meses = meses.filter((m) => !m.vazio).reverse();
    r.destaques = destaques(ano, r, meses, objetivos);
    r.humorMeses = humorPorMes(ano, textos);
    r.redes = tempoNasRedes(
      redes,
      ano,
      antes,
      r.textos.map((t) => t.data),
    );
    return r;
  });
}

// Os números que resumem o ano: dias escritos, maior sequência, palavras, mês mais ativo, metas e preferidos
function destaques(ano, r, meses, objetivos) {
  const dias = [...new Set(r.textos.map((t) => t.data))].sort();
  let maior = 0,
    seguidos = 0,
    antes = null;
  for (const d of dias) {
    const t = Date.parse(d + "T12:00:00Z");
    seguidos = antes !== null && t - antes === 86_400_000 ? seguidos + 1 : 1;
    maior = Math.max(maior, seguidos);
    antes = t;
  }
  const ativo = meses.reduce((a, m) => (m.textos.length > (a?.textos.length || 0) ? m : a), null),
    metas = objetivos.filter((m) => m.situacao === "concluída" && (m.concluida || m.prazo || "").startsWith(ano)),
    gostei = (i) => i.nivel === "favorito" || +i.nota === 5;
  return {
    dias: dias.length,
    sequencia: maior,
    palavras: r.textos.reduce((s, t) => s + t.palavras, 0),
    mesAtivo: ativo ? { nome: ativo.nome, textos: ativo.textos.length } : null,
    metas: metas.map((m) => ({ id: m.id, titulo: m.titulo, icone: m.icone })),
    preferidos: { livros: r.livros.filter(gostei), filmes: r.filmes.filter(gostei) },
  };
}
