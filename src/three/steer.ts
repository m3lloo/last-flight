// Walking around each other. The path (nav.ts) knows the walls and furniture; this knows the people.
// Everyone looks a few steps ahead, passes on the right, slows down, and waits when there is really no room.
import type { Nav } from './nav';

export interface Body { x: number; z: number; /** how it moves, metres per second */ vx: number; vz: number; /** keep this far away */ gap: number }
const TRY = [0, 0.32, -0.32, 0.65, -0.65, 1.0, -1.0, 1.4, -1.4, 1.9, -1.9], COS = Math.cos, SIN = Math.sin;
export class Steer {
  private side = 1; private off = 0; private hold = 0; private left = 0; /** Free way ahead, 0 = blocked, 1 = go */ room = 1; /** seconds without a way */ stuck = 0; /** has left the straight line */ bent = false;
  /** How far one can go in this direction before touching someone or something. */
  private free(nav: Nav | null, x: number, z: number, dx: number, dz: number, speed: number, look: number, bodies: Body[]): number {
    let best = look;
    for (const b of bodies) {
      const rx = b.x - x, rz = b.z - z, d2 = rx * rx + rz * rz; if (d2 > 36) continue;
      if (d2 < b.gap * b.gap) { if (rx * dx + rz * dz > 0.05) return 0; continue; } // already too close: only away from them
      // seen from the walker, the other one moves with (their speed - mine)
      const wx = dx * speed - b.vx, wz = dz * speed - b.vz, w2 = wx * wx + wz * wz; if (w2 < 1e-4) continue; const q = rx * wx + rz * wz; if (q <= 0) continue; const h = d2 - b.gap * b.gap, D = q * q - w2 * h; if (D <= 0) continue; const t = (q - Math.sqrt(D)) / w2; best = Math.min(best, t * speed);
    }
    if (nav) for (let s = 0.3; s < best; s += 0.3) if (!nav.ok(x + dx * s, z + dz * s, 0.2)) { best = Math.max(0, s - 0.3); break; }
    return best;
  }
  /** `to`: the direction one wants to go (angle). Returns the direction to take; `room` tells how fast. */
  go(dt: number, nav: Nav | null, x: number, z: number, to: number, speed: number, far: number, bodies: Body[]): number {
    this.left -= dt; if (this.left <= 0) { // ten times a second is enough
      this.left = 0.1; const look = Math.min(Math.max(1.5, speed * 1.5), far + 0.15); let score = -1e9, off = 0, room = 0;
      for (const o0 of TRY) { const o = o0 * this.side, a = to + o, f = this.free(nav, x, z, SIN(a), COS(a), Math.max(0.6, speed), look, bodies), s = f / look - Math.abs(o) * 0.33 - Math.abs(o - this.off) * 0.08; if (f > 0.12 && s > score) { score = s; off = o; room = f; } if (!o0 && f >= look - 1e-3) break; }
      if (score < -1e8) { this.room = 0; this.stuck += 0.1; if (this.stuck > 0.7) this.side = -this.side; } else { this.room = Math.min(1, room / 0.7); this.off = off; this.stuck = Math.max(0, this.stuck - 0.2); if (off) { this.hold = 0.5; this.bent = true; } }
    }
    if (this.hold > 0) this.hold -= dt; else this.side = 1; return to + this.off;
  }
  reset(): void { this.off = this.stuck = this.left = 0; this.room = 1; this.bent = false; }
}
