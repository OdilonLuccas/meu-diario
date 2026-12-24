// "Desfazer" depois de salvar um ajuste: guarda como estavam as escolhas que mudaram (só as de site.json) e, por um
// minuto, a próxima tela mostra um aviso com o botão que volta tudo como estava.
import { gravarDados, lerDados } from "./comum.js";

const PRAZO = 60_000;
let ultimo = null; // { pagina, antes: { chave: valor }, ausentes: [chaves], quando, mostrado }
let desfeito = false;

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Roda o salvar e anota o que ele mudou. pagina: para onde voltar depois de desfazer.
export async function comDesfazer(pagina, salvar) {
  const antes = await lerDados("site").catch(() => ({}));
  const r = await salvar();
  const depois = await lerDados("site").catch(() => ({}));
  const chaves = [...new Set([...Object.keys(antes), ...Object.keys(depois)])].filter(
    (k) => !igual(antes[k], depois[k]),
  );
  ultimo = chaves.length
    ? {
        pagina,
        antes: Object.fromEntries(chaves.filter((k) => k in antes).map((k) => [k, antes[k]])),
        ausentes: chaves.filter((k) => !(k in antes)),
        quando: Date.now(),
        mostrado: false,
      }
    : null;
  return r;
}

// Volta as escolhas; devolve a página de onde veio (ou "" se não havia o que desfazer)
export async function desfazer() {
  if (!ultimo || Date.now() - ultimo.quando > PRAZO * 3) return "";
  const site = await lerDados("site");
  Object.assign(site, ultimo.antes);
  for (const k of ultimo.ausentes) delete site[k];
  await gravarDados("site", site);
  const pagina = ultimo.pagina;
  ultimo = null;
  desfeito = true;
  return pagina;
}

// O aviso, uma vez só, na tela logo depois de salvar (ou de desfazer)
export function avisoDesfazer() {
  if (desfeito) {
    desfeito = false;
    return `<div class="aviso-desfazer" role="status"><span>Pronto, voltou como estava.</span></div>`;
  }
  if (!ultimo || ultimo.mostrado || Date.now() - ultimo.quando > PRAZO) return "";
  ultimo.mostrado = true;
  return `<form class="aviso-desfazer" role="status" method="post" action="/painel/desfazer-ajuste"><span>Salvo.</span><button>Desfazer</button></form>
<script>setTimeout(() => document.querySelector(".aviso-desfazer")?.classList.add("sumindo"), ${PRAZO - 5000});</script>`;
}
