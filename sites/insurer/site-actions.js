// What the assistant may do on this page. Each action calls the same function as the
// page's own buttons, so the site's rules hold for both.
import { desk } from "./js/page.js";
import { FIELDS } from "./js/policy-desk.js";
import { SITUATIONS } from "./js/policy-data.js";

const none = { type: "object", properties: {}, additionalProperties: false };
const yesNo = description => ({ type: "string", enum: ["yes", "no", "unknown"], description });
const EVENTS = "'crash' is for damage to the visitor's own car, also when it hit a wall, pole or parked car. Use 'hit_someone' or 'hit_property' only when the claim is for the other person.";
const open = FIELDS.filter(f => !f.personal);

export function registerActions(actions) {
  actions.register({
    name: "get_policy_state", effect: "read", inputSchema: none, execute: () => desk.state(),
    description: "Read the policy's main facts, clause list, today's date, and the claim form with its version. Call it before answering about the form, and again in each turn that needs it: the visitor can also use the page.",
  });
  actions.register({
    name: "summarise_policy", effect: "read", inputSchema: none, execute: () => desk.summary(),
    description: "Get the main points of the policy, each with its clause number. Call it when the visitor wants a summary. Only these points may go in it.",
  });
  actions.register({
    name: "find_clauses", effect: "read", execute: args => desk.find(args),
    description: "Find the clauses about one topic, with their full text, and mark them on the page. Call it for any question about what a word or clause means.",
    inputSchema: { type: "object", additionalProperties: false, required: ["topic"], properties: { topic: { type: "string", minLength: 2, maxLength: 120, description: "A few plain English words, such as 'glass damage', or a clause number. For a pasted policy, use words in that policy's language." } } },
  });
  actions.register({
    name: "check_cover", effect: "read", execute: args => desk.checkCover(args),
    description: "Work out if an event is covered, why, and the most it could pay. Always call it for 'am I covered' or 'how much' questions. Never work these out yourself. Use 'unknown' for anything the visitor has not said. If the answer is 'depends', ask about still_to_ask.",
    inputSchema: { type: "object", additionalProperties: false, required: ["situation"], properties: {
      situation: { type: "string", enum: SITUATIONS.map(s => s.id), description: EVENTS },
      alcohol: yesNo("Had the driver been drinking?"), licence: yesNo("Did the driver hold a valid licence?"), paid_use: yesNo("Was the car carrying people or goods for payment?"), engine_water: yesNo("For floods: is the engine damaged by water?"),
      cost: { type: "string", maxLength: 40, description: "The estimate in the visitor's own words, such as '85,000' or '1.2 lakh'." } } },
  });
  actions.register({
    name: "fill_claim_form", effect: "write", execute: args => desk.fill(args),
    description: "Fill boxes on the claim form from what the visitor said. Call it only when the visitor asks for help with the form or a claim. Send only what they said, in their own words and language, never a guess. Returns what was filled, questions to ask them, and what is missing.",
    // The key answers are required, so the assistant has to look for each one in the message.
    inputSchema: { type: "object", additionalProperties: false, required: ["date", "licence", "alcohol", "hurt"], properties: Object.fromEntries(open.map(f => [f.id,
      f.options ? { type: "string", enum: f.options.map(o => o.id), description: `${f.label}. ${EVENTS}` }
      : f.kind === "yesno" ? { type: "string", enum: ["yes", "no", "not_said"], description: `${f.label}${{ alcohol: " (sharab, daaru)", hurt: " (chot, ghayal)" }[f.id] || ""}. Use not_said unless they said it, in any language.` }
      : { type: "string", minLength: 1, maxLength: f.id === "story" ? 800 : 120, description: f.id === "date" ? "The date as the visitor said it, such as '5/12/2026'. Never work out or reorder a date. For a day word in another language, send the same word or its English, such as 'yesterday'. Use not_said if they gave no day." : f.id === "cost" ? "The garage estimate as the visitor said it, in figures if they used words." : f.id === "place" ? "Where it happened. The place only, without the day." : `${f.label}.` }])) },
  });
  actions.register({
    name: "fill_my_details", effect: "write", execute: args => desk.fillMyDetails(args),
    description: "Copy the visitor's saved name, mobile number and email into the form. You never see them. Call it only when the visitor asks to use their details or to finish the form.",
    inputSchema: { type: "object", additionalProperties: false, required: ["visitor_was_driving"], properties: { visitor_was_driving: yesNo("Was the visitor the driver? Their name is used only for yes.") } },
  });
  actions.register({
    name: "undo_form_change", effect: "write", inputSchema: none, execute: () => desk.undo(),
    description: "Undo the last change to the claim form. Call it only when the visitor asks.",
  });
  actions.register({
    name: "submit_claim", effect: "irreversible", execute: args => desk.submit(args),
    description: "Send the sample claim. Call it only when the visitor says to send it. In the same turn, first call website_get_policy_state for the current version. The browser asks the visitor to confirm.",
    inputSchema: { type: "object", additionalProperties: false, required: ["expected_version"], properties: { expected_version: { type: "integer", minimum: 0, description: "The version from website_get_policy_state or a form change in this turn." } } },
  });
}
