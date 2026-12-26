// Starts the finished file (dist/index.html) once and looks for errors. Works without a graphics card, so GitHub can run it.   npm run build && npm run smoke
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const b = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } }), bad = [];
p.on('pageerror', (e) => bad.push(`page error: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') bad.push(`console: ${m.text().slice(0, 300)}`); }); p.on('request', (r) => { if (/^https?:/.test(r.url())) bad.push(`internet request: ${r.url()}`); });
await p.addInitScript(() => localStorage.setItem('lastflight.settings', JSON.stringify({ quality: 'low' })));
try {
  await p.goto(pathToFileURL('dist/index.html').href); await p.getByText('Before you start').waitFor({ timeout: 30000 }); await p.mouse.click(400, 240);
  // Skip the intro and wait for the menu
  const menu = p.locator('button').filter({ hasText: /New game/i }).first(), t = Date.now(); while (!(await menu.isVisible()) && Date.now() - t < 90000) { await p.keyboard.down('Space'); await p.waitForTimeout(1500); await p.keyboard.up('Space'); await p.waitForTimeout(300); }
  if (!(await menu.isVisible())) bad.push('the main menu never appeared'); const ink = await p.evaluate(() => { const c = document.querySelector('canvas'); return c ? c.width * c.height : 0; }); if (!ink) bad.push('there is no 3D picture');
} catch (e) { bad.push(e.message.slice(0, 300)); }
await b.close(); console.log(bad.length ? [...new Set(bad)].join('\n') : 'the game starts, the menu appears, no errors, no internet requests'); process.exit(bad.length ? 1 : 0);
