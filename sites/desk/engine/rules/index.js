import { DEATH_RULES } from "./death.js";
import { CAR_RULES } from "./car.js";
import { HOSPITAL_RULES, COMPLAINT_RULES } from "./hospital.js";
import { WORK_RULES } from "./work.js";
import { SAVINGS_RULES } from "./savings.js";
import { BANK_RULES } from "./bank.js";
export const RULES = Object.freeze([...DEATH_RULES, ...WORK_RULES, ...SAVINGS_RULES, ...CAR_RULES, ...HOSPITAL_RULES, ...COMPLAINT_RULES, ...BANK_RULES]);
export const RULE_BY_ID = Object.freeze(Object.fromEntries(RULES.map(r => [r.id, r])));
