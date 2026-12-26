// Close-up viewer for heads. Not part of the game.
//   face-dev.html?mode=cast&from=0&n=12     many people        ?id=maya&mode=feel     all feelings of one person
//   ?id=maya&mode=film&text=...&emotion=sad  one person speaking, frame by frame   ?id=maya&mode=one&yaw=30&emotion=warm
import * as THREE from 'three';
import type { Quality } from '../../game/api';
import { EMOTIONS, NAMES, type CharId, type Emotion } from '../../story/catalog';
import { ActorLight } from '../kit';
import { B, NB, PARENT } from './bones';
import { buildFace } from './face';
import type { FaceModel } from './face-api';
import { Mesher } from './mesh';
import { personMaterial } from './shade';

const w = window as never as Record<string, unknown>, p = new URLSearchParams(location.search), q = (p.get('q') ?? 'high') as Quality, num = (k: string, d: number) => Number(p.get(k) ?? d);
interface Head { root: THREE.Group; face: FaceModel; upd(dt: number, t: number): number }
function make(id: string): Head {
  const m = new Mesher(q), t0 = performance.now(), face = buildFace(m, id as CharId, [0, 0, 0], 0.01); m.finish(); w.build = performance.now() - t0;
  const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(m.pos.slice(0, m.n * 3), 3), nor = new THREE.BufferAttribute(m.nor.slice(0, m.n * 3), 3);
  g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setAttribute('aC', new THREE.BufferAttribute(m.col.slice(0, m.n * 4), 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(m.mat.slice(0, m.n * 4), 4, true)); g.setAttribute('aT', new THREE.BufferAttribute(m.uv.slice(0, m.n * 2), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(m.si.slice(0, m.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(m.sw.slice(0, m.n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(m.idx.slice(0, m.ni), 1));
  const light = new ActorLight(), L = light.u, dim = p.get('light') === 'dark' ? 0.35 : 1; L.uPAmb.value.setRGB(0.2 * dim, 0.22 * dim, 0.26 * dim); L.uPGnd.value.setRGB(0.1 * dim, 0.085 * dim, 0.07 * dim); L.uPDir.value[0].set(num('lx', -0.6), 0.55, 0.75).normalize(); L.uPCol.value[0].set('#ffdcb4').multiplyScalar(num('key', 1.15)); L.uPDir.value[1].set(0.9, 0.35, -0.5).normalize(); L.uPCol.value[1].set('#7fb2ff').multiplyScalar(0.7); L.uPRim.value.setRGB(0.2, 0.25, 0.32);
  const mat = personMaterial(light, q), cm = (v: readonly number[]) => v.map((x) => x * 100), at: Partial<Record<number, number[]>> = { [B.neck]: [0, -5, -3], [B.head]: [0, 1, -1.5], [B.eyeL]: cm(face.anchors.eyeL), [B.eyeR]: cm(face.anchors.eyeR), [B.tail]: cm(face.anchors.tail) };
  const bones = Array.from({ length: NB }, () => new THREE.Bone()), abs = bones.map((_, i) => new THREE.Vector3(...((at[i] ?? [0, 0, 0]) as [number, number, number])).multiplyScalar(0.01)); bones.forEach((b, i) => { const q0 = PARENT[i]; b.position.copy(abs[i]); if (q0 >= 0) { b.position.sub(abs[q0]); bones[q0].add(b); } });
  const mesh = new THREE.SkinnedMesh(g, mat); mesh.frustumCulled = false; const root = new THREE.Group(); root.add(bones[0], mesh); root.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); w.verts = m.n; w.dyn = face.last - face.first;
  const u = mat.userData.u, lod = num('lod', 0) as 0 | 1 | 2;
  return { root, face, upd(dt, t) {
    const a = performance.now(); if (face.update(dt, t, lod, pos.array as Float32Array, nor.array as Float32Array)) pos.needsUpdate = nor.needsUpdate = true; const ms = performance.now() - a;
    bones[B.head].rotation.set(face.hint.nod + num('pitch', 0) / 57.3, face.hint.turn + num('turn', 0) / 57.3, face.hint.tilt); bones[B.eyeL].rotation.set(-face.eyes.pitch, face.eyes.yawL, 0); bones[B.eyeR].rotation.set(-face.eyes.pitch, face.eyes.yawR, 0); u.uFlush.value.set(face.skin.blush, face.skin.redEyes, face.skin.pale, face.skin.tears); u.uPupil.value = face.skin.pupil; return ms;
  } };
}
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.ACESFilmicToneMapping; r.autoClear = true; document.body.append(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(p.get('light') === 'dark' ? '#0c1016' : '#2b323a'); { const s = new THREE.Scene(); s.background = new THREE.Color('#39424c'); const l = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' })); l.position.set(-4, 4, 4); l.lookAt(0, 0, 0); s.add(l); scene.environment = new THREE.PMREMGenerator(r).fromScene(s, 0.03).texture; }
const mode = p.get('mode') ?? 'one', heads: Head[] = [], cells: { h: Head; emo: Emotion; label: string }[] = [], names = Object.keys(NAMES), id = p.get('id') ?? 'daniel', emo = (p.get('emotion') ?? 'neutral') as Emotion, from = num('from', 0);
if (mode === 'cast') (p.get('ids')?.split(',') ?? names.slice(from, from + num('n', 35))).forEach((n) => cells.push({ h: make(n), emo, label: n }));
else if (mode === 'extra') for (let i = from; i < from + num('n', 18); i++) cells.push({ h: make(`extra${i}`), emo, label: `extra${i}` });
else if (mode === 'feel') EMOTIONS.forEach((e) => cells.push({ h: make(id), emo: e, label: e }));
else if (mode === 'views') [0, 35, 90, 180, -50, 140].forEach((y) => { const h = make(id); h.root.rotation.y = y / 57.3; cells.push({ h, emo, label: String(y) }); });
else if (mode === 'one') cells.push({ h: make(id), emo, label: id });
const cam = new THREE.PerspectiveCamera(num('fov', 20), 1, 0.05, 20), dist = num('dist', 1.05), text = p.get('text') ?? 'Listen to me. We have to move before the sun comes up.';
r.setScissorTest(true);
const draw = (h: Head, x: number, y: number, cw: number, ch: number): void => { for (const o of heads) o.root.visible = o === h; cam.aspect = cw / ch; cam.updateProjectionMatrix(); const yaw = num('yaw', 14) / 57.3, cy = num('cy', 0.108); cam.position.set(Math.sin(yaw) * dist, cy + num('up', 0.02), Math.cos(yaw) * dist); cam.lookAt(num('cx', 0), cy, 0); r.setViewport(x, innerHeight - y - ch, cw, ch); r.setScissor(x, innerHeight - y - ch, cw, ch); r.render(scene, cam); };
const tag = (t: string, x: number, y: number): void => { const d = document.createElement('div'); d.textContent = t; d.style.cssText = `position:absolute;left:${x + 6}px;top:${y + 4}px;color:#fff;font:12px sans-serif;text-shadow:0 1px 2px #000`; document.body.append(d); };
if (mode === 'film') {
  const h = make(id); heads.push(h); scene.add(h.root); const n = num('n', 24), cols = num('cols', 8), rows = Math.ceil(n / cols), cw = innerWidth / cols, ch = innerHeight / rows, step = num('step', 1 / 12); let t = 0; h.face.setEmotion((p.get('before') as Emotion) ?? emo, 0); for (let i = 0; i < 90; i++) h.upd(1 / 60, (t += 1 / 60)); if (p.get('before')) h.face.setEmotion(emo, num('secs', 0.6)); if (text !== '-') h.face.speak(text, num('len', 0));
  for (let i = 0; i < n; i++) { const k = Math.max(1, Math.round(step * 60)); for (let j = 0; j < k; j++) h.upd(step / k, (t += step / k)); draw(h, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch); tag((i * step).toFixed(2), (i % cols) * cw, Math.floor(i / cols) * ch); }
  w.__ready = true;
} else {
  for (const c of cells) { heads.push(c.h); scene.add(c.h.root); c.h.face.setEmotion(c.emo, 0); if (p.get('asleep')) c.h.face.setAsleep(true); if (p.get('gx') || p.get('gy')) c.h.face.setGaze(num('gx', 0), num('gy', 0)); if (p.get('talk')) c.h.face.setTalking(true); if (p.get('strain')) c.h.face.setStrain(num('strain', 1)); }
  const cols = num('cols', cells.length > 1 ? Math.ceil(Math.sqrt((cells.length * innerWidth) / innerHeight)) : 1), rows = Math.ceil(cells.length / cols), cw = innerWidth / cols, ch = innerHeight / rows; cells.forEach((c, i) => tag(c.label, (i % cols) * cw, Math.floor(i / cols) * ch)); let t = 0, frames = 0; const times: number[] = [];
  const loop = (): void => {
    const dt = 1 / 60; t += dt; cells.forEach((c, i) => { const ms = c.h.upd(dt, t); if (frames > 60) times.push(ms); draw(c.h, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch); });
    if (++frames === 10) w.__ready = true; if (times.length > 300) { times.sort((a, b) => a - b); w.stats = { verts: w.verts, dyn: w.dyn, build: w.build, median: times[Math.floor(times.length / 2)], p95: times[Math.floor(times.length * 0.95)], mean: times.reduce((a, b) => a + b, 0) / times.length }; times.length = 0; } requestAnimationFrame(loop);
  };
  loop();
}
