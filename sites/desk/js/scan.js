// Turns a file into words with a place on the page. A PDF with real text is read as it is. A scan or a photo
// goes through a reader that runs on this device. The file never leaves the browser.
import { trustedScriptUrl } from "../runtime/trusted-types.js";

const MAX_PAGES = 12, MAX_SCANS = 4;
let worker, count = 0;
const jobs = new Map();
function start() {
  if (worker) return worker;
  worker = new Worker(trustedScriptUrl(new URL("../ocr/worker.js", import.meta.url).href));
  worker.onmessage = ({ data }) => { const j = jobs.get(data.id); jobs.delete(data.id); if (!j) return; if (data.error) j.fail(new Error(data.error)); else j.ok(data.words); };
  worker.onerror = () => { for (const j of jobs.values()) j.fail(new Error("the reader did not start")); jobs.clear(); worker = null; }; return worker;
}
const recognise = async (canvas, mode) => { const picture = await (await new Promise(ok => canvas.toBlob(ok, "image/png"))).arrayBuffer(), id = ++count; return new Promise((ok, fail) => { jobs.set(id, { ok, fail }); start().postMessage({ id, picture, mode }, [picture]); }); };
// Frees the memory once nobody is reading.
export function rest() { if (!jobs.size) { worker?.terminate(); worker = null; } }

const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
function sized(source, w, h, long, turn = 0) {
  const k = long / Math.max(w, h), side = turn % 180 !== 0, c = sheet((side ? h : w) * k, (side ? w : h) * k), x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.translate(c.width / 2, c.height / 2); x.rotate(turn * Math.PI / 180); x.imageSmoothingQuality = "high"; x.drawImage(source, -w * k / 2, -h * k / 2, w * k, h * k); return c;
}
// Takes out shadows and yellow light: each spot is compared with the paper around it.
function clean(c) {
  const small = sheet(Math.max(8, c.width / 28), Math.max(8, c.height / 28)), s = small.getContext("2d"); s.filter = "blur(2px)"; s.drawImage(c, 0, 0, small.width, small.height);
  const light = sheet(c.width, c.height), l = light.getContext("2d", { willReadFrequently: true }); l.imageSmoothingQuality = "high"; l.drawImage(small, 0, 0, c.width, c.height);
  const x = c.getContext("2d"), a = x.getImageData(0, 0, c.width, c.height), b = l.getImageData(0, 0, c.width, c.height).data, p = a.data;
  for (let i = 0; i < p.length; i += 4) { const ink = .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2], paper = Math.max(40, .3 * b[i] + .59 * b[i + 1] + .11 * b[i + 2]), v = Math.max(0, Math.min(255, (ink / paper - .45) / .5 * 255)); p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; }
  x.putImageData(a, 0, 0); return c;
}
const quality = words => { const real = words.filter(w => /[\p{L}\p{N}]{2}/u.test(w.str)); return real.length ? real.reduce((n, w) => n + w.sure, 0) / real.length * Math.min(1, real.length / 12) : 0; };
// Which way the words run. The reader can follow a page that lies on its side, but then the rows are lost.
function turnOf(words) {
  const lines = new Map(), vote = { 0: 0, 90: 0, 180: 0, 270: 0 }; for (const w of words) lines.set(w.line, [...(lines.get(w.line) || []), w]);
  for (const l of lines.values()) { if (l.length < 2) continue; const a = l[0], b = l.at(-1), dx = b.x + b.w / 2 - a.x - a.w / 2, dy = b.y + b.h / 2 - a.y - a.h / 2; vote[Math.abs(dx) >= Math.abs(dy) ? dx >= 0 ? 0 : 180 : dy > 0 ? 270 : 90] += l.length; }
  return Number(Object.entries(vote).sort((x, y) => y[1] - x[1])[0][0]);
}
async function readPicture(source, w, h) {
  const at = async (long, turn) => { const words = await recognise(clean(sized(source, w, h, long, turn)), "3"); return { words, turn, score: quality(words) }; }, full = Math.min(2800, Math.max(2200, Math.max(w, h)));
  let best = await at(full, 0), more = best.score > 40 ? turnOf(best.words) : 0;
  // Hardly any clear words: try the page the other ways round, in a smaller size.
  if (best.score < 55) { const tries = [await at(1300, 0)]; for (const turn of [90, 270, 180]) { tries.push(await at(1300, turn)); if (tries.at(-1).score > 75) break; } const top = tries.sort((a, b) => b.score - a.score)[0]; more = (top.turn + turnOf(top.words)) % 360; }
  if (more) { const again = await at(full, more); if (again.score > best.score * .8) best = again; }
  // The first pass can skip a lone figure in a table. A second one looks for scattered words and fills the gaps.
  const words = best.words.filter(x => x.sure > 20), over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  if (best.score > 30) for (const x of await recognise(clean(sized(source, w, h, full, best.turn)), "11")) if (x.sure > 55 && /[\p{L}\p{N}]/u.test(x.str) && x.h < h * .1 * full / Math.max(w, h) && !words.some(y => over(x, y))) words.push({ ...x, line: null });
  return { words, score: best.score };
}

const NO = reason => ({ ok: false, reason });
// Gives { ok, scan, pages: [[{ str, x, y, w, h, sure }]] }. y counts down from the top.
// max: how many pages with real words are read. A locked PDF gives { locked: true }, so that the person can type its password.
export async function readFile(file, { onPage = () => {}, password, max = MAX_PAGES } = {}) {
  if (!file?.size) return NO("This file is empty.");
  if (file.size > 25 * 1024 * 1024) return NO("This file is larger than 25 MB. Please use a smaller one.");
  const bytes = new Uint8Array(await file.arrayBuffer()), pdf = /%PDF-/.test(String.fromCharCode(...bytes.slice(0, 1024)));
  if (!pdf) {
    let image; try { image = await createImageBitmap(file); } catch { return NO(/heic|heif/i.test(`${file.type} ${file.name}`) ? "This browser cannot open HEIC photos. Take a screenshot of the photo and add that." : "This is not a PDF or a photo that can be read here."); }
    onPage(1, 1, true); try { const { words, score } = await readPicture(image, image.width, image.height); return words.length > 5 && score > 30 ? { ok: true, scan: true, score, pages: [words] } : NO("The words in this photo are not clear enough. Lay the paper flat in good light and take it again from above."); } catch { return NO("The photo could not be read on this device. You can type the details instead."); } finally { image.close(); }
  }
  globalThis.pdfjsWorker ||= await import("../pdf/read-work.js"); const { getDocument } = await import("../pdf/read.js"); let doc;
  try { doc = await getDocument({ data: bytes, isEvalSupported: false, useSystemFonts: true, disableFontFace: true, verbosity: 0, password }).promise; } catch (e) { return /password/i.test(`${e?.name} ${e?.message}`) ? { ...NO(password ? "That password did not open it. Try again." : "This PDF needs a password. Open it, print it to a new PDF, and add that one."), locked: true } : NO("This PDF could not be read. It may be damaged."); }
  const pages = [], total = Math.min(doc.numPages, max); let scans = 0, worst = 100;
  try {
    for (let n = 1; n <= total; n++) {
      const p = await doc.getPage(n), { items } = await p.getTextContent(), high = p.view[3], text = items.filter(i => i.str?.trim());
      if (text.reduce((s, i) => s + i.str.length, 0) > 60) { pages.push(text.map(i => ({ str: i.str, x: i.transform[4], y: high - i.transform[5] - (i.height || 10), w: i.width, h: i.height || 10 }))); continue; }
      if (scans >= MAX_SCANS) continue; scans++; onPage(n, Math.min(total, MAX_SCANS), true);
      const v = p.getViewport({ scale: 1 }), k = 2400 / Math.max(v.width, v.height), c = sheet(v.width * k, v.height * k); await p.render({ canvas: c, viewport: p.getViewport({ scale: k }) }).promise;
      const { words, score } = await readPicture(c, c.width, c.height); worst = Math.min(worst, score); if (words.length) pages.push(words);
    }
  } catch { if (!pages.length) return NO("The scan could not be read on this device. You can type the details instead."); } finally { await doc.loadingTask?.destroy?.(); }
  return pages.length ? { ok: true, scan: scans > 0, score: worst, pages, more: doc.numPages > total } : NO("The words in this PDF are not clear enough to read. You can type the details instead.");
}
