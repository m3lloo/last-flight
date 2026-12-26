// Walking: collisions for the player and paths for everyone.
import * as THREE from 'three';
import type { SetBuilder } from './kit';

const CELL = 0.35, R = 0.27;
export class Nav {
  private x0 = 0; private z0 = 0; private w = 1; private h = 1; private free: Uint8Array = new Uint8Array(1); /** 1: somebody sits, stands or lies here */ private busy: Uint8Array = new Uint8Array(1);
  constructor(private b: SetBuilder) {
    const W = b.walkable; if (!W.length) return;
    this.x0 = Math.min(...W.map((r) => r.x0)); this.z0 = Math.min(...W.map((r) => r.z0));
    this.w = Math.ceil((Math.max(...W.map((r) => r.x1)) - this.x0) / CELL) + 1; this.h = Math.ceil((Math.max(...W.map((r) => r.z1)) - this.z0) / CELL) + 1;
    this.free = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.free[j * this.w + i] = this.ok(this.x0 + i * CELL, this.z0 + j * CELL, R) ? 1 : 0;
    this.busy = new Uint8Array(this.w * this.h); for (const p of b.people) { const r = 0.55, lie = p.pose === 'sleep' ? 0.5 : 0; for (let j = Math.max(0, Math.floor((p.at[2] - r - lie - this.z0) / CELL)); j <= Math.min(this.h - 1, Math.ceil((p.at[2] + r + lie - this.z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((p.at[0] - r - lie - this.x0) / CELL)); i <= Math.min(this.w - 1, Math.ceil((p.at[0] + r + lie - this.x0) / CELL)); i++) if (Math.hypot(this.x0 + i * CELL - p.at[0], this.z0 + j * CELL - p.at[2]) < r + lie) this.busy[j * this.w + i] = 1; }
  }
  /** Can a person with radius r stand here? */
  ok(x: number, z: number, r = R): boolean {
    let inside = false; for (const a of this.b.walkable) if (x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1) { inside = true; break; }
    if (!inside) return false;
    for (const c of this.b.colliders) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return false;
    return true;
  }
  /** Moves from p by (dx, dz) and slides along walls. */
  move(p: THREE.Vector3, dx: number, dz: number): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    for (let i = 0; i < steps; i++) { const sx = dx / steps, sz = dz / steps; if (this.ok(p.x + sx, p.z + sz)) { p.x += sx; p.z += sz; } else if (this.ok(p.x + sx, p.z)) p.x += sx; else if (this.ok(p.x, p.z + sz)) p.z += sz; else if (!this.ok(p.x, p.z)) { p.x += sx * 0.5; p.z += sz * 0.5; } }
  }
  private near(x: number, z: number): number {
    const ci = Math.round((x - this.x0) / CELL), cj = Math.round((z - this.z0) / CELL); let best = -1, bd = 1e9;
    for (let r = 0; r < 14 && best < 0; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= this.w || j >= this.h || !this.free[j * this.w + i]) continue; const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = j * this.w + i; } }
    return best;
  }
  /** Closest free floor to a point. */
  snap(x: number, z: number): THREE.Vector3 { if (this.ok(x, z)) return new THREE.Vector3(x, 0, z); const n = this.near(x, z); return n < 0 ? new THREE.Vector3(x, 0, z) : new THREE.Vector3(this.x0 + (n % this.w) * CELL, 0, this.z0 + Math.floor(n / this.w) * CELL); }
  /** Is a sitting or standing background person in the way here? */
  taken(x: number, z: number): boolean { const i = Math.round((x - this.x0) / CELL), j = Math.round((z - this.z0) / CELL); return i >= 0 && j >= 0 && i < this.w && j < this.h && this.busy[j * this.w + i] === 1; }
  clear(a: THREE.Vector3, b: THREE.Vector3): boolean { const d = a.distanceTo(b), n = Math.ceil(d / 0.15); for (let i = 1; i < n; i++) if (!this.ok(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, R * 0.85) || this.taken(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false; return true; }
  /** Shortest walk (A*). Ends exactly at `to`, even when that is a seat inside furniture. */
  path(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] {
    const s = this.near(from.x, from.z), g = this.near(to.x, to.z); if (s < 0 || g < 0) return [to.clone()];
    const W = this.w, N = this.free.length, cost = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), gx = g % W, gz = Math.floor(g / W), heap: [number, number][] = [[0, s]]; cost[s] = 0;
    const push = (e: [number, number]) => { let i = heap.push(e) - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
    const pop = () => { const top = heap[0], e = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
    while (heap.length) { const [, n] = pop(); if (n === g) break; const x = n % W, z = Math.floor(n / W); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= this.h) continue; const m = Z * W + X; if (!this.free[m] || (dx && dz && (!this.free[z * W + X] || !this.free[Z * W + x]))) continue; const c = cost[n] + (dx && dz ? 1.414 : 1) + this.busy[m] * 9; if (c < cost[m] - 1e-4) { cost[m] = c; prev[m] = n; push([c + Math.hypot(X - gx, Z - gz), m]); } } }
    if (prev[g] < 0 && g !== s) return [to.clone()];
    const raw: THREE.Vector3[] = []; for (let n = g; n >= 0 && raw.length < N; n = prev[n]) { raw.push(new THREE.Vector3(this.x0 + (n % W) * CELL, 0, this.z0 + Math.floor(n / W) * CELL)); if (n === s) break; } raw.reverse();
    const out: THREE.Vector3[] = []; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !this.clear(raw[i], raw[j])) j--; out.push(raw[j]); i = j; }
    if (!out.length || out[out.length - 1].distanceTo(to) > 0.05) out.push(to.clone().setY(0)); return out;
  }
}
