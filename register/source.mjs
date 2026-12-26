// Reads the free IndiaInsurances API. Read-only: no request ever carries anything about a user.
// Terms (22 Dec 2026): use and build on the data with a credit and a link; at most 120 requests a minute.
export const CREDIT = { name: "IndiaInsurances", url: "https://indiainsurances.com", terms: "https://indiainsurances.com/terms" };
const ROOT = "https://indiainsurances.com/api/v1";

export function createSource({ fetcher = fetch, perMinute = 100, wait = ms => new Promise(ok => setTimeout(ok, ms)) } = {}) {
  let next = 0, calls = 0;
  async function get(path) {
    for (let i = 1; ; i++) {
      const now = Date.now(), at = Math.max(now, next); next = at + 60_000 / perMinute; if (at > now) await wait(at - now);
      try {
        calls++;
        const r = await fetcher(ROOT + path, { headers: { "User-Agent": "rules-scout/0.1", Accept: "application/json" }, redirect: "error", signal: AbortSignal.timeout(30_000) });
        if (r.status === 404) return null;
        if (r.status === 429) { next = Date.now() + 1000 * Math.min(120, Number(r.headers.get("retry-after")) || 30); throw new Error("asked to slow down"); }
        if (!r.ok) throw new Error(`answered ${r.status}`);
        return await r.json();
      } catch (e) { if (i >= 4) throw new Error(`${path}: ${e.message}`); await wait(2000 * i); }
    }
  }
  return {
    get calls() { return calls; },
    insurers: async () => (await get("/insurers")).insurers,
    insurer: slug => get(`/insurer/${encodeURIComponent(slug)}?compact=1`),
    contacts: slug => get(`/insurer/${encodeURIComponent(slug)}/contacts`),
    charts: uin => get(`/policy/${encodeURIComponent(uin)}/search?q=premium%20chart`),
    clause: id => get(`/clause/${Number(id)}`),
    policy: uin => get(`/policy/${encodeURIComponent(uin)}?compact=1&include_quotes=1`),
    async onSale() {
      const all = [];
      for (let offset = 0; offset !== null && offset < 20_000;) { const d = await get(`/policies?status=active&limit=100&offset=${offset}`); all.push(...d.results); offset = d.next_offset > offset ? d.next_offset : null; }
      return all;
    },
  };
}
