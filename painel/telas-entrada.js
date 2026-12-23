// As telas antes do diário: entrar, criar perfil e meu perfil. Não mostram nada do que está escrito.
import { estilo } from "../config/aparencia.js";
import { ICONE } from "../config/icone.js";
import { CABECA_APP } from "./app.js";
import { ANDROID, esc } from "./comum.js";
import { SERVICOS } from "./nuvens.js";

const moldura = (titulo, corpo) =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titulo} · Meu Diário</title><link rel="icon" href="${ICONE}">${CABECA_APP}<style>${estilo({ tema: "nuvem", modo: "claro", letra: "limpa", tamanho: "normal", cor: "#1f6f5c" })}
*{box-sizing:border-box}body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:2rem 1.25rem;background:var(--fundo);color:var(--tinta);font:1.1rem/1.5 system-ui,sans-serif}
main{width:100%;max-width:25rem;display:grid;gap:1.5rem}h1{margin:0;font-size:2rem;line-height:1.15}h2{margin:0;font-size:1.3rem}p{margin:0}a{color:var(--link)}
form,section{display:grid;gap:1rem}section{padding-top:1.75rem;border-top:1px solid var(--linha)}label{display:grid;gap:.4rem;font-weight:600}
input,select,button{font:inherit;padding:.8rem 1rem;border-radius:8px;border:1.5px solid var(--suave);background:var(--papel);color:inherit}input,select{width:100%;font-weight:400}
button{background:var(--acao);color:var(--sobre-acao);border-color:var(--acao);font-weight:600;cursor:pointer}button.leve{background:none;color:var(--link);border-color:var(--link)}:focus-visible{outline:3px solid var(--link);outline-offset:2px}
.nomes{display:flex;flex-wrap:wrap;gap:.5rem;margin:0;padding:0;border:0}legend{padding:0;margin-bottom:.5rem;font-weight:600}.nomes label{padding:.6rem 1.1rem;border:1.5px solid var(--suave);border-radius:99px;background:var(--papel);cursor:pointer}.nomes input{position:absolute;opacity:0;width:1px}.nomes label:has(:checked){background:var(--acao);color:var(--sobre-acao);border-color:var(--acao)}.nomes label:has(:focus-visible){outline:3px solid var(--link);outline-offset:2px}
.erro{padding:.8rem 1rem;border-radius:8px;background:#8f1d1d;color:#fff}.certo{padding:.8rem 1rem;border-radius:8px;background:var(--papel)}small{font-weight:400}.codigo{font:700 1.6rem/1.2 ui-monospace,monospace;letter-spacing:.12em}ul{margin:0;padding-left:1.2rem}.nuvens{display:grid;gap:.5rem}.espera:empty{display:none}.espera{padding:.8rem 1rem;border-radius:8px;background:var(--papel)}details.avancado{font-size:.95rem}details.avancado[open]{display:grid;gap:.75rem}summary{cursor:pointer;color:var(--link)}</style></head><body><main>${corpo}</main></body></html>`;
const erroEm = (t) => (t ? `<p class="erro" role="alert">${esc(t)}</p>` : "");
const senhas = (nova) =>
  `<label>${nova}<input type="password" name="senha" minlength="8" maxlength="200" required autocomplete="new-password"><small>8 letras ou números, no mínimo.</small></label>
<label>Repita a senha<input type="password" name="repetida" minlength="8" maxlength="200" required autocomplete="new-password"></label>`;

export const telaAviso = (texto) =>
  moldura("Aviso", `<h1>Não deu certo</h1><p>${esc(texto)}</p><p><a href="/blog/">Ir para o diário</a></p>`);

export function telaEntrar({ nomes, nome = "", aviso, ir }) {
  const marcado = nomes.includes(nome) ? nome : nomes[0];
  const quem = nomes.length
    ? `<fieldset class="nomes"><legend>Quem é você?</legend>${nomes.map((n) => `<label><input type="radio" name="nome" value="${esc(n)}" required${n === marcado ? " checked" : ""}>${esc(n)}</label>`).join("")}</fieldset>`
    : `<label>Nome<input name="nome" value="${esc(nome)}" required maxlength="30" autocomplete="username" autocapitalize="words"></label>`;
  return moldura(
    "Entrar",
    `<h1>Entrar no diário</h1>${erroEm(aviso)}<form method="post" action="/entrar"><input type="hidden" name="ir" value="${esc(ir)}">${quem}
<label>Senha<input type="password" name="senha" required autofocus autocomplete="current-password"></label><button>Entrar</button></form>
<p><a href="/esqueci">Esqueci a senha</a> · <a href="/criar">Criar um perfil</a></p>`,
  );
}

export const telaCriar = ({ primeiro, aviso, nome, convite }) =>
  moldura(
    "Criar perfil",
    `<h1>${primeiro ? "Crie o seu perfil" : "Criar um perfil"}</h1><p>${primeiro ? "Este será o perfil principal. O diário que já existe neste computador fica com ele." : "Você terá um diário só seu, separado dos outros."}</p>${erroEm(aviso)}
<form method="post" action="/criar"><label>Nome<input name="nome" value="${esc(nome)}" required maxlength="30" autofocus autocomplete="username" autocapitalize="words"></label>
${senhas("Senha")}${primeiro ? "" : `<label>Código de convite<input name="convite" value="${esc(convite)}" required maxlength="20" autocomplete="off" autocapitalize="characters"><small>Quem cuida do diário vê o código em Ajustes, Meu perfil.</small></label>`}
<button>Criar perfil</button></form>${primeiro ? '<section><h2>Já usa o Meu Diário em outro computador?</h2><p>Traga o seu diário com o mesmo nome e senha de lá.</p><p><a href="/juntar">Trazer pela nuvem</a> (fica sincronizado)</p><p><a href="/trazer-arquivo">Trazer de um arquivo exportado</a> (.meudiario, com o código de segurança)</p></section>' : '<p>Já tem um? <a href="/entrar">Entrar</a></p>'}`,
  );

export const telaPerfil = ({ eu, aviso, certo, todos, convite, endereco, envio }) =>
  moldura(
    "Meu perfil",
    `<p><a href="/blog/">Voltar ao diário</a></p><h1>${esc(eu.nome)}</h1>${certo ? (aviso ? `<p class="certo" role="status">${esc(aviso)}</p>` : "") : erroEm(aviso)}
<form method="post" action="/sair"><button class="leve">Sair deste perfil</button></form>
${
  todos
    ? `<section id="pessoas"><h2>Outras pessoas</h2><p>Cada pessoa cria o próprio perfil em <a href="${esc(endereco)}/criar">${esc(endereco.replace("http://", ""))}/criar</a>, com este código de convite:</p><p class="codigo">${esc(convite)}</p>
<form method="post" action="/perfil/convite"><button class="leve">Trocar o código</button></form>${todos.length > 1 ? `<p>Perfis criados:</p><ul>${todos.map((p) => `<li>${esc(p.nome)}${p.dono ? " (principal)" : ""}</li>`).join("")}</ul>` : ""}</section>`
    : ""
}
<section id="inativo"><h2>Sair sozinho</h2><p>Se outras pessoas usam este computador, o diário pode fechar quando ficar parado.</p><form method="post" action="/perfil/inativo"><label>Sair depois de<select name="inativo">${[
      [0, "Nunca (só ao clicar em Sair)"],
      [15, "15 minutos parado"],
      [30, "30 minutos parado"],
      [60, "1 hora parado"],
      [240, "4 horas parado"],
    ]
      .map(([v, n]) => `<option value="${v}"${(eu.inativo || 0) === v ? " selected" : ""}>${n}</option>`)
      .join("")}</select></label><button>Guardar</button></form></section>
<section id="email"><h2>E-mail de recuperação</h2><p>Se esquecer a senha, um código chega neste e-mail.</p><form method="post" action="/perfil/email"><label>E-mail<input type="email" name="email" value="${esc(eu.email || "")}" maxlength="200" autocomplete="email"></label><button>Guardar o e-mail</button></form></section>
${
  envio
    ? `<section id="envio"><h2>Envio dos e-mails</h2>${
        envio.ligado
          ? `<p>Os códigos saem de <strong>${esc(envio.usuario)}</strong>.</p><form method="post" action="/perfil/envio/apagar"><button class="leve">Parar de enviar</button></form>`
          : `<p>Para o "Esqueci a senha" funcionar neste computador, ele precisa de uma conta que envie os e-mails. No Gmail, crie uma <strong>senha de app</strong> em myaccount.google.com/apppasswords (a conta precisa ter verificação em duas etapas).</p>`
      }<form method="post" action="/perfil/envio"><label>E-mail que envia<input type="email" name="usuario" value="${esc(envio.usuario || "")}" required maxlength="200"></label><label>Senha de app<input type="password" name="senha" maxlength="100" autocomplete="off" ${envio.ligado ? "" : "required"}><small>Não é a senha normal do e-mail. Fica só neste computador.</small></label><button>${envio.ligado ? "Trocar" : "Ligar o envio"}</button></form></section>`
    : ""
}
<section><h2>Trocar a senha</h2><form method="post" action="/perfil/senha"><label>Senha atual<input type="password" name="atual" required maxlength="200" autocomplete="current-password"></label>${senhas("Senha nova")}<button>Trocar a senha</button></form></section>
<section><h2>Mudar o nome</h2><form method="post" action="/perfil/nome"><label>Nome<input name="nome" value="${esc(eu.nome)}" required maxlength="30" autocomplete="username"></label><button>Mudar o nome</button></form></section>`,
  );

export function telaEsqueci({ etapa = "nome", nome = "", aviso, mascara, nomes = [] }) {
  if (etapa === "codigo")
    return moldura(
      "Esqueci a senha",
      `<h1>Senha nova</h1><p>Mandamos um código de 6 números para <strong>${esc(mascara)}</strong>. Ele vale por 15 minutos. Veja também a caixa de spam.</p>${erroEm(aviso)}
<form method="post" action="/esqueci/codigo"><input type="hidden" name="nome" value="${esc(nome)}"><label>Código<input name="codigo" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autofocus autocomplete="one-time-code"></label>${senhas("Senha nova")}<button>Trocar a senha</button></form>
<p><a href="/esqueci">Pedir outro código</a> · <a href="/entrar">Voltar</a></p>`,
    );
  const quem = nomes.length
    ? `<fieldset class="nomes"><legend>Quem é você?</legend>${nomes.map((n, i) => `<label><input type="radio" name="nome" value="${esc(n)}" required${(nome ? n === nome : !i) ? " checked" : ""}>${esc(n)}</label>`).join("")}</fieldset>`
    : `<label>Nome<input name="nome" value="${esc(nome)}" required maxlength="30" autocomplete="username"></label>`;
  return moldura(
    "Esqueci a senha",
    `<h1>Esqueci a senha</h1><p>Um código vai para o e-mail de recuperação do perfil.</p>${erroEm(aviso)}
<form method="post" action="/esqueci">${quem}<button>Mandar o código</button></form>
<p>Sem e-mail de recuperação? Se o diário estiver sincronizado, troque a senha em outro computador onde você já entrou: ela muda aqui também.</p>
<p><a href="/entrar">Voltar</a></p>`,
  );
}

// Os botões de conectar a nuvem (o que fazem está em app/nuvem.js). Também usados na tela de Sincronização.
export const botoesNuvem = () =>
  `<input type="hidden" name="servico" value=""><div class="nuvens">${Object.entries(SERVICOS)
    .map(
      ([k, s]) =>
        `<button type="button" class="nuvem" data-nuvem="${k}" data-nome="${s.nome}">Conectar ${s.nome}</button>`,
    )
    .join("")}</div><p class="espera" role="status" aria-live="polite"></p>
${ANDROID ? "" : `<details class="avancado"><summary>Usar uma pasta deste computador</summary><p>Para quem já tem o OneDrive ou o Google Drive instalado e prefere uma pasta dele.</p><label>Pasta<input name="pasta" maxlength="400" placeholder="C:\\Users\\você\\OneDrive\\MeuDiario"></label><button>Usar esta pasta</button></details>`}
<script src="/app/nuvem.js" defer></script>`;

// A nuvem já está conectada, mas falta algo: mostra o que fazer e um "Tentar de novo" sem entrar na conta outra vez.
function depoisDeConectar(servico, situacao, nome) {
  const n = esc(SERVICOS[servico].nome);
  const explica = {
    vazia: `<p><strong>Conectado ao ${n} ✔</strong>, mas ainda não há nenhum diário lá.</p>
<ol><li>No computador onde está o seu diário (o principal), abra <b>Ajustes</b>, <b>Sincronização</b>, digite a senha e clique em <b>Conectar ${n}</b>, com a mesma conta.</li>
<li>Espere aparecer "Última sincronia" naquela tela.</li><li>Volte aqui, digite a senha e clique em <b>Tentar de novo</b>.</li></ol>
<p>Se você usa a pasta do ${n} instalada no computador, confira se a conta é a mesma nos dois.</p>`,
    chegando: `<p><strong>Conectado ao ${n} ✔</strong>. O diário está lá, mas ainda está chegando. Espere um minuto, digite a senha e clique em <b>Tentar de novo</b>.</p>`,
    senha: `<p><strong>Conectado ao ${n} ✔</strong> e o diário foi encontrado, mas o nome ou a senha não conferem com os do outro computador.</p>`,
  }[situacao];
  return `<div class="certo">${explica}</div>
<form method="post" action="/juntar"><input type="hidden" name="servico" value="${esc(servico)}"><label>Nome<input name="nome" value="${esc(nome)}" required maxlength="30" autocomplete="username"></label><label>Senha<input type="password" name="senha" required maxlength="200" autocomplete="current-password" autofocus></label><button>Tentar de novo</button></form>
<p>Ou <a href="/juntar">conectar outra conta</a>, ou <a href="/criar">começar um diário novo só neste computador</a>.</p>`;
}

// Uma tentativa de trazer o diário já está em andamento (por exemplo, clicou de novo enquanto esperava).
// A página volta sozinha: quando terminar, /juntar leva para Entrar.
export const telaTrazendo = () =>
  moldura(
    "Trazendo o seu diário",
    `<meta http-equiv="refresh" content="5;url=/juntar"><h1>Trazendo o seu diário...</h1><p>A primeira tentativa ainda está trabalhando. Espere: esta página se atualiza sozinha e, quando terminar, mostra a tela de entrar. Entre com o mesmo nome e senha.</p>`,
  );

// Primeiro acesso: trazer o diário de um arquivo .meudiario (Levar o diário > Exportar, no outro computador)
export const telaTrazerArquivo = ({ aviso, nome = "" }) =>
  moldura(
    "Trazer de um arquivo",
    `<h1>Trazer de um arquivo</h1><p>Escolha o arquivo <b>.meudiario</b> exportado no outro computador e digite o nome e a senha de lá e o código de segurança que apareceu na exportação. O seu perfil é criado com esse mesmo nome e senha.</p>${erroEm(aviso)}
<form method="post" action="/trazer-arquivo" id="trazer"><label>Arquivo<input type="file" accept=".meudiario" required></label><label>Nome<input name="nome" value="${esc(nome)}" required maxlength="30" autocomplete="username"></label><label>Senha<input type="password" name="senha" required maxlength="200" autocomplete="current-password"></label><label>Código de segurança<input name="codigo" required maxlength="40" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX" spellcheck="false"></label>
<input type="hidden" name="arquivo"><button>Trazer o meu diário</button><p class="espera" role="status"></p></form>
<p><a href="/criar">Voltar</a></p>
<script>
const f = document.getElementById("trazer");
f.addEventListener("submit", async (e) => {
  if (f.arquivo.value) return;
  e.preventDefault();
  const diz = (t) => (f.querySelector(".espera").textContent = t),
    a = f.querySelector("input[type=file]").files[0];
  if (!a) return diz("Escolha o arquivo.");
  if (a.size > 150e6) return diz("Arquivo grande demais.");
  diz("Abrindo o arquivo... pode levar alguns segundos.");
  const b = new Uint8Array(await a.arrayBuffer());
  let s = "";
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  f.arquivo.value = btoa(s);
  f.querySelector("input[type=file]").disabled = true;
  f.querySelector("button").disabled = true;
  f.submit();
});
</script>`,
  );

export function telaJuntar({ aviso, nome = "", servico = "", situacao = "" }) {
  if (servico && situacao)
    return moldura("Trazer o meu diário", `<h1>Trazer o meu diário</h1>${depoisDeConectar(servico, situacao, nome)}`);
  return moldura(
    "Trazer o meu diário",
    `<h1>Trazer o meu diário</h1><p>O diário vem da nuvem que você conectou no outro computador. Use o mesmo nome e senha de lá.</p>${erroEm(aviso)}
<form method="post" action="/juntar" data-base="/juntar"><label>Nome<input name="nome" value="${esc(nome)}" required maxlength="30" autocomplete="username"></label><label>Senha<input type="password" name="senha" required maxlength="200" autocomplete="current-password"></label>
<p><strong>Onde está o diário?</strong> O botão abre uma aba para você entrar na conta e permitir.</p>${botoesNuvem()}</form>
<p>Tem um arquivo exportado? <a href="/trazer-arquivo">Trazer de um arquivo</a>. <a href="/criar">Voltar</a></p>`,
  );
}
