// Other money a person leaves, and help for families with little income.
import { SOURCES as S } from "./sources.js";
const yes = fact => ({ fact, is: true }), no = fact => ({ fact, is: false });
const died = { death: "yes", death_date: "12 November 2026" };
const quarrel = { if: yes("heirs_dispute"), say: "There is a family dispute, so a court order or succession certificate will be needed first." };

export const SAVINGS_RULES = [
  {
    id: "NPS-DEATH", version: 1, event: "death", payer: "NPS (PFRDA)", title: "National Pension System savings", status: "partly",
    when: yes("death"), needs: [{ if: yes("nps"), no: "There was no NPS account." }], stops: [], doubts: [],
    amount: { kind: "by_choice_text", fact: "nps_kind", values: {
      other: "All the savings, as one payment to the nominee or legal heirs. They can choose a monthly pension instead.",
      govt: "All the savings as one payment if they come to ₹8 lakh or less. Above that, part is paid now and the rest buys a monthly pension for the family." } },
    clocks: [],
    papers: ["NPS death withdrawal form", "Death certificate", "PRAN card or number", "Nominee's identity and bank details", "Legal heir or succession certificate, if there is no nominee"],
    steps: ["Private or personal account: claim through the bank or company that opened it, or the NPS site.", "Government account: claim through the department's pay office."],
    tip: "For a government job, ask the department about family pension before you take the NPS money. Taking one may close the other.",
    source: { ...S.nps, para: "Items 8, 13, 18 and 19" },
    example: { ...died, nps: "yes", nps_kind: "Private, company or personal" }, expect: "possible",
    mistakes: [
      { did: "Bought a pension because an agent said it was required", why: "It is required when the member retires.", harm: "Money needed now is locked away.", guard: "Says a nominee of a private account can take all of it.", change: {}, expect: { state: "possible", says: "All the savings, as one payment" } },
      { did: "Used the private rule for a government account", why: "Both are called NPS.", harm: "The family plans around cash it will not get.", guard: "Asks which kind it is.", change: { nps_kind: "Through a government job" }, expect: { state: "possible", says: "₹8 lakh or less" } },
    ],
  },
  {
    id: "APY-FAMILY", version: 1, event: "death", payer: "Atal Pension Yojana", title: "Atal Pension Yojana for the family", status: "verified",
    when: yes("death"), needs: [{ if: yes("apy"), no: "They did not pay into Atal Pension Yojana." }], stops: [], doubts: [],
    amount: { kind: "by_yesno_text", fact: "spouse_alive",
      yes: "The husband or wife gets the same pension for life. If the member died before 60, the husband or wife can keep paying in until the member would have turned 60, or take the savings now.",
      no: "The nominee gets the savings built up in the account." },
    clocks: [],
    papers: ["APY claim form", "Death certificate", "Bank passbook that shows the APY debit", "Husband's, wife's or nominee's identity and bank details"],
    steps: ["Go to the bank branch where the APY money was cut.", "Ask for both figures, the pension from 60 and the savings today, before you choose."],
    source: { ...S.apy, para: "2.1, 2.2 and the exit rules" },
    example: { ...died, apy: "yes", spouse_alive: "yes" }, expect: "likely",
    mistakes: [
      { did: "Closed the account at once", why: "The bank offered the savings and nothing else.", harm: "A guaranteed pension for life is given up.", guard: "Shows both choices, and says to ask for both figures.", change: {}, expect: { state: "likely", says: "before you choose" } },
      { did: "Did not notice the small debit", why: "It can be under ₹100 a month.", harm: "Nobody claims it.", guard: "'Don't know' stays possible and says what to look for.", change: { apy: "don't know" }, expect: { state: "possible", says: "APY" } },
    ],
  },
  {
    id: "SAVINGS-NOMINEE", version: 1, event: "death", payer: "Post office or bank", title: "Post office, PPF and other government savings, for the nominee", status: "partly",
    when: yes("death"), needs: [{ if: yes("govt_savings"), no: "There were no post office or PPF savings." }, { if: yes("savings_nominee"), no: "No living nominee is registered. See the result for heirs." }], stops: [], doubts: [],
    amount: { kind: "text", say: "The full balance with interest. The nominee may hold it on behalf of the legal heirs." },
    clocks: [],
    papers: ["Claim form", "Death certificate", "Passbook or certificate", "Nominee's identity proof"],
    steps: ["Go to the post office or bank branch that holds the account.", "If one of several nominees has died, take that death certificate too."],
    source: { ...S.savings, para: "Rule 15(7)" },
    example: { ...died, govt_savings: "yes", savings_nominee: "yes" }, expect: "possible",
    mistakes: [
      { did: "Asked the bank for its own claim form for PPF", why: "The PPF is at the same branch.", harm: "The wrong form is rejected.", guard: "This has its own result, apart from bank deposits.", change: { bank_account: "yes", only_govt_savings: "yes" }, expect: { state: "possible" } },
      { did: "Kept paying into the PPF account after the death", why: "They want the account to continue.", harm: "An account cannot go on in a dead person's name.", guard: "The result is a claim for the balance, not a transfer of the account.", change: {}, expect: { state: "possible", says: "full balance" } },
    ],
  },
  {
    id: "SAVINGS-HEIR", version: 1, event: "death", payer: "Post office or bank", title: "Post office, PPF and other government savings, for the heirs", status: "verified",
    when: yes("death"), needs: [{ if: yes("govt_savings"), no: "There were no post office or PPF savings." }, { if: no("savings_nominee"), no: "A nominee is registered. See that result." }], stops: [], doubts: [quarrel],
    amount: { kind: "tiers", fact: "savings_total", tiers: [
      { upTo: 500000, say: "The full balance. Up to ₹5 lakh can be paid without a court or tehsildar paper once six months have passed since the death." },
      { say: "The full balance. Above ₹5 lakh you need a probated will, a succession certificate, or a legal heir certificate from a tehsildar or higher." }] },
    clocks: [],
    papers: ["Form 11 (claim)", "Death certificate", "Original passbook or certificate", "Form 13 (affidavit), Form 14 (other heirs' consent) and Form 15 (indemnity), for the route up to ₹5 lakh", "Heir's identity proof"],
    steps: ["A legal heir certificate from the tehsildar lets you claim any amount, and at any time. It is often quicker than a court.", "For up to ₹5 lakh, you can wait six months and use the forms instead."],
    source: { ...S.savings, para: "Rule 15(6)" },
    example: { ...died, govt_savings: "yes", savings_nominee: "no", heirs_dispute: "no", savings_total: "3 lakh" }, expect: "likely",
    mistakes: [
      { did: "Paid a lawyer for a succession certificate at once", why: "The counter clerk said a court paper is needed.", harm: "Months and fees are wasted.", guard: "Says a tehsildar's certificate is accepted, or none at all up to ₹5 lakh after six months.", change: {}, expect: { state: "likely", says: "tehsildar" } },
      { did: "Used the simple route for ₹8 lakh", why: "A friend did it for a smaller account.", harm: "The claim comes back after weeks.", guard: "The text changes above ₹5 lakh.", change: { savings_total: "8 lakh" }, expect: { state: "likely", says: "Above ₹5 lakh" } },
      { did: "Hid a dispute between brothers", why: "They felt ashamed to say it.", harm: "Payment stops half way.", guard: "Drops to possible and names the court paper that will be needed.", change: { heirs_dispute: "yes" }, expect: { state: "possible", says: "succession certificate" } },
    ],
  },
  {
    id: "SHARES-NOMINEE", version: 1, event: "death", payer: "Broker, fund house or registrar", title: "Shares and mutual funds for the nominee", status: "verified",
    when: yes("death"), needs: [{ if: yes("shares"), no: "There were no shares or mutual funds." }, { if: yes("shares_nominee"), no: "No living nominee is registered. See the result for heirs." }], stops: [], doubts: [quarrel],
    amount: { kind: "text", say: "All the shares or units move to the nominee, who holds them as a trustee for the legal heirs." },
    clocks: [],
    papers: ["Transmission request form (Annexure 3)", "Death certificate: the original, an attested copy, or one with a QR code", "Client master list of the nominee's own demat account", "Share certificates or the fund statement"],
    steps: ["Open a demat account in the nominee's name if there is none.", "Send the form to the broker for demat shares, or to the fund house or registrar for the rest.", "They have 21 days once every paper is in, and must give reasons in writing if they are late."],
    source: { ...S.sebi, para: "4.1 and 6.1.11" },
    example: { ...died, shares: "yes", shares_nominee: "yes", heirs_dispute: "no" }, expect: "likely",
    mistakes: [
      { did: "Logged in as the dead person and sold the shares", why: "The password is saved on the phone.", harm: "It can be treated as fraud.", guard: "The result is a transfer request in the nominee's own name.", change: {}, expect: { state: "likely", says: "nominee's name" } },
      { did: "Treated the nominee as the owner", why: "The shares sit in the nominee's account.", harm: "Other heirs lose their share, or sue.", guard: "The amount text says the nominee is a trustee.", change: {}, expect: { state: "likely", says: "trustee" } },
    ],
  },
  {
    id: "SHARES-HEIR", version: 1, event: "death", payer: "Broker, fund house or registrar", title: "Shares and mutual funds for the heirs", status: "verified",
    when: yes("death"), needs: [{ if: yes("shares"), no: "There were no shares or mutual funds." }, { if: no("shares_nominee"), no: "A nominee is registered. See that result." }], stops: [], doubts: [quarrel],
    amount: { kind: "tiers", fact: "shares_total", by: "shares_held", tiers: {
      demat: [
        { upTo: 30000, say: "All of them. Up to ₹30,000, close family need only a plain-paper form and proof of relationship." },
        { upTo: 3000000, say: "All of them. Up to ₹30 lakh, you need an indemnity bond and a signed no-objection from every heir. No court paper is needed." },
        { say: "All of them. Above ₹30 lakh, you need a no-objection from every heir and an indemnity bond with a will or a legal heir certificate, or a court paper instead." }],
      paper: [
        { upTo: 10000, say: "All of them. Up to ₹10,000, close family need only a plain-paper form and proof of relationship." },
        { upTo: 1000000, say: "All of them. Up to ₹10 lakh, you need an indemnity bond and a signed no-objection from every heir. No court paper is needed." },
        { say: "All of them. Above ₹10 lakh, you need a no-objection from every heir and an indemnity bond with a will or a legal heir certificate, or a court paper instead." }] } },
    clocks: [],
    papers: ["Transmission request form (Annexure 2 for small amounts, otherwise Annexure 3)", "Death certificate", "Client master list of the claimant's own demat account", "Indemnity bond (Annexure 4) and affidavit with no-objection (Annexure 5), notarised, except for small amounts"],
    steps: ["Work out the value at yesterday's closing price. The papers depend on it.", "Send the form to the broker for demat shares, or to the fund house or registrar for the rest.", "They have 21 days once every paper is in, and must give reasons in writing if they are late."],
    tip: "The limit is counted for each company or fund house, and for the whole account when shares are in demat.",
    source: { ...S.sebi, para: "3.1, 4.2 and 6.1.11" },
    example: { ...died, shares: "yes", shares_nominee: "no", heirs_dispute: "no", shares_held: "Electronically, in a demat account", shares_total: "4 lakh" }, expect: "likely",
    mistakes: [
      { did: "Paid for a succession certificate for ₹4 lakh of demat shares", why: "Older advice asks for one.", harm: "Fees and months are wasted.", guard: "Says no court paper is needed up to the limit.", change: {}, expect: { state: "likely", says: "No court paper is needed" } },
      { did: "Used the demat limit for paper certificates", why: "One circular covers both.", harm: "The claim comes back.", guard: "The limit depends on how the shares are held.", change: { shares_held: "Paper certificates or a fund statement", shares_total: "15 lakh" }, expect: { state: "likely", says: "Above ₹10 lakh" } },
      { did: "Bought a bond for a tiny holding", why: "The long form is what comes up first.", harm: "The bond costs more than the shares.", guard: "Small amounts need a plain-paper form only.", change: { shares_total: "20,000" }, expect: { state: "likely", says: "plain-paper form" } },
    ],
  },
  {
    id: "FAMILY-BENEFIT", version: 1, event: "death", payer: "State government", title: "National Family Benefit of ₹20,000", status: "partly",
    when: yes("death"),
    needs: [{ if: yes("below_poverty"), no: "This is for families on the below-poverty-line list." }, { if: yes("main_earner"), no: "It is paid when the main earner dies." }, { if: { fact: "age_at_death", atLeast: 18 }, no: "It covers deaths from age 18." }, { if: { fact: "age_at_death", below: 60 }, no: "It covers deaths up to age 59." }],
    stops: [], doubts: [],
    amount: { kind: "fixed", value: 20000, say: "One payment from central money" },
    clocks: [],
    papers: ["Application form", "Death certificate", "BPL ration card or list number", "Proof of the dead person's age", "Applicant's identity and bank details"],
    steps: ["Apply at the tehsildar's, collector's or block office, or through the state's service portal.", "Ask there about any last date. States set their own."],
    tip: "Any cause of death counts. Some states run it under another name or pay a different sum, and a 2023 audit found that some did not run it at all.",
    source: { ...S.nsap, para: "National Family Benefit Scheme" },
    example: { ...died, below_poverty: "yes", main_earner: "yes", age_at_death: "42" }, expect: "possible", amount_is: [20000, 20000],
    mistakes: [
      { did: "Thought it is only for accidents", why: "Most ₹2 lakh covers are.", harm: "Families after an illness do not apply.", guard: "The tip says any cause of death counts.", change: { death_cause: "natural" }, expect: { state: "possible", says: "Any cause of death counts" } },
      { did: "Applied for a grandparent of 72", why: "Someone in the village got it.", harm: "A wasted trip and a refusal.", guard: "Checks the age of the person who died.", change: { age_at_death: "72" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "WIDOW-PENSION", version: 1, event: "death", payer: "State government", title: "Monthly government pension for a widow", status: "partly",
    when: yes("death"),
    needs: [{ if: yes("left_widow"), no: "This one is only for a widow." }, { if: yes("below_poverty"), no: "The central scheme is for families on the below-poverty-line list. Some states have wider schemes, so ask." }, { if: { fact: "widow_age", atLeast: 40 }, no: "The central scheme starts at 40. Many states pay from a younger age, so ask." }],
    stops: [], doubts: [],
    amount: { kind: "tiers", fact: "widow_age", tiers: [{ upTo: 79, say: "₹300 a month from central money. States add between ₹50 and ₹5,700 a month." }, { say: "₹500 a month from central money. States add between ₹50 and ₹5,700 a month." }] },
    clocks: [],
    papers: ["Application form", "Husband's death certificate", "BPL ration card or list number", "Proof of the widow's age and address", "Bank details"],
    steps: ["Apply at the tehsildar's or block office, or through the state's service portal.", "Ask what your state adds, and whether an EPFO pension affects it."],
    source: { ...S.nsap, para: "Indira Gandhi National Widow Pension Scheme" },
    example: { ...died, left_widow: "yes", below_poverty: "yes", widow_age: "46" }, expect: "possible",
    mistakes: [
      { did: "Saw ₹300 and did not bother", why: "It looks too small for the trip.", harm: "The state's larger share is missed too.", guard: "Shows what states add on top.", change: {}, expect: { state: "possible", says: "₹5,700" } },
      { did: "A widow of 32 stopped at the central rule", why: "The page says 40.", harm: "Many state schemes start younger.", guard: "The reason says to ask the state.", change: { widow_age: "32" }, expect: { state: "ruled_out", says: "younger age" } },
    ],
  },
];
