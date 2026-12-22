// Os botões "Conectar OneDrive / Google Drive / Dropbox" (telas Trazer o meu diário e Sincronização).
// Abre a página de autorização do serviço numa aba, espera a permissão chegar e então envia o formulário.
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
for (const botao of document.querySelectorAll("[data-nuvem]"))
  botao.addEventListener("click", async () => {
    const form = botao.closest("form"),
      aviso = form.querySelector(".espera"),
      base = form.dataset.base,
      diz = (t) => (aviso.textContent = t);
    for (const c of form.querySelectorAll("input[required]")) if (!c.reportValidity()) return;
    const botoes = form.querySelectorAll("[data-nuvem]");
    botoes.forEach((b) => (b.disabled = true));
    const aba = window.open("about:blank", "_blank"); // aberta já no clique, para o navegador não bloquear
    diz(`Abrindo a página do ${botao.dataset.nome}...`);
    try {
      const r = await fetch(base + "/conectar", {
        method: "POST",
        body: new URLSearchParams({ servico: botao.dataset.nuvem }),
      }).then((x) => x.json());
      if (r.erro) throw new Error(r.erro);
      if (aba) aba.location = r.url;
      else window.open(r.url, "_blank");
      diz(
        `Na aba que abriu, entre na sua conta do ${botao.dataset.nome} e clique em Permitir. Depois, feche a aba e volte aqui.`,
      );
      for (let i = 0; i < 300; i++) {
        await espera(2000);
        const e = await fetch(base + "/espera").then(
          (x) => x.json(),
          () => ({}),
        );
        if (e.pronto) {
          diz("Conectado ✔ Trazendo o seu diário da nuvem. Pode levar alguns minutos: não feche esta janela.");
          form.querySelector("[name=servico]").value = botao.dataset.nuvem;
          return form.submit();
        }
        if (e.erro) throw new Error(e.erro);
      }
      throw new Error("Demorou demais. Tente de novo.");
    } catch (e) {
      aba?.close();
      diz(e.message || "O diário não respondeu. Tente de novo.");
      botoes.forEach((b) => (b.disabled = false));
    }
  });
