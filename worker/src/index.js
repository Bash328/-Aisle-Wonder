// Aisle & Wonder RSVP API (Cloudflare Worker + D1).
//   GET  /api/:site/rsvps        public list: name, attending, extra (never notes)
//   POST /api/:site/rsvps        {name, attending, note?, extra?} -> {id, key}
//   PUT  /api/:site/rsvps/:id    same body + key, to change your own reply
//   GET  /api/:site/export       CSV with notes; header Authorization: Bearer <admin_token>
// shortcut: no rate limiting; add a Cloudflare rate-limit rule on /api/* if spam shows up.

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,Authorization' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });
const fail = (status, error) => json({ error }, status);

// Validate a guest's reply body; returns [clean, error].
export function clean(b) {
  if (!b || typeof b !== 'object') return [null, 'Send JSON'];
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  if (!name || name.length > 60) return [null, 'Name must be 1-60 characters'];
  if (typeof b.attending !== 'boolean') return [null, 'attending must be true or false'];
  const note = typeof b.note === 'string' ? b.note.trim() : '';
  if (note.length > 500) return [null, 'Note is too long'];
  const extra = JSON.stringify(b.extra && typeof b.extra === 'object' && !Array.isArray(b.extra) ? b.extra : {});
  if (extra.length > 500) return [null, 'extra is too large'];
  return [{ name, attending: b.attending ? 1 : 0, note, extra }, null];
}

// "Tom Baker" -> "Tom B.", "Marta" -> "Marta". shortcut: names written without spaces (e.g. 王美咲) show whole; add per-script rules if a couple asks.
export const shortName = n => { const w = n.trim().split(/\s+/), i = w.length > 1 && w.at(-1).match(/[\p{L}\p{N}]/u); return i ? `${w[0]} ${i[0]}.` : w[0]; };   // initial is the surname's first letter, never a symbol

// Spreadsheet-safe CSV cell: quote it, and defuse formula injection (=, +, -, @ at the start).
export const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };

const same = (a, b) => { // constant-time compare for tokens
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0;
};

// Returns the parsed body, or a string error. Size is checked on what actually arrived, since a chunked upload has no Content-Length.
async function body(req) {
  if (+(req.headers.get('Content-Length') || 0) > 4096) return 'Reply is too large';
  const t = await req.text();
  if (t.length > 4096) return 'Reply is too large';
  try { return JSON.parse(t); } catch { return 'Send JSON'; }
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const m = new URL(req.url).pathname.match(/^\/api\/([a-z0-9-]{1,60})\/(rsvps|export)(?:\/(\d+))?\/?$/);
    if (!m) return fail(404, 'Not found');
    const [, slug, what, id] = m;
    const site = await env.DB.prepare('SELECT slug, admin_token FROM sites WHERE slug = ?').bind(slug).first();
    if (!site) return fail(404, 'No such wedding');

    if (what === 'export') {
      if (req.method !== 'GET' || id) return fail(405, 'Method not allowed');
      const auth = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
      if (!same(auth, site.admin_token)) return fail(401, 'Wrong key');
      // sorted by name with repeats flagged: a guest replying from a second phone is a second row, and only the couple can tell if it's one person
      const { results } = await env.DB.prepare('SELECT name, attending, note, extra, created_at, updated_at, COUNT(*) OVER (PARTITION BY lower(name)) AS n FROM rsvps WHERE site = ? ORDER BY lower(name), id').bind(slug).all();
      const rows = [['Name', 'Coming', 'Note', 'Details', 'Replied', 'Changed', 'Check'], ...results.map(r => [r.name, r.attending ? 'Yes' : 'No', r.note, r.extra, r.created_at, r.updated_at, r.n > 1 ? `Same name replied ${r.n} times` : ''])];
      return new Response(rows.map(r => r.map(cell).join(',')).join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${slug}-rsvps.csv"`, ...CORS } });
    }

    if (req.method === 'GET' && !id) {
      // privacy: visitors only learn who is coming, by first name; declines and surnames stay with the couple
      const { results } = await env.DB.prepare('SELECT id, name, extra FROM rsvps WHERE site = ? AND attending = 1 ORDER BY id').bind(slug).all();
      return json(results.map(r => ({ id: r.id, name: shortName(r.name), attending: true, extra: JSON.parse(r.extra) })));
    }

    if (req.method === 'POST' && !id) {
      const b = await body(req);
      if (typeof b === 'string') return fail(b === 'Send JSON' ? 400 : 413, b);
      const [r, err] = clean(b);
      if (err) return fail(400, err);
      const key = crypto.randomUUID();
      const row = await env.DB.prepare('INSERT INTO rsvps (site, name, attending, note, extra, edit_key) VALUES (?, ?, ?, ?, ?, ?) RETURNING id')
        .bind(slug, r.name, r.attending, r.note, r.extra, key).first();
      return json({ id: row.id, key }, 201);
    }

    if (req.method === 'PUT' && id) {
      const b = await body(req);
      if (typeof b === 'string') return fail(b === 'Send JSON' ? 400 : 413, b);
      const [r, err] = clean(b);
      if (err) return fail(400, err);
      const old = await env.DB.prepare('SELECT edit_key FROM rsvps WHERE id = ? AND site = ?').bind(+id, slug).first();
      if (!old || !same(b.key, old.edit_key)) return fail(403, 'You can only change your own reply');
      // a note or extra left out of the change keeps its old value, so a quick yes/no switch can't wipe them
      await env.DB.prepare("UPDATE rsvps SET name = ?, attending = ?, note = COALESCE(?, note), extra = COALESCE(?, extra), updated_at = CURRENT_TIMESTAMP WHERE id = ?")
        .bind(r.name, r.attending, 'note' in b ? r.note : null, 'extra' in b ? r.extra : null, +id).run();
      return json({ id: +id });
    }

    return fail(405, 'Method not allowed');
  },
};
