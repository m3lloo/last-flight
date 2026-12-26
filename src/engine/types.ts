import type { AmbienceId, CharId, Emotion, MainId, MusicId, Pose, SetId, SfxId, SpeakerId } from '../story/catalog';

export type RelKey = 'trust' | 'loyalty' | 'fear' | 'resentment' | 'respect';
export type Rel = Record<RelKey, number>;
export type ResKey = 'food' | 'water' | 'medicine' | 'fuel' | 'parts' | 'battery';
export type CharStatus = 'unmet' | 'aboard' | 'nearby' | 'separated' | 'missing' | 'captured' | 'dead' | 'left';
export type Background = 'office' | 'nurse' | 'it' | 'mechanic' | 'teacher' | 'journalist' | 'student' | 'traveler';
export type Pronouns = 'she' | 'he' | 'they';

export interface Player {
  name: string; pronouns: Pronouns; look: number; background: Background;
  traveling: 'alone' | 'meeting'; regret: 'goodbye' | 'apology' | 'work'; value: 'protect' | 'truth' | 'survive';
  /** 0..100. At 0 the player dies. */ hp: number;
  /** 0..100 lifetime sunlight damage. */ exposure: number;
}

/** Everything the 3D renderer needs to rebuild the picture after loading a save. */
export interface StageState {
  set: SetId | null; mood: string;
  actors: Partial<Record<CharId, { mark: string; pose: Pose; emotion: Emotion; look?: CharId | 'you' | null }>>;
  ambience: AmbienceId; music: MusicId;
  /** Text dressed onto the set, such as an airport name. */ label?: string;
  /** What the background people do. Normally decided by place, mood and music (src/three/rush.ts). */ crowd?: 'calm' | 'fear' | 'run' | 'gone';
}

export interface DecisionRecord { id: string; chapter: number; scene: string; prompt: string; option: string; text: string; major: boolean }
export interface Objective { id: string; text: string; done: boolean }

export interface GameState {
  v: number; id: string; startedAt: number; playSeconds: number;
  player: Player;
  chapter: number; scene: string; pc: number;
  stage: StageState;
  rel: Record<MainId, Rel>;
  chars: Record<CharId, { status: CharStatus; note?: string }>;
  res: Record<ResKey, number>;
  morale: number; souls: number;
  flags: Record<string, boolean | number | string>;
  evidence: string[]; items: string[];
  promises: Record<string, 'made' | 'kept' | 'broken'>;
  decisions: DecisionRecord[];
  journal: { chapter: number; text: string }[];
  objectives: Objective[];
  log: { who: string; text: string }[];
  ending: string | null;
}

// ---------------------------------------------------------------- conditions
export type Cond =
  | { c: 'flag'; key: string; eq?: boolean | number | string }
  | { c: 'num'; path: string; op: '>=' | '<=' | '>' | '<' | '=='; n: number }
  | { c: 'status'; who: CharId; in: CharStatus[] }
  | { c: 'evidence'; id: string } | { c: 'item'; id: string }
  | { c: 'bg'; is: Background[] }
  | { c: 'player'; key: 'traveling' | 'regret' | 'value'; is: string }
  | { c: 'promise'; id: string; is: 'made' | 'kept' | 'broken' }
  | { c: 'promisesBroken'; n: number }
  | { c: 'evidenceCount'; n: number } | { c: 'survivors'; op: '>=' | '<='; n: number }
  | { c: 'not'; x: Cond } | { c: 'all'; x: Cond[] } | { c: 'any'; x: Cond[] };

// ---------------------------------------------------------------- effects
export type Effect =
  | { e: 'rel'; who: MainId; d: Partial<Rel> }
  | { e: 'res'; key: ResKey; n: number }
  | { e: 'flag'; key: string; val: boolean | number | string }
  | { e: 'inc'; key: string; n: number }
  | { e: 'evidence'; id: string } | { e: 'item'; id: string; lose?: boolean }
  | { e: 'hp'; n: number } | { e: 'exposure'; n: number } | { e: 'morale'; n: number } | { e: 'souls'; n: number }
  | { e: 'status'; who: CharId; to: CharStatus; note?: string }
  | { e: 'promise'; id: string; to: 'made' | 'kept' | 'broken' }
  | { e: 'journal'; text: string }
  | { e: 'objective'; id: string; text?: string; done?: boolean };

// ---------------------------------------------------------------- camera
export interface Shot {
  /** Frame one character. */ on?: CharId;
  /** Frame two characters. */ two?: [CharId, CharId];
  /** A fixed viewpoint of the current set. */ view?: string;
  size?: 'extreme' | 'close' | 'medium' | 'wide';
  angle?: 'front' | 'left' | 'right' | 'back' | 'low' | 'high';
  /** Look at `on` over this character's shoulder. */ over?: CharId;
  move?: 'static' | 'push' | 'pull' | 'pan_left' | 'pan_right' | 'orbit' | 'handheld' | 'crane_up' | 'crane_down' | 'shake';
  /** Seconds. */ dur?: number;
  /** How to arrive at this shot. Default is a hard cut. */ via?: 'cut' | 'glide' | 'fade' | 'white';
}

// ---------------------------------------------------------------- 2D and 3D tasks
export type TaskKind =
  | 'wires' | 'radio' | 'hold' | 'lock' | 'pulse' | 'valve' | 'steady' | 'scan' | 'deduce' // 2D
  | 'sunrun' | 'sneak'; // 3D, only in sets whose `run` matches
export interface TaskSpec {
  kind: TaskKind; id: string; title: string; brief: string;
  /** 1 easy .. 5 brutal */ level: number;
  seconds?: number;
  /** scan: lines of a document, wrong ones marked. */ lines?: { text: string; wrong?: boolean }[];
  /** deduce: pick the clues that prove the claim. */ claim?: string; clues?: { text: string; proof?: boolean; needs?: Cond }[];
  /** radio: what is heard when the signal locks. */ message?: string;
  /** sunrun, sneak: where the player starts and must arrive. */ from?: string; to?: string;
  /** sunrun, sneak: optional things to grab on the way. */ grab?: string[];
}

// ---------------------------------------------------------------- steps written by the story
export type Step =
  | { t: 'say'; who: SpeakerId; text: string; emotion?: Emotion; pose?: Pose; shot?: Shot; whisper?: boolean; to?: CharId | 'you'; auto?: number }
  | { t: 'think'; text: string } | { t: 'narr'; text: string }
  | { t: 'stage'; set: SetId; mood: string; cast?: StageState['actors']; ambience?: AmbienceId; music?: MusicId; label?: string; shot?: Shot; via?: Shot['via']; crowd?: StageState['crowd'] }
  | { t: 'mood'; mood: string } | { t: 'music'; id: MusicId } | { t: 'ambience'; id: AmbienceId } | { t: 'sfx'; id: SfxId; vol?: number }
  | { t: 'act'; who: CharId; mark?: string; pose?: Pose; emotion?: Emotion; look?: CharId | 'you' | null; run?: boolean; out?: boolean }
  | { t: 'shot'; shot: Shot }
  | { t: 'cut'; shots: CutShot[] }
  | { t: 'wait'; s: number }
  | { t: 'fx'; fx: Effect[] }
  | { t: 'when'; if: Cond; then: Step[]; else?: Step[] }
  | { t: 'choice'; choice: ChoiceDef }
  | { t: 'explore'; explore: ExploreDef }
  | { t: 'task'; task: TaskSpec; win: Step[]; lose: Step[] }
  | { t: 'ration'; id: string; food: number; water: number; intro: string }
  | { t: 'title'; chapter: number; title: string; place: string; time: string }
  | { t: 'message'; from: string; text: string }
  | { t: 'alert'; text: string }
  | { t: 'shake'; power: number } | { t: 'flash'; color: 'white' | 'red' | 'black'; s: number }
  | { t: 'goto'; scene: string }
  | { t: 'chapterEnd' }
  | { t: 'die'; cause: string; how?: DeathKind }
  | { t: 'ending'; id: string };

export interface CutShot { shot: Shot; dur: number; sub?: { who: SpeakerId; text: string; emotion?: Emotion }; sfx?: SfxId; music?: MusicId; acts?: Extract<Step, { t: 'act' }>[]; shake?: number; flash?: 'white' | 'red' | 'black'; mood?: string }
export interface OptionDef {
  id: string; text: string;
  /** Option is hidden unless true. */ if?: Cond;
  /** Option is shown but greyed out with `lockedText` unless true. */ need?: Cond; lockedText?: string;
  /** A short honest line about the known cost or risk. */ cost?: string;
  /** Marks an option opened by evidence or background. */ tag?: 'evidence' | 'background' | 'trust' | 'lie' | 'promise';
  fx?: Effect[]; steps?: Step[]; goto?: string;
}
export interface ChoiceDef {
  id: string; prompt: string; major?: boolean;
  /** Countdown for emergencies only. */ seconds?: number; onTimeout?: string;
  /** What is at stake, shown on major decisions. Two or three short lines. */ stakes?: string[];
  options: OptionDef[];
}
export interface SpotDef { at: string; label: string; if?: Cond; /** Required before the player may finish. */ must?: boolean; /** Can be used again. */ again?: boolean; fx?: Effect[]; steps: Step[] }
export interface TalkDef { who: CharId; label?: string; if?: Cond; must?: boolean; again?: boolean; fx?: Effect[]; steps: Step[] }
export interface ExploreDef {
  id: string; objective: string; from?: string;
  spots?: SpotDef[]; talks?: TalkDef[];
  /** Text on the "move on" action. */ leave: string;
  /** How many actions fit before time runs out. The hard choice is what to skip. */ actions?: number;
  /** Steps when the actions run out. */ onSpent?: Step[];
}
export interface SceneDef { id: string; name: string; steps: Step[] }
export interface ChapterDef { n: number; title: string; place: string; time: string; blurb: string; start: string; scenes: SceneDef[] }

// ---------------------------------------------------------------- what the engine shows
export interface OptionView { id: string; text: string; locked: boolean; lockedText?: string; cost?: string; tag?: OptionDef['tag'] }
export type View =
  | { k: 'say'; who: SpeakerId; text: string; whisper?: boolean; emotion?: Emotion; auto?: number }
  | { k: 'think'; text: string } | { k: 'narr'; text: string }
  | { k: 'choice'; id: string; prompt: string; major: boolean; seconds?: number; onTimeout?: string; stakes?: string[]; options: OptionView[] }
  | { k: 'explore'; id: string; objective: string; from?: string; leave: string; canLeave: boolean; missing: string[]; actionsLeft: number | null; spots: { key: string; at: string; label: string; used: boolean; must: boolean }[]; talks: { key: string; who: CharId; label: string; used: boolean; must: boolean }[] }
  | { k: 'task'; task: TaskSpec }
  | { k: 'cut'; shots: CutShot[] }
  | { k: 'wait'; s: number }
  | { k: 'ration'; id: string; food: number; water: number; intro: string }
  | { k: 'title'; chapter: number; title: string; place: string; time: string; souls: number }
  | { k: 'message'; from: string; text: string } | { k: 'alert'; text: string }
  | { k: 'chapterEnd'; chapter: number }
  | { k: 'dead'; cause: string }
  | { k: 'ending'; id: string };

export type Input =
  | { i: 'next' } | { i: 'option'; id: string } | { i: 'use'; key: string } | { i: 'leave' }
  | { i: 'task'; win: boolean; score?: number; grabbed?: string[]; damage?: number }
  | { i: 'ration'; give: Record<RationGroup, number> };
export const RATION_GROUPS = ['crew', 'hurt', 'young', 'rest', 'you'] as const;
export type RationGroup = (typeof RATION_GROUPS)[number];

/** Non-blocking things the engine tells the renderer and the audio to do. */
/** How the player dies: what the last seconds look like. */
export type DeathKind = 'sun' | 'shot' | 'cold' | 'hit';
export type StageEvent = Extract<Step, { t: 'stage' | 'mood' | 'music' | 'ambience' | 'sfx' | 'act' | 'shot' | 'shake' | 'flash' }>
  | { t: 'speaker'; who: SpeakerId; emotion?: Emotion; shot?: Shot; pose?: Pose; to?: CharId | 'you' }
  | { t: 'die'; how: DeathKind }
  | { t: 'notice'; kind: 'evidence' | 'item' | 'objective' | 'done'; id: string; text: string };
