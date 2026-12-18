const version = "lightcone-v1";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches.open(version).then(async (cache) => {
      const response = await fetch("/");
      const html = await response.clone().text();
      await cache.addAll(
        [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)]
          .map((m) => m[1])
          .concat(
            [
              "earth_clouds",
              "earth_daymap",
              "mars",
              "mercury",
              "moon",
              "jupiter",
              "saturn",
              "uranus",
              "neptune",
              "sun",
              "venus_atmosphere",
            ].map((n) => "/" + n + ".jpg"),
          ),
      );
      await cache.put("/", response);
    }),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method === "GET" &&
    new URL(e.request.url).origin === location.origin
  )
    e.respondWith(
      fetch(e.request)
        .then(async (res) => {
          if (res.ok) {
            const cache = await caches.open(version);
            await cache.put(e.request, res.clone());
          }
          return res;
        })
        .catch(() => caches.match(e.request)),
    );
});
