// India: money or papers stuck with a bank. Every rule was read in the Reserve Bank's own text.
import { SOURCES as S } from "./sources.js";
const yes = fact => ({ fact, is: true }), no = fact => ({ fact, is: false });
const when = yes("bank_trouble"), about = (id, why) => ({ if: { fact: "bank_problem", is: id }, no: why });
// The delay is still running, or it is known when it ended.
const ended = (done, on) => ({ if: { any: [no(done), { known: on }] }, no: "" });
const DAYS = { by: "pay_kind", of: { atm: 5, upi_shop: 5, card_shop: 5, aadhaar: 5, upi_person: 1, imps: 1, wallet: 1, auto: 1 } };
const ASKED = { who: "payer", say: "The bank should answer your complaint", from: "bank_complaint_date", days: 30 };
const start = { bank_trouble: "yes" };
const payment = { ...start, bank_problem: "payment", pay_kind: "atm", pay_date: "1 December 2026", pay_back: "no" };
const loan = { ...start, bank_problem: "loan", loan_closed_date: "3 November 2026", held_back: "no", held_bank_fault: "yes", held_lost: "no" };
const gold = { ...start, bank_problem: "gold", loan_closed_date: "1 December 2026", held_back: "no", held_bank_fault: "yes" };
const card = { ...start, bank_problem: "card", card_ask_date: "1 December 2026", card_dues: "yes", card_closed: "no" };
const report = { ...start, bank_problem: "report", report_ask_date: "10 November 2026", report_fixed: "no", report_score: "no" };
const fraud = { ...start, bank_problem: "fraud", fraud_date: "14 December 2026", fraud_alert_date: "14 December 2026", fraud_told_date: "15 December 2026", fraud_shared: "no", fraud_amount: "20000" };
const OLD = { if: { fact: "fraud_date", before: "2027-01-01" }, no: "New rules apply to money taken from 1 January 2027." };
const NEW = { if: { fact: "fraud_date", onOrAfter: "2027-01-01" }, no: "This rule starts with money taken on 1 January 2027." };
const KEPT = { if: no("fraud_shared"), no: "An OTP, PIN or password was shared, so the bank can hold you to the loss until you reported it." };

export const BANK_RULES = [
  {
    id: "PAY-FAILED", version: 1, event: "bank_trouble", payer: "Bank", title: "₹100 a day for a failed payment", status: "verified", when,
    needs: [about("payment", "This is about a failed payment."), { if: { any: [{ fact: "pay_kind", in: ["atm", "upi_shop", "card_shop", "wallet", "auto", "aadhaar"] }, no("pay_wrong")] }, no: "Money sent to a wrong person is not a failed payment. Ask your bank to request it back." }, { if: { fact: "pay_date", onOrAfter: "2019-10-15" }, no: "The rule started on 15 October 2019." }, ended("pay_back", "pay_back_date"), { if: { passed: { from: "pay_date", days: DAYS, end: "pay_back_date" } }, no: "The bank is still inside its time to return the money, or it returned it in time." }],
    stops: [], doubts: [],
    amount: { kind: "per_day", rate: 100, from: "pay_date", days: DAYS, end: "pay_back_date", paid: "delay_paid" },
    clocks: [{ who: "payer", say: "The bank had to return the money", from: "pay_date", days: DAYS }, ASKED],
    papers: ["The bank's message about the payment", "The bank statement with the cut and any refund", "The transaction or UPI reference number"],
    steps: ["The bank must pay this by itself, without a claim from you. Check the statement for a small credit first.", "If nothing came, complain to your own bank in writing with the transaction number.", "Ask for the money and for ₹100 for each late day.", "For money sent to a person, the rule can give the ₹100 to the one who should have received it."],
    tip: "Do not pay again until you see whether the first payment comes back.",
    source: { ...S.failed, para: "Annex, items 1 to 8" },
    example: payment, expect: "likely", amount_is: [1700, 1700],
    mistakes: [
      { did: "Counted ₹100 from the day of the payment", why: "That is the day the money left.", harm: "The claim is too high and the bank turns it down.", guard: "Counts only from the day after the bank's time ended.", change: { pay_date: "17 December 2026" }, expect: { state: "likely", amount: [100, 100] } },
      { did: "Claimed while the bank still had time", why: "The money is needed today.", harm: "The complaint is closed as too early.", guard: "The bank's last day is worked out for each kind of payment.", change: { pay_date: "18 December 2026" }, expect: { state: "ruled_out" } },
      { did: "Sent money to a wrong number and called it a failed payment", why: "The money is gone either way.", harm: "Weeks lost on a claim that cannot work.", guard: "Asks whether it went to a wrong person.", change: { pay_kind: "upi_person", pay_wrong: "yes" }, expect: { state: "ruled_out", says: "request it back" } },
      { did: "Forgot that the bank had paid part of it", why: "The credit is small and has an odd name.", harm: "The same days are claimed twice.", guard: "What was already paid is taken off.", change: { delay_paid: "500" }, expect: { state: "likely", amount: [1200, 1200] } },
      { did: "Used the five-day limit for a transfer to a friend", why: "Five days is the one most people have heard of.", harm: "Four days of money are missed.", guard: "A transfer to a person has one day.", change: { pay_kind: "upi_person", pay_wrong: "no" }, expect: { state: "likely", amount: [2100, 2100] } },
      { did: "Kept counting after the refund", why: "Nobody looked at the statement.", harm: "The amount is wrong.", guard: "The count stops on the day the money came back.", change: { pay_back: "yes", pay_back_date: "10 December 2026" }, expect: { state: "likely", amount: [400, 400] } },
      { did: "Entered a refund date before the payment", why: "Two entries were mixed up.", harm: "The delay would be nonsense.", guard: "The clash is shown and the result waits.", change: { pay_back: "yes", pay_back_date: "20 November 2026" }, expect: { state: "need_fact", clash: "money_back_before_payment" } },
    ],
  },
  {
    id: "LOAN-PAPERS", version: 1, event: "bank_trouble", payer: "Bank", title: "₹5,000 a day for late property papers", status: "verified", when,
    needs: [about("loan", "This is about property papers after a loan."), { if: { fact: "loan_closed_date", onOrAfter: "2023-11-01" }, no: "The rule covers papers that were due back from 1 December 2023." }, ended("held_back", "held_back_date"), { if: { any: [{ all: [yes("held_lost"), { passed: { from: "loan_closed_date", days: 60, end: "held_back_date" } }] }, { all: [no("held_lost"), { passed: { from: "loan_closed_date", days: 30, end: "held_back_date" } }] }] }, no: "The bank is still inside its time. It has 30 days, and 60 if the papers are lost or damaged." }, { if: yes("held_bank_fault"), no: "The delay was not the bank's own, so this money is not due. The bank must still tell you the reason." }],
    stops: [], doubts: [],
    amount: { kind: "per_day", rate: 5000, from: "loan_closed_date", days: { by: "held_lost", of: { false: 30, true: 60 } }, end: "held_back_date", paid: "delay_paid" },
    clocks: [{ who: "payer", say: "The bank had to return the papers and clear the charge", from: "loan_closed_date", days: { by: "held_lost", of: { false: 30, true: 60 } } }, ASKED],
    papers: ["Loan closure letter or no-dues letter", "The list of papers the bank took", "The last loan statement", "Your letter asking for the papers"],
    steps: ["Write to the branch with the date the loan was repaid.", "Ask for the papers, for the reason in writing, and for ₹5,000 for each late day.", "Ask the bank to remove its charge from the property register too.", "If the papers are lost, the bank must help you get certified copies and pay for them."],
    tip: "The same rule helps heirs when the person who took the loan has died.",
    source: { ...S.conduct, para: "354 to 360" },
    example: loan, expect: "likely", amount_is: [100000, 100000],
    mistakes: [
      { did: "Counted from the last instalment, though a small charge was still open", why: "The big payment felt like the end.", harm: "The bank shows that the loan was not closed.", guard: "Asks for the day the loan was fully repaid.", change: { loan_closed_date: "25 November 2026" }, expect: { state: "ruled_out" } },
      { did: "Asked for the money though the bank was waiting for a signature", why: "The letter from the bank was not opened.", harm: "The claim fails.", guard: "Asks whose delay it was.", change: { held_bank_fault: "no" }, expect: { state: "ruled_out" } },
      { did: "Used 30 days for papers the bank had lost", why: "Only the first line of the rule was read.", harm: "The amount is too high by ₹1.5 lakh.", guard: "Lost papers get 60 days.", change: { held_lost: "yes" }, expect: { state: "ruled_out" } },
      { did: "Took the papers and dropped the claim", why: "It felt finished.", harm: "Money that was due is lost.", guard: "Late days still count after the papers are back.", change: { held_back: "yes", held_back_date: "13 December 2026" }, expect: { state: "likely", amount: [50000, 50000] } },
    ],
  },
  {
    id: "LOAN-GOLD", version: 1, event: "bank_trouble", payer: "Bank", title: "₹5,000 a day for late gold or silver", status: "verified", when,
    needs: [about("gold", "This is about gold or silver after a loan."), ended("held_back", "held_back_date"), { if: { passed: { from: "loan_closed_date", workdays: 7, end: "held_back_date" } }, no: "The bank is still inside its seven working days." }, { if: yes("held_bank_fault"), no: "The delay was not the bank's own, so this money is not due. The bank must still tell you the reason." }],
    stops: [], doubts: [{ if: { fact: "loan_closed_date", before: "2026-04-01" }, say: "The rules on gold loans are new. Ask the bank from which date it follows them." }],
    amount: { kind: "per_day", rate: 5000, from: "loan_closed_date", workdays: 7, end: "held_back_date", paid: "delay_paid" },
    clocks: [{ who: "payer", say: "The bank had to return the gold or silver", from: "loan_closed_date", workdays: 7 }, ASKED],
    papers: ["The receipt for the last payment", "The bank's certificate that lists each piece and its weight"],
    steps: ["Take the certificate and ask for the pieces on the same day you repay.", "Check each piece and its weight before you sign.", "If they are late, ask in writing for the reason and for ₹5,000 for each late day."],
    source: { ...S.conduct, para: "377, 378, 388" },
    example: gold, expect: "likely", amount_is: [70000, 70000],
    mistakes: [
      { did: "Counted seven days on the calendar", why: "Seven days sounds like a week.", harm: "The claim starts too early.", guard: "Sundays, the second and fourth Saturday and national holidays are left out.", change: { loan_closed_date: "15 December 2026" }, expect: { state: "ruled_out" } },
      { did: "Never went to collect it", why: "Work was busy.", harm: "The delay is not the bank's, so nothing is due.", guard: "Asks whose delay it was.", change: { held_bank_fault: "no" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "CARD-CLOSE", version: 1, event: "bank_trouble", payer: "Card company", title: "₹500 a day for a card that was not closed", status: "verified", when,
    needs: [about("card", "This is about closing a credit card."), { if: yes("card_dues"), no: "The seven working days do not run while dues are unpaid. Pay them, then the time starts." }, ended("card_closed", "card_closed_date"), { if: { passed: { from: "card_ask_date", workdays: 7, end: "card_closed_date" } }, no: "The card company is still inside its seven working days, or it closed the card in time." }],
    stops: [], doubts: [],
    amount: { kind: "per_day", rate: 500, from: "card_ask_date", workdays: 7, end: "card_closed_date", paid: "delay_paid" },
    clocks: [{ who: "payer", say: "The card company had to close the card", from: "card_ask_date", workdays: 7 }, ASKED],
    papers: ["The request to close the card, with its number", "The last statement with no dues"],
    steps: ["Send the request again in writing and quote the first request's number.", "Ask for the closing letter and for ₹500 for each late day.", "Cut the card only after you have used up or lost interest in the points."],
    source: { ...S.cards, para: "19" },
    example: card, expect: "likely", amount_is: [7000, 7000],
    mistakes: [
      { did: "Asked to close it with ₹40 still due", why: "The last bill was not checked.", harm: "The time never starts.", guard: "Asks whether all dues were paid.", change: { card_dues: "no" }, expect: { state: "ruled_out", says: "Pay them" } },
      { did: "Stopped using the card and thought that closed it", why: "Nobody charges a card that is not used.", harm: "Yearly fees keep coming.", guard: "Counts from the day you asked, so there must be a request.", change: { card_ask_date: "not sure" }, expect: { state: "possible" } },
      { did: "Counted weekends in the seven days", why: "The word 'working' was missed.", harm: "The claim is too early.", guard: "Only working days count.", change: { card_ask_date: "15 December 2026" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "CREDIT-REPORT", version: 1, event: "bank_trouble", payer: "Credit bureau or lender", title: "₹100 a day for a slow credit report fix", status: "verified", when,
    needs: [about("report", "This is about a mistake in a credit report."), { if: no("report_score"), no: "Complaints about how the score is worked out are left out of this rule." }, ended("report_fixed", "report_fixed_date"), { if: { passed: { from: "report_ask_date", days: 30, end: "report_fixed_date" } }, no: "They are still inside their 30 days, or they fixed it in time." }],
    stops: [], doubts: [],
    amount: { kind: "per_day", rate: 100, from: "report_ask_date", days: 30, end: "report_fixed_date", paid: "delay_paid" },
    clocks: [{ who: "payer", say: "The report had to be corrected", from: "report_ask_date", days: 30 }],
    papers: ["The credit report with the mistake marked", "Proof that the entry is wrong, such as a closure letter", "The complaint number"],
    steps: ["Give your bank details in the complaint, because the money is paid there.", "The lender has 21 of the 30 days and the bureau has the rest.", "If the report was wrong and the money is refused, go to the RBI Ombudsman."],
    source: { ...S.credit, para: "35" },
    example: report, expect: "likely", amount_is: [1300, 1300],
    mistakes: [
      { did: "Counted from the day the mistake was seen", why: "That is the day it began to hurt.", harm: "The claim is too early.", guard: "Counts from the first complaint.", change: { report_ask_date: "1 December 2026" }, expect: { state: "ruled_out" } },
      { did: "Complained that the score is too low", why: "The score is the number people see.", harm: "This rule leaves that out, so the claim fails.", guard: "Asks whether it is only about the score.", change: { report_score: "yes" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "FRAUD-FULL", version: 1, event: "bank_trouble", urgent: true, payer: "Bank", title: "All the money back after a fraud", status: "verified", when,
    needs: [about("fraud", "This is about money taken without permission."), OLD, KEPT, { if: { inTime: { fact: "fraud_told_date", of: "fraud_alert_date", workdays: 3 } }, no: "The bank was told after three working days, so another rule applies." }],
    stops: [], doubts: [],
    amount: { kind: "fact", fact: "fraud_amount", say: "The whole amount" },
    clocks: [{ who: "payer", say: "The bank should put the money back for now", from: "fraud_told_date", workdays: 10 }, { who: "payer", say: "The bank should settle the complaint", from: "fraud_told_date", days: 90 }],
    papers: ["The bank's messages about the payments", "The complaint number from the bank", "The complaint number from 1930 or cybercrime.gov.in"],
    steps: ["Call the bank and block the card, UPI or account now.", "Call 1930 or use cybercrime.gov.in on the same day.", "Tell the bank in writing that you did not make or allow these payments.", "The bank has to prove that it was your fault. You do not have to prove that it was not."],
    source: { ...S.conduct, para: "67 to 75" },
    example: fraud, expect: "likely", amount_is: [20000, 20000],
    mistakes: [
      { did: "Waited for the branch to open on Monday", why: "Banks feel like places, not phone numbers.", harm: "The three working days can run out.", guard: "The first step is a call today.", change: { fraud_told_date: "18 December 2026" }, expect: { state: "ruled_out" } },
      { did: "Did not say that an OTP was shared", why: "It feels like admitting a fault.", harm: "The bank finds it in its records and refuses everything.", guard: "Asks plainly, and shows what still applies.", change: { fraud_shared: "yes" }, expect: { state: "ruled_out" } },
      { did: "Entered the day they noticed as the day it happened", why: "They saw it days later.", harm: "The dates do not match the statement.", guard: "The day of the payment and the day of the message are two questions.", change: { fraud_date: "16 December 2026" }, expect: { state: "need_fact", clash: "bank_told_before_fraud" } },
    ],
  },
  {
    id: "FRAUD-PART", version: 1, event: "bank_trouble", payer: "Bank", title: "Most of the money back after a fraud", status: "verified", when,
    needs: [about("fraud", "This is about money taken without permission."), OLD, KEPT, { if: { not: { inTime: { fact: "fraud_told_date", of: "fraud_alert_date", workdays: 3 } } }, no: "The bank was told within three working days, so the whole amount is due." }, { if: { inTime: { fact: "fraud_told_date", of: "fraud_alert_date", workdays: 7 } }, no: "The bank was told after seven working days, so its own policy decides. Ask the branch for that policy." }],
    stops: [], doubts: [],
    amount: { kind: "less_cap", fact: "fraud_amount", by: "fraud_account", caps: { basic: 5000, usual: 10000, large: 25000 } },
    clocks: [{ who: "payer", say: "The bank should put the money back for now", from: "fraud_told_date", workdays: 10 }, { who: "payer", say: "The bank should settle the complaint", from: "fraud_told_date", days: 90 }],
    papers: ["The bank's messages about the payments", "The complaint number from the bank", "The complaint number from 1930 or cybercrime.gov.in"],
    steps: ["Ask the bank which day it counts as the day its message reached you.", "Ask for everything above your own share.", "The limit is for each payment, so list every payment on its own."],
    source: { ...S.conduct, para: "68 to 75" },
    example: { ...fraud, fraud_date: "7 December 2026", fraud_alert_date: "7 December 2026", fraud_told_date: "11 December 2026", fraud_account: "usual" }, expect: "likely", amount_is: [10000, 10000],
    mistakes: [
      { did: "Thought that one late day loses everything", why: "The advice online says three days.", harm: "Nobody claims the rest.", guard: "Shows what is still due up to seven working days.", change: { fraud_account: "basic" }, expect: { state: "likely", amount: [15000, 15000] } },
      { did: "Told the bank weeks later", why: "The statement was never opened.", harm: "The bank's own policy decides.", guard: "Says so, and what to ask for.", change: { fraud_told_date: "22 December 2026" }, expect: { state: "ruled_out", says: "policy" } },
    ],
  },
  {
    id: "FRAUD-2027", version: 1, event: "bank_trouble", urgent: true, payer: "Bank", title: "All the money back after a fraud, new rules", status: "verified", when,
    needs: [about("fraud", "This is about money taken without permission."), NEW, KEPT, { if: { inTime: { fact: "fraud_told_date", of: "fraud_date", days: 5 } }, no: "The bank was told after five days, so its own policy decides. Ask the branch for that policy." }],
    stops: [], doubts: [],
    amount: { kind: "fact", fact: "fraud_amount", say: "The whole amount" },
    clocks: [{ who: "payer", say: "The bank must answer the complaint", from: "fraud_told_date", days: 45 }],
    papers: ["The bank's messages about the payments", "The complaint number from the bank", "The complaint number from 1930 or cybercrime.gov.in"],
    steps: ["Call the bank and block the card, UPI or account now.", "Call 1930 or use cybercrime.gov.in on the same day.", "The bank has to prove that it was your fault.", "For a credit card, the bank must take the amount off your bill for now within five days."],
    source: { ...S.fraud27, para: "76K to 76R" },
    example: { ...fraud, fraud_date: null, fraud_alert_date: null, fraud_told_date: null }, expect: "need_fact",
    mistakes: [
      { did: "Used the new rule for money taken in 2026", why: "The news is about the new rule.", harm: "The bank answers under the old one.", guard: "The date of the payment picks the rule.", change: { fraud_date: "14 December 2026", fraud_told_date: "15 December 2026" }, expect: { state: "ruled_out" } },
      { did: "Shared an OTP and asked for all of it", why: "The caller sounded like the bank.", harm: "The claim is refused.", guard: "Points to the small fraud payment instead.", change: { fraud_shared: "yes" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "FRAUD-SMALL", version: 1, event: "bank_trouble", payer: "Bank", title: "Up to ₹25,000 back, even if you were tricked", status: "verified", when,
    needs: [about("fraud", "This is about money taken without permission."), NEW, { if: { fact: "fraud_date", before: "2028-01-01" }, no: "The scheme covers losses in 2027 only." }, { if: yes("fraud_shared"), no: "Nothing was shared, so the whole amount may be due under another rule." }, { if: { fact: "fraud_amount", below: 50001 }, no: "The scheme covers losses of up to ₹50,000." }, { if: yes("fraud_police"), no: "It must also be reported to 1930 or cybercrime.gov.in within five days." }, { if: { inTime: { fact: "fraud_told_date", of: "fraud_date", days: 5 } }, no: "The bank had to be told within five days." }, { if: { inTime: { fact: "fraud_police_date", of: "fraud_date", days: 5 } }, no: "1930 or cybercrime.gov.in had to be told within five days." }, { if: no("fraud_before"), no: "This is paid once in a lifetime." }],
    stops: [], doubts: [],
    amount: { kind: "share", fact: "fraud_amount", less: "fraud_returned", share: 0.85, max: 25000 },
    clocks: [{ who: "payer", say: "The bank must answer the complaint", from: "fraud_told_date", days: 45 }],
    papers: ["The complaint number from 1930 or cybercrime.gov.in", "The bank's letter that the loss is genuine", "The filled application form (Annex II(1))"],
    steps: ["Wait for the bank to say that the loss is genuine. It then gives you a form.", "Fill the form. We can fill most of it for you.", "The bank has to pay within five days of getting the form."],
    tip: "Only one holder of a joint account can ask, and it uses up that person's one chance.",
    source: { ...S.fraud27, para: "76T, 76U, Annex II(1)" },
    example: { ...fraud, fraud_date: null, fraud_alert_date: null, fraud_told_date: null, fraud_shared: "yes", fraud_police: "yes", fraud_before: "no" }, expect: "need_fact",
    mistakes: [
      { did: "Told the bank and forgot 1930", why: "One call feels like enough.", harm: "The payment is refused.", guard: "Asks about both, with their dates.", change: { fraud_police: "no" }, expect: { state: "ruled_out", says: "1930" } },
      { did: "Asked for it after a loss of ₹60,000", why: "They hoped for a part.", harm: "The scheme leaves out larger losses.", guard: "The limit is checked first.", change: { fraud_amount: "60000" }, expect: { state: "ruled_out" } },
      { did: "Used it for a loss in 2026", why: "The scheme was already in the news.", harm: "It is refused.", guard: "The date of the payment is checked.", change: { fraud_date: "20 December 2026" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "RBI-OMBUDSMAN", version: 1, event: "bank_trouble", payer: "RBI Ombudsman", title: "A free complaint to the RBI Ombudsman", status: "verified", when,
    needs: [{ if: { fact: "bank_reply", in: ["none", "bad"] }, no: "The bank solved it." }, { if: { any: [{ fact: "bank_reply", is: "bad" }, { passed: { from: "bank_complaint_date", days: 30 } }] }, no: "The bank has 30 days to answer first." }],
    stops: [], doubts: [],
    amount: { kind: "text", say: "It is free, and you do not need a lawyer. The Ombudsman can order the bank to pay." },
    clocks: [{ who: "you", say: "Complain to the RBI Ombudsman", from: "bank_complaint_date", days: 120, soft: true }],
    papers: ["Your complaint to the bank and its date", "The bank's answer, if there was one", "The statement or letters that show the problem"],
    steps: ["Complain at cms.rbi.org.in. The site gives you a complaint number.", "Say what happened, what the rule says, and the amount you ask for.", "For help, call 14448. It is free."],
    tip: "You have 90 days after the bank's 30 days, or after its last answer if that is later.",
    source: { ...S.rbiOmb, para: "questions on when and how to complain" },
    example: { ...payment, bank_complaint_date: "10 November 2026", bank_reply: "none" }, expect: "likely",
    mistakes: [
      { did: "Went to the Ombudsman first", why: "The bank never listens.", harm: "The complaint is closed without a look.", guard: "Asks for the date of the complaint to the bank.", change: { bank_complaint_date: "10 December 2026" }, expect: { state: "ruled_out" } },
      { did: "Waited out the 30 days after the bank had said no", why: "Thirty days is the known rule.", harm: "Weeks are lost.", guard: "A bad answer opens the way at once.", change: { bank_complaint_date: "10 December 2026", bank_reply: "bad" }, expect: { state: "likely" } },
      { did: "Complained only on the phone", why: "The call centre said it was noted.", harm: "There is no date to show.", guard: "Asks for the date of the written complaint and says where to find it.", change: { bank_complaint_date: "not sure" }, expect: { state: "possible" } },
    ],
  },
];
