// Small helpers to build parts of the page. Text is always set as text, never as HTML.
export const make = (tag, props = {}, ...children) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k === "on") e.addEventListener("click", v); else if (k in e && k !== "list" && !k.startsWith("aria")) e[k] = v; else e.setAttribute(k, v); }
  e.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false)); return e;
};
export const button = (words, on, className = "") => make("button", { type: "button", className, textContent: words, on });
export const link = (url, words) => /^https:\/\//i.test(url || "") ? make("a", { href: url, target: "_blank", rel: "noopener noreferrer", textContent: words }) : make("span", { textContent: words });
// One window at a time for each kind. It is removed when it closes.
export function dialog(id, title, className, ...inside) {
  document.getElementById(id)?.remove();
  const box = make("dialog", { id, className: `letter ${className}`, "aria-labelledby": `${id}-heading` }, make("h2", { id: `${id}-heading`, tabIndex: -1, textContent: title }), ...inside);
  document.body.append(box); box.addEventListener("close", () => box.remove()); box.showModal(); box.querySelector("h2").focus(); return box;
}
export const saveFile = f => { const url = URL.createObjectURL(f), a = make("a", { href: url, download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000); };
