// Shared props for the abandoned and occupied places: Calder, Ironhaven.
// Everything here is cheap on purpose: a soft-edged box costs the same 24 vertices as a plain one,
// and a stamp (one drawing used many times) costs 4.
import * as THREE from 'three';
import { CHANNELS, col, type Channel, type Look, type SetBuilder, type V3 } from '../kit';

/** The parts of the builder that the props need directly. */
interface Guts {
  raw(g: THREE.BufferGeometry, x: number, y: number, z: number, color: string, o: Look, batch?: unknown, colors?: Uint8Array | null): void;
  block(x: number, y: number, z: number, w: number, h: number, d: number, o: Look, solid: boolean): void;
  painted: { chunks: { uv?: Float32Array }[] }; cur: { paint: { chunks: { uv?: Float32Array }[] } } | null;
}
const guts = (b: SetBuilder): Guts => b as unknown as Guts;
const PI = Math.PI;

// ------------------------------------------------------------------ shapes
function build(pos: number[], nor: number[], idx: number[], uv?: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/** Box with cut edges. 24 vertices, and the smooth shading makes the edges look round. */
export function chamfer(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  r = Math.min(r, w * 0.3, h * 0.3, d * 0.3); const H = [w / 2, h / 2, d / 2], pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const id = (a: number, s: number, u: number, v: number) => a * 8 + (s > 0 ? 4 : 0) + (u > 0 ? 2 : 0) + (v > 0 ? 1 : 0);
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const u of [-1, 1]) for (const v of [-1, 1]) { const p = [0, 0, 0], n = [0, 0, 0], b = (a + 1) % 3, c = (a + 2) % 3; p[a] = s * H[a]; n[a] = s; p[b] = u * (H[b] - r); p[c] = v * (H[c] - r); pos.push(...p); nor.push(...n); }
  const at = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const tri = (i: number, j: number, k: number) => { const A = at(i), B = at(j), C = at(k), n = B.clone().sub(A).cross(C.clone().sub(A)), m = A.add(B).add(C); if (n.dot(m) > 0) idx.push(i, j, k); else idx.push(i, k, j); };
  const quad = (i: number, j: number, k: number, l: number) => { tri(i, j, k); tri(i, k, l); };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3; for (const s of [-1, 1]) { quad(id(a, s, -1, -1), id(a, s, 1, -1), id(a, s, 1, 1), id(a, s, -1, 1)); for (const t of [-1, 1]) quad(id(a, s, t, -1), id(a, s, t, 1), id(b, t, 1, s), id(b, t, -1, s)); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(id(0, x, y, z), id(1, y, z, x), id(2, z, x, y));
  return build(pos, nor, idx);
}
export type BoxLook = Look & { /** size of the soft edge in metres */ r?: number };
/** Like b.box for things smaller than about 1.5 m, but with soft edges. Not solid unless asked. */
export function cbox(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, d: number, color: string, o: BoxLook = {}): void {
  guts(b).raw(chamfer(w, h, d, o.r ?? 0.015), x, y + h / 2, z, color, o); if (o.solid || o.occlude) guts(b).block(x, y, z, w, h, d, o, !!o.solid);
}
/** Straight beam between two points, for trusses, frames, handles. No end caps. */
export function bar(b: SetBuilder, a: V3, e: V3, t: number, color: string, o: Look & { t2?: number; seg?: number } = {}): void {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...e).sub(A), len = D.length(); D.normalize(); const up = Math.abs(D.y) > 0.92 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), U = up.clone().cross(D).normalize(), V = D.clone().cross(U), n = o.seg ?? Math.max(1, Math.min(24, Math.round(len / (b.cell * 2)))), hu = t / 2, hv = (o.t2 ?? t) / 2, pos: number[] = [], nor: number[] = [], idx: number[] = [], p = new THREE.Vector3();
  for (const [nu, nv, su, sv] of [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]] as const) { const base = pos.length / 3; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { p.copy(A).addScaledVector(D, (len * i) / n).addScaledVector(U, (nu + su * s) * hu).addScaledVector(V, (nv + sv * s) * hv); pos.push(p.x, p.y, p.z); nor.push(U.x * nu + V.x * nv, U.y * nu + V.y * nv, U.z * nu + V.z * nv); } for (let i = 0; i < n; i++) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  guts(b).raw(build(pos, nor, idx), 0, 0, 0, color, o);
}
/** Thin round rod between two points. */
export function rod(b: SetBuilder, a: V3, e: V3, r: number, color: string, o: Look & { sides?: number; seg?: number } = {}): void {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...e).sub(A), len = D.length(), g = new THREE.CylinderGeometry(r, r, len, b.q === 'low' ? 4 : (o.sides ?? 6), o.seg ?? Math.max(1, Math.min(16, Math.round(len / (b.cell * 2)))), true);
  g.applyMatrix4(new THREE.Matrix4().compose(A.addScaledVector(D, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1))); guts(b).raw(g, 0, 0, 0, color, o);
}
export function torus(b: SetBuilder, x: number, y: number, z: number, R: number, r: number, color: string, o: Look & { seg?: number; sides?: number } = {}): void { const k = b.q === 'low' ? 0.6 : 1; guts(b).raw(new THREE.TorusGeometry(R, r, Math.max(4, Math.round((o.sides ?? 6) * k)), Math.max(8, Math.round((o.seg ?? 20) * k))), x, y, z, color, o); }
/** A dropped piece of clothing or a blanket: crumpled, higher in the middle. */
export function cloth(b: SetBuilder, x: number, y: number, z: number, w: number, d: number, color: string, o: Look & { h?: number; n?: number } = {}): void {
  const n = b.q === 'low' ? 3 : (o.n ?? 6), g = new THREE.PlaneGeometry(w, d, n, n); g.rotateX(-PI / 2); const p = g.attributes.position, h = o.h ?? 0.09;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w, v = p.getZ(i) / d, e = Math.max(0, 1 - 4 * Math.max(u * u, v * v)); p.setXYZ(i, p.getX(i) * (0.82 + b.rand() * 0.3), 0.008 + e * h * (0.35 + b.rand() * 0.95), p.getZ(i) * (0.82 + b.rand() * 0.3)); }
  g.computeVertexNormals(); guts(b).raw(g, x, y, z, color, { grain: 'fabric', ...o });
}
/** Someone lying under a sheet, head towards -z. */
export function sheetBody(b: SetBuilder, x: number, z: number, yaw: number, color = '#c9cdd0'): void {
  b.at(x, 0, z, yaw, () => {
    const k = b.q === 'low' ? 0.6 : 1, nx = Math.round(12 * k), nz = Math.round(26 * k), g = new THREE.PlaneGeometry(1.05, 2.25, nx, nz); g.rotateX(-PI / 2); const p = g.attributes.position, bump = (d: number, r: number, h: number) => h * Math.max(0, 1 - (d / r) ** 2) ** 0.7;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i); let h = bump(Math.hypot(X, Z + 0.86), 0.17, 0.25); h = Math.max(h, bump(Math.hypot(X / 1.45, (Z + 0.42) / 1.5), 0.24, 0.25)); if (Z > -0.5 && Z < 0.2) h = Math.max(h, bump(X / 1.25, 0.24, 0.21)); if (Z > 0.1 && Z < 0.9) h = Math.max(h, bump(Math.abs(X) - 0.1, 0.14, 0.16)); h = Math.max(h, bump(Math.hypot(Math.abs(X) - 0.12, Z - 0.88), 0.13, 0.24)); p.setY(i, Math.max(0.012, h) + Math.sin(X * 23 + Z * 9) * 0.006 + Math.sin(Z * 17 - X * 6) * 0.007 + (h < 0.02 ? b.rand() * 0.02 : 0)); }
    g.computeVertexNormals(); guts(b).raw(g, 0, 0, 0, color, { grain: 'fabric', scale: 2 });
  });
}
/** Part of a cylinder wall with a picture on it, for numbers and rust on tanks. angle 0 = +z. */
function curved(r: number, a0: number, a1: number, h: number, rect: Rect): THREE.BufferGeometry {
  const n = Math.max(2, Math.round((a1 - a0) / 0.16)), pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pos.push(Math.sin(a) * r, j * h, Math.cos(a) * r); nor.push(Math.sin(a), 0, Math.cos(a)); uv.push(rect[0] + (rect[2] - rect[0]) * (i / n), rect[1] + (rect[3] - rect[1]) * j); }
  for (let i = 0; i < n; i++) idx.push(i, i + 1, i + n + 1, i + 1, i + n + 2, i + n + 1); return build(pos, nor, idx, uv);
}

// ------------------------------------------------------------------ stamps: draw once, use everywhere
type Rect = [number, number, number, number];
export interface Stamp {
  /** Places the drawing. Same rules as b.paint: faces +z, turned by rotX, rotY, rotZ. */ put(x: number, y: number, z: number, w: number, h: number, o?: Look): void;
  /** Wraps the drawing around a cylinder. a = angle of the middle, 0 = +z. */ wrap(x: number, y: number, z: number, r: number, a: number, w: number, h: number, o?: Look): void;
}
export function stamp(b: SetBuilder, w: number, h: number, px: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): Stamp {
  const G = guts(b), list = () => (G.cur ? G.cur.paint : G.painted).chunks, n0 = list().length;
  b.paint(0, -60, 0, w, h, draw, { px }); const c = list().length > n0 ? list().pop()! : null, uv = c?.uv, r: Rect = [1, 1, 0, 0];
  if (uv) for (let i = 0; i < uv.length; i += 2) { r[0] = Math.min(r[0], uv[i]); r[2] = Math.max(r[2], uv[i]); r[1] = Math.min(r[1], uv[i + 1]); r[3] = Math.max(r[3], uv[i + 1]); }
  const batch = () => (G.cur ? G.cur.paint : G.painted); if (uv) (batch() as unknown as { verts: number }).verts -= uv.length / 2;
  return {
    put(x, y, z, W, H, o = {}) { if (!uv) return; const g = new THREE.PlaneGeometry(W, H, Math.max(1, Math.min(6, Math.round(W / (b.cell * 1.6)))), Math.max(1, Math.min(6, Math.round(H / (b.cell * 1.6))))), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, r[0] + u.getX(i) * (r[2] - r[0]), r[1] + u.getY(i) * (r[3] - r[1])); G.raw(g, x, y, z, '#ffffff', { finish: 'satin', ...o }, batch()); },
    wrap(x, y, z, R, a, W, H, o = {}) { if (uv) G.raw(curved(R, a - W / R / 2, a + W / R / 2, H, r), x, y, z, '#ffffff', { finish: 'satin', ...o }, batch()); },
  };
}
export const FONT = '"Saira Extra Condensed", "Arial Narrow", sans-serif';
/** Soft random dirt. */
export function smudge(c: CanvasRenderingContext2D, w: number, h: number, rgb: string, n: number, a: number, rnd: () => number): void {
  for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = (0.06 + rnd() * 0.3) * Math.min(w, h), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a * (0.4 + rnd() * 0.6)})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
}
/** Fades the outside of a drawing so no edge is seen. */
export function feather(c: CanvasRenderingContext2D, w: number, h: number): void {
  c.globalCompositeOperation = 'destination-in'; for (const [x0, y0, x1, y1] of [[0, 0, w, 0], [0, 0, 0, h]]) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, '#000'); g.addColorStop(0.75, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } c.globalCompositeOperation = 'source-over';
}
/** A handwritten line, wobbling, in a felt-pen look. */
export function hand(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, rnd: () => number): void {
  c.save(); c.translate(x, y); c.rotate((rnd() - 0.5) * 0.06); c.fillStyle = color; c.font = `600 ${size}px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(text, 0, 0); c.restore();
}
/** Chain-link or welded mesh drawn with see-through gaps. */
export function meshStamp(b: SetBuilder, w: number, h: number, kind: 'diamond' | 'square', px = 90, rgb = '120,128,134'): Stamp {
  return stamp(b, w, h, px, (c, W, H) => { c.strokeStyle = `rgba(${rgb},.95)`; c.lineWidth = kind === 'square' ? 1.7 : 1.3; const s = kind === 'square' ? px * 0.1 : px * 0.13; c.beginPath(); if (kind === 'square') { for (let x = s / 2; x < W; x += s) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = s / 2; y < H; y += s) { c.moveTo(0, y); c.lineTo(W, y); } } else for (let x = -H; x < W; x += s) { c.moveTo(x, 0); c.lineTo(x + H, H); c.moveTo(x + H, 0); c.lineTo(x, H); } c.stroke(); });
}
/** A pane of mesh that can be seen from both sides. */
export function pane(s: Stamp, x: number, y: number, z: number, w: number, h: number, yaw: number, o: Look = {}): void { s.put(x, y + h / 2, z, w, h, { ...o, rotY: yaw }); s.put(x, y + h / 2, z, w, h, { ...o, rotY: yaw + PI }); }

/** Papers, flyers and boarding passes on the floor. */
export function litter(b: SetBuilder, sheets: Stamp[], n: number, x0: number, z0: number, x1: number, z1: number, avoid?: (x: number, z: number) => boolean): void {
  const k = b.q === 'low' ? 0.4 : b.q === 'medium' ? 0.75 : 1;
  for (let i = 0; i < n * k; i++) { const x = b.rand(x0, x1), z = b.rand(z0, z1); if (avoid?.(x, z)) continue; const big = b.rand() > 0.35; b.pick(sheets).put(x, 0.008 + (i % 9) * 0.0014, z, big ? 0.21 : 0.1, big ? 0.297 : 0.21, { rotX: -PI / 2, rotY: b.rand(0, 7) }); }
}
export function paperStamps(b: SetBuilder): Stamp[] {
  const line = (c: CanvasRenderingContext2D, W: number, H: number, bg: string, n: number, ink: string) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = ink; for (let i = 0; i < n; i++) c.fillRect(W * 0.1, H * (0.16 + (i / n) * 0.74), W * (0.35 + b.rand() * 0.45), Math.max(1, H * 0.022)); };
  return [
    stamp(b, 0.21, 0.297, 170, (c, W, H) => { line(c, W, H, '#c9c8c0', 14, '#5a5c60'); c.fillStyle = '#7b2f2a'; c.fillRect(W * 0.1, H * 0.05, W * 0.5, H * 0.05); }),
    stamp(b, 0.21, 0.297, 170, (c, W, H) => { line(c, W, H, '#b7b4a8', 8, '#77736a'); smudge(c, W, H, '60,50,38', 5, 0.5, () => b.rand()); }),
    stamp(b, 0.21, 0.09, 220, (c, W, H) => { c.fillStyle = '#d3d6d8'; c.fillRect(0, 0, W, H); c.fillStyle = '#33506e'; c.fillRect(0, 0, W, H * 0.24); c.fillStyle = '#444'; for (let i = 0; i < 9; i++) c.fillRect(W * 0.78 + i * 1.6, H * 0.34, 1, H * 0.5); c.fillRect(W * 0.06, H * 0.45, W * 0.4, H * 0.12); c.fillRect(W * 0.06, H * 0.7, W * 0.25, H * 0.1); }),
  ];
}

// ------------------------------------------------------------------ luggage and clothes
const CASES = ['#1d2126', '#24303d', '#4c1f22', '#31403a', '#5a5148', '#151719', '#3a3f45', '#61422b', '#2b2f52', '#6d6f70', '#7a3a24', '#20343a'];
/** One suitcase. how: 'up' standing, 'flat' lying, 'open' lying open with clothes. near = full detail. */
export function suitcase(b: SetBuilder, x: number, z: number, yaw: number, how: 'up' | 'flat' | 'open', near = false, y = 0, color = b.pick(CASES)): void {
  const s = b.rand(0.82, 1.12), W = 0.46 * s, H = 0.68 * s, D = 0.26 * s, soft = b.rand() > 0.5, look: BoxLook = { grain: soft ? 'fabric' : 'panel', scale: soft ? undefined : 3, finish: soft ? 'matte' : 'satin', r: 0.035 }, trim = '#0e1012';
  b.at(x, y, z, yaw, () => {
    if (how === 'up') {
      cbox(b, 0, 0.05, 0, W, H, D, color, look); bar(b, [-W * 0.2, H + 0.1, 0], [W * 0.2, H + 0.1, 0], 0.03, trim);
      if (near) { for (const s2 of [-1, 1]) { cbox(b, s2 * W * 0.36, 0, 0, 0.05, 0.07, D * 0.8, trim); bar(b, [s2 * W * 0.2, H + 0.04, 0], [s2 * W * 0.2, H + 0.1, 0], 0.02, trim); cbox(b, s2 * W * 0.3, 0.05, 0, 0.03, H + 0.004, D + 0.012, trim, { r: 0.008 }); } if (soft) cbox(b, 0, 0.12, D / 2 + 0.02, W * 0.72, H * 0.42, 0.05, color, look); else for (const k of [-0.12, 0, 0.12]) cbox(b, k * W, 0.1, D / 2, 0.018, H * 0.84, 0.02, color, { finish: 'satin' }); if (b.rand() > 0.5) { bar(b, [-W * 0.22, H + 0.05, -0.05], [-W * 0.22, H + 0.42, -0.05], 0.014, '#8d9296', { finish: 'metal' }); bar(b, [W * 0.22, H + 0.05, -0.05], [W * 0.22, H + 0.42, -0.05], 0.014, '#8d9296', { finish: 'metal' }); bar(b, [-W * 0.24, H + 0.42, -0.05], [W * 0.24, H + 0.42, -0.05], 0.03, trim); } }
    } else if (how === 'flat') {
      cbox(b, 0, 0.01, 0, W, D, H, color, look); if (near) { for (const s2 of [-1, 1]) cbox(b, s2 * W * 0.3, 0.01, 0, 0.03, D + 0.01, H + 0.012, trim, { r: 0.008 }); bar(b, [-W * 0.18, D * 0.55, H / 2 + 0.035], [W * 0.18, D * 0.55, H / 2 + 0.035], 0.028, trim); cbox(b, -W * 0.3, 0.04, -H / 2 - 0.02, 0.05, 0.06, 0.05, trim); cbox(b, W * 0.3, 0.04, -H / 2 - 0.02, 0.05, 0.06, 0.05, trim); }
    } else {
      for (const s2 of [-1, 1]) { const cx = s2 * (W / 2 + 0.01); cbox(b, cx, 0, 0, W, D * 0.36, H, color, look); cbox(b, cx, D * 0.33, 0, W * 0.88, 0.016, H * 0.92, '#3c3a38', { grain: 'fabric' }); }
      cloth(b, -W * 0.5, D * 0.34, 0.02, W * 0.95, H * 0.9, b.pick(CLOTHES), { h: 0.16 }); if (b.rand() > 0.3) cloth(b, W * 0.55, D * 0.34, -0.05, W * 1.05, H * 0.8, b.pick(CLOTHES), { h: 0.1 }); cloth(b, W * 0.9, 0, H * 0.45, 0.5, 0.42, b.pick(CLOTHES)); if (near) cloth(b, -W * 1.1, 0, -H * 0.3, 0.45, 0.5, b.pick(CLOTHES));
    }
  });
}
export const CLOTHES = ['#6d2d2b', '#8f8a7e', '#33506b', '#9aa0a3', '#54603f', '#b08c5a', '#2b2b33', '#7a5268', '#a8a196', '#40566a'];
/** One small shoe. */
export function shoe(b: SetBuilder, x: number, z: number, yaw: number, color: string, s = 1): void { b.at(x, 0, z, yaw, () => { cbox(b, 0, 0, 0, 0.066, 0.016, 0.165, '#d9d5cb', { r: 0.008 }); cbox(b, 0, 0.012, 0.035, 0.06, 0.036, 0.09, color, { r: 0.018, grain: 'fabric' }); cbox(b, 0, 0.012, -0.042, 0.06, 0.062, 0.07, color, { r: 0.016, grain: 'fabric' }); cbox(b, 0, 0.066, -0.042, 0.036, 0.012, 0.046, '#1b1512'); cbox(b, 0, 0.044, 0.025, 0.044, 0.01, 0.034, '#efe9dc'); }, s); }
export function wheelchair(b: SetBuilder, x: number, z: number, yaw: number): void {
  b.at(x, 0, z, yaw, () => {
    const M: Look = { finish: 'chrome' }, c = '#9aa2a8'; for (const s of [-0.29, 0.29]) {
      torus(b, s, 0.3, -0.08, 0.285, 0.018, '#17191b', { rotY: PI / 2, seg: 26 }); torus(b, s * 1.12, 0.3, -0.08, 0.24, 0.009, c, { ...M, rotY: PI / 2, seg: 24, sides: 4 }); rod(b, [s - 0.02, 0.3, -0.08], [s + 0.02, 0.3, -0.08], 0.04, c, M);
      if (b.q !== 'low') for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; bar(b, [s, 0.3, -0.08], [s, 0.3 + Math.sin(a) * 0.28, -0.08 + Math.cos(a) * 0.28], 0.005, c, M); }
      torus(b, s * 0.9, 0.09, 0.36, 0.07, 0.018, '#17191b', { rotY: PI / 2 + 0.4, seg: 14 }); const t = s * 0.88; b.tube([[t, 0.09, 0.36], [t, 0.42, 0.33], [t, 0.46, 0.2], [t, 0.47, -0.2], [t, 0.95, -0.27], [t, 0.94, -0.4]], 0.012, c, { ...M, smooth: false }); b.tube([[t, 0.47, 0.2], [t, 0.68, 0.18], [t, 0.7, -0.22]], 0.012, c, { ...M, smooth: false }); cbox(b, t, 0.69, -0.02, 0.05, 0.03, 0.3, '#15171a'); bar(b, [t, 0.42, 0.33], [t, 0.14, 0.5], 0.018, c, M); cbox(b, t * 0.62, 0.12, 0.54, 0.15, 0.015, 0.16, '#24282c', { rotX: 0.2 });
    }
    cbox(b, 0, 0.44, 0, 0.5, 0.045, 0.42, '#23303c', { grain: 'leather' }); cbox(b, 0, 0.52, -0.25, 0.5, 0.4, 0.03, '#23303c', { grain: 'leather', rotX: -0.12 }); cloth(b, 0.05, 0.48, 0.05, 0.5, 0.6, '#7c5a4a', { h: 0.1 });
  });
}

// ------------------------------------------------------------------ workshop and yard things
export function pallet(b: SetBuilder, x: number, y: number, z: number, yaw: number, color = '#7d6748'): void { b.at(x, y, z, yaw, () => { for (let i = 0; i < 5; i++) cbox(b, 0, 0.115, -0.52 + i * 0.26, 1.2, 0.022, 0.13, color, { grain: 'wood', r: 0.004 }); for (const s of [-0.52, 0, 0.52]) cbox(b, s, 0, 0, 0.1, 0.115, 1.14, color, { grain: 'wood', r: 0.005 }); }); }
export function woodCrate(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, color = '#7b6443', solid = false): void {
  b.at(x, y, z, yaw, () => { cbox(b, 0, 0, 0, w - 0.03, h, d - 0.03, color, { grain: 'wood', solid }); if (b.q === 'low') return; const t = 0.022, c = '#94794f', L: BoxLook = { grain: 'wood', r: 0.004 }; for (const sz of [-1, 1]) { for (const yy of [0.02, h - 0.1]) cbox(b, 0, yy, sz * (d / 2), w, 0.08, t, c, L); for (const sx of [-1, 1]) cbox(b, sx * (w / 2 - 0.05), 0.1, sz * (d / 2), 0.08, h - 0.2, t, c, L); } for (const sx of [-1, 1]) for (const yy of [0.02, h - 0.1]) cbox(b, sx * (w / 2), yy, 0, t, 0.08, d - 0.03, c, L); });
}
export function carton(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, color = '#8d7452'): void { b.at(x, y, z, yaw, () => { cbox(b, 0, 0, 0, w, h, d, color, { grain: 'plaster', r: 0.008 }); cbox(b, 0, h - 0.001, 0, 0.05, 0.004, d * 0.98, '#b9a67c', { finish: 'satin' }); }); }
export function drum(b: SetBuilder, x: number, z: number, color: string, y = 0, rust = true): void { b.cyl(x, y, z, 0.29, 0.88, color, { sides: 18, grain: rust ? 'rust' : 'plaster', finish: 'satin', solid: false }); for (const k of [0.02, 0.3, 0.58, 0.85]) torus(b, x, y + k, z, 0.29, 0.013, color, { rotX: PI / 2, seg: 18, sides: 4, grain: 'rust' }); if (b.q !== 'low') b.cyl(x + 0.16, y + 0.88, z, 0.035, 0.02, '#22262a', { sides: 8 }); }
export function jerrycan(b: SetBuilder, x: number, y: number, z: number, yaw: number, color = '#4a5236'): void { b.at(x, y, z, yaw, () => { cbox(b, 0, 0, 0, 0.35, 0.42, 0.165, color, { r: 0.03, grain: 'rust', scale: 2, finish: 'satin' }); for (const s of [-0.05, 0.01, 0.07]) bar(b, [s - 0.05, 0.48, 0], [s + 0.03, 0.48, 0], 0.018, color); bar(b, [-0.11, 0.41, 0], [-0.11, 0.485, 0], 0.02, color); bar(b, [0.1, 0.41, 0], [0.1, 0.485, 0], 0.02, color); b.cyl(-0.15, 0.4, 0, 0.03, 0.07, '#25282b', { sides: 8, rotZ: 0.5 }); if (b.q !== 'low') for (const s of [-1, 1]) { bar(b, [-0.12, 0.08, s * 0.084], [0.12, 0.34, s * 0.084], 0.014, color); bar(b, [0.12, 0.08, s * 0.084], [-0.12, 0.34, s * 0.084], 0.014, color); } }); }
export function can(b: SetBuilder, x: number, y: number, z: number, color: string, h = 0.11): void { b.cyl(x, y, z, 0.037, h, color, { sides: 10, finish: 'satin' }); b.cyl(x, y + h, z, 0.034, 0.004, '#a5abb0', { sides: 10, finish: 'metal' }); }
export function tyre(b: SetBuilder, x: number, y: number, z: number, flat = true, s = 1, yaw = 0): void { torus(b, x, y + (flat ? 0.1 * s : 0.33 * s), z, 0.24 * s, 0.1 * s, '#16181a', { rotX: flat ? PI / 2 : 0, rotY: flat ? 0 : yaw, seg: 20, sides: 8, grain: 'leather' }); }
export function bucket(b: SetBuilder, x: number, y: number, z: number, color = '#6f7a80'): void { b.cyl(x, y, z, 0.11, 0.26, color, { r2: 0.15, sides: 14, open: true, finish: 'satin' }); b.cyl(x, y + 0.02, z, 0.12, 0.004, '#111', { sides: 12 }); torus(b, x, y + 0.26, z, 0.15, 0.008, color, { rotX: PI / 2, seg: 14, sides: 4 }); }
export function extinguisher(b: SetBuilder, x: number, y: number, z: number): void { b.cyl(x, y, z, 0.075, 0.44, '#8d1f1a', { sides: 12, finish: 'gloss' }); b.sphere(x, y + 0.44, z, 0.075, '#8d1f1a', { detail: 10, finish: 'gloss' }); cbox(b, x, y + 0.5, z, 0.04, 0.07, 0.04, '#17191b'); bar(b, [x, y + 0.55, z], [x + 0.13, y + 0.58, z], 0.022, '#17191b'); b.tube([[x, y + 0.52, z], [x - 0.12, y + 0.44, z], [x - 0.1, y + 0.2, z]], 0.012, '#17191b'); }
export function mug(b: SetBuilder, x: number, y: number, z: number, color: string): void { b.cyl(x, y, z, 0.04, 0.09, color, { sides: 10, finish: 'gloss' }); b.cyl(x, y + 0.088, z, 0.034, 0.004, '#1a120c', { sides: 10 }); if (b.q === 'high') torus(b, x + 0.05, y + 0.045, z, 0.025, 0.006, color, { seg: 10, sides: 4 }); }
/** A candle in a jar with a real little glow. */
export function candle(b: SetBuilder, x: number, y: number, z: number, h: number, lit: Channel | null, power = 0.35, range = 2.4): void { b.cyl(x, y, z, 0.028, h, '#cfc3a4', { sides: 8 }); if (lit) { b.sphere(x, y + h + 0.018, z, 0.011, '#ffcf7a', { detail: 6, squash: 2, glow: 1, ch: lit }); if (power) b.light({ at: [x, y + h + 0.06, z], color: '#ffa64a', power, range, ch: lit, halo: 0.4, shadow: false }); } }
export function ladder(b: SetBuilder, x: number, z: number, y0: number, y1: number, yaw: number, cage: boolean, color = '#8b9094'): void {
  b.at(x, 0, z, yaw, () => { const o: Look = { finish: 'metal' }; for (const s of [-0.22, 0.22]) bar(b, [s, y0, 0], [s, y1 + 1, 0], 0.04, color, o); const n = b.q === 'low' ? 0.6 : 0.3; for (let y = y0 + 0.3; y < y1 + 0.2; y += n) bar(b, [-0.22, y, 0], [0.22, y, 0], 0.025, color, { ...o, seg: 1 }); if (cage) { const step = b.q === 'low' ? 2.4 : 1.2, P = (y: number): V3[] => [[-0.24, y, 0], [-0.36, y, 0.3], [-0.2, y, 0.62], [0.2, y, 0.62], [0.36, y, 0.3], [0.24, y, 0]]; for (let y = y0 + 2.3; y < y1 + 1.1; y += step) { const q = P(y); for (let i = 1; i < q.length; i++) bar(b, q[i - 1], q[i], 0.03, color, { ...o, seg: 1 }); } if (b.q !== 'low') for (const i of [1, 2, 3, 4]) { const a = P(y0 + 2.3)[i]; bar(b, a, [a[0], y1 + 1, a[2]], 0.025, color, o); } } });
}
/** Pipe with collars. Points must be straight runs. */
export function pipe(b: SetBuilder, pts: V3[], r: number, color: string, o: Look & { flange?: number } = {}): void {
  for (let i = 1; i < pts.length; i++) rod(b, pts[i - 1], pts[i], r, color, { grain: 'rust', finish: 'satin', sides: 10, ...o }); for (let i = 1; i < pts.length - 1; i++) b.sphere(...pts[i], r * 1.06, color, { grain: 'rust', finish: 'satin', detail: 10, ...o });
  const f = o.flange ?? 3; if (f && b.q !== 'low') for (let i = 1; i < pts.length; i++) { const A = new THREE.Vector3(...pts[i - 1]), B = new THREE.Vector3(...pts[i]), L = A.distanceTo(B), D = B.clone().sub(A).normalize(); for (let s = f / 2; s < L; s += f) { const p = A.clone().addScaledVector(D, s), q = p.clone().addScaledVector(D, 0.07); rod(b, [p.x, p.y, p.z], [q.x, q.y, q.z], r * 1.55, color, { grain: 'rust', finish: 'satin', sides: 10, seg: 1 }); } }
}
/** Gate valve with a hand wheel, standing on a pipe at height y. */
export function valve(b: SetBuilder, x: number, y: number, z: number, s: number, wheel = '#8f2a20', yaw = 0): void { b.at(x, y, z, yaw, () => { cbox(b, 0, -0.17, 0, 0.3, 0.34, 0.26, '#49505a', { r: 0.05, grain: 'rust', finish: 'satin' }); b.cyl(0, 0.16, 0, 0.1, 0.16, '#49505a', { r2: 0.05, sides: 10, grain: 'rust' }); rod(b, [0, 0.3, 0], [0, 0.52, 0], 0.018, '#aab0b4', { finish: 'metal' }); torus(b, 0, 0.46, 0, 0.17, 0.018, wheel, { rotX: PI / 2, seg: 20, finish: 'satin' }); for (const a of [0, 1.05, 2.09]) bar(b, [-Math.cos(a) * 0.17, 0.46, -Math.sin(a) * 0.17], [Math.cos(a) * 0.17, 0.46, Math.sin(a) * 0.17], 0.018, wheel, { seg: 1 }); }, s); }

// ------------------------------------------------------------------ fire, sparks, steam
const NOISE = 'float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }';
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** Living flames that always face the camera. Bottom centre at x, y, z. */
export function flames(b: SetBuilder, list: { at: V3; w: number; h: number }[], ch: Channel): void {
  const pos: number[] = [], off: number[] = [], uv: number[] = [], idx: number[] = [];
  list.forEach((f, k) => { const p = b.world(...f.at); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(p.x, p.y, p.z); off.push((u - 0.5) * f.w, v * f.h, k); uv.push(u, v); } const i = k * 4; idx.push(i, i + 1, i + 2, i, i + 2, i + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(off, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const u = { uT: { value: 0 }, uE: { value: 1 } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aO; varying vec2 vU; varying float vS; void main(){ vU=uv; vS=aO.z; vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vec3 w=position+r*aO.x+vec3(0.,aO.y,0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `uniform float uT,uE; varying vec2 vU; varying float vS; ${NOISE} void main(){ vec2 p=vec2(vU.x*2.-1.,vU.y); float t=uT*1.9+vS*7.; float n=n2(vec2(p.x*2.6,p.y*3.-t))*.6+n2(vec2(p.x*6.+3.,p.y*6.5-t*1.7))*.4; float s=p.x+(n-.5)*.9*p.y; float w=(1.-p.y)*.78+.05; float f=smoothstep(w,w*.12,abs(s))*smoothstep(1.,.2,p.y+(n-.35)*.85)*smoothstep(0.,.07,p.y); vec3 c=mix(vec3(1.7,.28,.03),vec3(3.2,1.6,.45),smoothstep(.25,.95,f)); gl_FragColor=vec4(c*f*uE,1.);${OUT}}` }));
  m.frustumCulled = false; m.renderOrder = 5; b.add(m); const i = CHANNELS.indexOf(ch); b.each((_d, t) => { u.uT.value = t; u.uE.value = Math.min(1.3, b.u.uChE.value[i]); });
}
/** Sparks rising from a fire. */
export function sparks(b: SetBuilder, at: V3, n: number, spread: number, height: number, ch: Channel): void {
  if (b.q === 'low') n = Math.round(n * 0.4); const p = b.world(...at), a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = b.rand(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const u = { uT: { value: 0 }, uE: { value: 1 }, uP: { value: p }, uS: { value: new THREE.Vector2(spread, height) } }, m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uT; uniform vec3 uP; uniform vec2 uS; varying float vA; void main(){ float l=fract(position.y+uT*(.16+.24*position.x)); float a=position.z*6.28+uT*(position.x-.5)*2.; vec3 w=uP+vec3(cos(a)*uS.x*(.25+l)+sin(uT*2.+position.x*30.)*.09*l+l*l*.5, l*uS.y, sin(a)*uS.x*(.25+l)); vec4 mv=viewMatrix*vec4(w,1.); vA=(1.-l)*smoothstep(0.,.05,l)*step(.35,fract(position.z*7.+uT*.3)); gl_Position=projectionMatrix*mv; gl_PointSize=min(9.,(1.+position.x)*17./max(1.,-mv.z)); }',
    fragmentShader: `uniform float uE; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(3.,1.1,.22)*smoothstep(1.,.1,d)*vA*uE,1.);${OUT}}` }));
  m.frustumCulled = false; m.renderOrder = 6; b.add(m); const i = CHANNELS.indexOf(ch); b.each((_d, t) => { u.uT.value = t; u.uE.value = Math.min(1.2, b.u.uChE.value[i]); });
}
/** Steam or smoke that rises and thins out. Lit by the fill light and one channel. */
export function steam(b: SetBuilder, list: { at: V3; size: number; rise: number; drift?: V3; power?: number; color?: string }[], ch: Channel): void {
  const per = b.q === 'low' ? 4 : 8, pos: number[] = [], a0: number[] = [], a1: number[] = [], c0: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const s of list) { const p = b.world(...s.at), d = s.drift ?? [0.3, 0, 0.1], c = col(s.color ?? '#ffffff'); for (let k = 0; k < per; k++) { const base = pos.length / 3, sd = b.rand(); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(p.x, p.y, p.z); a0.push(k / per, s.size, s.rise, sd); a1.push(d[0], d[2], s.power ?? 0.3); c0.push(c.r, c.g, c.b); uv.push(x, y); } idx.push(base, base + 1, base + 2, base, base + 2, base + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('a0', new THREE.Float32BufferAttribute(a0, 4)); g.setAttribute('a1', new THREE.Float32BufferAttribute(a1, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c0, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const u = { uT: { value: 0 }, uSky: b.u.uSky, uL: { value: b.u.uCh.value[CHANNELS.indexOf(ch)] } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 a0; attribute vec3 a1,aC; uniform float uT; varying vec2 vU; varying float vA,vS; varying vec3 vC; void main(){ float l=fract(a0.x+uT*.07*(1.+a0.w*.3)); vU=uv; vS=a0.w*20.; vC=aC; vA=a1.z*smoothstep(0.,.18,l)*(1.-l)*(1.-l); vec4 mv=viewMatrix*vec4(position+vec3(a1.x*l+sin(l*5.+a0.w*9.)*.12,l*a0.z,a1.y*l),1.); float s=a0.y*(.25+l*1.1); mv.xy+=uv*s; vA*=smoothstep(.3,2.,-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: `uniform float uT; uniform vec3 uSky,uL; varying vec2 vU; varying float vA,vS; varying vec3 vC; ${NOISE} void main(){ float d=length(vU); float n=n2(vU*1.7+vec2(vS,-uT*.25+vS))*.65+n2(vU*4.+vec2(vS*2.,-uT*.4))*.35; float a=smoothstep(1.,.15,d)*smoothstep(.18,.85,n+.25*(1.-d))*vA; gl_FragColor=vec4((uSky*1.6+uL*.42)*vC,a);${OUT}}` }));
  m.frustumCulled = false; m.renderOrder = 4; b.add(m); b.each((_d, t) => { u.uT.value = t; });
}
