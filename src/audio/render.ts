// Turns a recipe into finished sound: builds it, removes DC, sets its loudness, tames its peaks, trims silence and smooths both ends.
import type { SfxId } from '../story/catalog';
import type { Surface } from '../game/api';
import { biquad, db, hash, Kit, limit, loudness, rng } from './dsp';
import type { Def } from './defs';
import { HARD, step } from './sfx-hard';
import { MACHINE } from './sfx-machine';
import { LIVING } from './sfx-living';
import { INSTRUMENTS, SCORE } from './sfx-score';
import { LOOPS } from './loops';

export const SURFACES: Surface[] = ['tile', 'carpet', 'concrete', 'metal', 'snow', 'wood', 'wet'];
const STEPS: Record<string, Def> = {};
for (const s of SURFACES) for (const run of [false, true]) STEPS[`f_${s}${run ? '_run' : ''}`] = { dur: 0.75, sr: 32000, lufs: (run ? -26 : -30.5) + (s === 'carpet' ? -2 : 0), takes: 5, vary: 0.05, make: (k) => step(k, s, run, 0.002) };

export type SfxDefs = Record<SfxId, Def>;
const SFX_DEFS = { ...HARD, ...MACHINE, ...LIVING, ...SCORE } satisfies SfxDefs;
export const DEFS: Record<string, Def> = { ...SFX_DEFS, ...STEPS, ...INSTRUMENTS, ...LOOPS };

/** One finished take. */
export interface Take { sr: number; ch: Float32Array<ArrayBuffer>[] }

export function* render(id: string, take: number): Generator<void, Take> {
  const d = DEFS[id]; if (!d) throw new Error(`no sound called ${id}`);
  const k = new Kit(d.sr ?? 48000, d.dur, !!d.stereo, rng(hash(id) + take * 7919)), g = d.make(k);
  if (g) while (!g.next().done) yield;
  yield; let chs = k.R ? [k.L, k.R] : [k.L]; const { sr } = k;
  if (!d.loop) {
    for (const c of chs) biquad(c, sr, 'hp', 21, 0.7071); yield;
    let peak = 0, last = 0; for (const c of chs) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > peak) peak = a; }
    for (const c of chs) for (let i = c.length - 1; i > last; i--) if (Math.abs(c[i]) > peak * 0.0006) { last = i; break; }
    const n = Math.min(chs[0].length, last + Math.round(sr * 0.02)); chs = chs.map((c) => c.subarray(0, n));
    const a = Math.round(sr * 0.0006), z = Math.min(Math.round(sr * (n > sr ? 0.12 : 0.015)), n >> 1);
    for (const c of chs) { for (let i = 0; i < a; i++) c[i] *= i / a; for (let i = 0; i < z; i++) c[n - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / z); }
    yield;
  } else for (const c of chs) { let m = 0; for (let i = 0; i < c.length; i++) m += c[i]; m /= c.length; for (let i = 0; i < c.length; i++) c[i] -= m; }
  // Twice, because holding down the peaks changes the loudness a little.
  for (let r = 0; r < 2; r++) { const l = loudness(chs, sr), v = db(d.lufs - (d.loop ? l.avg : l.max)); for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= v; yield; limit(chs, sr, 0.84); yield; }
  return { sr, ch: chs.map((c) => c.slice()) };
}
