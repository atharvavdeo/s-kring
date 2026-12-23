// Facts that cannot all be true together. A clash stops every rule that uses those
// facts until the person sorts it out, because one of them is wrong and we cannot tell which.
import { show } from "./dates.js";

const after = (a, b, say) => ({ facts: [a, b], bad: v => v[a] > v[b], say: v => say(show(v[a]), show(v[b])) });

export const CLASHES = [
  { id: "death_before_crash", facts: ["crash_date", "death_date"], when: v => v.injury === "death" || v.death_cause === "accident",
    bad: v => v.death_date < v.crash_date, say: v => `The death (${show(v.death_date)}) is before the crash (${show(v.crash_date)}).` },
  { id: "death_missing", facts: ["injury", "death"], bad: v => v.injury === "death" && v.death === false,
    say: () => "The injury says the person died, but the case says nobody died." },
  { id: "sole_with_survivor", facts: ["joint_account", "other_holder_alive"], bad: v => v.joint_account === false && v.other_holder_alive === true,
    say: () => "The account is marked as single, but another holder is marked as alive." },
  { id: "paid_before_papers", ...after("bank_papers_date", "bank_paid_date", (a, b) => `The bank paid (${b}) before it had the papers (${a}).`) },
  { id: "paid_date_but_unpaid", facts: ["bank_paid", "bank_paid_date"], bad: v => v.bank_paid === false && !!v.bank_paid_date,
    say: () => "There is a payment date, but the bank is marked as not having paid." },
  { id: "papers_before_death", ...after("death_date", "bank_papers_date", (a, b) => `The bank had the papers (${b}) before the death (${a}).`) },
  { id: "locker_papers_before_death", ...after("death_date", "locker_papers_date", (a, b) => `The bank had the locker papers (${b}) before the death (${a}).`) },
  { id: "locker_done_before_papers", ...after("locker_papers_date", "locker_done_date", (a, b) => `The locker was handled (${b}) before the papers were in (${a}).`) },
  { id: "life_told_before_death", ...after("death_date", "life_told_date", (a, b) => `The insurer was told (${b}) before the death (${a}).`) },
  { id: "joined_after_death", ...after("jjby_start", "death_date", (a, b) => `PMJJBY was joined (${a}) after the death (${b}).`) },
  { id: "pf_claim_before_death", ...after("death_date", "pf_claim_date", (a, b) => `The PF claim (${b}) is before the death (${a}).`) },
  { id: "policy_backwards", ...after("policy_start", "policy_end", (a, b) => `The policy starts (${a}) after it ends (${b}).`) },
  { id: "told_before_crash", ...after("crash_date", "car_told_date", (a, b) => `The insurer was told (${b}) before the crash (${a}).`) },
  { id: "surveyor_before_told", ...after("car_told_date", "surveyor_date", (a, b) => `The surveyor was appointed (${b}) before the insurer was told (${a}).`) },
  { id: "report_before_surveyor", ...after("surveyor_date", "survey_report_date", (a, b) => `The survey report (${b}) is before the surveyor was appointed (${a}).`) },
  { id: "treated_before_crash", ...after("crash_date", "hurt_treated_date", (a, b) => `Treatment (${b}) is before the crash (${a}).`) },
  { id: "complaint_before_refusal", ...after("refusal_date", "complaint_date", (a, b) => `The complaint (${b}) is before the refusal (${a}).`) },
  { id: "answer_before_complaint", ...after("complaint_date", "answer_date", (a, b) => `The answer (${b}) is before the complaint (${a}).`) },
  { id: "pensioner_not_member", facts: ["pension_ok", "pension_started"], bad: v => v.pension_ok === false && v.pension_started === true,
    say: () => "EPFO was paying a pension, but the case says they were not in the EPFO pension fund." },
  { id: "death_before_work_accident", ...after("work_accident_date", "death_date", (a, b) => `The death (${b}) is before the work accident (${a}).`) },
  { id: "money_back_before_payment", ...after("pay_date", "pay_back_date", (a, b) => `The money came back (${b}) before the payment (${a}).`) },
  { id: "returned_before_repaid", ...after("loan_closed_date", "held_back_date", (a, b) => `They were returned (${b}) before the loan was repaid (${a}).`) },
  { id: "card_closed_before_asked", ...after("card_ask_date", "card_closed_date", (a, b) => `The card was closed (${b}) before you asked (${a}).`) },
  { id: "report_fixed_before_asked", ...after("report_ask_date", "report_fixed_date", (a, b) => `The report was corrected (${b}) before the complaint (${a}).`) },
  { id: "bank_told_before_fraud", ...after("fraud_date", "fraud_told_date", (a, b) => `The bank was told (${b}) before the money was taken (${a}).`) },
  { id: "message_before_fraud", ...after("fraud_date", "fraud_alert_date", (a, b) => `The bank's message (${b}) is before the money was taken (${a}).`) },
  { id: "answer_but_unanswered", facts: ["complaint_answered", "answer_date"], bad: v => v.complaint_answered === false && !!v.answer_date,
    say: () => "There is an answer date, but the complaint is marked as unanswered." },
];

const has = (values, id) => values[id] !== undefined && values[id] !== null;
export function findClashes(values) {
  return CLASHES.filter(c => c.facts.every(f => has(values, f)) && (!c.when || c.when(values)) && c.bad(values))
    .map(c => ({ id: c.id, facts: c.facts, say: c.say(values) }));
}
