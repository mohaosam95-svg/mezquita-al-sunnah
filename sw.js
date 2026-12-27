const CACHE = "masjid-al-sunnah-shell-v147";
const FILES = [
  "./",
  "./index.html",
  "./estadisticas-privadas.html",
  "./panel-estadisticas.js?v=20261220-push-dashboard1",
  "./pwa-install.js?v=20261219-install4",
  "./first-run-setup.js?v=20261220-guided3",
  "./manifest.json?v=20261220-brand7",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./logo-alsunnah.svg",
  "./logo-alsunnah.jpg",
  "./tabla-mensual.html",
  "./splash-icon.svg",
  "./logo-alsunnah.svg",
  "./mejoras-golden.js?v=20261220-tasbih-mobile1",
  "./auth-mezquita.js?v=20261227-member-roles-badge-detail1",
  "./drive-pool-client.js?v=20261219-pool1",
  "./member-search.js?v=20261227-owner-guard1",
  "./adhkar-flow.js?v=20261218-flow4",
  "./comunidad-foro.js?v=20261220-member-titles2",
  "./recitadores.js?v=20261227-reciter-assign1",
  "./visitas-gps.js?v=20261220-guided1",
  "./podios-sincronizados.js?v=20261218-notification-confirm1",
  "./integracion-total.js?v=20261218-audit1",
  "./actualizacion-integral-alsunnah.js?v=20261227-reciter-section1",
  "./traducciones-extra.js?v=20261220-language3",
  "./community-members.js?v=20261227-member-badges1",
  "./dynamic-translation.js?v=20261220-autotranslate5",
  "./cargando-global.js?v=20261218-loader1",
  "./podios-vistas.js?v=20261220-member-profile2",
  "./quran-vector-engine.bundle.js",
  "./quran-mushaf.js?v=20261219-reader3",
  "./quran-mushaf-interacciones.js?v=20261219-audio2",
  "./quran-mushaf-enhancements.js?v=20261219-audio2",
  "./admin-herramientas.js?v=20261227-account-edit-auto1",
  "./admin-audit-control.js?v=20261218-audit-control1",
  "./roles-insignias.js?v=20261227-member-roles-badge-detail1",
  "",
  "./ajustes-categorias-v2.js?v=20261220-fullscreen-settings1",
  "./push-client.js?v=20261220-push-guided3",
  "./prayer-notification-settings.js?v=20261219-adhanvoices2",
  "./adhan-audio.js?v=20261219-nativebutton1",
  "./prayer-options-ui.js?v=20261218-after20-question1",
  "./adhkar-preferences.js?v=20261218-layout2",
  "./comunidad-contenido.js?v=20261220-member-titles2",
  "./community-polls.js?v=20261218-poll-attachments1",
  "./notification-preferences.js?v=20261219-accents1",
  "./settings-switches.js?v=20261218-ios1"
];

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
          (key.startsWith("masjid-al-sunnah-shell-") || key.startsWith("al-sunnah-shell-")) && key !== CACHE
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
    return;
  }

  const isStaticAsset = /\.(?:js|css|svg|json|png|webp|woff2?)$/i.test(url.pathname);
  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        });
      })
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

  const title = data.title || "Masjid Al-Sunnah";
  const options = {
    body: data.body || "Tienes una nueva notificación.",
    icon: "./logo-alsunnah.svg",
    badge: "./logo-alsunnah.svg",
    data: {
      url: data.url || "./"
    },
    tag: data.tag || "alsunnah-notification",
    renotify: false,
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
