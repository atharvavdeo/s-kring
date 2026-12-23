// Runs the proxy on this computer only: node --env-file=.env proxy/dev.mjs
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { createHandler, DEEPSEEK_EXTRA } from "./handler.mjs";
import { createSpeaker } from "./speech.mjs";
import { createTranslator } from "./translate.mjs";
const { TOKENROUTER_BASE_URL: baseUrl, TOKENROUTER_API_KEY: apiKey, TOKENROUTER_MODEL: model, SARVAM_API_KEY, RIME_API_KEY } = process.env;
if (!apiKey) console.log("TOKENROUTER_API_KEY is empty, so plain code answers in place of the AI.");
const handle = createHandler({ baseUrl, apiKey, model, publicModel: "deepseek/deepseek-v4.1-flash-1214", extra: DEEPSEEK_EXTRA, translate: SARVAM_API_KEY ? createTranslator({ apiKey: SARVAM_API_KEY }) : null, speak: createSpeaker({ rimeKey: RIME_API_KEY, sarvamKey: SARVAM_API_KEY }), origins: [8080, 8081, 8082, 8083].flatMap(p => [`http://localhost:${p}`, `http://127.0.0.1:${p}`]).concat("chrome-extension://iefelmgjmgagikiokmniahblhmhjhfpb") });
createServer(async (req, res) => {
  const stop = new AbortController();
  res.on("close", () => stop.abort());
  const body = ["GET", "OPTIONS", "HEAD"].includes(req.method) ? undefined : Readable.toWeb(req);
  const reply = await handle(new Request(`http://localhost:8790${req.url}`, { method: req.method, headers: req.headers, body, duplex: "half", signal: stop.signal }), req.socket.remoteAddress);
  res.writeHead(reply.status, Object.fromEntries(reply.headers));
  if (reply.body) Readable.fromWeb(reply.body).on("error", () => res.destroy()).pipe(res); else res.end();
}).listen(8790, "127.0.0.1", () => console.log("Model proxy on http://127.0.0.1:8790/v1"));
