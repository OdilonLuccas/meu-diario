// O que se muda direto na página: comentários, nota, situação, favorito, episódio, contador e etapas das metas.
import { randomUUID } from "node:crypto";
import { listaDeEtapas } from "../config/metas.js";
import { episodios } from "./buscar.js";
import { agora, erro, guardarNaLixeira } from "./comum.js";
import { gravarItens, lerItens, marcarConclusao } from "./dados.js";
import { limparHumores } from "./humores.js";
import { NIVEIS, TIPOS } from "./tipos.js";

const hoje = () => agora().slice(0, 10);

function opcaoValida(tipo, campo, valor) {
  if (!valor || !TIPOS[tipo].campos.find((c) => c.id === campo).opcoes.includes(valor))
    throw erro(400, "Opção inválida.");
  return valor;
}

const ACOES = {
  // clicar de novo no nível atual tira a marcação
  nivel(item, form, tipo) {
    const n = form.get("nivel");
    if (!(tipo === "musicas" ? NIVEIS : ["favorito"]).includes(n)) throw erro(400, "Nível inválido.");
    item.nivel = item.nivel !== n ? n : tipo === "musicas" ? "ainda não sei" : "";
  },

  // clicar de novo na nota atual tira a nota
  nota(item, form, tipo) {
    const v = opcaoValida(tipo, "nota", form.get("nota"));
    item.nota = item.nota === v ? "" : v;
  },

  // quem termina agora ganha a data de hoje; dá para corrigir em Editar
  situacao(item, form, tipo) {
    const antes = item.situacao;
    item.situacao = opcaoValida(tipo, "situacao", form.get("situacao"));
    if (item.situacao === "lido" && antes === "lendo") item.terminado ||= hoje();
    if (item.situacao === "já vi" && antes !== "já vi") item.visto ||= hoje();
  },

  // séries: avança o episódio ou a temporada
  andar(item, form) {
    const temporada = +item.temporada || 1,
      episodio = +item.episodio || 0,
      v = form.get("andar");
    if (item.formato !== "série" || !["episódio", "voltar", "temporada"].includes(v))
      throw erro(400, "Opção inválida.");
    if (v === "temporada") Object.assign(item, { temporada: String(temporada + 1), episodio: "1" });
    else
      Object.assign(item, {
        temporada: String(temporada),
        episodio: String(Math.max(1, episodio + (v === "voltar" ? -1 : 1))),
      });
  },

  // metas com contador: soma (ou tira) e, ao chegar no alvo, marca como concluída
  somar(item, form) {
    const n = Number(form.get("somar"));
    if (item.formato !== "contador" || !Number.isInteger(n) || !n || Math.abs(n) > 9_999_999)
      throw erro(400, "Use um número inteiro para somar.");
    const antes = Math.max(0, parseInt(item.feito, 10) || 0),
      agora = Math.min(9_999_999, Math.max(0, antes + n)),
      alvo = parseInt(item.alvo, 10) || 0;
    item.feito = String(agora);
    if (alvo && agora >= alvo && antes < alvo) item.situacao = "concluída";
    else if (alvo && agora < alvo && item.situacao === "concluída") item.situacao = "em andamento";
    else if (agora > 0 && item.situacao === "ainda não comecei") item.situacao = "em andamento";
  },

  // metas com lista de etapas: marca ou desmarca uma; com todas marcadas, a meta fica concluída
  etapa(item, form) {
    const etapas = listaDeEtapas(item.etapas),
      e = form.get("etapa");
    if (item.formato !== "lista de etapas" || !etapas.includes(e)) throw erro(404, "Essa etapa não existe mais.");
    const feitas = (item.feitas || []).filter((x) => etapas.includes(x) && x !== e);
    if (form.get("valor") === "sim") feitas.push(e);
    item.feitas = feitas;
    if (feitas.length === etapas.length) item.situacao = "concluída";
    else if (item.situacao === "concluída") item.situacao = "em andamento";
    else if (feitas.length && item.situacao === "ainda não comecei") item.situacao = "em andamento";
  },

  // podcasts: traz os episódios novos
  async atualizar(item) {
    if (item.formato !== "Podcast" || !item.ref)
      throw erro(400, "Edite o podcast e procure de novo para trazer os episódios.");
    const r = await episodios(item.ref).catch(() => {
      throw erro(502, "Não consegui buscar os episódios agora. Tente de novo daqui a pouco.");
    });
    if (r.faixas.length) item.faixas = r.faixas;
  },

  // comentários se somam aos anteriores
  sentir(item, form) {
    const texto = (form.get("texto") || "").replace(/\r\n/g, "\n").trim();
    if (!texto) throw erro(400, "Escreva o comentário antes de guardar.");
    (item.sentimentos ??= []).push({
      id: randomUUID(),
      data: agora().slice(0, 16),
      humor: limparHumores(form.getAll("humor")),
      texto,
    });
  },

  // episódios de podcast já ouvidos
  ouvido(item, form) {
    const nome = form.get("episodio");
    if (!item.faixas?.some((f) => f.nome === nome)) throw erro(404, "Esse episódio não está mais na lista.");
    const outros = (item.ouvidos || []).filter((n) => n !== nome);
    item.ouvidos = form.get("valor") === "sim" ? [...outros, nome] : outros;
  },

  async esquecer(item, form, tipo) {
    const c = item.sentimentos?.find((x) => x.id === form.get("comentario"));
    if (!c) throw erro(404, "Esse comentário não existe mais.");
    await guardarNaLixeira(`comentario-${c.id}.json`, { de: item.titulo, tipo, item: item.id, apagado: agora(), ...c });
    item.sentimentos = item.sentimentos.filter((x) => x !== c);
  },
};

export async function naPagina(tipo, form, acao) {
  const itens = await lerItens(tipo),
    item = itens.find((i) => i.id === form.get("id"));
  if (!item) throw erro(404, "Esse item não existe mais.");
  await ACOES[acao](item, form, tipo);
  if (tipo === "metas") marcarConclusao(item);
  await gravarItens(tipo, itens);
  return item.id;
}
