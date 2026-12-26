// Everything that is read during a scene: film captions, dialogue, thoughts, phone messages, alerts, chapter cards.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { View } from '../engine/types';
import { NAMES } from '../story/catalog';
import { Flaps, Key } from './bits';
import { cx, game, isVoice, onControl, sfx, speaker, ui, useAfter, useCalm, useHidden, useKeys, useUI } from './ui';

type Of<K extends View['k']> = Extract<View, { k: K }>;
const CPS = { slow: 26, normal: 46, fast: 90, instant: 0 } as const;

/** Black bars and captions of a cutscene. Holding a key, the mouse or a finger skips it. */
export function Film({ skippable }: { skippable: boolean }) {
  const on = useUI((u) => u.cinema), sub = useUI((u) => u.sub), name = useUI((u) => (u.sub ? speaker(u.sub.who, u.state) : '')), blocked = useUI((u) => !!u.overlay), intro = useUI((u) => u.screen === 'intro');
  const [hold, setHold] = useState(false), [hint, setHint] = useState(true), t = useRef(0), active = on && skippable && !blocked;
  const down = () => { if (!active || t.current) return; setHold(true); setHint(true); t.current = window.setTimeout(() => { up(); game.skipCut(); }, 750); };
  const up = () => { clearTimeout(t.current); t.current = 0; setHold(false); };
  useKeys((e) => { if (e.key === 'Escape' && intro) { e.preventDefault(); game.skipCut(); } else if ((e.key === ' ' || e.key === 'Enter') && !onControl(e)) { e.preventDefault(); if (!e.repeat) down(); } else setHint(true); }, active);
  useEffect(() => { addEventListener('keyup', up); addEventListener('blur', up); return () => { removeEventListener('keyup', up); removeEventListener('blur', up); up(); }; }, []);
  useEffect(() => { if (!active) { up(); setHint(true); return; } if (!hint || hold) return; const h = setTimeout(() => setHint(false), 4000); return () => clearTimeout(h); }, [active, hint, hold]);
  return (
    <div className={cx('film', on && 'on')}>
      <i className="bar top" /><i className="bar bot" />
      {active && <div className="grab" onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onPointerMove={() => { if (!hint) setHint(true); }} />}
      {on && sub && <div className={cx('cap', 'cut', sub.who === 'you' && 'me')} key={sub.text} role="status"><b>{name}</b><p className={isVoice(sub.who) ? 'dev' : undefined}>{sub.text}</p></div>}
      {active && <button className={cx('skip', (hint || hold) && 'show', hold && 'hold')} onPointerDown={down} onPointerUp={up} onPointerLeave={up} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); down(); } }}><i aria-hidden />Hold to skip<Key>Space</Key></button>}
    </div>
  );
}

/** Spoken lines, thoughts and narration, laid out like a cockpit voice transcript: who on the left, words on the right. */
export function Line({ v }: { v: Of<'say'> | Of<'think'> | Of<'narr'> }) {
  const s = useUI((u) => u.settings), state = useUI((u) => u.state), paused = useUI((u) => !!u.overlay), hidden = useHidden(), busy = useUI((u) => u.busy);
  const shown = useRef<HTMLSpanElement>(null), rest = useRef<HTMLSpanElement>(null), finish = useRef<() => void>(() => {}), [full, setFull] = useState(false);
  const slow = v.k === 'say' && v.whisper ? 0.75 : 1, cps = CPS[s.textSpeed] * slow;
  // The whole line is laid out at once and only made visible letter by letter, so words never jump to the next row.
  useLayoutEffect(() => {
    const chars = [...v.text]; let n = cps ? 0 : chars.length, last = performance.now(), t = 0;
    const draw = () => { shown.current!.textContent = chars.slice(0, n).join(''); rest.current!.textContent = chars.slice(n).join(''); };
    const end = () => { clearInterval(t); n = chars.length; draw(); setFull(true); };
    finish.current = end; setFull(false); draw();
    if (!cps) { end(); return; }
    let pool = 0;
    t = window.setInterval(() => { const now = performance.now(); pool += ((now - last) / 1000) * cps; last = now; while (pool >= 1 && n < chars.length) { const c = chars[n++]; pool -= /[.!?…]/.test(c) && chars[n] === ' ' ? 9 * slow : /[,;:]/.test(c) ? 4 : 1; } draw(); if (n >= chars.length) end(); }, 33);
    return () => clearInterval(t);
  }, [v, cps, slow]);
  const go = () => { if (busy || paused) return; if (!full) finish.current(); else game.next(); };
  useKeys((e) => { if ((e.key === ' ' || e.key === 'Enter') && !onControl(e)) { e.preventDefault(); if (!e.repeat) go(); } }, !paused);
  const auto = v.k === 'say' && v.auto !== undefined ? v.auto : s.autoAdvance ? 1.1 + v.text.length * 0.045 : null;
  useEffect(() => { if (auto === null || !full || paused || hidden || busy) return; const t = setTimeout(() => game.next(), auto * 1000); return () => clearTimeout(t); }, [auto, full, paused, hidden, busy, v]);
  const who = v.k === 'say' ? speaker(v.who, state) : '';
  return (
    <>
      <div className="advance" onClick={go} />
      <div className={cx('cap', v.k, v.k === 'say' && v.whisper && 'whisper', v.k === 'say' && v.who === 'you' && 'me', s.captionBg && 'bg')} onClick={go}>
        <b>{who}{v.k === 'say' && v.whisper && <small>whispering</small>}</b>
        <p aria-hidden className={v.k === 'say' && isVoice(v.who) ? 'dev' : undefined}><span ref={shown} /><span className="rest" ref={rest} /></p>
        <span className="vh" role="status">{who && `${who}: `}{v.text}</span>
        <i className={cx('more', full && !busy && auto === null && 'on')} aria-hidden />
      </div>
    </>
  );
}

export function Phone({ v }: { v: Of<'message'> }) {
  const paused = useUI((u) => !!u.overlay), ready = useAfter(350), names = Object.values(NAMES).map((n) => n.short);
  // Earlier texts from the same number stay on the phone screen.
  const [old] = useState(() => { const log = (ui().state?.log ?? []).filter((l) => l.who === v.from).map((l) => l.text); return names.includes(v.from) ? [] : log.slice(0, -1).filter((t) => t !== v.text).slice(-2); });
  const go = () => { if (ready && !paused) game.next(); };
  useEffect(() => { sfx('phone_buzz', 0.45); }, []);
  useKeys((e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !onControl(e)) { e.preventDefault(); go(); } }, !paused);
  return (
    <>
      <div className="advance" onClick={go} />
      <div className="phone" role="dialog" aria-label={`Message from ${v.from}`}>
        <header><span className="who">{v.from}</span><small>Message</small></header>
        <div className="thread">{old.map((t, i) => <p className="old" key={i}>{t}</p>)}<p className="new">{v.text}</p></div>
        <button className="btn" onClick={go}>Put the phone away<Key>Space</Key></button>
      </div>
    </>
  );
}
export function Alert({ v }: { v: Of<'alert'> }) {
  const paused = useUI((u) => !!u.overlay), flash = useUI((u) => u.settings.reduceFlash), ready = useAfter(900), go = () => { if (ready && !paused) game.next(); };
  useEffect(() => { sfx('alarm_low', 0.45); }, []);
  useKeys((e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); go(); } }, !paused);
  return (
    <div className={cx('alert', !flash && 'pulse')} role="alertdialog" aria-label="Emergency alert" onClick={go}>
      <div className="box"><h2>Emergency alert</h2><p>{v.text}</p><button className={cx('btn', 'red', !ready && 'wait')}>I understand<Key>Space</Key></button></div>
    </div>
  );
}

export function TitleCard({ v }: { v: Of<'title'> }) {
  const paused = useUI((u) => !!u.overlay), before = useUI((u) => u.profile.chapterStarts[v.chapter - 1]?.souls ?? 0), calm = useCalm();
  const ready = useAfter(1100), hidden = useHidden(), [souls, setSouls] = useState(before || v.souls), go = () => { if (ready && !paused) game.next(); };
  useEffect(() => { const t = setTimeout(() => setSouls(v.souls), calm ? 0 : 1700); return () => clearTimeout(t); }, [v, calm]);
  useEffect(() => { if (paused || hidden) return; const t = setTimeout(() => game.next(), 7500); return () => clearTimeout(t); }, [paused, hidden, v]);
  useKeys((e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); go(); } }, !paused);
  return (
    <div className="title" onClick={go} role="status">
      <div className="in">
        <p className="ch">Chapter {v.chapter}</p>
        <h1>{v.title}</h1>
        <i className="rule" aria-hidden />
        <dl><div><dt>Place</dt><dd>{v.place}</dd></div><div><dt>Time</dt><dd>{v.time}</dd></div><div className="souls"><dt>Souls aboard</dt><dd>{v.souls ? <Flaps text={String(souls)} from={String(souls)} len={Math.max(2, String(souls).length)} big /> : 'Not boarded yet'}</dd></div></dl>
      </div>
    </div>
  );
}
