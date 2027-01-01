// Two guests, one desktop and one phone-sized: join, connect directly, chat, turn a camera on. Needs `npm run dev` running.
import assert from 'node:assert/strict'; import { mkdirSync } from 'node:fs';
import { launch, guest, seen, until } from './browser.mjs';
const browser = await launch(), errors = [];
try {
  const a = await guest(browser, 1, { errors }), b = await guest(browser, 2, { viewport: { width: 390, height: 844 }, touch: true, errors });
  assert(await until(async () => { const s = [await seen(a), await seen(b)]; return s.every(x => x.people === 1 && x.direct === 1 && x.mics === 1); }, 60000), 'the two guests connect directly with mics on');
  await a.fill('#say input', 'Hello from the couch!'); await a.press('#say input', 'Enter');
  assert(await until(() => b.evaluate(() => document.body.textContent.includes('Hello from the couch!')), 10000), 'chat arrives');
  await b.evaluate(() => document.querySelector('#cam').click());
  await a.evaluate(() => { const o = [...__bdc.people.values()][0]; __bdc.me.x = o.x + 1; __bdc.me.z = o.z - 2; });
  assert(await until(async () => (await seen(a)).cams === 1, 30000), 'the webcam shows on the other guest\'s head');
  mkdirSync('test/out', { recursive: true }); await a.screenshot({ path: 'test/out/desktop.png' }); await b.screenshot({ path: 'test/out/phone.png' });
  assert.deepEqual(errors, []); console.log('ok: joined, direct link, mic, chat, camera');
} finally { await browser.close(); }
