// The page a reminder email leads to: to say yes, or to stop. The pass is in the part of the address after "#",
// which browsers do not send to any server. It is taken out of the address at once.
import { post } from "./remind.js";
import { say } from "./languages.js";
const $ = id => document.getElementById(id), [, what, pass] = location.hash.match(/^#(confirm|stop)=([\w-]{20,4000})$/) || []; history.replaceState(null, "", location.pathname);
const WORDS = {
  confirm: ["Start your reminders?", "You will get an email before each day that matters. You can stop at any time.", "Yes, remind me", "Done. Your reminders are on.", "This link is too old. Ask for a new one in the app."],
  stop: ["Stop your reminders?", "Your address and your dates will be deleted.", "Stop and delete", "Done. Everything is deleted.", "This link does not work. Use the link in your newest email."],
  none: ["Reminders", "Open the link in your email to start or stop reminders. You can set them up under Dates in the app."],
};
let words = null, lang = "en"; try { const kept = localStorage.getItem("sakring-language"); if (kept && kept !== "en") { words = (await (await fetch(new URL(`../languages/${kept.replace(/[^a-z]/g, "")}.json`, import.meta.url))).json()).text; lang = kept; } } catch { words = null; }
const tr = t => words && say(t, words, lang) || t, set = (id, t) => { $(id).textContent = tr(t); };
if (words) { document.documentElement.lang = lang; if (lang === "ur") document.documentElement.dir = "rtl"; }
const w = WORDS[what] || WORDS.none; set("title", w[0]); set("words", w[1]); set("app", "Open the app"); $("go").hidden = !what; if (what) set("go", w[2]);
$("go").addEventListener("click", async () => {
  $("go").disabled = true; set("status", "One moment…");
  try { const r = await post(what, { pass }); if (r.ok) { $("go").hidden = true; set("title", w[3]); set("words", ""); set("status", ""); $("title").focus(); } else { $("go").disabled = r.status < 500; set("status", r.status < 500 ? w[4] : "The service did not answer. Try again in a minute."); } } catch { $("go").disabled = false; set("status", "The service did not answer. Try again in a minute."); }
});
document.body.dataset.ready = "1";
