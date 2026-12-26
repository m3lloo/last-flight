// Things that stand outdoors: floodlights, vehicles, fences, wire, towers, boats, the sea, light beams and wet ground.
// Vehicles and buildings are built around the origin, front toward +z. Place them with `b.at`.
import * as THREE from 'three';
import { CHANNELS, type Channel, type Look, type SetBuilder, type V3 } from '../kit';

const PI = Math.PI, HALF = PI / 2;
export const STEEL = '#737a80', IRON = '#2b3035', RUBBER = '#141518', PANE = '#0d141b', YELLOW = '#c8962c', OLIVE = '#454a38', WHITE = '#c9ccca', RED = '#8c2f27';
const m: Look = { finish: 'metal', solid: false }, s: Look = { finish: 'satin', solid: false }, g: Look = { finish: 'gloss', solid: false };

// ------------------------------------------------------------------ shader helpers
const FOG_V = '\n#include <fog_pars_vertex>\n', FOG_F = '\n#include <fog_pars_fragment>\n', OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** Uniforms with fog that follows the scene. Shared values keep their identity. */
const fogged = (u: Record<string, THREE.IUniform>): Record<string, THREE.IUniform> => Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), u);
const NOISE = 'float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x), mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x), f.y); }';

/** Lets a mood move the one real shadow light. On Low there is no such light and `fn` never runs. */
export function withKey(b: SetBuilder, fn: (l: THREE.SpotLight, mood: string) => void): void {
  const hook = new THREE.Object3D(); let light: THREE.SpotLight | undefined; b.add(hook);
  b.onMood((k) => { if (!light) { let r: THREE.Object3D = hook; while (r.parent) r = r.parent; light = r.children.find((c) => (c as THREE.SpotLight).isSpotLight) as THREE.SpotLight | undefined; } if (light) fn(light, k); });
}

export interface WetLamp { at: V3; color: string; /** width of the glow in metres */ size: number; ch?: Channel; power?: number; /** height of the wet surface, default 0 */ y?: number }
/** Long reflections of lamps on wet ground or water. They move with the camera, as real ones do. One draw call. `k` = strength per mood. */
export function wet(b: SetBuilder, lamps: WetLamp[], k: Record<string, number>, patchy = 0.75): void {
  const geo = new THREE.InstancedBufferGeometry(), P: number[] = [], C: number[] = [], S: number[] = [];
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 0.5, 0, 1, 0.5, 0, -1, 1, 0, 1, 1, 0], 3)); geo.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]);
  for (const l of lamps) { const p = b.world(...l.at), c = new THREE.Color(l.color).multiplyScalar(l.power ?? 1); P.push(p.x, p.y, p.z, l.y ?? 0); C.push(c.r, c.g, c.b); S.push(l.size, CHANNELS.indexOf(l.ch ?? 'main')); }
  geo.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); geo.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3)); geo.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(S), 2)); geo.instanceCount = lamps.length;
  const uK = { value: 0 }, mat = new THREE.ShaderMaterial({ fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: fogged({ uCh: b.u.uCh, uK, uW: { value: patchy } }),
    vertexShader: `attribute vec4 aP; attribute vec3 aC; attribute vec2 aS; uniform vec3 uCh[4]; varying vec2 vU, vG; varying vec3 vC; ${FOG_V}
void main(){ vec3 c = cameraPosition; float hc = max(.05, c.y-aP.w), hl = max(.02, aP.y-aP.w), L = max(.5, distance(aP.xz, c.xz)); vec2 d = (aP.xz-c.xz)/L; float r = L*hc/(hc+hl), t0 = r*.34, t1 = min(L, r*2.3), t = position.y < .25 ? t0 : position.y < .75 ? r : t1;
float w = aS.x*(.24 + .5*t/L) + t*.012; vec2 g = c.xz + d*t + vec2(-d.y,d.x)*position.x*w; vU = vec2(position.x, position.y*2.-1.); vG = g; vC = aC*uCh[int(aS.y+.5)]*pow(1.-hc/sqrt(hc*hc+r*r), 1.5)*min(1., 9./(5.+L*.07));
vec4 mvPosition = viewMatrix*vec4(g.x, aP.w+.012+t*.0004, g.y, 1.); gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float uK, uW; varying vec2 vU, vG; varying vec3 vC; ${FOG_F} ${NOISE}
void main(){ float x = 1.-abs(vU.x), y = 1.-abs(vU.y), n = vn(vG*.55)*.6+vn(vG*1.7+7.)*.28+vn(vG*vec2(9.,9.))*.12; float a = x*x*(3.-2.*x)*y*y*mix(1., smoothstep(.34,.66,n), uW);
#ifdef USE_FOG
a *= 1.-smoothstep(fogNear, fogFar*1.3, vFogDepth);
#endif
gl_FragColor = vec4(vC*a*uK, 1.);${OUT}}` });
  const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; o.renderOrder = 4; b.add(o); b.onMood((mood) => { uK.value = k[mood] ?? 0; o.visible = uK.value > 0.01; });
}

/** A visible beam from the origin along +z, for searchlights and lighthouses. Call it inside a `b.mover`. */
export function beam(b: SetBuilder, len: number, r0: number, r1: number, color: string, ch: Channel, power: number): void {
  const geo = new THREE.CylinderGeometry(r1, r0, len, b.q === 'low' ? 14 : 28, 8, true).rotateX(HALF).translate(0, 0, len / 2), c = new THREE.Color(color).multiplyScalar(power);
  const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uCh: b.u.uCh, uC: { value: c }, uL: { value: len }, uI: { value: CHANNELS.indexOf(ch) } },
    vertexShader: 'varying float vZ; varying vec3 vN, vV; uniform float uL; void main(){ vZ = position.z/uL; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalMatrix*normal; vV = -mv.xyz; gl_Position = projectionMatrix*mv; }',
    fragmentShader: `varying float vZ; varying vec3 vN, vV; uniform vec3 uCh[4]; uniform vec3 uC; uniform int uI; void main(){ vec3 V = normalize(vV); float f = abs(dot(normalize(vN), V)); float a = f*f*f*pow(1.-vZ, 1.7)*(.35+.65*smoothstep(.0,.03,vZ))*smoothstep(.4,5.,length(vV)); gl_FragColor = vec4(uC*uCh[uI]*a, 1.);${OUT}}` }));
  o.frustumCulled = false; o.renderOrder = 5; b.add(o);
}

/** Chain-link fabric between points, any number of runs in one draw call. */
export function chainlink(b: SetBuilder, runs: { a: [number, number]; b: [number, number]; y: number; h: number }[], color = '#8b949b', lit = 0.5): void {
  const p: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const r of runs) { const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), k = p.length / 3; for (const [e, y] of [[r.a, 0], [r.b, 0], [r.a, 1], [r.b, 1]] as const) { const w = b.world(e[0], r.y + y * r.h, e[1]); p.push(w.x, w.y, w.z); } uv.push(0, 0, L, 0, 0, r.h, L, r.h); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: fogged({ uC: { value: new THREE.Color(color) }, uCh: b.u.uCh, uSky: b.u.uSky, uLit: { value: lit } }),
    vertexShader: `varying vec2 vU; ${FOG_V} void main(){ vU = uv; vec4 mvPosition = viewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `varying vec2 vU; uniform vec3 uC, uSky, uCh[4]; uniform float uLit; ${FOG_F} void main(){ vec2 q = vec2(vU.x+vU.y, vU.x-vU.y)/.085, w = max(fwidth(q), vec2(1e-4)), d = abs(fract(q)-.5), e = smoothstep(w*.9+.045, vec2(.045)-w*.4, .5-d); float cov = mix(max(e.x,e.y), .17, smoothstep(.35,.9,max(w.x,w.y))); gl_FragColor = vec4(uC*(uSky*1.4+(uCh[0]+uCh[2]*.6)*uLit), cov*.85);${OUT}#include <fog_fragment>\n}` }));
  o.renderOrder = 2; b.add(o);
}

// ------------------------------------------------------------------ land
/** A ring of far hills or a tree line that closes the horizon. */
export function hills(b: SetBuilder, r: number, height: (a: number) => number, color: string, o: { from?: number; to?: number; y?: number; n?: number } = {}): void {
  const n = Math.round((o.n ?? 90) * (b.q === 'low' ? 0.6 : 1)), a0 = o.from ?? 0, a1 = o.to ?? PI * 2, p: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, x = Math.sin(a), z = Math.cos(a), h = height(a); p.push(x * r, o.y ?? -1, z * r, x * r * 1.04, h, z * r * 1.04); nor.push(-x, 0.3, -z, -x * 0.5, 0.85, -z * 0.5); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setIndex(idx); b.geo(q, 0, 0, 0, color, {});
}
/** Flat ground with its own grid, so lamps make round pools on it. */
export function ground(b: SetBuilder, x0: number, z0: number, x1: number, z1: number, step: number, color: string, o: Look & { y?: number; shade?: (x: number, z: number) => string } = {}): void {
  b.terrain(x0, z0, x1, z1, step, () => o.y ?? 0, color, { ...o, shade: o.shade });
}

// ------------------------------------------------------------------ small things
export function cone(b: SetBuilder, x: number, z: number, tip = false): void { b.at(x, tip ? 0.16 : 0, z, x * 7, () => { const r: Look = { ...s, rotX: tip ? HALF : 0 }; if (tip) { b.cyl(0, -0.27, 0, 0.13, 0.54, '#b8481e', { ...r, r2: 0.03, sides: 9 }); return; } b.box(0, 0, 0, 0.36, 0.035, 0.36, '#23262a', s); b.cyl(0, 0.03, 0, 0.13, 0.52, '#b8481e', { ...r, r2: 0.03, sides: 10 }); b.cyl(0, 0.24, 0, 0.088, 0.1, '#d9d6cc', { ...r, r2: 0.071, sides: 10, open: true }); }); }
export function drum(b: SetBuilder, x: number, z: number, color = '#3f5560', y = 0, lying = 0): void {
  if (lying) { b.cyl(x, y + 0.29 - 0.44, z, 0.29, 0.88, color, { ...m, grain: 'rust', rotZ: HALF, rotY: lying, sides: 14 }); return; }
  b.cyl(x, y, z, 0.29, 0.88, color, { finish: 'satin', grain: 'rust', sides: 14, solid: y < 0.1 }); for (const h of [0.02, 0.29, 0.58, 0.85]) b.cyl(x, y + h, z, 0.302, 0.025, color, { ...m, sides: 14 }); b.cyl(x + 0.14, y + 0.88, z, 0.04, 0.02, IRON, { ...m, sides: 6 });
}
export function crate(b: SetBuilder, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0, color = '#80684a', text = ''): void {
  b.at(x, y, z, yaw, () => { b.box(0, 0.02, 0, w, h - 0.02, d, color, { grain: 'wood', solid: y < 0.1 }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(sx * (w / 2 - 0.04), 0, sz * (d / 2 + 0.012), 0.08, h + 0.01, 0.03, '#66523a', { grain: 'wood', solid: false }); for (const sz of [-1, 1]) for (const yy of [0.03, h - 0.1]) b.box(0, yy, sz * (d / 2 + 0.013), w, 0.08, 0.03, '#66523a', { grain: 'wood', solid: false }); if (text) b.sign(text, 0, h * 0.5, d / 2 + 0.035, w * 0.7, h * 0.36, { bg: null, fg: '#1d1a16', px: 90 }); });
}
export function pallet(b: SetBuilder, x: number, y: number, z: number, yaw = 0): void { b.at(x, y, z, yaw, () => { for (let i = 0; i < 5; i++) b.box(-0.48 + i * 0.24, 0.1, 0, 0.13, 0.022, 1.2, '#86704f', { grain: 'wood', solid: false }); for (const z0 of [-0.5, 0, 0.5]) b.box(0, 0, z0, 1.1, 0.1, 0.09, '#6b583e', { grain: 'wood', solid: false }); }); }
export function suitcase(b: SetBuilder, x: number, y: number, z: number, yaw: number, color: string, flat = false, k = 1): void {
  b.at(x, y, z, yaw, () => { const h = 0.62 * k, w = 0.42 * k, d = 0.24 * k; if (flat) { b.box(0, 0, 0, w, d, h, color, { ...s, bevel: 0.04, grain: 'fabric' }); b.box(0, d * 0.45, h / 2, 0.16, 0.02, 0.03, IRON, s); return; } b.box(0, 0.04, 0, w, h, d, color, { ...s, bevel: 0.04, grain: 'fabric' }); b.box(0, 0.04 + h * 0.5, d / 2 + 0.004, w * 0.7, 0.012, 0.012, IRON, s); if (b.q !== 'low') { for (const q of [-1, 1]) { b.box(q * w * 0.26, h, -d * 0.2, 0.014, 0.3, 0.014, STEEL, m); b.cyl(q * w * 0.36, 0, -d * 0.3, 0.025, 0.04, RUBBER, s); } b.box(0, h + 0.28, -d * 0.2, w * 0.56, 0.025, 0.03, IRON, s); } }, 1);
}
export function jerry(b: SetBuilder, x: number, z: number, yaw = 0, color = OLIVE): void { b.at(x, 0, z, yaw, () => { b.box(0, 0, 0, 0.17, 0.42, 0.34, color, { ...s, bevel: 0.03 }); b.box(0, 0.44, 0.02, 0.05, 0.03, 0.2, color, s); b.cyl(0, 0.41, -0.12, 0.03, 0.05, IRON, { ...m, sides: 7 }); }); }
export function chock(b: SetBuilder, x: number, z: number): void { b.extrude([[-0.14, 0], [0.14, 0], [0.03, 0.17], [-0.03, 0.17]], 0.6, x, 0, z - 0.3, YELLOW, { ...s, grain: 'rust' }); }
export function sandbags(b: SetBuilder, x: number, z: number, yaw: number, n: number, rows: number, solid = true): void {
  b.at(x, 0, z, yaw, () => { const w = 0.52; for (let r = 0; r < rows; r++) for (let i = 0; i < n - (r % 2); i++) b.box((i - (n - 1) / 2 + (r % 2) * 0.5) * w, r * 0.15, b.rand(-0.02, 0.02), w * 1.02, 0.17, 0.32, b.pick(['#7a705a', '#6f6752', '#837860']), { grain: 'fabric', bevel: 0.07, rotY: b.rand(-0.06, 0.06), solid: false }); if (solid) { b.wall((-n * w) / 2, -0.2, (n * w) / 2, 0.2); } });
}
/** Concrete road barrier, 2 m long along x. */
export function jersey(b: SetBuilder, x: number, z: number, yaw = 0, stripe = false): void {
  b.at(x, 0, z, yaw, () => { b.extrude([[-0.3, 0], [0.3, 0], [0.3, 0.08], [0.17, 0.3], [0.1, 0.82], [-0.1, 0.82], [-0.17, 0.3], [-0.3, 0.08]], 2, -1, 0, 0, '#85878a', { rotY: HALF, grain: 'concrete' }); if (stripe) for (const k of [1, -1]) b.paint(0, 0.56, k * 0.142, 1.9, 0.26, (c, w, h) => { for (let i = -1; i < 9; i++) { c.fillStyle = i % 2 ? '#b03a28' : '#cfcac0'; c.beginPath(); c.moveTo((i * w) / 8, h); c.lineTo(((i + 1) * w) / 8, h); c.lineTo(((i + 1.6) * w) / 8, 0); c.lineTo(((i + 0.6) * w) / 8, 0); c.fill(); } }, { px: 50, rotX: -k * 0.13, rotY: k > 0 ? 0 : PI }); b.wall(-1, -0.3, 1, 0.3); });
}
/** Steel crowd barrier, 2.3 m along x. */
export function railing(b: SetBuilder, x: number, z: number, yaw = 0): void {
  b.at(x, 0, z, yaw, () => { b.tube([[-1.12, 0.1, 0], [-1.12, 1.08, 0], [1.12, 1.08, 0], [1.12, 0.1, 0]], 0.019, STEEL, { ...m, smooth: false, sides: 5 }); b.box(0, 0.2, 0, 2.2, 0.025, 0.025, STEEL, m); if (b.q !== 'low') for (let i = -5; i <= 5; i++) b.box(i * 0.19, 0.21, 0, 0.012, 0.87, 0.012, STEEL, m); else for (let i = -2; i <= 2; i++) b.box(i * 0.4, 0.21, 0, 0.016, 0.87, 0.016, STEEL, m); for (const q of [-0.9, 0.9]) b.box(q, 0, 0, 0.05, 0.04, 0.6, STEEL, m); b.wall(-1.15, -0.06, 1.15, 0.06); });
}
/** Rolls of razor wire along x, from x0 to x1. */
export function razor(b: SetBuilder, x0: number, x1: number, y: number, z: number, r: number, color = '#838b91'): void {
  const n = Math.round((x1 - x0) / (b.q === 'low' ? 0.62 : 0.3)), seg = b.q === 'low' ? 5 : 8, p: V3[] = []; for (let i = 0; i <= n * seg; i++) { const a = (i / seg) * PI * 2; p.push([x0 + ((x1 - x0) * i) / (n * seg), y + r + Math.sin(a) * r, z + Math.cos(a) * r]); }
  const pos: number[] = [], idx: number[] = []; // a flat ribbon with two faces is enough for wire
  for (let i = 0; i < p.length; i++) { const [x, yy, zz] = p[i], k = 1 - 0.014 / r; pos.push(x, yy, zz, x + 0.012, y + r + (yy - y - r) * k, z + (zz - z) * k); if (i < p.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.setAttribute('normal', new THREE.Float32BufferAttribute(p.flatMap((v) => { const e = [0, (v[1] - y - r) / r, (v[2] - z) / r]; return [...e, ...e]; }), 3)); b.geo(q, 0, 0, 0, color, m);
}
/** Posts, top rail and three strands of barbed wire along x. The fabric comes from `chainlink`. */
export function fencePosts(b: SetBuilder, x0: number, x1: number, z: number, h: number, lean = 1): void {
  const n = Math.max(1, Math.round((x1 - x0) / 3)); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; b.cyl(x, 0, z, 0.038, h, STEEL, { ...m, sides: 7 }); b.box(x, h - 0.02, z + lean * 0.16, 0.035, 0.46, 0.035, STEEL, { ...m, rotX: lean * 0.75 }); }
  b.box((x0 + x1) / 2, h - 0.04, z, x1 - x0, 0.045, 0.045, STEEL, m); for (let i = 1; i <= 3; i++) b.box((x0 + x1) / 2, h + i * 0.1, z + lean * i * 0.095, x1 - x0, 0.012, 0.012, '#8e969b', m); b.wall(Math.min(x0, x1), z - 0.12, Math.max(x0, x1), z + 0.12);
}

// ------------------------------------------------------------------ light
/** Tall floodlight. The lamps look from the top toward `aim` (ground point in the current frame). */
export function mast(b: SetBuilder, x: number, z: number, h: number, aim: [number, number], o: { power: number; range: number; color?: string; ch?: Channel; heads?: number; angle?: number; halo?: number; lattice?: boolean; shaft?: number; shadow?: boolean }): void {
  const yaw = Math.atan2(aim[0] - x, aim[1] - z), col = o.color ?? '#dfeaff', ch = o.ch ?? 'main', n = o.heads ?? 4, d = Math.hypot(aim[0] - x, aim[1] - z), tilt = Math.atan2(h, d);
  b.at(x, 0, z, yaw, () => {
    b.box(0, 0, 0, 0.9, 0.35, 0.9, '#75787a', { grain: 'concrete', solid: true });
    if (o.lattice) { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.tube([[a * 0.36, 0.3, c * 0.36], [a * 0.16, h, c * 0.16]], 0.03, STEEL, { ...m, sides: 5 }); const k = Math.round(h / 1.5); for (let i = 0; i < k; i++) { const e = (t: number) => 0.36 - 0.2 * t, y0 = 0.3 + ((h - 0.3) * i) / k, y1 = 0.3 + ((h - 0.3) * (i + 1)) / k, a = e(i / k), c = e((i + 1) / k); for (const q of [-1, 1]) { b.tube([[-a, y0, q * a], [c, y1, q * c]], 0.014, STEEL, { ...m, sides: 4 }); b.tube([[q * a, y0, a], [q * c, y1, -c]], 0.014, STEEL, { ...m, sides: 4 }); } } }
    else { b.cyl(0, 0.3, 0, 0.17, h - 0.3, STEEL, { ...m, r2: 0.09, sides: 10 }); b.box(0, 0.9, 0.15, 0.22, 0.5, 0.1, '#5d6368', m); }
    b.box(0, h, 0, n * 0.62, 0.09, 0.14, IRON, m); b.box(0, h - 0.5, 0, n * 0.5, 0.05, 0.05, IRON, m);
    for (let i = 0; i < n; i++) { const px = (i - (n - 1) / 2) * 0.6; b.box(px, h + 0.06, 0.08, 0.5, 0.42, 0.2, IRON, { ...m, rotX: tilt }); b.box(px, h + 0.08, 0.08 + 0.1 * Math.cos(tilt) + 0.012, 0.42, 0.34, 0.02, col, { ...s, rotX: tilt, glow: 0.95, ch }); }
    b.light({ at: [0, h - 0.1, 0.4], color: col, power: o.power, range: o.range, ch, aim: [0, 0, d], angle: o.angle ?? 0.95, halo: o.halo ?? 6, shadow: o.shadow });
    if (o.shaft) b.shaft([0, h, 0.2], [0, 0, d * 0.9], n * 0.6, 0.4, col, o.shaft, ch, 7);
  });
}
/** Amber turning light on a vehicle roof (channel alarm). */
export function beacon(b: SetBuilder, x: number, y: number, z: number, color = '#ff9a2a', size = 1.5): void { b.cyl(x, y, z, 0.07, 0.03, IRON, { ...m, sides: 8 }); b.cyl(x, y + 0.03, z, 0.055, 0.1, color, { ...g, sides: 8, glow: 0.45, ch: 'alarm' }); b.halo(x, y + 0.08, z, size, color, 'alarm'); }
/** Low airfield lamp. */
export function fieldLamp(b: SetBuilder, x: number, z: number, color: string, size = 0.9, ch: Channel = 'main'): void { b.cyl(x, 0, z, 0.06, 0.24, YELLOW, { ...s, sides: 5 }); b.sphere(x, 0.29, z, 0.055, color, { detail: 6, glow: 0.9, ch }); b.halo(x, 0.3, z, size, color, ch); }

// ------------------------------------------------------------------ vehicles
export function wheel(b: SetBuilder, x: number, y: number, z: number, r: number, w: number, hub = '#6f757a'): void { b.cyl(x, y - w / 2, z, r, w, RUBBER, { rotZ: HALF, sides: 18, solid: false }); b.cyl(x, y - (w + 0.02) / 2, z, r * 0.56, w + 0.02, hub, { ...m, rotZ: HALF, sides: 12 }); if (b.q !== 'low') b.cyl(x, y - (w + 0.05) / 2, z, r * 0.2, w + 0.05, IRON, { ...m, rotZ: HALF, sides: 7 }); }
/** A side outline [z, y] pushed across the width. */
export function profile(b: SetBuilder, pts: [number, number][], w: number, color: string, o: Look = {}, x = 0): void { b.extrude(pts, w, x + w / 2, 0, 0, color, { finish: 'satin', ...o, rotY: -HALF }); }
/** Driver's cabin of a lorry, front face at z = 0, going back 1.75 m. Bottom at y. */
function cab(b: SetBuilder, y: number, w: number, color: string, glow = 0): void {
  b.at(0, y, 0, 0, () => {
    profile(b, [[0, 0], [0.02, 0.85], [-0.2, 1.68], [-0.3, 1.76], [-1.75, 1.76], [-1.75, 0]], w, color, { bevel: 0 }); b.box(0, 1.76, -1.02, w * 0.94, 0.05, 1.4, color, s);
    b.box(0, 0.9, -0.075, w * 0.9, 0.7, 0.03, PANE, { ...g, rotX: -0.255 }); profile(b, [[-0.28, 0.92], [-0.42, 1.55], [-1.2, 1.55], [-1.2, 0.92]], w + 0.024, PANE, g); if (glow) b.box(0, 0.95, -0.9, w + 0.03, 0.3, 0.3, '#ffcf90', { ...s, glow, ch: 'accent' });
    for (const k of [-1, 1]) { b.box(k * (w / 2 + 0.008), 0.05, -0.77, 0.02, 1.62, 0.02, IRON, s); b.box(k * (w / 2 + 0.02), 0.72, -1.1, 0.03, 0.03, 0.15, STEEL, m); b.box(k * (w / 2 + 0.17), 0.98, -0.12, 0.2, 0.36, 0.06, IRON, s); b.box(k * (w / 2 + 0.07), 1.32, -0.12, 0.2, 0.025, 0.025, IRON, m); b.cyl(k * (w / 2 - 0.3), 0.18, 0.015, 0.11, 0.05, '#fff1d0', { ...g, rotX: HALF, sides: 12, glow: glow ? 0.55 : 0.03 }); b.box(k * (w / 2 - 0.13), 0.13, 0.02, 0.1, 0.14, 0.03, '#c06a1c', g); }
    for (let i = 0; i < 4; i++) b.box(0, 0.32 + i * 0.09, 0.014, w * 0.46, 0.045, 0.03, IRON, s); b.box(0, -0.18, 0.04, w, 0.24, 0.16, '#3a3f44', m); for (const k of [-0.35, 0.35]) b.tube([[k - 0.25, 0.92, -0.01], [k + 0.2, 1.0, -0.04]], 0.008, IRON, { ...s, sides: 4 });
  });
}
/** Aviation fuel truck, 8.6 m. The hose panel is on the left side (+x). */
export function fuelTruck(b: SetBuilder, lit = true): void {
  b.box(0, 0.62, -0.2, 0.9, 0.28, 8.1, '#24282c', { ...m, grain: 'rust' }); b.at(0, 0, 4.2, 0, () => cab(b, 0.72, 2.35, '#d6d3c8', lit ? 0.12 : 0));
  const tank = new THREE.CylinderGeometry(1, 1, 5.5, b.q === 'low' ? 14 : 28, 6).rotateX(HALF).scale(1.18, 0.86, 1); b.geo(tank, 0, 1.86, -1.35, '#c4c6c3', { finish: 'metal', grain: 'panel', scale: 0.55 });
  for (const z of [-4.05, -2.9, -1.35, 0.2, 1.36]) { const r = new THREE.TorusGeometry(1.01, 0.028, 5, b.q === 'low' ? 14 : 28).scale(1.18, 0.86, 1); b.geo(r, 0, 1.86, z, '#8d9294', m); }
  b.box(0, 2.72, -1.35, 0.7, 0.04, 5, '#4a4f53', { ...m, grain: 'panel' }); for (const z of [-3, -1.35, 0.3]) { b.cyl(0, 2.76, z, 0.24, 0.1, '#9ca1a3', { ...m, sides: 12 }); }
  for (const k of [-0.36, 0.36]) b.tube([[k, 2.74, -3.8], [k, 3.14, -3.7], [k, 3.14, 1], [k, 2.74, 1.1]], 0.018, YELLOW, { ...s, smooth: false, sides: 5 });
  for (const z of [3.05, -2.35, -3.45]) for (const k of [-1, 1]) wheel(b, k * 1.02, 0.5, z, 0.5, 0.3); for (const k of [-1, 1]) { b.box(k * 1.02, 1.04, -2.9, 0.36, 0.05, 2.3, '#24282c', s); b.box(k * 1.02, 1.08, 3.05, 0.4, 0.05, 1.2, '#24282c', s); }
  // hose panel: reel, gauges, nozzle
  b.box(0.98, 0.72, 0.2, 0.42, 0.86, 1.5, '#8f2f24', { ...s, bevel: 0.03 }); b.cyl(1.22, 0.98, 0.48, 0.36, 0.26, '#1b1d20', { ...s, rotZ: HALF, sides: 20 }); b.cyl(1.24, 0.98, 0.48, 0.12, 0.3, STEEL, { ...m, rotZ: HALF, sides: 10 }); for (let i = 0; i < 3; i++) { b.cyl(1.2, 1.36, -0.02 - i * 0.19, 0.07, 0.05, '#e6e3d8', { ...g, rotZ: HALF, sides: 12, glow: lit ? 0.1 : 0, ch: 'accent' }); b.box(1.23, 1.38, -0.02 - i * 0.19, 0.01, 0.05, 0.01, '#a02020', { ...s, rotX: 0.6 - i * 0.5 }); }
  b.box(1.21, 0.9, -0.2, 0.02, 0.24, 0.4, '#d8d2c0', s); b.sign('JET FUEL', 1.226, 1.02, -0.2, 0.36, 0.1, { rotY: HALF, bg: null, fg: '#26292c', px: 160 });
  for (const k of [-1, 1]) { b.sign('FLAMMABLE', k * 1.19, 1.95, -2.1, 1.9, 0.34, { rotY: k * HALF, bg: null, fg: '#9c2f24', px: 80 }); b.box(k * 1.0, 0.75, -1.3, 0.12, 0.42, 0.42, '#8d9294', { ...m, rotX: 0.785 }); }
  for (let i = 0; i < 6; i++) b.box(0, 0.95 + i * 0.3, -4.16, 0.44, 0.025, 0.04, STEEL, m); for (const k of [-0.22, 0.22]) b.box(k, 0.7, -4.17, 0.03, 2.1, 0.03, STEEL, m); b.box(0, 0.5, -4.2, 2.3, 0.18, 0.1, '#b23a28', { ...s, glow: lit ? 0.05 : 0 }); b.cyl(-0.8, 0.98, 2.2, 0.09, 0.4, '#b02a20', { ...g, sides: 10 }); beacon(b, 0.6, 2.53, 3.2);
  b.wall(-1.25, -4.3, 1.25, 4.35); b.occluders.push(boxOf(b, -1.1, 0.8, -4.1, 1.1, 2.7, 4.1));
}
/** World box for shadows, from a box in the current frame. */
export function boxOf(b: SetBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): THREE.Box3 { const k = new THREE.Box3(); for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) k.expandByPoint(b.world(x, y, z)); return k; }

/** Low aircraft tug with a tow bar. */
export function tug(b: SetBuilder): void {
  profile(b, [[-1.7, 0.3], [-1.75, 0.85], [-1.5, 1.0], [1.5, 0.92], [1.78, 0.75], [1.75, 0.3]], 1.9, YELLOW, { grain: 'rust' }); b.box(0, 0.94, 0.75, 1.5, 0.03, 1.1, '#2a2d30', { ...s, grain: 'panel' });
  for (const k of [-0.72, 0.72]) for (const z of [-1.25, -0.1]) b.box(k, 0.95, z, 0.05, 1.05, 0.05, IRON, m); b.box(0, 1.98, -0.68, 1.6, 0.06, 1.35, '#d6d3c8', s); b.box(0, 1.0, -0.05, 1.45, 0.55, 0.03, PANE, { ...g, rotX: -0.12 }); b.box(0.3, 1.0, -0.95, 0.5, 0.12, 0.5, '#23262a', { ...s, bevel: 0.03 }); b.box(0.3, 1.1, -1.18, 0.5, 0.5, 0.1, '#23262a', { ...s, bevel: 0.03 });
  b.geo(new THREE.TorusGeometry(0.17, 0.018, 5, 16).rotateX(-1), 0.3, 1.28, -0.35, IRON, s); for (const z of [1.1, -1.1]) for (const k of [-1, 1]) wheel(b, k * 0.88, 0.4, z, 0.4, 0.26); for (const k of [-0.62, 0.62]) { b.cyl(k, 0.6, 1.76, 0.09, 0.05, '#fff1d0', { ...g, rotX: HALF, sides: 10, glow: 0.4 }); b.box(k, 0.6, -1.77, 0.18, 0.1, 0.03, '#a3231b', { ...g, glow: 0.12 }); }
  for (const k of [-1, 1]) b.sign('PUSH BACK 4', k * 0.956, 0.66, 0, 1.3, 0.2, { rotY: k * HALF, bg: null, fg: '#1d1f22', px: 90 }); beacon(b, 0, 2.04, -0.7); b.wall(-1.05, -1.8, 1.05, 1.8); b.occluders.push(boxOf(b, -0.9, 0.3, -1.7, 0.9, 1, 1.7));
}
/** Open baggage trolley with a roof frame. `load` = suitcases on it. */
export function bagCart(b: SetBuilder, load: number, tarp = '#2f4152'): void {
  b.box(0, 0.42, 0, 1.5, 0.09, 2.7, '#4a4f53', { ...m, grain: 'rust' }); for (const x of [-0.7, 0.7]) for (const z of [-1.28, 0, 1.28]) b.box(x, 0.5, z, 0.045, 1.3, 0.045, STEEL, m); b.box(0, 1.8, 0, 1.55, 0.05, 2.75, tarp, { ...s, grain: 'fabric' }); b.box(-0.74, 0.55, 0, 0.02, 1.2, 2.6, tarp, { ...s, grain: 'fabric' });
  for (const z of [-0.95, 0.95]) for (const k of [-0.62, 0.62]) wheel(b, k, 0.22, z, 0.22, 0.13); b.box(0, 0.36, 1.75, 0.07, 0.06, 0.9, IRON, m);
  const cols = ['#31465c', '#5b3230', '#33383d', '#6b5a3c', '#2f4a40', '#7a7468', '#4b3550']; for (let i = 0; i < load; i++) suitcase(b, -0.45 + (i % 3) * 0.42, 0.51 + Math.floor(i / 9) * 0.27, -0.95 + (Math.floor(i / 3) % 3) * 0.78, b.rand(-0.2, 0.2), b.pick(cols), true, b.rand(0.85, 1.05));
  b.wall(-0.8, -1.4, 0.8, 1.4);
}
/** Conveyor that lifts bags to the hold. The high end is toward +z at height `h`. */
export function beltLoader(b: SetBuilder, h: number): void {
  b.box(0, 0.35, -0.3, 1.7, 0.45, 3.6, '#c9a13c', { ...s, grain: 'rust', bevel: 0.03 }); for (const z of [1.0, -1.6]) for (const k of [-1, 1]) wheel(b, k * 0.84, 0.36, z, 0.36, 0.22);
  const L = 7, a = Math.asin((h - 0.75) / L), Y = (h + 0.75) / 2; b.box(0, Y - 0.1, 0.4, 0.85, 0.2, L, '#4c5257', { ...m, rotX: -a }); b.box(0, Y + 0.105, 0.4, 0.62, 0.012, L - 0.1, '#17181a', { solid: false, grain: 'fabric', rotX: -a });
  for (const k of [-0.42, 0.42]) b.box(k, Y + 0.1, 0.4, 0.05, 0.1, L, '#c9a13c', { ...s, rotX: -a }); b.tube([[-0.3, 0.75, 0.7], [-0.3, Y + 0.35, 1.7]], 0.05, STEEL, m); b.tube([[0.3, 0.75, 0.7], [0.3, Y + 0.35, 1.7]], 0.05, STEEL, m);
  b.box(-0.62, 0.8, -1.4, 0.42, 0.5, 0.45, '#23262a', { ...s, bevel: 0.03 }); b.box(-0.62, 0.8, -0.75, 0.3, 0.55, 0.1, '#33383d', s); b.box(0, 0.5, -2.12, 1.5, 0.1, 0.03, '#a3231b', { ...g, glow: 0.08 }); b.wall(-0.95, -2.2, 0.95, 1.6); beacon(b, 0.72, 0.8, -1.9);
}
/** Ground power unit with a cable reel, a screen and a radio on top. */
export function powerUnit(b: SetBuilder): void {
  b.box(0, 0.38, 0, 1.35, 1.05, 2.2, '#b7bab7', { ...s, bevel: 0.05, grain: 'panel', scale: 0.9, solid: true }); for (let i = 0; i < 7; i++) b.box(0.683, 0.6 + i * 0.09, -0.45, 0.02, 0.035, 0.9, IRON, s); b.box(0.684, 0.62, 0.62, 0.02, 0.55, 0.62, '#2b3035', s); b.box(0.7, 1.0, 0.7, 0.01, 0.1, 0.24, '#9fe0b0', { ...g, glow: 0.35 }); for (let i = 0; i < 3; i++) b.cyl(0.7, 0.76, 0.42 + i * 0.13, 0.024, 0.03, ['#33c060', '#d8a030', '#c03020'][i], { ...g, rotZ: HALF, sides: 7, glow: i === 0 ? 0.6 : 0.05 });
  for (const z of [-0.75, 0.75]) for (const k of [-0.6, 0.6]) wheel(b, k, 0.24, z, 0.24, 0.14); b.box(0, 0.3, 1.5, 0.06, 0.06, 0.9, IRON, m); b.cyl(0.35, 1.43, -0.75, 0.05, 0.35, IRON, { ...m, sides: 8 }); for (const k of [-1, 1]) b.sign('GROUND POWER', k * 0.688, 1.28, 0, 1.4, 0.16, { rotY: k * HALF, bg: null, fg: '#8c2f27', px: 90 });
}
/** Boarding stairs. Foot on +x side, platform at x = 0 with its floor at height h. The aircraft is on the -x side. Returns the x of the lowest step. */
export function boardingStairs(b: SetBuilder, h: number): number {
  const n = 17, run = 0.285, w = 1.36, x0 = 1.55, x1 = x0 + n * run, rise = h / (n + 1); b.box(x0 / 2, h - 0.08, 0, x0, 0.08, w + 0.14, '#8f9599', { ...m, grain: 'panel', scale: 1.6 });
  for (let i = 0; i < n; i++) { const y = h - (i + 1) * rise; b.box(x0 + (i + 0.5) * run, y - 0.035, 0, run + 0.02, 0.035, w, '#8a9094', { ...m, grain: 'panel', scale: 2.4 }); b.box(x0 + (i + 1) * run - 0.02, y + 0.001, 0, 0.035, 0.006, w * 0.98, '#d6b13e', { ...s, glow: 0.004 }); }
  for (const k of [-1, 1]) {
    const z = k * (w / 2 + 0.05); b.extrude([[x0 - 0.02, h - 0.34], [x0 - 0.02, h + 0.12], [x1 + 0.1, 0.2], [x1 + 0.1, 0.02]], 0.05, 0, 0, z - 0.025, '#c4c6c3', { ...s, grain: 'panel' }); b.extrude([[x0, h + 0.13], [x0, h + 0.75], [x1, 0.86], [x1, 0.24]], 0.012, 0, 0, z, '#a9b6bd', { ...g });
    b.tube([[0.02, h + 1.08, z], [x0, h + 1.08, z], [x1, 1.12, z], [x1 + 0.28, 1.0, z], [x1 + 0.28, 0.5, z]], 0.026, STEEL, { ...m, smooth: false }); for (let i = 0; i <= 5; i++) { const t = i / 5; b.box(x0 + (x1 - x0) * t, h * (1 - t) + (t > 0.98 ? 0.05 : 0), z, 0.035, 1.08, 0.035, STEEL, m); } b.box(0.04, h, z, 0.04, 1.08, 0.04, STEEL, m); b.box(x0 / 2, h + 0.06, z, x0, 0.62, 0.014, '#a9b6bd', g);
    b.tube([[x0 + 0.1, 0.55, k * 0.5], [x0 + 0.1, h - 0.2, k * 0.5]], 0.07, STEEL, m); b.tube([[0.7, 0.55, k * 0.5], [2.6, h * 0.62, k * 0.5]], 0.045, STEEL, m);
  }
  b.box(2.8, 0.42, 0, 5.2, 0.22, 1.2, '#2b3035', { ...m, grain: 'rust' }); for (const x of [1.0, 4.9]) for (const k of [-0.62, 0.62]) b.at(x, 0, k, HALF, () => wheel(b, 0, 0.32, 0, 0.32, 0.2)); b.box(4.1, 0.64, 0, 0.9, 0.34, 0.9, '#c9a13c', { ...s, bevel: 0.03 });
  for (let i = 0; i < 4; i++) b.box(x0 + 0.5 + i * 1.25, h - 0.55 - i * 1.25 * (h / (n * run)) + 0.3, 0.6, 0.12, 0.05, 0.05, '#ffe6bc', { ...s, glow: 0.45, ch: 'accent' }); b.sign('HESPERA', 3.2, h * 0.66 - 0.27, w / 2 + 0.085, 1.3, 0.2, { bg: null, fg: '#1b2735', px: 90, rotZ: -Math.atan2(h, n * run) }); b.wall(-0.1, -0.8, x1 + 0.3, 0.8);
  b.occluders.push(boxOf(b, 0, h - 0.1, -0.7, x0, h, 0.7), boxOf(b, x0, 1.7, -0.66, x0 + 1.9, 2.2, 0.66), boxOf(b, x0 + 1.9, 0.6, -0.66, x0 + 3.8, 1.1, 0.66)); return x1;
}
/** An old coach, 9.4 m, real seats inside. `bags` = small bags left on the seats. Doors on the right (-x). */
export function bus(b: SetBuilder, bags: number, sign: string): void {
  const W = 2.45, L = 9.4, F = 0.92, B = '#c3bfae', T = '#35505c', z0 = -L / 2, z1 = L / 2;
  b.box(0, 0.5, 0, W - 0.1, 0.42, L - 0.3, '#23272b', { ...m, grain: 'rust' }); b.box(0, F, 0, W - 0.06, 0.05, L - 0.1, '#35383a', { ...s, grain: 'panel' });
  for (const k of [-1, 1]) { b.box(k * (W / 2 - 0.03), 0.42, 0, 0.06, 1.18, L, B, { ...s, grain: 'panel', scale: 0.7 }); b.box(k * (W / 2 + 0.004), 0.86, 0, 0.012, 0.3, L, T, s); b.box(k * (W / 2 - 0.03), 2.42, 0, 0.06, 0.36, L, B, s); for (let i = 0; i <= 7; i++) b.box(k * (W / 2 - 0.03), 1.58, z0 + 0.06 + (i * (L - 0.12)) / 7, 0.07, 0.86, 0.1, B, s); b.glass(k * (W / 2 - 0.02), 1.6, 0, 0.02, 0.82, L - 0.1, '#9fb4c4', { opacity: 0.09, solid: false }); }
  b.box(0, 2.76, 0, W - 0.08, 0.1, L - 0.1, B, { ...s, bevel: 0.045 }); b.box(0, 2.72, 0, W, 0.06, L, B, s); for (const z of [-3, 0.4]) b.box(0, 2.86, z, 0.9, 0.12, 1, '#a9a696', { ...s, bevel: 0.04 });
  for (const [z, k] of [[z1, 1], [z0, -1]] as const) { b.box(0, 0.42, z, W, 1.0, 0.07, B, s); b.box(0, 2.46, z, W, 0.3, 0.07, B, s); b.glass(0, 1.42, z, W - 0.2, 1.02, 0.03, '#9fb4c4', { opacity: 0.1, solid: false }); b.box(0, 1.42, z, 0.05, 1.04, 0.07, IRON, s); for (const x of [-1, 1]) { b.box(x * (W / 2 - 0.05), 1.42, z, 0.1, 1.04, 0.08, B, s); b.cyl(x * 0.85, 0.72, z + k * 0.02, k > 0 ? 0.13 : 0.08, 0.05, k > 0 ? '#fff0cc' : '#a3231b', { ...g, rotX: HALF, sides: 14, glow: k > 0 ? 0.6 : 0.3 }); if (k > 0) b.halo(x * 0.85, 0.74, z + 0.12, 1.4, '#ffe6b8'); } b.box(0, 0.36, z + k * 0.05, W, 0.2, 0.12, '#3a3f44', m); }
  b.box(0, 2.5, z1 + 0.03, 1.5, 0.24, 0.03, '#14181c', s); b.sign(sign, 0, 2.62, z1 + 0.055, 1.42, 0.2, { bg: null, fg: '#ffc768', glow: 0.5, px: 120, ch: 'accent' });
  for (const z of [-2.9, 2.7]) for (const k of [-1, 1]) { wheel(b, k * (W / 2 - 0.17), 0.48, z, 0.48, 0.28); b.cyl(k * (W / 2 - 0.02), 0.5 - 0.035, z, 0.58, 0.07, '#1c1f22', { ...s, rotZ: HALF, sides: 18 }); }
  // the folding door on the right, open, with a lit step
  b.box(-W / 2 - 0.012, 0.45, 3.9, 0.05, 2.0, 0.86, '#14181c', s); b.box(-W / 2 - 0.2, 0.5, 4.36, 0.42, 1.95, 0.04, T, s); b.box(-W / 2 - 0.2, 0.5, 3.45, 0.42, 1.95, 0.04, T, s); b.box(-W / 2 - 0.18, 0.4, 3.9, 0.36, 0.05, 0.8, '#5a5f63', { ...m, glow: 0.02, ch: 'accent' });
  const cols = ['#5b3230', '#31465c', '#6b5a3c', '#33383d', '#7a7468', '#2f4a40']; let n = 0;
  for (let i = 0; i < 7; i++) for (const k of [-1, 1]) { const z = -4.0 + i * 1.02; b.box(k * 0.72, F + 0.33, z, 0.88, 0.12, 0.42, '#4b3b34', { ...s, grain: 'fabric', bevel: 0.04 }); b.box(k * 0.72, F + 0.42, z - 0.24, 0.88, 0.62, 0.1, '#4b3b34', { ...s, grain: 'fabric', bevel: 0.04, rotX: -0.12 }); if (n++ < bags) { b.box(k * (0.55 + b.rand(0, 0.32)), F + 0.45, z + 0.02, b.rand(0.26, 0.38), b.rand(0.22, 0.34), 0.24, b.pick(cols), { ...s, grain: 'fabric', bevel: 0.05, rotY: b.rand(-0.4, 0.4) }); if (n % 3 === 0) b.box(k * 1.05, F + 0.45, z, 0.22, 0.2, 0.2, b.pick(cols), { ...s, grain: 'fabric', bevel: 0.05 }); } }
  b.geo(new THREE.TorusGeometry(0.22, 0.02, 5, 16).rotateX(-1.0), 0.7, F + 0.95, 3.9, IRON, s); b.box(0.7, F + 0.3, 3.35, 0.5, 0.14, 0.5, '#23262a', { ...s, bevel: 0.03 }); b.box(0.7, F + 0.42, 3.1, 0.5, 0.65, 0.1, '#23262a', { ...s, bevel: 0.03 });
  for (const z of [-3, -0.6, 1.8]) { b.box(0, 2.68, z, 0.3, 0.03, 1.1, '#ffdca8', { ...s, glow: 0.5, ch: 'accent' }); b.light({ at: [0, 2.5, z], color: '#ffc98a', power: 2.4, range: 5.5, ch: 'accent', shadow: false }); }
  for (const k of [-1, 1]) b.box(k * (W / 2 + 0.14), 1.95, z1 - 0.1, 0.22, 0.34, 0.06, IRON, s); b.wall(-W / 2, z0, W / 2, z1); b.occluders.push(boxOf(b, -W / 2, 0.45, z0, W / 2, 1.6, z1), boxOf(b, -W / 2, 2.5, z0, W / 2, 2.8, z1));
}
/** Open military jeep. A map lies on the bonnet. */
export function jeep(b: SetBuilder, color = OLIVE): void {
  const k: Look = { finish: 'satin', grain: 'rust', scale: 0.4 }; b.box(0, 0.42, 0, 1.2, 0.16, 3.4, '#1e2124', m);
  profile(b, [[-1.72, 0.5], [-1.74, 1.02], [-0.7, 1.02], [-0.62, 0.66], [0.25, 0.66], [0.4, 1.06], [1.6, 0.98], [1.66, 0.5]], 1.42, color, k); b.box(0, 0.58, -0.6, 1.3, 0.04, 2.1, '#24282a', s); for (const x of [-1, 1]) { profile(b, [[0.62, 0.7], [0.72, 0.92], [1.62, 0.9], [1.76, 0.62], [1.7, 0.62], [1.55, 0.8], [0.8, 0.82]], 0.3, color, k, x * 0.72); b.box(x * 0.76, 0.84, -1.12, 0.24, 0.05, 0.95, color, { ...s, ...k, solid: false }); }
  for (const z of [1.14, -1.14]) for (const x of [-1, 1]) wheel(b, x * 0.72, 0.38, z, 0.38, 0.24, color); b.at(0, 0, -1.86, 0, () => { b.cyl(0, 0.82 - 0.1, 0, 0.36, 0.2, RUBBER, { rotX: HALF, sides: 18, solid: false }); b.cyl(0, 0.82 - 0.11, 0, 0.18, 0.22, color, { ...s, rotX: HALF, sides: 12 }); });
  for (let i = 0; i < 7; i++) b.box(-0.3 + i * 0.1, 0.62, 1.665, 0.05, 0.3, 0.02, '#15181a', s); for (const x of [-0.53, 0.53]) { b.cyl(x, 0.74, 1.63, 0.1, 0.06, '#fff0cc', { ...g, rotX: HALF, sides: 14, glow: 0.7 }); b.halo(x, 0.77, 1.75, 1.7, '#fff0cc'); } b.box(0, 0.4, 1.82, 1.5, 0.14, 0.08, IRON, m); b.box(0, 0.42, -1.76, 1.3, 0.12, 0.06, IRON, m);
  b.box(0, 1.03, 0.36, 1.36, 0.05, 0.05, color, s); for (const x of [-0.66, 0, 0.66]) b.box(x, 1.05, 0.33, 0.045, 0.58, 0.04, color, { ...s, rotX: -0.14 }); b.box(0, 1.6, 0.28, 1.36, 0.045, 0.045, color, s); for (const x of [-0.33, 0.33]) b.glass(x, 1.08, 0.33, 0.6, 0.5, 0.012, '#9fb4c4', { opacity: 0.1, solid: false, rotX: -0.14 });
  b.geo(new THREE.TorusGeometry(0.19, 0.017, 5, 18).rotateX(-0.85), 0.33, 1.08, 0.05, IRON, s); for (const x of [-0.34, 0.34]) { b.box(x, 0.68, -0.42, 0.48, 0.14, 0.48, '#3d3f31', { ...s, grain: 'fabric', bevel: 0.04 }); b.box(x, 0.78, -0.68, 0.48, 0.52, 0.1, '#3d3f31', { ...s, grain: 'fabric', bevel: 0.04, rotX: -0.15 }); } b.box(0, 0.68, -1.25, 1.2, 0.3, 0.42, '#3d3f31', { ...s, grain: 'fabric', bevel: 0.04 });
  b.tube([[-0.6, 1.02, -1.6], [-0.6, 2.9, -1.75]], 0.006, IRON, { ...m, sides: 4 }); b.box(-0.45, 1.02, -1.35, 0.32, 0.24, 0.3, OLIVE, { ...s, bevel: 0.02 }); b.wall(-0.9, -2.05, 0.9, 1.88); b.occluders.push(boxOf(b, -0.7, 0.4, -1.7, 0.7, 0.98, 1.65));
}
/** Army lorry with a canvas cover, 6.8 m. */
export function lorry(b: SetBuilder, color = OLIVE): void {
  b.box(0, 0.66, -0.3, 0.9, 0.24, 6.4, '#1e2124', m); b.at(0, 0, 3.3, 0, () => cab(b, 0.8, 2.2, color)); b.box(0, 0.95, -1.5, 2.3, 0.12, 4.1, color, { ...s, grain: 'wood' }); for (const x of [-1.13, 1.13]) b.box(x, 1.05, -1.5, 0.06, 0.55, 4.1, color, { ...s, grain: 'panel' });
  const c = new THREE.CylinderGeometry(1.16, 1.16, 4.05, b.q === 'low' ? 10 : 18, 5, true, -HALF, PI).rotateX(HALF).scale(1, 0.72, 1).rotateZ(0); const nn = c.attributes.normal; if (nn.getY(0) < -0.1) c.rotateZ(PI); b.geo(c, 0, 1.95, -1.5, '#4d4f3c', { grain: 'fabric', scale: 1.2 }); for (const x of [-1.15, 1.15]) b.box(x, 1.55, -1.5, 0.03, 0.46, 4.05, '#4d4f3c', { solid: false, grain: 'fabric' }); b.box(0, 1.5, 0.52, 2.3, 1.1, 0.03, '#45472f', { solid: false, grain: 'fabric' }); b.box(0, 1.1, -3.5, 2.2, 1.5, 0.03, '#0d0f0f', { solid: false });
  for (const z of [2.3, -1.9, -2.95]) for (const k of [-1, 1]) wheel(b, k * 0.98, 0.5, z, 0.5, 0.3, color); b.wall(-1.2, -3.6, 1.2, 3.4); b.occluders.push(boxOf(b, -1.1, 0.8, -3.5, 1.1, 2.6, 3.3));
}

// ------------------------------------------------------------------ military buildings
/** Guard tower on four legs with a ladder on the +z side. Returns the lamp position for a searchlight. */
export function watchtower(b: SetBuilder, h: number): V3 {
  const a = 1.5, t = 1.15, k: Look = { ...m, grain: 'rust' }; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.tube([[x * a, 0, z * a], [x * t, h, z * t]], 0.08, STEEL, { ...k, sides: 6 }); b.box(x * a, 0, z * a, 0.45, 0.14, 0.45, '#77797a', { grain: 'concrete', solid: true }); b.wall(x * a - 0.15, z * a - 0.15, x * a + 0.15, z * a + 0.15); }
  const n = 3; for (let i = 0; i < n; i++) { const r = (q: number) => a + ((t - a) * q) / n, y0 = 0.3 + ((h - 0.5) * i) / n, y1 = 0.3 + ((h - 0.5) * (i + 1)) / n, p = r(i), q = r(i + 1); for (const e of [-1, 1]) { b.tube([[-p, y0, e * p], [q, y1, e * q]], 0.03, STEEL, { ...k, sides: 4 }); b.tube([[p, y0, e * p], [-q, y1, e * q]], 0.03, STEEL, { ...k, sides: 4 }); b.tube([[e * p, y0, -p], [e * q, y1, q]], 0.03, STEEL, { ...k, sides: 4 }); } for (const e of [-1, 1]) { b.box(0, y1, e * q, q * 2, 0.06, 0.06, STEEL, k); b.box(e * q, y1, 0, 0.06, 0.06, q * 2, STEEL, k); } }
  b.box(0, h, 0, 3.3, 0.12, 3.3, '#4c4a42', { solid: false, grain: 'wood', occlude: true }); for (const e of [-1, 1]) { b.box(0, h + 0.12, e * 1.55, 3.2, 1.0, 0.07, '#5a5c4c', { solid: false, grain: 'panel', scale: 0.8 }); b.box(e * 1.55, h + 0.12, 0, 0.07, 1.0, 3.2, '#5a5c4c', { solid: false, grain: 'panel', scale: 0.8 }); } for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.box(x * 1.5, h + 0.12, z * 1.5, 0.1, 2.2, 0.1, STEEL, k);
  b.lathe([[2.5, h + 2.3], [0.02, h + 3.1]], 0, 0, 0, '#3c4044', { sides: 4, rotY: PI / 4, grain: 'rust', finish: 'metal' }); b.box(0, h + 2.26, 0, 3.4, 0.06, 3.4, '#33373a', { solid: false }); b.sphere(0, h + 2.1, 0, 0.07, '#ffd9a0', { glow: 0.5, detail: 8, ch: 'accent' }); b.light({ at: [0, h + 2.0, 0], color: '#ffc98a', power: 2, range: 5, ch: 'accent', shadow: false });
  sandTop(b, h + 1.12); for (const x of [-0.24, 0.24]) b.tube([[x, 0, 2.15], [x, h + 1.3, 1.62]], 0.025, STEEL, { ...m, sides: 5 }); const rungs = Math.round(h / 0.32); for (let i = 1; i <= rungs; i++) { const y = i * 0.32; b.box(0, y, 2.15 - (0.53 * y) / (h + 1.3), 0.48, 0.028, 0.028, STEEL, m); } for (let y = 2.4; y < h; y += 0.9) b.geo(new THREE.TorusGeometry(0.36, 0.014, 4, 12, PI).rotateX(HALF), 0, y, 2.15 - (0.53 * y) / (h + 1.3), STEEL, m);
  return [0.9, h + 1.35, 1.75];
}
function sandTop(b: SetBuilder, y: number): void { for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { b.box(-1.3 + i * 0.52, y, e * 1.55, 0.52, 0.15, 0.28, '#7a705a', { solid: false, grain: 'fabric', bevel: 0.06 }); b.box(e * 1.55, y, -1.3 + i * 0.52, 0.28, 0.15, 0.52, '#6f6752', { solid: false, grain: 'fabric', bevel: 0.06 }); } }
/** Arched hangar, opening toward +z at z = 0. `open` = width of the gap between the doors, `inside` lights it. */
export function hangar(b: SetBuilder, w: number, h: number, d: number, o: { open: number; name: string; color?: string; inside?: string }): void {
  const n = b.q === 'low' ? 8 : 14, arch = (r: number, up: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = PI * (1 - i / n); return [Math.cos(a) * r, up + Math.sin(a) * (h - up)]; }), base = 3.4, H = 5.2, c = o.color ?? '#5d646a', out = arch(w / 2, base);
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], rows = Math.max(3, Math.round(d / 3)); for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const [x, y] = out[i], e = Math.hypot(x / w, (y - base) / h) || 1; pos.push(x, y, (-d * j) / rows); nor.push(x / w / e, (y - base) / h / e, 0); if (j < rows && i < n) { const k = j * (n + 1) + i; idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setIndex(idx); b.geo(q, 0, 0, 0, '#4b5156', { grain: 'panel', finish: 'metal', scale: 0.3 });
  for (const k of [-1, 1]) b.box((k * w) / 2, 0, -d / 2, 0.25, base, d, c, { grain: 'panel', solid: true }); b.box(0, 0, -d, w, h * 0.92, 0.2, '#3a4046', { grain: 'panel', solid: true });
  b.extrude([[-w / 2, H], ...out.filter((p) => p[1] > H), [w / 2, H]], 0.18, 0, 0, -0.1, c, { grain: 'panel' }); b.extrude([[-w / 2 - 0.1, 0], [-w / 2 - 0.1, base], ...arch(w / 2 + 0.16, base), [w / 2 + 0.1, base], [w / 2 + 0.1, 0], [w / 2 - 0.15, 0], [w / 2 - 0.15, base], ...arch(w / 2 - 0.15, base).reverse(), [-w / 2 + 0.15, base], [-w / 2 + 0.15, 0]], 0.3, 0, 0, 0, '#3a4046', { grain: 'rust', finish: 'metal' }); b.box(0, H - 0.1, 0.12, w, 0.24, 0.2, '#33383d', m);
  const leaf = (w - o.open) / 4; for (const k of [-1, 1]) for (let i = 0; i < 2; i++) { const x = k * (o.open / 2 + leaf * (i + 0.5)), z = 0.1 - i * 0.14; b.box(x, 0.04, z, leaf - 0.04, H - 0.1, 0.09, i ? '#59626a' : '#626b72', { grain: 'panel', scale: 0.7, solid: true }); for (let r = 1; r < 4; r++) b.box(x, (H * r) / 4, z + 0.055, leaf - 0.06, 0.07, 0.03, '#444b51', m); for (const e of [-1, 1]) b.box(x + e * (leaf / 2 - 0.06), 0.04, z + 0.055, 0.07, H - 0.1, 0.03, '#444b51', m); b.paint(x, 0.35, z + 0.075, leaf - 0.15, 0.4, (cx, W, h2) => { for (let j = -1; j < 14; j++) { cx.fillStyle = j % 2 ? 'rgba(20,20,20,.75)' : 'rgba(190,150,50,.7)'; cx.beginPath(); cx.moveTo(j * h2, h2); cx.lineTo((j + 1) * h2, h2); cx.lineTo((j + 2) * h2, 0); cx.lineTo((j + 1) * h2, 0); cx.fill(); } }, { px: 26 }); }
  b.sign(o.name, 0, H + (h - H) * 0.45, 0.13, Math.min(6, w * 0.5), (h - H) * 0.5, { bg: null, fg: '#c9ccc6', px: 40 });
  if (o.inside) { ground(b, -w / 2 + 0.2, -d, w / 2 - 0.2, 0, 1.4, '#565b5f', { grain: 'concrete', finish: 'satin' }); b.light({ at: [0, h - 1.5, -d * 0.45], color: o.inside, power: 36, range: d * 1.5, ch: 'accent' }); b.box(0, h - 1.2, -d * 0.45, 3, 0.1, 0.5, o.inside, { solid: false, glow: 0.8, ch: 'accent' }); }
}
/** Olive tent roof on poles, w by d. Open sides. */
export function canopy(b: SetBuilder, w: number, d: number, h: number, color = '#565a45'): void {
  const r = h + 0.75; for (const x of [-1, 1]) for (const z of [-1, 1]) { b.cyl((x * w) / 2, 0, (z * d) / 2, 0.035, h, STEEL, { ...m, sides: 7 }); b.wall((x * w) / 2 - 0.06, (z * d) / 2 - 0.06, (x * w) / 2 + 0.06, (z * d) / 2 + 0.06); }
  for (const k of [-1, 1]) { const L = Math.hypot(d / 2 + 0.15, r - h), a = Math.atan2(r - h, d / 2 + 0.15); b.box(0, (h + r) / 2 - 0.02, (k * (d / 2 + 0.15)) / 2, w + 0.4, 0.035, L, color, { solid: false, occlude: true, grain: 'fabric', scale: 1.4, rotX: k * a }); for (let i = 0; i < Math.round(w / 0.5); i++) b.box(-w / 2 + 0.25 + i * 0.5, h - 0.24, k * (d / 2 + 0.15), 0.46, 0.26, 0.012, i % 2 ? color : '#4b4f3c', { solid: false, grain: 'fabric' }); }
}
/** Far-away people as simple dark figures. Much cheaper than real extras; only for crowds behind a fence. */
export function farPerson(b: SetBuilder, x: number, z: number, yaw: number, k = 1): void {
  const c = b.pick(['#2c333b', '#3b322e', '#38402f', '#443a45', '#2a3640', '#50483c', '#5a5550']); b.at(x, 0, z, yaw, () => { const n = { sides: 7, solid: false } as const; b.cyl(0, 0, 0, 0.13, 0.82, '#1e2227', n); b.cyl(0, 0.72, 0, 0.23, 0.72, c, { ...n, r2: 0.16, grain: 'fabric' }); b.sphere(0, 1.6, 0.02, 0.115, b.pick(['#b58f74', '#8d664c', '#c9a78c', '#6e4e3a']), { detail: 7, squash: 1.2 }); b.sphere(0, 1.64, -0.025, 0.122, b.pick(['#1d1815', '#3a2a1e', '#5a5650', c]), { detail: 7, squash: 1.05 }); if (b.rand() > 0.6) b.box(0.3, 0.3, 0.05, 0.2, 0.32, 0.36, '#3a3530', { ...s, bevel: 0.03 }); }, k);
}

// ------------------------------------------------------------------ sea and boats
export interface SeaLook { deep: string; sky: string; horizon: string; glint: string; power: number; /** height of the waves, 1 = normal */ chop: number }
/** kx, kz, speed, height */
const WAVES = [[0.21, 0.16, 0.95, 0.16], [-0.13, 0.27, 1.12, 0.12], [0.52, 0.41, 1.75, 0.045], [-0.61, 0.33, 2.05, 0.035]] as const;
/** Water height at a point, the same formula the shader uses. */
export function seaHeight(x: number, z: number, t: number, chop: number): number { let h = 0; for (const [a, c, w, k] of WAVES) h += Math.sin(a * x + c * z + w * t) * k; return h * chop * (0.4 + 0.6 * smooth(6, 60, z)); }
const smooth = (a: number, c: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (c - a))); return t * t * (3 - 2 * t); };
/** Open sea for z > 0 (a stone edge at z = 0) at height y. `glow` is the direction of the moon or the dawn. Returns the current chop. */
export function sea(b: SetBuilder, y: number, x0: number, x1: number, z1: number, glow: V3, looks: Record<string, SeaLook>): { chop: number } {
  const low = b.q === 'low', nx = low ? 44 : 100, nz = low ? 40 : 96, p: number[] = [], idx: number[] = [], st = { chop: 1 };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = (i / nx) * 2 - 1, v = j / nz; p.push((x0 + x1) / 2 + ((x1 - x0) / 2) * Math.sign(u) * Math.abs(u) ** 2.3, y, z1 * v ** 2.6); if (i < nx && j < nz) { const k = j * (nx + 1) + i; idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(idx);
  const C = () => ({ value: new THREE.Color() }), U = { uT: { value: 0 }, uDeep: C(), uSkyC: C(), uHor: C(), uGl: C(), uChop: { value: 1 }, uMoon: { value: new THREE.Vector3(...glow).normalize() }, uFlash: { value: b.u.uCh.value[2] } };
  const V = WAVES.map(([a, c, w, k]) => `{ float f = ${a.toFixed(3)}*p.x+${c.toFixed(3)}*p.z+${w.toFixed(3)}*uT; h += sin(f)*${k.toFixed(3)}; d += vec2(${a.toFixed(3)},${c.toFixed(3)})*cos(f)*${k.toFixed(3)}; }`).join('');
  const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ fog: true, uniforms: fogged(U),
    vertexShader: `uniform float uT, uChop; varying vec3 vW; varying vec2 vD; ${FOG_V} void main(){ vec3 p = position; float h = 0.; vec2 d = vec2(0.); ${V} float a = uChop*(.4+.6*smoothstep(6.,60.,p.z)); p.y += h*a; vD = d*a; vW = p; vec4 mvPosition = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform float uT, uChop; uniform vec3 uDeep, uSkyC, uHor, uGl, uMoon, uFlash; varying vec3 vW; varying vec2 vD; ${FOG_F} ${NOISE}
float rip(vec2 p){ return vn(p*.9+vec2(uT*.35,uT*.22))*.55 + vn(p*2.3-vec2(uT*.5,uT*.18))*.3${low ? '' : ' + vn(p*5.7+vec2(-uT*.7,uT*.6))*.15'}; }
void main(){ vec3 V = cameraPosition-vW; float L = length(V); V /= L; float e = .06+L*.004, k = (.55*uChop+.1)/(1.+L*.012); vec2 q = vW.xz; float r0 = rip(q); vec2 dn = vec2(rip(q+vec2(e,0.))-r0, rip(q+vec2(0.,e))-r0)/e*k*.55;
vec3 N = normalize(vec3(-vD.x*1.3-dn.x, 1., -vD.y*1.3-dn.y)); float F = .025+.975*pow(1.-max(dot(N,V),0.),5.); vec3 R = reflect(-V,N); R.y = abs(R.y);
vec3 c = uDeep*(.55+r0*.7) + mix(uHor,uSkyC,smoothstep(.02,.45,R.y))*F; float m = max(dot(R,uMoon),0.); c += uGl*(pow(m,mix(420.,90.,smoothstep(10.,160.,L)))*5. + pow(m,26.)*.3 + pow(m,6.)*.04); c += uFlash*F*.35;
float wall = smoothstep(1.1,.0,vW.z-(r0-.5)*1.4-.15*sin(uT*.9+vW.x*.6)); float fm = wall*smoothstep(.42,.75,vn(q*3.1+vec2(0.,uT*.5))*.6+r0*.55); float cap = smoothstep(.62,.95,r0+vn(q*.35+uT*.12)*.42)*smoothstep(12.,45.,vW.z)*max(0.,uChop-.75)*.9; c += (uSkyC*1.6+uHor*.7+uDeep)*(fm*.55+cap*.5);
gl_FragColor = vec4(c,1.);${OUT}#include <fog_fragment>\n}` }));
  o.frustumCulled = false; b.add(o);
  b.onMood((k) => { const q = looks[k] ?? Object.values(looks)[0]; U.uDeep.value.set(q.deep); U.uSkyC.value.set(q.sky); U.uHor.value.set(q.horizon); U.uGl.value.set(q.glint).multiplyScalar(q.power); U.uChop.value = st.chop = q.chop; });
  b.each((_d, t) => { U.uT.value = t; }); return st;
}

export interface BoatOpts { L: number; W: number; hull: string; trim: string; name: string; /** wheelhouse */ cabin?: boolean; lit?: boolean; mast?: boolean; tarp?: boolean }
/** A wooden boat, bow toward +z, water line at y = 0. Build it inside a `b.mover`. */
export function boat(b: SetBuilder, o: BoatOpts): void {
  const { L, W } = o, low = b.q === 'low', ns = low ? 9 : 18, nv = low ? 5 : 8, big = o.cabin ?? false, F = big ? 1.15 : 0.45, dip = big ? 0.75 : 0.28;
  const half = (t: number) => (W / 2) * (t < 0.5 ? 0.82 + 0.18 * Math.sin((t / 0.5) * HALF) : Math.max(0.02, Math.cos(((t - 0.5) / 0.5) * HALF) ** 0.62)), sheer = (t: number) => F * (0.88 + 0.12 * (1 - t)) + F * 0.75 * Math.max(0, t - 0.35) ** 2, keel = (t: number) => -dip * (1 - Math.max(0, (t - 0.72) / 0.28) ** 2 * 1.35);
  const pt = (t: number, v: number, e: number, inset = 0): V3 => { const h = Math.max(0.01, half(t) - inset); return [e * h * v ** 0.42, keel(t) + (sheer(t) - keel(t)) * v, -L / 2 + L * t + (t > 0.9 ? v * 0.25 * (t - 0.9) * 10 : 0)]; };
  const skin = (v0: number, v1: number, inset: number, flip: boolean, color: string, k: Look, rows = nv) => { for (const e of [1, -1]) { const p: number[] = [], ix: number[] = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= ns; i++) { p.push(...pt(i / ns, v0 + ((v1 - v0) * j) / rows, e, inset)); if (i < ns && j < rows) { const a = j * (ns + 1) + i, q = [a, a + 1, a + ns + 1, a + 1, a + ns + 2, a + ns + 1]; if (e > 0 !== flip) q.reverse(); ix.push(...q); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); b.geo(q, 0, 0, 0, color, k); } };
  const wood: Look = { grain: 'wood', scale: 0.8, finish: 'satin' }; skin(0, 0.52, 0, false, '#5a2c24', wood, Math.max(2, nv - 2)); skin(0.52, 0.86, 0, false, o.hull, wood, 3); skin(0.86, 1, -0.012, false, o.trim, wood, 1); const deck = big ? 0.72 : 0.5; skin(deck - 0.04, 1, 0.07, true, '#8d8672', wood, 2);
  { const p: number[] = [], ix: number[] = []; for (let i = 0; i <= ns; i++) { const a = pt(i / ns, deck, 1, 0.05), c = pt(i / ns, deck, -1, 0.05); p.push(...a, ...c); if (i < ns) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); if (q.attributes.normal.getY(0) < 0) { ix.reverse(); q.setIndex(ix); q.computeVertexNormals(); } b.geo(q, 0, 0, 0, '#6f6450', wood); }
  for (const e of [1, -1]) { b.tube(Array.from({ length: ns + 1 }, (_, i) => pt(i / ns, 1, e, 0.02)), big ? 0.045 : 0.03, '#7a5c3c', { ...s, grain: 'wood', sides: 5 }); } b.box(0, keel(0) + 0.1, -L / 2 - 0.01, W * 0.8, sheer(0) - keel(0) - 0.14, 0.05, o.hull, { ...wood, solid: false }); const dy = keel(0.4) + (sheer(0.4) - keel(0.4)) * deck;
  for (const e of [1, -1]) if (o.name) { const q = pt(0.74, 0.8, e, -0.035), r = pt(0.62, 0.8, e, -0.035); b.sign(o.name, (q[0] + r[0]) / 2 + e * 0.03, q[1] - 0.02, (q[2] + r[2]) / 2, Math.min(1.9, L * 0.2), 0.24, { rotY: e * HALF - Math.atan2(r[0] * e - q[0] * e, q[2] - r[2]) * e * 1, bg: null, fg: '#e8e2d0', px: 90 }); }
  if (!big) { for (const t of [0.25, 0.5, 0.7]) b.box(0, dy + 0.24, -L / 2 + L * t, half(t) * 1.86, 0.035, 0.24, '#8a7354', { ...s, grain: 'wood' }); if (o.tarp) b.geo(new THREE.SphereGeometry(1, 12, 6, 0, PI * 2, 0, HALF).scale(W * 0.44, 0.4, L * 0.3), 0, dy + 0.2, -L * 0.12, '#38505c', { grain: 'fabric' }); else for (const e of [-0.16, 0.16]) b.tube([[e, dy + 0.3, -L * 0.36], [e * 1.6, dy + 0.34, L * 0.24]], 0.02, '#9a8156', { ...s, sides: 5 }); return; }
  // wheelhouse near the stern
  const wz = -L * 0.2, wd = L * 0.24, ww = W * 0.56, top = dy + 2.05; b.box(0, dy, wz, ww, 1.15, wd, '#cfc9b8', { ...wood, solid: false }); for (const x of [-1, 1]) for (const z of [-1, 0, 1]) b.box(x * (ww / 2 - 0.05), dy + 1.15, wz + z * (wd / 2 - 0.05), 0.1, 0.78, 0.1, '#cfc9b8', s); b.box(0, dy + 1.15, wz - wd / 2 + 0.03, ww, 0.78, 0.05, '#cfc9b8', s); b.box(0, top - 0.14, wz + 0.05, ww + 0.26, 0.09, wd + 0.4, o.trim, { ...s, bevel: 0.03 });
  const glow: Look = o.lit ? { glow: 0.16, ch: 'accent' } : {}, gc = o.lit ? '#ffc477' : PANE; for (const x of [-1, 1]) b.box(x * (ww / 2 - 0.045), dy + 1.17, wz, 0.02, 0.74, wd - 0.12, gc, { ...g, ...glow }); b.box(0, dy + 1.17, wz + wd / 2 - 0.045, ww - 0.12, 0.74, 0.02, gc, { ...g, ...glow }); b.box(0, dy + 1.17, wz + wd / 2 - 0.03, 0.05, 0.74, 0.03, '#cfc9b8', s); b.box(ww / 2 + 0.005, dy + 0.1, wz - wd * 0.2, 0.02, 1.7, 0.56, o.trim, { ...s, grain: 'wood' });
  b.cyl(ww * 0.3, top - 0.05, wz - wd * 0.3, 0.06, 0.6, '#1e2023', { ...m, sides: 8 }); b.box(0, dy, L * 0.12, 0.9, 0.35, 0.9, '#7a6a50', { ...wood, solid: false }); for (const [x, z] of [[-0.62, 0.2], [0.55, 0.28]]) b.box(x * W * 0.45, dy, L * z, 0.5, 0.26, 0.36, '#3e5a63', { ...s, rotY: x }); b.cyl(0, dy, L * 0.34, 0.09, 0.4, IRON, { ...m, sides: 8 }); b.cyl(0, dy + 0.38, L * 0.34, 0.16, 0.06, IRON, { ...m, sides: 8 });
  for (const e of [1, -1]) for (const t of [0.3, 0.52]) { const p = pt(t, 0.72, e, -0.12); b.geo(new THREE.TorusGeometry(0.22, 0.085, 6, 12).rotateY(HALF), p[0], p[1], p[2], RUBBER, {}); }
  if (o.mast) { const mz = L * 0.02, mt = dy + L * 0.62; b.cyl(0, dy, mz, 0.075, L * 0.62, '#8a6d48', { ...s, grain: 'wood', r2: 0.045, sides: 8 }); b.tube([[0, dy + 1.5, mz], [0, dy + 2.9, mz + L * 0.33]], 0.04, '#8a6d48', { ...s, sides: 6 }); for (const p of [[0, sheer(1), L * 0.49], [0, sheer(0), -L * 0.49], [W * 0.46, F, mz - 0.3], [-W * 0.46, F, mz - 0.3], [0, dy + 2.9, mz + L * 0.33]] as V3[]) b.tube([[0, mt - 0.1, mz], p], 0.008, '#1b1c1e', { ...s, sides: 4 }); b.sphere(0, mt + 0.05, mz, 0.05, '#fff2d0', { glow: o.lit ? 0.9 : 0, detail: 6, ch: 'accent' }); }
}
