import assert from "node:assert/strict";
import test from "node:test";
import { createHandler, scriptNote, scriptOf } from "../proxy/handler.mjs";
import { createTranslator, finishReply } from "../proxy/translate.mjs";

const SITE = "https://desk.example", SECRET = "secret-key-value";
function setup(options = {}) {
  const calls = [];
  const fetcher = options.fetcher || (async (url, init) => { calls.push({ url, init, body: JSON.parse(init.body) }); return new Response("data: hi\n\n", { headers: { "content-type": "text/event-stream", "x-provider": "p" } }); });
  let time = Date.UTC(2026, 11, 23, 6);
  const handle = createHandler({ baseUrl: "https://provider.example/v1", apiKey: SECRET, model: "real-model", publicModel: "m", origins: [SITE], perVisitor: 3, perDay: 5, pauses: [1, 1], now: () => time, ...options, fetcher });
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
  assert.match(await (await post({ model: "m", messages: [{ content: "x".repeat(210000) }] })).text(), /too long for the/);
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
const byCode = r => r.headers.get("x-answered-by") === "script";
test("limits each visitor and the whole day, then code answers, then the model is back", async () => {
  const { post, pass, handle } = setup(), left = async v => (await (await handle(new Request("https://proxy.example/v1/models", { headers: { origin: SITE } }), v)).json()).free;
  assert.deepEqual(await left("a"), { left: 3, day: 40 });
  for (let i = 0; i < 3; i++) assert.equal(byCode(await post()), false);
  assert.equal((await left("a")).left, 0); const spent = await post(); assert.equal(spent.status, 200); assert.ok(byCode(spent)); assert.match(await spent.text(), /data: \[DONE\]/);
  pass(601000); assert.equal(byCode(await post()), false); assert.equal(byCode(await post(undefined, {}, "b")), false);
  assert.ok(byCode(await post(undefined, {}, "c")), "the day's total is used up"); pass(86400000); assert.equal(byCode(await post()), false);
});
test("one visitor cannot use more than a day's share, however slowly they ask", async () => {
  const { post, pass } = setup({ perVisitorDay: 4, perDay: 100 }); let used = 0;
  for (let i = 0; i < 8; i++) { if (!byCode(await post())) used++; pass(700000); } assert.equal(used, 4); assert.equal(byCode(await post(undefined, {}, "b")), false);
});
test("the steps of one message count once, and cannot go on for ever", async () => {
  const { post, calls, handle } = setup(), step = { model: "m", stream: true, messages: [{ role: "user", content: "hi" }, { role: "assistant", tool_calls: [{ id: "1", type: "function", function: { name: "f", arguments: "{}" } }] }, { role: "tool", tool_call_id: "1", content: "{}" }] };
  await post(); for (let i = 0; i < 9; i++) assert.equal(byCode(await post(step)), false); assert.ok(byCode(await post(step))); assert.equal(calls.length, 10);
  assert.equal((await (await handle(new Request("https://proxy.example/v1/models", { headers: { origin: SITE } }), "a")).json()).free.left, 2);
  assert.equal(byCode(await post(step, {}, "new")), false, "another copy of the server saw the first step");
});
test("when the provider fails, is slow or sends an error as a reply, code answers and nothing leaks", async () => {
  const sse = body => new Response(body, { headers: { "content-type": "text/event-stream" } });
  for (const fetcher of [async () => { throw new Error(SECRET); }, async () => new Response(`bad key ${SECRET}`, { status: 401 }), async () => new Response("", { status: 429 }), async () => sse(`data: {"error":{"message":"${SECRET}"}}\n\n`), async () => sse(""), async () => sse(new ReadableStream({ pull() { return new Promise(() => {}); } }))]) {
    const r = await setup({ fetcher, firstWords: 40 }).post(), text = await r.text();
    assert.equal(r.status, 200); assert.ok(byCode(r)); assert.ok(!text.includes(SECRET)); assert.equal(r.headers.get("access-control-allow-origin"), SITE);
  }
});
test("a busy model is asked again before code takes over, and the extension gets an honest no", async () => {
  let n = 0; const busy = setup({ pauses: [1, 1], fetcher: async () => ++n < 3 ? new Response("", { status: 429 }) : new Response("data: {\"choices\":[]}\n\n", { headers: { "content-type": "text/event-stream" } }) }); assert.equal(byCode(await busy.post()), false); assert.equal(n, 3);
  const r = await setup({ apiKey: "" }).post({ model: "m", messages: [{ role: "user", content: "Explain this page" }], response_format: { type: "json_object" } }); assert.equal(r.status, 503); assert.match((await r.json()).error.message, /resting/);
});
test("without a key the service still answers, and says so", async () => {
  const { post, handle, calls } = setup({ apiKey: "" }); assert.ok(byCode(await post())); assert.equal(calls.length, 0);
  const about = await (await handle(new Request("https://proxy.example/v1/models", { headers: { origin: SITE } }), "a")).json(); assert.equal(about.ready, false); assert.equal(about.free.left, 0);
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
test("a request for one whole answer gets more time than a chat", async () => {
  const fetcher = async (url, { signal }) => new Promise((ok, no) => { signal.addEventListener("abort", () => no(new Error("late"))); setTimeout(() => ok(Response.json({ choices: [{ message: { content: "{\"ok\":1}" } }] })), 80); });
  const ask = body => setup({ fetcher, firstWords: 50 }).post(body), base = { model: "m", messages: [{ role: "user", content: "Tidy this" }], response_format: { type: "json_object" } };
  assert.match(await (await ask({ ...base, stream: false })).text(), /ok/); assert.doesNotMatch(await (await ask({ ...base, stream: true })).text(), /"ok/);
});
test("a slow model and a used-up allowance are told apart", async () => {
  const messages = [{ role: "user", content: "thank you" }, { role: "assistant", tool_calls: [{ id: "1", type: "function", function: { name: "website_get_case", arguments: "{}" } }] }, { role: "tool", tool_call_id: "1", content: "{}" }];
  const body = { model: "m", stream: true, messages, tools: [{ type: "function", function: { name: "website_get_case", parameters: { type: "object", properties: {} } } }] };
  const ask = async options => (await setup(options).post(body)).text();
  const slow = await ask({ firstWords: 30, fetcher: async () => new Response("", { status: 500 }) }), none = await ask({ apiKey: "" });
  assert.match(slow, /too slow this time/); assert.doesNotMatch(slow, /resting/);
  assert.match(none, /resting/); assert.doesNotMatch(none, /too slow/);
});
