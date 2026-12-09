// Swaps the sample couple (Ana & Leo, 18 September 2027) for the names/date in the page hash: #a=..&b=..&d=YYYY-MM-DD
(() => {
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
  if (!a && !b && !d) return;
  window.COUPLE = { a: a || 'Ana', b: b || 'Leo' };
  const map = new Map();
  if (a) { map.set('Ana', a); map.set('ANA', a.toUpperCase()); }
  if (b) { map.set('Leo', b); map.set('LEO', b.toUpperCase()); }
  const nd = /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00') : null;
  if (nd && !isNaN(nd)) {
    const M = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const W = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const R = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
    const z = n => String(n).padStart(2, '0');
    const fmts = [
      t => `${W[t.getDay()]} ${t.getDate()} ${M[t.getMonth()]} ${t.getFullYear()}`,
      t => `${t.getDate()} ${M[t.getMonth()]} ${t.getFullYear()}`,
      t => `${z(t.getDate())} · ${z(t.getMonth() + 1)} · ${t.getFullYear()}`,
      t => `${z(t.getDate())}.${z(t.getMonth() + 1)}.${t.getFullYear()}`,
      t => `${z(t.getDate())}.${z(t.getMonth() + 1)}.${String(t.getFullYear()).slice(2)}`,
      t => `${z(t.getDate())}·${z(t.getMonth() + 1)}·${String(t.getFullYear()).slice(2)}`,
      t => `${t.getDate()} ${R[t.getMonth()]} ${t.getFullYear()}`,
    ];
    const od = new Date('2027-09-18T12:00'), oa = new Date('2028-09-18T12:00'), na = new Date(nd); na.setFullYear(nd.getFullYear() + 1);
    for (const f of fmts) { map.set(f(od), f(nd)); map.set(f(oa), f(na)); }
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
