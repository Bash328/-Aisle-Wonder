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
import { build } from './site-page.mjs';   // the page itself; this file checks the order, registers the site and saves it

const root = new URL('../', import.meta.url), at = p => new URL(p, root);
// --registry="Our wedding list|https://…; Honeymoon fund|https://…" (up to three) and --gift-note="Your being there is the gift."
const flags = Object.fromEntries(process.argv.slice(2).filter(s => s.startsWith('--')).map(s => [s.slice(2, s.indexOf('=') > 0 ? s.indexOf('=') : undefined), s.includes('=') ? s.slice(s.indexOf('=') + 1).trim() : '']));
const [design, slug, a, b, date, picks = ''] = process.argv.slice(2).filter(s => !s.startsWith('--')).map(s => s?.trim());
const stop = m => { console.error(m); process.exit(1); };
const designs = readdirSync(at('designs/')).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5));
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

let page;
try { page = build({ design, slug, a, b, date, picks, registry }); } catch (e) { stop(e.message); }

// the record's tracks are named after the playlist's songs, in its order: read from Spotify's public player page (a browser may not)
const sp = design === 'side-a-side-b' && /(?:^|,)\s*spotify=([A-Za-z0-9]+)/.exec(picks)?.[1];
if (sp) try {
  const h = await (await fetch(`https://open.spotify.com/embed/playlist/${sp}`, { headers: { 'user-agent': 'Mozilla/5.0' } })).text();
  const list = JSON.parse(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(h)[1]).props.pageProps.state.data.entity.trackList;
  const len = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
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
