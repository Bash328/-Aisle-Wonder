// Swaps the sample couple (Ana & Leo, 18 September 2027) for the names/date in the page hash: #a=..&b=..&d=YYYY-MM-DD
// Every way the designs write a date: the sample's is swapped for the couple's, here in a preview and by tools/new-site.mjs
// (which imports this list) on their own site, so a new way goes here once and reaches both
const AW_FORMATS = (() => {
  const M = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const W = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const R = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
  const z = n => String(n).padStart(2, '0');
  return [
    t => `${W[t.getDay()]} ${t.getDate()} ${M[t.getMonth()]} ${t.getFullYear()}`,
    t => `${t.getDate()} ${M[t.getMonth()]} ${t.getFullYear()}`,
    t => `${z(t.getDate())} · ${z(t.getMonth() + 1)} · ${t.getFullYear()}`,
    t => `${z(t.getDate())}.${z(t.getMonth() + 1)}.${t.getFullYear()}`,
    t => `${z(t.getDate())}.${z(t.getMonth() + 1)}.${String(t.getFullYear()).slice(2)}`,
    t => `${z(t.getDate())}·${z(t.getMonth() + 1)}·${String(t.getFullYear()).slice(2)}`,
    t => `${t.getDate()} ${R[t.getMonth()]} ${t.getFullYear()}`,
    t => `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}`,
  ];
})();
if (typeof module == 'object') module.exports = AW_FORMATS; // in Node, for tools/new-site.mjs; a page has no module
(() => {
  if (typeof document == 'undefined') return; // in Node: only the formats above are wanted
  // every design is played by touch: a long press or a tap must not select words, flash grey, or offer to save a picture.
  // Text boxes still select, and links keep their menu so a guest can copy a registry link
  { const s = document.createElement('style');
    s.textContent = 'html{-webkit-tap-highlight-color:transparent}body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}img{-webkit-user-drag:none}input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text}a,input,textarea{-webkit-touch-callout:default}';
    (document.head || document.documentElement).prepend(s); }
  addEventListener('hashchange', () => location.reload()); // the storefront re-titles an open preview by changing only the hash
  const p = new URLSearchParams(location.hash.slice(1));
  const a = (p.get('a') || '').trim().slice(0, 40), b = (p.get('b') || '').trim().slice(0, 40), d = p.get('d') || '';
  // the wedding day and the days left until it, for designs that count down: a preview's #d, else a real site's own
  // <script src="personalize.js" data-date="2027-06-12">, else the sample's
  { const day = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T12:00')) ? new Date(s + 'T12:00') : null;
    window.AW_DATE = day(d) || day(document.currentScript?.dataset.date || '') || new Date('2027-09-18T12:00'); }
  window.AW_DAYS = () => { const n = new Date(); n.setHours(12, 0, 0, 0); return Math.round((window.AW_DATE - n) / 864e5); };
  // a guest's own link (…#g=Marta, or ?g=Marta): every design fills in their name on the reply, and may greet them
  { const g = (p.get('g') || new URLSearchParams(location.search).get('g') || '').trim().slice(0, 40);
    if (g) { window.GUEST = g; document.addEventListener('DOMContentLoaded', () => { for (const i of document.querySelectorAll('input[name=n]')) if (!i.value) { i.value = g; i.dispatchEvent(new Event('input', { bubbles: true })) } }) } }
  window.AW_TOGO = (until = 'to go') => { const n = window.AW_DAYS(); return n > 1 ? `${n.toLocaleString()} days ${until}` : n === 1 ? 'Tomorrow!' : n === 0 ? 'Today is the day' : 'Married, and happily so'; };
  // the couple's choices for a design's parts: who stands in the music box and on the cake, the key, the stamp... A design
  // lists them, the sample's first: AW_CHOICES([{id: 'couple', t: 'The couple', el: '#cpl', o: [[value, name, picture], ...], set: v => ...}])
  // (el: the part it changes, which the storefront keeps in sight).
  // A preview shows what was last chosen in the storefront's Make it yours, kept in this browser by id, so the same couple
  // carries from design to design; a couple's own site shows theirs, written in by tools/new-site.mjs (data-picks="couple=brides,key=swans")
  { const me = document.currentScript, real = !!me?.dataset.date, baked = Object.fromEntries(new URLSearchParams((me?.dataset.picks || '').replaceAll(',', '&')));
    const kept = () => { try { return JSON.parse(localStorage.getItem('aw-picks')) || {} } catch (e) { return {} } }, ok = (c, v) => c.o.some(o => o[0] === v);
    // the couple's playlist, for a design that plays music: a preview's #sp=<playlist link or id>, a couple's own site's data-picks
    // "spotify=<id>", else (in a preview only) the sample's, Spotify's own Wedding Songs
    { const id = s => (String(s || '').match(/(?:playlist[/:])?([A-Za-z0-9]{22})(?![A-Za-z0-9])/) || [])[1] || null;
      window.AW_SPOTIFY = id(p.get('sp')) || (real ? id(baked.spotify) : '37i9dQZF1DX3Z99viCDp7Q');
      // and their song, for a design that plays one (the music box, when wound): #song=<track link or id>, data-picks "song=<id>",
      // else (in a preview only) the sample's, Can't Help Falling in Love
      window.AW_SONG = id(p.get('song')) || (real ? id(baked.song) : '44AyOl4qVkzS48vBsbNXaC'); }
    // the couple's film, for a design that shows one (the flip book's welcome page): a preview's #yt=<YouTube link or id>, a couple's
    // own site's data-picks "film=<id>"; none in the sample
    { const yt = s => (String(s || '').match(/(?:v=|youtu\.be\/|embed\/|^)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/) || [])[1] || null;
      window.AW_FILM = yt(p.get('yt')) || (real ? yt(baked.film) : null); }
    // the couple's gift registry: a line in their words and up to three links, written in by tools/new-site.mjs
    // (data-registry='{"note":"…","links":[["Our wedding list","https://…"]]}'); none on a site without one, the sample's in a preview.
    // AW_GIFTS(el) fills el with them for a design to style and returns false when there is nothing to show
    { let r = null;
      if (real) { try { r = JSON.parse(me.dataset.registry || 'null'); } catch (e) {} }
      else r = { sample: true, note: "Your being there is the gift. If you'd like to give something more, here are a few ideas.", links: [['Our wedding list', '#'], ['The honeymoon fund', '#'], ['A tree for the orchard', '#']] };
      const links = (Array.isArray(r?.links) ? r.links : []).filter(l => Array.isArray(l) && String(l[0] || '').trim() && (r.sample || /^https:\/\/[^\s"'<>]+$/.test(l[1]))).slice(0, 3).map(([n, u]) => [String(n).trim().slice(0, 40), u]);
      const note = String(r?.note || '').trim().slice(0, 200);
      window.AW_REGISTRY = links.length || note ? { note, links, sample: !!r.sample } : null;
      window.AW_GIFTS = el => { const g = window.AW_REGISTRY; if (!g || !el) return false; el.replaceChildren();
        if (g.note) { const p = document.createElement('p'); p.className = 'gnote'; p.textContent = g.note; el.append(p); }
        if (g.links.length) { const ul = document.createElement('ul'); ul.className = 'glinks';
          for (const [n, u] of g.links) { const li = document.createElement('li'), a = document.createElement('a'); a.textContent = n; a.href = u;
            if (g.sample) { a.title = "On a couple's own site, this opens their registry"; a.addEventListener('click', e => e.preventDefault()); }
            else { a.target = '_blank'; a.rel = 'noopener'; }
            li.append(a); ul.append(li); }
          el.append(ul); }
        return true; }; }
    window.AW_CHOICES = list => { const k = real ? baked : kept(); for (const c of list) { c.v = ok(c, k[c.id]) ? k[c.id] : c.o[0][0]; c.set(c.v) } window.AW_CHOSEN = (window.AW_CHOSEN || []).concat(list) }; // a design may list its parts in more than one call
    window.AW_PICK = (id, v) => {
      const c = window.AW_CHOSEN?.find(c => c.id === id); if (!c || !ok(c, v)) return;
      c.v = v; c.set(v); if (real) return;
      const k = kept(); k[id] = v; try { localStorage.setItem('aw-picks', JSON.stringify(k)) } catch (e) {}
    };
    // the porcelain couples, in couples/<id>.webp: the music box and the cake both offer them
    window.AW_COUPLES = [['waltz', 'The waltz'], ['brides', 'Two brides'], ['grooms', 'Two grooms'], ['lace', 'Bride and groom with deep skin tones'],
      ['navy', 'Lace train and blue suit'], ['vintage', 'Tea-length and tweed'], ['dip', 'The dip'], ['twirl', 'The twirl'], ['kiss', 'The kiss']]; }
  if (!a && !b && !d) return;
  window.COUPLE = { a: a || 'Ana', b: b || 'Leo' };
  const map = new Map();
  if (a) { map.set('Ana', a); map.set('ANA', a.toUpperCase()); }
  if (b) { map.set('Leo', b); map.set('LEO', b.toUpperCase()); }
  const nd = /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00') : null;
  if (nd && !isNaN(nd)) {
    const od = new Date('2027-09-18T12:00'), oa = new Date('2028-09-18T12:00'), na = new Date(nd); na.setFullYear(nd.getFullYear() + 1);
    for (const f of AW_FORMATS) { map.set(f(od), f(nd)); map.set(f(oa), f(na)); }
  }
  if (!map.size) return;
  const keys = [...map.keys()].sort((x, y) => y.length - x.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(?<![\\p{L}])(${keys.join('|')})(?![\\p{L}])`, 'gu');
  const done = new WeakMap(); // node -> text we last wrote, so a swap (Ana<->Leo) never loops
  const fix = n => {
    if (done.get(n) === n.nodeValue) return;
    const v = n.nodeValue.replace(re, m => map.get(m));
    if (v !== n.nodeValue) n.nodeValue = v;
    done.set(n, n.nodeValue);
  };
  const walk = root => {
    if (root.nodeType === 3) return fix(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: t => /SCRIPT|STYLE/.test(t.parentNode?.nodeName) ? 2 : 1 });
    while (w.nextNode()) fix(w.currentNode);
  };
  const go = () => { walk(document.body); document.title = document.title.replace(re, m => map.get(m)); };
  document.addEventListener('DOMContentLoaded', () => {
    go();
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(walk); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  });
})();
