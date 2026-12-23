// The voice logic without a browser: which language, which button, what is read aloud.
import test from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises";
import { RIME, best, command, match, parts, rimeRequest, speakable, sure, tagFor, textLang } from "../js/voice.js";
import { NO_KEY, pieces, viewOnly, voiceAt } from "../js/demo.js";
import { read } from "../engine/parse.js";

const INJURY = ["Not hurt", "Minor injury", "Serious injury, such as a broken bone", "Death"];
test("only the exact words of a button count without being read back", () => {
  assert.deepEqual(match("minor injury", INJURY), { at: 1, sure: true });
  assert.deepEqual(match("it was a broken bone", INJURY), { at: 2, sure: false });
  assert.deepEqual(match("Serious", INJURY), { at: 2, sure: false });
});
test("words that fit no button, or several, choose nothing", () => { for (const s of ["not a date", "injury", "the green one", "", "no", "it was"]) assert.equal(match(s, INJURY).at, -1, s); });
test("yes and no are heard in many languages, and a doubtful yes is never sure", () => {
  for (const s of ["yes", "haan", "हाँ", "ஆம்", "oui", "sí", "Yes."]) assert.equal(sure(s), true, s);
  for (const s of ["no", "नहीं", "இல்லை", "non"]) assert.equal(sure(s), false, s);
  assert.equal(sure("yes but the date is wrong"), null);
});
test("spoken commands", () => { assert.equal(command("stop"), "stop"); assert.equal(command("Skip it."), "skip"); assert.equal(command("I don't know"), "unsure"); assert.equal(command("je ne sais pas"), "unsure"); assert.equal(command("the bus did not stop"), null); });
test("each country and language gets its own accent", () => { assert.equal(tagFor("en", "IN"), "en-IN"); assert.equal(tagFor("en", "US"), "en-US"); assert.equal(tagFor("fr", "CA"), "fr-CA"); assert.equal(tagFor("es", "US"), "es-US"); assert.equal(tagFor("ta", "IN"), "ta-IN"); });
test("a reply is read in the language it is written in", () => { assert.equal(textLang("आपके पिताजी के लिए खेद है", "en"), "hi"); assert.equal(textLang("तुमचे वडील", "mr"), "mr"); assert.equal(textLang("PMJJBY மற்றும் ESI பற்றி", "en"), "ta"); assert.equal(textLang("Bonjour", "fr"), "fr"); assert.equal(textLang("Hello", "ta"), "en"); });
test("marks and web addresses are not read out", () => { assert.equal(speakable("**Urgent:** see\n\n- one\n- two https://x.y/z"), "Urgent: see. one. two"); });
test("long replies go in parts of whole sentences, and lose nothing", () => { const s = Array.from({ length: 60 }, (_, i) => `This is sentence number ${i}.`).join(" "), p = parts(s, 200); assert.ok(p.every(x => x.length <= 200)); assert.equal(p.join(" "), s); assert.ok(parts("x".repeat(2500)).every(x => x.length <= 900)); });
test("Rime gets the text, a voice of that language and the person's own key, and nothing else", () => {
  const [url, r] = rimeRequest("Bonjour", "fr", "k"); assert.equal(url, "https://users.rime.ai/v1/rime-tts"); assert.equal(r.headers.Authorization, "Bearer k");
  assert.deepEqual(JSON.parse(r.body), { text: "Bonjour", speaker: RIME.fr, modelId: "coda", lang: "fr", timeScaleFactor: 1.05 });
});
test("the guide takes over exactly when the free service says it has no model", async () => {
  const free = { publisherFundedLLM: true, userRouter: { baseUrl: "https://p.example/v1" } }, says = body => async u => { assert.equal(u, "https://p.example/v1/models"); return { json: async () => body }; };
  assert.equal(await viewOnly(free, says({ ready: false })), false, "code behind the same address answers, so the agents still run"); assert.equal(await viewOnly(free, says({ ready: true })), false); assert.equal(await viewOnly(free, says({})), true);
  assert.equal(await viewOnly(free, async () => { throw new Error("offline"); }), true); assert.equal(await viewOnly({ ...free, publisherFundedLLM: false }, says({ ready: false })), false);
});
test("the examples are whole, real chats, and the chat says that code answers", async () => {
  const x = JSON.parse(await readFile(new URL("../examples.json", import.meta.url), "utf8")); assert.deepEqual(x.items.map(i => i.lang), ["en", "hi", "ta", "fr", "es"]);
  for (const i of x.items) { assert.equal(i.turns.length, 4, i.lang); assert.deepEqual(i.turns.map(t => t[0]), ["user", "assistant", "user", "assistant"]); assert.ok(i.turns.every(t => t[1].length > 10)); }
  assert.match(NO_KEY, /plain code/); assert.deepEqual(pieces("a **b** c"), [{ words: "a ", bold: false }, { words: "b", bold: true }, { words: " c", bold: false }]);
});
const TODAY = { today: "2026-12-23" }, day = s => read({ type: "date", label: "x" }, s, TODAY);
test("French and Spanish dates, days and answers", () => {
  for (const [s, v] of [["12 novembre 2026", "2026-11-12"], ["le 3 décembre 2026", "2026-12-03"], ["1er décembre 2026", "2026-12-01"], ["5 de diciembre de 2026", "2026-12-05"], ["10 de enero del 2026", "2026-01-10"], ["15 aout 2026", "2026-08-15"]]) assert.deepEqual(day(s), { status: "ok", value: v }, s);
  for (const [s, v] of [["hier", "2026-12-22"], ["ayer", "2026-12-22"], ["avant-hier", "2026-12-21"], ["anteayer", "2026-12-21"], ["hoy", "2026-12-23"], ["aujourd’hui", "2026-12-23"], ["anoche", "2026-12-22"], ["3 days ago", "2026-12-20"]]) { assert.equal(day(s).status, "confirm", s); assert.equal(day(s).value, v, s); }
  for (const [s, v] of [["oui", true], ["sí", true], ["non", false], ["no", false]]) assert.equal(read({ type: "yesno", label: "x" }, s, TODAY).value, v, s);
});
test("the least robotic voice of the browser is used", () => {
  const v = (name, lang) => ({ name, lang }); assert.equal(best([v("Albert", "en-US"), v("Samantha", "en-US"), v("Google US English", "en-US")], "en-US").name, "Google US English");
  assert.equal(best([v("Samantha", "en-US"), v("Rishi", "en-IN")], "en-IN").name, "Rishi"); assert.equal(best([v("Rishi", "en-IN"), v("Ava (Premium)", "en-US")], "en-IN").name, "Ava (Premium)");
});
test("natural voices are used only where the service offers them", async () => {
  const e = { publisherFundedLLM: true, userRouter: { baseUrl: "http://localhost:8790/v1/" } }, says = b => async () => ({ json: async () => b });
  assert.equal(await voiceAt(e, says({ ready: true, voice: true })), "http://localhost:8790/v1/speak"); assert.equal(await voiceAt(e, says({ ready: false })), ""); assert.equal(await voiceAt(e, async () => { throw new Error("offline"); }), "");
});
