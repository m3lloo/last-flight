// radio: find the frequency, set the gain, stay on the drifting signal until the whole message has come through.
import { arrow, box, C, COND, disc, G, knob, MONO, plate, recess, screw, tag, text, turnArrow } from './art';
import { byLevel, clamp, ease, Game, Inp, lerp, wob, type KeyHint } from './kit';

const LO = 118, HI = 136.975, NOISE = '#%/*+=?:;-<>';
const TAPE = { x: 262, y: 344, w: 436, h: 78, per: 54 }, GAIN = { x: 158, y: 418, r: 62 }, TUNE = { x: 802, y: 410, r: 78 };
const bell = (d: number, s: number): number => Math.exp(-((d / s) ** 2) / 2);

export class Radio extends Game {
  readonly seconds: number;
  readonly how = 'Find the voice in the static. Tune first, then set the gain, and stay on it.';
  readonly keys: readonly KeyHint[] = [[['←', '→'], 'tune'], [['↑', '↓'], 'gain']];
  readonly hand = 'Turn the knobs, or drag the scale';
  f: number; gain = 0.5; target: number; best: number; clarity = 0; got = 0; readonly msg: string;
  private home: number; private sigma: number; private sigmaG: number; private decoys: number[]; private need: number; private bump = 7; private bumpV = 0;
  private grab: 'tune' | 'gain' | 'tape' | null = null; private px = 0; private pa = 0; private hold = 0; private needle = 0; private moved = 0; private lines: string[]; private size: number; private flick = 0; private trace: number[] = Array(64).fill(0);

  constructor(c: Game['c']) {
    super(c); const l = c.level, k = c.relaxed ? 1.7 : 1;
    this.seconds = byLevel(l, [50, 48, 48, 50, 54]);
    this.sigma = byLevel(l, [0.44, 0.36, 0.3, 0.26, 0.23]) * k; this.sigmaG = byLevel(l, [0.3, 0.22, 0.17, 0.145, 0.12]) * k; this.need = Math.min(byLevel(l, [7, 8.5, 9.5, 10.5, 11]), this.budget(this.seconds) * 0.28);
    this.f = 126 + c.rnd() * 3; const far = byLevel(l, [3, 4, 5, 6.5, 7.5]), side = c.rnd() < 0.5 ? -1 : 1;
    this.target = this.home = Math.round(clamp(this.f + side * (far + c.rnd() * 1.2), LO + 0.8, HI - 0.8) * 40) / 40;
    this.best = c.rnd() < 0.5 ? 0.16 + c.rnd() * 0.14 : 0.72 + c.rnd() * 0.16;
    this.decoys = l < 3 ? [] : [this.f - side * (2 + c.rnd()), ...(l >= 5 ? [this.f + side * 3] : [])];
    this.msg = (c.task.message ?? 'Is anyone on this frequency? Please answer. We are still here.').replace(/\s+/g, ' ').trim();
    this.size = this.msg.length > 190 ? 19 : this.msg.length > 120 ? 22 : 25; const cols = Math.floor(772 / (this.size * 0.602)); this.lines = [];
    for (const w of this.msg.split(' ')) { const last = this.lines.length - 1; if (last >= 0 && this.lines[last].length + w.length + 1 <= cols) this.lines[last] += ' ' + w; else this.lines.push(w); }
  }
  private get near(): number { return bell(this.f - this.target, Math.max(1.5, this.sigma * 5)); }
  private get decoy(): number { return Math.max(0, ...this.decoys.map((d) => bell(this.f - d, 0.3))); }

  private turn(df: number, dg: number): void {
    if (df) { const a = this.f; this.f = clamp(this.f + df, LO, HI); this.moved += Math.abs(this.f - a); if (this.moved > 0.1) { this.moved = 0; if (this.every('tick', 0.035)) this.c.sfx('ui_tick', { vol: 0.35, rate: 0.9 + this.near * 0.5 }); } }
    if (dg) { const a = this.gain; this.gain = clamp(this.gain + dg); if (Math.floor(a * 20) !== Math.floor(this.gain * 20)) this.c.sfx('ui_tick', { vol: 0.35, rate: 0.7 }); }
  }
  update(dt: number, inp: Inp): void {
    const c = this.c, l = c.level;
    // the signal wanders, and the aircraft shakes your hand off it
    const drift = byLevel(l, [0, 0.12, 0.24, 0.34, 0.44]) * (c.relaxed ? 0.4 : 1) * c.warm;
    this.target = this.home + wob(c.t * 0.42, 4) * drift;
    if (l >= 3) { this.bump -= dt * c.warm; if (this.bump <= 0) { this.bump = 6.5 + c.rnd() * 4; this.bumpV = (c.rnd() < 0.5 ? -1 : 1) * byLevel(l, [0, 0, 0.9, 1.3, 1.6]) * (c.relaxed ? 0.4 : 1); c.sfx('static_burst', { vol: 0.5 }); c.kick(0.35); } }
    if (Math.abs(this.bumpV) > 0.01) { this.f = clamp(this.f + this.bumpV * dt * 3.2, LO, HI); this.bumpV *= Math.exp(-dt * 7); }

    const df = inp.axis('left', 'right'), dg = inp.axis('down', 'up');
    this.hold = df ? this.hold + dt : 0;
    if (df && (inp.hit('left') || inp.hit('right'))) this.turn(df * 0.05, 0); else if (df && this.hold > 0.16) this.turn(df * dt * (0.35 + Math.min(4.2, (this.hold - 0.16) ** 1.5 * 3.4)), 0);
    if (dg) this.turn(0, dg * dt * 0.42);
    if (inp.pressed) {
      const dT = Math.hypot(inp.x - TUNE.x, inp.y - TUNE.y), dG = Math.hypot(inp.x - GAIN.x, inp.y - GAIN.y);
      this.grab = dT < TUNE.r * 1.35 ? 'tune' : dG < GAIN.r * 1.45 ? 'gain' : inp.x > TAPE.x - 10 && inp.x < TAPE.x + TAPE.w + 10 && inp.y > TAPE.y - 20 ? 'tape' : null;
      this.px = inp.x; const o = this.grab === 'gain' ? GAIN : TUNE; this.pa = Math.atan2(inp.y - o.y, inp.x - o.x); if (this.grab) c.sfx('radio_click', { vol: 0.35 });
    }
    if (!inp.down) this.grab = null;
    if (this.grab === 'tape') { this.turn(-(inp.x - this.px) / TAPE.per, 0); this.px = inp.x; }
    else if (this.grab) {
      const o = this.grab === 'gain' ? GAIN : TUNE, a = Math.atan2(inp.y - o.y, inp.x - o.x); let d = a - this.pa; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; this.pa = a;
      if (Math.hypot(inp.x - o.x, inp.y - o.y) > 14) { if (this.grab === 'tune') this.turn(d * 0.5, 0); else this.turn(0, d / 4.7); }
    }
    if (inp.wheel) { const s = -Math.sign(inp.wheel); if (Math.hypot(inp.x - GAIN.x, inp.y - GAIN.y) < GAIN.r * 1.6) this.turn(0, s * 0.035); else this.turn(s * 0.05, 0); }

    const onF = bell(this.f - this.target, this.sigma), onG = bell(this.gain - this.best, this.sigmaG);
    this.clarity += (onF * (0.42 + 0.58 * onG) - this.clarity) * ease(dt, 9);
    this.needle += (clamp(Math.max(0.34 * this.near, 0.4 * this.decoy, this.clarity) + wob(c.t * 7, 9) * 0.025) - this.needle) * ease(dt, 7);
    c.tune(clamp(this.clarity * 0.92 + this.near * 0.08));
    if (this.decoy > 0.6 && this.clarity < 0.4 && this.every('morse', 1.6)) c.sfx('morse', { vol: 0.3 });
    const before = Math.floor(this.got * this.msg.length);
    if (this.clarity > 0.52) this.got += (dt * lerp(0.3, 1, (this.clarity - 0.52) / 0.42)) / this.need;
    else if (l >= 4 && !c.relaxed && this.clarity < 0.25 && this.got > 0) this.got = Math.max(0, this.got - dt * 0.012);
    if (Math.floor(this.got * this.msg.length) > before && this.every('type', 0.05)) c.sfx('ui_type', { vol: 0.3, rate: 0.9 + this.clarity * 0.2 });
    if (this.clarity > 0.6 && this.every('voice', 2.7)) c.sfx('radio_voice', { vol: 0.2 + this.clarity * 0.35 });
    this.danger = c.limit ? clamp(0.75 - this.spare * 1.3 + (this.got < 0.4 ? 0.1 : 0)) : 0;
    this.light = c.calm ? 1 : 1 - (this.bumpV ? Math.min(0.4, Math.abs(this.bumpV) * 0.4) : 0);
    this.flick += dt; if (this.flick > 0.05) { this.flick = 0; for (let i = 0; i < 64; i++) this.trace[i] = Math.random() * 2 - 1; }
    if (this.got >= 1) { this.got = 1; c.sfx('radio_click'); this.win(0.45 + 0.55 * this.spare, 'MESSAGE RECEIVED', 'You heard every word.'); }
  }
  timeout(): void { this.c.sfx('static_burst'); this.lose(this.got * 0.6, 'SIGNAL LOST', this.got > 0.5 ? 'You heard only part of it.' : 'Only static is left.'); }

  paint(g: G): void {
    plate(g, 30, 8, 900, 504, 8, '#2c333a', 21);
    for (const [x, y, a] of [[54, 32, 0.7], [906, 32, 2.2], [54, 488, 1.4], [906, 488, 0.2]] as const) { g.fillStyle = '#12161a'; disc(g, x, y, 14); g.fill(); screw(g, x, y, 10, a); }
    text(g, 'VHF COMM 2', 480, 28, 18, C.bone, { font: COND, weight: 600, space: 2, align: 'center' });
    recess(g, 84, 46, 316, 104, 5, '#130d06'); recess(g, 418, 46, 246, 104, 5, '#0c1217');
    recess(g, 682, 46, 194, 104, 5, '#c9c1ae');
    recess(g, 84, 168, 792, 142, 5, '#0b0f12');
    recess(g, TAPE.x, TAPE.y, TAPE.w, TAPE.h, 4, '#c9c1ae');
    text(g, 'MHz', 388, 132, 15, C.amberDim, { font: COND, weight: 600, align: 'right', space: 1 });
    text(g, 'GAIN', GAIN.x, GAIN.y - GAIN.r - 21, 20, C.bone, { font: COND, weight: 600, space: 2, align: 'center' });
    text(g, 'TUNE', TUNE.x, TUNE.y - TUNE.r - 8, 20, C.bone, { font: COND, weight: 600, space: 2, align: 'center' });
    for (let i = 0; i <= 10; i++) { const a = -2.35 + i * 0.47; g.strokeStyle = 'rgba(217,211,197,.65)'; g.lineWidth = i % 5 ? 1.4 : 2.6; g.beginPath(); g.moveTo(GAIN.x + Math.sin(a) * (GAIN.r + 5), GAIN.y - Math.cos(a) * (GAIN.r + 5)); g.lineTo(GAIN.x + Math.sin(a) * (GAIN.r + 13), GAIN.y - Math.cos(a) * (GAIN.r + 13)); g.stroke(); }
    // signal meter face
    for (let i = 0; i <= 10; i++) { const a = -0.82 + i * 0.164, r1 = 88, r2 = i % 5 ? 95 : 101; g.strokeStyle = '#2a2a28'; g.lineWidth = i % 5 ? 1.2 : 2.2; g.beginPath(); g.moveTo(779 + Math.sin(a) * r1, 156 - Math.cos(a) * r1); g.lineTo(779 + Math.sin(a) * r2, 156 - Math.cos(a) * r2); g.stroke(); }
    text(g, 'SIGNAL', 779, 112, 15, '#2a2a28', { font: COND, weight: 600, align: 'center', space: 1.5 });
    text(g, 'Drag the scale to tune', TAPE.x + TAPE.w / 2, TAPE.y + TAPE.h + 24, 15, '#a7b0b8', { align: 'center' });
  }
  draw(g: G): void {
    const c = this.c, calm = c.calm, cl = this.clarity;
    text(g, '888.888', 242, 98, 62, 'rgba(219,162,74,.07)', { font: MONO, weight: 700, align: 'center' });
    text(g, (Math.round(this.f * 40) / 40).toFixed(3), 242, 98, 62, C.amber, { font: MONO, weight: 700, align: 'center' });
    // trace: noise turns into a clean wave
    g.save(); box(g, 422, 50, 238, 96); g.clip(); g.strokeStyle = 'rgba(127,154,178,.16)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 6; i++) { g.moveTo(418 + i * 41, 46); g.lineTo(418 + i * 41, 150); } g.moveTo(418, 98); g.lineTo(664, 98); g.stroke();
    g.strokeStyle = cl > 0.52 ? C.white : '#8ea6ba'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < 64; i++) { const x = 424 + i * 3.75, wave = Math.sin(i * 0.42 + c.t * (calm ? 2 : 9)) * (0.6 + 0.4 * Math.sin(i * 0.11 + c.t * 3)); g.lineTo(x, 98 + (this.trace[i] * (1 - cl) * 34 + wave * cl * 36)); } g.stroke(); g.restore();
    // needle
    { const a = -0.82 + clamp(this.needle) * 1.64; g.save(); box(g, 684, 48, 190, 100); g.clip(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(782, 160); g.lineTo(782 + Math.sin(a) * 94, 160 - Math.cos(a) * 94); g.stroke(); g.strokeStyle = '#1a1a18'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(779, 156); g.lineTo(779 + Math.sin(a) * 94, 156 - Math.cos(a) * 94); g.stroke(); g.fillStyle = '#1a1a18'; disc(g, 779, 152, 11); g.fill(); g.restore(); }
    // message, letter by letter
    const lh = this.size * 1.34, y0 = 239 - ((this.lines.length - 1) * lh) / 2, shown = this.got * this.msg.length; let n = 0;
    g.font = `400 ${this.size}px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const cw = g.measureText('M').width;
    this.lines.forEach((line, li) => {
      const y = y0 + li * lh, clear = line.slice(0, clamp(Math.floor(shown) - n, 0, line.length)); g.fillStyle = C.bone; g.fillText(clear, 98, y);
      for (let i = clear.length; i < line.length; i++) { const d = n + i - shown; if (line[i] === ' ') continue; const seen = d < 10 ? clamp(cl * 1.2 - 0.25) * (1 - d / 10) : 0; g.globalAlpha = 0.16 + seen * 0.5; g.fillStyle = seen > 0.1 ? C.amber : '#7c8a96'; g.fillText(NOISE[Math.floor((calm ? n + i : n * 3 + i * 7 + this.trace[(i + li) % 64] * 9 + 40)) % NOISE.length], 98 + i * cw, y); }
      g.globalAlpha = 1; n += line.length + 1;
    });
    if (this.got === 0) tag(g, this.decoy > 0.5 && cl < 0.4 ? 'ONLY A CARRIER. KEEP SEARCHING' : cl > 0.36 ? 'VOICE FOUND. SET THE GAIN' : this.near > 0.45 ? 'SOMETHING IS CLOSE' : 'NO SIGNAL', 330, 294, 300, 30, { size: 15, bg: '#1b2127' });
    else if (cl < 0.52) tag(g, 'LOSING IT', 410, 294, 140, 30, { size: 15, bg: '#1b2127', fg: '#f0a598' });
    // tape scale
    g.save(); box(g, TAPE.x + 5, TAPE.y + 5, TAPE.w - 8, TAPE.h - 8); g.clip(); const mid = TAPE.x + TAPE.w / 2;
    for (let q = Math.ceil((this.f - 4.4) * 5); q <= (this.f + 4.4) * 5; q++) { const m = q / 5; if (m < LO - 0.01 || m > HI + 0.05) continue; const x = mid + (m - this.f) * TAPE.per, big = q % 5 === 0; g.fillStyle = '#23241f'; g.fillRect(x - (big ? 1.2 : 0.6), TAPE.y + 5, big ? 2.4 : 1.2, big ? 27 : 14); if (big) text(g, String(Math.round(m)), x, TAPE.y + 53, 23, '#23241f', { font: MONO, align: 'center' }); }
    g.fillStyle = C.red; g.fillRect(mid - 1.5, TAPE.y, 3, TAPE.h); g.restore();
    knob(g, GAIN.x, GAIN.y, GAIN.r, -2.35 + this.gain * 4.7); knob(g, TUNE.x, TUNE.y, TUNE.r, ((this.f - LO) * 2) % (Math.PI * 2));
    if (c.t < 5 && this.got === 0) { const p = calm ? 1 : 0.55 + Math.sin(c.t * 5) * 0.45; g.globalAlpha = p; arrow(g, mid + 26, TAPE.y - 13, mid + 106, TAPE.y - 13, C.amber); arrow(g, mid - 26, TAPE.y - 13, mid - 106, TAPE.y - 13, C.amber); turnArrow(g, TUNE.x, TUNE.y, TUNE.r + 13, -2.5, -0.9, C.amber); g.globalAlpha = 1; }
    else if (cl > 0.3 && cl < 0.62 && Math.abs(this.f - this.target) < this.sigma * 0.8) { g.globalAlpha = 0.9; turnArrow(g, GAIN.x, GAIN.y, GAIN.r + 21, -2.2, -0.95, C.amber); g.globalAlpha = 1; }
  }
}
