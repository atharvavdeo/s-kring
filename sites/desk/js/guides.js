// How to get each paper, how to photograph it, and how to make a policy stronger before anything happens.
// Plain data: the page, the claim and the assistant all read the same words. A step with a "source" comes from an
// official page. The others are practical advice, and the page says so. "in" limits a guide to one country.
const S = Object.freeze({
  motor: { name: "Policyholder site of India's insurance regulator, motor claims", url: "https://policyholder.gov.in/how-to-make-a-claim-motor" },
  life: { name: "Policyholder site of India's insurance regulator, life claims", url: "https://policyholder.gov.in/how-to-make-a-claim-life" },
  health: { name: "Policyholder site of India's insurance regulator, health claims", url: "https://policyholder.gov.in/how-to-make-a-claim-health" },
  aadhaar: { name: "UIDAI, about masked Aadhaar", url: "https://www.uidai.gov.in/283-faqs/aadhaar-online-services/e-aadhaar/1887-what-is-masked-aadhaar.html" },
  crs: { name: "Civil Registration System", url: "https://dc.crsorgi.gov.in/crs/" },
  edli: { name: "EPFO, about the EDLI insurance", url: "https://pmvbry.epfindia.gov.in/insurance-scheme-edli" },
  jjby: { name: "Finance Ministry, about PMJJBY", url: "https://financialservices.gov.in/pmjjby" },
  rupay: { name: "NPCI, RuPay card insurance claims", url: "https://www.npci.org.in/PDF/npci/rupay/2025/Annexure-A-Claims-Process-for-RuPay-Insurance-Program-for-PMJDY-Cards-FY2025-26.pdf" },
  bharosa: { name: "Bima Bharosa", url: "https://bimabharosa.irdai.gov.in/" },
});
const s = (say, source) => Object.freeze({ say, ...(source && { source: S[source] }) });

// The pictures an insurer asks about most, in the order you walk around the car.
export const SHOTS = Object.freeze([
  ["place", "The whole place", "Stand back. Show where every vehicle stopped, and the road."],
  ["front", "Front, with the number plate", "The whole front in one picture. The plate must be readable."],
  ["left", "Left side", "The whole side, from bumper to bumper."],
  ["back", "Back, with the number plate", "The whole back in one picture."],
  ["right", "Right side", "The whole side, from bumper to bumper."],
  ["damage", "The damage, close", "One arm's length away. One picture for each damaged part."],
  ["other", "The other vehicle", "Its number plate and its damage."],
  ["meter", "The dashboard", "The kilometre reading and any warning lights."],
].map(([id, name, how]) => Object.freeze({ id, name, how })));
export const SHOT_PAPER = "paper:Photos of the damage";

export const GUIDES = Object.freeze([
  { id: "car-photos", title: "Photos after a crash", short: "Eight pictures that show what happened", kind: "photo", paper: /photo/i, about: /\b(photos?|pictures?|pics?|images?|camera)\b.*\b(car|crash|accident|damage|vehicle|bike|scooter)|\b(car|crash|accident|damage|vehicle|bike|scooter)\b.*\b(photos?|pictures?|pics?|images?)/i, shots: true,
    steps: [s("Look after people first. Take pictures only when nobody needs help and you are out of the traffic."), s("Do not move the vehicle until the police and your insurer agree, unless it is a danger where it stands.", "motor"), s("Take the wide pictures before the close ones."), s("Take a short video while you walk once around the vehicles."), s("Do not start repairs until the insurer says so.", "motor")],
    avoid: ["Do not use filters, crop or draw on the pictures.", "Do not delete the originals. They hold the time and the place.", "Do not post them online while the claim is open."] },
  { id: "paper-photo", title: "How to photograph a paper", short: "So the office does not send it back", kind: "photo", about: /\b(photograph|scan|photo|picture|click)\b.*\b(paper|document|bill|certificate|form)|\b(paper|document|bill|certificate)s?\b.*\b(photo|scan|picture)/i,
    steps: [s("Lay the paper flat on a dark table, in daylight."), s("Hold the phone straight above it. All four corners must be in the picture."), s("Take both sides, even if the back has only a stamp."), s("Take one picture for each page, in order."), s("Read the smallest number on the screen. If you cannot read it, take the picture again.")],
    avoid: ["Do not use the flash. It hides stamps and seals.", "Do not cover any part with your fingers.", "Do not send a photo of a screen if you can save the PDF."] },
  { id: "death-proof", title: "Death certificate, and sharing it safely", short: "How many copies, and what to hide", kind: "paper", in: "IN", paper: /^death certificate/i, about: /death (proof|certificate|paper)|(share|send|give|proof).*\b(death|died|deceased|dead)|(death|deceased).*(proof|share|copies|document)/i,
    steps: [s("Ask the hospital, or the municipal or village office where the person died, to register the death. Do it within 21 days.", "crs"), s("Check the spelling of the name, the date and the parents' names before you leave. A mistake stops every claim."), s("Ask for several certified copies. Each bank and insurer may want one."), s("Tell the insurer early. You can send the certificate later.", "life"), s("Give copies and keep the original. If an office must see the original, wait while they check it."), s("On each copy write: for the claim with this office only, and the date. Do not write over the name or the number."), s("Share an Aadhaar with the first eight digits hidden, where the office accepts it.", "aadhaar"), s("Ask for a dated receipt that lists each paper you gave.")],
    avoid: ["Do not send the certificate to someone who called you first. Call the office on the number from its own website.", "Do not share an OTP, a PIN or a password. No claim needs one.", "Do not pay anyone to find or release the money."] },
  { id: "post-mortem", title: "Post-mortem and police papers", short: "Needed when the death was an accident", kind: "paper", in: "IN", paper: /post-mortem/i, about: /post.?mortem|autopsy/i,
    steps: [s("Ask the police station for the FIR number and a copy. Write down the officer's name."), s("Ask the hospital's records room when the post-mortem report will be ready, and who may collect it."), s("If the final report is late, ask for a letter that says it is pending. Send that with the claim."), s("Check that the name, the age and the date match the death certificate.")], avoid: ["Do not wait for the report before you tell the insurer."] },
  { id: "police", title: "Police report", short: "Get a copy with its number", kind: "paper", paper: /police report/i, about: /\bfir\b|police (report|copy|complaint)|panchnama/i,
    steps: [s("Tell the police and the insurer at once when someone is hurt or another vehicle is involved.", "motor"), s("Ask for a copy of the report, with its number and the station's stamp."), s("Check the vehicle numbers, the date and the place before you leave."), s("If something is wrong, ask in writing for a correction the same day.")], avoid: ["Do not sign a blank or half-filled paper."] },
  { id: "medical", title: "Hospital papers and bills", short: "What to collect before you leave", kind: "paper", paper: /^hospital and medical papers|bill/i, about: /hospital (paper|bill|document)|discharge|medical (bill|paper|report)|reimburse/i,
    steps: [s("Keep the claim form, the discharge summary, the prescriptions and every bill.", "health"), s("Ask for the final bill with each item on its own line, and the receipt for what you paid."), s("Match each medicine bill with its prescription."), s("Ask for the test reports, not only the bills for them."), s("Check that the patient's name is spelled the same way on every paper."), s("Photograph everything before you hand over the originals.")], avoid: ["Do not leave without the discharge summary. Getting it later is slow."] },
  { id: "identity", title: "Identity papers", short: "Which copy to give, and what to hide", kind: "paper", in: "IN", paper: /identity|aadhaar/i, about: /aadhaar|aadhar|\bpan\b|identity|\bkyc\b/i,
    steps: [s("Use a masked Aadhaar where the office accepts it. It shows only the last four digits.", "aadhaar"), s("Write on the copy what it is for, and the date."), s("Check that the name matches the policy and the bank account. If it does not, ask the office which proof of the change it accepts.")], avoid: ["Do not give a copy of a card to an agent on WhatsApp if you can hand it to the office.", "Do not share an OTP."] },
  { id: "bank-proof", title: "Bank details", short: "A passbook page or a cancelled cheque", kind: "paper", in: "IN", paper: /passbook|bank details/i, about: /cancel+ed cheque|passbook|bank (details|proof)/i,
    steps: [s("Photograph the first page of the passbook. It must show the name, the account number and the IFSC code."), s("For a cancelled cheque, draw two lines across it and write CANCELLED. Do not sign it."), s("Check that the account is active. Money sent to a closed account comes back.")], avoid: ["Do not give a signed cheque.", "Do not show the balance or your payments. The first page is enough."] },
  { id: "relation", title: "Proof of relationship", short: "Birth, marriage and family papers", kind: "paper", in: "IN", paper: /relationship|marriage/i, about: /relationship|marriage (proof|certificate)|birth certificate|prove (i am|that i)/i,
    steps: [s("Look for a paper that has both names: a birth or marriage certificate, a passport, a ration card or a school record."), s("If the names are spelled differently, ask the office if an affidavit is enough before you pay for one."), s("Send two proofs if you have them.")], avoid: [] },
  { id: "heir", title: "Heir or succession certificate", short: "Ask first. You may not need it", kind: "paper", in: "IN", paper: /heir|succession/i, about: /succession|legal heir|heirship/i,
    steps: [s("Ask the office in writing if it really needs this paper. For smaller sums it often does not."), s("A legal heir certificate usually comes from the tehsil or revenue office. A succession certificate comes from a court."), s("Call 15100 for free legal aid before you pay a lawyer.")], avoid: ["Do not start a court case only because a clerk said so. Ask for the rule."] },
  { id: "estimate", title: "Garage estimate", short: "Before any repair starts", kind: "paper", paper: /garage|estimate/i, about: /garage|repair (estimate|cost)|surveyor/i,
    steps: [s("Tell the insurer and wait for its permission before the repair starts.", "motor"), s("Ask the garage for a written estimate with each part, its price and the labour on its own line."), s("Be there when the surveyor comes. Show every damaged part."), s("Keep the replaced parts until the claim is paid. The surveyor may ask to see them.")], avoid: ["Do not agree to extra repairs that the crash did not cause. It can sink the whole claim."] },
  { id: "strengthen", title: "Make a policy stronger", short: "Ten minutes now can save months later", kind: "policy", in: "IN", about: /strengthen|stronger|improve (my|the) (policy|cover)|(policy|cover).*(better|ready|strong|update)|nominee/i,
    steps: [s("Check that the nominee is named, alive and spelled as on their own papers. Change it after a marriage, a birth or a death."), s("Tell the insurer in writing about every illness, operation, medicine and smoking, even if the agent said it does not matter. Hidden facts are a common reason for a refusal."), s("Pay before the last date. A lapse can start the waiting periods again."), s("Update your phone, email and address with the insurer, so that its notices reach you."), s("Read the pages on waiting periods, room rent and your share of the bill.", "health"), s("For a car, add nothing to it that the insurer does not know about, such as a gas kit."), s("Tell two people in the family where the papers are. Share the policy with them from this page."), s("Keep the claims number in your phone and in the car.")], avoid: ["Do not sign a blank proposal form.", "Do not stop an old policy before the new one has started.", "Do not buy from someone who calls and promises a bonus."] },
  { id: "claim-ready", title: "Before you send a claim", short: "The last check", kind: "policy", about: /(before|when).*(send|submit|file).*claim|what (documents?|papers?).*(attach|send|need|submit)|attach|checklist/i,
    steps: [s("Open the claim here and tick each paper on its list."), s("Use the same name, date and policy number on every page."), s("Write one page in plain words: what happened, when, and what you ask for."), s("Number the pages and photograph the whole set."), s("Send it in a way that gives you proof: a stamped copy, a registered post receipt, or an email."), s("Write down the claim number and the name of the person you spoke to.")], avoid: ["Do not guess a date or an amount. Write that you are not sure.", "Do not send originals unless the office asks for them in writing."] },
].map(g => Object.freeze(g)));

export const guidesIn = country => GUIDES.filter(g => !g.in || g.in === country);
export const guideById = (id, country) => guidesIn(country).find(g => g.id === id) || null;
export const guideForPaper = (name, country) => guidesIn(country).find(g => g.paper?.test(String(name).replace(/^paper:/, ""))) || guideById("paper-photo", country);
// The guide that fits a question in ordinary words.
export function guideAbout(text, country) { const all = guidesIn(country), t = String(text || ""); return all.find(g => g.id === t) || all.find(g => g.about.test(t)) || all.find(g => g.paper?.test(t)) || null; }
// As words to share or read aloud.
export const guideText = g => [g.title, "", ...g.steps.map((x, i) => `${i + 1}. ${x.say}`), ...(g.shots ? ["", "Pictures to take:", ...SHOTS.map(x => `- ${x.name}. ${x.how}`)] : []), ...(g.avoid.length ? ["", ...g.avoid.map(x => `- ${x}`)] : [])].join("\n");

// ---- where a lost policy hides (India). Each line can be ticked off.
export const LOOK = Object.freeze([
  { id: "statement", title: "Bank statement", say: "Look at the last 12 months. Premiums are often paid once a year, by themselves." },
  { id: "phone", title: "Phone and email", say: "Search for: premium, policy, renewal, LIC, insurance." },
  { id: "employer", title: "Employer", say: "Ask about group life cover and EDLI. EDLI can pay the family from ₹2.5 lakh to ₹7 lakh.", source: S.edli },
  { id: "loan", title: "Loan papers", say: "Home, car and gold loans are often sold with life cover that pays off the loan. Ask the lender for the certificate." },
  { id: "card", title: "Bank cards", say: "Some RuPay cards carry accident cover. Tell the bank within 90 days of the accident.", source: S.rupay },
  { id: "bank", title: "The bank branch", say: "Ask if PMJJBY or PMSBY was active. Each can pay ₹2 lakh.", source: S.jjby },
  { id: "tax", title: "Tax papers", say: "Form 16 and old tax returns list life insurance premiums under section 80C." },
  { id: "post", title: "Post office", say: "Ask about Postal Life Insurance and Rural Postal Life Insurance." },
  { id: "agent", title: "Agent, diary and cupboard", say: "Look for an agent's card, premium receipts and calendars from an insurer." },
  { id: "insurer", title: "The insurer itself", say: "Ask in writing with the name, the date of birth and the PAN. Every insurer has an unclaimed money search on its site.", source: S.bharosa },
]);

// ---- how ready one saved policy is. Only things that can be seen from what the person saved.
export function checkup(c, { today, paper = false, shared = false, days }) {
  const v = c.values, left = v.end ? days(today, v.end) : null, out = [], put = (id, ok, say, gain = 1) => out.push({ id, ok, say, gain });
  put("number", !!v.policy_no, v.policy_no ? "The policy number is saved." : "Save the policy number. Every claim asks for it.", 2);
  put("paper", paper, paper ? "The paper is saved here." : "Add a photo or PDF of the policy, so it cannot get lost.", 2);
  if (left !== null) put("end", left > 30, left < 0 ? "It has ended. Renew it, or check if a newer one replaced it." : left <= 30 ? "It ends soon. Renew it before the last day." : "It is running.", 3); else put("end", false, "Save the last day, so you can be reminded to renew.", 2);
  if (["life", "accident"].includes(c.kind)) put("nominee", !!v.nominee, v.nominee ? "A nominee is named. Check that the spelling is right." : "No nominee is saved. Check the paper, and ask the insurer to add one if it is empty.", 3);
  if (c.kind === "health") put("copay", !v.copay, v.copay ? `You pay ${v.copay}% of every bill yourself. Keep that much ready.` : "No share of the bill was found that you must pay yourself. Check the paper.", 1);
  if (c.kind === "motor") { put("own_damage", c.extra?.own_damage !== false, c.extra?.own_damage === false ? "It pays for others only, not for your own vehicle. Ask what own damage cover costs." : "Check that it covers your own vehicle too.", 2); put("owner", !!c.extra?.owner_cover, c.extra?.owner_cover ? "It has accident cover for the owner who drives." : "No accident cover for the owner was found. Ask the insurer.", 2); }
  put("helpline", !!v.helpline, v.helpline ? "The claims number is saved." : "Save the claims helpline number.", 1);
  put("family", shared, shared ? "You shared it with your family." : "Share it with one person in the family. A policy nobody knows about is never claimed.", 3);
  const all = out.reduce((n, x) => n + x.gain, 0), got = out.reduce((n, x) => n + (x.ok ? x.gain : 0), 0);
  return { score: got / all, todo: out.filter(x => !x.ok).sort((a, b) => b.gain - a.gain), done: out.filter(x => x.ok) };
}
