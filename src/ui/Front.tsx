// What the player sees before the story: the black first screen, and the departure board.
import { useRef, useState } from 'react';
import { MANUAL_SLOTS, slotInfo, type SlotInfo } from '../engine/save';
import { CHAPTERS } from '../story/index';
import { Ask, Flaps } from './bits';
import { cx, game, onControl, playTime, plural, sfx, useKeys, useListNav, useUI } from './ui';

export function Splash() {
  const [gone, setGone] = useState(false), flash = useUI((u) => u.settings.reduceFlash);
  const start = () => { if (gone) return; setGone(true); void game.begin(); };
  useKeys((e) => { if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || /^(Tab|Shift|Control|Alt|Meta|Escape|CapsLock|F\d+)$/.test(e.key) || onControl(e)) return; e.preventDefault(); start(); });
  return (
    <main className={cx('splash', gone && 'gone')} onClick={(e) => { if (!onControl(e.nativeEvent)) start(); }}>
      <div className="col">
        <p className="phones"><svg viewBox="0 0 32 32" aria-hidden><path d="M5 20v-3a11 11 0 0 1 22 0v3M5 19h4v8H7a2 2 0 0 1-2-2zM27 19h-4v8h2a2 2 0 0 0 2-2z" /></svg>Use headphones. Play at night if you can.</p>
        <div className="warn">
          <h1>Before you start</h1>
          <p>This game has flashing light and sudden loud sounds. The story is about death, fear, and leaving people behind.</p>
          <button className="flashopt" role="switch" aria-checked={flash} onClick={() => game.setting('reduceFlash', !flash)}><i aria-hidden />Reduce flashing light</button>
        </div>
        <button className="go" onClick={start}>Click or press any key to start</button>
      </div>
    </main>
  );
}

const lastManual = (): { n: number; last: SlotInfo | null } => { const all = MANUAL_SLOTS.map(slotInfo).filter((x) => !!x); return { n: all.length, last: all.sort((a, b) => b.at - a.at)[0] ?? null }; };

export function Menu() {
  const ref = useRef<HTMLElement>(null), [ask, setAsk] = useState(false);
  const profile = useUI((u) => u.profile), quality = useUI((u) => u.settings.quality), open = useUI((u) => !!u.overlay);
  useUI((u) => (u.overlay ? 0 : u.tick)); // saves may have changed while a panel was open
  useListNav(ref, { on: !open && !ask });
  const auto = game.canContinue(), { n: saves, last } = lastManual(), starts = Object.keys(profile.chapterStarts).length;
  const rows: { id: string; t: string; info: string; st: string; go(): void; off?: boolean; hot?: boolean }[] = [
    { id: 'new', t: 'New game', info: 'Vesper International, Gate 14', st: 'Boarding', hot: !auto, go: () => (auto ? setAsk(true) : game.toCreate()) },
    { id: 'load', t: 'Load', info: last ? `Last: Chapter ${last.chapter}, ${last.name}` : 'Your saves appear here', st: saves ? plural(saves, 'save') : 'Empty', off: !saves && !auto, go: () => game.open('load') },
    { id: 'chapters', t: 'Chapter select', info: starts ? 'Play a chapter again' : 'Opens after you start a game', st: `${starts} of ${CHAPTERS.length}`, go: () => game.open('chapters') },
    { id: 'endings', t: 'Endings', info: profile.endings.length ? 'The endings you have found' : 'None found yet', st: `${profile.endings.length} of 12`, go: () => game.open('endings') },
    { id: 'settings', t: 'Settings', info: 'Graphics, sound, text and comfort', st: quality, go: () => game.open('settings') },
    { id: 'credits', t: 'Credits', info: 'Who and what made this', st: '', go: () => game.open('credits') },
    { id: 'intro', t: 'Watch intro', info: 'The film from the start', st: '1 min', go: () => void game.playIntro() },
  ];
  if (auto) rows.unshift({ id: 'continue', t: 'Continue', info: `Ch ${auto.chapter}, ${auto.place}`, st: playTime(auto.playSeconds).replace(' min', ' m'), hot: true, go: () => game.continueGame() });
  return (
    <main className="menu" ref={ref} inert={open}>
      <div className="slab">
        <h1><Flaps text="Last Flight" len={11} big /></h1>
        <p className="tag">Every decision has a price.</p>
        {ask && auto ? <Ask q={`Start again from the beginning? Your current journey (Chapter ${auto.chapter}, ${playTime(auto.playSeconds)}) will be replaced. Saves in slots 1 to 5 stay.`} yes="Start a new game" no="Keep my journey" onYes={() => game.toCreate()} onNo={() => setAsk(false)} /> : <>
          <div className="heads" aria-hidden><span>Departures</span><span>Details</span><span>Status</span></div>
          <nav aria-label="Main menu">
            {rows.map((r, i) => (
              <button key={r.id} className={cx('dep', r.hot && 'hot', r.off && 'off')} aria-disabled={r.off} onClick={() => { if (r.off) { sfx('ui_back', 0.3); return; } sfx('ui_select', 0.5); r.go(); }}>
                <Flaps text={r.t} len={14} delay={450 + i * 90} /><span className="info">{r.info}</span><Flaps className="st" text={r.st} len={8} delay={700 + i * 90} />
              </button>
            ))}
          </nav>
        </>}
      </div>
    </main>
  );
}
