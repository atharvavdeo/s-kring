import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { allowed, hospitalLink, findList, keepOld } from "../register/hospitals.mjs";

test("robots.txt: our own block wins, then the longest match", () => {
  assert.equal(allowed("", "/a"), true);
  assert.equal(allowed("User-agent: *\nDisallow: /", "/a"), false);
  assert.equal(allowed("User-agent: *\nDisallow: /x\nAllow: /x/open", "/x/open/1"), true);
  assert.equal(allowed("User-agent: *\nDisallow: /\n\nUser-agent: rules-scout\nAllow: /", "/a"), true);
  assert.equal(allowed("User-agent: *\nDisallow: /*.pdf$", "/list.pdf"), false);
  assert.equal(allowed("User-agent: *\nDisallow: /*.pdf$", "/list.pdf?x=1"), true);
});

const page = "https://www.example.co.in/";
test("only the insurer's own hospital list is picked", () => {
  assert.equal(hospitalLink('<a href="/network-hospitals">Network hospitals</a>', page).url, "https://www.example.co.in/network-hospitals");
  assert.equal(hospitalLink('<a href="https://other.example.com/network-hospitals">Network hospitals</a>', page), null);
  for (const bad of ['<a href="/contact-us">Network hospital help</a>', '<a href="/excluded-hospitals">Excluded hospitals</a>', '<a href="/blog/hospital-list">Hospital list</a>', '<a href="javascript:x()">Network hospitals</a>']) assert.equal(hospitalLink(bad, page), null, bad);
});

test("a site that asks programs to stay out is left alone", async () => {
  const asked = [], load = async url => { asked.push(url); return url.endsWith("robots.txt") ? { status: 200, url, body: "User-agent: *\nDisallow: /" } : { status: 200, url, body: "" }; };
  const r = await findList({ name: "Example", website: page }, { load });
  assert.equal(r.list, null); assert.match(r.why, /not to read/); assert.equal(asked.length, 1);
});

test("a site that is down keeps its old link, and one that says no loses it", () => {
  const old = { list: "https://a.example/hospitals" };
  assert.equal(keepOld({ list: null, why: "the site was too slow" }, old).list, old.list);
  assert.equal(keepOld({ list: null, why: "the site answered 503" }, old).list, old.list);
  assert.equal(keepOld({ list: null, why: "the site asks programs not to read it" }, old).list, null);
  assert.equal(keepOld({ list: null, why: "the link answered 404" }, old).list, null);
});

test("the saved list has a website, a list or a reason for each insurer, and only https", async () => {
  const d = JSON.parse(await readFile(new URL("../register/data/hospitals.json", import.meta.url), "utf8"));
  assert.ok(Object.keys(d.insurers).length >= 30);
  for (const [slug, x] of Object.entries(d.insurers)) { assert.ok(x.list || x.website || x.why, slug); if (x.list) assert.match(x.list, /^https:/); }
});
