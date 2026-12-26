// Engines, alarms, radio, electricity, pumps, office things.
import type { Kit, Mode } from './dsp';
import { slide } from './dsp';
import type { Def } from './defs';
import { burst, click, creak, groan, HINGE, thud } from './sfx-hard';

const PLASTIC: Mode[] = [[620, 0.6, 0.02], [1480, 1, 0.014], [2350, 0.8, 0.011], [3900, 0.6, 0.008], [6100, 0.35, 0.005]];
const RELAY: Mode[] = [[410, 0.8, 0.05], [980, 1, 0.045], [1760, 0.8, 0.035], [2930, 0.6, 0.025], [5200, 0.3, 0.012]];
/** Several blade tones of one fan, slightly unsteady. */
const fan = (k: Kit, d: number, f: [number, number][], parts: [number, number][]): Float32Array => { const x = k.buf(d); for (const [r, a] of parts) { const t = k.tone(d, f.map(([s, v]) => [s, v * r]), 0, 0.006); for (let i = 0; i < x.length; i++) x[i] += t[i] * a; } return x; };
/** Through a small cheap loudspeaker. */
export const speaker = (k: Kit, x: Float32Array, lo = 420, hi = 3300, drive = 2.2): Float32Array => k.lp(k.hp(k.sat(k.norm(k.pk(k.lp(k.hp(x, lo, 0.9), hi, 0.9), 1700, 1.2, 6)), drive), lo * 0.9), hi * 1.15);
/** One firing of a diesel cylinder. */
const fire = (k: Kit, g: number): Float32Array => { const x = k.norm(k.sat(k.dec(k.lp(k.white(0.13), 330), 0.022, 0.002), 3)), t = thud(k, 92, 44, 0.03, 2), c = k.modes(0.05, [[k.v(1150, 0.05), 1, 0.02], [k.v(2100, 0.05), 0.7, 0.014], [k.v(3350, 0.05), 0.5, 0.01]]); for (let i = 0; i < x.length; i++) x[i] = (x[i] * 0.7 + (t[i] ?? 0) * 0.8 + (c[i] ?? 0) * 0.13) * g; return x; };
/** Radio hiss: narrow, uneven, with crackle. */
export const hiss = (k: Kit, d: number, crackle = 1): Float32Array => { const x = k.norm(k.flutter(k.lp(k.hp(k.white(d), 500), 3600), 24, 0.45)), p = k.pulses(d, 55, 0.95, 1), q = k.lp(k.hp(p, 700), 4200); k.norm(q); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.6 + q[i] * 0.55 * crackle; return x; };
export const beep = (k: Kit, f: number, d: number, soft = 0.004): Float32Array => { const x = k.tone(d, f), y = k.tone(d, f * 2.001), z = k.tone(d, f * 3); for (let i = 0; i < x.length; i++) x[i] += y[i] * 0.16 + z[i] * 0.09; return k.env(x, [[0, 0], [soft, 1], [d - soft * 2.5, 0.9], [d, 0]]); };
const bell = (k: Kit, f: number, t: number): Float32Array => k.modes(t * 1.2, [[f, 1, t], [f * 1.006, 0.5, t * 0.9], [f * 2.41, 0.6, t * 0.55], [f * 3.87, 0.4, t * 0.35], [f * 5.6, 0.25, t * 0.2], [f * 7.9, 0.1, t * 0.12]]);

export const MACHINE = {
  // Two real bells and a hammer: a phone nobody should be able to ring any more.
  phone_ring: { dur: 5.2, lufs: -19.5, vary: 0.015, pan: 0.2, *make(k) {
    for (const s of [0, 2.55]) { for (let t = 0, i = 0; t < 1.5; t += 1 / 21.5, i++) { k.add(bell(k, i % 2 ? 1108 : 1334, 0.75), s + t + k.r(0, 0.003), 0.22 * k.v(1, 0.2)); if (i % 11 === 0) yield; k.add(click(k, PLASTIC, 0.5), s + t, 0.05); } k.put(k.modes(1.2, [[1108, 1, 1], [1334, 0.8, 1], [2670, 0.3, 0.5]]), s + 1.5, 0.2); }
    k.lp(k.L, 7000); k.pk(k.L, 900, 0.8, 4);
  } },
  phone_buzz: { dur: 1.3, lufs: -23, takes: 2, vary: 0.03, pan: 0.2, make(k) {
    for (const t of [0.01, 0.58]) { const d = 0.42, m = k.pulses(d, [[0, 90], [0.05, 172], [d, 166]], 0.03, 0.25), table = k.ring(m.slice(), [[172, 1, 0.03], [344, 0.8, 0.04], [516, 0.5, 0.035], [790, 0.5, 0.03], [1320, 0.32, 0.02], [2450, 0.2, 0.012]]), e: [number, number][] = [[0, 0], [0.03, 1], [d - 0.05, 0.9], [d, 0]]; k.put(k.env(table, e), t, 1); k.put(k.env(k.bp(m, 3100, 1.5), e), t, 0.13); k.put(k.env(k.sat(k.tone(d, [[0, 90], [0.05, 172], [d, 166]]), 3), e), t, 0.5); }
  } },
  tv_glitch: { dur: 1.3, stereo: true, lufs: -19, takes: 2, vary: 0.06, *make(k) {
    const talk = speaker(k, k.speech({ dur: 0.7, f0: 190, size: 1.15, rate: 1.1 })); let t = 0; yield;
    while (t < 0.95) {
      const l = k.pick([0.028, 0.045, 0.07, 0.12]), kind = k.rnd(), at = Math.floor(k.rnd() * (talk.length - 6000)), seg = k.buf(l);
      if (kind < 0.42) for (let i = 0; i < seg.length; i++) seg[i] = Math.round(talk[at + (i % 1400)] * 7) / 7; // the picture sticks
      else if (kind < 0.7) { const w = k.white(l), h = Math.round(k.r(3, 14)); for (let i = 0; i < seg.length; i++) seg[i] = w[i - (i % h)] * 0.6; }
      else if (kind < 0.85) { const q = k.tone(l, k.pick([62, 118, 1015, 3100]), 2); for (let i = 0; i < seg.length; i++) seg[i] = q[i] * 0.45; }
      k.add(k.env(seg, [[0, 0], [0.0012, 1], [l - 0.0015, 1], [l, 0]]), t, 0.8, k.r(-0.4, 0.4)); t += l * k.r(0.7, 1.5);
    }
    k.put(thud(k, 110, 48, 0.05, 2), 0, 0.55); k.put(k.dec(k.tone(0.9, [[0, 5200], [0.9, 4100]]), 0.3), 0, 0.05); k.put(k.dec(k.hp(k.white(0.5), 1500), 0.07), 0.93, 0.35);
  } },
  engine_start: { dur: 9, sr: 32000, stereo: true, lufs: -17.5, vary: 0.03, *make(k) {
    const up: [number, number][] = [[0, 70], [1, 210], [2.5, 620], [4.2, 1250], [6, 1880], [7, 2050], [9, 2080]]; k.put(k.env(fan(k, 9, up, [[1, 1], [1.503, 0.55], [2.01, 0.5], [2.94, 0.3], [0.497, 0.6], [4.02, 0.12]]), [[0, 0], [0.8, 0.3], [4, 0.7], [6.2, 0.55], [7.4, 0.4], [9, 0]]), 0, 0.36); yield;
    k.wide(() => k.env(k.bp(k.pink(9), [[0, 260], [3, 900], [6, 2300], [9, 2300]], 0.7), [[0, 0], [1.5, 0.25], [4, 0.6], [6.5, 1], [7.4, 0.9], [9, 0]]), 0, 0.62); yield; const ig = 3.1;
    k.wide(() => k.sat(k.dec(k.lp(k.brown(3), slide(700, 110, 0.9)), 0.55, 0.11), 2.5), ig, 0.95); k.wide(() => k.env(k.flutter(k.lp(k.brown(5.8), 210), 9, 0.3), [[0, 0], [0.4, 0.8], [4, 1], [5.8, 0]]), ig, 0.8); yield; k.put(k.env(k.lp(k.tone(5.8, [[0, 60], [3, 98], [5.8, 100]], 1, 0.01), 420), [[0, 0], [1, 1], [4.2, 1], [5.8, 0]]), ig, 0.28); k.put(click(k, RELAY), 0.02, 0.2);
  } },
  engine_takeoff: { dur: 11, sr: 32000, stereo: true, lufs: -13, vary: 0.03, *make(k) {
    const e: [number, number][] = [[0, 0], [0.6, 0.12], [3, 0.72], [4.2, 1], [7.6, 1], [11, 0]]; k.wide(() => k.env(k.sat(k.norm(k.lp(k.brown(11), [[0, 130], [4, 300], [7.6, 260], [11, 120]])), 2.2), e), 0, 1); yield; k.wide(() => k.env(k.bp(k.pink(11), [[0, 380], [4, 950], [8, 760], [11, 420]], 0.5), e), 0, 0.72); yield;
    // The torn-paper crackle of a jet at full power.
    k.wide(() => { const x = k.hp(k.white(11), 1100), g = k.flutter(k.buf(11).fill(1), 480, 1); for (let i = 0; i < x.length; i++) x[i] *= g[i] ** 5; return k.env(x, e); }, 0, 0.3); yield;
    const saw = k.lp(k.tone(11, [[0, 52], [3.6, 116], [7, 122], [11, 104]], 1, 0.008), 1500); k.put(k.env(k.hp(saw, 90), e), 0, 0.3); k.put(k.env(fan(k, 11, [[0, 900], [3.8, 2350], [7.5, 2440], [11, 2050]], [[1, 1], [1.49, 0.5], [2.02, 0.25]]), e), 0, 0.085); yield;
    for (let t = 1.1, gap = 0.52; t < 6.1; t += gap) { gap = Math.max(0.13, gap * 0.9); k.put(thud(k, 74, 42, 0.045, 2), t, 0.5); k.put(thud(k, 82, 46, 0.04, 2), t + gap * 0.3, 0.3); } k.put(thud(k, 60, 30, 0.14, 2.4), 6.35, 0.55);
  } },
  engine_fail: { dur: 8, sr: 32000, stereo: true, lufs: -12.5, vary: 0.03, *make(k) {
    const dn: [number, number][] = [[0, 1900], [0.4, 1900], [0.62, 1500], [0.8, 1720], [1.2, 1300], [2.5, 720], [4.4, 330], [6.6, 120]]; k.put(k.env(fan(k, 6.8, dn, [[1, 1], [1.503, 0.6], [2.01, 0.4], [0.497, 0.7]]), [[0, 0], [0.05, 0.6], [1, 1], [4, 0.6], [6.8, 0]]), 0, 0.3); yield;
    k.wide(() => k.env(k.flutter(k.bp(k.pink(6), [[0, 1500], [2, 700], [6, 180]], 0.7), 15, 0.7), [[0, 0.6], [0.4, 1], [2, 0.6], [6, 0]]), 0, 0.42); yield;
    for (const [t, g] of [[0.4, 1], [0.63, 0.8], [1.03, 1.1], [1.75, 0.55]] as const) { k.put(burst(k, 0.004, 400, 9000), t, 0.5 * g); k.wide(() => k.sat(k.dec(k.lp(k.white(0.9), slide(3400, 170, 0.22)), 0.075, 0.001), 4), t, g); k.put(thud(k, 105, 32, 0.15, 3), t, g); }
    yield; k.put(k.env(k.sat(k.ring(k.pulses(3.4, [[0, 74], [1.2, 46], [3.4, 9]], 0.3, 0.8), [[310, 1, 0.09], [740, 0.9, 0.07], [1490, 0.7, 0.05], [2830, 0.4, 0.03]]), 2), [[0, 0], [0.1, 1], [2, 0.6], [3.4, 0]]), 1.05, 0.36, 0.2); k.put(k.env(k.lp(k.brown(7), 95), [[0, 0], [0.5, 1], [7, 0]]), 0.4, 0.5); yield; k.verb(1.6, 0.16, { damp: 1800 });
  } },
  touchdown: { dur: 7.5, sr: 32000, stereo: true, lufs: -13, vary: 0.03, *make(k) {
    for (const [t, p, g] of [[0.15, -0.4, 1], [0.42, 0.4, 0.85], [1.15, 0, 0.5]] as const) { const d = 0.3; k.put(k.env(k.sat(k.bp(k.white(d), [[0, 1500], [d, 820]], 5), 3), [[0, 0], [0.012, 1], [0.12, 0.7], [d, 0]]), t, 0.42 * g, p); k.put(k.env(k.bp(k.tone(d, [[0, 1050], [d, 610]], 1, 0.05), 1400, 1), [[0, 0], [0.012, 1], [d, 0]]), t, 0.13 * g, p); k.put(thud(k, 82, 31, 0.13, 3), t + 0.02, g, p * 0.3); k.put(burst(k, 0.03, 70, 1300), t + 0.02, 0.4 * g); } yield;
    k.wide(() => k.env(k.flutter(k.lp(k.brown(7), [[0, 210], [5, 110]]), 12, 0.5), [[0, 0], [0.4, 1], [4.4, 0.55], [7, 0]]), 0.2, 0.85); yield; k.wide(() => k.env(k.bp(k.pink(4.4), [[0, 400], [1.3, 900], [4.4, 380]], 0.6), [[0, 0], [1, 1], [2.5, 0.9], [4.4, 0]]), 1.5, 0.75); yield;
    for (let t = 0.7, gap = 0.12; t < 6.3; t += gap) { gap *= 1.045; k.put(thud(k, 80, 45, 0.03, 2), t, 0.33); } for (let i = 0; i < 40; i++) k.put(k.modes(0.07, [[k.r(380, 900), 1, 0.05], [k.r(1100, 2600), 0.7, 0.03]]), 0.17 + k.rnd() ** 1.6 * 3.4, k.r(0.03, 0.17), k.r(-0.9, 0.9));
  } },
  turbulence: { dur: 5.6, sr: 32000, stereo: true, lufs: -15.5, takes: 1, vary: 0.05, *make(k) {
    k.wide(() => k.env(k.flutter(k.lp(k.brown(5.4), 105), 2.6, 0.75), [[0, 0], [0.5, 1], [3.8, 0.8], [5.4, 0]]), 0, 0.85); k.wide(() => k.env(k.flutter(k.bp(k.pink(5.4), 420, 0.6), 3.2, 0.7), [[0, 0], [0.7, 1], [5.4, 0]]), 0, 0.42); yield;
    for (let j = 0, t = k.r(0.25, 0.45); j < 5; j++) { const g = k.r(0.6, 1.1); k.put(thud(k, 84, 36, 0.11, 3), t, 0.85 * g); k.put(burst(k, 0.04, 90, 900, 0.004), t, 0.5 * g); for (let i = 0; i < 11; i++) { const p = k.r(-0.95, 0.95); k.put(k.modes(0.09, [[k.r(260, 520), 1, 0.06], [k.r(700, 1300), 0.7, 0.04], [k.r(1700, 3100), 0.4, 0.02]]), t + 0.03 + i * k.r(0.022, 0.045), (0.55 * g) / (1 + i * 0.3), p); } if (k.rnd() < 0.6) for (let i = 0; i < 4; i++) k.put(k.modes(0.3, [[k.r(2400, 4800), 1, 0.2], [k.r(5200, 7600), 0.5, 0.1]]), t + 0.05 + i * 0.05, 0.05, 0.7); t += k.r(0.6, 1.05); yield; }
    k.put(k.env(creak(k, 2.2, [[0, 26], [1, 52], [2.2, 31]], HINGE.map(([f, a, t]) => [f * 0.72, a, t])), [[0, 0], [0.6, 1], [2.2, 0]]), 0.9, 0.15, -0.5); k.put(groan(k, 2, 180, 150), 2, 0.16, 0.4);
  } },
  // Repeating triple chime with a hard edge: the sound pilots are trained to fear.
  alarm_cockpit: { dur: 3.4, lufs: -17.5, vary: 0, make(k) {
    for (let r = 0; r < 4; r++) { for (let j = 0; j < 3; j++) { const t = 0.01 + r * 0.8 + j * 0.135; for (const [f, g] of [[1245, 1], [1568, 0.7]] as const) k.add(k.dec(beep(k, f, 0.3, 0.002), 0.085, 0.0025), t, 0.5 * g); } k.add(k.env(k.bp(k.tone(0.3, [[0, 640], [0.3, 1180]], 2), 1300, 0.8), [[0, 0], [0.01, 1], [0.27, 1], [0.3, 0]]), 0.43 + r * 0.8, 0.26); }
    speaker(k, k.L, 480, 4600, 1.8);
  } },
  alarm_base: { dur: 7.4, sr: 32000, stereo: true, lufs: -14.5, vary: 0.01, bus: 'dry', *make(k) {
    for (let j = 0; j < 3; j++) { const d = 1.55, f: [number, number][] = [[0, 190], [0.5, 520], [1, 655], [d, 610]], x = k.tone(d, f, 1, 0.004), y = k.tone(d, f.map(([t, v]) => [t, v * 1.5]), 2, 0.004); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.7 + y[i] * 0.35; k.put(k.env(k.sat(k.pk(k.bp(x, 900, 0.5), 1150, 2, 8), 2), [[0, 0], [0.18, 0.7], [0.6, 1], [1.38, 1], [d, 0]]), j * 1.85, 0.85, -0.12); yield; }
    k.echo([0.31, 0.62, 1.04], 0.4, 2000); k.verb(3.2, 0.3, { damp: 1800, size: 1.6, pre: 0.05 });
  } },
  alarm_low: { dur: 6.4, sr: 32000, stereo: true, lufs: -15.5, vary: 0.01, bus: 'dry', *make(k) {
    for (const t0 of [0, 2.4]) { const d = 1.5; for (const [f, g, p] of [[82.4, 1, -0.3], [82.9, 1, 0.3], [123.6, 0.7, 0], [165.6, 0.45, -0.2], [87.3, 0.55, 0.2]] as const) k.put(k.env(k.pk(k.lp(k.tone(d, [[0, f * 0.94], [0.14, f], [d, f * 0.985]], 1, 0.005), [[0, 200], [0.18, 1250], [d, 700]]), 480, 1.5, 7), [[0, 0], [0.07, 1], [d - 0.2, 0.9], [d, 0]]), t0, 0.5 * g, p); k.put(k.dec(k.bp(k.pink(1), 700, 1), 0.2, 0.03), t0, 0.1); yield; } k.verb(3.6, 0.42, { damp: 1500, size: 1.6 });
  } },
  static_burst: { dur: 1.2, lufs: -20, takes: 3, vary: 0.05, pan: 0.15, make(k) { k.put(click(k, PLASTIC), 0, 0.25); k.put(k.env(hiss(k, 1.05), [[0, 0], [0.008, 1], [0.35, 0.7], [0.45, 1], [0.95, 0.5], [1.05, 0]]), 0.01, 0.85); k.put(k.env(k.tone(0.6, [[0, k.r(2300, 2900)], [0.35, 700], [0.6, k.r(900, 1500)]], 0, 0.02), [[0, 0], [0.1, 1], [0.6, 0]]), 0.12, 0.12); } },
  radio_click: { dur: 0.36, lufs: -24, takes: 2, vary: 0.05, make(k) { k.put(click(k, PLASTIC, 0.6), 0, 0.8); k.put(k.env(hiss(k, 0.2, 0.4), [[0, 0], [0.01, 1], [0.15, 0.8], [0.2, 0]]), 0.02, 0.5); k.put(click(k, PLASTIC), 0.225, 0.4); } },
  radio_voice: { dur: 3.6, lufs: -19.5, takes: 3, vary: 0.04, pan: 0.1, *make(k) {
    k.put(click(k, PLASTIC, 0.6), 0, 0.3); const man = k.rnd() < 0.65, x = k.speech({ dur: 3, f0: man ? k.r(105, 135) : k.r(185, 215), size: man ? 1 : 1.16, rate: 1.15, tense: 0.35, lead: 0.08 }); yield; speaker(k, x, 430, 2700, 3.5); const gate = k.flutter(k.buf(3).fill(1), 7, 0.6), h = hiss(k, 3.1, 0.7);
    for (let i = 0; i < x.length; i++) x[i] = Math.round(x[i] * gate[i] * 40) / 40; k.put(x, 0.05, 0.85); k.put(k.env(h, [[0, 0], [0.01, 0.8], [2.95, 0.8], [3.02, 1.8], [3.1, 0]]), 0.02, 0.24); k.put(k.env(k.tone(3, [[0, 1330], [3, 1290]]), [[0, 0], [0.3, 1], [2.6, 1], [3, 0]]), 0.05, 0.016); k.put(click(k, PLASTIC), 3.13, 0.25);
  } },
  // .-- . ... -  : WEST
  morse: { dur: 4.2, lufs: -22, vary: 0.01, make(k) { let t = 0.12; const u = 0.105; for (const c of '.-- . ... -') { if (c === ' ') { t += u * 2; continue; } const d = c === '-' ? u * 3 : u; k.put(beep(k, 690, d, 0.005), t, 0.7 * k.v(1, 0.08)); t += d + u; } k.lp(k.hp(k.L, 400), 2600); k.put(k.env(hiss(k, 4.1, 0.6), [[0, 0], [0.05, 1], [3.7, 1], [4.1, 0]]), 0, 0.2); } },
  sparks: { dur: 2.1, stereo: true, lufs: -18.5, takes: 2, vary: 0.06, pan: 0.3, *make(k) {
    for (let j = 0, t = 0; j < 4; j++) { const d = k.r(0.07, 0.24), p = k.r(-0.4, 0.4), a = k.pulses(d, 100, 0.05, 0.6); k.put(k.env(k.sat(k.norm(k.hp(k.ring(a, [[2100, 0.5, 0.006], [4300, 1, 0.005], [7800, 0.8, 0.004]], 1), 900)), 3), [[0, 1], [d * 0.7, 0.8], [d, 0]]), t, k.r(0.5, 1), p); k.put(k.dec(k.hp(k.white(d), 1800), d * 0.3, 0.0005), t, 0.5, p); k.put(burst(k, 0.003, 300, 14000), t, 0.9, p); k.put(k.env(k.lp(k.tone(d, 100, 1), 900), [[0, 0], [0.005, 1], [d, 0]]), t, 0.4, p); t += d + k.r(0.05, 0.3); } yield;
    for (let i = 0; i < 60; i++) k.put(burst(k, k.r(0.0008, 0.003), 3000, 15000), 0.05 + k.rnd() ** 1.2 * 1.7, k.r(0.02, 0.2) * k.rnd(), k.r(-0.8, 0.8));
  } },
  power_down: { dur: 5.4, stereo: true, sr: 32000, lufs: -17, vary: 0.02, *make(k) {
    k.put(click(k, RELAY, 0.6), 0, 0.6); k.put(thud(k, 130, 48, 0.09, 2.4), 0, 0.9); const f: [number, number][] = [[0, 100], [0.15, 98], [1, 66], [2, 38], [3.2, 18]]; k.put(k.env(k.lp(k.tone(3.3, f, 1, 0.01), [[0, 1500], [1.5, 420], [3.3, 120]]), [[0, 0], [0.01, 1], [1.4, 0.6], [3.3, 0]]), 0, 0.55); yield;
    k.wide(() => k.env(k.bp(k.pink(3.8), slide(1500, 130, 3.6), 1.1), [[0, 0], [0.02, 1], [1.5, 0.5], [3.8, 0]]), 0, 0.5); k.put(k.env(k.tone(3.2, slide(2600, 170, 3)), [[0, 0], [0.02, 1], [3.2, 0]]), 0, 0.06); k.put(click(k, RELAY.map(([a, b, c]) => [a * 0.7, b, c]), 0.5), 0.62, 0.35, 0.6); k.put(click(k, RELAY, 0.5), 1.05, 0.22, -0.7); yield; k.verb(2.5, 0.38, { damp: 2200, size: 1.3 });
  } },
  power_up: { dur: 5.6, stereo: true, sr: 32000, lufs: -17.5, vary: 0.02, *make(k) {
    for (const [t, g, p] of [[0, 1, 0], [0.55, 0.6, -0.5], [0.95, 0.6, 0.5], [1.45, 0.7, 0]] as const) { k.put(click(k, RELAY.map(([a, b, c]) => [a * 0.8, b, c]), 0.6), t, 0.55 * g, p); k.put(thud(k, 120, 50, 0.07, 2.2), t, 0.6 * g, p); } yield;
    k.put(k.env(k.lp(k.tone(5, [[0, 22], [1.2, 70], [2.2, 100], [5, 100]], 1, 0.004), [[0, 160], [2.2, 900], [5, 500]]), [[0, 0], [1.8, 1], [3, 0.7], [5, 0]]), 0.05, 0.5); k.wide(() => k.env(k.bp(k.pink(5.2), slide(140, 1300, 2.8), 1), [[0, 0], [2.4, 1], [3.6, 0.6], [5.2, 0]]), 0.1, 0.4); yield;
    for (let i = 0, t = 0.7; i < 13; i++) { t += k.r(0.05, 0.26); const p = k.r(-0.9, 0.9), d = k.r(0.03, 0.11); k.put(k.env(k.bp(k.tone(d, 100, 1), 2600, 0.7), [[0, 0], [0.002, 1], [d, 0]]), t, 0.16, p); k.put(k.modes(0.2, [[k.r(2900, 4300), 1, 0.15], [k.r(5200, 7100), 0.5, 0.08]]), t, 0.09, p); } yield; k.verb(2.2, 0.3, { damp: 2600, size: 1.2 });
  } },
  generator_cough: { dur: 5, sr: 32000, stereo: true, lufs: -15, vary: 0.03, *make(k) {
    k.put(k.env(k.flutter(k.bp(k.tone(1.7, [[0, 150], [0.2, 260], [1.7, 235]], 1, 0.03), 900, 0.7), 8, 0.8), [[0, 0], [0.04, 1], [1.5, 0.8], [1.7, 0]]), 0, 0.3); for (let t = 0.05; t < 1.6; t += k.r(0.115, 0.14)) k.put(fire(k, 1), t, 0.33); yield;
    for (const [t, g] of [[1.62, 0.9], [1.82, 0.6], [2.2, 1], [2.33, 0.5]] as const) k.put(fire(k, 1), t, g); for (let t = 2.55, r = 11; t < 4.1; t += (1 / r) * k.r(0.85, 1.2)) { r = t < 3 ? 17 : t < 3.4 ? 13 : 13 - (t - 3.4) * 10; k.put(fire(k, 1), t, k.r(0.5, 0.95) * (t > 3.7 ? 0.6 : 1)); } yield;
    k.put(k.sat(k.dec(k.lp(k.white(0.6), slide(4200, 300, 0.12)), 0.05, 0.0005), 4), 4.22, 0.8); k.put(thud(k, 120, 42, 0.08, 3), 4.22, 0.8); for (let i = 0; i < 14; i++) k.put(k.modes(0.1, [[k.r(500, 1300), 1, 0.06], [k.r(1800, 3000), 0.6, 0.04]]), 3.6 + k.rnd() * 1, k.r(0.05, 0.16), k.r(-0.5, 0.5)); k.put(k.env(k.lp(k.pink(1), 700), [[0, 0], [0.1, 1], [1, 0]]), 4, 0.12); k.verb(1, 0.2, { damp: 2400 });
  } },
  liquid: { dur: 3.4, sr: 32000, stereo: true, lufs: -21, takes: 1, vary: 0.06, pan: 0.2, *make(k) {
    for (let i = 0; i < 170; i++) { const f = k.r(260, 1500) * (1 + 0.3 * k.rnd()), t = 0.05 + k.rnd() * 2.9; k.put(k.dec(k.tone(0.09, [[0, f], [0.09, f * k.r(1.25, 1.9)]]), k.r(0.006, 0.028), 0.002), t, k.r(0.06, 0.4) * k.rnd(), k.r(-0.4, 0.4)); if (i % 60 === 0) yield; }
    k.put(k.env(k.flutter(k.ring(k.bp(k.pink(3.2), 900, 0.5), [[190, 0.5, 0.05], [310, 0.7, 0.04], [520, 0.5, 0.03]], 0.4), 11, 0.7), [[0, 0], [0.12, 1], [2.7, 0.9], [3.2, 0]]), 0, 0.34); yield; k.put(k.env(k.bp(k.white(3.2), [[0, 220], [2.8, 460], [3.2, 460]], 7), [[0, 0], [0.3, 1], [2.8, 1], [3.2, 0]]), 0, 0.16);
  } },
  pump: { dur: 3.8, sr: 32000, lufs: -18.5, vary: 0.03, pan: 0.15, *make(k) {
    k.put(k.env(k.lp(k.tone(3.7, [[0, 40], [0.35, 98], [3.2, 97], [3.7, 45]], 1, 0.006), 700), [[0, 0], [0.3, 1], [3.2, 1], [3.7, 0]]), 0, 0.3); k.put(k.env(k.bp(k.tone(3.7, [[0, 200], [0.35, 588], [3.2, 582], [3.7, 240]], 1), 1200, 1), [[0, 0], [0.3, 1], [3.2, 1], [3.7, 0]]), 0, 0.06); yield;
    for (let t = 0.4; t < 3.2; t += k.r(0.4, 0.43)) { k.put(thud(k, 110, 52, 0.045, 2.4), t, 0.9); k.put(click(k, [[290, 1, 0.09], [660, 0.8, 0.07], [1420, 0.6, 0.04], [2600, 0.3, 0.02]], 0.3), t, 0.4); k.put(k.env(k.flutter(k.bp(k.pink(0.27), [[0, 420], [0.27, 950]], 1.4), 40, 0.6), [[0, 0], [0.06, 1], [0.27, 0]]), t + 0.05, 0.42); k.put(click(k, RELAY, 0.3), t + 0.2, 0.17); }
  } },
  valve: { dur: 3.6, lufs: -20.5, vary: 0.05, pan: 0.2, *make(k) {
    let t = 0; for (let j = 0; j < 3; j++) { const d = k.r(0.32, 0.46), f = k.r(170, 230); k.put(k.env(creak(k, d, [[0, f * 0.6], [d * 0.4, f * 1.35], [d, f * 0.9]], [[840, 1, 0.05], [1290, 0.9, 0.05], [2130, 0.7, 0.04], [3370, 0.4, 0.02], [310, 0.5, 0.05]], 0.06), [[0, 0], [0.05, 1], [d * 0.8, 0.8], [d, 0]]), t, 0.55); k.put(k.env(creak(k, d, [[0, 24], [d, 38]], HINGE), [[0, 0], [0.05, 1], [d, 0]]), t, 0.3); t += d + k.r(0.09, 0.2); } yield;
    k.put(thud(k, 180, 90, 0.03, 2), t, 0.4); k.put(k.env(k.pk(k.hp(k.white(1.8), 1300), 4300, 1, 6), [[0, 0], [0.25, 1], [0.7, 0.75], [1.8, 0]]), t - 0.1, 0.5); k.put(k.env(k.bp(k.pink(1.8), 480, 2.5), [[0, 0], [0.3, 1], [1.8, 0]]), t - 0.1, 0.25);
  } },
  truck: { dur: 7, sr: 32000, stereo: true, lufs: -16, vary: 0.03, *make(k) {
    const rate = (t: number) => (t < 1.2 ? 21 : t < 2.4 ? 21 + (t - 1.2) * 20 : t < 3.1 ? 45 : t < 4.2 ? 45 - (t - 3.1) * 21 : 22), vol = (t: number) => (t < 0.8 ? t / 0.8 : t > 5.8 ? Math.max(0, (6.9 - t) / 1.1) : 1); let n = 0;
    for (let t = 0; t < 6.9; t += (1 / rate(t)) * k.r(0.95, 1.05)) { k.add(fire(k, 1), t, (n % 4 === 0 ? 0.62 : 0.45) * vol(t) * k.v(1, 0.2), -0.35 + t * 0.09); if (++n % 40 === 0) yield; }
    k.wide(() => k.env(k.lp(k.brown(6.9), [[0, 160], [2.6, 320], [4.2, 170]]), [[0, 0], [0.8, 0.6], [2.8, 1], [5, 0.5], [6.9, 0]]), 0, 0.5); yield; k.put(k.env(k.bp(k.tone(6.9, [[0, 190], [1.2, 190], [2.7, 430], [3.1, 430], [4.2, 200], [6.9, 195]], 1, 0.01), 900, 0.8), [[0, 0], [0.8, 0.5], [2.7, 1], [4.4, 0.4], [6.9, 0]]), 0, 0.09); k.put(k.env(k.hp(k.white(0.9), 1500), [[0, 0], [0.015, 1], [0.25, 0.6], [0.9, 0]]), 4.55, 0.24, 0.2); k.put(click(k, RELAY, 0.4), 4.53, 0.2, 0.2);
  } },
  tape_start: { dur: 2.2, lufs: -25, vary: 0.02, make(k) { k.put(click(k, PLASTIC.map(([f, a, d]) => [f * 0.7, a, d * 2]), 0.6), 0, 1); k.put(thud(k, 170, 90, 0.02), 0, 0.5); k.put(click(k, PLASTIC), 0.09, 0.4); k.put(k.env(k.lp(k.tone(2, [[0, 50], [0.35, 142], [2, 140]], 1, 0.02), 900), [[0, 0], [0.3, 1], [1.4, 0.6], [2, 0]]), 0.1, 0.16); k.put(k.env(k.lp(k.hp(k.white(2), 1400), 8000), [[0, 0], [0.4, 1], [1.4, 0.8], [2, 0]]), 0.12, 0.14); k.put(k.env(k.tone(0.5, [[0, 700], [0.3, 1900], [0.5, 1850]], 0, 0.04), [[0, 0], [0.1, 1], [0.5, 0]]), 0.12, 0.05); } },
  tape_stop: { dur: 1.2, lufs: -25, vary: 0.03, make(k) { k.put(k.env(k.lp(k.tone(0.6, slide(141, 26, 0.55), 1), 900), [[0, 0], [0.01, 1], [0.6, 0]]), 0, 0.3); k.put(k.env(k.tone(0.5, slide(1500, 190, 0.45)), [[0, 0], [0.01, 1], [0.5, 0]]), 0, 0.14); k.put(k.env(k.bp(k.white(0.5), slide(4000, 500, 0.5), 0.8), [[0, 0], [0.01, 1], [0.5, 0]]), 0, 0.14); k.put(click(k, PLASTIC.map(([f, a, d]) => [f * 0.65, a, d * 2.2]), 0.6), 0.34, 1); k.put(thud(k, 160, 80, 0.025), 0.34, 0.6); k.put(click(k, PLASTIC), 0.47, 0.2); } },
  keyboard: { dur: 1.7, lufs: -28, takes: 3, vary: 0.06, pan: 0.15, make(k) { let t = 0; for (let i = 0; i < 10; i++) { const g = i === 9 ? 1.3 : k.r(0.5, 1); k.put(click(k, PLASTIC.map(([f, a, d]) => [f * k.r(0.85, 1.2), a, d]), 0.6), t, 0.5 * g); k.put(k.modes(0.05, [[k.r(200, 290), 1, 0.03], [k.r(420, 520), 0.6, 0.02]]), t + 0.003, 0.45 * g); k.put(click(k, PLASTIC.map(([f, a, d]) => [f * 1.25, a, d]), 0.3), t + k.r(0.05, 0.08), 0.13 * g); t += i === 8 ? 0.26 : k.r(0.07, 0.19); } } },
  beep_ok: { dur: 0.42, lufs: -25, vary: 0, bus: 'ui', make(k) { k.put(beep(k, 784, 0.075), 0, 0.8); k.put(k.dec(beep(k, 1175, 0.28), 0.08), 0.085, 1); k.lp(k.L, 3800); } },
  beep_error: { dur: 0.6, lufs: -22, vary: 0, make(k) { for (const [t, f] of [[0, 233], [0.17, 220]] as const) k.put(k.env(k.lp(k.tone(0.15, f, 2), 1500), [[0, 0], [0.004, 1], [0.13, 1], [0.15, 0]]), t, 0.8); k.put(k.modes(0.3, [[110, 1, 0.2]]), 0.17, 0.4); } },
  flatline: { dur: 6, lufs: -22, vary: 0, make(k) { k.put(beep(k, 932, 0.11), 0, 0.85); const x = beep(k, 932, 4.6, 0.02); k.put(k.env(x, [[0, 1], [2.4, 0.9], [4.6, 0]]), 0.75, 0.8); k.put(k.env(k.tone(4.4, 466), [[0, 0], [1.5, 1], [4.4, 0]]), 0.8, 0.1); k.pk(k.L, 932, 2, 2); k.verb(0.7, 0.2, { damp: 3000 }); } },
  monitor_beep: { dur: 0.7, lufs: -27, vary: 0.002, make(k) { k.put(beep(k, 932, 0.1), 0, 0.85); k.verb(0.5, 0.25, { damp: 3000 }); } },
  switch: { dur: 0.22, lufs: -27, takes: 3, vary: 0.06, pan: 0.15, make(k) { k.put(click(k, PLASTIC.map(([f, a, d]) => [f * 0.8, a, d * 1.6]), 0.7), 0, 0.55); k.put(click(k, RELAY.map(([f, a, d]) => [f * 1.3, a, d * 0.5]), 0.7), 0.022, 1); k.put(thud(k, 240, 130, 0.01), 0.022, 0.4); } },
  lock_click: { dur: 0.45, lufs: -26, takes: 2, vary: 0.05, pan: 0.15, make(k) { for (let i = 0; i < 3; i++) k.put(click(k, PLASTIC.map(([f, a, d]) => [f * k.r(1.1, 1.5), a, d]), 0.4), i * k.r(0.04, 0.06), 0.24); k.put(click(k, RELAY, 0.6), 0.19, 1); k.put(thud(k, 210, 110, 0.015), 0.19, 0.55); k.put(k.modes(0.2, [[1240, 1, 0.12], [2890, 0.5, 0.08]]), 0.19, 0.12); } },
} satisfies Record<string, Def>;
