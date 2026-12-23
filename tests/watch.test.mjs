// Error reports must never carry what a person said, typed or got as a result.
import test from "node:test";
import assert from "node:assert/strict";
Object.assign(globalThis, { document: { documentElement: { dataset: {} }, getElementById: () => null }, location: new URL("http://localhost:8081/app?name=Priya#results") });
const { clean, count, plain, strip, trim, watching } = await import("../sites/desk/js/watch.js");
const SECRET = ["Ramesh", "Pune", "Priya", "98200", "example.com", "star-health", "cancer"], free = x => { const t = JSON.stringify(x); for (const w of SECRET) assert.ok(!t.includes(w), `${w} is in ${t}`); };

test("an error message loses quoted text, addresses and long numbers, and keeps the code words", () => {
  assert.equal(clean("Cannot read properties of undefined (reading 'date')"), "Cannot read properties of undefined (reading 'date')");
  for (const m of [`Unexpected token 'M', "My father Ramesh"... is not valid JSON`, "bad value “Ramesh of Pune”", "no reply for Ramesh@example.com", "call 9820012345", `open quote "Ramesh from Pune`]) free(clean(m));
});
test("a web address loses its question part, its place on the page and any policy or office named in it", () => {
  assert.equal(plain("http://localhost:8081/app?name=Priya#results"), "http://localhost:8081/app"); assert.equal(plain("http://localhost:8081/data/policies/star-health.json"), "http://localhost:8081/data"); assert.equal(plain("https://example.com/Priya"), "elsewhere");
});
test("reports and page timings go out without the person's own words", () => {
  free(strip({ user: { id: "Priya" }, breadcrumbs: [{ message: "Ramesh" }], extra: { a: "Pune" }, message: 'x "Ramesh in Pune"', request: { url: "http://localhost:8081/app?name=Priya", headers: { Referer: "https://example.com" }, data: "cancer" }, exception: { values: [{ value: 'bad "Ramesh in Pune"', stacktrace: { frames: [{ filename: "https://example.com/x.js", vars: { a: "cancer" } }] } }] } }));
  free(trim({ transaction: "/app#Priya", contexts: { trace: { data: { "lcp.element": "Ramesh", "cls.source.1": "Pune", "url.full": "https://example.com" } } }, spans: [{ op: "resource.fetch", description: "/data/policies/star-health.json" }, { op: "paint", data: { "ui.element.name": "cancer" } }] }));
});
test("nothing is watched on a developer's computer", () => { assert.equal(watching(), false); assert.doesNotThrow(() => count("visit")); });
