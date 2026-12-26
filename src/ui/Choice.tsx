// The heart of the game. Normal choices sit in the lower part of the picture. Major ones stop everything.
import { useEffect, useRef, useState } from 'react';
import type { OptionView, View } from '../engine/types';
import { cx, game, sfx, ui, useHidden, useKeys, useUI } from './ui';

const TAGS: Record<NonNullable<OptionView['tag']>, string> = { evidence: 'You have proof', background: 'From your work', trust: 'They trust you', lie: 'A lie', promise: 'A promise' };
const LOCK = 1200, HOLD = 700, SECOND = 320;

export function Choice({ v }: { v: Extract<View, { k: 'choice' }> }) {
  const paused = useUI((u) => !!u.overlay), hidden = useHidden(), timers = useUI((u) => u.settings.timers), bg = useUI((u) => u.settings.captionBg);
  const [open, setOpen] = useState(false), [armed, setArmed] = useState<string | null>(null), [holding, setHolding] = useState(false), [chosen, setChosen] = useState<string | null>(null);
  const armedAt = useRef(0), fresh = useRef(false), holdT = useRef(0), list = useRef<HTMLDivElement>(null);
  const seconds = timers && v.seconds ? v.seconds : 0, stop = paused || hidden;
  useEffect(() => { const t = setTimeout(() => setOpen(true), LOCK); return () => { clearTimeout(t); clearTimeout(holdT.current); }; }, []);
  // A short beat after deciding, so the player sees what was chosen.
  useEffect(() => { if (chosen === null || paused) return; const t = setTimeout(() => game.choose(chosen), v.major ? 520 : 170); return () => clearTimeout(t); }, [chosen, paused, v.major]);

  const fire = (id: string) => { clearTimeout(holdT.current); setHolding(false); if (chosen === null) setChosen(id); };
  const arm = (id: string) => { setArmed(id); armedAt.current = performance.now(); sfx('ui_select', 0.4); };
  const pick = (o: OptionView) => {
    if (!open || chosen !== null || ui().overlay) return;
    if (o.locked) { sfx('ui_back', 0.35); return; }
    if (!v.major) fire(o.id); else if (armed !== o.id) arm(o.id); else if (performance.now() - armedAt.current > SECOND) fire(o.id);
  };
  const press = (o: OptionView) => {
    if (!v.major || !open || o.locked || chosen !== null) return;
    if (armed !== o.id) { arm(o.id); fresh.current = true; }
    setHolding(true); holdT.current = window.setTimeout(() => fire(o.id), HOLD);
  };
  const lift = () => { clearTimeout(holdT.current); setHolding(false); };
  useKeys((e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) { const o = v.options[Number(e.key) - 1]; if (o && !e.repeat) { e.preventDefault(); pick(o); (list.current?.children[Number(e.key) - 1] as HTMLElement | undefined)?.focus(); } return; }
    const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (d) { e.preventDefault(); const all = [...(list.current?.children ?? [])] as HTMLElement[], at = all.indexOf(document.activeElement as HTMLElement); all[at < 0 ? (d > 0 ? 0 : all.length - 1) : (at + d + all.length) % all.length]?.focus(); sfx('ui_move', 0.25); }
  }, !paused);

  return (
    <div className={cx('choice', v.major ? 'major' : 'minor', bg && 'bg', open && 'open', chosen !== null && 'gone', seconds > 0 && 'timed')} role="group" aria-label={v.prompt}>
      {seconds > 0 && <Closing seconds={seconds} run={open && !stop && chosen === null} onEnd={() => fire(v.onTimeout ?? v.options.find((o) => !o.locked)!.id)} />}
      <div className="sheet">
        <div className="ask-col">
          <h2>{v.prompt}</h2>
          {v.stakes && <ul className="stakes">{v.stakes.map((s, i) => <li key={i} style={{ '--i': i } as never}>{s}</li>)}</ul>}
        </div>
        <div className="opts" ref={list}>
          {v.options.map((o, i) => (
            <button key={o.id} style={{ '--i': i } as never} aria-disabled={o.locked || !open} aria-pressed={v.major ? armed === o.id : undefined}
              className={cx('opt', o.locked && 'locked', armed === o.id && 'armed', armed !== null && armed !== o.id && 'rest', armed === o.id && holding && 'holding', chosen === o.id && 'chosen')}
              onPointerDown={(e) => { if (e.button === 0) press(o); }} onPointerUp={lift} onPointerLeave={lift} onPointerCancel={lift} onContextMenu={(e) => e.preventDefault()}
              onClick={() => { if (fresh.current) { fresh.current = false; return; } pick(o); }}>
              <span className="no" aria-hidden>{i + 1}</span>
              <span className="tx">
                <span className="t">{o.text}</span>
                {o.locked ? <span className="why">{o.lockedText ?? 'You cannot do this now.'}</span> : o.cost && <span className="cost">{o.cost}</span>}
                {armed === o.id && <span className="sure">{chosen === o.id ? 'Decided.' : 'Press again, or hold, to decide. You cannot take it back.'}</span>}
              </span>
              {o.locked ? <span className="tag shut">Closed</span> : o.tag && <span className={cx('tag', o.tag)}>{TAGS[o.tag]}</span>}
              <i className="fill" aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The countdown: daylight closes in from both sides while a heart beats faster. */
function Closing({ seconds, run, onEnd }: { seconds: number; run: boolean; onEnd(): void }) {
  const left = useRef(seconds), num = useRef<HTMLSpanElement>(null), end = useRef(onEnd), beat = useRef(0); end.current = onEnd;
  useEffect(() => {
    if (!run) return;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now(); left.current -= (now - last) / 1000; last = now;
      const part = Math.max(0, left.current / seconds);
      if (num.current) num.current.textContent = String(Math.max(0, Math.ceil(left.current)));
      beat.current -= 0.1; if (beat.current <= 0) { beat.current = 0.45 + part * 0.6; sfx('heartbeat', 0.9 - part * 0.5); if (left.current < 4) sfx('timer_tick', 0.5); }
      if (left.current <= 0) { clearInterval(t); end.current(); }
    }, 100);
    return () => clearInterval(t);
  }, [run, seconds]);
  const style = { '--s': `${seconds}s`, animationPlayState: run ? 'running' : 'paused' } as never;
  return <><i className="day l" style={style} aria-hidden /><i className="day r" style={style} aria-hidden /><div className="clock" role="timer" aria-label={`${seconds} seconds to decide`}><i style={style} aria-hidden /><span ref={num}>{seconds}</span></div></>;
}
