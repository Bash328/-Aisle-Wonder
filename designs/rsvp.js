// Shared RSVP store for the designs. A real wedding turns it on from the script tag (data-api only to use another server):
//   <script src="rsvp.js" data-site="ana-and-leo"></script>
// Without data-site the page is a preview: RSVP.live is false, designs keep their sample guests and show their .aw-sample notes.
window.RSVP = (() => {
  const tag = document.currentScript, site = tag?.dataset.site, api = (tag?.dataset.api || 'https://aisle-wonder-rsvp.cwakiku.workers.dev').replace(/\/$/, '');
  const live = !!site, url = `${api}/api/${site}/rsvps`, store = `rsvp:${site}`;
  if (live) document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('.aw-sample').forEach(e => e.remove())); // "sample wedding" notes are for previews only
  const mine = () => { try { return JSON.parse(localStorage.getItem(store)) || null; } catch { return null; } };
  const req = async (u, opt) => {
    const oops = 'Your reply did not go through. Please check your connection and try again.';
    const r = await fetch(u, opt).catch(() => { throw new Error(oops); });
    const b = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(b.error || oops);
    return b;
  };
  return {
    live,
    mine, // {id, key, name} of this browser's latest reply, if any
    // Everyone's replies: [{id, name, attending, extra}]. Notes stay private to the couple.
    list: () => live ? req(url) : Promise.resolve([]),
    // Sends a new reply, or changes this browser's earlier one. Returns {id}.
    async send({ name, attending, note, extra }) {
      if (!String(name || '').trim()) throw new Error('Please write your name first.'); // "required" lets a name of only spaces through
      if (!live) return { id: 0 };
      // note/extra left undefined drop out of the JSON, so changing a reply keeps what it didn't resend
      // a different name is a different guest (a family replying on one phone), so only the same name changes the earlier reply
      const same = n => String(n || '').trim().toLowerCase(), old = mine(), m = old && same(old.name) === same(name) ? old : null;
      const body = { name, attending: !!attending, note, extra };
      const opt = b => ({ method: m ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
      const r = m ? await req(`${url}/${m.id}`, opt({ ...body, key: m.key })) : await req(url, opt(body));
      if (!m) try { localStorage.setItem(store, JSON.stringify({ id: r.id, key: r.key, name })); } catch {}
      return { id: r.id };
    },
  };
})();
