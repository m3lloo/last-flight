// Plays the real game in headless Edge by itself, looks for errors and takes pictures.
//   node tools/play.mjs [--chapter=3] [--seconds=50] [--quality=medium] [--shots=shots/play] [--every=6] [--size=1280x720] [--seed=1] [--slow] [--start=<sceneId>]
// --chapter starts at that chapter with a reasonable made-up past. --slow lets cutscenes and text play at normal speed.
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const a = process.argv.slice(2), flag = (n, d) => { const f = a.find((x) => x.startsWith(`--${n}=`)); return f ? f.slice(n.length + 3) : d; };
const [w, h] = flag('size', '1280x720').split('x').map(Number), dir = flag('shots', ''), limit = Number(flag('seconds', '50')) * 1000, chapter = Number(flag('chapter', '1')), slow = a.includes('--slow'), every = Number(flag('every', '6')), start = flag('start', '');
if (dir) mkdirSync(dir, { recursive: true });
const lockRoot = join(dirname(fileURLToPath(import.meta.url)), '..', 'shots', '.slots'); mkdirSync(lockRoot, { recursive: true }); let slot = null; const free = () => { if (slot) rmSync(slot, { recursive: true, force: true }); slot = null; };
for (const t0 = Date.now(); !slot; ) { for (let i = 0; i < 3 && !slot; i++) { const d = join(lockRoot, String(i)); try { mkdirSync(d); slot = d; } catch { try { if (Date.now() - statSync(d).mtimeMs > 150000) rmSync(d, { recursive: true, force: true }); } catch { /* free */ } } } if (!slot) { if (Date.now() - t0 > 100000) { console.log('no free browser slot'); process.exit(2); } await new Promise((r) => setTimeout(r, 300)); } }
process.on('exit', free);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const errs = new Map(), note = (m) => errs.set(m, (errs.get(m) ?? 0) + 1);
try {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', (e) => note('PAGE ERROR ' + (e.stack ?? e.message).split('\n').slice(0, 3).join(' | '))); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') note(`${m.type()} ${m.text().slice(0, 300)}`); });
  await p.addInitScript((q) => { if (!localStorage.getItem('lastflight.settings')) localStorage.setItem('lastflight.settings', JSON.stringify({ quality: q, textSpeed: 'instant' })); }, flag('quality', 'medium'));
  await p.goto(flag('url', 'http://localhost:5299/?bot=1'), { waitUntil: 'load', timeout: 60000 });
  await p.waitForFunction(() => !!window.__lf, null, { timeout: 30000 });
  await p.evaluate(async ({ chapter, start }) => {
    const { game } = window.__lf; await game.begin().catch(() => {}); await new Promise((r) => setTimeout(r, 300));
    const pl = { name: 'Alex', pronouns: 'they', look: 1, background: 'mechanic', traveling: 'alone', regret: 'apology', value: 'protect' };
    if (chapter === 1 && !start) game.newGame(pl);
    else {
      const E = await import('/src/engine/state.ts'), S = await import('/src/story/index.ts'), sv = await import('/src/engine/save.ts'); const s = E.newState(pl, 'x');
      if (chapter > 1) { for (const c of ['daniel', 'maya', 'adrian', 'elena', 'noah', 'sofia', 'marcus', 'claire', 'ethan', 'victor', 'walter', 'tessa', 'halloran', 'priya']) s.chars[c].status = 'aboard'; s.chars.jonah.status = 'missing'; s.souls = [0, 0, 61, 60, 38, 31, 22, 13, 11][chapter]; if (chapter > 3) s.chars.amara.status = 'aboard'; if (chapter === 5) s.chars.tessa.status = 'missing'; s.res.food = 9; s.res.water = 9; s.res.fuel = 5; for (const r of Object.values(s.rel)) { r.trust = 65; r.loyalty = 60; } s.evidence.push('warning_texts', 'manifest_page', 'calder_log', 'adrian_messages', 'maya_photo', 'haven_recording'); s.flags.victor_truth = chapter > 6; }
      s.chapter = chapter; s.scene = start || S.CHAPTERS[chapter - 1].start; s.pc = 0; sv.saveSlot('auto', s, { chapterTitle: '', place: '' }); game.continueGame();
    }
  }, { chapter, start });
  const t0 = Date.now(); let shots = 0, steps = 0, lastScene = '', lastShot = 0; const seen = [], perf = [];
  while (Date.now() - t0 < limit) {
    const st = await p.evaluate(({ slow }) => { const { getUI, stage } = window.__lf, u = getUI(); return { screen: u.screen, busy: u.busy, k: u.view?.k, scene: u.state?.scene, chapter: u.state?.chapter, d: stage.debug?.(), seconds: slow && u.view?.k === 'cut' ? u.view.shots.reduce((a, s) => a + s.dur, 0) : 0 }; }, { slow });
    if (st.d?.fps) perf.push(st.d);
    const still = (st.d?.actors ?? []).filter((x) => !x.walking); for (let i = 0; i < still.length; i++) for (let j = i + 1; j < still.length; j++) if (Math.hypot(still[i].x - still[j].x, still[i].z - still[j].z) < 0.42) note(`OVERLAP ${st.scene} in ${st.d.set}: ${still[i].id} (${still[i].pose}) and ${still[j].id} (${still[j].pose}) at ${still[i].x},${still[i].z}`);
    if (st.scene && st.scene !== lastScene) { lastScene = st.scene; seen.push(st.scene); }
    if (st.busy) { await p.waitForTimeout(60); continue; }
    if (st.screen === 'ending') { if (dir) { for (const s of [0, 5, 7, 8]) { await p.waitForTimeout(s * 1000); await p.screenshot({ path: `${dir}/end_${s}.png` }); } await p.keyboard.press('Enter'); await p.waitForTimeout(4000); await p.screenshot({ path: `${dir}/end_enter.png` }); console.log('ending text', (await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))).slice(0, 700)); } break; }
    const due = dir && (Date.now() - lastShot > every * 1000 || (st.k === 'choice' && Math.random() < 0.3));
    if (due) { await p.waitForTimeout(st.k === 'cut' ? 1800 : 1100); await p.screenshot({ path: `${dir}/${String(shots++).padStart(3, '0')}_${lastScene}_${st.k}.png` }); lastShot = Date.now(); }
    else if (slow) await p.waitForTimeout(st.k === 'cut' ? Math.min(12000, st.seconds * 1000) : 900);
    await p.evaluate(() => {
      const { game, getUI, stage } = window.__lf, u = getUI(), v = u.view; if (!v || u.busy) return; const pick = (x) => x[Math.floor(Math.random() * x.length)];
      switch (v.k) {
        case 'choice': game.choose(pick(v.options.filter((o) => !o.locked)).id); break;
        case 'explore': { const open = [...v.spots, ...v.talks].filter((x) => !x.used); if (open.length && !window.__walk) { const x = pick(open); window.__walk = setTimeout(() => { window.__walk = 0; }, 9000); game.goTo(x.key); window.__goal = x.key; } else if (v.canLeave && !open.length) game.leave(); break; }
        case 'task': if (stage.finishRun && (v.task.kind === 'sunrun' || v.task.kind === 'sneak')) { if (!window.__run) window.__run = setTimeout(() => { window.__run = 0; stage.finishRun(Math.random() < 0.6); }, 2500); } else game.finishTask({ win: Math.random() < 0.6, score: 0.6 }); break;
        case 'ration': { let left = v.food + v.water; const g = {}; for (const k of ['crew', 'hurt', 'young', 'rest', 'you']) { g[k] = Math.min(left, 2); left -= g[k]; } game.ration(g); break; }
        case 'cut': game.skipCut(); break; case 'dead': game.retry(); break; default: game.next();
      }
    }).catch((e) => note('BOT ' + e.message));
    if (st.k !== 'explore') await p.evaluate(() => { clearTimeout(window.__walk); window.__walk = 0; }); steps++; await p.waitForTimeout(st.k === 'explore' || st.k === 'task' ? 250 : 40);
  }
  const f = perf.map((x) => x.fps).sort((x, y) => x - y); console.log(`${steps} steps, ${seen.length} scenes: ${seen.join(' ')}`); if (f.length) console.log(`fps median ${f[f.length >> 1]}, worst 5% ${f[Math.floor(f.length * 0.05)]}, scale ${perf.at(-1).scale.toFixed(2)}, max calls ${Math.max(...perf.map((x) => x.calls))}, max triangles ${Math.max(...perf.map((x) => x.triangles))}, geometries ${perf.at(-1).geometries}, textures ${perf.at(-1).textures}`);
  if (process.argv.includes('--final')) console.log(JSON.stringify(await p.evaluate(() => { const u = window.__lf.getUI(); return { view: u.view?.k, scene: u.state?.scene, hp: u.state?.player.hp }; })));
} catch (e) { note('PLAY ' + e.message); } finally { await b.close(); free(); }
console.log(errs.size ? `${errs.size} different problems:` : 'no errors'); for (const [e, n] of [...errs].slice(0, 25)) console.log(`  ${n}x ${e}`);
