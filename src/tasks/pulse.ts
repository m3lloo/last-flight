// pulse: CPR. Push at 100 to 120 a minute and keep the blood moving.
import { arrow, box, C, COND, disc, G, grain, hand, LATEX, MONO, meter, plate, recess, screw, tag, text } from './art';
import { byLevel, clamp, ease, Game, Inp, lerp, seeded, type KeyHint } from './kit';

export class Pulse extends Game {
  readonly seconds: number;
  readonly how = 'Push again and again with a steady beat. Keep the needle between 100 and 120.';
  readonly keys: readonly KeyHint[] = [[['Space'], 'push']];
  readonly hand = 'Click or tap to push';
  /** Compressions per minute right now, null before two pushes. */ rate: number | null = null; flow = 0.55; good = 0; readonly need: number;
  private lastPush = -9; private gaps: number[] = []; private press = 0; private shown = 60; private marks: { t: number; ok: boolean }[] = []; private word = ''; private wordT = 0; private count = 0; private beat = 0;

  constructor(c: Game['c']) { super(c); const l = c.level; this.seconds = byLevel(l, [32, 30, 30, 32, 34]); this.need = Math.min(byLevel(l, [24, 30, 36, 42, 48]), Math.floor(this.budget(this.seconds) * byLevel(l, [0.8, 1, 1.18, 1.3, 1.4]))); }
  get zone(): [number, number] { const e = byLevel(this.c.level, [9, 5, 2, 0, -1.5]) * (this.c.relaxed ? 2.2 : 1); return [100 - e, 120 + e]; }

  update(dt: number, inp: Inp): void {
    const c = this.c, [lo, hi] = this.zone, r = c.relaxed ? 0.45 : 1; this.press = Math.max(0, this.press - dt * 5.5); this.wordT = Math.max(0, this.wordT - dt);
    if (inp.pressed || inp.hit('go')) {
      const gap = c.t - this.lastPush; if (gap < 0.12) return; this.lastPush = c.t; this.press = 1; this.count++; c.sfx('body_fall', { vol: 0.35, rate: 1.7 }); c.kick(0.1);
      if (gap < 1.5) {
        this.gaps.push(gap); if (this.gaps.length > 3) this.gaps.shift(); this.rate = 60 / (this.gaps.reduce((a, b) => a + b, 0) / this.gaps.length);
        const ok = this.rate >= lo && this.rate <= hi; this.marks.push({ t: c.t, ok });
        if (this.gaps.length >= 2) {
          if (ok) { this.good++; this.flow = clamp(this.flow + 0.03); this.word = 'GOOD'; } else { this.flow = clamp(this.flow - byLevel(c.level, [0.03, 0.045, 0.055, 0.065, 0.075]) * r * clamp(0.6 + Math.max(lo - this.rate, this.rate - hi) / 22, 0.6, 1.6)); this.word = this.rate < lo ? 'FASTER' : 'SLOWER'; }
          this.wordT = 0.9; if (!ok && this.every('off', 1.2)) c.sfx('beep_error', { vol: 0.25 });
          if (ok && this.good % 8 === 0) c.sfx('monitor_beep', { vol: 0.5 });
        }
      } else { this.gaps = []; this.rate = null; this.marks.push({ t: c.t, ok: false }); }
    }
    if (this.marks.length > 40) this.marks.shift();
    // no push, no blood
    const idle = c.t - Math.max(this.lastPush, 0); if (c.warm > 0 && idle > 0.85) { this.flow = clamp(this.flow - dt * byLevel(c.level, [0.09, 0.12, 0.14, 0.16, 0.18]) * r); if (this.lastPush > 0) { this.word = 'DO NOT STOP'; this.wordT = 0.3; } }
    // the monitor gives the beat, but only at first
    this.beat -= dt; if (this.beat <= 0) { this.beat = 60 / 110; const v = c.relaxed ? 0.5 : byLevel(c.level, [0.5, 0.5, c.t < 12 ? 0.45 : 0, c.t < 8 ? 0.4 : 0, c.t < 5 ? 0.4 : 0]); if (v) c.sfx('ui_tick', { vol: v }); }
    this.shown += ((idle > 1.5 ? 60 : this.rate ?? 60) - this.shown) * ease(dt, 8);
    this.danger = clamp(1 - this.flow * 1.25); this.light = c.calm ? 1 : 0.95 + (c.rnd() < 0.02 ? -0.25 : 0);
    if (this.good >= this.need) { c.sfx('gasp'); c.sfx('monitor_beep'); this.win(0.4 + 0.3 * this.flow + 0.3 * clamp(this.need / Math.max(this.need, this.count - 3)), 'A HEARTBEAT', 'It is weak, but it is there.'); }
    else if (this.flow <= 0) { c.sfx('flatline'); this.lose((this.good / this.need) * 0.6, 'NO PULSE', 'The blood stopped for too long.'); }
  }
  timeout(): void { this.c.sfx('flatline'); this.lose((this.good / this.need) * 0.6, 'NO PULSE', 'You did all you could. It was not enough.'); }

  paint(g: G): void {
    // chest in an open work shirt, seen from above
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.fillStyle = '#3a4754'; box(g, 24, 8, 560, 504, 20); g.fill(); g.restore();
    g.save(); box(g, 24, 8, 560, 504, 20); g.clip(); const r = seeded(9);
    g.fillStyle = '#8f7866'; g.beginPath(); g.moveTo(216, 0); g.bezierCurveTo(232, 80, 176, 118, 184, 240); g.bezierCurveTo(190, 360, 226, 430, 236, 520); g.lineTo(372, 520); g.bezierCurveTo(382, 430, 420, 360, 426, 240); g.bezierCurveTo(432, 118, 376, 80, 392, 0); g.fill();
    g.strokeStyle = 'rgba(52,36,28,.35)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(304, 96); g.lineTo(304, 330); g.moveTo(236, 78); g.quadraticCurveTo(270, 96, 298, 90); g.moveTo(372, 78); g.quadraticCurveTo(338, 96, 310, 90); g.stroke();
    g.lineWidth = 6; g.strokeStyle = 'rgba(52,36,28,.18)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(198 - i, 178 + i * 44); g.quadraticCurveTo(250, 172 + i * 46, 292, 200 + i * 40); g.moveTo(410 + i, 178 + i * 44); g.quadraticCurveTo(358, 172 + i * 46, 316, 200 + i * 40); g.stroke(); }
    for (let i = 0; i < 22; i++) { const s = r() > 0.5 ? 1 : -1, x = 304 + s * (150 + r() * 130); g.strokeStyle = r() > 0.5 ? 'rgba(10,14,18,.34)' : 'rgba(180,200,215,.13)'; g.lineWidth = 5 + r() * 14; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 60 * s, 180, x - r() * 70 * s, 320, x + r() * 50 * s, 520); g.stroke(); }
    g.strokeStyle = '#1f2830'; g.lineWidth = 9; g.beginPath(); g.moveTo(216, 0); g.bezierCurveTo(232, 80, 176, 118, 184, 240); g.bezierCurveTo(190, 360, 226, 430, 236, 520); g.moveTo(392, 0); g.bezierCurveTo(376, 80, 432, 118, 426, 240); g.bezierCurveTo(420, 360, 382, 430, 372, 520); g.stroke();
    g.fillStyle = '#c4bda9'; for (let i = 0; i < 4; i++) { disc(g, 446 - i * 7, 180 + i * 88, 6); g.fill(); }
    const l = g.createRadialGradient(290, 190, 60, 304, 240, 430); l.addColorStop(0, 'rgba(255,224,176,.2)'); l.addColorStop(1, 'rgba(0,0,0,.62)'); g.fillStyle = l; g.fillRect(24, 8, 560, 504); g.lineCap = 'butt'; g.restore(); grain(g, 24, 8, 560, 504, 0.08);
    // the monitor beside the patient
    plate(g, 612, 8, 324, 504, 14, '#39434c', 61); for (const [x, y] of [[632, 28], [916, 28], [632, 492], [916, 492]] as const) screw(g, x, y, 6, x);
    recess(g, 634, 48, 280, 214, 6, '#0b1014'); recess(g, 634, 284, 280, 84, 6, '#0b1014');
    text(g, 'PUSHES A MINUTE', 774, 70, 18, '#a7b4bf', { font: COND, weight: 600, align: 'center', space: 1.5 });
  }
  draw(g: G): void {
    const c = this.c, p = this.press, [lo, hi] = this.zone;
    g.save(); box(g, 24, 8, 560, 504, 20); g.clip();
    g.globalAlpha = 0.18 + p * 0.38; g.fillStyle = '#1c120c'; g.beginPath(); g.ellipse(304, 262, 104 + p * 16, 82 + p * 12, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    const tire = c.calm ? 0 : clamp(this.count / 60) * 3 * Math.sin(c.t * 31), s = 1.34 - p * 0.13;
    g.save(); g.translate(292 + tire, 372 - p * 8); g.scale(-s, s); g.rotate(-0.5); hand(g, LATEX, { spread: 1.1, arm: 300 }); g.restore();
    g.save(); g.translate(318 + tire, 362 - p * 8); g.scale(s, s); g.rotate(-0.34); hand(g, LATEX, { spread: 0.8, curl: 0.12, arm: 300 }); g.restore(); g.restore();
    // rate dial
    const X = 774, Y = 226, R = 122, at = (v: number): number => lerp(-2.62, -0.52, clamp((v - 60) / 100)); g.lineCap = 'butt';
    g.strokeStyle = '#2a343d'; g.lineWidth = 24; g.beginPath(); g.arc(X, Y, R, at(60), at(160)); g.stroke(); g.strokeStyle = '#c3d0da'; g.beginPath(); g.arc(X, Y, R, at(lo), at(hi)); g.stroke();
    for (let v = 60; v <= 160; v += 20) { const a = at(v); text(g, String(v), X + Math.cos(a) * (R - 31), Y + Math.sin(a) * (R - 31), 16, v === 100 || v === 120 ? C.white : '#8494a1', { font: MONO, align: 'center' }); }
    { const a = at(this.shown); g.strokeStyle = C.amber; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(X + Math.cos(a) * 16, Y + Math.sin(a) * 16); g.lineTo(X + Math.cos(a) * (R + 13), Y + Math.sin(a) * (R + 13)); g.stroke(); g.lineCap = 'butt'; g.fillStyle = C.amber; disc(g, X, Y, 9); g.fill(); }
    // strip: even spaces mean an even beat
    g.save(); box(g, 638, 288, 272, 76, 4); g.clip(); const sp = 60, y = 330; g.strokeStyle = 'rgba(195,208,218,.2)'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 10; k++) { const x = 906 - (((c.calm ? 0 : c.t * sp) % (sp * 0.545)) + k * sp * 0.545); g.moveTo(x, 288); g.lineTo(x, 364); } g.stroke();
    g.strokeStyle = '#8ea6ba'; g.lineWidth = 2; g.beginPath(); g.moveTo(638, y); g.lineTo(910, y); g.stroke();
    for (const m of this.marks) { const x = 906 - (c.t - m.t) * sp; if (x < 630) continue; g.strokeStyle = m.ok ? C.white : C.red; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x - 2, y - 31); g.lineTo(x + 3, y + 17); g.lineTo(x + 7, y); g.stroke(); } g.restore();
    const word = this.wordT > 0 ? this.word : this.count === 0 ? 'START PUSHING' : ''; if (word) tag(g, word, 644, 380, 260, 38, { font: COND, weight: 600, size: 26, bg: '#12171c', fg: word === 'GOOD' ? C.white : word === 'START PUSHING' ? C.amber : '#f0a598' });
    meter(g, 'BLOOD TO THE BRAIN', 644, 452, 260, this.flow, this.flow < 0.3 ? C.red : '#c3d0da');
    text(g, `${Math.max(0, this.need - this.good)} good pushes to go`, 774, 484, 15.5, C.bone, { align: 'center' });
    if (this.count === 0) { const q = c.calm ? 0 : Math.abs(Math.sin(c.t * 5.76)) * 16; arrow(g, 300, 64 + q, 300, 122 + q, C.amber, 6); }
  }
}
