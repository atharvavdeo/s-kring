// The page's own saved translations, for the answers that code writes. Nothing is sent to a translator.
import { readFileSync } from "node:fs";
import { say } from "../sites/desk/js/languages.js";
// Each path is written out, so that a host packs the files with the code.
const FILES = {
  Hindi: ["hi", () => new URL("../sites/desk/languages/hi.json", import.meta.url)], Bengali: ["bn", () => new URL("../sites/desk/languages/bn.json", import.meta.url)], Marathi: ["mr", () => new URL("../sites/desk/languages/mr.json", import.meta.url)],
  Telugu: ["te", () => new URL("../sites/desk/languages/te.json", import.meta.url)], Tamil: ["ta", () => new URL("../sites/desk/languages/ta.json", import.meta.url)], Gujarati: ["gu", () => new URL("../sites/desk/languages/gu.json", import.meta.url)],
  Urdu: ["ur", () => new URL("../sites/desk/languages/ur.json", import.meta.url)], Kannada: ["kn", () => new URL("../sites/desk/languages/kn.json", import.meta.url)], Odia: ["or", () => new URL("../sites/desk/languages/or.json", import.meta.url)],
  Malayalam: ["ml", () => new URL("../sites/desk/languages/ml.json", import.meta.url)], Punjabi: ["pa", () => new URL("../sites/desk/languages/pa.json", import.meta.url)],
};
const kept = new Map();
export const wordsIn = code => wordsFor(Object.keys(FILES).find(k => FILES[k][0] === code));
export function wordsFor(language) {
  const [code, file] = FILES[language] || []; if (!code) return s => s;
  if (!kept.has(code)) { try { kept.set(code, JSON.parse(readFileSync(file(), "utf8"))); } catch { kept.set(code, {}); } }
  return s => say(s, kept.get(code), code) ?? s;
}
