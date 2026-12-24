// Tries PDF forms and the sample case in a real Chrome: node tools/test-forms.mjs [address] [folder for pictures]
// Needs "npm run desk", "npm run transport", "npm run insurer" and the proxy. It works with or without an AI key.
import { chrome, nap } from "./chrome.mjs";
const site = process.argv[2] || "http://localhost:8081", out = process.argv[3];
let good = 0;
const bad = [], check = (name, ok, more = "") => { ok ? good++ : bad.push(name); console.log(ok ? "ok  " : "FAIL", name, ok ? "" : JSON.stringify(more)?.slice(0, 500)); };
const real = c => c.errors.filter(e => !/sessionStorage/.test(e));

// Runs inside the page: makes, reads and fills three forms.
const WORK = `const F=await import("/js/forms.js"),{PDFDocument,StandardFonts}=await import("/pdf/pdf-lib.js"),out={};
const v={name:"Asha Rao",address:"12 Lake Road, Pune",person:"Mohan Rao",crash_date:"20 December 2026",police:"Deccan Police Station",dead:true,age:"52",today:"24 December 2026",refund:"17,000",refund_words:F.inWords(17000)};
for(const f of F.READY){const b=await F.readyPdf(f,v),q=await F.readForm(b,v),done=await F.fillForm(b,q.boxes);
  out[f.id]={ok:q.ok,n:q.boxes.length,filled:q.boxes.filter(x=>x.value).length,secret:q.boxes.filter(x=>/aadhaar|account n|ifsc|signature/i.test(x.label)&&x.value).length,starts:String.fromCharCode(...done.slice(0,5))}}
const doc=await PDFDocument.create(),p=doc.addPage([595,842]),font=await doc.embedFont(StandardFonts.Helvetica);let y=780;
for(const l of ["CLAIM FORM","Name of the claimant: ______________________________","Date of accident: ............................","Bank account number: ____________________"]){p.drawText(l,{x:60,y,size:11,font});y-=34}
const flat=await doc.save(),q=await F.readForm(flat,v);out.flat={ok:q.ok,labels:q.boxes.map(x=>[x.label,x.value||""])};
const done=await F.fillForm(flat,q.boxes);out.bigger=done.length>flat.length;
out.no=(await F.readForm(new TextEncoder().encode("hello"),v)).reason;return out`;

async function forms() {
  const c = await chrome(out);
  await c.size(1280, 900); await c.visit(`${site}/app`, 4500);
  const r = await c.run(WORK), a = r?.hit_and_run, b = r?.small_fraud;
  check("both ready forms can be read and filled", a?.ok && b?.ok && a.filled > 4 && b.filled > 2 && a.starts === "%PDF-", r);
  check("account, Aadhaar and signature boxes stay empty", a?.secret === 0 && b?.secret === 0 && r.flat?.labels.every(([l, v]) => !/account/i.test(l) || !v), r);
  check("a flat form with lines is read and filled", r?.flat?.ok && r.flat.labels.length === 3 && r.flat.labels[0][1] === "Asha Rao" && r.bigger, r?.flat);
  check("a file that is not a PDF is refused", /not a PDF/.test(r?.no), r?.no);
  await c.run("$('#talk').click()"); await nap(1200);
  await c.say("My husband died in a hit and run on 20 December 2026");
  const said = await c.say("Give me the hit and run claim form");
  check("the chat hands over a form with a card", await c.run("return /Form I/.test($('.paper')?.textContent||'')"), said.text);
  await c.run("$$('.paper button').at(-1).click()"); await nap(900);
  if (out) await c.shot("form");
  await c.run("const i=$('.form .box input');i.value='Asha Rao';i.dispatchEvent(new Event('input'));$$('.form button').find(b=>/Make/.test(b.textContent)).click()"); await nap(2500);
  const buttons = await c.run("return $$('.form button').filter(b=>b.checkVisibility()).map(b=>b.textContent).join()");
  check("the filled PDF can be saved or emailed", /Save PDF/.test(buttons) && /Email it/.test(buttons), buttons);
  await c.size(390, 844, 2, true); await nap(500);
  check("the form fits a phone", await c.run("const d=$('.form');return d.scrollWidth<=d.clientWidth+1&&document.documentElement.scrollWidth<=390"));
  if (out) await c.shot("form-phone");
  check("no page errors with forms", !real(c).length, real(c));
  c.close();
}
async function sample() {
  const c = await chrome(out), total = "return $('#money')?.innerText.includes('Fixed amounts')||false";
  await c.size(1360, 850); await c.visit(`${site}/app`, 5000);
  for (let i = 0; i < 60 && await c.run("return !$('#sample-note').hidden&&!!$('#ns-input')?.value") !== true; i++) { if (i % 20 === 0) await c.run("if($('#sample-note').hidden)$('#try-sample').click()"); await nap(500); }
  const first = await c.run(total), words = await c.run("return $('#ns-input').value");
  check("the sample case says it is a sample, and fills in the first question", await c.run("return !$('#sample-note').hidden") && /Gaadi Bhaiya/.test(words), words);
  const r = await c.say(words, { limit: 80 });
  if (out) await c.shot("sample");
  check("the transport office's answer turns the claim from possible to likely", !first && await c.run(total), { first, reply: r.text });
  const flags = await c.run("return $$('.reply-check').map(x=>x.textContent).join()");
  check("the office's own dates are not called made up", !/31 March/.test(flags), flags);
  await c.run("$('#sample-off').click()"); await nap(700);
  check("the sample can be cleared", await c.run("return $('#sample-note').hidden&&!$('#start').hidden"));
  check("no page errors with the sample", !real(c).length, real(c));
  c.close();
}
await Promise.all([forms(), nap(600).then(sample)]);
console.log(`${good} ok, ${bad.length} failed${bad.length ? `: ${bad.join("; ")}` : ""}`);
process.exit(bad.length ? 1 : 0);
