// Dividing too few packs. Every pack that is needed is a person: whoever gets nothing stays in the dark.
import { useEffect, useReducer, useRef, type CSSProperties } from 'react';
import { audio } from '../audio';
import { RATION_GROUPS, type RationGroup } from '../engine/types';
import type { RationProps } from './index';
import { keyOf } from './kit';

const NAME: Record<RationGroup, string> = { crew: 'The crew', hurt: 'The hurt', young: 'The young', rest: 'The others', you: 'You' };
const NUM = ['nobody', 'one', 'two', 'three', 'four', 'five', 'six'];
const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);
/** What this share means, in plain words. */
function meaning(g: RationGroup, give: number, need: number): string {
  const miss = Math.max(0, need - give), m = NUM[miss] ?? String(miss), all = give <= 0;
  if (g === 'you') return miss ? 'You eat nothing. You will be weaker tomorrow.' : 'You eat. You feel bad about it, but you eat.';
  if (!miss) return { crew: 'They eat. Their hands are steady on the controls.', hurt: 'They eat. Their bodies can start to heal.', young: 'They eat first, and then they sleep.', rest: 'Everyone gets something. The arguing stops.' }[g];
  if (all) return { crew: 'They fly hungry. Hungry pilots make mistakes.', hurt: 'They get nothing. The weakest will get worse.', young: 'They cry quietly. Everybody can hear it.', rest: 'None of them eat. They watch you, and they will remember.' }[g];
  return { crew: `${cap(m)} of them works hungry and says it is fine.`, hurt: `${cap(m)} of them gets nothing, and is too weak to ask.`, young: `${cap(m)} child looks at the other one's food.`, rest: miss === 1 ? 'One person sits and watches the others eat.' : `${cap(m)} people get nothing. They ask who decided this.` }[g];
}

/** A seated person seen in the half dark. Shape differs by group, light comes from having something to eat. */
function Person({ g, i, fed }: { g: RationGroup; i: number; fed: boolean }) {
  const kid = g === 'young', t = i % 4;
  return (
    <svg className="lr-man" viewBox="0 0 80 132" data-fed={fed} data-g={g} aria-hidden="true">
      <g transform={kid ? 'translate(9 34) scale(.77)' : t % 2 ? 'translate(0 4)' : undefined}>
        <path className="c1" d="M8 130c0-34 4-58 20-64l12 6 12-6c16 6 20 30 20 64z" />
        <path className="c2" d="M8 130c0-34 4-58 20-64l4 2c-10 14-12 36-11 62z" />
        {g === 'you' && <path className="c3" d="M27 66l13 24 13-24-13 6z" />}
        <path className="sk" d="M33 54h14v14l-7 6-7-6z" />
        <ellipse className="sk" cx="40" cy="37" rx="14.5" ry="18.5" />
        <path className="sh" d="M40 18.5c8 0 14.5 8 14.5 18.500S48 55.500 40 55.500c7-6 9-12 8.500-19S45 23 40 18.500z" />
        {g === 'crew' ? <><path className="c1" d="M22 27c0-12 8-18 18-18s18 6 18 18z" /><path className="c4" d="M21 26h38l3 6H18z" /><path className="c3" d="M36 17h8v5h-8z" /><path className="c3" d="M10 84h12v3H11zM10 90h12v3H10zM58 84h12v3H58zM58 90h12v3H58z" /></>
          : g === 'hurt' ? <><path className="hr" d="M25 34c-2-16 6-22 15-22s17 6 15 22c-3-6-6-9-15-9s-12 3-15 9z" /><path className="c3" d="M24.500 27l31-6 .5 8-31 6z" /><path className="c3" d="M16 88l44 14-3 9-43-15z" /></>
            : t === 0 ? <path className="hr" d="M25 38c-3-19 4-27 15-27s18 8 15 27c-2-9-5-13-15-13s-13 4-15 13z" />
              : t === 1 ? <path className="hr" d="M23 58c-3-34 2-47 17-47s20 13 17 47l-5-1c2-14 1-22-2-28-7 0-13-1-18-4-4 7-5 16-3 32z" />
                : t === 2 ? <path className="hr" d="M25 32c0-14 6-20 15-20s15 6 15 20c-2-4-3-7-5-9-6 2-14 2-20 0-2 2-4 5-5 9z" /> : <><path className="hr" d="M24 40c-2-20 5-29 16-29s18 9 16 29c-2-8-4-12-7-15-6 1-12 0-17-2-4 4-7 9-8 17z" /><circle className="hr" cx="40" cy="9" r="7" /></>}
        <path className="c1" d="M14 128c2-14 10-22 26-22s24 8 26 22z" /><path className="sk" d="M27 112c5-4 8-5 13-5s8 1 13 5l-4 8H31z" />
      </g>
    </svg>);
}
const Pack = ({ water }: { water: boolean }) => (
  <svg className="lr-pack" viewBox="0 0 30 40" data-water={water} aria-hidden="true">{water
    ? <><path className="b" d="M11 2h8v5c4 2 5 5 5 9v19a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V16c0-4 1-7 5-9z" /><path className="d" d="M6 20h18v10H6z" /><path className="h" d="M9 15v20" /></>
    : <><path className="b" d="M3 4l24-1 1 33-26 1z" /><path className="d" d="M3 4l24-1v5L3 9zM2.500 32l25-1v5l-25 1z" /><path className="h" d="M8 15h14M8 20h9" /></>}</svg>);

interface S { give: Record<RationGroup, number>; sel: number; phase: 'share' | 'after' }
export function RationPanel({ food, water, intro, need, onDone }: RationProps) {
  const total = Math.max(0, Math.floor(food) + Math.floor(water)), [, redraw] = useReducer((n: number) => n + 1, 0);
  const s = useRef<S>({ give: { crew: 0, hurt: 0, young: 0, rest: 0, you: 0 }, sel: 0, phase: 'share' }).current;
  const root = useRef<HTMLDivElement>(null), fill = useRef<HTMLSpanElement>(null), pile = useRef<HTMLDivElement>(null), hold = useRef(false), done = useRef(onDone), sent = useRef(false); done.current = onDone;
  const used = RATION_GROUPS.reduce((n, g) => n + s.give[g], 0), left = total - used, wanted = RATION_GROUPS.reduce((n, g) => n + need[g], 0), dark = RATION_GROUPS.reduce((n, g) => n + Math.max(0, need[g] - s.give[g]), 0);

  const move = (g: RationGroup, d: 1 | -1): void => {
    if (s.phase !== 'share') return; const u = RATION_GROUPS.reduce((n, k) => n + s.give[k], 0);
    if (d > 0 && s.give[g] >= need[g]) return; if (d < 0 && s.give[g] <= 0) return;
    if (d > 0 && u >= total) { audio.sfx('beep_error', { vol: 0.25 }); pile.current?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], 220); return; }
    s.give[g] += d; if (d > 0) { audio.sfx(u >= food ? 'liquid' : 'paper', { vol: 0.45 }); audio.sfx('pickup', { vol: 0.25 }); } else audio.sfx('ui_back', { vol: 0.4 }); redraw();
  };
  const api = useRef(move); api.current = move;

  useEffect(() => {
    let raf = 0, last = performance.now(), p = 0, end = 0; root.current?.focus({ preventScroll: true });
    const paint = (now: number): void => {
      raf = requestAnimationFrame(paint); const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (s.phase === 'after') { end += dt; if (end > 1.5 && !sent.current) { sent.current = true; done.current({ ...s.give }); } return; }
      p = hold.current ? p + dt / 0.9 : Math.max(0, p - dt * 4); if (fill.current) fill.current.style.transform = `scaleX(${Math.min(1, p).toFixed(3)})`;
      if (p >= 1) { s.phase = 'after'; hold.current = false; audio.sfx('zip_bag', { vol: 0.5 }); audio.sfx(s.give.young < need.young ? 'crying' : 'crowd_murmur', { vol: 0.3 }); redraw(); }
    };
    raf = requestAnimationFrame(paint);
    const n = RATION_GROUPS.length;
    const kd = (e: KeyboardEvent): void => {
      const k = keyOf(e.code); if (!k || e.ctrlKey || e.altKey || e.metaKey || s.phase !== 'share') return; e.preventDefault(); if (e.repeat && k === 'go') return;
      if (k === 'go') { hold.current = true; return; }
      if (k === 'left' || k === 'right') { s.sel = (s.sel + (k === 'right' ? 1 : n - 1)) % n; audio.sfx('ui_move', { vol: 0.4 }); if (root.current) root.current.dataset.keys = 'true'; redraw(); return; }
      if (root.current) root.current.dataset.keys = 'true'; api.current(RATION_GROUPS[s.sel], k === 'up' ? 1 : -1);
    };
    const ku = (e: KeyboardEvent): void => { if (keyOf(e.code) === 'go') { e.preventDefault(); hold.current = false; } }, off = (): void => { hold.current = false; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', off); window.addEventListener('pointerup', off); window.addEventListener('pointercancel', off);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', off); window.removeEventListener('pointerup', off); window.removeEventListener('pointercancel', off); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  let handed = 0;
  return (
    <div className="lt lr" ref={root} tabIndex={-1} role="group" aria-label="Share the packs" data-phase={s.phase}>
      <header className="lt-head"><div><h2>{total === 0 ? 'There is nothing to share' : 'Who eats tonight'}</h2><p>{intro}</p></div>
        <div className="lr-count"><b>{total}</b><span>{total === 1 ? 'pack' : 'packs'} for</span><b>{wanted}</b><span>people</span></div></header>
      <div className="lr-mid">
        <div className="lr-pile" ref={pile} aria-label={`${left} packs left`}>{Array.from({ length: total }, (_, i) => <span key={i} data-out={i < used} style={{ '--a': `${((i * 37) % 11) - 5}deg` } as CSSProperties}><Pack water={i >= food} /></span>)}
          <em>{left === 0 ? (total ? 'No packs left' : 'The bags are empty') : left === 1 ? 'One pack left' : `${left} packs left`}</em></div>
        <div className="lr-row">
          {RATION_GROUPS.map((g, gi) => {
            const start = handed; handed += s.give[g]; const lack = Math.max(0, need[g] - s.give[g]);
            return (
              <section key={g} data-sel={s.sel === gi} data-lack={lack > 0} data-none={s.give[g] === 0} style={{ '--w': Math.max(1.75, need[g]) } as CSSProperties}>
                <div className="lr-people">{Array.from({ length: need[g] }, (_, i) => { const fed = i < s.give[g]; return (
                  <button type="button" key={i} tabIndex={-1} aria-label={`${NAME[g]}: ${fed ? 'take the pack back' : 'give a pack'}`} onPointerDown={(e) => { if (e.button !== 0) return; if (root.current) root.current.dataset.keys = 'false'; s.sel = gi; move(g, fed ? -1 : 1); redraw(); }}>
                    <Person g={g} i={i} fed={fed} />{fed && <Pack water={start + i >= food} />}</button>); })}</div>
                <div className="lr-ctl"><button type="button" tabIndex={-1} aria-label={`Take one from ${NAME[g]}`} disabled={!s.give[g]} onClick={() => { s.sel = gi; move(g, -1); }}>−</button><h3>{NAME[g]}</h3><button type="button" tabIndex={-1} aria-label={`Give one to ${NAME[g]}`} disabled={lack === 0} onClick={() => { s.sel = gi; move(g, 1); }}>+</button></div>
                <p>{meaning(g, s.give[g], need[g])}</p>
              </section>);
          })}
        </div>
      </div>
      <footer className="lt-foot lr-foot">
        <ul><li><kbd>←</kbd><kbd>→</kbd><span>choose</span></li><li><kbd>↑</kbd><kbd>↓</kbd><span>give, take back</span></li><li><kbd>Space</kbd><span>hold to decide</span></li></ul>
        <p role="status">{dark === 0 ? 'Everyone eats tonight.' : `${cap(NUM[dark] ?? String(dark))} ${dark === 1 ? 'person goes' : 'people go'} hungry.`}{left > 0 && dark > 0 ? ` You keep ${left === 1 ? 'one pack' : `${left} packs`} for later.` : ''}</p>
        <button type="button" tabIndex={-1} className="lt-hold" onPointerDown={(e) => { if (e.button === 0 && s.phase === 'share') hold.current = true; }} onPointerLeave={() => { hold.current = false; }}><span ref={fill} /><b>{s.phase === 'after' ? 'It is done' : 'Hold to hand them out'}</b></button>
      </footer>
    </div>);
}
