// Three invented stories for the landing page. Each result is what the rules engine gives for `answers`
// on 24 December 2026. tests/home.test.mjs runs the engine again and fails if a tile no longer matches.
export const DAY = "2026-12-24";
export const STORIES = [
  { id: "death", tab: "A death", events: ["death", "crash"], hue: "pink",
    says: [["My husband "], ["died", "pink"], [" in a "], ["hit and run", "red"], [" on "], ["20 December", "sun"], [". He was "], ["41", "teal"], [" and had a "], ["PF account", "blue"], ["."]],
    more: ["Bank took ₹20 for PMSBY", "Bank took ₹436 for PMJJBY"],
    answers: { crash: "yes", death: "yes", crash_date: "20 December 2026", death_date: "20 December 2026", death_cause: "accident", injury: "death", other_vehicle_involved: "yes", other_vehicle_known: "no", police_told: "yes", jjby_debit: "yes", jjby_start: "1 June 2026", sby_debit: "yes", pf_member: "yes", age_at_death: "41", in_job_at_death: "yes", pf_12_months: "yes", spouse_alive: "yes", left_widow: "yes" },
    total: 600000, tiles: [["PMJJBY", "₹2,00,000", "Life cover from the bank", "19 January 2027"], ["PMSBY-DEATH", "₹2,00,000", "Accident cover from the bank", "19 January 2027"], ["HITRUN-DEATH", "₹2,00,000", "Government hit and run scheme"], ["PF-BALANCE", "All of it", "Provident fund balance"]] },
  { id: "crash", tab: "A crash", events: ["crash"], hue: "sun",
    says: [["A car "], ["hit me", "red"], [" while I was "], ["walking", "teal"], [" on "], ["20 December", "sun"], [". My "], ["leg is broken", "pink"], [". The police "], ["know the car", "blue"], ["."]],
    more: ["Police have been told", "The car was insured"],
    answers: { crash: "yes", crash_date: "20 December 2026", injury: "grievous", other_vehicle_involved: "yes", other_vehicle_known: "yes", other_insured: "yes", police_told: "yes", victim_role: "pedestrian" },
    total: 250000, tiles: [["NO-FAULT", "₹2,50,000", "Fixed payment, whoever was at fault", "18 February 2027"], ["TRIBUNAL", "Tribunal decides", "Claim against the car's insurer", "20 June 2027"], ["RAHAT", "Up to ₹1,50,000", "Hospital treatment, paid for you", "27 December 2026"]] },
  { id: "hospital", tab: "A hospital stay", events: ["hospital"], hue: "teal",
    says: [["My insurer "], ["refused", "red"], [" the claim because I "], ["told them late", "sun"], [". They also kept us waiting "], ["6 hours", "teal"], [" to leave, and the hospital charged "], ["₹4,200", "pink"], [" more."]],
    more: ["Refused on 10 December"],
    answers: { hospital: "yes", health_policy: "yes", insurer_refused: "yes", refusal_reason: "late", refusal_date: "10 December 2026", discharge_wait: "6 hours", delay_charge: "4200" },
    total: 4200, tiles: [["DISCHARGE-COST", "₹4,200", "Extra charge for the late approval"], ["WRONG-REFUSAL", "The claim itself", "Refused for being late"]] },
];
