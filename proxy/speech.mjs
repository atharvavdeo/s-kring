// Reads text aloud with a natural voice. Rime speaks for people in the United States and Canada, Sarvam for
// people in India and for every Indian language. Both keys stay here. Only proxy/dev.mjs turns this on, so
// the public copy of the site never calls either company.
export const RIME = { en: "eyre", fr: "seraphine", es: "isla" };
export const SARVAM = { en: "simran_en_therapist", hi: "roopa_hi_companion", bn: "roopa_bn_conversational", ta: "nila_ta_customer", te: "sravani_te_companion", gu: "pooja_gu_conversational", kn: "chaitra_kn_conversation", ml: "nimisha_ml_companion", mr: "ishita_mr_conversational", pa: "anand_pa_conversation", or: "rashmita_or_companion" };
export const MOST = 1000;

export function speechRequest({ text, lang, country }, { rimeKey, sarvamKey }) {
  if (country !== "IN" && RIME[lang]) return rimeKey ? { by: "rime", url: "https://users.rime.ai/v1/rime-tts", headers: { "Authorization": `Bearer ${rimeKey}`, "Accept": "audio/mpeg" }, body: { text, speaker: RIME[lang], modelId: "coda", lang, timeScaleFactor: 1.05 } } : null;
  if (!sarvamKey || !SARVAM[lang]) return null;
  return { by: "sarvam", url: "https://api.sarvam.ai/text-to-speech", headers: { "api-subscription-key": sarvamKey }, body: { text, speaker: SARVAM[lang], language_code: `${lang === "or" ? "od" : lang}-IN`, model: "bulbul:v4-flash", output_audio_codec: "mp3", speech_sample_rate: 24000 } };
}
// Returns MP3 bytes, or null when this text cannot be read aloud here. The page then uses the browser's own voice.
export function createSpeaker({ rimeKey = "", sarvamKey = "", perDay = 60_000, fetcher = fetch, now = Date.now }) {
  if (!rimeKey && !sarvamKey) return null;
  let day = "", used = 0;
  return async asked => {
    const text = String(asked?.text || "").trim(), today = new Date(now()).toISOString().slice(0, 10); if (today !== day) { day = today; used = 0; }
    if (!text || text.length > MOST || used + text.length > perDay) return null;
    const r = speechRequest({ text, lang: asked.lang, country: asked.country }, { rimeKey, sarvamKey }); if (!r) return null; used += text.length;
    try {
      const reply = await fetcher(r.url, { method: "POST", headers: { "Content-Type": "application/json", ...r.headers }, body: JSON.stringify(r.body), signal: AbortSignal.timeout(20_000) });
      if (!reply.ok) { await reply.body?.cancel(); return null; }
      return r.by === "rime" ? new Uint8Array(await reply.arrayBuffer()) : Uint8Array.from(atob((await reply.json()).audios[0]), c => c.charCodeAt(0));
    } catch { return null; }
  };
}
