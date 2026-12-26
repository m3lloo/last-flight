import { useState, type ComponentType } from 'react';
import type { RationGroup, TaskSpec } from '../engine/types';
import type { Game } from './kit';
import { known, makeGame } from './make';
import { DeduceView, ScanView } from './PaperViews';
import { Deduce, Scan } from './papers';
import { makeCtx, Shell } from './Shell';
import './tasks.css';

export { RationPanel } from './Ration';
export interface TaskProps { task: TaskSpec; relaxed: boolean; reduceMotion: boolean; paused: boolean; onDone(r: { win: boolean; score: number }): void }
export interface RationProps { food: number; water: number; intro: string; need: Record<RationGroup, number>; onDone(give: Record<RationGroup, number>): void }

/** Any of the nine hands-on tasks. The 3D runs (sunrun, sneak) belong to the stage and draw nothing here. */
export function Task2D(p: TaskProps) { return known(p.task.kind) ? <One key={`${p.task.kind}:${p.task.id}`} {...p} /> : null; }

function One(p: TaskProps) {
  const [c] = useState(() => makeCtx(p)), [game] = useState(() => makeGame(c));
  const View = (game instanceof Scan ? ScanView : game instanceof Deduce ? DeduceView : null) as ComponentType<{ game: Game; paused: boolean }> | null;
  return <Shell p={p} c={c} game={game}>{View ? <View game={game} paused={p.paused} /> : undefined}</Shell>;
}
