// FEATURES.md names files and functions. This keeps it true when the code moves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { GUIDES, LOOK } from "../sites/desk/js/guides.js";
const root = new URL("../", import.meta.url), doc = await readFile(new URL("FEATURES.md", root), "utf8");
test("every file in FEATURES.md exists and holds the functions named beside it", async () => {
  let files = 0, names = 0;
  for (const [, path, more] of doc.matchAll(/\]\((?!https?:|#)([^)#]+)[^)]*\)(?: \(((?:class )?`[^)]*)\))?/g)) {
    const at = new URL(path, root), s = await stat(at).catch(() => null); assert.ok(s, `${path} is missing`); files++; if (!more) continue; const code = await readFile(at, "utf8");
    for (const [, name] of more.matchAll(/`([^`]+)`/g)) { assert.match(code, new RegExp(`(function\\*?|class|const|async|static|,) ${name}\\b|^\\s+${name}\\(`, "m"), `${name} is not in ${path}`); names++; }
  }
  assert.ok(files > 50 && names > 35, `${files} files, ${names} names`);
});
test("its links to its own parts work", () => { const heads = new Set([...doc.matchAll(/^#+ (.+)$/gm)].map(m => m[1].toLowerCase().replace(/[^\p{L}\p{N} -]/gu, "").replace(/ /g, "-"))); for (const [, a] of doc.matchAll(/\]\(#([^)]+)\)/g)) assert.ok(heads.has(a), a); });
test("it lists every tool of the assistant, and counts the guides right", async () => {
  const m = JSON.parse(await readFile(new URL("sites/desk/agent-manifest.json", root), "utf8")), tools = Object.values(m).flatMap(function walk(v) { return Array.isArray(v) ? v.every(x => /^[a-z_]+$/.test(x)) && v.includes("get_case") ? v : v.flatMap(walk) : v && typeof v === "object" ? Object.values(v).flatMap(walk) : []; });
  assert.equal(new Set(tools).size, 15); for (const t of tools) assert.ok(doc.includes(`\`${t}\``), t); assert.equal(GUIDES.length, 13); assert.equal(LOOK.length, 10);
});
