// Reminder emails, against a stand-in for Resend. Nothing is sent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { resend, createReminders, due, readPlan, sealer } from "../proxy/remind.mjs";
import { mailStub } from "../proxy/mail-stub.mjs";
import { createHandler } from "../proxy/handler.mjs";
const SITE = "https://site.example", CLOCK = "clock-word-of-24-letters", UIN = "ABCHLIP22001V012122", DAY = 864e5;
function setup(more = {}) {
  const at = { now: Date.UTC(2026, 11, 20, 4) }, paper = { text: "30 days" };
  const box = mailStub(async u => new Response(JSON.stringify(u.pathname.endsWith("index.json") ? { policies: [{ uin: UIN, name: "Sample Health", insurer: "abc" }] } : { policies: [{ uin: UIN, name: "Sample Health", facts: { notice: { ...paper } } }] })));
  const r = createReminders({ key: "k", from: "s <r@site.example>", secret: "s".repeat(32), clock: CLOCK, site: SITE, here: "https://proxy.example", fetcher: box.fetcher, now: () => at.now, pause: 0, ...more });
  return { r, box, at, paper, run: () => r.run(`Bearer ${CLOCK}`), link: (what, n = -1) => box.sent.at(n).text.match(new RegExp(`#${what}=([\\w-]+)`))?.[1] };
}
const ASK = { email: "Person@Mail.Example", lang: "en", items: [{ date: "2026-12-30", kind: "tell" }], covers: [], papers: 0 };

test("nothing is stored before the person presses the link", async () => {
  const s = setup(); assert.equal((await s.r.ask(ASK, "v")).ok, true); assert.equal(s.box.sent.length, 1); assert.equal(s.box.contacts.size, 0);
  assert.equal((await s.r.confirm({ pass: s.link("confirm") })).ok, true); assert.equal(s.box.contacts.size, 1);
  const kept = JSON.stringify([...s.box.contacts.values()]); assert.ok(!/2026-12-30|tell/.test(kept), "the plan is encrypted");
});
test("a link that is old, changed or made for something else does not work", async () => {
  const s = setup(); await s.r.ask(ASK, "v"); const pass = s.link("confirm"); assert.equal((await s.r.stop(pass)).ok, false); assert.equal((await s.r.confirm({ pass: `${pass.slice(0, -3)}AAA` })).ok, false); s.at.now += 3 * DAY; assert.equal((await s.r.confirm({ pass })).ok, false); assert.equal((await s.r.confirm(null)).ok, false); assert.equal(s.box.contacts.size, 0);
});
test("one email a week before, one a day before, one on the day, then the address is deleted", async () => {
  const s = setup(); await s.r.ask(ASK, "v"); await s.r.confirm({ pass: s.link("confirm") }); const got = [];
  for (let i = 0; i <= 12; i++) { const n = s.box.sent.length; await s.run(); await s.run(); if (s.box.sent.length > n) got.push([i, s.box.sent.length - n]); s.at.now += DAY; }
  assert.deepEqual(got, [[3, 1], [9, 1], [10, 1]]); assert.equal(s.box.contacts.size, 0); assert.match(s.box.sent.at(-1).text, /last reminder/);
});
test("an office's day is mentioned on the day only", async () => {
  const s = setup(); await s.r.ask({ ...ASK, items: [{ date: "2026-12-30", kind: "answer" }] }, "v"); await s.r.confirm({ pass: s.link("confirm") }); const got = [];
  for (let i = 0; i <= 12; i++) { const n = s.box.sent.length; await s.run(); if (s.box.sent.length > n) got.push(i); s.at.now += DAY; } assert.deepEqual(got, [10]);
});
test("the stop link deletes the person, also from a mail program", async () => {
  const s = setup(); await s.r.ask(ASK, "v"); await s.r.confirm({ pass: s.link("confirm") }); s.at.now += 3 * DAY; await s.run(); const mail = s.box.sent.at(-1);
  assert.equal(mail.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click"); const t = mail.headers["List-Unsubscribe"].match(/t=([\w-]+)/)[1];
  const handle = createHandler({ baseUrl: "https://p.example", apiKey: "", model: "m", publicModel: "m", origins: [SITE], remind: s.r });
  assert.equal((await handle(new Request(`https://proxy.example/v1/remind/stop?t=${t}`, { method: "POST" }), "v")).status, 200); assert.equal(s.box.contacts.size, 0);
});
test("a changed policy is reported once", async () => {
  const s = setup(); await s.r.ask({ ...ASK, items: [], covers: [UIN] }, "v"); await s.r.confirm({ pass: s.link("confirm") }); await s.run(); assert.equal(s.box.sent.length, 1);
  s.paper.text = "15 days"; s.at.now += DAY; await s.run(); s.at.now += DAY; await s.run(); assert.equal(s.box.sent.length, 2); assert.match(s.box.sent[1].text, /Sample Health/);
});
test("missing papers are mentioned once a week, four times at most", () => {
  let p = { l: "en", i: [], c: [], p: 3, n: 0, d: "2026-12-20" }, n = 0; for (let i = 1; i < 60; i++) { const d = due(p, new Date(Date.UTC(2026, 11, 20 + i)).toISOString().slice(0, 10)); if (d.nudge) n++; p = d.next; if (d.over) break; } assert.equal(n, 4); assert.equal(p.p, 0);
});
test("only days, kinds, product numbers and a count get through", () => {
  const got = readPlan({ ...ASK, name: "Asha", covers: [UIN, "<b>", 7], items: [...ASK.items, { date: "2020-01-01", kind: "tell" }, { date: "2026-12-31", kind: "constructor" }, { date: "2026-12-31", kind: "send", note: "hospital" }], papers: 500 }, "2026-12-20");
  assert.deepEqual(got.plan.i, [["2026-12-30", "tell", 0], ["2026-12-31", "send", 0]]); assert.deepEqual(got.plan.c, [[UIN, ""]]); assert.equal(got.plan.p, 99); assert.ok(!JSON.stringify(got).includes("Asha"));
  for (const email of ["", "a", "a@b", "a@b.c, d@e.f", "a\n@b.co", "x".repeat(250) + "@b.co"]) assert.equal(readPlan({ ...ASK, email }, "2026-12-20"), null, email);
});
test("nobody can flood an inbox", async () => {
  const s = setup({ perVisitor: 3, perDay: 5 }), codes = []; for (let i = 0; i < 4; i++) codes.push((await s.r.ask(ASK, "v")).status); assert.deepEqual(codes, [200, 200, 429, 429]); assert.equal(s.box.sent.length, 2);
  for (const v of ["w", "x", "y"]) codes.push((await s.r.ask({ ...ASK, email: `${v}@mail.example` }, v)).status); assert.deepEqual(codes.slice(4), [200, 200, 429]);
});
test("only the clock can start the daily run", async () => {
  const s = setup(); assert.equal((await s.r.run(null)).status, 401); assert.equal((await s.r.run("Bearer x")).status, 401); assert.equal((await s.run()).status, 200);
  const handle = createHandler({ baseUrl: "https://p.example", apiKey: "", model: "m", publicModel: "m", origins: [SITE], remind: s.r }); assert.equal((await handle(new Request("https://proxy.example/v1/remind/run"), "v")).status, 401);
});
test("another person's contacts at Resend are never touched", async () => { const s = setup(); s.box.contacts.set("other@mail.example", { email: "other@mail.example", unsubscribed: true, properties: {} }); await s.run(); assert.equal(s.box.contacts.size, 1); assert.equal(s.box.sent.length, 0); });
test("a failed send is tried again the next day", async () => {
  const s = setup(); await s.r.ask(ASK, "v"); await s.r.confirm({ pass: s.link("confirm") }); s.at.now += 3 * DAY; const real = s.box.fetcher; let once = true; const n = s.box.sent.length;
  const t = createReminders({ key: "k", from: "s <r@site.example>", secret: "s".repeat(32), clock: CLOCK, site: SITE, here: "https://proxy.example", now: () => s.at.now, pause: 0, fetcher: (u, o) => /\/emails$/.test(u) && once ? (once = false, new Response("{}", { status: 500 })) : real(u, o) });
  assert.equal((await t.run(`Bearer ${CLOCK}`)).failed, 1); assert.equal(s.box.sent.length, n); s.at.now += DAY; await t.run(`Bearer ${CLOCK}`); assert.equal(s.box.sent.length, n + 1);
});
test("it stays off without all settings", () => { assert.equal(createReminders({ key: "k", from: "f", secret: "short", clock: CLOCK }), null); assert.equal(createReminders({ from: "f", secret: "s".repeat(32) }), null); assert.equal(sealer("a".repeat(32)).open("plan", sealer("b".repeat(32)).seal("plan", 1)), null); });
test("a plan that gets shorter is still readable", async () => {
  const s = setup(), m = resend({ key: "k", fetcher: s.box.fetcher, pause: 0 }); for (const n of ["a".repeat(1100), "b".repeat(300), "c".repeat(20)]) { assert.ok(await m.keep("a@b.co", n)); assert.equal((await m.note("a@b.co")).note, n); }
});
