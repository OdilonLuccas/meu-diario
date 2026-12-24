// Dicas discretas no canto da tela: aparecem por alguns segundos, uma de cada vez, e somem sozinhas.
// Clicar leva ao trecho do manual que ensina aquilo. O × esconde as dicas de vez (o Manual tem como trazer de volta).
const DICAS = [
  ["Uma frase em Como foi hoje já guarda o seu dia.", "como-foi-hoje"],
  ["O que você apaga vai para a Lixeira e volta com um clique.", "apaguei-sem-querer"],
  ["Buscar acha qualquer coisa que você guardou.", "buscar"],
  ["A Retrospectiva junta o que aconteceu em cada mês.", "retrospectiva"],
  ["Em Ajustes › Cores e letras você troca o tema, as cores e a letra.", "cores-e-letras"],
  ["A Sincronização deixa o diário igual em outro computador.", "sincronização-entre-computadores"],
  ["Esqueceu a senha? Um código chega no seu e-mail.", "perfis"],
  ["Na Discoteca, o som continua ao mudar de página.", "discoteca"],
  ["Rascunhos guardam o que ainda não está pronto.", "escrever-um-texto"],
  ["Nas Metas você cria o que quiser acompanhar: livros, dias escrevendo, km, etapas de um curso.", "metas"],
  ["Na Web, guarde links e separe por site.", "web"],
  ["Página parecendo antiga? Aperte Ctrl + F5.", "algo-deu-errado"],
];
const FECHADAS = "dicas-fechadas",
  VEZ = "dicas-vez";
const MOSTRA = 9000, // tempo na tela
  ESPERA = 30000; // entre uma dica e outra

// Nas telas de escrever e de ajustes: só os avisos e o "sair sozinho", sem dicas.
const SO_AVISOS = document.currentScript?.hasAttribute("data-so-avisos"),
  // quando mostrar dicas (Ajustes > Aparência): "sempre", "abrir" (uma ao abrir o diário) ou "nunca"
  MODO_DICAS = document.currentScript?.dataset.dicas || "sempre";

// Sair sozinho (Meu perfil): sem mexer na página por esse tempo, o diário fecha. Vale entre abas:
// a última vez que alguém mexeu fica no localStorage. Música tocando conta como uso.
const minutos = Number((document.cookie.match(/(?:^|; )inativo=(\d+)/) || [])[1]) || 0;
if (minutos > 0) {
  const USO = "ultimo-uso",
    marca = () => localStorage.setItem(USO, String(Date.now()));
  let ultimaMarca = 0;
  for (const ev of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"])
    addEventListener(
      ev,
      () => {
        if (Date.now() - ultimaMarca > 5000) (marca(), (ultimaMarca = Date.now()));
      },
      { passive: true, capture: true },
    );
  marca();
  setInterval(() => {
    const tocando = [...document.querySelectorAll("audio, video")].some((m) => !m.paused);
    if (tocando) return marca();
    if (Date.now() - Number(localStorage.getItem(USO) || 0) < minutos * 60_000) return;
    fetch("/sair", { method: "POST" })
      .catch(() => {})
      .finally(() => location.replace("/entrar?ir=" + encodeURIComponent(location.pathname)));
  }, 20_000);
}

// Avisos que pedem atenção (a sincronia falhou, há versão nova): ficam até a pessoa agir ou fechar.
// O × fecha só até a próxima vez que o diário abrir.
const aviso = (html) => {
  const caixa = document.createElement("aside");
  caixa.className = "dica aviso-canto aparece";
  caixa.setAttribute("role", "status");
  caixa.innerHTML = html + '<button type="button" aria-label="Fechar o aviso">×</button>';
  caixa.querySelector("button").addEventListener("click", () => {
    sessionStorage.setItem("aviso-fechado:" + html, "sim");
    caixa.remove();
  });
  if (!sessionStorage.getItem("aviso-fechado:" + html)) document.body.append(caixa);
  return !!caixa.isConnected;
};
let temAviso = false;
if (window.self === window.top && location.pathname !== "/painel/atualizar")
  fetch("/painel/avisos", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .then((a) => {
      const at = a.atualizacao,
        rot = at && /^[\d.]+[WA]?$/.test(at.rotulo) && /^[\d.]+$/.test(at.versao) && at.rotulo;
      // depois de atualizar: o que mudou, numa janela, uma vez
      if (
        Array.isArray(a.novidades) &&
        a.novidades.length &&
        !/^\/(blog\/novidades|painel\/comecar)/.test(location.pathname)
      )
        import("./novidades.js").then((m) => m.depoisDeAtualizar(a.novidades));
      else if (rot) {
        const ver = at.novidades ? '<button type="button" class="leve ver-novidades">Ver o que mudou</button>' : "";
        temAviso = aviso(
          /A$/.test(rot)
            ? `<div class="aviso-versao"><span>${at.pronta ? "A versão " + rot + " do Meu Diário está pronta." : "Saiu a versão " + rot + " do Meu Diário."}</span><span class="acoes-aviso">${ver}<a class="botao atualizar" href="/painel/versoes">Atualizar</a></span></div>`
            : `<form method="post" action="/painel/atualizar" class="aviso-versao"><span>A versão ${rot} do Meu Diário está pronta.</span><span class="acoes-aviso">${ver}<button class="atualizar">Atualizar agora</button></span></form>`,
        );
        document
          .querySelector(".aviso-canto .ver-novidades")
          ?.addEventListener("click", () => import("./novidades.js").then((m) => m.daProxima(at.versao, rot)));
      } else if (
        a.relatorio &&
        /^\d{4}-\d{2}$/.test(a.relatorio) &&
        localStorage.getItem("relatorio-visto") !== a.relatorio &&
        location.pathname !== "/painel/relatorio"
      )
        temAviso = aviso(
          '<a href="/painel/relatorio?mes=' +
            a.relatorio +
            '">O seu relatório do mês que passou está pronto. Clique para ver.</a>',
        );
      else if (a.sincronia && location.pathname !== "/painel/sincronia")
        temAviso = aviso(
          '<a href="/painel/sincronia">A sincronização não está funcionando. Clique para ver o motivo.</a>',
        );
    })
    .catch(() => {});

localStorage.removeItem(FECHADAS); // antes o × desligava para sempre; agora quem decide é o ajuste
const VISTA = "dica-vista"; // sessionStorage: no modo "abrir", a dica desta vez já apareceu
if (
  !SO_AVISOS &&
  window.self === window.top &&
  sessionStorage.getItem(FECHADAS) !== "sim" &&
  (MODO_DICAS === "sempre" || (MODO_DICAS === "abrir" && !sessionStorage.getItem(VISTA)))
) {
  const caixa = document.createElement("aside");
  caixa.className = "dica";
  caixa.setAttribute("aria-label", "Dica");
  caixa.innerHTML =
    '<a href=""></a><a class="dica-ajuste" href="/painel/aparencia#dicas" title="Escolher quando as dicas aparecem">Ajustar</a><button type="button" aria-label="Fechar as dicas por agora">×</button>';
  const link = caixa.querySelector("a");
  caixa.querySelector("button").addEventListener("click", () => {
    sessionStorage.setItem(FECHADAS, "sim"); // só desta vez; para sempre é em Ajustes > Cores e letras
    caixa.remove();
  });
  caixa.hidden = true;
  document.body.append(caixa);
  let vez = Number(localStorage.getItem(VEZ)) || Math.floor(Math.random() * DICAS.length);
  const proxima = () => {
    if (temAviso) return setTimeout(proxima, ESPERA); // um aviso de cada vez no canto
    if (MODO_DICAS === "abrir") sessionStorage.setItem(VISTA, "sim");
    const [texto, trecho] = DICAS[vez % DICAS.length];
    localStorage.setItem(VEZ, String(++vez % DICAS.length));
    link.textContent = "Dica: " + texto;
    link.href = "/painel/manual?parte=1#" + encodeURIComponent(trecho);
    caixa.hidden = false;
    requestAnimationFrame(() => caixa.classList.add("aparece"));
    setTimeout(() => {
      if (caixa.matches(":hover, :focus-within")) return setTimeout(esconde, MOSTRA); // lendo: espera mais
      esconde();
    }, MOSTRA);
  };
  const esconde = () => {
    caixa.classList.remove("aparece");
    setTimeout(() => (caixa.hidden = true), 400);
    if (MODO_DICAS === "sempre") setTimeout(proxima, ESPERA);
  };
  setTimeout(proxima, MODO_DICAS === "abrir" ? 3000 : 6000);
}
