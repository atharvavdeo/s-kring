// A made-up bank with made-up claims. The papers follow the RBI's 2025 directions, which our
// main site's rules also cite. A claim's record holds dates only, never a name or an account.
import { show } from "../engine/dates.js";
const c = (reference, asked, complete, missing, paid) => Object.freeze({ reference, asked, complete, missing, paid });
export const CLAIMS = Object.freeze([
  c("NT-1001", "2026-11-24", "2026-12-01", [], null),
  c("NT-1002", "2026-12-15", null, ["Death certificate"], null),
  c("NT-1003", "2026-11-02", "2026-11-05", [], "2026-11-14"),
]);
export function claimPapers({ nominee }) {
  if (nominee === "yes") return { ok: true, nominee: true, papers: ["Claim form (Annex I-A)", "Death certificate", "The nominee's or survivor's identity and address proof"], note: "We do not ask a registered nominee for a will, a succession certificate or a bond.", rule: "RBI directions of 26 September 2025" };
  if (nominee === "no") return { ok: true, nominee: false, papers: ["Claim form (Annex I-B)", "Death certificate", "Identity and address proof of each claimant", "Indemnity (Annex I-C)", "No-objection from heirs who are not claiming (Annex I-D)", "Legal heir certificate, or a declaration of heirs (Annex I-E)"], note: "This is the simpler route for smaller sums. Above the bank's limit we also ask for a succession certificate, a legal heir certificate or an affidavit.", rule: "RBI directions of 26 September 2025" };
  return { ok: false, reason: "Is a nominee or survivor registered on the account? The passbook or statement says so." };
}
export function claimStatus({ reference }) {
  const plain = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), hit = CLAIMS.find(x => plain(x.reference) === plain(reference));
  if (!hit) return { ok: false, reason: "No sample claim has that reference. It looks like NT-1001 and is on your receipt." };
  return { ok: true, reference: hit.reference, asked_on: show(hit.asked), all_papers_received_on: hit.complete ? show(hit.complete) : null, papers_missing: hit.missing, paid: !!hit.paid, paid_on: hit.paid ? show(hit.paid) : null,
    say: hit.paid ? `Paid on ${show(hit.paid)}.` : hit.complete ? `We have had every paper since ${show(hit.complete)}. We have not paid yet.` : `We still need: ${hit.missing.join(", ")}.` };
}
