// All progress lives in the browser's localStorage. Nothing is sent anywhere.
import { SAVE_VERSION } from './state';
import type { GameState } from './types';

const KEY = 'lastflight';
export type SlotId = 'auto' | 'checkpoint' | 'replay' | 'slot1' | 'slot2' | 'slot3' | 'slot4' | 'slot5';
export interface SlotInfo { slot: SlotId; at: number; chapter: number; chapterTitle: string; place: string; name: string; playSeconds: number; souls: number }
interface SlotData { info: SlotInfo; state: GameState }

export interface Settings {
  quality: 'auto' | 'low' | 'medium' | 'high';
  master: number; music: number; sfx: number; ambience: number;
  textSpeed: 'slow' | 'normal' | 'fast' | 'instant'; textSize: 'small' | 'normal' | 'large'; captionBg: boolean;
  timers: boolean; relaxedTasks: boolean; reduceMotion: boolean; reduceFlash: boolean;
  sensitivity: number; invertY: boolean; showFps: boolean; autoAdvance: boolean;
}
export const DEFAULT_SETTINGS: Settings = { quality: 'auto', master: 0.8, music: 0.7, sfx: 0.9, ambience: 0.8, textSpeed: 'normal', textSize: 'normal', captionBg: true, timers: true, relaxedTasks: false, reduceMotion: false, reduceFlash: false, sensitivity: 1, invertY: false, showFps: false, autoAdvance: false };
/** Progress that is shared by every playthrough. */
export interface Profile { chaptersReached: number; endings: string[]; chapterStarts: Record<number, GameState>; seenIntro: boolean }

function read<T>(k: string): T | null { try { const r = localStorage.getItem(`${KEY}.${k}`); return r ? (JSON.parse(r) as T) : null; } catch { return null; } }
/** Returns false when the browser refuses (storage full or blocked), so the game can warn the player. */
function write(k: string, v: unknown): boolean { try { localStorage.setItem(`${KEY}.${k}`, JSON.stringify(v)); return true; } catch { return false; } }

const valid = (d: SlotData | null): d is SlotData => !!d && !!d.state && d.state.v === SAVE_VERSION && typeof d.state.scene === 'string' && !!d.info;
export const saveSlot = (slot: SlotId, state: GameState, meta: { chapterTitle: string; place: string }): boolean =>
  write(`save.${slot}`, { info: { slot, at: Date.now(), chapter: state.chapter, ...meta, name: state.player.name, playSeconds: state.playSeconds, souls: state.souls }, state } satisfies SlotData);
export const loadSlot = (slot: SlotId): GameState | null => { const d = read<SlotData>(`save.${slot}`); return valid(d) ? d.state : null; };
export const slotInfo = (slot: SlotId): SlotInfo | null => { const d = read<SlotData>(`save.${slot}`); return valid(d) ? d.info : null; };
export const deleteSlot = (slot: SlotId): void => { try { localStorage.removeItem(`${KEY}.save.${slot}`); } catch { /* storage blocked */ } };
export const MANUAL_SLOTS: SlotId[] = ['slot1', 'slot2', 'slot3', 'slot4', 'slot5'];

export const loadSettings = (): Settings => ({ ...DEFAULT_SETTINGS, ...(read<Partial<Settings>>('settings') ?? {}) });
export const saveSettings = (s: Settings): boolean => write('settings', s);
export const loadProfile = (): Profile => ({ chaptersReached: 0, endings: [], chapterStarts: {}, seenIntro: false, ...(read<Partial<Profile>>('profile') ?? {}) });
export const saveProfile = (p: Profile): boolean => write('profile', p);
