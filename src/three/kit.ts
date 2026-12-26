// The set-building kit. A set is described with boxes, cylinders, lamps and painted signs.
// Everything solid is merged into one mesh and its lighting is calculated once, per vertex, when the set loads.
// That is why a set can have dozens of lamps and still run on a weak laptop.
import * as THREE from 'three';
import type { Quality, Surface } from '../game/api';

export type V3 = [number, number, number];
export type Channel = 'main' | 'accent' | 'alarm' | 'sun';
export const CHANNELS: Channel[] = ['main', 'accent', 'alarm', 'sun'];
export const GRAINS = ['none', 'concrete', 'tile', 'carpet', 'panel', 'fabric', 'wood', 'plaster', 'asphalt', 'snow', 'rust', 'brick', 'stone', 'leather'] as const;
export type Grain = (typeof GRAINS)[number];
export type Finish = 'matte' | 'satin' | 'gloss' | 'metal' | 'chrome';
const FINISH: Record<Finish, [number, number]> = { matte: [0.92, 0], satin: [0.55, 0], gloss: [0.18, 0], metal: [0.45, 0.85], chrome: [0.12, 1] };

export interface Look {
  grain?: Grain; /** texture repeats per metre, default depends on the grain */ scale?: number; finish?: Finish;
  /** 0..1, makes the surface shine by itself. It follows `ch`, so lamps go dark with their lights. */ glow?: number; ch?: Channel;
  /** Stops the player and blocks light. Boxes: default true when bigger than 0.35 m. */ solid?: boolean;
  /** Blocks baked light and sight lines. Default same as solid. */ occlude?: boolean;
  /** Rounded edges in metres. */ bevel?: number;
  rotX?: number; rotY?: number; rotZ?: number;
  /** Skip faces that nobody sees, e.g. 'b' bottom, 't' top. */ skip?: string;
}
export interface LightOpts {
  at: V3; /** makes a line light such as a fluorescent tube */ to?: V3; color: string; power: number; range: number; ch?: Channel;
  /** cone light */ aim?: V3; angle?: number;
  /** draw a soft glare around the lamp: size in metres */ halo?: number;
  /** cast baked shadows, default true */ shadow?: boolean;
}
export type ChannelFx = 'steady' | 'flicker' | 'dying' | 'pulse' | 'strobe' | 'fire' | 'breathe';
export interface Mood {
  /** Strength of each light channel, with an optional tint. */ ch: Partial<Record<Channel, number | [number, string]>>;
  fx?: Partial<Record<Channel, ChannelFx>>;
  /** Fill light: from above, from below, strength. Keep low (0.05 to 0.5) or the picture goes flat. */ ambient: [string, string, number];
  /** Colour, start and end distance. */ fog: [string, number, number];
  /** Overall brightness, about 0.7 to 1.6. */ exposure?: number;
  sky?: { top: string; mid: string; horizon: string; stars?: number; /** sun or moon or city glow */ glow?: { dir: V3; color: string; size: number; power: number } };
  /** Colour grading. */ grade?: { tint?: string; contrast?: number; saturation?: number };
  /** Bloom strength on High. */ bloom?: number;
  /** The one real light with moving shadows (Medium and High). */ key?: number;
  dust?: number; rain?: number; snow?: number; embers?: number;
}
export interface SetDef { id: string; surface: Surface; moods: Record<string, Mood>; build(b: SetBuilder): void }
export const defineSet = (d: SetDef): SetDef => d;

export interface MarkData { pos: THREE.Vector3; yaw: number; seat: number }
export interface ViewData { eye: THREE.Vector3; at: THREE.Vector3; fov: number }
export interface SpotData { pos: THREE.Vector3; stand: THREE.Vector3 | null; radius: number }
export interface SunZone { x0: number; z0: number; x1: number; z1: number; /** seconds */ period: number; /** 0..1 where in the period the light is deadly */ on: [number, number] }
export interface Patrol { path: [number, number][]; speed: number; pause: number }
interface LightData { p: THREE.Vector3; d: THREE.Vector3 | null; cos: number; col: THREE.Color; power: number; range: number; ch: number; shadow: boolean; infinite: boolean }

export const hexCache = new Map<string, THREE.Color>();
export const col = (h: string): THREE.Color => { let c = hexCache.get(h); if (!c) hexCache.set(h, (c = new THREE.Color(h))); return c; };

// ------------------------------------------------------------------ grain textures (one array texture shared by every set)
let grainTex: THREE.DataArrayTexture | null = null;
const GRAIN_SCALE: Record<Grain, number> = { none: 1, concrete: 0.4, tile: 0.5, carpet: 1.4, panel: 0.4, fabric: 3, wood: 0.6, plaster: 0.5, asphalt: 0.7, snow: 0.35, rust: 0.6, brick: 0.5, stone: 0.4, leather: 2.5 };
function makeGrain(): THREE.DataArrayTexture {
  const N = 256, data = new Uint8Array(N * N * GRAINS.length);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const lattice = Array.from({ length: 4 }, () => Float32Array.from({ length: 64 * 64 }, rnd));
  // Tileable value noise
  const noise = (l: Float32Array, x: number, y: number, f: number) => { const X = (x / N) * f, Y = (y / N) * f, xi = Math.floor(X), yi = Math.floor(Y), tx = X - xi, ty = Y - yi, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), g = (a: number, b: number) => l[(((b % f) + f) % f) * 64 + (((a % f) + f) % f)]; return (g(xi, yi) * (1 - sx) + g(xi + 1, yi) * sx) * (1 - sy) + (g(xi, yi + 1) * (1 - sx) + g(xi + 1, yi + 1) * sx) * sy; };
  const fbm = (x: number, y: number, f = 4) => noise(lattice[0], x, y, f) * 0.5 + noise(lattice[1], x, y, f * 2) * 0.27 + noise(lattice[2], x, y, f * 4) * 0.15 + noise(lattice[3], x, y, Math.min(63, f * 8)) * 0.08;
  const edge = (v: number, period: number, w: number) => { const m = ((v % period) + period) % period; return Math.min(m, period - m) < w ? 1 : 0; };
  for (let l = 0; l < GRAINS.length; l++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const n = fbm(x, y), fine = rnd(); let v = 0.5;
    switch (GRAINS[l]) {
      case 'none': v = 0.5; break;
      case 'concrete': v = 0.36 + n * 0.28 + (fine - 0.5) * 0.07 - (fbm(x, y, 7) > 0.72 ? 0.07 : 0); break;
      case 'tile': v = 0.47 + (noise(lattice[1], x, y, 4) - 0.5) * 0.07 + (fine - 0.5) * 0.02 - (edge(x, 128, 1.6) || edge(y, 128, 1.6) ? 0.17 : 0); break;
      case 'carpet': v = 0.4 + fine * 0.2 + (n - 0.5) * 0.12; break;
      case 'panel': v = 0.5 + (n - 0.5) * 0.08 - (edge(x, 256, 1.6) || edge(y, 128, 1.6) ? 0.22 : 0) - ((edge(x, 256, 9) && !edge(x, 256, 6) && edge(y, 32, 2)) ? 0.12 : 0); break;
      case 'fabric': v = 0.42 + (((x >> 1) + (y >> 1)) & 1) * 0.1 + fine * 0.08; break;
      case 'wood': { const w = noise(lattice[0], x, y * 1, 4) * 6 + (y / N) * 28; v = 0.4 + Math.abs((w % 1) - 0.5) * 0.24 + fine * 0.03 - (edge(y, 64, 1.2) ? 0.16 : 0); break; }
      case 'plaster': v = 0.46 + (n - 0.5) * 0.17 + (fine - 0.5) * 0.02; break;
      case 'asphalt': v = 0.36 + fine * 0.2 + (n - 0.5) * 0.2; break;
      case 'snow': v = 0.44 + n * 0.14 + (fine > 0.985 ? 0.2 : 0); break;
      case 'rust': v = 0.3 + n * 0.42 + (fine - 0.5) * 0.09; break;
      case 'brick': { const row = Math.floor(y / 32), off = row % 2 ? 32 : 0; v = 0.44 + (noise(lattice[2], x, y, 8) - 0.5) * 0.24 - (edge(y, 32, 1.6) || edge(x + off, 64, 1.6) ? 0.15 : 0); break; }
      case 'stone': v = 0.35 + fbm(x, y, 6) * 0.32 - (Math.abs(fbm(x, y, 5) - 0.5) < 0.012 ? 0.12 : 0); break;
      case 'leather': v = 0.42 + noise(lattice[3], x, y, 32) * 0.16; break;
    }
    data[l * N * N + y * N + x] = Math.max(0, Math.min(255, Math.round(v * 255)));
  }
  const t = new THREE.DataArrayTexture(data, N, N, GRAINS.length);
  t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
export const grain = (): THREE.DataArrayTexture => (grainTex ??= makeGrain());

// ------------------------------------------------------------------ materials
export interface SetUniforms { uCh: { value: THREE.Color[] }; uChE: { value: number[] }; uSky: { value: THREE.Color }; uGround: { value: THREE.Color }; uGrain: { value: THREE.DataArrayTexture } }
export const newSetUniforms = (): SetUniforms => ({ uCh: { value: CHANNELS.map(() => new THREE.Color(0)) }, uChE: { value: [0, 0, 0, 0] }, uSky: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uGrain: { value: grain() } });

const NO_IBL_DIFFUSE = THREE.ShaderChunk.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', '');
function patchStatic(m: THREE.Material, u: SetUniforms, o: { bump: boolean; paint: boolean; standard: boolean }): void {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aCol, aM, aG0, aG1, aG2, aG3;
uniform vec3 uCh[4]; uniform float uChE[4]; uniform vec3 uSky, uGround;
varying vec3 vBake, vAlb, vLP, vLN; varying vec4 vM; varying float vEm;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vAlb = pow(aCol.rgb, vec3(2.2)); vLP = position; vLN = normal; vM = vec4(floor(aM.x * 255. + .5), aM.y * 255. / 32., aM.zw);
vec3 wn = normalize(mat3(modelMatrix) * normal);
vBake = (aG0.rgb * aG0.rgb * uCh[0] + aG1.rgb * aG1.rgb * uCh[1] + aG2.rgb * aG2.rgb * uCh[2] + aG3.rgb * aG3.rgb * uCh[3]) * 8. + mix(uGround, uSky, wn.y * .5 + .5) * aG0.a;
vEm = aCol.a * aCol.a * ${o.paint ? '1.7' : '6.'} * uChE[int(aG1.a * 255. + .5)];`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uGrain;
varying vec3 vBake, vAlb, vLP, vLN; varying vec4 vM; varying float vEm;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 aN = abs(vLN); vec2 gUv = (aN.y > aN.x && aN.y > aN.z) ? vLP.xz : (aN.x > aN.z ? vLP.zy : vLP.xy);
float gr = texture(uGrain, vec3(gUv * vM.y, vM.x)).r;
vec3 emis = diffuseColor.rgb * vAlb * vEm;
diffuseColor.rgb *= vAlb * mix(1., gr * 2., step(.5, vM.x));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vM.z * (.7 + gr * .6), .06, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vM.w;')
      .replace('#include <normal_fragment_maps>', o.bump && !o.paint ? `#include <normal_fragment_maps>
{ vec2 dg = vec2(dFdx(gr), dFdy(gr)) * .012 * step(.5, vM.x); vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec3 gradN = sign(det) * (dg.x * r1 + dg.y * r2); normal = normalize(abs(det) * normal - gradN); }` : '#include <normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += emis;')
      .replace('#include <lights_fragment_maps>', `${NO_IBL_DIFFUSE}
irradiance += PI * vBake;`)
      // Dark places must not reflect a bright room.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
${o.standard ? 'reflectedLight.indirectSpecular *= clamp(dot(vBake, vec3(.33)) * 2.4 + .08, 0., 1.);' : ''}`);
  };
  m.customProgramCacheKey = () => `set-${o.bump}-${o.paint}-${o.standard}`;
}

/** Lighting for one moving thing (a person, a door): the lamps of the set, summed up at its position. */
export class ActorLight {
  u = { uPAmb: { value: new THREE.Color(0.3, 0.3, 0.3) }, uPGnd: { value: new THREE.Color(0.1, 0.1, 0.1) }, uPDir: { value: [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0)] }, uPCol: { value: [new THREE.Color(0.5, 0.5, 0.5), new THREE.Color(0)] }, uPRim: { value: new THREE.Color(0) } };
  /** A material that is lit by this probe. Works with skinning and vertex colours. */
  material(o: { color?: THREE.ColorRepresentation; roughness?: number; metalness?: number; vertexColors?: boolean; emissive?: THREE.ColorRepresentation; emissiveIntensity?: number; map?: THREE.Texture; transparent?: boolean; opacity?: number; side?: THREE.Side }, q: Quality): THREE.MeshStandardMaterial | THREE.MeshLambertMaterial {
    const { roughness = 0.8, metalness = 0, ...rest } = o;
    const m = q === 'low' ? new THREE.MeshLambertMaterial(rest) : new THREE.MeshStandardMaterial({ ...rest, roughness, metalness });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uPAmb, uPGnd, uPRim, uPDir[2], uPCol[2];')
        .replace('#include <lights_fragment_maps>', `${NO_IBL_DIFFUSE}
{ vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; vec3 L = mix(uPGnd, uPAmb, dot(normal, up) * .5 + .5);
  for (int i = 0; i < 2; i++) { float nl = dot(normal, (viewMatrix * vec4(uPDir[i], 0.)).xyz); L += uPCol[i] * pow(clamp(nl * .75 + .25, 0., 1.), 1.4); }
  float fr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.); L += uPRim * fr * clamp(.4 + dot(normal, up), 0., 1.);
  irradiance += PI * L; }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
${q === 'low' ? '' : 'reflectedLight.indirectSpecular *= clamp(dot(uPAmb + uPCol[0], vec3(.33)) * 1.2, 0., .8);'}`);
    };
    m.customProgramCacheKey = () => `actor-${q === 'low'}`;
    return m;
  }
}

// ------------------------------------------------------------------ builder
interface Chunk { pos: Float32Array; nor: Float32Array; col: Uint8Array; mat: Uint8Array; em: number; uv?: Float32Array; idx: number[] }
class Batch { chunks: Chunk[] = []; verts = 0; add(c: Chunk) { this.chunks.push(c); this.verts += c.pos.length / 3; } }
interface MovePart { group: THREE.Group; batch: Batch; paint: Batch; glass: Batch }

/** Frustum culling needs small things: one big mesh is always partly in the picture, so the whole place would be drawn all the time.
 *  This cuts a mesh into blocks of neighbouring triangles (halving the longest side). They share one copy of the points; each block has its own list of triangles and its own sphere,
 *  and Three.js leaves out every block whose sphere is outside the view of the camera, or of the lamp when it draws shadows. */
export function blocks(g: THREE.BufferGeometry, most: number): THREE.BufferGeometry[] {
  const src = g.index!.array, n = src.length / 3; if (n <= most * 1.5) return [g]; const P = g.getAttribute('position').array, mid = new Float32Array(n * 3), out: THREE.BufferGeometry[] = [];
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) mid[t * 3 + k] = (P[src[t * 3] * 3 + k] + P[src[t * 3 + 1] * 3 + k] + P[src[t * 3 + 2] * 3 + k]) / 3;
  const cut = (list: Uint32Array): void => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of list) for (let k = 0; k < 3; k++) { const v = mid[t * 3 + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    const s = hi.map((v, k) => v - lo[k]), ax = s[0] >= s[1] && s[0] >= s[2] ? 0 : s[2] >= s[1] ? 2 : 1;
    if (list.length > most && s[ax] > 2) { const sorted = list.slice().sort((a, b) => mid[a * 3 + ax] - mid[b * 3 + ax]), h = sorted.length >> 1; cut(sorted.slice(0, h)); cut(sorted.slice(h)); return; }
    list.sort(); const idx = src instanceof Uint32Array ? new Uint32Array(list.length * 3) : new Uint16Array(list.length * 3), box = new THREE.Box3(), v = new THREE.Vector3(); let i = 0; for (const t of list) for (let k = 0; k < 3; k++) { const p = src[t * 3 + k]; idx[i++] = p; box.expandByPoint(v.set(P[p * 3], P[p * 3 + 1], P[p * 3 + 2])); }
    const c = box.getCenter(new THREE.Vector3()); let r = 0; for (const p of idx) r = Math.max(r, (P[p * 3] - c.x) ** 2 + (P[p * 3 + 1] - c.y) ** 2 + (P[p * 3 + 2] - c.z) ** 2);
    const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(new THREE.BufferAttribute(idx, 1)); o.boundingSphere = new THREE.Sphere(c, Math.sqrt(r) + 0.01); out.push(o);
  };
  cut(Uint32Array.from({ length: n }, (_, i) => i)); return out;
}

export class SetBuilder {
  /** Metres between lighting samples on big surfaces. */ readonly cell: number;
  readonly marks: Record<string, MarkData> = {}; readonly views: Record<string, ViewData> = {}; readonly spots: Record<string, SpotData> = {};
  readonly occluders: THREE.Box3[] = []; readonly colliders: { x0: number; z0: number; x1: number; z1: number }[] = []; readonly walkable: { x0: number; z0: number; x1: number; z1: number }[] = [];
  readonly sunZones: SunZone[] = []; readonly patrols: Patrol[] = [];
  readonly extras: THREE.Object3D[] = []; readonly updates: ((dt: number, t: number, camera: THREE.Camera) => void)[] = [];
  readonly moodHooks: ((mood: string) => void)[] = [];
  /** Small rooms: the camera never leaves this box. */ camBox: THREE.Box3 | null = null; /** Height of furniture that must not stand between camera and face (seat backs). 0 = ignore. */ camLow = 0;
  readonly people: { kind: string; at: V3; yaw: number; pose: string; seed: number }[] = [];
  lights: LightData[] = []; halos: { p: THREE.Vector3; col: THREE.Color; size: number; ch: number }[] = []; shafts: { m: THREE.Matrix4; w: number; d: number; len: number; spread: number; col: THREE.Color; power: number; ch: number }[] = [];
  keyLight: { from: THREE.Vector3; to: THREE.Vector3; color: THREE.Color; power: number; angle: number; range: number } | null = null;
  probeAt = new THREE.Vector3(0, 1.6, 0); /** How far the camera must see. */ far = 220;
  private root = new Batch(); private painted = new Batch(); private glassy = new Batch(); private movers: MovePart[] = []; private cur: MovePart | null = null;
  private stack: THREE.Matrix4[] = []; private M = new THREE.Matrix4();
  private atlas!: HTMLCanvasElement; private actx!: CanvasRenderingContext2D; private ax = 2; private ay = 2; private ah = 0; readonly atlasScale: number;
  private seed = 1337;

  constructor(readonly q: Quality, readonly u: SetUniforms, readonly mood: string, readonly label: string | undefined) {
    this.cell = q === 'low' ? 1.7 : q === 'medium' ? 0.95 : 0.6;
    this.atlasScale = q === 'low' ? 0.5 : 1;
    const c = document.createElement('canvas'); c.width = c.height = 2048 * this.atlasScale; this.atlas = c; this.actx = c.getContext('2d', { willReadFrequently: false })!;
  }

  // ---- helpers
  /** Deterministic random number, so a set looks the same every time. */
  rand(a = 0, b = 1): number { this.seed = (this.seed * 16807) % 2147483647; return a + (this.seed / 2147483647) * (b - a); }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.rand() * a.length * 0.9999)]; }
  /** Everything built inside `fn` is moved and turned (yaw in radians). Calls can be nested. */
  at(x: number, y: number, z: number, yaw: number, fn: () => void, scale = 1): void {
    this.stack.push(this.M.clone());
    this.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(scale, scale, scale)));
    fn(); this.M.copy(this.stack.pop()!);
  }
  /** World position of a point given in the current `at` frame. */
  world(x: number, y: number, z: number): THREE.Vector3 { return new THREE.Vector3(x, y, z).applyMatrix4(this.M); }

  // ---- shapes
  /** A box standing on y (y is its bottom), centred on x and z. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, o: Look = {}): void {
    const solid = o.solid ?? (Math.min(w, d) > 0.35 && h > 0.35);
    if (o.bevel) this.raw(bevelBox(w, h, d, Math.min(o.bevel, w * 0.49, h * 0.49, d * 0.49)), x, y + h / 2, z, color, o);
    else this.raw(gridBox(w, h, d, this.cell, o.skip ?? ''), x, y + h / 2, z, color, o);
    this.block(x, y, z, w, h, d, o, solid);
  }
  /** Invisible wall for the player. */
  wall(x0: number, z0: number, x1: number, z1: number): void { const a = this.world(x0, 0, z0), b = this.world(x1, 0, z1); this.colliders.push({ x0: Math.min(a.x, b.x), z0: Math.min(a.z, b.z), x1: Math.max(a.x, b.x), z1: Math.max(a.z, b.z) }); }
  private block(x: number, y: number, z: number, w: number, h: number, d: number, o: Look, solid: boolean): void {
    if (this.cur || (!solid && !o.occlude)) return;
    const m = this.M.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rotX ?? 0, o.rotY ?? 0, o.rotZ ?? 0)), new THREE.Vector3(1, 1, 1)));
    const b = new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -d / 2), new THREE.Vector3(w / 2, h / 2, d / 2)).applyMatrix4(m);
    if (solid && b.min.y < 1.5 && b.max.y > 0.25) this.colliders.push({ x0: b.min.x, z0: b.min.z, x1: b.max.x, z1: b.max.z });
    if (o.occlude ?? solid) { const s = b.getSize(new THREE.Vector3()); b.expandByVector(new THREE.Vector3(-Math.min(0.03, s.x * 0.2), -Math.min(0.03, s.y * 0.2), -Math.min(0.03, s.z * 0.2))); this.occluders.push(b); }
  }
  /** Upright cylinder or cone, y is the bottom. Use rotX / rotZ = Math.PI / 2 to lay it down (then y is its centre height minus h/2). */
  cyl(x: number, y: number, z: number, r: number, h: number, color: string, o: Look & { r2?: number; sides?: number; open?: boolean } = {}): void {
    const sides = Math.max(5, Math.round((o.sides ?? 16) * (this.q === 'low' ? 0.6 : 1)));
    const g = new THREE.CylinderGeometry(o.r2 ?? r, r, h, sides, Math.max(1, Math.min(12, Math.round(h / this.cell))), o.open ?? false);
    this.raw(g, x, y + h / 2, z, color, o);
    this.block(x, y, z, r * 1.7, h, r * 1.7, o, o.solid ?? (r > 0.18 && h > 0.5 && !o.rotX && !o.rotZ));
  }
  sphere(x: number, y: number, z: number, r: number, color: string, o: Look & { squash?: number; detail?: number } = {}): void {
    const n = Math.max(6, Math.round((o.detail ?? 16) * (this.q === 'low' ? 0.6 : 1)));
    const g = new THREE.SphereGeometry(r, n, Math.ceil(n * 0.6)); if (o.squash) g.scale(1, o.squash, 1); this.raw(g, x, y, z, color, o);
  }
  /** A pipe, cable or rail through a list of points. */
  tube(pts: V3[], r: number, color: string, o: Look & { smooth?: boolean; sides?: number } = {}): void {
    const p = pts.map((v) => new THREE.Vector3(...v));
    const curve = o.smooth === false || p.length < 3 ? (() => { const c = new THREE.CurvePath<THREE.Vector3>(); for (let i = 1; i < p.length; i++) c.add(new THREE.LineCurve3(p[i - 1], p[i])); return c; })() : new THREE.CatmullRomCurve3(p);
    const len = curve.getLength(); this.raw(new THREE.TubeGeometry(curve as THREE.Curve<THREE.Vector3>, Math.max(p.length - 1, Math.min(60, Math.round(len / (this.q === 'low' ? 1 : 0.4)))), r, this.q === 'low' ? 5 : (o.sides ?? 7)), 0, 0, 0, color, o);
  }
  /** A flat outline [x, y] pushed out along z by `depth`. Good for signs, arches, wings. */
  extrude(points: [number, number][], depth: number, x: number, y: number, z: number, color: string, o: Look = {}): void {
    const s = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))); this.raw(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }), x, y, z, color, o);
  }
  /** An outline [radius, y] turned around the vertical axis. */
  lathe(points: [number, number][], x: number, y: number, z: number, color: string, o: Look & { sides?: number } = {}): void { this.raw(new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), Math.max(6, Math.round((o.sides ?? 20) * (this.q === 'low' ? 0.6 : 1)))), x, y, z, color, o); }
  /** Any Three.js geometry, merged into the set. */
  geo(g: THREE.BufferGeometry, x: number, y: number, z: number, color: string, o: Look = {}): void { this.raw(g, x, y, z, color, o); }
  /** Uneven ground such as snow, rocks, sea or rubble. `height(x, z)` gives the height. */
  terrain(x0: number, z0: number, x1: number, z1: number, step: number, height: (x: number, z: number) => number, color: string, o: Look & { shade?: (x: number, z: number, h: number) => string } = {}): void {
    const st = this.q === 'low' ? step * 1.8 : step, nx = Math.max(1, Math.round((x1 - x0) / st)), nz = Math.max(1, Math.round((z1 - z0) / st));
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position; const cols = o.shade ? new Uint8Array(p.count * 3) : null, c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const h = height(p.getX(i), p.getZ(i)); p.setY(i, h); if (cols) { c.set(o.shade!(p.getX(i), p.getZ(i), h)).convertLinearToSRGB(); cols.set([c.r * 255, c.g * 255, c.b * 255], i * 3); } }
    g.computeVertexNormals(); this.raw(g, 0, 0, 0, color, o, undefined, cols);
  }
  /** A pane of glass: a thin see-through box with reflections. */
  glass(x: number, y: number, z: number, w: number, h: number, d: number, color = '#9fb4c4', o: Look & { opacity?: number } = {}): void {
    this.raw(gridBox(w, h, d, 3, ''), x, y + h / 2, z, color, { finish: 'gloss', ...o, glow: o.opacity ?? 0.14 }, this.cur ? this.cur.glass : this.glassy); this.block(x, y, z, w, h, d, { ...o, occlude: o.occlude ?? false }, o.solid ?? true);
  }
  /**
   * Something flat drawn with 2D canvas code: signs, posters, stains, screens, labels. Centre at x, y, z, facing +z, turned by rotY.
   * px = pixels per metre (60 to 300). `glow` makes it a lit sign.
   */
  paint(x: number, y: number, z: number, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, o: Look & { px?: number } = {}): void {
    const px = o.px ?? 140, pw = Math.min(1000, Math.max(8, Math.round(w * px))), ph = Math.min(1000, Math.max(8, Math.round(h * px))), S = this.atlasScale, W = 2048;
    if (this.ax + pw + 2 > W) { this.ax = 2; this.ay += this.ah + 4; this.ah = 0; }
    if (this.ay + ph + 2 > W) { console.warn(`paint atlas is full in this set (${pw}x${ph})`); return; }
    const c = this.actx; c.save(); c.scale(S, S); c.translate(this.ax, this.ay); c.beginPath(); c.rect(0, 0, pw, ph); c.clip(); draw(c, pw, ph); c.restore();
    const u0 = this.ax / W, u1 = (this.ax + pw) / W, v1 = 1 - this.ay / W, v0 = 1 - (this.ay + ph) / W;
    this.ax += pw + 4; this.ah = Math.max(this.ah, ph);
    const g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.min(8, Math.round(w / this.cell))), Math.max(1, Math.min(8, Math.round(h / this.cell)))); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    this.raw(g, x, y, z, '#ffffff', { finish: 'satin', ...o }, this.cur ? this.cur.paint : this.painted);
  }
  /** Simple text sign. */
  sign(text: string, x: number, y: number, z: number, w: number, h: number, o: Look & { bg?: string | null; fg?: string; font?: string; px?: number; align?: 'left' | 'center' } = {}): void {
    this.paint(x, y, z, w, h, (c, W, H) => { if (o.bg !== null) { c.fillStyle = o.bg ?? '#1c2229'; c.fillRect(0, 0, W, H); } c.fillStyle = o.fg ?? '#f0e6c8'; const lines = text.split('\n'); let fs = (H * 0.66) / lines.length; c.font = `${o.font ?? '600'} ${fs}px "Saira Extra Condensed", "Arial Narrow", sans-serif`; const mw = Math.max(...lines.map((l) => c.measureText(l).width)); if (mw > W * 0.9) { fs *= (W * 0.9) / mw; c.font = `${o.font ?? '600'} ${fs}px "Saira Extra Condensed", "Arial Narrow", sans-serif`; } c.textBaseline = 'middle'; c.textAlign = o.align ?? 'center'; lines.forEach((l, i) => c.fillText(l, o.align === 'left' ? W * 0.05 : W / 2, (H * (i + 0.5)) / lines.length + fs * 0.05)); }, o);
  }
  /** A live screen that redraws a few times per second. Use for TVs, radar, boards. */
  screen(x: number, y: number, z: number, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number, t: number, mood: string) => void, o: { rotY?: number; rotX?: number; fps?: number; px?: number; power?: number; ch?: Channel } = {}): void {
    const cv = document.createElement('canvas'), px = (o.px ?? 220) * this.atlasScale; cv.width = Math.round(w * px); cv.height = Math.round(h * px);
    const c = cv.getContext('2d')!, tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const m = new THREE.MeshBasicMaterial({ map: tex, fog: true }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.applyMatrix4(this.M.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rotX ?? 0, o.rotY ?? 0, 0, 'YXZ')), new THREE.Vector3(1, 1, 1))));
    let inView = true; mesh.onBeforeRender = () => { inView = true; }; // a screen nobody looks at is not painted again
    this.add(mesh); let last = -1, md = this.mood; const ch = CHANNELS.indexOf(o.ch ?? 'main'), fps = o.fps ?? 6;
    this.moodHooks.push((k) => { md = k; last = -1; });
    this.updates.push((_d, t) => { m.color.setScalar((o.power ?? 1.3) * (o.ch ? Math.min(1, this.u.uChE.value[ch]) : 1)); if (last < 0 || (inView && t - last > 1 / fps)) { last = t; inView = false; c.save(); draw(c, cv.width, cv.height, t, md); c.restore(); tex.needsUpdate = true; } });
  }

  // ---- light
  light(o: LightOpts): void {
    const ch = CHANNELS.indexOf(o.ch ?? 'main'), c = col(o.color).clone(), a = this.world(...o.at), parts = o.to ? 3 : 1;
    const b = o.to ? this.world(...o.to) : a, aim = o.aim ? this.world(...o.aim) : null;
    for (let i = 0; i < parts; i++) { const p = a.clone().lerp(b, parts === 1 ? 0 : (i + 0.5) / parts); this.lights.push({ p, d: aim ? aim.clone().sub(p).normalize() : null, cos: Math.cos(o.angle ?? 0.7), col: c, power: o.power / parts, range: o.range, ch, shadow: o.shadow ?? true, infinite: false }); }
    if (o.halo) this.halos.push({ p: a.clone().lerp(b, 0.5), col: c, size: o.halo, ch });
  }
  /** Parallel light from far away, for example daylight. `dir` is the direction the light travels. */
  sun(dir: V3, color: string, power: number, ch: Channel = 'sun'): void { this.lights.push({ p: new THREE.Vector3(), d: new THREE.Vector3(...dir).normalize(), cos: 0, col: col(color).clone(), power, range: 1e6, ch: CHANNELS.indexOf(ch), shadow: true, infinite: true }); }
  /** The one real-time light that gives people moving shadows. Aim it at the area where the drama happens. Strength is set by `key` in each mood. */
  key(from: V3, to: V3, color: string, power = 1, angle = 0.6): void { const a = this.world(...from), b = this.world(...to); this.keyLight = { from: a, to: b, color: col(color).clone(), power, angle, range: a.distanceTo(b) * 2.2 }; }
  halo(x: number, y: number, z: number, size: number, color: string, ch: Channel = 'main'): void { this.halos.push({ p: this.world(x, y, z), col: col(color).clone(), size, ch: CHANNELS.indexOf(ch) }); }
  /** A visible beam: starts w by d metres wide at from, runs to `to`, and widens by `spread`. */
  shaft(from: V3, to: V3, w: number, d: number, color: string, power = 0.25, ch: Channel = 'main', spread = 1.3): void {
    const a = this.world(...from), b = this.world(...to), dir = b.clone().sub(a), len = dir.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
    this.shafts.push({ m: new THREE.Matrix4().compose(a, q, new THREE.Vector3(1, 1, 1)), w, d, len, spread, col: col(color).clone(), power, ch: CHANNELS.indexOf(ch) });
  }

  // ---- gameplay data
  /** A place where a character stands. `look` is the point on the floor they face. seat = seat height if they sit here. */
  mark(name: string, pos: V3, look: [number, number], seat = 0): void { const p = this.world(...pos), l = this.world(look[0], 0, look[1]); this.marks[name] = { pos: p, yaw: Math.atan2(l.x - p.x, l.z - p.z), seat: seat === 0.45 ? 0.46 : seat }; }
  view(name: string, eye: V3, at: V3, fov = 45): void { this.views[name] = { eye: this.world(...eye), at: this.world(...at), fov }; }
  /** Something the player can use. `pos` is the thing itself, `stand` where to stand (floor). */
  spot(name: string, pos: V3, stand?: [number, number], radius = 2.1): void { this.spots[name] = { pos: this.world(...pos), stand: stand ? this.world(stand[0], 0, stand[1]) : null, radius }; }
  /** Floor the player may walk on. Several rectangles are joined together. */
  walk(x0: number, z0: number, x1: number, z1: number): void { const a = this.world(x0, 0, z0), b = this.world(x1, 0, z1); this.walkable.push({ x0: Math.min(a.x, b.x), z0: Math.min(a.z, b.z), x1: Math.max(a.x, b.x), z1: Math.max(a.z, b.z) }); }
  /** Deadly daylight on the floor during a `sunrun`. */
  sunZone(z: SunZone): void { this.sunZones.push(z); }
  /** A guard route during `sneak`. */
  patrol(p: Patrol): void { this.patrols.push(p); }
  /** Background people. pose: sit, stand, sleep, cower, queue. */
  extra(kind: 'passenger' | 'worker' | 'guard' | 'survivor' | 'staff', x: number, z: number, yaw: number, pose: string, y = 0): void { const p = this.world(x, y, z), e = new THREE.Euler().setFromRotationMatrix(this.M, 'YXZ'); this.people.push({ kind, at: [p.x, p.y, p.z], yaw: yaw + e.y, pose, seed: Math.floor(this.rand(0, 1e6)) }); }
  probe(x: number, y: number, z: number): void { this.probeAt.copy(this.world(x, y, z)); }

  // ---- moving parts
  /** Builds a separate group that can move (a door, the aircraft). Animate it in `each`. */
  mover(fn: () => void, pivot: V3 = [0, 0, 0]): THREE.Group {
    const group = new THREE.Group(); const m = this.M.clone().multiply(new THREE.Matrix4().makeTranslation(...pivot)); m.decompose(group.position, group.quaternion, group.scale);
    const part: MovePart = { group, batch: new Batch(), paint: new Batch(), glass: new Batch() }; this.movers.push(part);
    const keep = this.M.clone(), prev = this.cur; this.cur = part; this.M.identity(); fn(); this.M.copy(keep); this.cur = prev; return group;
  }
  /** Runs every frame. */
  each(fn: (dt: number, t: number, camera: THREE.Camera) => void): void { this.updates.push(fn); }
  onMood(fn: (mood: string) => void): void { this.moodHooks.push(fn); }
  /** Adds an ordinary Three.js object. Costs one draw call each, so use it only for special things. */
  add(o: THREE.Object3D): void { if (this.cur) this.cur.group.add(o); else this.extras.push(o); }

  private raw(g: THREE.BufferGeometry, x: number, y: number, z: number, color: string, o: Look, batch?: Batch, colors?: Uint8Array | null): void {
    if (o.rotX || o.rotY || o.rotZ) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rotX ?? 0, o.rotY ?? 0, o.rotZ ?? 0, 'YXZ')));
    g.translate(x, y, z); g.applyMatrix4(this.M); if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count, c = new THREE.Color(color).convertLinearToSRGB(), cols = new Uint8Array(n * 4), mats = new Uint8Array(n * 4), gr = o.grain ?? 'none', [ro, me] = FINISH[o.finish ?? 'matte'];
    const sc = Math.max(1, Math.min(255, Math.round((o.scale ?? GRAIN_SCALE[gr]) * 32))), layer = GRAINS.indexOf(gr), glow = Math.round(Math.sqrt(Math.min(1, o.glow ?? 0)) * 255);
    for (let i = 0; i < n; i++) { cols[i * 4] = colors ? colors[i * 3] : c.r * 255; cols[i * 4 + 1] = colors ? colors[i * 3 + 1] : c.g * 255; cols[i * 4 + 2] = colors ? colors[i * 3 + 2] : c.b * 255; cols[i * 4 + 3] = glow; mats[i * 4] = layer; mats[i * 4 + 1] = sc; mats[i * 4 + 2] = ro * 255; mats[i * 4 + 3] = me * 255; }
    const idx = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i);
    (batch ?? (this.cur ? this.cur.batch : this.root)).add({ pos: g.attributes.position.array as Float32Array, nor: g.attributes.normal.array as Float32Array, col: cols, mat: mats, em: CHANNELS.indexOf(o.ch ?? 'main'), uv: g.attributes.uv?.array as Float32Array, idx }); g.dispose();
  }

  // ------------------------------------------------------------------ lighting
  private merge(b: Batch, withUv: boolean, offset?: THREE.Matrix4): THREE.BufferGeometry | null {
    if (!b.verts) return null;
    const n = b.verts, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Uint8Array(n * 4), mt = new Uint8Array(n * 4), uv = withUv ? new Float32Array(n * 2) : null, em = new Uint8Array(n); let v = 0; const idx: number[] = [];
    for (const c of b.chunks) { const k = c.pos.length / 3; pos.set(c.pos, v * 3); nor.set(c.nor, v * 3); cl.set(c.col, v * 4); mt.set(c.mat, v * 4); if (uv && c.uv) uv.set(c.uv, v * 2); em.fill(c.em, v, v + k); for (const i of c.idx) idx.push(i + v); v += k; }
    const G = this.bake(pos, nor, em, offset), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(cl, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(mt, 4, true)); G.forEach((a, i) => g.setAttribute(`aG${i}`, new THREE.BufferAttribute(a, 4, true))); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere(); return g;
  }
  private bake(pos: Float32Array, nor: Float32Array, em: Uint8Array, offset?: THREE.Matrix4): Uint8Array[] {
    const n = pos.length / 3, acc = new Float32Array(n * 12), ao = new Float32Array(n).fill(1), O = this.occ(), p = new THREE.Vector3(), nn = new THREE.Vector3(), rot = offset ? new THREE.Matrix3().setFromMatrix4(offset) : null;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p.fromArray(pos, i * 3); nn.fromArray(nor, i * 3); if (offset) { p.applyMatrix4(offset); nn.applyMatrix3(rot!).normalize(); } p.toArray(P, i * 3); nn.toArray(N, i * 3); }
    for (const l of this.lights) {
      const near = l.infinite ? O : O.filter((b) => sphereHits(b, l.p, l.range)), r2 = l.range * l.range;
      for (let i = 0; i < n; i++) {
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2];
        let dx: number, dy: number, dz: number, I: number;
        if (l.infinite) { dx = -l.d!.x * 90; dy = -l.d!.y * 90; dz = -l.d!.z * 90; I = l.power * Math.max(0, (nx * dx + ny * dy + nz * dz) / 90); if (I < 0.004) continue; }
        else {
          dx = l.p.x - x; dy = l.p.y - y; dz = l.p.z - z; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue;
          const d = Math.sqrt(d2) + 1e-4, nl = (nx * dx + ny * dy + nz * dz) / d; if (nl < -0.15) continue;
          const w = 1 - (d2 * d2) / (r2 * r2); I = (l.power / (d2 + 0.6)) * w * w * Math.max(0, nl * 0.87 + 0.13);
          if (l.d) { const c = -(l.d.x * dx + l.d.y * dy + l.d.z * dz) / d; I *= smooth(l.cos - 0.12, l.cos + 0.1, c); }
          if (I < 0.003) continue;
        }
        if (l.shadow && blocked(near, x + nx * 0.05, y + ny * 0.05, z + nz * 0.05, dx, dy, dz)) I *= 0.04;
        const k = i * 12 + l.ch * 3; acc[k] += I * l.col.r; acc[k + 1] += I * l.col.g; acc[k + 2] += I * l.col.b;
      }
    }
    // Ambient occlusion: how much of the room can this point see within a metre?
    const dirs = AO_DIRS.slice(0, this.q === 'low' ? 5 : 9), R = 1.3;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; const close: THREE.Box3[] = [];
      for (const b of O) if (x > b.min.x - R && x < b.max.x + R && y > b.min.y - R && y < b.max.y + R && z > b.min.z - R && z < b.max.z + R) close.push(b);
      if (!close.length) continue;
      nn.fromArray(N, i * 3); let hit = 0, tot = 0;
      for (const d of dirs) { const c = d.x * nn.x + d.y * nn.y + d.z * nn.z; const s = c < 0 ? -1 : 1, w = Math.abs(c) + 0.1; tot += w; if (blocked(close, x + nn.x * 0.04, y + nn.y * 0.04, z + nn.z * 0.04, d.x * s * R, d.y * s * R, d.z * s * R)) hit += w; }
      ao[i] = 1 - 0.75 * (hit / tot);
    }
    const out = [0, 1, 2, 3].map(() => new Uint8Array(n * 4));
    for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { for (let k = 0; k < 3; k++) out[c][i * 4 + k] = Math.min(255, Math.sqrt((acc[i * 12 + c * 3 + k] * (0.55 + 0.45 * ao[i])) / 8) * 255); out[c][i * 4 + 3] = c === 0 ? ao[i] * 255 : c === 1 ? em[i] : 255; }
    return out;
  }
  private occ(): THREE.Box3[] { return this.occluders; }

  // ------------------------------------------------------------------ finish
  finish(): { root: THREE.Group; setMats: THREE.Material[]; staticVerts: number } {
    const root = new THREE.Group(), q = this.q, std = q !== 'low';
    const mk = (paint: boolean) => { const m = std ? new THREE.MeshStandardMaterial() : new THREE.MeshLambertMaterial(); patchStatic(m, this.u, { bump: q === 'high', paint, standard: std }); return m; };
    const solid = mk(false), paint = mk(true), glass = std ? new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false }) : new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false });
    const tex = new THREE.CanvasTexture(this.atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = q === 'low' ? 2 : 8;
    paint.map = tex; paint.transparent = true; paint.depthWrite = false; paint.polygonOffset = true; paint.polygonOffsetFactor = -2; paint.polygonOffsetUnits = -2; paint.side = THREE.FrontSide;
    patchStatic(glass, this.u, { bump: false, paint: true, standard: std });
    { const prev = glass.onBeforeCompile; glass.onBeforeCompile = (s, r) => { prev.call(glass, s, r); s.vertexShader = s.vertexShader.replace(/vEm = [^;]+;/, 'vEm = aCol.a * aCol.a;'); s.fragmentShader = s.fragmentShader.replace('totalEmissiveRadiance += emis;', 'diffuseColor.a = vEm;').replace('#include <opaque_fragment>', `float fre = pow(1. - abs(dot(normal, normalize(vViewPosition))), 4.); diffuseColor.a = clamp(vEm * .7 + fre * .3 + dot(reflectedLight.indirectSpecular + reflectedLight.directSpecular, vec3(.4)), 0., .85);\n#include <opaque_fragment>`); }; glass.customProgramCacheKey = () => `glass-${std}`; }
    const mesh = (b: Batch, m: THREE.Material, uv: boolean, parent: THREE.Object3D, off?: THREE.Matrix4, order = 0) => { const all = this.merge(b, uv, off); if (!all) return; for (const g of m === solid ? blocks(all, q === 'low' ? 7000 : 5000) : [all]) { const o = new THREE.Mesh(g, m); o.receiveShadow = std && m !== glass; o.castShadow = std && m === solid; o.renderOrder = order; parent.add(o); } };
    mesh(this.root, solid, false, root); mesh(this.painted, paint, true, root, undefined, 1); mesh(this.glassy, glass, false, root, undefined, 3);
    for (const p of this.movers) { p.group.updateMatrix(); const off = p.group.matrix.clone(); mesh(p.batch, solid, false, p.group, off); mesh(p.paint, paint, true, p.group, off, 1); mesh(p.glass, glass, false, p.group, off, 3); if (!p.group.parent) root.add(p.group); }
    for (const e of this.extras) if (!e.parent) root.add(e);
    this.glows(root);
    return { root, setMats: [solid, paint, glass], staticVerts: this.root.verts + this.painted.verts };
  }
  private glows(root: THREE.Group): void {
    if (this.halos.length) {
      const g = new THREE.BufferGeometry(), n = this.halos.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n * 2);
      this.halos.forEach((h, i) => { h.p.toArray(p, i * 3); h.col.toArray(c, i * 3); s[i * 2] = h.size; s[i * 2 + 1] = h.ch; });
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 2));
      const m = new THREE.ShaderMaterial({ uniforms: { uChE: this.u.uChE, uH: haloHeight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'attribute vec3 aC; attribute vec2 aS; uniform float uChE[4]; uniform float uH; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); float e = uChE[int(aS.y+.5)]; vC = aC * min(e,1.6) * smoothstep(.3,1.6,-mv.z); mv.z += .12; gl_Position = projectionMatrix * mv; gl_PointSize = min(420., aS.x * uH * projectionMatrix[1][1] / max(.2,-mv.z)); }',
        fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = pow(max(0.,1.-d),2.6)*.5 + pow(max(0.,1.-d*2.6),2.)*.6; gl_FragColor = vec4(vC*a,1.); #include <tonemapping_fragment>\n#include <colorspace_fragment>\n }'.replace('#include <tonemapping_fragment>', '\n#include <tonemapping_fragment>') });
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; root.add(pts);
    }
    if (this.shafts.length) {
      const pos: number[] = [], a: number[] = [], c: number[] = [], ch: number[] = [], idx: number[] = [], v = new THREE.Vector3();
      for (const s of this.shafts) for (const planes = this.q === 'low' ? 2 : 4, i0 = { i: 0 }; i0.i < planes; i0.i++) {
        const ang = (i0.i / planes) * Math.PI, cx = Math.cos(ang), cz = Math.sin(ang), base = pos.length / 3, rad = (k: number) => [cx * s.w * 0.5 * k, cz * s.d * 0.5 * k] as const;
        for (const [row, k, al] of [[0, 1, 1], [1, 1 + (s.spread - 1) * 0.5, 0.55], [2, s.spread, 0]] as const) for (const side of [-1, 0, 1]) { const [rx, rz] = rad(k); v.set(rx * side, (-s.len * row) / 2, rz * side).applyMatrix4(s.m); pos.push(v.x, v.y, v.z); a.push(side === 0 ? al * s.power * (2 / planes) : 0); c.push(s.col.r, s.col.g, s.col.b); ch.push(s.ch); }
        for (const r of [0, 3]) for (const q of [0, 1]) idx.push(base + r + q, base + r + q + 1, base + r + q + 3, base + r + q + 1, base + r + q + 4, base + r + q + 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 1)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(ch, 1)); g.setIndex(idx);
      const m = new THREE.ShaderMaterial({ uniforms: { uCh: this.u.uCh }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: 'attribute float aA, aH; attribute vec3 aC; uniform vec3 uCh[4]; varying vec4 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vC = vec4(aC * min(uCh[int(aH+.5)], vec3(2.)), aA * smoothstep(.2,2.5,-mv.z)); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'varying vec4 vC; void main(){ gl_FragColor = vec4(vC.rgb * vC.a, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; root.add(o);
    }
  }

  /** Light arriving at a point, for characters. */
  sample(p: THREE.Vector3, L: ActorLight, chs: THREE.Color[]): void {
    const amb = L.u.uPAmb.value.copy(this.u.uSky.value), gnd = L.u.uPGnd.value.copy(this.u.uGround.value); let i0 = 0, i1 = 0, k0: LightData | null = null, k1: LightData | null = null; const list: { l: LightData; I: number }[] = [];
    for (const l of this.lights) {
      const c = chs[l.ch], lum = Math.max(c.r, c.g, c.b); if (lum < 0.01) continue; let I: number, dx: number, dy: number, dz: number;
      if (l.infinite) { dx = -l.d!.x * 90; dy = -l.d!.y * 90; dz = -l.d!.z * 90; I = l.power; }
      else { dx = l.p.x - p.x; dy = l.p.y - p.y; dz = l.p.z - p.z; const d2 = dx * dx + dy * dy + dz * dz, r2 = l.range * l.range; if (d2 > r2) continue; const w = 1 - (d2 * d2) / (r2 * r2); I = (l.power / (d2 + 0.6)) * w * w; if (l.d) I *= smooth(l.cos - 0.12, l.cos + 0.1, -(l.d.x * dx + l.d.y * dy + l.d.z * dz) / Math.sqrt(d2)); }
      if (I * lum < 0.01) continue; if (l.shadow && blocked(this.occluders, p.x, p.y, p.z, dx, dy, dz)) I *= 0.06;
      list.push({ l, I }); const s = I * lum; if (s > i0) { i1 = i0; k1 = k0; i0 = s; k0 = l; } else if (s > i1) { i1 = s; k1 = l; }
    }
    [k0, k1].forEach((k, i) => { const e = k && list.find((x) => x.l === k); if (!k || !e) { L.u.uPCol.value[i].setRGB(0, 0, 0); return; } const c = chs[k.ch]; L.u.uPCol.value[i].setRGB(k.col.r * c.r, k.col.g * c.g, k.col.b * c.b).multiplyScalar(Math.min(2.2, e.I * 0.95)); if (k.infinite) L.u.uPDir.value[i].copy(k.d!).negate(); else L.u.uPDir.value[i].copy(k.p).sub(p).normalize(); });
    const rim = L.u.uPRim.value.setRGB(0, 0, 0);
    for (const e of list) if (e.l !== k0 && e.l !== k1) { const c = chs[e.l.ch], f = Math.min(1.5, e.I) * 0.34; amb.r += e.l.col.r * c.r * f; amb.g += e.l.col.g * c.g * f; amb.b += e.l.col.b * c.b * f; }
    gnd.lerp(amb, 0.25); rim.copy(amb).multiplyScalar(0.8).add(L.u.uPCol.value[1]).multiplyScalar(0.7);
  }
}
export const haloHeight = { value: 720 };

// ------------------------------------------------------------------ maths
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const AO_DIRS = [[0.3, 0.9, 0.2], [-0.8, 0.5, 0.3], [0.8, 0.45, -0.3], [0.2, 0.4, 0.9], [-0.3, 0.45, -0.85], [0.95, 0.1, 0.3], [-0.95, 0.12, -0.25], [0.3, 0.1, -0.95], [-0.25, 0.1, 0.95]].map((d) => new THREE.Vector3(...(d as V3)).normalize());
function sphereHits(b: THREE.Box3, c: THREE.Vector3, r: number): boolean { const x = Math.max(b.min.x, Math.min(c.x, b.max.x)) - c.x, y = Math.max(b.min.y, Math.min(c.y, b.max.y)) - c.y, z = Math.max(b.min.z, Math.min(c.z, b.max.z)) - c.z; return x * x + y * y + z * z < r * r; }
/** Does anything solid stand between the point and point + (dx, dy, dz)? */
export function blocked(boxes: THREE.Box3[], ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): boolean {
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i], a0 = (b.min.x - ox) * ix, a1 = (b.max.x - ox) * ix, b0 = (b.min.y - oy) * iy, b1 = (b.max.y - oy) * iy, c0 = (b.min.z - oz) * iz, c1 = (b.max.z - oz) * iz;
    const near = Math.max(Math.min(a0, a1), Math.min(b0, b1), Math.min(c0, c1)), far = Math.min(Math.max(a0, a1), Math.max(b0, b1), Math.max(c0, c1));
    if (near < far && near > 0.001 && near < 0.985) return true;
  }
  return false;
}
/** Distance along a ray to the first solid thing, 0..1, or 1. */
export function rayHit(boxes: THREE.Box3[], o: THREE.Vector3, d: THREE.Vector3): number {
  let best = 1; const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
  for (const b of boxes) { const a0 = (b.min.x - o.x) * ix, a1 = (b.max.x - o.x) * ix, b0 = (b.min.y - o.y) * iy, b1 = (b.max.y - o.y) * iy, c0 = (b.min.z - o.z) * iz, c1 = (b.max.z - o.z) * iz, n = Math.max(Math.min(a0, a1), Math.min(b0, b1), Math.min(c0, c1)), f = Math.min(Math.max(a0, a1), Math.max(b0, b1), Math.max(c0, c1)); if (n < f && n > 0.0001 && n < best) best = n; }
  return best;
}
/** A box whose big faces are divided, so baked light has somewhere to land. */
function gridBox(w: number, h: number, d: number, cell: number, skip: string): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], seg = (l: number) => Math.max(1, Math.min(48, Math.round(l / cell)));
  const face = (n: V3, u: V3, v: V3, ul: number, vl: number, off: number) => { const su = ul < 0.8 ? 1 : seg(ul), sv = vl < 0.8 ? 1 : seg(vl), base = pos.length / 3; for (let j = 0; j <= sv; j++) for (let i = 0; i <= su; i++) { const a = (i / su - 0.5) * ul, b = (j / sv - 0.5) * vl; pos.push(n[0] * off + u[0] * a + v[0] * b, n[1] * off + u[1] * a + v[1] * b, n[2] * off + u[2] * a + v[2] * b); nor.push(...n); } for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) { const p = base + j * (su + 1) + i; idx.push(p, p + 1, p + su + 1, p + 1, p + su + 2, p + su + 1); } };
  face([0, 0, 1], [1, 0, 0], [0, 1, 0], w, h, d / 2); face([0, 0, -1], [-1, 0, 0], [0, 1, 0], w, h, d / 2); face([1, 0, 0], [0, 0, -1], [0, 1, 0], d, h, w / 2); face([-1, 0, 0], [0, 0, 1], [0, 1, 0], d, h, w / 2);
  if (!skip.includes('t')) face([0, 1, 0], [1, 0, 0], [0, 0, -1], w, d, h / 2); if (!skip.includes('b')) face([0, -1, 0], [1, 0, 0], [0, 0, 1], w, d, h / 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
/** A box with softened edges that catch the light. */
function bevelBox(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), H = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = [v.x, v.y, v.z].map((x, k) => (Math.abs(Math.abs(x) - H[k]) < 1e-4 ? Math.sign(x) * H[k] : Math.sign(x) * (H[k] - r))); v.set(a[0], a[1], a[2]); c.set(Math.max(-H[0] + r, Math.min(H[0] - r, a[0])), Math.max(-H[1] + r, Math.min(H[1] - r, a[1])), Math.max(-H[2] + r, Math.min(H[2] - r, a[2]))); const e = v.clone().sub(c); const l = e.length(); if (l > 1e-5) { e.divideScalar(l); v.copy(c).addScaledVector(e, r); n.setXYZ(i, e.x, e.y, e.z); } p.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
