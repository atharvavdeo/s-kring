// The person's own pictures and PDFs, beside the paper they belong to. They stay on this device. The assistant never
// sees them. A photo is made smaller first, which also removes the place and time hidden inside it.
import { store } from "./store.js";

const make = (tag, props = {}, ...children) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k === "on") e.addEventListener("click", v); else if (k in e) e[k] = v; else e.setAttribute(k, v); } e.append(...children.filter(Boolean)); return e; };
const button = (words, on, className = "") => make("button", { type: "button", className, textContent: words, on });
const no = reason => ({ ok: false, reason });
const MAX = 40, LONG = 2000, PDF_MB = 15, PAGES = 12;
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const paint = (source, w, h, long) => { const k = Math.min(1, long / Math.max(w, h)), c = sheet(w * k, h * k), x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(source, 0, 0, c.width, c.height); return c; };
const jpeg = (c, q) => new Promise(ok => c.toBlob(ok, "image/jpeg", q));
// Is the picture too dark, or blurred? Counted on a small grey copy: sharp edges make big steps between neighbours.
export const LOOKS = Object.freeze({ dark: "Added. This picture looks dark. Take it again in better light if you can.", blurred: "Added. This picture looks blurred. Take it again if you cannot read it." });
export function looksOf(p, w, h) {
  const g = new Float32Array(w * h); let sum = 0; for (let i = 0; i < g.length; i++) sum += g[i] = .3 * p[i * 4] + .59 * p[i * 4 + 1] + .11 * p[i * 4 + 2];
  if (sum / g.length < 45) return "dark"; let n = 0, a = 0, b = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, v = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; n++; a += v; b += v * v; }
  return n && b / n - (a / n) ** 2 < 28 ? "blurred" : null;
}
const looks = c => { const s = paint(c, c.width, c.height, 640); return looksOf(s.getContext("2d").getImageData(0, 0, s.width, s.height).data, s.width, s.height); };
const openPdf = async bytes => { globalThis.pdfjsWorker ||= await import("../pdf/read-work.js"); const { getDocument } = await import("../pdf/read.js"); return getDocument({ data: bytes, isEvalSupported: false, useSystemFonts: true, disableFontFace: true, verbosity: 0 }).promise; };
const drawPage = async (doc, n, long) => { const p = await doc.getPage(n), v = p.getViewport({ scale: 1 }), scale = long / Math.max(v.width, v.height), c = sheet(v.width * scale, v.height * scale); await p.render({ canvas: c, viewport: p.getViewport({ scale }) }).promise; return c; };

export class Files {
  constructor(desk, { names = () => [] } = {}) { this.desk = desk; this.names = names; this.blobs = new Map(); desk.box = this; }

  // ---- the box behind the case: everything here is kept, or forgotten, together with it
  async blob(id) { if (!this.blobs.has(id)) { const b = await store.loadFile(id).catch(() => null); if (b) this.blobs.set(id, b); } return this.blobs.get(id) || null; }
  async keep() { for (const [id, b] of this.blobs) await store.saveFile(id, b); }
  async hold() { for (const f of this.desk.files) await this.blob(f.id); }
  forget() { const used = new Set(this.desk.files.map(f => f.id)); for (const id of [...this.blobs.keys()]) if (!used.has(id)) this.blobs.delete(id); if (this.desk.keep) store.keepOnly(used).catch(() => {}); }

  // ---- adding one
  async add(file, { paper = null, cover = null, who = null, shot = null } = {}) {
    if (this.desk.files.length >= MAX) return no(`This case already holds ${MAX} files. Remove one first.`);
    if (!file?.size) return no("This file is empty.");
    const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer()), pdf = /%PDF-/.test(String.fromCharCode(...head)); let blob, small, pages = 1, look = null;
    if (pdf) {
      if (file.size > PDF_MB * 1024 * 1024) return no(`This PDF is larger than ${PDF_MB} MB. Please use a smaller one.`);
      let doc; try { doc = await openPdf(new Uint8Array(await file.arrayBuffer())); pages = doc.numPages; small = await drawPage(doc, 1, 420); } catch (e) { return no(/password/i.test(`${e?.name} ${e?.message}`) ? "This PDF needs a password. Open it, print it to a new PDF, and add that one." : "This PDF could not be read. It may be damaged."); } finally { await doc?.loadingTask?.destroy?.(); }
      blob = new Blob([await file.arrayBuffer()], { type: "application/pdf" });
    } else {
      let image; try { image = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { return no(/heic|heif/i.test(`${file.type} ${file.name}`) ? "This browser cannot open HEIC photos. Take a screenshot of the photo and add that." : "This is not a PDF or a photo that can be read here."); }
      const c = paint(image, image.width, image.height, LONG); blob = await jpeg(c, .86); small = paint(c, c.width, c.height, 420); look = looks(c); image.close();
    }
    const f = { id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: String(file.name || "").slice(0, 80), pdf, pages, paper, cover, ...(who && { who }), ...(shot && { shot }), small: small.toDataURL("image/jpeg", .7), on: this.desk.today };
    this.blobs.set(f.id, blob); let kept = true; if (this.desk.keep) try { await store.saveFile(f.id, blob); } catch { kept = false; }
    this.desk.addFile(f); return { ok: true, file: f, kept, look };
  }
  // Opens the device's own chooser. On a phone that offers the camera too.
  pick({ camera = false, ...more } = {}, tell = () => {}) {
    const i = make("input", { type: "file", accept: camera ? "image/*" : "image/*,application/pdf,.pdf", multiple: true, hidden: true }); document.body.append(i);
    i.addEventListener("cancel", () => i.remove());
    i.addEventListener("change", async () => { const list = [...i.files]; i.remove(); if (list.length) tell("Adding it…"); let last = ""; for (const f of list) { const r = await this.add(f, more).catch(() => no("This file could not be added.")); last = !r.ok ? r.reason : r.kept ? r.look ? LOOKS[r.look] : last : "This device has no room to keep the file. It stays until you close this page."; if (!r.ok) break; } tell(last); });
    i.click();
  }

  // ---- looking at one
  async show(id) {
    const f = this.desk.files.find(x => x.id === id); if (!f) return;
    this.box?.remove(); const names = this.names(), view = make("div", { className: "sheet", tabIndex: 0, role: "group", "aria-label": "The paper" }), status = make("p", { role: "status", textContent: "Opening it…" });
    const what = make("select", { id: "file-what" }, make("option", { value: "", textContent: "Something else" }), ...names.map(n => make("option", { value: n.id, textContent: n.name }))); what.value = f.paper || "";
    what.addEventListener("change", () => this.desk.moveFile(id, what.value));
    const blob = await this.blob(id), url = blob && URL.createObjectURL(blob), box = this.box = make("dialog", { className: "letter viewer", "aria-labelledby": "file-heading" },
      make("h2", { id: "file-heading", tabIndex: -1, className: f.name ? "said" : "", textContent: f.name || "Photo" }), f.cover ? null : make("p", { className: "what-is" }, make("label", { htmlFor: "file-what", textContent: "What is it?" }), what), view, status,
      make("p", { className: "row" }, button("Close", () => box.close()), blob && this.share && button("Share", () => { box.close(); this.share.open({ title: "Share this paper", file: async () => new File([blob], (f.name.replace(/\.\w+$/, "") || "paper") + (f.pdf ? ".pdf" : ".jpg"), { type: f.pdf ? "application/pdf" : "image/jpeg" }) }); }, "quiet"), url && button("Save a copy", () => make("a", { href: url, download: f.name.replace(/\.\w+$/, "") + (f.pdf ? ".pdf" : ".jpg") }).click(), "quiet"), f.cover ? null : button("Remove", () => { box.close(); this.desk.dropFile(id); }, "quiet")));
    document.body.append(box); box.addEventListener("close", () => { if (url) URL.revokeObjectURL(url); box.remove(); }); box.showModal(); box.querySelector("h2").focus();
    if (!blob) return void (status.textContent = "This file is no longer on this device. Add it again.");
    if (!f.pdf) { view.append(make("img", { src: url, alt: names.find(n => n.id === f.paper)?.name || f.name || "Photo" })); return void (status.textContent = ""); }
    try { const doc = await openPdf(new Uint8Array(await blob.arrayBuffer())); for (let n = 1; n <= Math.min(doc.numPages, PAGES) && box.open; n++) view.append(await drawPage(doc, n, 1500)); status.textContent = doc.numPages > PAGES ? `Showing the first ${PAGES} pages. Save a copy to see the rest.` : ""; await doc.loadingTask?.destroy?.(); } catch { status.textContent = "This PDF could not be shown here. Save a copy to open it."; }
  }
}
