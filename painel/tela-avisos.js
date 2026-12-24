// Ajustes › Lembretes, avisos e dicas: tudo o que o diário avisa ou sugere, com um interruptor para cada coisa.
// Os lembretes (o aviso do horário) são deste aparelho; avisos e dicas valem em todos (site.json).
import { ANDROID, DONO, erro, esc, gravarDados, lerDados, LINUX } from "./comum.js";
import { lerLembrete } from "./lembrete.js";
import { casca } from "./telas.js";
import { AVISOS, CHAVES, DICAS, ligado, MODOS_DICAS } from "../config/avisos.js";

const chave = (nome, titulo, texto, marcado) =>
  `<label class="chave"><input type="checkbox" name="${nome}" value="sim" role="switch"${marcado ? " checked" : ""}><span>${esc(titulo)}<small>${esc(texto)}</small></span></label>`;

export async function paginaAvisos(q, noCelular) {
  const site = await lerDados("site").catch(() => ({}));
  const ok = {
    ligado: "Pronto. O lembrete está ligado.",
    desligado: "Lembrete desligado.",
    teste: ANDROID
      ? "Enviei um aviso de teste. Ele aparece nas notificações do celular."
      : "Enviei um aviso de teste. Ele aparece na tela do computador.",
    salvo: "Pronto, guardado.",
  }[q.get("ok")];
  // o lembrete do horário depende do systemd (Linux) ou do aplicativo (Android), e é do perfil principal
  const temLembrete = DONO && (LINUX || ANDROID);
  let lembretes = "";
  if (temLembrete) {
    const { hora, ligado: on, escrever, estudos, metas, semana } = await lerLembrete();
    // no celular, o aplicativo agenda (ou cancela) o aviso do Android sempre que esta página abre
    const app = ANDROID
      ? `<script>try{window.MeuDiarioApp&&MeuDiarioApp.lembrete(${q.get("ok") === "teste"})}catch(e){}</script>`
      : "";
    lembretes = `<section id="lembretes"><h2>Lembretes</h2><p>Um aviso por dia ${ANDROID ? "nas notificações do celular" : "na tela do computador"}, no horário escolhido. Vale para este ${ANDROID ? "celular" : "computador"}.</p>${app}${
      noCelular
        ? "<p>O horário só muda no computador.</p>"
        : `<form class="ficha cartao" method="post" action="/painel/lembrete/ligar"><label>Horário do aviso<input type="time" name="hora" required value="${hora}"></label>
<fieldset><legend>Lembrar de</legend>
${chave("escrever", "Escrever", "O “Como foi hoje?”, só se o dia ainda não tiver nada escrito.", escrever)}
${chave("estudos", "Estudos", "As revisões do dia e a contagem da prova (todo dia na última semana).", estudos)}
${chave("metas", "Metas", "As metas com “Me lembrar” (escolhido em cada meta).", metas)}
${chave("semana", "Resumo da semana", "No domingo: dias escritos, como você se sentiu, estudos e o que terminou.", semana)}
</fieldset>
<p class="dica">${on ? `Ligado, às ${hora}.` : "Desligado: nenhum lembrete chega."}</p>
<div class="acoes"><button>${on ? "Guardar" : "Ligar os lembretes"}</button>${on ? '<button class="leve" formaction="/painel/lembrete/desligar" formnovalidate>Desligar tudo</button>' : ""}<button class="leve" formaction="/painel/lembrete/testar" formnovalidate>Testar agora</button></div></form>`
    }</section>`;
  }
  const modo = MODOS_DICAS.some(([m]) => m === site.dicas) ? site.dicas : "sempre";
  return casca(
    "Lembretes, avisos e dicas",
    `<h1>Lembretes, avisos e dicas</h1><p>Ligue só o que ajuda você.</p>
${ok ? `<p class="aviso" role="status">${ok}</p>` : ""}${lembretes}
<form class="ficha cartao" method="post" action="/painel/avisos/salvar" id="avisos">
<fieldset><legend>Avisos na tela</legend>${AVISOS.map(([k, t, x]) => chave(k, t, x, ligado(site, k))).join("")}</fieldset>
<fieldset><legend>Dicas</legend>
<div class="opcoes-dicas" role="radiogroup" aria-label="Dicas no canto da tela"><p>Dicas no canto da tela</p>${MODOS_DICAS.map(([m, t, x]) => `<label class="marca"><input type="radio" name="dicas" value="${m}"${m === modo ? " checked" : ""}> ${t} <small>${x}</small></label>`).join("")}</div>
${DICAS.map(([k, t, x]) => chave(k, t, x, ligado(site, k))).join("")}</fieldset>
<p class="dica">Estes valem em todos os aparelhos do diário.</p>
<div class="acoes"><button>Guardar</button></div></form>`,
    "ajustes",
  );
}

// Guarda tudo de uma vez (o formulário) ou uma escolha só (chave + ligado: "sim"/"nao", pelos botões "Não mostrar mais")
export async function salvarAvisos(form) {
  const site = await lerDados("site");
  site.avisos = { ...(site.avisos || {}) };
  if (form.has("chave")) {
    const k = form.get("chave");
    if (!CHAVES.includes(k)) throw erro(400, "Aviso desconhecido.");
    site.avisos[k] = form.get("ligado") === "sim";
  } else {
    for (const k of CHAVES) site.avisos[k] = form.get(k) === "sim";
    const m = form.get("dicas");
    if (!MODOS_DICAS.some(([x]) => x === m)) throw erro(400, "Escolha quando mostrar as dicas.");
    site.dicas = m;
  }
  await gravarDados("site", site);
}
