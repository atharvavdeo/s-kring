// Everything the desk can do. The buttons and the assistant call these same functions, so
// there is one set of rules. The engine decides; nothing here works out who is owed what.
import { Case } from "../engine/case.js";
import { PACKS } from "../engine/packs/index.js";
import { Recorder, firstBrokenRecord } from "../engine/recorder.js";
import { nextQuestion } from "../engine/engine.js";
import { inWords, checkExplanation } from "../engine/explain.js";
import { findFault, FAULTS } from "../engine/faults.js";
import { chance, optional } from "../engine/chance.js";
import { read, rupees } from "../engine/parse.js";
import { show, todayInIndia, daysBetween } from "../engine/dates.js";
import { FIRST_STEPS, HELPER, NOTE, PAPER_KINDS, noteText } from "./now.js";
import { insuredIn, readStory } from "./story.js";
import { KINDS, readShop, shop, SET_PRICE, EXTRAS } from "./shop.js";
import { find, policyCard, insurerRecord } from "../register/lookup.mjs";

const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
// "bank_trouble" is money or papers stuck with a bank. Only India's rules have it so far.
const EVENTS = ["death", "hospital", "crash", "bank_trouble"];
const OPEN = ["likely", "possible"];
const DEATH_PAPERS = ["Death certificate", "Post-mortem report"];
const CRASH_ONLY = ["injury", "other_insured", "victim_role", "other_vehicle_known", "other_vehicle_involved"];
const HOSPITAL_SIGNS = ["work_accident", "off_work", "cashless_wait", "discharge_wait", "insurer_refused", "pmjay_ok"];
export const EMERGENCY = { IN: "112", US: "911", CA: "911" };

// The page says "your" to the person. In a letter the person is the writer, so it becomes "my".
export const inMyWords = s => String(s).replace(/^Another vehicle hit you$/, "Another vehicle was involved").replace(/\bYour\b/g, "My").replace(/\byour\b/g, "my").replace(/\b(You|you) are\b/g, "I am").replace(/\b[Yy]ou were\b/g, "I was").replace(/\b(give|tell|pay|send|ask|to|for) you\b/g, "$1 me").replace(/\b[Yy]ou\b/g, "I");

// One screen of "which of these did they have?", so that a long list of questions becomes one.
export const THINGS = {
  IN: {
    death: ["bank_account", "locker", "life_policy", "jjby_debit", "sby_debit", "pf_member", "esic", "nps", "apy", "govt_savings", "shares"],
    hospital: ["health_policy", "pmjay_ok", "esic"],
  },
};
// Things to do at a desk or on a website, where a letter would only slow you down.
const NO_LETTER = new Set(["RBI-OMBUDSMAN", "PMJAY", "RAHAT", "NO-FAULT", "TRIBUNAL", "US-ER", "US-UNCLAIMED", "CA-LIFE-SEARCH"]);
// Rules about being paid late or refused. They matter only once a claim is in, so their questions
// wait until the person says so, or until one of these details is known.
export const AFTER_CLAIM = {
  "BANK-LATE": ["bank_papers_date", "bank_paid"], "LOCKER-LATE": ["locker_papers_date", "locker_done"], "LIFE-LATE": ["life_told_date"],
  "SURVEY-LATE": ["surveyor_date", "survey_done"], "OMBUDSMAN": ["insurer_refused", "complaint_date"], "AWARD-LATE": ["award_date"], "RBI-OMBUDSMAN": ["bank_complaint_date", "bank_reply"],
};
// Where to go when an office says no or stays silent.
const ESCALATE = { IN: [[/^(life|car|health) insurer|^bank and its insurer/i, "OMBUDSMAN"], [/^(bank|card company)$/i, "RBI-OMBUDSMAN"]] };
export const STATUS = Object.freeze({ start: ["Not started", 1], papers: ["Gathering papers", 2], ready: ["Ready to send", 2], sent: ["Waiting for their answer", 3], yes: ["They said yes", 4], no: ["They said no", 4] });
const HAPPENED = { crash: ["A road crash", "crash_date"], hospital: ["A hospital stay"], death: ["A death", "death_date"], bank_trouble: ["Money stuck with a bank"] };
export const PRIVATE = [
  { id: "name", label: "Your name", autocomplete: "name" },
  { id: "phone", label: "Your phone number", autocomplete: "tel" },
  { id: "address", label: "Your address", autocomplete: "street-address" },
  { id: "person", label: "Name of the person this is about", autocomplete: "off" },
];
const no = reason => ({ ok: false, reason });

export class Desk {
  constructor({ today, load, store = null, onChange = () => {} } = {}) {
    this.fixedToday = today; this.load = load; this.store = store; this.onChange = onChange;
    this.details = {}; this.covers = []; this.people = []; this.about = null; this.shared = new Set(); this.mail = null; this.files = []; this.box = null; this.keep = false; this.policy = null; this.shopping = null; this.shown = null; this.seen = [];
    this.#fresh("IN");
  }
  #fresh(country, saved) {
    this.country = country; this.pack = PACKS[country];
    this.recorder = new Recorder(saved?.recorder || {});
    this.skipped = new Set(saved?.skipped || []); this.off = new Set(saved?.off || []); this.letters = saved?.letters || {}; this.sent = saved?.sent || {}; this.replies = saved?.replies || {};
    this.version = (this.version || 0) + 1; this.stocked = saved?.stocked || false; this.ticks = new Set(saved?.ticks || []); this.nowOpen = saved?.nowOpen || false; this.chasing = new Set(saved?.chasing || []);
    this.case = new Case({ today: this.today, recorder: this.recorder, pack: { ...this.pack, rules: this.pack.rules.filter(r => !this.off.has(r.id)) } });
  }
  get today() { return this.fixedToday || (this.country === "IN" ? todayInIndia() : localToday()); }
  get started() { return EVENTS.some(e => this.case.values[e]); }
  get facts() { return this.pack.facts; }
  get events() { return EVENTS.filter(e => this.facts[e]); }

  #changed() { this.version++; if (this.keep) this.store?.save(this.#copy()).catch(() => {}); this.onChange(); }
  #copy() { return { country: this.country, facts: this.case.facts, filed: this.case.filed, recorder: this.recorder.saved(), skipped: [...this.skipped], off: [...this.off], letters: this.letters, sent: this.sent, replies: this.replies, files: this.files, stocked: this.stocked, ticks: [...this.ticks], nowOpen: this.nowOpen, chasing: [...this.chasing], details: this.details, covers: this.covers, people: this.people, about: this.about, shared: [...this.shared], mail: this.mail, policy: this.policy }; }

  // ------------------------------------------------ keeping the case
  // box holds the pictures and PDFs themselves (files.js). They are kept, and removed, together with the case.
  async setKeep(on) { this.keep = !!on; if (on) { await this.store.save(this.#copy()); await this.box?.keep(); } else { await this.box?.hold(); await this.store.clear(); } this.onChange(); }
  async restore() {
    const s = await this.store?.load().catch(() => null);
    if (!s || !PACKS[s.country]) return false;
    this.#fresh(s.country, s);
    // Only details this version still knows are brought back.
    this.case.facts = Object.fromEntries(Object.entries(s.facts).filter(([id]) => this.facts[id])); this.case.filed = s.filed || [];
    this.details = s.details || {}; this.covers = s.covers || []; this.people = s.people || []; this.about = s.about || null; this.shared = new Set(s.shared || []); this.mail = s.mail || null; this.files = s.files || []; this.policy = s.policy || null; this.keep = true;
    await this.case.recalculate(); this.#changed();
    return true;
  }
  // Clearing the sample case leaves the person's own policies, and the family, alone.
  async clear({ leaveCovers = false } = {}) { const kept = leaveCovers && (this.covers.length || this.people.length) && this.keep; if (kept) await this.box?.hold(); await this.store?.clear(); this.keep = false; this.shopping = null; this.details = {}; this.about = null; if (!leaveCovers) { this.covers = []; this.people = []; this.shared.clear(); this.mail = null; } this.files = this.files.filter(f => this.covers.some(c => c.id === f.cover) || this.people.some(p => p.id === f.who)); this.box?.forget(); this.policy = null; this.shown = null; this.seen = []; this.version++; this.#fresh(this.country); if (kept) await this.setKeep(true); else this.onChange(); }

  // ------------------------------------------------ the person's own policies
  // { id, kind, slug, known, values, extra }. Read from a paper or typed, and always checked by the person first.
  async saveCover(c) {
    const at = this.covers.findIndex(x => x.id === c.id); if (at >= 0) this.covers[at] = c; else this.covers.push({ ...c, id: c.id || `p${Date.now().toString(36)}${this.covers.length}` });
    await this.#fromCovers(); await this.#policyNow(); this.#changed(); return { ok: true, waiting: this.waiting().some(w => w.by === "document") };
  }
  dropCover(id) { const c = this.covers.find(x => x.id === id); this.covers = this.covers.filter(x => x.id !== id); if (c?.known && this.policy?.uin === c.values.uin) this.policy = null; this.files = this.files.filter(f => f.cover !== id); this.box?.forget(); this.#changed(); }
  // ------------------------------------------------ the family
  // { id, name, relation }. A policy or a file with "who" belongs to that person. Without it, it is the user's own.
  savePerson({ id, name, relation }) {
    const p = { id: id || `w${Date.now().toString(36)}`, name: String(name || "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, 60), relation }, at = this.people.findIndex(x => x.id === p.id);
    if (at >= 0) this.people[at] = p; else if (this.people.length >= 12) return null; else this.people.push(p); this.#changed(); return p.id;
  }
  dropPerson(id) { const gone = new Set(this.covers.filter(c => c.who === id).map(c => c.id)); this.people = this.people.filter(p => p.id !== id); this.covers = this.covers.filter(c => c.who !== id); this.files = this.files.filter(f => f.who !== id && !gone.has(f.cover)); if (this.about === id) this.about = null; this.box?.forget(); this.#changed(); }
  // Who the case is about. Their policies then answer the questions, and their name goes into the letters.
  async setAbout(id) { const p = this.people.find(x => x.id === id), old = this.people.find(x => x.id === this.about); if (!this.details.person || this.details.person === old?.name) { if (p) this.details.person = p.name; else delete this.details.person; } this.about = p ? id : null; await this.#fromCovers(); await this.#policyNow(); this.#changed(); }
  // A life or accident policy pays for one person only, so another person's never fits. Health and car cover can be shared.
  #theirs(c) { return !this.about || !["life", "accident"].includes(c.kind) || !c.who || c.who === this.about; }
  // The policy that fits an office, or what happened. Two of the same kind: the one that covers the day.
  coverFor(payer = "") {
    const v = this.case.values, p = String(payer), kinds = /other vehicle/i.test(p) ? [] : /car insurer/i.test(p) ? ["motor"] : /health insurer/i.test(p) ? ["health"] : /life insurer/i.test(p) ? ["life"] : p && !/^insur/i.test(p) ? [] : [...(v.crash ? ["motor"] : []), ...(v.hospital ? ["health"] : []), ...(v.death ? ["life", "accident"] : [])];
    const day = v.crash_date || v.death_date || this.today, on = c => !(c.values.start > day || c.values.end < day);
    for (const k of kinds) { const all = this.covers.filter(c => c.kind === k && this.#theirs(c)), about = all.filter(c => this.about && c.who === this.about), mine = [...about, ...all.filter(c => !about.includes(c))]; if (mine.length) return mine.find(on) || mine[0]; }
    return !this.started && this.covers.length === 1 ? this.covers[0] : null;
  }
  // What a saved policy answers. It waits for the person's yes, like everything that is not typed as an answer.
  async #fromCovers() {
    if (this.country !== "IN" || !this.started || !this.covers.length) return;
    const v = this.case.values, day = v.crash_date || v.death_date || this.today, on = c => !(c.values.start > day || c.values.end < day), of = k => this.covers.filter(c => c.kind === k && this.#theirs(c)), list = [], add = (detail, said) => { if (said !== undefined && this.facts[detail] && !this.case.facts[detail] && !this.case.waiting[detail]) list.push({ detail, said }); };
    if (v.hospital && of("health").some(on)) add("health_policy", "yes");
    if (v.death && of("life").some(on)) add("life_policy", "yes");
    const car = v.crash && this.coverFor("Car insurer"), yes = b => b === true ? "yes" : b === false ? "no" : undefined;
    if (car) { add("policy_start", car.values.start && show(car.values.start)); add("policy_end", car.values.end && show(car.values.end)); add("own_damage_cover", yes(car.extra?.own_damage)); add("owner_cover", yes(car.extra?.owner_cover)); }
    if (list.length) await this.note(list, "document");
  }
  // The last day to tell the insurer hangs on the day it happened, so the policy card is worked out again when that day is known.
  async #policyNow() {
    if (this.country !== "IN") return; const v = this.case.values, day = v.crash_date || v.work_accident_date || v.death_date || null, mine = this.coverFor(), uin = this.policy?.uin || (mine?.known ? mine.values.uin : null);
    if (!uin || this.policy?.uin === uin && this.policy.day === day) return; const shown = this.shown; try { await this.openPolicy(uin); } catch { /* The list could not be loaded. The rest still works. */ } this.shown = shown;
  }

  // ------------------------------------------------ facts
  setCountry(country) {
    if (!PACKS[country]) return no("There are checked rules for India, the United States and Canada only.");
    if (country !== this.country) { this.#fresh(country); this.policy = null; this.shopping = null; this.onChange(); }
    return { ok: true, country: this.pack.name };
  }
  // What happened, from the boxes on the page. A box left empty is a "no".
  // Something else happened too. Nothing already answered is lost.
  async also(event) { if (!this.events.includes(event)) return no("Pick what happened."); await this.#set(event, "yes"); await this.#fromCovers(); await this.#policyNow(); this.#changed(); return { ok: true }; }
  async begin(events) {
    if (!events.some(e => this.events.includes(e))) return no("Pick at least one.");
    for (const e of this.events) await this.#set(e, events.includes(e) ? "yes" : "no");
    await this.#fromCovers(); await this.#policyNow(); this.#changed(); return { ok: true };
  }
  // An injury at work or a refused bill was told without naming the event: the hospital rules cover it.
  // A death in a crash also opens the bank, insurance and pension rules.
  async #follow() {
    if (!EVENTS.some(e => this.case.values[e]) && HOSPITAL_SIGNS.some(f => this.case.values[f] !== undefined)) { for (const e of this.events) await this.#set(e, e === "hospital" ? "yes" : "no"); }
    if (this.case.values.crash && this.case.values.injury === "death" && !this.case.values.death) { await this.#set("death", "yes"); if (!this.case.facts.death_cause) await this.#set("death_cause", "accident"); } }
  async #set(fact, raw) { const r = await this.case.propose(fact, raw, "user"); return ["ok", "confirm", "unknown"].includes(r.status) ? this.case.confirm(fact) : r; }

  // The person's own answer. Returns options when it can be read in two ways.
  async answer(fact, raw, pick) {
    const def = this.facts[fact]; if (!def) return no("That is not a detail this case uses.");
    const r = pick === undefined ? await this.case.propose(fact, raw, "user") : this.case.waiting[fact]?.reading;
    if (!r || r.status === "bad") { delete this.case.waiting[fact]; return no(r?.say || "Please answer again."); }
    if (r.status === "choose" && pick === undefined) return { ok: false, reason: r.say, options: r.options };
    if (r.status === "confirm" && pick === undefined) return { ok: false, reason: r.say, options: [{ value: r.value, label: this.say(fact, r.value) }] };
    const done = await this.case.confirm(fact, pick);
    if (done.ok) { this.skipped.delete(fact); await this.#follow(); await this.#policyNow(); this.#changed(); }
    return done;
  }
  skip(fact) { this.skipped.add(fact); this.#changed(); }
  things() {
    const lists = THINGS[this.country] || {}, v = this.case.facts;
    return [...new Set(EVENTS.filter(e => this.case.values[e]).flatMap(e => lists[e] || []))].filter(f => !v[f] && this.case.waiting[f]?.by !== "document").map(f => ({ fact: f, label: this.facts[f].label, ask: this.facts[f].ask, find: this.facts[f].find }));
  }
  async stock(have, rest) {
    for (const t of this.things()) await this.#set(t.fact, have.includes(t.fact) ? "yes" : rest === "no" ? "no" : "don't know");
    this.stocked = true; this.#changed(); return { ok: true };
  }

  // The assistant's notes. Nothing it writes counts until the person says it is right.
  // The person wrote 5/12 and the model passed on "5 December". The person's own words win, so they choose.
  #asTold(def, given) {
    if (def.type !== "date") return given;
    const got = read(def, String(given), { today: this.today }); if (!["ok", "confirm"].includes(got.status)) return given;
    for (const [raw] of String(this.lastWords()).matchAll(/(?<![\d/.-])\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}(?!\d)|(?<![\d/.-])\d{1,2}\/\d{1,2}(?![\d/])/g)) { const own = read(def, raw, { today: this.today }); if (own.status === "choose" && own.options.some(o => o.value === got.value)) return raw; }
    return given;
  }
  // What the assistant noted, and what plain code reads in the same message that the assistant left out, such as
  // the unknown vehicle in "hit and run". All of it waits for the person's yes.
  async noteTold(list) {
    const words = String(this.lastWords?.() || ""), given = new Set((list || []).map(d => d.detail)), is = f => this.case.values[f] === true || (list || []).some(d => d.detail === f && /^yes$/i.test(String(d.said).trim()));
    const read = known => readStory(words, { has: f => !!this.facts[f], known });
    // After a death, a slow bank belongs to the death. It is bank trouble only if the person's words say so.
    if (is("death") && !read({ death: true }).some(d => d.detail === "bank_trouble")) list = (list || []).filter(d => !["bank_trouble", "bank_problem"].includes(d.detail));
    const more = given.size && words.length < 1200 ? read({ crash: is("crash"), death: is("death"), bank: is("bank_trouble") }).filter(d => !given.has(d.detail) && !this.case.facts[d.detail] && !this.events.includes(d.detail)) : [];
    // The question is "Is the vehicle that caused the crash known?" So a yes also says that there was one.
    const all = [...(list || []), ...more], has = f => all.some(d => d.detail === f) || this.case.facts[f];
    if (this.facts.other_vehicle_involved && all.some(d => d.detail === "other_vehicle_known" && /^yes$/i.test(String(d.said).trim())) && !has("other_vehicle_involved")) all.push({ detail: "other_vehicle_involved", said: "yes" });
    return this.note(all);
  }
  async note(list, by = "model") {
    const noted = [], problems = [];
    for (const { detail, said: given } of (list || []).slice(0, 40)) {
      const def = this.facts[detail]; if (!def) { problems.push({ detail, problem: "There is no such detail. Use an id from details_you_can_note." }); continue; }
      const said = this.#asTold(def, given);
      const reading = read(def, String(said), { today: this.today }), now = this.case.facts[detail];
      // Silence about a crash or a hospital is not a no. Only the page's own choice can say that.
      if (EVENTS.includes(detail) && reading.value === false && this.case.values[detail] !== true) { noted.push({ detail, not_needed: true }); continue; }
      if (["ok", "confirm"].includes(reading.status) && now && !now.unknown && now.value === reading.value) { noted.push({ detail, already_confirmed: true }); continue; }
      const r = await this.case.propose(detail, String(said), by);
      if (r.status === "bad") { delete this.case.waiting[detail]; problems.push({ detail, problem: r.say }); }
      else noted.push({ detail, read_as: r.status === "choose" ? null : r.status === "unknown" ? "don't know" : this.say(detail, r.value), ...(r.status === "choose" && { ask_which: r.options.map(o => o.label) }) });
    }
    // Details of a crash mean nothing without a crash.
    if (!this.case.values.crash && !this.case.waiting.crash) for (const f of CRASH_ONLY) if (this.case.waiting[f]) { delete this.case.waiting[f]; const i = noted.findIndex(n => n.detail === f); if (i >= 0) noted.splice(i, 1); problems.push({ detail: f, problem: "This is only for a road crash. If there was one, note the crash too." }); }
    this.#changed();
    this.unread = problems;
    return { ok: noted.length > 0, noted, problems };
  }
  waiting() { return Object.entries(this.case.waiting).map(([fact, w]) => ({ fact, by: w.by, label: this.facts[fact].label, status: w.reading.status, options: w.reading.options, say: w.reading.status === "unknown" ? "Don't know" : w.reading.value === undefined ? null : this.say(fact, w.reading.value) })); }
  async confirmWaiting() {
    const check = this.checkConfirm(); if (!check.ok) return check;
    const unread = this.unread || []; this.unread = [];
    for (const w of this.waiting()) if (w.status !== "choose") await this.case.confirm(w.fact);
    // One true event answers the others, unless the person said otherwise.
    if (this.started) for (const e of this.events) if (!this.case.facts[e]) await this.#set(e, "no");
    await this.#follow(); await this.#fromCovers(); await this.#policyNow();
    this.#changed();
    return { ok: true, ...(unread.length && { could_not_read: unread }), ask_which_is_right: this.waiting().map(w => ({ about: w.label, options: w.options?.map(o => o.label) })), ...this.brief() };
  }
  checkConfirm() {
    const ready = this.waiting().filter(w => w.status !== "choose");
    return ready.length ? { ok: true, details: Object.fromEntries(ready.map(w => [w.label, w.say])) } : no([...this.waiting().map(w => `${w.label} can be read in more than one way: ${w.options.map(o => o.label).join(" or ")}. Ask which one.`), ...(this.unread || []).map(p => `${p.detail}: ${p.problem}`)].join(" ") || "Those details are already in the case.");
  }
  async pickWaiting(fact, value) { const r = await this.case.confirm(fact, value); if (r.ok) this.#changed(); return r; }
  drop(fact) { delete this.case.waiting[fact]; this.#changed(); }

  told() { return Object.entries(this.case.facts).map(([fact, f]) => ({ fact, label: this.facts[fact].label, say: f.unknown ? "Don't know" : this.say(fact, f.value), unknown: !!f.unknown })); }
  say(fact, v) {
    const d = this.facts[fact];
    if (d.type === "yesno") return v ? "Yes" : "No";
    if (d.type === "date") return show(v);
    if (d.type === "money") return this.country === "IN" ? rupees(v) : `$${v.toLocaleString("en-US")}`;
    if (d.type === "choice") return d.options.find(o => o.id === v)?.label ?? String(v);
    if (d.type === "months") { const y = Math.floor(v / 12), m = Math.round(v % 12); return [y && `${y} year${y > 1 ? "s" : ""}`, m && `${m} month${m > 1 ? "s" : ""}`].filter(Boolean).join(" ") || "0 months"; }
    if (d.type === "hours") return `${v} hour${v === 1 ? "" : "s"}`;
    return String(v);
  }

  // ------------------------------------------------ results
  // A rule that hangs on something they may not have had. Better to find that out than to answer ten more questions.
  #findFirst(r) {
    if (r.gate || r.state === "ruled_out") return null;
    const listed = new Set(Object.values(THINGS[this.country] || {}).flat()), rule = this.pack.rules.find(x => x.id === r.rule);
    return rule.needs.map(n => n.if.fact).find(f => listed.has(f) && this.case.facts[f]?.unknown) || null;
  }
  #later(r) {
    const v = this.case.values, begun = f => v[f] !== undefined && !(f === "insurer_refused" && v[f] === false);
    return r.state === "need_fact" && !!AFTER_CLAIM[r.rule] && !this.chasing.has(r.rule) && !AFTER_CLAIM[r.rule].some(begun);
  }
  // "I have already claimed": ask what is needed to see if they are late.
  chase(rule) {
    if (!AFTER_CLAIM[rule]) return no("That is not a check for after a claim.");
    this.chasing.add(rule); this.#changed();
    const r = this.case.run?.results.find(x => x.rule === rule);
    return { ok: true, ask: r?.ask.find(f => !this.case.facts[f]) || null };
  }
  next() {
    if (!this.case.run || this.case.run.clashes.length) return this.case.run?.next || null;
    const useful = this.case.run.results.filter(r => r.relevant && !this.#findFirst(r) && !this.#later(r)), skip = [...this.case.unknowns, ...this.skipped];
    const q = nextQuestion(useful, skip, [], this.facts);
    return q && { ...q, type: this.facts[q.fact].type, label: this.facts[q.fact].label };
  }
  // What to ask now: first whatever settles a result that is one answer away, then the checklist, then the rest.
  step() {
    if (!this.case.run || this.case.run.clashes.length) return this.next();
    const close = this.groups().close.filter(r => r.ask.some(f => !this.skipped.has(f)));
    if (close.length) { const q = nextQuestion(close, [...this.case.unknowns, ...this.skipped], [], this.facts); if (q) return this.question(q.fact); }
    const things = this.stocked ? [] : this.things();
    return things.length > 1 ? { kind: "things", things } : this.next();
  }
  question(fact) { const d = this.facts[fact]; return d && { kind: "ask", fact, ask: d.ask, find: d.find, type: d.type, label: d.label, options: d.options?.map(o => ({ id: o.id, label: o.label })) }; }
  groups() {
    const all = (this.case.run?.results || []).filter(r => r.relevant), open = all.filter(r => OPEN.includes(r.state) && !this.#findFirst(r));
    const soonest = r => r.clocks.filter(c => c.who === "you" && c.date && !c.passed).map(c => c.date).sort()[0] || "9999";
    open.sort((a, b) => b.urgent - a.urgent || (soonest(a) < soonest(b) ? -1 : soonest(a) > soonest(b) ? 1 : 0) || (a.state === b.state ? 0 : a.state === "likely" ? -1 : 1));
    const insured = ["life_policy", "health_policy", "own_damage_cover", "owner_cover", "jjby_debit", "sby_debit"].some(f => this.case.values[f] === true);
    const later = all.filter(r => !r.gate && this.#later(r) && !this.#findFirst(r) && (r.event !== "complaint" || insured)), waiting = all.filter(r => r.state === "need_fact" && !this.#later(r)), first = new Map();
    for (const r of all) { const f = this.#findFirst(r); if (f) first.set(f, [...(first.get(f) || []), r.title]); }
    return { open, find: [...first].map(([fact, titles]) => ({ fact, label: this.facts[fact].label, find: this.facts[fact].find, titles })), later, close: waiting.filter(r => r.close && !this.#findFirst(r)), waiting: waiting.filter(r => !r.close && !this.#findFirst(r)), out: all.filter(r => r.state === "ruled_out"), off: [...this.off].map(id => ({ rule: id, title: this.pack.rules.find(r => r.id === id)?.title })) };
  }
  // ------------------------------------------------ one claim: its papers, where it stands, how strong it looks
  // The payer is the person's own insurer, so their own policy matters.
  #ownInsurer(payer) { return this.country === "IN" && /^(life|car|health) insurer/i.test(payer); }
  papersFor(rule) {
    const r = this.case.run?.results.find(x => x.rule === rule), list = new Map();
    for (const p of (r?.papers || []).filter(p => !/^None /.test(p))) for (const name of this.#kinds(p)) { const old = list.get(name); list.set(name, { id: `paper:${name}`, name, say: p, optional: optional(p) && (old?.optional ?? true) }); }
    return [...list.values()].map(p => ({ ...p, have: this.ticks.has(p.id), files: this.files.filter(f => f.paper === p.id && this.#counts(f)) }));
  }
  chance(rule) {
    const r = this.groups().open.find(x => x.rule === rule); if (!r) return null;
    const v = this.case.values, day = v.crash_date || v.death_date || this.today, c = this.#ownInsurer(r.payer) ? this.coverFor(r.payer) : null;
    return chance(r, { papers: this.papersFor(rule), days: d => daysBetween(this.today, d), policy: !this.#ownInsurer(r.payer) ? null : !c ? "missing" : c.values.start > day || c.values.end < day ? "off" : "on" });
  }
  status(rule) {
    const p = this.papersFor(rule).filter(x => !x.optional), n = p.filter(x => x.have).length, reply = this.replies[rule]?.said;
    const id = reply || (this.sent[rule] ? "sent" : this.case.approvals[rule] || (p.length && n === p.length) ? "ready" : n ? "papers" : "start"), [say, step] = STATUS[id];
    return { id, say, step, on: this.replies[rule]?.on || this.sent[rule] || null };
  }
  // The person applied some other way: at a desk, on a website, or with the office's own form.
  async applied(rule, on = true) { if (on === !!this.sent[rule]) return; if (on) this.sent[rule] = this.today; else { delete this.sent[rule]; delete this.replies[rule]; this.case.filed = this.case.filed.filter(f => f.rule !== rule); } await this.recorder.add({ owner: "user", action: on ? "applied" : "not_applied", detail: { rule } }); this.#changed(); }
  async replied(rule, said) { if (said) this.replies[rule] = { said, on: this.today }; else delete this.replies[rule]; await this.recorder.add({ owner: "user", action: said ? "reply_noted" : "reply_removed", detail: { rule, said } }); this.#changed(); }
  // The free complaint that fits this payer, when its rule is in this case.
  escalate(rule) { const r = this.case.run?.results.find(x => x.rule === rule), id = (ESCALATE[this.country] || []).find(([re]) => re.test(r?.payer || ""))?.[1]; return id && id !== rule && this.case.run.results.some(x => x.rule === id && x.relevant) ? id : null; }
  // What happened, in the page's own short words: [["A road crash", "20 December 2026"], ...]
  story() { const v = this.case.values; return EVENTS.filter(e => v[e]).map(e => [HAPPENED[e][0], v[HAPPENED[e][1]] ? show(v[HAPPENED[e][1]]) : null]); }
  // Another person's Aadhaar does not tick the paper for this case.
  #counts(f) { return !f.who || f.who === this.about; }
  addFile(f) { this.files.push(f); if (f.paper && this.#counts(f)) this.ticks.add(f.paper); this.#changed(); }
  moveFile(id, paper) { const f = this.files.find(x => x.id === id); if (!f) return; const old = f.paper; f.paper = paper || null; if (f.paper && this.#counts(f)) this.ticks.add(f.paper); if (old && !this.files.some(x => x.paper === old)) this.ticks.delete(old); this.#changed(); }
  dropFile(id) { const f = this.files.find(x => x.id === id); this.files = this.files.filter(x => x.id !== id); if (f?.paper && !this.files.some(x => x.paper === f.paper)) this.ticks.delete(f.paper); this.box?.forget(); this.#changed(); }

  // Only sums of money the engine is sure about. The total is a floor, not a promise.
  known() { const l = this.groups().open.filter(r => r.state === "likely" && r.amount?.min > 0); return { count: l.length, total: l.reduce((n, r) => n + r.amount.min, 0) }; }
  money(n) { return this.country === "IN" ? rupees(n) : `$${n.toLocaleString("en-US")}`; }
  dates() {
    const rows = this.groups().open.flatMap(r => r.clocks.filter(c => c.date).map(c => ({ rule: r.rule, title: r.title, payer: r.payer, who: c.who, say: c.say, soft: c.soft, date: c.date, show: c.show, passed: c.passed, days: daysBetween(this.today, c.date) })));
    if (this.policy?.tell_by) { const t = this.policy.tell_by; rows.push({ rule: null, title: this.policy.name, payer: "Your insurer", who: "you", say: "Tell your insurer", soft: false, date: t.date, show: t.show, passed: t.passed, days: daysBetween(this.today, t.date) }); }
    return rows.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  }
  // The day each saved policy ends, so nobody forgets to renew.
  renewals() { return this.covers.filter(c => c.values.end && c.values.end >= this.today).map(c => ({ rule: null, cover: c.id, title: c.values.plan || c.values.insurer || "My policy", payer: c.values.insurer || "Your insurer", who: "you", say: "Renew this policy", soft: false, date: c.values.end, show: show(c.values.end), passed: false, days: daysBetween(this.today, c.values.end) })).sort((a, b) => a.date < b.date ? -1 : 1); }
  // For the reminder emails: a day and a kind of thing to do. No name, no office, no amount.
  reminders() {
    const seen = new Set(), rows = [...this.dates().filter(d => !d.passed && d.days <= 400).map(d => ({ date: d.date, kind: !d.rule ? "tell" : d.who === "you" ? "send" : "answer" })), ...this.renewals().filter(d => d.days <= 400).map(d => ({ date: d.date, kind: "renew" }))];
    return rows.sort((a, b) => a.date < b.date ? -1 : 1).filter(r => { const k = r.date + r.kind; return !seen.has(k) && seen.add(k); }).slice(0, 12);
  }
  calendar() {
    const esc = s => s.replace(/[\\;,]/g, m => `\\${m}`).replace(/\n/g, "\\n"), flat = d => d.replaceAll("-", ""), stamp = `${flat(this.today)}T000000Z`;
    const rows = [...this.dates(), ...this.renewals()].filter(d => !d.passed);
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//säkring//EN", ...rows.flatMap((d, i) => ["BEGIN:VEVENT", `UID:${flat(d.date)}-${i}-${d.rule || "policy"}@sakring`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${flat(d.date)}`, `SUMMARY:${esc(`${d.say}${d.soft ? " (best by)" : ""}`)}`, `DESCRIPTION:${esc(`${d.title}. ${d.payer}.`)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(d.say)}`, "TRIGGER:-P3D", "END:VALARM", "END:VEVENT"]), "END:VCALENDAR", ""].join("\r\n");
  }
  why(rule) {
    const r = this.case.run?.results.find(x => x.rule === rule); if (!r) return null;
    const s = Array.isArray(r.source) ? r.source[0] : r.source;
    return { facts: r.used.filter(f => this.case.values[f] !== undefined).map(f => ({ fact: f, label: this.facts[f].label, say: this.say(f, this.case.values[f]) })), source: s && { name: s.name, url: s.url, para: s.para, checked: s.checked && show(s.checked), read: s.read, quote: s.quote }, version: r.version };
  }

  // ------------------------------------------------ letters
  canWrite(rule) { return !NO_LETTER.has(rule) && this.groups().open.some(r => r.rule === rule); }
  letter(rule) {
    if (!this.canWrite(rule)) return no("There is no letter for this one. Follow the steps on its card.");
    const r = this.case.run.results.find(x => x.rule === rule), why = this.why(rule), d = this.details, they = r.clocks.filter(c => c.who === "payer"), low = s => /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s, listed = new Set(why.facts.map(f => f.fact)), always = ["death_date", "crash_date", "work_accident_date"].filter(f => this.case.values[f] && !listed.has(f)).map(f => ({ fact: f, label: this.facts[f].label, say: this.say(f, this.case.values[f]) }));
    const own = this.country === "IN" ? this.coverFor(r.payer) : null, mine = own?.values || {}, seen = r.event === "crash" && r.payer === "Car insurer" ? d : {};
    const lines = [`To: ${mine.insurer ? `${mine.insurer} (${low(r.payer)})` : r.payer}`, `Date: ${show(this.today)}`, `Subject: ${inMyWords(r.title)}${d.person ? ` (${d.person})` : ""}`, "", "Dear Sir or Madam,", "",
      `I am writing about this: ${low(inMyWords(r.title))}. Please deal with it under the rules named below, and tell me your decision in writing.`, "",
      "The details:", ...(d.person ? [`- Name: ${d.person}`] : []), ...[...always, ...why.facts].filter(f => !EVENTS.includes(f.fact) && this.case.values[f.fact] !== false).map(f => `- ${inMyWords(f.label)}: ${f.say}`), ...(r.event === "crash" ? ["place", "my_vehicle", ...(r.payer === "Car insurer" ? ["my_policy"] : []), "other_vehicle", "police"].filter(id => d[id]).map(id => `- ${NOTE.find(n => n.id === id).label}: ${d[id]}`) : []), ...(mine.policy_no && !seen.my_policy ? [`- Policy number: ${mine.policy_no}`] : []), ...(mine.member_no ? [`- Member number: ${mine.member_no}`] : []), "",
      ...(r.papers?.length ? ["I am sending copies of:", ...r.papers.filter(p => !/, if /.test(p)).map(p => `- ${inMyWords(p)}`), ""] : []),
      ...(they.length ? [`Time limit: ${they.map(c => `${low(inMyWords(c.say))}${c.date ? ` by ${c.show}` : ""}`).join("; ")}.`, ""] : []),
      `The rule: ${why.source.name}${why.source.para ? `, ${why.source.para}` : ""}.`, "",
      "If anything is missing, please list it in writing in one go.", "", "Yours faithfully,", d.name || "[your name]", ...(d.phone ? [d.phone] : []), ...(d.address ? [d.address] : [])];
    return { ok: true, rule, title: r.title, payer: r.payer, text: lines.join("\n") };
  }
  // Only the boxes that were sent change. An empty box removes that detail.
  setDetails(d) {
    for (const p of [...PRIVATE, ...NOTE]) if (p.id in d) { const v = String(d[p.id] || "").replace(p.long ? /[\u0000-\u0009\u000b-\u001f]+/g : /[\u0000-\u001f]+/g, " ").trim().slice(0, p.max || 200); if (v) this.details[p.id] = v; else delete this.details[p.id]; }
    this.#changed();
  }
  async approve(rule, text) { const r = await this.case.approve(rule, { rule, text }); if (r.ok) { this.letters[rule] = text; this.#changed(); } return r; }
  approved(rule, text) { return !!this.case.approvals[rule] && this.letters[rule] === text; }
  // This site sends nothing. The person sends the letter and tells us, so the record and dates are right.
  async markSent(rule, text) {
    const r = await this.case.file(rule, { rule, text }, async () => ({ sent_by: "the person", on: this.today }));
    if (r.ok) { this.sent[rule] = this.today; } this.#changed(); return r;
  }

  // ------------------------------------------------ the first hour, papers and the printed case
  firstSteps() { return FIRST_STEPS[this.country].map(p => ({ title: p.title, steps: p.steps.map(s => ({ ...s, done: this.ticks.has(`now:${s.id}`) })) })); }
  helper() { return HELPER[this.country] || null; }
  touch() { this.#changed(); }
  openNow(on = true) { this.nowOpen = on; this.#changed(); }
  tick(id, on) { if (on) this.ticks.add(id); else this.ticks.delete(id); this.#changed(); }
  note_text() { return noteText(this.details, show(this.today)); }
  // One list for every open claim, so that a paper is fetched once.
  // A person who is alive has no death certificate to look for.
  #kinds(p) {
    const died = this.case.values.death === true || this.case.values.injury === "death", kinds = PAPER_KINDS.filter(([, re]) => re.test(p)).map(([name]) => name).filter(name => died || !DEATH_PAPERS.includes(name));
    return kinds.length ? kinds : !died && /if the person died/.test(p) ? [] : [p];
  }
  papers() {
    const list = new Map();
    for (const r of this.groups().open) for (const p of (r.papers || []).filter(p => !/^None /.test(p))) for (const name of this.#kinds(p)) { if (!list.has(name)) list.set(name, []); list.get(name).push({ title: r.title, say: p }); }
    return [...list].map(([name, uses]) => ({ id: `paper:${name}`, name, uses, have: this.ticks.has(`paper:${name}`) })).sort((a, b) => b.uses.length - a.uses.length);
  }
  // Short words for a family chat: what may be owed, by when, and what is still missing. No answers and no numbers from papers.
  shareText(rule = null) {
    const open = this.groups().open.filter(r => !rule || r.rule === rule), when = r => r.clocks.filter(c => c.who === "you" && c.date && !c.passed).sort((a, b) => a.date < b.date ? -1 : 1)[0];
    const missing = rule ? this.papersFor(rule).filter(p => !p.have && !p.optional).map(p => p.name) : this.papers().filter(p => !p.have).map(p => p.name);
    return [rule ? open[0]?.title : "What we may be owed", ...(rule ? [open[0]?.payer] : []), "", ...(open.length ? [] : ["- Nothing yet"]), ...open.flatMap(r => [...(rule ? [] : [`- ${r.title} (${r.payer})`]), `${rule ? "" : "  "}Status: ${this.status(r.rule).say}`, ...(when(r) ? [`${rule ? "" : "  "}Last date: ${when(r).show}`] : [])]), ...(missing.length ? ["", "Papers we still need:", ...missing.slice(0, 15).map(m => `- ${m}`)] : []), "", "From official rules, worked out with säkring: https://sakring.vercel.app/app"].join("\n");
  }
  // Everything on one printed page, for family, a lawyer or a help desk.
  caseText() {
    const g = this.groups(), rows = this.dates(), papers = this.papers(), n = NOTE.some(x => this.details[x.id]);
    return ["säkring: case summary", `${this.pack.name}, ${show(this.today)}`, ...(this.details.person ? [`About: ${this.details.person}`] : []), "",
      ...(rows.length ? ["DATES", ...rows.map(d => `- ${d.show}: ${d.say}${d.soft ? " (best by)" : ""}${d.passed ? " (passed)" : ""}. ${d.title}`), ""] : []),
      "WHAT MAY BE OWED", ...(g.open.length ? g.open.flatMap(r => { const w = this.why(r.rule); return [`- ${r.title}: ${r.state === "likely" ? "likely owed" : "possible"}`, `  Who: ${r.payer}`, ...(r.amount?.text ? [`  Amount: ${r.amount.text}`] : []), ...(r.steps || []).map(s => `  Step: ${s}`), `  Rule: ${w.source.name}, ${w.source.para}${w.source.url ? `. ${w.source.url}` : ""}`, ...(this.sent[r.rule] ? [`  Sent on ${show(this.sent[r.rule])}`] : [])]; }) : ["- Nothing yet"]), "",
      ...(papers.length ? ["PAPERS", ...papers.map(p => `[${p.have ? "x" : " "}] ${p.name}`), ""] : []),
      "ANSWERS GIVEN", ...this.told().map(t => `- ${t.label}: ${t.say}`), "", ...(n ? [this.note_text(), ""] : []),
      "General information from official rules. Not legal advice. No lawyer has checked these rules."].join("\n");
  }
  checklist(which) {
    if (which === "papers") { this.shown = "papers"; this.onChange(); const p = this.papers(); return p.length ? { ok: true, papers: p.map(x => ({ paper: x.name, have: x.have, needed_for: x.uses.length })) } : no("There are no open results yet, so there is no paper list."); }
    this.shown = "now"; this.openNow();
    return { ok: true, steps: this.firstSteps().map(p => ({ when: p.title, do: p.steps.map(s => s.say) })), helping_a_stranger: this.helper()?.say, note: "The steps are open on the page. The visitor can write an accident note there. You cannot see it." };
  }

  // ------------------------------------------------ accountability
  async flag(rule) {
    const r = this.case.run?.results.find(x => x.rule === rule); if (!r) return no("That result is not here.");
    const shown = this.case.runEvent, mark = await this.recorder.add({ owner: "user", action: "rule_flagged", parents: [shown.id], detail: { rule, version: r.version } });
    const fault = findFault(this.recorder.events, shown.id, { rules: Object.fromEntries(this.pack.rules.map(x => [x.id, x])) });
    this.off.add(rule); this.case.pack = { ...this.case.pack, rules: this.case.pack.rules.filter(x => x.id !== rule) };
    await this.case.recalculate(); this.#changed();
    return { ok: true, event: mark.id, fault };
  }
  async unflag(rule) { this.off.delete(rule); this.case.pack = { ...this.case.pack, rules: this.pack.rules.filter(x => !this.off.has(x.id)) }; await this.recorder.add({ owner: "user", action: "rule_back_on", detail: { rule } }); await this.case.recalculate(); this.#changed(); }
  trace(event) { return findFault(this.recorder.events, event, { rules: Object.fromEntries(this.pack.rules.map(x => [x.id, x])) }); }
  async recordOk() { return firstBrokenRecord(this.recorder.events); }
  // The model's words, checked against the results. extra: text the assistant was shown, such as a policy.
  async checkReply(text) {
    if (!this.case.run) return [];
    const problems = checkExplanation(text, { results: this.case.run.results, values: { ...this.case.values, ...Object.fromEntries(this.seen.map((s, i) => [`seen${i}`, s])) }, today: this.today });
    await this.recorder.add({ owner: "model", action: "explained", parents: [this.case.runEvent.id], outcome: problems.length ? "marked" : "ok", detail: { problems: problems.length } });
    this.onChange(); return problems;
  }
  // The person's latest message. The page fills this in.
  lastWords = () => "";
  // A vehicle office's answer settles who pays. Code reads it, and it waits for the person's yes.
  async officeSaid(text) {
    const v = this.case.values, said = insuredIn(text), now = this.case.waiting.other_insured;
    if (!said || !this.facts.other_insured || v.crash !== true || v.other_vehicle_known !== true || v.other_insured !== undefined || (now && now.by !== "guide")) return;
    await this.note([{ detail: "other_insured", said }], "guide");
  }
  heard(text) { this.seen.push(String(text).slice(0, 20000)); if (this.seen.length > 30) this.seen.shift(); }

  // ------------------------------------------------ policies and hospitals (India)
  async findPolicy(text) {
    if (this.country !== "IN") return no("The policy list covers insurers in India only.");
    const [{ policies }, { insurers }] = await Promise.all([this.load("index.json"), this.load("insurers.json")]);
    const named = policies.map(p => ({ ...p, short: insurers[p.insurer]?.short || insurers[p.insurer]?.name })), r = find(named, text, { limit: 8 });
    return { ok: r.options.length > 0, reason: r.options.length ? undefined : "No policy with that name. Try the insurer's name and a word from the policy, or the product number (UIN) on its first page.", exact: !!r.exact, options: r.options.map(p => ({ uin: p.uin, name: p.name, insurer: insurers[p.insurer]?.name || p.insurer })) };
  }
  async openPolicy(uin) {
    const { policies } = await this.load("index.json"), row = policies.find(p => p.uin === uin); if (!row) return no("That product number is not in the list. Search for the policy by its name first.");
    const [file, { insurers }, lists] = await Promise.all([this.load(`policies/${row.insurer}.json`), this.load("insurers.json"), this.load("hospitals.json")]), p = file.policies.find(x => x.uin === uin), v = this.case.values;
    const card = policyCard(p, { today: this.today, dates: { death: v.death_date, event: v.crash_date || v.work_accident_date || v.death_date } });
    this.policy = { ...card, day: v.crash_date || v.work_accident_date || v.death_date || null, insurer: insurerRecord(insurers, row.insurer), hospitals: lists.insurers[row.insurer]?.list || null, kind: insurers[row.insurer]?.kind };
    this.shown = "policy"; this.#changed();
    return { ok: true, ...this.policyBrief() };
  }
  // A new policy to buy: filters and sorts by facts. It never picks one. What was said before is kept, so "only Acko" narrows the last list.
  async shopFor(text) {
    if (this.country !== "IN") return no("New policies can be compared for India only.");
    const [{ insurers }, data] = await Promise.all([this.load("insurers.json"), this.load("shop.json")]), said = readShop(text, { insurers }), was = this.shopping?.ask;
    const same = was && !(said.kind && (said.kind !== was.kind || said.ages.length || said.budget)), ask = { ...said };
    if (same) { for (const k of ["kind", "budget", "cover"]) ask[k] ??= was[k]; ask.special ||= was.special; if (!ask.ages.length) ask.ages = was.ages; if (!ask.insurers.length && !/\b(?:any|all|every|other) (?:insurers?|compan\w+)\b/i.test(text)) ask.insurers = was.insurers; }
    // "Tata" means one company for health and another for life, so the names are read again with the kind that is known.
    if (!said.kind && ask.kind && said.insurers.length) ask.insurers = readShop(`${text} ${KINDS[ask.kind].label}`, { insurers }).insurers;
    if (ask.kind === "car" || ask.kind === "bike") { const now = said.kind === ask.kind ? said.vehicle : readShop(`${text} ${KINDS[ask.kind].label}`, { insurers }).vehicle, old = same ? was.vehicle || {} : {}; ask.vehicle = { size: now.size || old.size || null, part: now.part || old.part || null, extras: now.extras.length ? [...new Set([...(old.extras || []), ...now.extras])] : old.extras || [], brand_new: now.brand_new || !!old.brand_new }; }
    ask.kind ??= "health"; const plain = text.trim(); if (same && !ask.ages.length && /^\d{1,2}(?:\s*(?:,|and|&)\s*\d{1,2})*$/.test(plain)) ask.ages = plain.match(/\d+/g).map(Number);
    const found = shop(ask, { rows: data.policies, insurers });
    this.shopping = { ask, ...found, list: found.list.map(p => ({ ...p, company: insurers[p.insurer]?.short || p.insurer, website: insurers[p.insurer]?.website || null, record: insurerRecord(insurers, p.insurer)?.settled || null })), credit: data.credit };
    this.shown = "shop"; this.onChange();
    return this.shopBrief();
  }
  shopBrief() {
    const s = this.shopping; if (!s) return no("Nothing was compared yet."); const { ask } = s; if (s.motor) return this.motorBrief(s);
    const need = !ask.ages.length && ["health", "topup", "term", "critical"].includes(s.kind) ? "How old is each person who should be covered?" : !ask.cover && ["health", "topup", "term"].includes(s.kind) ? "How much cover do you want, such as 5 lakh or 10 lakh?" : null;
    return { ok: s.total > 0, ...(!s.total && { reason: "No policy on the regulator's list fits that. Try another insurer or kind." }), looked_for: { kind: s.label, ...(ask.ages.length && { ages: ask.ages }), ...(ask.budget && { budget_a_year: rupees(ask.budget) }), ...(ask.cover && { cover: rupees(ask.cover) }) }, how_many: s.total, with_a_known_price: s.priced,
      policies: s.list.slice(0, 6).map(p => ({ name: p.name, insurer: p.company, product_number: p.uin, price: priceWords(p.price) || (p.charts && !s.ask.ages.length ? "The insurer publishes prices by age. Give the ages to see it." : p.table ? `The insurer publishes a price table, page ${p.table.page} of its paper. It is linked on the page.` : "Not published in the papers we hold. Get a quote from the insurer."), ...(p.budget && { budget: { within: "Fits the budget", some: "Fits the budget in some cities only", over: "Over the budget" }[p.budget] }), ...(p.ped && { wait_for_an_illness_you_have_now: p.ped.say }), ...(p.copay && { your_share_of_bills: p.copay.say }), ...(p.room && { room: p.room.say }), ...(p.record && { insurer_settled_claims: `${p.record.value}% in ${p.record.year}` }) })),
      ...(s.none.length && { nothing_found_from: s.none }), ...(need && { ask_next: need }), about_prices: "Prices come from the insurer's own chart and can have changed. The insurer's quote decides." };
  }
  motorBrief(s) {
    const { ask, motor: m } = s, thing = s.kind === "car" ? "car" : "two-wheeler";
    return { ok: s.total > 0, ...(!s.total && { reason: "No policy on the regulator's list fits that. Try another insurer." }), looked_for: { kind: s.label, cover: PARTS[m.part], ...(m.extras.length && { extras: m.extras }), ...(ask.budget && { budget_a_year: rupees(ask.budget) }) }, third_party_price: setWords(s.kind, m.set), how_many: m.policies, from_insurers: m.companies, with_a_known_price: 0,
      policies: s.list.slice(0, ask.insurers.length ? 6 : 25).map(p => ask.insurers.length ? { name: p.name, insurer: p.company, product_number: p.uin, covers: PARTS[p.part], ...(p.addons && { extras_named: p.addons.say }), ...(p.cashless && { cashless_repair: p.cashless.say }), ...(p.excess && { you_pay_first: p.excess.say }), ...(p.record && { insurer_settled_claims_of_all_kinds: `${p.record.value}% in ${p.record.year}` }) } : { insurer: p.company, name: p.name, ...(m.extras.length && { has_extras: p.has.map(k => EXTRAS[k][0]) }), ...(p.record && { insurer_settled_claims_of_all_kinds: `${p.record.value}% in ${p.record.year}` }) }),
      ...(s.none.length && { nothing_found_from: s.none }), ...(m.absent.length && { not_in_our_list: m.absent.map(a => a.name) }), ...(!m.set && { ask_next: `What size is the engine, such as 1197 cc? For an electric ${thing}, the motor's kW.` }), about_prices: `The government sets the third-party price, before tax. The price for damage to your own ${thing} depends on its model, age and city, so only the insurer's quote gives it.` };
  }
  policyBrief() {
    const p = this.policy; if (!p) return { policy: null };
    return { policy: p.name, insurer: p.insurer?.name, tell_insurer: p.tell_by ? { by: p.tell_by.show, passed: p.tell_by.passed, rule: p.tell_by.text } : p.facts.find(f => f.key === "claim_intimation")?.text || p.tell, points: p.facts.slice(0, 14).map(f => ({ about: f.label, say: (f.text || "").slice(0, 300), clause: f.clause })), how_read: p.reading, complaints: p.insurer?.complaints_page };
  }
  async hospitals() { const d = await this.load("hospitals.json"); return { checked: show(d.checked), insurers: Object.entries(d.insurers).map(([slug, x]) => ({ slug, ...x })).sort((a, b) => a.full.localeCompare(b.full)) }; }
  async findHospitals(insurer) {
    if (this.country !== "IN") return no("Hospital lists are here for India only.");
    const { insurers, checked } = await this.hospitals(), q = String(insurer || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length > 2 && !/^(insurance|health|general|company|limited|ltd|the|and)$/.test(w));
    const hit = q.length ? insurers.filter(i => q.some(w => `${i.name} ${i.full} ${i.slug}`.toLowerCase().split(/[^a-z0-9]+/).includes(w))) : [];
    this.shown = "hospital"; this.onChange();
    return { ok: true, insurers: hit.slice(0, 4).map(i => ({ name: i.full, official_list: i.list, website: i.list ? undefined : i.website })), government: GOVERNMENT_LISTS, ask_the_hospital: ASK_HOSPITAL, links_checked: checked, note: "These are the official lists. This site does not recommend or rank hospitals." };
  }

  // ------------------------------------------------ what the assistant may read
  brief() {
    const g = this.groups(), n = this.step();
    return { results: g.open.map(r => ({ id: r.rule, title: r.title, payer: r.payer, state: r.state === "likely" ? "likely owed" : "possible", amount: r.amount?.text || null, your_dates: r.clocks.filter(c => c.who === "you" && c.date).map(c => `${c.say} ${c.soft ? "(best by)" : "by"} ${c.show}${c.passed ? " (passed)" : ""}`) })), one_answer_away: g.close.map(r => ({ title: r.title, payer: r.payer, needs: r.ask.map(f => this.facts[f].label) })), find_out_first: g.find.map(f => ({ detail: f.fact, about: f.label, where_to_look: f.find })), still_open: g.waiting.length, ruled_out: g.out.length,
      next_question: !n ? null : n.kind === "clash" ? { clash: n.say } : n.kind === "things" ? { ask: "Which of these did they have?", checklist: n.things.map(t => ({ detail: t.fact, about: t.label })), tip: "Ask about these in one message. The visitor can also tick them on the page." } : { detail: n.fact, ask: n.ask, options: n.options?.map(o => o.label), where_to_look: n.find } };
  }
  state() {
    const kinds = { yesno: "yes/no", int: "number", months: "length of time", hours: "hours", money: "amount", date: "date" };
    return { today: show(this.today), country: this.pack.name, version: this.version, emergency_number: EMERGENCY[this.country],
      confirmed: this.told().map(t => ({ detail: t.fact, about: t.label, value: t.say })), waiting_for_visitor: this.waiting().map(w => ({ detail: w.fact, about: w.label, value: w.say, choose: w.options?.map(o => o.label) })),
      ...this.brief(), ...(this.policy ? { opened_policy: this.policy.name, opened_policy_number: this.policy.uin } : {}), ...(this.shopping ? { comparing_new_policies: true } : {}), ...(this.covers.length ? { saved_policies: this.covers.map(c => this.coverBrief(c)), about_saved_policies: "The visitor added these. Names and policy numbers are kept from you. Use open_policy with the product number for the terms." } : {}),
      details_you_can_note: Object.fromEntries(Object.entries(this.facts).map(([id, d]) => [id, `${d.label} (${d.options ? d.options.map(o => o.id).join("|") : kinds[d.type]})`])) };
  }
  // For the assistant: only names from the regulator's list, sums and dates. No free text from the paper, no names, no numbers.
  coverBrief(c) { const v = c.values, p = this.people.find(x => x.id === c.who); return { kind: c.kind, ...(p && { belongs_to: `the visitor's ${p.relation}` }), ...(c.slug && { insurer: v.insurer }), ...(c.known && { plan: v.plan, product_number: v.uin }), ...(v.sum && { sum_insured: rupees(v.sum) }), ...(v.start && { starts: show(v.start) }), ...(v.end && { ends: show(v.end), ended: v.end < this.today }), ...(v.copay && { co_payment: `${v.copay}%` }) }; }
  explain(rule) {
    const r = this.case.run?.results.find(x => x.rule === rule && x.relevant); if (!r) return no("That result is not in this case. Use an id from the results.");
    this.shown = rule; this.onChange();
    const c = this.chance(rule);
    return { ok: true, words: inWords(r, this.facts), papers: r.papers || [], steps: r.steps || [], tip: r.tip || null, letter: this.canWrite(rule), ...(c && { status: this.status(rule).say, chances: { today: c.label, note: "An estimate from the rule, the dates and the papers. Not a promise and not a percentage.", would_help: c.next.slice(0, 5).map(p => p.paper ? `Get this paper: ${p.say}` : p.say) } }) };
  }
}
// Each piece is a line of its own, so that the page can translate it.
export const pricePieces = p => [p.from === p.to ? `${rupees(p.from)} a year` : `${rupees(p.from)} to ${rupees(p.to)} a year, by city`, p.people > 1 ? `for ${rupees(p.cover)} of cover each` : `for ${rupees(p.cover)} of cover`, p.plan ? `${p.plan} version` : null, p.where ? `${p.where} only` : null].filter(Boolean);
export const PARTS = Object.freeze({ full: "Third-party and own damage", third: "Third-party only", own: "Own damage only" });
const sizes = (r, i, unit, all) => i === 0 ? `up to ${r[0]} ${unit}` : r[0] === Infinity ? `above ${all[i - 1][0]} ${unit}` : `${all[i - 1][0]} to ${r[0]} ${unit}`;
export const setRows = kind => { const t = SET_PRICE[kind], rows = unit => t[unit === "kW" ? "kw" : "cc"].map((r, i, all) => ({ size: sizes(r, i, unit, all), year: rupees(r[1]), whole: rupees(r[2]) })); return { petrol: rows("cc"), electric: rows("kW"), years: t.years }; };
export const setWords = (kind, set) => set ? `${rupees(set.year)} a year at every insurer, or ${rupees(set.whole)} for ${set.years} years on a new one` : `${setRows(kind).petrol.map(r => `${r.size}: ${r.year} a year`).join("; ")}. The same at every insurer`;
export const priceWords = p => p ? pricePieces(p).join(", ") : null;
export const GOVERNMENT_LISTS = Object.freeze([
  { name: "Ayushman Bharat (PM-JAY) hospital finder", url: "https://hospitals.pmjay.gov.in/", who: "For anyone with an Ayushman card, and everyone aged 70 or older. Helpline 14555." },
  { name: "ESIC hospital and clinic directory", url: "https://esic.gov.in/directory", who: "For workers who have ESI cut from their pay, and their families." },
]);
export const ASK_HOSPITAL = Object.freeze([
  "Are you in this insurer's network today, for my exact policy?",
  "Do you do this treatment here, and is this doctor covered by the cashless arrangement?",
  "Will my policy pay for this room, or will a costlier room cut the whole claim?",
  "Who sends the cashless request, and at what time was it sent?",
  "How much deposit do you want, and when do I get it back?",
]);
export { FAULTS };
