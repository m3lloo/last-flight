// Small helpers for Web Audio nodes: smooth changes and one-shot players that clean up after themselves.
export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const rand = (a: number, b: number): number => a + (b - a) * Math.random();
export const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

/** Move a value smoothly from wherever it is now. Reaches the target exactly, so 0 is real silence. */
export function glide(ctx: BaseAudioContext, p: AudioParam, to: number, sec: number, log = false): void {
  const t = ctx.currentTime, v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t);
  if (log) p.exponentialRampToValueAtTime(to, t + Math.max(0.01, sec)); else p.linearRampToValueAtTime(to, t + Math.max(0.01, sec));
}
export const gain = (ctx: BaseAudioContext, v: number, ...to: AudioNode[]): GainNode => { const g = ctx.createGain(); g.gain.value = v; for (const n of to) g.connect(n); return g; };
export const filter = (ctx: BaseAudioContext, type: BiquadFilterType, f: number, q = 0.7): BiquadFilterNode => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

export interface Voice { src: AudioBufferSourceNode; g: GainNode; /** When it will have ended. */ end: number; stop(at: number, fade: number): void }
export interface PlayOpts { at?: number; vol?: number; rate?: number; pan?: number; lp?: number; hp?: number; loop?: boolean; offset?: number; attack?: number }

/** Plays a buffer into one or more nodes and takes the whole chain apart when it is over. */
export function play(ctx: BaseAudioContext, buf: AudioBuffer, to: readonly AudioNode[], o: PlayOpts = {}): Voice {
  const src = ctx.createBufferSource(), at = Math.max(ctx.currentTime, o.at ?? 0), rate = o.rate ?? 1, vol = o.vol ?? 1, g = ctx.createGain(), chain: AudioNode[] = [src];
  src.buffer = buf; src.playbackRate.value = rate; src.loop = !!o.loop;
  if (o.hp) chain.push(filter(ctx, 'highpass', o.hp)); if (o.lp) chain.push(filter(ctx, 'lowpass', o.lp));
  chain.push(g); if (o.pan) { const p = ctx.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); chain.push(p); }
  for (let i = 1; i < chain.length; i++) chain[i - 1].connect(chain[i]); for (const n of to) chain[chain.length - 1].connect(n);
  if (o.attack) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + o.attack); } else g.gain.value = vol;
  src.start(at, o.offset ?? 0); src.onended = () => { for (const n of chain) n.disconnect(); src.onended = null; };
  const v: Voice = { src, g, end: o.loop ? Infinity : at + (buf.duration - (o.offset ?? 0)) / rate, stop(t, fade) {
    const s = Math.max(t, ctx.currentTime), e = s + Math.max(0.01, fade); if (v.end <= s) return; v.end = e;
    if (s <= ctx.currentTime + 0.003) { const x = g.gain.value; g.gain.cancelScheduledValues(s); g.gain.setValueAtTime(x, s); } else { g.gain.cancelScheduledValues(s); g.gain.setValueAtTime(vol, s); }
    g.gain.linearRampToValueAtTime(0, e); src.stop(e + 0.02);
  } };
  return v;
}
