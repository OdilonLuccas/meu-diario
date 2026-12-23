// Tempo nas redes sociais: a pessoa anota os minutos do dia (_data/redes.json, { dias: { "AAAA-MM-DD": minutos } })
// e diz em Personalizar quanto usava antes. Daqui saem os números do Relatório e da Retrospectiva.
export const PAGINAS_POR_HORA = 40; // leitura tranquila
export const MINUTOS_POR_FILME = 110;

const horas = (min) => {
  const h = Math.floor(min / 60),
    m = Math.round(min % 60);
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
};
export { horas };

// "quando": "AAAA-MM" ou "AAAA". escritos: os dias (AAAA-MM-DD) em que a pessoa escreveu.
export function tempoNasRedes(redes, quando, antes, escritos = []) {
  const dias = Object.entries(redes?.dias || {})
    .filter(([d, m]) => d.startsWith(quando) && Number.isFinite(+m))
    .map(([d, m]) => [d, Math.min(1440, Math.max(0, +m))]);
  if (!dias.length) return null;
  const total = dias.reduce((s, [, m]) => s + m, 0),
    media = Math.round(total / dias.length),
    ganho = antes > 0 ? dias.reduce((s, [, m]) => s + Math.max(0, antes - m), 0) : 0;
  // Nos dias de menos redes, a pessoa escreveu mais? (só com pelo menos 2 dias de cada lado)
  const escreveu = new Set(escritos),
    menos = dias.filter(([, m]) => m <= media),
    mais = dias.filter(([, m]) => m > media),
    conta = (l) => l.filter(([d]) => escreveu.has(d)).length;
  return {
    dias: dias.length,
    media,
    mediaTexto: horas(media),
    ganho,
    ganhoTexto: horas(ganho),
    paginas: Math.round((ganho / 60) * PAGINAS_POR_HORA),
    filmes: Math.floor(ganho / MINUTOS_POR_FILME),
    comparacao:
      menos.length >= 2 && mais.length >= 2
        ? { menos: menos.length, escreveuMenos: conta(menos), mais: mais.length, escreveuMais: conta(mais) }
        : null,
  };
}
