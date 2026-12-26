// Checks the story for broken references, then plays it many times by itself.
//   npx tsx tools/check-story.ts        whole game
//   npx tsx tools/check-story.ts 3      chapter 3 only, from random starting states
// Three kinds of player: random (any option), careful (looks for the least damage), reckless (the opposite).
import { NAMES, SETS, type CharId, type SetId } from '../src/story/catalog';
import { ENDINGS, EVIDENCE, FLAGS, ITEMS, PROMISES } from '../src/story/lexicon';
import { STORY, CHAPTERS } from '../src/story/index';
import { compile, Runner } from '../src/engine/runner';
import { newState, RATION_NEED } from '../src/engine/state';
import type { Background, Cond, Effect, GameState, Input, Shot, StageEvent, Step } from '../src/engine/types';

const only = process.argv[2] && /^\d$/.test(process.argv[2]) ? Number(process.argv[2]) : null;
const RUNS = Number(process.argv.find((a) => a.startsWith('--runs='))?.slice(7) ?? (only ? 400 : 1500));
const chapters = CHAPTERS.filter((c) => !only || c.n === only);
const errors = new Map<string, number>(), warns = new Map<string, number>();
const err = (m: string) => errors.set(m, (errors.get(m) ?? 0) + 1), warn = (m: string) => warns.set(m, (warns.get(m) ?? 0) + 1);
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;

// ------------------------------------------------------------------ static checks
const setFlags = new Set<string>(), readFlags = new Map<string, string>(), gotEvidence = new Set<string>(), usedPromises = new Map<string, Set<string>>();
const sceneIds = new Set<string>(), ids = new Set<string>(), totalWords: Record<number, number> = {}, counts: Record<number, Record<string, number>> = {};
for (const c of CHAPTERS) for (const s of c.scenes) { if (sceneIds.has(s.id)) err(`duplicate scene id ${s.id}`); sceneIds.add(s.id); }
/** What an option gives or takes at once, in rough points. Used by the careful and reckless players and to find options that nobody would refuse. */
const worth = new Map<string, { score: number; axes: Record<string, number>; cost: boolean }>();
const WEIGHT: Record<string, number> = { hp: 1, morale: 1, exposure: -0.7, food: 4, water: 3, medicine: 5, fuel: 5, parts: 3, battery: 3, souls: 6, bond: 0.15, selfish: -6, promise: 8 };
function weigh(fx: Effect[] | undefined, steps: Step[] | undefined, k = 1, axes: Record<string, number> = {}): Record<string, number> {
  const add = (a: string, v: number) => { axes[a] = (axes[a] ?? 0) + v * k; };
  for (const f of fx ?? []) {
    if (f.e === 'hp' || f.e === 'morale' || f.e === 'exposure' || f.e === 'souls') add(f.e, f.n); else if (f.e === 'res') add(f.key, f.n);
    else if (f.e === 'rel') for (const [x, v] of Object.entries(f.d)) add('bond', x === 'fear' || x === 'resentment' ? -(v as number) : (v as number));
    else if (f.e === 'inc' && f.key === 'selfish') add('selfish', 1); else if (f.e === 'promise') add('promise', f.to === 'broken' ? -1 : 0);
  }
  for (const s of steps ?? []) { if (s.t === 'fx') weigh(s.fx, undefined, k, axes); if (s.t === 'when') { weigh(undefined, s.then, k / 2, axes); weigh(undefined, s.else, k / 2, axes); } if (s.t === 'task') { weigh(undefined, s.win, k * 0.6, axes); weigh(undefined, s.lose, k * 0.4, axes); } }
  return axes;
}
const autoFlag = (k: string) => /^(x|t|d)\./.test(k) || /_ration\.(worst|short_)/.test(k);

function checkKey(k: string, n: number, at: string) {
  if (autoFlag(k) || k in FLAGS) return;
  const m = /^c(\d)_/.exec(k);
  if (!m) err(`${at}: flag "${k}" is not in the lexicon and does not start with c${n}_`);
  else if (Number(m[1]) !== n) err(`${at}: flag "${k}" belongs to chapter ${m[1]}. Flags that cross chapters must be in the lexicon`);
}
function cond(c: Cond | undefined, n: number, at: string): void {
  if (!c) return;
  if (c.c === 'flag') { checkKey(c.key, n, at); if (!readFlags.has(c.key)) readFlags.set(c.key, at); if (typeof c.eq === 'string') { const d = (FLAGS as Record<string, string>)[c.key]; if (d && d.includes("'") && !d.includes(`'${c.eq}'`) && !(c.eq in NAMES)) err(`${at}: flag "${c.key}" is compared with '${c.eq}', which the lexicon does not list`); } }
  if (c.c === 'num' && c.path.startsWith('flags.')) { const k = c.path.slice(6); checkKey(k, n, at); if (!readFlags.has(k)) readFlags.set(k, at); }
  if (c.c === 'evidence' && !(c.id in EVIDENCE)) err(`${at}: unknown evidence "${c.id}"`);
  if (c.c === 'item' && !(c.id in ITEMS)) err(`${at}: unknown item "${c.id}"`);
  if (c.c === 'promise' && !(c.id in PROMISES)) err(`${at}: unknown promise "${c.id}"`);
  if (c.c === 'not') cond(c.x, n, at);
  if (c.c === 'all' || c.c === 'any') c.x.forEach((x) => cond(x, n, at));
}
function effects(fx: Effect[] | undefined, n: number, at: string): void {
  for (const f of fx ?? []) {
    if (f.e === 'flag' || f.e === 'inc') { checkKey(f.key, n, at); setFlags.add(f.key); if (f.e === 'flag' && typeof f.val === 'string') { const d = (FLAGS as Record<string, string>)[f.key]; if (d && d.includes("'") && !d.includes(`'${f.val}'`) && !(f.val in NAMES)) err(`${at}: flag "${f.key}" is set to '${f.val}', which the lexicon does not list`); } }
    if (f.e === 'evidence') { gotEvidence.add(f.id); if (!(f.id in EVIDENCE)) err(`${at}: unknown evidence "${f.id}"`); }
    if (f.e === 'item' && !(f.id in ITEMS)) err(`${at}: unknown item "${f.id}"`);
    if (f.e === 'promise') { if (!(f.id in PROMISES)) err(`${at}: unknown promise "${f.id}"`); (usedPromises.get(f.id) ?? usedPromises.set(f.id, new Set()).get(f.id)!).add(f.to); }
  }
}
function text(t: string, n: number, at: string, limit = 34) {
  totalWords[n] = (totalWords[n] ?? 0) + words(t);
  if (words(t) > limit) warn(`${at}: ${words(t)} words in one line: "${t.slice(0, 60)}..."`);
  for (const m of t.matchAll(/\{(\w+)\}/g)) if (!['name', 'they', 'them', 'their', 'are', 'have'].includes(m[1].toLowerCase())) err(`${at}: unknown placeholder {${m[1]}}`);
  if (/[—–]/.test(t)) warn(`${at}: long dash in a spoken line: "${t.slice(0, 60)}"`);
}
function walk(steps: Step[], n: number, at: string): void {
  const c = (counts[n] ??= {});
  for (const s of steps) {
    c[s.t] = (c[s.t] ?? 0) + 1;
    switch (s.t) {
      case 'say': case 'think': case 'narr': case 'message': case 'alert': text(s.text, n, at); break;
      case 'fx': effects(s.fx, n, at); break;
      case 'when': cond(s.if, n, at); walk(s.then, n, at); walk(s.else ?? [], n, at); break;
      case 'goto': if (!chapterHas(n, s.scene)) err(`${at}: goto unknown scene "${s.scene}"`); break;
      case 'ending': if (!(s.id in ENDINGS)) err(`${at}: unknown ending "${s.id}"`); break;
      case 'cut': for (const [i, x] of s.shots.entries()) if (x.sub) { text(x.sub.text, n, at); const need = 1 + 0.3 * words(x.sub.text); if (x.dur < need) err(`${at}: cut shot ${i + 1} lasts ${x.dur}s but its line needs ${need.toFixed(1)}s`); } break;
      case 'choice': {
        const d = s.choice; if (d.major) c.major = (c.major ?? 0) + 1;
        id(d.id, n, at); text(d.prompt, n, at);
        const seen = new Set<string>();
        for (const o of d.options) {
          if (seen.has(o.id)) err(`${at}: choice ${d.id} has two options called "${o.id}"`); seen.add(o.id);
          text(o.text, n, at, 24); cond(o.if, n, at); cond(o.need, n, at); effects(o.fx, n, at); walk(o.steps ?? [], n, at);
          if (o.goto && !chapterHas(n, o.goto)) err(`${at}: option ${d.id}.${o.id} goes to unknown scene "${o.goto}"`);
          if (o.need && !o.lockedText) warn(`${at}: option ${d.id}.${o.id} has "need" without lockedText`);
          if (!o.fx?.length && !o.steps?.length && !o.goto) err(`${at}: option ${d.id}.${o.id} does nothing`);
        }
        for (const o of d.options) { const axes = weigh(o.fx, o.steps); worth.set(`${d.id}.${o.id}`, { axes, score: Object.entries(axes).reduce((a, [k, v]) => a + v * (WEIGHT[k] ?? 0), 0), cost: !!o.cost }); }
        if (d.major) for (const o of d.options) if (!o.cost && !o.need && !o.if) warn(`${at}: option ${d.id}.${o.id} of a major choice has no cost`);
        if (d.options.length < 2) err(`${at}: choice ${d.id} has fewer than 2 options`);
        if (!d.options.some((o) => !o.if && !o.need)) warn(`${at}: choice ${d.id} has no option that is always open`);
        if (d.seconds) { const o = d.options.find((x) => x.id === d.onTimeout); if (!o || o.if || o.need) err(`${at}: timed choice ${d.id} needs onTimeout with an always-open option`); }
        if (d.major && !d.stakes?.length) warn(`${at}: major choice ${d.id} has no stakes`);
        break;
      }
      case 'explore': {
        const e = s.explore; id(e.id, n, at); text(e.objective, n, at);
        for (const x of [...(e.spots ?? []), ...(e.talks ?? [])]) { cond(x.if, n, at); effects(x.fx, n, at); walk(x.steps, n, at); if (!x.steps.length && !x.fx?.length) err(`${at}: explore ${e.id} has an empty spot`); }
        walk(e.onSpent ?? [], n, at);
        const total = (e.spots?.length ?? 0) + (e.talks?.length ?? 0); if (e.actions !== undefined && e.actions >= total) warn(`${at}: explore ${e.id} allows ${e.actions} actions for ${total} things, so nothing has to be skipped`);
        break;
      }
      case 'task': {
        const k = s.task; id(k.id, n, at); c[`task:${k.kind}`] = (c[`task:${k.kind}`] ?? 0) + 1; text(k.brief, n, at);
        if (k.kind === 'scan' && !(k.lines?.some((l) => l.wrong) && k.lines.some((l) => !l.wrong))) err(`${at}: scan ${k.id} needs right and wrong lines`);
        if (k.kind === 'deduce' && (!k.claim || !(k.clues?.filter((x) => x.proof && !x.needs).length))) err(`${at}: deduce ${k.id} needs a claim and at least one proof without "needs"`);
        if ((k.kind === 'sunrun' || k.kind === 'sneak') && (!k.from || !k.to)) err(`${at}: ${k.kind} ${k.id} needs from and to`);
        if (!s.win.length || !s.lose.length) err(`${at}: task ${k.id} needs steps for winning and losing`);
        for (const x of k.clues ?? []) cond(x.needs, n, at);
        walk(s.win, n, at); walk(s.lose, n, at); break;
      }
      case 'ration': if (s.id !== `c${n}_ration`) err(`${at}: ration id must be c${n}_ration`); break;
      default: break;
    }
  }
}
function id(i: string, n: number, at: string) { if (ids.has(i)) err(`${at}: duplicate id "${i}"`); ids.add(i); if (!i.startsWith(`c${n}_`)) err(`${at}: id "${i}" must start with c${n}_`); }
const chapterHas = (n: number, scene: string) => CHAPTERS.find((c) => c.n === n)!.scenes.some((s) => s.id === scene);
for (const c of CHAPTERS) { if (!chapterHas(c.n, c.start)) err(`chapter ${c.n}: unknown start scene ${c.start}`); for (const s of c.scenes) { if (!s.id.startsWith(`c${c.n}_`)) err(`scene ${s.id} must start with c${c.n}_`); if (!only || only === c.n) walk(s.steps, c.n, s.id); else { const e0 = new Map(errors), w0 = new Map(warns); walk(s.steps, c.n, s.id); errors.clear(); warns.clear(); e0.forEach((v, k) => errors.set(k, v)); w0.forEach((v, k) => warns.set(k, v)); } } }
if (!only) {
  for (const [k, at] of readFlags) if (!setFlags.has(k) && !autoFlag(k)) err(`${at}: reads flag "${k}" but nothing ever sets it`);
  for (const k of Object.keys(FLAGS)) if (setFlags.has(k) && !readFlags.has(k)) warn(`flag "${k}" is set but never used`); else if (!setFlags.has(k) && !readFlags.has(k)) warn(`flag "${k}" is never used at all`);
  for (const k of setFlags) if (!(k in FLAGS) && !readFlags.has(k)) warn(`flag "${k}" is set but never read`);
  for (const k of Object.keys(EVIDENCE)) if (!gotEvidence.has(k)) warn(`evidence "${k}" can never be found`);
  for (const [p, st] of usedPromises) if (!st.has('made') || !st.has('kept') || !st.has('broken')) warn(`promise "${p}" is only ever: ${[...st].join(', ')}`);
} else for (const [k, at] of readFlags) if (k.startsWith(`c${only}_`) && !setFlags.has(k) && !autoFlag(k)) err(`${at}: reads flag "${k}" but nothing in this chapter sets it`);

// ------------------------------------------------------------------ automatic play
const rnd = () => Math.random(), pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
const visited = new Set<string>(), chosen = new Set<string>(), endings: Record<string, number> = {};
type Policy = 'random' | 'careful' | 'reckless';
const POLICIES: Policy[] = ['random', 'careful', 'reckless'], WIN: Record<Policy, number> = { random: 0.6, careful: 0.85, reckless: 0.4 };
/** State at the end of each chapter, for the balance table. */
const ends: { p: Policy; n: number; words: number; minutes: number; s: Record<string, number> }[] = [], deaths: Record<string, number> = {}, died: Record<Policy, number> = { random: 0, careful: 0, reckless: 0 }, started: Record<Policy, number> = { random: 0, careful: 0, reckless: 0 };
const snap = (s: GameState) => ({ hp: s.player.hp, exposure: s.player.exposure, morale: s.morale, ...s.res, souls: s.souls });
const perRun: { words: number; minutes: number; major: number; minor: number; tasks: number; res: GameState }[] = [];
const BGS: Background[] = ['office', 'nurse', 'it', 'mechanic', 'teacher', 'journalist', 'student', 'traveler'];

function randomStart(n: number): GameState {
  const s = newState({ name: 'Alex', pronouns: pick(['she', 'he', 'they']), look: 0, background: pick(BGS), traveling: pick(['alone', 'meeting']), regret: pick(['goodbye', 'apology', 'work']), value: pick(['protect', 'truth', 'survive']) }, 'x');
  if (n === 1) return s;
  for (const c of ['daniel', 'maya', 'adrian', 'elena', 'noah', 'sofia', 'marcus', 'claire', 'ethan', 'victor', 'walter', 'tessa', 'halloran', 'priya'] as CharId[]) s.chars[c].status = 'aboard';
  s.chars.jonah.status = 'missing'; s.souls = [0, 61, 61, 60, 38, 31, 22, 13, 11][n];
  if (n >= 4 && rnd() < 0.7) s.chars.amara.status = 'aboard';
  if (n >= 5) s.chars.tessa.status = 'missing';
  if (n >= 6) { if (rnd() < 0.5) s.chars.tessa.status = 'aboard'; const lost = pick(['none', 'none', 'marcus', 'ethan', 'claire', 'walter', 'elena'] as const); s.flags.oran_lost = lost; if (lost !== 'none') s.chars[lost].status = 'dead'; }
  if (n >= 7) for (const c of ['adrian', 'claire', 'elena', 'sofia', 'marcus', 'ethan', 'daniel'] as CharId[]) if (s.chars[c].status === 'aboard' && rnd() < 0.12) s.chars[c].status = pick(['captured', 'left', 'dead'] as const);
  for (const [k, d] of Object.entries(FLAGS)) {
    const owner = Number(/ch(\d)/.exec(d)?.[1] ?? 1); if (owner >= n || k === 'oran_lost') continue;
    const opts = [...d.matchAll(/'(\w+)'/g)].map((m) => m[1]);
    if (d.startsWith('number') || d.includes('number,')) s.flags[k] = Math.floor(rnd() * 4); else if (opts.length > 1 && /: '/.test(d)) s.flags[k] = pick(opts); else if (rnd() < 0.5) s.flags[k] = true;
  }
  for (const k of Object.keys(EVIDENCE)) if (rnd() < n / 14) s.evidence.push(k);
  for (const k of Object.keys(ITEMS)) if (rnd() < 0.3) s.items.push(k);
  for (const k of Object.keys(PROMISES)) if (rnd() < 0.3) s.promises[k] = pick(['made', 'made', 'broken', 'kept']);
  for (const r of Object.values(s.rel)) { r.trust = Math.floor(rnd() * 100); r.loyalty = Math.floor(rnd() * 100); r.resentment = Math.floor(rnd() * 60); r.respect = Math.floor(rnd() * 100); }
  s.res = { food: Math.floor(rnd() * 12), water: Math.floor(rnd() * 14), medicine: Math.floor(rnd() * 5), fuel: Math.floor(rnd() * 8), parts: Math.floor(rnd() * 4), battery: Math.floor(rnd() * 4) };
  s.morale = Math.floor(20 + rnd() * 70); s.player.hp = Math.floor(20 + rnd() * 80);
  return s;
}

const GONE = new Set(['dead', 'missing', 'captured', 'separated', 'left']);
function play(start: GameState, first: string, lastChapter: number, policy: Policy = 'random'): void {
  started[policy]++; let mark = { words: 0, seconds: 0 };
  const r = new Runner(STORY, start), s = start, m = { words: 0, seconds: 0, major: 0, minor: 0, tasks: 0 };
  const where = () => `${s.scene}#${s.pc}`;
  const checkShot = (sh: Shot | undefined) => { if (!sh || !s.stage.set) return; const def = SETS[s.stage.set]; if (sh.view && !(def.views as readonly string[]).includes(sh.view)) err(`${s.scene}: set ${s.stage.set} has no view "${sh.view}"`); for (const who of [sh.on, sh.over, ...(sh.two ?? [])]) if (who && !s.stage.actors[who]) err(`${s.scene}: shot on ${who}, who is not on the ${s.stage.set} stage`); };
  const checkMark = (mk: string | undefined) => { if (!mk) return; if (!s.stage.set) { err(`${s.scene}: a mark is used before any stage()`); return; } if (!(SETS[s.stage.set].marks as readonly string[]).includes(mk)) err(`${s.scene}: set ${s.stage.set} has no mark "${mk}"`); };
  const present = (who: string, what: string) => { if (who in NAMES && GONE.has(s.chars[who as CharId].status)) err(`${s.scene}: ${who} ${what} but is ${s.chars[who as CharId].status}`); };
  let saved = structuredClone(s), lastPick = ''; const deadly = new Set<string>(); r.onCheckpoint = () => { saved = structuredClone(s); };
  r.onEvent = (e: StageEvent) => {
    if (e.t === 'stage') { for (const [w, a] of Object.entries(e.cast ?? {})) { present(w, 'is on stage'); checkMark(a!.mark); } if (!(SETS[e.set].moods as readonly string[]).includes(e.mood)) err(`${s.scene}: set ${e.set} has no mood "${e.mood}"`); checkShot(e.shot); }
    if (e.t === 'act') { if (!e.out) present(e.who, 'acts'); checkMark(e.mark); }
    if (e.t === 'mood' && s.stage.set && !(SETS[s.stage.set].moods as readonly string[]).includes(e.mood)) err(`${s.scene}: set ${s.stage.set} has no mood "${e.mood}"`);
    if (e.t === 'shot') checkShot(e.shot);
    if (e.t === 'speaker') { present(e.who, 'speaks'); checkShot(e.shot); }
  };
  try {
    r.enter(first);
    for (let i = 0; i < 6000; i++) {
      visited.add(where());
      const v = r.view; let inp: Input = { i: 'next' };
      const read = (t: string) => { const w = words(t); m.words += w; m.seconds += 0.7 + w / 3.3; };
      switch (v.k) {
        case 'say': case 'think': case 'narr': case 'message': case 'alert': read(v.text); break;
        case 'title': m.seconds += 6; break; case 'wait': m.seconds += v.s; break;
        case 'cut': for (const c of v.shots) { m.seconds += c.dur; if (c.sub) { m.words += words(c.sub.text); present(c.sub.who, 'speaks in a cut'); } for (const a of c.acts ?? []) { if (!a.out) present(a.who, 'acts in a cut'); checkMark(a.mark); } if (c.shot.view && s.stage.set && !(SETS[s.stage.set].views as readonly string[]).includes(c.shot.view)) err(`${s.scene}: cut uses view "${c.shot.view}", but the stage is ${s.stage.set}`); if (c.mood && s.stage.set && !(SETS[s.stage.set].moods as readonly string[]).includes(c.mood)) err(`${s.scene}: cut uses mood "${c.mood}" on ${s.stage.set}`); for (const w of [c.shot.on, c.shot.over, ...(c.shot.two ?? [])]) if (w && !s.stage.actors[w] && !v.shots.some((x) => x.acts?.some((a) => a.who === w))) err(`${s.scene}: cut shot on ${w}, who is not on the ${s.stage.set} stage`); } break;
        case 'choice': {
          const open = v.options.filter((x) => !x.locked), sign = policy === 'reckless' ? -1 : 1;
          const safe = open.filter((x) => !deadly.has(`${v.id}.${x.id}`)), from = safe.length ? safe : open, o = policy === 'random' ? pick(from) : from.map((x) => ({ x, v: sign * (worth.get(`${v.id}.${x.id}`)?.score ?? 0) + rnd() * 10 })).sort((a, b) => b.v - a.v)[0].x;
          lastPick = `${v.id}.${o.id}`; chosen.add(lastPick); inp = { i: 'option', id: o.id }; v.major ? m.major++ : m.minor++; m.seconds += (v.major ? 14 : 4) + words(v.options.map((x) => x.text).join(' ')) / 4; m.words += words(v.prompt); if (!s.stage.set) err(`${s.scene}: a choice appears before any stage()`); break; }
        case 'explore': {
          const def = SETS[s.stage.set as SetId]; if (!def) { err(`${s.scene}: explore before stage()`); return; }
          for (const x of v.spots) if (!(def.spots as readonly string[]).includes(x.at)) err(`${s.scene}: set ${s.stage.set} has no spot "${x.at}"`);
          for (const t of v.talks) { if (!s.stage.actors[t.who]) err(`${s.scene}: explore talk with ${t.who}, who is not on stage`); }
          checkMark(v.from);
          const open = [...v.spots, ...v.talks].filter((x) => !x.used), must = open.filter((x) => x.must);
          if (!open.length && !v.canLeave) { err(`${s.scene}: explore ${v.id} cannot be finished`); return; }
          if (v.canLeave && (!open.length || rnd() < (policy === 'careful' ? 0 : policy === 'reckless' ? 0.4 : 0.12))) inp = { i: 'leave' }; else { const x = must.length && rnd() < 0.5 ? pick(must) : pick(open); chosen.add(`${v.id}:${x.key}`); inp = { i: 'use', key: x.key }; m.seconds += 11; }
          break;
        }
        case 'task': { const t = v.task, need = t.kind === 'sunrun' ? 'sun' : t.kind === 'sneak' ? 'guard' : null; if (need && (!s.stage.set || SETS[s.stage.set].run !== need)) err(`${s.scene}: ${t.kind} is not possible in set ${s.stage.set}`); if (need) { checkMark(t.from); const d = SETS[s.stage.set!]; for (const x of [t.to!, ...(t.grab ?? [])]) if (!(d.marks as readonly string[]).includes(x) && !(d.spots as readonly string[]).includes(x)) err(`${s.scene}: task ${t.id} target "${x}" is not in set ${s.stage.set}`); } m.tasks++; m.seconds += need ? 45 : 32; const win = rnd() < WIN[policy];
          // Like the real runs in stage.ts: light damage when you arrive, heavy damage when you are caught. Other tasks never hurt by themselves.
          inp = { i: 'task', win, damage: need ? Math.floor(win ? 2 + rnd() * 10 : 14 + rnd() * 12) : 0, grabbed: (t.grab ?? []).filter(() => rnd() < WIN[policy]) }; break; }
        case 'ration': { let left = v.food + v.water; const give = { crew: 0, hurt: 0, young: 0, rest: 0, you: 0 }; for (const g of (Object.keys(RATION_NEED) as (keyof typeof RATION_NEED)[]).sort(() => rnd() - 0.5)) { const n = Math.min(left, policy === 'careful' ? RATION_NEED[g] : Math.floor(rnd() * (RATION_NEED[g] + 1))); give[g] = n; left -= n; } inp = { i: 'ration', give }; m.seconds += 25; break; }
        case 'chapterEnd': {
          ends.push({ p: policy, n: s.chapter, words: m.words - mark.words, minutes: (m.seconds - mark.seconds) / 60, s: snap(s) }); mark = { ...m };
          if (s.chapter >= lastChapter) { perRun.push({ ...m, minutes: m.seconds / 60, res: s }); return; }
          const next = CHAPTERS.find((c) => c.n === s.chapter + 1)!; r.enter(next.start); continue;
        }
        case 'ending': endings[v.id] = (endings[v.id] ?? 0) + 1; perRun.push({ ...m, minutes: m.seconds / 60, res: s }); return;
        case 'dead': deadly.add(lastPick); died[policy]++; deaths[v.cause] = (deaths[v.cause] ?? 0) + 1; for (const k of Object.keys(s)) delete (s as never as Record<string, unknown>)[k]; Object.assign(s, structuredClone(saved)); r.enter(s.scene); continue;
      }
      r.input(inp);
    }
    err(`${s.scene}: a playthrough never ended`);
  } catch (e) { err(`${s.scene}: ${(e as Error).message}`); }
}
for (let i = 0; i < RUNS; i++) {
  const p: Policy = only || i % 5 < 3 ? 'random' : i % 5 === 3 ? 'careful' : 'reckless';
  if (only) play(randomStart(only), CHAPTERS.find((c) => c.n === only)!.start, only);
  else play(randomStart(1), CHAPTERS[0].start, 8, p);
}

// ------------------------------------------------------------------ report
const avg = (f: (p: (typeof perRun)[number]) => number) => (perRun.reduce((a, p) => a + f(p), 0) / Math.max(1, perRun.length));
console.log(`\n${only ? `Chapter ${only}` : 'Whole game'}: ${perRun.length} finished playthroughs of ${RUNS}`);
console.log(`per playthrough: ${avg((p) => p.words).toFixed(0)} words, about ${avg((p) => p.minutes).toFixed(0)} minutes, ${avg((p) => p.major).toFixed(1)} major and ${avg((p) => p.minor).toFixed(1)} minor choices, ${avg((p) => p.tasks).toFixed(1)} tasks`);
for (const c of chapters) { const k = counts[c.n] ?? {}; console.log(`ch${c.n}: ${c.scenes.length} scenes, ${totalWords[c.n] ?? 0} words written, ${k.major ?? 0} major + ${(k.choice ?? 0) - (k.major ?? 0)} minor choices, ${k.explore ?? 0} explore, ${k.cut ?? 0} cutscenes, tasks: ${Object.entries(k).filter(([x]) => x.startsWith('task:')).map(([x, v]) => `${x.slice(5)}x${v}`).join(' ') || 'none'}`); }
if (Object.keys(endings).length) console.log('endings:', Object.entries(endings).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(100 * v / perRun.length).toFixed(1)}%`).join(', '));
if (!only) for (const k of Object.keys(ENDINGS)) if (!endings[k]) warn(`ending "${k}" was never reached in ${RUNS} random playthroughs`);
if (perRun.length) { const mean = (f: (s: GameState) => number) => avg((p) => f(p.res)).toFixed(1); console.log(`final averages: hp ${mean((s) => s.player.hp)}, exposure ${mean((s) => s.player.exposure)}, morale ${mean((s) => s.morale)}, souls ${mean((s) => s.souls)}, fuel ${mean((s) => s.res.fuel)}, food ${mean((s) => s.res.food)}, water ${mean((s) => s.res.water)}, medicine ${mean((s) => s.res.medicine)}, evidence ${mean((s) => s.evidence.length)}`); }
if (Object.keys(deaths).length) console.log('deaths:', Object.entries(deaths).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${v}x "${k.slice(0, 50)}"`).join(', '));
if (!only) for (const p of POLICIES) {
  console.log(`\n${p} player, state at the end of each chapter (${started[p]} started, ${(100 * died[p] / started[p]).toFixed(0)}% died)`);
  console.log('ch   words  min    hp  sun  morale  food water  med  fuel parts  bat  souls');
  for (const c of CHAPTERS) { const e = ends.filter((x) => x.p === p && x.n === c.n); if (!e.length) continue; const a = (f: (x: (typeof e)[number]) => number, w: number, d = 0) => (e.reduce((t, x) => t + f(x), 0) / e.length).toFixed(d).padStart(w); console.log(`${c.n}   ${a((x) => x.words, 5)}${a((x) => x.minutes, 5)}${a((x) => x.s.hp, 6)}${a((x) => x.s.exposure, 5)}${a((x) => x.s.morale, 8)}${a((x) => x.s.food, 6, 1)}${a((x) => x.s.water, 6, 1)}${a((x) => x.s.medicine, 5, 1)}${a((x) => x.s.fuel, 6, 1)}${a((x) => x.s.parts, 6, 1)}${a((x) => x.s.battery, 5, 1)}${a((x) => x.s.souls, 7, 1)}`); }
}
if (process.argv.includes('--options')) for (const [k, w] of worth) if (!only || k.startsWith(`c${only}_`)) console.log(`${k.padEnd(28)} ${w.score.toFixed(1).padStart(6)}${w.cost ? '' : '  (no cost text)'}  ${Object.entries(w.axes).map(([a, v]) => `${a} ${v.toFixed(1)}`).join(', ')}`);
// steps and options that no playthrough reached
const missedScenes: string[] = [], missedOptions: string[] = [];
for (const c of chapters) for (const s of c.scenes) { if (![...visited].some((v) => v.startsWith(`${s.id}#`))) missedScenes.push(s.id); for (const op of compile(s)) { if (op.o === 'choice') for (const o of op.step.choice.options) if (!chosen.has(`${op.step.choice.id}.${o.id}`)) missedOptions.push(`${op.step.choice.id}.${o.id}`); if (op.o === 'explore') for (const k of Object.keys(op.at)) if (!chosen.has(`${op.def.id}:${k}`)) missedOptions.push(`${op.def.id}:${k}`); } }
if (missedScenes.length) warn(`scenes never reached: ${missedScenes.join(', ')}`);
if (missedOptions.length) warn(`options never reached: ${missedOptions.join(', ')}`);
if (warns.size) { console.log(`\n${warns.size} warnings`); for (const [w, n] of [...warns].slice(0, 90)) console.log(`  ! ${w}${n > 1 ? ` (x${n})` : ''}`); }
console.log(`\n${errors.size} errors`); for (const [e, n] of [...errors].slice(0, 80)) console.log(`  X ${e}${n > 1 ? ` (x${n})` : ''}`);
process.exit(errors.size ? 1 : 0);
