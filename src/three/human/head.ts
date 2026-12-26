// The head: a control cage in centimetres (chin at y = 0, crown at y = 23, ears at z = 0, face towards +z) that is bent into
// a person by the numbers in HeadP, smoothed into a fine grid, and cut open at the eyes and the mouth.
import type { Quality } from '../../game/api';
import { B } from './bones';
import { CH, NCH } from './channels';
import { bell, clamp, curve, hex, K, lerp, Mesher, mix, mul, pickQ, rng, smooth, type RGB } from './mesh';

export interface HeadP {
  size: number; fem: number; child: number; age: number;
  wide: number; cheek: number; jaw: number; chinW: number; chinL: number; chinZ: number; brow: number; fore: number; foreH: number;
  noseL: number; noseW: number; noseZ: number; hump: number; tip: number; bridge: number;
  eyeS: number; eyeX: number; eyeTilt: number; crease: number; hood: number; open: number;
  mouthW: number; lipU: number; lipL: number; fat: number; gaunt: number; sag: number; neck: number; ear: number;
  browY: number; browArch: number; browW: number; browC: string; browIn: number;
  skin: string; lip: string; eye: string; lash: number; stubble: number; stubbleC: string; freckle: number; blush: number; bags: number; makeup: number;
}
export const HEAD0: HeadP = {
  size: 1, fem: 0, child: 0, age: 0.3, wide: 0, cheek: 0, jaw: 0, chinW: 0, chinL: 0, chinZ: 0, brow: 0, fore: 0, foreH: 0,
  noseL: 0, noseW: 0, noseZ: 0, hump: 0, tip: 0, bridge: 0, eyeS: 1, eyeX: 0, eyeTilt: 0.12, crease: 1, hood: 0, open: 1,
  mouthW: 0, lipU: 0, lipL: 0, fat: 0, gaunt: 0, sag: 0, neck: 0, ear: 1, browY: 0, browArch: 0.3, browW: 1, browC: '#2a1d14', browIn: 0,
  skin: '#d9a88a', lip: '#b5655a', eye: '#5a3c22', lash: 0.4, stubble: 0, stubbleC: '#2a2320', freckle: 0, blush: 0.5, bags: 0.2, makeup: 0,
};

type P3 = [number, number, number];
const NC = 10, NR = 23;
// Rows 4..19, columns 0..6 (middle of the face to the front of the ear).
const FACE: P3[][] = [
  /* 4 forehead   */ [[0, 14.7, 9.62], [0.75, 14.7, 9.6], [1.7, 14.7, 9.48], [3.2, 14.75, 9.02], [4.8, 14.6, 7.85], [6.25, 14.3, 5.3], [7.2, 14.0, 1.6]],
  /* 5 brow ridge */ [[0, 13.1, 9.72], [0.75, 13.1, 9.78], [1.8, 13.1, 9.74], [3.3, 13.4, 9.42], [4.9, 13.2, 8.25], [6.2, 12.9, 5.5], [7.05, 12.5, 1.8]],
  /* 6 orbit      */ [[0, 12.0, 9.42], [0.65, 12.05, 9.2], [1.65, 12.3, 8.75], [3.2, 12.62, 8.74], [4.8, 12.4, 7.85], [6.2, 11.9, 5.55], [7.02, 11.3, 1.9]],
  /* 7 eye line   */ [[0, 11.15, 9.62], [0.62, 11.15, 9.2], [1.56, 11.3, 8.25], [3.15, 11.4, 8.3], [4.75, 11.42, 7.55], [6.25, 11.1, 5.6], [7.05, 10.5, 2.0]],
  /* 8 lower orbit*/ [[0, 10.2, 10.05], [0.66, 10.15, 9.55], [1.62, 10.1, 8.6], [3.1, 10.15, 8.56], [4.7, 10.2, 7.92], [6.3, 10.1, 5.85], [7.02, 9.6, 2.2]],
  /* 9 cheekbone  */ [[0, 9.15, 10.68], [0.78, 9.05, 10.08], [1.75, 8.9, 8.98], [3.05, 8.95, 8.88], [4.65, 9.1, 8.12], [6.22, 8.9, 5.95], [6.95, 8.4, 2.2]],
  /* 10 nose tip  */ [[0, 7.95, 11.45], [0.7, 7.92, 11.0], [1.66, 7.85, 9.72], [2.75, 7.8, 9.0], [4.4, 7.9, 8.0], [5.98, 7.7, 5.7], [6.8, 7.1, 2.1]],
  /* 11 nose base */ [[0, 6.98, 10.3], [0.7, 7.2, 10.2], [1.6, 7.08, 9.42], [2.7, 6.85, 9.0], [4.2, 6.8, 7.85], [5.7, 6.5, 5.4], [6.6, 6.0, 1.8]],
  /* 12 philtrum  */ [[0, 6.15, 9.98], [0.55, 6.15, 10.02], [1.4, 6.05, 9.72], [2.65, 5.75, 9.02], [4.1, 5.85, 7.6], [5.5, 5.5, 5.1], [6.4, 5.1, 1.5]],
  /* 13 lip edge  */ [[0, 5.42, 10.22], [0.55, 5.56, 10.2], [1.4, 5.24, 9.82], [2.56, 4.72, 8.86], [4.0, 5.0, 7.35], [5.3, 4.7, 4.8], [6.2, 4.4, 1.3]],
  /* 14 slit      */ [[0, 4.72, 10.0], [0.55, 4.76, 9.95], [1.4, 4.7, 9.6], [2.56, 4.62, 8.8], [3.9, 4.4, 7.22], [5.12, 4.0, 4.6], [6.05, 3.9, 1.1]],
  /* 15 lip edge  */ [[0, 3.8, 9.92], [0.55, 3.82, 9.86], [1.4, 4.0, 9.5], [2.54, 4.5, 8.74], [3.75, 3.75, 7.1], [4.95, 3.25, 4.5], [5.95, 3.4, 1.0]],
  /* 16 chin fold */ [[0, 3.05, 9.35], [0.6, 3.05, 9.3], [1.4, 3.05, 9.0], [2.5, 3.2, 8.25], [3.55, 2.85, 6.8], [4.95, 2.8, 4.25], [6.0, 3.6, 0.85]],
  /* 17 chin      */ [[0, 1.65, 9.62], [0.62, 1.65, 9.55], [1.4, 1.65, 9.1], [2.45, 1.75, 8.15], [3.6, 1.85, 6.55], [4.85, 2.15, 3.95], [5.88, 3.15, 0.6]],
  /* 18 jaw edge  */ [[0, 0.25, 8.85], [0.55, 0.25, 8.75], [1.25, 0.32, 8.25], [2.2, 0.5, 7.4], [3.3, 0.8, 5.95], [4.58, 1.3, 3.5], [5.62, 2.35, 0.2]],
  /* 19 under jaw */ [[0, 0.05, 6.8], [0.5, 0.05, 6.7], [1.15, 0.12, 6.3], [1.9, 0.4, 5.6], [2.7, 0.8, 4.35], [3.7, 1.35, 2.3], [4.72, 1.95, -0.6]],
];
// Rows 4..19, columns 7..9 (behind the ear to the middle of the back).
const BACK: P3[][] = [
  [[7.5, 14, -2.6], [5.5, 14, -7.6], [0, 14, -9.9]], [[7.4, 12.7, -2.6], [5.4, 12.7, -7.5], [0, 12.7, -9.85]], [[7.25, 11.6, -2.6], [5.2, 11.7, -7.3], [0, 11.7, -9.7]], [[7.1, 10.7, -2.6], [5.0, 10.9, -7.1], [0, 10.9, -9.5]],
  [[6.95, 9.7, -2.7], [4.8, 9.9, -6.9], [0, 10.0, -9.15]], [[6.7, 8.6, -2.7], [4.6, 8.9, -6.6], [0, 9.1, -8.7]], [[6.45, 7.4, -2.7], [4.4, 7.9, -6.3], [0, 8.2, -8.2]], [[6.2, 6.4, -2.8], [4.3, 6.9, -6.1], [0, 7.3, -7.7]],
  [[6.0, 5.5, -2.9], [4.2, 6.0, -6.0], [0, 6.4, -7.35]], [[5.6, 4.8, -2.9], [4.15, 5.2, -5.9], [0, 5.6, -7.1]], [[5.35, 4.2, -2.95], [4.1, 4.5, -5.85], [0, 4.8, -6.95]], [[5.15, 3.6, -3.0], [4.05, 3.8, -5.85], [0, 4.0, -6.85]],
  [[5.0, 3.0, -3.0], [4.05, 3.1, -5.85], [0, 3.2, -6.8]], [[4.95, 2.4, -3.05], [4.05, 2.4, -5.9], [0, 2.4, -6.8]], [[4.92, 2.0, -3.1], [4.05, 1.6, -5.95], [0, 1.5, -6.8]], [[4.95, 1.2, -3.2], [4.05, 0.7, -6.0], [0, 0.5, -6.85]],
];
const NECK: P3[][] = [
  [[0, -0.9, 4.1], [0.9, -0.9, 4.05], [1.9, -0.85, 3.7], [2.8, -0.7, 3.0], [3.6, -0.5, 2.0], [4.35, -0.2, 0.6], [4.85, 0.1, -1.2], [5.1, -0.4, -3.4], [4.05, -0.6, -6.1], [0, -0.8, -7.0]],
  [[0, -4, 3.7], [0.9, -4, 3.65], [2.0, -4, 3.35], [3.0, -4, 2.7], [3.95, -4, 1.6], [4.6, -4, 0], [5.1, -4, -2.0], [5.2, -4, -4.2], [4.1, -4, -6.9], [0, -4, -7.9]],
  [[0, -8.6, 2.6], [1.0, -8.6, 2.6], [2.3, -8.5, 2.3], [3.6, -8.4, 1.5], [4.9, -8.2, 0.4], [6.1, -8, -1.2], [7.0, -7.8, -3.2], [6.8, -7.8, -5.4], [4.8, -8, -8], [0, -8.4, -9]],
];
const AZ = [0, 6, 13, 25, 39, 57, 78, 105, 142, 180].map((d) => (d * Math.PI) / 180);
const ring = (y: number, w: number, zf: number, zb: number): P3[] => AZ.map((a) => [Math.sin(a) * w, y, Math.cos(a) >= 0 ? Math.pow(Math.cos(a), 0.85) * zf : -Math.pow(-Math.cos(a), 0.85) * -zb] as P3);

const smax = (a: number, b: number, k: number): number => { const h = clamp(0.5 + (0.5 * (a - b)) / k); return lerp(b, a, h) + k * h * (1 - h); };
const g2 = (x: number, y: number): number => { const d = x * x + y * y; return d >= 1 ? 0 : (1 - d) * (1 - d) * (1 - d) ** 0.5; };

export interface Landmarks { ex: number; ey: number; ez: number; er: number; browY: number; mw: number; my: number; mz: number; noseTip: P3; chin: P3; ear: P3; crownY: number }
export interface HeadBuild {
  /** cm to metres */ k: number; L: Landmarks; p: HeadP;
  /** First and last vertex that the face can move. */ dyn0: number; dyn1: number; tri0: number; tri1: number;
  /** Rest position of every moving vertex in metres, and per channel which vertices move and where. */ chIdx: Uint16Array[]; chD: Float32Array[];
  /** Vertices of the eyelids, which must never cut through the eyeball: index, eye x, y, z, radius. */ lidIdx: Uint16Array; lidEye: Float32Array;
  /** Point on the skin. cu: -9..9 around the head (0 = nose, + = left, 9 = back), rv: 0 crown .. 22 neck. Result in cm. */ at(cu: number, rv: number, off: number, out: number[]): number[];
  /** To metres in character space. */ put(x: number, y: number, z: number): [number, number, number];
  org: P3;
  /** Record a vertex that follows the face. */ follow(i: number, x: number, y: number, z: number, tag?: Partial<Tag>): void;
  /** Paint and lower the skin that hair covers. fn gives [share of the colour, depth in cm] for a place on the skin. */ under(fn: (cu: number, rv: number) => [number, number], col: RGB): void;
  /** How much beard grows at a place, 0..1. */ beardAt(x: number, y: number, z: number): number;
  sealDyn(): void; weigh(m: Mesher, x: number, y: number, z: number): void;
}
export interface Tag { eye: number; e: number; s: number; lid: number; lip: number; jaw: number }

export function cageFor(p: HeadP): number[][][] {
  const f = p.fem, ch = p.child, rows: P3[][] = [];
  rows.push(ring(23, 0.01, 0.01, -0.01).map(([x, , z]) => [x, 23, z - 0.9] as P3));
  rows.push(ring(22.35, 4.1, 3.4, -4.6).map(([x, y, z]) => [x, y, z - 0.7] as P3)); rows.push(ring(20.4, 6.55, 7.2, -7.7).map(([x, y, z]) => [x, y, z - 0.3] as P3)); rows.push(ring(17.6, 7.45, 9.15, -9.5));
  FACE.forEach((r, i) => rows.push([...r, ...BACK[i]].map((q) => [...q] as P3))); NECK.forEach((r) => rows.push(r.map((q) => [...q] as P3)));
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const q = rows[r][c]; let [x, y, z] = q; const front = smooth(-1, 6, z);
    // Skull and forehead
    if (r <= 4) { z += front * (p.fore * 0.35 + f * 0.1) * smooth(23, 17, y); y += smooth(13.5, 21, y) * p.foreH; x *= 1 - f * 0.02; }
    // Brow ridge
    const br = bell((y - 13.1) / 2.2) * front * smooth(6.5, 3, x); z += br * (p.brow * 0.35 - f * 0.38 - ch * 0.35);
    // Width of the face, cheekbones, jaw
    const mid = bell((y - 9) / 7), low = smooth(8, 2, y) * smooth(-7, -1, y) * smooth(-6, 0, z);
    x *= 1 + p.wide * 0.05; if (c >= 3) x += (mid * p.cheek * 0.35 * smooth(2.5, 5, x)) * (z > -3 ? 1 : 0); z += bell((y - 9.2) / 2.4) * smooth(2.4, 4.4, x) * smooth(7, 5.6, x) * p.cheek * 0.22;
    x *= 1 + low * (p.jaw * 0.08 - f * 0.06 - ch * 0.07) * smooth(1.2, 4.5, x);
    // Chin
    const cn = smooth(3.6, 1.2, y) * smooth(4, 8, z); x *= 1 + cn * (p.chinW * 0.18 - f * 0.05); z += cn * (p.chinZ * 0.5 - ch * 0.5 - f * 0.06); y -= smooth(4, 0.5, y) * smooth(2.5, 7, z) * p.chinL * 0.7;
    // Nose
    if (c <= 2 && r >= 6 && r <= 11) {
      const nz = [0.25, 0.55, 0.85, 1, 1, 0.55][r - 6], w = [1, 0.8, 0][c]; z += nz * w * (p.noseZ * 0.55 - f * 0.22 - ch * 0.42) + (r === 8 || r === 9 ? w * p.hump * 0.28 : 0) - (r >= 7 && r <= 9 ? w * f * 0.14 : 0) + (r <= 8 ? w * p.bridge * 0.25 : 0);
      if (c >= 1) x *= 1 + (r >= 9 ? p.noseW * 0.16 - f * 0.07 - ch * 0.12 : p.noseW * 0.04); if (r >= 9) y -= (p.noseL * 0.5 - ch * 0.2 - f * 0.12) * (r === 9 ? 0.5 : 1); if (r === 10) y += p.tip * 0.45 * (c === 0 ? 1 : 0.7); if (r === 11 && c < 2) y += p.tip * 0.15;
    } else if (r === 11 || r === 10) y -= (p.noseL * 0.5 - ch * 0.2 - f * 0.12) * smooth(4.5, 2.5, x) * 0.8;
    // Eyes further apart or closer together
    if (r >= 5 && r <= 9 && c >= 2 && c <= 5) x += p.eyeX * 0.2;
    // Mouth
    if (r >= 12 && r <= 15 && c <= 4) { x *= 1 + (p.mouthW * 0.1 - f * 0.05 - ch * 0.12) * (c <= 3 ? 1 : 0.5); if (r === 13 && c < 3) y += (p.lipU * 0.22 + f * 0.05) * (c === 2 ? 0.8 : 1); if (r === 15 && c < 3) y -= (p.lipL * 0.22 + f * 0.05) * (c === 2 ? 0.8 : 1); if (r === 13 || r === 15) z += (r === 13 ? p.lipU : p.lipL) * 0.1 * (c < 3 ? 1 : 0); }
    // Full or hollow cheeks, sagging skin
    const ck = bell((y - 6.2) / 4.2) * bell((x - 4.4) / 2.8) * smooth(0, 4, z); x += ck * (p.fat * 0.75 + ch * 0.3 - p.gaunt * 0.55); z += ck * (p.fat * 0.45 + ch * 0.3 - p.gaunt * 0.5);
    const jl = bell((y - 1.6) / 2.4) * bell((x - 4) / 2.4) * smooth(1, 4, z); y -= jl * (p.sag * 0.55 + p.fat * 0.3); x += jl * (p.sag * 0.25 + p.fat * 0.5); z += jl * p.sag * 0.2;
    if (r === 19 || r === 20) y -= (p.fat * 0.9 + p.sag * 0.35) * smooth(6, 2, x) * smooth(1, 4, z);
    // Neck
    if (r >= 20) { const nk = 1 + p.neck * 0.12 - f * 0.13 - ch * 0.24 + p.fat * 0.06; x *= nk; z = -2 + (z + 2) * nk; } else if (c >= 7 && r >= 13) { const nk = 1 + (p.neck * 0.12 - f * 0.12 - ch * 0.22) * smooth(12, 19, r); x *= nk; z = -2 + (z + 2) * nk; }
    // Children: a big skull over a small face
    if (ch) { if (y < 11.3) y = 11.3 - (11.3 - y) * (1 - 0.13 * ch) * (r >= 20 ? 1 : 1); if (y > 12) y += ch * 0.5 * smooth(12, 20, y); if (r > 5 && c < 7) x *= 1 - 0.02 * ch; }
    q[0] = c === 0 || c === 9 ? 0 : x; q[1] = y; q[2] = z;
  }
  return rows;
}

const cat = (t: number): [number, number, number, number] => { const u = 1 - t, t2 = t * t, t3 = t2 * t; return [(u * u * u) / 6, (3 * t3 - 6 * t2 + 4) / 6, (-3 * t3 + 3 * t2 + 3 * t + 1) / 6, t3 / 6]; };
/** Control points whose smooth surface runs (almost) through the cage. Unlike a surface that hits every point, it has no crease at the columns, which light would show as stripes. */
function control(cage: number[][][]): number[][][] {
  const get = (g: number[][][], r: number, c: number, d: number): number => { let m = 1; r = clamp(r, 0, NR - 1); if (c < 0) { c = -c; m = -1; } else if (c > 9) { c = 18 - c; m = -1; } return g[r][c][d] * (d === 0 ? m : 1); };
  let g = cage.map((r) => r.map((q) => [...q]));
  for (let pass = 0; pass < 2; pass++) g = g.map((r, j) => r.map((q, i) => q.map((v, d) => { const row = (jj: number) => (get(g, jj, i - 1, d) + 4 * get(g, jj, i, d) + get(g, jj, i + 1, d)) / 6; return v + (cage[j][i][d] - (row(j - 1) + 4 * row(j) + row(j + 1)) / 6); })));
  return g;
}
/** Smooth surface through the cage. */
function spline(cage: number[][][], cu: number, rv: number, out: number[]): void {
  const a = Math.abs(cu), sg = cu < 0 ? -1 : 1, c = Math.min(8, Math.floor(a)), r = Math.min(NR - 2, Math.floor(rv)), wc = cat(a - c), wr = cat(rv - r); let x = 0, y = 0, z = 0;
  for (let j = 0; j < 4; j++) { const row = cage[clamp(r - 1 + j, 0, NR - 1)]; for (let i = 0; i < 4; i++) { let k = c - 1 + i, m = 1; if (k < 0) { k = -k; m = -1; } else if (k > 9) { k = 18 - k; m = -1; } const q = row[k], w = wr[j] * wc[i]; x += q[0] * m * w; y += q[1] * w; z += q[2] * w; } }
  out[0] = x * sg; out[1] = y; out[2] = z;
}

const COLS = { low: [2, 2, 4, 4, 2, 1, 1, 1, 2], medium: [2, 3, 5, 5, 2, 2, 1, 2, 2], high: [3, 4, 7, 7, 3, 3, 2, 2, 3] };
const ROWS = { low: [1, 1, 1, 1, 2, 2, 3, 2, 1, 2, 2, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1, 1], medium: [1, 1, 2, 1, 3, 3, 4, 3, 2, 2, 3, 2, 2, 3, 3, 2, 2, 2, 1, 1, 2, 1], high: [1, 2, 2, 2, 4, 3, 5, 4, 3, 3, 4, 3, 3, 4, 4, 3, 3, 3, 2, 2, 2, 1] };
const steps = (n: number[]): number[] => { const o = [0]; n.forEach((k, i) => { for (let j = 1; j <= k; j++) o.push(i + j / k); }); return o; };

const jawBack = (y: number): number => lerp(0.9, -0.5, smooth(2, 7.5, y));
export function buildHead(m: Mesher, p: HeadP, org: P3, k: number, seed: number): HeadBuild {
  const q = m.q, cage = cageFor(p), ctl = control(cage), f = p.fem, ch = p.child, rand = rng(seed), asym = [rand() - 0.5, rand() - 0.5, rand() - 0.5, rand() - 0.5];
  const half = steps(COLS[q]), rv = steps(ROWS[q]), H = half.length - 1, C = H * 2, R = rv.length;
  const cu = Array.from({ length: C }, (_, i) => (i <= H ? half[i] : -half[C - i]));
  const cy = (r: number, c: number) => cage[r][c][1];
  // ---- eyes
  const er = 1.23 * p.eyeS * (1 + f * 0.03 + ch * 0.04), hU = 0.56 * p.eyeS * p.open * (1 + f * 0.1 + ch * 0.12), hL = 0.47 * p.eyeS * (1 + f * 0.05 + ch * 0.1), yi = cy(7, 2) - 0.05, yo = yi + 0.1 + p.eyeTilt * 0.5;
  const ex = cage[7][3][0], ey = (yi + yo) / 2 + 0.12, ez = cage[6][3][2] - 1.36 - f * -0.08, lidR = er + 0.13, eyeW = 1.43 * p.eyeS;
  const yc = (e: number) => lerp(yi, yo, (e + 1) / 2), up = (e: number) => hU * Math.pow(Math.max(0, 1 - e * e), 0.6) * (1 - 0.1 * e), lo = (e: number) => hL * Math.pow(Math.max(0, 1 - e * e), 0.8) * (1 + 0.22 * e);
  const L: Landmarks = { ex, ey, ez, er, browY: 13.12 + p.browY * 0.45 + f * 0.14, mw: cage[14][3][0], my: cage[14][0][1], mz: cage[14][3][2], noseTip: [...cage[10][0]] as P3, chin: [...cage[17][0]] as P3, ear: [cage[8][6][0], 9.9, -0.5], crownY: cage[0][0][1] };
  const mouthW = L.mw, full = [0.34 * (1 + p.lipU * 0.5 + f * 0.12), 0.42 * (1 + p.lipL * 0.5 + f * 0.12)];
  const tmp: number[] = [0, 0, 0], tA: number[] = [0, 0, 0], tB: number[] = [0, 0, 0];

  /** The finished skin, before cutting. side: which edge of a slit (-1 above, 1 below, 0 not on a slit). */
  const surf = (c: number, r: number, side: number, out: number[]): void => {
    const a = Math.abs(c), sg = c < 0 ? -1 : 1; spline(ctl, c, r, out);
    // Lips
    if (r > 13 && r < 15 && a < 3.9) {
      const upper = r < 14 || (r === 14 && side < 0), t = upper ? r - 13 : 15 - r, w = smooth(3.7, 2.9, a), prof = smooth(3.02, 1.6, a);
      spline(ctl, c, upper ? 13 : 15, tA); spline(ctl, c, 14, tB);
      const F = full[upper ? 0 : 1] * prof, b = Math.pow(Math.sin(Math.PI * Math.pow(t, upper ? 0.9 : 0.85) * 0.86), 0.8) * F, nx = (tB[0] / 6) * b, tub = upper ? bell(a / 0.9) * 0.05 * t : -bell((a - 0.9) / 1) * 0.04 * t;
      out[0] = lerp(out[0], lerp(tA[0], tB[0], t) + nx, w); out[1] = lerp(out[1], lerp(tA[1], tB[1], Math.pow(t, 0.95)) - tub, w); out[2] = lerp(out[2], lerp(tA[2], tB[2], t) + b - t * t * 0.12 * prof, w);
    }
    // Eyelids
    if (r > 5 && r < 9 && a > 1.4 && a < 4.6) {
      const e = clamp(a - 3, -1, 1), inX = smooth(1.45, 2, a) * smooth(4.55, 4, a); let y = out[1]; const xi = ex + e * eyeW; out[0] = sg * lerp(Math.abs(out[0]), xi, inX * smooth(1.6, 0.2, Math.abs(r - 7)));
      if (r <= 7 && side <= 0 && r >= 6) { spline(ctl, c, 6, tA); const s = 7 - r, y0 = yc(e) + up(e); y = lerp(y0, tA[1], s); } else if (r >= 7 && r <= 8) { spline(ctl, c, 8, tA); const s = r - 7, y0 = yc(e) - lo(e); y = lerp(y0, tA[1], s); }
      y = lerp(out[1], y, inX); const dx = Math.abs(out[0]) - ex, dy = y - ey, d2 = lidR * lidR - dx * dx - dy * dy; let z = out[2];
      if (d2 > 0) { const zs = ez + Math.sqrt(d2); z = lerp(z, smax(z, zs, 0.16), inX * smooth(0, 0.35, d2)); }
      out[1] = y; out[2] = z;
    }
    let x = Math.abs(out[0]), y = out[1], z = out[2]; const face = smooth(0, 5, z);
    if (face > 0) {
      // Fold of the upper lid, and the skin that hangs over it
      if (a > 1.8 && a < 4.5 && r > 4.6 && r < 7.2) { const e = clamp(a - 3, -1, 1), fy = yc(e) + up(e) + 0.2 + 0.36 * p.crease * (1 - e * e * 0.55) * (1 + f * 0.15), cr = bell((y - fy) / 0.24) * (1 - Math.pow(Math.abs(e), 4)); z -= cr * 0.1 * Math.min(1, p.crease * 1.5); const h = bell((y - fy - 0.42) / 0.55) * smooth(-1.2, 0.1, e + 0.4); z += h * (0.06 + p.hood * 0.16); y -= h * p.hood * 0.2; }
      // Bags under the eyes, tear trough
      { const h = bell((x - ex) / 1.7) * bell((y - (ey - hL - 0.55)) / 0.42); z += h * p.bags * 0.09; const t = bell((x - ex + 0.5) / 2) * bell((y - (ey - hL - 1.1)) / 0.42); z -= t * (0.03 + p.bags * 0.1 + p.age * 0.04); }
      // Nose: wings, nostrils, tip
      const nw = 1 + p.noseW * 0.16 - f * 0.07 - ch * 0.12, ny = L.noseTip[1] - 8, wing = g2((x - 1.32 * nw) / 0.72, (y - 7.72 - ny) / 0.72) * smooth(8.6, 9.4, z); x += wing * 0.26; z += wing * 0.22; y -= wing * smooth(7.7, 7.1, y - ny) * 0.12;
      const gr = g2((x - 2.0 * nw) / 0.42, (y - 7.75 - ny) / 0.85); z -= gr * 0.15; const abv = g2((x - 1.3 * nw) / 0.75, (y - 8.62 - ny) / 0.5); x -= abv * 0.1; z -= abv * 0.12;
      const nos = g2((x - 0.66 * nw) / 0.42, (z - 10.42 - (L.noseTip[2] - 11.4) * 0.6) / 0.62) * smooth(7.75, 7.3, y - ny) * smooth(6.5, 6.9, y - ny); y += nos * 0.42;
      const tp = g2(x / 0.85, (y - 7.85 - ny) / 0.85) * smooth(10, 11, z); z += tp * 0.16; y -= g2(x / 0.8, (y - 7.4 - ny) / 0.55) * smooth(10.2, 10.9, z) * 0.16; { const cr = bell((x - 0.95 * nw - (y - ny - 7.4) * 0.12) / 0.3) * bell((y - 7.75 - ny) / 0.75) * smooth(9.6, 10.2, z); z -= cr * 0.07; }
      // Philtrum
      const ph = bell(x / 0.34) * bell((y - 6.2) / 0.85), rg = bell((x - 0.52) / 0.3) * bell((y - 6.0) / 0.85); z += rg * 0.07 - ph * 0.08;
      // Smile fold, corner of the mouth
      const nl = 1.95 * nw + (7.9 - y) * 0.42, fold = bell((x - nl) / 0.55) * smooth(8.4, 7.2, y) * smooth(3.2, 4.6, y); z -= fold * (0.05 + p.age * 0.16 + p.sag * 0.08); z += bell((x - nl - 0.7) / 0.8) * smooth(8.6, 7, y) * smooth(3.6, 5, y) * (p.age * 0.1 + p.fat * 0.12 + ch * 0.1);
      const cor = g2((x - mouthW - 0.18) / 0.55, (y - L.my + 0.08) / 0.6); z -= cor * 0.16; const mar = bell((x - mouthW - 0.35 - (L.my - y) * 0.12) / 0.4) * smooth(4.4, 3.6, y) * smooth(1.4, 2.6, y); z -= mar * p.age * 0.13;
      // Under the lower lip, chin
      const su = g2(x / 1.7, (y - 3.05) / 0.6); z -= su * 0.1; const bo = g2(x / (1.5 + p.chinW * 0.4), (y - 1.7) / 1.3); z += bo * 0.1;
      // Forehead: two soft bumps, frown lines with age
      z += g2((x - 2.6) / 2.6, (y - 16.6) / 2.2) * 0.12; const gl = bell((x - 0.5) / 0.22) * bell((y - 13.4) / 1.1); z -= gl * p.age * 0.07; if (p.age > 0.45 && y > 14.2 && y < 18.6) z += Math.sin((y - 14.2 + x * x * 0.03) * 5.2) * 0.045 * (p.age - 0.45) * bell((y - 16.4) / 2.4) * smooth(5, 3, x);
      z -= g2((x - 6.3) / 1.7, (y - 14) / 2.3) * (0.12 + p.gaunt * 0.25);
    }
    // Back edge of the jaw, from the ear down to its corner
    { const d = jawBack(y) - z, k2 = smooth(-0.6, 1.1, d) * smooth(6.5, 3, d) * smooth(-0.8, 1.8, y) * smooth(8.2, 5.8, y); x -= k2 * 0.5 * (1 - ch * 0.6) * (1 - p.fat * 0.4); }
    // Neck: two tendons and the throat
    if (y < 1 && z > -3) { const t = smooth(0.5, -2, y); const sc = bell((x - lerp(4.6, 1.3, smooth(0.5, -8, y))) / 0.95) * t; z += sc * 0.2 * (1 + p.gaunt * 0.8 + p.age * 0.3); z += g2(x / 0.8, (y + 2.7) / 1.1) * (1 - f) * (1 - ch) * 0.4; z -= g2(x / 1.4, (y + 8) / 1.6) * 0.3; }
    // Nobody is perfectly symmetric
    if (a < 6) { y += sg * asym[0] * 0.09 * bell((y - 13) / 3) + sg * asym[1] * 0.08 * bell((y - 4.7) / 2.4); x += sg * asym[2] * 0.06 * bell((y - 8) / 3); }
    out[0] = x * sg; out[1] = y; out[2] = z;
  };

  // ---- colour
  const skin = hex(p.skin), lipC = mix(hex(p.lip), hex(p.skin), (1 - p.fem) * 0.42), dark = (skin[0] + skin[1] + skin[2]) / 3 < 0.42, red = mix(skin, [skin[0] * 1.02, skin[1] * 0.62, skin[2] * 0.58], 1), stub = hex(p.stubbleC), fr = rng(seed + 5);
  const beardAt = (x: number, y: number, z: number): number => { x = Math.abs(x); const cheekLine = lerp(5.2, 10.5, smooth(7.5, 2, z)); const jawA = smooth(cheekLine + 1.6, cheekLine - 1.6, y) * smooth(-2.4, 1.6, z) * smooth(-4.2, -1.6, y); const mou = smooth(7.2, 6.2, y + bell(x / 0.5) * 0.35) * smooth(5.2, 5.7, y) * smooth(3.5, 1.7, x) * smooth(7.5, 9, z) * 0.85; const lipHole = 1 - smooth(1.12, 0.92, Math.hypot(x / (mouthW * 0.98), (y - 4.75) / 1.05)); return Math.max(mou, jawA * smooth(5.8, 5.2, y + (x < 2.6 ? 0 : -9)) * (x < mouthW + 0.4 ? smooth(4.6, 3.9, y + smooth(1.6, 2.8, x) * -2.2) : 1)) * lipHole; };
  const paint = (x0: number, y: number, z: number, r: number, c: number, side: number): void => {
    const x = Math.abs(x0), a = Math.abs(c); let col = skin, ao = 1, rough = 0.62; const face = smooth(1, 5, z);
    const blush = g2((x - 4.3) / 2.6, (y - 8.3) / 2.2) * face * 0.17 * p.blush + g2(x / 1.6, (y - 8) / 1.3) * smooth(9.6, 10.6, z) * 0.26 + g2(x / 1.6, (y - 1.6) / 1.4) * face * 0.1; col = mix(col, red, blush * (dark ? 0.5 : 1));
    col = mix(col, mul(skin, dark ? 0.72 : 0.8), g2((x - ex) / 1.9, (y - ey) / 1.45) * (0.32 + p.bags * 0.2)); // sockets
    { const u = bell((x - ex + 0.2) / 1.6) * bell((y - (ey - hL - 0.75)) / 0.75) * p.bags; col = mix(col, mix(mul(skin, 0.7), [0.38, 0.27, 0.36], 0.35), u * 0.65); }
    if (p.stubble) { const b = beardAt(x, y, z); col = mix(col, mix(skin, stub, 0.62), b * p.stubble * 0.62); rough += b * 0.1; }
    if (p.freckle && face > 0.2 && y > 5 && y < 15 && fr() < 0.35) col = mix(col, mul(skin, 0.74), p.freckle * 0.13 * bell((y - 9.6) / 4));
    if (p.age > 0.6) col = mix(col, mul(red, 0.93), (p.age - 0.6) * 0.35 * g2(x / 6, (y - 8.5) / 3) * (0.5 + 0.5 * Math.sin(x * 3.1 + y * 2.3)));
    { const t = (x - 1.35) / 4.2, by = L.browY + curve([[0, -0.28], [0.35, 0.06 + p.browArch * 0.1], [0.66, 0.2 + p.browArch * 0.24], [1, -0.3]], clamp(t)); col = mix(col, hex(p.browC), bell((y - by) / 0.62) * smooth(-0.08, 0.1, t) * smooth(1.04, 0.75, t) * face * 0.42 * Math.min(1.1, p.browW)); }
    // Lips
    if (r > 12.93 && r < 15.07 && a < 3.05) { const t = r < 14 ? r - 13 : 15 - r, w = smooth(-0.07, 0.16, t + (side ? 0.2 : 0)) * smooth(3.05, 2.8, a); col = mix(col, r <= 14 && side <= 0 ? mul(lipC, 0.9) : lipC, w); rough = lerp(rough, 0.36 - p.makeup * 0.08, w); ao *= 1 - 0.38 * smooth(0.6, 1, t) * w; }
    ao *= 1 - 0.35 * g2((x - mouthW - 0.1) / 0.5, (y - L.my + 0.05) / 0.35);
    // Eyes: lash line, fold, inner corner
    if (r > 5.6 && r < 8.2 && a > 1.85 && a < 4.2) { const e = clamp(a - 3, -1, 1), on = 1 - Math.pow(Math.abs(e), 6), my = r <= 7 && side <= 0 ? yc(e) + up(e) : yc(e) - lo(e), d = Math.abs(y - my), upr = r <= 7 && side <= 0; col = mix(col, [0.13, 0.08, 0.06], bell(d / (upr ? 0.17 : 0.09)) * on * (upr ? 0.55 + 0.35 * p.lash : 0.22 + p.lash * 0.14)); if (upr) { const fy = my + 0.2 + 0.36 * p.crease * (1 - e * e * 0.55); ao *= 1 - 0.42 * bell((y - fy) / 0.24) * on * Math.min(1, p.crease * 1.6); if (p.makeup) col = mix(col, [0.3, 0.2, 0.19], smooth(fy + 0.25, my, y) * p.makeup * 0.55 * on); } }
    col = mix(col, mul(red, 0.86), g2((x - 1.7) / 0.35, (y - yi) / 0.35) * face * 0.5);
    // Shade that belongs to the shape
    const ny = L.noseTip[1] - 8; ao *= 1 - 0.3 * g2((x - 2.05) / 0.5, (y - 7.6 - ny) / 0.9) * face; ao *= 1 - 0.36 * g2(x / 1.7, (y - 6.85 - ny) / 0.55) * smooth(9, 9.8, z); ao *= 1 - 0.2 * g2(x / 1.9, (y - 3.1) / 0.6) * face; ao *= 1 - 0.18 * g2((x - 1.5) / 1, (y - 11.9) / 1.3) * face;
    if (y < 1.2) ao *= 1 - 0.46 * smooth(1.2, -0.4, y) * smooth(-7.5, 0.5, y) * smooth(-4, 3, z); if (z < 0 && y < 8) ao *= 1 - 0.15 * smooth(8, 3, y);
    { const d = jawBack(y) - z; ao *= 1 - 0.26 * smooth(-0.3, 1.2, d) * smooth(5, 1.6, d) * smooth(-1.5, 1.5, y) * smooth(8, 5.5, y); }
    m.pen(K.skin, col, rough, smooth(4, 7, z) * 0.6 + 0.4); m.ao = ao; m.mat[m.n * 4 + 3] = 0;
  };
  const flush = (x: number, y: number, z: number): number => clamp(g2((Math.abs(x) - 4.2) / 3, (y - 8) / 3) * smooth(1, 5, z) + g2(x / 2, (y - 8) / 1.6) * 0.8 + smooth(6.6, 7.4, Math.abs(x)) * 0.8);

  // ---- moving vertices
  const dyn0 = m.n, tri0 = m.ni, tags: (Tag & { i: number; x: number; y: number; z: number })[] = [];
  const weigh = (mm: Mesher, x: number, y: number, z: number): void => { const t = y + Math.min(0, z + 1) * 0.5 * 1 + 0, h = smooth(-4.8, 0.2, t + Math.max(0, z - 3) * 0.05), c = smooth(-3.5, -8.8, y); mm.w(B.head, h); mm.w(B.neck, (1 - h) * (1 - c * 0.75)); mm.w(B.chest, (1 - h) * c * 0.75); };
  const put = (x: number, y: number, z: number): P3 => [org[0] + x * k, org[1] + y * k, org[2] + z * k];
  const follow = (i: number, x: number, y: number, z: number, t: Partial<Tag> = {}): void => { tags.push({ i: i - dyn0, x, y, z, eye: 0, e: 0, s: 0, lid: 0, lip: 0, jaw: -1, ...t }); };
  const add = (x: number, y: number, z: number, u: number, v: number, t: Partial<Tag> = {}): number => { weigh(m, x, y, z); const [X, Y, Z] = put(x, y, z), i = m.v(X, Y, Z, u, v); m.mat[i * 4 + 3] = m.kind === K.skin ? flush(x, y, z) * 255 : 0; follow(i, x, y, z, t); return i; };

  // ---- the skin grid with its three holes
  const dense = new Float32Array(C * R * 3), upId = new Int32Array(C * R), loId = new Int32Array(C * R);
  const eyeRow = rv.indexOf(7), mouthRow = rv.indexOf(14), openEye = (c: number) => Math.abs(c) > 2.001 && Math.abs(c) < 3.999, openMouth = (c: number) => Math.abs(c) < 2.999;
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const c = cu[i], r = rv[j], hole = (j === eyeRow && openEye(c)) || (j === mouthRow && openMouth(c)), a = Math.abs(c);
    for (let s = hole ? -1 : 0; s <= 1; s += 2) {
      surf(c, r, s, tmp); const [x, y, z] = tmp; if (s <= 0) dense.set(tmp, (j * C + i) * 3); else for (let d = 0; d < 3; d++) dense[(j * C + i) * 3 + d] = (dense[(j * C + i) * 3 + d] + tmp[d]) / 2;
      paint(x, y, z, r, c, s); const upper = s < 0 || (s === 0 && r < 7), t: Partial<Tag> = {};
      if (a > 1.999 && a < 4.001 && r > 5 && r < 9) { t.eye = c < 0 ? -1 : 1; t.e = a - 3; t.s = Math.abs(r - 7); t.lid = r === 7 && !hole ? 0 : upper ? 1 : -1; }
      if (r > 11 && r < 17 && a < 3.6) t.lip = r === 14 && !hole ? 0 : s < 0 || (s === 0 && r < 14) ? 1 : -1;
      const id = add(x, y, z, (Math.abs(c) === 9 ? Math.PI : Math.atan2(x, z + 1)) * 0.075, (y - z * 0.8 * smooth(2.6, 0.2, y)) * 0.01, t); if (s <= 0) upId[j * C + i] = id; if (s >= 0) loId[j * C + i] = id;
      if (!hole) { upId[j * C + i] = loId[j * C + i] = id; break; }
    }
  }
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < C; i++) { const n = (i + 1) % C, a = loId[j * C + i], b = loId[j * C + n], c = upId[(j + 1) * C + i], d = upId[(j + 1) * C + n]; if (cu[i] < 0 || cu[i] === 9) { // same direction on each side: a zigzag shows as stripes in the light
      m.tri(a, c, b); m.tri(b, c, d); } else { m.tri(a, c, d); m.tri(a, d, b); } }

  // ---- inside of the lids: a wet pink edge that goes back behind the eyeball
  const loopOf = (row: number, open: (c: number) => boolean, sel: (c: number) => boolean): { u: number[]; l: number[] } => { const o = Array.from({ length: C }, (_, i) => i).filter((i) => open(cu[i]) && sel(cu[i])).sort((x, y) => cu[x] - cu[y]); return { u: o.map((i) => i), l: o.map((i) => i) }; };
  for (const sd of [1, -1]) {
    const cols = loopOf(eyeRow, openEye, (c) => c * sd > 0).u, first = cols[0] - 1 < 0 ? C - 1 : cols[0] - 1, last = (cols[cols.length - 1] + 1) % C, loop = [first, ...cols, last], n = loop.length, rowsS = 3;
    for (const s of [-1, 1]) {
      const base = m.n;
      for (let j = 0; j < rowsS; j++) for (let i = 0; i < n; i++) {
        const c = cu[loop[i]], e = Math.abs(c) - 3; surf(c, 7, s, tmp); let [x, y, z] = tmp; const X = Math.abs(x);
        if (j > 0) { const dx = X - ex, dy = y - ey, d = Math.sqrt(dx * dx + dy * dy + (z - ez) ** 2), rr = (j === 1 ? er + 0.02 : er - 0.12) / d; const lim = er * (j === 1 ? 0.93 : 0.86), qx = clamp(dx * rr, -lim, lim), qy = dy * rr + (j === 2 ? -s * 0.1 : 0), R2 = j === 1 ? er + 0.02 : er - 0.14; x = (ex + qx) * sd; y = ey + qy; z = ez + Math.sqrt(Math.max(0.02, R2 * R2 - qx * qx - qy * qy)); }
        m.pen(K.wet, j === 0 ? mix(skin, [0.4, 0.2, 0.16], 0.45) : j === 1 ? mix(mul(red, 0.8), [0.6, 0.38, 0.33], 0.5) : [0.45, 0.2, 0.17], 0.3); m.ao = j === 2 ? 0.5 : 0.8;
        add(x, y, z, 0, 0, { eye: sd, e, s: 0, lid: Math.abs(e) > 0.999 ? 0 : -s });
      }
      m.faces(base, rowsS, n, false, sd * s < 0);
    }
    // Upper lashes: a dark, thin fan along the edge
    if (q !== 'low' || p.lash > 0.5) {
      const base = m.n, nl = pickQ(q, 7, 9, 13), len = 0.24 + p.lash * 0.34;
      for (let j = 0; j < 2; j++) for (let i = 0; i < nl; i++) { const e = lerp(-0.86, 1.0, i / (nl - 1)), c = (3 + e) * sd; surf(c, 7, -1, tmp); const [x, y, z] = tmp, l = j * len * (0.35 + 0.65 * smooth(-0.9, 0.5, e)); m.pen(K.hair, [0.09, 0.06, 0.05], 0.6); m.ao = j ? 0.22 : 0.49; add(x + sd * l * (0.12 + 0.55 * Math.max(0, e)), y + l * 0.42 - 0.01, z + l * (0.8 - Math.max(0, e) * 0.35) + 0.015, i * 0.002, 40, { eye: sd, e: clamp(e, -0.99, 0.99), s: 0, lid: 1 }); }
      m.faces(base, 2, nl, false, sd > 0); m.behind(base, 2, nl, sd > 0);
    }
  }

  // ---- inside of the mouth
  {
    const cols = loopOf(mouthRow, openMouth, () => true).u, loop = [cols[0] - 1 < 0 ? C - 1 : cols[0] - 1, ...cols, (cols[cols.length - 1] + 1) % C], n = loop.length;
    for (const s of [-1, 1]) {
      const base = m.n, rowsM = 5;
      for (let j = 0; j < rowsM; j++) for (let i = 0; i < n; i++) {
        const c = cu[loop[i]]; surf(c, 14, s, tmp); let [x, y, z] = tmp; const w = 1 - Math.pow(Math.min(1, Math.abs(c) / 3), 3);
        y += -s * [0, 0.07, 0.3, 0.9, 0.5][j] * w; z -= [0, 0.22, 0.5, 1.4, 4.6][j] * (0.35 + 0.65 * w); x *= [1, 0.99, 0.97, 0.93, 0.6][j]; if (j === 4) y = L.my - 1; // both halves meet at the throat, so nobody can look through the head
       
        m.pen(K.wet, j < 2 ? mul(lipC, 0.72) : j === 2 ? [0.36, 0.13, 0.12] : [0.16, 0.05, 0.05], 0.3); m.ao = [0.62, 0.5, 0.35, 0.16, 0.05][j]; add(x, y, z, 0, 0, { lip: j === 4 || Math.abs(c) > 2.999 ? 0 : -s, jaw: j === 4 ? 0.5 : s > 0 ? (Math.abs(c) > 2.999 ? 0.5 : 1) : 0 });
      }
      m.faces(base, rowsM, n, false, s < 0);
    }
    // Teeth and tongue
    const tw = Math.min(2.55, mouthW * 0.98), tz = cage[14][0][2] - 0.62, nt = pickQ(q, 7, 11, 15), shade = mix([0.86, 0.8, 0.7], [0.72, 0.62, 0.46], clamp(p.age * 0.7));
    for (const s of [1, -1]) { const base = m.n; for (let j = 0; j < 3; j++) for (let i = 0; i < nt; i++) { const t = (i / (nt - 1)) * 2 - 1, x = t * tw, z = tz - Math.pow(Math.abs(t), 2.1) * 2.5 - (s < 0 ? 0.22 : 0) - (j === 0 ? 0.12 : 0), y = L.my + (s > 0 ? [0.95, 0.35, -0.16][j] + t * t * 0.1 : [-1.0, -0.5, -0.12][j] - t * t * 0.05); m.pen(K.teeth, j === 0 ? [0.62, 0.3, 0.28] : shade, 0.25); m.ao = [0.35, 0.72, 0.86][j] * (1 - 0.65 * t * t); add(x, y, z, ((t + 1) * (s > 0 ? 5 : 6)), y * 0.01, { lip: 0, jaw: s > 0 ? 0 : 1 }); } m.faces(base, 3, nt, false, s > 0); }
    const base = m.n; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const t = i / 2 - 1; m.pen(K.wet, [0.62, 0.27, 0.26], 0.35); m.ao = 0.55 - j * 0.12; add(t * 1.55 * (1 - 0.35 * bell((j - 0) / 1.2) * 0.8), L.my - 0.62 + [-0.12, 0.12, 0.1, -0.1][j] - t * t * 0.3, tz - 0.5 - j * 1.0, 0, 0, { jaw: 0.8 }); } m.faces(base, 4, 5, false);
  }

  // ---- helper for hair, brows and accessories
  const colIdx = (c: number): [number, number, number] => { const s = c < 0; let a = Math.abs(c); if (a > 9) a = 18 - a; let i = 0; while (i < H - 1 && half[i + 1] < a) i++; const t = (a - half[i]) / (half[i + 1] - half[i]), i0 = s ? (C - i) % C : i, i1 = s ? C - i - 1 : i + 1; return [i0, i1, clamp(t)]; };
  const nrm = new Float32Array(C * R * 3);
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const a = j * C + ((i + 1) % C), b = j * C + ((i + C - 1) % C), c = Math.min(R - 1, j + 1) * C + i, d = Math.max(0, j - 1) * C + i, ux = dense[a * 3] - dense[b * 3], uy = dense[a * 3 + 1] - dense[b * 3 + 1], uz = dense[a * 3 + 2] - dense[b * 3 + 2], vx = dense[c * 3] - dense[d * 3], vy = dense[c * 3 + 1] - dense[d * 3 + 1], vz = dense[c * 3 + 2] - dense[d * 3 + 2]; let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; if (j === 0) { x = 0; y = 1; z = 0; } const l = Math.hypot(x, y, z) || 1; nrm.set([x / l, y / l, z / l], (j * C + i) * 3); }
  const at = (c: number, r: number, off: number, out: number[]): number[] => {
    if (c > 9) c -= 18; else if (c < -9) c += 18; const [i0, i1, t] = colIdx(c); r = clamp(r, 0, 22); let j = 0; while (j < R - 2 && rv[j + 1] < r) j++; const u = clamp((r - rv[j]) / (rv[j + 1] - rv[j])); let nx = 0, ny = 0, nz = 0; out[0] = out[1] = out[2] = 0;
    for (let n = 0; n < 4; n++) { const o = ((n > 1 ? j + 1 : j) * C + (n % 2 ? i1 : i0)) * 3, w = (n > 1 ? u : 1 - u) * (n % 2 ? t : 1 - t); out[0] += dense[o] * w; out[1] += dense[o + 1] * w; out[2] += dense[o + 2] * w; nx += nrm[o] * w; ny += nrm[o + 1] * w; nz += nrm[o + 2] * w; }
    const l = Math.hypot(nx, ny, nz) || 1; out[3] = nx / l; out[4] = ny / l; out[5] = nz / l; out[0] += out[3] * off; out[1] += out[4] * off; out[2] += out[5] * off; return out;
  };

  // ---- eyebrows
  {
    const bc = mix(hex(p.browC), hex(p.skin), 0.16), nb = pickQ(q, 7, 10, 15), nr = pickQ(q, 3, 4, 5);
    for (const sd of [1, -1]) {
      const base = m.n;
      for (let j = 0; j < nr; j++) for (let i = 0; i < nb; i++) {
        const t = i / (nb - 1), v = (j / (nr - 1)) * 2 - 1, X = lerp(1.35 + p.browIn * -0.4, 5.55, t), Yc = L.browY + curve([[0, -0.28], [0.35, 0.06 + p.browArch * 0.1], [0.66, 0.2 + p.browArch * 0.24], [1, -0.3 + p.browArch * 0.04]], t) + asym[3] * sd * 0.16, wd = p.browW * curve([[0, 0.32], [0.14, 0.4], [0.55, 0.31], [1, 0.07]], t);
        const Y = Yc - v * wd + (1 - t) * 0.03, c = curve([[0, 0], [0.75, 1], [1.8, 2], [3.3, 3], [4.9, 4], [6.2, 5]], X); let r = 5; for (let it = 0; it < 5; it++) { at(c * sd, r, 0, tmp); r += clamp((tmp[1] - Y) * 0.72, -0.8, 0.8); r = clamp(r, 3.2, 6.2); }
        at(c * sd, r, 0.03 + (1 - v * v) * 0.13 * p.browW * (0.5 + bell((t - 0.3) / 0.9)), tmp); m.pen(K.hair, bc, 0.7); m.ao = 0.5 * clamp((1 - Math.pow(Math.abs(v), 2.4)) * smooth(-0.1, 0.12, t) * smooth(1.06, 0.8, t) * 1.05 + 0.02); m.ao = Math.min(0.49, m.ao);
        add(tmp[0], tmp[1], tmp[2], (tmp[0] * sd + v * 0.24) * 0.0075, 60 + sd, {});
      }
      m.faces(base, nr, nb, false, sd > 0);
    }
  }

  const chIdx: Uint16Array[] = [], chD: Float32Array[] = []; const lids: number[] = [], lidE: number[] = [];
  const hb: HeadBuild = { k, L, p, dyn0, dyn1: 0, tri0, tri1: 0, chIdx, chD, under: (fn, col) => {
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { const [paintK, sink] = fn(cu[i], rv[j]); if (paintK <= 0) continue; const v = upId[j * C + i], o = (j * C + i) * 3; for (let d = 0; d < 3; d++) { m.pos[v * 3 + d] -= nrm[o + d] * sink * k; m.col[v * 4 + d] = lerp(m.col[v * 4 + d], clamp(col[d]) * 255, paintK); } m.mat[v * 4 + 3] *= 1 - paintK; if (sink > 0.7) m.hidden.add(v); }
  }, lidIdx: new Uint16Array(0), lidEye: new Float32Array(0), beardAt, at, put, org, follow, weigh, sealDyn: () => {
    hb.dyn1 = m.n; hb.tri1 = m.ni; const I: number[][] = Array.from({ length: NCH }, () => []), D: number[][] = Array.from({ length: NCH }, () => []);
    const mb = L.browY;
    for (const v of tags) {
      const put2 = (c: number, x: number, y: number, z: number): void => { if (x * x + y * y + z * z < 3e-5) return; I[c].push(v.i); D[c].push(x * k, y * k, z * k); };
      const { x, y, z } = v, ax = Math.abs(x), wide = ax / mouthW, inside = clamp(1 - Math.pow(Math.min(1, wide), 3.2));
      // Jaw: everything under a line from the mouth to the ear
      const line = lerp(6.8, L.my, smooth(0, 8.5, z)); let J = v.jaw >= 0 ? v.jaw : smooth(line + 1.5, line - 1.7, y) * smooth(-3.4, 0.6, z + Math.max(0, y) * 0.12) * smooth(-7, -0.4, y - Math.max(0, z - 5) * 0.8);
      if (v.jaw < 0 && v.lip) { const near = smooth(3.0, 0.3, Math.abs(y - L.my)) * inside; J = lerp(J, v.lip > 0 ? 0 : 1, near); }
      if (J > 0.004) { const an = 0.36 * J, py = y - 8.6, pz = z - 0.6, cs = Math.cos(an), sn = Math.sin(an); put2(CH.jaw, 0, py * cs - pz * sn - py, py * sn + pz * cs - pz); put2(CH.jawSide, 0.5 * J, 0, 0); put2(CH.jawFwd, 0, -0.05 * J, 0.42 * J); }
      // Lips as a whole. qU and qL fade from the lip into the skin around it
      const lipR = v.jaw < 0 || v.lip !== 0 ? 1 : 0, dyL = y - L.my, lipUp = v.lip > 0 ? smooth(2.7, 0.7, dyL) : v.lip < 0 ? 0 : smooth(2.6, 0.6, Math.abs(dyL)) * 0.5, lipLo = v.lip < 0 ? smooth(2.7, 0.9, -dyL) : v.lip > 0 ? 0 : smooth(2.6, 0.6, Math.abs(dyL)) * 0.5, lipAll = Math.max(lipUp, lipLo) * lipR, front = smooth(4, 7.5, z);
      if (v.jaw < 0 || v.lip) {
        const band = bell(dyL / 3.2) * front; // pucker, funnel, press
        const near = bell((ax - 0) / 4.6) * band; put2(CH.pucker, -x * 0.34 * band * smooth(4.6, 2.2, ax), dyL * -0.12 * near, near * 0.62 * smooth(3.2, 1.2, ax) + 0.1 * near);
        put2(CH.funnel, -x * 0.2 * band * smooth(4.6, 2.2, ax), (v.lip > 0 ? 0.26 : v.lip < 0 ? -0.3 : 0) * inside * lipAll, 0.42 * near * smooth(3.2, 1.2, ax));
        put2(CH.press, 0, -dyL * 0.5 * smooth(1.35, 0.75, Math.abs(dyL)) * lipAll * (wide < 1.05 ? 1 : 0), -0.2 * smooth(1.2, 0.3, Math.abs(dyL)) * lipAll + 0.1 * bell((Math.abs(dyL) - 1.5) / 0.8) * front * smooth(3.4, 2, ax));
        put2(CH.lowerDown, x * 0.03 * lipLo, -0.52 * lipLo * bell((ax - 0.5) / 2.6) * smooth(1.05, 0.7, wide), 0.05 * lipLo * inside);
        put2(CH.tuck, 0, 0.34 * lipLo * inside * smooth(1.5, 0.4, -dyL), -0.34 * lipLo * inside * smooth(1.4, 0.3, -dyL));
        const cb = g2(x / 1.9, (y - 1.9) / 1.7) * front; put2(CH.chinUp, 0, 0.3 * lipLo * inside * smooth(2, 0.4, -dyL) + 0.34 * cb + (v.lip > 0 ? 0.1 * inside * lipUp : 0), 0.2 * lipLo * inside * smooth(1.6, 0.4, -dyL) + 0.1 * cb);
      }
      put2(CH.throat, 0, 0.75 * g2(x / 1.3, (y + 2.7) / 1.8) * smooth(0, 3, z), 0.05 * g2(x / 1.3, (y + 2) / 1.6) * smooth(0, 3, z));
      put2(CH.browCrease, bell((ax - 0.32) / 0.34) * bell((y - mb) / 1.5) * (x < 0 ? 1 : -1) * 0.06 * front, 0, (-0.2 * bell((ax - 0.62) / 0.3) + 0.1 * bell(ax / 0.42)) * bell((y - mb + 0.1) / 1.35) * front);
      const ripple = (ph: number) => Math.sin((y - mb - 0.9 + x * x * 0.035) * 6.2 + ph) * 0.06 * bell((y - mb - 2.7) / 2.3) * front;
      // One side at a time
      for (let si = 0; si < 2; si++) {
        const sg = si === 0 ? 1 : -1, X = x * sg, sw = smooth(-0.9, 0.9, X); if (sw <= 0) continue; const c = (n: number) => n + si;
        const bUp = g2((X - 1.4) / 3.0, (y - mb + 0.1) / 2.5) * front * sw, bOut = g2((X - 4.5) / 2.7, (y - mb) / 2.5) * front * sw, notLid = v.lid ? smooth(0.15, 1, v.s) : 1;
        put2(c(CH.browIn), sg * -0.02 * bUp, 0.72 * bUp * notLid, ripple(0) * smooth(4.2, 1.4, X) * sw);
        put2(c(CH.browOut), 0, 0.68 * bOut * notLid, ripple(0.6) * smooth(1, 3.4, X) * sw);
        const bl = g2((X - 1.9) / 3.0, (y - mb) / 2.1) * front * sw, bi = g2((X - 1.7) / 2.0, (y - mb) / 1.9) * front * sw; put2(c(CH.browLow), sg * -0.36 * bi * notLid, (-0.56 * bl - 0.06 * bOut) * notLid, 0.14 * bi * notLid);
        // Lids. The upper lid travels down to the lower lid along the eyeball
        if (v.lid && v.eye === sg) {
          const e = v.e, on = Math.max(0, 1 - Math.pow(Math.abs(e), 5)), kU = v.lid > 0 ? Math.pow(Math.max(0, 1 - v.s), 1.1) : 0, kL = v.lid < 0 ? Math.max(0, 1 - v.s) : 0, gap = up(e) + lo(e);
          put2(c(CH.blink), 0, -(gap - 0.05) * 0.93 * kU + gap * 0.07 * kL, 0); put2(c(CH.lidUp), 0, 0.27 * kU * on * (1 - 0.15 * e), 0); put2(c(CH.squint), 0, 0.24 * kL * on * (1 + 0.2 * e) - 0.07 * kU * on, 0.02 * kL);
        }
        const ckb = g2((X - 4.0) / 2.9, (y - 8.5) / 2.5) * front * sw, under = g2((X - ex) / 2.2, (y - (ey - hL - 0.7)) / 0.95) * front * sw * (v.lid < 0 ? smooth(0, 0.8, v.s) : 1); put2(c(CH.cheekUp), sg * 0.1 * ckb, 0.42 * ckb * notLid + 0.2 * under, 0.32 * ckb * notLid + 0.1 * under + Math.sin((y - ey) * 5 + X * 1.2) * 0.05 * g2((X - 5.7) / 0.9, (y - ey) / 1.6) * front);
        // Nose
        const al = g2((X - 1.25) / 1.4, (y - L.noseTip[1] + 0.2) / 1.5) * smooth(7.5, 9, z) * sw; put2(c(CH.noseUp), sg * 0.08 * al, 0.4 * al - 0.16 * bi * notLid + 0.12 * lipUp * g2((X - 1) / 2.2, 0), 0.04 * al + Math.sin(y * 7) * 0.05 * g2(X / 1.4, (y - 10.9) / 1.3) * front); put2(c(CH.flare), sg * 0.2 * g2((X - 1.4) / 0.9, (y - L.noseTip[1] + 0.3) / 0.9) * smooth(8, 9, z), 0.04 * al, 0);
        // Smile fold used by several movements
        const nl = 2.0 + (7.9 - y) * 0.42, foldEnv = smooth(8.7, 7.3, y) * smooth(3.3, 4.9, y) * front * (X > 0 ? 1 : 0), fold = (-0.15 * bell((X - nl) / 0.5) + 0.12 * bell((X - nl - 0.75) / 0.8)) * foldEnv;
        put2(c(CH.lipUp), 0, 0.4 * lipUp * bell((X - 1.1) / 2.2) * sw * smooth(1.1, 0.75, wide), 0.06 * lipUp * bell((X - 1.1) / 2.2) + fold * 0.8);
        if (v.jaw < 0 || v.lip) {
          const cw = g2((X - mouthW) / 2.7, dyL / 2.7) * front * sw, st = lipAll * clamp(X / mouthW, 0, 1) * smooth(mouthW * 1.6, mouthW * 0.9, X) * sw, mid = lipAll * inside * sw;
          const corner = Math.max(cw, st * 0.92);
          put2(c(CH.smile), sg * 0.62 * corner, 0.66 * Math.max(cw, st * clamp(X / mouthW) * 0.9) + 0.3 * ckb + 0.05 * mid, -0.42 * corner - 0.12 * mid + 0.3 * ckb + fold);
          put2(c(CH.frown), sg * 0.06 * corner, -0.62 * Math.max(cw, st * clamp(X / mouthW) ** 2) + 0.04 * mid, -0.08 * corner + 0.14 * bell((X - mouthW - 0.55) / 0.6) * smooth(4.4, 3.4, y) * smooth(1.6, 2.8, y) * front);
          put2(c(CH.stretch), sg * 0.62 * corner, -0.16 * cw + (v.lip > 0 ? -0.06 : v.lip < 0 ? 0.03 : 0) * mid, -0.34 * corner - 0.1 * mid); put2(c(CH.dimple), sg * 0.22 * corner, 0.05 * cw, -0.36 * g2((X - mouthW - 0.2) / 1, dyL / 1) * front);
        }
      }
      if (v.lid) { lids.push(v.i); lidE.push(org[0] + ex * k * v.eye, org[1] + ey * k, org[2] + ez * k, (er + (m.kind >= 0 ? 0.035 : 0)) * k); }
    }
    for (let c = 0; c < NCH; c++) { chIdx.push(Uint16Array.from(I[c])); chD.push(Float32Array.from(D[c])); } hb.lidIdx = Uint16Array.from(lids); hb.lidEye = Float32Array.from(lidE);
  } };

  return hb;
}

/** Parts of the head that do not move with the face: eyeballs and ears. */
export function buildHeadRest(m: Mesher, h: HeadBuild, ears = true): void {
  const { L, p, put } = h, q = m.q;
  // Eyeballs: the front half, with a small bulge for the cornea
  const nr = pickQ(q, 4, 5, 7), ns = pickQ(q, 10, 14, 18), eyeC = hex(p.eye);
  for (const sd of [1, -1]) {
    const bone = sd > 0 ? B.eyeL : B.eyeR, base = m.n; m.pen(K.eye, eyeC, 0.1); m.w(bone, 1); { const [x, y, z] = put(L.ex * sd, L.ey, L.ez + L.er * 1.035); m.v(x, y, z, 0, 0); }
    for (let j = 1; j <= nr; j++) for (let i = 0; i < ns; i++) { const t = j / nr, th = t * 1.42, an = (i / ns) * Math.PI * 2, r = L.er * (1 + 0.035 * smooth(0.55, 0.3, th)), sx = Math.sin(th) * Math.cos(an), sy = Math.sin(th) * Math.sin(an); m.w(bone, 1); m.ao = 1 - 0.35 * smooth(0.2, 0.9, sy) - 0.1 * t; const [x, y, z] = put(L.ex * sd + sx * r, L.ey + sy * r, L.ez + Math.cos(th) * r); m.v(x, y, z, Math.sin(th) * Math.cos(an) * (th > 1 ? 1.02 : 1), sy); }
    for (let i = 0; i < ns; i++) m.tri(base, base + 1 + i, base + 1 + ((i + 1) % ns)); m.faces(base + 1, nr, ns, true, true);
  }
  if (!ears) return;
  // Ears
  const skin = hex(p.skin), ew = pickQ(q, 9, 14, 20), er2 = pickQ(q, 4, 6, 8), t3: number[] = [], S = (1 + p.age * 0.12) * p.ear * (1 - p.child * 0.08);
  for (const sd of [1, -1]) {
    h.at(6.35 * sd, 8, 0, t3); const cx = Math.abs(t3[0]) - 0.12, cy = 10.05, cz = -0.35; const base = m.n;
    for (let j = 0; j < er2; j++) for (let i = 0; i < ew; i++) {
      const an = (i / ew) * Math.PI * 2, rr = 1 - j / (er2 - 0.6), s = Math.sin(an), c = Math.cos(an); // an = 0 front, 90 top, 180 back
      const oy = s > 0 ? 2.95 : 2.9, oz = c > 0 ? 1.15 : 2.15 - 0.55 * smooth(0, -1, s), lobe = smooth(-0.35, -0.95, s), back = smooth(0.55, -0.3, c);
      const Y = s * oy * rr, Zl = -c * oz * rr; // Zl grows to the back... c > 0 is the front
      const rim = bell((rr - 0.9) / 0.17) * back * (1 - lobe * 0.6), scapha = bell((rr - 0.72) / 0.14) * back * (1 - lobe), anti = bell((rr - 0.54) / 0.17) * back * (1 - lobe), concha = smooth(0.46, 0.16, rr), trag = g2((c - 0.8) / 0.6, (s + 0.12) / 0.32) * bell((rr - 0.72) / 0.34);
      let lat = 0.3 + 0.32 * back * rr + rim * 0.32 - scapha * 0.12 + anti * 0.24 - concha * 0.62 + trag * 0.5 + lobe * 0.12; if (rr > 0.97) lat -= 0.3 * back; if (c > 0.2 && trag < 0.1) lat *= 0.65;
      const flare = Zl * 0.2; m.pen(K.skin, mix(skin, [skin[0] * 1.03, skin[1] * 0.7, skin[2] * 0.66], 0.3 + rim * 0.25), 0.6, 0.6); m.ao = 1 - 0.5 * concha - 0.38 * scapha - (rr > 0.97 ? 0.25 : 0); m.w(B.head, 1);
      const [x, y, z] = put((cx + (lat + flare) * S) * sd, cy + Y * S + Zl * 0.16, cz - Zl * S); const id = m.v(x, y, z, Zl * 0.01, Y * 0.01); m.mat[id * 4 + 3] = 210;
    }
    m.faces(base, er2, ew, true, sd > 0);
  }
}
