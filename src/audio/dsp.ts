// Sample maths used to build every sound of the game. No Web Audio here, so it runs in a worker, in the page, or in Node.
export type Rnd = () => number;
export const rng = (seed: number): Rnd => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const mtof = (m: number): number => 440 * 2 ** ((m - 69) / 12);
export const db = (x: number): number => 10 ** (x / 20);

/** A value that changes over time: a number, or [seconds, value] points joined by straight lines. */
export type Curve = number | readonly (readonly [number, number])[];
function reader(c: Curve, sr: number): (i: number) => number {
  if (typeof c === 'number') return () => c;
  let s = 0;
  return (i) => {
    const t = i / sr;
    while (s < c.length - 1 && t >= c[s + 1][0]) s++;
    const a = c[s], b = c[s + 1];
    if (!b || t <= a[0]) return a[1];
    return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
  };
}
/** An exponential slide from a to b, starting at t0. */
export const slide = (a: number, b: number, dur: number, t0 = 0, bend = 1): [number, number][] => Array.from({ length: 13 }, (_, i) => { const p = i / 12; return [t0 + dur * p ** bend, a * (b / a) ** p] as [number, number]; });

type BQ = 'lp' | 'hp' | 'bp' | 'pk' | 'hs' | 'ls';
export function biquad(x: Float32Array, sr: number, type: BQ, f: number, q = 0.7071, gain = 0): Float32Array {
  const w = 2 * Math.PI * Math.min(f, sr * 0.49) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (gain / 40), sq = 2 * Math.sqrt(A) * al;
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = b1; a2 = 1 - al / A; }
  else if (type === 'hs') { b0 = A * (A + 1 + (A - 1) * c + sq); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - sq); a0 = A + 1 - (A - 1) * c + sq; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - sq; }
  else { b0 = A * (A + 1 - (A - 1) * c + sq); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - sq); a0 = A + 1 + (A - 1) * c + sq; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - sq; }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let z1 = 0, z2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; }
  return x;
}

/** In-place complex FFT (sign +1), radix 2, split in blocks so it can pause. */
function* fft(re: Float32Array, im: Float32Array): Generator<void> {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  yield;
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, cs = new Float32Array(h), sn = new Float32Array(h);
    for (let k = 0; k < h; k++) { cs[k] = Math.cos((Math.PI * k) / h); sn[k] = Math.sin((Math.PI * k) / h); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) {
      const a = i + k, b = a + h, xr = re[b] * cs[k] - im[b] * sn[k], xi = re[b] * sn[k] + im[b] * cs[k];
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
    if (len > 512) yield;
  }
}

/** Decaying partial: [frequency, amplitude, seconds to fall 60 dB]. */
export type Mode = readonly [number, number, number];
/** [frequency, amplitude, bandwidth in Hz] for spectral loops. */
export type Partial3 = readonly [number, number, number];

export type Vowel = 'a' | 'ae' | 'e' | 'i' | 'o' | 'u' | 'er' | 'uh' | 'm' | 'n';
const FORM: Record<Vowel, [number, number, number]> = { a: [760, 1150, 2500], ae: [680, 1720, 2450], e: [530, 1840, 2500], i: [290, 2250, 3000], o: [560, 860, 2450], u: [320, 900, 2250], er: [480, 1330, 1720], uh: [580, 1250, 2450], m: [240, 1050, 2100], n: [250, 1500, 2500] };

export interface VoiceOpts {
  dur: number; f0: Curve; amp: Curve; breath?: Curve; vow: readonly (readonly [number, Vowel])[];
  /** Length of the throat: 1 man, 1.17 woman, 1.35 child. */ size?: number;
  rough?: number; jitter?: number; tilt?: number; bw?: number;
  /** Brightness above 1.7 kHz in dB. Effort and breath are bright, muttering is dull. */ air?: number;
  fric?: readonly (readonly [number, number])[]; fricF?: readonly (readonly [number, number])[];
}

export class Kit {
  readonly n: number; readonly L: Float32Array; readonly R: Float32Array | null;
  constructor(readonly sr: number, readonly dur: number, stereo: boolean, readonly rnd: Rnd) {
    this.n = Math.ceil(sr * dur - 1e-6); this.L = new Float32Array(this.n); this.R = stereo ? new Float32Array(this.n) : null;
  }
  r(a: number, b: number): number { return a + (b - a) * this.rnd(); }
  /** x, off by up to p in both directions. */
  v(x: number, p = 0.06): number { return x * (1 + p * (this.rnd() * 2 - 1)); }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.rnd() * a.length)]; }
  buf(d: number): Float32Array { return new Float32Array(Math.max(8, Math.ceil(d * this.sr))); }

  // ---- mixing
  add(x: Float32Array, at = 0, g = 1, pan = 0): void {
    const o = Math.round(at * this.sr), s = Math.max(0, -o), e = Math.min(x.length, this.n - o), { L, R } = this;
    if (!R) { for (let i = s; i < e; i++) L[o + i] += x[i] * g; return; }
    const a = ((pan + 1) * Math.PI) / 4, gl = Math.cos(a) * Math.SQRT2 * g, gr = Math.sin(a) * Math.SQRT2 * g;
    for (let i = s; i < e; i++) { L[o + i] += x[i] * gl; R[o + i] += x[i] * gr; }
  }
  /** Like add, but first brings x to peak 1, so g is the real level of the layer. */
  put(x: Float32Array, at = 0, g = 1, pan = 0): void { this.add(this.norm(x), at, g, pan); }
  /** Two different takes, one per ear. */
  wide(make: () => Float32Array, at = 0, g = 1, w = 0.9): void { if (!this.R) { this.put(make(), at, g); return; } this.put(make(), at, g * 0.72, -w); this.put(make(), at, g * 0.72, w); }

  // ---- sources
  white(d: number): Float32Array { const x = this.buf(d), { rnd } = this; for (let i = 0; i < x.length; i++) x[i] = rnd() * 2 - 1; return x; }
  pink(d: number): Float32Array {
    const x = this.buf(d), { rnd } = this; let a = 0, b = 0, c = 0, e = 0, f = 0;
    for (let i = 0; i < x.length; i++) { const w = rnd() * 2 - 1; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; e = 0.99 * e + w * 0.05; f = a + b + c + w * 0.1848; x[i] = f * 0.32; }
    return x;
  }
  brown(d: number): Float32Array { const x = this.buf(d), { rnd } = this; let y = 0; for (let i = 0; i < x.length; i++) { y = 0.996 * y + (rnd() * 2 - 1) * 0.09; x[i] = y; } return x; }
  /** wave: 0 sine, 1 saw, 2 square, 3 triangle. wob adds a slow natural drift in pitch. */
  tone(d: number, f: Curve, wave = 0, wob = 0): Float32Array {
    const x = this.buf(d), { sr } = this, rd = reader(f, sr); let p = this.rnd(), dt = 0, w = 0, wt = 0;
    if (wave === 0) p = 0;
    for (let i = 0; i < x.length; i++) {
      if ((i & 15) === 0) { if (wob) { if ((i & 2047) === 0) wt = (this.rnd() * 2 - 1) * wob; w += (wt - w) * 0.02; } dt = Math.min(0.48, (rd(i) * (1 + w)) / sr); }
      p += dt; if (p >= 1) p -= 1;
      if (wave === 0) x[i] = Math.sin(2 * Math.PI * p);
      else if (wave === 3) x[i] = 1 - 4 * Math.abs(p - 0.5);
      else {
        let y = 2 * p - 1 - blep(p, dt);
        if (wave === 2) { let q = p + 0.5; if (q >= 1) q -= 1; y = (y - (2 * q - 1 - blep(q, dt))); }
        x[i] = y;
      }
    }
    return x;
  }
  /** A train of single-sample clicks. Feeds resonators for creaks, motors, zips and engines. */
  pulses(d: number, rate: Curve, jit = 0.1, amp = 0.3): Float32Array {
    const x = this.buf(d), rd = reader(rate, this.sr); let next = 0;
    while (next < x.length) { x[Math.floor(next)] += 1 - amp * this.rnd(); next += (this.sr / Math.max(0.5, rd(next))) * (1 + jit * (this.rnd() * 2 - 1)); }
    return x;
  }
  /** Struck object: a sum of decaying partials. */
  modes(d: number, m: readonly Mode[]): Float32Array {
    const x = this.buf(d), { sr } = this;
    for (const [f, a, t] of m) {
      if (f > sr * 0.47 || f < 12) continue;
      const r = Math.exp(-6.91 / (t * sr)), w = (2 * Math.PI * f) / sr, c = 2 * r * Math.cos(w), r2 = r * r, e = Math.min(x.length, Math.ceil(t * sr * 1.35));
      let y1 = 0, y2 = (-a * Math.sin(w)) / r;
      for (let i = 0; i < e; i++) { const y = c * y1 - r2 * y2; x[i] += y; y2 = y1; y1 = y; }
    }
    return x;
  }
  /** The modes of a stiff plate: dense and inharmonic, like doors, hulls and tanks. */
  plate(f0: number, count: number, t60: number, o: { damp?: number; slope?: number; max?: number } = {}): Mode[] {
    const out: Mode[] = [], asp = this.r(1.25, 1.7);
    for (let m = 1; m < 9; m++) for (let n = 1; n < 9; n++) { const f = (f0 * (m * m + n * n * asp)) / (1 + asp); if (f < (o.max ?? 9000)) out.push([this.v(f, 0.02), this.r(0.4, 1) * (f0 / f) ** (o.slope ?? 0.6), t60 * this.v((f0 / f) ** (o.damp ?? 0.5), 0.25)]); }
    return out.sort((a, b) => a[0] - b[0]).slice(0, count);
  }

  // ---- processors, all work in place and return the same array
  lp(x: Float32Array, f: Curve, q = 0.7071): Float32Array { return typeof f === 'number' ? biquad(x, this.sr, 'lp', f, q) : this.svf(x, 0, f, q); }
  hp(x: Float32Array, f: Curve, q = 0.7071): Float32Array { return typeof f === 'number' ? biquad(x, this.sr, 'hp', f, q) : this.svf(x, 2, f, q); }
  bp(x: Float32Array, f: Curve, q = 1): Float32Array { return this.svf(x, 1, f, q); }
  pk(x: Float32Array, f: number, q: number, g: number): Float32Array { return biquad(x, this.sr, 'pk', f, q, g); }
  svf(x: Float32Array, mode: 0 | 1 | 2, f: Curve, q: number): Float32Array {
    const { sr } = this, rd = reader(f, sr), k = 1 / q; let i1 = 0, i2 = 0, a1 = 0, a2 = 0, a3 = 0;
    for (let i = 0; i < x.length; i++) {
      if ((i & 15) === 0) { const g = Math.tan(Math.PI * Math.min(0.47, Math.max(5, rd(i)) / sr)); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
      const v0 = x[i], v3 = v0 - i2, v1 = a1 * i1 + a2 * v3, v2 = i2 + a2 * i1 + a3 * v3;
      i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; x[i] = mode === 0 ? v2 : mode === 1 ? v1 * k : v0 - k * v1 - v2;
    }
    return x;
  }
  /** Sends x through resonators, like tapping or scraping an object with it. */
  ring(x: Float32Array, m: readonly Mode[], dry = 0): Float32Array {
    const { sr } = this, out = new Float32Array(x.length);
    if (dry) for (let i = 0; i < x.length; i++) out[i] = x[i] * dry;
    for (const [f, a, t] of m) {
      if (f > sr * 0.47) continue;
      const r = Math.exp(-6.91 / (t * sr)), w = (2 * Math.PI * f) / sr, c = 2 * r * Math.cos(w), r2 = r * r, g = a * Math.sin(w); let y1 = 0, y2 = 0;
      for (let i = 0; i < x.length; i++) { const y = x[i] * g + c * y1 - r2 * y2; out[i] += y; y2 = y1; y1 = y; }
    }
    x.set(out); return x;
  }
  env(x: Float32Array, c: Curve): Float32Array { const rd = reader(c, this.sr); for (let i = 0; i < x.length; i++) x[i] *= rd(i); return x; }
  /** Short rise, exponential fall. tau is the time to fall to 37 %. */
  dec(x: Float32Array, tau: number, att = 0.0015): Float32Array {
    const k = Math.exp(-1 / (tau * this.sr)), a = Math.max(1, att * this.sr); let g = 1;
    for (let i = 0; i < x.length; i++) { x[i] *= i < a ? 0.5 - 0.5 * Math.cos((Math.PI * i) / a) : (g *= k); }
    return x;
  }
  sat(x: Float32Array, drive: number): Float32Array { const n = 1 / Math.tanh(drive); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * drive) * n; return x; }
  /** Random slow loudness changes, rate in Hz, depth 0..1. */
  flutter(x: Float32Array, rate: number, depth: number): Float32Array {
    const seg = Math.max(2, Math.round(this.sr / rate)); let a = 1 - depth * this.rnd(), b = 1 - depth * this.rnd();
    for (let i = 0; i < x.length; i++) { const p = (i % seg) / seg; if (i && i % seg === 0) { a = b; b = 1 - depth * this.rnd(); } x[i] *= a + (b - a) * p * p * (3 - 2 * p); }
    return x;
  }
  norm(x: Float32Array, to = 1): Float32Array { let m = 1e-9; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } const g = to / m; for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
  rev(x: Float32Array): Float32Array { return x.reverse(); }
  /** Fold the end back over the start so the sound can repeat without a seam. n is the wanted loop length in samples. */
  seam(x: Float32Array, n: number): Float32Array { const xf = x.length - n, y = x.slice(0, n); for (let i = 0; i < xf; i++) { const p = (i / xf) * Math.PI * 0.5; y[i] = x[i] * Math.sin(p) + x[n + i] * Math.cos(p); } return y; }

  // ---- space
  /** A small hall built into the sound itself: eight crossed delay lines. */
  verb(t60: number, mix: number, o: { damp?: number; pre?: number; size?: number; dry?: number; /** For loops: the tail runs over the end into the start. */ wrap?: boolean } = {}): void {
    const { sr, n, L, R } = this, size = o.size ?? 1, d = [29.7, 37.1, 41.1, 43.7, 53, 59.3, 67.9, 73.1].map((m) => Math.max(8, Math.round((m * size * sr) / 1000)));
    const lines = d.map((k) => new Float32Array(k)), g = d.map((k) => 10 ** ((-3 * k) / (t60 * sr))), z = new Float64Array(8), y = new Float64Array(8), idx = new Int32Array(8);
    const damp = 1 - Math.exp((-2 * Math.PI * Math.min(o.damp ?? 4500, sr * 0.45)) / sr), pre = Math.round((o.pre ?? 0.012) * sr), dry = o.dry ?? 1, src = R ? L.map((v, i) => (v + R[i]) * 0.5) : L.slice();
    for (const m of [5.1, 7.7, 12.3]) { const k = Math.round((m * sr) / 1000), b = new Float32Array(k); let p = 0; for (let i = 0; i < src.length; i++) { const v = b[p], u = src[i] + v * 0.6; src[i] = v - u * 0.6; b[p] = u; if (++p === k) p = 0; } }
    for (let i = o.wrap ? -Math.min(n, Math.round(t60 * sr)) : 0; i < n; i++) {
      const x = i >= pre ? src[i - pre] : o.wrap ? src[(i - pre + 2 * n) % n] : 0;
      for (let j = 0; j < 8; j++) { const v = lines[j][idx[j]]; z[j] += (v - z[j]) * damp; y[j] = z[j] * g[j]; }
      for (let s = 1; s < 8; s <<= 1) for (let j = 0; j < 8; j++) if (!(j & s)) { const a = y[j], b = y[j | s]; y[j] = a + b; y[j | s] = a - b; }
      let l = 0, r = 0;
      for (let j = 0; j < 8; j++) { const v = y[j] * 0.35355; lines[j][idx[j]] = v + x * (j & 1 ? -0.5 : 0.5); if (++idx[j] === d[j]) idx[j] = 0; if (j & 1) r += v; else l += v; }
      if (i < 0) continue;
      if (R) { L[i] = L[i] * dry + l * mix; R[i] = R[i] * dry + r * mix; } else L[i] = L[i] * dry + (l + r) * 0.7 * mix;
    }
  }
  /** Single echoes, each darker than the last. */
  echo(times: readonly number[], g: number, dark = 1800): void {
    const src = this.R ? this.L.map((v, i) => (v + this.R![i]) * 0.5) : this.L.slice(); let k = g, f = dark;
    times.forEach((t, i) => { biquad(src, this.sr, 'lp', f, 0.6); this.add(src, t, k, i % 2 ? 0.55 : -0.55); k *= g; f *= 0.8; });
  }

  // ---- voices
  voice(o: VoiceOpts): Float32Array {
    const { sr, rnd } = this, x = this.buf(o.dur), n = x.length, sz = o.size ?? 1, bw = o.bw ?? 1, rough = o.rough ?? 0, jit = o.jitter ?? 0.012, tp = 0.4, tn = 0.6;
    const F = [0, 1, 2].map((k) => reader(o.vow.map(([t, v]) => [t, FORM[v][k] * sz] as [number, number]), sr)), f0 = reader(o.f0, sr), amp = reader(o.amp, sr), br = reader(o.breath ?? 0.06, sr), fr = o.fric ? reader(o.fric, sr) : null, ff = reader(o.fricF ?? 5000, sr);
    const y1 = new Float64Array(5), y2 = new Float64Array(5), A = new Float64Array(5), B = new Float64Array(5), C = new Float64Array(5), BW = [85, 100, 140, 200, 260];
    const tilt = 1 - Math.exp((-2 * Math.PI * (o.tilt ?? 3200)) / sr); let p = rnd(), dt = 0, sh = 1, odd = 1, lt = 0, a = 0, b = 0, f = 0, i1 = 0, i2 = 0, g1 = 0, g2 = 0, g3 = 0, drift = 0;
    for (let i = 0; i < n; i++) {
      if ((i & 31) === 0) {
        for (let k = 0; k < 5; k++) { const fr0 = k < 3 ? F[k](i) : (k === 3 ? 3500 : 4500) * sz, fq = Math.min(fr0, sr * 0.46); const c = -Math.exp((-2 * Math.PI * BW[k] * bw) / sr); C[k] = c; B[k] = 2 * Math.exp((-Math.PI * BW[k] * bw) / sr) * Math.cos((2 * Math.PI * fq) / sr); A[k] = 1 - B[k] - c; }
        a = amp(i); b = br(i); f = fr ? fr(i) : 0; drift += (rnd() - 0.5) * 0.004 - drift * 0.05;
        if (f) { const g = Math.tan(Math.PI * Math.min(0.45, ff(i) / sr)); g1 = 1 / (1 + g * (g + 0.8)); g2 = g * g1; g3 = g * g2; }
      }
      p += dt || f0(i) / sr;
      if (p >= 1 || !dt) { if (p >= 1) p -= 1; odd = -odd; dt = (f0(i) * (1 + drift + jit * (rnd() * 2 - 1) * (1 + rough * 4))) / sr; sh = 1 - rough * (odd > 0 ? 0.55 : 0) - (0.06 + rough * 0.4) * rnd(); }
      let s = p < tp ? Math.sin((Math.PI * p) / tp) : p < tn ? -1.9 * Math.sin((Math.PI * 0.5 * (p - tp)) / (tn - tp)) : 0;
      lt += (s * sh - lt) * tilt; const w = rnd() * 2 - 1; s = lt * a + w * b * (0.35 + 0.65 * (p < tn ? 1 : 0.4) * (a > 0.02 ? 1 : 1.4));
      for (let k = 0; k < 5; k++) { const y = A[k] * s + B[k] * y1[k] + C[k] * y2[k]; y2[k] = y1[k]; y1[k] = y; s = y; }
      if (f) { const v3 = w - i2, v1 = g1 * i1 + g2 * v3, v2 = i2 + g2 * i1 + g3 * v3; i1 = 2 * v1 - i1; i2 = 2 * v2 - i2; s += v1 * f; }
      x[i] = s;
    }
    return biquad(x, sr, 'hs', 1700, 0.6, o.air ?? 8);
  }
  /** Speech with no words: real syllable rhythm, melody and consonants, nothing to understand. */
  speech(o: { dur: number; f0: number; size?: number; rate?: number; whisper?: boolean; tense?: number; lead?: number }): Float32Array {
    const ten = o.tense ?? 0, rate = o.rate ?? 1, w = !!o.whisper, f0: [number, number][] = [[0, o.f0]], amp: [number, number][] = [[0, 0]], br: [number, number][] = [[0, 0]], vow: [number, Vowel][] = [[0, 'uh']], fr: [number, number][] = [[0, 0]], ff: [number, number][] = [[0, 4000]];
    let t = o.lead ?? 0, left = Math.round(this.r(4, 9)), top = this.v(1.12, 0.08);
    const V: Vowel[] = ['a', 'e', 'i', 'o', 'u', 'ae', 'uh', 'er', 'uh'];
    while (t < o.dur - 0.2) {
      const c = this.rnd(), vw = this.pick(V), len = this.r(0.075, 0.19) / rate * (left === 1 ? 1.7 : 1), acc = this.rnd() < 0.35 ? 1 : 0.62, A = w ? 0 : acc, Bn = w ? acc * 1.5 : 0.05 + ten * 0.05;
      if (c < 0.28) { t += 0.035 / rate; const f = this.pick([900, 1900, 4200]); fr.push([t, 0], [t + 0.003, 0.5], [t + 0.02, 0.12], [t + 0.045, 0]); ff.push([t, f], [t + 0.05, f]); t += 0.03; }
      else if (c < 0.5) { const f = this.pick([5600, 3000, 4200]), l = this.r(0.05, 0.11) / rate; fr.push([t, 0], [t + l * 0.4, 0.28], [t + l, 0.02], [t + l + 0.01, 0]); ff.push([t, f], [t + l, f]); t += l; }
      else if (c < 0.68) { const l = this.r(0.04, 0.08); vow.push([t, this.rnd() < 0.5 ? 'm' : 'n'], [t + l, 'n']); amp.push([t + 0.01, A * 0.4], [t + l, A * 0.4]); br.push([t + l, Bn * 0.3]); t += l; }
      vow.push([t + len * 0.25, vw], [t + len * 0.8, vw]); amp.push([t, A * 0.25], [t + len * 0.25, A], [t + len * 0.7, A * 0.85], [t + len, A * 0.12]); br.push([t, Bn * 0.3], [t + len * 0.3, Bn], [t + len, Bn * 0.2]);
      f0.push([t + len * 0.3, o.f0 * top * (acc > 0.9 ? 1.16 + ten * 0.25 : 1) * this.v(1, 0.05)], [t + len, o.f0 * top * 0.95]); top *= 0.975; t += len;
      if (--left <= 0) { amp.push([t + 0.03, 0]); br.push([t + 0.04, 0]); f0.push([t, o.f0 * 0.82]); t += this.r(0.14, 0.5) * (1 - ten * 0.6); amp.push([t, 0]); br.push([t, 0]); fr.push([t, 0]); left = Math.round(this.r(4, 9)); top = this.v(1.14, 0.1); }
    }
    amp.push([t + 0.02, 0]); br.push([t + 0.03, 0]); fr.push([t + 0.02, 0]);
    const inc = (a: [number, number][]) => a.sort((p, q) => p[0] - q[0]);
    return this.voice({ dur: o.dur, f0: inc(f0), amp: inc(amp), breath: inc(br), vow, fric: inc(fr), fricF: inc(ff), size: o.size, rough: ten * 0.35, tilt: 2200 + ten * 2500, air: w ? 17 : 8 + ten * 5 });
  }

  // ---- seamless material
  /** Noise and soft tones drawn straight into a spectrum with random phases. The result repeats perfectly. Returns two independent channels. */
  *spectral(n: number, mag: ((f: number) => number) | null, parts: readonly Partial3[] = []): Generator<void, [Float32Array, Float32Array]> {
    const re = new Float32Array(n), im = new Float32Array(n), df = this.sr / n, half = n >> 1, m = new Float32Array(half), { rnd } = this;
    if (mag) for (let k = 1; k < half; k++) m[k] = mag(k * df) * Math.sqrt(df) * 0.05;
    for (const [f, a, bw] of parts) {
      const c = f / df, s = Math.max(0.45, bw / df / 2.355), lo = Math.max(1, Math.floor(c - s * 4)), hi = Math.min(half - 1, Math.ceil(c + s * 4)), nrm = a / Math.sqrt(s * 1.7725) * 0.5;
      for (let k = lo; k <= hi; k++) { const g = nrm * Math.exp(-0.5 * ((k - c) / s) ** 2); m[k] = Math.sqrt(m[k] * m[k] + g * g); }
    }
    yield;
    for (let k = 1; k < half; k++) { if (m[k] < 1e-7) continue; const p = rnd() * 6.2831853, q = rnd() * 6.2831853, a = m[k] * 0.7071; re[k] = a * Math.cos(p); im[k] = a * Math.sin(p); re[n - k] = a * Math.cos(q); im[n - k] = a * Math.sin(q); }
    yield; yield* fft(re, im); return [re, im];
  }
  /** Slow swell that repeats with the loop: a sum of a few whole-number sines, 1 - depth .. 1. */
  breathe(x: Float32Array, cycles: readonly number[], depth: number): Float32Array {
    const ph = cycles.map(() => this.rnd() * 6.283), n = x.length; let g = 1;
    for (let i = 0; i < n; i++) { if ((i & 31) === 0) { let s = 0; for (let k = 0; k < cycles.length; k++) s += Math.sin((6.2831853 * cycles[k] * i) / n + ph[k]); s = 0.5 + (0.5 * s) / cycles.length ** 0.7; g = 1 - depth * (1 - Math.max(0, Math.min(1, s))); } x[i] *= g; }
    return x;
  }
  /** Adds into a loop buffer, wrapping around its end. */
  wrap(into: Float32Array, x: Float32Array, at: number, g = 1): void { const n = into.length; let o = Math.floor(at * this.sr) % n; for (let i = 0; i < x.length; i++) { into[o] += x[i] * g; if (++o === n) o = 0; } }
}
const blep = (p: number, dt: number): number => { if (p < dt) { const t = p / dt; return t + t - t * t - 1; } if (p > 1 - dt) { const t = (p - 1) / dt; return t * t + t + t + 1; } return 0; };

// ---------------------------------------------------------------- finishing
/** Loudest 400 ms in LUFS (ITU-R BS.1770 weighting), and the gated average. */
export function loudness(chs: readonly Float32Array[], sr: number): { max: number; avg: number } {
  const n = chs[0].length, hop = Math.round(sr * 0.1), blocks = Math.max(1, Math.floor(n / hop)), e = new Float64Array(blocks + 4);
  for (const c of chs) { const x = biquad(biquad(c.slice(), sr, 'hs', 1500, 0.7071, 4), sr, 'hp', 38, 0.5); for (let i = 0; i < n; i++) e[Math.min(blocks - 1, Math.floor(i / hop))] += x[i] * x[i]; }
  const w: number[] = []; for (let i = -3; i < blocks; i++) { let s = 0; for (let k = 0; k < 4; k++) s += e[i + k] ?? 0; w.push(s / (4 * hop)); }
  const L = (p: number) => -0.691 + 10 * Math.log10(p + 1e-12), g1 = w.filter((p) => L(p) > -70), mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length), rel = L(mean(g1)) - 10;
  return { max: L(Math.max(...w)), avg: L(mean(g1.filter((p) => L(p) > rel))) };
}

/** Peak limiter with look-ahead: turns the level down before a peak arrives, so nothing is clipped. */
export function limit(chs: Float32Array[], sr: number, ceil: number): void {
  const n = chs[0].length, la = Math.round(sr * 0.003), rel = Math.exp(-1 / (0.07 * sr)), need = new Float32Array(n + la); let over = false;
  for (let i = 0; i < n; i++) { let p = 0; for (const c of chs) { const a = Math.abs(c[i]); if (a > p) p = a; } need[i] = p > ceil ? ceil / p : 1; if (need[i] < 1) over = true; }
  if (!over) return;
  need.fill(1, n); let m = 1; const g = new Float32Array(n + la);
  for (let i = n + la - 1, hold = 0, v = 1; i >= 0; i--) { if (need[i] <= v) { v = need[i]; hold = la; } else if (hold-- <= 0) v = need[i]; g[i] = v; }
  let s = g[0]; const k = 1 - Math.exp(-3.2 / la);
  for (let i = 0; i < n; i++) { const want = g[i]; if (want < m) m += (want - m) * k; else m = 1 - (1 - m) * rel; s = Math.min(m, need[i]); for (const c of chs) c[i] *= s; }
}
