// What this office can do. The page and other sites get the same reads.
export const ACTIONS = [
  { name: "claim_papers", effect: "read", description: "List the papers the bank needs after an account holder dies.", inputSchema: { type: "object", additionalProperties: false, required: ["nominee"], properties: { nominee: { type: "string", enum: ["yes", "no", "unknown"], description: "Is a nominee or survivor registered on the account?" } } } },
  { name: "claim_status", effect: "read", description: "Find where a claim stands: when every paper arrived, what is missing, and if it was paid.", inputSchema: { type: "object", additionalProperties: false, required: ["reference"], properties: { reference: { type: "string", minLength: 3, maxLength: 20, description: "The claim reference, such as NT-1001." } } } },
];
