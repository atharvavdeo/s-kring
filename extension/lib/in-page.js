// These run inside the page you are looking at, only after you press a button.
// Each must stand alone, because Chrome copies the function into the page.
export function readPage() {
  const main = document.querySelector("main, [role=main], article"), words = e => e?.innerText?.trim() || "", all = words(document.body), text = words(main).length > 600 ? words(main) : all;
  return { title: document.title, host: location.host, text: text.slice(0, 400000), pdf: document.contentType === "application/pdf", desk: !!document.querySelector('meta[name="sakring"]') };
}
export function readFields() {
  const say = e => (e?.innerText || e?.textContent || "").replace(/\s+/g, " ").trim(), roots = [document];
  for (let i = 0; i < roots.length; i++) for (const e of roots[i].querySelectorAll("*")) if (e.shadowRoot) roots.push(e.shadowRoot);
  const boxes = roots.flatMap(r => [...r.querySelectorAll("input, select, textarea")]).filter(e => e.id !== "ns-input" && !e.disabled && !e.readOnly && e.type !== "hidden" && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden");
  globalThis.sakringBoxes = boxes;
  return boxes.map((e, at) => {
    const by = (e.getAttribute("aria-labelledby") || "").split(/\s+/).map(id => say(e.getRootNode().getElementById?.(id))).join(" ").trim();
    const near = () => { for (let n = e, i = 0; n && i < 3; n = n.parentElement, i++) { const p = n.previousElementSibling; if (p && !p.querySelector?.("input, select, textarea") && !p.matches("input, select, textarea") && say(p).length > 1 && say(p).length < 160) return say(p); } return ""; };
    const own = e.labels?.[0] ? [...e.labels].map(l => { const c = l.cloneNode(true); c.querySelectorAll("select, textarea, input").forEach(x => x.remove()); return say(c); }).join(" ") : "";
    return { at, label: (own || by || e.getAttribute("aria-label") || near() || e.placeholder || e.title || "").slice(0, 200), name: e.name || e.id, type: e.tagName === "SELECT" ? "select" : e.tagName === "TEXTAREA" ? "textarea" : e.type, autocomplete: e.autocomplete, hint: `${e.placeholder || ""} ${say(e.nextElementSibling).slice(0, 60)}`, max: e.maxLength, value: e.tagName === "SELECT" ? (e.selectedIndex > 0 ? "chosen" : "") : ["checkbox", "radio"].includes(e.type) ? "" : e.value ? "filled" : "", options: e.tagName === "SELECT" ? [...e.options].slice(0, 200).map(o => o.text.trim()) : undefined };
  });
}
export function fillFields(rows) {
  const boxes = globalThis.sakringBoxes || [], done = []; globalThis.sakringBefore = [];
  for (const { at, value } of rows) {
    const e = boxes[at]; if (!e?.isConnected || /password|hidden|checkbox|radio|file/.test(e.type)) continue;
    globalThis.sakringBefore.push([e, e.value, e.style.outline]);
    if (e.tagName === "SELECT") { const o = [...e.options].find(o => o.text.trim() === value); if (!o) continue; e.value = o.value; }
    else Object.getOwnPropertyDescriptor(e.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value").set.call(e, value);
    for (const t of ["input", "change", "blur"]) e.dispatchEvent(new Event(t, { bubbles: true, composed: true }));
    if (e.value) { e.style.outline = "3px solid #f3a712"; done.push(at); }
  }
  boxes[done[0]]?.scrollIntoView({ block: "center", behavior: "smooth" });
  return done;
}
export function undoFill() {
  const all = globalThis.sakringBefore || [];
  for (const [e, v, o] of all) { e.value = v; e.style.outline = o; for (const t of ["input", "change"]) e.dispatchEvent(new Event(t, { bubbles: true, composed: true })); }
  globalThis.sakringBefore = []; return all.length;
}
export function showQuote(quote) {
  const flat = s => s.normalize("NFKC").toLowerCase().replace(/[“”"'’‘\s]+/g, ""), want = flat(quote), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), spots = []; let all = "";
  for (let n; (n = walk.nextNode());) { if (!n.parentElement?.getClientRects().length || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName)) continue; for (let i = 0; i < n.data.length; i++) for (const c of flat(n.data[i])) { all += c; spots.push([n, i]); } }
  const at = all.indexOf(want); if (at < 0) return false;
  const r = document.createRange(); r.setStart(...spots[at]); r.setEnd(spots[at + want.length - 1][0], spots[at + want.length - 1][1] + 1);
  if (globalThis.CSS?.highlights) { CSS.highlights.set("sakring", new Highlight(r)); if (!document.getElementById("sakring-mark")) document.head.append(Object.assign(document.createElement("style"), { id: "sakring-mark", textContent: "::highlight(sakring){background:#ffe08a;color:#161b3a}" })); }
  r.startContainer.parentElement.scrollIntoView({ block: "center", behavior: "smooth" }); return true;
}
// On our own site: hand over the case that is open there.
export async function takeCase() {
  const { desk } = await import(new URL("js/page.js", document.baseURI).href), v = desk.case.values;
  return { ...desk.details, ...Object.fromEntries(["crash_date", "death_date", "repair_cost"].filter(k => v[k]).map(k => [k, String(v[k])])), dates: desk.dates().filter(d => !d.passed && d.who === "you").slice(0, 4).map(d => ({ say: d.say, show: d.show })) };
}
