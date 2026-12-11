// node tools/site-page.test.mjs: every design made into a couple's page with awkward names, a gift note full of
// replace patterns and a leap-day wedding; nothing is registered or written
import { readdirSync } from 'node:fs';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';
import AW_FORMATS from '../designs/personalize.js';
import { build } from './site-page.mjs';

const a = "O'Brien <b>", b = "Ke$'ha & Jo", gift = { note: "Cash in $'s is fine, \"truly\" & <gladly>", links: [["Jo$&'s list", 'https://x.co/l?a=1&b=2']] };
const unhtml = s => s.replace(/&#(\d+);|&amp;/g, (m, n) => n ? String.fromCharCode(n) : '&');
const sample = new Date('2027-09-18T12:00'), later = new Date('2028-09-18T12:00');
for (const design of readdirSync(new URL('../designs/', import.meta.url)).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5))) {
  const page = build({ design, slug: 'o-and-k', a, b, date: '2028-02-29', picks: 'couple=brides, key=swans', registry: JSON.stringify(gift) });
  assert.equal(unhtml(/<title>([^<]*)<\/title>/.exec(page)[1]), `${a} & ${b}`, design);
  assert.deepEqual(JSON.parse(unhtml(/data-registry="([^"]*)"/.exec(page)[1])), gift, `${design}: the gift note and links read as given`);
  assert.match(page, /<script src="\.\.\/designs\/personalize\.js" data-date="2028-02-29" data-picks="couple=brides,key=swans"/, design);
  assert.match(page, /<script src="\.\.\/designs\/rsvp\.js" data-site="o-and-k"><\/script>/, design);
  for (const f of AW_FORMATS) for (const t of [sample, later]) assert.ok(!page.includes(f(t)) || f(t) === '2027-09-18', `${design}: the sample's ${f(t)} is left in`);
  for (const [, attrs, code] of page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))   // a name inside a script must not end its string
    if (!/type="(module|application\/(ld\+)?json)"/.test(attrs)) assert.doesNotThrow(() => new Script(code), `${design}: a script no longer parses`);
}
console.log('site page ok');
