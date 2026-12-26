// The skeleton. All bones point along the rest pose, so a rotation of nothing means the rest pose:
// standing straight, arms 40 degrees away from the body, palms towards the body.
export const BONES = [
  'hips', 'spine', 'chest', 'neck', 'head', 'eyeL', 'eyeR',
  'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR',
  'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR',
  // two joints per finger
  'thA1L', 'thA2L', 'f11L', 'f12L', 'f21L', 'f22L', 'f31L', 'f32L', 'f41L', 'f42L',
  'thA1R', 'thA2R', 'f11R', 'f12R', 'f21R', 'f22R', 'f31R', 'f32R', 'f41R', 'f42R',
  // helpers that turn half as much as the joint, so elbows and knees keep their volume
  'hShL', 'hElL', 'hWrL', 'hHiL', 'hKnL', 'hShR', 'hElR', 'hWrR', 'hHiR', 'hKnR',
  // things that swing after the body
  'tail', 'cape',
] as const;
export type BoneName = (typeof BONES)[number];
export const B = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<BoneName, number>;
export const NB = BONES.length;
const P: Partial<Record<BoneName, BoneName>> = {
  spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', eyeL: 'head', eyeR: 'head', clavL: 'chest', armL: 'clavL', foreL: 'armL', handL: 'foreL', clavR: 'chest', armR: 'clavR', foreR: 'armR', handR: 'foreR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL', toeL: 'footL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', toeR: 'footR', tail: 'head', cape: 'chest',
};
for (const s of ['L', 'R'] as const) { P[`thA1${s}`] = `hand${s}`; P[`thA2${s}`] = `thA1${s}`; for (const f of [1, 2, 3, 4] as const) { P[`f${f}1${s}`] = `hand${s}`; P[`f${f}2${s}`] = `f${f}1${s}`; } }
export const PARENT = BONES.map((b) => (P[b] ? B[P[b]!] : -1));
/** helper, the bone above, the bone below, how much of the turn */
export const HELPERS: [number, number, number, number][] = [
  [B.hShL, B.clavL, B.armL, 0.5], [B.hElL, B.armL, B.foreL, 0.5], [B.hWrL, B.foreL, B.handL, 0.5], [B.hHiL, B.hips, B.thighL, 0.5], [B.hKnL, B.thighL, B.shinL, 0.5],
  [B.hShR, B.clavR, B.armR, 0.5], [B.hElR, B.armR, B.foreR, 0.5], [B.hWrR, B.foreR, B.handR, 0.5], [B.hHiR, B.hips, B.thighR, 0.5], [B.hKnR, B.thighR, B.shinR, 0.5],
];
export const FIRST_HELPER = B.hShL;
