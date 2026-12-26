// Shared props for airports: seats, belts, trolleys, signs, vending machines, vehicles on the apron, the jet bridge.
import * as THREE from 'three';
import type { Channel, Look, SetBuilder, V3 } from '../kit';
import { bar, cbox, cloth, CLOTHES, FONT, rod, suitcase } from './ruins';

const PI = Math.PI, STEEL = '#8b949a', DARK = '#14181c';
type C2 = CanvasRenderingContext2D;
export const AMBER = '#f0b04a', INK = '#12171d';

/** A row of joined airport seats, 0.6 m each, 0.45 m high. Local +z is where people look. */
export function seatRow(b: SetBuilder, x: number, z: number, yaw: number, n: number, o: { color?: string; tipped?: boolean; ports?: boolean } = {}): void {
  const c = o.color ?? '#28323c', w = 0.6, L = n * w, lo = b.q === 'low';
  b.at(x, o.tipped ? 0.3 : 0, z, yaw, () => {
    const tip = o.tipped ? -1.5 : 0, s = Math.sin(tip), k = Math.cos(tip);
    const part = (px: number, py: number, pz: number, W: number, H: number, D: number, col: string, l: Look = {}) => { const cy = py + H / 2, Y = cy * k - pz * s, Z = cy * s + pz * k; cbox(b, px, Y - H / 2, Z, W, H, D, col, { r: 0.02, ...l, rotX: (l.rotX ?? 0) + tip }); };
    for (let i = 0; i < n; i++) {
      const px = (i - (n - 1) / 2) * w; part(px, 0.385, 0.02, 0.53, 0.075, 0.5, c, { grain: 'leather', finish: 'satin', rotX: 0.05 }); part(px, 0.46, -0.245, 0.53, 0.47, 0.055, c, { grain: 'leather', finish: 'satin', rotX: -0.2 });
      if (lo && i % 2) continue; part(px - w / 2, 0.62, -0.02, 0.045, 0.028, 0.36, '#0f1215', { finish: 'satin' }); part(px - w / 2, 0.36, -0.02, 0.022, 0.27, 0.035, STEEL, { finish: 'metal' });
    }
    part(L / 2, 0.62, -0.02, 0.045, 0.028, 0.36, '#0f1215', { finish: 'satin' }); part(L / 2, 0.36, -0.02, 0.022, 0.27, 0.035, STEEL, { finish: 'metal' });
    part(0, 0.31, -0.03, L, 0.06, 0.075, STEEL, { finish: 'metal' });
    for (const q of [-1, 1]) { const lx = q * (L / 2 - 0.55); part(lx, 0.02, -0.03, 0.05, 0.3, 0.07, STEEL, { finish: 'metal' }); part(lx, 0, -0.03, 0.06, 0.03, 0.56, STEEL, { finish: 'metal' }); }
    if (o.ports) for (let i = 1; i < n; i += 2) part((i - n / 2) * w, 0.49, 0.18, 0.07, 0.05, 0.02, '#e8ecef', { glow: 0.03, ch: 'accent' });
    b.wall(-L / 2, -0.36, L / 2, o.tipped ? 0.55 : 0.28);
  });
}

/** Queue posts with belts between them. down = post k is lying on the floor. */
export function stanchions(b: SetBuilder, pts: [number, number][], o: { belt?: string; down?: number[] } = {}): void {
  pts.forEach(([x, z], i) => {
    if (o.down?.includes(i)) { rod(b, [x, 0.05, z], [x + 0.82, 0.05, z + 0.42], 0.026, '#23292f', { finish: 'metal', sides: 8 }); b.cyl(x - 0.04, 0.02, z - 0.02, 0.16, 0.03, '#23292f', { finish: 'metal', sides: 14, rotZ: 1.35, solid: false }); return; }
    b.cyl(x, 0, z, 0.165, 0.025, '#23292f', { finish: 'metal', sides: 16, solid: false }); rod(b, [x, 0.02, z], [x, 0.97, z], 0.026, '#23292f', { finish: 'metal', sides: 8 }); b.cyl(x, 0.9, z, 0.036, 0.11, '#0d0f12', { sides: 10, solid: false });
    const q = pts[i + 1]; if (q && !o.down?.includes(i + 1)) bar(b, [x, 0.94, z], [q[0], 0.94, q[1]], 0.055, o.belt ?? '#7d2a22', { t2: 0.006 });
  });
}

/** Luggage trolley, with cases on it if you want. */
export function trolley(b: SetBuilder, x: number, z: number, yaw: number, load = 0): void {
  b.at(x, 0, z, yaw, () => {
    const M: Look = { finish: 'metal' }; cbox(b, 0, 0.17, 0, 0.58, 0.035, 0.92, STEEL, { ...M, r: 0.01 }); for (const s of [-0.27, 0.27]) { rod(b, [s, 0.18, -0.44], [s * 0.96, 1.0, -0.56], 0.016, STEEL, M); b.cyl(s * 0.85, 0.02, 0.36, 0.06, 0.03, DARK, { rotZ: PI / 2, sides: 10, solid: false }); b.cyl(s, 0.04, -0.34, 0.08, 0.035, DARK, { rotZ: PI / 2, sides: 10, solid: false }); } rod(b, [-0.29, 1.0, -0.56], [0.29, 1.0, -0.56], 0.02, '#b23a2c', { finish: 'satin' });
    cbox(b, 0, 0.55, -0.5, 0.5, 0.3, 0.02, '#2b5a78', { finish: 'satin', r: 0.01 }); if (load) { suitcase(b, 0, 0.12, PI / 2, 'flat', true, 0.2); if (load > 1) suitcase(b, 0.02, 0.08, 0.1, 'flat', true, 0.46); if (load > 2) cbox(b, 0, 0.74, 0.05, 0.36, 0.24, 0.26, '#3f4d5c', { grain: 'fabric', r: 0.06 }); }
  });
  b.wall(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
}

/** Snack machine with a lit front. */
export function vending(b: SetBuilder, x: number, z: number, yaw: number, o: { body?: string; name?: string; drinks?: boolean; ch?: Channel; stock?: number } = {}): void {
  const ch = o.ch ?? 'accent';
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, -0.02, 1.0, 1.9, 0.76, o.body ?? '#243a4c', { finish: 'satin', solid: true }); cbox(b, 0, 1.72, 0.37, 0.96, 0.16, 0.03, '#0e1216', { r: 0.008 }); b.sign(o.name ?? 'SNACKS', 0, 1.8, 0.388, 0.9, 0.14, { bg: null, fg: '#ffe6b0', glow: 0.5, ch, px: 150 });
    b.paint(-0.13, 1.08, 0.366, 0.7, 1.2, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dcecf5'); g.addColorStop(0.16, '#8fa9b8'); g.addColorStop(1, '#3a4c58'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let r = 0; r < 6; r++) { const y = h * (0.055 + r * 0.155), n = o.drinks ? 7 : 5; for (let k = 0; k < n; k++) { if (b.rand() > (o.stock ?? 0.8)) continue; const px = w * (0.05 + (k * 0.92) / n), pw = (w * 0.72) / n; c.fillStyle = b.pick(['#c23a2c', '#d9a53a', '#2f7a9a', '#4f8a4a', '#8a4f8a', '#e0dccf', '#c46a2c']); c.fillRect(px, y, pw, h * 0.11); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(px + pw * 0.12, y + h * 0.02, pw * 0.2, h * 0.075); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(px, y + h * 0.05, pw, h * 0.022); } c.fillStyle = '#1b242b'; c.fillRect(0, y + h * 0.115, w, h * 0.018); }
    }, { px: 190, glow: 0.42, ch });
    b.paint(0.36, 1.12, 0.367, 0.2, 0.62, (c, w, h) => { c.fillStyle = '#0f1317'; c.fillRect(0, 0, w, h); c.fillStyle = '#8fe0b0'; c.fillRect(w * 0.14, h * 0.05, w * 0.72, h * 0.11); c.fillStyle = '#c3ccd2'; for (let i = 0; i < 12; i++) c.fillRect(w * (0.16 + (i % 3) * 0.25), h * (0.24 + Math.floor(i / 3) * 0.11), w * 0.18, h * 0.075); c.fillStyle = '#5a646c'; c.fillRect(w * 0.3, h * 0.78, w * 0.4, h * 0.05); }, { px: 170, glow: 0.2, ch });
    cbox(b, -0.1, 0.2, 0.365, 0.66, 0.2, 0.02, '#090b0d', { finish: 'gloss' }); b.light({ at: [-0.1, 1.25, 0.95], color: '#cfe3f2', power: 1.6, range: 4.5, ch, shadow: false });
  });
}

/** Waste bins, a planter, a yellow floor sign. */
export function bins(b: SetBuilder, x: number, z: number, yaw: number): void { b.at(x, 0, z, yaw, () => { ['#2f6b8f', '#3c4349'].forEach((c, i) => { cbox(b, (i - 0.5) * 0.46, 0, 0, 0.44, 0.92, 0.42, '#7d868c', { finish: 'metal', r: 0.02 }); cbox(b, (i - 0.5) * 0.46, 0.92, 0, 0.45, 0.05, 0.43, c, { r: 0.01, finish: 'satin' }); cbox(b, (i - 0.5) * 0.46, 0.7, 0.205, 0.3, 0.13, 0.02, '#07090b'); }); }); b.wall(x - 0.4, z - 0.3, x + 0.4, z + 0.3); }
export function wetSign(b: SetBuilder, x: number, z: number, yaw: number, flat = false): void { b.at(x, 0, z, yaw, () => { if (flat) { cbox(b, 0, 0.005, 0, 0.3, 0.03, 0.6, '#d8b02e', { finish: 'satin' }); return; } for (const s of [-1, 1]) cbox(b, 0, 0, s * 0.12, 0.3, 0.62, 0.02, '#d8b02e', { finish: 'satin', rotX: -s * 0.2, r: 0.006 }); b.paint(0, 0.33, 0.137, 0.24, 0.42, (c, w, h) => { c.fillStyle = '#15181b'; c.beginPath(); c.arc(w * 0.52, h * 0.16, w * 0.11, 0, 7); c.fill(); c.lineWidth = w * 0.13; c.strokeStyle = '#15181b'; c.lineCap = 'round'; c.beginPath(); c.moveTo(w * 0.48, h * 0.32); c.lineTo(w * 0.42, h * 0.55); c.lineTo(w * 0.72, h * 0.7); c.moveTo(w * 0.42, h * 0.55); c.lineTo(w * 0.2, h * 0.76); c.moveTo(w * 0.46, h * 0.36); c.lineTo(w * 0.78, h * 0.42); c.stroke(); c.fillRect(w * 0.1, h * 0.88, w * 0.8, h * 0.05); }, { px: 130, rotX: -0.2 }); }); }
export function planter(b: SetBuilder, x: number, z: number, w: number, d: number, h = 1.1): void {
  b.box(x, 0, z, w, 0.5, d, '#565e64', { grain: 'concrete', bevel: 0.02, solid: true }); cbox(b, x, 0.47, z, w - 0.08, 0.05, d - 0.08, '#1d1712', { grain: 'asphalt' });
  const n = Math.round(w * d * (b.q === 'low' ? 18 : 44)); const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i < n; i++) { const px = x + b.rand(-0.42, 0.42) * w, pz = z + b.rand(-0.4, 0.4) * d, a = b.rand(0, 6.28), L = h * b.rand(0.45, 1), ln = b.rand(0.1, 0.45), wd = b.rand(0.025, 0.05), dx = Math.cos(a), dz = Math.sin(a); for (const s of [1, -1]) { const o = pos.length / 3; for (let j = 0; j <= 3; j++) { const t = j / 3, r = ln * t * t, y = 0.5 + L * t * (1 - 0.25 * t), ww = wd * Math.sin(PI * (0.15 + t * 0.85)); for (const e of [-1, 1]) { pos.push(px + dx * r - dz * ww * e, y, pz + dz * r + dx * ww * e); nor.push(dx * s * 0.5, 0.6, dz * s * 0.5); } } for (let j = 0; j < 3; j++) { const v = o + j * 2; if (s > 0) idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); else idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); b.geo(g, 0, 0, 0, '#35452f', { finish: 'satin' });
}

/** Hanging or wall sign in airport style: amber number box, white words, arrow. */
export function waySign(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, text: string, o: { box?: string; arrow?: 'left' | 'right' | 'up' | 'down'; rotY?: number; glow?: number; ch?: Channel; hang?: number; back?: boolean } = {}): void {
  b.at(x, y, z, o.rotY ?? 0, () => {
    b.box(0, -h / 2, -0.06, w, h, 0.12, INK, { finish: 'satin', solid: false, occlude: w > 1.5 });
    const face = (c: C2, W: number, H: number) => { let q = H * 0.16; c.textBaseline = 'middle'; if (o.arrow) { c.save(); c.translate(q + H * 0.34, H / 2); c.rotate({ right: 0, down: PI / 2, left: PI, up: -PI / 2 }[o.arrow]); c.strokeStyle = AMBER; c.lineWidth = H * 0.1; c.beginPath(); c.moveTo(-H * 0.28, 0); c.lineTo(H * 0.24, 0); c.moveTo(0, -H * 0.25); c.lineTo(H * 0.26, 0); c.lineTo(0, H * 0.25); c.stroke(); c.restore(); q += H * 0.86; } if (o.box) { c.font = `700 ${H * 0.74}px ${FONT}`; const bw = c.measureText(o.box).width + H * 0.3; c.fillStyle = AMBER; c.fillRect(q, H * 0.13, bw, H * 0.74); c.fillStyle = INK; c.fillText(o.box, q + H * 0.15, H * 0.53); q += bw + H * 0.24; } c.fillStyle = '#eef2f4'; let fs = H * 0.6; c.font = `600 ${fs}px ${FONT}`; const m = c.measureText(text).width; if (m > W - q - H * 0.12) fs *= (W - q - H * 0.12) / m; c.font = `600 ${fs}px ${FONT}`; c.fillText(text, q, H * 0.53); };
    b.paint(0, 0, 0.004, w, h, face, { glow: o.glow ?? 0.34, ch: o.ch ?? 'main', px: 95 }); if (o.back) b.paint(0, 0, -0.124, w, h, face, { glow: o.glow ?? 0.34, ch: o.ch ?? 'main', px: 95, rotY: PI });
    if (o.hang) for (const s of [-0.38, 0.38]) rod(b, [s * w, h / 2, -0.06], [s * w, h / 2 + o.hang, -0.06], 0.012, '#39414a', { finish: 'metal', sides: 5 });
  });
}

/** Wall box with bandages. Same look in every airport. */
export function firstAid(b: SetBuilder, x: number, y: number, z: number, yaw: number): void {
  b.at(x, y, z, yaw, () => { cbox(b, 0, -0.3, 0.09, 0.52, 0.6, 0.18, '#d9dedd', { finish: 'satin', r: 0.02 }); b.paint(0, 0, 0.184, 0.48, 0.56, (c, w, h) => { c.fillStyle = '#e4e8e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b8f58'; c.fillRect(0, 0, w, h * 0.72); c.fillStyle = '#fff'; c.fillRect(w * 0.42, h * 0.12, w * 0.16, h * 0.48); c.fillRect(w * 0.22, h * 0.28, w * 0.56, h * 0.16); c.fillStyle = '#23292d'; c.font = `600 ${h * 0.11}px ${FONT}`; c.textAlign = 'center'; c.fillText('FIRST AID', w / 2, h * 0.84); c.font = `500 ${h * 0.075}px ${FONT}`; c.fillText('for everyone', w / 2, h * 0.94); }, { px: 230, glow: 0.05, ch: 'accent' }); cbox(b, 0.21, -0.04, 0.19, 0.03, 0.1, 0.02, '#8b949a', { finish: 'chrome' }); });
}

/** Things people leave when they stand up in a hurry. */
export function dropped(b: SetBuilder, x: number, z: number, kind: number): void {
  b.at(x, 0, z, b.rand(0, 6.28), () => {
    switch (kind % 6) {
      case 0: suitcase(b, 0, 0, 0, 'open', b.q !== 'low'); break;
      case 1: suitcase(b, 0, 0, 0, 'flat', b.q !== 'low'); cloth(b, 0.5, 0, 0.2, 0.7, 0.5, b.pick(CLOTHES)); break;
      case 2: cbox(b, 0, 0, 0, 0.34, 0.26, 0.42, b.pick(['#2f3b46', '#5a3a34', '#3e4a3c']), { grain: 'fabric', r: 0.07, rotZ: 0.2 }); cbox(b, 0, 0.05, 0.22, 0.26, 0.16, 0.06, '#22282e', { grain: 'fabric', r: 0.03 }); break;
      case 3: b.cyl(0, -0.01, 0, 0.04, 0.12, '#e8e2d2', { rotX: PI / 2, sides: 10, r2: 0.032, solid: false }); b.paint(0.16, 0.006, 0.1, 0.55, 0.5, (c, w, h) => { c.fillStyle = 'rgba(38,20,10,.8)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(w * b.rand(0.25, 0.75), h * b.rand(0.25, 0.75), w * b.rand(0.06, 0.2), h * b.rand(0.05, 0.16), b.rand(0, 3), 0, 7); c.fill(); } }, { rotX: -PI / 2, px: 70, finish: 'gloss' }); break;
      case 4: suitcase(b, 0, 0, 0, 'up', b.q !== 'low'); break;
      default: cloth(b, 0, 0, 0, 0.9, 0.7, b.pick(CLOTHES), { h: 0.12 }); cbox(b, 0.42, 0, 0.1, 0.09, 0.07, 0.25, '#1b1d20', { r: 0.03 });
    }
  });
}

// ------------------------------------------------------------------ outside. Build these inside b.at(x, groundY, z, yaw).
const wheel = (b: SetBuilder, x: number, z: number, r: number, w = 0.24): void => { b.cyl(x, r - w / 2, z, r, w, '#0d0f11', { rotZ: PI / 2, sides: 14, solid: false }); b.cyl(x, r - w / 2 - 0.01, z, r * 0.5, w + 0.02, '#6f777c', { rotZ: PI / 2, sides: 10, solid: false }); };
/** Aircraft fuel truck. Front is +z. */
export function fuelTruck(b: SetBuilder, driver = false): void {
  cbox(b, 0, 0.55, 0, 2.3, 0.28, 8.2, '#23282d', { r: 0.04 }); b.cyl(0, 2.0 - 2.7, -1.2, 1.12, 5.4, '#b9bdb8', { rotX: PI / 2, sides: 18, finish: 'satin', solid: false }); for (const z of [-3.5, -1.2, 1.1]) b.cyl(0, 2.0 - 0.05, z, 1.15, 0.1, '#7a8084', { rotX: PI / 2, sides: 18, finish: 'metal', solid: false });
  cbox(b, 0, 0.8, 3.0, 2.3, 1.15, 1.9, '#c4682a', { r: 0.1, finish: 'satin' }); cbox(b, 0, 1.9, 2.8, 2.15, 0.95, 1.45, '#c4682a', { r: 0.16, finish: 'satin' }); cbox(b, 0, 1.98, 3.52, 1.9, 0.68, 0.06, '#0c1217', { finish: 'gloss', rotX: -0.12 }); for (const s of [-1, 1]) { cbox(b, s * 1.075, 2.02, 2.85, 0.03, 0.6, 0.85, '#0c1217', { finish: 'gloss' }); cbox(b, s * 0.8, 0.95, 3.97, 0.34, 0.2, 0.05, '#fff3d0', { glow: 0.5, ch: 'accent' }); for (const z of [2.9, -1.6, -2.9]) wheel(b, s * 0.98, z, 0.5, 0.34); b.sign('JET A-1', s * 1.14, 2.02, -1.2, 2.6, 0.62, { bg: null, fg: '#8a2c22', rotY: s * (PI / 2), px: 50 }); }
  cbox(b, 1.18, 0.9, 0.4, 0.3, 1.0, 1.2, '#444b51', { finish: 'metal' }); b.cyl(0, 2.88, 2.7, 0.1, 0.16, '#ffab30', { glow: 0.6, ch: 'accent', sides: 10, solid: false }); if (driver) b.sphere(0.45, 2.2, 3.35, 0.15, '#3a2a20', { detail: 8 });
}
/** Baggage tug with carts. Front is +z. */
export function tug(b: SetBuilder, carts = 2): void {
  cbox(b, 0, 0.35, 0, 1.35, 0.6, 2.7, '#c9a23a', { r: 0.08, finish: 'satin' }); cbox(b, 0, 0.95, -0.55, 1.2, 0.35, 1.3, '#23282d', { r: 0.05 }); for (const [x, z] of [[-0.6, 0.35], [0.6, 0.35], [-0.6, -1.15], [0.6, -1.15]]) rod(b, [x, 0.95, z], [x, 1.95, z], 0.03, '#23282d', { sides: 5 }); cbox(b, 0, 1.95, -0.4, 1.35, 0.06, 1.7, '#c9a23a', { r: 0.02 }); for (const s of [-0.62, 0.62]) for (const z of [0.85, -0.85]) wheel(b, s, z, 0.32);
  for (let i = 0; i < carts; i++) b.at(0, 0, -3.4 - i * 3.3, 0, () => { bar(b, [0, 0.4, 2.1], [0, 0.4, 1.3], 0.07, '#23282d'); cbox(b, 0, 0.38, 0, 1.55, 0.1, 2.6, '#5d666c', { finish: 'metal' }); for (const s of [-0.7, 0.7]) { for (const z of [-0.95, 0.95]) wheel(b, s, z, 0.2, 0.14); for (const z of [-1.25, 1.25]) rod(b, [s, 0.45, z], [s, 1.95, z], 0.025, '#5d666c', { sides: 5 }); } cbox(b, 0, 1.95, 0, 1.55, 0.05, 2.6, '#4b5f70', { r: 0.02 }); if (b.q !== 'low') for (let k = 0; k < 6; k++) suitcase(b, b.rand(-0.35, 0.35), b.rand(-0.9, 0.9), b.rand(0, 3), 'flat', false, 0.48 + (k > 3 ? 0.27 : 0)); });
}
/** Airport bus. Front is +z. */
export function bus(b: SetBuilder): void {
  cbox(b, 0, 0.35, 0, 2.7, 1.0, 11.5, '#c9ccc8', { r: 0.12, finish: 'satin' }); cbox(b, 0, 2.55, 0, 2.7, 0.45, 11.5, '#c9ccc8', { r: 0.12, finish: 'satin' }); cbox(b, 0, 1.3, 0, 2.6, 1.3, 11.3, '#10171d', { finish: 'gloss', r: 0.05 }); cbox(b, 0, 1.02, 0, 2.73, 0.2, 11.52, '#b5552c', { r: 0.02 });
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) cbox(b, s * 1.32, 1.3, -5.2 + i * 1.72, 0.05, 1.28, 0.12, '#c9ccc8', { r: 0.01 }); for (const z of [3.6, -3.4]) wheel(b, s * 1.18, z, 0.48, 0.3); b.sign('TERMINAL  -  CAR PARK', s * 1.36, 2.76, 0, 4.4, 0.3, { bg: '#0d1013', fg: '#ffb545', rotY: s * (PI / 2), px: 50, glow: 0.4, ch: 'accent' }); cbox(b, s * 0.95, 0.6, 5.74, 0.36, 0.2, 0.05, '#fff3d0', { glow: 0.5, ch: 'accent' }); }
  if (b.q !== 'low') for (let i = 0; i < 9; i++) b.sphere((i % 2 ? 0.7 : -0.7) + b.rand(-0.2, 0.2), 1.72, -4.6 + i * 1.05, 0.13, '#2a2320', { detail: 7 });
}
/** Traffic cone. */
export function cone(b: SetBuilder, x: number, y: number, z: number): void { b.cyl(x, y, z, 0.15, 0.6, '#d0562a', { r2: 0.03, sides: 10, solid: false }); cbox(b, x, y, z, 0.38, 0.03, 0.38, '#22262a'); b.cyl(x, y + 0.28, z, 0.095, 0.12, '#e8e6de', { r2: 0.07, sides: 10, solid: false }); }

/** Straight tunnel of a jet bridge from (0,0,0) along -z, seen from outside. The near end can be entered and is lit. */
export function bridgeTunnel(b: SetBuilder, len: number, w: number, h: number, o: { seams?: number; legAt?: number; ground?: number } = {}): void {
  const c = '#a7adaf', L: Look = { finish: 'satin', grain: 'panel', solid: false, occlude: true }, z = -len / 2; for (const s of [-1, 1]) b.box(s * (w / 2 + 0.06), 0, z, 0.12, h, len, c, L); b.box(0, h, z, w + 0.24, 0.14, len, '#8c9397', L); b.box(0, -0.22, z, w + 0.24, 0.22, len, '#6b7276', L);
  const n = o.seams ?? 4; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) b.box(s * (w / 2 + 0.14), -0.2, -(i / n) * len, 0.05, h + 0.3, 0.12, '#737b80', { solid: false, finish: 'metal' });
  if (o.legAt !== undefined) { const g = o.ground ?? -3.4; for (const s of [-1, 1]) { b.box(s * (w / 2 - 0.1), g + 0.6, -o.legAt, 0.24, -g - 0.8, 0.24, '#4d565c', { finish: 'metal', solid: false }); wheel(b, s * (w / 2 - 0.1), -o.legAt, 0.5, 0.3); (b as SetBuilder).box(0, g + 0.5, -o.legAt, w, 0.24, 0.4, '#c49a34', { solid: false }); } }
}

/** Lets a mood move the one real shadow light, so it can be the sun by day and a lamp at night. */
export function withKey(b: SetBuilder, fn: (l: THREE.SpotLight, mood: string) => void): { light: THREE.SpotLight | null } {
  const hook = new THREE.Object3D(), out: { light: THREE.SpotLight | null } = { light: null }; b.add(hook);
  b.onMood((m) => { if (!out.light) { let r: THREE.Object3D = hook; while (r.parent) r = r.parent; r.traverse((c) => { if ((c as THREE.SpotLight).isSpotLight) out.light = c as THREE.SpotLight; }); } if (out.light) fn(out.light, m); });
  return out;
}
/** Split-flap board. rows: text padded to `cols`. `flip` 0..1 makes some cells turn. Amber where hot(row). */
export function flapRows(c: C2, w: number, h: number, rows: string[], cols: number, o: { flip?: number; seed?: number; hot?: (row: number, col: number) => boolean; dim?: number } = {}): void {
  c.fillStyle = '#07090b'; c.fillRect(0, 0, w, h); const cw = w / cols, rh = h / rows.length; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${rh * 0.82}px ${FONT}`; c.globalAlpha = o.dim ?? 1;
  rows.forEach((r, j) => { for (let i = 0; i < cols; i++) { const x = i * cw, y = j * rh, turning = (o.flip ?? 0) > 0 && (Math.sin(i * 12.9 + j * 78.2 + (o.seed ?? 0)) * 43758.5) % 1 > 1 - (o.flip ?? 0); c.fillStyle = turning ? '#2a2e33' : '#16191d'; c.fillRect(x + 0.8, y + 1.2, cw - 1.6, rh - 2.4); const ch = turning ? 'ABEKMNRSTXZ0479'[Math.abs(Math.floor((o.seed ?? 0) * 7 + i * 3 + j)) % 15] : r[i]; if (ch && ch !== ' ') { c.fillStyle = o.hot?.(j, i) ? '#ffc04d' : '#e9e6d8'; c.fillText(ch, x + cw / 2, y + rh * 0.55); } c.fillStyle = '#050607'; c.fillRect(x, y + rh * 0.5 - 0.6, cw, 1.2); } }); c.globalAlpha = 1;
}
/** One corner of a screen's glass: scan lines and a little glare. */
export function crt(c: C2, w: number, h: number, t: number, glitch: number): void { c.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1); if (glitch > 0) for (let i = 0; i < 5; i++) { const y = ((Math.sin(t * 31 + i * 9) * 0.5 + 0.5) * h) | 0, k = Math.max(2, h * 0.04); c.drawImage(c.canvas, 0, y, w, k, Math.sin(t * 57 + i) * w * 0.05 * glitch, y, w, k); } }
