// lock: move the pick, feel for the quiet place, then turn. Force a wrong place and the pick bends until it breaks.
import { arrow, box, C, COND, disc, G, grain, plate, screw, scratches, tag, text, turnArrow } from './art';
import { byLevel, clamp, ease, Game, Inp, wob, type KeyHint } from './kit';

const CX = 480, CY = 246, R = 142, WRENCH_Y = 404;

export class Lock extends Game {
  readonly seconds: number;
  readonly how = 'Move the pick until it goes still, then hold to turn. If it shakes, let go.';
  readonly keys: readonly KeyHint[] = [[['←', '→'], 'move the pick'], [['Space'], 'hold to turn']];
  readonly hand = 'Move around the lock, hold to turn';
  angle = -50; spot = 0; turn = 0; strain = 0; pins = 0; readonly total: number; picks: number; readonly maxPicks: number;
  private feelV = 0; private step = 0; private inside = false; private shake = 0; private snap = 0; private setAt = -9; private cyl = 0; private vel = 0; private jam = 0;

  constructor(c: Game['c']) {
    super(c); const l = c.level;
    this.seconds = byLevel(l, [50, 55, 55, 58, 58]); this.total = byLevel(l, [2, 3, 3, 4, 4]); this.maxPicks = this.picks = (c.relaxed ? 2 : 0) + byLevel(l, [4, 3, 3, 3, 3]); this.place();
  }
  get tol(): number { return byLevel(this.c.level, [13, 10.5, 8.5, 6.5, 5]) * (this.c.relaxed ? 1.6 : 1); }
  private place(): void { let s = 0; do s = (this.c.rnd() - 0.5) * 156; while (Math.abs(s - this.angle) < 26); this.spot = s; }
  /** 1 on the spot, 0 far away. */
  get feel(): number { const d = Math.max(0, Math.abs(this.angle - this.spot) - this.tol); return clamp(1 - d / byLevel(this.c.level, [58, 48, 40, 34, 30])); }

  update(dt: number, inp: Inp): void {
    const c = this.c; this.snap = Math.max(0, this.snap - dt * 1.4); this.jam = Math.max(0, this.jam - dt); this.shake *= Math.exp(-dt * 12);
    const onWrench = inp.touch && inp.y > WRENCH_Y, turning = this.jam <= 0 && (inp.key('go') || (inp.down && (!inp.touch || onWrench)));
    const before = this.angle;
    if (!turning || this.turn < 0.04) {
      if (inp.mode === 'keys') { const a = inp.axis('left', 'right'); this.vel = a ? clamp(this.vel + a * dt * 130, -62, 62) : 0; if (a && Math.sign(this.vel) !== a) this.vel = a * 9; this.angle += (a ? this.vel + a * 7 : 0) * dt; }
      else if (!onWrench && (!inp.touch || inp.down) && Math.hypot(inp.x - CX, inp.y - CY) > 30) { const a = (Math.atan2(inp.x - CX, CY - inp.y) * 180) / Math.PI; this.angle += (clamp(a, -90, 90) - this.angle) * ease(dt, 18); }
      this.angle = clamp(this.angle, -90, 90);
    }
    // what the fingers feel: small clicks that get deeper and closer together
    const f = this.feel; this.step += Math.abs(this.angle - before); const gap = 9 - f * 5.5;
    if (this.step > gap) { this.step = 0; c.sfx('ui_tick', { vol: 0.16 + f * 0.5, rate: 1.7 - f * 0.95, pan: this.angle / 160 }); this.shake = 0.35 + (1 - f) * 0.65; }
    const inside = Math.abs(this.angle - this.spot) <= this.tol; if (inside && !this.inside) c.sfx('lock_click', { vol: 0.32, rate: 0.75 }); this.inside = inside;
    this.feelV += (f - this.feelV) * ease(dt, 14);
    if (turning) {
      const max = inside ? 1 : f * 0.82; if (this.turn < 0.02 && this.every('wrench', 0.25)) c.sfx('metal_creak', { vol: 0.22, rate: 1.6 });
      if (this.turn < max) this.turn = Math.min(max, this.turn + dt * 2.1);
      else if (!inside) { this.strain += dt / (byLevel(c.level, [1.7, 1.45, 1.2, 1, 0.85]) * (c.relaxed ? 1.7 : 1)); this.shake = 1; if (this.every('bend', 0.16)) c.sfx('metal_creak', { vol: 0.25 + this.strain * 0.4, rate: 1.5 + this.strain * 0.6 }); }
      if (this.turn >= 1) { this.pins++; this.turn = 0; this.setAt = c.t; this.jam = 0.35; this.strain = Math.max(0, this.strain - 0.3); c.sfx('lock_click', { vol: 1, rate: 0.9 + this.pins * 0.07 }); c.kick(0.15); if (this.pins >= this.total) { c.sfx('door_lock'); this.win(0.35 + 0.4 * (this.picks / this.maxPicks) + 0.25 * this.spare, 'IT OPENS', 'The lock turns without a sound.'); } else this.place(); }
      else if (this.strain >= 1) {
        this.picks--; this.strain = 0; this.turn = 0; this.jam = 0.8; this.snap = 1; c.sfx('metal_bang', { vol: 0.5, rate: 1.8 }); c.kick(0.6);
        if (this.picks <= 0) this.lose((this.pins / this.total) * 0.6, 'LAST PICK BROKEN', 'The piece is stuck inside. This lock will not open now.');
      }
    } else { this.turn = Math.max(0, this.turn - dt * 4); this.strain = Math.max(0, this.strain - dt * 0.4); }
    this.cyl += (this.turn - this.cyl) * ease(dt, 20);
    this.danger = clamp((1 - this.picks / this.maxPicks) * 0.55 + this.strain * 0.45 + (c.limit ? Math.max(0, 0.25 - this.spare) * 1.4 : 0));
    this.light = c.calm ? 1 : 0.93 + wob(c.t * 3, 5) * 0.07 - (wob(c.t * 1.1, 8) > 0.72 ? 0.25 : 0);
  }
  timeout(): void { this.lose((this.pins / this.total) * 0.6, 'NO MORE TIME', 'The lock is still closed.'); }

  paint(g: G): void {
    plate(g, 176, 8, 608, 504, 12, '#3d454d', 41); for (const [x, y, a] of [[204, 36, 0.3], [756, 36, 1.7], [204, 484, 2.4], [756, 484, 0.9]] as const) screw(g, x, y, 11, a);
    scratches(g, 240, 100, 480, 320, 70, 77, 0.3);
    g.fillStyle = 'rgba(0,0,0,.45)'; disc(g, CX + 5, CY + 12, R + 26); g.fill();
    const ring = g.createLinearGradient(CX - R, CY - R, CX + R, CY + R); ring.addColorStop(0, '#9aa4ac'); ring.addColorStop(0.4, '#5b656e'); ring.addColorStop(1, '#262d33'); g.fillStyle = ring; disc(g, CX, CY, R + 24); g.fill();
    g.fillStyle = '#14181c'; disc(g, CX, CY, R + 5); g.fill(); grain(g, CX - R - 26, CY - R - 26, R * 2 + 52, R * 2 + 52, 0.06);
    g.strokeStyle = 'rgba(12,15,18,.55)'; g.lineWidth = 2; for (let a = -90; a <= 90; a += 15) { const q = (a * Math.PI) / 180; g.beginPath(); g.moveTo(CX + Math.sin(q) * (R + 9), CY - Math.cos(q) * (R + 9)); g.lineTo(CX + Math.sin(q) * (R + (a % 45 ? 15 : 20)), CY - Math.cos(q) * (R + (a % 45 ? 15 : 20))); g.stroke(); }
    text(g, 'PICKS', 204, 300, 19, C.bone, { font: COND, weight: 600, space: 1.5 }); text(g, 'PINS SET', 756, 300, 19, C.bone, { font: COND, weight: 600, space: 1.5, align: 'right' });
  }
  draw(g: G): void {
    const c = this.c, t = c.calm ? 0 : this.shake + this.strain * 1.2;
    g.save(); g.translate(CX, CY); g.rotate(this.cyl * 1.45);
    const b = g.createLinearGradient(-R, -R, R, R); b.addColorStop(0, '#c9ac6c'); b.addColorStop(0.45, '#8d7240'); b.addColorStop(1, '#4a3a20'); g.fillStyle = b; disc(g, 0, 0, R); g.fill();
    g.strokeStyle = 'rgba(30,22,10,.35)'; g.lineWidth = 1; for (let i = 1; i < 7; i++) { disc(g, 0, 0, R * (0.28 + i * 0.105)); g.stroke(); }
    // keyway
    g.fillStyle = '#060708'; g.beginPath(); g.moveTo(-15, -78); g.lineTo(15, -78); g.lineTo(15, -30); g.lineTo(24, -22); g.lineTo(24, 6); g.lineTo(11, 14); g.lineTo(11, 62); g.lineTo(20, 70); g.lineTo(20, 88); g.lineTo(-20, 88); g.lineTo(-20, 60); g.lineTo(-9, 50); g.lineTo(-9, 2); g.lineTo(-18, -8); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,232,180,.35)'; g.lineWidth = 2; g.stroke();
    g.restore();
    // a thin line of light on the edge of the cylinder: the only thing the eye gets, and only when close
    const glint = clamp((this.feelV - 0.72) / 0.28); if (glint > 0) { const a = (this.angle * Math.PI) / 180 - Math.PI / 2; g.globalAlpha = glint * (this.inside ? 1 : 0.4); g.strokeStyle = C.white; g.lineWidth = this.inside ? 5 : 2.5; g.beginPath(); g.arc(CX, CY, R + 2, a - 0.13, a + 0.13); g.stroke(); g.globalAlpha = 1; }
    // tension wrench
    g.save(); g.translate(CX, CY + 74); g.rotate(this.cyl * 0.5); g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, col, o] of [[17, 'rgba(0,0,0,.5)', 5], [13, '#4d565e', 0], [4, '#b6bec4', -3]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(o * 0.3, -10 + o); g.lineTo(o * 0.3, 34 + o); g.quadraticCurveTo(0, 74 + o, -44, 82 + o); g.lineTo(-216, 108 + o); g.stroke(); } g.restore();
    // pick
    { const a = (this.angle * Math.PI) / 180, bend = this.strain * 0.24 * (this.angle > this.spot ? 1 : -1), jx = wob(c.t * 40, 1) * t * 3.4, jy = wob(c.t * 43, 2) * t * 3.4, L = 322, s = this.snap > 0 ? this.snap : 0;
      g.save(); g.translate(CX + jx, CY + jy); g.rotate(a + this.cyl * 0.2); if (this.jam > 0 && s > 0) g.translate(0, -(1 - s) * 40 - 24);
      const line = (): void => { g.beginPath(); g.moveTo(0, 22); g.lineTo(-7, 6); g.lineTo(0, -10); g.quadraticCurveTo(bend * 90, -L * 0.42, bend * 190, -L * 0.62); };
      g.lineCap = 'round'; g.lineJoin = 'round'; g.save(); g.translate(5, 9); g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 8; line(); g.stroke(); g.restore();
      g.strokeStyle = '#59636b'; g.lineWidth = 7.5; line(); g.stroke(); g.strokeStyle = this.strain > 0.55 ? '#f0b4a8' : '#cfd6da'; g.lineWidth = 2.4; line(); g.stroke();
      g.translate(bend * 190, -L * 0.62); g.rotate(bend * 0.9); g.fillStyle = '#17100a'; box(g, -13, -112, 26, 116, 10); g.fill(); g.fillStyle = '#7a5a33'; box(g, -10.5, -109, 21, 110, 8); g.fill(); g.fillStyle = 'rgba(255,224,170,.3)'; g.fillRect(-7, -102, 4, 96); g.restore(); }
    // picks and pins, as objects
    for (let i = 0; i < this.maxPicks; i++) { const y = 328 + i * 21, ok = i < this.picks; g.globalAlpha = ok ? 1 : 0.5; g.fillStyle = ok ? '#7a5a33' : '#3b3128'; box(g, 204, y - 5, 46, 10, 4); g.fill(); g.strokeStyle = ok ? '#c5ccd1' : '#6b7379'; g.lineWidth = 3; g.beginPath(); g.moveTo(250, y); g.lineTo(ok ? 296 : 266, y); if (ok) g.lineTo(302, y - 5); g.stroke(); if (!ok) { g.beginPath(); g.moveTo(274, y + 4); g.lineTo(296, y + 8); g.stroke(); } g.globalAlpha = 1; }
    for (let i = 0; i < this.total; i++) { const x = 744 - i * 27, on = i < this.pins, pop = on && i === this.pins - 1 ? clamp(1 - (c.t - this.setAt) * 3) : 0; g.fillStyle = '#0c0f12'; box(g, x - 9, 318, 18, 52, 4); g.fill(); g.fillStyle = on ? '#c9ac6c' : '#59636b'; box(g, x - 6, (on ? 322 : 340) - pop * 5, 12, 26, 3); g.fill(); g.strokeStyle = 'rgba(200,210,218,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 13, 348); g.lineTo(x + 13, 348); g.stroke(); }
    const word = this.jam > 0 && this.snap > 0 ? 'THE PICK BREAKS' : this.strain > 0.05 && this.turn > 0.02 ? 'IT BENDS. LET GO' : this.inside && this.turn < 0.05 ? 'STILL' : ''; if (word) tag(g, word, 385, 456, 190, 34, { font: COND, weight: 600, size: 22, fg: word === 'STILL' ? C.white : '#f0a598', bg: '#171c21' });
    if (this.touchHint) tag(g, 'HOLD HERE TO TURN', 214, 414, 170, 32, { font: COND, weight: 600, size: 18, bg: '#171c21' });
    if (c.t < 4 && this.pins === 0) { const p = c.calm ? 1 : 0.55 + Math.sin(c.t * 5) * 0.45; g.globalAlpha = p; turnArrow(g, CX, CY, R + 44, -2.25, -2.75, C.amber); turnArrow(g, CX, CY, R + 44, -0.9, -0.4, C.amber); g.globalAlpha = 1; if (this.inside) arrow(g, 300, 470, 300, 436, C.amber, 4); }
  }
  touchHint = false;
}
