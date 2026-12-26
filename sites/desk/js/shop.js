// Choosing a new policy in India: "my budget is 15,000, only Tata AIG and Acko".
// Code reads the request, filters the regulator's list and works out prices from charts that insurers publish.
// It shows facts side by side. It never says which one to buy, and it says so when a price is not known.
import { clean } from "../engine/clean.js";

const low = s => clean(String(s ?? "")).toLowerCase().replace(/[’ʼ]/g, "'").replace(/[०-९]/g, d => d.charCodeAt(0) - 0x966).replace(/\s+/g, " ").trim();
export const KINDS = Object.freeze({
  health: { label: "Health insurance", in: ["health", "health-indemnity", "health-senior"], by: ["general", "health"] },
  topup: { label: "Health top-up", in: ["health-topup"], by: ["general", "health"] },
  critical: { label: "Critical illness cover", in: ["critical-illness", "disease-specific"], by: ["general", "health", "life"] },
  accident: { label: "Personal accident cover", in: ["personal-accident"], by: ["general", "health"] },
  term: { label: "Term life insurance", in: ["term-life"], by: ["life"] },
  car: { label: "Car insurance", in: ["motor-car"], by: ["general"] },
  bike: { label: "Two-wheeler insurance", in: ["motor-two-wheeler"], by: ["general"] },
  home: { label: "Home insurance", in: ["home"], by: ["general"] },
  cash: { label: "Daily hospital cash", in: ["hospital-cash"], by: ["general", "health"] },
  travel: { label: "Travel insurance", in: ["travel"], by: ["general", "health"] },
});
const KIND_WORDS = [
  ["cash", /\b(?:daily (?:hospital )?cash|hospital (?:daily )?cash)\b/], ["home", /\b(?:home|house|householders?) (?:insurance|cover|policy|policies)\b/],
  ["topup", /\b(?:super )?top[- ]?ups?\b/], ["critical", /\b(?:critical illness|cancer (?:cover|insurance|policy|plan)|heart (?:cover|insurance|policy|plan))\b/], ["accident", /\b(?:personal )?accident(?:al)? (?:cover|insurance|policy|plan)s?\b/],
  ["term", /\bterm (?:life|plans?|insurance|cover|policy)\b|\b(?:life (?:insurance|cover|policy|plans?))\b|जीवन बीमा|टर्म/], ["bike", /\b(?:bikes?|two[- ]?wheelers?|scooters?|scooty|motorcycles?)\b|बाइक|स्कूटर/], ["car", /\b(?:cars?|motor|four[- ]?wheelers?)\b|कार\b|गाड़ी/], ["travel", /\btravel\b|यात्रा बीमा/], ["health", /\b(?:health|medical|mediclaim|hospital)\b|हेल्थ|स्वास्थ्य|मेडिकल/]];

// Names as people say them. The kind of insurance picks between companies of one group, such as Tata AIG and Tata AIA.
const NAMES = {
  "acko-general-insurance": "acko|एको", "acko-life-insurance": "acko|एको", "tata-aig-general-insurance": "tata aig|tata agi|tata a i g|tata|टाटा एआईजी|टाटा", "tata-aia-life-insurance": "tata aia|tata|टाटा",
  "bajaj-general-insurance": "bajaj allianz|bajaj|बजाज", "bajaj-life-insurance": "bajaj|बजाज", "hdfc-ergo-general-insurance": "hdfc ergo|hdfc|एचडीएफसी", "hdfc-life-insurance": "hdfc life|hdfc|एचडीएफसी", "icici-lombard-general-insurance": "icici lombard|lombard|icici|आईसीआईसीआई", "icici-life-insurance": "icici prudential|icici pru|icici|आईसीआईसीआई",
  "sbi-general-insurance": "sbi general|sbi|एसबीआई", "sbi-life-insurance": "sbi life|sbi|एसबीआई", "go-digit-general-insurance": "go digit|digit", "go-digit-life-insurance": "go digit|digit", "star-health-and-allied-insurance": "star health|star|स्टार", "niva-bupa-health-insurance": "niva bupa|niva|max bupa|नीवा", "care-health-insurance": "care health|care insurance|religare|केयर हेल्थ", "aditya-birla-health-insurance": "aditya birla|abhi", "aditya-birla-sunlife-insurance": "aditya birla|birla sun ?life", "manipal-cigna-health-insurance": "manipal ?cigna|cigna",
  "galaxy-health-insurance": "galaxy", "narayana-health-insurance": "narayana", "prudential-hcl-health-insurance": "prudential hcl", "new-india-assurance": "new india|न्यू इंडिया", "national-insurance": "national insurance|नेशनल इंश्योरेंस", "oriental-insurance": "oriental|ओरिएंटल", "united-india-insurance": "united india|यूनाइटेड इंडिया", "cholamandalam-ms-general-insurance": "chola(?:mandalam)?(?: ms)?", "generali-central-insurance": "generali(?: central)?|future generali", "generali-central-life-insurance": "generali(?: central)?|future generali",
  "iffco-tokio-general-insurance": "iffco(?: tokio)?", "indusind-general-insurance": "indusind|reliance(?: general)?", "indusind-nippon-life-insurance": "indusind|reliance nippon|nippon", "liberty-general-insurance": "liberty", "magma-general-insurance": "magma", "navi-general-insurance": "navi", "royal-sundaram-general-insurance": "royal sundaram|sundaram", "shriram-general-insurance": "shriram", "shriram-life-insurance": "shriram", "universal-sompo-general-insurance": "universal sompo|sompo", "zuno-general-insurance": "zuno|edelweiss", "zurich-kotak-general-insurance": "zurich(?: kotak)?|kotak", "kotak-mahindra-life-insurance": "kotak life|kotak mahindra|kotak",
  "raheja-qbe-general-insurance": "raheja(?: qbe)?", "kshema-general-insurance": "kshema", "kiwi-general-insurance": "kiwi", "lic": "lic|life insurance corporation|एलआईसी", "axis-max-life-insurance": "axis max|max life|axis", "canara-hsbc-life-insurance": "canara(?: hsbc)?", "pnb-metlife-insurance": "pnb(?: metlife)?|metlife", "bandhan-life-insurance": "bandhan", "bharti-life-insurance": "bharti(?: axa)?", "aviva-life-insurance": "aviva", "ageas-federal-life-insurance": "ageas(?: federal)?", "edelweiss-life-insurance": "edelweiss", "indiafirst-life-insurance": "india ?first", "pramerica-life-insurance": "pramerica", "star-union-dai-ichi-life-insurance": "star union|sud life|dai-?ichi",
};
const NAME_RE = Object.fromEntries(Object.entries(NAMES).map(([slug, words]) => [slug, words.split("|").map(w => new RegExp(`(?<![\\p{L}\\p{N}\\p{M}])(?:${w})(?![\\p{L}\\p{N}\\p{M}])`, "u"))]));

const UNIT = { k: 1e3, thousand: 1e3, hazaar: 1e3, hazar: 1e3, "हज़ार": 1e3, "हजार": 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, l: 1e5, "लाख": 1e5, crore: 1e7, crores: 1e7, cr: 1e7, "करोड़": 1e7, "करोड़": 1e7 };
const MONEY = /(₹|\brs\.?|\binr|\brupees)?\s*(?<![\w.,])(\d{1,3}(?:,\d{2,3})+|\d+(?:\.\d+)?)\s*(thousand|hazaar|hazar|lakhs?|lacs?|crores?|cr|k|l|हज़ार|हजार|लाख|करोड़|करोड़)?(?![\p{L}\p{N}\p{M}])/giu;
const SPEND = /\b(?:budge[td]|budjet|premium|spend|pay(?:ing)?|afford|under|below|within|less than|up ?to|upto|max(?:imum)?|around|about|per year|a year|yearly|annual(?:ly)?|per month|a month|monthly|p\.?a\.?|sasta)\b|बजट|सालाना|महीन/, COVER = /\b(?:cover(?:age)?|sum (?:insured|assured)|insured for|life cover)\b|कवर|बीमा राशि/;

// Policies for a small group of people. They are shown only to someone who mentions it.
const SPECIAL = /\b(?:specially[- ]abled|disab\w*|divyang\w*|swavlamban|hiv|aids|autism|down syndrome|surroga\w*|egg donor)\b|विकलांग|दिव्यांग/i;
// "Age 34" and "father 62 and mother 58" in Indian scripts, where a word boundary cannot be tested.
const NATIVE_AGE = /(?:उम्र|उमर|आयु|वय|पिता|माता|माँ|मां|पत्नी|पति|बेटा|बेटी|বয়স|வயது|వయసు|వయస్సు|ઉંમર|ವಯಸ್ಸು|പ്രായം|ਉਮਰ|عمر|ବୟସ)[^\d,.]{0,10}?(\d{1,2})(?!\d|\s*(?:लाख|करोड़|हज़ार|हजार|महीन|दिन))((?:\s*(?:,|और|व|and)\s*\d{1,2}(?!\d|\s*(?:लाख|करोड़|हज़ार|हजार|महीन|दिन)))*)/g;
// What was asked for, read from free words. Nothing is guessed: what was not said stays empty.
// ---- cars and two-wheelers
// The government sets the price of the third-party part, so it is the same at every insurer. Rules: G.S.R. 394(E) of 25 May 2022, Tables I, IV, V and VI.
export const SET_PRICE = Object.freeze({
  checked: "2026-12-26", since: "2022-06-01", name: "Motor Vehicles (Third Party Insurance Base Premium and Liability) Rules, 2022", url: "https://www.thc.nic.in/Central%20Governmental%20Rules/Motor%20Vehicles%20(Third%20Party%20Insurance%20Base%20Premium%20and%20Liablity)%20Rules,%202022.pdf",
  car: { years: 3, cc: [[1000, 2094, 6521], [1500, 3416, 10640], [Infinity, 7897, 24596]], kw: [[30, 1780, 5543], [65, 2904, 9044], [Infinity, 6712, 20907]] },
  bike: { years: 5, cc: [[75, 538, 2901], [150, 714, 3851], [350, 1366, 7365], [Infinity, 2804, 15117]], kw: [[3, 457, 2466], [7, 607, 3273], [16, 1161, 6260], [Infinity, 2383, 12849]] },
});
export function setPrice(kind, { cc, kw } = {}) { const t = SET_PRICE[kind], unit = kw ? "kw" : "cc", n = kw || cc; if (!t || !n) return null; const at = t[unit].findIndex(([top]) => n <= top), [top, year, whole] = t[unit][at]; return { year, whole, years: t.years, unit: unit === "kw" ? "kW" : "cc", from: at ? t[unit][at - 1][0] : 0, to: top }; }
export const EXTRAS = Object.freeze({
  wear: ["No cut for old parts (zero depreciation)", /\b(?:zero|nil|no|0) ?-?dep\w*|bumper to bumper|depreciation (?:cover|waiver|reimburse\w*|shield|protect\w*)|जीरो डेप/i], engine: ["Engine damage", /\bengine\b(?! ?(?:cc|capacity|size|of|is))/i], invoice: ["Full invoice price if the vehicle is lost", /\binvoice\b|\brti\b/i], road: ["Help on the road", /road ?-?side|\brsa\b|breakdown|spot assistance|emergency assistance/i],
  bonus: ["Keep the no-claim bonus", /\bncb\b|no[- ]claim bonus/i], small: ["Oil, nuts and other consumables", /consumable/i], tyre: ["Tyres", /\bty(?:re|er)s?\b|\btires?\b/i], keys: ["Lost keys", /\bkeys?\b/i],
});
const MODELS = { car: /\b(?:creta|swift|baleno|nexon|alto|wagon ?r|brezza|dzire|ertiga|i10|i20|innova|fortuner|scorpio|thar|xuv\w*|seltos|sonet|tiago|kwid|verna)\b|कार|गाड़ी|গাড়ি|கார்|కారు|કાર|ಕಾರ|കാർ|ਕਾਰ/, bike: /\b(?:activa|splendor|pulsar|jupiter|access 125|apache|bullet|classic 350|shine|unicorn|ntorq|ather|chetak)\b/ };
const NEW_CAR = /\b(?:brand[- ]new|just bought|buying a (?:new )?(?:car|bike|scooter)|new (?:car|bike|scooter) (?:i|we) )/;
function readVehicle(t) {
  const cc = t.match(/(?<![\d.,])(\d{2,4}|\d,\d{3})\s*-?(?:cc|c\.c\.|cubic)(?![a-z])/), l = t.match(/(?<![\d.,])([0-6]\.\d)\s*-?(?:litres?|liters?|ltr|l)(?![a-z])/), kw = t.match(/(?<![\d.,])(\d{1,3}(?:\.\d+)?)\s*-?kw(?!h)/);
  const own = /\b(?:own|self) damage\b|\bsaod\b/.test(t), third = /\b(?:third|3rd)[- ]?party\b|\b(?:liability|act|tp) only\b/.test(t) && !/\b(?:and|plus|with) (?:own|full)\b/.test(t), full = /\b(?:comprehensive|full (?:cover|insurance|policy)|first party|package policy|bumper to bumper)\b/.test(t);
  return { size: kw ? { kw: +kw[1] } : cc ? { cc: +cc[1].replace(",", "") } : l ? { cc: Math.round(l[1] * 1000) - 1 } : null, said: [cc, l, kw].filter(Boolean).map(m => m[0]), part: full ? "full" : own ? "own" : third ? "third" : null, extras: Object.keys(EXTRAS).filter(k => EXTRAS[k][1].test(t)), brand_new: NEW_CAR.test(t) };
}
// What a policy's name says that it covers.
const NOT_FOR_OWNERS = /\b(?:motor )?trade\b|road (?:risk|transit)|extended warranty|^emergency medical/i;
export const partOf = name => /third[- ]party/i.test(name) && /own damage/i.test(name) || /bundled/i.test(name) ? "full" : /\bown[- ]damage\b|\bsaod\b|\bstand[- ]?alone (?:motor )?od\b|\bod\b/i.test(name) ? "own" : /liability|third[- ]party|\bact\b(?! & compre)|motor cycle \/ scooter b\b/i.test(name) && !/bundled|package|compre|years? own damage/i.test(name) ? "third" : "full";
export const isLong = name => /bundled|long[- ]?term|\blt\b|multi[- ]?year|\b[2-5][- ]?years?\b/i.test(name);

export function readShop(text, { insurers } = {}) {
  const t = low(text), out = { insurers: [], kind: null, ages: [], budget: null, cover: null, cheapest: /\b(?:cheap(?:er|est)?|lowest|least expensive|sasta|sabse sasta)\b|सस्त/.test(t), special: SPECIAL.test(t) };
  out.kind = KIND_WORDS.find(([, re]) => re.test(t))?.[0] || null; const seen = readVehicle(t);
  // "My Creta, 1497 cc" is a car, though the word car is never said.
  if (!out.kind) out.kind = MODELS.bike.test(t) || seen.size?.cc <= 350 || seen.size?.kw <= 11 ? "bike" : MODELS.car.test(t) || seen.size || seen.part === "own" || seen.extras.includes("wear") ? "car" : null;
  const vehicle = seen; if (out.kind === "car" || out.kind === "bike") out.vehicle = vehicle;
  let rest = t; for (const s of vehicle.said) rest = rest.replace(s, " # ");
  const paid = rest; for (const m of paid.matchAll(MONEY)) {
    const unit = (m[3] || "").toLowerCase(), n = Math.round(Number(m[2].replace(/,/g, "")) * (UNIT[unit] || 1)); if (!m[1] && !unit && n < 1000) continue;
    const before = paid.slice(Math.max(0, m.index - 28), m.index), after = paid.slice(m.index + m[0].length, m.index + m[0].length + 22), near = `${before} ${after}`;
    if (!m[1] && !unit && /^(?:19|20)\d\d$/.test(m[2]) && !SPEND.test(near)) continue;
    const spend = SPEND.test(before) || /^\s*(?:rupees |rs |₹|रुपये |rupaye )?(?:is my |budge|a year|per year|yearly|annual|a month|per month|monthly|p\.?a|का बजट|सालाना)/.test(after), cover = COVER.test(after) || /\b(?:cover(?:age)?|sum insured|sum assured)(?: of| is| for)? $/.test(before);
    if (n >= 1e5 && (cover || !spend) && !/\bbudge[td]\b[^,.]*$/.test(before)) out.cover ??= n;
    else out.budget ??= /^\s*(?:rupees |rs )?(?:a|per|every|\/) ?month|^\s*monthly|महीन/.test(after) ? n * 12 : n;
    rest = rest.replace(m[0], " # ");
  }
  // Ages: "I am 28", "parents, 62 and 58", "58 years old". Lengths of time and dates are not ages.
  const AGE = /\b(?:i am|i'm|im|aged?|ages|parents?|mother|father|mom|mum|dad|wife|husband|spouse|son|daughter|kids?|child(?:ren)?|me|she|he|they|sister|brother|is|are|umar|umr)\b[\s,:()-]*(?:is |are |of |who (?:is|are) |aged? )*(\d{1,2})(?:\s*(?:years?|yrs?)(?: old)?)?((?:\s*(?:,|and|&|aur)\s*\d{1,2}\b(?!\s*(?:lakh|crore|k\b|months?|days?)))*)/g;
  for (const m of rest.matchAll(AGE)) { if (/^\s*(?:lakh|crore|k\b|months?|days?|%|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/.test(rest.slice(m.index + m[0].length))) continue; out.ages.push(+m[1], ...(m[2].match(/\d{1,2}/g) || []).map(Number)); }
  for (const m of rest.matchAll(NATIVE_AGE)) out.ages.push(+m[1], ...(m[2].match(/\d{1,2}/g) || []).map(Number));
  if (!out.ages.length) for (const m of rest.matchAll(/\b(\d{1,2})\s*(?:(?:years?|yrs?)(?: old| ka| ki)?\b(?!\s*(?:term|policy|plan|cover|waiting))|(?:साल|वर्ष|বছর|வயது|ఏళ్ల|વર્ષ|ವರ್ಷ|വയസ്സ|ਸਾਲ|سال|ବର୍ଷ)(?!\s*(?:का |की |के )?(?:प्लान|टर्म|पॉलिसी|कवर|बाद)))/g)) out.ages.push(+m[1]);
  out.ages = out.ages.filter(a => a <= 99).slice(0, 6);
  if (!out.kind) out.kind = /\b(?:parents?|mother|father|diabet\w*|bp|illness|room rent|co-?pay|maternity|family floater)\b/.test(t) ? "health" : null;
  // The companies. "Tata" for a health policy is Tata AIG, and for a term plan it is Tata AIA.
  const by = KINDS[out.kind || "health"].by;
  for (const [slug, res] of Object.entries(NAME_RE)) {
    if (insurers && !insurers[slug]) continue; const at = res.findIndex(re => re.test(t)); if (at < 0) continue;
    const kind = insurers?.[slug]?.kind || (/life|^lic$/.test(slug) ? "life" : /health/.test(slug) ? "health" : "general"); if (!by.includes(kind)) continue;
    const said = t.match(res[at]); out.insurers.push({ slug, at: said.index, n: said[0].length });
  }
  // "HDFC Life" names one company. The shorter "HDFC" must not add another one for the same words.
  out.insurers = out.insurers.filter(a => !out.insurers.some(b => b !== a && b.at <= a.at && b.at + b.n >= a.at + a.n && b.n > a.n)).sort((a, b) => a.at - b.at).map(x => x.slug);
  return out;
}

// ---- prices
const bandOf = (bands, age) => bands.find(b => age >= b.from && age <= b.to);
// What these people would pay, each with a cover of their own. Insurers charge by city, so there is a lowest and a highest price.
// With several versions of one policy, such as Silver and Gold, the one that costs least is shown and named.
export function priceFor(charts, ages, cover) {
  if (!charts?.length || !ages.length) return null; const by = new Map();
  for (const c of charts) {
    const at = c.sums.findIndex(s => s >= (cover || Math.min(5e5, c.sums.at(-1)))); if (at < 0) continue;
    const each = ages.map(a => bandOf(c.bands, a)?.pay[at]); if (each.some(x => !x)) continue;
    by.set(c.plan, [...(by.get(c.plan) || []), { zone: c.zone, sum: c.sums[at], pay: each.reduce((a, b) => a + b, 0), chart: c }]);
  }
  const plans = [...by].map(([plan, all]) => { const sum = Math.min(...all.map(z => z.sum)), same = all.filter(z => z.sum === sum).sort((a, b) => a.pay - b.pay); return { plan, cover: sum, from: same[0].pay, to: same.at(-1).pay, where: same.length === 1 ? same[0].zone : null, people: ages.length, source: same[0].chart.source, page: same[0].chart.page, seen: same[0].chart.seen }; });
  return plans.sort((a, b) => a.cover - b.cover || a.from - b.from)[0] || null;
}

// ---- the list
const months = s => { const t = low(s), m = t.match(/(\d+)\s*(?:consecutive |continuous )*(month|year)/); if (m) return +m[1] * (m[2] === "year" ? 12 : 1); const w = { one: 1, two: 2, three: 3, four: 4 }, y = t.match(/\b(one|two|three|four)\b (?:consecutive |continuous )*year/); return y ? w[y[1]] * 12 : null; };
// An insurer files the same policy again each time it changes. Only the latest filing is shown.
const filed = u => [+(u.match(/(\d\d)\d{3}V/)?.[1] || 0), +(u.match(/V(\d\d)/)?.[1] || 0)];
function newest(rows) {
  const by = new Map(); for (const r of rows) { const k = `${r.insurer}|${low(r.name)}`, was = by.get(k), [y, v] = filed(r.uin), [wy, wv] = was ? filed(was.uin) : [-1, -1]; if (!was || y > wy || (y === wy && v > wv)) by.set(k, r); }
  return [...by.values()];
}
// Cars and two-wheelers: one line for each insurer, so that all of them can be seen. With one or two insurers named, all of their policies.
function shopMotor(kind, ask, { rows, insurers }) {
  const v = ask.vehicle || {}, set = setPrice(kind, v.size || {}), want = v.extras || [], part = v.part || "full", few = ask.insurers.length > 0 && ask.insurers.length < 3;
  const all = newest(rows).filter(r => KINDS[kind].in.includes(r.category) && !NOT_FOR_OWNERS.test(r.name)).map(r => ({ ...r, part: partOf(r.name), long: isLong(r.name) }));
  const sold = [...new Set(all.map(r => r.insurer))], from = all.filter(r => !ask.insurers.length || ask.insurers.includes(r.insurer)), only = from.filter(r => r.part === part), mine = v.part && only.length ? only : from, fits = mine.filter(r => r.part === part && (part !== "third" || r.long === !!v.brand_new));
  const has = r => want.filter(k => EXTRAS[k][1].test(r.addons?.say || "")), told = r => ["covers", "addons", "cashless", "excess", "wear", "pays"].filter(k => r[k]).length;
  const better = (a, b) => (a.part === part ? 0 : 1) - (b.part === part ? 0 : 1) || has(b).length - has(a).length || (a.long === !!v.brand_new ? 0 : 1) - (b.long === !!v.brand_new ? 0 : 1) || told(b) - told(a) || a.name.length - b.name.length;
  const show = r => ({ ...r, has: has(r), count: mine.filter(x => x.insurer === r.insurer).length, price: null, budget: set && ask.budget && set.year > ask.budget ? "over" : null, wait: null }), name = r => insurers[r.insurer]?.short || r.insurer;
  const list = (few ? (v.part ? fits.length ? fits : mine : mine).sort(better) : [...new Set(mine.map(r => r.insurer))].map(s => mine.filter(r => r.insurer === s).sort(better)[0])).map(show).sort((a, b) => b.has.length - a.has.length || (few ? better(a, b) : 0) || name(a).localeCompare(name(b)));
  const absent = Object.values(insurers).filter(i => ["shriram-general-insurance", "kshema-general-insurance"].includes(i.slug) && !sold.includes(i.slug) && (!ask.insurers.length || ask.insurers.includes(i.slug)));
  return { kind, label: KINDS[kind].label, motor: { set, part, extras: want.map(k => EXTRAS[k][0]), one_each: !few, policies: mine.length, companies: new Set(mine.map(r => r.insurer)).size, absent: absent.map(i => ({ name: i.short, website: i.website })) }, total: list.length, too_old: 0, list: list.slice(0, 30), none: ask.insurers.filter(s => !sold.includes(s)).map(s => insurers[s]?.short || s), priced: 0 };
}
export function shop(ask, { rows, insurers, limit = 12 }) {
  if (ask.kind === "car" || ask.kind === "bike") return shopMotor(ask.kind, ask, { rows, insurers });
  const kind = ask.kind || "health", types = KINDS[kind].in, adults = ask.ages.filter(a => a >= 18);
  const all = newest(rows).filter(r => types.includes(r.category) && (ask.special || !SPECIAL.test(r.name)) && (!ask.insurers.length || ask.insurers.includes(r.insurer)));
  const fits = r => { const e = r.entry; if (!ask.ages.length) return true; if (r.category === "health-senior" && !adults.some(a => a >= 50)) return false; return !e || ask.ages.every(a => a <= e.to) && (adults.length ? adults.every(a => a >= e.from) : true); };
  const list = all.filter(fits).map(r => {
    const price = priceFor(r.charts, ask.ages, ask.cover), over = price && ask.budget ? price.from > ask.budget ? "over" : price.to > ask.budget ? "some" : "within" : null;
    return { ...r, price, budget: over, wait: r.ped ? months(r.ped.say) : null };
  });
  // The order is by facts that anyone can check: fits the budget, then has a price, then the shorter wait for an old illness, then the name.
  // Without ages there is no price yet, only a chart to read it from.
  const shown = p => ask.ages.length ? p.price : p.charts;
  const rank = p => ask.cheapest ? p.price ? 0 : 1 : p.budget === "within" ? 0 : p.budget === "some" ? 1 : p.budget === "over" ? 3 : 2;
  list.sort((a, b) => rank(a) - rank(b) || (ask.cheapest && a.price && b.price ? a.price.from - b.price.from : 0) || (shown(a) ? 0 : 1) - (shown(b) ? 0 : 1) || (a.table ? 0 : 1) - (b.table ? 0 : 1) || (a.wait ?? 999) - (b.wait ?? 999) || a.name.localeCompare(b.name));
  const found = [...new Set(all.map(r => r.insurer))], none = ask.insurers.filter(s => !found.includes(s));
  return { kind, label: KINDS[kind].label, total: list.length, too_old: all.length - list.length, list: list.slice(0, limit), none: none.map(s => insurers[s]?.short || s), priced: list.filter(shown).length };
}
