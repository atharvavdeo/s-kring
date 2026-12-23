// The register's facts were read from policy papers by an AI, and most were read once. A figure is
// shown as a figure only when the same figure is in the words quoted from the policy.
const UNITS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALE = { hundred: 100, thousand: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, crores: 1e7 };

// Every figure in a text, written as digits or as words: "sixty (60) days", "Rs 5,00,000", "2 lakh".
export function figures(text) {
  const out = new Set(), words = text.toLowerCase().replace(/(\d),(?=\d)/g, "$1").replace(/([a-z])-([a-z])/g, "$1 $2").match(/\d+(?:\.\d+)?|[a-z]+/g) || [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i]; let n = null;
    if (/^\d/.test(w)) n = Number(w);
    else if (w in TENS) { n = TENS[w]; if (UNITS[words[i + 1]] > 0 && UNITS[words[i + 1]] < 10) n += UNITS[words[++i]]; }
    else if (w in UNITS) n = UNITS[w];
    if (n === null) continue;
    out.add(n);
    const s = SCALE[words[i + 1]]; if (s) { out.add(n * s); i++; }
  }
  return out;
}
const spans = f => [...f].flatMap(n => [n, n * 12, n / 12, n * 24, n / 24, n * 7]);   // 5 years and 60 months are the same limit
export function backed(fact) {
  const said = figures(fact.say), seen = new Set(spans(figures(fact.quote)));
  return [...said].every(n => n <= 1 || seen.has(n));
}

// "Within 30 days of the event" becomes a date only when the statement holds exactly one limit and the quote has it.
export function limitIn(fact) {
  if (!fact || !backed(fact)) return null;
  if (/add-?on|rider|optional|section|endorsement|\bonly\b/i.test(`${fact.note || ""} ${fact.say}`)) return null;   // the limit may belong to one part of the policy
  const all = [...fact.say.toLowerCase().matchAll(/(\d+)\s*(?:calendar |working |business )?(hour|day|week|month|year)s?/g)];
  if (all.length !== 1 || /working|business/.test(all[0][0]) || figures(fact.say).size !== 1) return null;
  const n = Number(all[0][1]), unit = all[0][2];
  if (!new RegExp(`${unit}|${unit === "year" ? "month" : unit}`, "i").test(fact.quote)) return null;
  const event = /death|died|demise/i.test(fact.say) ? "death" : /discharge/i.test(fact.say) ? "discharge" : /admission|hospitali[sz]ation/i.test(fact.say) ? "admission" : /accident|event|loss|occurrence|injury|incident|damage/i.test(fact.say) ? "event" : null;
  if (!event) return null;
  return { from: event, ...(unit === "hour" ? { days: Math.floor(n / 24), hours: n } : unit === "day" ? { days: n } : unit === "week" ? { days: n * 7 } : { months: unit === "year" ? n * 12 : n }) };
}
