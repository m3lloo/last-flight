// Impacts: doors, glass, metal, blasts, weapons, bodies, footsteps, falling buildings.
import type { Surface } from '../game/api';
import type { Kit, Mode } from './dsp';
import { slide } from './dsp';
import type { Def } from './defs';

/** A low hit that falls in pitch. drive adds overtones, so small laptop speakers can still show the weight. */
export const thud = (k: Kit, hi: number, lo: number, tau: number, drive = 1.5): Float32Array => {
  const d = Math.min(4, tau * 7), x = k.sat(k.dec(k.tone(d, slide(hi, lo, tau * 2.2)), tau, 0.0025), drive), y = k.dec(k.tone(d * 0.7, slide(hi * 2.7, lo * 3.1, tau)), tau * 0.42, 0.0015);
  for (let i = 0; i < y.length; i++) x[i] += y[i] * 0.42; return x;
};
export const burst = (k: Kit, tau: number, lo: number, hi: number, att = 0.0006): Float32Array => k.dec(k.hp(k.lp(k.white(Math.min(5, tau * 7 + 0.004)), hi), lo), tau, att);
export const click = (k: Kit, m: readonly Mode[], noise = 0.4): Float32Array => { const d = Math.max(...m.map((x) => x[2])) * 1.2, x = k.norm(k.modes(d, m.map(([f, a, t]) => [k.v(f, 0.02), k.v(a, 0.25), t]))); const n = burst(k, 0.0016, 900, 12000); for (let i = 0; i < Math.min(n.length, x.length); i++) x[i] += n[i] * noise; return x; };
/** Something dry and hard dragged in small jumps through a resonant body. */
export const creak = (k: Kit, d: number, rate: [number, number][], m: readonly Mode[], jit = 0.18): Float32Array => k.norm(k.ring(k.lp(k.pulses(d, rate, jit, 0.7), 5000), m));
const stone = (k: Kit, size: number): Float32Array => { const f = k.r(260, 900) / size; const x = k.modes(0.09 + size * 0.05, [[f, 1, 0.03 * size], [f * k.r(1.6, 2.2), 0.6, 0.02 * size], [f * k.r(2.9, 3.8), 0.4, 0.012]]), n = burst(k, 0.004 * size, 500, 7000); for (let i = 0; i < Math.min(n.length, x.length); i++) x[i] = x[i] * 0.8 + n[i] * 0.8; return x; };
const shard = (k: Kit, lo = 2300, hi = 8200): Float32Array => { const f = lo * (hi / lo) ** k.rnd(), t = k.r(0.05, 0.4) * (2600 / f) ** 0.4; return k.modes(t * 1.3, [[f, 1, t], [f * k.r(1.62, 2.1), 0.6, t * 0.6], [f * k.r(2.6, 3.3), 0.3, t * 0.4]]); };
const PANE: Mode[] = [[92, 1, 0.34], [147, 0.85, 0.28], [211, 0.7, 0.24], [306, 0.5, 0.19], [431, 0.36, 0.15], [612, 0.22, 0.1], [905, 0.1, 0.07], [1290, 0.05, 0.05]];
const LATCH: Mode[] = [[340, 0.7, 0.05], [870, 1, 0.045], [1530, 0.7, 0.04], [2420, 0.6, 0.03], [3650, 0.4, 0.025]];
const BIGMETAL: Mode[] = [[61, 1, 1.5], [97, 0.8, 1.3], [143, 0.8, 1.2], [201, 0.65, 1], [284, 0.55, 0.9], [377, 0.45, 0.8], [512, 0.36, 0.65], [702, 0.26, 0.5], [961, 0.18, 0.4], [1370, 0.1, 0.3], [2050, 0.06, 0.2]];
export const HINGE: Mode[] = [[212, 0.5, 0.1], [388, 0.8, 0.12], [611, 1, 0.1], [934, 0.8, 0.08], [1420, 0.6, 0.06], [2210, 0.35, 0.04]];

/** One footstep: heel, then toe. Used by the walking player and by the two footstep effects. */
export function step(k: Kit, s: Surface, run: boolean, at = 0, g = 1, pan = 0): void {
  const w = run ? 1.35 : 1, toe = at + (run ? k.r(0.035, 0.055) : k.r(0.075, 0.11));
  const P = (x: Float32Array, t: number, v: number) => k.put(x, Math.max(0, t), v * g * k.v(1, 0.15), pan);
  P(thud(k, k.v(s === 'wood' ? 150 : 120), 66, 0.018 * w), at, (s === 'carpet' ? 0.3 : 0.2) * w);
  if (s === 'tile') { P(click(k, [[430, 0.6, 0.035], [980, 1, 0.03], [1870, 0.8, 0.022], [3300, 0.5, 0.014]], 0.7), at, 0.75); P(burst(k, 0.006, 900, 6500), toe, 0.3 * w); P(k.env(burst(k, 0.03, 2500, 9000, 0.01), 0.5), toe, 0.05); }
  if (s === 'carpet') { P(burst(k, 0.022, 60, 420, 0.004), at, 0.8); P(burst(k, 0.03, 350, 1400, 0.012), toe, 0.16 * w); }
  if (s === 'concrete') { P(burst(k, 0.009, 350, 3200), at, 0.8); P(burst(k, 0.012, 600, 4500, 0.003), toe, 0.34 * w); for (let i = 0; i < 14; i++) P(burst(k, 0.0016, 2500, 11000), at + k.r(0.01, 0.17), k.r(0.02, 0.1)); }
  if (s === 'metal') { P(k.modes(0.55, [[196, 0.7, 0.42], [327, 1, 0.38], [541, 0.8, 0.33], [887, 0.65, 0.26], [1436, 0.5, 0.2], [2380, 0.35, 0.13], [3900, 0.2, 0.08]].map(([f, a, t]) => [k.v(f, 0.025), k.v(a, 0.4), t] as Mode)), at, 0.6); P(burst(k, 0.004, 900, 7000), at, 0.3); P(click(k, [[760, 1, 0.09], [1690, 0.7, 0.07], [3150, 0.5, 0.05]]), toe, 0.2 * w); for (let i = 0; i < 4; i++) P(click(k, [[2100, 1, 0.03], [4300, 0.6, 0.02]], 0.2), at + 0.03 + i * k.r(0.02, 0.035), 0.05 / (i + 1)); }
  if (s === 'snow') { const n = run ? 60 : 85, d = run ? 0.13 : 0.24; for (let i = 0; i < n; i++) { const u = k.rnd(), e = Math.sin(Math.PI * u ** 0.6) * (u > 0.45 && u < 0.6 ? 0.5 : 1); P(k.dec(k.bp(k.white(0.014), k.r(900, 4200), 2.2), k.r(0.0015, 0.005)), at + u * d, 0.05 + e * k.r(0.04, 0.3)); } P(burst(k, 0.05, 120, 700, 0.02), at + 0.01, 0.35 * w); }
  if (s === 'wood') { P(k.modes(0.2, [[104, 1, 0.12], [187, 0.9, 0.1], [296, 0.7, 0.08], [468, 0.5, 0.06], [1150, 0.35, 0.025]].map(([f, a, t]) => [k.v(f, 0.05), a, t] as Mode)), at, 0.6); P(burst(k, 0.005, 600, 3800), at, 0.5); P(k.modes(0.12, [[k.v(740, 0.06), 1, 0.05], [k.v(1310, 0.06), 0.6, 0.03]]), at, 0.3); P(k.modes(0.1, [[210, 1, 0.06], [390, 0.5, 0.04]]), toe, 0.28 * w); if (k.rnd() < 0.3) P(creak(k, 0.22, [[0, 60], [0.22, 95]], HINGE), at + 0.03, 0.07); }
  if (s === 'wet') { P(k.env(k.bp(k.white(0.2), [[0, 2400], [0.2, 4200]], 0.7), [[0, 0], [0.008, 1], [0.05, 0.4], [0.2, 0]]), at, 0.42 * w); P(burst(k, 0.01, 300, 2500), at, 0.4); for (let i = 0; i < 7; i++) { const f = k.r(500, 1900); P(k.dec(k.tone(0.06, [[0, f], [0.06, f * 1.5]]), k.r(0.006, 0.015)), at + k.r(0.02, 0.2), k.r(0.04, 0.14)); } }
}

/** Slow end-of-the-world scrape of a colossal metal body. */
export const groan = (k: Kit, d: number, f: number, to: number): Float32Array => { const p = k.pulses(d, [[0, k.r(28, 40)], [d * 0.5, k.r(46, 64)], [d, k.r(22, 34)]], 0.25, 0.8), x = k.bp(p, [[0, f], [d * 0.6, (f + to) / 2 * 1.03], [d, to]], 26), y = k.bp(p.slice(), [[0, f * 2.76], [d, to * 2.71]], 30), z = k.bp(p.slice(), [[0, f * 5.1], [d, to * 5.2]], 22); k.norm(x); k.norm(y); k.norm(z); for (let i = 0; i < x.length; i++) x[i] = x[i] + y[i] * 0.45 + z[i] * 0.16; return k.env(k.sat(k.norm(x), 1.6), [[0, 0], [d * 0.25, 0.8], [d * 0.6, 1], [d, 0]]); };

export const HARD = {
  explosion_far: { dur: 7, sr: 24000, stereo: true, lufs: -13, vary: 0.05, bus: 'dry', *make(k) {
    k.put(thud(k, 78, 34, 0.4, 3), 0.02, 0.85); k.put(k.dec(k.lp(k.brown(5), slide(260, 60, 3)), 0.8, 0.03), 0, 1); k.wide(() => k.dec(k.bp(k.white(2.4), slide(420, 170, 1.4), 0.7), 0.34, 0.016), 0, 0.75); yield;
    for (let i = 0, t = 0.3; i < 7; i++) { t += k.r(0.18, 0.5); k.put(k.dec(k.hp(k.lp(k.pink(2.4), k.r(150, 380)), 55), k.r(0.2, 0.5), 0.09), t, 0.6 * 0.8 ** i, k.r(-0.7, 0.7)); } yield;
    const w = k.env(k.white(2.6), [[0, 0], [0.1, 0.4], [0.5, 1], [2.6, 0]]); k.put(k.ring(k.flutter(w, 19, 1), [[118, 1, 0.2], [173, 0.7, 0.18], [262, 0.5, 0.1], [398, 0.3, 0.08]]), 0.12, 0.13); yield;
    k.verb(4.2, 0.75, { damp: 1000, size: 1.5, pre: 0.05 });
  } },
  explosion_near: { dur: 6.5, sr: 32000, stereo: true, lufs: -9.5, vary: 0.04, bus: 'dry', *make(k) {
    k.put(burst(k, 0.004, 700, 16000, 0.0002), 0, 1); k.wide(() => k.sat(k.dec(k.lp(k.white(1.6), slide(11000, 380, 0.4)), 0.15, 0.002), 4), 0.002, 1); yield;
    k.wide(() => k.sat(k.dec(k.lp(k.brown(4.5), slide(420, 75, 1.6)), 0.62, 0.012), 3), 0, 1.1); k.put(thud(k, 105, 25, 0.5, 3), 0, 1.15); yield;
    for (let i = 0; i < 46; i++) k.put(stone(k, k.r(0.5, 1.9)), 0.22 + k.rnd() ** 1.7 * 3.2, k.r(0.05, 0.3), k.r(-1, 1));
    for (let i = 0; i < 34; i++) k.put(shard(k), 0.25 + k.rnd() ** 1.4 * 3, k.r(0.01, 0.07), k.r(-1, 1)); yield;
    k.put(k.modes(2.4, k.plate(83, 22, 1.2)), k.r(0.3, 0.5), 0.17, k.r(-0.7, 0.7)); k.put(k.env(k.bp(k.pink(4), slide(1600, 500, 4), 0.6), [[0, 0], [0.3, 1], [4, 0]]), 0.1, 0.13); yield;
    k.verb(2.6, 0.5, { damp: 2200, size: 1.2 });
    if (k.R) { k.sat(k.L, 1.2); k.sat(k.R, 1.2); }
  } },
  glass_break: { dur: 2.8, stereo: true, lufs: -14.5, vary: 0.05, pan: 0.15, *make(k) {
    k.put(thud(k, 190, 90, 0.03), 0, 0.6); for (let i = 0; i < 6; i++) k.put(burst(k, k.r(0.002, 0.007), 1500, 16000), i ? k.r(0, 0.05) : 0, i ? k.r(0.3, 0.8) : 1, k.r(-0.5, 0.5)); yield;
    k.wide(() => k.modes(0.5, Array.from({ length: 34 }, () => [1500 * 7 ** k.rnd(), k.r(0.2, 1), k.r(0.05, 0.3)] as Mode)), 0.004, 0.8); yield;
    for (let i = 0; i < 100; i++) { const late = i > 42; k.put(shard(k, late ? 2000 : 2600, late ? 7000 : 9500), late ? 0.42 + k.rnd() ** 1.5 * 1.4 : 0.01 + k.rnd() ** 2 * 0.5, k.r(0.03, late ? 0.3 : 0.4), k.r(-0.95, 0.95)); if (i % 33 === 0) yield; }
    for (let i = 0; i < 26; i++) k.put(burst(k, k.r(0.002, 0.012), 3500, 15000), 0.4 + k.rnd() ** 1.3 * 0.7, k.r(0.02, 0.15), k.r(-0.9, 0.9)); k.wide(() => k.env(k.flutter(k.bp(k.white(1.6), [[0, 5200], [0.5, 3400], [1.6, 5000]], 0.6), 60, 1), [[0, 0], [0.004, 1], [0.12, 0.35], [0.42, 0.18], [0.55, 0.42], [1.6, 0]]), 0, 0.42); k.verb(0.7, 0.14, { damp: 7000, size: 0.5 });
  } },
  // Fists on thick airport glass, and a woman's voice that cannot get through it.
  glass_pound: { dur: 2.7, stereo: true, lufs: -15.5, takes: 2, vary: 0.05, *make(k) {
    let t = 0.01; const n = 6;
    for (let i = 0; i < n; i++) {
      const g = k.r(0.6, 1) * (i === 0 ? 1.1 : 1), p = k.r(-0.25, 0.25); k.put(k.modes(0.45, PANE.map(([f, a, d]) => [k.v(f, 0.012), k.v(a, 0.3), d])), t, g, p); k.put(burst(k, 0.016, 60, 520, 0.002), t, 0.8 * g, p); k.put(thud(k, 128, 70, 0.05), t, 0.7 * g, p); k.put(burst(k, 0.006, 700, 2600), t, 0.14 * g, p);
      for (let j = 0; j < 4; j++) k.put(k.modes(0.05, [[k.r(700, 1500), 1, 0.03], [k.r(1900, 3100), 0.6, 0.02]]), t + 0.02 + j * k.r(0.014, 0.026), (0.1 * g) / (j + 1), p);
      t += i % 3 === 2 ? k.r(0.36, 0.5) : k.r(0.15, 0.27);
    } yield;
    const cry = (at: number, f: number) => k.put(k.lp(k.lp(k.voice({ dur: 0.62, f0: [[0, f * 0.92], [0.12, f * 1.2], [0.4, f * 1.12], [0.62, f * 0.75]], amp: [[0, 0], [0.05, 1], [0.42, 0.9], [0.62, 0]], breath: 0.25, vow: [[0, 'uh'], [0.14, 'ae'], [0.6, 'e']], size: 1.16, rough: 0.35, tilt: 5000 }), 780), 1100), at, 0.34, 0.1);
    cry(0.42, 390); yield; cry(1.32, 440);
  } },
  door_open: { dur: 1.8, lufs: -21, vary: 0.05, pan: 0.2, *make(k) {
    k.put(click(k, LATCH, 0.5), 0, 0.42); k.put(click(k, LATCH.map(([f, a, d]) => [f * 0.8, a, d]), 0.3), 0.075, 0.6); k.put(thud(k, 150, 90, 0.025), 0.08, 0.5); k.put(k.env(k.bp(k.pink(0.4), [[0, 300], [0.15, 900], [0.4, 350]], 1), [[0, 0], [0.05, 1], [0.4, 0]]), 0.09, 0.3); yield;
    k.put(k.env(creak(k, 0.95, [[0, 34], [0.4, 62], [0.95, 41]], HINGE), [[0, 0], [0.2, 1], [0.7, 0.5], [0.95, 0]]), 0.22, 0.3); k.put(k.env(k.hp(k.lp(k.pink(1.2), 500), 90), [[0, 0], [0.4, 1], [1.2, 0]]), 0.12, 0.09);
  } },
  door_close: { dur: 1.3, lufs: -19, vary: 0.05, pan: 0.2, *make(k) {
    k.put(k.env(k.lp(k.pink(0.45), 600), [[0, 0], [0.34, 1], [0.45, 0]]), 0, 0.18); k.put(k.env(creak(k, 0.3, [[0, 48], [0.3, 82]], HINGE), [[0, 0], [0.15, 1], [0.3, 0]]), 0.02, 0.07); yield;
    const t = 0.36; k.put(thud(k, 130, 74, 0.035, 2), t, 0.7); k.put(k.modes(0.4, [[104, 0.7, 0.14], [171, 0.9, 0.13], [263, 1, 0.11], [392, 0.8, 0.09], [571, 0.6, 0.07], [890, 0.4, 0.05], [1340, 0.2, 0.03]]), t, 0.9); k.put(burst(k, 0.014, 200, 2400), t, 0.75); k.put(click(k, LATCH), t + 0.028, 0.4); k.put(click(k, LATCH.map(([f, a, d]) => [f * 1.15, a, d])), t + 0.07, 0.2);
  } },
  door_heavy: { dur: 5, sr: 32000, stereo: true, lufs: -15.5, vary: 0.05, *make(k) {
    k.put(click(k, [[190, 1, 0.16], [420, 0.9, 0.13], [910, 0.7, 0.1], [1800, 0.5, 0.06], [3100, 0.3, 0.04]], 0.5), 0, 0.5, -0.2); k.put(thud(k, 120, 60, 0.05, 2), 0.01, 0.5); yield;
    k.put(k.env(creak(k, 2, [[0, 15], [0.7, 32], [1.5, 26], [2, 44]], BIGMETAL), [[0, 0], [0.4, 0.8], [1.3, 1], [2, 0]]), 0.28, 0.42, 0.15); yield; k.put(groan(k, 1.8, 246, 205), 0.4, 0.17, -0.3); k.put(k.env(k.lp(k.brown(2.2), 150), [[0, 0], [1.4, 1], [2.2, 0]]), 0.2, 0.32); yield;
    const t = 2.35; k.put(thud(k, 92, 40, 0.14, 2.8), t, 0.9); k.put(k.modes(2, k.plate(66, 34, 1.4, { slope: 0.1 })), t, 0.95); k.put(burst(k, 0.035, 120, 2200), t, 0.85); k.put(click(k, LATCH), t + 0.09, 0.22, 0.3); yield; k.verb(1.9, 0.3, { damp: 2400, size: 1.1 });
  } },
  door_lock: { dur: 1.1, lufs: -19.5, vary: 0.03, pan: 0.15, make(k) {
    k.put(k.env(k.bp(k.tone(0.2, [[0, 105], [0.05, 190], [0.2, 205]], 1), 1300, 0.7), [[0, 0], [0.02, 1], [0.17, 1], [0.2, 0]]), 0, 0.2); k.put(click(k, [[260, 1, 0.09], [610, 0.9, 0.08], [1320, 0.8, 0.07], [2700, 0.6, 0.05], [4100, 0.3, 0.03]], 0.7), 0.19, 1); k.put(thud(k, 170, 80, 0.032, 2), 0.19, 0.8); k.put(click(k, LATCH), 0.265, 0.35); k.put(k.modes(0.6, [[196, 1, 0.5], [331, 0.6, 0.4], [527, 0.4, 0.3]]), 0.19, 0.2);
  } },
  door_slam: { dur: 2.4, stereo: true, lufs: -12, vary: 0.05, *make(k) {
    k.put(k.env(k.lp(k.pink(0.12), 900), [[0, 0], [0.1, 1], [0.12, 0]]), 0, 0.25); const t = 0.1; k.put(burst(k, 0.0035, 500, 11000, 0.0003), t, 0.8); k.put(thud(k, 145, 46, 0.09, 3), t, 0.95); k.wide(() => k.modes(0.8, k.plate(82, 34, 0.6, { slope: 0.08 })), t, 0.95); k.wide(() => k.dec(k.hp(k.lp(k.white(0.6), slide(4200, 500, 0.2)), 160), 0.055), t, 1); yield;
    for (let i = 0; i < 9; i++) k.put(click(k, LATCH.map(([f, a, d]) => [f * k.r(0.7, 1.5), a, d]), 0.3), t + 0.04 + i * 0.03 + k.r(0, 0.015), 0.3 * 0.72 ** i, k.r(-0.5, 0.5)); yield; k.verb(1.1, 0.34, { damp: 2600, size: 0.8 });
  } },
  metal_creak: { dur: 4.6, sr: 32000, stereo: true, lufs: -21, takes: 2, vary: 0.08, pan: 0.4, *make(k) {
    k.put(k.env(creak(k, 2.5, [[0, k.r(12, 20)], [0.9, k.r(38, 60)], [1.7, k.r(24, 36)], [2.5, k.r(50, 80)]], k.plate(k.r(105, 150), 16, 0.5, { damp: 0.35 })), [[0, 0], [0.5, 0.7], [1.6, 1], [2.5, 0]]), 0, 0.7, -0.2); yield; k.put(groan(k, 2.7, k.r(260, 330), k.r(200, 250)), 0.15, 0.6, 0.25); k.put(groan(k, 1.9, k.r(150, 190), k.r(120, 150)), 0.5, 0.45, -0.3); yield; k.verb(2.4, 0.35, { damp: 3000, size: 1.2 });
  } },
  metal_bang: { dur: 4, sr: 32000, stereo: true, lufs: -15.5, takes: 2, vary: 0.07, pan: 0.4, *make(k) {
    k.put(k.modes(2.8, k.plate(k.r(72, 95), 60, 2.3, { damp: 0.4, slope: 0, max: 7000 })), 0, 1); k.put(burst(k, 0.003, 400, 9000), 0, 0.7); k.put(thud(k, 150, 70, 0.04, 2), 0, 0.45); yield; const b = k.r(0.16, 0.24); k.put(k.modes(1.4, k.plate(k.r(90, 120), 24, 1, { slope: 0.3 })), b, 0.3, 0.2); k.put(k.modes(0.9, k.plate(k.r(90, 120), 18, 0.7, { slope: 0.3 })), b + 0.11, 0.13, 0.3); yield; k.verb(2.4, 0.3, { damp: 3200, size: 1.2 });
  } },
  gunshot: { dur: 3.4, stereo: true, lufs: -10, takes: 2, vary: 0.05, bus: 'dry', *make(k) {
    const c = k.buf(0.004); for (let i = 0; i < c.length; i++) c[i] = i < 24 ? 1 - i / 12 : 0; k.put(c, 0, 1); k.wide(() => k.sat(k.dec(k.hp(k.lp(k.white(0.3), slide(15000, 2200, 0.08)), 180), 0.016, 0.0002), 5), 0.0004, 1.1); k.put(k.sat(k.dec(k.lp(k.white(0.8), slide(2400, 260, 0.2)), 0.05, 0.0006), 3), 0, 0.95); k.put(thud(k, 190, 46, 0.05, 3), 0, 1); yield;
    k.put(click(k, LATCH.map(([f, a, d]) => [f * 1.6, a, d])), 0.055, 0.09); k.wide(() => k.dec(k.lp(k.pink(2.6), slide(1700, 260, 1.6)), 0.4, 0.05), 0.04, 0.3); yield; k.echo([0.17, 0.33, 0.56, 0.86], 0.38, 1700); k.verb(2.1, 0.3, { damp: 1900, size: 1.4, pre: 0.03 });
  } },
  gun_cock: { dur: 0.7, lufs: -21, vary: 0.04, pan: 0.15, make(k) {
    const g: Mode[] = [[740, 0.6, 0.03], [1530, 1, 0.03], [2690, 0.9, 0.025], [4350, 0.6, 0.02], [6700, 0.3, 0.012]];
    k.put(click(k, g, 0.8), 0, 0.75); k.put(k.env(k.flutter(k.bp(k.white(0.09), [[0, 1900], [0.09, 3400]], 2.5), 160, 0.8), [[0, 0], [0.02, 1], [0.09, 0]]), 0.012, 0.22); k.put(click(k, g.map(([f, a, d]) => [f * 0.86, a, d * 1.3]), 0.9), 0.175, 1); k.put(thud(k, 260, 130, 0.014), 0.175, 0.5); k.put(click(k, g.map(([f, a, d]) => [f * 1.2, a, d])), 0.2, 0.3); k.put(k.env(k.bp(k.white(0.06), 2400, 2), [[0, 0], [0.05, 1], [0.06, 0]]), 0.12, 0.16);
  } },
  punch: { dur: 0.7, lufs: -16, takes: 2, vary: 0.06, make(k) {
    k.put(k.env(k.bp(k.pink(0.09), 900, 0.8), [[0, 0], [0.08, 1], [0.09, 0]]), 0, 0.12); const t = 0.08; k.put(burst(k, 0.009, 300, 2700), t, 0.8); k.put(k.sat(thud(k, 170, 58, 0.045, 2.5), 2), t, 1); k.put(burst(k, 0.03, 90, 700, 0.002), t + 0.004, 0.7); k.put(burst(k, 0.03, 1200, 4200, 0.01), t + 0.02, 0.1);
    k.put(k.voice({ dur: 0.24, f0: [[0, 150], [0.24, 88]], amp: [[0, 0], [0.015, 1], [0.08, 0.4], [0.24, 0]], breath: [[0, 0.8], [0.24, 0.3]], vow: [[0, 'uh'], [0.2, 'm']], rough: 0.5 }), t + 0.03, 0.26);
  } },
  body_fall: { dur: 1.7, lufs: -18, vary: 0.05, pan: 0.2, *make(k) {
    const hit = (t: number, g: number, f: number) => { k.put(thud(k, f, f * 0.45, 0.06, 2), t, g); k.put(burst(k, 0.03, 90, 900, 0.003), t, g * 0.95); k.put(burst(k, 0.01, 400, 2600), t, g * 0.34); };
    k.put(k.env(k.flutter(k.bp(k.white(0.9), 1900, 0.8), 26, 0.9), [[0, 0], [0.15, 1], [0.5, 0.5], [0.9, 0]]), 0, 0.11); hit(0.12, 0.6, 130); hit(0.33, 1, 105); hit(0.47, 0.42, 140); hit(0.6, 0.16, 190); yield;
    k.put(k.voice({ dur: 0.35, f0: 100, amp: [[0, 0], [0.02, 0.3], [0.35, 0]], breath: [[0, 1.4], [0.35, 0]], vow: [[0, 'uh'], [0.3, 'uh']] }), 0.34, 0.14);
  } },
  footsteps: { dur: 4, sr: 32000, stereo: true, lufs: -21.5, takes: 1, vary: 0.04, *make(k) { let t = 0.02; for (let i = 0; i < 6; i++) { step(k, 'tile', false, t, 0.7 + i * 0.06, (i % 2 ? 0.12 : -0.12) + (i - 3) * 0.08); t += k.r(0.51, 0.58); yield; } k.verb(1.5, 0.22, { damp: 3200 }); } },
  footsteps_run: { dur: 3.4, sr: 32000, stereo: true, lufs: -18, takes: 1, vary: 0.04, *make(k) { let t = 0.02; for (let i = 0; i < 10; i++) { step(k, 'concrete', true, t, 0.75 + i * 0.03, (i % 2 ? 0.14 : -0.14) + (i - 5) * 0.06); t += k.r(0.245, 0.285); if (i % 3 === 0) yield; } k.put(k.flutter(k.bp(k.pink(2.7), 1900, 0.8), 9, 0.9), 0, 0.03); k.verb(1.3, 0.2, { damp: 2800 }); } },
  collapse: { dur: 8, sr: 32000, stereo: true, lufs: -11.5, vary: 0.04, bus: 'dry', *make(k) {
    for (let i = 0; i < 7; i++) { const t = 0.05 + i * k.r(0.09, 0.17); k.put(burst(k, k.r(0.004, 0.02), 300, 9000), t, k.r(0.25, 0.7), k.r(-0.6, 0.6)); k.put(k.modes(0.2, [[k.r(140, 320), 1, 0.12], [k.r(400, 900), 0.6, 0.07]]), t, 0.4, k.r(-0.6, 0.6)); } yield;
    k.wide(() => k.sat(k.env(k.flutter(k.lp(k.brown(6.5), 170), 5, 0.7), [[0, 0], [0.7, 0.7], [1.4, 1], [2.6, 0.9], [6.5, 0]]), 2), 0.35, 0.95); yield;
    for (let i = 0; i < 9; i++) { const t = 0.8 + i * k.r(0.18, 0.32), p = k.r(-0.7, 0.7); k.put(thud(k, k.r(80, 120), k.r(28, 40), k.r(0.1, 0.24), 2.6), t, k.r(0.5, 1), p); k.put(burst(k, k.r(0.02, 0.07), 80, 1500), t, k.r(0.3, 0.6), p); } yield;
    for (let i = 0; i < 210; i++) { const t = 0.6 + k.rnd() ** 1.5 * 5.4; k.put(stone(k, k.r(0.5, 2.6)), t, k.r(0.04, 0.34) * (t > 4 ? 0.5 : 1), k.r(-1, 1)); if (i % 70 === 0) yield; }
    k.wide(() => k.env(k.flutter(k.hp(k.pink(6.5), 1400), 11, 0.6), [[0, 0], [0.9, 1], [2.4, 0.7], [6.5, 0]]), 0.5, 0.26); k.put(groan(k, 2.2, 210, 128), 0.4, 0.3, 0.3); yield; k.verb(2.4, 0.3, { damp: 1900, size: 1.3 });
  } },
  rubble: { dur: 3.4, sr: 32000, stereo: true, lufs: -19, takes: 2, vary: 0.07, pan: 0.3, *make(k) {
    for (let i = 0; i < 74; i++) k.put(stone(k, k.r(0.35, 1.8)), k.rnd() ** 1.7 * 2.6, k.r(0.06, 0.55), k.r(-0.7, 0.7)); yield; k.put(k.env(k.lp(k.brown(1.4), 180), [[0, 0], [0.1, 1], [1.4, 0]]), 0, 0.4); k.wide(() => k.env(k.flutter(k.hp(k.white(3), 2600), 15, 0.8), [[0, 0], [0.3, 1], [1, 0.4], [3, 0]]), 0.05, 0.06); k.verb(1, 0.12);
  } },
  ice_crack: { dur: 4.4, sr: 32000, stereo: true, lufs: -16.5, takes: 1, vary: 0.08, *make(k) {
    // Ice sheets carry high notes faster than low ones, so a crack arrives as a falling chirp.
    const chirp = (t: number, g: number, p: number) => { const d = k.r(0.09, 0.24), x = k.dec(k.tone(d * 3, Array.from({ length: 24 }, (_, i) => [d * 3 * (i / 23) ** 2, 190 + 6200 / (1 + 95 * (i / 23) ** 1.8)] as [number, number])), d * 0.75, 0.0008); k.put(x, t, g, p); k.put(burst(k, 0.005, 900, 13000), t, g * 0.7, p); };
    chirp(0, 1, -0.2); k.put(thud(k, 120, 44, 0.12, 2), 0, 0.8); for (let i = 0, t = 0.1; i < 7; i++) { t += k.r(0.07, 0.4); chirp(t, k.r(0.2, 0.7), k.r(-0.9, 0.9)); } yield; k.put(groan(k, 2.6, 112, 78), 0.2, 0.5); for (let i = 0; i < 30; i++) k.put(burst(k, k.r(0.001, 0.004), 2500, 14000), k.rnd() ** 1.4 * 2.4, k.r(0.05, 0.25), k.r(-0.9, 0.9)); yield; k.verb(3, 0.32, { damp: 5200, size: 1.5 });
  } },
  giant_door: { dur: 14, sr: 32000, stereo: true, lufs: -11, vary: 0.015, bus: 'dry', *make(k) {
    k.put(k.env(k.hp(k.white(0.9), 1500), [[0, 0], [0.02, 1], [0.9, 0]]), 0, 0.16, 0.4); k.put(thud(k, 90, 40, 0.08, 2), 0, 0.4); yield;
    for (const [t, p] of [[0.55, -0.5], [1.05, 0.45], [1.65, 0]] as const) { k.put(thud(k, 82, 29, 0.24, 3), t, 0.95, p * 0.4); k.put(k.modes(3, k.plate(k.r(40, 47), 46, 2.6, { slope: 0.1, max: 3800 })), t, 0.85, p); k.put(burst(k, 0.012, 200, 4000), t, 0.4, p); yield; }
    const d = 7; k.wide(() => k.sat(k.env(k.flutter(k.lp(k.brown(d), 105), 6, 0.55), [[0, 0], [1.2, 0.8], [5.8, 1], [d, 0]]), 2.4), 2.1, 0.8); yield;
    k.put(k.env(creak(k, d, [[0, 6], [1, 13], [3, 11], [5, 16], [d, 7]], BIGMETAL.map(([f, a, t]) => [f * 0.78, a ** 0.6, t * 1.3]), 0.35), [[0, 0], [0.8, 0.9], [6, 1], [d, 0]]), 2.1, 0.75, -0.3); yield; k.put(k.env(creak(k, d, [[0, 9], [2, 19], [4, 14], [d, 24]], BIGMETAL.map(([f, a, t]) => [f * 1.13, a ** 0.5, t]), 0.35), [[0, 0], [1.4, 1], [d, 0]]), 2.4, 0.6, 0.45); yield;
    k.put(groan(k, 3.4, 118, 90), 2.6, 0.6, 0.3); k.put(groan(k, 3.6, 171, 139), 4.2, 0.62, -0.5); k.put(groan(k, 2.8, 251, 212), 5.8, 0.46, 0.55); yield;
    k.wide(() => k.env(k.flutter(k.bp(k.pink(d), 700, 0.6), 13, 0.85), [[0, 0], [1, 1], [6, 0.8], [d, 0]]), 2.1, 0.2); k.put(k.env(k.lp(k.tone(d, [[0, 30], [1.5, 48], [5, 45], [d, 24]], 1, 0.03), 260), [[0, 0], [1, 1], [6, 1], [d, 0]]), 2, 0.3); yield;
    const e = 9.15; k.put(thud(k, 74, 23, 0.55, 3.2), e, 1.3); k.put(k.modes(4.4, k.plate(41, 54, 3.8, { slope: 0.12, max: 3400 })), e, 1.1); k.wide(() => k.dec(k.lp(k.brown(2.4), slide(900, 90, 1)), 0.3, 0.003), e, 0.9); yield; k.verb(5.2, 0.5, { damp: 1500, size: 1.7, pre: 0.04 });
  } },
} satisfies Record<string, Def>;
