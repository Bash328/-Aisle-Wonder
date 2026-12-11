// Runs the Worker against a real SQLite database (node:sqlite) shaped like D1. Run: node worker/test.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import worker, { cell, shortName } from './src/index.js';

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
db.exec("INSERT INTO sites (slug, design, admin_token) VALUES ('ana-and-leo', 'garden-of-yes', 'secret-token')");
const DB = { prepare: sql => ({ bind: (...a) => { const s = db.prepare(sql);
  return { first: async () => s.get(...a) ?? null, all: async () => ({ results: s.all(...a) }), run: async () => s.run(...a) }; } }) };
const call = async (method, path, body, headers = {}) => {
  const r = await worker.fetch(new Request('https://x' + path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body) }), { DB });
  return { status: r.status, body: r.headers.get('Content-Type').includes('json') ? await r.json() : await r.text() };
};

let r = await call('POST', '/api/ana-and-leo/rsvps', { name: '  Marta ', attending: true, note: 'no nuts', extra: { kind: 'poppy' } });
assert.equal(r.status, 201); const { id, key } = r.body;
r = await call('GET', '/api/ana-and-leo/rsvps');
assert.deepEqual(r.body, [{ id, name: 'Marta', attending: true, extra: { kind: 'poppy' } }], 'public list hides notes');

assert.equal((await call('POST', '/api/ana-and-leo/rsvps', { name: '', attending: true })).status, 400);
assert.equal((await call('POST', '/api/ana-and-leo/rsvps', { name: 'X', attending: 'yes' })).status, 400);
assert.equal((await call('POST', '/api/nobody/rsvps', { name: 'X', attending: true })).status, 404);

assert.equal((await call('PUT', `/api/ana-and-leo/rsvps/${id}`, { name: 'Hacker', attending: false, key: 'wrong' })).status, 403);
assert.equal((await call('PUT', `/api/ana-and-leo/rsvps/${id}`, { name: 'Marta', attending: false, key })).status, 200);
assert.deepEqual((await call('GET', '/api/ana-and-leo/rsvps')).body, [], 'declines are not public');
await call('POST', '/api/ana-and-leo/rsvps', { name: 'Tom  Baker', attending: true });
assert.deepEqual((await call('GET', '/api/ana-and-leo/rsvps')).body.map(r => r.name), ['Tom B.'], 'public sees first name and initial');
assert.equal(shortName('Ana María López'), 'Ana L.');
assert.equal(shortName('Train <b>bold</b>'), 'Train b.');
assert.equal(shortName('Zed --'), 'Zed');
assert.equal(shortName('Ana Ölund'), 'Ana Ö.');

assert.equal((await call('GET', '/api/ana-and-leo/export')).status, 401);
await call('POST', '/api/ana-and-leo/rsvps', { name: '=HYPERLINK("x")', attending: true, note: 'say "hi"' });
r = await call('GET', '/api/ana-and-leo/export', null, { Authorization: 'Bearer secret-token' });
assert.equal(r.status, 200);
assert.match(r.body, /"Marta","No","no nuts"/);
assert.match(r.body, /"'=HYPERLINK\(""x""\)","Yes","say ""hi"""/, 'formula defused, quotes escaped');
assert.equal(cell('-1'), `"'-1"`);
await call('POST', '/api/ana-and-leo/rsvps', { name: 'marta', attending: true });
r = await call('GET', '/api/ana-and-leo/export', null, { Authorization: 'Bearer secret-token' });
assert.equal((r.body.match(/Same name replied 2 times/g) || []).length, 2, 'both Marta rows flagged');
assert.match(r.body.split('\r\n')[1], /^"'=HYPERLINK/, 'sorted by name');
assert.deepEqual(await call('POST', '/api/ana-and-leo/rsvps', { name: 'Big', attending: true, pad: 'x'.repeat(5000) }), { status: 413, body: { error: 'Reply is too large' } });
r = await worker.fetch(new Request('https://x/api/ana-and-leo/rsvps', { method: 'POST', body: '{bad' }), { DB });
assert.equal(r.status, 400);

// storefront order requests: stored, validated, never readable over the API
r = await call('POST', '/api/orders', { design: 'The Red Thread', tier: 'Signature', a: ' Maya ', b: 'Sam', d: '2027-06-12', email: 'maya@example.com', m: 'Hi' });
assert.equal(r.status, 201);
assert.deepEqual({ ...db.prepare('SELECT design, tier, name_a, wedding_date, email FROM orders').get() }, { design: 'The Red Thread', tier: 'Signature', name_a: 'Maya', wedding_date: '2027-06-12', email: 'maya@example.com' });
assert.equal((await call('POST', '/api/orders', { design: 'X', tier: 'Signature', email: 'not-an-email' })).status, 400);
assert.equal((await call('POST', '/api/orders', { design: 'X', tier: 'Gold', email: 'a@b.co' })).status, 400);
assert.equal((await call('POST', '/api/orders', { design: 'X', tier: 'Bespoke', email: 'a@b.co', d: '12/06/2027' })).status, 400);
assert.equal((await call('POST', '/api/orders', { design: 'X', tier: 'Bespoke', email: 'a@b.co', m: 'x'.repeat(1201) })).status, 400);
assert.equal((await call('POST', '/api/orders', { design: 'X', tier: 'Bespoke', email: 'a@b.co', m: 'Choices: ' + 'envelope=blue-velvet, '.repeat(12) + '\n\n' + 'x'.repeat(640) })).status, 201, 'a full message with every choice fits');
assert.equal((await call('GET', '/api/orders')).status, 405, 'orders are never listed');
assert.equal((await call('POST', '/api/orders', { design: 'X', tier: 'Bespoke', email: 'a@b.co' })).status, 201, 'names, date and message are optional');
console.log('worker ok');
