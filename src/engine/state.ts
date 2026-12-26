import { MAIN, MINOR, type CharId, type MainId } from '../story/catalog';
import type { Cond, Effect, GameState, Player, RationGroup, Rel } from './types';

export const SAVE_VERSION = 1;
const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n));

export function newState(player: Omit<Player, 'hp' | 'exposure'>, startScene: string): GameState {
  const rel = {} as GameState['rel'];
  for (const m of MAIN) rel[m] = { trust: 45, loyalty: 35, fear: 8, resentment: 5, respect: 45 };
  const chars = {} as GameState['chars'];
  for (const c of [...MAIN, ...MINOR]) chars[c] = { status: 'unmet' };
  return {
    v: SAVE_VERSION, id: Math.random().toString(36).slice(2, 10), startedAt: Date.now(), playSeconds: 0,
    player: { ...player, hp: 100, exposure: 0 },
    chapter: 1, scene: startScene, pc: 0,
    stage: { set: null, mood: '', actors: {}, ambience: 'none', music: 'none' },
    rel, chars, res: { food: 6, water: 8, medicine: 2, fuel: 6, parts: 0, battery: 2 },
    morale: 60, souls: 0, flags: {}, evidence: [], items: [], promises: {}, decisions: [], journal: [], objectives: [], log: [], ending: null,
  };
}

/** Main characters still with the group. */
export const survivorsOf = (s: GameState): MainId[] => MAIN.filter((m) => m !== 'gabriel' && (s.chars[m].status === 'aboard' || s.chars[m].status === 'nearby'));

function readNum(s: GameState, path: string): number {
  let v: unknown = s;
  // Flag names may contain dots, so only the first part of the path is a plain key.
  if (path.startsWith('flags.')) v = s.flags[path.slice(6)];
  else for (const k of path.split('.')) v = (v as Record<string, unknown> | undefined)?.[k];
  return typeof v === 'number' ? v : v === true ? 1 : 0;
}

export function test(s: GameState, c: Cond | undefined): boolean {
  if (!c) return true;
  switch (c.c) {
    case 'flag': return c.eq === undefined ? !!s.flags[c.key] : c.eq === false ? !s.flags[c.key] : s.flags[c.key] === c.eq;
    case 'num': { const v = readNum(s, c.path); return c.op === '>=' ? v >= c.n : c.op === '<=' ? v <= c.n : c.op === '>' ? v > c.n : c.op === '<' ? v < c.n : v === c.n; }
    case 'status': return c.in.includes(s.chars[c.who].status);
    case 'evidence': return s.evidence.includes(c.id);
    case 'item': return s.items.includes(c.id);
    case 'bg': return c.is.includes(s.player.background);
    case 'player': return s.player[c.key] === c.is;
    case 'promise': return s.promises[c.id] === c.is;
    case 'promisesBroken': return Object.values(s.promises).filter((p) => p === 'broken').length >= c.n;
    case 'evidenceCount': return s.evidence.length >= c.n;
    case 'survivors': { const n = survivorsOf(s).length; return c.op === '>=' ? n >= c.n : n <= c.n; }
    case 'not': return !test(s, c.x);
    case 'all': return c.x.every((x) => test(s, x));
    case 'any': return c.x.some((x) => test(s, x));
  }
}

export type Notice = { kind: 'evidence' | 'item' | 'objective' | 'done'; id: string; text: string };
export function apply(s: GameState, fx: Effect[] | undefined, names: { evidence: Record<string, { title: string }>; items: Record<string, { title: string }> }, notify?: (n: Notice) => void): void {
  for (const f of fx ?? []) switch (f.e) {
    case 'rel': { const r = s.rel[f.who]; for (const [k, v] of Object.entries(f.d) as [keyof Rel, number][]) r[k] = clamp(r[k] + v); break; }
    case 'res': s.res[f.key] = clamp(s.res[f.key] + f.n, 0, 99); break;
    case 'flag': s.flags[f.key] = f.val; break;
    case 'inc': s.flags[f.key] = (typeof s.flags[f.key] === 'number' ? (s.flags[f.key] as number) : 0) + f.n; break;
    case 'evidence': if (!s.evidence.includes(f.id)) { s.evidence.push(f.id); notify?.({ kind: 'evidence', id: f.id, text: names.evidence[f.id]?.title ?? f.id }); } break;
    case 'item':
      if (f.lose) s.items = s.items.filter((i) => i !== f.id);
      else if (!s.items.includes(f.id)) { s.items.push(f.id); notify?.({ kind: 'item', id: f.id, text: names.items[f.id]?.title ?? f.id }); }
      break;
    // Ordinary effects can bring the player close to death, never kill. Only an explicit `die` step does that.
    case 'hp': s.player.hp = clamp(s.player.hp + f.n, 5); break;
    case 'exposure': s.player.exposure = clamp(s.player.exposure + f.n, 0, 95); break;
    case 'morale': s.morale = clamp(s.morale + f.n); break;
    case 'souls': s.souls = Math.max(1, s.souls + f.n); break;
    case 'status': s.chars[f.who] = { status: f.to, note: f.note ?? s.chars[f.who].note }; break;
    case 'promise': s.promises[f.id] = f.to; break;
    case 'journal': s.journal.push({ chapter: s.chapter, text: f.text }); break;
    case 'objective': {
      const o = s.objectives.find((x) => x.id === f.id);
      if (f.done) { if (o && !o.done) { o.done = true; notify?.({ kind: 'done', id: f.id, text: o.text }); } }
      else if (!o) { s.objectives.push({ id: f.id, text: f.text ?? f.id, done: false }); notify?.({ kind: 'objective', id: f.id, text: f.text ?? f.id }); }
      break;
    }
  }
}

/** Packs each group needs for a full ration. */
export const RATION_NEED: Record<RationGroup, number> = { crew: 2, hurt: 2, young: 2, rest: 4, you: 1 };
export function applyRation(s: GameState, id: string, askFood: number, give: Record<RationGroup, number>): void {
  const used = Object.values(give).reduce((a, b) => a + b, 0);
  const food = Math.min(used, askFood, s.res.food);
  s.res.food -= food; s.res.water = Math.max(0, s.res.water - (used - food));
  let worst = 'none', worstGap = 0;
  for (const g of Object.keys(RATION_NEED) as RationGroup[]) {
    const gap = 1 - Math.min(1, (give[g] ?? 0) / RATION_NEED[g]);
    s.flags[`${id}.short_${g}`] = gap >= 0.5;
    if (gap > worstGap) { worst = g; worstGap = gap; }
    s.morale = clamp(s.morale - Math.round(gap * 4));
  }
  s.flags[`${id}.worst`] = worst;
  if (give.you < RATION_NEED.you) s.player.hp = clamp(s.player.hp - 8, 5);
}

const PRON = { she: ['she', 'her', 'her', 'is', 'has'], he: ['he', 'him', 'his', 'is', 'has'], they: ['they', 'them', 'their', 'are', 'have'] } as const;
/** Fills {name}, {they}, {them}, {their}, {are}, {have} and the capitalised forms. */
export function fill(text: string, s: GameState): string {
  const p = PRON[s.player.pronouns];
  const map: Record<string, string> = { name: s.player.name, they: p[0], them: p[1], their: p[2], are: p[3], have: p[4] };
  return text.replace(/\{(\w+)\}/g, (m, k: string) => {
    const v = map[k.toLowerCase()];
    return v === undefined ? m : k[0] === k[0].toUpperCase() ? v[0].toUpperCase() + v.slice(1) : v;
  });
}

export const isMain = (c: CharId): c is MainId => (MAIN as readonly string[]).includes(c);
