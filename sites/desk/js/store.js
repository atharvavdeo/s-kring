// Keeps one case in this browser, only when the person asks for it. It is locked with a key
// that never leaves the browser, so the file on disk cannot be read by itself. Anyone who can
// open this browser can still open the case, and the page says so.
const open = () => new Promise((ok, fail) => { const r = indexedDB.open("sakring", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
async function run(mode, work) {
  const db = await open();
  try { return await new Promise((ok, fail) => { const t = db.transaction("kv", mode), q = work(t.objectStore("kv")); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => fail(t.error); }); } finally { db.close(); }
}
export const store = {
  async save(value) {
    let key = await run("readonly", s => s.get("key"));
    if (!key) { key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); await run("readwrite", s => s.put(key, "key")); }
    const iv = crypto.getRandomValues(new Uint8Array(12)), data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(value)));
    await run("readwrite", s => s.put({ iv, data }, "case"));
  },
  async load() {
    const key = await run("readonly", s => s.get("key")), box = await run("readonly", s => s.get("case"));
    return key && box ? JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: box.iv }, key, box.data))) : null;
  },
  clear: () => run("readwrite", s => s.clear()),
};
