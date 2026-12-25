// Stands in for Resend in the tests and on a developer's computer. It keeps emails in memory and sends nothing.
export function mailStub(site = null, real = fetch) {
  const box = { sent: [], contacts: new Map(), properties: new Set(), keys: new Map(), fail: 0 };
  const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });
  box.fetcher = async (url, o = {}) => {
    const u = new URL(url); if (u.hostname !== "api.resend.com") return site ? site(u) : real(url, o);
    if (box.fail) { box.fail--; return json({ message: "down" }, 500); } const body = o.body ? JSON.parse(o.body) : null, m = o.method || "GET", id = decodeURIComponent(u.pathname.split("/")[2] || "");
    if (u.pathname === "/emails") { const k = o.headers["Idempotency-Key"]; if (box.keys.has(k)) return box.keys.get(k) === o.body ? json({ id: k }) : json({ message: "used" }, 409); box.keys.set(k, o.body); box.sent.push(body); return json({ id: k }); }
    if (u.pathname === "/contact-properties") { if (m === "GET") return json({ data: [...box.properties].map(key => ({ key })) }); box.properties.add(body.key); return json({ id: body.key }); }
    if (u.pathname === "/contacts" && m === "POST") { for (const k of Object.keys(body.properties || {})) if (!box.properties.has(k)) return json({ message: "no such property" }, 422); box.contacts.set(body.email, { email: body.email, unsubscribed: false, properties: body.properties }); return json({ id: body.email }); }
    if (u.pathname === "/contacts") return json({ has_more: false, data: [...box.contacts.values()].map(c => ({ id: c.email, email: c.email, unsubscribed: c.unsubscribed })) });
    const c = box.contacts.get(id); if (!c) return json({ message: "not found" }, 404);
    if (m === "DELETE") { box.contacts.delete(id); return json({ deleted: true }); } if (m === "PATCH") { Object.assign(c, body, { properties: { ...c.properties, ...Object.fromEntries(Object.entries(body.properties || {}).filter(([, v]) => v !== "")) } }); // like the real one, it ignores empty values
      return json({ id }); }
    return json({ ...c, properties: Object.fromEntries(Object.entries(c.properties || {}).map(([k, value]) => [k, { type: "string", value }])) });
  };
  return box;
}
