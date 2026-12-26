// A real person's first minutes on the finished file (dist/index.html, opened without a server): intro, menu, character, story, pause, save, reload, continue.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
mkdirSync('shots/user', { recursive: true });
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await ctx.newPage(), errs = [], net = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text().slice(0, 200)); }); p.on('request', (r) => { if (/^https?:/.test(r.url())) net.push(r.url()); });
const url = pathToFileURL('dist/index.html').href; let n = 0; const text = () => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 330)), shot = async (s) => { await p.screenshot({ path: `shots/user/${n++}_${s}.png` }); console.log(`${s}: ${await text()}`); };
const click = async (re) => { const e = p.locator('button').filter({ hasText: re }).first(); await e.waitFor({ timeout: 8000 }); await e.click(); }, skip = async () => { await p.keyboard.down('Space'); await p.waitForTimeout(1000); await p.keyboard.up('Space'); };
try {
  await p.goto(url); await p.waitForTimeout(1500); await p.mouse.click(1000, 600); await p.waitForTimeout(2500); await skip(); await p.waitForTimeout(2500); await shot('menu');
  await click(/New game/i); await p.waitForTimeout(1200); await shot('create'); for (let i = 0; i < 5; i++) { const e = p.locator('button').filter({ hasText: /Next|Continue|Board|Start|Begin/i }).last(); if (!(await e.count())) break; await e.click().catch(() => {}); await p.waitForTimeout(700); } await p.waitForTimeout(3500); await shot('begin');
  for (let i = 0; i < 14; i++) { const c = await p.locator('.opt').count(); if (c) await p.keyboard.press('1'); else if (await p.locator('.film.on').count()) await skip(); else await p.keyboard.press('Enter'); await p.waitForTimeout(500); } await shot('story');
  await p.keyboard.press('Escape'); await p.waitForTimeout(700); await shot('pause'); await click(/Settings/i); await p.waitForTimeout(600); await shot('settings'); await click(/^\s*Low/i).catch((e) => console.log('no Low button', e.message.slice(0, 80))); await p.waitForTimeout(2500); console.log('stored', await p.evaluate(() => Object.keys(localStorage).map((k) => k + ':' + localStorage.getItem(k).length).join(' ') + ' quality ' + JSON.parse(localStorage.getItem('lastflight.settings') ?? '{}').quality));
  await p.reload(); await p.waitForTimeout(1500); await p.mouse.click(1000, 600); await p.waitForTimeout(2000); await skip(); await p.waitForTimeout(2500); await shot('menu_again'); await click(/Continue/i); await p.waitForTimeout(3500); await shot('continued');
} catch (e) { console.log('STOPPED', e.message.slice(0, 300)); await shot('stopped'); }
console.log('errors', [...new Set(errs)], 'internet requests', net.length); await b.close();
