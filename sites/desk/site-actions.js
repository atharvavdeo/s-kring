// What the assistant may do on this page. Each action calls the same function as the page's
// own buttons. The assistant can note details, but only the person can confirm them. It has no
// action for approving or sending a letter, and it never sees names, phone numbers or addresses.
import { desk } from "./js/page.js";

const none = { type: "object", properties: {}, additionalProperties: false };
const one = (name, description, more = {}) => ({ type: "object", additionalProperties: false, required: [name], properties: { [name]: { type: "string", minLength: 1, maxLength: 120, description, ...more } } });
// Everything shown to the assistant is kept, so its replies can be checked against it.
const heard = work => async args => { const r = await work(args || {}); desk.heard(JSON.stringify(r)); return r; };

export function registerActions(actions) {
  const add = (name, effect, description, inputSchema, work) => actions.register({ name, effect, description, inputSchema, execute: heard(work) });
  add("get_case", "read", "Read the case: country, today's date, confirmed details, results with amounts and dates, the next question, and the ids of details you can note. Call it first in every turn: the visitor can also use the page.", none, () => desk.state());
  add("choose_country", "write", "Set the country whose rules apply. Call it only when the visitor names a country other than the one in the case. It starts a new case if the country changes.", one("country", "Country code.", { enum: ["IN", "US", "CA"] }), a => desk.setCountry(a.country));
  // The browser shows what was read and waits for the person's yes before this runs (site.js).
  add("note_details", "irreversible", "Write down what the visitor said. The browser shows them how it was read, and it counts only when they say yes. Send every detail in their message in one call, including the event itself: the death, the hospital stay or the crash. Send only what they said, never a guess. Returns the new results and the next question.", {
    type: "object", additionalProperties: false, required: ["details"], properties: { details: { type: "array", minItems: 1, maxItems: 40, items: { type: "object", additionalProperties: false, required: ["detail", "said"], properties: {
      detail: { type: "string", maxLength: 40, description: "An id from details_you_can_note." },
      said: { type: "string", minLength: 1, maxLength: 120, description: "What they said: yes, no, don't know, one of the listed choices, or the amount, date or length of time in their own words, such as '5/12/2026' or '4 lakh'. Copy a date as they wrote it: '5/12/2026' stays '5/12/2026', and a named month stays a word, such as '12 November 2026'. A date belongs only to the event it was said about: the day a surveyor came is not the day of the crash. For a day word in another language, send its English, such as 'yesterday'." } } } } } }, () => desk.confirmWaiting());
  add("explain_result", "read", "Get one result in full: why it applies, amount, dates, papers and steps. It also opens it on the page. Call it before explaining a result.", one("result", "A result id from get_case."), a => desk.explain(a.result));
  add("find_policy", "read", "Find an insurance policy sold in India by its name, insurer or product number. Returns matches for the visitor to pick from.", one("name", "Policy name, insurer, or UIN."), a => desk.findPolicy(a.name));
  add("open_policy", "read", "Open one policy: how soon to tell the insurer, what it covers, waiting times and papers, each with its clause. The words come from the insurer's policy paper.", one("uin", "The product number from find_policy."), a => desk.openPolicy(a.uin));
  add("find_hospital_lists", "read", "Get the official hospital list of a health insurer in India, the government lists, and what to ask the hospital. It never recommends a hospital.", one("insurer", "The health insurer's name, or 'none'."), a => desk.findHospitals(a.insurer));
  add("show_checklist", "read", "Open a checklist on the page and read it. 'first_hour' is what to do right after a road crash: call it at once when a crash has just happened. 'papers' is every paper the open results need, in one list.", one("list", "Which list.", { enum: ["first_hour", "papers"] }), a => desk.checklist(a.list));
  add("open_letter", "write", "Open the ready letter for one result, so the visitor can check, change and approve it. Call it only when the visitor wants a letter. You cannot approve or send it.", one("result", "A result id from get_case."), a => { const r = desk.openLetter(a.result); return r.ok ? { ok: true, next: "The letter is open on the page. The visitor adds their name there, approves it and sends it." } : r; });
}
