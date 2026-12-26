// The frame around every task: ready beat, clock, input, sound, light, shaking and the result. One animation loop, no React work per frame.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { audio } from '../audio';
import type { TaskProps } from './index';
import { clamp, H, Inp, keyOf, lerp, probe, W, wob, type Ctx, type Game } from './kit';

const FONTS = ['400 20px "B612"', '400 20px "B612 Mono"', '700 20px "B612 Mono"', '500 20px "Saira Extra Condensed"', '600 20px "Saira Extra Condensed"'];
/** The canvas tasks are wide. On an upright phone they are laid on their side, and the player turns the phone. */
const UPRIGHT = '(orientation: portrait) and (max-width: 700px)';
const played = new Set<string>();
export interface Live extends Ctx { jolt: number; owed: number }

export function makeCtx(p: TaskProps): Live {
  const c: Live = {
    task: p.task, level: clamp(Math.round(p.task.level || 1), 1, 5), relaxed: p.relaxed, calm: p.reduceMotion, warm: 0, t: 0, left: null, limit: null, jolt: 0, owed: 0,
    rnd: Math.random, sfx: (id, o) => audio.sfx(id, o), tune: (v) => audio.radioTune(v), kick: (n) => { c.jolt = Math.max(c.jolt, n); }, fine: (s) => { c.owed += s; },
  };
  return c;
}

export function Shell({ p, c, game, children }: { p: TaskProps; c: Live; game: Game; children?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), mid = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), edge = useRef<HTMLDivElement>(null), red = useRef<HTMLDivElement>(null), clock = useRef<HTMLSpanElement>(null), clockBox = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<'ready' | 'play' | 'end'>('ready');
  const live = useRef(p); live.current = p; c.relaxed = p.relaxed; c.calm = p.reduceMotion;
  const isHold = game.clock === 'hold', wide = !children, [upright, setUpright] = useState(() => matchMedia(UPRIGHT).matches), turned = wide && upright, turn = useRef(turned); turn.current = turned;
  const giveUp = useRef(0), stopAt = useRef(false);
  useEffect(() => { const m = matchMedia(UPRIGHT), f = () => setUpright(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);

  // Fit the drawing space, or the paper, into the room that is left.
  useLayoutEffect(() => {
    const m = mid.current!, s = stage.current!, cv = canvas.current;
    const fit = () => {
      const w = m.clientWidth, h = m.clientHeight; if (!w || !h) return;
      if (!cv) { s.style.width = `${Math.min(w, 1240)}px`; s.style.height = `${Math.min(h, 860)}px`; return; }
      const k = Math.min(w / W, h / H, 1.6); s.style.width = `${Math.floor(W * k)}px`; s.style.height = `${Math.floor(H * k)}px`;
      const px = k * Math.min(window.devicePixelRatio || 1, 1.5); cv.width = Math.round(W * px); cv.height = Math.round(H * px); s.dispatchEvent(new Event('lt-repaint'));
    };
    fit(); const o = new ResizeObserver(fit); o.observe(m); return () => o.disconnect();
  }, []);

  useEffect(() => {
    const el = root.current!, st = stage.current!, cv = canvas.current, g = cv?.getContext('2d') ?? null, inp = new Inp();
    probe.game = game; probe.inp = inp; el.focus({ preventScroll: true });
    const seconds = Math.max(6, (p.task.seconds ?? game.seconds) * (isHold && p.task.seconds && p.relaxed ? 0.7 : 1));
    let raf = 0, last = 0, mode: 'ready' | 'play' | 'end' = 'ready', wait = played.has(p.task.kind) ? 1.2 : 2.8, left = seconds, acted = false, warmT = 0, sent = false, beat = 0, tick = 99, tens = -1, shownClock = '', wasPaused = false, dirty = true;
    probe.phase = 'ready';

    // ---- the still picture, repainted only when size or fonts change
    const still = document.createElement('canvas'), sg = still.getContext('2d');
    const repaint = () => { dirty = true; };
    const paint = () => { if (!cv || !sg || !g) return; dirty = false; still.width = cv.width; still.height = cv.height; sg.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); game.paint?.(sg); };
    st.addEventListener('lt-repaint', repaint); let gone = false;
    void Promise.all(FONTS.map((f) => document.fonts.load(f).catch(() => []))).then(() => { if (!gone) dirty = true; });

    // ---- hands
    const here = (e: PointerEvent) => { const r = (cv ?? st).getBoundingClientRect(); if (turn.current) return [((e.clientY - r.top) / r.height) * W, ((r.right - e.clientX) / r.width) * H] as const; return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H] as const; };
    let finger: number | null = null; const blocked = () => live.current.paused || mode === 'end';
    const down = (e: PointerEvent) => { if (blocked() || (e.pointerType === 'mouse' && e.button !== 0) || finger !== null) return; if (cv) e.preventDefault(); finger = e.pointerId; try { st.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } inp.point(...here(e), e.pointerType !== 'mouse'); inp.grab(); if (mode === 'play') acted = true; };
    const move = (e: PointerEvent) => { if (blocked() || (finger !== null && e.pointerId !== finger)) return; inp.point(...here(e), e.pointerType !== 'mouse'); };
    const up = (e: PointerEvent) => { if (e.pointerId !== finger) return; finger = null; inp.drop(); };
    const wheel = (e: WheelEvent) => { if (!cv || blocked()) return; e.preventDefault(); inp.wheel += e.deltaY; if (mode === 'play') acted = true; };
    const kd = (e: KeyboardEvent) => { const k = keyOf(e.code); if (!k || e.ctrlKey || e.altKey || e.metaKey || live.current.paused) return; e.preventDefault(); if (e.repeat || mode === 'end') return; inp.press(k); if (mode === 'play') acted = true; };
    const ku = (e: KeyboardEvent) => { const k = keyOf(e.code); if (!k) return; if (!live.current.paused) e.preventDefault(); inp.lift(k); };
    const blur = () => { inp.clear(); finger = null; };
    const target: HTMLElement = cv ? st : el; // paper tasks use their own elements, but still tell keys from mouse
    if (cv) { target.addEventListener('pointerdown', down); target.addEventListener('pointerup', up); target.addEventListener('pointercancel', up); target.addEventListener('wheel', wheel, { passive: false }); } else target.addEventListener('pointerdown', () => { if (!blocked() && mode === 'play') acted = true; inp.mode = 'pointer'; });
    window.addEventListener('pointermove', move); window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);

    const step = (dt: number) => {
      if (mode === 'ready') { wait -= dt; if (inp.any && wait < 2.2) wait = 0; if (wait <= 0) { mode = 'play'; played.add(p.task.kind); probe.phase = 'play'; setPhase('play'); inp.endFrame(); audio.sfx('switch', { vol: 0.4 }); } return; }
      if (mode === 'end') { c.t += dt; wait -= dt; if (wait <= 0 && !sent) { sent = true; probe.phase = 'sent'; const r = game.done!; live.current.onDone({ win: r.win, score: Math.round(r.score * 100) / 100 }); } return; }
      if (stopAt.current) game.quit();
      probe.before?.(dt); game.mode = inp.mode; c.t += dt;
      // The clock and the dangers wait for the first move, but never longer than four seconds.
      if (acted || c.t > 4) { warmT += dt; c.warm = clamp(warmT / 1.5 + 0.001); }
      const timed = isHold || !c.relaxed; c.limit = timed ? seconds : null;
      if (timed && c.warm > 0) left -= dt; if (c.owed) { if (timed && !isHold) left -= c.owed; c.owed = 0; } c.left = timed ? Math.max(0, left) : null;
      game.update(dt, inp); inp.endFrame();
      if (!game.done && timed && left <= 0) game.timeout();
      if (game.done) { mode = 'end'; probe.phase = 'end'; wait = game.done.win ? 1.7 : 2.1; c.tune(null); setPhase('end'); }
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
      if (live.current.paused) { if (!wasPaused) { wasPaused = true; inp.clear(); finger = null; c.tune(null); } return; } wasPaused = false;
      for (let i = 0; i < probe.speed; i++) step(dt);
      // ---- picture
      if (g && cv) {
        if (dirty) paint(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(still, 0, 0); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); game.draw?.(g);
        const dark = clamp((1 - game.light) * 0.75 + (mode === 'end' && !game.done?.win ? 0.35 : 0)); if (dark > 0.01) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(5,7,10,${dark.toFixed(3)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
      }
      game.frame?.();
      c.jolt *= Math.exp(-dt * 7); const j = c.calm ? 0 : c.jolt * 13 + Math.max(0, game.danger - 0.55) * 2.2;
      st.style.transform = j > 0.15 && mode !== 'end' ? `translate3d(${(wob(now / 34, 1) * j).toFixed(1)}px,${(wob(now / 31, 2) * j).toFixed(1)}px,0)` : '';
      const time = c.limit && !isHold && c.left !== null ? clamp(1 - c.left / Math.max(10, c.limit * 0.35)) : 0, heat = mode === 'play' ? Math.max(game.danger, time * 0.8) : 0;
      if (edge.current) edge.current.style.opacity = (0.25 + heat * 0.75).toFixed(2); if (red.current) red.current.style.opacity = (Math.max(0, heat - 0.5) * 0.9 * (c.calm ? 1 : 0.82 + 0.18 * Math.sin(now / 140))).toFixed(2);
      if (mode !== 'play') return;
      const t10 = Math.round((0.45 + heat * 0.5) * 10) / 10; if (t10 !== tens) { tens = t10; audio.tension(t10); }
      beat -= dt; if (heat > 0.5 && beat <= 0) { beat = lerp(1.15, 0.55, heat); audio.sfx('heartbeat', { vol: 0.25 + heat * 0.4 }); }
      if (c.left !== null) {
        const s = Math.ceil(c.left), txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (txt !== shownClock && clock.current && clockBox.current) { shownClock = txt; clock.current.textContent = txt; clockBox.current.dataset.low = String(!isHold && s <= 8); }
        if (!isHold && s <= 6 && s < tick && s > 0) { tick = s; audio.sfx('timer_tick', { vol: 0.35 + (6 - s) * 0.1 }); }
      } else if (shownClock !== '-') { shownClock = '-'; if (clock.current && clockBox.current) { clock.current.textContent = 'No limit'; clockBox.current.dataset.low = 'false'; } }
    };
    raf = requestAnimationFrame((n) => { last = n; frame(n); });
    return () => {
      gone = true; cancelAnimationFrame(raf); clearTimeout(giveUp.current); c.tune(null); if (probe.game === game) { probe.game = null; probe.inp = null; }
      st.removeEventListener('lt-repaint', repaint); target.removeEventListener('pointerdown', down); target.removeEventListener('pointerup', up); target.removeEventListener('pointercancel', up); target.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', move); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur);
    };
    // One loop per task. Everything that may change is read through `live`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const first = p.task.seconds ?? game.seconds, r = game.done, drop = () => clearTimeout(giveUp.current);
  return (
    <div className={turned ? 'lt lt-turn' : 'lt'} ref={root} tabIndex={-1} data-phase={phase} data-calm={p.reduceMotion} role="group" aria-label={p.task.title}>
      <div className="lt-edge" ref={edge} /><div className="lt-red" ref={red} />
      <header className="lt-head">
        <div><h2>{p.task.title}</h2>{p.task.brief && <p>{p.task.brief}</p>}</div>
        <div className="lt-clock" ref={clockBox}><small>{isHold ? 'Hold on for' : 'Time left'}</small><span ref={clock}>{p.relaxed && !isHold ? 'No limit' : `${Math.floor(Math.round(first) / 60)}:${String(Math.round(first) % 60).padStart(2, '0')}`}</span></div>
      </header>
      <div className="lt-mid" ref={mid}>
        <div className="lt-stage" ref={stage} data-kind={p.task.kind}>{children ?? <canvas ref={canvas} aria-hidden="true" />}</div>
        {phase === 'ready' && <div className="lt-ready"><b>Get ready</b><span>{game.how}</span>{turned && <span className="lt-tip">Turn your phone on its side.</span>}</div>}
        {phase === 'end' && r && <div className="lt-result" data-win={r.win} role="status"><b>{r.word}</b><span>{r.line}</span></div>}
      </div>
      <footer className="lt-foot">
        <p>{game.how}</p>
        {p.relaxed && !isHold && <button type="button" className="lt-stop" onPointerDown={() => { drop(); giveUp.current = window.setTimeout(() => { stopAt.current = true; }, 700); }} onPointerUp={drop} onPointerLeave={drop} onClick={(e) => { if (e.detail === 0) stopAt.current = true; }}>Hold to give up</button>}
        <ul><li className="lt-hand"><svg viewBox="0 0 20 26" aria-hidden="true"><path d="M3 2v18l4.6-4 3 7.4 3.3-1.4-3-7.2H17z" /></svg>{game.hand}</li>
          {game.keys.map(([caps, does]) => <li key={does}>{caps.map((k) => <kbd key={k}>{k}</kbd>)}<span>{does}</span></li>)}</ul>
      </footer>
    </div>
  );
}
