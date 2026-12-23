// What this site shares with the sites that may call its assistant: reads only.
import { checkVehicle } from "../js/office.js";
import { ACTIONS } from "../js/actions.js";
// Exact addresses only. Put the main site's https address here before hosting.
export const CALLERS = ["http://localhost:8081"];
const RUN = { check_vehicle: checkVehicle };
export function registerActions(actions) { for (const a of ACTIONS) actions.register({ ...a, availability: "bridge", callerOrigins: CALLERS, execute: args => RUN[a.name](args || {}) }); }
