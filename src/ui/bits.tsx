// Shared controls: split-flap text, switches, sliders, choices in a row, hold-to-confirm, portraits.
import { memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { NAMES, type CharId } from '../story/catalog';
import { stage } from '../three/stage';
import { cx, sfx, useCalm } from './ui';

// ---------------------------------------------------------------- split-flap
// One timer turns every flap on the page. Small cells only change their letter, large cells really fold.
const LETTERS = 'ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789';
interface Job { el: HTMLElement; seq: string[]; wait: number; big: boolean }
const jobs = new Map<HTMLElement, Job>(); let timer = 0, beat = 0, lastSound = 0;
function put(el: HTMLElement, c: string, fold: boolean): void {
  const old = el.dataset.c ?? ''; el.dataset.c = c;
  if (!el.children.length) { el.textContent = c; return; }
  const [t, b, f] = el.children as unknown as HTMLElement[];
  if (!fold) { t.textContent = b.textContent = f.textContent = c; return; }
  t.textContent = c; b.textContent = f.textContent = old; f.className = 'f up';
  f.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }], { duration: 55, easing: 'ease-in' }).onfinish = () => {
    f.textContent = c; f.className = 'f dn';
    f.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }], { duration: 55, easing: 'ease-out' }).onfinish = () => { b.textContent = c; f.className = 'f'; };
  };
}
function turn(): void {
  beat++; let n = 0;
  for (const j of jobs.values()) {
    if (!j.el.isConnected) { jobs.delete(j.el); continue; }
    if (j.wait-- > 0 || (j.big && beat % 2)) continue;
    const c = j.seq.shift(); if (c === undefined) { jobs.delete(j.el); continue; }
    put(j.el, c, j.big); n++;
  }
  const now = performance.now();
  if (n && now - lastSound > 70) { lastSound = now; sfx('flap', Math.min(0.32, 0.08 + n * 0.012), 0.92 + Math.random() * 0.16); }
  if (!jobs.size) { clearInterval(timer); timer = 0; }
}
export const Flaps = memo(function Flaps({ text, len, big = false, delay = 0, className, from }: { text: string; len?: number; big?: boolean; delay?: number; className?: string; from?: string }) {
  const ref = useRef<HTMLSpanElement>(null), calm = useCalm(), n = len ?? text.length;
  useLayoutEffect(() => {
    const cells = [...ref.current!.children] as HTMLElement[], t = text.toUpperCase().padEnd(n).slice(0, n);
    cells.forEach((el, i) => {
      if (el.dataset.c === undefined) put(el, from?.toUpperCase().padEnd(n)[i]?.trim() ?? '', false);
      const c = t[i].trim(); if (el.dataset.c === c && !jobs.has(el)) return;
      if (calm) { jobs.delete(el); put(el, c, false); return; }
      const seq = Array.from({ length: c ? 2 + ((i * 7 + n) % 4) : 1 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]);
      jobs.set(el, { el, seq: [...seq, c], wait: Math.round(delay / 50) + Math.floor(i * (big ? 1.4 : 0.5)), big });
    });
    if (jobs.size && !timer) timer = window.setInterval(turn, 50);
  }, [text, n, big, delay, calm, from]);
  return <span className={cx('flaps', big && 'big', className)}><span className="vh">{text}</span><span className="cells" aria-hidden ref={ref}>{Array.from({ length: n }, (_, i) => (big ? <i key={i}><b className="t" /><b className="b" /><b className="f" /></i> : <i key={i} />))}</span></span>;
});

// ---------------------------------------------------------------- controls
export const Key = ({ children }: { children: ReactNode }) => <kbd aria-hidden>{children}</kbd>;

export function Seg<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: readonly { v: T; t: string }[]; onPick(v: T): void }) {
  const at = options.findIndex((o) => o.v === value);
  return (
    <div className="seg" role="radiogroup" aria-label={label} onKeyDown={(e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault(); const i = (at + d + options.length) % options.length; onPick(options[i].v); (e.currentTarget.children[i] as HTMLElement).focus(); sfx('ui_move', 0.25);
    }}>
      {options.map((o, i) => <button key={o.v} type="button" role="radio" aria-checked={o.v === value} tabIndex={i === Math.max(0, at) ? 0 : -1} onClick={() => { onPick(o.v); sfx('ui_select', 0.35); }}>{o.t}</button>)}
    </div>
  );
}
export function Switch({ label, note, on, onChange }: { label: string; note?: string; on: boolean; onChange(v: boolean): void }) {
  return <button type="button" role="switch" aria-checked={on} className="switch" onClick={() => { onChange(!on); sfx('ui_select', 0.35); }}><span className="lab">{label}{note && <small>{note}</small>}</span><span className="tog" aria-hidden><i /></span><span className="val" aria-hidden>{on ? 'On' : 'Off'}</span></button>;
}
export function Slider({ label, value, min = 0, max = 1, step = 0.05, show, onChange, onDone }: { label: string; value: number; min?: number; max?: number; step?: number; show(v: number): string; onChange(v: number): void; onDone?(): void }) {
  return <label className="slider"><span className="lab">{label}</span><input type="range" min={min} max={max} step={step} value={value} aria-valuetext={show(value)} style={{ '--p': `${((value - min) / (max - min)) * 100}%` } as never} onChange={(e) => onChange(Number(e.target.value))} onPointerUp={onDone} onKeyUp={onDone} /><span className="val">{show(value)}</span></label>;
}

/** A question that must be answered before something is lost. */
export function Ask({ q, yes, no = 'Cancel', onYes, onNo }: { q: string; yes: string; no?: string; onYes(): void; onNo(): void }) {
  return <div className="ask" role="alertdialog" aria-label={q}><p>{q}</p><div><button className="btn hot" onClick={onYes}>{yes}</button><button className="btn" autoFocus onClick={onNo}>{no}</button></div></div>;
}

// ---------------------------------------------------------------- portraits
const faces = new Map<CharId, Promise<string>>(); let line: Promise<unknown> = Promise.resolve();
/** Portraits are drawn one after another, so opening the journal never freezes a slow computer. */
const face = (who: CharId): Promise<string> => { let p = faces.get(who); if (!p) { p = line.then(() => stage.portrait(who)).catch(() => ''); line = p; faces.set(who, p); void p.then((x) => { if (!x) faces.delete(who); }); } return p; };
export function Portrait({ who, faded }: { who: CharId; faded?: boolean }) {
  const [src, set] = useState('');
  useEffect(() => { let on = true; set(''); void face(who).then((s) => { if (on) set(s); }); return () => { on = false; }; }, [who]);
  return <span className={cx('face', faded && 'faded')} aria-hidden>{src ? <img src={src} alt="" /> : NAMES[who].name.replace(/^(Dr\.|Captain|Director) /, '').split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>;
}
