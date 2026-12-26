// Test helper, never part of the finished game (App.tsx loads it only from the dev server with ?dev=1).
//   /?dev=1                    a list of every screen
//   /?dev=1&view=major         one screen with invented data. Extra: &bg=bright|dark &size=large &calm=1 &set=key:value
//   /?dev=1&play=1             the real game with a short demo chapter in place of chapter 1
import { useEffect, type ReactNode } from 'react';
import { DEFAULT_SETTINGS } from '../engine/save';
import { newState } from '../engine/state';
import type { ChapterDef, GameState, OptionView, View } from '../engine/types';
import { game as real, getUI, type UI } from '../game/store';
import { CHAPTERS } from '../story/index';
import { EVIDENCE } from '../story/lexicon';
import { fakeUI, ui, type Game } from './ui';

const q = new URLSearchParams(location.search);

function sample(): GameState {
  const s = newState({ name: 'Alex', pronouns: 'they', look: 2, background: 'nurse', traveling: 'alone', regret: 'goodbye', value: 'protect' }, 'c4_x');
  Object.assign(s, { chapter: 4, playSeconds: 4320, souls: 38, morale: 40, items: ['torch', 'staff_card', 'foil_blanket', 'handheld_radio'], evidence: Object.keys(EVIDENCE).slice(0, 7) });
  s.res = { food: 4, water: 6, medicine: 1, fuel: 3, parts: 2, battery: 0 }; s.player.hp = 42;
  for (const c of ['daniel', 'maya', 'adrian', 'elena', 'noah', 'sofia', 'marcus', 'claire', 'ethan', 'victor', 'walter', 'halloran', 'priya', 'amara'] as const) s.chars[c].status = 'aboard';
  s.chars.tessa = { status: 'missing', note: 'Her seat was empty when we came back. Her bag was still there.' }; s.chars.pell.status = 'dead'; s.chars.jonah.status = 'missing';
  s.promises = { claire_ethan: 'made', walter_call: 'made', tessa_secret: 'broken' };
  s.objectives = [{ id: 'a', text: 'Get on Flight 702', done: true }, { id: 'b', text: 'Find out who asked for our passenger count', done: false }, { id: 'c', text: 'Get enough fuel to leave Ironhaven before sunrise', done: false }];
  s.journal = [{ chapter: 1, text: 'A woman was hitting the glass from outside. Nobody opened the door. I did not open it either.' }, { chapter: 2, text: 'Daniel stayed awake the whole night. He says he is fine.' }, { chapter: 3, text: 'We left Pell behind the locked door. Amara has not spoken since.' }];
  const d = (id: string, chapter: number, prompt: string, text: string, major = true) => ({ id, chapter, scene: '', prompt, option: 'a', text, major });
  s.decisions = [d('1', 1, 'Elena holds the door. "Are you boarding?"', 'Board the plane.'), d('2', 2, 'They want to tie Ethan to his seat.', 'Stand in front of Ethan.'), d('3', 2, 'Maya asks what you know.', 'Tell her about the texts.', false), d('4', 3, 'Someone is trapped behind the glass, and the sun is coming up.', 'Send Daniel. He is faster than you.'), d('5', 3, 'Amara wants half of the medicine.', 'Give it to her.'), d('6', 4, 'Ronan wants a name.', 'Say nothing.', false), d('7', 4, 'Adrian offers you a seat at his side.', 'Take the deal, and tell nobody.'), d('8', 4, 'There is fuel for one tank.', 'Leave half of it for the people at the gate.')];
  s.log = [{ who: 'Daniel', text: 'Listen to me. Stay close. Nobody walks alone.' }, { who: 'Maya', text: 'You say that like you have done this before.' }, { who: '', text: 'He did not answer her.' }, { who: 'Radio', text: 'Flight 702, confirm your passenger count.' }, { who: 'Alex', text: 'Why do they want to know that?' }, { who: 'Noah', text: 'I do not know. I mean, I have an idea. But you will not like it.' }, { who: 'Unknown number', text: 'Are you still at the airport?' }];
  return s;
}
const o = (id: string, text: string, x: Partial<OptionView> = {}): OptionView => ({ id, text, locked: false, ...x });
const VIEWS: Record<string, View> = {
  say: { k: 'say', who: 'daniel', text: 'Listen to me. The doors stay shut until the sun is down. If anyone opens them, all of us die in this room.' },
  short: { k: 'say', who: 'maya', text: 'No.' },
  long: { k: 'say', who: 'elena', text: 'I need everybody to close the shades, all of them, and to stay in your seats. I know you are afraid. I am afraid too, but I still need you to do it now, and I need you to do it quietly.' },
  you: { k: 'say', who: 'you', text: 'I read the message before I boarded. I should have told you.' },
  radio: { k: 'say', who: 'radio', text: 'Flight 702, confirm your passenger count.' },
  whisper: { k: 'say', who: 'walter', text: 'Do not look at him. Just keep walking.', whisper: true },
  think: { k: 'think', text: 'He was lying. I could see it in his hands.' },
  narr: { k: 'narr', text: 'Nobody slept that night.' },
  message: { k: 'message', from: 'Unknown number', text: "Don't get on that plane." },
  alert: { k: 'alert', text: 'Avoid direct sunlight. Stay indoors. Close all windows and curtains. This is not a test.' },
  title: { k: 'title', chapter: 4, title: 'THE PRICE OF SURVIVAL', place: 'Ironhaven Industrial Airport', time: 'Night 2, 21:30', souls: 38 },
  title1: { k: 'title', chapter: 1, title: 'BEFORE THE SUN', place: 'Vesper International Airport', time: 'Day 1, 17:40', souls: 0 },
  minor: { k: 'choice', id: 'x', prompt: 'Maya: "You knew something about that flight before we boarded."', major: false, options: [o('a', 'I did not know anything.', { tag: 'lie' }), o('b', 'I got a warning. Someone told me not to board.', { cost: 'She will want to see it.' }), o('c', 'Show her the courier tag.', { tag: 'evidence' }), o('d', 'Ask Daniel to explain it.', { locked: true, lockedText: 'You never spoke with Daniel about this.' })] },
  timed: { k: 'choice', id: 'x', prompt: 'The glass is breaking. Marcus is on the wrong side.', major: false, seconds: 10, onTimeout: 'c', options: [o('a', 'Run back and pull him in.', { cost: 'You will be in the light.' }), o('b', 'Close the shutter now.', { cost: 'He is still outside.' }), o('c', 'Shout his name.')] },
  major: { k: 'choice', id: 'x', prompt: 'Only one door will open before sunrise.', major: true, stakes: ['Six people are behind the left door. One of them has a fever.', 'Ethan is behind the right door, alone.', 'The sun is up in four minutes.'], options: [o('a', 'Open the left door. Six lives are more than one.', { cost: 'Claire will watch you do it.' }), o('b', 'Open the right door. You gave your word.', { cost: 'Six people stay in the light.', tag: 'promise' }), o('c', 'Break the lock with the crowbar and try both.', { locked: true, lockedText: 'You left the crowbar at Calder.' }), o('d', 'Let Daniel choose. He has done this before.', { cost: 'Whatever happens, he carries it.', tag: 'trust' })] },
  explore: { k: 'explore', id: 'x1', objective: 'Find anything useful before the lights go out', leave: 'Go back to the plane', canLeave: false, missing: ['t0:amara'], actionsLeft: 3, spots: [{ key: 's0:suitcase', at: 'suitcase', label: 'Open the red suitcase', used: false, must: false }, { key: 's1:info_desk', at: 'info_desk', label: 'Search the information desk', used: true, must: false }, { key: 's2:medical_station', at: 'medical_station', label: 'Medical station', used: false, must: false }, { key: 's3:map_wall', at: 'map_wall', label: 'Read the wall map', used: true, must: false }], talks: [{ key: 't0:amara', who: 'amara', label: 'Talk to Amara', used: false, must: true }, { key: 't1:noah', who: 'noah', label: 'Talk to Noah', used: false, must: false }] },
  sunrun: { k: 'task', task: { kind: 'sunrun', id: 'r', title: 'Cross the glass hall', brief: 'The sun comes through the roof. Run from shadow to shadow and reach the shutter.', level: 3 } },
  sneak: { k: 'task', task: { kind: 'sneak', id: 'r', title: 'Reach the fuel coupling', brief: 'Stay out of the red light. If a guard sees you, hide.', level: 3 } },
  task: { k: 'task', task: { kind: 'wires', id: 'w', title: 'Fix the radio', brief: 'Join the wires that belong together.', level: 2, seconds: 60 } },
  ration: { k: 'ration', id: 'c4_ration', food: 4, water: 5, intro: 'There is not enough for everyone.' },
  chapterEnd: { k: 'chapterEnd', chapter: 4 },
  dead: { k: 'dead', cause: 'The light found you eleven steps from the door.' },
  ending: { k: 'ending', id: 'together' },
};
type P = Partial<UI>;
const now = (v: string): P => ({ screen: 'playing', view: VIEWS[v] });
const over = (overlay: UI['overlay'], x: P = {}): P => ({ ...now('say'), overlay, ...x });
const SCENES: Record<string, P> = {
  splash: { screen: 'splash' }, intro: { screen: 'intro', cinema: true, sub: { who: 'radio', text: 'Flight 702. We have you leaving Vesper. Who cleared you?' }, state: null }, menu: { screen: 'menu', state: null }, menuNew: { screen: 'menu', state: null }, create: { screen: 'create', state: null },
  ...Object.fromEntries(Object.keys(VIEWS).map((k) => [k, now(k)])),
  explore: { ...now('explore'), focus: { key: 's0:suitcase', label: 'Open the red suitcase', kind: 'spot', used: false }, notices: [{ key: 1, kind: 'evidence', text: 'Courier tag N-7' }, { key: 2, kind: 'objective', text: 'Find out who tore the manifest' }] },
  sunrun: { ...now('sunrun'), run: { exposure: 62, danger: 0, secondsLeft: 24, hint: 'Hide behind the pillar on your left.', seen: false } }, sneak: { ...now('sneak'), run: { exposure: 0, danger: 70, secondsLeft: null, hint: 'Wait until he turns.', seen: true } },
  cut: { screen: 'playing', view: { k: 'cut', shots: [] }, cinema: true, sub: { who: 'priya', text: 'Left engine is gone. I need a runway, and I need it now.' } },
  ending: { screen: 'ending', view: VIEWS.ending },
  pause: over('pause'), log: over('log'), save: over('save'), load: over('load'), settings: over('settings'), chapters: over('chapters'), endings: over('endings'), credits: over('credits'),
  ...Object.fromEntries((['objectives', 'people', 'inventory', 'evidence', 'decisions', 'map', 'notes'] as const).map((t) => [`j-${t}`, over('journal', { journalTab: t })])),
  savefail: { ...now('say'), saveFailed: true }, loading: { screen: 'playing', view: null, busy: true },
};

function show(name: string): void {
  const st = sample(); st.flags['x.x1.n'] = 2;
  const settings = { ...DEFAULT_SETTINGS, textSize: (q.get('size') as never) ?? 'normal', reduceMotion: q.has('calm') };
  for (const x of q.getAll('set')) { const [k, v] = x.split(':'); (settings as Record<string, unknown>)[k] = v === 'true' ? true : v === 'false' ? false : v; }
  const base: UI = { ...getUI(), screen: 'playing', overlay: null, journalTab: 'objectives', view: null, state: st, settings, focus: null, run: null, sub: null, cinema: false, busy: false, notices: [], saveFailed: false, replay: false, profile: { chaptersReached: 4, endings: ['truth', 'no_way_home', 'last_survivor'], seenIntro: true, chapterStarts: { 1: { ...st, souls: 0 }, 2: { ...st, souls: 61 }, 3: { ...st, souls: 60 }, 4: st } } };
  const calls: string[] = []; const w = window as unknown as Record<string, unknown>; w.__calls = calls; w.__ui = () => ui();
  let cur = { ...base, ...(SCENES[name] ?? {}) };
  if (name === 'menuNew') cur.profile = { ...cur.profile, chapterStarts: {}, endings: [] };
  const set = (p: P) => { cur = { ...cur, ...p, tick: cur.tick + 1 }; fakeUI(cur, fake); }; w.__set = set;
  const own: Partial<Game> = {
    open: (x, tab) => set({ overlay: x, journalTab: tab ?? cur.journalTab }), close: () => set({ overlay: null }), setTab: (t) => set({ journalTab: t }), setting: (k, v) => set({ settings: { ...cur.settings, [k]: v } }),
    canContinue: () => (name === 'menuNew' ? null : { slot: 'auto', at: Date.now(), chapter: 4, chapterTitle: 'THE PRICE OF SURVIVAL', place: 'Ironhaven Industrial Airport', name: 'Alex', playSeconds: 4320, souls: 38 }),
    toCreate: () => set({ screen: 'create' }),
  };
  const fake = new Proxy(real, { get: (_t, k: string) => (...a: unknown[]) => { calls.push(`${k}(${a.map((x) => JSON.stringify(x)).join(',')})`); return (own as Record<string, (...x: unknown[]) => unknown>)[k]?.(...a); } }) as Game;
  fakeUI(cur, fake);
}

const demo: ChapterDef = {
  n: 1, title: 'BEFORE THE SUN', place: 'Vesper International Airport', time: '17:40', start: 'c1_demo', blurb: 'A demo chapter for testing the interface.',
  scenes: [{ id: 'c1_demo', name: 'Demo', steps: [
    { t: 'title', chapter: 1, title: 'BEFORE THE SUN', place: 'Vesper International Airport', time: 'Day 1, 17:40' },
    { t: 'cut', shots: [{ shot: {}, dur: 2.5, sub: { who: 'pa', text: 'Flight 702 is now boarding.' } }, { shot: {}, dur: 2.5, sub: { who: 'daniel', text: 'That is not right.' } }] },
    { t: 'fx', fx: [{ e: 'status', who: 'daniel', to: 'aboard' }, { e: 'objective', id: 'x', text: 'Decide whether to board' }, { e: 'evidence', id: 'altered_board' }] },
    { t: 'say', who: 'daniel', text: 'It said 21:10 a minute ago.' }, { t: 'say', who: 'you', text: 'I saw it too.' }, { t: 'think', text: 'Something is wrong with the board.' },
    { t: 'message', from: 'Unknown number', text: 'Are you still at the airport?' }, { t: 'alert', text: 'Avoid direct sunlight.' },
    { t: 'choice', choice: { id: 'c1_a', prompt: 'Daniel looks at you.', options: [{ id: 'a', text: 'Ask him what he knows.', steps: [{ t: 'say', who: 'daniel', text: 'Nothing. That is the problem.' }] }, { id: 'b', text: 'Walk away.' }] } },
    { t: 'choice', choice: { id: 'c1_t', prompt: 'The lights go out.', seconds: 6, onTimeout: 'b', options: [{ id: 'a', text: 'Grab his arm.' }, { id: 'b', text: 'Stand still.' }] } },
    { t: 'explore', explore: { id: 'c1_e', objective: 'Look around the gate', leave: 'Go to the gate', actions: 3, spots: [{ at: 'tv', label: 'Watch the news', steps: [{ t: 'say', who: 'tv', text: 'Stay inside.' }] }, { at: 'bag', label: 'Look at the bag', fx: [{ e: 'item', id: 'torch' }], steps: [{ t: 'narr', text: 'There is a torch inside.' }] }], talks: [{ who: 'maya', must: true, steps: [{ t: 'say', who: 'maya', text: 'I am recording. Say something true.' }] }] } },
    { t: 'task', task: { kind: 'radio', id: 'c1_r', title: 'Find the signal', brief: 'Turn the dial until the voice is clear.', level: 1 }, win: [{ t: 'think', text: 'I heard it.' }], lose: [{ t: 'think', text: 'Only noise.' }] },
    { t: 'choice', choice: { id: 'c1_b', prompt: 'Elena holds the door. "Are you boarding?"', major: true, stakes: ['Someone told you not to.', 'The sun is still up.'], options: [{ id: 'a', text: 'Board the plane.', fx: [{ e: 'souls', n: 61 }] }, { id: 'b', text: 'Stay.', steps: [{ t: 'die', cause: 'The windows broke at 18:20.' }] }] } },
    { t: 'chapterEnd' },
  ] }],
};
if (q.has('play')) CHAPTERS.splice(0, 1, demo);
else if (q.has('view')) show(q.get('view')!);

export default function Dev({ children }: { children: ReactNode }) {
  useEffect(() => {
    const bg = q.get('bg'), el = document.getElementById('stage');
    if (el && bg) el.style.background = bg === 'bright' ? 'linear-gradient(#fffdf4,#d8d2c2 60%,#8f8d86)' : bg === 'dark' ? '#05070a' : 'linear-gradient(#26313d,#56636e 55%,#1a2027)';
    if (bg) for (const c of [...(el?.children ?? [])] as HTMLElement[]) c.style.display = 'none';
  }, []);
  if (q.has('view') || q.has('play')) return <>{children}</>;
  return <div style={{ padding: 24, columns: 4, font: '16px/1.9 monospace', height: '100%', boxSizing: 'border-box', pointerEvents: 'auto', background: '#12161b' }}>{['play', ...Object.keys(SCENES)].map((k) => <div key={k}><a style={{ color: '#e8b04a' }} href={k === 'play' ? '?dev=1&play=1' : `?dev=1&view=${k}&bg=mid`}>{k}</a></div>)}</div>;
}
