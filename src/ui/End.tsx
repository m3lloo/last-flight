// The end of a chapter, of a life, and of the journey.
import { useEffect, useRef, useState } from 'react';
import { audio } from '../audio';
import type { GameState, View } from '../engine/types';
import { fates, verdicts } from '../story/fates';
import { CHAPTERS } from '../story/index';
import { ENDINGS, EVIDENCE } from '../story/lexicon';
import { Flaps, Key } from './bits';
import { Promises } from './Panels';
import { cx, game, onControl, playTime, plural, useAfter, useKeys, useListNav, useUI } from './ui';

export function ChapterEnd({ v }: { v: Extract<View, { k: 'chapterEnd' }> }) {
  const s = useUI((u) => u.state)!, replay = useUI((u) => u.replay), failed = useUI((u) => u.saveFailed), paused = useUI((u) => !!u.overlay), ready = useAfter(700), ref = useRef<HTMLDivElement>(null);
  const ch = CHAPTERS.find((c) => c.n === v.chapter), big = s.decisions.filter((d) => d.chapter === v.chapter && d.major);
  useListNav(ref, { on: !paused });
  useKeys((e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !onControl(e) && ready) { e.preventDefault(); game.next(); } }, !paused);
  return (
    <div className="chend" ref={ref}>
      <div className={cx('in', big.length > 0 && 'wide')}>
        <div><p className="ch">End of chapter {v.chapter}</p><h1>{ch?.title}</h1>
          <dl className="nums"><div><dt>Souls aboard</dt><dd><Flaps big text={String(s.souls)} len={Math.max(2, String(s.souls).length)} delay={500} /></dd></div><div><dt>Evidence found</dt><dd>{s.evidence.length}</dd></div><div><dt>Time played</dt><dd>{playTime(s.playSeconds)}</dd></div></dl>
          <div className="row"><button className="btn main" onClick={() => { if (ready) game.next(); }}>{replay ? 'Back to the main menu' : `Continue to chapter ${v.chapter + 1}`}<Key>Enter</Key></button>{!replay && <button className="btn" onClick={() => void game.toMenu()}>Main menu</button>}</div>
          <p className="saved">{replay ? 'This was a replay. Your main journey did not change.' : failed ? '' : 'Your journey is saved.'}</p></div>
        {big.length > 0 && <div><h2>What you decided</h2><ul className="decided">{big.slice(-7).map((d, i) => <li key={i}>{d.text}</li>)}</ul></div>}
      </div>
    </div>
  );
}

export function Dead({ v }: { v: Extract<View, { k: 'dead' }> }) {
  const ref = useRef<HTMLDivElement>(null), open = useUI((u) => !!u.overlay), ready = useAfter(1600);
  useListNav(ref, { on: !open });
  useEffect(() => { if (ready && !open) ref.current?.querySelector('button')?.focus({ preventScroll: true }); }, [ready, open]);
  return (
    <div className="dead" ref={ref} role="alertdialog" aria-label="You died">
      <h1>You did not make it.</h1><p>{v.cause}</p>
      <div className={cx('row', !ready && 'wait')}><button className="btn main" onClick={() => game.retry()}>Try again from the last checkpoint</button><button className="btn" onClick={() => game.open('load')}>Load a save</button><button className="btn" onClick={() => void game.toMenu()}>Main menu</button></div>
    </div>
  );
}

const STATE = { Alive: 'ok', Stayed: 'ok', Dead: 'bad', Captured: 'bad', Missing: 'dim', 'Left behind': 'dim' } as const;
export function Ending({ id }: { id: string }) {
  const s = useUI((u) => u.state), e = ENDINGS[id as keyof typeof ENDINGS] ?? { n: 0, title: id, line: '' }, [page, setPage] = useState<'title' | 'sum'>('title'), ready = useAfter(3200), open = useUI((u) => !!u.overlay);
  useKeys((k) => { if (page === 'title' && ready && (k.key === ' ' || k.key === 'Enter') && !k.repeat) { k.preventDefault(); setPage('sum'); } }, !open);
  if (page === 'title') return (
    <main className="ending" onClick={() => { if (ready) setPage('sum'); }}><div className="in"><p className="ch">Ending {e.n} of 12</p><h1>{e.title}</h1><p className="line">{e.line}</p><button className={cx('btn', !ready && 'wait')}>See your journey<Key>Enter</Key></button></div></main>
  );
  return s ? <Summary s={s} id={id} /> : null;
}

function Summary({ s, id }: { s: GameState; id: string }) {
  const ref = useRef<HTMLElement>(null), found = useUI((u) => u.profile.endings), open = useUI((u) => !!u.overlay), e = ENDINGS[id as keyof typeof ENDINGS];
  const people = fates(s), words = verdicts(s), big = s.decisions.filter((d) => d.major);
  useListNav(ref, { on: !open });
  useEffect(() => { audio.music('credits', 4); ref.current?.focus(); }, []);
  return (
    <main className="summary" ref={ref} tabIndex={-1} inert={open}>
      <header><div><p className="ch">Your journey, {s.player.name}</p><h1>{e?.title ?? id}</h1><p>{e?.line}</p></div>
        <dl className="nums"><div><dt>Endings found</dt><dd>{found.length} of 12</dd></div><div><dt>Evidence</dt><dd>{s.evidence.length} of {Object.keys(EVIDENCE).length}</dd></div><div><dt>Time played</dt><dd>{playTime(s.playSeconds)}</dd></div></dl></header>
      {words.length > 0 && <ul className="words">{words.map((w, i) => <li key={i}>{w}</li>)}</ul>}
      {people.length > 0 && <section><h2>Passenger list, Flight 702</h2><table><tbody>{people.map((p) => <tr key={p.who} className={STATE[p.state]}><th scope="row">{p.name}</th><td className="st">{p.state}</td><td>{p.line}</td></tr>)}</tbody></table></section>}
      <div className="two">
        {big.length > 0 && <section><h2>{plural(big.length, 'decision')} you cannot take back</h2><ol className="dec">{big.map((d, i) => <li key={i}><small>Chapter {d.chapter}. {d.prompt}</small>{d.text}</li>)}</ol></section>}
        <div>{Object.keys(s.promises).length > 0 && <section><h2>Promises</h2><Promises s={s} final /></section>}
          {s.evidence.length > 0 && <section><h2>Evidence you found</h2><ul className="ev">{s.evidence.map((x) => <li key={x}>{EVIDENCE[x as keyof typeof EVIDENCE]?.title ?? x}</li>)}</ul></section>}</div>
      </div>
      <footer className="row"><button className="btn main" onClick={() => game.toCreate()}>New game</button><button className="btn" onClick={() => game.open('endings')}>All endings</button><button className="btn" onClick={() => void game.toMenu()}>Main menu</button></footer>
    </main>
  );
}
