// The hosted model proxy. Every key comes from the host's own settings and is never in a file. See proxy/README.md.
import { readFileSync } from "node:fs";
import { createHandler, DEEPSEEK_EXTRA } from "../handler.mjs";
import { createReminders } from "../remind.mjs";
import { createTranslator } from "../translate.mjs";

const { TOKENROUTER_BASE_URL: baseUrl = "https://api.tokenrouter.com/v1", TOKENROUTER_API_KEY: apiKey, TOKENROUTER_MODEL: model = "deepseek/deepseek-v4.1-flash-1214-free", SARVAM_API_KEY, RESEND_API_KEY, REMIND_FROM, REMIND_SECRET, CRON_SECRET } = process.env;
const { origins } = JSON.parse(readFileSync(new URL("../origins.json", import.meta.url), "utf8"));
// Email reminders switch on when all four settings are there. The first origin is the main site.
const remind = CRON_SECRET ? createReminders({ key: RESEND_API_KEY, from: REMIND_FROM, secret: REMIND_SECRET, clock: CRON_SECRET, site: origins[0], here: "https://sakring-proxy.vercel.app" }) : null;
const handle = createHandler({ baseUrl, apiKey, model, publicModel: "deepseek/deepseek-v4.1-flash-1214", extra: DEEPSEEK_EXTRA, translate: SARVAM_API_KEY ? createTranslator({ apiKey: SARVAM_API_KEY }) : null, remind, origins });
const serve = request => handle(request, (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim());
export const GET = serve, POST = serve, OPTIONS = serve;
