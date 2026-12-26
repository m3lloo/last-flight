// Anatomy: where the joints of a person are, and the shape of torso, arms, legs, hands and feet.
// Lengths are written for an adult whose chin is 1.575 m above the floor and are scaled by Frame.b for everybody else.
import type { Quality } from '../../game/api';
import { B, NB } from './bones';
import { bell, clamp, curve, K, lerp, type Mesher, mix, mul, pickQ, smooth, spow, type RGB } from './mesh';

export type V3 = [number, number, number];
/** Body type. 1 = average for the multipliers, 0 = none for the amounts. */
export interface Shape { /** height without hair, metres */ h: number; fem: number; build: number; belly: number; bust: number; sh: number; hip: number; limb: number; head: number }
export const SHAPE: Shape = { h: 1.79, fem: 0, build: 1, belly: 0.1, bust: 1, sh: 1, hip: 1, limb: 1, head: 1 };
/** Extra joints for things in the hands. They are scaled to nothing while unused. */
export const PROP = { phone: NB, radio: NB + 1, pad: NB + 2, pen: NB + 3, box: NB + 4, torch: NB + 5 } as const;
export type PropName = keyof typeof PROP;
export const NBP = NB + 6;
const A40 = (40 * Math.PI) / 180; export const DX = Math.sin(A40), DY = -Math.cos(A40);

export interface Frame { s: Shape; b: number; org: V3; hs: number; /** joints in the rest pose */ J: Float32Array; ankle: number; thigh: number; shin: number; arm: number; fore: number; /** hand and foot size */ hand: number; foot: number }
export function frameOf(s: Shape): Frame {
  const hs = s.head, chin = s.h - 0.226 * hs, b = chin / 1.575, org: V3 = [0, chin, 0.012 * b], J = new Float32Array(NBP * 3), f = s.fem;
  const arm = 0.292 * b * (1 - 0.02 * f), fore = 0.252 * b * (1 - 0.03 * f), hand = b * lerp(1, 0.91, f), foot = b * lerp(1, 0.92, f) * (1 + (1 - b) * 0.25), ankle = 0.086 * lerp(b, 1, 0.25);
  const set = (n: number, x: number, y: number, z: number): void => { J[n * 3] = x; J[n * 3 + 1] = y; J[n * 3 + 2] = z; };
  const hx = 0.087 * b * lerp(1, 1.04, f) * s.hip, hy = 0.925 * b, ky = 0.495 * b, sx = 0.168 * b * lerp(1, 0.9, f) * s.sh, sy = 1.437 * b;
  set(B.hips, 0, 0.95 * b, -0.005 * b); set(B.spine, 0, 1.05 * b, -0.02 * b); set(B.chest, 0, 1.225 * b, -0.028 * b); set(B.neck, 0, 1.5 * b, -0.034 * b); set(B.head, 0, chin + 0.072 * hs, org[2] - 0.012 * hs); set(B.cape, 0, 1.34 * b, 0.1 * b);
  for (const [t, i] of [['L', 1], ['R', -1]] as const) {
    set(B[`clav${t}`], i * 0.022 * b, 1.452 * b, 0.012 * b); set(B[`arm${t}`], i * sx, sy, -0.016 * b); const ex = sx + DX * arm, ey = sy + DY * arm, wx = ex + DX * fore, wy = ey + DY * fore; set(B[`fore${t}`], i * ex, ey, -0.016 * b); set(B[`hand${t}`], i * wx, wy, -0.016 * b);
    set(B[`thigh${t}`], i * hx, hy, 0); set(B[`shin${t}`], i * hx * 0.97, ky, 0.004 * b); set(B[`foot${t}`], i * hx * 0.95, ankle, -0.012 * b); set(B[`toe${t}`], i * hx * 0.99, 0.022 * b, -0.012 * b + 0.128 * foot);
    for (const [h, j] of [['hSh', 'arm'], ['hEl', 'fore'], ['hWr', 'hand'], ['hHi', 'thigh'], ['hKn', 'shin']] as const) { const o = B[`${j}${t}`] * 3; set(B[`${h}${t}`], J[o], J[o + 1], J[o + 2]); }
    const w = B[`hand${t}`] * 3; FINGERS.forEach((q, n) => { const base = n === 0 ? `thA1${t}` : `f${n}1${t}`, tip = n === 0 ? `thA2${t}` : `f${n}2${t}`, a = handPoint(q.at, hand, i), c = handPoint([q.at[0] + q.dir[0] * q.len[0], q.at[1] + q.dir[1] * q.len[0], q.at[2] + q.dir[2] * q.len[0]], hand, i); set(B[base as 'thA1L'], J[w] + a[0], J[w + 1] + a[1], J[w + 2] + a[2]); set(B[tip as 'thA1L'], J[w] + c[0], J[w + 1] + c[1], J[w + 2] + c[2]); });
  }
  return { s, b, org, hs, J, ankle, thigh: Math.hypot(hx * 0.03, hy - ky, 0.004 * b), shin: Math.hypot(hx * 0.02, ky - ankle, 0.016 * b), arm, fore, hand, foot };
}

// ------------------------------------------------------------------ torso
// Height t in metres / b, angle a: 0 = front, 90 degrees = the person's left side, 180 = back.
type Prof = readonly (readonly [number, number])[];
const P = (a: number[]): Prof => { const o: [number, number][] = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
const W0 = [P([0.8, 0.17, 0.93, 0.17, 1, 0.163, 1.08, 0.15, 1.18, 0.154, 1.3, 0.166, 1.36, 0.163]), P([0.8, 0.17, 0.91, 0.176, 1, 0.16, 1.09, 0.126, 1.18, 0.134, 1.3, 0.147, 1.36, 0.147])];
const F0 = [P([0.8, 0.1, 0.93, 0.1, 1, 0.105, 1.08, 0.104, 1.18, 0.108, 1.3, 0.121, 1.36, 0.114]), P([0.8, 0.098, 0.93, 0.097, 1, 0.1, 1.08, 0.089, 1.18, 0.1, 1.3, 0.112, 1.36, 0.104])];
const B0 = [P([0.8, 0.1, 0.9, 0.12, 0.95, 0.117, 1, 0.101, 1.08, 0.086, 1.18, 0.094, 1.3, 0.11, 1.36, 0.11]), P([0.8, 0.104, 0.9, 0.128, 0.95, 0.121, 1, 0.098, 1.08, 0.076, 1.18, 0.086, 1.3, 0.099, 1.36, 0.099])];
// From the armpits over the shoulders to the neck, q = 0..1.
const Wq = P([0, 1, 0.3, 1.0, 0.5, 0.93, 0.7, 0.7, 0.88, 0.5, 1, 0.415]), YS = P([0, 1.36, 0.3, 1.446, 0.5, 1.474, 0.7, 1.491, 0.88, 1.512, 1, 1.536]), YF = P([0, 1.36, 0.3, 1.405, 0.5, 1.43, 0.7, 1.455, 0.88, 1.476, 1, 1.492]), YB = P([0, 1.36, 0.3, 1.418, 0.5, 1.455, 0.7, 1.49, 0.88, 1.522, 1, 1.545]);
const FQ = P([0, 1, 0.3, 0.95, 0.5, 0.86, 0.7, 0.74, 0.88, 0.62, 1, 0.535]), BQ = P([0, 1, 0.3, 1.02, 0.5, 0.97, 0.7, 0.85, 0.88, 0.71, 1, 0.6]);
export const TOP = 1.54, YOKE = 1.36;
/** Extra room of a garment: how far it stands off the skin, how much it hangs straight from the chest instead of following the waist, and how much it widens downwards. */
export interface Ease { off: number; hang?: number; flare?: number; pad?: number; waist?: number }
export type Put = (a: number, t: number, off: number, out: Float32Array) => void;

const snug = (o: number): number => (o > 0.012 ? 0.012 + (o - 0.012) * 0.55 : o);
/** Fills out with x, y, z, nx, ny, nz (metres). */
export function torso(f: Frame, e0: Ease): Put {
  // Clothes lie close to the body. Thick layers keep their order, but nobody looks stuffed
  const e: Ease = { ...e0, off: snug(e0.off), hang: (e0.hang ?? 0) * 0.78 };
  const { s, b } = f, k = s.fem, bw = 0.5 + 0.5 * s.build, m = (c: Prof[], t: number) => lerp(curve(c[0], t), curve(c[1], t), k), hang = e.hang ?? 0, flare = e.flare ?? 0, wst = e.waist ?? 0;
  const raw = (a: number, t: number, off: number): V3 => {
    if (a > Math.PI) a -= Math.PI * 2; const sa = Math.sin(a), ca = Math.cos(a), q = clamp((t - YOKE) / (TOP - YOKE)), T = Math.min(t, YOKE), upper = smooth(1.1, 1.3, T), sh = lerp(lerp(1, s.hip, smooth(1.1, 0.95, T)), s.sh, upper) * bw;
    let W = m(W0, T) * sh, F = m(F0, T) * bw, K2 = m(B0, T) * bw; const bel = s.belly * bell((T - 1.05) / 0.26); W += bel * 0.036; F += bel * 0.085; K2 += bel * 0.012;
    const bustA = k * s.bust * 0.03 * bell((T - 1.265) / 0.115);
    if (hang && T < 1.27) { const cw = m(W0, 1.27) * s.sh * bw, cf = m(F0, 1.27) * bw + k * s.bust * 0.022, cb = m(B0, 1.27) * bw * 0.97, d = 1.27 - T, h = hang * smooth(1.27, 1.12, T); W = lerp(W, Math.max(W, cw), h) + flare * d; F = lerp(F, Math.max(F, cf), h) + flare * d * 0.4; K2 = lerp(K2, Math.max(K2, cb), h) + flare * d * 0.8; } else if (flare && T < 1) { const d = 1 - T; W += flare * d; F += flare * d * 0.5; K2 += flare * d; }
    if (wst) { const c = wst * bell((T - 1.1) / 0.2); W -= c; F -= c * 0.4; K2 -= c * 0.7; }
    let y = T, n = 2.35 + 0.4 * smooth(1.18, 1.36, T), cz = -0.012;
    if (q > 0) { W *= curve(Wq, q); F *= curve(FQ, q); K2 *= curve(BQ, q); const nw = smooth(0.55, 1, q); W = lerp(W, 0.0655 * lerp(1, 0.9, k) * (0.8 + 0.2 * bw), nw); F = lerp(F, 0.062 * lerp(1, 0.91, k), nw); K2 = lerp(K2, 0.064 * lerp(1, 0.91, k), nw); n = lerp(lerp(2.75, 2.1, smooth(0, 0.45, q)), 2, nw); y = lerp(curve(ca > 0 ? YF : YB, q), curve(YS, q), sa * sa) + (e.pad ?? 0) * bell((q - 0.38) / 0.42) * sa * sa; }
    const p = 2 / n, D = ca > 0 ? F : K2; let x = W * spow(sa, p), z = cz + D * spow(ca, p);
    if (bustA && ca > 0) { const o = bustA * (bell((Math.abs(a) - 0.5) / 0.72) + (e.off > 0.008 ? 0.55 * bell(a / 0.5) : 0)); z += o; x += Math.sign(x) * o * 0.15; }
    if (ca < 0 && T > 1.15) z -= 0.005 * bell((Math.abs(Math.abs(a) - 2.55)) / 0.5) * smooth(1.2, 1.3, T) * (1 - q); // shoulder blades
    // Off the skin: outwards, and upwards on top of the shoulders
    const o = off + e.off, up = smooth(0.12, 0.62, q) * (1 - 0.65 * smooth(0.8, 1, q)), l = Math.hypot(x / (W * W), (z - cz) / (D * D)) || 1, nx = x / (W * W) / l, nz = (z - cz) / (D * D) / l;
    x += nx * o * (1 - up * 0.75); z += nz * o * (1 - up * 0.45); y += o * up * 0.9; return [x * b, y * b, z * b];
  };
  return (a, t, off, out) => {
    const p = raw(a, t, off), h = 0.02, l = raw(a + h, t, off), r = raw(a - h, t, off), u = raw(a, t + h * 0.4, off), d = raw(a, t - h * 0.4, off), ax = l[0] - r[0], ay = l[1] - r[1], az = l[2] - r[2], bx = u[0] - d[0], by = u[1] - d[1], bz = u[2] - d[2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, n = Math.hypot(x, y, z) || 1; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; out[3] = x / n; out[4] = y / n; out[5] = z / n;
  };
}
/** Bone weights of cloth lying on the torso. `skirt` 0..1: how much the part below the hips follows the legs. */
export function torsoW(m: Mesher, a: number, t: number, x: number, b: number, skirt = 1): void {
  const X = x / b, ca = Math.cos(a), q = clamp((t - YOKE) / (TOP - YOKE)); let hips = 1 - smooth(0.98, 1.14, t), chest = smooth(1.1, 1.3, t); const spine = Math.max(0, 1 - hips - chest);
  if (t < 1 && skirt > 0) {
    const th = smooth(0.99, 0.8, t) * lerp(0.5, 1, smooth(-0.7, 0.5, ca)) * skirt, half = 4 * th * (1 - th) * 0.5, full = th * th, L = smooth(-0.07, 0.07, X), kn = smooth(0.56, 0.42, t) * 0.8; hips *= 1 - half - full;
    m.w(B.hHiL, half * L); m.w(B.hHiR, half * (1 - L)); m.w(B.thighL, full * L * (1 - kn)); m.w(B.thighR, full * (1 - L) * (1 - kn)); m.w(B.shinL, full * L * kn); m.w(B.shinR, full * (1 - L) * kn);
  }
  const side = smooth(0.045, 0.14, Math.abs(X)), cl = side * smooth(0.05, 0.5, q) * (1 - 0.7 * smooth(0.7, 1, q)) * 0.75, sh = smooth(0.12, 0.165, Math.abs(X)) * smooth(1.28, 1.42, t) * 0.4, nk = smooth(0.8, 1, q) * 0.35, rest = 1 - cl * (1 - sh) - sh - nk, l = X > 0;
  m.w(B.hips, hips); m.w(B.spine, spine); m.w(B.chest, chest * Math.max(0, rest)); m.w(l ? B.clavL : B.clavR, chest * cl * (1 - sh)); m.w(l ? B.hShL : B.hShR, chest * sh); m.w(B.neck, chest * nk);
}

// ------------------------------------------------------------------ arms: s = -0.32 armhole, 0 shoulder, 1 elbow, 2 wrist. a: 0 = front, 90 degrees = outside
const RO = P([-0.32, 0.034, -0.16, 0.045, 0, 0.051, 0.2, 0.051, 0.5, 0.048, 0.8, 0.043, 1, 0.041, 1.2, 0.043, 1.4, 0.04, 1.7, 0.031, 2, 0.0215, 2.1, 0.02]), RZ = P([-0.32, 0.036, -0.16, 0.05, 0, 0.055, 0.2, 0.054, 0.5, 0.049, 0.8, 0.044, 1, 0.043, 1.2, 0.043, 1.4, 0.04, 1.7, 0.034, 2, 0.0295, 2.1, 0.03]);
const CAPX = P([-0.32, -0.034, -0.16, -0.012, 0, 0.002, 0.15, 0]), CAPY = P([-0.32, -0.002, -0.16, 0.006, 0, 0.007, 0.15, 0.003]), CAPA = P([-0.32, 1.66, -0.16, 1.3, 0, 0.95, 0.15, 0.73, 0.2, 0.698]);
export function armPut(f: Frame, sd: number, ease: (s: number) => number): Put {
  const { J, b, s: sp } = f, n = sd > 0 ? 'L' : 'R', S = B[`arm${n}` as 'armL'] * 3, limb = sp.limb * lerp(1, 0.85, sp.fem) * b;
  const raw = (a: number, s: number, off: number): V3 => {
    const u = Math.min(s, 1), v = Math.max(0, s - 1), len = (u > 0.0 ? u * f.arm : 0) + v * f.fore, th = curve(CAPA, s), o = ease(s) * b + off * b, ro = curve(RO, s) * limb + o, rz = curve(RZ, s) * limb + o, ca = Math.cos(a), sa = Math.sin(a);
    const cx = Math.abs(J[S]) + DX * len + (s < 0.15 ? curve(CAPX, s) * b : 0), cy = J[S + 1] + DY * len + (s < 0.15 ? curve(CAPY, s) * b : 0) - 0.008 * f.s.fem * b * smooth(0.25, 0, s) - ease(s) * 0.25 * b * smooth(0.3, 0, s), k = ro * spow(sa, 0.95) * (sa > 0 && s < 0.4 ? 1 - 0.32 * sa * smooth(0.5, -0.02, s) : 1); const el = 0.006 * b * bell((s - 1) / 0.16) * Math.max(0, -ca); // elbow bone
    return [(cx + Math.cos(th) * k) * sd, cy + Math.sin(th) * k, J[S + 2] + rz * spow(ca, 0.95) - el];
  };
  return (a, s, off, out) => tangent(raw, a, s, off, out, -sd);
}
function tangent(raw: (a: number, s: number, off: number) => V3, a: number, s: number, off: number, out: Float32Array, sg: number): void {
  const p = raw(a, s, off), l = raw(a + 0.03, s, off), r = raw(a - 0.03, s, off), u = raw(a, s + 0.01, off), d = raw(a, s - 0.01, off), ax = l[0] - r[0], ay = l[1] - r[1], az = l[2] - r[2], bx = u[0] - d[0], by = u[1] - d[1], bz = u[2] - d[2];
  const x = (ay * bz - az * by) * sg, y = (az * bx - ax * bz) * sg, z = (ax * by - ay * bx) * sg, n = Math.hypot(x, y, z) || 1; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; out[3] = x / n; out[4] = y / n; out[5] = z / n;
}
export function armW(m: Mesher, sd: number, s: number): void {
  const n = sd > 0 ? 'L' : 'R', g = (k: string) => B[`${k}${n}` as 'armL'];
  if (s < 0.4) { const arm = smooth(-0.2, 0.32, s), hs = (1 - arm) * smooth(-0.4, -0.08, s), r = 1 - arm - hs; m.w(g('arm'), arm); m.w(g('hSh'), hs); m.w(g('clav'), r * 0.5); m.w(B.chest, r * 0.5); return; }
  if (s < 1.45) { const up = 1 - smooth(0.8, 1.02, s), lo = smooth(0.98, 1.2, s); m.w(g('arm'), up); m.w(g('hEl'), 1 - up - lo); m.w(g('fore'), lo); return; }
  const wr = smooth(1.55, 1.96, s) * 0.85, h = smooth(1.93, 2.08, s); m.w(g('fore'), (1 - wr) * (1 - h)); m.w(g('hWr'), wr * (1 - h)); m.w(g('hand'), h);
}

// ------------------------------------------------------------------ legs: height t, angle a: 0 = inside, 90 = front, 180 = outside, 270 = back
const LX = P([0.05, 0.033, 0.1, 0.034, 0.16, 0.036, 0.26, 0.048, 0.36, 0.054, 0.44, 0.05, 0.495, 0.054, 0.56, 0.06, 0.68, 0.075, 0.82, 0.087, 0.9, 0.092]), LZ = P([0.05, 0.045, 0.1, 0.041, 0.16, 0.041, 0.26, 0.051, 0.36, 0.058, 0.44, 0.053, 0.495, 0.057, 0.56, 0.064, 0.68, 0.08, 0.82, 0.092, 0.9, 0.1]), LC = P([0.05, -0.018, 0.12, -0.02, 0.26, -0.022, 0.36, -0.02, 0.495, -0.001, 0.6, 0.002, 0.8, -0.002, 0.95, 0]);
export const SEAM = 0.62;
export interface Cut { top: number; knee: number; hem: number }
export function legPut(f: Frame, sd: number, c: Cut | null): Put {
  const { J, b, s: sp } = f, limb = sp.limb * lerp(1, 0.97, sp.fem), hip = torso(f, { off: c ? c.top * 0.6 : 0 }), n = sd > 0 ? 'L' : 'R', T = B[`thigh${n}` as 'thighL'] * 3, S = B[`shin${n}` as 'shinL'] * 3, FT = B[`foot${n}` as 'footL'] * 3, tmp = new Float32Array(6);
  const raw = (a: number, t: number, off: number): V3 => {
    a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); let rx = curve(LX, t) * limb * (t > 0.6 ? 0.5 + 0.5 * sp.build : 1), rz = curve(LZ, t) * limb * (t > 0.6 ? 0.5 + 0.5 * sp.build : 1); let zc = curve(LC, t);
    if (c) { const line = t > 0.5 ? lerp(c.knee, c.knee + 0.024, smooth(0.5, 0.8, t)) : lerp(c.hem, c.knee, smooth(0.05, 0.5, t)), top = c.top * smooth(0.35, 0.8, t); rx = Math.max(rx + 0.007 + top, line); rz = Math.max(rz + 0.007 + top, line * 1.04); zc = lerp(zc, 0.004, 0.45 * smooth(0.3, 0.1, t)); }
    const ty = t * b, cx = ty > J[S + 1] ? lerp(Math.abs(J[S]), Math.abs(J[T]), clamp((ty - J[S + 1]) / (J[T + 1] - J[S + 1]))) : lerp(Math.abs(J[FT]), Math.abs(J[S]), clamp((ty - J[FT + 1]) / (J[S + 1] - J[FT + 1]))), ca = Math.cos(a), sa = Math.sin(a);
    let x = cx - (rx + off) * b * spow(ca, 0.92), z = (zc + (rz + off) * spow(sa, 0.92)) * b; const w = smooth(0.8, 0.9, t);
    if (w > 0) { const u = clamp((a - SEAM) / (Math.PI * 2 - 2 * SEAM)); let hx: number, hz: number; if (u > 0 && u < 1) { hip(u * Math.PI, Math.max(t, 0.83), off, tmp); hx = tmp[0]; hz = tmp[2]; } else { const k = a <= SEAM ? 0.5 + (a / SEAM) * 0.5 : ((a - (Math.PI * 2 - SEAM)) / SEAM) * 0.5; hip(0, Math.max(t, 0.83), off, tmp); const zf = tmp[2]; hip(Math.PI, Math.max(t, 0.83), off, tmp); hx = 0; hz = lerp(tmp[2], zf, k); } x = lerp(x, hx, w); z = lerp(z, hz, w); }
    return [Math.max(t > 0.78 ? 0 : -9, x) * sd, ty, z];
  };
  return (a, t, off, out) => tangent(raw, a, t, off, out, sd);
}
export function legW(m: Mesher, sd: number, t: number, a: number): void {
  const n = sd > 0 ? 'L' : 'R', g = (k: string) => B[`${k}${n}` as 'armL'];
  if (t > 0.7) { const inner = Math.max(0, Math.cos(a)), hi = smooth(0.84 - 0.05 * inner, 1.0, t), th = 1 - smooth(0.74, 0.93, t); m.w(B.hips, hi); m.w(g('thigh'), th * (1 - hi)); m.w(g('hHi'), (1 - th) * (1 - hi)); return; }
  if (t > 0.3) { const up = smooth(0.485, 0.58, t), lo = 1 - smooth(0.41, 0.505, t); m.w(g('thigh'), up); m.w(g('hKn'), Math.max(0, 1 - up - lo)); m.w(g('shin'), lo); return; }
  const ft = smooth(0.12, 0.03, t) * 0.45; m.w(g('shin'), 1 - ft); m.w(g('foot'), ft);
}

// ------------------------------------------------------------------ hands. Local frame: along the fingers, out of the palm, towards the thumb. Metres for an adult man.
interface Finger { at: V3; dir: V3; len: [number, number]; r: [number, number] }
const nd = (a: number, p: number, t: number): V3 => { const l = Math.hypot(a, p, t); return [a / l, p / l, t / l]; };
const FINGERS: Finger[] = [
  { at: [0.028, 0.008, 0.026], dir: nd(0.74, 0.3, 0.6), len: [0.043, 0.056], r: [0.0125, 0.0092] },
  { at: [0.092, -0.001, 0.0285], dir: nd(1, 0.07, 0.07), len: [0.044, 0.043], r: [0.0093, 0.0074] }, { at: [0.096, -0.0025, 0.0095], dir: nd(1, 0.08, 0.015), len: [0.049, 0.047], r: [0.0095, 0.0075] },
  { at: [0.092, -0.0015, -0.0095], dir: nd(1, 0.09, -0.04), len: [0.045, 0.044], r: [0.009, 0.0072] }, { at: [0.084, 0.001, -0.0275], dir: nd(1, 0.1, -0.1), len: [0.035, 0.036], r: [0.008, 0.0065] },
];
/** Hand coordinates to the rest pose of the body. The palm looks at the thigh. */
export const handPoint = (p: V3, k: number, sd: number): V3 => [(DX * p[0] + DY * p[1]) * k * sd, (DY * p[0] - DX * p[1]) * k, p[2] * k];
export interface HandLook { skin: RGB; age: number; glove?: { c: RGB; rough: number }; fem: number; big: number; nail?: RGB }
/** Writes one hand. `at` = wrist, `place` maps hand coordinates (metres, for a man's hand) into the mesh. */
export function buildHand(m: Mesher, q: Quality, sd: number, place: (p: V3) => V3, bone: (n: string) => number, L: HandLook): void {
  const g = L.glove, slim = lerp(1.02, 0.88, L.fem) * L.big, col = (warm: number, dark: number): RGB => (g ? mul(g.c, 1 - dark * 0.5) : mul(mix(L.skin, [L.skin[0] * 1.05, L.skin[1] * 0.78, L.skin[2] * 0.72], warm), 1 - dark)), th = g ? 0.0013 : 0;
  const pen = (warm: number, dark: number, ao: number): void => { m.pen(g ? K.leather : K.skin, col(warm, dark), g ? g.rough : 0.62, g ? 0 : 0.7); m.ao = ao; };
  const put = (x: number, y: number, z: number, u: number, v: number): number => { const p = place([x, y, z]); return m.v(p[0], p[1], p[2], u, v); };
  // Palm. a: 0 = thumb side, 90 = palm, 180 = little finger side, 270 = back of the hand
  const cols = pickQ(q, 8, 12, 18), rows = pickQ(q, 5, 7, 11), hw = P([-0.012, 0.0285, 0.0, 0.0285, 0.02, 0.033, 0.05, 0.0395, 0.08, 0.042, 0.095, 0.0395, 0.104, 0.03]), hp = P([-0.012, 0.0195, 0, 0.0195, 0.025, 0.019, 0.06, 0.0165, 0.09, 0.0125, 0.104, 0.008]), off = P([-0.012, 0, 0.02, 0.0, 0.05, 0.001, 0.1, 0.0]);
  const base = m.grid(cols, rows, true, (i, j) => {
    const a = (i / cols) * Math.PI * 2, x = lerp(-0.012, 0.104, j / (rows - 1)), ca = Math.cos(a), sa = Math.sin(a), w = curve(hw, x) * slim + th, p = curve(hp, x) * lerp(1, slim, 0.6) + th; let y = p * spow(sa, 0.8), z = w * spow(ca, 0.8) + curve(off, x);
    if (sa > 0) { y += 0.008 * bell((x - 0.035) / 0.05) * bell((ca - 0.75) / 0.8) - 0.0045 * bell((x - 0.055) / 0.04) * bell(ca / 0.75) + 0.0035 * bell((x - 0.04) / 0.05) * bell((ca + 0.75) / 0.6); } // ball of the thumb, hollow of the palm
    else if (x > 0.02) { let kn = 0; for (let f = 1; f < 5; f++) kn += bell((z - FINGERS[f].at[2]) / 0.0085); y -= 0.0026 * kn * smooth(0.05, 0.088, x) * smooth(0.106, 0.095, x) + (0.0009 + L.age * 0.0009) * kn * smooth(0.02, 0.05, x); y += L.age * 0.0014 * (1 - kn) * smooth(0.03, 0.08, x); }
    const wr = smooth(0.014, -0.006, x); m.w(bone('hWr'), wr * 0.5); m.w(bone('hand'), 1 - wr * 0.5); if (ca > 0.2 && x < 0.075 && x > 0.01) m.w(bone('thA1'), 0.55 * smooth(0.2, 0.9, ca) * bell((x - 0.043) / 0.036));
    pen(sa > 0.3 ? 0.42 : sa < -0.3 ? 0.16 * smooth(0.07, 0.095, x) : 0.15, 0, 1 - 0.18 * smooth(0.098, 0.104, x) - (sa > 0.4 ? 0.08 * bell((x - 0.06) / 0.05) * bell(ca / 0.7) : 0)); put(x, y, z, z, x);
  }, sd < 0);
  { const t = put(0.106, 0.001, 0, 0, 0.106); m.w(bone('hand'), 1); m.si.set([bone('hand'), 0, 0, 0], t * 4); m.sw.set([255, 0, 0, 0], t * 4); m.cap3(base + (rows - 1) * cols, cols, t, sd < 0); }
  // Fingers
  const fc = pickQ(q, 5, 7, 10), rr = pickQ(q, [-0.2, 0.5, 1, 1.45, 1.86], [-0.2, 0.25, 0.8, 1.02, 1.3, 1.66, 1.92], [-0.25, 0.08, 0.32, 0.72, 0.9, 1, 1.1, 1.28, 1.5, 1.62, 1.76, 1.9, 1.97]);
  FINGERS.forEach((F, n) => {
    const b1 = bone(n === 0 ? 'thA1' : `f${n}1`), b2 = bone(n === 0 ? 'thA2' : `f${n}2`), d = F.dir, tz: V3 = n === 0 ? nd(-0.35, 0.72, -0.08) : [0, 0, 1], s1 = m.n;
    // u = out of the inner side of the finger, w = sideways
    let u: V3 = n === 0 ? nd(-0.5, 0.35, 0.44 * -1) : [0, 1, 0]; { const k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = nd(u[0] - d[0] * k, u[1] - d[1] * k, u[2] - d[2] * k); } void tz; const w: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    for (const t of rr) {
      const len = t < 1 ? t * F.len[0] : F.len[0] + (t - 1) * F.len[1], k = t / 2, joint = bell((t - 1) / 0.2) * 0.05 + bell((t - 1.56) / 0.12) * 0.035 + (n === 0 ? 0 : 0.03) * bell(t / 0.3), tip = t > 1.75 ? Math.sqrt(Math.max(0.05, 1 - ((t - 1.75) / 0.25) ** 2)) : 1, r = (lerp(F.r[0], F.r[1], clamp(k * 1.05)) * (1 + joint) * slim + th) * tip;
      for (let i = 0; i < fc; i++) {
        const a = (i / fc) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), pad = Math.max(0, ca) * (0.1 * bell((t - 1.76) / 0.22) + 0.07 * bell((t - 1.3) / 0.2) + 0.08 * bell((t - 0.45) / 0.4)), back = ca < 0 ? 1 - 0.13 * bell((t - 1.82) / 0.2) : 1, R = r * (1 + pad) * (Math.abs(ca) * 0.96 * back + Math.abs(sa) * 1.0) / (Math.abs(ca) + Math.abs(sa)) * lerp(1.0, 1.2, Math.min(Math.abs(ca), Math.abs(sa)) * 1.4);
        const x = F.at[0] + d[0] * len + (u[0] * ca + w[0] * sa) * R, y = F.at[1] + d[1] * len + (u[1] * ca + w[1] * sa) * R, z = F.at[2] + d[2] * len + (u[2] * ca + w[2] * sa) * R;
        const nail = !g && q !== 'low' && ca < -0.55 && t > 1.62 && t < 1.95, wrinkle = ca < -0.3 && !g ? 0.1 * bell((t - 1) / 0.1) + 0.07 * bell((t - 1.56) / 0.07) : 0, bend = t < 0.5 ? smooth(-0.12, 0.22, t) : 1, sec = smooth(0.86, 1.12, t);
        m.w(bone('hand'), 1 - bend); m.w(b1, bend * (1 - sec)); m.w(b2, bend * sec); pen(0.2 + 0.3 * smooth(1.4, 1.9, t) + (ca > 0.2 ? 0.15 : 0), wrinkle, (n > 0 ? 1 - 0.3 * smooth(0.45, 0.1, t) * Math.abs(sa) : 1) * (ca > 0.4 ? 0.95 : 1));
        if (nail) { m.pen(K.wet, L.nail ?? mix(L.skin, [0.95, 0.75, 0.7], 0.35), 0.3); m.ao = 0.9; } put(x, y, z, R * a, len);
      }
    }
    m.faces(s1, rr.length, fc, true, sd > 0); const e = F.len[0] + F.len[1], R = 0.001; m.w(b2, 1); pen(0.45, 0, 1); const t = put(F.at[0] + d[0] * (e + R), F.at[1] + d[1] * (e + R), F.at[2] + d[2] * (e + R), 0, e); m.cap3(s1 + (rr.length - 1) * fc, fc, t, sd > 0);
  });
}

// ------------------------------------------------------------------ shoes
export interface Shoe { kind: 'dress' | 'boot' | 'trainer' | 'flat' | 'pump'; c: RGB; sole: RGB; lace?: RGB; sock?: RGB }
/** One shoe, from heel to toe. The sole touches y = 0. */
export function buildShoe(m: Mesher, f: Frame, sd: number, o: Shoe): void {
  const q = m.q, n = sd > 0 ? 'L' : 'R', J = f.J, A = B[`foot${n}` as 'footL'], T = B[`toe${n}` as 'toeL'], k = f.foot, cx = Math.abs(J[A * 3]), az = J[A * 3 + 2], cols = pickQ(q, 9, 14, 20), rows = pickQ(q, 7, 11, 17), bulk = o.kind === 'boot' ? 1.1 : o.kind === 'trainer' ? 1.07 : o.kind === 'flat' || o.kind === 'pump' ? 0.93 : 1;
  const z0 = -0.064, z1 = o.kind === 'dress' || o.kind === 'pump' ? 0.222 : 0.212, inn = P([-0.064, 0.002, -0.058, 0.017, -0.045, 0.027, -0.02, 0.031, 0.04, 0.03, 0.1, 0.038, 0.15, 0.04, 0.19, 0.03, z1 - 0.006, 0.014, z1, 0.002]), out = P([-0.064, 0.002, -0.058, 0.018, -0.045, 0.028, -0.02, 0.033, 0.04, 0.038, 0.1, 0.049, 0.14, 0.05, 0.18, 0.04, z1 - 0.006, 0.017, z1, 0.002]);
  const low = o.kind === 'flat' || o.kind === 'pump', top = low ? P([-0.064, 0.05, -0.04, 0.064, 0.0, 0.05, 0.05, 0.042, 0.1, 0.042, 0.16, 0.046, 0.2, 0.036, z1, 0.02]) : P([-0.064, 0.074, -0.045, 0.096, 0.0, 0.106, 0.04, 0.1, 0.075, 0.08, 0.12, 0.062, 0.17, 0.054, 0.2, 0.042, z1, 0.024]);
  const heel = o.kind === 'pump' ? 0.032 : o.kind === 'dress' ? 0.012 : 0.008, sole = o.kind === 'boot' ? 0.02 : o.kind === 'trainer' ? 0.022 : 0.009, lift = (z: number) => 0.004 * smooth(0.15, 0.22, z);
  const w = (z: number, y: number): void => { const t = smooth(0.105, 0.145, z); m.w(T, t); m.w(A, (1 - t) * (1 - smooth(0.07, 0.12, y) * 0.4)); m.w(B[`shin${n}` as 'shinL'], (1 - t) * smooth(0.07, 0.12, y) * 0.4); };
  const put = (x: number, y: number, z: number): number => { w(z, y); return m.v((cx + x * k) * sd, y * k, az + z * k, x + z * 0.3, z); };
  // Sole, then upper
  m.grid(cols, 4, true, (i, j) => { const a = (i / cols) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), z = lerp(z0, z1, 0.5 + 0.5 * ca), hw = Math.max(0.006, sa > 0 ? curve(out, z) : curve(inn, z)) * bulk + 0.0035, y = [0, 0.0015, sole + heel * smooth(0.03, 0.0, z) * 0.6, sole + 0.004 + heel * smooth(0.05, -0.01, z)][j]; m.pen(K.plain, mul(o.sole, j < 2 ? 0.6 : 1), 0.8); m.ao = j < 2 ? 0.55 : 0.85; const g = j === 0 ? 0.9 : 1; put(hw * Math.sign(sa) * Math.pow(Math.abs(sa), 0.55) * g + 0.004, y + lift(z), j === 0 ? z * 0.985 : z + (ca > 0 ? 0.003 : -0.003) * Math.abs(ca)); }, sd < 0);
  { const b0 = m.n; for (let i = 0; i < cols; i++) { const a = (i / cols) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), z = lerp(z0, z1, 0.5 + 0.5 * ca), hw = Math.max(0.006, sa > 0 ? curve(out, z) : curve(inn, z)) * bulk + 0.0035; m.pen(K.plain, mul(o.sole, 0.6), 0.9); m.ao = 0.8; put(hw * Math.sign(sa) * Math.pow(Math.abs(sa), 0.55) * 0.9 + 0.004, 0.0005 + lift(z), z * 0.985); } m.pen(K.plain, mul(o.sole, 0.6), 0.9); const c = put(0.004, 0.003, 0.08); m.cap3(b0, cols, c, sd > 0); }
  const s = m.grid(cols, rows, false, (i, j) => {
    const z = lerp(z0, z1, 0.5 - 0.5 * Math.cos((j / (rows - 1)) * Math.PI)), a = lerp(-0.12, Math.PI + 0.12, i / (cols - 1)), sa = Math.max(0, Math.sin(a)), ca = Math.cos(a), hw = Math.max(0.005, ca > 0 ? curve(out, z) : curve(inn, z)) * bulk, y0 = sole + heel * smooth(0.05, -0.01, z), ht = Math.max(0.014, curve(top, z) * (o.kind === 'trainer' ? 1.02 : 1)), open = low ? bell((z + 0.0) / 0.075) : 0;
    let x = hw * spow(ca, 0.62) + 0.004, y = y0 + (ht - y0) * Math.pow(sa, low ? 0.5 : 0.62) * (1 - open * 0.0); const seam = o.kind === 'dress' && q === 'high' ? bell((z - 0.148) / 0.006) * 0.0015 : 0, crease = bell((z - 0.118) / 0.02) * smooth(0.5, 1, sa) * 0.004; y -= crease - seam; const laces = o.lace && sa > 0.86 && z > 0.02 && z < 0.105 && j % 2 === 0;
    const mouth = low && sa > 0.72 && z > -0.05 && z < 0.075; m.pen(mouth ? K.skin : o.kind === 'trainer' ? K.cloth : K.leather, laces ? o.lace! : mouth ? (o.sock ?? o.c) : mul(o.c, 1 - 0.18 * bell((z - 0.118) / 0.015)), o.kind === 'dress' || o.kind === 'pump' ? 0.32 : 0.62, 0.15); m.ao = 0.72 + 0.28 * smooth(0.01, 0.05, y); if (laces) y += 0.003; put(x, y + lift(z), z);
  }, sd < 0); void s;
}
