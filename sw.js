/* Depor Lifestyle · web iPhone: offline tras la primera carga.
   Al publicar una versión nueva, subir CACHE y la app se actualiza
   sola en la siguiente apertura con conexión. */
const CACHE = "depor-lifestyle-web-v1.62-1";
const ARCHIVOS = ["./", "index.html", "manifest.webmanifest",
  "intro.mp4", "intro.mp3", "ambiente.mp3",
  "icon-180.png", "icon-192.png", "icon-512.png",
  "icon-maskable-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(ARCHIVOS))
    .then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((claves) => Promise.all(
      claves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // datos.json siempre a red: la app guarda su copia offline.
  if (url.pathname.endsWith("/datos.json")) return;
  // La Comunidad (Firebase: gstatic, auth y Firestore) siempre a red:
  // el service worker nunca cachea sus respuestas.
  if (url.hostname.endsWith("gstatic.com")
      || url.hostname.endsWith("googleapis.com")
      || url.hostname.endsWith("firebaseapp.com")) return;
  // Solo la propia app va a caché; futbolme/decapi/etc. siempre a red.
  if (e.request.method !== "GET" || url.origin !== self.location.origin)
    return;
  if (e.request.mode === "navigate") {
    // Red primero para coger la versión nueva; sin conexión, la guardada.
    e.respondWith(fetch(e.request)
      .then((r) => {
        const copia = r.clone();
        caches.open(CACHE).then((c) => c.put("index.html", copia));
        return r;
      })
      .catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true })
    .then((guardada) => guardada || fetch(e.request).then((r) => {
      const copia = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copia));
      return r;
    })));
});
