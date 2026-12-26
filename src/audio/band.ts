// The orchestra: turns "this note, this loud, on this beat" into sound, and knows enough harmony to lead voices smoothly.
import { PART, type Bank } from './bank';
import { mtof } from './dsp';
import { clamp, filter, gain, glide, play, rand, type Voice } from './play';
import { DEFS } from './render';
import { CHOIR_NOTES, PIANO_NOTES, STRING_NOTES } from './sfx-score';

// ---------------------------------------------------------------- harmony
const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], m6: [0, 3, 7, 9], sus: [0, 5, 7], sus7: [0, 5, 7, 10], add9: [0, 4, 7, 2], madd9: [0, 3, 7, 2], dim: [0, 3, 6], m7b5: [0, 3, 6, 10], '7b9': [0, 4, 7, 10, 1] };
export interface Chord { root: number; bass: number; pcs: number[]; minor: boolean; dom: boolean }
const memo = new Map<string, Chord>();
/** 'Dm', 'BbM7', 'Gm7/Bb' ... */
export function chord(name: string): Chord {
  let c = memo.get(name); if (c) return c;
  const m = /^([A-G])([b#]?)([^/]*)(?:\/([A-G])([b#]?))?$/.exec(name); if (!m || !QUAL[m[3]]) throw new Error(`unknown chord ${name}`);
  const pc = (n: string, a: string) => (PC[n] + (a === 'b' ? 11 : a === '#' ? 1 : 0)) % 12, root = pc(m[1], m[2]);
  c = { root, bass: m[4] ? pc(m[4], m[5]) : root, pcs: QUAL[m[3]].map((i) => (root + i) % 12), minor: QUAL[m[3]].includes(3), dom: QUAL[m[3]].includes(10) && !QUAL[m[3]].includes(3) }; memo.set(name, c); return c;
}
/** The lowest note at or above lo with this pitch class. */
export const up = (pc: number, lo: number): number => lo + ((pc - lo) % 12 + 12) % 12;
/** n notes of the chord between lo and hi that move as little as possible from the last ones. */
export function lead(c: Chord, n: number, lo: number, hi: number, prev: readonly number[] = []): number[] {
  const all: number[] = []; for (let m = lo; m <= hi; m++) if (c.pcs.includes(m % 12)) all.push(m);
  let best: number[] = all.slice(0, n), cost = Infinity; const mid = (lo + hi) / 2;
  const go = (from: number, set: number[]): void => {
    if (set.length === n) {
      let s = 0; for (const p of c.pcs.slice(0, 4)) if (!set.some((m) => m % 12 === p)) s += p === c.pcs[2] ? 3 : 9;
      for (let i = 1; i < n; i++) { const d = set[i] - set[i - 1]; if (d < 3) s += set[i] < 57 ? 9 : 3; if (d > 9) s += d - 9; }
      if (prev.length === n) for (let i = 0; i < n; i++) s += Math.abs(set[i] - prev[i]) ** 1.2; else s += Math.abs(set.reduce((a, b) => a + b, 0) / n - mid);
      if (s < cost) { cost = s; best = set.slice(); } return;
    }
    for (let i = from; i < all.length; i++) { set.push(all[i]); go(i + 1, set); set.pop(); }
  };
  go(0, []); return best;
}

// ---------------------------------------------------------------- playing
export type Group = 'piano' | 'str' | 'cho' | 'perc' | 'fx';
const NOTES = { piano: ['p', PIANO_NOTES], str: ['s', STRING_NOTES], cho: ['c', CHOIR_NOTES] } as const;
export const KIT = { piano: PIANO_NOTES.map((n) => `p${n}`), str: STRING_NOTES.map((n) => `s${n}`), cho: CHOIR_NOTES.map((n) => `c${n}`), spic: ['i_spic', 'i_spic2'], drums: ['i_drum', 'i_tom', 'i_tick'] };
/** Written pitch of the pitched single samples. */
const ROOT: Record<string, number> = { i_spic: 38, i_spic2: 50, i_pulse: 38, i_braam: 26, i_bell: 74, i_drone: 38, i_swell: 50 };
const WET: Record<Group, number> = { piano: 0.34, str: 0.4, cho: 0.6, perc: 0.22, fx: 0.42 };

export class Band {
  bpm = 60; beats = 4;
  /** Start of the bar being written. */ t0 = 0;
  private groups = {} as Record<Group, { in: BiquadFilterNode; wet: GainNode }>;
  private live = new Set<Voice>();
  private held = new Map<string, Map<number, Voice>>();
  private beds = new Map<string, { v: Voice; g: number }>();
  private dry: GainNode; private wet: GainNode;
  on = true;

  constructor(private ctx: BaseAudioContext, private bank: Bank, out: AudioNode, hall: AudioNode) {
    this.dry = gain(ctx, 0, out); this.wet = gain(ctx, 0, hall);
    for (const g of Object.keys(WET) as Group[]) { const f = filter(ctx, 'lowpass', 18000, 0.5), w = gain(ctx, WET[g], this.wet); f.connect(this.dry); f.connect(w); this.groups[g] = { in: f, wet: w }; }
  }
  get spb(): number { return 60 / this.bpm; }
  at(beat: number): number { return this.t0 + beat * this.spb; }

  fadeIn(at: number, sec: number, vol: number): void { for (const g of [this.dry, this.wet]) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.max(0.02, sec)); } this.level = vol; this.risen = at + sec; }
  private level = 1; private risen = 0;
  end(at: number, fade: number): void {
    this.on = false; for (const g of [this.dry, this.wet]) { if (at <= Math.max(this.ctx.currentTime + 0.02, this.risen)) glide(this.ctx, g.gain, 0, fade); else { g.gain.setValueAtTime(this.level, at); g.gain.linearRampToValueAtTime(0, at + fade); } }
    let last: Voice | null = null; for (const v of this.live) { v.stop(at + fade, 0.05); if (!last || v.end > last.end) last = v; }
    const free = () => { for (const g of Object.values(this.groups)) { g.in.disconnect(); g.wet.disconnect(); } this.dry.disconnect(); this.wet.disconnect(); };
    if (last) last.src.addEventListener('ended', free, { once: true }); else free();
  }

  /** How bright a section plays, in Hz. */
  tone(g: Group, hz: number, sec = 2): void { const f = this.groups[g].in.frequency; if (this.t0 > this.ctx.currentTime + 0.05) f.setTargetAtTime(hz, this.t0, sec / 3); else glide(this.ctx, f, hz, sec, true); }
  private find(kind: keyof typeof NOTES, m: number): [AudioBuffer, number] | null {
    const [p, list] = NOTES[kind]; let best: [AudioBuffer, number] | null = null, d = 12;
    for (const r of list) if (Math.abs(r - m) < d) { const b = this.bank.get(`${p}${r}`); if (b) { best = [b, 2 ** ((m - r) / 12)]; d = Math.abs(r - m); } } return best;
  }
  private add(v: Voice): Voice { this.live.add(v); v.src.addEventListener('ended', () => this.live.delete(v), { once: true }); return v; }

  /** dur is how long the key or the pedal stays down, in beats. */
  piano(beat: number, m: number, dur: number, vel: number, pan = clamp((m - 60) / 50, -0.6, 0.6)): void {
    const s = this.find('piano', m); if (!s) return; const at = this.at(beat) + rand(0, 0.014), v = vel * rand(0.9, 1.08);
    this.add(play(this.ctx, s[0], [this.groups.piano.in], { at, rate: s[1], vol: v, pan, lp: clamp(Math.max(mtof(m) * 2.2, 420 * 2 ** (v * 4.2)), 300, 9000) })).stop(at + dur * this.spb, 0.7);
  }
  /** One bowed or sung note with its own swell. bend slides it by semitones over its length. */
  bow(g: 'str' | 'cho', beat: number, m: number, dur: number, vel: number, o: { a?: number; r?: number; pan?: number; bend?: number } = {}): void {
    const s = this.find(g, m); if (!s) return; const at = this.at(beat) + rand(0, 0.02), len = dur * this.spb, a = Math.min(o.a ?? 0.35, len * 0.6);
    const v = this.add(play(this.ctx, s[0], [this.groups[g].in], { at, rate: s[1], vol: vel, loop: true, attack: a, offset: rand(0, s[0].duration), pan: o.pan ?? clamp((m - 60) / 60, -0.4, 0.4) }));
    if (o.bend) { v.src.playbackRate.setValueAtTime(s[1], at + a); v.src.playbackRate.exponentialRampToValueAtTime(s[1] * 2 ** (o.bend / 12), at + len); }
    v.stop(at + len, o.r ?? 0.5);
  }
  /** A held chord. Notes that are also in the next chord simply keep sounding, the others change hands. */
  hold(g: 'str' | 'cho', name: string, notes: readonly number[], vel: number, att = 1, rel = 1.4, beat = 0): void {
    let h = this.held.get(name); if (!h) this.held.set(name, (h = new Map())); const at = this.at(beat);
    for (const [m, v] of h) if (!notes.includes(m)) { v.stop(at, rel); h.delete(m); }
    for (const m of notes) {
      const old = h.get(m); if (old) { old.g.gain.setTargetAtTime(vel, at, att / 2.5); continue; }
      const s = this.find(g, m); if (!s) continue; const v = this.add(play(this.ctx, s[0], [this.groups[g].in], { at, rate: s[1], loop: true, offset: rand(0, s[0].duration), pan: clamp((m - 58) / 42, -0.5, 0.5), vol: 0 }));
      v.g.gain.setValueAtTime(0.0001, at); v.g.gain.setTargetAtTime(vel, at, att / 2.5); const stop = v.stop; v.stop = (t, f) => { if (t > this.ctx.currentTime + 0.01) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, f / 3.5); v.src.stop(t + f * 1.7); v.end = t + f * 1.7; } else stop(t, f); }; h.set(m, v);
    }
  }
  release(name: string, rel = 2): void { this.hold('str', name, [], 0, 1, rel); }
  /** Drums, short strings, bells and big single gestures. m is the pitch, where that means something. */
  hit(id: string, beat: number, vel: number, m?: number, pan = 0): void {
    const takes = DEFS[id].takes ?? 1; let t = Math.floor(Math.random() * takes), b: AudioBuffer | null = null; for (let i = 0; i < takes && !b; i++) b = this.bank.get(id, (t + i) % takes); if (!b) return;
    const g: Group = id === 'i_bell' || id === 'i_swell' || id === 'i_braam' ? 'fx' : id.startsWith('i_spic') ? 'str' : 'perc';
    this.add(play(this.ctx, b, [this.groups[g].in], { at: this.at(beat) + rand(0, 0.006), vol: vel * rand(0.88, 1.08), rate: (m === undefined ? rand(0.985, 1.015) : 2 ** ((m - (ROOT[id] ?? m)) / 12)), pan }));
  }
  /** A long layer that fades to a new level: drone, trembling strings, air, the endless climb. */
  bed(id: string, vel: number, sec = 4, semis = 0): void {
    const b = this.beds.get(id), at = Math.max(this.t0, this.ctx.currentTime);
    if (b) { if (b.g === vel) return; b.g = vel; if (vel === 0) { b.v.g.gain.setTargetAtTime(0, at, sec / 3.5); b.v.src.stop(at + sec * 1.7); b.v.end = at + sec * 1.7; this.beds.delete(id); } else b.v.g.gain.setTargetAtTime(vel, at, sec / 2.5); return; }
    if (!vel) return; const buf = this.bank.get(id); if (!buf) { void this.bank.want(id, 0, PART); return; }
    const v = this.add(play(this.ctx, buf, [this.groups.fx.in], { at, loop: true, vol: 0, offset: rand(0, buf.duration), rate: 2 ** (semis / 12) })); v.g.gain.setValueAtTime(0.0001, at); v.g.gain.setTargetAtTime(vel, at, sec / 2.5); this.beds.set(id, { v, g: vel });
  }
}
