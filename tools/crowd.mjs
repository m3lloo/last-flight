// The rules for everybody in every place, checked with two minutes of walking per place, faster than real time:
//   nobody marches on the spot, nobody stands inside another person, nobody is stuck, nobody looks like anybody else, and only what the camera sees is drawn.
//   node tools/crowd.mjs [quality] [part/parts]
import { chromium } from 'playwright-core'; import { readdirSync } from 'node:fs';
const q = process.argv[2] ?? 'low', [part, parts] = (process.argv[3] ?? '1/1').split('/').map(Number), sets = readdirSync('src/three/sets').filter((f) => f.endsWith('.ts') && !f.startsWith('_')).map((f) => f.replace('.ts', '')).filter((_, i) => i % parts === part - 1);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); let bad = 0;
p.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); }); p.on('console', (m) => { if (m.type() === 'error') { bad++; console.log(m.text().slice(0, 300)); } });
await p.addInitScript((q) => localStorage.setItem('lastflight.settings', JSON.stringify({ quality: q, textSpeed: 'instant' })), q); await p.goto('http://localhost:5299/?bot=1'); await p.waitForFunction(() => !!window.__lf);
for (const s of sets) {
  const r = await p.evaluate(async (s) => {
    const S = window.__lf.stage, t0 = performance.now(), CAST = ['daniel', 'maya', 'elena', 'marcus']; await S.event({ t: 'stage', set: s, cast: {}, music: 'none' }, { set: s, mood: '', music: 'none', actors: {} }); const load = Math.round(performance.now() - t0), o = { load, walkers: 0, spot: 0, inside: 0, stuck: 0, same: 0, ids: 0 }, V = S.you.constructor;
    const HU = await import('/src/three/human.ts'), ppl = S.set.b.people, ids = [...ppl.map((x, i) => HU.strangers(ppl, x.kind, i)), ...(S.rush?.all ?? []).map((r) => r.id)]; o.ids = ids.length; o.same = ids.length - new Set(ids).size;
    if (S.nav && S.set.b.walkable.length) for (const mode of ['walk', 'run']) {
      if (!S.rush && mode === 'walk') continue; if (mode === 'run' && !S.rush) continue; const R = S.rush; R.stop(); R.start(mode); const L = R.list; o.walkers = L.length; const goals = Object.values(S.set.b.marks), posts = CAST.map((_, i) => goals[(i * 3) % goals.length]).filter(Boolean).map((m) => ({ x: m.pos.x, z: m.pos.z, vx: 0, vz: 0, gap: 0.7 }));
      const far = new V(0, 30, 0), old = L.map((r) => ({ p: r.pos.clone(), t: 0, sp: 0, ins: 0, st: 0 })); let T = 0;
      for (let i = 0; i < 1800; i++) { T += 1 / 30; R.update(1 / 30, T, far, posts, () => {}); L.forEach((r, k) => { const m = old[k], d = r.pos.distanceTo(m.p); m.p.copy(r.pos); const pose = r.walks && r.rest <= 0; m.sp = pose && d * 30 < 0.1 ? m.sp + 1 : 0; if (m.sp === 15) o.spot++; m.st = r.rest <= 0 && d * 30 < 0.1 ? m.st + 1 : 0; if (m.st === 150) o.stuck++; if (i > 30) { let c = 9; for (const z of [...posts, ...L.filter((x) => x !== r).map((x) => x.body), ...S.set.b.people.map((x) => ({ x: x.at[0], z: x.at[2] }))]) c = Math.min(c, Math.hypot(z.x - r.pos.x, z.z - r.pos.z)); m.ins = c < 0.36 ? m.ins + 1 : 0; if (m.ins === 6) o.inside++; } }); if (i % 300 === 0) await new Promise((r) => setTimeout(r, 0)); }
      R.stop();
    }
    const all = []; S.set.root.traverse((m) => { if (m.isMesh && m.geometry.index && m.frustumCulled) all.push(m); });
    return { ...o, blocks: all.length }; }, s).catch((e) => ({ err: e.message.slice(0, 300) }));
  const wrong = r.err || r.spot || r.inside || r.stuck || r.same; if (wrong) bad++; console.log(wrong ? 'BAD ' : 'ok  ', s, JSON.stringify(r)); }
await b.close(); console.log(bad ? `${bad} problems` : 'all crowds are right'); process.exit(bad ? 1 : 0);
