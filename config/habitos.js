// Hábitos do dia: { dias: { "AAAA-MM-DD": ["Beber água", ...] } }. Sem nada do Node: o painel e o site usam.
const menos = (d, n) => new Date(Date.parse(d + "T12:00:00Z") - n * 864e5).toISOString().slice(0, 10);

// Para cada hábito: feito hoje? quantos dias seguidos (até hoje, ou até ontem se hoje ainda não foi)? e nos últimos 7 dias
export function habitosDoDia(lista, habitos, hoje) {
  const dias = habitos?.dias && typeof habitos.dias === "object" ? habitos.dias : {};
  const fez = (h, d) => Array.isArray(dias[d]) && dias[d].includes(h);
  return lista.map((nome) => {
    const feito = fez(nome, hoje);
    let seq = 0;
    for (let n = feito ? 0 : 1; n < 3660 && fez(nome, menos(hoje, n)); n++) seq++;
    const semana = Array.from({ length: 7 }, (_, n) => fez(nome, menos(hoje, 6 - n)));
    return { nome, feito, seq, semana };
  });
}
