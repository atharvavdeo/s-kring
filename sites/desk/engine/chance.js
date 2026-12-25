// How strong one claim looks today, and what would make it stronger. Plain arithmetic over things the person can
// check: does the rule fit, is there still time, are the papers there, did the policy run on that day.
// It is not a forecast. No office publishes how often each kind of claim is paid, so no percentage is shown.
const RULE = 40, TIME = 20, PAPERS = 30, POLICY = 10;
export const BANDS = Object.freeze([["strong", 80, "Very good chance"], ["good", 60, "Good chance"], ["fair", 40, "Some chance"], ["low", 0, "Low chance for now"]]);
export const optional = paper => /, if /i.test(paper);

// r: a result that is open. papers: [{ id, name, have, optional }]. policy: null when the payer is not the person's own insurer,
// otherwise "on", "off" (it did not run that day) or "missing". days(date) counts from today.
export function chance(r, { papers = [], policy = null, days = () => 99 } = {}) {
  const points = [], add = (ok, say, more = {}) => points.push({ ok, say, gain: 0, ...more }); let got = 0, all = RULE, top = 100;

  const open = r.doubts || [], sure = r.state === "likely", base = sure ? RULE : Math.max(10, 28 - 6 * Math.max(0, open.length - 1)); got += base;
  if (sure) add(true, "Your answers fit the official rule.");
  else { for (const d of open) { const u = r.unsure?.find(u => u.say === d); if (!u?.note) add(false, d, { gain: (RULE - base) / open.length, fact: u?.fact }); } top = open.length > 2 ? 59 : 79; }

  const mine = (r.clocks || []).filter(c => c.who === "you" && c.date && !c.ends), late = mine.filter(c => c.passed), hard = late.find(c => !c.soft);
  if (mine.length) {
    all += TIME; const next = mine.filter(c => !c.passed).sort((a, b) => a.date < b.date ? -1 : 1)[0];
    if (hard) { add(false, "The last date has passed. Send it today, and say why it is late. Some offices accept a good reason.", { late: true, first: true }); top = Math.min(top, 55); }
    else if (late.length) { got += 12; add(false, "The best date has passed, but you can still send it. Do it today.", { late: true, first: true }); }
    else { got += TIME; const n = days(next.date); add(true, "You are still in time."); if (n <= 14) add(null, n <= 0 ? "Send it today. This is the last day." : n === 1 ? "Send it now. Only 1 day is left." : `Send it soon. Only ${n} days are left.`, { first: true }); }
  }

  const need = papers.filter(p => !p.optional), have = need.filter(p => p.have);
  if (need.length) {
    all += PAPERS; got += PAPERS * have.length / need.length;
    if (have.length) add(true, have.length === need.length ? "You have every paper they ask for." : `You have ${have.length} of ${need.length} papers.`);
    for (const p of need) if (!p.have) add(false, p.name, { gain: PAPERS / need.length, paper: p.id });
  }

  if (policy) {
    all += POLICY;
    if (policy === "on") { got += POLICY; add(true, "Your policy was running on that day."); }
    else if (policy === "off") { add(false, "The policy you saved was not running on that day. Look for another one, or check its dates.", { gain: POLICY, policy: true }); top = Math.min(top, 55); }
    else { got += 3; add(false, "Add your policy. Its number and dates then go into your letter.", { gain: POLICY - 3, policy: true }); }
  }

  const score = Math.min(top, Math.round(100 * got / all)), [band, , label] = BANDS.find(([, from]) => score >= from);
  // The most helpful first. Being late comes before everything else.
  const next = points.filter(p => p.ok !== true).sort((a, b) => !!b.first - !!a.first || b.gain - a.gain);
  return { score, band, label, good: points.filter(p => p.ok === true).map(p => p.say), next };
}
