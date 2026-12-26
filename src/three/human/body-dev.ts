// Contact sheets of whole people. Not part of the game.
//   body-dev.html?ids=maya,daniel&poses=stand,sit&yaw=0,90   one picture per combination   &emotion=afraid &talk=1 &speed=1.35 &seat=0.46 &zoom=1 &cy=0.95 &cols=8 &q=low
import * as THREE from 'three';
import type { Quality } from '../../game/api';
import { NAMES, POSES, type CharId, type Emotion, type Pose } from '../../story/catalog';
import { createHuman, type Human } from '../human';

const w = window as never as Record<string, unknown>, p = new URLSearchParams(location.search), q = (p.get('q') ?? 'high') as Quality, num = (k: string, d: number) => Number(p.get(k) ?? d); w.__ready = false;
const names = Object.keys(NAMES) as CharId[], ids = (p.get('ids')?.split(',') ?? names.slice(num('from', 0), num('from', 0) + num('n', 35))) as CharId[], poses = (p.get('poses') === 'all' ? [...POSES] : (p.get('poses') ?? 'stand').split(',')) as Pose[], yaws = (p.get('yaw') ?? '0').split(',').map(Number), emos = (p.get('emotion') ?? 'neutral').split(',') as Emotion[];
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; document.body.append(r.domElement);
const env = new THREE.Scene(); env.background = new THREE.Color('#39424c'); const pm = new THREE.PMREMGenerator(r).fromScene(env, 0.03).texture;
const cells: { sc: THREE.Scene; h: Human; yaw: number; x: number; label: string }[] = [], speed = num('speed', 0), t0 = performance.now(); let verts = 0;
const reps = num('reps', 1); for (let rep = 0; rep < reps; rep++) for (const id of ids) for (const pose of poses) for (const e of emos) for (const yaw of yaws) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#58616b'); sc.environment = pm; const h = createHuman(id, q); if (p.get('seat')) h.setSeat(num('seat', 0.46)); h.setPose(pose, 0); h.setEmotion(e, 0); if (p.get('talk')) h.setTalking(true); h.setSpeed(speed); sc.add(h.root);
  const u = h.light.u; u.uPAmb.value.set('#5a6675').multiplyScalar(0.7); u.uPGnd.value.set('#2a2420').multiplyScalar(0.6); u.uPDir.value[0].set(-0.6, 0.7, 0.8).normalize(); u.uPCol.value[0].set('#ffe6c4').multiplyScalar(1.1); u.uPDir.value[1].set(0.9, 0.4, -0.4).normalize(); u.uPCol.value[1].set('#7fb2ff').multiplyScalar(0.5); u.uPRim.value.setRGB(0.2, 0.25, 0.32);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ color: '#3f464d' })); fl.rotation.x = -Math.PI / 2; const grid = new THREE.GridHelper(6, 24, '#6b747d', '#525a63'); grid.position.y = 0.001; const tr = new THREE.Group(); tr.add(fl, grid); sc.add(tr); h.root.userData.floor = tr;
  if (p.get('seat') || pose === 'sit') { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, num('seat', 0.45), 0.48), new THREE.MeshBasicMaterial({ color: '#7b6a55' })); s.position.set(0, num('seat', 0.45) / 2, 0); sc.add(s); }
  if (p.get('film')) for (let k = 0; k < cells.length * num('film', 6); k++) { h.root.position.z += speed / 60; h.update(1 / 60, k / 60); }
  cells.push({ sc, h, yaw: (yaw * Math.PI) / 180, x: h.root.position.z, label: `${id} ${pose === 'stand' ? '' : pose} ${e === 'neutral' ? '' : e}` }); verts = Math.max(verts, (h as unknown as { verts: number }).verts);
}
w.tris = cells.map((c) => `${c.label.trim()} ${(c.h as unknown as { tris: number[] }).tris.join('/')}`).join('; '); w.info = { ms: Math.round((performance.now() - t0) / cells.length), verts, people: cells.map((c) => c.h) };
const cols = num('cols', Math.min(cells.length, Math.ceil(Math.sqrt((cells.length * innerWidth * 1.9) / innerHeight)))), rows = Math.ceil(cells.length / cols), cw = innerWidth / cols, ch = innerHeight / rows, zoom = num('zoom', 1), cy = num('cy', 0.95), cam = new THREE.PerspectiveCamera(24, cw / ch, 0.05, 30);
cells.forEach((c, i) => { const d = document.createElement('div'); d.textContent = c.label; d.style.cssText = `position:absolute;left:${(i % cols) * cw + 4}px;top:${Math.floor(i / cols) * ch + 2}px;color:#fff;font:11px sans-serif`; document.body.append(d); });
let last = performance.now(), t = 0, cost = 0, nF = 0; r.setScissorTest(true);
const tick = (dt: number) => { t += dt; const a = performance.now(); for (const c of cells) { c.x += speed * dt; c.h.root.position.z = c.x; (c.h.root.userData.floor as THREE.Group).position.z = Math.round(c.x / 0.25) * 0.25; c.h.update(dt, t); } cost += performance.now() - a; nF++; (w.info as Record<string, unknown>).cpu = Math.round((cost / nF / cells.length) * 1000) / 1000; };
const draw = () => cells.forEach((c, i) => { const x = (i % cols) * cw, y = innerHeight - (Math.floor(i / cols) + 1) * ch; r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); const D = 5.1 / zoom; cam.position.set(Math.sin(c.yaw) * D, cy + num('up', 0.25), c.x + Math.cos(c.yaw) * D); cam.lookAt(0, cy, c.x); r.render(c.sc, cam); });
w.sum = () => { const i = w.info as Record<string, unknown>; return `${q}: ${i.ms} ms each, max ${i.verts} vertices, cpu ${i.cpu}; ${w.tris}`; };
w.step = (n: number, dt = 1 / 60) => { for (let i = 0; i < n; i++) tick(dt); draw(); };
if (p.get('hold')) { for (let i = 0; i < num('hold', 60); i++) tick(1 / 60); draw(); draw(); } else { const loop = () => { const now = performance.now(); tick(Math.min(0.05, (now - last) / 1000)); last = now; draw(); requestAnimationFrame(loop); }; loop(); }
setTimeout(() => (w.__ready = true), 200);
