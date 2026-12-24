// Sharing. The person sees the words first, can change them, and picks the app. This site sends nothing itself:
// it opens WhatsApp, or the device's own share sheet with every app on it, and the person presses send there.
import { button, dialog, make, saveFile } from "./make.js";
export const APP = "https://sakring.vercel.app/app";

export class Share {
  // words: puts the text into the language of the page.
  constructor({ words = t => t } = {}) { this.words = words; }
  // file: a function that makes the PDF or picture to go along, or nothing.
  open({ title, text = "", file = null, onShared = () => {} }) {
    const words = make("textarea", { id: "share-text", rows: 10, value: this.words(text), className: "said" }), status = make("p", { role: "status" }), body = () => words.value.trim(); let ready = null;
    const done = say => { status.textContent = say; onShared(); }, go = url => { make("a", { href: url, target: "_blank", rel: "noopener noreferrer" }).click(); }, get = async () => { ready ||= await file(); return ready; };
    const other = navigator.share ? button("Other apps", async () => {
      try { const f = file && await get(), data = { title, text: body(), ...(f && navigator.canShare?.({ files: [f] }) && { files: [f] }) }; if (!data.text) delete data.text; await navigator.share(data); done(data.files || !f ? "Shared." : "The words were shared. This device cannot pass on the file, so save it and attach it."); } catch (e) { if (e?.name !== "AbortError") status.textContent = "Sharing did not open. Copy the words instead."; }
    }) : null;
    // The share sheet needs a fresh tap, so the file is made before it is asked for.
    if (file) get().catch(() => { status.textContent = "The file could not be made. The words can still be shared."; });
    this.box = dialog("share", title, "share", make("p", { className: "note", textContent: "Read it first. You can change the words. You press send in the app you pick." }), text ? make("label", { htmlFor: "share-text", className: "sr", textContent: "What will be shared" }) : null, text ? words : null, status,
      make("div", { className: "apps" }, text ? button("WhatsApp", () => { go(`https://wa.me/?text=${encodeURIComponent(body())}`); done(file ? "WhatsApp takes the words only. To send the file too, use Other apps, or save it and attach it." : ""); }, "whatsapp") : null, other,
        text ? button("Email", () => { go(`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body())}`); done(""); }, "quiet") : null, text && !other ? button("Telegram", () => { go(`https://t.me/share/url?url=${encodeURIComponent(APP)}&text=${encodeURIComponent(body())}`); done(""); }, "quiet") : null,
        text ? button("Copy", async () => { try { await navigator.clipboard.writeText(body()); done("Copied."); } catch { words.select(); status.textContent = "Your browser did not allow copying. The text is selected, so copy it by hand."; } }, "quiet") : null, file ? button("Save the file", async () => { try { saveFile(await get()); done("Saved. You can attach it in any app."); } catch { status.textContent = "The file could not be made."; } }, "quiet") : null),
      make("p", { className: "note", textContent: "Anyone who gets this can read it and pass it on. Send it only to people you trust." }), make("p", { className: "row" }, button("Close", () => this.box.close(), "quiet")));
  }
}
