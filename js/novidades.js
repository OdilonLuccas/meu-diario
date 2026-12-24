// A janela das Novidades: depois de atualizar (o que mudou, uma vez) e no aviso de versão nova (o que vem por aí).
const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;

function janela(titulo, html, botao, aoFechar) {
  const d = document.createElement("dialog");
  d.className = "janela-novidades";
  d.setAttribute("aria-labelledby", "titulo-novidades");
  d.innerHTML = `<div class="rolar"><p class="linha">Novidades</p><h1 id="titulo-novidades"></h1>${html}</div><footer><a href="/blog/novidades/">Ver todas as Novidades</a><button type="button" class="fechar-novidades"></button></footer>`;
  d.querySelector("h1").textContent = titulo;
  d.querySelector(".fechar-novidades").textContent = botao;
  // quem prefere menos movimento: as animações ficam paradas, com o botão de tocar
  if (parado)
    for (const v of d.querySelectorAll("video")) {
      v.removeAttribute("autoplay");
      v.controls = true;
    }
  const fecha = () => {
    d.close();
    d.remove();
    aoFechar?.();
  };
  d.querySelector(".fechar-novidades").addEventListener("click", fecha);
  d.addEventListener("cancel", (e) => (e.preventDefault(), fecha()));
  document.body.append(d);
  d.showModal();
  for (const v of d.querySelectorAll("video[autoplay]")) v.play().catch(() => {});
}

// Depois de atualizar: as Novidades das versões novas (vêm da página Novidades, montada com o programa)
export async function depoisDeAtualizar(versoes) {
  const r = await fetch("/blog/novidades/").catch(() => null);
  const marcar = () => fetch("/painel/novidades/vista", { method: "POST" }).catch(() => {});
  if (!r?.ok) return marcar();
  const doc = new DOMParser().parseFromString(await r.text(), "text/html");
  const artigos = [...doc.querySelectorAll("article.novidade")].filter((a) => versoes.includes(a.dataset.versao));
  if (!artigos.length) return marcar();
  for (const img of doc.querySelectorAll("img, video")) img.setAttribute("src", img.src); // endereços completos
  const titulo = `O Meu Diário foi atualizado para a versão ${versoes[0]}`;
  janela(titulo, artigos.map((a) => a.outerHTML).join(""), "Começar a usar", marcar);
}

// No aviso de versão nova: o que vem nela (guardado pelo diário quando achou a versão)
export async function daProxima(versao, rotulo) {
  const r = await fetch("/painel/novidades/proxima.json?versao=" + encodeURIComponent(versao)).catch(() => null);
  const n = r?.ok && (await r.json());
  if (!n?.html) return (location.href = "/painel/versoes");
  janela(`O que vem na versão ${rotulo}`, n.html, "Fechar");
}
