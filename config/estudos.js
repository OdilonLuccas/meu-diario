// Estudos: matérias (com sessões de estudo, questões e revisões) e provas (com a data).
// Uma sessão de estudo com assunto agenda as revisões dele: 1, 7 e 30 dias depois (repetição espaçada).
export const REVISOES = [1, 7, 30];
export const BLOCOS = [15, 25, 45]; // minutos de um bloco de estudo (blocos curtos ajudam a manter o foco)

const dia = (d) => new Date(d + "T12:00:00Z");
export const somaDias = (d, n) => new Date(dia(d).getTime() + n * 864e5).toISOString().slice(0, 10);
const diasEntre = (a, b) => Math.round((dia(b) - dia(a)) / 864e5);
export const horas = (min) => {
  const h = Math.floor(min / 60),
    m = Math.round(min % 60);
  return h ? `${h} h${m ? ` ${m}` : ""}` : `${m} min`;
};
/* ---------- a rotina: em que dias a pessoa estuda (editável em /painel/estudos/rotina) ----------
   { dias: [0..6] (dias da semana, 0 = domingo), ciclo: { estudo, pausa, desde } (uma escala que se repete, como
   "2 dias de estudo, 2 sem"), pausas: [{ de, ate, nome }] (férias, viagens) }. Uma revisão que cairia num dia sem
   estudo espera o próximo dia de estudo; os avisos seguem a mesma regra. Sem rotina, todo dia é dia de estudo. */
export const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const DATA = /^\d{4}-\d\d-\d\d$/;
export function limparRotina(r) {
  const dias = Array.isArray(r?.dias) ? [...new Set(r.dias.map(Number).filter((d) => d >= 0 && d <= 6))].sort() : null;
  const c = r?.ciclo,
    ciclo =
      c && +c.estudo >= 1 && +c.estudo <= 30 && +c.pausa >= 1 && +c.pausa <= 30 && DATA.test(c.desde || "")
        ? { estudo: +c.estudo, pausa: +c.pausa, desde: c.desde }
        : null;
  const pausas = (Array.isArray(r?.pausas) ? r.pausas : [])
    .filter((p) => DATA.test(p?.de || "") && DATA.test(p?.ate || "") && p.de <= p.ate)
    .slice(0, 20)
    .map((p) => ({ de: p.de, ate: p.ate, ...(p.nome ? { nome: String(p.nome).slice(0, 40) } : {}) }));
  return { dias: dias && dias.length ? dias : [0, 1, 2, 3, 4, 5, 6], ciclo, pausas };
}
// Por que um dia não é de estudo ("" = é dia de estudo)
export function motivoDaFolga(rotina, d) {
  const r = limparRotina(rotina);
  const p = r.pausas.find((x) => x.de <= d && d <= x.ate);
  if (p) return p.nome || "pausa";
  if (r.ciclo) {
    const n = diasEntre(r.ciclo.desde, d),
      volta = r.ciclo.estudo + r.ciclo.pausa;
    if (n >= 0 && ((n % volta) + volta) % volta >= r.ciclo.estudo) return "folga da escala";
  }
  if (!r.dias.includes(dia(d).getUTCDay())) return "fora dos dias de estudo";
  return "";
}
export const diaDeEstudo = (rotina, d) => !motivoDaFolga(rotina, d);
// O dia em que uma revisão marcada para "d" acontece: ele mesmo ou o próximo dia de estudo
export function diaEfetivo(rotina, d) {
  if (!rotina) return d;
  for (let n = 0; n < 120; n++) {
    const x = somaDias(d, n);
    if (diaDeEstudo(rotina, x)) return x;
  }
  return d; // nenhum dia de estudo nos próximos meses: fica no dia marcado
}
// Os próximos dias, para a página da rotina e o quadro dos Estudos: [{ data, sem, estudo, motivo }]
export const proximosDias = (rotina, hoje, n = 14) =>
  Array.from({ length: n }, (_, i) => {
    const data = somaDias(hoje, i),
      motivo = motivoDaFolga(rotina, data);
    return { data, sem: SEMANA[dia(data).getUTCDay()], dia: +data.slice(8), estudo: !motivo, motivo };
  });

const assuntosDe = (m) =>
  String(m.assuntos || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

// hoje: "AAAA-MM-DD" (de quem chama: a montagem do site ou o painel)
export function resumoDosEstudos(itens, hoje, rotina) {
  const lista = Array.isArray(itens) ? itens : [],
    semana = somaDias(hoje, -6);
  const provas = lista
    .filter((i) => i.formato === "prova" && /^\d{4}-\d\d-\d\d$/.test(i.data || ""))
    .map((p) => ({ ...p, faltam: diasEntre(hoje, p.data) }))
    .sort((a, b) => a.data.localeCompare(b.data));
  const materias = lista
    .filter((i) => i.formato !== "prova")
    .map((m) => {
      const s = Array.isArray(m.sessoes) ? m.sessoes : [],
        min = s.reduce((t, x) => t + (+x.min || 0), 0),
        minSemana = s.filter((x) => x.data >= semana).reduce((t, x) => t + (+x.min || 0), 0),
        questoes = s.reduce((t, x) => t + (+x.questoes || 0), 0),
        acertos = s.reduce((t, x) => t + (+x.acertos || 0), 0),
        meta = (+m.metaHoras || 0) * 60;
      return {
        ...m,
        lista: assuntosDe(m),
        total: horas(min),
        min,
        minSemana,
        semana: horas(minSemana),
        meta,
        pctMeta: meta ? Math.min(100, Math.round((minSemana / meta) * 100)) : null,
        questoes,
        acertos,
        pctAcertos: questoes ? Math.round((acertos / questoes) * 100) : null,
        ultima: s.length ? s[s.length - 1].data : "",
        cartoesTotal: (m.cartoes || []).length,
        cartoesHoje: cartoesDoDia([m], hoje, rotina).length,
      };
    });
  const revisoes = lista
    .filter((i) => i.formato !== "prova")
    .flatMap((m) =>
      (m.revisoes || [])
        .filter((r) => !r.feita)
        .map((r) => ({ ...r, marcada: r.data, data: diaEfetivo(rotina, r.data), materia: m.titulo, id: m.id })),
    )
    .sort((a, b) => a.data.localeCompare(b.data));
  const folga = motivoDaFolga(rotina, hoje);
  const minSemana = materias.reduce((t, m) => t + m.minSemana, 0);
  // os dias da semana, para o gráfico de barras (minutos de cada dia)
  const dias = Array.from({ length: 7 }, (_, n) => {
    const d = somaDias(semana, n);
    return {
      data: d,
      min: lista
        .flatMap((m) => m.sessoes || [])
        .filter((x) => x.data === d)
        .reduce((t, x) => t + (+x.min || 0), 0),
    };
  });
  const maior = Math.max(60, ...dias.map((d) => d.min));
  return {
    provas,
    proxima: provas.find((p) => p.faltam >= 0) || null,
    materias,
    hoje: folga ? [] : revisoes.filter((r) => r.data <= hoje).map((r) => ({ ...r, atrasada: r.data < hoje })),
    depois: revisoes.filter((r) => r.data > hoje || folga).slice(0, 30),
    folga, // hoje não é dia de estudo (e por quê)
    cartoes: cartoesDoDia(lista, hoje, rotina).length,
    proximoEstudo: folga ? diaEfetivo(rotina, hoje) : hoje,
    rotina: rotina ? proximosDias(rotina, hoje, 14) : null,
    semana: horas(minSemana),
    minSemana,
    dias: dias.map((d) => ({
      ...d,
      pct: Math.round((d.min / maior) * 100),
      texto: d.min ? horas(d.min) : "",
      sem: ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][dia(d.data).getUTCDay()],
    })),
  };
}

// Uma sessão de estudo, vinda do formulário da página (ou do relógio de blocos)
export function lerSessao(form, materia, hoje) {
  const n = (k, max) => {
    const v = (form.get(k) || "0").trim();
    return /^\d{1,5}$/.test(v) && +v <= max ? +v : null;
  };
  const min = n("minutos", 720),
    questoes = n("questoes", 5000),
    acertos = n("acertos", 5000);
  if (min === null || questoes === null || acertos === null) return { erro: "Use números inteiros." };
  if (!min && !questoes) return { erro: "Diga quantos minutos estudou ou quantas questões fez." };
  if (acertos > questoes) return { erro: "Os acertos não podem passar das questões." };
  const assunto = [
    ...String(form.get("assunto") || "")
      .replace(/\s+/g, " ")
      .trim(),
  ]
    .slice(0, 80)
    .join("");
  const sessao = { data: hoje, min, questoes, acertos, ...(assunto ? { assunto } : {}) };
  const revisoes = (materia.revisoes || []).filter((r) => !(assunto && r.assunto === assunto && !r.feita));
  if (assunto && min) for (const d of REVISOES) revisoes.push({ assunto, data: somaDias(hoje, d) });
  return { sessao, revisoes };
}

// Os avisos de Estudos dos próximos dias, já prontos: o aplicativo do celular (Lembrete.java) e o lembrete do Linux só
// leem o do dia, mesmo que o diário fique dias sem abrir. [{ data, titulo, texto }], no máximo 2 por dia.
const MARCOS = [60, 30, 15]; // fora da última semana, a contagem da prova só avisa nestes dias
export function lembretesDeEstudos(itens, hoje, dias = 60, rotina) {
  const lista = Array.isArray(itens) ? itens : [];
  const revisoes = lista
    .filter((i) => i.formato !== "prova")
    .flatMap((m) =>
      (m.revisoes || [])
        .filter((r) => !r.feita)
        .map((r) => ({ ...r, data: diaEfetivo(rotina, r.data), materia: m.titulo })),
    );
  const provas = lista.filter((i) => i.formato === "prova" && /^\d{4}-\d\d-\d\d$/.test(i.data || ""));
  const avisos = [];
  for (let n = 0; n < dias; n++) {
    const d = somaDias(hoje, n);
    const estuda = diaDeEstudo(rotina, d);
    const doDia = estuda ? revisoes.filter((r) => r.data <= d) : []; // dia sem estudo: sem cobrança
    const cartoes = estuda ? cartoesDoDia(lista, d, rotina).length : 0;
    if (doDia.length || cartoes) {
      const atrasadas = doDia.filter((r) => r.data < d).length;
      const nomes = doDia.slice(0, 3).map((r) => `${r.materia}: ${r.assunto}`);
      const partes = [
        doDia.length ? (doDia.length === 1 ? "1 revisão" : doDia.length + " revisões") : "",
        cartoes ? (cartoes === 1 ? "1 cartão" : cartoes + " cartões") : "",
      ].filter(Boolean);
      avisos.push({
        data: d,
        titulo: `Estudos: ${partes.join(" e ")} para hoje`,
        texto: (doDia.length
          ? nomes.join("; ") +
            (doDia.length > 3 ? ` e mais ${doDia.length - 3}` : "") +
            (atrasadas ? ` (${atrasadas === 1 ? "1 atrasada" : atrasadas + " atrasadas"})` : "")
          : "Os cartões de revisão de hoje estão esperando."
        ).slice(0, 200),
      });
    }
    const prova = provas
      .map((p) => ({ ...p, faltam: diasEntre(d, p.data) }))
      .filter((p) => p.faltam >= 0 && (p.faltam <= 7 || MARCOS.includes(p.faltam)))
      .sort((a, b) => a.faltam - b.faltam)[0];
    if (prova)
      avisos.push({
        data: d,
        titulo:
          prova.faltam === 0
            ? `Hoje é a prova: ${prova.titulo}`
            : `${prova.titulo}: ${prova.faltam === 1 ? "amanhã" : `faltam ${prova.faltam} dias`}`,
        texto:
          prova.faltam === 0
            ? "Boa prova! Respire fundo e confie no que estudou."
            : prova.faltam <= 7
              ? "Hora de revisar o que mais cai e descansar bem."
              : "Ainda dá tempo: um bloco de estudo hoje já ajuda.",
      });
  }
  return avisos;
}

/* ---------- cartões de revisão: pergunta e resposta, em cada matéria ----------
   Cada cartão: { id, frente, verso, caixa, proxima }. Acertou: sobe de caixa e volta mais tarde (1, 2, 4, 8... dias);
   errou: volta para a primeira caixa e aparece amanhã; fácil: pula uma caixa. Seguem a rotina, como as revisões. */
export const CAIXAS = [1, 2, 4, 8, 16, 32, 64, 120];
export const RESPOSTAS = [
  ["errei", "Errei", "Volta amanhã"],
  ["acertei", "Acertei", "Volta mais tarde"],
  ["facil", "Fácil", "Volta bem mais tarde"],
];
export function responderCartao(c, resposta, hoje) {
  const caixa =
    resposta === "errei" ? 0 : Math.min(CAIXAS.length - 1, (+c.caixa || 0) + (resposta === "facil" ? 2 : 1));
  const dias = resposta === "errei" ? 1 : CAIXAS[caixa];
  return {
    ...c,
    caixa,
    proxima: somaDias(hoje, dias),
    revisado: hoje,
    vezes: (+c.vezes || 0) + 1,
    ...(resposta === "errei" ? { erros: (+c.erros || 0) + 1 } : {}),
  };
}
// Os cartões para hoje (de todas as matérias, ou de uma): [{ materia, id, cartao }]. Dia sem estudo: nenhum.
export function cartoesDoDia(itens, hoje, rotina, so = "") {
  if (!diaDeEstudo(rotina, hoje)) return [];
  return (Array.isArray(itens) ? itens : [])
    .filter((m) => m.formato !== "prova" && (!so || m.id === so))
    .flatMap((m) =>
      (m.cartoes || [])
        .filter((c) => diaEfetivo(rotina, c.proxima || hoje) <= hoje)
        .map((c) => ({ materia: m.titulo, id: m.id, cartao: c })),
    )
    .sort((a, b) => (a.cartao.proxima || "").localeCompare(b.cartao.proxima || ""));
}
// Vários cartões colados de uma vez: uma linha por cartão, "pergunta | resposta" (ou com ; ou tab no meio)
export function lerCartoes(texto) {
  return String(texto || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.split(/\s*(?:\||\t|;)\s*/))
    .filter((p) => p.length >= 2 && p[0].trim() && p.slice(1).join(" ").trim())
    .map(([frente, ...verso]) => ({
      frente: frente.trim().slice(0, 500),
      verso: verso.join("; ").trim().slice(0, 1000),
    }))
    .slice(0, 500);
}

// Levar para a agenda (Google Agenda e qualquer outra): a prova por um link que abre o Google com o evento preenchido;
// as revisões e provas juntas num arquivo .ics (importar uma vez; importar de novo atualiza, pelo mesmo UID).
const semTracos = (d) => d.replaceAll("-", "");
export function linkAgendaGoogle(prova) {
  if (!/^\d{4}-\d\d-\d\d$/.test(prova?.data || "")) return "";
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `Prova: ${prova.titulo}`,
    dates: `${semTracos(prova.data)}/${semTracos(somaDias(prova.data, 1))}`,
    details: [prova.banca && `Banca: ${prova.banca}`, prova.link && `Edital: ${prova.link}`, "Anotado no Meu Diário."]
      .filter(Boolean)
      .join("\n"),
  });
  return "https://calendar.google.com/calendar/render?" + q;
}
const textoIcs = (t) =>
  String(t || "")
    .replace(/[\\;,]/g, (c) => "\\" + c)
    .replace(/\r?\n/g, "\\n")
    .slice(0, 300);
// linhas de no máximo 75 bytes, como pede o formato (as seguintes começam com espaço)
const dobrar = (linha) => {
  const b = Buffer.from(linha);
  if (b.length <= 75) return linha;
  const partes = [];
  let i = 0;
  while (i < b.length) {
    let fim = Math.min(b.length, i + (i ? 74 : 75));
    while (fim < b.length && (b[fim] & 0xc0) === 0x80) fim--; // não corta uma letra acentuada no meio
    partes.push(b.subarray(i, fim).toString());
    i = fim;
  }
  return partes.join("\r\n ");
};
export function icsDosEstudos(itens, hoje, agoraUtc = new Date(), rotina) {
  const lista = Array.isArray(itens) ? itens : [];
  const carimbo = agoraUtc.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const evento = (uid, data, titulo, texto) => [
    "BEGIN:VEVENT",
    `UID:${uid}@meudiario`,
    `DTSTAMP:${carimbo}`,
    `DTSTART;VALUE=DATE:${semTracos(data)}`,
    `DTEND;VALUE=DATE:${semTracos(somaDias(data, 1))}`,
    `SUMMARY:${textoIcs(titulo)}`,
    texto ? `DESCRIPTION:${textoIcs(texto)}` : "",
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
  ];
  const eventos = [];
  for (const p of lista.filter((i) => i.formato === "prova" && /^\d{4}-\d\d-\d\d$/.test(i.data || "")))
    if (p.data >= hoje)
      eventos.push(
        ...evento(`prova-${p.id}`, p.data, `Prova: ${p.titulo}`, [p.banca, p.link].filter(Boolean).join(" · ")),
      );
  for (const m of lista.filter((i) => i.formato !== "prova"))
    for (const r of (m.revisoes || []).filter((r) => !r.feita && r.data >= hoje && /^\d{4}-\d\d-\d\d$/.test(r.data)))
      eventos.push(
        ...evento(
          `revisao-${m.id}-${semTracos(r.data)}-${Buffer.from(r.assunto || "")
            .toString("hex")
            .slice(0, 40)}`,
          diaEfetivo(rotina, r.data),
          `Revisar: ${r.assunto} (${m.titulo})`,
          "Revisão espaçada do Meu Diário.",
        ),
      );
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Meu Diario//Estudos//PT",
      "CALSCALE:GREGORIAN",
      "X-WR-CALNAME:Estudos (Meu Diário)",
      ...eventos,
      "END:VCALENDAR",
    ]
      .filter(Boolean)
      .map(dobrar)
      .join("\r\n") + "\r\n"
  );
}
