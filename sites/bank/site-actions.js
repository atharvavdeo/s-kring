// What the assistant may do on this page. It only reads.
import { showPapers, showClaim } from "./js/page.js";
import { ACTIONS } from "./js/actions.js";
const RUN = { claim_papers: showPapers, claim_status: showClaim };
export function registerActions(actions) { for (const a of ACTIONS) actions.register({ ...a, execute: args => RUN[a.name](args || {}) }); }
