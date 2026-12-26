// Puts the engine, the policy lookup and a small copy of the register into the main site,
// which must hold everything it needs when hosted. Run it again after changing any of them.
import { cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { SHOW } from "../register/lookup.mjs";
const at = p => new URL(`../${p}`, import.meta.url), json = p => JSON.parse(readFileSync(at(p), "utf8")), out = (p, v) => writeFileSync(at(`sites/desk/data/${p}`), JSON.stringify(v));
for (const d of ["engine", "data", "register"]) rmSync(at(`sites/desk/${d}`), { recursive: true, force: true });
for (const d of ["data/policies", "register"]) mkdirSync(at(`sites/desk/${d}`), { recursive: true });
cpSync(at("engine"), at("sites/desk/engine"), { recursive: true });
for (const f of ["lookup.mjs", "trust.mjs"]) cpSync(at(`register/${f}`), at(`sites/desk/register/${f}`));
for (const f of ["index.json", "insurers.json", "shop.json"]) out(f, json(`register/data/${f}`));
// An insurer with no list and no website gives a person nowhere to go, so it is left out.
const hospitals = json("register/data/hospitals.json");
out("hospitals.json", { ...hospitals, insurers: Object.fromEntries(Object.entries(hospitals.insurers).filter(([, x]) => x.list || x.website)) });
let n = 0;
for (const f of readdirSync(at("register/data/policies"))) {
  const d = json(`register/data/policies/${f}`);
  // Only what the page shows about a claim.
  out(`policies/${f}`, { credit: d.credit, policies: d.policies.map(p => { n++; return { ...p, facts: p.facts && Object.fromEntries(SHOW.filter(k => p.facts[k]).map(k => [k, p.facts[k]])) }; }) });
}
// What the page needs to work without a connection: its own code, not the assistant or the policy lists.
const walk = d => readdirSync(at(`sites/desk/${d}`), { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(`${d}/${f.name}`) : [`${d}/${f.name}`]);
writeFileSync(at("sites/desk/offline.json"), JSON.stringify(["./app", "styles.css", "umbrella.css", "home/art.js", "home/shapes.js", "app.webmanifest", "icons/icon.svg", "runtime/trusted-types.js", ...["js", "engine", "register", "fonts", "dots"].flatMap(walk).filter(f => /\.(js|mjs|woff2|png)$/.test(f))], null, 1));
console.log(`Main site ready: ${n} policies.`);
