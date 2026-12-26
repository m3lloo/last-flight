// Starts, continues and changes the music, and lays the panic layers on top of it.
import type { MusicId } from '../story/catalog';
import { Band } from './band';
import { Bank, NOW, PART, SOON } from './bank';
import { CUES, type Cue } from './cues';
import { db } from './dsp';
import { gain, glide, play, rand, type Voice } from './play';

/** How far ahead notes are written, in seconds. Longer than any hiccup of the picture. */
const AHEAD = 1.3;
interface Running { id: MusicId; cue: Cue; band: Band; write: ReturnType<Cue['score']>; bar: number; next: number }

export class Music {
  private now: Running | null = null;
  private wanted: MusicId = 'none';
  private late = 0;
  constructor(private ctx: BaseAudioContext, private bank: Bank, private out: AudioNode, private hall: AudioNode) {}
  get id(): MusicId { return this.wanted; }
  get drives(): boolean { return !!this.now?.cue.drives; }
  /** True once notes of the wanted cue have been written. */
  get playing(): boolean { return this.now?.id === this.wanted && this.now.bar > 0; }

  set(id: MusicId, fade?: number): void {
    if (id === this.wanted) return; this.wanted = id; const { bank } = this;
    bank.pinned.clear();
    if (id === 'none') { this.stop(fade ?? 2.4, false); return; }
    const cue = CUES[id]; for (const s of [...cue.need, ...(cue.more ?? [])]) bank.pinned.add(s);
    bank.warm(cue.need, NOW, 4); bank.warm(cue.more ?? [], PART, 4); this.late = this.ctx.currentTime + 2.6; this.begin(fade);
  }
  private fade: number | undefined;
  /** The old music goes on until the new one has its instruments. */
  private begin(fade?: number): void {
    this.fade = fade; const id = this.wanted; if (id === 'none') return; const { ctx, bank } = this, cue = CUES[id];
    if (ctx.currentTime < this.late && cue.need.some((s) => !bank.get(s))) return;
    // Calm music changes on a beat of the old one. Danger does not wait.
    const old = this.now; let at = ctx.currentTime + 0.06; if (old && cue.in > 0.05) { const s = old.band.spb, k = Math.ceil((at - old.band.t0) / s); const beat = old.band.t0 + k * s; if (beat > at && beat - at < 1.3) at = beat; }
    this.stop(fade ?? Math.min(cue.out, cue.in < 0.05 ? 0.7 : 3), true, at);
    const band = new Band(ctx, bank, this.out, this.hall); band.bpm = cue.bpm; band.beats = cue.beats ?? 4; band.t0 = at; band.fadeIn(at, fade !== undefined && cue.in > 0.05 ? Math.min(fade, 3) : cue.in, db(cue.vol));
    this.now = { id, cue, band, write: cue.score(), bar: 0, next: at }; this.tick();
  }
  private stop(fade: number, onBeat: boolean, at = 0): void { this.now?.band.end(onBeat ? at : 0, Math.max(0.08, fade)); this.now = null; }

  tick(): void {
    if (this.wanted !== 'none' && this.now?.id !== this.wanted) this.begin(this.fade);
    const r = this.now, t = this.ctx.currentTime; if (!r) return; if (r.next < t - 0.25) r.next = t + 0.05;
    while (r.next < t + AHEAD) { r.band.t0 = r.next; r.write(r.band, r.bar++); r.next += r.band.beats * r.band.spb; }
  }
}

/** Heart, pulse and trembling strings that rise with the danger, over any music or none. */
export class Panic {
  private level = 0; private beat = 0; private quietUntil = 0;
  private layers = new Map<string, { v: Voice; g: GainNode }>();
  private out: GainNode;
  constructor(private ctx: BaseAudioContext, private bank: Bank, out: AudioNode, private music: Music) { this.out = gain(ctx, 0.9, out); }
  set(level: number): void { if (Math.abs(level - this.level) < 0.03 && (level > 0) === (this.level > 0)) return; if (level && !this.level) { this.bank.warm(['i_beat', 'i_pulse', 'i_trem', 'i_trem2'], PART); this.beat = Math.max(this.beat, this.ctx.currentTime + 0.4); } this.level = level; this.strings(); }
  /** The game plays a heartbeat of its own, so this one stays out of its way. */
  yield(): void { this.quietUntil = this.ctx.currentTime + 2.5; }
  private strings(): void {
    const l = this.level, want: [string, number][] = [['i_trem', l < 0.3 ? 0 : (l - 0.3) * 0.17], ['i_trem2', l < 0.62 ? 0 : (l - 0.62) * 0.26], ['i_drone', l < 0.2 ? 0 : l * 0.2]];
    for (const [id, v] of want) {
      let y = this.layers.get(id); if (!y) { if (!v) continue; const b = this.bank.get(id); if (!b) { void this.bank.want(id, 0, PART); continue; } const g = gain(this.ctx, 0, this.out); y = { v: play(this.ctx, b, [g], { loop: true, offset: rand(0, b.duration) }), g }; this.layers.set(id, y); }
      if (v) glide(this.ctx, y.g.gain, v, 1.6); else { const x = y; glide(this.ctx, x.g.gain, 0, 2.4); x.v.stop(this.ctx.currentTime + 2.4, 0.05); x.v.src.addEventListener('ended', () => x.g.disconnect(), { once: true }); this.layers.delete(id); }
    }
  }
  tick(): void {
    const l = this.level, t = this.ctx.currentTime; if (!l) return; if (this.layers.size < 3) this.strings(); if (this.beat < t - 0.3) this.beat = t + 0.05;
    while (this.beat < t + 0.5) {
      const per = 60 / (56 + l * 74), loud = this.beat < this.quietUntil ? 0 : (0.16 + l * 0.6) * (this.music.drives ? 0.6 : 1), b = this.bank.get('i_beat'), p = this.bank.get('i_pulse');
      if (b && loud) play(this.ctx, b, [this.out], { at: this.beat, vol: loud * rand(0.92, 1.05), rate: 0.94 + l * 0.14 });
      if (p && l > 0.5 && !this.music.drives) for (let i = 0; i < 4; i++) play(this.ctx, p, [this.out], { at: this.beat + (i * per) / 4, vol: (l - 0.4) * (i ? 0.26 : 0.4), pan: i % 2 ? 0.25 : -0.25 });
      this.beat += per;
    }
  }
}
export const warmFor = (bank: Bank, id: MusicId): void => { if (id !== 'none') bank.warm(CUES[id].need, SOON, 2); };
