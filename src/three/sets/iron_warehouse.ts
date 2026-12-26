// Ironhaven warehouse. A maze of pallet racks in red work light, with one warm window at the far end.
// Channels: main = red work lamps, accent = the office and other warm lamps, alarm = big white lamps and beacons, sun = moonlight from the roof and under the dock door.
import { defineSet, type Look, type SetBuilder } from '../kit';
import { bucket, candle, can, carton, cbox, bar, chamfer, cloth, CLOTHES, drum, extinguisher, FONT, hand, jerrycan, ladder, litter, meshStamp, mug, pallet, paperStamps, rod, sheetBody, smudge, stamp, suitcase, torus, tyre, woodCrate } from '../props/ruins';
import { beacon, blinkers, cabinet, floorPaint, forklift, loadKit, mass, palletLoad, pools, RACK, rackRow, rollerDoor, stencil, warnStamp, wireFence, workLamp, type Load, type LoadKit } from '../props/industry';

const PI = Math.PI, H = 7.4, WARM = '#ffbf78', MOON = '#8fb4e6', RED = '#ff5636';
const M: Look = { finish: 'metal' }, S: Look = { finish: 'satin' };

function hall(b: SetBuilder): void {
  const lo = b.q === 'low'; b.box(0, -0.2, 0, 28.4, 0.2, 20.4, '#5a5c5c', { grain: 'concrete', finish: 'satin', solid: false, skip: 'b' });
  // walls: concrete below, profiled steel above
  const wall = (x: number, z: number, yaw: number, len: number) => b.at(x, 0, z, yaw, () => { b.box(0, 0, -0.15, len, 2.3, 0.3, '#5e6161', { grain: 'concrete', solid: true }); b.box(0, 2.3, -0.2, len, H - 2.3, 0.2, '#48535a', { grain: 'panel', scale: 0.7, solid: false, occlude: true }); if (!lo) for (let x2 = -len / 2 + 0.3; x2 < len / 2; x2 += b.q === 'high' ? 0.6 : 1.2) cbox(b, x2, 2.36, -0.08, 0.16, H - 2.4, 0.05, '#48535a', { ...S, r: 0.02 }); b.box(0, 2.26, 0.0, len, 0.1, 0.12, '#363c40', { ...M, solid: false }); b.box(0, 0.75, 0.012, len, 0.3, 0.02, '#6b6338', { grain: 'concrete', solid: false }); });
  wall(0, -10, 0, 28.4); wall(0, 10, PI, 28.4); wall(-14, 0, PI / 2, 20); wall(14, 0, -PI / 2, 20);
  // roof: deck with two bands of skylights, steel frames on columns
  for (const [z, d] of [[-8.6, 3.6], [-0, 8.4], [8.6, 3.6]] as const) b.box(0, H, z, 28.4, 0.15, d, '#343b40', { grain: 'panel', solid: false, occlude: true, skip: 't' });
  for (const z of [-5.5, 5.5]) for (let x = -14; x < 14; x += 5.68) { b.box(x + 2.84, H + 0.04, z, 2.6, 0.05, 2.5, '#5f7fa8', { glow: 0.05, ch: 'sun', solid: false }); b.box(x + 5.2, H, z, 1.5, 0.15, 2.7, '#343b40', { grain: 'panel', solid: false, occlude: true }); b.box(x + 0.55, H, z, 1.5, 0.15, 2.7, '#343b40', { grain: 'panel', solid: false, occlude: true }); }
  for (const x of [-11.4, -5.7, 0, 5.7, 11.4]) {
    const c = '#3d464c', y0 = H - 1.15, y1 = H - 0.12; bar(b, [x, y0, -9.9], [x, y0, 9.9], 0.14, c, M); bar(b, [x, y1, -9.9], [x, y1, 9.9], 0.14, c, M); const n = lo ? 8 : 16; for (let i = 0; i < n; i++) { const z0 = -9.9 + (19.8 * i) / n, z1 = z0 + 19.8 / n; bar(b, [x, i % 2 ? y1 : y0, z0], [x, i % 2 ? y0 : y1, z1], 0.06, c, { ...M, seg: 1 }); }
    for (const z of [-9.82, 9.82]) { bar(b, [x, 0, z], [x, H, z], 0.24, c, { ...M, t2: 0.16 }); cbox(b, x, 0, z, 0.44, 0.03, 0.34, '#2a2f33', M); }
  }
  // services along the walls
  for (const [y, r, c] of [[5.6, 0.07, '#6f2a22'], [5.35, 0.045, '#5d666b']] as const) { rod(b, [-13.8, y, -9.72], [13.8, y, -9.72], r, c, { ...S, grain: 'rust', sides: 8 }); rod(b, [-13.72, y, -9.8], [-13.72, y, 9.8], r, c, { ...S, grain: 'rust', sides: 8 }); }
  for (let x = -12; x < 13; x += 3) { rod(b, [x, 5.6, -9.7], [x, 6.9, -9.7], 0.03, '#6f2a22'); }
  for (let i = 0; i < 6; i++) b.paint(-13.98, 3.4 + (i % 2) * 1.4, -7.5 + i * 3, 1.8, 2.6, (c, w, h) => { for (let k = 0; k < 7; k++) { const x = b.rand(0.1, 0.9) * w, l = b.rand(0.4, 1) * h, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(70,38,22,.6)'); g.addColorStop(1, 'rgba(70,38,22,0)'); c.fillStyle = g; c.fillRect(x, 0, b.rand(2, 7), l); } }, { rotY: PI / 2, px: 30 });
  // floor: worn lines, oil, tyre marks
  const line = (x: number, z: number, w: number, d: number) => floorPaint(b, x, 0.009, z, w, d, (c, W, D) => { c.fillStyle = 'rgba(196,158,52,.7)'; c.fillRect(0, 0, W, D); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < (W + D) * 0.7; i++) { c.globalAlpha = b.rand(0.3, 1); c.fillRect(b.rand(0, W), b.rand(0, D), b.rand(1, 9), b.rand(1, 9)); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }, 26);
  for (const z of [-6.95, -4.1, -2.5, 0.3, 1.9, 4.75]) for (const x of [-5.3, 4.2]) line(x, z, 8, 0.09); for (const x of [-9.75, -0.95, 0.75]) line(x, 0, 0.09, 13); line(11.6, -4.6, 4.6, 0.09); line(8.25, 7.4, 0.09, 4.6);
  const oil = stamp(b, 1.8, 1.8, 40, (c, w, h) => { smudge(c, w, h, '8,8,9', 7, 0.5, () => 0.25 + b.rand() * 0.5); }); for (const [x, z, s] of [[-11, 3, 2.2], [-0.2, -3, 2.6], [10.8, 1.2, 3], [2.4, 6.4, 2.4], [-7, -8, 2], [-12, 7.6, 1.8], [6, 1.1, 1.7]]) oil.put(x, 0.0125, z, s, s, { rotX: -PI / 2, rotY: x });
  const skid = stamp(b, 4, 0.8, 34, (c, w, h) => { c.strokeStyle = 'rgba(10,10,11,.4)'; c.lineWidth = h * 0.16; for (const y of [0.2, 0.75]) { c.beginPath(); c.moveTo(0, h * y); c.quadraticCurveTo(w * 0.6, h * y, w, h * (y - 0.18)); c.stroke(); } }); for (const [x, z, a] of [[-3, 6.6, 0.1], [4, 6.2, 3], [10.6, -1.6, 1.5], [-11.6, -1, 1.6], [-0.2, 1.4, 1.5], [3, -3.3, 0]]) skid.put(x, 0.0145, z, 4, 0.8, { rotX: -PI / 2, rotY: a });
  for (const [t, x, z, y] of [['A', -10.4, -5.5, PI / 2], ['B', -10.4, -1.1, PI / 2], ['C', -10.4, 3.3, PI / 2]] as const) stencil(b, t, x, 0.016, z, 0.8, 0.9, 'rgba(206,170,70,.75)', { rotX: -PI / 2, rotY: y, px: 50 });
}

const POOL: [Load, number][] = [['carton', 1.35], ['wrap', 1.45], ['carton', 1.05], ['crate', 1.15], ['drums', 0.9], ['ibc', 1.05], ['sacks', 0.95], ['parts', 1.05], ['wrap', 1.1], ['carton', 1.3], ['pallets', 1.2]];
function racks(b: SetBuilder, k: LoadKit): void {
  // Goods are thinner the higher you look: they have been eating their stock for days.
  const floor: [Load, number][] = [['carton', 1.55], ['wrap', 1.55], ['drums', 1.55], ['crate', 1.5], ['ibc', 1.5], ['wrap', 1.5], ['carton', 1.5]];
  const fill = (empty: number, low: number[] = [], own?: (bay: number, side: number, slot: number) => [Load, number] | null) => (bay: number, level: number, side: number, slot: number): [Load, number] => { if (!level) { const o = own?.(bay, side, slot); if (o) return o; return low.includes(bay) ? [b.pick(['sacks', 'crate', 'carton'] as const), 0.98] : b.pick(floor); } return b.rand() < empty + level * 0.09 ? [null, 0] : b.pick(POOL); };
  rackRow(b, k, -9.2, -5.5, 3, fill(0.18), { open: [1], name: 'A' }); rackRow(b, k, 1.2, -5.5, 2, fill(0.25), { name: 'A' });
  rackRow(b, k, -9.2, -1.1, 3, fill(0.12, [2]), { low: [2], name: 'B' }); rackRow(b, k, 1.2, -1.1, 3, fill(0.2, [], (bay, side) => (bay === 1 && side < 0 ? ['crate', 0.62] : null)), { open: [2], name: 'B' });
  rackRow(b, k, -9.2, 3.3, 3, fill(0.22, [0]), { low: [0], open: [2], name: 'C' }); rackRow(b, k, 1.2, 3.3, 2, fill(0.3, [1]), { low: [1], name: 'C' });
}

/** What the player came for: a steel ring as wide as a plate, in an open crate in row B. */
function coupling(b: SetBuilder): void {
  b.at(5.1, 0.76, -1.72, 0, () => {
    cloth(b, 0, 0, 0, 0.95, 0.62, '#6a2320', { h: 0.05 }); const L: Look = { finish: 'chrome' }; torus(b, 0, 0.11, 0, 0.17, 0.035, '#b9c0c4', { ...L, rotX: PI / 2, seg: 30, sides: 8 }); b.cyl(0, 0.05, 0, 0.155, 0.17, '#8f979c', { ...M, sides: 24, open: true, solid: false }); b.cyl(0, 0.05, 0, 0.145, 0.02, '#17191b', { sides: 20, solid: false }); torus(b, 0, 0.21, 0, 0.145, 0.018, '#c4a24a', { ...M, rotX: PI / 2, seg: 26, sides: 6 });
    for (const a of [0.4, 2.5, 4.6]) { bar(b, [Math.sin(a) * 0.17, 0.13, Math.cos(a) * 0.17], [Math.sin(a) * 0.29, 0.17, Math.cos(a) * 0.29], 0.035, '#b9c0c4', L); b.sphere(Math.sin(a) * 0.29, 0.17, Math.cos(a) * 0.29, 0.026, '#8d1f1a', { detail: 8, finish: 'gloss' }); }
    b.paint(0.34, 0.06, -0.12, 0.2, 0.12, (c, w, h) => { c.fillStyle = '#d8c98f'; c.fillRect(0, 0, w, h); hand(c, 'WING VALVE', w * 0.06, h * 0.3, h * 0.24, '#20180f', () => b.rand()); hand(c, 'last one!', w * 0.06, h * 0.7, h * 0.26, '#8a1d16', () => b.rand()); }, { rotX: -PI / 2 + 0.3, rotY: PI, px: 260 });
  });
  b.light({ at: [5.1, 1.75, -2.5], color: '#ffd9a0', power: 0.9, range: 3.2, ch: 'accent', halo: 0.35 }); cbox(b, 5.1, 1.8, -2.2, 0.5, 0.04, 0.06, '#ffe9c4', { glow: 0.8, ch: 'accent' });
}

/** The office: warm, small, with everything Ronan writes down. */
function office(b: SetBuilder, k: LoadKit): void {
  const c = '#6f756d', G: Look = { grain: 'plaster', solid: true };
  // south wall with the door gap at x 9.1..10.4 and a window; west wall with a smaller window
  b.box(8.8, 0, -5, 0.6, 3, 0.16, c, G); b.box(12.2, 0, -5, 3.6, 0.95, 0.16, c, G); b.box(12.2, 2.15, -5, 3.6, 0.85, 0.16, c, { ...G, solid: false, occlude: true }); b.box(10.65, 0.95, -5, 0.5, 1.2, 0.16, c, G); b.box(13.75, 0.95, -5, 0.5, 1.2, 0.16, c, G); b.box(9.75, 2.15, -5, 1.3, 0.85, 0.16, c, { ...G, solid: false, occlude: true });
  b.box(8.58, 0, -7.5, 0.16, 1.0, 5, c, G); b.box(8.58, 2.1, -7.5, 0.16, 0.9, 5, c, { ...G, solid: false, occlude: true }); b.box(8.58, 1, -9.2, 0.16, 1.1, 1.6, c, G); b.box(8.58, 1, -5.65, 0.16, 1.1, 1.3, c, G); b.box(11.25, 3, -7.5, 5.5, 0.14, 5.1, '#4a4f4c', { grain: 'panel', solid: false, occlude: true });
  for (const [x, z, w, yaw] of [[12.2, -5, 2.6, 0], [8.58, -7.35, 2.1, PI / 2]] as const) b.at(x, 0, z, yaw, () => { b.glass(0, 0.95, 0, w, 1.2, 0.02, '#d8c79a', { opacity: 0.08, solid: false }); for (const s of [-1, 0, 1]) cbox(b, (s * w) / 2, 0.95, 0, 0.06, 1.2, 0.18, '#383d3b'); for (const y of [0.93, 2.12]) cbox(b, 0, y, 0, w + 0.08, 0.05, 0.22, '#383d3b'); for (let i = 0; i < (yaw ? 4 : 7); i++) cbox(b, 0, 2.08 - i * 0.05, -0.07 * (yaw ? -1 : 1), w * 0.97, 0.012, 0.045, '#a89d7f', { rotX: 0.5 }); });
  for (const s of [9.12, 10.38]) cbox(b, s, 0, -5, 0.08, 2.15, 0.2, '#383d3b'); b.at(9.14, 0, -5.06, 1.75, () => { b.box(0.6, 0.02, 0, 1.18, 2.1, 0.045, '#7b7f72', { ...S, solid: false }); b.sign('OFFICE', 0.6, 1.7, 0.03, 0.5, 0.18, { bg: '#22282b', px: 120 }); }); stencil(b, 'KNOCK. THEN WAIT.', 9.75, 2.5, -4.9, 1.2, 0.26, '#d8cfae', { px: 100, worn: 0.2 });
  b.box(11.25, 0, -7.5, 5.2, 0.012, 4.9, '#4b4136', { grain: 'wood', solid: false }); b.box(11.4, 0.012, -7.2, 2.4, 0.01, 1.8, '#4a2f2a', { grain: 'carpet', solid: false });
  // desk with the ledger, lamp, radio
  b.at(11.4, 0, -8.85, 0, () => {
    b.box(0, 0.7, 0, 1.9, 0.05, 0.85, '#5d432c', { grain: 'wood', finish: 'satin', bevel: 0.015, solid: false }); for (const s of [-0.68, 0.68]) { b.box(s, 0, 0, 0.46, 0.7, 0.74, '#4d5a58', { ...S, solid: true }); if (b.q !== 'low') for (let i = 0; i < 3; i++) { cbox(b, s, 0.05 + i * 0.215, 0.38, 0.42, 0.2, 0.02, '#57655f', S); cbox(b, s, 0.14 + i * 0.215, 0.4, 0.12, 0.02, 0.02, '#a7adb0', M); } }
    b.at(-0.05, 0.752, 0.1, 0.08, () => { cbox(b, 0, 0, 0, 0.62, 0.012, 0.44, '#33201a', { grain: 'leather' }); for (const s of [-1, 1]) { cbox(b, s * 0.15, 0.01, 0, 0.29, 0.024, 0.41, '#d9d0b8', { rotZ: s * -0.05 }); b.paint(s * 0.15, 0.042, 0, 0.27, 0.38, (c2, w, h) => { c2.fillStyle = '#ddd4bc'; c2.fillRect(0, 0, w, h); c2.strokeStyle = 'rgba(60,80,110,.35)'; for (let i = 1; i < 14; i++) { c2.beginPath(); c2.moveTo(0, (i * h) / 14); c2.lineTo(w, (i * h) / 14); c2.stroke(); } c2.strokeStyle = 'rgba(150,40,30,.5)'; c2.beginPath(); c2.moveTo(w * 0.72, 0); c2.lineTo(w * 0.72, h); c2.stroke(); const L = s < 0 ? ['FL 318  2200 l', 'FL 77  3100 l', 'FL 540  1800 l', 'FL 209  2650 l', 'FL 11  900 l', 'cargo  3000 l', 'FL 664  2400 l'] : ['Payment received.', 'HOLD FLIGHT 702.', '', '3A not harmed', '19A alive !!', '', '- V.']; L.forEach((t, i) => hand(c2, t, w * 0.05, h * (0.09 + i * 0.13), h * 0.062, s > 0 && i === 1 ? '#8d1a14' : '#1f2538', () => b.rand())); }, { rotX: -PI / 2, px: 330 }); } }); rod(b, [0.32, 0.77, 0.2], [0.42, 0.77, 0.08], 0.006, '#17191b');
    b.cyl(-0.72, 0.75, -0.12, 0.09, 0.02, '#23372f', { sides: 14, solid: false }); b.tube([[-0.72, 0.76, -0.12], [-0.74, 1.02, -0.16], [-0.6, 1.2, -0.04]], 0.012, '#8e7a45', M); b.lathe([[0.13, 0], [0.12, 0.05], [0.04, 0.11], [0.01, 0.12]], -0.56, 1.12, 0, '#1f4a38', { ...S, sides: 16 }); b.sphere(-0.56, 1.14, 0, 0.035, '#ffe2ae', { glow: 1, ch: 'accent', detail: 8 }); b.light({ at: [-0.56, 1.08, 0.02], color: WARM, power: 2.6, range: 5, ch: 'accent', halo: 0.8 });
    cbox(b, 0.62, 0.75, -0.12, 0.42, 0.2, 0.28, '#2c3231', S); cbox(b, 0.55, 0.8, 0.025, 0.18, 0.09, 0.01, '#ffcf7e', { glow: 0.5, ch: 'accent' }); for (const x of [0.7, 0.78]) b.cyl(x, 0.84, 0.03, 0.022, 0.02, '#11100f', { rotX: PI / 2, sides: 8 }); rod(b, [0.8, 0.95, -0.2], [0.98, 1.6, -0.25], 0.004, '#9aa0a4'); mug(b, 0.3, 0.75, -0.2, '#b9b19a'); b.cyl(-0.3, 0.75, -0.25, 0.05, 0.03, '#6f7579', { sides: 10 });
  });
  b.at(11.5, 0, -9.35, 0, () => { cbox(b, 0, 0.42, 0, 0.5, 0.08, 0.46, '#3d2d26', { grain: 'leather', r: 0.03 }); cbox(b, 0, 0.5, -0.22, 0.48, 0.56, 0.08, '#3d2d26', { grain: 'leather', r: 0.03 }); b.cyl(0, 0.05, 0, 0.03, 0.38, '#5d666b', { ...M, sides: 7, solid: false }); for (let i = 0; i < 5; i++) bar(b, [0, 0.07, 0], [Math.sin(i * 1.26) * 0.26, 0.04, Math.cos(i * 1.26) * 0.26], 0.035, '#2a2f33', { seg: 1 }); });
  // the wall of nine planes, a camp bed, a cupboard, a child's drawing
  b.paint(11.4, 1.72, -9.985, 1.9, 1.15, (c2, w, h) => { c2.fillStyle = '#20302a'; c2.fillRect(0, 0, w, h); c2.strokeStyle = '#6d553a'; c2.lineWidth = h * 0.05; c2.strokeRect(0, 0, w, h); c2.fillStyle = '#d6d4c4'; hand(c2, 'YESTERDAY: 9 PLANES', w * 0.05, h * 0.13, h * 0.1, '#d6d4c4', () => b.rand()); for (let i = 0; i < 9; i++) { const x = w * (0.06 + (i % 3) * 0.31), y = h * (0.33 + Math.floor(i / 3) * 0.16); hand(c2, ['318 gone', '77 gone', '540 gone', '209 gone', '11 ?', 'cargo ?', '664 gone', '92 gone', '415 VALVE'][i], x, y, h * 0.085, i === 8 ? '#e2685a' : '#c3cabb', () => b.rand()); } hand(c2, 'WE ARE 14', w * 0.05, h * 0.85, h * 0.13, '#e8c46a', () => b.rand()); hand(c2, 'fuel left: 3 days', w * 0.52, h * 0.86, h * 0.085, '#c3cabb', () => b.rand()); }, { px: 170 });
  b.at(13.35, 0, -8.4, 0, () => { bar(b, [-0.36, 0.36, -0.95], [-0.36, 0.36, 0.95], 0.035, '#59625a', M); bar(b, [0.36, 0.36, -0.95], [0.36, 0.36, 0.95], 0.035, '#59625a', M); for (const z of [-0.8, 0, 0.8]) for (const s of [-1, 1]) bar(b, [-0.36 * s, 0, z], [0.36 * s, 0.36, z], 0.025, '#59625a', { seg: 1 }); cbox(b, 0, 0.36, 0, 0.72, 0.03, 1.9, '#5a6148', { grain: 'fabric' }); cloth(b, 0, 0.39, 0.3, 0.85, 1.2, '#4b3a35', { h: 0.14 }); cbox(b, 0, 0.39, -0.75, 0.5, 0.1, 0.3, '#b7ae97', { grain: 'fabric', r: 0.04 }); }); b.wall(12.95, -9.5, 13.8, -7.4);
  b.at(9.05, 0, -9.4, PI / 2, () => cabinet(b, 0.9, 1.75, 0.45, '#59645f', { vents: false })); b.paint(13.985, 1.6, -7.6, 0.4, 0.3, (c2, w, h) => { c2.fillStyle = '#ded6c0'; c2.fillRect(0, 0, w, h); c2.strokeStyle = '#2d5fa8'; c2.lineWidth = 2; c2.beginPath(); c2.arc(w * 0.3, h * 0.35, 7, 0, 7); c2.moveTo(w * 0.3, h * 0.48); c2.lineTo(w * 0.3, h * 0.8); c2.stroke(); c2.strokeStyle = '#c23b30'; c2.beginPath(); c2.arc(w * 0.62, h * 0.5, 5, 0, 7); c2.moveTo(w * 0.62, h * 0.6); c2.lineTo(w * 0.62, h * 0.82); c2.stroke(); hand(c2, 'papa', w * 0.55, h * 0.18, h * 0.2, '#2a2a30', () => b.rand()); }, { rotY: -PI / 2, px: 170 });
  b.light({ at: [11.4, 2.7, -7.3], color: WARM, power: 9, range: 13, ch: 'accent', halo: 1.3 }); b.cyl(11.4, 2.75, -7.3, 0.2, 0.12, '#ffdfa8', { r2: 0.12, glow: 0.7, ch: 'accent', sides: 14, solid: false }); b.shaft([12.2, 1.6, -4.95], [12.6, 0.1, -1.4], 2.5, 0.05, WARM, 0.12, 'accent', 1.5); b.light({ at: [12.2, 1.7, -4.7], aim: [12.3, 0, -1.6], angle: 0.9, color: WARM, power: 5, range: 9, ch: 'accent', shadow: false }); b.light({ at: [8.3, 1.7, -7.3], aim: [4.5, 0, -7.8], angle: 0.8, color: WARM, power: 4, range: 8, ch: 'accent', shadow: false });
  for (let i = 0; i < 3; i++) b.at(9.4 + i * 1.15, 3.14, -8.6 + (i % 2) * 1.2, b.rand(-0.2, 0.2), () => palletLoad(b, k, (['carton', 'crate', 'wrap'] as const)[i], 0.8));
}

/** Everything they took from people who landed here, behind wire. */
function cage(b: SetBuilder, k: LoadKit, mesh: ReturnType<typeof meshStamp>): void {
  const h = 2.9; wireFence(b, mesh, 8.6, 5.1, 14, 5.1, h, { step: 1.8, color: '#7c858a' }); wireFence(b, mesh, 8.6, 5.1, 8.6, 6.3, h, { step: 1.2, color: '#7c858a' }); wireFence(b, mesh, 8.6, 7.65, 8.6, 10, h, { step: 1.2, color: '#7c858a' }); bar(b, [8.6, 2.2, 6.3], [8.6, 2.2, 7.65], 0.06, '#7c858a', M);
  b.at(8.62, 0, 7.62, -0.5, () => { for (const y of [0.1, 1.1, 2.1]) rod(b, [0, y, 0], [-1.15, y, 0], 0.025, '#8d969b', M); for (const x of [0, -1.15]) rod(b, [x, 0.1, 0], [x, 2.1, 0], 0.025, '#8d969b', M); for (const s of [0, PI]) mesh.put(-0.575, 1.1, 0, 1.15, 2, { rotY: s, finish: 'metal' }); cbox(b, -1.05, 1.0, 0.03, 0.12, 0.16, 0.05, '#c4a24a', M); });
  b.sign('LOCKED STORE\nRONAN HAS THE KEY', 11.2, 2.35, 5.04, 1.5, 0.5, { rotY: PI, bg: '#d3c9a6', fg: '#231d16', px: 90 });
  // medicine box
  b.at(12.75, 0, 8.7, -0.35, () => { b.box(0, 0, 0, 0.95, 0.5, 0.62, '#6f5c40', { grain: 'wood', solid: true }); b.box(0, 0.5, 0, 0.62, 0.32, 0.42, '#d9dcd6', { ...S, bevel: 0.03, solid: false }); cbox(b, 0, 0.6, 0.214, 0.05, 0.14, 0.01, '#b5241b'); cbox(b, 0, 0.645, 0.214, 0.14, 0.05, 0.01, '#b5241b'); for (const s of [-0.22, 0.22]) cbox(b, s, 0.76, 0.215, 0.05, 0.05, 0.02, '#8d969b', M); bar(b, [-0.1, 0.85, 0], [0.1, 0.85, 0], 0.025, '#22262a'); b.paint(0, 0.56, 0.2145, 0.5, 0.075, (c, w, q) => { hand(c, 'INES. DO NOT TOUCH', 2, q * 0.5, q * 0.72, '#1a1a1e', () => b.rand()); }, { px: 300 }); });
  // luggage from nine planes, sorted and tagged
  for (let i = 0; i < 13; i++) suitcase(b, 10.2 + (i % 6) * 0.5 + b.rand(-0.05, 0.05), 9.55 - (i > 5 ? 0.02 : 0), b.rand(-0.12, 0.12), i > 5 ? 'flat' : 'up', b.q === 'high', i > 5 ? 0.72 + Math.floor((i - 6) / 6) * 0.24 : 0); b.wall(9.9, 9.2, 13.1, 10); b.paint(11.3, 1.75, 9.985, 2.4, 0.7, (c, w, q) => { hand(c, 'NOT OURS.', w * 0.03, q * 0.3, q * 0.34, '#d4cbb0', () => b.rand()); hand(c, 'Give it back when they come back.', w * 0.03, q * 0.74, q * 0.22, '#d4cbb0', () => b.rand()); }, { rotY: PI, px: 90 });
  b.at(13.55, 0, 6.35, -PI / 2, () => { for (const x of [-0.95, 0.95]) for (const z of [-0.2, 0.2]) bar(b, [x, 0, z], [x, 2, z], 0.04, '#59625a', M); for (let i = 0; i < 4; i++) cbox(b, 0, 0.12 + i * 0.58, 0, 1.95, 0.03, 0.44, '#59625a', M); for (let i = 0; i < 26; i += b.q === 'low' ? 3 : 1) can(b, -0.85 + (i % 13) * 0.14, 0.73 + Math.floor(i / 13) * 0.58, b.rand(-0.1, 0.12), b.pick(['#8d2f26', '#3f6b52', '#b58c3a', '#5f6d74'])); for (let i = 0; i < 4; i++) jerrycan(b, -0.7 + i * 0.45, 0.15, 0, PI / 2 + b.rand(-0.1, 0.1), b.pick(['#4a5236', '#7a2a20'])); mass(b, -1, 0, -0.25, 1, 1.9, 0.25); });
  b.at(9.5, 0, 5.75, 0, () => { palletLoad(b, k, 'crate', 1.35); mass(b, -0.57, 0, -0.5, 0.57, 1.5, 0.5); }); woodCrate(b, 11.6, 0, 5.75, 0.9, 0.7, 0.8, 0.12, undefined, true);
  workLamp(b, 11.2, 2.5, 7.4, { cord: 4.6, power: 5.5, range: 8 });
}

function dock(b: SetBuilder): void {
  b.at(13.98, 0, 0, -PI / 2, () => { rollerDoor(b, 4.2, 3.9, 0.32); stencil(b, 'DOCK 2', 0, 2.5, 0.06, 2.4, 0.9, 'rgba(214,206,180,.7)', { px: 60 }); });
  b.box(14.3, -0.02, 0, 0.4, 0.4, 4.2, '#a9c4e8', { glow: 0.2, ch: 'sun', solid: false }); b.light({ at: [13.7, 0.28, 0], aim: [10, -0.1, 0.3], angle: 1.1, color: MOON, power: 8, range: 9, ch: 'sun', shadow: false }); for (const z of [-1.4, 0, 1.4]) b.shaft([13.95, 0.2, z], [10.4, 0.02, z * 1.25], 1.4, 0.16, MOON, 0.2, 'sun', 1.4);
  floorPaint(b, 12.4, 0.013, 0, 3.2, 4.4, (c, w, h) => { const g = c.createLinearGradient(w, 0, 0, 0); g.addColorStop(0, 'rgba(6,8,10,.75)'); g.addColorStop(1, 'rgba(6,8,10,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(w, 0); for (let i = 0; i <= 12; i++) c.lineTo(w * b.rand(0.05, 0.5), (h * i) / 12); c.lineTo(w, h); c.fill(); }, 30);
  // sandbags against the wind and against people
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6 - r; i++) cbox(b, 13.55 - b.rand(0, 0.06), r * 0.15, 2.7 + i * 0.4 + r * 0.2 - 0.2, 0.32, 0.16, 0.5, '#7a7058', { grain: 'fabric', r: 0.055, rotY: b.rand(-0.1, 0.1) });
  b.sign('KEEP CLOSED\nWe lost two people at this door', 13.97, 2.0, -3.4, 1.5, 0.7, { bg: '#cfc4a0', fg: '#5d1712', rotY: -PI / 2, px: 100 });
}

/** Where the night guard sits, and what he does while nobody comes. */
function guardTable(b: SetBuilder): void {
  b.at(3.3, 0, 8.55, 0.1, () => {
    b.cyl(0, 0.0, 0, 0.42, 0.7, '#6f5c40', { grain: 'wood', sides: 18, solid: false }); b.cyl(0, 0.68, 0, 0.6, 0.05, '#7d6748', { grain: 'wood', sides: 20, solid: false }); for (let i = 0; i < 4; i++) b.cyl(0, 0.02 + i * 0.16, 0, 0.435, 0.02, '#23272a', { sides: 18, solid: false });
    for (let i = 0; i < 9; i++) cbox(b, b.rand(-0.32, 0.32), 0.732 + i * 0.001, b.rand(-0.3, 0.3), 0.06, 0.002, 0.09, i % 3 ? '#d8d2c2' : '#7d2a26', { rotY: b.rand(0, 6), r: 0.0005 }); b.cyl(0.36, 0.73, -0.2, 0.05, 0.27, '#2c4a3a', { ...S, sides: 12, solid: false }); b.cyl(0.36, 1.0, -0.2, 0.04, 0.05, '#a9afb2', { ...M, sides: 12, solid: false }); mug(b, -0.3, 0.73, 0.28, '#a9a08a'); mug(b, 0.2, 0.73, 0.38, '#6b7f86');
    // hurricane lamp
    b.cyl(-0.34, 0.73, -0.2, 0.08, 0.05, '#7d2a20', { ...S, sides: 12, solid: false }); b.cyl(-0.34, 0.78, -0.2, 0.055, 0.13, '#ffdba0', { glow: 0.18, ch: 'accent', sides: 10, solid: false }); b.sphere(-0.34, 0.83, -0.2, 0.014, '#ffcf8a', { glow: 1, ch: 'accent', detail: 6, squash: 2 }); b.cyl(-0.34, 0.91, -0.2, 0.05, 0.05, '#7d2a20', { ...S, sides: 10, r2: 0.03, solid: false }); torus(b, -0.34, 0.96, -0.2, 0.08, 0.005, '#8a9095', { seg: 14, sides: 3 }); b.light({ at: [-0.34, 1.02, -0.2], color: '#ffb060', power: 2.4, range: 6, ch: 'accent', halo: 0.9 });
    mass(b, -0.5, 0, -0.5, 0.5, 0.75, 0.5);
    for (const [x, z, a] of [[-0.95, 0.35, 1.9], [0.85, 0.55, -2.2]] as const) b.at(x, 0, z, a, () => { cbox(b, 0, 0, 0, 0.4, 0.42, 0.4, '#5a4b38', { grain: 'wood' }); cbox(b, 0, 0.42, 0, 0.42, 0.06, 0.42, b.pick(['#4b5a4a', '#6b3a30']), { grain: 'fabric', r: 0.025 }); }); cloth(b, 0.86, 0.5, 0.62, 0.6, 0.5, '#46503f', { h: 0.12 });
  });
  // darts, thrown at a drawing of an aeroplane
  b.paint(3.3, 1.75, 9.984, 0.8, 0.8, (c, w, h) => { c.fillStyle = '#c4b795'; c.fillRect(0, 0, w, h); for (let i = 5; i > 0; i--) { c.strokeStyle = i % 2 ? '#8a2a20' : '#2a3a30'; c.lineWidth = w * 0.03; c.beginPath(); c.arc(w / 2, h / 2, w * 0.085 * i, 0, 7); c.stroke(); } c.strokeStyle = '#16181c'; c.lineWidth = w * 0.03; c.beginPath(); c.moveTo(w * 0.2, h * 0.52); c.lineTo(w * 0.8, h * 0.46); c.moveTo(w * 0.5, h * 0.5); c.lineTo(w * 0.36, h * 0.72); c.moveTo(w * 0.5, h * 0.48); c.lineTo(w * 0.4, h * 0.3); c.moveTo(w * 0.22, h * 0.52); c.lineTo(w * 0.17, h * 0.4); c.stroke(); }, { rotY: PI, px: 150 }); for (const [x, y] of [[3.2, 1.8], [3.42, 1.68], [3.1, 1.6]]) rod(b, [x, y, 9.98], [x + 0.02, y + 0.03, 9.82], 0.008, '#c79a2c');
}

function bench(b: SetBuilder): void {
  b.at(-7, 0, -9.45, 0, () => {
    b.box(0, 0.86, 0, 3.2, 0.08, 0.78, '#6f5a3c', { grain: 'wood', bevel: 0.015, solid: false }); for (const x of [-1.45, 0, 1.45]) { b.box(x, 0, 0, 0.1, 0.86, 0.68, '#4a555a', { ...M, solid: false }); } cbox(b, 0, 0.22, 0, 3, 0.04, 0.6, '#4a555a', M); mass(b, -1.6, 0, -0.4, 1.6, 0.9, 0.38);
    // board with outlines; the tools that are missing are the interesting ones
    b.box(0, 1.15, -0.42, 3.2, 1.15, 0.05, '#7b6b4d', { grain: 'wood', solid: false }); b.paint(0, 1.72, -0.392, 3.1, 1.08, (c, w, h) => { c.strokeStyle = 'rgba(224,216,190,.85)'; c.lineWidth = 2; const T = (x: number, k: number) => { c.save(); c.translate(x, h * 0.18); c.beginPath(); if (k === 0) { c.rect(-3, 0, 6, h * 0.5); c.rect(-13, -6, 26, 12); } else if (k === 1) { c.arc(0, 4, 9, 0.6, 5.7); c.rect(-3, 12, 6, h * 0.45); } else { c.moveTo(-5, 0); c.lineTo(5, 0); c.lineTo(3, h * 0.55); c.lineTo(-3, h * 0.55); c.closePath(); } c.stroke(); c.restore(); }; for (let i = 0; i < 9; i++) T(w * (0.06 + i * 0.105), i % 3); hand(c, 'BRING IT BACK', w * 0.62, h * 0.88, h * 0.13, '#d9c98f', () => b.rand()); }, { px: 80 });
    for (const i of [0, 1, 4, 6]) { const x = -1.36 + i * 0.326; rod(b, [x, 1.75, -0.36], [x, 2.05, -0.36], 0.015, '#7a5a34'); cbox(b, x, 2.03, -0.36, 0.17, 0.06, 0.05, '#8d969b', M); }
    // cutting torch with two small bottles
    b.at(0.25, 0.94, 0.05, 0.2, () => { for (const [z, c] of [[-0.09, '#3f6b52'], [0.07, '#8d2f26']] as const) { b.cyl(-0.1, 0.07 - 0.17, z, 0.068, 0.34, c, { ...S, rotZ: PI / 2, sides: 12, solid: false }); } rod(b, [0.12, 0.06, 0], [0.5, 0.09, 0.1], 0.016, '#c4a24a', M); rod(b, [0.5, 0.09, 0.1], [0.56, 0.05, 0.14], 0.012, '#8d969b', M); b.tube([[0.08, 0.08, 0.05], [0.2, 0.02, 0.2], [0.05, 0.02, 0.26], [0.2, 0.06, 0.02]], 0.01, '#8d1f1a', {}); });
    cbox(b, -1.15, 0.94, 0.1, 0.34, 0.2, 0.24, '#7d2a20', { ...S, r: 0.02 }); b.cyl(1.2, 0.94, 0.05, 0.12, 0.14, '#4d565c', { ...M, sides: 12, solid: false }); bar(b, [1.2, 1.1, -0.1], [1.2, 1.1, 0.24], 0.07, '#5d666b', M); for (let i = 0; i < 6; i++) rod(b, [-0.6 + i * 0.07, 0.95, b.rand(-0.1, 0.2)], [-0.5 + i * 0.08, 0.95, b.rand(-0.2, 0.25)], 0.009, '#8d969b', M); bucket(b, 1.15, 0.26, 0, '#6b5a3a'); tyre(b, -0.8, 0.26, 0); jerrycan(b, 0.1, 0.26, 0, 0.3); cbox(b, 1.35, 0.94, 0.22, 0.2, 0.06, 0.14, '#b9b19a', { grain: 'fabric' });
    b.cyl(-0.35, 1.9, 0.18, 0.13, 0.12, '#23372f', { r2: 0.05, sides: 12, solid: false }); rod(b, [-0.35, 2.0, 0.18], [-0.35, 2.5, -0.35], 0.012, '#23372f'); b.sphere(-0.35, 1.9, 0.18, 0.045, '#ffe2ae', { glow: 0.9, ch: 'accent', detail: 8 }); b.light({ at: [-0.35, 1.84, 0.2], color: WARM, power: 2.3, range: 5, ch: 'accent', halo: 0.7 });
  });
}

function corners(b: SetBuilder, k: LoadKit): void {
  const warn = warnStamp(b), sheets = paperStamps(b);
  // red side door, breaker box, the two who did not come back
  b.at(-12, 0, 9.98, PI, () => { b.box(0, 0, 0.02, 1.5, 2.45, 0.1, '#2b3033', { ...M, solid: false }); b.box(0, 0.02, 0.07, 1.12, 2.16, 0.06, '#7d1f18', { ...S, grain: 'rust', solid: false }); cbox(b, 0, 0.95, 0.12, 0.96, 0.06, 0.06, '#c9ced1', M); cbox(b, 0, 0.1, 0.105, 1.0, 0.22, 0.01, '#8d969b', M); b.sign('SHUT THE DOOR', 0, 1.65, 0.106, 0.6, 0.18, { bg: null, fg: '#e8dcc0', px: 110 }); b.sign('EXIT', 0, 2.68, 0.07, 0.6, 0.24, { bg: '#0f5c3a', fg: '#dff5e4', glow: 0.35, ch: 'accent', px: 100 }); b.light({ at: [0, 2.55, 0.4], color: '#6fe0a4', power: 0.8, range: 4, ch: 'accent', shadow: false }); cbox(b, 0.86, 1.1, 0.06, 0.12, 0.2, 0.06, '#c79a2c', S); });
  b.at(-13.82, 0, -2.6, PI / 2, () => { cabinet(b, 1.3, 1.5, 0.3, '#7b857f', { warn, open: true, y: 0.7, solid: false }); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { cbox(b, -0.52 + i * 0.13, 0.95 + r * 0.29, 0.17, 0.09, 0.2, 0.03, '#25292c'); cbox(b, -0.52 + i * 0.13, 1.04 + r * 0.29 + (b.rand() < 0.3 ? -0.05 : 0.03), 0.2, 0.035, 0.05, 0.05, b.rand() < 0.3 ? '#b5241b' : '#d8d2c2'); } for (const s of [-0.4, 0, 0.35]) rod(b, [s, 2.2, 0], [s, 5.3, 0], 0.03, '#5d666b', M); b.sign('MAIN POWER\nred lamps only at night', 0.32, 2.45, 0.02, 1.0, 0.36, { bg: '#d3c9a6', fg: '#231d16', px: 110 }); mass(b, -0.65, 0, -0.1, 0.65, 0.7, 0.2, { occlude: false }); });
  b.at(-13.55, 0, 2.2, PI / 2, () => { b.box(0, 0, 0, 1.3, 0.55, 0.5, '#6f5c40', { grain: 'wood', solid: true }); for (const s of [-0.3, 0.3]) { b.sphere(s, 0.6, 0, 0.15, s < 0 ? '#c79a2c' : '#8d2f26', { squash: 0.75, detail: 12, finish: 'satin' }); torus(b, s, 0.59, 0.02, 0.16, 0.012, '#3a2d18', { rotX: PI / 2, seg: 16, sides: 4 }); } candle(b, 0, 0.55, 0.12, 0.12, 'accent', 0.7, 3); candle(b, -0.55, 0.55, 0.1, 0.07, 'accent', 0); candle(b, 0.52, 0.55, 0.06, 0.09, 'accent', 0); b.paint(0, 1.35, -0.42, 1.5, 0.5, (c, w, h) => { hand(c, 'Peter. Anja.', w * 0.12, h * 0.3, h * 0.36, '#d8d0b8', () => b.rand()); hand(c, 'They only wanted to help.', w * 0.06, h * 0.75, h * 0.2, '#d8d0b8', () => b.rand()); }, { px: 100 }); });
  // cover on the open floors
  b.at(-6.2, 0, 7.9, 1.9, () => forklift(b)); b.at(-6.2 + 1.05, 0, 7.9 - 0.4, 1.9, () => { palletLoad(b, k, 'carton', 0.75); });
  const pile = (x: number, z: number, kind: Load, h: number, yaw = 0) => b.at(x, 0, z, yaw, () => { palletLoad(b, k, kind, h); mass(b, -0.57, 0, -0.49, 0.57, h + 0.12, 0.49); });
  pile(-9.4, 9.2, 'wrap', 1.6); pile(-3.0, 9.3, 'pallets', 1.6); pile(-2.7, 6.05, 'crate', 1.45); pile(1.25, 6.3, 'carton', 1.05); pile(6.6, 6.1, 'wrap', 1.6); pile(7.1, 9.3, 'ibc', 1.5); pile(-13.2, 5.2, 'carton', 1.5, PI / 2); pile(-12.0, 5.2, 'sacks', 0.95, PI / 2); pile(-13.25, -6.3, 'ibc', 1.5, PI / 2); pile(-11.2, -5.6, 'drums', 0.9); pile(-2.2, -9.35, 'crate', 1.5); pile(0.2, -9.35, 'wrap', 1.55); pile(3.0, -9.35, 'carton', 1.0); pile(11.2, 2.95, 'wrap', 1.55); pile(10.75, -2.75, 'crate', 1.5); pile(13.2, -3.6, 'pallets', 1.5, PI / 2); pile(-0.1, -1.1, 'carton', 0.95);
  drum(b, 6.9, -9.55, '#2f5468'); drum(b, 7.55, -9.45, '#6b2f27'); b.wall(6.6, -9.9, 7.85, -9.15); drum(b, -10.4, -9.45, '#3d4b3a'); b.wall(-10.7, -9.75, -10.1, -9.15); extinguisher(b, -13.75, 1.0, 7.4); extinguisher(b, 8.42, 0.9, -5.6);
  pallet(b, -13.3, 0.0, -8.9, 0.1); for (let i = 0; i < 3; i++) tyre(b, -13.3, i * 0.2, -8.9, true, 1.25); b.wall(-13.9, -9.5, -12.7, -8.3);
  // a bed between the racks: somebody sleeps here to be near the warm pipe
  b.at(6.95, 0, -5.9, 0, () => { cbox(b, 0, 0, 0, 0.75, 0.1, 1.8, '#6b6a58', { grain: 'fabric', r: 0.04 }); cloth(b, 0.02, 0.1, 0.25, 0.95, 1.3, '#4d5a68', { h: 0.12 }); cbox(b, 0, 0.1, -0.68, 0.5, 0.1, 0.3, '#a59c86', { grain: 'fabric', r: 0.04 }); }); ladder(b, -9.55, -5.5, 0, 4.9, -PI / 2, false); b.wall(-9.75, -5.8, -9.4, -5.2);
  litter(b, sheets, 46, -13, -9.4, 13, 9.4); for (let i = 0; i < 7; i++) carton(b, [-9.9, 8.2, -1.0, 0.7, 6.9, -9.8, 9.4][i], 0, [1.6, 3.9, 4.6, -7.4, -3.9, -3.6, -4.2][i], 0.34, 0.24, 0.3, b.rand(0, 3)); cloth(b, -0.3, 0, 4.0, 0.7, 0.5, b.pick(CLOTHES));
  for (const [x, z, t] of [[-5.3, -9.98, 'NO FIRE. NO SMOKE. WE MEAN IT.'], [4.6, -9.98, 'COUNT IT TWICE']] as const) b.sign(t, x, 3.1, z + 0.02, 3.4, 0.5, { bg: '#c4b78e', fg: '#5a1712', px: 70 });
}

export default defineSet({
  id: 'iron_warehouse', surface: 'concrete',
  moods: {
    dark: { ch: { main: 1, accent: 0.85, sun: 0.75 }, ambient: ['#5b6c8c', '#2c1a18', 0.19], fog: ['#0b0709', 9, 46], exposure: 1.25, dust: 0.8, key: 0.55, grade: { tint: '#fff2ee', contrast: 1.08, saturation: 0.98 }, bloom: 0.45 },
    alarm: { ch: { main: 0.45, accent: 0.7, alarm: 1, sun: 0.6 }, fx: { alarm: 'pulse', main: 'flicker' }, ambient: ['#59606e', '#3a1713', 0.17], fog: ['#120809', 8, 44], exposure: 1.2, dust: 1, key: 0.9, grade: { tint: '#ffeeea', contrast: 1.13, saturation: 1.02 }, bloom: 0.55 },
  },
  build(b) {
    b.far = 70; b.probe(-0.1, 2.2, 1.1); const mesh = meshStamp(b, 1.4, 1.4, 'diamond', 110, '176,186,192'), k = loadKit(b, mesh);
    hall(b); racks(b, k); coupling(b); office(b, k); cage(b, k, mesh); dock(b); guardTable(b); bench(b); corners(b, k);

    // red lamps hang where the aisles cross; between them it is dark on purpose
    for (const [x, z, p, y] of [[-11.4, 1.1, 7, 3.6], [-5.3, 1.1, 5, 3.3], [-0.1, 1.1, 7.5, 3.6], [5.1, 1.1, 5, 3.3], [10.6, 1.0, 6, 3.6], [-6.6, -3.3, 5, 3.3], [0, -3.35, 6.5, 3.5], [7.6, -3.3, 5, 3.3], [-2, -8.1, 6, 3.5], [5.6, -7.9, 4, 3.4], [-11.8, 7.2, 5, 3.2], [-4.6, 6.4, 5.5, 3.4], [2.2, 6.4, 5.5, 3.4], [-11.6, -7.6, 4.5, 3.3]]) workLamp(b, x, y, z, { cord: H - y - 1.2, power: p, range: 8.5, color: RED, halo: 1.25 });
    workLamp(b, -9.2, 3.4, -8, { cord: H - 4.6, dead: true }); workLamp(b, 7.6, 3.4, 5.4, { cord: H - 4.6, dead: true });
    // moonlight through the roof
    for (const [x, z, p] of [[-11.1, -5.5, 5], [0.2, -5.5, 6], [-5.5, 5.5, 5], [5.8, 5.5, 5], [11.5, 5.5, 4]]) { b.light({ at: [x, H - 0.1, z], aim: [x + 0.5, 0, z + 0.4], angle: 0.5, color: MOON, power: p * 6, range: 13, ch: 'sun' }); b.shaft([x, H, z], [x + 0.5, 0.2, z + 0.4], 2.3, 2, MOON, 0.09, 'sun', 1.3); }
    // big lamps and beacons that wake up with the alarm
    for (const [x, z] of [[-11.4, 5.8], [-0.1, 5.8], [-0.1, -4], [10.6, 0], [-11.4, -4]]) { b.cyl(x, H - 1.75, z, 0.32, 0.3, '#59636a', { r2: 0.12, sides: 14, solid: false }); b.cyl(x, H - 1.77, z, 0.29, 0.02, '#fff0e6', { glow: 0.7, ch: 'alarm', sides: 14, solid: false }); b.light({ at: [x, H - 1.85, z], color: '#ff6a50', power: 17, range: 15, ch: 'alarm', halo: 1.4 }); }
    beacon(b, [[-13.6, 4.1, 8.8], [8.3, 3.6, -4.8], [-0.1, 4.6, -9.6]]);
    blinkers(b, [{ at: [-13.55, 2.05, -2.05], color: '#39ff8c', rate: 0 }, { at: [-13.55, 2.05, -1.95], color: '#ff3a22', rate: 1.2 }, { at: [12.03, 0.95, -8.8], color: '#39ff8c', rate: 0.8 }], 'accent', 0.03);
    pools(b, [{ x: -11.6, z: 0.9, rx: 0.9, rz: 1.3 }, { x: -0.2, z: 1.5, rx: 0.8, rz: 1.2 }, { x: 11.6, z: 0.2, rx: 1.5, rz: 1.7 }, { x: -5.6, z: -3.4, rx: 1.2, rz: 0.55 }, { x: 0.3, z: 6.9, rx: 1.2, rz: 0.6 }, { x: 4.4, z: 1.2, rx: 1.3, rz: 0.5 }], { ripple: 0.12 });
    b.key([-0.1, 6.0, 5.6], [-0.1, 0, 0.2], '#ff7a5c', 0.9, 0.72);

    b.walk(-13.7, -9.7, 13.7, 9.7);
    b.mark('entry', [-11.9, 0, 8.1], [-7, 5]); b.mark('rack_a', [-4.1, 0, -3.3], [2, -3.3]); b.mark('rack_b', [2.6, 0, 1.1], [-3, 1.1]); b.mark('cage', [11.0, 0, 7.5], [8, 6.6]); b.mark('loading_door', [12.3, 0, -0.4], [6, 1]); b.mark('office', [11.3, 0, -7.0], [10, -4]); b.mark('center', [-0.9, 0, 6.3], [-6, 7.2]);
    b.view('wide', [-12.6, 2.3, 9.1], [2.5, 1.7, -1.8], 56); b.view('racks', [-12.6, 1.45, 1.35], [6, 1.9, 0.9], 42); b.view('cage', [5.9, 1.6, 8.0], [12.4, 1.15, 7.4], 50); b.view('from_above', [-13.2, 6.7, 8.9], [1.5, 0.2, -1.2], 58);
    b.spot('fuel_coupling', [5.1, 0.9, -1.8], [5.1, -3.0]); b.spot('breaker_box', [-13.6, 1.5, -2.7], [-12.7, -2.7]); b.spot('guard_table', [3.3, 0.85, 8.55], [3.2, 7.4]); b.spot('side_door', [-12, 1.1, 9.85], [-12, 8.9]); b.spot('tool_bench', [-6.75, 1.05, -9.4], [-6.75, -8.5]); b.spot('ledger', [11.35, 0.82, -8.75], [11.35, -7.9]); b.spot('medical_crate', [12.7, 0.75, 8.6], [12.0, 7.9]);
    // routes: each one looks away from the others for a few seconds
    b.patrol({ path: [[-11.4, 6.4], [-0.1, 7.3], [-0.1, 1.1], [-11.4, 1.1]], speed: 1.1, pause: 1.2 });
    b.patrol({ path: [[9.9, -3.6], [9.9, 1.1], [-0.1, 1.1], [-0.1, -3.3]], speed: 1.05, pause: 1.2 });
    b.patrol({ path: [[-0.4, -8.0], [-11.4, -8.0], [-11.4, -3.3], [-0.4, -3.3]], speed: 1.05, pause: 1.2 });
    b.patrol({ path: [[7.4, 7.2], [2.9, 7.0], [7.4, 7.2], [9.4, 3.9], [9.4, 0.8], [9.4, 3.9]], speed: 1.0, pause: 1.4 });
    b.patrol({ path: [[7.6, -7.6], [1, -7.9], [7.6, -7.6], [7.6, -3.3]], speed: 0.95, pause: 1.5 });
    void chamfer; void sheetBody; void FONT; void RACK;
  },
});
