// Adds invented policies to the page in a real Chrome: PDFs, scans, phone photos, pages on their side and very
// poor photos. node tools/test-policies.mjs [address] [folder for pictures]
// Needs "npm run desk" and the proxy. The AI step is skipped when the proxy has no key.
import { chrome, nap } from "./chrome.mjs";
import { PAPERS, SPOIL } from "./sample-policies.mjs";
const site = process.argv[2] || "http://localhost:8081", out = process.argv[3];
let good = 0, right = 0, asked = 0, certain = 0;
const bad = [], check = (name, ok, more = "") => { ok ? good++ : bad.push(name); console.log(ok ? "ok  " : "FAIL", name, ok ? "" : JSON.stringify(more)?.slice(0, 500)); };
const real = c => c.errors.filter(e => !/sessionStorage/.test(e));
const until = async (c, test, limit = 25) => { for (let i = 0; i < limit * 5; i++) { if (await c.run(`return !!(${test})`) === true) return true; await nap(200); } return false; };
const press = words => `const b=$$('dialog[open] button').find(b=>b.textContent.trim()==='${words}');b?.click();return !!b`;

// ---- the papers: printed to PDF, and photographed badly
async function papers(ids) {
  const c = await chrome(), all = []; await c.size(820, 1000);
  for (const id of ids) {
    const { frameTree: { frame } } = await c.go("Page.getFrameTree"), draw = async html => { await c.go("Page.setDocumentContent", { frameId: frame.id, html }); await nap(200); };
    await draw(PAPERS[id].html); all.push({ id, name: `${id}.pdf`, type: "application/pdf", data: (await c.go("Page.printToPDF", { printBackground: true })).data });
    for (const [how, s] of Object.entries(SPOIL)) {
      await c.size(820, 1000, s.scale); await draw(PAPERS[id].html.replace("</style>", `${s.css}</style>`)); let { data } = await c.go("Page.captureScreenshot", { format: "jpeg", quality: s.quality });
      if (s.turn) data = await c.run(`const i=await createImageBitmap(await (await fetch("data:image/jpeg;base64,${data}")).blob()),k=document.createElement("canvas"),side=${s.turn}%180!==0;k.width=side?i.height:i.width;k.height=side?i.width:i.height;const x=k.getContext("2d");x.translate(k.width/2,k.height/2);x.rotate(${s.turn}*Math.PI/180);x.drawImage(i,-i.width/2,-i.height/2);return k.toDataURL("image/jpeg",.6).split(",")[1]`);
      all.push({ id, how, name: `${id}-${how}.jpg`, type: "image/jpeg", data });
    }
  }
  c.close(); return all;
}
const asFile = p => `const F=new File([Uint8Array.from(atob("${p.data}"),c=>c.charCodeAt(0))],"${p.name}",{type:"${p.type}"});`;

// ---- every paper is read, and no wrong value is shown as certain
async function reading(ids) {
  const list = await papers(ids), c = await chrome(); await c.visit(`${site}/app`, 3500);
  for (const p of list) {
    const r = await c.run(`${asFile(p)}const {policies}=await import("/js/page.js"),C=await import("/js/cover.js"),r=await policies.read(F);if(!r.ok)return r;const h=C.hide(r.rows,["holder","insured","nominee"].map(k=>r.found.fields[k]?.value));return {policy:r.policy,found:r.found,hidden:h.text}`), { want, secret } = PAPERS[p.id];
    if (!r?.found) { check(`${p.name} is read`, false, r); continue; }
    const got = k => k in r.found ? r.found[k] : r.found.fields[k]?.value, wrong = Object.keys(want).filter(k => got(k) !== want[k]), sure = wrong.filter(k => r.found.fields[k]?.sure), need = ["poor", "upside"].includes(p.how) ? .7 : .9;
    asked += Object.keys(want).length; right += Object.keys(want).length - wrong.length; certain += sure.length;
    check(`${p.name}: ${Object.keys(want).length - wrong.length} of ${Object.keys(want).length} right, none wrong and certain`, r.policy && !sure.length && 1 - wrong.length / Object.keys(want).length >= need, wrong.map(k => [k, got(k)]));
    const leaks = secret.filter(s => r.hidden.includes(s)); check(`${p.name}: names and long numbers are covered for the AI`, !leaks.length, leaks);
  }
  check(`no errors on the page (${ids})`, !real(c).length, real(c)); c.close();
}

// ---- a person adds one, checks it, and uses it
async function using() {
  const [pdf, , photo] = await papers(["health"]), c = await chrome(out); await c.size(1280, 900); await c.visit(`${site}/app`, 3500);
  const ready = await c.run(`const m=await (await fetch("/agent-manifest.json")).json();try{return (await (await fetch(m.llm_router.base_url+"/models")).json()).ready}catch{return false}`);
  await c.run("$('#add-policy').click()"); await until(c, "$('dialog.own')"); await c.run(`${asFile(photo)}const d=new DataTransfer();d.items.add(F);const i=$('.own input[type=file]');i.files=d.files;i.dispatchEvent(new Event('change'))`);
  check("a photo opens the drawer with its values", await until(c, "$('#own-policy_no')") && await c.run("return $('#own-sum').value") === "10,00,000", await c.run("return $('dialog[open]')?.innerText")); await c.shot("policy-check");
  check("an unclear line is marked, and the paper's words stand beside it", await c.run("return !!$('.own .doubt q')?.textContent.trim()") === true);
  if (ready === true) { await c.run(press("Clean up with AI")); await until(c, "/^(Done|Your free|The free|The AI could|The AI.s)/.test($$('.own [role=status]').at(-1).textContent)", 50); const t = await c.run("return $$('.own [role=status]').at(-1).textContent"); check("the AI tidies the text", /^Done/.test(t), t); await c.shot("policy-ai"); } else console.log("skip the AI step: the proxy has no key");
  await c.run("const i=$('#own-policy_no');i.value='P/700001/01/2026/123456';i.dispatchEvent(new Event('input'));const e=$('#own-end');e.value='soon';e.dispatchEvent(new Event('input'))"); await c.run(press("Save"));
  check("a date that is not a date is not saved", await c.run("return !!$('.own .bad small')") === true); await c.run("const e=$('#own-end');e.value='31/3/2027';e.dispatchEvent(new Event('input'));$('.own .switch').checked=true"); await c.run(press("Save")); await until(c, "!$('dialog[open]')");
  check("it is under My case", /Star Health.*10,00,000.*31 March 2027/s.test(await c.run("return $('#mine-list').innerText")), await c.run("return $('#mine-list').innerText")); await c.shot("policy-saved");
  await c.visit(`${site}/app#case`, 1500); check("it is still there after a reload", await until(c, "/Star Health/.test($('#mine-list')?.innerText)"));
  await c.run("$('#dock-home').click();$('[data-event=hospital]').click()"); await until(c, "!$('#waiting').hidden"); check("what it answers waits for a yes", /Health insurance/.test(await c.run("return $('#waiting-list').innerText"))); await c.run("$('#waiting-yes').click()"); await nap(500);
  const v = await c.run("const {desk}=await import('/js/page.js'),F=await import('/js/forms.js');const s=JSON.stringify(desk.state());return {box:F.matchBox('Policy number',F.valuesOf(desk)).value,sum:F.matchBox('Sum insured',F.valuesOf(desk)).value,known:desk.case.values.health_policy,state:s}");
  check("a form gets the number and the sum", v.box === "P/700001/01/2026/123456" && v.sum === "10,00,000" && v.known === true, v); check("the assistant knows the policy, not the names or the number", /Star Comprehensive/.test(v.state) && !/Kulkarni|700001|0012345678/.test(v.state));
  await c.run("$('#dock-case').click();$('#mine-list button').click()"); await until(c, "$('dialog.own')"); await c.run(press("Remove")); check("it can be removed", !/Star Health/.test(await c.run("return $('#mine-list').innerText")));
  await c.run("$('#talk').click()"); await nap(600); await c.run(`${asFile(pdf)}const d=new DataTransfer();d.items.add(F);const i=$('#agent-app input[type=file]');i.files=d.files;i.dispatchEvent(new Event('change'))`); check("the paperclip in the chat takes a policy too", await until(c, "$('#own-policy_no')"));
  await c.run(press("Close")); check("no errors on the page (using)", !real(c).length, real(c)); c.close();
}
await Promise.all([reading(["health"]), reading(["motor", "life"]), using()]);
console.log(`Values: ${right} of ${asked} right, ${certain} wrong but shown as certain.`); console.log(`${good} good, ${bad.length} bad`); process.exit(bad.length ? 1 : 0);
