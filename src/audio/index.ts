// The sound of the game as the other parts see it. Nothing in here may ever stop the game: no sound card, a blocked page or a very old browser only mean silence.
import type { AudioApi } from '../game/api';
import type { AmbienceId, MusicId } from '../story/catalog';
import { Bank, PART, SOON } from './bank';
import { KIT } from './band';
import { Engine, type Volumes } from './engine';
import { warmFor } from './music';

let bank: Bank | null = null, engine: Engine | null = null, game: AudioContext | null = null, ui: AudioContext | null = null, broken = false, frozen = false, stopTimer = 0;
let volumes: Volumes = { master: 0.8, music: 0.7, sfx: 0.9, ambience: 0.8 };
/** What was asked for before the first click. */
const wish: { ambience: AmbienceId; music: MusicId } = { ambience: 'none', music: 'none' };

const safe = <A extends unknown[]>(f: (...a: A) => void) => (...a: A): void => { try { f(...a); } catch (e) { if (import.meta.env.DEV) console.error('sound', e); } };
const live = <A extends unknown[]>(f: (e: Engine, ...a: A) => void) => safe((...a: A) => { if (engine) f(engine, ...a); });

/** The first music is made while the title screen is still waiting for its click. */
const prepare = safe(() => {
  if (bank) return;
  if (typeof AudioContext === 'undefined' || typeof AudioBuffer === 'undefined') { broken = true; return; }
  bank = new Bank(); bank.warm(['ui_select', 'ui_move', 'ui_back'], PART, 3); bank.warm([...KIT.piano, 'i_drone', 'i_swell', 'i_drum', 'l_wind', 'l_engine', ...KIT.str], PART); bank.warm(['ui_open', 'ui_type', 'ui_tick', 'decision', 'objective', 'evidence', 'pickup', 'timer_tick', 'success', 'fail', 'stinger_hard', 'stinger_soft'], SOON);
});

function open(): void {
  prepare(); if (engine || broken || !bank) return;
  // Two contexts: the game can freeze to the sample while the menus on top of it still click.
  try { game = new AudioContext({ latencyHint: 'balanced' }); ui = new AudioContext({ latencyHint: 'interactive' }); engine = new Engine(game, bank, ui); } catch { broken = true; return; }
  engine.setVolumes(volumes); if (wish.ambience !== 'none') engine.ambience(wish.ambience); if (wish.music !== 'none') engine.music.set(wish.music);
  setInterval(live((e) => { if (game?.state === 'running') e.tick(); }), 120);
  // Some browsers only let go of the sound on a later key press or touch.
  const again = () => { if (!frozen && !document.hidden) wake(); if (game?.state === 'running' && ui?.state === 'running') for (const t of ['pointerdown', 'keydown'] as const) removeEventListener(t, again, true); };
  for (const t of ['pointerdown', 'keydown'] as const) addEventListener(t, again, true);
  document.addEventListener('visibilitychange', safe(() => { if (document.hidden) { sleep(); void ui?.suspend(); } else { void ui?.resume(); if (!frozen) wake(); } }));
}
/** Fades out first, then stops the clock of the game sound, so nothing is cut and nothing is missed. */
function sleep(): void { if (!game || !engine) return; clearTimeout(stopTimer); engine.fader(0, 0.14); stopTimer = window.setTimeout(() => { void game?.suspend().catch(() => undefined); }, 190); }
function wake(): void { if (!game || !engine) return; clearTimeout(stopTimer); void game.resume().catch(() => undefined); void ui?.resume().catch(() => undefined); engine.fader(1, 0.3); }

export const audio: AudioApi = {
  async unlock() {
    try { open(); if (!game || !ui) return; const ok = Promise.all([game.resume(), ui.resume()]).catch(() => undefined); await Promise.race([ok, new Promise((r) => setTimeout(r, 300))]); } catch { /* silent game */ }
  },
  setVolumes: safe((v) => { volumes = { master: v.master, music: v.music, sfx: v.sfx, ambience: v.ambience }; engine?.setVolumes(volumes); }),
  ambience: safe((id, fade) => { wish.ambience = id; engine?.ambience(id, fade); }),
  music: safe((id, fade) => { wish.music = id; if (engine) engine.music.set(id, fade); else if (bank) warmFor(bank, id); }),
  sfx: live((e, id, o) => { e.sfx(id, o); }),
  expect: safe((ids, urgent) => { bank?.warm(ids, urgent ? PART : SOON); }),
  footstep: live((e, s, running) => { e.footstep(s, running); }),
  tension: live((e, l) => { e.tension(l); }),
  duck: live((e, a, s) => { e.duck(a, s); }),
  muffle: live((e, on) => { e.muffle(on); }),
  radioTune: live((e, c) => { e.radioTune(c); }),
  sunExposure: live((e, l) => { e.sunExposure(l); }),
  suspend: safe((on) => { if (on === frozen) return; frozen = on; if (on) sleep(); else if (!document.hidden) wake(); }),
};

if (typeof window !== 'undefined') setTimeout(prepare, 250);
