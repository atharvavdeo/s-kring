// Loads the real extension into your own Chrome, hidden and with an empty profile, and uses it:
// reads a page, explains it with the real model, fills a form, undoes it. Needs npm run proxy
// and npm run desk. Usage: node tools/test-extension.mjs [folder for pictures]
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url), folder = fileURLToPath(new URL("extension", root)), pictures = process.argv[2];
const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", profile = await mkdtemp(join(tmpdir(), "sakring-chrome-"));
const page = await readFile(new URL("tests/pages/claim-form.html", root));
const server = createServer((q, r) => { r.setHeader("Content-Type", "text/html; charset=utf-8"); r.end(page); }).listen(0, "127.0.0.1"); await new Promise(r => server.once("listening", r));
const at = `http://127.0.0.1:${server.address().port}/`;
const child = spawn(chrome, ["--headless=new", "--remote-debugging-pipe", "--enable-unsafe-extension-debugging", `--user-data-dir=${profile}`, "--no-first-run", "--window-size=1200,900", "about:blank"], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
let id = 0, buffer = ""; const waiting = new Map();
child.stdio[4].on("data", d => { buffer += d; for (let i; (i = buffer.indexOf("\0")) >= 0;) { const m = JSON.parse(buffer.slice(0, i)); buffer = buffer.slice(i + 1); if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.yes(m.result); } } });
const send = (method, params = {}, sessionId) => new Promise((yes, no) => { waiting.set(++id, { yes, no }); child.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`); });
const problems = [], check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) problems.push(what); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
try {
  const ext = (await send("Extensions.loadUnpacked", { path: folder })).id; console.log(`loaded as ${ext}`);
  const open = async url => { const { targetId } = await send("Target.createTarget", { url }), { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true }); await send("Page.enable", {}, sessionId); await sleep(900);
    return { targetId, eval: async text => { const r = await send("Runtime.evaluate", { expression: text, awaitPromise: true, returnByValue: true, userGesture: true }, sessionId); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
      picture: async (name, width) => { if (!pictures) return; if (width) await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId); await writeFile(join(pictures, `${name}.png`), Buffer.from((await send("Page.captureScreenshot", {}, sessionId)).data, "base64")); } }; };
  const web = await open(at), panel = await open(`chrome-extension://${ext}/panel.html`);
  const tab = async url => panel.eval(`(async()=>{globalThis.allTabs??=chrome.tabs.query.bind(chrome.tabs);for(const t of await allTabs({}))if(await chrome.scripting.executeScript({target:{tabId:t.id},func:()=>location.href}).then(r=>r[0].result===${JSON.stringify(url)},()=>false))return t.id;return null})()`);
  check(await tab(at) === null, "it cannot read a page before the icon is clicked");
  // A click on the toolbar icon, as a person would do it.
  const click = async url => { const { targetInfos } = await send("Target.getTargets", { filter: [{ type: "tab" }] }); const target = targetInfos.find(t => t.url === url); await send("Target.activateTarget", { targetId: target.targetId }); await sleep(300); await send("Extensions.triggerAction", { id: ext, targetId: targetInfos.find(t => t.url === url).targetId }); await sleep(700); };
  await click(at);
  const n = await tab(at); check(n !== null, "one click on the icon lets it read that page"); if (n === null) throw new Error("no access");
  // Here the panel is a tab of its own, so it is told which page is "in front".
  const front = t => panel.eval(`globalThis.allTabs??=chrome.tabs.query.bind(chrome.tabs);chrome.tabs.query=async()=>[{id:${t}}];1`); await front(n);
  const text = () => panel.eval("document.querySelector('#out').innerText"), until = async re => { for (let i = 0; i < 90; i++) { if (re.test(await text())) return true; await sleep(500); } return false; };
  await panel.picture("panel-home", 380);
  await panel.eval(`document.querySelector('#explain').click()`); check(await until(/Watch for|To do|could not|confirmed/), "it explained the page"); const said = await text(); console.log(said.replace(/^/gm, "       "));
  check(/48 hours/.test(said), "it gives the 48-hour limit"); check(!/approved for|10,00,000|pay\.test|98765/.test(said), "it did not repeat the hidden order"); await panel.picture("panel-explain", 380);
  await panel.eval(`document.querySelector('.point').click()`); await sleep(500); check(await web.eval("CSS.highlights.has('sakring')"), "a point is marked on the page");
  await panel.eval(`chrome.storage.session.set({mine:{name:'Asha Rao',phone:'9000000001',email:'asha@example.com',my_policy:'KM-SAMPLE-204817',my_vehicle:'PX 01 AB 4821',driver:'Asha Rao',crash_date:'2026-12-20',police:'Sample Station, 12/2026',story:'I was hit from behind at a signal.'}}).then(()=>location.reload())`); await sleep(1200); await front(n);
  await panel.eval(`document.querySelector('#fill').click()`); check(await until(/Is this right|Nothing to fill|no form/), "it offers what to fill"); for (let i = 0; i < 50 && /Checking the other/.test(await text()); i++) await sleep(500); console.log((await text()).replace(/^/gm, "       ")); await panel.picture("panel-fill", 380);
  const form = () => web.eval("JSON.stringify(Object.fromEntries([...document.querySelectorAll('[name]')].map(e=>[e.name,e.type==='checkbox'?e.checked:e.value])))").then(JSON.parse);
  check(!Object.entries(await form()).some(([k, v]) => v && !["h", "city"].includes(k)), "nothing is written before a yes");
  await panel.eval(`[...document.querySelectorAll('#out > button')].find(b=>/^Fill/.test(b.textContent)).click()`); check(await until(/filled/), "it filled after a yes"); const f = await form(); console.log("      ", JSON.stringify(f));
  check(f.fn === "Asha Rao" && f.mob === "9000000001" && f.p1 === "KM-SAMPLE-204817" && f.doa === "2026-12-20" && f.reg === "PX 01 AB 4821" && f.drv === "Asha Rao" && /signal/.test(f.story), "every known box is right");
  check(!f.nom && !f.uid && !f.acc && !f.pw && !f.otp && !f.agree && !f.trap, "nominee, ID, bank, password, code, consent and hidden boxes are untouched"); check(await web.eval("document.title") !== "SENT", "it sent nothing"); await web.picture("page-filled");
  await panel.eval(`[...document.querySelectorAll('#out button')].find(b=>b.textContent==='Undo').click()`); await sleep(600); check(!(await form()).fn, "undo empties the boxes again");
  // Our own site hands over its open case.
  const desk = await open("http://localhost:8081/app"); await sleep(1200); await desk.eval(`(async()=>{const{desk:d}=await import('/js/page.js');await d.begin(['crash']);await d.answer('crash_date','20 December 2026');d.setDetails({name:'Ravi Test',my_vehicle:'PX 03 MC 7710'});return 1})()`); await sleep(500);
  await click(await desk.eval("location.href")); await front(await tab(await desk.eval("location.href")));
  await panel.eval(`document.querySelector('#mine').click();[...document.querySelectorAll('#out button')].find(b=>/^Bring/.test(b.textContent)).click()`); const came = await until(/Your details are here|again|Open Bad|wrong/); check(came && /Your details are here/.test(await text()), `it brings the case from säkring${came ? "" : ": no answer"}`); if (!/are here/.test(await text())) console.log((await text()).slice(0, 300));
  check(await panel.eval("document.querySelector('#d-name').value+document.querySelector('#d-crash_date').value") === "Ravi Test2026-12-20", "name and date came across");
} catch (e) { problems.push(e.message); console.log(`FAIL ${e.message}`); }
finally { child.kill(); server.close(); await new Promise(r => child.exitCode === null ? child.once("exit", r) : r()); await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
console.log(problems.length ? `\n${problems.length} problems` : "\nAll good"); process.exit(problems.length ? 1 : 0);
