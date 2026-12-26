// Seamless material that ambiences are layered from. Loop lengths differ, so the layers never line up the same way twice.
import type { Kit, Partial3 } from './dsp';
import type { Def, Make } from './defs';
import { click } from './sfx-hard';
import { hiss, speaker } from './sfx-machine';
import { crackle, drop, scream } from './sfx-living';

const K = 1024;
/** A smooth band of noise between lo and hi. */
const band = (lo: number, hi: number, tilt = 0, steep = 4) => (f: number): number => ((f / lo) ** 2 / (1 + (f / lo) ** 2) / (1 + (f / hi) ** steep)) * (f / 1000 + 0.02) ** tilt;
const hill = (f: number, c: number, w: number): number => Math.exp(-0.5 * ((f - c) / w) ** 2);
const loop = (n: number, sr: 48000 | 32000 | 24000, make: Make, stereo = false): Def => ({ dur: n / sr, sr, stereo, loop: true, lufs: -24, make });
function* mono(k: Kit, mag: ((f: number) => number) | null, parts: Partial3[] = []): Generator<void, Float32Array> { return (yield* k.spectral(k.n, mag, parts))[0]; }
/** Overtones of a steady machine tone. */
const comb = (f: number, amps: number[], bw = 0.3, r = 0.0008): Partial3[] => amps.map((a, i) => [f * (i + 1), a, bw + f * (i + 1) * r]);
/** Voices that run past the end are folded back over the start. */
function* babble(k: Kit, count: number, tense: number, rate: number): Generator<void> {
  for (let i = 0; i < count; i++) { const man = k.rnd() < 0.5, dist = k.rnd(), x = k.speech({ dur: k.dur + 0.8, f0: (man ? k.r(95, 145) : k.r(170, 240)) * (1 + tense * 0.5), size: man ? k.r(0.95, 1.05) : k.r(1.1, 1.25), rate: rate * k.r(0.85, 1.2), tense: tense * k.r(0.5, 1), lead: k.rnd() }); k.add(k.seam(k.lp(k.norm(x), 6000 / (1 + dist * 2.6)), k.n), 0, k.r(0.3, 0.8) * (1.1 - dist * 0.75), k.r(-1, 1)); yield; }
}

export const LOOPS = {
  // ---- air and rooms
  l_air: loop(256 * K, 32000, function* (k) { k.L.set(k.breathe(yield* mono(k, band(70, 900, -0.5, 3)), [1, 3], 0.2)); }),
  l_vent: loop(256 * K, 32000, function* (k) { k.L.set(k.breathe(yield* mono(k, (f) => band(180, 3600, -0.35, 4)(f) + 0.5 * hill(f, 640, 90) + 0.35 * hill(f, 1480, 160), comb(118, [0.1, 0.06, 0.05], 0.6)), [1, 2, 5], 0.16)); }),
  l_low: loop(128 * K, 24000, function* (k) { k.L.set(k.breathe(yield* mono(k, (f) => 1.4 * hill(f, 52, 24) + 0.5 * hill(f, 98, 40) + 0.12 * Math.exp(-f / 220)), [1, 2, 3], 0.4)); }),
  l_hum: loop(128 * K, 24000, function* (k) { k.L.set(k.breathe(yield* mono(k, (f) => 0.02 * Math.exp(-f / 900), comb(100, [1, 0.7, 0.42, 0.22, 0.16, 0.12, 0.05, 0.06], 0.18, 0.0003).concat([[50, 0.5, 0.2], [100.35, 0.5, 0.2], [200.6, 0.3, 0.2]])), [1, 3], 0.18)); }),
  l_lamp: loop(256 * K, 32000, function* (k) { const x = k.bp(k.tone(k.dur + 0.1, 100, 1), 2100, 0.5); k.norm(x); yield; let g = 1, y = 1, h = 0; for (let i = 0; i < x.length; i++) { if (h-- <= 0) { g = k.rnd() < 0.16 ? k.r(0, 0.25) : k.r(0.75, 1); h = k.sr * (g < 0.3 ? k.r(0.03, 0.14) : k.r(0.1, 1)); } y += (g - y) * 0.012; x[i] *= y; } k.L.set(k.seam(x, k.n)); }),
  // ---- the aircraft
  // Two engines that are never exactly in step: the slow beat you feel in the seat.
  l_engine: loop(256 * K, 24000, function* (k) { const [a, b] = yield* k.spectral(k.n, (f) => 1.1 * hill(f, 105, 60) + 0.6 * hill(f, 230, 120) + 0.2 * Math.exp(-f / 700), [...comb(84.3, [0.62, 0.42, 0.2, 0.12, 0.05], 0.12, 0.0004), ...comb(84.95, [0.55, 0.36, 0.18, 0.1, 0.05], 0.12, 0.0004), [1460, 0.022, 5], [1476, 0.018, 5], [2190, 0.01, 9]]); k.L.set(k.breathe(a, [1, 3], 0.14)); k.R!.set(k.breathe(b, [2, 3], 0.14)); }, true),
  l_avionics: loop(128 * K, 32000, function* (k) { k.L.set(k.breathe(yield* mono(k, (f) => 0.5 * band(300, 4200, -0.2)(f) + 0.4 * hill(f, 2100, 300), [[400, 0.16, 0.4], [800, 0.1, 0.5], [1200, 0.05, 0.6], [2400, 0.02, 1], [267, 0.1, 0.6]]), [1, 2], 0.12)); }),
  // ---- people
  l_crowd: loop(240 * K, 24000, function* (k) { yield* babble(k, 19, 0.15, 1); k.verb(1.3, 0.35, { damp: 2200, wrap: true }); }, true),
  l_panic: loop(240 * K, 24000, function* (k) { yield* babble(k, 13, 1, 1.35); for (let i = 0; i < 9; i++) { const x = k.lp(scream(k, k.rnd() < 0.4, k.r(0.6, 1.5)), k.r(1600, 4200)); k.wrap(k.L, x, k.rnd() * k.dur, k.r(0.1, 0.3)); k.wrap(k.R!, x, k.rnd() * k.dur, k.r(0.1, 0.3)); } yield; for (let i = 0; i < 70; i++) { const x = k.dec(k.lp(k.white(0.06), 900), 0.012), t = k.rnd() * k.dur; k.wrap(k.rnd() < 0.5 ? k.L : k.R!, k.norm(x), t, 0.2); } k.verb(1.5, 0.4, { damp: 2400, wrap: true }); }, true),
  l_talk: loop(192 * K, 24000, function* (k) { const x = k.speech({ dur: k.dur + 0.5, f0: 122, size: 1, rate: 1.05, tense: 0.2 }); yield; k.L.set(k.seam(speaker(k, x, 380, 2900, 2.4), k.n)); }),
  // ---- wind and water
  l_wind: loop(512 * K, 32000, function* (k) { const a = yield* mono(k, (f) => 1.5 * hill(f, 190, 90) + 0.4 * Math.exp(-f / 260)), b = yield* mono(k, (f) => hill(f, 430, 150) + 0.25 * hill(f, 900, 300)), c = yield* mono(k, band(1100, 4200, -0.3)); k.breathe(a, [2, 3, 5], 0.6); k.breathe(b, [2, 3, 7], 0.9); k.breathe(c, [3, 5, 11], 0.95); for (let i = 0; i < k.n; i++) k.L[i] = a[i] + b[i] * 1.1 + c[i] * 0.14; }),
  l_whistle: loop(256 * K, 24000, function* (k) { const v = [[612, 14, [1, 4]], [655, 10, [2, 5]], [917, 16, [3, 4]], [1230, 20, [2, 7]]] as const; for (const [f, w, c] of v) { const x = yield* mono(k, (q) => hill(q, f, w)); k.breathe(x, c, 1); k.breathe(x, [1, 3], 0.7); for (let i = 0; i < k.n; i++) k.L[i] += x[i]; } }),
  l_rain: loop(256 * K, 32000, function* (k) { const [a, b] = yield* k.spectral(k.n, (f) => band(700, 7000, -0.3)(f) + 0.5 * hill(f, 420, 200)); k.L.set(k.norm(a, 0.4)); k.R!.set(k.norm(b, 0.4)); for (let i = 0; i < 900; i++) { k.wrap(k.rnd() < 0.5 ? k.L : k.R!, k.norm(drop(k)), k.rnd() * k.dur, 0.03 + 0.32 * k.rnd() ** 3); if (i % 200 === 0) yield; } }, true),
  l_sea: loop(512 * K, 24000, function* (k) { const [a, b] = yield* k.spectral(k.n, (f) => 1.4 * hill(f, 120, 90) + 0.6 * Math.exp(-f / 420)), [c, d] = yield* k.spectral(k.n, band(900, 6000, -0.4)); for (const [x, y, o] of [[a, c, k.L], [b, d, k.R!]] as const) { const n = k.n; for (let i = 0; i < n; i++) { const p = (i / n) * 3, pp = p + (o === k.L ? 0 : 0.07), u = pp % 1, sw = u < 0.35 ? (u / 0.35) ** 2 : (1 - (u - 0.35) / 0.65) ** 1.7, late = (u + 0.88) % 1, fz = late < 0.3 ? (late / 0.3) ** 2 : (1 - (late - 0.3) / 0.7) ** 2.2, big = 0.65 + 0.35 * Math.sin((Math.floor(pp) % 3) * 2.4 + 1); o[i] = x[i] * (0.35 + 0.65 * sw * big) + y[i] * (0.03 + 0.2 * fz * big); } yield; } }, true),
  l_lap: loop(320 * K, 32000, function* (k) { for (let j = 0; j < 9; j++) { const t0 = (j / 9) * k.dur + k.r(0, 0.6), n = Math.round(k.r(5, 13)); for (let i = 0; i < n; i++) { const f = k.r(230, 780); k.wrap(k.L, k.norm(k.dec(k.tone(0.16, [[0, f], [0.16, f * k.r(1.2, 1.7)]]), k.r(0.012, 0.04), 0.006)), t0 + k.rnd() * 0.7, k.r(0.1, 0.6)); } k.wrap(k.L, k.norm(k.env(k.bp(k.pink(0.9), [[0, 420], [0.3, 900], [0.9, 380]], 1.1), [[0, 0], [0.25, 1], [0.9, 0]])), t0, 0.24); } }),
  // ---- machines
  l_gen: loop(192 * K, 32000, function* (k) { const beats = Math.round(k.dur * 24.6), per = k.dur / beats; for (let i = 0; i < beats; i++) { const x = k.norm(k.dec(k.lp(k.white(0.11), 420), 0.017, 0.002)), t = k.dec(k.tone(0.12, [[0, 86], [0.05, 47]]), 0.026, 0.002), c = click(k, [[930, 1, 0.022], [1720, 0.7, 0.016], [2900, 0.4, 0.01]], 0.2); const g = (i % 4 === 0 ? 1.1 : 0.85) * k.v(1, 0.16), at = i * per * 1 + k.r(0, 0.0016); k.wrap(k.L, x, at, 0.5 * g); k.wrap(k.L, t, at, 0.7 * g); k.wrap(k.L, c, at + 0.006, 0.09 * k.r(0.5, 1.4)); if (i % 60 === 0) yield; } const y = yield* tiled(k, (f) => 0.8 * hill(f, 240, 120) + 0.3 * band(500, 3000, -0.4)(f), [[196.8, 0.3, 0.8], [588, 0.09, 2], [1312, 0.03, 4]]); for (let i = 0; i < k.n; i++) k.L[i] += y[i] * 0.55; }),
  l_fans: loop(256 * K, 32000, function* (k) { k.L.set(k.breathe(yield* mono(k, (f) => 0.8 * band(240, 2600, -0.5)(f) + 0.3 * hill(f, 720, 120), [...comb(123.4, [0.34, 0.2, 0.16, 0.08, 0.04], 0.5), [124.6, 0.22, 0.5], [2466, 0.018, 3], [7350, 0.005, 4]]), [1, 2], 0.12)); }),
  l_plant: loop(256 * K, 24000, function* (k) { k.L.set(k.breathe(yield* mono(k, (f) => 1.1 * hill(f, 74, 26) + 0.55 * hill(f, 190, 80) + 0.25 * Math.exp(-f / 600), [...comb(49.2, [0.5, 0.35, 0.26, 0.1, 0.08], 0.3), [331, 0.05, 1.5], [662, 0.025, 2]]), [1, 2, 7], 0.3)); }),
  // ---- fire and light
  l_fire: loop(256 * K, 32000, function* (k) { const a = yield* mono(k, (f) => 1.3 * hill(f, 110, 70) + 0.5 * Math.exp(-f / 350)); k.breathe(a, [23, 37, 53, 71], 0.65); k.breathe(a, [2, 5], 0.3); k.norm(a, 0.4); for (let i = 0; i < k.n; i++) k.L[i] = a[i]; for (let i = 0; i < 230; i++) { const g = k.rnd() ** 4, t = k.rnd() * k.dur; k.wrap(k.L, crackle(k, 1), t, 0.05 + g * 0.8); if (g > 0.4) for (let j = 0; j < 5; j++) k.wrap(k.L, crackle(k, 1), t + k.r(0.01, 0.14), 0.12 * k.rnd()); if (i % 60 === 0) yield; } }),
  l_sizzle: loop(128 * K, 32000, function* (k) { const [a, b] = yield* k.spectral(k.n, (f) => hill(f, 6200, 2200) + 0.3 * hill(f, 3000, 700)); k.breathe(a, [97, 131, 163], 0.8); k.breathe(b, [89, 127, 171], 0.8); k.L.set(k.norm(a, 0.4)); k.R!.set(k.norm(b, 0.4)); for (let i = 0; i < 420; i++) { const x = crackle(k, 1); k.wrap(k.rnd() < 0.5 ? k.L : k.R!, k.hp(k.norm(x), 1800), k.rnd() * k.dur, 0.7 * k.rnd() ** 3); } }, true),
  l_sun: loop(128 * K, 24000, function* (k) { const p: Partial3[] = []; for (const [f, g] of [[73.4, 1], [74.1, 0.9], [110, 0.8], [146.8, 0.6], [155.6, 0.6], [156.9, 0.4], [233.1, 0.4], [311, 0.26], [329, 0.2], [466, 0.12], [1864, 0.028], [2489, 0.024], [2637, 0.022], [3729, 0.016]]) p.push([f, g, 0.4 + f * 0.0014]); const [a, b] = yield* k.spectral(k.n, (f) => 0.05 * hill(f, 4000, 2000), p); k.L.set(k.breathe(a, [13, 17, 29], 0.45)); k.R!.set(k.breathe(b, [11, 19, 31], 0.45)); }, true),
  // A ghost of singing in a hall where nobody is left. Built on D, A and E, like the end of the theme.
  l_ghost: loop(256 * K, 24000, function* (k) { const p: Partial3[] = []; for (const [f, g] of [[146.8, 1], [220, 0.7], [329.6, 0.45], [440, 0.2], [73.4, 0.6]]) for (let n = 1; n < 9; n++) { const q = f * n; p.push([q, (g / n) * (0.1 + hill(q, 480, 150) + 0.5 * hill(q, 820, 160) + 0.06 * hill(q, 2500, 300)), q * 0.018]); } const [a, b] = yield* k.spectral(k.n, (f) => 0.35 * hill(f, 500, 300), p); k.L.set(k.breathe(a, [1, 2], 0.85)); k.R!.set(k.breathe(b, [1, 3], 0.85)); }, true),
  l_static: loop(192 * K, 32000, function* (k) { const x = hiss(k, k.dur + 0.3, 0.8); yield; k.L.set(k.seam(x, k.n)); }),
} satisfies Record<string, Def>;
/** FFT lengths must be a power of two; for other loop lengths, repeat a shorter seamless take. */
function* tiled(k: Kit, mag: (f: number) => number, parts: Partial3[] = []): Generator<void, Float32Array> { const n = 64 * K, [a] = yield* k.spectral(n, mag, parts), out = new Float32Array(k.n); for (let i = 0; i < k.n; i++) out[i] = a[i % n]; return out; }
