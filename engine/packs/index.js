// The countries with hand-checked rules. Drafts made by the scout are kept apart, in scout/packs.
import { FACTS } from "../facts.js";
import { RULES } from "../rules/index.js";
import * as us from "./us.js";
import * as ca from "./ca.js";
export const PACKS = Object.freeze({
  IN: { name: "India", facts: FACTS, rules: RULES },
  US: { name: "United States", facts: us.FACTS, rules: us.RULES },
  CA: { name: "Canada", facts: ca.FACTS, rules: ca.RULES },
});
