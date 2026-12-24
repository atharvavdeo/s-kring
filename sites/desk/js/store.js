// Keeps one case in this browser, only when the person asks for it. It is locked with a key
// that never leaves the browser, so the file on disk cannot be read by itself. Anyone who can
// open this browser can still open the case, and the page says so.
const open = () => new Promise((ok, fail) => { const r = indexedDB.open("sakring", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
async function run(mode, work) {
  const db = await open();
  try { return await new Promise((ok, fail) => { const t = db.transaction("kv", mode), q = work(t.objectStore("kv")); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => fail(t.error); }); } finally { db.close(); }
}
const FILE = "file:";
async function lock(bytes) {
  let key = await run("readonly", s => s.get("key"));
  if (!key) { key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); await run("readwrite", s => s.put(key, "key")); }
  const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv, data: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes) };
}
export const store = {
  async save(value) { const box = await lock(new TextEncoder().encode(JSON.stringify(value))); await run("readwrite", s => s.put(box, "case")); },
  // Pictures and PDFs, each locked in the same way under its own name.
  async saveFile(id, blob) { const box = await lock(await blob.arrayBuffer()); await run("readwrite", s => s.put({ ...box, type: blob.type }, FILE + id)); },
  async loadFile(id) { const key = await run("readonly", s => s.get("key")), box = await run("readonly", s => s.get(FILE + id)); return key && box ? new Blob([await crypto.subtle.decrypt({ name: "AES-GCM", iv: box.iv }, key, box.data)], { type: box.type }) : null; },
  async keepOnly(ids) { for (const k of await run("readonly", s => s.getAllKeys()) || []) if (String(k).startsWith(FILE) && !ids.has(k.slice(FILE.length))) await run("readwrite", s => s.delete(k)); },
  async load() {
    const key = await run("readonly", s => s.get("key")), box = await run("readonly", s => s.get("case"));
    return key && box ? JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: box.iv }, key, box.data))) : null;
  },
  clear: () => run("readwrite", s => s.clear()),
};
