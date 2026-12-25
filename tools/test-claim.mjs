// The claim page, the papers and the language switch in a real Chrome.
// node tools/test-claim.mjs [address] [folder for pictures]. Needs "npm run desk" (and the proxy for the chat).
import { chrome, nap } from "./chrome.mjs";
const site = process.argv[2] || "http://localhost:8081", out = process.argv[3];
let good = 0; const bad = [], check = (name, ok, more = "") => { ok ? good++ : bad.push(name); console.log(ok ? "ok  " : "FAIL", name, ok ? "" : JSON.stringify(more)?.slice(0, 500)); };
const until = async (c, t, limit = 12) => { for (let i = 0; i < limit * 5; i++) { if (await c.run(`return !!(${t})`) === true) return true; await nap(200); } return false; };
const calm = c => c.errors.filter(e => !/sessionStorage/.test(e)), press = (w, where = "#one") => `const b=$$('${where} button').find(b=>b.textContent.trim()==='${w}');b?.click();return !!b`;
const sample = async c => { await c.visit(`${site}/app`, 3000); await c.run("$('#try-sample').click()"); await until(c, "$$('.claim').length>2&&$('#sample-note')&&!$('#sample-note').hidden", 30); await until(c, "(await import('/js/page.js')).desk.files.length===2", 30); await c.run("$('#talk-close')?.click()"); };
const open = async (c, id) => { await c.run(`location.hash='#claim-${id}'`); return until(c, "$('#one-heading')&&!$('#one').hidden"); };
const full = async (c, n, w, k = 1, m = false) => { if (!out) return; await c.size(w, await c.run("return document.documentElement.scrollHeight"), k, m); await nap(1100); await c.shot(n); };
// A photo with a place hidden in it, the way phones write one, and a small PDF.
const PHOTO = `const k=document.createElement('canvas');k.width=2600;k.height=1900;const x=k.getContext('2d');x.fillStyle='#cfe';x.fillRect(0,0,2600,1900);x.fillStyle='#123';x.font='160px serif';x.fillText('Salary slip',200,400);const j=new Uint8Array(await (await new Promise(r=>k.toBlob(r,'image/jpeg',.9))).arrayBuffer()),t=new TextEncoder().encode('Exif\\0\\0GPS 19.0760N 72.8777E'),app=new Uint8Array([255,225,0,t.length+2,...t]),F=new File([j.slice(0,2),app,j.slice(2)],'slip.jpg',{type:'image/jpeg'});`;
const pdfOf = async c => `const F=new File([Uint8Array.from(atob("${(await c.go("Page.printToPDF", {})).data}"),c=>c.charCodeAt(0))],'number.pdf',{type:'application/pdf'});`;
// The device's file chooser cannot be opened by a script, so the file is given to the chooser's own input.
const give = (file, key) => `${file}const d=new DataTransfer();d.items.add(F);const seen=new MutationObserver(l=>{for(const n of l.flatMap(m=>[...m.addedNodes]))if(n.type==='file'){n.click=()=>{};n.files=d.files;setTimeout(()=>n.dispatchEvent(new Event('change')),0);seen.disconnect()}});seen.observe(document.body,{childList:true});const c0=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type!=='file')c0.call(this)};$$('[data-k]').find(e=>e.dataset.k===${JSON.stringify(`add-paper:${key}`)}).click();await new Promise(r=>setTimeout(r,1200));HTMLInputElement.prototype.click=c0;`;

async function papers() {
  const c = await chrome(out); await c.size(1440, 1000); await sample(c);
  check("each claim says how strong it is and links to its page", await c.run("return $$('.claim').every(a=>/^#claim-/.test(a.getAttribute('href'))&&/(Very good|Good|Some|Low) chance/.test(a.innerText))") === true);
  await c.run("$('.claim[href$=TRIBUNAL]').click()"); await until(c, "$('#one-heading')"); const t = await c.run("return $('#one').innerText");
  check("the page shows summary, status, chances, papers and advice", ["Our estimate", "Status", "Your papers", "How to improve your chances", "How to claim"].every(w => t.includes(w)), t);
  check("no percentage is given", !/\d ?%|per cent/.test(t), t); check("two sample papers are seen", await until(c, "$$('#one .thumb img').length===2&&$$('#one .thumb img').every(i=>i.naturalWidth)"));
  const v = () => c.run("return Number($('#one .dome.big').style.getPropertyValue('--v'))"), before = await v();
  await c.run(give(PHOTO, "Proof of income or wages")); check("a photo fills its place and ticks it", await until(c, "$('[data-k=\"see-paper:Proof of income or wages\"]')&&$('[data-k=\"have-paper:Proof of income or wages\"]').checked"));
  check("the claim looks stronger after it", await v() > before, [before, await v()]);
  const f = await c.run("const {desk,files}=await import('/js/page.js'),f=desk.files.find(f=>f.name==='slip.jpg'),b=await files.blob(f.id),i=await createImageBitmap(b),t=new TextDecoder('latin1').decode(await b.arrayBuffer());return {w:i.width,place:/GPS|Exif/.test(t)}"); check("the photo is smaller, and the place in it is gone", f.w === 2000 && f.place === false, f);
  await c.run(give(await pdfOf(c), "The other vehicle's number and insurer")); check("a PDF fills its place, and all papers make it ready", await until(c, "/Ready to send/.test($('#one').innerText)"), await c.run("return $('#one').innerText.slice(0,600)"));
  await c.run("$('[data-k=\"see-paper:The other vehicle\\'s number and insurer\"]').click()"); check("a PDF opens on the page", await until(c, "$('.viewer canvas')&&$('.viewer [role=status]').textContent===''")); if (out) await c.shot("pdf"); await c.run(press("Close", ".viewer"));
  const s = await c.run("const {desk}=await import('/js/page.js');return JSON.stringify(desk.state())+JSON.stringify(desk.explain('TRIBUNAL'))"); check("the assistant gets no file and no file name", !/slip\.jpg|number\.pdf|base64/.test(s));
  await c.run(press("I have sent it")); check("sent is noted, and the advice changes", await until(c, "/Waiting for their answer/.test($('#one').innerText)&&/What to do now/.test($('#one').innerText)")); await c.run(press("They said no")); check("a refusal gives the next steps", await until(c, "/reason in writing/.test($('#one').innerText)"), await c.run("return $('#one').innerText")); check("after an answer the estimate is gone, and no tile is empty", await c.run("return !$('#one .odds-tile')&&$$('#one .vital').every(t=>t.innerText.trim())") === true); if (out) await c.shot("refused");
  await c.run(press("Undo")); await until(c, "/Waiting/.test($('#one').innerText)"); await c.run(press("Undo")); check("both can be undone", await until(c, "/Ready to send/.test($('#one').innerText)"));
  await c.run("$('.back a').click()"); check("the way back leads to all claims", await until(c, "location.hash==='#results'&&$('#one').hidden"));
  // Kept, locked, and forgotten.
  await c.run("$('#dock-case').click()"); await until(c, "!$('#record').hidden"); check("My case shows every claim and every paper", await c.run("return $$('#stand-list a').length>2&&$$('#gallery img').length===4") === true); await c.run("$('#keep').click()"); await nap(1200);
  const db = "const db=await new Promise(r=>{const q=indexedDB.open('sakring');q.onsuccess=()=>r(q.result)}),all=await new Promise(r=>{const q=db.transaction('kv').objectStore('kv').getAllKeys();q.onsuccess=()=>r(q.result)}),one=await new Promise(r=>{const k=all.find(k=>String(k).startsWith('file:'));if(!k)return r(null);const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result)});db.close();";
  const kept = await c.run(`${db}return {n:all.filter(k=>String(k).startsWith('file:')).length,locked:!!one?.iv&&!/^(\\xff\\xd8|%PDF)/.test(new TextDecoder('latin1').decode(one.data.slice(0,4)))}`); check("files are kept only after the switch, and locked", kept.n === 4 && kept.locked, kept);
  await c.visit(`${site}/app#claim-TRIBUNAL`, 2000); check("after a reload the same page opens with its papers", await until(c, "$$('#one .thumb img').length===4"), await c.run("return location.hash+$('#one').innerText.slice(0,200)"));
  await c.run("$('[data-k=\"see-paper:Police report\"]').click()"); check("a kept file opens again", await until(c, "$('.viewer img')?.naturalWidth>800")); await c.run(press("Remove", ".viewer")); await nap(600); const less = await c.run(`${db}return all.filter(k=>String(k).startsWith('file:')).length`); check("a removed file leaves the device too", less === 3, less);
  await c.run("const {desk}=await import('/js/page.js');await desk.clear()"); await nap(500); check("deleting the case deletes the files", await c.run(`${db}return all.filter(k=>k!=='key').length`) === 0);
  check("no errors on the page (papers)", !calm(c).length, calm(c)); c.close();
}

async function asking() {
  const c = await chrome(out); await c.size(1440, 1000); await sample(c); await open(c, "NO-FAULT");
  const n = await c.run("return $$('#one .better button').length"); check("advice comes with a button", n > 0, n);
  const fact = await c.run("const b=$$('#one .better button').find(b=>/found out|Answer/.test(b.textContent));b?.click();return !!b"); if (fact === true) { check("an open answer can be given from the claim", await until(c, "location.hash==='#ask'")); await c.run("const b=$$('#ask button,#ask .choice,[data-view=ask] button').find(b=>/^Yes/.test(b.textContent.trim()));b?.click()"); check("and it leads back to the claim", await until(c, "location.hash==='#claim-NO-FAULT'"), await c.run("return location.hash")); }
  await c.visit(`${site}/app#claim-NOTHING`, 1500); check("a wrong address opens the first page", await c.run("return $('#one').hidden") === true, await c.run("return location.hash"));
  check("no errors on the page (asking)", !calm(c).length, calm(c)); c.close();
}

async function words() {
  const c = await chrome(out); await c.go("Page.addScriptToEvaluateOnNewDocument", { source: "try{if(!sessionStorage.getItem('t')){sessionStorage.removeItem('sakring-look-asked');sessionStorage.setItem('t','1')}Object.defineProperty(navigator,'languages',{get:()=>['hi-IN','en']})}catch{}" });
  await c.size(1440, 900); await c.visit(`${site}/app`, 3500); check("the first note offers language and look", await c.run("return $('.look-note').checkVisibility()&&$('#language-2').options.length===12&&$('#language-hint').textContent==='हिन्दी'") === true, await c.run("return $('.look-note').innerText")); if (out) await c.shot("note");
  await c.run("$('#language-hint').click()"); check("one press changes the page to the device's language", await until(c, "document.documentElement.lang==='hi'&&$('#language-now').textContent==='हिन्दी'&&/[\\u0900-\\u097F]/.test($('h1').textContent)", 20));
  await c.run("$('#talk')?.click()"); check("the chat's own words change too", await until(c, "$$('#agent-app .starters button').length===3&&[...$$('#agent-app .starters button'),$('#ns-msgs .ns-msg.bot')].every(e=>/[\\u0900-\\u097F]/.test(e.textContent))&&/[\\u0900-\\u097F]/.test($('#ns-input').placeholder)"));
  await c.run("$('#look-keep').click();const l=$('#language');l.value='en';l.dispatchEvent(new Event('change'))"); check("the switch in the header changes it back", await until(c, "document.documentElement.lang==='en'&&$('#language-now').textContent==='English'")); check("the note is gone", await until(c, "!$('.look-note').checkVisibility()", 4)); check("no errors on the page (words)", !calm(c).length, calm(c)); c.close();
}

async function sizes(langs) {
  const c = await chrome(out); await c.size(1440, 1000); await sample(c); await open(c, "TRIBUNAL"); const wide = [];
  for (const l of langs) { await c.size(1440, 1000); await c.run(`const l=$('#language');l.value='${l}';l.dispatchEvent(new Event('change'))`); await until(c, `document.documentElement.lang==='${l}'`, 20); await nap(700);
    for (const w of [360, 375, 768, 1440]) { await c.size(w, 800, 1, w < 500); await nap(250); const r = await c.run("const t=$('.top').getBoundingClientRect(),k=[...$('.top').children].filter(e=>e.checkVisibility()).map(e=>e.getBoundingClientRect());return {over:document.documentElement.scrollWidth-document.documentElement.clientWidth,out:k.some(b=>b.right>document.documentElement.clientWidth+1||b.left<-1),rows:Math.max(...k.map(b=>b.top))-Math.min(...k.map(b=>b.top))}"); if (r.over > 0 || r.out || w < 500 && r.rows > 30) wide.push([l, w, r]); }
    if (l === "ur" || l === "ta") { await full(c, `${l}-phone`, 390, 1, true); } }
  check(`nothing is cut off at any width (${langs})`, !wide.length, wide); c.close();
}
async function looks() { if (!out) return; const c = await chrome(out); await c.size(1440, 1000); await sample(c); await open(c, "TRIBUNAL"); await c.run("$('#theme').click()"); await nap(1200); await full(c, "dark", 1440); await c.run("document.documentElement.dataset.look='glass'"); await nap(600); await full(c, "glass-dark", 1440); await c.run("document.documentElement.dataset.theme='light'"); await full(c, "glass-light", 1440); c.close(); }

// The transport office's answer reaches the case by code, and counts only after a yes.
async function office() {
  const c = await chrome(out); await c.size(1440, 1000); await sample(c); await c.run("$('#talk')?.getAttribute('aria-expanded')!=='true'&&$('#talk').click()");
  const D = "(await import('/js/page.js')).desk", state = () => c.run(`return ${D}.groups().open.find(r=>r.rule==='NO-FAULT').state`), was = await state();
  await c.run("const i=$('#ns-input');i.value='Ask Gaadi Bhaiya who insured PX 01 AB 4821 on 20 December 2026';i.dispatchEvent(new Event('input',{bubbles:true}));$('#ns-send').click()");
  check("the office is asked only after a yes", await until(c, "$$('.ns-consent-actions button').some(b=>/^Allow/.test(b.textContent.trim()))", 40)); await c.run("$$('.ns-consent-actions button').find(b=>/^Allow/.test(b.textContent.trim())).click()");
  check("the office's answer is put on the page by code", await until(c, `${D}.recorder.events.some(e=>e.action==='fact_proposed'&&e.owner==='guide'&&e.detail.fact==='other_insured')&&!$('#waiting').hidden&&/insured that day/.test($('#waiting').innerText)`, 40), await c.run("return $('#waiting').innerText"));
  check("it changes nothing before a yes", was === "possible" && await state() === "possible"); if (out) await c.shot("office");
  await c.run("$('#waiting-yes').click()"); check("after a yes the payment is likely owed", await until(c, `${D}.groups().open.find(r=>r.rule==='NO-FAULT').state==='likely'`)); check("no errors on the page (office)", !calm(c).length, calm(c)); c.close();
}

await Promise.all([papers(), asking(), office(), words(), looks(), sizes(["en", "hi", "bn", "mr"]), sizes(["te", "ta", "gu", "ur"]), sizes(["kn", "or", "ml", "pa"])]);
console.log(`${good} good, ${bad.length} bad${bad.length ? `: ${bad.join("; ")}` : ""}`); process.exit(bad.length ? 1 : 0);
