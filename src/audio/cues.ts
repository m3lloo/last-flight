// The score. One melody runs through the whole game: D A Bb A F E, a rise, a sigh, and a fall that stops one step before home.
// The menu plays it alone at a piano, the danger music chops it into a running figure, warmth and hope turn it to major,
// and only the finale and the credits are allowed to finish it.
import type { MusicId } from '../story/catalog';
import { chord, KIT, lead, up, type Band, type Chord } from './band';
import { pick, rand } from './play';

type Note = readonly [beat: number, dur: number, midi: number];
/** Writes bar number i. May change tempo and bar length for this bar. */
type Score = (b: Band, i: number) => void;
export interface Cue { need: readonly string[]; more?: readonly string[]; /** dB, so all cues sit right next to each other. */ vol: number; bpm: number; beats?: number; /** Seconds to come in and to leave. */ in: number; out: number; /** Has its own beat, so the panic layer adds no second one. */ drives?: boolean; score(): Score }

const THEME: Note[][] = [[[0, 1, 62], [1, 3, 69]], [[0, 2, 70], [2, 2, 69]], [[0, 3, 65], [3, 1, 67]], [[0, 4, 64]], [[0, 1, 62], [1, 3, 69]], [[0, 2, 72], [2, 2, 70]], [[0, 1.5, 69], [1.5, 0.5, 67], [2, 2, 65]], [[0, 4, 64]]];
const THEME_CH = ['Dm', 'BbM7', 'Gm7', 'A', 'Dm/F', 'Gm', 'Dm/A', 'A7'];
const BRIGHT: Note[][] = [[[0, 1, 62], [1, 3, 69]], [[0, 2, 71], [2, 2, 69]], [[0, 3, 66], [3, 1, 67]], [[0, 4, 64]], [[0, 1, 62], [1, 3, 69]], [[0, 2, 74], [2, 2, 71]], [[0, 1.5, 69], [1.5, 0.5, 67], [2, 2, 66]], [[0, 4, 64]]];
const BRIGHT_CH = ['D', 'GM7', 'Bm7', 'A', 'D/F#', 'G', 'D/A', 'A7'], BRIGHT_F = ['F', 'BbM7', 'Dm7', 'C', 'F/A', 'Bb', 'F/C', 'C7'];
const BRIDGE: Note[][] = [[[0, 2, 74], [2, 2, 72]], [[0, 4, 69]], [[0, 1, 70], [1, 1, 72], [2, 2, 74]], [[0, 4, 69]], [[0, 1, 67], [1, 3, 70]], [[0, 4, 65]], [[0, 2, 64], [2, 2, 67]], [[0, 4, 69]]];
const BRIDGE_CH = ['Bb', 'F/A', 'Gm7', 'Dm/F', 'EbM7', 'Bb/D', 'Gm6', 'A7'];

const bass = (c: Chord, lo = 33): number => up(c.bass, lo);
/** Keeps the shape of a chord part between bars. */
const voices = (n: number, lo: number, hi: number) => { let p: number[] = []; return (c: Chord): number[] => (p = lead(c, n, lo, hi, p)); };
const tune = (b: Band, bar: readonly Note[], vel: number, o: { up?: number; echo?: boolean; octave?: boolean; ring?: number; skip?: number } = {}): void => {
  bar.forEach(([t, d, m], i) => {
    if (o.skip && i && Math.random() < o.skip) return; const n = m + (o.up ?? 0), late = i && d >= 2 ? rand(0, 0.05) : 0;
    b.piano(t + late, n, d + (o.ring ?? 0.8), vel * (d >= 3 ? 1.06 : 0.94)); if (o.octave) b.piano(t + late + 0.02, n - 12, d + 0.5, vel * 0.5); if (o.echo && d >= 2) b.piano(t + 1.5, n + 12, 2, vel * 0.32, 0.45);
  });
};
const sing = (b: Band, g: 'str' | 'cho', bar: readonly Note[], vel: number, shift = 0, stretch = 1): void => { for (const [t, d, m] of bar) b.bow(g, t * stretch, m + shift, d * stretch + 0.12, vel * (d >= 3 ? 1.08 : 1), { a: 0.28, r: 0.55 }); };
/** Left hand: root, fifth, tenth, the way a tired person plays at night. */
const left = (b: Band, c: Chord, vel: number, full = true): void => { const r = bass(c), third = up(c.pcs[1], r + 13), fifth = up(c.pcs[2], r + 4); b.piano(0, r, b.beats, vel); if (!full) return; b.piano(1, fifth, b.beats - 1, vel * 0.7); if (Math.random() < 0.75) b.piano(2, third, 2, vel * 0.72); if (Math.random() < 0.4) b.piano(3, fifth, 1, vel * 0.5); };
/** Broken chords in quavers, up and back, never quite the same. */
const arp = (b: Band, c: Chord, vel: number, lo = 50, step = 0.5): void => { const r = bass(c, 36), n: number[] = [], len = Math.round(b.beats / step); for (let m = lo; n.length < 5; m++) if (c.pcs.includes(m % 12)) n.push(m); b.piano(0, r, b.beats, vel * 1.15); const path = pick([[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 2, 4, 3, 1], [0, 1, 3, 2, 4, 2, 3, 1]]); for (let i = 1; i < len; i++) if (Math.random() < 0.93) b.piano(i * step, n[path[i % 8]], 1.6, vel * (i % 2 ? 0.62 : 0.8)); };
/** The melody as a six-note engine, bent to fit any chord. */
const motif = (c: Chord, lo: number): number[] => { const r = up(c.root, lo); return (c.minor ? [0, 7, 8, 7, 3, 2] : c.dom || c.root === 9 ? [0, 7, 8, 7, 4, 1] : [0, 7, 9, 7, 4, 2]).map((s) => r + s); };
const cell = (c: Chord, lo: number): number[] => { if (c.bass === c.root) return motif(c, lo); const r = up(c.bass, lo), t = lead(c, 3, r + 1, r + 14); return [r, t[1], t[2], t[1], t[0], t[1]]; };

const { piano: P, str: S, cho: C, spic: SP, drums: DR } = KIT, LOW = ['s38', 's45', 's52', 's58', 's64'];

export const CUES: Record<Exclude<MusicId, 'none'>, Cue> = {
  // A piano in an empty departure hall.
  menu: { need: [...P, ...S], more: [...C, 'i_air', 'i_bell'], vol: 0, bpm: 57, in: 0.05, out: 2.5, score() {
    const FORM = ['solo', 'join', 'bridge', 'high', 'rest', 'full', 'tail'], mid = voices(3, 50, 67), wide = voices(4, 50, 72), choir = voices(3, 55, 72);
    return (b, i) => {
      const part = FORM[Math.floor(i / 8) % 7], k = i % 8, br = part === 'bridge', c = chord(part === 'rest' ? ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'Asus', 'A'][k] : (br ? BRIDGE_CH : THEME_CH)[k]);
      b.bpm = 57 * (k === 7 ? 0.86 : k === 6 ? 0.95 : 1); if (k === 0) { b.tone('str', part === 'full' ? 5200 : 2400, 4); b.bed('i_air', part === 'rest' || part === 'high' ? 0.16 : 0.07, 6); if (part === 'solo' || part === 'high' || part === 'tail') { b.release('pad', 3); b.release('low', 3); b.hold('cho', 'choir', [], 0, 1, 3); } }
      if (part === 'solo') { left(b, c, 0.3); tune(b, THEME[k], 0.52); }
      else if (part === 'join') { left(b, c, 0.32); tune(b, THEME[k], 0.55, { octave: k > 3 }); b.hold('str', 'pad', mid(c), 0.2, 2, 2.2); }
      else if (br) { arp(b, c, 0.3); sing(b, 'str', BRIDGE[k], 0.34); b.hold('str', 'pad', mid(c), 0.17, 1.6, 2); b.hold('str', 'low', [bass(c, 36)], 0.24, 1.4, 2); }
      else if (part === 'high') { left(b, c, 0.24, k % 2 === 0); tune(b, THEME[k], 0.38, { up: 12, echo: true, skip: 0.12 }); if (k % 4 === 0) b.hit('i_bell', 0, 0.16, 74, 0.4); }
      else if (part === 'rest') { if (k % 2 === 0) b.hold('str', 'pad', wide(c), 0.26, 3, 3); if (k === 2 || k === 5) { b.piano(1, 62, 1.5, 0.3); b.piano(2, 69, 4, 0.36); } if (k === 7) b.piano(0, 73, 4, 0.24); }
      else if (part === 'full') { left(b, c, 0.4); tune(b, THEME[k], 0.55, { octave: true }); sing(b, 'str', THEME[k], 0.3, k > 3 ? 12 : 0); b.hold('str', 'pad', wide(c), 0.22, 1.6, 2); b.hold('str', 'low', [bass(c, 36)], 0.3, 1.4, 2); b.hold('cho', 'choir', choir(c), 0.2, 2, 2.4); }
      else if (k < 6) { left(b, c, 0.26 - k * 0.015, k < 4); tune(b, THEME[k], 0.44 - k * 0.03, { skip: 0.15 + k * 0.05 }); }
    };
  } },

  // Night flight: a huge dark sky and a small light in it.
  intro: { need: ['i_drone', 'i_swell', 'i_drum', ...LOW, 's70', 'p28', 'p40', 'p64', 'p70'], more: [...C, ...P, 's77', 'i_air', 'i_braam', 'i_bell'], vol: 0, bpm: 63, in: 0.05, out: 1.6, score() {
    const pad = voices(3, 50, 66), high = voices(3, 62, 80), CH = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'Asus', 'A', 'Dm/F', 'Dm/F', 'Gm', 'Gm', 'Dm/A', 'Dm/A', 'Eb', 'A'];
    return (b, i) => {
      const k = i % 16, c = chord(CH[k]), big = Math.floor(i / 16) % 2 === 1;
      if (i === 0) { b.bed('i_drone', 0.55, 0.6); b.piano(0, 26, 8, 0.6); b.hit('i_drum', 0, 0.55); b.piano(2, 62, 2, 0.4); b.piano(3, 69, 5, 0.46); b.tone('str', 1500, 0.1); }
      if (k === 0 && i) { b.tone('str', big ? 6000 : 3000, 6); b.bed('i_air', big ? 0.2 : 0.1, 5); }
      if (k === 2 && !i) b.tone('str', 4000, 10);
      if (k % 2 === 0) { b.hold('str', 'low', [bass(c, 26 + 12), bass(c, 38) + 7], 0.3, 1.8, 2); b.hold('str', 'pad', pad(c), i ? 0.28 : 0.2, 2, 2.4); if (k % 4 === 0) { b.hit('i_drum', 0, i ? 0.6 : 0.4); b.piano(0, bass(c, 26), 6, 0.42); } }
      // The theme at half speed.
      if (i > 1) { for (const [t, d, m] of THEME[k >> 1]) { if (t >= 2 !== (k % 2 === 1)) continue; const t2 = (t % 2) * 2; b.bow(k < 8 ? 'str' : 'cho', t2, m, d * 2 + 0.2, 0.34, { a: 0.7, r: 1 }); if (big) b.bow('str', t2, m - 12, d * 2 + 0.2, 0.3, { a: 0.6, r: 1 }); } }
      if (big && k % 2 === 0) b.hold('cho', 'choir', high(c).slice(0, 2), 0.18, 2.4, 2.6); if (big && k % 8 === 7) b.hit('i_swell', 1, 0.3, 50); if (big && k === 0) b.hit('i_braam', 0, 0.26);
      if (k % 4 === 3) for (const [t, m] of [[0.5, 74], [1.5, 81], [2.5, 77]] as const) if (Math.random() < 0.7) b.piano(t, m, 3, 0.22, rand(-0.5, 0.5));
    };
  } },

  // Two notes that do not trust each other.
  unease: { need: ['i_drone', ...P, ...LOW], more: ['i_air', 'i_tick', 'i_bell', 'i_trem2', 's70'], vol: 0, bpm: 50, in: 1.5, out: 2.5, score() {
    const PAIRS = [[69, 70], [74, 75], [77, 76], [70, 69], [62, 63], [81, 80]], LOWS = [[38, 45, 53], [38, 46, 53], [37, 45, 52], [39, 46, 55], [38, 44, 53], [36, 45, 51]]; let h = 0;
    return (b, i) => {
      if (i === 0) { b.bed('i_drone', 0.36, 3); b.bed('i_air', 0.14, 6); b.tone('str', 1300, 0.1); }
      if (i % 3 === 0) { h = i ? (h + pick([1, 2, 5])) % 6 : 0; b.hold('str', 'low', LOWS[h], rand(0.2, 0.3), 3.2, 3.6); b.bed('i_drone', h ? 0.24 : 0.4, 5); }
      if (i % 2 === 0) { const [x, y] = pick(PAIRS), t = pick([0, 0.5, 1]), o = pick([0, 0, -12]); b.piano(t, x + o, 3, 0.36); b.piano(t + pick([0.75, 1, 1.5]), y + o, 4, 0.28); if (Math.random() < 0.4) b.piano(t + 3, x + o + 12, 3, 0.16); }
      else if (Math.random() < 0.55) b.piano(pick([0, 1.5]), pick([26, 33, 32]), 5, 0.36);
      // A clock that is not sure of itself.
      if (i % 8 >= 4) for (let t = 0; t < 4; t++) if (Math.random() < 0.8) b.hit('i_tick', t + rand(-0.02, 0.05), 0.22 * (t % 2 ? 0.6 : 1), undefined, 0.5);
      if (i % 5 === 4) b.bow('str', 0, pick([74, 75, 68]), 4, 0.11, { a: 2, r: 2, bend: pick([-0.5, 0.4, 1]) }); if (i % 11 === 7) b.hit('i_bell', 2, 0.16, 63, -0.5); b.bed('i_trem2', i % 12 > 8 ? 0.045 : 0, 6);
    };
  } },

  // Something very large is standing just outside the light.
  dread: { need: ['i_drone', ...LOW, 'i_drum', 'p28', 'p34', 'p40'], more: ['i_trem2', 'i_trem', 'i_braam', 'i_bell', 'i_swell', 's70', ...C], vol: 0, bpm: 44, in: 0.8, out: 2.5, score() {
    const CL = [[38, 45, 51], [38, 44, 51, 52], [37, 44, 50, 51], [38, 45, 46, 57], [36, 43, 49, 50], [38, 41, 47, 48]]; let last = 0;
    return (b, i) => {
      if (i === 0) { b.bed('i_drone', 0.8, 1.6); b.tone('str', 900, 0.1); b.tone('cho', 1200, 0.1); b.piano(0, 26, 5, 0.6); b.hit('i_drum', 0, 0.5); }
      const wave = i % 10; if (wave === 0 && i) b.bed('i_drone', 0.7, 4); if (wave === 5) b.tone('str', 2600, 12); if (wave === 9) b.tone('str', 800, 5);
      if (i % 2 === 0) { let n = Math.floor(Math.random() * CL.length); if (n === last) n = (n + 1) % CL.length; last = n; b.hold('str', 'mass', CL[n], 0.2 + wave * 0.022, 3.4, 3.8); }
      // Strings that sink while you listen.
      if (i % 4 === 2) { const m = pick([62, 63, 57]); b.bow('str', 0, m, 6, 0.16, { a: 2.5, r: 2, bend: -1 }); b.bow('str', 0.4, m + 1, 6, 0.13, { a: 3, r: 2, bend: -2, pan: 0.5 }); }
      if (wave === 3 || wave === 7) { b.hit('i_drum', 0, 0.44); b.hit('i_drum', rand(0.42, 0.5), 0.28); b.piano(0, pick([26, 27, 32]), 5, 0.5); } if (wave === 6) { b.piano(1, 62, 3, 0.26); b.piano(2, 69, 4, 0.24); b.piano(3, 68, 4, 0.2); }
      if (wave === 8) { b.hit('i_swell', rand(0, 0.4), 0.42, 44); } if (wave === 9) b.hit('i_braam', 1, 0.24, 25); b.bed('i_trem2', wave > 5 && wave < 9 ? 0.09 : 0.012, 5); if (i > 6) b.hold('cho', 'dark', i % 4 < 2 ? [50, 51] : [49, 56], 0.13, 4, 4);
    };
  } },

  // The clock runs, and the figure underneath is the melody with all its feeling taken out.
  tension: { need: ['i_pulse', 'i_tick', ...SP, ...LOW, 'i_drum'], more: ['i_trem', 'i_tom', 'i_swell', 's70', 's77', ...P, 'i_drone'], vol: 0, bpm: 97, in: 0.3, out: 1.4, drives: true, score() {
    const CH = ['Dm', 'Dm', 'Bb', 'Gm', 'Dm', 'Dm', 'Eb', 'A'], pad = voices(3, 50, 65); let n = 0;
    return (b, i) => {
      const k = i % 36, c = chord(CH[(i >> 1) % 8]), r = up(c.bass, 33), lvl = k < 4 ? 0 : k < 12 ? 1 : k < 20 ? 2 : k < 32 ? 3 : 0;
      if (k === 0) { b.hit('i_drum', 0, 0.7); b.bed('i_drone', 0.24, 2); b.tone('str', 1900, 1); } if (k === 12) b.tone('str', 4200, 14); if (k === 32) { b.hit('i_drum', 0, 0.8); b.tone('str', 1500, 1); }
      for (let t = 0; t < 8; t++) if (t % 8 === 0 || t === 3 || t === 6 || Math.random() < 0.72) b.hit('i_pulse', t / 2, (t % 8 === 0 ? 0.62 : t === 3 || t === 6 ? 0.5 : 0.3), r);
      for (let t = 0; t < 16; t++) if (t % 4 === 2 || Math.random() < 0.12 + lvl * 0.12) b.hit('i_tick', t / 4, t % 4 === 2 ? 0.5 : 0.24, undefined, t % 2 ? 0.45 : -0.45);
      if (lvl) { const f = cell(c, 50); for (let t = 0; t < 8; t++, n++) { b.hit('i_spic2', t / 2, (n % 6 === 0 ? 0.42 : 0.27) * (0.7 + lvl * 0.13), f[n % 6], -0.3); if (lvl === 3 && n % 2 === 0) b.hit('i_spic2', t / 2, 0.24, f[(n + 3) % 6] + 12, 0.4); } }
      if (lvl > 1 && i % 2 === 0) b.hold('str', 'pad', pad(c), 0.13 + lvl * 0.035, 2, 1.6); else if (!lvl) b.release('pad', 1.5); if (lvl === 3) { if (i % 2 === 0) b.hit('i_drum', 0, 0.55); b.hit('i_tom', 2.5, 0.32); b.hit('i_tom', 3.25, 0.24); }
      b.bed('i_trem', lvl === 3 ? 0.075 : lvl === 2 ? 0.03 : 0, 5); if (k === 31) b.hit('i_swell', 4 - 2.95 / b.spb, 0.42, 50);
      if (lvl > 1) b.bow('str', 0, motif(c, 50)[i % 6], 4, 0.2, { a: 0.5, r: 0.6 });
    };
  } },

  // Run.
  chase: { need: ['i_drum', 'i_tom', 'i_tick', ...SP, 'i_braam', ...LOW], more: ['i_trem', 'i_rise', 'i_swell', 'i_pulse', 's70', 's77', ...C, 'p28', 'p34'], vol: 0, bpm: 316, beats: 6, in: 0.02, out: 0.9, drives: true, score() {
    const CH = ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'F', 'Eb', 'A'], pad = voices(3, 50, 67);
    return (b, i) => {
      const k = i % 72, c = chord(CH[(i >> 1) % 8]), low = cell(c, 34), hi = cell(c, 50), rest = k >= 40 && k < 48, full = k >= 24 && !rest, end = i % 8 === 7;
      if (k === 0) { b.hit('i_braam', 0, 0.66); b.hit('i_drum', 0, 1); b.tone('str', 3600, 0.5); } if (k === 24 || k === 48) { b.tone('str', 7000, 2); b.hit('i_braam', 0, 0.7, k === 48 ? 26 : 22); b.hit('i_drum', 0, 1); }
      if (k === 40) { b.tone('str', 1300, 1); b.bed('i_rise', 0.34, 6); b.hit('i_drum', 0, 1); } if (k === 48) b.bed('i_rise', 0, 0.4); if (k === 45) b.hit('i_swell', 18 - 2.95 / b.spb, 0.62, 50);
      for (let t = 0; t < 6; t++) { b.hit('i_spic', t, (t === 0 ? 0.62 : t === 3 ? 0.5 : 0.36) * (rest ? 0.6 : 1), low[t], -0.15); if (k >= 8 && !rest) b.hit('i_spic2', t, (t % 3 ? 0.26 : 0.4), hi[t], 0.35); }
      if (rest) { b.hit('i_drum', 0, 0.5); if (k % 2) b.hit('i_drum', 4, 0.3); b.release('pad', 1); return void b.hold('cho', 'choir', [], 0, 1, 1); }
      // Two against three: the drums count the bar in another way than the strings.
      b.hit('i_drum', 0, 0.8); if (i % 2) { b.hit('i_tom', 2, 0.42, undefined, -0.4); b.hit('i_tom', 4, 0.5, undefined, 0.4); } else b.hit('i_drum', 3, 0.42); if (end) for (let t = 2; t < 6; t += 0.5) b.hit(t < 4 ? 'i_tom' : 'i_drum', t, 0.26 + t * 0.07, undefined, t % 1 ? 0.3 : -0.3);
      for (let t = 0; t < 6; t++) if (t % 3 !== 0 || Math.random() < 0.3) b.hit('i_tick', t, 0.42, undefined, t % 2 ? 0.55 : -0.55);
      if (i % 2 === 0) { b.hold('str', 'pad', pad(c), full ? 0.27 : 0.15, 0.5, 0.7); if (full) b.hold('cho', 'choir', pad(c).slice(1), 0.24, 0.6, 0.8); }
      if (full && i % 2 === 0) sing(b, 'str', THEME[(i >> 1) % 8].map(([t, d, m]) => [t, d, m] as const), 0.44, 0, 3); if (full && i % 2 === 0) sing(b, 'str', THEME[(i >> 1) % 8], 0.3, 12, 3);
      b.bed('i_trem', k >= 16 ? 0.1 : 0.04, 2);
    };
  } },

  // The most beautiful thing anyone has ever seen, and it is killing them.
  sunrise: { need: [...S, ...C, 'i_swell', 'i_trem', 'i_air', 'i_drone'], more: ['i_rise', 'i_bell', 'i_trem2', 'i_drum', 'i_braam'], vol: 0, bpm: 60, in: 0.02, out: 1.2, score() {
    // Four bright chords a minor third apart. Each is pure, but together they have no ground.
    const CH = ['Dadd9', 'Fadd9', 'Abadd9', 'Badd9', 'Dadd9', 'Bbadd9', 'Gadd9', 'A'], lo = voices(3, 38, 56), hi = voices(4, 60, 80), ch = voices(4, 54, 76);
    return (b, i) => {
      const c = chord(CH[(i >> 1) % 8]), g = Math.min(1, 0.45 + i * 0.05);
      if (i === 0) { b.hit('i_swell', 0, 0.55, 50); b.tone('str', 1400, 0.1); b.tone('cho', 1800, 0.1); b.bed('i_drone', 0.4, 2); b.bed('i_trem', 0.12, 3); b.bed('i_air', 0.3, 3); } if (i === 1) { b.tone('str', 9000, 7); b.tone('cho', 9000, 8); }
      if (i === 2) b.bed('i_rise', 0.16, 16); if (i === 8) { b.bed('i_rise', 0.34, 24); b.bed('i_trem2', 0.07, 20); }
      if (i % 2 === 0) { b.hold('str', 'lo', lo(c), 0.36 * g, 1.6, 2); b.hold('str', 'hi', hi(c), 0.34 * g, 2, 2.4); b.hold('cho', 'ch', ch(c), 0.4 * g, 1.8, 2.4); if (i > 3) b.hit('i_drum', 0, 0.4 * g); }
      if (i > 1) { const s = c.root > 8 ? c.root - 14 : c.root - 2; if (i % 2 === 0) { b.bow('cho', 0, 62 + s, 2, 0.34, { a: 0.6, r: 1 }); b.bow('cho', 1, 69 + s, 6, 0.42, { a: 0.6, r: 1.6 }); b.hit('i_bell', 0, 0.26, 74 + s, -0.4); b.hit('i_bell', 1, 0.28, 81 + s, 0.4); } else b.hit('i_bell', rand(0, 2), 0.14, 86 + s, rand(-0.6, 0.6)); }
    };
  } },

  // For everyone who did not get on.
  sorrow: { need: [...P, ...S], more: [...C, 'i_air'], vol: 0, bpm: 50, in: 0.1, out: 3, score() {
    const CH = ['Dm', 'Dm/C', 'BbM7', 'Gm', 'Dm/A', 'Em7b5', 'Asus', 'A'], CH2 = ['Bb', 'C', 'Am7', 'Dm', 'Gm7', 'Bb', 'Em7b5', 'A7'];
    // The theme at half speed, leaning on every note it has to leave.
    const SONG: Note[][] = [[[0, 2, 62], [2, 2.1, 69]], [[0, 4, 69]], [[0, 3, 70], [3, 1, 69]], [[0, 2, 67], [2, 2, 65]], [[0, 4, 65]], [[0, 3, 64], [3, 1, 67]], [[0, 4, 62]], [[0, 4, 61]]];
    const SONG2: Note[][] = [[[0, 3, 74], [3, 1, 72]], [[0, 2, 72], [2, 2, 67]], [[0, 2, 72], [2, 2, 76]], [[0, 4, 69]], [[0, 3, 70], [3, 1, 69]], [[0, 2, 69], [2, 2, 65]], [[0, 4, 67]], [[0, 2, 67], [2, 2, 64]]];
    const pad = voices(3, 50, 65), choir = voices(3, 55, 72);
    return (b, i) => {
      const part = Math.floor(i / 8) % 5, k = i % 8, two = part === 2 || part === 3, c = chord((two ? CH2 : CH)[k]), song = (two ? SONG2 : SONG)[k]; b.bpm = 50 * (k === 7 ? 0.87 : 1);
      if (k === 0) { b.tone('str', part === 3 ? 5600 : 2900, 4); b.bed('i_air', part === 0 ? 0.08 : 0.04, 5); if (part === 4 || part === 0) { b.release('pad', 3); b.release('low', 3); } if (part !== 3) b.hold('cho', 'choir', [], 0, 1, 3); }
      const soft = (v: number) => { b.piano(0, bass(c), 4, v); const u = lead(c, 3, 53, 67); u.forEach((m, j) => b.piano(1 + j * 0.03, m, 1.6, v * 0.62)); if (Math.random() < 0.8) u.forEach((m, j) => b.piano(2.5 + j * 0.03, m, 1.4, v * 0.46)); };
      if (part === 0) { soft(0.3); song.forEach(([t, d, m]) => b.piano(t, m + 12, d + 0.6, 0.38)); }
      else if (part === 1) { soft(0.3); sing(b, 'str', song, 0.42, 0); b.hold('str', 'low', [bass(c, 36)], 0.2, 2, 2.4); }
      else if (two) { if (part === 2) soft(0.32); else arp(b, c, 0.3); sing(b, 'str', song, 0.4, 0); b.hold('str', 'pad', pad(c), part === 3 ? 0.27 : 0.18, 2, 2.4); b.hold('str', 'low', [bass(c, 36)], 0.28, 1.8, 2.4); if (part === 3) { b.hold('cho', 'choir', choir(c), 0.24, 2.2, 2.6); sing(b, 'str', song, 0.22, -12); } }
      else { if (k % 2 === 0) b.piano(0, bass(c), 6, 0.24); song.forEach(([t, d, m]) => { if (Math.random() < 0.85) b.piano(t, m, d + 1, 0.32 - k * 0.012); }); }
    };
  } },

  // A shared blanket. The melody has gone to F major and slowed to a waltz.
  warmth: { need: [...P, ...S], more: [...C, 'i_bell', 'i_air'], vol: 0, bpm: 88, beats: 3, in: 0.1, out: 2.8, score() {
    const SONG: Note[][] = [[[0, 1, 65], [1, 2, 72]], [[0, 2, 74], [2, 1, 72]], [[0, 2, 69], [2, 1, 70]], [[0, 3, 67]], [[0, 1, 65], [1, 2, 72]], [[0, 2, 77], [2, 1, 74]], [[0, 1, 72], [1, 1, 70], [2, 1, 69]], [[0, 3, 67]], [[0, 1, 65], [1, 2, 70]], [[0, 2, 69], [2, 1, 67]], [[0, 1, 65], [1, 2, 69]], [[0, 3, 62]], [[0, 1, 62], [1, 1, 65], [2, 1, 70]], [[0, 2, 69], [2, 1, 65]], [[0, 2, 67], [2, 1, 64]], [[0, 3, 65]]];
    const CH = ['F', 'BbM7', 'F/A', 'C', 'F', 'Bb', 'F/C', 'C7', 'Bb', 'F/A', 'Dm', 'Gm7', 'Bb', 'F/C', 'C7', 'F'], pad = voices(3, 53, 69);
    return (b, i) => {
      const part = Math.floor(i / 16) % 4, k = i % 16, c = chord(CH[k]), r = bass(c, 36); b.bpm = 88 * (k === 15 ? 0.8 : k === 7 ? 0.92 : 1);
      if (k === 0) { b.tone('str', part === 2 ? 4600 : 2600, 4); if (part === 0) { b.release('pad', 3); b.release('low', 3); } b.bed('i_air', part === 3 ? 0.07 : 0, 5); }
      b.piano(0, r, 3, 0.3); const u = lead(c, 2, 55, 66); if (part < 3 || k % 2 === 0) { b.piano(1, u[0], 1.7, 0.2); b.piano(rand(1.97, 2.05), u[1], 1, 0.18); if (part && Math.random() < 0.5) b.piano(1.5, u[1], 1, 0.13); }
      if (part === 1 || part === 2) { b.hold('str', 'pad', pad(c), 0.2, 1.6, 2); b.hold('str', 'low', [r], 0.2, 1.4, 2); }
      if (part === 2) { sing(b, 'str', SONG[k], 0.36); if (k % 4 === 3) b.piano(1, up(c.pcs[2], 76), 2, 0.2, 0.4); } else tune(b, SONG[k], part === 3 ? 0.34 : 0.45, { up: part === 3 ? 12 : 0, ring: 0.6 }); if (part === 3 && k % 8 === 0) b.hit('i_bell', 0, 0.12, 77, 0.4);
    };
  } },

  // A door that was closed yesterday.
  mystery: { need: ['i_bell', 'i_spic2', 'i_air', ...P, ...LOW], more: ['i_drone', 's70', 'c58', 'c65', 'i_tick'], vol: 0, bpm: 92, beats: 3, in: 0.4, out: 2.5, score() {
    // Neighbouring minor chords share one note and nothing else.
    const CH = ['Dm', 'Dm', 'F#m/C#', 'F#m/C#', 'Bbm/Db', 'Bbm/Db', 'A7b9', 'A7b9', 'Dm', 'Dm', 'Bm/D', 'Bm/D', 'Ebm', 'Bb', 'Gm', 'A'], pad = voices(3, 50, 66);
    return (b, i) => {
      const part = Math.floor(i / 16) % 3, k = i % 16, c = chord(CH[k]);
      if (i === 0) { b.bed('i_air', 0.24, 2); b.bed('i_drone', 0.16, 4); b.tone('str', 1700, 0.1); } if (k === 0) b.tone('str', part === 2 ? 3400 : 1700, 5);
      const n = lead(c, 3, 62, 78); if (part !== 1 || k % 2 === 0) [0, 1, 2, 1.5, 2.5].slice(0, part ? 5 : 3).forEach((t, j) => { if (Math.random() < 0.82) b.hit('i_spic2', t, 0.2, n[j % 3] - (j > 2 ? 0 : 12), j % 2 ? 0.45 : -0.35); });
      if (k % 2 === 0) { b.hold('str', 'pad', pad(c), 0.17 + part * 0.04, 2.4, 2.4); b.piano(0, bass(c, 33), 5, 0.27); }
      // The first four notes ask, and something further away asks them back.
      if (k % 4 === 0) { const m = motif(c, 60).slice(0, 4); m.forEach((x, j) => b.piano(j * 1.5, x, 3, 0.34 - j * 0.02, -0.25)); m.slice(0, 3).forEach((x, j) => { b.piano(4 + j * 1.5, x + 12, 2.5, 0.17, 0.5); if (part) b.hit('i_bell', 4 + j * 1.5, 0.1, x + 12, 0.5); }); }
      if (part === 2 && k % 2 === 0) b.hold('cho', 'ghost', pad(c).slice(1).map((m) => m + 12), 0.12, 3, 3); else if (part !== 2 && k === 0) b.hold('cho', 'ghost', [], 0, 1, 3); if (k % 8 === 6) b.hit('i_bell', 1, 0.2, up(c.root, 74), 0.3);
    };
  } },

  // The moment the floor goes. After that the bass walks down the stairs, one half step at a time.
  betrayal: { need: ['i_braam', 'i_drum', ...LOW, 's70', ...P], more: ['i_trem2', 'i_beat', 's77', ...C, 'i_drone', 'i_swell'], vol: 0, bpm: 58, in: 0.02, out: 2, score() {
    const CH = ['Dm', 'Dm', 'A/C#', 'Dm/C', 'Bm7b5', 'BbM7', 'Gm/Bb', 'A7'], pad = voices(3, 53, 69), choir = voices(3, 55, 72);
    return (b, i) => {
      if (i === 0) { b.hit('i_braam', 0, 0.8); b.hit('i_drum', 0, 1); for (const m of [26, 33, 38, 39]) b.piano(0, m, 7, 0.6); b.bow('str', 0, 74, 7.5, 0.24, { a: 0.03, r: 2 }); b.bow('str', 0, 75, 7.5, 0.2, { a: 0.03, r: 2, bend: -1 }); b.tone('str', 5200, 0.1); b.bed('i_drone', 0.4, 2); return; }
      const j = i - 1, k = j % 8, part = Math.floor(j / 8) % 3, c = chord(CH[k]); if (j === 0) return; if (k === 0 || j === 1) b.tone('str', part === 2 ? 6000 : 3000, 4);
      b.hold('str', 'low', [bass(c, 36), bass(c, 36) + 12], 0.3, 0.8, 1.2); b.hold('str', 'pad', pad(c), 0.18 + part * 0.05, 1.6, 1.8);
      // It starts the melody again and again and cannot get past the third note.
      if (part < 2) { if (k % 2 === 1) { b.piano(0, 62, 1.4, 0.42); b.piano(1, 69, 1.4, 0.46); b.piano(2, 70, 5, 0.5); } else b.piano(0, bass(c, 26), 4, 0.4); } else { sing(b, 'str', THEME[k], 0.4, 12); b.hold('cho', 'choir', choir(c), 0.26, 1.6, 2); b.piano(0, bass(c, 26), 4, 0.5); if (k % 2 === 0) b.hit('i_drum', 0, 0.6); }
      if (part === 2 && k === 7) b.hold('cho', 'choir', [], 0, 1, 2, 3.5); b.bow('str', 0, 81, 4, part ? 0.1 : 0.07, { a: 1.5, r: 1 }); b.hit('i_beat', 0, 0.34); b.hit('i_beat', 2, 0.26); b.bed('i_trem2', k > 5 ? 0.05 : 0, 3); if (part === 1 && k === 7) b.hit('i_swell', 4 - 2.95 / b.spb, 0.36, 50);
    };
  } },

  // Two people, one gun, and nobody blinks.
  confrontation: { need: [...SP, 'i_drum', ...LOW, 'i_pulse', 'i_tick'], more: ['i_braam', 'i_trem', 'i_tom', 's70', 's77', 'p28', 'p34', 'p40', 'i_swell', 'c50', 'c58'], vol: 0, bpm: 76, in: 0.1, out: 1.4, drives: true, score() {
    const CH = ['Dm', 'Eb/D', 'Dm', 'A/C#', 'Bb', 'Gm', 'Eb', 'A'], pad = voices(3, 50, 65);
    return (b, i) => {
      const k = i % 24, c = chord(CH[i % 8]), r = up(c.bass, 34), lvl = k < 4 ? 0 : k < 12 ? 1 : k < 20 ? 2 : -1, gap = i % 4 === 3;
      if (k === 0) { b.hit('i_drum', 0, 0.9); b.hit('i_braam', 0, 0.42); b.tone('str', 2200, 1); } if (k === 12) { b.tone('str', 5200, 8); b.hit('i_braam', 0, 0.46, 22); } if (k === 20) { b.hit('i_drum', 0, 1); b.release('pad', 1); b.release('low', 1.4); b.tone('str', 1600, 0.5); }
      if (lvl < 0) { b.hit('i_pulse', 0, 0.42, 38); b.hit('i_pulse', 2, 0.3, 38); b.hit('i_tick', 1, 0.4, undefined, 0.5); b.hit('i_tick', 3, 0.3, undefined, 0.5); b.bow('str', 0, 81, 4.2, 0.09 + (k - 20) * 0.02, { a: 0.6 }); if (k === 23) b.hit('i_swell', 4 - 2.95 / b.spb, 0.5, 50); return; }
      const HIT: [number, number][] = pick([[[0, 1], [0.75, 0.6], [1.5, 0.75], [2.5, 0.7], [3, 0.5]], [[0, 1], [1.5, 0.75], [1.75, 0.5], [2.5, 0.7]], [[0, 1], [0.75, 0.6], [2, 0.8], [2.75, 0.6], [3.5, 0.45]]]);
      for (const [t, v] of HIT) if (!gap || t < 2.6) { b.hit('i_spic', t, 0.62 * v, r, -0.1); b.hit('i_spic2', t, 0.32 * v, r + 12 + (t === 2.5 ? 1 : 0), 0.25); if (lvl > 1) b.hit(t ? 'i_tom' : 'i_drum', t, 0.46 * v, undefined, 0.2); }
      b.hit('i_drum', 0, 0.62); for (let t = 0; t < 8; t++) if (t % 2 && (!gap || t < 5)) b.hit('i_tick', t / 2, 0.36, undefined, -0.5);
      b.hold('str', 'low', [r + (r < 38 ? 12 : 0)], 0.2 + lvl * 0.06, 0.5, 0.8); b.hold('str', 'pad', pad(c), 0.1 + lvl * 0.07, 1.4, 1.2); if (gap) { b.hold('str', 'pad', [], 0, 1, 0.5, 3); b.hold('str', 'low', [], 0, 1, 0.5, 3); }
      // The theme in the cellos, as a threat.
      if (lvl) for (const [t, d, m] of THEME[i % 8]) if (!gap || t < 3) b.bow('str', t, m - 12, Math.min(d, gap ? 3 - t : 4), 0.24 + lvl * 0.07, { a: 0.12, r: 0.3 }); b.bed('i_trem', lvl > 1 ? 0.07 : 0, 3);
    };
  } },

  // A light on the coast. It might be real.
  hope: { need: [...P, ...S], more: [...C, 'i_drum', 'i_tom', 'i_bell', 'i_swell'], vol: 0, bpm: 74, in: 0.1, out: 2.5, score() {
    const pad = voices(3, 53, 69), choir = voices(4, 55, 76);
    return (b, i) => {
      const part = Math.floor(i / 8) % 4, k = i % 8, c = chord(BRIGHT_F[k]); b.bpm = 74 + part * 2 - (k === 7 && part === 3 ? 10 : 0);
      if (k === 0) { b.tone('str', [2200, 3400, 7000, 3000][part], 4); if (part === 0) { b.release('pad', 3); b.release('low', 3); } if (part !== 2) b.hold('cho', 'choir', [], 0, 1, 3); }
      arp(b, c, part === 2 ? 0.36 : 0.28, 53); if (part) { b.hold('str', 'low', [bass(c, 36)], 0.2 + part * 0.05, 1.2, 1.8); b.hold('str', 'pad', pad(c), part === 2 ? 0.26 : 0.18, 1.6, 2); }
      if (part === 0 || part === 3) tune(b, BRIGHT[k], 0.46, { up: 3, octave: part === 3 }); if (part === 1) sing(b, 'str', BRIGHT[k], 0.38, 3);
      if (part === 2) { sing(b, 'str', BRIGHT[k], 0.36, 3); sing(b, 'str', BRIGHT[k], 0.26, 15); b.hold('cho', 'choir', choir(c), 0.26, 1.6, 2); b.hit('i_drum', 0, 0.42); b.hit('i_tom', 2, 0.22); if (k % 2) b.hit('i_tom', 3.5, 0.18); } if (part === 1 && k === 7) b.hit('i_swell', 4 - 2.95 / b.spb, 0.32, 53);
    };
  } },

  // Everything at once, and at last the note that was missing since the title screen.
  finale: { need: [...S, ...SP, ...DR, ...C, 'i_braam'], more: [...P, 'i_trem', 'i_swell', 'i_bell', 'i_drone', 'i_rise'], vol: 0, bpm: 112, in: 0.05, out: 2, drives: true, score() {
    const pad = voices(4, 50, 72), choir = voices(4, 55, 76), LAST: Note[][] = [[[0, 1, 74], [1, 3, 81]], [[0, 4, 78]], [[0, 2, 76], [2, 6, 74]], []]; let n = 0;
    return (b, i) => {
      const k = i % 48, q = k % 8, part = k < 8 ? 'start' : k < 16 ? 'theme' : k < 24 ? 'hush' : k < 32 ? 'climb' : k < 40 ? 'major' : 'home', maj = part === 'major' || part === 'home';
      const c = chord(part === 'start' ? ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A'][q] : part === 'climb' ? ['Bb', 'C', 'Dm', 'F', 'Gm', 'Bb', 'Asus', 'A'][q] : part === 'home' ? ['D', 'D', 'G/D', 'G/D', 'Dadd9', 'Dadd9', 'Dadd9', 'Dadd9'][q] : (part === 'hush' ? BRIDGE_CH : maj ? BRIGHT_CH : THEME_CH)[q]), drive = part !== 'hush' && part !== 'home'; b.bpm = part === 'home' ? 84 : part === 'major' ? 104 : part === 'hush' ? 92 : 112;
      if (q === 0) { b.tone('str', part === 'hush' ? 2600 : 8500, 1.5); if (drive) { b.hit('i_braam', 0, 0.55); b.hit('i_drum', 0, 1); } b.bed('i_trem', part === 'major' ? 0.1 : part === 'climb' ? 0.07 : 0, 2); b.bed('i_rise', part === 'climb' ? 0.2 : 0, 3); if (part === 'hush' || part === 'home') b.release('low', 2); }
      if (drive) { const f = cell(c, 38); for (let t = 0; t < 8; t++, n++) { b.hit('i_spic', t / 2, (n % 6 ? 0.34 : 0.54), f[n % 6], -0.2); b.hit('i_spic2', t / 2, 0.28, f[n % 6] + 12, 0.35); } b.hit('i_drum', 0, 0.72); b.hit('i_drum', 1.5, 0.4); b.hit('i_tom', 2.5, 0.42, undefined, 0.3); b.hit('i_drum', 3, 0.5); for (let t = 0; t < 4; t++) b.hit('i_tick', t + 0.5, 0.4, undefined, t % 2 ? 0.5 : -0.5); if (q === 7) for (let t = 2; t < 4; t += 0.25) b.hit('i_tom', t, 0.2 + t * 0.12, undefined, (t % 1) - 0.4); b.hold('str', 'low', [bass(c, 36)], 0.34, 0.6, 0.9); }
      if (part === 'start') b.hold('str', 'pad', pad(c), 0.2 + q * 0.012, 0.8, 1); if (part === 'theme' || part === 'major') { const T = maj ? BRIGHT[q] : THEME[q]; sing(b, 'str', T, 0.46); sing(b, 'str', T, 0.36, 12); b.hold('cho', 'choir', choir(c), 0.32, 0.8, 1.1); b.hold('str', 'pad', pad(c), 0.22, 0.8, 1.1); if (maj && q % 2 === 0) b.hit('i_bell', 0, 0.2, 74, 0.3); }
      if (part === 'hush') { arp(b, c, 0.34); sing(b, 'str', BRIDGE[q], 0.34); b.hold('str', 'pad', pad(c).slice(0, 3), 0.17, 1.4, 1.6); if (q === 0) b.hold('cho', 'choir', [], 0, 1, 2); if (q === 7) b.hit('i_swell', 4 - 2.95 / b.spb, 0.5, 50); }
      if (part === 'climb') { b.hold('str', 'pad', pad(c), 0.26 + q * 0.015, 0.7, 1); const t = lead(c, 1, 62 + q, 74 + q)[0]; b.bow('str', 0, t, 4, 0.4); b.bow('cho', 0, t, 4, 0.34); }
      if (part === 'home') { if (q % 2 === 0) { b.hold('str', 'pad', pad(c), 0.3 - q * 0.025, 1.6, 2.4); b.hold('cho', 'choir', choir(c), 0.3 - q * 0.03, 1.6, 2.4); } if (q === 0) { b.bow('str', 0, 64, 2, 0.4); b.bow('str', 2, 62, 10, 0.44, { r: 3 }); b.hit('i_bell', 2, 0.26, 74); b.hit('i_drum', 2, 0.6); } if (q > 3) tune(b, LAST[q - 4], 0.36); if (q === 7) { b.hold('cho', 'choir', [], 0, 1, 2.5); b.hit('i_swell', 4 - 2.95 / b.spb, 0.4, 50); } }
    };
  } },

  // The whole story once more, from the empty hall to the coast, and this time it arrives.
  credits: { need: [...P, ...S], more: [...C, ...SP, ...DR, 'i_braam', 'i_swell', 'i_bell', 'i_air', 'i_trem', 'i_drone'], vol: 0, bpm: 58, in: 0.05, out: 3, score() {
    const PLAN: [string, number][] = [['solo', 8], ['join', 8], ['bridge', 8], ['engine', 8], ['run', 8], ['fall', 4], ['coast', 8], ['lift', 2], ['major', 8], ['home', 4], ['last', 6], ['silence', 1]], total = PLAN.reduce((s, p) => s + p[1], 0), pad = voices(3, 50, 67), wide = voices(4, 50, 74), choir = voices(4, 55, 76); let n = 0;
    return (b, i) => {
      let k = i % total, p = 0; while (k >= PLAN[p][1]) k -= PLAN[p++][1]; const part = PLAN[p][0], fast = part === 'engine' || part === 'run', first = k === 0;
      const names = part === 'bridge' ? BRIDGE_CH : part === 'fall' ? ['Dm', 'Dm/C', 'Bb', 'C7'] : part === 'coast' ? BRIGHT_F : part === 'lift' ? ['Asus', 'A7'] : part === 'major' ? BRIGHT_CH : part === 'home' ? ['D', 'G/D', 'Gm6/D', 'D'] : part === 'last' ? ['D', 'GM7', 'D/F#', 'Asus', 'D', 'D'] : THEME_CH, c = chord(names[k % names.length] ?? 'Dm');
      b.bpm = ({ solo: 58, join: 60, bridge: 64, engine: 108, run: 112, fall: 66, coast: 76, lift: 80, major: 88, home: 66, last: 54, silence: 30 } as Record<string, number>)[part] * (k === PLAN[p][1] - 1 && !fast ? 0.88 : 1);
      if (first) { b.tone('str', fast || part === 'major' ? 8000 : 3400, 2); b.bed('i_air', part === 'solo' || part === 'last' ? 0.1 : 0, 4); b.bed('i_trem', part === 'run' ? 0.08 : part === 'major' ? 0.06 : 0, 3); if (['solo', 'last', 'silence', 'fall'].includes(part)) { b.release('pad', 3); b.release('low', 3); } if (!['run', 'major', 'home'].includes(part)) b.hold('cho', 'choir', [], 0, 1, 3); }
      const low = (v: number) => b.hold('str', 'low', [bass(c, 36)], v, 1, 1.6);
      if (part === 'solo') { left(b, c, 0.3); tune(b, THEME[k], 0.52); }
      else if (part === 'join') { left(b, c, 0.33); sing(b, 'str', THEME[k], 0.36); if (k % 2) tune(b, THEME[k], 0.3, { up: 12 }); b.hold('str', 'pad', pad(c), 0.2, 1.8, 2); low(0.24); }
      else if (part === 'bridge') { arp(b, c, 0.34); sing(b, 'str', BRIDGE[k], 0.4); b.hold('str', 'pad', pad(c), 0.22, 1.4, 1.8); low(0.28); if (k === 7) b.hit('i_swell', 4 - 2.95 / b.spb, 0.45, 50); }
      else if (fast) { const f = cell(c, 38); if (first) { b.hit('i_braam', 0, 0.5); b.hit('i_drum', 0, 1); } for (let t = 0; t < 8; t++, n++) { b.hit('i_spic', t / 2, n % 6 ? 0.34 : 0.5, f[n % 6], -0.2); if (part === 'run' || k > 3) b.hit('i_spic2', t / 2, 0.28, f[n % 6] + 12, 0.35); } b.hit('i_drum', 0, 0.62); b.hit('i_tom', 1.5, 0.3, undefined, -0.3); b.hit('i_tom', 2.5, 0.36, undefined, 0.3); for (let t = 0; t < 4; t++) b.hit('i_tick', t + 0.5, 0.36, undefined, 0.5); low(0.3); b.hold('str', 'pad', pad(c), 0.18, 0.7, 1); if (part === 'run') { sing(b, 'str', THEME[k], 0.44); sing(b, 'str', THEME[k], 0.3, 12); b.hold('cho', 'choir', choir(c), 0.28, 0.8, 1); b.hit('i_drum', 3, 0.42); } }
      else if (part === 'fall') { if (first) b.hit('i_drum', 0, 0.8); b.piano(0, bass(c), 4, 0.34); b.piano(1, up(c.pcs[2], 53), 3, 0.24); b.piano(2, [65, 65, 62, 64][k], 3, 0.34); }
      else if (part === 'coast') { arp(b, c, 0.32, 53); sing(b, 'str', BRIGHT[k], 0.38, 3); if (k > 3) tune(b, BRIGHT[k], 0.3, { up: 15 }); b.hold('str', 'pad', pad(c), 0.2, 1.4, 1.8); low(0.26); if (k % 2 === 0) b.hit('i_tom', 0, 0.24); }
      else if (part === 'lift') { b.hold('str', 'pad', wide(c), 0.32, 1.2, 1.4); low(0.34); if (k) { b.hit('i_swell', 4 - 2.95 / b.spb, 0.55, 50); for (let t = 2; t < 4; t += 0.5) b.hit('i_drum', t, 0.2 + t * 0.12); } }
      else if (part === 'major') { arp(b, c, 0.42); sing(b, 'str', BRIGHT[k], 0.46); sing(b, 'str', BRIGHT[k], 0.34, 12); b.hold('str', 'pad', wide(c), 0.24, 1, 1.4); b.hold('cho', 'choir', choir(c), 0.34, 1, 1.4); low(0.36); b.hit('i_drum', 0, first ? 1 : 0.5); b.hit('i_tom', 2, 0.3); if (k % 2 === 0) b.hit('i_bell', 0, 0.2, 74, 0.35); if (k === 7) b.hit('i_swell', 4 - 2.95 / b.spb, 0.4, 50); }
      else if (part === 'home') { if (first) { b.bow('str', 0, 62, 7, 0.46, { r: 2.5 }); b.bow('str', 0, 74, 7, 0.34, { r: 2.5 }); b.hit('i_drum', 0, 0.8); b.hit('i_bell', 0, 0.28, 74); b.piano(0, 26, 8, 0.6); } b.hold('str', 'pad', wide(c), 0.3 - k * 0.04, 1.4, 2.6); b.hold('cho', 'choir', choir(c), 0.28 - k * 0.04, 1.4, 2.6); low(0.3 - k * 0.04); if (k === 3) b.hold('cho', 'choir', [], 0, 1, 3, 3); }
      else if (part === 'last') { const T: Note[][] = [[[0, 1, 62], [1, 3, 69]], [[0, 2, 71], [2, 2, 69]], [[0, 4, 66]], [[0, 4, 64]], [[0, 6, 62]], []]; if (k < 5) left(b, c, 0.27 - k * 0.02, k < 4); tune(b, T[k], 0.44 - k * 0.03, { ring: 1.4 }); if (k === 4) { b.piano(1.5, 74, 5, 0.22, 0.3); b.piano(2.5, 86, 4, 0.14, 0.45); } }
    };
  } },
};
