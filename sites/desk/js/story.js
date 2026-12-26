// Reads a story told in free words, with code and no model: "My husband died in a road crash yesterday".
// It only proposes. Every detail found here is read back, and counts after the person says yes.
import { clean } from "../engine/clean.js";
import { dayWordIn, readYesNo } from "../engine/parse.js";
import { MONTHS } from "../engine/dates.js";
import { MONTH } from "../engine/words.js";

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
// A month named in any listed language, with its day beside it: "12 नवंबर 2026", "ಡಿಸೆಂಬರ್ 19, 2026", "1er décembre".
function namedMonth(text) {
  const w = low(text).replace(/(\d+)(?!\d)[^\d\s.,/-]*/g, "$1 ").replace(/[,،।۔]/g, " ").split(/[\s./-]+/).filter(x => x && !/^(de|of|del|le|el|को|ko)$/.test(x));
  for (let i = 0; i < w.length; i++) {
    const m = MONTH[w[i]]; if (!m || /^\d/.test(w[i])) continue;
    const day = x => /^\d{1,2}$/.test(x || "") && +x >= 1 && +x <= 31, year = x => /^(19|20)\d\d$/.test(x || ""), said = (d, y) => `${d} ${MONTHS[m - 1]}${y ? ` ${y}` : ""}`.toLowerCase();
    if (day(w[i - 1])) return said(w[i - 1], year(w[i + 1]) ? w[i + 1] : year(w[i - 2]) ? w[i - 2] : ""); if (day(w[i + 1])) return said(w[i + 1], year(w[i + 2]) ? w[i + 2] : year(w[i - 1]) ? w[i - 1] : "");
  }
  return null;
}
export function dateIn(text) {
  const t = digits(low(text)); for (const re of DATES) { const m = t.match(re); if (m) return m[0].replace(/ of /, " ").replace(/ back$/, " ago").trim(); }
  const named = namedMonth(text); if (named) return named;
  // "On 5/12": a day and a month with no year. The page asks which one is which.
  const short = t.match(/(?:\bon|\bdated?|\bsince|\bdate[:,]?|^)\s*(\d{1,2}[/-]\d{1,2})(?![\d/.-]|\s*(?:lakh|crore|km|hours?|days?))/); if (short) return short[1];
  if (/\b(last night|yesterday)\b/.test(t)) return "yesterday"; if (/\b(this (morning|afternoon|evening)|tonight|today|just now|an? hour ago|(?:few|\d+) (hours?|minutes?) ago)\b/.test(t)) return "today";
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
const WORK = /\b(at work|on duty|in the factory|at the factory|work accident|accident at work|construction site|on site|machine|scaffolding)\b/;
const DIED_LATIN = /(?:^|[^\p{L}])(murió|falleció|décédée?|est mort|estmorte|décès de|muerte de)(?=$|[^\p{L}])|ગુજરી ગ|અવસાન/u;
const CRASHED_LATIN = /accident[eé]? de (?:la )?(?:tr[áa]fico|route|voiture|coche|carro)|(?:voiture|camion|moto|bus)\b.{0,20}(?:renvers|percut|heurt)|टक्कर|ধাক্কা|ఢీకొ|ಡಿಕ್ಕಿ|ઠોકર|ଧକ୍କା|ഇടിച്ച|மோதி/;
const BROKEN = /\b(broken?|broke|fractured?|surgery|operation|coma|icu|amputat\w*|critical|serious(?:ly)?|bleeding heavily|cassée?|rota)\b|\bbone\b|हड्डी|(?:हाथ|पैर|टांग|पाँव|पैर की हड्डी) टूट|విరిగ|உடைந்|ভেঙে|ভাঙ|તૂટ|ਟੁੱਟ|ಮುರಿ|ഒടിഞ്ഞ/;
const SICK = /\b(heart attack|cancer|stroke|illness|disease|old age|covid|natural causes|kidney|liver|bimari|sickness|maladie|enfermedad)\b|बीमारी|दिल का दौरा|हार्ट अटैक|நோய|অসুখ|রোগে|అనారోగ్య|બીમારી|ಅನಾರೋಗ್ಯ|ಕಾಯಿಲೆ|അസുഖ|ਬਿਮਾਰੀ|आजारपण/;
const SUM = /(?:₹|\brs\.?|\brupees)?\s*(\d[\d,.]*)\s*(lakhs?|lacs?|crores?|thousand|k\b|लाख|हज़ार|हजार|লাখ|లక్షల?|லட்சம்|લાખ|ಲಕ್ಷ|ലക്ഷം|ਲੱਖ|ଲକ୍ଷ)?/g;
const SCALE = { लाख: "lakh", लাখ: "lakh", "লাখ": "lakh", "లక్ష": "lakh", "లక్షల": "lakh", "லட்சம்": "lakh", "લાખ": "lakh", "ಲಕ್ಷ": "lakh", "ലക്ഷം": "lakh", "ਲੱਖ": "lakh", "ଲକ୍ଷ": "lakh", हज़ार: "thousand", हजार: "thousand" };
// The one sum of money in a sentence. Years, ages and dates are not money.
function sumIn(s) {
  const t = s.replace(/\b\d{1,2}(?:st|nd|rd|th)?(?: of)? [\p{L}]+ \d{4}\b/gu, " ").replace(/\b(19|20)\d\d\b(?!\s*(?:lakh|crore|rs|rupee))/g, " "), all = [...t.matchAll(SUM)].filter(m => m[2] || /₹|rs|rupee/.test(m[0]) || +m[1].replace(/[,.]/g, "") >= 1000);
  return all.length === 1 ? `${all[0][1].replace(/[.,]$/, "")}${all[0][2] ? ` ${SCALE[all[0][2]] || all[0][2]}` : ""}` : null;
}
// The sentences that tell something. "What should I do?" tells nothing, so it is left out.
export function statements(text) {
  return String(text ?? "").split(/(?<=[.!?।۔\n])\s+/).map(s => /[?؟]\s*$/.test(s) ? s.replace(/(?:^|[,;]|\band\b|\bso\b|\bbut\b)?\s*\b(?:what|how|where|which|who|when|why|can|could|should|will|do|does|did|is|are|am|kya|kaise|kaun)\b[^,;]*[?؟]\s*$/i, "") : s).map(s => s.trim()).filter(Boolean).join(" ");
}

// What a vehicle office's answer says about insurance on the day: "yes", "no" or null when it is not clear.
// The office may word it freely, so a "no" is looked for first, and questions and conditions are left out.
const NOT_INSURED = /\buninsured\b|(?:\b(?:not|never)|n't) (?:\w+ )?(?:insured|covered|active|valid|in force)\b|\bno (?:\w+ )?(?:insurance|insurer|policy|cover)\b|\bnot on (?:that|the) (?:day|date)\b|\b(?:expired|lapsed)\b/;
const INSURED = /\binsured by\b|\binsured (?:it|this|that|the|[a-z]{2} ?\d{1,2})\b|\b(?:insured|covered|active|valid|in force) (?:on|that)\b/;
export function insuredIn(text) {
  const told = String(text ?? "").toLowerCase().replace(/’/g, "'").split(/(?<=[.!?])\s+|\n+/).filter(s => !/\?\s*$|\b(?:if|whether)\b/.test(s)).join("\n").replace(/(?:\bnot|n't) (?:expired|lapsed)\b/g, "");
  return NOT_INSURED.test(told) ? "no" : INSURED.test(told) ? "yes" : null;
}

// "Which is the best health insurance?" is a question about buying. It does not say that they have a policy.
export const wantsNew = text => { const t = low(text); return /\b(buy|buying|purchase|suggest|recommend|budge[td]|cheap(?:er|est)?|best|compare|comparison|shortlist|looking for|want|need|find me|find .{0,40}\bfor (?:me|us|my)|show me|which|options?|kharid\w*)\b|खरीद|बजट|सबसे अच्छ|बताओ|बताइए/.test(t) && /\b(polic(?:y|ies)|insurances?|insurers?|plans?|mediclaim|bima)\b|पॉलिसी|बीमा|इंश्योरेंस/.test(t) && !/\b(claim\w*|refus\w*|reject\w*|den(?:y|ied)|died|dead|death|passed away|accident happened|crash\w*|hospital\w*|lost|my (?:policy|insurance|plan)|letter|forms?|papers?|documents?|owed|nominee|cashless|settle\w*|add|forgot\w*|missing|was called|(?:an|some|this|that) old|(?:his|her|their) (?:\w+ )?(?:polic(?:y|ies)|insurances?|plans?))\b/.test(t); };
// known: what the case has already, so that "it was on 20 December" is put with the right event.
export function readStory(text, { has = () => true, known = {} } = {}) {
  const t = low(text), out = new Map(), put = (detail, value) => { if (value && has(detail) && !out.has(detail)) out.set(detail, value); }, is = re => said(t, re) === true;
  const parts = t.split(/(?<=[.!?।۔])\s+(?!\d)|[;\n]/).filter(Boolean), part = re => parts.find(p => said(p, re));
  const work = WORK.test(t) && !new RegExp(`\\b${VEHICLE}\\b|\\broad\\b`).test(t), died = said(t, DIED) || (said(t, DIED) === null && said(t, DIED_LATIN)), crash = !work && (said(t, CRASHED) || said(t, CRASHED_ELSE) || said(t, CRASHED_LATIN)), ward = said(t, WARD);
  const held = /\b(?:not (?:giving|releasing|handing over)|won't (?:give|release)|holding|refus\w+ to (?:give|release)|hold) (?:us |me |back )?(?:the |his |her )?(?:dead )?body\b/.test(t);
  if (died) put("death", "yes"); if (crash) put("crash", "yes"); if (ward) put("hospital", "yes"); if (work && /accident|injur|hurt|fell|machine/.test(t)) { put("work_accident", "yes"); if (!died) put("hospital", "yes"); }
  if (!died && !crash && !ward && !work && !known.death && !known.crash && has("bank_trouble") && readTrouble(t, parts, put, known.bank)) return [...out].map(([detail, value]) => ({ detail, said: value }));
  const inCrash = crash || known.crash, dead = died || known.death; if (held) { put("body_held", "yes"); }
  if (inCrash) {
    const pole = new RegExp(`\\b(?:hit|into|against)\\b (?:an? |the )?(?:electric )?(?:pole|tree|wall|divider|barrier|gate)\\b`).test(t) || /ಕಂಬ|खंभे|पेड़ से/.test(t), alone = pole || /\b(nobody else (?:was )?involved|no other (?:vehicle|car)|skidded (?:alone|on my own)|on my own)\b/.test(t);
    if (died) put("injury", "death"); else if (said(t, BROKEN)) put("injury", "grievous"); else if (said(t, /\b(minor|scratch(?:es)?|bruis\w*|small cuts?)\b/)) put("injury", "simple"); else if (/\b(no one|nobody|not|wasn't|weren't|isn't) (?:\w+ )?(?:hurt|injured)\b|\bunhurt\b|\bi(?:'m| am) (?:fine|ok|okay|safe)\b|ಯಾರಿಗೂ ಗಾಯವಾಗಿಲ್ಲ|किसी को चोट नहीं/.test(t)) put("injury", "none");
    if (/\b(hit and run|hit-and-run|drove (?:off|away)|sped (?:off|away)|ran away|fled|didn't stop|did not stop|escaped|bhaag gay[aei]|bhag gay[aei])\b|(?:number|plate|vehicle) (?:is |was )?(?:not known|unknown)|(?:nobody|no one|didn't|did not|don't|do not|couldn't) (?:\w+ )?(?:saw|see|know|get|note)(?: \w+){0,2} (?:number|plate|vehicle|car|truck)\b|పారిపో|భాగ|भाग गय/.test(t)) put("other_vehicle_known", "no");
    else if (new RegExp(`\\b(?:have|has|got|noted|know|wrote down|took|with)\\b(?: \\w+){0,2} (?:the |its |their |both |${VEHICLE}(?:'s)? )*(?:number|numbers|plate|${VEHICLE})\\b|\\bnumber (?:is|was) (?:known|noted)\\b|\\b[a-z]{2} ?\\d{1,2} ?[a-z]{1,2} ?\\d{4}\\b`).test(t) || /नंबर मेरे पास/.test(t)) put("other_vehicle_known", "yes");
    // "The truck's number is known": then another vehicle was there. A bare number plate could be the person's own.
    if (!alone && out.get("other_vehicle_known") === "yes" && new RegExp(`\\b(?:the|its|their|other) (?:other )?(?:${VEHICLE}(?:'s)? )?number\\b|\\b(?:the|other) ${VEHICLE}(?:'s)? (?:number|plate)\\b`).test(t)) put("other_vehicle_involved", "yes");
    if (alone) put("other_vehicle_involved", "no");
    else if (new RegExp(`\\b${VEHICLE} (?:has |had )?(?:hit|hits|rammed|knocked|ran over|crashed into)\\b|\\b(?:hit|rammed|knocked|run over) by (?:an? |the )?(?:\\w+ )?${VEHICLE}\\b|\\b(?:into|with) another ${VEHICLE}\\b|\\b(?:crash|collision|accident) with an? ${VEHICLE}\\b|\\bhit and run\\b`).test(t) || /(?:कार|ट्रक|बस|गाड़ी|लॉरी|बाइक) ने .*टक्कर|లారీ ఢీకొ|కారు ఢీకొ|voiture .{0,10}renvers/.test(t)) put("other_vehicle_involved", "yes");
    if (/\b(pedestrian|on foot|crossing (?:the )?(?:road|street)|(?:was|were) walking)\b/.test(t)) put("victim_role", "outside"); else if (/\b(passenger|pillion|sitting behind|back seat)\b/.test(t)) put("victim_role", "passenger"); else if (new RegExp(`\\bin my own ${VEHICLE}\\b|\\bdriving my (?:own )?${VEHICLE}\\b`).test(t)) put("victim_role", "owner_driver");
    if (/\b(?:had|have|was|were) (?:been )?(?:drinking|drunk)\b/.test(t)) put("drink_drive", "yes"); else if (/\b(?:had not|hadn't|was not|wasn't|not) (?:been )?(?:drinking|drunk)\b/.test(t)) put("drink_drive", "no");
    const fix = part(/\b(repairs?|estimate|garage)\b|मरम्मत|ರಿಪೇರಿ|మరమ్మ/); if (fix) put("repair_cost", sumIn(fix));
    if (/\b(full|comprehensive|own[- ]damage) (?:car )?(?:insurance|cover|policy)\b/.test(t)) put("own_damage_cover", "yes"); else if (/\b(only )?third[- ]party (?:only|insurance|policy|cover)\b/.test(t)) put("own_damage_cover", "no");
  }
  if (died && inCrash) put("death_cause", "accident"); else if (dead && SICK.test(t)) put("death_cause", "natural"); else if (died && (work || /अपघात|दुर्घटना|\baccident\b/.test(t))) put("death_cause", "accident");
  const police = t.match(/\b(?:police|fir)\b|पुलिस/); if (police && inCrash) put("police_told", /\b(no fir|not|n't|no police|without|haven't|never|yet to|nahi|nahin)\b|नहीं/.test(t.slice(Math.max(0, police.index - 40), police.index + 40)) ? "no" : "yes");
  const refused = /\b(?:insurer|insurance|insurance company|claim|company|they)\b.{0,30}\b(?:refused|rejected|denied|turned down|repudiated)\b|\b(?:refused|rejected|denied)\b.{0,20}\b(?:claim|cashless)\b/.test(t);

  // Each date goes with what its own sentence is about. A day the surveyor came is not the day of the crash.
  const OWN = [["surveyor_date", /\bsurveyor\b/], ["bank_papers_date", /\b(?:gave|submitted|given|handed)\b.{0,40}\b(?:papers?|documents?)\b.*|\bbank\b.{0,40}\b(?:papers?|documents?)\b/], ["refusal_date", /\b(?:refus\w+|reject\w+|denied|denial|letter)\b/]];
  for (const p of parts.length > 1 ? parts : [t]) {
    const when = dateIn(p); if (!when) continue; const own = OWN.find(([f, re]) => re.test(p) && (f !== "refusal_date" || refused));
    if (own) { put(own[0], when); continue; }
    // "Five hours ago" about a request to the insurer is a wait, not a date.
    if (/\b(?:hours?|minutes?) ago\b/.test(p) && /\b(cashless|request|bill|approval)\b/.test(p)) continue;
    if (work && !inCrash) { if (died && /\b(?:died|passed)\b/.test(p)) put("death_date", when); put("work_accident_date", when); continue; }
    // A day in a later message belongs to the event only if it is said about it: not "if we sign today".
    if (!died && !crash && (/\b(if|offers?|sign|tomorrow|will|now)\b/.test(p) || (p.length > 60 && !/\b(crash|accident|died|happened|it was)\b/.test(p)))) continue;
    if (inCrash && died && new RegExp(`\\b(?:died|passed away|expired|killed) on (?:the )?${when.split(" ")[0]}`).test(digits(p))) { put("death_date", when); if (!/\b(hospital|later|after|injur\w*|icu|next day|treatment)\b/.test(t) && /\bin an? (?:\w+ ){0,2}(?:crash|accident|collision)\b/.test(p)) put("crash_date", when); } else if (inCrash) put("crash_date", when); else if (dead) put("death_date", when);
  }
  if (died) { const w = t.match(/\bmy (?:\w+ )?(husband|wife)\b|मेरे (पति)|मेरी (पत्नी)/); if (w) { put("spouse_alive", "yes"); if (w[1] === "husband" || w[2]) put("left_widow", "yes"); } }
  // The age of a child who is left is not the age of the person who died.
  const child = t.match(/\b(?:son|daughter|child|kid|baby|boy|girl)s?\b,? (?:is |who is |of |aged? )*(\d{1,2})\b|\b(\d{1,2})[- ]year[- ]old (?:son|daughter|child|kid)\b/), mine = child && dead && !/\b(?:son|daughter|child)\b.{0,20}\b(?:died|passed|killed)\b/.test(t);
  if (mine && +(child[1] || child[2]) < 25) put("young_child", "yes");
  if (dead) {
    const rest = mine ? t.replace(child[0], " ") : t, a = rest.match(/\b(?:aged?|was|were|he's|she's) (\d{1,3})(?: years?(?: old)?)?\b(?! (?:days?|weeks?|months?|hours?|km|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/), age = rest.match(/(?:उम्र|आयु|वय|வயது|వయసు|বয়স|ઉંમર|ವಯಸ್ಸು|വയസ്സ്|ਉਮਰ)\D{0,6}(\d{1,3})/) || rest.match(/\bmy \w+, (\d{1,3}),/) || rest.match(/^\w+, (\d{1,3}),/);
    if (age && +age[1] < 115) put("age_at_death", age[1]); else if (a && +a[1] < 115 && (/\bage|years?|he's|she's/.test(a[0]) || /\b(?:he|she|father|mother|husband|wife|son|daughter|brother|sister) was \d/.test(rest))) put("age_at_death", a[1]);
  }
  // Denied is "no". Not mentioned is nothing.
  const cover = (re, detail) => { const s = said(t, re); if (s !== null) put(detail, s ? "yes" : "no"); };
  cover(/\bayushman\b|\bpm-?jay\b|आयुष्मान/, "pmjay_ok"); if (/\bno (?:other |health |medical )?insurance\b/.test(t) && (ward || out.has("pmjay_ok"))) put("health_policy", "no"); if (!(wantsNew(t) && !ward && !dead)) cover(/\b(health insurance|health policy|mediclaim|medical insurance|(?:star|niva|care|hdfc ergo|icici lombard|bajaj|aditya birla)(?: health)? (?:insurance|policy))\b/, "health_policy");
  if (dead || work || known.hospital || ward) cover(/\b(?:esic?)\b|ई\.?एस\.?आई|ഇ\.?എസ്\.?ഐ/, "esic");
  if (dead) {
    cover(/\b(life insurance|life policy|lic policy|lic)\b|जीवन बीमा/, "life_policy"); cover(/\b(only earner|main earner|sole earner|only earning member|breadwinner)\b/, "main_earner"); cover(THING_WORDS.pf_member, "pf_member"); cover(THING_WORDS.nps, "nps"); cover(THING_WORDS.apy, "apy"); cover(THING_WORDS.sby_debit, "sby_debit"); cover(THING_WORDS.jjby_debit, "jjby_debit"); cover(THING_WORDS.govt_savings, "govt_savings"); cover(THING_WORDS.shares, "shares");
    const bank = parts.find(p => ACCOUNT.test(p)); if (bank) { cover(ACCOUNT, "bank_account"); if (is(ACCOUNT)) put("bank_total", sumIn(bank)); }
    const paid = /\bbank\b/.test(t) && t.match(/\b(?:still )?(?:has not|hasn't|have not|haven't|did not|didn't|not) (?:yet )?paid\b|\bstill (?:not|waiting)\b/); if (paid && out.has("bank_papers_date")) put("bank_paid", "no");
    const held = out.get("shares") === "yes" && parts.find(p => said(p, THING_WORDS.shares)); if (held) { put("shares_held", /\bdemat|zerodha|groww\b/.test(held) ? "demat" : /\b(paper|physical) (?:share )?certificates?\b/.test(held) ? "paper" : ""); put("shares_total", sumIn(held)); }
    // A nominee belongs to the savings that were named. With two kinds named, the page asks.
    const kinds = [bank && "bank_nominee", held && "shares_nominee", out.get("govt_savings") === "yes" && "savings_nominee"].filter(Boolean), nominee = said(t, /\bnominees?\b|नॉमिनी|নমিনি|નોમિની|நாமினி|నామినీ|ನಾಮಿನಿ|നോമിനി/); if (kinds.length === 1 && nominee !== null) put(kinds[0], nominee && !/નોમિની નથી|नॉमिनी नहीं|નોમિની નહ/.test(t) ? "yes" : "no");
    cover(/\b(?:a |any |the |left a )?will\b(?= *(?:[.,;]|$|and\b|or\b|was|is))/, "will"); if (/\bfamily (?:all )?agrees?\b|\bno (?:family )?dispute\b/.test(t)) put("heirs_dispute", "no"); else if (/\b(?:family|heirs?|brothers?|relatives) (?:is |are |is all )?(?:fighting|disput\w+|contest\w+)\b/.test(t)) put("heirs_dispute", "yes");
    if (/\b(?:was|were) (?:still )?(?:working|employed)\b|\bstill (?:working|employed|in the job)\b/.test(t)) put("in_job_at_death", "yes"); if (is(/\b(?:government|govt|sarkari) (?:job|employee|servant|teacher)\b/)) put("govt_job", "yes");
    if (out.get("nps") === "yes") put("nps_kind", /\b(?:government|govt|sarkari)\b/.test(t) ? "govt" : /\bprivate\b/.test(t) ? "other" : "");
    const wage = parts.find(p => /\b(wages?|salary|earned|earning|paid) \b|\ba month\b/.test(p) && !ACCOUNT.test(p)); if (wage) put("last_wage", sumIn(wage));
    put("veteran", is(/\b(veteran|veterano|ex-serviceman)\b/) ? "yes" : ""); put("cpp_paid", /\bcpp\b|\brpc\b/.test(t) ? "yes" : "");
  }
  // Waits, refusals and time off work.
  const wait = digits(t).match(/(\d+(?:\.\d+)?) ?(?:hours?|hrs?|घंटे|ঘণ্টা|மணி|గంటల?|કલાક)/); if (wait && /\bcashless\b|कैशलेस|ক্যাশলেস/.test(t)) put("cashless_wait", `${wait[1]} hours`); else if (wait && /\b(discharge|final bill)\b/.test(t)) put("discharge_wait", `${wait[1]} hours`);
  if (refused) {
    put("insurer_refused", "yes"); if (!dead && !inCrash) put("hospital", "yes");
    if (/\b(?:told|informed|intimat\w+)\b.{0,15}\blate\b|\blate (?:intimation|notice)\b/.test(t)) put("refusal_reason", "late"); else if (/\b(?:hid|hidden|hiding|disclos\w*|pre-?existing)\b/.test(t)) put("refusal_reason", "hidden_illness"); else if (/\b(?:waiting period|not covered|exclu\w+)\b/.test(t)) put("refusal_reason", "not_covered"); else if (/\bmissing (?:papers?|documents?)\b/.test(t)) put("refusal_reason", "papers"); else if (/\b(?:no reason|without (?:a |any )?reason)\b/.test(t)) put("refusal_reason", "none_given");
    const years = digits(t).match(/\b(?:policy|insured|covered|cover)\b.{0,20}\bfor (\d+ (?:years?|months?))\b/); if (years) put("health_months", years[1]);
  }
  if (out.get("work_accident") === "yes" && !died) { const off = digits(t).match(/\boff work for (\d+) (day|week|month)s?\b/); if (off) put("off_work", off[2] === "day" && +off[1] <= 3 ? "short" : "long"); }
  return [...out].map(([detail, value]) => ({ detail, said: value }));
}

// Money or papers stuck with a bank. It is read only when no one died and nobody crashed, because then "bank" means their account.
const TROUBLE = [
  ["fraud", /\b(?:fraud|scam(?:med|mer)?|cheated|hacked|phish\w*|unauthori[sz]ed|without my (?:permission|knowledge|consent)|stole(?:n)? (?:my )?(?:money|card))\b|\b(?:someone|somebody|they|caller) (?:took|withdrew|stole|transferred)\b|\b(?:gave|shared|told|entered|typed)\b.{0,30}\b(?:otp|pin|password)\b|धोखाधड़ी|ठगी|फ्रॉड/],
  ["gold", /\bgold\b.{0,60}\b(?:loan|return\w*|back|bank)\b|\bloan\b.{0,60}\bgold\b/],
  ["loan", /\b(?:property|house|home|original|sale deed|title) ?(?:papers|documents|deeds?)\b|\b(?:papers|documents)\b.{0,40}\bloan\b|\bloan\b.{0,60}\b(?:papers|documents|deeds?)\b/],
  ["card", /\bcredit card\b.{0,60}\b(?:clos\w+|cancel\w*)\b|\b(?:clos\w+|cancel\w*)\b.{0,40}\bcredit card\b/],
  ["report", /\b(?:cibil|credit (?:report|score|bureau))\b/],
  ["payment", /\bfailed (?:upi|atm|imps|card|payment|transfer|transaction)\b|\b(?:upi|atm|imps|gpay|google pay|phonepe|paytm|payment|transfer|transaction)\b.{0,80}\b(?:fail\w*|debited|cut|deducted|stuck|pending|not (?:received|credited|come)|didn't (?:come|get)|did not (?:come|get)|no cash|without cash|not dispensed)\b|\b(?:debited|cut|deducted|no cash|cash (?:did not|didn't|never) come|not dispensed)\b.{0,80}\b(?:upi|atm|imps|gpay|phonepe|paytm|payment|transfer)\b|(?:यूपीआई|एटीएम|पेमेंट).{0,60}(?:कट|फेल|नहीं)/],
];
const PAID_BY = [["atm", /\batm\b|एटीएम/], ["auto", /\b(?:auto ?pay|auto ?debit|mandate|nach|standing instruction)\b/], ["aadhaar", /\b(?:aadhaar|aeps)\b/], ["wallet", /\bwallet\b/], ["imps", /\bimps\b/], ["card_shop", /\b(?:debit|credit) card\b|\bswip\w+\b|\bpos\b/], ["upi_shop", /\b(?:upi|gpay|google pay|phonepe|paytm)\b.{0,60}\b(?:shop|store|merchant|restaurant|petrol|app|website|order|bill|recharge)\b|\b(?:shop|store|merchant|order|bill|recharge)\b.{0,60}\b(?:upi|gpay|phonepe|paytm)\b/], ["upi_person", /\b(?:upi|gpay|google pay|phonepe|paytm)\b.{0,60}\b(?:friend|brother|sister|mother|father|cousin|landlord|person)\b|\b(?:friend|brother|sister|mother|father|cousin|landlord)\b.{0,60}\b(?:upi|gpay|phonepe|paytm)\b/]];
function readTrouble(t, parts, put, known) {
  const kind = TROUBLE.find(([, re]) => re.test(t))?.[0]; if (!kind && !known) return false;
  if (kind) { put("bank_trouble", "yes"); put("bank_problem", kind); }
  const day = re => { const p = parts.find(x => re.test(x) && dateIn(x)); return p && dateIn(p); }, only = parts.map(dateIn).filter(Boolean), one = only.length === 1 ? only[0] : null;
  const complained = day(/\b(?:complain\w*|wrote to|raised a (?:ticket|complaint)|emailed)\b/);
  if (kind === "payment") { put("pay_kind", PAID_BY.find(([, re]) => re.test(t))?.[0]); if (/\b(?:wrong (?:number|person|account|upi))\b/.test(t)) put("pay_wrong", "yes"); const back = day(/\b(?:came back|refunded|returned|reversed)\b/); if (back && !/\bnot\b|n't/.test(t)) { put("pay_back", "yes"); put("pay_back_date", back); } else if (/\b(?:not|never|n't|still)\b.{0,30}\b(?:back|refund\w*|return\w*|revers\w*|come|received)\b/.test(t)) put("pay_back", "no"); const cut = day(/\b(?:fail\w*|debited|cut|deducted|paid|sent|no cash|withdr\w+|tried|atm|upi)\b/); if (cut && cut !== back && cut !== complained) put("pay_date", cut); else if (one && !back && !complained) put("pay_date", one); }
  if (kind === "loan" || kind === "gold") { const repaid = day(/\b(?:repaid|paid off|closed|cleared|settled|finished|completed|paid the last)\b/); put("loan_closed_date", repaid || (one && !complained ? one : null)); if (/\b(?:not|never|n't|still|yet)\b/.test(t)) put("held_back", "no"); if (/\b(?:lost|misplaced|damaged)\b/.test(t)) put("held_lost", "yes"); }
  if (kind === "card") { put("card_ask_date", day(/\b(?:asked|request\w*|told|applied|called|close|cancel)\b/) || one); if (/\b(?:still|not|n't|never)\b.{0,30}\b(?:clos\w+|cancel\w*|active|open)\b|\bstill (?:charging|billing|open|active)\b/.test(t)) put("card_closed", "no"); if (/\b(?:no dues|dues (?:are |were )?(?:paid|cleared|zero)|paid (?:all|every) dues?)\b/.test(t)) put("card_dues", "yes"); }
  if (kind === "report") { put("report_ask_date", complained || one); if (/\b(?:still|not|n't)\b.{0,30}\b(?:fix\w*|correct\w*|updat\w*|wrong)\b/.test(t)) put("report_fixed", "no"); }
  if (kind === "fraud") {
    const told = day(/\b(?:told|informed|reported|called|complained)\b.{0,40}\b(?:bank|branch|them)\b/), took = parts.map(p => /\b(?:told|informed|reported|called|complained)\b/.test(p) ? null : dateIn(p)).find(Boolean); put("fraud_told_date", told); put("fraud_date", took || (told ? null : one));
    put("fraud_amount", sumIn(t)); if (/\b(?:did not|didn't|never|not) (?:share|give|tell)\b.{0,30}\b(?:otp|pin|password|anyone|anything)\b/.test(t)) put("fraud_shared", "no"); else if (/\b(?:gave|shared|told|entered|typed)\b.{0,30}\b(?:otp|pin|password|screen)\b/.test(t)) put("fraud_shared", "yes"); if (/\b1930\b|\bcyber ?crime\b/.test(t) && !/\b(?:not|n't)\b.{0,30}\b(?:1930|cyber)/.test(t)) put("fraud_police", "yes");
  }
  put("bank_complaint_date", complained); if (complained && /\b(?:no (?:answer|reply|response)|not (?:answered|replied|responded)|(?:hasn't|haven't|didn't) (?:answer|repl|respond)\w*|silent)\b/.test(t)) put("bank_reply", "none"); else if (complained && /\b(?:refused|rejected|said no|denied)\b/.test(t)) put("bank_reply", "bad");
  return !!kind;
}
const ACCOUNT = /\bbank accounts?\b|\b(?:savings?|sbi|hdfc|icici|axis|pnb|bank) accounts?\b|\baccount (?:in|at|with)\b|बैंक खात|ব্যাংক|வங்கிக் கணக்|బ్యాంక్ ఖాతా|બેંક ખાત|ಬ್ಯಾಂಕ್ ಖಾತೆ|ബാങ്ക് അക്കൗണ്ട|\bcuenta (?:en el banco|bancaria)\b|\bcompte (?:en banque|bancaire)\b/;
// ---- "Which of these did they have?" The words people use for each.
export const THING_WORDS = { bank_account: /\bbank\b(?! lockers?)|\baccount\b|खाता|बैंक/, locker: /\blockers?\b|लॉकर/, life_policy: /\blife (?:insurance|policy|cover)\b|\blic\b|जीवन बीमा/, jjby_debit: /\bjeevan jyoti\b|\bpmjjby\b|\bjjby\b|\b436\b/, sby_debit: /\bsuraksha\b|\bpmsby\b|\bsby\b/, pf_member: /\bp\.?f\.?\b(?! ?f)|\bprovident\b|\bepf\b|पीएफ|पी\.एफ/, esic: /\besic?\b/, nps: /\bnps\b|\bnational pension\b/, apy: /\batal\b|\bapy\b/, govt_savings: /\bppf\b|\bpost office\b|\bsavings? certificates?\b|\bsukanya\b/, shares: /\bshares\b(?! (?:it|them|this|that|the|my|his|her)\b)|\bshare (?:certificates?|holding|market)\b|\bmutual funds?\b|\bstocks?\b|\bdemat\b/, health_policy: /\bhealth (?:insurance|policy|cover)\b|\bmediclaim\b|स्वास्थ्य बीमा/, pmjay_ok: /\bayushman\b|\bpmjay\b|आयुष्मान/ };
export function thingsIn(text, things) { const t = low(text), yes = [], no = []; for (const { fact } of things) { const s = THING_WORDS[fact] && said(t, THING_WORDS[fact]); if (s === true) yes.push(fact); else if (s === false) no.push(fact); } return { yes, no }; }
