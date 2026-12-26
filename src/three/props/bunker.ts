// Parts shared by the underground places (Haven Point, The Meridian) and the polar plateau:
// many-sided halls, doors, lamps, plants, beds, paper and handwriting.
import * as THREE from 'three';
import type { Channel, Look, SetBuilder, V3 } from '../kit';

export const TAU = Math.PI * 2;
type C2 = CanvasRenderingContext2D;

// ------------------------------------------------------------------ geometry
/** Collects flat four-sided faces, each divided so that baked light has somewhere to land. */
export class Quads {
  pos: number[] = []; nor: number[] = []; idx: number[] = [];
  /** Corners counter-clockwise as seen from the front. */
  quad(a: V3, b: V3, c: V3, d: V3, cell = 0.9, n?: V3): void {
    const len = (p: V3, q: V3) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), su = Math.max(1, Math.min(40, Math.round(Math.max(len(a, b), len(d, c)) / cell))), sv = Math.max(1, Math.min(40, Math.round(Math.max(len(a, d), len(b, c)) / cell)));
    let N = n; if (!N) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z) || 1; N = [x / l, y / l, z / l]; }
    const base = this.pos.length / 3;
    for (let j = 0; j <= sv; j++) for (let i = 0; i <= su; i++) { const s = i / su, t = j / sv; for (let k = 0; k < 3; k++) this.pos.push((a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t); this.nor.push(...N); }
    for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) { const p = base + j * (su + 1) + i; this.idx.push(p, p + 1, p + su + 1, p + 1, p + su + 2, p + su + 1); }
  }
  geo(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setIndex(this.idx); return g; }
}
/** Runs fn in a frame on a ring: +z looks at the middle, +x is to the right when you face the wall. Angle 0 is +z, a quarter turn is +x. */
export function onRing(b: SetBuilder, angle: number, r: number, fn: () => void, y = 0): void { b.at(Math.sin(angle) * r, y, Math.cos(angle) * r, angle + Math.PI, fn); }
export const polar = (angle: number, r: number): [number, number] => [Math.sin(angle) * r, Math.cos(angle) * r];

/** Inside faces of a hall with n flat walls. r = distance from the middle to a wall. Wall 0 is at +z, and they go round towards +x. */
export function polyWall(b: SetBuilder, n: number, r: number, y0: number, y1: number, color: string, look: Look = {}, o: { skip?: number[]; only?: number[]; out?: boolean; cell?: number; r2?: number } = {}): void {
  const q = new Quads(), R = r / Math.cos(Math.PI / n), R2 = (o.r2 ?? r) / Math.cos(Math.PI / n), cell = o.cell ?? b.cell * 1.35;
  for (let i = 0; i < n; i++) {
    if (o.skip?.includes(i) || (o.only && !o.only.includes(i))) continue;
    const a = (i / n) * TAU, [lx, lz] = polar(a + Math.PI / n, R), [rx, rz] = polar(a - Math.PI / n, R), [lX, lZ] = polar(a + Math.PI / n, R2), [rX, rZ] = polar(a - Math.PI / n, R2);
    if (o.out) q.quad([rx, y0, rz], [lx, y0, lz], [lX, y1, lZ], [rX, y1, rZ], cell); else q.quad([lx, y0, lz], [rx, y0, rz], [rX, y1, rZ], [lX, y1, lZ], cell);
  }
  b.geo(q.geo(), 0, 0, 0, color, look);
}
/** A flat many-sided ring: a gallery floor (up) or its underside. */
export function polyRing(b: SetBuilder, n: number, r0: number, r1: number, y: number, up: boolean, color: string, look: Look = {}, o: { skip?: number[]; only?: number[]; cell?: number } = {}): void {
  const q = new Quads(), k = 1 / Math.cos(Math.PI / n), cell = o.cell ?? b.cell * 1.35;
  for (let i = 0; i < n; i++) {
    if (o.skip?.includes(i) || (o.only && !o.only.includes(i))) continue;
    const a = (i / n) * TAU, h = Math.PI / n, [ax, az] = polar(a + h, r0 * k), [bx, bz] = polar(a - h, r0 * k), [cx, cz] = polar(a - h, r1 * k), [dx, dz] = polar(a + h, r1 * k);
    if (up) q.quad([ax, y, az], [bx, y, bz], [cx, y, cz], [dx, y, dz], cell, [0, 1, 0]); else q.quad([dx, y, dz], [cx, y, cz], [bx, y, bz], [ax, y, az], cell, [0, -1, 0]);
  }
  b.geo(q.geo(), 0, 0, 0, color, look);
}
/** Light blockers for a round or many-sided wall, made of small upright boxes behind the visible face. */
export function wallBlock(b: SetBuilder, r: number, y0: number, y1: number, o: { step?: number; gaps?: [number, number][] } = {}): void {
  const s = o.step ?? 1.5, n = Math.ceil((TAU * r) / s);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (o.gaps?.some(([c, w]) => Math.abs(((a - c + Math.PI * 3) % TAU) - Math.PI) < w)) continue; const [x, z] = polar(a, r + s * 0.72), p = b.world(x, 0, z); b.occluders.push(new THREE.Box3(new THREE.Vector3(p.x - s * 0.55, y0, p.z - s * 0.55), new THREE.Vector3(p.x + s * 0.55, y1, p.z + s * 0.55))); }
}
/** Light blockers for a flat ring such as a gallery floor. */
export function slabBlock(b: SetBuilder, r0: number, r1: number, y0: number, y1: number, step = 1.6): void {
  for (let z = -r1 + step / 2; z < r1; z += step) {
    let from: number | null = null;
    for (let x = -r1; x <= r1 + step; x += step / 2) { const d = Math.hypot(x, z), inside = d < r1 && d > r0 && x <= r1; if (inside && from === null) from = x; if (!inside && from !== null) { b.occluders.push(new THREE.Box3(new THREE.Vector3(from - step / 4, y0, z - step / 2), new THREE.Vector3(x - step / 4, y1, z + step / 2))); from = null; } }
  }
}
/** Stops the player along a line that is not parallel to an axis (a plain b.wall would block a far too big square). */
export function fence(b: SetBuilder, x0: number, z0: number, x1: number, z1: number, t = 0.3): void { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / t)); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, p = b.world(x0 + (x1 - x0) * k, 0, z0 + (z1 - z0) * k); b.colliders.push({ x0: p.x - t * 0.6, z0: p.z - t * 0.6, x1: p.x + t * 0.6, z1: p.z + t * 0.6 }); } }
/** Adds a light blocker by hand. */
export const block = (b: SetBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void => { b.occluders.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1))); };

/** A tapering branch, horn or root through points. */
export function limb(b: SetBuilder, pts: V3[], r0: number, r1: number, color: string, look: Look = {}, sides = 7): void {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = Math.max(2, (pts.length - 1) * (b.q === 'low' ? 1 : 3)), sd = b.q === 'low' ? 5 : sides, fr = c.computeFrenetFrames(n), pos: number[] = [], nor: number[] = [], idx: number[] = [], v = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, v); const r = r0 + (r1 - r0) * (i / n); for (let j = 0; j <= sd; j++) { const a = (j / sd) * TAU; d.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); pos.push(v.x + d.x * r, v.y + d.y * r, v.z + d.z * r); nor.push(d.x, d.y, d.z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < sd; j++) { const p = i * (sd + 1) + j; idx.push(p, p + 1, p + sd + 1, p + 1, p + sd + 2, p + sd + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); b.geo(g, 0, 0, 0, color, look);
}
/** A cloud of small leaves (or paper scraps). Lit as if it were a soft ball, so it looks full. */
export function leaves(b: SetBuilder, x: number, y: number, z: number, r: V3, n: number, size: number, color: string, look: Look = {}): void {
  const m = Math.round(n * (b.q === 'low' ? 0.4 : b.q === 'medium' ? 0.75 : 1)), pos: number[] = [], nor: number[] = [], idx: number[] = [], k = b.q === 'low' ? 1.45 : 1, v = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < m; i++) {
    do v.set(b.rand(-1, 1), b.rand(-1, 1), b.rand(-1, 1)); while (v.lengthSq() > 1 || v.lengthSq() < 0.16);
    o.copy(v).normalize(); o.y += 0.25; o.normalize(); u.set(b.rand(-1, 1), b.rand(-0.7, 0.4), b.rand(-1, 1)).normalize(); w.crossVectors(u, o).normalize(); const s = size * k * b.rand(0.7, 1.25), px = x + v.x * r[0], py = y + v.y * r[1], pz = z + v.z * r[2], p = i * 4;
    for (const [e, f] of [[-1, 0], [0, -0.42], [1, 0], [0, 0.42]]) { pos.push(px + (u.x * e + w.x * f) * s, py + (u.y * e + w.y * f) * s, pz + (u.z * e + w.z * f) * s); nor.push(o.x, o.y, o.z); }
    idx.push(p, p + 1, p + 2, p, p + 2, p + 3, p, p + 2, p + 1, p, p + 3, p + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); b.geo(g, 0, 0, 0, color, look);
}
/** Hanging or lying cloth, seen from both sides. Top edge at y, centred on x. f moves a point: (u 0..1, v 0..1 from the top) => [dx, dy, dz]. */
export function cloth(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, color: string, look: Look = {}, f: (u: number, v: number) => V3 = (u, v) => [0, 0, Math.sin(u * 7) * 0.03 * v], grid: [number, number] = [6, 4]): void {
  const nu = b.q === 'low' ? Math.ceil(grid[0] / 2) : grid[0], nv = b.q === 'low' ? Math.ceil(grid[1] / 2) : grid[1], pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, d = f(u, v); pos.push(x + (u - 0.5) * w + d[0], y - v * h + d[1], z + d[2]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = j * (nu + 1) + i; idx.push(p + nu + 1, p + nu + 2, p, p + nu + 2, p + 1, p); }
  const mk = (flip: boolean) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const id = flip ? idx.flatMap((_, i) => (i % 3 === 0 ? [idx[i], idx[i + 2], idx[i + 1]] : [])) : idx.slice(); g.setIndex(id); g.computeVertexNormals(); b.geo(g, 0, 0, 0, color, { grain: 'fabric', ...look }); };
  mk(false); mk(true);
}

// ------------------------------------------------------------------ paint
const FIRST = 'Ana Bram Cleo Dov Esra Finn Greta Hugo Ines Jan Kofi Lea Milo Nadia Oren Petra Quin Rosa Sami Tove Uma Viktor Wren Yara Zane Alma Boris Celia Dina Emil Freya Goran Hana Ivo Jonas Kira Luca Mina Nils Olga Pavel Ruth Stefan Tilda Vera'.split(' ');
const LAST = 'Abel Brandt Costa Dahl Egan Fischer Grau Holm Ivers Jansen Kovac Lund Moreau Novak Okoro Pinto Reiss Sato Tamm Urban Varga Weiss Young Zeller Ames Boyle Cano Drexler Eide Fonseca Hale Ito Kemp Laine Marsh Noor Olsen Petit Rowe Silva Toth Vance'.split(' ');
export const person = (b: SetBuilder): string => `${b.pick(FIRST)} ${b.pick(LAST)}`;
export const COND = '"Saira Extra Condensed", "Arial Narrow", sans-serif', HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
/** Lines that look like handwriting from a step away. */
export function scribble(c: C2, b: SetBuilder, x: number, y: number, w: number, h: number, lines: number, color: string, fill = 0.85): void {
  c.strokeStyle = color; const lh = h / lines; c.lineWidth = Math.max(0.6, lh * 0.09);
  for (let l = 0; l < lines; l++) { let px = x; const end = x + w * (l === lines - 1 ? b.rand(0.2, 0.7) : b.rand(fill, 1)), by = y + lh * (l + 0.7); while (px < end) { const wl = lh * b.rand(0.8, 2.6); c.beginPath(); c.moveTo(px, by); for (let i = 1; i <= 5; i++) c.lineTo(px + (wl * i) / 5, by - lh * (i % 2 ? b.rand(0.15, 0.55) : b.rand(-0.08, 0.1))); c.stroke(); px += wl + lh * 0.4; } }
}
/** Soft dirt: many see-through blots. */
export function grime(c: C2, b: SetBuilder, w: number, h: number, n: number, rgb: string, a = 0.1): void { for (let i = 0; i < n; i++) { const x = b.rand(0, w), y = b.rand(0, h), r = b.rand(0.05, 0.3) * Math.min(w, h), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } }
/** Dark water marks running down a wall. Put it in a frame that looks out of the wall. */
export function streaks(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, o: { rgb?: string; a?: number; n?: number; rotY?: number } = {}): void {
  b.paint(x, y, z, w, h, (c, W, H) => { for (let i = 0; i < (o.n ?? 9); i++) { const px = b.rand(0.05, 0.95) * W, pw = b.rand(0.01, 0.06) * W, l = b.rand(0.35, 1) * H, g = c.createLinearGradient(0, 0, 0, l), s = c.createLinearGradient(px - pw, 0, px + pw, 0); g.addColorStop(0, `rgba(${o.rgb ?? '12,12,12'},${o.a ?? 0.35})`); g.addColorStop(1, `rgba(${o.rgb ?? '12,12,12'},0)`); void s; c.fillStyle = g; c.beginPath(); c.moveTo(px - pw, 0); c.quadraticCurveTo(px - pw * 0.4, l * 0.5, px, l); c.quadraticCurveTo(px + pw * 0.4, l * 0.5, px + pw, 0); c.fill(); } }, { px: 45, rotY: o.rotY });
}
/** A dark patch on the floor: wear, damp, old oil. */
export function patch(b: SetBuilder, x: number, y: number, z: number, w: number, d: number, rgb = '10,9,8', a = 0.3): void { b.paint(x, y, z, w, d, (c, W, H) => { for (let i = 0; i < 9; i++) { const r = Math.min(W, H) * b.rand(0.12, 0.3), px = W / 2 + b.rand(-0.5, 0.5) * (W - 2 * r), py = H / 2 + b.rand(-0.5, 0.5) * (H - 2 * r), g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); } }, { px: 26, rotX: -Math.PI / 2, rotY: b.rand(0, 3) }); }
/** Project Nightfall: a half circle standing on a line. */
export function halfCircle(c: C2, x: number, y: number, r: number, color: string): void { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.fill(); c.fillRect(x - r * 1.7, y + r * 0.16, r * 3.4, r * 0.2); }
/** A sheet of paper with writing, lying down (rotX) or on a wall. kind: note, form, list, map, photo. */
export function paper(b: SetBuilder, x: number, y: number, z: number, o: Look & { w?: number; h?: number; kind?: 'note' | 'form' | 'list' | 'photo'; tone?: string } = {}): void {
  b.paint(x, y, z, o.w ?? 0.21, o.h ?? 0.29, (c, W, H) => {
    c.fillStyle = o.tone ?? b.pick(['#d9d2bd', '#cfc9b8', '#e0dccb', '#c9bf9f']); c.fillRect(0, 0, W, H); const k = o.kind ?? b.pick(['note', 'form', 'list']);
    if (k === 'photo') { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8d8a7c'); g.addColorStop(0.6, '#5a564b'); g.addColorStop(1, '#2f2c27'); c.fillStyle = g; c.fillRect(W * 0.08, H * 0.07, W * 0.84, H * 0.74); c.fillStyle = '#25221e'; for (let i = 0; i < 3; i++) { const px = W * (0.28 + i * 0.22), s = H * b.rand(0.09, 0.12); c.beginPath(); c.arc(px, H * 0.42, s * 0.5, 0, 7); c.fill(); c.fillRect(px - s * 0.7, H * 0.48, s * 1.4, H * 0.33); } return; }
    if (k === 'form') { c.fillStyle = '#5b5a55'; c.fillRect(W * 0.1, H * 0.07, W * 0.5, H * 0.03); c.fillStyle = 'rgba(40,40,40,.4)'; for (let i = 0; i < 9; i++) c.fillRect(W * 0.1, H * (0.18 + i * 0.08), W * 0.8, 1); }
    scribble(c, b, W * 0.1, H * (k === 'form' ? 0.14 : 0.06), W * 0.8, H * (k === 'form' ? 0.72 : 0.84), k === 'list' ? 14 : 9, 'rgba(28,30,44,.75)', k === 'list' ? 0.3 : 0.8);
  }, { px: 150, finish: 'matte', ...o });
}
/** A number of sheets thrown on a floor or table. */
export function litter(b: SetBuilder, x: number, y: number, z: number, w: number, d: number, n: number): void { for (let i = 0; i < n; i++) paper(b, x + b.rand(-w / 2, w / 2), y + 0.004 + i * 0.0015, z + b.rand(-d / 2, d / 2), { rotX: -Math.PI / 2, rotY: b.rand(0, TAU) }); }

// ------------------------------------------------------------------ lamps
/** A round metal shade on a cord. y is the lower edge of the shade. */
export function pendant(b: SetBuilder, x: number, y: number, z: number, top: number, o: { color?: string; power?: number; range?: number; ch?: Channel; r?: number; shade?: string; halo?: number; angle?: number } = {}): void {
  const r = o.r ?? 0.3, ch = o.ch ?? 'main', col = o.color ?? '#ffb565'; b.cyl(x, y + r * 0.75, z, 0.008, top - y - r * 0.75, '#15130f', { solid: false, sides: 5 });
  b.lathe([[r, 0], [r * 0.96, r * 0.1], [r * 0.55, r * 0.42], [r * 0.2, r * 0.62], [r * 0.16, r * 0.9], [0.01, r * 0.92]], x, y, z, o.shade ?? '#2d3a33', { finish: 'satin', sides: 18 });
  b.lathe([[0.01, r * 0.6], [r * 0.5, r * 0.4], [r * 0.93, r * 0.09], [r * 0.99, 0]], x, y - 0.002, z, '#f2e2c4', { glow: 0.07, ch, sides: 18 }); b.sphere(x, y + r * 0.2, z, r * 0.24, '#ffe6bd', { glow: 0.55, ch, detail: 9 });
  b.light({ at: [x, y - 0.04, z], color: col, power: o.power ?? 5.5, range: o.range ?? 8, ch, halo: o.halo ?? 0.55, ...(o.angle ? { aim: [x, y - 3, z] as V3, angle: o.angle } : {}) });
}
/** A caged ship's lamp on a wall. Use it in a frame that looks out of the wall. */
export function bulkhead(b: SetBuilder, x: number, y: number, z: number, o: { color?: string; power?: number; range?: number; ch?: Channel; halo?: number; dead?: boolean } = {}): void {
  const ch = o.ch ?? 'main', col = o.color ?? '#ffb766'; b.cyl(x, y - 0.03, z + 0.03, 0.13, 0.06, '#2b2d2c', { rotX: Math.PI / 2, solid: false, sides: 14, finish: 'satin' }); b.sphere(x, y, z + 0.06, 0.095, o.dead ? '#3b3a36' : '#fff0cf', { glow: o.dead ? 0 : 0.5, ch, detail: 10 });
  if (b.q !== 'low') { for (let i = 0; i < 3; i++) b.tube([[x - 0.11, y - 0.06 + i * 0.06, z + 0.06], [x - 0.07, y - 0.06 + i * 0.06, z + 0.16], [x + 0.07, y - 0.06 + i * 0.06, z + 0.16], [x + 0.11, y - 0.06 + i * 0.06, z + 0.06]], 0.006, '#23211e', { sides: 4 }); }
  if (!o.dead) b.light({ at: [x, y, z + 0.24], color: col, power: o.power ?? 4.5, range: o.range ?? 6, ch, halo: o.halo ?? 0.55 });
}
/** A bare tube lamp hanging under a ceiling, along x. y is the lamp height. */
export function tube(b: SetBuilder, x: number, y: number, z: number, len: number, o: { color?: string; power?: number; range?: number; ch?: Channel; halo?: number; dead?: boolean; glow?: number } = {}): void {
  const ch = o.ch ?? 'main', col = o.color ?? '#cfe2ff'; b.box(x, y + 0.03, z, len + 0.08, 0.05, 0.14, '#6c7073', { solid: false, finish: 'satin' }); b.cyl(x, y - 0.5 * len, z, 0.018, len, o.dead ? '#4b4f52' : '#f4f8ff', { rotZ: Math.PI / 2, solid: false, sides: 7, glow: o.dead ? 0 : (o.glow ?? 0.9), ch });
  if (!o.dead) b.light({ at: [x - len / 2, y - 0.08, z], to: [x + len / 2, y - 0.08, z], color: col, power: o.power ?? 7, range: o.range ?? 7, ch, halo: o.halo ?? 1 });
}
/** Candle in a glass. */
export function candle(b: SetBuilder, x: number, y: number, z: number, s = 1, ch: Channel = 'main'): void { b.cyl(x, y, z, 0.032 * s, 0.07 * s, '#b8863a', { solid: false, sides: 8, glow: 0.28, ch, finish: 'gloss' }); b.sphere(x, y + 0.085 * s, z, 0.012, '#ffd9a0', { glow: 1, ch, detail: 6, squash: 1.8 }); b.halo(x, y + 0.08 * s, z, 0.32, '#ff9a48', ch); }

// ------------------------------------------------------------------ furniture (all at the origin of the current frame, front to +z)
export function chair(b: SetBuilder, x: number, z: number, yaw: number, o: { color?: string; steel?: string; tip?: boolean } = {}): void {
  const st = o.steel ?? '#3b3d3e', c = o.color ?? '#7a5a38';
  b.at(x, o.tip ? 0.22 : 0, z, yaw, () => { const L: Look = { solid: false, finish: 'metal' }; if (o.tip) { b.box(0, 0.0, 0.1, 0.42, 0.42, 0.035, c, { grain: 'wood', bevel: 0.012, solid: false, rotX: 0.06 }); b.box(0, -0.2, -0.16, 0.42, 0.035, 0.36, c, { grain: 'wood', bevel: 0.012, solid: false }); for (const s of [-1, 1]) { b.box(s * 0.19, 0.17, 0.3, 0.025, 0.025, 0.42, st, L); b.box(s * 0.19, -0.2, 0.3, 0.025, 0.025, 0.42, st, L); } return; }
    b.box(0, 0.43, 0, 0.43, 0.035, 0.42, c, { grain: 'wood', bevel: 0.012, solid: false }); b.box(0, 0.66, -0.215, 0.42, 0.24, 0.025, c, { grain: 'wood', bevel: 0.01, solid: false, rotX: -0.12 });
    for (const s of [-1, 1]) { b.box(s * 0.19, 0, 0.18, 0.024, 0.43, 0.024, st, L); b.box(s * 0.19, 0, -0.2, 0.024, 0.88, 0.024, st, { ...L, rotX: -0.05 }); b.box(s * 0.19, 0.2, -0.01, 0.018, 0.018, 0.37, st, L); } });
}
export function mug(b: SetBuilder, x: number, y: number, z: number, color = '#c9c2b0', tip = false): void { if (tip) { b.cyl(x, y - 0.005, z, 0.038, 0.09, color, { rotX: Math.PI / 2, rotY: b.rand(0, 3), solid: false, sides: 9, finish: 'satin' }); return; } b.cyl(x, y, z, 0.036, 0.09, color, { r2: 0.04, solid: false, sides: 10, finish: 'satin' }); b.cyl(x, y + 0.078, z, 0.034, 0.014, '#2a1a10', { solid: false, sides: 10, finish: 'gloss' }); if (b.q === 'high') b.tube([[x + 0.036, y + 0.07, z], [x + 0.068, y + 0.062, z], [x + 0.066, y + 0.03, z], [x + 0.036, y + 0.022, z]], 0.006, color, { sides: 4 }); }
export function books(b: SetBuilder, x: number, y: number, z: number, w: number, h = 0.24, d = 0.17): void { let p = x - w / 2; while (p < x + w / 2 - 0.03) { const t = b.rand(0.018, 0.05); if (b.rand() > 0.1) b.box(p + t / 2, y, z, t * 0.93, h * b.rand(0.72, 1), d, b.pick(['#5a2f2a', '#2f4a4a', '#6b5a34', '#3a3f55', '#7a7462', '#44302a', '#51603f', '#8a6a3c']), { solid: false, rotZ: b.rand() > 0.9 ? 0.16 : 0 }); p += t; } }
export function crate(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, d: number, color = '#5c4a32', o: { rotY?: number; text?: string } = {}): void {
  b.at(x, y, z, o.rotY ?? 0, () => { b.box(0, 0, 0, w, h, d, color, { grain: 'wood', solid: h > 0.4, occlude: h > 0.4 }); for (const s of [-1, 1]) { b.box(0, h - 0.07, (s * d) / 2, w + 0.02, 0.07, 0.024, '#3d3224', { grain: 'wood', solid: false }); b.box(0, 0.01, (s * d) / 2, w + 0.02, 0.07, 0.024, '#3d3224', { grain: 'wood', solid: false }); } if (o.text) b.sign(o.text, 0, h * 0.5, d / 2 + 0.014, w * 0.7, h * 0.26, { bg: null, fg: 'rgba(20,18,14,.75)', px: 90 }); });
}
/** A door in a steel or timber frame. Origin: middle of the threshold on the wall face. open: 0 closed, radians when it stands open into the room behind (dark opening). */
export function door(b: SetBuilder, o: { w?: number; h?: number; color?: string; frame?: string; grain?: Look['grain']; ajar?: boolean; leaf?: boolean; number?: string; plain?: boolean } = {}): void {
  const w = o.w ?? 0.95, h = o.h ?? 2.08, f = o.frame ?? '#3a3b38', F: Look = { solid: false, finish: 'satin', bevel: b.q === 'low' ? 0 : 0.012 };
  for (const s of [-1, 1]) b.box(s * (w / 2 + 0.06), 0, 0.05, 0.12, h + 0.12, 0.2, f, F); b.box(0, h, 0.05, w + 0.24, 0.13, 0.2, f, F); b.box(0, 0, 0.05, w, 0.02, 0.2, '#6b675d', { solid: false, finish: 'metal' });
  if (o.leaf === false) return; const c = o.color ?? '#6d7f74', L: Look = { solid: false, finish: 'satin', grain: o.grain ?? 'plaster' }; b.box(0, 0.02, 0.0, w, h - 0.02, 0.06, c, L);
  if (!o.plain) { b.box(0, 0.2, 0.035, w * 0.72, 0.62, 0.02, c, { ...L, bevel: 0.008 }); b.box(0, 1.0, 0.035, w * 0.72, 0.9, 0.02, c, { ...L, bevel: 0.008 }); }
  b.box(w * 0.4, 0.95, 0.045, 0.045, 0.17, 0.02, '#a79b83', { solid: false, finish: 'metal' }); b.box(w * 0.35, 1.03, 0.08, 0.13, 0.022, 0.022, '#c0b8a4', { solid: false, finish: 'metal' }); b.box(0, 0.04, 0.034, w * 0.94, 0.12, 0.008, '#8d8778', { solid: false, finish: 'metal' });
  if (o.number) b.sign(o.number, 0, 1.72, 0.05, 0.2, 0.16, { bg: null, fg: '#e8dfc4', px: 200 });
}
/** Handwheel, lying in the wall plane, looking along +z. */
export function wheel(b: SetBuilder, x: number, y: number, z: number, r: number, color: string, o: { spokes?: number; tube?: number; finish?: Look['finish'] } = {}): void {
  const t = o.tube ?? r * 0.09, n = o.spokes ?? 4; b.geo(new THREE.TorusGeometry(r, t, b.q === 'low' ? 5 : 8, b.q === 'low' ? 14 : 26), x, y, z, color, { finish: o.finish ?? 'satin', grain: 'rust' });
  b.cyl(x, y - r * 0.17, z, r * 0.17, r * 0.34, color, { rotX: Math.PI / 2, solid: false, sides: 12, finish: 'metal' }); for (let i = 0; i < n; i++) b.box(x + (Math.cos((i / n) * TAU) * r) / 2, y - t * 0.8 + (Math.sin((i / n) * TAU) * r) / 2, z, r, t * 1.6, t * 1.3, color, { rotZ: (i / n) * TAU, solid: false, finish: 'satin' });
}
/** Pipes running along a wall, along x. */
export function pipes(b: SetBuilder, x0: number, x1: number, y: number, z: number, list: [number, string][], gap = 0.05): void { let p = y; for (const [r, c] of list) { p += r; b.tube([[x0, p, z], [x1, p, z]], r, c, { finish: 'satin', grain: 'rust' }); for (let x = x0 + 0.6; x < x1; x += 2.2) b.box(x, p - r - 0.012, z, 0.04, r * 2 + 0.024, r * 2 + 0.03, '#2a2b2a', { solid: false }); p += r + gap; } }
/** Steel shelf with posts. */
export function shelf(b: SetBuilder, w: number, h: number, d: number, n: number, color = '#4a4e50'): number[] { const L: Look = { solid: false, finish: 'metal' }, ys: number[] = []; for (const x of [-1, 1]) for (const z of [-1, 1]) b.box((x * (w - 0.04)) / 2, 0, (z * (d - 0.04)) / 2, 0.035, h, 0.035, color, L); for (let i = 0; i < n; i++) { const y = 0.12 + ((h - 0.16) * i) / (n - 1); b.box(0, y, 0, w, 0.03, d, color, { solid: false, finish: 'metal', occlude: true }); ys.push(y + 0.03); } return ys; }
/** A handrail with posts and bars from (x0,z) to (x1,z) in the current frame, standing on y. */
export function railing(b: SetBuilder, x0: number, x1: number, y: number, z: number, o: { color?: string; top?: string; gap?: number } = {}): void {
  const c = o.color ?? '#2f3432', L: Look = { solid: false, finish: 'satin' }, w = x1 - x0, m = (x0 + x1) / 2, gap = b.q === 'low' ? 0.55 : b.q === 'medium' ? 0.28 : (o.gap ?? 0.19), n = Math.max(1, Math.round(w / gap));
  b.box(m, y + 1.02, z, w, 0.045, 0.075, o.top ?? '#6e4c2c', { ...L, grain: 'wood', bevel: 0.012 }); b.box(m, y + 0.95, z, w, 0.03, 0.03, c, L); b.box(m, y + 0.09, z, w, 0.03, 0.03, c, L); for (let i = 0; i <= n; i++) b.box(x0 + (w * i) / n, y + (i % 7 ? 0.1 : 0), z, i % 7 ? 0.014 : 0.04, i % 7 ? 0.86 : 1, i % 7 ? 0.014 : 0.04, c, { ...L, skip: 'tb' });
}
export const HAZARD = (c: C2, w: number, h: number): void => { c.fillStyle = '#c79a2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#17171a'; const s = h * 1.2; for (let x = -h; x < w + h; x += s * 2) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + s, h); c.lineTo(x + s + h, 0); c.lineTo(x + h, 0); c.fill(); } c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) { c.globalAlpha = 0.5; c.fillRect(((i * 7919) % 997) / 997 * w, ((i * 6101) % 991) / 991 * h, 2 + (i % 5), 1 + (i % 3)); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };
/** A hanging curtain with even folds, seen from both sides, along any straight line on the floor. y1 is the rail, y0 the hem. */
export function pleats(b: SetBuilder, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, color: string, look: Look = {}, o: { deep?: number; step?: number } = {}): void {
  const L = Math.hypot(x1 - x0, z1 - z0), hi = b.q === 'high', step = (o.step ?? 0.17) * (b.q === 'low' ? 1.7 : 1), n = Math.max(2, Math.round((L / step) * (hi ? 4 : 2))), rows = hi ? 3 : 2, dx = (x1 - x0) / L, dz = (z1 - z0) / L, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / rows, w = Math.sin((u * L * TAU) / step + Math.sin(u * 9) * 0.7) * (o.deep ?? 0.055) * (0.45 + 0.55 * v), a = u * L; pos.push(x0 + dx * a - dz * w, y1 + (y0 - y1) * v, z0 + dz * a + dx * w); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i; idx.push(p + n + 1, p + n + 2, p, p + n + 2, p + 1, p); }
  for (const flip of [false, true]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(flip ? idx.flatMap((_, i) => (i % 3 === 0 ? [idx[i], idx[i + 2], idx[i + 1]] : [])) : idx.slice()); g.computeVertexNormals(); b.geo(g, 0, 0, 0, color, { grain: 'fabric', ...look }); }
}
/** One line of narrow sign lettering. It shrinks to fit `max`. */
export function txt(c: C2, t: string, x: number, y: number, size: number, color: string, o: { align?: CanvasTextAlign; weight?: number; max?: number; font?: string } = {}): void { c.fillStyle = color; c.textAlign = o.align ?? 'left'; c.textBaseline = 'middle'; let s = size; const f = () => { c.font = `${o.weight ?? 600} ${s}px ${o.font ?? COND}`; }; f(); const w = c.measureText(t).width; if (o.max && w > o.max) { s *= o.max / w; f(); } c.fillText(t, x, y); }
/** Shows the background people only in some moods. */
export function crowdIn(b: SetBuilder, moods: string[]): void { const hook = new THREE.Object3D(); b.add(hook); b.onMood((m) => { const mine = hook.parent, set = mine?.parent; for (const c of set?.children ?? []) if (c !== mine && (c as THREE.Group).isGroup) c.visible = moods.includes(m); }); }
/** Many tiny lamps that blink on their own, in one draw call. Each: position, colour, blinks per second (0 = steady). They follow a light channel. */
export function blinkers(b: SetBuilder, list: { p: V3; c: string; hz: number; size?: number }[], ch: Channel = 'accent'): void {
  if (!list.length) return; const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), s = new Float32Array(n * 2), k = new THREE.Color(), T = { value: 0 }, H = { value: 720 }, g = new THREE.BufferGeometry();
  list.forEach((l, i) => { b.world(...l.p).toArray(pos, i * 3); k.set(l.c).toArray(col, i * 3); s[i * 2] = l.hz; s[i * 2 + 1] = l.size ?? 0.022; }); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(col, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: T, uH: H, uE: b.u.uChE }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aC; attribute vec2 aS; uniform float uT, uH, uE[4]; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); float r = fract(sin(dot(position,vec3(12.98,78.23,37.7)))*43758.5); float on = aS.x < .01 ? 1. : step(.45, fract(sin(floor(uT*aS.x + r*9.)*91.7 + r*50.)*4375.5)); vC = aC * on * min(1.4, uE[${['main', 'accent', 'alarm', 'sun'].indexOf(ch)}]); gl_Position = projectionMatrix*mv; gl_PointSize = clamp(aS.y * uH * projectionMatrix[1][1] / -mv.z, 1.6, 40.); }`,
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vC * (smoothstep(.5,.25,d) * 1.6 + pow(max(0.,1.-d),2.) * .5), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; b.add(o); b.each((_d, t) => { T.value = t; });
}
