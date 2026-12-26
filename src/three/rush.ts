// People who run for their lives. When a scene is a panic, the hall is never full of statues:
// `crowdMode` decides from the place, its mood and the music what the background people do, so no scene can forget it.
import * as THREE from 'three';
import type { Quality } from '../game/api';
import type { SetId } from '../story/catalog';
import { createHuman, strangers, type Human } from './human';
import type { SetBuilder } from './kit';
import type { Nav } from './nav';
import { Steer, type Body } from './steer';

export type CrowdMode = 'calm' | 'fear' | 'run' | 'gone';
/** The mood of a place in which its people are in danger. `run`: there is floor to run on. */
export const DANGER: Partial<Record<SetId, { mood: string; run: boolean; guards?: boolean }>> = {
  terminal: { mood: 'panic', run: true }, oran_hotel: { mood: 'collapse', run: true }, ridge_field: { mood: 'lockdown', run: true, guards: true }, ridge_hall: { mood: 'lockdown', run: true, guards: true },
  iron_yard: { mood: 'alarm', run: true, guards: true }, cabin: { mood: 'alert', run: false },
};
export function crowdMode(set: SetId | null, mood: string, music: string, wish?: CrowdMode): CrowdMode {
  if (wish) return wish; const d = set ? DANGER[set] : undefined; if (!d || d.mood !== mood) return 'calm';
  if (!d.run) return music === 'chase' ? 'fear' : 'calm'; return music === 'chase' ? 'run' : 'fear';
}

/** Places where people live, wait or work: this many of them walk around whenever nothing worse happens. Every place with background people belongs in this table; tools/alive.mjs checks it. */
export const LIFE: Partial<Record<SetId, { n: number; not?: string[] }>> = { terminal: { n: 9 }, haven_atrium: { n: 6, not: ['empty'] }, oran_hotel: { n: 3, not: ['collapse'] }, iron_yard: { n: 5 }, ridge_field: { n: 6 }, ridge_hall: { n: 5 }, meridian_core: { n: 3 } };
export const walkers = (set: SetId, mood: string, q: Quality): number => { const l = LIFE[set]; return !l || l.not?.includes(mood) ? 0 : Math.max(2, Math.round(l.n * (q === 'low' ? 0.6 : q === 'medium' ? 0.8 : 1))); };
type Pace = 'run' | 'walk';

interface Runner { h: Human; id: string; pos: THREE.Vector3; yaw: number; path: THREE.Vector3[]; v: number; /** how fast they really moved */ real: number; still: number; walks: boolean; top: number; rest: number; steer: Steer; body: Body }
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), v = new THREE.Vector3();

export class Rush {
  readonly root = new THREE.Group(); readonly all: Runner[] = []; on = false; mode: Pace = 'run'; private live = 0; private sat: Body[]; private near: Body[] = []; private goals: THREE.Vector3[]; private n = 0;
  /** Those who are out right now. */ get list(): Runner[] { return this.all.slice(0, this.live); }
  constructor(b: SetBuilder, private nav: Nav, q: Quality, set: SetId) {
    this.goals = Object.values(b.marks).map((m) => nav.snap(m.pos.x, m.pos.z)); this.root.visible = false; this.sat = b.people.map((p) => ({ x: p.at[0], z: p.at[2], vx: 0, vz: 0, gap: 0.55 }));
    const count = Math.max(DANGER[set]?.run ? (q === 'low' ? 6 : q === 'medium' ? 8 : 11) : 0, walkers(set, '', q)), guards = DANGER[set]?.guards ? 2 : 0;
    for (let i = 0; i < count; i++) {
      const id = strangers(b.people, i < guards ? 'guard' : 'passenger', 500 + i), h = createHuman(id, q, q === 'low'); // everybody out here is a different person
      h.root.scale.setScalar(0.95 + Math.random() * 0.08); this.root.add(h.root);
      this.all.push({ h, id, pos: new THREE.Vector3(), yaw: 0, path: [], v: 0, real: 0, still: 0, walks: true, top: 3.1 + Math.random() * 1.1, rest: 0, steer: new Steer(), body: { x: 0, z: 0, vx: 0, vz: 0, gap: 0.66 } });
    }
  }
  start(mode: Pace = 'run', n = this.all.length): void {
    n = Math.min(n, this.all.length); if (this.on && this.mode === mode && this.live === n) return; const was = this.on ? this.live : 0; this.on = this.root.visible = true; this.mode = mode; this.live = n;
    this.all.forEach((r, i) => { r.h.root.visible = i < n; if (i >= n) return; r.top = mode === 'run' ? 3.1 + Math.random() * 1.1 : 0.95 + Math.random() * 0.5; r.h.setEmotion(mode === 'run' ? (i % 3 ? 'afraid' : 'desperate') : (['neutral', 'tired', 'worried', 'neutral'] as const)[i % 4], 0.3);
      if (i < was) { r.rest = 0; r.walks = true; r.h.setPose(mode, 0.25); this.route(r); return; } this.enter(r, i); if (mode === 'walk' && i % 3 === 2) { r.v = 0; this.pause(r, 0); } }); }
  private pause(r: Runner, s = 0.5): void { r.path = []; r.walks = false; r.steer.reset(); r.rest = 2.5 + Math.random() * 6; r.yaw += s ? 0 : Math.random() * 6; r.h.setPose((['stand', 'phone', 'arms_crossed', 'stand'] as const)[Math.floor(Math.random() * 4)], s); }
  private enter(r: Runner, i: number): void { const g = this.goals[(i * 5 + 1) % this.goals.length]; r.pos.copy(this.nav.snap(g.x + (Math.random() - 0.5) * 2.4, g.z + (Math.random() - 0.5) * 2.4)); for (let k = 0; k < 12 && (this.nav.taken(r.pos.x, r.pos.z) || this.list.some((o) => o !== r && o.body.x === o.pos.x && o.pos.distanceTo(r.pos) < 0.8)); k++) r.pos.copy(this.nav.snap(g.x + (Math.random() - 0.5) * (3 + k), g.z + (Math.random() - 0.5) * (3 + k))); r.body.x = r.pos.x; r.body.z = r.pos.z; r.v = r.real = r.top; r.walks = true; r.still = r.rest = 0; r.steer.reset(); this.route(r); if (r.path.length) r.yaw = Math.atan2(r.path[0].x - r.pos.x, r.path[0].z - r.pos.z); r.h.setPose(this.mode, 0); }
  stop(): void { this.on = this.root.visible = false; }
  private route(r: Runner): void { r.steer.reset(); for (let k = 0; k < 8; k++) { const g = this.goals[Math.floor(Math.random() * this.goals.length)]; if (Math.hypot(g.x - r.pos.x, g.z - r.pos.z) < 4 && k < 6) continue; const to = this.nav.snap(g.x + (Math.random() - 0.5) * 1.6, g.z + (Math.random() - 0.5) * 1.6); if (k < 7 && (this.nav.taken(to.x, to.z) || this.near.some((b) => Math.hypot(b.x - to.x, b.z - to.z) < b.gap + 0.1))) continue; r.path = this.nav.path(r.pos, to); if (r.path.length) return; } }
  /** `line`: from the camera to what it looks at. Nobody walks through the picture of a talking face. */
  update(dt: number, t: number, cam: THREE.Vector3, others: Body[], light: (h: Human) => void, line: THREE.Vector3 | null = null): void {
    if (!this.on || !dt) return; this.n++; const list = this.list, walk = this.mode === 'walk', eye: Body = { x: cam.x, z: cam.z, vx: 0, vz: 0, gap: 1.2 }, bodies = (this.near = [...this.sat, ...others, eye, ...list.map((r) => r.body)]);
    list.forEach((r, i) => {
      if (r.rest > 0) { r.rest -= dt; if (r.rest <= 0) this.route(r); } else if (!r.path.length) { if (walk && Math.random() < 0.75) this.pause(r); else if (!walk && Math.random() < 0.3) { r.walks = false; r.rest = 0.4 + Math.random() * 0.9; r.h.setPose(Math.random() < 0.4 ? 'crouch' : 'stand', 0.3); } else this.route(r); }
      const g = r.path[0], S = r.steer; let want = 0;
      if (g && r.rest <= 0) {
        const dx = g.x - r.pos.x, dz = g.z - r.pos.z, d = Math.hypot(dx, dz), last = r.path.length < 2; let mine = bodies.filter((b) => b !== r.body);
        if (line) { const lx = line.x - cam.x, lz = line.z - cam.z, k = Math.max(0, Math.min(1, ((r.pos.x - cam.x) * lx + (r.pos.z - cam.z) * lz) / (lx * lx + lz * lz || 1))); mine = [...mine, { x: cam.x + lx * k, z: cam.z + lz * k, vx: 0, vz: 0, gap: 0.85 }]; }
        const to = S.go(dt, this.nav, r.pos.x, r.pos.z, Math.atan2(dx, dz), r.top, d, mine), turn = angle(to - r.yaw); r.yaw += Math.sign(turn) * Math.min(Math.abs(turn), dt * (walk ? 3.6 : 7)); want = r.top * S.room * Math.max(0, Math.cos(turn));
        if (d < 0.35 || (!last && d < 0.8 && S.bent) || (last && d < 1.3 && S.room < 0.4)) { r.path.shift(); if (!last) S.bent = false; } // somebody stands on the goal: close enough
        else if (S.bent && S.room === 1 && !this.nav.clear(r.pos, g)) { r.path = this.nav.path(r.pos, r.path[r.path.length - 1]); S.bent = false; } // walked around somebody: find the way again from here
        if (S.stuck > (walk ? 1.4 : 0.5)) { if (walk && Math.random() < 0.4) this.pause(r); else this.route(r); } // no way through: think again, go somewhere else
      }
      r.v += (want - r.v) * Math.min(1, dt * (want < r.v ? 9 : 5)); if (r.v < 0.02) r.v = 0; let x = r.pos.x + Math.sin(r.yaw) * r.v * dt, z = r.pos.z + Math.cos(r.yaw) * r.v * dt;
      // Nobody ever stands inside another person: a small step aside
      for (const o of bodies) { if (o === r.body) continue; const gap = o.gap * 0.85, ax = x - o.x, az = z - o.z, d = Math.hypot(ax, az); if (d < gap && d > 1e-3) { const k = (Math.min(gap - d, dt * 0.9)) / d; x += ax * k; z += az * k; } }
      const px = r.pos.x, pz = r.pos.z; if (this.nav.ok(x, z, 0.16)) { r.pos.x = x; r.pos.z = z; } else if (this.nav.ok(x, pz, 0.16)) r.pos.x = x; else if (this.nav.ok(px, z, 0.16)) r.pos.z = z; else { S.stuck += dt * 2; if (!this.nav.ok(px, pz, 0.16)) r.pos.copy(this.nav.snap(px, pz)); }
      // The legs follow the floor: whoever does not get forward stands, and never walks on the spot
      const fwd = Math.max(0, ((r.pos.x - px) * Math.sin(r.yaw) + (r.pos.z - pz) * Math.cos(r.yaw)) / dt); r.real += (fwd - r.real) * Math.min(1, dt * 12); r.body.x = r.pos.x; r.body.z = r.pos.z; r.body.vx = (r.pos.x - px) / dt; r.body.vz = (r.pos.z - pz) / dt;
      if (r.rest <= 0) { r.still = r.real < 0.16 ? r.still + dt : 0; if (r.walks && r.still > 0.18) { r.walks = false; r.h.setPose('stand', 0.25); } else if (!r.walks && r.real > 0.22) { r.walks = true; r.h.setPose(this.mode, 0.2); } }
      r.h.setSpeed(r.walks ? r.real : 0); r.h.root.position.copy(r.pos); r.h.root.rotation.y = r.yaw; r.h.root.visible = v.copy(r.pos).setY(cam.y).distanceTo(cam) > 0.55; r.h.update(dt, t + i * 1.7); if ((this.n + i) % 3 === 0) light(r.h);
    });
  }
  dispose(): void { this.root.removeFromParent(); for (const r of this.all) r.h.dispose(); this.all.length = 0; this.live = 0; }
}
