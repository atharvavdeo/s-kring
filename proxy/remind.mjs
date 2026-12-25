// Reminder emails, sent through Resend.
//   ask      the page sends an address, days, kinds of reminder and product numbers. We send one email with a link.
//   confirm  the person pressed the link. Only now is anything stored, encrypted, with the address at Resend.
//   stop     deletes the address and everything with it. Mail programs can call it too (one-click unsubscribe).
//   run      once a day, called by the host's clock: sends what is due, and deletes whoever has nothing left.
// There is no database here. The plan lives as an encrypted note on the Resend contact, and only this service has the key.
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { CHANGED, KINDS, MAIL, PAPERS_NEXT, WHEN, papersLeft } from "./mail-words.mjs";
import { wordsIn } from "./words.mjs";

const LANGUAGES = new Set(["en", "hi", "bn", "mr", "te", "ta", "gu", "ur", "kn", "or", "ml", "pa"]), UIN = /^[A-Z0-9]{9,24}$/, DAY = /^\d{4}-\d{2}-\d{2}$/, EMAIL = /^[^\s@<>"',;:\\()[\]]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const MAX = { items: 12, covers: 8, ahead: 400, nudges: 4 }, PIECE = 240, PIECES = 5, field = i => `sakring_${i}`, BLANK = "."; // Resend keeps the old value when it is sent an empty one
const show = d => { const [y, m, n] = d.split("-").map(Number); return `${n} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${y}`; };
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), short = s => createHash("sha256").update(s).digest("base64url").slice(0, 10), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// A sealed note that only this service can read or make. "use" keeps a confirm link from working as a stop link.
export function sealer(secret) {
  const key = Buffer.from(hkdfSync("sha256", secret, "sakring", "reminders-1", 32));
  return {
    seal(use, v) { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv); c.setAAD(Buffer.from(use)); return Buffer.concat([iv, c.update(JSON.stringify(v), "utf8"), c.final(), c.getAuthTag()]).toString("base64url"); },
    open(use, t) { try { const b = Buffer.from(String(t), "base64url"), d = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12)); d.setAAD(Buffer.from(use)); d.setAuthTag(b.subarray(-16)); return JSON.parse(Buffer.concat([d.update(b.subarray(12, -16)), d.final()]).toString("utf8")); } catch { return null; } },
  };
}

// What the page asked for, reduced to the few things allowed. null when it does not hold up.
export function readPlan(b, today) {
  const email = typeof b?.email === "string" ? b.email.trim().toLowerCase() : ""; if (email.length > 254 || !EMAIL.test(email)) return null;
  const items = (Array.isArray(b.items) ? b.items : []).filter(i => i && DAY.test(i.date) && !Number.isNaN(Date.parse(i.date)) && Object.hasOwn(KINDS, i.kind) && gap(today, i.date) >= 0 && gap(today, i.date) <= MAX.ahead).slice(0, MAX.items).map(i => [i.date, i.kind, 0]);
  const covers = [...new Set((Array.isArray(b.covers) ? b.covers : []).filter(u => typeof u === "string" && UIN.test(u)))].slice(0, MAX.covers).map(u => [u, ""]), papers = Number.isInteger(b.papers) && b.papers > 0 ? Math.min(b.papers, 99) : 0;
  if (!items.length && !covers.length && !papers) return null;
  return { email, plan: { l: LANGUAGES.has(b.lang) ? b.lang : "en", i: items, c: covers, p: papers, n: 0, d: today } };
}

// What is due for one person today, and what their plan looks like afterwards. Pure, so it is easy to test.
// A missed day does no harm: each date remembers how far it got (0 nothing, 1 a week before, 2 a day before, 3 the day).
// An office that has to answer still has its days, so for that kind only the day itself counts.
export function due(plan, today, prints = {}) {
  const next = structuredClone(plan), rows = [], changed = []; let nudge = 0;
  next.i = next.i.flatMap(([date, kind, step]) => { const left = gap(today, date); if (left < -3) return []; const now = left <= 0 ? 3 : kind === "answer" ? 0 : left === 1 ? 2 : left <= 7 ? 1 : 0; if (now > step) rows.push({ date, kind, left }); return now >= 3 ? [] : [[date, kind, Math.max(step, now)]]; });
  next.c = next.c.map(([uin, print]) => { const p = prints[uin]; if (!p) return [uin, print]; if (print && p.print !== print) changed.push({ uin, name: p.name }); return [uin, p.print]; });
  if (next.p && gap(next.d, today) >= 7) { nudge = next.p; next.d = today; next.n++; if (next.n >= MAX.nudges) next.p = 0; }
  // A policy is watched for a year at most after the last sign of life, so no address stays for ever.
  next.s = plan.s || today; if (next.c.length && gap(next.s, today) > MAX.ahead) next.c = [];
  return { rows: rows.sort((a, b) => a.date < b.date ? -1 : 1), changed, nudge, next, over: !next.i.length && !next.c.length && !next.p };
}

// ---- the emails. Plain words, one button, a stop link.
function page({ lang, title, blocks, button, stop, foot }, tr) {
  const right = lang === "ur", P = 'style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#14231c"', S = 'style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#55645c"';
  return `<!doctype html><html lang="${lang}"${right ? ' dir="rtl"' : ""}><body style="margin:0;padding:24px 12px;background:#fff4df;font-family:-apple-system,'Segoe UI',Roboto,'Noto Sans',sans-serif"><div style="max-width:520px;margin:0 auto;padding:28px;background:#ffffff;border-radius:24px"><p style="margin:0 0 18px;font-size:15px;font-weight:700;color:#14231c">säkring</p><h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:#14231c">${esc(tr(title))}</h1>${blocks.map(b => b.head ? `<div style="margin:0 0 14px;padding:16px 18px;background:#f3f6f1;border-radius:16px"><p style="margin:0 0 4px;font-size:17px;font-weight:700;color:#14231c">${esc(b.head)}</p>${b.lines.map(l => `<p style="margin:0 0 4px;font-size:15px;line-height:1.5;color:#14231c">${esc(l)}</p>`).join("")}</div>` : `<p ${P}>${esc(b.lines.join(" "))}</p>`).join("")}<p style="margin:22px 0"><a href="${esc(button.url)}" style="display:inline-block;padding:14px 26px;background:#14231c;color:#ffffff;border-radius:28px;font-size:16px;font-weight:600;text-decoration:none">${esc(tr(button.words))}</a></p>${foot.map(f => `<p ${S}>${esc(tr(f))}</p>`).join("")}${stop ? `<p ${S}><a href="${esc(stop)}" style="color:#55645c">${esc(tr(MAIL.stop))}</a></p>` : ""}</div></body></html>`;
}
const words = ({ title, blocks, button, stop, foot }, tr) => [tr(title), "", ...blocks.flatMap(b => [...(b.head ? [b.head] : []), ...b.lines, ""]), `${tr(button.words)}: ${button.url}`, "", ...foot.map(tr), ...(stop ? [`${tr(MAIL.stop)}: ${stop}`] : [])].join("\n");
const letter = (lang, subject, m) => { const tr = wordsIn(lang); return { subject: tr(subject), html: page({ lang, ...m }, tr), text: words(m, tr) }; };
export const askLetter = (lang, link) => { const tr = wordsIn(lang); return letter(lang, MAIL.ask, { title: MAIL.ask, blocks: [{ lines: [tr(MAIL.askWhy)] }, { lines: [tr(MAIL.askGo)] }], button: { words: MAIL.askButton, url: link }, foot: [MAIL.askEnd, MAIL.from] }); };
export function dayLetter(lang, { rows, changed, nudge, over }, { app, stop }) {
  const tr = wordsIn(lang), when = n => n < 0 ? WHEN.late : n === 0 ? WHEN.today : n === 1 ? WHEN.tomorrow : WHEN.days(n);
  const blocks = [...rows.map(r => ({ head: tr(KINDS[r.kind][0]), lines: [`${tr(show(r.date))}, ${tr(when(r.left))}`, tr(KINDS[r.kind][1])] })), ...changed.map(c => ({ head: c.name, lines: [tr(CHANGED)] })), ...(nudge ? [{ head: tr(papersLeft(nudge)), lines: [tr(PAPERS_NEXT)] }] : [])];
  return letter(lang, rows.length ? MAIL.subject : changed.length ? MAIL.subjectPolicy : MAIL.subjectPapers, { title: MAIL.hello, blocks, button: { words: MAIL.open, url: app }, stop: over ? null : stop, foot: [...(over ? [MAIL.last] : []), MAIL.privacy, MAIL.from] });
}

// ---- Resend, over plain HTTP
export function resend({ key, fetcher = fetch, pause = 130 }) {
  let ready = null; const call = async (method, path, body, more = {}) => {
    const r = await fetcher(`https://api.resend.com${path}`, { method, headers: { Authorization: `Bearer ${key}`, ...(body && { "Content-Type": "application/json" }), ...more }, ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(15000) }); return { ok: r.ok, status: r.status, ...(await r.json().catch(() => ({}))) };
  };
  const id = e => encodeURIComponent(e), wait = () => new Promise(ok => setTimeout(ok, pause)), split = s => Object.fromEntries(Array.from({ length: PIECES }, (_, i) => [field(i), s.slice(i * PIECE, (i + 1) * PIECE) || BLANK]));
  // The note's fields must exist before the first contact. Making one that is there already does no harm.
  const fields = () => ready ||= (async () => { const have = new Set(((await call("GET", "/contact-properties")).data || []).map(p => p.key)); for (let i = 0; i < PIECES; i++) if (!have.has(field(i))) { await wait(); const r = await call("POST", "/contact-properties", { key: field(i), type: "string", fallback_value: "" }); if (!r.ok && r.status !== 409 && r.status !== 422) throw new Error("fields"); } })().catch(e => { ready = null; throw e; });
  return {
    send: (mail, idem) => call("POST", "/emails", mail, { "Idempotency-Key": idem }),
    async keep(email, note) { if (note.length > PIECE * PIECES) return false; await fields(); const properties = split(note), old = await call("PATCH", `/contacts/${id(email)}`, { properties, unsubscribed: false }); if (old.ok) return true; return (await call("POST", "/contacts", { email, unsubscribed: false, properties })).ok; },
    async drop(email) { const r = await call("DELETE", `/contacts/${id(email)}`); return r.ok || r.status === 404; },
    async note(email) { const r = await call("GET", `/contacts/${id(email)}`), v = p => typeof p === "object" && p ? p.value ?? "" : p ?? ""; return { off: r.unsubscribed === true, note: r.ok ? Array.from({ length: PIECES }, (_, i) => v(r.properties?.[field(i)])).join("").replaceAll(BLANK, "") : "" }; },
    async *everyone() { let after = ""; for (;;) { const r = await call("GET", `/contacts?limit=100${after && `&after=${after}`}`); if (!r.ok) throw new Error("list"); for (const c of r.data || []) yield c.email; if (!r.has_more || !r.data?.length) return; after = r.data.at(-1).id; await wait(); } },
    wait,
  };
}

// ---- the public entry of a policy: its name, and a short print of what it says about claims
export function register(site, fetcher = fetch) {
  const get = async p => { const r = await fetcher(`${site}/data/${p}`, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error("register"); return r.json(); }; let index; const files = new Map();
  return async uins => { const out = {}; if (!uins.length) return out; index ||= get("index.json"); const all = (await index).policies; for (const u of uins) { const p = all.find(x => x.uin === u); if (!p) continue; if (!files.has(p.insurer)) files.set(p.insurer, get(`policies/${p.insurer}.json`)); const e = (await files.get(p.insurer)).policies.find(x => x.uin === u); if (e) out[u] = { name: p.name, print: short(JSON.stringify([e.name, e.gone ?? null, Object.entries(e.facts || {}).map(([k, f]) => [k, f?.text ?? f?.value ?? f])])) }; } return out; };
}

const same = (a, b) => { const x = createHash("sha256").update(String(a)).digest(), y = createHash("sha256").update(String(b)).digest(); return timingSafeEqual(x, y); };
// Everything together. null when a setting is missing: then the page offers the calendar only.
export function createReminders({ key, from, secret, clock, site, here, fetcher = fetch, now = Date.now, pause, perVisitor = 5, perDay = 50, budget = 100_000 }) {
  if (!key || !from || !secret || secret.length < 32) return null;
  const box = sealer(secret), mail = resend({ key, fetcher, pause }), today = () => new Date(now() + 5.5 * 36e5).toISOString().slice(0, 10), visits = new Map(); let day = "", sent = 0;
  const pass = p => typeof p === "string" && p.length < 4000 ? p : "", links = email => { const t = box.seal("stop", { e: email }); return { page: `${site}/reminders#stop=${t}`, headers: { "List-Unsubscribe": `<${here}/v1/remind/stop?t=${t}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }; };
  const allow = visitor => { const d = today(); if (d !== day) { day = d; sent = 0; visits.clear(); } const n = visits.get(visitor) || 0; if (n >= perVisitor || sent >= perDay) return false; visits.set(visitor, n + 1); sent++; return true; };
  return {
    async ask(body, visitor) {
      const got = readPlan(body, today()); if (!got) return { status: 400, ok: false }; if (!allow(visitor)) return { status: 429, ok: false };
      const { headers } = links(got.email), link = `${site}/reminders#confirm=${box.seal("confirm", { ...got, x: now() + 1728e5 })}`, m = { from, to: [got.email], ...askLetter(got.plan.l, link), headers };
      // At most two of these a day to one address, counted by Resend itself, so every copy of this service agrees.
      for (const n of [1, 2]) { const r = await mail.send(m, `ask-${today()}-${short(got.email)}-${n}`); if (r.ok) return { status: 200, ok: true }; if (r.status !== 409) return { status: 502, ok: false }; }
      return { status: 429, ok: false };
    },
    async confirm(body) {
      const got = box.open("confirm", pass(body?.pass)); if (!got || got.x < now()) return { status: 400, ok: false };
      // The prints are taken now, so that only a later change is reported.
      const prints = await register(site, fetcher)(got.plan.c.map(c => c[0])).catch(() => ({})); got.plan.c = got.plan.c.filter(([u]) => prints[u] || !Object.keys(prints).length).map(([u]) => [u, prints[u]?.print || ""]);
      return await mail.keep(got.email, box.seal("plan", got.plan)).catch(() => false) ? { status: 200, ok: true } : { status: 502, ok: false };
    },
    async stop(p) { const got = box.open("stop", pass(p)); if (!got) return { status: 400, ok: false }; return await mail.drop(got.e).catch(() => false) ? { status: 200, ok: true } : { status: 502, ok: false }; },
    // Only the host's clock may start this. It counts, and never logs an address.
    async run(authorization) {
      if (!clock || clock.length < 16 || !same(authorization, `Bearer ${clock}`)) return { status: 401, ok: false };
      const d = today(), look = register(site, fetcher), end = now() + budget, count = { status: 200, ok: true, seen: 0, sent: 0, ended: 0, failed: 0 };
      for await (const email of mail.everyone()) {
        if (now() > end) { count.more = true; break; } await mail.wait(); let c; try { c = await mail.note(email); } catch { count.failed++; continue; } const plan = c.note && box.open("plan", c.note); if (!plan) continue; count.seen++;
        if (c.off) { await mail.drop(email); count.ended++; continue; }
        try {
          const all = due(plan, d, await look(plan.c.map(x => x[0])).catch(() => ({})));
          if (all.rows.length || all.changed.length || all.nudge) { const { page: stop, headers } = links(email); await mail.wait(); const r = await mail.send({ from, to: [email], ...dayLetter(plan.l, all, { app: `${site}/app#dates`, stop }), headers }, `day-${d}-${short(email)}`); if (r.ok) count.sent++; else if (r.status !== 409) { count.failed++; continue; } }
          await mail.wait(); if (all.over) { await mail.drop(email); count.ended++; } else if (JSON.stringify(all.next) !== JSON.stringify(plan) && !await mail.keep(email, box.seal("plan", all.next))) count.failed++;
        } catch { count.failed++; }
      }
      return count;
    },
  };
}
