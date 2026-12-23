// Reading aloud through the proxy: Rime for the United States and Canada, Sarvam for India, and nothing in public.
import test from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises";
import { MOST, createSpeaker, speechRequest } from "../proxy/speech.mjs"; import { createHandler } from "../proxy/handler.mjs";
const keys = { rimeKey: "r", sarvamKey: "s" }, by = (lang, country) => speechRequest({ text: "Hello", lang, country }, keys)?.by || null;
test("each country gets its own voice maker", () => {
  for (const c of ["US", "CA"]) for (const l of ["en", "fr", "es"]) assert.equal(by(l, c), "rime"); for (const l of ["en", "hi", "ta", "or"]) assert.equal(by(l, "IN"), "sarvam");
  assert.equal(by("hi", "US"), "sarvam"); assert.equal(by("ur", "IN"), null); assert.equal(by("fr", "IN"), null);
  const us = speechRequest({ text: "Hello", lang: "en", country: "US" }, keys), india = speechRequest({ text: "ନମସ୍କାର", lang: "or", country: "IN" }, keys); assert.equal(us.body.modelId, "coda"); assert.equal(india.body.model, "bulbul:v4-flash"); assert.equal(india.body.language_code, "od-IN");
  assert.ok(!JSON.stringify(us).includes('"s"') && !JSON.stringify(india).includes("Bearer"));
});
test("long texts, a spent day and errors give nothing, so the page uses its own voice", async () => {
  let n = 0; const ok = async () => { n++; return new Response(new Uint8Array([1, 2])); }, speak = createSpeaker({ ...keys, perDay: 1500, fetcher: ok }), ask = text => speak({ text, lang: "en", country: "US" });
  assert.equal(await ask("x".repeat(MOST + 1)), null); assert.equal((await ask("x".repeat(MOST))).length, 2); assert.equal(await ask("x".repeat(MOST)), null); assert.equal(await ask(""), null); assert.equal(n, 1);
  assert.equal(await createSpeaker({ ...keys, fetcher: async () => new Response("", { status: 401 }) })({ text: "a", lang: "en", country: "US" }), null); assert.equal(createSpeaker({}), null);
});
test("without a speaker the service offers no voice and refuses to speak", async () => {
  const at = "http://localhost:8081", call = (h, path, init = {}) => h(new Request(`http://p/v1/${path}`, { ...init, headers: { origin: at } })), base = { baseUrl: "http://m", apiKey: "", model: "m", publicModel: "m", origins: [at] }, post = { method: "POST", body: JSON.stringify({ text: "Hi", lang: "en", country: "US" }) };
  const off = createHandler(base); assert.equal((await (await call(off, "models")).json()).voice, false); assert.equal((await call(off, "speak", post)).status, 404);
  const on = createHandler({ ...base, speak: async () => new Uint8Array([1]) }); assert.equal((await (await call(on, "models")).json()).voice, true); const r = await call(on, "speak", post); assert.equal(r.status, 200); assert.equal(r.headers.get("content-type"), "audio/mpeg"); assert.equal((await call(on, "speak", { method: "POST", body: "no" })).status, 503);
});
test("the public copy never speaks through a paid service", async () => assert.doesNotMatch(await readFile(new URL("../proxy/api/model.mjs", import.meta.url), "utf8"), /speech|speak|RIME/i));
