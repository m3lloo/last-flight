// Runs the story. Knows nothing about React, Three.js or audio, so a script can play the whole game.
import type { CharId } from '../story/catalog';
import { NAMES, VOICES } from '../story/catalog';
import { apply, applyRation, fill, test } from './state';
import type { ChapterDef, Cond, ExploreDef, GameState, Input, SceneDef, StageEvent, Step, View } from './types';

export interface Story {
  chapters: ChapterDef[];
  evidence: Record<string, { title: string; text: string }>;
  items: Record<string, { title: string; text: string }>;
}

type Op =
  | { o: 'step'; step: Step }
  | { o: 'jmp'; to: number }
  | { o: 'jz'; if: Cond; to: number }
  | { o: 'choice'; step: Extract<Step, { t: 'choice' }>; at: Record<string, number>; end: number }
  | { o: 'explore'; def: ExploreDef; at: Record<string, number>; end: number; spent: number }
  | { o: 'task'; step: Extract<Step, { t: 'task' }>; win: number; lose: number }
  | { o: 'end' };

/** Flattens nested steps into a list, so a position in a scene is one number that fits in a save. */
export function compile(scene: SceneDef): Op[] {
  const ops: Op[] = [];
  const emit = (steps: Step[]) => {
    for (const s of steps) {
      if (s.t === 'when') {
        const jz: Extract<Op, { o: 'jz' }> = { o: 'jz', if: s.if, to: 0 }; ops.push(jz);
        emit(s.then);
        const j: Extract<Op, { o: 'jmp' }> = { o: 'jmp', to: 0 }; ops.push(j);
        jz.to = ops.length; emit(s.else ?? []); j.to = ops.length;
      } else if (s.t === 'choice') {
        const op: Extract<Op, { o: 'choice' }> = { o: 'choice', step: s, at: {}, end: 0 }; ops.push(op);
        const outs: Extract<Op, { o: 'jmp' }>[] = [];
        for (const o of s.choice.options) {
          op.at[o.id] = ops.length;
          emit(o.steps ?? []);
          if (o.goto) ops.push({ o: 'step', step: { t: 'goto', scene: o.goto } });
          const j: Extract<Op, { o: 'jmp' }> = { o: 'jmp', to: 0 }; ops.push(j); outs.push(j);
        }
        op.end = ops.length; for (const j of outs) j.to = op.end;
      } else if (s.t === 'explore') {
        const here = ops.length;
        const op: Extract<Op, { o: 'explore' }> = { o: 'explore', def: s.explore, at: {}, end: 0, spent: 0 }; ops.push(op);
        for (const [key, def] of exploreEntries(s.explore)) { op.at[key] = ops.length; emit(def.steps); ops.push({ o: 'jmp', to: here }); }
        op.spent = ops.length; emit(s.explore.onSpent ?? []); op.end = ops.length;
      } else if (s.t === 'task') {
        const op: Extract<Op, { o: 'task' }> = { o: 'task', step: s, win: 0, lose: 0 }; ops.push(op);
        op.win = ops.length; emit(s.win);
        const j: Extract<Op, { o: 'jmp' }> = { o: 'jmp', to: 0 }; ops.push(j);
        op.lose = ops.length; emit(s.lose); j.to = ops.length;
      } else ops.push({ o: 'step', step: s });
    }
  };
  emit(scene.steps); ops.push({ o: 'end' });
  return ops;
}

export function exploreEntries(e: ExploreDef): [string, { if?: Cond; must?: boolean; again?: boolean; fx?: import('./types').Effect[]; steps: Step[] }][] {
  return [...(e.spots ?? []).map((s, i) => [`s${i}:${s.at}`, s] as const), ...(e.talks ?? []).map((t, i) => [`t${i}:${t.who}`, t] as const)] as never;
}

const BLOCKING = new Set(['say', 'think', 'narr', 'cut', 'wait', 'ration', 'title', 'message', 'alert', 'chapterEnd', 'die', 'ending']);

export class Runner {
  view: View = { k: 'wait', s: 0 };
  private scenes = new Map<string, { chapter: number; def: SceneDef; ops: Op[] | null }>();
  onEvent: (e: StageEvent) => void = () => {};
  /** Called at the start of each scene and before each major decision. */
  onCheckpoint: () => void = () => {};

  constructor(private story: Story, public state: GameState) {
    for (const c of story.chapters) for (const s of c.scenes) this.scenes.set(s.id, { chapter: c.n, def: s, ops: null });
  }

  private ops(): Op[] {
    const s = this.scenes.get(this.state.scene);
    if (!s) throw new Error(`Unknown scene "${this.state.scene}"`);
    return (s.ops ??= compile(s.def));
  }

  /** Start a scene from its beginning. */
  enter(scene: string): void {
    const s = this.scenes.get(scene);
    if (!s) throw new Error(`Unknown scene "${scene}"`);
    this.state.scene = scene; this.state.chapter = s.chapter; this.state.pc = 0;
    this.onCheckpoint();
    this.run();
  }

  /** Show the current step again after loading a save. */
  resume(): void {
    if (!this.scenes.has(this.state.scene)) { const c = this.story.chapters.find((x) => x.n === this.state.chapter) ?? this.story.chapters[0]; this.enter(c.start); return; }
    if (this.state.pc >= this.ops().length) this.state.pc = 0;
    this.run();
  }

  input(inp: Input): void {
    const s = this.state, op = this.ops()[s.pc];
    if (!op) return;
    switch (op.o) {
      case 'step': {
        if (op.step.t === 'ration' && inp.i === 'ration') { applyRation(s, op.step.id, op.step.food, inp.give); s.pc++; this.run(); }
        else if (op.step.t === 'die' || op.step.t === 'ending') return;
        else if (inp.i === 'next' && op.step.t !== 'ration') { s.pc++; this.run(); }
        return;
      }
      case 'choice': {
        if (inp.i !== 'option') return;
        const def = op.step.choice, o = def.options.find((x) => x.id === inp.id);
        if (!o || !test(s, o.if) || !test(s, o.need)) return;
        s.decisions.push({ id: def.id, chapter: s.chapter, scene: s.scene, prompt: fill(def.prompt, s), option: o.id, text: fill(o.text, s), major: !!def.major });
        s.flags[`d.${def.id}`] = o.id;
        apply(s, o.fx, this.story, (n) => this.onEvent({ t: 'notice', ...n }));
        s.pc = op.at[o.id]; this.run(); return;
      }
      case 'explore': {
        const e = op.def, k = `x.${e.id}`;
        if (inp.i === 'leave') { if (!this.missing(op).length) { s.pc = op.end; this.run(); } return; }
        if (inp.i !== 'use') return;
        const entry = exploreEntries(e).find(([key]) => key === inp.key);
        if (!entry || !test(s, entry[1].if) || (s.flags[`${k}.${inp.key}`] && !entry[1].again)) return;
        if (!s.flags[`${k}.${inp.key}`]) s.flags[`${k}.n`] = ((s.flags[`${k}.n`] as number) ?? 0) + 1;
        s.flags[`${k}.${inp.key}`] = true;
        apply(s, entry[1].fx, this.story, (n) => this.onEvent({ t: 'notice', ...n }));
        s.pc = op.at[inp.key]; this.run(); return;
      }
      case 'task': {
        if (inp.i !== 'task') return;
        s.flags[`t.${op.step.task.id}`] = inp.win;
        for (const g of inp.grabbed ?? []) s.flags[`t.${op.step.task.id}.${g}`] = true;
        if (inp.damage) { const sun = op.step.task.kind === 'sunrun'; s.player.hp = Math.max(5, s.player.hp - inp.damage); if (sun) s.player.exposure = Math.min(95, s.player.exposure + inp.damage); }
        s.pc = inp.win ? op.win : op.lose; this.run(); return;
      }
      default: return;
    }
  }

  private missing(op: Extract<Op, { o: 'explore' }>): string[] {
    const s = this.state, k = `x.${op.def.id}`;
    return exploreEntries(op.def).filter(([key, d]) => d.must && test(s, d.if) && !s.flags[`${k}.${key}`]).map(([key]) => key);
  }

  /** Runs until something needs the player. */
  private run(): void {
    const s = this.state;
    for (let guard = 0; guard < 5000; guard++) {
      const op = this.ops()[s.pc];
      if (!op || op.o === 'end') throw new Error(`Scene "${s.scene}" ends without a goto, chapterEnd or ending`);
      if (op.o === 'jmp') { s.pc = op.to; continue; }
      if (op.o === 'jz') { s.pc = test(s, op.if) ? s.pc + 1 : op.to; continue; }
      if (op.o === 'choice') {
        const d = op.step.choice;
        if (d.major) this.onCheckpoint();
        const options = d.options.filter((o) => test(s, o.if)).map((o) => ({ id: o.id, text: fill(o.text, s), locked: !test(s, o.need), lockedText: o.lockedText, cost: o.cost, tag: o.tag }));
        if (!options.some((o) => !o.locked)) throw new Error(`Choice "${d.id}" has no available option`);
        this.view = { k: 'choice', id: d.id, prompt: fill(d.prompt, s), major: !!d.major, seconds: d.seconds, onTimeout: d.onTimeout, stakes: d.stakes?.map((x) => fill(x, s)), options };
        return;
      }
      if (op.o === 'explore') {
        const e = op.def, k = `x.${e.id}`, n = (s.flags[`${k}.n`] as number) ?? 0;
        const left = e.actions === undefined ? null : Math.max(0, e.actions - n);
        const missing = this.missing(op);
        if (left === 0 && !missing.length) { s.pc = op.spent; continue; }
        const all = exploreEntries(e);
        this.view = {
          k: 'explore', id: e.id, objective: fill(e.objective, s), from: e.from, leave: e.leave, canLeave: !missing.length, missing, actionsLeft: left,
          spots: all.filter(([key, d]) => key[0] === 's' && test(s, d.if)).map(([key, d]) => ({ key, at: (d as never as { at: string }).at, label: (d as never as { label: string }).label, used: !!s.flags[`${k}.${key}`] && !d.again, must: !!d.must })),
          talks: all.filter(([key, d]) => key[0] === 't' && test(s, d.if)).map(([key, d]) => { const t = d as never as { who: CharId; label?: string }; return { key, who: t.who, label: t.label ?? `Talk to ${NAMES[t.who].short}`, used: !!s.flags[`${k}.${key}`] && !d.again, must: !!d.must }; }),
        };
        return;
      }
      if (op.o === 'task') { this.view = { k: 'task', task: { ...op.step.task, brief: fill(op.step.task.brief, s), clues: op.step.task.clues?.filter((c) => test(s, c.needs)) } }; return; }

      const st = op.step;
      if (BLOCKING.has(st.t)) { this.present(st); return; }
      this.instant(st);
      if (st.t === 'goto') return; // enter() already continued
      s.pc++;
    }
    throw new Error(`Scene "${s.scene}" loops without waiting for the player`);
  }

  private log(who: string, text: string): void { const l = this.state.log; l.push({ who, text }); if (l.length > 120) l.splice(0, l.length - 120); }

  private present(st: Step): void {
    const s = this.state;
    switch (st.t) {
      case 'say': {
        const text = fill(st.text, s);
        const who = st.who === 'you' ? s.player.name : st.who in VOICES ? VOICES[st.who as keyof typeof VOICES] : NAMES[st.who as CharId].short;
        this.log(who, text);
        const a = s.stage.actors[st.who as CharId];
        if (a) { if (st.emotion) a.emotion = st.emotion; if (st.pose) a.pose = st.pose; }
        this.onEvent({ t: 'speaker', who: st.who, emotion: st.emotion, shot: st.shot, pose: st.pose, to: st.to });
        this.view = { k: 'say', who: st.who, text, whisper: st.whisper, emotion: st.emotion, auto: st.auto }; return;
      }
      case 'think': { const text = fill(st.text, s); this.log('', text); this.view = { k: 'think', text }; return; }
      case 'narr': { const text = fill(st.text, s); this.log('', text); this.view = { k: 'narr', text }; return; }
      case 'message': { const text = fill(st.text, s); this.log(st.from, text); this.view = { k: 'message', from: st.from, text }; return; }
      case 'alert': this.log('Emergency alert', st.text); this.view = { k: 'alert', text: st.text }; return;
      case 'cut': {
        for (const c of st.shots) { if (c.sub) this.log(c.sub.who in NAMES ? NAMES[c.sub.who as CharId].short : c.sub.who === 'you' ? s.player.name : VOICES[c.sub.who as keyof typeof VOICES], fill(c.sub.text, s)); for (const a of c.acts ?? []) this.track(a); if (c.music) s.stage.music = c.music; if (c.mood) s.stage.mood = c.mood; }
        this.view = { k: 'cut', shots: st.shots.map((c) => (c.sub ? { ...c, sub: { ...c.sub, text: fill(c.sub.text, s) } } : c)) }; return;
      }
      case 'wait': this.view = { k: 'wait', s: st.s }; return;
      case 'ration': this.view = { k: 'ration', id: st.id, food: Math.min(st.food, s.res.food), water: Math.min(st.water, s.res.water), intro: fill(st.intro, s) }; return;
      case 'title': this.view = { k: 'title', chapter: st.chapter, title: st.title, place: st.place, time: st.time, souls: s.souls }; return;
      case 'chapterEnd': this.view = { k: 'chapterEnd', chapter: s.chapter }; return;
      case 'die': this.onEvent({ t: 'die', how: st.how ?? 'hit' }); this.view = { k: 'dead', cause: st.cause }; return;
      case 'ending': s.ending = st.id; this.view = { k: 'ending', id: st.id }; return;
      default: return;
    }
  }

  /** Remember where everyone is, so a loaded game shows the same picture. */
  private track(a: Extract<Step, { t: 'act' }>): void {
    const actors = this.state.stage.actors;
    if (a.out) { delete actors[a.who]; return; }
    const cur = actors[a.who] ?? { mark: a.mark ?? 'center', pose: 'stand' as const, emotion: 'neutral' as const };
    actors[a.who] = { mark: a.mark ?? cur.mark, pose: a.pose ?? (a.mark && a.mark !== cur.mark ? (/seat|chair|bench/.test(a.mark) ? 'sit' : 'stand') : cur.pose), emotion: a.emotion ?? cur.emotion, look: a.look !== undefined ? a.look : cur.look };
  }

  private instant(st: Step): void {
    const s = this.state;
    switch (st.t) {
      case 'fx': apply(s, st.fx, this.story, (n) => this.onEvent({ t: 'notice', ...n })); return;
      case 'goto': this.enter(st.scene); return;
      case 'stage': s.stage = { set: st.set, mood: st.mood, actors: structuredClone(st.cast ?? {}), ambience: st.ambience ?? s.stage.ambience, music: st.music ?? s.stage.music, label: st.label, crowd: st.crowd }; this.onEvent(st); return;
      case 'mood': s.stage.mood = st.mood; this.onEvent(st); return;
      case 'music': s.stage.music = st.id; this.onEvent(st); return;
      case 'ambience': s.stage.ambience = st.id; this.onEvent(st); return;
      case 'act': this.track(st); this.onEvent(st); return;
      case 'sfx': case 'shot': case 'shake': case 'flash': this.onEvent(st); return;
      default: return;
    }
  }
}
