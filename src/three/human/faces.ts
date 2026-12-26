// The heads made by tools/heads/bake.py from the free (CC0) MakeHuman base and skins: shapes, muscles and pictures of skin.
import * as THREE from 'three';
import type { Quality } from '../../game/api';
import info from './heads/heads.json';
import bin from './heads/heads.bin?inline';
const files = import.meta.glob('./heads/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>;

const text = atob(bin.slice(bin.indexOf(',') + 1)), bytes = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
type Off = Record<string, [number, number]>; const off = info.offs as unknown as Off;
const view = <T>(A: new (b: ArrayBuffer, o: number, n: number) => T, k: string): T => new A(bytes.buffer as ArrayBuffer, off[k][0], off[k][1]);
/** Points of the skin come first (`n`), then the lashes (`nl`). Everything in cm: chin at y = 0, ears at z = 0. */
export const HEADS = {
  n: info.n, nl: info.nl, uv: view(Uint16Array as never, 'uv2') as Uint16Array, /** 0 face, 1 inside of the mouth, 2 behind the eye, 3 lower neck */ kind: view(Uint8Array as never, 'kind') as Uint8Array, tri: view(Uint16Array as never, 'tri') as Uint16Array,
  lashTri: view(Uint16Array as never, 'lashTri') as Uint16Array, lashOut: view(Uint8Array as never, 'lashOut') as Uint8Array, canon: view(Uint16Array as never, 'canon') as Uint16Array, ear: view(Uint8Array as never, 'ear') as Uint8Array, jaw: view(Uint8Array as never, 'jaw') as Uint8Array,
  /** How much a point belongs to the lips */ lip: view(Uint8Array as never, 'lip') as Uint8Array,
  names: info.names as string[], skins: info.skins as string[], tone: info.tone as number[][],
};
export const MUSCLES = ((): Record<string, { i: Uint16Array; d: Float32Array }> => {
  const I = view(Uint16Array as never, 'chI') as Uint16Array, D = view(Int8Array as never, 'chD') as Int8Array, o: Record<string, { i: Uint16Array; d: Float32Array }> = {}; let a = 0;
  for (const [name, n, s] of info.chans as [string, number, number][]) { o[name] = { i: I.slice(a, a + n), d: Float32Array.from(D.subarray(a * 3, (a + n) * 3), (v) => v * s) }; a += n; } return o;
})();
export interface HeadMeta { eye: [number, number, number]; er: number; tz: number; ty: number; tw: number; crown: number }
export const metaOf = (name: string): HeadMeta => (info.meta as unknown as Record<string, HeadMeta>)[name];
const mean = view(Int16Array as never, 'mean') as Int16Array, basis = view(Int8Array as never, 'basis') as Int8Array, shapes = new Map<string, Float32Array>();
export function shapeOf(name: string): Float32Array {
  let o = shapes.get(name); if (o) return o; const c = (info.coef as number[][])[HEADS.names.indexOf(name)], n = mean.length; o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = mean[i] / 1000;
  for (let k = 0; k < info.k; k++) { const w = c[k], b = k * n; for (let i = 0; i < n; i++) o[i] += basis[b + i] * w; } shapes.set(name, o); return o;
}

const maps = new Map<boolean, THREE.DataArrayTexture>(), waiting: Promise<void>[] = [];
/** All pictures in one texture, so a crowd of different people is still one drawing. */
export function facePictures(q: Quality): THREE.DataArrayTexture {
  const small = q === 'low', got = maps.get(small); if (got) return got; const w = small ? 256 : 512, h = small ? 480 : 960, n = HEADS.skins.length, data = new Uint8Array(w * h * 4 * n);
  HEADS.tone.forEach((t, l) => { const c = t.map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255)); for (let i = l * w * h * 4, e = i + w * h * 4; i < e; i += 4) { data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255; } });
  const t = new THREE.DataArrayTexture(data, w, h, n); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 2 : 4; t.needsUpdate = true; maps.set(small, t);
  waiting.push(Promise.all(HEADS.skins.map(async (name, l) => { const im = new Image(); im.src = files[`./heads/${name}.webp`]; await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0, w, h); data.set(x.getImageData(0, 0, w, h).data, l * w * h * 4); })).then(() => { t.needsUpdate = true; }).catch((e) => console.error('Skin pictures failed to load', e)));
  return t;
}
export const facesReady = async (): Promise<void> => { await Promise.all(waiting); };
