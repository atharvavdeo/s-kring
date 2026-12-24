// Finds signs of forgotten policies: in a bank statement, and in a half-remembered name. All of it is plain code
// on this device. Nothing here says that a policy exists or will pay: it says what to ask, and whom.
import { datesIn, insurerIn } from "./cover.js";

// Money as a statement writes it: "436.00", "1,25,000.00", "436 Dr".
const sums = text => [...String(text).matchAll(/(?<![\d/.:-])(\d{1,3}(?:,\d{2,3})+|\d{1,8})(?:\.(\d{2}))?(?![\d/:-])/g)].map(m => ({ n: Number(m[1].replace(/,/g, "")), exact: m[2] !== undefined || /,/.test(m[1]), at: m.index }));
const glued = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "");
// How insurers appear in a statement, written together and cut short.
const SHORT = [['licofindia|lifeinsurancecorp|^lic\\d|licpremium|licrenewal', "lic"], ['hdfclife|hdfcstandardlife', "hdfc-life-insurance"], ['sbilife', "sbi-life-insurance"], ['icicipru', "icici-life-insurance"], ['maxlife|axismaxlife', "axis-max-life-insurance"], ['tataaia', "tata-aia-life-insurance"], ['bajajallianzlife|bajajlife', "bajaj-life-insurance"], ['kotaklife|kotakmahindralife', "kotak-mahindra-life-insurance"], ['pnbmetlife', "pnb-metlife-insurance"], ['reliancenippon|indusindnippon', "indusind-nippon-life-insurance"], ['birlasunlife|absli', "aditya-birla-sunlife-insurance"], ['canarahsbclife', "canara-hsbc-life-insurance"], ['shriramlife', "shriram-life-insurance"], ['indiafirst', "indiafirst-life-insurance"], ['starhealth', "star-health-and-allied-insurance"], ['carehealth|religarehealth', "care-health-insurance"], ['nivabupa|maxbupa', "niva-bupa-health-insurance"], ['manipalcigna|cignattk', "manipal-cigna-health-insurance"], ['birlahealth', "aditya-birla-health-insurance"], ['hdfcergo', "hdfc-ergo-general-insurance"], ['icicilombard', "icici-lombard-general-insurance"], ['bajajallianzgen|bajajallianz|bajajgeneral', "bajaj-general-insurance"], ['tataaig', "tata-aig-general-insurance"], ['newindiaassu', "new-india-assurance"], ['unitedindiains', "united-india-insurance"], ['orientalins', "oriental-insurance"], ['nationalinsurance', "national-insurance"], ['sbigeneral', "sbi-general-insurance"], ['iffcotokio', "iffco-tokio-general-insurance"], ['godigit', "go-digit-general-insurance"], ['ackogeneral|ackotech|\\backo', "acko-general-insurance"], ['cholams|cholamandalamms', "cholamandalam-ms-general-insurance"], ['royalsundaram', "royal-sundaram-general-insurance"], ['reliancegeneral|indusindgeneral', "indusind-general-insurance"]].map(([re, slug]) => [new RegExp(re), slug]);
const NOT_POLICY = /housing|lichfl|lic ?hf|mutual fund|\bamc\b|home ?loan/i;

// Things other than an insurer's name. "fact" is the question in the rules that this answers.
const SIGNS = [
  { key: "jjby", fact: "jjby_debit", re: /pmjjby|pmjjy|jeevan ?jyoti/i, amount: [436, 342, 228, 114, 330], alone: 436, title: "PMJJBY life cover", worth: "Can pay ₹2 lakh for a death from almost any cause.", next: "Ask the bank branch for the PMJJBY claim form." },
  { key: "sby", fact: "sby_debit", re: /pmsby|suraksha ?bima/i, amount: [20, 12], title: "PMSBY accident cover", worth: "Can pay ₹2 lakh after a fatal accident, or for a lasting disability.", next: "Ask the bank branch for the PMSBY claim form." },
  { key: "apy", fact: "apy", re: /\bapy\b|atal ?pension/i, title: "Atal Pension Yojana", worth: "The husband or wife can go on with it, or the savings are paid out.", next: "Ask the bank branch where the money was cut." },
  { key: "nps", fact: "nps", re: /\bnps\b|nps ?trust|national ?pension|\bpran\b/i, title: "National Pension System (NPS)", worth: "The savings go to the nominee or the heirs.", next: "Look for the PRAN card, or ask the bank." },
  { key: "pf", fact: "pf_member", re: /\bepfo?\b|provident ?fund|\buan\b/i, title: "Provident fund", worth: "There may be savings, a family pension and EDLI insurance.", next: "Ask the employer for the UAN." },
  { key: "savings", fact: "govt_savings", re: /\bppf\b|sukanya|\bssy\b|\bscss\b|\bnsc\b|kisan vikas/i, title: "PPF or post office savings", worth: "The balance goes to the nominee or the heirs.", next: "Look for the passbook, then go to that branch." },
  { key: "pli", fact: "life_policy", re: /\br?pli\b|postal ?life/i, title: "Postal Life Insurance", worth: "A life policy from the post office.", next: "Take the statement to the post office and ask for the policy number." },
  { key: "shares", fact: "shares", re: /mutual ?fund|\bmf ?sip\b|\bsip\b|zerodha|groww|upstox|\bcams\b|kfin|indian clearing|\biccl\b|\bdemat\b/i, title: "Shares or mutual funds", worth: "They pass to the nominee or the heirs.", next: "Look for a yearly statement, or ask the broker or the fund." },
  { key: "locker", fact: "locker", re: /locker/i, title: "Bank locker", worth: "Policies and certificates are often kept inside.", next: "Ask the branch who may open it." },
  { key: "loan", re: /\bemi\b|\bloan\b|lichfl|lic ?hf|housing ?fin/i, title: "A loan", worth: "Many loans carry life cover that pays off the rest.", next: "Ask the lender for the insurance certificate." },
];
const KIND = { life: "life", health: "health" };

// rows: [{ page, text }] from cover.js. day: the day that matters, or today.
export function readStatement(rows, { insurers = {}, day, country = "IN" } = {}) {
  const found = new Map(); let date = null, lines = 0;
  const put = (key, base, hit) => { const f = found.get(key) || { key, ...base, hits: [] }; f.hits.push(hit); found.set(key, f); };
  for (const [i, row] of rows.entries()) {
    const text = row.text, [d] = datesIn(text, country); if (d && d.at < 30) { date = d.value; lines++; }
    // A long description runs over to the next line, which has no date of its own.
    const under = rows[i + 1], more = under && under.page === row.page && under.text.length < 70 && !/[.!?]\s+[A-Z]|\bpage\b|statement/i.test(under.text) && !datesIn(under.text, country).length ? under.text : "", words = `${text} ${more}`, money = sums(text).filter(x => x.exact && !(d && x.at === d.at)), hit = { date: d ? d.value : date, amount: money[0]?.n ?? null, quote: text.replace(/\s+/g, " ").slice(0, 160), page: row.page };
    if (!money.length || !d) continue; // headings, addresses and advertisements have no date with a sum
    if (/\bbalance\b.*(forward|b\/f)|opening balance|closing balance/i.test(text)) continue;
    let named = false;
    for (const s of SIGNS) if (s.re.test(words)) { named = true; const sum = s.amount?.find(a => money.some(m => m.n === a)); put(s.key, { ...pick(s), sure: true }, { ...hit, amount: sum ?? hit.amount }); }
    if (!named && money[0].n === 436) { const s = SIGNS[0]; put(s.key, { ...pick(s), sure: false }, { ...hit, amount: 436 }); named = true; }
    if (NOT_POLICY.test(words)) continue;
    const g = glued(words), slug = SHORT.find(([re]) => re.test(g))?.[1] || (/\blic\b/i.test(words) ? "lic" : insurerIn(words, insurers)?.slug), who = slug && insurers[slug];
    // Money that came in from an insurer is a payment, not a premium. It still shows that a policy exists.
    if (who && !found.get("jjby")?.hits.some(h => h.quote === hit.quote) && !found.get("sby")?.hits.some(h => h.quote === hit.quote)) put(`insurer:${slug}`, { title: who.name, insurer: slug, kind: KIND[who.kind] || (/motor|vehicle|car|two ?wheel/i.test(words) ? "motor" : /health|mediclaim/i.test(words) ? "health" : "other"), fact: who.kind === "life" ? "life_policy" : null, worth: who.kind === "life" ? "A life policy may pay the family." : "This may be health, car or accident cover.", next: "Ask this company for every policy in the person's name, with the name, date of birth and PAN.", sure: SHORT.some(([re, x]) => x === slug && re.test(glued(text))) || /\blic\b/i.test(text) || insurerIn(text, insurers)?.slug === slug }, hit);
    else if (!who && !named && /\b(insurance|insur|premium|bima|assurance|policy)\b/i.test(words) && !/premium (account|savings|banking|card)/i.test(words)) put("unnamed", { title: "An insurance payment, company not named", worth: "The statement does not say who was paid.", next: "Ask the bank who received it. Show them this line.", fact: null, sure: false }, hit);
  }
  const list = [...found.values()].map(f => { const last = [...f.hits].sort((a, b) => a.date < b.date ? 1 : -1)[0]; return { ...f, last, times: f.hits.length, ...(["jjby", "sby"].includes(f.key) && { covers: inYear(last.date, day) }) }; });
  return { finds: list.sort((a, b) => rank(b) - rank(a) || b.times - a.times), dated: lines, statement: lines >= 3 };
}
const pick = ({ key, fact, title, worth, next }) => ({ key, fact: fact || null, title, worth, next });
const rank = f => (f.key.startsWith("insurer:") ? 4 : ["jjby", "sby", "pli"].includes(f.key) ? 5 : f.key === "unnamed" ? 3 : f.key === "loan" ? 0 : 2) + (f.sure ? .5 : 0);
// Both schemes run from 1 June to 31 May. The money for a year is cut from May on.
export function inYear(paid, day) { if (!paid || !day) return false; const y = Number(day.slice(0, 4)) - (day.slice(5) < "06-01" ? 1 : 0); return paid >= `${y}-05-01` && paid <= `${y + 1}-04-30` && paid <= day; }

// ---- a name that is only half remembered
// The Indian scripts share one plan in Unicode: the same sound stands at the same place in each block. So one table
// turns every one of them into Latin sounds. Tamil writes some sounds with one letter, so it stays a guess.
const SOUND = { 0x15: "k", 0x16: "k", 0x17: "g", 0x18: "g", 0x19: "ng", 0x1a: "c", 0x1b: "c", 0x1c: "j", 0x1d: "j", 0x1e: "n", 0x1f: "t", 0x20: "t", 0x21: "d", 0x22: "d", 0x23: "n", 0x24: "t", 0x25: "t", 0x26: "d", 0x27: "d", 0x28: "n", 0x29: "n", 0x2a: "p", 0x2b: "f", 0x2c: "b", 0x2d: "b", 0x2e: "m", 0x2f: "y", 0x30: "r", 0x31: "r", 0x32: "l", 0x33: "l", 0x34: "l", 0x35: "v", 0x36: "s", 0x37: "s", 0x38: "s", 0x39: "h", 0x01: "n", 0x02: "n" };
const latin = s => [...String(s).normalize("NFC")].map(c => { const n = c.codePointAt(0); return n < 0x900 || n > 0xd7f ? c : (n >= 0x964 && n <= 0x965) ? " " : SOUND[(n - 0x900) % 0x80] ?? ""; }).join("");
const bones = w => w.replace(/ph/g, "f").replace(/ch/g, "c").replace(/sh/g, "s").replace(/([kgjtdb])h/g, "$1").replace(/w/g, "v").replace(/z/g, "j").replace(/x/g, "ks").replace(/q/g, "k").replace(/c(?=[kao])/g, "k").replace(/[aeiouy]/g, "").replace(/(.)\1+/g, "$1").replace(/m(?=[bp])/g, "n");
const LEAVE = new Set('the of and co company limited ltd insurance insurence insurans policy polisi plan india new something some thing like maybe may be was is it called name named with from type one had have he she they my his her father mother papa kuch wala wali ki ka ke ek naam tha thi or i am looking look for an old find finding search cannot cant can not do dont don know which what remember forgot lost my our there think with bought taken took please help me it s t purani khoya'.split(" "));
const split = s => latin(String(s).normalize("NFKC").toLowerCase().replace(/[’'\x22]s?\b/g, " ")).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(w => w && !LEAVE.has(w));
function off(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; }
function alike(q, w) {
  if (q === w) return 1; if (q.length > 3 && w.startsWith(q)) return .9; const n = off(q, w); if (q.length > 4 && n === 1) return .85; if (q.length > 7 && n === 2) return .75;
  const a = bones(q), b = bones(w); return a.length > 1 && a === b && (q.length > 3 || !/[aeiou]/.test(q)) ? .8 : a.length > 3 && off(a, b) === 1 ? .5 : 0;
}
// Schemes that people remember by name: PMJJBY, Atal Pension and so on.
export const signsIn = text => SIGNS.filter(s => s.re.test(latin(text)) && !["loan", "locker"].includes(s.key)).map(pick);
// { insurers: [{ slug, name }], policies: [{ uin, name, insurer, score }] }, best first.
export function guess(text, { policies = [], insurers = {} }, limit = 6) {
  const q = split(text).slice(0, 8); if (!q.length) return { insurers: [], policies: [] };
  const brand = Object.entries(insurers).map(([slug, i]) => { const name = split(`${i.name} ${i.short || ""}`).filter(w => !["life", "general", "health", "assurance", "corporation"].includes(w)); return { slug, name: i.name, hit: q.map(w => Math.max(0, ...name.map(n => alike(w, n)))) }; }).filter(b => b.hit.some(x => x >= .75));
  const spelled = insurerIn(latin(text), insurers), best = Math.max(0, ...brand.map(b => b.hit.reduce((a, x) => a + x, 0))), firms = brand.filter(b => b.hit.reduce((a, x) => a + x, 0) >= best - .1).map(b => b.slug); if (spelled && !firms.includes(spelled.slug)) firms.unshift(spelled.slug);
  // Words that name the company are not looked for in the policy's own name.
  const rest = q.filter((w, n) => !brand.some(b => firms.includes(b.slug) && b.hit[n] >= .75)), seen = new Set(), out = [];
  if (rest.length) for (const p of policies) {
    const name = split(p.name), hits = rest.map(w => Math.max(0, ...name.map(n => alike(w, n)))), good = hits.filter(x => x >= .5).length; if (good < Math.ceil(rest.length * .6)) continue;
    const score = hits.reduce((a, x) => a + x, 0) / rest.length + good / (name.length + 2) * .3 + (firms.includes(p.insurer) ? .8 : firms.length ? -.6 : 0) - (p.gone ? .05 : 0) - (/rider|group/i.test(p.name) && !/rider|group/i.test(text) ? .25 : 0); if (score > .55) out.push({ uin: p.uin, name: p.name, insurer: p.insurer, score });
  }
  const top = out.sort((a, b) => b.score - a.score || (a.name < b.name ? -1 : 1)).filter(p => { const k = `${p.insurer}:${split(p.name).join(" ")}`; return !seen.has(k) && seen.add(k); }).slice(0, limit);
  return { insurers: (firms.length ? firms : [...new Set(top.filter(p => p.score >= top[0].score - .1).map(p => p.insurer))]).slice(0, 4).filter(s => insurers[s]).map(slug => ({ slug, name: insurers[slug].name })), policies: top };
}
