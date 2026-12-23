// Tells the maker when a page breaks or is slow, and counts visits. It never sends what anyone says, types, picks or gets as a result.
// It stays off when the visitor or their browser asks for that, and on a developer's own computer.
const DSN = "https://f2b79d93d682e1853207f7e728b1198e@o4512339051806720.ingest.de.sentry.io/4512653237878864", RELEASE = "dev"; // the address is public by design: it can only receive
const root = document.documentElement, kept = () => { try { return localStorage.getItem("sakring-watch"); } catch { return null; } };
const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), refused = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
export const watching = () => kept() !== "off" && !refused && (!local || kept() === "on");

// An error message can quote the text that caused it. Only short code words may stay between quotes, and no long numbers.
export const clean = text => String(text ?? "").replace(/(["'`“‘])((?:(?!\1|[”’]).)*)(["'`”’]|$)/g, (all, a, inside, b) => /^[\w.$#-]{0,40}$/.test(inside) ? all : `${a}…${b}`).replace(/\S+@\S+/g, "…").replace(/\d{4,}/g, "…").slice(0, 240);
export const plain = url => { try { const u = new URL(url, location.href); return u.origin === location.origin ? u.origin + u.pathname.replace(/\/data\/.*/, "/data") : u.protocol === "chrome-extension:" ? "extension" : "elsewhere"; } catch { return ""; } };
export function strip(event) {
  delete event.user; delete event.breadcrumbs; delete event.extra; delete event.logentry; if (event.message) event.message = clean(event.message);
  if (event.request) event.request = { url: plain(event.request.url), headers: { "User-Agent": event.request.headers?.["User-Agent"] || "" } };
  for (const e of event.exception?.values || []) { e.value = clean(e.value); for (const f of e.stacktrace?.frames || []) { f.filename = plain(f.filename); delete f.vars; } }
  return event;
}
// From a page's timing, only its own loading: no single files, no clicked elements.
export function trim(event) {
  strip(event); event.transaction = location.pathname; event.spans = (event.spans || []).filter(s => /^(browser|paint|ui\.long)/.test(s.op || "")); const d = event.contexts?.trace?.data;
  for (const data of [d, ...event.spans.map(s => s.data)]) for (const k of Object.keys(data || {})) if (/element|url|referrer|selector|target|script|query|user|source\.|lcp\.id/i.test(k)) delete data[k];
  return event;
}

// The browser's family only, so a fault in one of them can be found. Not its version or the device.
const ua = navigator.userAgent || "", seen = `${/Firefox/.test(ua) ? "Firefox" : /Edg\//.test(ua) ? "Edge" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "other"}${/Mobi|Android/.test(ua) ? ", phone" : ""}`;
let kit = null, early = [], waiting = [];
const hold = e => { if (early.length < 5) early.push(e.error || e.reason); };
export function count(name, attributes = {}) { if (!watching()) return; if (kit) kit.metrics.count(name, 1, { attributes }); else if (waiting.length < 30) waiting.push([name, attributes]); }
async function start() {
  const S = await import("../watch/sentry.js"); if (!watching()) return;
  S.init({
    dsn: DSN, release: `sakring@${RELEASE}`, environment: local ? "development" : location.hostname === "sakring.vercel.app" ? "production" : "preview",
    defaultIntegrations: false, integrations: [S.eventFiltersIntegration(), S.functionToStringIntegration(), S.globalHandlersIntegration(), S.linkedErrorsIntegration(), S.dedupeIntegration(), S.httpContextIntegration(), S.browserSessionIntegration(),
      S.browserTracingIntegration({ instrumentNavigation: false, traceFetch: false, traceXHR: false, enableInp: false, enableLongAnimationFrame: false, linkPreviousTrace: "off" })],
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false, genAI: { inputs: false, outputs: false } }, maxBreadcrumbs: 0, initialScope: { tags: { browser: seen } }, tracePropagationTargets: [],
    traceLifecycle: "static", tracesSampleRate: local ? 1 : .2, beforeSend: event => watching() ? strip(event) : null, beforeSendTransaction: event => watching() ? trim(event) : null, beforeSendMetric: m => watching() ? m : null,
  });
  kit = S; removeEventListener("error", hold); removeEventListener("unhandledrejection", hold); for (const e of early) S.captureException(e); for (const [n, a] of waiting) S.metrics.count(n, 1, { attributes: a }); early = waiting = [];
}

// What is counted: that something was opened, never which event, answer or result.
const app = !!document.getElementById("menu"), PRESSED = [["[data-event]", "case_started"], ["#talk, [data-talk]", "assistant_opened"], ["[data-speak], #voices button", "voice_used"], ["#look-swap, [data-look-is]", "look_changed"], ["#look-keep", "look_kept"], [".star", "github_opened"], ["a[rel~=me]", "maker_opened"], ["#bar a[href=app], .acts a, .card", "app_opened"]];
if (watching()) {
  addEventListener("error", hold); addEventListener("unhandledrejection", hold);
  count("visit", { page: app ? "app" : "home", ...(app ? { look: root.dataset.look, language: root.lang } : {}) });
  document.addEventListener("click", e => { const hit = PRESSED.find(([q]) => e.target.closest?.(q)); if (hit) count(hit[1]); }, true);
  addEventListener("viewchange", e => count("view", { view: e.detail }));
  const go = () => (globalThis.requestIdleCallback || (f => setTimeout(f, 400)))(() => start().catch(() => { early = waiting = []; }), { timeout: 4000 });
  if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
}
const box = document.getElementById("reports");
if (box) { box.checked = kept() !== "off" && !refused; box.disabled = refused; box.addEventListener("change", () => { try { if (box.checked) localStorage.removeItem("sakring-watch"); else localStorage.setItem("sakring-watch", "off"); } catch { /* private window */ } }); }
