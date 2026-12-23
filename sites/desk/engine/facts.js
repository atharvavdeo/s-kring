// Every fact the rules may use, how to ask for it, and where a person can find it.
// `find` is shown when somebody answers "don't know".
const yesno = (label, ask, find) => ({ type: "yesno", label, ask, find });
const date = (label, ask, find, more = {}) => ({ type: "date", label, ask, find, ...more });
const money = (label, ask, find, more = {}) => ({ type: "money", label, ask, find, ...more });

export const FACTS = {
  // What happened
  death: yesno("Someone died", "Has someone died?"),
  crash: yesno("Road crash", "Was there a road crash?"),
  hospital: yesno("Hospital stay", "Is or was someone in hospital?"),
  bank_trouble: yesno("Money stuck with a bank", "Is a bank holding money or papers that are yours?"),

  // Death
  death_date: date("Date of death", "What date is on the death certificate?", "The death certificate, or the hospital's death summary."),
  death_cause: {
    type: "choice", label: "Cause of death", ask: "Was the death caused by an accident, or by illness or age?",
    find: "The death certificate, the hospital summary, or the police report.",
    options: [
      { id: "accident", label: "Accident", words: ["accident", "crash", "fall", "fell", "drown", "drowned", "hadsa", "दुर्घटना"] },
      { id: "natural", label: "Illness or age", words: ["illness", "disease", "cancer", "heart attack", "heart", "stroke", "old age", "natural", "bimari", "बीमारी"] },
      { id: "suicide", label: "Suicide", words: ["suicide"] },
      { id: "murder", label: "Murder", words: ["murder", "killed by"] },
    ],
  },
  age_at_death: { type: "int", label: "Age at death", ask: "How old were they?", find: "Aadhaar, PAN card or passport.", min: 0, max: 120 },

  // Bank
  bank_account: yesno("Bank account", "Did they have a bank account?", "Look for a passbook, a debit card, or bank messages on their phone."),
  only_govt_savings: yesno("Only PPF or senior citizen scheme", "Is the money only in PPF or the Senior Citizens' Savings Scheme?", "The passbook cover names the scheme."),
  bank_kind: {
    type: "choice", label: "Kind of bank", ask: "Is it a co-operative bank or another bank?", find: "The bank's full name usually says co-operative or sahakari.",
    options: [
      { id: "coop", label: "Co-operative bank", words: ["co-?operative", "cooperative", "sahakari", "सहकारी"] },
      { id: "commercial", label: "Any other bank", words: ["commercial", "sbi", "hdfc", "icici", "axis", "pnb", "private", "government", "other"] },
    ],
  },
  bank_total: money("Total at this bank", "How much is in all their deposits at this bank, with interest?", "Ask the branch for the total on the day you apply. Add up savings and fixed deposits."),
  joint_account: yesno("Joint account", "Was the account held jointly with someone?", "The passbook or statement shows every holder's name."),
  other_holder_alive: yesno("Another holder is alive", "Is any other account holder still alive?"),
  survivorship: yesno("Survivor clause", "Does the account say 'either or survivor', or something similar?", "The passbook, the statement, or the branch."),
  bank_nominee: yesno("Nominee registered", "Is a nominee registered on the account?", "The passbook or statement says 'nomination registered'. The branch can confirm."),
  nominee_alive: yesno("Nominee is alive", "Is the nominee alive?"),
  nominee_minor: yesno("Nominee under 18", "Is the nominee under 18?"),
  will: yesno("There is a will", "Did they leave a will?", "Ask close family and their lawyer."),
  heirs_dispute: yesno("Family dispute", "Is anyone in the family contesting who should get the money?"),
  court_order: yesno("Court order", "Is there a court order stopping the payment?"),
  bank_papers_date: date("Bank got all papers", "On what date did the bank have every paper it asked for?", "The bank's acknowledgement or receipt."),
  bank_paid: yesno("Bank has paid", "Has the bank paid?"),
  bank_paid_date: date("Date the bank paid", "When did the bank pay?", "The credit entry in your statement."),
  bank_fault: yesno("Delay was the bank's", "Was the delay the bank's own, not a missing paper or a dispute?", "Ask the bank to give the reason in writing."),
  locker: yesno("Bank locker", "Did they have a bank locker?", "Look for a locker key or yearly locker rent in the statement."),
  locker_nominee: yesno("Locker has a nominee or survivor", "Does the locker have a nominee or a survivor clause?", "The locker agreement, or the branch."),
  locker_papers_date: date("Bank got locker papers", "On what date did the bank have every paper for the locker?", "The bank's acknowledgement."),
  locker_done: yesno("Locker handled", "Has the bank fixed the date to open the locker?"),
  locker_done_date: date("Date locker was handled", "When did the bank fix the date to open the locker?", "The bank's letter or message."),

  // Money or papers stuck with a bank
  bank_problem: {
    type: "choice", label: "What went wrong at the bank", ask: "What went wrong?", find: "",
    options: [
      { id: "payment", label: "A payment failed, but my money was cut", words: ["payment failed", "failed", "upi", "atm", "cash not"] },
      { id: "fraud", label: "Money was taken without my permission", words: ["fraud", "scam", "hacked", "stolen", "without my permission", "cheated"] },
      { id: "loan", label: "My loan is repaid, but my property papers are not back", words: ["property papers", "house papers", "home loan", "sale deed"] },
      { id: "gold", label: "My loan is repaid, but my gold is not back", words: ["gold", "jewellery", "jewelry", "silver"] },
      { id: "card", label: "My credit card is not closed", words: ["credit card", "close my card"] },
      { id: "report", label: "A mistake in my credit report", words: ["credit report", "credit score", "cibil"] },
    ],
  },
  pay_kind: {
    type: "choice", label: "Kind of payment", ask: "Which kind of payment was it?", find: "The bank's message or your statement names it: UPI, IMPS, ATM or POS.",
    options: [
      { id: "atm", label: "Cash from an ATM", words: ["atm", "cash machine", "cash"] },
      { id: "upi_shop", label: "UPI to a shop or an app", words: ["merchant", "shop", "qr", "upi shop"] },
      { id: "upi_person", label: "UPI to a person", words: ["upi", "friend", "person"] },
      { id: "card_shop", label: "Card in a shop or online", words: ["card", "pos", "swipe", "online"] },
      { id: "imps", label: "IMPS bank transfer", words: ["imps", "transfer"] },
      { id: "wallet", label: "Wallet or prepaid card", words: ["wallet", "prepaid"] },
      { id: "auto", label: "An automatic payment I had cancelled", words: ["auto", "autopay", "mandate", "emi", "nach"] },
      { id: "aadhaar", label: "Aadhaar payment", words: ["aadhaar", "aeps", "thumb"] },
    ],
  },
  pay_date: date("Date of the payment", "What date did the payment fail?", "The bank's message or your statement."),
  pay_wrong: yesno("Sent to the wrong person", "Did you send it to a wrong number or account by mistake?"),
  pay_back: yesno("Money came back", "Has the money come back?", "Look for a reversal or refund entry in your statement."),
  pay_back_date: date("Date the money came back", "When did the money come back?", "The refund entry in your statement."),
  delay_paid: money("Paid for the delay so far", "How much has the bank already paid you for the delay? Say 0 if nothing.", "A small credit in your statement, often named TAT or compensation.", { smallest: 0 }),
  loan_closed_date: date("Date the loan was repaid", "On what date was the loan fully repaid?", "The loan closure letter, or the last entry in the loan account."),
  held_back: yesno("Papers or gold returned", "Has the bank given everything back?"),
  held_back_date: date("Date they were returned", "When did the bank give everything back?", "The bank's handover receipt."),
  held_bank_fault: yesno("Delay was the bank's own", "Was the delay the bank's own? Say no if it was waiting for something from you.", "Ask the bank for the reason in writing. It has to give one."),
  held_lost: yesno("Papers lost or damaged", "Has the bank said that the papers are lost or damaged?"),
  card_ask_date: date("Date you asked to close the card", "On what date did you ask to close the card?", "The request number, the email or the message from the card company."),
  card_dues: yesno("Card dues all paid", "Were all dues on the card paid when you asked?", "The last card statement."),
  card_closed: yesno("Card is closed", "Has the card company confirmed that the card is closed?"),
  card_closed_date: date("Date the card was closed", "When was the card closed?", "The closing message or email."),
  report_ask_date: date("Date of the credit report complaint", "On what date did you first complain about the mistake?", "The complaint number from the bank or the credit bureau."),
  report_fixed: yesno("Credit report corrected", "Has the corrected report been sent to you?"),
  report_fixed_date: date("Date the report was corrected", "When was the corrected report sent?", "The email or letter with the new report."),
  report_score: yesno("Only about the score", "Is the complaint only about how the score is worked out?"),
  fraud_date: date("Date the money was taken", "On what date was the money taken?", "The bank's message or your statement."),
  fraud_alert_date: date("Date the bank's message came", "On what date did the bank's message about it reach you?", "The SMS or email about the payment. If none came, use the day you saw it in the statement."),
  fraud_told_date: date("Date you told the bank", "On what date did you tell the bank?", "The complaint number or the message that confirms it. If you have not told the bank, do it now."),
  fraud_shared: yesno("Shared an OTP, PIN or password", "Did anyone get an OTP, PIN, password or screen access from you?", "Clicking a link and typing the PIN counts too."),
  fraud_amount: money("Amount taken", "How much was taken?", "Add up the entries in your statement.", { smallest: 1 }),
  fraud_returned: money("Amount that came back", "How much of it has come back so far? Say 0 if nothing.", "Your statement.", { smallest: 0 }),
  fraud_police: yesno("Told 1930 or the cybercrime site", "Did you report it to 1930 or cybercrime.gov.in?", "The complaint number from 1930 or the site."),
  fraud_police_date: date("Date you told 1930", "On what date did you report it to 1930 or cybercrime.gov.in?", "The complaint's own message."),
  fraud_before: yesno("Paid for a fraud before", "Has any bank paid you under the small fraud scheme before?"),
  fraud_account: {
    type: "choice", label: "Kind of account", ask: "Which kind of account was it taken from?", find: "The passbook or the card statement.",
    options: [
      { id: "basic", label: "Basic savings account with no minimum balance", words: ["basic", "jan dhan", "zero balance"] },
      { id: "usual", label: "Savings account, wallet, or credit card up to ₹5 lakh", words: ["savings", "wallet", "credit card"] },
      { id: "large", label: "Large current account, or credit card above ₹5 lakh", words: ["current", "overdraft"] },
    ],
  },
  bank_complaint_date: date("Date of your complaint to the bank", "On what date did you complain to the bank in writing?", "The complaint number, email or receipt."),
  bank_reply: {
    type: "choice", label: "The bank's answer", ask: "What did the bank answer?", find: "",
    options: [
      { id: "none", label: "No answer yet", words: ["nothing", "no answer", "no reply"] },
      { id: "bad", label: "It answered, but I am not happy with it", words: ["rejected", "refused", "not happy", "partly"] },
      { id: "solved", label: "It solved the problem", words: ["solved", "fixed", "paid"] },
    ],
  },

  // Life and small government covers
  life_policy: yesno("Life insurance", "Did they have a life insurance policy?", "Look for policy papers, premium debits in the bank statement, and insurer emails."),
  life_active: yesno("Life policy was active", "Were the premiums paid up to the death?", "The last premium receipt, or the insurer."),
  life_told_date: date("Insurer told of death", "When did you tell the insurer about the death?", "Your claim acknowledgement or email."),
  life_investigated: yesno("Insurer is investigating", "Has the insurer said it needs to investigate?", "The insurer must tell you. Ask in writing."),
  life_paid: yesno("Life claim paid", "Has the insurer paid?"),
  jjby_debit: yesno("PMJJBY premium was cut", "Does the bank statement show a PMJJBY debit (₹436 a year) for this year's cover?", "Search the statement for PMJJBY or a ₹436 debit in May or June."),
  jjby_start: date("PMJJBY first joined", "When did they first join PMJJBY?", "The first PMJJBY debit in the statement.", { oldestYears: 12 }),
  sby_debit: yesno("PMSBY premium was cut", "Does the bank statement show a PMSBY debit (₹20 a year) for this year's cover?", "Search the statement for PMSBY or a ₹20 debit in May or June."),
  disability: {
    type: "choice", label: "Lasting disability", ask: "Did the accident cause a permanent loss of sight, or of the use of a hand or foot?", find: "A civil surgeon's disability certificate.",
    options: [
      { id: "none", label: "No permanent loss", words: ["none", "no", "temporary"] },
      { id: "one", label: "One eye, one hand or one foot", words: ["one eye", "one hand", "one foot", "one leg", "partial"] },
      { id: "two", label: "Both eyes, both hands or feet, or one eye and one limb", words: ["both", "total", "two"] },
    ],
  },

  // Provident fund
  pf_member: yesno("Had provident fund", "Did they have a provident fund (PF) account?", "Look for a UAN on a salary slip, or PF messages from EPFO."),
  in_job_at_death: yesno("In the job when they died", "Were they still employed when they died?", "The employer's HR can confirm the last working day."),
  pf_12_months: yesno("12 months of work before death", "Had they worked for the 12 months before the death, with no gap over 60 days?", "Salary slips or the PF passbook."),
  pf_wage: money("Average monthly PF wage", "What was their average monthly PF wage (basic pay and dearness allowance) over the last 12 months?", "Salary slips: use basic plus DA, not take-home pay."),
  pf_balance: money("Average PF balance", "What was the average PF balance over the last 12 months?", "The PF passbook on the EPFO site.", { smallest: 100 }),
  pf_claim_date: date("PF claim received", "When did EPFO get the complete claim?", "The EPFO acknowledgement."),

  // Provident fund pension
  pension_ok: yesno("EPFO pension member", "Did some of the PF go into the EPFO pension fund (EPS), or were they already getting an EPFO pension?", "The PF passbook has a separate 'pension' column. An EPFO pension also shows as a monthly bank credit."),
  pension_10_years: yesno("10 years of pension service, or already a pensioner", "Had they worked 10 years or more with PF, or already started the EPFO pension?", "Add up the service in the PF passbook, or look for a pension payment order."),
  pension_started: yesno("Pension had started", "Was EPFO already paying them a pension?", "A pension payment order, or a monthly credit in the bank statement."),
  spouse_alive: yesno("Husband or wife", "Did they leave a husband or wife?"),
  young_child: yesno("Child who can get a pension", "Is there a child under 25, or a child of any age with a permanent disability?"),
  pension_nominee: yesno("Pension nominee or dependent parent", "Did they name someone for the EPFO pension, or did a parent depend on them?", "The e-nomination page on the EPFO member site."),

  // Work
  govt_job: yesno("Government job", "Did they hold a central or state government post?"),
  work_covered: yesno("Employer is big enough", "Did the employer have 10 or more workers, or was it a factory, mine, plantation, port or railway?", "Ask HR or a colleague."),
  job_time: { type: "months", label: "Time in the last job", ask: "How long had they worked for this employer?", find: "The joining letter or first salary slip." },
  last_wage: money("Last monthly wage", "What was their last monthly wage: basic pay plus dearness allowance?", "The last salary slip. Do not use take-home pay."),
  work_accident: yesno("Caused by work", "Was it caused by an accident at work, or by an illness from the job?", "The employer's accident record, the police report or the doctor's note."),
  work_accident_date: date("Date of the work accident", "What date was the work accident?", "The employer's accident record or the hospital papers."),
  esic: yesno("ESI member", "Was ESI cut from the salary?", "The salary slip shows 'ESI' or 'ESIC', or there is an ESI (Pehchan) card."),
  esic_days: yesno("Enough ESI days", "Was ESI paid for at least 78 days in the six-month period that counts?", "The contribution history on the ESIC site, or the ESI branch office."),
  off_work: { type: "choice", label: "Effect on work", ask: "How has the injury affected their work?", find: "The doctor's fitness or disability certificate.",
    options: [
      { id: "short", label: "Off work for 3 days or less", words: ["one day", "two days", "three days"] },
      { id: "long", label: "Off work for more than 3 days, but will recover", words: ["weeks", "recover", "temporary"] },
      { id: "forever", label: "A lasting disability", words: ["permanent", "lasting", "lost", "disabled"] },
    ] },

  // Other savings
  nps: yesno("NPS account", "Did they have a National Pension System (NPS) account?", "Look for a PRAN card, NPS messages or a salary deduction."),
  nps_kind: { type: "choice", label: "Kind of NPS account", ask: "Was the NPS account through a government job, or a private or personal one?", find: "The PRAN card letter or the last NPS statement.",
    options: [
      { id: "govt", label: "Through a government job", words: ["government", "govt", "sarkari"] },
      { id: "other", label: "Private, company or personal", words: ["private", "company", "personal", "corporate"] },
    ] },
  apy: yesno("Atal Pension Yojana", "Did they pay into Atal Pension Yojana?", "Look for a small monthly or quarterly 'APY' debit in the bank statement."),
  govt_savings: yesno("Post office or PPF savings", "Did they have PPF, post office, Senior Citizens', Sukanya or savings certificate money?", "Passbooks and certificates. Banks hold some of these too."),
  savings_nominee: yesno("Nominee on those savings", "Is a living nominee registered on them?", "The passbook or certificate, or the post office."),
  savings_total: money("Total in that account", "How much is in the account, with interest?", "Ask the post office or bank for the balance."),
  shares: yesno("Shares or mutual funds", "Did they own shares or mutual funds?", "Look for a demat account, broker emails or a yearly consolidated account statement."),
  shares_nominee: yesno("Nominee on the shares or funds", "Is a living nominee registered on them?", "The demat or fund statement, or the broker."),
  shares_held: { type: "choice", label: "How they are held", ask: "Are they held electronically (demat), or as paper certificates or a fund statement?", find: "A demat statement comes from NSDL, CDSL or the broker.",
    options: [
      { id: "demat", label: "Electronically, in a demat account", words: ["demat", "electronic", "broker", "zerodha", "groww"] },
      { id: "paper", label: "Paper certificates or a fund statement", words: ["paper", "physical", "certificate", "statement"] },
    ] },
  shares_total: money("Value of the shares or funds", "What are they worth at one company or fund house, at yesterday's price? For demat, give the whole account.", "The latest statement, or the broker."),
  below_poverty: yesno("Below poverty line", "Is the family on the below-poverty-line (BPL) list?", "The ration card, or the panchayat or municipal office."),
  main_earner: yesno("Main earner", "Were they the family's main earner?"),
  widow_age: { type: "int", label: "Widow's age", ask: "How old is his widow?", find: "Aadhaar or voter card.", min: 15, max: 110 },
  left_widow: yesno("Left a widow", "Did a man die and leave a wife?"),

  // Road crash
  crash_date: date("Date of the crash", "What date was the crash?", "The police report, or your messages from that day."),
  other_insured: yesno("Other vehicle was insured that day", "Was the other vehicle insured on that day?", "The police report names the insurer. With the number plate, the transport office can look it up."),
  other_vehicle_known: yesno("Other vehicle is known", "Is the vehicle that caused the crash known, by its number or its driver?", "The police report, CCTV or witnesses."),
  other_vehicle_involved: yesno("Another vehicle hit you", "Did another motor vehicle cause the crash?"),
  victim_role: {
    type: "choice", label: "Who was hurt", ask: "Was the hurt person the owner driving their own vehicle, or someone else?", find: "The registration certificate names the owner.",
    options: [
      { id: "owner_driver", label: "Owner, driving their own vehicle", words: ["owner", "own car", "own bike"] },
      { id: "other_driver", label: "Driving someone else's vehicle", words: ["borrowed", "friend's", "company car"] },
      { id: "passenger", label: "Passenger", words: ["passenger", "pillion"] },
      { id: "outside", label: "Walking, cycling or in another vehicle", words: ["pedestrian", "walking", "cyclist", "cycling", "other vehicle"] },
    ],
  },
  injury: {
    type: "choice", label: "Injury", ask: "How badly was the person hurt?", find: "The hospital's injury report uses the words simple or grievous.",
    options: [
      { id: "none", label: "Not hurt", words: ["fine", "unhurt", "no injury"] },
      { id: "simple", label: "Minor injury", words: ["minor", "bruise", "simple"] },
      { id: "grievous", label: "Serious injury, such as a broken bone", words: ["fracture", "fractured", "broken", "broke", "grievous", "serious", "surgery"] },
      { id: "death", label: "The person died", words: ["died", "death", "dead"] },
    ],
  },
  hurt_treated_date: date("Treatment started", "When did hospital treatment start?", "The admission slip."),
  police_told: yesno("Police were told", "Have the police been told about the crash?", "A copy of the police report, or dial 112."),
  own_damage_cover: yesno("Policy covers own damage", "Is it a comprehensive or own-damage policy, not third-party only?", "The first page of the policy lists 'own damage premium'."),
  policy_start: date("Policy started", "When did the policy start?", "The first page of the policy.", { oldestYears: 5 }),
  policy_end: date("Policy ends", "When does the policy end?", "The first page of the policy.", { past: false }),
  licence_valid: yesno("Valid licence", "Did the driver hold a valid licence for that vehicle?", "The licence shows the vehicle class and the expiry date."),
  drink_drive: yesno("Driver had been drinking", "Had the driver been drinking or taking drugs?"),
  repair_cost: money("Repair cost", "What is the repair estimate?", "The garage's written estimate."),
  car_told_date: date("Insurer told of damage", "When did you tell the insurer?", "The claim number message."),
  surveyor_date: date("Surveyor appointed", "When was the surveyor appointed?", "The insurer must tell you. Look for a message with the surveyor's name."),
  survey_done: yesno("Survey report given", "Has the surveyor given the report to the insurer?", "Ask the insurer in writing."),
  survey_report_date: date("Survey report date", "When did the surveyor give the report to the insurer?", "Ask the insurer for the date and a copy."),
  owner_cover: yesno("Owner-driver accident cover", "Does the policy show a personal accident premium for the owner-driver?", "The premium table on the policy's first page."),

  // Hospital
  pmjay_ok: yesno("Ayushman cover", "Does the patient have an Ayushman card, or are they 70 or older?", "The hospital's Ayushman desk can check with Aadhaar."),
  health_policy: yesno("Health insurance", "Is there health insurance?", "Look for a health card, a policy email, or ask the employer."),
  cashless_wait: { type: "hours", label: "Wait for cashless approval", ask: "How long has the insurer had the cashless request?", find: "The hospital's insurance desk has the time it was sent." },
  discharge_wait: { type: "hours", label: "Wait for discharge approval", ask: "How long did the insurer take after the hospital sent the final bill?", find: "The hospital's insurance desk has both times." },
  delay_charge: money("Extra hospital charge", "How much extra did the hospital charge because of that wait?", "Ask the hospital for a bill that shows it separately.", { smallest: 100 }),
  health_months: { type: "months", label: "Time covered without a break", ask: "How long has the person been covered without a break?", find: "Add up all renewals, and cover moved from another insurer." },
  refusal_reason: {
    type: "choice", label: "Reason for refusal", ask: "What reason did the insurer give?", find: "The insurer must give the reason in writing.",
    options: [
      { id: "late", label: "Told them late", words: ["late", "delay", "intimation"] },
      { id: "papers", label: "Papers missing", words: ["document", "documents", "papers"] },
      { id: "hidden_illness", label: "Did not disclose an illness", words: ["disclos\\w*", "pre-?existing", "ped", "hid"] },
      { id: "fraud", label: "Fraud", words: ["fraud"] },
      { id: "not_covered", label: "Not covered, or still in a waiting period", words: ["exclu\\w*", "waiting", "not covered"] },
      { id: "none_given", label: "No reason given", words: ["no reason", "nothing"] },
    ],
  },
  body_held: yesno("Hospital is holding the body", "Is the hospital holding the body until the insurer or the bill is settled?"),

  // Refusals and complaints
  insurer_refused: yesno("Insurer refused or underpaid", "Has an insurer refused the claim or paid too little?"),
  refusal_date: date("Date of refusal", "What date is on the insurer's refusal?", "The refusal letter or email."),
  complaint_date: date("Date you complained", "When did you complain to the insurer in writing?", "Your email or the complaint number message."),
  complaint_answered: yesno("Insurer answered the complaint", "Has the insurer answered the complaint?"),
  answer_date: date("Date of the answer", "What date is on the insurer's answer?", "The insurer's letter or email."),
  dispute_amount: money("Amount in dispute", "How much are you claiming from the insurer?"),
  in_court: yesno("Already in court", "Is the same dispute already before a court, consumer forum or arbitrator?"),
  award_date: date("Insurer got the award", "When did the insurer receive the ombudsman's award?", "The ombudsman's office can confirm it."),
  award_paid: yesno("Award paid", "Has the insurer paid the award?"),
  award_appealed: yesno("Award challenged", "Has the insurer challenged the award in court?"),
};

for (const [id, def] of Object.entries(FACTS)) { def.id = id; Object.freeze(def); }
Object.freeze(FACTS);
