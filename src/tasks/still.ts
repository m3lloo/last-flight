// still: keep a shaking hand on something that will not stop moving. Holding your breath calms the hand, until the air runs out.
import { box, C, COND, disc, G, grain, hand, LATEX, LEATHER, meter, MONO, plate, screw, scratches, tag, text } from './art';
import { byLevel, clamp, ease, Game, Inp, seeded, wob, H, W, type KeyHint } from './kit';
import { tool } from './steady';

type Look = 'camera' | 'needle' | 'post';
const WORDS: Record<Look, { how: string; win: [string, string]; lose: [string, string]; late: string; out: string }> = {
  camera: { how: 'Follow them with the frame. Hold your breath to stop the shaking.', win: ['YOU HAVE IT', 'Their faces are on the film.'], lose: ['YOU LOST THEM', 'The picture is only shaking light.'], late: 'They are gone, and the picture is not clear.', out: 'THEY ARE LEAVING THE PICTURE' },
  needle: { how: 'Keep the needle on the mark. Hold your breath to stop the shaking.', win: ['IT IS IN', 'One clean try. She breathes again.'], lose: ['YOU LOST THE VEIN', 'Her arm is hurt, and she pulls it away.'], late: 'Her arm did not stay still long enough.', out: 'BACK TO THE MARK' },
  post: { how: 'Keep the bubble in the ring. Hold your breath to stop the shaking.', win: ['IT HOLDS', 'The wedge bites. The post stands alone.'], lose: ['THE POST FALLS', 'Everyone heard that.'], late: 'The wedges never bit into the wood.', out: 'IT IS LEANING' },
};

export class Still extends Game {
  readonly seconds = 24; readonly look: Look; readonly how: string;
  readonly keys: readonly KeyHint[] = [[['←', '→', '↑', '↓'], 'move'], [['Space'], 'hold your breath']];
  readonly hand = 'Move, and hold the button to hold your breath';
  /** Where the hand wants to be, where it is, and what it must stay on. */ hx = W / 2; hy = 250; tip = { x: W / 2, y: 250 }; aim = { x: W / 2, y: 250 };
  air = 1; lost = 0; got = 0; readonly need: number; readonly r: number;
  private gasp = 0; private vx = 0; private vy = 0; private knock = 6; private kx = 0; private ky = 0; private lx = 0; private ly = 0; private seed: number; private calmHand = 0; private crowd: { x: number; v: number; h: number; k: number }[] = [];

  constructor(c: Game['c']) {
    super(c); const l = c.level, say = `${c.task.title} ${c.task.brief}`.toLowerCase();
    this.look = /camera|film|picture|record|lens/.test(say) ? 'camera' : /needle|vein|inject|syringe|arm/.test(say) ? 'needle' : 'post'; this.how = WORDS[this.look].how;
    this.r = byLevel(l, [80, 70, 63, 59, 57]) * (c.relaxed ? 1.5 : 1); this.need = Math.min(byLevel(l, [9, 10, 11, 12, 13]), this.budget(this.seconds) * byLevel(l, [0.44, 0.47, 0.5, 0.53, 0.55])); this.seed = c.rnd() * 60;
    const r = seeded(23); for (let i = 0; i < 9; i++) this.crowd.push({ x: r() * 1200 - 120, v: (r() > 0.5 ? 1 : -1) * (40 + r() * 90), h: 210 + r() * 170, k: r() });
  }
  get off(): number { return Math.hypot(this.tip.x - this.aim.x, this.tip.y - this.aim.y); }
  get on(): boolean { return this.off <= this.r; }

  update(dt: number, inp: Inp): void {
    const c = this.c, l = c.level, soft = c.relaxed ? 0.5 : 1, sp = byLevel(l, [0.36, 0.44, 0.52, 0.6, 0.68]), am = byLevel(l, [0.6, 0.75, 0.88, 1, 1.08]) * soft * c.warm;
    // the mark drifts, and now and then something shoves it
    this.knock -= dt * c.warm; if (this.knock <= 0) { this.knock = byLevel(l, [7, 6, 5, 4.3, 3.7]) * (0.8 + c.rnd() * 0.5); const a = c.rnd() * 6.28, p = byLevel(l, [40, 58, 74, 88, 100]) * soft; this.kx = Math.cos(a) * p; this.ky = Math.sin(a) * p * 0.6; c.kick(0.35); c.sfx(this.look === 'camera' ? 'crowd_gasp' : this.look === 'needle' ? 'turbulence' : 'metal_creak', { vol: 0.45 }); }
    this.kx *= Math.exp(-dt * 0.9); this.ky *= Math.exp(-dt * 0.9);
    this.aim.x += (W / 2 + wob(c.t * sp, this.seed) * 230 * am + this.kx - this.aim.x) * ease(dt, 6); this.aim.y += (250 + wob(c.t * sp * 1.2, this.seed + 4) * 95 * am + this.ky - this.aim.y) * ease(dt, 6);
    // the hand
    if (inp.mode === 'keys') { const v = 270; this.vx += (inp.axis('left', 'right') * v - this.vx) * ease(dt, 8); this.vy += (inp.axis('up', 'down') * v - this.vy) * ease(dt, 8); this.hx += this.vx * dt; this.hy += this.vy * dt; }
    else if (inp.touch) { if (inp.pressed) { this.lx = inp.x; this.ly = inp.y; } if (inp.down) { this.hx += inp.x - this.lx; this.hy += inp.y - this.ly; this.lx = inp.x; this.ly = inp.y; } }
    else { this.hx += (inp.x - this.hx) * ease(dt, 13); this.hy += (inp.y - this.hy) * ease(dt, 13); }
    this.hx = clamp(this.hx, 90, W - 90); this.hy = clamp(this.hy, 70, 430);
    // breath
    this.gasp = Math.max(0, this.gasp - dt); const want = (inp.down || inp.key('go')) && this.gasp <= 0; if (want && this.calmHand < 0.05 && this.every('in', 0.8)) c.sfx('gasp', { vol: 0.2, rate: 1.2 });
    this.air = clamp(this.air + dt * (want ? -1 / byLevel(l, [4.6, 4.2, 3.8, 3.4, 3.1]) : 0.42)); if (want && this.air <= 0) { this.gasp = 1.3; c.sfx('breath_fast', { vol: 0.7 }); }
    this.calmHand += ((want ? 1 : 0) - this.calmHand) * ease(dt, 7);
    const shake = byLevel(l, [24, 31, 38, 44, 50]) * soft * (1 - this.calmHand * 0.86) * (this.gasp > 0 ? 1.7 : 1) * (0.4 + 0.6 * c.warm);
    this.tip = { x: this.hx + wob(c.t * 3.1, 1) * shake, y: this.hy + wob(c.t * 3.6, 2) * shake };
    if (this.on) { this.got += dt * (c.warm > 0 ? 1 : 0); this.lost = Math.max(0, this.lost - dt * 0.12); if (this.every('ok', 1)) c.sfx(this.look === 'post' ? 'metal_bang' : 'ui_tick', { vol: this.look === 'post' ? 0.14 : 0.3, rate: 0.9 + (this.got / this.need) * 0.4 }); }
    else { this.lost = clamp(this.lost + dt * c.warm * soft * byLevel(l, [0.12, 0.15, 0.18, 0.21, 0.24]) * clamp(0.6 + (this.off - this.r) / 110, 0.6, 1.8)); if (c.warm > 0 && this.every('off', 1.1)) c.sfx('beep_error', { vol: 0.22 }); }
    for (const p of this.crowd) { p.x += p.v * dt; if (p.x < -160) p.x = W + 150; if (p.x > W + 160) p.x = -150; }
    this.danger = clamp(this.lost * 1.05); this.light = 1;
    const t = WORDS[this.look]; if (this.got >= this.need) { c.sfx(this.look === 'camera' ? 'tape_stop' : 'beep_ok'); this.win(0.45 + 0.35 * (1 - this.lost) + 0.2 * this.spare, ...t.win); } else if (this.lost >= 1) { c.kick(0.8); c.sfx(this.look === 'post' ? 'collapse' : 'gasp', { vol: 0.7 }); this.lose((this.got / this.need) * 0.6, ...t.lose); }
  }
  timeout(): void { this.lose((this.got / this.need) * 0.6, 'TOO LATE', WORDS[this.look].late); }

  // ------------------------------------------------------------ picture
  paint(g: G): void {
    if (this.look === 'camera') { // a gate hall at sunset
      const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#2a2420'); s.addColorStop(0.55, '#7b5a3a'); s.addColorStop(0.56, '#2a2826'); s.addColorStop(1, '#15171a'); g.fillStyle = s; box(g, 10, 6, W - 20, H - 12, 8); g.fill(); g.save(); box(g, 10, 6, W - 20, H - 12, 8); g.clip();
      for (let i = 0; i < 6; i++) { const x = 20 + i * 158, w = g.createLinearGradient(0, 40, 0, 290); w.addColorStop(0, '#d9a55e'); w.addColorStop(1, '#f2d9a4'); g.fillStyle = w; g.fillRect(x, 44, 132, 244); g.fillStyle = 'rgba(60,40,24,.5)'; g.fillRect(x + 63, 44, 5, 244); } g.fillStyle = 'rgba(242,217,164,.12)'; for (let i = 0; i < 6; i++) { const x = 20 + i * 158; g.beginPath(); g.moveTo(x, 296); g.lineTo(x + 132, 296); g.lineTo(x + 60, H); g.lineTo(x - 130, H); g.fill(); } g.restore(); return;
    }
    if (this.look === 'needle') { g.fillStyle = '#3c4d5b'; box(g, 24, 8, 912, 504, 10); g.fill(); g.save(); box(g, 24, 8, 912, 504, 10); g.clip(); const r = seeded(17); g.lineCap = 'round'; for (let i = 0; i < 40; i++) { g.strokeStyle = r() > 0.5 ? 'rgba(12,18,24,.2)' : 'rgba(200,218,232,.1)'; g.lineWidth = 4 + r() * 13; const y = r() * H; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + (r() - 0.5) * 100, 640, y + (r() - 0.5) * 100, W, y + (r() - 0.5) * 130); g.stroke(); } g.restore(); g.lineCap = 'butt'; grain(g, 24, 8, 912, 504, 0.08); return; }
    // rough timber, seen close
    g.fillStyle = '#1a1714'; box(g, 24, 8, 912, 504, 8); g.fill(); g.save(); g.beginPath(); g.rect(190, 8, 580, 504); g.clip(); const l = g.createLinearGradient(190, 0, 770, 0); l.addColorStop(0, '#3a2b1e'); l.addColorStop(0.3, '#7a5c3e'); l.addColorStop(0.75, '#5f4630'); l.addColorStop(1, '#2a1f15'); g.fillStyle = l; g.fillRect(190, 8, 580, 504); const r = seeded(6);
    for (let i = 0; i < 46; i++) { const x = 190 + r() * 580; g.strokeStyle = r() > 0.4 ? 'rgba(24,14,8,.34)' : 'rgba(214,176,128,.13)'; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 30, 170, x + (r() - 0.5) * 40, 340, x + (r() - 0.5) * 24, 520); g.stroke(); } g.restore(); grain(g, 190, 8, 580, 504, 0.1);
    plate(g, 236, 4, 488, 470, 235, '#4b5660', 9); for (const a of [0.8, 2.35, 3.95, 5.5]) screw(g, 480 + Math.cos(a) * 214, 240 + Math.sin(a) * 206, 8, a); scratches(g, 300, 60, 360, 360, 30, 4, 0.2);
  }
  draw(g: G): void {
    const c = this.c, on = this.on, { x: ax, y: ay } = this.aim, { x, y } = this.tip, calm = c.calm;
    if (this.look === 'camera') this.film(g);
    else if (this.look === 'needle') {
      g.save(); box(g, 24, 8, 912, 504, 10); g.clip(); g.translate(ax - 480, ay - 250); g.lineCap = 'round'; for (const [w, col, o] of [[246, 'rgba(0,0,0,.4)', 14], [232, '#6f5342', 0], [214, '#94745f', -4], [120, 'rgba(255,226,190,.12)', -42]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-260, 330 + o); g.quadraticCurveTo(480, 214 + o, 1240, 262 + o); g.stroke(); }
      g.strokeStyle = 'rgba(66,84,110,.5)'; g.lineWidth = 11; g.beginPath(); g.moveTo(-100, 330); g.bezierCurveTo(260, 208, 420, 300, 520, 240); g.bezierCurveTo(640, 176, 800, 300, 1200, 236); g.stroke(); g.strokeStyle = 'rgba(150,176,206,.3)'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = '#33424e'; g.lineWidth = 26; g.beginPath(); g.moveTo(786, 118); g.quadraticCurveTo(816, 240, 790, 372); g.stroke(); g.restore(); g.lineCap = 'butt';
    } else { // round level: the bubble must sit in the ring
      g.fillStyle = '#0c1210'; disc(g, 480, 240, 196); g.fill(); const l = g.createRadialGradient(430, 170, 20, 480, 240, 190); l.addColorStop(0, '#c9cf86'); l.addColorStop(1, '#59652f'); g.fillStyle = l; disc(g, 480, 240, 186); g.fill(); g.strokeStyle = 'rgba(20,28,10,.4)'; g.lineWidth = 2; for (const q of [60, 120, 172]) { disc(g, 480, 240, q); g.stroke(); }
      for (const s of [1, -1]) { g.save(); g.translate(480 + s * 330 + (x - 480) * 0.12, 400 + (y - 240) * 0.1); g.scale(s, 1); g.rotate(-0.5); hand(g, LEATHER, { spread: 0.8, arm: 320 }); g.restore(); }
    }
    // the ring to stay in, solid when the hand is inside
    if (this.look !== 'camera') { g.strokeStyle = 'rgba(8,11,14,.6)'; g.lineWidth = 8; disc(g, ax, ay, this.r); g.stroke(); g.strokeStyle = on ? C.white : '#f0a598'; g.lineWidth = on ? 4 : 3; if (!on) g.setLineDash([12, 9]); disc(g, ax, ay, this.r); g.stroke(); g.setLineDash([]); }
    if (this.look === 'needle') { g.fillStyle = C.white; disc(g, ax, ay, 4); g.fill(); tool(g, x, y, true, LATEX, on ? 0 : 1); }
    if (this.look === 'post') { const b = g.createRadialGradient(x - 14, y - 16, 4, x, y, 40); b.addColorStop(0, '#fbfde8'); b.addColorStop(0.5, 'rgba(226,234,170,.85)'); b.addColorStop(1, 'rgba(110,124,58,.75)'); g.fillStyle = b; disc(g, x, y, 38); g.fill(); g.strokeStyle = 'rgba(20,28,10,.65)'; g.lineWidth = 2.5; g.stroke(); }
    // breath, progress, and how close it is to going wrong
    g.fillStyle = 'rgba(9,12,15,.88)'; g.fillRect(40, 450, 880, 58); meter(g, this.gasp > 0 ? 'OUT OF AIR' : 'BREATH', 56, 486, 230, this.air, this.air < 0.3 ? C.red : C.amber); meter(g, { camera: 'CLEAR PICTURE', needle: 'IN THE VEIN', post: 'WEDGES' }[this.look], 326, 486, 308, this.got / this.need, '#c3d0da'); meter(g, 'LOSING IT', 674, 486, 230, this.lost, this.lost > 0.6 ? C.red : '#b98a80');
    const word = !on && c.warm > 0 ? WORDS[this.look].out : this.gasp > 0 ? 'BREATHE' : ''; if (word) tag(g, word, 320, 20, 320, 36, { font: COND, weight: 600, size: 23, fg: '#f0a598', bg: '#14181c' });
    else if (c.t < 4 && this.calmHand < 0.1) { g.globalAlpha = calm ? 1 : 0.6 + Math.sin(c.t * 5) * 0.4; tag(g, 'HOLD TO STOP BREATHING', 340, 20, 280, 36, { font: COND, weight: 600, size: 22, fg: C.amber, bg: '#14181c' }); g.globalAlpha = 1; }
  }
  private person(g: G, x: number, foot: number, h: number, color: string, step: number): void {
    const w = h * 0.2, s = Math.sin(step) * w * 0.4; g.fillStyle = color; disc(g, x, foot - h * 0.91, h * 0.075); g.fill(); g.beginPath(); g.moveTo(x - w * 0.36, foot - h * 0.83); g.quadraticCurveTo(x, foot - h * 0.87, x + w * 0.36, foot - h * 0.83); g.quadraticCurveTo(x + w * 0.72, foot - h * 0.74, x + w * 0.62, foot - h * 0.34); g.lineTo(x - w * 0.62, foot - h * 0.34); g.quadraticCurveTo(x - w * 0.72, foot - h * 0.74, x - w * 0.36, foot - h * 0.83); g.fill();
    g.strokeStyle = color; g.lineWidth = w * 0.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - w * 0.2, foot - h * 0.36); g.lineTo(x - w * 0.22 + s, foot); g.moveTo(x + w * 0.2, foot - h * 0.36); g.lineTo(x + w * 0.22 - s, foot); g.stroke(); g.lineCap = 'butt';
  }
  private film(g: G): void {
    const c = this.c, { x: ax, y: ay } = this.aim, { x, y } = this.tip, on = this.on, fw = 178, fh = 122, t = c.t;
    g.save(); box(g, 10, 6, W - 20, H - 12, 8); g.clip();
    this.crowd.filter((p) => p.k < 0.5).forEach((p) => this.person(g, p.x, 330 + p.k * 30, p.h * 0.62, '#3b2c22', t * 5 + p.k * 9));
    // the three grey coats, always together
    for (const [dx, k] of [[-62, 0.94], [66, 0.9], [0, 1]] as const) { this.person(g, ax + dx, ay + 118, 236 * k, '#8d969c', t * 4 + dx); g.fillStyle = '#e3e6e4'; disc(g, ax + dx - 13, ay + 118 - 236 * k * 0.7, 5); g.fill(); }
    this.crowd.filter((p) => p.k >= 0.5).forEach((p) => this.person(g, p.x, 545, p.h * 1.2, '#120f0e', t * 6 + p.k * 9));
    // everything outside the viewfinder is dark
    g.fillStyle = 'rgba(6,8,10,.66)'; g.beginPath(); g.rect(0, 0, W, H); g.rect(x - fw, y - fh, fw * 2, fh * 2); g.fill('evenodd');
    if (!on) { g.fillStyle = 'rgba(20,14,10,.3)'; g.fillRect(x - fw, y - fh, fw * 2, fh * 2); }
    g.strokeStyle = on ? C.white : '#f0a598'; g.lineWidth = 4; g.beginPath(); for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.moveTo(x + sx * (fw - 34), y + sy * fh); g.lineTo(x + sx * fw, y + sy * fh); g.lineTo(x + sx * fw, y + sy * (fh - 34)); } g.moveTo(x - 12, y); g.lineTo(x + 12, y); g.moveTo(x, y - 12); g.lineTo(x, y + 12); g.stroke();
    if (c.calm || t % 1 < 0.6) { g.fillStyle = C.red; disc(g, x - fw + 20, y - fh + 21, 7); g.fill(); } text(g, 'REC', x - fw + 34, y - fh + 22, 17, C.white, { font: MONO }); text(g, on ? 'IN FOCUS' : 'NO FOCUS', x + fw - 12, y - fh + 22, 17, on ? C.white : '#f0a598', { font: MONO, align: 'right' });
    g.restore();
  }
}
