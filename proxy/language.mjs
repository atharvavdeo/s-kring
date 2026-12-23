// Tells which Indian language a message is in, for scripts that several languages share.
// Compares groups of one to three letters with those in real sentences (tools/make-language-data.mjs).
import { DATA } from "./language-data.mjs";
const MARGIN = 3;
export function* grams(text) {
  for (const word of text.normalize("NFC").toLowerCase().replace(/[\u200c\u200d]/g, "").match(/[\p{L}\p{M}]+/gu) || []) {
    const c = [..."^" + word + "$"];
    for (let n = 1; n <= 3; n++) for (let i = 0; i + n <= c.length; i++) if (n > 1 || (c[i] !== "^" && c[i] !== "$")) yield c.slice(i, i + n).join("");
  }
}
// Gives a language, or null if the message is too short or too close to call.
export function detect(text, script) {
  // Sindhi has letters that Urdu and Kashmiri do not use.
  if (script === "Arabic" && (text.match(/[ڪٿڀڏٻڄڃڦڳڱڻٽڊڌ]/g) || []).length >= 2) return "Sindhi";
  const data = DATA[script];
  if (!data) return null;
  const score = data.languages.map(() => 0);
  for (const g of grams(text)) { const w = data.weights[g]; if (w) w.forEach((x, i) => { score[i] += x / 10; }); }
  const order = score.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]);
  return order[0][0] - order[1][0] >= MARGIN ? data.languages[order[0][1]] : null;
}
