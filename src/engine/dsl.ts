// Small helpers that story files use to write scenes. See docs/STORY_GUIDE.md.
import type { CharId, Emotion, MarkOf, MoodOf, MusicId, AmbienceId, Pose, SetId, SfxId, SpeakerId, ViewOf, MainId } from '../story/catalog';
import type { Background, ChapterDef, CharStatus, ChoiceDef, Cond, CutShot, DeathKind, Effect, StageState, ExploreDef, OptionDef, Rel, ResKey, SceneDef, Shot, SpotDef, Step, TalkDef, TaskSpec } from './types';

type CastEntry<S extends SetId> = MarkOf<S> | { mark: MarkOf<S>; pose?: Pose; emotion?: Emotion; look?: CharId | 'you' };
type SayOpts = { emotion?: Emotion; pose?: Pose; shot?: Shot; whisper?: boolean; to?: CharId | 'you'; auto?: number };

// ---- structure
export const chapter = (c: ChapterDef): ChapterDef => c;
export const scene = (id: string, name: string, steps: Step[]): SceneDef => ({ id, name, steps });
export const title = (chapter: number, title: string, place: string, time: string): Step => ({ t: 'title', chapter, title, place, time });
export const goto = (scene: string): Step => ({ t: 'goto', scene });
export const chapterEnd = (): Step => ({ t: 'chapterEnd' });
export const ending = (id: string): Step => ({ t: 'ending', id });
/** The player dies. The scene starts again afterwards, so always give a fair warning in the option's `cost`. */
export const die = (how: DeathKind, cause: string): Step => ({ t: 'die', how, cause });

// ---- staging
export function stage<S extends SetId>(set: S, o: { mood: MoodOf<S>; cast?: Partial<Record<CharId, CastEntry<S>>>; ambience?: AmbienceId; music?: MusicId; label?: string; view?: ViewOf<S>; shot?: Shot; via?: Shot['via']; crowd?: StageState['crowd'] }): Step {
  const cast: Extract<Step, { t: 'stage' }>['cast'] = {};
  for (const [id, v] of Object.entries(o.cast ?? {}) as [CharId, CastEntry<S>][]) {
    const e = typeof v === 'object' ? (v as { mark: string; pose?: Pose; emotion?: Emotion; look?: CharId | 'you' }) : { mark: v as string };
    const seat = /seat|chair|bench|council_left|council_right/.test(e.mark);
    cast[id] = { mark: e.mark, pose: e.pose ?? (seat ? 'sit' : 'stand'), emotion: e.emotion ?? 'neutral', look: e.look ?? null };
  }
  return { t: 'stage', set, mood: o.mood, cast, ambience: o.ambience, music: o.music, label: o.label, via: o.via, crowd: o.crowd, shot: o.shot ?? (o.view ? { view: o.view } : undefined) };
}
export const mood = (mood: string): Step => ({ t: 'mood', mood });
export const music = (id: MusicId): Step => ({ t: 'music', id });
export const ambience = (id: AmbienceId): Step => ({ t: 'ambience', id });
export const sfx = (id: SfxId, vol?: number): Step => ({ t: 'sfx', id, vol });
export const shake = (power = 0.5): Step => ({ t: 'shake', power });
export const flash = (color: 'white' | 'red' | 'black' = 'white', s = 0.6): Step => ({ t: 'flash', color, s });
export const wait = (s: number): Step => ({ t: 'wait', s });
export const act = (who: CharId, o: Omit<Extract<Step, { t: 'act' }>, 't' | 'who'>): Extract<Step, { t: 'act' }> => ({ t: 'act', who, ...o });
export const exit = (who: CharId): Extract<Step, { t: 'act' }> => ({ t: 'act', who, out: true });
export const shot = (shot: Shot): Step => ({ t: 'shot', shot });
/** A cinematic sequence with black bars. Plays by itself, the player can skip it. */
export const cut = (...shots: CutShot[]): Step => ({ t: 'cut', shots });

// ---- words
export const say = (who: SpeakerId, text: string, o: SayOpts = {}): Step => ({ t: 'say', who, text, ...o });
export const you = (text: string, o: SayOpts = {}): Step => ({ t: 'say', who: 'you', text, ...o });
export const think = (text: string): Step => ({ t: 'think', text });
export const narr = (text: string): Step => ({ t: 'narr', text });
export const message = (from: string, text: string): Step => ({ t: 'message', from, text });
export const alert = (text: string): Step => ({ t: 'alert', text });

// ---- logic
export const fx = (...fx: Effect[]): Step => ({ t: 'fx', fx });
export const when = (cond: Cond, then: Step[], otherwise?: Step[]): Step => ({ t: 'when', if: cond, then, else: otherwise });
export const choose = (choice: ChoiceDef): Step => ({ t: 'choice', choice });
export const opt = (id: string, text: string, o: Omit<OptionDef, 'id' | 'text'> = {}): OptionDef => ({ id, text, ...o });
export const explore = (explore: ExploreDef): Step => ({ t: 'explore', explore });
export const spot = (at: string, label: string, steps: Step[], o: Omit<SpotDef, 'at' | 'label' | 'steps'> = {}): SpotDef => ({ at, label, steps, ...o });
export const talk = (who: CharId, steps: Step[], o: Omit<TalkDef, 'who' | 'steps'> = {}): TalkDef => ({ who, steps, ...o });
export const task = (task: TaskSpec, win: Step[], lose: Step[]): Step => ({ t: 'task', task, win, lose });
export const ration = (id: string, food: number, water: number, intro: string): Step => ({ t: 'ration', id, food, water, intro });

// ---- effects
export const rel = (who: MainId, d: Partial<Rel>): Effect => ({ e: 'rel', who, d });
export const res = (key: ResKey, n: number): Effect => ({ e: 'res', key, n });
export const set = (key: string, val: boolean | number | string = true): Effect => ({ e: 'flag', key, val });
export const inc = (key: string, n = 1): Effect => ({ e: 'inc', key, n });
export const evid = (id: string): Effect => ({ e: 'evidence', id });
export const item = (id: string): Effect => ({ e: 'item', id });
export const loseItem = (id: string): Effect => ({ e: 'item', id, lose: true });
export const hp = (n: number): Effect => ({ e: 'hp', n });
export const exposure = (n: number): Effect => ({ e: 'exposure', n });
export const morale = (n: number): Effect => ({ e: 'morale', n });
export const souls = (n: number): Effect => ({ e: 'souls', n });
export const status = (who: CharId, to: CharStatus, note?: string): Effect => ({ e: 'status', who, to, note });
export const promise = (id: string, to: 'made' | 'kept' | 'broken' = 'made'): Effect => ({ e: 'promise', id, to });
export const journal = (text: string): Effect => ({ e: 'journal', text });
export const objective = (id: string, text: string): Effect => ({ e: 'objective', id, text });
export const done = (id: string): Effect => ({ e: 'objective', id, done: true });

// ---- conditions
export const has = (key: string): Cond => ({ c: 'flag', key });
export const is = (key: string, eq: boolean | number | string): Cond => ({ c: 'flag', key, eq });
export const count = (key: string, op: '>=' | '<=' | '>' | '<' | '==', n: number): Cond => ({ c: 'num', path: `flags.${key}`, op, n });
export const relIs = (who: MainId, key: keyof Rel, op: '>=' | '<=' | '>' | '<', n: number): Cond => ({ c: 'num', path: `rel.${who}.${key}`, op, n });
export const trusts = (who: MainId, n = 55): Cond => relIs(who, 'trust', '>=', n);
export const resIs = (key: ResKey, op: '>=' | '<=' | '>' | '<', n: number): Cond => ({ c: 'num', path: `res.${key}`, op, n });
export const hpIs = (op: '>=' | '<=' | '>' | '<', n: number): Cond => ({ c: 'num', path: 'player.hp', op, n });
export const exposureIs = (op: '>=' | '<=' | '>' | '<', n: number): Cond => ({ c: 'num', path: 'player.exposure', op, n });
export const moraleIs = (op: '>=' | '<=' | '>' | '<', n: number): Cond => ({ c: 'num', path: 'morale', op, n });
export const statusIs = (who: CharId, ...s: CharStatus[]): Cond => ({ c: 'status', who, in: s });
/** Travelling with the group right now. */
export const here = (who: CharId): Cond => ({ c: 'status', who, in: ['aboard', 'nearby'] });
export const dead = (who: CharId): Cond => ({ c: 'status', who, in: ['dead'] });
export const knows = (evidence: string): Cond => ({ c: 'evidence', id: evidence });
export const holds = (item: string): Cond => ({ c: 'item', id: item });
export const bg = (...b: Background[]): Cond => ({ c: 'bg', is: b });
export const traveling = (is: 'alone' | 'meeting'): Cond => ({ c: 'player', key: 'traveling', is });
export const regret = (is: 'goodbye' | 'apology' | 'work'): Cond => ({ c: 'player', key: 'regret', is });
export const values = (is: 'protect' | 'truth' | 'survive'): Cond => ({ c: 'player', key: 'value', is });
export const promised = (id: string, is: 'made' | 'kept' | 'broken' = 'made'): Cond => ({ c: 'promise', id, is });
export const brokenPromises = (n: number): Cond => ({ c: 'promisesBroken', n });
export const evidenceCount = (n: number): Cond => ({ c: 'evidenceCount', n });
/** How many of the 12 main characters are still with the group. */
export const survivors = (op: '>=' | '<=', n: number): Cond => ({ c: 'survivors', op, n });
export const not = (x: Cond): Cond => ({ c: 'not', x });
export const all = (...x: Cond[]): Cond => ({ c: 'all', x });
export const any = (...x: Cond[]): Cond => ({ c: 'any', x });
