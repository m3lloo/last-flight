// Opens pages in headless Edge (real GPU), optionally drives them, and saves screenshots.
//   node tools/shoot.mjs "<url or path>" out.png ["<url2>" out2.png ...] [options]
// Several url/out pairs share one browser, two at a time, which is much faster than separate runs.
// Options: --wait=1500 --size=1280x720 --do="<js run in the page>" (repeatable, in order) --after=500 (ms between --do steps) --frames=N --every=ms
// Prints page errors and the value of the last --do. At most 3 browsers run at once on this PC, others wait their turn.
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const a = process.argv.slice(2), pos = a.filter((x) => !x.startsWith('--')), flag = (n, d) => { const f = a.find((x) => x.startsWith(`--${n}=`)); return f ? f.slice(n.length + 3) : d; };
const jobs = []; for (let i = 0; i < pos.length; i += 2) jobs.push({ url: pos[i].startsWith('http') ? pos[i] : `http://localhost:5299/${pos[i].replace(/^\//, '')}`, out: pos[i + 1] ?? `shot${i}.png` });
const [w, h] = flag('size', '1280x720').split('x').map(Number);
const lockRoot = join(dirname(fileURLToPath(import.meta.url)), '..', 'shots', '.slots'); mkdirSync(lockRoot, { recursive: true });
let slot = null; const free = () => { if (slot) rmSync(slot, { recursive: true, force: true }); slot = null; };
for (const t0 = Date.now(); !slot; ) { for (let i = 0; i < 3 && !slot; i++) { const d = join(lockRoot, String(i)); try { mkdirSync(d); slot = d; } catch { try { if (Date.now() - statSync(d).mtimeMs > 150000) rmSync(d, { recursive: true, force: true }); } catch { /* released meanwhile */ } } } if (!slot) { if (Date.now() - t0 > 100000) { console.log('no free browser slot, try again'); process.exit(2); } await new Promise((r) => setTimeout(r, 300)); } }
process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
async function one({ url, out }) {
  const p = await b.newPage({ viewport: { width: w, height: h } }), errs = [];
  p.on('pageerror', (e) => errs.push('PAGE ERROR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(`${m.type()} ${m.text()}`); });
  try {
    await p.goto(url, { waitUntil: 'load', timeout: 45000 });
    await p.waitForFunction(() => window.__ready !== false, null, { timeout: 30000 }).catch(() => errs.push('page never became ready'));
    await p.waitForTimeout(Number(flag('wait', '1200')));
    let val; for (const s of a.filter((x) => x.startsWith('--do=')).map((x) => x.slice(5))) { val = await p.evaluate(s); await p.waitForTimeout(Number(flag('after', '500'))); }
    const n = Number(flag('frames', '1')); for (let i = 0; i < n; i++) { await p.screenshot({ path: n > 1 ? out.replace(/(\.\w+)$/, `_${i}$1`) : out }); if (i < n - 1) await p.waitForTimeout(Number(flag('every', '200'))); }
    if (val !== undefined) console.log(typeof val === 'string' ? val : JSON.stringify(val));
  } catch (e) { errs.push(String(e)); }
  for (const e of [...new Set(errs)].slice(0, 15)) console.log(e);
  console.log('saved', out); await p.close();
}
try { const q = [...jobs]; await Promise.all([0, 1].map(async () => { while (q.length) await one(q.shift()); })); } finally { await b.close(); free(); }
