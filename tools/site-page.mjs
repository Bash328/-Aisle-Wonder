// A couple's page made from a design: their names and date written in, real replies switched on, and their choices and
// gift registry handed to personalize.js. It reads the design and writes nothing: tools/new-site.mjs saves it and registers
// the site; tools/site-page.test.mjs checks it.
import { readFileSync, readdirSync } from 'node:fs';
import AW_FORMATS from '../designs/personalize.js';   // every way the designs write a date, shared with the previews

const at = p => new URL(`../${p}`, import.meta.url);
const pictures = readdirSync(at('designs/'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);   // candles/, flowers/, train/ ...
// a name lands in page text or inside a script's string: escape it for whichever it is (O'Brien must not end a JS string)
export const html = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const js = s => s.replace(/[\\'"`$]/g, '\\$&').replace(/</g, '\\x3c');

// design: a file in designs/ without .html; date: YYYY-MM-DD; picks: "couple=brides, key=swans"; registry: its JSON, or ''
export function build({ design, slug, a, b, date, picks = '', registry = '' }) {
  const day = new Date(date + 'T12:00'), year = (t, n) => { const c = new Date(t); c.setFullYear(t.getFullYear() + n); return c; };
  const map = new Map([['Ana', a], ['ANA', a.toUpperCase()], ['Leo', b], ['LEO', b.toUpperCase()]]);
  for (const f of AW_FORMATS) { const s = new Date('2027-09-18T12:00'); map.set(f(s), f(day)); map.set(f(year(s, 1)), f(year(day, 1))); }
  const re = new RegExp(`(?<![\\p{L}\\d])(${[...map.keys()].sort((x, y) => y.length - x.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\d])`, 'gu');
  const swap = (s, esc) => s.replace(re, m => esc(map.get(m)));

  let page = readFileSync(at(`designs/${design}.html`), 'utf8');
  // text from outside (names, the gift note) goes in through () => ..., so a $' or $& in it is pasted as written, not read as a replace pattern
  page = page.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/).map((part, i) => swap(part, i % 2 ? js : html)).join('');
  page = page
    .replace('<script src="personalize.js"></script>', () => `<script src="../designs/personalize.js" data-date="${date}"${picks ? ` data-picks="${picks.replace(/\s/g, '')}"` : ''}${registry ? ` data-registry="${html(registry)}"` : ''}></script>`)   // personalize.js shows their choices
    .replace('<script src="rsvp.js"></script>', `<script src="../designs/rsvp.js" data-site="${slug}"></script>`)
    .replace(new RegExp(`(["'\`(])(${pictures.join('|')})/`, 'g'), '$1../designs/$2/')   // the page moves one folder down; url(...) too
    .replace(/<title>[^<]*<\/title>/, () => `<title>${html(a)} &amp; ${html(b)}</title>\n<meta name="robots" content="noindex">`)
    .replace(/<meta name="claude:search"[^>]*>\n?/, '')
    .replace('</body>', '<p style="margin:0;padding:0 16px 24px;text-align:center;font-size:12px;opacity:.75"><a href="../privacy.html" style="color:inherit">Privacy</a></p>\n</body>');
  if (!page.includes(`data-site="${slug}"`) || !page.includes('data-date=')) throw new Error(`designs/${design}.html no longer has the usual script tags; nothing was made.`);
  return page;
}
