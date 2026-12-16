// O que se muda direto na página: comentários, nota, situação, favorito, episódio.
import { randomUUID } from "node:crypto";
import { episodios } from "./buscar.js";
import { agora, erro, guardarNaLixeira } from "./comum.js";
import { gravarItens, lerItens } from "./dados.js";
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
  await gravarItens(tipo, itens);
  return item.id;
}
