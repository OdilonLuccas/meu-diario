// As telas de busca, lixeira, cópia de segurança, celular e sincronização.
import path from "node:path";
import { situacao } from "./celular.js";
import { ANDROID, DONO, esc, LINUX } from "./comum.js";
import { copiasLocais } from "./copia-local.js";
import { copiaAutomatica, ultimaCopia } from "./copia.js";
import { listarLixeira } from "./lixeira.js";
import { procurar } from "./procurar.js";
import qrcode from "qrcode-generator";
import * as sincronia from "./sincronia.js";
import * as atualizacoes from "./atualizacoes.js";
import { REPOSITORIO, APK_MAIS_NOVO } from "../config/atualizar.js";
import * as github from "./github-versoes.js";
import { htmlNovidade } from "../config/novidades.js";
import { botoesNuvem } from "./telas-entrada.js";
import { casca } from "./telas.js";
import { ATALHOS_AJUSTES, gruposAjustes } from "../config/menu.js";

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

// Os ajustes que combinam com uma busca (todas as palavras), para a página Buscar: no máximo 4
const simples = (t) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function ajustesQueCombinam(t) {
  const palavras = simples(t)
    .split(/\s+/)
    .filter((p) => p.length > 2);
  if (!palavras.length) return [];
  const vale = (texto) => palavras.every((p) => simples(texto).includes(p));
  const paginas = gruposAjustes().flatMap(([g, itens]) =>
    itens.filter(([, n, f, , , pal]) => vale(`${n} ${f} ${pal || ""}`)).map(([u, n]) => [n, u, `Ajustes › ${g}`]),
  );
  const atalhos = ATALHOS_AJUSTES.filter(([n, , onde]) => vale(`${n} ${onde}`)).map(([n, u, onde]) => [
    n,
    u,
    `Ajustes › ${onde}`,
  ]);
  return [...atalhos, ...paginas].slice(0, 4);
}
export async function paginaProcurar(q) {
  const t = (q.get("q") || "").trim().slice(0, 100),
    achados = await procurar(t);
  const linha = (a) =>
    `<li>${mini(a.capa)}<div><h3><a href="${esc(a.url)}">${esc(a.titulo)}</a></h3><p class="autor">${[ONDE[a.tipo], a.data?.split("-").reverse().join("/")].filter(Boolean).join(", ")}</p>${a.trecho ? `<p>${a.trecho.map(([x, m]) => (m ? `<mark>${esc(x)}</mark>` : esc(x))).join("")}</p>` : ""}</div></li>`;
  const ajustes = ajustesQueCombinam(t);
  return casca(
    "Buscar",
    `<h1>Buscar em tudo</h1><form class="procura" role="search"><input type="search" name="q" value="${esc(t)}" aria-label="O que procurar" autofocus><button>Buscar</button></form>
${
  ajustes.length
    ? `<section class="achados nos-ajustes"><h2>Nos Ajustes</h2><ul>${ajustes
        .map(
          ([n, u, onde]) =>
            `<li><a href="/painel/${u}"><b>${esc(n)}</b><small>${esc(onde)}</small><svg class="seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a></li>`,
        )
        .join("")}</ul></section>`
    : ""
}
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

const nomeDaCopia = (n) => {
  const [d, , , , hora] = n.split(" ");
  const dia = d.split("-").reverse().join("/");
  return hora ? `${dia}, antes de ${n.split(" ")[3]} às ${hora.replace("h", ":")}` : dia;
};
export async function paginaCopia(q) {
  const github = DONO && LINUX;
  const [u, sozinha, locais] = await Promise.all([
    github ? ultimaCopia() : null,
    github ? copiaAutomatica() : false,
    copiasLocais(),
  ]);
  const ok = {
    feita: "Pronto, a cópia de hoje está guardada.",
    restaurada: "Pronto. O diário voltou para como estava na cópia. O que havia antes ficou guardado na lista abaixo.",
  }[q?.get("ok")];
  const estado = !u
    ? "<p>Ainda não fiz nenhuma cópia.</p>"
    : u.ok
      ? `<p class="aviso" role="status">Tudo guardado. Última cópia em ${diaHora(u.boa)}.</p>`
      : `<p class="aviso falhou" role="status">A cópia de ${diaHora(u.quando)} não funcionou. ${esc(u.motivo)}${u.boa ? ` A última que deu certo foi em ${diaHora(u.boa)}.` : ""}</p>`;
  const lista = locais.length
    ? `<ul class="copias">${locais
        .map(
          (n) =>
            `<li><span>${esc(nomeDaCopia(n))}</span><form method="post" action="/painel/copia/restaurar" onsubmit="return confirm('Voltar o diário para como estava em ${esc(nomeDaCopia(n))}? O que está agora fica guardado numa cópia.')"><input type="hidden" name="nome" value="${esc(n)}"><button class="leve">Voltar para esta</button></form></li>`,
        )
        .join("")}</ul>`
    : "<p>Ainda não há nenhuma. A primeira é feita alguns segundos depois de o diário ligar.</p>";
  return casca(
    "Cópia de segurança",
    `<h1>Cópia de segurança</h1>${ok ? `<p class="aviso" role="status">${ok}</p>` : ""}
<h2>Neste computador</h2>
<p>Todo dia o diário guarda uma cópia das suas anotações, capas e fotos aqui mesmo. Ficam as dos últimos 7 dias. Se algo sumir ou ficar errado, volte para uma delas.</p>
${lista}
<form method="post" action="/painel/copia/local"><button class="leve">Fazer a cópia de hoje de novo</button></form>${
      github
        ? `<h2>No GitHub</h2><p>Suas anotações, capas e fotos também vão para o seu repositório privado no GitHub.</p>${estado}
<p>${sozinha ? "A cópia é feita sozinha, uma vez por dia. Se o computador estiver desligado na hora, ela acontece quando ele ligar." : "A cópia automática está desligada. Para ligar, rode <code>./copia-automatica.sh ligar</code> na pasta do blog."}</p>
<form method="post" action="/painel/copia"><button>Fazer uma cópia agora</button></form>`
        : ""
    }`,
    "ajustes",
  );
}

// O QR code de um endereço, em SVG (preto no branco, para qualquer câmera ler, em qualquer tema).
function qr(texto, alt = "QR code do endereço do diário") {
  const c = qrcode(0, "M");
  c.addData(texto);
  c.make();
  return c.createSvgTag({ cellSize: 6, margin: 4, scalable: true, alt });
}

export async function paginaCelular(q, noCelular) {
  if (noCelular)
    return casca(
      "Celular",
      `<h1>Celular</h1><p>Você está usando o blog pelo celular. O acesso só muda no computador.</p><p>Quer o diário guardado no próprio celular, mesmo com o computador desligado? <a class="botao" href="${APK_MAIS_NOVO}">Baixar o aplicativo Android</a></p><form method="post" action="/sair"><button class="leve">Sair deste aparelho</button></form>`,
      "ajustes",
    );
  const s = await situacao();
  return casca(
    "Celular",
    `<h1>Usar no celular e em outros computadores</h1><p class="dica-ajuste">Quer o diário <b>guardado no celular</b>, mesmo com este computador desligado? Use o aplicativo Android, que se acerta pela sincronização. <a href="/painel/manual?parte=1#aplicativo-no-celular-android">Veja no manual</a>.</p><p>Por aqui, o celular, ou um computador com Windows, entra por um caminho privado do Tailscale, e cada pessoa usa o próprio nome e senha. Nada fica aberto na internet. Este computador precisa estar ligado.</p>
${avisos(q, { ligado: "Acesso ligado.", desligado: "Acesso desligado." })}
<div class="cartao instalar-apk"><h2>Instalar o aplicativo no celular</h2><figure class="qr">${qr(APK_MAIS_NOVO, "QR code para baixar o aplicativo Android")}<figcaption>Aponte a câmera do celular Android para o código: ele baixa o aplicativo mais novo. Depois, abra o arquivo baixado e toque em <b>Instalar</b> (se o celular pedir, permita instalar apps desta origem).</figcaption></figure><p class="endereco"><a href="${APK_MAIS_NOVO}">Ou baixe por este link</a> · <a href="/painel/manual?parte=1#aplicativo-no-celular-android">Como usar o aplicativo</a></p></div>
${s.ligado ? `<div class="cartao"><h2>Acesso ligado</h2><p>No celular, com o Tailscale ligado, aponte a câmera para o código:</p><figure class="qr">${qr(s.url)}<figcaption>Ou digite o endereço:</figcaption></figure><p class="endereco"><a href="${esc(s.url)}">${esc(s.url)}</a></p><h3>Para virar aplicativo</h3><ul><li><strong>Android:</strong> no Chrome, toque nos três pontos e em <strong>Instalar app</strong>.</li><li><strong>iPhone:</strong> no Safari, toque em Compartilhar e em <strong>Adicionar à Tela de Início</strong>.</li><li><strong>Windows:</strong> no Edge ou no Chrome, clique no ícone de instalar, no fim da barra de endereço.</li></ul><form method="post" action="/painel/celular/desligar"><button>Desligar o acesso</button></form></div>` : '<div class="cartao"><h2>Ligar o acesso</h2><p>O outro aparelho precisa ter o Tailscale, com a mesma conta deste computador.</p><form method="post" action="/painel/celular/ligar"><button>Ligar o acesso</button></form></div>'}`,
    "ajustes",
  );
}

const horaDe = (ms) => {
  const d = new Date(ms),
    hoje = new Date().toDateString() === d.toDateString();
  return `${hoje ? "hoje" : d.toLocaleDateString("pt-BR")}, às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
};
export async function paginaSincronia(q) {
  const s = await sincronia.situacao(),
    u = s.ultima;
  const estado = !u
    ? ""
    : u.ok
      ? `<p class="aviso" role="status">Última sincronia: ${horaDe(u.quando)}.</p>${u.aparelhos?.length ? `<p>Outros aparelhos: ${u.aparelhos.map((a) => `<strong>${esc(a.nome)}</strong> (${a.quando ? horaDe(a.quando) : "sem data"})`).join(", ")}.</p>` : "<p>Nenhum outro aparelho apareceu ainda.</p>"}`
      : `<p class="aviso falhou" role="status">A sincronia de ${horaDe(u.quando)} não funcionou: ${esc(u.erro)}</p>`;
  return casca(
    "Sincronização",
    `<h1>Sincronização</h1><p>Deixa o seu diário igual em todos os seus aparelhos (computadores e o aplicativo do celular), pela sua nuvem. Cada aparelho guarda uma cópia inteira e funciona sem internet; quando a internet volta, eles se acertam. Se a mesma coisa mudou em dois lugares, fica a mudança mais nova. O que um aparelho apaga vai para a Lixeira dos outros. Tudo vai para a nuvem trancado com a sua senha.</p>
${avisos(q, { ligada: "Sincronização ligada.", agora: "Sincronizado.", desligada: "Sincronização desligada." })}${estado}
${
  s.ligada
    ? `<div class="cartao"><h2>Ligada</h2><p>Nuvem: <strong>${esc(s.onde)}</strong></p><p>Acontece sozinha a cada 5 minutos e logo depois de salvar.</p><form method="post" action="/painel/sincronia/agora"><button>Sincronizar agora</button></form><form method="post" action="/painel/sincronia/desligar"><button class="leve">Desligar</button></form></div>
<div class="cartao"><h2>Num computador ou celular novo</h2><ol><li>Instale o Meu Diário (no celular, o aplicativo <b>MeuDiario-…A.apk</b>).</li><li>Na primeira tela, clique em <strong>Trazer o meu diário</strong>.</li><li>Entre com o seu nome e senha e conecte a mesma nuvem.</li></ol><p><a href="/painel/manual?parte=1#sincronização-entre-computadores">Veja no manual</a></p></div>`
    : `<form class="ficha cartao nuvem-form" method="post" action="/painel/sincronia/ligar" data-base="/painel/sincronia"><h2>Ligar</h2><label>Sua senha<input type="password" name="senha" required maxlength="200" autocomplete="current-password"><small>O que vai para a nuvem fica trancado com ela: sem a senha, ninguém lê.</small></label><p>Escolha a nuvem. O botão abre uma aba (no celular, o navegador) para você entrar na conta e permitir.</p>${botoesNuvem()}</form>`
}
<p>Só o diário do perfil principal sincroniza, com a senha e o e-mail de recuperação. Os perfis das outras pessoas ficam só neste computador.</p>`,
    "ajustes",
  );
}

// Todos os ajustes, em grupos, com uma frase para cada um.
// Um ícone para cada ajuste (traços de 24x24)
const ICONES_AJUSTES = {
  perfil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0",
  aparencia:
    "M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.9 1.2-1.8-.5-1-.1-2.2 1.2-2.2H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10zM7.5 12h.01M10 7.5h.01M15 7.5h.01",
  personalizar: "M4 20l4-1 10.5-10.5a2.1 2.1 0 0 0-3-3L5 16zM13.5 7.5l3 3",
  comecar: "M5 21V4M5 4h11l-2 4 2 4H5",
  relatorio: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  semana: "M3 5h18v16H3zM3 10h18M8 3v4M16 3v4",
  exportar: "M7 3h7l5 5v13H7zM14 3v5h5M10 14h6M10 17h4",
  notificacoes: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0",
  livro: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7",
  pacote: "M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8",
  copia: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2 2 4-4",
  lixeira: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  sincronia: "M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4",
  lembrete: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  celular: "M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2",
  trava: "M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2",
  versoes: "M12 3v12M7 10l5 5 5-5M5 21h14",
  novidades:
    "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z",
  manual: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 1 2-2h13v2",
  rotina: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
};
// a cor de cada grupo (o fundo do ícone)
const TONS_AJUSTES = ["#7c5cff", "#e8890c", "#119c6b", "#2f7de1", "#64748b"];
const RAPIDOS = {
  aparencia: "Tema, cores e letra do diário inteiro.",
  personalizar: "Nomes, capas e estantes de cada parte.",
  notificacoes: "Ligue ou desligue cada um.",
  copia: "Guardar e voltar o diário.",
};
export function paginaAjustes() {
  const grupos = gruposAjustes(),
    icone = (u) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES_AJUSTES[u] || "M5 12h14"}"/></svg>`,
    seta = '<svg class="seta" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    tons = new Map();
  grupos.forEach(([, itens], g) => itens.forEach(([u]) => tons.set(u, TONS_AJUSTES[g % TONS_AJUSTES.length])));
  const todos = grupos.flatMap(([, itens]) => itens),
    rapidos = Object.keys(RAPIDOS)
      .map((u) => todos.find((i) => i[0] === u))
      .filter(Boolean);
  return casca(
    "Ajustes",
    `<div class="pagina-ajustes">
<header class="ajustes-topo"><h1>Ajustes</h1><p>Tudo o que dá para mudar no diário. Procure pelo nome ou escolha abaixo. <span class="atalho-teclas">Atalho: <kbd>Ctrl</kbd> + <kbd>,</kbd></span></p>
<label class="procurar-ajuste"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><span class="sr">Procurar um ajuste</span><input type="search" id="procurar-ajuste" placeholder="Procurar: estante, tema escuro, senha, cópia…" autocomplete="off"></label></header>
<section class="ajustes-rapidos" aria-label="Os mais usados">${rapidos
      .map(
        ([u, n]) =>
          `<a href="/painel/${u}" style="--tom:${tons.get(u)}"><i>${icone(u)}</i><b>${esc(n)}</b><small>${esc(RAPIDOS[u])}</small></a>`,
      )
      .join("")}</section>
<section class="achados" id="achados" hidden aria-live="polite"><h2>Direto ao ponto</h2><ul>${ATALHOS_AJUSTES.map(
      ([n, u, onde]) => `<li hidden><a href="/painel/${u}"><b>${esc(n)}</b><small>${esc(onde)}</small>${seta}</a></li>`,
    ).join("")}</ul></section>
<p class="nada" id="sem-ajuste" hidden>Nenhum ajuste com esse nome. Tente outra palavra, como “cor” ou “cópia”.</p>
<div class="grupos-ajustes">${grupos
      .map(
        ([g, itens], k) =>
          `<section class="grupo-ajustes" style="--tom:${TONS_AJUSTES[k % TONS_AJUSTES.length]}"><h2>${esc(g)}</h2><ul>${itens
            .map(
              ([u, n, frase, , , palavras]) =>
                `<li data-palavras="${esc(palavras || "")}"><a href="/painel/${u}"><i>${icone(u)}</i><span><b>${esc(n)}</b><small>${esc(frase)}</small></span>${seta}</a></li>`,
            )
            .join("")}</ul></section>`,
      )
      .join("")}</div></div>
<script>
{
  const campo = document.getElementById("procurar-ajuste"),
    sem = document.getElementById("sem-ajuste"),
    achados = document.getElementById("achados"),
    rapidos = document.querySelector(".ajustes-rapidos"),
    simples = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const filtrar = () => {
    const palavras = simples(campo.value.trim()).split(/\s+/).filter(Boolean),
      vale = (t) => palavras.every((p) => t.includes(p));
    let algum = false,
      atalhos = 0;
    for (const g of document.querySelectorAll(".grupo-ajustes")) {
      let tem = false;
      for (const li of g.querySelectorAll("li")) {
        const sim = !palavras.length || vale(simples(li.textContent + " " + li.dataset.palavras));
        li.hidden = !sim;
        tem ||= sim;
      }
      g.hidden = !tem;
      algum ||= tem;
    }
    for (const li of achados.querySelectorAll("li")) {
      li.hidden = !palavras.length || atalhos >= 6 || !vale(simples(li.textContent));
      if (!li.hidden) atalhos++;
    }
    achados.hidden = !atalhos;
    rapidos.hidden = palavras.length > 0;
    sem.hidden = algum || atalhos > 0;
  };
  campo.addEventListener("input", filtrar);
  // vindo do atalho (Ctrl+,) ou de outra busca: o campo já pronto, ou já com a palavra
  const pedido = new URLSearchParams(location.search);
  if (pedido.get("q")) (campo.value = pedido.get("q")), filtrar();
  if (pedido.has("procurar") || pedido.get("q")) campo.focus();
  // Enter abre o primeiro resultado
  campo.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const primeiro = document.querySelector(".achados li:not([hidden]) a, .grupo-ajustes li:not([hidden]) a");
    if (primeiro && campo.value.trim()) location.href = primeiro.href;
  });
}
</script>`,
    "ajustes",
  );
}

// Atualizações e versões: como procurar versões novas e qual versão usar (Windows); no Linux, só a versão em uso.
export async function paginaVersoes(q) {
  const instalada = await sincronia.versaoInstalada();
  const ok = {
    modo: "Pronto, guardado.",
    procurada: "Procurei agora. Se houver versão nova, ela aparece abaixo.",
    fixada: "Pronto. O diário fica nesta versão até você liberar.",
    solta: "Pronto. As versões novas voltam a ser oferecidas.",
    baixando: "Baixando a versão nova…",
    atualizado: `Pronto: o diário foi atualizado para a versão ${esc(sincronia.rotulo(instalada))}.`,
    semresposta: "O GitHub não respondeu agora. Tente de novo mais tarde.",
  }[q.get("ok")];
  if (ANDROID) {
    const { modo } = await atualizacoes.preferencias();
    const [apk, s, gh, leve] = await Promise.all([
      atualizacoes.novaParaOferecer(),
      sincronia.situacao(),
      github.situacao(),
      github.levePronto(),
    ]);
    // o pacote leve (só o programa) vem antes do aplicativo inteiro: troca sozinho, sem a tela de instalar
    const nova = leve || apk,
      achada = !nova && gh.encontrada,
      mostrar = nova || achada,
      mb = (b) => Math.max(1, Math.round(b / 1e6)) + " MB";
    const baixado = gh.baixando ? await github.baixado(gh.baixando) : 0;
    const parte = gh.baixando
      ? `<div class="cartao baixando"><h2>Baixando a versão ${esc(sincronia.rotulo(gh.baixando.versao))}</h2><progress max="${gh.baixando.tamanho}" value="${baixado}"></progress><p>${mb(baixado)} de ${mb(gh.baixando.tamanho)}. Pode continuar usando o diário; esta página se atualiza sozinha.</p></div><meta http-equiv="refresh" content="3">`
      : leve
        ? `<div class="cartao"><h2>Versão ${esc(sincronia.rotulo(leve.versao))} pronta</h2><p>Ela foi conferida: é do Meu Diário. Ao tocar no botão, o diário fecha por alguns segundos, troca o programa e abre de novo, sem instalar nada. As suas anotações continuam iguais.</p><button type="button" id="atualizar-leve">Atualizar agora</button></div>
<script>document.getElementById("atualizar-leve").onclick=()=>{try{MeuDiarioApp.atualizarPrograma(${JSON.stringify(leve.nome)})}catch(e){alert("Abra pelo aplicativo Meu Diário.")}}</script>`
        : nova
          ? `<div class="cartao"><h2>Versão ${esc(sincronia.rotulo(nova.versao))} pronta</h2><p>Ela foi conferida: é do Meu Diário. Toque no botão e depois em <b>Atualizar</b>. O diário guardado no celular continua igual.</p><p class="dica">Na primeira vez, o Android pede para permitir que o Meu Diário instale aplicativos: toque em <b>Configurações</b>, ligue a permissão e volte.</p><button type="button" id="instalar">Atualizar agora</button></div>
<script>document.getElementById("instalar").onclick=()=>{try{MeuDiarioApp.instalar(${JSON.stringify(path.basename(nova.arquivo))})}catch(e){alert("Abra pelo aplicativo Meu Diário.")}}</script>`
          : achada
            ? `<div class="cartao"><h2>Versão ${esc(achada.rotulo)} disponível</h2><p>Ela está no GitHub, a página de versões do Meu Diário. ${achada.leve ? `É uma atualização leve, de ${mb(achada.tamanho)}: só o programa do diário, trocado sem instalar nada.` : `O arquivo tem ${mb(achada.tamanho)}: se estiver sem Wi-Fi, ele usa o seu pacote de dados.`} Depois de baixar, o diário confere a assinatura antes de ${achada.leve ? "trocar" : "instalar"}.</p><form method="post" action="/painel/versoes/baixar"><button>Baixar e atualizar</button></form></div>`
            : `<p>Nenhuma versão nova agora. As versões novas chegam pela sincronização${s.ligada ? "" : ' (que está <a href="/painel/sincronia">desligada</a>)'} ou pelo GitHub.</p>`;
    const nov = mostrar && (await github.novidadesDaProxima(mostrar.versao));
    return casca(
      "Atualizações e versões",
      `<h1>Atualizações e versões</h1>${ok ? `<p class="aviso" role="status">${ok}</p>` : ""}${gh.erro && !gh.baixando ? `<p class="aviso erro" role="status">${esc(gh.erro)}</p>` : ""}
<p>Versão em uso: <b>Meu Diário ${esc(sincronia.rotulo(instalada))}</b>. <a href="/blog/novidades/">Ver as Novidades</a></p>
${parte}
${nov ? `<section class="novidades-proxima"><h2>O que vem na versão ${esc(sincronia.rotulo(mostrar.versao))}</h2>${htmlNovidade(nov, nov.base)}</section>` : ""}
<section class="ficha cartao"><h2>Como atualizar</h2><form method="post" action="/painel/versoes/modo">${[
        [
          "auto",
          "Automático",
          "No Wi-Fi, baixa sozinho. A atualização leve entra da próxima vez que o diário abrir; o aplicativo inteiro fica pronto esperando você tocar em Atualizar.",
        ],
        ["perguntar", "Perguntar antes", "Avisa que saiu uma versão nova e espera você tocar em Baixar e atualizar."],
        ["manual", "Só quando eu mandar", "Nada aparece; você procura aqui, quando quiser."],
      ]
        .map(
          ([v, n, frase]) =>
            `<label class="marca opcao"><input type="radio" name="modo" value="${v}"${modo === v ? " checked" : ""}><span><b>${n}</b><br><small>${frase}</small></span></label>`,
        )
        .join("")}<div class="acoes"><button>Guardar</button></div></form>
<form method="post" action="/painel/versoes/procurar"><button class="leve">Procurar atualizações agora</button></form></section>
<p class="dica">Também dá para instalar pelo arquivo (<b>MeuDiario-…A.apk</b>): abra e toque em <b>Atualizar</b>.</p>`,
      "ajustes",
    );
  }
  if (process.platform !== "win32")
    return casca(
      "Atualizações e versões",
      `<h1>Atualizações e versões</h1>${ok ? `<p class="aviso" role="status">${ok}</p>` : ""}
<p>Versão em uso: <b>Meu Diário ${esc(sincronia.rotulo(instalada))}</b>.</p>
<p>Este computador é o que cria as versões: elas chegam aqui pelo GitHub (<code>git pull</code>) e vão sozinhas para o Windows pela sincronização. O que mudou em cada uma está nas <a href="/blog/novidades/">Novidades</a>.</p>`,
      "ajustes",
    );
  const [p, guardadas, nova, s, gh] = await Promise.all([
    atualizacoes.preferencias(),
    sincronia.versoesGuardadas(),
    atualizacoes.novaParaOferecer(),
    sincronia.situacao(),
    github.situacao(),
  ]);
  const nov = nova && (await github.novidadesDaProxima(nova.versao));
  const modos = [
    ["auto", "Automático", "Instala sozinho a versão mais nova quando o diário fica 15 minutos parado."],
    ["perguntar", "Perguntar antes", 'Mostra o aviso "Atualizar agora" e espera você clicar.'],
    ["manual", "Só quando eu mandar", "Nada aparece; você procura e instala aqui, quando quiser."],
  ];
  const lista = [...new Set([instalada, ...guardadas.map((v) => v.versao)])].sort((a, b) =>
    sincronia.maisNova(a, b) ? -1 : 1,
  );
  return casca(
    "Atualizações e versões",
    `<h1>Atualizações e versões</h1>${ok ? `<p class="aviso" role="status">${ok}</p>` : ""}
<p>Versão em uso: <b>Meu Diário ${esc(sincronia.rotulo(instalada))}</b>${p.fixa ? " (fixada: nenhuma outra é instalada nem oferecida)" : ""}.</p>
<p><a href="/blog/novidades/">Ver as Novidades</a> de cada versão.</p>
<p>As versões novas chegam pela sincronização${s.ligada ? "" : ' (que está <a href="/painel/sincronia">desligada</a>)'} e pelo GitHub, a página de versões do Meu Diário (cada arquivo é conferido pela assinatura). Nenhuma atualização apaga as suas anotações, e antes de cada uma o diário guarda uma cópia em <a href="/painel/copia">Cópia de segurança</a>.</p>
${gh.erro ? `<p class="aviso erro" role="status">${esc(gh.erro)}</p>` : ""}${gh.baixando ? `<p class="aviso" role="status">Baixando a versão ${esc(sincronia.rotulo(gh.baixando.versao))}… <a href="/painel/versoes">Atualizar a página</a></p>` : ""}
${nova ? `<section class="ficha cartao novidades-proxima"><h2>A versão ${esc(sincronia.rotulo(nova.versao))} está pronta</h2>${nov ? htmlNovidade(nov, nov.base) : ""}<form method="post" action="/painel/atualizar"><button>Atualizar agora</button></form></section>` : ""}
<section class="ficha cartao"><h2>Como procurar versões novas</h2><form method="post" action="/painel/versoes/modo">${modos
      .map(
        ([v, n, frase]) =>
          `<label class="marca opcao"><input type="radio" name="modo" value="${v}"${p.modo === v ? " checked" : ""}><span><b>${n}</b><br><small>${frase}</small></span></label>`,
      )
      .join("")}<div class="acoes"><button>Guardar</button></div></form>
<form method="post" action="/painel/versoes/procurar"><button class="leve">Procurar atualizações agora</button></form></section>
<section class="ficha cartao"><h2>Qual versão usar</h2><p>Estas são as versões guardadas neste computador. Pode usar qualquer uma: voltar para uma mais antiga fixa o diário nela, até você liberar.</p>
<ul class="versoes">${lista
      .map((v) => {
        const atual = v === instalada,
          tem = guardadas.some((g) => g.versao === v);
        return `<li><span><b>${esc(sincronia.rotulo(v))}</b>${atual ? " <small>em uso</small>" : sincronia.maisNova(v, instalada) ? " <small>mais nova</small>" : " <small>anterior</small>"}</span>${
          atual
            ? p.fixa
              ? '<form method="post" action="/painel/versoes/soltar"><button class="leve">Voltar a receber versões novas</button></form>'
              : '<form method="post" action="/painel/versoes/fixar"><button class="leve">Usar só esta</button></form>'
            : tem
              ? `<form method="post" action="/painel/versoes/instalar" onsubmit="return confirm('Usar a versão ${esc(sincronia.rotulo(v))}? A janela fecha e abre de novo; as anotações ficam.')"><input type="hidden" name="versao" value="${esc(v)}"><button>Usar esta versão</button></form>`
              : ""
        }</li>`;
      })
      .join("")}</ul>
<p><small>Ficam guardadas a versão em uso e as 3 mais novas. Uma versão instalada pelo arquivo também entra na lista.</small></p></section>`,
    "ajustes",
  );
}

// Ajuda › Contar um problema ou dar uma ideia: leva ao GitHub (issues do repositório público), com o formulário em
// português e a versão já preenchida. Nada sai do diário sozinho: a pessoa escreve e envia lá, se quiser.
export async function paginaOpiniao() {
  const v = sincronia.rotulo(await sincronia.versaoInstalada()),
    onde = ANDROID ? "Android (celular)" : LINUX ? "Linux" : "Windows",
    novo = (modelo) =>
      `https://github.com/${REPOSITORIO}/issues/new?template=${modelo}&versao=${encodeURIComponent(`${v} · ${onde}`)}`;
  return casca(
    "Contar um problema ou dar uma ideia",
    `<h1>Contar um problema ou dar uma ideia</h1>
<p>O diário melhora com o que as pessoas contam. Escolha abaixo: abre uma página do GitHub com um formulário curto, em
português, já com a sua versão (<b>${esc(v)}</b>, ${esc(onde)}).</p>
<div class="opinioes">
<a class="opiniao" href="${novo("problema.yml")}" target="_blank" rel="noopener"><b>Algo deu errado</b><span>Um defeito, uma tela estranha, algo que não fez o que devia.</span></a>
<a class="opiniao" href="${novo("ideia.yml")}" target="_blank" rel="noopener"><b>Tenho uma ideia</b><span>Algo que faria o diário ficar melhor para você.</span></a>
<a class="opiniao" href="https://github.com/${REPOSITORIO}/issues" target="_blank" rel="noopener"><b>Ver o que já foi contado</b><span>Talvez alguém já tenha falado disso.</span></a>
</div>
<p class="nota-opiniao">Para escrever lá é preciso uma conta no GitHub (é grátis). <b>Não cole textos do seu diário nem dados
pessoais</b>: o que vai para lá é público. Problema de segurança? Não conte em público: veja o arquivo SECURITY.md do
projeto, que explica como avisar em particular.</p>`,
    "ajustes",
  );
}
