// Drawing helpers. One light from the upper left, worn metal, printed labels.
import { seeded } from './kit';

export type G = CanvasRenderingContext2D;
export const C = {
  ink: '#0b0e12', coal: '#14181d', slate: '#242b33', panel: '#3b444e', panelHi: '#56616c', steel: '#7d8790', steelHi: '#aeb6bc',
  bone: '#d9d3c5', white: '#f2ede2', amber: '#dba24a', amberDim: '#8a6630', blue: '#7f9ab2', blueDim: '#3f5366', red: '#c2392b', redDim: '#5c211c', brass: '#a98a4e', copper: '#a8663f',
} as const;
export const MONO = '"B612 Mono", ui-monospace, Consolas, monospace', SANS = '"B612", "Segoe UI", sans-serif', COND = '"Saira Extra Condensed", "Arial Narrow", sans-serif';

export function box(g: G, x: number, y: number, w: number, h: number, r = 0): void { g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
export function disc(g: G, x: number, y: number, r: number): void { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
export function text(g: G, s: string, x: number, y: number, size: number, color: string, o: { font?: string; align?: CanvasTextAlign; weight?: number; space?: number; max?: number } = {}): void {
  g.font = `${o.weight ?? 400} ${size}px ${o.font ?? SANS}`; g.textAlign = o.align ?? 'left'; g.textBaseline = 'middle'; g.fillStyle = color;
  g.letterSpacing = `${o.space ?? 0}px`; g.fillText(s, x, y, o.max); g.letterSpacing = '0px';
}

let noise: HTMLCanvasElement | null = null;
/** Fine dirt over whatever is already drawn in this area. */
export function grain(g: G, x: number, y: number, w: number, h: number, alpha = 0.1): void {
  if (!noise) {
    noise = document.createElement('canvas'); noise.width = noise.height = 160;
    const n = noise.getContext('2d')!, d = n.createImageData(160, 160), r = seeded(7);
    for (let i = 0; i < d.data.length; i += 4) { const v = r() > 0.5 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = r() * 255; }
    n.putImageData(d, 0, 0);
  }
  g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alpha; g.fillStyle = g.createPattern(noise, 'repeat')!; g.fillRect(x, y, w, h); g.restore();
}
export function scratches(g: G, x: number, y: number, w: number, h: number, n: number, seed: number, alpha = 0.16): void {
  const r = seeded(seed); g.save(); box(g, x, y, w, h); g.clip();
  for (let i = 0; i < n; i++) {
    const sx = x + r() * w, sy = y + r() * h, a = (r() - 0.5) * 1.2, l = 8 + r() * 60;
    g.strokeStyle = r() > 0.35 ? `rgba(200,210,218,${alpha * r()})` : `rgba(0,0,0,${alpha * 1.6 * r()})`; g.lineWidth = 0.6 + r();
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); g.stroke();
  }
  g.restore();
}
/** Painted sheet metal, lit from the upper left. */
export function plate(g: G, x: number, y: number, w: number, h: number, r: number, color: string, seed = 1, drop = true): void {
  g.save(); if (drop) { g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 26; g.shadowOffsetY = 12; } g.fillStyle = color; box(g, x, y, w, h, r); g.fill(); g.restore();
  g.save(); box(g, x, y, w, h, r); g.clip();
  const l = g.createRadialGradient(x + w * 0.28, y - h * 0.1, 0, x + w * 0.28, y - h * 0.1, Math.max(w, h) * 1.05);
  l.addColorStop(0, 'rgba(255,244,222,.13)'); l.addColorStop(0.5, 'rgba(0,0,0,.02)'); l.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = l; g.fillRect(x, y, w, h);
  grain(g, x, y, w, h, 0.07); scratches(g, x, y, w, h, Math.round((w * h) / 5200), seed);
  g.restore();
  g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,0,0,.6)'; box(g, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r); g.stroke();
  g.strokeStyle = 'rgba(225,232,238,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + r, y + 2); g.lineTo(x + w - r, y + 2); g.moveTo(x + 2, y + r); g.lineTo(x + 2, y + h - r); g.stroke();
}
/** A hole or window cut into a plate. */
export function recess(g: G, x: number, y: number, w: number, h: number, r: number, color: string): void {
  g.fillStyle = color; box(g, x, y, w, h, r); g.fill();
  g.save(); box(g, x, y, w, h, r); g.clip(); g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 9; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y); g.lineTo(x + w, y); g.stroke(); g.restore();
  g.strokeStyle = 'rgba(215,224,232,.17)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + w, y + r); g.lineTo(x + w, y + h - r); g.moveTo(x + r, y + h); g.lineTo(x + w - r, y + h); g.stroke();
}
export function screw(g: G, x: number, y: number, r: number, a: number, color: string = C.steel): void {
  g.fillStyle = 'rgba(0,0,0,.55)'; disc(g, x + 1, y + 1.6, r + 1.6); g.fill();
  const l = g.createLinearGradient(x - r, y - r, x + r, y + r); l.addColorStop(0, C.steelHi); l.addColorStop(0.35, color); l.addColorStop(1, '#30373e'); g.fillStyle = l; disc(g, x, y, r); g.fill();
  g.strokeStyle = 'rgba(8,10,12,.85)'; g.lineWidth = Math.max(1.4, r * 0.28); g.beginPath(); g.moveTo(x - Math.cos(a) * r * 0.72, y - Math.sin(a) * r * 0.72); g.lineTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72); g.stroke();
}
/** Printed metal strip with text. */
export function tag(g: G, s: string, x: number, y: number, w: number, h: number, o: { bg?: string; fg?: string; size?: number; font?: string; weight?: number; align?: CanvasTextAlign } = {}): void {
  g.fillStyle = o.bg ?? '#1a1f25'; box(g, x, y, w, h, 2); g.fill(); g.strokeStyle = 'rgba(200,210,220,.22)'; g.lineWidth = 1; box(g, x + 0.5, y + 0.5, w - 1, h - 1, 2); g.stroke();
  const al = o.align ?? 'center'; text(g, s, al === 'center' ? x + w / 2 : x + 9, y + h / 2 + 1, o.size ?? 15, o.fg ?? C.bone, { font: o.font ?? MONO, align: al, weight: o.weight, max: w - 14 });
}
/** A dial knob with a pointer line. `a` = 0 points up. */
export function knob(g: G, x: number, y: number, r: number, a: number): void {
  g.fillStyle = 'rgba(0,0,0,.5)'; disc(g, x + 3, y + 7, r + 2); g.fill();
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = '#1b2026'; g.beginPath();
  const n = 26; for (let i = 0; i <= n * 2; i++) { const q = (i / (n * 2)) * Math.PI * 2, d = i % 2 ? r : r * 0.945; g.lineTo(Math.sin(q) * d, -Math.cos(q) * d); } g.closePath(); g.fill();
  g.restore();
  const l = g.createLinearGradient(x - r, y - r, x + r, y + r); l.addColorStop(0, '#59636d'); l.addColorStop(0.45, '#2b323a'); l.addColorStop(1, '#14181c'); g.fillStyle = l; disc(g, x, y, r * 0.8); g.fill();
  g.strokeStyle = 'rgba(220,228,235,.18)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r * 0.8, Math.PI * 0.95, Math.PI * 1.65); g.stroke();
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = C.white; g.fillRect(-2.2, -r * 0.93, 4.4, r * 0.42); g.restore();
}
/** Curved arrow that shows a turning movement. */
export function turnArrow(g: G, x: number, y: number, r: number, from: number, to: number, color: string, w = 3): void {
  g.strokeStyle = g.fillStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r, from, to, to < from); g.stroke();
  const d = to > from ? 1 : -1, tx = x + Math.cos(to) * r, ty = y + Math.sin(to) * r; g.save(); g.translate(tx, ty); g.rotate(to + (d > 0 ? Math.PI / 2 : -Math.PI / 2)); g.beginPath(); g.moveTo(w * 4, 0); g.lineTo(-w, -w * 2.6); g.lineTo(-w, w * 2.6); g.closePath(); g.fill(); g.restore(); g.lineCap = 'butt';
}
export function arrow(g: G, x1: number, y1: number, x2: number, y2: number, color: string, w = 3): void {
  const a = Math.atan2(y2 - y1, x2 - x1); g.strokeStyle = g.fillStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 - Math.cos(a) * w * 3, y2 - Math.sin(a) * w * 3); g.stroke(); g.lineCap = 'butt';
  g.save(); g.translate(x2, y2); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(-w * 4.6, -w * 2.5); g.lineTo(-w * 4.6, w * 2.5); g.closePath(); g.fill(); g.restore();
}
/** Corner marks around the thing that the keyboard has selected. */
export function select(g: G, x: number, y: number, w: number, h: number, color: string = C.amber): void {
  g.strokeStyle = color; g.lineWidth = 2.5; const s = Math.min(12, w / 3, h / 3);
  g.beginPath();
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]] as const) { g.moveTo(cx + dx * s, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + dy * s); }
  g.stroke();
}

export interface HandLook { base: string; hi: string; low: string; sleeve: string; sleeveHi: string }
export const LATEX: HandLook = { base: '#6d8799', hi: '#a3b8c5', low: '#33475a', sleeve: '#2b333c', sleeveHi: '#46525e' };
export const LEATHER: HandLook = { base: '#7b6044', hi: '#a98a63', low: '#3a2c1f', sleeve: '#2a3038', sleeveHi: '#48535f' };
interface Finger { x: number; y: number; a: number; l: number; w: number; bend: number }
/** The back of a gloved right hand, fingers pointing up, wrist at 0,0. `spread` opens the fingers, `curl` shortens them. */
export function hand(g: G, look: HandLook, o: { spread?: number; curl?: number; arm?: number; thumb?: number } = {}): void {
  const sp = o.spread ?? 1, cu = o.curl ?? 0, arm = o.arm ?? 260;
  // forearm with sleeve
  g.fillStyle = look.sleeve; g.beginPath(); g.moveTo(-33, 8); g.lineTo(33, 8); g.quadraticCurveTo(46, arm * 0.5, 56, arm); g.lineTo(-56, arm); g.quadraticCurveTo(-46, arm * 0.5, -33, 8); g.fill();
  g.strokeStyle = look.sleeveHi; g.lineWidth = 3; g.beginPath(); g.moveTo(-31, 12); g.quadraticCurveTo(-43, arm * 0.5, -53, arm); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.beginPath(); for (const [yy, k] of [[34, 6], [66, 10], [108, 8]]) { g.moveTo(-26, yy); g.quadraticCurveTo(4, yy + k * 2, 30, yy - 4); } g.stroke();
  g.fillStyle = look.low; box(g, -34, -6, 68, 20, 7); g.fill(); g.fillStyle = look.base; box(g, -32, -7, 64, 14, 6); g.fill();
  const fs: Finger[] = [
    { x: -26, y: -86, a: -0.2 * sp, l: 58, w: 19, bend: -0.05 }, { x: -9, y: -94, a: -0.05 * sp, l: 68, w: 20, bend: 0 },
    { x: 9, y: -92, a: 0.08 * sp, l: 63, w: 20, bend: 0.03 }, { x: 26, y: -83, a: 0.25 * sp, l: 48, w: 17, bend: 0.06 },
  ];
  const stroke = (f: Finger, w: number, color: string, ox = 0, oy = 0, from = 0, to = 1): void => {
    const l = f.l * (1 - cu * 0.55), k = l * 0.5, x1 = f.x + Math.sin(f.a) * k, y1 = f.y - Math.cos(f.a) * k, x2 = x1 + Math.sin(f.a + f.bend) * k, y2 = y1 - Math.cos(f.a + f.bend) * k;
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
    if (from === 0) g.moveTo(f.x + ox, f.y + oy); else g.moveTo(x1 + ox, y1 + oy); if (from === 0) g.lineTo(x1 + ox, y1 + oy); if (to === 1) g.lineTo(x2 + ox, y2 + oy); g.stroke();
  };
  const thumb: Finger = { x: -34, y: -34, a: -0.85 * (o.thumb ?? 1), l: 58, w: 22, bend: 0.5 };
  stroke(thumb, thumb.w + 5, look.low); stroke(thumb, thumb.w, look.base); stroke(thumb, 4, look.hi, -5, -4, 0.5);
  // palm
  const palm = (): void => { g.beginPath(); g.moveTo(-31, 2); g.bezierCurveTo(-46, -30, -42, -70, -35, -92); g.quadraticCurveTo(0, -112, 35, -88); g.bezierCurveTo(42, -58, 38, -24, 31, 2); g.closePath(); };
  g.lineWidth = 5; g.strokeStyle = look.low; palm(); g.stroke();
  for (const f of fs) stroke(f, f.w + 5, look.low);
  g.fillStyle = look.base; palm(); g.fill();
  for (const f of fs) { stroke(f, f.w, look.base); stroke(f, 4, look.hi, -4.5, 0, 0.5); }
  // tendons, knuckles, seam of light on the thumb side
  g.lineCap = 'round'; g.strokeStyle = look.low; g.globalAlpha = 0.45; g.lineWidth = 3; g.beginPath(); for (const f of fs) { g.moveTo(f.x * 0.92 + 5, f.y + 14); g.lineTo(f.x * 0.5 + 3, -36); } g.stroke(); g.globalAlpha = 1;
  g.fillStyle = look.hi; g.globalAlpha = 0.55; for (const f of fs) { g.beginPath(); g.ellipse(f.x - 2, f.y + 1, 7, 4.5, f.a, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.strokeStyle = look.hi; g.globalAlpha = 0.6; g.lineWidth = 3; g.beginPath(); g.moveTo(-33, -12); g.bezierCurveTo(-41, -36, -38, -66, -33, -84); g.stroke(); g.globalAlpha = 1; g.lineCap = 'butt';
}
/** A picture drawn once and reused every frame. */
export function sprite(w: number, h: number, draw: (g: G) => void, scale = 1.5): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale); const g = c.getContext('2d')!; g.scale(scale, scale); draw(g); return c;
}
/** A flat measuring bar with a printed name. */
export function meter(g: G, name: string, x: number, y: number, w: number, v: number, color: string, mark?: number): void {
  text(g, name, x, y - 14, 17, C.bone, { font: COND, weight: 600, space: 1.2 });
  g.fillStyle = 'rgba(6,8,11,.85)'; g.fillRect(x, y, w, 12); g.fillStyle = color; g.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, v)), 8); g.strokeStyle = 'rgba(217,211,197,.5)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, 11);
  if (mark !== undefined) { g.fillStyle = C.white; g.fillRect(x + w * mark - 1, y - 4, 2, 20); }
}
