// Searches every path and every wait in the sneaking runs: is there a way through that nobody sees?
//   node tools/sneak-plan.mjs [id ...]
import { chromium } from 'playwright-core';
const RUNS = { c4_easy: ['iron_warehouse', 2, 'entry', 'fuel_coupling'], c4: ['iron_warehouse', 3, 'entry', 'fuel_coupling'], c6: ['ridge_tunnel', 2, 'hatch', 'cell_door'] };
const want = process.argv.slice(2).filter((x) => RUNS[x]), names = want.length ? want : Object.keys(RUNS);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await p.addInitScript(() => localStorage.setItem('lastflight.settings', JSON.stringify({ quality: 'low' })));
  await p.goto('http://localhost:5299/?bot=1', { waitUntil: 'load' }); await p.waitForFunction(() => !!window.__lf); await p.waitForTimeout(800);
  for (const n of names) console.log(n.padEnd(8), await p.evaluate(async ([set, level, from, to]) => {
    const st = window.__lf.stage; await window.__lf.game.begin().catch(() => {}); const { blocked } = await import('/src/three/kit.ts');
    st.token++; st.clearActors(); await st.load(set, 'night'); st.paused = true;
    st.startRun({ kind: 'sneak', id: 'x', title: '', brief: '', level, from, to, seconds: 999 }, { relaxed: false }, { hud() {}, done() {} });
    const r = st.run, nav = st.nav, start = st.you.clone(), goal = r.goal.clone(), DT = 0.3, T = 400, G = [];
    st.you.set(500, 0, 500); for (let k = 0; k < T; k++) { G.push(r.guards.map((g) => [g.pos.x, g.pos.z, g.yaw])); for (let s = 0; s < 9; s++) st.updateRun(DT / 9); } st.endRun(false); st.paused = false;
    const W = nav.w, C = 0.35, occ = st.set.b.occluders, cell = (x, z) => Math.round((z - nav.z0) / C) * W + Math.round((x - nav.x0) / C), s0 = nav.near(start.x, start.z), g0 = nav.near(goal.x, goal.z), seenAt = (n, k, crouch) => { const x = nav.x0 + (n % W) * C, z = nav.z0 + Math.floor(n / W) * C, eye = (crouch ? 1.02 : 1.62) - 0.1, D = (5.2 + level * 0.75) * (crouch ? 0.68 : 1); for (const [gx, gz, y] of G[k]) { const px = x - gx, pz = z - gz, pd = Math.hypot(px, pz); if (pd > D) continue; const o = Math.abs(((Math.atan2(px, pz) - y + Math.PI * 5) % (Math.PI * 2)) - Math.PI); if ((o < 0.6 || pd < 0.9) && !blocked(occ, gx, 1.5, gz, px, eye - 1.5, pz)) return true; } return false; };
    const solve = (crouch) => { // one cell per step crouched (1.17 m/s), up to two when walking (2.05 m/s is a little less than two)
      let front = new Set([s0]), tot = 0; for (let k = 1; k < T; k++) { const nx = new Set(), bad = new Map(), ok = (n) => { let v = bad.get(n); if (v === undefined) { v = !seenAt(n, k, crouch); bad.set(n, v); } return v; }; for (const n of front) { let ring = [n]; const reach = new Set([n]); for (let q = 0; q < (crouch || k % 4 === 0 ? 1 : 2); q++) { const nr = []; for (const m of ring) for (const d of [1, -1, W, -W]) { const e = m + d; if (nav.free[e] && !reach.has(e)) { reach.add(e); nr.push(e); } } ring = nr; } for (const e of reach) if (!nx.has(e) && ok(e)) nx.add(e); } front = nx; tot += nx.size; if (!front.size) return `dead after ${(k * DT).toFixed(1)}s`; if (front.has(g0)) return `possible in ${(k * DT).toFixed(1)}s`; } return `not reached in ${T * DT}s, ${front.size} cells reachable`; };
    // A player who sees the torches and guesses the next few seconds, starting at different moments.
    const dist = new Map([[g0, 0]]); let ring = [g0]; while (ring.length) { const nr = []; for (const m of ring) for (const d of [1, -1, W, -W]) if (nav.free[m + d] && !dist.has(m + d)) { dist.set(m + d, dist.get(m) + 1); nr.push(m + d); } ring = nr; }
    const human = (H, limit) => { const lost = []; let wins = 0, sum = 0, N = 12; for (let d = 0; d < N; d++) { let at = s0, k = 9 + d * 2, danger = 0; const end = Math.min(T - H - 2, Math.round(limit / DT)); for (; k < end && at !== g0 && danger < 100; k++) {
      let front = new Map([[at, at]]), last = new Map(); for (let h = 1; h <= H; h++) { const nx = new Map(); for (const [c, first] of front) for (const e of [c + 1, c - 1, c + W, c - W, c]) if ((e === c || nav.free[e]) && !nx.has(e) && !seenAt(e, k + h, true)) nx.set(e, h === 1 ? e : first); if (!nx.size) break; front = nx; for (const [c, f] of nx) if (!last.has(c)) last.set(c, f); }
      let best = at, bd = 1e9; for (const [c, first] of last) { const v = dist.get(c) ?? 1e9; if (v < bd) { bd = v; best = first; } } at = best; danger = Math.max(0, danger + (seenAt(at, k + 1, true) ? (48 + level * 10) * DT : -22 * DT)); } if (at === g0) { wins++; sum += k * DT; } else lost.push(`${danger >= 100 ? 'caught' : 'slow'}@${(nav.x0 + (at % W) * C).toFixed(1)},${(nav.z0 + Math.floor(at / W) * C).toFixed(1)} t${Math.round(k * DT)}`); } return `${wins}/${N} wins, ${wins ? Math.round(sum / wins) : '-'} s ${lost.slice(0, 5).join(' ')}`; };
    const route = nav.path(start, goal); const seen0 = [0, 2, 4, 7, 10].map((k) => seenAt(s0, k, true) ? 'SEEN' : 'safe');
    return JSON.stringify({ start: [start.x, start.z], goal: [goal.x, goal.z], guards: G[0].map((g) => g.map((v) => +v.toFixed(1))), standingAtStart: seen0, crouched: solve(true), walking: solve(false), sees2s: human(7, 90), sees4s: human(13, 90), route: route.map((q) => [+q.x.toFixed(1), +q.z.toFixed(1)]) });
  }, RUNS[n]));
} finally { await b.close(); }
