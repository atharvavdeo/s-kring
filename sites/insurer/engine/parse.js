// Reads what a person typed. It never guesses silently. Every reader returns one of:
//   {status:"ok", value}                      safe to use once the person confirms the case
//   {status:"confirm", value, say}            one likely reading; ask "did you mean ...?"
//   {status:"choose", options, say}           several readings; the person picks
//   {status:"unknown"}                        the person said they do not know
//   {status:"bad", say}                       cannot be right; say why and ask again
import { MONTHS, addDays, daysBetween, daysInMonth, iso, isRealDate, parts, show, fromMs } from "./dates.js";

import { clean, tidy } from "./clean.js";
import { MONTH, WORDS } from "./words.js";
export { clean, tidy };

const has = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, new Set(v)]));

const ok = value => ({ status: "ok", value });
const bad = say => ({ status: "bad", say });
const confirm = (value, say) => ({ status: "confirm", value, say });
const choose = (options, say) => ({ status: "choose", options, say });

const DONT_KNOW = /^(i )?(do not|don'?t|dont) (know|remember)\b|^(not sure|no idea|idk|unsure|maybe|perhaps|unknown|can'?t remember|shayad|pata nahi+n?|nahi+n? pata|yaad nahi+n?|\?+)\b|^\?+$/i;
export const saysDontKnow = raw => { const t = clean(raw).toLowerCase(); return DONT_KNOW.test(t) || WORDS.unknown.some(w => t === w || t.startsWith(`${w} `)); };

// ---------------------------------------------------------------- yes / no
const isYes = w => has.yes.has(w) || /^ha+n?$/.test(w);
const isNo = w => has.no.has(w) || /^nahi+n?$/.test(w);
export function readYesNo(raw) {
  const text = clean(raw).replace(/[.!।۔]+$/, "").trim();
  if (typeof raw === "boolean") return ok(raw);
  if (!text) return bad("Nothing was entered.");
  if (saysDontKnow(text)) return { status: "unknown" };
  const whole = text.toLowerCase();
  if (isYes(whole)) return ok(true);
  if (isNo(whole)) return ok(false);
  const words = whole.split(/[\s,;/،]+/);
  const yes = words.some(isYes), no = words.some(isNo);
  if (yes && no) return bad("That says both yes and no. Please pick one.");
  if (isYes(words[0])) return confirm(true, `You wrote "${text}". Is that a yes?`);
  if (isNo(words[0])) return confirm(false, `You wrote "${text}". Is that a no?`);
  return bad("Please answer yes, no, or don't know.");
}

// ---------------------------------------------------------------- dates
const monthOf = word => MONTH[word] || 0;
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const DAY_WORDS = ["day0", "day1", "day2"].flatMap((k, back) => WORDS[k].map(w => [w, back])).sort((a, b) => b[0].length - a[0].length);
function fullYear(y, todayYear) {
  if (y >= 100) return y;
  return 2000 + y <= todayYear ? 2000 + y : 1900 + y;
}
const noSuchDay = (y, m, d) => m >= 1 && m <= 12
  ? bad(`${MONTHS[m - 1]} ${y} has ${daysInMonth(y, m)} days, so day ${d} cannot be right.`)
  : bad("There is no such date. Please check the day and month.");

// Finds a word for today or yesterday inside a longer text. The result is only a hint.
// "kali" is left out because it is also a name, as in Kali Mandir Road.
const SCRIPT_DAYS = DAY_WORDS.filter(([w]) => w !== "kali");
export function dayWordIn(raw) {
  const text = ` ${clean(raw).toLowerCase().replace(/[^\p{L}\p{M}]+/gu, " ")} `;
  const hit = SCRIPT_DAYS.find(([w]) => text.includes(` ${w.replace(/[^\p{L}\p{M}]+/gu, " ").trim()} `));
  return hit ? { word: hit[0], means: ["today", "yesterday", "the day before yesterday"][hit[1]] } : null;
}

// past: the event must already have happened. future dates are refused.
export function readDate(raw, { today, past = true, oldestYears = 15 } = {}) {
  const text = clean(raw).toLowerCase().replace(/(\d)(st|nd|rd|th|er|re|ro|º)(?=[\s,]|$)/g, "$1")
    .replace(/(\d)[- ]?(শে|ই|রা|ঠা|ನೇ|వ|ஆம்|ஆம் தேதி|ம் தேதி|ம்|ആം|മ)(?=[\s,]|$)/g, "$1").replace(/[,،।۔]/g, " ").replace(/['’ʼ]/g, "").replace(/\s+/g, " ").trim();
  if (!text) return bad("Nothing was entered.");
  if (saysDontKnow(text)) return { status: "unknown" };
  const [thisYear] = parts(today);

  const finish = (result) => {
    if (result.status === "ok" || result.status === "confirm") {
      if (past && result.value > today) return bad(`${show(result.value)} is in the future. Please check the date.`);
      if (past && daysBetween(result.value, today) > oldestYears * 365.25) {
        return confirm(result.value, `${show(result.value)} is more than ${oldestYears} years ago. Is that right?`);
      }
    }
    return result;
  };
  const relative = (n, word) => confirm(addDays(today, -n), `By "${word}" do you mean ${show(addDays(today, -n))}?`);

  // "yesterday" in any listed language, alone or as "kal raat", "kal (yesterday)" or "yesterday, 22 December 2026".
  const day = DAY_WORDS.find(([w]) => text === w || text.startsWith(`${w} `));
  if (day) {
    const [word, back] = day, rest = text.slice(word.length).trim().replace(/^\((.+)\)$/, "$1");
    // In several languages one word is both yesterday and tomorrow.
    if (!past && has.unclearDay.has(word)) return bad(`"${word}" can be a day in the past or the future. Please give the date.`);
    const first = back ? relative(back, word) : confirm(today, `Do you mean today, ${show(today)}?`);
    if (!rest || has.time.has(rest) || has.time.has(rest.replace(/^(early|late) /, "")) || /^(raat|shaam|sham|subah|dopahar) ko$/.test(rest)) return first;
    const second = readDate(rest, { today, past, oldestYears });
    if (second.value) return first.value === second.value ? first
      : bad(`"${text}" gives two different days, ${show(first.value)} and ${show(second.value)}. Which one is right?`);
  }
  const ago = text.match(/^(\d{1,3}) (day|days|din|दिन|week|weeks|hafte|month|months|mahine|years?|saal) (ago|back|pehle|pahle|पहले)$/);
  if (ago) {
    if (/^(day|days|din|दिन)$/.test(ago[2])) return finish(relative(Number(ago[1]), text));
    return bad(`"${text}" is not exact enough for a deadline. Please give the date, for example from a certificate or message.`);
  }
  const weekday = WEEKDAYS.findIndex(w => new RegExp(`^(last |on )?${w}$`).test(text));
  if (weekday >= 0) {
    const [y, m, d] = parts(today);
    const back = ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() - weekday + 7) % 7) || 7;
    return relative(back, text);
  }

  let m = text.match(/^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$/);
  if (m) {
    const [y, mo, d] = m.slice(1).map(Number);
    return isRealDate(y, mo, d) ? finish(ok(iso(y, mo, d))) : noSuchDay(y, mo, d);
  }
  m = text.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2}|\d{4})$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])], y = fullYear(Number(m[3]), thisYear);
    const dayFirst = isRealDate(y, b, a), monthFirst = isRealDate(y, a, b);
    if (!dayFirst && !monthFirst) return b > 12 && a > 12 ? bad("There is no such date. Please check the day and month.") : noSuchDay(y, b, a);
    if (dayFirst && (!monthFirst || a === b)) return finish(ok(iso(y, b, a)));
    if (!dayFirst) return finish(confirm(iso(y, a, b), `That looks like month first. Do you mean ${show(iso(y, a, b))}?`));
    // Both readings are real dates. India writes day first, but phones and scans often do not.
    const options = [iso(y, b, a), iso(y, a, b)].filter(v => !past || v <= today);
    if (!options.length) return bad("Both ways of reading that date are in the future. Please check it.");
    if (options.length === 1) return confirm(options[0], `Do you mean ${show(options[0])}?`);
    return choose(options.map(value => ({ value, label: show(value) })), "That date can be read two ways. Which one is it?");
  }
  // "5/12": a day and a month with no year. The latest such day that has passed is meant, and both readings are offered.
  m = past && text.match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const latest = (mo, d) => [thisYear, thisYear - 1].map(y => isRealDate(y, mo, d) && iso(y, mo, d)).find(v => v && v <= today), [a, b] = [Number(m[1]), Number(m[2])], options = [...new Set([latest(b, a), latest(a, b)])].filter(Boolean);
    if (!options.length) return bad("There is no such date. Please check the day and month.");
    if (options.length === 1) return confirm(options[0], `No year was given. Do you mean ${show(options[0])}?`);
    return choose(options.map(value => ({ value, label: show(value) })), "That date can be read two ways. Which one is it?");
  }
  // Words: "12 nov 2026", "nov 12 2026", "12-nov-26", "12 november"
  const tokens = text.split(/[\s\-/.]+/).filter(t => t && !/^(on|the|of|ko|को|le|la|el|du|de|del|al|au)$/.test(t));
  const months = tokens.map(monthOf).filter(Boolean);
  const numbers = tokens.filter(t => /^\d+$/.test(t)).map(Number);
  if (months.length === 1 && tokens.length === numbers.length + 1) {
    const mo = months[0];
    if (numbers.length === 2) {
      const [d, yRaw] = numbers[0] > 31 ? [numbers[1], numbers[0]] : numbers;
      const y = fullYear(yRaw, thisYear);
      return isRealDate(y, mo, d) ? finish(ok(iso(y, mo, d))) : noSuchDay(y, mo, d);
    }
    if (numbers.length === 1 && numbers[0] <= 31) {
      let y = thisYear;
      if (!isRealDate(y, mo, numbers[0])) return noSuchDay(y, mo, numbers[0]);
      if (past && iso(y, mo, numbers[0]) > today) y -= 1;
      return confirm(iso(y, mo, numbers[0]), `No year was given. Do you mean ${show(iso(y, mo, numbers[0]))}?`);
    }
    return bad("Please give the full date: day, month and year.");
  }
  return bad("I could not read that as a date. Please write it like 5 November 2026.");
}

// ---------------------------------------------------------------- money
const UNIT = Object.fromEntries([["hundred", 100], ["sau", 100], ["सौ", 100], ...WORDS.thousand.map(w => [w, 1e3]), ...WORDS.lakh.map(w => [w, 1e5]), ...WORDS.crore.map(w => [w, 1e7])]);
const WORD_NUMBER = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10,
  aadha: 0.5, dedh: 1.5, dhai: 2.5, [clean("डेढ़")]: 1.5, ढाई: 2.5, एक: 1, दो: 2, तीन: 3 };

export function rupees(n) {
  const [whole, dec] = (Math.round(n * 100) / 100).toFixed(2).split(".");
  const head = whole.slice(0, -3), tail = whole.slice(-3);
  return "₹" + (head ? head.replace(/\B(?=(\d{2})+$)/g, ",") + "," : "") + tail + (dec === "00" ? "" : "." + dec);
}

// smallest: below this a bare number is probably missing "lakh" or "thousand".
export function readMoney(raw, { smallest = 1000, largest = 1e9 } = {}) {
  let text = clean(raw).toLowerCase().replace(/[،٬]/g, ",").replace(/٫/g, ".");
  if (!text) return bad("Nothing was entered.");
  if (saysDontKnow(text)) return { status: "unknown" };
  if (/\d\s*(-|–|to|se)\s*\d/.test(text)) return bad("That is a range. Please give one amount from a statement, or say you don't know.");
  if (/^-/.test(text) || /\(\s*[\d,.]+\s*\)/.test(text)) return bad("An amount owed cannot be negative. Is this an overdraft or a loan?");
  if (/[$€£]|usd|dollar|euro/.test(text)) return bad("Please give the amount in rupees.");
  const about = /(about|around|approx|roughly|lagbhag|karib|almost|nearly|~)/.test(text);
  text = text.replace(/(about|around|approximately|approx\.?|roughly|lagbhag|karib|almost|nearly|~|₹|\/-)/g, " ").replace(/(\d)(?=(?!o)\p{L})/gu, "$1 ").replace(/(\p{L})\.?(?=\d)/gu, "$1 ")
    .split(/\s+/).filter(t => t && !has.rupee.has(t.replace(/\.$/, ""))).join(" ");
  // Scans and tired hands swap the letter O and digit zero.
  const amountWord = text.split(" ")[0];
  const swapped = /^(?=.*\d)(?=.*o)[\do,.]+$/.test(amountWord);
  if (swapped) text = amountWord.replace(/o/g, "0") + text.slice(amountWord.length);

  const m = text.match(/^([\d,.]+|\p{L}[\p{L}\p{M}]*)\s*(\p{L}[\p{L}\p{M}]*)?$/u);
  if (!m) return bad("I could not read that as an amount. Please write it like 3 lakh or 3,00,000.");
  let number, odd = "";
  if (/^\d/.test(m[1])) {
    if (/,/.test(m[1])) {
      const western = /^\d{1,3}(,\d{3})+(\.\d+)?$/, indian = /^\d{1,2}(,\d{2})*,\d{3}(\.\d+)?$/;
      if (!western.test(m[1]) && !indian.test(m[1])) odd = "The commas look misplaced.";
    }
    if (/\.\d{3}$/.test(m[1]) && !m[2]) return bad("The dot could be a decimal point or a thousands mark. Please write the amount without it.");
    if ((m[1].match(/\./g) || []).length > 1) return bad("That amount has more than one decimal point.");
    number = Number(m[1].replace(/,/g, ""));
  } else number = WORD_NUMBER[m[1]];
  if (number === undefined || Number.isNaN(number)) return bad("I could not read that as an amount. Please write it like 3 lakh or 3,00,000.");
  const unit = m[2] ? UNIT[m[2]] : 1;
  if (!unit) return bad(`I do not know the unit "${m[2]}". Please use thousand, lakh or crore.`);
  const value = Math.round(number * unit * 100) / 100;
  if (value > largest) return confirm(value, `${rupees(value)} is a very large amount. Is that right?`);
  if (unit >= 1e5 && number >= 1000) return confirm(value, `That comes to ${rupees(value)}. Is that right?`);
  if (unit === 1 && value > 0 && value < smallest) {
    return choose([value, value * 1e3, value * 1e5].filter(v => v <= largest).map(v => ({ value: v, label: rupees(v) })),
      `Did you leave out "thousand" or "lakh"?`);
  }
  if (odd || swapped || about) return confirm(value, `${odd ? odd + " " : ""}Do you mean ${rupees(value)}?`);
  return ok(value);
}

// ---------------------------------------------------------------- numbers and spans
export function readInt(raw, { min = 0, max = 120, what = "number" } = {}) {
  const text = clean(raw).toLowerCase().replace(/\b(years?|yrs?|saal|old)\b/g, "").trim();
  if (saysDontKnow(text)) return { status: "unknown" };
  if (!/^\d+$/.test(text)) return bad(`Please give the ${what} as a whole number.`);
  const n = Number(text);
  if (n < min || n > max) return bad(`${n} does not look right for the ${what}. It should be between ${min} and ${max}.`);
  return ok(n);
}

const SPAN = {
  hours: { minute: 1 / 60, minutes: 1 / 60, min: 1 / 60, mins: 1 / 60, hour: 1, hours: 1, hr: 1, hrs: 1, h: 1, ghanta: 1, ghante: 1, day: 24, days: 24, din: 24 },
  months: { month: 1, months: 1, mahina: 1, mahine: 1, year: 12, years: 12, yr: 12, yrs: 12, saal: 12 } };
export function readSpan(raw, unit) {
  const text = clean(raw).toLowerCase();
  if (saysDontKnow(text)) return { status: "unknown" };
  const m = text.match(/^(\d+(?:\.\d+)?)\s*([a-z]+)?(?:\s*(?:and\s*)?(\d+(?:\.\d+)?)\s*([a-z]+))?$/);
  if (!m) return bad(`Please give a number with its unit, such as 5 ${unit}.`);
  const table = SPAN[unit];
  if (!m[2]) {
    const n = Number(m[1]);
    if (unit === "months") return choose([{ value: n, label: `${n} months` }, { value: n * 12, label: `${n} years` }], "Is that months or years?");
    return choose([{ value: n / 60, label: `${n} minutes` }, { value: n, label: `${n} hours` }], "Is that minutes or hours?");
  }
  const total = (Number(m[1]) * (table[m[2]] ?? NaN)) + (m[3] ? Number(m[3]) * (table[m[4]] ?? NaN) : 0);
  if (Number.isNaN(total)) return bad(`I could not read the unit. Please use ${unit}.`);
  return ok(Math.round(total * 100) / 100);
}

// ---------------------------------------------------------------- one of a list
export function readChoice(raw, options) {
  const text = clean(raw).toLowerCase();
  if (!text) return bad("Nothing was entered.");
  if (saysDontKnow(text)) return { status: "unknown" };
  const exact = options.find(o => o.id === text || o.label.toLowerCase() === text);
  if (exact) return ok(exact.id);
  const hits = options.filter(o => (o.words || []).some(w => new RegExp(`(^|[^\\p{L}])${w}($|[^\\p{L}])`, "iu").test(text)));
  if (hits.length === 1) return confirm(hits[0].id, `Do you mean "${hits[0].label}"?`);
  const list = (hits.length ? hits : options).map(o => ({ value: o.id, label: o.label }));
  return choose(list, "Which of these fits best?");
}

export function read(def, raw, { today }) {
  switch (def.type) {
    case "yesno": return readYesNo(raw);
    case "date": return readDate(raw, { today, past: def.past !== false, oldestYears: def.oldestYears });
    // "18000 a month" answers a monthly question. For any other question it stays unread.
    case "money": return readMoney(/month/i.test(`${def.label} ${def.ask}`) ? String(raw).replace(/\s*(?:\/|\b(?:a|per|every|each)\s+)?\s*month(?:ly)?\.?\s*$/i, "") : raw, def);
    case "int": return readInt(raw, { ...def, what: def.label.toLowerCase() });
    case "hours": case "months": return readSpan(raw, def.type);
    case "choice": return readChoice(raw, def.options);
    case "text": {
      const text = tidy(raw);
      if (!text) return bad("Nothing was entered.");
      return text.length > 200 ? bad("Please keep this under 200 characters.") : ok(text);
    }
    default: throw new Error(`No reader for ${def.type}`);
  }
}
export { fromMs };
