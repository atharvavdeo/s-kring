// A tamper-evident list of who did what. Each record holds the hash of the one before it.
// Personal values never go in: only fact names and salted hashes.
export function canonical(v) {
  if (v === undefined) return "null";
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  return `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`;
}
export async function sha256(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export class Recorder {
  #salt; #queue = Promise.resolve();
  constructor({ salt = crypto.randomUUID(), now = () => new Date().toISOString(), onEvent = () => {}, events = [] } = {}) {
    this.#salt = salt; this.now = now; this.onEvent = onEvent; this.events = [...events];
  }
  // For the person's own saved copy. The salt never goes into an exported record.
  saved() { return { salt: this.#salt, events: this.events }; }
  hash(value) { return sha256(this.#salt + canonical(value)); }

  // Writes happen one at a time, so two quick clicks cannot fork the chain.
  add(event) {
    const run = this.#queue.then(async () => {
      const { owner, action, parents = [], outcome = "ok", detail = {} } = event;
      if (!owner || !action) throw new Error("A record needs an owner and an action.");
      const previous = this.events.at(-1)?.hash || "";
      const body = { id: `e${this.events.length + 1}`, at: this.now(), owner, action, parents, outcome, detail, previous };
      const record = Object.freeze({ ...body, hash: await sha256(canonical(body)) });
      this.events.push(record);
      this.onEvent(record);
      return record;
    });
    this.#queue = run.catch(() => {});
    return run;
  }
}

// Returns the id of the first record that was changed, moved or removed, or null.
export async function firstBrokenRecord(events) {
  let previous = "";
  for (const e of events) {
    const { hash, ...body } = e;
    if (body.previous !== previous || hash !== await sha256(canonical(body))) return e.id;
    previous = hash;
  }
  return null;
}
