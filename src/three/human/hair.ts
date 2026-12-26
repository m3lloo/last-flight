// Hair: a soft-edged layer on the scalp, plus many flat locks that grow out of it, follow a flow and lie on the head.
import { B } from './bones';
import type { HeadBuild } from './head';
import type { Look } from './looks';
import { bell, clamp, curve, hex, K, lerp, mix, mul, pickQ, rng, smooth, type Mesher, type RGB } from './mesh';

export type HairKind = 'bald' | 'buzz' | 'short' | 'back' | 'crop' | 'bob' | 'long' | 'pony' | 'bun' | 'curls' | 'coily' | 'locs' | 'pigtails';
export interface HairP {
  kind: HairKind; color: string; /** lighter ends */ tip?: string; /** 0..1 share of grey */ grey?: number; /** thickness over the scalp, cm */ vol?: number; /** length of loose hair, cm, or height where it ends (cm above the chin) for hanging hair */ len?: number;
  /** where the hair is parted, -3..3, + = left */ part?: number; /** hairline moved back, 0..2 */ recede?: number; /** loose ends */ messy?: number; curl?: number; /** hair over the forehead */ fringe?: number;
  /** full beard length in cm, moustache, chin beard only */ beard?: number; stache?: number; goatee?: number; beardC?: string;
}
type V3 = [number, number, number];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Lower edge of the hair on the scalp, as a row of the head cage. a = 0 forehead, 6.5 ear, 9 back. */
const LINE: [number, number][] = [[0, 3.02], [1.4, 3.0], [2.8, 3.12], [3.7, 3.4], [4.35, 4.0], [4.9, 4.9], [5.3, 6.3], [5.5, 8.4], [5.8, 8.4], [6.05, 7.8], [6.4, 7.4], [6.9, 7.8], [7.25, 9.2], [7.55, 10.8], [7.95, 13.2], [8.45, 15.2], [9, 15.6]];

/** Distance from the skin in any direction, so locks can lie on the head without cutting through it. */
class Skull {
  private r = new Float32Array(64 * 40); readonly c: V3 = [0, 13, -0.6];
  constructor(h: HeadBuild, ears: boolean) {
    const o: number[] = [0, 0, 0], { r, c } = this;
    for (let i = 0; i < 90; i++) for (let j = 0; j < 90; j++) { h.at((i / 90) * 18 - 9, (j / 89) * 21.8, 0, o); const x = o[0] - c[0], y = o[1] - c[1], z = o[2] - c[2], l = Math.hypot(x, y, z), k = this.cell(x, y, z, l); r[k] = Math.max(r[k], l); }
    for (let pass = 0; pass < 6; pass++) for (let j = 0; j < 40; j++) for (let i = 0; i < 64; i++) if (!r[j * 64 + i]) { const a = r[j * 64 + ((i + 1) % 64)], b = r[j * 64 + ((i + 63) % 64)], d = r[Math.min(39, j + 1) * 64 + i], e = r[Math.max(0, j - 1) * 64 + i], n = +!!a + +!!b + +!!d + +!!e; if (n > 1) r[j * 64 + i] = (a + b + d + e) / n; }
    if (ears) for (let j = 0; j < 40; j++) for (let i = 0; i < 64; i++) { const th = (j / 39) * Math.PI, ph = (i / 64) * Math.PI * 2, y = Math.cos(th) * 7.6 + 13, z = Math.sin(th) * Math.cos(ph) * 7.6; r[j * 64 + i] += 1.7 * bell((y - 10) / 4.6) * bell((z + 0.9) / 4.4); }
  }
  private cell(x: number, y: number, z: number, l: number): number { return Math.round((Math.acos(clamp(y / (l || 1), -1, 1)) / Math.PI) * 39) * 64 + (Math.round((Math.atan2(x, z) / (Math.PI * 2)) * 64 + 64) % 64); }
  /** Moves p to at least `min` cm (and at most `max`) from the skin; returns the outward direction. */
  hold(p: V3, min: number, max: number): V3 {
    const { c, r } = this; let x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; const l = Math.hypot(x, y, z) || 1, a = (Math.acos(clamp(y / l, -1, 1)) / Math.PI) * 39, b = ((Math.atan2(x, z) / (Math.PI * 2)) * 64 + 64) % 64, j = Math.min(38, Math.floor(a)), i = Math.floor(b), u = a - j, v = b - i, i1 = (i + 1) % 64; x /= l; y /= l; z /= l;
    if (p[1] < 3 && p[2] < 2.5) { // beside the neck: a cylinder
      const nx = p[0], nz = p[2] + 2.4, w = lerp(5.7, 7.2, smooth(-3, -8, p[1])), d = Math.hypot(nx, nz) || 1, R = w + min * 0.8; if (d < R) { p[0] = (nx / d) * R; p[2] = (nz / d) * R - 2.4; } return norm([nx, 0.12 * d, nz]);
    }
    const R = lerp(lerp(r[j * 64 + (i % 64)], r[j * 64 + i1], v), lerp(r[(j + 1) * 64 + (i % 64)], r[(j + 1) * 64 + i1], v), u), t = clamp(l, R + min, R + max); p[0] = c[0] + x * t; p[1] = c[1] + y * t; p[2] = c[2] + z * t; return [x, y, z];
  }
}

interface Lock { cu: number; rv: number; /** cm */ len: number; width: number; /** height over the skin at root, middle, end */ lift: [number, number, number]; flow: (p: V3, u: number) => V3; /** how fast it turns into the flow */ bend?: number; rise?: number; free?: number; endY?: number; tint?: number; bone?: number; from?: V3; dir?: V3; curl?: number; coils?: number; round?: boolean; pts?: number; solid?: boolean; /** two points wide instead of three */ flat?: boolean }

/** Writes hair. First call (`face` = true) writes beard hair that moves with the face, second call everything else. Returns where a tail is tied, in metres. */
export function buildHair(m: Mesher, h: HeadBuild, look: Look, face: boolean): V3 {
  const s = look.hair, q = m.q, rand = rng(look.seed + (face ? 31 : 13)), base = hex(s.color), tipC = s.tip ? hex(s.tip) : mix(base, [1, 0.9, 0.75], 0.1), grey = s.grey ?? 0, out: number[] = [0, 0, 0, 0, 0, 0], jit = (k: number) => (rand() * 2 - 1) * k;
  let id = Math.floor(rand() * 60);
  if (face) { beard(); return [0, 0, 0]; }
  const { kind } = s, gather: V3 = [0, 0, 0]; const gRow = kind === 'bun' ? (s.len ?? 6) : (s.len ?? 0) > 14 ? 5.6 : 7.4; h.at(9, gRow, 0.6, out); gather[0] = out[0]; gather[1] = out[1]; gather[2] = out[2]; const tail = h.put(gather[0], gather[1], gather[2]);
  if (kind === 'bald') return tail;
  const hang = kind === 'bob' || kind === 'long' || (kind === 'locs' && (s.len ?? 0) < 8), tied = kind === 'pony' || kind === 'bun', sk = new Skull(h, hang), vol = s.vol ?? 1, messy = s.messy ?? 0.3, part = s.part ?? 1.2, rec = s.recede ?? 0, coil = kind === 'coily';
  const line = (c: number): number => { const a = Math.abs(c); let r = curve(LINE, a); r -= rec * (0.5 * bell((a - 3.4) / 1.9) + 0.32 * bell(a / 3)); if (tied) r -= 0.5 * bell((a - 5.5) / 0.7); return r; };
  const shade = (k: number, t: number): RGB => mul(mix(base, tipC, t * t * 0.32), k);
  const greyAt = () => clamp(grey * (0.55 + rand() * 0.9)), silver = (i: number, g: number): void => { m.mat[i * 4 + 3] = g * 255; };

  const X0 = part * 1.45;
  // The skin under the hair: the colour of the hair, and lower than real, so it never shows between two locks or through a coarse cap
  h.under((c, r) => { const e = line(c) - r, ear = 1.6 * bell((Math.abs(c) - 6.5) / 1.5); return [smooth(0.12, 0.7 + ear * 0.5, e + ear) * (e < 0.12 && kind !== 'buzz' ? 0.8 : 1), smooth(0.5, 2, e) * 0.8]; }, shade(kind === 'buzz' ? 0.7 : 0.85, 0));
  scalp(); if (kind === 'buzz') return tail;
  if (kind === 'short' || kind === 'back' || kind === 'crop') shortHair(); else if (hang) hanging(); else if (tied) tiedBack(); else if (kind === 'curls' || kind === 'coily') curly(); else if (kind === 'pigtails') pigtails(); else tiedBack();
  return tail;

  /** The layer on the scalp. Its edge dissolves into single hairs, so there is no hard border on the forehead. */
  function scalp(): void {
    const cols = pickQ(q, 26, 52, 64), rows = pickQ(q, 9, 14, 16), b0 = m.n, thick = kind === 'buzz' ? 0.16 : vol, bumps = Array.from({ length: cols }, () => rand()), gr = Array.from({ length: cols }, greyAt), k0 = ++id;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const c = (i / cols) * 18 - 9, a = Math.abs(c), t = j / (rows - 1), from = 1 - 2 / (rows - 1), s2 = t <= from + 1e-4 ? (t / from) * 0.86 : t < 0.999 ? 0.95 : 1.05, r = line(c) * s2;
      const sides = smooth(4, 6, a) * smooth(1.8, 3.6, r), hgt = kind === 'buzz' ? 1 : lerp(1, kind === 'short' || kind === 'crop' || kind === 'back' ? 0.42 : coil || kind === 'curls' ? 0.86 : tied ? 0.8 : 0.72, sides), edge = 1 - Math.pow(t, coil ? 6 : 3.2);
      let off = 0.1 + thick * (tied ? 0.5 : coil || kind === 'curls' ? 0.86 : 0.55) * hgt * edge; if (coil) off *= 0.9 + 0.2 * rand(); else if (kind !== 'buzz') off *= 0.88 + 0.24 * bumps[i]; off += 0.4 * bell(r / 1.3) * Math.min(1, thick * 2); if (j === 0) off = 0.5 + thick * 0.55;
      if (!tied && !coil && kind !== 'buzz' && kind !== 'curls' && kind !== 'back' && kind !== 'pigtails') off -= 0.35 * thick * bell((h.at(c, r, 0, out)[0] - X0) / 1) * smooth(-2, 2, out[2]);
      h.at(c, r, Math.max(0.07, off), out); const al = t > 0.999 ? 0 : t > from + 1e-4 ? 0.62 : 1, k = 0.74 + 0.2 * bumps[i] * (0.4 + 0.6 * t) + 0;
      m.pen(K.hair, kind === 'buzz' ? mix(shade(k * 0.8, 0), hex(look.head.skin), 0.08) : shade(k * 1.02, 0.18), 0.6, coil || kind === 'curls' || kind === 'buzz' ? 1 : 0); m.ao = al < 1 ? al * 0.5 : 0.96; m.w(B.head, 1);
      // Strand direction: hair runs away from the crown, so u goes around the head
      const [x, y, z] = h.put(out[0], out[1], out[2]); silver(m.v(x, y, z, c * 0.016, k0 + t * 0.9), gr[i]);
    }
    m.faces(b0, rows, cols, true, true);
  }

  function lock(L: Lock): void {
    const N = L.pts ?? pickQ(q, 4, 8, 10), W = L.round ? 4 : L.flat ? 2 : pickQ(q, 2, 3, 3), g = greyAt(), tint = L.tint ?? 0.9 + rand() * 0.14, me = ++id, p: V3 = [0, 0, 0]; let d: V3;
    if (L.from) { p[0] = L.from[0]; p[1] = L.from[1]; p[2] = L.from[2]; d = norm([...L.dir!] as V3); } else { h.at(L.cu, L.rv, L.lift[0], out); p[0] = out[0]; p[1] = out[1]; p[2] = out[2]; const f = L.flow(p, 0), up = L.rise ?? 0.4; d = norm([f[0] + out[3] * up, f[1] + out[4] * up, f[2] + out[5] * up]); }
    const P: V3[] = [[...p]], O: V3[] = [L.from ? norm([p[0], 0.2, p[2] + 2]) : [out[3], out[4], out[5]]], ds = L.len / (N - 1) / 2; let stop = N;
    for (let j = 1; j < N; j++) { let o: V3 = O[j - 1]; for (let e = 0; e < 2; e++) { const u = (j - 0.5 + e * 0.5) / (N - 1), f = L.flow(p, u), b = L.bend ?? 0.45; d = norm([d[0] + (f[0] - d[0]) * b, d[1] + (f[1] - d[1]) * b, d[2] + (f[2] - d[2]) * b]); p[0] += d[0] * ds; p[1] += d[1] * ds; p[2] += d[2] * ds; const lf = u < 0.5 ? lerp(L.lift[0], L.lift[1], u * 2) : lerp(L.lift[1], L.lift[2], u * 2 - 1); o = sk.hold(p, lf, lf + (L.free ?? 0.4)); } P.push([...p]); O.push(o); if (L.endY !== undefined && p[1] < L.endY) { stop = j + 1; break; } }
    const n = P.length, b0 = m.n, tw = jit(0.35), phase = rand() * 6.3; void stop;
    for (let j = 0; j < n; j++) {
      const u = j / (n - 1), a = P[Math.max(0, j - 1)], b = P[Math.min(n - 1, j + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), o = O[j]; let w = norm(cross(t, o)); const nn = norm(cross(w, t)); w = norm([w[0] + nn[0] * tw, w[1] + nn[1] * tw, w[2] + nn[2] * tw]);
      const cx = L.curl ? Math.sin(u * (L.coils ?? 4) * 6.28 + phase) * L.curl * smooth(0, 0.3, u) : 0, cy = L.curl ? Math.cos(u * (L.coils ?? 4) * 6.28 + phase) * L.curl * smooth(0, 0.3, u) : 0, wd = L.width * (L.round ? lerp(1, 0.75, u) : curve([[0, 0.7], [0.3, 1], [0.7, 0.7], [1, 0.1]], u));
      for (let i = 0; i < W; i++) {
        const v = L.round ? 0 : (i / (W - 1)) * 2 - 1, an = L.round ? (i / W) * 6.283 : 0, sx = L.round ? Math.cos(an) * wd * 0.5 : v * wd * 0.5, sy = L.round ? Math.sin(an) * wd * 0.5 : (1 - v * v) * wd * 0.2, X = P[j][0] + w[0] * (sx + cx) + nn[0] * (sy + cy), Y = P[j][1] + w[1] * (sx + cx) + nn[1] * (sy + cy), Z = P[j][2] + w[2] * (sx + cx) + nn[2] * (sy + cy);
        m.pen(K.hair, shade(tint * (0.84 + 0.2 * smooth(0, 0.45, u)) * (L.round ? 0.85 + 0.25 * Math.abs(Math.sin(u * 30)) : 1), u), 0.6, L.curl && L.curl > 0.2 ? 1 : 0); m.ao = L.solid || L.round ? 0.95 : 0.5 * Math.min(0.98, (W === 2 ? 0.86 : 1.06 - 0.5 * v * v) * smooth(1.02, 0.4, u) * smooth(-0.16, 0.12, u));
        if (L.bone !== undefined) m.w(L.bone, 1); else { const nk = smooth(3, -6, Y) * 0.6; m.w(B.head, 1 - nk); m.w(B.neck, nk); }
        const [mx, my, mz] = h.put(X, Y, Z), vi = m.v(mx, my, mz, (v * wd * 0.5 + an * wd * 0.2) * 0.01 + (me % 7) * 0.031, me + u * 0.9); silver(vi, g);
        // Light the lock like a part of the whole head of hair, with a little roundness of its own
        const r = norm([nn[0] * 0.5 + o[0] * 0.75 + w[0] * v * 0.45, nn[1] * 0.5 + o[1] * 0.75 + w[1] * v * 0.45, nn[2] * 0.5 + o[2] * 0.75 + w[2] * v * 0.45]); if (!L.round) m.fixed.push(vi, r[0], r[1], r[2]);
      }
    }
    m.locks.push([b0, m.n]); if (me % 2 || L.bone !== undefined || L.width > 1.6) for (let j = 0, e = 0; j < n - 1; j = e) { e = j ? n - 1 : n >> 1; const a = b0 + j * W, b = a + (L.round ? 2 : W - 1), c = b0 + e * W, d = c + (L.round ? 2 : W - 1); m.lite.push(a, c, b, b, c, d, a, b, c, b, d, c); }
    if (L.round) m.faces(b0, n, W, true, true); else { m.faces(b0, n, W, false, true); m.behind(b0, n, W, true); }
  }

  /** Flow of hair that is parted: away from the parting, then down. */
  function parted(back: number): (p: V3) => V3 { return (p) => { const sd = p[0] < X0 ? -1 : 1, rear = smooth(-1, -5, p[2]), over = Math.max(smooth(5, 7, Math.abs(p[0])), rear), face = smooth(2, 7, p[2]) * smooth(19.5, 17.5, p[1]); return norm([sd * lerp(1, 0.06, over) + (Math.sign(p[0]) || sd) * face * 0.8, lerp(-0.12, -1, Math.max(over, rear * 0.7)) + face * 0.5, -back * lerp(1, 0.25, over) - face * 0.9]); }; }

  function shortHair(): void {
    const len = s.len ?? 5, n = pickQ(q, 30, 90, 190), side: (p: V3) => V3 = (p) => norm([0, -1, p[2] > -4 ? -0.55 : 0.05]);
    const top: (p: V3) => V3 = kind === 'back' ? (p) => norm([p[0] * 0.03, 0.12, -1]) : kind === 'crop' ? (p) => norm([p[0] * 0.05 + 0.18, -0.1, 1]) : (p) => norm([p[0] < X0 ? -1 : 0.9, 0.05, p[2] > 4 ? 0.12 : -0.3]);
    for (let i = 0; i < n; i++) {
      const f = i / n, isTop = f < 0.56; let c: number, r: number;
      if (isTop) { c = jit(1) * 9; const a = Math.abs(c); r = Math.sqrt(rand()) * Math.min(3.3, line(c)) * (kind === 'back' ? 1 : 0.97); if (rand() < 0.4) { c = jit(4.2); r = line(c) * (0.72 + rand() * 0.27); } void a; } else { const sd = i % 2 ? 1 : -1; c = sd * (4.8 + rand() * 4.2); r = lerp(3.2, line(c), 0.05 + rand() * 0.75); }
      const kSide = isTop ? 0 : 1, ms = jit(messy), ms2 = jit(messy), F = isTop ? top : side, l = isTop ? len * (0.75 + rand() * 0.4) : Math.min(len, 1.6 + 1.3 * vol) * (0.8 + rand() * 0.4);
      const hi = vol * (kSide ? 0.42 : 0.86) * (0.8 + rand() * 0.45);
      lock({ cu: c, rv: r, len: l, width: (kSide ? 0.8 : 0.95) * (0.7 + rand() * 0.6) * pickQ(q, 2, 1.35, 1), lift: [0.12 + hi * 0.35, hi + messy * rand() * 0.5, hi * (0.72 + messy * 0.5 * rand())], rise: 0.35 + 0.4 * vol * (1 - kSide), bend: 0.42, free: 0.25 + messy * 0.5, flow: (p) => { const v = F(p); return norm([v[0] + ms, v[1] + ms2 * 0.4, v[2] + ms * 0.4]); }, curl: s.curl ? s.curl * 0.35 : 0, coils: 1.4, pts: pickQ(q, 3, 5, 6), flat: true });
    }
    // The front edge, where the hair starts, is what people look at
    const nf = pickQ(q, 9, 17, 30); for (let i = 0; i < nf; i++) { const c = lerp(-4.1, 4.1, (i + 0.5) / nf) + jit(0.15), ms = jit(messy); lock({ cu: c, rv: line(c) - 0.05 - rand() * 0.2, len: (kind === 'crop' ? 2.6 : len) * (0.8 + rand() * 0.35), width: 0.85 * pickQ(q, 1.8, 1.3, 1), pts: pickQ(q, 4, 5, 6), lift: [0.08, vol * (kind === 'crop' ? 0.45 : 0.95), vol * (kind === 'crop' ? 0.35 : 0.8)], rise: kind === 'crop' ? 0.3 : 1.1 * vol, bend: 0.38, free: 0.4, flow: (p) => { const v = kind === 'crop' ? norm([0.25 + ms, -0.5, 0.9]) : top(p); return norm([v[0] + ms * 0.6, v[1], v[2]]); } }); }
  }

  function hanging(): void {
    const endY = s.len ?? 2, back = 0.35, F = parted(back), wave = s.curl ?? 0, n = pickQ(q, 22, 46, 84), inward = kind === 'bob' ? 0.5 : 0.1, L0 = 23 - endY, rnd = kind === 'locs';
    // An inner curtain, so nobody can look through the hair at the neck
    const cols = pickQ(q, 11, 17, 23), rows = pickQ(q, 4, 6, 8), b0 = m.n, k0 = ++id;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const c = 5.35 + (i / (cols - 1)) * 7.3, u = j / (rows - 1), e = c > 9 ? c - 18 : c; h.at(e, 3.4, 0.25 * vol, out); const p: V3 = [out[0], out[1], out[2]], y = lerp(out[1], endY + 0.7 + (i % 3) * 0.2, u); let o: V3 = [out[3], out[4], out[5]]; if (u > 0) { const w0 = Math.hypot(p[0], p[2] + 1.5) || 1, f = 1 - 0.16 * u; p[0] *= f; p[2] = (p[2] + 1.5) * f - 1.5; p[1] = y; void w0; o = sk.hold(p, 0.45, 9); p[1] = y; } m.pen(K.hair, shade(0.8 + 0.08 * ((i * 7) % 3), u), 0.7); m.ao = i === 0 || i === cols - 1 || u > 0.98 ? 0.1 : u > 0.8 || i === 1 || i === cols - 2 ? 0.46 : 0.8; const nk = smooth(3, -6, y) * 0.6; m.w(B.head, 1 - nk); m.w(B.neck, nk); const [X, Y, Z] = h.put(p[0], p[1], p[2]), v = m.v(X, Y, Z, c * 0.02, k0 + u * 0.9); silver(v, greyAt()); m.fixed.push(v, ...norm([o[0], o[1] * 0.4, o[2]])); }
    m.faces(b0, rows, cols, false, true); m.behind(b0, rows, cols, true);
    for (let i = 0; i < n; i++) {
      const f = (i + rand()) / n, sd = i % 2 ? 1 : -1, row = i % 4; let c: number, r: number;
      if (row < 2) { const z = f; c = 0; r = 0; const cc = X0 > 0 ? part : part; /* along the parting, front to crown */ const t = z * z; r = lerp(line(cc), 0.35, t); c = cc * (1 - t * 0.6) + sd * (0.12 + 0.5 * t); } else { c = sd * (4.4 + 4.6 * f); r = lerp(0.9, 4.4, rand()); }
      const ms = jit(messy * 0.4), hi = vol * (0.62 + 0.35 * rand()), front = row < 2 ? 1 - f : 0;
      lock({ cu: c, rv: r, len: L0 * 1.25 * (row < 2 ? 1 : 0.92), endY: endY + jit(0.5) + front * 0.4, width: (rnd ? 0.95 : 2.1 * (0.7 + rand() * 0.6)) * pickQ(q, 1.5, 1.15, 1), round: rnd, lift: [0.1, hi, row < 2 ? hi * 0.7 : hi * 0.6], rise: 0.5 * vol, bend: 0.3, free: 0.2 + 0.3 * vol, curl: wave * 0.55 * (0.6 + rand() * 0.6), coils: 1.6 + rand(), pts: pickQ(q, 6, 8, 11),
        flow: (p) => { const v = F(p); const low = smooth(endY + 5, endY, p[1]); const h2 = Math.hypot(p[0], p[2] + 1) || 1; return norm([v[0] + ms - (p[0] / h2) * low * inward, v[1], v[2] - ((p[2] + 1) / h2) * low * inward * 0.8]); } });
    }
    if (s.fringe) fringe(s.fringe);
  }

  function fringe(k: number): void { const n = pickQ(q, 7, 13, 20); for (let i = 0; i < n; i++) { const c = lerp(-3.9, 3.9, (i + 0.5) / n) + jit(0.1), sw = jit(0.12) + 0.12; lock({ cu: c, rv: 1.9 + rand() * 0.5, len: 6.2 + 2.6 * k, endY: 16.6 - 2.5 * k + jit(0.25), width: 1.25 * pickQ(q, 1.5, 1.15, 1), lift: [0.3 * vol, 0.75 * vol, 0.35], rise: 0.3, bend: 0.4, free: 0.5, flow: (p) => norm([sw + p[0] * 0.02, p[1] > 18 ? -0.5 : -1, p[1] > 18 ? 1 : 0.1]) }); } }

  function tiedBack(): void {
    const n = pickQ(q, 24, 48, 84), G = gather, F = (p: V3): V3 => norm([G[0] - p[0], (G[1] - p[1]) * 0.9 + 0.6, G[2] - p[2] + (p[2] > 0 ? -5 : 0)]);
    const from = s.fringe || part ? 1 : 0;
    for (let i = 0; i < n; i++) { const c = lerp(-9, 9, (i + rand()) / n), rim = i % 3 !== 0, r = line(c) * (rim ? 0.93 + rand() * 0.05 : 0.25 + rand() * 0.6); h.at(c, r, 0, out); const dist = Math.hypot(out[0] - G[0], out[1] - G[1], out[2] - G[2]) * 1.22, hi = vol * (0.42 + rand() * 0.25), ms = jit(messy * 0.12); lock({ cu: c, rv: r, len: Math.max(2.5, dist), width: 1.7 * (0.7 + rand() * 0.6) * pickQ(q, 1.6, 1.2, 1), lift: [0.09, hi, hi * 0.7], rise: 0.28 * vol, bend: 0.5, free: 0.12 + messy * 0.2, flow: (p) => { const v = F(p); const side = from * smooth(4, 9, p[2]) * smooth(15, 18, p[1]); return norm([v[0] + (p[0] < X0 ? -1 : 1) * side * 0.9 + ms, v[1] + ms, v[2]]); } }); }
    // Hairs that escaped: at the temples and the neck
    const loose = Math.round(pickQ(q, 2, 5, 9) * messy * 2); for (let i = 0; i < loose; i++) { const sd = i % 2 ? 1 : -1, a = i % 4 === 3 ? 8.2 : 4.3 + rand() * 1.1, c = sd * a; lock({ cu: c, rv: line(c) - 0.12, len: a > 8 ? 4 : 6 + rand() * 4, width: 0.4 + rand() * 0.35, lift: [0.1, 0.45, 0.5], rise: 0.6, bend: 0.28, free: 0.9, flow: (p) => norm([sd * 0.18, -1, p[1] > 13 ? 0.15 : -0.15]), curl: 0.18, coils: 1.2 }); }
    if (s.fringe) fringe(s.fringe);
    if (kind === 'bun') {
      const cols = pickQ(q, 10, 16, 24), rows = pickQ(q, 5, 7, 10), b0 = m.n, k0 = ++id, R = 2.6 + vol * 0.9, C: V3 = [G[0], G[1] + 0.3, G[2] - R * 0.55], turn = 0.9;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const th = 0.05 + (j / (rows - 1)) * 2.3, ph = (i / cols) * 6.283 + th * turn, rr = R * (1 + 0.075 * Math.sin(i * 1.571 + j * 0.5) + 0.03 * jit(1)), x = Math.sin(th) * Math.cos(ph) * rr, y = Math.sin(th) * Math.sin(ph) * rr * 0.96, z = -Math.cos(th) * rr * 0.74; m.pen(K.hair, shade(0.78 + 0.25 * rand(), 0.3), 0.6); m.ao = 0.92 - 0.3 * smooth(1.5, 2.3, th); m.w(B.head, 1); const [X, Y, Z] = h.put(C[0] + x, C[1] + y, C[2] + z); silver(m.v(X, Y, Z, th * 0.026, k0 + (i / cols) * 0.9), greyAt()); }
      m.faces(b0, rows, cols, true, true); const k = pickQ(q, 5, 9, 15); for (let i = 0; i < k; i++) { const a = rand() * 6.28; lock({ cu: 0, rv: 0, from: [C[0] + Math.cos(a) * R * 0.7, C[1] + Math.sin(a) * R * 0.7, C[2] - R * 0.5], dir: [-Math.sin(a), Math.cos(a), -0.1], len: 4 + rand() * 2, width: 1.1, lift: [0, 0, 0], free: 99, bend: 0.5, flow: (p) => { const dx = p[0] - C[0], dy = p[1] - C[1]; return norm([-dy - dx * 0.35, dx - dy * 0.35, 0.15]); } }); }
    } else if (kind === 'pony' || kind === 'locs') tailLocks(G, (s.len ?? 12) + 4, B.tail, 0);
  }
  function tailLocks(G: V3, len: number, bone: number, sd: number): void { const n = sd ? pickQ(q, 5, 8, 12) : pickQ(q, 8, 15, 26), wide = sd ? 0.7 : 1; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, r = 0.35 + rand() * 0.55, dx = Math.cos(a) * r * wide, dy = Math.sin(a) * r * wide; lock({ cu: 0, rv: 0, from: [G[0] + dx, G[1] + dy, G[2] + (sd ? 0 : 0.2)], dir: sd ? [sd * 1, 0.15, -0.3] : [dx * 0.5, 0.35 + dy * 0.4, -1], len: len * (0.8 + rand() * 0.25), width: 1.5 * wide * pickQ(q, 1.5, 1.2, 1), bone, lift: [0, 0.2, 0.2], free: 99, bend: 0.3, pts: pickQ(q, 5, 7, 9), curl: 0.15 + (s.curl ?? 0) * 0.5, coils: 1.2 + (s.curl ?? 0) * 2, flow: (p, u) => norm([dx * (0.5 - u) * 0.9 + sd * 0.12, -1, dy * 0.2 * (0.5 - u) - (sd ? 0.05 : 0.12)]) }); } ring(G, sd); }
  /** The band that holds a tail. */
  function ring(G: V3, sd: number): void { const b0 = m.n, n = 8; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, r = sd ? 0.95 : 1.25, e = j * 0.55 - 0.1; m.pen(K.cloth, hex(look.band ?? '#26262b'), 0.8); m.w(B.head, 1); const [X, Y, Z] = sd ? h.put(G[0] + sd * (e + 0.35), G[1] + Math.sin(a) * r, G[2] + Math.cos(a) * r) : h.put(G[0] + Math.cos(a) * r, G[1] + Math.sin(a) * r + e * 0.3, G[2] - e - 0.25); m.v(X, Y, Z, a * 0.01, e * 0.01); } m.faces(b0, 2, n, true, sd ? sd < 0 : true); m.behind(b0, 2, n, sd ? sd < 0 : true); }

  function pigtails(): void {
    const n = pickQ(q, 22, 40, 64); for (const sd of [1, -1]) { h.at(7.3 * sd, 5.4, 0.7, out); const G: V3 = [out[0], out[1], out[2]]; for (let i = 0; i < n / 2; i++) { const a = lerp(0.15, 8.8, (i + rand()) / (n / 2)), c = a * sd, r = line(c) * (i % 2 ? 0.95 : 0.3 + rand() * 0.6), hi = vol * (0.45 + rand() * 0.2); h.at(c, r, 0, out); const dist = Math.hypot(out[0] - G[0], out[1] - G[1], out[2] - G[2]) * 1.2; lock({ cu: c, rv: r, len: Math.max(2, dist), width: 1.7 * pickQ(q, 1.5, 1.2, 1), lift: [0.09, hi, hi * 0.6], rise: 0.25, bend: 0.5, free: 0.15, flow: (p) => norm([G[0] - p[0], G[1] - p[1] + 0.5, G[2] - p[2]]) }); } tailLocks(G, s.len ?? 9, B.head, sd); } if (s.fringe) fringe(s.fringe);
  }

  function curly(): void {
    const n = coil ? pickQ(q, 50, 120, 210) : pickQ(q, 34, 70, 112), len = s.len ?? 7;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n, c = ((i * 0.618034) % 1) * 18 - 9, a = Math.abs(c), r = line(c) * Math.pow(f, 0.62) * 0.98, hi = vol * lerp(1, 0.86, smooth(4, 6, a) * smooth(2, 4, r)) * (0.85 + rand() * 0.3) * smooth(1.02, 0.8, f - 0.06) + 0.12, j1 = jit(0.8), j2 = jit(0.8), j3 = jit(0.8);
      if (coil) lock({ cu: c, rv: r, len: 1.6 + rand() * 1.4, width: 0.95 * pickQ(q, 2, 1.25, 1), lift: [hi * 0.72, hi, hi * 1.05], rise: 0.7, bend: 0.3, free: 0.5, pts: pickQ(q, 3, 4, 4), curl: 0.22, coils: 1.5, flow: (p) => norm([j1 + p[0] * 0.03, j2, j3]) });
      else lock({ cu: c, rv: r, len: len * (0.7 + rand() * 0.5), width: 1.15 * pickQ(q, 1.6, 1.2, 1), lift: [hi * 0.4, hi, hi * 0.95], rise: 0.8, bend: 0.32, free: 1.2, pts: pickQ(q, 5, 8, 12), curl: 0.32 + 0.4 * (s.curl ?? 0.6), coils: Math.min(pickQ(q, 0.8, 1.4, 2.2), len / 3.4), endY: a > 4.8 && a < 7.9 ? 11.5 : s.fringe === undefined && a < 4 ? 15.6 : undefined, flow: (p) => { const v = parted(0.3)(p), fr = smooth(5, 9, p[2]) * smooth(19, 16, p[1]) * (s.fringe ? 0 : 1); return norm([v[0] * 0.9 + j1 * 0.6 + Math.sign(p[0]) * fr * 0.8, v[1] * 0.8 + j2 * 0.5, v[2] + j3 * 0.6 - fr * 0.4]); } });
    }
  }

  /** Beard and moustache: short hair on the skin that moves with jaw and lips. */
  function beard(): void {
    const full = s.beard ?? 0, goat = s.goatee ?? 0, st = s.stache ?? 0; if (!full && !goat && !st) return; const col = mix(s.beardC ? hex(s.beardC) : base, hex(look.head.skin), 0.1), gb = Math.min(1, grey * 1.25), mw = h.L.mw;
    const put = (c: number, r: number, off: number, al: number, u: number, v: number, k: number): void => { h.at(c, r, off, out); m.pen(K.hair, mul(col, k), 0.75, 0.6); m.ao = al >= 1 ? 0.96 : 0.5 * Math.min(0.98, al); h.weigh(m, out[0], out[1], out[2]); const [X, Y, Z] = h.put(out[0], out[1], out[2]), i = m.v(X, Y, Z, u, v), a = Math.abs(c); m.mat[i * 4 + 3] = clamp(gb * (0.6 + rand() * 0.8)) * 255; h.follow(i, out[0], out[1], out[2], r > 11 && r < 17 && a < 3.6 ? { lip: r < 14 ? 1 : -1 } : {}); };
    if (full || goat) {
      const L = full || goat, w = full ? 5.75 : 2.5, cols = pickQ(q, 15, 23, 35), rows = pickQ(q, 5, 7, 9), b0 = m.n, k0 = ++id, top = (a: number) => (full ? curve([[0, 15.35], [1.6, 15.3], [2.5, 14.9], [2.95, 13.6], [3.3, 12.2], [3.9, 11], [4.7, 9.6], [5.3, 7.6], [5.75, 6.4]], a) : curve([[0, 15.4], [1.6, 15.5], [2.5, 16.2]], a)), bot = (a: number) => (full ? curve([[0, 19.9], [3, 19.8], [4.8, 19.3], [5.75, 15.5]], a) : curve([[0, 19.3], [1.7, 18.9], [2.5, 17.2]], a));
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const c = lerp(-w, w, i / (cols - 1)), a = Math.abs(c), t = j / (rows - 1), r = lerp(top(a), bot(a), t), e = Math.min(1, t * 4.2, (1 - t) * 5) * smooth(w + 0.02, w - (full ? 0.55 : 0.5), a), body = Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.92)); put(c, r, 0.12 + L * 0.42 * Math.max(0, body) * smooth(0, 0.6, e) * (0.75 + rand() * 0.4) * lerp(1, 0.5, smooth(3, 5.5, a)), 0.04 + e * 1.1, c * 0.011, k0 + t * 0.9, 0.8 + rand() * 0.3); }
      m.faces(b0, rows, cols, false, true);
      const n = Math.round(pickQ(q, 10, 26, 48) * (full ? 1 : 0.5)); for (let i = 0; i < n; i++) { const c = lerp(-w * 0.9, w * 0.9, (i + rand()) / n), a = Math.abs(c), r0 = lerp(top(a), bot(a), 0.5 + rand() * 0.35), k = ++id, b1 = m.n, dr = (1.1 + rand()) * Math.min(1.6, 0.6 + L * 0.5), wd = 0.13 + rand() * 0.12, tn = 0.85 + rand() * 0.3; for (let j = 0; j < 3; j++) for (const sd of [-1, 1]) put(c + sd * wd * (1 - j * 0.35), Math.min(20.4, r0 + dr * j * 0.5), 0.05 + L * (0.32 + 0.16 * j) * lerp(1, 0.55, smooth(3, 5.5, a)), j === 2 ? 0.25 : 0.85, c * 0.011 + sd * 0.002, k + j * 0.4, tn); m.faces(b1, 3, 2, false, true); }
    }
    if (full || st) { const cols = pickQ(q, 9, 13, 21), rows = 7, b0 = m.n, k0 = ++id, th = Math.max(st, full * 0.7), W = Math.min(3.1, mw * 1.12); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const c = lerp(-W, W, i / (cols - 1)), a = Math.abs(c), t = j / (rows - 1), r = lerp(lerp(11.25, 12.0, smooth(0.4, 3, a)), lerp(12.92, 14.1, smooth(1.9, 3.1, a)), t), e = Math.min(1, 0.3 + t * 2.4, (1 - t) * 3 + 0.25) * smooth(W + 0.02, W - 0.6, a) * (0.62 + 0.38 * smooth(0, 0.35, a)); put(c, r, 0.1 + th * 0.3 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.85)) * e, e * 1.05, c * 0.011, k0 + t * 0.9, 0.82 + rand() * 0.25); } m.faces(b0, rows, cols, false, true); }
  }
}

/** Thin frames in front of the eyes, with arms that end behind the ears. */
export function buildGlasses(m: Mesher, h: HeadBuild, look: Look): void {
  const g = look.glasses!, { L } = h, c = hex(g.color), q = m.q, n = pickQ(q, 12, 18, 26), Z = L.ez + L.er + 0.95, rx = 2.45 * (g.wide ?? 1), ry = (g.round ? 2.1 : 1.65) * (g.tall ?? 1), cy = L.ey - 0.25, cx = Math.max(L.ex * 1.02, rx + 0.75), t = g.thick ?? 0.16;
  const kind = g.metal ? K.metal : K.plain, put = (x: number, y: number, z: number): void => { m.w(B.head, 1); const [X, Y, ZZ] = h.put(x, y, z); m.v(X, Y, ZZ); };
  const bar = (pts: V3[], w: number): void => { const b = m.n; for (const [i, p] of pts.entries()) { const a = pts[Math.max(0, i - 1)], e = pts[Math.min(pts.length - 1, i + 1)], d = norm([e[0] - a[0], e[1] - a[1], e[2] - a[2]]), s1 = norm(cross(d, [0, 1, 0.001])), u = norm(cross(s1, d)); for (let k = 0; k < 4; k++) { const an = k * 1.571 + 0.785, ca = Math.cos(an) * w * 0.7, sa = Math.sin(an) * w; m.pen(kind, c, 0.35); put(p[0] + s1[0] * ca + u[0] * sa, p[1] + s1[1] * ca + u[1] * sa, p[2] + s1[2] * ca + u[2] * sa); } } m.faces(b, pts.length, 4, true, true); };
  for (const sd of [1, -1]) {
    const rim: V3[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832, ca = Math.cos(a), sa = Math.sin(a), p = g.round ? 1 : 0.62, x = Math.sign(ca) * Math.pow(Math.abs(ca), p) * rx, y = Math.sign(sa) * Math.pow(Math.abs(sa), p) * ry; rim.push([sd * (cx + x), cy + y, Z - 0.022 * (cx + x) ** 2 + 0.1]); } bar(rim, t);
    const ox = cx + rx, oz = Z - 0.022 * ox * ox + 0.1, e = h.L.ear[0] + 0.35; bar([[sd * ox, cy + 0.55, oz], [sd * (ox + 0.35), cy + 0.62, oz - 0.6], [sd * Math.max(e, ox + 0.4), cy + 0.75, 2], [sd * e, cy + 0.6, -1.8], [sd * (e - 0.1), cy - 1.2, -3]], t * 0.85);
  }
  const ix = cx - rx; bar([[-ix, cy + 0.35, Z], [0, cy + 0.62, Z + 0.16], [ix, cy + 0.35, Z]], t * 0.85);
}
