// The tailor: cuts and sews garments from sheets that lie on the body, so cloth moves with the person and never slides.
import { B } from './bones';
import { armPut, armW, buildHand, buildShoe, DX, DY, handPoint, legPut, legW, PROP, SEAM, torso, torsoW, type Cut, type Ease, type Frame, type PropName, type Put, type Shoe, type V3 } from './body';
import { bell, clamp, hex, K, lerp, type Mesher, mix, mul, pickQ, smooth, type Kind, type RGB } from './mesh';

const PI = Math.PI, TAU = PI * 2;
// ------------------------------------------------------------------ folds: smooth noise with sharp crests
const h3 = (x: number, y: number, z: number): number => { let n = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function noise(x: number, y: number, z: number): number { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z); let u = x - a, v = y - b, w = z - c; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const l = lerp; return l(l(l(h3(a, b, c), h3(a + 1, b, c), u), l(h3(a, b + 1, c), h3(a + 1, b + 1, c), u), v), l(l(h3(a, b, c + 1), h3(a + 1, b, c + 1), u), l(h3(a, b + 1, c + 1), h3(a + 1, b + 1, c + 1), u), v), w); }
const crest = (n: number): number => { const r = 1 - Math.abs(n * 2 - 1); return r * r * r; };

export interface Cloth { c: string; kind?: Kind; rough?: number; /** 0..1 how creased */ fold?: number }
type Weigh = (a: number, t: number, x: number) => void;
interface SleeveO { ease: number; to?: number; /** wider or tighter towards the hand */ hem?: number; band?: string; bandKind?: Kind; turn?: string; stripes?: { c: string; n: number }; under?: string }
export interface Garment extends Cloth { ease: Ease; hem: number; top?: number; /** half the opening at the front, radians, at height t */ edge?: (t: number) => number; sleeve?: SleeveO; band?: string; bandKind?: Kind; bandH?: number; lining?: string; paint?: (a: number, t: number, c: RGB) => RGB; long?: boolean; flutes?: number }

export class Tailor {
  readonly b: number; stoop = 0; private tmp = new Float32Array(6); private seed: number; /** outermost cloth: half width, front, back at 60 heights */ readonly env = new Float32Array(180); readonly wristR = [0.03, 0.03]; /** opening of the last garment */ edge: ((t: number) => number) | null = null;
  constructor(readonly m: Mesher, readonly f: Frame, readonly skin: RGB, seed: number) { this.b = f.b; this.seed = (seed % 97) * 3.7; }

  // ---------------------------------------------------------------- sheets
  private pen(o: Cloth, c = hex(o.c), ao = 1): void { this.m.pen(o.kind ?? K.cloth, c, o.rough ?? 0.85, o.fold ?? 0.5); this.m.ao = ao; }
  private note(x: number, y: number, z: number): void { const i = clamp(Math.floor((y / this.b) * 36), 0, 59) * 3, e = this.env; e[i] = Math.max(e[i], Math.abs(x)); e[i + 1] = Math.max(e[i + 1], z); e[i + 2] = Math.max(e[i + 2], -z); }
  /** Half width (0), front (1) or back (2) of the dressed body at height t. */
  size(k: 0 | 1 | 2, t: number): number { let v = 0; const i = Math.round(t * 36); for (let j = i - 1; j <= i + 1; j++) v = Math.max(v, this.env[clamp(j, 0, 59) * 3 + k]); return v; }
  private drape(a: number, t: number, k: number): number { if (!k) return 0; const s = Math.sin(a), c = Math.cos(a), z = this.seed; return k * (0.0115 * bell((t - 1.07) / 0.2) * crest(noise(s * 1.7 + 5, t * 17 + z + s * 1.4, c * 1.5)) + 0.0085 * crest(noise(s * 2.6 + t * 4 * Math.sign(s) + z, t * 6, c * 2.6 + 9)) * smooth(1.52, 1.4, t) - 0.003); }

  /** Body and sleeve share one round shading over the shoulder, so the arm grows out of the body instead of looking plugged in. */
  private round(vi: number, reach = 0.15): void {
    const { m, b, tmp: T } = this, J = this.f.J, sd = T[0] < 0 ? -1 : 1, S = B[sd > 0 ? 'armL' : 'armR'] * 3, x = T[0] - J[S] + sd * 0.045 * b, y = T[1] - J[S + 1] + 0.05 * b, z = T[2] - J[S + 2], l = Math.hypot(x, y, z) || 1, w = smooth(reach * b, 0.09 * b, l) * smooth(-0.02 * b, 0.03 * b, y); if (w <= 0) return;
    const nx = lerp(T[3], x / l, w), ny = lerp(T[4], y / l, w), nz = lerp(T[5], z / l, w), n = Math.hypot(nx, ny, nz) || 1; m.fixed.push(vi, nx / n, ny / n, nz / n);
  }
  /** A garment around the torso, closed or open at the front, with sleeves. */
  garment(o: Garment): Put {
    this.edge = o.edge ?? null; const { m, b } = this, p = torso(this.f, o.ease), q = m.q, open = !!o.edge, top = o.top ?? 1.53, long = o.hem < 0.78, cols = pickQ(q, 18, 30, 46) + (open ? 2 : 0), rowsUp = pickQ(q, 7, 12, 18), rowsLo = Math.max(3, Math.round((1.3 - o.hem) * pickQ(q, 8, 17, 28))), rows = rowsUp + rowsLo + 2, c = hex(o.c), wr = q === 'low' ? 0.5 : (o.fold ?? 0.5) * 1.6;
    const bh = o.bandH ?? 0.05, tOf = (j: number): number => (j < 2 ? o.hem + (j === 0 ? 0.018 : 0) : j - 2 < rowsLo ? lerp(o.hem, 1.3, (j - 1) / rowsLo) : lerp(1.3, top, (j - 1 - rowsLo) / rowsUp));
    m.grid(cols, rows, !open, (i, j) => {
      const t = tOf(j), e = open ? o.edge!(t) : 0; let a: number, under = j === 0 ? -0.012 : j === 1 ? -0.003 : 0, border = 1;
      if (open) { const k = i === 0 || i === cols - 1 ? 0 : (i - 1) / (cols - 3), u = i === 0 ? 0 : i === cols - 1 ? 1 : k; a = lerp(e, TAU - e, u); if (i === 0 || i === cols - 1) under -= 0.008; const d = Math.min(u, 1 - u) * (cols - 3); border = d < 0.5 && i > 0 && i < cols - 1 ? 0.92 : 1; } else a = (i / cols) * TAU;
      let off = under + this.drape(a, t, wr) + (o.flutes ? o.flutes * smooth(1.0, 0.6, t) * (Math.sin(a * 7 + noise(a * 2, t * 3, 4) * 5) * 0.6 + Math.sin(a * 12 + 2) * 0.25) : 0); let col = o.paint ? o.paint(a > PI ? a - TAU : a, t, c) : c, kind = o.kind ?? K.cloth;
      if (o.band && t < o.hem + bh) { col = hex(o.band); kind = o.bandKind ?? K.knit; off += 0.004 * bell((t - o.hem - bh * 0.5) / (bh * 0.7)) - 0.004; } else if (o.band && t < o.hem + bh * 2.4) off += 0.008 * bell((t - o.hem - bh * 1.5) / bh);
      p(a, t, off, this.tmp); const [x, y, z] = this.tmp; this.note(x, y, z); torsoW(m, a, t, x, b, 1);
      m.pen(kind, col, o.rough ?? 0.85, o.fold ?? 0.5); m.ao = border * (1 - 0.35 * bell((t - 1.31) / 0.1) * bell((Math.abs(Math.sin(a)) - 1) / 0.35)) * (j < 2 ? 0.45 : 1) * (1 - 0.25 * smooth(1.49, 1.54, t)); const vi = m.v(x, y, z, a * 0.15 * b, y); if (t > 1.3 && border === 1) this.round(vi);
    });
    if (o.lining && long && open) { const lc = hex(o.lining), lr = 5, ln = Math.round(cols * 0.6); m.grid(ln, lr, false, (i, j) => { const t = lerp(o.hem + 0.004, 1.02, j / (lr - 1)), e = o.edge!(t), a = lerp(e, TAU - e, i / (ln - 1)); p(a, t, -0.012 + this.drape(a, t, wr) * 0.5, this.tmp); torsoW(m, a, t, this.tmp[0], b, 1); m.pen(K.cloth, lc, 0.6, 0.2); m.ao = 0.55; m.v(this.tmp[0], this.tmp[1], this.tmp[2], a * 0.15 * b, this.tmp[1]); }, true); }
    if (o.sleeve) for (const sd of [1, -1]) this.sleeve(sd, o, o.sleeve);
    return p;
  }
  private sleeve(sd: number, o: Cloth & { paint?: Garment['paint'] }, s: SleeveO): void {
    const { m, f } = this, q = m.q, to = s.to ?? 1.97, cols = pickQ(q, 8, 13, 19), full = to > 1.5, rows = Math.max(5, Math.round((to + 0.32) * pickQ(q, 5, 8.5, 14))) + 2, hem = s.hem ?? 0, c = hex(o.c), wr = q === 'low' ? 0.5 : (o.fold ?? 0.5) * 1.6;
    const ease = (u: number): number => s.ease * 0.52 * lerp(0.3, 1, smooth(-0.2, 0.7, u)) + hem * smooth(1.1, to, u), p = armPut(f, sd, ease), z = this.seed + sd * 7;
    m.grid(cols, rows, true, (i, j) => {
      const u = j >= rows - 2 ? (j === rows - 2 ? to : to - 0.05) : lerp(-0.32, to, Math.pow(j / (rows - 2), 0.94)), a = (i / cols) * TAU, sa = Math.sin(a), ca = Math.cos(a), elbow = bell((u - 1.02) / 0.34);
      let d = wr * (0.0125 * elbow * crest(noise(sa * 1.1 + 3, u * 9.5 + ca * 0.9 + z, ca * 1.1)) * (0.65 + 0.35 * ca) + 0.0075 * crest(noise(sa * 1.8 + u * 2.2, u * 4.6 + z, ca * 1.8)) * smooth(-0.1, 0.25, u) + (full ? 0.008 * smooth(1.55, 1.85, u) * crest(noise(sa * 1.2, u * 13 + z, ca * 1.2)) : 0) - 0.0022), col = o.paint ? o.paint(9, u, c) : c, kind = o.kind ?? K.cloth;
      if (j === rows - 1) d -= 0.009; if (s.band && u > to - 0.13) { col = hex(s.band); kind = s.bandKind ?? K.knit; d = j === rows - 1 ? -0.008 : -0.005; } else if (s.band && u > to - 0.38) d += 0.006 * bell((u - to + 0.24) / 0.14); if (s.turn && u > to - 0.17) { col = hex(s.turn); d = j === rows - 1 ? -0.008 : 0.005; }
      p(a, u, d, this.tmp); armW(m, sd, u); m.pen(kind, col, o.rough ?? 0.85, o.fold ?? 0.5); m.ao = (1 - 0.4 * bell((u + 0.2) / 0.26) * smooth(0.2, -0.9, sa)) * (j === rows - 1 ? 0.4 : 1); const vi = m.v(this.tmp[0], this.tmp[1], this.tmp[2], a * 0.05 * this.b, u * 0.28 * this.b); if (u < 0.35) this.round(vi);
    }, sd > 0);
    this.wristR[sd > 0 ? 0 : 1] = 0.022 + ease(to); if (s.stripes) for (let n = 0; n < s.stripes.n; n++) this.ring(sd, to - 0.12 - n * 0.055, 0.03, s.ease + hem + 0.0025, s.stripes.c, K.metal);
    if (s.under) this.cuff(sd, s.under, to + 0.035);
  }
  /** A shirt cuff or ribbed cuff that looks out of a sleeve. */
  cuff(sd: number, c: string, to: number, kind: Kind = K.cloth): void { const { m, f } = this, p = armPut(f, sd, () => 0.004), n = pickQ(m.q, 8, 12, 18); m.grid(n, 3, true, (i, j) => { const u = [to - 0.14, to, to - 0.02][j]; p((i / n) * TAU, u, j === 2 ? -0.004 : 0, this.tmp); armW(m, sd, u); m.pen(kind, hex(c), 0.8, 0.1); m.ao = j === 2 ? 0.5 : 0.95; m.v(this.tmp[0], this.tmp[1], this.tmp[2], i * 0.01, u * 0.25); }, sd > 0); }
  /** Ring around an arm: stripes, straps, watches, bands. */
  ring(sd: number, u: number, w: number, off: number, c: string, kind: Kind = K.cloth, rough = 0.6): void { const { m, f } = this, p = armPut(f, sd, () => off), n = pickQ(m.q, 8, 13, 19); m.grid(n, 4, true, (i, j) => { const v = u + w * [0, 0.06, 0.94, 1][j]; p((i / n) * TAU, v, j % 3 ? 0.0015 : -0.004, this.tmp); armW(m, sd, v); m.pen(kind, hex(c), rough, 0); m.v(this.tmp[0], this.tmp[1], this.tmp[2], i * 0.01, v * 0.25); }, sd > 0); }
  /** Bare arm between a short sleeve and the hand. */
  bareArms(from = 0.5): void { const { m, f } = this, n = pickQ(m.q, 8, 12, 17), r = pickQ(m.q, 6, 10, 16); for (const sd of [1, -1]) { const p = armPut(f, sd, () => 0); m.grid(n, r, true, (i, j) => { const u = lerp(from, 2.02, j / (r - 1)); p((i / n) * TAU, u, 0, this.tmp); armW(m, sd, u); m.pen(K.skin, this.skin, 0.65, 0.6); m.v(this.tmp[0], this.tmp[1], this.tmp[2], i * 0.012, u * 0.25); }, sd > 0); } }

  // ---------------------------------------------------------------- lying on the torso
  /** Part of the front (or back): shirts under jackets, bare skin, panels. `half` = half its width in radians. */
  front(p: Put, o: Cloth & { t0: number; t1: number; half: number | ((t: number) => number); off: number; mid?: number; paint?: Garment['paint'] }): void {
    const { m, b } = this, nc = pickQ(m.q, 7, 13, 19), nr = pickQ(m.q, 6, 13, 26), wr = (o.fold ?? 0.3) * 1.1; m.grid(nc, nr, false, (i, j) => { const t = lerp(o.t0, o.t1, j / (nr - 1)), w = typeof o.half === 'number' ? o.half : o.half(t), a = (o.mid ?? 0) + lerp(-w, w, i / (nc - 1)); p(a, t, o.off + (o.kind === K.skin ? 0 : this.drape(a, t, wr)), this.tmp); const [x, y, z] = this.tmp; torsoW(m, a, t, x, b, 0.8); this.pen(o, o.paint ? o.paint(a, t, hex(o.c)) : hex(o.c)); m.v(x, y, z, a * 0.15 * b, y); });
  }
  /** A flat piece sewn onto a surface: pockets, flaps, badges, epaulettes. w and h in metres; `turn` in radians. */
  plate(p: Put, o: { a: number; t: number; w: number; h: number; lift: number; c: string; kind?: Kind; rough?: number; turn?: number; round?: number; n?: number; base?: number }, weigh?: Weigh): void {
    const { m, b } = this, n = o.n ?? pickQ(m.q, 2, 3, 4), N = n + 2, cs = Math.cos(o.turn ?? 0), sn = Math.sin(o.turn ?? 0), r = 0.13, c = hex(o.c); p(o.a, o.t, 0, this.tmp); const rad = Math.max(0.05 * b, Math.hypot(this.tmp[0], this.tmp[2])) || r;
    m.grid(N, N, false, (i, j) => { const e = i === 0 || j === 0 || i === N - 1 || j === N - 1, u = clamp((i - 1) / (n - 1)) * 2 - 1, v = clamp((j - 1) / (n - 1)) * 2 - 1, k = o.round ? 1 - o.round * 0.3 * u * u * v * v : 1, x = u * o.w * 0.5 * k, y = v * o.h * 0.5 * k, a = o.a + ((x * cs - y * sn) * b) / rad, t = o.t + x * sn + y * cs; p(a, t, (o.base ?? 0) + (e ? -0.003 : o.lift), this.tmp); if (weigh) weigh(a, t, this.tmp[0]); else torsoW(m, a, t, this.tmp[0], b, 0.8); m.pen(o.kind ?? K.cloth, c, o.rough ?? 0.8, 0.1); m.ao = e ? 0.55 : i === 1 || j === 1 || i === n || j === n ? 0.86 : 1; m.v(this.tmp[0], this.tmp[1], this.tmp[2], x + 0.3, y); });
  }
  /** Round button. */
  stud(p: Put, a: number, t: number, r: number, c: string, kind: Kind = K.plain, base = 0): void { if (this.m.q === 'low') return; const { m, b } = this, n = m.q === 'high' ? 8 : 6; p(a, t, base, this.tmp); const [x, y, z, nx, ny, nz] = this.tmp, s = m.n, rr = r * b, px = nz, pz = -nx, w = () => torsoW(m, a, t, x, b, 0.8); w(); m.pen(kind, hex(c), 0.35, 0); m.v(x + nx * 0.003, y + ny * 0.003, z + nz * 0.003); for (let i = 0; i < n; i++) { const g = (i / n) * TAU, u = Math.cos(g) * rr, v = Math.sin(g) * rr; w(); m.ao = 0.7; m.v(x + px * u - nx * ny * v + nx * 0.001, y + v, z + pz * u - nz * ny * v + nz * 0.001); } for (let i = 0; i < n; i++) m.tri(s, s + 1 + i, s + 1 + ((i + 1) % n)); }
  /** A ribbon along points [a, t] on the torso: straps, belts, zips, reflective stripes, seams. */
  band(p: Put, path: [number, number][], w: number, lift: number, o: Cloth, base = 0, steps = pickQ(this.m.q, 3, 5, 7)): void {
    const { m, b } = this, pts: [number, number][] = []; for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < steps; j++) { const k = j / steps; pts.push([lerp(path[i][0], path[i + 1][0], k), lerp(path[i][1], path[i + 1][1], k)]); } pts.push(path[path.length - 1]); const P0: number[][] = pts.map(([a, t]) => { p(a, t, base, this.tmp); return Array.from(this.tmp); });
    m.grid(4, pts.length, false, (i, j) => { const c = P0[j], u = P0[Math.max(0, j - 1)], v = P0[Math.min(pts.length - 1, j + 1)], d = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], n = [c[3], c[4], c[5]], s = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]], l = Math.hypot(s[0], s[1], s[2]) || 1, k = ((i < 2 ? -0.5 : 0.5) * w * b) / l, h = i % 3 ? lift : -0.002, x = c[0] + s[0] * k + n[0] * h, y = c[1] + s[1] * k + n[1] * h, z = c[2] + s[2] * k + n[2] * h; torsoW(m, pts[j][0], pts[j][1], x, b, 0.8); this.pen(o, hex(o.c), i % 3 ? 1 : 0.6); m.v(x, y, z, (i < 2 ? 0 : w), j * 0.03); });
  }
  belt(p: Put, t: number, c: string, buckle = '#a8a298', base = 0.001): void { this.band(p, [[0, t], [PI / 2, t], [PI, t], [PI * 1.5, t], [TAU, t]], 0.036, 0.004, { c, kind: K.leather, rough: 0.5 }, base); this.plate(p, { a: 0, t, w: 0.05, h: 0.036, lift: 0.0075, c: buckle, kind: K.metal, rough: 0.35, base }); }

  /** Lapels, folded back along the opening of a jacket. `w` = width in metres at a height. */
  lapels(p: Put, o: Cloth & { edge: (t: number) => number; t0: number; t1?: number; w: number; notch?: number; base?: number }): void {
    const { m, b } = this, nr = pickQ(m.q, 6, 11, 18), nc = 5, t1 = o.t1 ?? 1.5; for (const sd of [1, -1]) m.grid(nc, nr, false, (i, j) => {
      const v = j / (nr - 1), t = lerp(o.t0, t1, v), nt = o.notch ?? 0.74, w = o.w * (v < nt ? Math.pow(smooth(-0.12, nt, v), 0.8) : lerp(0.62, 0.5, (v - nt) / (1 - nt))), k = [0, 0.1, 0.5, 1, 1.01][i], e = o.edge(t), a = e + ((k * w) / 0.125) * (1 - 0.25 * smooth(1.42, 1.5, t)), off = (o.base ?? 0) + [0.0005, 0.0075, 0.0085, 0.006, -0.002][i]; p(a * sd, t, off, this.tmp); torsoW(m, a * sd, t, this.tmp[0], b, 0.8); this.pen(o, hex(o.c), i === 4 ? 0.5 : i === 0 ? 0.85 : 1); m.v(this.tmp[0], this.tmp[1], this.tmp[2], a * 0.15 * b, this.tmp[1]);
    }, sd < 0);
  }
  /** Any collar: a profile of [outwards, up] points (metres) swept around the neck from angle a0 round the back. `tip` = how much further the ends hang down. */
  collar(p: Put, o: Cloth & { prof: [number, number][]; a0: number; tip?: number; t?: number; back?: number; base?: number; spread?: number; closed?: boolean; twist?: number }): void {
    const { m, b } = this, nc = pickQ(m.q, 10, 17, 27), P = o.prof, T = o.t ?? 1.522, wr = (o.fold ?? 0.2) * (m.q === 'low' ? 0 : 1); m.grid(nc, P.length, !!o.closed, (i, j) => {
      const u = o.closed ? i / nc : i / (nc - 1), a = o.closed ? u * TAU : lerp(o.a0, TAU - o.a0, u), end = Math.max(0, 1 - Math.min(u, 1 - u) * 7), fr = Math.max(0, Math.cos(a)), bk = o.back ? smooth(0.2, -1, Math.cos(a)) * o.back : 0; let [out, up] = P[j]; if (o.a0 > 0.4 && up > 0) up *= 1 - 0.8 * smooth(0.4, 0.02, Math.min(u, 1 - u)); /* an open collar lies down towards the front */ const fall = Math.max(0, -up + 0.012) + (j / (P.length - 1)) * 0.01;
      up -= (o.tip ?? 0) * end * end * smooth(0.3, 1, j / (P.length - 1)); up -= bk * fall * 1.4; out += bk * out * 0.6 + wr * 0.012 * (crest(noise(Math.sin(a) * 2.5 + this.seed + j * (o.twist ?? 0.4), j * 0.8, Math.cos(a) * 2.5)) - 0.2) * (j > 0 && j < P.length - 1 ? 1 : 0.2) + (o.spread ?? 0) * end * (j / P.length);
      const fold = !o.closed, sd2 = fold ? Math.sin(a) ** 2 : 0, base = (o.base ?? 0) + (up < 0 ? out * (fold ? 0.55 : 1) : 0), t = up < 0 ? T + up * lerp(1.15, 0.9, fr) * (1 - 0.55 * sd2) : T; p(a, Math.min(1.54, t), base, this.tmp); let [x, y, z] = this.tmp; if (up >= 0) { const inw = o.a0 > 0.4 ? 0.6 : 0.2; x += Math.sin(a) * (out - up * inw) * b; z += (Math.cos(a) * (out - up * inw) + up * 0.12) * b; y += up * b; }
      const n = smooth(0, 0.05, up) * 0.5; if (n > 0) m.w(B.neck, n * 2); torsoW(m, a, Math.min(1.54, t), x, b); this.pen(o, hex(o.c), j === 0 ? 0.55 : up > 0 && j < P.length * 0.4 ? 0.7 : 1); m.v(x, y, z, a * 0.09 * b, j * 0.012);
    }, !o.closed && P[P.length - 1][1] < 0.005 /* folded over: the outside is the part that goes down */);
  }
  shirtCollar(p: Put, o: Cloth & { a0?: number; open?: number; base?: number; big?: number }): void { const k = o.big ?? 1; this.collar(p, { ...o, a0: o.a0 ?? 0.16, tip: 0.026 * k, prof: [[0.001, -0.012], [0.002, 0.016], [0.004, 0.034], [0.0085, 0.036], [0.0125, 0.02], [0.016 * k, -0.004], [0.0185, -0.026 * k], [0.0125, -0.028 * k]], spread: (o.open ?? 0) * 0.02 }); }
  suitCollar(p: Put, o: Cloth & { a0?: number; base?: number; k?: number }): void { const k = o.k ?? 1; this.collar(p, { ...o, a0: o.a0 ?? 0.62, prof: [[0.004, -0.02], [0.006, 0.012], [0.011, 0.026], [0.0165, 0.024], [0.02, 0.002], [0.016, -0.026 * k], [0.0135, -0.046 * k], [0.006, -0.047 * k]] }); }
  crew(p: Put, c: string, o: { t?: number; h?: number; kind?: Kind; base?: number } = {}): void { const h = o.h ?? 0.018; this.collar(p, { c, kind: o.kind ?? K.knit, rough: 0.9, fold: 0, a0: 0, closed: true, t: o.t ?? 1.526, base: o.base ?? -0.007, prof: [[0.002, -0.012], [0.006, -0.002], [0.0065, h * 0.6], [0.003, h], [-0.001, h * 0.8]] }); }
  rollNeck(p: Put, c: string, h = 0.055): void { this.collar(p, { c, kind: K.knit, rough: 0.9, fold: 0.35, a0: 0, closed: true, prof: [[0.002, -0.012], [0.006, 0.0], [0.009, h * 0.35], [0.011, h * 0.8], [0.0085, h], [0.003, h * 0.92]] }); }
  hood(p: Put, o: Cloth, base = 0): void { this.collar(p, { ...o, fold: 1, a0: 0.5, back: 1.1, base, tip: 0.02, prof: [[0.004, -0.02], [0.004, 0.02], [0.012, 0.045], [0.026, 0.044], [0.036, 0.018], [0.036, -0.02], [0.028, -0.05], [0.008, -0.064]] }); }
  scarf(p: Put, o: Cloth, k = 1, base = 0): void { this.collar(p, { fold: 1.6, ...o, twist: 0.9, a0: 0, closed: true, base, prof: [[0.0, -0.026 * k], [0.015 * k, -0.02 * k], [0.023 * k, 0.0], [0.021 * k, 0.022 * k], [0.012 * k, 0.038 * k], [0.0, 0.036 * k]] }); }
  tie(p: Put, o: Cloth & { t1?: number }, base: number): void {
    const { m, b } = this, nr = pickQ(m.q, 6, 9, 14); m.grid(5, nr, false, (i, j) => { const v = j / (nr - 1), t = lerp(o.t1 ?? 1.05, 1.53, v) - (j === 0 && i % 4 ? (i === 2 ? 0.026 : 0.004) : 0), knot = smooth(0.9, 0.925, v), w = knot > 0.5 ? lerp(0.0145, 0.021, (v - 0.92) / 0.08) : lerp(0.036, 0.0135, Math.pow(v / 0.92, 1.1)), u = [-1, -0.86, 0, 0.86, 1][i]; p((u * w) / 0.115, t, base + (i % 4 ? 0.004 + knot * 0.009 + (i === 2 ? 0.0025 : 0) : -0.002), this.tmp); torsoW(m, 0, t, 0, b, 0.6); this.pen(o, hex(o.c), i % 4 ? 1 - 0.25 * bell((v - 0.91) / 0.03) : 0.55); m.v(this.tmp[0], this.tmp[1], this.tmp[2], u * w + v * 0.2, v * 0.45); });
  }

  // ---------------------------------------------------------------- legs and feet
  trousers(o: Cloth & { cut: Cut; crease?: boolean; hem?: number; cargo?: string; cuff?: string; torn?: string }): Put {
    const { m, f, b } = this, q = m.q, cols = pickQ(q, 11, 17, 25), ts = [1.05, 1.0, 0.95, 0.91, 0.875, 0.84, 0.8, 0.74, 0.68, 0.61, 0.555, 0.52, 0.49, 0.46, 0.42, 0.36, 0.29, 0.22, 0.16, 0.115, 0.08, 0.055], hem = o.hem ?? 0.05, use = q === 'low' ? [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 21] : ts.map((_, i) => i), rows: number[] = use.map((i) => Math.max(hem, ts[i])); const c = hex(o.c); if (q === 'high') for (let i = rows.length - 1; i > 5; i--) if (rows[i - 1] - rows[i] > 0.045) rows.splice(i, 0, (rows[i] + rows[i - 1]) / 2); const list = rows.filter((t, i) => i === 0 || t < rows[i - 1] - 1e-4).reverse(); list.unshift(hem + 0.02);
    const wr = q === 'low' ? 0.5 : (o.fold ?? 0.5) * 1.6; let first: Put | null = null;
    for (const sd of [1, -1]) {
      const p = legPut(f, sd, o.cut), base = m.n, z = this.seed + sd * 11; first ??= p; for (let j = 0; j < list.length; j++) for (let i = 0; i < cols; i++) {
        const a = (i / cols) * TAU, t = list[j], sa = Math.sin(a), ca = Math.cos(a); let d = wr * (0.008 * bell((t - 0.5) / 0.13) * crest(noise(ca * 1.2, t * 26 + z, sa * 1.2)) * (0.7 - 0.3 * sa) + 0.008 * smooth(0.24, 0.08, t) * crest(noise(ca + sa * 0.6, t * 34 + z, sa)) + 0.0085 * bell((t - 0.86) / 0.12) * crest(noise(ca * 2 + t * 9, t * 11 + z, sa * 2)) * smooth(-0.4, 0.5, sa) + 0.005 * crest(noise(ca * 1.8, t * 7 + z, sa * 1.8 + t * 3)) - 0.002) * smooth(1.0, 0.92, t); if (o.crease) d = d * 0.5 + 0.0055 * smooth(0.99, 0.999, Math.abs(sa)) * smooth(0.86, 0.75, t); if (j === 0) d -= 0.007;
        p(a, t, d, this.tmp); const [x, y, zz] = this.tmp; if (t > 0.7) this.note(x, y, zz); legW(m, sd, t, a); m.pen(o.kind ?? K.cloth, o.torn && noise(ca * 3 + z, t * 9, sa * 3) > 0.66 ? hex(o.torn) : c, o.rough ?? 0.85, o.fold ?? 0.5); m.ao = (j === 0 ? 0.45 : 1) * (1 - 0.45 * smooth(0.55, 0.85, t) * smooth(0.3, 1, ca)) * (1 - 0.3 * smooth(0.95, 1.02, t)); m.v(x, y, zz, a * 0.08 * b, y);
      }
      for (let j = 0; j < list.length - 1; j++) for (let i = 0; i < cols; i++) { const a0 = (i / cols) * TAU, a1 = ((i + 1) / cols) * TAU, inside = (a0 < SEAM - 0.05 || a1 > TAU - SEAM + 0.05) && list[j] > 0.905; if (inside) continue; const v0 = base + j * cols + i, v1 = base + j * cols + ((i + 1) % cols), v2 = v0 + cols, v3 = v1 + cols; if (sd > 0) { m.tri(v0, v1, v2); m.tri(v1, v3, v2); } else { m.tri(v0, v2, v1); m.tri(v1, v2, v3); } }
      if (o.cargo) this.plate(p, { a: PI * 0.93, t: 0.64, w: 0.13, h: 0.15, lift: 0.006, c: o.cargo, kind: o.kind, rough: 0.9 }, (a, t) => legW(m, sd, t, a));
      if (o.cuff) m.grid(cols, 4, true, (i, j) => { const a = (i / cols) * TAU, t = hem + [0, 0, 0.032, 0.034][j]; p(a, t, [-0.002, 0.005, 0.005, -0.003][j], this.tmp); legW(m, sd, t, a); m.pen(o.kind ?? K.cloth, hex(o.cuff!), 0.9, 0.2); m.ao = j === 0 || j === 3 ? 0.55 : 1; m.v(this.tmp[0], this.tmp[1], this.tmp[2], a * 0.08, t); }, sd < 0);
    }
    return first!;
  }
  /** Tights, socks or bare legs. */
  legs(o: Cloth & { t0?: number; t1: number; skin?: boolean }): void { const { m, f, b } = this, n = pickQ(m.q, 8, 12, 18), r = Math.max(3, Math.round((o.t1 - 0.05) * pickQ(m.q, 12, 22, 34))); for (const sd of [1, -1]) { const p = legPut(f, sd, null); m.grid(n, r, true, (i, j) => { const t = lerp(o.t0 ?? 0.045, o.t1, j / (r - 1)), a = (i / n) * TAU; p(a, t, o.skin ? 0 : 0.0015, this.tmp); legW(m, sd, t, a); m.pen(o.skin ? K.skin : o.kind ?? K.cloth, o.skin ? this.skin : hex(o.c), o.rough ?? 0.7, o.skin ? 0.5 : o.fold ?? 0.1); m.ao = 1 - 0.5 * smooth(o.t1 - 0.25, o.t1, t); m.v(this.tmp[0], this.tmp[1], this.tmp[2], a * 0.05 * b, this.tmp[1]); }, sd < 0); } }
  /** Skirt or the lower half of a dress: closed cloth around both legs. */
  skirt(o: Cloth & { hem: number; flare: number; flutes?: number; top?: number; ease?: number; paint?: Garment['paint'] }): Put {
    const { m, b } = this, p = torso(this.f, { off: o.ease ?? 0.012, flare: o.flare }), n = pickQ(m.q, 18, 30, 44), r = Math.round((1.08 - o.hem) * pickQ(m.q, 11, 20, 30)) + 2, top = o.top ?? 1.08; const row = (i: number, t: number, d: number, ao: number): void => { const a = (i / n) * TAU, fl = (o.flutes ?? 0) * smooth(1.02, 0.7, t) * (Math.sin(a * 8 + noise(Math.sin(a), t * 2, Math.cos(a)) * 5) * 0.7 + Math.sin(a * 13 + 1) * 0.3); p(a, t, d + fl + this.drape(a, t, (o.fold ?? 0.5) * 0.8), this.tmp); this.note(this.tmp[0], this.tmp[1], this.tmp[2]); torsoW(m, a, t, this.tmp[0], b, 1); this.pen(o, o.paint ? o.paint(a, t, hex(o.c)) : hex(o.c), ao * (1 - 5 * Math.max(0, -fl))); m.v(this.tmp[0], this.tmp[1], this.tmp[2], a * 0.18 * b, this.tmp[1]); };
    m.grid(n, r, true, (i, j) => row(i, j === 0 ? o.hem + 0.02 : lerp(o.hem, top, (j - 1) / (r - 2)), j === 0 ? -0.006 : 0, j === 0 ? 0.4 : 1)); m.grid(n, 4, true, (i, j) => row(i, lerp(o.hem + 0.005, 0.85, j / 3), -0.008, 0.45), true); return p;
  }
  shoes(o: { kind: Shoe['kind']; c: string; sole?: string; lace?: string; sock?: string }): void { for (const sd of [1, -1]) buildShoe(this.m, this.f, sd, { kind: o.kind, c: hex(o.c), sole: hex(o.sole ?? '#1c1a18'), lace: o.lace ? hex(o.lace) : undefined, sock: o.sock ? hex(o.sock) : this.skin }); if (o.kind !== 'flat' && o.kind !== 'pump') this.legs({ c: o.sock ?? '#23252a', t0: 0.05, t1: o.kind === 'boot' ? 0.2 : 0.24, kind: o.kind === 'boot' ? K.leather : K.knit, rough: 0.8 }); }
  hands(o: { age: number; fem: number; glove?: string; big?: number; nail?: string }): void {
    const { m, f } = this; for (const sd of [1, -1]) { const s = sd > 0 ? 'L' : 'R', w = B[`hand${s}`] * 3, J = f.J; buildHand(m, m.q, sd, (p) => { const v = handPoint(p, f.hand, sd); return [J[w] + v[0], J[w + 1] + v[1], J[w + 2] + v[2]]; }, (n) => B[`${n}${s}` as 'handL'], { skin: this.skin, age: o.age, fem: o.fem, big: o.big ?? 1, glove: o.glove ? { c: hex(o.glove), rough: 0.6 } : undefined, nail: o.nail ? hex(o.nail) : undefined }); }
  }

  // ---------------------------------------------------------------- things
  /** A box with softened edges. `at` = centre, `ax` = its x, y and z direction in the rest pose. */
  box(bone: number, at: V3, size: V3, c: string, kind: Kind = K.plain, rough = 0.5, ax: [V3, V3, V3] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], bevel = 0.18): void {
    const { m } = this, col = hex(c); for (let f = 0; f < 6; f++) { const u = f >> 1, s = f & 1 ? -1 : 1, v = (u + 1) % 3, w = (u + 2) % 3; m.grid(4, 4, false, (i, j) => { const l = [-1, -1 + bevel * 2, 1 - bevel * 2, 1], q = [0, 0, 0]; q[u] = s; q[v] = l[i] * s; q[w] = l[j]; const ed = (i % 3 === 0 ? 1 : 0) + (j % 3 === 0 ? 1 : 0), k = ed ? 1 - 0.035 * ed : 1, P: V3 = [at[0], at[1], at[2]]; for (let d = 0; d < 3; d++) for (let e = 0; e < 3; e++) P[e] += ax[d][e] * q[d] * size[d] * 0.5 * k; m.w(bone, 1); m.pen(kind, ed ? mul(col, 1.1) : col, rough, 0); m.v(P[0], P[1], P[2], q[v] * size[v] * 0.5, q[w] * size[w] * 0.5); }); }
  }
  /** Round body along a direction: lenses, torches, pens, antennas, knots. */
  rod(bone: number, a: V3, d: V3, len: number, rs: [number, number][], c: string, kind: Kind = K.plain, rough = 0.4, tip?: string): void {
    const { m } = this, n = pickQ(m.q, 7, 10, 14), l = Math.hypot(...d), D: V3 = [d[0] / l, d[1] / l, d[2] / l], h: V3 = Math.abs(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let U: V3 = [h[1] * D[2] - h[2] * D[1], h[2] * D[0] - h[0] * D[2], h[0] * D[1] - h[1] * D[0]]; const ul = Math.hypot(...U); U = [U[0] / ul, U[1] / ul, U[2] / ul]; const W: V3 = [D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]], at = (k: number, r: number, g: number): V3 => [a[0] + D[0] * len * k + (U[0] * Math.cos(g) + W[0] * Math.sin(g)) * r, a[1] + D[1] * len * k + (U[1] * Math.cos(g) + W[1] * Math.sin(g)) * r, a[2] + D[2] * len * k + (U[2] * Math.cos(g) + W[2] * Math.sin(g)) * r];
    const s = m.grid(n, rs.length, true, (i, j) => { const p = at(rs[j][0], rs[j][1], (i / n) * TAU); m.w(bone, 1); m.pen(kind, hex(c), rough, 0); m.v(p[0], p[1], p[2], i * 0.01, j * 0.02); }); for (const [e, r] of [[0, s], [1, s + (rs.length - 1) * n]] as const) { const p = at(rs[e ? rs.length - 1 : 0][0], 0, 0), t = m.n; m.w(bone, 1); m.pen(e && tip ? K.glass : kind, hex(e && tip ? tip : c), rough, 0); m.v(p[0], p[1], p[2]); m.cap3(r, n, t, !e); }
  }
  /** Things that can appear in the hands. Each hangs on its own joint. */
  props(list: readonly PropName[]): void {
    const { f, b } = this, P = (n: PropName, s: 'L' | 'R', at: V3): [V3, [V3, V3, V3]] => { const w = B[`hand${s}`] * 3, sd = s === 'L' ? 1 : -1, k = f.hand, o = handPoint(at, k, sd), J = f.J, j = PROP[n] * 3, p: V3 = [J[w] + o[0], J[w + 1] + o[1], J[w + 2] + o[2]]; J[j] = J[w]; J[j + 1] = J[w + 1]; J[j + 2] = J[w + 2]; return [p, [[DX * sd, DY, 0], [DY * sd, -DX, 0], [0, 0, 1]]]; }; // along the fingers, out of the palm, to the thumb
    if (list.includes('phone')) { const [p, x] = P('phone', 'R', [0.092, 0.031, 0.006]); this.box(PROP.phone, p, [0.146 * b, 0.009 * b, 0.071 * b], '#15171a', K.plain, 0.25, x, 0.05); const [g] = P('phone', 'R', [0.092, 0.0359, 0.006]); this.box(PROP.phone, g, [0.136 * b, 0.0006, 0.064 * b], '#6f94b8', K.reflect, 0.2, x, 0.02); }
    if (list.includes('radio')) { const [p, x] = P('radio', 'R', [0.07, 0.048, -0.006]); this.box(PROP.radio, p, [0.052 * b, 0.034 * b, 0.12 * b], '#1b1d1e', K.plain, 0.6, x, 0.1); const [a] = P('radio', 'R', [0.055, 0.048, 0.051]); this.rod(PROP.radio, a, [0, 0, 1], 0.13 * b, [[0, 0.007 * b], [0.2, 0.006 * b], [1, 0.0045 * b]], '#111212', K.plain, 0.7); const [l] = P('radio', 'R', [0.082, 0.048, 0.054]); this.rod(PROP.radio, l, [0, 0, 1], 0.014 * b, [[0, 0.008 * b], [1, 0.007 * b]], '#3a3a38', K.plain, 0.6); const [d] = P('radio', 'R', [0.07, 0.0655, 0.0040]); this.box(PROP.radio, d, [0.036 * b, 0.002, 0.05 * b], '#0c0d0d', K.plain, 0.9, x, 0.05); }
    if (list.includes('pad')) { const [p, x] = P('pad', 'L', [0.1, 0.031, -0.036]); this.box(PROP.pad, p, [0.2 * b, 0.007 * b, 0.145 * b], '#4a3a2a', K.leather, 0.6, x, 0.03); const [g] = P('pad', 'L', [0.1, 0.0365, -0.036]); this.box(PROP.pad, g, [0.188 * b, 0.005 * b, 0.135 * b], '#dcd6c4', K.cloth, 0.9, x, 0.02); }
    if (list.includes('pen')) { const [p] = P('pen', 'R', [0.12, 0.046, 0.03]), e = handPoint([0.87, 0.42, -0.25], 1, -1); this.rod(PROP.pen, [p[0] - e[0] * 0.09 * b, p[1] - e[1] * 0.09 * b, p[2] - e[2] * 0.09 * b], e, 0.135 * b, [[0, 0.004 * b], [0.85, 0.0043 * b], [1, 0.001]], '#22333f', K.plain, 0.3); }
    if (list.includes('torch')) { const [p] = P('torch', 'R', [0.076, 0.03, 0.09]); this.rod(PROP.torch, [p[0], p[1], p[2] - 0.17 * b], [0, 0, 1], 0.2 * b, [[0, 0.014 * b], [0.08, 0.016 * b], [0.68, 0.016 * b], [0.8, 0.024 * b], [1, 0.025 * b]], '#1d1e20', K.metal, 0.4, '#fff3cf'); }
    if (list.includes('box')) { const J = f.J, j = PROP.box * 3, c = B.chest * 3; J[j] = J[c]; J[j + 1] = J[c + 1]; J[j + 2] = J[c + 2]; const z = Math.max(this.size(1, 1.2), this.size(1, 1.08), this.size(1, 1.02)) + (0.155 + (this.stoop ? 0.05 : 0)) * b, y = 1.12 * b; this.box(PROP.box, [0, y, z], [0.36 * b, 0.25 * b, 0.27 * b], '#7c6242', K.cloth, 0.95, undefined, 0.02); this.box(PROP.box, [0, y, z], [0.062 * b, 0.253 * b, 0.273 * b], '#a89468', K.plain, 0.6, undefined, 0.02); this.box(PROP.box, [0.1 * b, y + 0.03 * b, z + 0.1355 * b], [0.09 * b, 0.06 * b, 0.002], '#d9d2bd', K.cloth, 0.9, undefined, 0.02); }
  }
  /** Small tidy knot. */
  knot(at: V3, r: number, o: Cloth, bone = B.chest as number): void { this.rod(bone, [at[0], at[1] - r, at[2]], [0.15, 1, 0], r * 2, [[0, r * 0.35], [0.18, r * 0.85], [0.5, r], [0.82, r * 0.8], [1, r * 0.35]], o.c, o.kind ?? K.cloth, o.rough ?? 0.8); }
  /** Point on a surface, in metres. */
  on(p: Put, a: number, t: number, off: number): V3 { p(a, t, off, this.tmp); return [this.tmp[0], this.tmp[1], this.tmp[2]]; }
}
export { mix };
