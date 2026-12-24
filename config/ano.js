// "Meu ano": um quadradinho por dia, colorido por quanto escrevi ou por como me senti.
const MESES = "Janeiro,Fevereiro,Março,Abril,Maio,Junho,Julho,Agosto,Setembro,Outubro,Novembro,Dezembro".split(",");
// Sentimentos que contam como dia bom ou difícil; os outros (e os escritos na hora) ficam no meio.
const BONS = new Set(
  "Calma,Alegria,Força,Foco,Esperança,Gratidão,Orgulho,Amor,Animação,Alívio,Inspiração,Confiança,Coragem,Curiosidade,Paz,Diversão,Carinho,Superação".split(
    ",",
  ),
);
const DIFICEIS = new Set(
  "Tristeza,Cansaço,Ansiedade,Estresse,Raiva,Medo,Solidão,Tédio,Frustração,Confusão,Preguiça".split(","),
);
export function tomDoDia(humores) {
  let saldo = 0,
    algum = false;
  for (const h of humores) {
    if (BONS.has(h)) (saldo++, (algum = true));
    else if (DIFICEIS.has(h)) (saldo--, (algum = true));
  }
  return !humores.length ? "" : !algum ? "meio" : saldo > 0 ? "bom" : saldo < 0 ? "dificil" : "meio";
}

// textos: [{ data: "AAAA-MM-DD", palavras, humor: [], url, titulo }]
export function mapaDoAno(textos, hoje) {
  const porDia = new Map();
  for (const t of textos) {
    const d = porDia.get(t.data) || { n: 0, palavras: 0, humor: [], url: t.url, titulo: t.titulo };
    d.n++;
    d.palavras += t.palavras;
    d.humor.push(...t.humor);
    porDia.set(t.data, d);
  }
  const anos = [...new Set([hoje.slice(0, 4), ...textos.map((t) => t.data.slice(0, 4))])].sort().reverse();
  return anos.map((ano) => {
    let escritos = 0,
      seq = 0,
      maior = 0,
      palavras = 0;
    const meses = MESES.map((nome, m) => {
      const total = new Date(Date.UTC(+ano, m + 1, 0)).getUTCDate();
      const dias = Array.from({ length: total }, (_, i) => {
        const data = `${ano}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`,
          d = porDia.get(data);
        if (data <= hoje) {
          seq = d ? seq + 1 : 0;
          maior = Math.max(maior, seq);
        }
        if (!d) return { data, dia: i + 1, futuro: data > hoje };
        escritos++;
        palavras += d.palavras;
        const nivel = d.palavras >= 600 ? 4 : d.palavras >= 300 ? 3 : d.palavras >= 100 ? 2 : 1;
        const humor = [...new Set(d.humor)];
        return { data, dia: i + 1, n: d.n, palavras: d.palavras, nivel, humor, tom: tomDoDia(humor), url: d.url };
      });
      return { nome, dias, escritos: dias.filter((d) => d.n).length };
    });
    return { ano, meses, escritos, maior, palavras };
  });
}
