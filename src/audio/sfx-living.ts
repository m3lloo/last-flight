// People, animals, small things in the hand, and the weather.
import type { Kit, Mode, Vowel } from './dsp';
import { slide } from './dsp';
import type { Def } from './defs';
import { burst, click, creak, HINGE, step, thud } from './sfx-hard';
import { beep, hiss } from './sfx-machine';

type P = [number, number][];
/** A scream: rises, breaks, wavers, falls. */
export function scream(k: Kit, male: boolean, d: number): Float32Array {
  const f = male ? k.r(300, 470) : k.r(560, 980), a = k.r(0.06, 0.2), f0: P = [[0, f * 0.62], [a, f * k.r(1, 1.2)]];
  for (let t = a + 0.08; t < d - 0.1; t += 0.08) f0.push([t, f * k.r(0.96, 1.1) * (1 - 0.18 * (t / d))]); f0.push([d, f * 0.55]);
  return k.norm(k.hp(k.voice({ dur: d, f0, amp: [[0, 0], [a, 1], [d * 0.7, 0.85], [d, 0]], breath: [[0, 0.1], [a, 0.5], [d, 0.4]], vow: [[0, 'uh'], [a, k.pick<Vowel>(['a', 'ae', 'ae', 'e'])], [d, 'a']], size: male ? 1.02 : k.r(1.14, 1.28), rough: k.r(0.25, 0.7), jitter: 0.03, tilt: 9000, bw: 1.3, air: 17 }), 220));
}
/** Air pulled in through an open mouth. */
export const inhale = (k: Kit, d: number, size: number, voiced = 0): Float32Array => k.hp(k.voice({ dur: d, f0: [[0, 260], [d, 420]], amp: voiced ? [[0, 0], [d * 0.3, voiced], [d, 0]] : 0, breath: [[0, 0], [d * 0.25, 1], [d * 0.75, 0.9], [d, 0]], vow: [[0, 'u'], [d * 0.4, 'er'], [d, 'a']], size, bw: 1.6, air: 15 }), 380);
const exhale = (k: Kit, d: number, size: number, voiced = 0): Float32Array => k.hp(k.voice({ dur: d, f0: [[0, 170 * size], [d, 120 * size]], amp: voiced ? [[0, 0], [0.04, voiced], [d, 0]] : 0, breath: [[0, 0], [d * 0.15, 1], [d * 0.5, 0.55], [d, 0]], vow: [[0, 'a'], [d * 0.6, 'uh'], [d, 'u']], size, bw: 1.9, rough: 0.2, air: 11 }), 240);
const far = (k: Kit, x: Float32Array, dist: number): Float32Array => k.lp(k.norm(x), 7000 / (1 + dist * 2.4));
/** A thin human whistle with breath around it. */
const fweet = (k: Kit, d: number, f: P): Float32Array => { const x = k.tone(d, f, 0, 0.006), n = k.bp(k.white(d), f, 9); k.norm(n); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.8 + n[i] * 0.34; return k.env(x, [[0, 0], [0.02, 1], [d - 0.05, 0.9], [d, 0]]); };
export const crackle = (k: Kit, g: number): Float32Array => { const x = burst(k, k.r(0.0008, 0.004), k.r(500, 2500), 12000); if (k.rnd() < 0.25) { const y = k.modes(0.05, [[k.r(500, 1700), 1, 0.02]]); for (let i = 0; i < x.length; i++) x[i] += (y[i] ?? 0) * 0.8; } for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
export const drop = (k: Kit): Float32Array => { const f = k.r(700, 2600); return k.rnd() < 0.5 ? k.dec(k.tone(0.04, [[0, f], [0.04, f * 1.6]]), k.r(0.003, 0.009), 0.001) : burst(k, k.r(0.001, 0.004), 1200, 11000); };

export const LIVING = {
  // ---- crowds
  crowd_scream: { dur: 5.2, sr: 32000, stereo: true, lufs: -13.5, takes: 2, vary: 0.04, bus: 'dry', *make(k) {
    for (let i = 0; i < 21; i++) { const d = k.r(0.7, 2.4), dist = k.rnd(); k.add(far(k, scream(k, k.rnd() < 0.36, d), dist), (i < 11 ? k.rnd() ** 1.6 * 0.7 : 0.5 + k.rnd() * 1.7), k.r(0.22, 0.6) * (1 - dist * 0.55), k.r(-0.95, 0.95)); if (i % 3 === 2) yield; }
    for (let i = 0; i < 6; i++) { k.add(far(k, k.speech({ dur: 2.8, f0: k.r(190, 330), size: k.r(1, 1.2), rate: 1.5, tense: 1 }), k.rnd()), 0.2 + k.rnd() * 0.5, 0.26, k.r(-0.9, 0.9)); yield; } let t = 0.5; for (let i = 0; i < 16; i++) { step(k, 'tile', true, t, 0.16, k.r(-0.8, 0.8)); t += k.r(0.05, 0.2); } yield; k.verb(1.9, 0.42, { damp: 2700, size: 1.2 });
  } },
  crowd_gasp: { dur: 2.2, sr: 32000, stereo: true, lufs: -19, takes: 2, vary: 0.05, bus: 'dry', *make(k) {
    for (let i = 0; i < 20; i++) k.add(far(k, inhale(k, k.r(0.24, 0.46), k.r(0.98, 1.3), k.rnd() < 0.25 ? 0.4 : 0), k.rnd() * 0.7), 0.03 + k.rnd() ** 1.5 * 0.28, k.r(0.25, 0.7), k.r(-0.95, 0.95)); yield;
    for (let i = 0; i < 6; i++) { const f = k.r(190, 360), d = k.r(0.25, 0.5); k.add(far(k, k.voice({ dur: d, f0: [[0, f * 1.15], [d, f * 0.75]], amp: [[0, 0], [0.04, 1], [d, 0]], breath: 0.4, vow: [[0, k.pick<Vowel>(['o', 'a', 'uh'])], [d, 'uh']], size: k.r(1, 1.2) }), 0.4), 0.3 + k.rnd() * 0.4, k.r(0.1, 0.3), k.r(-0.9, 0.9)); } yield; k.verb(1.3, 0.3, { damp: 3200 });
  } },
  crowd_murmur: { dur: 6, sr: 24000, stereo: true, lufs: -23, takes: 1, vary: 0.05, bus: 'dry', *make(k) {
    for (let i = 0; i < 17; i++) { const man = k.rnd() < 0.5, dist = 0.3 + k.rnd() * 0.7; k.add(k.env(far(k, k.speech({ dur: 5.6, f0: man ? k.r(95, 140) : k.r(170, 235), size: man ? k.r(0.95, 1.05) : k.r(1.12, 1.22), rate: k.r(0.85, 1.2), lead: k.rnd() * 1.2, tense: k.r(0, 0.4) }), dist), [[0, 0], [0.7, 1], [4.2, 1], [5.6, 0]]), 0, k.r(0.25, 0.7) * (1.15 - dist * 0.7), k.r(-1, 1)); if (i % 2) yield; } k.verb(1.8, 0.45, { damp: 2100, size: 1.2 });
  } },
  // ---- one person
  gasp: { dur: 0.75, lufs: -21, takes: 3, vary: 0.05, make(k) { k.put(inhale(k, 0.4, 1.12, 0.3), 0, 1); k.put(burst(k, 0.006, 900, 5000), 0.395, 0.07); } },
  cough: { dur: 1.5, lufs: -20, takes: 2, vary: 0.05, make(k) { for (const [t, g] of [[0, 1], [0.34, 0.75], [0.78, 0.45]] as const) { const d = 0.3; k.put(burst(k, 0.008, 250, 5000), t, 0.5 * g); k.put(k.voice({ dur: d, f0: [[0, 175], [0.08, 150], [d, 95]], amp: [[0, 0], [0.006, 1], [0.06, 0.35], [0.17, 0.5], [d, 0]], breath: [[0, 2.6], [0.05, 1.6], [0.2, 0.9], [d, 0]], vow: [[0, 'uh'], [0.1, 'a'], [d, 'er']], rough: 0.75, size: 1.02, bw: 1.6, tilt: 5000, air: 13 }), t + 0.004, g); } k.put(inhale(k, 0.24, 1.02), 1.12, 0.13); } },
  crying: { dur: 4.6, lufs: -24, takes: 2, vary: 0.03, pan: 0.15, *make(k) {
    let t = 0.03; for (let j = 0; j < 2; j++) { const n = j ? 5 : 4; let f = k.r(330, 380); for (let i = 0; i < n; i++) { const d = i === n - 1 ? 0.52 : k.r(0.13, 0.2); k.put(k.voice({ dur: d, f0: [[0, f * 0.92], [d * 0.3, f * 1.06], [d, f * (i === n - 1 ? 0.7 : 0.88)]], amp: [[0, 0], [d * 0.2, 0.8], [d * 0.6, 0.55], [d, 0]], breath: [[0, 1.3], [d * 0.3, 0.7], [d, 1]], vow: [[0, 'uh'], [d, i % 2 ? 'er' : 'u']], size: 1.16, rough: 0.12, jitter: 0.025, tilt: 2200, air: 11 }), t, k.r(0.55, 0.9)); f *= 0.93; t += d + k.r(0.03, 0.08); } yield; k.put(inhale(k, 0.36, 1.17, 0.12), t + 0.12, 0.4); k.put(inhale(k, 0.13, 1.17, 0.12), t + 0.52, 0.28); t += 0.85; }
  } },
  whisper: { dur: 3, sr: 32000, stereo: true, lufs: -26, takes: 2, vary: 0.04, pan: 0.5, *make(k) { k.put(k.hp(k.speech({ dur: 2.7, f0: 150, size: k.r(1, 1.16), whisper: true, rate: 1.05, lead: 0.05 }), 350), 0, 1, -0.25); yield; k.put(k.hp(k.speech({ dur: 2.2, f0: 150, size: 1.12, whisper: true, rate: 1.2, lead: 0.4 }), 500), 0.3, 0.3, 0.6); } },
  heartbeat: { dur: 2.1, sr: 24000, lufs: -18, vary: 0.02, make(k) { for (const t of [0.02, 0.98]) { k.put(lub(k), t, 1); k.put(dub(k), t + 0.31, 0.62); } } },
  breath_fast: { dur: 3.6, lufs: -24, takes: 2, vary: 0.04, *make(k) { let t = 0.02; for (let i = 0; i < 5; i++) { k.put(inhale(k, 0.27, 1.05, i === 2 ? 0.1 : 0), t, 0.62); t += 0.3; k.put(exhale(k, 0.34, 1.05, i % 2 ? 0.16 : 0.07), t, 0.8); t += k.r(0.35, 0.4); yield; } } },
  whistle: { dur: 2.6, sr: 32000, stereo: true, lufs: -20, vary: 0.02, pan: 0.4, make(k) { k.put(fweet(k, 0.36, [[0, 1250], [0.1, 1420], [0.36, 2150]]), 0, 0.9); k.put(fweet(k, 0.62, [[0, 2080], [0.12, 1760], [0.45, 1420], [0.62, 1300]]), 0.43, 1); k.echo([0.24, 0.51], 0.28, 2600); k.verb(1.8, 0.22, { damp: 2600, size: 1.3 }); } },
  // ---- animals
  dog: { dur: 3, sr: 32000, stereo: true, lufs: -19, takes: 1, vary: 0.05, pan: 0.5, *make(k) {
    for (const [t, g] of [[0, 0.8], [0.36, 1], [1.05, 0.9]] as const) { const d = 0.25; k.put(k.lp(k.sat(k.norm(k.voice({ dur: d, f0: [[0, 210], [0.04, 420], [0.12, 330], [d, 170]], amp: [[0, 0], [0.012, 1], [0.1, 0.8], [d, 0]], breath: [[0, 1.6], [d, 0.6]], vow: [[0, 'o'], [0.06, 'a'], [d, 'u']], size: 0.82, rough: 0.85, jitter: 0.05, tilt: 6000, bw: 1.5 })), 3), 4200), t, g); k.put(thud(k, 200, 110, 0.03), t, 0.2 * g); yield; }
    k.put(k.voice({ dur: 0.6, f0: [[0, 78], [0.6, 70]], amp: [[0, 0], [0.1, 1], [0.6, 0]], breath: 0.5, vow: [[0, 'o'], [0.6, 'er']], size: 0.8, rough: 1 }), 0.62, 0.16); k.echo([0.27, 0.55], 0.26, 1500); k.verb(1.7, 0.2, { damp: 1800, size: 1.3 });
  } },
  gull: { dur: 3.4, sr: 32000, stereo: true, lufs: -23, takes: 1, vary: 0.05, pan: 0.6, *make(k) {
    let t = 0; for (let i = 0; i < 5; i++) { const d = i < 2 ? 0.44 : 0.24, f = k.r(860, 960) * (1 - i * 0.03), s = k.hp(k.sat(k.norm(k.voice({ dur: d, f0: [[0, f * 0.8], [d * 0.25, f * 1.45], [d * 0.6, f * 1.25], [d, f * 0.72]], amp: [[0, 0], [0.03, 1], [d * 0.7, 0.8], [d, 0]], breath: 0.5, vow: [[0, 'i'], [d * 0.3, 'ae'], [d, 'a']], size: 1.7, rough: 0.35, jitter: 0.02, tilt: 9000 })), 1.8), 600); k.put(s, t, 1 - i * 0.13, -0.3 + i * 0.12); t += d + k.r(0.04, 0.13); } yield; k.echo([0.33], 0.2, 2200); k.verb(1.6, 0.25, { damp: 2600, size: 1.4 });
  } },
  // ---- in the hand
  paper: { dur: 1.1, lufs: -27, takes: 3, vary: 0.08, pan: 0.15, make(k) { for (let i = 0; i < 70; i++) { const t = k.rnd() * 0.85, e = Math.sin(Math.PI * (t / 0.85)) ** 0.6 * (0.4 + 0.6 * Math.abs(Math.sin(t * 9))); k.put(k.dec(k.bp(k.white(0.02), k.r(1700, 7500), 1.4), k.r(0.0015, 0.007)), t, k.r(0.05, 0.6) * e); } k.put(k.env(k.flutter(k.bp(k.white(0.8), [[0, 2600], [0.4, 4200], [0.8, 3000]], 0.9), 38, 0.9), [[0, 0], [0.15, 1], [0.8, 0]]), 0, 0.22); } },
  pickup: { dur: 0.6, lufs: -26, takes: 3, vary: 0.07, pan: 0.1, make(k) { k.put(k.env(k.flutter(k.bp(k.white(0.26), 1500, 0.8), 45, 0.8), [[0, 0], [0.05, 1], [0.26, 0]]), 0, 0.3); k.put(k.modes(0.12, [[240, 1, 0.05], [520, 0.7, 0.04], [1180, 0.4, 0.025]]), 0.11, 0.9); k.put(burst(k, 0.004, 500, 5000), 0.11, 0.3); k.put(click(k, [[1900, 1, 0.03], [3400, 0.5, 0.02]], 0.3), 0.19, 0.16); } },
  zip_bag: { dur: 1.2, lufs: -25, takes: 2, vary: 0.05, pan: 0.15, make(k) { k.put(k.env(k.ring(k.pulses(0.62, [[0, 90], [0.15, 190], [0.45, 330], [0.62, 240]], 0.06, 0.5), [[1900, 1, 0.006], [3300, 0.9, 0.005], [5600, 0.7, 0.004], [820, 0.35, 0.01]]), [[0, 0], [0.05, 0.6], [0.45, 1], [0.62, 0]]), 0.03, 0.8); k.put(k.env(k.bp(k.white(0.62), [[0, 1900], [0.62, 3900]], 1), [[0, 0], [0.4, 1], [0.62, 0]]), 0.03, 0.22); k.put(click(k, [[2300, 1, 0.03], [4100, 0.7, 0.02]], 0.5), 0.66, 0.4); k.put(k.env(k.flutter(k.bp(k.white(0.4), 1000, 0.7), 30, 0.9), [[0, 0], [0.1, 1], [0.4, 0]]), 0.6, 0.16); } },
  keys: { dur: 1.3, lufs: -25, takes: 3, vary: 0.06, pan: 0.2, make(k) { const F = Array.from({ length: 5 }, () => k.r(2500, 5200)); for (let i = 0; i < 26; i++) { const f = k.v(k.pick(F), 0.02); k.put(k.modes(0.3, [[f, 1, k.r(0.05, 0.2)], [f * 1.53, 0.7, 0.1], [f * 2.31, 0.4, 0.06]] as Mode[]), (k.rnd() < 0.5 ? 0 : 0.36) + k.rnd() ** 1.4 * 0.38, k.r(0.1, 0.75)); } k.put(burst(k, 0.02, 500, 2600, 0.01), 0, 0.1); } },
  // ---- weather and nature
  wind_gust: { dur: 6.5, sr: 32000, stereo: true, lufs: -20, takes: 1, vary: 0.08, *make(k) {
    const e: P = [[0, 0], [1.1, 0.5], [2.1, 1], [2.9, 0.7], [3.6, 0.95], [6.5, 0]]; k.wide(() => k.env(k.flutter(k.bp(k.pink(6.5), [[0, 210], [2.1, 640], [2.9, 430], [3.6, 590], [6.5, 190]], 0.9), 5, 0.4), e), 0, 1); yield;
    k.wide(() => k.env(k.bp(k.white(6.5), [[0, 540], [1.1, 760], [2.1, 1130], [2.9, 850], [3.6, 1060], [6.5, 520]], 22), e), 0, 0.2); k.put(k.env(k.lp(k.brown(6.5), 110), e), 0, 0.5); k.wide(() => k.env(k.flutter(k.hp(k.pink(6.5), 2600), 9, 0.6), e), 0, 0.1);
  } },
  thunder: { dur: 10, sr: 32000, stereo: true, lufs: -13, takes: 1, vary: 0.08, bus: 'dry', *make(k) {
    for (let i = 0; i < 15; i++) { const t = k.rnd() ** 1.3 * 0.42; k.put(k.sat(k.dec(k.lp(k.white(0.3), k.r(1800, 9000)), k.r(0.008, 0.04), 0.0005), 3), t, k.r(0.2, 0.75), k.r(-0.7, 0.7)); } yield; k.wide(() => k.sat(k.dec(k.lp(k.white(2.2), slide(3000, 140, 1)), 0.28, 0.01), 2.5), 0.1, 0.9); k.put(thud(k, 72, 26, 0.4, 2.6), 0.3, 0.9); yield;
    let t = 0.7; for (let i = 0; i < 13; i++) { const d = k.r(0.3, 0.95), x = k.dec(k.lp(k.brown(d * 5), k.r(90, 380) * (1 - i * 0.045)), d, k.r(0.05, 0.22)); k.put(x, t, k.r(0.4, 0.95) * 0.9 ** i, k.r(-0.95, 0.95)); t += k.r(0.18, 0.62); if (i % 4 === 3) yield; } k.verb(4.4, 0.45, { damp: 900, size: 1.8 });
  } },
  rain_burst: { dur: 6.4, sr: 32000, stereo: true, lufs: -21, vary: 0.05, *make(k) { const e: P = [[0, 0], [0.7, 0.8], [1.6, 1], [4, 0.75], [6.4, 0]]; k.wide(() => k.env(k.flutter(k.hp(k.pink(6.4), 900), 14, 0.35), e), 0, 0.6); yield; k.wide(() => k.env(k.flutter(k.bp(k.pink(6.4), 330, 0.6), 8, 0.4), e), 0, 0.34); yield; for (let i = 0; i < 520; i++) { const t = k.rnd() ** 0.85 * 5.6; k.put(drop(k), t, k.r(0.04, 0.34) * Math.min(1, t / 0.8) * (t > 4 ? (6.4 - t) / 2.4 : 1), k.r(-1, 1)); if (i % 130 === 0) yield; } } },
  wave: { dur: 9, sr: 32000, stereo: true, lufs: -19, takes: 1, vary: 0.06, *make(k) {
    k.wide(() => k.env(k.lp(k.brown(5), [[0, 120], [2.3, 480], [5, 130]]), [[0, 0], [1.6, 0.6], [2.4, 1], [5, 0]]), 0, 0.85); yield; k.wide(() => k.env(k.flutter(k.lp(k.white(4), [[0, 700], [0.35, 5600], [4, 900]]), 9, 0.4), [[0, 0], [0.35, 1], [0.9, 0.6], [4, 0]]), 2, 0.6); yield;
    k.wide(() => k.env(k.flutter(k.hp(k.white(5.4), 2600), 7, 0.5), [[0, 0], [0.8, 1], [2.2, 0.5], [5.4, 0]]), 3, 0.17); for (let i = 0; i < 130; i++) k.put(k.rnd() < 0.5 ? drop(k) : k.modes(0.05, [[k.r(700, 1900), 1, 0.02]]), 3.4 + k.rnd() ** 1.3 * 4.2, k.r(0.01, 0.09), k.r(-1, 1)); k.put(thud(k, 72, 36, 0.2, 2), 2.25, 0.4);
  } },
  fire_whoosh: { dur: 3.6, stereo: true, lufs: -16, vary: 0.05, *make(k) { const e: P = [[0, 0], [0.09, 1], [0.35, 0.7], [1.1, 0.4], [3.4, 0]]; k.wide(() => k.sat(k.norm(k.env(k.flutter(k.bp(k.pink(3.4), [[0, 130], [0.12, 850], [0.5, 480], [3.4, 230]], 0.6), 15, 0.45), e)), 1.7), 0, 1); yield; k.put(thud(k, 88, 38, 0.13, 2.2), 0.05, 0.7); k.wide(() => k.env(k.flutter(k.hp(k.white(2.6), 2200), 21, 0.8), [[0, 0], [0.1, 1], [2.6, 0]]), 0.02, 0.17); yield; for (let i = 0; i < 46; i++) k.put(crackle(k, 1), 0.25 + k.rnd() ** 1.2 * 2.9, k.r(0.04, 0.4), k.r(-0.7, 0.7)); } },
  // ---- the enemy
  // Light that kills: a rising glass shimmer, a hiss like a hot pan, a voice pulled backwards, then nothing but a ringing ear.
  sun_burn: { dur: 6, stereo: true, lufs: -12.5, takes: 1, vary: 0.02, bus: 'dry', *make(k) {
    const c = 2.35, up: P = [[0, 0], [0.5, 0.12], [1.4, 0.45], [c - 0.02, 1], [c, 0]];
    for (let i = 0; i < 15; i++) { const f = 1650 * 2 ** (k.rnd() * 1.9); k.put(k.env(k.flutter(k.tone(c, [[0, f], [c * 0.6, f * 1.03], [c, f * k.r(1.09, 1.2)]], 0, 0.01), 7 + i, 0.8), up), 0, 0.1, k.r(-0.95, 0.95)); } yield;
    for (const f of [220, 233.1, 311.1, 329.6, 466.2]) k.put(k.env(k.lp(k.tone(c, [[0, f], [c * 0.5, f * 1.01], [c, f * 1.13]], 1, 0.012), [[0, 400], [c, 4200]]), up), 0, 0.15, k.r(-0.7, 0.7)); yield;
    for (let i = 0; i < 330; i++) { const u = k.rnd() ** 0.55; k.put(burst(k, k.r(0.0008, 0.0035), 2600, 15000), u * (c - 0.02), 0.04 + 0.3 * u * k.rnd(), k.r(-1, 1)); if (i % 110 === 0) yield; }
    k.wide(() => k.env(k.flutter(k.bp(k.white(c), [[0, 2600], [c, 7400]], 0.8), 31, 0.75), up), 0, 0.42); yield; for (const [m, p] of [[false, -0.4], [false, 0.45], [true, 0]] as const) k.put(k.env(k.rev(k.hp(scream(k, m, 1.7), 500)), [[0, 0], [1.2, 0.5], [1.69, 1], [1.7, 0]]), c - 1.7, 0.2, p); yield;
    k.put(k.env(k.tone(c, [[0, 34], [c, 62]]), up), 0, 0.55); k.put(k.sat(k.dec(k.lp(k.white(0.6), slide(9000, 200, 0.25)), 0.05, 0.0006), 3), c, 0.75); k.put(thud(k, 96, 25, 0.4, 3), c, 1.05); const r0 = c + 0.05; k.put(k.env(k.tone(3.4, 3720), [[0, 0], [0.05, 1], [1.2, 0.5], [3.4, 0]]), r0, 0.075, -0.3); k.put(k.env(k.tone(3.4, 3731), [[0, 0], [0.05, 1], [3.4, 0]]), r0, 0.05, 0.3); k.wide(() => k.env(k.flutter(k.hp(k.white(2.6), 5200), 20, 0.9), [[0, 0], [0.05, 1], [0.6, 0.3], [2.6, 0]]), r0, 0.05); yield; k.verb(2.6, 0.2, { damp: 5000, size: 1.3 });
  } },
  sun_hum: { dur: 7.5, sr: 32000, stereo: true, lufs: -19.5, vary: 0.02, bus: 'dry', *make(k) {
    const e: P = [[0, 0], [2.6, 0.8], [4.2, 1], [7.4, 0]]; for (const [f, g, p] of [[73.4, 1, 0], [73.9, 0.9, 0.4], [110.2, 0.8, -0.5], [146.9, 0.6, 0.5], [155.6, 0.5, -0.3], [233.1, 0.4, 0.7], [311.4, 0.22, -0.7], [467, 0.14, 0.6]] as const) k.put(k.env(k.flutter(k.sat(k.tone(7.4, [[0, f * 0.985], [4.2, f], [7.4, f * 1.012]], 0, 0.004), 1.8), k.r(1.5, 4), 0.45), e), 0, g * 0.3, p); yield;
    for (let i = 0; i < 9; i++) { const f = 1900 * 2 ** (k.rnd() * 1.7); k.put(k.env(k.flutter(k.tone(7.4, f, 0, 0.004), 3 + i, 0.95), e), 0, 0.03, k.r(-1, 1)); } k.wide(() => k.env(k.flutter(k.bp(k.white(7.4), [[0, 2500], [4.2, 5600], [7.4, 3000]], 1.2), 6, 0.7), e), 0, 0.07); yield; k.verb(3, 0.3, { damp: 4200, size: 1.4 });
  } },
  // ---- only heard inside ambiences
  a_pa: { dur: 8, sr: 24000, stereo: true, lufs: -24, takes: 2, vary: 0.01, bus: 'dry', *make(k) { for (const [t, f] of [[0, 698], [0.45, 587]] as const) k.put(k.dec(beep(k, f, 1.6), 0.5), t, 0.3); const x = k.speech({ dur: 5, f0: 196, size: 1.16, rate: 0.92, lead: 0.1 }); yield; k.lp(k.hp(k.sat(k.norm(x), 1.8), 480), 3400); k.put(x, 1.35, 0.85); yield; k.echo([0.13, 0.27], 0.4, 2200); k.verb(3, 0.7, { damp: 1800, size: 1.6, dry: 0.5 }); } },
  // A suitcase on small hard wheels crosses the hall, tile joint by tile joint.
  a_trolley: { dur: 7, sr: 24000, stereo: true, lufs: -30, takes: 2, vary: 0.1, *make(k) {
    const d = 6.6, side = k.rnd() < 0.5 ? 1 : -1, pan = (t: number) => side * (1.5 * (t / d) - 0.75), e = (t: number) => Math.sin(Math.PI * Math.min(1, t / d)) ** 1.4;
    const roll = k.env(k.flutter(k.bp(k.pink(d), 620, 0.7), 17, 0.6), Array.from({ length: 23 }, (_, i) => [(i / 22) * d, e((i / 22) * d)] as [number, number])); k.norm(roll);
    for (let i = 0; i < roll.length; i++) { const a = ((pan(i / k.sr) + 1) * Math.PI) / 4; k.L[i] += roll[i] * Math.cos(a) * 0.5; k.R![i] += roll[i] * Math.sin(a) * 0.5; } yield;
    const gap = k.r(0.27, 0.33); for (let t = 0.1; t < d; t += k.v(gap, 0.05)) for (const [o, g] of [[0, 1], [0.045, 0.7]] as const) { k.put(k.modes(0.09, [[k.v(380, 0.06), 1, 0.04], [k.v(910, 0.06), 0.8, 0.03], [k.v(1900, 0.06), 0.4, 0.015]]), t + o, e(t) * g * k.r(0.3, 0.6), pan(t)); k.put(burst(k, 0.003, 500, 4000), t + o, e(t) * 0.2 * g, pan(t)); }
    k.verb(1.8, 0.35, { damp: 2200, size: 1.2 });
  } },
  a_jet: { dur: 15, sr: 24000, stereo: true, lufs: -25, takes: 1, vary: 0.08, bus: 'dry', *make(k) { const e: P = [[0, 0], [4, 0.5], [6.4, 1], [9, 0.5], [15, 0]]; k.wide(() => k.env(k.flutter(k.lp(k.pink(15), [[0, 160], [6.4, 1100], [9, 420], [15, 110]]), 6, 0.35), e), 0, 1); yield; k.put(k.env(k.bp(k.tone(15, [[0, 330], [5.6, 320], [7.4, 262], [15, 250]], 1, 0.004), 600, 1), e), 0, 0.09); } },
  a_pipe: { dur: 3.4, sr: 24000, stereo: true, lufs: -25, takes: 3, vary: 0.12, pan: 0.6, make(k) { const f = k.r(170, 260); let t = 0; for (let i = 0, n = 2 + Math.floor(k.rnd() * 3); i < n; i++) { k.put(k.modes(0.9, ([[f, 1, 0.6], [f * 2.76, 0.7, 0.4], [f * 5.4, 0.45, 0.25], [f * 8.9, 0.2, 0.12]] as Mode[]).map(([a, b, c]) => [k.v(a, 0.01), k.v(b, 0.3), c])), t, k.r(0.4, 1)); k.put(burst(k, 0.003, 400, 3500), t, 0.2); t += k.r(0.16, 0.5); } k.verb(2, 0.5, { damp: 1700, size: 1.2 }); } },
  a_drip: { dur: 2.6, sr: 32000, stereo: true, lufs: -30, takes: 3, vary: 0.15, pan: 0.8, make(k) { const f = k.r(850, 1500); k.put(k.dec(k.tone(0.12, [[0, f], [0.02, f * 0.9], [0.12, f * 1.7]]), 0.018, 0.001), 0.01, 1); if (k.rnd() < 0.4) k.put(k.dec(k.tone(0.1, [[0, f * 1.3], [0.1, f * 2]]), 0.01), 0.13, 0.4); k.verb(2.6, 0.45, { damp: 3200, size: 1.4 }); } },
  a_rattle: { dur: 1.1, lufs: -32, takes: 3, vary: 0.1, pan: 0.8, make(k) { const r = k.r(16, 27); for (let t = 0, i = 0; t < k.r(0.4, 0.8); t += 1 / k.v(r, 0.2), i++) k.put(k.modes(0.05, [[k.r(700, 1100), 1, 0.03], [k.r(1900, 2700), 0.6, 0.02], [k.r(3600, 5000), 0.3, 0.012]]), t, k.r(0.25, 1) * 0.92 ** i); } },
  a_lamp: { dur: 1.9, lufs: -31, takes: 3, vary: 0.03, pan: 0.7, make(k) { for (let i = 0, t = 0; t < 1.5; i++) { const d = k.r(0.03, 0.22); k.put(k.env(k.bp(k.tone(d, 100, 1), 2300, 0.6), [[0, 0], [0.002, 1], [d, 0.6 * k.rnd()], [d + 0.001, 0]]), t, k.r(0.4, 1)); k.put(k.modes(0.22, [[k.r(3100, 3500), 1, 0.16], [k.r(5600, 6500), 0.5, 0.08]]), t, k.r(0.1, 0.4)); t += d + k.r(0.03, 0.35); } } },
  a_buoy: { dur: 7, sr: 24000, stereo: true, lufs: -27, takes: 1, vary: 0.01, pan: 0.5, bus: 'dry', make(k) { for (const t of [0, k.r(1.3, 1.8)]) { const f = 392; k.put(k.modes(4.5, [[f * 0.5, 0.4, 3.4], [f, 1, 2.8], [f * 1.19, 0.5, 2], [f * 1.5, 0.4, 1.7], [f * 2, 0.5, 1.4], [f * 2.52, 0.24, 0.9], [f * 3.01, 0.16, 0.6]]), t, t ? 0.6 : 1); } k.lp(k.L, 2600); if (k.R) k.lp(k.R, 2600); k.verb(2.6, 0.5, { damp: 1600, size: 1.6 }); } },
  a_wood: { dur: 1.5, lufs: -30, takes: 3, vary: 0.1, pan: 0.8, make(k) { const d = k.r(0.3, 0.9); k.put(k.env(creak(k, d, [[0, k.r(24, 40)], [d * 0.6, k.r(55, 90)], [d, 40]], HINGE.map(([f, a, t]) => [f * 0.8, a, t] as Mode)), [[0, 0], [d * 0.3, 1], [d, 0]]), 0, 1); if (k.rnd() < 0.5) k.put(k.modes(0.2, [[k.r(130, 190), 1, 0.12], [k.r(300, 420), 0.6, 0.08]]), d + 0.05, 0.6); } },
  a_tick: { dur: 0.5, lufs: -34, takes: 3, vary: 0.1, pan: 0.8, make(k) { for (let i = 0, n = 1 + Math.floor(k.rnd() * 3); i < n; i++) k.put(click(k, [[1250, 1, 0.04], [2900, 0.7, 0.025], [4700, 0.4, 0.015]], 0.5), i * k.r(0.07, 0.14), k.r(0.4, 1)); } },
  a_ping: { dur: 5, sr: 24000, stereo: true, lufs: -29, takes: 2, vary: 0.08, pan: 0.8, bus: 'dry', make(k) { const f = k.r(180, 420); k.put(k.dec(k.modes(3.5, k.plate(f, 14, 2.6, { damp: 0.4 })), 0.9, 0.02), 0, 1); k.verb(4.5, 0.9, { damp: 1800, size: 1.8, dry: 0.25 }); } },
  a_radio: { dur: 3.2, lufs: -30, takes: 3, vary: 0.05, pan: 0.6, *make(k) { const x = k.speech({ dur: 2.6, f0: k.r(100, 200), size: k.r(1, 1.16), rate: 1.15, lead: 0.05 }); yield; k.lp(k.hp(x, 600), 2400); k.sat(k.norm(x), 3); k.put(x, 0.1, 0.7); k.put(k.env(hiss(k, 2.9, 0.6), [[0, 0], [0.01, 1], [2.8, 1], [2.9, 0]]), 0, 0.4); } },
} satisfies Record<string, Def>;

export const lub = (k: Kit): Float32Array => { const x = k.sat(k.dec(k.tone(0.24, slide(78, 48, 0.12)), 0.05, 0.007), 3.4), n = k.dec(k.bp(k.white(0.24), 210, 0.8), 0.022, 0.005); k.norm(x); k.norm(n); for (let i = 0; i < x.length; i++) x[i] += n[i] * 1.1; return k.lp(x, 700); };
export const dub = (k: Kit): Float32Array => { const x = k.sat(k.dec(k.tone(0.18, slide(98, 64, 0.09)), 0.032, 0.005), 3), n = k.dec(k.bp(k.white(0.18), 290, 0.8), 0.016, 0.004); k.norm(x); k.norm(n); for (let i = 0; i < x.length; i++) x[i] += n[i]; return k.lp(x, 800); };
