// How people move. Every pose describes where hips, spine, feet and hands should be; poses are mixed as numbers and the limbs are solved afterwards,
// so feet stay on the floor and hands stay on their things while a person changes from one pose to another.
import * as THREE from 'three';
import type { Emotion, Pose } from '../../story/catalog';
import type { FaceModel } from './face-api';
import { B, HELPERS, NB, PARENT, type BoneName } from './bones';
import { DX, DY, NBP, PROP, type Frame } from './body';
import { bell, clamp, lerp, rng, smooth } from './mesh';

type V3 = THREE.Vector3; type Q4 = THREE.Quaternion;
const V = (x = 0, y = 0, z = 0): V3 => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const near = (from: number, to: number, rate: number, dt: number): number => to + (from - to) * Math.exp(-rate * dt);
const wob = (x: number): number => Math.sin(x) * 0.5 + Math.sin(x * 2.31 + 1.7) * 0.3 + Math.sin(x * 4.17 + 0.6) * 0.2;
const turnOf = (a: number): number => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };

// ------------------------------------------------------------------ the numbers of a pose. Lengths in units of Frame.b, angles in radians.
let n = 0; const next = (k = 1): number => { const v = n; n += k; return v; };
const HX = next(), HY = next(), HZ = next(), SX = next(3), CX = next(3), NX = next(3), DN = next(3), /** collar bones: up, forward */ KL = next(2), KR = next(2), /** foot: x, y, z, pitch, yaw, hanging free, knee direction x y z */ FL = next(9), FR = next(9), /** curl of index, middle, ring, little, thumb, spread */ GL = next(6), GR = next(6),
  /** how much the head follows a target, and how much it looks around without one */ LW = next(), LI = next(), GAZE = next(), /** room for gestures of the left and right hand */ TL = next(), TR = next(), PLANT = next(), UP = next(), ASLEEP = next(), LOCO = next(), PR = next(6), NP = n;
interface Hand { p: V3; q: Q4; e: V3 }
interface Out { v: Float32Array; hq: Q4; h: [Hand, Hand] }
const hand = (): Hand => ({ p: V(), q: new THREE.Quaternion(), e: V() }), out = (): Out => ({ v: new Float32Array(NP), hq: new THREE.Quaternion(), h: [hand(), hand()] });
interface Layer { pose: Pose; seat: number; onSeat: boolean; e: number; rate: number; o: Out }

// ------------------------------------------------------------------ feelings in the body
interface Feel { slump: number; chest: number; up: number; fwd: number; neck: number; rate: number; amp: number; tremble: number; fist: number; tight: number; energy: number; sway: number }
const CALM: Feel = { slump: 0, chest: 0, up: 0, fwd: 0, neck: 0, rate: 0.27, amp: 1, tremble: 0, fist: 0, tight: 0, energy: 1, sway: 1 };
const FEEL: Record<Emotion, Partial<Feel>> = {
  neutral: {}, worried: { slump: 0.04, up: 0.05, fwd: 0.05, rate: 0.34, tight: 0.3, energy: 0.9, sway: 1.4 }, afraid: { slump: 0.07, chest: 0.05, up: 0.2, fwd: 0.16, neck: 0.06, rate: 0.62, amp: 1.7, tremble: 0.7, fist: 0.35, tight: 0.9, energy: 0.9, sway: 1.3 },
  angry: { slump: -0.02, chest: -0.05, up: 0.09, fwd: 0.04, neck: 0.1, rate: 0.42, amp: 1.8, fist: 0.75, energy: 1.5, sway: 0.7 }, sad: { slump: 0.13, chest: 0.08, up: -0.05, fwd: 0.12, neck: 0.12, rate: 0.22, amp: 1.3, energy: 0.5, sway: 0.7, tight: 0.3 }, warm: { chest: -0.03, up: -0.03, energy: 1.05 },
  cold: { slump: -0.03, chest: -0.05, up: -0.02, rate: 0.2, amp: 0.7, energy: 0.5, sway: 0.4 }, shock: { slump: -0.05, chest: -0.03, up: 0.16, fwd: 0.05, rate: 0.5, amp: 0.9, tremble: 0.3, tight: 0.5, energy: 0.6, sway: 0.3 }, pain: { slump: 0.16, chest: 0.1, up: 0.17, fwd: 0.12, neck: 0.1, rate: 0.6, amp: 1.8, tremble: 0.6, fist: 0.7, tight: 0.8, energy: 0.6 },
  tired: { slump: 0.12, chest: 0.09, up: -0.08, fwd: 0.08, neck: 0.1, rate: 0.2, amp: 1.5, energy: 0.5, sway: 1.2 }, suspicious: { chest: -0.02, neck: 0.03, rate: 0.26, amp: 0.8, energy: 0.6, sway: 0.5, tight: 0.2 }, desperate: { slump: 0.07, up: 0.14, fwd: 0.1, neck: -0.04, rate: 0.66, amp: 2, tremble: 0.6, fist: 0.2, tight: 0.3, energy: 1.6, sway: 1.5 }, relieved: { slump: 0.05, chest: 0.02, up: -0.09, rate: 0.24, amp: 1.7, energy: 0.8 },
};
export interface Build { /** half width at the hips, front of belly and chest, metres, clothes included */ wide: number; belly: number; bust: number; back: number; fem: number; /** bent back of old people */ stoop?: number; seed: number; torch?: boolean; /** highest point of the head, metres */ top: number }

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), ea = new THREE.Euler(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), m4 = new THREE.Matrix4(), Y = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
const eul = (q: Q4, x: number, y: number, z: number): Q4 => q.setFromEuler(ea.set(x, y, z, 'YXZ'));
const FINGERS = ['f1', 'f2', 'f3', 'f4'] as const;

export class Motion {
  readonly G: Q4[] = Array.from({ length: NBP }, () => new THREE.Quaternion()); readonly P: V3[] = Array.from({ length: NBP }, () => V()); private L: Q4[] = Array.from({ length: NB }, () => new THREE.Quaternion()); private T: V3[] = [];
  readonly mat = new Float32Array(NBP * 16); private cur = out(); private layers: Layer[] = []; private b: number; private rnd: () => number;
  private feel: Feel = { ...CALM }; private feelTo: Feel = { ...CALM }; private emotion: Emotion = 'neutral'; speed = 0; seat = 0; private time = 0; private breath: number; target: V3 | null = null;
  // Rest directions
  private rest: { d: V3; h: V3; hq: Q4; kd: V3; sd: V3; tq: Q4; sq: Q4; curl: V3; th: V3 }[] = [];
  private phase = 0; private wl = 0; private foot = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, sx: 0, sz: 0, syaw: 0, step: 1, live: false, lift: 0.05 })); private pose: Pose = 'stand'; private snap = true;
  private shift = 0; private shiftTo = 0.6; private shiftIn = 2; private yawH = 0; private pitH = 0; private vy = 0; private vp = 0; private yawC = 0; private look = { yaw: 0, pitch: 0, in: 1 }; private lookOn = 0;
  private talk = 0; private g = [0, 1].map(() => ({ w: 0, to: 0, p: V(), goal: V(), open: 0.5, openTo: 0.5, hold: 0 })); private wasStress = 0; private toEar = 0; private talkedAt = -99; private lean = 0; private leanV = 0; private vLast = 0;
  private tail = V(); private tailV = V(); private headLast = V(); private torchT = -99; private rx = 0; private rz = 0; private ry = 0; private style: number; private hip: V3 = V();

  constructor(private f: Frame, private o: Build) {
    this.b = f.b; this.rnd = rng(o.seed + 5); this.breath = this.rnd() * TAU; this.style = Math.floor(this.rnd() * 3.999); this.shiftTo = this.rnd() < 0.5 ? 0.7 : -0.7; this.shift = this.shiftTo; this.time = this.rnd() * 40; const J = f.J, j = (i: number): V3 => V(J[i * 3], J[i * 3 + 1], J[i * 3 + 2]);
    for (let i = 0; i < NB; i++) { const p = PARENT[i]; this.T.push(p < 0 ? j(i) : j(i).sub(j(p))); }
    for (const [s, t] of [[1, 'L'], [-1, 'R']] as const) {
      const d = V(DX * s, DY, 0), h = d.clone().cross(Z).normalize(), nn = V(DY * s, -DX, 0), hq = this.basis(d, nn, s, new THREE.Quaternion()).invert(), g = (k: string): number => B[`${k}${t}` as BoneName], kd = j(g('shin')).sub(j(g('thigh'))).normalize(), sd = j(g('foot')).sub(j(g('shin'))).normalize(), leg = (u: V3) => { const hx = X.clone().addScaledVector(u, -u.dot(X)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(u, hx, V().crossVectors(u, hx))).invert(); };
      const map = (a: number, p: number, th: number): V3 => V((DX * a + DY * p) * s, DY * a - DX * p, th); this.rest.push({ d, h, hq, kd, sd, tq: leg(kd), sq: leg(sd), curl: V().crossVectors(d, nn).normalize(), th: map(0.74, 0.3, 0.6).cross(map(0.6, 0.75, -0.55)).normalize() });
    }
    this.layers.push(this.layer('stand', 1, 1)); this.eval(this.layers[0]);
  }
  /** Turns fingers direction and palm direction into a rotation (still to be combined with the rest pose). */
  private basis(F: V3, N: V3, s: number, q: Q4): Q4 { const f = a5.copy(F).normalize(), k = a6.copy(N).addScaledVector(f, -f.dot(N)).normalize(); if (s > 0) { const t = a4.crossVectors(k, f); m4.makeBasis(f, t, k); } else { const t = a4.crossVectors(f, k); m4.makeBasis(f, k, t); } return q.setFromRotationMatrix(m4); }

  // ---------------------------------------------------------------- orders from outside
  private layer(pose: Pose, e: number, rate: number): Layer { const real = this.seat > 0 && this.seat !== 0.45; return { pose, seat: (this.seat || 0.45) / this.b, onSeat: pose === 'sit' || real, e, rate, o: out() }; }
  private dying = -1; private gone = 0;
  setPose(p: Pose, s = 0.6): void {
    // Death takes time: the body folds, the knees give way, then it goes down and nothing moves any more
    if (p !== 'die') { this.dying = -1; this.gone = 0; } else if (s <= 0) { this.gone = 1; this.dying = 9; } else { if (this.dying < 0) { this.dying = 0; this.change('hurt', 0.4); } return; }
    this.change(p, s);
  }
  private fall(dt: number): void { const a = this.dying; if (a < 0) return; const b = (this.dying = a + dt); if (a < 0.6 && b >= 0.6) { const down = this.pose === 'lie' || this.seat > 0.5; if (!down) this.change('kneel', 0.55); } if (a < 1.35 && b >= 1.35) this.change('die', 0.8); if (b > 2) this.gone = Math.min(1, this.gone + dt * 0.5); }
  private change(p: Pose, s: number): void {
    const top = this.layers[this.layers.length - 1], l = this.layer(p, 0, 1 / Math.max(0.01, s)); if (s > 0 && top.pose === p && top.onSeat === l.onSeat) { top.seat = l.seat; return; }
    if (s > 0 && this.pose !== p && (this.pose === 'sit' || p === 'sit' || p === 'lie' || p === 'crouch' || (p === 'kneel' && this.dying < 0))) l.rate = Math.min(l.rate, 1 / 0.75);
    this.pose = p; if (s <= 0) { l.e = 1; this.layers = [l]; this.snap = true; } else { this.layers.push(l); if (this.layers.length > 4) this.layers.shift(); }
  }
  setSeat(h: number): void { this.seat = h; const top = this.layers[this.layers.length - 1]; if (top.pose === 'sit' && h) top.seat = h / this.b; }
  setEmotion(e: Emotion, s: number): void { this.emotion = e; this.feelTo = { ...CALM, ...FEEL[e] }; if (s <= 0) Object.assign(this.feel, this.feelTo); }
  setTalking(on: boolean): void { this.talk = on ? 1 : 0; if (on) this.talkedAt = this.time; else for (const g of this.g) g.to = 0; }

  // ---------------------------------------------------------------- body of every pose
  private body(l: Layer): void {
    const v = l.o.v, fem = this.o.fem, p = l.pose; v.fill(0); l.o.hq.identity(); const set = (k: number, ...x: number[]) => x.forEach((y, i) => (v[k + i] = y));
    // Standing is the start of everything
    v[HY] = 0.948; const w = lerp(0.105, 0.078, fem); set(FL, w, 0, 0.012, 0, 0.17, 0, 0.18, 0, 1); set(FR, -w, 0, -0.015, 0, -0.2, 0, -0.2, 0, 1); for (const k of [GL, GR]) set(k, 0.24, 0.34, 0.42, 0.5, 0.22, 0); v[LW] = 1; v[LI] = 1; v[TL] = v[TR] = 1; v[PLANT] = 1; v[UP] = 1; v[LOCO] = 1;
    const sit = l.onSeat && p !== 'stand' && p !== 'walk' && p !== 'run' && p !== 'crouch' && p !== 'kneel' && p !== 'lie' && p !== 'pound'; if (l.onSeat && (p === 'stand' || p === 'crouch' || p === 'kneel')) { v[HZ] += 0.34; v[FL + 2] += 0.34; v[FR + 2] += 0.34; }
    const seatPose = (back: number, spread: number, slide = 0): void => {
      const hy = l.seat + 0.118, hz = Math.max(-0.055, 0.285 / this.b - 0.425) + slide, knee = hz + 0.425, feet = Math.max(0, hy - 0.025 - (this.f.shin / this.b) - 0.086 - 0.015); v[HY] = hy; v[HZ] = hz; eul(l.o.hq, -back, 0, 0); v[UP] = 0; v[LOCO] = 0; v[PLANT] = feet > 0.02 ? 0 : 1;
      set(FL, spread + 0.012, feet, knee - 0.02, feet ? 0.25 : 0, 0.14, 0, 0.12 + spread * 0.7, 0.9, 0.8); set(FR, -spread - 0.005, feet, knee + (this.style & 1 ? 0.075 : -0.075), feet ? 0.3 : this.style & 1 ? 0 : 0.3, -0.16, 0, -0.1 - spread * 0.8, 0.9, 0.8);
    };
    if (sit) { const s = this.style; seatPose(0.12, lerp(0.115, 0.06, fem)); v[SX] = 0.1; v[CX] = 0.05; if (p === 'sit') { if (s === 1) { eul(l.o.hq, 0.2, 0, 0); v[SX] = 0.2; v[CX] = 0.13; set(GL, 0.7, 0.75, 0.8, 0.85, 0.4, 0); set(GR, 0.7, 0.75, 0.8, 0.85, 0.4, 0); } else if (s === 2) { v[CX + 1] = 0.05; } } }
    switch (p) {
      case 'run': v[SX] = 0.07; v[CX] = 0.05; set(GL, 0.8, 0.9, 1, 1, 0.4, 0); set(GR, 0.8, 0.9, 1, 1, 0.4, 0); v[TL] = v[TR] = 0; break;
      case 'lean': if (!sit) { v[HX] = 0.045; v[HY] = 0.94; eul(l.o.hq, -0.03, -0.12, 0.075); v[SX] = 0.05; v[SX + 2] = -0.1; v[CX + 2] = -0.07; v[CX] = 0.07; set(FL, 0.075, 0, 0.0, 0, 0.22, 0, 0.15, 0, 1); set(FR, -0.17, 0, 0.11, 0, -0.42, 0, -0.45, 0, 1); set(GL, 0.35, 0.45, 0.5, 0.6, 0.6, 0.2); v[TL] = 0; } else { v[SX] = 0.2; v[CX] = 0.12; eul(l.o.hq, 0.12, 0, 0); } break;
      case 'crouch': v[HY] = 0.345; v[HZ] += -0.09; eul(l.o.hq, 0.42, 0.1, 0); v[SX] = 0.28; v[CX] = 0.16; set(FL, 0.13, 0, 0.13, 0, 0.3, 0, 0.45, 0.7, 1); set(FR, -0.11, 0, -0.1, 0.72, -0.12, 0, -0.35, 0.05, 1); if (l.onSeat) { v[FL + 2] += 0.34; v[FR + 2] += 0.34; } v[UP] = 0; v[LOCO] = 0; v[TL] = 0.4; v[TR] = 0.6; v[LI] = 0.4; break;
      case 'cower': if (sit) { eul(l.o.hq, 0.35, 0, 0); v[SX] = 0.42; v[CX] = 0.32; } else { v[HY] = 0.235; v[HZ] = -0.17; eul(l.o.hq, 0.12, 0, 0); v[SX] = 0.5; v[CX] = 0.42; set(FL, 0.095, 0, 0.14, 0, 0.12, 0, 0.2, 1, 0.55); set(FR, -0.1, 0, 0.09, 0, -0.18, 0, -0.2, 1, 0.55); v[UP] = 0; v[LOCO] = 0; } v[NX] = 0.3; v[DN] = 0.3; v[LW] = 0.35; v[LI] = 0; set(GL, 0.35, 0.35, 0.4, 0.45, 0.1, 0.4); set(GR, 0.35, 0.35, 0.4, 0.45, 0.1, 0.4); v[TL] = v[TR] = 0; v[KL] = v[KR] = 0.25; break;
      case 'kneel': v[HY] = 0.505; v[HZ] += -0.05; eul(l.o.hq, 0.16, -0.1, 0); v[SX] = 0.16; v[CX] = 0.1; set(FL, 0.13, 0, 0.36, 0, 0.16, 0, 0.25, 0.5, 1); set(FR, -0.09, 0.0, -0.44, 1.15, -0.05, 0, -0.12, -1, 0.35); if (l.onSeat) { v[FL + 2] += 0.34; v[FR + 2] += 0.34; } v[UP] = 0; v[LOCO] = 0; v[LI] = 0.3; v[NX] = 0.1; v[DN] = 0.18; v[GAZE] = -0.2; break;
      case 'die': case 'lie': v[HY] = 0.112; v[HZ] = 0.02; l.o.hq.setFromAxisAngle(X, -Math.PI / 2 + 0.03); set(FL, 0.13, 0.0, 0.83, -1.15, 0.35, 0, 0.35, 1, 0); set(FR, -0.16, 0, 0.52, -0.1, -0.2, 0, -0.35, 1, 0.1); v[UP] = v[LOCO] = v[PLANT] = 0; v[NX] = 0.12; v[DN] = 0.06; v[DN + 1] = 0.2; v[TL] = 0; v[TR] = 0.35; v[LW] = 0.7; v[LI] = 0.25; if (p === 'die' || this.emotion === 'neutral' || this.emotion === 'cold') { v[ASLEEP] = 1; v[LW] = v[LI] = 0; v[DN + 1] = 0.55; if (p === 'die') { v[TR] = 0; v[DN + 1] = this.style & 1 ? 0.95 : -0.95; v[DN + 2] = 0.14; set(FL, 0.22, 0, 0.875, -1.1, 0.75, 0, 1, 0.35, 0); set(FR, -0.13, 0, 0.85, -1.0, -0.8, 0, -1, 0.3, 0); } if (p !== 'die') set(FR, -0.17, 0, 0.8, -1.1, -0.5, 0, -0.4, 1, 0); } break;
      case 'slump': if (sit) { seatPose(0.42, 0.13, 0.07); v[SX] = 0.36; v[CX] = 0.3; v[SX + 2] = -0.1; v[CX + 2] = -0.08; } else { v[HY] = 0.128; v[HZ] = -0.22; eul(l.o.hq, -0.38, 0.06, 0); v[SX] = 0.4; v[CX] = 0.28; v[CX + 2] = -0.08; set(FL, 0.17, 0, 0.6, -1.0, 0.4, 0, 0.3, 1, 0.1); set(FR, -0.12, 0, 0.3, 0, -0.2, 0, -0.3, 1, 0.2); v[UP] = v[LOCO] = v[PLANT] = 0; } v[NX] = 0.28; v[DN] = 0.25; v[DN + 2] = -0.18; v[LW] = 0.8; v[LI] = 0.1; v[TL] = 0.2; v[TR] = 0.5; v[KL] = v[KR] = -0.08; if (this.emotion === 'neutral') { v[ASLEEP] = 1; v[LW] = v[LI] = 0; } break;
      case 'sleep': if (sit) { seatPose(0.24, 0.11, 0.03); v[SX] = 0.12; v[CX] = 0.1; const s = this.style & 1 ? 1 : -1; v[NX] = 0.1; v[NX + 2] = 0.16 * s; v[DN] = 0.2; v[DN + 2] = 0.2 * s; v[DN + 1] = 0.12 * s; } else {
        v[HY] = 0.165; l.o.hq.setFromAxisAngle(Z, 1.42).multiply(qa.setFromAxisAngle(X, -Math.PI / 2)); v[SX] = 0.32; v[CX] = 0.22; v[NX] = 0.2; v[DN] = 0.1; v[NX + 2] = 0.14; v[DN + 2] = 0.16; set(FL, -0.1, 0.14, 0.6, 0, 0, 1, -1, 0.1, 0.2); set(FR, -0.17, 0.045, 0.52, 0, 0, 1, -1, 0, 0.1); v[UP] = v[LOCO] = v[PLANT] = 0; } v[LW] = v[LI] = 0; v[ASLEEP] = 1; v[TL] = v[TR] = 0; break;
      case 'arms_crossed': v[TL] = v[TR] = 0; v[CX] += 0.03; v[KL + 1] = v[KR + 1] = 0.12; set(GL, 0.25, 0.25, 0.25, 0.3, 0.1, 0); set(GR, 0.4, 0.4, 0.45, 0.5, 0.2, 0); break;
      case 'hands_up': v[TL] = v[TR] = 0; v[SX] -= 0.04; set(GL, 0.08, 0.1, 0.12, 0.16, 0.05, 0.8); set(GR, 0.08, 0.1, 0.12, 0.16, 0.05, 0.8); v[KL] = v[KR] = 0.16; break;
      case 'point': v[CX + 1] = 0.16; v[SX + 1] = 0.08; v[SX] += 0.03; set(GR, 0.03, 1.35, 1.45, 1.5, 0.75, 0); v[KR + 1] = 0.22; v[TL] = 0.6; v[TR] = 0; if (!sit) { v[FL + 2] = -0.09; v[FR + 2] = 0.1; } break;
      case 'radio': v[TR] = 0; set(GR, 0.6, 0.62, 0.64, 0.64, 0.1, 0.1); v[PR + 1] = 1; v[NX] = 0.03; v[DN + 1] = -0.06; break;
      case 'phone': { const k = this.toEar; v[TR] = 0; v[TL] = lerp(0.2, 1, k); set(GR, 0.04, 0.03, 0.04, 0.07, 0.42, 0.05); v[PR] = 1; v[NX] = lerp(0.2, 0.03, k); v[DN] = lerp(0.26, 0.04, k); v[DN + 2] = -0.08 * k; v[LW] = lerp(0.55, 0.9, k); v[LI] = k * 0.7; v[GAZE] = lerp(-0.34, 0, k); break; }
      case 'write': v[TL] = v[TR] = 0; v[PR + 2] = v[PR + 3] = 1; v[NX] = 0.2; v[DN] = 0.24; v[LW] = 0.5; v[LI] = 0; v[GAZE] = -0.36; v[CX] += 0.07; set(GR, 0.66, 0.78, 0.95, 1.1, 0.62, 0); set(GL, 0.03, 0.03, 0.03, 0.05, 0.4, 0.1); break;
      case 'carry': v[TL] = v[TR] = 0; v[PR + 4] = 1; if (!sit) eul(l.o.hq, -0.06, 0, 0); v[CX] -= 0.05; set(GL, 0.03, 0.03, 0.03, 0.04, -0.45, 0.1); set(GR, 0.03, 0.03, 0.03, 0.04, -0.45, 0.1); v[KL] = v[KR] = -0.05; break;
      case 'hurt': v[TR] = 0; v[TL] = 0.6; if (!sit) { eul(l.o.hq, 0.14, 0.05, -0.05); v[HY] = 0.915; v[HX] = 0.02; } v[SX] = 0.24; v[CX] = 0.16; v[SX + 2] = 0.12; v[CX + 1] = 0.1; v[NX] = 0.08; v[LW] = 0.85; v[LI] = 0.6; set(GR, 0.35, 0.35, 0.4, 0.4, 0.2, 0.3); break;
      case 'pound': v[TL] = v[TR] = 0; eul(l.o.hq, 0.1, 0, 0); v[HZ] += -0.05; v[SX] = 0.05; set(FL, 0.1, 0, 0.12, 0, 0.12, 0, 0.1, 0, 1); set(FR, -0.12, 0, -0.2, 0.2, -0.25, 0, -0.2, 0, 1); set(GR, 1.35, 1.4, 1.45, 1.5, 0.8, 0); set(GL, 0.1, 0.1, 0.12, 0.15, 0.1, 0.7); v[KL] = v[KR] = 0.14; break;
      case 'reach': v[TR] = 0; v[SX] += 0.12; v[CX] += 0.07; v[CX + 1] = 0.22; v[KR + 1] = 0.25; set(GR, 0.18, 0.22, 0.28, 0.35, 0.1, 0.5); if (!sit) { eul(l.o.hq, 0.1, 0.08, 0); v[FR + 2] = 0.14; v[FL + 2] = -0.12; v[HZ] = 0.02; } v[LI] = 0.5; break;
      case 'walk': case 'stand': if (this.o.torch && this.time - this.torchT < 4) { v[PR + 5] = 1; v[TR] = 0; set(GR, 1.0, 1.05, 1.1, 1.15, 0.7, 0); } break;
    }
    const st = this.o.stoop ?? 0; if (st && !v[ASLEEP]) { v[SX] += st * 0.5; v[CX] += st * 0.6; v[NX] += st * 0.4; }
  }

  // ---------------------------------------------------------------- hands of every pose. They are found after spine and legs, so they can hold on to them.
  /** A point given on the resting body (units of b), carried along by a bone. */
  private pt(bone: number, x: number, y: number, z: number, o: V3): V3 { const J = this.f.J, b = this.b; return o.set(x * b - J[bone * 3], y * b - J[bone * 3 + 1], z * b - J[bone * 3 + 2]).applyQuaternion(this.G[bone]).add(this.P[bone]); }
  /** Put the hand so that the point `along, lift` of the palm (metres of a man's hand) touches `at`. F = fingers, N = out of the palm, e = where the elbow goes. `by` = bone that F, N and e belong to. */
  private put(h: Hand, s: number, at: V3, F: V3, N: V3, e: V3, by = -1, along = 0.065, lift = 0.02, side = 0): void { if (by >= 0) { const q = this.G[by]; F.applyQuaternion(q); N.applyQuaternion(q); e.applyQuaternion(q); } const f = F.normalize(), k = N.addScaledVector(f, -f.dot(N)).normalize(), t = side ? a3.crossVectors(s > 0 ? k : f, s > 0 ? f : k) : a3; h.p.copy(at).addScaledVector(f, -along * this.f.hand).addScaledVector(k, -lift * this.f.hand); if (side) h.p.addScaledVector(t, -side * this.f.hand); this.basis(f, k, s, h.q).multiply(this.rest[s > 0 ? 0 : 1].hq); h.e.copy(e).normalize(); }
  private hang(h: Hand, s: number, swing: number, bend: number, wide = 0): void {
    const i = s > 0 ? B.armL : B.armR, S = this.P[i], f = this.f, L = (f.arm + f.fore) * (0.975 - bend * 0.1), x = Math.max((Math.abs(S.x - this.hip.x) + 0.035 * this.b) , this.o.wide + 0.014 * this.b) + wide, a = swing, z = Math.sin(a) * L, y = Math.cos(a) * L;
    a1.set(this.hip.x + s * x, S.y, S.z + 0.015 * this.b); const dx = a1.x - S.x, down = Math.sqrt(Math.max(0.01, L * L - dx * dx)); h.p.set(a1.x, S.y - (y / L) * down + bend * 0.02, a1.z + z); this.basis(a1.set(-s * 0.06, -1, 0.1 + swing * 1.1 + bend * 0.4), a2.set(-s, 0, -0.32), s, h.q).multiply(this.rest[s > 0 ? 0 : 1].hq); h.e.set(s * 0.32, 0, -1);
  }
  private hands(l: Layer): void {
    const v = l.o.v, b = this.b, p = l.pose, o = this.o, bel = o.belly / b, bu = o.bust / b, sit = v[UP] < 0.5 && l.onSeat, c = V_, F = F_, N = N_, E = E_, t = this.time;
    for (let k = 0; k < 2; k++) {
      const s = k ? -1 : 1, h = l.o.h[k], th = k ? B.thighR : B.thighL, run = smooth(2, 3, this.speed), swing = Math.sin((this.phase + (k ? 0.5 : 0)) * TAU - Math.PI / 2 - 0.25) * this.wl, amp = lerp(0.36 * clamp(this.speed / 1.4, 0.3, 1.25), 0.75, run);
      const thigh = (y = 0.66, x = 0.0, lift = 0.0, turn = 0.3): void => { this.put(h, s, this.pt(th, s * (0.087 + x), y, 0.098 + lift, c), F.set(-s * turn, -1, 0.05), N.set(0, 0, -1), E.set(0, 0, 0), th, 0.06, 0.017); h.e.set(s * 0.8, -0.1, -0.9).normalize(); };
      const lap = (): void => { const f = k ? 0 : 1; this.put(h, s, this.pt(B.hips, s * 0.015, 0.965 + f * 0.012, bel + 0.075 + f * 0.028, c), F.set(-s * 1, -0.25, 0.32), N.set(-s * 0.15, f ? -0.2 : 0.55, f ? -1 : 0.4), E.set(s * 0.7, -0.4, -0.7), -1, 0.07, 0.016); };
      // What the hands do when the pose does not ask for them
      if (sit) thigh(); else this.hang(h, s, -swing * amp + 0.05, run > 0 ? run : Math.max(0, -swing * this.wl) * 0.5 + 0.1);
      if (!sit && run * this.wl > 0.01 && (p === 'run' || p === 'walk' || p === 'stand')) { const S = this.P[k ? B.armR : B.armL], w = run * this.wl, sw = -swing; c.set(S.x + s * 0.02 * b - s * Math.max(0, sw) * 0.09 * b, S.y - (0.27 - Math.max(0, sw) * 0.13 + Math.max(0, -sw) * 0.03) * b, S.z + (0.13 + sw * 0.25) * b); h.p.lerp(c, w); this.basis(F.set(-s * 0.25, 0.25 + sw * 0.4, 1), N.set(-s, 0, 0.1), s, qa).multiply(this.rest[k].hq); h.q.slerp(qa, w); h.e.lerp(E.set(s * 0.45, -0.5, -1).normalize(), w); }
      switch (p) {
        case 'sit': if (this.style === 1) { const kn = this.P[B.shinL], kr = this.P[B.shinR]; c.copy(kn).add(kr).multiplyScalar(0.5); c.x += s * 0.012 * b; c.y += (0.095 - k * 0.012) * b; c.z -= 0.0 * b; this.put(h, s, c, F.set(-s * 0.5, -0.35, 1), N.set(-s, 0.1, -0.45), E.set(s, -0.35, -0.5), -1, 0.075, 0.013); } else if (this.style === 2) { if (k) thigh(0.62, -0.005); else thigh(0.79, -0.03, 0.004, 0.8); } else if (this.style === 3) lap(); break;
        case 'lean': if (!sit && !k) this.put(h, s, this.pt(B.hips, o.wide / b + 0.012, 0.99, 0.0, c), F.set(-0.35, -0.55, 0.85), N.set(-1, -0.1, -0.35), E.set(1, 0.1, -0.35), B.hips, 0.06, 0.018); break;
        case 'crouch': if (!k) { this.put(h, s, this.pt(B.shinL, 0.045, 0.6, 0.13, c), F.set(-0.55, -0.75, 0.6), N.set(-0.4, -0.9, -0.3), E.set(1, 0.1, -0.4), -1, 0.03, 0.02); } else this.put(h, s, c.set(-0.07 * b, 0.2 * b, 0.46 * b).add(a1.set(0, 0, l.onSeat ? 0.34 * b : 0)), F.set(0.15, -0.75, 0.65), N.set(0.5, -0.65, -0.5), E.set(-0.9, 0.1, -0.5)); break;
        case 'cower': this.put(h, s, this.pt(B.head, s * 0.052, o.top / b - 0.055, -0.045, c), F.set(-s * 0.45, 0.35, -0.85), N.set(-s * 0.4, -1, 0.05), E.set(0, 0, 0), B.head, 0.07, 0.022); h.e.set(s * 0.65, -0.35, 0.85).normalize(); break;
        case 'kneel': if (!k) { this.put(h, s, this.pt(B.thighL, 0.085, 0.57, 0.1, c), F.set(-0.25, -1, 0.05), N.set(0, 0, -1), E.set(0, 0, 0), B.thighL, 0.05, 0.018); h.e.set(1, 0, -0.5).normalize(); } else { this.put(h, s, c.set((-0.06 + wob(t * 0.9) * 0.015) * b, (0.43 + wob(t * 1.3) * 0.012) * b, (0.4 + (l.onSeat ? 0.34 : 0)) * b), F.set(0.25, -0.35, 1), N.set(0.35, -1, -0.2), E.set(-0.9, -0.2, -0.6)); } break;
        case 'die': this.pt(B.hips, s * (k ? 0.42 : 0.33), k ? 1.12 : 0.92, -0.08, c); c.y = 0.035 * b; this.put(h, s, c, F.set(s * (k ? 0.9 : 0.25), -0.02, k ? -0.3 : 1), N.set(-s * 0.25, 1, 0), E.set(s, 0, -0.4), -1, 0.07, -0.02); break;
        case 'lie': if (k) this.put(h, s, this.pt(B.spine, -0.02, 1.08, bel + 0.006, c), F.set(1, 0.1, 0), N.set(0, 0, -1), E.set(-1, -0.15, -0.2), B.spine, 0.06, 0.018); else { this.pt(B.hips, 0.34, 0.9, -0.08, c); c.y = 0.035 * b; this.put(h, s, c, F.set(0.15, -0.02, 1), N.set(-0.25, 1, 0), E.set(1, 0, -0.4), -1, 0.07, -0.02); } break;
        case 'slump': if (k) { if (sit) { lap(); } else thigh(0.72, -0.02, 0.0, 0.5); } else if (sit) { thigh(0.68, 0.0, 0.006, 0.1); this.basis(F.set(-0.45, -0.2, 1), N.set(-0.55, 0.9, 0.1), s, h.q).multiply(this.rest[k].hq); h.p.y += 0.02 * b; } else { this.pt(B.hips, 0.27, 0.9, 0.06, c); c.y = 0.035 * b; this.put(h, s, c, F.set(0.35, -0.03, 1), N.set(-0.3, 1, 0), E.set(1, 0.1, -0.6), -1, 0.07, -0.02); } break;
        case 'sleep': if (sit) lap(); else if (k) { this.pt(B.head, -0.09, this.f.org[1] / b + 0.06, 0.03, c); c.y = Math.max(0.03 * b, c.y - 0.01 * b); this.put(h, s, c, F.set(-0.25, 0, -1), N.set(0, 1, 0), E.set(-1, 0, 0.4), -1, 0.07, 0.012); } else { this.pt(B.chest, 0, 1.18, bu + 0.17, c); c.y = 0.04 * b; this.put(h, s, c, F.set(-0.75, -0.05, -0.65), N.set(0.05, -1, 0), E.set(-0.2, 0.7, 0.9), -1, 0.07, 0.02); } break;
        case 'arms_crossed': if (k) this.put(h, s, this.pt(B.chest, 0.185, 1.275, bu + 0.022, c), F.set(0.85, 0.32, -0.42), N.set(-0.35, 0.05, -1), E.set(-0.75, -1, 0.28), B.chest, 0.06, 0.022); else this.put(h, s, this.pt(B.chest, -0.135, 1.2, bu + 0.004, c), F.set(-1, 0.18, -0.3), N.set(-0.2, 0, -1), E.set(0.75, -1, 0.2), B.chest, 0.06, 0.02); break;
        case 'hands_up': { const w = wob(t * 0.8 + k * 3) * 0.008; this.put(h, s, this.pt(B.chest, s * 0.3, 1.575 + w, 0.2, c), F.set(s * 0.12, 1, 0.02), N.set(-s * 0.1, 0.05, 1), E.set(s * 0.9, -1, -0.1), B.chest); break; }
        case 'point': if (k) { const S = this.P[B.armR]; c.set(S.x + 0.05 * b, S.y + 0.02 * b, S.z + 0.62 * b); this.put(h, s, c, F.set(0.1, 0.03, 1), N.set(0.55, -0.85, 0), E.set(-0.6, -0.9, 0), -1, 0.09, 0.0); } break;
        case 'radio': if (k) { const y = this.f.org[1] / b; this.put(h, s, this.pt(B.head, -0.028, y - 0.035, b < 0.85 ? 0.178 : 0.158, c), F.set(0.95, 0.12, 0.25), N.set(0.32, 0.16, -1), E.set(0, 0, 0), B.head, 0.07, 0.066, 0.004); h.e.set(-0.75, -1, 0.05).normalize(); } break;
        case 'phone': if (k) { const y = this.f.org[1] / b, hs = this.f.hs / b, K = this.toEar; this.put(h, s, this.pt(B.chest, -0.035, 1.27, bu + 0.17, c), F.set(0.28, 0.62, 0.72), N.set(0.1, 0.72, -0.7), E.set(-0.75, -1, -0.1), B.chest, 0.092, 0.032); if (K > 0.001) { const h2 = tmpH; this.put(h2, s, this.pt(B.head, -0.092 * hs, y + 0.085 * hs, 0.02 * hs, c), F.set(0.02, 0.86, -0.5), N.set(1, 0.06, 0.12), E.set(0, 0, 0), B.head, 0.092, 0.034); h2.e.set(-0.7, -1, 0.35).normalize(); mixHand(h, h2, K, 0.06 * b); } } break;
        case 'write': { const y = sit ? 1.12 : 1.16; this.pt(B.chest, 0.03, y, bel + 0.15, c); if (!k) this.put(h, s, c, F.set(-0.55, 0.12, 0.85), N.set(0, 0.88, -0.48), E.set(0.7, -1, -0.3), B.chest, 0.1, 0.031, -0.036); else { const u = (t * 0.32) % 1, wr = u < 0.86 ? 1 : 0, row = Math.floor(t * 0.32) % 4; c.x += (lerp(0.045, -0.045, u / 0.86) * wr - 0.03 * (1 - wr)) * b + Math.sin(t * 17) * 0.004 * wr; c.y += (0.022 - row * 0.008) * b + Math.sin(t * 23) * 0.003 * wr + (1 - wr) * 0.012; c.z += 0.02 * b; this.put(h, s, c, F.set(0.55, -0.12, 0.8), N.set(0.45, -0.85, -0.2), E.set(-0.9, -0.8, -0.3), B.chest, 0.159, 0.065, 0.019); } break; }
        case 'carry': this.put(h, s, this.pt(B.chest, s * 0.187, 1.05, bel_(this) + 0.09 + (o.stoop ? 0.05 : 0), c), F.set(-s * 0.05, -0.3, 1), N.set(-s, 0, -0.05), E.set(s * 1.6, -0.7, -0.6), B.chest, 0.075, 0.02); break;
        case 'hurt': if (k) this.put(h, s, this.pt(B.spine, 0.045, 1.09, bel + 0.008, c), F.set(1, -0.18, -0.3), N.set(-0.2, 0, -1), E.set(-1, -0.7, 0.1), B.spine, 0.06, 0.018); break;
        case 'pound': { const cy = (t * 1.05) % 3.4, hit = cy < 2.2 ? Math.abs(Math.sin(cy * Math.PI * 1.36)) : 0, back = k ? smooth(0.1, 1, hit) : 0; c.set(s * (k ? 0.13 : 0.2) * b, (k ? 1.52 + back * 0.06 : 1.4 + wob(t * 0.5) * 0.01) * b, (0.4 - back * 0.17) * b); this.put(h, s, c, F.set(-s * 0.1, 1, k ? -0.1 - back * 0.5 : 0.02), N.set(k ? 0.75 : 0, k ? -0.0 : 0, 1), E.set(s * 0.7, -1, -0.15), -1, 0.08, k ? 0.03 : 0.012); break; }
        case 'reach': if (k) { const S = this.P[B.armR]; c.set(S.x + 0.07 * b, S.y + (sit ? -0.18 : -0.12) * b + wob(t * 0.7) * 0.008, S.z + 0.6 * b); this.put(h, s, c, F.set(0.12, -0.02, 1), N.set(0.5, -1, 0.1), E.set(-0.8, -0.8, 0), -1, 0.09, 0.01); } break;
        case 'walk': case 'stand': if (k && v[PR + 5] > 0) { const S = this.P[B.armR]; c.set(S.x - 0.0 * b, S.y - 0.24 * b, S.z + 0.3 * b); this.put(h, s, c, F.set(0.9, 0.05, 0.12), N.set(0.05, 0.98, 0.1), E.set(-0.5, -0.6, -1)); this.basis(F.set(0.35, 1, 0.15), N.set(1, -0.3, 0), s, h.q).multiply(this.rest[1].hq); } break;
      }
    }
  }
  private eval(l: Layer): void { this.body(l); }

  // ---------------------------------------------------------------- one frame. `rx, rz, ry` = where the root stands in the world.
  update(dt: number, rx: number, rz: number, ry: number, eye: V3, face: FaceModel, lod: 0 | 1 | 2): void {
    const b = this.b, f = this.f, cur = this.cur, v = cur.v, G = this.G, P = this.P, L = this.L, fe = this.feel; this.time += dt; this.fall(dt); const t = this.time, first = this.snap; if (Math.hypot(rx - this.rx, rz - this.rz) > 0.6) this.snap = true; this.rx = rx; this.rz = rz; this.ry = ry;
    for (const k in fe) { const q = k as keyof Feel; fe[q] = near(fe[q], this.feelTo[q], q === 'up' || q === 'tremble' ? 5 : 2.4, dt); }
    if (this.speed > 0.4) this.torchT = t; const stress = face.stress; if (stress > 0.1) this.talkedAt = t; this.toEar = near(this.toEar, t - this.talkedAt < 5 ? 1 : 0, 4.5, dt);
    // Mix the poses
    for (const l of this.layers) l.e = Math.min(1, l.e + dt * l.rate); while (this.layers.length > 1 && this.layers[1].e >= 1) this.layers.shift(); this.layers[0].e = 1; let trans = 0;
    this.layers.forEach((l, i) => { this.eval(l); const e = i ? l.e * l.e * l.e * (l.e * (l.e * 6 - 15) + 10) : 1; if (!i) { v.set(l.o.v); cur.hq.copy(l.o.hq); } else { const w = l.o.v, dy = Math.abs(w[HY] - v[HY]); for (let k = 0; k < NP; k++) v[k] += (w[k] - v[k]) * e; cur.hq.slerp(l.o.hq, e); trans = Math.max(trans, Math.sin(Math.PI * e) * clamp(dy * 2.4)); } });
    const awake = 1 - v[ASLEEP], live = clamp(v[LW] + v[LI] + 0.3) * awake;
    // Breathing
    const run = smooth(2.2, 3.4, this.speed); this.breath += dt * TAU * lerp(fe.rate, 0.75, run) * lerp(1, 0.7, v[ASLEEP]) * (1 - this.gone); const br = Math.sin(this.breath) * 0.5 + Math.sin(this.breath * 2 - 0.6) * 0.12, amp = (1 - this.gone) * (fe.amp * (1 - 0.2 * v[ASLEEP]) + run) * (0.92 + 0.16 * wob(t * 0.21));
    // Weight goes from one leg to the other
    if ((this.shiftIn -= dt) < 0) { this.shiftIn = (4 + this.rnd() * 8) / fe.sway; this.shiftTo = (this.shiftTo > 0 ? -1 : 1) * (0.35 + this.rnd() * 0.65); } this.shift = near(this.shift, this.shiftTo, 1.7, dt);
    // Walking
    const wlTo = this.speed > 0.12 ? v[LOCO] : 0; if (wlTo > 0.5 && this.wl < 0.02) this.phase = this.shift > 0 ? 0.52 : 0.02; this.wl = first && this.speed > 0.12 ? wlTo : near(this.wl, wlTo, wlTo > this.wl ? 9 : 7, dt); if (this.wl < 0.003) this.wl = 0; const wl = this.wl, sp = this.speed / Math.sqrt(b);
    const rate = lerp(0.56 + 0.32 * Math.min(sp, 2.2), 1.32 + 0.045 * sp, run), stride = Math.max(0.05, this.speed / rate), duty = lerp(0.62, 0.36, run); this.phase = (this.phase + dt * rate) % 1; const A = (stride * duty) / 2, ph = this.phase, small = clamp(this.speed / 0.9), acc = clamp((this.speed - this.vLast) / Math.max(dt, 0.008), -4, 4); this.vLast = this.speed; this.lean = near(this.lean, acc * 0.035 * wl, 6, dt);
    const c2 = Math.cos((ph - 0.31) * 2 * TAU), sL = Math.sin((ph - 0.06) * TAU), stand = v[UP] * (1 - wl), sh = this.shift * stand, fem = this.o.fem;
    v[HX] += sh * 0.032 + wl * sL * lerp(0.022, 0.012, run) + stand * wob(t * 0.5) * 0.004 * fe.sway; v[HY] += -Math.abs(sh) * 0.006 + wl * (lerp(-0.016 + c2 * 0.016, -0.045 - c2 * 0.032, run)) * small - v[UP] * fe.slump * 0.03; v[HZ] += stand * wob(t * 0.37 + 2) * 0.005;
    qa.copy(cur.hq); eul(qb, wl * lerp(0.03, 0.16, run) + this.lean + trans * 0.42, wl * Math.cos(ph * TAU) * -0.1 * small, sh * -0.045 * (1 + fem * 0.6) + wl * sL * lerp(0.045 + 0.02 * fem, 0.03, run) * small); qa.multiply(qb);
    L[B.hips].copy(qa); P[B.hips].set(v[HX] * b, v[HY] * b, v[HZ] * b); const old = (this.o.stoop ?? 0) * 0.3;
    // Spine
    const tr = fe.tremble * awake * 0.0045, k1 = br * 0.012 * amp, up = v[UP], sl = fe.slump * awake; const yawC = this.yawC;
    eul(L[B.spine], v[SX] + sl + trans * 0.1 + old * 0 + wl * run * 0.05 - k1 * 0.6, v[SX + 1] + yawC * 0.4 + wl * Math.cos(ph * TAU) * 0.09 * small, v[SX + 2] + sh * 0.05 - wl * sL * 0.04 * small + tr * Math.sin(t * 41));
    eul(L[B.chest], v[CX] + fe.chest * awake - k1 + stress * 0.022 * this.talkW(), v[CX + 1] + yawC * 0.6 + wl * Math.cos(ph * TAU) * lerp(0.1, 0.2, run) * small + wob(t * 0.33) * 0.012 * live, v[CX + 2] + sh * 0.035 + wob(t * 0.27 + 5) * 0.008 * live + tr * Math.sin(t * 37));
    this.fk(B.hips); this.fk(B.spine); this.fk(B.chest);
    // Head: turns after the eyes, together with a little of the chest
    qb.copy(G[B.chest]).invert(); const lw = this.target ? v[LW] : v[LI], q0 = this.headAim(eye, dt, qb, lw, first); void q0;
    const on = this.lookOn, hint = face.hint, nx = lerp(v[NX] + v[DN] + (fe.neck + fe.slump * 0.3) * awake, this.pitH, on), ny = lerp(v[NX + 1] + v[DN + 1], this.yawH, on), nz = v[NX + 2] + v[DN + 2] - this.yawH * 0.08 * on;
    eul(L[B.neck], nx * 0.42 + (this.target || on > 0 ? fe.neck * 0.25 * awake : 0) - k1 * 0.3, ny * 0.4, nz * 0.45); eul(L[B.head], nx * 0.58 + hint.nod - (on > 0 ? fe.neck * 0.25 * on * awake : 0) + k1 * 1.2, ny * 0.6 + hint.turn, nz * 0.55 + hint.tilt); this.fk(B.neck); this.fk(B.head);
    this.eyes(eye, face, v, on); this.swing(dt, first);
    // Collar bones
    for (let k = 0; k < 2; k++) { const s = k ? -1 : 1, K = k ? KR : KL, r = v[K] + fe.up * awake * lerp(1, 0.4, run) + br * 0.02 * amp - sh * s * 0.02, w = v[K + 1] + fe.fwd * awake; eul(L[k ? B.clavR : B.clavL], 0, -s * w, s * r); this.fk(k ? B.clavR : B.clavL); this.fk(k ? B.armR : B.armL); }
    this.legs(dt, v, A, duty, ph, run, wl, small, stand, sh, up);
    // Hands
    this.hip.set(P[B.hips].x, 0, P[B.hips].z); let e0 = 0; this.layers.forEach((l, i) => { this.hands(l); const e = i ? smooth(0, 1, l.e) : 1; if (!i) for (let k = 0; k < 2; k++) { const h = cur.h[k], o = l.o.h[k]; h.p.copy(o.p); h.q.copy(o.q); h.e.copy(o.e); } else { for (let k = 0; k < 2; k++) mixHand(cur.h[k], l.o.h[k], e, 0.05 * b); e0 = Math.max(e0, e); } });
    this.gesture(dt, stress, v, run); for (let k = 0; k < 2; k++) this.arm(k, cur.h[k], v);
    // Helpers and things in the hands
    for (const [h, , j, w] of HELPERS) { const p = PARENT[j]; qa.identity().slerp(L[j], w); G[h].copy(G[p]).multiply(qa); P[h].copy(P[j]); }
    this.fingers(v, fe, run);
    G[PROP.pad].copy(G[B.handL]); P[PROP.pad].copy(P[B.handL]); for (const p of [PROP.phone, PROP.radio, PROP.pen, PROP.torch]) { G[p].copy(G[B.handR]); P[p].copy(P[B.handR]); } G[PROP.box].copy(G[B.chest]); P[PROP.box].copy(P[B.chest]);
    this.write(v, br * amp); this.snap = false;
  }
  private talkW(): number { return this.time - this.talkedAt < 0.6 ? 1 : 0; }
  private fk(i: number): void { const p = PARENT[i]; if (p < 0) { this.G[i].copy(this.L[i]); return; } this.G[i].copy(this.G[p]).multiply(this.L[i]); this.P[i].copy(this.T[i]).applyQuaternion(this.G[p]).add(this.P[p]); }

  // ---------------------------------------------------------------- looking
  private want = { yaw: 0, pitch: 0 };
  private headAim(eye: V3, dt: number, inv: Q4, lw: number, first: boolean): void {
    const w = this.want, J = this.f.J; let yaw: number, pitch: number, fast = 5.5;
    if (this.target) { this.lookOn = first ? lw : near(this.lookOn, lw, 5, dt); this.world(this.target, a1).sub(a2.copy(this.T[B.neck]).applyQuaternion(this.G[B.chest]).add(this.P[B.chest]).add(a3.set(0, (J[B.head * 3 + 1] - J[B.neck * 3 + 1]) + 0.09 * this.f.hs, 0.05).applyQuaternion(this.G[B.chest]))).applyQuaternion(inv); yaw = Math.atan2(a1.x, a1.z); pitch = -Math.atan2(a1.y, Math.hypot(a1.x, a1.z)); if (Math.abs(yaw) > 2.3) { yaw = Math.sign(yaw) * 0.7; } }
    else {
      this.lookOn = first ? lw : near(this.lookOn, lw, 3, dt); const k = this.look; if ((k.in -= dt) < 0) { const back = this.rnd() < 0.45; k.in = (1.6 + this.rnd() * 4.5) / (this.feel.tremble > 0.3 ? 1.8 : 1); k.yaw = back ? this.rnd() * 0.16 - 0.08 : (this.rnd() + this.rnd() - 1) * 0.75; k.pitch = 0.05 + this.feel.slump * 0.9 + (this.rnd() - 0.45) * 0.16; }
      a1.set(Math.sin(k.yaw), -Math.tan(k.pitch), Math.cos(k.yaw)).applyQuaternion(inv); yaw = Math.atan2(a1.x, a1.z); pitch = -Math.atan2(a1.y, Math.hypot(a1.x, a1.z)); fast = 4;
    }
    w.yaw = yaw; w.pitch = pitch; const dz = 0.1, y = Math.abs(yaw) < dz ? yaw * 0.5 : Math.sign(yaw) * (dz * 0.5 + (Math.abs(yaw) - dz) * 0.88), gy = clamp(y, -1.1, 1.1), gp = clamp(pitch * 0.82, -0.6, 0.72);
    if (first) { this.yawH = gy; this.pitH = gp; this.vy = this.vp = 0; this.yawC = clamp(yaw * 0.2, -0.3, 0.3); return; }
    const st = fast * fast, d = 2 * fast * 0.95, h = Math.min(dt, 0.05); this.vy += ((gy - this.yawH) * st - this.vy * d) * h; this.yawH += this.vy * h; this.vp += ((gp - this.pitH) * st - this.vp * d) * h; this.pitH += this.vp * h; const cw = lw * (this.pose === 'write' || this.pose === 'carry' ? 0.3 : 1); this.yawC = near(this.yawC, clamp((yaw + this.yawC) * 0.24 * cw, -0.34, 0.34), 2.2, dt);
  }
  /** World to root space. */
  private world(p: V3, o: V3): V3 { const c = Math.cos(this.ry), s = Math.sin(this.ry), x = p.x - this.rx, z = p.z - this.rz; return o.set(x * c - z * s, p.y - this.y0, x * s + z * c); }
  y0 = 0;
  private eyes(eye: V3, face: FaceModel, v: Float32Array, on: number): void {
    this.eyeAt(eye, a2); if (this.target) this.world(this.target, a1).sub(a2); else a1.set(Math.sin(this.look.yaw), -Math.tan(this.look.pitch), Math.cos(this.look.yaw)); a1.applyQuaternion(qa.copy(this.G[B.head]).invert()); const y = Math.atan2(a1.x, a1.z), p = Math.atan2(a1.y, Math.hypot(a1.x, a1.z)), ok = Math.abs(y) < 1.9 ? 1 : 0, w = this.target ? Math.min(1, v[LW] * 1.3) * ok : on; face.setGaze(clamp(y, -0.6, 0.6) * w, lerp(v[GAZE], clamp(p, -0.45, 0.35), w));
  }
  eyeAt(eye: V3, o: V3): V3 { return o.copy(eye).applyQuaternion(this.G[B.head]).add(this.P[B.head]); }
  /** Hair that hangs from the head swings after it. */
  private swing(dt: number, first: boolean): void { const h = this.P[B.head], w = this.tailV, x = this.tail; a1.copy(h).sub(this.headLast); this.headLast.copy(h); if (first || dt <= 0) { w.set(0, 0, 0); x.set(0, 0, 0); } else { ea.setFromQuaternion(this.G[B.head], 'YXZ'); const gx = clamp(-ea.x * 0.7, -0.25, 0.7), gz = clamp(-ea.z * 0.8, -0.7, 0.7), k = Math.min(dt, 0.04); w.x += ((gx - x.x) * 60 - w.x * 7) * k + clamp(a1.z * 12 + a1.y * 5, -1, 1); w.z += ((gz - x.z) * 60 - w.z * 7) * k - clamp(a1.x * 12, -1, 1); x.addScaledVector(w, k); x.x = clamp(x.x, -0.3, 0.8); x.z = clamp(x.z, -0.8, 0.8); } eul(this.L[B.tail], x.x, 0, x.z); this.fk(B.tail); this.L[B.cape].identity(); this.fk(B.cape); for (const e of [B.eyeL, B.eyeR]) { this.G[e].copy(this.G[B.head]); this.P[e].copy(this.T[e]).applyQuaternion(this.G[B.head]).add(this.P[B.head]); } }

  // ---------------------------------------------------------------- legs
  private legs(dt: number, v: Float32Array, A: number, duty: number, ph: number, run: number, wl: number, small: number, stand: number, sh: number, up: number): void {
    const b = this.b, f = this.f, G = this.G, P = this.P, at = [LEG[0], LEG[1]]; const busy = [this.foot[0].step < 1, this.foot[1].step < 1];
    for (let k = 0; k < 2; k++) {
      const s = k ? -1 : 1, F = k ? FR : FL, o = at[k], pl = this.foot[k]; o.x = v[F] * b; o.y = v[F + 1] * b; o.z = v[F + 2] * b; o.pitch = v[F + 3]; o.yaw = v[F + 4]; o.free = v[F + 5];
      if (stand > 0.3) o.x += s * Math.max(0, -sh * s) * 0.012 * b; // the free leg stands a little further out
      // Where this foot is in the world, and whether it has to take a step
      const cs = Math.cos(this.ry), sn = Math.sin(this.ry), wx = this.rx + o.x * cs + o.z * sn, wz = this.rz - o.x * sn + o.z * cs, wy = this.ry + o.yaw, pw = v[PLANT] * (1 - wl);
      if (this.snap || pw < 0.5) { pl.x = wx; pl.z = wz; pl.yaw = wy; pl.step = 1; } else {
        const d = Math.hypot(wx - pl.x, wz - pl.z), dy = turnOf(wy - pl.yaw); if (pl.step >= 1 && !busy[1 - k] && (d > 0.055 || Math.abs(dy) > 0.38)) { pl.step = 0; pl.sx = pl.x; pl.sz = pl.z; pl.syaw = pl.yaw; pl.lift = 0.025 + Math.min(0.06, d * 0.25); busy[k] = true; }
        if (pl.step < 1) { pl.step = Math.min(1, pl.step + dt / 0.34); const e = smooth(0, 1, pl.step); pl.x = lerp(pl.sx, wx, e); pl.z = lerp(pl.sz, wz, e); pl.yaw = pl.syaw + turnOf(wy - pl.syaw) * e; o.y += Math.sin(Math.PI * pl.step) * pl.lift * b; o.pitch += Math.sin(Math.PI * Math.min(1, pl.step * 1.3)) * 0.22; }
        const x = pl.x - this.rx, z = pl.z - this.rz; o.x = lerp(o.x, x * cs - z * sn, pw); o.z = lerp(o.z, x * sn + z * cs, pw); o.yaw += turnOf(pl.yaw - wy) * pw;
      }
      if (wl > 0) {
        const p = (ph + (k ? 0.5 : 0)) % 1, w = wl; let z: number, y = 0, pit: number; const off = lerp(1.0, 1.25, run) * small; // toe-off angle
        if (p < duty) { const u = p / duty; z = lerp(A, -A, u); pit = -lerp(0.34, 0.08, run) * small * (1 - smooth(0, 0.18, u)) + off * 0.78 * smooth(lerp(0.52, 0.45, run), 1.04, u); }
        else { const u = (p - duty) / (1 - duty), m = -(1 - duty) / duty, u2 = u * u, u3 = u2 * u; z = -A + 2 * A * (3 * u2 - 2 * u3 + m * (u - 2 * u2 + u3) + m * (u3 - u2)); const lift = Math.sin(Math.PI * Math.pow(u, 0.8)); y = (lerp(0.045, 0.2, run) * lift + (run > 0 ? run * 0.06 * bell((u - 0.3) / 0.4) : 0)) * b * small; pit = off * lerp(0.75, 1, bell(u / 0.35)) * (1 - smooth(0.02, 0.62, u)) - lerp(0.34, 0.08, run) * small * smooth(0.55, 1, u); }
        o.x = lerp(o.x, s * lerp(lerp(0.075, 0.055, this.o.fem), 0.045, run) * b, w); o.y = lerp(o.y, y, w); o.z = lerp(o.z, z + v[HZ] * b - A * lerp(0.17, 0.3, run), w); o.pitch = lerp(o.pitch, pit, w); o.yaw = lerp(o.yaw, s * 0.09, w);
        if (w > 0.5) { pl.x = this.rx + o.x * cs + o.z * sn; pl.z = this.rz - o.x * sn + o.z * cs; pl.yaw = this.ry + o.yaw; pl.step = 1; }
      }
      // Ankle: the foot turns around the ball when the heel is up and around the heel when the toes are up
      const pv = o.pitch > 0 ? 0.135 * f.foot : -0.055 * f.foot; a1.set(0, f.ankle, -pv).applyAxisAngle(X, o.pitch); a1.z += pv; a1.applyAxisAngle(Y, o.yaw); o.a.set(o.x + a1.x, o.y + a1.y, o.z + a1.z); o.q.setFromAxisAngle(Y, o.yaw).multiply(qa.setFromAxisAngle(X, o.pitch));
    }
    // The hips come down when a leg would be too short
    if (up > 0.02) { let drop = 0; for (let k = 0; k < 2; k++) { const T = k ? B.thighR : B.thighL; a1.copy(this.T[T]).applyQuaternion(G[B.hips]).add(P[B.hips]); const R = (f.thigh + f.shin) * lerp(0.9965, 0.985, wl * 0), dx = a1.x - at[k].a.x, dz = a1.z - at[k].a.z, h = Math.sqrt(Math.max(0.01, R * R - dx * dx - dz * dz)); drop = Math.max(drop, a1.y - at[k].a.y - h); } this.drop = this.snap ? drop : drop > this.drop ? drop : near(this.drop, drop, 12, dt); const y = Math.min(0.14 * b, this.drop) * up; if (y > 0) for (const i of UPPER) P[i].y -= y; }
    for (let k = 0; k < 2; k++) {
      const T = k ? B.thighR : B.thighL, S = k ? B.shinR : B.shinL, FT = k ? B.footR : B.footL, TO = k ? B.toeR : B.toeL, r = this.rest[k], F = k ? FR : FL, o = at[k]; P[T].copy(this.T[T]).applyQuaternion(G[B.hips]).add(P[B.hips]);
      const d = a1.copy(o.a).sub(P[T]); let len = d.length(); const max = (f.thigh + f.shin) * 0.9985, min = Math.abs(f.thigh - f.shin) + 0.12 * b; if (len > max) { d.multiplyScalar(max / len); len = max; } else if (len < min) { d.multiplyScalar(min / len); len = min; } o.a.copy(P[T]).add(d); d.multiplyScalar(1 / len);
      const e = a2.set(lerp(v[F + 6], Math.sin(o.yaw) * 0.8, wl), lerp(v[F + 7], 0, wl), lerp(v[F + 8], 1, wl)); e.addScaledVector(d, -e.dot(d)); if (e.lengthSq() < 1e-4) e.set(0, 0, 1).addScaledVector(d, -d.z); e.normalize(); const ca = clamp((f.thigh * f.thigh + len * len - f.shin * f.shin) / (2 * f.thigh * len), -1, 1), sa = Math.sqrt(1 - ca * ca), hinge = V_.crossVectors(e, d).normalize();
      const u = a3.copy(d).multiplyScalar(ca).addScaledVector(e, sa); this.limb(u, hinge, r.tq, G[T]); P[S].copy(P[T]).addScaledVector(u, f.thigh); const w = a4.copy(o.a).sub(P[S]).normalize(); this.limb(w, hinge, r.sq, G[S]); P[FT].copy(o.a);
      G[FT].copy(o.q); if (o.free > 0.01) G[FT].slerp(qa.copy(G[S]).multiply(qb.setFromAxisAngle(X, 0.45)), o.free); this.L[TO].setFromAxisAngle(X, -clamp(o.pitch, 0, 1.1) * (1 - o.free)); G[TO].copy(G[FT]).multiply(this.L[TO]); P[TO].copy(this.T[TO]).applyQuaternion(G[FT]).add(P[FT]);
      for (const [c, p] of [[T, B.hips], [S, T], [FT, S]] as const) this.L[c].copy(G[p]).invert().multiply(G[c]);
    }
  }
  private drop = 0;
  private limb(d: V3, hinge: V3, rest: Q4, o: Q4): void { a5.copy(hinge).addScaledVector(d, -d.dot(hinge)).normalize(); a6.crossVectors(d, a5); o.setFromRotationMatrix(m4.makeBasis(d, a5, a6)).multiply(rest); }

  // ---------------------------------------------------------------- arms
  private arm(k: number, h: Hand, v: Float32Array): void {
    const f = this.f, G = this.G, P = this.P, L = this.L, s = k ? -1 : 1, g = k ? ARM_R : ARM_L, r = this.rest[k], fe = this.feel; void v;
    // The shoulder helps when the hand goes up or across
    const S0 = P[g.arm]; a1.copy(h.p).sub(S0); const reach = a1.length() / (f.arm + f.fore), hi = smooth(-0.1, 0.9, a1.y / (f.arm + f.fore)) * 0.42, fw = smooth(0.55, 1.05, reach) * clamp(a1.z / (f.arm + f.fore), -0.3, 1) * 0.3; if (hi + Math.abs(fw) > 0.01) { eul(qa, 0, -s * fw, s * hi); L[g.clav].multiply(qa); this.fk(g.clav); this.fk(g.arm); }
    const A = P[g.arm], d = a1.copy(h.p).sub(A); let len = d.length(); const max = (f.arm + f.fore) * 0.997, min = 0.1 * this.b; if (len > max) { d.multiplyScalar(max / len); len = max; } else if (len < min) { d.multiplyScalar(min / len); len = min; } P[g.hand].copy(A).add(d); d.multiplyScalar(1 / len);
    const e = a2.copy(h.e); if (fe.tight > 0 && h.e.y < 0.3) e.x -= s * 0.25 * fe.tight; e.addScaledVector(d, -e.dot(d)); if (e.lengthSq() < 1e-3) e.set(s * 0.3, -0.2, -1).addScaledVector(d, -d.dot(e)); e.normalize(); const ca = clamp((f.arm * f.arm + len * len - f.fore * f.fore) / (2 * f.arm * len), -1, 1), sa = Math.sqrt(1 - ca * ca), hinge = V_.crossVectors(e, d).normalize();
    const u = a3.copy(d).multiplyScalar(ca).addScaledVector(e, sa); this.swingTo(u, hinge, r, G[g.arm]); P[g.fore].copy(A).addScaledVector(u, f.arm); const w = a4.copy(P[g.hand]).sub(P[g.fore]).normalize(); this.swingTo(w, hinge, r, G[g.fore]);
    // The turn of the hand is shared by forearm and wrist
    const rel = qa.copy(G[g.fore]).invert().multiply(h.q); let tw = 2 * Math.atan2(rel.x * r.d.x + rel.y * r.d.y + rel.z * r.d.z, rel.w); tw = turnOf(tw); this.twist[k] = tw * s; G[g.fore].multiply(qb.setFromAxisAngle(r.d, clamp(tw, -2.2, 2.2) * 0.5)); G[g.hand].copy(h.q);
    // The upper arm follows a strong turn a little, as a real shoulder does
    if (Math.abs(tw) > 0.6) G[g.arm].multiply(qb.setFromAxisAngle(r.d, (tw - Math.sign(tw) * 0.6) * 0.18));
    L[g.arm].copy(G[g.clav]).invert().multiply(G[g.arm]); L[g.fore].copy(G[g.arm]).invert().multiply(G[g.fore]); L[g.hand].copy(G[g.fore]).invert().multiply(G[g.hand]);
  }
  /** Turn of each wrist, for checking poses: above 1.6 looks broken. */ readonly twist = [0, 0];
  private swingTo(d: V3, hinge: V3, r: { d: V3; h: V3 }, o: Q4): void { a5.copy(hinge).addScaledVector(d, -d.dot(hinge)).normalize(); a6.crossVectors(d, a5); o.setFromRotationMatrix(m4.makeBasis(d, a5, a6)); m4.makeBasis(r.d, r.h, a6.crossVectors(r.d, r.h)); o.multiply(qc.setFromRotationMatrix(m4).invert()); }

  // ---------------------------------------------------------------- hands that talk
  private gesture(dt: number, stress: number, v: Float32Array, run: number): void {
    const fe = this.feel, b = this.b, rise = stress > 0.45 && this.wasStress <= 0.45; this.wasStress = stress; const on = this.talkW() * (1 - run), chest = this.G[B.chest];
    if (rise && on) { const both = this.rnd() < 0.42, main = this.rnd() < 0.68 ? 1 : 0; for (let k = 0; k < 2; k++) { const g = this.g[k]; if (!both && k !== main) { if (this.rnd() < 0.4) g.to = 0; continue; } if (this.rnd() < 0.72 * Math.min(1.25, fe.energy) || g.to > 0) { g.to = clamp(0.55 + 0.4 * fe.energy, 0, 1); g.hold = 0.7 + this.rnd() * 1.3; g.openTo = this.rnd(); const s = k ? -1 : 1; g.goal.set(s * (0.1 + this.rnd() * 0.15), 1.13 + this.rnd() * 0.15 * fe.energy, this.o.belly / b + 0.16 + this.rnd() * 0.13 * fe.energy); } } }
    for (let k = 0; k < 2; k++) {
      const g = this.g[k], s = k ? -1 : 1; if ((g.hold -= dt) < 0 || !on) g.to = 0; const room = v[k ? TR : TL]; g.w = near(g.w, g.to * room, g.to > g.w ? 5.5 : 2.8, dt); if (g.w < 0.004) { g.w = 0; g.p.copy(g.goal); continue; } g.p.lerp(g.goal, 1 - Math.exp(-dt * 8)); g.open = near(g.open, g.openTo, 5, dt);
      const beat = stress * 0.035 * fe.energy, sit = v[HY] < 0.8 ? 0.02 : 0, c = this.pt(B.chest, g.p.x, g.p.y + 0.02 - beat + sit, g.p.z + beat * 0.6, F2); const o = g.open; this.put(tmpH, s, c, N2.set(-s * 0.45, 0.12 + o * 0.12, 1), E2.set(-s * (1 - o * 0.55), lerp(-0.35, 0.85, o), -0.1), a2.set(s * 0.75, -1, -0.35), B.chest); mixHand(this.cur.h[k], tmpH, smooth(0, 1, g.w), 0.03 * b); const K = k ? GR : GL; for (let i = 0; i < 6; i++) v[K + i] = lerp(v[K + i], [0.16, 0.24, 0.32, 0.4, 0.12, 0.35][i], g.w);
    } void chest;
  }
  private fingers(v: Float32Array, fe: Feel, run: number): void {
    for (let k = 0; k < 2; k++) {
      const s = k ? 'R' : 'L', K = k ? GR : GL, r = this.rest[k], free = v[k ? TR : TL], fist = Math.max(fe.fist * 0.95, run * 0.5) * free * (1 - this.g[k].w * 0.8) * (1 - v[ASLEEP]), live = wob(this.time * 0.6 + k * 4) * 0.05, G = this.G, P = this.P, H = k ? B.handR : B.handL;
      for (let i = 0; i < 4; i++) { const c = lerp(v[K + i] + live * (1 + i * 0.3), 1.4 + i * 0.05, fist), b1 = B[`${FINGERS[i]}1${s}`], b2 = B[`${FINGERS[i]}2${s}`]; qa.setFromAxisAngle(r.curl, c); if (v[K + 5]) qa.premultiply(qb.setFromAxisAngle(a1.copy(this.nrm(k)), (k ? -1 : 1) * (1.3 - i) * 0.1 * v[K + 5])); G[b1].copy(G[H]).multiply(qa); P[b1].copy(this.T[b1]).applyQuaternion(G[H]).add(P[H]); G[b2].copy(G[b1]).multiply(qa.setFromAxisAngle(r.curl, c * 1.12 + 0.05)); P[b2].copy(this.T[b2]).applyQuaternion(G[b1]).add(P[b1]); }
      const c = lerp(v[K + 4], 0.85, fist), t1 = B[`thA1${s}`], t2 = B[`thA2${s}`]; G[t1].copy(G[H]).multiply(qa.setFromAxisAngle(r.th, c * 0.75)); P[t1].copy(this.T[t1]).applyQuaternion(G[H]).add(P[H]); G[t2].copy(G[t1]).multiply(qa.setFromAxisAngle(r.th, c * 0.8)); P[t2].copy(this.T[t2]).applyQuaternion(G[t1]).add(P[t1]);
    }
  }
  private nrm(k: number): V3 { return k ? NR : NL; }

  // ---------------------------------------------------------------- matrices for the skin: rotation, and position minus the turned rest position
  private write(v: Float32Array, br: number): void {
    const M = this.mat, J = this.f.J; for (let i = 0; i < NBP; i++) {
      const q = this.G[i], p = this.P[i], o = i * 16; let sx = 1, sy = 1, sz = 1; if (i >= NB) sx = sy = sz = v[PR + i - NB] > 0.02 ? Math.min(1, v[PR + i - NB] * 1.4) : 0; else if (i === B.chest) { sx = 1 + br * 0.008; sz = 1 + br * 0.02; } else if (i === B.spine) { sz = 1 + br * 0.012; }
      const x2 = q.x + q.x, y2 = q.y + q.y, z2 = q.z + q.z, xx = q.x * x2, xy = q.x * y2, xz = q.x * z2, yy = q.y * y2, yz = q.y * z2, zz = q.z * z2, wx = q.w * x2, wy = q.w * y2, wz = q.w * z2, a = (1 - yy - zz) * sx, b = (xy + wz) * sx, c = (xz - wy) * sx, d = (xy - wz) * sy, e = (1 - xx - zz) * sy, f = (yz + wx) * sy, g = (xz + wy) * sz, h = (yz - wx) * sz, k = (1 - xx - yy) * sz, jx = J[i * 3], jy = J[i * 3 + 1], jz = J[i * 3 + 2];
      M[o] = a; M[o + 1] = b; M[o + 2] = c; M[o + 3] = 0; M[o + 4] = d; M[o + 5] = e; M[o + 6] = f; M[o + 7] = 0; M[o + 8] = g; M[o + 9] = h; M[o + 10] = k; M[o + 11] = 0; M[o + 12] = p.x - (a * jx + d * jy + g * jz); M[o + 13] = p.y - (b * jx + e * jy + h * jz); M[o + 14] = p.z - (c * jx + f * jy + k * jz); M[o + 15] = 1;
    }
  }
  /** The eyes turn after the face has decided where they look. */
  eyeball(i: number, pitch: number, yaw: number): void { const M = this.mat, q = qa.copy(this.G[B.head]).multiply(eul(qb, -pitch, yaw, 0)), p = this.P[i], J = this.f.J, o = i * 16; m4.makeRotationFromQuaternion(q); const e = m4.elements; for (let j = 0; j < 12; j++) M[o + j] = e[j]; a1.set(J[i * 3], J[i * 3 + 1], J[i * 3 + 2]).applyQuaternion(q); M[o + 12] = p.x - a1.x; M[o + 13] = p.y - a1.y; M[o + 14] = p.z - a1.z; }
  get asleep(): boolean { return this.cur.v[ASLEEP] > 0.5; }
}
const V_ = V(), F_ = V(), N_ = V(), E_ = V(), F2 = V(), N2 = V(), E2 = V(), tmpH = hand(), NL = V(DY, -DX, 0), NR = V(-DY, -DX, 0);
const LEG = [0, 1].map(() => ({ x: 0, y: 0, z: 0, pitch: 0, yaw: 0, free: 0, a: V(), q: new THREE.Quaternion() })), UPPER = [B.hips, B.spine, B.chest, B.neck, B.head, B.eyeL, B.eyeR, B.tail, B.cape, B.clavL, B.clavR, B.armL, B.armR];
const ARM_L = { clav: B.clavL, arm: B.armL, fore: B.foreL, hand: B.handL }, ARM_R = { clav: B.clavR, arm: B.armR, fore: B.foreR, hand: B.handR };
const bel_ = (m: { o: Build; b: number } | Motion): number => { const x = m as unknown as { o: Build; b: number }; return Math.max(x.o.bust, x.o.belly) / x.b; };
/** From one hand to another, on a small arc in front of the body. */
function mixHand(a: Hand, b: Hand, e: number, arc: number): void { if (e >= 1) { a.p.copy(b.p); a.q.copy(b.q); a.e.copy(b.e); return; } const d = a.p.distanceTo(b.p); a.p.lerp(b.p, e); a.p.z += Math.sin(Math.PI * e) * Math.min(arc, d * 0.3); a.q.slerp(b.q, e); a.e.lerp(b.e, e); if (a.e.lengthSq() < 0.01) a.e.set(0, -0.5, -1); }
