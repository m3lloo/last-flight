import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import type { View } from '../engine/types';
import { RATION_NEED } from '../engine/state';
import { Choice } from './Choice';
import { Create } from './Create';
import { ChapterEnd, Dead, Ending } from './End';
import { Menu, Splash } from './Front';
import { Explore, Fps, Notices, Run, TopBar } from './Hud';
import { goBack, Panels } from './Panels';
import { Bridge, cx, game, isTyping, ui as getState, useAfter, useCalm, useHidden, useKeys, useUI, viewKey } from './ui';
import { Alert, Film, Line, Phone, TitleCard } from './Words';
import './styles.css';

// TEMP lazy while tasks are being written
const Task2D = lazy(() => import('../tasks').then((m) => ({ default: m.Task2D })));
const RationPanel = lazy(() => import('../tasks').then((m) => ({ default: m.RationPanel })));
const Dev = import.meta.env.DEV && new URLSearchParams(location.search).has('dev') ? lazy(() => import('./dev')) : null;
export function App() { return <><Bridge />{Dev ? <Suspense><Dev><Root /></Dev></Suspense> : <Root />}</>; }

function Root() {
  const screen = useUI((u) => u.screen), size = useUI((u) => u.settings.textSize), flash = useUI((u) => u.settings.reduceFlash), endId = useUI((u) => (u.view?.k === 'ending' ? u.view.id : u.state?.ending)), calm = useCalm();
  useKeys(globalKeys);
  return (
    <div id="ui" data-size={size} data-calm={calm || undefined} data-soft={flash || undefined}>
      {screen === 'splash' && <Splash />}
      {screen === 'intro' && <Film skippable />}
      {screen === 'menu' && <Menu />}
      {screen === 'create' && <Create />}
      {screen === 'playing' && <Guard><Play /></Guard>}
      {screen === 'ending' && endId && <Ending id={endId} />}
      <Panels /><Fps /><SaveWarning />
    </div>
  );
}

function globalKeys(e: KeyboardEvent): void {
  if (e.repeat || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
  const u = getState(), k = e.key.toLowerCase();
  if (u.overlay) { if (k === 'escape' || (k === 'j' && u.overlay === 'journal') || (k === 'l' && u.overlay === 'log')) { e.preventDefault(); goBack(); } return; }
  if (u.screen !== 'playing' || !u.view && !u.busy || u.view?.k === 'dead') return;
  if (k === 'escape') { e.preventDefault(); game.open('pause'); }
  // Mini-games may use any letter, so these two shortcuts rest while one is open.
  else if (u.view && !['task', 'ration', 'cut'].includes(u.view.k)) { if (k === 'j') game.open('journal'); else if (k === 'l') game.open('log'); }
}

const RUNS = new Set(['sunrun', 'sneak']);
/** One moment of the story. The layers below menus are frozen while a menu is open. */
function Play() {
  const view = useUI((u) => u.view), overlay = useUI((u) => !!u.overlay), cinema = useUI((u) => u.cinema), busy = useUI((u) => u.busy);
  const [seen, setSeen] = useState(false); useEffect(() => { if (view) setSeen(true); }, [view]);
  const k = view?.k, talk = k === 'say' || k === 'think' || k === 'narr', walk = k === 'explore' || (k === 'task' && RUNS.has(view.task.kind));
  const bare = cinema || k === 'title' || k === 'alert' || k === 'chapterEnd' || k === 'dead' || !view && !busy;
  return (
    <Suspense><div className="play" inert={overlay}>
      <i className={cx('curtain', (seen && k !== 'title') && 'up')} aria-hidden />
      <Film skippable={k === 'cut'} />
      {view && <Moment v={view} />}
      {!bare && <TopBar quiet={!talk && !walk} body={walk || k === 'choice'} />}
      {!cinema && <Notices />}
      {!view && <Loading />}
    </div></Suspense>
  );
}
function Moment({ v }: { v: View }) {
  const paused = useUI((u) => !!u.overlay), relaxed = useUI((u) => u.settings.relaxedTasks), calm = useCalm(), hidden = useHidden(), key = viewKey(v);
  switch (v.k) {
    case 'say': case 'think': case 'narr': return <Line v={v} />;
    case 'choice': return <Choice key={key} v={v} />;
    case 'explore': return <Explore key={v.id} v={v} />;
    case 'task': return RUNS.has(v.task.kind) ? <Run key={key} task={v.task} /> : <div className="taskhost"><Task2D key={key} task={v.task} relaxed={relaxed} reduceMotion={calm} paused={paused || hidden} onDone={(r) => game.finishTask(r)} /></div>;
    case 'ration': return <div className="taskhost"><RationPanel key={key} food={v.food} water={v.water} intro={v.intro} need={RATION_NEED} onDone={(g) => game.ration(g)} /></div>;
    case 'title': return <TitleCard key={key} v={v} />;
    case 'message': return <Phone key={key} v={v} />;
    case 'alert': return <Alert key={key} v={v} />;
    case 'chapterEnd': return <ChapterEnd key={key} v={v} />;
    case 'dead': return <Dead key={key} v={v} />;
    default: return null;
  }
}
const Loading = () => (useAfter(1800) ? <p className="loading" role="status">One moment</p> : null);

function SaveWarning() {
  const failed = useUI((u) => u.saveFailed), [closed, close] = useState(false);
  return failed && !closed ? <div className="savewarn" role="alert"><p>This browser does not let the game save. You can keep playing, but your progress is lost when you close this tab.</p><button className="btn" onClick={() => close(true)}>I understand</button></div> : null;
}

/** If a picture of the story cannot be drawn, the player gets a way out instead of a blank page. */
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <div className="dead" role="alert"><h1>Something went wrong.</h1><p>Your last checkpoint is safe.</p><div className="row"><button className="btn main" onClick={() => { this.setState({ bad: false }); game.retry(); }}>Load the checkpoint</button><button className="btn" onClick={() => { this.setState({ bad: false }); void game.toMenu(); }}>Main menu</button></div></div> : this.props.children; }
}
