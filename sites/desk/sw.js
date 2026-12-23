// Keeps the page working where there is no signal, such as at the side of a road.
// The newest copy always comes first. The saved copy is used only when the network fails or is
// very slow, so nobody reads old rules by accident. Nothing a person types ever comes through here.
const KEEP = "sakring-3", WAIT = 5000, LARGE = /\/runtime\/(?!trusted-types)|\/data\/policies\//;
addEventListener("install", e => e.waitUntil((async () => { const c = await caches.open(KEEP), list = await (await fetch("offline.json", { cache: "no-cache" })).json(); await c.addAll(list); await skipWaiting(); })()));
addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== KEEP) await caches.delete(k); await clients.claim(); })()));
addEventListener("fetch", e => {
  const { request: r } = e, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin || LARGE.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(KEEP), net = fetch(r).then(async a => { if (a.ok && a.type === "basic") await c.put(r, a.clone()).catch(() => {}); return a; });
    e.waitUntil(net.catch(() => {}));
    const old = () => c.match(r.mode === "navigate" ? "./app" : r, { ignoreSearch: true });
    try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, WAIT))]); } catch { return (await old()) || net; }
  })());
});
