// A real human head: the shape and muscles come from faces.ts, the hair, beard, brows and glasses are laid onto it.
// The old drawn head (head.ts) is only a map now: it knows which place is "above the left ear", so hair finds its way.
import type { CharId } from '../../story/catalog';
import { B } from './bones';
import { CH, NCH, PAIRED, type ChName } from './channels';
import { HEADS, metaOf, MUSCLES, shapeOf, type HeadMeta } from './faces';
import { buildHead, type HeadBuild, type HeadP, type Tag } from './head';
import { lookOf, scramble } from './looks';
import { bell, clamp, curve, hex, K, lerp, Mesher, mix, pickQ, rng, smooth, type RGB } from './mesh';

type P3 = [number, number, number];
const g2 = (x: number, y: number): number => { const d = x * x + y * y; return d >= 1 ? 0 : (1 - d) * (1 - d) * Math.sqrt(1 - d); };
const lin = (c: RGB): RGB => [c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2], srgb = (v: number): number => Math.pow(clamp(v), 1 / 2.2);
const lum = (h: string): number => { const c = hex(h); return (c[0] + c[1] + c[2]) / 3; };
/** The cast has its own heads. A stranger is a mix of three real adult heads of about the same age and sex, so no two people look the same. */
export function mixOf(id: string, p: HeadP, seed: number): [string, number][] {
  if (HEADS.names.includes(id)) return [[id, 1]]; const r = rng(scramble(seed, 4)); for (let i = 0; i < 4; i++) r();
  const near = HEADS.names.map((n) => { const h = lookOf(n as CharId).head; return { n, d: Math.abs(h.fem - p.fem) * 5 + Math.abs(h.child - p.child) * 9 + Math.abs(h.age - p.age) + Math.abs(lum(h.skin) - lum(p.skin)) * 1.5 }; }).sort((a, b) => a.d - b.d).slice(0, 9).map((x) => x.n), pick = (): string => near.splice(Math.floor(r() * near.length * 0.999), 1)[0], a = 0.5 + r() * 0.35, c = -0.3 + r() * 0.15;
  return [[pick(), a], [pick(), 1 - a - c], [pick(), c]];
}
/** Which picture of skin fits. */
const picture = (p: HeadP): string => { const l = lum(p.skin), f = p.fem > 0.5; if (l < 0.42) return f ? 'df' : 'am'; if (f) return l < 0.5 ? 'df' : p.age > 0.62 ? 'of' : p.freckle > 0.2 ? 'ff' : p.age > 0.32 ? 'mf' : 'yf'; return p.age > 0.6 ? 'om' : p.stubble > 0.45 ? 'sm' : l < 0.55 ? 'bm' : 'ym'; };

const blendShape = (m: [string, number][]): Float32Array => { if (m.length < 2) return shapeOf(m[0][0]); const o = new Float32Array(shapeOf(m[0][0]).length); for (const [n, w] of m) { const s = shapeOf(n); for (let i = 0; i < o.length; i++) o[i] += s[i] * w; } return o; };
const blendMeta = (m: [string, number][]): HeadMeta => { const o: HeadMeta = { eye: [0, 0, 0], er: 0, tz: 0, ty: 0, tw: 0, crown: 0 }; for (const [n, w] of m) { const a = metaOf(n); for (let i = 0; i < 3; i++) o.eye[i] += a.eye[i] * w; for (const k of ['er', 'tz', 'ty', 'tw', 'crown'] as const) o[k] += a[k] * w; } return o; };

/** Everything as seen from the middle of the head: how far away the skin is in each direction. */
const GW = 160, GH = 100, MID: P3 = [0, 13, -0.6];
class Globe {
  r = new Float32Array(GW * GH); a: Float32Array | null; b: Float32Array | null;
  constructor(P: ArrayLike<number>, tri: ArrayLike<number>, skip: ((i: number) => boolean) | null, A?: ArrayLike<number>, C?: ArrayLike<number>) {
    const n = P.length / 3, u = new Float32Array(n), v = new Float32Array(n), d = new Float32Array(n); this.a = A ? new Float32Array(GW * GH) : null; this.b = C ? new Float32Array(GW * GH) : null;
    for (let i = 0; i < n; i++) { const x = P[i * 3] - MID[0], y = P[i * 3 + 1] - MID[1], z = P[i * 3 + 2] - MID[2]; d[i] = Math.hypot(x, y, z) || 1; u[i] = (Math.atan2(x, z) / (Math.PI * 2)) * GW; v[i] = (Math.acos(clamp(y / d[i], -1, 1)) / Math.PI) * (GH - 1); }
    for (let t = 0; t < tri.length; t += 3) {
      const i = tri[t], j = tri[t + 1], k = tri[t + 2]; if (skip && (skip(i) || skip(j) || skip(k))) continue; let u0 = u[i], u1 = u[j], u2 = u[k]; if (u1 - u0 > GW / 2) u1 -= GW; else if (u0 - u1 > GW / 2) u1 += GW; if (u2 - u0 > GW / 2) u2 -= GW; else if (u0 - u2 > GW / 2) u2 += GW;
      const v0 = v[i], v1 = v[j], v2 = v[k], ar = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0); if (Math.abs(ar) < 1e-6) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(v0, v1, v2) - 0.02)); y <= Math.min(GH - 1, Math.max(v0, v1, v2) + 0.02); y++) for (let x = Math.ceil(Math.min(u0, u1, u2) - 0.02); x <= Math.max(u0, u1, u2) + 0.02; x++) {
        const w1 = ((x - u0) * (v2 - v0) - (u2 - u0) * (y - v0)) / ar, w2 = ((u1 - u0) * (y - v0) - (x - u0) * (v1 - v0)) / ar, w0 = 1 - w1 - w2; if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue; const c = y * GW + ((x % GW) + GW) % GW, R = d[i] * w0 + d[j] * w1 + d[k] * w2;
        if (R > this.r[c]) { this.r[c] = R; if (A) this.a![c] = Math.abs(A[i]) * w0 + Math.abs(A[j]) * w1 + Math.abs(A[k]) * w2; if (C) this.b![c] = C[i] * w0 + C[j] * w1 + C[k] * w2; }
      }
    }
    for (const f of [this.r, this.a, this.b]) if (f) this.fill(f); 
  }
  private known: Uint8Array | null = null;
  private fill(f: Float32Array): void { const ok = this.known ?? (this.known = Uint8Array.from(this.r, (x) => (x > 0 ? 1 : 0))), has = ok.slice(); for (let p = 0; p < 12; p++) { const was = has.slice(); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const c = y * GW + x; if (was[c]) continue; let s = 0, n = 0; for (const e of [y * GW + ((x + 1) % GW), y * GW + ((x + GW - 1) % GW), Math.max(0, y - 1) * GW + x, Math.min(GH - 1, y + 1) * GW + x]) if (was[e]) { s += f[e]; n++; } if (n) { f[c] = s / n; has[c] = 1; } } } }
  get(f: Float32Array, x: number, y: number, z: number): number { const l = Math.hypot(x, y, z) || 1, u = ((Math.atan2(x, z) / (Math.PI * 2)) * GW + GW) % GW, v = Math.min(GH - 1.001, (Math.acos(clamp(y / l, -1, 1)) / Math.PI) * (GH - 1)), i = Math.floor(u) % GW, j = Math.floor(v), a = u - Math.floor(u), b = v - j, i1 = (i + 1) % GW; return lerp(lerp(f[j * GW + i], f[j * GW + i1], a), lerp(f[(j + 1) * GW + i], f[(j + 1) * GW + i1], a), b); }
}

export function buildRealHead(m: Mesher, id: CharId | `extra${number}`, p: HeadP, org: P3, k: number, seed: number): HeadBuild {
  const g = buildHead(new Mesher('medium'), p, org, k, seed), mix3 = mixOf(id, p, seed), meta = blendMeta(mix3), raw = blendShape(mix3), S = g.L.crownY / meta.crown, { n, nl, kind, tri } = HEADS, P = new Float32Array((n + nl) * 3); for (let i = 0; i < P.length; i++) P[i] = raw[i] * S;
  const q = m.q, rand = rng(seed + 3), out: number[] = [0, 0, 0, 0, 0, 0], asym = rand() - 0.5;
  // ---- the neck becomes the neck of the body, so collars fit
  { const A = 48, rows = 13, H = 0.8, sum = new Float32Array(rows * A), cnt = new Float32Array(rows * A), mid = new Float32Array(rows), own = new Float32Array(rows), lo = new Float32Array(rows).fill(99), hi = new Float32Array(rows).fill(-99);
    // The old neck as a tube: for each height its middle and the distance to the skin all around
    const tube: P3[][] = Array.from({ length: rows }, () => []); for (let i = 0; i < 96; i++) for (let r = 12; r <= 22; r += 0.05) { g.at((i / 96) * 18 - 9, r, 0, out); const j = Math.round(-out[1] / H); if (j >= 0 && j < rows && Math.abs(-out[1] - j * H) < 0.3 && Math.hypot(out[0], out[2] + 1) < 9) tube[j].push([out[0], out[1], out[2]]); }
    for (let j = 0; j < rows; j++) { const l = tube[j]; if (!l.length) { mid[j] = mid[j - 1]; for (let a = 0; a < A; a++) { sum[j * A + a] = sum[(j - 1) * A + a]; cnt[j * A + a] = cnt[(j - 1) * A + a]; } continue; } let z0 = 99, z1 = -99; for (const t of l) { z0 = Math.min(z0, t[2]); z1 = Math.max(z1, Math.min(t[2], 5)); } mid[j] = (z0 + z1) / 2; for (const t of l) { const a = Math.round(((Math.atan2(t[0], t[2] - mid[j]) + Math.PI) / (Math.PI * 2)) * A) % A; sum[j * A + a] += Math.hypot(t[0], t[2] - mid[j]); cnt[j * A + a]++; } for (let pass = 0; pass < 8; pass++) for (let a = 0; a < A; a++) if (!cnt[j * A + a]) { const b = j * A + ((a + 1) % A), c = j * A + ((a + A - 1) % A), e = cnt[b] ? b : cnt[c] ? c : -1; if (e >= 0) { sum[j * A + a] = sum[e] / cnt[e]; cnt[j * A + a] = 1; } } }
    const R = (j: number, a: number): number => sum[j * A + a] / (cnt[j * A + a] || 1); for (let i = 0; i < n; i++) { const j = Math.round(-P[i * 3 + 1] / H); if (kind[i] % 3 === 0 && j >= 0 && j < rows) { lo[j] = Math.min(lo[j], P[i * 3 + 2]); hi[j] = Math.max(hi[j], Math.min(5, P[i * 3 + 2])); } } for (let j = 0; j < rows; j++) own[j] = lo[j] < 90 ? (lo[j] + hi[j]) / 2 : own[Math.max(0, j - 1)];
    const soft = own.slice(); for (let j = 1; j < rows - 1; j++) soft[j] = (own[j - 1] + own[j] * 2 + own[j + 1]) / 4;
    for (let i = 0; i < n; i++) { const y = P[i * 3 + 1], w = smooth(-0.6, -5.4, y); if (w <= 0 || kind[i] % 3) continue; const f = clamp(-y / H, 0, rows - 1.001), j = Math.floor(f), u = f - j, cz = lerp(soft[j], soft[j + 1], u), x = P[i * 3], z = P[i * 3 + 2] - cz, an = ((Math.atan2(x, z) + Math.PI) / (Math.PI * 2)) * A, a = Math.floor(an) % A, v = an - Math.floor(an), b = (a + 1) % A, G = lerp(lerp(R(j, a), R(j, b), v), lerp(R(j + 1, a), R(j + 1, b), v), u), r = Math.hypot(x, z) || 1, to = lerp(r, G, w) / r; P[i * 3] = x * to; P[i * 3 + 2] = lerp(cz, lerp(mid[j], mid[j + 1], u), w) + z * to; }
  }
  // Long hair presses the ears flat
  if (['long', 'bob'].includes(lookOf(id).hair.kind)) for (let i = 0; i < n; i++) if (HEADS.ear[i]) { const x = P[i * 3], a = Math.abs(x); if (a > 6.6) P[i * 3] = Math.sign(x) * (6.6 + (a - 6.6) * 0.25); }
  // ---- landmarks
  const ex = meta.eye[0] * S, ey = meta.eye[1] * S, ez = meta.eye[2] * S, er = meta.er * S; let front = 0, up = -99, dn = 99, mw = 0; for (let i = 0; i < n; i++) if (kind[i] === 1 && Math.abs(P[i * 3]) < 0.6) front = Math.max(front, P[i * 3 + 2] + 0.25);
  for (let i = 0; i < n; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; if (kind[i] === 1 && x < 0.5 && z > front - 1.6) { if (HEADS.jaw[i] > 90) up = Math.max(up, y); else dn = Math.min(dn, y); } } const my = up > -90 && dn < 90 ? (up + dn) / 2 : g.L.my;
  for (let i = 0; i < n; i++) if (kind[i] === 1 && Math.abs(P[i * 3 + 1] - my) < 0.7 && P[i * 3 + 2] > front - 3.4) mw = Math.max(mw, Math.abs(P[i * 3])); if (!mw) mw = g.L.mw;
  let nz = 0, nt = 0; for (let i = 0; i < n; i++) if (kind[i] === 0 && Math.abs(P[i * 3]) < 0.3 && P[i * 3 + 2] > nz) { nz = P[i * 3 + 2]; nt = i; }
  const L = { ...g.L, ex, ey, ez, er, browY: ey + 1.95 + p.browY * 0.3 + p.fem * 0.2, mw, my, mz: front, noseTip: [0, P[nt * 3 + 1], nz] as P3 };

  // ---- the hair maps: from a direction to the skin, and to the place on the old map
  const skinOnly = (i: number): boolean => kind[i] === 1 || kind[i] === 2 || HEADS.ear[i] === 1, globe = new Globe(P.subarray(0, n * 3), tri, skinOnly);
  const MC = 73, MR = 89, gp = new Float32Array(MC * MR * 3), gc = new Float32Array(MC * MR), gr = new Float32Array(MC * MR), gt: number[] = []; for (let j = 0; j < MR; j++) for (let i = 0; i < MC; i++) { const o = j * MC + i; gc[o] = (i / (MC - 1)) * 18 - 9; gr[o] = (j / (MR - 1)) * 22; g.at(gc[o], gr[o], 0, out); gp.set([out[0], out[1], out[2]], o * 3); if (i && j) gt.push(o, o - 1, o - MC, o - 1, o - MC - 1, o - MC); }
  const map = new Globe(gp, gt, null, gc, gr);
  const at = (cu: number, rv: number, off: number, o: number[]): number[] => {
    g.at(cu, rv, 0, o); const x = o[0] - MID[0], y = o[1] - MID[1], z = o[2] - MID[2], l = Math.hypot(x, y, z) || 1, w = smooth(-0.5, 1.5, o[1]), R = lerp(l, globe.get(globe.r, x, y, z), w) / l; o[0] = MID[0] + x * R + o[3] * off; o[1] = MID[1] + y * R + o[4] * off; o[2] = MID[2] + z * R + o[5] * off; return o;
  };

  // ---- write the skin
  const { put, weigh } = g, dyn0 = m.n, tri0 = m.ni, tags: (Tag & { i: number; x: number; y: number; z: number })[] = [], tone = lin(hex(p.skin)), layer = HEADS.skins.indexOf(picture(p)), T = HEADS.tone[layer], wet = 1 - smooth(0.42, 0.3, lum(p.skin)) * 0.45;
  // The picture is already shaded by the real face, so it is tinted a little brighter than the hands
  const tint: RGB = [0, 1, 2].map((c) => srgb(((tone[c] / T[c]) * 1.06) / 4)) as RGB, skinS = hex(p.skin), lipS = hex(p.lip), stub = hex(p.stubbleC), painted = picture(p) === 'sm';
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], kd = kind[i];
    if (kd === 1) { const deep = smooth(front - 0.4, front - 3.4, z); m.pen(K.wet, mix([0.6 * wet, 0.3 * wet, 0.27 * wet], [0.16, 0.05, 0.05], deep), 0.3); m.ao = lerp(0.62, 0.1, deep); }
    else if (kd === 2) { m.pen(K.wet, [0.62 * wet, 0.36 * wet, 0.31 * wet], 0.3); m.ao = 0.6; }
    else { const be = p.stubble > 0 && z > 0 ? g.beardAt(x, y, z) * p.stubble * (painted ? 0.12 : 0.36) : 0, nk = kd === 3 ? 1 : smooth(0, -4, y), lip = smooth(0.25, 0.7, HEADS.lip[i] / 255) * 0.4 * (HEADS.skins[layer] === 'ff' ? 1.5 : 1) * (0.4 + p.fem * 0.5 + p.makeup * 0.6); if (lip > 0.02) m.pen(K.face, mix(tint, lipS, Math.min(0.8, lip)), layer / 255, Math.min(0.8, lip)); else m.pen(K.face, nk > 0 ? mix(tint, skinS, nk) : be > 0 ? mix(tint, stub, be) : tint, layer / 255, Math.max(nk, be)); }
    weigh(m, x, y, z); const [X, Y, Z] = put(x, y, z), v = m.v(X, Y, Z, HEADS.uv[i * 2] / 65535, 1 - HEADS.uv[i * 2 + 1] / 65535);
    m.mat[v * 4 + 3] = kd ? 0 : 255 * clamp(g2((Math.abs(x) - 4.2) / 3, (y - my - 3.2) / 3) * smooth(1, 5, z) + g2(x / 2, (y - L.noseTip[1]) / 1.6) * 0.8 + HEADS.ear[i] * 0.6); if (HEADS.canon[i] !== i) m.twins.push(dyn0 + HEADS.canon[i], v);
  }
  for (let t = 0; t < tri.length; t += 3) if (kind[tri[t]] !== 2) m.tri(dyn0 + tri[t], dyn0 + tri[t + 1], dyn0 + tri[t + 2]);
  // Lashes
  for (let i = 0; i < nl; i++) { const o = HEADS.lashOut[i] / 255, a = (n + i) * 3; m.pen(K.hair, p.lash > 0.25 ? [0.07, 0.05, 0.045] : mix(hex(p.browC), [0.1, 0.07, 0.06], 0.5), 0.6); const under = P[a + 1] < ey ? 0.3 : 0; m.ao = Math.max(0.02, lerp(0.42, 0.16, Math.min(1, o * (1.7 - p.lash * 0.6))) - under); m.w(B.head, 1); const [X, Y, Z] = put(P[a], P[a + 1], P[a + 2]); m.v(X, Y, Z, P[a] * 0.006, 40); }
  for (let t = 0; t < HEADS.lashTri.length; t += 3) { const [a, b, c] = [0, 1, 2].map((e) => dyn0 + HEADS.lashTri[t + e]); if (P[(HEADS.lashTri[t]) * 3 + 1] < ey && P[(HEADS.lashTri[t + 1]) * 3 + 1] < ey) continue; m.tri(a, b, c); m.back.push(a, c, b); }

  const follow = (i: number, x: number, y: number, z: number, t: Partial<Tag> = {}): void => { tags.push({ i: i - dyn0, x, y, z, eye: 0, e: 0, s: 0, lid: 0, lip: 0, jaw: -1, ...t }); };
  const add = (x: number, y: number, z: number, u: number, v: number, t: Partial<Tag> = {}): number => { weigh(m, x, y, z); const [X, Y, Z] = put(x, y, z), i = m.v(X, Y, Z, u, v); m.mat[i * 4 + 3] = 0; follow(i, x, y, z, t); return i; };
  // ---- teeth and tongue
  { const tw = Math.min(meta.tw * S * 0.92, mw * 1.02), tz = Math.min(meta.tz * S, front - 0.62), c = pickQ(q, 9, 13, 17), sh = mix([0.86, 0.81, 0.73], [0.72, 0.62, 0.46], clamp(p.age * 0.7));
    for (const s of [1, -1]) { const base = m.n; for (let j = 0; j < 3; j++) for (let i = 0; i < c; i++) { const t = (i / (c - 1)) * 2 - 1, y = my + (s > 0 ? [0.95, 0.4, -0.1][j] + t * t * 0.1 : [-1.05, -0.6, -0.16][j] - t * t * 0.05); m.pen(K.teeth, j === 0 ? [0.62, 0.3, 0.28] : sh, 0.25); m.ao = [0.35, 0.72, 0.86][j] * (1 - 0.65 * t * t); add(t * tw, y, tz - Math.pow(Math.abs(t), 2.1) * 2.5 - (s < 0 ? 0.2 : 0) - (j === 0 ? 0.12 : 0), (t + 1) * (s > 0 ? 5 : 6), y * 0.01, { jaw: s > 0 ? 0 : 1 }); } m.faces(base, 3, c, false, s > 0); }
    const base = m.n; for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const t = i / 2 - 1; m.pen(K.wet, [0.62, 0.27, 0.26], 0.35); m.ao = 0.55 - j * 0.12; add(t * 1.55 * (1 - 0.28 * bell(j / 1.2)), my - 0.66 + [-0.12, 0.12, 0.1, -0.1][j] - t * t * 0.3, tz - 0.5 - j, 0, 0, { jaw: 0.8 }); } m.faces(base, 4, 5, false); }
  // ---- eyebrows
  { const bc = mix(hex(p.browC), skinS, 0.16), nb = pickQ(q, 9, 12, 16), nr = pickQ(q, 4, 5, 6);
    for (const sd of [1, -1]) { const base = m.n;
      for (let j = 0; j < nr; j++) for (let i = 0; i < nb; i++) {
        const t = i / (nb - 1), v = (j / (nr - 1)) * 2 - 1, X = lerp(1.25 + p.browIn * -0.35, 5.3, t), Y = L.browY + curve([[0, -0.3], [0.35, 0.05 + p.browArch * 0.1], [0.66, 0.2 + p.browArch * 0.22], [1, -0.32]], t) + asym * sd * 0.14 - v * p.browW * 1.08 * curve([[0, 0.3], [0.14, 0.4], [0.55, 0.32], [1, 0.08]], t);
        let z = 9; for (let it = 0; it < 6; it++) { const dx = X - MID[0], dy = Y - MID[1], dz = z - MID[2], R = globe.get(globe.r, dx, dy, dz), d = R * R - dx * dx - dy * dy; z = lerp(z, MID[2] + Math.sqrt(Math.max(1, d)), 0.8); }
        m.pen(K.hair, bc, 0.7); m.ao = Math.min(0.49, 0.5 * clamp((1 - Math.pow(Math.abs(v), 2.2)) * smooth(-0.12, 0.14, t) * smooth(1.06, 0.8, t) * 1.05 + 0.02)); add(X * sd, Y, z + 0.05 + (1 - v * v) * 0.09 * p.browW, (X + v * 0.24) * 0.0075, 60 + sd);
      }
      m.faces(base, nr, nb, false, sd > 0); } }

  const chIdx: Uint16Array[] = [], chD: Float32Array[] = [];
  const hb: HeadBuild = { k, L, p, dyn0, dyn1: 0, tri0, tri1: 0, chIdx, chD, lidIdx: new Uint16Array(0), lidEye: new Float32Array(0), beardAt: g.beardAt, at, put, org, follow, weigh,
    under: (fn, col) => { for (let i = 0; i < n; i++) { if (kind[i] || HEADS.ear[i]) continue; const x = P[i * 3] - MID[0], y = P[i * 3 + 1] - MID[1], z = P[i * 3 + 2] - MID[2]; if (P[i * 3 + 1] < 1) continue; const [paint, sink] = fn(map.get(map.a!, x, y, z), map.get(map.b!, x, y, z)); if (paint <= 0) continue; const v = dyn0 + i, l = Math.hypot(x, y, z) || 1; for (let d = 0; d < 3; d++) { m.pos[v * 3 + d] -= ([x, y, z][d] / l) * sink * k; m.col[v * 4 + d] = lerp(m.col[v * 4 + d], clamp(col[d]) * 255, paint); } m.mat[v * 4 + 2] = Math.max(m.mat[v * 4 + 2], paint * 235); m.mat[v * 4 + 3] *= 1 - paint; if (sink > 0.7) m.hidden.add(v); } },
    sealDyn: () => {
      hb.dyn1 = m.n; hb.tri1 = m.ni; const I: number[][] = Array.from({ length: NCH }, () => []), D: number[][] = Array.from({ length: NCH }, () => []), put2 = (c: number, i: number, x: number, y: number, z: number): void => { if (x * x + y * y + z * z < 3e-5) return; I[c].push(i); D[c].push(x * k, y * k, z * k); };
      // A blink must close the eye of this person completely, and not more
      const close = [0, 1].map((s) => { const M = MUSCLES[`blink${s}`], sd = s ? -1 : 1; let yu = 0, move = 0; M.i.forEach((i, j) => { if (i < n && Math.abs(P[i * 3] * sd - ex) < 0.35 && -M.d[j * 3 + 1] > move) { move = -M.d[j * 3 + 1]; yu = P[i * 3 + 1]; } }); let yl = -99; for (let i = 0; i < n; i++) if (kind[i] === 0 && Math.abs(P[i * 3] * sd - ex) < 0.35 && P[i * 3 + 1] < ey - 0.05 && P[i * 3 + 2] > ez + er * 0.6) yl = Math.max(yl, P[i * 3 + 1]); return clamp((yu - yl + 0.03) / (move * S || 1), 0.6, 1.7); });
      for (const [name, M] of Object.entries(MUSCLES)) { const base = name.replace(/[01]$/, '') as ChName, pr = PAIRED.has(base), c = CH[base] + (pr && name.endsWith('1') ? 1 : 0), f = S * (base === 'blink' ? close[c - CH.blink] : 1); M.i.forEach((i, j) => put2(c, i, M.d[j * 3] * f, M.d[j * 3 + 1] * f, M.d[j * 3 + 2] * f)); }
      // Movements the base does not have
      for (let i = 0; i < n + nl; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], J = HEADS.jaw[i] / 255, ax = Math.abs(x), fr = smooth(4, 7.5, z), dy = y - my, low = J > 0.25 ? 1 : 0, inside = clamp(1 - Math.pow(Math.min(1, ax / mw), 3)); 
        if (J > 0.01) { put2(CH.jawSide, i, 0.5 * J, 0, 0); put2(CH.jawFwd, i, 0, -0.05 * J, 0.42 * J); }
        const lo = low * smooth(2.4, 0.7, -dy) * inside * fr; put2(CH.tuck, i, 0, 0.3 * lo * smooth(1.5, 0.4, -dy), -0.32 * lo * smooth(1.4, 0.3, -dy)); const cb = g2(x / 1.9, (y - 1.9) / 1.7) * fr; put2(CH.chinUp, i, 0, 0.26 * lo * smooth(2, 0.4, -dy) + 0.32 * cb + (low ? 0 : 0.08 * inside * bell(dy / 1.6) * fr), 0.16 * lo * smooth(1.6, 0.4, -dy) + 0.1 * cb);
        put2(CH.throat, i, 0, 0.7 * g2(x / 1.3, (y + 2.7) / 1.8) * smooth(0, 3, z), 0.05 * g2(x / 1.3, (y + 2) / 1.6) * smooth(0, 3, z));
        put2(CH.browCrease, i, bell((ax - 0.32) / 0.5) * bell((y - L.browY) / 1.5) * (x < 0 ? 1 : -1) * 0.07 * fr, 0, (-0.16 * bell((ax - 0.62) / 0.45) + 0.09 * bell(ax / 0.45)) * bell((y - L.browY + 0.1) / 1.35) * fr);
        for (let s = 0; s < 2; s++) { const X = s ? -x : x, w = smooth(-0.9, 0.9, X); if (w <= 0) continue; const ck = g2((X - 4.1) / 2.9, (y - (ey + my) / 2 - 0.6) / 2.6) * fr * w, un = g2((X - ex) / 2.2, (y - ey + 1.3) / 1.0) * fr * w * smooth(-0.35, -0.9, y - ey); put2(CH.cheekUp + s, i, (s ? -1 : 1) * 0.08 * ck, 0.36 * ck + 0.16 * un, 0.26 * ck + 0.08 * un); }
      }
      // Brows, beard and everything else on the skin copies the skin under it; teeth and tongue turn with the jaw
      const near = new Map<number, number[]>(), cell = (x: number, y: number, z: number) => Math.round(x) * 10000 + Math.round(y) * 100 + Math.round(z); for (let i = 0; i < n; i++) if (kind[i] === 0) { const c = cell(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), l = near.get(c); if (l) l.push(i); else near.set(c, [i]); }
      const copy = new Map<number, [number, number][]>();
      for (const t of tags) {
        if (t.jaw >= 0) { const an = 0.33 * t.jaw, py = t.y - 8.2, pz = t.z - 0.6, cs = Math.cos(an), sn = Math.sin(an); put2(CH.jaw, t.i, 0, py * cs - pz * sn - py, py * sn + pz * cs - pz); put2(CH.jawSide, t.i, 0.5 * t.jaw, 0, 0); put2(CH.jawFwd, t.i, 0, -0.05 * t.jaw, 0.42 * t.jaw); continue; }
        const c: [number, number][] = []; for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) for (const i of near.get(cell(t.x + dx, t.y + dy, t.z + dz)) ?? []) c.push([i, (P[i * 3] - t.x) ** 2 + (P[i * 3 + 1] - t.y) ** 2 + (P[i * 3 + 2] - t.z) ** 2]); c.sort((a, b) => a[1] - b[1]); const top = c.slice(0, 4); let sum = 0; for (const e of top) { e[1] = 1 / (e[1] + 0.02); sum += e[1]; } for (const e of top) { const l = copy.get(e[0]) ?? []; l.push([t.i, e[1] / sum]); copy.set(e[0], l); }
      }
      for (let c = 0; c < NCH; c++) { const add2 = new Map<number, P3>(); for (let j = 0; j < I[c].length; j++) for (const [t, w] of copy.get(I[c][j]) ?? []) { const o = add2.get(t) ?? [0, 0, 0]; for (let d = 0; d < 3; d++) o[d] += D[c][j * 3 + d] * w; add2.set(t, o); } for (const [t, o] of add2) { I[c].push(t); D[c].push(...o); } chIdx.push(Uint16Array.from(I[c])); chD.push(Float32Array.from(D[c])); }
      // Lids and lashes slide over the eyeball and never cut through it
      const ids: number[] = [], e: number[] = [], seen = new Set<number>(); for (const s of [0, 1]) for (const nme of ['blink', 'lidUp', 'squint']) for (const i of MUSCLES[`${nme}${s}`].i) { if (seen.has(i) || (i < n && kind[i])) continue; const sd = s ? -1 : 1; if (Math.hypot(P[i * 3] * sd - ex, P[i * 3 + 1] - ey) > er * 1.15) continue; seen.add(i); ids.push(i); e.push(org[0] + ex * sd * k, org[1] + ey * k, org[2] + ez * k, (er + (i < n ? 0.04 : 0.09)) * k); }
      hb.lidIdx = Uint16Array.from(ids); hb.lidEye = Float32Array.from(e);
    } };
  return hb;
}
