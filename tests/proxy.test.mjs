import assert from "node:assert/strict";
import test from "node:test";
import { createHandler, scriptNote, scriptOf } from "../proxy/handler.mjs";
import { createTranslator, finishReply } from "../proxy/translate.mjs";

const SITE = "https://desk.example", SECRET = "secret-key-value";
function setup(options = {}) {
  const calls = [];
  const fetcher = options.fetcher || (async (url, init) => { calls.push({ url, init, body: JSON.parse(init.body) }); return new Response("data: hi\n\n", { headers: { "content-type": "text/event-stream", "x-provider": "p" } }); });
  let time = Date.UTC(2026, 11, 23, 6);
  const handle = createHandler({ baseUrl: "https://provider.example/v1", apiKey: SECRET, model: "real-model", publicModel: "m", origins: [SITE], perVisitor: 3, perDay: 5, now: () => time, ...options, fetcher });
  const post = (body = { model: "m", messages: [{ role: "user", content: "hi" }], stream: true }, headers = {}, visitor = "a") =>
    handle(new Request("https://proxy.example/v1/chat/completions", { method: "POST", headers: { origin: SITE, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }), visitor);
  return { handle, post, calls, pass: ms => { time += ms; } };
}
test("adds our key, swaps the model and streams back", async () => {
  const { post, calls } = setup(), r = await post();
  assert.equal(r.status, 200); assert.equal(await r.text(), "data: hi\n\n");
  assert.equal(calls[0].init.headers.Authorization, `Bearer ${SECRET}`); assert.equal(calls[0].body.model, "real-model");
  assert.equal(r.headers.get("access-control-allow-origin"), SITE); assert.equal(r.headers.get("x-provider"), null);
});
test("refuses a visitor's key, other sites, other models, bad and huge bodies", async () => {
  const { post, calls } = setup();
  assert.equal((await post(undefined, { authorization: "Bearer theirs" })).status, 400);
  assert.equal((await post(undefined, { origin: "https://other.example" })).status, 403);
  assert.equal((await post({ model: "expensive", messages: [{}] })).status, 400);
  assert.equal((await post("{")).status, 400);
  assert.equal((await post({ model: "m", messages: [{ content: "x".repeat(210000) }] })).status, 413);
  assert.equal(calls.length, 0);
});
test("caps output and drops fields we did not choose", async () => {
  const { post, calls } = setup();
  await post({ model: "m", messages: [{}], max_tokens: 99999, n: 50, user: "asha", tools: [] });
  assert.equal(calls[0].body.max_tokens, 2000); assert.ok(!("n" in calls[0].body) && !("user" in calls[0].body)); assert.deepEqual(calls[0].body.tools, []);
});
test("our own model settings win over the page's", async () => {
  const { post, calls } = setup({ extra: { thinking: { type: "disabled" } } });
  await post({ model: "m", messages: [{}], thinking: { type: "enabled" } });
  assert.deepEqual(calls[0].body.thinking, { type: "disabled" });
});
test("limits each visitor and the whole day, then recovers", async () => {
  const { post, pass } = setup();
  for (let i = 0; i < 3; i++) assert.equal((await post()).status, 200);
  assert.equal((await post()).status, 429);
  pass(601000); assert.equal((await post()).status, 200); assert.equal((await post(undefined, {}, "b")).status, 200);
  const full = await post(undefined, {}, "c"); assert.equal(full.status, 429); assert.match((await full.json()).error.message, /today/);
  pass(86400000); assert.equal((await post()).status, 200);
});
test("provider failures are plain, readable by the page and never leak the key", async () => {
  for (const fetcher of [async () => { throw new Error(SECRET); }, async () => new Response(`bad key ${SECRET}`, { status: 401 }), async () => new Response("", { status: 429 })]) {
    const r = await setup({ fetcher }).post(), text = await r.text();
    assert.ok([429, 502].includes(r.status)); assert.ok(!text.includes(SECRET)); assert.equal(r.headers.get("access-control-allow-origin"), SITE);
  }
});
test("answers the browser's preflight", async () => {
  const { handle } = setup(), ask = origin => handle(new Request("https://proxy.example/v1/chat/completions", { method: "OPTIONS", headers: { origin } }));
  assert.equal((await ask(SITE)).status, 204); assert.equal((await ask("https://other.example")).status, 403);
});

const system = { role: "system", content: "rules" }, stream = (...deltas) => async () => new Response(deltas.map(delta => `data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`).join("") + "data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });
const textOf = async r => (await r.text()).split("\n").filter(l => l.startsWith("data: {")).map(l => JSON.parse(l.slice(6)).choices[0].delta.content || "").join("");
test("the script note names only what is certain", () => {
  const say = content => scriptNote(scriptOf([system, { role: "user", content }]));
  assert.match(say("நேற்று விபத்து"), /in Tamil\./);
  assert.match(say("काल माझ्या गाडीचा अपघात झाला आहे"), /in Marathi\./); assert.match(say("हाँ"), /Devanagari script/);
  assert.match(say([{ type: "text", text: "کل میری گاڑی کا حادثہ ہوا" }]), /in Urdu\./);
  assert.match(say("Kal accident ho gaya"), /^\n\nIn this message, "kal" means "yesterday"/); assert.equal(say("I crashed yesterday"), ""); assert.equal(say("Hello"), ""); assert.equal(scriptOf([{ role: "user" }]).script, "");
});
test("a weak language gets a translation with the English kept, and the visitor's words stay here", async () => {
  const seen = [];
  const { post } = setup({ fetcher: stream({ content: "You pay" }, { content: " ₹3,500." }), translate: async (...a) => { seen.push(a); return "नों ₹3,500 होनांगौ।"; } });
  const r = await post({ model: "m", messages: [system, { role: "user", content: "मोनफ्रोम क्लेमाव आं गावनो बेसेबां रां होनांगौ?" }], stream: true });
  assert.equal(await textOf(r), "नों ₹3,500 होनांगौ।\n\nIn English: You pay ₹3,500.");
  assert.deepEqual(seen, [["You pay ₹3,500.", "Bodo"]]);
});
test("tool calls, and replies already in the right script, are not translated", async () => {
  const never = () => { throw new Error("translated"); }, ask = { model: "m", messages: [system, { role: "user", content: "नमस्ते" }], stream: true };
  const tool = await setup({ fetcher: stream({ tool_calls: [{ index: 0, id: "1", function: { name: "f", arguments: "{}" } }] }), translate: never }).post(ask);
  assert.match(await tool.text(), /"tool_calls"/);
  assert.equal(await textOf(await setup({ fetcher: stream({ content: "आप ₹3,500 देंगे।" }), translate: never }).post(ask)), "आप ₹3,500 देंगे।");
});
test("an English refusal to a Tamil visitor is translated; a failed translation leaves the English", async () => {
  const script = { script: "Tamil", language: "Tamil" };
  assert.equal(await finishReply("I can't write that.", { script, translate: async () => "என்னால் எழுத முடியாது." }), "என்னால் எழுத முடியாது.");
  assert.equal(await finishReply("I can't.", { script, translate: async () => null }), "I can't.");
  assert.equal(await finishReply("hello", { script: { script: "Arabic", language: "" }, translate: async () => "x" }), "hello");
});
test("the translator refuses changed numbers, errors and too much use, and never throws", async () => {
  const make = (reply, status = 200, perDay = 100) => createTranslator({ apiKey: "k", pause: 0, perDay, fetcher: async () => new Response(JSON.stringify({ translated_text: reply }), { status }) });
  assert.equal(await make("நீங்கள் ₹3,500 (3.1)")("You pay ₹3,500 (3.1)", "Tamil"), "நீங்கள் ₹3,500 (3.1)");
  assert.equal(await make("₹३,५००")("₹3,500", "Bodo"), "₹३,५००");
  assert.equal(await make("₹35,000")("₹3,500", "Bodo"), null);
  assert.equal(await make("x", 402)("hello", "Bodo"), null); assert.equal(await make("")("hello", "Bodo"), null);
  assert.equal(await make("x")("hello", "Klingon"), null);
  const small = make("x", 200, 8); assert.equal(await small("hello", "Bodo"), "x"); assert.equal(await small("hello", "Bodo"), null);
  assert.equal(await createTranslator({ apiKey: "k", fetcher: async () => { throw new Error("down"); } })("hi", "Bodo"), null);
});
test("tells apart languages that share a script, and admits when it cannot", async () => {
  const { TEXT } = await import("../tools/live-languages.mjs"), { LANGUAGES } = await import("../engine/words.js");
  for (const [l, lines] of Object.entries(TEXT)) for (const content of lines) assert.equal(scriptOf([{ role: "user", content }]).language, LANGUAGES[l], content);
  assert.equal(scriptOf([{ role: "user", content: "हाँ" }]).language, "");
  assert.equal(scriptOf([{ role: "user", content: TEXT.brx[0] }, { role: "user", content: "नङा" }]).language, "Bodo");
});
test("the note explains a day word the model may misread", () => {
  assert.match(scriptNote(scriptOf([{ role: "user", content: "راتھ چلٲو مےٚ شراب چیتھ گاڑؠ تہٕ حادثہٕ گوو۔" }]), true), /"راتھ" means "yesterday"/);
  assert.doesNotMatch(scriptNote(scriptOf([{ role: "user", content: "हर क्लेम पर कितने पैसे देने होंगे?" }]), true), / means /);
});
test("a busy translator is asked once more, and Sindhi in the wrong letters is not shown", async () => {
  let n = 0;
  const t = createTranslator({ apiKey: "k", pause: 0, fetcher: async () => new Response(JSON.stringify({ translated_text: "ઠીક" }), { status: n++ ? 200 : 429 }) });
  assert.equal(await t("fine", "Gujarati"), "ઠીક"); assert.equal(n, 2);
  assert.equal(await finishReply("I can't.", { script: { script: "Arabic", language: "Sindhi" }, translate: async () => "मां नथो" }), "I can't.");
});
