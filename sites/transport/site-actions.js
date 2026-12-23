// What the assistant may do on this page. It only reads.
import { showVehicle } from "./js/page.js";
import { ACTIONS } from "./js/actions.js";
const RUN = { check_vehicle: showVehicle };
export function registerActions(actions) { for (const a of ACTIONS) actions.register({ ...a, execute: args => RUN[a.name](args || {}) }); }
