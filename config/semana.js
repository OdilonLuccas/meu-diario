// O resumo da semana (de segunda a domingo): dias escritos, como me senti, estudos, livros e filmes terminados.
// Vai para o aviso de domingo (painel/lembrete.js e Lembrete.java) e para a página Ajustes › Resumo da semana.
import { tomDoDia } from "./ano.js";
import { horas, SEMANA, somaDias } from "./estudos.js";

// O domingo que fecha a semana de "hoje" (o próprio dia, se for domingo)
export const domingoDaSemana = (hoje) => somaDias(hoje, (7 - new Date(hoje + "T12:00:00Z").getUTCDay()) % 7);
const palavras = (t) => (String(t || "").match(/[\p{L}\p{N}]+/gu) || []).length;

export function resumoDaSemana({ textos = [], estudos = [], livros = [], filmes = [] }, domingo) {
  const inicio = somaDias(domingo, -6),
    dentro = (d) => typeof d === "string" && d >= inicio && d <= domingo;
  const daSemana = textos.filter((t) => dentro(t.data));
  const dias = Array.from({ length: 7 }, (_, i) => {
    const data = somaDias(inicio, i),
      t = daSemana.filter((x) => x.data === data),
      humor = t.flatMap((x) => x.humor || []);
    return { data, sem: SEMANA[(i + 1) % 7], dia: +data.slice(8), escreveu: t.length > 0, tom: tomDoDia(humor) };
  });
  const contagem = new Map();
  for (const h of daSemana.flatMap((t) => t.humor || [])) contagem.set(h, (contagem.get(h) || 0) + 1);
  const tons = { bom: 0, meio: 0, dificil: 0 };
  for (const d of dias) if (d.tom) tons[d.tom]++;
  const materias = estudos.filter((e) => e.formato !== "prova");
  const sessoes = materias.flatMap((m) => (m.sessoes || []).filter((s) => dentro(s.data)));
  const min = sessoes.reduce((s, x) => s + (+x.min || 0), 0),
    questoes = sessoes.reduce((s, x) => s + (+x.questoes || 0), 0),
    acertos = sessoes.reduce((s, x) => s + (+x.acertos || 0), 0);
  return {
    inicio,
    domingo,
    dias,
    escritos: dias.filter((d) => d.escreveu).length,
    palavras: daSemana.reduce((s, t) => s + palavras(t.texto), 0),
    sentimentos: [...contagem]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([nome, vezes]) => ({ nome, vezes })),
    tons,
    min,
    estudo: horas(min),
    questoes,
    pctAcertos: questoes ? Math.round((acertos / questoes) * 100) : null,
    revisoes: materias.flatMap((m) => m.revisoes || []).filter((r) => dentro(r.feita)).length,
    cartoes: materias.flatMap((m) => m.cartoes || []).filter((c) => dentro(c.revisado)).length,
    livros: livros.filter((l) => dentro(l.terminado)).map((l) => l.titulo),
    filmes: filmes.filter((f) => dentro(f.visto)).map((f) => f.titulo),
  };
}

// O aviso: { data (o domingo), titulo, texto }
export function avisoDaSemana(r) {
  const partes = [`${r.escritos} de 7 dias escritos`];
  if (r.min) partes.push(`${r.estudo} de estudo`);
  if (r.tons.bom || r.tons.dificil)
    partes.push(
      r.tons.bom > r.tons.dificil
        ? "mais dias bons"
        : r.tons.bom < r.tons.dificil
          ? "uma semana puxada"
          : "dias bons e difíceis",
    );
  const terminados = [...r.livros, ...r.filmes];
  if (terminados.length)
    partes.push(`terminou ${terminados.length === 1 ? terminados[0] : terminados.length + " livros e filmes"}`);
  return { data: r.domingo, titulo: "Sua semana no diário", texto: partes.join(" · ").slice(0, 200) };
}
