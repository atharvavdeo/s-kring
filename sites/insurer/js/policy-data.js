// A made-up policy from a made-up insurer. Written for this demo, not copied from any insurer.
export const POLICY = Object.freeze({
  insurer: "Kestrel Motor (sample insurer)",
  number: "KM-SAMPLE-204817",
  holder: "Asha Rao",
  car: "Blue hatchback, 2023",
  start: "2026-04-01", end: "2027-03-31",
  carValue: 620000,
  deductible: { compulsory: 1000, chosen: 2500 },
  bought: ["Damage to your own car", "Harm to other people and their property", "Roadside help"],
  notBought: ["Full parts cover (no cut for age of parts)", "Engine and water cover", "Personal accident cover for the owner-driver"],
});

const c = (id, group, title, text, plain, words) => Object.freeze({ id, group, title, text, plain, words });
export const CLAUSES = Object.freeze([
  c("1.1", "What is covered", "Damage to your car", "We pay to repair or replace your car if it is damaged by collision, overturning, fire, lightning, flood, storm, or a malicious act by another person.", "Crashes, fire, storms, floods and vandalism are covered.", "crash accident collision dent scratch fire flood storm repair damage own takkar aag baarish nuksan"),
  c("1.2", "What is covered", "Theft", "We pay the car's insured value, less the deductions in section 3, if the car is stolen and is not found within 90 days of the police report.", "A stolen car is paid for after 90 days, if it has not been found.", "theft stolen steal chori chor missing"),
  c("1.3", "What is covered", "The most we pay", "The most we pay for your car in one policy year is the insured value shown in the schedule, which is ₹6,20,000.", "The limit for your own car is ₹6,20,000 a year.", "maximum limit most value idv total loss written off kitna"),
  c("1.4", "What is covered", "Glass", "Damage to glass alone is covered. The deductions in section 3 still apply.", "A broken windscreen is covered, less your share.", "glass windscreen window sheesha crack"),
  c("2.1", "Other people", "Injury or death of other people", "We pay what a court or tribunal orders you to pay for the injury or death of another person caused by your car. This has no fixed limit.", "If you hurt someone, we pay what the tribunal orders.", "hurt injured someone pedestrian third party death person hit victim ghayal"),
  c("2.2", "Other people", "Damage to other people's property", "We pay up to ₹7,50,000 for damage your car causes to another person's property.", "Damage to someone else's things is covered up to ₹7,50,000.", "other car property wall third party damage doosri gaadi"),
  c("3.1", "What you pay", "Your share of each claim", "You pay the first ₹3,500 of every claim for your own car. This is ₹1,000 set by us and ₹2,500 that you chose for a lower premium.", "You pay the first ₹3,500 each time.", "deductible excess share pay first voluntary compulsory kitna dena"),
  c("3.2", "What you pay", "Cut for the age of parts", "When we replace a part we reduce the payment for its age. You did not buy full parts cover, so this applies to rubber, plastic, fibre and metal parts. Glass is not reduced.", "We pay less for older parts, so expect to pay some of the parts bill.", "depreciation zero dep parts plastic rubber age old bumper full parts"),
  c("4.1", "What is not covered", "Wear and breakdown", "We do not pay for wear, rust, or mechanical or electrical breakdown that was not caused by an event in section 1.", "Breakdowns and wear are not covered.", "breakdown wear rust mechanical battery clutch engine failure kharab"),
  c("4.2", "What is not covered", "Alcohol and drugs", "We do not pay for damage to your car if the driver was under the influence of alcohol or drugs.", "No payment for your car if the driver had been drinking.", "drunk drinking alcohol drugs sharab daru"),
  c("4.3", "What is not covered", "Licence", "We do not pay for damage to your car if the driver did not hold a valid licence for that class of vehicle on the day.", "The driver needs a valid licence on that day.", "licence license expired learner dl permit"),
  c("4.4", "What is not covered", "Water in the engine", "We do not pay for engine damage caused by starting or driving the car in water. You did not buy engine and water cover.", "If the engine is ruined by water, it is not covered. Do not start a flooded car.", "engine water flood waterlogged rain hydrostatic start paani baarish"),
  c("4.5", "What is not covered", "Paid use", "We do not pay if the car was being used to carry passengers or goods for payment.", "Taxi or delivery use is not covered.", "taxi cab commercial delivery hire rent paid business"),
  c("5.1", "Making a claim", "Tell us within 48 hours", "Tell us within 48 hours of the event. If you are late, tell us why. We will not refuse a genuine claim only because you told us late.", "Tell us within 48 hours. If you are late, still claim and say why.", "tell inform report when deadline late 48 hours time kab der"),
  c("5.2", "Making a claim", "Do not repair first", "Do not start repairs until our surveyor has seen the car or we have agreed in writing.", "Wait for the surveyor before repairing.", "repair garage surveyor inspection before fix mechanic"),
  c("5.3", "Making a claim", "Police report", "We need a police report for theft, for any injury, and for damage to other people's property.", "Theft, injury and damage to others need a police report.", "police fir report theft injury thana"),
  c("5.4", "Making a claim", "Papers", "Send the claim form, registration certificate, driving licence, garage estimate and photos.", "Claim form, registration, licence, estimate and photos.", "documents papers photos estimate rc needed kagaz"),
  c("6.1", "Your premium", "No-claim discount", "Your discount for claim-free years returns to zero at the next renewal if we pay a claim for damage to your car.", "One paid claim removes your no-claim discount at renewal.", "ncb no claim bonus discount renewal premium small claim worth"),
  c("6.2", "Your premium", "Personal accident cover", "This policy does not include personal accident cover for the owner-driver.", "Your own injury or death while driving is not covered here.", "myself driver injury owner personal accident pa cover khud"),
  c("7.1", "If you disagree", "Complaints", "Write to our grievance officer. If you are not satisfied, or do not hear within one month, you can go to the Insurance Ombudsman for free.", "Complain to us first, then to the Ombudsman for free.", "complain complaint refuse rejected ombudsman shikayat"),
]);
export const SITUATIONS = Object.freeze([
  { id: "crash", label: "A crash damaged my car" }, { id: "hit_someone", label: "My car hurt someone" }, { id: "hit_property", label: "My car damaged someone's property" },
  { id: "theft", label: "My car was stolen" }, { id: "flood", label: "Flood or rain damage" }, { id: "fire", label: "Fire" },
  { id: "glass", label: "Only glass is broken" }, { id: "breakdown", label: "The car broke down" },
]);
