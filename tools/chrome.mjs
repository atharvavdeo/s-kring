// A small driver for a real Chrome, used by the page tests. It types in the chat and says yes to the cards.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
export const nap = ms => new Promise(r => setTimeout(r, ms));
export async function chrome(out = mkdtempSync(join(tmpdir(), "pics-"))) {
  mkdirSync(out, { recursive: true });
  const port = 9300 + Math.floor(Math.random() * 600), profile = mkdtempSync(join(tmpdir(), "chrome-"));
  const c = spawn(CHROME, ["--headless=new", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  let t;
  for (let i = 0; i < 60 && !t; i++) { await nap(200); t = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).then(l => l.find(x => x.type === "page")).catch(() => null); }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });
  let id = 0;
  const w = new Map(), errors = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) w.get(m.id)?.(m.result);
    else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 300));
    else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map(a => a.value || a.description).join(" ").slice(0, 300));
  };
  const go = (method, params = {}) => new Promise(r => { w.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async x => {
    const r = await go("Runtime.evaluate", { expression: `(async()=>{const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];${x}})()`, awaitPromise: true, returnByValue: true });
    return r.exceptionDetails ? `ERR ${r.exceptionDetails.exception?.description?.slice(0, 300)}` : r.result?.value;
  };
  await go("Page.enable"); await go("Runtime.enable");
  // The note about the two looks would cover part of the page.
  await go("Page.addScriptToEvaluateOnNewDocument", { source: "try{sessionStorage.setItem('sakring-look-asked','1')}catch{}" });
  const size = (width, height, k = 1, mobile = false) => go("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: k, mobile });
  const shot = async n => writeFileSync(join(out, `${n}.png`), Buffer.from((await go("Page.captureScreenshot", { format: "png" })).data, "base64"));
  const visit = async (url, wait = 2500) => { await go("Page.navigate", { url: "about:blank" }); await go("Page.navigate", { url }); await nap(wait); };
  const YES = "const b=$$('dialog[open] button').find(b=>/^Yes/.test(b.textContent.trim()))||$$('.ns-consent-actions button').find(b=>/^(Allow|Yes)/i.test(b.textContent.trim()));if(b&&!b.disabled){const d=b.closest('dialog,.ns-consent');const t=(d?.innerText||'').slice(0,500);b.click();return t}";
  // Type into the chat, answer every card and dialog with yes, and wait for the reply to stand still.
  const say = async (text, { limit = 60 } = {}) => {
    const seen = await run("return $$('.ns-msg.bot').length"), asked = [], t0 = Date.now();
    await run(`const i=$('#ns-input');i.value=${JSON.stringify(text)};i.dispatchEvent(new Event('input',{bubbles:true}));$('#ns-send').click()`);
    let last = "", still = 0;
    while ((Date.now() - t0) / 1000 < limit) {
      await nap(400);
      const a = await run(YES);
      if (a) { asked.push(a); still = 0; continue; }
      const now = await run(`const m=$$('.ns-msg.bot');return m.slice(${seen}).map(x=>x.innerText).join('\\n---\\n')`), busy = await run("return !!$('.ns-turn-status')?.textContent.trim()");
      still = now && now === last && !busy ? still + 1 : 0;
      last = now;
      if (still >= 3) break;
    }
    return { text: last, asked, s: ((Date.now() - t0) / 1000).toFixed(1) };
  };
  return { go, run, size, shot, visit, say, errors, close: () => { ws.close(); c.kill(); } };
}
