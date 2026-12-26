// The look of skin, cloth, hair and eyes. It starts from ActorLight.material (so people are lit by the lamps of the set)
// and adds surface detail that depends on the kind of surface stored in each vertex.
import { facePictures } from './faces';
import * as THREE from 'three';
import type { Quality } from '../../game/api';
import { GRAINS, grain, type ActorLight } from '../kit';

const layer = (g: (typeof GRAINS)[number]): string => `${GRAINS.indexOf(g)}.`;

/** One material for everything on a person. */
export function personMaterial(light: ActorLight, q: Quality, o: { crowd?: boolean } = {}): THREE.Material {
  const m = light.material({ roughness: 0.8 }, q), base = m.onBeforeCompile, low = q === 'low', crowd = !!o.crowd;
  const uniforms = { uFaces: { value: facePictures(q) }, uGrain: { value: grain() }, uTime: { value: 0 }, uPupil: { value: 1 }, uFlush: { value: new THREE.Vector4(0, 0, 0, 0) } };
  m.userData.u = uniforms;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aC, aM; attribute vec2 aT; flat varying float vKd; varying vec4 vC, vMt; varying vec2 vT; varying vec3 vB;
${crowd ? `attribute vec3 aSway; attribute vec4 aHead; uniform float uTime;
float lkR(float i, float p){ return fract(sin(mod(i, 97.) * 12.9898 + p * 78.233) * 43758.5453) * 2. - 1.; }
/** Every few seconds a person looks somewhere else, each at their own moment. */
vec2 lkA(){ float T = uTime * (.12 + aSway.z * .07) + aSway.x * 3., i = floor(T), f = smoothstep(0., .13, fract(T)); return vec2(mix(lkR(i - 1., aSway.x), lkR(i, aSway.x), f) * .85, mix(lkR(i + 30., aSway.x), lkR(i + 31., aSway.x), f) * .16) * aHead.w; }
mat3 lkM(){ vec2 a = lkA(); float c = cos(a.x), s = sin(a.x); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }` : ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
${crowd ? 'objectNormal = lkM() * objectNormal;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vC = vec4(pow(aC.rgb, vec3(2.2)), aC.a); vKd = aM.x * 255.; vMt = vec4(vKd, aM.yzw); vT = aT; vB = position;
${crowd ? 'float br = sin(uTime * aSway.z + aSway.x); transformed = aHead.xyz + lkM() * (transformed - aHead.xyz); transformed.y += lkA().y * .05; transformed += vec3(sin(uTime * .47 + aSway.x * 1.7) * .03, 0., cos(uTime * .39 + aSway.x) * .02) * aSway.y + normal * br * .004 * smoothstep(.3, .8, aSway.y);' : ''}`);
    let f = s.fragmentShader;
    f = f.replace('#include <common>', `#include <common>
flat varying float vKd; varying vec4 vC, vMt; varying vec2 vT; varying vec3 vB;
precision highp sampler2DArray; uniform sampler2DArray uFaces;
${low ? '' : 'uniform sampler2DArray uGrain;'}
uniform vec4 uFlush; uniform float uPupil;
float pHash(float n) { return fract(sin(n) * 43758.5453); }
float pNoise(float x) { float i = floor(x), f = fract(x); return mix(pHash(i), pHash(i + 1.), f * f * (3. - 2. * f)); }`);
    // ---------------------------------------------------------------- colour and height
    f = f.replace('#include <color_fragment>', `#include <color_fragment>
int kind = int(vKd + .5); float pRough = vMt.y, bumpH = 0., pSpec = 0., pShine = 20.; vec3 alb = vC.rgb; float pMetal = 0.; vec3 pGlow = vec3(0.); float hairA = 1.;
float px = length(vec2(fwidth(vT.x), fwidth(vT.y)));
if (kind == 3) { // hair: fine strands along the lock. aM.z = curly, aM.w = share of grey strands
  float ux = fwidth(vT.x), fade = clamp(1.5 - ux * 850., 0., 1.), s1 = pNoise(vT.x * 5200. + pHash(floor(vT.y)) * 9.), s2 = pNoise(vT.x * 1500. + 7.);
  if (vMt.z > .5) { float cu = pNoise(vT.x * 1900. + sin(vT.y * 70.) * 2.) ; s2 = mix(s2, cu, .6); s1 = mix(s1, pNoise(vT.y * 90. + s2 * 3.), .4); }
  s1 = mix(.5, s1, fade); s2 = mix(.5, s2, clamp(1.4 - ux * 420., 0., 1.)); // strands thinner than a pixel only flicker
  float gs = vMt.w; gs = mix(gs, smoothstep(1. - gs - .3, 1. - gs + .3, s1 * .7 + s2 * .3), fade * .22); alb = mix(alb, vec3(.27, .26, .25) * (.75 + .5 * dot(vC.rgb, vec3(.8))), gs * step(.001, vMt.w));
  alb = alb * 1.5 + vec3(.017, .0125, .01); alb *= mix(1., .72 + s1 * .22 + s2 * .4, fade); pSpec = .6 + .2 * s1; bumpH = s2 * .0008 * clamp(1.3 - ux * 5000., 0., 1.);
  if (vC.a < .5) { float e = vC.a * 2., th = mix(.5, .24 + s1 * .32 + s2 * .2, fade); hairA = clamp((e - th) / max(fwidth(e - th), .02) + .5, 0., 1.); if (hairA < .3) discard; }
} else if (kind == 4) { // eye: iris and pupil drawn from the angle to the optical axis
  float d = length(vT), aa = fwidth(d) + .012, ang = atan(vT.y, vT.x); vec3 iris = mix(vec3(dot(vC.rgb, vec3(.33))), vC.rgb, .82) + .004; float R = .47, pr = .19 * uPupil;
  float fib = pNoise(ang * 11. + 40.) * .6 + pNoise(ang * 27. + d * 9.) * .4;
  vec3 ic = iris * (.55 + .8 * fib) * mix(1.5, .75, smoothstep(pr, R, d)); ic *= 1. - .75 * smoothstep(R - .1, R, d); ic *= 1. - .35 * smoothstep(-.1, .45, vT.y);
  vec3 white = vec3(.56, .52, .5) * (1. - .35 * smoothstep(.5, 1.15, d)); white = mix(white, vec3(.5, .2, .17), smoothstep(.85, 1.35, abs(vT.x)) * .28 + uFlush.y * .25);
  alb = mix(ic, white, smoothstep(R - aa, R + aa, d)); alb *= smoothstep(pr - aa, pr + aa, d) * .97 + .03; alb *= vC.a; pRough = .08;
} else if (kind == 0 || kind == 14) { // skin. 14 = from a picture of real skin, tinted to the tone of this person
  vec2 gT = vT; if (kind == 14) { alb = mix(texture(uFaces, vec3(vT, floor(vMt.y * 255. + .5))).rgb * vC.rgb * 4., vC.rgb, vMt.z); pRough = .62; gT = vT * vec2(.6, .42); }
  ${low ? '' : `float n1 = texture(uGrain, vec3(gT * 9., ${layer('plaster')})).r, n2 = texture(uGrain, vec3(gT * 34., ${layer('leather')})).r;
  if (kind == 14) { alb *= .95 + n1 * .1; bumpH = (n2 - .5) * .00022; } else { alb *= .88 + n1 * .26; alb.r *= 1.03 - (n1 - .5) * .1; bumpH = (n2 - .5) * .00042 * vMt.z; }`}
  alb = mix(alb, alb * vec3(1.08, .84, .82), uFlush.x * vMt.w); alb = mix(alb, vec3(dot(alb, vec3(.33))) * vec3(.98, 1.02, 1.03), uFlush.z * .4);
  pSpec = (.035 + .2 * (1. - pRough)) * ${low ? '1.' : '(.55 + .9 * n2)'}; pShine = mix(26., 9., pRough); pRough = max(pRough, .55);
} else if (kind == 11) { pSpec = .5; pShine = 60.; }
else if (kind == 7) { float t = fract(vT.x), g = smoothstep(.0, .09, t) * smoothstep(1., .91, t); alb *= .55 + .45 * g; pSpec = .5; pShine = 70.; }
else if (kind == 2) { pSpec = .3; pShine = 24.; ${low ? '' : `bumpH = texture(uGrain, vec3(vT * 14., ${layer('leather')})).r * .0008; alb *= .8 + .4 * texture(uGrain, vec3(vT * 6., ${layer('plaster')})).r;`} }
else if (kind == 10) { pMetal = .85; pSpec = .8; pShine = 50.; }
else if (kind == 5) { pSpec = .35 * (1. - pRough); pShine = 30.; }
else if (kind == 8) { pGlow = alb * .22; pSpec = .6; pShine = 8.; }
else if (kind == 13) { pSpec = 1.; pShine = 90.; }
else { // cloth
  ${low ? `float w = kind == 6 ? .86 + .22 * abs(sin(vT.x * 420.)) : 1.; alb *= w;` : `float near = clamp(1.5 - px * 420., 0., 1.);
  float fo = texture(uGrain, vec3(vec2(vT.x * 1.6 + vT.y * 1.1, vT.y * 4.6 - vT.x * .7), ${layer('plaster')})).r, fo2 = texture(uGrain, vec3(vT * 1.3 + .37, ${layer('concrete')})).r;
  float weave = .5, wb = 0.;
  if (kind == 6) { float rib = abs(fract(vT.x * 95.) - .5) * 2.; float row = abs(fract(vT.y * 130. + step(.5, fract(vT.x * 95.)) * .5) - .5) * 2.; weave = mix(.5, .25 + rib * .4 + row * .25, near); wb = weave * .0011 * near; }
  else if (kind == 9) { float tw = fract((vT.x + vT.y) * 330.); weave = mix(.5, .3 + .45 * abs(tw - .5) * 2. + .3 * texture(uGrain, vec3(vT * 9., ${layer('fabric')})).r - .1, near); wb = weave * .0003 * near; }
  else if (kind == 12) { weave = .3 + .5 * texture(uGrain, vec3(vT * 11., ${layer('carpet')})).r; wb = weave * .0016 * near; }
  else { weave = mix(.5, texture(uGrain, vec3(vT * 8., ${layer('fabric')})).r, near); wb = weave * .0005 * near; }
  alb *= (.86 + weave * .28) * (.93 + fo2 * .15); bumpH = wb + (fo - .5) * .05 * min(vMt.z, .6) * clamp(1.4 - px * 60., 0., 1.); alb *= 1. + (fo - .5) * .55 * vMt.z;`}
}
diffuseColor = vec4(alb, hairA);`);
    if (!low) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(pRough, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = pMetal * .4;')
      .replace('#include <normal_fragment_maps>', `{ vec2 dg = vec2(dFdx(bumpH), dFdy(bumpH)); vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec3 gradN = sign(det) * (dg.x * r1 + dg.y * r2); normal = normalize(abs(det) * normal - gradN); }`);
    // ---------------------------------------------------------------- light: soft red edge on skin, painted occlusion, shine from the two strongest lamps
    f = f.replace('irradiance += PI * L; }', `float ao = kind == 3 && vC.a < .5 ? 1. : kind == 4 ? 1. : vC.a; if (kind == 3) ao = min(1., ao * 1.02);
  if (kind == 0 || kind == 14) { vec3 S = vec3(0.); for (int i = 0; i < 2; i++) { float nl = dot(normal, (viewMatrix * vec4(uPDir[i], 0.)).xyz); S += uPCol[i] * smoothstep(-.35, .15, nl) * smoothstep(.6, .05, nl); } L += S * vec3(.055, .02, .011); }
  irradiance += PI * L * mix(vec3(ao * ao), vec3(1.), ao) ; }`);
    f = f.replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition), sp = vec3(0.); vec3 upV = (viewMatrix * vec4(0., 1., 0., 0.)).xyz;
  // Direction of the hair strands, for the long highlight that runs across them
  vec3 hT = kind == 3 ? -dFdx(vViewPosition) * dFdy(vT.x) + dFdy(vViewPosition) * dFdx(vT.x) : vec3(0.); float tLen = length(hT), hSh = (fract(floor(vT.y) * .37) - .5) * .14 + .06; if (tLen > 0.) { hT /= tLen; if (dot(hT, upV) < 0.) hT = -hT; }
  for (int i = 0; i < 2; i++) { vec3 Ld = (viewMatrix * vec4(uPDir[i], 0.)).xyz; vec3 H = normalize(Ld + V);
    if (kind == 4) { sp += uPCol[i] * smoothstep(.9925, .9965, dot(normal, normalize(H + upV * .12))) * 1.6; }
    else { float a = max(0., dot(normal, H)), e = max(0., dot(normal, Ld) * .8 + .2); float hl = pow(a, pShine); if (kind == 3 && tLen > 0.) { float th = dot(hT, H) + hSh, th2 = th + .16; hl = pow(sqrt(max(0., 1. - th * th)), 80.) * .5 + pow(sqrt(max(0., 1. - th2 * th2)), 22.) * .3; e = clamp(dot(normal, Ld) * .7 + .3, 0., 1.); e *= e; } sp += uPCol[i] * hl * pSpec * e; } }
  if (kind == 4) { vec3 hv = normalize(V + upV * .55 + (viewMatrix * vec4(uPDir[0], 0.)).xyz * .35); sp += (uPAmb * 1.5 + uPCol[0] * .45 + vec3(.03)) * smoothstep(.985, .993, dot(normal, hv)); }
  outgoingLight += sp * (kind == 3 ? alb * 3.4 + .035 : vec3(1.)) * (kind == 4 ? 1. : vC.a) + pGlow * (uPAmb + uPCol[0]); }
if (any(isnan(outgoingLight)) || any(isinf(outgoingLight))) outgoingLight = vec3(0.); // one broken pixel would spread through glow and reflections
#include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  // Soft hair edges where the target has several samples per pixel.
  m.alphaToCoverage = true;
  m.customProgramCacheKey = () => `person-${low}-${crowd}`;
  return m;
}
