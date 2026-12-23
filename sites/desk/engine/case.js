// One person's case. The model may propose facts. Only the person can confirm one,
// approve a paper, or send anything.
import { FACTS } from "./facts.js";
import { RULES, RULE_BY_ID } from "./rules/index.js";
import { read } from "./parse.js";
import { runRules } from "./engine.js";
import { Recorder } from "./recorder.js";
import { checkExplanation, safeText } from "./explain.js";

const STAGES = ["told", "facts", "found", "approved", "filed"];

export class Case {
  constructor({ today, recorder = new Recorder(), pack = { facts: FACTS, rules: RULES } }) {
    this.today = today; this.recorder = recorder; this.pack = pack;
    this.facts = {};       // confirmed: {value, event} or {unknown:true, event}
    this.waiting = {};     // proposed, not confirmed
    this.approvals = {};   // rule -> {event, payload}
    this.filed = []; this.run = null; this.runEvent = null;
  }
  get values() { return Object.fromEntries(Object.entries(this.facts).filter(([, f]) => !f.unknown).map(([id, f]) => [id, f.value])); }
  get unknowns() { return Object.entries(this.facts).filter(([, f]) => f.unknown).map(([id]) => id); }
  get stage() {
    if (this.filed.length) return STAGES[4];
    if (Object.keys(this.approvals).length) return STAGES[3];
    if (this.run?.results.some(r => ["likely", "possible"].includes(r.state))) return STAGES[2];
    return Object.keys(this.facts).length ? STAGES[1] : STAGES[0];
  }

  // by: "model", "user" or "document". Nothing here changes the case.
  async propose(fact, raw, by, parents = []) {
    const def = this.pack.facts[fact];
    if (!def) return { status: "bad", say: "That is not a detail this case uses." };
    const reading = read(def, raw, { today: this.today });
    const event = await this.recorder.add({ owner: by, action: "fact_proposed", parents, outcome: reading.status, detail: { fact } });
    this.waiting[fact] = { reading, by, event: event.id };
    return { fact, label: def.label, ...reading };
  }

  // The person's own click. `value` picks one of the readings on offer, or a new typed answer.
  async confirm(fact, value) {
    const wait = this.waiting[fact];
    if (!wait) throw new Error(`Nothing is waiting for ${fact}.`);
    const { reading } = wait;
    let chosen;
    if (reading.status === "ok" || reading.status === "confirm") chosen = reading.value;
    else if (reading.status === "choose") {
      const option = reading.options.find(o => o.value === value);
      if (!option) return { ok: false, reason: "Please pick one of the readings." };
      chosen = option.value;
    } else if (reading.status !== "unknown") return { ok: false, reason: reading.say };
    const old = this.facts[fact], unknown = reading.status === "unknown";
    const event = await this.recorder.add({ owner: "user", action: "fact_confirmed", parents: [wait.event], detail: { fact, proposed_by: wait.by, unknown, value: await this.recorder.hash(unknown ? null : chosen), replaces: old?.event } });
    this.facts[fact] = unknown ? { unknown: true, event: event.id } : { value: chosen, event: event.id };
    delete this.waiting[fact];
    await this.recalculate();
    return { ok: true };
  }

  async recalculate() {
    this.run = runRules({ values: this.values, unknowns: this.unknowns, today: this.today, rules: this.pack.rules, facts: this.pack.facts });
    this.runEvent = await this.recorder.add({ owner: "engine", action: "rules_run", parents: Object.values(this.facts).map(f => f.event),
      detail: { engine: this.run.engine, clashes: this.run.clashes.map(c => c.id), results: this.run.results.filter(r => r.relevant).map(r => ({ rule: r.rule, version: r.version, state: r.state, ask: r.ask })) } });
    // A changed fact may change any paper, so every approval has to be given again.
    const cancelled = Object.values(this.approvals).map(a => a.event);
    if (cancelled.length) {
      this.approvals = {};
      await this.recorder.add({ owner: "gatekeeper", action: "approvals_cancelled", parents: [this.runEvent.id], detail: { approvals: cancelled } });
    }
    return this.run;
  }

  async explained(text, parents = []) {
    const input = { results: this.run.results, values: this.values, today: this.today, facts: this.pack.facts };
    const problems = checkExplanation(text, input);
    await this.recorder.add({ owner: "model", action: "explained", parents: [this.runEvent.id, ...parents], outcome: problems.length ? "replaced" : "ok", detail: { problems: problems.length } });
    return { text: problems.length ? safeText(text, input) : text, problems };
  }

  // payload is exactly what will leave the device, including where it goes.
  async approve(rule, payload) {
    const result = this.run?.results.find(r => r.rule === rule);
    if (!result || !["likely", "possible"].includes(result.state)) return { ok: false, reason: "This claim is not ready to file." };
    const hash = await this.recorder.hash(payload);
    const event = await this.recorder.add({ owner: "user", action: "approved", parents: [this.runEvent.id], detail: { rule, payload: hash } });
    this.approvals[rule] = { event: event.id, payload: hash };
    return { ok: true, approval: event.id };
  }

  async file(rule, payload, send) {
    const hash = await this.recorder.hash(payload), approval = this.approvals[rule];
    const parents = [this.runEvent?.id, approval?.event].filter(Boolean);
    if (this.filed.some(f => f.rule === rule)) return { ok: false, reason: "This was already sent. Sending twice can hold up a claim." };
    if (!approval || approval.payload !== hash) {
      const e = await this.recorder.add({ owner: "gatekeeper", action: "file_refused", parents, outcome: "blocked", detail: { rule, payload: hash } });
      return { ok: false, event: e.id, reason: approval ? "The paper changed after you approved it. Please check it again." : "You have not approved this yet." };
    }
    const entry = { rule };           // held before sending, so a double click cannot send twice
    this.filed.push(entry);
    try { entry.receipt = await send(payload); }
    catch {
      this.filed.splice(this.filed.indexOf(entry), 1);
      const e = await this.recorder.add({ owner: "partner", action: "partner_called", parents, outcome: "error", detail: { rule } });
      return { ok: false, event: e.id, reason: "It could not be sent. Check with them before trying again, as it may have arrived." };
    }
    const e = await this.recorder.add({ owner: "gatekeeper", action: "filed", parents, detail: { rule, payload: hash } });
    return { ok: true, event: e.id, receipt: entry.receipt };
  }
  static rules = RULE_BY_ID;
}
