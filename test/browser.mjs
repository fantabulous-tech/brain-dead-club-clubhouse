// Headless Chromium with WebGL in software and a fake camera and microphone. Set CHROME_PATH to use your own browser.
import { chromium } from 'playwright';
export const BASE = process.env.BASE_URL || 'http://localhost:8787';
export const launch = () => chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true, args: [
  '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
// Opens the clubhouse and walks in. `draw: false` skips drawing, so many guests fit on one machine.
export async function guest(browser, i, { room = 'test-room-1', viewport = { width: 1000, height: 640 }, touch = false, draw = true, errors = [] } = {}) {
  const context = await browser.newContext({ permissions: ['microphone', 'camera'], viewport, hasTouch: touch }), page = await context.newPage();
  page.on('pageerror', e => errors.push(`guest ${i}: ${e.message}`));
  // draw: false turns drawing off before the page starts and slows the frame clock, so the test measures connections and not a software renderer
  if (!draw) await page.addInitScript(() => { for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'generateMipmap', 'clear']) WebGL2RenderingContext.prototype[k] = () => {}; window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 66); });
  await page.goto(`${BASE}/c/${room}`, { timeout: 90000 }); await page.waitForSelector('#gate input', { timeout: 90000 });
  if (!draw) await page.evaluate(() => { __bdc.renderer.render = () => {}; });
  await page.fill('#gate input', 'Guest ' + i); await page.evaluate(() => [...document.querySelectorAll('#gate button')].find(b => /talk/.test(b.textContent)).click());
  return page;
}
// What one guest sees of the others: how many, how many over a direct link, how many with a mic on, how many on camera.
export const seen = (page) => page.evaluate(() => { const a = [...__bdc.people.values()]; return { people: a.length, direct: a.filter(o => o.peer.direct).length, mics: a.filter(o => o.peer.st.mic).length, cams: a.filter(o => o.video && o.video.videoWidth > 0).length }; });
export async function until(check, ms) { const end = Date.now() + ms; for (;;) { if (await check()) return true; if (Date.now() > end) return false; await new Promise(r => setTimeout(r, 700)); } }
