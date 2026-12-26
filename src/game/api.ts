// The contracts between the parts of the game. Each part is built separately against these.
import type { AmbienceId, CharId, MusicId, SfxId, SpeakerId } from '../story/catalog';
import type { CutShot, StageEvent, StageState, TaskSpec, View } from '../engine/types';
import type { Settings } from '../engine/save';

export type Quality = 'low' | 'medium' | 'high';
export type Surface = 'tile' | 'carpet' | 'concrete' | 'metal' | 'snow' | 'wood' | 'wet';

export interface AudioApi {
  /** Must be called inside a click or key press, or browsers stay silent. */
  unlock(): Promise<void>;
  setVolumes(v: Pick<Settings, 'master' | 'music' | 'sfx' | 'ambience'>): void;
  ambience(id: AmbienceId, fade?: number): void;
  music(id: MusicId, fade?: number): void;
  sfx(id: SfxId, o?: { vol?: number; pan?: number; rate?: number }): void;
  /** Sounds that will be needed soon: they are made in the background, so they start on time on slow computers too. */
  expect(ids: readonly SfxId[], urgent?: boolean): void;
  footstep(surface: Surface, running: boolean): void;
  /** 0 calm .. 1 panic: adds layers (pulse, high strings, heartbeat) on top of the current music. */
  tension(level: number): void;
  /** Lower everything for a moment, for example during a reveal. */
  duck(amount: number, seconds: number): void;
  /** As if heard under water or after an explosion. */
  muffle(on: boolean): void;
  /** A live tone for the radio mini-game: 0 = only static, 1 = clear signal. null stops it. */
  radioTune(clarity: number | null): void;
  /** Live sizzling hum while the player stands in daylight. 0 stops it. */
  sunExposure(level: number): void;
  /** Pause menu and hidden tab. */
  suspend(on: boolean): void;
}

export interface Focus { key: string; label: string; kind: 'spot' | 'talk' | 'leave' | 'goal' | 'grab'; used: boolean }
/** HUD numbers for the 3D danger runs. */
export interface RunHud { exposure: number; danger: number; secondsLeft: number | null; hint: string; seen: boolean }
export interface RunResult { win: boolean; damage: number; grabbed: string[] }

export interface StageApi {
  /** Attach to the page once. */
  mount(host: HTMLElement): void;
  configure(o: { quality: Quality | 'auto'; reduceMotion: boolean; reduceFlash: boolean; sensitivity: number; invertY: boolean }): void;
  /** The quality in use after 'auto' has decided. */
  readonly activeQuality: Quality;
  readonly fps: number;
  /** The slow night flight behind the main menu. */
  showMenu(): Promise<void>;
  /** Rebuild a whole picture, used when loading a save. */
  /** How many people are still on the plane. */ aboard(n: number): void;
  restore(s: StageState, player: { look: number }): Promise<void>;
  /** Handle one story event. Resolves when the next thing may happen. */
  event(e: StageEvent, s: StageState): Promise<void>;
  playCut(shots: CutShot[], on: { sub(s: { who: SpeakerId; text: string } | null): void; done(): void }): { skip(): void };
  startExplore(v: Extract<View, { k: 'explore' }>, on: { focus(f: Focus | null): void; use(key: string): void; leave(): void }): void;
  /** Use whatever is in focus (click, E, or a button on the HUD). */
  interact(): void;
  /** Walk to and use something without steering, for players who prefer clicking a list. */
  goTo(key: string): void;
  stopExplore(): void;
  startRun(t: TaskSpec, o: { relaxed: boolean }, on: { hud(h: RunHud): void; done(r: RunResult): void }): { cancel(): void };
  /** Freeze time while a menu is open. */
  setPaused(p: boolean): void;
  /** Whose face should look as if it is speaking, and for how long. */
  setSpeaking(who: CharId | null, seconds?: number, text?: string): void;
  /** A small still image of a character for the journal. Returns a data URL. */
  portrait(who: CharId): Promise<string>;
}

export type Overlay = 'pause' | 'settings' | 'journal' | 'save' | 'load' | 'chapters' | 'endings' | 'credits' | 'log' | null;
export type JournalTab = 'objectives' | 'people' | 'inventory' | 'evidence' | 'decisions' | 'map' | 'notes';
