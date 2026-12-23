// Translates the assistant's replies with Sarvam. It never receives the visitor's own message:
// in our tests, translating Kashmiri and Manipuri messages into English changed their meaning.
import { clean } from "../engine/clean.js";
const CODES = { Assamese: "as", Bengali: "bn", Bodo: "brx", Dogri: "doi", Gujarati: "gu", Hindi: "hi", Kannada: "kn", Kashmiri: "ks", Konkani: "kok", Maithili: "mai", Malayalam: "ml", Manipuri: "mni", Marathi: "mr", Nepali: "ne", Odia: "od", Punjabi: "pa", Sanskrit: "sa", Santali: "sat", Sindhi: "sd", Tamil: "ta", Telugu: "te", Urdu: "ur" };
// The model writes these badly, so it answers in English and we translate.
export const WEAK = ["Bodo", "Dogri", "Kashmiri", "Manipuri", "Santali"];
const LIMIT = 1900;

const numbers = text => (clean(text).replace(/(\d)[,،٬](?=\d)/g, "$1").match(/\d+/g) || []).sort().join(" ");
function pieces(text) {
  const out = [""];
  for (const part of text.split(/(?<=\n)|(?<=[.?!] )/)) {
    if (part.length > LIMIT) return null;
    if (out.at(-1).length + part.length > LIMIT) out.push(part); else out[out.length - 1] += part;
  }
  return out;
}

export function createTranslator({ apiKey, perDay = 100_000, pause = 1000, fetcher = fetch, now = Date.now }) {
  let day = "", used = 0;
  // Gives the translation, or null if anything at all looks wrong. The caller then keeps the English.
  return async function translate(text, language) {
    const code = CODES[language], today = new Date(now()).toISOString().slice(0, 10), parts = pieces(text);
    if (today !== day) { day = today; used = 0; }
    if (!code || !parts || used + text.length > perDay) return null;
    used += text.length;
    try {
      const done = await Promise.all(parts.map(async input => {
        const ask = () => fetcher("https://api.sarvam.ai/translate", { method: "POST", headers: { "Content-Type": "application/json", "api-subscription-key": apiKey }, signal: AbortSignal.timeout(15_000),
          body: JSON.stringify({ input, source_language_code: "en-IN", target_language_code: `${code}-IN`, model: "sarvam-translate:v1" }) });
        let r = await ask();
        if (r.status === 429 || r.status >= 500) { await new Promise(ok => setTimeout(ok, pause)); r = await ask(); }
        if (!r.ok) throw new Error(`Translation answered ${r.status}`);
        return (await r.json()).translated_text;
      }));
      if (done.some(x => typeof x !== "string" || !x.trim())) return null;
      const result = done.join("\n").trim();
      return numbers(result) === numbers(text) ? result : null;
    } catch { return null; }
  };
}

// Reads a finished streamed or plain reply. Gives null when it holds a tool call or an unknown format.
export function readReply(raw, streamed) {
  try {
    if (!streamed) { const m = JSON.parse(raw).choices[0].message; return m.tool_calls?.length || typeof m.content !== "string" ? null : m.content; }
    let text = "";
    for (const line of raw.split(/\r?\n/)) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (!data || data === "[DONE]") continue;
      const delta = JSON.parse(data).choices?.[0]?.delta;
      if (delta?.tool_calls?.length) return null;
      text += delta?.content || "";
    }
    return text || null;
  } catch { return null; }
}

export async function finishReply(content, { script, translate }) {
  const language = script.language, text = content.trim();
  const letters = text.match(/\p{L}/gu) || [], latin = letters.filter(c => /\p{Script=Latin}/u.test(c)).length;
  if (!language || latin * 2 < letters.length) return text;
  const english = text.replace(/^In English:\s*/i, ""), translated = await translate(english, language);
  if (!translated) return text;
  // Sarvam writes Sindhi in Devanagari, which someone writing in Arabic letters may not read.
  // Manipuri comes back in Meetei letters. We allow that because the English stays below it.
  const own = translated.match(/\p{L}/gu) || [], pattern = new RegExp(`\\p{Script=${script.script}}`, "u");
  if (language !== "Manipuri" && own.filter(c => pattern.test(c)).length * 2 < own.length) return text;
  return WEAK.includes(language) ? `${translated}\n\nIn English: ${english}` : translated;
}
