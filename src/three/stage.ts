// The stage: loads sets, places people, plays cutscenes, and lets the player walk around.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { audio } from '../audio';
import { NAMES, SETS, type CharId, type Emotion, type Pose, type SetId } from '../story/catalog';
import type { CutShot, Shot, StageEvent, StageState, TaskSpec, View } from '../engine/types';
import type { Focus, Quality, RunHud, RunResult, StageApi } from '../game/api';
import { Director, type Subject } from './director';
import { createHands, createHuman, type Human } from './human';
import { facesReady } from './human/faces';
import { crowdMode, DANGER, Rush, LIFE, walkers } from './rush';
import { Steer, type Body as Near } from './steer';
import { type ActorLight, blocked, defineSet, haloHeight, type SetDef } from './kit';
import { LensPass } from './lens';
import { Nav } from './nav';
import { LoadedSet } from './set';

const DEFS = Object.fromEntries(Object.entries(import.meta.glob<{ default: SetDef }>(['./sets/*.ts', '!./sets/_*.ts'], { eager: true })).map(([k, m]) => [k.replace(/^.*\/(\w+)\.ts$/, '$1'), m.default]));
/** Stands in when a set file is missing, so the game never stops. */
const blank = (id: SetId): SetDef => defineSet({ id, surface: 'concrete', moods: { any: { ch: { main: 1 }, ambient: ['#7f93ab', '#2a2622', 0.3], fog: ['#11161c', 6, 40] } }, build(b) {
  b.walk(-8, -8, 8, 8); b.box(0, -0.2, 0, 18, 0.2, 18, '#4b5056', { grain: 'concrete', solid: false }); b.light({ at: [0, 4, 0], color: '#cfe0ff', power: 16, range: 16 });
  SETS[id].marks.forEach((m, i, a) => { const an = (i / a.length) * 6.283; b.mark(m, [Math.sin(an) * 3, 0, Math.cos(an) * 3], [0, 0]); }); SETS[id].spots.forEach((m, i, a) => { const an = (i / a.length) * 6.283 + 0.2; b.spot(m, [Math.sin(an) * 6, 1, Math.cos(an) * 6]); }); SETS[id].views.forEach((v, i) => b.view(v, [Math.sin(i) * 7, 2, Math.cos(i) * 7], [0, 1, 0]));
} });

interface Actor { id: CharId; h: Human; pos: THREE.Vector3; yaw: number; goalYaw: number; path: THREE.Vector3[]; speed: number; v: number; pose: Pose; emotion: Emotion; look: CharId | 'you' | null | undefined; seat: number; end: { pose: Pose; yaw: number; seat: number } | null; leaving: number; talkUntil: number; steer: Steer; /** seconds without a way */ wait: number; /** real speed */ real: number; still: number; /** had to stop while doing this */ moving: Pose | null }
interface Explore { v: Extract<View, { k: 'explore' }>; on: Parameters<StageApi['startExplore']>[1]; auto: { key: string; path: THREE.Vector3[]; t: number } | null; focus: string | null }
interface Run { t: TaskSpec; on: Parameters<StageApi['startRun']>[2]; relaxed: boolean; time: number; limit: number | null; exposure: number; danger: number; goal: THREE.Vector3; grabs: { id: string; pos: THREE.Vector3; got: boolean }[]; guards: { h: Human; path: THREE.Vector3[]; i: number; pos: THREE.Vector3; yaw: number; wait: number; speed: number; cone: THREE.Mesh; alert: number }[]; props: THREE.Object3D[]; zones: { m: THREE.Mesh; z: import('./kit').SunZone; ph: number }[]; hudAt: number; over: boolean; hurt: number }

const TIERS: Record<Quality, { dpr: [number, number]; aa: boolean }> = { low: { dpr: [0.5, 1], aa: true }, medium: { dpr: [0.6, 1], aa: true }, high: { dpr: [0.7, 1.5], aa: true } };
const V = () => new THREE.Vector3(), v1 = V(), v2 = V(), v3 = V(), v4 = V();
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

class Stage implements StageApi {
  activeQuality: Quality = 'medium'; fps = 60;
  private host: HTMLElement | null = null; private r: THREE.WebGLRenderer | null = null; private scene = new THREE.Scene(); private comp: EffectComposer | null = null; private bloom: UnrealBloomPass | null = null; private gradeP: ShaderPass | null = null; private lens: LensPass | null = null;
  private veil = document.createElement('div'); private set: LoadedSet | null = null; private setKey = ''; private cache: { key: string; s: LoadedSet }[] = []; private nav: Nav | null = null;
  private actors = new Map<CharId, Actor>(); private people = new Map<CharId, Human>(); private last: StageState | null = null;
  private you = new THREE.Vector3(0, 0, 3); private yaw = 0; private pitch = 0; private vel = V(); private bob = 0; private stepAcc = 0; private eyeH = 1.62; private placed = '';
  private keys = new Set<string>(); private drag: { x: number; y: number; moved: number; id: number } | null = null; private locked = false;
  private ex: Explore | null = null; private run: Run | null = null; private paused = false; private time = 0; private prev = 0; private scale = 1; private frame: number[] = []; private ceiling = 9; private slow = 0; private want: Quality | 'auto' = 'auto';
  private opts = { reduceMotion: false, reduceFlash: false, sensitivity: 1, invertY: false }; private lines = 0; private lastWho: CharId | null = null; private hands: ReturnType<typeof createHands> | null = null; private look = 0; private dots: THREE.Points | null = null; private dotKeys: string[] = []; private envTick = 0; private token = 0; private blobs: THREE.InstancedMesh | null = null;
  readonly dir = new Director(() => this.set?.b ?? null, (id) => this.subject(id), () => [...this.actors.keys()].map((id) => this.subject(id)!), () => this.eye(v3));

  // ------------------------------------------------------------ setup
  mount(host: HTMLElement): void {
    this.host = host; Object.assign(this.veil.style, { position: 'absolute', inset: '0', background: '#000', opacity: '1', pointerEvents: 'none', transition: 'opacity .35s linear', zIndex: '2', display: 'grid', placeItems: 'center', color: '#8d959c', font: '500 15px sans-serif', letterSpacing: '.18em' });
    const vig = document.createElement('div'); Object.assign(vig.style, { position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: '1', background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(0,0,0,.42) 100%)' }); host.append(vig, this.veil);
    this.activeQuality = this.pickTier(); this.makeRenderer(); this.listen(); addEventListener('resize', () => this.askSize()); this.prev = performance.now(); const loop = (now: number) => { requestAnimationFrame(loop); this.tick(now); }; requestAnimationFrame(loop);
  }
  private pickTier(): Quality {
    if (this.want !== 'auto') return this.want;
    const saved = safeGet('lastflight.tier2'); if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
    const gl = document.createElement('canvas').getContext('webgl2'); const e = gl?.getExtension('WEBGL_debug_renderer_info'), n = gl && e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; gl?.getExtension('WEBGL_lose_context')?.loseContext();
    if (/RTX|GTX|Radeon (RX|Pro)|Arc\(TM\) [AB]|Apple M\d/i.test(n)) return 'high'; if (/SwiftShader|Basic Render|Mali|Adreno|\bHD Graphics|Intel.*GMA/i.test(n) || (navigator.hardwareConcurrency ?? 4) <= 2) return 'low'; return 'medium';
  }
  configure(o: Parameters<StageApi['configure']>[0]): void {
    this.opts = o; this.dir.reduceMotion = o.reduceMotion; if (o.quality === this.want) return; if (o.quality === 'auto') safeDel('lastflight.tier2'); this.want = o.quality; this.switchTier(this.pickTier());
  }
  private switchTier(q: Quality): void {
    if (q === this.activeQuality || !this.host) { this.activeQuality = q; return; }
    this.activeQuality = q; const mood = this.set?.mood; for (const c of this.cache) c.s.dispose(); this.cache = []; if (this.set) this.scene.remove(this.set.root); this.set = null; this.setKey = ''; for (const a of this.actors.values()) this.scene.remove(a.h.root); this.actors.clear(); for (const h of this.people.values()) h.dispose(); this.people.clear(); this.hands?.root.removeFromParent(); this.hands = null;
    this.rush?.dispose(); this.rush = null; this.makeRenderer(); const s = this.last; if (s?.set) { const ex = this.ex, shot = this.dir.current, you = this.you.clone(), placed = this.placed, free = !!(this.ex || this.run); void this.load(s.set, mood || s.mood, s.label).then(() => { this.place(s); this.background(); if (free) { this.you.copy(you); this.placed = placed; this.dir.owned = false; } if (ex) this.dots = this.makeDots(ex.v); else if (shot) this.dir.shot(shot); }); }
  }
  private makeRenderer(): void {
    const t = TIERS[this.activeQuality], old = this.r; const r = new THREE.WebGLRenderer({ antialias: t.aa && this.activeQuality !== 'high', powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = this.activeQuality !== 'low'; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    Object.assign(r.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', touchAction: 'none' }); this.host!.prepend(r.domElement); if (old) { old.domElement.remove(); this.comp?.dispose(); old.dispose(); old.forceContextLoss(); } this.r = r; this.comp = null;
    r.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (this.r === r) setTimeout(() => { if (this.r === r) { const q = this.activeQuality; this.activeQuality = q === 'low' ? 'medium' : 'low'; this.switchTier(q); } }, 400); });
    this.pointer(r.domElement); this.scale = Math.min(t.dpr[1], Math.max(t.dpr[0], devicePixelRatio)); this.ceiling = this.scale;
    if (this.activeQuality === 'high') { const c = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) })); c.addPass(new RenderPass(this.scene, this.dir.cam)); this.lens = new LensPass(this.dir.cam); c.addPass(this.lens); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.35, 0.55, 0.92); c.addPass(this.bloom); c.addPass(new OutputPass()); this.gradeP = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uK: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; uniform float uT; uniform vec3 uTint; uniform vec2 uK; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uK.y)*uTint; c=(c-.42)*uK.x+.42; c+=(h(floor(vUv*vec2(960.,540.))+fract(uT)*91.)-.5)*.028*(1.-l*.6); gl_FragColor=vec4(c,1.); }' }); c.addPass(this.gradeP); this.comp = c; }
    this.resize();
  }
  /** Changing the size wipes the picture, so it may only happen right before the next drawing. Otherwise an empty frame is shown: a blink. */
  private sized = false;
  askSize(): void { this.sized = true; }
  private resize(): void {
    if (!this.r || !this.host) return; const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight); this.r.setPixelRatio(this.scale); this.r.setSize(w, h, false); if (this.comp) { this.comp.setPixelRatio(this.scale); this.comp.setSize(w, h); this.bloom!.resolution.set(w / 2, h / 2); }
    this.dir.aspect = this.dir.cam.aspect = w / h; this.dir.cam.updateProjectionMatrix(); haloHeight.value = h * this.scale;
  }

  // ------------------------------------------------------------ sets
  private fade(on: boolean, s = 0.35, color = '#000'): Promise<void> { this.veil.style.background = color; this.veil.style.transition = `opacity ${s}s linear`; this.veil.style.opacity = on ? '1' : '0'; return new Promise((ok) => setTimeout(ok, s * 1000)); }
  private async load(id: SetId, mood: string, label?: string): Promise<void> { await facesReady();
    this.fallT = -1; const key = `${id}|${label ?? ''}`; if (this.set && this.setKey === key) { this.set.setMood(mood, 0); this.relight(); return; }
    this.rush?.dispose(); this.rush = null; if (this.set) this.scene.remove(this.set.root); let e = this.cache.find((c) => c.key === key);
    if (!e) { this.veil.textContent = this.veil.style.opacity === '1' ? 'Loading' : ''; await new Promise((ok) => setTimeout(ok, 40)); const def = DEFS[id] ?? blank(id); let s: LoadedSet; try { s = new LoadedSet(def, mood, this.activeQuality, label); } catch (err) { console.error(`Set "${id}" failed to build`, err); s = new LoadedSet(blank(id), mood, this.activeQuality, label); } e = { key, s }; this.cache.push(e); while (this.cache.length > (this.activeQuality === 'low' ? 2 : 3)) this.cache.shift()!.s.dispose(); } else { this.cache = [...this.cache.filter((c) => c !== e), e]; }
    this.set = e.s; this.setKey = key; this.scene.add(e.s.root); this.scene.fog = e.s.fog; e.s.setMood(mood, 0); this.dir.cam.far = e.s.b.far * 2.2; this.dir.cam.updateProjectionMatrix(); this.nav = new Nav(e.s.b); this.placed = ''; this.dir.newScene(); e.s.update(0.001, this.time, this.dir.cam); this.fill(); this.relight();
    this.veil.textContent = ''; const seat = e.s.b.marks.your_seat; if (seat) this.you.copy(seat.pos); else { const w = e.s.b.walkable[0]; if (w) this.you.copy(this.nav.snap((w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2)); }
  }
  private relight(): void { if (!this.set || !this.r) return; for (const a of this.actors.values()) a.h.root.visible = false; this.set.reflect(this.r, this.scene); for (const a of this.actors.values()) a.h.root.visible = true; }
  private human(id: CharId): Human { let h = this.people.get(id); if (!h) { h = createHuman(id, this.activeQuality); this.people.set(id, h); if (this.people.size > 26) for (const [k, x] of this.people) if (!this.actors.has(k)) { x.dispose(); this.people.delete(k); break; } } return h; }

  // ------------------------------------------------------------ people
  private souls = 61;
  /** How many people are still on the plane. The cabin empties as the story goes on. */
  aboard(n: number): void { if (n === this.souls) return; this.souls = n; this.fill(); }
  private fill(): void { if (this.set && this.setKey.startsWith('cabin')) this.set.limit(Math.max(0, Math.round(((this.souls - 12) / 49) * this.set.b.people.length))); }
  private subject(id: CharId): Subject | null { const a = this.actors.get(id); return a ? { id, head: a.h.head(V()), yaw: a.yaw } : null; }
  /** Where someone really stops: on the mark, or one step beside it when another person is already there (or on the way there). */
  private free(id: CharId, m: { pos: THREE.Vector3; yaw: number }): THREE.Vector3 {
    const others = [...this.actors.values()].filter((o) => o.id !== id && !o.leaving).map((o) => o.path[o.path.length - 1] ?? o.pos), gap = (x: number, z: number) => others.reduce((d, o) => Math.min(d, Math.hypot(o.x - x, o.z - z)), 9);
    if (gap(m.pos.x, m.pos.z) >= 0.5) return m.pos.clone();
    let best = m.pos, bd = gap(m.pos.x, m.pos.z); for (const far of [0.8, 1.2]) for (const side of [1.571, -1.571, 2.4, -2.4, 3.142, 0.8, -0.8]) { const x = m.pos.x + Math.sin(m.yaw + side) * far, z = m.pos.z + Math.cos(m.yaw + side) * far, d = gap(x, z); if (d > bd + 0.05 && this.nav?.ok(x, z)) { bd = d; best = V().set(x, m.pos.y, z); if (d >= 0.7) return best; } }
    return best.clone();
  }
  private spawn(id: CharId, mark: string, pose: Pose, emotion: Emotion, look?: CharId | 'you' | null): Actor {
    const m = this.set!.b.marks[mark] ?? Object.values(this.set!.b.marks)[0], h = this.human(id); let a = this.actors.get(id);
    if (!a) { a = { id, h, pos: V(), yaw: 0, goalYaw: 0, path: [], speed: 1.35, v: 0, pose, emotion, look, seat: 0, end: null, leaving: 0, talkUntil: 0, steer: new Steer(), wait: 0, real: 0, still: 0, moving: null }; this.actors.set(id, a); this.scene.add(h.root); }
    if (m) { const p = this.free(id, m), moved = p.distanceTo(m.pos) > 0.1; a.pos.copy(p); a.yaw = a.goalYaw = m.yaw; a.seat = moved ? 0 : m.seat; if (moved && pose === 'sit') pose = 'stand'; } a.path = []; a.end = null; a.v = 0; a.leaving = 0; a.look = look; a.emotion = emotion; h.setSpeed(0); h.setTalking(false); h.setSeat(a.seat || 0.45); this.pose(a, pose, 0); h.setEmotion(emotion, 0); h.lookAt(null); h.root.position.copy(a.pos); h.root.rotation.set(0, a.yaw, 0); h.update(0.4, this.time + id.length * 3.1); return a;
  }
  // ------------------------------------------------------------ danger
  private rush: Rush | null = null; private tune = '';
  /** Background people do what the scene says: calm, afraid, or running. Called whenever place, mood or music change. */
  private background(): void {
    const s = this.set, id = this.last?.set; if (!s || !id || !this.setKey.startsWith(id + '|')) return; const m = crowdMode(id, s.mood, this.tune, this.last?.crowd); s.setCrowd(m);
    const n = m === 'calm' && this.run?.t.kind !== 'sneak' ? walkers(id, s.mood, this.activeQuality) : 0;
    if (m === 'run' && this.nav) { this.ready(); if (this.rush && !(this.rush.on && this.rush.mode === 'run')) { this.rush.start('run'); this.scatter(); } } else if (n && this.nav) { this.ready(); this.rush?.start('walk', n); } else this.rush?.stop();
  }
  private ready(): void { const id = this.last?.set; if (this.rush || !id || !this.set || !this.nav || !(DANGER[id]?.run || LIFE[id])) return; this.rush = new Rush(this.set.b, this.nav, this.activeQuality, id); this.scene.add(this.rush.root); }
  /** The moment a panic starts, the named people jump away from where they stood and come back to their place. */
  private scatter(): void {
    for (const a of this.actors.values()) { if (a.path.length || a.leaving || a.seat || !['stand', 'phone', 'arms_crossed', 'lean'].includes(a.pose)) continue; if (['neutral', 'warm', 'worried', 'tired', 'relieved', 'suspicious'].includes(a.emotion)) { a.emotion = 'afraid'; a.h.setEmotion('afraid'); }
      const w = a.yaw + 1.6 + Math.random() * 3, out = this.nav!.snap(a.pos.x + Math.sin(w) * 2.6, a.pos.z + Math.cos(w) * 2.6), go = this.nav!.path(a.pos, out), back = this.nav!.path(out, a.pos); if (!go.length || !back.length) continue; a.path = [...go, ...back]; a.speed = 3.3; a.end = { pose: 'stand', yaw: a.yaw, seat: 0 }; this.pose(a, 'run', 0.2); }
  }
  /** While you walk around, the named people live too: a few steps, another way to stand, a look at somebody else. They always go back to their place. */
  private habits = new Map<CharId, { next: number; home: { pos: THREE.Vector3; yaw: number; pose: Pose } | null }>();
  private habit(): void {
    for (const a of this.actors.values()) {
      let h = this.habits.get(a.id); if (!h) this.habits.set(a.id, (h = { next: this.time + 1 + Math.random() * 6, home: null })); if (this.time < h.next || a.path.length || a.leaving) continue; h.next = this.time + 4 + Math.random() * 8;
      if (a.pos.distanceTo(this.you) < 3 || this.ex?.auto || this.ex?.focus === a.id) continue;
      if (h.home) { const go = this.nav!.path(a.pos, h.home.pos); if (go.length) { a.path = go; a.speed = 1; a.end = { ...h.home, seat: 0 }; this.pose(a, 'walk', 0.3); } h.home = null; continue; }
      if (a.seat || !['stand', 'phone', 'arms_crossed'].includes(a.pose)) { if (a.seat && a.look === undefined) { const o = this.partner(a); a.look = o && Math.random() < 0.6 ? o.id : undefined; const id = a.look; if (id) setTimeout(() => { if (a.look === id) a.look = undefined; }, 3500); } continue; }
      if (Math.random() < 0.6) { const w = Math.random() * 6.28, d = 1.2 + Math.random() * 1.4, to = this.nav!.snap(a.pos.x + Math.sin(w) * d, a.pos.z + Math.cos(w) * d); if ([...this.actors.values()].some((o) => o !== a && o.pos.distanceTo(to) < 0.9)) continue; const go = this.nav!.path(a.pos, to); if (!go.length || go.length > 4) continue; h.home = { pos: a.pos.clone(), yaw: a.yaw, pose: a.pose }; a.path = go; a.speed = 0.95; a.end = { pose: a.pose, yaw: w + (Math.random() - 0.5) * 2, seat: 0 }; this.pose(a, 'walk', 0.3); }
      else a.goalYaw = a.yaw + (Math.random() - 0.5) * 1.6;
    }
  }
  /** The walk is over: whoever strolled away goes back, except the person you now talk to. */
  private homeAgain(): void { for (const [id, h] of this.habits) { const a = this.actors.get(id); if (a && h.home && a.pos.distanceTo(this.you) > 2.6) { const go = this.nav?.path(a.pos, h.home.pos) ?? []; if (go.length) { a.path = go; a.speed = 1.2; a.end = { ...h.home, seat: 0 }; this.pose(a, 'walk', 0.2); } } } this.habits.clear(); }
  /** In a chase nobody waits on their mark like a statue: they come running into the picture. */
  private hurry(): void {
    if (this.tune !== 'chase' || !this.nav || this.set?.b.marks.your_seat) return;
    for (const a of this.actors.values()) { if (a.pose !== 'stand' || a.seat || !['afraid', 'desperate', 'worried', 'shock'].includes(a.emotion)) continue; const to = a.pos.clone(), from = this.nav.snap(to.x - Math.sin(a.yaw) * 4, to.z - Math.cos(a.yaw) * 4), path = this.nav.path(from, to); let len = 0, p = from; for (const q of path) { len += p.distanceTo(q); p = q; }
      if (!path.length || len < 1.8 || len > 8) continue; a.pos.copy(from); a.path = path; a.speed = a.v = 3.6; a.end = { pose: 'stand', yaw: a.yaw, seat: 0 }; a.yaw = Math.atan2(path[0].x - from.x, path[0].z - from.z); this.pose(a, 'run', 0); }
  }
  private fallT = -1; private fallY = 1.6;
  /** The player's own death, through their own eyes: the legs go, the floor comes up, the picture leaves. */
  private async die(how: 'sun' | 'shot' | 'cold' | 'hit'): Promise<void> {
    const my = this.token; this.stopExplore(); const near = [...this.actors.values()].sort((a, b) => a.pos.distanceTo(this.you) - b.pos.distanceTo(this.you))[0], cam = this.dir.cam, at = near ? near.h.head(V()) : V().set(this.you.x, 1.3, this.you.z - 3);
    cam.position.set(this.you.x, this.set?.b.marks.your_seat ? 1.15 : 1.6, this.you.z); if (cam.position.distanceTo(at) < 0.6) cam.position.z += 0.9; cam.lookAt(at); this.dir.sync(at); this.dir.owned = false; this.fallY = cam.position.y;
    if (how === 'shot') { audio.sfx('gunshot'); this.flash('red', 0.9); this.dir.shake(0.8); } else if (how === 'sun') { audio.sfx('sun_burn'); this.flash('white', 1.4); } else if (how === 'hit') { audio.sfx('metal_bang'); this.flash('black', 0.5); this.dir.shake(1); } else audio.sfx('wind_gust');
    const wait = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000)); await wait(how === 'cold' ? 1.2 : 0.35); if (my !== this.token) return; this.fallT = 0; audio.sfx('gasp'); await wait(0.85); if (my !== this.token) return; audio.sfx('body_fall'); this.dir.shake(0.35);
    await wait(0.7); audio.sfx('heartbeat'); if (my !== this.token) return; await this.fade(true, 1.9, how === 'sun' ? '#fff3dc' : how === 'cold' ? '#c9d6e2' : '#000');
  }
  private pose(a: Actor, p: Pose, s?: number): void { a.pose = p; a.h.setPose(p === 'sit' && !a.seat ? 'stand' : p, s); }
  private place(s: StageState): void {
    for (const [id, a] of [...this.actors]) if (!s.actors[id]) { this.scene.remove(a.h.root); this.actors.delete(id); }
    for (const [id, x] of Object.entries(s.actors) as [CharId, NonNullable<StageState['actors'][CharId]>][]) this.spawn(id, x.mark, x.pose, x.emotion, x.look);
    // The player stands where the camera can include everyone: near the group, on free floor.
    if (this.nav && this.actors.size && !this.set!.b.marks.your_seat) { v1.set(0, 0, 0); for (const a of this.actors.values()) v1.add(a.pos); v1.divideScalar(this.actors.size); let best = -1e9; for (let i = 0; i < 12; i++) { const an = (i / 12) * 6.283, x = v1.x + Math.sin(an) * 1.9, z = v1.z + Math.cos(an) * 1.9; if (!this.nav.ok(x, z)) continue; let d = 9; for (const a of this.actors.values()) d = Math.min(d, Math.hypot(a.pos.x - x, a.pos.z - z)); let f = 0; for (const a of this.actors.values()) f += Math.cos(angle(Math.atan2(x - a.pos.x, z - a.pos.z) - a.yaw)); const sc = Math.min(1.4, d) * 2 + f / this.actors.size; if (sc > best) { best = sc; this.you.set(x, 0, z); } } }
  }
  private act(e: Extract<StageEvent, { t: 'act' }>, instant = false): void {
    if (e.out) { const a = this.actors.get(e.who); if (a && a.pose === 'die') return; if (a) { a.leaving = 0.01; const away = v1.copy(a.pos).sub(this.dir.cam.position).setY(0).normalize(), to = this.nav?.snap(a.pos.x + away.x * 4, a.pos.z + away.z * 4); if (to) { a.path = this.nav!.path(a.pos, to); a.speed = 1.6; if (a.pose === 'sit') this.pose(a, 'stand', 0.4); } } return; }
    let a = this.actors.get(e.who); if (!a || a.leaving) { a = this.spawn(e.who, e.mark ?? 'center', e.pose ?? 'stand', e.emotion ?? 'neutral', e.look); return; }
    if (e.emotion) { a.emotion = e.emotion; a.h.setEmotion(e.emotion); } if (e.look !== undefined) a.look = e.look;
    const m = e.mark ? this.set?.b.marks[e.mark] : null;
    const to = m ? this.free(e.who, m) : null, aside = !!(m && to && to.distanceTo(m.pos) > 0.1), seat = m && !aside ? m.seat : 0;
    if (m && to && to.distanceTo(a.pos) > 0.25) {
      let pose = e.pose ?? (seat ? 'sit' : 'stand'); if (aside && pose === 'sit') pose = 'stand'; if (instant || !this.nav) { a.pos.copy(to); a.yaw = m.yaw; a.seat = seat; a.h.setSeat(seat || 0.45); this.pose(a, pose, 0); return; }
      a.path = this.nav.path(a.pos, to); let len = 0; let p = a.pos; for (const q of a.path) { len += p.distanceTo(q); p = q; } a.speed = e.run ? 3.7 : len > 7 ? 1.75 : 1.4; a.end = { pose, yaw: m.yaw, seat };
      // Nobody waits for a long walk: start closer when the way is very long.
      let skip = len - (e.run ? 14 : 8); while (skip > 0 && a.path.length > 1) { const d = a.pos.distanceTo(a.path[0]); if (d > skip) { a.pos.lerp(a.path[0], skip / d); break; } a.pos.copy(a.path.shift()!); skip -= d; } if (a.pose !== 'carry' && a.pose !== 'hurt') this.pose(a, e.run ? 'run' : 'walk', 0.3);
    } else { if (m) a.goalYaw = m.yaw; if (e.pose) { if (e.pose === 'sit' && m) { a.seat = m.seat; a.h.setSeat(m.seat || 0.45); } this.pose(a, e.pose); } }
  }
  /** Everybody with a name, and you, as things to walk around. */
  private bodies(not?: Actor): Near[] { const o: Near[] = []; for (const a of this.actors.values()) if (a !== not) o.push({ x: a.pos.x, z: a.pos.z, vx: Math.sin(a.yaw) * a.real, vz: Math.cos(a.yaw) * a.real, gap: 0.7 }); if (this.ex || this.run) o.push({ x: this.you.x, z: this.you.z, vx: 0, vz: 0, gap: 0.8 }); return o; }
  private updateActors(dt: number, t: number): void {
    const cam = this.dir.cam.position, sp = this.lastWho ? this.actors.get(this.lastWho) : null;
    for (const a of [...this.actors.values()]) {
      if (a.leaving) { a.leaving += dt; v1.copy(a.pos).setY(1).project(this.dir.cam); if (a.leaving > 3.2 || (a.leaving > 0.4 && (Math.abs(v1.x) > 1.1 || v1.z > 1))) { this.scene.remove(a.h.root); this.actors.delete(a.id); continue; } }
      let want = 0;
      if (a.path.length) {
        const g = a.path[0], dx = g.x - a.pos.x, dz = g.z - a.pos.z, d = Math.hypot(dx, dz); let rest = d; for (let i = 1; i < a.path.length; i++) rest += a.path[i].distanceTo(a.path[i - 1]);
        want = Math.min(a.speed, 0.35 + rest * 2.2); a.goalYaw = Math.atan2(dx, dz); const s0 = a.steer, walkers = this.rush?.on ? this.rush.list.map((r) => r.body) : [];
        // Around other people, not through them. The last step to a mark is always free, and after a long wait they squeeze past, so a scene can never hang.
        if (rest > 0.8 && a.wait < 3) { a.goalYaw = s0.go(dt, this.nav, a.pos.x, a.pos.z, a.goalYaw, Math.max(0.8, a.speed), d, [...this.bodies(a), ...walkers]); want *= s0.room; a.wait = s0.room < 0.2 ? a.wait + dt : Math.max(0, a.wait - dt * 0.3); } else { a.wait = Math.max(0, a.wait - dt * 0.6); s0.reset(); }
        const st = a.v * dt * Math.max(0, Math.cos(angle(a.goalYaw - a.yaw))), side = Math.abs(angle(a.goalYaw - Math.atan2(dx, dz))) > 0.1;
        if (side) { const x = a.pos.x + Math.sin(a.goalYaw) * st, z = a.pos.z + Math.cos(a.goalYaw) * st; if (!this.nav || this.nav.ok(x, z, 0.12) || !this.nav.ok(a.pos.x, a.pos.z, 0.12)) { a.pos.x = x; a.pos.z = z; } if (a.path.length > 1 && d < 0.7) a.path.shift(); }
        else if (s0.bent && a.path.length && this.nav && d > 0.8 && !this.nav.clear(a.pos, g)) { s0.bent = false; a.path = [...this.nav.path(a.pos, g), ...a.path.slice(1)]; }
        else
        if (d <= Math.max(0.06, st)) { a.pos.copy(g); a.path.shift(); if (!a.path.length) { if (a.end) { a.goalYaw = a.end.yaw; a.seat = a.end.seat; a.h.setSeat(a.seat || 0.45); this.pose(a, a.end.pose, 0.45); a.end = null; } else if (!a.leaving) this.pose(a, 'stand'); a.v = 0; want = 0; } } else { a.pos.x += (dx / d) * st; a.pos.z += (dz / d) * st; }
      } else if (sp && sp !== a && a.look === undefined && !a.seat && a.pose !== 'lie' && a.pose !== 'die' && a.pose !== 'sleep' && a.pose !== 'cower' && a.pose !== 'pound') { const to = Math.atan2(sp.pos.x - a.pos.x, sp.pos.z - a.pos.z); if (Math.abs(angle(to - a.goalYaw)) > 1.2) a.goalYaw = a.goalYaw + angle(to - a.goalYaw) * 0.7; }
      a.real += (Math.min(a.v, 9) * (want > 0 ? 1 : 0) - a.real) * Math.min(1, dt * 12);
      // Blocked: stand and wait. Free again: walk on. Nobody marches on the spot.
      if (a.path.length && a.v < 0.12 && want < 0.12) { a.still += dt; if (a.still > 0.2 && (a.pose === 'walk' || a.pose === 'run')) { a.moving = a.pose; this.pose(a, 'stand', 0.25); } } else { a.still = 0; if (a.moving) { if (a.path.length && a.pose === 'stand') this.pose(a, a.moving, 0.2); a.moving = null; } }
      a.v += (want - a.v) * Math.min(1, dt * 7); const turn = angle(a.goalYaw - a.yaw); a.yaw += Math.sign(turn) * Math.min(Math.abs(turn), dt * (a.path.length ? 6.5 : 2.6) * (0.3 + Math.min(1, Math.abs(turn)))); a.h.setSpeed(a.v);
      const L = a.look; let tg: THREE.Vector3 | null = null;
      if (!a.path.length || a.end === null) { if (L === 'you') tg = this.eye(v2); else if (L && L !== a.id) { const o = this.actors.get(L); if (o) tg = o.h.head(v2); } else if (L !== null || (sp && sp.pos.distanceTo(a.pos) < 9)) { if (sp === a) { const o = this.partner(a); tg = o ? o.h.head(v2) : this.eye(v2); } else if (sp && sp.pos.distanceTo(a.pos) < 9 && a.pose !== 'sleep') tg = sp.h.head(v2); } }
      a.h.lookAt(a.pose === 'die' ? null : tg); if (a.talkUntil && t > a.talkUntil) { a.talkUntil = 0; a.h.setTalking(false); }
      a.h.root.position.copy(a.pos); a.h.root.rotation.y = a.yaw; const far = a.pos.distanceToSquared(cam) > 700; if (!far || (this.envTick & 1) === 0) a.h.update(far ? dt * 2 : dt, t + a.id.length * 3.1);
    }
  }
  private talkTo: CharId | 'you' | null = null;
  private partner(a: Actor): Actor | null { if (this.talkTo === 'you') return null; if (this.talkTo) return this.actors.get(this.talkTo) ?? null; let b: Actor | null = null, d = 3.6; for (const o of this.actors.values()) if (o !== a) { const x = o.pos.distanceTo(a.pos); if (x < d) { d = x; b = o; } } return b && this.you.distanceTo(a.pos) > d + 0.3 ? b : null; }
  private eye(o: THREE.Vector3): THREE.Vector3 { return this.ex || this.run ? o.copy(this.dir.cam.position) : o.set(this.you.x, this.set?.b.marks.your_seat ? 1.15 : 1.6, this.you.z); }

  // ------------------------------------------------------------ story events
  async showMenu(): Promise<void> { const my = ++this.token; await this.fade(true, 0.5); if (my !== this.token) return; this.clearActors(); await this.load('sky', 'night'); this.last = { set: 'sky', mood: 'night', actors: {}, ambience: 'menu', music: 'menu' }; this.dir.shot({ view: 'menu', move: 'pan_left', dur: 90 }); void this.fade(false, 1.2); }
  private clearActors(): void { for (const a of this.actors.values()) this.scene.remove(a.h.root); this.actors.clear(); this.lastWho = null; }
  async restore(s: StageState, player: { look: number }): Promise<void> {
    const my = ++this.token; this.look = player.look; this.hands?.root.removeFromParent(); this.hands = null; await this.fade(true, 0.25); if (my !== this.token) return; this.last = structuredClone(s); if (!s.set) { this.clearActors(); return; }
    await this.load(s.set, s.mood, s.label); if (my !== this.token) return; this.tune = s.music; this.place(s); if (s.set === 'terminal') this.ready(); this.background(); this.auto(null); await this.settle(); if (my !== this.token) return; void this.fade(false, 0.6);
  }
  async event(e: StageEvent, s: StageState): Promise<void> {
    this.last = structuredClone(s);
    switch (e.t) {
      case 'stage': {
        const my = ++this.token, cut = e.via === 'cut'; this.lastWho = null; this.talkTo = null; await this.fade(true, cut ? 0.02 : 0.38, e.via === 'white' ? '#fff' : '#000'); if (my !== this.token) return;
        await this.load(e.set, e.mood, e.label); if (my !== this.token) return; this.tune = e.music ?? this.tune; this.place({ ...s, actors: e.cast ?? {} }); if (e.set === 'terminal') this.ready(); this.background(); this.hurry(); this.lines = 0; if (e.shot) this.dir.shot(e.shot); else this.auto(null); this.showHands(e.shot); await this.settle(); if (my !== this.token) return; void this.fade(false, cut ? 0.02 : 0.55, e.via === 'white' ? '#fff' : '#000'); return;
      }
      case 'die': await this.die(e.how); return;
      case 'music': this.tune = e.id; this.background(); return;
      case 'mood': this.set?.setMood(e.mood); this.background(); setTimeout(() => this.relight(), 1300); return;
      case 'act': this.act(e); return;
      case 'shot': this.lines = 0; this.dir.shot(e.shot); this.showHands(e.shot); if (e.shot.via === 'fade') { this.veil.style.transition = 'none'; this.veil.style.opacity = '1'; requestAnimationFrame(() => void this.fade(false, 0.6)); } return;
      case 'shake': this.dir.shake(e.power); this.set?.jolt(); return;
      case 'flash': this.flash(e.color, e.s); return;
      case 'speaker': this.speaker(e); return;
      default: return;
    }
  }
  /** Lets the first frames of a new place (shader compiling, uploads) happen behind the black. The timer keeps hidden tabs from waiting forever. */
  private settle(): Promise<void> { return new Promise((ok) => { const t = setTimeout(ok, 250); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); ok(); })); }); }
  private flash(color: 'white' | 'red' | 'black', s: number): void { const soft = this.opts.reduceFlash; this.veil.style.transition = 'none'; this.veil.style.background = color === 'white' ? '#fff6e6' : color === 'red' ? '#7a0f0c' : '#000'; this.veil.style.opacity = color === 'black' ? '1' : soft ? '.25' : '.9'; void this.veil.offsetWidth; this.veil.style.transition = `opacity ${Math.max(0.15, s)}s ease-out`; this.veil.style.opacity = '0'; }
  private speaker(e: Extract<StageEvent, { t: 'speaker' }>): void {
    const id = e.who as CharId, a = this.actors.get(id); this.talkTo = e.to ?? null;
    if (a) { if (e.emotion) { a.emotion = e.emotion; a.h.setEmotion(e.emotion); } if (e.pose && !a.path.length) this.pose(a, e.pose); }
    const same = this.lastWho === id; if (a) { this.lastWho = id; if (!a.path.length && !a.seat && a.look === undefined && ['stand', 'arms_crossed', 'lean', 'point', 'radio', 'phone', 'hands_up'].includes(a.pose)) { const o = this.partner(a), g = o ? o.pos : this.you, to = Math.atan2(g.x - a.pos.x, g.z - a.pos.z); if (Math.abs(angle(to - a.yaw)) > 0.9) a.goalYaw = to; } }
    if (e.shot) { this.dir.shot(e.shot); this.lines = 0; this.showHands(e.shot); return; }
    this.lines++; if (this.ex || this.run) this.dir.owned = false;
    if (a) { if (!same || this.lines % 3 === 0) this.auto(id, e.emotion); } else if (e.who === 'you') { const t = e.to && e.to !== 'you' ? e.to : this.lastWho; if (t && this.actors.has(t)) { if (this.lines % 2 === 0) this.dir.shot({ on: t, size: 'medium', move: 'static' }, 9); } }
  }
  /** Frames a line of dialogue without being told how: closer when feelings run high, wider now and then to show the room. */
  private auto(id: CharId | null, emo?: Emotion): void {
    if (!this.set) return; if (!id) { const n = this.actors.size, ids = [...this.actors.keys()]; if (n === 2) this.dir.shot({ two: [ids[0], ids[1]], move: 'push' }, 10); else if (Object.keys(this.set.b.views).length) this.dir.shot({ view: Object.keys(this.set.b.views)[0], move: 'push' }, 12); return; }
    const a = this.actors.get(id)!, o = this.partner(a), hot = !!emo && ['afraid', 'angry', 'shock', 'desperate', 'pain', 'sad'].includes(emo), k = this.lines % 7;
    if (o && k === 1) this.dir.shot({ two: [id, o.id], move: 'push' }, 9); else if (o && (k === 3 || k === 5) && !hot) this.dir.shot({ on: id, over: o.id }, 9); else this.dir.shot({ on: id, size: hot ? 'close' : k === 6 ? 'close' : 'medium', move: hot ? 'push' : k % 2 ? 'static' : 'push', angle: k === 4 ? 'low' : 'front' }, 9);
  }
  setSpeaking(who: CharId | null, seconds = 3, text?: string): void { for (const a of this.actors.values()) if (a.id !== who && a.talkUntil) { a.talkUntil = 0; a.h.setTalking(false); } const a = who && this.actors.get(who); if (a) { if (text) a.h.speak(text, seconds); else a.h.setTalking(true); a.talkUntil = this.time + a.id.length * 3.1 + seconds; } }
  private showHands(s?: Shot): void { const want = s?.view === 'hands' ? 'boarding_pass' : 'none'; if (want === 'none' && !this.hands) return; this.getHands().show(want); }
  private getHands(): ReturnType<typeof createHands> { if (!this.hands) { this.hands = createHands(this.look, this.activeQuality); this.dir.cam.add(this.hands.root); if (!this.dir.cam.parent) this.scene.add(this.dir.cam); } return this.hands; }

  // ------------------------------------------------------------ cutscenes
  playCut(shots: CutShot[], on: { sub(s: { who: import('../story/catalog').SpeakerId; text: string } | null): void; done(): void }): { skip(): void } {
    let i = -1, left = 0, dead = false; const start = this.token; this.stopExplore();
    const perform = (c: CutShot, fast: boolean) => { if (c.mood) this.set?.setMood(c.mood, fast ? 0 : 1.2); if (c.music) { audio.music(c.music); this.tune = c.music; } if (c.mood || c.music) this.background(); for (const a of c.acts ?? []) this.act(a, fast); };
    const next = () => {
      if (dead) return; if (++i >= shots.length) { finish(); return; } const c = shots[i]; left = c.dur; perform(c, false); if (c.sfx) audio.sfx(c.sfx); if (c.shake) { this.dir.shake(c.shake); if (c.shake > 0.5) this.set?.jolt(); } if (c.flash) this.flash(c.flash, 0.7);
      this.dir.shot({ ...c.shot, dur: c.shot.dur ?? c.dur }, c.dur); this.showHands(c.shot); on.sub(c.sub ? { who: c.sub.who, text: c.sub.text } : null);
      const id = c.sub?.who as CharId | undefined, a = id && this.actors.get(id); if (a) { this.lastWho = id!; if (c.sub!.emotion) a.h.setEmotion(c.sub!.emotion); this.setSpeaking(id!, Math.min(c.dur - 0.2, 0.4 + c.sub!.text.split(' ').length * 0.29), c.sub!.text); } else this.setSpeaking(null);
    };
    const finish = () => { if (dead) return; dead = true; this.cutTick = null; on.sub(null); on.done(); };
    this.cutTick = (dt) => { if (this.token !== start) { dead = true; this.cutTick = null; return; } left -= dt; if (left <= 0) next(); }; next();
    return { skip: () => { if (dead) return; for (let j = i + 1; j < shots.length; j++) perform(shots[j], true); const l = shots[shots.length - 1]; if (l) this.dir.shot(l.shot); finish(); } };
  }
  private cutTick: ((dt: number) => void) | null = null;

  // ------------------------------------------------------------ first person
  startExplore(v: Extract<View, { k: 'explore' }>, on: Parameters<StageApi['startExplore']>[1]): void {
    const again = this.placed === v.id; this.ex = { v, on, auto: null, focus: null }; this.mouseFree = false; this.capture(); this.lastWho = null; this.talkTo = null;
    if (!again) { this.placed = v.id; const m = v.from ? this.set?.b.marks[v.from] : null; if (m) { this.you.copy(this.nav!.snap(m.pos.x, m.pos.z)); this.yaw = m.yaw + Math.PI; } else { this.you.copy(this.nav!.snap(this.you.x, this.you.z)); const t = v.talks[0] && this.actors.get(v.talks[0].who)?.pos, s = v.spots[0] && this.set?.b.spots[v.spots[0].at]?.pos, g = t ?? s; if (g) this.yaw = Math.atan2(this.you.x - g.x, this.you.z - g.z); } this.pitch = 0; }
    this.vel.set(0, 0, 0); this.dir.owned = false; this.eyeH = 1.62; this.scene.remove(this.dots!); this.dots?.geometry.dispose(); this.dots = this.makeDots(v); this.dir.cam.fov = 62; this.dir.cam.updateProjectionMatrix(); this.showHands();
  }
  stopExplore(): void { if (this.dots) { this.scene.remove(this.dots); this.dots.geometry.dispose(); (this.dots.material as THREE.Material).dispose(); this.dots = null; } if (!this.ex) return; this.ex = null; this.homeAgain(); this.aim(); if (document.pointerLockElement && !this.run) document.exitPointerLock?.(); this.dir.sync(v1.copy(this.dir.cam.position).add(this.dir.cam.getWorldDirection(v2))); }
  private makeDots(v: Extract<View, { k: 'explore' }>): THREE.Points {
    const p: number[] = [], k: number[] = []; this.dotKeys = []; for (const s of v.spots) { const d = this.set?.b.spots[s.at]; if (!d || s.used) continue; p.push(d.pos.x, d.pos.y + 0.12, d.pos.z); k.push(s.must ? 1 : 0); this.dotKeys.push(s.key); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1)); const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uH: haloHeight }, vertexShader: 'attribute float aK; uniform float uT,uH; varying float vA,vK; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); float d=-mv.z; vA=smoothstep(11.,5.,d)*smoothstep(.4,1.,d)*(.62+.3*sin(uT*2.6)); vK=aK; gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uH*.034/max(.8,d*.42),7.,30.); }', fragmentShader: 'varying float vA,vK; void main(){ float d=length(gl_PointCoord-.5)*2.; float r=smoothstep(.95,.8,d)*smoothstep(.55,.7,d)+smoothstep(.34,.22,d); if(r*vA<.01) discard; gl_FragColor=vec4(mix(vec3(.91,.69,.29),vec3(1.,.95,.86),vK),r*vA); }' });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 20; this.scene.add(pts); return pts;
  }
  private target(key: string): { pos: THREE.Vector3; radius: number; label: string; kind: Focus['kind']; used: boolean; stand: THREE.Vector3 | null } | null {
    const e = this.ex; if (!e) return null; const s = e.v.spots.find((x) => x.key === key); if (s) { const d = this.set?.b.spots[s.at]; return d ? { pos: d.pos, radius: d.radius, label: s.label, kind: 'spot', used: s.used, stand: d.stand } : null; }
    const t = e.v.talks.find((x) => x.key === key), a = t && this.actors.get(t.who); return t && a ? { pos: a.h.head(V()), radius: 2.7, label: t.label, kind: 'talk', used: t.used, stand: null } : null;
  }
  private findFocus(): void {
    const e = this.ex!; let best: string | null = null, bs = 0.62; const f = this.dir.cam.getWorldDirection(v2), c = this.dir.cam.position;
    for (const x of [...e.v.spots, ...e.v.talks]) { if (x.used) continue; const t = this.target(x.key); if (!t) continue; v1.copy(t.pos).sub(c); const h = Math.hypot(v1.x, v1.z), d = v1.length(); if (h > t.radius + 0.35) continue; const s = v1.divideScalar(d).dot(f) + (h < 1.1 ? 0.12 : 0); if (s > bs + (d > 1.5 ? 0.16 : 0)) { bs = s; best = x.key; } }
    if (best !== e.focus) { e.focus = best; const t = best && this.target(best); e.on.focus(t ? { key: best!, label: t.label, kind: t.kind, used: t.used } : null); }
  }
  interact(): void { const e = this.ex; if (!e || this.paused || !e.focus) return; const k = e.focus; e.auto = null; this.dir.sync(this.target(k)?.pos ?? this.you); e.on.use(k); }
  goTo(key: string): void { const e = this.ex, t = this.target(key); if (!e || !t || t.used || !this.nav) return; const s = t.stand ?? this.nav.snap(t.pos.x + (this.you.x - t.pos.x) * 0.45, t.pos.z + (this.you.z - t.pos.z) * 0.45), a = t.kind === 'talk' ? v1.copy(this.you).sub(t.pos).setY(0).normalize().multiplyScalar(1.25).add(t.pos).setY(0) : s; e.auto = { key, path: this.nav.path(this.you, this.nav.snap(a.x, a.z)), t: 0 }; }

  private walk(dt: number): void {
    const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'), sneak = this.run?.t.kind === 'sneak' && this.keys.has('KeyC'), au = this.ex?.auto; let fx = 0, fz = 0, sp = sneak ? 1.15 : run ? (this.run ? 4.1 : 3.4) : 2.05;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fz -= 1; if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fz += 1; if (this.keys.has('KeyA')) fx -= 1; if (this.keys.has('KeyD')) fx += 1; const tl = (this.keys.has('ArrowLeft') ? 1 : 0) - (this.keys.has('ArrowRight') ? 1 : 0); this.yaw += tl * dt * 1.9; if (this.stick) { fx += this.stick.x; fz += this.stick.y; }
    if ((fx || fz) && au) this.ex!.auto = null;
    if (au && this.ex?.auto) {
      au.t += dt; const g = au.path[0], t = this.target(au.key); if (!t || au.t > 14) { this.ex.auto = null; if (t) this.useNow(au.key); return; }
      if (g) { const dx = g.x - this.you.x, dz = g.z - this.you.z; if (Math.hypot(dx, dz) < 0.3) au.path.shift(); const want = Math.atan2(-dx, -dz); this.yaw += angle(want - this.yaw) * Math.min(1, dt * 5); this.pitch *= 1 - dt * 3; fz = -1; sp = 2.7; fx = 0; } else { v1.copy(t.pos).sub(this.dir.cam.position); const wy = Math.atan2(-v1.x, -v1.z), wp = Math.atan2(v1.y, Math.hypot(v1.x, v1.z)); this.yaw += angle(wy - this.yaw) * Math.min(1, dt * 7); this.pitch += (wp - this.pitch) * Math.min(1, dt * 7); if (Math.abs(angle(wy - this.yaw)) < 0.12) { this.useNow(au.key); return; } }
    }
    const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; } const s = Math.sin(this.yaw), c = Math.cos(this.yaw); v1.set(fx * c + fz * s, 0, -fx * s + fz * c).multiplyScalar(sp); this.vel.lerp(v1, Math.min(1, dt * (l ? 9 : 12)));
    const ox = this.you.x, oz = this.you.z; this.nav?.move(this.you, this.vel.x * dt, this.vel.z * dt); for (const a of this.actors.values()) { const dx = this.you.x - a.pos.x, dz = this.you.z - a.pos.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 0.001) this.nav?.move(this.you, (dx / d) * (0.5 - d), (dz / d) * (0.5 - d)); }
    const moved = Math.hypot(this.you.x - ox, this.you.z - oz), v = moved / Math.max(dt, 0.001); this.stepAcc += moved; const stride = v > 2.9 ? 1.15 : 0.78; if (this.stepAcc > stride) { this.stepAcc = 0; if (!sneak) audio.footstep(this.set?.def.surface ?? 'concrete', v > 2.9); } this.bob += (Math.min(1, v / 2.5) - this.bob) * Math.min(1, dt * 6);
    this.eyeH += ((sneak ? 1.02 : 1.62) - this.eyeH) * Math.min(1, dt * 8); const cam = this.dir.cam, ph = (this.stepAcc / stride) * Math.PI, b = this.opts.reduceMotion ? 0 : this.bob; cam.position.set(this.you.x, this.eyeH + Math.sin(ph) * 0.028 * b + Math.sin(this.time * 1.3) * 0.004, this.you.z); cam.rotation.set(this.pitch, this.yaw, Math.sin(ph * 0.5 + 1) * 0.0035 * b, 'YXZ'); this.dir.sync(v2.set(0, 0, -2).applyQuaternion(cam.quaternion).add(cam.position));
  }
  private useNow(key: string): void { const e = this.ex; if (!e) return; e.auto = null; e.on.use(key); }

  // ------------------------------------------------------------ danger runs
  startRun(t: TaskSpec, o: { relaxed: boolean }, on: Parameters<StageApi['startRun']>[2]): { cancel(): void } {
    this.stopExplore(); const b = this.set!.b, at = (n: string) => b.spots[n]?.stand ?? (b.spots[n] ? this.nav!.snap(b.spots[n].pos.x, b.spots[n].pos.z) : b.marks[n]?.pos) ?? this.you, from = at(t.from!), goal = at(t.to!).clone(); this.you.copy(this.nav!.snap(from.x, from.z));
    const route = this.nav!.path(this.you, goal), g0 = route[0] ?? goal; this.yaw = Math.atan2(this.you.x - g0.x, this.you.z - g0.z); this.pitch = -0.05; this.vel.set(0, 0, 0); this.dir.owned = false; this.dir.cam.fov = 66; this.dir.cam.updateProjectionMatrix(); this.showHands();
    const r: Run = { t, on, relaxed: o.relaxed, time: 0, limit: o.relaxed ? null : (t.seconds ?? (t.kind === 'sneak' ? 90 : 60)), exposure: 0, danger: 0, goal, grabs: (t.grab ?? []).map((id) => ({ id, pos: at(id).clone(), got: false })), guards: [], props: [], zones: [], hudAt: 0, over: false, hurt: 0 }; this.run = r; this.background(); this.mouseFree = false; this.capture();
    const beacon = (p: THREE.Vector3, c: string, h: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, h, 20, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(c) } }, vertexShader: 'varying float y; void main(){ y=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 uC; void main(){ gl_FragColor=vec4(uC*pow(1.-y,2.)*.55,1.); }' })); m.position.set(p.x, h / 2, p.z); this.scene.add(m); r.props.push(m); return m; };
    beacon(goal, '#e8b04a', 2.6); r.grabs.forEach((g) => { const m = beacon(g.pos, '#7fb0d8', 1.4); m.name = g.id; });
    if (t.kind === 'sunrun') for (const z of b.sunZones) { const w = z.x1 - z.x0, d = z.z1 - z.z0, m = new THREE.Mesh(new THREE.BoxGeometry(w, 3.2, d), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uW: { value: 0 } }, vertexShader: 'varying float y; varying vec3 n; void main(){ y=position.y/3.2+.5; n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; varying vec3 n; uniform float uA,uW; void main(){ float f = n.y<-.5 ? 1.25 : n.y>.5 ? 0. : .2*pow(1.-y,1.2)+.05; gl_FragColor=vec4((vec3(1.,.93,.78)*uA + vec3(.9,.5,.2)*uW*.35)*f,1.); }' })); m.position.set((z.x0 + z.x1) / 2, 1.615, (z.z0 + z.z1) / 2); m.renderOrder = 7; this.scene.add(m); r.props.push(m); r.zones.push({ m, z, ph: 0 }); }
    else b.patrols.slice(0, Math.min(b.patrols.length, 1 + t.level)).forEach((p, i) => { const h = createHuman(`extra${2950 + ((i + b.people.length) % 50)}`, this.activeQuality === 'high' ? 'medium' : 'low'); h.setPose('walk', 0); this.scene.add(h.root); const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 5.2, 20, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0.3 }, uC: { value: new THREE.Color('#dfe8ff') } }, vertexShader: 'varying float y; void main(){ y=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform float uA; uniform vec3 uC; void main(){ gl_FragColor=vec4(uC*uA*pow(y,2.2)*.5,1.); }' })); cone.geometry.rotateX(-Math.PI / 2); cone.geometry.translate(0, 0, 2.6); this.scene.add(cone); r.props.push(h.root, cone); const path = p.path.map(([x, z]) => new THREE.Vector3(x, 0, z)), k = path.reduce((far, q, j) => (q.distanceTo(this.you) > path[far].distanceTo(this.you) + 0.5 ? j : far), 0); r.guards.push({ h, path, i: (k + 1) % path.length, pos: path[k].clone(), yaw: 0, wait: 0, speed: p.speed * (o.relaxed ? 0.75 : 0.85 + t.level * 0.07), cone, alert: 0 }); });
    return { cancel: () => this.endRun(false) };
  }
  private endRun(report: boolean, res?: RunResult): void { const r = this.run; if (!r || r.over) return; r.over = true; this.run = null; this.background(); this.aim(); for (const p of r.props) { this.scene.remove(p); const m = p as THREE.Mesh; m.geometry?.dispose?.(); (m.material as THREE.Material | undefined)?.dispose?.(); } for (const g of r.guards) g.h.dispose(); audio.sunExposure(0); if (document.pointerLockElement) document.exitPointerLock?.(); this.placed = ''; if (report && res) r.on.done(res); }
  private updateRun(dt: number): void {
    const r = this.run!; r.time += dt; const relax = r.relaxed ? 0.45 : 1, lv = r.t.level; let hint = '', inSun = 0;
    if (r.t.kind === 'sunrun') {
      for (const x of r.zones) { const z = x.z, p = ((r.time + (z.x0 * 0.37 + z.z0 * 0.21)) / z.period) % 1, q = p < 0 ? p + 1 : p, on = q >= z.on[0] && q < z.on[1], until = (((z.on[0] - q + 1) % 1) * z.period), warn = !on && until < 0.9 ? 1 - until / 0.9 : 0, u = (x.m.material as THREE.ShaderMaterial).uniforms; u.uA.value += ((on ? 1 : 0) - u.uA.value) * Math.min(1, dt * 14); u.uW.value = warn; if (this.you.x > z.x0 && this.you.x < z.x1 && this.you.z > z.z0 && this.you.z < z.z1) { if (on) inSun = 1; else if (warn) hint = 'The light is coming back. Move!'; } }
      if (inSun) { r.exposure += dt * (26 + lv * 9) * relax; r.hurt += dt; hint = 'You are in the light!'; this.dir.shake(dt * 1.6); } else r.exposure = Math.max(0, r.exposure - dt * 4); audio.sunExposure(inSun ? 0.4 + r.exposure / 160 : 0);
      if (r.exposure >= 100) { this.endRun(true, { win: false, damage: 24 + lv * 4, grabbed: r.grabs.filter((g) => g.got).map((g) => g.id) }); return; }
    } else {
      const crouch = this.keys.has('KeyC'), noisy = Math.hypot(this.vel.x, this.vel.z) > 2.7, eye = this.eyeH - 0.1; let worst = 0;
      for (const g of r.guards) {
        const goal = g.path[g.i], dx = goal.x - g.pos.x, dz = goal.z - g.pos.z, d = Math.hypot(dx, dz), px = this.you.x - g.pos.x, pz = this.you.z - g.pos.z, pd = Math.hypot(px, pz); let v = 0, want = g.yaw;
        if (g.alert > 0) { g.alert -= dt; want = Math.atan2(px, pz); } else if (g.wait > 0) { g.wait -= dt; want = g.yaw + Math.sin(r.time * 1.1 + g.i) * 0.9 * dt; } else if (d < 0.15) { g.i = (g.i + 1) % g.path.length; g.wait = 0.8 + ((g.i * 37) % 10) / 9; } else if (r.guards.some((o) => o !== g && o.pos.distanceTo(g.pos) < 0.95 && (o.pos.x - g.pos.x) * dx + (o.pos.z - g.pos.z) * dz > 0 && r.guards.indexOf(o) < r.guards.indexOf(g))) { want = Math.atan2(dx, dz); /* lets the other guard pass first */ } else { want = Math.atan2(dx, dz); v = g.speed; if (Math.abs(angle(want - g.yaw)) < 0.7) { g.pos.x += (dx / d) * v * dt; g.pos.z += (dz / d) * v * dt; } else v = 0.2; }
        g.yaw += angle(want - g.yaw) * Math.min(1, dt * 3.4); g.h.setSpeed(v); g.h.setPose(v > 0.3 ? 'walk' : 'stand'); g.h.root.position.copy(g.pos); g.h.root.rotation.y = g.yaw; this.set!.light(v1.copy(g.pos).setY(1.3), g.h.light); g.h.update(dt, r.time + g.i); g.cone.position.set(g.pos.x + Math.sin(g.yaw) * 0.25, 1.25, g.pos.z + Math.cos(g.yaw) * 0.25); g.cone.rotation.set(0.12, g.yaw, 0, 'YXZ');
        const seeD = (5.2 + lv * 0.75) * (crouch ? 0.68 : 1), off = Math.abs(angle(Math.atan2(px, pz) - g.yaw)), los = pd < 9 && !blocked(this.set!.b.occluders, g.pos.x, 1.5, g.pos.z, px, eye - 1.5, pz); if (r.time < 2.5) { /* a moment to look around first */ } else if (los && pd < seeD && off < 0.6) worst = Math.max(worst, 1.5 - pd / seeD); else if (pd < 0.9 && los) worst = 1.4; if (noisy && pd < 5.5 && g.alert <= 0) { g.alert = 1.5; hint = 'They heard you. Walk softly.'; } (g.cone.material as THREE.ShaderMaterial).uniforms.uC.value.set(worst > 0 && los ? '#ff8a70' : '#dfe8ff');
      }
      r.danger = Math.max(0, Math.min(100, r.danger + (worst > 0 ? worst * (48 + lv * 10) * relax : -22) * dt)); if (worst > 0) hint = 'They can see you!'; else if (!hint && r.time < 9) hint = 'Hold C to stay low. Running makes noise.'; if (r.danger >= 100) { this.endRun(true, { win: false, damage: 8 + lv * 2, grabbed: r.grabs.filter((g) => g.got).map((g) => g.id) }); return; }
    }
    for (const g of r.grabs) if (!g.got && g.pos.distanceTo(this.you) < 1.35) { g.got = true; audio.sfx('pickup'); const m = r.props.find((p) => p.name === g.id); if (m) m.visible = false; }
    if (!hint && r.time < 5 && r.t.kind === 'sunrun') hint = 'Reach the amber light. Stay out of the sun.';
    if (Math.hypot(this.you.x - r.goal.x, this.you.z - r.goal.z) < 0.95) { this.endRun(true, { win: true, damage: Math.round(r.exposure * 0.18 + Math.min(12, r.hurt * 3)), grabbed: r.grabs.filter((g) => g.got).map((g) => g.id) }); return; }
    const left = r.limit === null ? null : r.limit - r.time; if (left !== null && left <= 0) { this.endRun(true, { win: false, damage: r.t.kind === 'sunrun' ? 22 : 6, grabbed: r.grabs.filter((g) => g.got).map((g) => g.id) }); return; }
    if (r.time > r.hudAt) { r.hudAt = r.time + 0.1; const h: RunHud = { exposure: Math.round(r.exposure), danger: Math.round(r.danger), secondsLeft: left === null ? null : Math.ceil(left), hint, seen: r.danger > 5 && r.t.kind === 'sneak' }; r.on.hud(h); }
    audio.tension(Math.min(1, 0.55 + Math.max(r.exposure, r.danger) / 200 + (left !== null && left < 10 ? 0.25 : 0)));
  }

  // ------------------------------------------------------------ input
  private stick: { x: number; y: number } | null = null;
  private listen(): void {
    const free = (e: KeyboardEvent) => !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement);
    addEventListener('keydown', (e) => { if (!free(e) || (!this.ex && !this.run) || this.paused) return; this.keys.add(e.code); if (!e.repeat) this.capture(false); if (e.code === 'KeyE' && !e.repeat) this.interact(); if (/^Arrow|^Space$/.test(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.stick = null; }); document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === this.r?.domElement; if (this.locked && (this.paused || this.mouseFree || !(this.ex || this.run))) document.exitPointerLock?.(); }); // a late yes from the browser must not steal the pointer from a menu
  }
  private pointer(c: HTMLCanvasElement): void {
    // An automatic test (navigator.webdriver) must never take the real mouse of the person at the computer
    if (navigator.webdriver && !(window as never as { __fakeLock?: boolean }).__fakeLock) c.requestPointerLock = async () => {};
    const turn = (dx: number, dy: number, k: number) => { const s = 0.0022 * this.opts.sensitivity * k; this.yaw -= dx * s; this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - dy * s * (this.opts.invertY ? -1 : 1))); if (this.ex?.auto) this.ex.auto = null; };
    // Touch: left half of the screen walks, right half looks. Mouse: click to capture, or hold and drag.
    c.addEventListener('pointerdown', (e) => { if ((!this.ex && !this.run) || this.paused) return; if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.42) { this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.stick = { x: 0, y: 0 }; return; } this.drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }; if (this.locked) this.interact(); });
    addEventListener('pointermove', (e) => { if ((!this.ex && !this.run) || this.paused) return; if (this.locked) { turn(Math.max(-120, Math.min(120, e.movementX)), Math.max(-120, Math.min(120, e.movementY)), 1); return; } if (this.touch?.id === e.pointerId) { this.stick = { x: Math.max(-1, Math.min(1, (e.clientX - this.touch.x) / 55)), y: Math.max(-1, Math.min(1, (e.clientY - this.touch.y) / 55)) }; return; } if (this.drag && this.drag.id === e.pointerId) { const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y; this.drag.moved += Math.abs(dx) + Math.abs(dy); this.drag.x = e.clientX; this.drag.y = e.clientY; turn(dx, dy, 1.9); } });
    const up = (e: PointerEvent) => { if (this.touch?.id === e.pointerId) { this.touch = null; this.stick = null; } if (this.drag?.id === e.pointerId) { const tap = this.drag.moved < 8; this.drag = null; if (tap && (this.ex || this.run) && !this.paused && !this.locked && e.target === this.r?.domElement) { if (e.pointerType === 'touch') this.interact(); else { try { const p = c.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* not allowed here */ } } } } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  private touch: { id: number; x: number; y: number } | null = null;
  /** True while the player needs the pointer, for example for the list of places. */
  mouseFree = false;
  /** Hides the pointer over the 3D world while the player walks. */
  private aim(): void { document.documentElement.classList.toggle('aim', !!(this.ex || this.run) && !this.paused && !this.mouseFree); }
  /** Gives the mouse to the game: the pointer disappears and moving the mouse turns the head. The browser may refuse for a moment after Esc, so it tries again. */
  capture(again = true): void {
    this.aim(); const c = this.r?.domElement; if (!c || !(this.ex || this.run) || this.paused || this.mouseFree || this.locked || matchMedia('(pointer: coarse)').matches) return;
    const no = () => { if (again) setTimeout(() => this.capture(false), 1400); }; try { const p = c.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(no); } catch { no(); }
  }
  freeMouse(): void { this.mouseFree = true; this.aim(); if (document.pointerLockElement) document.exitPointerLock?.(); }
  setPaused(p: boolean): void { this.paused = p; if (!p) this.capture(); else this.aim(); if (p) { this.keys.clear(); this.stick = null; if (document.pointerLockElement) document.exitPointerLock?.(); } }

  // ------------------------------------------------------------ frame
  private tick(now: number): void {
    const raw = Math.min(250, now - this.prev); this.prev = now; const r = this.r, s = this.set; if (!r || !s || document.hidden) return; const dt = this.paused ? 0 : Math.min(0.05, raw / 1000); this.time += dt; this.envTick++;
    if (!this.paused) { this.cutTick?.(dt); if (this.ex) { this.walk(dt); this.habit(); if (this.ex && !this.ex.auto) this.findFocus(); } else if (this.run) { this.walk(dt); this.updateRun(dt); } this.updateActors(dt, this.time); this.dir.update(dt, this.time); this.rush?.update(dt, this.time, this.dir.cam.position, this.bodies(), (h) => { const p = h.head(v3); this.set!.light(p, h.light); this.faceLight(p, h.light); }, this.ex || this.run ? null : v4.copy(this.dir.cam.position).addScaledVector(this.dir.cam.getWorldDirection(v2), Math.min(9, this.dir.focus.dist)));
      if (this.fallT >= 0) { this.fallT += dt; const k = Math.min(1, this.fallT / 0.95), e = k * k * (3 - 2 * k), b = k >= 1 ? Math.max(0, 1 - (this.fallT - 0.95) * 4) * 0.05 * Math.abs(Math.sin(this.fallT * 14)) : 0, c = this.dir.cam; c.position.y = this.fallY + (0.24 - this.fallY) * e + b; if (!this.opts.reduceMotion) { c.rotateZ(1.18 * e); c.rotateX(0.1 * e); } } }
    const cur = this.set!; cur.update(dt, this.time, this.dir.cam); let i = this.envTick % 3; for (const a of this.actors.values()) a.h.root.visible = a.h.head(v1).distanceTo(this.dir.cam.position) > 0.34; // the camera never looks out of a head
    for (const a of this.actors.values()) if (i++ % 3 === 0 || a.path.length) { cur.light(a.h.head(v1), a.h.light); this.faceLight(a.h.head(v1), a.h.light); } // a face can always be read, even in the dark
    if (this.hands) { this.hands.update(dt, this.time, this.bob); if (this.envTick % 6 === 0) cur.light(this.dir.cam.position, this.hands.light); } if (this.dots) (this.dots.material as THREE.ShaderMaterial).uniforms.uT.value = this.time; this.shadows();
    if (this.sized) { this.sized = false; this.resize(); }
    r.toneMappingExposure = cur.exposure; r.info.reset(); if (this.comp) { this.lens!.focus(this.dir.focus.dist, this.dir.focus.blur); this.bloom!.strength = cur.bloom; const u = this.gradeP!.uniforms; u.uT.value = this.time; u.uTint.value.copy(cur.grade.tint); u.uK.value.set(cur.grade.contrast, cur.grade.saturation); this.comp.render(dt); } else r.render(this.scene, this.dir.cam); this.pace(raw);
  }
  /** Soft contact shadows under feet, so nobody floats. */
  private shadows(): void {
    if (!this.blobs) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.5, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const p = new THREE.PlaneGeometry(1, 1); p.rotateX(-Math.PI / 2); this.blobs = new THREE.InstancedMesh(p, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 24); this.blobs.frustumCulled = false; this.blobs.renderOrder = 2; this.scene.add(this.blobs); }
    let n = 0; const m = new THREE.Matrix4(); const put = (p: THREE.Vector3, w: number) => { if (n < 24) this.blobs!.setMatrixAt(n++, m.makeScale(w, 1, w).setPosition(p.x, p.y + 0.012, p.z)); }; for (const a of this.actors.values()) put(a.pos, a.pose === 'lie' || a.pose === 'die' || a.pose === 'sleep' ? 1.5 : 0.8); for (const g of this.run?.guards ?? []) put(g.pos, 0.8); if (this.rush?.on) for (const r of this.rush.list) put(r.pos, 0.8); this.blobs.count = n; this.blobs.instanceMatrix.needsUpdate = true;
  }
  /** Keeps the game smooth: draws fewer pixels when frames are slow, more when there is time to spare. */
  private pace(ms: number): void {
    if (ms > 200 || this.paused) return; this.frame.push(ms); if (this.frame.length < 50) return; const f = [...this.frame].sort((a, b) => a - b), avg = f.reduce((a, b) => a + b, 0) / f.length, mid = f[25]; this.frame = []; this.fps = Math.round(1000 / avg); const [lo, hi] = TIERS[this.activeQuality].dpr, top = Math.min(hi, Math.max(lo, devicePixelRatio));
    if (mid > 20.5) { if (this.scale > lo + 0.01) { this.ceiling = this.scale - 0.02; this.scale = Math.max(lo, this.scale * (mid > 30 ? 0.8 : 0.9)); this.askSize(); this.slow = 0; } else if (++this.slow > 9 && this.want === 'auto' && this.activeQuality !== 'low') { this.slow = 0; const q = this.activeQuality === 'high' ? 'medium' : 'low'; safeSet('lastflight.tier2', q); void this.fade(true, 0.3).then(() => { this.switchTier(q); return this.fade(false, 0.6); }); } }
    else { this.slow = 0; if (mid < 17.4 && avg < 18 && this.scale < Math.min(top, this.ceiling) - 0.02) { this.scale = Math.min(top, this.ceiling, this.scale + 0.05); this.askSize(); } }
  }

  // ------------------------------------------------------------ portraits
  private portraits = new Map<string, string>();
  async portrait(who: CharId): Promise<string> {
    const k = who + this.activeQuality, got = this.portraits.get(k); if (got || !this.r) return got ?? ''; const r = this.r, N = 220, sc = new THREE.Scene(); sc.background = new THREE.Color('#1a2027'); const h = createHuman(who, this.activeQuality === 'low' ? 'low' : 'medium'); sc.add(h.root); h.setPose('stand', 0); h.setEmotion('neutral', 0); h.update(0.5, 1); const u = h.light.u; u.uPAmb.value.set('#5a6675').multiplyScalar(0.55); u.uPGnd.value.set('#2a2420').multiplyScalar(0.5); u.uPDir.value[0].set(0.7, 0.6, 0.8).normalize(); u.uPCol.value[0].set('#ffe2ba').multiplyScalar(1.15); u.uPDir.value[1].set(-0.9, 0.3, -0.3).normalize(); u.uPCol.value[1].set('#6f9bd0').multiplyScalar(0.8); u.uPRim.value.set('#8fb4dc').multiplyScalar(0.6);
    const hd = h.head(V()), cam = new THREE.PerspectiveCamera(26, 1, 0.05, 10); cam.position.set(0.3, hd.y + 0.02, hd.z + 1.15); cam.lookAt(hd.x, hd.y - 0.06, hd.z - 0.05); const rt = new THREE.WebGLRenderTarget(N, N, { samples: 4, colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(N * N * 4), e = r.toneMappingExposure; r.toneMappingExposure = 1.1; r.setRenderTarget(rt); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); r.setRenderTarget(null); r.toneMappingExposure = e; rt.dispose(); h.dispose();
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!, im = x.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(buf.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
    // Render targets skip tone mapping, so brighten to match the screen.
    for (let i = 0; i < im.data.length; i++) if (i % 4 !== 3) { const l = im.data[i] / 255; im.data[i] = Math.min(255, 255 * (l * 1.12) ** 0.95); } x.putImageData(im, 0, 0); const url = c.toDataURL('image/jpeg', 0.86); this.portraits.set(k, url); return url;
  }
  /** For automatic tests: ends a danger run without playing it. */
  finishRun(win: boolean): void { this.endRun(true, { win, damage: win ? 2 : 15, grabbed: [] }); }
  /** For automatic tests. */
  /** Film light for faces: strong coloured lamps lose a little colour on skin, and a soft fill from the camera side opens a face that has its lamp behind it. */
  private faceLight(head: THREE.Vector3, light: ActorLight): void {
    const u = light.u, A = u.uPAmb.value, d = this.fillDir.copy(this.dir.cam.position).sub(head).normalize(); let seen = Math.max(A.r, A.g, A.b);
    for (let i = 0; i < 2; i++) { const C = u.uPCol.value[i], l = C.r * 0.3 + C.g * 0.55 + C.b * 0.15; C.r += (l - C.r) * 0.24; C.g += (l - C.g) * 0.24; C.b += (l - C.b) * 0.24; seen += l * Math.pow(Math.min(1, Math.max(0, u.uPDir.value[i].dot(d) * 0.75 + 0.25)), 1.4); }
    const lamp = u.uPCol.value[0], key = Math.max(lamp.r, lamp.g, lamp.b), want = Math.min(0.42, 0.24 + key * 0.16); if (seen >= want) return;
    const k = want - seen, m = Math.max(A.r, A.g, A.b, 0.02); A.r += k * (0.45 + 0.55 * (A.r / m)); A.g += k * (0.47 + 0.53 * (A.g / m)); A.b += k * (0.5 + 0.5 * (A.b / m)); u.uPGnd.value.lerp(A, 0.3);
  }
  private fillDir = new THREE.Vector3();
  debug(): Record<string, unknown> { return { set: this.setKey, quality: this.activeQuality, scale: this.scale, fps: this.fps, calls: this.r?.info.render.calls, triangles: this.r?.info.render.triangles, actors: [...this.actors.values()].map((a) => ({ id: a.id, x: +a.pos.x.toFixed(2), z: +a.pos.z.toFixed(2), pose: a.pose, walking: a.path.length > 0 })), you: [+this.you.x.toFixed(2), +this.you.z.toFixed(2)], cam: this.dir.cam.position.toArray().map((n) => +n.toFixed(2)), shot: this.dir.current, explore: !!this.ex, run: this.run ? { exposure: this.run.exposure, danger: this.run.danger, time: this.run.time } : null, geometries: this.r?.info.memory.geometries, textures: this.r?.info.memory.textures }; }
}
const safeGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, safeSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* blocked */ } }, safeDel = (k: string) => { try { localStorage.removeItem(k); } catch { /* blocked */ } };
void NAMES;
export const stage = new Stage();
