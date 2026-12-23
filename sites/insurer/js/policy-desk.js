// Everything this page can do. The buttons, the form and the assistant all call these
// same functions, so there is one set of rules. No page access here.
import { POLICY, CLAUSES, SITUATIONS } from "./policy-data.js";
import { splitPolicy, hidePrivate } from "./reader.js";
import { readDate, readMoney, readYesNo, readChoice, dayWordIn, rupees, clean, tidy } from "../engine/parse.js";
import { show, todayInIndia, daysBetween } from "../engine/dates.js";

const text = max => raw => { const t = tidy(raw); return !t ? { status: "bad", say: "Nothing was entered." } : t.length > max ? { status: "bad", say: `Please keep this under ${max} characters.` } : { status: "ok", value: t }; };
const phone = raw => { const d = clean(raw).replace(/[ -]/g, "").replace(/^(\+91|0)/, ""); return /^[6-9]\d{9}$/.test(d) ? { status: "ok", value: d } : { status: "bad", say: "Please give a 10-digit Indian mobile number." }; };
const email = raw => { const t = clean(raw); return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? { status: "ok", value: t } : { status: "bad", say: "That email address looks incomplete." }; };
const SITUATION_WORDS = { crash: ["crash", "accident", "collision"], hit_someone: ["hurt someone", "injured someone"], hit_property: ["property", "wall"], theft: ["stolen", "theft", "chori"], flood: ["flood", "rain", "water"], fire: ["fire"], glass: ["glass", "windscreen"], breakdown: ["breakdown", "broke down"] };
const situationOptions = SITUATIONS.map(s => ({ ...s, words: SITUATION_WORDS[s.id] }));

// personal: the assistant can neither write nor read the value.
export const FIELDS = Object.freeze([
  { id: "what", label: "What happened", kind: "choice", need: true, options: SITUATIONS, read: raw => readChoice(raw, situationOptions) },
  { id: "date", label: "Date it happened", kind: "text", hint: "For example 5 December 2026", need: true, read: (raw, today) => readDate(raw, { today, oldestYears: 2 }) },
  { id: "place", label: "Where it happened", kind: "text", need: true, read: text(120) },
  { id: "story", label: "How it happened", kind: "long", need: true, read: text(800) },
  { id: "cost", label: "Garage estimate", kind: "text", hint: "For example 85,000", need: false, read: raw => readMoney(raw) },
  { id: "licence", label: "Driver had a valid licence", kind: "yesno", need: true, read: readYesNo },
  { id: "alcohol", label: "Driver had been drinking", kind: "yesno", need: true, read: readYesNo },
  { id: "hurt", label: "Anyone was hurt", kind: "yesno", need: true, read: readYesNo },
  { id: "police", label: "Police report number", kind: "text", hint: "Needed for theft, injury or damage to others", need: false, read: text(40) },
  { id: "driver", label: "Driver's name", kind: "text", need: true, personal: true, read: text(80) },
  { id: "phone", label: "Your mobile number", kind: "text", need: true, personal: true, read: phone },
  { id: "email", label: "Your email", kind: "text", need: false, personal: true, read: email },
]);
const FIELD = Object.fromEntries(FIELDS.map(f => [f.id, f]));
const shown = (f, v) => f.id === "date" ? show(v) : f.id === "cost" ? rupees(v) : f.kind === "yesno" ? (v ? "Yes" : "No") : f.id === "what" ? SITUATIONS.find(s => s.id === v).label : v;
const no = (reason, field) => ({ ok: false, reason, ...(field ? { field } : {}) });

const SAME_MEANING = [
  ["deadline", "time limit", "how fast", "how soon", "how long", "when must", "report", "notify", "inform", "intimation", "tell us", "within", "hours", "days", "late"],
  ["drunk", "drink", "alcohol", "intoxicat", "influence", "liquor", "sober"],
  ["licence", "license", "licensed", "driver"],
  ["flood", "water", "rain", "inundation", "hydrostatic", "engine"],
  ["theft", "stolen", "steal", "burglary"],
  ["deductible", "excess", "my share", "pay myself"],
  ["old parts", "depreciation", "wear"],
  ["complain", "grievance", "ombudsman", "dispute", "disagree"],
];
// Common words in Indian languages. They only prompt a second look and never fill a box.
const IN_STORY = {
  alcohol: /\b(alcohol|drink|drinking|drunk|drank|sober|daa?ru|sha?raa?b|kudi\w*|madyam|thaag\w*)\b|शराब|दारू|मद्य|रक्सी|মদ|દારૂ|ਸ਼ਰਾਬ|மது|குடி|మద్య|తాగ|ಮದ್ಯ|ಕುಡಿ|മദ്യ|ମଦ|شراب|شراٻ/i,
  licence: /\blicen[cs]e\b|लाइसेंस|लाइसेन्स|लायसन्स|परवाना|লাইসেন্স|লাইচেন্স|લાઇસન્સ|ਲਾਇਸੰਸ|ਲਾਇਸੈਂਸ|உரிமம்|லைசென்ஸ்|లైసెన్స్|ಲೈಸೆನ್ಸ್|ಪರವಾನಗಿ|ലൈസൻസ്|ଲାଇସେନ୍ସ|لائسنس|لائيسنس/i,
  hurt: /\b(hurt|injur(y|ed|ies)|chot|ghayal)\b|चोट|घायल|दुखापत|जखमी|আঘাত|আহত|ઈજા|ਸੱਟ|காயம்|காயப்|గాయ|ಗಾಯ|പരിക്ക|പരുക്ക|ଆଘାତ|ଆହତ|زخمی|چوٹ|زخمي/i,
};

export class PolicyDesk {
  constructor({ today = () => todayInIndia(), saved = { get: () => null, set: () => {} }, onChange = () => {} } = {}) {
    this.today = today; this.saved = saved; this.onChange = onChange;
    this.form = {}; this.version = 0; this.undoStack = []; this.claims = []; this.trail = [];
    this.own = null; this.marked = [];
  }
  get clauses() { return this.own ? this.own.clauses : CLAUSES; }
  #log(kind, say, clauses = []) { this.trail.push({ kind, say, clauses }); if (this.trail.length > 40) this.trail.shift(); this.marked = clauses.length ? clauses : this.marked; this.onChange(); }

  // ------------------------------------------------ reading
  state() {
    const own = !!this.own;
    return {
      today: this.today(), today_words: show(this.today()), version: this.version,
      policy_source: own ? "text the visitor pasted" : "the sample policy on this page",
      policy: own ? null : { insurer: POLICY.insurer, car: POLICY.car, starts: show(POLICY.start), ends: show(POLICY.end), limit: rupees(POLICY.carValue), your_share: rupees(this.share), bought: [...POLICY.bought], not_bought: [...POLICY.notBought] },
      clauses: this.clauses.slice(0, 60).map(c => ({ id: c.id, title: c.title })), clause_count: this.clauses.length,
      form: FIELDS.map(f => ({ id: f.id, label: f.label, needed: this.#needed(f), filled: f.id in this.form, ...(f.personal ? { private: true } : f.id in this.form ? { value: hidePrivate(shown(f, this.form[f.id].value)) } : {}) })),
      ready_to_send: this.review().ready_to_send, claims: this.claims.map(c => ({ number: c.number, date: c.date })),
    };
  }
  get share() { return POLICY.deductible.compulsory + POLICY.deductible.chosen; }

  summary({ quiet = false } = {}) {
    let points;
    if (!this.own) {
      const pick = ["1.1", "1.3", "2.1", "3.1", "3.2", "4.4", "4.2", "4.3", "5.1", "5.2", "6.2"];
      points = pick.map(id => CLAUSES.find(c => c.id === id)).map(c => ({ about: c.group, say: c.plain, clause: c.id }));
    } else {
      const topics = [["What is covered", "we will pay cover indemnify loss damage"], ["What is not covered", "not covered exclusion exclude not pay not liable"], ["What you pay", "deductible excess depreciation"], ["Making a claim", "claim notify inform intimation documents hours days"], ["If you disagree", "grievance ombudsman complaint"]];
      points = topics.flatMap(([about, words]) => this.#search(words).slice(0, 2).map(c => ({ about, say: c.text.slice(0, 400), clause: c.id })));
    }
    if (!quiet) this.#log("read", "Read the policy summary", points.map(p => p.clause));
    return { ok: true, policy_source: this.state().policy_source, points, note: this.own ? "These are the policy's own words. A clause may be missing if the paste was incomplete." : undefined };
  }

  #search(topic) {
    const words = [...new Set(clean(topic).toLowerCase().split(/[^\p{L}\p{M}\d.]+/u).filter(w => w.length > 2 || /^\d/.test(w)))].filter(w => !/^(the|and|for|with|what|does|that|this|was|are|you|your|can|will|how|car|gaadi|policy|have|has|kya|hai)$/.test(w));
    const stem = w => w.replace(/(ing|ed|es|s)$/, "");
    return this.clauses.map(c => {
      const strong = `${c.title} ${c.words || ""}`.toLowerCase(), weak = c.text.toLowerCase();
      return { c, score: words.reduce((n, w) => n + (c.id === w ? 20 : 0) + (strong.split(/\s+/).some(x => stem(x) === stem(w)) ? 3 : 0) + (weak.includes(stem(w)) ? 1 : 0), 0) };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).map(x => x.c);
  }
  find({ topic }) {
    // A pasted policy has its own wording, so everyday words are widened before the search.
    const wider = this.own ? SAME_MEANING.filter(g => g.some(w => clean(topic).toLowerCase().includes(w))).flat().join(" ") : "";
    const found = this.#search(`${topic} ${wider}`).slice(0, this.own ? 6 : 4);
    const small = this.own && this.clauses.reduce((n, c) => n + c.text.length, 0) < 5000;
    const give = small ? this.clauses : found;
    this.#log("read", found.length ? `Looked up "${clean(topic).slice(0, 60)}"` : `Found nothing for "${clean(topic).slice(0, 60)}"`, found.map(c => c.id));
    if (give.length) return { ok: true, clauses: give.map(c => ({ id: c.id, title: c.title, text: c.text })), ...(small ? { note: "This is the whole pasted policy. Read every clause before saying something is missing." } : {}) };
    return no("The search found no matching clause. That does not prove the policy has none: say you could not find it, and suggest looking at the full text or asking the insurer.");
  }

  // Answers from the sample policy's own terms. Unknown details are asked for, never assumed.
  checkCover({ situation, alcohol, licence, paid_use, engine_water, cost } = {}) {
    if (this.own) return no("I can quote your pasted policy, but I can't decide cover from it. Look up the clauses instead.");
    if (!SITUATIONS.some(s => s.id === situation)) return no("Please say what happened.", "situation");
    const why = [], ask = [];
    let answer = "covered";
    const rule = (id, effect) => { const c = CLAUSES.find(x => x.id === id); why.push({ clause: id, say: c.plain }); if (effect) answer = effect; };
    const others = situation === "hit_someone" || situation === "hit_property";
    if (situation === "breakdown") rule("4.1", "not_covered");
    else if (others) { rule(situation === "hit_someone" ? "2.1" : "2.2"); rule("5.3"); }
    else {
      if (situation === "flood") { if (engine_water === "yes") rule("4.4", "not_covered"); else if (engine_water !== "no") ask.push("engine_water"); }
      if (situation !== "theft") for (const [value, bad, clause, name] of [[alcohol, "yes", "4.2", "alcohol"], [licence, "no", "4.3", "licence"]]) { if (value === bad) rule(clause, "not_covered"); else if (!["yes", "no"].includes(value)) ask.push(name); }
      if (paid_use === "yes") rule("4.5", "not_covered"); else if (paid_use !== "no") ask.push("paid_use");
      if (answer === "covered") { rule(situation === "theft" ? "1.2" : situation === "glass" ? "1.4" : "1.1"); rule("3.1"); if (!["theft", "glass"].includes(situation)) rule("3.2"); if (situation === "theft") rule("5.3"); if (situation === "flood") rule("4.4"); }
    }
    if (answer === "covered" && ask.length) answer = "depends";
    const result = { ok: true, answer, why, still_to_ask: answer === "depends" ? ask : [] };
    if (cost !== undefined && cost !== "" && answer !== "not_covered" && !others) {
      const m = readMoney(cost);
      if (m.status !== "ok") result.cost_question = m.say || "How much is the estimate?";
      else if (m.value <= this.share) result.money = `The estimate is not more than your share of ${rupees(this.share)}, so nothing would be paid.`;
      else result.money = `At most ${rupees(Math.min(m.value, POLICY.carValue) - this.share)}, after your share of ${rupees(this.share)}.${["theft", "glass"].includes(situation) ? "" : " It will be lower if parts are replaced (clause 3.2)."}`;
      if (result.money) result.before_you_claim = CLAUSES.find(c => c.id === "6.1").plain + " (clause 6.1)";
    }
    this.#log("read", `Checked cover: ${SITUATIONS.find(s => s.id === situation).label.toLowerCase()}`, why.map(w => w.clause));
    return result;
  }

  usePolicyText(raw) {
    const t = String(raw || "");
    if (clean(t).length < 80) return no("Please paste more of the policy. This is too short to read.");
    if (t.length > 400000) return no("That is too long for this page. Please paste one section at a time.");
    const { clauses, removed, cut } = splitPolicy(t);
    this.own = { clauses, removed }; this.marked = [];
    this.#log("read", `Read your policy: ${clauses.length} parts${removed ? `, and removed ${removed} that tried to give orders` : ""}`);
    return { ok: true, parts: clauses.length, removed, cut };
  }
  useSample() { this.own = null; this.marked = []; this.#log("read", "Went back to the sample policy"); return { ok: true }; }

  // ------------------------------------------------ the claim form
  #needed(f) {
    if (f.id !== "police") return f.need;
    return this.form.hurt?.value === true || ["theft", "hit_someone", "hit_property"].includes(this.form.what?.value);
  }
  #save(changes, by) {
    this.undoStack.push({ ...this.form }); if (this.undoStack.length > 20) this.undoStack.shift();
    for (const [id, value] of Object.entries(changes)) this.form[id] = { value, by };
    this.version++;
  }
  // One typed answer from the visitor. An empty answer clears the box.
  type(id, raw) {
    const f = FIELD[id];
    if (!f) return no("There is no such box.");
    if (clean(raw) === "") { if (id in this.form) { this.undoStack.push({ ...this.form }); delete this.form[id]; this.version++; this.onChange(); } return { ok: true }; }
    const r = f.read(raw, this.today());
    if (r.status !== "ok") return { ...no(r.say || "Please enter this if you can.", id), options: r.options || (r.status === "confirm" ? [{ value: r.value, label: shown(f, r.value) }] : undefined) };
    if (this.form[id]?.value === r.value) return { ok: true };
    this.#save({ [id]: r.value }, "you"); this.onChange();
    return { ok: true };
  }
  choose(id, value) { this.#save({ [id]: value }, "you"); this.onChange(); return { ok: true }; }

  // Many answers at once from the assistant. Clear ones are filled; unclear ones come back as questions.
  fill(answers) {
    const changes = {}, filled = [], questions = [];
    for (const [id, raw] of Object.entries(answers)) {
      const f = FIELD[id];
      if (raw === "not_said") continue;
      if (!f) { questions.push({ field: id, say: "There is no such box." }); continue; }
      if (f.personal) { questions.push({ field: id, say: "This is private. Use the visitor's saved details, or ask them to type it on the page." }); continue; }
      const mine = this.form[id];
      const r = f.read(raw, this.today());
      // A likely reading, such as "yesterday", is filled and pointed out. An unclear one is asked.
      if (r.status === "ok" || r.status === "confirm") {
        if (mine?.by === "you" && mine.value !== r.value) { questions.push({ field: id, say: `The visitor typed "${shown(f, mine.value)}" here. Ask them to change it on the page if it is wrong.` }); continue; }
        changes[id] = r.value; filled.push({ field: id, label: f.label, value: shown(f, r.value), ...(r.status === "confirm" ? { please_check: true } : {}) });
      } else questions.push({ field: id, label: f.label, say: r.say || "The visitor does not know. Leave it empty.", options: r.options?.map(o => o.label) });
    }
    if (filled.length) { this.#save(changes, "assistant"); this.#log("fill", `Filled ${filled.map(f => f.label.toLowerCase()).join(", ")}`); }
    if (!filled.length && !questions.length) return no("No answers were given.");
    const review = this.review(), story = this.form.story?.value || "";
    // The story often holds an answer whose own box was forgotten.
    const forgotten = Object.keys(IN_STORY).filter(id => !(id in this.form) && !questions.some(q => q.field === id) && IN_STORY[id].test(story));
    const dayWord = "date" in this.form || questions.some(q => q.field === "date") ? null : dayWordIn(`${this.form.place?.value || ""} . ${story}`);
    const check_first = dayWord ? `The visitor's text has "${dayWord.word}", which means ${dayWord.means}. If that is when it happened, call this again with date "${dayWord.word}" before replying${forgotten.length ? `, and with yes or no for: ${forgotten.join(", ")}` : ""}. If the word is in the place box, send the place again without it.`
      : forgotten.length
      ? `The story mentions these, but their boxes are empty: ${forgotten.join(", ")}. Before replying, call this again with yes or no for each, exactly as the visitor said.`
      : review.missing.length ? "Read the visitor's messages again. If they already answered a missing box in any language, fill it now. Ask only for what they have not said." : undefined;
    return { ok: filled.length > 0 || questions.length > 0, ...(check_first ? { check_first } : {}), filled, questions, ...review };
  }
  get details() { return this.saved.get() || {}; }
  saveDetails(d) {
    const out = {};
    for (const [from, to] of [["name", "driver"], ["phone", "phone"], ["email", "email"]]) {
      if (!clean(d[from])) continue;
      const r = FIELD[to].read(d[from]);
      if (r.status !== "ok") return no(r.say, from);
      out[from] = r.value;
    }
    this.saved.set(Object.keys(out).length ? out : null); this.onChange();
    return { ok: true, saved: Object.keys(out) };
  }
  // Copies saved details into the form. The values never go to the assistant.
  fillMyDetails({ visitor_was_driving }) {
    const d = this.details;
    if (!Object.keys(d).length) return no("No details are saved on this device. The visitor can add them under 'My details'.");
    const changes = {};
    if (d.phone) changes.phone = d.phone;
    if (d.email) changes.email = d.email;
    if (d.name && visitor_was_driving === "yes") changes.driver = d.name;
    for (const id of Object.keys(changes)) if (this.form[id]?.by === "you") delete changes[id];
    if (!Object.keys(changes).length) return no("Those boxes are already filled.");
    this.#save(changes, "assistant");
    this.#log("fill", `Copied your saved ${Object.keys(changes).map(id => FIELD[id].label.toLowerCase().replace(/^your /, "")).join(", ")}`);
    return { ok: true, filled: Object.keys(changes), note: visitor_was_driving === "yes" ? undefined : "The driver's name was left empty, because the visitor was not driving or did not say.", ...this.review() };
  }
  undo() {
    if (!this.undoStack.length) return no("There is nothing to undo.");
    this.form = this.undoStack.pop(); this.version++;
    this.#log("fill", "Undid the last change to the form");
    return { ok: true, version: this.version };
  }

  review() {
    const missing = FIELDS.filter(f => this.#needed(f) && !(f.id in this.form)).map(f => ({ field: f.id, label: f.label, ...(f.personal ? { private: true } : {}) }));
    const v = id => this.form[id]?.value, warnings = [];
    if (v("date") && (v("date") < POLICY.start || v("date") > POLICY.end)) warnings.push({ say: `The policy runs from ${show(POLICY.start)} to ${show(POLICY.end)}. This date is outside it.`, blocks: true, field: "date" });
    else if (v("date") && daysBetween(v("date"), this.today()) > 2) warnings.push({ say: "This is more than 48 hours after it happened. You can still claim. If you like, add the reason under 'How it happened'.", clause: "5.1" });
    if (v("alcohol") === true) warnings.push({ say: "Damage to your own car is not paid when the driver had been drinking. Answer truthfully all the same.", clause: "4.2" });
    if (v("licence") === false) warnings.push({ say: "Damage to your own car is not paid without a valid licence. Answer truthfully all the same.", clause: "4.3" });
    if (v("what") === "breakdown") warnings.push({ say: "Breakdowns are not covered.", clause: "4.1" });
    if (v("what") === "hit_someone" && v("hurt") === false) warnings.push({ say: "The form says your car hurt someone, and also that nobody was hurt.", blocks: true, field: "hurt" });
    if (v("cost") !== undefined && v("cost") <= this.share) warnings.push({ say: `The estimate is not more than your share of ${rupees(this.share)}.`, clause: "3.1" });
    const ready = !missing.length && !warnings.some(w => w.blocks);
    return { version: this.version, ready_to_send: ready, missing, warnings };
  }
  checkSubmit({ expected_version }) {
    if (this.own) return no("This form belongs to the sample policy. Go back to the sample policy to try it.");
    if (expected_version !== this.version) return no("The form changed after it was last read. Read it again and check it with the visitor.");
    const { missing, warnings } = this.review();
    if (missing.length) return no(`Still needed: ${missing.map(m => m.label.toLowerCase()).join(", ")}.`, missing[0].field);
    const block = warnings.find(w => w.blocks);
    if (block) return no(block.say, block.field);
    const v = id => this.form[id].value;
    if (this.claims.some(c => c.what === v("what") && c.on === v("date"))) return no("A claim for this event was already sent.");
    return { ok: true, details: Object.fromEntries(FIELDS.filter(f => f.id in this.form).map(f => [f.label, shown(f, v(f.id))])), warnings: warnings.map(w => w.say) };
  }
  submit(args) {
    const check = this.checkSubmit(args);
    if (!check.ok) return check;
    const claim = { number: `SAMPLE-${String(this.claims.length + 1).padStart(4, "0")}`, what: this.form.what.value, on: this.form.date.value, date: this.today() };
    this.claims.push(claim); this.version++;
    this.form = {}; this.undoStack = [];
    this.#log("send", `Sent sample claim ${claim.number}`);
    return { ok: true, number: claim.number, note: "This is a sample insurer. The claim stayed in this page and went to nobody." };
  }
}
export { shown };
