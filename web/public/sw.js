// Cache Storage is shared by the entire origin, including other Dayfolio mounts.
const home = new URL(self.registration.scope);
const cacheName = "dayfolio-shell-v2:" + home.pathname;
const assets = new URL("assets/", home).href;
const icons = ["book.svg", "192.png", "512.png", "manifest.webmanifest"].map(
  (name) => new URL(name, home).href,
);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const page = await fetch(home, { cache: "reload", redirect: "error" });
      if (!page.ok) throw Error("Cannot load Dayfolio");
      const html = await page.clone().text();
      const files = Array.from(
        html.matchAll(/(?:src|href)="([^"]+)"/g),
        (match) => new URL(match[1], home).href,
      ).filter((url) => url.startsWith(assets));
      if (!files.length) throw Error("Dayfolio assets missing");
      const cache = await caches.open(cacheName);
      await cache.addAll(
        [...new Set([...icons, ...files])].map(
          (url) => new Request(url, { redirect: "error" }),
        ),
      );
      await cache.put(home.href, page);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      if (home.pathname === "/") await caches.delete("dayfolio-shell-v1");
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  const entry = url.origin === home.origin && url.pathname === home.pathname;
  if (
    request.method !== "GET" ||
    !(entry || request.url.startsWith(assets) || icons.includes(request.url))
  ) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const key = entry ? home.href : request;
      let response;
      try {
        response = await fetch(request);
      } catch {
        return (await cache.match(key)) || Response.error();
      }
      // An expired gateway session may redirect to the portal's login page.
      if (response.status === 200 && !response.redirected && (!entry || !url.search)) {
        await cache.put(key, response.clone()).catch(() => {});
      }
      return response;
    })(),
  );
});
