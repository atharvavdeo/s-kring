// Canada. The government pages refuse simple crawlers, so they were read through a page reader on
// 23 December 2026. The exact words read are in library/rules/ca/quotes.json.
import { FACTS as IN } from "../facts.js";
const yesno = (label, ask, find) => ({ type: "yesno", label, ask, find });
const date = (label, ask, find) => ({ type: "date", label, ask, find });
const yes = fact => ({ fact, is: true }), no = fact => ({ fact, is: false });
const any = (...c) => ({ any: c }), all = (...c) => ({ all: c });
const CA = "https://www.canada.ca/en/services/benefits/";
const src = (name, url, para, quote) => ({ name, url, file: "ca/quotes.json", para, quote, checked: "2026-12-23" });

export const FACTS = {
  death: IN.death, crash: IN.crash, hospital: IN.hospital, death_date: IN.death_date,
  quebec: yesno("Worked in Quebec", "Did they work mostly in Quebec?", "Quebec has its own plan, called the QPP."),
  relation: { type: "choice", label: "Who you are to them", ask: "Who are you to the person who died?", find: "Pick the closest one.", options: [
    { id: "spouse", label: "Husband, wife or common-law partner", words: ["wife", "husband", "spouse", "partner", "common-?law"] }, { id: "separated", label: "Married but separated", words: ["separated"] },
    { id: "child", label: "Son or daughter", words: ["son", "daughter"] }, { id: "other", label: "Someone else", words: ["parent", "mother", "father", "friend", "brother", "sister", "divorced"] } ] },
  partner_year: yesno("Married, or together for a year", "Were you married, or living together as a couple for at least a year?", "A lease, bills or tax returns can show this."),
  their_partner: yesno("They had a common-law partner", "Did they have a common-law partner when they died?"),
  cpp_paid: yesno("Paid into CPP long enough", "Did they pay into the Canada Pension Plan for at least 10 years, or at least a third of their working life?", "Pay stubs, or their CPP Statement of Contributions."),
  cpp_received: yesno("Was getting a CPP or QPP pension", "Had they ever received a CPP or QPP retirement or disability pension?", "Bank deposits marked Canada CPP."),
  survivor_exists: yesno("Someone can get the survivor's pension", "Did they leave a husband, wife or common-law partner who can get the survivor's pension?"),
  estate: yesno("There is a will or an estate", "Is there a will, or someone named by a court to handle the estate?"),
  executor: yesno("You handle the estate", "Are you the executor, or the person the court named?"),
  paid_funeral: yesno("You paid for the funeral", "Did you pay for the funeral, or are you responsible for its bill?"),
  young_child: yesno("A child who may qualify", "Did they leave a child who is under 18, or 18 to 25 and in school?"),
  your_age: { type: "int", label: "Your age", ask: "How old are you?", find: "Your ID.", min: 0, max: 120 },
  you_sick: yesno("You cannot work", "Are you unable to work because of illness or injury?"),
  last_day: date("Last day of work", "What was your last day of work?", "Your last pay stub or Record of Employment."),
  hours_600: yesno("600 insured hours", "Did you work at least 600 insured hours in the last 52 weeks, or since your last claim if that is shorter?", "Your Record of Employment shows insured hours."),
  pay_drop: yesno("Pay fell by more than 40%", "Has your weekly pay fallen by more than 40% for at least a week?"),
  self_employed: yesno("Self-employed", "Are you self-employed?"),
  lasting: yesno("Severe and long-lasting", "Will the illness stop you from doing any job, for a long time or for good?", "Ask your doctor."),
  you_quebec: yesno("You worked in Quebec", "Have you worked mostly in Quebec?", "Quebec has its own plan, called the QPP."),
  cpp_recent: yesno("Paid into CPP recently", "Did you pay into CPP in at least 4 of the last 6 years, or 3 of the last 6 with 25 years in all?", "Your CPP Statement of Contributions."),
  caring: yesno("You are caring for someone", "Are you away from work to care for someone who is critically ill, injured or near the end of life?"),
  care_kind: { type: "choice", label: "Who needs care", ask: "Who are you caring for?", find: "A doctor or nurse practitioner must certify this.", options: [{ id: "child", label: "A critically ill or injured child under 18", words: ["child", "son", "daughter", "baby"] }, { id: "adult", label: "A critically ill or injured adult", words: ["adult", "wife", "husband", "mother", "father", "parent"] }, { id: "end", label: "Someone near the end of life", words: ["end of life", "palliative", "dying"] }] },
  refused: { type: "choice", label: "A refusal", ask: "Has a claim been refused?", find: "The decision letter.", options: [{ id: "none", label: "No refusal", words: ["no", "none"] }, { id: "ei", label: "Yes, Employment Insurance", words: ["ei", "employment insurance"] }, { id: "cppd", label: "Yes, CPP disability", words: ["cpp"] }, { id: "insurer", label: "Yes, a life or health insurer", words: ["insurer", "insurance company"] }] },
  refusal_date: date("Date you got the refusal", "When did you get the refusal?", "The letter, or your My Service Canada Account."),
  insurer_final: yesno("Final letter from the insurer", "Has the insurer sent its final position letter, or left your complaint unanswered for 90 days?", "Look for the words 'final position'."),
  life_hint: yesno("Reason to think there was a policy", "Do you have something that suggests a life insurance policy existed?", "A premium in a bank statement, or a letter."),
  searched: yesno("You searched already", "Have you looked through their papers, bank statements and employer benefits?"),
  province: { type: "choice", label: "Where the crash was", ask: "Which province was the crash in?", find: "The police report.", options: [{ id: "bc", label: "British Columbia", words: ["bc", "vancouver"] }, { id: "on", label: "Ontario", words: ["toronto", "ottawa"] }, { id: "other", label: "Another province or territory", words: ["alberta", "quebec", "manitoba", "saskatchewan", "nova scotia", "new brunswick", "newfoundland", "other"] }] },
  crash_death: yesno("Someone died in the crash", "Did someone die in the crash?"),
};
const died = { death: "yes", death_date: "12 November 2026" }, ill = { hospital: "yes" };
const say = text => ({ kind: "text", say: text });
const quebecStop = { if: yes("quebec"), say: "Quebec has its own plan, the QPP. Apply to Retraite Québec. We have not checked its rules." };
const paidDoubt = { if: no("cpp_paid"), say: "They may not have paid in long enough. Work in another country can sometimes count, so ask Service Canada." };
const apply = ["Apply through My Service Canada Account, by post, or at a Service Canada office."];
const mistake = (did, why, harm, guard, change, expect) => ({ did, why, harm, guard, change, expect });

export const RULES = [
  { id: "CA-CPP-DEATH", version: 1, event: "death", payer: "Canada Pension Plan", title: "One-time death benefit", status: "verified", when: yes("death"),
    needs: [], stops: [quebecStop, { if: all(yes("estate"), no("executor"), no("paid_funeral"), { fact: "relation", in: ["child", "other"] }), say: "When there is an estate, the executor applies. Ask that person to do it." }],
    doubts: [paidDoubt, { if: all(yes("estate"), no("executor")), say: "The executor comes first. You can be paid only if the executor has not applied." }],
    amount: { kind: "dated", currency: "CAD", fact: "death_date", when: all(no("cpp_received"), no("survivor_exists")), yes: [{ from: "1966-01-01", value: 2500, say: "{amount}." }, { from: "2025-01-01", value: 5000, say: "{amount}: the basic CA$2,500 and a CA$2,500 top-up." }], no: [{ from: "1966-01-01", value: 2500, say: "{amount}." }] },
    clocks: [{ who: "you", say: "The executor should apply. After this, others may be paid instead, so act", from: "death_date", days: 60, soft: true }], papers: ["Form ISP1200", "Death certificate", "Their Social Insurance Number"], steps: [...apply, "Payment takes about 6 to 12 weeks."],
    source: src("Canada.ca page on the CPP death benefit", `${CA}publicpensions/cpp/cpp-death-benefit.html`, "Steps 1 to 5", "The executor should apply for the benefit within 60 days of the date of death."),
    example: { ...died, quebec: "no", relation: "child", cpp_paid: "yes", cpp_received: "no", survivor_exists: "no", estate: "yes", executor: "yes", paid_funeral: "yes" }, expect: "likely", amount_is: [5000, 5000],
    mistakes: [
      mistake("Expects CA$5,000 although a widow survives", "News stories said it doubled.", "The family budgets for money that will not come.", "The top-up needs both conditions.", { survivor_exists: "yes" }, { state: "likely", amount: [2500, 2500] }),
      mistake("Expects the top-up for a death in 2024", "The change is widely shared without its date.", "A wrong sum.", "The amount follows the date of death.", { death_date: "20 December 2024" }, { state: "likely", amount: [2500, 2500] }),
      mistake("Applies to CPP for someone who worked in Quebec", "The plans look the same.", "Weeks are lost.", "Stopped, and sent to Retraite Québec.", { quebec: "yes" }, { state: "ruled_out", says: "Retraite" }) ] },
  { id: "CA-CPP-SURVIVOR", version: 1, event: "death", payer: "Canada Pension Plan", title: "Monthly survivor's pension", status: "verified", when: yes("death"),
    needs: [{ if: { fact: "relation", in: ["spouse", "separated"] }, no: "This pension is for a husband, wife or common-law partner." }, { if: any({ fact: "relation", is: "separated" }, yes("partner_year")), no: "Common-law partners must have lived together for at least a year." }],
    stops: [quebecStop, { if: all({ fact: "relation", is: "separated" }, yes("their_partner")), say: "A separated husband or wife qualifies only if there was no common-law partner." }],
    doubts: [paidDoubt, { if: { fact: "relation", is: "separated" }, say: "If CPP credits were split after you separated, you may not qualify. Ask Service Canada." }],
    amount: { kind: "by_age", currency: "CAD", fact: "your_age", at: 65, below: { value: 803.54, say: "Up to {amount} a month in 2026." }, above: { value: 904.59, say: "Up to {amount} a month in 2026." } },
    clocks: [{ who: "you", say: "Apply soon. Back pay covers at most 12 months, so claim", from: "death_date", months: 11, soft: true }], papers: ["Death certificate", "Marriage certificate, or proof you lived together", "Both Social Insurance Numbers"], steps: [...apply, "Marrying again does not end this pension."],
    source: src("Canada.ca page on the survivor's pension", `${CA}publicpensions/cpp/cpp-survivor-pension.html`, "Eligibility; back payments", "The Canada Pension Plan can only make back payments for up to 12 months (11 months plus the month you apply)."),
    example: { ...died, quebec: "no", relation: "spouse", partner_year: "yes", cpp_paid: "yes", your_age: "58" }, expect: "likely", amount_is: [0, 803.54],
    mistakes: [
      mistake("Does not apply because they plan to remarry", "Older rules ended it.", "A pension for life is lost.", "The steps say remarriage does not end it.", {}, { state: "likely", says: "does not end" }),
      mistake("Separated for years and assumes nothing is due", "It feels over.", "A pension is missed.", "Shown as possible when there was no other partner.", { relation: "separated", their_partner: "no" }, { state: "possible", says: "split" }),
      mistake("Reads the top amount as their amount", "Websites show only the maximum.", "The payment is a shock.", "Always shown as 'up to'.", { your_age: "70" }, { state: "likely", amount: [0, 904.59] }) ] },
  { id: "CA-CPP-CHILD", version: 1, event: "death", payer: "Canada Pension Plan", title: "Monthly children's benefit", status: "verified", when: yes("death"),
    needs: [{ if: yes("young_child"), no: "There is no child under 18, or in school and under 25." }], stops: [quebecStop], doubts: [paidDoubt], amount: say("CA$307.81 a month for each child in 2026. A part-time student gets CA$153.91."),
    clocks: [{ who: "you", say: "Apply soon. Back pay covers at most 12 months, so claim", from: "death_date", months: 11, soft: true }], papers: ["Child's birth certificate", "Death certificate", "School declaration ISP-1402 for a student over 18"], steps: [...apply, "A student must send the school form again every year."],
    source: src("Canada.ca page on the children's benefit", `${CA}publicpensions/cpp/cpp-childrens-benefit.html`, "Eligibility; amounts", "Student aged 18 to 25"),
    example: { ...died, quebec: "no", young_child: "yes", cpp_paid: "yes" }, expect: "likely",
    mistakes: [
      mistake("Stops at 18", "Most child benefits do.", "Up to seven years of payments are missed.", "The question names students up to 25.", {}, { state: "likely", says: "over 18" }),
      mistake("Waits 14 months", "Nobody mentioned back pay limits.", "Months are lost.", "The date is shown as passed, and the claim stays open.", { death_date: "10 October 2025" }, { state: "likely", says: "10 September 2026" }) ] },
  { id: "CA-EI-SICK", version: 1, event: "hospital", payer: "Employment Insurance", title: "Sickness benefits for up to 26 weeks", status: "verified", when: any(yes("hospital"), yes("crash")),
    needs: [{ if: yes("you_sick"), no: "You are able to work." }, { if: yes("hours_600"), no: "You need 600 insured hours." }, { if: yes("pay_drop"), no: "Your pay must have fallen by more than 40%." }], stops: [],
    doubts: [{ if: yes("self_employed"), say: "Self-employed people must have signed up for EI at least 12 months before." }, { if: { passed: { from: "last_day", days: 28 } }, say: "More than four weeks have passed since your last day. Apply now, and explain the delay." }],
    amount: { kind: "upto", value: 729, currency: "CAD", say: "{amount} a week in 2026. It is 55% of your earnings up to that limit." }, clocks: [{ who: "you", say: "Apply for sickness benefits", from: "last_day", days: 28 }], papers: ["Medical certificate", "Record of Employment"], steps: ["Apply online even if the certificate or Record of Employment is not ready.", "The first week is not paid."],
    source: src("Canada.ca pages on EI sickness benefits", `${CA}ei/ei-sickness/apply.html`, "Apply; qualify; how much", "If you apply more than 4 weeks after your last day of work, you may lose benefits."),
    example: { ...ill, you_sick: "yes", hours_600: "yes", pay_drop: "yes", self_employed: "no", last_day: "10 December 2026" }, expect: "likely", amount_is: [0, 729],
    mistakes: [
      mistake("Waits for the employer's paper before applying", "The form asks for it.", "Benefits are lost after four weeks.", "The step says apply without it.", {}, { state: "likely", says: "is not ready" }),
      mistake("Applies six weeks late and gives up", "The page says you may lose benefits.", "Money that could still be paid is lost.", "Shown as possible, not ruled out.", { last_day: "5 November 2026" }, { state: "possible", says: "explain the delay" }) ] },
  { id: "CA-EI-CARE", version: 1, event: "hospital", payer: "Employment Insurance", title: "Benefits while you care for someone", status: "verified", when: any(yes("hospital"), yes("crash")),
    needs: [{ if: yes("caring"), no: "You are not away from work to give care." }, { if: yes("hours_600"), no: "You need 600 insured hours." }, { if: yes("pay_drop"), no: "Your pay must have fallen by more than 40%." }], stops: [], doubts: [{ if: yes("self_employed"), say: "Self-employed people must have signed up for EI at least 12 months before." }],
    amount: { kind: "by_choice_text", fact: "care_kind", values: { child: "Up to CA$729 a week in 2026, for up to 35 weeks.", adult: "Up to CA$729 a week in 2026, for up to 15 weeks.", end: "Up to CA$729 a week in 2026, for up to 26 weeks." } }, clocks: [], papers: ["Medical certificate from a doctor or nurse practitioner", "Record of Employment"], steps: ["Apply online as soon as you stop work.", "Family members can share the weeks."],
    source: src("Canada.ca pages on EI caregiving benefits", `${CA}ei/caregiving.html`, "Maximum weeks payable", "up to 35 weeks"),
    example: { ...ill, caring: "yes", hours_600: "yes", pay_drop: "yes", self_employed: "no", care_kind: "child" }, expect: "likely",
    mistakes: [
      mistake("Two parents think only one can claim", "The form has one name.", "Weeks are left unused.", "The step says the weeks can be shared.", {}, { state: "likely", says: "share" }),
      mistake("Expects 35 weeks for a parent", "The longest number is the one people remember.", "Unpaid leave they did not plan for.", "The weeks follow who needs the care.", { care_kind: "adult" }, { state: "likely", says: "15 weeks" }) ] },
  { id: "CA-CPP-DISABILITY", version: 1, event: "hospital", payer: "Canada Pension Plan", title: "Monthly disability benefit", status: "verified", when: any(yes("hospital"), yes("crash")),
    needs: [{ if: yes("you_sick"), no: "You are able to work." }, { if: yes("lasting"), no: "It must stop you from doing any job, for a long time. For a shorter illness, look at EI sickness benefits." }, { if: { fact: "your_age", atLeast: 18 }, no: "You must be 18 or older." }, { if: { fact: "your_age", below: 65 }, no: "You must be under 65." }],
    stops: [{ if: yes("you_quebec"), say: "People who worked in Quebec apply to the QPP through Retraite Québec. We have not checked its rules." }], doubts: [{ if: no("cpp_recent"), say: "You may not have paid in recently enough. If you did when the disability began, you may still qualify." }, { if: yes("lasting"), say: "Service Canada decides if the illness is severe and long-lasting." }],
    amount: { kind: "upto", value: 1741.2, currency: "CAD", say: "{amount} a month in 2026." }, clocks: [], papers: ["Application form", "Medical report from your doctor"], steps: [...apply, "Apply soon. Back pay covers at most 11 months.", "A terminal illness is handled in about 5 days, so say so."],
    source: src("Canada.ca pages on CPP disability", `${CA}publicpensions/cpp-disability-benefit/eligibility.html`, "Eligibility; amounts", "You must be between 18 and 65 years old."),
    example: { ...ill, you_sick: "yes", lasting: "yes", your_age: "50", cpp_recent: "yes", you_quebec: "no" }, expect: "possible", amount_is: [0, 1741.2],
    mistakes: [
      mistake("Applies because they cannot do their own job", "Private insurance uses that test.", "A long wait, then a refusal.", "The question says any job.", { lasting: "no" }, { state: "ruled_out", says: "any job" }),
      mistake("Is 66 and applies", "The illness is real.", "A wasted application.", "Ruled out by age.", { your_age: "66" }, { state: "ruled_out", says: "under 65" }) ] },
  { id: "CA-BC-DEATH", version: 1, event: "crash", payer: "ICBC", title: "British Columbia crash death benefits", status: "verified", when: yes("crash"),
    needs: [{ if: { fact: "province", is: "bc" }, no: "This rule is for British Columbia." }, { if: yes("crash_death"), no: "This rule is for a death in the crash. ICBC also pays for injuries, so report the crash." }], stops: [], doubts: [{ if: yes("crash_death"), say: "The lump sum depends on age, income and family. ICBC works it out. Its page gives no last date, so report the crash now." }],
    amount: say("Funeral costs up to CA$10,839, and up to CA$4,533 for grief counselling for each close relative. There is also a lump sum."), clocks: [], papers: ["Receipts for the funeral", "Death certificate"], steps: ["Report the crash to ICBC and ask for a recovery specialist.", "Keep every receipt."],
    source: src("ICBC page on a death in a crash", "https://www.icbc.com/claims/injury/if-the-crash-resulted-in-a-death", "Funeral; counselling", "funeral expenses are covered under Enhanced Care up to $10,839."),
    example: { crash: "yes", province: "bc", crash_death: "yes" }, expect: "possible",
    mistakes: [
      mistake("Waits to find out who was at fault", "That is how courts work.", "The family pays the funeral alone.", "No question about fault.", {}, { state: "possible", says: "report the crash" }),
      mistake("Throws away funeral receipts", "The insurer will know the cost.", "Costs cannot be repaid.", "The step says keep every receipt.", {}, { state: "possible", says: "receipt" }) ] },
  { id: "CA-CAR-OTHER", version: 1, event: "crash", payer: "Car insurer", title: "Accident benefits from the car insurer", status: "unverified", when: yes("crash"),
    needs: [{ if: { fact: "province", in: ["on", "other"] }, no: "British Columbia has its own rule here." }], stops: [], doubts: [{ if: { fact: "province", is: "on" }, say: "Ontario made most accident benefits optional from 1 July 2026. We could not open the law itself, so read your policy." }, { if: { fact: "province", is: "other" }, say: "Each province has its own rules, and we have not checked this one." }],
    amount: { kind: "blocked" }, clocks: [], papers: ["The policy", "The police report"], steps: ["Tell your insurer today. Limits can be days.", "Ask for the accident benefits forms."], source: null,
    example: { crash: "yes", province: "Ontario" }, expect: "possible",
    mistakes: [
      mistake("Relies on Ontario amounts from before July 2026", "Old pages rank first.", "Benefits they no longer have.", "No amount is shown, and the change is named.", {}, { state: "possible", says: "optional" }),
      mistake("Does not say which province", "It seems obvious to them.", "The wrong rule would be used.", "Asks first.", { province: null }, { state: "need_fact", ask: "province" }) ] },
  { id: "CA-LIFE-SEARCH", version: 1, event: "death", payer: "Life insurers, through OLHI", title: "Search for a lost life insurance policy", status: "verified", when: yes("death"),
    needs: [{ if: yes("life_hint"), no: "The search needs something that suggests a policy existed." }, { if: yes("searched"), no: "Look through their papers, bank statements and work benefits first." }, { if: { passed: { from: "death_date", months: 3 } }, no: "The search opens three months after the death." }], stops: [{ if: { passed: { from: "death_date", months: 24 } }, say: "The search closes two years after the death. Ask each insurer yourself." }],
    doubts: [{ if: yes("life_hint"), say: "There may be nothing to find. You hear back only if a policy is found." }], amount: say("Whatever the policy pays."), clocks: [{ who: "you", say: "Ask for the search", from: "death_date", months: 24 }], papers: ["Death certificate", "What suggests there was a policy"], steps: ["Fill in the search request on olhi-oap.ca."],
    source: src("OmbudService for Life and Health Insurance", "https://olhi-oap.ca/en/search-for-a-policy/search-for-a-policy-of-a-deceased-person/", "Conditions", "the death must have occurred more than 3 months but less than 2 years ago."),
    example: { death: "yes", death_date: "1 July 2026", life_hint: "yes", searched: "yes" }, expect: "possible",
    mistakes: [
      mistake("Asks in the first month", "They want to be quick.", "The request is sent back.", "Says when the search opens.", { death_date: "12 November 2026" }, { state: "ruled_out", says: "three months" }),
      mistake("Takes silence as an answer in progress", "Most offices reply.", "They wait for a letter that never comes.", "Says you hear back only if something is found.", {}, { state: "possible", says: "only if a policy is found" }) ] },
  { id: "CA-REFUSED", version: 1, event: "any", payer: "Service Canada", title: "Ask for a refused benefit to be looked at again", status: "verified", when: any(yes("death"), yes("crash"), yes("hospital")),
    needs: [{ if: { fact: "refused", in: ["ei", "cppd"] }, no: "No EI or CPP disability claim was refused." }], stops: [],
    doubts: [{ if: any(all({ fact: "refused", is: "ei" }, { passed: { from: "refusal_date", days: 30 } }), all({ fact: "refused", is: "cppd" }, { passed: { from: "refusal_date", days: 90 } })), say: "The time to ask has passed. Send the request anyway and explain why it is late." }],
    amount: say("The refused benefit, if the decision changes."), clocks: [{ who: "you", say: "Ask for a new decision", from: "refusal_date", days: 30, only: { fact: "refused", is: "ei" } }, { who: "you", say: "Ask for a new decision", from: "refusal_date", days: 90, only: { fact: "refused", is: "cppd" } }], papers: ["The decision letter", "New medical papers"], steps: ["Send a request for reconsideration to Service Canada. It is free."],
    source: src("Canada.ca page on what happens after you apply for EI", `${CA}ei/ei-sickness/after-applying.html`, "Reconsideration; for CPP disability see its own page", "You must submit a request for reconsideration within 30 days after the day the decision was communicated to you."),
    example: { ...ill, refused: "ei", refusal_date: "10 December 2026" }, expect: "likely",
    mistakes: [
      mistake("Uses the 90 days of CPP for an EI refusal", "Both letters come from Service Canada.", "The EI limit of 30 days is missed.", "Each kind has its own last day.", {}, { state: "likely", says: "9 January 2027" }),
      mistake("Thinks a CPP refusal must be answered in 30 days and gives up", "They read the EI page.", "A right is lost.", "Shows 90 days for CPP disability.", { refused: "cppd", refusal_date: "1 November 2026" }, { state: "likely", says: "30 January 2027" }) ] },
  { id: "CA-OLHI", version: 1, event: "any", payer: "OmbudService for Life and Health Insurance", title: "Free outside look at an insurer's refusal", status: "verified", when: any(yes("death"), yes("crash"), yes("hospital")),
    needs: [{ if: { fact: "refused", is: "insurer" }, no: "No life or health insurer has refused a claim." }, { if: yes("insurer_final"), no: "Complain to the insurer first. Come back after its final letter, or after 90 days with no answer." }], stops: [], doubts: [],
    amount: say("No fee. OLHI looks at the complaint and can suggest a settlement."), clocks: [], papers: ["The insurer's final position letter", "The policy"], steps: ["Send the complaint through olhi-oap.ca soon. It can decline old cases."],
    source: src("OmbudService for Life and Health Insurance", "https://olhi-oap.ca/en/complaints/", "Complaints", "You can then contact OLHI if the insurer has not responded within 90 days or if you are not satisfied with its final position."),
    example: { ...ill, refused: "insurer", insurer_final: "yes" }, expect: "likely",
    mistakes: [
      mistake("Goes to OLHI straight after the first refusal", "They have had enough of the insurer.", "OLHI sends them back.", "Ruled out until the final letter or 90 days.", { insurer_final: "no" }, { state: "ruled_out", says: "90 days" }),
      mistake("Pays a firm to write the complaint", "It looks legal.", "Money spent for a free service.", "The result says there is no fee.", {}, { state: "likely", says: "No fee" }) ] },
];
