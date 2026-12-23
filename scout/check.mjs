// Checks a model's claims against the page, with code only. A claim that is not on the page is dropped.
export const plain = s => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[‘’‚′`´]/g, "'").replace(/[“”„«»]/g, '"').replace(/[‐-―−]/g, "-").replace(/[\u200b-\u200f\u00ad\ufeff]/g, "").replace(/[\s|•]+/g, " ").trim();
export const onPage = (quote, page) => { const q = plain(quote); return q.length >= 12 && plain(page).includes(q); };

const SCALE = [[/^\s*(lakhs?|lacs?|लाख)\b/i, 1e5], [/^\s*(crores?|करोड़)\b/i, 1e7], [/^\s*(million|millions|millones|milh(ão|ões)|m)\b/i, 1e6], [/^\s*(thousand|mille|mil|k)\b/i, 1e3], [/^\s*(billion|milliard)s?\b/i, 1e9]];
const digits = s => s.replace(/\p{Nd}/gu, c => { const n = c.codePointAt(0); for (const z of [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50]) if (n >= z && n < z + 10) return String(n - z); return c; });
// Every number in the text, where it stands, and every value it could mean. "3.500" is 3,500 in
// German and 3.5 in English, so both are kept.
function spots(text) {
  const out = [], t = digits(String(text).normalize("NFKC"));
  for (const m of t.matchAll(/\d{1,3}(?:[ '’]\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d[\d.,]*/g)) {
    const raw = m[0].replace(/[.,]+$/, ""), s = raw.replace(/[ '’]/g, ""), values = new Set(), last = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
    values.add(Number(s.replace(/[.,]/g, "")));
    if (last > 0) values.add(Number(s.slice(0, last).replace(/[.,]/g, "") + "." + s.slice(last + 1)));
    if (/[.,]\d{1,2}$/.test(s) && last > 0) values.delete(Number(s.replace(/[.,]/g, "")));
    let end = m.index + raw.length;
    for (const [re, by] of SCALE) { const x = t.slice(end).match(re); if (x) { for (const v of [...values]) { values.delete(v); values.add(v * by); } end += x[0].length; break; } }
    out.push({ values, before: t.slice(Math.max(0, m.index - 20), m.index), after: t.slice(end, end + 30) });
  }
  return out;
}
export const numbersIn = text => new Set(spots(text).flatMap(s => [...s.values]));
export const isPercent = (text, n) => spots(text).some(s => s.values.has(n) && /^\s*(%|٪|per ?cent|pour cent|por ?cien|por cento|prozent|per cento|procent|percent)/i.test(s.after));
// Money needs its currency right beside the number: "90% of the wage" is not 90 rupees.
const EXTRA_MARKS = { INR: ["rs", "₹", "/-"], KES: ["ksh", "kshs", "sh", "/="], ZAR: ["r"], PKR: ["rs"], LKR: ["rs"], NPR: ["rs"], TZS: ["tsh", "tshs"], UGX: ["ugx", "shs"], NGN: ["₦", "n"], BRL: ["r$"], GBP: ["£"], EUR: ["€"], PHP: ["₱", "p"], MYR: ["rm"], CHF: ["fr"] };
export function isMoney(text, n, currency, lang = "en") {
  const marks = new Set([currency.toLowerCase(), ...(EXTRA_MARKS[currency] || [])]);
  for (const l of ["en", lang]) for (const currencyDisplay of ["symbol", "narrowSymbol", "name"]) try { for (const c of [1, 2]) for (const p of new Intl.NumberFormat(l, { style: "currency", currency, currencyDisplay }).formatToParts(c)) if (p.type === "currency") { marks.add(plain(p.value)); marks.add(plain(p.value).split(" ").at(-1)); } } catch { /* unknown language or currency */ }
  const list = [...marks].filter(Boolean).sort((a, b) => b.length - a.length).map(m => m.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")).join("|");
  return spots(text).some(s => s.values.has(n) && (new RegExp(`(?<![\\p{L}])(?:${list})[\\s.:]{0,3}$`, "iu").test(s.before.toLowerCase()) || new RegExp(`^\\s{0,2}(?:${list})(?![\\p{L}])`, "iu").test(s.after.toLowerCase())));
}
const WORDS = [
  ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], ["un|une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze"],
  ["un|una|uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"], ["um|uma", "dois|duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze"],
  ["ein|eine|einem|eines|einer", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf"],
];
const word = w => new RegExp(`(?<![\\p{L}\\p{M}])(?:${w})(?![\\p{L}\\p{M}])`, "iu");
export const saysNumber = (text, n) => numbersIn(text).has(n) || WORDS.some(l => l[n - 1] && word(l[n - 1]).test(text)) || (n === 1 && word("an?|within the year").test(text)) || (n === 30 && word("thirty|trente|treinta|trinta|dreißig").test(text)) || (n === 6 && word("half a year").test(text));

const UNITS = { days: "day", weeks: "week", months: "month", years: "year" };
export function saysUnit(text, unit, lang = "en") {
  const t = plain(text), names = new Set();
  if (!UNITS[unit]) return false;
  for (const l of new Set(["en", lang || "en"])) for (const n of [1, 2, 5, 30]) for (const unitDisplay of ["long", "short"]) {
    try { for (const p of new Intl.NumberFormat(l, { style: "unit", unit: UNITS[unit], unitDisplay }).formatToParts(n)) if (p.type === "unit") names.add(plain(p.value)); } catch { /* unknown language */ }
  }
  return [...names].filter(n => n.length > 1).some(n => word(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(t) || (n.length > 3 && t.includes(n)));
}
const EVENTS = ["death", "accident", "injury", "treatment", "discharge", "refusal"];

// In these languages the quote itself must name the starting point: "within 6 months of the
// funeral" may not become "6 months from the death".
const STARTS = {
  death: /death|died|dies|decease|passing|d[ée]c[èe]s|mort|muert|falle|[óo]bito|tod(?:es)?\b|verst/i, accident: /accident|crash|collision|sinist|injur|bless|lesi|unfall|happened|occur/i, injury: /injur|accident|bless|lesi|verletz|unfall|happened|occur/i,
  treatment: /treat|care|soin|trait|tratam|behandl|appointment|paid|service/i, discharge: /discharg|left hospital|leav|sortie|alta|entlass/i, refusal: /decision|refus|reject|denied|repudiat|notif|letter|d[ée]cision|recha|indefer|ablehn|bescheid/i,
};
const startIsNamed = (quote, from, lang) => !STARTS[from] || !["en", "fr", "es", "pt", "de"].includes((lang || "en").slice(0, 2).toLowerCase()) || STARTS[from].test(quote);

// Gives the claims that hold, and says why each other one was dropped.
export function checkScheme(s, page, lang) {
  const dropped = [], keep = (list, what, test) => (Array.isArray(list) ? list : []).filter(x => { const bad = !x || typeof x !== "object" ? "not readable" : !onPage(x.quote, page) ? "the quote is not on the page" : test(x); if (bad) dropped.push({ what, claim: x, why: bad }); return !bad; });
  const flags = [];
  const amounts = keep(s.amounts, "amount", a => typeof a.value !== "number" || !(a.value > 0) ? "no number" : !numbersIn(a.quote).has(a.value) ? "the number is not in the quote" : a.kind === "percent" ? (isPercent(a.quote, a.value) ? (a.for ? "" : "a percentage without saying of what") : "not a percentage in the quote") : !/^[A-Z]{3}$/.test(a.currency || "") ? "no currency" : !isMoney(a.quote, a.value, a.currency, lang) ? "the number is not an amount of money in the quote" : !["fixed", "upto", "per_month", "per_week", "per_day", "per_year", "from"].includes(a.kind) ? "unknown kind of amount" : "");
  const deadlines = keep(s.deadlines, "deadline", d => !Number.isInteger(d.number) || d.number < 1 ? "no number" : !UNITS[d.unit] ? "unknown unit" : !saysNumber(d.quote, d.number) ? "the number is not in the quote" : !saysUnit(d.quote, d.unit, lang) ? "the unit is not in the quote" : ![...EVENTS, "other"].includes(d.from) ? "unknown starting point" : "");
  const conditions = keep(s.conditions, "condition", c => typeof c.ask !== "string" || c.ask.length < 8 ? "no question" : !["yes", "no"].includes(c.must_be) ? "no answer given" : [...numbersIn(c.ask)].some(n => !saysNumber(c.quote, n)) ? "the question has a number that the quote lacks" : "");
  const steps = keep(s.steps, "step", () => ""), papers = keep(s.papers, "paper", () => "");
  if (!onPage(s.what_quote, page)) return { ok: false, why: "nothing on the page describes this payment", dropped, flags };
  if (Array.isArray(s.deadlines) && s.deadlines.length > deadlines.length) flags.push("A deadline could not be confirmed on the page.");
  if (Array.isArray(s.amounts) && s.amounts.length > amounts.length) flags.push("An amount could not be confirmed on the page.");
  if (Array.isArray(s.conditions) && s.conditions.length > conditions.length) flags.push("A condition could not be confirmed on the page.");
  if (s.has_exceptions_to_exceptions === true) flags.push("The rule has exceptions inside exceptions. Read the page yourself.");
  for (const d of deadlines) if (!startIsNamed(d.quote, d.from, lang)) d.from = "other";
  if (deadlines.some(d => d.from === "other")) flags.push("A deadline starts from something other than the event.");
  return { ok: true, scheme: { ...s, amounts, deadlines, conditions, steps, papers }, dropped, flags };
}

// Compares two separate readings of one page.
export function compare(first, second) {
  const flags = [], theirsPaid = new Set((second.amounts || []).map(a => a.value));
  // A figure is shown as money for the claimant only if both readers say it is paid out.
  const paid = first.amounts.map(a => theirsPaid.has(a.value));
  first.amounts.forEach((a, i) => { if (!paid[i]) flags.push(`The page also has this figure, but the readers do not agree that it is paid to you: "${a.quote}"`); });
  const extra = [...theirsPaid].filter(x => !first.amounts.some(a => a.value === x));
  if (extra.length) flags.push(`The second reader also found these amounts: ${extra.join(", ")}.`);
  const dl = d => `${d.number} ${d.unit} from ${d.from}`, d1 = new Set(first.deadlines.map(dl)), d2 = new Set((second.deadlines || []).map(dl));
  if ([...d1].some(x => !d2.has(x)) || [...d2].some(x => !d1.has(x))) flags.push(`The two readers disagree on deadlines: ${[...d1].join("; ") || "none"} against ${[...d2].join("; ") || "none"}.`);
  const groups = groupsOf(first.conditions), theirs = new Set((Array.isArray(second.alternatives) ? second.alternatives : []).filter(g => Array.isArray(g) && g.length > 1).map(g => [...new Set(g)].sort((x, y) => x - y).join()));
  const ours = new Set(groups.filter(g => g.length > 1).map(g => g.join())), odd = new Set([...ours].filter(g => !theirs.has(g)).concat([...theirs].filter(g => !ours.has(g))).flatMap(g => g.split(",").map(Number)));
  if (odd.size) flags.push("The two readers disagree on which conditions are alternatives and which must all be met.");
  // Only a condition that both readers read the same way may rule somebody out.
  const sure = first.conditions.map((c, i) => {
    const said = second.conditions?.[i];
    if (said !== c.must_be) flags.push(`The second reader ${said === "not_stated" || !said ? "did not find" : "read the opposite for"}: ${c.ask}`);
    return said === c.must_be && !odd.has(i);
  });
  return { flags, sure, paid, timed: first.deadlines.map(d => d2.has(dl(d))) };
}
// Question numbers grouped by either_or letter. A question without a letter stands alone.
export function groupsOf(conditions) {
  const by = new Map();
  conditions.forEach((c, i) => { const k = typeof c.either_or === "string" && c.either_or.trim() ? c.either_or.trim() : `alone ${i}`; by.set(k, [...(by.get(k) || []), i]); });
  return [...by.values()];
}
