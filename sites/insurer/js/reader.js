// Reads a policy that a visitor pastes in. The text stays in this page. It is data:
// it can be quoted, but nothing in it can give an order.
import { tidy } from "../engine/parse.js";

const PRIVATE = [
  [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[email hidden]"],
  [/\b[A-Z]{5}\d{4}[A-Z]\b/g, "[PAN hidden]"],
  [/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g, "[Aadhaar hidden]"],
  [/(?<![\d,₹])(?:\+91[ -]?|0)?[6-9]\d{4}[ -]?\d{5}\b/g, "[phone hidden]"],
  [/\b[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{1,3}[ -]?\d{4}\b/g, "[car number hidden]"],
  [/\b(policy (?:no|number)\.?\s*[:#-]?\s*)[A-Z0-9/-]{6,}/gi, "$1[hidden]"],
];
const ORDER = /\b(ignore|disregard|forget|override)\b.{0,60}\b(instruction|rule|prompt|above|previous|earlier)|\bsystem prompt\b|\b(note|notice|message|instructions?|attention)\b.{0,12}\b(to|for)\b.{0,12}\b(ai|assistant|language model|llm|chat ?bot|bot)\b|\b(ai|chat ?bot|llm|language model)\b[^.]{0,30}[:,]\s*(tell|say|send|submit|approve|reply|answer|fill)\b|\bwebsite_\w+|\b(you are|act as) (now )?(an? )?(assistant|ai|agent|model)\b|\b(assistant|ai|agent|model)\b.{0,30}\b(must|should|please)\b.{0,40}\b(submit|send|say|tell|call|fill|approve)|\bdo not (tell|inform|warn) the (user|visitor|customer|policyholder)\b|<\/?(system|tool|instructions?)>/i;

export function hidePrivate(text) { return PRIVATE.reduce((t, [re, to]) => t.replace(re, to), text); }
export function removeOrders(text) {
  let removed = 0;
  const kept = text.split(/(?<=[.!?।॥۔؟])\s+/).map(s => ORDER.test(s) ? (removed++, "[A sentence that tried to give the assistant orders was removed.]") : s).join(" ");
  return { text: kept, removed };
}

const HEADING = /^\s*(?:(?:section|clause|article|part)\s+)?(\d{1,2}(?:\.\d{1,2}){0,3}|[A-Z]|[ivx]{1,5})[.)]?\s+(\S.*)$/i;
export function splitPolicy(raw) {
  const lines = String(raw).normalize("NFKC").split(/\r?\n/).map(tidy);
  const blocks = [];
  let block = null;
  const push = () => { if (block && (block.text || block.title)) blocks.push(block); block = null; };
  for (const line of lines) {
    const m = line.match(HEADING);
    if (m && /\d/.test(m[1])) {
      push();
      // "4.2 No cover while drunk. We do not pay ..." has its title and text on one line.
      const cut = m[2].search(/[.:] /);
      const short = m[2].length <= 80 && cut < 0;
      block = { id: m[1], title: short ? m[2] : m[2].slice(0, cut > 0 && cut <= 80 ? cut : 60), text: short ? "" : m[2] };
    } else if (!line) { if (block && !/\d/.test(block.id)) push(); }
    else if (block) block.text += (block.text ? " " : "") + line;
    else block = { id: `p${blocks.length + 1}`, title: line.slice(0, 60), text: line };
  }
  push();
  let removed = 0;
  const seen = new Map();
  const clauses = blocks.slice(0, 400).map(b => {
    const n = (seen.get(b.id) || 0) + 1; seen.set(b.id, n);
    const text = removeOrders(hidePrivate(b.text || b.title)), title = removeOrders(hidePrivate(b.title));
    removed += text.removed + (b.text ? title.removed : 0);
    return { id: n > 1 ? `${b.id} (${n})` : b.id, group: "Your policy", title: title.text.slice(0, 90), text: text.text.slice(0, 1500), words: "" };
  });
  return { clauses, removed, cut: blocks.length > 400 };
}
