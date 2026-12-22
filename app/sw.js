// O aplicativo do diário: quando o computador do diário não responde, mostra um aviso em vez da tela de erro.
// As páginas do diário não ficam guardadas no aparelho: só o aviso e o ícone.
const GUARDA = "meudiario-app-1",
  AVISO = "/app/sem-ligacao.html";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(GUARDA).then((c) => c.addAll([AVISO, "/app/icone.svg"])));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n !== GUARDA).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate" || e.request.method !== "GET") return; // fotos, sons e o que se salva vão direto
  e.respondWith(fetch(e.request).catch(() => caches.match(AVISO)));
});
