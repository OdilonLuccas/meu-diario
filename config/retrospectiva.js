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

export function retrospectiva(posts, { livros, filmes, musicas, objetivos, ouvidas }) {
  const textos = posts.map((p) => ({
    url: p.url,
    data: p.date.toISOString().slice(0, 10),
    titulo: p.data.title,
    humor: Array.isArray(p.data.humor) ? p.data.humor : [],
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
  return anos.map((ano) => ({
    ano,
    ...resumo(ano, tudo),
    meses: MESES.map((nome, i) => ({ nome, ...resumo(`${ano}-${String(i + 1).padStart(2, "0")}`, tudo) }))
      .filter((m) => !m.vazio)
      .reverse(),
  }));
}
