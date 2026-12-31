// AMBIENTE DE TESTE: não guarda páginas. Apenas entrega as fotos, vídeos e
// áudios enviados durante o teste, que ficam só neste navegador.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
const abrir = () => new Promise((ok, erro) => {
  const r = indexedDB.open("teste:midia", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("arquivos");
  r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
});
async function entregar(request, chave) {
  const db = await abrir();
  try {
    const blob = await new Promise((ok, erro) => {
      const r = db.transaction("arquivos").objectStore("arquivos").get(chave);
      r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error);
    });
    if (!blob) return new Response("", { status: 404 });
    const base = { "content-type": blob.type || "application/octet-stream", "accept-ranges": "bytes",
      "cache-control": "no-store", "access-control-allow-origin": "*" };
    const faixa = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
    if (!faixa) return new Response(blob, { headers: { ...base, "content-length": String(blob.size) } });
    const inicio = faixa[1] ? Number(faixa[1]) : Math.max(0, blob.size - Number(faixa[2]));
    const fim = faixa[1] && faixa[2] ? Math.min(Number(faixa[2]), blob.size - 1) : blob.size - 1;
    if (inicio > fim) return new Response("", { status: 416, headers: { "content-range": `bytes */${blob.size}` } });
    return new Response(blob.slice(inicio, fim + 1, blob.type), { status: 206, headers: { ...base,
      "content-length": String(fim - inicio + 1), "content-range": `bytes ${inicio}-${fim}/${blob.size}` } });
  } finally { db.close(); }
}
self.addEventListener("fetch", e => {
  const marca = "/__midia/", url = new URL(e.request.url);
  const i = url.pathname.indexOf(marca);
  if (url.origin === location.origin && i >= 0)
    e.respondWith(entregar(e.request, decodeURIComponent(url.pathname.slice(i + marca.length))));
});
