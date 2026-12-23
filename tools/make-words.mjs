// Builds engine/words.js: how the 22 official languages of India, English, French and Spanish write days,
// months, yes, no and money units. Run: npm run words
// CLDR lists come from Unicode's language data inside Node. YES_NO_CLDR was read from
// cldr-json, cldr-misc-full/main/*/posix.json, on 23 December 2026. EXTRA holds everyday and
// typed-in-English forms added by hand. They have not been checked by native speakers.
import { writeFileSync } from "node:fs";
import { clean } from "../engine/clean.js";

export const LANGUAGES = { as: "Assamese", bn: "Bengali", brx: "Bodo", doi: "Dogri", gu: "Gujarati", hi: "Hindi", kn: "Kannada", ks: "Kashmiri", kok: "Konkani", mai: "Maithili", ml: "Malayalam", mni: "Manipuri", mr: "Marathi", ne: "Nepali", or: "Odia", pa: "Punjabi", sa: "Sanskrit", sat: "Santali", sd: "Sindhi", ta: "Tamil", te: "Telugu", ur: "Urdu" };
const LOCALES = [...Object.keys(LANGUAGES), "sd-Deva", "ks-Deva"];
const YES_NO_CLDR = { ta: ["ஆம்", "இல்லை"], ml: ["ഉവ്വ്", "അല്ല"], brx: ["नंगौ", "नङा"], bn: ["হ্যাঁ", "না"], pa: ["ਹਾਂ", "ਨਹੀਂ"], kok: ["हय", "ना"], gu: ["હા", "નહીં"], sd: ["ها", "نه"], kn: ["ಹೌದು", "ಇಲ್ಲ"], mr: ["होय", "नाही"], ks: ["آ", "نَہ"], hi: ["हाँ", "नहीं"], ne: ["हो", "होइन"], or: ["ହଁ", "ନା"], doi: ["हां", "नेईं"], as: ["হয়", "নহয়"], te: ["అవును", "వద్దు"], sa: ["आम्", "न"], ur: ["ہاں", "نہیں"], sat: ["ᱦᱚᱸ", "ᱵᱟᱝ"], mai: ["हं", "नहि"], mni: ["য়েস", "নো"] };
const w = s => s.trim().split(/\s*,\s*/);
const EXTRA = {
  day0: w("today, aaj, आज, আজকে, আজি, આજ, ਅਜ, ਅੱਜ, இன்னைக்கு, indru, innaiku, innikku, eeroju, ee roju, ఈరోజు, ఇవాళ, ಇವತ್ತು, indu, ivattu, ഇന്നു, innu, aajke, ajke, आजु, ꯉꯁꯤ, ajj"),
  day1: w("yesterday, last night, kal, kaal, कल, काल, काल्हि, काल्हिक, কাল, গতকালকে, কালকে, যোৱাকালি, কালিয়ে, ગઇકાલે, ગઈ કાલે, ગઈકાલ, ਕੱਲ੍ਹ, ਕੱਲ, ਕਲ੍ਹ, நேத்து, நேத்திக்கு, netru, nethu, neethu, netrru, ninna, నిన్నటి, ninne, ನೆನ್ನೆ, innale, ഇന്നലെയാണ്, ଗତ କାଲି, ଗତକାଲ, କାଲି, کل, ڪالهه, ڪالھ, ह्यः, गतदिनम, हिजो, hijo, gotokal, gatakal, kalke, gaikale, gai kale, kall, बीता कल, कल्ल, ꯉꯔꯥꯡ, gatakali, kali"),
  day2: w("day before yesterday, parso, parson, parsu, परसों, परसो, পরশু, গত পরশু, પરમદિવસે, ਪਰਸੋਂ, முந்தாநாள், முந்தாநேற்று, mundhanal, monna, monne, minnannu, മിനിഞ്ഞാന്ന്, پرسوں, अस्ति, ପଅରଦିନ"),
  unclearDay: w("kal, kaal, कल, کل, কাল, কালকে, कल्ल, काल्हि, काल्हिक, काल्हिक दिन, kall, ਕੱਲ੍ਹ, ਕੱਲ, ਕਲ੍ਹ, କାଲି, parso, parson, parsu, परसों, परसो, পরশু, ਪਰਸੋਂ, پرسوں"),
  time: w("morning, early morning, afternoon, evening, night, late night, subah, dopahar, dopeher, shaam, sham, raat, रात को, शाम को, सुबह को, सकाळी, दुपारी, संध्याकाळी, रात्री, রাতে, সকালে, দুপুরে, বিকেলে, সন্ধ্যায়, সন্ধ্যাবেলা, ৰাতি, ৰাতিপুৱা, গধূলি, দুপৰীয়া, સાંજ, રાત, સવાર, ਸ਼ਾਮ, ਰਾਤ, ਸਵੇਰ, ਸ਼ਾਮ ਨੂੰ, ਰਾਤ ਨੂੰ, மாலையில், இரவில், காலையில், மதியம், சாயங்காலம், ராத்திரி, maalai, iravu, kaalai, సాయంకాలం, పొద్దున, పొద్దున్నే, sayantram, raatri, udayam, ಬೆಳಿಗ್ಗೆ, ಸಂಜೆಯ, ರಾತ್ರಿಯ, sanje, ratri, bele, vaikunnero, vaikunneram, raavile, rathri, ସନ୍ଧ୍ୟା, ସନ୍ଧ୍ୟାରେ, ସକାଳେ, ରାତିରେ, ରାତି, شام, شام کو, رات, رات کو, صبح, صبح کو, دوپہر, دوپہر کو, سانجھ, बेलुका, राति, साँझ, सांझ"),
  yes: w("y, yes, yeah, yep, yup, ya, ha, haan, han, haa, ji, ji haan, true, sure, correct, हाँ, हां, जी, ஆமாம், ஆமா, aam, aama, aamaam, avunu, అవునండి, హా, houdu, haudu, howdu, ಹೌದ್ರಿ, അതെ, ഉണ്ട്, athe, hyan, হ্যা, হাঁ, জি, ho, hoy, होय, हो, हव, होइ, ਜੀ, ਹਾਂਜੀ, ਹਾਂ ਜੀ, હાજી, ହଁ ଆଜ୍ଞା, جی, جی ہاں, हँ, हाँ जी, আছে, হোয়, ꯍꯣꯏ, ऑं, आ"),
  no: w("n, no, nope, nah, na, nahi, nahin, nahii, never, none, false, नहीं, ना, नही, இல்ல, illai, illa, ille, లేదు, కాదు, ledu, kadu, kaadu, ಅಲ್ಲ, ഇല്ല, alla, নাই, নেই, নয়, नाहीं, नाय, નથી, ના, ਨਾ, ਨਹੀ, ନାହିଁ, ନାହି, نہ, نا, ناهي, छैन, नै, नइ, नञि, नत्थि, নত্তে, ꯅꯠꯇꯦ, ᱵᱟᱝᱟ, نہ جی"),
  unknown: w("पता नहीं, शायद, नहीं पता, याद नहीं, मालूम नहीं, தெரியாது, தெரியவில்லை, theriyathu, teriyadu, తెలియదు, teliyadu, ಗೊತ್ತಿಲ್ಲ, gottilla, അറിയില്ല, ariyilla, জানি না, জানিনা, মনে নেই, নাজানো, মনত নাই, माहित नाही, माहीत नाही, mahit nahi, खबर ना, ખબર નથી, ਪਤਾ ਨਹੀਂ, ଜାଣେ ନାହିଁ, ଜାଣିନି, ଜଣା ନାହିଁ, پتہ نہیں, معلوم نہیں, خبر ناهي, थाहा छैन, न जानामि"),
  thousand: w("k, thousand, hazar, hajar, haazar, हजार, हज़ार, ஆயிரம், aayiram, వేలు, వెయ్యి, వేల, velu, ಸಾವಿರ, savira, ആയിരം, হাজার, হাজাৰ, હજાર, ਹਜ਼ਾਰ, ਹਜਾਰ, ହଜାର, ہزار, هزار"),
  lakh: w("l, lac, lacs, lakh, lakhs, लाख, லட்சம், இலட்சம், latcham, laksham, లక్ష, లక్షలు, లక్షల, ಲಕ್ಷ, laksha, ലക്ഷം, লাখ, লক্ষ, લાખ, ਲੱਖ, ଲକ୍ଷ, لاکھ, لک"),
  crore: w("cr, crore, crores, करोड़, करोड, कोटी, கோடி, కోటి, కోట్లు, ಕೋಟಿ, കോടി, কোটি, કરોડ, ਕਰੋੜ, କୋଟି, کروڑ, ڪروڙ"),
  rupee: w("रुपैया, रुपय्या, रूप्यकाणि, रूप्यकम्, रपे, रपेऽ, रपये, रां, লুপা, ᱴᱟᱠᱟ, رپيا, روپیہِ, روپیہ, roopa, rupayi, rupayalu, rupiah, rupay, only, rupees, rupee, rs, inr, rupaye, rupiya, रुपये, रुपए, रुपया, रुपयांचे, रुपैयाँ, रू, रु, ரூபாய், ரூ, rubai, రూపాయలు, రూపాయల, రూ, ರೂಪಾಯಿ, ರೂ, രൂപ, টাকা, টকা, taka, રૂપિયા, રૂ, ਰੁਪਏ, ਰੁਪਿਆ, ਰੁਪਈਏ, ଟଙ୍କା, روپے, روپیہ, روپيا"),
};
const MONTHS_EXTRA = { 1: "jan january janvari जनेवारी", 2: "feb february farvari फरवरी", 3: "mar march मार्च", 4: "apr april aprail", 5: "may mai", 6: "jun june joon", 7: "jul july julai", 8: "aug august agast", 9: "sep sept september sitambar सितम्बर", 10: "oct october aktubar", 11: "nov november navambar नवम्बर", 12: "dec december disambar दिसम्बर" };

const lists = Object.fromEntries(["day0", "day1", "day2", "time", "yes", "no", "unknown", "thousand", "lakh", "crore", "rupee", "unclearDay"].map(k => [k, new Set(EXTRA[k].map(x => clean(x).toLowerCase()))]));
const months = {};
const add = (set, value) => { const x = clean(value).toLowerCase(); if (x && !/\d/.test(x)) set.add(x); };
for (const l of LOCALES) {
  if (!Intl.RelativeTimeFormat.supportedLocalesOf(l).length) throw new Error(`Node has no data for ${l}`);
  const rel = new Intl.RelativeTimeFormat(l, { numeric: "auto" });
  [0, -1, -2].forEach((n, i) => add(lists[`day${i}`], rel.format(n, "day")));
  if (rel.format(-1, "day") === rel.format(1, "day")) add(lists.unclearDay, rel.format(-1, "day"));
  for (const h of [1, 6, 9, 14, 17, 19, 21, 23]) for (const p of new Intl.DateTimeFormat(l, { hour: "numeric", dayPeriod: "long", hour12: true, timeZone: "UTC" }).formatToParts(Date.UTC(2026, 0, 1, h))) if (p.type === "dayPeriod") add(lists.time, p.value);
  for (let m = 1; m <= 12; m++) for (const month of ["long", "short"]) {
    const name = clean(new Intl.DateTimeFormat(l, { month, timeZone: "UTC", calendar: "gregory" }).format(Date.UTC(2026, m - 1, 5))).toLowerCase().replace(/मासः$/, "").replace(/[.’'ʼ]/g, "");
    if (l === "sa" && month === "long") months[clean(`${name}मासः`)] = m;
    if (/^\p{L}[\p{L}\p{M}]*$/u.test(name)) { if (months[name] && months[name] !== m) { if (month === "long") throw new Error(`${name} is two months`); continue; } months[name] = m; }
  }
  for (const n of [1, 5]) for (const p of new Intl.NumberFormat(l, { style: "currency", currency: "INR", currencyDisplay: "name" }).formatToParts(n)) if (p.type === "currency") for (const x of p.value.split(/\s+/)) if (!/^(indian|भारतीय|ભારતીય|ভারতীয়)$/i.test(x)) add(lists.rupee, x);
  const [yes, no] = YES_NO_CLDR[l] || []; if (yes) { add(lists.yes, yes); add(lists.no, no); }
}
// French and Spanish, for people in Canada and the USA. Only full month names: "ago" is short for August
// in Spanish, and "3 days ago" is English.
for (const l of ["fr", "es"]) {
  const rel = new Intl.RelativeTimeFormat(l, { numeric: "auto" }); [0, -1, -2].forEach((n, i) => add(lists[`day${i}`], rel.format(n, "day")));
  for (let m = 1; m <= 12; m++) { const name = clean(new Intl.DateTimeFormat(l, { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, m - 1, 5))).toLowerCase(); for (const x of new Set([name, name.normalize("NFD").replace(/\p{M}/gu, "")])) { if (months[x] && months[x] !== m) throw new Error(`${x} is two months`); months[x] = m; } }
}
for (const x of ["oui", "ouais", "sí", "si", "vrai", "claro"]) add(lists.yes, x);
for (const x of ["non", "jamais", "nunca"]) add(lists.no, x);
for (const x of ["je ne sais pas", "je sais pas", "aucune idée", "no sé", "no se", "no lo sé", "no lo se", "ni idea"]) add(lists.unknown, x);
for (const x of ["aujourdhui", "ce matin", "ce soir", "esta mañana", "esta noche"]) add(lists.day0, x);
for (const x of ["hier soir", "anoche"]) add(lists.day1, x);
for (const x of ["avant hier", "antier"]) add(lists.day2, x);
for (const x of ["matin", "soir", "au soir", "au matin", "por la mañana", "por la tarde", "por la noche"]) add(lists.time, x);
for (const [m, names] of Object.entries(MONTHS_EXTRA)) for (const n of names.split(" ")) { const x = clean(n); if (months[x] && months[x] !== Number(m)) throw new Error(`${x} is two months`); months[x] = Number(m); }
// One word must never mean two different things.
for (const group of [["day0", "day1", "day2", "time"], ["yes", "no"], ["thousand", "lakh", "crore", "rupee"]]) {
  const seen = new Map();
  for (const k of group) for (const x of lists[k]) { if (seen.has(x)) throw new Error(`"${x}" is in both ${seen.get(x)} and ${k}`); seen.set(x, k); }
}
const file = `// Made by tools/make-words.mjs from Unicode CLDR ${process.versions.cldr} and a hand-made list. Do not edit.\nexport const LANGUAGES = ${JSON.stringify(LANGUAGES)};\nexport const MONTH = ${JSON.stringify(months)};\nexport const WORDS = {\n${Object.entries(lists).map(([k, s]) => `  ${k}: ${JSON.stringify([...s].sort())},`).join("\n")}\n};\n`;
writeFileSync(new URL("../engine/words.js", import.meta.url), file);
console.log(`${Object.keys(LANGUAGES).length} languages, ${Object.keys(months).length} month names, ${Object.values(lists).reduce((n, s) => n + s.size, 0)} other words`);
