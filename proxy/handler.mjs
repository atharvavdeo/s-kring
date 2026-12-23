// Lets visitors without a key use the assistant. Holds our key, which never reaches a page.
// Keeps no messages. Works in any host that speaks Request and Response.
// Hidden reasoning made replies slower and did not change the results of tools/live-eval.mjs.
import { dayWordIn } from "../engine/parse.js";
import { detect } from "./language.mjs";
import { WEAK, finishReply, readReply } from "./translate.mjs";
export const DEEPSEEK_EXTRA = Object.freeze({ thinking: { type: "disabled" } });
const MAX_REPLY = 400_000, MAX_BODY = 200_000, MAX_TOKENS = 2000;

const SCRIPTS = { Tamil: "Tamil", Telugu: "Telugu", Kannada: "Kannada", Malayalam: "Malayalam", Gujarati: "Gujarati", Gurmukhi: "Punjabi", Oriya: "Odia", Ol_Chiki: "Santali", Devanagari: "", Bengali: "", Arabic: "", Meetei_Mayek: "Manipuri" };
const wordsOf = content => typeof content === "string" ? content : Array.isArray(content) ? content.map(c => c?.text || "").join(" ") : "";
// Finds the script of the latest message, and its language if we can tell.
// A short answer such as "yes" says too little, so earlier messages in the same script help.
export function scriptOf(messages) {
  const said = messages.filter(m => m?.role === "user").map(m => wordsOf(m.content)), text = said.at(-1) || "";
  const letters = text.match(/\p{L}/gu) || [];
  for (const [script, only] of Object.entries(SCRIPTS)) {
    const pattern = new RegExp(`\\p{Script=${script}}`, "u");
    if (letters.filter(c => pattern.test(c)).length * 2 > letters.length) return { script, language: only || detect(text, script) || detect(said.filter(x => pattern.test(x)).join(" "), script) || "", day: dayWordIn(text) };
  }
  return { script: "", language: "", day: dayWordIn(text) };
}
// The model sometimes answered in English or in a neighbouring language, such as Hindi for Bodo.
export function scriptNote(found, translating) {
  const day = found?.day && found.day.word !== found.day.means ? ` In this message, "${found.day.word}" means "${found.day.means}" if it is used as a day. That counts as saying the date.` : "";
  if (!found?.script) return day && `\n\n${day.trim()}`;
  if (translating && WEAK.includes(found.language)) return `\n\nThe visitor writes in ${found.language}. Understand the message as ${found.language}. Write your reply in short, simple English only. A ${found.language} translation is added afterwards. This replaces the language rules above. When you fill the form, copy the place and the story in the visitor's own words, without translating them.${day}`;
  return `\n\nThe visitor's latest message is in ${found.language || `an Indian language in ${found.script} script`}. Write your whole reply in that same language and script, also if you refuse or ask something. Follow the language rules above.${day}`;
}
function withNote(messages, note) {
  const at = messages.findIndex(m => m?.role === "system" && typeof m.content === "string");
  return note && at >= 0 ? messages.map((m, i) => i === at ? { ...m, content: m.content + note } : m) : messages;
}

export function createHandler({ baseUrl, apiKey, model, publicModel, origins, perVisitor = 30, perDay = 1500, extra = {}, translate = null, speak = null, fetcher = fetch, now = Date.now }) {
  const visits = new Map();
  let day = "", used = 0;

  return async function handle(request, visitor = "unknown") {
    const origin = request.headers.get("origin") || "";
    const allowed = origins.includes(origin);
    const headers = { "Vary": "Origin", "Cache-Control": "no-store", ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}) };
    const fail = (status, message) => new Response(JSON.stringify({ error: { message } }), { status, headers: { ...headers, "Content-Type": "application/json" } });
    const path = new URL(request.url).pathname;

    if (request.method === "OPTIONS") return new Response(null, { status: allowed ? 204 : 403, headers: { ...headers, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "600" } });
    if (!allowed) return fail(403, "This service only answers its own site.");
    if (request.method === "GET" && path.endsWith("/models")) return new Response(JSON.stringify({ object: "list", ready: !!apiKey, voice: !!speak, data: [{ id: publicModel, object: "model" }] }), { headers: { ...headers, "Content-Type": "application/json" } });
    if (speak && request.method === "POST" && path.endsWith("/speak")) {
      const asked = await request.text(); let sound = null; try { sound = asked.length < 8000 ? await speak(JSON.parse(asked)) : null; } catch { /* not valid JSON */ }
      return sound ? new Response(sound, { headers: { ...headers, "Content-Type": "audio/mpeg" } }) : fail(503, "This text cannot be read aloud here.");
    }
    if (request.method !== "POST" || !path.endsWith("/chat/completions")) return fail(404, "Not found.");
    // A visitor's key must go straight to their provider. Refuse it so a mistake is noticed.
    if (request.headers.get("authorization")) return fail(400, "Do not send a key here. Add it in AI model settings so it goes to your own provider.");

    if (!apiKey) return fail(503, "The free model is not switched on yet. Add your own key in AI model settings. The questions and results work without it.");

    const text = await request.text();
    if (text.length > MAX_BODY) return fail(413, "This conversation is too long for the free model. Start a new chat, or add your own key.");
    let body;
    try { body = JSON.parse(text); } catch { return fail(400, "The request was not valid JSON."); }
    if (body.model !== publicModel) return fail(400, "The free service offers one model only. Add your own key to use another.");
    if (!Array.isArray(body.messages) || !body.messages.length) return fail(400, "There are no messages.");

    const t = now(), today = new Date(t).toISOString().slice(0, 10);
    if (today !== day) { day = today; used = 0; visits.clear(); }
    const recent = (visits.get(visitor) || []).filter(x => t - x < 600_000);
    if (used >= perDay) return fail(429, "The free model has reached its limit for today. Please add your own key in AI model settings.");
    if (recent.length >= perVisitor) return fail(429, "You have used the free model a lot in the last ten minutes. Please wait, or add your own key.");
    visits.set(visitor, [...recent, t]); used++;

    const script = scriptOf(body.messages);
    const send = { model, messages: withNote(body.messages, scriptNote(script, !!translate)), stream: body.stream === true, max_tokens: Math.min(Number(body.max_tokens) || MAX_TOKENS, MAX_TOKENS) };
    for (const key of ["tools", "tool_choice", "temperature", "stream_options", "response_format", "parallel_tool_calls"]) if (body[key] !== undefined) send[key] = body[key];
    Object.assign(send, extra);
    let reply;
    try {
      reply = await fetcher(`${baseUrl}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` }, body: JSON.stringify(send), signal: AbortSignal.any([request.signal, AbortSignal.timeout(80_000)]) });
    } catch { return fail(502, "The free model did not answer. Please try again, or add your own key."); }
    if (!reply.ok) { await reply.body?.cancel(); return fail(reply.status === 429 ? 429 : 502, reply.status === 429 ? "The free model is busy. Please wait a moment, or add your own key." : "The free model had a problem. Please try again, or add your own key."); }
    const type = reply.headers.get("content-type") || "application/json", answer = b => new Response(b, { status: 200, headers: { ...headers, "Content-Type": type } });
    if (!script.script || !translate) return answer(reply.body);
    // Only replies to Indian scripts wait here until they are complete.
    let raw;
    try { raw = await reply.text(); } catch { return fail(502, "The free model stopped before it finished. Please try again, or add your own key."); }
    const streamed = type.includes("event-stream"), content = raw.length > MAX_REPLY ? null : readReply(raw, streamed);
    if (content === null) return answer(raw);
    const finished = await finishReply(content, { script, translate });
    if (!streamed) { const whole = JSON.parse(raw); whole.choices[0].message.content = finished; return answer(JSON.stringify(whole)); }
    const chunk = (delta, finish_reason) => `data: ${JSON.stringify({ id: "reply", object: "chat.completion.chunk", model: publicModel, choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
    return answer(`${chunk({ role: "assistant", content: finished }, null)}${chunk({}, "stop")}data: [DONE]\n\n`);
  };
}
