// The visible paper for scan and deduce. React draws on real changes only, everything that moves is set through refs.
import { useEffect, useReducer, useRef, useState, type CSSProperties, type PointerEvent as PE } from 'react';
import { seeded, type Game } from './kit';
import { Deduce, Scan } from './papers';

/** Torn outline in percent. Straight at the top, ragged at the right and bottom. */
function torn(seed: number, side = 0.7, foot = 1.6): string {
  const r = seeded(seed), p = ['0% 0%', '100% 0%']; for (let y = 4; y < 98; y += 3 + r() * 4) p.push(`${(100 - r() * side).toFixed(2)}% ${y.toFixed(1)}%`);
  for (let x = 99; x > 0; x -= 1.6 + r() * 3.2) p.push(`${x.toFixed(1)}% ${(100 - r() * foot).toFixed(2)}%`); p.push('0% 99%'); return `polygon(${p.join(',')})`;
}
/** Redraws the component whenever the game says something changed. */
function useVersion(game: Scan | Deduce, each: () => void): void {
  const [, draw] = useReducer((n: number) => n + 1, 0), seen = useRef(game.version), fn = useRef(each); fn.current = each;
  useEffect(() => { game.frame = () => { if (game.version !== seen.current) { seen.current = game.version; draw(); } fn.current(); }; return () => { game.frame = null; }; }, [game]);
}

export function ScanView({ game: base, paused }: { game: Game; paused: boolean }) {
  const game = base as Scan, page = useRef<HTMLDivElement>(null), dark = useRef<HTMLDivElement>(null), wrap = useRef<HTMLDivElement>(null), marks = useRef<(SVGSVGElement | null)[]>([]), rows = useRef<(HTMLButtonElement | null)[]>([]);
  const lv = game.c.level, off = game.c.relaxed, shape = useRef(torn(31)).current;
  useVersion(game, () => {
    game.rows.forEach((r, i) => { const m = marks.current[i]; if (m && r.state === 'open') m.style.clipPath = `inset(-40% ${(100 - r.mark * 100).toFixed(1)}% -40% 0)`; });
    const el = rows.current[game.sel]; if (game.mode === 'keys' && el) { game.aim.x = el.offsetLeft + Math.min(330, el.offsetWidth * 0.42); game.aim.y = el.offsetTop + el.offsetHeight / 2; }
    if (dark.current) { dark.current.style.transform = `translate3d(${game.lamp.x.toFixed(1)}px,${game.lamp.y.toFixed(1)}px,0) translate(-50%,-50%)`; dark.current.style.opacity = off ? '0' : String(Math.min(1, 1.35 - game.light * 0.35)); }
    if (wrap.current) wrap.current.style.opacity = game.light < 0.9 ? String(0.55 + game.light * 0.45) : '1';
  });
  const look = (e: PE) => { if (paused) return; const r = page.current!.getBoundingClientRect(); game.aim.x = e.clientX - r.left; game.aim.y = e.clientY - r.top; };
  const letGo = () => { game.grip = -1; };
  return (
    <div className="lt-scan" ref={wrap} onPointerMove={look} onPointerUp={letGo} onPointerCancel={letGo} onPointerLeave={letGo}>
      <div className="lt-page" ref={page} style={{ clipPath: shape, '--n': game.rows.length } as CSSProperties}>
        <div className="lt-page-top"><b>{game.c.task.title}</b><span>Page 1 of 1</span></div>
        <div className="lt-rows">
          {game.rows.map((r, i) => (
            <button type="button" key={i} tabIndex={-1} ref={(e) => { rows.current[i] = e; }} data-state={r.state} data-sel={game.mode === 'keys' && game.sel === i}
              onPointerDown={(e) => { if (paused || e.button !== 0) return; look(e); game.sel = i; game.grip = i; }} onPointerLeave={letGo} onContextMenu={(e) => e.preventDefault()}>
              <i>{i + 1}</i><span>{r.text}</span>{r.state === 'missed' && <em>This line is right</em>}
              <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" ref={(e) => { marks.current[i] = e; }} style={{ clipPath: `inset(-40% ${r.state === 'found' ? 0 : 100}% -40% 0)` }}><path d={`M0.5 ${5 + (i % 3) - 1} C 12 ${2 + (i % 2) * 5}, 30 ${8 - (i % 4)}, 48 5 S 78 ${3 + (i % 3) * 2}, 99 ${4 + (i % 2) * 2}`} vectorEffect="non-scaling-stroke" /></svg>
            </button>))}
        </div>
        {!off && <div className="lt-dark" ref={dark} style={{ '--r': `${[250, 215, 185, 160, 140][lv - 1]}px`, '--k': [0.62, 0.72, 0.8, 0.86, 0.9][lv - 1] } as CSSProperties} />}
      </div>
      <div className="lt-tally" role="status"><span><b>{game.found}</b> of {game.total} found</span>
        <span className="lt-pencils" aria-hidden="true">{Array.from({ length: game.allowed + 1 }, (_, i) => <svg key={i} viewBox="0 0 64 12" data-gone={i >= game.allowed + 1 - game.mistakes}><path className="w" d="M2 2h44v8H2z" /><path className="t" d="M46 2l16 4-16 4z" /><path className="l" d="M57 4.7l5 1.3-5 1.3z" /></svg>)}</span>
        <span>{game.allowed - game.mistakes <= 0 ? 'One more mistake ends it' : `${game.allowed - game.mistakes} ${game.allowed - game.mistakes === 1 ? 'mistake' : 'mistakes'} allowed`}</span></div>
    </div>);
}

export function DeduceView({ game: base, paused }: { game: Game; paused: boolean }) {
  const game = base as Deduce, lamp = useRef<HTMLDivElement>(null), say = useRef<HTMLSpanElement>(null), quiet = useRef<HTMLSpanElement>(null), n = game.clues.length, shapes = useRef(game.clues.map((_, i) => torn(41 + i * 7, 1.4, 3.4))).current;
  const [narrow, setNarrow] = useState(() => innerWidth < 640); game.cols = narrow ? (n > 3 ? 2 : 1) : n <= 2 ? n : n === 4 ? 2 : 3;
  useEffect(() => { const f = () => setNarrow(innerWidth < 640); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  useVersion(game, () => {
    if (lamp.current) lamp.current.style.opacity = game.light.toFixed(3); if (say.current) say.current.style.transform = `scaleX(${Math.min(1, game.say).toFixed(3)})`; if (quiet.current) quiet.current.style.transform = `scaleX(${Math.min(1, game.quiet).toFixed(3)})`;
  });
  const drop = () => { game.grip = null; }, keys = game.mode === 'keys', left = game.need - game.picked.length;
  return (
    <div className="lt-desk" onPointerUp={drop} onPointerCancel={drop} onPointerLeave={drop}>
      <div className="lt-pool" ref={lamp} />
      <div className="lt-claim"><small>What you must prove</small><b>{game.claim}</b></div>
      <div className="lt-clues" style={{ '--cols': game.cols } as CSSProperties}>
        {game.clues.map((k, i) => { const at = game.picked.indexOf(i); return (
          <button type="button" key={i} tabIndex={-1} data-state={k.state} data-on={at >= 0} data-sel={keys && game.sel === i} aria-pressed={at >= 0} style={{ '--a': `${[-1.6, 1.1, -0.7, 1.8, -1.2, 0.8, -1.9][i % 7]}deg` } as CSSProperties}
            onPointerDown={(e) => { if (paused || e.button !== 0) return; game.sel = i; game.choose(i); }}>
            <span style={{ clipPath: shapes[i] }}>{k.text}</span>
            {at >= 0 && k.state !== 'wrong' && <svg className="lt-clip" viewBox="0 0 22 46" aria-hidden="true"><path d="M6 12v24a5 5 0 0 0 10 0V9a7 7 0 0 0-14 0v26" /></svg>}
            {k.state === 'wrong' && <em>This proves nothing</em>}
          </button>); })}
      </div>
      <div className="lt-speak">
        <button type="button" tabIndex={-1} className="lt-hold" disabled={!game.ready} data-sel={keys && game.sel === n} onPointerDown={(e) => { if (!paused && e.button === 0) { game.sel = n; game.grip = 'say'; } }} onPointerLeave={drop}><span ref={say} /><b>{game.ready ? 'Hold to say it' : left === 1 ? 'Choose one more' : `Choose ${left} clues`}</b></button>
        <p role="status">{game.tries === 1 ? 'They will not listen to another mistake.' : game.tries === game.maxTries ? 'They are listening.' : 'They are not sure about you now.'}</p>
        <button type="button" tabIndex={-1} className="lt-hold lt-soft" data-sel={keys && game.sel === n + 1} onPointerDown={(e) => { if (!paused && e.button === 0) { game.sel = n + 1; game.grip = 'quiet'; } }} onPointerLeave={drop}><span ref={quiet} /><b>Say nothing</b></button>
      </div>
    </div>);
}
