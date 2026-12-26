// The game controller. The interface reads `useGame()` and calls the functions in `game`.
import { useSyncExternalStore } from 'react';
import { audio } from '../audio';
import { Runner } from '../engine/runner';
import { newState } from '../engine/state';
import { deleteSlot, loadProfile, loadSettings, loadSlot, saveProfile, saveSettings, saveSlot, slotInfo, type Profile, type Settings, type SlotId } from '../engine/save';
import type { GameState, Input, Player, StageEvent, View } from '../engine/types';
import type { CharId, SfxId, SpeakerId } from '../story/catalog';
import { NAMES } from '../story/catalog';
import { CHAPTERS, STORY } from '../story/index';
import { INTRO } from '../story/intro';
import { stage } from '../three/stage';
import type { Focus, JournalTab, Overlay, RunHud } from './api';

export interface NoticeView { key: number; kind: 'evidence' | 'item' | 'objective' | 'done'; text: string }
export interface UI {
  screen: 'splash' | 'intro' | 'menu' | 'create' | 'playing' | 'ending';
  overlay: Overlay; journalTab: JournalTab;
  /** What the player must react to now. null while the scene is moving or loading. */
  view: View | null;
  state: GameState | null;
  settings: Settings; profile: Profile;
  focus: Focus | null; run: RunHud | null;
  sub: { who: SpeakerId; text: string } | null;
  /** True while a cutscene plays (black bars, no HUD). */ cinema: boolean;
  busy: boolean; notices: NoticeView[];
  saveFailed: boolean; replay: boolean;
  /** Increases on every state change, so memoised components can refresh. */ tick: number;
}

let ui: UI = { screen: 'splash', overlay: null, journalTab: 'objectives', view: null, state: null, settings: loadSettings(), profile: loadProfile(), focus: null, run: null, sub: null, cinema: false, busy: false, notices: [], saveFailed: false, replay: false, tick: 0 };
const subs = new Set<() => void>();
function set(p: Partial<UI>): void { ui = { ...ui, ...p, tick: ui.tick + 1 }; subs.forEach((f) => f()); }
export const useGame = (): UI => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => ui);
export const getUI = (): UI => ui;

let runner: Runner | null = null, queue: StageEvent[] = [], epoch = 0, cut: { skip(): void } | null = null, run: { cancel(): void } | null = null;
let noticeKey = 0, clock = 0;
/** Checkpoint of a chapter replay. Kept in memory, so it never replaces the one of the main game. */ let replayPoint: GameState | null = null;

const chapterOf = (n: number) => CHAPTERS.find((c) => c.n === n)!;
function store(slot: SlotId): void {
  if (!runner) return;
  const s = runner.state, now = performance.now();
  if (clock) s.playSeconds += Math.min(120, (now - clock) / 1000);
  clock = now;
  const c = chapterOf(s.chapter);
  const ok = saveSlot(slot, s, { chapterTitle: c.title, place: c.place });
  if (!ok !== ui.saveFailed) set({ saveFailed: !ok });
}
const autoSlot = (): SlotId => (ui.replay ? 'replay' : 'auto');

function notice(kind: NoticeView['kind'], text: string): void {
  const key = ++noticeKey;
  set({ notices: [...ui.notices.slice(-3), { key, kind, text }] });
  audio.sfx(kind === 'evidence' ? 'evidence' : kind === 'item' ? 'pickup' : 'objective', { vol: 0.6 });
  setTimeout(() => set({ notices: ui.notices.filter((n) => n.key !== key) }), 4600);
}

function attach(state: GameState): Runner {
  const r = new Runner(STORY, state);
  r.onEvent = (e) => queue.push(e);
  r.onCheckpoint = () => { if (runner !== r) return; if (ui.replay) replayPoint = structuredClone(state); else store('checkpoint'); };
  return r;
}

/** Performs queued stage events in order, then shows the next view. */
async function pump(): Promise<void> {
  const my = ++epoch, r = runner;
  if (!r) return;
  set({ busy: true, view: ui.view?.k === 'say' && r.view.k === 'say' ? ui.view : null, focus: null, run: null });
  while (queue.length) {
    const e = queue.shift()!;
    if (e.t === 'notice') { notice(e.kind, e.text); continue; }
    if (e.t === 'sfx') audio.sfx(e.id, { vol: e.vol });
    else if (e.t === 'music') audio.music(e.id);
    else if (e.t === 'ambience') audio.ambience(e.id);
    else {
      if (e.t === 'stage') { stage.setSpeaking(null); if (e.ambience) audio.ambience(e.ambience); if (e.music) audio.music(e.music); }
      // A picture that fails must never stop the story.
      try { stage.aboard(r.state.souls); await stage.event(e, r.state.stage); } catch (err) { console.error(err); }
      if (my !== epoch) return;
    }
  }
  show(r);
}

/** Every sound a scene can play, in story order. */
const soundsOf = (x: unknown, out = new Set<SfxId>()): Set<SfxId> => {
  if (Array.isArray(x)) for (const y of x) soundsOf(y, out);
  else if (x && typeof x === 'object') { const o = x as Record<string, unknown>; if (typeof o.sfx === 'string') out.add(o.sfx as SfxId); if (o.t === 'sfx') out.add(o.id as SfxId); for (const k in o) if (typeof o[k] === 'object') soundsOf(o[k], out); }
  return out;
};
let heard = '';
function show(r: Runner): void {
  const v = r.view, s = r.state;
  if (heard !== s.scene) { heard = s.scene; const sc = STORY.chapters.flatMap((c) => c.scenes).find((c) => c.id === s.scene); audio.expect([...soundsOf(sc?.steps)].slice(0, 26)); }
  if (v.k === 'cut') audio.expect([...soundsOf(v.shots)], true);
  store(autoSlot());
  audio.tension(v.k === 'choice' && v.seconds ? 0.9 : v.k === 'task' ? 0.6 : v.k === 'choice' && v.major ? 0.35 : 0);
  if (v.k !== 'explore') stage.stopExplore();
  stage.setSpeaking(v.k === 'say' && v.who in NAMES ? (v.who as CharId) : null, v.k === 'say' ? 0.5 + v.text.split(' ').length * 0.29 : 0, v.k === 'say' ? v.text : undefined);
  set({ busy: false, view: v, state: s, cinema: v.k === 'cut' || v.k === 'wait' });
  switch (v.k) {
    case 'cut': cut = stage.playCut(v.shots, { sub: (x) => set({ sub: x }), done: () => { cut = null; set({ sub: null }); send({ i: 'next' }); } }); break;
    case 'wait': { const my = epoch, go = () => { if (my !== epoch) return; if (ui.overlay || document.hidden) setTimeout(go, 250); else send({ i: 'next' }); }; setTimeout(go, v.s * 1000); break; }
    case 'explore': stage.startExplore(v, { focus: (f) => set({ focus: f }), use: (key) => send({ i: 'use', key }), leave: () => send({ i: 'leave' }) }); break;
    case 'task':
      if (v.task.kind === 'sunrun' || v.task.kind === 'sneak') run = stage.startRun(v.task, { relaxed: ui.settings.relaxedTasks || !ui.settings.timers }, { hud: (h) => set({ run: h }), done: (x) => { run = null; set({ run: null }); audio.sunExposure(0); send({ i: 'task', win: x.win, damage: x.damage, grabbed: x.grabbed }); } });
      break;
    case 'chapterEnd': {
      const p = { ...ui.profile, chaptersReached: Math.max(ui.profile.chaptersReached, v.chapter) };
      saveProfile(p); set({ profile: p }); break;
    }
    case 'ending': {
      const p = { ...ui.profile, chaptersReached: 8, endings: [...new Set([...ui.profile.endings, v.id])] };
      saveProfile(p); set({ profile: p, screen: 'ending' }); if (!ui.replay) deleteSlot('auto'); if (!ui.replay) deleteSlot('checkpoint'); break;
    }
    case 'dead': audio.music('sorrow'); audio.ambience('none'); break;
    default: break;
  }
}

function send(i: Input): void {
  if (!runner || ui.busy) return;
  try { runner.input(i); } catch (e) { console.error(e); }
  void pump();
}

function stopAll(): void { epoch++; queue = []; cut = null; run?.cancel(); run = null; stage.stopExplore(); audio.sunExposure(0); audio.radioTune(null); audio.tension(0); }

async function start(state: GameState, replay: boolean, fresh: boolean): Promise<void> {
  stopAll();
  runner = attach(state); clock = performance.now();
  stage.setPaused(false); audio.suspend(false);
  set({ screen: 'playing', overlay: null, view: null, state, replay, sub: null, cinema: false, notices: [], busy: true });
  if (fresh) beginChapter(state.chapter);
  else {
    audio.ambience(state.stage.ambience); audio.music(state.stage.music);
    const my = epoch;
    stage.aboard(state.souls); await stage.restore(state.stage, { look: state.player.look });
    if (my !== epoch) return;
    runner.resume(); void pump();
  }
}

function beginChapter(n: number): void {
  if (!runner) return;
  const p = { ...ui.profile, chaptersReached: Math.max(ui.profile.chaptersReached, n - 1) };
  if (!ui.replay) p.chapterStarts = { ...p.chapterStarts, [n]: structuredClone({ ...runner.state, chapter: n, scene: chapterOf(n).start, pc: 0, log: [] }) };
  saveProfile(p); set({ profile: p });
  runner.enter(chapterOf(n).start); void pump();
}

export const game = {
  /** From the splash screen: a real click, so sound is allowed. */
  async begin(): Promise<void> {
    await audio.unlock(); audio.setVolumes(ui.settings);
    if (ui.profile.seenIntro) { void game.toMenu(); return; }
    void game.playIntro();
  },
  async playIntro(): Promise<void> {
    stopAll(); const my = epoch;
    set({ screen: 'intro', cinema: true, overlay: null, view: null, sub: null });
    audio.ambience('sky_wind'); audio.music('intro');
    await stage.showMenu();
    if (my !== epoch) return;
    cut = stage.playCut(INTRO, { sub: (x) => set({ sub: x }), done: () => { cut = null; const p = { ...ui.profile, seenIntro: true }; saveProfile(p); set({ profile: p }); void game.toMenu(); } });
  },
  async toMenu(): Promise<void> {
    if (runner && ui.screen === 'playing') store(autoSlot());
    stopAll(); runner = null; stage.setPaused(false); audio.suspend(false);
    set({ screen: 'menu', overlay: null, view: null, state: null, sub: null, cinema: false, notices: [], focus: null, run: null, busy: false, replay: false });
    audio.ambience('menu'); audio.music('menu');
    await stage.showMenu();
  },
  toCreate(): void { set({ screen: 'create' }); },
  newGame(p: Omit<Player, 'hp' | 'exposure'>): void { deleteSlot('auto'); deleteSlot('checkpoint'); void start(newState(p, chapterOf(1).start), false, true); },
  canContinue: () => slotInfo('auto'),
  continueGame(): void { const s = loadSlot('auto'); if (s) void start(s, false, false); },
  load(slot: SlotId): void { const s = loadSlot(slot); if (s) void start(s, slot === 'replay', false); },
  save(slot: SlotId): void { if (runner && !ui.replay) { store(slot); set({}); audio.sfx('beep_ok'); } },
  removeSave(slot: SlotId): void { deleteSlot(slot); set({}); },
  /** Replays a chapter from how it began last time, without touching the main save. */
  replayChapter(n: number): void { const s = ui.profile.chapterStarts[n]; if (s) { set({ replay: true }); void start(structuredClone(s), true, true); } },
  retry(): void { const s = ui.replay ? structuredClone(replayPoint) : loadSlot('checkpoint'); if (s) void start(s, ui.replay, false); else void game.toMenu(); },

  next(): void {
    const v = ui.view;
    if (!v || ui.overlay || ui.busy) return;
    if (v.k === 'chapterEnd') { if (ui.replay) { void game.toMenu(); return; } beginChapter(v.chapter + 1); return; }
    if (v.k === 'say' || v.k === 'think' || v.k === 'narr' || v.k === 'title' || v.k === 'message' || v.k === 'alert') send({ i: 'next' });
  },
  choose(id: string): void { if (ui.view?.k === 'choice' && !ui.overlay) { audio.sfx(ui.view.major ? 'decision' : 'ui_select'); send({ i: 'option', id }); } },
  finishTask(r: { win: boolean; score: number }): void { if (ui.view?.k === 'task') { audio.radioTune(null); audio.sfx(r.win ? 'success' : 'fail', { vol: 0.6 }); send({ i: 'task', win: r.win, score: r.score }); } },
  ration(give: Extract<Input, { i: 'ration' }>['give']): void { if (ui.view?.k === 'ration') send({ i: 'ration', give }); },
  skipCut(): void { cut?.skip(); },
  interact(): void { stage.interact(); },
  goTo(key: string): void { stage.goTo(key); },
  leave(): void { if (ui.view?.k === 'explore' && ui.view.canLeave) send({ i: 'leave' }); },

  open(o: Exclude<Overlay, null>, tab?: JournalTab): void { if (ui.screen === 'playing') { stage.setPaused(true); if (o === 'pause') audio.suspend(true); } audio.sfx('ui_open', { vol: 0.5 }); set({ overlay: o, journalTab: tab ?? ui.journalTab }); },
  close(): void { stage.setPaused(false); audio.suspend(false); audio.sfx('ui_back', { vol: 0.5 }); set({ overlay: null }); },
  setTab(t: JournalTab): void { set({ journalTab: t }); },
  setting<K extends keyof Settings>(k: K, v: Settings[K]): void { const settings = { ...ui.settings, [k]: v }; set({ settings, saveFailed: !saveSettings(settings) }); applySettings(); },
};

export function applySettings(): void { const s = ui.settings; audio.setVolumes(s); stage.configure({ quality: s.quality, reduceMotion: s.reduceMotion, reduceFlash: s.reduceFlash, sensitivity: s.sensitivity, invertY: s.invertY }); }
// Never lose progress when the tab closes, and be silent in the background.
addEventListener('pagehide', () => { if (runner && ui.screen === 'playing' && ui.view && ui.view.k !== 'dead') store(autoSlot()); });
document.addEventListener('visibilitychange', () => { const h = document.hidden; if (!ui.overlay) { audio.suspend(h); if (ui.screen === 'playing') stage.setPaused(h); } if (!h) clock = performance.now(); });
