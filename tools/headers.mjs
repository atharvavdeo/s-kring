// The safety headers of every site, used by the local server and by the hosted copy, so both behave the same.
// The page may run its own scripts only. It may call any https address, because visitors can bring
// their own model, and this computer, because that model may run here.
const LOCAL = "http://localhost:* http://127.0.0.1:*";
const PAGE = `default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob:; font-src 'self'; connect-src 'self' https: ${LOCAL}; frame-src 'self' https: ${LOCAL}; worker-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; object-src 'none'; require-trusted-types-for 'script'; trusted-types agentify-website`;
const COMMON = {
  "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "Strict-Transport-Security": "max-age=31536000",
  // "Use my location" on the first-steps page needs this site itself to be allowed.
  "Permissions-Policy": "camera=(), microphone=(self), payment=(), usb=(), geolocation=(self)",
  // Other sites' assistants must be able to read the public files.
  "Access-Control-Allow-Origin": "*",
};
// Other sites load the bridge in a hidden frame, so only that folder may be framed.
// Code an assistant is given runs in the sandbox worker, which gets no network at all.
export const RULES = [
  { source: "/((?!bridge/|runtime/sandbox-worker\\.js|ocr/worker\\.js).*)", headers: { ...COMMON, "Content-Security-Policy": `${PAGE}; frame-ancestors 'none'` } },
  { source: "/bridge/(.*)", headers: { ...COMMON, "Content-Security-Policy": PAGE } },
  // The scan reader is WebAssembly. Only its own thread may run that, and it can reach nothing but this site.
  { source: "/ocr/worker.js", headers: { ...COMMON, "Content-Security-Policy": "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'" } },
  { source: "/runtime/sandbox-worker.js", headers: { ...COMMON, "Content-Security-Policy": "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'" } },
];
// The files that never change under one name may be kept for a year. Everything else is checked each time.
export const KEEP = { source: "/(fonts|dots|icons|ocr)/(.*)", headers: { "Cache-Control": "public, max-age=604800, stale-while-revalidate=2592000" } };
export const headersFor = path => RULES.find(r => new RegExp(`^${r.source}$`).test(path)).headers;

// The app lives at /app. The landing page is at the root. Most hosts drop ".html" by themselves; Vercel needs this line.
export const APP = [{ source: "/app", destination: "/app.html" }, { source: "/reminders", destination: "/reminders.html" }];
