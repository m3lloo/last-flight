// Turns a set description into a living place: sky, weather, moods, flickering lamps, reflections.
import * as THREE from 'three';
import type { Quality } from '../game/api';
import { CHANNELS, col, newSetUniforms, SetBuilder, type ActorLight, type ChannelFx, type Mood, type SetDef } from './kit';
import { createCrowd } from './human';
import { DANGER, type CrowdMode } from './rush';
import type { SetId } from '../story/catalog';

const SKY_FRAG = `varying vec3 vD; uniform vec3 uTop,uMid,uHor,uGlow,uGDir; uniform vec2 uG; uniform float uStars,uT;
float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){ vec3 d=normalize(vD); float y=d.y; vec3 c = y>0. ? mix(uHor,mix(uMid,uTop,smoothstep(.12,.75,y)),smoothstep(0.,.22,y)) : mix(uHor,uHor*.45,smoothstep(0.,-.25,y));
if(uStars>.01 && y>0.){ vec3 q=d*190.; vec3 i=floor(q); float r=h31(i); if(r>.9972){ float s=length(fract(q)-.5); c+=vec3(.9,.95,1.)*uStars*smoothstep(.42,.0,s)*(.5+.5*h31(i+3.))*smoothstep(0.,.25,y)*(.8+.2*sin(uT*2.+r*900.)); } }
float g=max(0.,dot(d,uGDir)); c+=uGlow*(pow(g,uG.x)*uG.y + pow(g,uG.x*.12)*uG.y*.18 + smoothstep(.9994,.9998,g)*uG.y*3.*step(400.,uG.x));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export class LoadedSet {
  readonly root = new THREE.Group(); readonly b: SetBuilder; readonly u = newSetUniforms(); readonly key: THREE.SpotLight | null = null;
  mood = ''; exposure = 1; bloom = 0.35; fog = new THREE.Fog(0, 1, 100); grade = { tint: new THREE.Color(1, 1, 1), contrast: 1, saturation: 1 };
  private mats: THREE.Material[]; private sky: THREE.Mesh | null = null; private skyU = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uGDir: { value: new THREE.Vector3(0, 0, -1) }, uG: { value: new THREE.Vector2(60, 0) }, uStars: { value: 0 }, uT: { value: 0 } };
  private cur = CHANNELS.map(() => ({ c: new THREE.Color(1, 1, 1), p: 0 })); private from = CHANNELS.map(() => ({ c: new THREE.Color(1, 1, 1), p: 0 })); private to = CHANNELS.map(() => ({ c: new THREE.Color(1, 1, 1), p: 0, fx: 'steady' as ChannelFx }));
  private amb = { s0: new THREE.Color(), s1: new THREE.Color(), g0: new THREE.Color(), g1: new THREE.Color(), e0: 1, e1: 1, f0: new THREE.Color(), f1: new THREE.Color(), n0: 1, n1: 1, x0: 100, x1: 100, k0: 0, k1: 0 };
  private blend = 1; private blendS = 1; private wx: { pts: THREE.Points; u: { uT: { value: number }; uA: { value: number }; uC: { value: THREE.Vector3 } }; kind: 'dust' | 'rain' | 'snow' | 'embers' }[] = [];
  private env: THREE.WebGLRenderTarget | null = null; private calm: ReturnType<typeof createCrowd>; private scared: ReturnType<typeof createCrowd> | null = null; private cap = 1e9; crowdNow: CrowdMode = 'calm'; private surge = 0; private probe = -1;
  readonly verts: number;

  constructor(readonly def: SetDef, mood: string, readonly q: Quality, label?: string) {
    const b = (this.b = new SetBuilder(q, this.u, mood, label));
    def.build(b);
    // On Low the key light is baked, because real shadows are too expensive there.
    if (b.keyLight && q === 'low') { const k = b.keyLight; b.lights.push({ p: k.from, d: k.to.clone().sub(k.from).normalize(), cos: Math.cos(k.angle), col: k.color, power: k.power * 14, range: k.range, ch: 0, shadow: true, infinite: false }); }
    const f = b.finish(); this.root.add(f.root); this.mats = f.setMats; this.verts = f.staticVerts;
    if (b.keyLight && q !== 'low') {
      const k = b.keyLight, l = new THREE.SpotLight(k.color, 0, k.range, k.angle, 0.7, 1.2); l.position.copy(k.from); l.target.position.copy(k.to); l.castShadow = true;
      l.shadow.mapSize.setScalar(q === 'high' ? 1536 : 768); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03; l.shadow.radius = 5; l.shadow.camera.near = 0.4; l.shadow.camera.far = k.range; this.root.add(l, l.target); this.key = l;
    }
    this.calm = createCrowd(b.people, q); this.root.add(this.calm.root);
    // The same people, afraid: heads down in their seats, or low on the floor. Made now, so nothing stops when the panic starts.
    if (DANGER[def.id as SetId] && b.people.length) { this.scared = createCrowd(b.people.map((p, i) => ({ ...p, pose: p.pose === 'sit' || p.pose === 'sleep' ? (p.at[1] > 0.05 && p.pose === 'sleep' ? p.pose : 'brace') : p.kind === 'guard' ? p.pose : i % 3 ? 'cower' : 'crouch' })), q); this.scared.root.visible = false; this.root.add(this.scared.root); }
    if (Object.values(def.moods).some((m) => m.sky)) { this.sky = new THREE.Mesh(new THREE.SphereGeometry(b.far * 0.94, 32, 20), new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SKY_FRAG })); this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.root.add(this.sky); }
    this.setMood(mood, 0);
  }

  setMood(name: string, seconds = 1.2): void {
    const m: Mood = this.def.moods[name] ?? Object.values(this.def.moods)[0]; this.mood = name;
    this.cur.forEach((c, i) => { this.from[i].c.copy(c.c); this.from[i].p = c.p; });
    CHANNELS.forEach((ch, i) => { const v = m.ch[ch] ?? 0; this.to[i].p = typeof v === 'number' ? v : v[0]; this.to[i].c.copy(typeof v === 'number' ? col('#ffffff') : col(v[1])); this.to[i].fx = m.fx?.[ch] ?? 'steady'; });
    const a = this.amb; a.s0.copy(this.u.uSky.value); a.g0.copy(this.u.uGround.value); a.e0 = this.exposure; a.f0.copy(this.fog.color); a.n0 = this.fog.near; a.x0 = this.fog.far; a.k0 = this.key?.intensity ?? 0;
    a.s1.copy(col(m.ambient[0])).multiplyScalar(m.ambient[2]); a.g1.copy(col(m.ambient[1])).multiplyScalar(m.ambient[2]); a.e1 = m.exposure ?? 1; a.f1.copy(col(m.fog[0])); a.n1 = m.fog[1]; a.x1 = m.fog[2]; a.k1 = (m.key ?? 0) * (this.b.keyLight?.power ?? 0) * 14;
    this.bloom = m.bloom ?? 0.35; this.grade.tint.set(m.grade?.tint ?? '#ffffff'); this.grade.contrast = m.grade?.contrast ?? 1.04; this.grade.saturation = m.grade?.saturation ?? 0.96;
    if (m.sky && this.sky) { const s = m.sky, k = this.skyU; k.uTop.value.set(s.top); k.uMid.value.set(s.mid); k.uHor.value.set(s.horizon); k.uStars.value = s.stars ?? 0; if (s.glow) { k.uGlow.value.set(s.glow.color); k.uGDir.value.set(...s.glow.dir).normalize(); k.uG.value.set(2 / Math.max(0.0008, s.glow.size * s.glow.size), s.glow.power); } else k.uG.value.set(60, 0); }
    if (this.sky) this.sky.visible = !!m.sky;
    this.blend = seconds > 0 ? 0 : 1; this.blendS = Math.max(0.01, seconds); this.weather(m); this.b.moodHooks.forEach((f) => f(name)); this.step(0, 0);
  }

  get crowd(): ReturnType<typeof createCrowd> { return this.scared && (this.crowdNow === 'fear' || this.crowdNow === 'run') ? this.scared : this.calm; }
  /** calm: as built. fear: everybody is down. run: most of them are gone from their places, because they run (rush.ts). gone: nobody is left. */
  setCrowd(m: CrowdMode): void { if (m === this.crowdNow) return; this.crowdNow = m; this.probe = -1; this.show(); }
  limit(n: number): void { this.cap = n; this.show(); }
  private show(): void { const c = this.crowd, all = this.b.people.length; for (const x of [this.calm, this.scared]) if (x) x.root.visible = x === c && this.crowdNow !== 'gone'; c.limit(Math.min(this.cap, this.crowdNow === 'run' ? Math.round(all * 0.4) : this.cap)); }

  /** A short power dip, for explosions and slammed doors. */
  jolt(): void { this.surge = 0.5; }

  private step(dt: number, t: number): void {
    this.blend = Math.min(1, this.blend + dt / this.blendS); const k = this.blend * this.blend * (3 - 2 * this.blend), a = this.amb; this.surge = Math.max(0, this.surge - dt);
    this.to.forEach((to, i) => {
      const c = this.cur[i]; c.c.copy(this.from[i].c).lerp(to.c, k); c.p = this.from[i].p + (to.p - this.from[i].p) * k;
      const e = c.p * fxLevel(to.fx, t, i) * (this.surge > 0 && i < 2 ? 0.25 + 0.75 * Math.abs(Math.sin(t * 47)) : 1); this.u.uChE.value[i] = e; this.u.uCh.value[i].copy(c.c).multiplyScalar(e);
    });
    this.u.uSky.value.copy(a.s0).lerp(a.s1, k); this.u.uGround.value.copy(a.g0).lerp(a.g1, k); this.exposure = a.e0 + (a.e1 - a.e0) * k; this.fog.color.copy(a.f0).lerp(a.f1, k); this.fog.near = a.n0 + (a.n1 - a.n0) * k; this.fog.far = a.x0 + (a.x1 - a.x0) * k;
    if (this.key) this.key.intensity = (a.k0 + (a.k1 - a.k0) * k) * fxLevel(this.to[0].fx, t, 0);
  }
  update(dt: number, t: number, cam: THREE.Camera): void {
    this.step(dt, t); this.skyU.uT.value = t; if (this.sky) this.sky.position.copy(cam.position);
    for (const f of this.b.updates) f(dt, t, cam);
    for (const w of this.wx) { w.u.uT.value = t; w.u.uC.value.copy(cam.position); }
    this.crowd.update(dt, t); const c = this.crowd.probes; if (c.length) { const first = this.probe < 0; for (let i = 0; i < (first ? c.length : 1); i++) { this.probe = (this.probe + 1) % c.length; this.light(c[this.probe].at, c[this.probe].light); } }
  }
  light(p: THREE.Vector3, L: ActorLight): void { this.b.sample(p, L, this.u.uCh.value); }

  /** Photographs the set from its middle, so glossy floors and metal reflect it. */
  reflect(r: THREE.WebGLRenderer, scene: THREE.Scene): void {
    if (this.q === 'low') return;
    const rt = new THREE.WebGLCubeRenderTarget(this.q === 'high' ? 256 : 128, { type: THREE.HalfFloatType, generateMipmaps: false }), cam = new THREE.CubeCamera(0.1, this.b.far, rt), pm = new THREE.PMREMGenerator(r), tone = r.toneMapping; cam.position.copy(this.b.probeAt); cam.updateMatrixWorld(true);
    const hidden = scene.children.filter((c) => c !== this.root && c.visible); hidden.forEach((c) => (c.visible = false)); r.toneMapping = THREE.NoToneMapping; const people = this.crowd.root, seen = people.visible; people.visible = false; cam.update(r, scene); people.visible = seen; r.toneMapping = tone; hidden.forEach((c) => (c.visible = true));
    const env = pm.fromCubemap(rt.texture); for (const m of this.mats) { (m as THREE.MeshStandardMaterial).envMap = env.texture; (m as THREE.MeshStandardMaterial).envMapIntensity = 1; m.needsUpdate = true; }
    this.env?.dispose(); this.env = env; rt.dispose(); pm.dispose();
  }
  get envMap(): THREE.Texture | null { return this.env?.texture ?? null; }

  private weather(m: Mood): void {
    for (const w of this.wx) { this.root.remove(w.pts); w.pts.geometry.dispose(); (w.pts.material as THREE.Material).dispose(); } this.wx = [];
    const f = this.q === 'low' ? 0.35 : this.q === 'medium' ? 0.7 : 1;
    for (const kind of ['dust', 'rain', 'snow', 'embers'] as const) {
      const amount = m[kind]; if (!amount) continue;
      const n = Math.round({ dust: 350, rain: 2600, snow: 2400, embers: 160 }[kind] * amount * f), p = new Float32Array(n * 3), box = { dust: [14, 6, 14], rain: [26, 14, 26], snow: [30, 14, 30], embers: [18, 7, 18] }[kind]; for (let i = 0; i < n * 3; i++) p[i] = Math.random();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const u = { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3(...(box as [number, number, number])) }, uL: this.u.uSky, uM: { value: this.u.uCh.value[0] } };
      const move = { dust: 'q.x += sin(uT*.11+q.y*9.)*.03+uT*.004; q.y += uT*.006; q.z += cos(uT*.09+q.x*8.)*.03;', rain: 'q.y -= uT*(1.05+.25*q.x); q.x += uT*.06;', snow: 'q.y -= uT*(.09+.06*q.x); q.x += uT*.16+sin(uT*.7+q.z*20.)*.02; q.z += uT*.03;', embers: 'q.y += uT*(.05+.06*q.z); q.x += sin(uT*.6+q.z*30.)*.04;' }[kind];
      const size = { dust: 2.2, rain: 26, snow: 5.5, embers: 4 }[kind];
      const colr = { dust: 'uL*1.4+uM*.22', rain: 'uL*1.3+uM*.12+vec3(.02)', snow: 'uL*2.4+uM*.4+vec3(.03)', embers: 'vec3(1.6,.55,.12)' }[kind];
      const shape = kind === 'rain' ? 'float x=abs(gl_PointCoord.x-.5)*2.; float a=smoothstep(.07,0.,x)*(1.-abs(gl_PointCoord.y-.5)*2.)*.4;' : 'float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,d)*.55;';
      const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `uniform float uT; uniform vec3 uC,uB; varying float vA; void main(){ vec3 q=position; ${move} vec3 o=uC/uB; q=fract(q-o)-.5; vec3 w=uC+q*uB; ${kind === 'rain' || kind === 'snow' ? 'if(w.y<.02) w.y=-50.;' : ''} vec4 mv=viewMatrix*vec4(w,1.); vA=smoothstep(.5,.36,max(max(abs(q.x),abs(q.y)),abs(q.z)))*smoothstep(.35,1.6,-mv.z); gl_Position=projectionMatrix*mv; gl_PointSize=min(60.,${size.toFixed(1)}*7./max(.6,-mv.z)); }`, fragmentShader: `uniform vec3 uL,uM; varying float vA; void main(){ ${shape} gl_FragColor=vec4((${colr})*a*vA,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
      const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 6; this.root.add(pts); this.wx.push({ pts, u, kind });
    }
  }
  dispose(): void { this.root.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mt = m.material as THREE.Material | THREE.Material[] | undefined; for (const x of Array.isArray(mt) ? mt : mt ? [mt] : []) { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); } }); this.env?.dispose(); this.key?.shadow.map?.dispose(); }
}

function fxLevel(fx: ChannelFx, t: number, seed: number): number {
  const n = (f: number) => { const x = Math.sin(Math.floor(t * f) * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
  switch (fx) {
    case 'steady': return 1;
    case 'flicker': return n(3) > 0.82 ? (n(24) > 0.45 ? 1 : 0.25) : 1;
    case 'dying': return n(2.3) > 0.45 ? (n(19) > 0.55 ? 0.8 : 0.08) : 0.12;
    case 'pulse': return 0.25 + 0.75 * Math.max(0, Math.sin(t * 3.4)) ** 2;
    case 'strobe': return t % 1.1 < 0.09 || (t % 1.1 > 0.18 && t % 1.1 < 0.25) ? 1.6 : 0.05;
    case 'fire': return 0.82 + 0.1 * Math.sin(t * 9.1) + 0.08 * Math.sin(t * 17.3 + 1) + 0.08 * (n(11) - 0.5);
    case 'breathe': return 0.8 + 0.2 * Math.sin(t * 0.9);
  }
}
