// As telas de busca, lixeira, cópia de segurança e celular.
import { situacao } from "./celular.js";
import { esc } from "./comum.js";
import { copiaAutomatica, ultimaCopia } from "./copia.js";
import { lerLembrete } from "./lembrete.js";
import { listarLixeira } from "./lixeira.js";
import { procurar } from "./procurar.js";
import { casca } from "./telas.js";

const ONDE = {
  diario: "Diário",
  livros: "Biblioteca",
  filmes: "Locadora",
  musicas: "Discoteca",
  metas: "Metas",
  web: "Web",
};
const diaHora = (t) => `${t.slice(0, 10).split("-").reverse().join("/")}, às ${t.slice(11, 16)}`;
const mini = (capa) => (capa ? `<img src="/blog/capas/${esc(capa)}" alt="">` : "");
const avisos = (q, textos) => (textos[q.get("ok")] ? `<p class="aviso" role="status">${textos[q.get("ok")]}</p>` : "");

export async function paginaProcurar(q) {
  const t = (q.get("q") || "").trim().slice(0, 100),
    achados = await procurar(t);
  const linha = (a) =>
    `<li>${mini(a.capa)}<div><h3><a href="${esc(a.url)}">${esc(a.titulo)}</a></h3><p class="autor">${[ONDE[a.tipo], a.data?.split("-").reverse().join("/")].filter(Boolean).join(", ")}</p>${a.trecho ? `<p>${a.trecho.map(([x, m]) => (m ? `<mark>${esc(x)}</mark>` : esc(x))).join("")}</p>` : ""}</div></li>`;
  return casca(
    "Buscar",
    `<h1>Buscar em tudo</h1><form class="procura" role="search"><input type="search" name="q" value="${esc(t)}" aria-label="O que procurar" autofocus><button>Buscar</button></form>
${!t ? '<p class="dica">Procura nos textos, livros, filmes, músicas, metas, comentários e episódios.</p>' : achados.length ? `<p class="dica" role="status">${achados.length === 1 ? "1 resultado" : `${achados.length} resultados`}</p><ul class="itens">${achados.map(linha).join("")}</ul>` : '<p role="status">Não achei nada com essas palavras.</p>'}`,
    "ajustes",
  );
}

export async function paginaLixeira(q) {
  const itens = await listarLixeira();
  return casca(
    "Lixeira",
    `<h1>Lixeira</h1><p>O que você apaga fica guardado aqui, só neste computador.</p>${avisos(q, { restaurado: "Restaurado. Já está de volta no lugar." })}
${
  itens.length
    ? `<ul class="itens">${itens
        .map(
          (i) =>
            `<li>${mini(i.capa)}<div><h3>${esc(i.titulo)}</h3><p class="autor">${esc(i.comentario ? `Comentário em ${i.de}` : ONDE[i.tipo])}, apagado em ${diaHora(i.quando)}</p></div>
<form method="post" action="/painel/lixeira/restaurar"><input type="hidden" name="arquivo" value="${esc(i.arquivo)}"><button>Restaurar</button></form></li>`,
        )
        .join("")}</ul>`
    : "<p>A lixeira está vazia.</p>"
}`,
    "ajustes",
  );
}

export async function paginaCopia() {
  const [u, sozinha] = await Promise.all([ultimaCopia(), copiaAutomatica()]);
  const estado = !u
    ? "<p>Ainda não fiz nenhuma cópia.</p>"
    : u.ok
      ? `<p class="aviso" role="status">Tudo guardado. Última cópia em ${diaHora(u.boa)}.</p>`
      : `<p class="aviso falhou" role="status">A cópia de ${diaHora(u.quando)} não funcionou. ${esc(u.motivo)}${u.boa ? ` A última que deu certo foi em ${diaHora(u.boa)}.` : ""}</p>`;
  return casca(
    "Cópia de segurança",
    `<h1>Cópia de segurança</h1><p>Suas anotações, capas e fotos vão para o seu repositório privado no GitHub.</p>${estado}
<p>${sozinha ? "A cópia é feita sozinha, uma vez por dia. Se o computador estiver desligado na hora, ela acontece quando ele ligar." : "A cópia automática está desligada. Para ligar, rode <code>./copia-automatica.sh ligar</code> na pasta do blog."}</p>
<form method="post" action="/painel/copia"><button>Fazer uma cópia agora</button></form>`,
    "ajustes",
  );
}

export async function paginaLembrete(q, noCelular) {
  const { hora, ligado } = await lerLembrete();
  const ok = {
    ligado: `Pronto. O aviso aparece às ${hora}.`,
    desligado: "Lembrete desligado.",
    teste: "Enviei um aviso de teste. Ele aparece na tela do computador.",
  }[q.get("ok")];
  return casca(
    "Lembrete",
    `<h1>Lembrete</h1><p>Um aviso por dia na tela do computador, só se você ainda não tiver escrito nada. Clicar nele abre o blog em "Como foi hoje?".</p>
${ok ? `<p class="aviso" role="status">${ok}</p>` : ""}${
      noCelular
        ? "<p>O horário só muda no computador.</p>"
        : `<form class="ficha cartao" method="post" action="/painel/lembrete/ligar"><label>Horário do aviso<input type="time" name="hora" required value="${hora}"></label>
<div class="acoes"><button>${ligado ? "Mudar o horário" : "Ligar o lembrete"}</button>${ligado ? '<button class="leve" formaction="/painel/lembrete/desligar">Desligar</button>' : ""}<button class="leve" formaction="/painel/lembrete/testar">Testar agora</button></div></form>`
    }`,
    "ajustes",
  );
}

export async function paginaCelular(q, noCelular) {
  if (noCelular)
    return casca(
      "Celular",
      '<h1>Celular</h1><p>Você está usando o blog pelo celular. A senha e o acesso só mudam no computador.</p><form method="post" action="/sair"><button>Sair deste aparelho</button></form>',
      "ajustes",
    );
  const s = situacao();
  const senha = `<form class="ficha cartao" method="post" action="/painel/celular/senha"><h2>${s.temSenha ? "Trocar a senha" : "1. Crie uma senha"}</h2>
<label>Senha (8 letras ou números, no mínimo)<input type="password" name="senha" minlength="8" maxlength="200" required autocomplete="new-password"></label>
<label>Repita a senha<input type="password" name="repetida" minlength="8" maxlength="200" required autocomplete="new-password"></label>
<div class="acoes"><button>${s.temSenha ? "Trocar a senha" : "Criar senha"}</button></div>${s.temSenha ? '<p class="dica">Depois de trocar, será preciso entrar de novo no celular.</p>' : ""}</form>`;
  return casca(
    "Celular",
    `<h1>Usar no celular</h1><p>O celular entra por um caminho privado do Tailscale, e o blog ainda pede a sua senha. Nada fica aberto na internet. O computador precisa estar ligado, com o blog aberto.</p>
${avisos(q, { senha: "Senha guardada.", ligado: "Acesso ligado.", desligado: "Acesso desligado." })}
${s.ligado ? `<div class="cartao"><h2>Acesso ligado</h2><p>No celular, com o Tailscale ligado, abra:</p><p class="endereco"><a href="${esc(s.url)}">${esc(s.url)}</a></p><form method="post" action="/painel/celular/desligar"><button>Desligar o acesso</button></form></div>` : ""}
${s.ligado || !s.temSenha ? "" : '<div class="cartao"><h2>Ligar o acesso</h2><p>O celular precisa ter o aplicativo Tailscale, com a mesma conta deste computador.</p><form method="post" action="/painel/celular/ligar"><button>Ligar o acesso</button></form></div>'}
${senha}`,
    "ajustes",
  );
}
