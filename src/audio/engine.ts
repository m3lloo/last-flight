// The mixing desk: every sound of the game runs through here on its way to the speakers.
import type { AmbienceId, MusicId, SfxId } from '../story/catalog';
import type { Surface } from '../game/api';
import { Ambience, PLACES } from './ambience';
import { Bank, NOW, PART, SOON } from './bank';
import { db } from './dsp';
import { Music, Panic } from './music';
import { clamp, filter, gain, glide, play, rand, type Voice } from './play';
import { DEFS } from './render';
import type { RoomId } from './rooms';

export interface Volumes { master: number; music: number; sfx: number; ambience: number }
const MAX_VOICES = 26, OPEN = 20000, UNDER = 420;
/** Extra loudness before the limiter, so quiet laptop speakers still carry the quiet scenes. */
const LIFT = db(4.5);
/** The ear hears level roughly like this, so a slider at half sounds half as loud. */
const curve = (v: number): number => clamp(v) ** 1.8;
/** Never lets the sum clip: straight below 0.7, then bent softly towards 1. */
const softCurve = (): Float32Array<ArrayBuffer> => { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 4 - 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); } return c; };

/** Last stage of a context: volume, limiter, safety curve. */
function master(ctx: BaseAudioContext): GainNode {
  const c = ctx.createDynamicsCompressor(), s = ctx.createWaveShaper(); c.threshold.value = -9; c.knee.value = 4; c.ratio.value = 14; c.attack.value = 0.003; c.release.value = 0.16; s.curve = softCurve();
  // The browser's compressor adds make-up gain by itself. The factor takes that out again, and halves for the curve's range of -2..2.
  const m = gain(ctx, 0, c); c.connect(gain(ctx, 0.5 * 0.62, s)); s.connect(ctx.destination); return m;
}

export class Engine {
  readonly music: Music; readonly ambient: Ambience; readonly panic: Panic;
  private vol: GainNode; private uiVol: GainNode; private pause: GainNode;
  private musicVol: GainNode; private ambVol: GainNode; private sfxVol: GainNode; private ambSend: GainNode; private sfxSend: GainNode;
  /** Turns down everything. */ private ducker: GainNode; /** Turns down music and place. */ private dip: GainNode;
  /** For ringing that is inside the head and so does not pass the muffled ear. */ private headVol: GainNode;
  private ear: BiquadFilterNode; private wet: GainNode;
  private room: { id: RoomId; conv: ConvolverNode; g: GainNode } | null = null;
  private voices: { v: Voice; weight: number; id: string }[] = [];
  private lastTake = new Map<string, number>(); private lastTime = new Map<string, number>();
  private foot = 1; private muffled = false; private hush: { osc: OscillatorNode[]; g: GainNode } | null = null;

  /** ui may be a second context that keeps running while the game is frozen. */
  constructor(readonly ctx: BaseAudioContext, readonly bank: Bank, private ui: BaseAudioContext = ctx) {
    this.vol = master(ctx); this.pause = gain(ctx, 1, this.vol); this.uiVol = ui === ctx ? gain(ctx, 1, this.vol) : master(ui);
    this.ear = filter(ctx, 'lowpass', OPEN, 0.6); this.ear.connect(this.pause); this.ducker = gain(ctx, 1, this.ear); this.dip = gain(ctx, 1, this.ducker);
    this.sfxVol = gain(ctx, 0, this.ducker); this.musicVol = gain(ctx, 0, this.dip); this.ambVol = gain(ctx, 0, this.dip);
    this.headVol = gain(ctx, 0, this.pause); this.wet = gain(ctx, 0.12); this.sfxSend = gain(ctx, 0, this.wet); this.ambSend = gain(ctx, 0, this.wet);
    const hall = ctx.createConvolver(); hall.normalize = false; hall.connect(this.musicVol);
    this.music = new Music(ctx, bank, this.musicVol, hall); this.ambient = new Ambience(ctx, bank, this.ambVol, this.ambSend); this.panic = new Panic(ctx, bank, this.musicVol, this.music);
    void bank.want('stage', 0, NOW, ctx.sampleRate).then((b) => { if (b) hall.buffer = b; });
    this.enter('none');
  }

  tick(): void { this.music.tick(); this.ambient.tick(); this.panic.tick(); this.radioTick(); const t = this.ctx.currentTime; if (this.voices.length) this.voices = this.voices.filter((x) => x.v.end > t); }

  setVolumes(v: Volumes, sec = 0.08): void {
    const { ctx } = this; glide(ctx, this.vol.gain, curve(v.master) * LIFT, sec); if (this.ui !== ctx) glide(this.ui, this.uiVol.gain, curve(v.master) * curve(v.sfx) * LIFT, sec); else glide(ctx, this.uiVol.gain, curve(v.sfx), sec);
    for (const g of [this.sfxVol, this.sfxSend, this.headVol]) glide(ctx, g.gain, curve(v.sfx), sec); for (const g of [this.ambVol, this.ambSend]) glide(ctx, g.gain, curve(v.ambience), sec); glide(ctx, this.musicVol.gain, curve(v.music), sec);
  }

  /** Used just before and after the game freezes. */
  fader(to: number, sec: number): void { glide(this.ctx, this.pause.gain, to, sec); }

  // ---------------------------------------------------------------- places
  ambience(id: AmbienceId, fade = 2.2): void {
    if (id === this.ambient.id) return; this.bank.dropGuesses(); this.ambient.set(id, fade); this.enter(id); this.bank.warm(PLACES[id].soon);
  }
  private enter(id: AmbienceId): void {
    const { ctx, bank } = this, p = PLACES[id]; glide(ctx, this.wet.gain, p.wet, 0.8); if (this.room?.id === p.room) return;
    void bank.want(p.room, 0, PART, ctx.sampleRate).then((b) => {
      if (!b || this.room?.id === p.room || PLACES[this.ambient.id].room !== p.room) return; const old = this.room, conv = ctx.createConvolver(), g = gain(ctx, 0, this.ducker); conv.normalize = false; conv.buffer = b; this.wet.connect(conv); conv.connect(g); glide(ctx, g.gain, 1, 0.6); this.room = { id: p.room, conv, g };
      // The last echoes of the old place die away with the help of a silent timer sound.
      if (old) { this.wet.disconnect(old.conv); glide(ctx, old.g.gain, 0, 1.5); const s = ctx.createConstantSource(); s.start(); s.stop(ctx.currentTime + 1.6); s.onended = () => { old.conv.disconnect(); old.g.disconnect(); }; }
    });
  }

  // ---------------------------------------------------------------- effects
  sfx(id: SfxId | string, o: { vol?: number; pan?: number; rate?: number } = {}): void {
    const d = DEFS[id]; if (!d || o.vol === 0) return; const isUi = d.bus === 'ui', ctx = isUi ? this.ui : this.ctx, now = ctx.currentTime, since = now - (this.lastTime.get(id) ?? -9); if (since < 0.028) return; this.lastTime.set(id, now);
    if (id === 'heartbeat') this.panic.yield();
    const n = d.takes ?? 1, prev = this.lastTake.get(id) ?? -1; let take = n > 1 ? Math.floor(Math.random() * n) : 0; if (take === prev) take = (take + 1) % n; if (!this.bank.get(id, take)) for (let i = 0; i < n; i++) if (this.bank.get(id, (take + i) % n)) { take = (take + i) % n; break; } this.lastTake.set(id, take);
    // Quick repeats step back a little, so a burst does not sound like one machine.
    const vol = (o.vol ?? 1) * db(rand(-1, 0.5)) * (since < 0.12 ? 0.62 : since < 0.3 ? 0.85 : 1), vary = d.vary ?? 0.03, rate = (o.rate ?? 1) * (1 + rand(-vary, vary)), pan = o.pan ?? (d.pan ? rand(-d.pan, d.pan) : 0), asked = performance.now();
    const go = (b: AudioBuffer | null) => {
      // A sound that comes much too late is worse than no sound. Long ones may be a little later.
      if (!b || performance.now() - asked > (b.duration > 2 ? 1700 : 450)) return; this.fire(id, b, ctx, isUi ? [this.uiVol] : d.bus === 'dry' ? [this.sfxVol] : [this.sfxVol, this.sfxSend], { vol, rate, pan }, d.lufs + 20 * Math.log10(vol + 1e-4));
      if (d.lufs > -14.5 && vol > 0.5 && !isUi) this.shadow(d.lufs);
    };
    const b = this.bank.get(id, take); if (b) go(b); else void this.bank.want(id, take, NOW).then(go); if (n > 1) this.bank.warm([id], SOON, n);
  }
  private fire(id: string, b: AudioBuffer, ctx: BaseAudioContext, to: AudioNode[], o: { vol: number; rate: number; pan: number }, weight: number): void {
    const t = ctx.currentTime; if (ctx === this.ctx) { this.voices = this.voices.filter((x) => x.v.end > t); if (this.voices.length >= MAX_VOICES) { let low = this.voices[0]; for (const x of this.voices) if (x.weight < low.weight) low = x; if (low.weight > weight) return; low.v.stop(t, 0.04); this.voices.splice(this.voices.indexOf(low), 1); } }
    const v = play(ctx, b, to, o); if (ctx === this.ctx) this.voices.push({ v, weight, id });
  }
  /** After something huge the ear closes for a moment: music and place step back. */
  private shadow(lufs: number): void { const p = this.dip.gain, t = this.ctx.currentTime, to = db((-14.5 - lufs) * 1.5 - 3), v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); p.linearRampToValueAtTime(Math.min(v, to), t + 0.03); p.setValueAtTime(Math.min(v, to), t + 0.5); p.linearRampToValueAtTime(1, t + 2.4); }

  footstep(s: Surface, running: boolean): void {
    this.foot = -this.foot; const id = `f_${s}${running ? '_run' : ''}`; this.bank.warm([id], NOW, 5); let use = id; if (!this.bank.get(id, 0)) use = this.bank.get('f_concrete', 0) ? 'f_concrete' : id;
    // One foot always lands a little heavier than the other.
    this.sfx(use, { pan: this.foot * 0.1 + rand(-0.03, 0.03), rate: this.foot > 0 ? 1.025 : 0.98, vol: (this.foot > 0 ? 1 : 0.86) * rand(0.86, 1.05) });
  }

  // ---------------------------------------------------------------- moments
  tension(l: number): void { this.panic.set(clamp(l)); }
  duck(amount: number, seconds: number): void { const p = this.ducker.gain, t = this.ctx.currentTime, to = 1 - clamp(amount), v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); p.linearRampToValueAtTime(to, t + 0.09); p.setValueAtTime(to, t + 0.09 + Math.max(0, seconds)); p.linearRampToValueAtTime(1, t + 0.09 + Math.max(0, seconds) + 0.8); }
  muffle(on: boolean): void {
    if (on === this.muffled) return; this.muffled = on; const { ctx } = this; glide(ctx, this.ear.frequency, on ? UNDER : OPEN, on ? 0.12 : 1.8, true);
    if (on) { const g = gain(ctx, 0, this.headVol), osc = [3712, 3731, 5210].map((f, i) => { const s = ctx.createOscillator(); s.frequency.value = f; s.connect(gain(ctx, [0.6, 0.5, 0.18][i], g)); s.start(); return s; }); const t = ctx.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + 0.08); g.gain.setTargetAtTime(0.0035, t + 0.6, 2.2); this.hush = { osc, g }; }
    else if (this.hush) { const h = this.hush; this.hush = null; glide(ctx, h.g.gain, 0, 1.4); for (const s of h.osc) s.stop(ctx.currentTime + 1.5); h.osc[0].onended = () => h.g.disconnect(); }
  }

  /** The set is a cheap loudspeaker: hiss that thins out, a whistle that slides into place, then keying and a voice behind it. */
  private radio: { out: GainNode; hiss: GainNode; talk: GainNode; key: GainNode; tone: GainNode; whistle: OscillatorNode; wg: GainNode; osc: OscillatorNode[]; loops: Voice[]; next: number; c: number } | null = null;
  radioTune(clarity: number | null): void {
    const { ctx, bank } = this;
    if (clarity === null) { const r = this.radio; if (!r) return; this.radio = null; glide(ctx, r.out.gain, 0, 0.25); const t = ctx.currentTime + 0.3; for (const o of r.osc) o.stop(t); for (const l of r.loops) l.stop(t, 0.02); r.osc[0].onended = () => r.out.disconnect(); return; }
    const c = clamp(clarity); let r = this.radio;
    if (!r) {
      const hp = filter(ctx, 'highpass', 340), lp = filter(ctx, 'lowpass', 3300), out = gain(ctx, 0, this.sfxVol); hp.connect(lp); lp.connect(out); const make = (f: number, g: GainNode) => { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(g); o.start(); return o; };
      const tone = gain(ctx, 0, hp), key = gain(ctx, 0, tone), wg = gain(ctx, 0, hp), whistle = make(2400, wg), beep = make(646, key), over = make(1293, gain(ctx, 0.14, key));
      const x: NonNullable<Engine['radio']> = (r = { out, hiss: gain(ctx, 0, hp), talk: gain(ctx, 0, hp), key, tone, whistle, wg, osc: [whistle, beep, over], loops: [], next: ctx.currentTime + 0.1, c: -1 }); this.radio = x; glide(ctx, out.gain, 1, 0.2);
      for (const [id, g] of [['l_static', x.hiss], ['l_talk', x.talk]] as const) void bank.want(id, 0, NOW).then((b) => { if (b && this.radio === x) x.loops.push(play(ctx, b, [g], { loop: true, offset: rand(0, b.duration) })); });
    }
    if (Math.abs(c - r.c) < 0.012) return; r.c = c; const near = c * c * (3 - 2 * c);
    glide(ctx, r.hiss.gain, 1.35 - near * 1.22, 0.09); glide(ctx, r.talk.gain, clamp((c - 0.45) * 1.8) ** 1.5 * 1.1, 0.09); glide(ctx, r.tone.gain, 0.02 + near * 0.11, 0.09); glide(ctx, r.wg.gain, c > 0.97 ? 0 : 0.05 * Math.sin(Math.PI * clamp(0.12 + c * 0.88)), 0.09); glide(ctx, r.whistle.frequency, 240 + (1 - c) ** 1.4 * 2300, 0.09);
  }
  private radioTick(): void {
    const r = this.radio, t = this.ctx.currentTime; if (!r) return; if (r.next < t) r.next = t + 0.05; const u = 0.085, k = r.key.gain;
    // A real call: the letters of the two words the whole game turns around, "FLY WEST".
    while (r.next < t + 0.5) for (const ch of '..-. .-.. -.--  .-- . ... -   ') { if (ch === ' ') { r.next += u * 2; continue; } const d = ch === '.' ? u : u * 3; k.setValueAtTime(0, r.next); k.linearRampToValueAtTime(1, r.next + 0.006); k.setValueAtTime(1, r.next + d); k.linearRampToValueAtTime(0, r.next + d + 0.008); r.next += d + u; }
  }

  private sun: { level: number; parts: { g: GainNode; v: Voice; k: number }[]; lp: BiquadFilterNode } | null = null;
  sunExposure(level: number): void {
    const l = clamp(level), { ctx, bank } = this; let s = this.sun; if (!l) { if (!s) return; this.sun = null; for (const p of s.parts) { glide(ctx, p.g.gain, 0, 0.7); p.v.stop(ctx.currentTime + 0.7, 0.03); } const { lp, parts } = s; if (parts[0]) parts[0].v.src.addEventListener('ended', () => lp.disconnect(), { once: true }); else lp.disconnect(); return; }
    if (!s) { const x = (s = { level: 0, parts: [], lp: filter(ctx, 'lowpass', 1200) } as NonNullable<Engine['sun']>); this.sun = x; x.lp.connect(this.sfxVol); for (const [id, k] of [['l_sizzle', 0.95], ['l_sun', 1.5]] as const) void bank.want(id, 0, NOW).then((b) => { if (!b || this.sun !== x) return; const g = gain(ctx, 0, x.lp); x.parts.push({ g, v: play(ctx, b, [g], { loop: true, offset: rand(0, b.duration) }), k }); glide(ctx, g.gain, k * (0.25 + x.level), 0.3); }); }
    if (Math.abs(l - s.level) < 0.02) return; s.level = l; glide(ctx, s.lp.frequency, 1500 * 2 ** (l * 3.3), 0.25, true); for (const p of s.parts) glide(ctx, p.g.gain, p.k * (0.25 + l), 0.25);
  }
}
