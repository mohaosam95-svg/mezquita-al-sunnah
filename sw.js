const CACHE = "al-sunnah-shell-v3";
const FILES = ["./", "./index.html", "./manifest.json", "./icon.svg"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key =>
          key.startsWith("al-sunnah-shell-") && key !== CACHE
        ).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (
    url.origin !== scope.origin ||
    !url.pathname.startsWith(scope.pathname)
  ) return;

  const isPage = request.mode === "navigate" ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith("/");

  if (isPage) {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then(cached =>
          cached || caches.match("./index.html")
        ))
    );
  }
});


// AL-SUNNAH WEB PUSH HANDLERS

self.addEventListener("push", event => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      body: event.data ? event.data.text() : ""
    };
  }

  const title = data.title || "Mezquita Al-Sunnah";
  const options = {
    body: data.body || "Tienes una nueva notificación.",
    icon: "./icon.svg",
    badge: "./icon.svg",
    data: {
      url: data.url || "./"
    },
    tag: data.tag || "alsunnah-notification",
    renotify: true,
    silent: data.silent === true,
    vibrate: data.silent === true ? [] : [160, 80, 160]
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const scope = new URL(self.registration.scope);
  const requested = new URL(
    event.notification.data?.url || "./",
    scope
  );

  // Mantener la navegación dentro del alcance de la PWA, también en
  // GitHub Pages cuando la web se publica bajo /nombre-del-repositorio/.
  const targetUrl =
    requested.origin === scope.origin &&
    requested.pathname.startsWith(scope.pathname)
      ? requested.href
      : scope.href;

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(windowClients => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin)) {
          return client.navigate(targetUrl).then(() => client.focus());
        }
      }

      return clients.openWindow(targetUrl);
    })
  );
});
