// A tela de escrever no diário: uma folha em que o texto já aparece como vai ficar.
import { doDiario, ideiaDoDia } from "../config/personalizar.js";
import { ligado } from "../config/avisos.js";
import { agora, erro, esc, lerDados } from "./comum.js";
import { listar } from "./dados.js";
import { opcoesDeHumor } from "./humores.js";
import { lerPendente } from "./pendente.js";
import { casca } from "./telas.js";
import { paraFolha } from "./texto.js";

const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const p = (d) => ic(`<path d="${d}"/>`);
// Grupos da barra: [ação, nome, ícone, atalho]. As ações ficam em navegador/escrever.js.
const BARRA = [
  [
    ["negrito", "Negrito", p("M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"), "Ctrl+B"],
    ["italico", "Itálico", p("M10.5 5H18M6 19h7.5M14.5 5l-5 14"), "Ctrl+I"],
  ],
  [
    ["subtitulo", "Subtítulo", p("M6 5v14M18 5v14M6 12h12")],
    ["lista", "Lista", p("M9.5 6H20M9.5 12H20M9.5 18H20M4.5 6v.01M4.5 12v.01M4.5 18v.01")],
    [
      "numeros",
      "Lista numerada",
      p("M10.5 6H20M10.5 12H20M10.5 18H20M4 5l1.5-1v5M4 15.6c.2-1.8 3-1.7 3 0C7 17 4 18 4 19.5h3"),
    ],
    ["citacao", "Citação", p("M4 7h6v6l-2 4H5.5l1.5-4H4zM14 7h6v6l-2 4h-2.5l1.5-4h-3z")],
  ],
  [["foco", "Modo foco: só a folha na tela", p("M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5")]],
  [
    ["desfazer", "Desfazer", p("M8.5 13.5L4 9l4.5-4.5M4 9h10.5a5.2 5.2 0 0 1 0 10.5H11"), "Ctrl+Z"],
    ["refazer", "Refazer", p("M15.5 13.5L20 9l-4.5-4.5M20 9H9.5a5.2 5.2 0 0 0 0 10.5H13"), "Ctrl+Shift+Z"],
  ],
];
const botao = ([acao, nome, icone, atalho]) =>
  `<button type="button" data-acao="${acao}" aria-label="${nome}" title="${nome}${atalho ? ` (${atalho})` : ""}">${icone}</button>`;

// Onde o texto fica. "Frase do dia" só aparece ao editar uma frase do Dia a dia.
const ONDE = [
  ["dia", "Frase do dia", "Fica só no Dia a dia."],
  ["pagina", "Página do diário", "Pronta, entra no diário."],
  ["rascunho", "Rascunho", "Para terminar depois."],
];

export async function paginaEscrever(q) {
  const id = q.get("editar"),
    edita = id && (await listar("diario")).find((i) => i.id === id);
  if (id && !edita) throw erro(404, "Esse texto não existe mais.");
  const site = await lerDados("site").catch(() => ({})),
    d = doDiario(site);
  const salvo = edita || { data: agora().slice(0, 10), onde: d.guardarComo, privado: d.soParaMim, humor: [] };
  const ideia = !edita && d.ideias ? ideiaDoDia(d) : "";
  const volta = await lerPendente(id); // o que ficou sem salvar da última vez
  const v = { ...salvo, ...volta };
  return casca(
    edita ? "Editar texto" : "Escrever no diário",
    `<h1 class="sr">${edita ? "Editar texto" : "Escrever no diário"}</h1>
${
  volta
    ? `<form class="recuperado" id="descartar" method="post" action="/painel/diario/descartar"><input type="hidden" name="id" value="${esc(edita?.id)}"><p role="status">Este texto não foi salvo. Guardei em ${esc(volta.quando.slice(0, 10).split("-").reverse().join("/"))}, às ${esc(volta.quando.slice(11))}.</p><button class="leve">${edita ? "Voltar ao texto salvo" : "Começar outro do zero"}</button></form>`
    : ""
}
<form class="escrever" id="escrever" method="post" action="/painel/diario"${d.foco ? " data-foco" : ""}>
<input type="hidden" name="id" value="${esc(edita?.id)}"><textarea name="texto" hidden>\n${esc(v.texto)}</textarea>
<div class="papel">
<div class="formatar"><div class="grupos" role="toolbar" aria-label="Formatar o texto">${BARRA.map((g) => `<div>${g.map(botao).join("")}</div>`).join("")}<div><button type="button" id="falar" hidden aria-pressed="false" aria-label="Falar em vez de digitar" title="Falar em vez de digitar">${ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>')}</button><button type="button" data-acao="foto" aria-label="Colocar uma foto" title="Colocar uma foto">${ic('<path d="M4 5h16v14H4zM4 16l4.5-4.5 4 4 3-3L20 17"/><circle cx="15.5" cy="9" r="1.3"/>')}</button><button type="button" id="gravar" hidden aria-pressed="false" aria-label="Gravar um áudio" title="Gravar um áudio">${ic('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>')}</button></div></div><button class="salvar">Salvar</button></div>
<div class="pagina"><p class="dia${d.data === "simples" ? " simples" : ""}" id="dia"></p>
<textarea name="titulo" rows="1" maxlength="200" placeholder="Título" aria-label="Título (opcional)">\n${esc(v.titulo)}</textarea>
${
  v.trancado
    ? `<div class="abrir-edicao" id="abrir-edicao"><p>🔒 Este texto está trancado.</p>${v.dicaSenha ? `<p class="dica-senha">Dica: ${esc(v.dicaSenha)}</p>` : ""}<label>Senha extra<input type="password" id="senha-abrir" autocomplete="off"></label><button type="button" id="abrir-texto">Abrir para editar</button><span role="status" id="diz-abrir"></span><p class="dica">Para mudar só o título, os sentimentos ou a data, não precisa abrir.</p></div>`
    : ""
}<div class="texto" id="folha" contenteditable="${v.trancado ? "false" : "true"}" role="textbox" aria-multiline="true" aria-label="Texto" data-vazio="${esc(ideia || "Comece a escrever…")}"${v.trancado ? ` data-cifra="${esc(v.texto)}" hidden` : ""}>${v.trancado ? "" : paraFolha(v.texto)}</div></div>
<p class="rodinha"><span id="conta"${d.metaPalavras ? ` data-meta="${d.metaPalavras}"` : ""}></span><span id="guardado"></span><span id="diz" role="status"></span></p></div>
<aside class="detalhes" aria-label="Detalhes do texto">${
      ideia
        ? `<div class="ideia-escrever" data-ideias="${esc(JSON.stringify(d.ideiasEmUso))}"><p><small>Ideia para escrever</small><span id="ideia">${esc(ideia)}</span></p><button type="button" class="leve" id="outra-ideia">Outra ideia</button></div>`
        : ""
    }
${
  !edita && d.modelosEmUso.length
    ? `<label class="modelo-escrever">Começar com um modelo<select id="modelo" data-modelos="${esc(JSON.stringify(d.modelosEmUso))}" data-convite="${ligado(site, "modelos") ? "sim" : "nao"}"><option value="">Nenhum (folha em branco)</option>${d.modelosEmUso.map((m, i) => `<option value="${i}">${esc(m.nome)}</option>`).join("")}</select></label>`
    : ""
}
<fieldset class="trancar" id="caixa-trancar"><legend>Trancar com senha extra</legend>
<label class="marca"><input type="checkbox" name="trancar" value="sim" id="trancar"${v.trancado ? " checked" : ""}>Só abre com uma senha extra</label>
<div class="senhas" id="senhas"${v.trancado ? "" : " hidden"}><label>Senha extra<input type="password" id="senha-extra" autocomplete="new-password" minlength="4"></label><label>Repita a senha<input type="password" id="senha-extra2" autocomplete="new-password"></label><label>Dica da senha (opcional)<input name="dicaSenha" id="dica-senha" maxlength="80" value="${esc(v.dicaSenha || "")}" placeholder="Algo que só você entende"></label>
<p class="dica">Sem essa senha, ninguém abre o texto, nem você: ela não fica guardada em lugar nenhum. O título e os sentimentos continuam à vista.</p></div></fieldset>
<fieldset class="onde"><legend>Guardar como</legend><div>${ONDE.filter(([o]) => o !== "dia" || v.onde === "dia")
      .map(
        ([o, nome, diz]) =>
          `<label><input type="radio" name="onde" value="${o}"${v.onde === o ? " checked" : ""}>${nome}<small>${diz}</small></label>`,
      )
      .join("")}</div></fieldset>
<fieldset><legend>Como foi o dia</legend><div class="humor" data-humores>${(await opcoesDeHumor()).map((h) => `<label><input type="checkbox" name="humor" value="${esc(h)}"${v.humor.includes(h) ? " checked" : ""}>${esc(h)}</label>`).join("")}<button type="button" class="maisop" data-mais aria-expanded="false">Mais opções</button><span class="outro"><input type="text" data-novo maxlength="24" placeholder="Escrever outro" aria-label="Escrever outro sentimento"><button type="button" data-juntar>Incluir</button></span></div></fieldset>
<label class="data">Data<input type="date" name="data" required value="${esc(v.data)}"></label>
<label class="chave"><input type="checkbox" name="privado" value="sim" role="switch"${v.privado ? " checked" : ""}><span>Só para mim<small>Fica de fora se o blog for para a internet.</small></span></label>
<p class="saidas"><a href="/blog/">Cancelar</a>${edita ? '<button class="leve" form="apagar">Apagar texto</button>' : ""}</p>
</aside></form>
<input type="file" id="foto" accept="image/*" multiple hidden>
${edita ? `<form id="apagar" method="post" action="/painel/diario/apagar"><input type="hidden" name="id" value="${esc(edita.id)}"></form>` : ""}
<script type="module" src="/painel/escrever.js"></script>`,
    "/",
  );
}
