// Flight 702 from the inside: a narrow aircraft that sixty people have turned into a home.
// Passengers face +z, so the flight deck is at +z, seat A (left window) is at +x and seat F at -x.
// Channels: main = ceiling light, accent = reading lamps and galley, alarm = emergency lights, sun = daylight round the shades (left side only).
import * as THREE from 'three';
import { defineSet, type Look, type SetBuilder, type V3 } from '../kit';

const PI = Math.PI, ROWS = 24, PITCH = 0.86;
/** Middle of a row. Row 1 is at the front. */
const rowZ = (n: number) => 10 - (n - 1) * PITCH;
const COL: Record<string, number> = { a: 1.825, b: 1.285, c: 0.745, d: -0.745, e: -1.285, f: -1.825 };
const FRONT = 10.72, DECK = 13.3, REAR = -10.35, TAIL = -12.95, SEAT = 0.45, WINDOW_Y = 1.05, SILL = 0.875;
const NAVY = '#2b3a56', NAVY2 = '#1f2a40', CREAM = '#aea898', SHELL = '#99968d', DARKP = '#3a4049', STEEL = '#a4a9ad', AMBER = '#d8912f', WARM = '#ffd2a0', CLOTHS = ['#7a4038', '#3d5a63', '#6a6350', '#82715a', '#4a4560', '#8a5a3a', '#54616b', '#5f6f4c'];
type C2 = CanvasRenderingContext2D;
const SOFT: Look = { solid: false }, FAB: Look = { solid: false, grain: 'fabric' }, MET: Look = { solid: false, finish: 'metal' }, SAT: Look = { solid: false, finish: 'satin' };

// ------------------------------------------------------------------ geometry helpers
/** A curved skin: an outline [x, y] pulled along z. Always turned toward the middle of the cabin (or away from it). */
function skin(b: SetBuilder, pts: [number, number][], z0: number, z1: number, color: string, o: Look & { out?: boolean; step?: number } = {}): void {
  const n = Math.max(1, Math.round((z1 - z0) / (o.step ?? b.cell))), pos: number[] = [], idx: number[] = [], m = pts.length;
  for (let j = 0; j <= n; j++) for (const p of pts) pos.push(p[0], p[1], z0 + ((z1 - z0) * j) / n);
  for (let j = 0; j < n; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, c = a + m; idx.push(a, a + 1, c, c, a + 1, c + 1); }
  const [p, q] = [pts[0], pts[1]], nx = q[1] - p[1], ny = -(q[0] - p[0]), inward = nx * (0 - p[0]) + ny * (1.25 - p[1]) > 0; // normal of (dp, dz)
  if (inward === !!o.out) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.geo(g, 0, 0, 0, color, o);
}
const roundRect = (w: number, h: number, r: number, k = 4): THREE.Vector2[] => { const o: THREE.Vector2[] = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], q) => { for (let i = 0; i < k; i++) { const a = (q + i / (k - 1)) * PI * 0.5; o.push(new THREE.Vector2(sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r)); } }); return o; };
function ring(w: number, h: number, r: number, t: number, k = 4): THREE.BufferGeometry { const s = new THREE.Shape(roundRect(w + t * 2, h + t * 2, r + t, k)); s.holes.push(new THREE.Path(roundRect(w, h, r, k))); return new THREE.ShapeGeometry(s); }
/** A cushion, rounded when seen from the side and cheap to draw. Bottom at y, like `box`. */
function pad(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, d: number, r: number, color: string, o: Look = {}): void {
  if (b.q === 'low') { b.box(x, y, z, w, h, d, color, { solid: false, ...o }); return; }
  const c = roundRect(d, h, Math.min(r, h * 0.49, d * 0.49), 2), n = c.length, pos: number[] = [], nor: number[] = [], idx: number[] = [], X = w / 2;
  for (const s of [-1, 1]) c.forEach((p, i) => { const q = c[(i + n - 1) % n], t = c[(i + 1) % n], nx = t.y - q.y, ny = q.x - t.x, l = Math.hypot(nx, ny); pos.push(s * X, p.y, p.x); nor.push(0, ny / l, nx / l); });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, i + n, j, j, i + n, j + n); }
  for (const s of [-1, 1]) { const k = pos.length / 3; c.forEach((p) => { pos.push(s * X, p.y, p.x); nor.push(s, 0, 0); }); for (let i = 1; i < n - 1; i++) idx.push(k, s > 0 ? k + i + 1 : k + i, s > 0 ? k + i : k + i + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); b.geo(g, x, y + h / 2, z, color, o);
}
/** A blanket with folds that hangs over whatever is under it. `fall` drops the front edge. */
function cloth(b: SetBuilder, x: number, y: number, z: number, w: number, d: number, color: string, o: { yaw?: number; lump?: number; fall?: number } = {}): void {
  const n = b.q === 'low' ? 4 : b.q === 'medium' ? 6 : 9, g = new THREE.PlaneGeometry(w, d, n, n); g.rotateX(-PI / 2); const p = g.attributes.position, s = b.rand(0, 50), L = o.lump ?? 0.05;
  for (let i = 0; i < p.count; i++) { const u = (p.getX(i) / w) * 2, v = (p.getZ(i) / d) * 2, e = (1 - u ** 4) * (1 - v ** 4), f = Math.max(0, v - 0.45); p.setY(i, e * L * (1 + 0.6 * Math.sin(u * 5 + s) * Math.sin(v * 4 + s * 2) + 0.3 * Math.sin(u * 11 + v * 7 + s)) - (1 - e) * 0.02 - f * f * 3.3 * (o.fall ?? 0)); p.setZ(i, p.getZ(i) - f * f * 0.9 * (o.fall ?? 0)); }
  g.computeVertexNormals(); b.geo(g, x, y, z, color, { grain: 'fabric', rotY: o.yaw ?? 0 });
}
const hand = (lines: string[], bg: string, fg = '#1d1f24') => (c: C2, w: number, h: number) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; const s = h / (lines.length + 0.5); lines.forEach((l, i) => { let f = s * 0.78; c.font = `700 ${f}px "Segoe Print", "Comic Sans MS", cursive`; const m = c.measureText(l).width; if (m > w * 0.88) c.font = `700 ${(f *= (w * 0.88) / m)}px "Segoe Print", "Comic Sans MS", cursive`; c.save(); c.translate(w * 0.06, s * (i + 0.95)); c.rotate(((i % 2) - 0.5) * 0.02); c.fillText(l, 0, 0); c.restore(); }); c.fillStyle = 'rgba(200,196,180,.75)'; c.fillRect(w * 0.4, 0, w * 0.2, h * 0.06); };

// ------------------------------------------------------------------ one block of three seats
interface Triple { row: number; side: number; hi: boolean }
function triple(b: SetBuilder, { row, side, hi }: Triple): void {
  const z = rowZ(row), cols = [0.745, 1.285, 1.825];
  b.at(0, 0, z, 0, () => {
    for (const [i, cx] of cols.entries()) {
      const x = side * cx, lean = -0.13 - (b.rand() < 0.25 ? b.rand(0.02, 0.09) : 0);
      pad(b, x, 0.33, 0.03, 0.48, 0.13, 0.47, 0.045, NAVY, { ...FAB, rotX: -0.03 });
      pad(b, x, 0.42, -0.235, 0.47, 0.5, 0.1, 0.03, NAVY, { ...FAB, rotX: lean }); b.box(x, 0.45, -0.292, 0.46, 0.46, 0.03, '#4a4f58', { ...SAT, rotX: lean, skip: 'tb' });
      const top = -0.235 + Math.sin(lean) * 0.36; pad(b, x, 0.88, top, 0.4, 0.17, 0.095, 0.035, NAVY2, { solid: false, grain: 'leather', rotX: lean });
      b.box(x, 0.93, top + 0.048, 0.3, 0.13, 0.008, '#b8b1a2', { ...FAB, rotX: lean, skip: 'tb' });
      // What the person behind sees: screen, folded table, pocket with the safety card
      const back = (y: number, k: number) => top - 0.062 - (0.95 - y) * lean - k; b.paint(x, 0.93, back(0.93, 0.0), 0.225, 0.13, screenArt(b, row * 7 + i + (side > 0 ? 3 : 0)), { rotY: PI, rotX: -lean, px: b.q === 'low' ? 110 : 200, ...(((row * 5 + i * 3 + side) % 7) < 3 ? { glow: 0.16, ch: 'accent' as const } : {}) });
      b.box(x, 0.66, back(0.75, 0.002), 0.4, 0.16, 0.016, '#7d8187', { ...SAT, rotX: lean, skip: 'tb' }); if (hi) b.box(x, 0.815, back(0.82, 0.012), 0.05, 0.018, 0.014, '#c5c7c8', { ...MET, rotX: lean });
      b.box(x, 0.45, back(0.52, 0.018), 0.37, 0.15, 0.03, '#2d333d', { ...FAB, rotX: lean, skip: 'b' }); if (b.q !== 'low') b.box(x + b.rand(-0.07, 0.07), 0.52, back(0.56, 0.012), 0.15, 0.13, 0.006, b.pick(['#d6d0bd', '#c96a32', '#8aa0ad']), { ...SOFT, rotX: lean, skip: 'tb', rotZ: b.rand(-0.08, 0.08) });
      if (hi) { const open = b.rand() < 0.5; for (const s of [-1, 1]) b.tube(open ? [[x + s * 0.2, 0.48, -0.12], [x + s * 0.13, 0.485, 0.05], [x + s * 0.17, 0.44, 0.2]] : [[x + s * 0.21, 0.47, -0.12], [x + s * 0.12, 0.495, 0.0], [x + s * 0.02, 0.5, 0.05]], 0.014, '#5a5f66', { ...SOFT, sides: 4 }); b.box(x + (open ? 0.13 : 0), 0.488, 0.055, 0.055, 0.016, 0.04, STEEL, { ...SOFT, finish: 'chrome' }); }
    }
    for (const [i, ax] of [0.475, 1.015, 1.555, 2.09].entries()) { const x = side * ax; pad(b, x, 0.6, -0.03, 0.045, 0.045, 0.4, 0.016, '#50555d', SAT); b.box(x, 0.36, -0.16, 0.035, 0.26, 0.09, '#50555d', SAT); if (i === 0) { b.box(x, 0.4, 0.02, 0.03, 0.18, 0.34, '#454b55', SAT); b.box(side * 0.459, 0.07, -0.02, 0.012, 0.035, 0.1, '#ffe9c0', { ...SOFT, glow: 0.12, ch: 'accent' }); } }
    for (const x of [0.62, 1.7]) { b.box(side * x, 0, 0.12, 0.05, 0.34, 0.05, '#6d7277', { ...MET, rotX: 0.14 }); b.box(side * x, 0, -0.14, 0.05, 0.34, 0.05, '#6d7277', { ...MET, rotX: -0.14 }); b.box(side * x, 0, 0, 0.06, 0.02, 0.5, '#54595e', MET); }
    b.box(side * 1.285, 0.28, 0.02, 1.6, 0.05, 0.42, '#30353c', { ...SAT, skip: 't' });
    // Low blocks for light and for the camera: a lens may look over the seat backs
    b.occluders.push(new THREE.Box3(new THREE.Vector3(Math.min(side * 0.5, side * 2.06), 0.3, z - 0.3), new THREE.Vector3(Math.max(side * 0.5, side * 2.06), 0.78, z - 0.22)), new THREE.Box3(new THREE.Vector3(Math.min(side * 0.5, side * 2.06), 0.3, z - 0.2), new THREE.Vector3(Math.max(side * 0.5, side * 2.06), 0.42, z + 0.24)));
  });
}
const screenArt = (b: SetBuilder, k: number) => (c: C2, w: number, h: number) => {
  c.fillStyle = '#0b0e13'; c.fillRect(0, 0, w, h); const m = w * 0.04; if ((k * 5) % 7 >= 5) return;
  const g = c.createLinearGradient(0, 0, w, 0); if (k % 3 === 0) { g.addColorStop(0, '#0a1830'); g.addColorStop(0.72, '#12304e'); g.addColorStop(1, '#d98c3a'); c.fillStyle = g; c.fillRect(m, m, w - m * 2, h - m * 2); c.fillStyle = '#2f5a4c'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(w * (0.15 + i * 0.17), h * (0.4 + ((i * 7) % 5) * 0.09), w * 0.1, h * 0.12, i, 0, 7); c.fill(); } c.strokeStyle = '#f2e3bd'; c.lineWidth = Math.max(1, h * 0.03); c.beginPath(); c.moveTo(w * 0.78, h * 0.35); c.quadraticCurveTo(w * 0.5, h * 0.2, w * 0.3, h * 0.55); c.stroke(); c.fillStyle = '#fff'; c.fillRect(w * 0.28, h * 0.5, w * 0.05, h * 0.09); }
  else if (k % 3 === 1) { c.fillStyle = '#16202e'; c.fillRect(m, m, w - m * 2, h - m * 2); c.fillStyle = '#b9c4cf'; c.font = `600 ${h * 0.19}px sans-serif`; c.textAlign = 'center'; c.fillText('NO SIGNAL', w / 2, h * 0.58); }
  else { c.fillStyle = '#1b2d2b'; c.fillRect(m, m, w - m * 2, h - m * 2); c.fillStyle = '#e4e0d2'; for (let i = 0; i < 4; i++) c.fillRect(w * (0.1 + i * 0.21), h * 0.25, w * 0.17, h * 0.34); c.fillStyle = AMBER; c.fillRect(w * 0.1, h * 0.72, w * b.rand(0.2, 0.7), h * 0.07); }
};

// ------------------------------------------------------------------ hull, windows, lockers over the seats
const WALL: [number, number][] = [[1.98, 0], [2.06, 0.22], [2.115, 0.5], [2.14, 0.78], [2.14, 1.32], [2.09, 1.5], [2.0, 1.66]];
function hull(b: SetBuilder): void {
  const box3 = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => b.occluders.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
  b.box(0, -0.2, 0.17, 4.3, 0.2, 26.4, '#2b3443', { grain: 'carpet', solid: false, occlude: true, skip: 'b' }); b.box(0, 2.32, 0.17, 4.3, 0.1, 26.4, '#777', { solid: false, occlude: true, skip: 't' });
  b.box(0, 0.001, (REAR + FRONT) / 2, 0.9, 0.006, FRONT - REAR, '#39455a', { grain: 'carpet', scale: 2.2, ...SOFT, skip: 'b' });
  for (const s of [1, -1]) {
    skin(b, WALL.slice(0, 3).map(([x, y]) => [s * x, y]), TAIL, DECK, DARKP, { grain: 'carpet' }); skin(b, WALL.slice(2).map(([x, y]) => [s * x, y]), TAIL, DECK, SHELL, { finish: 'satin', grain: 'plaster', scale: 0.7 });
    b.box(s * 2.105, 0.49, 0.17, 0.03, 0.03, 26.2, '#6b6f74', SAT); box3(s > 0 ? 2.16 : -2.3, 0, TAIL - 0.2, s > 0 ? 2.3 : -2.16, 2.3, DECK + 0.2);
    // Ceiling with a cove that carries the light
    skin(b, [[0, 2.27], [s * 0.42, 2.26], [s * 0.58, 2.2]], REAR, FRONT, '#8d8980', { grain: 'plaster', scale: 0.7, step: 0.86 }); b.box(s * 0.655, 2.18, (REAR + FRONT) / 2, 0.13, 0.02, FRONT - REAR, '#ffe6c4', { ...SOFT, glow: 0.1, skip: 't' });
    // Pockets of the emergency path along the floor
    for (let z = REAR + 0.5; z < FRONT; z += 0.62) b.box(s * 0.443, 0.004, z, 0.028, 0.008, 0.34, '#c8ffd0', { ...SOFT, glow: 0.05, ch: 'alarm', skip: 'b' });
  }
  for (const [z0, z1] of [[FRONT, DECK], [TAIL, REAR]]) { skin(b, [[-2.02, 1.66], [-1.86, 1.95], [-1.45, 2.16], [-0.9, 2.21], [0.9, 2.21], [1.45, 2.16], [1.86, 1.95], [2.02, 1.66]], z0, z1, '#8f8b82', { grain: 'plaster', scale: 0.7 }); b.box(0, 2.195, (z0 + z1) / 2, 0.5, 0.012, 1.5, '#fff0d8', { ...SOFT, glow: 0.12, ch: 'accent', skip: 't' }); }
  // Windows. Every shade is down.
  for (const s of [1, -1]) for (let r = 1; r <= ROWS; r++) {
    const z = rowZ(r) + 0.2, yaw = -s * PI / 2, x = s * 2.128, k = b.q === 'low' ? 3 : 5, broken = s > 0 && r === 14, finger = s > 0 && r === 19, gap = finger ? 0.04 : broken ? 0.02 : 0.007;
    b.geo(ring(0.27, 0.37, 0.11, 0.055, k), x, WINDOW_Y, z, '#bdb8ac', { ...SAT, rotY: yaw }); b.geo(new THREE.ShapeGeometry(new THREE.Shape(roundRect(0.29, 0.39, 0.12, k))), x + s * 0.004, WINDOW_Y, z, broken ? '#a49a86' : CREAM, { ...SAT, rotY: yaw });
    b.box(x - s * 0.012, SILL + gap + 0.008, z, 0.016, 0.03, 0.16, '#8f8a7e', SAT); if (b.q === 'high') for (let i = 0; i < 4; i++) b.box(x - s * 0.003, 0.98 + i * 0.055, z, 0.006, 0.004, 0.25, '#a29c90', SOFT);
    if (s > 0) { b.box(x - 0.006, SILL - 0.008, z, 0.01, gap + 0.004, 0.2, '#fff4e0', { ...SOFT, glow: 0.9, ch: 'sun' }); b.halo(x - 0.03, SILL + 0.003, z, finger ? 0.5 : 0.3, '#ffe9cc', 'sun'); if (r % 3 === 2 || finger || broken) b.light({ at: [x - 0.14, SILL, z], color: '#ffe6c8', power: finger ? 1.5 : 1.1, range: 3, ch: 'sun', shadow: false }); }
    if (r < ROWS) b.box(s * 2.137, 0.78, rowZ(r) - 0.23, 0.012, 0.56, 0.012, '#8d8a83', SOFT);
    if (broken) { for (const [dy, dz, a, l] of [[-0.12, 0, 0.03, 0.44], [0.1, 0.02, -0.06, 0.42], [0, -0.13, 1.5, 0.46]] as const) b.box(x - 0.012, WINDOW_Y + dy, z + dz, 0.004, 0.05, l, '#8f959a', { ...SAT, rotX: a }); b.box(x - 0.018, WINDOW_Y - 0.09, z + 0.02, 0.006, 0.19, 0.2, '#a07a4e', { ...SOFT, grain: 'fabric', rotX: 0.05 }); }
    if (finger) b.paint(x - 0.01, SILL - 0.05, z, 0.26, 0.04, (c, w, h) => { c.fillStyle = 'rgba(70,64,54,.5)'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(214,206,190,.95)'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i < 26; i++) c.lineTo(w * (0.08 + i * 0.03), h * (0.5 + 0.28 * Math.sin(i * 2.3) * (i % 6 === 0 ? 0 : 1))); c.stroke(); }, { rotY: yaw, px: 260 });
  }
  // Exits over the wing
  for (const s of [1, -1]) { const z = rowZ(12) + 0.2; b.geo(ring(0.62, 1.0, 0.09, 0.02, 4), s * 2.122, 1.08, z, '#6f6d68', { ...SAT, rotY: -s * PI / 2 }); b.box(s * 2.1, 1.35, z, 0.04, 0.09, 0.2, '#b43a2c', { ...SAT, bevel: 0.012 }); b.paint(s * 2.117, 1.47, z, 0.3, 0.07, (c, w, h) => { c.fillStyle = '#b43a2c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2ead8'; c.font = `700 ${h * 0.8}px "Saira Extra Condensed", sans-serif`; c.textAlign = 'center'; c.fillText('EXIT  PULL', w / 2, h * 0.8); }, { rotY: -s * PI / 2, px: 220 }); }
}
const BIN: [number, number][] = [[0.86, 1.66], [0.77, 1.71], [0.725, 1.82], [0.735, 1.95], [0.79, 2.07], [0.88, 2.13]];
function bins(b: SetBuilder): void {
  const L = PITCH * 2, door = '#8e8a81';
  for (const s of [1, -1]) {
    b.occluders.push(new THREE.Box3(new THREE.Vector3(s > 0 ? 0.8 : -2.1, 1.7, REAR), new THREE.Vector3(s > 0 ? 2.1 : -0.8, 2.1, FRONT)));
    skin(b, [[s * 0.86, 1.66], [s * 1.5, 1.645], [s * 2.02, 1.655]], REAR, FRONT, '#a5a197', { ...SAT, step: 0.86 }); b.box(s * 0.84, 2.13, (REAR + FRONT) / 2, 0.3, 0.05, FRONT - REAR, '#a5a197', { ...SAT, skip: 'b' });
    for (let i = 0; i < 12; i++) {
      const z1 = rowZ(1) + 0.43 - i * L, z0 = z1 - L, zm = (z0 + z1) / 2, open = (s > 0 && i === 5) || (s < 0 && (i === 2 || i === 9)), g = 0.008;
      b.box(s * 0.98, 1.66, z0, 0.44, 0.47, 0.012, '#807c74', SAT);
      if (open) {
        b.box(s * 1.42, 1.67, zm, 1.1, 0.02, L - 0.02, '#8f8b82', SAT); b.box(s * 1.75, 1.68, zm, 0.02, 0.44, L - 0.02, '#77736c', SAT); b.box(s * 0.82, 1.665, zm, 0.03, 0.05, L - 0.02, '#94908a', SAT);
        b.at(s * 0.86, 2.13, 0, 0, () => skin(b, [[0, 0.0], [-s * 0.16, 0.06], [-s * 0.3, 0.075], [-s * 0.42, 0.05]], z0 + g, z1 - g, door, { finish: 'satin', out: true, step: 0.86 })); // door swung up
        skin(b, [[s * 0.86, 2.125], [s * 0.7, 2.185], [s * 0.56, 2.2], [s * 0.44, 2.175]], z0 + g, z1 - g, '#8a867d', { finish: 'satin', step: 0.86 });
        for (let k = 0, z = z0 + 0.22; k < 4; k++, z += 0.42) { const col = b.pick(CLOTHS), w = b.rand(0.3, 0.38), h = b.rand(0.2, 0.34); if (s > 0 && k === 1) continue; b.box(s * b.rand(1.08, 1.16), 1.69, z, 0.46, h, w, col, { solid: false, grain: k % 2 ? 'fabric' : 'leather', bevel: 0.04 }); b.tube([[s * 0.86, 1.72 + h * 0.4, z - 0.08], [s * 0.82, 1.72 + h * 0.6, z], [s * 0.86, 1.72 + h * 0.4, z + 0.08]], 0.011, '#22252a', { ...SOFT, sides: 4 }); }
        if (s < 0) cloth(b, -0.82, 1.7, z0 + 0.7, 0.34, 0.5, b.pick(CLOTHS), { yaw: -PI / 2, fall: 0.6 });
      } else {
        skin(b, BIN.map(([x, y]) => [s * x, y]), z0 + g, z1 - g, door, { finish: 'satin', grain: 'plaster', scale: 0.8, step: 0.86 }); b.box(s * 0.727, 1.868, zm, 0.008, 0.012, L - 0.05, '#6d6a63', SOFT); b.box(s * 0.738, 1.735, zm, 0.022, 0.03, 0.16, '#6e6b65', { ...SAT, rotZ: s * 0.25 });
        if (i % 3 === 1) b.paint(s * 0.722, 1.89, z0 + 0.35, 0.3, 0.05, (c, w, h) => { c.fillStyle = '#4b4a46'; c.font = `600 ${h * 0.8}px "Saira Extra Condensed", sans-serif`; c.fillText('Open with care. Bags may move.', 0, h * 0.75); }, { rotY: -s * PI / 2, px: 200 });
      }
    }
    // Panel over every row: seat belt sign, lamps, air, call button, row number
    for (let r = 1; r <= ROWS; r++) { const z = rowZ(r) + 0.18; b.box(s * 1.24, 1.622, z, 0.62, 0.022, 0.24, '#8e8b84', { ...SAT, skip: 't', ...(b.q === 'high' ? { bevel: 0.008 } : {}) }); b.paint(s * 1.24, 1.62, z, 0.58, 0.2, psu(r, s), { rotX: PI / 2, rotY: s > 0 ? PI : 0, px: b.q === 'low' ? 90 : 170, glow: 0.05, ch: 'accent' }); if (b.q !== 'low') for (const k of [-0.17, 0, 0.17]) b.cyl(s * (1.24 + k), 1.603, z - 0.055, 0.02, 0.022, '#4e5156', { ...SAT, sides: 8, r2: 0.028 }); }
  }
}
const psu = (r: number, s: number) => (c: C2, w: number, h: number) => { for (const [i, on] of [[0, true], [1, true]] as const) { c.fillStyle = '#17191c'; c.fillRect(w * (0.08 + i * 0.17), h * 0.62, w * 0.14, h * 0.28); c.fillStyle = on ? (i ? '#ffb14a' : '#ff6a4a') : '#333'; c.font = `700 ${h * 0.13}px sans-serif`; c.textAlign = 'center'; c.fillText(i ? 'BELT ON' : 'NO SMOKE', w * (0.15 + i * 0.17), h * 0.81); } for (let i = 0; i < 3; i++) { c.fillStyle = '#2b2e32'; c.beginPath(); c.arc(w * (0.56 + i * 0.13), h * 0.76, h * 0.11, 0, 7); c.fill(); c.fillStyle = (r * 3 + i + s) % 5 < 2 ? '#fff1cc' : '#6a6c6d'; c.beginPath(); c.arc(w * (0.56 + i * 0.13), h * 0.76, h * 0.06, 0, 7); c.fill(); } c.fillStyle = '#2c2f33'; c.font = `700 ${h * 0.2}px sans-serif`; c.textAlign = 'left'; c.fillText(`${r}  ${s > 0 ? 'A B C' : 'D E F'}`, w * 0.08, h * 0.3); };

// ------------------------------------------------------------------ galleys
/** One trolley, front at +z. */
function cart(b: SetBuilder, w = 0.3, d = 0.8): void { b.box(0, 0.06, 0, w, 0.95, d, '#8d9397', { ...SOFT, finish: 'metal', bevel: 0.012 }); b.box(0, 0.1, d / 2 + 0.005, w - 0.03, 0.84, 0.012, '#a7acaf', { ...SOFT, finish: 'metal' }); b.box(0, 0.52, d / 2 + 0.016, 0.07, 0.13, 0.014, '#c0392b', SAT); b.box(0, 0.88, d / 2 + 0.02, w * 0.7, 0.02, 0.03, '#4b5054', SAT); for (const s of [-1, 1]) { b.cyl(s * (w / 2 - 0.05), 0.05, d / 2 - 0.08, 0.045, 0.03, '#1b1c1e', { ...SOFT, rotZ: PI / 2, sides: 8 }); b.box(s * (w / 2 - 0.05), 0.02, d / 2 + 0.03, 0.05, 0.018, 0.07, s > 0 ? '#2f8a4c' : '#b5362a', SAT); } }
/** A wall of galley equipment, `len` long, facing +z, back at z = -depth. */
function galley(b: SetBuilder, len: number, depth: number, o: { rear?: boolean } = {}): void {
  const hi = b.q !== 'low', n = Math.floor(len / 0.34), x0 = -len / 2, L: Look = { ...SOFT, finish: 'metal' };
  b.box(0, 0, -depth / 2 - 0.02, len, 2.18, depth - 0.04, '#5d646a', { finish: 'satin', solid: true, grain: 'panel', scale: 1.2 });
  b.box(0, 1.03, 0.0, len, 0.035, 0.1, '#c2c6c8', { ...L, bevel: 0.01 }); b.box(0, 1.0, -0.2, len, 0.03, 0.5, '#9da2a5', L);
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * (len / n); b.at(x, 0, -0.4, 0, () => cart(b, len / n - 0.03, 0.78)); }
  // Work surface alcove: a lit back wall with coffee machines
  b.box(0, 1.065, -0.09, len - 0.04, 0.5, 0.18, '#30363b', L); b.box(0, 1.55, 0.04, len, 0.05, 0.14, '#7b8186', L); b.box(0, 1.542, 0.07, len - 0.2, 0.01, 0.05, '#fff2dc', { ...SOFT, glow: 0.3, ch: 'accent' });
  const units = Math.max(2, Math.round(len / 0.44));
  for (let i = 0; i < units; i++) {
    const x = x0 + (i + 0.5) * (len / units), w = len / units - 0.03;
    if (i % 3 === 0) { b.box(x, 1.07, 0.03, w, 0.45, 0.1, '#8b9195', { ...L, bevel: 0.012 }); b.box(x, 1.11, 0.088, w * 0.62, 0.2, 0.012, '#15181b', { ...SOFT, finish: 'gloss' }); b.cyl(x, 1.085, 0.13, 0.05, 0.13, '#23272a', { ...SOFT, sides: 10, finish: 'gloss', r2: 0.055 }); b.box(x, 1.38, 0.086, w * 0.7, 0.07, 0.01, '#22262a', SAT); for (let k = 0; k < 4; k++) b.box(x - w * 0.24 + k * w * 0.16, 1.4, 0.094, 0.022, 0.022, 0.008, k === 1 ? '#7dff9a' : '#ffb14a', { ...SOFT, glow: k < 2 ? 0.3 : 0.03, ch: 'accent' }); }
    else if (i % 3 === 1) { b.box(x, 1.07, 0.03, w, 0.45, 0.09, '#7e8488', { ...L, bevel: 0.01 }); b.box(x, 1.14, 0.08, w * 0.8, 0.28, 0.01, '#1b2024', { ...SOFT, finish: 'gloss' }); b.box(x, 1.45, 0.095, w * 0.7, 0.02, 0.02, '#c5c9cb', L); b.paint(x, 1.49, 0.082, w * 0.7, 0.04, (c, W, H) => { c.fillStyle = '#ffb14a'; c.font = `700 ${H * 0.9}px monospace`; c.fillText('OVEN 2  OFF', 0, H * 0.85); }, { px: 220, glow: 0.12, ch: 'accent' }); }
    else { for (let k = 0; k < 5; k++) b.cyl(x - w * 0.3 + (k % 3) * 0.09, 1.066, 0.02 - Math.floor(k / 3) * 0.0 + (k > 2 ? 0.075 : 0), 0.034, b.rand(0.1, 0.3), '#bdb8ab', { ...SOFT, sides: 9, r2: 0.04 }); }
  }
  // Boxes above, each with a red turn latch and a label
  const m = Math.round(len / 0.36); for (let i = 0; i < m; i++) for (const [y, h] of [[1.61, 0.3], [1.93, 0.2]]) { const x = x0 + (i + 0.5) * (len / m); b.box(x, y, 0.02, len / m - 0.02, h - 0.02, 0.06, i % 2 ? '#8f9599' : '#989ea2', { ...L, ...(hi ? { bevel: 0.01 } : {}) }); b.box(x, y + h * 0.8 - 0.02, 0.058, 0.05, 0.02, 0.016, '#c0392b', SAT); if (h > 0.25) b.paint(x, y + 0.1, 0.053, 0.2, 0.06, (c, w, hh) => { c.fillStyle = '#bab4a2'; c.fillRect(0, 0, w, hh); c.fillStyle = '#23272b'; c.font = `700 ${hh * 0.72}px "Saira Extra Condensed", sans-serif`; c.textAlign = 'center'; c.fillText(['CUPS', 'WATER 11', 'BREAD 4', 'EMPTY', 'TEA', 'EMPTY', 'BLANKETS'][(i + (o.rear ? 3 : 0)) % 7], w / 2, hh * 0.78); }, { px: 200 }); }
  b.light({ at: [0, 1.48, 0.3], color: '#ffe9cc', power: 1.1, range: 3.4, ch: 'accent', shadow: false });
}
/** A toilet cabin with a folding door on the side that faces -x or +x of the frame. */
function lavatory(b: SetBuilder, x0: number, x1: number, z0: number, z1: number, busy: boolean): void {
  const s = Math.sign(x0 + x1), xi = s > 0 ? x0 : x1, zm = (z0 + z1) / 2; b.box((x0 + x1) / 2, 0, zm, x1 - x0, 2.2, z1 - z0, '#8a867c', { finish: 'satin', grain: 'plaster', scale: 0.8, solid: true, skip: 'b' });
  const f = xi - s * 0.012; b.box(f, 0.04, zm, 0.02, 1.96, 0.66, '#aeaa9f', SAT); b.box(f - s * 0.012, 0.06, zm, 0.012, 1.92, 0.012, '#6a6862', SOFT); b.box(f - s * 0.02, 0.95, zm - 0.24, 0.03, 0.08, 0.05, STEEL, MET);
  b.paint(f - s * 0.014, 1.52, zm - 0.02, 0.16, 0.075, (c, w, h) => { c.fillStyle = busy ? '#b5362a' : '#2f7d4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f3eee0'; c.font = `700 ${h * 0.62}px "Saira Extra Condensed", sans-serif`; c.textAlign = 'center'; c.fillText(busy ? 'OCCUPIED' : 'VACANT', w / 2, h * 0.72); }, { rotY: -s * PI / 2, px: 240, glow: 0.08, ch: 'accent' });
}
/** A cabin door with its slide pack, handle and little window. Looks toward -x when side = 1. */
function cabinDoor(b: SetBuilder, side: number, z: number): void {
  const x = side * 2.03, yaw = -side * PI / 2, k = (t: number) => x - side * t;
  b.box(k(0), 0.02, z, 0.1, 1.9, 0.9, '#a39f95', { finish: 'satin', solid: true, bevel: 0.02 }); b.geo(ring(0.9, 1.92, 0.12, 0.05, 4), k(0.052), 0.98, z, '#6d6a64', { ...SAT, rotY: yaw });
  b.box(k(0.12), 0.08, z, 0.17, 0.5, 0.82, '#b2ada1', { ...SAT, bevel: 0.05 }); b.paint(k(0.208), 0.36, z, 0.5, 0.12, (c, w, h) => { c.fillStyle = '#b5362a'; c.font = `700 ${h * 0.7}px "Saira Extra Condensed", sans-serif`; c.textAlign = 'center'; c.fillText('SLIDE  ARMED', w / 2, h * 0.75); }, { rotY: yaw, px: 170 });
  b.geo(new THREE.CircleGeometry(0.075, 14), k(0.054), 1.5, z, '#0b0f15', { ...SOFT, finish: 'gloss', rotY: yaw }); b.geo(ring(0.15, 0.15, 0.075, 0.03, 5), k(0.057), 1.5, z, '#77736b', { ...SAT, rotY: yaw });
  b.box(k(0.1), 1.02, z + 0.05, 0.035, 0.05, 0.5, '#c4c7c8', { ...MET, bevel: 0.012, rotX: 0.16 }); b.cyl(k(0.075), 1.02, z - 0.17, 0.055, 0.05, '#8d9194', { ...MET, rotZ: PI / 2, sides: 12 }); b.box(k(0.065), 1.18, z + 0.28, 0.02, 0.18, 0.03, '#b5362a', SAT);
  b.box(k(0.1), 1.98, z, 0.06, 0.15, 0.42, '#20252a', { ...SAT, bevel: 0.01 }); b.paint(k(0.132), 2.055, z, 0.38, 0.12, exitArt, { rotY: yaw, px: 200, glow: 0.35, ch: 'alarm' });
  b.box(k(0.09), 0.9, z + 0.56, 0.05, 0.62, 0.05, '#8c8f92', MET);
}
const exitArt = (c: C2, w: number, h: number) => { c.fillStyle = '#0f3f24'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8ffe0'; c.font = `700 ${h * 0.85}px "Saira Extra Condensed", sans-serif`; c.textAlign = 'center'; c.fillText('EXIT', w / 2, h * 0.82); };

function front(b: SetBuilder): void {
  const dw = '#8f8b82';
  // Partition before row 1, with the notices people live by
  for (const s of [1, -1]) { b.box(s * 1.36, 0, FRONT, 1.42, 2.2, 0.06, s > 0 ? '#5b4a3a' : '#5b4a3a', { finish: 'satin', grain: 'wood', scale: 0.8, solid: false, occlude: true }); b.box(s * 1.36, 0, FRONT - 0.035, 1.42, 0.5, 0.012, DARKP, { ...SOFT, grain: 'carpet' }); b.box(s * 0.645, 0, FRONT, 0.03, 2.2, 0.09, '#8d8a82', SAT); }
  b.box(0, 2.0, FRONT, 1.3, 0.26, 0.07, dw, SAT); b.box(0, 2.0, FRONT - 0.045, 0.5, 0.13, 0.03, '#20252a', SAT); b.paint(0, 2.065, FRONT - 0.062, 0.46, 0.11, exitArt, { rotY: PI, px: 200, glow: 0.35, ch: 'alarm' });
  b.screen(-1.36, 1.42, FRONT - 0.045, 0.62, 0.36, flightMap, { rotY: PI, fps: 2, px: 300, power: 0.85, ch: 'accent' }); b.box(-1.36, 1.215, FRONT - 0.038, 0.68, 0.41, 0.02, '#16191d', { ...SAT, bevel: 0.008 });
  b.paint(1.2, 1.5, FRONT - 0.034, 0.44, 0.34, hand(['SHADES DOWN.', 'ALL OF THEM.', 'ALWAYS.'], '#d9d3c0', '#8f1f18'), { rotY: PI, px: 260 }); b.paint(1.66, 1.42, FRONT - 0.034, 0.28, 0.38, hand(['Water', '1 cup each', 'children first', 'crew last', '- E.'], '#cfd3c6'), { rotY: PI + 0.0, px: 260 }); b.paint(0.86, 1.34, FRONT - 0.034, 0.2, 0.26, (c, w, h) => { c.fillStyle = '#e6dfcd'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2d5fa8'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.15, h * 0.5); c.lineTo(w * 0.8, h * 0.42); c.lineTo(w * 0.88, h * 0.52); c.lineTo(w * 0.16, h * 0.62); c.closePath(); c.moveTo(w * 0.45, h * 0.55); c.lineTo(w * 0.3, h * 0.8); c.stroke(); c.strokeStyle = '#e0a21c'; c.beginPath(); c.arc(w * 0.75, h * 0.18, w * 0.1, 0, 7); c.stroke(); c.strokeStyle = '#b51e1a'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.62, h * 0.08); c.lineTo(w * 0.88, h * 0.28); c.moveTo(w * 0.88, h * 0.08); c.lineTo(w * 0.62, h * 0.28); c.stroke(); }, { rotY: PI, px: 260 });
  // The curtain breathes with the aircraft
  const cur = b.mover(() => { const n = b.q === 'low' ? 5 : 8; for (let i = 0; i < n; i++) b.cyl(0.03 + i * 0.045, -1.9, (i % 2) * 0.045 - 0.02, 0.036, 1.88, i % 2 ? '#34486b' : '#2c3e5e', { ...FAB, r2: 0.024, sides: 7 }); b.box(0.18, -1.32, 0, 0.38, 0.05, 0.1, AMBER, FAB); }, [-0.6, 1.98, FRONT + 0.07]); b.each((_d, t) => { cur.rotation.set(Math.sin(t * 0.9) * 0.018 + Math.sin(t * 2.3) * 0.006, 0, Math.sin(t * 0.63 + 1) * 0.022); });
  b.tube([[-0.62, 1.985, FRONT + 0.07], [0.62, 1.985, FRONT + 0.07]], 0.01, STEEL, { ...MET, sides: 5 });

  // Galley on the right side of the aircraft (-x). It looks toward the door.
  b.at(-1.1, 0, 12.42, PI / 2, () => { galley(b, 1.62, 0.95);
    b.box(0.5, 0.875, 0.12, 0.42, 0.12, 0.3, '#8b9195', { ...MET, bevel: 0.008 }); b.box(0.5, 0.925, 0.12, 0.38, 0.075, 0.26, '#1c2023', SOFT); b.box(0.5, 0.92, 0.283, 0.16, 0.025, 0.02, '#c5c9cb', MET); for (const [x, z] of [[0.42, 0.1], [0.5, 0.16]]) b.cyl(x, 0.985, z, 0.022, 0.16, '#d8a02c', { ...SAT, rotX: PI / 2, rotY: 0.3, sides: 8 }); b.box(0.6, 0.99, 0.1, 0.09, 0.03, 0.07, '#b5362a', SAT);
    b.cyl(-0.1, 1.066, 0.1, 0.034, 0.085, '#d9d4c8', { ...SOFT, r2: 0.04, sides: 10 }); b.box(-0.4, 1.066, 0.06, 0.2, 0.012, 0.14, '#c9c2ae', SOFT); });
  // Trolley parked against the partition
  b.at(-1.2, 0, 11.18, PI / 2, () => { cart(b, 0.36, 0.72); b.box(0, 1.015, 0, 0.34, 0.02, 0.68, '#6d7277', MET); for (let i = 0; i < 11; i++) b.cyl(-0.11 + (i % 3) * 0.1, 1.035, -0.26 + Math.floor(i / 3) * 0.1, 0.034, b.rand(0.08, 0.2), '#bdb8ab', { ...SOFT, r2: 0.041, sides: 9 }); for (const [x, z, c] of [[-0.06, 0.2, '#5f87a0'], [0.05, 0.24, '#5f87a0'], [0.12, 0.14, '#7d9a6a']] as const) { b.cyl(x, 1.035, z, 0.036, 0.2, c, { ...SOFT, finish: 'gloss', sides: 10 }); b.cyl(x, 1.235, z, 0.014, 0.035, '#e6e2d8', { ...SOFT, sides: 8 }); } }); b.wall(-1.6, 11.0, -0.84, 11.36);
  lavatory(b, 0.78, 2.1, FRONT + 0.03, 11.66, false);
  // Crew seat on the wall of the toilet, two empty hooks, the crew phone
  b.at(1.42, 0, 11.68, 0, () => {
    b.box(0, 0.42, 0.2, 0.42, 0.07, 0.38, '#2c3442', { ...FAB, bevel: 0.025, rotX: 0.03 }); b.box(0, 0.58, 0.045, 0.42, 0.62, 0.07, '#2c3442', { ...FAB, bevel: 0.03 }); b.box(0, 1.28, 0.05, 0.3, 0.17, 0.08, '#232a36', { ...FAB, bevel: 0.03 }); for (const s of [-1, 1]) { b.tube([[s * 0.11, 1.2, 0.1], [s * 0.1, 0.9, 0.11], [s * 0.05, 0.53, 0.22]], 0.017, '#b5362a', { ...SOFT, sides: 4 }); b.box(s * 0.2, 0.34, 0.16, 0.025, 0.12, 0.3, '#6d7277', MET); } b.box(0, 0.5, 0.24, 0.08, 0.03, 0.07, STEEL, MET);
    for (const x of [-0.12, 0.12]) { b.box(x, 1.6, 0.01, 0.05, 0.07, 0.015, '#77736b', SAT); b.tube([[x, 1.63, 0.02], [x, 1.6, 0.06], [x, 1.63, 0.075]], 0.008, STEEL, { ...MET, sides: 5 }); } b.paint(0, 1.7, 0.004, 0.36, 0.05, (c, w, h) => { c.fillStyle = '#3a3a38'; c.font = `600 ${h * 0.9}px "Saira Extra Condensed", sans-serif`; c.fillText('KEY', w * 0.1, h * 0.8); c.fillText('JACKET', w * 0.72, h * 0.8); }, { px: 220 });
    b.box(-0.44, 1.12, 0.03, 0.15, 0.4, 0.06, '#d2ccbd', { ...SAT, bevel: 0.012 }); b.box(-0.44, 1.17, 0.085, 0.055, 0.25, 0.05, '#22262b', { ...SAT, bevel: 0.018 }); b.tube([[-0.44, 1.17, 0.1], [-0.4, 1.0, 0.12], [-0.46, 0.92, 0.1], [-0.44, 1.1, 0.07]], 0.007, '#22262b', { ...SOFT, sides: 4 }); for (let i = 0; i < 3; i++) b.box(-0.49 + i * 0.05, 1.46, 0.064, 0.026, 0.026, 0.01, ['#ff5a40', '#6aa7ff', '#7dff9a'][i], { ...SOFT, glow: i ? 0.12 : 0.5, ch: 'accent' });
  });
  cabinDoor(b, 1, 12.42); b.box(1.4, 0.002, 12.44, 1.1, 0.008, 1.0, '#3c4146', { ...SOFT, grain: 'tile', skip: 'b' });
  b.box(0, 0.001, 12.0, 4.0, 0.007, 2.52, '#3b4045', { ...SOFT, grain: 'tile', scale: 1.2, finish: 'satin', skip: 'b' });

  // Wall and door of the flight deck
  for (const s of [1, -1]) b.box(s * 1.24, 0, DECK, 1.72, 2.25, 0.08, '#858178', { finish: 'satin', grain: 'plaster', scale: 0.8, solid: true }); b.box(0, 2.02, DECK, 0.8, 0.24, 0.08, '#858178', { ...SAT, occlude: true });
  b.box(0, 0.0, DECK + 0.01, 0.74, 2.0, 0.06, '#7f8488', { finish: 'satin', solid: true, bevel: 0.012 }); for (const y of [0.18, 1.12]) b.box(0, y, DECK - 0.024, 0.56, y < 1 ? 0.78 : 0.7, 0.012, '#878c90', { ...SAT, bevel: 0.006 }); for (const s of [1, -1]) b.box(s * 0.385, 0, DECK - 0.03, 0.05, 2.04, 0.05, '#6a6d70', SAT);
  b.cyl(0, 1.56, DECK - 0.045, 0.018, 0.02, '#16181b', { ...SOFT, rotX: PI / 2, finish: 'gloss', sides: 10 }); b.box(0.29, 1.0, DECK - 0.05, 0.05, 0.14, 0.04, STEEL, { ...MET, bevel: 0.01 }); b.paint(0, 1.72, DECK - 0.034, 0.5, 0.15, (c, w, h) => { c.fillStyle = '#1b2735'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9dfc4'; c.textAlign = 'center'; c.font = `700 ${h * 0.42}px "Saira Extra Condensed", sans-serif`; c.fillText('FLIGHT DECK', w / 2, h * 0.46); c.font = `600 ${h * 0.24}px "Saira Extra Condensed", sans-serif`; c.fillText('Crew only. Knock twice.', w / 2, h * 0.8); }, { rotY: PI, px: 260 });
  b.at(0.52, 1.2, DECK - 0.05, PI, () => { b.box(0, 0, 0, 0.1, 0.18, 0.03, '#24292e', { ...SAT, bevel: 0.008 }); for (let i = 0; i < 12; i++) b.box(-0.025 + (i % 3) * 0.025, 0.03 + Math.floor(i / 3) * 0.025, 0.017, 0.018, 0.018, 0.006, '#c9c6bc', { ...SOFT, glow: 0.03, ch: 'accent' }); b.box(0, 0.145, 0.018, 0.06, 0.014, 0.006, '#ff4a34', { ...SOFT, glow: 0.7, ch: 'accent' }); });
  b.halo(0.52, 1.352, DECK - 0.09, 0.14, '#ff5038', 'accent');
  // Medical locker, forced hands everywhere on it. A thread of blue cloth hangs from the hinge.
  b.at(1.34, 1.02, DECK - 0.05, PI, () => { b.box(0, 0, 0.08, 0.6, 0.66, 0.16, '#cfc9ba', { ...SAT, bevel: 0.015 }); b.box(0.01, 0.03, 0.166, 0.55, 0.6, 0.012, '#d8d3c5', SAT); b.paint(0, 0.4, 0.176, 0.3, 0.3, (c, w, h) => { c.fillStyle = '#b5362a'; c.fillRect(w * 0.36, h * 0.08, w * 0.28, h * 0.84); c.fillRect(w * 0.08, h * 0.36, w * 0.84, h * 0.28); }, { px: 160 }); b.paint(0, 0.13, 0.176, 0.44, 0.09, (c, w, h) => { c.fillStyle = '#2b2b2b'; c.font = `700 ${h * 0.8}px "Saira Extra Condensed", sans-serif`; c.textAlign = 'center'; c.fillText('MEDICAL  CAPTAIN\'S KEY', w / 2, h * 0.75); }, { px: 180 }); b.cyl(-0.23, 0.28, 0.175, 0.022, 0.02, STEEL, { ...MET, rotX: PI / 2, sides: 10 }); for (const y of [0.1, 0.52]) b.box(0.285, y, 0.165, 0.025, 0.07, 0.025, '#7c7f81', MET); b.geo(new THREE.PlaneGeometry(0.05, 0.09, 1, 2), 0.3, 0.47, 0.185, '#2d4f86', { ...FAB, rotZ: 0.4 }); });
  // The passenger list on its clip
  b.at(-0.73, 1.3, DECK - 0.045, PI, () => { b.box(0, 0, 0.008, 0.25, 0.36, 0.012, '#6b4a30', { ...SOFT, grain: 'wood' }); b.box(0, 0.33, 0.022, 0.1, 0.03, 0.02, STEEL, MET); b.paint(0, 0.165, 0.018, 0.21, 0.3, (c, w, h) => { c.fillStyle = '#ded8c6'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.52); for (let i = 0; i <= 8; i++) c.lineTo(w * (1 - i / 14), h * (0.55 + (i % 2) * 0.035)); c.lineTo(w * 0.4, h * 0.66); c.lineTo(w, h * 0.68); c.lineTo(w, h); c.lineTo(0, h); c.fill(); c.fillStyle = '#2a2d33'; for (let i = 0; i < 17; i++) { const y = h * (0.05 + i * 0.055); if (i > 8 && i < 12) { c.fillRect(w * 0.06, y, w * 0.2, 1.4); continue; } c.fillRect(w * 0.06, y, w * 0.12, 1.4); c.fillRect(w * 0.24, y, w * (0.3 + ((i * 7) % 5) * 0.06), 1.4); } }, { px: 420 }); });
  b.light({ at: [0, 2.1, 12.0], color: WARM, power: 3.0, range: 5.5, ch: 'accent' }); b.light({ at: [1.3, 2.05, 12.45], color: '#ffe2bd', power: 1.0, range: 3, ch: 'accent' });
}
function flightMap(c: C2, w: number, h: number, t: number, mood: string): void {
  if (mood === 'dark') { c.fillStyle = '#05070a'; c.fillRect(0, 0, w, h); return; }
  const g = c.createLinearGradient(0, 0, w, 0), day = mood === 'dawn' ? 0.62 : mood === 'evening' ? 0.8 : 0.9; g.addColorStop(0, '#081226'); g.addColorStop(day - 0.12, '#0f2340'); g.addColorStop(day, '#b8702e'); g.addColorStop(1, '#f7e3b4'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(70,120,96,.55)'; for (const [x, y, a, d] of [[0.16, 0.35, 0.13, 0.2], [0.36, 0.62, 0.16, 0.16], [0.6, 0.36, 0.14, 0.22], [0.86, 0.6, 0.1, 0.24]]) { c.beginPath(); for (let i = 0; i < 14; i++) { const k = (i / 14) * 6.283, r = 1 + 0.3 * Math.sin(i * 2.4 + x * 20); c.lineTo(w * (x + Math.cos(k) * a * r), h * (y + Math.sin(k) * d * r)); } c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.12)'; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo((w * i) / 6, 0); c.lineTo((w * i) / 6, h); c.stroke(); }
  c.strokeStyle = '#ffd58a'; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(w * 0.93, h * 0.4); c.quadraticCurveTo(w * 0.7, h * 0.24, w * 0.46, h * 0.46); c.stroke(); c.setLineDash([]); const p = 0.5 + 0.5 * Math.sin(t * 3); c.fillStyle = '#fff'; c.save(); c.translate(w * 0.46, h * 0.46); c.rotate(0.55); c.beginPath(); c.moveTo(-h * 0.07, 0); c.lineTo(h * 0.05, -h * 0.045); c.lineTo(h * 0.03, 0); c.lineTo(h * 0.05, h * 0.045); c.fill(); c.restore(); c.strokeStyle = `rgba(255,255,255,${0.5 - p * 0.4})`; c.beginPath(); c.arc(w * 0.46, h * 0.46, h * (0.06 + p * 0.07), 0, 7); c.stroke();
  c.fillStyle = 'rgba(4,8,14,.72)'; c.fillRect(0, h * 0.84, w, h * 0.16); c.fillStyle = '#f2e6c8'; c.font = `600 ${h * 0.1}px "Saira Extra Condensed", "Arial Narrow", sans-serif`; c.fillText('HESPERA 702   HEADING WEST', w * 0.03, h * 0.95); c.textAlign = 'right'; c.fillStyle = '#ffb05a'; c.fillText('SUNRISE BEHIND US', w * 0.97, h * 0.95); c.textAlign = 'left';
}

function rear(b: SetBuilder): void {
  lavatory(b, 0.78, 2.1, -11.2, REAR, true); lavatory(b, -2.1, -0.78, -11.2, REAR, false); b.box(0, 2.0, REAR - 0.03, 1.56, 0.26, 0.06, '#8f8b82', SAT); b.box(0, 2.01, REAR + 0.015, 0.5, 0.13, 0.03, '#20252a', SAT); b.paint(0, 2.075, REAR + 0.034, 0.46, 0.11, exitArt, { px: 200, glow: 0.35, ch: 'alarm' });
  b.box(0, 0.001, -11.7, 4.0, 0.007, 2.6, '#3b4045', { ...SOFT, grain: 'tile', scale: 1.2, finish: 'satin', skip: 'b' });
  b.at(0, 0, -12.28, 0, () => { galley(b, 3.5, 0.65, { rear: true }); b.box(0.86, 1.066, 0.14, 0.3, 0.02, 0.16, '#9b9fa1', MET); cloth(b, 1.28, 1.07, 0.12, 0.34, 0.24, '#b9a79f', { lump: 0.03, fall: 0.35 }); });
  cabinDoor(b, 1, -11.7); cabinDoor(b, -1, -11.7);
  // Water on the floor by the rear door, and four drops of blood that stop at the back wall
  b.paint(1.35, 0.014, -11.72, 0.9, 0.7, (c, w, h) => { for (const [x, y, r] of [[0.6, 0.5, 0.3], [0.35, 0.62, 0.16], [0.8, 0.3, 0.14], [0.2, 0.4, 0.07]]) { const g = c.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r); g.addColorStop(0, 'rgba(120,140,160,.34)'); g.addColorStop(0.85, 'rgba(120,140,160,.24)'); g.addColorStop(1, 'rgba(120,140,160,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }, { rotX: -PI / 2, px: 90, finish: 'gloss' });
  for (const [x, z, r] of [[0.16, -9.6, 0.05], [0.05, -10.35, 0.04], [0.2, -11.1, 0.06], [0.1, -11.85, 0.05]]) b.paint(x, 0.013, z, r * 3, r * 3, (c, w, h) => { c.fillStyle = '#4e100d'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.24, 0, 7); c.fill(); for (let i = 0; i < 5; i++) { const a = i * 1.4 + x * 30; c.beginPath(); c.arc(w * (0.5 + Math.cos(a) * 0.36), h * (0.5 + Math.sin(a) * 0.36), w * 0.05, 0, 7); c.fill(); } }, { rotX: -PI / 2, px: 260, finish: 'gloss' });
  b.box(0, 0, TAIL, 4.3, 2.3, 0.1, '#6a6d70', { ...SOFT, occlude: true });
  b.light({ at: [0, 2.08, -11.7], color: '#ffdcb4', power: 3.4, range: 5, ch: 'accent' });
  // Wet clothes on a line between the toilets
  if (b.q !== 'low') { const line = b.mover(() => { b.tube([[-0.76, 0, 0], [0, -0.07, 0], [0.76, 0, 0]], 0.005, '#cfcabd', { ...SOFT, sides: 4 }); for (const [x, w, h, c] of [[-0.42, 0.22, 0.3, '#7c8b95'], [-0.12, 0.16, 0.2, '#b7ada0'], [0.36, 0.26, 0.34, '#5d4a56']] as const) b.box(x, -0.05 - h, 0, w, h, 0.014, c, { ...FAB, rotZ: x * 0.06 }); }, [0, 1.98, -10.8]); b.each((_d, t) => { line.rotation.x = Math.sin(t * 1.1) * 0.05 + Math.sin(t * 2.7) * 0.015; }); }
}

// ------------------------------------------------------------------ what sixty people leave around
function belongings(b: SetBuilder): void {
  const low = b.q === 'low', put = (n: number, c: string, dz = 0, y = 0): V3 => [COL[c], y, rowZ(n) + dz];
  const blanket = (n: number, c: string, col: string, fall = 0.35) => { const [x, , z] = put(n, c, 0.08); cloth(b, x + b.rand(-0.03, 0.03), 0.485, z, 0.5, 0.56, col, { yaw: b.rand(-0.15, 0.15), fall, lump: 0.06 }); };
  const pillow = (n: number, c: string) => { const [x, , z] = put(n, c, -0.12, 0); b.box(x, 0.47, z, 0.36, 0.13, 0.24, '#c9c4b6', { ...FAB, bevel: 0.055, rotX: -0.9, rotZ: b.rand(-0.2, 0.2) }); };
  const bag = (x: number, y: number, z: number, col: string, yaw = 0, s = 1) => b.at(x, y, z, yaw, () => { b.box(0, 0, 0, 0.3, 0.36, 0.19, col, { ...FAB, bevel: 0.055 }); b.box(0, 0.04, 0.105, 0.22, 0.16, 0.05, col, { ...FAB, bevel: 0.02 }); b.tube([[-0.05, 0.35, 0], [0, 0.41, 0], [0.05, 0.35, 0]], 0.01, '#1c1e22', { ...SOFT, sides: 4 }); }, s);
  const coat = (n: number, side: number, col: string) => { const z = rowZ(n) - 0.36, x = side * 0.62; b.box(x, 0.42, z, 0.36, 0.56, 0.05, col, { ...FAB, bevel: 0.022, rotX: -0.08 }); b.box(x + side * 0.2, 0.45, z - 0.01, 0.1, 0.44, 0.05, col, { ...FAB, bevel: 0.02, rotZ: -side * 0.12 }); };
  /** An open table with things on it, in front of a seat. */
  const table = (n: number, c: string, fn: () => void) => { const [x, , z] = put(n, c, 0.38); b.box(x, 0.675, z, 0.42, 0.018, 0.25, '#8e9297', { ...SAT, bevel: 0.007 }); for (const s of [-1, 1]) b.box(x + s * 0.2, 0.655, z + 0.09, 0.014, 0.022, 0.3, '#6d7277', MET); b.at(x, 0.695, z, 0, fn); };
  const cup = (x: number, z: number, y = 0) => b.cyl(x, y, z, 0.027, 0.075, '#ded9cc', { ...SOFT, r2: 0.034, sides: 9 });

  // Your place: 17A
  blanket(17, 'a', '#7d6a4e', 0.2); table(17, 'b', () => { cup(-0.12, 0.02); b.box(0.06, 0, 0.0, 0.075, 0.009, 0.15, '#15181c', { ...SOFT, finish: 'gloss', rotY: 0.4 }); b.box(0.06, 0.0095, 0.0, 0.064, 0.002, 0.135, '#a9ccff', { ...SOFT, glow: 0.35, ch: 'accent', rotY: 0.4, skip: 'b' }); }); bag(COL.b, 0.47, rowZ(17) + 0.02, '#4b5b48', 0.15);
  // A photo taped next to a window, where somebody wakes up every day
  b.paint(2.12, 1.19, rowZ(10) - 0.09, 0.09, 0.12, (c, w, h) => { c.fillStyle = '#d8d2c0'; c.fillRect(0, 0, w, h); c.fillStyle = '#6f8ea0'; c.fillRect(w * 0.08, h * 0.07, w * 0.84, h * 0.66); c.fillStyle = '#c9a878'; c.fillRect(w * 0.08, h * 0.5, w * 0.84, h * 0.23); for (const [x, y, k] of [[0.36, 0.42, '#7d3a34'], [0.58, 0.45, '#2f4a6a'], [0.47, 0.56, '#d0a23a']] as const) { c.fillStyle = k; c.fillRect(w * (x - 0.07), h * y, w * 0.14, h * 0.26); c.fillStyle = '#c08a66'; c.beginPath(); c.arc(w * x, h * (y - 0.05), w * 0.06, 0, 7); c.fill(); } c.fillStyle = '#2a2d33'; c.font = `${h * 0.13}px "Segoe Print", cursive`; c.fillText('June', w * 0.3, h * 0.9); }, { rotY: -PI / 2, rotZ: 0.05, px: 600 });
  // Tessa, 19A: six paper cups, a coat, shoes side by side, a book folded at page nineteen, her bag
  table(19, 'b', () => { for (let i = 0; i < 6; i++) cup(-0.15 + (i % 3) * 0.075, -0.05 + Math.floor(i / 3) * 0.08); b.box(0.12, 0, 0.02, 0.12, 0.022, 0.17, '#7a2f35', { ...SOFT, rotY: -0.2 }); b.box(0.12, 0.022, 0.02, 0.11, 0.004, 0.16, '#d9d2be', { ...SOFT, rotY: -0.2 }); }); bag(COL.b + 0.02, 0.47, rowZ(19) - 0.02, '#8a4b3c', -0.1); cloth(b, COL.b - 0.03, 0.5, rowZ(19) + 0.18, 0.44, 0.3, '#5d6a52', { fall: 0.5 }); for (const s of [0, 0.11]) b.box(COL.b - 0.07 + s, 0, rowZ(19) + 0.3, 0.085, 0.075, 0.24, '#3a2c28', { solid: false, grain: 'leather', bevel: 0.03 });
  // 22C: nobody. The belt is closed.
  b.tube([[COL.c - 0.2, 0.475, rowZ(22) - 0.1], [COL.c - 0.08, 0.5, rowZ(22) + 0.02], [COL.c + 0.08, 0.5, rowZ(22) + 0.02], [COL.c + 0.2, 0.475, rowZ(22) - 0.1]], 0.02, '#646a72', { ...SOFT, sides: 5 }); b.box(COL.c, 0.495, rowZ(22) + 0.03, 0.07, 0.022, 0.05, STEEL, { ...SOFT, finish: 'chrome' }); b.paint(COL.c, 0.475, rowZ(22) + 0.05, 0.4, 0.36, (c, w, h) => { const g = c.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, w * 0.45); g.addColorStop(0, 'rgba(8,10,18,.5)'); g.addColorStop(1, 'rgba(8,10,18,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, { rotX: -PI / 2, px: 60 });
  // The box with a blue ribbon, in the open locker over row 11
  b.at(1.0, 1.69, rowZ(11) - 0.18, 0.1, () => { b.box(0, 0, 0, 0.3, 0.15, 0.3, '#d3c3a0', { ...SOFT, bevel: 0.01 }); b.box(0, -0.001, 0, 0.31, 0.156, 0.035, '#2f62b4', SAT); b.box(0, -0.001, 0, 0.035, 0.157, 0.31, '#2f62b4', SAT); for (const s of [-1, 1]) b.box(s * 0.045, 0.152, 0, 0.09, 0.03, 0.04, '#3a70c6', { ...SAT, bevel: 0.012, rotZ: s * 0.35 }); b.paint(-0.152, 0.075, 0.09, 0.1, 0.06, hand(['For', 'Grandma'], '#efe8d4'), { rotY: -PI / 2, px: 420 }); });
  // Radio amateur at 14C, builder at 14D, old man at 3A
  table(14, 'e', () => { b.box(0, 0, 0, 0.22, 0.09, 0.13, '#2f3438', { ...SAT, bevel: 0.012 }); b.box(-0.03, 0.03, -0.068, 0.09, 0.035, 0.006, '#ffb14a', { ...SOFT, glow: 0.25, ch: 'accent' }); b.cyl(0.07, 0.045, -0.075, 0.016, 0.02, '#c5c9cb', { ...MET, rotX: PI / 2, sides: 8 }); b.tube([[0.08, 0.09, 0.03], [0.1, 0.42, 0.05]], 0.004, '#c5c9cb', { ...MET, sides: 4 }); }); b.box(COL.e, 0.47, rowZ(14), 0.4, 0.19, 0.24, '#9a3d2a', { ...SAT, bevel: 0.02 }); b.box(COL.e, 0.66, rowZ(14), 0.16, 0.03, 0.03, '#26292d', SAT);
  b.box(COL.b, 0.475, rowZ(3) + 0.03, 0.2, 0.03, 0.14, '#4c3326', { solid: false, grain: 'leather', bevel: 0.01, rotY: 0.2 }); b.cyl(COL.b + 0.05, 0.505, rowZ(3) + 0.02, 0.028, 0.012, '#c9a14e', { ...MET, sides: 12 }); b.box(COL.a - 0.02, 0.0, rowZ(3) + 0.38, 0.34, 0.26, 0.16, '#5a3f2c', { solid: false, grain: 'leather', bevel: 0.03 });

  // Everybody else
  const taken = new Set(['3a', '3c', '7c', '7d', '14a', '14b', '14c', '14d', '14e', '17a', '17b', '19a', '19b', '19c', '22c', '3b', ...PEOPLE]);
  for (let r = 1; r <= ROWS; r++) for (const c of 'abcdef') {
    const k = `${r}${c}`, u = b.rand(), v = b.rand(); if (taken.has(k)) { if (!low && u < 0.4 && !['22c', '17a', '19a'].includes(k)) bag(COL[c] + b.rand(-0.06, 0.06), 0, rowZ(r) + 0.42, b.pick(CLOTHS), b.rand(-0.3, 0.3), 0.72); continue; }
    if (u < 0.2) { blanket(r, c, b.pick(CLOTHS)); if (v < 0.6) pillow(r, c); } else if (u < 0.3) pillow(r, c); else if (u < 0.44) bag(COL[c], 0.47, rowZ(r) - 0.02, b.pick(CLOTHS), b.rand(-0.4, 0.4), b.rand(0.8, 1)); else if (u < 0.52 && !low) table(r, c, () => { cup(b.rand(-0.14, 0), 0); if (v < 0.5) b.box(0.08, 0, 0, 0.12, 0.02, 0.17, b.pick(CLOTHS), { ...SOFT, rotY: b.rand(-0.4, 0.4) }); else b.cyl(0.1, 0, 0.02, 0.03, 0.17, '#6d93a8', { ...SOFT, finish: 'gloss', sides: 9 }); });
    if (!low && v > 0.8) b.box(COL[c] + 0.05, 0, rowZ(r) + 0.3, 0.28, 0.2, 0.2, b.pick(CLOTHS), { ...FAB, bevel: 0.05, rotY: b.rand(-0.4, 0.4) });
  }
  for (const [r, s, c] of [[5, -1, '#4a3b33'], [9, 1, '#39475a'], [12, -1, '#6a5a42'], [16, 1, '#3e3a48'], [21, -1, '#5a3a36'], [24, 1, '#46524a']] as const) coat(r, s, c);
  // On the aisle floor: a teddy bear, a lost shoe, a rolled magazine
  b.at(0.36, 0, rowZ(10) + 0.3, -1.1, () => { b.sphere(0, 0.09, 0, 0.075, '#8a6240', { ...FAB, squash: 1.15, detail: 10 }); b.sphere(0, 0.21, 0.015, 0.055, '#8a6240', { ...FAB, detail: 10 }); for (const s of [-1, 1]) { b.sphere(s * 0.045, 0.255, 0.01, 0.022, '#7a5434', { ...FAB, detail: 6 }); b.sphere(s * 0.05, 0.03, 0.08, 0.032, '#7a5434', { ...FAB, detail: 6 }); b.sphere(s * 0.08, 0.11, 0.035, 0.027, '#7a5434', { ...FAB, detail: 6 }); b.sphere(s * 0.02, 0.222, 0.066, 0.006, '#111', { ...SOFT, detail: 6, finish: 'gloss' }); } });
  b.box(-0.36, 0, rowZ(5) + 0.1, 0.08, 0.07, 0.22, '#7a7f86', { ...FAB, bevel: 0.03, rotY: 0.5 }); b.cyl(-0.33, 0.02, rowZ(16), 0.02, 0.24, '#b9b19c', { ...SOFT, rotX: PI / 2, rotY: 0.5, sides: 8 });
  // One oxygen mask fell in the first hour and nobody could put it back
  const mask = b.mover(() => { b.tube([[0, 0, 0], [0.01, -0.22, 0.01], [0, -0.42, 0]], 0.005, '#cfd3cc', { ...SOFT, sides: 4 }); b.cyl(0, -0.51, 0, 0.045, 0.09, '#d8b23a', { ...SAT, r2: 0.03, sides: 10 }); b.box(0, -0.6, 0, 0.09, 0.09, 0.012, '#c9ced0', SAT); }, [-1.24, 1.62, rowZ(10) + 0.2]); b.each((_d, t) => { mask.rotation.set(Math.sin(t * 1.35) * 0.07 + Math.sin(t * 3.1) * 0.02, 0, Math.cos(t * 1.1) * 0.06); });
}
/** Seats with background passengers. Two rows in front of every story seat stay empty, so the camera has room. */
const PEOPLE = ['1d', '1f', '2f', '4b', '4e', '4f', '5a', '5f', '6f', '8a', '8b', '8e', '8f', '9a', '9b', '9d', '9e', '10f', '11a', '11b', '11f', '13f', '15e', '15f', '16f', '16d', '18f', '20a', '20e', '20d', '21f', '21e', '23a', '23b', '23e', '23f', '24c', '24d', '24f'];

/** Thin blades of daylight that reach in under the shades and move when the aircraft banks. One draw call. */
function blades(b: SetBuilder): void {
  const pos: number[] = [], k: number[] = [], e: number[] = [], idx: number[] = []; for (let r = 1; r <= ROWS; r++) { const z = rowZ(r) + 0.2, i = pos.length / 3, w = 0.1; for (const [u, s] of [0, 0.4, 1].flatMap((u) => [[u, -1], [u, 0], [u, 1]])) { pos.push(2.11 - u * 1.7, SILL, z + s * (w + u * 0.06) - u * 0.12); e.push(s); k.push(u, r === 19 ? 1.6 : r === 14 ? 1.3 : 0.6 + ((r * 37) % 10) * 0.04); } for (const q of [0, 1, 3, 4]) idx.push(i + q, i + q + 1, i + q + 3, i + q + 1, i + q + 4, i + q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1)); g.setIndex(idx); const T = { value: 0 };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: T, uCh: b.u.uCh }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 aK; attribute float aE; uniform float uT; varying float vA, vE; void main(){ vec3 p = position; float a = -.13 + .1*sin(uT*.31) + .035*sin(uT*1.3 + p.z*.2); p.y += a*aK.x*1.7; p.z += .18*sin(uT*.23)*aK.x; vA = aK.y*pow(1.-aK.x, 1.8); vE = aE; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: 'varying float vA, vE; uniform vec3 uCh[4]; void main(){ float e = 1.-vE*vE; gl_FragColor = vec4(vec3(1.,.88,.7)*uCh[3]*vA*e*e*.17, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  m.renderOrder = 4; m.frustumCulled = false; b.add(m); b.each((_d, t) => { T.value = t; });
}

export default defineSet({
  id: 'cabin', surface: 'carpet',
  moods: {
    evening: { ch: { main: [0.85, '#ffe3c4'], accent: 0.9, alarm: 0.5, sun: [0.42, '#ffb070'] }, fx: { sun: 'breathe' }, ambient: ['#8b8478', '#3a3430', 0.17], fog: ['#1b1714', 9, 34], exposure: 1.1, key: 0.5, dust: 0.35, bloom: 0.3, grade: { tint: '#fff7ec', contrast: 1.06, saturation: 0.98 } },
    night: { ch: { main: [0.2, '#7f9fe0'], accent: 0.95, alarm: 0.4, sun: 0 }, ambient: ['#4d6590', '#1d2028', 0.14], fog: ['#0a0e17', 7, 30], exposure: 1.2, key: 0.6, dust: 0.25, bloom: 0.4, grade: { tint: '#f1f5ff', contrast: 1.08, saturation: 0.95 } },
    dark: { ch: { main: 0, accent: 0.1, alarm: [0.85, '#a9d8c4'], sun: [0.16, '#a9c2ee'] }, ambient: ['#46607f', '#14181f', 0.17], fog: ['#060a10', 5, 26], exposure: 1.35, dust: 0.3, bloom: 0.4, grade: { tint: '#e8f2ff', contrast: 1.08, saturation: 0.8 } },
    alert: { ch: { main: [0.1, '#ff9a80'], accent: 0.3, alarm: [1.25, '#ff3b28'], sun: 0 }, fx: { alarm: 'pulse', accent: 'flicker' }, ambient: ['#6a4446', '#22161a', 0.16], fog: ['#140809', 6, 28], exposure: 1.25, dust: 0.3, bloom: 0.45, grade: { tint: '#fff0ea', contrast: 1.1, saturation: 1 } },
    dawn: { ch: { main: [0.08, '#a9bce8'], accent: 0.35, alarm: 0.3, sun: 1.5 }, ambient: ['#66789a', '#2a2624', 0.16], fog: ['#10131b', 6, 28], exposure: 1.15, key: 0.25, dust: 1.3, bloom: 0.6, grade: { tint: '#fffaf2', contrast: 1.1, saturation: 0.86 } },
  },
  build(b) {
    b.far = 60; b.probe(0, 1.5, 4); const hi = b.q === 'high';
    hull(b); bins(b); for (let r = 1; r <= ROWS; r++) for (const side of [1, -1]) triple(b, { row: r, side, hi }); front(b); rear(b); belongings(b); blades(b);

    // ---- light
    for (const z of [8.6, 4.4, 0.2, -4, -8.2]) b.light({ at: [0, 2.17, z - 1.4], to: [0, 2.17, z + 1.4], color: '#ffe9d0', power: 4.4, range: 4.4 });
    for (const z of [9.2, 4.6, 0, -4.6, -9.2]) b.light({ at: [0, 2.15, z], color: '#ffffff', power: 2.3, range: 5, ch: 'alarm' }); for (let z = -9; z < 11; z += 4) b.light({ at: [0, 0.16, z], color: '#ffffff', power: 0.5, range: 2.4, ch: 'alarm', shadow: false });
    // Reading lamps: over the people of the story, and a few of the others
    for (const [r, c] of [[3, 'a'], [3, 'c'], [7, 'c'], [7, 'd'], [14, 'a'], [14, 'b'], [14, 'c'], [14, 'd'], [17, 'a'], [19, 'a'], [19, 'c'], [22, 'c'], [2, 'f'], [5, 'f'], [9, 'b'], [10, 'f'], [11, 'a'], [16, 'f'], [21, 'e'], [23, 'b']] as [number, string][]) { const x = COL[c], z = rowZ(r); b.light({ at: [x * 0.96, 1.6, z + 0.28], aim: [x, 0.7, z + 0.02], angle: 0.5, color: WARM, power: 2.3, range: 2.6, ch: 'accent', shadow: false, halo: 0.2 }); if (b.q !== 'low') b.shaft([x * 0.96, 1.6, z + 0.26], [x, 0.55, z + 0.05], 0.05, 0.05, WARM, 0.1, 'accent', 7); }
    for (const z of [rowZ(2), rowZ(11), rowZ(18)]) b.light({ at: [0, 2.1, z + 0.5], aim: [0, 0.6, z], angle: 0.55, color: '#ffdcb6', power: 1.9, range: 3.4, ch: 'accent' });
    // Galley light falls through the curtain down the aisle
    b.key([0.15, 2.05, 11.9], [0, 0.7, 5.6], '#ffdcb0', 0.85, 0.42);

    // ---- people, places, cameras
    const seat = (n: string, k: string) => { const r = Number(k.slice(0, -1)), c = k.slice(-1); b.mark(n, [COL[c], 0, rowZ(r) + 0.02], [COL[c], 40], SEAT); };
    for (const k of ['3a', '3c', '7c', '7d', '14a', '14b', '14c', '14d', '19a', '19c', '22c']) seat(`seat_${k}`, k); seat('your_seat', '17a');
    b.mark('aisle_front', [0, 0, rowZ(1) - 0.35], [0, 0]); b.mark('aisle_mid', [0, 0, rowZ(11)], [0, 40]); b.mark('aisle_back', [0, 0, rowZ(18)], [0, 40]); b.mark('galley', [-0.4, 0, 11.95], [0.4, 9]); b.mark('deck_door', [0.25, 0, 12.72], [-0.1, 9]); b.mark('rear_galley', [0, 0, -11.65], [0, 0]);
    b.camLow = 1.22;
    for (const k of PEOPLE) { const r = Number(k.slice(0, -1)), c = k.slice(-1); b.extra('passenger', COL[c], rowZ(r) + 0.02, 0, (r * 7 + c.charCodeAt(0)) % 5 < 2 ? 'sleep' : 'sit'); }
    b.view('wide_front', [0.12, 1.78, rowZ(9)], [-0.05, 1.18, 11], 52); b.view('wide_back', [-0.1, 1.8, rowZ(6) + 0.3], [0.06, 1.0, -7], 54); b.view('galley', [1.62, 1.66, 13.0], [-0.42, 1.14, 11.1], 56);
    b.view('window', [1.22, 1.24, rowZ(10) - 0.02], [2.12, 0.97, rowZ(10) + 0.5], 46); b.view('aisle_low', [0.08, 0.32, rowZ(6)], [-0.02, 0.82, -4], 50); b.view('overhead', [0.12, 2.06, rowZ(8)], [-0.12, 0.7, rowZ(13)], 58); b.view('your_seat', [0.5, 1.55, rowZ(16) + 0.02], [1.66, 0.78, rowZ(17) + 0.12], 50);
    b.spot('med_locker', [1.34, 1.35, 13.1], [1.2, 12.6]); b.spot('manifest_clip', [-0.73, 1.46, 13.22], [-0.45, 12.6]); b.spot('overhead_bin', [0.95, 1.78, rowZ(11) - 0.18], [0.1, rowZ(11) - 0.18]); b.spot('seat_22c', [COL.c, 0.55, rowZ(22)], [0, rowZ(22)]); b.spot('galley_drawer', [-1.0, 0.95, 11.92], [-0.45, 11.92]); b.spot('crew_phone', [0.98, 1.3, 11.78], [0.9, 12.25]);
    b.spot('window_shade', [2.1, 0.95, rowZ(19) + 0.2], [0.2, rowZ(19) + 0.2]); b.spot('floor_blood', [0.15, 0.04, -11.1], [0, -10.4]); b.spot('trolley', [-0.95, 1.05, 11.18], [-0.35, 11.3]); b.spot('bag_19a', [COL.b, 0.7, rowZ(19)], [0.2, rowZ(19)]); b.spot('jumpseat', [1.42, 0.8, 11.85], [1.3, 12.3]); b.spot('rear_door', [1.95, 1.15, -11.7], [1.3, -11.7]);
    b.walk(-0.3, -11.4, 0.3, 11.2); b.walk(-0.5, 11.0, 0.48, 12.95); b.walk(0.4, 12.0, 1.62, 12.95); b.walk(-1.75, -12.0, 1.55, -11.45);
  },
});
