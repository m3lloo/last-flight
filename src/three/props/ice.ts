// Snow, rock and polar sky for the plateau of The Meridian.
import * as THREE from 'three';
import type { Look, SetBuilder } from '../kit';

type C2 = CanvasRenderingContext2D;

// ------------------------------------------------------------------ noise (fixed, so the ground is always the same)
const hash = (x: number, y: number): number => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x: number, y: number): number { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), c = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - c) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * c; }
export const fbm = (x: number, y: number): number => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.28 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.17;
export const step01 = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Sastrugi: snow carved by the wind into long ridges, steep on the side the wind comes from. 0..1 */
export function sastrugi(x: number, z: number): number { const u = x * 0.94 - z * 0.34, v = x * 0.34 + z * 0.94, w = u * 0.62 + noise(u * 0.35, v * 0.16) * 3.4, s = w - Math.floor(w); return (s < 0.78 ? s / 0.78 : (1 - s) / 0.22) * (0.25 + 0.75 * step01(0.3, 0.72, noise(u * 0.24 + 5, v * 0.13))); }

// ------------------------------------------------------------------ rock
/** Collects triangles and puts them into the set as bare rock and as the snow that lies on it. */
class Faces {
  rock: number[] = []; snow: number[] = [];
  constructor(private limit: number) {}
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): void { const n = b.clone().sub(a).cross(c.clone().sub(a)), l = n.length(); if (l < 1e-6) return; (n.y / l > this.limit ? this.snow : this.rock).push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); }
  put(b: SetBuilder, x: number, y: number, z: number, rock: string, snow: string, look: Look): void {
    for (const [p, c, g] of [[this.rock, rock, 'stone'], [this.snow, snow, 'snow']] as const) { if (!p.length) continue; const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.computeVertexNormals(); b.geo(o, x, y, z, c, { grain: g, scale: g === 'stone' ? 0.22 : undefined, ...look }); }
  }
}
export interface RockOpts { seed?: number; color?: string; snow?: string; detail?: number; solid?: boolean; /** how flat a face must be to hold snow, 0..1 */ hold?: number }
/** A broken rock with snow on top: a ball cut by flat planes. sx, sy, sz = full size. It stands on y and goes a little into the ground. */
export function rock(b: SetBuilder, x: number, y: number, z: number, sx: number, sy: number, sz: number, o: RockOpts = {}): void {
  const s = o.seed ?? x * 1.7 + z * 2.3, g = new THREE.IcosahedronGeometry(1, Math.min(o.detail ?? 3, b.q === 'low' ? (o.solid ?? true ? 2 : 1) : b.q === 'medium' ? (o.solid ?? true ? 3 : 2) : 9)), p = g.attributes.position, v = new THREE.Vector3(), pts: THREE.Vector3[] = [], cuts: [THREE.Vector3, number][] = [];
  for (let i = 0; i < 11; i++) { const a = i * 2.4 + hash(s, i) * 1.4, t = -0.35 + hash(i, s) * 1.3; cuts.push([new THREE.Vector3(Math.cos(a), t, Math.sin(a)).normalize(), 0.5 + hash(i + 3, s + 1) * 0.3]); }
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); for (const [n, d] of cuts) { const k = v.dot(n) - d; if (k > 0) v.addScaledVector(n, -k); } v.multiplyScalar(1.2 + (noise(v.x * 4 + s, v.y * 4 + v.z * 5) - 0.5) * 0.07); pts.push(new THREE.Vector3((v.x * sx) / 2, Math.max(-0.35, sy * (0.34 + v.y * 0.72)), (v.z * sz) / 2)); }
  const f = new Faces(o.hold ?? 0.7); for (let i = 0; i < pts.length; i += 3) f.tri(pts[i], pts[i + 1], pts[i + 2]); f.put(b, x, y, z, o.color ?? '#565d67', o.snow ?? '#c6d2df', {}); g.dispose();
  const c = b.world(x, y, z); if (o.solid ?? true) { b.wall(x - sx * 0.42, z - sz * 0.42, x + sx * 0.42, z + sz * 0.42); b.occluders.push(new THREE.Box3(new THREE.Vector3(c.x - sx * 0.33, y - 0.3, c.z - sz * 0.33), new THREE.Vector3(c.x + sx * 0.33, y + sy * 0.72, c.z + sz * 0.33))); drift(b, x - sx * 0.2, z + sz * 0.12, sx * 0.62, sy * 0.24, sz * 0.62, s, undefined, y); }
}
/** A long rock wall that looks towards +x. `at(z, j)` gives [x, y] for row j, from the foot (0) up. `hole(z, y)` leaves space for something built. */
export function cliff(b: SetBuilder, z0: number, z1: number, nz: number, ny: number, at: (z: number, j: number) => [number, number], hole: (z: number, y: number) => boolean, rockColor: string, snowColor: string): void {
  const g: THREE.Vector3[][] = []; for (let i = 0; i <= nz; i++) { g.push([]); for (let j = 0; j <= ny; j++) { const z = z0 + ((z1 - z0) * i) / nz, jz = j && i && i < nz ? (hash(i, j) - 0.5) * ((z1 - z0) / nz) * 0.4 : 0, [x, y] = at(z + jz, j); g[i].push(new THREE.Vector3(x, y, z + jz)); } }
  const f = new Faces(0.68); for (let i = 0; i < nz; i++) for (let j = 0; j < ny; j++) { const a = g[i][j], c = g[i + 1][j], d = g[i + 1][j + 1], e = g[i][j + 1]; if (hole((a.z + c.z) / 2, (a.y + e.y) / 2)) continue; if (hash(j, i) > 0.5) { f.tri(a, e, c); f.tri(c, e, d); } else { f.tri(a, e, d); f.tri(a, d, c); } }
  f.put(b, 0, 0, 0, rockColor, snowColor, {});
}

// ------------------------------------------------------------------ snow and ice
/** A smooth heap of snow, for example against a wall. rx, rz = half size. */
export function drift(b: SetBuilder, x: number, z: number, rx: number, h: number, rz: number, yaw = 0, color = '#c2cedc', y = 0): void {
  b.at(x, y, z, yaw, () => { const n = b.q === 'low' ? 8 : 14, m = b.q === 'low' ? 3 : 5, pos: number[] = [], idx: number[] = []; pos.push(0, h, 0); for (let j = 1; j <= m; j++) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = j / m, r = k * (0.86 + 0.26 * noise(Math.cos(a) * 1.6 + x, Math.sin(a) * 1.6 + z)); pos.push(Math.cos(a) * r * rx, h * (1 - k * k) ** 1.4 - k * 0.07, Math.sin(a) * r * rz); }
    for (let i = 0; i < n; i++) { idx.push(0, 1 + ((i + 1) % n), 1 + i); for (let j = 0; j < m - 1; j++) { const a = 1 + j * n + i, c = 1 + j * n + ((i + 1) % n); idx.push(a, c, a + n, c, c + n, a + n); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); b.geo(g, 0, 0, 0, color, { grain: 'snow' }); });
}
/** A row of icicles hanging from y along x in the current frame. */
export function icicles(b: SetBuilder, x0: number, x1: number, y: number, z: number, max: number, n: number, color = '#a9c8dd'): void { const k = b.q === 'low' ? Math.ceil(n * 0.4) : n; for (let i = 0; i < k; i++) { const x = b.rand(x0, x1), l = max * b.rand(0.2, 1) * (0.4 + 0.6 * noise(x * 1.3, y)); b.cyl(x, y - l, z + b.rand(-0.04, 0.04), 0.003, l, color, { r2: l * 0.075 + 0.012, sides: 5, finish: 'gloss', solid: false, open: true }); } }
/** Someone who sat down to see the sunrise and was covered with a blanket afterwards. Faces +z, sits at 0.45 m. */
export function covered(b: SetBuilder, color: string, seed: number, snow = true): void {
  const n = b.q === 'low' ? 10 : 20, m = b.q === 'low' ? 8 : 18, top = 1.24, pos: number[] = [], idx: number[] = [], prof = (y: number) => (y > 0.985 ? 0.022 + 0.098 * Math.sqrt(Math.max(0, 1 - ((y - 1.1) / 0.142) ** 2)) : y > 0.8 ? 0.085 + 0.15 * Math.sqrt((0.985 - y) / 0.185) : 0.235 + (0.8 - y) * 0.1);
  for (let j = 0; j <= m; j++) { const y = top - (j / m) * (top - 0.03); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, fw = Math.max(0, Math.cos(a)), lap = 0.42 * step01(0.72, 0.5, y) * fw ** 1.4, bow = y > 0.6 ? (y - 0.6) * 0.16 : 0, fold = Math.sin(a * 8 + seed + y * 3) * 0.022 * step01(0.95, 0.2, y), r = prof(y) + fold; pos.push(Math.sin(a) * r * (y > 0.96 ? 1 : 1.16), y, Math.cos(a) * r * (y > 0.96 ? 1.05 : 0.74) + lap + bow); } }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i; idx.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); b.geo(g, 0, 0, 0, color, { grain: 'fabric' });
  if (snow) { b.sphere(0, 1.205, 0.1, 0.085, '#d3dde8', { squash: 0.5, detail: 10, grain: 'snow' }); for (const s of [-1, 1]) b.sphere(s * 0.165, 0.905, 0.05, 0.095, '#d3dde8', { squash: 0.32, detail: 8, grain: 'snow' }); b.sphere(0, 0.555, 0.44, 0.23, '#d3dde8', { squash: 0.24, detail: 10, grain: 'snow' }); }
}
/** A wall of cut snow blocks, along x in the current frame. Broken towards the ends. */
export function snowWall(b: SetBuilder, w: number, h: number, seed = 0): void {
  const bw = 0.72, bh = 0.4, rows = Math.round(h / bh); for (let j = 0; j < rows; j++) for (let x = -w / 2 + (j % 2 ? 0.36 : 0); x < w / 2 - 0.2; x += bw) { const e = Math.min(x + w / 2, w / 2 - x) / w; if (j > 1 && hash(x * 3 + seed, j) > 0.35 + e * 3.2) continue; b.box(x + bw / 2, j * bh, (hash(j, x + seed) - 0.5) * 0.08, bw * 0.95, bh * 0.95, 0.44, hash(x, j + seed) > 0.5 ? '#bccad9' : '#adbdce', { grain: 'snow', bevel: b.q === 'low' ? 0 : 0.05, solid: false, rotY: (hash(x, j) - 0.5) * 0.09 }); }
  const p0 = b.world(-w / 2, 0, -0.25), p1 = b.world(w / 2, 0, 0.25); b.wall(-w / 2, -0.25, w / 2, 0.25); b.occluders.push(new THREE.Box3(new THREE.Vector3(Math.min(p0.x, p1.x), 0, Math.min(p0.z, p1.z)), new THREE.Vector3(Math.max(p0.x, p1.x), h * 0.85, Math.max(p0.z, p1.z)))); for (const s of [-1, 1]) drift(b, s * w * 0.3, 0.5 * s, w * 0.36, 0.34, 0.75);
}
/** Marker flags on bamboo poles. That is how people at polar stations find the way home in a white-out. */
export function flag(b: SetBuilder, x: number, z: number, color: string, lean = 0): void { b.cyl(x, -0.1, z, 0.014, 1.75, '#8a7a52', { sides: 5, solid: false, rotZ: lean }); const g = new THREE.PlaneGeometry(0.42, 0.26, b.q === 'low' ? 1 : 4, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.21; p.setZ(i, Math.sin(u * 13 + x) * 0.05 * u * 3); p.setY(i, p.getY(i) - u * u * 0.4); } g.computeVertexNormals(); const back = g.clone(); { const k = back.index!.array as Uint16Array; for (let i = 0; i < k.length; i += 3) { const t = k[i + 1]; k[i + 1] = k[i + 2]; k[i + 2] = t; } back.computeVertexNormals(); } for (const k of [g, back]) b.geo(k, x - lean * 1.6 + 0.22, 1.5, z, color, { grain: 'fabric' }); }

/** Soft snow blown over a hard floor, for b.paint. */
export function spindrift(c: C2, b: SetBuilder, w: number, h: number, n: number, a = 0.5): void { for (let i = 0; i < n; i++) { const x = b.rand(0, w), y = b.rand(0, h), l = b.rand(0.12, 0.45) * w, t = b.rand(0.015, 0.05) * h; const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(206,220,234,${a})`); g.addColorStop(1, 'rgba(206,220,234,0)'); c.save(); c.translate(x, y); c.rotate(-0.35 + b.rand(-0.12, 0.12)); c.scale(l, t); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); } }

// ------------------------------------------------------------------ sky
export interface PolarSky { /** 0..1 */ aurora: number; /** the line of fire on the horizon, 0..1 */ fire: number; /** pillar, ring and side suns made by ice dust in the air, 0..1 */ halo: number }
/** Everything in a polar sky that a normal sky does not have. One draw call. `sun` = direction to the sun. */
export function polarSky(b: SetBuilder, sun: THREE.Vector3, moods: Record<string, PolarSky>): void {
  const u = { uT: { value: 0 }, uS: { value: sun.clone().normalize() }, uK: { value: new THREE.Vector3() } }, to = new THREE.Vector3(), N = b.q === 'low' ? 7 : b.q === 'medium' ? 12 : 18;
  const m = new THREE.Mesh(new THREE.SphereGeometry(b.far * 0.92, 40, 24), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform float uT; uniform vec3 uS,uK;
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 d=normalize(vD), c=vec3(0.);
if(uK.x>.01 && d.y>.03){ float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); for(int i=0;i<${N};i++){ float k=(float(i)+j)/${N}.; vec2 p=d.xz*(1.+k*.62)/(d.y+.12); float w=n2(p*.55+uT*.012)*3.4+n2(p*1.7-uT*.02)*.7; float r=1.-abs(sin(p.x*.42+p.y*.9+w)); r=pow(r,9.); float ray=.45+.55*n2(vec2(dot(p,vec2(.8,-.5))*7.+w*2.,uT*.16)); vec3 col=mix(vec3(.1,.95,.5),mix(vec3(.12,.5,.8),vec3(.5,.18,.62),k),smoothstep(.12,.8,k)); c+=col*r*ray*smoothstep(0.,.14,k)*(1.-k)*(1.-k)*exp(-k*1.2); } c*=uK.x*${(6.2 / N).toFixed(4)}*smoothstep(.05,.3,d.y); }
vec2 a=normalize(d.xz+1e-5), s=normalize(uS.xz); float az=max(0.,dot(a,s));
if(uK.y>.01){ float y=d.y+.012; float n=.75+.25*n2(vec2(atan(d.z,d.x)*26.,2.)); c+=uK.y*(vec3(3.4,1.05,.22)*exp(-pow(y/.0075,2.))*(.12+pow(az,14.))*n + vec3(1.1,.3,.12)*exp(-max(y,0.)*15.)*pow(az,5.)*.55 + vec3(.36,.16,.3)*exp(-max(y,0.)*4.2)*(.25+.5*az)*.26); }
if(uK.z>.01){ float e=acos(clamp(dot(d,uS),-1.,1.)); vec3 r=cross(vec3(0,1,0),uS); float x=dot(d,normalize(r)); float up=d.y-uS.y; float pil=exp(-pow(x/.014,2.))*exp(-abs(up)*7.)*az; float ring=exp(-pow((e-.384)/(e>.384?.05:.012),2.)); float side=exp(-pow(up/.035,2.)); c+=uK.z*(vec3(1.2,.95,.6)*pil*1.3+vec3(1.,.93,.82)*ring*(.16+side*.95)*az+vec3(1.,.78,.45)*exp(-e*8.)*.7); }
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
  m.renderOrder = -9; m.frustumCulled = false; b.add(m); let first = true;
  b.onMood((k) => { const s = moods[k]; if (s) to.set(s.aurora, s.fire, s.halo); if (first) u.uK.value.copy(to); first = false; });
  b.each((dt, t, cam) => { u.uT.value = t; u.uK.value.lerp(to, Math.min(1, dt * 1.6)); m.position.copy(cam.position); m.visible = u.uK.value.x + u.uK.value.y + u.uK.value.z > 0.01; });
}
/** Lets a mood choose where the one real light stands and what colour it has (moon at night, sun in the morning). */
export function keyByMood(b: SetBuilder, moods: Record<string, { from: THREE.Vector3; to: THREE.Vector3; color: string }>): void {
  const probe = new THREE.Object3D(); b.add(probe); b.onMood((k) => { const m = moods[k], l = probe.parent?.parent?.children.find((c): c is THREE.SpotLight => c instanceof THREE.SpotLight); if (!m || !l) return; l.position.copy(m.from); l.target.position.copy(m.to); l.color.set(m.color); l.updateMatrixWorld(); l.target.updateMatrixWorld(); });
}
