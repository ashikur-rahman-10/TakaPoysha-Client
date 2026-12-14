// TakaPoysha service worker: keeps the app shell so the app opens offline.
// API calls (other origin) are never cached: money data must always come fresh from the server.
const VERSION = "v2";
const SHELL = `takapoysha-shell-${VERSION}`;
const ASSETS = `takapoysha-assets-${VERSION}`;

self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(SHELL).then((c) => c.addAll(["/", "/manifest.webmanifest", "/favicon.svg", "/icon-192.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((k) => ![SHELL, ASSETS].includes(k)).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const req = event.request;
    const url = new URL(req.url);
    if (req.method !== "GET" || url.origin !== self.location.origin) return; // API, Firebase, fonts: browser handles

    // page navigation: network first, the cached shell when offline
    if (req.mode === "navigate") {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    const copy = res.clone();
                    caches.open(SHELL).then((c) => c.put("/", copy));
                    return res;
                })
                .catch(() => caches.match("/").then((r) => r || new Response("Offline", { status: 503 })))
        );
        return;
    }

    // built files have a hash in the name: cache first
    event.respondWith(
        caches.match(req).then(
            (hit) =>
                hit ||
                fetch(req).then((res) => {
                    if (res.ok) {
                        const copy = res.clone();
                        caches.open(ASSETS).then((c) => c.put(req, copy));
                    }
                    return res;
                })
        )
    );
});
