// The camera operator: turns "close on Maya, slow push" into a framed, moving picture.
import * as THREE from 'three';
import type { CharId } from '../story/catalog';
import type { Shot } from '../engine/types';
import { rayHit, type SetBuilder } from './kit';

export interface Subject { id: CharId; head: THREE.Vector3; yaw: number }
interface Rig { eye: THREE.Vector3; at: THREE.Vector3; fov: number; scale: number }
const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
const SIZE = { extreme: [0.62, 27], close: [0.98, 29], medium: [1.75, 33], wide: [3.5, 40] } as const;

export class Director {
  readonly cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.05, 400);
  reduceMotion = false; private rig: Rig = { eye: new THREE.Vector3(0, 1.6, 5), at: new THREE.Vector3(0, 1.4, 0), fov: 45, scale: 1 };
  private move: Shot['move'] = 'static'; private dur = 6; private t = 0; private glide = 1; private glideS = 1; private from: Rig = { eye: new THREE.Vector3(), at: new THREE.Vector3(), fov: 45, scale: 1 };
  private shakeP = 0; private follow: (() => Rig | null) | null = null; private side = 1; current: Shot | null = null; aspect = 16 / 9; owned = true;
  /** Where the lens is focused, metres, and how shallow the picture is, 0..1. Close-ups are shallow, wide shots are sharp. */ readonly focus = { dist: 5, blur: 0 }; private hold = new THREE.Quaternion();
  constructor(private b: () => SetBuilder | null, private find: (id: CharId) => Subject | null, private others: () => Subject[], private you: () => THREE.Vector3) {}

  shake(p: number): void { if (!this.reduceMotion) this.shakeP = Math.min(1.4, this.shakeP + p); }
  /** The side of the conversation the camera stays on, so people keep looking the right way across cuts. */
  newScene(): void { this.side = 1; this.current = null; }

  shot(s: Shot, defaultDur = 7): void {
    const make = () => this.solve(s); const r = make(); if (!r) return;
    this.owned = true; this.from = { eye: this.cam.position.clone(), at: this.lastAt.clone(), fov: this.cam.fov, scale: 1 }; this.glide = s.via === 'glide' ? 0 : 1; this.glideS = 1.3;
    this.rig = r; this.move = s.move ?? 'static'; this.dur = s.dur ?? defaultDur; this.t = 0; this.current = s;
    // People may be walking: keep them framed, but only follow the subject, never re-choose the angle.
    const id = s.on ?? s.two?.[0]; const start = id ? this.find(id)?.head.clone() : null;
    this.follow = id && start ? () => { const now = this.find(id); if (!now) return null; const d = tmp.copy(now.head).sub(start); if (d.lengthSq() < 0.0004) return null; return { eye: r.eye.clone().add(d), at: r.at.clone().add(d), fov: r.fov, scale: r.scale }; } : null;
  }
  private lastAt = new THREE.Vector3();

  private solve(s: Shot): Rig | null {
    const b = this.b(); if (!b) return null;
    if (s.view || (!s.on && !s.two)) { const v = b.views[s.view ?? ''] ?? Object.values(b.views)[0]; return v ? { eye: v.eye.clone(), at: v.at.clone(), fov: v.fov, scale: Math.max(0.6, Math.min(6, v.eye.distanceTo(v.at) * 0.22)) } : null; }
    if (s.two) { const [p, q] = s.two.map((i) => this.find(i)); if (!p || !q) return this.solve(p || q ? { ...s, two: undefined, on: (p ?? q)!.id } : { view: '' }); return this.two(p, q, s); }
    const S = this.find(s.on!); if (!S) return this.solve({ view: Object.keys(b.views)[0] });
    if (s.over) { const O = this.find(s.over); if (O && O !== S) { const r = this.over(S, O); if (r) return r; } }
    return this.single(S, s);
  }
  private perp(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3 { const d = tmp2.copy(b).sub(a).setY(0).normalize(); const p = new THREE.Vector3(d.z, 0, -d.x); // same world side for both directions of a pair
    if (p.x * 0.83 + p.z * 0.56 < 0) p.negate(); return p.multiplyScalar(this.side); }
  private two(p: Subject, q: Subject, s: Shot): Rig {
    const mid = p.head.clone().add(q.head).multiplyScalar(0.5), sep = Math.hypot(p.head.x - q.head.x, p.head.z - q.head.z), fov = 34, need = (Math.max(1, sep * 0.62 + 0.45)) / Math.tan((fov * Math.PI) / 360) / Math.min(1.5, this.aspect) * 1.05, n = this.perp(p.head, q.head); mid.y -= 0.12;
    const mk = (sg: number, a: number) => { const d = n.clone().multiplyScalar(sg).applyAxisAngle(UP, a); return mid.clone().addScaledVector(d, Math.max(1.7, s.size === 'close' ? need * 0.8 : need)).setY(mid.y + (s.angle === 'low' ? -0.45 : s.angle === 'high' ? 0.8 : 0.05)); };
    const eyes = [mk(1, 0.12), mk(1, -0.35), mk(1, 0.55), mk(-1, 0.12), mk(-1, -0.4)]; if (this.b()!.camLow) for (const e of [...eyes, mk(1, 1.2), mk(-1, 1.2), mk(1, -1.2), mk(-1, -1.2)]) eyes.push(e.clone().setY(e.y + 0.45), e.clone().setY(e.y + 0.8));
    return this.best(eyes, mid, fov, [p, q]);
  }
  private over(S: Subject, O: Subject): Rig | null {
    const d = O.head.clone().sub(S.head).setY(0), L = d.length(); if (L < 0.5 || L > 7) return null; d.normalize(); const n = this.perp(S.head, O.head), mk = (k: number) => O.head.clone().addScaledVector(d, 0.72).addScaledVector(n, 0.42 * k).add(tmp.set(0, 0.06, 0));
    return this.best([mk(1), mk(-1)], S.head.clone().add(new THREE.Vector3(0, -0.06, 0)), L > 3 ? 24 : 31, [S, O]);
  }
  private single(S: Subject, s: Shot): Rig {
    const [dist, fov] = SIZE[s.size ?? 'medium'], face = new THREE.Vector3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), A = { front: 0.42, left: 0.95, right: -0.95, back: 2.75, low: 0.35, high: 0.5 }[s.angle ?? 'front'], lift = s.angle === 'low' ? -0.42 : s.angle === 'high' ? 0.75 : s.size === 'wide' ? 0.1 : -0.02;
    const at = S.head.clone(); at.y -= { extreme: 0.02, close: 0.05, medium: 0.2, wide: 0.55 }[s.size ?? 'medium'];
    const base = s.angle === 'left' || s.angle === 'right' ? [A] : [A * this.pref(S, face), -A * this.pref(S, face)], mk = (a: number, k = 1) => at.clone().addScaledVector(face.clone().applyAxisAngle(UP, a), dist * k).setY(Math.max(0.22, S.head.y + lift * dist * 0.8));
    return this.best([...base.map((a) => mk(a)), ...base.map((a) => mk(a * 1.9)), ...base.map((a) => mk(a * 0.3)), ...base.map((a) => mk(a * 1.5, 0.72)), mk(1.5), mk(-1.5), ...(this.b()!.camLow ? base.flatMap((a) => [mk(a, 0.8), mk(a * 0.6, 0.7), mk(a * 1.9, 0.6)]).flatMap((e) => [e.clone().setY(e.y + 0.34), e.clone().setY(e.y + 0.8)]) : [])], at, fov, [S]);
  }
  /** Stay on the player's side of the line between two speakers. */
  private pref(S: Subject, face: THREE.Vector3): number { const o = this.others().filter((x) => x.id !== S.id).sort((a, b) => a.head.distanceToSquared(S.head) - b.head.distanceToSquared(S.head))[0], t = o ? this.perp(S.head, o.head) : tmp2.copy(this.you()).sub(S.head); return t.x * face.z - t.z * face.x >= 0 ? 1 : -1; }
  /** Picks the first good candidate: nothing in the way, no head blocking the lens, camera not in a wall. */
  private best(eyes: THREE.Vector3[], at: THREE.Vector3, fov: number, subj: Subject[]): Rig {
    const b = this.b()!, rest = this.others().filter((o) => !subj.some((x) => x.id === o.id)); const low = b.camLow ? b.colliders.filter((c) => !subj.some((x) => x.head.x > c.x0 - 0.12 && x.head.x < c.x1 + 0.12 && x.head.z > c.z0 - 0.12 && x.head.z < c.z1 + 0.12)).map((c) => new THREE.Box3(new THREE.Vector3(c.x0, 0, c.z0), new THREE.Vector3(c.x1, b.camLow, c.z1))) : []; let top = -1e9, pick = eyes[0].clone(), far = 1;
    eyes.forEach((e, i) => {
      const d = e.clone().sub(at), L = d.length(), h = rayHit(b.occluders, at, d), k = h < 1 ? Math.max(0.3, h * 0.9 - 0.12 / L) : 1, p = at.clone().addScaledVector(d, k); if (b.camBox) b.camBox.clampPoint(p, p); const kept = Math.min(1, p.distanceTo(at) / L); let sc = -i * 0.12 - (1 - kept) * 4;
      if (low.length) for (const x of subj) { const f = x.head.clone(); f.y -= 0.03; if (rayHit(low, f, p.clone().sub(f)) < 1) sc -= 2.6; }
      for (const c of b.people) { const x = c.at[0] - p.x, z = c.at[2] - p.z, top = c.at[1] + (c.pose === 'stand' || c.pose === 'queue' ? 1.85 : 1.42); if (x * x + z * z < 0.36 && p.y < top) { sc -= 3.2; continue; } const ux = at.x - p.x, uz = at.z - p.z, t = (x * ux + z * uz) / (ux * ux + uz * uz + 1e-6); if (t > 0.05 && t < 0.9 && Math.hypot(x - ux * t, z - uz * t) < 0.27 && p.y + (at.y - p.y) * t < top) sc -= 2.2; }
      for (const o of rest) { const v = o.head.clone().sub(p); if (v.length() < 0.5) sc -= 3; const u = at.clone().sub(p), t = Math.max(0, Math.min(1, v.dot(u) / u.lengthSq())); if (t > 0.05 && t < 0.92 && v.addScaledVector(u, -t).setY(0).length() < 0.26) sc -= 2.2; }
      if (sc > top) { top = sc; pick = p; far = kept; }
    });
    return { eye: pick, at: at.clone(), fov: b.camBox && far < 1 ? Math.min(58, fov / Math.pow(Math.max(0.3, far), 0.75)) : fov, scale: Math.max(0.35, pick.distanceTo(at) * 0.45) };
  }

  update(dt: number, t: number): void {
    this.shakeP = Math.max(0, this.shakeP - dt * 1.5);
    if (!this.owned) { this.focus.blur = 0; this.cam.quaternion.copy(this.hold); this.jitter(t, 0.35); return; }
    this.t += dt; const f = this.follow?.() ?? this.rig, r = f, k = Math.min(1.25, this.t / this.dur), e = this.reduceMotion ? 0 : k * (1.25 - k * 0.25), eye = this.cam.position.copy(r.eye), at = tmp.copy(r.at), d = tmp2.copy(r.eye).sub(r.at), L = d.length();
    switch (this.move) {
      case 'push': eye.addScaledVector(d, -0.2 * e * Math.min(1, 1.2 / Math.max(0.6, L * 0.4) + 0.4)); break;
      case 'pull': eye.addScaledVector(d, 0.22 * e); break;
      case 'pan_left': case 'pan_right': { const s = (this.move === 'pan_left' ? 1 : -1) * r.scale * 0.55 * (e - 0.5), n = new THREE.Vector3(d.z, 0, -d.x).normalize(); eye.addScaledVector(n, s); at.addScaledVector(n, s * 0.55); break; }
      case 'orbit': eye.copy(r.at).add(d.applyAxisAngle(UP, 0.5 * (e - 0.4))); break;
      case 'crane_up': eye.y += r.scale * 1.1 * e; break;
      case 'crane_down': eye.y += r.scale * 1.1 * (1 - e); break;
      default: break;
    }
    if (eye.y < 0.15) eye.y = 0.15;
    // A camera that rises, pulls back or slides stops before the ceiling or wall
    { const all = this.b()?.occluders, m = tmp2.copy(eye).sub(r.eye), l = m.length(); if (all && l > 0.02) { const h = rayHit(all, r.eye, m.multiplyScalar(1 + 0.2 / l)); if (h < 1) eye.copy(r.eye).addScaledVector(m, Math.max(0, h - 0.2 / (l + 0.2))); } }
    // Following somebody, or moving by itself, the camera must not slide into a wall: it comes closer to the person instead
    const boxes = this.b()?.occluders; if (boxes && (this.current?.on || this.current?.two)) for (const o of boxes) if (eye.x > o.min.x - 0.08 && eye.x < o.max.x + 0.08 && eye.y > o.min.y - 0.08 && eye.y < o.max.y + 0.08 && eye.z > o.min.z - 0.08 && eye.z < o.max.z + 0.08) { d.copy(eye).sub(at); const h = rayHit(boxes, at, d); if (h < 1.2) eye.copy(at).addScaledVector(d, Math.max(0.3, Math.min(1, h) * 0.92 - 0.12 / d.length())); break; }
    let fov = r.fov; if (this.aspect < 1.2) fov = Math.min(75, fov * (1.2 / this.aspect) * 0.9);
    if (this.glide < 1) { this.glide = Math.min(1, this.glide + dt / this.glideS); const g = this.glide * this.glide * (3 - 2 * this.glide); eye.lerpVectors(this.from.eye, eye.clone(), g); at.lerpVectors(this.from.at, at.clone(), g); fov = this.from.fov + (fov - this.from.fov) * g; }
    const s = this.current, people = !!(s?.on || s?.two), want = !people ? 0 : s!.two ? 0.35 : s!.over ? 0.8 : { extreme: 1, close: 0.9, medium: 0.6, wide: 0.15 }[s!.size ?? 'medium']; this.focus.dist = eye.distanceTo(at); this.focus.blur += (want - this.focus.blur) * (this.t < dt * 1.5 && this.glide >= 1 ? 1 : Math.min(1, dt * 4));
    this.lastAt.copy(at); this.cam.lookAt(at); if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
    this.jitter(t, this.move === 'handheld' ? 1 : this.move === 'shake' ? 2.6 : 0.3);
  }
  private jitter(t: number, a: number): void {
    if (this.reduceMotion) return; const s = this.shakeP * this.shakeP, n = (f: number, p: number) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.17 + p * 1.7) * 0.4;
    this.cam.rotateX(n(1.1, 0) * 0.0032 * a + n(31, 1) * 0.02 * s); this.cam.rotateY(n(0.83, 2) * 0.0042 * a + n(27, 3) * 0.02 * s); this.cam.rotateZ(n(0.6, 5) * 0.0025 * a + n(23, 4) * 0.018 * s);
  }
  /** Used when another part (exploration) has moved the camera and a glide should start from there. */
  sync(at: THREE.Vector3): void { this.lastAt.copy(at); this.hold.copy(this.cam.quaternion); }
}
