// Opens every scene of some chapters directly, plays a few seconds of each, and reports errors, people inside each other and cameras inside walls.
//   node tools/sweep.mjs 1,2 [low|medium|high] [seconds per scene]   -> pictures in shots/sweep/<scene>.png
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const chapters = (process.argv[2] ?? '1').split(',').map(Number), q = process.argv[3] ?? 'low', secs = Number(process.argv[4] ?? 3); mkdirSync('shots/sweep', { recursive: true });
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), errs = new Map(); let now = '', done = 0;
const note = (m) => { const e = errs.get(m) ?? []; if (!e.includes(now)) e.push(now); errs.set(m, e); };
try {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', (e) => note('PAGE ERROR ' + (e.stack ?? e.message).split('\n').slice(0, 2).join(' | '))); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') note(`${m.type()} ${m.text().slice(0, 200)}`); });
  await p.addInitScript((q) => localStorage.setItem('lastflight.settings', JSON.stringify({ quality: q, textSpeed: 'instant' })), q); await p.goto('http://localhost:5299/?bot=1'); await p.waitForFunction(() => !!window.__lf); await p.evaluate(() => window.__lf.game.begin().catch(() => {})); await p.waitForTimeout(400);
  const scenes = await p.evaluate(async (list) => { const S = await import('/src/story/index.ts'); return list.flatMap((c) => S.STORY.chapters[c - 1].scenes.map((s) => [c, s.id])); }, chapters);
  for (const [chapter, id] of scenes) {
    now = id; await p.evaluate(async ({ chapter, id }) => {
      const E = await import('/src/engine/state.ts'), sv = await import('/src/engine/save.ts'), s = E.newState({ name: 'Alex', pronouns: 'they', look: 1, background: 'mechanic', traveling: 'alone', regret: 'apology', value: 'protect' }, 'x');
      if (chapter > 1) { for (const c of ['daniel', 'maya', 'adrian', 'elena', 'noah', 'sofia', 'marcus', 'claire', 'ethan', 'victor', 'walter', 'tessa', 'halloran', 'priya']) s.chars[c].status = 'aboard'; s.chars.jonah.status = 'missing'; s.souls = [0, 0, 61, 60, 38, 31, 22, 13, 11][chapter]; if (chapter > 3) s.chars.amara.status = 'aboard'; s.res.food = 9; s.res.water = 9; s.res.fuel = 5; for (const r of Object.values(s.rel)) { r.trust = 65; r.loyalty = 60; } }
      s.chapter = chapter; s.scene = id; s.pc = 0; sv.saveSlot('auto', s, { chapterTitle: '', place: '' }); window.__lf.game.continueGame();
    }, { chapter, id });
    let shot = false; await p.waitForFunction(() => !window.__lf.getUI().busy, null, { timeout: 25000 }).catch(() => {}); const t0 = Date.now(); let last = '';
    while (Date.now() - t0 < secs * 1000) {
      const st = await p.evaluate(async () => { const { getUI, stage, game } = window.__lf, u = getUI(), v = u.view, d = stage.debug(); let wall = ''; const c = stage.dir.cam.position, bld = stage.set?.b; if (bld && !u.busy && v && v.k !== 'cut') for (const o of bld.occluders) if (c.x > o.min.x + 0.03 && c.x < o.max.x - 0.03 && c.y > o.min.y + 0.03 && c.y < o.max.y - 0.03 && c.z > o.min.z + 0.03 && c.z < o.max.z - 0.03) wall = `CAMERA IN WALL ${d.set} ${JSON.stringify(d.shot)}`;
        const a = d.actors.filter((x) => !x.walking), hit = []; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (Math.hypot(a[i].x - a[j].x, a[i].z - a[j].z) < 0.42) hit.push(`OVERLAP ${a[i].id}+${a[j].id} at ${a[i].x},${a[i].z} in ${d.set}`); return { busy: u.busy, k: v?.k, scene: u.state?.scene, screen: u.screen, wall, hit, set: d.set }; });
      if (st.busy) { await p.waitForTimeout(50); continue; } if (st.wall) note(st.wall); st.hit.forEach(note); if (st.scene !== id && last) break; last = st.scene;
      if (!shot && ['say', 'choice', 'explore', 'narr', 'think'].includes(st.k)) { await p.waitForTimeout(350); await p.screenshot({ path: `shots/sweep/${id}.png` }); shot = true; }
      await p.evaluate(() => { const { game, getUI, stage } = window.__lf, u = getUI(), v = u.view; if (!v || u.busy) return; const pick = (x) => x[Math.floor(Math.random() * x.length)];
        switch (v.k) { case 'choice': game.choose(pick(v.options.filter((o) => !o.locked)).id); break; case 'explore': { const open = [...v.spots, ...v.talks].filter((x) => !x.used); if (open.length && !window.__w) { window.__w = setTimeout(() => (window.__w = 0), 900); game.goTo(pick(open).key); } else if (v.canLeave && !open.length) game.leave(); break; } case 'task': if (stage.run) stage.finishRun(true); else game.finishTask({ win: Math.random() < 0.6, score: 0.6 }); break; case 'ration': game.ration({ crew: 2, hurt: 2, young: 2, rest: 2, you: 1 }); break; case 'cut': game.skipCut(); break; case 'dead': game.retry(); break; default: game.next(); } }).catch((e) => note('BOT ' + e.message.slice(0, 200)));
      await p.waitForTimeout(st.k === 'explore' ? 200 : 25);
    }
    if (!last) note('NOTHING SHOWN'); done++;
  }
} catch (e) { note('SWEEP ' + e.message.slice(0, 300)); } finally { await b.close(); }
console.log(`chapters ${chapters}: ${done} scenes, ${errs.size} different problems`); for (const [m, s] of errs) console.log(`  ${m}  <- ${s.join(' ')}`);
