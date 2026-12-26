// hold: a door that wants to open, a weight that comes down, or a wound that will not stop bleeding. Push when it pushes back, rest when it lets you.
import type { SfxId } from '../story/catalog';
import { arrow, box, C, COND, disc, G, grain, hand, LATEX, LEATHER, meter, plate, screw, scratches, sprite, tag, type HandLook } from './art';
import { byLevel, clamp, ease, Game, Inp, lerp, seeded, wob, type KeyHint } from './kit';

export class Hold extends Game {
  readonly seconds: number; readonly clock = 'hold' as const;
  /** What is held: doors that open, a wound, something heavy that comes down, or a shade that lets the sun in. */ readonly what: 'doors' | 'wound' | 'lift' | 'shade';
  readonly how: string;
  readonly keys: readonly KeyHint[] = [[['Space'], 'hold to push'], [['←', '→'], 'move your hands']];
  readonly hand = 'Hold the button, stay on the mark';
  gap = 0.28; strength = 1; hx = 480; seam = 480; slipped = 0; pushing = false;
  /** Seconds until the next hard push, and how long this one still lasts. */ next = 3.2; surge = 0; private worst = 0; private sum = 0; private n = 0; private push = 0; private grip = 1; private lastDown = 0;
  private leaf: HTMLCanvasElement | null = null; private dust: { x: number; y: number; v: number; s: number }[] = [];

  constructor(c: Game['c']) {
    super(c); const say = `${c.task.title} ${c.task.brief} ${c.task.id}`.toLowerCase();
    this.what = /wound|bleed|blood|artery|tourniquet|injur|cut on/.test(say) && !/door|hatch|shutter|gate/.test(c.task.title.toLowerCase()) ? 'wound' : /shade|into the sun|tower shadow/.test(say) ? 'shade' : /hold it up|hold it open|post|roof|beam|handle/.test(say) ? 'lift' : 'doors';
    this.seconds = byLevel(c.level, [15, 17, 19, 21, 22]) * (c.relaxed ? 0.7 : 1);
    this.how = { wound: 'Press on the wound. Rest between the heavy beats, or your hands will slip.', doors: 'Push the doors shut. Rest when it is quiet, or your hands will slip.', lift: 'Push up with all you have. Rest when it is quiet, or your hands will slip.', shade: 'Pull it down and keep it shut. Rest when it is quiet, or your hands will slip.' }[this.what];
    const r = seeded(5); for (let i = 0; i < 34; i++) this.dust.push({ x: r(), y: r(), v: 0.4 + r(), s: 1 + r() * 2 });
  }
  get wound(): boolean { return this.what === 'wound'; }
  /** How well the hands sit on the seam, 0..1. */
  get reach(): number { const w = byLevel(this.c.level, [170, 145, 125, 112, 102]) * (this.c.relaxed ? 1.6 : 1); return clamp(1.25 - (Math.abs(this.hx - this.seam) / w) * 1.1); }

  update(dt: number, inp: Inp): void {
    const c = this.c, l = c.level, r = c.relaxed;
    this.next -= dt * (c.warm > 0 ? 1 : 0);
    if (this.next <= 0.65 && this.next > 0 && this.every('warn', 1.2)) c.sfx(this.wound ? 'heartbeat' : 'metal_creak', { vol: 0.6 });
    if (this.next <= 0) { this.surge = byLevel(l, [0.9, 1, 1.1, 1.2, 1.25]); this.next = this.surge + byLevel(l, [2.9, 2.5, 2.35, 2.25, 2.2]) * (0.8 + c.rnd() * 0.4) * (r ? 1.4 : 1); c.sfx(this.wound ? 'gasp' : 'metal_bang', { vol: 0.75 }); c.kick(0.55); }
    this.surge = Math.max(0, this.surge - dt);
    // the weak point moves, the hands must follow
    this.seam = 480 + wob(c.t * byLevel(l, [0.35, 0.45, 0.62, 0.78, 0.92]), 3) * byLevel(l, [40, 75, 115, 145, 170]) * c.warm;
    const ax = inp.axis('left', 'right');
    if (inp.mode === 'keys') this.hx += ax * dt * 330; else this.hx += (inp.x - this.hx) * ease(dt, 13);
    this.hx = clamp(this.hx, 250, 710);
    this.slipped = Math.max(0, this.slipped - dt);
    const want = inp.down || inp.key('go'); this.pushing = want && this.slipped <= 0;
    if (this.pushing && !this.lastDown) c.sfx(this.wound ? 'liquid' : 'metal_creak', { vol: 0.3, rate: 1.3 });
    this.lastDown = this.pushing ? 1 : 0;
    const drain = byLevel(l, [0.17, 0.2, 0.215, 0.22, 0.225]) * (r ? 0.55 : 1) * (this.surge > 0 ? 1.35 : 1);
    this.strength = clamp(this.strength + dt * (this.pushing ? -drain : this.slipped > 0 ? 0.12 : 0.4));
    if (this.pushing && this.strength <= 0) { this.slipped = 1; this.pushing = false; c.sfx('gasp', { vol: 0.8 }); c.sfx(this.wound ? 'liquid' : 'metal_bang', { vol: 0.6 }); c.kick(0.7); }
    this.push += ((this.pushing ? 1 : 0) - this.push) * ease(dt, 14);
    const load = (byLevel(l, [0.055, 0.07, 0.08, 0.085, 0.085]) + (this.surge > 0 ? byLevel(l, [0.3, 0.37, 0.41, 0.425, 0.43]) : 0)) * lerp(0.35, 1, c.warm) * (r ? 0.7 : 1);
    const force = this.push * this.reach * 0.52 * (0.6 + 0.4 * this.strength);
    this.gap = clamp(this.gap + (load - force) * dt, 0.03, 1);
    this.worst = Math.max(this.worst, this.gap); this.sum += this.gap; this.n++;
    this.danger = clamp((this.gap - 0.25) * 1.25); this.light = c.calm ? 1 : 1 - (this.surge > 0 ? c.rnd() * 0.22 : 0);
    if (this.strength < 0.3 && this.pushing && this.every('breath', 1.1)) c.sfx('breath_fast', { vol: 0.5 });
    this.grip += ((this.slipped > 0 ? 0 : 1) - this.grip) * ease(dt, 10);
    if (this.gap >= 1) { c.kick(1); c.sfx({ wound: 'flatline', doors: 'door_slam', lift: 'metal_bang', shade: 'sun_burn' }[this.what] as SfxId); const [word, line] = { wound: ['TOO MUCH BLOOD', 'You could not hold it.'], doors: ['IT IS OPEN', 'You could not hold the doors.'], lift: ['YOUR HANDS GAVE OUT', 'It was stronger than you.'], shade: ['THE LIGHT IS IN', 'You could not keep it shut.'] }[this.what]; this.lose(0.2, word, line); }
  }
  /** The clock is on the player's side here. */
  timeout(): void { this.c.sfx(this.wound ? 'monitor_beep' : 'door_lock'); const avg = this.sum / Math.max(1, this.n); this.win(1.15 - avg * 0.7 - this.worst * 0.35, 'YOU HELD IT', { wound: 'The bleeding stops.', doors: 'The lock closes at last.', lift: 'It was just long enough.', shade: 'The light moves on.' }[this.what]); }

  paint(g: G): void {
    if (this.wound) {
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 26; g.shadowOffsetY = 10; g.fillStyle = '#2e3a46'; box(g, 130, 12, 700, 496, 18); g.fill(); g.restore();
      g.save(); box(g, 130, 12, 700, 496, 18); g.clip(); const r = seeded(4);
      for (let i = 0; i < 26; i++) { const x = 130 + r() * 700, dark = r() > 0.45; g.strokeStyle = dark ? 'rgba(8,12,16,.32)' : 'rgba(170,192,210,.11)'; g.lineWidth = 5 + r() * 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, -10); g.bezierCurveTo(x + (r() - 0.5) * 160, 170, x + (r() - 0.5) * 240, 330, x + (r() - 0.5) * 160, 530); g.stroke(); }
      const l = g.createRadialGradient(480, 190, 60, 480, 250, 480); l.addColorStop(0, 'rgba(255,226,180,.2)'); l.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = l; g.fillRect(130, 12, 700, 496); g.lineCap = 'butt'; g.restore(); grain(g, 130, 12, 700, 496, 0.09);
      return;
    }
    plate(g, 104, 2, 752, 516, 6, '#3a424b', 14); if (this.what !== 'doors') this.slats(); for (let i = 0; i < 6; i++) { screw(g, 128, 36 + i * 90, 7, i); screw(g, 832, 36 + i * 90, 7, i * 2.1); }
    if (this.what === 'doors') this.leaf = sprite(460, 484, (q) => {
      plate(q, 0, 0, 460, 484, 0, '#4a5560', 33, false);
      for (const y of [58, 236, 414]) { q.fillStyle = 'rgba(0,0,0,.32)'; q.fillRect(0, y + 10, 460, 5); q.fillStyle = '#59656f'; q.fillRect(0, y - 9, 460, 18); q.fillStyle = 'rgba(230,238,244,.22)'; q.fillRect(0, y - 9, 460, 2); for (let i = 0; i < 9; i++) { q.fillStyle = '#29313a'; disc(q, 26 + i * 51, y + 1, 5); q.fill(); q.fillStyle = '#7f8b95'; disc(q, 25 + i * 51, y - 0.5, 3.8); q.fill(); } }
      q.fillStyle = 'rgba(12,16,20,.35)'; box(q, 60, 96, 330, 104, 4); q.fill(); box(q, 60, 274, 330, 104, 4); q.fill(); scratches(q, 0, 0, 460, 484, 90, 18, 0.2);
      q.fillStyle = '#12161a'; q.fillRect(0, 0, 13, 484); q.fillStyle = 'rgba(210,220,230,.2)'; q.fillRect(13, 0, 1.5, 484);
    });
  }
  /** A steel roller shutter, or the shade of a window: one panel with a heavy lower edge. */
  private slats(): void {
    const shade = this.what === 'shade';
    this.leaf = sprite(708, 484, (q) => {
      plate(q, 0, 0, 708, 484, 0, shade ? '#5a5f5e' : '#4a5560', 27, false); for (let y = 14; y < 440; y += shade ? 58 : 34) { q.fillStyle = 'rgba(0,0,0,.34)'; q.fillRect(0, y, 708, 4); q.fillStyle = 'rgba(230,238,244,.2)'; q.fillRect(0, y + 4, 708, 2); } scratches(q, 0, 0, 708, 440, 90, 18, 0.2);
      q.fillStyle = '#20262c'; q.fillRect(0, 440, 708, 44); q.fillStyle = shade ? '#8a8f8c' : '#6a7680'; q.fillRect(0, 444, 708, 34); q.fillStyle = 'rgba(240,246,250,.3)'; q.fillRect(0, 444, 708, 3); for (let i = 0; i < 12; i++) { q.fillStyle = '#29313a'; disc(q, 30 + i * 59, 462, 6); q.fill(); }
    });
  }
  private panel(g: G, jx: number, jy: number, look: HandLook): void {
    const c = this.c, shade = this.what === 'shade', X = 126, Y = 18, Wd = 708, HH = 484, edge = shade ? 474 - this.gap * 400 : 120 + this.gap * 330, y0 = edge + jy * 0.6;
    g.save(); g.beginPath(); g.rect(X, Y, Wd, HH); g.clip();
    const l = g.createLinearGradient(0, y0, 0, Y + HH); if (shade) { l.addColorStop(0, '#fffdf4'); l.addColorStop(1, '#e9d9a8'); } else { l.addColorStop(0, '#0c1014'); l.addColorStop(1, '#46525d'); } g.fillStyle = l; g.fillRect(X, y0 - 6, Wd, Y + HH - y0 + 6);
    if (shade) { g.fillStyle = 'rgba(255,253,244,.55)'; for (let i = 0; i < 7; i++) { const x = X + 40 + i * 104 + (c.calm ? 0 : wob(c.t * 0.5, i) * 14); g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 34, y0); g.lineTo(x + 80, Y + HH); g.lineTo(x - 46, Y + HH); g.fill(); } }
    else for (let i = 0; i < 3; i++) { const k = (c.t * 0.13 + i / 3) % 1, x = X - 90 + k * (Wd + 180), by = Y + HH - 12 - Math.abs(Math.sin(c.t * 5 + i * 2)) * 4; g.fillStyle = '#0a0d10'; g.beginPath(); g.ellipse(x, by - 26, 58, 24, -0.08, 0, 7); g.fill(); disc(g, x + 64, by - 44, 17); g.fill(); g.fillRect(x - 78, by - 18, 60, 14); g.fillRect(x + 26, by - 22, 13, 24); } // people pass below
    if (this.leaf) g.drawImage(this.leaf, X + jx, y0 - 484, Wd, 484);
    g.fillStyle = shade ? 'rgba(255,253,240,.5)' : 'rgba(0,0,0,.45)'; g.fillRect(X, y0, Wd, 7);
    const press = this.push, fall = (1 - this.grip) * 90 + (1 - press) * 20; for (const s of [1, -1]) { g.save(); g.translate(this.hx + s * 92 + jx, y0 + 74 + fall); g.scale(s * 1.2, 1.2); g.rotate(-0.14); hand(g, look, { spread: 0.8, curl: press * 0.25, arm: 420 }); g.restore(); }
    g.restore();
  }
  draw(g: G): void {
    const c = this.c, gap = this.gap, quake = c.calm ? 0 : (this.surge > 0 ? 3.4 : 0) + (1 - this.strength) * (this.pushing ? 2.6 : 0.6), jx = wob(c.t * 26, 1) * quake, jy = wob(c.t * 23, 2) * quake, sx = this.seam;
    const look = this.wound ? LATEX : LEATHER;
    if (this.what === 'lift' || this.what === 'shade') this.panel(g, jx, jy, look);
    else if (this.wound) {
      g.save(); box(g, 130, 12, 700, 496, 18); g.clip();
      // the stain grows with every second you do not press
      const rad = 74 + gap * 215, r = seeded(8), blot = (k: number, col: string): void => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, d = rad * k * (0.88 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7 + 2)); g.lineTo(sx + Math.cos(a) * d * 1.12, 232 + Math.sin(a) * d * 0.92); } g.closePath(); g.fill(); };
      blot(1.06, 'rgba(52,12,12,.55)'); blot(0.95, '#46100f'); blot(0.7, '#5e1614');
      g.save(); g.translate(sx, 232); g.rotate(-0.06); g.fillStyle = 'rgba(0,0,0,.4)'; box(g, -92, -72, 190, 152, 8); g.fill(); g.fillStyle = '#c9c3b5'; box(g, -96, -78, 190, 152, 7); g.fill();
      g.strokeStyle = 'rgba(90,84,72,.22)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 19; i++) { g.moveTo(-96 + i * 10, -78); g.lineTo(-96 + i * 10, 74); } for (let i = 1; i < 15; i++) { g.moveTo(-96, -78 + i * 10); g.lineTo(94, -78 + i * 10); } g.stroke();
      g.save(); box(g, -96, -78, 190, 152, 7); g.clip(); g.globalAlpha = 0.86; g.fillStyle = '#7a1d18'; g.beginPath(); for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 2, d = (24 + gap * 108) * (0.86 + 0.16 * Math.sin(a * 4) + r() * 0.05); g.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.9); } g.fill(); g.restore(); g.restore();
      const press = this.push, fall = (1 - this.grip) * 60;
      g.save(); g.translate(this.hx + 34 + jx, 330 + jy + (1 - press) * 24 + fall); g.scale(1.22 - press * 0.05, 1.22 - press * 0.05); g.rotate(-0.24); hand(g, look, { spread: 0.7 }); g.restore();
      g.save(); g.translate(this.hx - 34 - jx, 344 + jy + (1 - press) * 30 + fall); g.scale(-(1.22 - press * 0.05), 1.22 - press * 0.05); g.rotate(-0.4); hand(g, look, { spread: 0.8 }); g.restore();
      g.restore();
    } else {
      const X0 = 126, X1 = 834, Y0 = 18, HH = 484, open = 10 + gap * 260, l = sx - open / 2 + jx, rr = sx + open / 2 + jx;
      g.save(); g.beginPath(); g.rect(X0, Y0, X1 - X0, HH); g.clip();
      g.fillStyle = '#0a0e12'; g.fillRect(l - 4, Y0, rr - l + 8, HH); g.globalAlpha = 0.55 + (this.surge > 0 ? 0.4 : 0) * (c.calm ? 0.6 : 0.6 + c.rnd() * 0.4); g.fillStyle = '#8fa5b8'; g.fillRect(l, Y0, rr - l, HH); g.fillStyle = '#e6e7e2'; g.fillRect(sx + jx - open * 0.2, Y0, open * 0.4, HH); g.globalAlpha = 1;
      // wind pushes dust through the gap
      g.fillStyle = '#f2ede2'; for (const d of this.dust) { d.y += d.v * 0.006 * (this.surge > 0 ? 3 : 1); if (d.y > 1) d.y = 0; g.globalAlpha = 0.6; g.fillRect(l + d.x * (rr - l), Y0 + d.y * HH, d.s, d.s * 3); } g.globalAlpha = 1;
      if (this.leaf) { g.drawImage(this.leaf, rr, Y0, 460, HH); g.save(); g.translate(l, Y0); g.scale(-1, 1); g.drawImage(this.leaf, 0, 0, 460, HH); g.restore(); }
      // light from the gap falls on the inner edges
      g.globalAlpha = 0.14 + gap * 0.22; g.fillStyle = '#cfdbe4'; g.beginPath(); g.moveTo(l, Y0); g.lineTo(l - 26 - gap * 70, Y0 + HH); g.lineTo(l, Y0 + HH); g.moveTo(rr, Y0); g.lineTo(rr + 26 + gap * 70, Y0 + HH); g.lineTo(rr, Y0 + HH); g.fill(); g.globalAlpha = 1;
      const press = this.push, off = open / 2 + 66 + (1 - press) * 16 + (1 - this.grip) * 40, y = 330 + (1 - press) * 20 + (1 - this.grip) * 50 + jy;
      for (const s of [1, -1]) { g.save(); g.fillStyle = 'rgba(0,0,0,.34)'; g.beginPath(); g.ellipse(this.hx + s * off + 12, y - 40, 66, 92, 0, 0, 7); if (press > 0.4) g.fill(); g.translate(this.hx + s * off - jx, y); g.scale(s * (1.25 - press * 0.06), 1.25 - press * 0.06); g.rotate(-0.3 * press - 0.1); hand(g, look, { spread: 0.9, arm: 240 }); g.restore(); }
      g.restore();
    }
    // where the hands should be
    const good = this.reach > 0.75, col = good ? C.bone : '#e59a8e'; g.fillStyle = g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(sx, 44); g.lineTo(sx - 11, 25); g.lineTo(sx + 11, 25); g.closePath(); g.fill();
    if (!good && this.slipped <= 0) arrow(g, this.hx, 62, clamp(sx, this.hx - 150, this.hx + 150), 62, col, 3);
    g.fillStyle = 'rgba(9,12,15,.86)'; g.fillRect(316, 446, 328, 62); meter(g, 'YOUR STRENGTH', 332, 484, 296, this.strength, this.strength < 0.28 ? C.red : C.amber);
    const word = this.slipped > 0 ? 'YOUR HANDS SLIP' : this.surge > 0 ? (this.pushing ? 'HOLD IT' : 'PUSH NOW') : this.next < 0.65 && c.warm > 0 ? 'HERE IT COMES' : this.pushing && this.gap < 0.22 ? 'YOU CAN REST' : '';
    if (word) tag(g, word, 380, 96, 200, 34, { font: COND, weight: 600, size: 22, bg: 'rgba(12,15,19,.9)', fg: this.slipped > 0 || this.surge > 0 ? '#f0a598' : C.bone });
    if (c.t < 3.5 && !this.pushing) { const p = c.calm ? 0 : Math.sin(c.t * 6) * 6; g.globalAlpha = 0.95; arrow(g, this.hx - 190 + p, 236, this.hx - 120 + p, 236, C.amber, 5); arrow(g, this.hx + 190 - p, 236, this.hx + 120 - p, 236, C.amber, 5); g.globalAlpha = 1; }
  }
}
