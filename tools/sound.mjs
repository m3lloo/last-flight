// Loudness of music, ambience and effects: node tools/sound.mjs "m=all&s=14" "a=all&s=10" "x=all"
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', headless: true });
await Promise.all(process.argv.slice(2).map(async (q) => { const p = await b.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('ERROR', m.text().slice(0, 200)); }); await p.goto(`http://localhost:5299/audio-dev.html?nodraw&${q}`); await p.waitForFunction(() => window.__ready, null, { timeout: 105000 }); console.log(await p.evaluate(() => window.__out)); }));
await b.close();
