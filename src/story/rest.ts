// A quiet minute between two bad hours. It only happens when the player is nearly broken, so that health and hope still mean something in the last chapters.
import { fx, hp, hpIs, morale, moraleIs, when } from '../engine/dsl';
import type { Step } from '../engine/types';

/** `hurt` plays when the player is badly wounded, `low` when the group has almost stopped hoping. Neither makes anyone well. */
export const rest = (hurt: Step[], low: Step[]): Step[] => [
  when(hpIs('<=', 45), [...hurt, when(hpIs('<=', 20), [fx(hp(12))]), fx(hp(16))]),
  when(moraleIs('<=', 25), [...low, when(moraleIs('<=', 10), [fx(morale(12))]), fx(morale(16))]),
];
