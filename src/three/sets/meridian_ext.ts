// The Meridian from outside. A frozen plateau at the end of the world, two steel doors sixteen metres high, and people who trusted the sun.
// West (-x) is the cliff with the doors, east (+x) is the open ice where the sun comes up. z runs along the cliff.
// Channels: main = lamps, accent = moon and the windows of the aircraft, alarm = red mast lamp and orange beacon, sun = the sunrise.
import * as THREE from 'three';
import { defineSet, type SetBuilder, type SunZone, type V3 } from '../kit';
import { COND, crate, halfCircle, HAND, HAZARD, mug, streaks, wheel } from '../props/bunker';
import { cliff, covered, drift, fbm, flag, icicles, keyByMood, noise, polarSky, rock, sastrugi, snowWall, spindrift, step01 } from '../props/ice';
import { buildPlane, LAMPS } from '../props/plane';
import { bar, cloth, drum, feather, rod, sheetBody, stamp, tyre } from '../props/ruins';

const PI = Math.PI, FACE = -14.4 /* front of the concrete portal */, SUN = new THREE.Vector3(1, 0.088, 0), MOON = new THREE.Vector3(0.74, 0.46, 0.5), SNOW = '#bccada', CONC = '#6a7077', STEEL = '#59626b', DARK = '#22272c', AMBER = '#ffbe74';
/** Metres between the two doors. They close two centimetres for every turn of the wheel. */
const GAP: Record<string, number> = { night: 4.4, firstlight: 3.4, sunrise: 1.7 };

// Light that finds its way between the rocks, the mast and the wreck. Two bands lie between the ice and the cliff, a third runs along the cliff.
// Nobody reaches the doors without crossing at least one of them. Every band can be crossed while it is dark,
// and the times are chosen so that a straight run from any mark to any other ends in the light.
const ZONES: SunZone[] = [
  { x0: -5.4, z0: -22.4, x1: 1.4, z1: -11, period: 7.5, on: [0.2, 0.8] },
  { x0: -5.4, z0: -11, x1: 1.4, z1: -2.2, period: 8, on: [0.5, 1] },
  { x0: -5.4, z0: -2.2, x1: 1.4, z1: 8, period: 5.5, on: [0.4, 1] },
  { x0: -5.4, z0: 8, x1: 1.4, z1: 24.4, period: 6, on: [0, 0.6] },
  { x0: -13.9, z0: -8.1, x1: -5.4, z1: -3.4, period: 8, on: [0.15, 0.75] },
  { x0: -13.9, z0: 2.6, x1: -5.4, z1: 7.4, period: 8, on: [0.35, 0.95] },
  { x0: -13.9, z0: 10.8, x1: -5.4, z1: 17.4, period: 5.5, on: [0.4, 1] },
  { x0: 1.4, z0: -12.8, x1: 7.4, z1: -6.9, period: 7.5, on: [0, 0.55] },
  { x0: 7.4, z0: -22.4, x1: 14, z1: -10, period: 7.5, on: [0.05, 0.6] },
  { x0: 7.4, z0: -10, x1: 14, z1: 5, period: 7.5, on: [0.15, 0.75] },
];

// ------------------------------------------------------------------ the ground
/** Height of the low rocks in the east. Where they are missing, the sun comes through. */
const rampart = (z: number): number => { const gap = (a: number, w: number) => 1 - step01(w + 1.2, w, Math.abs(z - a)); return (2.9 + 3 * fbm(z * 0.13, 4)) * gap(-8.2, 3.4) * gap(-18.6, 1.1) * gap(34, 2) * step01(60, 44, Math.abs(z)) + 0.15; };
function ground(x: number, z: number): number {
  const out = Math.max(FACE - x, x - 20.5, -23.5 - z, z - 25), k = step01(0, 7, out), s = sastrugi(x, z);
  let h = -0.045 + s * 0.05 + k * (s * 0.34 + (fbm(x * 0.09, z * 0.09) - 0.42) * 2.6);
  h += rampart(z) * Math.exp(-(((x - 42) / 3.4) ** 2)) * (0.75 + 0.5 * noise(x * 0.8, z * 0.8)); // rampart
  h -= step01(50, 64, x) * 9; // the edge of the plateau
  { const a = PI + 0.25, dx = x - 27, dz = z - 12, along = dx * Math.sin(a) + dz * Math.cos(a), across = dx * Math.cos(a) - dz * Math.sin(a); if (along < -8) h += (-0.9 * Math.exp(-((across / 2.4) ** 2)) + 0.9 * Math.exp(-(((Math.abs(across) - 3.4) / 1.1) ** 2))) * step01(-8, -18, along) * step01(-75, -50, along); } // the furrow it cut
  return h;
}
function land(b: SetBuilder): void {
  const st = b.q === 'high' ? 0.8 : 1.1, tint = (x: number, z: number, h: number) => (x < -5 && Math.abs(z) < 11 ? (noise(x * 0.7, z * 0.7) > 0.5 ? '#93a3b4' : '#a8b7c7') : h > 1.2 && x > 34 && noise(x, z * 1.3) > 0.45 ? '#5a636d' : noise(x * 0.21 + 3, z * 0.13) > 0.66 ? '#9db6cb' : SNOW);
  b.terrain(-22, -40, 56, 46, st, ground, SNOW, { grain: 'snow', finish: 'satin', shade: tint });
  // Far away: the ice sheet, and black mountains standing in it up to their necks
  const far = (x: number, z: number) => { const near = x > -21 && x < 55 && z > -39 && z < 45; if (near) return -7; const d = Math.hypot(x, z); return x > 50 ? -9.5 + 0.5 * fbm(x * 0.05, z * 0.05) : (fbm(x * 0.05, z * 0.05) - 0.45) * 4 + (x < -20 ? 30 : 0) * step01(20, 60, -x) - step01(60, 130, d) * step01(0, 60, x) * 9; };
  b.terrain(-90, -230, 330, 230, 9, far, '#a9bacd', { grain: 'snow' });
  for (let i = 0; i < 15; i++) { const a = -1.25 + i * 0.178 + (noise(i, 2) - 0.5) * 0.12, d = 215 + noise(i, 8) * 95, h = 9 + noise(i * 1.7, 5) ** 2 * 34, w = 26 + noise(i, 3) * 44; if (Math.abs(a) < 0.07) continue; rock(b, Math.cos(a) * d, -10.5, Math.sin(a) * d, w * 0.7, h, w, { seed: i * 3.1, detail: 3, solid: false, color: '#2d3543', snow: '#8fa1b8', hold: 0.7 }); }
  // Light blockers that stand where the rampart stands
  for (let z = -44; z < 46; z += 1.8) { const h = rampart(z + 0.9); if (h > 0.8) b.occluders.push(new THREE.Box3(new THREE.Vector3(40.5, -1, z), new THREE.Vector3(43.5, h, z + 1.8))); }
  for (const [x, z, sx, sy, sz] of [[43, -15.4, 6, 3.4, 5.5], [42, -23.6, 8, 4.4, 7], [44, 3, 8, 4, 10], [41, 38.4, 8, 4, 9], [43, 25, 9, 4, 12]] as const) rock(b, x, 0, z, sx, sy, sz, { solid: false });
}

// ------------------------------------------------------------------ the cliff
function wall(b: SetBuilder): void {
  // Six beds of rock, each one steps back and keeps a shelf of snow
  const hi = b.q === 'high', lo = b.q === 'low', BED = 4.9, rows = lo ? 2 : 4;
  cliff(b, -78, 78, lo ? 44 : hi ? 96 : 66, 7 * rows, (z, j) => {
    const s = Math.floor(j / rows), r = j % rows, arms = Math.max(0, Math.abs(z) - 27) ** 1.35 * 0.2, lie = (fbm(z * 0.045, 2) - 0.45) * 7 * step01(0, 2, s), shelf = (n: number) => 0.25 + Math.max(0, noise(z * 0.09 + n * 5.1, n * 2.3) - 0.38) * (n > 3 ? 8 : 5.5);
    let back = 0; for (let n = 0; n < s; n++) back += shelf(n); const y0 = -0.8 + s * BED + lie, up = [0, 0.4, 0.8, 1][r * (4 / rows)] ?? 1;
    // r = 0 is the back of the shelf below, then the wall, then the lip
    let x = -16.4 + arms - back - (r === 0 ? 0 : -shelf(s - 1) * (s ? 0.85 : 0)) - (noise(z * 0.5 + s * 3, r + s * 4) - 0.5) * (r === 0 ? 0.6 : 1.7), y = r === 0 ? y0 + 0.25 : y0 + up * BED * 0.96; if (r === rows - 1) x += 0.35; if (s >= 7) { x -= 24; y += 1.5; }
    const foot = step01(26, 23, Math.abs(z)) * step01(7, 3, y); x = x * (1 - foot) + Math.min(x, -14.75) * foot; // nothing sticks out where people walk
    const frame = step01(17, 11.6, Math.abs(z)) * step01(32, 21, y); return [x * (1 - frame) + Math.max(-15.4, Math.min(x, -15.1)) * frame, y];
  }, (z, y) => Math.abs(z) < 10.2 && y < 19.6, '#464d57', '#b9c7d7');
  b.occluders.push(new THREE.Box3(new THREE.Vector3(-60, 0, -80), new THREE.Vector3(-17.5, 30, -11.2)), new THREE.Box3(new THREE.Vector3(-60, 0, 11.2), new THREE.Vector3(-17.5, 30, 80)), new THREE.Box3(new THREE.Vector3(-60, 20.5, -12), new THREE.Vector3(-18, 34, 12)));
  b.wall(-20, -30, FACE + 0.05, 30);
  // Fallen rock and drifts at the foot
  for (const [x, z, s, h] of [[-13.4, 24.6, 2.6, 1.7], [-12.6, -24.6, 3.4, 2.6], [-14.2, -20.6, 2.2, 1.3], [-9.2, -26.6, 4, 3.2], [-10, 27.4, 5, 3.8], [-2, 29, 4.4, 2.6], [1, -27.6, 5, 3]] as const) rock(b, x, 0, z, s, h, s * 1.15, { detail: hi ? 4 : 3 });
  for (const [x, z, rx, h, rz] of [[-14.6, 15.4, 1.1, 1.25, 3], [-14.5, 24, 1.4, 1.5, 3], [-14.6, -15, 1.1, 1.5, 3.6], [-14.4, -21, 1.8, 1.3, 3.4]] as const) drift(b, x, z, rx, h, rz);
}

// ------------------------------------------------------------------ the doors
function doors(b: SetBuilder): void {
  const lo = b.q === 'low', hi = b.q === 'high', start = b.label === 'closed' ? 0 : b.label === 'open' ? 13 : null;
  b.at(FACE - 1.6, 0, 0, PI / 2, () => {
    // Concrete portal: a wedge driven into the mountain
    for (const s of [-1, 1]) {
      b.box(s * 9.1, -0.4, 0, 4.2, 20.6, 3.2, CONC, { grain: 'concrete', solid: true, skip: 'b' }); b.extrude([[1.6, 0], [4.1, 0], [1.9, 20.2], [1.6, 20.2]], 0.7, s * 11.55 - 0.35, 0, 0, '#5d636a', { rotY: -PI / 2, grain: 'concrete' }); b.wall(s * 11.2, 1.4, s * 11.95, 4.1);
      for (const y of [4.1, 8.2, 12.3]) b.box(s * 9.1, y, 1.61, 4.16, 0.07, 0.03, '#474c52', { solid: false }); b.box(s * 7.1, 0, 1.5, 0.28, 16, 0.34, '#3b4148', { finish: 'metal', grain: 'rust', solid: false });
      for (let i = 0; i < (lo ? 4 : 10); i++) b.box(s * 7.14, 0.8 + i * (lo ? 3.8 : 1.55), 1.7, 0.42, 0.16, 0.1, '#2e3338', { finish: 'metal', solid: false }); streaks(b, s * 9.4, 13.2, 1.625, 3.2, 12, { a: 0.4, n: 12 }); streaks(b, s * 8.2, 5, 1.63, 1.6, 7, { rgb: '196,214,230', a: 0.3, n: 8 });
      b.paint(s * 9.1, 0.75, 1.64, 4.1, 1.7, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(205,219,233,.9)'); g.addColorStop(1, 'rgba(205,219,233,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 12; i++) c.lineTo((w * i) / 12, h * b.rand(0.05, 0.6)); c.lineTo(w, h); c.fill(); }, { px: 40 });
    }
    b.box(0, 16, 0, 14.02, 4.2, 3.2, CONC, { grain: 'concrete', solid: false, occlude: true }); b.box(0, 20.2, 0.35, 23.6, 0.9, 4, '#5d636a', { grain: 'concrete', solid: false, occlude: true, bevel: lo ? 0 : 0.08 }); b.box(0, 16, 1.66, 14.4, 0.36, 0.2, '#3b4148', { finish: 'metal', grain: 'rust', solid: false });
    drift(b, -3, 0.6, 9.4, 1.0, 1.9, 0, SNOW, 21); drift(b, 6, 0.6, 6, 0.7, 1.8, 0, SNOW, 21); icicles(b, -6.8, 6.8, 16.05, 1.5, 1.7, hi ? 46 : 26); icicles(b, -11.6, 11.6, 20.2, 2.2, 2.3, hi ? 60 : 32);
    // The sign: half a sun standing on a line
    b.geo(new THREE.CylinderGeometry(1.35, 1.35, 0.16, lo ? 14 : 30, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2), 0, 18.6, 1.7, '#9a8a62', { finish: 'metal' }); b.box(0, 18.28, 1.7, 4.8, 0.16, 0.16, '#9a8a62', { finish: 'metal', solid: false }); b.sign('THE  MERIDIAN', 0, 17.25, 1.65, 9.4, 1.15, { bg: null, fg: '#d8ccaa', px: 80 }); streaks(b, 0, 18.2, 1.66, 9, 3.6, { a: 0.4, n: 12 });
    // Threshold, rails, and what the doors scraped off the ice
    b.box(0, -0.35, -13.2, 14.6, 0.35, 29.6, '#3a4046', { grain: 'concrete', solid: false, skip: 'b' }); for (const z of [-0.15, -1.05]) b.box(0, 0, z, 21, 0.035, 0.12, '#8b9298', { finish: 'metal', solid: false }); b.paint(0, 0.012, 0.75, 13.8, 0.9, HAZARD, { rotX: -PI / 2, px: 45 });
    // The outer hall behind them. Nobody has cleaned it.
    for (const s of [-1, 1]) { b.box(s * 7.6, 0, -15, 1, 16, 26.6, '#15181c', { grain: 'concrete', solid: true, skip: 'tb' }); for (let i = 0; i < 6; i++) { b.box(s * 6.9, 0, -4.4 - i * 4.3, 0.5, 16, 0.7, '#1b1f24', { grain: 'concrete', solid: false }); if (!lo) b.box(s * 6.95, 3.1, -6.4 - i * 4.3, 0.2, 0.12, 1.2, '#8b9298', { solid: false }); } }
    b.box(0, 15.8, -15, 15, 0.5, 26.6, '#15181b', { grain: 'concrete', solid: false, occlude: true }); b.box(0, 0, -28.6, 15, 16, 0.6, '#1a1e22', { grain: 'panel', solid: true }); b.box(0, 0, -28.1, 3.2, 3.6, 0.5, '#4d555d', { finish: 'metal', grain: 'rust', solid: false }); b.sphere(0, 4.2, -28, 0.09, '#ff5a38', { glow: 0.9, ch: 'alarm', detail: 8 }); b.light({ at: [0, 4, -27], color: '#ff6a48', power: 5, range: 11, ch: 'alarm', halo: 2.2 });
    b.sphere(1.1, 0.24, -9.4, 0.07, '#ffd9a0', { glow: 0.6, detail: 7 }); b.light({ at: [1.1, 0.5, -9.4], color: '#ffb56a', power: 5, range: 8, halo: 1 }); // one lamp still burning on the floor
    for (const [x, z, a] of [[-0.9, -7.4, 0.2], [0.5, -8.4, -0.15], [-2.2, -10.6, 0.5], [2.6, -11.8, -0.3], [-0.4, -13.4, 0.1]] as const) sheetBody(b, x, z, a, '#7d8791');
    // Two leaves, a hundred and twenty tons each
    const leaf = (s: number) => {
      const c = STEEL, M = { finish: 'metal', grain: 'rust', solid: false } as const; b.box(s * 3.62, 0.04, 0, 7.2, 16.1, 1.1, c, { finish: 'satin', grain: 'panel', scale: 0.25, solid: false });
      for (let i = 0; i < 8; i++) { const y = 0.5 + i * 2.08; b.box(s * 3.62, y, 0.62, 7.16, 0.34, 0.26, '#4a525a', { ...M, bevel: lo ? 0 : 0.03 }); if (!lo) for (let k = 0; k < (hi ? 10 : 6); k++) b.sphere(s * (0.35 + (k * 6.6) / (hi ? 9 : 5)), y + 0.17, 0.76, 0.05, '#737c84', { detail: 5, squash: 0.9, finish: 'metal' }); }
      for (const x of [0.3, 2.5, 4.7, 6.9]) b.box(s * x, 0.1, 0.58, 0.3, 15.9, 0.18, '#444c54', M); for (let i = 0; i < 7; i++) for (const x of [1.4, 3.6, 5.8]) if ((i + x) % 2 < 1.2) b.box(s * x, 0.98 + i * 2.08, 0.55, 1.5, 1.35, 0.07, '#535c65', { finish: 'satin', grain: 'panel', solid: false });
      for (let i = 0; i < 8; i++) if (i % 2 === (s > 0 ? 0 : 1)) b.box(-s * 0.2, 0.1 + i * 2, 0, 0.5, 1.96, 0.7, '#6b747c', { ...M, bevel: lo ? 0 : 0.04 }); b.paint(s * 0.55, 7.4, 0.76, 0.5, 13, (k, w, h) => { k.save(); k.translate(w / 2, h / 2); k.rotate(PI / 2); k.translate(-h / 2, -w / 2); HAZARD(k, h, w); k.restore(); }, { px: 30 });
      b.sign(s > 0 ? 'E2' : 'E1', s * 3.6, 10.2, 0.77, 3.2, 3.4, { bg: null, fg: 'rgba(196,204,210,.55)', px: 50 }); streaks(b, s * 3.6, 8, 0.78, 6.4, 15, { a: 0.42, n: 18, rgb: '40,22,14' });
      b.paint(s * 3.6, 1.5, 0.79, 7, 3, (k, w, h) => { const g = k.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(214,228,240,.95)'); g.addColorStop(0.35, 'rgba(204,220,235,.5)'); g.addColorStop(1, 'rgba(204,220,235,0)'); k.fillStyle = g; k.fillRect(0, 0, w, h); k.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 40; i++) { k.globalAlpha = 0.4; k.fillRect(b.rand(0, w), 0, b.rand(1, 5), h * b.rand(0.2, 0.9)); } }, { px: 40 });
      if (s < 0) { b.paint(-1.35, 1.35, 0.8, 1.2, 0.8, (k, w, h) => { k.strokeStyle = 'rgba(28,24,22,.75)'; k.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = w * (0.1 + i * 0.09); k.beginPath(); k.moveTo(x, h * b.rand(0.1, 0.2)); k.lineTo(x + 6, h * b.rand(0.7, 0.95)); k.stroke(); } }, { px: 110 }); } // scratches, at the height of hands
    };
    const L = b.mover(() => leaf(1), [0, 0, -0.6]), R = b.mover(() => leaf(-1), [0, 0, -0.6]); let gap = start ?? GAP[b.mood] ?? 4.4, want = gap, first = true;
    // The wheel. It turns when the doors move.
    const wx = 9.3, turn = b.mover(() => { wheel(b, 0, 0, 0, 0.72, '#8a3527', { spokes: 5, tube: 0.045 }); b.cyl(0.62, 0.0, 0.1, 0.034, 0.2, '#2b2f33', { rotX: PI / 2, solid: false, sides: 9 }); b.sphere(0.02, 0.76, 0.05, 0.09, '#6c5a3c', { squash: 0.7, grain: 'fabric' }); b.cyl(0.02, 0.72, 0.1, 0.05, 0.15, '#6c5a3c', { r2: 0.06, grain: 'fabric', solid: false, sides: 9, rotX: 0.7 }); }, [wx, 1.4, 2.62]);
    const pose = () => { L.position.z = -gap / 2; R.position.z = gap / 2; turn.rotation.z = gap * 40; }; pose();
    b.onMood((m) => { want = start ?? GAP[m] ?? gap; if (first) { gap = want; pose(); } first = false; }); b.each((dt) => { if (Math.abs(want - gap) > 0.002) { gap += Math.sign(want - gap) * Math.min(Math.abs(want - gap), dt * 0.05); pose(); } });
    for (const [x0, x1, y0] of [[-7.2, -0.7, 0], [0.7, 7.2, 0], [-7.2, 7.2, 1.7]]) b.occluders.push(new THREE.Box3().setFromPoints([b.world(x0, y0, -1.1), b.world(x1, 16.1, 0)])); // daylight stops at the threshold, only a blade of it goes in

    b.box(wx, 0, 1.95, 1.5, 0.95, 0.66, '#3d444b', { finish: 'satin', grain: 'rust', bevel: 0.04, solid: true }); b.box(wx, 0.95, 1.9, 0.9, 0.9, 0.5, '#4b535b', { finish: 'satin', grain: 'rust', bevel: 0.05, solid: false }); b.cyl(wx, 1.29, 2.35, 0.1, 0.5, '#8b9298', { rotX: PI / 2, solid: false, finish: 'metal' });
    b.tube([[wx, 1.8, 1.8], [wx, 2.6, 1.78], [wx - 0.2, 3.4, 1.76], [wx - 0.6, 9, 1.75], [wx - 0.6, 15.6, 1.75], [6.6, 16.6, 1.8], [2, 16.6, 1.8]], 0.075, '#2f353b', { finish: 'metal', grain: 'rust' }); for (const y of [4, 7, 10, 13]) b.box(wx - 0.55, y, 1.7, 0.36, 0.12, 0.2, '#2a2f34', { solid: false });
    b.sign('MANUAL DRIVE\n1 TURN = 2 CM\n700 TURNS. DO NOT STOP.', wx, 2.75, 1.66, 1.5, 0.86, { bg: '#8e2c20', fg: '#f0e4cc', px: 120 }); b.paint(wx + 1.15, 1.7, 1.66, 0.62, 0.95, (c, w, h) => { c.fillStyle = 'rgba(20,18,18,.85)'; c.lineWidth = 2; c.strokeStyle = 'rgba(20,18,18,.85)'; for (let r = 0; r < 6; r++) for (let i = 0; i < 5 - (r === 5 ? 3 : 0); i++) { const x = w * (0.12 + i * 0.16), y = h * (0.08 + r * 0.155); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1, y + h * 0.1); c.stroke(); if (i === 4) { c.beginPath(); c.moveTo(w * 0.06, y + h * 0.09); c.lineTo(x, y + h * 0.01); c.stroke(); } } }, { px: 130 });
    b.paint(wx, 0.013, 3.5, 2.6, 2.3, (c, w, h) => { c.strokeStyle = 'rgba(178,58,40,.75)'; c.lineWidth = 7; c.setLineDash([22, 14]); c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.44, h * 0.44, 0, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(178,58,40,.6)'; c.font = `700 ${h * 0.13}px ${COND}`; c.textAlign = 'center'; c.fillText('ONE PERSON', w / 2, h * 0.56); }, { rotX: -PI / 2, px: 55 });
    b.tube([[wx + 1, 0.05, 2.2], [wx + 1.3, 0.03, 3], [wx + 0.7, 0.03, 3.6], [wx + 1.4, 0.03, 4.2]], 0.02, '#c08a2e', { sides: 5 }); // a safety line that was tied to somebody
    b.box(wx, 3.3, 1.8, 0.5, 0.12, 0.5, '#2a2f34', { solid: false }); b.sphere(wx, 3.24, 2.1, 0.1, '#ffe4b8', { glow: 0.6, detail: 10 }); b.light({ at: [wx, 3.15, 2.5], color: AMBER, power: 13, range: 11, aim: [wx - 0.3, 0, 4.2], angle: 1.05, halo: 1.3 });
    // Door panel
    const px = -9.1; b.box(px, 0, 1.85, 0.95, 1.05, 0.5, '#3d444b', { finish: 'satin', grain: 'rust', bevel: 0.03, solid: true }); b.box(px, 1.05, 1.78, 0.95, 0.66, 0.34, '#4b535b', { finish: 'satin', bevel: 0.03, solid: false }); b.box(px, 1.74, 1.98, 1.15, 0.05, 0.72, '#2a2f34', { solid: false }); drift(b, px, 1.98, 0.6, 0.12, 0.4, 0, SNOW, 1.79);
    b.screen(px - 0.13, 1.42, 1.96, 0.54, 0.4, (c, w, h, t, m) => { c.fillStyle = '#0b0f0c'; c.fillRect(0, 0, w, h); c.fillStyle = m === 'sunrise' ? '#ff9a4d' : '#e8b45a'; c.font = `600 ${h * 0.15}px ${COND}`; c.fillText('EASTERN DOORS', w * 0.06, h * 0.19); c.font = `700 ${h * 0.3}px ${COND}`; const s = start ?? GAP[m] ?? 4; c.fillText(`${s.toFixed(1)} m OPEN`, w * 0.06, h * 0.5); c.font = `600 ${h * 0.13}px ${COND}`; c.fillText('MOTOR   NO POWER', w * 0.06, h * 0.72); if (t % 1.4 < 0.9) c.fillText('USE MANUAL DRIVE OUTSIDE', w * 0.06, h * 0.9); }, { fps: 2, px: 300, power: 1.1 });
    for (let i = 0; i < 12; i++) b.box(px + 0.27 + (i % 3) * 0.075, 1.26 + Math.floor(i / 3) * 0.075, 1.96, 0.055, 0.055, 0.02, '#aeb4b6', { solid: false }); b.sphere(px + 0.35, 1.62, 1.97, 0.022, '#ff5a38', { glow: 1, ch: 'alarm', detail: 7 }); b.sign('SAY YOUR NAME', px, 2.05, 1.66, 0.9, 0.22, { bg: '#20262b', fg: '#d8cfb4', px: 150 }); b.box(px + 0.68, 1.3, 1.66, 0.16, 0.34, 0.1, '#23282d', { solid: false }); for (let i = 0; i < 5; i++) b.box(px + 0.68, 1.36 + i * 0.045, 1.72, 0.11, 0.015, 0.01, '#596068', { solid: false });
    b.box(px, 3.3, 1.8, 0.5, 0.12, 0.5, '#2a2f34', { solid: false }); b.sphere(px, 3.24, 2.1, 0.1, '#ffe4b8', { glow: 0.6, detail: 10 }); b.light({ at: [px, 3.15, 2.5], color: AMBER, power: 13, range: 11, aim: [px + 0.3, 0, 4.2], angle: 1.05, halo: 1.3 }); b.tube([[px, 3.4, 1.7], [px + 0.8, 6, 1.68], [px + 0.6, 12, 1.68], [px + 0.6, 16.4, 1.7]], 0.04, '#23282d');
    b.paint(px - 1.35, 1.75, 1.66, 1.0, 0.95, (c, w, h) => { c.fillStyle = 'rgba(216,196,150,.8)'; c.font = `600 ${h * 0.17}px ${HAND}`; ['Iris,', 'we are', 'still here.', 'Knock back.'].forEach((s, i) => c.fillText(s, w * 0.04, h * (0.22 + i * 0.22))); }, { px: 130 });
    // Floodlights at the top. One is dead.
    for (const s of [-1, 1]) { b.box(s * 5.4, 16.1, 2.2, 0.9, 0.55, 0.5, '#2a2f34', { finish: 'satin', solid: false, rotX: 0.5 }); b.box(s * 5.4, 16.12, 2.46, 0.76, 0.42, 0.06, s > 0 ? '#e9f2ff' : '#3b4147', { solid: false, rotX: 0.5, glow: s > 0 ? 0.8 : 0 }); }
    b.light({ at: [5.4, 15.9, 2.9], color: '#c9dcff', power: 90, range: 26, aim: [2, 0, 7], angle: 0.62, halo: 3.4 }); b.shaft([5.4, 16, 2.7], [2.6, 0, 7], 0.8, 0.8, '#b9d0ff', 0.09, 'main', 7);
    for (let i = 0; i < 5; i++) b.at(b.rand(-6, 6), 0, 2.2 + b.rand(0, 1.2), b.rand(0, 6), () => b.box(0, 0, 0, b.rand(0.2, 0.5), b.rand(0.1, 0.22), b.rand(0.2, 0.4), '#8ea0b2', { grain: 'snow', solid: false, bevel: 0.04, rotZ: 0.3 }));
  });
  // Bags people put down before they went in
  crate(b, FACE + 1, 0, 3.9, 0.7, 0.5, 0.5, '#59503c', { rotY: 0.2, text: 'SEEDS' }); for (const [x, z, c, a] of [[-12.6, -2.9, '#5a2f2a', 0.4], [-12.1, -3.5, '#2e4450', 1.3], [-13.1, 3.1, '#5b5a4b', 0.2]] as const) b.at(x, 0, z, a, () => { b.box(0, 0, 0, 0.62, 0.42, 0.24, c, { grain: 'fabric', bevel: 0.05, solid: false }); b.box(0, 0.42, 0, 0.2, 0.05, 0.03, '#1d2023', { solid: false }); b.box(0, 0.41, 0, 0.58, 0.05, 0.2, '#c3cfdc', { grain: 'snow', bevel: 0.02, solid: false }); });
  sheetBody(b, -12.7, 5.4, 0.35, '#8a94a0'); b.box(-12.4, 0, 4.1, 0.28, 0.02, 0.2, '#3a2f26', { grain: 'leather', solid: false, rotY: 0.4 }); drift(b, -13.3, 5.6, 0.7, 0.22, 1.5);
}

function hatch(b: SetBuilder): void {
  b.at(FACE - 0.3, 0, 20.4, PI / 2, () => {
    b.box(0, 0, -0.4, 3.4, 3.1, 1.6, CONC, { grain: 'concrete', solid: true }); b.box(0, 3.1, 0, 3.8, 0.3, 2.2, '#565c63', { grain: 'concrete', solid: false, occlude: true }); drift(b, 0, 0, 1.9, 0.45, 1, 0, SNOW, 3.38); icicles(b, -1.8, 1.8, 3.12, 1.05, 0.55, 16);
    b.box(0, 0.05, 0.44, 1.24, 2.18, 0.1, '#2c3238', { finish: 'satin', solid: false, bevel: 0.03 }); b.box(0, 0.12, 0.5, 1.02, 1.98, 0.1, '#7d5a30', { finish: 'satin', grain: 'rust', solid: false, bevel: 0.04 }); b.cyl(0, 1.55, 0.5, 0.12, 0.12, '#1a1e22', { rotX: PI / 2, solid: false, sides: 14 }); b.sphere(0, 1.62, 0.57, 0.09, '#ffdca4', { glow: 0.5, squash: 1, detail: 10 }); wheel(b, 0, 0.98, 0.66, 0.24, '#b7bcbf', { spokes: 4, finish: 'metal' }); for (const y of [0.4, 1.7]) b.box(-0.56, y, 0.56, 0.14, 0.2, 0.12, '#3b4148', { solid: false, finish: 'metal' });
    b.sign('HATCH 4\nONE AT A TIME', 1.18, 2.0, 0.42, 0.72, 0.4, { bg: '#20262b', fg: '#d8cfb4', px: 160 }); b.box(0, 2.42, 0.6, 0.34, 0.16, 0.22, '#2a2f34', { solid: false }); b.sphere(0, 2.4, 0.66, 0.075, '#ffe0ae', { glow: 0.8, detail: 9 }); b.light({ at: [0, 2.3, 0.95], color: AMBER, power: 11, range: 9, halo: 1.2 }); b.box(0, 0, 0.75, 1.3, 0.03, 0.7, '#545b62', { finish: 'metal', solid: false }); b.paint(-1.15, 1.35, 0.42, 0.7, 0.9, (c, w, h) => { c.fillStyle = 'rgba(222,216,196,.8)'; c.font = `600 ${h * 0.2}px ${HAND}`; ['knock', '3 times', 'then', 'wait'].forEach((s, i) => c.fillText(s, w * 0.05, h * (0.2 + i * 0.23))); }, { px: 130 });
  });
  b.at(-13.1, 0, 22.6, 0.9, () => { b.box(0, 0.26, 0, 0.5, 0.05, 1.7, '#7a5f3c', { grain: 'wood', solid: false }); for (const s of [-0.24, 0.24]) b.tube([[s, 0.06, -0.9], [s, 0.05, 0.8], [s, 0.3, 1.15]], 0.025, '#8d6c42', { grain: 'wood', sides: 5 }); b.box(0, 0.31, -0.2, 0.46, 0.3, 0.9, '#4d5a45', { grain: 'fabric', bevel: 0.08, solid: false }); b.tube([[-0.24, 0.5, -0.5], [0, 0.63, -0.2], [0.24, 0.5, 0.1]], 0.012, '#c0a060', { sides: 4 }); });
}

// ------------------------------------------------------------------ Flight 702
function wreck(b: SetBuilder): THREE.Matrix4 {
  const yaw = PI + 0.25; let m = new THREE.Matrix4();
  b.at(27, -1.95, 12, yaw, () => { const g = b.mover(() => buildPlane(b, { gear: false, door: true, lights: true, snow: true, blockers: false, halos: false })); g.rotateZ(0.045); g.rotateX(0.018); g.updateMatrix(); m = g.matrix.clone(); });
  const W = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(m), blk = (p: THREE.Vector3, r: number, y0: number, y1: number, walk = true) => { b.occluders.push(new THREE.Box3(new THREE.Vector3(p.x - r, y0, p.z - r), new THREE.Vector3(p.x + r, y1, p.z + r))); if (walk) b.wall(p.x - r, p.z - r, p.x + r, p.z + r); };
  for (let z = -18; z <= 18; z += 2.4) { const p = W(0, 5.5, z), r = z > 14 ? 1.75 - (z - 14) * 0.32 : z < -9 ? 1.75 + (z + 9) * 0.13 : 1.75; blk(p, r, z < -9 ? (-9 - z) * 0.14 : -0.5, z > 14 ? p.y - (z - 14) * 0.45 : p.y - 0.15); }
  for (let y = 5.6; y < 10; y += 1) blk(W(0, y, -11.2 - (y - 5.6) * 1.05), 0.9, y - 2.4, y - 1.2, false); for (const s of [1, -1]) for (let i = 0; i < 9; i += b.q === 'high' ? 1 : 2) blk(W(s * (2.6 + i * 1.75), 3, 4.4 - i * 0.85), 1.1, 0.3 + i * 0.1, 0.95 + i * 0.12);
  // Door, slide, light
  const door = W(1.95, 3.36, 13.5), out = W(8.4, 1.95, 13.5).sub(W(1.95, 1.95, 13.5)).setY(0).normalize(), foot = door.clone().addScaledVector(out, 4.4).setY(0.05), sa = Math.atan2(out.x, out.z), len = Math.hypot(4.4, door.y);
  b.at((door.x + foot.x) / 2, 0, (door.z + foot.z) / 2, sa, () => { const t = Math.atan2(door.y, 4.4), my = door.y / 2; b.box(0, my - 0.05, 0, 1.15, 0.12, len, '#8b8f86', { rotX: t, grain: 'fabric', solid: false, bevel: 0.05 }); for (const s of [-0.62, 0.62]) b.cyl(s, my + 0.1 - len / 2, 0, 0.16, len, '#a8a89a', { rotX: PI / 2 + t, grain: 'fabric', solid: false, sides: 10 }); b.paint(0, my + 0.1, 0.1, 0.8, len * 0.6, (c, w, h) => { c.fillStyle = 'rgba(214,226,238,.7)'; for (let i = 0; i < 30; i++) c.fillRect(b.rand(0, w), b.rand(0, h), b.rand(4, 20), b.rand(3, 9)); feather(c, w, h); }, { rotX: t - PI / 2, px: 50 }); });
  b.wall(Math.min(door.x, foot.x) + 0.6, Math.min(door.z, foot.z) - 0.3, door.x, Math.max(door.z, foot.z) + 0.8); b.light({ at: [door.x + out.x * 1.6, door.y + 1.5, door.z + out.z * 1.6], color: '#ffd9a0', power: 4.5, range: 10, halo: 1.3 }); b.light({ at: [foot.x, 1.7, foot.z + 0.4], color: '#ffd9a0', power: 4, range: 7 });
  for (let i = 0; i < 9; i++) { const p = W(3.2, 3.9, 10 - i * 2.4); b.light({ at: [p.x, p.y, p.z], color: '#ffe0b0', power: 1.6, range: 6, ch: 'accent', shadow: false }); }
  // Lamps that still work, because nobody could decide to switch them off
  const lamp = (p: V3, c: string, s: number, ch: 'main' | 'alarm' = 'main') => { const w = W(...p); b.halo(w.x, w.y, w.z, s, c, ch); }; lamp(LAMPS.red, '#ff3524', 1.8); lamp(LAMPS.green, '#33ff74', 1.8); lamp(LAMPS.tail, '#ffffff', 1.2); lamp(LAMPS.beaconTop, '#ff2a1c', 3.2, 'alarm'); for (const l of LAMPS.landing) lamp(l, '#fff3d8', 2);
  const from = W(LAMPS.landing[0][0], LAMPS.landing[0][1], LAMPS.landing[0][2]), to = W(5.4, 1.5, 32); b.light({ at: [from.x, from.y + 0.5, from.z], color: '#fff0d0', power: 70, range: 34, aim: [to.x, 0, to.z], angle: 0.3, shadow: false }); b.shaft([from.x, from.y + 0.15, from.z], [to.x, 0.6, to.z], 0.5, 0.5, '#ffeccb', 0.16, 'main', 9);
  // Snow has started to take it
  const heaps: [number, number, number, number, number][] = [[2.4, 6, 3.2, 1.1, 4], [6.6, 7.4, 3, 1.25, 2.4], [3, -4, 2.6, 1.7, 5], [-2.8, 4, 3, 1.6, 8], [-2.4, -8, 2.2, 2, 5], [1.6, 17.6, 2.2, 1.0, 1.7], [-1.4, 16, 2.6, 1.5, 3.4], [2.2, -13, 2.2, 1.2, 4]]; for (const [x, z, rx, h, rz] of heaps) { const p = W(x, 1.95, z); drift(b, p.x, p.z, rx, h, rz, yaw); } b.wall(17.2, 2.7, 21.6, 7.4);
  return m;
}

// ------------------------------------------------------------------ people who trusted the sun
function camp(b: SetBuilder): void {
  // They put their chairs in one row to see it together.
  const seat = (z: number, c: string, who: string | null, x = 4.4) => b.at(x, 0, z, PI / 2 + b.rand(-0.1, 0.1), () => {
    const L = { solid: false, finish: 'metal' } as const; b.box(0, 0.4, 0, 0.48, 0.035, 0.42, c, { grain: 'fabric', solid: false }); b.box(0, 0.6, -0.24, 0.48, 0.32, 0.025, c, { grain: 'fabric', solid: false, rotX: -0.14 }); for (const s of [-0.23, 0.23]) { bar(b, [s, 0, 0.2], [s, 0.42, -0.2], 0.022, '#8f979d', L); bar(b, [s, 0, -0.24], [s, 0.42, 0.2], 0.022, '#8f979d', L); bar(b, [s, 0.42, -0.2], [s, 0.95, -0.28], 0.022, '#8f979d', L); }
    if (who) b.at(0, 0, 0.02, 0, () => covered(b, who, z, true)); else { cloth(b, 0, 0.44, 0, 0.46, 0.4, '#4a5a68', { h: 0.12 }); b.sphere(0, 0.52, 0, 0.18, '#d3dde8', { squash: 0.25, detail: 8 }); }
  });
  seat(14.4, '#3f5a4a', '#5a4a44'); seat(15.4, '#3f5a4a', '#6b6f76'); seat(16.4, '#7a4630', null); seat(17.4, '#3f5a4a', '#4c5a50'); seat(18.4, '#2e4a62', '#6c5648'); seat(19.4, '#2e4a62', '#58606c'); b.wall(4.0, 14, 4.95, 19.8);
  sheetBody(b, 2.0, 20.7, 1.2, '#7c848c'); sheetBody(b, 1.5, 22.0, 1.35, '#8a8a80'); for (let i = 0; i < 3; i++) flag(b, 0.2 + i * 1.7, 23.3, '#c06a2a', (i - 1) * 0.05);
  // The banner
  for (const z of [13.2, 20.6]) { b.cyl(7.7, 0, z, 0.045, 2.7, '#77684a', { grain: 'wood', solid: false, sides: 7 }); b.tube([[7.7, 2.6, z], [8.6, 0, z + (z > 16 ? 0.8 : -0.8)]], 0.01, '#b9b09a', { sides: 4 }); }
  for (const [rot, o] of [[-PI / 2, -0.03], [PI / 2, 0.03]] as const) b.paint(7.7 + o, 2.1, 16.9, 7.2, 0.95, (c, w, h) => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(w / 2, h * 0.24, w, 0); c.lineTo(w * 0.995, h * 0.76); c.quadraticCurveTo(w / 2, h, 0, h * 0.76); c.clip(); c.fillStyle = rot < 0 ? '#a7a291' : '#8d897b'; c.fillRect(0, 0, w, h); if (rot < 0) { c.fillStyle = '#8a3a22'; c.font = `700 ${h * 0.44}px ${HAND}`; c.textAlign = 'center'; c.fillText('THIRD DAWN - IT IS SAFE', w / 2, h * 0.68, w * 0.92); } c.fillStyle = 'rgba(220,230,240,.5)'; for (let i = 0; i < 16; i++) c.fillRect(b.rand(0, w), h * b.rand(0.6, 1), b.rand(8, 40), 3); }, { rotY: rot, px: 95, finish: 'matte' });
  // Tents
  for (const [x, z, yaw, c] of [[-1.6, 20.6, 0.4, '#8a5a2a'], [7.6, 23.6, -0.5, '#4c5c49'], [7.4, 10.4, 1.7, '#8a5a2a']] as const) b.at(x, 0, z, yaw, () => { const g = (p: number[]) => { const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); k.computeVertexNormals(); return k; }; const w = 1.15, h = 1.5, l = 1.35; for (const s of [1, -1]) { const q = [s * w, 0, l, s * w, 0, -l, 0, h, -l, s * w, 0, l, 0, h, -l, 0, h, l], r = [s * w, 0, l, 0, h, -l, s * w, 0, -l, s * w, 0, l, 0, h, l, 0, h, -l]; b.geo(g(s > 0 ? q : r), 0, 0, 0, c, { grain: 'fabric' }); b.geo(g([0, h, s * l, s > 0 ? -w : w, 0, s * l, s > 0 ? w : -w, 0, s * l]), 0, 0, 0, s > 0 ? '#23201c' : c, { grain: 'fabric' }); drift(b, s * 1.2, 0, 0.75, 0.62, 1.5); b.tube([[0, h, s * l], [0, 0, s * (l + 1)]], 0.01, '#b9b09a', { sides: 4 }); } b.cyl(0, 0, l, 0.022, h, '#8f979d', { solid: false, sides: 6 }); const p = b.world(0, 0, 0); b.wall(-1, -1.1, 1, 1.1); b.occluders.push(new THREE.Box3(new THREE.Vector3(p.x - 0.7, 0, p.z - 0.7), new THREE.Vector3(p.x + 0.7, 1.1, p.z + 0.7))); });
  // A small table with cups, a camera that points at the horizon, a lamp that somebody lit again
  b.at(6.0, 0, 21.3, 0.3, () => { b.box(0, 0.62, 0, 1.0, 0.04, 0.6, '#6d5434', { grain: 'wood', solid: false }); for (const s of [-1, 1]) { bar(b, [s * 0.42, 0, 0.26], [s * 0.42, 0.62, -0.24], 0.03, '#8f979d'); bar(b, [s * 0.42, 0, -0.26], [s * 0.42, 0.62, 0.24], 0.03, '#8f979d'); } for (let i = 0; i < 6; i++) mug(b, -0.36 + i * 0.12, 0.66, 0.12 + (i % 2) * 0.1, ['#b8432f', '#d8cfb4', '#3f6a72'][i % 3], i === 4); b.cyl(0.36, 0.66, -0.08, 0.06, 0.28, '#7a8a86', { finish: 'metal', solid: false }); b.wall(-0.4, -0.3, 0.4, 0.3); b.box(-0.2, 0.66, -0.14, 0.3, 0.1, 0.2, '#5a2f2a', { solid: false }); });
  b.at(6.6, 0, 18.0, PI / 2, () => { for (const a of [0, 2.1, 4.2]) rod(b, [0, 1.3, 0], [Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42], 0.014, '#24282c'); b.box(0, 1.3, 0, 0.16, 0.13, 0.12, '#17191c', { solid: false, finish: 'satin' }); b.cyl(0, 1.33, 0.1, 0.045, 0.1, '#24282c', { rotX: PI / 2, solid: false, sides: 12, finish: 'gloss' }); b.box(0, 1.43, 0, 0.17, 0.03, 0.13, '#d3dde8', { solid: false }); });
  b.cyl(3.4, 0, 16.4, 0.085, 0.2, '#3b2f26', { finish: 'metal', solid: false }); b.sphere(3.4, 0.25, 16.4, 0.07, '#ffd9a0', { glow: 0.6, detail: 9 }); b.light({ at: [3.4, 0.95, 16.4], color: '#ffb56a', power: 3.4, range: 8 });
  b.light({ at: [7.0, 0.7, 10.6], color: '#ffb56a', power: 2.5, range: 5 }); b.halo(3.4, 0.27, 16.4, 0.9, '#ffb56a');
}

// ------------------------------------------------------------------ mast, cover, small things
function mast(b: SetBuilder): void {
  const lo = b.q === 'low', X = 5.4, Z = -17.4, H = 27, L = { finish: 'metal', solid: false } as const, w = (y: number) => 0.62 - (y / H) * 0.36, n = lo ? 9 : 16;
  b.box(X, -0.2, Z, 2.2, 0.42, 2.2, CONC, { grain: 'concrete', solid: true, bevel: 0.05 }); b.wall(X - 0.8, Z - 0.8, X + 0.8, Z + 0.8); for (const a of [-1, 1]) for (const c of [-1, 1]) bar(b, [X + a * w(0), 0.2, Z + c * w(0)], [X + a * w(H), H, Z + c * w(H)], 0.085, '#6d3028', { ...L, seg: 14 });
  for (let i = 0; i < n; i++) { const y0 = 0.2 + (i / n) * (H - 0.2), y1 = 0.2 + ((i + 1) / n) * (H - 0.2), a = w(y0), c = w(y1), k = i % 4 < 2 ? '#7c3529' : '#a7adb0'; for (const s of [-1, 1]) { bar(b, [X - a, y0, Z + s * a], [X + c, y1, Z + s * c], 0.04, k, { ...L, seg: 1 }); bar(b, [X + s * a, y0, Z + a], [X + s * c, y1, Z - c], 0.04, k, { ...L, seg: 1 }); bar(b, [X - c, y1, Z + s * c], [X + c, y1, Z + s * c], 0.04, k, { ...L, seg: 1 }); bar(b, [X + s * c, y1, Z - c], [X + s * c, y1, Z + c], 0.04, k, { ...L, seg: 1 }); } }
  for (const [a, y, r] of [[0.7, 17, 9], [2.8, 17, 9], [4.9, 17, 9], [0.7, 26, 13], [2.8, 26, 13], [4.9, 26, 12]] as const) { const gx = X + Math.sin(a) * r, gz = Z + Math.cos(a) * r; b.tube([[X, y, Z], [(X + gx) / 2, y * 0.47, (Z + gz) / 2], [gx, 0.1, gz]], 0.016, '#8f979d', { sides: 4 }); b.box(gx, -0.1, gz, 0.4, 0.3, 0.4, CONC, { grain: 'concrete', solid: false }); if (!lo) for (let i = 1; i < 4; i++) b.sphere(X + ((gx - X) * i) / 4, y * (1 - i / 4) - y * 0.012 * i * (4 - i) + 0.1, Z + ((gz - Z) * i) / 4, 0.06, '#c4d2df', { detail: 5 }); }
  for (const [y, a, r] of [[21, 0.4, 0.75], [18.6, 2.2, 0.6], [23.4, 4.4, 0.55]] as const) b.at(X, y, Z, a, () => { b.lathe([[0.02, 0], [r * 0.55, 0.06], [r, 0.24]], 0, 0, 0.6, '#9aa2a8', { rotX: PI / 2, sides: 16, finish: 'satin' }); b.lathe([[r, 0.24], [r * 0.55, 0.07], [0.02, 0.01]], 0, 0, 0.62, '#c6ccd0', { rotX: PI / 2, sides: 16, finish: 'satin' }); rod(b, [0, 0, 0.6], [0, 0, 1.05], 0.02, '#3b4148'); });
  for (let i = 0; i < 4; i++) b.cyl(X + (i % 2 ? 0.2 : -0.2), H, Z + (i > 1 ? 0.2 : -0.2), 0.012, 2 + i * 0.4, '#d6dcdf', { solid: false, sides: 4 }); b.sphere(X, H + 0.25, Z, 0.17, '#ff3b22', { glow: 1, ch: 'alarm', detail: 10 }); b.halo(X, H + 0.25, Z, 7, '#ff3a22', 'alarm'); b.light({ at: [X, H + 0.3, Z], color: '#ff4a30', power: 60, range: 34, ch: 'alarm', shadow: false }); b.sphere(X + 0.45, 13, Z + 0.45, 0.09, '#ff3b22', { glow: 1, ch: 'alarm', detail: 7 }); b.halo(X + 0.45, 13, Z + 0.45, 2.4, '#ff3a22', 'alarm');
  // Its box: the wires were cut, and tied together again
  b.at(X, 0, Z + 1.35, 0, () => { b.box(0, 0.55, 0, 0.8, 1.05, 0.34, '#59626b', { finish: 'satin', grain: 'panel', bevel: 0.02, solid: true }); b.box(0, 0.6, 0.18, 0.66, 0.94, 0.01, '#14181b', { solid: false }); b.box(-0.66, 0.6, 0.38, 0.03, 0.94, 0.66, '#6a747d', { finish: 'satin', solid: false, rotY: 0.45 }); for (const s of [-0.34, 0.34]) b.box(s, 0, 0, 0.07, 0.6, 0.07, '#3b4148', { solid: false });
    for (let i = 0; i < 4; i++) { b.box(-0.2 + i * 0.13, 1.18, 0.2, 0.09, 0.2, 0.05, ['#2a2f34', '#7c3529', '#2a2f34', '#8a8f55'][i], { solid: false }); b.tube([[-0.2 + i * 0.13, 1.18, 0.22], [-0.24 + i * 0.16, 0.98, 0.28], [-0.16 + i * 0.1, 0.72, 0.21]], 0.011, ['#b5542a', '#c9a23a', '#2f6a8a', '#d6d6cc'][i], { sides: 5 }); } b.sphere(0.25, 1.42, 0.2, 0.02, '#ffb04a', { glow: 1, detail: 7 }); b.tube([[0.1, 0.95, 0.24], [0.16, 0.92, 0.28], [0.2, 0.96, 0.24]], 0.03, '#d2d0c4', { grain: 'fabric' }); b.box(0, 1.62, 0.04, 0.92, 0.05, 0.5, '#3b4148', { solid: false }); b.sphere(0, 1.5, 0.34, 0.05, '#ffe4b8', { glow: 0.7, detail: 8 }); b.light({ at: [0, 1.55, 0.65], color: AMBER, power: 7, range: 7, halo: 0.8 }); b.sign('LAST VOICE NORTH\nDO NOT SWITCH OFF', 0, 0.86, 0.19, 0.5, 0.18, { bg: null, fg: '#cfc6a8', px: 200 }); });
  b.tube([[X, 0.4, Z + 1.3], [2.8, 0.02, -13.4], [-3, 0.02, -13.2], [-9.4, 0.02, -12.8], [-14.3, 0.4, -12.6]], 0.03, '#17191c', { sides: 5 });
}
function cover(b: SetBuilder): void {
  // Low walls of cut snow. The people who walked between the camp and the doors at dawn built them, then walked without them.
  b.at(-5.0, 0, -5.6, PI / 2, () => snowWall(b, 3.4, 1.6, 1)); b.at(-5.0, 0, 4.0, PI / 2, () => snowWall(b, 3.6, 1.6, 2)); b.at(-5.0, 0, 14.2, PI / 2, () => snowWall(b, 3.6, 1.2, 3)); b.at(7.0, 0, -5.4, PI / 2, () => snowWall(b, 3.4, 1.6, 4)); b.at(7.0, 0, 3.2, PI / 2, () => snowWall(b, 2.6, 1.2, 5));
  for (const [x, z, s, h] of [[1.4, -13.2, 1.9, 1.5], [14.9, -6.9, 2.6, 1.6], [15, -13.6, 3.6, 2.2], [2.4, 9.4, 1.5, 1.1], [-5.2, -16.4, 2.4, 2.1], [18.2, -21.8, 5, 2.8], [22.8, -18.6, 4.4, 2.2], [24.4, -8.4, 2.8, 1.1]] as const) rock(b, x, 0, z, s, h, s * 1.1, { detail: b.q === 'high' ? 4 : 3 });
  // Fuel cache under a tarpaulin
  b.at(-4.4, 0, -11.2, 0.2, () => { const c = ['#7a3a24', '#3f5a6a', '#7a3a24', '#4c5a42', '#3f5a6a']; c.forEach((k, i) => drum(b, (i % 3) * 0.64 - 0.6, i > 2 ? 0.6 : 0, k)); b.box(0.05, 0.88, 0.2, 1.7, 0.06, 1.1, '#c3cfdc', { grain: 'snow', bevel: 0.03, solid: false }); b.wall(-0.95, -0.3, 1, 0.95); const p = b.world(0, 0, 0.3); b.occluders.push(new THREE.Box3(new THREE.Vector3(p.x - 0.9, 0, p.z - 0.6), new THREE.Vector3(p.x + 0.9, 0.9, p.z + 0.6))); });
  // A tracked snow vehicle that never got further
  b.at(11.2, 0, -20.4, 0.5, () => { b.box(0, 0.55, 0, 2.1, 0.7, 4.0, '#a4592a', { finish: 'satin', grain: 'rust', bevel: 0.08, solid: true }); b.box(0, 1.25, 0.55, 1.9, 1.0, 2.2, '#a4592a', { finish: 'satin', grain: 'rust', bevel: 0.12, solid: false, occlude: true }); b.box(0, 1.42, 1.67, 1.6, 0.6, 0.03, '#10151a', { finish: 'gloss', solid: false }); for (const s of [-1, 1]) { b.box(s * 0.96, 1.45, 0.6, 0.03, 0.55, 1.6, '#10151a', { finish: 'gloss', solid: false }); b.box(s * 1.15, 0, 0, 0.55, 0.62, 4.3, '#1b1e21', { grain: 'rust', bevel: 0.15, solid: false }); for (let i = 0; i < 5; i++) tyre(b, s * 1.42, -0.05, -1.5 + i * 0.75, false, 0.8, PI / 2); b.sphere(s * 0.6, 0.98, 2.02, 0.1, '#8d9297', { finish: 'gloss', detail: 8 }); } b.box(0, 2.25, 0.55, 1.95, 0.12, 2.25, '#c6d2df', { grain: 'snow', bevel: 0.05, solid: false }); drift(b, 0.4, -1.8, 1.7, 1.2, 1.7); drift(b, -1.5, 0.4, 0.9, 0.7, 2.4); });
  // Beacon: a small orange light on three legs that has been calling for a year
  b.at(3.6, 0, -5.6, 0.3, () => { for (const a of [0.2, 2.3, 4.4]) rod(b, [0, 0.92, 0], [Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], 0.018, '#c8892e'); b.box(0, 0.86, 0, 0.26, 0.3, 0.2, '#d08a2c', { finish: 'satin', bevel: 0.03, solid: false }); b.box(0, 0.94, 0.103, 0.18, 0.12, 0.01, '#15191c', { solid: false }); b.cyl(0, 1.16, 0, 0.055, 0.1, '#ff9a3c', { glow: 1, ch: 'alarm', sides: 10, solid: false }); b.halo(0, 1.22, 0, 2.6, '#ff8a2c', 'alarm'); b.light({ at: [0, 1.35, 0], color: '#ff8f3a', power: 7, range: 9, ch: 'alarm' }); b.cyl(0.1, 1.16, -0.05, 0.006, 0.7, '#22272b', { solid: false, sides: 4 }); b.box(0.42, 0, 0.35, 0.3, 0.2, 0.22, '#3a4138', { solid: false, bevel: 0.02 }); b.tube([[0.35, 0.2, 0.3], [0.2, 0.3, 0.2], [0.05, 0.88, 0.08]], 0.012, '#17191c', { sides: 4 }); });
  // Weather station
  b.at(-7.6, 0, 9.2, 0, () => { b.cyl(0, 0, 0, 0.05, 2.6, '#9aa2a8', { solid: false, sides: 8, finish: 'metal' }); for (let i = 0; i < 6; i++) b.cyl(0.0, 1.25 + i * 0.075, 0.2, 0.13, 0.03, '#d5dadd', { r2: 0.16, solid: false, sides: 12 }); b.wall(-0.2, -0.2, 0.2, 0.3); for (const a of [0.7, 2.8, 4.9]) b.tube([[0, 2, 0], [Math.sin(a) * 1.1, 0, Math.cos(a) * 1.1]], 0.006, '#8f979d', { sides: 4 }); });
  // The way home, marked with flags, from the camp to the hatch and to the doors
  for (let i = 0; i < 6; i++) flag(b, 1.4 - i * 2.5, 21.2 + Math.sin(i) * 0.4, i % 2 ? '#c06a2a' : '#1f2326', b.rand(-0.09, 0.09)); for (let i = 0; i < 4; i++) flag(b, 2.6 - i * 2.1, 9.2 - i * 2.2, i % 2 ? '#c06a2a' : '#1f2326', b.rand(-0.09, 0.09));
  b.cyl(-3.3, 0.02, -16.8, 0.06, 1.5, '#8f979d', { solid: false, sides: 6, rotZ: PI / 2 - 0.05 }); crate(b, 13.6, 0, -9.2, 1.0, 0.7, 0.7, '#4c5a42', { rotY: 0.3, text: 'FLIGHT 702' }); crate(b, 15.8, 0, 1.9, 0.7, 0.45, 0.5, '#6b5a34', { rotY: -0.4 }); cloth(b, 16.4, 0, -4.2, 0.9, 0.6, '#6d2d2b', { h: 0.12 });
}

export default defineSet({
  id: 'meridian_ext', surface: 'snow',
  moods: {
    night: { ch: { main: 1, accent: [1, '#b4cbf0'], alarm: 1, sun: 0 }, fx: { alarm: 'pulse' }, ambient: ['#4c6a99', '#2c3b52', 0.2], fog: ['#0c1a30', 34, 330], exposure: 1.2, snow: 0.35, key: 1, bloom: 0.5, grade: { tint: '#eaf3ff', contrast: 1.06, saturation: 1.02 }, sky: { top: '#02050d', mid: '#071428', horizon: '#16304f', stars: 1.5, glow: { dir: [MOON.x, MOON.y, MOON.z], color: '#c4d8ff', size: 0.05, power: 0.9 } } },
    firstlight: { ch: { main: 0.85, accent: [0.42, '#b6b2e6'], alarm: 1, sun: [0.012, '#ff9a5a'] }, fx: { alarm: 'pulse' }, ambient: ['#5e6aa8', '#4a3a4c', 0.24], fog: ['#2f2a42', 34, 380], exposure: 1.15, snow: 0.3, key: 0.5, bloom: 0.55, grade: { tint: '#fff3ee', contrast: 1.07, saturation: 1.08 }, sky: { top: '#050a1d', mid: '#101a3c', horizon: '#33294a', stars: 0.7, glow: { dir: [1, -0.05, 0], color: '#ff7a3c', size: 0.3, power: 0.3 } } },
    sunrise: { ch: { main: 0.4, accent: [0.12, '#ffdcc0'], alarm: 0.8, sun: 1 }, fx: { alarm: 'pulse' }, ambient: ['#6d8cd2', '#54597a', 0.3], fog: ['#e5bd8c', 60, 520], exposure: 0.98, snow: 0.35, key: 0.6, bloom: 0.65, grade: { tint: '#fff8ea', contrast: 1.12, saturation: 0.98 }, sky: { top: '#5a83c0', mid: '#c4b49c', horizon: '#ffd79a', glow: { dir: [SUN.x, SUN.y, SUN.z], color: '#fff0c8', size: 0.04, power: 3.2 } } },
  },
  build(b) {
    b.far = 420; b.probe(4, 5, 2);
    land(b); wall(b); doors(b); hatch(b); wreck(b); camp(b); mast(b); cover(b);
    b.sun([-MOON.x, -MOON.y, -MOON.z], '#cfdef8', 0.85, 'accent'); b.sun([-SUN.x, -SUN.y, 0], '#ffc474', 3.1, 'sun');
    b.key([50, 32, 33], [-3, 0, 0], '#ffffff', 5, 0.36); { const c = new THREE.Vector3(-3, 0, 0); keyByMood(b, { night: { from: new THREE.Vector3(44, 28, 30), to: c, color: '#a9c6ff' }, firstlight: { from: new THREE.Vector3(48, 16, 6), to: c, color: '#c79ab0' }, sunrise: { from: new THREE.Vector3(56, 9.5, 0), to: c, color: '#ffdca0' } }); }
    polarSky(b, SUN, { night: { aurora: 1, fire: 0, halo: 0 }, firstlight: { aurora: 0.05, fire: 1, halo: 0 }, sunrise: { aurora: 0, fire: 0.25, halo: 1 } });
    // Light bars on the snow
    const barOf = stamp(b, 8, 8, 24, (c, w, h) => { for (let i = 0; i < 26; i++) { const y = b.rand(0.06, 0.94) * h, t = b.rand(0.02, 0.09) * h, g = c.createLinearGradient(0, y - t, 0, y + t); g.addColorStop(0, 'rgba(255,226,170,0)'); g.addColorStop(0.5, `rgba(255,226,170,${b.rand(0.12, 0.3)})`); g.addColorStop(1, 'rgba(255,226,170,0)'); c.fillStyle = g; c.fillRect(w * b.rand(0, 0.2), y - t, w * b.rand(0.6, 1), t * 2); } feather(c, w, h); });
    for (const z of ZONES) { b.sunZone(z); const w = z.x1 - z.x0, d = z.z1 - z.z0, cz = (z.z0 + z.z1) / 2; barOf.put((z.x0 + z.x1) / 2, 0.014, cz, w * 1.12, d * 1.05, { rotX: -PI / 2, glow: 0.3, ch: 'sun', finish: 'matte' }); b.shaft([z.x1 + 9, 3.2, cz], [z.x0 - 1, 0.2, cz], 2, d * 0.8, '#ffe2ae', 0.05, 'sun', 1.05); }
    // Footprints: many people went towards the doors, a few came back
    const step = stamp(b, 1.2, 0.5, 60, (c, w, h) => { c.fillStyle = 'rgba(66,86,112,.5)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(w * (0.12 + i * 0.25), h * (i % 2 ? 0.68 : 0.32), w * 0.075, h * 0.12, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(w * (0.045 + i * 0.25), h * (i % 2 ? 0.68 : 0.32), w * 0.035, h * 0.09, 0, 0, 7); c.fill(); } }), trail = (p: [number, number][]) => { for (let i = 1; i < p.length; i++) { const [x0, z0] = p[i - 1], [x1, z1] = p[i], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(l / 1.2)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; step.put(x0 + (x1 - x0) * t, 0.011, z0 + (z1 - z0) * t + b.rand(-0.1, 0.1), 1.2, 0.5, { rotX: -PI / 2, rotY: Math.atan2(-(z1 - z0), x1 - x0) }); } } };
    trail([[16.6, -0.4], [9, -2.4], [2, -1], [-5, 0.4], [-11, 0.6]]); trail([[16.4, -1.4], [8, -3.4], [0, -2.6], [-11, -0.6]]); trail([[3, 14], [0, 8.6], [-6, 6.8], [-10.6, 8.4]]); trail([[-8, 1], [-10.6, -5], [-10.8, -8.8]]); trail([[2, 21.9], [-6, 20.8], [-12, 20.4]]); trail([[15, -4], [9, -9.6], [6, -13.8]]);
    drift(b, -15, -11, 1.6, 1, 1.4);

    // ---- places
    b.walk(-13.9, -22.4, 9.2, 24.4); b.walk(9, -22.4, 20.4, 5); b.walk(20, -17, 23, -11);
    b.mark('doors', [-9.6, 0, -0.9], [-4, 0.4]); b.mark('panel', [-11.4, 0, 8.4], [-13.4, 9.1]); b.mark('mast', [5.0, 0, -14.4], [1.5, -8]); b.mark('aircraft', [16.0, 0, -2.3], [9, -1.5]); b.mark('ridge', [21.4, 0, -13.4], [40, -9]); b.mark('side_hatch', [-12.2, 0, 19.6], [-9, 18.6]); b.mark('camp', [2.4, 0, 15.6], [-2, 13]); b.mark('center', [3.6, 0, 0.6], [-4, 0]);
    b.spot('door_panel', [-13.9, 1.4, 9.1], [-12.7, 9.1]); b.spot('mast_box', [5.4, 1.2, -15.9], [5.4, -14.7]); b.spot('side_hatch', [-14, 1.2, 20.4], [-12.8, 20.4]); b.spot('frozen_camp', [4.4, 0.8, 16.4], [3.2, 17.4], 2.4); b.spot('manual_wheel', [-13.3, 1.4, -9.3], [-12.2, -9.4]); b.spot('body_sheet', [-12.7, 0.3, 5.4], [-11.4, 5.6]); b.spot('beacon', [3.6, 1.1, -5.6], [4.0, -4.6]);
    b.view('wide', [32, 8, -17.5], [-6, 8, 1.4], 49); b.view('doors', [4.4, 1.05, -0.9], [-15, 7.6, 0], 56); b.view('mast', [-3.6, 1.0, -8.6], [6.4, 10.5, -18.4], 56); b.view('horizon', [-3.4, 2.1, -9.7], [30, 3.6, -7.2], 46); b.view('aircraft', [8.4, 1.35, -8.6], [24, 2.7, 3.4], 46); b.view('camp', [0.9, 1.35, 12.2], [8.6, 1.35, 18.4], 48);
  },
});
