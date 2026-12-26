// steady: follow a line with shaking hands. Every slip makes them shake more, a short rest calms them.
import { box, C, COND, disc, G, grain, LATEX, LEATHER, meter, plate, scratches, screw, tag, text, type HandLook } from './art';
import { byLevel, clamp, ease, Game, Inp, lerp, seeded, wob, type KeyHint } from './kit';

export const CUTS = /cut|stitch|wound|sew|suture|skin|bleed|surgery|splinter|slice|saw/i;

export class Steady extends Game {
  readonly seconds: number;
  readonly how: string;
  readonly keys: readonly KeyHint[] = [[['↑', '↓', '←', '→'], 'move'], [['let go'], 'rest your hands']];
  readonly hand = 'Hold and follow the line';
  readonly stitch: boolean; readonly pts: { x: number; y: number }[] = []; readonly half: number; readonly maxSlips: number;
  /** Furthest point reached on the line. */ at = 0; slips = 0; nerves = 0.2; tip = { x: 0, y: 0 }; hand2 = { x: 0, y: 0 }; working = false; jam = 0;
  private quick = 0; private vel = { x: 0, y: 0 }; private lastX = 0; private lastY = 0; private rest = 0; private scars: number[] = []; private blade = 0;

  constructor(c: Game['c']) {
    super(c); const l = c.level; const say = `${c.task.title} ${c.task.brief} ${c.task.id}`.toLowerCase();
    this.stitch = /stitch|wound|sew|suture|skin|bleed|surgery|splinter/.test(say); this.seconds = byLevel(l, [36, 36, 36, 36, 36]); this.half = byLevel(l, [27, 23, 20, 18, 16.8]) * (c.relaxed ? 1.7 : 1); this.maxSlips = c.relaxed ? 6 : byLevel(l, [4, 4, 3, 3, 2]);
    this.how = this.stitch ? 'Close the wound along the line. Go slowly, and rest when your hands shake.' : 'Cut along the line. Go slowly, and rest when your hands shake.';
    // a line with bends, sampled every 4 units
    const n = byLevel(l, [3, 4, 5, 6, 7]), amp = byLevel(l, [48, 66, 82, 96, 108]), knots: { x: number; y: number }[] = []; let sign = c.rnd() < 0.5 ? -1 : 1;
    for (let i = 0; i <= n + 1; i++) { const edge = i === 0 || i === n + 1; knots.push({ x: lerp(150, 810, i / (n + 1)), y: 250 + (edge ? 0 : sign * amp * (0.65 + c.rnd() * 0.35)) }); if (!edge) sign = -sign; }
    const k = (i: number): { x: number; y: number } => knots[clamp(i, 0, knots.length - 1)]; let last: { x: number; y: number } | null = null;
    for (let i = 0; i < knots.length - 1; i++) for (let s = 0; s < 1; s += 0.01) { const [a, b, d, e] = [k(i - 1), k(i), k(i + 1), k(i + 2)], q = (p0: number, p1: number, p2: number, p3: number): number => 0.5 * (2 * p1 + (p2 - p0) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (3 * p1 - p0 - 3 * p2 + p3) * s * s * s), p = { x: q(a.x, b.x, d.x, e.x), y: q(a.y, b.y, d.y, e.y) }; if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 4) { this.pts.push(p); last = p; } }
    this.pts.push(knots[knots.length - 1]); this.tip = { ...this.pts[0] }; this.hand2 = { ...this.pts[0] };
  }
  get progress(): number { return this.at / (this.pts.length - 1); }
  /** How far the hand shakes, in task units. */
  get shakeSize(): number { return byLevel(this.c.level, [7, 9, 10.3, 11.4, 12.3]) * (0.35 + this.nerves * 1.25) * (this.c.relaxed ? 0.5 : 1); }

  update(dt: number, inp: Inp): void {
    const c = this.c, l = c.level, start = this.pts[this.at]; this.jam = Math.max(0, this.jam - dt);
    let on = false;
    if (inp.mode === 'keys') {
      const ax = inp.axis('left', 'right'), ay = inp.axis('up', 'down'), m = ax && ay ? 0.72 : 1, v = 92; on = !!(ax || ay) && this.jam <= 0;
      this.vel.x += (ax * v * m - this.vel.x) * ease(dt, 9); this.vel.y += (ay * v * m - this.vel.y) * ease(dt, 9);
      if (this.jam <= 0) { this.hand2.x += this.vel.x * dt; this.hand2.y += this.vel.y * dt; }
      this.rest = on ? 0 : this.rest + dt; on = on || this.rest < 0.12; if (!on && this.jam > 0) { this.hand2.x += (start.x - this.hand2.x) * ease(dt, 9); this.hand2.y += (start.y - this.hand2.y) * ease(dt, 9); }
    } else if (inp.touch) { if (inp.pressed) { this.lastX = inp.x; this.lastY = inp.y; } if (inp.down && this.jam <= 0) { this.hand2.x += inp.x - this.lastX; this.hand2.y += inp.y - this.lastY; on = true; } else if (!inp.down) { this.hand2.x += (start.x - this.hand2.x) * ease(dt, 8); this.hand2.y += (start.y - this.hand2.y) * ease(dt, 8); } this.lastX = inp.x; this.lastY = inp.y; }
    else { const k = ease(dt, inp.down ? 20 : 14); this.hand2.x += (inp.x - this.hand2.x) * k; this.hand2.y += (inp.y - this.hand2.y) * k; if (inp.pressed) this.working = Math.hypot(inp.x - start.x, inp.y - start.y) < 56; on = inp.down && this.working && this.jam <= 0; if (!inp.down) this.working = false; }
    this.hand2.x = clamp(this.hand2.x, 60, 900); this.hand2.y = clamp(this.hand2.y, 40, 470);
    const a = this.shakeSize * (on ? 1 : 0.7), px = this.tip.x, py = this.tip.y;
    this.tip = { x: this.hand2.x + wob(c.t * 4.6, 1) * a * 0.7, y: this.hand2.y + wob(c.t * 5.2, 2) * a };
    this.quick += (Math.hypot(this.tip.x - px, this.tip.y - py) / Math.max(dt, 0.001) - this.quick) * ease(dt, 5);
    const rush = clamp((this.quick - 150) / 200);
    this.nerves = clamp(this.nerves + dt * (on ? byLevel(l, [0.035, 0.05, 0.06, 0.068, 0.075]) + rush * 0.5 : -0.3), 0.08, 1);
    if (on) {
      let best = this.at, bd = 1e9; for (let i = Math.max(0, this.at - 12); i <= Math.min(this.pts.length - 1, this.at + 11); i++) { const p = this.pts[i], d = Math.hypot(p.x - this.tip.x, p.y - this.tip.y); if (d < bd) { bd = d; best = i; } }
      if (bd > this.half) {
        this.slips++; this.scars.push(this.at); this.jam = 0.7; this.working = false; this.nerves = clamp(this.nerves + 0.24); c.kick(0.5); c.sfx(this.stitch ? 'gasp' : 'metal_creak', { vol: 0.7 }); c.sfx('beep_error', { vol: 0.25 });
        if (this.slips >= this.maxSlips) this.lose(this.progress * 0.6, this.stitch ? 'YOUR HANDS FAILED' : 'THE CUT IS RUINED', this.stitch ? 'Someone else must press on it now.' : 'One slip too many.');
      } else if (best > this.at) { const old = this.at; this.at = best; if (Math.floor(best / 9) > Math.floor(old / 9)) c.sfx(this.stitch ? 'paper' : 'zip_bag', { vol: 0.3, rate: this.stitch ? 1.8 : 1.4 }); }
      this.blade += dt;
    }
    this.danger = clamp((this.slips / this.maxSlips) * 0.65 + this.nerves * 0.4 - 0.08); this.light = c.calm ? 1 : 0.94 + wob(c.t * 2, 3) * 0.06 - (this.jam > 0.55 ? 0.25 : 0);
    if (this.nerves > 0.7 && this.every('breath', 1.6)) c.sfx('breath_fast', { vol: 0.4 });
    if (this.at >= this.pts.length - 2 && !this.done) { c.sfx(this.stitch ? 'zip_bag' : 'lock_click'); this.win(0.4 + 0.4 * (1 - this.slips / this.maxSlips) + 0.2 * this.spare, this.stitch ? 'IT IS CLOSED' : 'A CLEAN CUT', this.stitch ? 'Your hands shake, but the stitches hold.' : 'The piece comes loose.'); }
  }
  timeout(): void { this.lose(this.progress * 0.6, 'TOO SLOW', this.stitch ? 'You could not close it in time.' : 'You could not finish the cut.'); }

  private line(g: G, from: number, to: number): void { g.beginPath(); for (let i = from; i <= to; i++) { const p = this.pts[i]; if (i === from) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y); } }
  paint(g: G): void {
    const n = this.pts.length - 1;
    if (this.stitch) {
      // sterile cloth with a window
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.fillStyle = '#4b6072'; box(g, 24, 8, 912, 504, 10); g.fill(); g.restore(); const r = seeded(17); g.save(); box(g, 24, 8, 912, 504, 10); g.clip();
      g.lineCap = 'round'; for (let i = 0; i < 40; i++) { g.strokeStyle = r() > 0.5 ? 'rgba(12,18,24,.2)' : 'rgba(200,218,232,.1)'; g.lineWidth = 4 + r() * 13; const y = r() * 520; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + (r() - 0.5) * 100, 640, y + (r() - 0.5) * 100, 960, y + (r() - 0.5) * 130); g.stroke(); } g.restore();
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14; g.fillStyle = '#8c705c'; box(g, 84, 78, 792, 344, 64); g.fill(); g.restore(); g.save(); box(g, 84, 78, 792, 344, 64); g.clip();
      const l = g.createRadialGradient(400, 180, 40, 480, 260, 470); l.addColorStop(0, 'rgba(255,226,184,.3)'); l.addColorStop(1, 'rgba(26,14,10,.62)'); g.fillStyle = l; g.fillRect(84, 78, 792, 344); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(60,36,24,${0.04 + r() * 0.08})`; disc(g, 84 + r() * 792, 78 + r() * 344, 1 + r() * 2.5); g.fill(); }
      g.lineJoin = 'round'; g.strokeStyle = 'rgba(120,48,40,.28)'; g.lineWidth = this.half * 2; this.line(g, 0, n); g.stroke(); g.restore(); grain(g, 24, 8, 912, 504, 0.08);
    } else {
      plate(g, 24, 8, 912, 504, 8, '#59646e', 51); for (const [x, y] of [[50, 34], [910, 34], [50, 486], [910, 486], [480, 34], [480, 486]] as const) screw(g, x, y, 9, x * y); scratches(g, 60, 60, 840, 400, 90, 6, 0.22);
      g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(22,27,32,.36)'; g.lineWidth = this.half * 2; this.line(g, 0, n); g.stroke(); g.lineCap = 'butt';
    }
    g.lineCap = 'round'; const e = this.pts[n]; g.strokeStyle = C.white; g.lineWidth = 3; disc(g, e.x, e.y, 12); g.stroke(); text(g, 'END', e.x, e.y - 32, 20, C.white, { font: COND, weight: 600, align: 'center', space: 1.5 }); g.lineCap = 'butt';
  }
  draw(g: G): void {
    const c = this.c, n = this.pts.length - 1, p = this.pts[this.at]; g.lineJoin = g.lineCap = 'round';
    if (this.stitch) {
      g.strokeStyle = '#4a1412'; g.lineWidth = 9; this.line(g, this.at, n); g.stroke(); g.strokeStyle = '#8d2a22'; g.lineWidth = 4; this.line(g, this.at, n); g.stroke();
      if (this.at > 1) { g.strokeStyle = 'rgba(74,26,20,.8)'; g.lineWidth = 2.5; this.line(g, 0, this.at); g.stroke(); }
      for (let i = 5; i <= this.at; i += 9) { const a = this.pts[Math.max(0, i - 2)], b = this.pts[Math.min(n, i + 2)], d = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2 + 0.25, q = this.pts[i]; g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 4; g.beginPath(); g.moveTo(q.x - Math.cos(d) * 12 + 1.5, q.y - Math.sin(d) * 12 + 2.5); g.lineTo(q.x + Math.cos(d) * 12 + 1.5, q.y + Math.sin(d) * 12 + 2.5); g.stroke(); g.strokeStyle = '#11161b'; g.lineWidth = 3; g.beginPath(); g.moveTo(q.x - Math.cos(d) * 12, q.y - Math.sin(d) * 12); g.lineTo(q.x + Math.cos(d) * 12, q.y + Math.sin(d) * 12); g.stroke(); }
    } else {
      g.strokeStyle = 'rgba(242,237,226,.85)'; g.lineWidth = 2.4; g.setLineDash([10, 9]); this.line(g, this.at, n); g.stroke(); g.setLineDash([]);
      if (this.at > 1) { g.strokeStyle = '#0a0d10'; g.lineWidth = 7; this.line(g, 0, this.at); g.stroke(); g.strokeStyle = 'rgba(226,234,240,.55)'; g.lineWidth = 1.3; g.save(); g.translate(1, 4); this.line(g, 0, this.at); g.stroke(); g.restore(); }
    }
    for (const s of this.scars) { const q = this.pts[s]; g.strokeStyle = this.stitch ? '#7a221c' : '#e6ebee'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + 20, q.y - 28); g.moveTo(q.x + 7, q.y - 8); g.lineTo(q.x + 26, q.y - 12); g.stroke(); }
    // where to put the tool
    const pulse = c.calm ? 0.5 : (Math.sin(c.t * 5) + 1) / 2; if (!this.working) { g.strokeStyle = C.amber; g.lineWidth = 3; g.globalAlpha = 0.95 - pulse * 0.3; disc(g, p.x, p.y, 14 + pulse * 8); g.stroke(); g.globalAlpha = 1; }
    g.lineCap = 'butt'; tool(g, this.tip.x, this.tip.y, this.stitch, this.stitch ? LATEX : LEATHER, this.working ? 0 : 1);
    g.fillStyle = 'rgba(9,12,15,.86)'; g.fillRect(44, 446, 510, 60); meter(g, 'HANDS SHAKING', 60, 482, 268, this.nerves, this.nerves > 0.7 ? C.red : C.amber);
    for (let i = 0; i < this.maxSlips; i++) { const x = 372 + i * 26; g.strokeStyle = i < this.slips ? C.red : 'rgba(217,211,197,.65)'; g.lineWidth = 2.5; if (i < this.slips) { g.beginPath(); g.moveTo(x, 472); g.lineTo(x + 14, 492); g.moveTo(x + 14, 472); g.lineTo(x, 492); g.stroke(); } else { g.beginPath(); g.moveTo(x + 7, 470); g.lineTo(x + 7, 494); g.stroke(); } }
    text(g, this.maxSlips - this.slips === 1 ? 'one more slip and it is over' : `${this.maxSlips - this.slips} slips left`, 376 + this.maxSlips * 26, 483, 15, C.bone);
    if (this.jam > 0) tag(g, 'YOU SLIPPED', 392, 26, 176, 36, { font: COND, weight: 600, size: 24, fg: '#f0a598', bg: '#14181c' }); else if (this.nerves > 0.78) tag(g, 'REST A MOMENT', 392, 26, 176, 36, { font: COND, weight: 600, size: 24, bg: '#14181c' });
  }
}

/** Fingers around a needle holder or a cutter. The point is at x, y. */
export function tool(g: G, x: number, y: number, needle: boolean, look: HandLook, lift: number): void {
  g.save(); g.translate(x, y); g.save(); g.translate(10 + lift * 12, 14 + lift * 16); g.rotate(-0.72); g.fillStyle = 'rgba(0,0,0,.3)'; box(g, -8, 0, 16, 150, 8); g.fill(); g.restore();
  g.rotate(-0.72); g.lineCap = 'round';
  const cap = (x1: number, y1: number, x2: number, y2: number, w: number): void => { for (const [q, col, o] of [[w + 5, look.low, 0], [w, look.base, 0], [w * 0.22, look.hi, -w * 0.24]] as const) { g.strokeStyle = col; g.lineWidth = q; g.beginPath(); g.moveTo(x1 + o, y1); g.lineTo(x2 + o, y2); g.stroke(); } };
  cap(48, 214, 28, 118, 27); cap(28, 118, 7, 82, 23);
  if (needle) { g.strokeStyle = '#d5dade'; g.lineWidth = 3; g.beginPath(); g.arc(-15, 6, 16, -0.35, 1.9); g.stroke(); for (const s of [-1, 1]) { g.strokeStyle = '#20262b'; g.lineWidth = 9; g.beginPath(); g.moveTo(s * 1.5, 14); g.lineTo(s * 6, 190); g.stroke(); g.strokeStyle = '#99a4ac'; g.lineWidth = 6; g.beginPath(); g.moveTo(s * 1.5, 14); g.lineTo(s * 6, 190); g.stroke(); } g.fillStyle = '#4e5860'; disc(g, 0, 62, 7); g.fill(); }
  else { g.fillStyle = '#dfe4e7'; g.beginPath(); g.moveTo(0, 0); g.lineTo(9, 30); g.lineTo(9, 52); g.lineTo(-9, 52); g.lineTo(-9, 22); g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,24,28,.7)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#20252a'; box(g, -13, 48, 26, 160, 9); g.fill(); g.fillStyle = '#8a6630'; box(g, -10, 52, 20, 152, 7); g.fill(); g.fillStyle = 'rgba(255,224,170,.3)'; g.fillRect(-6, 58, 4, 140); }
  cap(-84, 208, -40, 128, 29); cap(-40, 128, -9, 92, 25); cap(74, 230, 52, 150, 27); cap(52, 150, 15, 112, 22);
  g.fillStyle = look.low; g.beginPath(); g.ellipse(10, 262, 100, 74, 0.1, 0, 7); g.fill(); g.fillStyle = look.base; g.beginPath(); g.ellipse(8, 258, 95, 69, 0.1, 0, 7); g.fill();
  g.fillStyle = look.sleeve; g.beginPath(); g.moveTo(-62, 300); g.lineTo(78, 292); g.lineTo(120, 620); g.lineTo(-70, 620); g.fill(); g.lineCap = 'butt'; g.restore();
}
