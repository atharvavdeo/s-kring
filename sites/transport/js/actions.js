// What this office can do. The page and other sites get the same reads.
export const ACTIONS = [
  { name: "check_vehicle", effect: "read", description: "Find which insurer covered a vehicle on the day of a crash. It never returns the owner.", inputSchema: { type: "object", additionalProperties: false, required: ["number", "date"], properties: { number: { type: "string", minLength: 4, maxLength: 20, description: "The number plate, such as PX 01 AB 4821." }, date: { type: "string", minLength: 3, maxLength: 40, description: "The date of the crash in the visitor's own words, such as 20 December 2026. Never fill in today unless they said it was today: ask for the date." } } } },
];
