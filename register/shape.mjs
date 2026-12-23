// Keeps only what matters when someone claims, and only text that is safe to show.
export const PERSONAL = ["health", "health-indemnity", "health-senior", "health-topup", "critical-illness", "disease-specific", "hospital-cash", "personal-accident", "travel", "group-health", "life", "term-life", "savings-life", "ulip", "whole-life", "pension-annuity", "child-plan", "group-life", "micro-insurance", "motor", "motor-car", "motor-two-wheeler", "motor-commercial", "motor-addon"];
// Facts about price, bonus and selling are left out.
const SKIP = /premium_modes|zone_pricing|fund|charges|bonus|discount|tax|illustration|sum_insured_options|loan|brochure|allocation|return_rate|switch/;
const text = (s, max) => typeof s === "string" ? s.replace(/[\u0000-\u0008\u200b-\u200f\u202a-\u202e<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max) : "";
const link = u => { try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href.replace(/^http:/, "https:") : ""; } catch { return ""; } };
export const isUin = u => /^[A-Z0-9]{6,30}$/i.test(u || "");

export const policy = p => ({
  uin: p.uin, name: text(p.name, 160), category: p.category, approved: p.approved_on || null, page: link(p.url), summary: text(p.summary, 600),
  // "extracted": read twice and compared. "machine": one AI reading, not reviewed. Anything else: not read.
  read: p.analysis?.state === "extracted" ? "twice" : p.analysis?.state === "machine" ? "once" : "no",
  facts: Object.fromEntries((p.facts || []).filter(f => f.display && f.quote && f.status !== "not-stated" && !SKIP.test(f.key)).map(f => [f.key, { label: text(f.label, 80), say: text(f.display, 500), quote: text(f.quote, 400), clause: text(f.clause, 60), ...(f.note ? { note: text(f.note, 200) } : {}) }])),
  documents: (p.documents || []).slice(0, 4).map(d => ({ kind: d.kind, url: link(d.url) })),
});
const METRICS = ["csr_count", "claims_repudiated_pct", "claims_received", "icr_health", "complaints_reported", "complaints_resolved"];
export const insurer = (i, c) => ({
  slug: i.slug, name: text(i.name, 120), short: text(i.short_name, 80), kind: i.kind, sector: i.sector, reg_no: i.reg_no, website: link(i.website), claims_page: link(i.claims_url), complaints_page: link(i.grievance_url), page: link(i.url),
  record: (i.track_record || []).filter(m => METRICS.includes(m.metric)).map(m => ({ metric: m.metric, label: text(m.label, 80), unit: m.unit, basis: text(m.basis, 80), by_year: m.by_year, from: text((i.sources || []).find(s => s.id === m.source_ids?.[0])?.title, 200) })),
  contacts: (c?.contacts || []).filter(x => ["claim", "claims", "grievance", "customer-care", "gro"].includes(x.purpose) && x.source_url).slice(0, 20).map(x => ({ purpose: x.purpose, channel: x.channel, value: text(x.value, 160), label: text(x.label, 80), applies_to: x.applies_to, source: link(x.source_url), seen: x.fetched_at || null })),
});
