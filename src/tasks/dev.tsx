// Test bench, opened with tasks-dev.html. Not part of the game.
import '@fontsource/b612/400.css'; import '@fontsource/b612-mono/400.css'; import '@fontsource/b612-mono/700.css'; import '@fontsource/saira-extra-condensed/500.css'; import '@fontsource/saira-extra-condensed/600.css';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { audio } from '../audio';
import type { TaskKind, TaskSpec } from '../engine/types';
import { makeBot, PERFECT, type Hands } from './bots';
import { RationPanel, Task2D } from './index';
import { probe } from './kit';

const q = new URLSearchParams(location.search), kind = (q.get('kind') ?? 'wires') as TaskKind | 'ration', level = Number(q.get('level') ?? 2);
const SPEC: Record<string, Partial<TaskSpec>> = {
  wires: { title: 'Wake the cabin panel', brief: 'The lights over the wing exits are dead. Forty people sit in the dark.' },
  radio: { title: 'A voice under the static', brief: 'Noah holds the antenna wire above his head. He cannot hold it long.', message: 'Flight 702, do not land at Vesper. The runway is open and the sun is already on it. Stay in the dark.' },
  hold: { title: 'Hold the hangar doors', brief: 'The wind has found the gap. Marcus needs time to fix the lock.' },
  wound: { title: 'Stop the bleeding', brief: 'Sofia is looking for the clamp. Press on the wound until she comes back.' },
  lock: { title: 'The locked drawer', brief: 'Daniel stands in the doorway and listens for steps.' },
  pulse: { title: 'Keep him with us', brief: 'He stopped breathing a minute ago. Sofia counts the seconds.' },
  valve: { title: 'The last fuel line', brief: 'The pump is old. If the pressure jumps, the pipe goes with it.' },
  steady: { title: 'Close the wound', brief: 'The lamp swings with the aircraft. Sofia holds the skin together.' },
  lift: { title: 'Hold the shutter', brief: 'People are crawling under the steel. Hold it up until the last one is inside.' },
  shade: { title: 'The broken shade', brief: 'The plane is turning into the sun. Hold the shade in row 14 shut until it has passed.' },
  camera: { title: 'Keep the camera still', brief: 'People are pushing past you. Keep the grey coats in the picture.' },
  needle: { title: 'Hold her still', brief: 'The plane is shaking. Sofia has one chance to find the vein.' },
  post: { title: 'The post', brief: 'Hold the post perfectly still while Marcus taps in the wedges. Quietly.' },
  cut: { title: 'Open the panel', brief: 'Something is moving behind the wall. Cut the plate, and cut it clean.' },
  scan: { title: 'The passenger list', brief: 'Someone changed this page after boarding.', lines: [{ text: 'Flight 702, Vesper to Calder, departure 19:00' }, { text: 'Seats on this aircraft: 72' }, { text: 'Passengers checked in at the gate: 61' }, { text: 'Seats empty at departure: 14', wrong: true }, { text: 'Crew: two pilots, one flight attendant' }, { text: 'Row 22, seat C: no name given' }, { text: 'Doors closed at 18:52' }, { text: 'Last passenger boarded at 19:20', wrong: true }] },
  deduce: { title: 'Who opened the hold?', brief: 'Adrian smiles. Everyone waits for you to speak.', claim: 'Adrian was in the cargo hold before the lights went out.', clues: [{ text: 'His left shoe has the same grey dust as the hold floor.', proof: true }, { text: 'He bought a new ticket on the day of the flight.' }, { text: 'Elena heard steps under the galley at 21:10.' }, { text: 'His seat was empty at 21:05, and the lights failed at 21:15.', proof: true }, { text: 'He speaks very calmly when people are afraid.' }, { text: 'A phone was found near the rear door.' }] },
};
const alias: Record<string, TaskKind> = { wound: 'hold', lift: 'hold', shade: 'hold', cut: 'steady', camera: 'steady', needle: 'steady', post: 'steady' };
type W = { __ready: boolean; __results: unknown[]; __probe: typeof probe; __pause(p: boolean): void; __sfx: string[]; __tune: (number | null)[]; __run(o: { lose?: boolean; speed?: number; until?: number }): Promise<unknown>; __keys: boolean };
const w = window as unknown as W; w.__results = []; w.__probe = probe; w.__sfx = []; w.__tune = [];
const s0 = audio.sfx, t0 = audio.radioTune; audio.sfx = (id, o) => { w.__sfx.push(id); s0.call(audio, id, o); }; audio.radioTune = (c) => { w.__tune.push(c); t0.call(audio, c); };

function Bench() {
  const [paused, pause] = useState(false); w.__pause = pause; const done = (r: unknown): void => { w.__results.push(r); };
  if (kind === 'ration') return <RationPanel food={Number(q.get('food') ?? 4)} water={Number(q.get('water') ?? 3)} intro="Elena puts everything on the table. Nobody says a word, because everyone can count." need={{ crew: 2, hurt: 2, young: 2, rest: 4, you: 1 }} onDone={done} />;
  const sec = q.get('seconds'), task: TaskSpec = { ...(SPEC[kind] as TaskSpec), kind: alias[kind] ?? (kind as TaskKind), id: `dev_${kind}`, level, ...(sec ? { seconds: Number(sec) } : {}) };
  return <Task2D task={task} relaxed={q.has('relaxed')} reduceMotion={q.has('calm')} paused={paused} onDone={done} />;
}
/** Plays the task with real page events. */
w.__run = ({ lose = false, speed = 1, until = 90 }) => new Promise((ok) => {
  const st = (): HTMLElement => document.querySelector('.lt-stage canvas') ?? document.querySelector('.lt')!; let x = 480, y = 260, isDown = false; const held = new Set<string>();
  const ev = (type: string): void => { const r = st().getBoundingClientRect(); st().dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', button: 0, clientX: r.left + (x / 960) * r.width, clientY: r.top + (y / 520) * r.height })); };
  const CODE = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', go: 'Space' } as const;
  const hands: Hands = { point: (a, b) => { x = a; y = b; ev('pointermove'); }, down: (on) => { if (on !== isDown) { isDown = on; ev(on ? 'pointerdown' : 'pointerup'); } }, key: (k, on) => { if (on === held.has(k)) return; if (on) held.add(k); else held.delete(k); window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: CODE[k], bubbles: true, cancelable: true })); } };
  const t0 = performance.now(); let bot: ((dt: number) => void) | null = null; probe.speed = speed;
  probe.before = (dt) => { if (!bot && probe.game) bot = makeBot(probe.game, hands, PERFECT, lose); bot?.(dt); };
  const tick = (): void => { if (probe.phase === 'sent' || (performance.now() - t0) / 1000 > until) { probe.before = null; probe.speed = 1; setTimeout(() => ok({ kind, level, lose, results: w.__results, secs: Math.round((performance.now() - t0) / 100) / 10, sounds: [...new Set(w.__sfx)] }), 700); } else setTimeout(tick, 50); }; tick();
});
createRoot(document.getElementById('root')!).render(<Bench />);
void document.fonts.ready.then(() => { w.__ready = true; });
const auto = q.get('bot'); if (auto) setTimeout(() => void w.__run({ lose: auto === 'lose' }), 400);
