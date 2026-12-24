// Ajustes > Trancar o aplicativo (só no celular): pedir a digital ou o PIN do celular para abrir o diário.
// Quem guarda a escolha e mostra a trava é o próprio aplicativo (Principal.java); a página só conversa com ele.
import { casca } from "./telas.js";

export async function paginaTrava() {
  return casca(
    "Trancar o aplicativo",
    `<p><a href="/painel/ajustes">← Todos os ajustes</a></p><h1>Trancar o aplicativo</h1>
<section class="ficha cartao"><p>Com a trava ligada, o diário pede a sua digital (ou o PIN, o padrão ou a senha do celular) quando abre e quando você volta depois de mais de um minuto fora. Na lista de aplicativos abertos, a tela do diário também fica escondida.</p>
<p id="estado-trava" role="status">Conferindo…</p>
<div class="acoes"><button type="button" id="mudar-trava" hidden></button></div></section>
<script>
(() => {
  const diz = document.getElementById("estado-trava"), botao = document.getElementById("mudar-trava");
  const FRASES = {
    ligada: ["A trava está ligada.", "Tirar a trava"],
    desligada: ["A trava está desligada.", "Ligar a trava"],
    "sem-bloqueio": ["Para usar a trava, primeiro coloque uma digital, um PIN ou uma senha no celular (nas configurações do Android, em Segurança). Depois volte aqui.", ""],
  };
  const mostra = (e) => {
    const [frase, acao] = FRASES[e] || FRASES["sem-bloqueio"];
    diz.textContent = frase;
    botao.hidden = !acao;
    botao.textContent = acao;
    botao.dataset.liga = e === "desligada" ? "1" : "";
    botao.disabled = false;
  };
  if (!window.MeuDiarioApp || typeof MeuDiarioApp.trava !== "function") {
    diz.textContent = "A trava só existe no aplicativo do celular.";
    return;
  }
  window.aoMudarTrava = mostra;
  mostra(MeuDiarioApp.trava());
  botao.onclick = () => {
    botao.disabled = true;
    MeuDiarioApp.mudarTrava(!!botao.dataset.liga);
  };
})();
</script>`,
    "ajustes",
  );
}
