// Everything that opens over the game: pause, journal, log, saves, settings, chapters, endings, credits.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { audio } from '../audio';
import type { Overlay } from '../game/api';
import { MANUAL_SLOTS, slotInfo, type Settings, type SlotId, type SlotInfo } from '../engine/save';
import type { CharStatus, GameState, ResKey } from '../engine/types';
import { NAMES, type CharId } from '../story/catalog';
import { CHAPTERS } from '../story/index';
import { ENDINGS, EVIDENCE, ITEMS, PROMISES } from '../story/lexicon';
import { stage } from '../three/stage';
import { Ask, Flaps, Key, Portrait, Seg, Slider, Switch } from './bits';
import { cx, game, nice, playTime, sfx, ui, useListNav, useUI, when } from './ui';

let trail = false; // opened from the pause menu, so "back" returns there
const fromPause = (o: Exclude<Overlay, null>) => { trail = true; game.open(o); };
export const goBack = (): void => { const u = ui(); if (trail && u.screen === 'playing' && u.overlay !== 'pause') { trail = false; game.open('pause'); } else { trail = false; game.close(); } };

export function Panels() {
  const o = useUI((u) => u.overlay);
  useEffect(() => { if (!o) trail = false; }, [o]);
  switch (o) {
    case 'pause': return <Pause />; case 'journal': return <Journal />; case 'log': return <Log />; case 'save': return <Saves mode="save" />; case 'load': return <Saves mode="load" />;
    case 'settings': return <SettingsSheet />; case 'chapters': return <Chapters />; case 'endings': return <Endings />; case 'credits': return <Credits />; default: return null;
  }
}

/** One frame for every panel: title and way back on top, sections on the left, content on the right. */
function Sheet<T extends string>({ title, tabs, tab, onTab, children, className, read }: { title: string; /** Nothing to press inside, so the arrow keys scroll. */ read?: boolean; tabs?: { id: T; t: string; n?: number }[]; tab?: T; onTab?(t: T): void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null);
  useListNav(ref, { trap: true });
  useLayoutEffect(() => { if (body.current) body.current.scrollTop = 0; }, [tab]);
  return (
    <div className={cx('sheetp', className)} role="dialog" aria-modal aria-label={title} ref={ref}>
      <header><h1>{title}</h1><button className="btn" onClick={goBack}>Back<Key>Esc</Key></button></header>
      <div className={cx('frame', !tabs && 'solo')}>
        {tabs && <nav role="tablist" aria-label={title}>{tabs.map((t) => <button key={t.id} role="tab" aria-selected={t.id === tab} data-first={t.id === tab || undefined} onClick={() => { onTab!(t.id); sfx('ui_select', 0.35); }}>{t.t}{!!t.n && <small>{t.n}</small>}</button>)}</nav>}
        <div className="body" ref={body} role={tabs ? 'tabpanel' : undefined} aria-label={read ? title : undefined} tabIndex={read ? 0 : -1} data-scroll={read || undefined} data-first={read && !tabs ? true : undefined}>{children}</div>
      </div>
    </div>
  );
}
const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;

// ---------------------------------------------------------------- pause
function Pause() {
  const ref = useRef<HTMLDivElement>(null), s = useUI((u) => u.state), replay = useUI((u) => u.replay), [ask, setAsk] = useState(false);
  useListNav(ref, { trap: true });
  if (!s) return null;
  const ch = CHAPTERS.find((c) => c.n === s.chapter), goal = s.objectives.filter((o) => !o.done).at(-1);
  const rows: [string, () => void, boolean?][] = [['Resume', goBack], ['Journal', () => fromPause('journal')], ['Dialogue log', () => fromPause('log')], ['Save', () => fromPause('save'), replay], ['Load', () => fromPause('load')], ['Settings', () => fromPause('settings')], ['Main menu', () => setAsk(true)]];
  return (
    <div className="pause" role="dialog" aria-modal aria-label="Paused" ref={ref}>
      <div className="left">
        <h1>Paused</h1>
        {ask ? <Ask q={replay ? 'Leave this replay and go to the main menu?' : 'Go to the main menu? Your place is saved, and Continue brings you back here.'} yes="Main menu" no="Stay" onYes={() => void game.toMenu()} onNo={() => setAsk(false)} />
          : <nav>{rows.map(([t, go, off], i) => <button key={t} data-first={i === 0 || undefined} disabled={off} onClick={go}>{t}{off && <small>not in a replay</small>}</button>)}</nav>}
      </div>
      <dl className="where">
        <div><dt>Chapter {s.chapter}</dt><dd>{ch ? nice(ch.title) : ''}</dd></div><div><dt>Place</dt><dd>{ch?.place}</dd></div>
        <div><dt>Goal</dt><dd>{goal?.text ?? 'Stay alive.'}</dd></div><div><dt>Time played</dt><dd>{playTime(s.playSeconds)}</dd></div>
      </dl>
    </div>
  );
}

// ---------------------------------------------------------------- journal
const STATUS: Record<CharStatus, string> = { unmet: '', aboard: 'Travelling with us', nearby: 'With us', separated: 'Separated from us', missing: 'Missing', captured: 'Taken', dead: 'Dead', left: 'Went another way' };
/** The story marks Jonah as missing before anybody knows he exists, so a person appears only when the player has met or heard of them. */
const heardOf = (s: GameState, c: CharId): boolean => {
  if (s.chars[c].status === 'unmet') return false;
  if (s.chars[c].status !== 'missing') return true;
  const n = NAMES[c].short; return s.log.some((l) => l.who === n || l.text.includes(n)) || s.journal.some((j) => j.text.includes(n)) || s.decisions.some((d) => (d.prompt + d.text).includes(n)) || c !== 'jonah';
};
const RES: { k: ResKey; t: string; d: string }[] = [
  { k: 'fuel', t: 'Fuel', d: 'Each flight burns 2 or 3' }, { k: 'food', t: 'Food', d: 'Packs for everyone' }, { k: 'water', t: 'Water', d: 'Bottles for everyone' },
  { k: 'medicine', t: 'Medicine', d: 'Doses' }, { k: 'parts', t: 'Repair parts', d: 'For the plane and machines' }, { k: 'battery', t: 'Batteries', d: 'For radios and torches' },
];
const mood = (m: number) => (m >= 75 ? 'People believe we can make it.' : m >= 55 ? 'Tired, but still together.' : m >= 35 ? 'Tense. People whisper in small groups.' : m >= 18 ? 'Close to breaking.' : 'Nobody trusts anybody.');

function Journal() {
  const tab = useUI((u) => u.journalTab), s = useUI((u) => u.state)!;
  const people = (Object.keys(NAMES) as CharId[]).filter((c) => heardOf(s, c));
  const tabs = [{ id: 'objectives', t: 'Goals', n: s.objectives.filter((o) => !o.done).length }, { id: 'people', t: 'People' }, { id: 'inventory', t: 'Inventory' }, { id: 'evidence', t: 'Evidence', n: s.evidence.length }, { id: 'decisions', t: 'Decisions' }, { id: 'map', t: 'Map' }, { id: 'notes', t: 'Notes' }] as const;
  return (
    <Sheet title="Journal" tabs={[...tabs]} tab={tab} onTab={(t) => game.setTab(t)} read={tab !== 'people'} className="journal">
      {tab === 'objectives' && <Goals s={s} />}{tab === 'people' && <People s={s} list={people} />}{tab === 'inventory' && <Inventory s={s} />}{tab === 'evidence' && <Evidence s={s} />}
      {tab === 'decisions' && <Decisions s={s} />}{tab === 'map' && <RouteMap chapter={s.chapter} />}{tab === 'notes' && <Notes s={s} />}
    </Sheet>
  );
}
function Goals({ s }: { s: GameState }) {
  const open = s.objectives.filter((o) => !o.done).reverse(), done = s.objectives.filter((o) => o.done).reverse();
  return <>{open.length ? <ul className="goals">{open.map((o) => <li key={o.id}>{o.text}</li>)}</ul> : <Empty>No open goal. Go on with the story.</Empty>}{done.length > 0 && <><h2>Done</h2><ul className="goals done">{done.map((o) => <li key={o.id}>{o.text}</li>)}</ul></>}
    {Object.keys(s.promises).length > 0 && <><h2>Promises</h2><Promises s={s} /></>}</>;
}
export const Promises = ({ s, final }: { s: GameState; final?: boolean }) => <ul className="proms">{Object.entries(s.promises).map(([id, st]) => <li key={id} className={st}><span>{PROMISES[id as keyof typeof PROMISES] ?? id}</span><small>{st === 'kept' ? 'Kept' : st === 'broken' ? 'Broken' : final ? 'Unfinished' : 'Open'}</small></li>)}</ul>;

function People({ s, list }: { s: GameState; list: CharId[] }) {
  const [who, setWho] = useState<CharId | null>(list[0] ?? null);
  if (!who) return <Empty>You have not met anyone yet.</Empty>;
  const p = NAMES[who], st = s.chars[who], has = (t: string) => t.includes(p.short), gone = st.status === 'dead';
  const proofs = s.evidence.map((id) => EVIDENCE[id as keyof typeof EVIDENCE]).filter((e) => e && has(e.title + ' ' + e.text)), notes = s.journal.filter((j) => has(j.text)), choices = s.decisions.filter((d) => has(d.prompt + ' ' + d.text)).slice(-4);
  return (
    <div className="people">
      <ul>{list.map((c) => <li key={c}><button aria-pressed={c === who} onClick={() => { setWho(c); sfx('ui_move', 0.25); }}><Portrait who={c} faded={s.chars[c].status === 'dead'} /><span>{NAMES[c].name}{s.chars[c].status !== 'aboard' && <small>{STATUS[s.chars[c].status]}</small>}</span></button></li>)}</ul>
      <article>
        <div className="id"><Portrait who={who} faded={gone} /><div><h2>{p.name}</h2><p>{p.role}, {p.age}</p><p className={cx('st', st.status)}>{STATUS[st.status]}</p></div></div>
        {st.note && <p>{st.note}</p>}
        {(proofs.length > 0 || notes.length > 0 || choices.length > 0) ? <h3>What I know</h3> : <Empty>I do not know much about {p.short} yet.</Empty>}
        <ul className="know">{notes.map((n, i) => <li key={`n${i}`}>{n.text}</li>)}{proofs.map((e) => <li key={e.title}><b>{e.title}.</b> {e.text}</li>)}{choices.map((d) => <li key={d.id}>I chose: {d.text}</li>)}</ul>
      </article>
    </div>
  );
}
function Inventory({ s }: { s: GameState }) {
  return <>
    <h2 className="top0">I carry</h2>
    {s.items.length ? <ul className="cards">{s.items.map((id) => { const x = ITEMS[id as keyof typeof ITEMS]; return <li key={id}><b>{x?.title ?? id}</b><p>{x?.text}</p></li>; })}</ul> : <Empty>My pockets are empty, except for a phone and a boarding pass.</Empty>}
    <h2>We share</h2>
    <ul className="stock">{RES.map((r) => <li key={r.k} className={cx(s.res[r.k] <= 1 && 'low')}><b>{s.res[r.k]}</b><span>{r.t}<small>{s.res[r.k] === 0 ? 'None left' : r.d}</small></span></li>)}</ul>
    <h2>The group</h2><p>{mood(s.morale)}</p>
  </>;
}
function Evidence({ s }: { s: GameState }) {
  if (!s.evidence.length) return <Empty>No evidence yet. Look closely at rooms, papers and bags.</Empty>;
  return <ul className="files">{[...s.evidence].reverse().map((id) => { const e = EVIDENCE[id as keyof typeof EVIDENCE]; return <li key={id}><h2>{e?.title ?? id}</h2><p>{e?.text}</p></li>; })}</ul>;
}
function Decisions({ s }: { s: GameState }) {
  if (!s.decisions.length) return <Empty>You have not decided anything yet.</Empty>;
  const ch = [...new Set(s.decisions.map((d) => d.chapter))].reverse();
  return <>{ch.map((n) => <section key={n} className="dec"><h2>Chapter {n}</h2><ol>{s.decisions.filter((d) => d.chapter === n).map((d, i) => <li key={i} className={cx(d.major && 'big')}><small>{d.prompt}</small>{d.text}</li>)}</ol></section>)}</>;
}
function Notes({ s }: { s: GameState }) {
  if (!s.journal.length) return <Empty>Nothing written yet.</Empty>;
  const ch = [...new Set(s.journal.map((d) => d.chapter))].reverse();
  return <>{ch.map((n) => <section key={n} className="diary"><h2>Chapter {n}</h2>{s.journal.filter((j) => j.chapter === n).map((j, i) => <p key={i}>{j.text}</p>)}</section>)}</>;
}

/** The route always runs west (to the left), and the daylight always follows from the right. */
const STOPS = [{ ch: 1, t: 'Vesper', d: 'Day 1', x: 826, y: 232 }, { ch: 3, t: 'Calder', d: 'Night 1', x: 690, y: 176 }, { ch: 4, t: 'Ironhaven', d: 'Night 2', x: 566, y: 206 }, { ch: 5, t: 'Saint Oran', d: 'Night 3', x: 442, y: 262 }, { ch: 6, t: 'Blackridge', d: 'Night 4', x: 318, y: 206 }, { ch: 7, t: 'Haven Point', d: 'Night 5', x: 196, y: 146 }, { ch: 8, t: 'The Meridian', d: 'Night 6', x: 76, y: 92 }];
function RouteMap({ chapter }: { chapter: number }) {
  const at = STOPS.filter((p) => p.ch <= chapter).length - 1, flying = chapter === 2, here = flying ? { x: 758, y: 198 } : STOPS[at], sun = here.x + (chapter === 1 ? 96 : 74);
  const path = (list: { x: number; y: number }[]) => list.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('');
  return (
    <div className="map">
      <svg viewBox="0 0 900 350" role="img" aria-label={`We are ${flying ? 'in the air, west of Vesper' : `at ${STOPS[at].t}`}. Daylight follows from the east.`}>
        <path className="sun" d={`M${sun} 0Q${sun - 34} 175 ${sun} 350H900V0z`} />
        <path className="todo" d={path([here, ...STOPS.slice(at + 1)])} /><path className="gone" d={path([...STOPS.slice(0, at + 1), here])} />
        {STOPS.map((p, i) => <g key={p.t} transform={`translate(${p.x} ${p.y})`} className={cx(i <= at ? 'seen' : 'unseen', i === at && !flying && 'here', p.x > sun && 'lit')}><circle r={i <= at ? 5 : 3.500} />{i <= at && <><text y={i === at && !flying ? 40 : 28}>{p.t}</text><text className="d" y={i === at && !flying ? 58 : 46}>{p.d}</text></>}</g>)}
        <path className="plane" transform={`translate(${here.x} ${here.y - 24})`} d="M-15 0L-9-2.600H-1L4-13H7.500L5-2.600H11L14-7H16.500L15 0L16.500 7H14L11 2.600H5L7.500 13H4L-1 2.600H-9z" />
        <text className="lab" x="884" y="28">DAYLIGHT</text><text className="lab w" x="16" y="334">WEST</text>
      </svg>
      <ol>{STOPS.map((p, i) => <li key={p.t} className={cx(i <= at ? 'seen' : 'unseen', i === at && 'here')}><b>{i <= at ? p.t : 'Unknown'}</b><small>{i === at ? (flying ? 'Left behind. In the air now' : 'We are here') : i < at ? p.d : ''}</small></li>)}</ol>
      <p>{chapter === 1 ? 'Everyone wants to go west.' : 'We fly west at night. By day we hide.'}</p>
    </div>
  );
}

function Log() {
  const s = useUI((u) => u.state), end = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { end.current?.scrollIntoView(); }, []);
  return <Sheet title="Dialogue log" className="log" read>{s?.log.length ? <dl>{s.log.map((l, i) => <div key={i} className={cx(!l.who && 'thought')}><dt>{l.who !== s.log[i - 1]?.who && l.who}</dt><dd>{l.text}</dd></div>)}</dl> : <Empty>Nobody has spoken yet.</Empty>}<div ref={end} /></Sheet>;
}

// ---------------------------------------------------------------- saves
function Saves({ mode }: { mode: 'save' | 'load' }) {
  const playing = useUI((u) => u.screen === 'playing' && u.view?.k !== 'dead'), replay = useUI((u) => u.replay); useUI((u) => u.tick);
  const [ask, setAsk] = useState<{ q: string; yes: string; go(): void } | null>(null), [saved, setSaved] = useState<SlotId | null>(null);
  const slots: { id: SlotId; t: string }[] = [...(mode === 'load' ? [{ id: 'auto' as const, t: 'Auto' }] : []), ...MANUAL_SLOTS.map((id, i) => ({ id, t: String(i + 1) }))];
  const use = (id: SlotId, x: SlotInfo | null) => {
    if (mode === 'save') { const go = () => { game.save(id); setSaved(id); setAsk(null); }; if (x && id !== saved) setAsk({ q: `Replace the save from ${when(x.at)} (Chapter ${x.chapter}, ${x.name})?`, yes: 'Replace it', go }); else go(); }
    else if (x) { const go = () => game.load(id); if (playing) setAsk({ q: 'Load this save? You leave the place where you are now.', yes: 'Load it', go }); else go(); }
  };
  return (
    <Sheet title={mode === 'save' ? 'Save game' : 'Load game'} className="saves">
      {ask && <Ask q={ask.q} yes={ask.yes} onYes={ask.go} onNo={() => setAsk(null)} />}
      {mode === 'save' && replay ? <Empty>A replay does not use save slots, so your main journey stays safe.</Empty> : !ask && <ul>{slots.map(({ id, t }) => { const x = slotInfo(id); return (
        <li key={id}>
          <button className="slot" disabled={mode === 'load' && !x} onClick={() => use(id, x)}>
            <b className="no">{t}</b>
            {x ? <><span className="a">{`Chapter ${x.chapter}: ${nice(x.chapterTitle)}`}<small>{x.place}</small></span><span className="b">{x.name}<small>{playTime(x.playSeconds)} played</small></span><span className="c">{saved === id ? 'Saved' : when(x.at)}<small>{x.souls ? `${x.souls} aboard` : 'Before boarding'}</small></span></> : <span className="a none">{mode === 'save' ? 'Empty. Save here' : 'Empty'}</span>}
          </button>
          {x && id !== 'auto' && <button className="del" aria-label={`Delete save ${t}`} onClick={() => setAsk({ q: `Delete save ${t}? This cannot be undone.`, yes: 'Delete it', go: () => { game.removeSave(id); if (saved === id) setSaved(null); setAsk(null); } })}>Delete</button>}
        </li>); })}</ul>}
      <p className="hint">Saves are kept in this browser only. Clearing the browser data deletes them.</p>
    </Sheet>
  );
}

// ---------------------------------------------------------------- settings
const QUALITY: { v: Settings['quality']; t: string; d: string }[] = [
  { v: 'auto', t: 'Auto', d: 'The game tests your computer and picks for you.' }, { v: 'low', t: 'Low', d: 'Simple light and fewer details. For old or weak computers.' },
  { v: 'medium', t: 'Medium', d: 'Good light and shadows. For most laptops.' }, { v: 'high', t: 'High', d: 'Full detail and film effects. For gaming computers.' },
];
const pct = (v: number) => `${Math.round(v * 100)}%`;
type Tab = 'graphics' | 'sound' | 'text' | 'comfort' | 'controls'; let lastTab: Tab = 'graphics';
function Speed() {
  const [x, set] = useState({ q: stage.activeQuality, f: stage.fps });
  useEffect(() => { const t = setInterval(() => set({ q: stage.activeQuality, f: stage.fps }), 700); return () => clearInterval(t); }, []);
  return <p className="speed">Now running on <b>{x.q}</b>, at <b>{Math.round(x.f)}</b> frames per second.{x.f > 0 && x.f < 28 && ' That is slow. Try Low.'}</p>;
}
function SettingsSheet() {
  const s = useUI((u) => u.settings), [tab, setTab] = useState<Tab>(lastTab), set = game.setting;
  // The pause menu mutes everything. Volumes can only be judged when they are heard.
  useEffect(() => { audio.suspend(false); }, []);
  const vol = (k: 'master' | 'music' | 'sfx' | 'ambience', label: string) => <Slider label={label} value={s[k]} show={pct} onChange={(v) => set(k, v)} onDone={() => { if (k === 'sfx' || k === 'master') sfx('door_close', 0.7); }} />;
  return (
    <Sheet title="Settings" tabs={[{ id: 'graphics', t: 'Graphics' }, { id: 'sound', t: 'Sound' }, { id: 'text', t: 'Text' }, { id: 'comfort', t: 'Help and comfort' }, { id: 'controls', t: 'Controls' }]} tab={tab} onTab={(t) => { lastTab = t; setTab(t); }} className="settings">
      {tab === 'graphics' && <><div className="quality" role="radiogroup" aria-label="Graphics quality">{QUALITY.map((q) => <button key={q.v} role="radio" aria-checked={s.quality === q.v} onClick={() => { set('quality', q.v); sfx('ui_select', 0.35); }}><b>{q.t}</b><span>{q.d}</span></button>)}</div><Speed /><Switch label="Show speed on screen" note="A small number at the top while you play." on={s.showFps} onChange={(v) => set('showFps', v)} /></>}
      {tab === 'sound' && <>{vol('master', 'Everything')}{vol('music', 'Music')}{vol('sfx', 'Effects')}{vol('ambience', 'Places and weather')}</>}
      {tab === 'text' && <>
        <div className="set"><span className="lab">Text speed</span><Seg label="Text speed" value={s.textSpeed} options={[{ v: 'slow', t: 'Slow' }, { v: 'normal', t: 'Normal' }, { v: 'fast', t: 'Fast' }, { v: 'instant', t: 'All at once' }]} onPick={(v) => set('textSpeed', v)} /></div>
        <div className="set"><span className="lab">Text size</span><Seg label="Text size" value={s.textSize} options={[{ v: 'small', t: 'Small' }, { v: 'normal', t: 'Normal' }, { v: 'large', t: 'Large' }]} onPick={(v) => set('textSize', v)} /></div>
        <Switch label="Dark background behind text" on={s.captionBg} onChange={(v) => set('captionBg', v)} /><Switch label="Continue by itself" note="Dialogue moves on after you have had time to read it." on={s.autoAdvance} onChange={(v) => set('autoAdvance', v)} />
        <Sample s={s} />
      </>}
      {tab === 'comfort' && <>
        <Switch label="Countdowns" note="Some emergencies give you only seconds to decide. Turn this off to take all the time you need." on={s.timers} onChange={(v) => set('timers', v)} /><Switch label="Easier tasks" note="More time and more room for mistakes. The story stays the same." on={s.relaxedTasks} onChange={(v) => set('relaxedTasks', v)} />
        <Switch label="Less camera motion" note="No shaking, and fewer moving parts on screen." on={s.reduceMotion} onChange={(v) => set('reduceMotion', v)} /><Switch label="Less flashing light" note="Softer light where the screen would flash." on={s.reduceFlash} onChange={(v) => set('reduceFlash', v)} />
      </>}
      {tab === 'controls' && <><Slider label="Mouse speed" value={s.sensitivity} min={0.3} max={2.5} step={0.1} show={pct} onChange={(v) => set('sensitivity', v)} /><Switch label="Turn the mouse upside down" note="Moving up looks down." on={s.invertY} onChange={(v) => set('invertY', v)} />
        <dl className="keys">{[['W A S D', 'Walk'], ['Mouse', 'Look around'], ['E', 'Use, or talk'], ['Q', 'List of places and people'], ['Hold X', 'Move on'], ['Space', 'Continue. Hold to skip a film'], ['1 to 9', 'Choose an answer'], ['J', 'Journal'], ['L', 'Dialogue log'], ['Esc', 'Menu, or back']].map(([k, t]) => <div key={k}><dt><Key>{k}</Key></dt><dd>{t}</dd></div>)}</dl></>}
    </Sheet>
  );
}
const Sample = ({ s }: { s: Settings }) => <div className={cx('sample', s.captionBg && 'bg')} aria-hidden><b>Elena</b><p>Please keep every window shade closed until I say so.</p></div>;

// ---------------------------------------------------------------- chapters, endings, credits
function Chapters() {
  const starts = useUI((u) => u.profile.chapterStarts);
  return (
    <Sheet title="Chapter select" className="chapters">
      <p className="hint">Playing a chapter again starts it the way it began last time. Your main journey does not change.</p>
      <ol>{CHAPTERS.map((c) => { const ok = !!starts[c.n]; return <li key={c.n}><button disabled={!ok} onClick={() => game.replayChapter(c.n)}><b className="no">{c.n}</b><span className="a">{ok ? nice(c.title) : 'Not reached yet'}<small>{ok ? c.blurb : ''}</small></span><span className="c">{ok ? c.place : ''}</span></button></li>; })}</ol>
    </Sheet>
  );
}
function Endings() {
  const got = useUI((u) => u.profile.endings), list = useMemo(() => Object.entries(ENDINGS).sort((a, b) => a[1].n - b[1].n), []);
  return (
    <Sheet title="Endings" className="endings" read>
      <p className="hint">{got.length ? `You have found ${got.length} of 12. Many decisions together lead to an ending, not only the last one.` : 'There are 12 endings. Many decisions together lead to each one, not only the last one.'}</p>
      <ol>{list.map(([id, e]) => { const ok = got.includes(id); return <li key={id} className={cx(!ok && 'no-one')}><b className="no">{String(e.n).padStart(2, '0')}</b><Flaps text={ok ? e.title : ''} len={19} delay={e.n * 40} /><small>{ok ? e.line : 'Not found yet'}</small></li>; })}</ol>
    </Sheet>
  );
}
function Credits() {
  return (
    <Sheet title="Credits" className="credits" read>
      <div className="text">
        <p>LAST FLIGHT is a story about 61 people, one plane, and the sun.</p>
        <h2>How it is made</h2><p>Every place, sound and piece of music is made by code while you play. There are no recorded voices.</p>
        <h2>Faces</h2><p>The heads and skin are based on the MakeHuman project and its community skins, given to everyone for free (CC0). No face belongs to a real person in this story.</p>
        <h2>Letters</h2><p>B612 and B612 Mono, drawn by Intactile Design for the cockpit screens of Airbus. Saira Extra Condensed by Omnibus-Type. All are free under open licences.</p>
        <h2>Tools</h2><p>Three.js, React, TypeScript and Vite. Thank you to everyone who works on them.</p>
        <h2>Fiction</h2><p>All airports, companies and people in this story are invented.</p>
        <h2>Your data</h2><p>Your saves stay in this browser. The game sends nothing to anyone.</p>
      </div>
    </Sheet>
  );
}
