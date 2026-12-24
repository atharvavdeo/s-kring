// Every word a reminder email can hold. The page's translation files cover them too (tools/page-strings.mjs).
// Nothing a visitor types is ever put into an email, so this service cannot be used to write to strangers.
export const MAIL = Object.freeze({
  ask: "Start your reminders?", askWhy: "Someone, most likely you, asked säkring to send reminders to this address.", askGo: "Press the button to start them. If it was not you, do nothing: no more emails will come, and nothing is kept.", askButton: "Yes, remind me", askEnd: "The link works for two days.",
  subject: "A date is coming up", subjectPapers: "Papers are still missing", subjectPolicy: "A policy of yours has changed", hello: "Here is your reminder.",
  open: "Open my case", stop: "Stop the reminders and delete my address", from: "säkring gives general information from official rules, not legal advice.", last: "This was your last reminder. Your address and dates are now deleted.",
  privacy: "The app does not know your case. For the details, open it on the device where you saved it.",
});
export const KINDS = Object.freeze({
  tell: ["Last day to tell the insurer", "Call or write today, even if some papers are missing. Note the time and the name of the person."],
  send: ["Last day to send a claim", "Send what you have. You can add the missing papers later."],
  answer: ["An office should have answered", "If there is no answer, open the app. It shows what you can do about a delay."],
  renew: ["A policy ends", "Renew it before the last day, so that your cover and your waiting periods go on."],
});
export const WHEN = Object.freeze({ today: "today", tomorrow: "tomorrow", days: n => `in ${n} days`, late: "the date has passed" });
export const papersLeft = n => n === 1 ? "1 paper is still missing." : `${n} papers are still missing.`;
export const PAPERS_NEXT = "Pick one and get it this week. The app says how.";
export const CHANGED = "The insurer's public paper for this policy has changed. Compare it with your own policy, because your own paper counts.";
