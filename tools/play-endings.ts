// Plays the whole game once per ending, from the airport on, with one sensible plan for each.
//   npx tsx tools/play-endings.ts            proves that every ending can be reached
//   npx tsx tools/play-endings.ts marks      plays many random games and lists two people standing on the same mark
import { STORY } from '../src/story/index';
import { Runner } from '../src/engine/runner';
import { newState, RATION_NEED } from '../src/engine/state';
import type { ChoiceDef, Effect, GameState, Step } from '../src/engine/types';
import { fates, verdicts } from '../src/story/fates';

type Plan = { prefer: Record<string, string>; first?: string[]; lose?: string[]; notes: string; bg?: 'mechanic' | 'doctor' | 'journalist'; sleepy?: boolean };
let seed = 1;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

const choices = new Map<string, ChoiceDef>();
const walk = (steps: Step[] | undefined): void => { for (const s of steps ?? []) { if (s.t === 'choice') { choices.set(s.choice.id, s.choice); s.choice.options.forEach((o) => walk(o.steps)); } else if (s.t === 'when') { walk(s.then); walk(s.else); } else if (s.t === 'task') { walk(s.win); walk(s.lose); } else if (s.t === 'explore') { s.explore.spots?.forEach((x) => walk(x.steps)); s.explore.talks?.forEach((x) => walk(x.steps)); walk(s.explore.onSpent); } } };
STORY.chapters.forEach((c) => c.scenes.forEach((s) => walk(s.steps)));
/** How kind an option looks: the player who tries to do well. */
const kind = (fx: Effect[] | undefined): number => (fx ?? []).reduce((n, f) => n + (f.e === 'rel' ? (f.d.trust ?? 0) + (f.d.loyalty ?? 0) * 0.7 - (f.d.resentment ?? 0) : f.e === 'morale' ? f.n * 1.5 : f.e === 'souls' ? f.n * 4 : f.e === 'res' ? f.n * 3 : f.e === 'evidence' ? 8 : f.e === 'inc' && /selfish|hid_/.test(f.key) ? -10 : f.e === 'promise' && f.to === 'broken' ? -20 : 0), 0);

export const clashes = new Map<string, number>();
function play(plan: Plan | null): GameState {
  const s = newState({ name: 'Alex', pronouns: 'they', look: 0, background: plan?.bg ?? 'mechanic', traveling: 'meeting', regret: 'apology', value: 'protect' } as never, STORY.chapters[0].start);
  const r = new Runner(STORY, s); let snap = structuredClone(s); r.onCheckpoint = () => { snap = structuredClone(s); }; r.enter(s.scene);
  const crowd = () => { const at = new Map<string, string>(); for (const [w, a] of Object.entries(s.stage.actors)) { const o = at.get(a!.mark); if (o) { const k = `${s.scene}: ${[o, w].sort().join(' + ')} on ${s.stage.set}/${a!.mark}`; clashes.set(k, (clashes.get(k) ?? 0) + 1); } at.set(a!.mark, w); } };
  for (let i = 0; i < 6000; i++) {
    const v = r.view; crowd();
    if (v.k === 'ending') return s;
    if (v.k === 'dead') { for (const k of Object.keys(s)) delete (s as never as Record<string, unknown>)[k]; Object.assign(s, structuredClone(snap)); r.enter(s.scene); continue; }
    if (v.k === 'choice') {
      const open = v.options.filter((o) => !o.locked), ask = plan?.prefer[v.id], want = ask === 'traitor' ? String(s.flags.betrayer) : ask, def = choices.get(v.id)!;
      const o = (want && open.find((x) => x.id === want)) || (plan ? open.map((x) => ({ x, n: kind(def.options.find((y) => y.id === x.id)?.fx) + rnd() * 4 })).filter((y) => !(def.options.find((q) => q.id === y.x.id)?.steps ?? []).some((q) => q.t === 'die')).sort((a, b) => b.n - a.n)[0].x : open[Math.floor(rnd() * open.length)]);
      r.input({ i: 'option', id: o.id });
    } else if (v.k === 'explore') {
      const open = [...v.spots, ...v.talks].filter((x) => !x.used), must = open.filter((x) => x.must), key = (x: { key: string }) => x.key.split(':')[1];
      const first = plan?.first?.map((f) => open.find((x) => `${v.id}.${key(x)}` === f)).find(Boolean);
      if (!open.length) r.input({ i: 'leave' }); else r.input({ i: 'use', key: (first ?? must[0] ?? open[Math.floor(rnd() * open.length)]).key });
    } else if (v.k === 'task') r.input({ i: 'task', win: plan?.lose?.includes(v.task.id) ? false : plan ? true : rnd() < 0.6, damage: v.task.kind === 'sunrun' ? 6 : 0, grabbed: v.task.grab?.map((g) => (typeof g === 'string' ? g : (g as { spot: string }).spot)) } as never);
    else if (v.k === 'ration') { let left = v.food + v.water; const give = { crew: 0, hurt: 0, young: 0, rest: 0, you: 0 }; for (const g of Object.keys(RATION_NEED) as (keyof typeof give)[]) { const n = Math.min(left, plan ? RATION_NEED[g] : Math.floor(rnd() * (RATION_NEED[g] + 1))); give[g] = n; left -= n; } r.input({ i: 'ration', give }); }
    else if (v.k === 'chapterEnd') r.enter(STORY.chapters.find((c) => c.n === s.chapter + 1)!.start);
    else r.input({ i: 'next' });
  }
  throw new Error(`stuck in ${s.scene}`);
}

// Shared start of every good run: who is saved, what is found.
const west = { first: ['c8_look.frozen_camp', 'c8_look.manual_wheel', 'c8_look.mast_box', 'c8_search.west_map', 'c8_search.log_wall'] };
const PLANS: Record<string, Plan> = {
  together: { notes: 'Prepare the wheel, keep the records in Iris\'s hands, come back in.', prefer: { c8_who: 'me', c8_hatch: 'noah', c8_evidence: 'give' }, first: ['c8_last_talks.noah'] },
  truth: { notes: 'Repair the mast first, then send everything and survive the wheel.', prefer: { c8_who: 'me', c8_hatch: 'noah', c8_evidence: 'broadcast' }, first: ['c8_look.mast_box', 'c8_last_talks.noah'] },
  final_broadcast: { notes: 'The mast was not repaired. Give up the way back.', prefer: { c8_who: 'me', c8_hatch: 'noah', c8_evidence: 'broadcast', c8_mast_or_door: 'mast' }, lose: ['c8_mast'] },
  beyond: { notes: 'Find the Halcyon log and the two drums.', prefer: { c8_who: 'west' }, ...west },
  impostor: { notes: 'Walter turns his own wheel.', prefer: { c8_who: 'walter', c8_talk: 'walter' } },
  sacrifice: { notes: 'Marcus or Daniel goes.', prefer: { c8_who: 'marcus' } },
  betrayed: { notes: 'Never find the traitor, and trust them with the hatch.', prefer: { c8_who: 'me', c8_hatch: 'traitor' }, first: ['c8_look.manual_wheel'] },
  new_order: { notes: 'Let Gabriel follow, and share his list.', prefer: { c8_gab: 'list' } },
  no_way_home: { notes: 'Iris says no, and there is nothing left to change her mind.', prefer: { c8_talk: 'lie', c8_cold: 'plane' } },
  last_survivor: { notes: 'Ask for one place.', prefer: { c8_talk: 'one' } },
  broken_promise: { notes: 'Break two promises, then use the same word again.', prefer: { c8_answer: 'promise', c8_stay: 'key' } },
  empty_haven: { notes: 'Haven Point was empty. Stay there.', prefer: { c8_stay: 'stay' } },
};

if (process.argv[2] === 'marks') {
  const ends: Record<string, number> = {}; const n = Number(process.argv[3] ?? 300);
  for (let i = 0; i < n; i++) { seed = i + 1; const s = play(i % 3 ? null : { notes: '', prefer: {} }); ends[s.ending ?? 'dead'] = (ends[s.ending ?? 'dead'] ?? 0) + 1; }
  console.log(ends); [...clashes].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([k, c]) => console.log(`  ${k} (${c})`));
} else {
  let bad = 0;
  for (const [id, plan] of Object.entries(PLANS)) {
    let hits = 0, one: GameState | null = null; const N = 60;
    for (let i = 0; i < N; i++) {
      seed = 1000 + i; const p = { ...plan, prefer: { ...plan.prefer } }; const s = play(p);
      if (s.ending === id) { hits++; one ??= s; }
    }
    if (!hits) bad++;
    console.log(`${hits ? 'ok  ' : 'NONE'} ${id.padEnd(16)} ${String(Math.round((hits / 60) * 100)).padStart(3)}%  ${plan.notes}`);
    if (one && process.argv[2] === 'fates') { for (const f of fates(one)) console.log(`       ${f.name} [${f.state}] ${f.line}`); for (const l of verdicts(one)) console.log('       > ' + l); }
  }
  process.exit(bad ? 1 : 0);
}
