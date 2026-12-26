// Lets visitors without a key use the assistant. Holds our key, which never reaches a page.
// Keeps no messages. Works in any host that speaks Request and Response.
// Hidden reasoning made replies slower and did not change the results of tools/live-eval.mjs.
import { dayWordIn } from "../engine/parse.js";
import { detect } from "./language.mjs";
import { WEAK, finishReply, readReply } from "./translate.mjs";
import { CODE_CALL, asReply, nextStep } from "./script.mjs";
import { wordsFor } from "./words.mjs";
export const DEEPSEEK_EXTRA = Object.freeze({ thinking: { type: "disabled" } });
const MAX_REPLY = 400_000, MAX_BODY = 200_000, MAX_TOKENS = 2000;
// One message can need several calls: read the case, note the details, then answer. This is the most it may use.
const CALLS_EACH = 10, SHORT = 600_000, FIRST_WORDS = 20_000;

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

// The first piece of a streamed reply, and the whole reply again. A provider can say "200" and then send an error, or nothing.
async function startOf(reply, wait) {
  const reader = reply.body.getReader(); let timer;
  const first = await Promise.race([reader.read(), new Promise((_, no) => { timer = setTimeout(() => no(new Error("slow")), wait); })]).catch(e => { reader.cancel().catch(() => {}); throw e; }).finally(() => clearTimeout(timer));
  const text = first.value ? new TextDecoder().decode(first.value) : "";
  if (first.done || (/"error"/.test(text) && !/"choices"/.test(text))) { reader.cancel().catch(() => {}); throw new Error("no reply"); }
  return new ReadableStream({ start(c) { c.enqueue(first.value); }, async pull(c) { const { done, value } = await reader.read(); if (done) c.close(); else c.enqueue(value); }, cancel: r => reader.cancel(r) });
}

// perVisitor: messages in ten minutes. perVisitorDay and perDay: messages in a day. A message is what a person sends, not each call it needs.
// The counts live in memory. A host may run several copies, so set the host's own rate limit as well (see proxy/README.md).
export function createHandler({ baseUrl, apiKey, model, publicModel, origins, perVisitor = 12, perVisitorDay = 40, perDay = 1500, extra = {}, translate = null, speak = null, remind = null, fetcher = fetch, now = Date.now, firstWords = FIRST_WORDS, pauses = [900, 2200] }) {
  const visits = new Map();
  let day = "", used = 0;
  const seen = visitor => {
    const t = now(), today = new Date(t).toISOString().slice(0, 10);
    if (today !== day) { day = today; used = 0; visits.clear(); }
    const v = visits.get(visitor) || { times: [], today: 0, calls: 0 }; v.times = v.times.filter(x => t - x < SHORT); return v;
  };
  const left = v => Math.max(0, Math.min(perVisitor - v.times.length, perVisitorDay - v.today, perDay - used));
  // True when the free model may answer this request. Only a new message uses up the allowance. A later step of a message
  // that this copy of the server has not seen counts as a new one, so a message is never cut in half.
  function allow(visitor, fresh) {
    const v = seen(visitor);
    if (fresh || !v.today) { if (!left(v)) return false; v.times.push(now()); v.today++; v.calls = 0; used++; } else if (v.calls >= CALLS_EACH) return false;
    v.calls++; visits.set(visitor, v); return true;
  }

  return async function handle(request, visitor = "unknown") {
    const origin = request.headers.get("origin") || "";
    const allowed = origins.includes(origin);
    const headers = { "Vary": "Origin", "Cache-Control": "no-store", ...(allowed ? { "Access-Control-Allow-Origin": origin } : {}) };
    const fail = (status, message) => new Response(JSON.stringify({ error: { message } }), { status, headers: { ...headers, "Content-Type": "application/json" } });
    const url = new URL(request.url), path = url.pathname;

    if (request.method === "OPTIONS") return new Response(null, { status: allowed ? 204 : 403, headers: { ...headers, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "600" } });
    // Two doors for callers that are not a page: a mail program that unsubscribes, and the host's daily clock. Each needs its own secret.
    const say = ({ status, ...rest }) => new Response(JSON.stringify(rest), { status, headers: { ...headers, "Content-Type": "application/json" } });
    if (remind && request.method === "POST" && path.endsWith("/remind/stop") && url.searchParams.has("t")) return say(await remind.stop(url.searchParams.get("t")));
    if (remind && request.method === "GET" && path.endsWith("/remind/run")) return say(await remind.run(request.headers.get("authorization")));
    if (!allowed) return fail(403, "This service only answers its own site.");
    if (request.method === "GET" && path.endsWith("/models")) return new Response(JSON.stringify({ object: "list", ready: !!apiKey, voice: !!speak, mail: !!remind, free: { left: apiKey ? left(seen(visitor)) : 0, day: perVisitorDay }, data: [{ id: publicModel, object: "model" }] }), { headers: { ...headers, "Content-Type": "application/json" } });
    if (speak && request.method === "POST" && path.endsWith("/speak")) {
      const asked = await request.text(); let sound = null; try { sound = asked.length < 8000 ? await speak(JSON.parse(asked)) : null; } catch { /* not valid JSON */ }
      return sound ? new Response(sound, { headers: { ...headers, "Content-Type": "audio/mpeg" } }) : fail(503, "This text cannot be read aloud here.");
    }
    const door = remind && request.method === "POST" && path.match(/\/remind\/(ask|confirm|stop)$/)?.[1];
    if (door) { const asked = await request.text(); let b = null; try { b = asked.length < 8000 ? JSON.parse(asked) : null; } catch { /* not valid JSON */ } if (!b) return fail(400, "The request was not valid."); return say(await (door === "stop" ? remind.stop(b.pass) : remind[door](b, visitor))); }
    if (request.method !== "POST" || !path.endsWith("/chat/completions")) return fail(404, "Not found.");
    // A visitor's key must go straight to their provider. Refuse it so a mistake is noticed.
    if (request.headers.get("authorization")) return fail(400, "Do not send a key here. Add it in AI model settings so it goes to your own provider.");

    const text = await request.text(), sse = r => new Response(r.body, { status: 200, headers: { ...headers, "Content-Type": r.type, "X-Answered-By": "script" } });
    if (text.length > MAX_BODY) return sse(asReply({ text: "This conversation is too long for the free AI. Start a new chat. Your answers stay on the page." }, { model: publicModel, stream: true }));
    let body;
    try { body = JSON.parse(text); } catch { return fail(400, "The request was not valid JSON."); }
    if (body.model !== publicModel) return fail(400, "The free service offers one model only. Add your own key to use another.");
    if (!Array.isArray(body.messages) || !body.messages.length) return fail(400, "There are no messages.");

    const script = scriptOf(body.messages);
    // No key, no allowance left, or no answer from the model: code picks the next step, so the agents still run.
    // A request with no tools, such as the extension asking what a page says, needs a real AI. It gets an honest "no".
    const standIn = slow => !body.tools?.length && body.response_format ? fail(503, "The free AI is resting. Please try again later.") : sse(asReply(nextStep(body, { translate: wordsFor(script.language), slow }), { model: publicModel, stream: body.stream === true, slow }));
    if (!apiKey || !allow(visitor, body.messages.at(-1)?.role !== "tool")) return standIn();
    // Every message starts with reading the case, so code asks for that without waiting for the AI. It also means that
    // a person who says they want to die gets a helpline in a moment, with a number that was checked.
    const turn = body.messages.slice(body.messages.findLastIndex(m => m?.role === "user")), ownSite = body.tools?.some(t => t?.function?.name === "website_get_case");
    if (ownSite) { const step = nextStep(body, { translate: wordsFor(script.language), resting: false }); if (turn.length === 1 && step.call?.name === "website_get_case" || step.text && step.plain) return sse(asReply(step, { model: publicModel, stream: body.stream === true })); }
    // The AI was too slow once in this message. Waiting for it again would keep the person waiting twice.
    if (turn.some(m => m.tool_calls?.some(c => c.id?.startsWith(CODE_CALL)))) return standIn(true);

    const send = { model, messages: withNote(body.messages, scriptNote(script, !!translate)), stream: body.stream === true, max_tokens: Math.min(Number(body.max_tokens) || MAX_TOKENS, MAX_TOKENS) };
    for (const key of ["tools", "tool_choice", "temperature", "stream_options", "response_format", "parallel_tool_calls"]) if (body[key] !== undefined) send[key] = body[key];
    Object.assign(send, extra);
    let reply, start;
    try {
      // A reply that is not streamed has no first words: it arrives whole. Only requests that code cannot answer ask for that.
      const patience = body.stream === true || body.tools?.length ? firstWords : firstWords * 3, late = new AbortController(), timer = setTimeout(() => late.abort(), patience);
      // A free model is sometimes busy for a moment, so it is asked again before code takes over.
      try { for (let i = 0; ; i++) { reply = await fetcher(`${baseUrl}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` }, body: JSON.stringify(send), signal: AbortSignal.any([request.signal, late.signal, AbortSignal.timeout(80_000)]) }); if (reply.status !== 429 || i >= pauses.length || late.signal.aborted) break; await reply.body?.cancel(); await new Promise(ok => setTimeout(ok, pauses[i])); } } finally { clearTimeout(timer); }
      if (!reply.ok) { await reply.body?.cancel(); return standIn(true); }
      start = await startOf(reply, patience);
    } catch { return standIn(true); }
    const type = reply.headers.get("content-type") || "application/json", answer = b => new Response(b, { status: 200, headers: { ...headers, "Content-Type": type } });
    if (!script.script || !translate) return answer(start);
    // Only replies to Indian scripts wait here until they are complete.
    let raw;
    try { raw = await new Response(start).text(); } catch { return standIn(true); }
    const streamed = type.includes("event-stream"), content = raw.length > MAX_REPLY ? null : readReply(raw, streamed);
    if (content === null) return answer(raw);
    const finished = await finishReply(content, { script, translate });
    if (!streamed) { const whole = JSON.parse(raw); whole.choices[0].message.content = finished; return answer(JSON.stringify(whole)); }
    const chunk = (delta, finish_reason) => `data: ${JSON.stringify({ id: "reply", object: "chat.completion.chunk", model: publicModel, choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
    return answer(`${chunk({ role: "assistant", content: finished }, null)}${chunk({}, "stop")}data: [DONE]\n\n`);
  };
}
