// People: head and face, clothes, skeleton and movement joined into one skinned mesh (one draw call) per person.
import * as THREE from 'three';
import { NAMES, type CharId, type Emotion, type Pose } from '../story/catalog';
import type { Quality } from '../game/api';
import { B, BONES, NB } from './human/bones';
import { DX, DY, frameOf, handPoint, NBP, PROP, type Frame, type PropName } from './human/body';
import { Tailor } from './human/clothes';
import { buildFace } from './human/face';
import type { FaceModel } from './human/face-api';
import { simplify } from './human/lod';
import { lookOf } from './human/looks';
import { hex, K, Mesher } from './human/mesh';
import { Motion, type Build } from './human/motion';
import { shapeOf, wearOf } from './human/outfits';
import { personMaterial } from './human/shade';
import { ActorLight } from './kit';

export interface Human {
  readonly root: THREE.Group; readonly light: ActorLight;
  /** Change the body. Blends over `seconds`. */ setPose(p: Pose, seconds?: number): void;
  setEmotion(e: Emotion, seconds?: number): void;
  /** Mouth and hands move as if speaking. */ setTalking(on: boolean): void;
  /** Speak these words over this many seconds: lips follow the text, hands follow the stressed words. */ speak(text: string, seconds: number): void;
  /** Eyes first, then head, then a little of the chest. null = look around naturally. */ lookAt(p: THREE.Vector3 | null): void;
  /** Metres per second the root is being moved right now, so feet match the floor. */ setSpeed(v: number): void;
  /** Height of the seat under the character when sitting. 0 or exactly 0.45 = there is no seat: sleep, slump, cower and the like then happen on the floor. */ setSeat(h: number): void;
  /** Eye position in the world, for the camera. */ head(out: THREE.Vector3): THREE.Vector3;
  update(dt: number, t: number): void;
  dispose(): void;
}

/** The parts that a face changes, and the face that changes them. Kept for the next person with the same looks. */
interface Shell { geo: THREE.BufferGeometry; pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; face: FaceModel }
/** Piece of the index: where it starts, how many belong to the person, and how many with everything in the hands. */
interface Part { from: number; body: number; all: number }
interface Built { f: Frame; build: Build; shared: Record<string, THREE.BufferAttribute>; index: THREE.BufferAttribute; rest: { pos: Float32Array; nor: Float32Array }; verts: number; /** full, simple and far version */ parts: Part[]; spare: Shell[]; used: number; at: number }
const cache = new Map<string, Built>(); let clock = 0;
const HOLD: PropName[] = ['phone', 'radio', 'pad', 'pen', 'box'];

function make(id: AnyId, q: Quality, only = -1): { built: Built; shell: Shell } {
  const m = new Mesher(q), f = frameOf(shapeOf(id)), look = lookOf(id), wear = wearOf(id), face = buildFace(m, id, f.org, 0.01 * f.s.head);
  const t = new Tailor(m, f, hex(look.head.skin), look.seed); wear.dress(t); t.stoop = wear.stoop ?? 0; t.props(wear.torch ? [...HOLD, 'torch'] : HOLD); m.finish(); m.prune(); const n = m.n;
  const J = f.J, a = face.anchors; for (const [b, p] of [[B.eyeL, a.eyeL], [B.eyeR, a.eyeR], [B.tail, a.tail]] as const) J.set(p, b * 3);
  const at = (d: Float32Array | Uint8Array, k: number, norm: boolean): THREE.BufferAttribute => new THREE.BufferAttribute(d.slice(0, n * k), k, norm), pos = m.pos.slice(0, n * 3), nor = m.nor.slice(0, n * 3);
  // Things to hold (phone, radio, ...) come last in each version, so they can be left out while nobody holds them
  const eyes = [a.eyeL, a.eyeR], held = (i: number): boolean => m.si[i * 4] >= NB && m.sw[i * 4] > 0, index = new Uint16Array(m.ni * 2); let at0 = 0;
  const parts = [() => (q === 'low' ? simplify(m, face.first, face.last, eyes, 0.04, true) : m.idx.subarray(0, m.ni)), () => simplify(m, face.first, face.last, eyes, q === 'high' ? 0.034 : 0.042), () => simplify(m, face.first, face.last, eyes, 0.08)].map((f, k) => (only < 0 || k <= only ? f() : new Uint32Array(0))).map((l): Part => {
    const from = at0; for (let t = 0; t < l.length; t += 3) if (!held(l[t])) { index[at0++] = l[t]; index[at0++] = l[t + 1]; index[at0++] = l[t + 2]; }
    const body = at0 - from; for (let t = 0; t < l.length; t += 3) if (held(l[t])) { index[at0++] = l[t]; index[at0++] = l[t + 1]; index[at0++] = l[t + 2]; } return { from, body, all: at0 - from };
  });
  const built: Built = { f, verts: n, parts, spare: [], used: 1, at: ++clock, rest: { pos, nor }, index: new THREE.BufferAttribute(index.slice(0, at0), 1),
    shared: { aC: at(m.col, 4, true), aM: at(m.mat, 4, true), aT: at(m.uv, 2, false), skinIndex: at(m.si, 4, false), skinWeight: at(m.sw, 4, true) },
    build: { wide: Math.max(t.size(0, 0.9), t.size(0, 0.84)), belly: Math.max(t.size(1, 1.05), t.size(1, 1.12)), bust: t.size(1, 1.24), back: t.size(2, 1.2), fem: f.s.fem, stoop: wear.stoop, torch: wear.torch, seed: look.seed, top: a.top } };
  return { built, shell: shell(built, face) };
}
function shell(b: Built, face: FaceModel): Shell {
  const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(b.rest.pos.slice(), 3), nor = new THREE.BufferAttribute(b.rest.nor.slice(), 3); for (const a of [pos, nor]) { a.setUsage(THREE.DynamicDrawUsage); }
  geo.setAttribute('position', pos); geo.setAttribute('normal', nor); for (const k in b.shared) geo.setAttribute(k, b.shared[k]); geo.setIndex(b.index); return { geo, pos, nor, face };
}
function take(id: AnyId, q: Quality, only = -1): { built: Built; shell: Shell } {
  const key = `${id}-${q}-${only}`, got = cache.get(key); if (got) { got.at = ++clock; got.used++; const s = got.spare.pop(); if (s) return { built: got, shell: s }; const m = new Mesher(q); return { built: got, shell: shell(got, buildFace(m, id, got.f.org, 0.01 * got.f.s.head)) }; }
  if (cache.size >= 44) { let old = '', at = Infinity; for (const [k, b] of cache) if (!b.used && b.at < at) { at = b.at; old = k; } const b = cache.get(old); if (b) { for (const s of b.spare) s.geo.dispose(); cache.delete(old); } }
  const r = make(id, q, only); cache.set(key, r.built); return r;
}

/** Somebody of the cast, or a stranger. */
export type AnyId = CharId | `extra${number}`;
/** Bones without the scene graph: motion.ts writes the matrices directly. */
class Bones extends THREE.Skeleton {
  fresh = true;
  constructor(readonly from: Float32Array) { super(Array.from({ length: NBP }, () => DUMMY), Array.from({ length: NBP }, () => ID)); }
  override update(): void { if (!this.fresh) return; this.fresh = false; this.boneMatrices!.set(this.from); if (this.boneTexture) this.boneTexture.needsUpdate = true; }
}
const DUMMY = new THREE.Bone(), ID = new THREE.Matrix4(), v1 = new THREE.Vector3();

/** `only`: leave out the versions of the shape after this one (faster).
 *  `rough`: the simplest shape, only for people far away. Everybody else has a proper face on every quality. */
export function createHuman(id: AnyId, q: Quality, rough = false, only = -1): Human {
  const { built, shell: sh } = take(id, q === 'low' && !rough ? 'medium' : q, only), { face, pos, nor } = sh, root = new THREE.Group(), light = new ActorLight(), mat = personMaterial(light, q), mesh = new THREE.SkinnedMesh(sh.geo, mat), mo = new Motion(built.f, built.build), bones = new Bones(mo.mat), u = mat.userData.u as { uFlush: { value: THREE.Vector4 }; uPupil: { value: number } };
  mesh.bindMode = THREE.DetachedBindMode; mesh.bind(bones, new THREE.Matrix4()); mesh.castShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 1.35); mesh.name = id in NAMES ? NAMES[id as CharId].name : id; root.add(mesh);
  const eye = new THREE.Vector3().addVectors(v1.set(...face.anchors.eyeL), new THREE.Vector3(...face.anchors.eyeR)).multiplyScalar(0.5); eye.sub(v1.set(built.f.J[B.head * 3], built.f.J[B.head * 3 + 1], built.f.J[B.head * 3 + 2])); eye.z += 0.01;
  // How large the person is on the screen decides how much work is worth doing. Metres of the world that fit into the picture height at this distance:
  const aim = new THREE.Vector3(); let span = 2, seen = 0, wait = 0, dead = false; mesh.onBeforeRender = (_r, _s, cam) => { const c = cam as THREE.PerspectiveCamera; if (c.isPerspectiveCamera) { span = v1.setFromMatrixPosition(c.matrixWorld).distanceTo(root.position) * 2 * Math.tan((c.fov * Math.PI) / 360); seen = 0; } draw(span < (q === 'low' ? 2.6 : 4) ? 0 : span < (q === 'low' ? 7 : 11) ? 1 : 2); };
  const draw = (k: number): void => { const p = built.parts[k]; let hold = false; for (let i = NB; i < NBP; i++) if (mo.mat[i * 16] || mo.mat[i * 16 + 1] || mo.mat[i * 16 + 2]) hold = true; sh.geo.setDrawRange(p.from, hold ? p.all : p.body); }; mesh.onBeforeShadow = () => draw(span < 4 && q === 'high' ? 1 : 2);
  const run = (v: number): number => Math.min(1, Math.max(0, (v - 2) / 2)); face.setEmotion('neutral', 0); face.setTalking(false); face.setAsleep(false); face.setStrain(0); let emotion: Emotion = 'neutral', born = true;
  for (const a of [pos, nor]) { a.clearUpdateRanges(); a.addUpdateRange(face.first * 3, (face.last - face.first) * 3); }
  return {
    root, light,
    setPose(p, s = 0.6) { mo.setPose(p, s); mesh.boundingSphere!.radius = ['lie', 'die', 'sleep', 'crawl', 'slump'].includes(p) ? 2.3 : 1.45; /* must hold the whole body, or people disappear at the edge of the picture */ }, setSeat(h) { mo.setSeat(h); }, setSpeed(v) { mo.speed = v; }, lookAt(p) { mo.target = p ? aim.copy(p) : null; },
    setEmotion(e, s = 0.6) { emotion = e; face.setEmotion(e, s); mo.setEmotion(e, s); }, setTalking(on) { face.setTalking(on); mo.setTalking(on); }, speak(text, s) { face.speak(text, s); mo.setTalking(true); },
    head(o) { mo.eyeAt(eye, o); return root.localToWorld(o); },
    update(dt, t) {
      if (dead) return; seen += dt; wait += dt; const near = q === 'low' ? 0.75 : 1.5, lod: 0 | 1 | 2 = born || span < near ? 0 : span < (q === 'low' ? 3 : 6) && seen < 0.5 ? 1 : 2; if (!born && seen > 0.6 && wait < 0.2) return; // outside the picture
      const step = Math.min(wait, born ? 1 : 0.12); wait = 0;
      root.updateMatrixWorld(); const p = root.position; mo.y0 = p.y; face.setAsleep(mo.asleep); face.setStrain(Math.max(run(mo.speed) * 0.7, emotion === 'desperate' || emotion === 'pain' ? 0.12 : 0));
      if (born) { mo.update(step, p.x, p.z, root.rotation.y, eye, face, 0); born = false; }
      mo.update(step, p.x, p.z, root.rotation.y, eye, face, lod); if (face.update(step, t, lod, pos.array as Float32Array, nor.array as Float32Array)) pos.needsUpdate = nor.needsUpdate = true;
      mo.eyeball(B.eyeL, face.eyes.pitch, face.eyes.yawL); mo.eyeball(B.eyeR, face.eyes.pitch, face.eyes.yawR); const s = face.skin; u.uFlush.value.set(s.blush, s.redEyes, s.pale, s.tears); u.uPupil.value = s.pupil; bones.fresh = true;
    },
    dispose() { if (dead) return; dead = true; root.remove(mesh); bones.dispose(); mat.dispose(); built.used--; if (built.spare.length < 1) built.spare.push(sh); else sh.geo.dispose(); },
    ...({ motion: mo, parts: built.parts, frame: built.f, verts: built.verts, tris: built.parts.map((p) => p.body / 3) } as object),
  };
}

/** One person standing still in one pose, with the skin already bent: only positions, no skeleton. */
interface Still { pos: Float32Array; nor: Float32Array; col: Uint8Array; mat: Uint8Array; uv: Float32Array; /** first the good shape for close by (up to `near`), then the simple one */ index: Uint32Array; near: number; top: number }
const stills = new Map<string, Still>();
const JOB: Record<string, number> = { worker: 1, guard: 2, staff: 3 };
/** Who is background person number i of this place: always the same stranger, and never the same one twice in a place. */
export function strangers(people: { at: number[]; kind: string }[], kind: string, i: number): `extra${number}` { let h = 7; for (const p of people) h = (h * 31 + Math.round(p.at[0] * 10) + Math.round(p.at[2] * 10) * 7) % 9973; return `extra${(JOB[kind] ?? 0) * 1000 + (i >= 500 ? 500 : 0) + (((h + i) % 450) + 450) % 450}`; }
function still(id: AnyId, pose: Pose, seat: number, q: Quality): Still {
  const key = `${id}-${pose}-${seat}-${q}`, got = stills.get(key); if (got) return got;
  const h = createHuman(id, 'low', true, 1) as Human & { motion: Motion; parts: Part[] }; h.setSeat(seat); h.setPose(pose, 0); h.setEmotion(pose === 'cower' ? 'afraid' : 'tired', 0); h.update(0.5, 3 + id.length); h.update(0.1, 3.1 + id.length);
  const g = (h.root.children[0] as THREE.Mesh).geometry, at = (k: string) => g.getAttribute(k).array as Uint8Array, P = g.getAttribute('position').array, N = g.getAttribute('normal').array, si = at('skinIndex'), sw = at('skinWeight'), M = h.motion.mat, all = g.index!.array, cut = (p: Part): number[] => Array.from(all.slice(p.from, p.from + p.body)), good = cut(h.parts[0]), src = [...good, ...cut(h.parts[1])];
  const to = new Map<number, number>(), index = new Uint32Array(src.length); src.forEach((v, i) => { let n = to.get(v); if (n === undefined) { n = to.size; to.set(v, n); } index[i] = n; });
  const n = to.size, o: Still = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Uint8Array(n * 4), mat: new Uint8Array(n * 4), uv: new Float32Array(n * 2), index, near: good.length, top: 0.1 }, C = at('aC'), T = at('aM'), U = g.getAttribute('aT').array;
  for (const [v, i] of to) {
    for (let k = 0; k < 4; k++) { const w = sw[v * 4 + k] / 255; if (!w) continue; const b = si[v * 4 + k] * 16; for (let r = 0; r < 3; r++) { o.pos[i * 3 + r] += w * (M[b + r] * P[v * 3] + M[b + 4 + r] * P[v * 3 + 1] + M[b + 8 + r] * P[v * 3 + 2] + M[b + 12 + r]); o.nor[i * 3 + r] += w * (M[b + r] * N[v * 3] + M[b + 4 + r] * N[v * 3 + 1] + M[b + 8 + r] * N[v * 3 + 2]); } }
    for (let k = 0; k < 4; k++) { o.col[i * 4 + k] = C[v * 4 + k]; o.mat[i * 4 + k] = T[v * 4 + k]; } o.uv[i * 2] = U[v * 2]; o.uv[i * 2 + 1] = U[v * 2 + 1]; o.top = Math.max(o.top, o.pos[i * 3 + 1]);
  }
  h.dispose(); if (stills.size > 110) stills.delete(stills.keys().next().value!); stills.set(key, o); return o;
}
export interface Crowd { root: THREE.Object3D; /** One lamp probe per group of people. */ probes: { at: THREE.Vector3; light: ActorLight }[]; /** Show only so many people, always the same ones. */ limit(n: number): void; update(dt: number, t: number): void }
/** Background people. Everyone who stands close together becomes one mesh (one draw call) that breathes and sways a little. */
export function createCrowd(people: { kind: string; at: [number, number, number]; yaw: number; pose: string; seed: number }[], q: Quality): Crowd {
  const root = new THREE.Group(), probes: Crowd['probes'] = [], mats: THREE.Material[] = [], groups: { x: number; z: number; list: typeof people }[] = []; if (!people.length) return { root, probes, limit() {}, update() {} };
  for (const p of people) { const g = groups.find((c) => c.list.length < 4 && Math.hypot(c.x - p.at[0], c.z - p.at[2]) < 2.6 && Math.abs(c.list[0].at[1] - p.at[1]) < 1.6); if (g) g.list.push(p); else groups.push({ x: p.at[0], z: p.at[2], list: [p] }); }
  const order = people.map((p, i) => ({ p, k: (p.seed * 0.618034) % 1 + i * 1e-9 })).sort((a, b) => a.k - b.k), rank = new Map(order.map((x, i) => [x.p, i])), cuts: { geo: THREE.BufferGeometry; half: number; ends: { rank: number; end: number; far: number }[] }[] = []; let cap = 1e9;
  const all = new Map(people.map((p, i) => [p, i])), blob: THREE.Matrix4[] = [];
  for (const g of groups) {
    g.list.sort((a, b) => rank.get(a)! - rank.get(b)!); const ends: { rank: number; end: number; far: number }[] = [];
    const put = g.list.map((p) => { const r = (n: number) => { const x = Math.sin(p.seed * 0.0131 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
      const onBed = p.pose === 'sleep' && p.at[1] > 0.05, pose = (onBed ? 'lie' : p.pose === 'queue' ? (r(1) < 0.3 ? 'arms_crossed' : 'stand') : p.pose === 'stand' ? (r(1) < 0.25 ? 'arms_crossed' : 'stand') : p.pose === 'brace' ? 'cower' : p.pose) as Pose, seat = pose === 'sit' || pose === 'sleep' || p.pose === 'brace' ? 0.46 : 0; return { p, r, s: still(strangers(people, p.kind, all.get(p)!), pose, seat, q), size: 0.96 + r(2) * 0.07 }; });
    const nv = put.reduce((a, x) => a + x.s.pos.length / 3, 0), ni = put.reduce((a, x) => a + x.s.index.length, 0), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Uint8Array(nv * 4), mat = new Uint8Array(nv * 4), uv = new Float32Array(nv * 2), sway = new Float32Array(nv * 3), head = new Float32Array(nv * 4), index = new Uint32Array(ni), half = put.reduce((a, x) => a + x.s.near, 0); let v0 = 0, i0 = 0, i1 = half;
    for (const { p, r, s, size } of put) {
      const n = s.pos.length / 3, ya = p.yaw + (r(3) - 0.5) * 0.16, c = Math.cos(ya), d = Math.sin(ya), free = s.top > 1.3 ? 1 : 0.35;
      // The head turns on its neck (shade.ts): the point it turns around, and how much each point goes along
      const neck = s.top - 0.27, alive = p.pose === 'sleep' ? 0 : p.pose === 'cower' || p.pose === 'brace' ? 0.25 : 1; let hx = 0, hz = 0, hn = 0; for (let i = 0; i < n; i++) if (s.pos[i * 3 + 1] > neck + 0.05) { hx += s.pos[i * 3]; hz += s.pos[i * 3 + 2]; hn++; } hx = (hx / Math.max(1, hn)) * size; hz = (hz / Math.max(1, hn)) * size - 0.02;
      for (let i = 0; i < n; i++) {
        { const k = Math.max(0, Math.min(1, (s.pos[i * 3 + 1] - neck + 0.02) / 0.08)), q4 = (v0 + i) * 4; head[q4] = p.at[0] + hx * c + hz * d; head[q4 + 1] = p.at[1] + neck * size; head[q4 + 2] = p.at[2] - hx * d + hz * c; head[q4 + 3] = k * k * (3 - 2 * k) * alive; }
        const o = v0 + i, x = s.pos[i * 3] * size, y = s.pos[i * 3 + 1] * size, z = s.pos[i * 3 + 2] * size, a = s.nor[i * 3], b = s.nor[i * 3 + 2]; pos[o * 3] = p.at[0] + x * c + z * d; pos[o * 3 + 1] = p.at[1] + y; pos[o * 3 + 2] = p.at[2] - x * d + z * c; nor[o * 3] = a * c + b * d; nor[o * 3 + 1] = s.nor[i * 3 + 1]; nor[o * 3 + 2] = -a * d + b * c;
        for (let k = 0; k < 4; k++) col[o * 4 + k] = s.col[i * 4 + k]; for (let k = 0; k < 4; k++) mat[o * 4 + k] = s.mat[i * 4 + k]; uv[o * 2] = s.uv[i * 2]; uv[o * 2 + 1] = s.uv[i * 2 + 1]; sway[o * 3] = r(8) * 6.28; sway[o * 3 + 1] = Math.max(0, y) * 0.6 * free; sway[o * 3 + 2] = 1.3 + r(9) * 0.5;
      }
      for (let i = 0; i < s.index.length; i++) index[i < s.near ? i0++ : i1++] = s.index[i] + v0; v0 += n; ends.push({ rank: rank.get(p)!, end: i0, far: i1 }); if (s.top > 0.6) blob.push(new THREE.Matrix4().makeTranslation(p.at[0], p.at[1] + 0.012, p.at[2]));
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aC', new THREE.BufferAttribute(col, 4, true)); geo.setAttribute('aM', new THREE.BufferAttribute(mat, 4, true)); geo.setAttribute('aT', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('aSway', new THREE.BufferAttribute(sway, 3)); geo.setAttribute('aHead', new THREE.BufferAttribute(head, 4)); geo.setIndex(new THREE.BufferAttribute(index, 1)); geo.computeBoundingSphere();
    const cutNow = { geo, half, ends }; cuts.push(cutNow); const light = new ActorLight(), m = personMaterial(light, q, { crowd: true }), mesh = new THREE.Mesh(geo, m); mesh.name = 'crowd'; root.add(mesh);
    // Close to the camera (or zoomed in) everybody has a proper face; far away a simple shape is enough
    const size = q === 'low' ? 5.5 : 8; mesh.onBeforeRender = (_r, _s, cam) => { const c = cam as THREE.PerspectiveCamera; let span = 99; if (c.isPerspectiveCamera) { v1.setFromMatrixPosition(c.matrixWorld); for (const p of g.list) span = Math.min(span, Math.hypot(v1.x - p.at[0], v1.y - p.at[1] - 1.1, v1.z - p.at[2])); span *= 2 * Math.tan((c.fov * Math.PI) / 360); } const near = span < size, last = cutNow.ends.reduce((a, e) => (e.rank < cap ? (near ? e.end : e.far) : a), near ? 0 : half); geo.setDrawRange(near ? 0 : half, last - (near ? 0 : half)); }; mats.push(m); probes.push({ at: new THREE.Vector3(g.list.reduce((a, p) => a + p.at[0], 0) / g.list.length, g.list[0].at[1] + 1.25, g.list.reduce((a, p) => a + p.at[2], 0) / g.list.length), light });
  }
  // A soft dark spot under each person, so nobody floats
  const spots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.42, 14).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 p; void main(){ p = position.xz / .42; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 p; void main(){ float k = max(0., 1. - dot(p, p)); gl_FragColor = vec4(0., 0., 0., k * k * .5); }' }), Math.max(1, blob.length));
  blob.forEach((m, i) => spots.setMatrixAt(i, m)); spots.count = blob.length; spots.renderOrder = 1; spots.computeBoundingSphere(); root.add(spots);
  return { root, probes, limit(n) { cap = n; spots.visible = n >= people.length; }, update(_dt, t) { for (const m of mats) m.userData.u.uTime.value = t; } };
}
/** Skin and sleeve for the six choices of character creation (the same order as in src/ui/Create.tsx). */
const SLEEVES: [string, string][] = [['#e8c3a4', '#3c4a5c'], ['#c99770', '#5a4a3a'], ['#8d5a3b', '#4a4f55'], ['#5b3826', '#6b2f2c'], ['#f0d3bd', '#2f4038'], ['#a9744f', '#22262c']];
/** The player's own hand with the boarding pass, seen in first person. `look` is the choice from character creation, 0..5. */
export function createHands(look: number, q: Quality): { root: THREE.Group; light: ActorLight; show(what: 'none' | 'boarding_pass' | 'phone' | 'torch' | 'reach'): void; update(dt: number, t: number, moving: number): void } {
  const root = new THREE.Group(), light = new ActorLight(), inner = new THREE.Group(), [skin, cloth] = (SLEEVES[look] ?? SLEEVES[0]).map((c) => hex(c)); root.add(inner); root.visible = false;
  // Borrow the right arm of somebody who looks at a phone, then put a boarding pass where the phone is
  const h = createHuman('trapped', q === 'low' ? 'medium' : q) as Human & { motion: Motion; parts: Part[]; frame: Frame }; h.setPose('phone', 0); h.update(0.5, 1); h.update(0.1, 1.1);
  const g = (h.root.children[0] as THREE.Mesh).geometry, A = (k: string) => g.getAttribute(k).array as Uint8Array, P = g.getAttribute('position').array, N = g.getAttribute('normal').array, si = A('skinIndex'), sw = A('skinWeight'), C = A('aC'), T = A('aM'), U = g.getAttribute('aT').array, M = h.motion.mat, part = h.parts[0], src = g.index!.array;
  const arm = new Set<number>(BONES.flatMap((n, i) => (/^(foreR|handR|hElR|hWrR|thA\dR|f\d\dR)$/.test(n) ? [i] : []))), mine = (v: number): boolean => { let a = 0; for (let k = 0; k < 4; k++) if (arm.has(si[v * 4 + k])) a += sw[v * 4 + k]; return a > 150; };
  const b16 = PROP.phone * 16, F = h.frame, w = B.handR * 3, at = handPoint([0.092, 0.031, 0.006], F.hand, -1), c = new THREE.Vector3(F.J[w] + at[0], F.J[w + 1] + at[1], F.J[w + 2] + at[2]);
  const phone = new THREE.Matrix4().fromArray(M, b16).multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(-DX, DY, 0), new THREE.Vector3(-DY, -DX, 0), new THREE.Vector3(0, 0, 1)).setPosition(c)), back = phone.clone().invert(), v = new THREE.Vector3(), nm = new THREE.Vector3();
  const pos: number[] = [], nor: number[] = [], col: number[] = [], mat: number[] = [], uv: number[] = [], index: number[] = [], to = new Map<number, number>();
  for (let t = part.from; t < part.from + part.body; t += 3) { if (!(mine(src[t]) && mine(src[t + 1]) && mine(src[t + 2]))) continue; for (let e = 0; e < 3; e++) { const i = src[t + e]; let n = to.get(i); if (n === undefined) { n = to.size; to.set(i, n); v.set(0, 0, 0); nm.set(0, 0, 0);
    for (let k = 0; k < 4; k++) { const wt = sw[i * 4 + k] / 255; if (!wt) continue; const o = si[i * 4 + k] * 16, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = N[i * 3], b = N[i * 3 + 1], d = N[i * 3 + 2]; v.x += wt * (M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12]); v.y += wt * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]); v.z += wt * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]); nm.x += wt * (M[o] * a + M[o + 4] * b + M[o + 8] * d); nm.y += wt * (M[o + 1] * a + M[o + 5] * b + M[o + 9] * d); nm.z += wt * (M[o + 2] * a + M[o + 6] * b + M[o + 10] * d); }
    v.applyMatrix4(back); nm.transformDirection(back); pos.push(v.x, v.y, v.z); nor.push(nm.x, nm.y, nm.z); const isSkin = T[i * 4] === K.skin, tone = isSkin ? skin : cloth; col.push(...tone.map((x) => Math.round(Math.min(1, x) * 255)), C[i * 4 + 3]); for (let k = 0; k < 4; k++) mat.push(T[i * 4 + k]); uv.push(U[i * 2], U[i * 2 + 1]); } index.push(n); } }
  h.dispose(); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(col), 4, true)); geo.setAttribute('aM', new THREE.BufferAttribute(new Uint8Array(mat), 4, true)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
  const hand = new THREE.Mesh(geo, personMaterial(light, q)); hand.frustumCulled = false; inner.add(hand);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 460; const x = cv.getContext('2d')!; x.fillStyle = '#ece6d6'; x.fillRect(0, 0, 1024, 460); x.fillStyle = '#16202b'; x.fillRect(0, 0, 1024, 84); x.fillStyle = '#e8b04a'; x.font = '700 50px "Arial Narrow", Arial, sans-serif'; x.fillText('HESPERA', 36, 60); x.fillStyle = '#ece6d6'; x.font = '600 34px "Arial Narrow", Arial'; x.fillText('BOARDING PASS', 480, 56);
  x.fillStyle = '#16202b'; const cell = (l: string, t: string, px: number, py: number, s = 56) => { x.font = '400 24px Arial'; x.fillText(l, px, py); x.font = `700 ${s}px "Arial Narrow", Arial`; x.fillText(t, px, py + s); }; cell('Flight', '702', 36, 130, 84); cell('To', 'LINDEN BAY', 230, 130, 84); cell('Gate', '14', 36, 270); cell('Seat', '22C', 230, 270); cell('Departs', '21:10', 430, 270); x.setLineDash([10, 9]); x.strokeStyle = '#8b8576'; x.lineWidth = 3; x.beginPath(); x.moveTo(756, 84); x.lineTo(756, 460); x.stroke(); cell('Seat', '22C', 790, 130, 72); for (let i = 0, px = 36; px < 700; i++) { const bw = 3 + ((i * 7919) % 5) * 2; if (i % 2 === 0) x.fillRect(px, 372, bw, 62); px += bw; } for (let i = 0, px = 790; px < 990; i++) { const bw = 2 + ((i * 104729) % 4) * 2; if (i % 2 === 0) x.fillRect(px, 340, bw, 94); px += bw; }
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const card = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.085), light.material({ map, roughness: 0.7, side: THREE.DoubleSide }, q)); card.rotation.set(-Math.PI / 2, 0, 0); card.position.set(0.052, -0.004, 0.004); inner.add(card);
  // In front of the camera: the pass faces the eyes, the arm comes in from below on the right
  inner.rotation.set(1.12, 0.3, 0.16, 'XYZ'); inner.position.set(0.045, -0.075, -0.33);
  return { root, light, show(what) { root.visible = what === 'boarding_pass'; }, update(_dt, t, moving) { root.position.set(Math.sin(t * 0.9) * 0.003, Math.sin(t * 1.7) * 0.0025 + Math.sin(t * 8) * 0.004 * moving, 0); root.rotation.z = Math.sin(t * 0.7) * 0.008; } };
}
