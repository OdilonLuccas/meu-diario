// As metas: o jeito de acompanhar cada uma e quanto já andou.
// Usado pelo blog (página Metas e topo do diário) e pelo relatório do mês.
//   "só anotações"     só a situação e as anotações
//   "contador"         a pessoa soma na própria página (km, horas, reais...) até chegar ao alvo
//   "lista de etapas"  uma lista para ir marcando, uma etapa por linha
//   "conta sozinho"    conta o que já está no diário: livros lidos, filmes vistos, textos, dias escritos

export const FORMATOS = ["só anotações", "contador", "lista de etapas", "conta sozinho"];
// o que o "conta sozinho" sabe contar: [singular, plural]
export const CONTAS = {
  "livros lidos": ["livro lido", "livros lidos"],
  "filmes e séries vistos": ["filme ou série visto", "filmes e séries vistos"],
  "textos escritos": ["texto escrito", "textos escritos"],
  "dias escritos": ["dia escrito", "dias escritos"],
};

export const listaDeEtapas = (texto) =>
  String(texto || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 60);

const DIA = 86_400_000;
const dentro = (data, de, ate) => typeof data === "string" && data.slice(0, 10) >= de && data.slice(0, 10) <= ate;
const numero = (v) => Math.max(0, parseInt(v, 10) || 0);

// De quando a quando a meta vale. "conta sozinho" sem "desde" começa em 1º de janeiro do ano do prazo (ou do ano atual).
export function periodo(m, hoje) {
  const ano = (m.prazo || hoje).slice(0, 4);
  return { de: m.desde || (m.formato === "conta sozinho" ? `${ano}-01-01` : ""), ate: m.prazo || "" };
}

// d: { livros, filmes, textos: [{ data: "AAAA-MM-DD", onde }] }; hoje: "AAAA-MM-DD"
// Devolve null para "só anotações"; senão { feito, alvo, unidade, pronto, porcento, ritmo, etapas, itens }.
export function progresso(m, d = {}, hoje = new Date().toLocaleDateString("sv-SE")) {
  const formato = FORMATOS.includes(m?.formato) ? m.formato : "só anotações";
  if (formato === "lista de etapas") {
    const etapas = listaDeEtapas(m.etapas),
      feitas = new Set((m.feitas || []).filter((e) => etapas.includes(e)));
    if (!etapas.length) return null;
    return fim(
      m,
      { feito: feitas.size, alvo: etapas.length, unidade: etapas.length === 1 ? "etapa" : "etapas" },
      hoje,
      {
        etapas: etapas.map((texto) => ({ texto, feita: feitas.has(texto) })),
      },
    );
  }
  const alvo = numero(m.alvo);
  if (!alvo || formato === "só anotações") return null;
  if (formato === "contador") return fim(m, { feito: numero(m.feito), alvo, unidade: m.unidade || "" }, hoje);

  const conta = Object.hasOwn(CONTAS, m.conta) ? m.conta : "livros lidos";
  const { de, ate } = periodo(m, hoje),
    limite = ate && ate < hoje ? ate : hoje;
  let itens = [];
  if (conta === "livros lidos")
    itens = (d.livros || [])
      .filter((l) => l.situacao === "lido" && dentro(l.terminado, de, limite))
      .sort((a, b) => a.terminado.localeCompare(b.terminado));
  else if (conta === "filmes e séries vistos")
    itens = (d.filmes || []).filter((f) => f.situacao === "já vi" && dentro(f.visto, de, limite));
  else {
    const textos = (d.textos || []).filter((t) => t.onde !== "rascunho" && dentro(t.data, de, limite));
    itens = conta === "textos escritos" ? textos : [...new Set(textos.map((t) => t.data.slice(0, 10)))];
  }
  const feito = itens.length;
  return fim(m, { feito, alvo, unidade: CONTAS[conta][feito === 1 ? 0 : 1] }, hoje, {
    conta,
    de,
    itens: conta === "livros lidos" ? itens : [],
  });
}

// Como a meta andou: até 12 pontos (fim de cada mês, ou de cada semana se for curta), do começo até hoje.
export function linhaDoTempo(m, d = {}, hoje = new Date().toLocaleDateString("sv-SE")) {
  const agora = progresso(m, d, hoje);
  if (!agora) return null;
  const etapas = m.formato === "lista de etapas",
    contador = m.formato === "contador";
  const datas = [
    ...(contador ? (m.historico || []).map((h) => h.data) : []),
    ...(etapas ? Object.values(m.feitasEm || {}) : []),
  ]
    .filter((x) => typeof x === "string")
    .sort();
  const comeco = periodo(m, hoje).de || datas[0] || "";
  if (!comeco || comeco >= hoje) return null;
  const dias = (Date.parse(hoje) - Date.parse(comeco)) / DIA,
    porMes = dias > 75;
  const pontos = [];
  for (let t = Date.parse(comeco); ;) {
    const dt = new Date(t);
    t = porMes ? Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0) : t + 7 * DIA; // fim do mês, ou mais 7 dias
    let data = new Date(t).toISOString().slice(0, 10);
    if (data >= hoje) data = hoje;
    pontos.push(data);
    if (data === hoje) break;
    if (porMes) t += DIA;
  }
  const feitoEm = (data) => {
    if (data === hoje) return agora.feito;
    if (contador) return (m.historico || []).filter((x) => x.data <= data).at(-1)?.feito || 0;
    if (etapas) return Object.values(m.feitasEm || {}).filter((x) => x <= data).length;
    return progresso(m, d, data).feito;
  };
  const lista = pontos.slice(-12).map((data) => ({ data, feito: Math.min(feitoEm(data), agora.alvo) }));
  return lista.length >= 2 ? { pontos: lista, alvo: agora.alvo, porMes } : null;
}

// Completa com a porcentagem e o ritmo: com começo e prazo, quanto já devia estar feito hoje.
function fim(m, p, hoje, extra = {}) {
  const pronto = p.feito >= p.alvo,
    porcento = Math.min(100, Math.round((p.feito / p.alvo) * 100));
  let ritmo = null;
  const { de, ate } = periodo(m, hoje);
  if (!pronto && de && ate && ate > de && hoje >= de) {
    const total = (Date.parse(ate) - Date.parse(de)) / DIA + 1,
      passou = Math.min(total, (Date.parse(hoje) - Date.parse(de)) / DIA + 1),
      esperado = Math.floor((p.alvo * passou) / total);
    ritmo = {
      esperado,
      emDia: p.feito >= esperado,
      falta: Math.max(0, esperado - p.feito),
      dias: Math.round(total - passou),
    };
  }
  return { ...p, pronto, porcento, ritmo, ...extra };
}

// Sugestões para quem ainda não tem metas (cada uma abre o formulário já preenchido).
export function sugestoes(hoje = new Date()) {
  const ano = hoje.getFullYear() + (hoje.getMonth() === 11 ? 1 : 0); // em dezembro, já pensa no ano que vem
  const prazo = `${ano}-12-31`;
  return [
    {
      icone: "📚",
      titulo: `Ler 12 livros em ${ano}`,
      formato: "conta sozinho",
      conta: "livros lidos",
      alvo: "12",
      prazo,
    },
    {
      icone: "✍️",
      titulo: "Escrever no diário 100 dias",
      formato: "conta sozinho",
      conta: "dias escritos",
      alvo: "100",
      prazo,
    },
    {
      icone: "🎬",
      titulo: `Ver 24 filmes em ${ano}`,
      formato: "conta sozinho",
      conta: "filmes e séries vistos",
      alvo: "24",
      prazo,
    },
    { icone: "🏃", titulo: "Caminhar 100 km", formato: "contador", alvo: "100", unidade: "km" },
    { icone: "💰", titulo: "Guardar dinheiro", formato: "contador", alvo: "1000", unidade: "reais" },
    {
      icone: "🎓",
      titulo: "Terminar um curso",
      formato: "lista de etapas",
      etapas: "Módulo 1\nMódulo 2\nMódulo 3\nTrabalho final",
    },
  ];
}

// A meta de leitura antiga (metas.json, de antes da 0.18) vira uma meta comum, que dá para mudar ou apagar.
export function metaDeLeitura(ano, total, noTopo) {
  return {
    id: `leitura-${ano}`, // o mesmo código em todos os aparelhos: a sincronia não cria duas
    titulo: `Ler ${total} livros em ${ano}`,
    icone: "📚",
    formato: "conta sozinho",
    conta: "livros lidos",
    alvo: String(total),
    unidade: "",
    feito: "",
    desde: "",
    etapas: "",
    situacao: +ano > new Date().getFullYear() ? "ainda não comecei" : "em andamento",
    prazo: `${ano}-12-31`,
    inicio: noTopo ? "sim" : "",
    detalhes: "",
    sentimentos: [],
  };
}
