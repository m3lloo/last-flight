// Flight 702 above the clouds. The aircraft stays near the origin and flies toward +z (west). The world moves past it.
// The sunrise is always behind the tail (-z).
// Clouds, land, cirrus and the burning horizon are one shader on a dome. Its cost is the number of steps, set by quality.
import * as THREE from 'three';
import { defineSet, haloHeight, type SetBuilder, type V3 } from '../kit';
import { buildFan, buildPlane, LAMPS, PLANE } from '../props/plane';

const PIVOT = 3.67;
/** Everything is lifted this high, because the story camera never goes below the floor (y = 0). */
const ALT = 60;
const v3 = (a: V3) => new THREE.Vector3(...a);

/** Everything about the air that is not covered by the normal mood values. Colours are linear-friendly hex, `k` multiplies. */
interface Air {
  sun: V3; sunCol: string; sunK: number;
  lit: string; litK: number; shade: string; shadeK: number; haze: string; hazeK: number; hazeSun: string; hazeSunK: number;
  /** height of the cloud tops under the aircraft, thickness, and how closed the cover is 0..1 */ top: number; thick: number; cover: number; land: string; lights: number;
  /** white-hot horizon line */ line: number; cirrus: number; banks: number; wisps: number; rain: number; stars: number; flash: number; bump: number; speed: number;
}
const AIR: Record<string, Air> = {
  sunset: { sun: [0.42, 0.085, 1], sunCol: '#ffab62', sunK: 3.4, lit: '#ffa468', litK: 1.15, shade: '#55557a', shadeK: 0.6, haze: '#a07a80', hazeK: 0.55, hazeSun: '#ffa860', hazeSunK: 1.15, top: -22, thick: 70, cover: 0.68, land: '#141a24', lights: 0.4, line: 0, cirrus: 0.8, banks: 0.8, wisps: 0.4, rain: 0, stars: 0, flash: 0, bump: 0.25, speed: 95 },
  night: { sun: [-0.62, 0.34, 0.8], sunCol: '#a9c4ff', sunK: 1.15, lit: '#8fa9d8', litK: 0.4, shade: '#121c33', shadeK: 0.36, haze: '#1b2a44', hazeK: 0.5, hazeSun: '#4e6c9c', hazeSunK: 0.4, top: -24, thick: 76, cover: 0.6, land: '#04070c', lights: 1.1, line: 0, cirrus: 0.18, banks: 0.55, wisps: 0.35, rain: 0, stars: 1, flash: 0, bump: 0.18, speed: 80 },
  storm: { sun: [0.3, 0.8, 0.5], sunCol: '#8ea6c4', sunK: 0.8, lit: '#5f7189', litK: 0.3, shade: '#141b27', shadeK: 0.5, haze: '#1c242e', hazeK: 0.55, hazeSun: '#2b3846', hazeSunK: 0.4, top: -9, thick: 95, cover: 0.9, land: '#020305', lights: 0, line: 0, cirrus: 0, banks: 1, wisps: 1.4, rain: 1, stars: 0, flash: 1, bump: 1, speed: 130 },
  dawn: { sun: [0.06, 0.028, -1], sunCol: '#ffd9b0', sunK: 4.2, lit: '#ffb58c', litK: 0.6, shade: '#1c2948', shadeK: 0.52, haze: '#343e58', hazeK: 0.5, hazeSun: '#ff9f68', hazeSunK: 0.8, top: -22, thick: 72, cover: 0.66, land: '#070b12', lights: 0.5, line: 1, cirrus: 0.6, banks: 0.75, wisps: 0.4, rain: 0, stars: 0.3, flash: 0, bump: 0.45, speed: 120 },
};

// ------------------------------------------------------------------ cloud noise: round billows, tileable
let noiseTex: THREE.DataTexture | null = null;
function cloudNoise(): THREE.DataTexture {
  if (noiseTex) return noiseTex; const N = 256;
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), px = new Uint8Array(N * N * 4);
  const cells = (f: number) => ({ f, p: Float32Array.from({ length: f * f * 2 }, rnd) });
  const worley = (c: { f: number; p: Float32Array }, x: number, y: number) => { const X = x * c.f, Y = y * c.f, xi = Math.floor(X), yi = Math.floor(Y); let m = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = (xi + i + c.f) % c.f, b = (yi + j + c.f) % c.f, k = (b * c.f + a) * 2, dx = xi + i + c.p[k] - X, dy = yi + j + c.p[k + 1] - Y, d = dx * dx + dy * dy; if (d < m) m = d; } return Math.max(0, 1 - Math.sqrt(m)); };
  const lat = Float32Array.from({ length: 1024 }, rnd), val = (x: number, y: number, f: number) => { const X = x * f, Y = y * f, xi = Math.floor(X), yi = Math.floor(Y), u = X - xi, v = Y - yi, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), g = (a: number, b: number) => lat[((b % f) * 32 + (a % f) + f * 7) % 1024]; return (g(xi, yi) * (1 - s) + g(xi + 1, yi) * s) * (1 - t) + (g(xi, yi + 1) * (1 - s) + g(xi + 1, yi + 1) * s) * t; };
  const a = cells(5), b = cells(11), c = cells(24), d = cells(47);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4, wc = worley(c, u, v);
    px[i] = 255 * Math.min(1, Math.max(0, (val(u, v, 3) * 0.6 + val(u, v, 7) * 0.4) * 0.62 + worley(a, u, v) * 0.3 + worley(b, u, v) * 0.2 - 0.1)); px[i + 1] = 255 * Math.min(1, worley(b, u, v) * 0.45 + wc * 0.35 + worley(d, u, v) * 0.2); px[i + 2] = 255 * (val(u, v, 5) * 0.5 + val(u, v, 13) * 0.3 + val(u, v, 29) * 0.2); px[i + 3] = 255;
  }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return (noiseTex = t);
}

const DOME = (steps: number, light: boolean) => `
varying vec3 vD; uniform sampler2D uN; uniform float uZ, uTop, uThick, uCover, uLights, uLine, uCirrus, uBanks, uT, uStar, uCeil; uniform vec3 uSun, uLit, uShade, uHaze, uHazeSun, uLand; uniform vec4 uFl;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
// Height of the cloud tops, 0..1. The mip level follows the distance, so far clouds never shimmer.
float H(vec2 p, float l, float y){ float big = textureLod(uN, p.yx*.00027 + .17, 0.).r - .5, cv = uCover + big*.34; float a = textureLod(uN, p*.00115, l-2.2).r, b = textureLod(uN, p*.0052 + vec2(.31+sin(y*9.)*.017, cos(y*7.)*.017), l + max(0., .85-y)*2.4).g; float m = smoothstep(1.-cv, 1.45-cv*.72, a*1.12+.05); return m*.76 + b*.28*smoothstep(.9-cv, 1.2-cv, a+.1) - .035; }
void main(){
  vec3 d = normalize(vD), c = vec3(0.); float a = 0.; vec2 sn = normalize(uSun.xz); float az = max(0., dot(normalize(d.xz + 1e-5), sn));
  vec3 haze = mix(uHaze, uHazeSun, pow(az, 5.)*.7 + pow(az, 40.)*.3);
  if (d.y > -.004) {
    ${light ? `// The milky way
    if (uStar > .05) { vec3 n = normalize(vec3(.62,.38,-.52)); float band = exp(-pow(dot(d,n)*3.1,2.)); vec2 q = vec2(atan(d.x,d.z), d.y*1.7); float dust = texture2D(uN, q*.31).r*.6 + texture2D(uN, q*.9).b*.4; vec3 mw = mix(vec3(.05,.10,.24), vec3(.42,.38,.44), dust)*band*smoothstep(.3,.75,dust)*smoothstep(.03,.4,d.y);
      vec3 s3 = d*330., i3 = floor(s3); float r = h31(i3); float st = step(.9962 - band*.006, r)*smoothstep(.5,.05,length(fract(s3)-.5))*(.25+.75*h31(i3+7.))*smoothstep(.02,.3,d.y); c += (mw*.75 + vec3(.8,.88,1.)*st*.9)*uStar; }` : ''}
    // The storm has a ceiling too
    if (uCeil > .01) { vec2 q = d.xz/(d.y+.16); q.y += uZ*.0006; float n = texture2D(uN, q*.13).r*.65 + texture2D(uN, q*.29+.2).r*.25 + texture2D(uN, q*.5).g*.2; vec3 k = mix(uShade*.55, uLit*1.15, smoothstep(.35,.95,n)*smoothstep(1.1,.1,d.y)); k += vec3(.55,.66,.9)*uFl.w*exp(-pow((atan(d.x,d.z)-uFl.x)*1.3,2.))*smoothstep(.75,.35,n)*1.1; float u = uCeil*smoothstep(.0,.1,d.y); c = mix(c, k, u); a = max(a, u); }
    // High thin streaks
    if (uCirrus > .01) { vec2 q = d.xz/(d.y+.12); q.y += uZ*.00012; float s = texture2D(uN, q*vec2(.21,.055)+.1).b*.6 + texture2D(uN, q*vec2(.62,.13)).b*.4; float k = smoothstep(.5,.86,s)*smoothstep(.02,.2,d.y)*smoothstep(.95,.4,d.y)*uCirrus*.5; c = c*(1.-k) + mix(uHaze*1.1, uHazeSun*.9, .25+.75*pow(az,2.))*k; a = max(a, k); }
    // Distant cloud towers standing on the horizon
    if (uBanks > .01) { float g = atan(d.x, d.z); vec2 q = vec2(g*.9549, 0.); float n = texture2D(uN, vec2(q.x*.5, .13)).r*.75 + texture2D(uN, vec2(q.x*2., .41)).g*.35, top = (n-.34)*.2*uBanks, y = d.y; float puff = texture2D(uN, vec2(q.x*3., y*7.)).g; float k = smoothstep(0., .028, top - y + (puff-.45)*.035);
      vec3 b = mix(uShade*1.25, uLit, clamp((y/max(top,.02))*.55 + puff*.55 - .28, 0., 1.)*(.35+.65*(1.-az*.55))) ; b += uLit*pow(az,6.)*smoothstep(.02,.0,abs(top-y+(puff-.45)*.035-.012))*.9; b += vec3(.75,.85,1.)*uFl.w*exp(-pow((g-uFl.x)*3.2,2.))*(puff*.9+.2)*.9; b = mix(b, haze, exp(-max(y,0.)*30.)*.92); k *= .92; c = mix(c, b, k); a = a + k - a*k; }
  }
  float up = smoothstep(.003, -.003, d.y);
  if (up > 0.) {
    vec3 o = cameraPosition - vec3(0., ${ALT}., 0.); float dy = min(d.y, -.0032); vec2 w = vec2(0., uZ);
    // Dark land far below, with a few lights
    float tl = (-1900. - o.y)/dy; vec2 g = o.xz + d.xz*tl + w; vec3 land = uLand*(.55 + texture2D(uN, g*.00021).r*.9);
    ${light ? `if (uLights > .01 && d.y < -.03) { float town = smoothstep(.62,.86,texture2D(uN, g*.000071+.2).r + texture2D(uN, g*.0004).b*.3-.1); float px = tl*.0016;
      for (int i=0;i<2;i++) { float s = i==0 ? 46. : 105.; vec2 q = g/s, id = floor(q); float r = h21(id + float(i)*17.); vec2 f = (fract(q)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.6)*s; float w2 = max(3.2, px); land += mix(vec3(1.,.62,.28), vec3(.8,.9,1.), step(.82,h21(id+5.)))*step(1.-(i==0?town*town*.5:.006), r)*exp(-dot(f,f)/(w2*w2))*(10./(w2*w2))*uLights*(4.+2.*sin(uT*3.+r*70.)); } land += vec3(1.,.55,.24)*town*town*.012*uLights; }` : ''}
    // Follow the ray to the cloud tops. Steps are as long as the free air under the ray allows, then short inside the soft skin of the cloud.
    float bot = uTop - uThick, t = max(0., (uTop - o.y)/dy), t0 = t, t1 = (bot - o.y)/dy; vec3 cc = vec3(0.); float tr = 1., left = 1., fw = pow(max(0.,dot(d,uSun)), 7.);
    t += h21(gl_FragCoord.xy)*(3. + t*.012);
    if (t1 > 0.) for (int i=0; i<${steps}; i++) {
      vec3 p = o + d*t; float y = (p.y-bot)/uThick; if (y < 0. || t > 16000.) { left = 0.; break; }
      vec2 q = p.xz + w; float l = log2(1. + t*.0016), h = H(q, l, y), gap = (y-h)*uThick, sk = 3.2 + t*.0075;
      if (gap < sk) {
        float hs = H(q + uSun.xz*30., l+1., y), sh = clamp((hs - y - uSun.y*.4)*2.2 + .12, 0., 1.), relief = clamp((h - H(q + uSun.xz*9., l, y))*3.4 + .5, 0., 1.); ${light ? 'sh = max(sh, clamp((H(q + uSun.xz*85., l+1., y) - y - uSun.y*1.1)*2., 0., 1.)*.85);' : ''}
        float lit = (1.-sh)*(.3+.7*smoothstep(.1,.85,y))*(.45+.75*relief), den = smoothstep(sk, -sk, gap); vec3 s = mix(uShade*(.4+.95*y), uLit*(.8+fw*.8), lit); s += uLit*fw*(1.-den)*.55;
        float fl = uFl.w*exp(-dot(p.xz-uFl.yz,p.xz-uFl.yz)/26000.); s += vec3(.62,.74,1.)*fl*(.35+1.6*(1.-y));
        s = mix(s, haze, 1.-exp(-t/2600.)); float al = den*.62; cc += s*al*tr; tr *= 1.-al; if (tr < .03) { cc /= 1.-tr; tr = 0.; left = 0.; break; } t += sk*.75;
      } else t += max(gap*.7, t*${light ? '.012' : '.022'});
    }
    // Out of steps: this ray was skimming over cloud, so it is cloud
    if (left > .5) { cc += mix(mix(uShade*1.1, uLit*.55, .4), haze, 1.-exp(-t/2600.))*tr; tr = 0.; }
    float hz = exp(d.y*30.); vec3 gnd = mix(land, haze, clamp(hz*1.1 + .04, 0., 1.))*tr + cc; gnd = mix(gnd, haze, smoothstep(5000., 15000., t0)); c = mix(c, gnd, up); a = mix(a, 1., up);
  }
  // The deadly line of light
  if (uLine > .01) { float y = abs(d.y - .004), core = exp(-y*520.)*pow(az,5.), g = exp(-y*52.)*pow(az,18.); vec3 l = vec3(1.,.93,.82)*core*4.5 + vec3(1.,.62,.32)*g*.8 + vec3(1.,.42,.24)*exp(-y*13.)*pow(az,6.)*.16; c += l*uLine; a = min(1., a + core*.8*uLine); }
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ------------------------------------------------------------------ the set
export default defineSet({
  id: 'sky', surface: 'metal',
  moods: {
    sunset: { ch: { main: 1, accent: 0.8 }, ambient: ['#7583a8', '#d29068', 0.36], fog: ['#b08474', 160, 2600], exposure: 1, bloom: 0.4, grade: { tint: '#fff4e8', contrast: 1.06, saturation: 1.05 }, sky: { top: '#14264a', mid: '#6d5c80', horizon: '#e2945c', stars: 0.12, glow: { dir: [0.42, 0.085, 1], color: '#ffd7a0', size: 0.055, power: 2.6 } } },
    night: { ch: { main: 1, accent: 1 }, ambient: ['#3c5483', '#1c2a44', 0.26], fog: ['#0f1a2c', 160, 2600], exposure: 1.15, bloom: 0.45, grade: { tint: '#eef4ff', contrast: 1.06, saturation: 0.95 }, sky: { top: '#02040b', mid: '#081329', horizon: '#1c2d49', stars: 1.25, glow: { dir: [-0.62, 0.34, 0.8], color: '#cfdfff', size: 0.045, power: 0.85 } } },
    storm: { ch: { main: 1, accent: 0.8, alarm: 1 }, ambient: ['#4a5b72', '#1a2028', 0.24], fog: ['#1a222c', 90, 900], exposure: 1.15, bloom: 0.45, grade: { tint: '#eaf1fb', contrast: 1.08, saturation: 0.8 }, sky: { top: '#0a0e14', mid: '#121922', horizon: '#1d2731', stars: 0 } },
    dawn: { ch: { main: 1, accent: 0.5 }, ambient: ['#4d5d86', '#7d6d72', 0.3], fog: ['#4a4f66', 200, 3000], exposure: 1, bloom: 0.4, grade: { tint: '#fff8f0', contrast: 1.08, saturation: 1 }, sky: { top: '#050a18', mid: '#1b2642', horizon: '#5a5260', stars: 0.5, glow: { dir: [0.06, 0.028, -1], color: '#ffd9b0', size: 0.05, power: 1.3 } } },
  },
  build(b: SetBuilder) {
    b.far = 1300; b.probe(0, ALT + 26, 6); const low = b.q === 'low', high = b.q === 'high', noise = cloudNoise();
     let air = AIR[b.mood] ?? AIR.night, z = 4000, bump = air.bump;

    // ---- the aircraft
    const plane = b.mover(() => b.at(0, -PIVOT, 0, 0, () => buildPlane(b, { gear: false, lights: true, halos: false, fan: false, blockers: false })), [0, ALT + PIVOT, 0]);
    const fans = [PLANE.engineLeft, PLANE.engineRight].map((e) => { const f = b.mover(() => buildFan(b), [e[0], e[1] - PIVOT, e[2] - 1.02]); plane.add(f); return f; });
    // Sun or moon as one real light, and one for lightning
    const sun = new THREE.DirectionalLight('#fff', 1), bolt = new THREE.DirectionalLight('#cfdcff', 0); b.add(sun); b.add(bolt); bolt.position.set(-30, -26, 30);

    // Lamps that travel with the aircraft
    { const L: [V3, string, number, number][] = [[LAMPS.red, '#ff3018', 3.4, 0], [LAMPS.green, '#2cff70', 3.4, 0], [LAMPS.tail, '#fff4e0', 3, 0], [LAMPS.beaconTop, '#ff2014', 7, 1], [LAMPS.beaconBottom, '#ff2014', 7, 1], [LAMPS.red, '#ffffff', 9, 2], [LAMPS.green, '#ffffff', 9, 2], [LAMPS.landing[0], '#fff0d0', 0, 0], [LAMPS.landing[1], '#fff0d0', 0, 0]];
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap((l) => [l[0][0], l[0][1] - PIVOT, l[0][2]]), 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(L.flatMap((l) => { const c = new THREE.Color(l[1]); return [c.r, c.g, c.b]; }), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(L.flatMap((l) => [l[2], l[3]]), 2));
      const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uH: haloHeight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'attribute vec3 aC; attribute vec2 aS; uniform float uT, uH; varying vec3 vC; void main(){ float f = fract(uT/1.35), e = aS.y < .5 ? 1. : aS.y < 1.5 ? pow(max(0., 1.-abs(fract(uT/1.1)-.3)*5.), 2.)*1.6 : (step(f,.035)+step(.1,f)*step(f,.135))*1.8; vec4 mv = modelViewMatrix*vec4(position,1.); vC = aC*e; mv.z += .3; gl_Position = projectionMatrix*mv; gl_PointSize = clamp(aS.x*uH*projectionMatrix[1][1]/max(.5,-mv.z)*.5, e > .01 ? 5. : 0., 420.); }',
        fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = pow(max(0.,1.-d),2.8)*.55 + pow(max(0.,1.-d*3.6),1.5)*1.6; gl_FragColor = vec4(vC*a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 8; plane.add(pts); b.each((_d, t) => { m.uniforms.uT.value = t; }); }

    // Vapour trails behind the engines
    const trailU = { uN: { value: noise }, uC: { value: new THREE.Color() }, uZ: { value: 0 }, uA: { value: 0.5 } };
    { const pos: number[] = [], uv: number[] = [], idx: number[] = [], seg = 14; for (const e of [PLANE.engineLeft, PLANE.engineRight]) for (const tilt of low ? [0] : [0, 1]) { const o = pos.length / 3; for (let i = 0; i <= seg; i++) { const k = i / seg, zz = e[2] - 14 - k * k * 420, w = 0.16 + k * 3.6; for (const s of [-1, 1]) { pos.push(e[0] * (1 - k * 0.25) + (tilt ? 0 : s * w), e[1] - PIVOT + (tilt ? s * w * 0.6 : 0) - k * 2, zz); uv.push(s, k + (tilt ? 0.37 : 0)); } } for (let i = 0; i < seg; i++) { const p = o + i * 2; idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: trailU, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; varying float vZ; varying float vN; void main(){ vU = uv; vZ = position.z; vec4 mv = modelViewMatrix*vec4(position,1.); vN = -mv.z; gl_Position = projectionMatrix*mv; }', fragmentShader: 'varying vec2 vU; varying float vZ, vN; uniform sampler2D uN; uniform vec3 uC; uniform float uZ, uA; void main(){ float k = fract(vU.y); float n = texture2D(uN, vec2(vU.x*.12+k*.3, (vZ+uZ)*.006)).g*.7 + texture2D(uN, vec2(vU.x*.3, (vZ+uZ)*.021)).g*.5; float a = smoothstep(1., .15, abs(vU.x)+(.6-n)*.5)*smoothstep(0.,.025,k)*pow(1.-k,1.3)*uA*(.45+n*.7)*smoothstep(4.,30.,vN); gl_FragColor = vec4(uC,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.renderOrder = 4; m.frustumCulled = false; plane.add(m); }

    // ---- air: dome with clouds, land and horizon
    const U = { uN: { value: noise }, uZ: { value: 0 }, uT: { value: 0 }, uTop: { value: -30 }, uThick: { value: 60 }, uCover: { value: 0.5 }, uLights: { value: 1 }, uLine: { value: 0 }, uCirrus: { value: 0 }, uStar: { value: 0 }, uCeil: { value: 0 }, uBanks: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uHazeSun: { value: new THREE.Color() }, uLand: { value: new THREE.Color() }, uFl: { value: new THREE.Vector4(0, 0, 0, 0) } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(b.far * 0.9, 24, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, /* not marked as transparent, or Three.js would draw it over the aircraft */ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: DOME(low ? 20 : high ? 44 : 32, !low) }));
    dome.renderOrder = -9; dome.frustumCulled = false; b.add(dome);

    // Soft wisps that rush past, so the speed can be felt
    const wispU = { uN: { value: noise }, uZ: { value: 0 }, uC: { value: new THREE.Color() }, uA: { value: 0.5 }, uL: { value: new THREE.Color() }, uTop: U.uTop };
    { const n = low ? 14 : 34, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const p: number[] = [];
      for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; p.push(s * b.rand(26, 190), b.rand(-14, 16), b.rand(0, 700), b.rand(14, 46)); } g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(p), 4)); g.instanceCount = n;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: wispU, transparent: true, depthWrite: false, vertexShader: `attribute vec4 aP; uniform float uZ, uTop; varying vec2 vU; varying float vA, vS; void main(){ float z = mod(aP.z - uZ*1.15, 700.) - 350.; vec4 mv = viewMatrix*vec4(aP.x, uTop + ${ALT}. + aP.y, z, 1.); float d = -mv.z; mv.xy += position.xy*vec2(aP.w*1.7, aP.w*.62); vU = position.xy; vS = aP.z; vA = smoothstep(350.,220.,abs(z))*smoothstep(12.,70.,d); gl_Position = projectionMatrix*mv; }`, fragmentShader: 'varying vec2 vU; varying float vA, vS; uniform sampler2D uN; uniform vec3 uC, uL; uniform float uA; void main(){ float r = length(vU); if(r>1.) discard; float n = texture2D(uN, vU*.11 + vS*.013).g*.65 + texture2D(uN, vU*.3 + vS*.031).b*.5; float a = smoothstep(1.,.1, r + (.62-n)*1.1)*vA*uA*.3; gl_FragColor = vec4(mix(uC,uL,clamp(vU.y*.5+n*.6,0.,1.)), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.renderOrder = 5; m.frustumCulled = false; b.add(m); }

    // Rain torn flat by the speed
    const rainU = { uZ: { value: 0 }, uA: { value: 0 } }; let rain: THREE.LineSegments;
    { const n = low ? 160 : 520, p: number[] = [], e: number[] = []; for (let i = 0; i < n; i++) { const x = b.rand(), y = b.rand(), w = b.rand(); p.push(x, y, w, x, y, w); e.push(0, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1));
      rain = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float aE; uniform float uZ; varying float vA; void main(){ vec3 B = vec3(46.,26.,70.); vec3 o = cameraPosition/B, q = fract(position - vec3(0., uZ*.0016, uZ*.034*(.8+.4*position.x)) - o) - .5; vec3 w = cameraPosition + q*B; w.z += aE*(1.1+position.y*.9); w.y += aE*.12; vec4 mv = viewMatrix*vec4(w,1.); vA = (1.-aE*.9)*smoothstep(.5,.3,max(max(abs(q.x),abs(q.y)),abs(q.z)))*smoothstep(1.,6.,-mv.z); gl_Position = projectionMatrix*mv; }', fragmentShader: 'varying float vA; uniform float uA; void main(){ gl_FragColor = vec4(vec3(.55,.66,.8)*vA*uA*.22,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); rain.frustumCulled = false; rain.renderOrder = 6; rain.visible = false; b.add(rain); }

    // ---- mood changes glide, because the opening film crosses from sunset to dawn
    interface Now { top: number; thick: number; cover: number; lights: number; line: number; cirrus: number; banks: number; wisps: number; rain: number; stars: number; sunK: number; bump: number; speed: number }
    const keys: (keyof Now)[] = ['top', 'thick', 'cover', 'lights', 'line', 'cirrus', 'banks', 'wisps', 'rain', 'stars', 'sunK', 'bump', 'speed'], now = {} as Now; const sunDir = new THREE.Vector3(), tmp = new THREE.Color();
    let first = true; const cols: [THREE.Color, () => [string, number]][] = [[U.uLit.value, () => [air.lit, air.litK]], [U.uShade.value, () => [air.shade, air.shadeK]], [U.uHaze.value, () => [air.haze, air.hazeK]], [U.uHazeSun.value, () => [air.hazeSun, air.hazeSunK]], [U.uLand.value, () => [air.land, 1]], [sun.color, () => [air.sunCol, 1]]];
    const settle = (k: number) => { for (const n of keys) now[n] = k >= 1 ? air[n] : now[n] + (air[n] - now[n]) * k; for (const [c, f] of cols) { const [h, s] = f(); tmp.set(h).multiplyScalar(s); k >= 1 ? c.copy(tmp) : c.lerp(tmp, k); } tmp.setRGB(0, 0, 0); const v = v3(air.sun).normalize(); if (k >= 1) sunDir.copy(v); else sunDir.lerp(v, k).normalize(); };
    b.onMood((m) => { air = AIR[m] ?? air; if (first) { settle(1); first = false; } });

    const flash = (t: number) => { const s = Math.floor(t / 2.3), r = (k: number) => { const x = Math.sin(s * 91.7 + k * 47.3) * 43758.5; return x - Math.floor(x); }, u = t - s * 2.3 - r(1) * 1.1; if (r(0) < 0.25 || u < 0) return [0, 0, 0]; const p = (a: number, d: number, k: number) => (u < a ? 0 : Math.exp(-(u - a) * d) * k); return [Math.min(1.3, p(0, 9, 0.8) + p(0.16, 5, 1) + p(0.52, 7, r(4) * 0.6)) * (0.55 + r(5) * 0.6), (r(2) - 0.5) * 520, 60 + r(3) * 420 * (r(6) > 0.4 ? 1 : -1)]; };
    b.each((dt, t, cam) => {
      settle(1 - Math.exp(-dt * 1.7)); z += dt * now.speed; if (dt === 0 && t === 0) z = 4000; const T = t;
      dome.position.copy(cam.position); U.uZ.value = z; U.uT.value = t; U.uTop.value = now.top; U.uThick.value = now.thick; U.uCover.value = now.cover; U.uLights.value = now.lights; U.uLine.value = now.line; U.uCirrus.value = now.cirrus; U.uBanks.value = now.banks; U.uStar.value = now.stars; U.uCeil.value = now.rain; U.uSun.value.copy(sunDir);
      const f = air.flash ? flash(T) : [0, 0, 0]; U.uFl.value.set(Math.atan2(f[1], f[2]), f[1], f[2], f[0]); bolt.intensity = f[0] * 1.5; bolt.position.set(f[1], -120, f[2]);
      sun.position.copy(sunDir).multiplyScalar(100); sun.intensity = now.sunK;
      wispU.uZ.value = z; wispU.uC.value.copy(U.uShade.value).lerp(U.uHaze.value, 0.4); wispU.uL.value.copy(U.uLit.value).multiplyScalar(0.7).addScalar(f[0] * 0.25); wispU.uA.value = now.wisps; trailU.uZ.value = z; trailU.uC.value.copy(U.uLit.value).lerp(U.uHaze.value, 0.35).multiplyScalar(0.85); trailU.uA.value = 0.3 * (1 - now.rain * 0.8);
      rain.visible = now.rain > 0.02; rainU.uA.value = now.rain * (1 + f[0]); rainU.uZ.value = z;
      // Gentle banking, and small knocks from rough air
      bump = now.bump; const k = Math.sin(T * 0.13), kick = bump * (0.55 + 0.45 * Math.sin(T * 0.47 + 1)) * (Math.sin(T * 5.1) * 0.5 + Math.sin(T * 7.9 + 2) * 0.35 + Math.sin(T * 12.7) * 0.15);
      plane.rotation.set(-0.028 + Math.sin(T * 0.21) * 0.008 + kick * 0.006, Math.sin(T * 0.11 + 1) * 0.012, k * 0.05 + Math.sin(T * 0.37) * 0.014 + kick * 0.022, 'YXZ'); plane.position.set(Math.sin(T * 0.17) * 0.5 + kick * 0.05, ALT + PIVOT + Math.sin(T * 0.29) * 0.32 + kick * 0.24, Math.sin(T * 0.08) * 0.8);
      for (const fan of fans) fan.rotation.z -= dt * 17;
    });

    // ---- cameras. +x is the left wing.
    const view = (n: string, e: V3, a: V3, fov: number) => b.view(n, [e[0], e[1] + ALT, e[2]], [a[0], a[1] + ALT, a[2]], fov);
    view('chase', [14, 11.5, -37], [-1.5, 3.4, 12], 46);
    view('wing', [1.6, 7.4, -9.5], [13.5, 3.2, 6.5], 55);
    view('below', [-20, -15, 17], [0.6, 3.8, 0], 52);
    view('front', [-9, 6.4, 47], [0.8, 4.6, 0], 38);
    view('far', [-78, 25, -104], [18, 0, 30], 40);
    view('top', [9, 58, -8], [1, 0, 3], 46);
    view('nose', [6.6, 5.2, 25.4], [0.7, 4.3, 14], 40);
    view('menu', [-46, 15, -48], [8.3, 17.2, -22.7], 42); // the menu board covers the left two thirds
  },
});
