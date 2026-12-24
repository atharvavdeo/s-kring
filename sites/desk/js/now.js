// What to do right after a road crash, and the note that records it. Everything here works
// with no answers, no model and no network. The note stays in the browser: the assistant
// can open these steps but never sees the note.
const S = {
  driver: { name: "Motor Vehicles Act, section 134", url: "https://www.caseon.in/section/section-134-the-motor-vehicles-act-1988" },
  helper: { name: "Government note on helpers' rights", url: "https://pib.gov.in/PressReleasePage.aspx?PRID=2211227" },
  rahat: { name: "PM-RAHAT press release", url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2238637" },
  accept: { name: "Motor Vehicles Act, section 166", url: "https://egazette.gov.in/WriteReadData/2019/210413.pdf" },
  legal: { name: "Free legal aid questions and answers", url: "https://nalsa.gov.in/faqs/" },
};
const step = (id, say, more = {}) => Object.freeze({ id, say, ...more });
const PHOTOS = "Photograph the number plates, the damage, where each vehicle stopped, the road, the signs and any injury.";
const general = number => [
  { title: "Right now", steps: [
    step("safe", "Get away from moving traffic. Switch on the hazard lights."),
    step("call", `Call ${number} if anyone is hurt or in danger.`, { call: number }),
    step("move", "Do not move a badly hurt person unless fire or traffic puts them in danger."),
  ] },
  { title: "Before you leave", steps: [
    step("photos", PHOTOS),
    step("other", "Write down the other vehicle's number, and the driver's name, phone and insurer."),
    step("witness", "Ask witnesses for their names and phone numbers. Ask nearby shops if they have cameras."),
    step("sign", "Do not sign a settlement or take cash on the spot."),
  ] },
  { title: "Today", steps: [
    step("doctor", "See a doctor even if you feel fine. Keep every report and bill."),
    step("insurer", "Tell your insurer in writing. You can use the note below."),
    step("repair", "Do not start repairs until your insurer agrees."),
  ] },
];
export const FIRST_STEPS = Object.freeze({
  IN: [
    { title: "Right now", steps: [
      step("safe", "Get away from moving traffic. Switch on the hazard lights."),
      step("call", "Call 112. Ask for an ambulance and the nearest hospital for road crash victims.", { call: "112" }),
      step("move", "Do not move a badly hurt person unless fire or traffic puts them in danger."),
      step("rahat", "Tell the hospital it is a road crash. A government scheme can pay up to ₹1.5 lakh for the first 7 days, insured or not.", { source: S.rahat }),
    ] },
    { title: "Before you leave", steps: [
      step("photos", PHOTOS),
      step("other", "Write down the other vehicle's number, even part of it. A known vehicle can mean a much larger claim than a hit and run."),
      step("witness", "Ask witnesses for their names and phone numbers. Ask nearby shops if they have cameras."),
      step("police", "Note the police station and the report number. Ask for a copy of the report."),
      step("sign", "Do not sign a settlement or take cash on the spot. Accepting a fixed settlement later can end a larger claim.", { source: S.accept }),
    ] },
    { title: "Today", steps: [
      step("station", "If you were driving, report to the police yourself within 24 hours, if they did not come.", { source: S.driver }),
      step("insurer", "Tell your insurer in writing: policy number, date, time, place, who was hurt, and the driver's licence details. You can use the note below.", { source: S.driver }),
      step("repair", "Do not start repairs until the insurer's surveyor has seen the vehicle."),
      step("doctor", "See a doctor even if you feel fine. Ask the hospital for the injury report, and keep every bill."),
      step("legal", "If someone was hurt or died, call 15100 for free legal aid. Women and children qualify whatever their income.", { call: "15100", source: S.legal }),
    ] },
  ],
  US: general("911"), CA: general("911"),
});
export const HELPER = Object.freeze({ IN: { say: "Helping a stranger? You cannot be held liable for giving emergency help in good faith, and nobody can force you to give your name. If you get a badly hurt person to hospital within the first hour, you may receive ₹25,000.", source: S.helper } });

// The accident note. India's list follows section 134(c): what a driver must tell the insurer.
const f = (id, label, more = {}) => Object.freeze({ id, label, max: 200, ...more });
export const NOTE = Object.freeze([
  f("time", "Date and time", { hint: "For example 20 December 2026, about 7 pm" }), f("place", "Place"),
  f("my_vehicle", "Your vehicle's number"), f("my_policy", "Your policy number and insurer"),
  f("driver", "Who was driving your vehicle"), f("licence", "Their licence number"),
  f("other_vehicle", "Other vehicle's number"), f("other_insurer", "Other driver's name, phone and insurer"),
  f("hurt", "Who was hurt, and which hospital"), f("witnesses", "Witnesses and their phone numbers"),
  f("police", "Police station and report number"), f("story", "What happened, in order", { long: true, max: 2000 }),
]);
export const noteText = (d, today) => ["Accident note", `Written on ${today}`, "", ...NOTE.filter(n => d[n.id]).map(n => `${n.label}: ${d[n.id]}`), "", "This is what I remember. I have not agreed who was at fault.", ...(d.name ? ["", d.name] : []), ...(d.phone ? [d.phone] : [])].join("\n");

// Many claims ask for the same paper in different words. These patterns put them together.
export const PAPER_KINDS = Object.freeze([
  ["Death certificate", /^(husband's )?death certificate|or death certificate/i], ["Post-mortem report", /post-mortem/i],
  ["Police report", /police report(?! number)|panchnama/i], ["Hospital and medical papers", /injury report|medical (records|certificate|report|bills|papers)|hospital (records|papers)/i],
  ["Identity and address proof", /aadhaar|\bPAN\b|identity/i], ["Bank details, such as a passbook copy", /passbook copy|bank details|cancelled cheque/i],
  ["Proof of relationship, marriage or birth", /marriage|birth certificate|relationship/i], ["Heir or succession certificate", /\bheir(ship)? certificate|succession certificate/i],
  ["Disability certificate", /disability certificate/i], ["Photos of the damage", /\bphotos\b/i], ["Garage estimate", /garage estimate/i], ["Proof of income or wages", /salary slip|proof of (wages|income|lost pay)|income proof/i], ["Vehicle registration and licence", /registration certificate|driving licence/i],
]);
