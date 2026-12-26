// The quiet layer over the 3D world: what to do, what is in reach, and how much time is left.
import { useEffect, useRef, useState } from 'react';
import type { TaskSpec, View } from '../engine/types';
import { stage } from '../three/stage';
import { Key } from './bits';
import { cx, game, plural, sfx, subscribeUI, ui, useAfter, useKeys, useUI } from './ui';

type ExploreView = Extract<View, { k: 'explore' }>;
const coarse = matchMedia('(pointer: coarse)').matches;
let taught = false, wasLocked = false;
/** Let go of the mouse on purpose, for the list of places. */
const freeMouse = () => { wasLocked = false; stage.freeMouse(); };
/** Give the mouse back to the game. */
const holdMouse = () => { stage.mouseFree = false; stage.capture(); };
/** While looking around, the browser uses the first Esc to free the mouse and does not tell the page. Open the menu then, as the player expects. */
document.addEventListener('pointerlockchange', () => {
  const was = wasLocked, u = ui(); wasLocked = !!document.pointerLockElement;
  if (was && !wasLocked && u.screen === 'playing' && !u.overlay && !u.busy && (u.view?.k === 'explore' || u.run)) game.open('pause');
});

/** Time left, as cabin windows whose shades close one by one. */
function Shades({ left, total }: { left: number; total: number }) {
  return <div className="shades" role="img" aria-label={`Time for ${plural(left, 'more thing')}`}>{Array.from({ length: Math.min(12, total) }, (_, i) => <i key={i} className={cx(i >= left && 'shut')}><b /></i>)}<span aria-hidden>{left === 0 ? 'No time left' : `Time for ${plural(left, 'more thing')}`}</span></div>;
}

export function Explore({ v }: { v: ExploreView }) {
  const focus = useUI((u) => u.focus), paused = useUI((u) => !!u.overlay), used = useUI((u) => Number(u.state?.flags[`x.${v.id}.n`] ?? 0));
  const [list, setList] = useState(false), [teach, setTeach] = useState(!taught), holdT = useRef(0), [leaving, setLeaving] = useState(false);
  const entries = [...v.talks, ...v.spots], first = entries.find((e) => v.missing.includes(e.key));
  useEffect(() => { taught = true; const t = setTimeout(() => setTeach(false), 9000); return () => clearTimeout(t); }, []);
  const toggle = (on: boolean) => { setList(on); sfx(on ? 'ui_open' : 'ui_back', 0.35); if (on) freeMouse(); else { (document.activeElement as HTMLElement | null)?.blur(); holdMouse(); } };
  const walk = (key: string) => { setList(false); (document.activeElement as HTMLElement | null)?.blur(); holdMouse(); game.goTo(key); };
  const drop = () => { clearTimeout(holdT.current); holdT.current = 0; setLeaving(false); };
  // Only keys the 3D stage does not use: Q opens the list, numbers walk to an entry, holding X moves on.
  useKeys((e) => {
    const k = e.key.toLowerCase(); if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'q') toggle(!list);
    else if (k === 'escape' && list) { e.preventDefault(); toggle(false); }
    else if (list && /^[1-9]$/.test(k)) { const x = entries[Number(k) - 1]; if (x && !x.used) walk(x.key); }
    else if (k === 'x' && v.canLeave && !holdT.current) { setLeaving(true); holdT.current = window.setTimeout(() => { drop(); game.leave(); }, 650); }
  }, !paused);
  useEffect(() => { addEventListener('keyup', drop); return () => { removeEventListener('keyup', drop); drop(); }; }, []);
  return (
    <>
      <div className="goal"><p>{v.objective}</p>{v.actionsLeft !== null && <Shades left={v.actionsLeft} total={v.actionsLeft + used} />}</div>
      <i className={cx('aim', focus && !focus.used && 'on')} aria-hidden />
      {focus && !list && <button key={focus.key} className={cx('reach', focus.used && 'used')} onClick={(e) => { e.currentTarget.blur(); game.interact(); }} disabled={focus.used}>{!coarse && !focus.used && <Key>E</Key>}<span>{focus.label}</span>{focus.used && <small>done</small>}</button>}
      {teach && !list && <p className="teach">{coarse ? 'Drag to look around. Use the list of places to walk.' : <>Click the picture to look around. Walk with <Key>W</Key><Key>A</Key><Key>S</Key><Key>D</Key>, or press <Key>Q</Key> and pick a place.</>}</p>}
      <div className="acts">
        {list && <div className="places" role="dialog" aria-label="Places and people here">
          <h2>Walk to</h2>
          <ul>{entries.map((x, i) => <li key={x.key}><button disabled={x.used} onClick={() => walk(x.key)}><span className="no" aria-hidden>{i + 1}</span><span>{x.label}</span>{x.used ? <small>done</small> : x.must && <small className="need">needed</small>}</button></li>)}</ul>
        </div>}
        <div className="row">
          <button className={cx('chip', list && 'on')} aria-expanded={list} onClick={() => toggle(!list)}>{list ? 'Close list' : 'Places and people'}<Key>Q</Key></button>
          <button className={cx('chip', 'leave', !v.canLeave && 'off', leaving && 'hold')} aria-disabled={!v.canLeave} onClick={() => (v.canLeave ? game.leave() : sfx('ui_back', 0.35))}><i aria-hidden />{v.canLeave ? v.leave : first ? `First: ${first.label}` : 'Not yet'}{v.canLeave && <Key>Hold X</Key>}</button>
        </div>
      </div>
    </>
  );
}

/** A 3D danger run. The numbers change many times per second, so they are written straight to the page. */
export function Run({ task }: { task: TaskSpec }) {
  const live = useUI((u) => !!u.run), sun = task.kind === 'sunrun', brief = !useAfter(6500);
  const bar = useRef<HTMLElement>(null), glare = useRef<HTMLDivElement>(null), word = useRef<HTMLSpanElement>(null), time = useRef<HTMLSpanElement>(null), hint = useRef<HTMLParagraphElement>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!live) return;
    const draw = () => {
      const r = ui().run; if (!r || !bar.current) return;
      const x = Math.min(1, Math.max(0, (sun ? r.exposure : r.danger) / 100)); // the stage counts 0 to 100
      bar.current.style.transform = `scaleX(${x.toFixed(3)})`; glare.current!.style.opacity = sun ? (x * x * 0.75).toFixed(2) : '0';
      const w = sun ? (x < 0.05 ? 'In the shade' : x < 0.4 ? 'Light on your skin' : x < 0.75 ? 'You are burning' : 'Get out of the light') : !r.seen ? 'Hidden' : x < 0.35 ? 'Somebody noticed something' : x < 0.7 ? 'They are looking for you' : 'They see you';
      if (word.current!.textContent !== w) word.current!.textContent = w;
      box.current!.dataset.hot = String(sun ? x >= 0.75 : x >= 0.35);
      const t = r.secondsLeft === null ? '' : String(Math.max(0, Math.ceil(r.secondsLeft))); if (time.current!.textContent !== t) time.current!.textContent = t;
      if (hint.current!.textContent !== r.hint) hint.current!.textContent = r.hint;
    };
    draw(); return subscribeUI(draw);
  }, [live, sun]);
  return (
    <>
      <div className="glare" ref={glare} aria-hidden />
      {brief && <div className="brief" role="status"><h2>{task.title}</h2><p>{task.brief}</p></div>}
      {live && <div className={cx('run', sun ? 'sun' : 'guard')} ref={box}><span className="time" ref={time} /><div className="gauge"><span ref={word} role="status" /><div><i ref={bar as never} /></div></div><p ref={hint} /></div>}
      {live && <Reach />}
    </>
  );
}
function Reach() { const f = useUI((u) => u.focus); return f && !f.used ? <button className="reach" onClick={(e) => { e.currentTarget.blur(); game.interact(); }}>{!coarse && <Key>E</Key>}<span>{f.label}</span></button> : null; }

const KIND = { evidence: 'Evidence', item: 'You took', objective: 'New goal', done: 'Done' } as const;
export function Notices() {
  const list = useUI((u) => u.notices);
  return <div className="notes" role="status">{list.map((n) => <p key={n.key} className={n.kind}><small>{KIND[n.kind]}</small>{n.text}</p>)}</div>;
}

export function TopBar({ quiet, body }: { quiet: boolean; body: boolean }) {
  const replay = useUI((u) => u.replay), hp = useUI((u) => u.state?.player.hp ?? 100), hurt = hp <= 25 ? 'You are badly hurt.' : hp <= 50 ? 'You are hurt.' : '';
  const b = (f: () => void) => (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.blur(); f(); };
  return (
    <>
      <nav className={cx('top', quiet && 'quiet')} aria-label="Game menus">{replay && <em>Replay</em>}<button onClick={b(() => game.open('log'))}>Log<Key>L</Key></button><button onClick={b(() => game.open('journal'))}>Journal<Key>J</Key></button><button onClick={b(() => game.open('pause'))}>Menu<Key>Esc</Key></button></nav>
      {hurt && body && <p className="hurt">{hurt}</p>}
    </>
  );
}

export function Fps() {
  const [n, set] = useState(0), on = useUI((u) => u.settings.showFps);
  useEffect(() => { if (!on) return; const t = setInterval(() => set(Math.round(stage.fps)), 500); return () => clearInterval(t); }, [on]);
  return on ? <p className="fps" aria-hidden>{n} fps</p> : null;
}
