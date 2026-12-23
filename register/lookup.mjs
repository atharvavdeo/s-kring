// What a person sees about their own policy. Nothing here calls a model or the internet.
import { dueDate } from "../engine/logic.js";
import { show } from "../engine/dates.js";
import { backed, limitIn } from "./trust.mjs";

const words = s => (s || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(w => w && !COMMON.has(w));
const COMMON = new Set(["the", "of", "and", "co", "company", "limited", "ltd", "insurance", "policy", "plan", "india"]);

// Ranked guesses for the person to pick from. Only a product number (UIN), or a full name that one policy alone has, counts as found.
export function find(list, text, { limit = 5 } = {}) {
  const q = words(text), uin = (text || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const exact = list.find(p => p.uin && p.uin === uin); if (exact) return { exact, options: [exact] };
  if (!q.length) return { exact: null, options: [] };
  const key = q.slice().sort().join(" "), same = list.filter(p => !p.gone && words(p.name).sort().join(" ") === key); if (same.length === 1) return { exact: same[0], options: same };
  const scored = list.map(p => { const name = words(`${p.name} ${p.short || ""}`), hit = q.filter(w => name.some(n => n === w || (w.length > 3 && n.startsWith(w)))).length; return { p, score: hit / q.length + hit / (name.length || 1) / 10 - (p.gone ? 0.2 : 0) }; });
  return { exact: null, options: scored.filter(x => x.score >= 0.5).sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name)).slice(0, limit).map(x => x.p) };
}

// Facts that decide a claim, in the order a person needs them.
export const SHOW = ["claim_intimation", "claim_documents", "claim_settlement_time", "death_benefit", "suicide_clause", "initial_waiting", "ped_waiting", "specific_waiting", "moratorium", "exclusions_main", "permanent_exclusions", "motor_exclusions", "copay", "deductible", "room_rent", "cashless", "grace_period", "section45", "pa_owner_driver", "third_party", "grievance"];
const HOW = { twice: "Two AI readings of the policy paper agreed. No person has checked it.", once: "One AI reading of the policy paper. No person has checked it.", no: "Nobody has read this policy paper yet. Open it and check." };

// dates: { death, event, admission, discharge } as YYYY-MM-DD, only those the person has confirmed.
export function policyCard(p, { dates = {}, today }) {
  const facts = SHOW.filter(k => p.facts?.[k]).map(k => { const f = p.facts[k], sure = backed(f); return { key: k, label: f.label, text: sure ? f.say : f.quote, quote: f.quote, clause: f.clause, note: f.note || null, warning: sure ? null : "Our summary gave a figure that is not in the quoted words, so only the quote is shown." }; });
  const limit = limitIn(p.facts?.claim_intimation), from = limit && (dates[limit.from] || (limit.from === "event" ? dates.death : undefined));
  let tellBy = null;
  if (limit && from) {
    const date = limit.hours !== undefined && limit.hours < 24 ? from : dueDate(from, limit);
    tellBy = { date, show: show(date), passed: today > date, text: p.facts.claim_intimation.say, late: "Tell them today even if the date has passed, and say why you are late. A genuine reason can still count." };
  }
  return { uin: p.uin, name: p.name, withdrawn: p.gone || null, approved: p.approved, reading: HOW[p.read] || HOW.no, checked: p.checked || null, tell_by: tellBy, tell: p.facts?.claim_intimation ? null : "The policy paper we hold does not say how soon to tell them. Tell them today.", facts, documents: p.documents, credit: { name: "IndiaInsurances", url: p.page } };
}

// How an insurer has treated claims, next to others of its kind. Published yearly by the regulator.
export function insurerRecord(insurers, slug) {
  const me = insurers[slug]; if (!me) return null;
  const last = (i, metric) => { const m = i.record?.find(r => r.metric === metric), y = m && Object.keys(m.by_year).sort().at(-1); return y ? { year: y, value: m.by_year[y], unit: m.unit, basis: m.basis, from: m.from } : null; };
  const compare = metric => {
    const mine = last(me, metric); if (!mine) return null;
    const others = Object.values(insurers).filter(i => i.kind === me.kind).map(i => last(i, metric)).filter(x => x && x.year === mine.year).map(x => x.value).sort((a, b) => a - b), mid = others.length / 2;
    return { ...mine, middle: others.length < 5 ? null : others.length % 2 ? others[mid - 0.5] : (others[mid - 1] + others[mid]) / 2, compared_with: others.length };
  };
  return { name: me.name, settled: compare("csr_count"), refused: compare("claims_repudiated_pct"), contacts: me.contacts, claims_page: me.claims_page, complaints_page: me.complaints_page, checked: me.checked, note: "A yearly average. It does not say how your claim will go.", credit: { name: "IndiaInsurances", url: me.page } };
}
