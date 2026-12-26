// Shared props for the industrial places: Ironhaven (yard and warehouse) and the tunnel under Blackridge.
// Trucks, storage tanks, racks and their loads, cabinets, mesh, and water that really mirrors the lamps.
import * as THREE from 'three';
import { CHANNELS, col, type Channel, type Look, type SetBuilder, type V3 } from '../kit';
import { bar, cbox, FONT, rod, smudge, stamp, torus, type Stamp } from './ruins';

const PI = Math.PI;
type C2 = CanvasRenderingContext2D;
const M: Look = { finish: 'metal' }, S: Look = { finish: 'satin' };

// ------------------------------------------------------------------ helpers
/** Invisible block in the current frame: stops the player, and hides light and sight behind it. */
export function mass(b: SetBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, o: { solid?: boolean; occlude?: boolean } = {}): void {
  const P = [b.world(x0, y0, z0), b.world(x1, y0, z0), b.world(x0, y0, z1), b.world(x1, y1, z1)], x = P.map((p) => p.x), z = P.map((p) => p.z), A = [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)];
  if (o.solid ?? true) b.colliders.push({ x0: A[0], z0: A[1], x1: A[2], z1: A[3] });
  if (o.occlude ?? true) b.occluders.push(new THREE.Box3(new THREE.Vector3(A[0] + 0.03, P[0].y, A[1] + 0.03), new THREE.Vector3(A[2] - 0.03, P[3].y - 0.02, A[3] - 0.03)));
}
/** A flat drawing on the floor. */
export const floorPaint = (b: SetBuilder, x: number, y: number, z: number, w: number, d: number, draw: (c: C2, w: number, h: number) => void, px = 40, yaw = 0, o: Look = {}): void => b.paint(x, y, z, w, d, draw, { rotX: -PI / 2, rotY: yaw, px, ...o });
/** Letters sprayed or stencilled on a surface. */
export const stencil = (b: SetBuilder, text: string, x: number, y: number, z: number, w: number, h: number, color: string, o: Look & { px?: number; worn?: number } = {}): void => b.paint(x, y, z, w, h, (c, W, H) => {
  let fs = H * 0.86; c.font = `700 ${fs}px ${FONT}`; const m = c.measureText(text).width; if (m > W * 0.96) { fs *= (W * 0.96) / m; c.font = `700 ${fs}px ${FONT}`; } c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H * 0.54);
  c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 90 * (o.worn ?? 0.6); i++) { c.globalAlpha = b.rand(0.2, 0.9); c.fillRect(b.rand(0, W), b.rand(0, H), b.rand(1, H * 0.12), b.rand(1, H * 0.05)); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}, { px: 90, ...o });

// ------------------------------------------------------------------ water that mirrors the lamps
export interface Pool { x: number; z: number; rx: number; rz: number; yaw?: number }
/**
 * Puddles in one draw call. Every pixel looks up which lamps it mirrors, so the reflections slide over the floor when the camera moves.
 * Lamps are taken from the lamps with a halo that the set has built so far, so call it last. `ripple` can be changed at any time.
 */
export function pools(b: SetBuilder, list: Pool[], o: { y?: number; ripple?: number; tint?: string; sky?: number; max?: number } = {}): { ripple: { value: number } } {
  const N = Math.min(b.halos.length, b.q === 'low' ? 10 : (o.max ?? 20)), pos: number[] = [], uv: number[] = [], sd: number[] = [], idx: number[] = [], y = o.y ?? 0.012;
  for (const p of list) { const a = p.yaw ?? 0, i = pos.length / 3, s = b.rand(0, 40); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const w = b.world(p.x + (u * p.rx * Math.cos(a) + v * p.rz * Math.sin(a)) * 1.25, y, p.z + (-u * p.rx * Math.sin(a) + v * p.rz * Math.cos(a)) * 1.25); pos.push(w.x, w.y, w.z); uv.push(u * 1.25, v * 1.25); sd.push(s, Math.max(p.rx, p.rz)); } idx.push(i, i + 2, i + 1, i, i + 3, i + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(sd, 2)); g.setIndex(idx);
  const lamps = [...b.halos].sort((p, q) => q.size - p.size).slice(0, N), ripple = { value: o.ripple ?? 0.3 }, T = { value: 0 };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uT: T, uR: ripple, uE: b.u.uChE, uSky: b.u.uSky, uTint: { value: col(o.tint ?? '#0a0d10').clone() }, uK: { value: o.sky ?? 1 }, uL: { value: lamps.map((l) => new THREE.Vector4(l.p.x, l.p.y, l.p.z, l.ch)) }, uC: { value: lamps.map((l) => l.col.clone().multiplyScalar(0.55 + l.size * 0.35)) } },
    vertexShader: 'attribute vec2 aS; varying vec3 vW; varying vec2 vU,vS; void main(){ vW=position; vU=uv; vS=aS; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vW; varying vec2 vU,vS; uniform float uT,uR,uK,uE[4]; uniform vec3 uSky,uTint; uniform vec4 uL[${N}]; uniform vec3 uC[${N}];
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
vec2 rings(vec2 p){ vec2 s=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(1.3+float(k)*.7)+float(k)*7.3, c=floor(q); float r=h2(c+float(k)*3.1), l=fract(uT*(.55+r*.5)+r*9.); vec2 d=fract(q)-.5-(vec2(r,fract(r*17.))-.5)*.5; float e=length(d), w=sin((e-l*.6)*46.)*exp(-abs(e-l*.6)*24.)*(1.-l); s+=d/max(e,.01)*w; } return s; }
void main(){ float ed=length(vU)+(n2(vU*vS.y*1.4+vS.x)-.5)*.75+(n2(vU*vS.y*4.+vS.x)-.5)*.2, a=smoothstep(.98,.86,ed); if(a<.01) discard;
vec2 q=vW.xz; vec2 g=(vec2(n2(q*2.1+uT*.35),n2(q*2.1+9.-uT*.3))-.5)*.05*(.4+uR)+rings(q)*.13*uR; vec3 N=normalize(vec3(g.x,1.,g.y)), V=normalize(vW-cameraPosition), R=reflect(V,N); R.y=abs(R.y);
float fr=.05+.95*pow(1.-clamp(-V.y,0.,1.),4.); vec3 c=uTint*.5+uSky*fr*.55*uK;
for(int i=0;i<${N};i++){ vec3 d=uL[i].xyz-vW; float L=length(d); d/=L; float e=uE[int(uL[i].w+.5)]; vec3 s=R-d*dot(R,d); float up=s.y, sd=length(s.xz-normalize(d.xz+1e-4)*dot(s.xz,normalize(d.xz+1e-4))); float k=step(0.,dot(R,d))*exp(-sd*sd*260.)*exp(-up*up*30.); float t=step(0.,dot(R,d))*exp(-dot(s,s)*900.); c+=uC[i]*min(e,1.6)*(k*.34+t*2.2)*fr*smoothstep(26.,3.,L)*1.5; }
gl_FragColor=vec4(c,a*(.45+.55*fr));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o3 = new THREE.Mesh(g, m); o3.frustumCulled = false; o3.renderOrder = 2; b.add(o3); b.each((_d, t) => { T.value = t; }); return { ripple };
}

/** Many tiny lamps that blink by themselves, in one draw call. */
export function blinkers(b: SetBuilder, list: { at: V3; color: string; rate?: number }[], ch: Channel, size = 0.03): void {
  const g = new THREE.BufferGeometry(), p: number[] = [], c: number[] = [], r: number[] = []; for (const l of list) { const w = b.world(...l.at), k = col(l.color); p.push(w.x, w.y, w.z); c.push(k.r, k.g, k.b); r.push(l.rate ?? 1, b.rand(0, 50)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 2)); const T = { value: 0 };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: T, uE: b.u.uChE }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 aC; attribute vec2 aR; uniform float uT,uE[4]; varying vec3 vC; float h(float x){ return fract(sin(x*127.1)*43758.5453); } void main(){ float on = aR.x<=0. ? 1. : step(.42,h(floor(uT*aR.x*3.+aR.y)+aR.y)); vC=aC*(.12+on*1.9)*min(uE[${CHANNELS.indexOf(ch)}],1.5); vec4 mv=modelViewMatrix*vec4(position,1.); mv.z+=.02; gl_Position=projectionMatrix*mv; gl_PointSize=clamp(${(size * 900).toFixed(1)}/max(.4,-mv.z),1.6,16.); }`, fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*smoothstep(1.,.35,d),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 5; b.add(m); b.each((_d, t) => { T.value = t; });
}
/** A red beacon with a mirror that turns. The baked light pulses with its channel, the visible beam turns. */
export function beacon(b: SetBuilder, at: V3[], ch: Channel = 'alarm', len = 5, color = '#ff2a18'): void {
  for (const [x, y, z] of at) { b.cyl(x, y - 0.1, z, 0.09, 0.05, '#23272a', { sides: 10, solid: false }); b.cyl(x, y - 0.05, z, 0.065, 0.13, color, { r2: 0.05, sides: 10, glow: 0.5, ch, solid: false }); }
  const pos: number[] = [], a: number[] = []; for (const p of at) { const w = b.world(...p); for (const s of [0, PI]) for (const [u, v] of [[0, 0], [1, -1], [1, 1]]) { pos.push(w.x, w.y, w.z); a.push(u, v, s); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 3)); const T = { value: 0 };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: T, uE: b.u.uCh, uC: { value: col(color).clone() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: `attribute vec3 aA; uniform float uT; varying float vL,vS; void main(){ float r=uT*3.4+aA.z+position.x; vec3 w=position+vec3(cos(r),0.,sin(r))*aA.x*${len.toFixed(1)}+vec3(0.,aA.y*${(len * 0.11).toFixed(2)},0.)*aA.x; vL=aA.x; vS=aA.y; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, fragmentShader: `varying float vL,vS; uniform vec3 uC,uE[4]; void main(){ float e=max(uE[${CHANNELS.indexOf(ch)}].r,0.); gl_FragColor=vec4(uC*step(.02,e)*(1.-vL)*(1.-vL)*.55*smoothstep(1.,.2,abs(vS)/max(vL,.01)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  m.frustumCulled = false; m.renderOrder = 5; b.add(m); b.each((_d, t) => { T.value = t; m.visible = b.u.uCh.value[CHANNELS.indexOf(ch)].r > 0.01; });
}

// ------------------------------------------------------------------ vehicles (front looks to +z, origin on the ground under the nose)
export function roadWheel(b: SetBuilder, x: number, z: number, r = 0.5, w = 0.3, rim = '#7d848a', y = r): void {
  b.lathe([[r * 0.58, -w / 2], [r * 0.9, -w / 2], [r, -w * 0.36], [r, w * 0.36], [r * 0.9, w / 2], [r * 0.58, w / 2]], x, y, z, '#141618', { rotZ: PI / 2, sides: 20, grain: 'leather' });
  b.lathe([[0.01, -w * 0.3], [r * 0.22, -w * 0.34], [r * 0.3, -w * 0.12], [r * 0.6, -w * 0.4]], x, y, z, rim, { ...S, rotZ: PI / 2, sides: 12, grain: 'rust' }); b.lathe([[r * 0.6, w * 0.4], [r * 0.3, w * 0.12], [r * 0.22, w * 0.34], [0.01, w * 0.3]], x, y, z, rim, { ...S, rotZ: PI / 2, sides: 12, grain: 'rust' });
}
export interface CabOpts { color?: string; chassis?: number; lamps?: Channel | null; power?: number; dirt?: string }
/** Heavy truck: cab over the engine, with the frame behind it. chassis = length of the frame. */
export function truck(b: SetBuilder, o: CabOpts = {}): void {
  const c = o.color ?? '#5b6b72', L = o.chassis ?? 6.5, dk = '#17191b', hi = b.q !== 'low', G: Look = { ...S, grain: 'rust', scale: 0.8 };
  b.box(0, 0.95, -1.05, 2.42, 1.05, 2.05, c, { ...G, bevel: 0.07, solid: false }); b.box(0, 1.94, -1.1, 2.36, 1.12, 1.94, c, { ...G, bevel: 0.1, solid: false }); cbox(b, 0, 3.04, -1.15, 1.9, 0.12, 1.3, c, { ...G, r: 0.05 });
  cbox(b, 0, 2.05, -0.13, 2.1, 0.78, 0.05, '#0c1216', { finish: 'gloss', r: 0.02 }); bar(b, [0, 2.06, -0.09], [0, 2.8, -0.09], 0.035, dk); for (const s of [-1, 1]) { cbox(b, s * 1.185, 2.12, -0.72, 0.02, 0.62, 0.8, '#0c1216', { finish: 'gloss', r: 0.005 }); bar(b, [s * 0.55, 2.03, -0.08], [s * 0.1, 2.32, -0.085], 0.018, dk); }
  cbox(b, 0, 2.86, 0.02, 2.2, 0.16, 0.3, dk, { rotX: 0.2 }); for (const x of [-0.8, -0.3, 0.3, 0.8]) cbox(b, x, 3.12, -0.45, 0.12, 0.05, 0.08, '#c9791f', { finish: 'gloss' });
  cbox(b, 0, 1.12, -0.01, 1.62, 0.76, 0.06, dk); if (hi) for (let i = 0; i < 6; i++) cbox(b, 0, 1.18 + i * 0.115, 0.03, 1.54, 0.045, 0.03, '#59616a', M);
  b.box(0, 0.42, -0.14, 2.46, 0.52, 0.42, '#2b3034', { ...G, bevel: 0.06, solid: false }); cbox(b, 0, 0.56, 0.075, 0.55, 0.13, 0.015, '#c8c6b2'); for (const s of [-1, 1]) { cbox(b, s * 0.93, 0.66, 0.06, 0.36, 0.2, 0.04, '#eaf2ff', { glow: o.lamps ? 0.95 : 0.0, ch: o.lamps ?? 'main', finish: 'gloss', r: 0.02 }); cbox(b, s * 1.12, 0.92, 0.0, 0.14, 0.12, 0.06, '#c9791f', { finish: 'gloss' }); if (o.lamps) { b.light({ at: [s * 0.93, 0.76, 0.35], aim: [s * 1.1, 0.35, 7], angle: 0.42, color: '#dfeaff', power: o.power ?? 9, range: 15, ch: o.lamps, halo: 1.5, shadow: false }); b.shaft([s * 0.93, 0.76, 0.12], [s * 1.15, 0.42, 5.5], 0.3, 0.2, '#cfdcf4', 0.14, o.lamps, 5); }
    for (const [y, d] of [[0.5, 0.42], [0.86, 0.34]]) cbox(b, s * 1.17, y, -0.72, 0.16, 0.05, d + 0.12, '#30353a', M); bar(b, [s * 1.2, 1.6, -0.24], [s * 1.2, 2.7, -0.24], 0.03, dk); bar(b, [s * 1.2, 2.62, -0.24], [s * 1.46, 2.62, -0.1], 0.03, dk); cbox(b, s * 1.47, 2.02, -0.1, 0.2, 0.6, 0.08, dk, { r: 0.03 });
    cbox(b, s * 1.212, 1.02, -0.72, 0.008, 1.06, 0.02, '#101214'); cbox(b, s * 1.212, 1.02, -0.29, 0.008, 1.7, 0.014, '#101214'); cbox(b, s * 1.212, 1.02, -1.18, 0.008, 1.7, 0.014, '#101214'); cbox(b, s * 1.225, 1.62, -1.06, 0.03, 0.04, 0.16, '#90979c', M);
    roadWheel(b, s * 1.05, -1.35, 0.5, 0.3); cbox(b, s * 1.08, 0.94, -1.35, 0.4, 0.14, 1.24, dk, { r: 0.05 }); bar(b, [s * 0.4, 0.92, -1.9], [s * 0.4, 0.92, -L], 0.1, '#26292c', { t2: 0.24 });
    for (const z of [-L + 0.75, -L + 2.05]) if (L > 4) { roadWheel(b, s * 0.98, z, 0.5, 0.52); } }
  b.cyl(1.0, 1.0, -2.35, 0.08, 2.5, '#5d6267', { ...M, sides: 10, solid: false, grain: 'rust' }); b.cyl(-0.95, 0.6, -2.95, 0.34, 1.1, '#767d83', { ...M, rotX: PI / 2, sides: 14, solid: false, grain: 'rust' });
  if (hi) for (const s of [-1, 1]) b.paint(s * 1.226, 1.38, -0.85, 1.4, 0.86, (k, w, h) => { smudge(k, w, h, o.dirt ?? '40,30,20', 12, 0.55, () => b.rand()); }, { rotY: (s * PI) / 2, px: 40 });
  mass(b, -1.25, 0.3, -Math.max(2.4, L), 1.25, 1.1, 0.12); mass(b, -1.2, 1, -2.1, 1.2, 3.0, 0, { solid: false });
}
/** Steel cylinder for fuel on wheels, behind a truck. Same frame as `truck`: it starts at z and runs back. */
export function tankTrailer(b: SetBuilder, z: number, len: number, color: string, text?: string): void {
  const g = new THREE.CylinderGeometry(1.12, 1.12, len, b.q === 'low' ? 14 : 24, Math.max(2, Math.round(len / b.cell / 1.5)), true); g.rotateX(PI / 2); g.scale(1.08, 0.88, 1); b.geo(g, 0, 2.18, z - len / 2, color, { finish: 'metal', grain: 'rust', scale: 0.5 });
  for (const e of [0, 1]) { const s = new THREE.SphereGeometry(1.12, b.q === 'low' ? 14 : 24, 6, 0, PI * 2, 0, PI / 2); s.rotateX(e ? -PI / 2 : PI / 2); s.scale(1.08, 0.88, 0.28); b.geo(s, 0, 2.18, z - len * e, color, { finish: 'metal', grain: 'rust', scale: 0.5 }); }
  for (let i = 0; i <= 4; i++) { const t = new THREE.TorusGeometry(1.13, 0.035, 5, b.q === 'low' ? 14 : 26); t.scale(1.08, 0.88, 1); b.geo(t, 0, 2.18, z - 0.1 - ((len - 0.2) * i) / 4, '#4b5157', M); }
  for (let i = 0; i < 3; i++) { const q = z - len * (0.2 + i * 0.3); b.cyl(0, 3.12, q, 0.26, 0.12, '#596067', { ...M, sides: 14, solid: false }); b.cyl(0, 3.24, q, 0.2, 0.04, '#33383c', { ...M, sides: 14, solid: false }); }
  cbox(b, 0.62, 3.0, z - len / 2, 0.4, 0.04, len * 0.92, '#3a3f43', M); for (const s of [0, 1]) bar(b, [0.85, 3.6, z - 0.4], [0.85, 3.6, z - len + 0.4], 0.03, '#8b9196', M); for (let i = 0; i < 5; i++) bar(b, [0.85, 3.0, z - 0.4 - ((len - 0.8) * i) / 4], [0.85, 3.6, z - 0.4 - ((len - 0.8) * i) / 4], 0.03, '#8b9196', M);
  for (const s of [-0.18, 0.18]) bar(b, [s + 0.5, 0.7, z - len - 0.18], [s + 0.5, 3.6, z - len - 0.18], 0.035, '#8b9196', M); for (let y = 0.9; y < 3.2; y += 0.32) bar(b, [0.32, y, z - len - 0.18], [0.68, y, z - len - 0.18], 0.025, '#8b9196', { ...M, seg: 1 });
  bar(b, [0, 1.12, z], [0, 1.12, z - len], 0.9, '#25282b', { t2: 0.16 }); for (const s of [-1, 1]) { bar(b, [s * 0.4, 0.92, z], [s * 0.4, 0.92, z - len], 0.1, '#26292c', { t2: 0.22 }); cbox(b, s * 1.05, 0.62, z - len + 0.05, 0.3, 0.16, 0.05, '#8d1512', { finish: 'gloss' }); cbox(b, s * 1.12, 0.65, z - len * 0.48, 0.18, 0.5, 1.6, '#4b5157', { ...S, grain: 'rust' }); }
  if (text) for (const s of [-1, 1]) stencil(b, text, s * 1.225, 2.2, z - len * 0.45, len * 0.55, 0.62, '#20262a', { rotY: (s * PI) / 2, px: 60 });
  mass(b, -1.25, 0.3, z - len - 0.25, 1.25, 3.1, z);
}
/** Forklift, forks towards +z. */
export function forklift(b: SetBuilder, color = '#b58322', lift = 0.12): void {
  const dk = '#1a1c1e', G: Look = { ...S, grain: 'rust' }; b.box(0, 0.32, -0.55, 1.05, 0.62, 1.5, color, { ...G, bevel: 0.07, solid: false }); b.box(0, 0.3, -1.28, 1.08, 0.82, 0.4, color, { ...G, bevel: 0.1, solid: false }); cbox(b, 0, 0.93, -0.86, 0.52, 0.12, 0.5, dk, { r: 0.04, grain: 'leather' }); cbox(b, 0, 1.0, -1.12, 0.5, 0.46, 0.12, dk, { r: 0.05, grain: 'leather', rotX: -0.12 });
  for (const s of [-1, 1]) { roadWheel(b, s * 0.45, 0.12, 0.33, 0.24); roadWheel(b, s * 0.45, -1.12, 0.26, 0.2); bar(b, [s * 0.46, 0.9, 0.1], [s * 0.42, 2.12, -0.2], 0.06, dk); bar(b, [s * 0.46, 0.9, -1.3], [s * 0.42, 2.12, -1.12], 0.06, dk); bar(b, [s * 0.42, 2.12, -0.2], [s * 0.42, 2.12, -1.12], 0.06, dk); bar(b, [s * 0.3, 0.12, 0.52], [s * 0.3, 2.35, 0.5], 0.09, '#2a2d30', { ...M, t2: 0.14 }); cbox(b, s * 0.26, lift, 1.12, 0.12, 0.045, 1.08, '#4a4f53', M); cbox(b, s * 0.26, lift, 0.61, 0.12, 0.6, 0.045, '#4a4f53', M); }
  for (let i = 0; i < 5; i++) bar(b, [-0.42, 2.13, -0.25 - i * 0.2], [0.42, 2.13, -0.25 - i * 0.2], 0.035, dk, { seg: 1 }); for (const y of [0.5, 1.4, 2.32]) bar(b, [-0.3, y, 0.55], [0.3, y, 0.55], 0.07, '#2a2d30', M); torus(b, 0, 1.12, -0.28, 0.17, 0.016, dk, { rotX: -0.7, seg: 16 }); rod(b, [0, 0.7, -0.05], [0, 1.1, -0.27], 0.025, dk);
  cbox(b, 0.3, 2.16, -0.9, 0.09, 0.09, 0.09, '#c9791f', { finish: 'gloss' }); mass(b, -0.55, 0.3, -1.5, 0.55, 1.0, 0.6);
}
/** Closed black van. */
export function van(b: SetBuilder, color = '#0f1114'): void {
  const G: Look = { finish: 'gloss' }; b.box(0, 0.42, -2.6, 1.9, 0.82, 4.9, color, { ...G, bevel: 0.1, solid: false }); b.box(0, 1.2, -3.05, 1.84, 1.02, 4.0, color, { ...G, bevel: 0.14, solid: false }); cbox(b, 0, 1.2, -0.72, 1.7, 0.85, 0.05, '#1a222a', { ...G, rotX: -0.62 }); b.box(0, 1.12, -0.72, 1.82, 0.16, 1.0, color, { ...G, bevel: 0.06, solid: false }); cbox(b, 0, 0.36, -0.16, 1.92, 0.3, 0.22, '#1b1e21', { r: 0.06 });
  for (const s of [-1, 1]) { roadWheel(b, s * 0.84, -0.95, 0.35, 0.22, '#5d6469'); roadWheel(b, s * 0.84, -4.1, 0.35, 0.22, '#5d6469'); cbox(b, s * 0.7, 0.78, -0.13, 0.36, 0.17, 0.06, '#8d99a5', G); cbox(b, s * 0.93, 1.42, -1.55, 0.02, 0.5, 0.75, '#1a222a', G); cbox(b, s * 0.97, 0.98, -2.2, 0.012, 0.03, 2.6, '#23272b'); }
  mass(b, -0.98, 0.3, -5.1, 0.98, 2.2, 0);
}
/** Steel freight box along x, doors at the +x end. */
export function container(b: SetBuilder, len: number, color: string, o: { text?: string; y?: number; solid?: boolean } = {}): void {
  const y = o.y ?? 0, h = 2.59, w = 2.44, G: Look = { ...S, grain: 'rust', scale: 0.5 }, n = Math.round(len / (b.q === 'high' ? 0.28 : 0.42)); b.box(0, y, 0, len, h, w, color, { ...G, solid: o.solid ?? true, occlude: true });
  if (b.q !== 'low') for (const s of [-1, 1]) for (let i = 1; i < n; i++) cbox(b, -len / 2 + (len * i) / n, y + 0.16, s * (w / 2 + 0.012), (len / n) * 0.5, h - 0.32, 0.045, color, { ...G, r: 0.02 });
  for (const s of [-1, 1]) { for (const yy of [0, h - 0.14]) b.box(0, y + yy, s * (w / 2 + 0.02), len + 0.04, 0.14, 0.09, color, { ...G, solid: false }); for (const e of [-1, 1]) cbox(b, e * (len / 2 - 0.05), y, s * (w / 2 + 0.01), 0.16, h, 0.12, color, G); cbox(b, len / 2 + 0.03, y + 0.12, s * 0.58, 0.05, h - 0.26, 1.1, color, G); for (const k of [0.3, 0.84]) { rod(b, [len / 2 + 0.09, y + 0.08, s * k], [len / 2 + 0.09, y + h - 0.08, s * k], 0.02, '#9aa0a4', M); cbox(b, len / 2 + 0.1, y + 1.05, s * k, 0.04, 0.05, 0.3, '#9aa0a4', M); } }
  if (o.text) for (const s of [-1, 1]) stencil(b, o.text, -len * 0.1, y + 1.5, s * (w / 2 + 0.05), Math.min(4, len * 0.55), 0.8, 'rgba(220,216,200,.75)', { rotY: s > 0 ? 0 : PI, px: 60 });
}

// ------------------------------------------------------------------ tank farm
export interface TankOpts { r: number; h: number; no: string; color?: string; stairs?: [number, number]; scorched?: number; far?: boolean }
/** Upright steel fuel tank with plate seams, a stair round its side, a railing on the roof and rust below every seam. */
export function storageTank(b: SetBuilder, x: number, z: number, o: TankOpts, rust?: Stamp): void {
  const { r, h } = o, c = o.color ?? '#8d9495', n = b.q === 'low' ? 20 : o.far ? 26 : 40, G: Look = { grain: 'panel', scale: 0.22, finish: 'satin' }; b.at(x, 0, z, 0, () => {
    b.geo(new THREE.CylinderGeometry(r, r, h, n, o.far ? 5 : Math.round(h / (b.cell * 1.25)), true), 0, h / 2, 0, c, G); b.cyl(0, h, 0, r + 0.02, r * 0.11, c, { r2: 0.3, sides: n, solid: false, ...G }); b.cyl(0, 0, 0, r + 0.25, 0.22, '#5b5f60', { sides: n, grain: 'concrete', solid: false });
    for (let i = 1; i < 5; i++) torus(b, 0, (h * i) / 5, 0, r + 0.005, 0.022, c, { rotX: PI / 2, seg: n, sides: 3 }); torus(b, 0, h, 0, r + 0.03, 0.07, '#6c7273', { rotX: PI / 2, seg: n, sides: 4 });
    const w = 0.62 * r; for (const [dx, dz] of [[w, w], [-w, w], [w, -w], [-w, -w], [0, 0]]) { const p = b.world(dx, 0, dz), k = dx ? r * 0.36 : r * 0.7; b.occluders.push(new THREE.Box3(new THREE.Vector3(p.x - k, 0, p.z - k), new THREE.Vector3(p.x + k, h, p.z + k))); } if (o.far) return;
    // roof railing
    const m = b.q === 'low' ? 10 : 20; for (let i = 0; i < m; i++) { const a = (i / m) * PI * 2, e = ((i + 1) / m) * PI * 2, P = (q: number, y: number): V3 => [Math.sin(q) * (r - 0.1), h + y, Math.cos(q) * (r - 0.1)]; bar(b, P(a, 0), P(a, 1.05), 0.04, '#b9a24a', { seg: 1 }); bar(b, P(a, 1.05), P(e, 1.05), 0.04, '#b9a24a', { seg: 1 }); bar(b, P(a, 0.55), P(e, 0.55), 0.03, '#b9a24a', { seg: 1 }); }
    if (o.stairs) {
      const [a0, a1] = o.stairs, st = Math.round(h / (b.q === 'low' ? 0.4 : 0.22)), P = (k: number, R: number, y = 0): V3 => { const a = a0 + (a1 - a0) * k; return [Math.sin(a) * R, h * k + y, Math.cos(a) * R]; };
      for (let i = 0; i < st; i++) { const k = (i + 0.5) / st, a = a0 + (a1 - a0) * k; cbox(b, Math.sin(a) * (r + 0.42), h * k, Math.cos(a) * (r + 0.42), 0.27, 0.035, 0.78, '#5d6467', { ...M, r: 0.004, rotY: a }); }
      const seg = b.q === 'low' ? 10 : 24; for (const [R, y, t] of [[r + 0.82, 0, 0.12], [r + 0.82, 1.0, 0.035], [r + 0.82, 0.55, 0.025]]) for (let i = 0; i < seg; i++) bar(b, P(i / seg, R, y), P((i + 1) / seg, R, y), t > 0.1 ? 0.03 : t, t > 0.1 ? '#5d6467' : '#b9a24a', { t2: t, seg: 1 }); for (let i = 0; i <= seg; i += 2) bar(b, P(i / seg, r + 0.82), P(i / seg, r + 0.82, 1), 0.035, '#b9a24a', { seg: 1 });
    }
    b.cyl(0, h * 0.52, 0, 0.001, 0.001, c, { sides: 5, solid: false }); if (rust) for (let i = 0; i < 7; i++) rust.wrap(0, (h * (i % 4)) / 5 + 0.1, 0, r + 0.03, i * 0.93 + 0.2, 3.2, (h * 1.05) / 5 + 0.5);
    b.cyl(0, 0.9, r + 0.02, 0.32, 0.12, '#6c7273', { rotX: PI / 2, sides: 16, solid: false }); // manhole
  });
  if (o.scorched !== undefined) stamp(b, 4, 3.4, 34, (c2, w, q) => { smudge(c2, w, q, '6,5,4', 26, 0.8, () => b.rand()); c2.globalCompositeOperation = 'destination-in'; const g = c2.createRadialGradient(w / 2, q, 0, w / 2, q * 0.8, w * 0.52); g.addColorStop(0, '#000'); g.addColorStop(0.55, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c2.fillStyle = g; c2.fillRect(0, 0, w, q); c2.globalCompositeOperation = 'source-over'; }).wrap(x, 0.05, z, r + 0.045, o.scorched, 6.4, 5.4);
}
/** Number painted big on the round side of a tank. a = direction it faces, 0 = +z. */
export function tankNumber(b: SetBuilder, x: number, y: number, z: number, r: number, a: number, text: string, w: number, h: number): void { stamp(b, w, h, 40, (c, W, H) => { c.fillStyle = 'rgba(38,44,48,.88)'; c.font = `700 ${H * 1.05}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, W / 2, H * 0.55); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 70; i++) { c.globalAlpha = 0.6; c.fillRect(b.rand(0, W), b.rand(0, H), b.rand(1, 5), b.rand(2, 16)); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }).wrap(x, y, z, r + 0.035, a, w, h); }
export const rustStamp = (b: SetBuilder): Stamp => stamp(b, 2.4, 2, 40, (c, w, h) => { for (let i = 0; i < 26; i++) { const x = b.rand(0.06, 0.94) * w, t = b.rand(1, 5), l = b.rand(0.3, 0.95) * h, g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, `rgba(${b.pick(['96,52,28', '70,42,26', '44,38,34'])},${b.rand(0.35, 0.8)})`); g.addColorStop(1, 'rgba(70,42,26,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - t, 0); c.quadraticCurveTo(x - t * 0.3, l * 0.6, x, l); c.quadraticCurveTo(x + t * 0.3, l * 0.6, x + t, 0); c.fill(); } });
/** Lattice mast with a row of floodlights. aim = where the light falls. */
export function floodMast(b: SetBuilder, x: number, z: number, h: number, aim: V3, o: { ch?: Channel; power?: number; lamps?: number; dead?: number; color?: string; shaft?: number } = {}): void {
  const c = '#4d5458', yaw = Math.atan2(aim[0] - x, aim[2] - z), ch = o.ch ?? 'main', n = o.lamps ?? 4, dead = o.dead ?? 0, tilt = Math.atan2(h - aim[1], Math.hypot(aim[0] - x, aim[2] - z)); b.at(x, 0, z, yaw, () => {
    b.box(0, 0, 0, 1.0, 0.35, 1.0, '#6a6e6e', { grain: 'concrete', solid: true }); const L: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = (i: number, y: number): V3 => { const w = 0.36 - (y / h) * 0.17; return [L[i % 4][0] * w, y, L[i % 4][1] * w]; };
    for (let i = 0; i < 4; i++) bar(b, P(i, 0.3), P(i, h), 0.06, c, M); const st = b.q === 'low' ? 2.6 : 1.3; for (let y = 0.4, k = 0; y < h - 0.3; y += st, k++) for (let i = 0; i < 4; i++) { bar(b, P(i + (k % 2), y), P(i + 1 - (k % 2), Math.min(h, y + st)), 0.03, c, { ...M, seg: 1 }); }
    bar(b, [-(n * 0.36), h, 0.1], [n * 0.36, h, 0.1], 0.1, c, M); for (let i = 0; i < n; i++) { const lx = (i - (n - 1) / 2) * 0.72, on = i >= dead; cbox(b, lx, h + 0.02, 0.14, 0.6, 0.44, 0.22, '#2b3033', { rotX: tilt, r: 0.04 }); cbox(b, lx, h + 0.05 - Math.sin(tilt) * 0.1, 0.14 + Math.cos(tilt) * 0.12, 0.52, 0.36, 0.03, on ? '#eef5ff' : '#4d5458', { rotX: tilt, glow: on ? 1 : 0, ch, finish: 'gloss', r: 0.01 }); }
  });
  const k = h - 0.1; b.light({ at: [x + Math.sin(yaw) * 0.5, k, z + Math.cos(yaw) * 0.5], aim, angle: 0.72, color: o.color ?? '#cfe0ff', power: o.power ?? 90, range: Math.hypot(aim[0] - x, h, aim[2] - z) * 2.1, ch, halo: 4.6 });
  if (o.shaft ?? 0.12) b.shaft([x + Math.sin(yaw) * 0.4, h, z + Math.cos(yaw) * 0.4], [x + (aim[0] - x) * 0.72, h + (aim[1] - h) * 0.72, z + (aim[2] - z) * 0.72], n * 0.7, 0.6, o.color ?? '#cfe0ff', o.shaft ?? 0.12, ch, 3.4);
}
/** Mesh fence between two points: posts, rails and see-through wire. */
export function wireFence(b: SetBuilder, mesh: Stamp, x0: number, z0: number, x1: number, z1: number, h: number, o: { step?: number; razor?: boolean; solid?: boolean; color?: string } = {}): void {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / (o.step ?? 2.6))), yaw = Math.atan2(-(z1 - z0), x1 - x0), c = o.color ?? '#6e767b'; b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, yaw, () => {
    for (let i = 0; i <= n; i++) { rod(b, [-len / 2 + (len * i) / n, 0, 0], [-len / 2 + (len * i) / n, h + 0.08, 0], 0.032, c, { ...M, sides: 7 }); if (o.razor) bar(b, [-len / 2 + (len * i) / n, h, 0], [-len / 2 + (len * i) / n, h + 0.4, 0.28], 0.04, c, { seg: 1 }); }
    for (const y of [h, 0.06]) rod(b, [-len / 2, y, 0], [len / 2, y, 0], 0.02, c, { ...M, sides: 5 }); for (let i = 0; i < n; i++) for (const s of [0, PI]) mesh.put(-len / 2 + (len * (i + 0.5)) / n, h / 2 + 0.03, 0, len / n, h - 0.06, { rotY: s, finish: 'metal' });
    if (o.razor) { for (const k of [0.15, 0.4]) rod(b, [-len / 2, h + k, k * 0.7], [len / 2, h + k, k * 0.7], 0.006, c, { sides: 3 }); coil(b, -len / 2, len / 2, h + 0.36, 0.12, 0.26); }
  }); if (o.solid ?? true) { const p = b.world(x0, 0, z0), q = b.world(x1, 0, z1); b.colliders.push({ x0: Math.min(p.x, q.x) - 0.06, z0: Math.min(p.z, q.z) - 0.06, x1: Math.max(p.x, q.x) + 0.06, z1: Math.max(p.z, q.z) + 0.06 }); }
}
/** Rolls of razor wire along x. */
export function coil(b: SetBuilder, x0: number, x1: number, y: number, z: number, r: number): void { if (b.q === 'low') return; const gap = b.q === 'high' ? 0.24 : 0.36; for (let x = x0, i = 0; x < x1; x += gap, i++) torus(b, x, y, z, r, 0.006, '#959da2', { ...M, rotY: PI / 2 + (i % 2 ? 0.5 : -0.5), seg: 12, sides: 3 }); }
/** Fuel pump on a steel bed: motor with cooling fins, coupling guard, pump house, gauges. About 2 m along x. */
export function pumpSet(b: SetBuilder, color = '#2f5a4c'): void {
  const G: Look = { ...S, grain: 'rust' }; b.box(0, 0, 0, 2.3, 0.22, 0.9, '#5d6162', { grain: 'concrete', solid: false }); for (const s of [-0.32, 0.32]) bar(b, [-1.05, 0.28, s], [1.05, 0.28, s], 0.12, '#383d40', M);
  b.cyl(-0.5, 0.67 - 0.45, 0, 0.3, 0.9, color, { ...G, rotZ: PI / 2, sides: 18, solid: false }); if (b.q !== 'low') for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; cbox(b, -0.5, 0.67 + Math.sin(a) * 0.31 - 0.03, Math.cos(a) * 0.31, 0.76, 0.06, 0.02, color, { ...G, r: 0.004, rotX: -a }); } b.cyl(-1.0, 0.67 - 0.06, 0, 0.32, 0.12, '#24282a', { rotZ: PI / 2, sides: 16, solid: false }); cbox(b, -0.45, 0.95, 0, 0.3, 0.2, 0.26, color, G);
  cbox(b, 0.12, 0.38, 0, 0.32, 0.46, 0.34, '#c19a2c', { ...G, r: 0.05 }); b.cyl(0.62, 0.67 - 0.17, 0, 0.36, 0.34, color, { ...G, rotX: PI / 2, sides: 20, solid: false }); b.cyl(0.62, 0.67 - 0.25, 0, 0.17, 0.5, color, { ...G, rotX: PI / 2, sides: 14, solid: false }); rod(b, [0.62, 0.9, 0], [0.62, 1.5, 0], 0.11, color, G); b.cyl(0.62, 1.2, 0, 0.18, 0.05, color, { ...G, sides: 14, solid: false });
  for (const [x, a] of [[0.4, -0.7], [0.84, 0.9]]) { b.cyl(x, 1.3 - 0.02, 0.05, 0.075, 0.04, '#23272a', { rotX: PI / 2, sides: 14, solid: false }); b.paint(x, 1.3, 0.075, 0.13, 0.13, (c, w) => { c.fillStyle = '#dcdccf'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.48, 0, 7); c.fill(); c.strokeStyle = '#b02a1c'; c.lineWidth = w * 0.06; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w / 2 + Math.sin(a) * w * 0.36, w / 2 - Math.cos(a) * w * 0.36); c.stroke(); }, { px: 240 }); bar(b, [x, 1.22, 0.02], [0.62, 1.1, 0], 0.02, '#8d9498', { seg: 1 }); }
}

// ------------------------------------------------------------------ warehouse
export type Load = 'wrap' | 'carton' | 'drums' | 'sacks' | 'crate' | 'ibc' | 'parts' | 'pallets' | null;
export interface LoadKit { carton: Stamp; mesh: Stamp; label: Stamp; hazard: Stamp }
export const loadKit = (b: SetBuilder, mesh: Stamp): LoadKit => ({ mesh,
  carton: stamp(b, 1.2, 1.2, 90, (c, w, h) => { const cols = ['#8a7150', '#7d6647', '#927a58', '#75603f']; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { c.fillStyle = b.pick(cols); const x = (i * w) / 3, y = (j * h) / 4; c.fillRect(x, y, w / 3, h / 4); c.strokeStyle = 'rgba(20,14,8,.75)'; c.lineWidth = 1.6; c.strokeRect(x + 0.5, y + 0.5, w / 3 - 1, h / 4 - 1); c.fillStyle = 'rgba(190,170,120,.35)'; c.fillRect(x + 1, y + h / 8 - 3, w / 3 - 2, 5); if (b.rand() < 0.4) { c.fillStyle = 'rgba(224,222,210,.8)'; c.fillRect(x + w * 0.05, y + h * 0.04, w * 0.11, h * 0.06); c.fillStyle = 'rgba(30,28,26,.7)'; c.fillRect(x + w * 0.06, y + h * 0.055, w * 0.08, 1); c.fillRect(x + w * 0.06, y + h * 0.075, w * 0.05, 1); } } }),
  label: stamp(b, 0.3, 0.2, 200, (c, w, h) => { c.fillStyle = '#dedbcd'; c.fillRect(0, 0, w, h); c.fillStyle = '#26282a'; c.fillRect(w * 0.08, h * 0.1, w * 0.5, h * 0.12); for (let i = 0; i < 18; i++) c.fillRect(w * 0.08 + i * w * 0.045, h * 0.55, b.rand(1, 2.4), h * 0.34); for (let i = 0; i < 2; i++) c.fillRect(w * 0.08, h * (0.3 + i * 0.1), w * b.rand(0.3, 0.8), 1.4); }),
  hazard: stamp(b, 0.3, 0.3, 160, (c, w) => { c.translate(w / 2, w / 2); c.rotate(PI / 4); c.fillStyle = '#c23a22'; c.fillRect(-w * 0.33, -w * 0.33, w * 0.66, w * 0.66); c.strokeStyle = '#efe9da'; c.lineWidth = 2; c.strokeRect(-w * 0.29, -w * 0.29, w * 0.58, w * 0.58); c.rotate(-PI / 4); c.fillStyle = '#efe9da'; c.beginPath(); c.moveTo(0, -w * 0.24); c.quadraticCurveTo(w * 0.2, 0, w * 0.08, w * 0.14); c.lineTo(-w * 0.08, w * 0.14); c.quadraticCurveTo(-w * 0.18, 0, 0, -w * 0.24); c.fill(); }) });
const easyPallet = (b: SetBuilder, w: number, d: number): void => { const L: Look = { grain: 'wood', solid: false }; b.box(0, 0.09, 0, w, 0.045, d, '#6f5b40', { ...L, skip: 't' }); for (const s of b.q === 'high' ? [-0.44, 0, 0.44] : b.q === 'medium' ? [-0.44, 0.44] : []) b.box(s * w, 0, 0, 0.1, 0.09, d, '#5d4b35', { ...L, skip: 'tb' }); };
/** One pallet with goods, about 1.15 wide, front to +z. h = height of the goods. */
export function palletLoad(b: SetBuilder, k: LoadKit, kind: Load, h: number, o: { w?: number; d?: number } = {}): void {
  if (!kind) return; const w = o.w ?? 1.14, d = o.d ?? 0.98, y = 0.135, hi = b.q !== 'low', N: Look = { solid: false, skip: 'b' }; easyPallet(b, w, d); const sides = (f: (z: number, W: number, yaw: number, x: number) => void) => { f(d / 2, w, 0, 0); f(-d / 2, w, PI, 0); if (hi) { f(0, d, PI / 2, w / 2); f(0, d, -PI / 2, -w / 2); } };
  switch (kind) {
    case 'wrap': { const c = b.pick(['#9aa3a3', '#7f8b90', '#a39c8a', '#5f6d74']); b.box(0, y, 0, w * 0.96, h, d * 0.96, c, { ...N, bevel: hi ? 0.05 : 0, finish: 'gloss', grain: 'fabric', scale: 0.6 }); k.label.put(b.rand(-0.2, 0.2), y + h * 0.6, d * 0.48 + 0.012, 0.28, 0.19); k.label.put(b.rand(-0.2, 0.2), y + h * 0.6, -d * 0.48 - 0.012, 0.28, 0.19, { rotY: PI }); break; }
    case 'carton': { b.box(0, y, 0, w * 0.97, h, d * 0.97, '#7d6647', { ...N, grain: 'plaster' }); sides((z, W, yaw, x) => k.carton.put(x + Math.sign(x) * 0.004, y + h / 2, z * 0.97 + Math.sign(z) * 0.006, W * 0.97, h, { rotY: yaw, finish: 'matte' })); if (b.rand() < 0.35) cbox(b, 0.2, y + h, 0.1, 0.38, 0.29, 0.4, '#8a7150', { rotY: 0.3 }); break; }
    case 'drums': { const c = b.pick(['#2f5468', '#6b2f27', '#3d4b3a', '#7a6a34']); for (const sx of [-0.28, 0.28]) for (const sz of [-0.24, 0.24]) { b.cyl(sx * 1.02, y, sz * 1.02, 0.265, Math.min(h, 0.9), c, { ...S, solid: false, grain: 'rust', sides: hi ? 12 : 8 }); if (b.q === 'high') for (const q of [0.3, 0.6]) torus(b, sx * 1.02, y + q, sz * 1.02, 0.265, 0.014, c, { ...S, rotX: PI / 2, seg: 12, sides: 3 }); } if (h > 1.3) { b.box(0, y + 0.92, 0, w * 0.96, h - 0.95, d * 0.96, '#6a7072', { ...N, grain: 'fabric', bevel: 0.04 }); } k.hazard.put(0.29, y + 0.45, 0.52, 0.24, 0.24); break; }
    case 'sacks': { const c = b.pick(['#9a9078', '#8a8f86', '#a0968a']), n = Math.max(2, Math.round(h / (hi ? 0.17 : 0.3))); for (let i = 0; i < n; i++) for (const s of [-0.29, 0.29]) cbox(b, s * w, y + (i * h) / n, b.rand(-0.02, 0.02), w * 0.49, h / n - 0.006, d * 0.95, c, { grain: 'fabric', r: 0.05, rotY: b.rand(-0.03, 0.03) }); break; }
    case 'crate': { b.box(0, y, 0, w * 0.96, h, d * 0.94, '#75603f', { ...N, grain: 'wood' }); if (hi) for (const s of b.q === 'high' ? [-1, 1] : [1]) { for (const yy of [0.01, h - 0.11]) cbox(b, 0, y + yy, s * d * 0.485, w * 0.98, 0.1, 0.03, '#8d7550', { grain: 'wood', r: 0.004 }); for (const x of [-0.42, 0, 0.42]) cbox(b, x * w, y + 0.1, s * d * 0.485, 0.09, h - 0.2, 0.028, '#8d7550', { grain: 'wood', r: 0.004 }); } break; }
    case 'ibc': { b.box(0, y, 0, w * 0.9, Math.min(h, 1.05), d * 0.9, '#b9c0bb', { ...N, bevel: 0.07, finish: 'satin' }); sides((z, W, yaw, x) => k.mesh.put(x, y + Math.min(h, 1.05) / 2, z, W, Math.min(h, 1.05), { rotY: yaw, finish: 'metal' })); if (h > 1.3) b.box(0, y + 1.1, 0, w * 0.7, h - 1.1, d * 0.8, '#5a4b38', { ...N, bevel: 0.03, grain: 'fabric' }); break; }
    case 'parts': { b.box(0, y, 0, w * 0.94, h * 0.55, d * 0.92, '#3f464a', { ...N, grain: 'rust', finish: 'metal' }); for (let i = 0; i < 5; i++) { rod(b, [b.rand(-0.4, 0.4), y + h * 0.55, b.rand(-0.35, 0.35)], [b.rand(-0.5, 0.5), y + h * b.rand(0.6, 0.98), b.rand(-0.4, 0.4)], b.rand(0.04, 0.1), b.pick(['#6d757a', '#7a4f36', '#4d565c']), { ...M, grain: 'rust' }); } sides((z, W, yaw, x) => k.mesh.put(x, y + h / 2, z, W, h, { rotY: yaw, finish: 'metal' })); break; }
    case 'pallets': { const n = Math.floor(h / 0.15); for (let i = 1; i < n; i += b.q === 'low' ? 2 : 1) b.at(b.rand(-0.03, 0.03), i * 0.142, 0, b.rand(-0.03, 0.03), () => easyPallet(b, w, d)); break; }
  }
}
export const RACK = { bay: 2.6, depth: 1.0, half: 1.12, levels: [1.92, 3.5, 5.05] };
/**
 * A double row of pallet racks along x, bays to the right of x0, middle of the row at z. Blue uprights, orange beams.
 * fill(bay, level, side, slot) gives the goods; level 0 is the floor. `open` bays have no goods on the floor: a person can walk through.
 */
export function rackRow(b: SetBuilder, k: LoadKit, x0: number, z: number, bays: number, fill: (bay: number, level: number, side: number, slot: number) => [Load, number], o: { open?: number[]; low?: number[]; name?: string } = {}): void {
  const { bay, depth, half, levels } = RACK, top = 5.9, blue = '#2b4a72', orange = '#c26026', hi = b.q !== 'low', cz = half - depth / 2, U: Look = { ...S, grain: 'rust', scale: 1 };
  for (let i = 0; i <= bays; i++) { const x = x0 + i * bay; for (const s of [-1, 1]) { for (const e of [-1, 1]) { bar(b, [x, 0, s * cz + e * (depth / 2 - 0.05) + z], [x, top, s * cz + e * (depth / 2 - 0.05) + z], 0.09, blue, U); if (b.q === 'high') cbox(b, x, 0, s * cz + e * (depth / 2 - 0.05) + z, 0.16, 0.012, 0.14, '#4a5156', M); } const n = b.q === 'high' ? 5 : hi ? 3 : 1; for (let j = 0; j < n; j++) { const y = 0.25 + (j * (top - 0.4)) / n, y1 = y + (top - 0.4) / n, e = j % 2 ? 1 : -1; bar(b, [x, y, z + s * cz - e * (depth / 2 - 0.06)], [x, y1, z + s * cz + e * (depth / 2 - 0.06)], 0.035, blue, { ...U, seg: 1 }); } } if (hi) for (const y of [1.2, 3.8]) bar(b, [x, y, z - 0.14], [x, y, z + 0.14], 0.05, blue, { ...U, seg: 1 }); }
  for (let i = 0; i < bays; i++) {
    const cx = x0 + (i + 0.5) * bay, open = o.open?.includes(i), low = o.low?.includes(i);
    for (const y of levels) for (const s of [-1, 1]) for (const e of [-1, 1]) bar(b, [cx - bay / 2 + 0.04, y - 0.07, z + s * cz + e * (depth / 2 - 0.05)], [cx + bay / 2 - 0.04, y - 0.07, z + s * cz + e * (depth / 2 - 0.05)], 0.05, orange, { ...U, t2: 0.13 });
    for (let l = 0; l <= levels.length; l++) { let any = false; for (const s of [-1, 1]) for (const q of [0, 1]) { if (l === 0 && open) continue; const [kind, h] = fill(i, l, s, q); if (!kind) continue; any = true; b.at(cx + (q - 0.5) * 1.24 + b.rand(-0.03, 0.03), l ? levels[l - 1] : 0, z + s * cz + b.rand(-0.02, 0.02), s > 0 ? 0 : PI, () => palletLoad(b, k, kind, h)); }
      if (l && any) b.occluders.push(box3(b, cx - bay * 0.47, levels[l - 1], z - half + 0.08, cx + bay * 0.47, levels[l - 1] + 1.1, z + half - 0.08)); }
    if (!open) mass(b, cx - bay / 2, 0, z - half, cx + bay / 2, low ? 1.18 : 1.72, z + half); else for (const e of [0, 1]) mass(b, cx - bay / 2 + e * bay - 0.07, 0, z - half, cx - bay / 2 + e * bay + 0.07, 1.5, z + half, { occlude: false });
    if (hi) for (const s of [-1, 1]) k.label.put(cx + 0.7, levels[0] - 0.07, z + s * (half + 0.012), 0.16, 0.1, { rotY: s > 0 ? 0 : PI });
  }
  for (const e of [0, 1]) { const x = x0 + e * bays * bay + (e ? 0.14 : -0.14); for (const s of [-1, 1]) { b.box(x, 0, z + s * cz, 0.1, 0.42, depth + 0.06, '#c79a2c', { ...U, solid: false }); for (const q of [-0.3, 0.1]) cbox(b, x + (e ? 0.054 : -0.054), 0.02, z + s * cz + q, 0.008, 0.38, 0.17, '#1a1b1c', { rotX: 0 }); } if (o.name) { cbox(b, x, 2.2, z, 0.05, 0.95, 0.95, '#1d2529', { r: 0.02 }); b.sign(o.name, x + (e ? 0.03 : -0.03), 2.675, z, 0.85, 0.85, { bg: null, fg: '#e8d9a8', rotY: e ? PI / 2 : -PI / 2, px: 80 }); } }
}
const box3 = (b: SetBuilder, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): THREE.Box3 => new THREE.Box3().setFromPoints([b.world(x0, y0, z0), b.world(x1, y1, z1)]);
/** Red work lamp in a wire basket, hanging from y down. */
export function workLamp(b: SetBuilder, x: number, y: number, z: number, o: { ch?: Channel; color?: string; power?: number; range?: number; cord?: number; dead?: boolean; halo?: number; shadow?: boolean } = {}): void {
  const ch = o.ch ?? 'main', c = o.color ?? '#ff3a22'; if (o.cord) b.cyl(x, y + 0.2, z, 0.009, o.cord, '#141517', { sides: 4, solid: false }); b.cyl(x, y + 0.1, z, 0.055, 0.12, '#1d2022', { sides: 9, solid: false }); b.sphere(x, y, z, 0.062, o.dead ? '#3a2523' : '#ff9a86', { glow: o.dead ? 0 : 0.85, ch, detail: b.q === 'high' ? 9 : 7, squash: 1.35 });
  if (b.q === 'high') { for (const r of [0, PI / 2]) torus(b, x, y - 0.01, z, 0.095, 0.005, '#8a9095', { ...M, rotY: r, seg: 14, sides: 3 }); torus(b, x, y, z, 0.095, 0.005, '#8a9095', { ...M, rotX: PI / 2, seg: 14, sides: 3 }); }
  if (!o.dead) b.light({ at: [x, y - 0.12, z], color: c, power: o.power ?? 5, range: o.range ?? 8, ch, halo: o.halo ?? 1.1, shadow: o.shadow });
}
/** Roller door made of slats, facing +z. open = height of the gap at the bottom. */
export function rollerDoor(b: SetBuilder, w: number, h: number, open: number, color = '#7d868a'): void {
  const n = Math.round((h - open) / (b.q === 'low' ? 0.3 : 0.16)); for (let i = 0; i < n; i++) { const s = (h - open) / n; b.box(0, open + i * s, 0, w, s * 0.9, 0.05, color, { ...S, grain: 'rust', scale: 0.7, solid: false }); } b.box(0, open, -0.02, w, h - open, 0.03, '#23272a', { solid: false, occlude: true }); cbox(b, 0, open - 0.02, 0.02, w, 0.1, 0.1, '#3f464a', M);
  for (const s of [-1, 1]) { b.box(s * (w / 2 + 0.09), 0, 0.02, 0.18, h + 0.1, 0.16, '#4a5156', { ...M, solid: false }); b.box(s * (w / 2 + 0.09), 0, 0.12, 0.2, 1.1, 0.05, '#c79a2c', { ...S, solid: false }); for (let i = 0; i < 3; i++) cbox(b, s * (w / 2 + 0.09), 0.12 + i * 0.34, 0.147, 0.2, 0.13, 0.01, '#17181a', { rotZ: 0.5 }); } b.box(0, h, 0.12, w + 0.4, 0.46, 0.46, '#4a5156', { ...M, solid: false });
}

// ------------------------------------------------------------------ machines
/** Steel cabinet for electricity, front to +z. */
export function cabinet(b: SetBuilder, w: number, h: number, d: number, color = '#6f7a78', o: { warn?: Stamp; vents?: boolean; open?: boolean; solid?: boolean; y?: number } = {}): void {
  const y = o.y ?? 0; b.box(0, y, 0, w, h, d, color, { ...S, grain: 'rust', scale: 0.9, bevel: b.q === 'low' ? 0 : 0.02, solid: o.solid ?? y < 0.5 }); if (!y) b.box(0, 0, 0, w + 0.05, 0.1, d + 0.05, '#23272a', { solid: false }); const n = Math.max(1, Math.round(w / 0.62)), pw = w / n;
  for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * pw; if (o.open && i === 0) { cbox(b, x, y + 0.13, d / 2 + 0.004, pw * 0.88, h - 0.2, 0.012, '#101214'); b.at(x - pw * 0.45, y + 0.12, d / 2 + 0.01, -1.9, () => cbox(b, pw * 0.45, 0, 0, pw * 0.9, h - 0.18, 0.025, color, S)); continue; } cbox(b, x, y + 0.12, d / 2 + 0.012, pw * 0.92, h - 0.18, 0.022, color, { ...S, grain: 'rust' }); cbox(b, x + pw * 0.34, y + h * 0.5, d / 2 + 0.035, 0.03, 0.16, 0.03, '#1c1f21', M); if (o.vents ?? true) for (let k = 0; k < 5; k++) cbox(b, x, y + 0.2 + k * 0.05, d / 2 + 0.026, pw * 0.5, 0.018, 0.01, '#1c1f21'); o.warn?.put(x, y + h * 0.72, d / 2 + 0.03, 0.2, 0.18); }
}
export const warnStamp = (b: SetBuilder): Stamp => stamp(b, 0.22, 0.2, 200, (c, w, h) => { c.fillStyle = '#d8ac2c'; c.strokeStyle = '#17181a'; c.lineWidth = w * 0.07; c.lineJoin = 'round'; c.beginPath(); c.moveTo(w / 2, h * 0.08); c.lineTo(w * 0.94, h * 0.92); c.lineTo(w * 0.06, h * 0.92); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#17181a'; c.beginPath(); c.moveTo(w * 0.55, h * 0.28); c.lineTo(w * 0.38, h * 0.62); c.lineTo(w * 0.5, h * 0.62); c.lineTo(w * 0.42, h * 0.86); c.lineTo(w * 0.64, h * 0.52); c.lineTo(w * 0.52, h * 0.52); c.closePath(); c.fill(); });
/** Rack with computers, front to +z. Fills `leds` with lamp positions for `blinkers`. */
export function serverRack(b: SetBuilder, leds: { at: V3; color: string; rate?: number }[], o: { h?: number; gap?: boolean } = {}): void {
  const h = o.h ?? 2.05, w = 0.62, d = 0.92; b.box(0, 0, 0, w, h, d, '#14171a', { ...S, solid: true, bevel: 0.01 }); for (const s of [-1, 1]) cbox(b, s * 0.29, 0.06, d / 2 + 0.01, 0.035, h - 0.1, 0.03, '#2c3135', M); const n = b.q === 'low' ? 7 : 13; for (let i = 0; i < n; i++) {
    const y = 0.12 + (i * (h - 0.24)) / n, u = (h - 0.24) / n, k = b.rand(); if (o.gap && k < 0.16) { cbox(b, 0, y, d / 2 + 0.002, 0.52, u * 0.9, 0.01, '#050607'); continue; } cbox(b, 0, y, d / 2 + 0.012, 0.53, u * 0.88, 0.03, b.pick(['#23282c', '#1b1f23', '#2d3338', '#343a3a']), { ...S, r: 0.006 }); if (b.q === 'high' && k > 0.5) for (let j = 0; j < 4; j++) cbox(b, -0.2 + j * 0.1, y + u * 0.18, d / 2 + 0.03, 0.08, u * 0.5, 0.008, '#0d0f11', { r: 0.002 });
    for (let j = 0; j < (k > 0.6 ? 5 : 2); j++) { const p = b.world(0.23 - j * 0.028, y + u * (0.3 + (j % 2) * 0.24), d / 2 + 0.035); leds.push({ at: [p.x, p.y, p.z], color: b.rand() < 0.68 ? '#39ff8c' : b.rand() < 0.7 ? '#ffb02a' : '#4aa8ff', rate: b.rand() < 0.3 ? 0 : b.rand(0.5, 3) }); }
  }
}
/** Bars and mesh of a cell front, w wide, with the frame of a door in it. Local x runs along the front, +z is the corridor. */
export function cellFront(b: SetBuilder, mesh: Stamp, w: number, h: number, no: string, o: { door?: number; open?: number; color?: string } = {}): void {
  const c = o.color ?? '#4d5a58', dw = 0.95, dx = o.door ?? 0, dh = 2.08, L: Look = { ...S, grain: 'rust' }, step = b.q === 'low' ? 0.24 : 0.12;
  const bars = (x0: number, x1: number, y0: number, y1: number) => { for (let x = x0 + step / 2; x < x1; x += step) rod(b, [x, y0, 0], [x, y1, 0], 0.013, c, { ...L, sides: 6 }); }; const rail = (x0: number, x1: number, y: number) => bar(b, [x0, y, 0], [x1, y, 0], 0.05, c, L);
  bars(-w / 2, dx - dw / 2, 0, h); bars(dx + dw / 2, w / 2, 0, h); bars(dx - dw / 2, dx + dw / 2, dh + 0.06, h); for (const y of [0.06, 1.05, dh + 0.03, h - 0.03]) { if (y === 1.05 || y === 0.06) { rail(-w / 2, dx - dw / 2, y); rail(dx + dw / 2, w / 2, y); } else rail(-w / 2, w / 2, y); } for (const s of [-1, 1]) bar(b, [dx + (s * dw) / 2, 0, 0], [dx + (s * dw) / 2, dh + 0.05, 0], 0.08, c, L);
  b.at(dx - dw / 2 + 0.03, 0, 0.02, -(o.open ?? 0), () => { const W = dw - 0.07, x0 = 0.01; for (const y of [0.05, 0.98, 1.9]) bar(b, [x0, y, 0], [x0 + W, y, 0], 0.06, c, L); for (const x of [x0, x0 + W]) bar(b, [x, 0.03, 0], [x, 2.04, 0], 0.06, c, L); bar(b, [x0, 2.02, 0], [x0 + W, 2.02, 0], 0.06, c, L); for (const s of [0, PI]) mesh.put(x0 + W / 2, 1.03, 0, W, 1.96, { rotY: s, finish: 'metal' });
    cbox(b, x0 + W - 0.1, 0.9, 0.03, 0.2, 0.3, 0.09, '#2a2f31', { ...S, r: 0.012 }); cbox(b, x0 + W - 0.1, 1.08, 0.08, 0.09, 0.06, 0.012, o.open ? '#39ff8c' : '#ff3a22', { glow: 0.7, ch: 'accent' }); cbox(b, x0 + W * 0.42, 1.12, 0.03, 0.42, 0.13, 0.05, '#2a2f31', S); });
  b.sign(no, dx, dh + 0.42 > h ? h - 0.12 : dh + 0.3, 0.05, 0.34, 0.3, { bg: '#c9c4ae', fg: '#1c2022', px: 120 });
}
/** Tall steel lockers, front to +z. n doors, `open` stands open. */
export function lockers(b: SetBuilder, n: number, color = '#4e6466', open = -1): void {
  const w = 0.38, h = 1.86, d = 0.48; b.box(0, 0.08, -0.02, n * w, h, d - 0.04, color, { ...S, grain: 'rust', solid: true }); b.box(0, 0, 0, n * w, 0.08, d - 0.1, '#1b1e20', { solid: false }); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w; if (i === open) { cbox(b, x, 0.12, d / 2 - 0.035, w * 0.9, h - 0.08, 0.01, '#0c0e0f'); cbox(b, x, 1.45, d / 2 - 0.02, w * 0.86, 0.02, 0.02, color); b.at(x - w * 0.46, 0.1, d / 2 - 0.02, -1.75, () => cbox(b, w * 0.46, 0, 0, w * 0.92, h - 0.04, 0.02, color, S)); continue; } cbox(b, x, 0.1, d / 2 - 0.02, w * 0.94, h - 0.04, 0.025, color, { ...S, grain: 'rust' }); for (let k = 0; k < 4; k++) cbox(b, x, 1.6 + k * 0.05, d / 2, w * 0.5, 0.016, 0.01, '#16191a'); cbox(b, x + w * 0.34, 0.98, d / 2 + 0.005, 0.025, 0.12, 0.025, '#a7adb0', M); }
}
/** Cable tray on brackets along x with a few cables in it. */
export function cableTray(b: SetBuilder, x0: number, x1: number, y: number, z: number, w = 0.34): void { const hi = b.q !== 'low'; for (const s of [-1, 1]) bar(b, [x0, y, z + (s * w) / 2], [x1, y, z + (s * w) / 2], 0.02, '#6b7276', { ...M, t2: 0.07 }); if (hi) for (let x = x0 + 0.3; x < x1; x += 0.6) bar(b, [x, y - 0.02, z - w / 2], [x, y - 0.02, z + w / 2], 0.02, '#6b7276', { ...M, seg: 1 }); for (const [i, c] of ['#15171a', '#3a2020', '#1d2a33', '#101214'].entries()) if (hi || i < 2) b.tube([[x0, y + 0.02, z - w * 0.3 + i * 0.07], [(x0 + x1) / 2, y + 0.03, z - w * 0.22 + i * 0.06], [x1, y + 0.02, z - w * 0.3 + i * 0.07]], 0.022, c, { sides: 5 }); }
