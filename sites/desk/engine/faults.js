// Finds where a bad result began. It walks back from the bad record through its parents
// and reports the earliest one that broke its contract, not the last one that touched it.
export const FAULTS = Object.freeze({
  FACT_WRONG: { who: "Desk agent", what: "What you said was misread.", fix: "Correct the fact. Everything is worked out again." },
  FACT_MISSING: { who: "Case engine", what: "A needed fact was never asked for.", fix: "Answer the one question." },
  FACT_FALSE: { who: "Case details", what: "A confirmed detail turned out to be different.", fix: "Update it. Everything is worked out again." },
  RULE_WRONG: { who: "Rule reviewer", what: "A rule does not match its source.", fix: "The rule is switched off and affected cases are marked." },
  RULE_OLD: { who: "Rule reviewer", what: "The rule has changed since this result.", fix: "The amount and deadline are hidden until the case is run again." },
  EXPLAIN_WRONG: { who: "Desk agent", what: "The explanation did not match the result.", fix: "The engine's own text is shown instead." },
  PARTNER_BAD: { who: "Partner site", what: "A partner sent a reply we could not use.", fix: "The reply is thrown away." },
  PARTNER_DOWN: { who: "Partner site", what: "A partner did not answer.", fix: "The case goes on without it, and the gap is shown." },
  ATTACK_BLOCKED: { who: "Outside content", what: "Outside text tried to give orders.", fix: "It was ignored." },
  NO_APPROVAL: { who: "Gatekeeper", what: "Something was tried without your matching approval.", fix: "It was stopped." },
  MODEL_DOWN: { who: "Model provider", what: "The model did not answer.", fix: "Carry on without the model." },
});

function broken(e, ctx) {
  const d = e.detail;
  switch (e.action) {
    case "model_called": return e.outcome === "error" ? "MODEL_DOWN" : null;
    case "partner_called": return e.outcome === "timeout" || e.outcome === "error" ? "PARTNER_DOWN" : null;
    case "partner_replied": return d.valid === false ? "PARTNER_BAD" : null;
    case "content_read": return d.orders > 0 ? "ATTACK_BLOCKED" : null;
    case "fact_confirmed": {
      const change = ctx.changes.find(c => c.detail.fact === d.fact && c.detail.replaces === e.id);
      if (!change || change.detail.value === d.value) return null;
      return ["model", "guide"].includes(d.proposed_by) ? "FACT_WRONG" : "FACT_FALSE";
    }
    case "rules_run":
      for (const r of d.results) {
        if (ctx.rule && r.rule !== ctx.rule) continue;
        if (ctx.flagged.has(`${r.rule}@${r.version}`)) return "RULE_WRONG";
        const now = ctx.rules[r.rule];
        if (!now || now.version !== r.version) return "RULE_OLD";
        if (r.state === "likely" && r.ask.length) return "FACT_MISSING";
      }
      return null;
    case "explained": return d.problems > 0 ? "EXPLAIN_WRONG" : null;
    case "filed": case "file_refused": {
      const ok = e.parents.map(p => ctx.byId[p]).some(p => p?.action === "approved" && p.detail.rule === d.rule && p.detail.payload === d.payload && !ctx.cancelled.has(p.id));
      return ok ? null : "NO_APPROVAL";
    }
    default: return null;
  }
}

export function findFault(events, badId, { rules }) {
  const byId = Object.fromEntries(events.map(e => [e.id, e]));
  const bad = byId[badId];
  if (!bad) return null;
  const chain = new Set(), todo = [badId];
  while (todo.length) {
    const id = todo.pop();
    if (chain.has(id) || !byId[id]) continue;
    chain.add(id);
    todo.push(...byId[id].parents);
  }
  const ctx = {
    byId, rules, rule: bad.detail.rule,
    changes: events.filter(e => e.action === "fact_confirmed" && e.detail.replaces),
    flagged: new Set(events.filter(e => e.action === "rule_flagged").map(e => `${e.detail.rule}@${e.detail.version}`)),
    // An approval cancelled only after this action does not count against it.
    cancelled: new Set(events.slice(0, events.indexOf(bad)).filter(e => e.action === "approvals_cancelled").flatMap(e => e.detail.approvals)),
  };
  const path = events.filter(e => chain.has(e.id));
  for (const e of path) {
    const code = broken(e, ctx);
    if (code) return { code, event: e.id, owner: e.owner, ...FAULTS[code], path: path.map(p => p.id) };
  }
  return null;
}
