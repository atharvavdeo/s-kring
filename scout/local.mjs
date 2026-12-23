// Runs the local crawler (crawl.py) as a separate program and gives back its answer.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = p => fileURLToPath(new URL(p, import.meta.url));
export function crawl(job, { python = here("./.venv/bin/python") } = {}) {
  if (!existsSync(python)) throw new Error("The local crawler is not installed. Run: npm run scout:install");
  return new Promise((ok, fail) => {
    // Nothing from our environment goes to the crawler, so no key can reach a web page.
    const p = spawn(python, ["-I", here("./crawl.py")], { env: { PATH: process.env.PATH, HOME: process.env.HOME, LANG: "en_US.UTF-8" } }), out = [], err = [];
    const late = setTimeout(() => p.kill("SIGKILL"), ((job.seconds || 60) + 90) * 1000);
    p.stdout.on("data", d => out.push(d)); p.stderr.on("data", d => err.push(d)); p.on("error", fail);
    p.on("close", code => { clearTimeout(late); try { ok(JSON.parse(Buffer.concat(out).toString("utf8"))); } catch { fail(new Error(`the crawler stopped (${code}): ${Buffer.concat(err).toString("utf8").trim().split("\n").at(-1)}`)); } });
    p.stdin.on("error", () => {}); p.stdin.end(JSON.stringify(job));
  });
}
