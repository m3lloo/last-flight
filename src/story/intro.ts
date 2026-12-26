import type { CutShot } from '../engine/types';
/** The film that plays after the splash screen and before the main menu. Uses the sky set. */
export const INTRO: CutShot[] = [
  { shot: { view: 'far', move: 'push' }, dur: 5, music: 'intro', mood: 'sunset' },
  { shot: { view: 'far', move: 'push' }, dur: 4.5, sub: { who: 'tv', text: 'Doctors still cannot explain why healthy people are collapsing outdoors.' } },
  { shot: { view: 'wing', move: 'handheld' }, dur: 4.5, sub: { who: 'tv', text: 'The government asks everyone to stay calm, and to stay inside.' }, sfx: 'tv_glitch' },
  { shot: { view: 'top', move: 'pan_right' }, dur: 4, sub: { who: 'radio', text: 'All flights, this is Vesper Tower. The airport is closed.' }, sfx: 'static_burst' },
  { shot: { view: 'chase', move: 'handheld' }, dur: 4.5, sub: { who: 'radio', text: 'Flight 702. We have you leaving Vesper. Who cleared you?' }, mood: 'dawn' },
  { shot: { view: 'front', move: 'push' }, dur: 4, sub: { who: 'radio', text: 'Flight 702, the sun is rising behind you.' }, sfx: 'sun_hum', flash: 'white' },
  { shot: { view: 'nose', move: 'shake' }, dur: 3, sub: { who: 'radio', text: 'Do not turn around.' }, sfx: 'stinger_hard', shake: 0.4, music: 'none' },
];
