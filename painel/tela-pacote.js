// A tela de exportar e importar o diário (arquivo .meudiario trancado). A lógica fica em pacote.js.
import { esc } from "./comum.js";
import { casca } from "./telas.js";

// q: a busca da página; o: { sincronia: {ligada, onde}, online (o acesso pelo celular existe aqui), naNuvem: [nomes] }
export function paginaPacote(q, o = {}) {
  const ok = {
    importado:
      'Pronto. O diário agora é o do arquivo. O que havia antes ficou em Cópia de segurança, "antes de importar".',
  }[q.get("ok")];
  const s = o.sincronia || {};
  const maneira = (titulo, texto, link) => `<li><h3>${titulo}</h3><p>${texto}</p>${link ? `<p>${link}</p>` : ""}</li>`;
  return casca(
    "Levar o diário",
    `<h1>Levar o diário</h1>${ok ? `<p class="aviso" role="status">${ok}</p>` : ""}
<p>Há três maneiras de ter o seu diário em outro lugar. Escolha a que combina com você.</p>
<ul class="maneiras">
${maneira(
  "1. Pela nuvem, sempre igual",
  "A sincronização deixa o diário igual em todos os seus computadores, sozinha, pelo OneDrive, Google Drive ou Dropbox. Tudo vai trancado com a sua senha.",
  o.sincronia
    ? s.ligada
      ? `Ligada (${esc(s.onde)}). <a href="/painel/sincronia">Ver a sincronização</a>`
      : `<a href="/painel/sincronia">Ligar a sincronização</a>`
    : "Só o perfil principal sincroniza.",
)}
${maneira(
  "2. Online, de outro aparelho",
  "O diário continua só neste computador, e o celular ou outro computador abre ele de longe, pela internet (Tailscale). Este computador precisa estar ligado.",
  o.online ? `<a href="/painel/celular">Ver o acesso online</a>` : "Disponível no perfil principal, no Linux.",
)}
${maneira(
  "3. Por arquivo trancado",
  "Um arquivo só com o diário inteiro, para guardar onde quiser ou abrir em outro computador. Abre só com o nome de entrada, a senha e um código de segurança criado na hora. Depois de exportar, você escolhe: baixar, guardar na nuvem ou mandar para o seu e-mail.",
)}
</ul>
<section class="ficha cartao"><h2>Exportar o arquivo</h2>
<form method="post" action="/painel/pacote/exportar"><label>Nome de entrada<input name="nome" required maxlength="30" autocomplete="username"></label><label>Senha<input type="password" name="senha" required maxlength="200" autocomplete="current-password"></label>
<div class="acoes"><button>Exportar o diário</button></div></form></section>
<section class="ficha cartao"><h2>Importar um arquivo</h2>
<p><b>Atenção:</b> importar troca o diário deste perfil pelo do arquivo. O que existe agora fica guardado em Cópia de segurança, para voltar se precisar.</p>
<form method="post" action="/painel/pacote/importar" id="importar">
${
  o.naNuvem?.length
    ? `<fieldset class="de-onde"><legend>De onde vem o arquivo?</legend><label class="marca"><input type="radio" name="de" value="computador" checked> Deste computador</label><label class="marca"><input type="radio" name="de" value="nuvem"> Da nuvem</label></fieldset>
<label class="so-nuvem" hidden>Exportação guardada na nuvem<select name="danuvem">${o.naNuvem.map((n) => `<option>${esc(n)}</option>`).join("")}</select></label>`
    : ""
}<label class="so-computador">Arquivo (.meudiario)<input type="file" accept=".meudiario"></label>
<label>Nome de entrada de quando exportou<input name="nome" required maxlength="30"></label><label>Senha de quando exportou<input type="password" name="senha" required maxlength="200" autocomplete="off"></label>
<label>Código de segurança<input name="codigo" required maxlength="24" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" style="text-transform:uppercase"></label>
<input type="hidden" name="arquivo"><div class="acoes"><button>Importar</button></div><p class="espera" role="status"></p></form></section>
<script>
const f = document.getElementById("importar"),
  daNuvem = () => f.querySelector("input[name=de]:checked")?.value === "nuvem";
for (const r of f.querySelectorAll("input[name=de]"))
  r.addEventListener("change", () => {
    f.querySelector(".so-nuvem").hidden = !daNuvem();
    f.querySelector(".so-computador").hidden = daNuvem();
  });
f.addEventListener("submit", async (e) => {
  if (f.arquivo.value) return; // já lido: segue o envio
  e.preventDefault();
  const diz = (t) => (f.querySelector(".espera").textContent = t);
  if (!confirm("Trocar o diário deste perfil pelo do arquivo? O que existe agora fica guardado em Cópia de segurança.")) return;
  if (daNuvem()) {
    f.querySelector("input[type=file]").disabled = true;
    diz("Buscando na nuvem e abrindo...");
    return f.submit();
  }
  const a = f.querySelector("input[type=file]").files[0];
  if (!a) return diz("Escolha o arquivo.");
  if (a.size > 150e6) return diz("Arquivo grande demais.");
  diz("Abrindo o arquivo...");
  const b = new Uint8Array(await a.arrayBuffer());
  let s = "";
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  f.arquivo.value = btoa(s);
  f.querySelector("input[type=file]").disabled = true; // o arquivo vai no campo escondido
  f.submit();
});
</script>`,
    "ajustes",
  );
}

// Depois de exportar: o código (uma vez só) e as três saídas do arquivo.
export function paginaCodigo({ codigo, id, quantos, nuvem, email, aviso }) {
  return casca(
    "Exportar o diário",
    `<h1>Diário exportado</h1>${aviso ? `<p class="aviso" role="status">${esc(aviso)}</p>` : ""}
${
  codigo
    ? `<p>Este é o <b>código de segurança</b> desta exportação. Anote agora, num lugar seguro e longe do arquivo: ele <b>não aparece de novo</b> e, sem ele, o arquivo não abre.</p>
<p class="codigo-seguranca">${esc(codigo)}</p>
<p>Para abrir o arquivo serão precisos: o seu nome de entrada, a sua senha de agora e este código. Por segurança, o código nunca vai junto com o arquivo, nem no e-mail.</p>`
    : ""
}
<h2>Para onde levar o arquivo (${quantos} ${quantos === 1 ? "texto" : "textos"})</h2>
<div class="acoes saidas"><a class="botao" href="/painel/pacote/baixar?id=${esc(id)}" download>Baixar para este computador</a>
${nuvem ? `<form method="post" action="/painel/pacote/nuvem"><input type="hidden" name="id" value="${esc(id)}"><button class="leve">Guardar na nuvem (${esc(nuvem)})</button></form>` : ""}
${email ? `<form method="post" action="/painel/pacote/email"><input type="hidden" name="id" value="${esc(id)}"><button class="leve">Mandar para ${esc(email)}</button></form>` : ""}</div>
${!nuvem || !email ? `<p><small>${!nuvem ? "Para guardar na nuvem, ligue a sincronização. " : ""}${!email ? "Para mandar por e-mail, guarde o seu e-mail e ligue o envio em Meu perfil." : ""}</small></p>` : ""}
<p><small>As opções valem por 10 minutos. Depois, exporte de novo.</small></p>
<p><a href="/painel/pacote">Voltar</a></p>`,
    "ajustes",
  );
}
