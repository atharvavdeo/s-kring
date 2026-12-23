// What a job leaves behind: provident fund, EPFO pension, gratuity, ESIC and compensation for work accidents.
import { SOURCES as S } from "./sources.js";
const yes = fact => ({ fact, is: true }), no = fact => ({ fact, is: false });
const died = { death: "yes", death_date: "12 November 2026", death_cause: "natural" };
const NEW_PF_LAW = "2026-06-29", LABOUR_CODE = "2025-11-21";
const charged = { if: { fact: "death_cause", is: "murder" }, say: "Payment waits for anyone who is charged with the murder." };
const olderPf = { if: { fact: "death_date", before: NEW_PF_LAW }, say: "The death was before 29 June 2026, under the older scheme, which we have not read. The money can still be claimed, but the amount or the order of payment may differ." };
const pfClock = { who: "payer", say: "EPFO must pay a complete claim, or say in writing what is missing", from: "pf_claim_date", days: 20 };
const pfMember = { if: yes("pf_member"), no: "There was no PF account." };
const pensioner = { if: yes("pension_ok"), no: "None of the PF went into the pension fund, so there is no EPFO pension. This is common for people who joined on higher pay." };
const shortService = { if: { all: [no("in_job_at_death"), no("pension_10_years")] }, say: "They had left the job with under 10 years of service. A smaller pension is due if the death came within 36 months of the last contribution. After that it is a one-time payment. Ask EPFO which applies." };
const pensionTip = "If EPFO is late without good reason, the scheme allows interest at 12% a year.";
const pension = { ...died, pf_member: "yes", pension_ok: "yes", in_job_at_death: "yes" };
const esicMember = { if: yes("esic"), no: "ESI was not cut from the salary." };
const fromWork = { if: yes("work_accident"), no: "It was not caused by work." };
const living = { if: yes("death"), say: "This one is for a worker who is recovering. See the results for the family instead." };
const hurt = { any: [yes("hospital"), { all: [yes("crash"), { fact: "injury", in: ["simple", "grievous"] }] }] };
const injured = { hospital: "yes", death: "no", work_accident: "yes", off_work: "long" };

export const WORK_RULES = [
  {
    id: "PF-BALANCE", version: 1, event: "death", payer: "EPFO", title: "The provident fund balance", status: "verified",
    when: yes("death"), needs: [pfMember], stops: [], doubts: [olderPf, charged],
    amount: { kind: "text", say: "The whole balance, including the employer's share. The PF passbook shows it." },
    clocks: [pfClock],
    papers: ["EPFO claim form for a member's death", "Death certificate", "Claimant's identity and bank details", "Proof of relationship, if there was no nomination"],
    steps: ["Check the EPFO member site for a nominee. The nominee is paid first.", "With no nominee, the family shares it equally: husband or wife, young sons, unmarried daughters who depended on the member, dependent parents.", "If nobody was named online, the employer must collect your claim and forward it within 5 days."],
    tip: "If EPFO is late without good reason, the scheme allows interest at 12% a year.",
    source: { ...S.epf26, para: "50, 52, 54" },
    example: { ...died, pf_member: "yes" }, expect: "likely",
    mistakes: [
      { did: "Waited for the employer to send the money", why: "The PF was cut from salary, so it feels like the employer holds it.", harm: "Months pass and no claim is made.", guard: "Names EPFO as the payer and says the employer only forwards the claim.", change: {}, expect: { state: "likely", says: "forward it within 5 days" } },
      { did: "Dropped it because the death was under the old scheme", why: "News said the 1952 scheme had ended.", harm: "The whole balance is left behind.", guard: "Kept as possible, and says it can still be claimed.", change: { death_date: "10 March 2026" }, expect: { state: "possible", says: "can still be claimed" } },
      { did: "Did not know there was a PF account", why: "Many people never mention it at home.", harm: "The balance, the insurance and the pension are all missed.", guard: "Says to look for a UAN on a salary slip or messages from EPFO.", change: { pf_member: "don't know" }, expect: { state: "possible", says: "UAN" } },
    ],
  },
  {
    id: "PENSION-SPOUSE", version: 1, event: "death", payer: "EPFO", title: "Monthly family pension for the husband or wife", status: "verified",
    when: yes("death"), needs: [pfMember, pensioner, { if: yes("spouse_alive"), no: "There is no husband or wife." }], stops: [], doubts: [shortService, olderPf, charged],
    amount: { kind: "text", say: "At least ₹1,000 a month, for life or until remarriage. EPFO works out the exact pension from wages and years of service." },
    clocks: [pfClock],
    papers: ["EPFO claim form for the monthly pension", "Death certificate", "Marriage proof or a joint photograph", "Aadhaar and bank details of the husband or wife, and of each child under 25"],
    steps: ["Claim this together with the PF balance and the insurance (EDLI). They are three separate payments.", "Add every child under 25 to the same claim."],
    tip: pensionTip,
    source: { ...S.eps26, para: "12(12), 15(1), 15(2), 17, 35" },
    example: { ...pension, spouse_alive: "yes" }, expect: "likely",
    mistakes: [
      { did: "Believed 10 years of work are needed", why: "That is the rule for the worker's own pension.", harm: "A pension for life is never claimed.", guard: "For a death in the job, one month of contributions is enough, so years of service are not asked.", change: {}, expect: { state: "likely" } },
      { did: "Withdrew the PF balance and thought that was everything", why: "The office handed over one form.", harm: "The monthly pension is missed for life.", guard: "It is its own result, and the steps say there are three payments.", change: {}, expect: { state: "likely", says: "three separate payments" } },
      { did: "Assumed it does not apply because the member had left the job", why: "Other PF benefits do need a current job.", harm: "A pension is lost when service was long enough.", guard: "Ten years of service, or a pension already running, is enough.", change: { in_job_at_death: "no", pension_10_years: "yes" }, expect: { state: "likely" } },
      { did: "Left with under 10 years and gave up", why: "The office says there is no pension.", harm: "A smaller pension or a one-time payment is missed.", guard: "Shown as possible, with the 36-month test.", change: { in_job_at_death: "no", pension_10_years: "no" }, expect: { state: "possible", says: "36 months" } },
      { did: "Assumed every PF member has the pension", why: "PF and pension are spoken of as one.", harm: "False hope.", guard: "Asks for the pension column in the passbook first.", change: { pension_ok: "no" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "PENSION-CHILD", version: 1, event: "death", payer: "EPFO", title: "Monthly family pension for children", status: "verified",
    when: yes("death"), needs: [pfMember, pensioner, { if: yes("young_child"), no: "There is no child under 25, or with a permanent disability." }], stops: [], doubts: [shortService, olderPf, charged],
    amount: { kind: "by_yesno_text", fact: "spouse_alive",
      yes: "For each child, a quarter of the husband's or wife's pension and at least ₹250 a month, on top of that pension. Two children are paid at a time.",
      no: "For each child, three quarters of what a husband or wife would have had, and at least ₹750 a month. Two children are paid at a time." },
    clocks: [pfClock],
    papers: ["EPFO claim form for the monthly pension", "Death certificate", "Each child's birth certificate and bank details", "Disability certificate, if it applies"],
    steps: ["List every child, including adopted children. When the eldest turns 25, the next child takes the place.", "If the husband or wife later dies or remarries, ask EPFO to change to the higher rate."],
    tip: pensionTip,
    source: { ...S.eps26, para: "2(1)(e), 15(3), 15(4)" },
    example: { ...pension, young_child: "yes", spouse_alive: "yes" }, expect: "likely",
    mistakes: [
      { did: "Listed only the eldest child", why: "One form, one child.", harm: "The second child's pension is lost.", guard: "The steps say to list every child, and the amount says two at a time.", change: {}, expect: { state: "likely", says: "Two children are paid at a time" } },
      { did: "Thought it stops at 18", why: "Most benefits for children do.", harm: "Up to seven years of pension are missed.", guard: "The question says under 25.", change: { young_child: "yes" }, expect: { state: "likely" } },
      { did: "Used the lower rate for children with no living parent", why: "The lower rate is the one people quote.", harm: "Orphans get a third of what is due.", guard: "The rate turns on whether a husband or wife is alive.", change: { spouse_alive: "no" }, expect: { state: "likely", says: "₹750" } },
    ],
  },
  {
    id: "PENSION-PARENT", version: 1, event: "death", payer: "EPFO", title: "Monthly pension for a nominee or dependent parent", status: "verified",
    when: yes("death"),
    needs: [pfMember, pensioner, { if: no("spouse_alive"), no: "The husband or wife is paid instead." }, { if: no("young_child"), no: "The children are paid instead." }, { if: yes("pension_nominee"), no: "Nobody was named and no parent depended on them." }],
    stops: [{ if: yes("pension_started"), say: "The scheme gives this only when the member's own pension had not started." }], doubts: [shortService, olderPf, charged],
    amount: { kind: "text", say: "A monthly pension equal to what a husband or wife would have had. EPFO works out the amount. It is not clear from the scheme whether the ₹1,000 minimum applies here." },
    clocks: [pfClock],
    papers: ["EPFO claim form for the monthly pension", "Death certificate", "The e-nomination, or proof that the parent depended on the member", "Claimant's identity and bank details"],
    steps: ["Check whether the member named someone on the EPFO site. Marriage cancels an earlier nomination.", "With no nomination, the dependent father is paid, then the mother after him."],
    tip: pensionTip,
    source: { ...S.eps26, para: "15(5)" },
    example: { ...pension, spouse_alive: "no", young_child: "no", pension_nominee: "yes", pension_started: "no" }, expect: "likely",
    mistakes: [
      { did: "Assumed parents of an unmarried worker get nothing", why: "It is called a widow pension.", harm: "Elderly parents lose a pension for life.", guard: "Has its own result for a nominee or a dependent parent.", change: {}, expect: { state: "likely" } },
      { did: "Claimed as the nominee from before the marriage", why: "The old nomination still shows on the site.", harm: "The claim is refused, after a family quarrel.", guard: "Ruled out while a husband or wife is alive.", change: { spouse_alive: "yes" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "GRATUITY", version: 1, event: "death", payer: "Employer", title: "Gratuity from the employer", status: "verified",
    when: yes("death"),
    needs: [{ if: yes("in_job_at_death"), no: "They had already left the job. Gratuity from an earlier job was due when it ended. Ask that employer if it was never paid." }, { if: yes("work_covered"), no: "The law covers shops and offices with 10 or more workers. Check the appointment letter for a promise of gratuity." }],
    stops: [{ if: yes("govt_job"), say: "Government staff have their own gratuity and family pension rules, which are not in this tool yet. Ask the department's pay office." }],
    doubts: [{ if: { fact: "death_date", before: LABOUR_CODE }, say: "The death was before 21 November 2025, so the older gratuity law applies. We have not read it." }],
    amount: { kind: "gratuity" },
    clocks: [{ who: "payer", say: "The employer must pay", from: "death_date", days: 30 }, { who: "you", soft: true, say: "Best for a nominee to apply", from: "death_date", days: 30 }, { who: "you", soft: true, say: "Best for a legal heir to apply", from: "death_date", months: 12 }],
    papers: ["Form IV, or a plain letter with the same details", "Death certificate", "Nominee's or heir's identity and bank details", "Last salary slip and joining letter"],
    steps: ["Send the form to the employer by speed post or email, and keep proof.", "The employer has 15 days to accept or refuse in writing.", "If it refuses or stays silent, apply to the labour authority in Form VI within 180 days."],
    tip: "The employer must work this out and pay even if nobody applies, and owes interest when it is late. A late application is not invalid.",
    source: { ...S.code, para: "53, 56 and the First Schedule; time limits from rule 33 of the 2026 Rules" },
    example: { ...died, in_job_at_death: "yes", work_covered: "yes", govt_job: "no", last_wage: "26,000", job_time: "4 years" }, expect: "likely", amount_is: [60000, 60000],
    mistakes: [
      { did: "Believed five years of work are needed", why: "That is the rule for someone who resigns.", harm: "The family of a newer worker claims nothing.", guard: "The five years do not apply to a death, so a shorter time still gives an amount.", change: { job_time: "2 years" }, expect: { state: "likely", amount: [30000, 30000] } },
      { did: "Used take-home pay", why: "It is the number people know.", harm: "The amount is wrong.", guard: "The question asks for basic pay plus dearness allowance.", change: { last_wage: "13,000" }, expect: { state: "likely", amount: [30000, 30000] } },
      { did: "Gave up after 30 days", why: "The form says 30 days.", harm: "A valid claim is never made.", guard: "Shown as 'best to', and the tip says a late application is not invalid.", change: { death_date: "1 October 2026" }, expect: { state: "likely", says: "not invalid" } },
      { did: "Applied for a government employee", why: "Every worker seems to be covered.", harm: "The wrong office gets the form.", guard: "Ruled out, and points to the department's pay office.", change: { govt_job: "yes" }, expect: { state: "ruled_out", says: "pay office" } },
      { did: "Typed 4 for the time in the job", why: "Years feel obvious.", harm: "4 months and 4 years differ twelve times.", guard: "Asks which unit it is.", change: { job_time: "4" }, expect: { state: "likely", problem: { fact: "job_time", status: "choose" } } },
    ],
  },
  {
    id: "ESIC-FUNERAL", version: 1, event: "death", payer: "ESIC", title: "ESIC funeral payment of ₹20,000", status: "verified",
    when: yes("death"), needs: [esicMember], stops: [],
    doubts: [{ if: { fact: "death_date", before: "2026-05-08" }, say: "The death was before 8 May 2026. Older pages give ₹15,000 for that time." }],
    amount: { kind: "fixed", value: 20000 },
    clocks: [{ who: "you", say: "Claim from the ESIC branch", from: "death_date", months: 3 }],
    papers: ["ESIC funeral claim form", "Death certificate", "ESI number or card", "Claimant's identity and bank details", "Funeral bills, if you are not family"],
    steps: ["Go to the ESIC branch office named on the ESI card.", "The eldest family member claims. If the worker had no family or lived apart, whoever paid for the funeral claims."],
    tip: "The cause of death does not matter. After three months, ask the branch for extra time. It can allow it.",
    source: { ...S.ssRules, para: "21; and section 32(1)(f) of the Code" },
    example: { ...died, esic: "yes" }, expect: "likely", amount_is: [20000, 20000],
    mistakes: [
      { did: "Thought ESI is only for treatment", why: "The card is only used at the clinic.", harm: "₹20,000 is missed when cash is short.", guard: "Shown for every worker who had ESI cut from pay.", change: {}, expect: { state: "likely", amount: [20000, 20000] } },
      { did: "Thought it is only for accidents at work", why: "Other ESIC payments are.", harm: "Families after an illness do not ask.", guard: "The tip says the cause of death does not matter.", change: { death_cause: "accident", work_accident: "no" }, expect: { state: "likely", says: "cause of death does not matter" } },
      { did: "Asked for ₹15,000", why: "Most pages still show the old figure.", harm: "The family asks for less than is due.", guard: "Uses the rule in force from 8 May 2026, and marks older deaths as unsure.", change: { death_date: "1 April 2026" }, expect: { state: "possible", says: "₹15,000" } },
    ],
  },
  {
    id: "ESIC-DEPENDANTS", version: 1, event: "death", payer: "ESIC", title: "ESIC monthly payment to the family after a work accident", status: "verified",
    when: yes("death"), needs: [esicMember, fromWork], stops: [],
    doubts: [{ if: { fact: "death_date", before: "2026-05-08" }, say: "The death was before the 2026 Rules began, and we have not read the older ones." }],
    amount: { kind: "text", say: "90% of the average daily wage in total, paid monthly. A widow gets three fifths of that. Each child and a widowed mother get two fifths. All shares are cut in proportion if they pass the total." },
    clocks: [],
    papers: ["ESIC claim form for dependants' benefit", "Death certificate and post-mortem report", "The employer's accident report", "Proof of each person's age and relationship"],
    steps: ["Ask the employer for a copy of the accident report it gave ESIC.", "Claim at the ESIC branch office, and list every dependant."],
    tip: "With ESIC cover, this replaces compensation from the employer. You cannot take both.",
    source: { ...S.ssRules, para: "22(6), 22(7); and section 32(1)(d) of the Code" },
    example: { ...died, death_cause: "accident", esic: "yes", work_accident: "yes" }, expect: "likely",
    mistakes: [
      { did: "Accepted a cash settlement from the employer instead", why: "The employer offers it quickly.", harm: "A monthly payment, for life to a widow, may be given up.", guard: "Shown as ESIC's duty, with the shares spelled out.", change: {}, expect: { state: "likely", says: "three fifths" } },
      { did: "Reported a death at home from illness as a work death", why: "Long hours feel like the cause.", harm: "The claim fails.", guard: "Asks whether work caused it, and rules it out if not.", change: { work_accident: "no" }, expect: { state: "ruled_out" } },
    ],
  },
  {
    id: "WORK-DEATH", version: 1, event: "death", payer: "Employer", title: "Employer's compensation for a death caused by work", status: "partly",
    when: yes("death"), needs: [fromWork, { if: no("esic"), no: "ESIC pays instead of the employer. See the ESIC result." }], stops: [],
    doubts: [{ if: { fact: "death_date", before: LABOUR_CODE }, say: "The death was before 21 November 2025, so the older compensation law applies." }],
    amount: { kind: "work_death" },
    clocks: [{ who: "you", say: "File the claim with the labour authority", from: "death_date", months: 24 }],
    papers: ["Death certificate and post-mortem report", "Police report", "Salary slips or proof of wages", "Proof of age and of relationship", "Copies of every message to the employer about the accident"],
    steps: ["Write to the employer about the accident now, and keep a copy.", "The employer must deposit the money with the labour authority, not settle it privately with you.", "Ask for the separate funeral payment too. The law sets it at ₹15,000 or more."],
    tip: "Do not start a civil case for the same accident before you get advice. The law does not allow both. A road crash at work may also open a tribunal claim, and you may have to choose.",
    source: { ...S.code, para: "74, 76, 77, 82 and the Sixth Schedule" },
    example: { ...died, death_cause: "accident", work_accident: "yes", esic: "no", last_wage: "20,000", age_at_death: "35" }, expect: "possible", amount_is: [1477950, 1970600],
    mistakes: [
      { did: "Signed a private settlement", why: "The employer wants it closed.", harm: "The sum is often far below the formula.", guard: "Shows the formula's range and says the money goes through the labour authority.", change: {}, expect: { state: "possible", says: "not settle it privately" } },
      { did: "Waited years for the police case to end", why: "It feels like one matter.", harm: "The two-year limit passes.", guard: "Shows the last date, counted from the death.", change: { death_date: "1 December 2025" }, expect: { state: "possible", says: "2027-12-01" } },
      { did: "Thought contract and daily workers are not covered", why: "They have no appointment letter.", harm: "The poorest families do not claim.", guard: "Never asks for permanent staff status. It asks for proof of wages.", change: { last_wage: "12,000" }, expect: { state: "possible", amount: [1182360, 1182360] } },
    ],
  },
  {
    id: "ESIC-SICK", version: 1, event: "hospital", payer: "ESIC", title: "ESIC pay while off sick", status: "verified",
    when: yes("hospital"), needs: [esicMember, { if: yes("esic_days"), no: "Fewer than 78 days of ESI were paid in the period that counts. Newer workers need only half the days, so ask the branch." }],
    stops: [living, { if: yes("work_accident"), say: "An injury from work is paid at a higher rate. See that result." }], doubts: [],
    amount: { kind: "text", say: "70% of the average daily wage for each certified day, up to 91 days in a year. The first two days are not paid. For the long illnesses on ESIC's list it is 80%, for up to 730 days." },
    clocks: [],
    papers: ["Medical certificate from the ESI doctor", "ESI number or card", "Bank details"],
    steps: ["Ask the ESI clinic or hospital for the certificate on the first visit.", "Give it to the ESIC branch office, or claim on the ESIC site."],
    tip: "Treatment at an ESI hospital is separate and free for members. Ask about both.",
    source: { ...S.ssRules, para: "22(1), 22(2)" },
    example: { hospital: "yes", death: "no", esic: "yes", esic_days: "yes", work_accident: "no" }, expect: "likely",
    mistakes: [
      { did: "Went to a private hospital and got no ESI certificate", why: "It was closer.", harm: "Without the certificate no day is paid.", guard: "The first paper and the first step are the certificate.", change: {}, expect: { state: "likely", says: "certificate" } },
      { did: "Claimed this for an accident at work", why: "Both are called ESIC leave.", harm: "70% is paid instead of 90%.", guard: "Ruled out here, and points to the higher rate.", change: { work_accident: "yes" }, expect: { state: "ruled_out", says: "higher rate" } },
      { did: "Joined recently and assumed there is no cover", why: "78 days sounds final.", harm: "A valid claim is dropped.", guard: "The reason says newer workers need only half the days.", change: { esic_days: "no" }, expect: { state: "ruled_out", says: "half the days" } },
    ],
  },
  {
    id: "ESIC-INJURY", version: 1, event: "hospital", payer: "ESIC", title: "ESIC pay after a work injury", status: "verified",
    when: hurt, needs: [esicMember, fromWork, { if: { fact: "off_work", in: ["long", "forever"] }, no: "It is paid only for injuries that last more than three days." }], stops: [living], doubts: [],
    amount: { kind: "by_choice_text", fact: "off_work", values: {
      long: "90% of the average daily wage for each day off work, not counting the day of the accident.",
      forever: "90% of the average daily wage for a total loss of earning power, paid for life. For a part loss, a share of that, set by a medical board." } },
    clocks: [],
    papers: ["The employer's accident report", "Medical certificate from the ESI doctor", "ESI number or card", "Bank details"],
    steps: ["Make sure the employer records the accident and reports it to ESIC now.", "If a medical board's decision looks wrong, appeal within 90 days of getting it."],
    tip: "There is no minimum number of ESI days for a work injury.",
    source: { ...S.ssRules, para: "22(5), 23" },
    example: { ...injured, esic: "yes" }, expect: "likely",
    mistakes: [
      { did: "Agreed not to report the accident", why: "The employer promised to pay the bills.", harm: "There is no proof when the injury turns out to be lasting.", guard: "The first step is to get the accident recorded.", change: {}, expect: { state: "likely", says: "records the accident" } },
      { did: "Did not claim because they had just joined", why: "Other ESIC payments need 78 days.", harm: "A valid claim is dropped.", guard: "The days are not asked, and the tip says there is no minimum.", change: { esic_days: "no" }, expect: { state: "likely", says: "no minimum" } },
      { did: "Accepted the board's percentage without question", why: "It looks final.", harm: "The payment is too low for life.", guard: "Says an appeal is possible within 90 days.", change: { off_work: "forever" }, expect: { state: "likely", says: "90 days" } },
    ],
  },
  {
    id: "WORK-INJURY", version: 1, event: "hospital", payer: "Employer", title: "Employer's compensation for a work injury", status: "partly",
    when: hurt, needs: [fromWork, { if: no("esic"), no: "ESIC pays instead of the employer. See the ESIC result." }, { if: { fact: "off_work", in: ["long", "forever"] }, no: "The employer pays only for injuries that last more than three days." }], stops: [living], doubts: [],
    amount: { kind: "by_choice_text", fact: "off_work", values: {
      long: "A quarter of the monthly wage every half month while off work, for up to five years, and the actual cost of treatment.",
      forever: "For a total loss, a lump sum of at least 60% of the monthly wage times a factor for age. For a part loss, a share of that. The actual cost of treatment is paid as well." } },
    clocks: [{ who: "you", say: "File the claim with the labour authority", from: "work_accident_date", months: 24 }],
    papers: ["Hospital papers and bills", "Disability certificate, if it applies", "Salary slips or proof of wages", "A copy of your written notice to the employer"],
    steps: ["Tell the employer about the accident in writing, and keep a copy.", "Keep every medical bill. The employer must repay treatment costs.", "If the employer refuses, claim before the labour authority."],
    tip: "Do not start a civil case for the same accident before you get advice. The law does not allow both.",
    source: { ...S.code, para: "74, 76, 82" },
    example: { ...injured, esic: "no", work_accident_date: "1 December 2026" }, expect: "possible",
    mistakes: [
      { did: "Paid the hospital bill and never asked for it back", why: "They think only wages are covered.", harm: "The largest cost is lost.", guard: "The amount names the cost of treatment, and a step says to keep the bills.", change: {}, expect: { state: "possible", says: "actual cost of treatment" } },
      { did: "Told the supervisor but wrote nothing down", why: "Everyone at work saw it.", harm: "Notice is disputed later.", guard: "The first step is written notice with a copy kept.", change: {}, expect: { state: "possible", says: "in writing" } },
      { did: "Claimed for a one-day bruise", why: "It did happen at work.", harm: "The claim is refused.", guard: "Asks how long they were off work.", change: { off_work: "short" }, expect: { state: "ruled_out" } },
    ],
  },
];
