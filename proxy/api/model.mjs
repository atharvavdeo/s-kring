// The hosted model proxy. The two keys come from the host's own settings and are never in a file:
// TOKENROUTER_API_KEY and SARVAM_API_KEY. The other two settings have defaults.
import { readFileSync } from "node:fs";
import { createHandler, DEEPSEEK_EXTRA } from "../handler.mjs";
import { createTranslator } from "../translate.mjs";

const { TOKENROUTER_BASE_URL: baseUrl = "https://api.tokenrouter.com/v1", TOKENROUTER_API_KEY: apiKey, TOKENROUTER_MODEL: model = "deepseek/deepseek-v4.1-flash-1214-free", SARVAM_API_KEY } = process.env;
const { origins } = JSON.parse(readFileSync(new URL("../origins.json", import.meta.url), "utf8"));
const handle = createHandler({ baseUrl, apiKey, model, publicModel: "deepseek/deepseek-v4.1-flash-1214", extra: DEEPSEEK_EXTRA, translate: SARVAM_API_KEY ? createTranslator({ apiKey: SARVAM_API_KEY }) : null, origins });
const serve = request => handle(request, (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim());
export const GET = serve, POST = serve, OPTIONS = serve;
