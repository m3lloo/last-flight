// The echo of each kind of place, made from decaying noise instead of recordings.
import { biquad, hash, rng } from './dsp';
import type { Take } from './render';

interface Room {
  /** Seconds until the middle of the sound has died away by 60 dB. */ t60: number;
  /** How much shorter the high end rings: 1 bare stone, 0.2 carpet and coats. */ air: number;
  /** Metres to the nearest hard wall. */ size: number;
  /** Single late echoes for open country: [seconds, level]. */ slaps?: readonly (readonly [number, number])[];
}
export const ROOMS = {
  cockpit: { t60: 0.16, air: 0.3, size: 0.8 },
  cabin: { t60: 0.3, air: 0.25, size: 1.6 },
  study: { t60: 0.75, air: 0.45, size: 3 },
  bunker: { t60: 1.1, air: 0.6, size: 3 },
  ward: { t60: 1.7, air: 0.8, size: 5 },
  hall: { t60: 2.3, air: 0.5, size: 12 },
  hangar: { t60: 3.1, air: 0.45, size: 16 },
  tunnel: { t60: 3.4, air: 0.35, size: 4 },
  vault: { t60: 4.6, air: 0.55, size: 20 },
  open: { t60: 0.5, air: 0.3, size: 25, slaps: [[0.21, 0.5], [0.43, 0.32], [0.78, 0.2]] },
  /** Only for the music. */ stage: { t60: 3, air: 0.42, size: 9 },
} satisfies Record<string, Room>;
export type RoomId = keyof typeof ROOMS;

/** An impulse response whose total energy is 1, so every room is equally loud at the same send level. */
export function impulse(id: RoomId, sr: number): Take {
  const r: Room = ROOMS[id], rnd = rng(hash(id)), pre = (r.size / 343) * 0.7, dur = Math.min(4.2, r.t60 * 1.05 + pre), n = Math.ceil(dur * sr), ch: Float32Array<ArrayBuffer>[] = [];
  const bands: [number, number, number, number][] = [[60, 380, 1.12, 0.8], [380, 1500, 1, 1], [1500, 4800, 0.35 + 0.65 * r.air, 0.75], [4800, 13000, 0.15 + 0.6 * r.air ** 1.3, 0.32]];
  for (let side = 0; side < 2; side++) {
    const out = new Float32Array(n), start = Math.round(pre * sr), grow = (0.004 + r.size * 0.0016) * sr;
    for (const [lo, hi, len, g] of bands) {
      const x = new Float32Array(n); for (let i = start; i < n; i++) x[i] = rnd() * 2 - 1;
      biquad(biquad(x, sr, 'hp', lo), sr, 'lp', hi); const k = Math.exp(-6.91 / (r.t60 * len * sr)); let e = g / Math.sqrt(hi - lo) * 40;
      for (let i = start; i < n; i++) { out[i] += x[i] * e * Math.min(1, (i - start) / grow); e *= k; }
    }
    // The first bounces off walls, floor and ceiling tell the ear how big the place is.
    for (let i = 0; i < 9; i++) { const t = pre * (1 + i * 0.42 + rnd() * 0.5), at = Math.round(t * sr); if (at < n - 30) for (let j = 0; j < 24; j++) out[at + j] += (rnd() * 2 - 1) * 1.7 * (1 - j / 24) * 0.82 ** i; }
    for (const [t, g] of r.slaps ?? []) { const x = new Float32Array(Math.round(0.16 * sr)); for (let i = 0; i < x.length; i++) x[i] = (rnd() * 2 - 1) * Math.min(1, i / 200) * Math.exp(-i / (0.03 * sr)); biquad(x, sr, 'lp', 1300 - t * 700); const at = Math.round((t + side * 0.013) * sr); for (let i = 0; i < x.length && at + i < n; i++) out[at + i] += x[i] * g * 5; }
    const z = Math.round(0.08 * sr); for (let i = 0; i < z; i++) out[n - 1 - i] *= i / z;
    ch.push(out);
  }
  let e = 0; for (const c of ch) for (let i = 0; i < n; i++) e += c[i] * c[i];
  const v = Math.SQRT2 / Math.sqrt(e); for (const c of ch) for (let i = 0; i < n; i++) c[i] *= v;
  return { sr, ch };
}
