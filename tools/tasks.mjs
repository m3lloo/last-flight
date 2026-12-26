// Plays every small task with a good and a bad player: node tools/tasks.mjs [kind,kind] -> shots/tasks/<kind>.png
import { chromium } from 'playwright-core';
const kinds = (process.argv[2] ?? 'wires,radio,hold,wound,lock,pulse,valve,steady,lift,shade,camera,needle,post,cut,scan,deduce').split(',');
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const jobs = kinds.flatMap((k) => [[k, false], [k, true]]);
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift()); ) { const [k, lose] = j, p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
  try { await p.goto(`http://localhost:5299/tasks-dev.html?task=${k}&kind=${k}&level=3`); await p.waitForFunction(() => window.__ready, null, { timeout: 15000 }); const run = p.evaluate((lose) => window.__run({ lose, speed: 3, until: 40 }), lose); if (!lose) { await p.waitForTimeout(3200); await p.screenshot({ path: `shots/tasks/${k}.png` }).catch(() => {}); } const r = await run; console.log(k.padEnd(8), lose ? 'bad ' : 'good', JSON.stringify(r.results), `${r.secs}s`, `${r.sounds.length} sounds`, errs.length ? errs : ''); } catch (e) { console.log(k, lose, 'FAILED', e.message.slice(0, 160), errs); } await p.close(); } }));
await b.close();
