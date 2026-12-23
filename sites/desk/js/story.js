// Reads a story told in free words, with code and no model: "My husband died in a road crash yesterday".
// It only proposes. Every detail found here is read back, and counts after the person says yes.
import { clean } from "../engine/clean.js";
import { dayWordIn, readYesNo } from "../engine/parse.js";
import { MONTHS } from "../engine/dates.js";

const low = s => clean(s).toLowerCase().replace(/[’ʼ]/g, "'");
// ---- numbers said aloud, to pick from a list
const NUMBER = [
  "1 one ek एक এক ఒకటి ஒன்று એક ایک ಒಂದು ଏକ ഒന്ന് ਇੱਕ un une uno una", "2 two do दो दोन দুই రెండు இரண்டு બે دو ಎರಡು ଦୁଇ രണ്ട് ਦੋ deux dos", "3 three teen तीन তিন మూడు மூன்று ત્રણ تین ಮೂರು ତିନି മൂന്ന് ਤਿੰਨ trois tres", "4 four char chaar चार চার నాలుగు நான்கு ચાર چار ನಾಲ್ಕು ଚାରି നാല് ਚਾਰ quatre cuatro",
  "5 five paanch पांच", "6 six chhe छह", "7 seven saat सात", "8 eight aath आठ", "9 nine nau नौ", "10 ten das दस", "11 eleven", "12 twelve", "13 thirteen", "14 fourteen"].map(l => new Set(l.split(" ").map(low)));
const ORDINAL = ["first 1st pehla pahla पहला premier première primero primera", "second 2nd doosra dusra दूसरा deuxième segundo segunda", "third 3rd teesra तीसरा troisième tercero tercera", "fourth 4th chautha चौथा", "fifth 5th", "sixth 6th", "seventh 7th", "eighth 8th", "ninth 9th", "tenth 10th"].map(l => new Set(l.split(" ").map(low)));
// What a microphone often writes when someone says a number on its own.
const SOUNDS = { won: 1, to: 2, too: 2, tu: 2, tree: 3, free: 3, for: 4, fore: 4 };
const FILLER = new Set("i i'd i'll we you my me the a an and it's its is it that this please ok okay so well um uh hmm say said saying again already told will would like want need to go going with for choose chose choosing chosen pick picked picking select selected take option options number no. answer choice one's think guess mera meri wala wali number chuno chunta chunti hai हैं है मैं नंबर वाला चुनता चुनती चुनो".split(" ").map(low));
const tokens = t => low(t).replace(/[^\p{L}\p{M}\p{N}'.]+/gu, " ").split(" ").map(w => w.replace(/^[.']+|[.']+$/g, "")).filter(Boolean);
// "one", "I choose 1", "the second one", "number three". Several numbers come back together. Anything else in the words means it was not a pick.
export function numbersIn(text, most) {
  const all = tokens(text), out = []; let ordinal = false;
  if (all.length === 1 && SOUNDS[all[0]] <= most) return [SOUNDS[all[0]]];
  for (const w of all) {
    const o = ORDINAL.findIndex(s => s.has(w)); if (o >= 0) { out.push(o + 1); ordinal = true; continue; }
    if (w === "last") { out.push(most); ordinal = true; continue; }
    const n = NUMBER.findIndex(s => s.has(w)); if (n >= 0) { if (!(ordinal && w === "one")) out.push(n + 1); continue; }
    if (!FILLER.has(w)) return [];
  }
  return out.length && out.every(n => n >= 1 && n <= most) ? [...new Set(out)] : [];
}

// ---- yes and no, as people say them
const POLITE = new Set("they did he she it was is were are has have had i we do does there sir madam ji please of course absolutely correct right exactly that's that not didn't don't doesn't wasn't isn't hasn't haven't thanks thank you all ok okay hai tha thi the sahi bilkul है था थी जी सही".split(" ").map(low));
const RIGHT = /^(that'?s |that is |it'?s |it is |all )*(correct|right|true|exactly|perfect|good|fine|sahi( hai)?|theek( hai)?|thik( hai)?|सही( है)?|ठीक( है)?)$/, WRONG = /^(that'?s |that is |it'?s |it is )*(wrong|not right|not correct|incorrect|false|galat( hai)?|गलत( है)?)$/;
export function plainYesNo(text) {
  const t = low(text).replace(/[.!?।۔]+$/, "").trim(); if (RIGHT.test(t)) return true; if (WRONG.test(t)) return false;
  const r = readYesNo(text); if (r.status === "ok") return r.value; if (r.status !== "confirm") return null;
  const rest = tokens(text).slice(1); if (r.value && rest.some(w => /^(not|\w+n't)$/.test(w))) return null;
  return rest.every(w => POLITE.has(w) || w === tokens(text)[0]) ? r.value : null;
}

// ---- the piece of a sentence that holds the answer
const MONTH_WORD = `(?:${MONTHS.map(m => `${m.slice(0, 3)}(?:${m.slice(3)})?${m === "September" ? "|sept" : ""}`).join("|")})`.toLowerCase();
const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const digits = t => t.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g, w => COUNT[w]);
const DATES = [/(?<!\d)\d{4}-\d{1,2}-\d{1,2}(?!\d)/, /(?<!\d)\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}(?!\d)/, new RegExp(`(?<!\\d)\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH_WORD}\\b\\.?,?(?: \\d{4}\\b)?`), new RegExp(`\\b${MONTH_WORD} \\d{1,2}(?:st|nd|rd|th)?\\b,?(?: \\d{4}\\b)?`), /\bday before yesterday\b/, /\b\d{1,3} days? (?:ago|back)\b/, /\b(?:last )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/];
export function dateIn(text) {
  const t = digits(low(text)); for (const re of DATES) { const m = t.match(re); if (m) return m[0].replace(/ of /, " ").replace(/ back$/, " ago").trim(); }
  if (/\b(last night|yesterday)\b/.test(t)) return "yesterday"; if (/\b(this (morning|afternoon|evening)|tonight|today|just now|an? hour ago|\d+ (hours?|minutes?) ago)\b/.test(t)) return "today";
  return dayWordIn(text)?.word || null;
}
export function pieceFor(type, text) {
  const t = digits(low(text)), only = re => { const m = [...t.matchAll(re)]; return m.length === 1 ? m[0][0].trim() : null; };
  if (type === "date") return dateIn(text);
  if (type === "int") return only(/\d+/g);
  if (type === "money") return only(/(?:₹|\$|rs\.?|rupees)?\s*\d[\d,.]*\s*(?:lakhs?|lacs?|crores?|thousand|hundred|k)?(?![\d])/g)?.replace(/[.,]$/, "") ?? null;
  if (type === "months") return only(/\d+(?:\.\d+)? (?:years?|months?|saal|mahine)(?: (?:and )?\d+ months?)?/g);
  if (type === "hours") return only(/\d+(?:\.\d+)? (?:hours?|minutes?|days?)/g);
  return null;
}

// ---- what happened
const VEHICLE = "(?:car|bike|scooter|scooty|motorcycle|motorbike|truck|lorry|bus|auto|rickshaw|van|jeep|taxi|cab|tempo|tractor|vehicle|cycle|bicycle)";
const DIED = /\b(died|dies|dead|death|passed away|passed on|expired|killed|lost (?:my|our) (?:\w+ )?(?:husband|wife|father|mother|son|daughter|brother|sister|dad|mum|mom)|no more|demise|mar gay[aei]|maut|guzar gay[aei]|dehant|décédée?|morte?|mort|murió|falleció|muerte)\b|मौत|मृत्यु|देहांत|निधन|गुज़र ग|गुजर ग|मर ग|মারা গ|মৃত্যু|मृत्यू|वारले|వారు చనిపో|చనిపో|మరణ|இறந்|மரண|காலமான|મૃત્યુ|અવસાન|انتقال|موت|وفات|ಸತ್ತ|ಮರಣ|ತೀರಿಕೊಂಡ|ନିଧନ|ମୃତ୍ୟୁ|ମରିଗ|മരിച്ച|മരണ|ਮੌਤ|ਗੁਜ਼ਰ ਗ/;
const CRASHED = new RegExp(`\\b(?:road|traffic|${VEHICLE}) (?:accident|crash|collision)|\\b(?:crash|crashed|collision|collided|run over|ran over|hit and run|hit-and-run)\\b|\\b${VEHICLE}\\b.{0,30}\\b(?:hit|hits|skidded|overturned|rammed|knocked)\\b|\\b(?:hit|rammed|knocked)\\b.{0,30}\\b${VEHICLE}\\b|\\baccident(?: ho gaya)?\\b|\\bhadsa\\b|\\baccidente\\b`), CRASHED_ELSE = /दुर्घटना|हादस|एक्सीडेंट|अपघात|দুর্ঘটনা|ప్రమాద|యాక్సిడెంట్|விபத்|અકસ્માત|حادث|ایکسیڈنٹ|ಅಪಘಾತ|ଦୁର୍ଘଟଣା|അപകട|റോഡപകട|ਹਾਦਸ|ਦੁਰਘਟਨਾ/;
const WARD = /\b(hospital|hospitali[sz]ed|admitted|icu|surgery|operation|discharged?|aspatal|hôpital)\b|अस्पताल|हॉस्पिटल|হাসপাতাল|रुग्णालय|ఆసుపత్రి|ఆస్పత్రి|மருத்துவமனை|હોસ્પિટલ|ہسپتال|ಆಸ್ಪತ್ರೆ|ଡାକ୍ତରଖାନା|ହସ୍ପିଟାଲ|ആശുപത്രി|ਹਸਪਤਾਲ/;
const NOT_BEFORE = /(?:\b(?:no|not|never|nobody|no one|none|without|didn't|did not|wasn't|isn't|hasn't|haven't|don't|doesn't|nahi|nahin)\b|नहीं)(?:\W+[\p{L}\p{M}']+){0,3}\W*$/u, NOT_AFTER = /^[\p{L}\p{M}]*\W+(?:[\p{L}\p{M}]+\W+){0,1}(?:nahi|nahin|नहीं)/u;
// Found, and not denied: "nobody died" is not a death.
function said(t, re) { const m = t.match(re); if (!m) return null; const before = t.slice(0, m.index).split(/[.,;!?।]|\bbut\b/).at(-1), after = t.slice(m.index + m[0].length); return !(NOT_BEFORE.test(before) || NOT_AFTER.test(after)); }
const WORK = /\b(at work|on duty|in the factory|at the factory|work accident|accident at work|construction site|on site|machine)\b/;

// known: what the case has already, so that "it was on 20 December" is put with the right event.
export function readStory(text, { has = () => true, known = {} } = {}) {
  const t = low(text), out = new Map(), put = (detail, value) => { if (has(detail) && !out.has(detail)) out.set(detail, value); };
  const work = WORK.test(t) && !new RegExp(`\\b${VEHICLE}\\b|\\broad\\b`).test(t), died = said(t, DIED), crash = !work && (said(t, CRASHED) || said(t, CRASHED_ELSE)), ward = said(t, WARD);
  if (died) put("death", "yes"); if (crash) put("crash", "yes"); if (ward) put("hospital", "yes"); if (work && /accident|injur|hurt|fell|machine/.test(t)) { put("work_accident", "yes"); if (!died) put("hospital", "yes"); }
  const inCrash = crash || known.crash, dead = died || known.death;
  if (inCrash) {
    if (died) put("injury", "death"); else if (said(t, /\b(broken|broke|fractured?|surgery|operation|coma|icu|amputat\w*|critical|serious(?:ly)?)\b|\bbone\b|हड्डी/)) put("injury", "grievous"); else if (said(t, /\b(minor|scratch(?:es)?|bruis\w*|small cuts?)\b/)) put("injury", "simple"); else if (/\b(no one|nobody|not|wasn't|weren't|isn't) (?:\w+ )?(?:hurt|injured)\b|\bunhurt\b/.test(t)) put("injury", "none");
    if (/\b(hit and run|hit-and-run|drove (?:off|away)|sped (?:off|away)|ran away|fled|didn't stop|did not stop|escaped|bhaag gay[aei]|bhag gay[aei])\b/.test(t)) put("other_vehicle_known", "no");
    if (new RegExp(`\\b${VEHICLE} (?:has |had )?(?:hit|rammed|knocked|ran over|crashed into)\\b`).test(t)) put("other_vehicle_involved", "yes");
    if (/\b(pedestrian|on foot|crossing (?:the )?(?:road|street)|(?:was|were) walking)\b/.test(t)) put("victim_role", "outside"); else if (/\b(passenger|pillion|sitting behind|back seat)\b/.test(t)) put("victim_role", "passenger");
  }
  if (died && inCrash) put("death_cause", "accident"); else if (dead && /\b(heart attack|cancer|stroke|illness|disease|old age|covid|natural causes|kidney|liver|bimari)\b|बीमारी|दिल का दौरा/.test(t)) put("death_cause", "natural");
  const police = t.match(/\b(?:police|fir)\b|पुलिस/); if (police && (inCrash || known.crash)) put("police_told", /\b(no fir|not|n't|no police|without|haven't|never|yet to|nahi|nahin)\b|नहीं/.test(t.slice(Math.max(0, police.index - 40), police.index + 40)) ? "no" : "yes");
  const when = dateIn(text); if (when) { if (inCrash) put("crash_date", when); else if (dead) put("death_date", when); }
  if (died) { const w = t.match(/\bmy (?:\w+ )?(husband|wife)\b|मेरे (पति)|मेरी (पत्नी)/); if (w) { put("spouse_alive", "yes"); if (w[1] === "husband" || w[2]) put("left_widow", "yes"); } }
  if (dead) { const a = t.match(/\b(?:aged?|was|were|he's|she's) (\d{1,3})(?: years?(?: old)?)?\b(?! (?:days?|weeks?|months?|hours?|km|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/); if (a && +a[1] < 115 && (/\bage|years?|he's|she's/.test(a[0]) || /\b(?:he|she|father|mother|husband|wife|son|daughter|brother|sister) was \d/.test(t))) put("age_at_death", a[1]); }
  const cover = (re, detail) => { const s = said(t, re); if (s !== null) put(detail, s ? "yes" : "no"); };
  cover(/\b(health insurance|health policy|mediclaim|medical insurance)\b/, "health_policy"); if (dead) { cover(/\b(life insurance|life policy|lic policy|lic)\b/, "life_policy"); cover(/\bbank accounts?\b/, "bank_account"); cover(/\b(only earner|main earner|sole earner|only earning member|breadwinner)\b/, "main_earner"); }
  if (/\b(?:insurer|insurance|insurance company|claim|company|they)\b.{0,30}\b(?:refused|rejected|denied|turned down|repudiated)\b|\b(?:refused|rejected|denied)\b.{0,20}\b(?:claim|cashless)\b/.test(t)) { put("insurer_refused", "yes"); if (!dead && !inCrash) put("hospital", "yes"); }
  return [...out].map(([detail, value]) => ({ detail, said: value }));
}

// ---- "Which of these did they have?" The words people use for each.
export const THING_WORDS = { bank_account: /\bbank\b(?! lockers?)|\baccount\b|खाता|बैंक/, locker: /\blockers?\b|लॉकर/, life_policy: /\blife (?:insurance|policy|cover)\b|\blic\b|जीवन बीमा/, jjby_debit: /\bjeevan jyoti\b|\bpmjjby\b|\bjjby\b|\b436\b/, sby_debit: /\bsuraksha\b|\bpmsby\b|\bsby\b/, pf_member: /\bp\.?f\.?\b(?! ?f)|\bprovident\b|\bepf\b/, esic: /\besic?\b/, nps: /\bnps\b|\bnational pension\b/, apy: /\batal\b|\bapy\b/, govt_savings: /\bppf\b|\bpost office\b|\bsavings? certificates?\b|\bsukanya\b/, shares: /\bshares?\b|\bmutual funds?\b|\bstocks?\b|\bdemat\b/, health_policy: /\bhealth (?:insurance|policy|cover)\b|\bmediclaim\b|स्वास्थ्य बीमा/, pmjay_ok: /\bayushman\b|\bpmjay\b|आयुष्मान/ };
export function thingsIn(text, things) { const t = low(text), yes = [], no = []; for (const { fact } of things) { const s = THING_WORDS[fact] && said(t, THING_WORDS[fact]); if (s === true) yes.push(fact); else if (s === false) no.push(fact); } return { yes, no }; }
