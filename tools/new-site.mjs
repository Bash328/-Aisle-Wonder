// Turns an order into a couple's live site: copies a design to /<slug>/, writes in their names and date,
// switches on real replies and registers the site with the reply server (Cloudflare D1, via wrangler).
//   node tools/new-site.mjs <design> <slug> "<name A>" "<name B>" <YYYY-MM-DD> ["<choices>"]
//   e.g. node tools/new-site.mjs garden-of-yes maya-and-sam "Maya" "Sam" 2027-06-12
//        node tools/new-site.mjs music-box maya-and-sam "Maya" "Sam" 2027-06-12 "couple=brides, key=swans, song=44AyOl4qVkzS48vBsbNXaC"   (song: their track's id; without it the box plays its waltz)
//        node tools/new-site.mjs side-a-side-b maya-and-sam "Maya" "Sam" 2027-06-12 "spotify=37i9dQZF1DX3Z99viCDp7Q"   (their playlist's id, from its share link; its first songs name the record's tracks, read once as the site is made)
//        node tools/new-site.mjs flip-book maya-and-sam "Maya" "Sam" 2027-06-12 "film=<their YouTube video id>"   (their film, on the welcome page)
// Their gift registry, if they have one, in any design: add --registry="Our wedding list|https://…; Honeymoon fund|https://…"
// (up to three) and --gift-note="Your being there is the gift." (either alone is fine); without them the site shows no gifts.
// The choices are the ones an order lists ("Choices: ..."), made in the storefront's Make it yours.
// Then rewrite the sample story, schedule and venue it lists, push, and send the couple their two links.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const root = new URL('../', import.meta.url), at = p => new URL(p, root);
// --registry="Our wedding list|https://…; Honeymoon fund|https://…" (up to three) and --gift-note="Your being there is the gift."
const flags = Object.fromEntries(process.argv.slice(2).filter(s => s.startsWith('--')).map(s => [s.slice(2, s.indexOf('=') > 0 ? s.indexOf('=') : undefined), s.includes('=') ? s.slice(s.indexOf('=') + 1).trim() : '']));
const [design, slug, a, b, date, picks = ''] = process.argv.slice(2).filter(s => !s.startsWith('--')).map(s => s?.trim());
const stop = m => { console.error(m); process.exit(1); };
const designs = readdirSync(at('designs/')).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5));
const pictures = readdirSync(at('designs/'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);   // candles/, flowers/, train/ ...
if (!designs.includes(design)) stop(`Usage: node tools/new-site.mjs <design> <slug> "<name A>" "<name B>" <YYYY-MM-DD> ["couple=brides, key=swans"]\nDesigns: ${designs.join(', ')}`);
if (!/^[a-z0-9-]{1,60}$/.test(slug || '')) stop('The slug is the web address: lowercase letters, digits and dashes, like maya-and-sam.');
if (existsSync(at(slug)) || existsSync(at(slug + '.html'))) stop(`/${slug} is taken in this folder. Choose another slug.`);
if (!a || !b || a.length > 40 || b.length > 40) stop('Give both names, up to 40 characters each.');
const day = /^\d{4}-\d{2}-\d{2}$/.test(date || '') && new Date(date + 'T12:00');
if (!day || isNaN(day)) stop('Give the wedding date as YYYY-MM-DD.');
const reg = (flags.registry || '').split(';').map(s => s.trim()).filter(Boolean).map(s => { const i = s.lastIndexOf('|'); return [s.slice(0, i).trim(), s.slice(i + 1).trim()]; });
if (reg.length > 3) stop('Give up to three registry links.');
for (const [n, u] of reg) if (!n || n.length > 40 || !/^https:\/\/[^\s"'<>]+$/.test(u)) stop(`Each registry link is "Name|https://address", with a name of up to 40 characters: "${n}|${u}" isn't.`);
if ((flags['gift-note'] || '').length > 200) stop('Keep the gift note to 200 characters.');
const registry = reg.length || flags['gift-note'] ? JSON.stringify({ note: flags['gift-note'] || '', links: reg }) : '';
if (picks && !/^[a-z-]+=[A-Za-z0-9_-]+(\s*,\s*[a-z-]+=[A-Za-z0-9_-]+)*$/.test(picks)) stop('Give the choices as the order lists them, like "couple=brides, key=swans".');

// the sample's date in every way the designs write it, mapped to theirs; keep in step with designs/personalize.js
const M = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const Wd = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], R = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
const z = n => String(n).padStart(2, '0');
const fmts = [t => `${Wd[t.getDay()]} ${t.getDate()} ${M[t.getMonth()]} ${t.getFullYear()}`, t => `${t.getDate()} ${M[t.getMonth()]} ${t.getFullYear()}`,
  t => `${z(t.getDate())} · ${z(t.getMonth() + 1)} · ${t.getFullYear()}`, t => `${z(t.getDate())}.${z(t.getMonth() + 1)}.${t.getFullYear()}`,
  t => `${z(t.getDate())}.${z(t.getMonth() + 1)}.${String(t.getFullYear()).slice(2)}`, t => `${z(t.getDate())}·${z(t.getMonth() + 1)}·${String(t.getFullYear()).slice(2)}`,
  t => `${t.getDate()} ${R[t.getMonth()]} ${t.getFullYear()}`, t => `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}`];
const year = (t, n) => { const c = new Date(t); c.setFullYear(t.getFullYear() + n); return c; };
const map = new Map([['Ana', a], ['ANA', a.toUpperCase()], ['Leo', b], ['LEO', b.toUpperCase()]]);
for (const f of fmts) { const s = new Date('2027-09-18T12:00'); map.set(f(s), f(day)); map.set(f(year(s, 1)), f(year(day, 1))); }
const re = new RegExp(`(?<![\\p{L}\\d])(${[...map.keys()].sort((x, y) => y.length - x.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\d])`, 'gu');
// a name lands in page text or inside a script's string: escape it for whichever it is (O'Brien must not end a JS string)
const html = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const js = s => s.replace(/[\\'"`$]/g, '\\$&').replace(/</g, '\\x3c');
const swap = (s, esc) => s.replace(re, m => esc(map.get(m)));

let page = readFileSync(at(`designs/${design}.html`), 'utf8');
// text from outside (names, the gift note, song titles) goes in through () => ..., so a $' or $& in it is pasted as written, not read as a replace pattern
page = page.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/).map((part, i) => swap(part, i % 2 ? js : html)).join('');
page = page
  .replace('<script src="personalize.js"></script>', () => `<script src="../designs/personalize.js" data-date="${date}"${picks ? ` data-picks="${picks.replace(/\s/g, '')}"` : ''}${registry ? ` data-registry="${html(registry)}"` : ''}></script>`)   // personalize.js shows their choices
  .replace('<script src="rsvp.js"></script>', `<script src="../designs/rsvp.js" data-site="${slug}"></script>`)
  .replace(new RegExp(`(["'\`(])(${pictures.join('|')})/`, 'g'), '$1../designs/$2/')   // the page moves one folder down; url(...) too
  .replace(/<title>[^<]*<\/title>/, () => `<title>${html(a)} &amp; ${html(b)}</title>\n<meta name="robots" content="noindex">`)
  .replace(/<meta name="claude:search"[^>]*>\n?/, '')
  .replace('</body>', '<p style="margin:0;padding:0 16px 24px;text-align:center;font-size:12px;opacity:.75"><a href="../privacy.html" style="color:inherit">Privacy</a></p>\n</body>');
if (!page.includes(`data-site="${slug}"`) || !page.includes('data-date=')) stop(`designs/${design}.html no longer has the usual script tags; nothing was made.`);

// the record's tracks are named after the playlist's songs, in its order: read from Spotify's public player page (a browser may not)
const sp = design === 'side-a-side-b' && /(?:^|,)\s*spotify=([A-Za-z0-9]+)/.exec(picks)?.[1];
if (sp) try {
  const h = await (await fetch(`https://open.spotify.com/embed/playlist/${sp}`, { headers: { 'user-agent': 'Mozilla/5.0' } })).text();
  const list = JSON.parse(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(h)[1]).props.pageProps.state.data.entity.trackList;
  const len = ms => `${Math.floor(ms / 60000)}:${z(Math.floor(ms / 1000) % 60)}`;
  const songs = JSON.stringify({ [sp]: list.slice(0, 12).map(s => [s.title, s.subtitle, len(s.duration), s.uri.split(':').pop()]) }).replace(/</g, '\\u003c');
  page = page.replace('<script src="../designs/personalize.js"', () => `<script>window.AW_SONGS=${songs}</script>\n<script src="../designs/personalize.js"`);
  console.log(`The record's tracks are named after the playlist's first songs: ${list.slice(0, 4).map(s => s.title).join(', ')}...`);
} catch (e) { console.warn(`Could not read the songs of playlist ${sp} (${e.message}); the record shows the story's track names instead.`); }

const key = randomBytes(24).toString('base64url'); // the couple's key to their guest list
try {
  execSync(`npx --yes wrangler@4 d1 execute aisle-wonder --remote -y --command "INSERT INTO sites (slug, design, admin_token) VALUES ('${slug}', '${design}', '${key}')"`, { cwd: at('worker/'), stdio: 'pipe' });
} catch (e) { stop(`Could not register ${slug} with the reply server, so nothing was made:\n${String(e.stderr || e.message).slice(-600)}`); }
mkdirSync(at(slug));
writeFileSync(at(`${slug}/index.html`), page);

const base = existsSync(at('CNAME')) ? 'https://' + readFileSync(at('CNAME'), 'utf8').trim() : 'https://bash328.github.io/-Aisle-Wonder';
const left = ['Sintra', 'Orchard House', 'Laranjeiras', 'Lisbon', 'Rossio', 'Porto'].map(w => [w, page.split(w).length - 1]).filter(([, n]) => n);
console.log(`Made ${slug}/index.html from ${design}, for ${a} & ${b} on ${date}${picks ? ` (${picks})` : ''}, and registered it for replies.
${left.length ? `Sample text still to rewrite in it: ${left.map(([w, n]) => `${w} (${n})`).join(', ')}; also the story and schedule.\n` : ''}After you push:
  Guests' link:               ${base}/${slug}/   (a guest's own: ${base}/${slug}/#g=Name)
  Couple's guest list, private: ${base}/guests.html#site=${slug}&key=${key}`);
