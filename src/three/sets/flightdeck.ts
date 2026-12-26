// The cockpit of Flight 702. Forward is -z, the captain sits on the left (-x).
import * as THREE from 'three';
import { defineSet, type Look, type SetBuilder, type V3 } from '../kit';
import { block, paper, txt } from '../props/bunker';
import { bar, cbox, mug, rod, torus } from '../props/ruins';

type C2 = CanvasRenderingContext2D;
const GREY = '#3a4148', DARK = '#1a1e22', PANEL = '#2b3137', CREAM = '#8b8b80';
const lerp = (a: V3, c: V3, t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t];

/** A four-sided face that looks towards the pilots, divided so that light has somewhere to land. */
function face(b: SetBuilder, p: V3, q: V3, r: V3, s: V3, color: string, look: Look = {}): void {
  const n = b.q === 'low' ? 1 : 3, pos: number[] = [], idx: number[] = [], nor: number[] = [], v = (a: V3) => new THREE.Vector3(...a);
  const N = v(q).sub(v(p)).cross(v(s).sub(v(p))).normalize(), flip = N.dot(new THREE.Vector3(0, 1.1, -0.2).sub(v(p))) < 0; if (flip) N.negate();
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos.push(...lerp(lerp(p, q, i / n), lerp(s, r, i / n), j / n)); nor.push(N.x, N.y, N.z); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, c = a + 1, d = a + n + 1, e = d + 1; if (flip) idx.push(a, d, c, c, d, e); else idx.push(a, c, d, c, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); b.geo(g, 0, 0, 0, color, look);
}
/** The wall seen from above, right half, from the door to the centre post. The number is a window post. */
const PLAN: [number, number][] = [[1.22, 1.75], [1.36, 1.1], [1.4, 0.45], [1.4, -0.28], [1.3, -0.98], [0.86, -1.64], [0, -1.98]];
const ROWS: [number, number][] = [[0.84, 0], [1, 0.55], [1, 1.02], [0.8, 1.64], [0.55, 1.98], [0, 2.05]];
const on = (i: number, j: number, sd: number): V3 => { const [x, z] = PLAN[i], [f, y] = ROWS[j]; return [x * f * sd, y, z > 0 ? z : z * (1 - (1 - f) * (z / -1.98) * 0.72)]; };

function seat(b: SetBuilder, x: number, z: number): void {
  b.at(x, 0, z, 0, () => {
    cbox(b, 0, 0, 0.02, 0.36, 0.2, 0.4, DARK, { finish: 'metal' }); cbox(b, 0, 0.2, 0, 0.48, 0.1, 0.48, '#343a40', { r: 0.02 });
    cbox(b, 0, 0.32, 0, 0.5, 0.12, 0.5, '#6d6458', { r: 0.05, grain: 'fabric' }); b.box(0, 0.42, 0.29, 0.48, 0.72, 0.12, '#6d6458', { grain: 'fabric', bevel: 0.05, solid: false, rotX: 0.14 }); b.box(0, 0.4, 0.365, 0.5, 0.74, 0.05, '#2a2f35', { bevel: 0.02, solid: false, rotX: 0.14, finish: 'satin' });
    b.box(0, 1.15, 0.36, 0.27, 0.2, 0.1, '#6d6458', { grain: 'fabric', bevel: 0.04, solid: false, rotX: 0.14 });
    for (const s of [-1, 1]) { cbox(b, s * 0.29, 0.62, 0.06, 0.06, 0.045, 0.34, '#22262a', { r: 0.02, grain: 'leather' }); bar(b, [s * 0.14, 1.13, 0.3], [s * 0.11, 0.62, 0.2], 0.045, '#77796f', { t2: 0.008, grain: 'fabric' }); }
  });
  b.wall(x - 0.3, z - 0.3, x + 0.3, z + 0.42);
}
function yoke(b: SetBuilder, x: number): void {
  rod(b, [x, 0, -1.08], [x, 0.74, -0.99], 0.035, '#23282d', { finish: 'satin' }); cbox(b, x, 0.7, -0.98, 0.2, 0.09, 0.07, '#2b3035', { r: 0.02 }); b.sign('702', x, 0.746, -0.941, 0.1, 0.035, { bg: null, fg: '#b9b29a', px: 300 });
  for (const s of [-1, 1]) { rod(b, [x + s * 0.09, 0.745, -0.97], [x + s * 0.17, 0.78, -0.96], 0.017, '#23282d'); rod(b, [x + s * 0.17, 0.72, -0.965], [x + s * 0.185, 0.89, -0.955], 0.019, '#15181b', { grain: 'leather' }); cbox(b, x + s * 0.186, 0.885, -0.95, 0.03, 0.035, 0.03, '#8f2a20', { r: 0.008 }); }
}
/** Both displays of one pilot: attitude on the outside, map on the inside. */
const pilotScreens = (left: boolean) => (c: C2, w: number, h: number, t: number, mood: string): void => {
  const W = w / 2, storm = mood === 'storm' ? 1 : 0, bad = mood === 'alert', roll = Math.sin(t * 0.5) * (0.02 + storm * 0.07) + (bad ? -0.09 : 0), pitch = Math.sin(t * 0.37) * h * (0.01 + storm * 0.04) + (bad ? h * 0.07 : 0);
  c.fillStyle = '#020406'; c.fillRect(0, 0, w, h);
  const pfd = left ? 0 : W, nd = left ? W : 0;
  c.save(); c.beginPath(); c.rect(pfd + W * 0.2, h * 0.14, W * 0.58, h * 0.66); c.clip(); c.translate(pfd + W * 0.49, h * 0.47); c.rotate(roll); c.fillStyle = '#1d5c9e'; c.fillRect(-W, -h, w, h + pitch); c.fillStyle = '#5f4022'; c.fillRect(-W, pitch, w, h); c.fillStyle = '#e8eef2'; c.fillRect(-W, pitch - 1, w, 2); for (const k of [-2, -1, 1, 2]) c.fillRect(-W * 0.07, pitch + k * h * 0.09, W * 0.14, 1.5); c.restore();
  c.fillStyle = '#ffd24a'; c.fillRect(pfd + W * 0.33, h * 0.465, W * 0.1, 3); c.fillRect(pfd + W * 0.55, h * 0.465, W * 0.1, 3);
  const spd = Math.round((bad ? 214 : 462) + Math.sin(t * 0.7) * (2 + storm * 14)), alt = Math.round((bad ? 11200 - ((t * 24) % 3000) : 34000) + Math.sin(t * 0.4) * storm * 180);
  c.fillStyle = '#20262c'; c.fillRect(pfd + W * 0.03, h * 0.14, W * 0.14, h * 0.66); c.fillRect(pfd + W * 0.81, h * 0.14, W * 0.16, h * 0.66);
  txt(c, String(spd), pfd + W * 0.1, h * 0.47, h * 0.085, bad ? '#ffb340' : '#e9f0f2', { align: 'center' }); txt(c, String(alt), pfd + W * 0.89, h * 0.47, h * 0.075, bad ? '#ffb340' : '#e9f0f2', { align: 'center', max: W * 0.15 }); txt(c, bad ? 'A/P OFF' : 'LNAV   VNAV', pfd + W * 0.49, h * 0.07, h * 0.06, bad ? '#ff5a48' : '#57d06a', { align: 'center' }); txt(c, 'HDG 271', pfd + W * 0.49, h * 0.9, h * 0.07, '#d86fe0', { align: 'center' });
  c.save(); c.beginPath(); c.rect(nd, 0, W, h); c.clip(); c.translate(nd + W / 2, h * 0.84); c.strokeStyle = '#cfd8dc'; c.lineWidth = 1.5; for (const r of [0.34, 0.68]) { c.beginPath(); c.arc(0, 0, h * r, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
  for (let i = 0; i < 24; i++) { const a = Math.PI * (1.1 + i * 0.035); c.beginPath(); c.moveTo(Math.cos(a) * h * 0.68, Math.sin(a) * h * 0.68); c.lineTo(Math.cos(a) * h * 0.71, Math.sin(a) * h * 0.71); c.stroke(); }
  if (storm) for (let i = 0; i < 9; i++) { const a = Math.PI * (1.2 + ((i * 37) % 60) / 100), r = h * (0.2 + ((i * 53) % 45) / 100); c.fillStyle = ['#1f8a3a', '#c9b02a', '#c0382c'][i % 3]; c.globalAlpha = 0.6; c.beginPath(); c.ellipse(Math.cos(a) * r, Math.sin(a) * r, h * 0.09, h * 0.05, i, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.strokeStyle = '#d86fe0'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(h * 0.02, -h * 0.34); c.lineTo(-h * 0.12, -h * 0.66); c.stroke(); txt(c, bad ? 'DIVERT' : 'WEST', -h * 0.1, -h * 0.6, h * 0.06, '#d86fe0', { align: 'right' }); c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-6, 10); c.lineTo(0, -6); c.lineTo(6, 10); c.closePath(); c.stroke(); c.restore();
};
const engines = (c: C2, w: number, h: number, t: number, mood: string): void => {
  const bad = mood === 'alert'; c.fillStyle = '#020406'; c.fillRect(0, 0, w, h);
  [0.26, 0.74].forEach((k, i) => { const dead = bad && i === 0, v = dead ? 0.12 + Math.sin(t * 9) * 0.03 : 0.82 + Math.sin(t * 0.8 + i) * 0.012, x = w * k, y = h * 0.24, r = h * 0.15; c.lineWidth = h * 0.025; c.strokeStyle = '#39434a'; c.beginPath(); c.arc(x, y, r, 0, 4); c.stroke(); c.strokeStyle = dead ? '#ff4a38' : '#dfe8ea'; c.beginPath(); c.arc(x, y, r, 0, 4 * v); c.stroke(); txt(c, (v * 100).toFixed(1), x + r * 0.5, y - r * 0.35, h * 0.07, dead ? '#ff4a38' : '#e9f0f2', { align: 'center' }); });
  txt(c, 'N1', w * 0.5, h * 0.1, h * 0.05, '#57c5d8', { align: 'center' }); txt(c, 'FUEL', w * 0.5, h * 0.47, h * 0.05, '#57c5d8', { align: 'center' }); txt(c, bad ? '3.1' : '9.4', w * 0.5, h * 0.55, h * 0.09, bad ? '#ffb340' : '#e9f0f2', { align: 'center' });
  const msg = bad ? ['ENG 1 FAIL', 'HYD PRESS LOW', 'FUEL IMBALANCE'] : mood === 'storm' ? ['ENG ANTI-ICE ON', 'SEAT BELTS'] : ['SEAT BELTS']; msg.forEach((m, i) => { if (!(bad && i === 0 && t % 0.9 > 0.6)) txt(c, m, w * 0.07, h * (0.7 + i * 0.09), h * 0.065, bad ? (i ? '#ffb340' : '#ff4a38') : '#cfd8dc'); });
};
const keypad = (c: C2, w: number, h: number): void => { c.fillStyle = '#15191d'; c.fillRect(0, 0, w, h); c.fillStyle = '#04140a'; c.fillRect(w * 0.12, h * 0.05, w * 0.76, h * 0.36); ['RTE 702', 'ORIG VSPR', 'DEST ----', 'ALTN CLDR'].forEach((l, i) => txt(c, l, w * 0.16, h * (0.1 + i * 0.085), h * 0.06, i === 2 ? '#ffb340' : '#58d67a')); for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { c.fillStyle = '#343b41'; c.fillRect(w * (0.1 + x * 0.137), h * (0.46 + y * 0.085), w * 0.11, h * 0.062); c.fillStyle = '#d9d6c6'; c.fillRect(w * (0.14 + x * 0.137), h * (0.482 + y * 0.085), w * 0.035, h * 0.016); } };
/** Rows of switches with tiny lit captions, the texture of every real cockpit. */
const switches = (nx: number, ny: number, seed: number) => (c: C2, w: number, h: number): void => { let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); c.fillStyle = '#20262b'; c.fillRect(0, 0, w, h); const cw = w / nx, ch = h / ny; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const X = x * cw, Y = y * ch, k = r(); c.strokeStyle = 'rgba(150,160,165,.18)'; c.strokeRect(X + 2, Y + 2, cw - 4, ch - 4); c.fillStyle = 'rgba(222,216,190,.75)'; c.fillRect(X + cw * 0.22, Y + ch * 0.12, cw * (0.3 + r() * 0.25), ch * 0.06); if (k < 0.45) { c.fillStyle = '#0c0f11'; c.fillRect(X + cw * 0.28, Y + ch * 0.32, cw * 0.44, ch * 0.5); c.fillStyle = k < 0.07 ? '#ffb340' : k < 0.16 ? '#5fc8dc' : '#4b545a'; c.fillRect(X + cw * 0.34, Y + ch * 0.4, cw * 0.32, ch * 0.12); } else { c.fillStyle = '#0d1012'; c.beginPath(); c.arc(X + cw / 2, Y + ch * 0.58, Math.min(cw, ch) * 0.24, 0, 7); c.fill(); c.strokeStyle = '#cfcab4'; c.lineWidth = 1.5; const a = r() * 6; c.beginPath(); c.moveTo(X + cw / 2, Y + ch * 0.58); c.lineTo(X + cw / 2 + Math.cos(a) * cw * 0.2, Y + ch * 0.58 + Math.sin(a) * cw * 0.2); c.stroke(); } } };

const NOISE = 'float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return n(p)*.52+n(p*2.1+3.)*.28+n(p*4.3+7.)*.14+n(p*8.7)*.06; }';
/** Cloud tops rushing underneath, and rain crawling up the glass in a storm. */
function outside(b: SetBuilder): void {
  const looks: Record<string, { lo: string; hi: string; rain: number; speed: number; thick: number }> = { night: { lo: '#04070d', hi: '#26364c', rain: 0, speed: 1, thick: 0.42 }, storm: { lo: '#05070a', hi: '#28323c', rain: 1, speed: 1.6, thick: 0.1 }, dawn: { lo: '#33384c', hi: '#f0a878', rain: 0, speed: 1, thick: 0.4 }, alert: { lo: '#04060a', hi: '#1f2b3a', rain: 0.35, speed: 1.2, thick: 0.25 } };
  const u = { uT: { value: 0 }, uLo: { value: new THREE.Color() }, uHi: { value: new THREE.Color() }, uK: { value: 0 }, uF: { value: 0 }, uR: { value: 0 } }; let storm = false, speed = 1, next = 3;
  const g = new THREE.PlaneGeometry(900, 460, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, -26, -225);
  const tail = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
  const clouds = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 p; uniform float uT,uK,uF; uniform vec3 uLo,uHi; ${NOISE} void main(){ vec2 q=p.xz*.021+vec2(0.,-uT*.5); float d=fb(q+fb(q*1.7)*.8),e=fb(q+vec2(.12,-.2)); float a=smoothstep(uK,uK+.3,d)*smoothstep(450.,170.,length(p.xz))*smoothstep(0.,30.,-p.z); vec3 c=mix(uLo,uHi,clamp((d-e)*2.4+d*.75,0.,1.))+vec3(.75,.82,1.)*uF*d; gl_FragColor=vec4(c,a*.96);${tail}` })); clouds.renderOrder = -5; b.add(clouds);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const sd of [-1, 1]) for (const i of [3, 4, 5]) { const k = pos.length / 3; for (const [a, r] of [[i, 2], [i + 1, 2], [i + 1, 3], [i, 3]]) { const q = on(a, r, sd); pos.push(q[0] * 1.004, q[1], q[2] * 1.004); uv.push((a - 3) * sd + 3, r - 2); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); w.setIndex(idx);
  const rain = new THREE.Mesh(w, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uT,uR,uF; ${NOISE} void main(){ float a=0.; for(int i=0;i<3;i++){ float s=float(i)+1.; vec2 q=vec2(v.x*34.*s+v.y*3.,v.y*2.2*s-uT*(1.4+s*.5)); vec2 c=floor(q); float r=h(c+s*17.); vec2 f=fract(q); a+=step(.66,r)*smoothstep(.16,.0,abs(f.x-.5+sin(f.y*6.+r*9.)*.12))*smoothstep(0.,.75,f.y)*smoothstep(1.,.92,f.y)*(.5/s); } gl_FragColor=vec4(vec3(.5,.6,.72)*a*uR*(.32+uF*2.),1.);${tail}` })); rain.renderOrder = 4; b.add(rain);
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(500, 160), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uT,uF; ${NOISE} void main(){ vec2 c=vec2(.3+.4*h(vec2(floor(uT*.4),1.)),.4); float d=length((v-c)*vec2(3.,1.6)); gl_FragColor=vec4(vec3(.5,.6,.9)*uF*exp(-d*3.2)*(.3+fb(v*vec2(9.,4.)))*1.4,1.);${tail}` })); flash.position.set(0, 20, -230); flash.renderOrder = -6; b.add(flash);
  b.onMood((m) => { const l = looks[m] ?? looks.night; u.uLo.value.set(l.lo); u.uHi.value.set(l.hi); u.uK.value = l.thick; u.uR.value = l.rain; speed = l.speed; storm = m === 'storm'; rain.visible = l.rain > 0; });
  b.each((dt, t) => { u.uT.value += dt * speed; if (storm && t > next) { u.uF.value = 1; next = t + 2.2 + ((t * 7.3) % 5); } u.uF.value *= Math.exp(-dt * (6 + 5 * Math.sin(t * 60))); if (!storm) u.uF.value = 0; });
}

export default defineSet({
  id: 'flightdeck', surface: 'metal',
  moods: {
    night: { ch: { main: 0.9, accent: 0.6 }, ambient: ['#5b7694', '#1a2026', 0.13], fog: ['#070b12', 40, 420], exposure: 1.25, bloom: 0.5, key: 0, sky: { top: '#02040a', mid: '#081120', horizon: '#1b2b40', stars: 1 }, grade: { tint: '#f2f7ff', contrast: 1.06, saturation: 0.95 } },
    storm: { ch: { main: 1, accent: 0.45 }, fx: { accent: 'flicker' }, ambient: ['#5d6f80', '#171b1f', 0.12], fog: ['#0b1016', 20, 300], exposure: 1.2, bloom: 0.5, key: 0, sky: { top: '#030507', mid: '#0a0f14', horizon: '#18212a', stars: 0 }, grade: { tint: '#eef4f6', contrast: 1.1, saturation: 0.85 } },
    dawn: { ch: { main: 0.55, accent: 0.3, sun: 1 }, ambient: ['#8e90a6', '#4a3a30', 0.26], fog: ['#a77f72', 60, 460], exposure: 1.05, bloom: 0.55, key: 0, sky: { top: '#24395f', mid: '#8b7288', horizon: '#ffbd84', stars: 0.15, glow: { dir: [0.5, 0.05, -1], color: '#ffe2b4', size: 0.05, power: 1.1 } }, grade: { tint: '#fff6ec', contrast: 1.05 } },
    alert: { ch: { main: 0.9, accent: 0.35, alarm: 1 }, fx: { alarm: 'pulse', accent: 'flicker' }, ambient: ['#586a80', '#1f1613', 0.12], fog: ['#070a10', 30, 400], exposure: 1.2, bloom: 0.55, key: 0, sky: { top: '#02040a', mid: '#070e1a', horizon: '#152132', stars: 0.6 }, grade: { tint: '#fff4ee', contrast: 1.1, saturation: 0.95 } },
  },
  build(b) {
    b.far = 460; b.probe(0, 1.4, 0.2); b.walk(-0.98, -0.02, 0.98, 1.62); const s: Look = { solid: false, finish: 'satin' };
    // Shell
    b.box(0, -0.1, -0.1, 3, 0.1, 3.9, '#24282c', { grain: 'carpet', solid: false, skip: 'b' });
    for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
      const open = j === 2 && i >= 3; if (open) continue;
      face(b, on(i, j, sd), on(i + 1, j, sd), on(i + 1, j + 1, sd), on(i, j + 1, sd), j < 2 ? '#565d62' : CREAM, { finish: 'satin' });
    }
    // Window frames
    for (const sd of [-1, 1]) for (let i = 3; i < 7; i++) { if (i === 6 && sd < 0) continue; bar(b, on(i, 2, sd), on(i, 3, sd), i === 6 ? 0.075 : 0.085, '#3b4147', { finish: 'satin' }); }
    for (const sd of [-1, 1]) for (let i = 3; i < 6; i++) { bar(b, on(i, 2, sd), on(i + 1, 2, sd), 0.05, '#2d3338', { finish: 'satin' }); bar(b, on(i, 3, sd), on(i + 1, 3, sd), 0.05, '#3b4147', { finish: 'satin' }); for (let k = 1; k < 5; k++) { const p = lerp(on(i, 3, sd), on(i + 1, 3, sd), k / 5); b.sphere(p[0] * 0.985, p[1] - 0.012, p[2] * 0.985, 0.007, '#767d83', { detail: 6, finish: 'metal' }); } }
    // Folded sun blinds and grab handles
    for (const sd of [-1, 1]) { const p = on(4, 3, sd); cbox(b, p[0] * 0.92, 1.66, p[2] * 0.86, 0.34, 0.018, 0.16, '#30463a', { r: 0.006, rotY: sd * 0.6 }); torus(b, sd * 1.05, 1.52, 0.3, 0.075, 0.012, '#c9a23a', { rotY: Math.PI / 2 }); }
    // Glareshield, main panel
    b.extrude([[-1.2, 0], [1.2, 0], [1.02, 0.3], [0.5, 0.52], [-0.5, 0.52], [-1.02, 0.3]], 0.05, 0, 1.03, -1.24, '#15181b', { grain: 'leather', rotX: -Math.PI / 2 });
    b.box(0, 0.93, -1.26, 1.28, 0.1, 0.06, DARK, { ...s, bevel: 0.01 }); b.paint(0, 0.98, -1.228, 1.22, 0.085, switches(22, 1, 77), { px: 420, glow: 0.42 });
    b.box(0, 0.52, -1.37, 2.36, 0.42, 0.08, PANEL, { solid: false, finish: 'satin', rotX: -0.16 });
    for (const sd of [-1, 1]) { b.at(sd * 0.62, 0.745, -1.31, 0, () => { b.box(0, -0.165, -0.01, 0.72, 0.33, 0.03, '#0b0d0f', { solid: false, bevel: 0.012, rotX: -0.16 }); b.screen(0, 0, 0.012, 0.66, 0.27, pilotScreens(sd < 0), { rotX: -0.16, fps: 8, px: 640, power: 1.05, ch: 'main' }); for (const k of [-0.34, 0.34]) for (let i = 0; i < 5; i++) b.cyl(k, -0.11 + i * 0.05, 0.012 + i * 0.008, 0.009, 0.012, '#3c444a', { rotX: Math.PI / 2, sides: 8, solid: false }); }); b.paint(sd * 1.085, 0.75, -1.3, 0.17, 0.24, switches(3, 4, 11 + sd), { rotX: -0.16, px: 420, glow: 0.35 }); }
    b.at(0, 0.745, -1.31, 0, () => { b.box(0, -0.18, -0.01, 0.36, 0.36, 0.03, '#0b0d0f', { solid: false, bevel: 0.012, rotX: -0.16 }); b.screen(0, 0, 0.012, 0.31, 0.31, engines, { rotX: -0.16, fps: 6, px: 640, power: 1.05, ch: 'main' }); });
    for (const sd of [-1, 1]) { cbox(b, sd * 0.52, 0.955, -1.226, 0.055, 0.045, 0.012, '#ff3a26', { glow: 0.9, ch: 'alarm', r: 0.004 }); b.halo(sd * 0.52, 0.977, -1.21, 0.35, '#ff3a26', 'alarm'); }
    // Dark footwell and pedals
    b.box(0, 0, -1.5, 2.3, 0.6, 0.1, '#0c0e10', { solid: false }); for (const sd of [-1, 1]) for (const k of [-0.11, 0.11]) b.box(sd * 0.55 + k, 0.1, -1.3, 0.12, 0.16, 0.03, '#4c5358', { finish: 'metal', solid: false, rotX: -0.5 });
    // Pedestal with thrust levers
    b.box(0, 0, -0.68, 0.42, 0.62, 1.2, GREY, { ...s, bevel: 0.02 }); b.wall(-0.23, -1.3, 0.23, -0.06);
    b.paint(-0.105, 0.626, -0.95, 0.19, 0.3, keypad, { rotX: -Math.PI / 2, px: 520, glow: 0.4 }); b.paint(0.105, 0.626, -0.95, 0.19, 0.3, keypad, { rotX: -Math.PI / 2, px: 520, glow: 0.4 }); b.paint(0, 0.626, -0.28, 0.38, 0.38, switches(6, 5, 991), { rotX: -Math.PI / 2, px: 420, glow: 0.38 });
    cbox(b, 0, 0.6, -0.6, 0.3, 0.07, 0.24, '#22272b', { r: 0.03 }); [-0.045, 0.045].forEach((x, i) => { const z = -0.66 + i * 0.012; bar(b, [x, 0.65, -0.6], [x, 0.79, z], 0.014, '#8b9298', { finish: 'metal', t2: 0.03 }); cbox(b, x, 0.785, z, 0.062, 0.032, 0.05, '#e3dfd0', { r: 0.012 }); }); bar(b, [-0.14, 0.65, -0.56], [-0.14, 0.75, -0.5], 0.01, '#8b9298', { finish: 'metal' }); cbox(b, -0.14, 0.745, -0.495, 0.045, 0.02, 0.06, '#d9d4c2', { r: 0.008 }); bar(b, [0.14, 0.65, -0.56], [0.14, 0.76, -0.55], 0.01, '#8b9298', { finish: 'metal' }); b.cyl(0.14, 0.76, -0.55, 0.026, 0.02, '#d9d4c2', { sides: 10, solid: false });
    for (const x of [-0.2, 0.2]) b.cyl(x * 1.02, 0.5, -0.62, 0.13, 0.03, '#17191b', { rotZ: Math.PI / 2, sides: 20, solid: false });
    mug(b, 0.14, 0.63, -0.14, '#d9d4c8');
    // Overhead panel
    b.box(0, 1.9, -0.72, 0.72, 0.06, 0.98, '#2b3136', { solid: false, finish: 'satin', rotX: -0.2, bevel: 0.015 }); b.paint(0, 1.895, -0.715, 0.68, 0.92, switches(9, 11, 4242), { rotX: Math.PI / 2 - 0.2, px: 420, glow: 0.42 });
    if (b.q !== 'low') for (let i = 0; i < 34; i++) { const x = -0.29 + (i % 9) * 0.0725, z = -1.08 + Math.floor(i / 9) * 0.22; b.cyl(x, 1.82 + (z + 0.72) * 0.2, z, 0.009, 0.035, '#a9aeb1', { sides: 6, solid: false, finish: 'metal' }); }
    for (const x of [-0.07, 0.07]) { cbox(b, x, 1.735, -1.05, 0.055, 0.075, 0.05, '#7f1d16', { r: 0.01, finish: 'gloss', glow: 0.05, ch: 'main' }); }
    // Side consoles, chart, logbook, headsets
    for (const sd of [-1, 1]) { b.box(sd * 1.14, 0, -0.42, 0.34, 0.62, 1.5, '#4a5157', { ...s, bevel: 0.03 }); b.paint(sd * 1.1, 0.627, -0.75, 0.2, 0.34, switches(4, 6, 60 + sd), { rotX: -Math.PI / 2, px: 380, glow: 0.3 }); torus(b, sd * 1.12, 0.66, -0.35, 0.05, 0.014, '#16181a', { rotX: Math.PI / 2 }); }
    b.box(-1.08, 0.74, 0.5, 0.44, 0.03, 0.52, '#6b5a44', { ...s, grain: 'wood' }); bar(b, [-1.25, 0, 0.5], [-1.12, 0.74, 0.5], 0.04, GREY, { finish: 'metal' });
    b.paint(-1.08, 0.772, 0.5, 0.4, 0.46, (c, w, h) => { c.fillStyle = '#d8d2b8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(70,110,130,.55)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, h * i * 0.12); c.bezierCurveTo(w * 0.3, h * (i * 0.12 + 0.1), w * 0.6, h * (i * 0.12 - 0.1), w, h * i * 0.12 + 6); c.stroke(); } c.strokeStyle = '#a3231a'; c.lineWidth = 3; c.setLineDash([9, 5]); c.beginPath(); c.moveTo(w * 0.94, h * 0.2); c.lineTo(w * 0.62, h * 0.32); c.lineTo(w * 0.4, h * 0.6); c.lineTo(w * 0.08, h * 0.72); c.stroke(); for (const [x, y, n] of [[0.9, 0.16, 'VSPR'], [0.6, 0.27, 'CLDR'], [0.36, 0.55, 'IRON'], [0.1, 0.66, '?']] as [number, number, string][]) txt(c, n, w * x, h * y, h * 0.06, '#2a2420', { align: 'center' }); }, { rotX: -Math.PI / 2, rotY: 0.08, px: 420 });
    rod(b, [-1.2, 0.785, 0.62], [-1.06, 0.785, 0.66], 0.004, '#a3231a');
    b.box(1.14, 0.62, 0.42, 0.3, 0.04, 0.34, '#22303c', { ...s, bevel: 0.008, grain: 'leather', rotY: -0.1 }); b.sign('AIRCRAFT LOG\nFLIGHT 702', 1.14, 0.664, 0.42, 0.22, 0.16, { rotX: -Math.PI / 2, rotY: -0.1, bg: null, fg: '#c9b98a', px: 300 }); b.box(1.16, 0, 0.42, 0.34, 0.62, 0.44, '#454c52', { ...s, bevel: 0.02 });
    // Rear wall, door, breakers, jump seat
    for (const sd of [-1, 1]) { b.box(sd * 0.86, 0, 1.78, 0.88, 2.05, 0.08, '#6b6f6d', { grain: 'plaster', finish: 'satin', occlude: true }); }
    b.box(0, 1.95, 1.78, 0.9, 0.2, 0.08, '#6b6f6d', { ...s }); b.box(0, 0, 1.81, 0.84, 1.95, 0.05, '#8d9191', { ...s, bevel: 0.01, occlude: true }); cbox(b, 0.31, 0.98, 1.775, 0.1, 0.14, 0.04, '#2a2f33'); b.sphere(0, 1.5, 1.78, 0.014, '#0b0c0d', { detail: 8, finish: 'gloss' }); for (const y of [0.5, 1.35]) bar(b, [-0.36, y, 1.775], [0.36, y, 1.775], 0.04, '#5b6266', { finish: 'metal' }); b.sign('CREW ONLY', 0, 1.66, 1.782, 0.3, 0.07, { rotY: Math.PI, bg: '#6e1d17', fg: '#eee3cf', px: 240 });
    for (const sd of [-1, 1]) b.at(sd * 0.86, 1.42, 1.735, Math.PI, () => { cbox(b, 0, -0.42, 0, 0.62, 0.84, 0.03, '#2c3237', { r: 0.008 }); b.paint(0, 0, 0.018, 0.58, 0.78, (c, w, h) => { c.fillStyle = '#1b2024'; c.fillRect(0, 0, w, h); for (let y = 0; y < 13; y++) for (let x = 0; x < 9; x++) { const X = w * (0.09 + x * 0.103), Y = h * (0.07 + y * 0.072); c.fillStyle = '#0a0c0d'; c.beginPath(); c.arc(X, Y, w * 0.028, 0, 7); c.fill(); c.fillStyle = (x * 7 + y * 3) % 29 === 0 ? '#d9b23c' : '#c9cdcb'; c.beginPath(); c.arc(X, Y, w * 0.016, 0, 7); c.fill(); c.fillStyle = 'rgba(215,210,190,.6)'; c.fillRect(X - w * 0.03, Y + h * 0.026, w * 0.06, h * 0.006); } }, { px: 420, glow: 0.12, ch: 'accent' }); });
    b.at(0.7, 0, 0.72, 0, () => { cbox(b, 0, 0.36, 0, 0.44, 0.1, 0.42, '#4d4a45', { r: 0.04, grain: 'fabric' }); b.box(0, 0.5, 0.26, 0.42, 0.62, 0.08, '#4d4a45', { grain: 'fabric', bevel: 0.03, solid: false }); bar(b, [0, 0, 0.24], [0, 0.4, 0.1], 0.05, DARK, { finish: 'metal' }); }); b.wall(0.5, 0.6, 1, 1.05);
    // Coats on a hook, fire bottle, flight bags, taped photo of the captain's family
    b.at(-1.17, 0, 1.3, Math.PI / 2, () => { b.box(0, 0.75, 0, 0.42, 0.85, 0.1, '#1b2536', { grain: 'fabric', bevel: 0.05, solid: false }); for (const y of [1.0, 1.06, 1.12]) b.box(0.15, y, 0.052, 0.09, 0.014, 0.006, '#c9a84a', { ...s, finish: 'metal' }); }); b.cyl(1.16, 0.2, 1.4, 0.07, 0.42, '#8d1f1a', { sides: 12, finish: 'gloss', solid: false });
    cbox(b, -0.78, 0, 1.42, 0.42, 0.34, 0.2, '#17191b', { r: 0.03, grain: 'leather' }); paper(b, -0.36, 0.985, -1.222, { w: 0.07, h: 0.09, kind: 'photo' }); paper(b, 0.3, 0.63, -0.5, { rotX: -Math.PI / 2, rotY: 0.3, w: 0.12, h: 0.17, kind: 'form' });
    for (const x of [-0.55, 0.55]) { seat(b, x, -0.42); yoke(b, x); }
    // Light: screens from below, small amber lamps from above
    for (const sd of [-1, 1]) { b.light({ at: [sd * 0.6, 0.86, -1.18], color: '#a9d0e8', power: 0.95, range: 2.6, shadow: false }); b.light({ at: [sd * 0.62, 1.78, -0.35], aim: [sd * 0.55, 0.7, -0.75], angle: 0.75, color: '#ffc98a', power: 1.1, range: 2.6, ch: 'accent', shadow: false }); b.light({ at: [sd * 0.52, 0.98, -1.15], color: '#ff3a26', power: 0.9, range: 2.6, ch: 'alarm', shadow: false }); }
    b.light({ at: [0, 0.8, -1.1], color: '#9fd8d4', power: 0.5, range: 2.2, shadow: false }); b.light({ at: [0, 1.7, -0.7], color: '#ffd6a2', power: 0.35, range: 2, shadow: false }); b.light({ at: [0, 1.88, 1.1], color: '#ffbf7d', power: 1.2, range: 2.8, ch: 'accent', halo: 0.35, shadow: false }); cbox(b, 0, 1.93, 1.1, 0.12, 0.03, 0.12, '#ffe0b4', { glow: 0.5, ch: 'accent' });
    b.light({ at: [1.6, 1.55, -3.2], aim: [-0.2, 1, 0.4], angle: 0.8, color: '#ffc58e', power: 16, range: 9, ch: 'sun', shadow: false });
    outside(b);
    // Keeps the film camera inside the cockpit
    block(b, -2, 0.2, -2.2, 2, 2.2, -1.86); block(b, 1.36, 0.2, -2, 1.7, 2.2, 1.8); block(b, -1.7, 0.2, -2, -1.36, 2.2, 1.8); block(b, -1.5, 2.04, -2, 1.5, 2.3, 1.9);
    b.mark('left_seat', [-0.55, 0, -0.46], [-0.4, -3], 0.44); b.mark('right_seat', [0.55, 0, -0.46], [0.4, -3], 0.44); b.mark('jump_seat', [0.7, 0, 0.7], [0.1, -1], 0.46); b.mark('doorway', [0, 0, 1.42], [0, -1]); b.mark('behind', [-0.42, 0, 0.52], [0.1, -1]);
    b.camBox = new THREE.Box3(new THREE.Vector3(-0.98, 0.7, -1.28), new THREE.Vector3(0.98, 1.92, 1.66));
    b.view('wide', [0.28, 1.66, 1.6], [-0.02, 1.12, -1.4], 64); b.view('windscreen', [0, 1.34, 0.32], [0.02, 1.28, -2], 54); b.view('panel', [-0.12, 1.36, -0.38], [0.12, 0.8, -1.3], 50); b.view('pilots', [0.04, 1.36, -1.6], [-0.02, 1.02, 0.4], 64);
    b.spot('radio_panel', [0, 0.68, -0.25], [0, 0.28]); b.spot('nav_chart', [-1.05, 0.8, 0.5], [-0.5, 0.55]); b.spot('fuel_gauge', [0, 0.74, -1.28], [0, 0.25], 2.4); b.spot('logbook', [1.12, 0.7, 0.42], [0.3, 0.45]); b.spot('breakers', [0.86, 1.42, 1.72], [0.4, 1.3]);
  },
});
