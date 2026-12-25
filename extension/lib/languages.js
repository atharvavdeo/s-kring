// Copied from sites/desk/js/languages.js by npm run sync. Change it there.
// Shows the page in an Indian language. The English page stays the source: this swaps the
// text on screen for a saved machine translation, sentence by sentence, and can swap it back.
// Numbers and dates are never translated. They are lifted out first and put back as they were,
// so a translation cannot change an amount or a date. Letters and prints stay in English,
// because banks, insurers and the police need to read them.
export const PAGE_LANGUAGES = Object.freeze({ hi: "हिन्दी", bn: "বাংলা", mr: "मराठी", te: "తెలుగు", ta: "தமிழ்", gu: "ગુજરાતી", ur: "اردو", kn: "ಕನ್ನಡ", or: "ଓଡ଼ିଆ", ml: "മലയാളം", pa: "ਪੰਜਾਬੀ" });
const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December";
// A date, a sum of money or a number, in the order they stand.
const VALUE = new RegExp(`\\d{1,2} (?:${MONTHS})(?: \\d{4})?\\b|₹ ?\\d+(?:,\\d+)*(?:\\.\\d+)?(?: (?:lakh|crore)\\b)?|\\d+(?:,\\d+)*(?:\\.\\d+)?`, "g");
export function lift(text) { const values = []; const k = String(text).replace(/\s+/g, " ").trim().replace(VALUE, v => { values.push(v); return `{${values.length - 1}}`; }); return { key: k, values }; }
export const key = text => lift(text).key;
const UNITS = { hi: ["लाख", "करोड़"], bn: ["লাখ", "কোটি"], mr: ["लाख", "कोटी"], te: ["లక్షలు", "కోట్లు"], ta: ["லட்சம்", "கோடி"], gu: ["લાખ", "કરોડ"], ur: ["لاکھ", "کروڑ"], kn: ["ಲಕ್ಷ", "ಕೋಟಿ"], or: ["ଲକ୍ଷ", "କୋଟି"], ml: ["ലക്ഷം", "കോടി"], pa: ["ਲੱਖ", "ਕਰੋੜ"] };
export function showValue(v, lang) {
  const d = v.match(new RegExp(`^(\\d{1,2}) (${MONTHS})(?: (\\d{4}))?$`));
  if (d) return new Intl.DateTimeFormat(`${lang}-IN`, { day: "numeric", month: "long", ...(d[3] ? { year: "numeric" } : {}), numberingSystem: "latn", calendar: "gregory", timeZone: "UTC" }).format(new Date(Date.UTC(+(d[3] || 2024), MONTHS.split("|").indexOf(d[2]), +d[1])));
  return v.replace(/lakh$/, UNITS[lang][0]).replace(/crore$/, UNITS[lang][1]);
}
export function say(text, words, lang) {
  const { key: k, values } = lift(text), t = k === "{0}" ? k : words[k];
  if (t === undefined) return null;
  return t.replace(/\{(\d+)\}/g, (_, i) => showValue(values[i], lang));
}

export class PageLanguage {
  constructor({ root, skip, ours = "[data-ours]", load, onChange = () => {} }) { Object.assign(this, { root, skip, ours, load, onChange, lang: "en", words: null, was: new WeakMap(), missing: new Set() }); }
  async set(lang) {
    if (lang !== "en" && !PAGE_LANGUAGES[lang]) return false;
    const words = lang === "en" ? null : await this.load(lang);
    this.#watch(false); this.#each(n => this.#back(n));
    this.lang = lang; this.words = words; this.missing.clear();
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
    if (words) { this.#each(n => this.#swap(n)); this.#watch(true); }
    this.onChange(lang); return true;
  }
  // The chat is left alone, apart from the words in it that are the page's own.
  #out(n) { return !!n?.closest(this.skip) && !n.closest(this.ours); }
  #each(fn, from = this.root) {
    if (from.nodeType === 3) return void fn(from);
    if (from.nodeType !== 1) return;
    if (this.#out(from)) return from.querySelectorAll(this.ours).forEach(x => this.#each(fn, x));
    if (from.matches("input, textarea")) return void fn(from);
    for (const c of [...from.childNodes]) this.#each(fn, c);
  }
  #swap(n) {
    const box = n.nodeType === 1, now = box ? n.placeholder : n.data, seen = this.was.get(n);
    if (!now || !now.trim() || (seen && seen.now === now)) return;
    const t = say(now, this.words, this.lang);
    if (t === null) { if (/[A-Za-z]{3}/.test(now)) this.missing.add(key(now)); return; }
    // Spaces around a piece of text join it to the next one, so they stay.
    const next = now.match(/^\s*/)[0] + t + now.match(/\s*$/)[0];
    this.was.set(n, { en: now, now: next }); if (box) n.placeholder = next; else n.data = next;
  }
  #back(n) { const w = this.was.get(n); if (!w) return; if (n.nodeType === 1) { if (n.placeholder === w.now) n.placeholder = w.en; } else if (n.data === w.now) n.data = w.en; this.was.delete(n); }
  #watch(on) {
    this.eye?.disconnect(); this.eye = null; if (!on) return;
    this.eye = new MutationObserver(list => { for (const m of list) { if (m.type === "characterData") { if (!this.#out(m.target.parentElement)) this.#swap(m.target); } else for (const n of m.addedNodes) if (!(n.nodeType === 3 && this.#out(n.parentElement))) this.#each(x => this.#swap(x), n); } });
    this.eye.observe(this.root, { childList: true, subtree: true, characterData: true });
  }
}
