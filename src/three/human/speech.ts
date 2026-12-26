// Text to mouth movement: letters become mouth shapes in time, neighbours blend into each other, important words are stressed.

/** What a mouth shape consists of. `seal` = lips pressed together. */
export const V = { jaw: 0, lower: 1, upper: 2, wide: 3, round: 4, funnel: 5, tuck: 6, seal: 7, count: 8 } as const;
//               jaw   lower upper wide  round funnel tuck seal
const SHAPES = {
  a: [0.5, 0.42, 0.16, 0.12, 0, 0.06, 0, 0], e: [0.3, 0.42, 0.2, 0.3, 0, 0, 0, 0], i: [0.13, 0.42, 0.22, 0.44, 0, 0, 0, 0], o: [0.36, 0.2, 0.04, 0, 0.42, 0.55, 0, 0], u: [0.14, 0.1, 0, 0, 0.85, 0.32, 0, 0],
  m: [0.02, 0, 0, 0.04, 0, 0, 0, 1], f: [0.09, 0, 0.26, 0.05, 0, 0, 0.85, 0], s: [0.05, 0.42, 0.2, 0.18, 0, 0.05, 0, 0], sh: [0.08, 0.34, 0.2, 0, 0.3, 0.5, 0, 0], l: [0.2, 0.3, 0.14, 0.1, 0, 0, 0, 0], r: [0.15, 0.22, 0.08, 0, 0.4, 0.26, 0, 0], k: [0.24, 0.26, 0.1, 0.08, 0, 0, 0, 0], rest: [0, 0, 0, 0, 0, 0, 0, 0],
} as const;
type Shape = keyof typeof SHAPES;
/** How strongly a shape insists on itself against its neighbours. */
const FORCE: Partial<Record<Shape, number>> = { m: 2.6, f: 2, u: 1.5, o: 1.25, sh: 1.3, k: 0.45, l: 0.55, s: 0.8, rest: 1.2 };
const PAIRS: Record<string, Shape[]> = { th: ['l'], sh: ['sh'], ch: ['sh'], ph: ['f'], wh: ['u'], ee: ['i'], ea: ['i'], oo: ['u'], ou: ['a', 'u'], ow: ['a', 'u'], ai: ['e', 'i'], ay: ['e', 'i'], ei: ['e', 'i'], ey: ['i'], oa: ['o', 'u'], oi: ['o', 'i'], oy: ['o', 'i'], au: ['o'], aw: ['o'], ck: ['k'], ng: ['k'], qu: ['k', 'u'], gh: [], kn: ['l'], wr: ['r'] };
const ONE: Record<string, Shape> = { a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', y: 'i', m: 'm', b: 'm', p: 'm', f: 'f', v: 'f', s: 's', z: 's', x: 's', c: 'k', j: 'sh', l: 'l', n: 'l', d: 'l', t: 'l', r: 'r', w: 'u', k: 'k', g: 'k', q: 'k' };
const SMALL = new Set('a an the and or but so to of in on at it is are was were be been am i you he she we they me him her us them my your his our their that this there here do does did not no if as for with by from can will would could just have has had what who when then than up out'.split(' '));
const isVowel = (s: Shape): boolean => s === 'a' || s === 'e' || s === 'i' || s === 'o' || s === 'u';

export interface Speech { /** seconds */ length: number; /** Fills the mouth shape at this moment and returns how stressed the word is, 0..1. */ at(t: number, out: Float32Array): number }
export const silence: Speech = { length: 0, at: (_t, o) => { o.fill(0); return 0; } };
interface Sound { s: Shape; t: number; d: number; a: number; k: number }

/** `seconds` = 0: natural speed. */
export function speech(text: string, seconds: number, rand: () => number): Speech {
  const list: Sound[] = [], beats: { t: number; k: number }[] = []; let t = 0.05;
  const push = (s: Shape, d: number, a = 1): void => { list.push({ s, t: t + d / 2, d, a, k: FORCE[s] ?? 1 }); t += d; };
  const words = text.toLowerCase().replace(/\d/g, ' ten ').match(/[a-z']+|[.!?,;:]+|-(?= )/g) ?? []; let since = 9;
  words.forEach((w, n) => {
    if (!/[a-z]/.test(w)) { push('rest', /[.!?]/.test(w) ? (w.length > 1 ? 0.5 : 0.36) : 0.2); since = 9; return; }
    const last = !/[a-z]/.test(words[n + 1] ?? '.'), big = !SMALL.has(w.replace(/'.*/, '')) && w.length > 2, k = big && (last || since > 2) ? (last ? 1 : 0.7) : 0; since = k ? 0 : since + 1;
    const v0 = list.length, plain = w.replace(/'/g, ''), body = plain.length > 3 ? plain.replace(/([^aeiou])e(s?)$/, '$1$2') : plain, speed = (0.92 + rand() * 0.16) * (k ? 1.14 : SMALL.has(w) ? 0.84 : 1);
    for (let i = 0; i < body.length; i++) {
      if (i && body[i] === body[i - 1] && !PAIRS[body[i] + body[i]]) continue; const pair = PAIRS[body.slice(i, i + 2)], set: Shape[] = pair ?? (body[i] === 'h' ? [] : [ONE[body[i]] ?? 'l']); if (pair) i++;
      for (const s of set) push(s, (isVowel(s) ? (last && i >= body.length - 3 ? 0.17 : 0.125) : s === 'm' ? 0.085 : 0.066) * speed * (set.length > 1 ? 0.75 : 1), isVowel(s) ? 0.86 + 0.3 * k + rand() * 0.12 : 1);
    }
    if (k) { const v = list.slice(v0).find((x) => isVowel(x.s)); if (v) beats.push({ t: v.t, k }); } t += 0.012;
  });
  push('rest', 0.14); const total = t, f = seconds > 0 ? Math.min(1.3, seconds / total) : 1; let p = 0;
  for (const x of list) { x.t *= f; x.d *= f; } for (const b of beats) b.t *= f;
  return {
    length: total * f,
    at(now, out) {
      out.fill(0); if (!list.length) return 0; while (p > 0 && list[p].t > now - 0.35) p--; while (p < list.length - 1 && list[p].t < now - 0.35) p++; let sum = 0;
      for (let i = p; i < list.length && list[i].t < now + 0.35; i++) { const x = list[i], sg = x.d * 0.42 + 0.022, u = (now - x.t) / sg, g = Math.exp(-0.5 * u * u) * x.k; if (g < 0.003) continue; sum += g; const S = SHAPES[x.s]; for (let c = 0; c < V.seal; c++) out[c] += S[c] * g * x.a; if (x.s === 'm') { const v = 1 - Math.max(0, Math.abs(now - x.t) - x.d * 0.24) / (x.d * 0.4 + 0.018); if (v > out[V.seal]) out[V.seal] = v; } }
      sum = Math.max(sum, 0.25); for (let c = 0; c < V.seal; c++) out[c] /= sum;
      let st = 0; for (const b of beats) { const u = now - b.t; if (u > -0.12 && u < 0.3) st = Math.max(st, b.k * (u < 0 ? 1 + u / 0.12 : 1 - u / 0.3)); } return st;
    },
  };
}
