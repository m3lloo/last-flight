// Test only: simulated players. The same bots play thousands of games in Node to tune the difficulty,
// and play through real page events on tasks-dev.html. Nothing in the game imports this file.
import { clamp, wob, type Game, type KeyName } from './kit';
import { Hold } from './hold';
import { Lock } from './lock';
import { Deduce, Scan } from './papers';
import { Pulse } from './pulse';
import { Radio } from './radio';
import { Steady } from './steady';
import { Still } from './still';
import { Valve } from './valve';
import { Wires } from './wires';

export interface Hands { point(x: number, y: number): void; down(on: boolean): void; key(k: KeyName, on: boolean): void }
/** How good the player is. `delay`: seconds until they react. `noise`: how sloppy, 0 none .. 1 a normal beginner. */
export interface Skill { delay: number; noise: number; learn: number; keys: boolean }
export const PERFECT: Skill = { delay: 0.03, noise: 0, learn: 0.1, keys: false };
type Bot = (dt: number) => void;

/** Sees the world late. */
function late<T>(delay: number, read: () => T): (t: number) => T { const q: [number, T][] = []; return (t) => { q.push([t, read()]); while (q.length > 1 && q[1][0] <= t - delay) q.shift(); return q[0][1]; }; }
const gauss = (r: () => number): number => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());

export function makeBot(game: Game, h: Hands, s: Skill, lose = false, rnd: () => number = Math.random): Bot {
  let t = 0; const n = s.noise, g = (x: number): number => gauss(rnd) * x * n;
  const tap = (k: KeyName): void => { h.key(k, true); h.key(k, false); };

  if (game instanceof Wires) {
    let straight = false, state: 'think' | 'carry' | 'cross' | 'away' = 'think', wait = s.learn, wire = -1, end = -1, x = 214, y = 0, cx = 0; const bus = late(s.delay, () => game.bus);
    return (dt) => {
      t += dt; const b = bus(t); if (game.stun > 0) { state = 'think'; wait = 0.5 + n * 0.4; h.down(false); return; }
      if (state === 'think') { wait -= dt; if (wait > 0) return; const open = game.wires.map((w, i) => (w.to < 0 ? i : -1)).filter((i) => i >= 0); if (!open.length) return; wire = open[0]; const w = game.wires[wire];
        const wrong = lose || rnd() < n * (game.c.level >= 3 ? 0.075 : 0.025), ok = game.ends.findIndex((e) => e.code === w.code), other = game.ends.map((e, j) => (e.by < 0 && j !== ok ? j : -1)).filter((j) => j >= 0);
        end = wrong && other.length ? other[Math.floor(rnd() * other.length)] : ok; if (end < 0) return; x = 214; y = w.y; h.point(x, y); h.down(true); straight = n > 0 && rnd() < 0.55 && b === 'safe'; state = 'carry'; cx = straight ? 520 : 400 + g(16); return; }
      const ty = game.ends[end].y; if (state === 'carry') { x += straight ? Math.min(cx - x, dt * 520) : (cx - x) * Math.min(1, dt * 9); y += (ty - y) * Math.min(1, dt * 8); h.point(x, y); const rash = lose || rnd() < n * dt * 0.12; if (Math.abs(x - cx) < 8 && (b === 'safe' || rash || straight)) state = 'cross'; return; }
      if (state === 'cross') { x += dt * (n ? 1050 : 1700); y += (ty + g(5) - y) * Math.min(1, dt * 12); h.point(Math.min(x, 742), y); if (x > 790) { h.point(742, ty); state = 'away'; wait = 0.12; } return; }
      wait -= dt; if (wait <= 0) { h.down(false); state = 'think'; wait = 0.08 + n * (game.c.level <= 2 ? 1.1 + rnd() * 1.6 : 1.5 + rnd() * 2); }
    };
  }
  if (game instanceof Radio) {
    const see = late(s.delay, () => ({ near: Math.exp(-(((game.f - game.target) / 1.8) ** 2) / 2), c: game.clarity, f: game.f })); let dir = n ? (rnd() < 0.5 ? -1 : 1) : Math.sign(game.target - game.f), kx = 0, ky = 0, plan = 0, gdir = rnd() < 0.5 ? -1 : 1, lastC = 0, gt = 0;
    const set = (a: number, neg: KeyName, pos: KeyName, was: number): number => { if (a !== was) { h.key(neg, a < 0); h.key(pos, a > 0); } return a; };
    return (dt) => {
      t += dt; const v = see(t); if (lose || t < s.learn) return; plan -= dt; const d = game.target - v.f + g(0.05), seen = Math.abs(d) < 2.4;
      if (!seen) { if (v.f <= 118.4) dir = 1; if (v.f >= 136.6) dir = -1; kx = set(dir, 'left', 'right', kx); return; }
      const dead = 0.07 + n * 0.05; if (plan <= 0) { plan = n ? 0.1 + rnd() * 0.12 : 0.02; kx = set(Math.abs(d) < dead ? 0 : kx && Math.abs(d) < 0.45 && n ? 0 : Math.sign(d), 'left', 'right', kx); }
      if (v.c > 0.3) { gt += dt; if (n === 0) { const e = game.best - game.gain; ky = set(Math.abs(e) < 0.03 ? 0 : Math.sign(e), 'down', 'up', ky); return; } if (gt > 0.7) { gt = 0; if (v.c < lastC - 0.02) gdir = -gdir; lastC = v.c; ky = set(v.c > 0.86 ? 0 : gdir, 'down', 'up', ky); } } else ky = set(0, 'down', 'up', ky);
    };
  }
  if (game instanceof Hold) {
    const see = late(s.delay, () => ({ surge: game.surge > 0, seam: game.seam, str: game.strength, gap: game.gap, slip: game.slipped > 0 })); let on = false, floor = n ? 0.16 + rnd() * 0.16 : 0.12, rest = false, nx = 0; let first = n > 0;
    return (dt) => {
      t += dt; const v = see(t); nx += (g(34) - nx) * dt * 4; h.point(v.seam + nx, 320); if (lose || t < s.learn * 0.6) return;
      if (v.slip) first = false; if (!first && v.str < floor) { rest = true; } if (v.str > 0.55 + n * 0.1) rest = false;
      const want = !rest && (v.surge || v.gap > (first ? 0.05 : 0.2) || on && v.gap > 0.12); if (want !== on) { on = want; h.down(on); }
    };
  }
  if (game instanceof Lock) {
    const see = late(s.delay, () => ({ f: game.feel, inn: Math.abs(game.angle - game.spot) <= game.tol, bend: game.strain, turn: game.turn, a: game.angle, jam: 0 })); let a = -50, dir = 1, mode: 'sweep' | 'turn' | 'back' = 'sweep', hold = 0, best = 0, bestA = 0, pins = 0, tries = 0, from = 0;
    return (dt) => {
      t += dt; const v = see(t); h.point(480 + Math.sin((a * Math.PI) / 180) * 190, 246 - Math.cos((a * Math.PI) / 180) * 190); if (t < s.learn) return; if (game.pins !== pins) { pins = game.pins; mode = 'sweep'; best = 0; tries = 0; h.down(false); hold = 0.25; }
      if (lose) { h.down(true); return; } hold -= dt; if (hold > 0) return;
      if (mode === 'sweep') { if (!n) { a += clamp(game.spot - a, -dt * 160, dt * 160); if (Math.abs(a - game.spot) < 0.6) { mode = 'turn'; h.down(true); hold = 0; } return; }
        a += dir * dt * (v.f > 0.6 ? 17 : 42); if (a > 88) dir = -1; if (a < -88) dir = 1; const f = v.f + g(0.02); if (f > best) { best = f; bestA = v.a; } else if (best > 0.55 && f < best - 0.16) dir = Math.sign(bestA - a) || 1;
        if (v.inn && rnd() < dt * 11) { mode = 'turn'; h.down(true); } else if (f > 0.86 && rnd() < dt * 1.6) { mode = 'turn'; h.down(true); } if (mode as string === 'turn') from = game.strain; return; }
      if (mode === 'turn') { if (game.strain > from + 0.05 && v.bend > from + 0.1 + n * 0.14) { h.down(false); mode = 'back'; hold = 0.25 + n * 0.2; tries++; } return; }
      dir = Math.sign(game.spot - a) * (rnd() < 0.28 * n ? -1 : 1) || 1; best = 0; mode = 'sweep';
    };
  }
  if (game instanceof Pulse) {
    let bpm = lose ? 185 : n ? 98 + gauss(rnd) * 19 : 110, next = s.learn * 0.5, k = 0; return (dt) => {
      t += dt; next -= dt; if (next > 0) return; tap('go'); k++; const [lo, hi] = game.zone, r = game.rate; if (!lose && r && k > 3 && k % 2 === 0) { const mid = (lo + hi) / 2; if (r < lo || r > hi) bpm += (mid - r) * (0.36 + rnd() * 0.36) + g(3); else if (n) bpm += (110 - bpm) * 0.1; bpm += g(1.7); } next = (60 / bpm) * (1 + g(0.05));
    };
  }
  if (game instanceof Valve) {
    const see = late(s.delay, () => ({ e: game.zone - game.p, v: game.v })); let k = 0, plan = 0, pe = 0; return (dt) => {
      t += dt; plan -= dt; const v = see(t), de = (v.e - pe) / dt; pe = v.e; if (t < s.learn * 0.6) return; let want = 0; const u = v.e + clamp(de, -1, 1) * (n ? 0.16 : 0.24) + g(0.03); if (lose) want = 1; else want = Math.abs(u) < (n ? 0.05 : 0.02) ? 0 : Math.sign(u); if (plan <= 0 || lose) { if (want !== k) { h.key('left', want < 0); h.key('right', want > 0); k = want; plan = n * (0.07 + rnd() * 0.08); } }
    };
  }
  if (game instanceof Steady) {
    const see = late(s.delay, () => ({ at: game.at, nerves: game.nerves, jam: game.jam, tx: game.tip.x, ty: game.tip.y })); let on = false, rest = 0, aim = 0, nx = 0, ny = 0, calmAt = n ? 0.62 + rnd() * 0.25 : 0.55, v0 = n ? 66 + rnd() * 48 : 80; return (dt) => {
      t += dt; const v = see(t), N = game.pts.length - 1; nx += (g(10) - nx) * dt * 3; ny += (g(13) - ny) * dt * 3; if (t < s.learn * 0.7) return; if (v.jam > 0 || game.jam > 0) { h.down(false); on = false; rest = 0.25 + n * 0.35; aim = game.at; const p = game.pts[game.at]; h.point(p.x, p.y); return; }
      if (rest > 0) { rest -= dt; aim = game.at; const p = game.pts[game.at]; h.point(p.x, p.y); if (v.nerves > 0.32 && rest <= 0) rest = 0.05; return; }
      if (!on) { const p = game.pts[game.at]; h.point(p.x, p.y); h.down(true); on = true; aim = game.at; return; }
      aim = Math.min(N, aim + (dt * v0) / 4); const p = game.pts[Math.floor(aim)], c = n ? 0.42 : 0.6; if (lose) { h.point(p.x, p.y - 130); return; } h.point(p.x + nx + (p.x - v.tx) * c * 0.4, p.y + ny + (p.y - v.ty) * c); if (v.nerves > calmAt && aim < N - 12) { h.down(false); on = false; rest = 0.7; }
    };
  }
  if (game instanceof Still) {
    const see = late(s.delay, () => ({ x: game.aim.x, y: game.aim.y, air: game.air })); let on = false, rest = false, nx = 0, ny = 0; return (dt) => {
      t += dt; const v = see(t); nx += (g(70) - nx) * dt * 3; ny += (g(70) - ny) * dt * 3; if (t < s.learn * 0.6) return; if (lose) { h.point(120, 90); return; } h.point(v.x + nx, v.y + ny);
      if (v.air < 0.12 + n * 0.08) rest = true; if (v.air > 0.75) rest = false; const want = !rest && t > s.learn; if (want !== on) { on = want; h.down(on); }
    };
  }
  if (game instanceof Scan) {
    let plan = 0, busy = -1; return (dt) => { t += dt; plan -= dt; if (busy >= 0) { if (game.rows[busy].state !== 'open') { h.key('go', false); busy = -1; plan = 0.2; } return; } if (plan > 0 || t < 0.3) return; plan = 0.12; const goal = game.rows.findIndex((r) => r.state === 'open' && r.wrong !== lose); if (goal < 0) return; if (game.sel === goal) { h.key('go', true); busy = goal; } else tap(game.sel < goal ? 'down' : 'up'); };
  }
  if (game instanceof Deduce) {
    let plan = 0.4, held = false; return (dt) => { t += dt; plan -= dt; if (plan > 0) return; plan = 0.12; const total = game.clues.length; if (held) { if (game.say === 0) { h.key('go', false); held = false; plan = 0.3; } return; }
      if (game.ready && (!lose || game.picked.some((i) => !game.clues[i].proof))) { if (game.sel !== total) tap('down'); else { h.key('go', true); held = true; plan = 0.2; } return; }
      const goal = game.clues.findIndex((k, i) => k.state === 'open' && !game.picked.includes(i) && (lose ? !k.proof : k.proof)); if (goal < 0) { const any = game.clues.findIndex((k, i) => k.state === 'open' && !game.picked.includes(i)); if (any < 0) return; go(any); return; } go(goal);
      function go(i: number): void { const at = game instanceof Deduce ? game.sel : 0; if (at === i) tap('go'); else if (at < 0 || at >= total) tap('up'); else tap(at < i ? 'right' : 'left'); } };
  }
  return (dt) => { t += dt; void wob(t); };
}
