// Estudos › Minha rotina: em que dias estudo. Serve para qualquer jeito de viver: dias da semana fixos, uma escala que
// se repete (trabalho em turnos, faculdade em dias alternados) e pausas com data (férias, viagens, semana de provas).
// As revisões que cairiam num dia sem estudo esperam o próximo dia de estudo (config/estudos.js, diaEfetivo).
import { agora, erro, esc, gravarDados, lerDados } from "./comum.js";
import { casca } from "./telas.js";
import { limparRotina, proximosDias, SEMANA } from "../config/estudos.js";
import { gravarLembretesDeMetas } from "./lembrete.js";

const NOMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const DATA = /^\d{4}-\d\d-\d\d$/;

export async function paginaRotina(q) {
  const site = await lerDados("site").catch(() => ({})),
    r = limparRotina(site.rotina),
    hoje = agora().slice(0, 10);
  const ok =
    q.get("ok") === "salvo"
      ? `<p class="aviso" role="status">Pronto, guardado. As revisões já seguem a rotina nova.</p>`
      : "";
  const pausas = [...r.pausas, {}, {}, {}].slice(0, Math.max(3, r.pausas.length + 1));
  const dias = proximosDias(site.rotina, hoje, 21);
  return casca(
    "Minha rotina de estudos",
    `<h1>Minha rotina de estudos</h1>${ok}
<p>Diga em que dias você estuda. Uma revisão que cairia num dia sem estudo espera o próximo dia de estudo, e o lembrete não cobra nada nos dias livres. A contagem da prova continua todo dia.</p>
<section class="ficha cartao"><h2>Os próximos dias</h2><ol class="rotina-dias" aria-label="Os próximos 21 dias">${dias
      .map(
        (d) =>
          `<li class="${d.estudo ? "estudo" : "livre"}" title="${esc(d.estudo ? "Dia de estudo" : "Sem estudo: " + d.motivo)}"><small>${d.sem}</small><b>${d.dia}</b><span class="sr">${d.estudo ? "estudo" : "sem estudo (" + esc(d.motivo) + ")"}</span></li>`,
      )
      .join(
        "",
      )}</ol><p class="dica"><span class="marca-estudo"></span> dia de estudo · <span class="marca-livre"></span> sem estudo</p></section>
<form method="post" action="/painel/rotina/salvar" class="ficha" id="rotina">
<fieldset><legend>Dias da semana em que estudo</legend><div class="opcoes-semana">${NOMES.map(
      (n, i) =>
        `<label class="marca"><input type="checkbox" name="dia" value="${i}"${r.dias.includes(i) ? " checked" : ""}><span>${n}</span></label>`,
    ).join("")}</div></fieldset>
<fieldset><legend>Uma escala que se repete (opcional)</legend>
<p class="dica">Para quem trabalha em turnos ou tem uma rotina que não segue a semana: por exemplo, 1 dia de estudo e 1 sem (dia sim, dia não), ou 4 e 3. Vale junto com os dias da semana acima.</p>
<label class="marca"><input type="checkbox" name="ciclo" value="sim"${r.ciclo ? " checked" : ""}><span>Usar uma escala</span></label>
<div class="tres"><label>Dias de estudo<input type="number" name="estudo" min="1" max="30" value="${r.ciclo?.estudo || 1}" inputmode="numeric"></label>
<label>Dias sem estudo<input type="number" name="pausa" min="1" max="30" value="${r.ciclo?.pausa || 1}" inputmode="numeric"></label>
<label>Começando em (um dia de estudo)<input type="date" name="desde" value="${esc(r.ciclo?.desde || hoje)}"></label></div></fieldset>
<fieldset><legend>Pausas (opcional)</legend><p class="dica">Férias, viagens, mudança, semana cheia: nesses dias nada é cobrado.</p>
${pausas
  .map(
    (p) =>
      `<div class="tres pausa"><label>De<input type="date" name="de" value="${esc(p.de || "")}"></label><label>Até<input type="date" name="ate" value="${esc(p.ate || "")}"></label><label>Nome (opcional)<input name="nome" maxlength="40" value="${esc(p.nome || "")}" placeholder="Ex.: férias"></label></div>`,
  )
  .join("")}
</fieldset>
<div class="barra-salvar"><button>Guardar</button><a href="/blog/estudos/">Voltar para Estudos</a></div>
</form>`,
    "estudos",
  );
}

export async function salvarRotina(f) {
  const n = (k) => f.getAll(k).map((x) => String(x).trim());
  const dias = n("dia").map(Number);
  if (!dias.length) throw erro(400, "Escolha pelo menos um dia da semana.");
  const de = n("de"),
    ate = n("ate"),
    nome = n("nome");
  const pausas = [];
  for (let i = 0; i < de.length; i++) {
    if (!de[i] && !ate[i]) continue;
    const a = de[i] || ate[i],
      b = ate[i] || de[i];
    if (!DATA.test(a) || !DATA.test(b)) throw erro(400, "Use datas válidas nas pausas.");
    if (a > b) throw erro(400, "Numa pausa, o “De” vem antes do “Até”.");
    pausas.push({ de: a, ate: b, nome: nome[i] || "" });
  }
  const ciclo =
    f.get("ciclo") === "sim" ? { estudo: +f.get("estudo"), pausa: +f.get("pausa"), desde: f.get("desde") } : null;
  if (ciclo && !limparRotina({ ciclo }).ciclo) throw erro(400, "Na escala, use de 1 a 30 dias e uma data de começo.");
  const site = await lerDados("site").catch(() => ({}));
  site.rotina = limparRotina({ dias, ciclo, pausas });
  await gravarDados("site", site);
  await gravarLembretesDeMetas().catch(() => {}); // os avisos dos próximos dias seguem a rotina nova
}
export { SEMANA };
