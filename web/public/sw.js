const cacheName = "dayfolio-shell-v1";
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const c = await caches.open(cacheName);
      const page = await fetch("/", { cache: "reload" });
      if (!page.ok) throw Error();
      const html = await page.clone().text();
      await c.addAll([
        "/book.svg",
        "/192.png",
        "/512.png",
        "/manifest.webmanifest",
        ...Array.from(html.matchAll(/"(\/assets\/[^"]+)"/g), (m) => m[1]),
      ]);
      await c.put("/", page);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const r = e.request,
    u = new URL(r.url);
  if (
    r.method !== "GET" ||
    u.origin !== location.origin ||
    !(
      u.pathname === "/" ||
      u.pathname.startsWith("/assets/") ||
      ["/book.svg", "/manifest.webmanifest", "/192.png", "/512.png"].includes(
        u.pathname,
      )
    )
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(cacheName);
      try {
        const res = await fetch(r);
        if (res.ok) await c.put(r, res.clone());
        return res;
      } catch {
        return (await c.match(r)) || Response.error();
      }
    })(),
  );
});
