// Face controls, named after what the muscles do. Names with a left and a right side take two numbers: left first, then right.
const two = ['browIn', 'browOut', 'browLow', 'blink', 'lidUp', 'squint', 'cheekUp', 'noseUp', 'flare', 'lipUp', 'smile', 'frown', 'stretch', 'dimple'] as const;
const one = ['jaw', 'jawSide', 'jawFwd', 'pucker', 'funnel', 'press', 'lowerDown', 'tuck', 'chinUp', 'throat', 'browCrease'] as const;
export type Two = (typeof two)[number]; export type One = (typeof one)[number]; export type ChName = Two | One;
export const CH = {} as Record<ChName, number>;
let n = 0; for (const c of two) { CH[c] = n; n += 2; } for (const c of one) CH[c] = n++;
export const NCH = n;
export const PAIRED = new Set<string>(two);
