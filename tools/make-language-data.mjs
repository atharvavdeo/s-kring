// Writes proxy/language-data.mjs from IN22-Conv (AI4Bharat, CC BY 4.0).
// node tools/make-language-data.mjs folder   where folder/IN22-Conv.all is a JSON list of rows,
// each with one sentence per language. Only the first 1,000 rows are used; the rest are for testing.
import { readFileSync, writeFileSync } from "node:fs";
const KEEP = 900, GROUPS = {
  Devanagari: { brx_Deva: "Bodo", doi_Deva: "Dogri", gom_Deva: "Konkani", hin_Deva: "Hindi", mai_Deva: "Maithili", mar_Deva: "Marathi", npi_Deva: "Nepali", san_Deva: "Sanskrit", snd_Deva: "Sindhi" },
  Bengali: { asm_Beng: "Assamese", ben_Beng: "Bengali", mni_Mtei: "Manipuri" },
  Arabic: { kas_Arab: "Kashmiri", urd_Arab: "Urdu" },
};
// Many people write Manipuri in Bengali letters, but the data has Meetei letters only, so convert it.
const FROM = "ꯀꯁꯂꯃꯄꯅꯆꯇꯈꯉꯊꯋꯌꯍꯎꯏꯐꯑꯒꯓꯔꯕꯖꯗꯘꯙꯚ", TO = "কসলমপনচতখঙথৱয়হউইফঅগঝরবজদঘধভ", SIGNS = { "ꯣ": "ো", "ꯤ": "ি", "ꯥ": "া", "ꯦ": "ে", "ꯧ": "ৌ", "ꯨ": "ু", "ꯩ": "ৈ", "ꯪ": "ং", "꯭": "্", "ꯛ": "ক", "ꯜ": "ল", "ꯝ": "ম", "ꯞ": "প", "ꯟ": "ন", "ꯠ": "ৎ", "ꯡ": "ং", "ꯢ": "ই" };
const letters = TO.normalize("NFD").match(/\p{L}\p{M}*/gu), MAP = { ...SIGNS, ...Object.fromEntries([...FROM].map((c, i) => [c, letters[i]])) };
if (letters.length !== [...FROM].length) throw new Error("The two alphabets do not line up.");
export const toBengali = s => [...s].map(c => MAP[c] ?? c).join("").replaceAll("অা", "আ").replaceAll("অো", "ও").replaceAll("অে", "এ").replaceAll("অৈ", "ঐ").replaceAll("উা", "ৱা");
if (process.argv[1]?.endsWith("make-language-data.mjs")) {
  const { grams } = await import("../proxy/language.mjs");
  const rows = JSON.parse(readFileSync(`${process.argv[2]}/IN22-Conv.all`, "utf8")).slice(0, 1000), DATA = {};
  for (const [script, group] of Object.entries(GROUPS)) {
    const counts = Object.keys(group).map(column => { const c = new Map(); for (const r of rows) for (const g of grams(column === "mni_Mtei" ? toBengali(r[column]) : r[column])) c.set(g, (c.get(g) || 0) + 1); return c; });
    const totals = counts.map(c => [...c.values()].reduce((a, b) => a + b, 0)), scored = [];
    for (const g of new Set(counts.flatMap(c => [...c.keys()]))) {
      const rate = counts.map((c, i) => ((c.get(g) || 0) + 0.5) / (totals[i] + 5000)), log = rate.map(Math.log), mean = log.reduce((a, b) => a + b, 0) / log.length;
      const use = rate.reduce((s, r, i) => s + r * Math.abs(log[i] - mean), 0);
      scored.push([use, g, log.map(x => Math.round((x - mean) * 10))]);
    }
    scored.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1));
    DATA[script] = { languages: Object.values(group), weights: Object.fromEntries(scored.slice(0, KEEP * Object.keys(group).length ** 0.5 | 0).map(([, g, w]) => [g, w])) };
  }
  writeFileSync(new URL("../proxy/language-data.mjs", import.meta.url), `// Written by tools/make-language-data.mjs. Letter counts from IN22-Conv by AI4Bharat, CC BY 4.0:\n// https://huggingface.co/datasets/ai4bharat/IN22-Conv\nexport const DATA = ${JSON.stringify(DATA)};\n`);
}
