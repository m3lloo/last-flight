// Haven Point: the underground atrium. Eight walls, two galleries, a living tree under a lamp and a painted sky.
// It is warm, tidy and kind. The sky is a lie, the counter says "full", and the names on the wall do not fit any more.
import * as THREE from 'three';
import { defineSet, type SetBuilder } from '../kit';
import { block, books, bulkhead, candle, chair, cloth, COND, crate, door, fence, grime, halfCircle, HAND, HAZARD, leaves, limb, litter, mug, onRing, paper, patch, pendant, person, pipes, polar, polyRing, polyWall, Quads, railing, scribble, shelf, slabBlock, streaks, TAU, tube, wallBlock, wheel } from '../props/bunker';

const A = 11, IN = 8.6, G1 = 3.5, G2 = 6.8, TOP = 10.2, N = 8, GARDEN = -3.1;
const CONC = '#8d867a', DADO = '#4c6257', STEEL = '#31373a', DOORS = ['#6d7f74', '#7d5f45', '#5d6f80', '#7a6a4d', '#69575a'];
const side = (b: SetBuilder, i: number, fn: () => void, y = 0, r = A) => onRing(b, (i / N) * TAU, r, fn, y);

function shell(b: SetBuilder): void {
  polyRing(b, N, 0, A, 0, true, '#7b7568', { grain: 'tile', finish: 'satin', scale: 0.62 }, { cell: b.cell });
  polyRing(b, N, 5.55, 5.75, 0.012, true, '#4c6257', { finish: 'satin' }); polyRing(b, N, 5.85, 5.9, 0.012, true, '#a98645', { finish: 'metal' });
  polyWall(b, N, A, 0, 1.25, DADO, { grain: 'plaster', finish: 'satin' }, { skip: [2, 4] }); polyWall(b, N, A - 0.012, 1.25, 1.31, '#b58c46', { finish: 'satin' }, { skip: [2, 4] }); polyWall(b, N, A, 1.31, G1 - 0.3, '#a59b86', { grain: 'concrete' }, { skip: [2, 4] });
  polyWall(b, N, A, G1 - 0.3, TOP, CONC, { grain: 'concrete' }, { only: [4] }); polyWall(b, N, A, G1, TOP, CONC, { grain: 'concrete' }, { skip: [4] }); polyWall(b, N, A, 0, G1 - 0.3, '#7f7869', { grain: 'concrete' }, { only: [4] });
  for (const [y, r1] of [[G1, 1], [G2, 2]] as const) {
    polyRing(b, N, IN, A, y, true, '#6f685c', { grain: 'concrete' }, { skip: [4] }); polyRing(b, N, IN, A, y - 0.3, false, '#8b8475', { grain: 'concrete' }, { skip: [4] });
    polyWall(b, N, IN, y - 0.3, y, '#9a9180', { grain: 'concrete' }, { out: false, skip: [4] }); polyWall(b, N, IN - 0.015, y - 0.12, y - 0.06, r1 === 1 ? '#b58c46' : DADO, { finish: 'satin' }, { skip: [4] });
    // North side: the galleries stop at the lift tower.
    for (const s of [-1, 1]) { const q = new Quads(), x0 = s * 1.72, x1 = s * 3.56, x2 = s * 4.55, c = b.cell * 1.3, up = (yy: number): void => { const p: [number, number, number][] = [[x0, yy, -IN], [x1, yy, -IN], [x2, yy, -A], [x0, yy, -A]]; const [a, d, e, f] = s > 0 ? p : [p[1], p[0], p[3], p[2]]; if (yy === y) q.quad(a, d, e, f, c, [0, 1, 0]); else q.quad(f, e, d, a, c, [0, -1, 0]); }; up(y); up(y - 0.3); q.quad([Math.min(x0, x1), y - 0.3, -IN], [Math.max(x0, x1), y - 0.3, -IN], [Math.max(x0, x1), y, -IN], [Math.min(x0, x1), y, -IN], c); b.geo(q.geo(), 0, 0, 0, '#857e70', { grain: 'concrete' }); railing(b, Math.min(x0, x1), Math.max(x0, x1), y, -IN - 0.06); }
    slabBlock(b, IN + 0.1, A + 0.4, y - 0.28, y - 0.03);
    for (let i = 0; i < N; i++) if (i !== 4) onRing(b, (i / N) * TAU, IN + 0.06, () => railing(b, -3.5, 3.5, y, 0));
  }
  wallBlock(b, A, 0, TOP, { gaps: [[Math.PI / 2, 0.16], [Math.PI, 0.17]] }); block(b, -12, TOP + 0.1, -12, 12, TOP + 0.5, 12);
  polyRing(b, N, 0, A, TOP, false, '#7d776b', { grain: 'concrete' });
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU, [x, z] = polar(a, IN / Math.cos(Math.PI / N) - 0.05); b.cyl(x, 0, z, 0.27, TOP, '#948c7d', { grain: 'concrete', sides: 14, solid: true }); b.cyl(x, 0, z, 0.31, 0.16, '#4b4a45', { sides: 14, solid: false }); b.cyl(x, 2.96, z, 0.38, 0.24, '#8b8475', { sides: 14, solid: false, grain: 'concrete' });
    onRing(b, a, 8.1, () => b.box(0, TOP - 0.55, 0, 0.42, 0.55, 6.4, '#857e70', { grain: 'concrete', solid: false, skip: 't' })); b.cyl(x, 1.25, z, 0.279, 0.06, '#b58c46', { sides: 14, solid: false });
  }
  // The painted sky. The paint is old and comes off in sheets.
  b.paint(0, TOP - 0.62, 0, 10.8, 10.8, (c, w, h) => {
    const r = w / 2; c.beginPath(); c.arc(r, r, r - 1, 0, 7); c.clip(); const g = c.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, '#f3dfae'); g.addColorStop(0.16, '#cfd9c8'); g.addColorStop(0.5, '#86b0bf'); g.addColorStop(1, '#5f8ea6'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const a = b.rand(0, TAU), d = b.rand(0.32, 0.9) * r, x = r + Math.cos(a) * d, y = r + Math.sin(a) * d; for (let k = 0; k < 9; k++) { const px = x + b.rand(-60, 60), py = y + b.rand(-16, 16), s = b.rand(16, 44), q = c.createRadialGradient(px, py, 0, px, py, s); q.addColorStop(0, 'rgba(250,244,228,.3)'); q.addColorStop(1, 'rgba(250,244,228,0)'); c.fillStyle = q; c.fillRect(px - s, py - s, s * 2, s * 2); } }
    for (let i = 0; i < 30; i++) { const a = b.rand(0, TAU), d = Math.sqrt(b.rand(0.2, 1)) * r * 0.97; c.fillStyle = b.pick(['#8b8373', '#7a7365', '#979080']); c.beginPath(); const s = b.rand(4, 34), px = r + Math.cos(a) * d, py = r + Math.sin(a) * d; for (let k = 0; k < 9; k++) { const t = (k / 9) * TAU, q = s * b.rand(0.45, 1); c.lineTo(px + Math.cos(t) * q * 1.4, py + Math.sin(t) * q); } c.fill(); }
    c.strokeStyle = 'rgba(60,54,44,.55)'; for (let i = 0; i < 7; i++) { let x = b.rand(0.1, 0.9) * w, y = b.rand(0.1, 0.9) * h; c.lineWidth = b.rand(0.6, 1.8); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 14; k++) { x += b.rand(-26, 26); y += b.rand(-10, 30); c.lineTo(x, y); } c.stroke(); }
  }, { rotX: Math.PI / 2, px: 58, glow: 0.2, ch: 'sun', finish: 'matte' });
  b.geo(new THREE.TorusGeometry(5.5, 0.16, 8, b.q === 'low' ? 24 : 56).rotateX(Math.PI / 2), 0, TOP - 0.62, 0, '#a89d88', { grain: 'plaster' }); b.geo(new THREE.CylinderGeometry(5.62, 5.62, 0.62, b.q === 'low' ? 24 : 48, 1, true), 0, TOP - 0.31, 0, '#8d8676', { grain: 'plaster' });
  b.sphere(0, TOP - 0.66, 0, 0.62, '#ffeec4', { glow: 0.5, ch: 'sun', squash: 0.16 }); b.light({ at: [0, TOP - 1.1, 0], color: '#ffe1ad', power: 32, range: 15, ch: 'sun', halo: 2.6 });
  for (let i = 0; i < 4; i++) { const [x, z] = polar(((i + 0.5) / 4) * TAU, 4.4); b.light({ at: [x, TOP - 1, z], color: '#bcd6df', power: 5, range: 6, ch: 'sun' }); }
  // Pipes and cable trays under the galleries.
  for (const i of [0, 1, 3, 5, 6, 7]) side(b, i, () => { pipes(b, -4.4, 4.4, 2.86, 0.14, [[0.055, '#7a4a35'], [0.04, '#5d6a68']]); b.box(0, 2.62, 0.09, 8.9, 0.05, 0.16, '#3b403f', { solid: false, finish: 'metal' }); });
}

function lift(b: SetBuilder): void {
  b.at(0, 0, -A, 0, () => {
    const D = 2.6, W = 3.5, c = '#9a9282';
    b.box(-W / 2 + 0.42, 0, D / 2, 0.84, TOP, D, c, { grain: 'concrete', solid: true }); b.box(W / 2 - 0.42, 0, D / 2, 0.84, TOP, D, c, { grain: 'concrete', solid: true }); b.box(0, 2.6, D / 2, W - 1.68, 0.7, D, c, { grain: 'concrete', solid: false, occlude: true });
    // Above the cabin the shaft is open: steel lattice, a hanging weight, a light on every level.
    b.box(0, 3.3, 0.2, W - 1.68, TOP - 3.3, 0.1, '#2a2b2a', { grain: 'concrete', solid: false }); for (const y of [4.2, 5.6, 7.1, 8.6]) { b.box(0, y, D - 0.1, W - 1.68, 0.07, 0.07, STEEL, { finish: 'satin', solid: false }); }
    for (let i = 0; i < 7; i++) { const y = 3.3 + i * 0.97; b.box(0, y + 0.46, D - 0.12, 0.03, 2.05, 0.03, STEEL, { rotZ: 1.08, solid: false }); b.box(0, y + 0.46, D - 0.12, 0.03, 2.05, 0.03, STEEL, { rotZ: -1.08, solid: false }); }
    for (const x of [-0.35, 0.35, 0.1]) b.cyl(x, 2.6, 1.1, 0.014, TOP - 2.6, '#1b1b1b', { solid: false, sides: 5 }); b.box(0.45, 6.2, 0.75, 0.6, 1.5, 0.25, '#55452f', { grain: 'rust', solid: false });
    b.light({ at: [0, 4.4, 1.5], color: '#ffb56a', power: 5, range: 6 }); b.light({ at: [0, 8.2, 1.5], color: '#ffb56a', power: 4, range: 6, ch: 'sun' });
    // Cabin
    b.box(0, 0, 0.3, 1.86, 2.6, 0.1, '#6b4a30', { grain: 'wood', solid: true, finish: 'satin' }); b.box(0, 0.86, 0.38, 1.7, 0.07, 0.07, '#b9a57c', { solid: false, finish: 'metal' }); b.box(0, 1.1, 0.36, 0.9, 1.1, 0.02, '#7e8a8a', { finish: 'chrome', solid: false }); b.box(0, 2.45, 1.4, 1.8, 0.08, 1.9, '#d6cba9', { solid: false, glow: 0.3 });
    b.light({ at: [0, 2.2, 1.3], color: '#ffd091', power: 7, range: 7, halo: 1.2 });
    for (let i = 0; i < 7; i++) { const x = -0.84 + i * 0.09; b.box(x, 0, D - 0.08, 0.018, 2.5, 0.03, '#8d8060', { solid: false, finish: 'metal' }); b.box(x + 0.045, 0.1, D - 0.08, 0.012, 1.2, 0.012, '#8d8060', { solid: false, finish: 'metal', rotZ: 0.07 }); b.box(x + 0.045, 1.3, D - 0.08, 0.012, 1.2, 0.012, '#8d8060', { solid: false, finish: 'metal', rotZ: -0.07 }); } b.wall(-0.95, 0, 0.95, D);
    b.box(0, 0, D + 0.25, 1.9, 0.014, 0.5, '#5a5852', { solid: false, finish: 'metal' });
    b.sign('HAVEN POINT', 0, 2.97, D + 0.012, 1.7, 0.34, { bg: null, fg: '#3b3429', px: 160 }); b.paint(0, 3.52, D + 0.03, 0.7, 0.34, (c, w, h) => halfCircle(c, w / 2, h * 0.68, h * 0.5, '#3b3429'), { px: 120 });
    b.box(1.3, 1.1, D + 0.02, 0.2, 0.42, 0.05, '#8d8060', { finish: 'metal', solid: false, bevel: 0.01 }); b.sphere(1.3, 1.38, D + 0.05, 0.022, '#ffce7a', { glow: 0.9, detail: 8 }); b.sphere(1.3, 1.26, D + 0.05, 0.022, '#3d2a22', { detail: 8 }); b.sign('SURFACE\nBY PERMIT ONLY', 1.3, 1.72, D + 0.012, 0.46, 0.24, { bg: '#7d2a20', fg: '#f0e2c4', px: 200 });
    // The counter. It says full.
    b.box(-1.3, 1.45, D + 0.02, 0.62, 0.62, 0.06, '#15130f', { solid: false, bevel: 0.012 }); b.paint(-1.3, 1.76, D + 0.054, 0.54, 0.54, (c, w, h) => { c.fillStyle = '#0e0c09'; c.fillRect(0, 0, w, h); c.fillStyle = '#b9ab8a'; c.font = `600 ${h * 0.15}px ${COND}`; c.textAlign = 'center'; c.fillText('PEOPLE', w * 0.26, h * 0.2, w * 0.36); c.fillText('PLACES', w * 0.75, h * 0.2, w * 0.36); c.fillStyle = '#ffab3d'; c.font = `700 ${h * 0.42}px ${COND}`; c.fillText('214', w * 0.26, h * 0.62, w * 0.4); c.fillText('214', w * 0.75, h * 0.62, w * 0.4); c.fillStyle = '#e0583a'; c.font = `600 ${h * 0.15}px ${COND}`; c.fillText('NO NEW ENTRIES', w / 2, h * 0.88, w * 0.86); }, { glow: 0.3, px: 260 });
    streaks(b, 0.95, 7, D + 0.014, 1.5, 5, { a: 0.28 }); streaks(b, -1.2, 5, D + 0.014, 0.9, 3, { a: 0.22 });
  });
  b.spot('lift_panel', [1.3, 1.3, -A + 2.65], [1.3, -7.3]);
}

function gate(b: SetBuilder): void {
  side(b, 2, () => {
    for (const s of [-1, 1]) { b.box(s * 3.05, 0, -0.4, 3.1, G1 - 0.3, 0.8, '#8e877a', { grain: 'concrete', solid: true }); b.box(s * 1.42, 0, 0.12, 0.34, 3.0, 0.5, '#5f6564', { finish: 'satin', grain: 'rust', bevel: 0.03, solid: true }); }
    b.box(0, 2.75, -0.4, 3.1, 0.46, 0.8, '#8e877a', { grain: 'concrete', solid: true }); b.box(0, 2.66, 0.12, 3.2, 0.36, 0.5, '#5f6564', { finish: 'satin', grain: 'rust', bevel: 0.03, solid: false });
    // Entrance tunnel behind it: bare, cold, blue.
    b.box(0, -0.02, -4.4, 2.6, 0.03, 7.4, '#54575a', { grain: 'concrete', solid: false }); for (const s of [-1, 1]) b.box(s * 1.4, 0, -4.4, 0.2, 2.75, 7.4, '#6d7276', { grain: 'concrete', solid: true }); b.box(0, 2.7, -4.4, 2.9, 0.2, 7.4, '#565b5e', { grain: 'concrete', solid: false, occlude: true }); b.box(0, 0, -8, 2.8, 2.8, 0.2, '#3a4148', { grain: 'panel', solid: true });
    for (let i = 0; i < 4; i++) { b.box(0, 2.5, -1.4 - i * 1.9, 2.7, 0.22, 0.16, '#454b4e', { solid: false }); for (const s of [-1, 1]) b.box(s * 1.24, 0, -1.4 - i * 1.9, 0.16, 2.6, 0.16, '#454b4e', { solid: false }); }
    b.light({ at: [0, 2.35, -3.2], color: '#7fb0e6', power: 6, range: 8, ch: 'accent', halo: 0.8 }); b.light({ at: [0, 2.35, -6.4], color: '#7fb0e6', power: 5, range: 7, ch: 'accent', halo: 0.8 });
    b.paint(0, 0.014, 0.75, 2.8, 0.5, HAZARD, { rotX: -Math.PI / 2, px: 80 }); b.sign('GATE 1', 0, 2.84, 0.382, 1.1, 0.24, { bg: null, fg: '#e6dcc2', px: 170 });
    b.sign('BEHIND THIS DOOR\nTHERE IS NO DAY AND NO NIGHT.\nPLEASE KEEP IT CLOSED.', -2.55, 1.9, 0.014, 1.15, 0.56, { bg: '#d3c8a8', fg: '#2c2a24', px: 170 });
    b.box(2.35, 1.12, 0.04, 0.26, 0.5, 0.09, '#5b5f5b', { finish: 'satin', bevel: 0.015, solid: false }); b.sphere(2.35, 1.53, 0.09, 0.02, '#ff5a3c', { glow: 0.9, ch: 'accent', detail: 8 }); for (let i = 0; i < 9; i++) b.box(2.29 + (i % 3) * 0.06, 1.18 + Math.floor(i / 3) * 0.055, 0.09, 0.04, 0.035, 0.012, '#cfc7b0', { solid: false });
    bulkhead(b, -2.55, 2.45, 0.02, { ch: 'accent', color: '#ffc27a', power: 4 }); bulkhead(b, 2.35, 2.45, 0.02, { color: '#ffb766', power: 5 });
  });
  const leaf = () => { b.box(0, 0.04, 0, 2.5, 2.62, 0.34, '#6f7a74', { grain: 'rust', finish: 'satin', bevel: 0.05 }); for (const y of [0.45, 1.25, 2.05]) b.box(0, y, 0.19, 2.3, 0.11, 0.07, '#59625d', { finish: 'satin', bevel: 0.015 }); for (const x of [-0.85, 0.85]) b.box(x, 0.15, 0.18, 0.1, 2.4, 0.05, '#59625d', { finish: 'satin', bevel: 0.015 }); wheel(b, 0, 1.36, 0.32, 0.36, '#a5502f', { spokes: 5 }); b.sign('CLOSED', 0, 2.33, 0.18, 0.9, 0.2, { bg: null, fg: '#e8b04a', px: 140 }); };
  const shut = b.mover(() => side(b, 2, () => b.at(0, 0, 0.02, 0, leaf))), open = b.mover(() => side(b, 2, () => b.at(-2.5, 0, 0.62, 0.32, leaf))); b.onMood((m) => { shut.visible = m !== 'empty'; open.visible = m === 'empty'; });
}

/** A resident's door with a lamp, a name plate and a few traces of the people behind it. */
function home(b: SetBuilder, x: number, k: number, lampOn: number, detail: boolean): void {
  b.at(x, 0, 0.02, 0, () => {
    door(b, { color: DOORS[k % 5], number: detail ? undefined : `${k}` }); if (!detail) return;
    b.box(0.78, 1.42, 0.02, 0.34, 0.2, 0.02, '#b59a5c', { finish: 'metal', solid: false, bevel: 0.005 }); const taped = k % 3 === 1; b.paint(0.78, 1.52, 0.044, 0.32, 0.18, (c, w, h) => { c.fillStyle = '#2b2417'; c.textAlign = 'center'; c.font = `600 ${h * 0.4}px ${COND}`; c.fillText(person(b).split(' ')[1].toUpperCase(), w / 2, h * 0.45); c.font = `500 ${h * 0.24}px ${COND}`; c.fillText(`${2 + (k % 4)} PLACES`, w / 2, h * 0.8); if (taped) { c.fillStyle = '#e4ddc6'; c.rotate(-0.05); c.fillRect(w * 0.03, h * 0.2, w * 0.94, h * 0.55); c.fillStyle = '#8a2c20'; c.font = `700 ${h * 0.36}px ${COND}`; c.fillText('RESERVED', w / 2, h * 0.6); } }, { px: 280 });
    b.box(0, 0.004, 0.5, 0.75, 0.018, 0.42, b.pick(['#5b3b2a', '#3e4a44', '#4b4436']), { grain: 'carpet', solid: false }); for (let i = 0; i < 2 + (k % 2); i++) for (const s of [0, 0.11]) b.box(-0.72 - i * 0.28 + s, 0.003, 0.2, 0.085, 0.07, 0.24, b.pick(['#2a2320', '#4d3a28', '#5a2c26', '#33424a']), { bevel: 0.03, solid: false });
    if (k % 2) { b.cyl(0.95, 0, 0.26, 0.13, 0.24, '#8a5236', { r2: 0.17, solid: false, sides: 12 }); leaves(b, 0.95, 0.52, 0.26, [0.24, 0.3, 0.24], 46, 0.085, '#4d6b38'); } if (lampOn) bulkhead(b, 0, 2.42, 0, { ch: lampOn === 1 ? 'main' : 'sun', power: 5 }); else bulkhead(b, 0, 2.42, 0, { dead: true });
  });
}

function residences(b: SetBuilder): void {
  side(b, 3, () => { home(b, -2.5, 1, 1, true); home(b, 0.1, 4, 2, true); home(b, 2.7, 3, 0, true);
    b.box(-1.2, 0, 0.22, 0.5, 0.84, 0.32, '#6e5434', { grain: 'wood', solid: false, bevel: 0.01 }); b.cyl(-1.2, 0.84, 0.22, 0.07, 0.2, '#6a8086', { finish: 'gloss', solid: false, r2: 0.05, sides: 10 }); leaves(b, -1.2, 1.16, 0.22, [0.15, 0.13, 0.15], 22, 0.06, '#c49a56');
    b.paint(1.5, 1.62, 0.014, 0.9, 1.1, (c, w, h) => { c.fillStyle = '#d8d0b6'; c.fillRect(0, 0, w, h); c.fillStyle = '#7d2a20'; c.fillRect(0, 0, w, h * 0.17); c.fillStyle = '#f0e8d0'; c.font = `700 ${h * 0.1}px ${COND}`; c.textAlign = 'center'; c.fillText('HOUSE RULES', w / 2, h * 0.125); c.fillStyle = '#2b2a25'; c.textAlign = 'left'; c.font = `500 ${h * 0.068}px ${COND}`; ['1. Lights out at 21:00.', '2. Water: 4 litres each.', '3. Do not talk about the surface', '    near the children.', '4. Do not knock on closed doors.', '5. Everyone is counted at 06:00', '    and at 20:00.', '6. If a name is gone, do not ask.'].forEach((t, i) => c.fillText(t, w * 0.06, h * (0.28 + i * 0.093))); }, { px: 230, rotZ: 0.012 });
  });
  for (const [y, lv] of [[G1, 1], [G2, 2]] as const) for (const i of [0, 1, 2, 3, 5, 6, 7]) side(b, i, () => { for (const x of [-2.3, 2.3]) b.at(x, 0, 0, 0, () => home(b, 0, lv * 100 + i * 2 + (x > 0 ? 2 : 1), 0, false)); const on = (i + lv) % 3 !== 0; bulkhead(b, 0, 2.15, 0, { ch: (i + lv) % 2 ? 'main' : 'sun', power: 8, range: 8, dead: !on && lv === 2, halo: 0.9 }); streaks(b, b.rand(-1.5, 1.5), 2.4, 0.012, 2.4, 1.6, { a: 0.26, n: 6 }); if (b.rand() > 0.4) { b.box(0.9, 0, 0.3, 0.7, 0.45, 0.4, '#5d4a33', { grain: 'wood', solid: false }); leaves(b, 0.9, 0.62, 0.3, [0.34, 0.2, 0.2], 40, 0.09, '#54703e'); } }, y);
}

function garden(b: SetBuilder): void {
  b.at(0, 0, GARDEN, 0, () => {
    polyWall(b, 8, 2.3, 0, 0.5, '#968d7c', { grain: 'concrete' }, { out: true, cell: 0.6 }); polyRing(b, 8, 1.95, 2.34, 0.52, true, '#8a6238', { grain: 'wood', finish: 'satin' }); polyWall(b, 8, 2.34, 0.46, 0.52, '#6d4c2a', { grain: 'wood' }, { out: true }); polyWall(b, 8, 1.95, 0.3, 0.52, '#6d4c2a', { grain: 'wood' });
    b.terrain(-1.8, -1.8, 1.8, 1.8, 0.2, (x, z) => { const d = Math.hypot(x, z); return d > 1.88 ? 0.36 : 0.4 + 0.16 * Math.max(0, 1 - d / 1.4) + 0.03 * Math.sin(x * 9) * Math.cos(z * 7); }, '#3a2a1c', { grain: 'carpet' });
    b.wall(-2.25, -1.0, 2.25, 1.0); b.wall(-1.0, -2.25, 1.0, 2.25); b.wall(-1.7, -1.65, 1.7, 1.65); block(b, -1.6, 0, GARDEN - 1.6, 1.6, 0.48, GARDEN + 1.6);
    // Ring lamp over the tree
    const y = 5.5; b.geo(new THREE.TorusGeometry(1.55, 0.07, 8, 40).rotateX(Math.PI / 2), 0, y, 0, '#3b3e40', { finish: 'metal' }); b.geo(new THREE.TorusGeometry(1.55, 0.045, 6, 40).rotateX(Math.PI / 2), 0, y - 0.06, 0, '#f3dcff', { glow: 0.42, ch: 'accent' }); for (let i = 0; i < 4; i++) { const [x, z] = polar((i / 4) * TAU + 0.4, 1.55); b.tube([[x, y, z], [x * 0.25, 7.6, z * 0.25], [0, TOP - 0.7, 0]], 0.01, '#1c1b19', { smooth: false, sides: 4 }); b.light({ at: [x * 0.8, y - 0.2, z * 0.8], color: '#e9c2ff', power: 5.6, range: 8.5, ch: 'accent', halo: 0.4 }); }
    b.shaft([0, y - 0.1, 0], [0, 0.6, 0], 3.1, 3.1, '#e2c4ff', 0.05, 'accent', 1.35);
  });
  const alive = b.mover(() => b.at(0, 0, GARDEN, 0, () => {
    tree(b, false);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = b.rand(1.15, 1.72), [x, z] = polar(a, r); if (i % 3 === 0) leaves(b, x, 0.56, z, [0.16, 0.1, 0.16], 22, 0.1, b.pick(['#6d8f4c', '#7f9b4e', '#55793f'])); else if (i % 3 === 1) { b.cyl(x, 0.4, z, 0.008, 0.75, '#8a7350', { solid: false, sides: 5 }); leaves(b, x, 0.82, z, [0.1, 0.3, 0.1], 22, 0.075, '#46693a'); for (let k = 0; k < 3; k++) b.sphere(x + b.rand(-0.09, 0.09), 0.6 + k * 0.14, z + b.rand(-0.09, 0.09), 0.027, b.pick(['#b8432b', '#c86a2c', '#8ea040']), { finish: 'gloss', detail: 7 }); } else leaves(b, x, 0.6, z, [0.2, 0.16, 0.2], 26, 0.07, '#5e7f49'); }
    b.box(1.15, 0.5, 1.0, 0.2, 0.12, 0.02, '#c9bf9f', { rotY: 0.9, rotX: -0.3 }); b.cyl(-1.2, 0.46, 1.25, 0.09, 0.2, '#6d7f74', { finish: 'metal', sides: 10 }); b.tube([[-1.12, 0.6, 1.3], [-0.98, 0.7, 1.4]], 0.014, '#6d7f74');
  }));
  const dead = b.mover(() => b.at(0, 0, GARDEN, 0, () => { tree(b, true); for (let i = 0; i < 20; i++) { const [x, z] = polar((i / 20) * TAU, b.rand(1.1, 1.75)); leaves(b, x, 0.46, z, [0.18, 0.05, 0.18], 14, 0.08, b.pick(['#5a4a2c', '#4a3d28', '#6b5630'])); } for (let i = 0; i < 90; i++) { const [x, z] = polar(b.rand(0, TAU), b.rand(2.4, 4.1)); leaves(b, x, 0.03, z, [0.03, 0.006, 0.03], 1, 0.06, b.pick(['#6b5630', '#5a4628', '#7a5d30'])); } }));
  b.onMood((m) => { alive.visible = m !== 'empty'; dead.visible = m === 'empty'; });
  // Things on the edge: a game nobody finished, a watering can.
  b.paint(1.45, 0.545, GARDEN + 1.72, 0.32, 0.32, (c, w) => { const s = w / 8; for (let i = 0; i < 64; i++) { c.fillStyle = (i + (i >> 3)) % 2 ? '#3d2a1c' : '#cdb98c'; c.fillRect((i % 8) * s, (i >> 3) * s, s, s); } }, { rotX: -Math.PI / 2, rotY: 0.78, px: 160 }); for (let i = 0; i < 9; i++) b.cyl(1.45 + b.rand(-0.13, 0.13), 0.545, GARDEN + 1.72 + b.rand(-0.13, 0.13), 0.013, 0.05, i % 2 ? '#e0d3b0' : '#2a1c14', { r2: 0.007, solid: false, sides: 7 });
  b.spot('garden', [0.2, 0.9, GARDEN + 1.7], [0.6, GARDEN + 3.0], 2.6);
}

/** The atrium tree. Exported because The Meridian has the same tree, dead. */
export function tree(b: SetBuilder, dead: boolean, s = 1): void {
  const bark = dead ? '#57483a' : '#5b4634', L = { grain: 'wood', scale: 1.4 } as const, tips: [number, number, number][] = [];
  limb(b, [[0, 0.3, 0], [0.05 * s, 1.0 * s, 0.04], [-0.06 * s, 1.7 * s, 0], [0.02, 2.2 * s, 0.05]], 0.17 * s, 0.11 * s, bark, L, 9); for (let i = 0; i < 5; i++) { const [x, z] = polar(i * 1.26, 0.45 * s); limb(b, [[x * 0.15, 0.62, z * 0.15], [x * 0.6, 0.52, z * 0.6], [x, 0.4, z]], 0.07 * s, 0.02, bark, L, 6); }
  const grow = (p: [number, number, number], a: number, len: number, r: number, lv: number, up: number) => { const [dx, dz] = polar(a, 1), e: [number, number, number] = [p[0] + dx * len, p[1] + up * len, p[2] + dz * len], m: [number, number, number] = [(p[0] + e[0]) / 2 + b.rand(-0.08, 0.08), (p[1] + e[1]) / 2 + 0.12 * len, (p[2] + e[2]) / 2 + b.rand(-0.08, 0.08)]; limb(b, [p, m, e], r, r * 0.45, bark, L, lv ? 5 : 7); if (lv >= 2) { tips.push(e); return; } const n = lv ? 2 : 3; for (let i = 0; i < n; i++) grow(e, a + (i - (n - 1) / 2) * 0.95 + b.rand(-0.25, 0.25), len * b.rand(0.6, 0.78), r * 0.5, lv + 1, up * b.rand(0.35, 1)); };
  for (let i = 0; i < 6; i++) grow([0, (1.6 + (i % 3) * 0.28) * s, 0.03], i * 1.047 + 0.3, b.rand(0.7, 0.9) * s, 0.07 * s, 0, b.rand(0.55, 1.15));
  if (dead) { for (const t of tips) if (b.rand() > 0.72) leaves(b, t[0], t[1] - 0.05, t[2], [0.14, 0.12, 0.14], 5, 0.07, '#6b5230'); return; }
  tips.forEach((t, i) => leaves(b, t[0], t[1] + 0.04, t[2], [0.42 * s, 0.3 * s, 0.42 * s], b.q === 'high' ? 58 : 44, 0.095, ['#5d7f3f', '#4b6d36', '#74924a', '#3f5f33'][i % 4])); for (const t of tips) if (b.rand() > 0.72) b.sphere(t[0] + b.rand(-0.2, 0.2), t[1] - 0.2, t[2] + b.rand(-0.2, 0.2), 0.042, '#b04a2c', { finish: 'satin', detail: 8 });
}

function council(b: SetBuilder): void {
  const z = 4.4; b.at(0, 0, z, 0, () => {
    b.box(0, 0.001, 0, 7.2, 0.014, 3.6, '#4a302a', { grain: 'carpet', solid: false, scale: 2 }); for (const s of [-1, 1]) { b.box(0, 0.003, s * 1.66, 7.0, 0.016, 0.1, '#8a7350', { grain: 'carpet', solid: false }); b.box(s * 3.42, 0.003, 0, 0.1, 0.016, 3.4, '#8a7350', { grain: 'carpet', solid: false }); }
    for (let i = 0; i < 4; i++) b.box(0, 0.7, -0.465 + i * 0.31, 5.4, 0.05, 0.3, ['#6d5238', '#745a40', '#684d35', '#70563c'][i], { grain: 'wood', finish: 'satin', solid: false, bevel: 0.008, scale: 0.9 }); block(b, -2.7, 0.7, z - 0.6, 2.7, 0.745, z + 0.6); b.wall(-2.7, -0.62, 2.7, 0.62);
    for (const x of [-1.95, 1.95]) { b.box(x, 0, 0, 0.14, 0.7, 0.14, '#5d3f25', { grain: 'wood', solid: false }); b.box(x, 0, 0, 0.16, 0.08, 1.0, '#5d3f25', { grain: 'wood', solid: false }); b.box(x, 0.6, 0, 0.16, 0.1, 1.05, '#5d3f25', { grain: 'wood', solid: false }); } b.box(0, 0.3, 0, 3.9, 0.12, 0.05, '#5d3f25', { grain: 'wood', solid: false });
    const T = 0.752; for (const [x, zz, k] of [[-1.7, -0.36, 0], [-0.1, -0.4, 0], [0.7, 0.38, 0], [1.85, -0.3, 0], [-2.3, 0.22, 0], [1.75, 0.4, 0]] as const) mug(b, x, T, zz, b.pick(['#c9c2b0', '#8a5a3c', '#5f7f86', '#d0b77c']), !!k);
    for (const [x, zz, r] of [[-0.95, -0.38, 0.1], [-0.9, 0.36, 3.0], [0.15, -0.3, -0.2], [0.95, 0.3, 3.3], [1.5, -0.12, 0.5], [-1.75, 0.38, 2.9], [0.4, 0.05, 0.9]]) paper(b, x, T + 0.004, zz, { rotX: -Math.PI / 2, rotY: r }); 
    b.at(-2.35, T, 0, Math.PI / 2, () => { b.box(0, 0, 0.02, 0.26, 0.022, 0.34, '#3f4a42', { bevel: 0.004, solid: false }); b.paint(0, 0.025, 0.02, 0.22, 0.3, (c, w, h) => { c.fillStyle = '#d9d2bd'; c.fillRect(w * 0.12, h * 0.1, w * 0.76, h * 0.34); c.fillStyle = '#222'; c.font = `600 ${h * 0.085}px ${COND}`; c.fillText('ADMISSIONS', w * 0.2, h * 0.24); c.fillText('SEALED LIST', w * 0.2, h * 0.36); halfCircle(c, w / 2, h * 0.78, h * 0.09, '#171a17'); }, { rotX: -Math.PI / 2, px: 260 }); b.cyl(0.24, 0, -0.1, 0.04, 0.05, '#c0a052', { finish: 'metal', r2: 0.012, solid: false, sides: 10 }); });
    b.cyl(0.35, T, -0.12, 0.075, 0.24, '#9fb6ba', { r2: 0.055, finish: 'gloss', solid: false, sides: 12 }); b.box(-0.45, T, 0.02, 0.34, 0.03, 0.2, '#6b4a2c', { grain: 'wood', solid: false }); b.sphere(-0.45, T + 0.07, 0.02, 0.085, '#a8703a', { squash: 0.62, detail: 10 }); b.cyl(1.2, T, 0.02, 0.11, 0.05, '#86603a', { r2: 0.14, solid: false, sides: 14 }); for (let i = 0; i < 4; i++) b.sphere(1.2 + b.rand(-0.06, 0.06), T + 0.06, 0.02 + b.rand(-0.06, 0.06), 0.036, '#a8432c', { finish: 'satin', detail: 8 });
    b.paint(1.05, T + 0.006, -0.1, 0.7, 0.5, (c, w, h) => { c.fillStyle = '#b9b08f'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(70,80,70,.7)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(w * 0.55, h * 0.5, 8 + i * 6, 5 + i * 4.4, 0.4, 0, 7); c.stroke(); } c.strokeStyle = '#8a2c20'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.05, h * 0.85); c.lineTo(w * 0.55, h * 0.5); c.stroke(); }, { rotX: -Math.PI / 2, rotY: 0.2 });
    // Small stand-up name cards. One is turned face down.
    for (const [x, zz, y] of [[-1.35, -0.5, Math.PI], [-0.45, -0.5, Math.PI], [0.45, -0.5, Math.PI], [-1.35, 0.5, 0], [0.45, 0.5, 0], [1.35, 0.5, 0]]) b.at(x, T, zz, y, () => { b.box(0, 0, 0, 0.2, 0.075, 0.012, '#d8d0b6', { rotX: -0.35, solid: false }); b.sign(person(b).split(' ')[1].toUpperCase(), 0, 0.04, 0.0135, 0.17, 0.05, { bg: null, fg: '#2b2a25', rotX: -0.35, px: 220 }); }); b.box(1.38, T, -0.48, 0.2, 0.012, 0.075, '#d8d0b6', { rotY: 0.3, solid: false });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = -1.8 + i * 0.9; if (s > 0 && i === 4) continue; chair(b, x, s * 0.98, s > 0 ? Math.PI : 0, { color: i % 2 ? '#665238' : '#59462f' }); }
    b.at(-3.25, 0, 0, Math.PI / 2, () => { b.box(0, 0.42, 0, 0.56, 0.07, 0.5, '#5a3a24', { grain: 'leather', bevel: 0.025, solid: false }); b.box(0, 0.52, -0.25, 0.56, 0.68, 0.07, '#5a3a24', { grain: 'leather', bevel: 0.025, solid: false, rotX: -0.1 }); for (const s of [-1, 1]) { b.box(s * 0.29, 0.62, -0.02, 0.05, 0.04, 0.44, '#4a3220', { grain: 'wood', bevel: 0.01, solid: false }); for (const q of [-0.2, 0.2]) b.box(s * 0.27, 0, q, 0.045, q > 0 ? 0.62 : 1.2, 0.045, '#4a3220', { grain: 'wood', solid: false }); } });
  });
  pendant(b, -1.7, 2.25, z, TOP - 0.6, { power: 5, range: 9 }); pendant(b, 0, 2.25, z, TOP - 0.6, { power: 5, range: 9, ch: 'sun' }); pendant(b, 1.7, 2.25, z, TOP - 0.6, { power: 5, range: 9 });
  const life = b.mover(() => chair(b, 1.8, z + 0.98, Math.PI)), mess = b.mover(() => { chair(b, 2.35, z + 1.65, 2.2, { tip: true }); mug(b, -0.6, 0.8, z + 0.42, '#8a5a3c', true); b.paint(-0.45, 0.757, z + 0.4, 0.4, 0.22, (c, w, h) => { c.fillStyle = 'rgba(40,22,10,.6)'; c.beginPath(); c.ellipse(w * 0.45, h * 0.5, w * 0.4, h * 0.34, 0.2, 0, 7); c.fill(); }, { rotX: -Math.PI / 2 }); litter(b, 1.2, 0.02, z + 1.6, 4, 1.6, 12); litter(b, 4.5, 0.02, 0.5, 5, 5, 14); litter(b, -4.5, 0.02, 1, 3.5, 5, 9); b.box(5.3, 0, 1.4, 0.62, 0.24, 0.42, '#5a4030', { grain: 'leather', bevel: 0.03, rotY: 0.6 }); b.box(5.75, 0, 1.75, 0.62, 0.05, 0.42, '#5a4030', { grain: 'leather', bevel: 0.02, rotY: 0.6 }); cloth(b, 5.2, 0.32, 1.95, 0.7, 0.5, '#7b8a92', {}, (u, v) => [Math.sin(v * 5) * 0.06, v * 0.5 - 0.28 + Math.sin(u * 6 + v * 4) * 0.03, v * 0.5]); });
  b.onMood((m) => { life.visible = m !== 'empty'; mess.visible = m === 'empty'; });
  b.spot('council_table', [0.5, 0.8, z + 0.4], [1.35, z + 1.7]);
}

function memorial(b: SetBuilder): void {
  side(b, 5, () => {
    b.box(0, 0.62, 0.03, 4.5, 1.98, 0.08, '#24272a', { grain: 'stone', finish: 'satin', solid: false, bevel: 0.015 });
    b.paint(0, 1.61, 0.075, 4.36, 1.86, (c, w, h) => { c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#d6b878'; c.font = `600 ${h * 0.062}px ${COND}`; c.fillText('T H E Y   A R E   N O T   A   N U M B E R', w / 2, h * 0.055); const cols = 14, rows = 32, cw = w / cols, rh = (h * 0.88) / rows; c.textAlign = 'left'; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { c.fillStyle = `rgba(214,206,186,${b.rand(0.55, 0.95)})`; c.font = `400 ${rh * 0.95}px ${COND}`; c.fillText(person(b), i * cw + cw * 0.1, h * 0.12 + (j + 0.5) * rh, cw * 0.84); } }, { px: 205, finish: 'satin' });
    // The stone is full. New names go on the concrete, by hand.
    b.paint(3.3, 1.78, 0.014, 1.75, 1.9, (c, w, h) => { c.fillStyle = 'rgba(238,232,214,.85)'; for (let j = 0; j < 17; j++) { c.font = `400 ${h * b.rand(0.034, 0.05)}px ${HAND}`; const n = person(b); c.save(); c.translate(w * (0.05 + b.rand(0, 0.04)), h * (0.05 + j * 0.056)); c.rotate(b.rand(-0.03, 0.03)); c.fillText(n, 0, 0); if (j < 13) c.fillText(person(b), w * 0.5, b.rand(-4, 4)); c.restore(); } }, { px: 190 });
    b.sign('COUNTED ONCE. REMEMBERED ALWAYS.', 0, 2.74, 0.02, 2.6, 0.14, { bg: null, fg: '#4b4334', px: 170 });
    b.box(0, 0.4, 0.2, 4.2, 0.05, 0.3, '#6e5434', { grain: 'wood', solid: false, bevel: 0.01 }); for (const x of [-1.9, 0, 1.9]) b.box(x, 0, 0.2, 0.06, 0.4, 0.26, '#5a4430', { grain: 'wood', solid: false }); fence(b, -2.2, 0.2, 2.2, 0.2, 0.4);
    for (let i = 0; i < 13; i++) candle(b, -1.95 + i * 0.32 + b.rand(-0.06, 0.06), 0.45, 0.2 + b.rand(-0.06, 0.08), b.rand(0.9, 1.6)); for (const x of [-1.4, 0.1, 1.5]) b.light({ at: [x, 0.72, 0.42], color: '#ff9a48', power: 1.7, range: 3.6 });
    for (let i = 0; i < 5; i++) paper(b, -2 + i * 0.95 + b.rand(-0.1, 0.1), 0.56, 0.16, { w: 0.12, h: 0.16, kind: 'photo', rotX: -0.25, rotY: b.rand(-0.2, 0.2) }); b.box(-0.7, 0.45, 0.25, 0.13, 0.05, 0.08, '#8a3a2c', { solid: false, bevel: 0.02, rotY: 0.4 }); leaves(b, 0.62, 0.53, 0.26, [0.13, 0.06, 0.06], 18, 0.05, '#c7a34e');
    bulkhead(b, -3.35, 2.42, 0.02, { ch: 'accent', color: '#ffbe78', power: 5 }); b.light({ at: [0, 2.75, 1.5], color: '#ffd9a2', power: 6, range: 5, aim: [0, 1.3, 0], angle: 0.9, ch: 'sun' }); b.box(0, 2.78, 1.5, 1.4, 0.06, 0.12, '#2d2f2e', { solid: false, finish: 'metal' });
  });
  const [x, z] = polar((5 / 8) * TAU, A - 0.1), [sx, sz] = polar((5 / 8) * TAU, A - 1.75); b.spot('memorial', [x, 1.5, z], [sx, sz], 2.6);
}

function clinic(b: SetBuilder): void {
  side(b, 6, () => {
    b.box(0, 0, 0.012, 3.9, 2.62, 0.02, '#c8cbbd', { grain: 'tile', finish: 'gloss', scale: 3, solid: false }); for (const s of [-1, 1]) b.at(s * 0.52, 0, 0.02, 0, () => { b.box(0, 0.02, 0.03, 0.99, 2.14, 0.06, '#b9c4b6', { finish: 'satin', solid: false, bevel: 0.01 }); b.box(0, 1.15, 0.062, 0.62, 0.75, 0.012, '#dff0e2', { glow: 0.1, ch: 'accent', solid: false }); b.box(-s * 0.4, 0.9, 0.08, 0.035, 0.4, 0.04, '#9aa09a', { finish: 'chrome', solid: false }); b.box(0, 0.06, 0.064, 0.9, 0.2, 0.01, '#8e948c', { finish: 'metal', solid: false }); });
    b.box(0, 2.17, 0.05, 2.3, 0.12, 0.2, '#5b6660', { solid: false, finish: 'satin' }); for (const s of [-1, 1]) b.box(s * 1.09, 0, 0.05, 0.12, 2.2, 0.2, '#5b6660', { solid: false, finish: 'satin' });
    b.at(0, 2.5, 0.24, 0, () => { b.box(0, -0.13, 0, 0.12, 0.42, 0.1, '#bff0c8', { glow: 0.24, ch: 'accent', solid: false }); b.box(0, 0.02, 0, 0.42, 0.12, 0.1, '#bff0c8', { glow: 0.24, ch: 'accent', solid: false }); }); b.sign('CLINIC', 0.95, 2.45, 0.06, 0.8, 0.22, { bg: '#2f4a3c', fg: '#e4ead9', px: 150 });
    b.light({ at: [0, 1.6, 0.5], color: '#cfeed6', power: 2.6, range: 5, ch: 'accent' }); b.light({ at: [0, 2.55, 0.6], color: '#b5efc3', power: 1.8, range: 4, ch: 'accent', halo: 0.6 });
    b.at(-2.95, 0, 0.42, 0, () => { b.box(0, 0.42, 0, 1.5, 0.05, 0.42, '#7a5a38', { grain: 'wood', bevel: 0.01, solid: false }); for (const x of [-0.6, 0.6]) b.box(x, 0, 0, 0.06, 0.42, 0.36, STEEL, { solid: false, finish: 'metal' }); b.wall(-0.75, -0.2, 0.75, 0.2); b.box(0.35, 0.47, 0.02, 0.34, 0.09, 0.26, '#8fa39a', { grain: 'fabric', bevel: 0.03, solid: false }); });
    b.at(2.9, 0, 0.5, 0, () => { b.box(0, 0.62, 0, 1.75, 0.08, 0.56, '#7f9088', { grain: 'fabric', bevel: 0.03, solid: false }); b.box(-0.68, 0.7, 0, 0.36, 0.09, 0.46, '#d0cfc0', { grain: 'fabric', bevel: 0.04, solid: false }); for (const x of [-0.8, 0.8]) for (const z of [-0.24, 0.24]) { b.box(x, 0.1, z, 0.03, 0.52, 0.03, '#a0a5a0', { finish: 'metal', solid: false }); b.sphere(x, 0.06, z, 0.055, '#1d1d1d', { detail: 8 }); } b.wall(-0.9, -0.3, 0.9, 0.3); });
    b.paint(1.72, 1.5, 0.04, 0.6, 0.84, (c, w, h) => { c.fillStyle = '#e2dcc6'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f4a3c'; c.font = `700 ${h * 0.1}px ${COND}`; c.fillText('SKIN CHECK', w * 0.08, h * 0.13); c.font = `500 ${h * 0.062}px ${COND}`; ['White marks?', 'Numb fingers?', 'Dreams about the sun?', '', 'Tell the nurse today.', 'You will not be punished.'].forEach((t, i) => c.fillText(t, w * 0.08, h * (0.27 + i * 0.1))); grime(c, b, w, h, 4, '90,70,40', 0.14); }, { px: 190 });
  });
  b.spot('clinic_door', [-A + 0.1, 1.2, 0], [-A + 1.6, 0]);
}

function childrensCorner(b: SetBuilder): void {
  side(b, 7, () => {
    b.paint(0.2, 0.012, 1.7, 3.4, 2.1, (c, w, h) => { const cs = ['#a85a3c', '#c39a4a', '#5f7f6a', '#5a7286']; for (let i = 0; i < 28; i++) { c.fillStyle = cs[(i + (i / 7 | 0)) % 4]; const s = w / 7; c.fillRect((i % 7) * s + 2, Math.floor(i / 7) * (h / 4) + 2, s - 4, h / 4 - 4); } grime(c, b, w, h, 12, '30,24,18', 0.14); }, { rotX: -Math.PI / 2, px: 60 });
    b.at(0.7, 0, 1.6, 0.2, () => { b.cyl(0, 0.4, 0, 0.42, 0.035, '#b0803f', { solid: false, grain: 'wood', sides: 22 }); for (let i = 0; i < 3; i++) { const [x, z] = polar(i * 2.09, 0.28); b.cyl(x, 0, z, 0.022, 0.4, '#7a5a38', { solid: false, sides: 6 }); } for (let i = 0; i < 3; i++) paper(b, b.rand(-0.22, 0.22), 0.438 + i * 0.002, b.rand(-0.2, 0.2), { rotX: -Math.PI / 2, rotY: b.rand(0, 6), kind: 'note' }); for (const [a, c] of [[0.8, '#a8432c'], [2.9, '#4f7180'], [4.9, '#c39a4a']] as const) { const [x, z] = polar(a, 0.72); b.cyl(x, 0, z, 0.13, 0.26, c, { solid: false, sides: 12, r2: 0.15 }); } fence(b, -0.3, 0, 0.3, 0, 0.5); });
    // Drawings. Every sun is crossed out in black.
    for (let i = 0; i < 13; i++) b.paint(-1.75 + (i % 7) * 0.56 + b.rand(-0.05, 0.05), 1.75 + (i > 6 ? 0.5 : 0) + b.rand(-0.05, 0.05), 0.014, 0.42, 0.32, (c, w, h) => { c.fillStyle = b.pick(['#e6e0cd', '#ddd3b4', '#d8dcd2']); c.fillRect(0, 0, w, h); c.lineWidth = 2; c.strokeStyle = '#5a7a4a'; c.beginPath(); c.moveTo(0, h * 0.85); c.lineTo(w, h * 0.82); c.stroke(); const cs = ['#a8432c', '#3f6480', '#5a4632']; for (let k = 0; k < 2 + (i % 3); k++) { const x = w * (0.2 + k * 0.17); c.strokeStyle = cs[k % 3]; c.beginPath(); c.arc(x, h * 0.55, 4, 0, 7); c.moveTo(x, h * 0.62); c.lineTo(x, h * 0.78); c.lineTo(x - 4, h * 0.86); c.moveTo(x, h * 0.78); c.lineTo(x + 4, h * 0.86); c.moveTo(x - 6, h * 0.68); c.lineTo(x + 6, h * 0.68); c.stroke(); } const sx = w * 0.8, sy = h * 0.25; c.fillStyle = '#e0b030'; c.beginPath(); c.arc(sx, sy, 6, 0, 7); c.fill(); if (i !== 4) { c.strokeStyle = '#16130f'; c.lineWidth = 1.6; c.beginPath(); for (let k = 0; k < 16; k++) c.lineTo(sx + b.rand(-10, 10), sy + b.rand(-9, 9)); c.stroke(); } }, { px: 150, rotZ: b.rand(-0.06, 0.06) });
    b.at(-2.7, 0, 0.3, 0, () => { b.box(0, 0, 0, 1.5, 0.05, 0.36, '#8a6a3c', { grain: 'wood', solid: false }); for (const x of [-0.74, 0, 0.74]) b.box(x, 0, 0, 0.04, 1.1, 0.36, '#8a6a3c', { grain: 'wood', solid: false }); for (const y of [0.4, 0.75, 1.08]) b.box(0, y, 0, 1.5, 0.035, 0.36, '#8a6a3c', { grain: 'wood', solid: false }); books(b, -0.38, 0.435, 0.02, 0.66); books(b, 0.36, 0.785, 0.02, 0.62); books(b, -0.42, 0.785, 0.02, 0.5); b.box(0.3, 0.06, 0.03, 0.4, 0.2, 0.26, '#a8432c', { bevel: 0.02, solid: false }); b.sphere(0.16, 0.52, 0.04, 0.09, '#c39a4a', { detail: 12 }); fence(b, -0.78, 0, 0.78, 0, 0.35);
      b.sphere(-0.35, 1.24, 0.02, 0.1, '#8a6040', { grain: 'carpet', detail: 10 }); b.sphere(-0.35, 1.4, 0.03, 0.07, '#8a6040', { grain: 'carpet', detail: 10 }); for (const s of [-1, 1]) { b.sphere(-0.35 + s * 0.05, 1.46, 0.02, 0.026, '#7a5236', { detail: 7 }); b.sphere(-0.35 + s * 0.1, 1.24, 0.07, 0.038, '#7a5236', { detail: 7 }); } });
    // Height marks on the wall. They stop in spring.
    b.paint(2.45, 1.0, 0.014, 0.5, 1.4, (c, w, h) => { c.strokeStyle = '#2f2a22'; c.fillStyle = '#2f2a22'; c.font = `400 ${h * 0.042}px ${HAND}`; ['LEO', 'MIA', 'LEO', 'MIA', 'LEO'].forEach((t, i) => { const y = h * (0.85 - i * 0.12 - (i % 2) * 0.03); c.beginPath(); c.moveTo(w * 0.1, y); c.lineTo(w * 0.45, y); c.stroke(); c.fillText(`${t} ${i + 5}`, w * 0.5, y + 3); }); }, { px: 170 });
    for (let i = 0; i < 9; i++) b.box(-0.9 + b.rand(-0.35, 0.35), 0.015 + (i === 8 ? 0.09 : 0), 1.3 + b.rand(-0.3, 0.3), 0.085, 0.085, 0.085, b.pick(['#a8432c', '#c39a4a', '#4f7180', '#5f7f4a', '#d8cba8']), { rotY: b.rand(0, 2), solid: false, bevel: 0.008 });
    // The toy: a small wooden aircraft.
    b.at(-0.35, 0.03, 2.35, 0.7, () => { b.cyl(0, -0.13, 0, 0.045, 0.34, '#d2b27a', { rotX: Math.PI / 2, r2: 0.03, solid: false, sides: 10, grain: 'wood' }); b.sphere(0, 0.04, 0.17, 0.045, '#a8432c', { detail: 9 }); b.box(0, 0.03, 0.02, 0.46, 0.014, 0.1, '#a8432c', { bevel: 0.005, solid: false }); b.box(0, 0.04, -0.15, 0.17, 0.012, 0.055, '#a8432c', { solid: false }); b.box(0, 0.05, -0.16, 0.012, 0.09, 0.055, '#a8432c', { solid: false }); });
    bulkhead(b, 0.2, 2.5, 0.02, { ch: 'main', color: '#ffc27a', power: 7 }); for (let i = 0; i < 12; i++) b.extrude([[-0.09, 0], [0.09, 0], [0, -0.17]], 0.004, -3.2 + i * 0.56, 2.42 - Math.sin((i / 11) * Math.PI * 3) ** 2 * 0.07, 0.35, ['#a8432c', '#c39a4a', '#5f7f6a', '#5a7286'][i % 4], { solid: false, grain: 'fabric' });
  });
  const at = (x: number, z: number): [number, number] => { const a = (7 / 8) * TAU, y = a + Math.PI, [ox, oz] = polar(a, A); return [ox + Math.cos(y) * x + Math.sin(y) * z, oz - Math.sin(y) * x + Math.cos(y) * z]; };
  const t = at(-0.35, 2.35); b.spot('child_toy', [t[0], 0.1, t[1]], at(-0.1, 3.3));
}

function supplies(b: SetBuilder): void {
  side(b, 0, () => {
    // Hatch
    b.at(-2.3, 0, 0, 0, () => { b.box(0, 0, 0.18, 2.5, 1.0, 0.4, '#6e5434', { grain: 'wood', solid: true }); b.box(0, 1.0, 0.24, 2.6, 0.06, 0.56, '#8a6a42', { grain: 'wood', finish: 'satin', solid: false, bevel: 0.012 }); b.box(0, 1.06, 0.01, 2.2, 1.15, 0.02, '#2a2016', { solid: false }); for (const s of [-1, 1]) b.box(s * 1.18, 1.06, 0.08, 0.14, 1.3, 0.18, '#4b4f4c', { solid: false, finish: 'satin' }); b.box(0, 2.22, 0.12, 2.5, 0.26, 0.26, '#4b4f4c', { solid: false, finish: 'satin', bevel: 0.02 }); for (let i = 0; i < 6; i++) b.box(0, 1.72 + i * 0.085, 0.09, 2.2, 0.075, 0.025, '#767d78', { solid: false, finish: 'satin', bevel: 0.008 });
      for (const y of [1.1, 1.42]) { b.box(0, y - 0.03, 0.06, 2.1, 0.02, 0.1, '#54452e', { solid: false }); for (let i = 0; i < 12; i++) { const x = -0.95 + i * 0.17; if (b.rand() > 0.35) (i % 3 ? b.cyl(x, y - 0.01, 0.07, 0.042, 0.11, b.pick(['#8f8a72', '#7b4a32', '#66726a']), { solid: false, finish: 'satin', sides: 10 }) : b.box(x, y - 0.01, 0.07, 0.11, 0.15, 0.08, b.pick(['#b59a66', '#8d6f49', '#c7bf9f']), { solid: false })); } }
      b.light({ at: [0, 1.62, 0.32], color: '#ffc988', power: 3.2, range: 3.4 }); b.sign('SUPPLIES   07:00 - 07:20', 0, 2.36, 0.256, 2.1, 0.17, { bg: '#2f3a35', fg: '#e6dcc2', px: 150 }); b.box(0.75, 1.06, 0.3, 0.2, 0.16, 0.24, '#5b6660', { finish: 'metal', solid: false, bevel: 0.01 }); b.cyl(0.75, 1.22, 0.3, 0.11, 0.025, '#a9ada6', { finish: 'metal', solid: false, sides: 14 }); for (let i = 0; i < 3; i++) b.box(-0.7, 1.06 + i * 0.05, 0.3, 0.3, 0.05, 0.2, '#c2a874', { solid: false, rotY: b.rand(-0.2, 0.2) }); });
    // Work rota in chalk
    b.box(0.05, 1.05, 0.03, 1.1, 1.3, 0.05, '#5d4a33', { grain: 'wood', solid: false }); b.paint(0.05, 1.7, 0.06, 1.0, 1.2, (c, w, h) => { c.fillStyle = '#26302b'; c.fillRect(0, 0, w, h); grime(c, b, w, h, 14, '190,200,190', 0.07); c.fillStyle = '#dfe2d4'; c.font = `400 ${h * 0.082}px ${HAND}`; c.fillText('today', w * 0.08, h * 0.12); c.font = `400 ${h * 0.06}px ${HAND}`; ['kitchen - Holm, Sato', 'pumps - Ivers', 'garden - children', 'night watch - full', 'water 4 L'].forEach((t, i) => c.fillText(t, w * 0.08, h * (0.25 + i * 0.1))); c.strokeStyle = '#dfe2d4'; c.beginPath(); c.moveTo(w * 0.36, h * 0.33); c.lineTo(w * 0.62, h * 0.33); c.stroke(); c.fillStyle = '#e8b45a'; c.fillText('new people: council 20:00', w * 0.08, h * 0.88); }, { px: 230 });
    // Grow racks
    b.at(2.75, 0, 0.42, 0, () => { const ys = shelf(b, 2.6, 2.4, 0.5, 4, '#5a605e'); for (let k = 0; k < 3; k++) { const y = ys[k]; b.box(0, y, 0, 2.5, 0.12, 0.42, '#cfd3cc', { solid: false, finish: 'satin' }); for (let i = 0; i < 13; i++) leaves(b, -1.15 + i * 0.19, y + 0.2, b.rand(-0.06, 0.06), [0.11, 0.1 + 0.04 * k, 0.16], 16, 0.07, b.pick(['#6d8f4c', '#87a552', '#577c44', '#7a4a58'])); b.box(0, ys[k + 1] - 0.07, 0, 2.4, 0.025, 0.1, '#ffdcff', { glow: 0.8, ch: 'accent', solid: false }); } b.light({ at: [-1, 1.1, 0.45], to: [1, 1.1, 0.45], color: '#f0a8f0', power: 6.5, range: 5.5, ch: 'accent', halo: 1.2 }); b.light({ at: [0, 1.9, 0.6], color: '#f0a8f0', power: 3, range: 4, ch: 'accent' }); b.wall(-1.35, -0.3, 1.35, 0.3); });
    bulkhead(b, 0.05, 2.52, 0.02, { power: 4 });
  });
  b.spot('supply_hatch', [2.3, 1.2, A - 0.3], [2.3, A - 1.3]);
  // Intercom on a column near the table
  const [cx, cz] = polar(((7 + 0.5) / 8) * TAU, IN / Math.cos(Math.PI / N) - 0.05); b.at(cx, 0, cz, Math.PI + 0.39, () => { b.box(0, 1.25, 0.28, 0.22, 0.36, 0.08, '#6b5a36', { finish: 'metal', solid: false, bevel: 0.012 }); for (let i = 0; i < 5; i++) b.box(0, 1.44 + i * 0.026, 0.322, 0.14, 0.01, 0.01, '#1d1810', { solid: false }); b.cyl(0, 1.28, 0.325, 0.026, 0.03, '#8a2c20', { rotX: Math.PI / 2, solid: false, sides: 10 }); b.sphere(0.07, 1.34, 0.325, 0.012, '#9fe08a', { glow: 0.9, ch: 'accent', detail: 7 }); b.tube([[0, 1.6, 0.28], [0, 2.4, 0.285], [0, 3, 0.3]], 0.012, '#2b2a26'); b.sign('CALL', 0, 1.68, 0.29, 0.2, 0.08, { bg: null, fg: '#2f2a22', px: 160 }); const p = b.world(0, 1.4, 0.35), s = b.world(0, 0, 1.15); b.spots.intercom = { pos: p, stand: s, radius: 2.1 }; });
}

function stairs(b: SetBuilder): void {
  const [x, z] = polar(TAU / 8, 7.35); b.at(x, 0, z, TAU / 8 + Math.PI, () => {
    b.cyl(0, 0, 0, 0.09, G1 + 1.1, STEEL, { finish: 'satin', solid: true }); const n = 18; for (let i = 0; i < n; i++) { const a = 2.6 + (i / n) * 5.2; b.at(0, ((i + 1) / n) * G1 - 0.04, 0, a, () => { b.box(0, 0, 0.62, 0.42, 0.045, 1.08, '#5b6260', { finish: 'satin', solid: false, grain: 'panel', scale: 3 }); b.cyl(0.17, 0, 1.12, 0.014, 0.95, STEEL, { solid: false, sides: 5 }); }); }
    const pts: [number, number, number][] = []; for (let i = 0; i <= n; i++) { const a = 2.6 + (i / n) * 5.2 + 0.15; pts.push([Math.sin(a) * 1.13, ((i + 1) / n) * G1 + 0.92, Math.cos(a) * 1.13]); } b.tube(pts, 0.028, '#6e4c2c', { finish: 'satin' }); b.wall(-0.95, -0.95, 0.95, 0.95);
  });
  // Reading corner behind the stairs
  side(b, 1, () => { home(b, 2.9, 7, 2, true); b.at(-1.9, 0, 0.3, 0, () => { b.box(0, 0, 0, 2.2, 2.2, 0.34, '#5f4a30', { grain: 'wood', solid: true }); for (let k = 0; k < 5; k++) { b.box(0, 0.1 + k * 0.42, 0.172, 2.06, 0.36, 0.004, '#241b12', { solid: false }); books(b, 0, 0.11 + k * 0.42, 0.2, 2.0, 0.29, 0.1); } b.sign('TAKE ONE. BRING ONE BACK.', 0, 2.28, 0.14, 1.5, 0.13, { bg: null, fg: '#4b4334', px: 150 }); }); bulkhead(b, 0.6, 2.42, 0.02, { ch: 'sun', power: 5 }); });
}

function laundry(b: SetBuilder): void {
  const life = b.mover(() => {
    const line = (a0: number, a1: number, r: number, y: number, n: number) => { const [ax, az] = polar(a0, r), [bx, bz] = polar(a1, r), L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax); b.at(ax, y, az, yaw, () => { const sag = (u: number) => -Math.sin(u * Math.PI) * 0.3, pts: [number, number, number][] = []; for (let i = 0; i <= 10; i++) pts.push([(i / 10) * L, sag(i / 10), 0]); b.tube(pts, 0.007, '#c9bfa5', { sides: 4 });
      for (let i = 0; i < n; i++) { const u = 0.1 + (0.8 * (i + 0.5)) / n, x = u * L, yy = sag(u) - 0.01, k = Math.floor(b.rand(0, 4)), c = b.pick(['#b9b3a2', '#7d8f97', '#a86c4c', '#c9b98e', '#6b7a68', '#8d5a52', '#d6d0bf']), ph = b.rand(0, 6); const wav = (uu: number, v: number): [number, number, number] => [0, 0, Math.sin(uu * 6 + ph) * 0.05 * v]; if (k === 0) { cloth(b, x, yy, 0, 0.44, 0.62, c, {}, wav); cloth(b, x - 0.3, yy - 0.02, 0, 0.2, 0.3, c, {}, (_u, v) => [-v * 0.12, 0, 0]); cloth(b, x + 0.3, yy - 0.02, 0, 0.2, 0.3, c, {}, (_u, v) => [v * 0.12, 0, 0]); } else if (k === 1) { cloth(b, x - 0.12, yy, 0, 0.2, 0.85, c, {}, wav); cloth(b, x + 0.12, yy, 0, 0.2, 0.85, c, {}, wav); } else if (k === 2) cloth(b, x, yy, 0, 0.9, 1.05, '#cfc8b4', {}, wav); else { cloth(b, x - 0.12, yy, 0, 0.12, 0.24, c, {}, wav); cloth(b, x + 0.08, yy, 0, 0.12, 0.24, c, {}, wav); } } }); };
    line(TAU * 0.565, TAU * 0.81, 8.45, 7.55, 8); line(TAU * 0.20, TAU * 0.425, 8.45, 7.6, 8); line(TAU * 0.68, TAU * 0.94, 8.45, 4.25, 7);
  });
  b.onMood((m) => { life.visible = m !== 'empty'; });
  // Blankets over the rails
  for (const [a, y, c] of [[0.1, G1, '#7d4a3a'], [1.75, G1, '#5f7280'], [5.3, G1, '#8a7a50'], [4.9, G2, '#6b7a68'], [2.2, G2, '#8d5a52']] as const) onRing(b, a, IN + 0.02, () => { cloth(b, 0, y + 1.08, 0.06, 1.0, 0.75, c, {}, (u, v) => [0, 0, 0.02 + Math.sin(u * 8) * 0.025 * v]); });
}

export default defineSet({
  id: 'haven_atrium', surface: 'concrete',
  moods: {
    warm: { ch: { main: 1, accent: 1, sun: 0.85 }, fx: { main: 'steady' }, ambient: ['#b59a78', '#3a2a1c', 0.14], fog: ['#1d1610', 16, 70], exposure: 1.06, key: 0.55, dust: 0.45, bloom: 0.4, grade: { tint: '#fff4e6', contrast: 1.06, saturation: 0.9 } },
    empty: { ch: { main: 0, accent: [0.75, '#e6f0ff'], sun: [0.3, '#b9cbe0'] }, fx: { sun: 'dying' }, ambient: ['#6f8296', '#1b1c20', 0.16], fog: ['#0e1216', 8, 46], exposure: 1.12, key: 0, dust: 1, bloom: 0.45, grade: { tint: '#e8f0ff', contrast: 1.08, saturation: 0.72 } },
    alert: { ch: { main: 0.16, accent: 0.5, sun: 0.1, alarm: 1 }, fx: { alarm: 'pulse', main: 'flicker' }, ambient: ['#6a4a48', '#1a1012', 0.12], fog: ['#160d0c', 12, 55], exposure: 1.12, key: 0.12, dust: 0.5, bloom: 0.5, grade: { contrast: 1.1, saturation: 0.95 } },
  },
  build(b) {
    b.far = 90; b.probe(0, 2.6, 1); b.key([3.6, 8.8, 7.4], [-0.4, 0.8, 3.0], '#ffd9a0', 1, 0.62);
    b.walk(-9.6, -3.9, 9.6, 3.9); b.walk(-3.9, -8.2, 3.9, 9.6); b.walk(-6.9, -6.7, 6.9, 6.7); b.walk(-8.2, -5.2, 8.2, 5.2); b.walk(-5.2, -8, 5.2, 8.2);
    shell(b); lift(b); gate(b); residences(b); garden(b); council(b); memorial(b); clinic(b); childrensCorner(b); supplies(b); stairs(b); laundry(b);
    for (const a of [0.125, 0.375, 0.625, 0.875]) { const [x, z] = polar(a * TAU, 9.1); b.cyl(x, 2.98, z, 0.09, 0.16, '#5a1710', { solid: false, glow: 0.8, ch: 'alarm', sides: 12 }); b.light({ at: [x, 2.85, z], color: '#ff3a20', power: 11, range: 10, ch: 'alarm', halo: 1.5 }); }
    b.light({ at: [0, 7.4, -8.2], color: '#ff3a20', power: 12, range: 12, ch: 'alarm', halo: 2 });
    for (const [x, z, w, d] of [[0, 1.4, 3, 2], [-3.6, -1, 2.4, 3], [4.2, -2, 3, 3], [8.6, 0, 2.6, 2], [0.4, -7.2, 2.4, 1.8], [5.5, 2.5, 2, 3]]) patch(b, x, 0.013, z, w, d, '20,16,12', 0.22);
    crate(b, 7.55, 0, -3.5, 0.8, 0.6, 0.6, '#6a563a', { rotY: 0.5, text: 'BLANKETS 40' }); crate(b, 7.7, 0.6, -3.55, 0.6, 0.4, 0.5, '#5c4a32', { rotY: 0.2 });
    b.at(-7.6, 0, 3.2, 1.2, () => { b.box(0, 0.42, 0, 1.6, 0.05, 0.42, '#7a5a38', { grain: 'wood', bevel: 0.01, solid: false }); for (const x of [-0.65, 0.65]) b.box(x, 0, 0, 0.06, 0.42, 0.36, STEEL, { solid: false }); fence(b, -0.7, 0, 0.7, 0, 0.4); });
    if (b.mood !== 'empty') { b.extra('survivor', -7.6, 3.2, 1.25, 'sit'); b.extra('survivor', 6.2, -5.6, -2.2, 'stand'); b.extra('survivor', 1.4, 9.4, 0.4, 'queue'); b.extra('survivor', 3.2, 9.1, -0.2, 'queue'); b.extra('survivor', 8.95, 3.0, -1.7, 'stand', G1); b.extra('staff', -5.9, 6.9, 2.4, 'stand', G1); b.extra('survivor', 3.2, -8.95, 0.3, 'stand', G2); b.extra('guard', 9.55, 2.35, -1.57, 'stand'); }
    b.mark('council_head', [-3.25, 0, 4.4], [0, 4.4], 0.49); b.mark('council_left', [-0.9, 0, 3.42], [-0.9, 5], 0.465); b.mark('council_right', [-0.9, 0, 5.38], [-0.9, 3], 0.465); b.mark('center', [0.4, 0, 1.3], [-0.6, 4.4]);
    b.mark('lift', [0, 0, -7.0], [1.6, 0]); b.mark('garden', [-3.4, 0, -1.6], [0.4, 1.2]); const r1 = polar(3 / 8 * TAU, A - 1.7), r2 = polar(6 / 8 * TAU, A - 1.9); b.mark('residence', [r1[0] - 1.5, 0, r1[1] - 1.1], [2, 0]); b.mark('clinic_door', [r2[0], 0, r2[1] + 0.2], [0, 1.4]); b.mark('gate', [8.3, 0, 0.5], [2, 1.2]); b.mark('balcony', [-9.15, G1, -1.4], [0, 1.5]);
    b.view('wide', [2.6, 5.5, 8.1], [-1.1, 2.55, -4.2], 62); b.view('council', [3.9, 1.62, 6.7], [-1.4, 1.05, 3.9], 42); b.view('lift', [-3.5, 1.3, -5.0], [0.5, 2.5, -10], 56); b.view('garden', [2.9, 1.1, 0.7], [-0.6, 2.2, GARDEN - 0.6], 52); b.view('balcony', [-9.9, 5.15, 3.9], [-6.2, 4.1, -3.4], 56);
    const hd = polar(3 / 8 * TAU, A), q = (3 / 8) * TAU + Math.PI; b.spot('residence_door', [hd[0] + Math.cos(q) * -2.5, 1.2, hd[1] - Math.sin(q) * -2.5], [hd[0] + Math.cos(q) * -2.5 + Math.sin(q) * 1.3, hd[1] - Math.sin(q) * -2.5 + Math.cos(q) * 1.3]);
    void tube; void scribble;
  },
});
