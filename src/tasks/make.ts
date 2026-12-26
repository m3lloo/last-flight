// Which rules belong to which kind of task. Kept free of page code, so a script can play the tasks too.
import type { TaskKind } from '../engine/types';
import { Hold } from './hold';
import type { Ctx, Game } from './kit';
import { Lock } from './lock';
import { Deduce, Scan } from './papers';
import { Pulse } from './pulse';
import { Radio } from './radio';
import { CUTS, Steady } from './steady';
import { Still } from './still';
import { Valve } from './valve';
import { Wires } from './wires';

type Make = new (c: Ctx) => Game;
const GAMES: Partial<Record<TaskKind, Make>> = { wires: Wires, radio: Radio, hold: Hold, lock: Lock, pulse: Pulse, valve: Valve, steady: Steady, scan: Scan, deduce: Deduce };
export const known = (k: TaskKind): boolean => !!GAMES[k];
/** Steady hands mean two things in the story: cutting or sewing along a line, or keeping something still. */
export const makeGame = (c: Ctx): Game => (c.task.kind === 'steady' && !CUTS.test(`${c.task.title} ${c.task.brief}`) ? new Still(c) : new GAMES[c.task.kind]!(c));
