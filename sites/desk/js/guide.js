// A conversation without a model. It takes a story in free words, reads back what it understood, asks
// one thing at a time, remembers every answer and says what may be owed. The same rules and the same case
// as the page: it only presses, in words, what a finger could press. It is code, and says so when asked.
import { tidy } from "../engine/clean.js";
import { command, match } from "./voice.js";
import { guideAbout } from "./guides.js";
import { numbersIn, pieceFor, plainYesNo, readStory, thingsIn } from "./story.js";

const EVENT = [["crash", "A road crash"], ["hospital", "A hospital stay"], ["death", "A death"], ["bank_trouble", "Money stuck with a bank"]];
const THANKS = ["Got it.", "Noted.", "Thank you."];
const ASKS = {
  restart: /^(start (over|again)|restart|begin again|new case|clear everything|forget everything|फिर से शुरू करो)$/,
  again: /^(repeat|repeat that|say (that|it) again|again|come again|pardon|pardon me|sorry|what|what did you say|dobara|phir se|फिर से|दोबारा)$/,
  back: /^(go back|back|undo|change that|that'?s a mistake|i made a mistake|previous|last answer was wrong|wrong|that'?s wrong|that is wrong|not right)$/,
  much: /\bhow much\b|\bwhat (will|can|do|could|may|am) i (get|claim|be owed|owed|receive)\b|\bwhat am i owed\b|\bmy results?\b|\bkitn[aei]\b|कितन/, when: /\b(last dates?|dead ?lines?|by when|my dates|what are the dates|kab tak)\b|\bwhen (do|should|must|can|will) (i|we|they)\b|कब तक/,
  papers: /\b(what|which) (papers?|documents?)\b|\b(papers?|documents?) do (i|we)\b|कागज़?ात/, told: /\bwhat (have i|did i|i) (say|said|told|tell)\b|\bwhat do you (know|remember)\b|\bdo you remember\b|\bmy answers\b|^(recap|summary|summari[sz]e)$/,
  next: /\bwhat (should|do|can|must) (i|we) do\b|^(what now|what next|next steps?)$/, why: /^why\b|\bwhy do you (ask|need|want)\b/, who: /\bare you (an? )?(ai|robot|bot|human|person|real|machine|computer)\b|\bwho are you\b|\bam i talking to\b/,
  thanks: /^(thanks|thank you|thank you so much|ok thanks|okay thank you|shukriya|dhanyavaad|dhanyavad|धन्यवाद|शुक्रिया)$/, hello: /^(hi|hello|hey|namaste|namaskar|नमस्ते|good (morning|afternoon|evening))( there)?$/, danger: /\b(bleeding|unconscious|not breathing|can'?t breathe|ambulance|trapped)\b|\b(this|it) is an emergency\b|खून बह/,
};
const plain = t => t.toLowerCase().replace(/[’ʼ]/g, "'").replace(/[.!?।۔]+$/, "").trim();

export class Guide {
  // tr turns page words into the page's language. go opens a page view. number is the emergency number.
  // tune picks the language to answer in, from the words that were said. heard is told of every line, for the chat.
  constructor(desk, { tr = t => t, go = () => {}, number = () => "112", tune = async () => {} } = {}) { Object.assign(this, { desk, tr, go, number, tune, heard: () => {} }); this.forget(); }
  get finished() { return this.desk.started && !this.q && !this.checking; }
  // Only the thread of the talk. The answers stay in the case.
  forget() { this.menu = []; this.q = null; this.checking = false; this.editing = null; this.last = null; this.misses = 0; this.turn = 0; this.felt = false; this.have = new Set(); this.now = null; this.at = this.desk.version; this.seen = new Set(this.desk.groups().open.map(r => r.rule)); }

  #reply(lines, { list = [], ask = "", options = [], yesno = null, brief = "", count = false } = {}) {
    this.menu = yesno ? [{ label: "Yes", run: yesno[0] }, { label: "No", run: yesno[1] }] : options; this.yesno = !!yesno; this.at = this.desk.version; this.said = this.lang; this.place = this.#place();
    const say = { lines: lines.filter(Boolean).map(l => this.tr(l)), list: list.map(r => r.map(c => this.tr(String(c)))), ask: this.tr(ask), options: this.menu.map(o => ({ label: this.tr(o.label), run: o.run })) };
    say.speech = [...say.lines, ...say.list.map(r => `${r.join(": ")}.`), say.ask, ...(brief ? [this.tr(brief)] : yesno ? [] : say.options.map((o, i) => `${count ? `${i + 1}. ` : ""}${o.label.replace(/[.?]$/, "")}.`))].filter(Boolean).join(" ");
    return this.now = say;
  }
  // Which question the page is on. If a finger moved it, the talk moves along.
  #place() { const s = this.desk.started ? this.desk.step() : null; return this.desk.started ? `${s?.kind} ${s?.fact || ""}` : "start"; }
  #start(lines = []) { this.q = null; this.checking = false; return this.#reply([...lines, "Tell me what happened, in your own words. For example: my father died in a road crash yesterday."], { ask: "You can also pick one of these.", options: EVENT.map(([id, label]) => ({ label, run: () => this.#begin(id) })) }); }
  open(fact) {
    if (fact) this.editing = fact; if (!this.desk.started) this.have.clear();
    if (this.now && !fact && this.desk.started && this.at === this.desk.version && this.said === this.lang) return this.#again();
    if (this.#noted().length) return this.#check();
    return this.desk.started ? this.#ask(["I remember what you told me, so we can carry on."]) : this.#start();
  }
  // The same question once more, without the lines that came before it.
  #again() { return this.now = { ...this.now, lines: [], speech: this.now.speech.slice(this.now.lines.join(" ").length).trim() }; }
  // A choice that was tapped goes the same way as one that was said.
  async pick(i) { const o = this.now?.options[i]; if (!o) return this.now; this.heard("user", o.label); const r = await o.run(); this.heard("guide", r); return r; }
  async send(raw) { const t = tidy(raw).slice(0, 600); if (!t) return this.now; await this.tune(t); this.heard("user", t); const r = await this.#take(t); this.heard("guide", r); return r; }

  async #take(t) {
    if (!this.now) this.open();
    const aside = this.#aside(t); if (aside) return aside;
    // The person answered by touch meanwhile. A "yes" now could land on the wrong question, so the new one is asked first.
    if (this.at !== this.desk.version && !this.editing) { if (this.checking) { if (!this.#noted().length) return this.#carryOn(["You answered that one on the page."]); } else if (this.place !== this.#place()) return await this.#story(t) || this.#carryOn(["You answered that one on the page."]); }
    if (this.q?.kind === "things" && !this.checking) return this.#things(t);
    const chosen = this.#choice(t); if (chosen) return chosen.run();
    if (this.checking) return this.#correct(t);
    if (this.q?.kind === "ask") return this.#answer(t);
    return await this.#story(t) || this.#miss(t);
  }
  #choice(t) {
    if (this.yesno) { const y = plainYesNo(t); return y === null ? null : this.menu[y ? 0 : 1]; }
    if (!this.menu.length) return null;
    const [n, ...more] = numbersIn(t, this.menu.length); if (n && !more.length) return this.menu[n - 1];
    const bare = s => plain(s).replace(/^(an?|the) /, ""), labels = this.now.options.map(o => o.label), { at, sure } = match(t, labels); if (at < 0) return null;
    // A whole sentence can hold more than the choice, so it is read as a story first.
    if (sure || bare(t) === bare(labels[at])) return this.menu[at]; if (!this.desk.started && this.#read(t).length) return null;
    const { ask } = this.now, options = this.menu, back = () => this.#reply([], { ask, options });
    return { run: () => this.#reply([], { ask: `${labels[at].replace(/[.?]$/, "")}?`, yesno: [options[at].run, back] }) };
  }

  // Questions of their own, at any moment. The answer is followed by where we were.
  #aside(t) {
    const p = plain(t), is = k => ASKS[k].test(p), d = this.desk; if (command(t)) return null;
    if (is("again")) return this.now; if (is("danger")) return this.#carry([`If anyone is in danger now, call ${this.number()} first.`]);
    if (is("back") && this.checking) return this.#wrong();
    if (is("restart")) return this.#restart();
    const no = this.yesno && plainYesNo(t) === false;
    if (is("back") && !no && this.q?.kind === "things" && this.have.size) { this.have.delete([...this.have].at(-1)); return this.#pickThings(["I took that out."]); }
    if (is("back") && !no && !this.last && d.started) return this.#reply([], { ask: "Which one should we change?", options: d.told().filter(x => x.say !== "No").map(x => ({ label: x.label, run: () => { this.editing = x.fact; return this.#ask(["Let us correct that."]); } })) });
    if (is("back") && this.last && !no) { this.editing = this.last; return this.#ask(["Let us correct that."]); }
    const edit = p.match(/^(?:change|correct|fix) (?:the |my )?(.+)$/); if (edit) { const told = d.told(), { at } = match(edit[1], told.map(x => this.tr(x.label))); if (at >= 0) { this.editing = told[at].fact; return this.#ask(["Let us correct that."]); } }
    if (is("told")) { const told = d.told().filter(x => !x.unknown && x.say !== "No"); return told.length ? this.#carry(["This is what you have told me."], this.#rows(told)) : this.#carry(["Nothing yet."]); }
    const how = /\bhow (do|can|should|to)\b|^which (photos?|pictures?)\b|\bstrengthen\b/.test(p) && !is("much") && guideAbout(t, d.country); if (how) return this.#carry([how.title], how.steps.slice(0, 4).map(s => [s.say]));
    if (is("much")) return this.#carry(...this.#money()); if (is("when")) return this.#carry(...this.#dates()); if (is("papers")) return this.#carry(...this.#papers());
    if (is("why") && this.q) return this.#carry([this.q.find || "Each answer opens a claim or rules one out."]);
    if (is("who")) return this.#carry(["I am Säkring Babu, a guide made of plain code. I am not an AI and not a person. The answers come from official rules."]);
    if (is("next")) { const r = d.groups().open[0]; return this.#carry(r ? ["Start with this one."] : ["First answer a few questions, then I can tell you."], r ? [[r.title, r.steps?.[0] || r.payer]] : []); }
    if (is("thanks")) return this.#carry(["You are welcome."]); if (is("hello")) return this.#carry(["Hello. I am here to help."]);
    return null;
  }
  #restart() { return this.#reply([], { ask: "Forget every answer and start again?", yesno: [async () => { await this.desk.clear(); this.forget(); this.go("home"); return this.#start(["Done. Nothing is left."]); }, () => this.#carry(["All right."])] }); }
  #carry(lines, list = []) {
    if (this.checking) return this.#check(lines, list); if (!this.desk.started) return this.#start(lines);
    return this.#ask(lines, list);
  }

  // ---- what happened
  async #begin(event) {
    if (this.desk.started) await this.desk.also(event); else await this.desk.begin([event]);
    this.go("ask"); return this.#ask([this.#feel(event === "death"), "I will ask one thing at a time. You can say skip, or I don't know."]);
  }
  #feel(death) { if (this.felt) return ""; this.felt = true; return death ? "I am very sorry for your loss." : "I am sorry this happened."; }
  #noted() { return this.desk.waiting().filter(w => w.by !== "user"); }
  #read(t) {
    const w = Object.fromEntries(this.#noted().map(x => [x.fact, x.say === "Yes"])), v = this.desk.case.values;
    return readStory(t, { has: f => !!this.desk.facts[f], known: { crash: w.crash || v.crash, death: w.death || v.death, bank: w.bank_trouble || v.bank_trouble } });
  }
  async #story(t) {
    const found = this.#read(t); if (!found.length) return null;
    for (const w of this.desk.waiting()) if (w.by === "user") this.desk.drop(w.fact);
    await this.desk.note(found, "guide"); if (!this.#noted().length) return null;
    return this.#check([found.some(f => ["death", "crash", "hospital", "work_accident", "bank_trouble"].includes(f.detail)) ? this.#feel(found.some(f => f.detail === "death")) : ""]);
  }
  #check(lines = [], extra = []) {
    const w = this.#noted(); if (!w.length) return this.#carryOn(lines); this.checking = true;
    // 5/12 can be May or December. The person picks.
    const two = w.find(x => x.options); if (two) return this.#reply([...lines, "That date can be read two ways."], { ask: "Which one is it?", options: two.options.map(o => ({ label: o.label, run: async () => { await this.desk.pickWaiting(two.fact, o.value); return this.#check([this.#thanks()]); } })) });
    if (extra.length) lines = [...lines, ...extra.map(r => `${r.map(c => this.tr(String(c))).join(": ")}.`)];
    return this.#reply([...lines, "Let me check that I understood."], { list: this.#rows(w), ask: "Is that right?", yesno: [() => this.#confirmed(), () => this.#wrong()] });
  }
  // Read back the way a person would say it. "Died in a road crash" is four details.
  #rows(list) {
    const has = (f, say) => list.some(x => x.fact === f && x.say === say), gone = new Set(), rows = [];
    if (has("death", "Yes") && has("crash", "Yes") && has("injury", "The person died")) { rows.push(["Died in a road crash"]); ["death", "crash", "injury", ...(has("death_cause", "Accident") ? ["death_cause"] : [])].forEach(f => gone.add(f)); }
    const wife = has("left_widow", "Yes") && ["Left a wife"], spouse = wife || (has("spouse_alive", "Yes") && ["Left a husband or wife"]); if (spouse) ["left_widow", "spouse_alive"].filter(f => has(f, "Yes")).forEach(f => gone.add(f));
    return [...rows, ...list.filter(x => !gone.has(x.fact)).map(x => x.say === "Yes" ? [x.label] : [x.label, x.say]), ...(spouse ? [spouse] : [])];
  }
  #carryOn(lines) { this.checking = false; return this.desk.started ? this.#ask(lines) : this.#start(lines); }
  async #confirmed() {
    await this.desk.confirmWaiting();
    this.checking = false; if (!this.desk.started) return this.#start(["I still need to know what happened."]); this.go("ask"); return this.#ask([this.#thanks()]);
  }
  #wrong() {
    const w = this.#noted(); if (w.length === 1) { this.desk.drop(w[0].fact); return this.#carryOn(["I took that out. If you know the right one, just say it."]); }
    return this.#reply([], { ask: "Which one is wrong?", options: w.map(x => ({ label: x.label, run: () => { this.desk.drop(x.fact); return this.#check(["I took that out. If you know the right one, just say it."]); } })) }); }
  // "No, it was on 20 December."
  async #correct(t) {
    const rest = t.replace(/^(no|nope|wrong|not right|nahi|nahin|नहीं)[\s,.:;-]+/i, ""), found = this.#read(rest);
    if (!found.length) return rest !== t ? this.#wrong() : this.#miss(t);
    const had = new Set(this.#noted().map(w => w.fact)); await this.desk.note(found, "guide"); return this.#check([found.some(f => had.has(f.detail)) ? "I changed that." : "I added that."]);
  }

  // ---- one question at a time
  #thanks() { return THANKS[this.turn++ % THANKS.length]; }
  #sum(r) { const t = r.amount?.text || ""; return /\d/.test(t) && !/\d/.test(r.title) && t.length < 60 ? t.replace(/\.$/, "") : ""; }
  #news() {
    const fresh = this.desk.groups().open.filter(r => !this.seen.has(r.rule)); fresh.forEach(r => this.seen.add(r.rule)); if (!fresh.length) return [];
    const [r] = fresh; return ["This opens a possible claim:", ...[this.#sum(r) ? `${this.tr(r.title)}: ${this.tr(this.#sum(r))}.` : `${this.tr(r.title)}.`], fresh.length > 1 ? `And ${fresh.length - 1} more.` : ""];
  }
  #ask(lines = [], list = []) {
    this.checking = false; const q = this.editing ? this.desk.question(this.editing) : this.desk.step(); this.q = q; lines = [...lines, ...this.#news()];
    if (!q) return this.#end(lines, list);
    if (q.kind === "clash") return this.#reply([...lines, "Two answers do not fit together.", q.say], { list, ask: "Which one should we change?", options: q.facts.map(f => ({ label: this.desk.facts[f].label, run: () => { this.editing = f; return this.#ask(); } })) });
    if (q.kind === "things") return this.#pickThings(lines, list);
    if (q.type === "yesno") return this.#reply(lines, { list, ask: q.ask, yesno: [() => this.#give(q, "yes"), () => this.#give(q, "no")] });
    return this.#reply(lines, { list, ask: q.ask, options: (q.options || []).map(o => ({ label: o.label, run: () => this.#give(q, o.id) })) });
  }
  async #skip() { if (this.editing) this.editing = null; else if (this.q?.fact) this.desk.skip(this.q.fact); this.misses = 0; return this.#ask(["We can come back to that."]); }
  async #answer(t) {
    const q = this.q, c = command(t); if (c === "skip") return this.#skip();
    if (this.editing && (c === "unsure" || (q.type !== "yesno" && plainYesNo(t) === false))) { this.editing = null; return this.#ask(["All right, I left it as it was."]); }
    if (c === "unsure") { await this.desk.answer(q.fact, "don't know"); this.editing = null; this.misses = 0; return this.#ask(["That is fine. You can add it later."]); }
    return this.#give(q, t);
  }
  async #give(q, raw, pick) {
    let r = await this.desk.answer(q.fact, raw, pick);
    if (!r.ok && !r.options && pick === undefined) { const part = pieceFor(q.type, raw); if (part && part !== raw) { const again = await this.desk.answer(q.fact, part); if (again.ok || again.options) { r = again; raw = part; } } }
    if (r.ok) { this.last = q.fact; this.editing = null; this.misses = 0; const told = this.desk.told().find(x => x.fact === q.fact); return this.#ask([this.#thanks()], ["yesno", "choice"].includes(q.type) || !told ? [] : [[told.label, told.say]]); }
    const take = o => () => this.#give(q, raw, o.value), no = () => { this.desk.drop(q.fact); return this.#ask(["All right."]); };
    if (r.options?.length === 1) return this.#reply([], { ask: r.reason, yesno: [take(r.options[0]), no] });
    if (r.options && q.type !== "choice") return this.#reply([], { ask: r.reason, options: r.options.map(o => ({ label: o.label, run: take(o) })) });
    this.desk.drop(q.fact); return await this.#story(raw) || this.#miss(raw, r.options ? "" : r.reason);
  }

  // ---- a list of things they may have had
  #pickThings(lines = [], list = []) {
    const things = this.desk.things(), left = things.filter(x => !this.have.has(x.fact)), some = this.have.size > 0, done = rest => async () => { await this.desk.stock([...this.have], rest); this.have.clear(); return this.#ask([this.#thanks()]); };
    if (some) list = [...list, ["So far", things.filter(x => this.have.has(x.fact)).map(x => this.tr(x.label)).join(", ")]];
    return this.#reply(lines, { list, ask: some ? "Any others?" : "Which of these did they have?", brief: some ? "Say its name. Or say none, or not sure." : "", options: [...left.map(x => ({ label: x.label, run: () => { this.have.add(x.fact); return this.#pickThings(); } })), { label: "I'm not sure about the rest", run: done("unsure") }, { label: "They had none of the rest", run: done("no") }] });
  }
  async #things(t) {
    const all = this.desk.things(), left = all.filter(x => !this.have.has(x.fact)), c = command(t), p = plain(t), end = this.menu.slice(-2);
    if (c || /^(not sure|unsure)\b/.test(p)) return end[0].run();
    if (/^(all|all of (them|these)|everything|they had (all|everything).*)$/.test(p)) { left.forEach(x => this.have.add(x.fact)); return end[1].run(); }
    const nums = numbersIn(t, this.menu.length); if (nums.length === 1) return this.menu[nums[0] - 1].run();
    if (nums.length) { nums.filter(n => n <= left.length).forEach(n => this.have.add(left[n - 1].fact)); return this.#pickThings(); }
    const { yes, no } = thingsIn(t, all); const more = this.#read(t).filter(x => !all.some(a => a.fact === x.detail)); yes.forEach(f => this.have.add(f));
    if (more.length) { await this.desk.note(more, "guide"); if (this.#noted().length) return this.#check(); }
    if (yes.length) return this.#pickThings();
    if (/^(none|none of (them|these|those|the rest)|nothing|nothing else|no others?|no more|no one)$/.test(p) || (plainYesNo(t) === false && !no.length)) return end[1].run();
    const { at } = match(t, this.now.options.map(o => o.label)); if (at >= 0) return this.menu[at].run();
    return await this.#story(t) || this.#miss(t);
  }

  // Never the same words twice. After the third try it offers to move on.
  #miss(t, reason = "") {
    const n = ++this.misses, { ask, options: shown } = this.now, options = this.menu, same = this.yesno ? { ask, yesno: options.map(o => o.run) } : { ask, options };
    if (n >= 3 && this.q?.fact) { this.misses = 0; return this.#reply(["I am still not getting this one."], { ask: "Shall we leave it for later?", yesno: [() => this.#skip(), () => this.#ask()] }); }
    if (n === 1) return this.#reply([`${this.tr("I heard:")} “${t.slice(0, 120)}”.`, reason || (this.desk.started || this.checking ? "I could not match that to an answer." : "I could not tell if this was a crash, a hospital stay or a death.")], same);
    return this.#reply(["Let us try another way.", this.yesno ? "Please say yes or no. You can also say skip, or I don't know." : shown.length ? "Say the number of your answer. For the first one, say one." : this.q?.find || reason || "You can also say skip, or I don't know."], { ...same, count: true });
  }

  // ---- what they have so far
  #money() {
    const open = this.desk.groups().open, known = this.desk.known(); if (!open.length) return [["Nothing certain yet. A few more answers will settle it."]];
    return [["You may be able to claim these. The payer decides."], [...(known.count ? [["Fixed amounts, at least", this.desk.money(known.total)]] : []), ...open.slice(0, 4).map(r => [r.title, this.#sum(r) || r.payer])]];
  }
  #dates() { const rows = this.desk.dates().filter(d => d.who === "you" && !d.passed).slice(0, 3); return rows.length ? [["Your next dates."], rows.map(d => [d.show, d.say])] : [["No dates yet."]]; }
  #papers() { const p = this.desk.papers().slice(0, 5); return p.length ? [["Start with these papers. The full list is under Papers."], p.map(x => [x.name])] : [["Nothing yet. Answer the questions first."]]; }
  #end(lines, list) {
    const [say, rows = []] = this.#money(), see = (view, tell) => async () => { this.go(view); return this.#reply(...(([l, r = []]) => [l, { list: r, ask: "Anything else?", options: more.filter(o => o.view !== view) }])(tell.call(this))); };
    const more = [{ view: "results", label: "Show my results", run: see("results", this.#money) }, { view: "dates", label: "What are the dates?", run: see("dates", this.#dates) }, { view: "papers", label: "What papers do I need?", run: see("papers", this.#papers) }];
    return this.#reply([...lines, "That is every question for now.", ...(list.length ? [] : say)], { list: list.length ? list : rows, ask: "What would you like to see?", options: more });
  }
}
