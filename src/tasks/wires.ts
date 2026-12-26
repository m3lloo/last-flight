// wires: plug each loose wire into the terminal with the same code. The bus bar between them is live every few seconds.
import { box, C, disc, G, MONO, plate, recess, screw, select, tag, text, COND, scratches } from './art';
import { byLevel, clamp, ease, Game, Inp, lerp, seeded, shuffle, wob, H, W, type KeyHint } from './kit';

const EASY = ['A12', 'C47', 'F83', 'H20', 'K65', 'M31', 'R94'], CLOSE = ['E17', 'F17', 'E71', 'F71', 'E11', 'F77', 'E77', 'F11', 'E47'];
const SYSTEMS = ['FUEL PUMP', 'CABIN LIGHT', 'RADIO 2', 'HEATER', 'NAV LIGHT', 'DOOR LOCK', 'AIR FAN', 'BEACON', 'WATER PUMP'];
const BANDS = ['#a9743a', '#5f7f99', '#8c4a3c', '#7d8450', '#b9ae97', '#6b5a7a', '#5b6a66'];
const LX = 214, RX = 742, BUS = 480, HALF = 17, TOP = 104, BOTTOM = 486;
interface Wire { code: string; color: string; y: number; x: number; ty: number; to: number }

export class Wires extends Game {
  readonly seconds: number;
  readonly how = 'Join each wire to the same code. Do not cross the middle bar while it sparks.';
  readonly keys: readonly KeyHint[] = [[['↑', '↓'], 'choose'], [['Space'], 'take, then plug in']];
  readonly hand = 'Drag a wire';
  wires: Wire[]; ends: { code: string; system: string; band: string | null; y: number; by: number }[];
  fuses: number; readonly maxFuses: number;
  held = -1; stun = 0; private sel = 0; private aim = 0; private plug = -1; private plugFrom = 0;
  /** Bus bar: safe, about to spark, sparking. */ bus: 'safe' | 'warn' | 'live' = 'safe'; private busT = 2.2; private hurt = 0; private lampOn = 0;
  private bolt: number[] = []; private boltT = 0; private pops: number[] = [];

  constructor(c: Game['c']) {
    super(c); const l = c.level, n = byLevel(l, [3, 4, 5, 6, 6]);
    this.seconds = byLevel(l, [30, 27, 32, 35, 32]);
    const codes = shuffle(l >= 3 ? CLOSE : EASY, c.rnd).slice(0, n), sys = shuffle(SYSTEMS, c.rnd), decoys = l >= 4 ? 1 : 0;
    const extra = CLOSE.filter((x) => !codes.includes(x)).slice(0, decoys), right = shuffle([...codes, ...extra], c.rnd);
    const rows = (k: number, i: number): number => { const gap = Math.min(76, 330 / Math.max(1, k - 1)); return 300 + (i - (k - 1) / 2) * gap; };
    this.wires = codes.map((code, i) => ({ code, color: BANDS[i], y: rows(n, i), x: LX, ty: rows(n, i), to: -1 }));
    this.ends = right.map((code, i) => ({ code, system: sys[i], band: l <= 2 ? BANDS[codes.indexOf(code)] : null, y: rows(right.length, i), by: -1 }));
    this.maxFuses = this.fuses = c.relaxed ? 6 : byLevel(l, [4, 3, 3, 3, 2]);
  }

  private trip(why: 'shock' | 'wrong'): void {
    this.fuses--; this.pops[this.fuses] = 1; this.stun = 0.55; this.hurt = 1; this.c.kick(why === 'shock' ? 1 : 0.5); this.c.sfx('sparks', { vol: 0.9 }); this.c.sfx(why === 'shock' ? 'gasp' : 'beep_error', { vol: 0.5 });
    if (this.held >= 0) this.held = -1; this.plug = -1;
    if (this.fuses <= 0) { this.c.sfx('power_down'); this.lose(this.count / this.wires.length * 0.6, 'BURNT OUT', 'The last breaker is gone. The panel is dead.'); }
  }
  get count(): number { return this.wires.filter((w) => w.to >= 0).length; }
  private connect(i: number, j: number): void {
    const w = this.wires[i], e = this.ends[j];
    if (e.by >= 0) { this.held = -1; return; }
    if (w.code !== e.code) { this.trip('wrong'); return; }
    w.to = j; e.by = i; w.x = RX; w.ty = e.y; this.held = -1; this.c.sfx('lock_click', { vol: 0.9 }); this.c.sfx('switch', { vol: 0.5, rate: 0.9 + this.count * 0.06 });
    if (this.count === this.wires.length) { this.c.sfx('power_up'); this.win(0.35 + 0.35 * (this.fuses / this.maxFuses) + 0.3 * this.spare, 'POWER IS BACK', 'Every wire holds.'); }
  }

  update(dt: number, inp: Inp): void {
    const c = this.c, slow = c.relaxed ? 1.7 : 1;
    // the bus bar
    this.busT -= dt * (c.warm > 0 ? 1 : 0);
    if (this.busT <= 0) {
      if (this.bus === 'safe') { this.bus = 'warn'; this.busT = byLevel(c.level, [0.7, 0.6, 0.5, 0.42, 0.36]); c.sfx('static_burst', { vol: 0.25, rate: 1.5 }); }
      else if (this.bus === 'warn') { this.bus = 'live'; this.busT = byLevel(c.level, [0.7, 0.9, 1, 1.15, 1.25]); c.sfx('sparks', { vol: 0.55 }); }
      else { this.bus = 'safe'; this.busT = byLevel(c.level, [3, 2.5, 2.1, 1.75, 1.45]) * slow * (0.8 + c.rnd() * 0.45); }
    }
    this.lampOn = this.bus === 'live' ? 1 : this.bus === 'warn' ? (Math.sin(c.t * 40) > 0 || c.calm ? 0.8 : 0.2) : 0;
    this.boltT -= dt; if (this.bus !== 'safe' && this.boltT <= 0) { this.boltT = c.calm ? 0.2 : 0.045; this.bolt = Array.from({ length: 15 }, () => (c.rnd() - 0.5) * 34); }
    this.hurt = Math.max(0, this.hurt - dt * 1.6); this.stun = Math.max(0, this.stun - dt); this.pops = this.pops.map((p) => Math.max(0, p - dt * 3));
    this.danger = clamp((1 - this.fuses / this.maxFuses) * 0.7 + this.hurt * 0.4);
    this.light = c.calm ? 1 : this.bus === 'live' ? 0.82 + c.rnd() * 0.18 : 1 - this.hurt * 0.5;
    if (this.stun > 0) return;

    const free = this.wires.map((w, i) => (w.to < 0 ? i : -1)).filter((i) => i >= 0);
    if (!free.length || this.done) return;
    // keys
    if (inp.mode === 'keys' && this.plug < 0) {
      const d = (inp.hit('down') ? 1 : 0) - (inp.hit('up') ? 1 : 0);
      if (this.held < 0) {
        if (!free.includes(this.sel)) this.sel = free[0];
        if (d) { this.sel = free[(free.indexOf(this.sel) + d + free.length) % free.length]; c.sfx('ui_move', { vol: 0.5 }); }
        if (inp.hit('go')) { this.held = this.sel; this.aim = this.ends.findIndex((e) => e.by < 0); c.sfx('pickup', { vol: 0.5 }); }
      } else {
        const open = this.ends.map((e, j) => (e.by < 0 ? j : -1)).filter((j) => j >= 0);
        if (d) { this.aim = open[(open.indexOf(this.aim) + d + open.length) % open.length]; c.sfx('ui_move', { vol: 0.5 }); }
        if (inp.hit('left')) { this.held = -1; }
        else if (inp.hit('go')) { this.plug = 0; this.plugFrom = this.wires[this.held].x; c.sfx('paper', { vol: 0.3, rate: 1.4 }); }
      }
    }
    // mouse and finger
    if (inp.pressed && inp.x < 330) {
      let best = -1, bd = 44; for (const i of free) { const d = Math.abs(inp.y - this.wires[i].y); if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { this.held = best; this.sel = best; c.sfx('pickup', { vol: 0.5 }); }
    }
    if (this.held < 0) return;
    const w = this.wires[this.held], before = w.x;
    if (this.plug >= 0) {
      this.plug = Math.min(1, this.plug + dt / 0.3); w.x = lerp(this.plugFrom, RX, this.plug); w.ty = this.ends[this.aim].y;
    } else if (inp.mode === 'keys') { w.x += (388 - w.x) * ease(dt, 12); w.ty += (this.ends[this.aim].y - w.ty) * ease(dt, 14); }
    else {
      const s = c.calm ? 0 : 2 + this.danger * 5;
      w.x += (clamp(inp.x, 120, RX) + wob(c.t * 6, 1) * s - w.x) * ease(dt, 24); w.ty += (clamp(inp.y, 70, 506) + wob(c.t * 6, 2) * s - w.ty) * ease(dt, 24);
    }
    if (this.bus === 'live' && Math.min(before, w.x) < BUS + HALF && Math.max(before, w.x) > BUS - HALF) { this.trip('shock'); return; }
    if (this.plug >= 1) { this.plug = -1; this.connect(this.held, this.aim); return; }
    if (inp.released && inp.mode === 'pointer') {
      let j = -1, jd = c.relaxed ? 40 : 34; if (inp.x > RX - 70) this.ends.forEach((e, k) => { const d = Math.abs(inp.y - e.y); if (e.by < 0 && d < jd) { jd = d; j = k; } });
      if (j >= 0) this.connect(this.held, j); else { this.held = -1; c.sfx('ui_back', { vol: 0.3 }); }
    }
  }
  timeout(): void { this.c.sfx('power_down'); this.lose(this.count / this.wires.length * 0.6, 'TOO SLOW', 'The panel goes dark before you finish.'); }

  // ------------------------------------------------------------ picture
  paint(g: G): void {
    plate(g, 24, 10, 912, 500, 10, '#46515c', 3);
    for (const [x, y, a] of [[46, 32, 0.4], [914, 32, 1.2], [46, 488, 2], [914, 488, 0.1], [480, 28, 0.8]] as const) screw(g, x, y, 8, a);
    recess(g, 58, 88, 844, 408, 6, '#0d1115');
    text(g, 'BREAKERS', 76, 60, 19, C.bone, { font: COND, weight: 600, space: 1.5 });
    text(g, 'MAIN BUS', BUS + 46, 60, 19, C.bone, { font: COND, weight: 600, space: 1.5 });
    // dead cables at the back of the bay
    const r = seeded(11);
    for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(${90 + r() * 40},${100 + r() * 40},${110 + r() * 30},${0.1 + r() * 0.1})`; g.lineWidth = 3 + r() * 5; const y = 96 + r() * 390; g.beginPath(); g.moveTo(58, y); g.bezierCurveTo(300, y + (r() - 0.5) * 180, 600, y + (r() - 0.5) * 220, 902, 96 + r() * 390); g.stroke(); }
    // right terminal block
    g.fillStyle = '#221d19'; box(g, RX - 24, 92, 48, 400, 3); g.fill(); g.strokeStyle = 'rgba(255,230,200,.14)'; g.lineWidth = 1; g.stroke(); scratches(g, RX - 24, 92, 48, 400, 24, 5);
    for (const e of this.ends) {
      g.fillStyle = '#0c0a09'; box(g, RX - 20, e.y - 17, 40, 34, 3); g.fill(); screw(g, RX + 8, e.y, 9, e.y, C.brass);
      if (e.band) { g.fillStyle = e.band; g.fillRect(RX + 30, e.y - 15, 9, 30); }
      tag(g, e.code, RX + 42, e.y - 15, 50, 30, { bg: '#d2cbbb', fg: '#14181d', size: 18, weight: 700 }); text(g, e.system, RX + 99, e.y + 1, 14.5, C.bone, { font: COND, weight: 500, space: 0.4, max: 56 });
    }
    // left cable clamp
    g.fillStyle = '#2b333b'; box(g, 58, 92, 34, 400, 2); g.fill(); g.strokeStyle = 'rgba(215,225,235,.16)'; g.stroke(); scratches(g, 58, 92, 34, 400, 18, 9);
    // bus bar
    g.fillStyle = '#5a3a28'; g.fillRect(BUS - 6, TOP, 12, BOTTOM - TOP); g.fillStyle = 'rgba(230,170,120,.35)'; g.fillRect(BUS - 6, TOP, 3, BOTTOM - TOP);
    for (const y of [TOP, 295, BOTTOM - 18]) { g.fillStyle = '#b7afa0'; box(g, BUS - 15, y - 4, 30, 24, 4); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(BUS - 15, y + 4, 30, 2); g.fillRect(BUS - 15, y + 11, 30, 2); }
  }
  private cable(g: G, w: Wire, on: boolean): void {
    const sag = on ? 26 : 12 + Math.abs(w.x - LX) * 0.12; g.lineCap = 'round';
    const path = (): void => { g.beginPath(); g.moveTo(74, w.y); g.lineTo(100, w.y); g.bezierCurveTo(100 + (w.x - 100) * 0.42, w.y + sag * 0.4, w.x - (w.x - 100) * 0.38, w.ty + sag, w.x - 14, w.ty); };
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 13; g.save(); g.translate(2, 6); path(); g.stroke(); g.restore();
    g.strokeStyle = this.c.level <= 2 ? w.color : '#a9a698'; g.lineWidth = 9; path(); g.stroke(); g.strokeStyle = 'rgba(255,250,235,.28)'; g.lineWidth = 2; g.save(); g.translate(0, -2.4); path(); g.stroke(); g.restore();
    g.strokeStyle = '#c98a5a'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(w.x - 13, w.ty); g.lineTo(w.x + 4, w.ty); g.stroke(); g.lineCap = 'butt';
    tag(g, w.code, 108, w.y - 14, 50, 28, { bg: '#d2cbbb', fg: '#14181d', size: 18, weight: 700 });
  }
  draw(g: G): void {
    const c = this.c, held = this.held;
    // breakers: pushed in = alive, popped out = lost
    for (let i = 0; i < this.maxFuses; i++) {
      const x = 170 + i * 44, live = i < this.fuses, p = this.pops[i] ?? 0;
      g.fillStyle = '#14181c'; disc(g, x, 58, 17); g.fill(); g.strokeStyle = C.steel; g.lineWidth = 2; g.stroke();
      if (!live) { g.fillStyle = C.bone; disc(g, x, 56 - p * 6, 13); g.fill(); g.fillStyle = C.red; disc(g, x, 53 - p * 8, 9.5); g.fill(); } else { g.fillStyle = '#2f363d'; disc(g, x, 58, 11); g.fill(); g.fillStyle = 'rgba(230,236,240,.35)'; disc(g, x - 3, 55, 3); g.fill(); }
      text(g, live ? '10' : 'OUT', x, live ? 59 : 80, live ? 11 : 13, live ? C.bone : '#e08d80', { align: 'center', font: MONO });
    }
    // bus lamp with words, so it is readable without colour
    g.fillStyle = '#0a0d10'; disc(g, BUS + 22, 60, 13); g.fill(); g.fillStyle = this.lampOn > 0 ? `rgba(204,62,46,${0.35 + this.lampOn * 0.65})` : '#2c1815'; disc(g, BUS + 22, 60, 9.5); g.fill();
    tag(g, this.bus === 'safe' ? 'CROSS NOW' : 'WAIT', BUS + 118, 45, 116, 30, { fg: this.bus === 'safe' ? C.bone : '#f0a598', size: 16, weight: 700 });
    this.wires.forEach((w, i) => {
      if (i !== held && w.to < 0) { const d = ease(1 / 60, 10); w.x += (LX - w.x) * d; w.ty += (w.y + 6 - w.ty) * d; }
      if (w.to >= 0) this.cable(g, w, true);
    });
    if (this.bus !== 'safe') {
      const run = (w: number, col: string): void => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); const n = this.bolt.length - 1, hot = this.bus === 'live'; for (let k = 0; k <= n; k++) { const y = lerp(TOP + 14, BOTTOM - 14, k / n), x = BUS + (k === 0 || k === n ? 0 : this.bolt[k]) * (hot ? 1 : 0.4); if (!hot && k % 5 === 2) g.moveTo(x, y); else if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); };
      if (this.bus === 'live') { run(9, 'rgba(150,178,205,.28)'); run(2.4, '#f4f6f8'); } else run(1.5, 'rgba(214,226,238,.75)');
    }
    this.wires.forEach((w, i) => { if (w.to < 0 && i !== held) this.cable(g, w, false); });
    if (inpKeys(this) && held < 0 && this.wires[this.sel]?.to < 0) select(g, 100, this.wires[this.sel].y - 21, 130, 42);
    if (held >= 0) {
      if (inpKeys(this)) select(g, RX - 26, this.ends[this.aim].y - 21, 122, 42);
      this.cable(g, this.wires[held], false); pliers(g, this.wires[held].x - 2, this.wires[held].ty);
    }
    if (c.t < 4 && this.count === 0 && held < 0 && this.wires[0]) { // cue: this one goes there
      const w = this.wires[0], e = this.ends.find((x) => x.code === w.code)!, k = clamp((c.t % 2) / 1.3), x = lerp(LX + 14, RX - 34, k), y = lerp(w.y, e.y, k);
      g.globalAlpha = clamp(1.4 - k * 1.2); g.strokeStyle = C.amber; g.lineWidth = 2.5; g.setLineDash([7, 8]); g.beginPath(); g.moveTo(LX + 14, w.y); g.lineTo(x, y); g.stroke(); g.setLineDash([]); disc(g, x, y, 7); g.fillStyle = C.amber; g.fill(); g.globalAlpha = 1;
    }
    if (this.hurt > 0.55 && !c.calm) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(242,240,232,${(this.hurt - 0.55) * 0.9})`; g.fillRect(0, 0, W, H); g.restore(); }
  }
}
const inpKeys = (w: Wires): boolean => w.mode === 'keys';

function pliers(g: G, x: number, y: number): void {
  g.save(); g.translate(x, y); g.rotate(-0.62); g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.strokeStyle = '#1a1e23'; g.lineWidth = 11; g.beginPath(); g.moveTo(s * 2, 2); g.lineTo(s * 7, 44); g.stroke(); g.strokeStyle = '#848e97'; g.lineWidth = 7.5; g.beginPath(); g.moveTo(s * 2, 2); g.lineTo(s * 7, 44); g.stroke();
    g.strokeStyle = '#1c140c'; g.lineWidth = 19; g.beginPath(); g.moveTo(-s * 8, 58); g.quadraticCurveTo(-s * 24, 110, -s * 16, 190); g.stroke(); g.strokeStyle = '#94652c'; g.lineWidth = 14; g.beginPath(); g.moveTo(-s * 8, 58); g.quadraticCurveTo(-s * 24, 110, -s * 16, 190); g.stroke();
    g.strokeStyle = 'rgba(255,220,160,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-s * 8 - 4, 62); g.quadraticCurveTo(-s * 24 - 4, 110, -s * 16 - 4, 186); g.stroke();
  }
  g.fillStyle = '#5d666f'; disc(g, 0, 50, 13); g.fill(); g.strokeStyle = '#1a1e23'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#23282e'; disc(g, 0, 50, 4); g.fill(); g.restore();
}
