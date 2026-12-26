// valve: turn the wheel to keep the needle inside a safe zone that keeps moving. The pressure answers late.
import { C, COND, disc, G, grain, meter, MONO, plate, screw, sprite, tag, text, turnArrow } from './art';
import { byLevel, clamp, ease, Game, Inp, lerp, seeded, wob, type KeyHint } from './kit';

const GX = 312, GY = 246, GR = 196, VX = 736, VY = 254, VR = 148;
const at = (p: number): number => lerp(-Math.PI * 1.25, Math.PI * 0.25, p);

export class Valve extends Game {
  readonly seconds: number;
  readonly how = 'Turn the wheel and keep the needle in the green. The pressure answers late.';
  readonly keys: readonly KeyHint[] = [[['←', '→'], 'turn the wheel']];
  readonly hand = 'Turn the wheel';
  /** Wheel opening, needle, middle of the safe zone, all 0..1. */ v = 0.3; p = 0.3; zone = 0.45; readonly half: number; safe = 0; strain = 0; readonly need: number;
  private vp = 0; private spin = 0; private grab = false; private pa = 0; private notch = 0; private seed: number; private jump = 0; private jumpT = 5; private off = 0; private steam: { x: number; y: number; r: number; a: number; vx: number; vy: number }[] = []; private puff: HTMLCanvasElement | null = null; private cracked = 0;

  constructor(c: Game['c']) { super(c); const l = c.level; this.seconds = byLevel(l, [32, 34, 36, 38, 40]); this.half = byLevel(l, [0.135, 0.122, 0.114, 0.108, 0.102]) * (c.relaxed ? 1.6 : 1); this.need = Math.min(byLevel(l, [10, 12, 13.5, 14.5, 15.5]), this.budget(this.seconds) * 0.43); this.seed = c.rnd() * 50; }
  get ok(): boolean { return Math.abs(this.p - this.zone) <= this.half; }

  update(dt: number, inp: Inp): void {
    const c = this.c, l = c.level, r = c.relaxed ? 0.5 : 1;
    // the zone wanders. On hard levels it also jumps, one second after a knock in the pipe.
    if (l >= 3) { this.jumpT -= dt * c.warm; if (this.jumpT < 1 && this.every('knock', 3)) { c.sfx('metal_bang', { vol: 0.4 }); c.kick(0.2); } if (this.jumpT <= 0) { this.jumpT = byLevel(l, [9, 9, 7.5, 6, 5]) * (0.8 + c.rnd() * 0.5); this.jump = (c.rnd() - 0.5) * byLevel(l, [0, 0, 0.2, 0.23, 0.26]) * r; } }
    this.off += (this.jump - this.off) * ease(dt, 1.8);
    const goal = clamp(0.5 + wob(c.t * byLevel(l, [0.26, 0.31, 0.35, 0.375, 0.4]) * lerp(1, r, 0.6), this.seed) * 0.3 + this.off, 0.14, 0.86); this.zone += (goal - this.zone) * ease(dt, 1.2 * (0.3 + c.warm));
    // the wheel
    const before = this.v, ax = inp.axis('left', 'right');
    if (inp.pressed) { this.grab = Math.hypot(inp.x - VX, inp.y - VY) < VR * 1.4; this.pa = Math.atan2(inp.y - VY, inp.x - VX); if (this.grab) c.sfx('valve', { vol: 0.25 }); } if (!inp.down) this.grab = false;
    if (this.grab) { const a = Math.atan2(inp.y - VY, inp.x - VX); let d = a - this.pa; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; this.pa = a; if (Math.hypot(inp.x - VX, inp.y - VY) > 22) this.v = clamp(this.v + d / 9.5); this.spin = 0; }
    else { this.spin = ax ? clamp(this.spin + ax * dt * 1.9, -0.5, 0.5) : this.spin * Math.exp(-dt * 11); if (ax && Math.sign(this.spin) !== ax) this.spin *= Math.exp(-dt * 16); this.v = clamp(this.v + this.spin * dt); }
    if (inp.wheel) this.v = clamp(this.v + Math.sign(inp.wheel) * 0.018);
    this.notch += Math.abs(this.v - before); if (this.notch > 0.045) { this.notch = 0; c.sfx('valve', { vol: 0.22, rate: 0.9 + this.v * 0.4 }); }
    // the pressure follows late and shakes
    const push = this.v + wob(c.t * 0.8, this.seed + 9) * byLevel(l, [0.03, 0.042, 0.052, 0.06, 0.068]) * c.warm * r;
    this.vp += ((push - this.p) * byLevel(l, [20, 18, 16.5, 15.5, 14.5]) - this.vp * 6) * dt; this.p = clamp(this.p + this.vp * dt, -0.02, 1.02);
    if (this.ok) { this.safe += dt; this.strain = Math.max(0, this.strain - dt * 0.09); if (this.every('ok', 1)) c.sfx('ui_tick', { vol: 0.3, rate: 0.9 + (this.safe / this.need) * 0.4 }); }
    else { const far = Math.abs(this.p - this.zone) - this.half; this.strain += dt * c.warm * r * byLevel(l, [0.07, 0.08, 0.082, 0.084, 0.086]) * (0.7 + far * 3.6); if (this.every('hiss', 0.9)) c.sfx('pump', { vol: 0.25 + this.strain * 0.4 }); if (c.warm > 0) this.blow(dt, far); }
    if (this.strain > 0.7 && !this.cracked) { this.cracked = 1; c.sfx('ice_crack', { vol: 0.8 }); c.kick(0.5); }
    for (const s of this.steam) { s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 60; s.a -= dt * 0.75; } this.steam = this.steam.filter((s) => s.a > 0);
    this.danger = clamp(this.strain * 1.1); this.light = c.calm ? 1 : 1 - (this.strain > 0.6 && c.rnd() < 0.08 ? 0.35 : 0);
    if (this.safe >= this.need) { c.sfx('valve'); this.win(0.45 + 0.35 * (1 - this.strain) + 0.2 * this.spare, 'PRESSURE STEADY', 'The pipe goes quiet.'); }
    else if (this.strain >= 1) { c.kick(1); c.sfx('explosion_near', { vol: 0.5 }); c.sfx('fire_whoosh', { vol: 0.5 }); this.lose((this.safe / this.need) * 0.6, 'THE PIPE BURSTS', 'Too much pressure for too long.'); }
  }
  private blow(dt: number, far: number): void { if (this.c.rnd() < dt * (12 + far * 60) && this.steam.length < 26) this.steam.push({ x: 536 + this.c.rnd() * 18, y: 440, r: 14, a: 0.42, vx: (this.c.rnd() - 0.6) * 90, vy: -120 - this.c.rnd() * 130 }); }
  timeout(): void { this.c.sfx('pump'); this.lose((this.safe / this.need) * 0.6, 'TOO LATE', 'The pressure never settled.'); }

  paint(g: G): void {
    // pipework
    const pipe = (x1: number, y1: number, x2: number, y2: number, w: number): void => { g.lineCap = 'butt'; for (const [k, col, o] of [[1, '#171c21', 0], [0.86, '#4a545d', -1], [0.5, '#66717b', -w * 0.1], [0.16, '#97a2ab', -w * 0.2]] as const) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); g.moveTo(x1, y1 + o); g.lineTo(x2, y2 + o); g.stroke(); } };
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 22; g.shadowOffsetY = 14; pipe(40, 440, 920, 440, 74); g.restore(); pipe(40, 440, 920, 440, 74);
    for (const x of [84, 492, 560, 872]) { g.fillStyle = '#20262c'; g.fillRect(x - 16, 392, 32, 98); g.fillStyle = '#5b666f'; g.fillRect(x - 14, 392, 28, 94); g.fillStyle = 'rgba(225,233,240,.25)'; g.fillRect(x - 14, 392, 4, 94); for (const y of [402, 474]) screw(g, x, y, 7, x + y); }
    g.fillStyle = '#2a3138'; g.fillRect(GX - 24, 400, 48, 30); g.fillRect(VX - 20, 330, 40, 90); g.fillStyle = '#59646d'; g.fillRect(VX - 14, 330, 9, 90); grain(g, 30, 380, 900, 130, 0.09);
    // gauge
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 24; g.shadowOffsetY = 12; g.fillStyle = '#262c32'; disc(g, GX, GY, GR + 24); g.fill(); g.restore();
    const rim = g.createLinearGradient(GX - GR, GY - GR, GX + GR, GY + GR); rim.addColorStop(0, '#a4aeb6'); rim.addColorStop(0.4, '#59636c'); rim.addColorStop(1, '#20262b'); g.fillStyle = rim; disc(g, GX, GY, GR + 22); g.fill(); g.fillStyle = '#14181b'; disc(g, GX, GY, GR + 5); g.fill();
    g.fillStyle = '#bdb5a2'; disc(g, GX, GY, GR); g.fill(); const l = g.createRadialGradient(GX - 70, GY - 90, 20, GX, GY, GR * 1.1); l.addColorStop(0, 'rgba(255,248,230,.35)'); l.addColorStop(1, 'rgba(30,22,10,.42)'); g.fillStyle = l; disc(g, GX, GY, GR); g.fill(); grain(g, GX - GR, GY - GR, GR * 2, GR * 2, 0.08);
    const r = seeded(3); for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(96,62,28,${0.05 + r() * 0.08})`; disc(g, GX + (r() - 0.5) * GR * 1.6, GY + (r() - 0.5) * GR * 1.6, 6 + r() * 26); g.fill(); }
    text(g, 'BAR', GX, GY + 66, 22, '#2a2822', { font: COND, weight: 600, align: 'center', space: 2 });
    this.puff = sprite(64, 64, (q) => { const s = q.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, 'rgba(214,222,228,.8)'); s.addColorStop(1, 'rgba(214,222,228,0)'); q.fillStyle = s; q.fillRect(0, 0, 64, 64); }, 1);
  }
  draw(g: G): void {
    const c = this.c, quake = c.calm ? 0 : this.strain * 0.012 + (this.ok ? 0.002 : 0.007);
    // safe zone, painted on the glass
    g.lineCap = 'butt'; g.strokeStyle = 'rgba(42,40,34,.2)'; g.lineWidth = 34; g.beginPath(); g.arc(GX, GY, GR - 27, at(0), at(1)); g.stroke();
    g.strokeStyle = this.ok ? '#6f9a4e' : '#5d7548'; g.beginPath(); g.arc(GX, GY, GR - 27, at(clamp(this.zone - this.half)), at(clamp(this.zone + this.half))); g.stroke(); g.strokeStyle = '#20301a'; g.lineWidth = 3; for (const s of [-1, 1]) { const a = at(clamp(this.zone + s * this.half)); g.beginPath(); g.moveTo(GX + Math.cos(a) * (GR - 48), GY + Math.sin(a) * (GR - 48)); g.lineTo(GX + Math.cos(a) * (GR - 6), GY + Math.sin(a) * (GR - 6)); g.stroke(); }
    for (let i = 0; i <= 50; i++) { const a = at(i / 50), big = i % 5 === 0; g.strokeStyle = '#1f1e1a'; g.lineWidth = big ? 3 : 1.3; g.beginPath(); g.moveTo(GX + Math.cos(a) * (GR - (big ? 25 : 16)), GY + Math.sin(a) * (GR - (big ? 25 : 16))); g.lineTo(GX + Math.cos(a) * (GR - 6), GY + Math.sin(a) * (GR - 6)); g.stroke(); if (i % 10 === 0) text(g, String(i / 5), GX + Math.cos(a) * (GR - 64), GY + Math.sin(a) * (GR - 64), 23, '#1f1e1a', { font: MONO, align: 'center', weight: 700 }); }
    { const a = at(this.p) + wob(c.t * 30, 2) * quake * 3, nx = Math.cos(a), ny = Math.sin(a); g.lineCap = 'round'; for (const [o, col, w] of [[5, 'rgba(20,14,6,.3)', 7], [0, '#14130f', 7]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(GX - nx * 42 + o, GY - ny * 42 + o); g.lineTo(GX + nx * (GR - 26) + o, GY + ny * (GR - 26) + o); g.stroke(); } g.fillStyle = '#23211c'; disc(g, GX, GY, 17); g.fill(); g.fillStyle = '#7b8288'; disc(g, GX - 2, GY - 2, 8); g.fill(); g.lineCap = 'butt'; }
    if (this.strain > 0.45) { // the glass gives way
      const n = this.strain > 0.7 ? 7 : 3, r = seeded(12); g.save(); disc(g, GX, GY, GR); g.clip(); g.strokeStyle = 'rgba(250,248,240,.7)'; g.lineWidth = 1.5; for (let i = 0; i < n; i++) { let x = GX + 96, y = GY - 118; const a = 1.2 + i * 0.86; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += Math.cos(a + (r() - 0.5) * 0.9) * 32; y += Math.sin(a + (r() - 0.5) * 0.9) * 32; g.lineTo(x, y); } g.stroke(); } g.restore();
    }
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 12; g.beginPath(); g.arc(GX, GY, GR - 14, -2.75, -1.95); g.stroke();
    // hand wheel
    g.save(); g.translate(VX, VY); g.save(); g.translate(8, 16); g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = 32; disc(g, 0, 0, VR - 14); g.stroke(); g.restore(); g.rotate(this.v * 9.5);
    g.lineCap = 'butt'; for (let i = 0; i < 5; i++) { g.save(); g.rotate((i / 5) * Math.PI * 2); g.fillStyle = '#1b2025'; g.beginPath(); g.moveTo(-15, 0); g.lineTo(-10, -VR + 16); g.lineTo(10, -VR + 16); g.lineTo(15, 0); g.fill(); g.fillStyle = i ? '#4d5862' : '#7b5a34'; g.beginPath(); g.moveTo(-11, 0); g.lineTo(-7, -VR + 16); g.lineTo(7, -VR + 16); g.lineTo(11, 0); g.fill(); g.restore(); }
    for (const [w, col] of [[34, '#171b1f'], [28, '#46515a'], [16, '#59656f']] as const) { g.strokeStyle = col; g.lineWidth = w; disc(g, 0, 0, VR - 14); g.stroke(); }
    g.strokeStyle = 'rgba(16,20,24,.55)'; g.lineWidth = 3; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * (VR - 27), Math.sin(a) * (VR - 27)); g.lineTo(Math.cos(a) * (VR - 1), Math.sin(a) * (VR - 1)); g.stroke(); } g.restore();
    g.strokeStyle = 'rgba(225,234,242,.3)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(VX, VY, VR - 9, -2.9, -1.7); g.stroke(); g.lineCap = 'butt'; g.fillStyle = '#20262c'; disc(g, VX, VY, 32); g.fill(); g.fillStyle = '#6b767f'; disc(g, VX - 2, VY - 2, 24); g.fill(); g.fillStyle = '#2f373e'; disc(g, VX, VY, 11); g.fill();
    text(g, 'LESS', VX - 118, 84, 20, C.bone, { font: COND, weight: 600, align: 'center', space: 1.5 }); text(g, 'MORE', VX + 118, 84, 20, C.bone, { font: COND, weight: 600, align: 'center', space: 1.5 });
    if (this.puff) for (const s of this.steam) { g.globalAlpha = s.a; g.drawImage(this.puff, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2); } g.globalAlpha = 1;
    g.fillStyle = 'rgba(9,12,15,.86)'; g.fillRect(120, 456, 340, 56); g.fillRect(588, 456, 260, 56); meter(g, 'TIME IN THE GREEN', 136, 490, 308, this.safe / this.need, '#a5c186'); meter(g, 'PIPE STRAIN', 604, 490, 228, this.strain, this.strain > 0.6 ? C.red : C.amber);
    const word = this.ok ? '' : this.p < this.zone ? 'TOO LOW' : 'TOO HIGH'; if (word && c.warm > 0) tag(g, word, GX - 62, GY + 98, 124, 34, { font: COND, weight: 600, size: 22, bg: '#171b1f', fg: '#f0a598' });
    if (c.t < 4.5) { g.globalAlpha = c.calm ? 1 : 0.55 + Math.sin(c.t * 5) * 0.45; turnArrow(g, VX, VY, VR + 18, -1.05, -0.35, C.amber, 4); turnArrow(g, VX, VY, VR + 18, -2.1, -2.8, C.amber, 4); g.globalAlpha = 1; }
  }
}
