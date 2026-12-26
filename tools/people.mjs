// Cost of one person at each quality level: node tools/people.mjs
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try { const p = await b.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); await p.goto('http://localhost:5299/?bot=1'); await p.waitForFunction(() => !!window.__lf);
  console.log(await p.evaluate(async () => { const { createHuman } = await import('/src/three/human.ts'), o = []; for (const q of ['low', 'medium', 'high']) for (const id of ['daniel', 'maya', 'noah', 'elena', 'walter', 'sofia']) { const t = performance.now(), h = createHuman(id, q), ms = performance.now() - t, l = []; h.root.traverse((x) => { if (x.isMesh) l.push(`${x.name || x.material.type}${x.castShadow ? '*' : ''}:${Math.round(Math.min(x.geometry.drawRange.count, x.geometry.index?.count ?? x.geometry.attributes.position.count) / 3)}`); }); o.push(`${q} ${id} ${ms.toFixed(0)}ms ${l.join(' ')}`); h.dispose(); } return o.join('\n'); }));
} finally { await b.close(); }
