// Can the danger runs be won? Walks each one many times with a simulated player, faster than real time.
//   node tools/runs.mjs [c3_run|c4_sneak|c6_sneak|c8_run ...]
import { chromium } from 'playwright-core';
const RUNS = {
  c3_run_dark: ['calder', 'sunrun', 2, 'concourse_start', 'trapped_spot'], c3_run: ['calder', 'sunrun', 4, 'concourse_start', 'trapped_spot'],
  c4_sneak_door: ['iron_warehouse', 'sneak', 2, 'entry', 'fuel_coupling'], c4_sneak: ['iron_warehouse', 'sneak', 3, 'entry', 'fuel_coupling'],
  c6_sneak: ['ridge_tunnel', 'sneak', 2, 'hatch', 'cell_door'],
  c8_run_easy: ['meridian_ext', 'sunrun', 2, 'doors', 'side_hatch', 60], c8_run: ['meridian_ext', 'sunrun', 4, 'doors', 'side_hatch', 50],
};
const want = process.argv.slice(2).filter((x) => RUNS[x]), names = want.length ? want : Object.keys(RUNS);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  await Promise.all([0, 1].map(async (w) => {
    const p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
    await p.addInitScript(() => localStorage.setItem('lastflight.settings', JSON.stringify({ quality: 'low' })));
    await p.goto('http://localhost:5299/?bot=1', { waitUntil: 'load' }); await p.waitForFunction(() => !!window.__lf); await p.waitForTimeout(800);
    for (const n of names.filter((_, i) => i % 2 === w)) console.log(n.padEnd(14), await p.evaluate(async ([set, kind, level, from, to, seconds]) => {
      const st = window.__lf.stage; await window.__lf.game.begin().catch(() => {}); const { CATALOG_MOODS } = {}; void CATALOG_MOODS;
      const cat = await import('/src/story/catalog.ts'), moods = Object.values(cat).map((o) => o?.[set]).find((o) => o?.moods)?.moods, mood = Array.isArray(moods) ? moods[0] : Object.keys(moods ?? { night: 1 })[0];
      st.token++; st.clearActors(); await st.load(set, mood); st.paused = true;
      const t = { kind, id: 'x', title: '', brief: '', level, from, to, ...(seconds ? { seconds } : {}) }, one = (style, seed) => {
        let res = null, rnd = seed * 9301 + 7; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
        st.startRun(t, { relaxed: false }, { hud() {}, done(r) { res = r; } }); const r = st.run, dt = 1 / 30; st.keys.clear(); if (kind === 'sneak' && style !== 'rush') { st.keys.add('KeyC'); st.eyeH = 1.02; } else st.eyeH = 1.62;
        const sp = style === 'rush' ? 3.6 : kind === 'sneak' ? 1.35 : 3.4, route = st.nav.path(st.you, r.goal); let len = 0, a = st.you; for (const q of route) { len += a.distanceTo(q); a = q; }
        let i = 0, hold = style === 'rush' ? 0 : rand() * 3, trail = [], maxD = 0;
        const on = (z, at) => { const q0 = ((at + z.x0 * 0.37 + z.z0 * 0.21) / z.period) % 1, q = q0 < 0 ? q0 + 1 : q0; return q >= z.on[0] && q < z.on[1]; };
        const danger = (x, z, at) => r.zones.some((k) => x > k.z.x0 && x < k.z.x1 && z > k.z.z0 && z < k.z.z1 && on(k.z, at));
        for (let k = 0; k < 30 * 200 && !res; k++) {
          const g = route[Math.min(i, route.length - 1)]; let dx = g.x - st.you.x, dz = g.z - st.you.z, d = Math.hypot(dx, dz), go = 1; if (d < 0.12 && i < route.length - 1) { i++; continue; }
          if (style !== 'rush' && kind === 'sunrun') { const inNow = r.zones.some((k) => st.you.x > k.z.x0 && st.you.x < k.z.x1 && st.you.z > k.z.z0 && st.you.z < k.z.z1); if (!inNow) { let x = st.you.x, z = st.you.z, j = i, bad = false, was = false; for (let s = 0; s < 3; s += 0.05) { const q = route[Math.min(j, route.length - 1)], ex = q.x - x, ez = q.z - z, e = Math.hypot(ex, ez); if (e < 0.18) { j++; if (j >= route.length) break; continue; } x += (ex / e) * sp * 0.05; z += (ez / e) * sp * 0.05; const inz = r.zones.some((k) => x > k.z.x0 && x < k.z.x1 && z > k.z.z0 && z < k.z.z1); if (inz) was = true; if (was && !inz) break; if (danger(x, z, r.time + s + 0.05)) { bad = true; break; } } if (bad) go = 0; } }
          if (style !== 'rush' && kind === 'sneak') { let near = 0; for (const u of r.guards) { const px = st.you.x - u.pos.x, pz = st.you.z - u.pos.z, pd = Math.hypot(px, pz), off = Math.abs(((Math.atan2(px, pz) - u.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (pd < 6.5 && off < 0.95) near = 1; } if (r.danger > 4 || near) go = trail.length ? -1 : 0; }
          if (hold > 0) { hold -= dt; go = 0; }
          if (go < 0) { const q = trail.pop(); st.you.x = q[0]; st.you.z = q[1]; i = Math.min(i, q[2]); st.vel.set(sp, 0, 0); } else if (go > 0) { trail.push([st.you.x, st.you.z, i]); const m = Math.min(d, sp * dt); st.vel.set((dx / d) * sp, 0, (dz / d) * sp); st.nav.move(st.you, (dx / d) * m, (dz / d) * m); } else st.vel.set(0, 0, 0);
          st.updateRun(dt); maxD = Math.max(maxD, r.exposure, r.danger);
        }
        if (!res) st.endRun(false); return { win: !!res?.win, time: +r.time.toFixed(0), max: Math.round(maxD), dmg: res?.damage, len: +len.toFixed(0), at: [+st.you.x.toFixed(1), +st.you.z.toFixed(1)] };
      };
      const N = kind === 'sneak' ? 14 : 20, c = Array.from({ length: N }, (_, k) => one('careful', k + 1)), rush = one('rush', 1), wins = c.filter((x) => x.win); st.paused = false;
      return JSON.stringify({ careful: `${wins.length}/${N}`, avgTime: Math.round(wins.reduce((q, x) => q + x.time, 0) / (wins.length || 1)), path: c[0].len, firstLoss: c.find((x) => !x.win), rush });
    }, RUNS[n]));
  }));
} finally { await b.close(); }
