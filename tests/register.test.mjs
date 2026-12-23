// The insurer register: the daily update, the figure check and what a person is shown.
import assert from "node:assert/strict";
import test from "node:test";
import { difference, merge, update } from "../register/update.mjs";
import { checkSources, needsPerson } from "../register/sources.mjs";
import { createSource } from "../register/source.mjs";
import { policy as shape } from "../register/shape.mjs";
import { backed, figures, limitIn } from "../register/trust.mjs";
import { find, insurerRecord, policyCard } from "../register/lookup.mjs";

const fact = (say, quote, more = {}) => ({ key: "claim_intimation", label: "Tell them by", status: "quote-verified", display: say, quote, clause: "p. 4", ...more });
const raw = (uin, say = "Within 30 days of the accident", quote = "Written notice must be given within thirty (30) days of the accident.") => ({ uin, name: `Plan ${uin}`, category: "personal-accident", url: `https://indiainsurances.com/policy/${uin}`, analysis: { state: "machine" }, facts: [fact(say, quote)], documents: [] });
const fake = (uins, more = {}) => ({ asked: [], insurers: async () => [{ slug: "a-co", kind: "general" }, { slug: "re-co", kind: "reinsurer" }], insurer: async slug => ({ slug, name: "A Co", kind: "general" }), contacts: async () => ({ contacts: [] }),
  onSale: async () => uins.map(uin => ({ uin, name: `Plan ${uin}`, insurer_slug: "a-co", category: "personal-accident", url: "https://indiainsurances.com/p" })), async policy(u) { this.asked.push(u); return raw(u); }, ...more });
const U = n => `UIN${String(n).padStart(5, "0")}V01`;

test("figures are read as digits, words and Indian units", () => {
  assert.deepEqual([...figures("sixty (60) days, Rs 5,00,000, twenty-one days, 2 lakh")].sort((a, b) => a - b), [2, 21, 60, 200000, 500000]);
});
test("a figure that is not in the quoted words is not trusted", () => {
  assert.equal(backed({ say: "Within 30 days", quote: "within thirty days of the event" }), true);
  assert.equal(backed({ say: "60 months", quote: "after completion of five continuous years" }), true);
  assert.equal(backed({ say: "Within 90 days", quote: "within thirty days of the event" }), false);
});
test("a date is only worked out from one clear limit", () => {
  assert.deepEqual(limitIn({ say: "Within 90 days from the date of death", quote: "within 90 days from the date of death" }), { from: "death", days: 90 });
  assert.equal(limitIn({ say: "Planned: 3 days before; emergency: within 48 hours", quote: "3 days ... 48 hours" }), null);
  assert.equal(limitIn({ say: "Within 90 days from the date of death", quote: "within thirty days of the death" }), null, "wrong figure");
  assert.equal(limitIn({ say: "Within 7 working days of the accident", quote: "within 7 working days of the accident" }), null, "we do not know the holidays");
  assert.equal(limitIn({ say: "Immediately, in writing", quote: "immediately" }), null);
});
test("a card shows the last day, and shows only the quote when the figure does not match", () => {
  const good = { insurer: "a", ...shape(raw(U(1))) }, bad = { insurer: "a", ...shape(raw(U(2), "Within 60 days of the accident")) };
  const c = policyCard(good, { dates: { event: "2026-12-10" }, today: "2026-12-23" });
  assert.equal(c.tell_by.date, "2027-01-09"); assert.equal(c.tell_by.passed, false); assert.match(c.reading, /No person has checked/); assert.ok(c.credit.url);
  assert.equal(policyCard(good, { dates: { event: "2026-10-10" }, today: "2026-12-23" }).tell_by.passed, true);
  assert.equal(policyCard(good, { dates: {}, today: "2026-12-23" }).tell_by, null, "no date without a confirmed event date");
  const b = policyCard(bad, { dates: { event: "2026-12-10" }, today: "2026-12-23" });
  assert.equal(b.tell_by, null); assert.match(b.facts[0].warning, /not in the quoted words/); assert.doesNotMatch(b.facts[0].text, /60/);
});
test("page text cannot put markup, hidden letters or odd links on the screen", () => {
  const p = shape({ ...raw(U(1), "Within 30 days <img src=x onerror=alert(1)>\u202e", "within 30 days"), url: "javascript:alert(1)", documents: [{ kind: "wording", url: "data:text/html,x" }] });
  assert.doesNotMatch(JSON.stringify(p), /[<>\u202e]|javascript:|data:/);
});
test("only a product number or one full name counts as found, the rest gives choices", () => {
  const l = [{ uin: U(1), name: "Star Comprehensive Insurance Policy" }, { uin: U(2), name: "Star Women Care" }, { uin: U(3), name: "Home Shield" }];
  assert.equal(find(l, U(2).toLowerCase()).exact.uin, U(2));
  const r = find(l, "star compre"); assert.equal(r.exact, null); assert.equal(r.options[0].uin, U(1));
  assert.equal(find(l, "Home Shield").exact.uin, U(3)); assert.equal(find([...l, { uin: U(4), name: "Home Shield" }], "home shield").exact, null, "two versions with one name: ask");
  assert.deepEqual(find(l, "the insurance policy").options, []); assert.deepEqual(find(l, "").options, []);
});
test("the daily update finds new, withdrawn, returned and changed policies", async () => {
  const day1 = await update({ source: fake([U(1), U(2)]), before: {}, today: "2026-12-23" });
  assert.equal(day1.changes.new.length, 2); assert.deepEqual(Object.keys(day1.insurers), ["a-co"]);
  const day2 = await update({ source: fake([U(1), U(3)], { policy: async u => raw(u, u === U(1) ? "Within 15 days of the accident" : undefined, u === U(1) ? "within 15 days of the accident" : undefined) }), before: day1, today: "2026-12-24" });
  assert.deepEqual([day2.changes.new, day2.changes.gone, day2.changes.changed].map(l => l.map(x => x.uin)), [[U(3)], [U(2)], [U(1)]]);
  assert.deepEqual(day2.changes.changed[0].what, [{ what: "claim_intimation", from: "Within 30 days of the accident", to: "Within 15 days of the accident" }]);
  assert.equal(day2.policies[U(2)].gone, "2026-12-24"); assert.ok(day2.policies[U(2)].facts.claim_intimation, "a withdrawn policy is kept, because people still hold it");
  const day3 = await update({ source: fake([U(1), U(2), U(3)]), before: day2, today: "2026-12-25" });
  assert.deepEqual(day3.changes.back.map(x => x.uin), [U(2)]); assert.equal(day3.policies[U(2)].gone, undefined);
});
test("a broken answer never empties the register", async () => {
  const many = Array.from({ length: 200 }, (_, i) => U(i)), day1 = await update({ source: fake(many), before: {}, today: "2026-12-23" });
  await assert.rejects(update({ source: fake(many.slice(0, 20)), before: day1, today: "2026-12-24" }), /Nothing was changed/);
});
test("a policy that cannot be read keeps its old facts and is reported", async () => {
  const day1 = await update({ source: fake([U(1)]), before: {}, today: "2026-12-23" });
  const day2 = await update({ source: fake([U(1)], { policy: async () => { throw new Error("answered 500"); } }), before: day1, today: "2026-12-24" });
  assert.equal(day2.changes.failed[0].uin, U(1)); assert.deepEqual(day2.policies[U(1)].facts, day1.policies[U(1)].facts); assert.equal(day2.policies[U(1)].checked, "2026-12-23");
});
test("each day reads the oldest first, up to its limit", async () => {
  const uins = [U(1), U(2), U(3), U(4)], before = await update({ source: fake(uins), before: {}, today: "2026-12-20" }); before.policies[U(3)].checked = "2026-12-01";
  const s = fake(uins); await update({ source: s, before, today: "2026-12-23", daily: 1 }); assert.deepEqual(s.asked, [U(3)]);
});
test("the source keeps to its rate, slows down when asked, and only ever reads", async () => {
  const waits = [], calls = []; let n = 0;
  const source = createSource({ perMinute: 60, wait: async ms => { waits.push(ms); }, fetcher: async (url, o) => { calls.push([url, o]); return ++n === 1 ? new Response("", { status: 429, headers: { "retry-after": "7" } }) : Response.json({ insurers: [] }); } });
  await source.insurers(); await source.insurers();
  assert.ok(waits.some(w => w > 5000), "waits as told"); assert.ok(calls.every(([u, o]) => (o.method ?? "GET") === "GET" && !o.body && u.startsWith("https://indiainsurances.com/api/v1/")));
});
test("an insurer's record is compared with others of its kind", () => {
  const i = (slug, v) => [slug, { slug, name: slug, kind: "health", contacts: [], record: [{ metric: "claims_repudiated_pct", unit: "%", by_year: { "2023-24": 1, "2024-25": v } }] }];
  const r = insurerRecord(Object.fromEntries([i("a", 12), i("b", 4), i("c", 6), i("d", 8), i("e", 5)]), "a");
  assert.equal(r.refused.value, 12); assert.equal(r.refused.year, "2024-25"); assert.equal(r.refused.middle, 6); assert.match(r.note, /does not say how your claim/);
});
test("a change in wording alone is still reported", () => assert.equal(difference({ name: "A", facts: { x: { say: "a" } } }, { name: "A", facts: {} }).length, 1));
test("a limit that belongs to an add-on never becomes the policy's last day", () => {
  const f = { say: "Not after 30 days of such loss", quote: "claim intimated after 30 days of such loss", note: "This deadline is stated in the Personal Belongings add-on wording." };
  assert.equal(limitIn(f), null); assert.deepEqual(limitIn({ ...f, note: undefined }), { from: "event", days: 30 });
});
test("a second run on the same day adds to the list and clears what it could now read", () => {
  const m = merge({ date: "d", new: [{ uin: "A" }], failed: [{ uin: "B", why: "500" }, { uin: "C", why: "500" }] }, { date: "d", new: [], gone: [], back: [], changed: [], failed: [{ uin: "C", why: "404" }], read: ["B", "C"] });
  assert.deepEqual(m.new, [{ uin: "A" }]); assert.deepEqual(m.failed, [{ uin: "C", why: "404" }]); assert.equal(m.read, undefined);
});
test("the source watcher reports a changed page and never edits a rule", async () => {
  const rule = { id: "R1", source: { name: "Office", url: "https://www.Office.gov/a", quote: "You must claim within 60 days." } }, packs = { XX: { rules: [rule] } }, frozen = JSON.stringify(packs);
  const read = async (text, before = {}) => (await checkSources(packs, { before, today: "2026-12-23", crawl: async () => ({ docs: text ? [{ url: "https://www.office.gov/a", text }] : [], refused: [] }) }));
  const first = await read("You must claim within 60 days. It pays $255."), k = rule.source.url;
  assert.equal(first[k].state, "first reading"); assert.equal(needsPerson(first).length, 0);
  assert.equal((await read("You must claim within 60 days.  It pays $255.", first))[k].state, "same", "spacing is not a change");
  const money = await read("You must claim within 60 days. It pays $300.", first); assert.equal(money[k].state, "page changed"); assert.deepEqual([money[k].figures_gone, money[k].figures_new], [[255], [300]]);
  const gone = await read("You must claim within 30 days. It pays $255.", first); assert.equal(gone[k].state, "quote gone"); assert.equal(needsPerson(gone).length, 1);
  const blind = await read("", first); assert.equal(blind[k].state, "not readable"); assert.equal(blind[k].hash, first[k].hash, "the last good reading is kept");
  assert.equal(JSON.stringify(packs), frozen);
});
