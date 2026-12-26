// Finds blinking: watches every shown frame of the first scenes for sudden dark/bright jumps that go back at once.
// node tools/flicker.mjs <quality> <seconds> [force]   force = change the sharpness every half second, the worst case
import { chromium } from 'playwright-core';
const [q = 'low', secs = '40', force] = process.argv.slice(2), b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await p.addInitScript((q) => localStorage.setItem('lastflight.settings', JSON.stringify({ quality: q, textSpeed: 'instant' })), q); await p.goto('http://localhost:5299/?bot=1'); await p.waitForFunction(() => !!window.__lf); await p.evaluate(() => window.__lf.game.begin().catch(() => {}));
const r = await p.evaluate(async ({ secs, force }) => {
  const L = window.__lf, S = L.stage; L.game.newGame({ name: 'Alex', pronouns: 'they', look: 0, background: 'nurse', traveling: 'alone', regret: 'goodbye', value: 'truth' });
  const c = document.createElement('canvas'); c.width = 32; c.height = 18; const x = c.getContext('2d', { willReadFrequently: true }), log = [], t0 = performance.now(); let sizes = 0, lastW = 0, lastForce = 0, lastNext = 0;
  return await new Promise((ok) => { const f = () => { const t = performance.now() - t0, src = document.querySelector('canvas'); // runs after the game's own frame
      if (force && t - lastForce > 500) { lastForce = t; S.scale = S.scale > 0.8 ? 0.7 : 1; if (S.askSize) S.askSize(); else S.resize(); }
      if (src) { if (src.width !== lastW) { sizes++; lastW = src.width; } x.clearRect(0, 0, 32, 18); x.drawImage(src, 0, 0, 32, 18); const d = x.getImageData(0, 0, 32, 18).data; const g = []; for (let i = 0; i < d.length; i += 4) g.push(d[i] + d[i + 1] + d[i + 2]); log.push({ t: Math.round(t), g, v: L.getUI().view?.k, w: src.width }); }
      if (t - lastNext > 1800) { lastNext = t; const u = L.getUI(), v = u.view; if (!u.busy && v) { if (v.k === 'choice') L.game.choose(v.options[0].id); else if (!['cut', 'wait', 'explore', 'task'].includes(v.k)) L.game.next(); } }
      if (t < secs * 1000) requestAnimationFrame(f); else { const df = (a, b) => a.g.reduce((n, y, i) => n + Math.abs(y - b.g[i]), 0) / a.g.length / 7.65, bad = []; for (let i = 1; i < log.length - 1; i++) { const a = df(log[i], log[i - 1]), z = df(log[i], log[i + 1]), k = df(log[i - 1], log[i + 1]); if (a > 1.2 && z > 1.2 && k < a * 0.45) bad.push({ t: log[i].t, jump: +a.toFixed(1), view: log[i].v, w: log[i].w, black: log[i].g.every((y) => y === 0) }); } ok({ frames: log.length, sizes, bad: bad.length, list: bad.slice(0, 12) }); } }; requestAnimationFrame(f); });
}, { secs: +secs, force: !!force });
console.log(q, force ?? '', JSON.stringify(r)); await b.close(); process.exit(r.bad ? 1 : 0);
