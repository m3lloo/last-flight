// Logic of the two paper tasks: scan (find the wrong lines) and deduce (choose the proof).
import { byLevel, clamp, ease, Game, Inp, wob, type KeyHint } from './kit';

const FALLBACK = [
  { text: 'Fuel loaded at gate: 6,200 kg' }, { text: 'Fuel used on the first leg: 2,100 kg' }, { text: 'Fuel left after landing: 4,900 kg', wrong: true },
  { text: 'Sunrise at this airport: 06:42' }, { text: 'Latest safe take-off: 07:30', wrong: true }, { text: 'Crew on board: two pilots, one attendant' },
];

export class Scan extends Game {
  readonly seconds: number; readonly how: string;
  readonly keys: readonly KeyHint[] = [[['↑', '↓'], 'choose a line'], [['Space'], 'hold to cross it out']];
  readonly hand = 'Hold on a line';
  rows: { text: string; wrong: boolean; mark: number; state: 'open' | 'found' | 'missed' }[]; readonly total: number; readonly allowed: number; mistakes = 0;
  sel = -1; private held = -1; /** Set by mouse or finger. */ grip = -1;
  /** The torch, in page pixels on the paper. */ lamp = { x: 300, y: 80 }; aim = { x: 300, y: 80 }; jolt = 0; version = 0;

  constructor(c: Game['c']) {
    super(c); const src = c.task.lines?.some((l) => l.wrong) ? c.task.lines : FALLBACK;
    this.rows = src.map((l) => ({ text: l.text, wrong: !!l.wrong, mark: 0, state: 'open' })); this.total = this.rows.filter((r) => r.wrong).length;
    const words = src.reduce((n, l) => n + l.text.split(/\s+/).length, 0); this.seconds = Math.round(14 + words * byLevel(c.level, [0.75, 0.65, 0.56, 0.5, 0.44]) + this.total * 4);
    this.allowed = c.relaxed ? 5 : byLevel(c.level, [3, 2, 2, 1, 1]);
    this.how = this.total === 1 ? 'One line is wrong. Hold on it to cross it out.' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][this.total] ?? this.total} lines are wrong. Hold on each one to cross it out.`;
  }
  get found(): number { return this.rows.filter((r) => r.state === 'found').length; }
  update(dt: number, inp: Inp): void {
    const c = this.c, open = this.rows.map((r, i) => (r.state === 'open' ? i : -1)).filter((i) => i >= 0);
    if (inp.mode === 'keys') {
      const d = (inp.hit('down') ? 1 : 0) - (inp.hit('up') ? 1 : 0);
      if (d) { const next = d > 0 ? open.find((i) => i > this.sel) ?? open[0] : [...open].reverse().find((i) => i < this.sel) ?? open[open.length - 1]; if (next !== undefined && next !== this.sel) { this.sel = next; this.version++; c.sfx('ui_move', { vol: 0.45 }); } }
    }
    const now = inp.mode === 'keys' ? (inp.key('go') ? this.sel : -1) : this.grip, row = now >= 0 && this.rows[now]?.state === 'open' ? now : -1;
    if (row !== this.held) { if (row >= 0) c.sfx('paper', { vol: 0.35, rate: 1.5 }); this.held = row; }
    this.rows.forEach((r, i) => { if (r.state === 'open') r.mark = i === row ? Math.min(1, r.mark + dt / 0.55) : Math.max(0, r.mark - dt * 4); });
    if (row >= 0) { if (this.every('scratch', 0.14)) c.sfx('paper', { vol: 0.2, rate: 1.9 }); if (this.rows[row].mark >= 1) this.judge(row); }
    this.lamp.x += (this.aim.x + (c.calm ? 0 : wob(c.t * 2.4, 1) * (5 + this.danger * 16)) - this.lamp.x) * ease(dt, 11); this.lamp.y += (this.aim.y + (c.calm ? 0 : wob(c.t * 2.8, 2) * (4 + this.danger * 12)) - this.lamp.y) * ease(dt, 11);
    this.jolt = Math.max(0, this.jolt - dt * 2);
    this.danger = clamp((this.mistakes / (this.allowed + 1)) * 0.7 + (c.limit ? Math.max(0, 0.4 - this.spare) * 1.2 : 0));
    this.light = c.calm || c.relaxed ? 1 : wob(c.t * 1.3, 6) > 0.8 ? 0.45 + c.rnd() * 0.3 : 1 - this.jolt * 0.5;
  }
  private judge(i: number): void {
    const r = this.rows[i], c = this.c; this.version++; this.held = this.grip = -1;
    if (r.wrong) { r.state = 'found'; c.sfx('evidence', { vol: 0.5 }); if (this.found === this.total) this.win(0.4 + 0.35 * (1 - this.mistakes / (this.allowed + 1)) + 0.25 * this.spare, 'YOU FOUND IT', this.total === 1 ? 'The lie is on paper now.' : 'Every wrong line is crossed out.'); }
    else { r.state = 'missed'; this.mistakes++; this.jolt = 1; c.fine(4); c.kick(0.4); c.sfx('beep_error', { vol: 0.5 }); if (this.mistakes > this.allowed) this.lose((this.found / this.total) * 0.6, 'TOO MANY MISTAKES', 'Nobody will believe this page now.'); }
  }
  timeout(): void { this.lose((this.found / this.total) * 0.6, 'NO MORE TIME', this.found ? 'You found only part of it.' : 'You did not see what was wrong.'); }
}

export class Deduce extends Game {
  readonly seconds: number; readonly how: string;
  readonly keys: readonly KeyHint[] = [[['←', '→', '↑', '↓'], 'look'], [['Space'], 'choose, hold to speak']];
  readonly hand = 'Click to choose, hold to speak';
  readonly claim: string; clues: { text: string; proof: boolean; state: 'open' | 'wrong' | 'right' }[]; picked: number[] = []; readonly need: number; readonly possible: boolean; tries: number; readonly maxTries: number;
  /** Cards first, then "speak" and "say nothing". */ sel = -1; cols = 3; say = 0; quiet = 0; /** Held with mouse or finger. */ grip: 'say' | 'quiet' | null = null; jolt = 0; version = 0; private wasGo = false;

  constructor(c: Game['c']) {
    super(c); const src = c.task.clues?.length ? c.task.clues : [{ text: 'The page was torn before the flight.', proof: true }, { text: 'He never sat down.' }, { text: 'It was dark outside.' }];
    this.claim = c.task.claim ?? c.task.title; this.clues = src.map((k) => ({ text: k.text, proof: !!k.proof, state: 'open' })); const n = this.clues.filter((k) => k.proof).length; this.possible = n > 0; this.need = Math.max(1, n);
    this.maxTries = this.tries = (c.relaxed ? 2 : 0) + byLevel(c.level, [3, 3, 2, 2, 1]); this.seconds = byLevel(c.level, [90, 85, 75, 65, 55]);
    this.how = this.need === 1 ? 'Only one of these proves it. Think, choose it, then speak.' : `Choose the ${['', '', 'two', 'three', 'four', 'five'][this.need] ?? this.need} that prove it. Then speak. A wrong one costs you their trust.`;
  }
  get ready(): boolean { return this.picked.length === this.need; }
  choose(i: number): void {
    if (this.done || this.clues[i]?.state !== 'open') return; const c = this.c, at = this.picked.indexOf(i);
    if (at >= 0) { this.picked.splice(at, 1); c.sfx('paper', { vol: 0.35, rate: 0.9 }); }
    else { if (this.picked.length >= this.need) this.picked.shift(); this.picked.push(i); c.sfx('paper', { vol: 0.5, rate: 1.2 }); }
    this.version++;
  }
  update(dt: number, inp: Inp): void {
    const c = this.c, n = this.clues.length;
    if (inp.mode === 'keys') {
      const dx = (inp.hit('right') ? 1 : 0) - (inp.hit('left') ? 1 : 0), dy = (inp.hit('down') ? 1 : 0) - (inp.hit('up') ? 1 : 0), was = this.sel;
      if (dx || dy) {
        if (this.sel < 0) this.sel = 0;
        else if (this.sel >= n) { if (dy < 0) this.sel = n - 1; else if (dx) this.sel = clamp(this.sel + dx, n, n + 1); }
        else if (dx) this.sel = clamp(this.sel + dx, 0, n - 1);
        else { const to = this.sel + dy * this.cols; this.sel = to < 0 ? this.sel : to >= n ? n : to; }
        if (was !== this.sel) { this.version++; c.sfx('ui_move', { vol: 0.45 }); }
      }
      if (inp.hit('go') && this.sel >= 0 && this.sel < n) this.choose(this.sel);
    }
    const go = inp.mode === 'keys' && inp.key('go'), say = this.ready && (this.grip === 'say' || (go && this.sel === n)), quiet = this.grip === 'quiet' || (go && this.sel === n + 1);
    if (say && this.say === 0) c.sfx('breath_fast', { vol: 0.25 });
    this.say = say ? this.say + dt / 0.7 : Math.max(0, this.say - dt * 5); this.quiet = quiet ? this.quiet + dt / 1.1 : Math.max(0, this.quiet - dt * 5);
    if (this.say >= 1) { this.say = 0; this.grip = null; inp.lift('go'); this.speak(); }
    if (this.quiet >= 1) { this.quiet = 0; this.lose(0.1, 'YOU SAY NOTHING', this.possible ? 'The proof was there, on the table.' : 'You did not have the proof. Not yet.'); }
    this.jolt = Math.max(0, this.jolt - dt * 1.5);
    this.danger = clamp((1 - this.tries / this.maxTries) * 0.75 + (c.limit ? Math.max(0, 0.3 - this.spare) * 1.2 : 0)); this.light = clamp(1 - (1 - this.tries / this.maxTries) * 0.5 - (c.calm ? 0 : this.jolt * 0.3 + (wob(c.t * 1.2, 4) > 0.84 ? 0.12 : 0)), 0.3, 1);
  }
  private speak(): void {
    const c = this.c, bad = this.picked.filter((i) => !this.clues[i].proof); this.version++;
    if (!bad.length) { for (const i of this.picked) this.clues[i].state = 'right'; c.sfx('reveal', { vol: 0.7 }); this.win(0.4 + 0.4 * (this.tries / this.maxTries) + 0.2 * this.spare, 'THAT PROVES IT', 'Nobody in the room can deny it.'); return; }
    this.tries--; this.jolt = 1; for (const i of bad) this.clues[i].state = 'wrong'; this.picked = this.picked.filter((i) => this.clues[i].proof); c.fine(8); c.kick(0.35); c.sfx('crowd_murmur', { vol: 0.5 }); c.sfx('beep_error', { vol: 0.3 });
    if (this.tries <= 0) this.lose(0.2, 'THEY STOP LISTENING', this.possible ? 'You had the truth, but chose the wrong proof.' : 'You did not have the proof. Not yet.');
  }
  timeout(): void { this.lose(0.15, 'TOO LATE', 'You waited too long. They have already decided.'); }
}
