// Fills a room with guests (12 unless you pass a number) and waits for every pair to connect directly. Needs `npm run dev` running.
import assert from 'node:assert/strict';
import { launch, guest, seen, until } from './browser.mjs';
const N = +process.argv[2] || 12, browser = await launch(), errors = [], start = Date.now();
try {
  const pages = []; for (let i = 1; i <= N; i++) pages.push(await guest(browser, i, { room: 'test-room-2', viewport: { width: 240, height: 320 }, draw: false, errors }));
  const all = async () => (await Promise.all(pages.map(seen))).every(s => s.people === N - 1 && s.direct === N - 1);
  assert(await until(all, 120000), `all ${N} guests see and reach each other`); console.log(`ok: ${N} guests fully connected after ${Math.round((Date.now() - start) / 1000)} s`);
  await pages.pop().close(); assert(await until(async () => (await seen(pages[0])).people === N - 2, 20000), 'a guest who leaves disappears'); assert.deepEqual(errors, []); console.log('ok: leaving works');
} finally { await browser.close(); }
