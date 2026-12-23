// What this site shares with the sites that may call its assistant: four reads of the sample
// policy. A caller cannot fill in or send the claim form, or see anyone's saved details.
import { PolicyDesk } from "../js/policy-desk.js";
import { SITUATIONS } from "../js/policy-data.js";

// Exact addresses only. Put the main site's https address here before hosting.
export const CALLERS = ["http://localhost:8081"];
const desk = new PolicyDesk();
const yesNo = description => ({ type: "string", enum: ["yes", "no", "unknown"], description });

export function registerActions(actions) {
  const share = (name, description, inputSchema, execute) => actions.register({ name, effect: "read", availability: "bridge", description, inputSchema, callerOrigins: CALLERS, execute });
  // No form, because the hidden frame never sees the visitor's own page.
  share("get_policy_state", "Read the policy's main facts, its clause list and today's date.", { type: "object", properties: {}, additionalProperties: false }, () => { const { today, today_words, policy_source, policy, clauses } = desk.state(); return { today, today_words, policy_source, policy, clauses }; });
  share("summarise_policy", "Get the main points of the policy, each with its clause number.", { type: "object", properties: {}, additionalProperties: false }, () => desk.summary());
  share("find_clauses", "Find the clauses about one topic, with their full text.", { type: "object", additionalProperties: false, required: ["topic"], properties: { topic: { type: "string", minLength: 2, maxLength: 120, description: "A few plain English words, or a clause number." } } }, args => desk.find(args));
  share("check_cover", "Work out if an event is covered, why, and the most it could pay. Use 'unknown' for anything not said.", { type: "object", additionalProperties: false, required: ["situation"], properties: {
    situation: { type: "string", enum: SITUATIONS.map(s => s.id), description: "'crash' is damage to the visitor's own car." },
    alcohol: yesNo("Had the driver been drinking?"), licence: yesNo("Did the driver hold a valid licence?"), paid_use: yesNo("Was the car carrying people or goods for payment?"), engine_water: yesNo("For floods: is the engine damaged by water?"),
    cost: { type: "string", maxLength: 40, description: "The repair estimate, such as '85,000'." } } }, args => desk.checkCover(args));
}
