// Tries the view-only chat and the voice features in a real Chrome: node tools/test-voice.mjs <folder for pictures> [--live]
// Needs "npm run desk" (and with --live, "npm run proxy"). No microphone is used: the test plays the part of the
// browser's speech recognition and speech voices, so it checks our side of both, not how well a browser hears.
import { spawn } from "node:child_process"; import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { join } from "node:path"; import { tmpdir } from "node:os";
const dir = process.argv[2] || mkdtempSync(join(tmpdir(), "voice-")), live = process.argv.includes("--live"), port = 9341, profile = mkdtempSync(join(tmpdir(), "voice-profile-")); mkdirSync(dir, { recursive: true });
const chrome = spawn(process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
const nap = ms => new Promise(r => setTimeout(r, ms)); let t; for (let i = 0; i < 60 && !t; i++) { await nap(250); t = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).then(l => l.find(x => x.type === "page")).catch(() => null); }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
let id = 0, paid = false, rime = 200; const wait = new Map(), calls = { model: 0, rime: [] };
const go = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const answer = (requestId, code, type, body) => go("Fetch.fulfillRequest", { requestId, responseCode: code, responseHeaders: [{ name: "Access-Control-Allow-Origin", value: "*" }, { name: "Access-Control-Allow-Headers", value: "authorization, content-type" }, { name: "Content-Type", value: type }], body });
// One silent tenth of a second, as a WAV file.
const wav = (() => { const n = 800, b = Buffer.alloc(44 + n * 2); b.write("RIFF"); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40); return b.toString("base64"); })();
ws.onmessage = e => {
  const m = JSON.parse(e.data); if (m.id) return void wait.get(m.id)?.(m.result);
  if (m.method !== "Fetch.requestPaused") return;
  const { requestId, request: q } = m.params;
  if (/rime\.ai/.test(q.url)) { if (q.method !== "OPTIONS") calls.rime.push({ ...JSON.parse(q.postData), key: q.headers.Authorization }); return void answer(requestId, q.method === "OPTIONS" ? 200 : rime, rime === 200 ? "audio/wav" : "application/json", rime === 200 ? wav : ""); }
  if (/\/chat\/completions/.test(q.url)) calls.model++;
  if (/\/v1\/models/.test(q.url) && !paid) return void answer(requestId, 200, "application/json", Buffer.from('{"object":"list","ready":false,"data":[]}').toString("base64"));
  go("Fetch.continueRequest", { requestId });
};
const run = async x => { const r = await go("Runtime.evaluate", { expression: `(async()=>{const $=i=>document.getElementById(i),nap=ms=>new Promise(r=>setTimeout(r,ms));${x}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const shot = async n => writeFileSync(join(dir, `${n}.png`), Buffer.from((await go("Page.captureScreenshot", { format: "png" })).data, "base64"));
let good = 0; const bad = [], check = (name, ok, more = "") => { ok ? good++ : bad.push(name); console.log(ok ? "ok  " : "FAIL", name, ok ? "" : JSON.stringify(more)); };
const pretend = `window.SCRIPT=[];window.SPOKEN=[];window.HEARD=[];
window.webkitSpeechRecognition=window.SpeechRecognition=class{start(){HEARD.push(this.lang);const s=SCRIPT.length?SCRIPT.shift():window.ANSWER?.();setTimeout(()=>{if(s===undefined)return;if(s.error)this.onerror?.({error:s.error});else if(s)this.onresult?.({results:[[{transcript:s}]]});this.onend?.()},40)}abort(){this.onend?.()}};
Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>['en-IN','en-US','hi-IN','fr-CA'].map(lang=>({lang,name:lang})),cancel(){},speak(u){SPOKEN.push(u.lang+'|'+u.text);setTimeout(()=>u.onend?.(),20)},addEventListener(){}}});window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};`;
await go("Page.enable"); await go("Fetch.enable", { patterns: [{ urlPattern: "*rime.ai*" }, { urlPattern: "*/v1/*" }] }); await go("Page.addScriptToEvaluateOnNewDocument", { source: pretend });
await go("Emulation.setDeviceMetricsOverride", { width: 1360, height: 850, deviceScaleFactor: 1.5, mobile: false });
const open = async ready => { paid = ready; await go("Page.navigate", { url: "about:blank" }); await nap(150); await go("Page.navigate", { url: "http://localhost:8081/" }); for (let i = 0; i < 40; i++) { await nap(250); if (await run("return /View only|connected/.test($('assistant-status')?.textContent||'')").catch(() => 0)) break; } };
const until = async (x, ms = 9000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await run(`return !!(${x})`)) return true; await nap(150); } return false; };
try {
  await open(false);
  // ---- the view-only chat
  check("says at once that the chat is view only", /^View only here/.test(await run("return $('assistant-status').textContent")));
  await run("$('talk').click()"); await nap(700); await shot("demo-start");
  check("offers five recorded examples and a way to add a key", (await run("return document.querySelectorAll('.starters button').length")) === 6);
  await run("document.querySelectorAll('.starters button')[1].click()"); await nap(1800); await shot("demo-hindi");
  check("shows a whole example, marked as one", await run("return document.querySelectorAll('.ns-msg.example').length===4&&/recorded/.test(document.querySelector('.example-note').textContent)"));
  await go("Runtime.evaluate", { expression: "document.getElementById('ns-input').focus()" }); await go("Input.insertText", { text: "My father died yesterday" });
  for (const type of ["keyDown", "keyUp"]) await go("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await nap(400); await shot("demo-typed");
  check("typing and Enter says view only, and nothing is sent", (await run("return /not sent to anyone/.test([...document.querySelectorAll('.ns-msg.bot')].at(-1).textContent)&&$('ns-input').value===''")) && calls.model === 0, calls);
  check("the send button does the same", await run("const n=document.querySelectorAll('.ns-msg').length;$('ns-input').value='hello';$('ns-send').click();return document.querySelectorAll('.ns-msg').length===n+2") && calls.model === 0);
  check("examples get no false warnings", (await nap(1800), await run("return document.querySelectorAll('.reply-check').length")) === 0);
  await run("document.querySelector('.example-row button').click()"); await nap(400); await shot("demo-key");
  check("the key button opens the key settings", await run("return $('assistant').classList.contains('setting')&&document.querySelector('.ns-settings').open"));
  // ---- the questions, by voice, with no key and no model
  await open(false); await shot("home");
  await run("SCRIPT=['a death'];const {desk}=await import('/js/page.js');window.STEPS=0;window.ANSWER=()=>{const s=desk.step();if(STEPS===2)return 'stop';if(!s||s.kind==='things')return 'yes';if(s.type==='date')return STEPS++?'14 December 2026':'the big tree';return s.type==='yesno'?'yes':s.options?.[0].label||'5'};document.querySelector('#start [data-speak]').click()");
  check("voice starts a case from the first page and answers questions", await until("STEPS===2&&$('voice').hidden", 20000), await run("return [SPOKEN,SCRIPT,$('voice-state').textContent]"));
  const spoken = await run("return SPOKEN"); console.log("     spoken:", spoken.map(s => s.slice(0, 90)).join(" / "));
  check("a wrong date is refused aloud and asked again", spoken.some(s => /could not read that as a date/i.test(s)));
  check("the date counts after it is said properly", await run("const {desk}=await import('/js/page.js');return JSON.stringify(desk.case.values).includes('2026-12-14')"));
  await run("window.ANSWER=null;SCRIPT=['perhaps the green one'];const {desk}=await import('/js/page.js');await desk.clear();await desk.begin(['crash']);location.hash='#home';await nap(100);location.hash='#ask';await nap(300);document.querySelector('#ask [data-speak]').click()"); await nap(1500); await shot("voice-ask");
  check("the pill shows while it listens", await run("return !$('voice').hidden"));
  const before = await run("return $('ask-heading').textContent"); await run("$('voice-stop').click()");
  check("words that match no answer choose nothing", (await run("return $('ask-heading').textContent")) === before);
  await run("SCRIPT=[{error:'not-allowed'}];document.querySelector('#ask [data-speak]').click()");
  check("a blocked microphone is explained", await until("/microphone is blocked/.test($('voice-state').textContent)"));
  await run("SCRIPT=['','']; $('voice').hidden=true; document.querySelector('#ask [data-speak]').click()");
  check("silence stops it", await until("/Nothing was heard/.test($('voice-state').textContent)"));
  // Every kind of question, start to end, by voice alone.
  await run("SPOKEN.length=0;SCRIPT=[];const {desk}=await import('/js/page.js');await desk.clear();await desk.begin(['death']);location.hash='#ask';await nap(200);const says={date:'12 November 2026',int:'52',money:'3 lakh',months:'4 years',hours:'3 hours'};window.ANSWER=()=>{const s=desk.step();return s?.kind==='things'||s?.type==='yesno'?'yes':s?.options?s.options[0].label:says[s?.type]||'yes'};document.querySelector('#ask [data-speak]').click()");
  const finished = await until("$('voice').hidden", 60000), end = await run("window.ANSWER=null;const {desk}=await import('/js/page.js');const q=desk.step();return [q?.kind||null,q?.fact||null,desk.groups().open.length,$('voice-state').textContent,SPOKEN.at(-1)]");
  check("a whole death case can be answered by voice", finished && end[2] > 3 && (end[0] === null || end[0] === "clash"), end); console.log("     found:", end[2], "| last words:", end[4]);
  // Hindi
  await run("const s=$('language');s.value='hi';s.dispatchEvent(new Event('change'));await nap(900);SPOKEN.length=0;HEARD.length=0;const {desk}=await import('/js/page.js');await desk.clear();location.hash='#home';await nap(300);SCRIPT=[document.querySelector('[data-event=hospital] b').textContent,'रुको'];document.querySelector('#start [data-speak]').click()"); await until("$('voice').hidden&&SPOKEN.length>1");
  const hindi = await run("const {desk}=await import('/js/page.js');return [SPOKEN[0],HEARD[0],desk.case.values.hospital]"); check("the questions work in Hindi", /^hi-IN\|/.test(hindi[0]) && hindi[1] === "hi-IN" && hindi[2] === true, hindi);
  await run("const s=$('language');s.value='en';s.dispatchEvent(new Event('change'));await nap(300)");
  // ---- Rime, against a pretend Rime with a made-up key
  await run("$('rime-key').value='made-up-for-this-test';$('rime-form').requestSubmit();SPOKEN.length=0;const {voice}=await import('/js/page.js');voice.begin();await voice.say('Hello there. This is a test.','en');voice.stop()");
  check("with a Rime key, Rime reads", calls.rime.length === 1 && calls.rime[0].speaker === "astra" && calls.rime[0].modelId === "coda" && (await run("return SPOKEN.length")) === 0, [calls.rime.map(({ key, ...r }) => r), await run("return $('rime-status').textContent")]);
  check("the Rime key stays in this tab", await run("return !Object.keys(localStorage).some(k=>/rime/.test(k))&&$('rime-key').value===''"));
  rime = 401; await run("const {voice}=await import('/js/page.js');voice.begin();await voice.say('Second.','en');voice.stop()");
  check("a refused Rime key falls back to the browser's voice", await run("return SPOKEN.length===1&&/did not accept/.test($('rime-status').textContent)"));
  await run("$('rime-off').click()"); check("the Rime key can be removed", await run("return sessionStorage.getItem('sakring-rime-key')===null&&$('rime-off').hidden"));
  if (live) {
    await open(true); await run("$('talk').click();$('voice-free').checked=true;SCRIPT=['A car hit my scooter on 14 December 2026 and my leg is broken','yes','yes','stop'];document.querySelector('.ns-mic').click()");
    const ok = await until("SPOKEN.length>=2||/blocked|heard/.test($('voice-state').textContent)", 100000); await nap(500); const said = await run("return [SPOKEN,document.querySelectorAll('.ns-msg.user').length,$('voice-state').textContent]");
    check("hands-free: sends what was said, reads the details back, and speaks the reply", ok && said[1] >= 1 && said[0].length >= 1, said); console.log("     spoken:", said[0].map(s => s.slice(0, 400)).join("\n       "));
    await shot("voice-chat");
  }
  await go("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await open(false); await shot("phone-home"); await run("$('talk').click()"); await nap(700); await shot("phone-demo");
  check("no sideways scroll on a phone", await run("return document.documentElement.scrollWidth<=innerWidth"));
} finally { ws.close(); chrome.kill(); await nap(500); rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); }
console.log(`\n${good} passed, ${bad.length} failed. Pictures in ${dir}`); process.exit(bad.length ? 1 : 0);
