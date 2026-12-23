// The page must read what people type in each official Indian language.
import assert from "node:assert/strict";
import test from "node:test";
import { clean, tidy, dayWordIn, readDate, readMoney, readYesNo } from "../engine/parse.js";
import { LANGUAGES } from "../engine/words.js";
import { hidePrivate, splitPolicy } from "../sites/insurer/js/reader.js";
import { PolicyDesk } from "../sites/insurer/js/policy-desk.js";

const today = "2026-12-23";
const NATIVE = { as: "beng", bn: "beng", brx: "deva", doi: "deva", gu: "gujr", hi: "deva", kn: "knda", ks: "arabext", kok: "deva", mai: "deva", ml: "mlym", mni: "mtei", mr: "deva", ne: "deva", or: "orya", pa: "guru", sa: "deva", sat: "olck", sd: "arab", ta: "tamldec", te: "telu", ur: "arabext" };
const day = (l, n) => new Intl.RelativeTimeFormat(l, { numeric: "auto" }).format(n, "day");

test("covers all 22 languages in the Eighth Schedule", () => assert.equal(Object.keys(LANGUAGES).length, 22));
for (const [l, name] of Object.entries(LANGUAGES)) test(`${name}: every month, both kinds of digits, today and yesterday`, () => {
  for (const nu of ["latn", NATIVE[l]]) for (let m = 0; m < 12; m++) {
    const part = o => new Intl.DateTimeFormat(l, { timeZone: "UTC", calendar: "gregory", numberingSystem: nu, ...o }).format(Date.UTC(2025, m, 17));
    const num = n => new Intl.NumberFormat(l, { numberingSystem: nu, useGrouping: false }).format(n);
    const text = `${num(17)} ${part({ month: "long" })} ${num(2025)}`;
    const r = readDate(text, { today });
    assert.deepEqual([r.status, r.value], ["ok", `2025-${String(m + 1).padStart(2, "0")}-17`], text);
  }
  assert.equal(readDate(day(l, 0), { today }).value, today);
  assert.equal(readDate(day(l, -1), { today }).value, "2026-12-22");
  const n = new Intl.NumberFormat(l, { numberingSystem: NATIVE[l], useGrouping: false });
  assert.equal(readMoney(n.format(85000)).value, 85000);
  assert.equal(readMoney(new Intl.NumberFormat(l, { numberingSystem: NATIVE[l], style: "currency", currency: "INR", currencyDisplay: "name", maximumFractionDigits: 0 }).format(85000).replace(/भारतीय|ભારતીય|ভারতীয়|indian/gi, "")).value, 85000, "currency name");
  assert.equal(hidePrivate(tidy(n.format(9876500000))), "[phone hidden]");
});
test("yes and no in everyday forms", () => {
  for (const x of ["हाँ", "हां", "ஆமாம்", "అవును", "ಹೌದು", "അതെ", "হ্যাঁ", "होय", "હા", "ਹਾਂ ਜੀ", "ହଁ", "হয়", "ہاں", "हो", "aamaam", "avunu", "haan"]) assert.deepEqual(readYesNo(x), { status: "ok", value: true }, x);
  for (const x of ["नहीं", "नहीं।", "இல்லை", "లేదు", "ಇಲ್ಲ", "ഇല്ല", "না", "नाही", "ના", "ਨਹੀਂ", "ନାହିଁ", "নাই", "نہیں", "छैन", "illai", "ledu", "nahi"]) assert.deepEqual(readYesNo(x), { status: "ok", value: false }, x);
  for (const x of ["தெரியாது", "తెలియదు", "জানি না", "ਪਤਾ ਨਹੀਂ", "معلوم نہیں"]) assert.equal(readYesNo(x).status, "unknown", x);
});
test("money words", () => {
  for (const x of ["1.2 லட்சம்", "1.2 లక్షలు", "1.2 ಲಕ್ಷ", "1.2 ലക്ഷം", "১.২ লাখ টাকা", "१.२ लाख रुपये", "1.2 લાખ", "ਰੁ 1.2 ਲੱਖ".replace("ਰੁ ", ""), "1.2 ଲକ୍ଷ ଟଙ୍କା", "1.2 لاکھ روپے", "₹1,20,000", "Rs.1,20,000", "120 ஆயிரம்", "1.2lakh"]) assert.equal(readMoney(x).value, 120000, x);
  assert.equal(readMoney("85,OOO").value, 85000);
  assert.equal(readMoney("8500O").value, 85000);
});
test("time of day in other languages, and words that can mean tomorrow", () => {
  for (const x of ["நேற்று மாலை", "నిన్న రాత్రి", "ನಿನ್ನೆ ಸಂಜೆ", "ഇന്നലെ രാത്രി", "গতকাল সকালে", "काल रात्री", "ગઈકાલે સાંજે", "ਕੱਲ੍ਹ ਸ਼ਾਮ", "گزشتہ کل", "کل رات", "कल रात को"]) assert.equal(readDate(x, { today }).value, "2026-12-22", x);
  for (const x of ["कल", "کل", "কাল", "ਕੱਲ੍ਹ"]) assert.equal(readDate(x, { today, past: false }).status, "bad", x);
});
test("kept text keeps the joiners that Malayalam, Bengali and Urdu spelling needs", () => {
  for (const x of ["അവന്\u200d വന്നു", "র\u200d্যাব", "می\u200cخواهم"]) { assert.equal(tidy(x), x.normalize("NFKC")); assert.ok(!/[\u200c\u200d]/.test(clean(x))); }
  assert.equal(tidy("abc\u202etxt\u200b"), "abctxt");
  const d = new PolicyDesk({ today: () => today, saved: { get: () => null, set() {} } });
  d.fill({ place: "ക്ഷേത്ര\u200dം" }); assert.match(d.form.place.value, /\u200d/);
});
test("a pasted Hindi policy keeps its clause numbers and hides a phone number in Hindi digits", () => {
  const { clauses } = splitPolicy("१.१ हम दुर्घटना से हुए नुकसान का भुगतान करते हैं।\n३.१ दुर्घटना के २४ घंटे के भीतर हमें बताएं। फ़ोन ९८७६५०००००।");
  assert.deepEqual(clauses.map(c => c.id), ["1.1", "3.1"]);
  assert.match(clauses[1].text, /24 घंटे/); assert.match(clauses[1].text, /\[phone hidden\]/);
});
test("a day word left in the story is pointed out, not filled in silently", () => {
  for (const x of ["কালি ষ্টেচন ৰোডত", "मैया स्टेसन रोडआव", "ঙরাং স্তেসন রোদতা", "کل اسٹیشن روڈ", "ᱦᱚᱞᱟ ᱥᱴᱮᱥᱚᱱ", "நேற்று ஸ்டேஷன்", "Gaikale station road", "Kall station road", "Kal station road par"]) assert.equal(dayWordIn(x)?.means, "yesterday", x);
  for (const x of ["Kali Mandir Road", "कालीघाट रोड", "MG Road"]) assert.equal(dayWordIn(x), null, x);
  const d = new PolicyDesk({ today: () => today, saved: { get: () => null, set() {} } });
  assert.match(d.fill({ place: "কালি ষ্টেচন ৰোড", date: "not_said" }).check_first, /কালি.*yesterday/);
  assert.ok(!("date" in d.form));
});
