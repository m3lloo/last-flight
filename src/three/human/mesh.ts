// A small mesh writer for people. Every part (skin, cloth, hair) is a grid of points with colour, surface kind and bone weights,
// so a whole person ends up in one mesh and costs one draw call.
import type { Quality } from '../../game/api';

/** Surface kinds, read by the shader in shade.ts. */
export const K = { skin: 0, cloth: 1, leather: 2, hair: 3, eye: 4, plain: 5, knit: 6, teeth: 7, reflect: 8, denim: 9, metal: 10, wet: 11, fuzz: 12, glass: 13, /** real skin from a picture: roughness = which picture, fold = how much of the painted colour covers it */ face: 14 } as const;
export type Kind = (typeof K)[keyof typeof K];
export type RGB = [number, number, number];
const cache = new Map<string, RGB>();
/** Colour of a hex string as sRGB 0..1. */
export const hex = (h: string): RGB => { let c = cache.get(h); if (!c) { const n = parseInt(h.slice(1), 16); cache.set(h, (c = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255])); } return c; };
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mul = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Bell curve, 1 at 0 and nearly 0 at 1. */
export const bell = (x: number): number => { const k = 1 - x * x; return k <= 0 ? 0 : k * k * k; };
export const spow = (v: number, p: number): number => (v < 0 ? -Math.pow(-v, p) : Math.pow(v, p));
/** Piecewise curve through [x, y] pairs, smooth between them. */
export const curve = (pts: readonly (readonly [number, number])[], x: number): number => {
  if (x <= pts[0][0]) return pts[0][1]; const n = pts.length; if (x >= pts[n - 1][0]) return pts[n - 1][1];
  let i = 0; while (x > pts[i + 1][0]) i++;
  const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], h = x2 - x1, t = (x - x1) / h;
  const m1 = i > 0 ? ((y2 - pts[i - 1][1]) / (x2 - pts[i - 1][0])) * h : y2 - y1, m2 = i < n - 2 ? ((pts[i + 2][1] - y1) / (pts[i + 2][0] - x1)) * h : y2 - y1;
  const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * y2 + (t3 - t2) * m2;
};
/** Repeatable random numbers. */
export const rng = (seed: number): (() => number) => { let s = (seed * 9301 + 49297) % 233280 || 1; s = Math.floor(s * 7919) % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const pickQ = <T>(q: Quality, lo: T, md: T, hi: T): T => (q === 'low' ? lo : q === 'medium' ? md : hi);

/** Gives points at the same place the same normal. */
export const join = (nor: Float32Array, twins: ArrayLike<number>): void => {
  for (let i = 0; i < twins.length; i += 2) { const a = twins[i] * 3, b = twins[i + 1] * 3; nor[a] += nor[b]; nor[a + 1] += nor[b + 1]; nor[a + 2] += nor[b + 2]; }
  for (let i = 0; i < twins.length; i += 2) { const a = twins[i] * 3, b = twins[i + 1] * 3; let x = nor[a], y = nor[a + 1], z = nor[a + 2]; const l = Math.hypot(x, y, z) || 1; nor[a] = x /= l; nor[a + 1] = y /= l; nor[a + 2] = z /= l; nor[b] = x; nor[b + 1] = y; nor[b + 2] = z; }
};
export class Mesher {
  n = 0; ni = 0; private cap = 6000; private icap = 36000;
  pos = new Float32Array(this.cap * 3); nor = new Float32Array(0); col = new Uint8Array(this.cap * 4); mat = new Uint8Array(this.cap * 4); uv = new Float32Array(this.cap * 2);
  si = new Uint8Array(this.cap * 4); sw = new Uint8Array(this.cap * 4); /** which colour group, so crowds can be re-dyed */ slot = new Uint8Array(this.cap); idx = new Uint32Array(this.icap);
  // The pen: settings used by the next vertices.
  c: RGB = [1, 1, 1]; ao = 1; kind: Kind = 0; rough = 0.8; fold = 0; group = 0;
  /** Triangles seen from behind (hair, lashes) and normals that must not be calculated. finish() adds both. */ back: number[] = []; fixed: number[] = [];
  /** Hair locks are too thin for lod.ts, so they bring their own simple triangles: vertex ranges, and the triangles. */ locks: [number, number][] = []; lite: number[] = [];
  /** Vertices that something always covers. A triangle with three of them is not drawn. */ hidden = new Set<number>();
  /** Points at the same place that belong to different pieces of a picture: [first, copy, ...]. They share one normal, so no seam shows. */ twins: number[] = [];
  private wn = 0; private wb = new Uint8Array(16); private ww = new Float32Array(16);
  constructor(readonly q: Quality) {}

  pen(kind: Kind, c: RGB, rough = 0.8, fold = 0): this { this.kind = kind; this.c = c; this.rough = rough; this.fold = fold; this.ao = 1; return this; }
  /** Add a bone weight for the next vertex. */
  w(bone: number, weight: number): void { if (weight <= 0.004) return; for (let i = 0; i < this.wn; i++) if (this.wb[i] === bone) { this.ww[i] += weight; return; } if (this.wn < 16) { this.wb[this.wn] = bone; this.ww[this.wn++] = weight; } }
  /** Write a vertex with the pen and the weights collected by w(). */
  v(x: number, y: number, z: number, u = 0, v = 0): number {
    if (this.n >= this.cap) this.grow(); const i = this.n++, a = i * 4;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.uv[i * 2] = u; this.uv[i * 2 + 1] = v; this.slot[i] = this.group;
    const c = this.c, C = this.col; C[a] = clamp(c[0]) * 255; C[a + 1] = clamp(c[1]) * 255; C[a + 2] = clamp(c[2]) * 255; C[a + 3] = clamp(this.ao) * 255;
    const M = this.mat; M[a] = this.kind; M[a + 1] = clamp(this.rough) * 255; M[a + 2] = clamp(this.fold) * 255; M[a + 3] = 0;
    // Keep the four strongest bones.
    const { wb, ww, si, sw } = this; while (this.wn > 4) { let k = 0; for (let j = 1; j < this.wn; j++) if (ww[j] < ww[k]) k = j; this.wn--; wb[k] = wb[this.wn]; ww[k] = ww[this.wn]; }
    let s = 0; for (let j = 0; j < this.wn; j++) s += ww[j]; let left = 255, best = 0;
    for (let j = 0; j < 4; j++) { if (j < this.wn && s > 0) { const q = Math.round((ww[j] / s) * 255); si[a + j] = wb[j]; sw[a + j] = q; left -= q; if (sw[a + j] > sw[a + best]) best = j; } else { si[a + j] = 0; sw[a + j] = 0; } }
    sw[a + best] += left; this.wn = 0; return i;
  }
  tri(a: number, b: number, c: number): void { if (this.ni + 3 > this.icap) { this.icap *= 2; const n = new Uint32Array(this.icap); n.set(this.idx); this.idx = n; } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
  /** Faces between rows of points: `rows` rows of `cols` points, starting at vertex `s`. */
  faces(s: number, rows: number, cols: number, closed: boolean, flip = false): void {
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < (closed ? cols : cols - 1); i++) { const a = s + j * cols + i, b = s + j * cols + ((i + 1) % cols), c = a + cols, d = b + cols; if (flip) { this.tri(a, c, b); this.tri(b, c, d); } else { this.tri(a, b, c); this.tri(b, d, c); } }
  }
  /** A grid of points. `fn(i, j)` must call `v` exactly once. Rows run along j. */
  grid(cols: number, rows: number, closed: boolean, fn: (i: number, j: number) => void, flip = false): number { const s = this.n; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) fn(i, j); this.faces(s, rows, cols, closed, flip); return s; }
  /** Close a ring with a point in the middle. */
  cap3(ring: number, cols: number, center: number, flip = false): void { for (let i = 0; i < cols; i++) { const a = ring + i, b = ring + ((i + 1) % cols); if (flip) this.tri(a, center, b); else this.tri(a, b, center); } }
  private grow(): void { this.cap = Math.ceil(this.cap * 1.7); const g = <T extends Float32Array | Uint8Array>(a: T, k: number): T => { const n = new (a.constructor as new (n: number) => T)(this.cap * k); n.set(a as never); return n; }; this.pos = g(this.pos, 3); this.col = g(this.col, 4); this.mat = g(this.mat, 4); this.uv = g(this.uv, 2); this.si = g(this.si, 4); this.sw = g(this.sw, 4); this.slot = g(this.slot, 1); }
  /** Smooth normals: neighbours inside one part share points, so parts keep crisp borders between each other. */
  finish(): void { this.nor = new Float32Array(this.n * 3); normals(this.pos, this.nor, this.idx, 0, this.ni, 0, this.n); join(this.nor, this.twins); const f = this.fixed; for (let i = 0; i < f.length; i += 4) { const a = f[i] * 3; this.nor[a] = f[i + 1]; this.nor[a + 1] = f[i + 2]; this.nor[a + 2] = f[i + 3]; } for (let i = 0; i < this.back.length; i += 3) this.tri(this.back[i], this.back[i + 1], this.back[i + 2]); this.back = []; this.fixed = []; }
  /** Leave out what cannot be seen. After finish(), because normals need all triangles. */
  prune(): void { const { idx, hidden: h } = this; if (!h.size) return; let k = 0; for (let t = 0; t < this.ni; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (h.has(a) && h.has(b) && h.has(c)) continue; idx[k++] = a; idx[k++] = b; idx[k++] = c; } this.ni = k; }
  /** The same faces seen from the other side. */
  behind(s: number, rows: number, cols: number, flip = false): void { for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = s + j * cols + i, b = a + 1, c = a + cols, d = c + 1; if (flip) this.back.push(a, b, c, b, d, c); else this.back.push(a, c, b, b, c, d); } }
}

/** Recalculate normals for the triangles idx[from..to] and the vertices v0..v1. */
export function normals(p: Float32Array, n: Float32Array, idx: ArrayLike<number>, from: number, to: number, v0: number, v1: number): void {
  for (let i = v0 * 3; i < v1 * 3; i++) n[i] = 0;
  for (let t = from; t < to; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ax = p[a], ay = p[a + 1], az = p[a + 2], ux = p[b] - ax, uy = p[b + 1] - ay, uz = p[b + 2] - az, vx = p[c] - ax, vy = p[c + 1] - ay, vz = p[c + 2] - az;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let i = v0 * 3; i < v1 * 3; i += 3) { const x = n[i], y = n[i + 1], z = n[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1; n[i] = x / l; n[i + 1] = y / l; n[i + 2] = z / l; }
}
