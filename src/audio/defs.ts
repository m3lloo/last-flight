// What the renderer needs to know about one sound.
import type { Kit } from './dsp';
export type Make = (k: Kit) => Generator<void> | void;
export interface Def {
  /** Length in seconds before silence at the end is trimmed. */ dur: number;
  sr?: 48000 | 32000 | 24000; stereo?: boolean;
  /** Loudest 400 ms after finishing, in LUFS. For loops: the average. */ lufs: number;
  /** How many different takes to make. */ takes?: number;
  /** Random pitch change on each play, as a fraction. */ vary?: number;
  /** world: gets the echo of the place. dry: already has its own. ui: ignores muffle, pause and place. */ bus?: 'world' | 'dry' | 'ui';
  /** Random left-right placement width. */ pan?: number;
  /** Seamless. */ loop?: boolean;
  make: Make;
}
