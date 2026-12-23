import { SOURCES as S } from "./sources.js";
const yes = fact => ({ fact, is: true }), no = fact => ({ fact, is: false });
const stay = { hospital: "yes", health_policy: "yes" };
const insured = { if: yes("health_policy"), no: "There is no health insurance." };
const refused = { hospital: "yes", health_policy: "yes", insurer_refused: "yes", refusal_date: "5 October 2026", complaint_date: "10 October 2026", complaint_answered: "yes", answer_date: "24 October 2026", dispute_amount: "4 lakh", in_court: "no" };

export const HOSPITAL_RULES = [
  {
    id: "PMJAY", version: 1, event: "hospital", payer: "Government scheme", title: "Free hospital treatment under Ayushman Bharat (PM-JAY)", status: "verified", urgent: true,
    when: yes("hospital"), needs: [{ if: yes("pmjay_ok"), no: "The patient has no Ayushman cover." }], stops: [], doubts: [],
    amount: { kind: "upto", value: 500000, say: "{amount} of treatment a year, shared by the family, at a hospital in the scheme. Cover given for being 70 or older is not shared with younger relatives." },
    clocks: [], papers: ["Ayushman card, or Aadhaar so the desk can check", "Ration card, if the desk asks"],
    steps: ["Ask for the Ayushman desk before treatment starts, or as soon as you can.", "Check that this hospital is in the scheme and covers this treatment. The official hospital finder shows both.", "Do not pay a deposit for covered treatment. If the hospital asks for one, ask for the demand in writing."],
    tip: "Everyone aged 70 or older can have a card, whatever the family's income.",
    source: { ...S.pmjay, para: "First paragraph" },
    example: { hospital: "yes", pmjay_ok: "yes" }, expect: "likely", amount_is: [0, 500000],
    mistakes: [
      { did: "Went to a hospital outside the scheme", why: "It was the best-known one.", harm: "The whole bill is yours.", guard: "A step says to check the hospital in the official finder.", change: {}, expect: { state: "likely", says: "official hospital finder" } },
      { did: "Thought a pensioner aged 74 earns too much", why: "It is known as a scheme for the poor.", harm: "₹5 lakh of cover goes unused.", guard: "The question mentions 70 or older, and the tip says income does not matter.", change: {}, expect: { state: "likely", says: "whatever the family's income" } },
      { did: "Showed the card after paying the bill", why: "Nobody mentioned it at admission.", harm: "Money already paid is hard to get back.", guard: "Marked urgent, and the first step is the Ayushman desk.", change: {}, expect: { state: "likely", says: "before treatment starts" } },
    ],
  },
  {
    id: "CASHLESS-WAIT", version: 1, event: "hospital", payer: "Health insurer", title: "Cashless answer is late", status: "verified", urgent: true,
    when: yes("hospital"),
    needs: [insured, { if: { fact: "cashless_wait", above: 1 }, no: "The insurer is still inside its one hour." }],
    stops: [], doubts: [], amount: { kind: "text", say: "No fixed payment. The insurer must decide at once, and within one hour." },
    clocks: [], papers: ["The time the hospital sent the request"], steps: ["Call the insurer's helpline and quote the one-hour rule.", "Ask the hospital's insurance desk to resend the request and give you the time."],
    source: { ...S.health, para: "15(b)" },
    example: { ...stay, cashless_wait: "3 hours" }, expect: "likely",
    mistakes: [
      { did: "Typed 90 without a unit", why: "They were counting minutes.", harm: "90 hours or 90 minutes changes everything.", guard: "Asks which unit it is.", change: { cashless_wait: "90" }, expect: { state: "need_fact", problem: { fact: "cashless_wait", status: "choose" } } },
      { did: "Counted from admission", why: "That is when the wait began for them.", harm: "The insurer may have been asked much later.", guard: "The question is about when the insurer got the request.", change: { cashless_wait: "40 minutes" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "DISCHARGE-COST", version: 1, event: "hospital", payer: "Health insurer", title: "Extra hospital charge caused by a late discharge approval", status: "verified",
    when: yes("hospital"),
    needs: [insured, { if: { fact: "discharge_wait", above: 3 }, no: "The insurer answered within three hours." }, { if: { fact: "delay_charge", above: 0 }, no: "The hospital charged nothing extra." }],
    stops: [], doubts: [], amount: { kind: "fact", fact: "delay_charge", say: "The extra amount the hospital charged for the wait" },
    clocks: [], papers: ["Final bill showing the extra charge", "The times of the request and the approval"], steps: ["Do not pay the extra charge quietly. Ask the insurer to pay it.", "Ask the hospital to show the charge on its own line."],
    source: { ...S.health, para: "16(a), 16(b)" },
    example: { ...stay, discharge_wait: "7 hours", delay_charge: "6,500" }, expect: "likely", amount_is: [6500, 6500],
    mistakes: [
      { did: "Entered the whole hospital bill", why: "It is the only number on the page.", harm: "The demand would be wildly high.", guard: "The question asks only for the extra charge, on its own line.", change: { delay_charge: "0" }, expect: { state: "ruled_out" } },
      { did: "Blamed the insurer when the hospital sent the bill late", why: "From the bed it is one long wait.", harm: "The insurer rightly refuses.", guard: "Time counts from when the hospital sent the final bill.", change: { discharge_wait: "2 hours" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "BODY-RELEASE", version: 1, event: "hospital", payer: "Health insurer", title: "Release of the body without delay", status: "verified", urgent: true,
    when: yes("hospital"),
    needs: [insured, { if: yes("death"), no: "Nobody has died." }, { if: yes("body_held"), no: "The hospital is not holding the body." }],
    stops: [], doubts: [], amount: { kind: "text", say: "No payment. The insurer must get the hospital to release the body immediately." },
    clocks: [], papers: ["Policy or health card number"], steps: ["Call the insurer now and ask it to have the body released.", "If the hospital still refuses, ask the police for help."],
    source: { ...S.health, para: "16(c)" },
    example: { ...stay, death: "yes", body_held: "yes" }, expect: "likely",
    mistakes: [
      { did: "Borrowed money to clear the bill first", why: "They were told it is the only way.", harm: "Debt taken on in shock.", guard: "Marked urgent, and the first step is one phone call.", change: {}, expect: { state: "likely", says: "Call the insurer now" } },
      { did: "Forgot to say the person was insured", why: "The card belonged to the patient.", harm: "The insurer is never called.", guard: "Asks, and says where to look for a policy.", change: { health_policy: "not sure" }, expect: { state: "possible" } },
    ],
  },
  {
    id: "WRONG-REFUSAL", version: 1, event: "hospital", payer: "Health insurer", title: "Claim refused for being late or for missing papers", status: "verified",
    when: yes("hospital"),
    needs: [insured, { if: yes("insurer_refused"), no: "The claim was not refused." }, { if: { fact: "refusal_reason", in: ["late", "papers"] }, no: "The refusal was for another reason." }],
    stops: [], doubts: [], amount: { kind: "text", say: "The claim itself, under your policy's limits." },
    clocks: [], papers: ["Refusal letter", "Any paper the insurer said was missing"], steps: ["Write to the insurer's grievance officer. The circular does not allow this reason alone.", "Send the missing paper as well, if you have it."],
    source: { ...S.irdai, para: "Health claims" },
    example: { ...stay, insurer_refused: "yes", refusal_reason: "late" }, expect: "likely",
    mistakes: [
      { did: "Accepted a refusal given over the phone", why: "It sounded final.", harm: "Nothing to appeal against.", guard: "Asks for the written reason, and says the insurer must give one.", change: { refusal_reason: "don't know" }, expect: { state: "possible" } },
      { did: "Called a not-covered refusal 'missing papers'", why: "The letter mentions both.", harm: "The wrong argument is made.", guard: "Two reasons match, so the person must pick one.", change: { refusal_reason: "documents show treatment not covered" }, expect: { state: "need_fact", problem: { fact: "refusal_reason", status: "choose" } } },
    ],
  },
  {
    id: "FIVE-YEARS", version: 1, event: "hospital", payer: "Health insurer", title: "Refused for an undisclosed illness after five years of cover", status: "verified",
    when: yes("hospital"),
    needs: [insured, { if: yes("insurer_refused"), no: "The claim was not refused." }, { if: { fact: "refusal_reason", is: "hidden_illness" }, no: "The refusal was for another reason." }, { if: { fact: "health_months", atLeast: 60 }, no: "Cover has run for less than 60 months without a break." }],
    stops: [], doubts: [], amount: { kind: "text", say: "The claim itself, under your policy's limits." },
    clocks: [], papers: ["Every policy schedule for the last five years", "Refusal letter"], steps: ["Write to the grievance officer. After 60 months this reason works only if the insurer proves fraud."],
    source: { ...S.health, para: "Moratorium" },
    example: { ...stay, insurer_refused: "yes", refusal_reason: "hidden_illness", health_months: "6 years" }, expect: "likely",
    mistakes: [
      { did: "Typed 5 for the time covered", why: "They meant years.", harm: "Five months fails the test.", guard: "Asks whether it is months or years.", change: { health_months: "5" }, expect: { state: "need_fact", problem: { fact: "health_months", status: "choose" } } },
      { did: "Counted only years with the current insurer", why: "The policy number changed.", harm: "They seem short of five years.", guard: "The help text says to add cover moved from another insurer.", change: { health_months: "2 years" }, expect: { state: "ruled_out" } },
      { did: "Forgot a year when they did not renew", why: "It was long ago.", harm: "A break can restart the count.", guard: "The question says 'without a break'.", change: { health_months: "4 years 11 months" }, expect: { state: "ruled_out" } },
      { did: "The insurer used the word fraud", why: "Letters use strong words.", harm: "This protection does not cover fraud.", guard: "Fraud is a separate reason and is ruled out here.", change: { refusal_reason: "fraud" }, expect: { state: "ruled_out" } },
    ],
  },
];

const anyEvent = { any: [yes("death"), yes("crash"), yes("hospital")] };
const answered = { all: [yes("complaint_answered"), { known: "answer_date" }] };
export const COMPLAINT_RULES = [
  {
    id: "OMBUDSMAN", version: 1, event: "complaint", payer: "Insurance Ombudsman", title: "Free complaint to the Insurance Ombudsman", status: "verified",
    when: anyEvent,
    needs: [
      { if: yes("insurer_refused"), no: "No insurer has refused or underpaid." }, { if: { known: "complaint_date" }, no: "" },
      { if: { any: [answered, { all: [no("complaint_answered"), { passed: { from: "complaint_date", months: 1 } }] }] }, no: "Give the insurer one month to answer your complaint first." },
      { if: { any: [{ all: [answered, { not: { passed: { from: "answer_date", months: 12 } } }] }, { all: [no("complaint_answered"), { not: { passed: { from: "complaint_date", months: 13 } } }] }] }, no: "The one-year limit has passed." },
      { if: { not: { fact: "dispute_amount", above: 5000000 } }, no: "The ombudsman handles disputes of up to ₹50 lakh." }, { if: no("in_court"), no: "The same dispute is already before a court or forum." }],
    stops: [], doubts: [], amount: { kind: "text", say: "Filing is free. The ombudsman decides the amount, up to ₹50 lakh." },
    clocks: [{ who: "you", say: "Last day to go to the ombudsman", from: "answer_date", months: 12 }],
    papers: ["Your complaint to the insurer", "The insurer's answer, if any", "The policy and claim papers"], steps: ["File on the ombudsman's site, by post or in person.", "You do not need a lawyer or an agent."],
    source: { ...S.ombudsman, para: "Complaint conditions" },
    example: refused, expect: "likely",
    mistakes: [
      { did: "Went to the ombudsman before complaining to the insurer", why: "They no longer trust the insurer.", harm: "The complaint is sent back.", guard: "Needs the date of the written complaint first.", change: { complaint_date: null, complaint_answered: null, answer_date: null }, expect: { state: "need_fact", ask: "complaint_date" } },
      { did: "Counted a phone call as a complaint", why: "They spent an hour on it.", harm: "There is no proof of the date.", guard: "The question says 'in writing'.", change: { complaint_date: "20 December 2026", complaint_answered: "no", answer_date: null }, expect: { state: "ruled_out" } },
      { did: "Waited over a year after the insurer's answer", why: "Grief, illness, or hope.", harm: "The one-year limit has passed.", guard: "The last day is worked out and shown early.", change: { refusal_date: "1 October 2025", complaint_date: "5 October 2025", answer_date: "20 October 2025" }, expect: { state: "ruled_out" } },
      { did: "Paid an agent a share to 'get the claim'", why: "It looks complicated.", harm: "They lose part of the money for a free service.", guard: "Says filing is free and needs no agent.", change: {}, expect: { state: "likely", says: "do not need a lawyer or an agent" } },
      { did: "Entered a complaint date before the refusal", why: "They complained about the delay earlier.", harm: "The time limits come out wrong.", guard: "The clash is shown and the result waits.", change: { complaint_date: "1 October 2026" }, expect: { state: "need_fact", clash: "complaint_before_refusal" } },
    ],
  },
  {
    id: "AWARD-LATE", version: 1, event: "complaint", payer: "Insurer", title: "₹5,000 a day because an ombudsman award was not paid", status: "verified",
    when: anyEvent,
    needs: [{ if: { known: "award_date" }, no: "" }, { if: no("award_paid"), no: "The award has been paid." }, { if: { passed: { from: "award_date", days: 30 } }, no: "The insurer still has time. It gets 30 days." }],
    stops: [{ if: yes("award_appealed"), say: "The daily penalty does not apply while the insurer is challenging the award." }], doubts: [],
    amount: { kind: "per_day", rate: 5000, from: "award_date", days: 30 },
    clocks: [], papers: ["The award", "Proof of when the insurer received it"], steps: ["Write to the insurer and copy the ombudsman's office."],
    source: { ...S.irdai, para: "Ombudsman awards, (i) to (iv)" },
    example: { hospital: "yes", award_date: "10 November 2026", award_paid: "no", award_appealed: "no" }, expect: "likely", amount_is: [65000, 65000],
    mistakes: [
      { did: "Counted from the date printed on the award", why: "It is the only date they have.", harm: "The 30 days run from when the insurer received it.", guard: "The question asks for the date the insurer got it.", change: { award_date: "30 November 2026" }, expect: { state: "ruled_out" } },
      { did: "Did not know the insurer had appealed", why: "Nobody told them.", harm: "The penalty may not apply.", guard: "Shown as possible until they find out.", change: { award_appealed: "don't know" }, expect: { state: "possible" } },
    ],
  },
];
