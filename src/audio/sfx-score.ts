// Musical and interface sounds, and the instruments the composer plays. Everything shares one five-note idea:
// D A Bb A F E - a rise, a sigh, and a fall that never comes home.
import type { Kit, Mode, Partial3 } from './dsp';
import { mtof, slide } from './dsp';
import type { Def, Make } from './defs';
import { burst, click, groan, thud } from './sfx-hard';
import { beep } from './sfx-machine';
import { dub, lub } from './sfx-living';

/** Felt piano: stiff strings in slightly unequal pairs, a soft hammer, a wooden frame. */
export function piano(k: Kit, m: number, d: number, o: { bright?: number; old?: number } = {}): Float32Array {
  const f0 = mtof(m), B = 0.00022 * 2 ** ((m - 48) / 16), old = o.old ?? 0, dark = (o.bright ?? 1) * 900 + f0 * 1.2, T = 13 * 2 ** (-(m - 33) / 17), parts: Mode[] = [];
  for (let n = 1; n < 26; n++) { const f = n * f0 * Math.sqrt(1 + B * n * n); if (f > Math.min(8000, k.sr * 0.42)) break; const a = (Math.exp(-f / dark) / n ** 0.55) * (n % 7 === 0 ? 0.25 : 1) * k.r(0.75, 1), t = T / (1 + 0.32 * (n - 1)), c = 1 + (0.0005 + old * 0.0042) * k.r(0.7, 1.2); parts.push([f, a, t * 0.42], [f * c, a * (0.42 + old * 0.4), t], [f / c, a * 0.24, t * 0.8]); }
  const x = k.norm(k.modes(d, parts)), h = k.lp(k.white(0.12), 420 + m * 9); k.norm(k.dec(h, 0.012, 0.002)); const w = k.norm(k.modes(0.35, [[98, 1, 0.16], [163, 0.7, 0.13], [241, 0.5, 0.1], [388, 0.3, 0.06]]));
  for (let i = 0; i < w.length; i++) x[i] += (h[i] ?? 0) * (0.16 + old * 0.12) + w[i] * (0.13 + old * 0.1);
  const a = Math.round(0.005 * k.sr); for (let i = 0; i < a; i++) x[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / a);
  return k.env(x, [[0, 1], [d - Math.min(1.2, d * 0.3), 1], [d, 0]]);
}
const glassBell = (k: Kit, f: number, d: number): Float32Array => k.dec(k.modes(d, [[f, 1, d], [f * 1.003, 0.6, d * 0.9], [f * 2.002, 0.32, d * 0.6], [f * 2.76, 0.22, d * 0.4], [f * 5.4, 0.1, d * 0.18]]), d * 0.5, 0.004);
/** A section of bowed or brass voices as a one-shot. */
export const section = (k: Kit, d: number, f: number, n: number, wob = 0.006): Float32Array => { const x = k.buf(d); for (let i = 0; i < n; i++) { const c = f * 2 ** (k.r(-9, 9) / 1200), t = k.tone(d, [[0, c * 0.985], [0.09, c], [d, c]], 1, wob); for (let j = 0; j < x.length; j++) x[j] += t[j]; } return k.norm(x); };
const TICK: Mode[] = [[1750, 1, 0.022], [2690, 0.7, 0.016], [4100, 0.45, 0.01], [830, 0.5, 0.02]];

export const SCORE = {
  // Airport announcement: the same rise and fall as the theme, but clean and harmless.
  chime: { dur: 5, sr: 32000, stereo: true, lufs: -22, vary: 0, bus: 'dry', *make(k) { for (const [t, f] of [[0.01, 587.3], [0.52, 880], [1.04, 698.5]] as const) k.add(k.dec(k.modes(2.2, [[f, 1, 2], [f * 2, 0.24, 1.2], [f * 2.76, 0.12, 0.5], [f * 4.07, 0.05, 0.25]]), 0.75, 0.006), t, 0.5); k.lp(k.hp(k.L, 380), 5200); if (k.R) k.lp(k.hp(k.R, 380), 5200); yield; k.echo([0.09, 0.19], 0.22, 2600); k.verb(2.8, 0.4, { damp: 2600, size: 1.4 }); } },
  seatbelt_ding: { dur: 2.4, sr: 24000, stereo: true, lufs: -25, vary: 0, make(k) { const f = 587.3; k.put(k.dec(k.modes(1.9, [[f, 1, 1.7], [f * 2, 0.2, 0.9], [f * 3.01, 0.09, 0.4]]), 0.5, 0.004), 0.005, 0.8); k.lp(k.hp(k.L, 340), 3200); if (k.R) k.lp(k.hp(k.R, 340), 3200); k.verb(0.35, 0.2, { damp: 2400, size: 0.35 }); } },
  piano_note: { dur: 6.5, sr: 32000, stereo: true, lufs: -22, takes: 2, vary: 0.004, *make(k) { const x = piano(k, 62, 5.4, { bright: 1.5, old: 1 }); k.add(x, 0.012, 0.8, -0.12); k.put(k.modes(0.2, [[310, 1, 0.05], [620, 0.5, 0.03]]), 0, 0.06); yield; k.verb(1.6, 0.18, { damp: 2600 }); } },
  stinger_soft: { dur: 7, sr: 32000, stereo: true, lufs: -21, vary: 0.004, bus: 'dry', *make(k) { k.put(piano(k, 38, 5.5), 0.01, 0.8, -0.2); k.put(piano(k, 45, 5), 0.02, 0.34, 0.2); yield; k.put(k.dec(k.tone(3, slide(74, 34, 1)), 0.6, 0.02), 0, 0.5); for (const [m, p] of [[81, -0.6], [82, 0.6], [69, 0.2]] as const) k.put(k.env(k.flutter(k.lp(k.hp(section(k, 5.6, mtof(m), 3), 300), 2600), 6, 0.35), [[0, 0], [1.3, 1], [2.4, 0.6], [5.6, 0]]), 0.1, m === 69 ? 0.12 : 0.09, p); yield; k.verb(4.2, 0.55, { damp: 2400, size: 1.6 }); } },
  stinger_hard: { dur: 6.5, sr: 32000, stereo: true, lufs: -10.5, vary: 0.006, bus: 'dry', *make(k) {
    k.put(thud(k, 92, 27, 0.42, 3), 0, 1); k.wide(() => k.sat(k.dec(k.lp(k.white(1), slide(7000, 220, 0.35)), 0.075, 0.0008), 3), 0, 0.55); yield;
    for (const [m, g, p] of [[26, 0.9, 0], [33, 0.7, -0.4], [38, 0.7, 0.4], [39, 0.6, -0.6], [44, 0.5, 0.6], [50, 0.42, -0.2], [51, 0.42, 0.3]] as const) { k.put(k.env(k.sat(k.norm(k.lp(section(k, 2.8, mtof(m), 3), [[0, 700], [0.04, 4200], [0.5, 1500], [2.8, 260]])), 2.2), [[0, 0], [0.018, 1], [0.25, 0.75], [2.8, 0]]), 0, 0.3 * g, p); yield; }
    for (const [m, p] of [[86, -0.8], [87, 0.8], [92, -0.4], [93, 0.4]] as const) k.put(k.env(k.flutter(section(k, 2.2, mtof(m), 2, 0.02), 12, 0.7), [[0, 0], [0.02, 1], [0.6, 0.5], [2.2, 0]]), 0, 0.075, p); yield; k.put(k.modes(3, k.plate(61, 30, 2.4, { slope: 0.4 })), 0.01, 0.3, 0.3); k.put(groan(k, 2.2, 370, 262), 0.05, 0.14, -0.5); yield; k.verb(3.6, 0.36, { damp: 2600, size: 1.6 });
  } },
  // The breath in, the drop, and three notes of the theme, wrong at the end.
  reveal: { dur: 9.5, sr: 32000, stereo: true, lufs: -13.5, vary: 0.004, bus: 'dry', *make(k) {
    const c = 1.75; k.wide(() => k.env(k.bp(k.white(c), [[0, 300], [c, 3800]], 0.7), [[0, 0], [1, 0.16], [c - 0.01, 1], [c, 0]]), 0, 0.34); for (const m of [38, 45, 50, 51, 57]) k.put(k.env(k.lp(section(k, c, mtof(m), 3), [[0, 300], [c, 3400]]), [[0, 0], [1, 0.2], [c - 0.01, 1], [c, 0]]), 0, 0.16, k.r(-0.7, 0.7)); yield;
    k.put(thud(k, 82, 29, 0.5, 3.4), c + 0.03, 0.95); k.wide(() => k.dec(k.hp(k.lp(k.pink(3), slide(900, 130, 1.4)), 50), 0.4, 0.004), c + 0.03, 0.8); k.put(k.modes(2.4, k.plate(73, 26, 2, { slope: 0.2 })), c + 0.03, 0.4); yield; [[74, 0.12], [81, 1.05], [82, 2.05]].forEach(([m, t], i) => { k.put(piano(k, m, 4.6, { bright: 1.4 }), c + t, 0.44, i * 0.2 - 0.2); k.put(glassBell(k, mtof(m), 4), c + t, 0.1, 0.4 - i * 0.3); }); yield;
    k.put(k.env(k.lp(section(k, 6.4, mtof(26), 4), 240), [[0, 0], [0.3, 1], [6.4, 0]]), c, 0.4); k.put(k.env(k.flutter(k.hp(section(k, 5, mtof(87), 3, 0.015), 600), 9, 0.6), [[0, 0], [2.2, 1], [5, 0]]), c + 1.3, 0.035, 0.5); yield; k.verb(5, 0.55, { damp: 2700, size: 1.8 });
  } },
  // ---- interface. Quiet, dry, low: felt and wood instead of electronics.
  ui_move: { dur: 0.09, lufs: -39, takes: 3, vary: 0.04, bus: 'ui', make(k) { k.put(k.dec(k.tone(0.08, 620), 0.007, 0.001), 0, 0.7); k.put(burst(k, 0.002, 1500, 6000), 0, 0.18); } },
  ui_select: { dur: 0.4, lufs: -29, takes: 2, vary: 0.01, bus: 'ui', make(k) { k.put(thud(k, 210, 120, 0.02), 0, 0.8); k.put(click(k, [[587, 1, 0.12], [880, 0.6, 0.1], [1760, 0.2, 0.04]], 0.35), 0.004, 0.6); } },
  ui_back: { dur: 0.36, lufs: -31, takes: 2, vary: 0.01, bus: 'ui', make(k) { k.put(thud(k, 170, 95, 0.024), 0, 0.8); k.put(click(k, [[440, 1, 0.1], [587, 0.4, 0.08]], 0.25), 0.004, 0.45); } },
  ui_open: { dur: 0.8, lufs: -30, vary: 0.02, bus: 'ui', make(k) { k.put(k.env(k.bp(k.pink(0.42), [[0, 260], [0.2, 1100], [0.42, 420]], 0.9), [[0, 0], [0.13, 1], [0.42, 0]]), 0, 0.5); k.put(k.dec(k.modes(0.7, [[146.8, 1, 0.7], [220, 0.5, 0.5], [440, 0.18, 0.3]]), 0.2, 0.02), 0.05, 0.7); k.put(burst(k, 0.003, 800, 4000), 0.12, 0.12); } },
  ui_type: { dur: 0.05, lufs: -41, takes: 4, vary: 0.07, bus: 'ui', make(k) { k.put(k.modes(0.045, [[k.v(1350, 0.06), 1, 0.012], [k.v(2650, 0.06), 0.6, 0.008], [310, 0.5, 0.014]]), 0, 0.8); k.put(burst(k, 0.0012, 1500, 7000), 0, 0.3); } },
  ui_tick: { dur: 0.08, lufs: -36, takes: 3, vary: 0.02, bus: 'ui', make(k) { k.put(click(k, TICK.map(([f, a, t]) => [f * 0.8, a, t]), 0.3), 0, 0.8); } },
  // An old departure board changing its mind.
  flap: { dur: 1.1, stereo: true, lufs: -24, takes: 3, vary: 0.05, bus: 'ui', make(k) { let t = 0; const n = 19; for (let i = 0; i < n; i++) { const p = k.r(-0.55, 0.55), g = k.r(0.5, 1); k.put(burst(k, k.r(0.002, 0.005), 700, 6500), t, 0.7 * g, p); k.put(k.modes(0.05, [[k.v(520, 0.1), 0.8, 0.02], [k.v(1280, 0.1), 1, 0.014], [k.v(2750, 0.1), 0.6, 0.01]]), t, 0.5 * g, p); if (i > n - 4) k.put(thud(k, 230, 140, 0.012), t, 0.35, p); t += 0.026 + 0.0026 * i + k.r(0, 0.014); } } },
  objective: { dur: 2.2, stereo: true, lufs: -26, vary: 0, bus: 'ui', make(k) { k.put(k.dec(k.modes(1.5, [[293.7, 1, 1.3], [587.3, 0.35, 0.8], [1174, 0.08, 0.3]]), 0.45, 0.008), 0, 0.6, -0.1); k.put(k.dec(k.modes(1.7, [[440, 1, 1.5], [880, 0.3, 0.8], [1760, 0.07, 0.3]]), 0.5, 0.008), 0.17, 0.62, 0.1); k.put(burst(k, 0.003, 600, 3000), 0, 0.09); k.verb(1.4, 0.22, { damp: 2600 }); } },
  evidence: { dur: 3.2, stereo: true, lufs: -25, vary: 0, bus: 'ui', make(k) { k.put(click(k, TICK, 0.8), 0, 0.42); k.put(click(k, TICK.map(([f, a, t]) => [f * 0.75, a, t * 1.4]), 0.6), 0.09, 0.5); k.put(k.env(k.bp(k.white(0.09), 3200, 1), [[0, 0], [0.04, 1], [0.09, 0]]), 0, 0.12); for (const [f, t, g, p] of [[293.7, 0.1, 0.5, 0], [466.2, 0.14, 0.4, -0.3], [880, 0.2, 0.28, 0.3], [932.3, 0.34, 0.2, -0.4]] as const) k.put(k.dec(k.modes(2.4, [[f, 1, 2.2], [f * 2, 0.2, 1], [f * 2.76, 0.1, 0.4]]), 0.75, 0.012), t, g, p); k.verb(2.6, 0.3, { damp: 2800, size: 1.3 }); } },
  decision: { dur: 4.4, stereo: true, lufs: -17.5, vary: 0, bus: 'ui', *make(k) { k.put(thud(k, 96, 42, 0.15, 3), 0, 0.9); k.put(k.modes(0.6, [[118, 0.8, 0.34], [187, 1, 0.26], [301, 0.9, 0.18], [470, 0.6, 0.12], [760, 0.3, 0.07]]), 0, 0.75); k.put(burst(k, 0.008, 300, 2600), 0, 0.4); yield; k.put(piano(k, 38, 3.8, { bright: 1.5 }), 0.015, 0.6); k.put(piano(k, 50, 3.4), 0.02, 0.25); k.put(k.env(k.lp(section(k, 3.8, mtof(38), 4), 520), [[0, 0], [0.4, 1], [3.8, 0]]), 0.05, 0.13); yield; k.verb(3, 0.36, { damp: 1700, size: 1.4 }); } },
  timer_tick: { dur: 0.3, lufs: -27, takes: 2, vary: 0.01, bus: 'ui', make(k) { k.put(click(k, TICK, 0.5), 0, 0.8); k.put(k.modes(0.2, [[196, 1, 0.09], [392, 0.5, 0.06]]), 0, 0.55); } },
  success: { dur: 3.6, stereo: true, lufs: -22, vary: 0, bus: 'ui', *make(k) { for (const [m, t, g, p] of [[53, 0, 0.55, -0.2], [60, 0.09, 0.45, 0.2], [69, 0.2, 0.5, 0], [72, 0.34, 0.4, 0.25]] as const) k.put(piano(k, m, 3, { bright: 1.2 }), t, g, p); yield; for (const m of [53, 60, 65]) k.put(k.env(k.lp(section(k, 3, mtof(m), 3), 900), [[0, 0], [0.6, 1], [3, 0]]), 0.05, 0.07, k.r(-0.5, 0.5)); k.verb(2.2, 0.3, { damp: 2600, size: 1.2 }); } },
  fail: { dur: 4, stereo: true, lufs: -20, vary: 0, bus: 'ui', *make(k) { k.put(thud(k, 80, 36, 0.2, 2.2), 0, 0.8); for (const [m, t, g] of [[46, 0, 0.55], [52, 0.01, 0.4], [45, 0.42, 0.6], [51, 0.43, 0.3]] as const) k.put(piano(k, m, 3.3), t, g); yield; k.put(k.env(k.lp(k.tone(2.8, [[0, 116.5], [0.4, 116.5], [0.7, 110], [2.8, 103]], 1, 0.01), 420), [[0, 0], [0.3, 1], [2.8, 0]]), 0, 0.16); k.verb(2.6, 0.34, { damp: 1700, size: 1.3 }); } },
} satisfies Record<string, Def>;

// ---------------------------------------------------------------- instruments for the composer
const N = 131072, SR = 24000, LD = N / SR;
/** A seamless ensemble: each overtone is a soft hill in the spectrum instead of a line, which is what many players together sound like. */
const pad = (m: number, amp: (n: number, f: number) => number, cents: number, noise: ((f: number) => number) | null, after?: (k: Kit) => void): Def => ({ dur: LD, sr: SR, stereo: true, loop: true, lufs: -24, *make(k) {
  const f0 = mtof(m), p: Partial3[] = []; for (let n = 1; n * f0 < 8500 && n < 60; n++) p.push([n * f0, amp(n, n * f0), n * f0 * (2 ** (cents / 1200) - 1) + 0.25]);
  const [a, b] = yield* k.spectral(N, noise, p); k.L.set(a); k.R!.set(b); after?.(k);
} });
const hill = (f: number, c: number, w: number): number => Math.exp(-0.5 * ((f - c) / w) ** 2);
const bow = (n: number, f: number): number => (1 / n ** 0.9) * (0.35 + hill(f, 290, 120) + 0.8 * hill(f, 480, 160) + 0.7 * hill(f, 1100, 400) + 0.5 * hill(f, 2600, 700)) * Math.exp(-f / 5200);
const sing = (n: number, f: number): number => (1 / n ** 0.6) * (0.12 + hill(f, 560, 130) + 0.7 * hill(f, 860, 150) + 0.16 * hill(f, 2500, 260) + 0.08 * hill(f, 3300, 300) + (n === 1 ? 0.5 : 0));
const shot = (dur: number, make: Make, takes = 1, lufs = -20): Def => ({ dur, sr: SR, lufs, takes, make });

export const PIANO_NOTES = [28, 34, 40, 46, 52, 58, 64, 70, 76, 82, 88], STRING_NOTES = [38, 45, 52, 58, 64, 70, 77], CHOIR_NOTES = [50, 58, 65, 74];
const INSTR: Record<string, Def> = {
  i_drone: { dur: N / SR, sr: SR, stereo: true, loop: true, lufs: -24, *make(k) { const p: Partial3[] = []; for (const [f, a] of [[36.71, 0.7], [36.95, 0.4], [73.42, 1], [73.71, 0.7], [110.1, 0.35], [146.8, 0.4], [147.4, 0.3], [220.2, 0.14], [293.7, 0.12], [440.4, 0.05]]) p.push([f, a, 0.35 + f * 0.0016]); const [a, b] = yield* k.spectral(N, (f) => 2.6 * hill(f, 95, 60) + 0.35 * Math.exp(-f / 500), p); k.L.set(k.breathe(a, [1, 2], 0.3)); k.R!.set(k.breathe(b, [1, 3], 0.3)); } },
  // The endless climb: eight octaves gliding up together, fading in below and out above. It rises for ever and gets nowhere.
  i_rise: { dur: 8, sr: SR, stereo: true, loop: true, lufs: -24, *make(k) {
    const n = k.n, T = 8;
    for (const [ratio, g, p] of [[1, 1, 0], [2 ** (6 / 12), 0.7, -0.5], [2 ** (1 / 12), 0.55, 0.55]] as const) for (const det of ratio === 1 ? [0.9985, 1.0015] : [1]) {
      let ph0 = k.rnd(); for (let o = 0; o < 8; o++) {
        const f0 = 27.5 * ratio * det * 2 ** o, x = k.buf(T); let ph = ph0;
        for (let i = 0; i < n; i++) { const u = i / n, f = f0 * 2 ** u, pos = (o + u) / 8, a = Math.sin(Math.PI * pos) ** 2 * (f < 9000 ? 1 : 0) / (1 + f / 1500); ph += f / k.sr; if (ph >= 1) ph -= 1; const s = Math.sin(6.2831853 * ph); x[i] = a * (s + 0.32 * Math.sin(12.5663706 * ph) + 0.18 * s * s * s); }
        k.add(x, 0, g * 0.2, p); ph0 = ph; yield;
      }
    }
  } },
  i_trem: pad(86, (n) => 1 / n, 22, (f) => 0.7 * hill(f, 3400, 1500), (k) => { for (const c of [k.L, k.R!]) { k.breathe(c, [61, 58, 67], 0.75); k.breathe(c, [2, 3], 0.4); } }),
  i_trem2: pad(87, (n) => 1 / n, 26, null, (k) => { for (const c of [k.L, k.R!]) { k.breathe(c, [55, 63, 70], 0.8); k.breathe(c, [1, 4], 0.6); } }),
  i_air: { dur: LD, sr: SR, stereo: true, loop: true, lufs: -24, *make(k) { const [a, b] = yield* k.spectral(N, (f) => hill(f, 590, 45) + 0.8 * hill(f, 880, 55) + 0.5 * hill(f, 1175, 80) + 0.1 * hill(f, 2700, 900)); k.L.set(k.breathe(a, [1, 2, 5], 0.55)); k.R!.set(k.breathe(b, [2, 3], 0.55)); } },
  i_spic: { ...shot(0.6, (k) => { const f = mtof(38), x = k.lp(section(k, 0.5, f, 4, 0.01), [[0, 4200], [0.05, 2500], [0.4, 700]]); k.put(k.ring(k.env(x, [[0, 0], [0.009, 1], [0.07, 0.55], [0.32, 0.06], [0.5, 0]]), [[215, 0.008, 0.05], [390, 0.008, 0.04], [620, 0.005, 0.03]], 1), 0, 1); k.put(burst(k, 0.008, 1200, 6500, 0.002), 0, 0.2); }, 4), vary: 0.003 },
  i_spic2: { ...shot(0.45, (k) => { const f = mtof(50), x = k.lp(section(k, 0.4, f, 4, 0.01), [[0, 4600], [0.05, 2600], [0.3, 700]]); k.put(k.ring(k.env(x, [[0, 0], [0.007, 1], [0.05, 0.5], [0.22, 0.05], [0.4, 0]]), [[290, 0.02, 0.04], [480, 0.015, 0.035]], 1), 0, 1); k.put(burst(k, 0.006, 1500, 7500, 0.002), 0, 0.18); }, 4), vary: 0.003 },
  i_drum: shot(1.8, (k) => { k.put(thud(k, 104, 56, 0.12, 2.6), 0, 0.9); k.put(k.modes(0.8, [[68, 0.8, 0.6], [109, 0.8, 0.4], [147, 0.7, 0.32], [183, 0.6, 0.25], [246, 0.45, 0.18], [331, 0.3, 0.12]]), 0, 0.7); k.put(burst(k, 0.016, 200, 3000), 0, 0.85); k.verb(1.4, 0.2, { damp: 1500 }); }, 3, -17),
  i_tom: shot(1, (k) => { k.put(thud(k, 178, 104, 0.09, 1.8), 0, 1); k.put(k.modes(0.4, [[122, 1, 0.3], [194, 0.5, 0.2], [263, 0.3, 0.14]]), 0, 0.5); k.put(burst(k, 0.005, 500, 4500), 0, 0.3); k.verb(0.9, 0.16, { damp: 2200 }); }, 3, -19),
  i_tick: shot(0.25, (k) => { k.put(click(k, [[690, 1, 0.03], [1430, 0.8, 0.02], [2300, 0.5, 0.012], [3900, 0.25, 0.008]], 0.8), 0, 0.8); }, 4, -27),
  i_pulse: shot(0.7, (k) => { k.put(k.lp(k.sat(k.env(k.tone(0.6, [[0, 82], [0.03, 73.4], [0.6, 73.4]], 1), [[0, 0], [0.01, 1], [0.1, 0.42], [0.6, 0]]), 1.6), [[0, 1300], [0.12, 420], [0.6, 200]]), 0, 1); }, 1, -20),
  i_beat: shot(0.65, (k) => { k.put(lub(k), 0, 1); k.put(dub(k), 0.27, 0.6); }, 1, -20),
  i_braam: { dur: 5, sr: SR, stereo: true, lufs: -15, *make(k) { for (const [m, g, p] of [[26, 1, 0], [38, 0.8, -0.35], [38.1, 0.8, 0.35], [45, 0.5, 0.15], [50, 0.32, -0.15]] as const) { k.put(k.env(k.sat(k.norm(k.pk(k.lp(section(k, 3.8, mtof(m), 3), [[0, 220], [0.1, 1900], [0.7, 1000], [3.8, 190]]), 420, 1.2, 5)), 2.4), [[0, 0], [0.05, 0.9], [0.5, 1], [1.6, 0.6], [3.8, 0]]), 0, 0.4 * g, p); yield; } k.put(thud(k, 80, 32, 0.3, 2.4), 0, 0.5); k.verb(2.8, 0.3, { damp: 1500, size: 1.5 }); } },
  i_swell: { dur: 3, sr: SR, stereo: true, lufs: -21, *make(k) { const d = 2.95, e: [number, number][] = [[0, 0], [1.6, 0.16], [2.6, 0.6], [2.93, 1], [d, 0]]; k.wide(() => k.env(k.bp(k.white(d), [[0, 260], [d, 3300]], 0.7), e), 0, 0.5); yield; for (const m of [50, 57, 58, 65]) k.put(k.env(k.lp(section(k, d, mtof(m), 3), [[0, 300], [d, 2900]]), e), 0, 0.2, k.r(-0.7, 0.7)); } },
  i_bell: { dur: 5, sr: SR, lufs: -22, make(k) { k.put(glassBell(k, mtof(74), 4.8), 0, 1); k.put(burst(k, 0.003, 800, 4000), 0, 0.03); } },
};
for (const m of PIANO_NOTES) INSTR[`p${m}`] = shot(m < 50 ? 7 : m < 72 ? 6 : 4.5, (k) => { k.add(piano(k, m, k.dur - 0.05), 0, 0.8); }, 1, -20);
for (const m of STRING_NOTES) INSTR[`s${m}`] = pad(m, bow, 19, (f) => 0.1 * hill(f, 1900, 1100));
for (const m of CHOIR_NOTES) INSTR[`c${m}`] = pad(m, sing, 34, (f) => 0.5 * hill(f, 900, 500) + 0.12 * hill(f, 2800, 700));
export const INSTRUMENTS = INSTR;
