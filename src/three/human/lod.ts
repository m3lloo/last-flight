// Simpler versions of a person for far away and for shadows. They use the same vertices, so skin weights, faces and memory are shared
// and only a different part of the index is drawn.
import { K, type Mesher } from './mesh';

/** Triangles left when all vertices of one part that lie in the same small box become one vertex. `cell` = size of a box on the body in metres.
 * `fine`: the face and the hair stay as they are, only the body gets simpler. */
export function simplify(m: Mesher, first: number, last: number, eyes: readonly (readonly [number, number, number])[], cell: number, fine = false): number[] {
  const { n, pos, mat, idx, ni, lite } = m, up = new Int32Array(n), skip = new Uint8Array(n); for (let i = 0; i < n; i++) up[i] = i; if (!fine) for (const [a, b] of m.locks) skip.fill(1, a, b);
  const find = (i: number): number => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  for (let t = 0; t < ni; t += 3) { if (skip[idx[t]]) continue; const a = find(idx[t]), b = find(idx[t + 1]); if (a !== b) up[b] = a; const c = find(idx[t + 2]), r = find(idx[t]); if (c !== r) up[c] = r; }
  const part = new Int32Array(n).fill(-1); let parts = 0; for (let i = 0; i < n; i++) if (!skip[i]) { const r = find(i); if (part[r] < 0) part[r] = parts++; }
  const size = new Int32Array(parts); for (let i = 0; i < n; i++) if (!skip[i]) size[part[find(i)]]++;
  const cells = new Map<number, number>(), of = new Int32Array(n), cx: number[] = [], cy: number[] = [], cz: number[] = [], cn: number[] = [], eyeY = eyes[0][1];
  for (let i = 0; i < n; i++) {
    if (skip[i]) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], kind = mat[i * 4]; const small = size[part[find(i)]] < 70; let s = small ? cell * 0.4 : cell; if (fine && (small || (i >= first && i < last && z > eyes[0][2] - 0.07 && y > eyeY - 0.13) || kind === K.hair || kind === K.eye)) s = 0.0004;
    else     if (i >= first && i < last) { const d = Math.min(...eyes.map((e) => Math.hypot(x - e[0], y - e[1]))); s = z > eyes[0][2] - 0.03 && (d < 0.026 || (Math.abs(x) < 0.034 && Math.abs(y - eyeY + 0.066) < 0.02)) ? cell * 0.2 : kind === K.hair ? cell * 0.28 : cell * 0.5; } else if (kind === K.eye) s = cell * 0.25; else if (kind === K.skin && Math.abs(x) > 0.3) s = cell * 0.55; else if (kind === K.hair) s = cell * 0.8;
    const key = part[find(i)] * 0x40000000 + ((Math.floor(x / s) + 512) & 1023) * 0x100000 + (Math.floor(y / s) & 1023) * 1024 + ((Math.floor(z / s) + 512) & 1023); let c = cells.get(key); if (c === undefined) { c = cx.length; cells.set(key, c); cx.push(0); cy.push(0); cz.push(0); cn.push(0); }
    of[i] = c; cx[c] += x; cy[c] += y; cz[c] += z; cn[c]++;
  }
  const best = new Int32Array(cx.length).fill(-1), bd = new Float32Array(cx.length).fill(1e9);
  for (let i = 0; i < n; i++) if (!skip[i]) { const c = of[i], k = 1 / cn[c], d = (pos[i * 3] - cx[c] * k) ** 2 + (pos[i * 3 + 1] - cy[c] * k) ** 2 + (pos[i * 3 + 2] - cz[c] * k) ** 2; if (d < bd[c]) { bd[c] = d; best[c] = i; } }
  const out: number[] = [], done = new Set<number>();
  for (let t = 0; t < ni; t += 3) {
    if (skip[idx[t]]) continue; const a = best[of[idx[t]]], b = best[of[idx[t + 1]]], c = best[of[idx[t + 2]]]; if (a === b || b === c || a === c) continue;
    const lo = Math.min(a, b, c), even = lo === a ? [b, c] : lo === b ? [c, a] : [a, b], key = (lo * 65536 + even[0]) * 65536 + even[1]; if (done.has(key)) continue; done.add(key); out.push(a, b, c);
  }
  if (!fine) for (let t = 0; t < lite.length; t += 12) if (cell < 0.05 || t % 24 === 0) for (let k = 0; k < 12; k++) out.push(lite[t + k]); return out;
}
