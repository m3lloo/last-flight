// The outside of Flight 702: a narrow-body twin jet of the invented airline "Hespera", registration ZQ-702.
// Frame: nose toward +z, centred on x = 0, wheels on y = 0. Seen from the cockpit, +x is LEFT and -x is RIGHT.
import * as THREE from 'three';
import type { Look, SetBuilder, V3 } from '../kit';

export const PLANE = {
  /** Middle of the front door sill on the skin (left side, +x). The top of the boarding stairs ends here. */ doorFront: [1.93, 3.36, 13.5] as V3,
  /** Middle of the lower edge of the forward cargo door (right side, -x). */ doorCargo: [-1.6, 2.02, 8.7] as V3,
  /** Middle of the engine intake. */ engineLeft: [5.75, 1.75, 9.1] as V3, engineRight: [-5.75, 1.75, 9.1] as V3,
  noseTip: [0, 3.06, 19] as V3, length: 38,
};

export interface PlaneOpts {
  /** Wheels down, flaps a little out. Default true. */ gear?: boolean;
  /** Front door open with a lit doorway. */ door?: boolean;
  /** Lit windows, beacon, navigation and landing lights. Windows follow channel `accent`, the rest `main`. */ lights?: boolean;
  /** The left engine (+x) is burned and open. */ engineDamage?: boolean;
  /** Snow lying on every surface that faces up. */ snow?: boolean;
  /** Fixed fan blades. Set false when you add turning fans with `buildFan`. Default true. */ fan?: boolean;
  /** Shadows, ambient occlusion and walls for the player. Default true. Use false inside a `b.mover`. */ blockers?: boolean;
  /** Halos around the lamps (they do not follow a moving group). Default same as `lights`. */ halos?: boolean;
}

// ------------------------------------------------------------------ maths
type Curve = (x: number) => number;
/** Smooth curve through points that never overshoots. */
function curve(pts: [number, number][]): Curve {
  const n = pts.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x) => { if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1]; let i = 0; while (x > pts[i + 1][0]) i++; const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t; return pts[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + pts[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2); };
}
const line = (pts: [number, number][]): Curve => (x) => { let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const [a, b] = [pts[i], pts[i + 1]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
const range = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** A curved sheet f(u, v) with exact smooth normals. The front is du x dv; `flip` turns it round. */
function sheet(us: number[], vs: number[], f: (u: number, v: number) => V3, flip = false, e = 2e-3): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], nv = vs.length;
  const a = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3();
  for (const u of us) for (const v of vs) {
    pos.push(...f(u, v)); a.set(...f(u + e, v)).sub(t.set(...f(u - e, v))); c.set(...f(u, v + e)).sub(t.set(...f(u, v - e))); a.cross(c); if (a.lengthSq() < 1e-18) a.set(0, 1, 0); a.normalize(); if (flip) a.negate(); nor.push(a.x, a.y, a.z);
  }
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < nv - 1; j++) { const p = i * nv + j, q = p + nv; if (flip) idx.push(p, p + 1, q, q, p + 1, q + 1); else idx.push(p, q, p + 1, q, q + 1, p + 1); }
  return make(pos, nor, idx);
}
function make(pos: number[], nor: number[] | null, idx: number[]): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); if (!nor) g.computeVertexNormals(); return g; }
type Skin = (a: number, b: number) => { p: THREE.Vector3; n: THREE.Vector3 };
/** Lays a flat outline on a curved skin, like a sticker. `rings` = how finely it follows the curve. */
function sticker(skin: Skin, poly: [number, number][], off: number, rings = 1): THREE.BufferGeometry {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length, pos: number[] = [], nor: number[] = [], idx: number[] = [], n = poly.length;
  const put = (a: number, b: number) => { const s = skin(a, b); pos.push(s.p.x + s.n.x * off, s.p.y + s.n.y * off, s.p.z + s.n.z * off); nor.push(s.n.x, s.n.y, s.n.z); };
  put(cx, cy); for (let r = 1; r <= rings; r++) for (const p of poly) put(cx + ((p[0] - cx) * r) / rings, cy + ((p[1] - cy) * r) / rings);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(0, 1 + i, 1 + j); for (let r = 1; r < rings; r++) { const a = 1 + (r - 1) * n, b = a + n; idx.push(a + i, b + i, a + j, b + i, b + j, a + j); } }
  return facing(pos, nor, idx);
}
/** A thin frame along an outline on a curved skin. */
function rim(skin: Skin, poly: [number, number][], w: number, off: number, close = true): THREE.BufferGeometry {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length, pos: number[] = [], nor: number[] = [], idx: number[] = [], n = poly.length;
  for (const p of poly) { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy); for (const k of [0, w]) { const s = skin(p[0] + (dx / l) * k, p[1] + (dy / l) * k); pos.push(s.p.x + s.n.x * off, s.p.y + s.n.y * off, s.p.z + s.n.z * off); nor.push(s.n.x, s.n.y, s.n.z); } }
  for (let i = 0; i < (close ? n : n - 1); i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  return facing(pos, nor, idx);
}
/** Turns the triangles so that they agree with the normals. */
function facing(pos: number[], nor: number[], idx: number[]): THREE.BufferGeometry {
  const v = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); const a = v(idx[0]), c = v(idx[1]).sub(a).cross(v(idx[2]).sub(a));
  if (c.x * nor[idx[0] * 3] + c.y * nor[idx[0] * 3 + 1] + c.z * nor[idx[0] * 3 + 2] < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  return make(pos, nor, idx);
}
/** Rounded rectangle outline. n = points per corner. */
const round = (cx: number, cy: number, w: number, h: number, r: number, n: number): [number, number][] => { const o: [number, number][] = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], q) => { for (let i = 0; i < n; i++) { const a = (q + (n === 1 ? 0.5 : i / (n - 1))) * Math.PI * 0.5; o.push([cx + sx * (w / 2 - r) + Math.cos(a) * r, cy + sy * (h / 2 - r) + Math.sin(a) * r]); } }); return o; };

// ------------------------------------------------------------------ fuselage form. s = metres behind the nose tip.
const CY = 3.67, NOSE = 19;
const root = (pts: [number, number][]): Curve => { const c = curve(pts.map(([s, y]) => [Math.sqrt(s), y])); return (s) => c(Math.sqrt(Math.max(0, s))); };
const top = root([[0, -0.6], [0.06, -0.42], [0.3, -0.19], [1, 0.19], [2, 0.62], [2.55, 0.87], [3.45, 1.54], [4.4, 1.88], [5.8, 2.05], [7, 2.08], [27, 2.08], [32, 2.0], [35.5, 1.82], [38, 1.55]]);
const bot = root([[0, -0.62], [0.06, -0.8], [0.3, -1.04], [1, -1.41], [2, -1.71], [3.5, -1.94], [5.5, -2.07], [23.5, -2.07], [26, -1.93], [29, -1.35], [33, -0.25], [36, 0.62], [38, 1.13]]);
const half = root([[0, 0.01], [0.06, 0.19], [0.3, 0.44], [1, 0.85], [2, 1.25], [3.5, 1.66], [5, 1.88], [6.8, 1.975], [24, 1.975], [28, 1.83], [32, 1.4], [35.5, 0.75], [38, 0.2]]);
const angleAt = (s: number, y: number): number => { const t = top(s), b = bot(s); return Math.acos(Math.max(-1, Math.min(1, (y - (t + b) / 2) / ((t - b) / 2)))); };
/** Point on the skin. ang 0 = crown, PI = belly. side +1 = left (+x). */
const hull = (s: number, ang: number, side: number, off = 0): V3 => { const t = top(s), b = bot(s); return [side * Math.sin(ang) * (half(s) + off), CY + (t + b) / 2 + Math.cos(ang) * ((t - b) / 2 + off), NOSE - s]; };
/** Sticker coordinates: a = metres behind the nose, b = height above the fuselage centre line. */
const flank = (side: number): Skin => (s, y) => { const g = angleAt(s, y), e = 0.02, p = new THREE.Vector3(...hull(s, g, side)), u = new THREE.Vector3(...hull(s + e, g, side)).sub(new THREE.Vector3(...hull(s - e, g, side))), v = new THREE.Vector3(...hull(s, g + e, side)).sub(new THREE.Vector3(...hull(s, g - e, side))); const n = u.cross(v).normalize(); if (n.x * side < 0) n.negate(); return { p, n }; };
/** Sticker coordinates for the crown and the belly: a = metres behind the nose, b = angle from the crown. */
const around = (side: number): Skin => (s, g) => { const e = 0.02, p = new THREE.Vector3(...hull(s, g, side)), u = new THREE.Vector3(...hull(s + e, g, side)).sub(new THREE.Vector3(...hull(s - e, g, side))), v = new THREE.Vector3(...hull(s, g + e, side)).sub(new THREE.Vector3(...hull(s, g - e, side))); const n = u.cross(v).normalize(); if (n.dot(new THREE.Vector3(p.x, p.y - CY - (top(s) + bot(s)) / 2, 0)) < 0) n.negate(); return { p, n }; };

const PALE = '#dcd9d1', LOWER = '#8b9299', AMBER = '#d8912f', DARK = '#14181d', SEAM = '#7f858b', METAL = '#a9aeb3', NIGHT = '#1b2735';
const DOOR = { s0: 5.08, s1: 5.92, y0: -0.31, y1: 1.52 };
/** Lower edge of the amber line, which climbs toward the tail. */
const stripe = line([[0, -0.36], [6, -0.36], [25, -0.36], [30, 0.12], [38, 1.36]]), stripeW = line([[0, 0.05], [5, 0.15], [25, 0.17], [38, 0.24]]);

function fuselage(b: SetBuilder, o: PlaneOpts): void {
  const low = b.q === 'low', S = low ? [0.002, 0.1, 0.4, 1, 1.8, 2.4, 2.8, 3.4, 4.4, DOOR.s0, DOOR.s1, 8, 10.5, 13, 15.5, 18, 20.5, 23, 25.5, 28, 30.5, 33, 35.5, 38]
    : [0.002, 0.03, 0.1, 0.22, 0.42, 0.72, 1.1, 1.6, 2.1, 2.35, 2.6, 2.9, 3.2, 3.5, 3.9, 4.5, DOOR.s0, DOOR.s1, 6.8, 7.7, ...range(8.6, 22.6, 15), 23.8, 25, 26.2, 27.4, 28.6, 29.8, 31, 32.2, 33.4, 34.6, 35.8, 37, 38];
  const skin: Look = { grain: 'panel', scale: 0.31, finish: 'satin' };
  const band = (ss: number[], side: number, a: (s: number) => number, c: (s: number) => number, n: number, color: string, k: Look = skin) => b.geo(sheet(ss, range(0, 1, n), (s, v) => { const q = Math.max(0.001, s); return hull(q, a(q) + (c(q) - a(q)) * v, side); }, side > 0), 0, 0, 0, color, k);
  const crown = () => 0, belly = () => Math.PI, up = (s: number) => Math.max(0.03, angleAt(s, stripe(s) + stripeW(s))), dn = (s: number) => Math.max(up(s) + 0.01, angleAt(s, stripe(s))), keel = (s: number) => Math.max(dn(s) + 0.02, angleAt(s, line([[0, -1.02], [24, -1.02], [38, 0.95]])(s)));
  for (const side of [1, -1]) {
    const cut = side > 0 && o.door;
    if (cut) {
      const i0 = S.indexOf(DOOR.s0), i1 = S.indexOf(DOOR.s1);
      for (const part of [S.slice(0, i0 + 1), S.slice(i1)]) { band(part, side, crown, up, low ? 6 : 10, PALE); band(part, side, up, dn, 1, AMBER); }
      band([DOOR.s0, DOOR.s1], side, crown, (s) => angleAt(s, DOOR.y1), low ? 3 : 5, PALE); band([DOOR.s0, DOOR.s1], side, (s) => angleAt(s, DOOR.y0), dn, 1, PALE);
    } else { band(S, side, crown, up, low ? 6 : 10, PALE); band(S, side, up, dn, 1, AMBER); }
    band(S, side, dn, keel, low ? 2 : 4, PALE); band(S, side, keel, belly, low ? 4 : 7, LOWER);
  }
  // Tail cone end and exhaust of the small tail engine
  b.cyl(0, CY + 1.34 - 0.02, -19 - 0.0, 0.17, 0.04, '#0b0c0d', { rotX: Math.PI / 2, sides: 12, solid: false }); b.cyl(0, CY + 1.29, -19.02, 0.2, 0.1, '#5c5f62', { rotX: Math.PI / 2, sides: 12, open: true, finish: 'metal', solid: false });
  // Belly bulge between the wings
  b.geo(sheet(range(0, 1, low ? 7 : 14), range(-1, 1, low ? 8 : 14), (u, v) => { const w = Math.pow(Math.max(0.0001, Math.sin(Math.PI * Math.min(0.9999, Math.max(0.0001, u)))), 0.55), a = v * 1.75; return [Math.sin(a) * 2.13 * (0.55 + 0.45 * w), 2.45 - Math.cos(a) * 1.02 * w + (1 - w) * 0.1, 8.4 - u * 12.8]; }), 0, 0, 0, LOWER, { finish: 'satin', grain: 'panel', scale: 0.31 });

  // Cockpit windows: six panes in a dark mask
  const edges = (q: [number, number][], n = 4): [number, number][] => q.flatMap((a, i) => { const c = q[(i + 1) % q.length]; return range(0, 1, n).slice(0, -1).map((t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t] as [number, number]); });
  const lit = o.lights ? { glow: 0.05, ch: 'accent' as const } : {}, fr = curve([[-0.05, 2.4], [0.66, 2.52], [1.2, 2.86], [1.5, 3.42]]), bk = curve([[-0.05, 3.6], [0.62, 3.72], [1.12, 3.9], [1.3, 4.34], [1.5, 4.2]]);
  const panes: [number, number][][] = [[[2.49, 0.035], [3.5, 0.035], [3.62, 0.62], [2.61, 0.655]], [[2.65, 0.735], [3.66, 0.69], [3.79, 1.11], [2.96, 1.19]], [[3.04, 1.235], [3.86, 1.16], [4.2, 1.31], [4.1, 1.44], [3.44, 1.445]]];
  for (const side of [1, -1]) {
    b.geo(sheet(range(0, 1, low ? 4 : 8), range(0, 1.5, low ? 5 : 11), (u, g) => hull(fr(g) + (bk(g) - fr(g)) * u, g, side, 0.022), side > 0), 0, 0, 0, '#1a1d21', {});
    for (const q of panes) { b.geo(sticker(around(side), edges(q, low ? 2 : 4), 0.034, low ? 1 : 2), 0, 0, 0, '#22303c', { finish: 'gloss', ...lit }); if (!low) b.geo(rim(around(side), edges(q), 0.022, 0.037), 0, 0, 0, '#5b6167', { finish: 'metal' }); }
    // Wiper and nose probes
    const w0 = around(side)(2.5, 0.12), w1 = around(side)(3.05, 0.34); b.tube([w0, w1].map((k) => [k.p.x + k.n.x * 0.06, k.p.y + k.n.y * 0.06, k.p.z + k.n.z * 0.06] as V3), 0.012, DARK);
    if (!low) for (const [s, y] of [[2.0, -0.55], [2.15, -0.8], [2.9, -0.7]]) { const k = flank(side)(s, y); b.tube([[k.p.x, k.p.y, k.p.z], [k.p.x + k.n.x * 0.09, k.p.y + k.n.y * 0.09, k.p.z + k.n.z * 0.09], [k.p.x + k.n.x * 0.1, k.p.y + k.n.y * 0.1, k.p.z + 0.16]], 0.011, METAL, { finish: 'metal', smooth: false, sides: 5 }); }
  }
  // Cabin windows
  const wy = 0.5;
  for (const side of [1, -1]) for (let i = 0; i < 44; i++) {
    const s = 6.75 + i * 0.553; const lamp = b.rand(); if (i === 2 && side < 0) continue;
    const glow = !o.lights ? 0 : lamp > 0.62 ? 0.16 + b.rand() * 0.22 : lamp > 0.3 ? 0.035 : 0;
    const o8 = range(0, Math.PI * 2, low ? 8 : 10).slice(1).map((t) => { const c = Math.cos(t), n = Math.sin(t); return [s + Math.sign(c) * Math.abs(c) ** 0.62 * 0.125, wy + Math.sign(n) * Math.abs(n) ** 0.62 * 0.18] as [number, number]; });
    b.geo(sticker(flank(side), o8, 0.014), 0, 0, 0, glow > 0.1 ? '#ffce8c' : glow ? '#e0b27a' : '#141b23', { finish: 'gloss', glow, ch: 'accent' });
    if (!low) b.geo(rim(flank(side), o8, 0.035, 0.017), 0, 0, 0, '#aeb0ae', { finish: 'satin' });
  }
  // Door, exit and hatch outlines
  const outline = (side: number, s: number, y: number, w: number, h: number, r = 0.14, c = SEAM, t = 0.03) => b.geo(rim(flank(side), round(s, y, w, h, r, 3).flatMap((p, i, a) => { const q = a[(i + 1) % a.length], d = i % 3 === 2 && Math.abs(q[1] - p[1]) > 0.6; return d ? [p, [p[0], (p[1] * 2 + q[1]) / 3] as [number, number], [p[0], (p[1] + q[1] * 2) / 3] as [number, number]] : [p]; }), t, 0.022), 0, 0, 0, c, { finish: 'satin' });
  const dm = (DOOR.s0 + DOOR.s1) / 2, dy = (DOOR.y0 + DOOR.y1) / 2, dh = DOOR.y1 - DOOR.y0;
  outline(1, dm, dy, 0.88, dh + 0.03); outline(-1, dm, dy, 0.8, dh); outline(1, 32.1, 0.75, 0.74, 1.6); outline(-1, 32.1, 0.75, 0.74, 1.6);
  for (const side of [1, -1]) { for (const s of [16.2, 17.31]) outline(side, s, 0.42, 0.52, 1.02, 0.1); for (const [s, w] of [[dm, 0.1], [32.1, 0.1]]) if (!(side > 0 && s === dm && o.door)) b.geo(sticker(flank(side), round(s, 0.95, w * 1.6, w * 2.4, 0.06, 2), 0.016), 0, 0, 0, '#141b23', { finish: 'gloss' }); }
  outline(-1, 10.3, -0.95, 1.82, 1.18, 0.12, '#5f666c', 0.035); outline(-1, 24.4, -0.98, 1.62, 1.1, 0.12, '#5f666c', 0.035);
  if (!low) { for (const [s, y] of [[10.3, -1.38], [24.4, -1.38]]) b.geo(sticker(flank(-1), round(s, y, 0.3, 0.1, 0.03, 2), 0.017), 0, 0, 0, '#3a4046', {}); for (const [side, s, y, w, h] of [[1, 8.2, -1.2, 0.5, 0.36], [1, 14.6, -0.75, 0.3, 0.3], [-1, 13.6, -0.8, 0.36, 0.28], [1, 27.4, -0.3, 0.42, 0.3], [-1, 28.6, -0.05, 0.4, 0.3]]) outline(side, s, y, w, h, 0.05, SEAM, 0.018); }
  // Radome joint
  if (!low) for (const side of [1, -1]) b.geo(sheet([1.08, 1.105], range(0, Math.PI, 14), (s, g) => hull(s, g, side, 0.008), side > 0), 0, 0, 0, '#9a9c9b', {});
  // Airline name, flight registration, small markings, dirt. Painted in strips that follow the curve.
  const strips = (side: number, sc: number, w: number, y0: number, y1: number, n: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, px: number) => {
    const g0 = angleAt(sc, y0), g1 = angleAt(sc, y1), at = (k: number) => new THREE.Vector3(...hull(sc, g0 + ((g1 - g0) * k) / n, side));
    for (let i = 0; i < n; i++) { const a = at(i), z = at(i + 1), m = a.clone().add(z).multiplyScalar(0.5), h = a.distanceTo(z), tilt = Math.atan2(Math.abs(a.x) - Math.abs(z.x), z.y - a.y), off = 0.022; b.paint(m.x + side * Math.cos(tilt) * off, m.y + Math.sin(tilt) * off, m.z, w, h, (c, W, H) => { c.translate(0, -(n - 1 - i) * H); draw(c, W, H * n); }, { rotY: (side * Math.PI) / 2, rotX: -tilt, px, finish: 'satin' }); }
  };
  for (const side of [1, -1]) {
    strips(side, 10.6, 5.6, 0.86, 1.62, 3, (c, W, H) => { c.fillStyle = '#1b2735'; c.font = `600 ${H * 0.98}px "Saira Extra Condensed", "Arial Narrow", sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left'; const t = 'HESPERA', k = W / 7.4; [...t].forEach((l, i) => c.fillText(l, k * (0.25 + i) + (l === 'E' ? 2 : 0), H * 0.55)); }, 105);
    strips(side, 27.6, 1.75, -0.1, 0.2, 1, (c, W, H) => { c.fillStyle = '#1b2735'; c.font = `600 ${H * 0.95}px "Saira Extra Condensed", "Arial Narrow", sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText('ZQ-702', W / 2, H * 0.55); }, 110);
    if (!low) strips(side, dm + 1.2, 0.7, -0.24, -0.08, 1, (c, W, H) => { c.fillStyle = '#5a6067'; c.font = `500 ${H * 0.55}px sans-serif`; c.fillText('Evening Star', 2, H * 0.7); }, 120);
    strips(side, 13, 24, -1.7, -1.05, 2, (c, W, H) => { for (let i = 0; i < 46; i++) { const x = ((i * 97.3) % 100) / 100, y = ((i * 61.7) % 100) / 100, g = c.createLinearGradient(x * W, 0, x * W + W * 0.07, 0); g.addColorStop(0, 'rgba(38,34,30,.2)'); g.addColorStop(1, 'rgba(38,34,30,0)'); c.fillStyle = g; c.fillRect(x * W, y * H, W * 0.07, 1); } }, 38);
  }
  // Antennas, drain masts, satellite dome
  const fin = (s: number, y: number, h: number, l: number) => b.extrude([[0, 0], [l, 0], [l * 0.35, h], [l * 0.05, h]], 0.03, 0.015, y, NOSE - s, '#c9c6bf', { rotY: -Math.PI / 2, finish: 'satin' });
  fin(9, CY + 2.06, 0.32, 0.42); fin(20, CY + 2.06, 0.3, 0.4); fin(11.5, CY - 2.07 - 0.26, 0.28, 0.36); fin(24.3, CY - 2.02 - 0.2, 0.24, 0.3);
  b.geo(new THREE.SphereGeometry(1, low ? 10 : 18, low ? 5 : 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.42, 0.26, 1.25), 0, CY + 2.05, -4.6, PALE, { finish: 'satin' });

  if (o.door) {
    // A real little entrance behind the opening, so nobody can look through the hull
    const zf = NOSE - DOOR.s0, zb = NOSE - DOOR.s1, zm = (zf + zb) / 2, y0 = CY + DOOR.y0, y1 = CY + DOOR.y1, warm: Look = { finish: 'satin', solid: false, occlude: false }, xo = 1.9, xi = 0.35, xm = (xo + xi) / 2, wd = xo - xi;
    b.box(xm, y0 - 0.05, zm, wd + 0.06, 0.05, zf - zb, '#4a4d50', { ...warm, grain: 'carpet' }); b.box(xm - 0.05, y1, zm, wd, 0.05, zf - zb, '#d9d2c2', warm); b.box(xi, y0, zm, 0.04, y1 - y0, zf - zb, '#b9ae98', { ...warm, grain: 'fabric' });
    b.box(xm - 0.06, y0, zf + 0.02, wd, y1 - y0, 0.04, '#c8c0b0', warm); b.box(xm - 0.06, y0, zb - 0.02, wd, y1 - y0, 0.04, '#c8c0b0', warm); b.box(1, y1 - 0.03, zm, 0.9, 0.03, 0.2, '#ffe2b0', { ...warm, glow: 0.5, ch: 'accent' }); b.box(xi + 0.03, y0 + 0.95, zm, 0.02, 0.6, 0.45, '#8a5a30', warm);
    b.light({ at: [1.15, y1 - 0.25, zm], color: '#ffd9a0', power: 4.5, range: 4.5, ch: 'accent', shadow: false });
    // The door itself, swung out and forward along the hull
    const shift: Skin = (s, y) => { const k = flank(1)(dm, y); k.p.z += dm - s + 1.02; k.p.x += 0.34; return k; };
    const inner: Skin = (s, y) => { const k = shift(s, y); k.p.x -= 0.16; k.n.negate(); return k; }, shape = round(dm, dy, 0.84, dh, 0.14, 4);
    b.geo(sticker(shift, shape, 0, 3), 0, 0, 0, PALE, { finish: 'satin' }); b.geo(sticker(inner, shape, 0, 3), 0, 0, 0, '#9a958a', { finish: 'satin' });
    { const pos: number[] = [], idx: number[] = []; shape.forEach((p, i) => { const a = shift(...p).p, c = inner(...p).p, j = (i + 1) % shape.length, n = shape[j], a2 = shift(...n).p, c2 = inner(...n).p, k = pos.length / 3; pos.push(a.x, a.y, a.z, c.x, c.y, c.z, a2.x, a2.y, a2.z, c2.x, c2.y, c2.z); idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k, k + 2, k + 1, k + 2, k + 3, k + 1); }); b.geo(make(pos, null, idx), 0, 0, 0, '#8d8a83', { finish: 'metal' }); }
    b.box(2.12, y0 + 1.0, zf + 0.22, 0.5, 0.1, 0.09, METAL, { rotY: 0.75, finish: 'metal', solid: false }); b.geo(sticker(shift, round(dm, 0.95, 0.16, 0.24, 0.06, 3), 0.012), 0, 0, 0, '#141b23', { finish: 'gloss' }); b.geo(sticker(shift, round(dm, 0.3, 0.3, 0.09, 0.03, 2), 0.014), 0, 0, 0, '#565b60', { finish: 'metal' });
  }
  if (o.snow) for (const side of [1, -1]) b.geo(sheet(S.filter((s) => s > 4), range(0, 1, 5), (s, v) => { const e = 0.62 + 0.13 * Math.sin(s * 2.3 + side) + 0.09 * Math.sin(s * 5.1); return hull(s, v * e, side, 0.1 * (1 - v * v) + 0.01); }, side > 0), 0, 0, 0, '#e4ebf2', { grain: 'snow' });
}

// ------------------------------------------------------------------ wings
const FOIL = (c: number, t: number): number => 5 * t * (0.2969 * Math.sqrt(Math.max(0, c)) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4);
interface Station { x: Curve; y: Curve; z: Curve; ch: Curve; t: Curve; roll: Curve }
const stations = (r: number[][]): Station => { const g = (i: number) => line(r.map((q, k) => [k, q[i]] as [number, number])); return { x: g(0), y: g(1), z: g(2), ch: g(3), t: g(4), roll: g(5) }; };
/** One wing surface. w = station, c = 0 front .. 1 back, up = +1 upper, -1 lower. */
const wingPt = (S: Station, side: number, w: number, c: number, up: number, off = 0): V3 => { const ch = S.ch(w), h = (FOIL(c, S.t(w)) * ch + off) * up + ch * 0.02 * (1 - (2 * c - 1) ** 2), r = S.roll(w); return [side * (S.x(w) - Math.sin(r) * h), S.y(w) + Math.cos(r) * h, S.z(w) - c * ch]; };
function wing(b: SetBuilder, S: Station, ws: number[], cs: number[], side: number, colors: [string, string], look: Look = {}): void {
  // side +1: du = +x, dv = -z  -> du x dv = +y, so the upper face needs no flip there
  for (const up of [1, -1]) b.geo(sheet(ws, cs, (w, c) => wingPt(S, side, w, Math.max(0, Math.min(1, c)), up), side * up < 0, 1e-3), 0, 0, 0, up > 0 ? colors[0] : colors[1], { finish: 'satin', grain: 'panel', scale: 0.42, ...look });
}
const wingSkin = (S: Station, side: number, up: number): Skin => (w, c) => { const e = 1e-3, p = new THREE.Vector3(...wingPt(S, side, w, c, up)), u = new THREE.Vector3(...wingPt(S, side, w + e, c, up)).sub(new THREE.Vector3(...wingPt(S, side, w - e, c, up))), v = new THREE.Vector3(...wingPt(S, side, w, c + e, up)).sub(new THREE.Vector3(...wingPt(S, side, w, c - e, up))); const n = u.cross(v).normalize(); if (side * up < 0) n.negate(); return { p, n }; };

const MAIN = stations([
  // x, y, front edge z, chord, thickness, roll
  [1.2, 2.36, 7.45, 7.5, 0.145, 0.08], [6.4, 2.76, 4.75, 4.85, 0.12, 0.09], [16.2, 3.78, -0.24, 1.75, 0.105, 0.11], [16.85, 3.98, -0.72, 1.45, 0.1, 0.5], [17.25, 4.5, -1.35, 1.2, 0.09, 1.1], [17.55, 5.35, -2.1, 0.92, 0.085, 1.3], [17.72, 6.1, -2.78, 0.6, 0.08, 1.33],
]);
const HSTAB = stations([[0.3, 4.92, -12.55, 3.7, 0.1, 0.1], [6.2, 5.52, -16.35, 1.35, 0.09, 0.1]]);

function wings(b: SetBuilder, o: PlaneOpts): void {
  const low = b.q === 'low', cs = low ? [0, 0.03, 0.12, 0.35, 0.72] : [0, 0.008, 0.03, 0.08, 0.17, 0.3, 0.45, 0.6, 0.73], full = low ? [0, 0.03, 0.12, 0.4, 1] : [0, 0.01, 0.04, 0.1, 0.22, 0.4, 0.62, 0.84, 1];
  const inner = low ? [0, 0.5, 1, 1.35, 1.7, 2] : [0, 0.25, 0.5, 0.75, ...range(1, 2, 10)], tip = low ? [2, 3, 4, 6] : [2, 2.4, 2.7, 3, 3.3, 3.7, 4, 4.5, 5, 5.5, 6];
  const droop = (o.gear ?? true) ? 0.24 : 0;
  for (const side of [1, -1]) {
    wing(b, MAIN, inner, cs, side, ['#b4babf', '#8f969c']); wing(b, MAIN, tip, full, side, [PALE, PALE], { grain: 'none' });
    // Polished front edge
    b.geo(sheet(low ? [0.25, 1, 2] : [0.22, 0.6, 1, 1.25, 1.5, 1.75, 2], low ? [-0.03, 0, 0.03] : [-0.032, -0.016, -0.005, 0, 0.005, 0.016, 0.032], (w, c) => wingPt(MAIN, side, w, Math.abs(c), c < 0 ? 1 : -1, 0.012), side > 0, 1e-3), 0, 0, 0, '#c9cccd', { finish: 'metal' });
    // Tips: amber edge line like the hull
    b.geo(sheet([4.4, 6], full, (w, c) => wingPt(MAIN, side, w, Math.max(0, Math.min(1, c)), -1, 0.008), side > 0, 1e-3), 0, 0, 0, AMBER, { finish: 'satin' });
    // Dark cove, flaps and aileron as separate parts
    b.geo(sheet(inner, [0, 1], (w, v) => { const a = wingPt(MAIN, side, w, 0.73, 1), c = wingPt(MAIN, side, w, 0.73, -1); return [a[0] + (c[0] - a[0]) * v, a[1] + (c[1] - a[1]) * v, a[2]]; }, side < 0), 0, 0, 0, '#2a2e32', {});
    const flap = (w0: number, w1: number, dr: number) => {
      const R = low ? [w0, w1] : [w0, (w0 + w1) / 2, w1], C = low ? [0, 0.3, 1] : [0, 0.08, 0.3, 0.65, 1];
      const f = (w: number, c: number, up: number): V3 => { const k = 0.745 + 0.255 * c, p = wingPt(MAIN, side, w, Math.min(1, k), up), hinge = wingPt(MAIN, side, w, 0.74, -1), ch = MAIN.ch(w), nose = Math.sqrt(Math.min(1, c / 0.12)), mid = wingPt(MAIN, side, w, Math.min(1, k), 0), y = mid[1] + (p[1] - mid[1]) * nose - hinge[1], z = p[2] - hinge[2]; const cs2 = Math.cos(dr), sn = Math.sin(dr); return [p[0], hinge[1] + y * cs2 + z * sn - dr * ch * 0.02, hinge[2] + z * cs2 - y * sn - dr * ch * 0.14]; };
      for (const up of [1, -1]) b.geo(sheet(R, C, (w, c) => f(w, Math.max(0, Math.min(1, c)), up), side * up < 0, 1e-3), 0, 0, 0, up > 0 ? '#aab0b5' : '#878e94', { finish: 'satin' });
      for (const w of [w0, w1]) { const pos: number[] = [], idx: number[] = []; C.forEach((c) => { pos.push(...f(w, c, 1), ...f(w, c, -1)); }); for (let i = 0; i < C.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); } b.geo(make(pos, new Array(pos.length).fill(0).map((_, i) => (i % 3 === 0 ? (w === w1 ? side : -side) : 0)), idx), 0, 0, 0, '#7e858b', {}); }
    };
    flap(0.2, 0.985, droop); flap(1.015, 1.6, droop); flap(1.62, 1.985, droop * 0.15);
    // Spoiler panels, slat joints, inspection hatches, walkway lines
    const seam = (poly: [number, number][], w = 0.006, c = '#757c82') => { const g = rim(wingSkin(MAIN, side, 1), poly, w, 0.012); b.geo(g, 0, 0, 0, c, {}); };
    if (!low) { for (const [a, c] of [[0.35, 0.62], [1.08, 1.2], [1.21, 1.33], [1.34, 1.46], [1.47, 1.59]]) seam([[a, 0.58], [c, 0.58], [c, 0.715], [a, 0.715]], 0.004); for (const w of [0.55, 0.98, 1.3, 1.65]) b.geo(sheet([w, w + 0.006], [0.008, 0.05, 0.12, 0.17], (q, c) => wingPt(MAIN, side, q, Math.max(0, c), 1, 0.014), side < 0, 1e-3), 0, 0, 0, '#6d747a', {}); b.geo(sheet([0.3, 0.7, 1, 1.4, 1.62], [0.565, 0.571], (w, c) => wingPt(MAIN, side, w, c, 1, 0.012), side < 0, 1e-3), 0, 0, 0, '#a83a2c', {}); }
    // Canoe fairings under the flaps
    for (const w of [0.62, 1.2, 1.52]) { const p = wingPt(MAIN, side, w, 0.7, -1), l = MAIN.ch(w) * 0.36 + 0.5; b.geo(new THREE.SphereGeometry(1, low ? 7 : 12, low ? 5 : 9).scale(0.17, 0.2, l), p[0], p[1] - 0.1, p[2] - l * 0.42, '#9aa1a7', { finish: 'satin', rotX: -droop * 0.45 }); }
    // Static wicks
    if (!low) for (const w of [1.7, 1.8, 1.9, 1.97]) { const p = wingPt(MAIN, side, w, 1, 1); b.tube([p, [p[0], p[1] - 0.01, p[2] - 0.24]], 0.006, DARK, { sides: 4 }); }
    // Tailplane with elevator joint
    wing(b, HSTAB, low ? [0, 1] : [0, 0.25, 0.5, 0.75, 1], full, side, [PALE, '#a9aca9'], { grain: 'none' });
    { const cap: number[] = [], idx: number[] = []; full.forEach((c) => cap.push(...wingPt(HSTAB, side, 1, c, 1), ...wingPt(HSTAB, side, 1, c, -1))); for (let i = 0; i < full.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); } b.geo(make(cap, cap.map((_, i) => (i % 3 === 0 ? side : 0)), idx), 0, 0, 0, PALE, {}); }
    for (const up of [1, -1]) b.geo(sheet([0.1, 0.5, 1], [0.7, 0.712], (w, c) => wingPt(HSTAB, side, w, c, up, 0.01), side * up < 0, 1e-3), 0, 0, 0, '#6d747a', {});
    if (o.snow) { b.geo(sheet(inner, low ? [0.05, 0.3, 0.72] : [0.03, 0.12, 0.3, 0.5, 0.73], (w, c) => wingPt(MAIN, side, w, c, 1, 0.1 + 0.05 * Math.sin(w * 17 + c * 6)), side < 0, 1e-3), 0, 0, 0, '#e4ebf2', { grain: 'snow' }); b.geo(sheet([0, 0.5, 1], [0.05, 0.3, 0.6, 0.98], (w, c) => wingPt(HSTAB, side, w, c, 1, 0.07), side < 0, 1e-3), 0, 0, 0, '#e4ebf2', { grain: 'snow' }); }
  }
}

// ------------------------------------------------------------------ tail fin with the half sun
const FIN = { y0: CY + 1.85, y1: 11.75 };
/** k = 0 root .. 1 tip, c = 0 front .. 1 back */
const finEdge = (k: number): [number, number] => [line([[0, -10.4], [0.12, -11.55], [0.2, -12.1], [1, -16.55]])(k), line([[0, -16.55], [1, -18.35]])(k)];
const finPt = (k: number, c: number, side: number, off = 0): V3 => { const [f, r] = finEdge(k), ch = f - r; return [side * (FOIL(c, 0.095 - 0.03 * Math.max(0, 0.25 - k)) * Math.min(ch, 5.2) + off), FIN.y0 + (FIN.y1 - FIN.y0) * k, f - c * ch]; };
/** Sticker coordinates on the fin: a = z, b = height. */
const finSkin = (side: number): Skin => (z, y) => { const k = (y - FIN.y0) / (FIN.y1 - FIN.y0), [f, r] = finEdge(k), c = Math.max(0.01, Math.min(1, (f - z) / (f - r))), e = 0.004, p = new THREE.Vector3(...finPt(k, c, side)), u = new THREE.Vector3(...finPt(k + e, c, side)).sub(new THREE.Vector3(...finPt(k - e, c, side))), v = new THREE.Vector3(...finPt(k, c + e, side)).sub(new THREE.Vector3(...finPt(k, c - e, side))); const n = u.cross(v).normalize(); if (n.x * side < 0) n.negate(); return { p, n }; };
function tail(b: SetBuilder, o: PlaneOpts): void {
  const low = b.q === 'low', cs = low ? [0, 0.03, 0.14, 0.45, 1] : [0, 0.008, 0.03, 0.08, 0.18, 0.34, 0.55, 0.78, 1], ks = low ? [0, 0.12, 0.2, 0.6, 1] : [0, 0.06, 0.12, 0.2, 0.36, 0.52, 0.68, 0.84, 1];
  for (const side of [1, -1]) {
    b.geo(sheet(ks, cs, (k, c) => finPt(k, Math.max(0, Math.min(1, c)), side), side < 0, 1e-3), 0, 0, 0, NIGHT, { finish: 'satin', grain: 'panel', scale: 0.42 });
    // The sun, half under a line. Passengers think it is a sunset.
    const cy = 8.35, cz = -15.45, R = 1.18, n = low ? 12 : 26, arc = range(0, Math.PI, n).map((a) => [cz + Math.cos(a) * R, cy + 0.09 + Math.sin(a) * R] as [number, number]);
    b.geo(sticker(finSkin(side), arc, 0.016, low ? 2 : 3), 0, 0, 0, '#e2a03c', { finish: 'satin', glow: o.lights ? 0.012 : 0 });
    for (const [y, h, l] of [[cy - 0.05, 0.09, 1.72], [cy - 0.25, 0.06, 1.4], [cy - 0.41, 0.045, 1.05]]) b.geo(sticker(finSkin(side), [[cz - l, y], [cz, y], [cz + l * 0.98, y], [cz + l * 0.98, y + h], [cz, y + h], [cz - l, y + h]], 0.016, 1), 0, 0, 0, '#e2a03c', { finish: 'satin', glow: o.lights ? 0.012 : 0 });
    // Rudder joint
    b.geo(sheet(ks, [0.715, 0.726], (k, c) => finPt(k, c, side, 0.01), side < 0, 1e-3), 0, 0, 0, '#0c1218', {});
    b.geo(sheet([0.93, 0.955], cs, (k, c) => finPt(k, Math.max(0, Math.min(1, c)), side, 0.01), side < 0, 1e-3), 0, 0, 0, AMBER, { finish: 'satin' });
  }
  { const pos: number[] = [], idx: number[] = []; cs.forEach((c) => pos.push(...finPt(1, c, 1), ...finPt(1, c, -1))); for (let i = 0; i < cs.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); } b.geo(make(pos, pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), idx), 0, 0, 0, NIGHT, {}); }
  if (!low) for (const k of [0.55, 0.7, 0.85, 0.97]) { const p = finPt(k, 1, 1); b.tube([[0, p[1], p[2]], [0, p[1], p[2] - 0.22]], 0.006, DARK, { sides: 4 }); }
}

// ------------------------------------------------------------------ engines
/** Turning fan of one engine, centred on the origin, facing +z. Put it in its own mover and spin it around z. */
export function buildFan(b: SetBuilder, broken = false): void {
  const low = b.q === 'low', n = low ? 14 : 24, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i < n; i++) {
    if (broken && [3, 4, 9, 16, 17, 18].includes(i)) continue; const a = (i / n) * Math.PI * 2, R = broken && i % 5 === 1 ? 0.62 : 0.985, seg = low ? 2 : 4, base = pos.length / 3;
    for (let j = 0; j <= seg; j++) { const r = 0.27 + ((R - 0.27) * j) / seg, tw = 0.45 + 0.65 * (j / seg), w = 0.1 + 0.075 * Math.sin((j / seg) * 2.2), sweep = 0.1 * (j / seg) ** 2; for (const s of [-1, 1]) { const t = a + sweep + (s * w * Math.sin(tw)) / r / 1.25; pos.push(Math.cos(t) * r, Math.sin(t) * r, s * w * Math.cos(tw) * 0.75); } }
    for (let j = 0; j < seg; j++) { const p = base + j * 2; idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
  }
  const g = make(pos, null, idx); const back = g.clone(); { const k = back.index!.array as Uint16Array; for (let i = 0; i < k.length; i += 3) { const t = k[i + 1]; k[i + 1] = k[i + 2]; k[i + 2] = t; } const m = back.attributes.normal; for (let i = 0; i < m.count; i++) m.setXYZ(i, -m.getX(i), -m.getY(i), -m.getZ(i)); }
  b.geo(g, 0, 0, 0, broken ? '#4a4542' : '#7d848a', { finish: 'metal' }); b.geo(back, 0, 0, 0, '#5a6066', { finish: 'metal' });
  b.lathe([[0.3, -0.12], [0.29, 0], [0.24, 0.16], [0.14, 0.32], [0.001, 0.42]], 0, 0, 0, '#33383d', { rotX: Math.PI / 2, sides: 18, finish: 'satin' });
  b.geo(sheet(range(0, 1, low ? 8 : 18), [0, 1], (u, v) => { const a = u * 5.2, r = 0.05 + 0.2 * u + v * 0.05, z = 0.42 - 0.27 * (r / 0.25) ** 1.7 + 0.012; return [Math.cos(a) * r, Math.sin(a) * r, z]; }, true), 0, 0, 0, '#e6e3dc', {});
}
function engine(b: SetBuilder, side: number, o: PlaneOpts): void {
  const low = b.q === 'low', [ex, ey, ez] = side > 0 ? PLANE.engineLeft : PLANE.engineRight, bad = !!o.engineDamage && side > 0, sides = low ? 22 : 28, X = Math.PI / 2;
  b.at(ex, ey, ez, 0, () => {
    // Outer cowl (from back to front), then the lip, then the inside of the intake. The front is z = 0.
    b.lathe([[0.99, -4.3], [1.08, -3.7], [1.17, -2.9], [1.225, -2], [1.225, -1.3], [1.195, -0.7], [1.15, -0.34]], 0, 0, 0, bad ? '#6f6a64' : PALE, { rotX: X, sides, finish: 'satin', grain: bad ? 'rust' : 'panel', scale: 0.42 });
    b.lathe([[1.15, -0.34], [1.12, -0.13], [1.075, -0.02], [1.035, 0], [1.0, -0.03], [0.975, -0.14], [0.975, -0.3]], 0, 0, 0, bad ? '#77706a' : '#c8ccd0', { rotX: X, sides, finish: 'chrome' });
    b.lathe([[0.975, -0.3], [0.99, -0.75], [1.0, -1.25]], 0, 0, 0, '#5c6268', { rotX: X, sides, finish: 'satin', grain: 'panel', scale: 1.2 });
    b.cyl(0, -0.02, -1.42, 1.0, 0.04, '#0a0c0e', { rotX: X, sides, solid: false });
    if (o.fan ?? true) b.at(0, 0, -1.02, 0, () => buildFan(b, bad)); else b.lathe([[0.3, -1.4], [0.3, -1.1]], 0, 0, 0, '#22262a', { rotX: X, sides: 14 });
    // Back: dark fan duct, core and cone
    b.lathe([[0.72, -4.25], [0.97, -4.28]], 0, 0, 0, '#101214', { rotX: X, sides }); b.lathe([[0.42, -5.35], [0.56, -4.9], [0.7, -4.3], [0.74, -3.9]], 0, 0, 0, bad ? '#3b3330' : '#6a655f', { rotX: X, sides: 24, finish: 'metal' });
    b.lathe([[0.001, -5.95], [0.14, -5.65], [0.3, -5.2]], 0, 0, 0, '#4d4844', { rotX: X, sides: 18, finish: 'metal' }); b.lathe([[0.28, -5.3], [0.42, -5.32]], 0, 0, 0, '#0b0b0c', { rotX: X, sides: 24 });
    // Joints, amber ring, latches, vent, serial mark, strake
    for (const [z, r] of [[-0.98, 1.216], [-2.62, 1.195]]) b.lathe([[r - 0.004, z - 0.022], [r + 0.004, z]], 0, 0, 0, '#5f666c', { rotX: X, sides }); if (!bad) b.lathe([[1.187, -2.85], [1.2, -2.66]], 0, 0, 0, AMBER, { rotX: X, sides, finish: 'satin' });
    if (!low) { for (const z of [-1.3, -1.7, -2.1, -2.45]) b.box(0, -1.245, z, 0.09, 0.03, 0.16, '#777e84', { finish: 'metal', solid: false }); b.box(side * 0.02, -1.28, -3.2, 0.05, 0.1, 0.3, '#555b60', { solid: false }); b.box(0.98 * -side, 0.76, -1.6, 0.42, 0.018, 1.05, '#b9b6ae', { rotZ: side * -0.75, rotX: 0.05, solid: false }); if (!bad) b.paint(side * 1.232, 0.05, -1.72, 0.62, 0.3, (c, w, h) => { c.fillStyle = '#1b2735'; c.font = `600 ${h * 0.42}px "Saira Extra Condensed", sans-serif`; c.fillText(side > 0 ? 'ENGINE 1' : 'ENGINE 2', 4, h * 0.45); c.fillStyle = '#a83a2c'; c.font = `600 ${h * 0.24}px sans-serif`; c.fillText('DANGER INTAKE', 4, h * 0.82); }, { rotY: (side * Math.PI) / 2, px: 110 }); }
    // Red danger stripe around the intake
    b.lathe([[1.153, -0.4], [1.158, -0.36]], 0, 0, 0, '#a83a2c', { rotX: X, sides });
    if (bad) {
      // Burned cowl, open panel hanging down, torn metal, dripping oil
      const burn: Skin = (z, a) => { const r = line([[-4.3, 0.99], [-2.9, 1.17], [-2, 1.225], [-1.3, 1.225], [-0.34, 1.15]])(z); return { p: new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z), n: new THREE.Vector3(Math.cos(a), Math.sin(a), 0) }; };
      const blot = (z: number, a: number, w: number, h: number, off: number, c: string, k: Look = {}) => b.geo(sticker(burn, range(0, Math.PI * 2, 15).slice(0, -1).map((t, i) => [z + Math.cos(t) * w * (0.72 + 0.28 * Math.sin(i * 2.6 + z)), a + Math.sin(t) * h * (0.7 + 0.3 * Math.cos(i * 3.7))] as [number, number]), off, 3), 0, 0, 0, c, k);
      blot(-2.9, 0.1, 1.35, 0.85, 0.008, '#2b2624', { grain: 'rust' }); blot(-2.3, 0.35, 0.8, 0.5, 0.014, '#15110f', { grain: 'rust' }); blot(-3.05, 0.3, 0.42, 0.26, 0.02, '#030303'); blot(-1.2, 2.6, 0.6, 0.35, 0.01, '#38322f', { grain: 'rust' }); blot(-3.7, 1.2, 0.5, 0.5, 0.01, '#231f1d', { grain: 'rust' });
      for (let i = 0; i < 9; i++) { const a = 0.2 + Math.cos(i * 0.7) * 0.22, z = -3.05 + Math.sin(i * 0.7) * 0.4, l = 0.14 + b.rand() * 0.16; b.geo(make([Math.cos(a) * 1.21, Math.sin(a) * 1.21, z - 0.07, Math.cos(a) * 1.21, Math.sin(a) * 1.21, z + 0.07, Math.cos(a) * (1.24 + l), Math.sin(a) * (1.24 + l) - 0.04, z + b.rand(-0.1, 0.1)], null, [0, 1, 2, 0, 2, 1]), 0, 0, 0, '#5a534e', { finish: 'metal' }); }
      // Fan cowl door swung up on its hinge, pipes and boxes behind it
      const A0 = 1.12, A1 = -0.62, Z0 = -2.5, Z1 = -1.02, hx = Math.cos(A0) * 1.23, hy = Math.sin(A0) * 1.23, F = 0.82, door = (r: number) => (z: number, a: number): V3 => { const x = Math.cos(a) * r - hx, y = Math.sin(a) * r - hy; return [hx + x * Math.cos(F) - y * Math.sin(F), hy + x * Math.sin(F) + y * Math.cos(F), z]; };
      b.geo(sheet([Z0, Z1], range(A1, A0, 8), (z, a) => [Math.cos(a) * 1.232, Math.sin(a) * 1.232, z], true), 0, 0, 0, '#121315', { grain: 'rust' });
      b.geo(sheet([Z0, Z1], range(A1, A0, 8), door(1.235), true), 0, 0, 0, '#77716a', { finish: 'satin', grain: 'rust' }); b.geo(sheet([Z0, Z1], range(A1, A0, 8), door(1.195)), 0, 0, 0, '#53565a', { finish: 'metal', grain: 'panel', scale: 1.4 });
      const low1 = door(1.2)(0, A1 + 0.25); for (const z of [Z0 + 0.2, Z1 - 0.2]) b.tube([[1.08, -0.62, z], [low1[0], low1[1], z]], 0.018, METAL, { finish: 'metal' });
      const rib = (z: number, a0: number, a1: number, r: number, w: number, c: string) => b.tube(range(a0, a1, 5).map((a) => [Math.cos(a) * r, Math.sin(a) * r, z] as V3), w, c, { finish: 'metal', sides: 6 });
      rib(-1.18, -0.55, 1, 1.25, 0.03, '#8c8f90'); rib(-1.75, -0.5, 0.95, 1.26, 0.022, '#7a6a55'); rib(-2.35, -0.55, 1, 1.25, 0.03, '#85888a'); for (let i = 0; i < 5; i++) { const a = -0.4 + i * 0.28; b.tube([[Math.cos(a) * 1.26, Math.sin(a) * 1.26, -2.45], [Math.cos(a + 0.05) * 1.29, Math.sin(a + 0.05) * 1.29, -1.8], [Math.cos(a) * 1.26, Math.sin(a) * 1.26, -1.08]], 0.016 + (i % 2) * 0.008, ['#b5542a', '#23262a', '#9a9ea1', '#23262a', '#a88a3c'][i], { sides: 5 }); }
      b.box(1.2, 0.18, -1.45, 0.16, 0.3, 0.36, '#4d5357', { rotZ: 0.2, bevel: 0.02, solid: false }); b.box(1.13, -0.42, -2.05, 0.16, 0.24, 0.3, '#5c5148', { rotZ: -0.3, bevel: 0.02, solid: false });
      for (let i = 0; i < 4; i++) b.tube([[1.16, 0.3 - i * 0.12, -2.3 + i * 0.1], [1.42, 0.05 - i * 0.1, -2.3 + i * 0.13], [1.36 + i * 0.05, -0.4 - i * 0.14, -2.25 + i * 0.16]], 0.012, i % 2 ? '#b5542a' : '#1a1a1a', { sides: 5 });
    }
  });
  // Pylon
  b.extrude([[7.9, 2.88], [6.3, 3.02], [5.0, 2.92], [3.0, 2.42], [2.4, 2.3], [3.2, 2.12], [4.6, 2.2], [6, 2.55]], 0.36, side * 5.75 + 0.18, 0, 0, PALE, { rotY: -Math.PI / 2, finish: 'satin' });
}

// ------------------------------------------------------------------ landing gear
function wheel(b: SetBuilder, x: number, y: number, z: number, r: number, w: number): void {
  const R = Math.PI / 2; b.lathe([[r * 0.55, -w / 2], [r * 0.86, -w / 2], [r * 0.98, -w * 0.32], [r, 0], [r * 0.98, w * 0.32], [r * 0.86, w / 2], [r * 0.55, w / 2]], x, y, z, '#17181a', { rotZ: R, sides: 18 });
  for (const s of [1, -1]) { b.lathe([[r * 0.001, 0.02], [r * 0.2, 0.05], [r * 0.24, 0.0], [r * 0.5, 0.0], [r * 0.57, 0.045]].reverse() as [number, number][], x + s * (w / 2 - 0.045), y, z, '#8d9297', { rotZ: s > 0 ? -R : R, sides: 12, finish: 'metal' }); }
}
function gear(b: SetBuilder): void {
  const low = b.q === 'low', shaft: Look = { finish: 'metal', solid: false }, bay = '#23272a';
  // Nose wheel
  for (const s of [1, -1]) wheel(b, s * 0.26, 0.38, 13.95, 0.38, 0.21);
  b.cyl(0, 0.38, 13.95, 0.045, 0.62, '#9aa0a5', { rotZ: Math.PI / 2, solid: false, sides: 10 }); b.cyl(0, 0.45, 13.95, 0.055, 0.75, '#d5d8da', { finish: 'chrome', solid: false, sides: 12 }); b.cyl(0, 0.95, 13.95, 0.09, 0.95, '#c9ccce', { ...shaft, sides: 12 });
  b.tube([[0, 0.98, 13.95], [0, 1.75, 14.9]], 0.045, '#b9bdc0', shaft); b.tube([[0, 0.52, 13.9], [0, 0.75, 13.68], [0, 1.0, 13.88]], 0.03, '#8e9499', { ...shaft, smooth: false }); b.box(0, 1.6, 14.15, 0.62, 0.03, 1.75, bay, { solid: false });
  for (const s of [1, -1]) { b.box(s * 0.36, 1.13, 14.55, 0.03, 0.55, 0.95, LOWER, { rotZ: s * 0.1, solid: false, finish: 'satin' }); b.cyl(s * 0.17, 1.24, 14.06, 0.085, 0.08, '#e9eef2', { rotX: Math.PI / 2, solid: false, finish: 'gloss', sides: 12 }); }
  // Main wheels
  for (const s of [1, -1]) {
    for (const k of [-0.46, 0.46]) wheel(b, s * 3.8 + k, 0.58, 1.35, 0.58, 0.41);
    b.cyl(s * 3.8, 0.53, 1.35, 0.08, 1.0, '#8b9196', { rotZ: Math.PI / 2, solid: false, sides: 10 }); b.cyl(s * 3.8, 0.6, 1.35, 0.075, 0.9, '#d5d8da', { finish: 'chrome', solid: false, sides: 12 }); b.cyl(s * 3.8, 1.25, 1.35, 0.14, 1.25, '#c4c8cb', { ...shaft, sides: 14 });
    b.tube([[s * 3.8, 1.45, 1.35], [s * 2.1, 2.05, 1.35]], 0.07, '#b1b6ba', shaft); b.tube([[s * 3.8, 0.75, 1.26], [s * 3.8, 1.0, 0.95], [s * 3.8, 1.34, 1.22]], 0.035, '#8e9499', { ...shaft, smooth: false });
    b.box(s * 4.1, 1.15, 1.35, 0.04, 1.25, 1.1, LOWER, { rotZ: s * -0.08, solid: false, finish: 'satin' }); b.box(s * 2.6, 2.02, 1.35, 1.7, 0.03, 1.3, bay, { solid: false });
    if (!low) { b.tube([[s * 3.92, 0.7, 1.5], [s * 3.98, 1.2, 1.52], [s * 3.86, 1.9, 1.5]], 0.014, DARK, { sides: 5 }); b.tube([[s * 3.7, 0.7, 1.2], [s * 3.62, 1.2, 1.14], [s * 3.72, 1.9, 1.2]], 0.014, DARK, { sides: 5 }); }
  }
}

function lamps(b: SetBuilder, o: PlaneOpts): void {
  const on = !!o.lights, H = o.halos ?? on, tip = (s: number): V3 => wingPt(MAIN, s, 2.6, 0.02, 1);
  const dot = (p: V3, r: number, c: string, glow: number, halo: number) => { b.sphere(...p, r, c, { detail: b.q === 'low' ? 6 : 8, glow: on ? glow : 0, finish: 'gloss' }); if (H && halo) b.halo(...p, halo, c); };
  const L = tip(1), R = tip(-1); dot([L[0], L[1], L[2] + 0.03], 0.07, '#ff3524', 0.9, 1.7); dot([R[0], R[1], R[2] + 0.03], 0.07, '#33ff74', 0.9, 1.7); dot([0, CY + 1.62, -18.95], 0.06, '#ffffff', 0.8, 1.1);
  dot([0, CY + 2.12, 1.5], 0.1, '#ff2a1c', 0.9, 2.6); dot([0, CY - 2.32, 2.2], 0.1, '#ff2a1c', 0.9, 2.2);
  for (const s of [1, -1]) { const p = wingPt(MAIN, s, 0.18, 0.004, 1); dot([p[0], p[1], p[2] + 0.02], 0.12, '#fff3d8', 0.9, 2.4); if (o.gear ?? true) dot([s * 0.17, 1.28, 14.13], 0.07, '#fff3d8', 0.9, s > 0 ? 1.1 : 0); }
}

/** For the sky set: where the lamps sit, in the plane frame. */
export const LAMPS: { red: V3; green: V3; tail: V3; beaconTop: V3; beaconBottom: V3; landing: [V3, V3] } = { red: wingPt(MAIN, 1, 2.6, 0.02, 1), green: wingPt(MAIN, -1, 2.6, 0.02, 1), tail: [0, CY + 1.62, -18.95], beaconTop: [0, CY + 2.2, 1.5], beaconBottom: [0, CY - 2.4, 2.2], landing: [wingPt(MAIN, 1, 0.18, 0.004, 1), wingPt(MAIN, -1, 0.18, 0.004, 1)] };

export function buildPlane(b: SetBuilder, o: PlaneOpts = {}): void {
  fuselage(b, o); wings(b, o); tail(b, o); engine(b, 1, o); engine(b, -1, o); if (o.gear ?? true) gear(b); lamps(b, o);
  if (o.blockers ?? true) {
    const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => { const k = new THREE.Box3(); for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) k.expandByPoint(b.world(x, y, z)); b.occluders.push(k); };
    box(-1.45, 2.1, -8, 1.45, 5.2, 13.4); box(-1.1, 1.75, -6, 1.1, 5.6, 13); box(-0.9, 2.3, 13.4, 0.9, 4.6, 17.4); box(-0.9, 3.4, -14, 0.9, 5.4, -8); box(-0.1, 6, -16.8, 0.1, 10.5, -13.5);
    for (const s of [1, -1]) {
      for (let i = 0; i < 9; i++) { const w = i < 3 ? i / 3 : 1 + (i - 3) / 6, w2 = i < 3 ? (i + 1) / 3 : 1 + (i - 2) / 6, a = wingPt(MAIN, s, w, 0.2, 0), c = wingPt(MAIN, s, w2, 0.85, 0); box(a[0], Math.min(a[1], c[1]) - 0.06, a[2], c[0], Math.max(a[1], c[1]) + 0.04, c[2]); }
      box(s * 4.75, 0.75, 5, s * 6.75, 2.7, 8.5); box(s * 1, 5, -16.5, s * 5.6, 5.2, -14.2); b.wall(s * 4.6, 4.6, s * 6.9, 9.2);
      if (o.gear ?? true) { box(s * 3.2, 0.1, 0.9, s * 4.4, 1.1, 1.8); b.wall(s * 3.05, 0.7, s * 4.55, 2); }
    }
    if (o.gear ?? true) { b.wall(-0.45, 13.5, 0.45, 15.1); box(-0.35, 0.1, 13.7, 0.35, 0.7, 14.2); }
  }
}
