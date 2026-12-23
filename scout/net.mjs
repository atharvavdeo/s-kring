// Which sites are official. No model is used here, and pages are read by crawl.py.
import { isIP } from "node:net";
import { createHash } from "node:crypto";

const AGENT = "rules-scout/0.1";
export const hash = text => createHash("sha256").update(text).digest("hex").slice(0, 16);

// Address endings that only a government can register. "go" is reserved for government in some
// countries and open to anyone in others, so those countries are listed.
const GOV = ["gov", "gouv", "gob", "gub", "govt", "gv", "guv", "government"], GO = new Set(["ke", "tz", "ug", "jp", "kr", "th", "id", "cr"]);
const EXTRA = { ca: ["gc.ca", "canada.ca"], ch: ["admin.ch"], de: ["bund.de"], in: ["nic.in"], us: ["gov"], gb: ["gov.uk", "nhs.uk"], fr: ["service-public.fr"] };
export const endings = cc => { const c = cc.toLowerCase(); return [...GOV.map(g => `${g}.${c}`), ...(GO.has(c) ? [`go.${c}`] : []), ...(EXTRA[c] || [])]; };
export const isGovernment = (host, cc) => endings(cc).some(d => host.toLowerCase() === d || host.toLowerCase().endsWith("." + d));
export const site = host => host.toLowerCase().replace(/^www\./, "");
// "government": the address itself proves it. "listed": Wikidata or a government page confirms it.
export function standing(url, cc, listed) {
  let u; try { u = new URL(url); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || isIP(u.hostname.replace(/[[\]]/g, ""))) return null;
  if (isGovernment(u.hostname, cc)) return "government";
  return [...listed].some(d => site(u.hostname) === d || u.hostname.endsWith("." + d)) ? "listed" : null;
}

// Asks Wikidata, in one question, for the official websites of these bodies. A site counts only
// if Wikidata places the body in this country. Bodies are matched by name or by web address.
export async function officialSites(bodies, cc, { lang = "en", fetcher = fetch, note = () => {} } = {}) {
  const text = s => JSON.stringify(String(s).replace(/[\u0000-\u001f\\]/g, " ").slice(0, 150)), names = new Set(), urls = new Set();
  for (const b of bodies) {
    for (const [n, l] of [[b.name, "en"], [b.local_name, lang]]) if (n) for (const part of [n, ...String(n).split(/\s*[(/)–]\s*/)]) if (part.trim().length > 3) names.add(`${text(part.trim())}@${l}`);
    try { const h = site(new URL(b.site).hostname); if (/^[a-z0-9.-]+$/.test(h)) for (const s of ["https", "http"]) for (const w of ["www.", ""]) for (const e of ["", "/"]) urls.add(`<${s}://${w}${h}${e}>`); } catch { /* no usable address */ }
  }
  if (!names.size && !urls.size) return [];
  // Two small questions are answered in a second; one large question times out.
  const ask = async start => {
    const query = `SELECT DISTINCT ?x ?w WHERE { ${start} ?x wdt:P17 ?c; wdt:P856 ?w. ?c wdt:P297 ?iso. FILTER(?iso = "${cc.toUpperCase()}") FILTER NOT EXISTS { ?x wdt:P576 ?ended } } LIMIT 200`;
    for (let i = 1; ; i++) {
      try {
        const r = await fetcher("https://query.wikidata.org/sparql", { method: "POST", headers: { "User-Agent": AGENT, Accept: "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ query }), signal: AbortSignal.timeout(20_000) });
        if (!r.ok) throw new Error(`answered ${r.status}`);
        return (await r.json()).results.bindings.flatMap(b => { try { return [{ id: b.x.value.split("/").pop(), url: new URL(b.w.value).href.replace(/^http:/, "https:") }]; } catch { return []; } });
      } catch (e) { if (i === 2) { note(`Wikidata could not be asked: ${e.message}`); return []; } await new Promise(ok => setTimeout(ok, 2000)); }
    }
  };
  return (await Promise.all([names.size && ask(`VALUES ?n { ${[...names].join(" ")} } ?x rdfs:label|skos:altLabel ?n.`), urls.size && ask(`VALUES ?w { ${[...urls].join(" ")} } ?x wdt:P856 ?w.`)].filter(Boolean))).flat();
}
