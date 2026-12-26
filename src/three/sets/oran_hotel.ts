// Port Saint Oran: an old seaside hotel that became a shelter. Warm, human, fragile.
// Channels: main = oil lamps and candles, accent = the fire, alarm = cold light from outside, sun = daylight through the broken roof.
import * as THREE from 'three';
import { defineSet, type Look, type SetBuilder, type V3 } from '../kit';

const PI = Math.PI, H = 4.1, OAK = '#47372a', OAK2 = '#574433', OAK_D = '#2e251e', BRASS = '#a08250', LINEN = '#b9ad95', AMBER = '#ffc68c', COLD = '#86abdc';
type C2 = CanvasRenderingContext2D;

// ------------------------------------------------------------------ small things
function flame(b: SetBuilder, x: number, y: number, z: number, s = 1): void { b.sphere(x, y + 0.022 * s, z, 0.011 * s, '#ffcf8a', { squash: 2.2, detail: 6, glow: 1 }); b.halo(x, y + 0.03 * s, z, 0.42 * s, AMBER); }
function candle(b: SetBuilder, x: number, y: number, z: number, h = 0.13): void { b.cyl(x, y, z, 0.034, 0.012, BRASS, { finish: 'metal', sides: 8 }); b.cyl(x, y + 0.01, z, 0.017, h, '#e0d3b4', { sides: 7, finish: 'satin' }); flame(b, x, y + 0.01 + h, z); }
function oilLamp(b: SetBuilder, x: number, y: number, z: number, power = 2.2, range = 7): void {
  b.lathe([[0.001, 0], [0.085, 0], [0.08, 0.02], [0.03, 0.04], [0.03, 0.07], [0.075, 0.1], [0.08, 0.14], [0.045, 0.18], [0.045, 0.21]], x, y, z, BRASS, { finish: 'metal', sides: 12 });
  b.cyl(x, y + 0.21, z, 0.036, 0.19, '#ffd9a0', { r2: 0.022, sides: 9, glow: 0.17, open: true }); flame(b, x, y + 0.23, z, 1.9);
  b.light({ at: [x, y + 0.34, z], color: AMBER, power, range, halo: 1.15 });
}
function chair(b: SetBuilder, x: number, z: number, yaw: number, o: { y?: number; seat?: string; tip?: number } = {}): void {
  b.at(x, o.y ?? 0, z, yaw, () => {
    const s: Look = { solid: false, finish: 'satin' };
    b.box(0, 0.43, 0, 0.44, 0.045, 0.43, o.seat ?? '#6d3b33', { ...s, grain: 'fabric', bevel: 0.015 });
    for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) b.box(lx, 0, lz, 0.038, 0.43, 0.038, OAK, s);
    b.box(-0.19, 0.43, -0.2, 0.036, 0.54, 0.036, OAK, s); b.box(0.19, 0.43, -0.2, 0.036, 0.54, 0.036, OAK, s); b.box(0, 0.9, -0.2, 0.42, 0.09, 0.03, OAK2, s); b.box(0, 0.7, -0.2, 0.34, 0.05, 0.022, OAK2, s); b.box(0, 0.2, 0, 0.36, 0.025, 0.025, OAK, s);
  });
}
/** A blanket or sheet with folds. */
function cloth(b: SetBuilder, x: number, y: number, z: number, w: number, d: number, color: string, yaw = 0, lump = 0.09): void {
  const n = b.q === 'low' ? 5 : 11, g = new THREE.PlaneGeometry(w, d, n, n); g.rotateX(-PI / 2); const p = g.attributes.position, s = b.rand(0, 50);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getZ(i) / d * 2, e = (1 - u ** 4) * (1 - v ** 4); p.setY(i, e * (lump * 0.7 + lump * (Math.sin(u * 5 + s) * Math.sin(v * 4 + s * 2) * 0.5 + Math.sin(u * 11 + v * 7 + s) * 0.16)) - (1 - e) * 0.03); }
  g.computeVertexNormals(); b.geo(g, x, y, z, color, { grain: 'fabric', rotY: yaw });
}
function mattress(b: SetBuilder, x: number, z: number, yaw: number, blanket: string, o: { y?: number } = {}): void {
  b.at(x, o.y ?? 0, z, yaw, () => { b.box(0, 0, 0, 0.92, 0.17, 1.92, LINEN, { grain: 'fabric', bevel: 0.05, solid: false }); for (let i = -4; i <= 4; i++) b.box(i * 0.1, 0.171, 0, 0.02, 0.003, 1.8, '#76809a', { solid: false, skip: 'b' }); b.box(0.02, 0.17, -0.74, 0.58, 0.11, 0.34, '#cfc6b2', { grain: 'fabric', bevel: 0.05, solid: false, rotY: 0.1 }); cloth(b, 0.04, 0.19, 0.24, 0.98, 1.36, blanket, b.rand(-0.06, 0.06)); });
}
function suitcase(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, d: number, color: string, yaw = 0): void { b.at(x, y, z, yaw, () => { b.box(0, 0, 0, w, h, d, color, { grain: 'leather', bevel: 0.025, solid: false, finish: 'satin' }); for (const s of [-0.28, 0.28]) b.box(w * s, -0.002, 0, 0.035, h + 0.006, d + 0.008, OAK_D, { solid: false }); b.box(0, h * 0.5, d / 2 + 0.012, 0.13, 0.025, 0.02, BRASS, { finish: 'metal', solid: false }); }); }
function armchair(b: SetBuilder, x: number, z: number, yaw: number, color: string): void {
  b.at(x, 0, z, yaw, () => { const L: Look = { grain: 'leather', bevel: 0.055, solid: false, finish: 'satin' }; b.box(0, 0.12, 0, 0.78, 0.2, 0.74, color, L); b.box(0, 0.31, 0.05, 0.56, 0.15, 0.6, color, L); b.box(0, 0.3, -0.33, 0.74, 0.78, 0.17, color, { ...L, rotX: -0.13 }); b.box(-0.34, 0.26, 0.02, 0.14, 0.36, 0.7, color, L); b.box(0.34, 0.26, 0.02, 0.14, 0.36, 0.7, color, L); for (const [lx, lz] of [[-0.3, -0.28], [0.3, -0.28], [-0.3, 0.3], [0.3, 0.3]]) b.cyl(lx, 0, lz, 0.025, 0.12, OAK_D, { sides: 6 }); });
  const r = 0.36; b.wall(x - r, z - r, x + r, z + r);
}
/** The dark wood panels, the faded wallpaper and the mouldings of one straight wall. Local x runs along it, +z looks into the room. */
function paperedWall(b: SetBuilder, x: number, z: number, yaw: number, len: number, o: { h?: number; ghosts?: number } = {}): void {
  const h = o.h ?? H, hi = b.q !== 'low';
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, -0.15, len, h, 0.3, '#5e6858', { grain: 'plaster', solid: true });
    b.box(0, 0, 0.02, len, 1.12, 0.04, OAK, { grain: 'wood', scale: 0.8, finish: 'satin', solid: false });
    b.box(0, 0, 0.05, len, 0.17, 0.05, OAK_D, { finish: 'satin', solid: false }); b.box(0, 1.1, 0.045, len, 0.05, 0.09, OAK2, { finish: 'satin', solid: false }); b.box(0, 3.12, 0.02, len, 0.045, 0.05, OAK2, { finish: 'satin', solid: false });
    b.box(0, h - 0.3, 0.05, len, 0.1, 0.1, '#8d8470', { solid: false }); b.box(0, h - 0.2, 0.1, len, 0.2, 0.2, '#979079', { solid: false });
    const n = Math.max(1, Math.round(len / 0.86)), pw = len / n;
    for (let i = 0; i < n; i++) { const px = -len / 2 + (i + 0.5) * pw; b.box(px, 0.27, 0.045, pw * 0.72, 0.68, 0.022, OAK2, { grain: 'wood', scale: 1.1, finish: 'satin', solid: false, ...(hi ? { bevel: 0.01 } : {}) }); }
    const m = Math.max(1, Math.round(len / 1.7)), sw = len / m;
    for (let i = 0; i < m; i++) b.paint(-len / 2 + (i + 0.5) * sw, 2.135, 0.008, sw, 1.98, wallpaper(b, (o.ghosts ?? 0.35) > b.rand()), { px: 74, grain: 'plaster', finish: 'matte' });
  });
}
const wallpaper = (b: SetBuilder, ghost: boolean) => (c: C2, w: number, h: number) => {
  c.fillStyle = '#77806a'; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 21) { c.fillStyle = 'rgba(48,58,44,.16)'; c.fillRect(x, 0, 10, h); }
  c.fillStyle = 'rgba(206,196,150,.24)';
  c.strokeStyle = 'rgba(206,196,150,.2)'; c.lineWidth = 1; for (let j = 0, y = 4; y < h + 14; y += 17, j++) for (let x = (j % 2 ? 4 : 14.5); x < w + 12; x += 21) { c.beginPath(); c.moveTo(x, y - 16); c.bezierCurveTo(x + 13, y - 6, x + 9, y + 5, x, y + 15); c.bezierCurveTo(x - 9, y + 5, x - 13, y - 6, x, y - 16); c.stroke(); for (const [dx, dy, rx, ry, a] of [[0, -3, 1.6, 3.4, 0], [-3, 0.5, 1.2, 3, -0.65], [3, 0.5, 1.2, 3, 0.65], [-2.2, 5, 1, 2.3, 0.7], [2.2, 5, 1, 2.3, -0.7]]) { c.beginPath(); c.ellipse(x + dx, y + dy, rx, ry, a, 0, 7); c.fill(); } }
  if (ghost) { const gw = w * b.rand(0.3, 0.5), gh = gw * b.rand(0.7, 1.25), gx = b.rand(8, w - gw - 8), gy = h * 0.2; c.fillStyle = 'rgba(122,138,104,.75)'; c.fillRect(gx, gy, gw, gh); c.strokeStyle = 'rgba(30,24,16,.5)'; c.strokeRect(gx, gy, gw, gh); c.fillStyle = '#1b1510'; c.fillRect(gx + gw / 2 - 1, gy - 5, 2, 3); }
  for (let i = 0; i < 3; i++) { const sx = b.rand(0, w), sy = b.rand(0, 1) < 0.7 ? 0 : h, r = b.rand(12, 46), g = c.createRadialGradient(sx, sy, r * 0.2, sx, sy, r); g.addColorStop(0, 'rgba(66,46,22,.42)'); g.addColorStop(0.85, 'rgba(66,46,22,.28)'); g.addColorStop(0.93, 'rgba(40,26,12,.45)'); g.addColorStop(1, 'rgba(66,46,22,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  if (b.rand() < 0.4) { const x = b.rand(6, w - 24); c.fillStyle = '#a19a83'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 18, 0); c.lineTo(x + 13, 24); c.lineTo(x + 6, 37); c.lineTo(x + 3, 20); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke(); }
  const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(30,20,10,.38)'); v.addColorStop(0.35, 'rgba(30,20,10,0)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
};
/** A tall window closed from the inside with whatever wood they had. */
function boarded(b: SetBuilder, x: number, z: number, yaw: number, w = 1.5, y0 = 0.85, h = 2.35, mattressIn = false): void {
  b.at(x, 0, z, yaw, () => {
    b.box(0, y0 - 0.12, 0.09, w + 0.42, 0.1, 0.2, OAK2, { finish: 'satin', solid: false }); b.box(-w / 2 - 0.09, y0 - 0.02, 0.05, 0.17, h + 0.1, 0.1, OAK2, { finish: 'satin', solid: false }); b.box(w / 2 + 0.09, y0 - 0.02, 0.05, 0.17, h + 0.1, 0.1, OAK2, { finish: 'satin', solid: false }); b.box(0, y0 + h, 0.06, w + 0.46, 0.18, 0.13, OAK2, { finish: 'satin', solid: false });
    b.box(0, y0, 0.02, w, h, 0.03, '#a8c8ee', { glow: 0.16, ch: 'alarm', solid: false });
    const cols = ['#6d5137', '#7b6246', '#58422f', '#80694c', '#64503d']; let y = y0 + 0.02;
    while (y < y0 + h - 0.1) { const ph = b.rand(0.17, 0.27), dy = Math.min(ph, y0 + h - y); b.box(b.rand(-0.05, 0.05), y, 0.085 + b.rand(0, 0.02), w + b.rand(0.02, 0.26), dy - 0.012, 0.03, b.pick(cols), { grain: 'wood', solid: false, rotZ: b.rand(-0.022, 0.022) }); y += dy + b.rand(0.004, 0.022); }
    b.box(b.rand(-0.2, 0.2), y0 + h * 0.15, 0.135, 0.17, h * 0.72, 0.03, '#6a5038', { grain: 'wood', solid: false, rotZ: b.rand(-0.35, 0.35) });
    if (mattressIn) { b.box(0.06, 0.05, 0.3, 0.98, 1.85, 0.17, LINEN, { grain: 'fabric', bevel: 0.06, solid: false, rotX: -0.09, rotZ: 0.03 }); for (let i = -4; i <= 4; i++) b.box(0.06 + i * 0.1, 0.1, 0.392, 0.02, 1.72, 0.006, '#76809a', { solid: false, rotX: -0.09, rotZ: 0.03 }); }
    // curtains, tied back and dusty
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.cyl(s * (w / 2 + 0.2 + i * 0.07), y0 - 0.55, 0.16 + (i % 2) * 0.04, 0.05, h + 0.85, '#5d2b2a', { r2: 0.034, sides: 6, grain: 'fabric', solid: false }); b.tube([[-w / 2 - 0.55, y0 + h + 0.34, 0.18], [w / 2 + 0.55, y0 + h + 0.34, 0.18]], 0.022, BRASS, { finish: 'metal' });
  });
}

// ------------------------------------------------------------------ the children's wall
const CRAYON = ['#c23b30', '#2d5fa8', '#2f7f4a', '#d98a1f', '#6c3f8f', '#2a2a30', '#a2572a', '#d15c8c'];
function drawing(b: SetBuilder, kind: number): (c: C2, w: number, h: number) => void {
  return (c, w, h) => {
    const S = w / 126, J = (n = 1.6) => b.rand(-n, n) * S; c.fillStyle = b.pick(['#e6dfcd', '#ddd3ba', '#e9e4da', '#d5cdb9']); c.fillRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round';
    const line = (col: string, lw: number, ...p: number[]) => { for (let k = 0; k < 2; k++) { c.strokeStyle = col; c.lineWidth = lw * S * (k ? 0.6 : 1); c.beginPath(); for (let i = 0; i < p.length; i += 2) { const X = p[i] * S + J(), Y = p[i + 1] * S + J(); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.stroke(); } };
    const ring = (col: string, x: number, y: number, r: number, lw = 2) => { const p: number[] = []; for (let i = 0; i <= 10; i++) p.push(x + Math.cos(i / 10 * 6.4) * r, y + Math.sin(i / 10 * 6.4) * r); line(col, lw, ...p); };
    const scribble = (col: string, x: number, y: number, sw: number, sh: number, n: number) => { const p: number[] = []; for (let i = 0; i <= n; i++) p.push(x + (i / n) * sw, y + (i % 2 ? sh : 0)); line(col, 1.8, ...p); };
    const man = (x: number, y: number, s: number, col: string, skirt = false) => { ring('#2a2a30', x, y - 17 * s, 4.6 * s, 1.5); line(col, 2.4, x, y - 12 * s, x, y); if (skirt) line(col, 2, x, y - 7 * s, x - 6 * s, y + 1, x + 6 * s, y + 1, x, y - 7 * s); line(col, 1.8, x - 7 * s, y - 7 * s, x, y - 10 * s, x + 7 * s, y - 7 * s); line('#2a2a30', 1.8, x - 4 * s, y + 9 * s, x, y, x + 4 * s, y + 9 * s); };
    const sun = (x: number, y: number, r: number) => { scribble('#e0a21c', x - r * 0.7, y - r * 0.6, r * 1.4, r * 1.2, 9); ring('#d98a1f', x, y, r); for (let i = 0; i < 9; i++) line('#d98a1f', 1.8, x + Math.cos(i * 0.7) * r * 1.25, y + Math.sin(i * 0.7) * r * 1.25, x + Math.cos(i * 0.7) * r * 1.75, y + Math.sin(i * 0.7) * r * 1.75); };
    const cross = (x: number, y: number, r: number) => { line('#b51e1a', 4.2, x - r, y - r, x + r, y + r); line('#b51e1a', 4.2, x + r, y - r, x - r, y + r); };
    const plane = (x: number, y: number, s: number, col: string) => { line(col, 2.4, x - 30 * s, y, x + 22 * s, y - 2 * s, x + 32 * s, y + 5 * s, x + 20 * s, y + 9 * s, x - 28 * s, y + 7 * s, x - 30 * s, y); line(col, 2.4, x - 4 * s, y + 5 * s, x - 18 * s, y + 24 * s, x + 6 * s, y + 6 * s); line(col, 2.4, x - 29 * s, y, x - 36 * s, y - 13 * s, x - 22 * s, y); for (let i = 0; i < 5; i++) ring('#2d5fa8', x - 18 * s + i * 8 * s, y + 3 * s, 1.6 * s, 1.2); };
    const text = (t: string, x: number, y: number, fs: number, col: string) => { c.fillStyle = col; c.font = `${fs * S}px "Comic Sans MS", "Segoe Print", cursive`; c.save(); c.translate(x * S, y * S); c.rotate(b.rand(-0.06, 0.06)); c.fillText(t, 0, 0); c.restore(); };
    switch (kind) {
      case 0: sun(63, 40, 17); cross(63, 40, 27); text('NO', 92, 84, 14, '#b51e1a'); break;
      case 1: plane(64, 34, 1.15, '#2d5fa8'); scribble('#7f93ad', 8, 70, 40, 8, 9); scribble('#7f93ad', 72, 76, 44, 7, 10); text('take us', 40, 66, 11, '#2a2a30'); break;
      case 2: man(26, 62, 1.25, '#2d5fa8'); man(54, 60, 1.35, '#c23b30', true); man(80, 68, 0.8, '#2f7f4a'); man(101, 70, 0.65, '#6c3f8f', true); line('#2f7f4a', 2.5, 6, 80, 120, 81); break;
      case 3: line('#a2572a', 2.6, 30, 80, 30, 42, 63, 18, 96, 42, 96, 80, 30, 80); for (const x of [40, 74]) { line('#2a2a30', 2, x, 50, x + 13, 50, x + 13, 63, x, 63, x, 50); cross(x + 6.5, 56, 5); } line('#a2572a', 2.4, 57, 80, 57, 64, 69, 64, 69, 80); break;
      case 4: scribble('#2d5fa8', 4, 66, 118, 12, 20); line('#a2572a', 3, 36, 58, 46, 72, 84, 72, 94, 56, 36, 58); line('#2a2a30', 2, 64, 57, 64, 20); line('#c23b30', 2.4, 66, 22, 88, 50, 66, 50); man(52, 50, 0.5, '#2f7f4a'); break;
      case 5: c.fillStyle = '#1d2440'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = '#efe6b0'; c.fillRect(b.rand(4, 120) * S, b.rand(4, 60) * S, 2.2 * S, 2.2 * S); } ring('#efe6b0', 96, 24, 11, 3); man(40, 68, 0.9, '#e7e2d2'); man(60, 69, 0.8, '#e7e2d2', true); text('good time', 44, 88, 10, '#efe6b0'); break;
      case 6: man(63, 58, 1.5, '#2a2a30', true); text('mum', 45, 86, 14, '#c23b30'); scribble('#d15c8c', 10, 14, 24, 14, 7); break;
      case 7: sun(24, 20, 9); cross(24, 20, 14); man(96, 66, 1, '#2d5fa8'); line('#2a2a30', 1.8, 84, 40, 96, 34, 108, 40, 84, 40); text('stay in', 14, 82, 14, '#2d5fa8'); break;
      case 8: plane(60, 22, 0.8, '#c23b30'); man(24, 74, 0.8, '#2f7f4a'); man(46, 74, 0.8, '#d98a1f', true); man(68, 74, 0.8, '#2d5fa8'); line('#6c3f8f', 2, 100, 72, 100, 60); text('?', 95, 56, 18, '#6c3f8f'); break;
      default: for (let i = 0; i < 3; i++) { const x = 24 + i * 38, col = CRAYON[(kind + i * 3) % 8]; ring(col, x, 54, 8, 5); for (let f = 0; f < 5; f++) line(col, 5, x + (f - 2) * 4, 47, x + (f - 2) * 7, 30 + Math.abs(f - 1.6) * 4); }
    }
    c.fillStyle = 'rgba(70,50,24,.16)'; c.fillRect(0, h * 0.94, w, h); if (b.rand() < 0.5) { c.fillStyle = 'rgba(90,70,40,.18)'; c.fillRect(w * b.rand(0.3, 0.6), 0, 1, h); }
  };
}
const chalk = (lines: string[], o: { bg?: string; fg?: string; title?: boolean; font?: string } = {}) => (c: C2, w: number, h: number) => { if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, w, h); } c.fillStyle = o.fg ?? '#dcd8c8'; const n = lines.length + (o.title ? 0.5 : 0), fs = h / (n + 0.6); lines.forEach((l, i) => { const big = o.title && i === 0; let f = fs * (big ? 1.05 : 0.82); c.font = `${big ? 700 : 500} ${f}px ${o.font ?? '"Segoe Print", "Comic Sans MS", cursive'}`; const m = c.measureText(l).width; if (m > w * 0.88) { f *= (w * 0.88) / m; c.font = `${big ? 700 : 500} ${f}px ${o.font ?? '"Segoe Print", "Comic Sans MS", cursive'}`; } c.fillText(l, w * 0.06, fs * (i + 1.05 + (o.title && i ? 0.4 : 0))); }); };

/** Fire made of moving noise on a few planes. One draw call. */
function fire(b: SetBuilder, at: V3, w: number, h: number): void {
  const pos: number[] = [], uv: number[] = [], sd: number[] = [], idx: number[] = [];
  [[-0.1, 1, 0], [0.02, 0.8, 1], [0.1, 0.62, 2]].forEach(([dx, s, k]) => { const i = pos.length / 3; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(at[0] + dx, at[1] + v * h * s, at[2] - (u - 0.5) * w * s); uv.push(u, v); sd.push(k); } idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(sd, 1)); g.setIndex(idx);
  const T = { value: 0 }, m = new THREE.ShaderMaterial({ uniforms: { uT: T, uE: b.u.uChE }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aS; varying vec2 vU; varying float vS; void main(){ vU=uv; vS=aS; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; varying float vS; uniform float uT, uE[4]; float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ float x=(vU.x-.5)*2., y=vU.y; vec2 q=vec2(vU.x*4.+vS*9., y*2.6-uT*(1.5+vS*.35)); float n=ns(q)*.62+ns(q*2.3+3.)*.38; float tongues=.55+.45*sin(vU.x*11.+vS*2.+n*2.5+uT*.7);
float e=(1.-x*x)*(.35+.75*tongues)-y*1.05+(n-.5)*1.15*(.25+y); float a=smoothstep(.02,.42,e); vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.62,.2),smoothstep(.2,.75,e)); c=mix(c,vec3(1.,.9,.62),smoothstep(.62,1.05,e));
gl_FragColor=vec4(c*a*1.5*uE[1]*smoothstep(0.,.06,y),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 4; b.add(o); b.each((_d, t) => { T.value = t; });
}
/** Lets a mood move the one real shadow light, here from the lamps to the sun above the broken roof. */
function withKey(b: SetBuilder, fn: (l: THREE.SpotLight, mood: string) => void): { light: THREE.SpotLight | null } {
  const hook = new THREE.Object3D(), out: { light: THREE.SpotLight | null } = { light: null }; b.add(hook);
  b.onMood((m) => { if (!out.light) { let r: THREE.Object3D = hook; while (r.parent) r = r.parent; out.light = (r.children.find((c) => (c as THREE.SpotLight).isSpotLight) as THREE.SpotLight) ?? null; } if (out.light) fn(out.light, m); });
  return out;
}

// ------------------------------------------------------------------ parts of the building
const SX = -6.4; // middle of the stairs
function shell(b: SetBuilder): void {
  b.box(0, -0.2, 0, 20, 0.2, 12, '#5d4b39', { grain: 'wood', scale: 1.1, finish: 'satin', solid: false, skip: 'b' });
  paperedWall(b, 2.75, -6, 0, 14.5); paperedWall(b, -9.15, -6, 0, 1.7, { ghosts: 0 }); paperedWall(b, 0, 6, PI, 20, { ghosts: 0 }); paperedWall(b, -10, 0, PI / 2, 12); paperedWall(b, 10, 0, -PI / 2, 12, { ghosts: 0 });
  // ceiling with a gap at x 1.4..5.6, z -3.4..0.4 (closed by a moving part until the roof breaks)
  const ce = '#8c826b', cl: Look = { grain: 'plaster', solid: false, occlude: true, skip: 't' };
  b.box(-4.3, H, 0, 11.4, 0.25, 12, ce, cl); b.box(7.8, H, 0, 4.4, 0.25, 12, ce, cl); b.box(3.5, H, -4.7, 4.2, 0.25, 2.6, ce, cl); b.box(3.5, H, 3.2, 4.2, 0.25, 5.6, ce, cl);
  for (const x of [-7.2, -3.6, 0, 7.2]) { b.box(x, H - 0.36, 0, 0.34, 0.36, 12, OAK_D, { grain: 'wood', finish: 'satin', bevel: 0.03, solid: false }); b.box(x, H - 0.52, -5.72, 0.3, 0.18, 0.55, OAK_D, { bevel: 0.03, solid: false }); b.box(x, H - 0.52, 5.72, 0.3, 0.18, 0.55, OAK_D, { bevel: 0.03, solid: false }); }
  for (const z of [-3.6, 2.4]) for (const x of [-9, -5.4, -1.8, 8.6]) b.box(x, H - 0.22, z, x === 8.6 ? 2.5 : 3.26, 0.22, 0.2, OAK_D, { grain: 'wood', finish: 'satin', solid: false });
  b.box(1.0, H - 0.22, 2.4, 1.7, 0.22, 0.2, OAK_D, { grain: 'wood', solid: false }); b.box(5.35, H - 0.22, 2.4, 3.36, 0.22, 0.2, OAK_D, { grain: 'wood', solid: false });
  for (const z of [-1.9, 1.9]) b.at(0, 0, z, 0, () => { b.box(0, 0, 0, 0.44, 0.3, 0.44, OAK_D, { bevel: 0.03, solid: false }); b.lathe([[0.2, 0.3], [0.19, 0.36], [0.15, 0.42], [0.16, 1.2], [0.14, 3.05], [0.17, 3.12], [0.16, 3.2], [0.22, 3.3], [0.24, 3.42]], 0, 0, 0, OAK, { grain: 'wood', finish: 'satin', sides: 16 }); b.box(0, 3.42, 0, 0.5, 0.34, 0.5, OAK_D, { bevel: 0.04, solid: false }); b.box(0, 0, 0, 0.3, 3.4, 0.3, OAK_D, { solid: true }); });
  b.paint(-1.6, 4.085, 3.8, 2.4, 1.8, stain, { rotX: PI / 2, px: 70 }); b.paint(8.8, 4.085, -4.4, 1.9, 1.9, stain, { rotX: PI / 2, px: 70 });
  // carpets
  const rug = (x: number, z: number, w: number, d: number, bg: string, line: string, yaw = 0) => { b.box(x, 0, z, w, 0.012, d, bg, { grain: 'carpet', solid: false, rotY: yaw, skip: 'b' }); b.paint(x, 0.017, z, w, d, (c, W, D) => { c.strokeStyle = line; c.globalAlpha = 0.6; c.lineWidth = W * 0.012; c.strokeRect(W * 0.04, W * 0.04, W * 0.92, D - W * 0.08); c.lineWidth = W * 0.03; c.globalAlpha = 0.3; c.strokeRect(W * 0.1, W * 0.1, W * 0.8, D - W * 0.2); c.globalAlpha = 0.16; c.fillStyle = line; for (let y = W * 0.2; y < D - W * 0.16; y += W * 0.13) for (let xx = W * 0.2; xx < W * 0.85; xx += W * 0.13) { c.beginPath(); c.moveTo(xx, y - W * 0.035); c.lineTo(xx + W * 0.03, y); c.lineTo(xx, y + W * 0.035); c.lineTo(xx - W * 0.03, y); c.fill(); } c.globalAlpha = 1; c.fillStyle = 'rgba(28,20,14,.34)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(W * b.rand(0.2, 0.8), D * b.rand(0.1, 0.9), W * b.rand(0.05, 0.2), W * b.rand(0.04, 0.12), b.rand(0, 3), 0, 7); c.fill(); } }, { rotX: -PI / 2, rotY: yaw, px: 80, grain: 'carpet' }); };
  rug(-3.2, 1.2, 1.7, 8.6, '#54302c', '#b08a4e'); rug(-7.3, 0.4, 2.7, 3.6, '#46342e', '#9b7a49'); rug(6.7, 2.2, 3.4, 3.6, '#3a4038', '#8c8156');
  b.paint(-3.1, 0.022, 4.9, 2.2, 1.4, (c, w, h) => { c.fillStyle = 'rgba(22,17,13,.42)'; for (let i = 0; i < 16; i++) { const x = b.rand(0.1, 0.85) * w, y = b.rand(0.05, 0.9) * h; c.beginPath(); c.ellipse(x, y, w * 0.024, w * 0.055, b.rand(-0.4, 0.4), 0, 7); c.fill(); } }, { rotX: -PI / 2, px: 70 });
}
function stain(c: C2, w: number, h: number): void { for (const [r, a] of [[0.48, 0.22], [0.36, 0.24], [0.2, 0.3]]) { const g = c.createRadialGradient(w / 2, h / 2, w * r * 0.6, w / 2, h / 2, w * r); g.addColorStop(0, `rgba(74,50,24,${a})`); g.addColorStop(0.9, `rgba(58,36,14,${a * 1.4})`); g.addColorStop(1, 'rgba(58,36,14,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); } }

function stairs(b: SetBuilder): void {
  const n = 12, z0 = -4.1, rise = 0.17, run = 0.3, hw = 1.6, hi = b.q !== 'low';
  b.wall(SX - hw - 0.12, -6.1, SX + hw + 0.12, z0 - 0.02);
  for (let i = 0; i < n; i++) { const z = z0 - run * (i + 0.5), y = rise * i; b.box(SX, y, z, hw * 2, rise, run + 0.01, OAK, { grain: 'wood', finish: 'satin', solid: false, skip: 'b' }); b.box(SX, y + rise - 0.03, z + 0.02, hw * 2 + 0.06, 0.035, run + 0.03, OAK2, { grain: 'wood', finish: 'satin', solid: false }); b.box(SX, y + rise + 0.004, z + 0.015, 1.5, 0.012, run + 0.035, '#56302c', { grain: 'carpet', solid: false }); b.box(SX, y + 0.008, z + run / 2 + 0.012, 1.5, rise - 0.03, 0.012, '#4e2b28', { grain: 'carpet', solid: false }); b.tube([[SX - 0.8, y + 0.025, z + run / 2 + 0.03], [SX + 0.8, y + 0.025, z + run / 2 + 0.03]], 0.008, BRASS, { finish: 'metal', sides: 5 }); }
  const top = n * rise, zl = z0 - n * run;
  b.box(SX, 1.0, zl / 2 - 4.7 + 0.06, 3.7, top - 1.0, 1.72, OAK, { grain: 'wood', finish: 'satin', solid: false, occlude: true }); b.box(SX, top + 0.002, zl - 0.85, 3.6, 0.014, 1.6, '#56302c', { grain: 'carpet', solid: false });
  // side panels and railings
  for (const s of [-1, 1]) {
    b.at(SX + s * (hw + 0.02), 0, z0 - 0.02, PI / 2, () => b.extrude([[0, 0], [run * 7, 0], [run * 7, rise * 7 + 0.06], [0, 0.1]], 0.05, 0, 0, -0.025, OAK2, { grain: 'wood', finish: 'satin' }));
    for (const [z, y, h] of [[z0 + 0.06, 0, 1.18], [zl, top, 1.12]]) { b.box(SX + s * hw, y, z, 0.16, h, 0.16, OAK_D, { bevel: 0.02, solid: false, finish: 'satin' }); b.box(SX + s * hw, y + h, z, 0.21, 0.04, 0.21, OAK2, { solid: false }); b.sphere(SX + s * hw, y + h + 0.13, z, 0.1, OAK2, { finish: 'satin', detail: 12 }); }
    for (let i = 0; i < n * (hi ? 2 : 1); i++) { const f = (i + 0.5) / (hi ? 2 : 1), z = z0 - run * f; b.cyl(SX + s * hw, rise * (Math.floor(f) + 1), z, 0.017, 0.82 + (f % 1) * rise - 0.06, OAK2, { sides: 6, solid: false }); }
    b.tube([[SX + s * hw, 1.02, z0 + 0.04], [SX + s * hw, top + 1.0, zl + 0.02]], 0.042, OAK2, { finish: 'gloss', sides: 8 });
  }
  // stairwell
  const wc = '#565f50', w: Look = { grain: 'plaster', solid: true };
  b.box(SX - 2.05, 0, -7.7, 0.3, 6.4, 3.4, wc, w); b.box(SX + 2.05, 0, -7.7, 0.3, 6.4, 3.4, wc, w); b.box(SX, 0, -9.55, 4.4, 6.4, 0.3, wc, w); b.box(SX, 6.2, -7.7, 4.4, 0.2, 3.7, '#6d6653', { grain: 'plaster', solid: false, occlude: true }); b.box(SX, 3.45, -6.02, 3.82, 2.9, 0.3, wc, { ...w, solid: false, occlude: true });
  b.box(SX, 3.32, -5.98, 3.9, 0.2, 0.46, OAK_D, { grain: 'wood', finish: 'satin', bevel: 0.03, solid: false }); for (const s of [-1, 1]) { b.box(SX + s * 1.9, 0, -5.93, 0.2, 3.35, 0.3, OAK_D, { grain: 'wood', finish: 'satin', bevel: 0.02, solid: false }); b.at(SX + s * 1.8, 2.92, -5.95, s > 0 ? PI : 0, () => b.extrude([[0, 0], [0, 0.42], [0.42, 0.42], [0.2, 0.28]], 0.16, 0, 0, -0.08, OAK_D, {})); }
  for (const [x, yw] of [[SX - 1.89, PI / 2], [SX + 1.89, -PI / 2]]) b.at(x, 0, -7.7, yw, () => { b.box(0, top - 0.6, 0.01, 3.4, 1.7, 0.03, OAK, { grain: 'wood', solid: false }); b.box(0, top + 1.08, 0.03, 3.4, 0.05, 0.08, OAK2, { solid: false }); b.box(yw > 0 ? 0.9 : -0.9, top, 0.03, 1.0, 2.15, 0.04, '#060505', { solid: false }); for (const s of [-0.55, 0.55]) b.box((yw > 0 ? 0.9 : -0.9) + s, top, 0.04, 0.1, 2.2, 0.07, OAK_D, { solid: false }); b.box(yw > 0 ? 0.9 : -0.9, top + 2.15, 0.04, 1.2, 0.12, 0.07, OAK_D, { solid: false }); });
  // tall landing window, boarded badly
  b.at(SX, 0, -9.4, 0, () => {
    b.paint(0, 4.05, 0.02, 1.9, 2.7, (c, W, Hh) => { c.save(); c.beginPath(); c.moveTo(0, Hh); c.lineTo(0, W / 2); c.arc(W / 2, W / 2, W / 2, PI, 0); c.lineTo(W, Hh); c.closePath(); c.clip(); c.fillStyle = '#7fa6d6'; c.fillRect(0, 0, W, Hh); const pal = ['#5f8fce', '#86b4e2', '#4a7cb8', '#a9cdec', '#6fa3b8', '#8c9fd8']; for (let y = 0; y < Hh; y += W / 6) for (let x = 0; x < W; x += W / 6) { c.fillStyle = b.pick(pal); c.fillRect(x, y, W / 6, W / 6); } c.fillStyle = '#d8b25a'; c.beginPath(); c.arc(W / 2, W * 0.5, W * 0.2, 0, 7); c.fill(); c.fillStyle = '#3f78a8'; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, Hh * (0.62 + i * 0.09)); c.quadraticCurveTo(W * 0.25, Hh * (0.56 + i * 0.09), W * 0.5, Hh * (0.62 + i * 0.09)); c.quadraticCurveTo(W * 0.75, Hh * (0.68 + i * 0.09), W, Hh * (0.6 + i * 0.09)); c.lineTo(W, Hh); c.lineTo(0, Hh); c.fill(); } c.strokeStyle = '#0b0b0d'; c.lineWidth = W * 0.02; for (let x = 0; x <= 6; x++) { c.beginPath(); c.moveTo((x * W) / 6, 0); c.lineTo((x * W) / 6, Hh); c.stroke(); } for (let y = 0; y < Hh; y += W / 6) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.beginPath(); c.arc(W / 2, W * 0.5, W * 0.2, 0, 7); c.stroke(); c.restore(); }, { glow: 0.45, ch: 'alarm', px: 110 });
    for (const [x, y, len, r, s] of [[0, 2.95, 2.3, 0.06, 0.24], [0.1, 3.35, 2.4, -0.1, 0.22], [-0.05, 3.78, 2.3, 0.03, 0.26], [0.05, 4.4, 2.2, 0.22, 0.2], [-0.1, 4.72, 1.9, -0.16, 0.22]]) b.box(x, y, 0.09, len, s, 0.035, b.pick(['#6d5137', '#58422f', '#7b6246']), { grain: 'wood', solid: false, rotZ: r });
    b.light({ at: [0, 4.3, 0.5], color: COLD, power: 11, range: 13, ch: 'alarm', aim: [0, 0.4, 4.6], angle: 0.95 }); b.shaft([0, 4.2, 0.1], [0, 0.6, 5], 1.5, 0.3, '#7ea6dc', 0.1, 'alarm', 1.7);
  });
  // they closed the upper floor
  b.tube([[SX - hw, 0.95, z0 + 0.06], [SX - 0.7, 0.72, z0 + 0.1], [SX, 0.66, z0 + 0.1], [SX + 0.7, 0.72, z0 + 0.1], [SX + hw, 0.95, z0 + 0.06]], 0.018, '#8f7a55', { sides: 6 });
  b.at(SX + 0.02, 0, z0 + 0.13, 0.03, () => { b.box(0, 0.36, 0, 0.8, 0.44, 0.02, '#8f7a58', { grain: 'wood', solid: false }); b.paint(0, 0.58, 0.013, 0.78, 0.42, chalk(['DO NOT GO UP', 'windows are open', 'up there'], { title: true, fg: '#1c1512' }), { px: 190 }); });
  suitcase(b, SX - 1.05, 0.51, -5.02, 0.62, 0.2, 0.42, '#5a4632', 0.2); suitcase(b, SX - 1.02, 0.71, -5.0, 0.5, 0.17, 0.36, '#39424a', -0.15); b.box(SX + 1.1, 0.34, -4.72, 0.36, 0.26, 0.26, '#6f6246', { grain: 'fabric', bevel: 0.05, solid: false, rotY: 0.3 });
  candle(b, SX + 1.25, 0.17, -4.2, 0.08); candle(b, SX - 1.3, 0.85, -5.6, 0.1); candle(b, SX + 1.28, 1.19, -6.22, 0.07); b.light({ at: [SX + 1.1, 0.5, -4.15], color: AMBER, power: 0.6, range: 4 }); b.light({ at: [SX - 1.1, 1.2, -5.5], color: AMBER, power: 0.8, range: 5 });
}

function fireplace(b: SetBuilder): void {
  b.at(-10, 0, 0.4, PI / 2, () => { // local +z looks into the room
    const st = '#7a7163', g: Look = { grain: 'stone', scale: 0.8, solid: false, bevel: 0.03 };
    b.box(-0.98, 0, 0.32, 0.84, H, 0.64, '#6b7460', { grain: 'plaster', solid: true }); b.box(0.98, 0, 0.32, 0.84, H, 0.64, '#6b7460', { grain: 'plaster', solid: true }); b.box(0, 1.25, 0.32, 1.12, H - 1.25, 0.64, '#6b7460', { grain: 'plaster', solid: true });
    b.box(0, 0, 0.08, 1.12, 1.25, 0.05, '#1a1411', { grain: 'brick', solid: false }); b.box(0, -0.01, 0.35, 1.12, 0.04, 0.6, '#241c18', { grain: 'brick', solid: false }); for (const s of [-0.548, 0.548]) b.box(s, 0, 0.36, 0.03, 1.25, 0.58, '#3a2a22', { grain: 'brick', scale: 1.2, solid: false });
    b.box(-0.72, 0, 0.7, 0.34, 1.12, 0.2, st, g); b.box(0.72, 0, 0.7, 0.34, 1.12, 0.2, st, g); b.box(0, 1.0, 0.7, 1.8, 0.28, 0.22, st, g); b.box(0, 1.0, 0.82, 0.28, 0.28, 0.07, '#8a806f', { ...g, bevel: 0.02 });
    b.box(0, 1.28, 0.72, 2.1, 0.08, 0.38, OAK_D, { grain: 'wood', finish: 'satin', bevel: 0.02, solid: false }); b.box(0, 0, 0.95, 2.2, 0.07, 0.62, st, { ...g, bevel: 0.02 });
    b.wall(-1.1, 0, 1.1, 1.2);
    // logs, broken chair legs, ash
    for (const [x, y, z, r, l, ry] of [[0, 0.1, 0.38, 0.055, 0.72, 0.1], [0.05, 0.1, 0.26, 0.05, 0.66, -0.12], [-0.03, 0.2, 0.33, 0.045, 0.6, 0.35]]) b.cyl(x, y - l / 2 + r, z, r, l, '#2a1a12', { rotZ: PI / 2, rotY: ry, sides: 8, grain: 'wood', solid: false });
    for (let i = 0; i < 9; i++) b.sphere(b.rand(-0.3, 0.3), 0.045, b.rand(0.22, 0.46), b.rand(0.03, 0.055), '#ff5a1c', { detail: 6, glow: 0.35, ch: 'accent' });
    b.box(0.12, 0.07, 0.36, 0.035, 0.48, 0.035, '#5a3a26', { rotZ: 0.9, solid: false }); for (const s of [-0.28, 0.28]) { b.tube([[s, 0.03, 0.5], [s, 0.34, 0.52], [s, 0.4, 0.5]], 0.014, '#17140f', { finish: 'metal' }); }
    b.light({ at: [0, 0.42, 0.62], color: '#ff8a44', power: 7.2, range: 10, ch: 'accent', halo: 2.6 }); b.light({ at: [0, 0.25, 0.38], color: '#ff6a20', power: 0.9, range: 2, ch: 'accent', shadow: false }); b.light({ at: [0, 0.9, 1.9], color: '#ff9c58', power: 1.8, range: 7, ch: 'accent', shadow: false });
    // mantel: a clock that stopped, photographs, a lamp
    b.box(0, 1.36, 0.7, 0.34, 0.06, 0.16, OAK_D, { bevel: 0.01, solid: false }); b.box(0, 1.42, 0.7, 0.26, 0.24, 0.13, OAK2, { bevel: 0.03, solid: false, finish: 'gloss' }); b.paint(0, 1.55, 0.768, 0.18, 0.18, (c, w) => { c.fillStyle = '#d9cfb4'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.48, 0, 7); c.fill(); c.strokeStyle = '#1c1712'; c.lineWidth = w * 0.03; for (let i = 0; i < 12; i++) { const a = i * PI / 6; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * 0.38, w / 2 + Math.sin(a) * w * 0.38); c.lineTo(w / 2 + Math.cos(a) * w * 0.44, w / 2 + Math.sin(a) * w * 0.44); c.stroke(); } c.lineWidth = w * 0.045; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w * 0.42, w * 0.72); c.stroke(); c.lineWidth = w * 0.03; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w * 0.24, w * 0.7); c.stroke(); }, { px: 300 });
    for (const [x, s, k] of [[-0.42, 0.17, 0], [-0.64, 0.13, 1], [0.36, 0.15, 2]]) { b.box(x, 1.36, 0.68, s, s * 1.3, 0.016, BRASS, { finish: 'metal', solid: false, rotX: -0.14, rotY: b.rand(-0.2, 0.2) }); b.paint(x, 1.362 + s * 0.65, 0.698, s * 0.82, s * 1.08, (c, w, h) => { c.fillStyle = '#b7a98a'; c.fillRect(0, 0, w, h); c.fillStyle = '#4c4236'; for (let i = 0; i <= k; i++) { const px = w * (0.5 + (i - k / 2) * 0.3); c.beginPath(); c.arc(px, h * 0.42, w * 0.11, 0, 7); c.fill(); c.fillRect(px - w * 0.13, h * 0.55, w * 0.26, h * 0.45); } }, { px: 260, rotX: -0.14 }); }
    oilLamp(b, 0.78, 1.36, 0.72, 1.7, 6); candle(b, -0.86, 1.36, 0.72, 0.1); candle(b, -0.93, 1.36, 0.8, 0.05);
    // the only painting they did not burn
    b.box(0, 1.98, 0.66, 1.42, 1.02, 0.05, '#7d5f33', { bevel: 0.025, solid: false, finish: 'metal' }); b.paint(0, 2.49, 0.692, 1.24, 0.84, (c, w, h) => { const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#2c3946'); s.addColorStop(0.45, '#7a7d74'); s.addColorStop(0.5, '#a89a78'); s.addColorStop(0.52, '#3a4a4d'); s.addColorStop(1, '#152024'); c.fillStyle = s; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(200,205,190,.35)'; for (let i = 0; i < 26; i++) { const y = h * b.rand(0.54, 1), x = b.rand(0, w); c.lineWidth = 1 + (y / h) * 1.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 5, x + 30, y); c.stroke(); } c.fillStyle = '#1a1512'; c.beginPath(); c.moveTo(w * 0.52, h * 0.56); c.lineTo(w * 0.74, h * 0.55); c.lineTo(w * 0.7, h * 0.64); c.lineTo(w * 0.56, h * 0.64); c.fill(); c.fillStyle = '#c9bd9c'; c.beginPath(); c.moveTo(w * 0.62, h * 0.18); c.lineTo(w * 0.62, h * 0.53); c.lineTo(w * 0.74, h * 0.52); c.fill(); c.beginPath(); c.moveTo(w * 0.61, h * 0.24); c.lineTo(w * 0.61, h * 0.53); c.lineTo(w * 0.53, h * 0.53); c.fill(); c.fillStyle = 'rgba(40,26,10,.35)'; c.fillRect(0, 0, w, h); }, { px: 170, finish: 'gloss' });
    // firewood: they are burning the furniture
    b.box(1.35, 0, 0.72, 0.5, 0.05, 0.42, OAK_D, { solid: false }); for (const [x, z] of [[1.12, 0.53], [1.58, 0.53], [1.12, 0.91], [1.58, 0.91]]) b.box(x, 0, z, 0.03, 0.42, 0.03, '#241a14', { solid: false }); for (let i = 0; i < 12; i++) b.box(1.35 + b.rand(-0.15, 0.15), 0.06 + Math.floor(i / 4) * 0.09, 0.56 + (i % 4) * 0.1, 0.44, 0.06, 0.055, b.pick([OAK, OAK2, '#6d3b2a', '#7b6246']), { rotY: b.rand(-0.2, 0.2), rotX: b.rand(0, 1), solid: false }); b.box(1.5, 0.12, 0.72, 0.035, 0.72, 0.035, OAK2, { rotZ: -0.35, rotX: 0.2, solid: false }); b.box(1.28, 0.2, 0.8, 0.035, 0.6, 0.035, '#6d3b2a', { rotZ: 0.4, solid: false });
    b.tube([[-1.32, 0.02, 0.78], [-1.32, 0.78, 0.72]], 0.01, '#17140f', { finish: 'metal' }); b.tube([[-1.4, 0.02, 0.82], [-1.36, 0.74, 0.74]], 0.01, '#17140f', { finish: 'metal' }); b.box(-1.42, 0, 0.84, 0.13, 0.02, 0.12, '#17140f', { solid: false });
  });
  fire(b, [-9.63, 0.1, 0.4], 0.92, 0.95);
  b.box(-6.0, 0.0, 0.6, 0.62, 0.34, 0.95, OAK2, { bevel: 0.02, solid: false, finish: 'satin', grain: 'wood', rotY: 0.08 }); b.wall(-6.35, 0.1, -5.65, 1.1); b.cyl(-6.05, 0.345, 0.4, 0.075, 0.13, '#5c6a70', { finish: 'metal', sides: 12 }); b.cyl(-5.92, 0.345, 0.75, 0.036, 0.085, '#c9c2ad', { sides: 9, finish: 'satin' }); b.cyl(-6.12, 0.345, 0.86, 0.036, 0.085, '#93a6a0', { sides: 9, finish: 'satin' });
  armchair(b, -7.75, -1.35, 0.35 - PI / 2 + 0.6, '#4f342b'); armchair(b, -7.3, 2.9, PI - 0.35 - 0.6 - PI / 2 + 0.35, '#4a4636'); cloth(b, -7.3, 0.47, 2.86, 0.5, 0.52, '#6c5a5c', 0.2, 0.05);
}

function desk(b: SetBuilder): void {
  const x = -1.4, z = -4.1;
  b.box(x, 0, z, 3.6, 1.0, 0.62, OAK, { grain: 'wood', finish: 'satin', solid: true }); b.box(x, 1.0, z + 0.03, 3.78, 0.055, 0.8, OAK_D, { grain: 'wood', finish: 'gloss', bevel: 0.018, solid: false }); b.box(x, 0, z + 0.33, 3.64, 0.14, 0.05, OAK_D, { solid: false }); b.box(x, 0.9, z + 0.335, 3.64, 0.06, 0.05, OAK2, { solid: false, finish: 'satin' });
  for (let i = 0; i < 5; i++) { b.box(x - 1.44 + i * 0.72, 0.22, z + 0.315, 0.56, 0.6, 0.03, OAK2, { grain: 'wood', bevel: 0.014, solid: false, finish: 'satin' }); b.box(x - 1.44 + i * 0.72, 0.32, z + 0.334, 0.4, 0.4, 0.02, OAK, { grain: 'wood', bevel: 0.01, solid: false, finish: 'satin' }); } b.tube([[x - 1.8, 0.18, z + 0.46], [x + 1.8, 0.18, z + 0.46]], 0.018, BRASS, { finish: 'metal' });
  b.paint(x, 0.62, z + 0.36, 1.3, 0.22, (c, w, h) => { c.fillStyle = '#b8924f'; c.font = `600 ${h * 0.72}px Georgia, serif`; c.textAlign = 'center'; c.fillText('RECEPTION', w / 2, h * 0.76); }, { px: 160, finish: 'metal' });
  // guest book, pen, bell, lamp
  b.at(-2.3, 1.056, -4.08, 0.12, () => { b.box(-0.17, 0, 0, 0.33, 0.028, 0.46, '#d8cfb8', { solid: false, rotZ: 0.03 }); b.box(0.17, 0, 0, 0.33, 0.028, 0.46, '#d8cfb8', { solid: false, rotZ: -0.03 }); b.box(0, -0.004, 0, 0.72, 0.01, 0.5, '#4a1f1c', { solid: false, grain: 'leather' }); for (const s of [-1, 1]) b.paint(s * 0.17, 0.036, 0, 0.3, 0.42, (c, w, h) => { c.fillStyle = '#ded5be'; c.fillRect(0, 0, w, h); c.font = `italic ${h * 0.06}px "Segoe Script", cursive`; for (let i = 0; i < 11; i++) { const y = h * (0.1 + i * 0.082); c.strokeStyle = 'rgba(60,80,120,.35)'; c.beginPath(); c.moveTo(w * 0.05, y + 2); c.lineTo(w * 0.95, y + 2); c.stroke(); if (s < 0 || i < 6) { c.fillStyle = '#23263a'; c.fillText(b.pick(['Marek', 'A. Doyle', 'Ines + 2', 'J. Tamm', 'Rosa', 'Lila', 'Peter K.', 'T. Quill']), w * 0.08, y); c.fillText(String(2 + Math.floor(b.rand(0, 20))), w * 0.76, y); if (b.rand() < 0.3) { c.strokeStyle = '#7d1c18'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(w * 0.05, y - 2); c.lineTo(w * 0.9, y - 4); c.stroke(); c.lineWidth = 1; } } } }, { rotX: -PI / 2, px: 330 }); });
  b.cyl(-1.62, 1.056, -3.92, 0.045, 0.012, OAK_D, { sides: 12 }); b.sphere(-1.62, 1.07, -3.92, 0.04, BRASS, { finish: 'chrome', squash: 0.75, detail: 12 }); b.cyl(-1.62, 1.1, -3.92, 0.006, 0.02, BRASS, { sides: 6 });
  oilLamp(b, -2.98, 1.056, -4.12, 2.8, 8); b.box(-1.25, 1.056, -4.2, 0.24, 0.05, 0.32, '#a59b82', { solid: false, rotY: 0.2 }); b.box(-1.24, 1.106, -4.2, 0.22, 0.035, 0.3, '#8d8268', { solid: false, rotY: -0.1 }); b.cyl(-0.92, 1.056, -4.0, 0.04, 0.09, '#8a8f86', { sides: 10, finish: 'metal' });
  // valve radio on a car battery
  b.at(-0.12, 1.056, -4.1, -0.12, () => { b.box(0, 0, 0, 0.56, 0.36, 0.26, OAK2, { grain: 'wood', finish: 'gloss', bevel: 0.035, solid: false }); b.paint(-0.09, 0.2, 0.133, 0.3, 0.24, (c, w, h) => { c.fillStyle = '#5b4a30'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2c2114'; for (let i = 0; i < w; i += 3) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } }, { px: 220 }); b.paint(0.16, 0.24, 0.134, 0.17, 0.12, (c, w, h) => { c.fillStyle = '#e8b45a'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1a0a'; for (let i = 0; i < 9; i++) c.fillRect(w * (0.08 + i * 0.1), h * 0.2, 1.5, h * (i % 2 ? 0.3 : 0.5)); c.fillStyle = '#b01c10'; c.fillRect(w * 0.6, h * 0.1, 2, h * 0.8); }, { px: 330, glow: 0.7 }); for (const s of [0.1, 0.21]) b.cyl(s, 0.075 - 0.012, 0.142, 0.024, 0.025, OAK_D, { rotX: PI / 2, sides: 10 }); b.light({ at: [0.16, 0.24, 0.35], color: '#ffb050', power: 0.18, range: 1.6, shadow: false }); });
  b.box(0.27, 1.056, -4.02, 0.2, 0.17, 0.16, '#22262a', { solid: false, bevel: 0.01 }); b.tube([[0.26, 1.24, -4.02], [0.2, 1.33, -4.06], [0.13, 1.25, -4.14]], 0.007, '#a82a20', {}); b.tube([[0.1, 1.42, -4.14], [0.12, 2.2, -4.7], [0.1, 3.0, -5.9]], 0.004, '#191512', { sides: 4 });
  // key board on the wall behind
  b.at(-1.6, 0, -5.97, 0, () => {
    b.box(0, 1.28, 0.08, 2.7, 1.52, 0.1, OAK2, { grain: 'wood', finish: 'satin', solid: false }); b.box(0, 2.8, 0.1, 2.84, 0.09, 0.18, OAK_D, { bevel: 0.02, solid: false }); b.box(0, 1.2, 0.1, 2.84, 0.08, 0.18, OAK_D, { bevel: 0.02, solid: false });
    for (let r = 0; r < 5; r++) { b.box(0, 1.5 + r * 0.27, 0.16, 2.62, 0.018, 0.1, OAK_D, { solid: false }); for (let c = 0; c < 12; c++) { const kx = -1.21 + c * 0.22, ky = 1.5 + r * 0.27, gone = b.rand() < 0.35; b.box(kx - 0.11, ky, 0.15, 0.012, 0.25, 0.08, OAK_D, { solid: false }); if (!gone) { b.box(kx, ky + 0.13, 0.16, 0.012, 0.03, 0.03, BRASS, { finish: 'metal', solid: false }); b.box(kx, ky + 0.035, 0.165, 0.045, 0.085, 0.012, b.rand() < 0.2 ? '#7d2a22' : BRASS, { finish: 'metal', solid: false, rotZ: b.rand(-0.1, 0.1) }); } else if (b.rand() < 0.4) b.box(kx + 0.02, ky + 0.02, 0.16, 0.13, 0.1, 0.01, '#cfc5aa', { solid: false, rotZ: 0.12 }); } }
    b.paint(0, 2.98, 0.012, 1.9, 0.26, (c, w, h) => { c.fillStyle = '#c29a55'; c.font = `600 ${h * 0.7}px Georgia, serif`; c.textAlign = 'center'; c.fillText('GRAND HOTEL ORAN', w / 2, h * 0.75, w * 0.96); }, { px: 150, finish: 'metal' });
    b.light({ at: [0.85, 1.75, 0.65], color: AMBER, power: 0.75, range: 4 }); candle(b, 1.24, 1.28, 0.2, 0.09);
  });
  // surrendered things: the locked box and a basket of phones
  b.box(1.75, 0, -5.62, 1.2, 0.72, 0.5, OAK2, { grain: 'wood', finish: 'satin', bevel: 0.02, solid: true }); b.at(1.6, 0.72, -5.6, 0.1, () => { b.box(0, 0, 0, 0.52, 0.27, 0.34, '#2e3d38', { finish: 'metal', bevel: 0.02, solid: false }); b.box(0, 0.19, 0.005, 0.54, 0.02, 0.36, '#1d2724', { finish: 'metal', solid: false }); b.box(0, 0.11, 0.18, 0.09, 0.11, 0.03, BRASS, { finish: 'metal', bevel: 0.008, solid: false }); b.tube([[-0.03, 0.2, 0.2], [-0.03, 0.25, 0.2], [0.03, 0.25, 0.2], [0.03, 0.2, 0.2]], 0.007, '#c9ccd0', { finish: 'chrome' }); b.paint(-0.15, 0.09, 0.173, 0.16, 0.08, chalk(['KEEP OUT', 'Miriam'], { fg: '#d8d0b4' }), { px: 300 }); });
  b.cyl(2.12, 0.72, -5.58, 0.17, 0.12, '#8a6c42', { r2: 0.21, sides: 14, open: true, grain: 'fabric' }); b.cyl(2.12, 0.725, -5.58, 0.16, 0.02, '#5b4528', { sides: 14 }); for (let i = 0; i < 9; i++) b.box(2.12 + b.rand(-0.09, 0.09), 0.77 + i * 0.009, -5.58 + b.rand(-0.09, 0.09), 0.072, 0.011, 0.145, b.pick(['#15181c', '#22262b', '#3b4550', '#5b2b30']), { rotY: b.rand(0, 3), rotX: b.rand(-0.3, 0.3), finish: 'gloss', solid: false }); b.paint(2.12, 1.03, -5.945, 0.42, 0.2, chalk(['your phones.', 'you get them back'], { bg: '#cfc6ae', fg: '#2a2018' }), { px: 200, rotZ: -0.04 });
}

function dining(b: SetBuilder): void {
  const table = (x: number, z: number, r: number, clothOn: string | null) => { b.cyl(x, 0.715, z, r, 0.035, OAK2, { grain: 'wood', finish: 'satin', sides: 24, solid: false }); b.lathe([[0.26, 0], [0.24, 0.04], [0.06, 0.1], [0.055, 0.4], [0.08, 0.5], [0.05, 0.62], [0.16, 0.71]], x, 0, z, OAK, { finish: 'satin', sides: 10 }); if (clothOn) { const g = new THREE.CylinderGeometry(r + 0.012, r + 0.05, 0.24, b.q === 'low' ? 16 : 40, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.045 * Math.sin(a * 10); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); b.geo(g, x, 0.635, z, clothOn, { grain: 'fabric' }); b.cyl(x, 0.752, z, r + 0.012, 0.006, clothOn, { grain: 'fabric', sides: 24, solid: false }); } b.wall(x - r * 0.75, z - r * 0.75, x + r * 0.75, z + r * 0.75); };
  table(6.6, 2.2, 0.58, '#a89d84'); chair(b, 5.6, 2.2, PI / 2); chair(b, 7.6, 2.2, -PI / 2); chair(b, 6.5, 3.15, PI + 0.15, { seat: '#4c5a4c' });
  oilLamp(b, 6.68, 0.758, 2.12, 2.9, 8); const plate = (x: number, y: number, z: number) => b.lathe([[0.001, 0.006], [0.07, 0.006], [0.1, 0.018], [0.1, 0.012], [0.07, 0], [0.001, 0]], x, y, z, '#c4bfae', { sides: 16, finish: 'gloss' });
  plate(6.3, 0.758, 2.42); plate(6.95, 0.758, 2.38); b.cyl(6.33, 0.764, 2.02, 0.034, 0.09, '#9fb0a8', { sides: 10, finish: 'gloss' }); b.box(6.96, 0.77, 2.38, 0.09, 0.035, 0.07, '#8a6236', { bevel: 0.015, solid: false }); b.box(6.55, 0.764, 2.55, 0.2, 0.004, 0.27, '#c8bfa6', { solid: false, rotY: 0.4 }); b.box(6.25, 0.764, 2.2, 0.16, 0.004, 0.1, '#5a5e44', { solid: false, rotY: -0.3 });
  table(8.5, 4.35, 0.5, null); chair(b, 8.5, 5.2, PI); chair(b, 9.3, 4.3, -PI / 2, { seat: '#4c5a4c' }); b.cyl(8.4, 0.75, 4.2, 0.036, 0.085, '#c9c2ad', { sides: 9, finish: 'satin' }); b.box(8.65, 0.752, 4.5, 0.21, 0.02, 0.28, '#6d3b33', { solid: false, rotY: 0.5 });
  // food board, water, sideboard on the north wall
  b.at(6.0, 0, -5.97, 0, () => { b.box(0, 1.35, 0.06, 1.02, 1.12, 0.05, OAK_D, { bevel: 0.015, solid: false }); b.paint(0, 1.91, 0.092, 0.9, 1.0, chalk(['NIGHT 3', 'soup: 1 bowl each', 'water: 2 cups', 'children eat first', '43 people', 'cellar holds 12'], { bg: '#1b211f', title: true }), { px: 230 }); b.box(0, 0, 0.3, 1.5, 0.88, 0.5, OAK, { grain: 'wood', finish: 'satin', solid: true }); b.box(0, 0.88, 0.31, 1.6, 0.04, 0.56, OAK_D, { finish: 'gloss', bevel: 0.012, solid: false }); for (const s of [-0.38, 0.38]) { b.box(s, 0.12, 0.555, 0.66, 0.66, 0.02, OAK2, { bevel: 0.012, solid: false, finish: 'satin' }); b.sphere(s - Math.sign(s) * 0.27, 0.46, 0.58, 0.016, BRASS, { finish: 'metal', detail: 8 }); }
    b.cyl(-0.45, 0.92, 0.32, 0.19, 0.28, '#6f7a80', { finish: 'metal', sides: 18, solid: false }); b.tube([[-0.45, 1.24, 0.5], [-0.38, 1.5, 0.36]], 0.01, '#8a9298', { finish: 'metal' }); for (let i = 0; i < 6; i++) b.lathe([[0.001, 0], [0.04, 0], [0.075, 0.045], [0.07, 0.045], [0.001, 0.012]], 0.12, 0.92 + i * 0.022, 0.3, i % 2 ? '#b5ad98' : '#9aa7a2', { sides: 14, finish: 'gloss' }); for (let i = 0; i < 4; i++) b.cyl(0.36 + i * 0.1, 0.92, 0.26 + (i % 2) * 0.12, 0.04, 0.24, '#86a5b0', { sides: 10, finish: 'gloss' }); candle(b, -0.1, 0.92, 0.45, 0.14); });
  b.light({ at: [6.0, 1.6, -5.0], color: AMBER, power: 1.0, range: 5 });
}

/** A small grand piano. The curved side of the case is an extruded outline. */
function piano(b: SetBuilder): void {
  b.at(0.75, 0, 3.85, -PI / 2, () => { // keys at local -z ... the player sits at local z = -1.25, which is the west side after turning
    const BLK = '#17120f', S: Look = { finish: 'gloss', solid: false };
    const outline: [number, number][] = [[-0.72, -0.55], [0.72, -0.55], [0.72, 0.1], [0.66, 0.4], [0.48, 0.66], [0.2, 0.82], [0.02, 1.0], [-0.14, 1.14], [-0.4, 1.18], [-0.62, 1.08], [-0.72, 0.9]];
    const shape = (o: [number, number][], d: number, y: number, c: string) => b.extrude(o.map(([x, z]) => [x, -z] as [number, number]), d, 0, y, 0, c, { ...S, rotX: -PI / 2 }); shape(outline, 0.3, 0.62, BLK);
    b.box(0, 0.6, -0.7, 1.44, 0.16, 0.34, BLK, { ...S, bevel: 0.012 }); b.box(0, 0.755, -0.7, 1.24, 0.02, 0.16, '#ddd6c4', { ...S }); for (let i = 0; i < 26; i++) { if (i % 7 !== 2 && i % 7 !== 6) b.box(-0.6 + i * 0.0475 + 0.024, 0.775, -0.665, 0.02, 0.014, 0.09, '#0c0a09', { ...S }); } b.paint(0, 0.777, -0.7, 1.24, 0.16, (c, w, h) => { c.strokeStyle = 'rgba(30,25,20,.7)'; for (let i = 0; i <= 26; i++) { c.beginPath(); c.moveTo((i * w) / 26, 0); c.lineTo((i * w) / 26, h); c.stroke(); } }, { rotX: -PI / 2, px: 200 });
    b.box(-0.69, 0.75, -0.7, 0.08, 0.16, 0.34, BLK, { ...S, bevel: 0.01 }); b.box(0.69, 0.75, -0.7, 0.08, 0.16, 0.34, BLK, { ...S, bevel: 0.01 }); b.box(0, 0.76, -0.53, 1.36, 0.16, 0.03, BLK, S);
    for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.38, 0.95]]) { b.cyl(x, 0, z, 0.045, 0.62, BLK, { r2: 0.07, sides: 10, finish: 'gloss', solid: false }); }
    // lid propped open towards the room
    b.at(-0.74, 0.925, 0, 0, () => { b.extrude(outline.filter(([, z]) => z > -0.4).concat([[-0.72, -0.2]]).map(([x, z]) => [x + 0.72, -z] as [number, number]), 0.025, 0, 0, 0, BLK, { ...S, rotX: -PI / 2, rotZ: 0 }); }); b.box(0.02, 0.93, -0.36, 0.62, 0.24, 0.015, BLK, { ...S, rotX: -0.2 });
    b.box(-0.08, 0.955, -0.375, 0.24, 0.3, 0.006, '#cfc5aa', { solid: false, rotX: -0.2 }); b.box(0.17, 0.955, -0.372, 0.23, 0.3, 0.006, '#c4b99c', { solid: false, rotX: -0.2, rotZ: 0.05 });
    candle(b, -0.52, 0.95, -0.36, 0.16); candle(b, -0.6, 0.95, -0.22, 0.1); candle(b, 0.55, 0.95, -0.32, 0.12); b.light({ at: [-0.45, 1.24, -0.3], color: AMBER, power: 1.7, range: 6 });
    // a toy aeroplane, a tin
    b.box(0.25, 0.953, 0.25, 0.05, 0.045, 0.3, '#a1563a', { bevel: 0.015, solid: false, rotY: 0.6 }); b.box(0.25, 0.975, 0.28, 0.36, 0.012, 0.075, '#b9a27c', { solid: false, rotY: 0.6 }); b.box(0.17, 0.97, 0.145, 0.12, 0.01, 0.04, '#b9a27c', { solid: false, rotY: 0.6 });
    cloth(b, 0, 0.03, 0.3, 1.1, 0.9, '#5d6b58', 0.2, 0.08); b.box(0.3, 0.02, 0.1, 0.4, 0.1, 0.26, '#cfc6b2', { bevel: 0.04, solid: false, grain: 'fabric', rotY: 0.5 });
    b.wall(-0.78, -0.86, 0.78, 1.15);
    b.box(0, 0.42, -1.3, 0.62, 0.075, 0.36, '#4a2420', { grain: 'leather', bevel: 0.03, solid: false }); for (const [x, z] of [[-0.26, -1.43], [0.26, -1.43], [-0.26, -1.17], [0.26, -1.17]]) b.box(x, 0, z, 0.045, 0.42, 0.045, BLK, S);
  });
}

function doorAndCoats(b: SetBuilder): void {
  b.at(-3.2, 0, 6, PI, () => {
    b.box(0, 0, 0.06, 2.5, 2.85, 0.1, OAK_D, { grain: 'wood', finish: 'satin', solid: false }); for (const s of [-1, 1]) { b.box(s * 0.48, 0.02, 0.13, 0.94, 2.36, 0.06, OAK2, { grain: 'wood', finish: 'satin', bevel: 0.015, solid: false }); b.box(s * 0.48, 0.2, 0.165, 0.68, 0.72, 0.02, OAK, { bevel: 0.012, solid: false }); b.box(s * 0.48, 1.12, 0.16, 0.66, 1.06, 0.03, '#6b5138', { grain: 'wood', solid: false }); b.box(s * 0.48, 1.3 + s * 0.05, 0.18, 0.72, 0.18, 0.03, '#7b6246', { grain: 'wood', solid: false, rotZ: 0.04 * s }); b.box(s * 0.48, 1.8, 0.18, 0.72, 0.2, 0.03, '#58422f', { grain: 'wood', solid: false, rotZ: -0.05 }); b.sphere(s * 0.09, 1.02, 0.21, 0.032, BRASS, { finish: 'metal', detail: 10 }); }
    b.box(0, 2.42, 0.12, 1.9, 0.36, 0.03, '#a8c8ee', { glow: 0.08, ch: 'alarm', solid: false }); b.box(0, 2.44, 0.15, 2.0, 0.14, 0.03, '#6d5137', { grain: 'wood', solid: false, rotZ: 0.03 }); b.box(0, 2.62, 0.15, 1.95, 0.13, 0.03, '#7b6246', { grain: 'wood', solid: false, rotZ: -0.02 });
    b.box(0, 1.16, 0.26, 2.5, 0.13, 0.11, '#3c2a1e', { grain: 'wood', bevel: 0.012, solid: false }); for (const s of [-1.12, 1.12]) b.box(s, 1.08, 0.2, 0.09, 0.27, 0.22, '#25282b', { finish: 'metal', solid: false }); b.box(0, 0.42, 0.24, 2.3, 0.1, 0.08, '#4a3525', { grain: 'wood', solid: false });
    for (let i = 0; i < 6; i++) b.box(-0.95 + i * 0.38, i % 2 ? 0.0 : 0.005, 0.4 + (i % 3) * 0.02, 0.42, 0.14, 0.24, '#7a6e55', { grain: 'fabric', bevel: 0.055, solid: false, rotY: b.rand(-0.15, 0.15) });
    b.tube([[-1.45, 1.7, 0.1], [-1.45, 1.86, 0.28], [-1.45, 1.8, 0.34]], 0.012, '#1c1a18', { finish: 'metal' }); lantern(b, -1.45, 1.52, 0.34); b.light({ at: [-1.45, 1.62, 0.5], color: AMBER, power: 1.7, range: 6, halo: 0.9 });
    b.paint(1.85, 1.72, 0.03, 0.74, 0.98, chalk(['HOUSE RULES', '1. bags stay at the desk', '2. tell us if you are sick', '3. nobody opens a board', '4. children go down first', '5. Miriam decides'], { bg: '#d3cab2', fg: '#2a1f18', title: true }), { px: 260 });
  });
  // coat rack
  b.at(-5.55, 0, 5.35, 0, () => { b.cyl(0, 0, 0, 0.2, 0.03, OAK_D, { sides: 14, solid: false }); b.cyl(0, 0.03, 0, 0.03, 1.78, OAK, { sides: 8, solid: false }); b.sphere(0, 1.84, 0, 0.045, OAK2, { detail: 10 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.tube([[0, 1.6, 0], [Math.cos(a) * 0.16, 1.62, Math.sin(a) * 0.16], [Math.cos(a) * 0.23, 1.72, Math.sin(a) * 0.23]], 0.012, OAK2, {}); if (i !== 2) { const c = ['#2d3a45', '#5e4a35', '#000', '#6b2f2c', '#3d4236', '#77694c'][i]; b.lathe([[0.02, 0.98], [0.09, 0.94], [0.125, 0.6], [0.15, 0.0], [0.11, 0.02]], Math.cos(a) * 0.23, 0.72 - (i % 3) * 0.06, Math.sin(a) * 0.23, c, { grain: 'fabric', sides: 9 }); } } b.cyl(0.2, 1.72, 0.1, 0.15, 0.012, '#4c3b28', { sides: 14, rotZ: 0.3, solid: false }); b.cyl(0.21, 1.73, 0.1, 0.085, 0.09, '#4c3b28', { sides: 12, rotZ: 0.3, solid: false }); });
  b.wall(-5.8, 5.1, -5.3, 5.6);
  // shoes in a row, by the door
  for (let i = 0; i < 9; i++) for (const s of [0, 0.1]) { const k = i > 5 ? 0.72 : 1; b.box(-8.9 + i * 0.29 + s, 0, 5.62 + b.rand(-0.03, 0.03), 0.085 * k, 0.075 * k, 0.25 * k, b.pick(['#2a211b', '#4b3626', '#3b3f45', '#7a2f2c', '#556']), { bevel: 0.025, solid: false, rotY: PI + b.rand(-0.12, 0.12) }); }
  boarded(b, -7.9, 6, PI); boarded(b, 3.5, 6, PI); boarded(b, 6.9, 6, PI, 1.5, 0.85, 2.35, true);
  for (const x of [-7.9, 3.5, 6.9]) { b.light({ at: [x, 2.2, 5.6], color: COLD, power: 2.6, range: 7, ch: 'alarm', aim: [x - 0.5, 0, 2.6], angle: 0.8, shadow: false }); for (const [y, p] of [[2.5, 0.055], [1.75, 0.04]]) b.shaft([x + 0.1, y, 5.88], [x - 0.8, y - 1.5, 3.1], 1.25, 0.03, '#a8c8f0', p, 'alarm', 1.5); }
}
function lantern(b: SetBuilder, x: number, y: number, z: number): void { b.cyl(x, y, z, 0.075, 0.035, '#2a2a26', { finish: 'metal', sides: 10, solid: false }); b.cyl(x, y + 0.035, z, 0.058, 0.15, '#ffcf8e', { glow: 0.15, sides: 10, r2: 0.05, solid: false }); b.cyl(x, y + 0.185, z, 0.068, 0.05, '#2a2a26', { finish: 'metal', r2: 0.025, sides: 10, solid: false }); for (let i = 0; i < 4; i++) b.cyl(x + Math.cos(i * 1.57) * 0.066, y + 0.03, z + Math.sin(i * 1.57) * 0.066, 0.005, 0.16, '#2a2a26', { sides: 5, solid: false }); flame(b, x, y + 0.07, z, 1.5); }

function sleepers(b: SetBuilder): void {
  mattress(b, 9.35, -4.75, 0, '#6a4a45'); mattress(b, 8.2, -5.0, 0, '#4d5a68'); mattress(b, 9.3, -2.65, 0.04, '#59613f'); b.box(9.3, 0, -3.72, 0.9, 0.09, 0.22, '#7d6a4c', { solid: false, grain: 'fabric', bevel: 0.03 });
  // folding screen
  for (let i = 0; i < 3; i++) b.at(7.15 + i * 0.07, 0, -5.55 + i * 0.52, i % 2 ? 0.3 : -0.3, () => { b.box(0, 0.06, 0, 0.035, 1.62, 0.5, OAK_D, { solid: false, finish: 'satin' }); for (const s of [-1, 1]) b.box(s * 0.02, 0.16, 0, 0.008, 1.42, 0.42, '#8a8262', { grain: 'fabric', solid: false }); }); b.wall(7.0, -5.8, 7.4, -4.3);
  suitcase(b, 9.6, 0, -1.35, 0.3, 0.46, 0.62, '#4f3a2a'); suitcase(b, 9.62, 0.46, -1.35, 0.28, 0.18, 0.5, '#2f4148', 0.1); b.wall(8.75, -5.8, 9.9, -1.1); b.wall(7.7, -5.95, 8.75, -4.0);
  candle(b, 8.78, 0.0, -3.72, 0.08); b.light({ at: [8.7, 0.4, -3.6], color: AMBER, power: 0.7, range: 4 });
  // luggage of people who arrived, beside the stairs
  const cs = ['#5a4632', '#39424a', '#6b2f2c', '#46503f', '#77694c']; for (let i = 0; i < 8; i++) suitcase(b, -9.45 + (i % 3) * 0.12 + (i > 4 ? 0.5 : 0), [0, 0.24, 0.48, 0.7, 0.9, 0, 0.26, 0.5][i], -4.9 + (i % 2) * 0.1, 0.72 - i * 0.03, [0.24, 0.24, 0.22, 0.2, 0.18, 0.26, 0.24, 0.2][i], 0.46, cs[i % 5], b.rand(-0.15, 0.15) + (i > 4 ? 0.9 : 0)); b.wall(-9.9, -5.8, -8.4, -4.4);
  // medicine cabinet, west wall
  b.at(-9.96, 0, -2.95, PI / 2, () => { b.box(0, 1.2, 0.12, 0.74, 0.86, 0.22, '#c9c8bd', { bevel: 0.015, finish: 'satin', solid: false }); b.box(0, 1.24, 0.225, 0.64, 0.78, 0.015, '#4a5456', { solid: false, finish: 'gloss' }); for (const y of [1.45, 1.72]) b.box(0, y, 0.236, 0.64, 0.015, 0.01, '#b5b4a8', { solid: false }); for (let i = 0; i < 9; i++) { const h = b.rand(0.08, 0.15); b.box(-0.25 + (i % 5) * 0.12, i < 5 ? 1.265 : 1.465, 0.236, 0.055, h, 0.012, b.pick(['#8b3e2a', '#d6d0bb', '#4c7a8a', '#b7832e']), { solid: false, finish: 'gloss' }); } b.box(0, 1.24, 0.245, 0.025, 0.78, 0.012, '#c9c8bd', { solid: false }); b.paint(0, 2.17, 0.06, 0.26, 0.26, (c, w) => { c.fillStyle = '#d8d6ca'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.49, 0, 7); c.fill(); c.fillStyle = '#a8261e'; c.fillRect(w * 0.41, w * 0.18, w * 0.18, w * 0.64); c.fillRect(w * 0.18, w * 0.41, w * 0.64, w * 0.18); }, { px: 220 }); b.paint(0.0, 1.02, 0.07, 0.46, 0.2, chalk(['ask Miriam first'], { bg: '#cfc6ae', fg: '#5a1814' }), { px: 200, rotZ: 0.03 }); b.box(0, 0.86, 0.15, 0.9, 0.035, 0.28, OAK2, { solid: false, bevel: 0.01 }); candle(b, -0.38, 0.895, 0.17, 0.11); b.cyl(0.3, 0.895, 0.15, 0.09, 0.05, '#aab4b4', { r2: 0.12, sides: 14, finish: 'satin', solid: false }); b.box(0.1, 0.895, 0.16, 0.12, 0.05, 0.1, '#d6d2c4', { solid: false, grain: 'fabric' }); b.light({ at: [-0.3, 1.25, 0.5], color: AMBER, power: 0.8, range: 4 }); });
}

function childrensWall(b: SetBuilder): void {
  b.at(10, 0, 0.8, -PI / 2, () => {
    const at: [number, number, number, number][] = [[-1.55, 1.62, 0, 0.46], [-0.98, 1.72, 1, 0.5], [-0.38, 1.56, 2, 0.44], [0.2, 1.74, 5, 0.46], [0.78, 1.58, 3, 0.44], [1.36, 1.7, 8, 0.48], [-1.32, 2.08, 9, 0.38], [-0.7, 2.13, 4, 0.42], [-0.08, 2.1, 7, 0.44], [0.55, 2.14, 10, 0.36], [1.12, 2.09, 6, 0.4], [-1.7, 1.27, 6, 0.36], [0.46, 1.28, 1, 0.36], [1.62, 1.3, 0, 0.36], [-0.5, 2.48, 0, 0.4], [0.34, 2.5, 2, 0.36]];
    for (const [x, y, k, w] of at) { const r = b.rand(-0.09, 0.09); b.paint(x, y, 0.02 + b.rand(0, 0.008), w, w * 0.72, drawing(b, k), { px: 285, rotZ: r }); b.box(x, y + w * 0.31, 0.03, 0.012, 0.012, 0.008, '#a8261e', { solid: false }); }
    // drawn straight on the wall, at the height of a small child
    b.paint(-0.2, 0.62, 0.075, 1.5, 0.5, (c, w, h) => { c.strokeStyle = '#d6d0bd'; c.lineWidth = 2.2; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = w * (0.1 + i * 0.12), s = h * (i % 3 ? 0.55 : 0.85); c.beginPath(); c.arc(x, h - s, h * 0.09, 0, 7); c.moveTo(x, h - s + h * 0.09); c.lineTo(x, h * 0.72); c.lineTo(x - 5, h * 0.96); c.moveTo(x, h * 0.72); c.lineTo(x + 5, h * 0.96); c.moveTo(x - 9, h * 0.62); c.lineTo(x + 9, h * 0.62); c.stroke(); } c.beginPath(); c.moveTo(w * 0.93, h * 0.2); c.lineTo(w * 0.93, h * 0.9); c.stroke(); }, { px: 130 });
    // low shelf with toys, jars of light
    b.box(0, 0.28, 0.22, 2.6, 0.035, 0.34, OAK2, { grain: 'wood', bevel: 0.01, solid: false }); for (const s of [-1.2, 0, 1.2]) b.box(s, 0, 0.22, 0.04, 0.28, 0.3, OAK, { solid: false }); b.wall(-1.35, 0, 1.35, 0.42);
    for (const x of [-1.0, 0.95]) { b.cyl(x, 0.315, 0.22, 0.045, 0.12, '#ffdca8', { glow: 0.1, sides: 10, solid: false }); flame(b, x, 0.36, 0.22); } b.light({ at: [-0.95, 0.85, 0.75], color: AMBER, power: 1.5, range: 4.5 }); b.light({ at: [0.95, 0.85, 0.75], color: AMBER, power: 1.3, range: 4.5 });
    // bear, blocks, books, paper boat
    b.sphere(-0.45, 0.42, 0.22, 0.095, '#7a5535', { detail: 12, grain: 'fabric' }); b.sphere(-0.45, 0.56, 0.23, 0.07, '#7a5535', { detail: 12, grain: 'fabric' }); for (const s of [-1, 1]) { b.sphere(-0.45 + s * 0.05, 0.615, 0.22, 0.026, '#6a482c', { detail: 8 }); b.sphere(-0.45 + s * 0.09, 0.44, 0.28, 0.035, '#6a482c', { detail: 8 }); b.sphere(-0.45 + s * 0.055, 0.345, 0.32, 0.04, '#6a482c', { detail: 8 }); b.sphere(-0.45 + s * 0.022, 0.575, 0.293, 0.008, '#0c0a09', { detail: 6 }); }
    for (let i = 0; i < 6; i++) b.box(0.05 + (i % 3) * 0.085, 0.315 + (i > 2 ? 0.075 : 0), 0.24 + b.rand(-0.02, 0.02), 0.07, 0.07, 0.07, CRAYON[i], { bevel: 0.006, solid: false, rotY: b.rand(-0.3, 0.3) }); for (let i = 0; i < 5; i++) b.box(0.52 + i * 0.045, 0.315, 0.2, 0.035, b.rand(0.18, 0.25), 0.18, b.pick(['#5b2523', '#2d4a5a', '#5a5e44', '#8a6236']), { solid: false, rotZ: i === 4 ? -0.18 : 0 });
    for (let i = 0; i < 7; i++) b.cyl(b.rand(-1.1, 1.2), 0.004, b.rand(0.6, 1.1), 0.006, 0.075, CRAYON[i], { rotZ: PI / 2, rotY: b.rand(0, 3), sides: 5, solid: false }); b.paint(0.35, 0.02, 0.9, 0.42, 0.3, drawing(b, 0), { rotX: -PI / 2, rotZ: 0.5, px: 220 }); b.paint(-0.5, 0.021, 1.05, 0.38, 0.27, drawing(b, 2), { rotX: -PI / 2, rotZ: -0.4, px: 200 });
  });
}

function cellar(b: SetBuilder): void {
  b.at(3.7, 0, -6, 0, () => {
    b.box(0, 0, 0.06, 1.62, 2.52, 0.14, '#6f675a', { grain: 'stone', scale: 0.9, solid: false }); b.box(0, 0.0, 0.1, 1.24, 2.28, 0.1, '#080606', { solid: false });
    b.box(0, 0.045, 0.15, 1.18, 2.18, 0.075, '#46301f', { grain: 'wood', finish: 'satin', bevel: 0.012, solid: false, rotY: 0 }); for (const x of [-0.39, -0.13, 0.13, 0.39]) b.box(x + 0.13, 0.05, 0.189, 0.008, 2.16, 0.004, '#150d08', { solid: false });
    for (const y of [0.36, 1.12, 1.88]) { b.box(-0.06, y, 0.195, 1.04, 0.085, 0.014, '#1f2123', { finish: 'metal', solid: false }); b.cyl(-0.6, y - 0.03, 0.2, 0.026, 0.15, '#1f2123', { finish: 'metal', sides: 8, solid: false }); for (const x of [-0.45, -0.1, 0.25]) b.sphere(x, y + 0.042, 0.205, 0.014, '#2b2d2f', { finish: 'metal', detail: 6 }); }
    b.geo(new THREE.TorusGeometry(0.075, 0.013, 6, 16), 0.42, 1.02, 0.225, '#2b2d2f', { finish: 'metal' }); b.box(0.42, 1.08, 0.2, 0.05, 0.08, 0.03, '#2b2d2f', { finish: 'metal', solid: false }); b.box(0, 0.0, 0.17, 1.16, 0.035, 0.03, '#ffab58', { glow: 0.3, solid: false });
    b.paint(0, 1.56, 0.2, 0.86, 0.5, chalk(['CELLAR', '12 ONLY'], { fg: '#d8d3c2' }), { px: 170 }); b.paint(-1.12, 1.62, 0.02, 0.5, 0.66, (c, w, h) => { c.fillStyle = '#d3cab2'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1f18'; c.font = `600 ${h * 0.09}px "Segoe Print", cursive`; ['who goes down', 'if it happens:', 'Lila', 'the twins', 'Mrs. Doyle', 'Ines', 'baby Tom', '...'].forEach((t, i) => c.fillText(t, w * 0.08, h * (0.13 + i * 0.112))); c.strokeStyle = '#7d1c18'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.05, h * 0.55); c.lineTo(w * 0.7, h * 0.53); c.stroke(); }, { px: 260, rotZ: 0.03 });
    b.tube([[1.02, 1.98, 0.02], [1.02, 2.14, 0.2], [1.02, 2.07, 0.28]], 0.012, '#1c1a18', { finish: 'metal' }); lantern(b, 1.02, 1.8, 0.28); b.light({ at: [1.02, 1.9, 0.45], color: AMBER, power: 2.4, range: 7, halo: 0.9 });
    b.box(0, 0, 0.62, 1.5, 0.02, 0.7, '#6f675a', { grain: 'stone', solid: false }); for (let i = 0; i < 3; i++) b.box(1.0 + i * 0.02, i * 0.13, 0.42, 0.44, 0.14, 0.28, '#7a6e55', { grain: 'fabric', bevel: 0.05, solid: false, rotY: b.rand(-0.1, 0.1) });
  });
}

/** What changes when the roof breaks: the closed ceiling and propped beam, or the hole, the fallen beam and the rubble. */
function roof(b: SetBuilder): void {
  const whole = b.mover(() => {
    b.box(3.5, H, -1.5, 4.24, 0.12, 3.84, '#857a62', { grain: 'plaster', skip: 't' }); b.box(3.6, H - 0.38, 0, 0.36, 0.38, 12, OAK_D, { grain: 'wood', finish: 'satin' }); b.box(2.0, H - 0.22, -3.6, 3.0, 0.22, 0.2, OAK_D, { grain: 'wood' }); b.box(5.3, H - 0.22, -3.6, 3.3, 0.22, 0.2, OAK_D, { grain: 'wood' });
    b.paint(2.5, H - 0.012, -1.4, 2.0, 2.6, (c, w, h) => { stain(c, w, h); c.strokeStyle = 'rgba(16,10,6,.85)'; c.lineWidth = 2; for (let k = 0; k < 6; k++) { let x = w * 0.55, y = h * 0.5, a = k * 1.05; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 9; i++) { a += b.rand(-0.5, 0.5); x += Math.cos(a) * w * 0.055; y += Math.sin(a) * w * 0.055; c.lineTo(x, y); } c.stroke(); } }, { rotX: PI / 2, px: 90 });
    // cracked beam, iron straps, and the prop somebody cut from a bed frame
    b.paint(3.6, H - 0.392, -1.0, 0.34, 1.1, (c, w, h) => { c.strokeStyle = '#0a0605'; c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.1, h * 0.4); c.lineTo(w * 0.35, h * 0.47); c.lineTo(w * 0.5, h * 0.42); c.lineTo(w * 0.7, h * 0.56); c.lineTo(w * 0.95, h * 0.52); c.stroke(); }, { rotX: PI / 2, px: 120 });
    b.box(3.6, 0.05, -1.0, 0.16, H - 0.48, 0.16, '#6f5c45', { grain: 'wood', scale: 1.8 }); b.box(3.6, H - 0.45, -1.0, 0.3, 0.07, 1.5, '#5f4c38', { grain: 'wood', scale: 1.8 }); b.box(3.6, 0, -1.0, 0.55, 0.055, 0.55, '#58422f', { grain: 'wood' }); b.box(3.6, 2.62, -0.62, 0.075, 1.1, 0.09, '#6a553e', { grain: 'wood', scale: 1.8, rotX: 0.66 }); b.box(3.6, 2.62, -1.38, 0.075, 1.1, 0.09, '#6a553e', { grain: 'wood', scale: 1.8, rotX: -0.66 });
    for (const y of [0.7, 1.5, 2.35]) b.tube([[3.51, y, -1.09], [3.69, y + 0.02, -1.09], [3.69, y + 0.04, -0.91], [3.51, y + 0.02, -0.91], [3.51, y, -1.09]], 0.014, '#9b875c', { sides: 5 }); b.paint(3.6, 1.72, -0.908, 0.15, 0.42, (c, w, h) => { c.fillStyle = '#c9402c'; c.font = `700 ${h * 0.2}px sans-serif`; c.textAlign = 'center'; ['DO', 'NOT', 'TOUCH'].forEach((t, i) => c.fillText(t, w / 2, h * (0.25 + i * 0.28), w)); }, { px: 260 });
    for (let i = 0; i < 9; i++) { const a = (i % 5) * 1.26 + (i > 4 ? 0.6 : 0); b.box(3.6 + Math.cos(a) * 0.4, i > 4 ? 0.13 : 0, -1.0 + Math.sin(a) * 0.4, 0.44, 0.14, 0.25, i % 2 ? '#7a6e55' : '#6e634c', { grain: 'fabric', bevel: 0.05, rotY: -a + PI / 2 }); }
  });
  const broken = b.mover(() => {
    // the beam came down at one end
    b.box(3.6, H - 0.38, 3.35, 0.36, 0.38, 5.3, OAK_D, { grain: 'wood', finish: 'satin' }); b.box(3.6, H - 0.38, -4.95, 0.36, 0.38, 2.1, OAK_D, { grain: 'wood' });
    b.at(3.72, 0, -1.1, 0.16, () => { b.box(0, 1.42, -0.55, 0.36, 0.38, 4.6, OAK_D, { grain: 'wood', finish: 'satin', rotX: 0.62 }); for (let i = 0; i < 7; i++) b.box(b.rand(-0.15, 0.15), 0.1 + b.rand(0, 0.25), 1.35 + b.rand(0, 0.35), 0.05, 0.07, b.rand(0.3, 0.7), '#9a7a55', { rotX: 0.62 + b.rand(-0.2, 0.2), rotY: b.rand(-0.2, 0.2) }); });
    // edge of the hole: laths, joists, torn plaster
    for (let i = 0; i < 26; i++) { const e = i % 4, u = b.rand(-0.5, 0.5), len = b.rand(0.25, 0.9), x = e === 0 ? 1.4 : e === 1 ? 5.6 : 3.5 + u * 4.1, z = e === 2 ? -3.4 : e === 3 ? 0.4 : -1.5 + u * 3.7, inX = e === 0 ? 1 : e === 1 ? -1 : 0, inZ = e === 2 ? 1 : e === 3 ? -1 : 0; b.box(x + inX * len * 0.4, H + b.rand(-0.1, 0.12), z + inZ * len * 0.4, inX ? len : b.rand(0.04, 0.12), 0.03, inZ ? len : b.rand(0.04, 0.12), b.pick(['#8a7354', '#6d5137', '#a0927a']), { rotZ: inX * -b.rand(0, 0.7), rotX: inZ * b.rand(0, 0.7), grain: 'wood' }); }
    for (const z of [-3.0, -2.1, -0.9, 0.0]) { b.box(1.75 + b.rand(0, 0.3), H + 0.14, z, 1.0 + b.rand(0, 0.7), 0.17, 0.09, '#5c4430', { grain: 'wood', rotZ: -b.rand(0.02, 0.2) }); b.box(5.3 - b.rand(0, 0.2), H + 0.14, z + 0.1, 0.8 + b.rand(0, 0.6), 0.17, 0.09, '#5c4430', { grain: 'wood', rotZ: b.rand(0.02, 0.22) }); }
    for (let i = 0; i < 5; i++) b.box(0.6 + i * 1.4, 5.75 + (i % 2) * 0.1, -1.9, 0.09, 0.16, 5, '#3b2c20', { grain: 'wood', rotX: 0.5 }); for (let i = 0; i < 4; i++) b.box(4.9 + b.rand(-0.2, 0.9), 5.2 + i * 0.35, -3.4 + i * 0.4, 3.4, 0.05, 0.34, '#4d5256', { rotX: 0.5, rotZ: b.rand(-0.1, 0.1) });
    // rubble
    const heap = b.q === 'low' ? 34 : 88; for (let i = 0; i < heap; i++) { const a = b.rand(0, 6.28), r = Math.sqrt(b.rand()) * 1.9, s = b.rand(0.05, 0.3) * (1.25 - r * 0.38), x = 3.5 + Math.cos(a) * r * 1.05, z = -0.7 + Math.sin(a) * r * 0.85, y = Math.max(0, 0.42 - r * 0.34) * b.rand(0.2, 1); b.box(x, y - 0.01, z, s * b.rand(0.8, 1.9), s * 0.6, s * b.rand(0.7, 1.4), b.pick(['#b3a88f', '#a59a80', '#8d8470', '#6b4c33', '#7a6a55', '#4d5256']), { rotX: b.rand(-0.5, 0.5), rotY: b.rand(0, 3), rotZ: b.rand(-0.5, 0.5), grain: 'plaster' }); }
    for (let i = 0; i < 10; i++) b.box(3.5 + b.rand(-1.6, 1.6), 0.03 + b.rand(0, 0.25), -0.7 + b.rand(-1.3, 1.3), b.rand(0.7, 1.7), 0.035, 0.11, b.pick(['#8a7354', '#6d5137', '#7b6246']), { rotY: b.rand(0, 3), rotZ: b.rand(-0.28, 0.28), grain: 'wood' });
    b.box(2.35, 0.02, -1.6, 0.17, 2.3, 0.17, '#7b6246', { grain: 'wood', rotZ: 1.42, rotY: 0.5 }); chair(b, 2.1, 0.35, 2.2); b.box(2.5, 0.02, 0.6, 0.95, 0.05, 0.8, '#b3a88f', { grain: 'plaster', rotX: 0.25, rotY: 0.4 });
    b.paint(3.3, 0.024, -0.6, 5.4, 4.6, (c, w, h) => { for (let i = 0; i < 260; i++) { const a = b.rand(0, 6.28), r = b.rand() ** 0.6; c.fillStyle = `rgba(${190 + b.rand(0, 30)},${180 + b.rand(0, 25)},${155 + b.rand(0, 25)},${(1 - r) * 0.5 + 0.04})`; c.beginPath(); c.arc(w / 2 + Math.cos(a) * r * w * 0.48, h / 2 + Math.sin(a) * r * h * 0.48, b.rand(2, 15) * (1.2 - r), 0, 7); c.fill(); } }, { rotX: -PI / 2, px: 62 });
  });
  b.wall(3.05, -1.5, 4.15, -0.5);
  b.onMood((m) => { whole.visible = m !== 'collapse'; broken.visible = m === 'collapse'; });
}

export default defineSet({
  id: 'oran_hotel', surface: 'wood',
  moods: {
    lamplight: { ch: { main: 1, accent: 1, alarm: 0.42 }, fx: { accent: 'fire' }, ambient: ['#4c4038', '#2a1c12', 0.16], fog: ['#120d0a', 10, 48], exposure: 1.2, dust: 0.7, key: 0.62, grade: { tint: '#fff4e4', contrast: 1.06, saturation: 1.02 }, bloom: 0.42 },
    storm: { ch: { main: 0.58, accent: [0.6, '#ffd8b0'], alarm: 1.15 }, fx: { accent: 'fire', main: 'breathe' }, ambient: ['#3c4a5c', '#1a1715', 0.2], fog: ['#0c1016', 8, 42], exposure: 1.18, dust: 0.9, key: 0.55, grade: { tint: '#e6eeff', contrast: 1.1, saturation: 0.88 }, bloom: 0.35 },
    collapse: { ch: { main: 0.3, accent: 0.45, alarm: [1.9, '#fff0d6'], sun: 1 }, fx: { accent: 'fire' }, ambient: ['#a8adb0', '#5a5148', 0.2], fog: ['#a39a89', 6, 60], exposure: 1.0, dust: 1, key: 1.5, sky: { top: '#a9c4dc', mid: '#dfe8ec', horizon: '#fffdf2', glow: { dir: [0.35, 1, -0.3], color: '#fffbe8', size: 0.16, power: 2.4 } }, grade: { tint: '#fffaf0', contrast: 1.12, saturation: 0.8 }, bloom: 0.75 },
  },
  build(b) {
    b.far = 90; b.probe(-1.6, 1.9, 1.4);
    shell(b); stairs(b); fireplace(b); desk(b); dining(b); piano(b); doorAndCoats(b); sleepers(b); childrensWall(b); cellar(b); roof(b);

    // the chandelier has had no power for days
    const chand = b.mover(() => {
      b.tube([[0, 0, 0], [0, -0.62, 0]], 0.012, BRASS, { finish: 'metal' }); b.sphere(0, -0.7, 0, 0.09, BRASS, { finish: 'metal', detail: 12 }); b.geo(new THREE.TorusGeometry(0.52, 0.016, 6, 28).rotateX(PI / 2), 0, -0.82, 0, BRASS, { finish: 'metal' }); b.geo(new THREE.TorusGeometry(0.28, 0.012, 6, 20).rotateX(PI / 2), 0, -0.98, 0, BRASS, { finish: 'metal' });
      for (let i = 0; i < 8; i++) { const a = i * PI / 4, x = Math.cos(a), z = Math.sin(a); b.tube([[0, -0.7, 0], [x * 0.25, -0.92, z * 0.25], [x * 0.52, -0.82, z * 0.52]], 0.01, BRASS, { finish: 'metal', sides: 5 }); b.cyl(x * 0.52, -0.82, z * 0.52, 0.022, 0.09, '#d4cbb2', { sides: 7 }); b.sphere(x * 0.52, -0.7, z * 0.52, 0.028, '#a9a594', { squash: 1.4, detail: 7, finish: 'gloss' }); if (b.q !== 'low') for (let k = 0; k < 4; k++) b.sphere(x * (0.52 - k * 0.07), -0.9 - k * 0.035, z * (0.52 - k * 0.07), 0.016, '#cfd8da', { detail: 6, finish: 'chrome' }); } b.sphere(0, -1.1, 0, 0.035, '#cfd8da', { detail: 8, finish: 'chrome' });
    }, [-2.0, H, 0.6]);
    // hanging lanterns; their light is part of the main channel
    const hang: { g: THREE.Group; k: number }[] = [];
    for (const [x, z, l, p] of [[-4.75, 2.6, 1.3, 4.2], [2.2, 2.6, 1.25, 3.4], [7.2, -2.3, 1.35, 3.0], [-2.7, -2.0, 1.2, 2.2]]) { hang.push({ g: b.mover(() => { b.tube([[0, 0, 0], [0, -l + 0.26, 0]], 0.007, '#1c1a18', { sides: 4 }); lantern(b, 0, -l, 0); }, [x, H - 0.05, z]), k: x }); b.light({ at: [x, H - l - 0.02, z], color: AMBER, power: p, range: 8.5, halo: 1.3 }); }
    // daylight through the hole. On Medium and High the shadow light does the hard edge, so the calculated part is softer.
    const D: V3 = [-0.36, -1, 0.3]; b.sun(D, '#fffaea', b.q === 'low' ? 5.5 : 2.2); b.light({ at: [2.3, 0.7, -0.2], color: '#fff3da', power: 9, range: 11, ch: 'sun', shadow: false }); b.light({ at: [3.4, 3.7, -1.4], color: '#e6eefc', power: 5, range: 12, ch: 'sun' });
    for (const [x, z, w, p] of [[3.4, -1.6, 2.9, 0.3], [2.3, -2.6, 0.8, 0.32], [4.7, -0.5, 0.6, 0.3], [2.0, -0.6, 0.5, 0.22]]) b.shaft([x, H + 0.5, z], [x + D[0] * 4.5, 0, z + D[2] * 4.5], w, w * 0.8, '#fff8e6', p, 'sun', 1.08);

    // the shadow light: a lamp by night (it swings in the storm), the sun by day
    const A: V3 = [-1.9, 3.75, 3.4], B: V3 = [-3.6, 0.7, -1.4]; b.key(A, B, '#ffd09a', 1, 0.98); let mood = 'lamplight';
    const K = withKey(b, (l, m) => { mood = m; const day = m === 'collapse'; l.color.set(day ? '#fffaf0' : '#ffd09a'); if (day) { l.position.set(3.4 - D[0] * 13, H + 13, -1.5 - D[2] * 13); l.target.position.set(3.4 + D[0] * 4, 0, -1.5 + D[2] * 4); l.angle = 0.27; l.decay = 0; l.distance = 0; l.penumbra = 0.1; l.shadow.camera.far = 30; } else { l.position.set(...A); l.target.position.set(...B); l.angle = 0.98; l.decay = 1.2; l.distance = 16; l.penumbra = 0.7; } });
    b.each((_d, t) => {
      const wind = mood === 'storm' ? 1 : mood === 'collapse' ? 0.35 : 0.12;
      for (const h of hang) { h.g.rotation.z = Math.sin(t * 1.7 + h.k) * 0.13 * wind; h.g.rotation.x = Math.sin(t * 1.3 + h.k * 2) * 0.08 * wind; } chand.rotation.z = Math.sin(t * 1.15) * 0.045 * wind; chand.rotation.x = Math.sin(t * 0.9 + 1) * 0.03 * wind;
      if (mood !== 'storm') return;
      if (K.light) K.light.position.set(A[0] + Math.sin(t * 1.7) * 0.42, A[1], A[2] + Math.sin(t * 1.3 + 0.6) * 0.26);
      // far lightning behind the boards: soft, two pulses every 11 seconds
      const s = t % 11, f = Math.exp(-Math.abs(s - 6) * 7) + 0.7 * Math.exp(-Math.abs(s - 6.55) * 5); if (f > 0.02) { b.u.uCh.value[2].multiplyScalar(1 + f * 2.6); b.u.uChE.value[2] *= 1 + f * 2.6; }
    });

    // people of the shelter
    b.extra('survivor', 9.35, -4.75, 0, 'sleep', 0.2); b.extra('survivor', 8.2, -5.0, 0, 'sleep', 0.2); b.extra('survivor', 9.3, -2.65, 0, 'sleep', 0.2); b.extra('survivor', 8.5, 5.2, PI, 'sit'); b.extra('survivor', -7.3, 2.9, 2.6, 'sit'); b.extra('survivor', -8.7, 4.6, 2.2, 'stand'); b.extra('survivor', 8.9, 2.9, -2.2, 'cower');

    b.walk(-9.3, -3.75, 9.5, 5.4); b.walk(-4.55, -5.55, 9.5, -3.75);
    b.mark('front_desk', [-1.5, 0, -5.0], [-1.5, 0]); b.mark('fireplace', [-8.05, 0, 1.35], [-5.4, -0.6]); b.mark('table_a', [5.6, 0, 2.2], [7.6, 2.2], 0.47); b.mark('table_b', [7.6, 0, 2.2], [5.6, 2.2], 0.47); b.mark('stairs', [-5.9, 0, -3.1], [-3.6, 1.5]); b.mark('door', [-3.2, 0, 4.5], [-3.2, 0]); b.mark('window', [3.4, 0, 4.7], [1.4, 1.2]); b.mark('cellar_door', [3.0, 0, -4.7], [1.2, -1.5]); b.mark('piano', [-0.55, 0, 3.85], [2, 3.85], 0.49); b.mark('corner', [6.5, 0, -3.4], [3.4, 0.6]);
    b.view('wide', [9.1, 1.95, 4.7], [-3.6, 1.25, -2.6], 52); b.view('fireplace', [-4.7, 1.35, 3.5], [-9.6, 1.15, 0.1], 44); b.view('stairs', [-4.0, 1.15, 0.7], [-6.5, 2.0, -7], 52); b.view('table', [4.5, 1.4, 4.4], [7.6, 1.0, 1.0], 44); b.view('cellar', [0.75, 1.5, -2.55], [3.95, 1.25, -6], 44); b.view('drawings', [7.3, 1.35, -0.9], [10, 1.5, 1.05], 46);
    b.spot('guest_book', [-2.3, 1.08, -4.08], [-2.3, -3.1]); b.spot('drawings', [9.95, 1.7, 0.8], [8.8, 0.8]); b.spot('piano', [0.1, 0.8, 3.85], [-0.2, 2.6]); b.spot('medicine_cabinet', [-9.75, 1.6, -2.95], [-8.8, -2.95]); b.spot('cellar_door', [3.7, 1.1, -5.8], [3.7, -4.6]); b.spot('fireplace', [-9.2, 0.6, 0.4], [-8.2, 0.4]); b.spot('locked_box', [1.6, 0.85, -5.6], [1.6, -4.6]); b.spot('radio', [-0.12, 1.25, -4.1], [-0.12, -3.1]); b.spot('beam', [3.6, 1.7, -1.0], [5.0, -1.0]); b.spot('coat_rack', [-5.55, 1.3, 5.35], [-5.3, 4.2]);
  },
});
