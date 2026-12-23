// npm run register            daily update: what is new, gone or changed
// npm run register -- --all   read every policy again
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { createSource, CREDIT } from "./source.mjs";
import { PERSONAL, insurer as shapeInsurer, isUin, policy as shapePolicy } from "./shape.mjs";

const WATCHED = ["say"];
export function difference(before, after) {
  const out = [];
  if (before.name !== after.name) out.push({ what: "name", from: before.name, to: after.name });
  for (const k of new Set([...Object.keys(before.facts), ...Object.keys(after.facts)])) for (const w of WATCHED) { const a = before.facts[k]?.[w] ?? null, b = after.facts[k]?.[w] ?? null; if (a !== b) out.push({ what: k, from: a, to: b }); }
  return out;
}

// Plans one day's work. New policies are always read; the rest are read again in turn, oldest first.
export async function update({ source, before, today, all = false, daily = 300, log = () => {}, keep = () => {} }) {
  const [list, onSale] = [(await source.insurers()).filter(i => i.kind !== "reinsurer"), (await source.onSale()).filter(p => isUin(p.uin))];
  const old = before.policies || {}, had = Object.values(old).filter(p => !p.gone), now = new Map(onSale.map(p => [p.uin.toUpperCase(), p]));
  // A broken answer must not empty the register.
  if (had.length > 100 && now.size < had.length * 0.9) throw new Error(`Only ${now.size} policies came back, and we hold ${had.length}. Nothing was changed.`);
  const changes = { date: today, new: [], gone: [], back: [], changed: [], failed: [] }, policies = { ...old };
  for (const p of had) if (!now.has(p.uin)) { policies[p.uin] = { ...p, gone: today }; changes.gone.push({ uin: p.uin, name: p.name, insurer: p.insurer }); }
  const due = [], turn = [];
  for (const [uin, p] of now) {
    const mine = old[uin], base = { uin, name: p.name, insurer: p.insurer_slug, category: p.category, page: p.url, read: "no", facts: {}, documents: [] };
    if (!mine) { policies[uin] = { ...base, first_seen: today }; changes.new.push({ uin, name: p.name, insurer: p.insurer_slug }); } else if (mine.gone) { const { gone, ...rest } = mine; policies[uin] = rest; changes.back.push({ uin, name: p.name, insurer: p.insurer_slug }); }
    if (PERSONAL.includes(p.category)) (all || !mine?.checked ? due : turn).push(uin);
  }
  turn.sort((a, b) => policies[a].checked.localeCompare(policies[b].checked)); due.push(...turn.slice(0, Math.max(0, daily - due.length)));
  log(`${list.length} insurers, ${now.size} policies on sale. Reading ${due.length}.`);
  let done = 0;
  const work = async uin => {
    try {
      const got = await source.policy(uin); if (!got) throw new Error("not found");
      const p = shapePolicy(got), was = policies[uin];
      if (was.checked) { const d = difference(was, p); if (d.length) changes.changed.push({ uin, name: p.name, insurer: was.insurer, what: d }); }
      policies[uin] = { ...was, ...p, uin, insurer: was.insurer, first_seen: was.first_seen, checked: today };
    } catch (e) { changes.failed.push({ uin, why: e.message }); }
    if (++done % 200 === 0) { log(`${done} of ${due.length}`); keep({ policies }); }
  };
  const queue = [...due]; await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await work(queue.shift()); }));
  const insurers = {};
  await Promise.all(list.map(async i => { try { const [a, b] = await Promise.all([source.insurer(i.slug), source.contacts(i.slug)]); insurers[i.slug] = { ...shapeInsurer(a, b), checked: today }; } catch (e) { insurers[i.slug] = before.insurers?.[i.slug] || { slug: i.slug, name: i.name, kind: i.kind }; changes.failed.push({ insurer: i.slug, why: e.message }); } }));
  changes.read = due;
  return { insurers, policies, changes };
}

const dir = new URL("./data/", import.meta.url), put = (name, x) => { const f = new URL(name, dir); writeFileSync(new URL(name + ".new", dir), JSON.stringify(x, null, 1)); renameSync(new URL(name + ".new", dir), f); };
export function load() {
  const insurers = existsSync(new URL("insurers.json", dir)) ? JSON.parse(readFileSync(new URL("insurers.json", dir))).insurers : {}, policies = {};
  for (const f of existsSync(new URL("policies/", dir)) ? readdirSync(new URL("policies/", dir)) : []) if (f.endsWith(".json")) for (const p of JSON.parse(readFileSync(new URL(`policies/${f}`, dir))).policies) policies[p.uin] = p;
  return { insurers, policies };
}
// A second run on the same day adds to that day's list. A policy that could be read the second time is no longer "not read".
export function merge(was, now) {
  const tried = new Set(now.read || []), out = { ...was, ...now, first: was.first || now.first };
  for (const k of ["new", "gone", "back", "changed"]) out[k] = [...(was[k] || []), ...(now[k] || [])];
  out.failed = [...(was.failed || []).filter(f => !tried.has(f.uin || f.insurer) && !(now.failed || []).some(n => n.uin === f.uin && n.insurer === f.insurer)), ...(now.failed || [])];
  delete out.read; return out;
}
export function save({ insurers, policies, changes }, today) {
  mkdirSync(new URL("policies/", dir), { recursive: true });
  const by = {}; for (const p of Object.values(policies)) if (/^[a-z0-9-]+$/.test(p.insurer)) (by[p.insurer] ??= []).push(p);
  for (const [slug, list] of Object.entries(by)) put(`policies/${slug}.json`, { credit: CREDIT, policies: list.sort((a, b) => a.uin.localeCompare(b.uin)) });
  // A small list for searching by name, so a page need not load every policy.
  put("index.json", { credit: CREDIT, updated: today, policies: Object.values(policies).map(p => ({ uin: p.uin, name: p.name, insurer: p.insurer, ...(p.gone && { gone: p.gone }) })) });
  if (insurers) put("insurers.json", { credit: CREDIT, updated: today, insurers });
  if (changes) { mkdirSync(new URL("changes/", dir), { recursive: true }); const f = new URL(`changes/${today}.json`, dir), was = existsSync(f) ? JSON.parse(readFileSync(f)) : null; put(`changes/${today}.json`, merge(was || {}, changes)); }
}

if (process.argv[1]?.endsWith("register/update.mjs")) {
  const today = new Date().toISOString().slice(0, 10), before = load(), first = !Object.values(before.policies).some(p => p.checked);
  const got = await update({ source: createSource(), before, today, all: process.argv.includes("--all"), log: console.log, keep: x => save(x, today) });
  if (first) got.changes = { date: today, first: true, policies: Object.keys(got.policies).length, new: [], gone: [], back: [], changed: [], failed: got.changes.failed };
  save(got, today); const c = got.changes;
  console.log(first ? `First full copy: ${c.policies} policies, ${c.failed.length} not read.` : `${c.new.length} new, ${c.gone.length} withdrawn, ${c.changed.length} changed, ${c.failed.length} not read.`);
}
