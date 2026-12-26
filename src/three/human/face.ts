// The living face: feelings, speech, blinking, gaze and breath, turned into muscle channels and then into moved vertices.
import type { Emotion } from '../../story/catalog';
import { CH, NCH, PAIRED, type ChName } from './channels';
import type { BuildFace, FaceModel } from './face-api';
import { buildGlasses, buildHair } from './hair';
import { buildHeadRest } from './head';
import { buildRealHead } from './realhead';
import { lookOf } from './looks';
import { clamp, join, lerp, normals, rng, smooth } from './mesh';
import { silence, speech, V, type Speech } from './speech';

type Recipe = Partial<Record<ChName, number | [number, number]>>;
/** What each feeling does to the muscles, after the Facial Action Coding System. Two numbers = left and right side. */
const FEEL: Record<Emotion, Recipe> = {
  neutral: { press: 0.04 },
  worried: { browIn: 0.72, browLow: 0.3, browCrease: 0.6, lidUp: 0.12, squint: 0.15, frown: 0.24, stretch: 0.1, press: 0.26, chinUp: 0.14 },
  afraid: { browIn: 0.9, browOut: 0.55, browLow: 0.34, browCrease: 0.55, lidUp: 0.8, squint: 0.3, stretch: 0.62, frown: 0.12, jaw: 0.14, lowerDown: 0.3, flare: 0.35 },
  angry: { browLow: 1, browCrease: 0.95, lidUp: 0.42, squint: 0.7, noseUp: 0.3, flare: 0.55, press: 0.7, chinUp: 0.26, frown: 0.2, jawFwd: 0.3 },
  sad: { browIn: 1, browLow: 0.26, browCrease: 0.5, blink: 0.17, squint: 0.2, cheekUp: 0.2, frown: 0.66, chinUp: 0.5, stretch: 0.08 },
  warm: { smile: 0.7, cheekUp: 0.62, squint: 0.42, browIn: 0.14, browOut: 0.12, dimple: 0.12, blink: 0.04 },
  cold: { browLow: 0.28, blink: 0.15, squint: 0.3, press: 0.34, dimple: [0.26, 0.08], chinUp: 0.12, jawFwd: 0.12 },
  shock: { browIn: 0.95, browOut: 1, lidUp: 1, jaw: 0.4, funnel: 0.08, lowerDown: 0.1, flare: 0.15 },
  pain: { browLow: 1, browIn: 0.25, browCrease: 0.95, blink: 0.52, squint: 0.95, cheekUp: 0.85, noseUp: 0.55, lipUp: 0.5, stretch: 0.6, jaw: 0.1, lowerDown: 0.42, frown: 0.15 },
  tired: { blink: 0.34, browIn: 0.24, browOut: 0.1, frown: 0.2, jaw: 0.03, press: 0.02 },
  suspicious: { browLow: [0.78, 0.34], browOut: [0, 0.5], browCrease: 0.4, blink: 0.12, squint: [0.72, 0.5], press: 0.3, dimple: [0.36, 0.05], frown: 0.1, jawSide: 0.12 },
  desperate: { browIn: 1, browOut: 0.2, browLow: 0.36, browCrease: 0.8, lidUp: 0.42, squint: 0.35, cheekUp: 0.3, stretch: 0.5, frown: 0.42, jaw: 0.16, lowerDown: 0.42, lipUp: 0.2, chinUp: 0.12 },
  relieved: { smile: 0.44, browIn: 0.42, browOut: 0.08, cheekUp: 0.36, squint: 0.26, blink: 0.14, jaw: 0.06 },
};
interface Mood { /** seconds between blinks */ blink: number; /** how restless the eyes are */ dart: number; /** chance to look away */ away: number; tremble: number; nod: number; tilt: number; turn: number; talk: number; blush: number; red: number; pale: number; tears: number; pupil: number }
const calm: Mood = { blink: 3.8, dart: 1, away: 0.1, tremble: 0, nod: 0, tilt: 0, turn: 0, talk: 1, blush: 0, red: 0, pale: 0, tears: 0, pupil: 1 };
const MOOD: Record<Emotion, Partial<Mood>> = {
  neutral: {}, worried: { blink: 2.6, dart: 1.4, away: 0.2, nod: 0.02, tilt: 0.05 }, afraid: { blink: 2, dart: 2.4, away: 0.3, tremble: 0.7, nod: -0.04, pale: 0.6, pupil: 1.3, tears: 0.15 },
  angry: { blink: 5.5, dart: 0.5, away: 0, nod: 0.07, talk: 1.22, blush: 0.75, pupil: 0.95, tremble: 0.15 }, sad: { blink: 2.8, dart: 0.7, away: 0.4, nod: 0.09, tilt: 0.06, talk: 0.78, blush: 0.3, red: 0.7, tears: 0.8 },
  warm: { blink: 3, tilt: 0.05, nod: -0.01, blush: 0.25, pupil: 1.12 }, cold: { blink: 6.5, dart: 0.35, away: 0, nod: -0.045, talk: 0.82, pupil: 0.86 }, shock: { blink: 7, dart: 0.3, away: 0, nod: -0.05, pale: 0.8, pupil: 1.35, tremble: 0.25 },
  pain: { blink: 2.2, away: 0.35, nod: 0.08, tilt: 0.08, tremble: 0.8, blush: 0.5, red: 0.3, tears: 0.45 }, tired: { blink: 2.9, dart: 0.55, away: 0.2, nod: 0.08, tilt: 0.04, talk: 0.72, red: 0.45, pale: 0.25 },
  suspicious: { blink: 5, dart: 0.8, nod: 0.03, turn: 0.1, tilt: 0.03, talk: 0.88 }, desperate: { blink: 1.9, dart: 1.8, away: 0.12, tremble: 0.9, nod: -0.02, talk: 1.15, blush: 0.4, red: 0.75, tears: 0.9, pupil: 1.2 }, relieved: { blink: 2.6, nod: 0.03, tilt: 0.05, red: 0.3, tears: 0.4 },
};
/** Small things a face does while it holds a feeling: a swallow, a twitch, a pressed lip. */
const BEATS: Record<Emotion, Recipe[]> = {
  neutral: [{ press: 0.3 }, { browOut: 0.16, browIn: 0.1 }, { dimple: [0.25, 0] }, { throat: 1 }, { squint: 0.2 }], worried: [{ press: 0.5, chinUp: 0.2 }, { browIn: 0.25 }, { throat: 1 }, { tuck: 0.35 }, { dimple: [0.1, 0.4] }], afraid: [{ throat: 1, press: 0.2 }, { lidUp: 0.3, browOut: 0.25 }, { stretch: [0.35, 0.15] }, { flare: 0.4, jaw: 0.05 }],
  angry: [{ flare: 0.5, noseUp: 0.2 }, { press: 0.35, jawFwd: 0.2 }, { squint: 0.25, browLow: 0.15 }, { noseUp: [0.4, 0.1] }], sad: [{ chinUp: 0.4, press: 0.3 }, { throat: 1 }, { blink: 0.25 }, { frown: 0.2, chinUp: 0.25 }], warm: [{ smile: 0.22, cheekUp: 0.25 }, { browOut: 0.22, browIn: 0.2 }, { squint: 0.2 }, { dimple: 0.3 }],
  cold: [{ press: 0.25 }, { squint: 0.22 }, { browOut: [0, 0.25] }], shock: [{ jaw: 0.1 }, { throat: 0.8, jaw: -0.2 }, { browIn: 0.12 }], pain: [{ squint: 0.3, blink: 0.4, stretch: 0.25 }, { noseUp: 0.3, lipUp: 0.25 }, { throat: 1 }, { press: 0.6, jaw: -0.1, lowerDown: -0.3 }],
  tired: [{ blink: 0.35 }, { browIn: 0.3, browOut: 0.3 }, { press: 0.3 }, { throat: 1 }], suspicious: [{ squint: 0.25 }, { dimple: [0.3, 0] }, { browOut: [0, 0.25] }, { press: 0.3 }], desperate: [{ throat: 1 }, { browIn: 0.15, browCrease: 0.2 }, { chinUp: 0.45, press: 0.3, lowerDown: -0.2 }, { lipUp: 0.2 }], relieved: [{ smile: 0.2, cheekUp: 0.2 }, { blink: 0.4 }, { press: 0.35 }, { throat: 1 }],
};
const write = (r: Recipe, out: Float32Array, k = 1): void => { for (const n in r) { const v = r[n as ChName]!, i = CH[n as ChName]; if (typeof v === 'number') { out[i] += v * k; if (PAIRED.has(n)) out[i + 1] += v * k; } else { out[i] += v[0] * k; out[i + 1] += v[1] * k; } } };
// Which part of the face a channel belongs to decides when it starts and how long it takes: eyes, then brows, then cheeks and mouth.
const START = new Float32Array(NCH), SPAN = new Float32Array(NCH), MOUTH = new Uint8Array(NCH);
{ const set = (names: ChName[], a: number, b: number, m = 0) => names.forEach((n) => { for (let i = 0; i < (PAIRED.has(n) ? 2 : 1); i++) { START[CH[n] + i] = a; SPAN[CH[n] + i] = b; MOUTH[CH[n] + i] = m; } }); set(['blink', 'lidUp', 'squint'], 0, 0.3); set(['browIn', 'browOut', 'browLow', 'browCrease'], 0.05, 0.45); set(['cheekUp', 'noseUp', 'flare'], 0.14, 0.6); set(['smile', 'frown', 'stretch', 'dimple', 'lipUp'], 0.2, 0.75, 1); set(['jaw', 'jawSide', 'jawFwd', 'pucker', 'funnel', 'press', 'lowerDown', 'tuck', 'chinUp', 'throat'], 0.22, 0.65, 2); }
/** Smooth noise, about -1..1. */
const wob = (x: number): number => Math.sin(x) * 0.5 + Math.sin(x * 2.31 + 1.7) * 0.3 + Math.sin(x * 4.17 + 0.6) * 0.2;
const near = (from: number, to: number, rate: number, dt: number): number => to + (from - to) * Math.exp(-rate * dt);

export const buildFace: BuildFace = (m, id, org, scale) => {
  const look = lookOf(id), k = scale * look.head.size, h = buildRealHead(m, id, look.head, org, k, look.seed), { L } = h, twins = Uint32Array.from(m.twins);
  buildHair(m, h, look, true); h.sealDyn();
  const first = h.dyn0, last = h.dyn1, tri = m.idx.slice(h.tri0, h.tri1);
  buildHeadRest(m, h, false); const tail = buildHair(m, h, look, false); if (look.glasses) buildGlasses(m, h, look);
  const rest = m.pos.slice(first * 3, last * 3); // after the hair, which lowers the skin under it
  let top = 0; for (let i = first; i < m.n; i++) top = Math.max(top, m.pos[i * 3 + 1]);
  const { chIdx, chD, lidIdx, lidEye } = h, rand = rng(look.seed + 77), ph = look.seed * 1.37, pick = <T>(a: T[]): T => a[Math.floor(rand() * a.length * 0.999)];
  const side = Float32Array.from({ length: NCH }, () => 1 + (rand() - 0.5) * 0.3 * look.lopsided);

  const from = new Float32Array(NCH), goal = new Float32Array(NCH), emo = new Float32Array(NCH), beat = new Float32Array(NCH), w = new Float32Array(NCH), done = new Float32Array(NCH).fill(-9), lips = new Float32Array(V.count);
  const mood: Mood = { ...calm }; let to: Mood = { ...calm, ...MOOD.neutral }, emotion: Emotion = 'neutral', age = 9, span = 0.6, time = 0, blinkIn = 1 + rand() * 3, blinkT = 9, blinkLen = 1, again = false, beatIn = 2, beatT = 9, beatLen = 1;
  let gYaw = 0, gPitch = 0, eYaw = 0, ePitch = 0, fYaw = 0, fPitch = 0, fixIn = 0.5, breath = rand() * 6, strain = 0, strainTo = 0, asleep = 0, asleepTo = 0, said: Speech = silence, sayT = 0, talking = false, seal = 0, energy = 0, tick = 0, idle = 0;
  const hint = { nod: 0, turn: 0, tilt: 0 }, eyes = { yawL: 0, yawR: 0, pitch: 0 }, skin = { blush: 0, redEyes: 0, pale: 0, tears: 0, pupil: 1 };
  write(FEEL.neutral, goal); emo.set(goal);

  const think = (dt: number): void => {
    time += dt; age += dt; const sp = sayT < said.length; asleep = near(asleep, asleepTo, 5, dt); strain = near(strain, strainTo, 3, dt); const awake = 1 - asleep, live = Math.min(1, age / 0.8);
    for (const key in mood) { const n = key as keyof Mood; mood[n] = near(mood[n], to[n], n === 'blush' || n === 'red' || n === 'pale' || n === 'tears' ? 0.9 : 2.5, dt); }
    // Feeling. It arrives a little too strong, settles, and then never stands completely still
    const burst = 1 + 0.16 * Math.exp(-Math.max(0, age - span) * 1.6) * smooth(0, span, age);
    for (let c = 0; c < NCH; c++) { const u = clamp((age - START[c] * span) / (SPAN[c] * span + 1e-4)), e = u * u * (3 - 2 * u); emo[c] = from[c] + (goal[c] - from[c]) * e; w[c] = emo[c] * burst * (1 + 0.13 * live * wob(time * (0.55 + (c % 5) * 0.13) + c * 2.1 + ph)); }
    // Beats
    if ((beatIn -= dt) < 0) { beatIn = (2.2 + rand() * 4.5) / (0.6 + 0.4 * mood.dart); beatT = 0; beatLen = 0.5 + rand() * 0.9; beat.fill(0); write(pick(BEATS[emotion]), beat, 0.7 + rand() * 0.5); }
    if (beatT < beatLen) { beatT += dt; const u = clamp(beatT / beatLen), e = smooth(0, 0.3, u) * smooth(1, 0.45, u) * awake; for (let c = 0; c < NCH; c++) if (beat[c] && !(sp && MOUTH[c])) w[c] += beat[c] * e; }
    // Speech
    let stress = 0;
    if (talking && !sp) { said = speech(Array.from({ length: 9 }, () => pick(['banda', 'o', 'selim', 'ti', 'roman', 'we', 'dapo', 'fer', 'umi'])).join(' ') + (rand() < 0.5 ? ',' : '.'), 0, rand); sayT = 0; }
    if (sp) { sayT += dt; stress = said.at(sayT, lips); } else lips.fill(0);
    model.stress = near(model.stress, stress, stress > model.stress ? 22 : 9, dt); const S = model.stress; energy = near(energy, sp ? 1 : 0, sp ? 12 : 6, dt); seal = lips[V.seal];
    const tk = mood.talk * look.talk, open = 1 - seal, lj = (0.8 + 0.4 * S) * tk;
    if (energy > 0.01) for (let c = 0; c < NCH; c++) if (MOUTH[c]) w[c] *= 1 - energy * (MOUTH[c] === 2 ? 0.62 : 0.22);
    const add = (c: number, v: number) => { w[c] += v; }, both = (c: number, v: number) => { w[c] += v; w[c + 1] += v; };
    add(CH.jaw, lips[V.jaw] * lj); add(CH.lowerDown, lips[V.lower] * tk); both(CH.lipUp, lips[V.upper] * tk); both(CH.stretch, lips[V.wide] * tk); add(CH.pucker, lips[V.round]); add(CH.funnel, lips[V.funnel]); add(CH.tuck, lips[V.tuck]);
    if (S > 0.01) { const up = emotion === 'angry' || emotion === 'pain' || emotion === 'suspicious' || emotion === 'cold' ? 0 : 1; both(CH.browIn, S * 0.24 * up * look.brows); both(CH.browOut, S * 0.26 * up * look.brows); both(CH.browLow, S * 0.2 * (1 - up)); both(CH.lidUp, S * 0.16); }
    // Breath, effort
    breath += dt * (1.5 + strain * 4.2 + mood.tremble * 1.6); const inh = Math.max(0, Math.sin(breath)); both(CH.flare, inh * (0.08 + 0.5 * strain + 0.15 * mood.tremble)); if (strain > 0.02) { add(CH.jaw, strain * (0.2 + 0.1 * inh)); add(CH.lowerDown, strain * 0.22); both(CH.browIn, strain * 0.2); both(CH.noseUp, strain * 0.1); }
    if (mood.tremble > 0.05) { const q = mood.tremble * live; add(CH.chinUp, q * 0.09 * Math.sin(time * 41 + ph) * (0.5 + 0.5 * wob(time * 1.3))); both(CH.stretch, q * 0.03 * Math.sin(time * 33)); }
    // Eyes: glances around the face of the other person, sometimes away, and never a perfectly still stare
    if ((fixIn -= dt) < 0) {
      const away = rand() < mood.away + (energy > 0.5 ? 0.08 : 0); fixIn = (away ? 0.35 + rand() * 0.7 : 0.5 + rand() * 1.9) / Math.max(0.35, mood.dart);
      if (away) { const s = rand() < 0.5 ? 1 : -1; fYaw = s * (0.1 + rand() * 0.2); fPitch = emotion === 'sad' || emotion === 'tired' || emotion === 'pain' ? -0.12 - rand() * 0.2 : (rand() - 0.6) * 0.14; } else { const s = Math.floor(rand() * 3); fYaw = (s === 0 ? 0.022 : s === 1 ? -0.022 : 0) + (rand() - 0.5) * 0.012; fPitch = (s === 2 ? -0.036 : 0.006) + (rand() - 0.5) * 0.012; }
    }
    const ty = clamp(gYaw + fYaw * awake, -0.62, 0.62), tp = clamp(gPitch + fPitch * awake, -0.5, 0.4), jump = Math.hypot(ty - eYaw, tp - ePitch); if (jump > 0.26 && blinkT > 0.5 && rand() < 0.6 && awake > 0.5) blinkIn = Math.min(blinkIn, 0.02);
    eYaw = near(eYaw, ty, 30, dt); ePitch = near(ePitch, tp, 30, dt); const dx = wob(time * 1.7 + ph) * 0.0035, dy = wob(time * 1.3 + ph * 2) * 0.003; eyes.yawL = eYaw + dx - 0.024; eyes.yawR = eYaw + dx + 0.024; eyes.pitch = ePitch + dy;
    // Lids ride on the eyeball
    const up = Math.max(0, eyes.pitch), dn = Math.max(0, -eyes.pitch); both(CH.lidUp, up * 1.5); both(CH.browOut, up * 0.35); both(CH.blink, dn * 1.05); both(CH.squint, up * 0.5 - dn * 1.3);
    // Blink: shuts in about 80 ms, opens in about 170 ms
    if ((blinkIn -= dt) < 0) { blinkT = 0; blinkLen = (0.85 + rand() * 0.35) * (emotion === 'tired' ? 1.9 : emotion === 'sad' || emotion === 'relieved' ? 1.35 : 1); blinkIn = again ? 0.34 : Math.max(0.6, -Math.log(1 - rand() * 0.97) * mood.blink * 0.75 + mood.blink * 0.3); again = !again && rand() < 0.12; }
    blinkT += dt; const bt = blinkT / blinkLen, b = Math.max(bt < 0.08 ? smooth(0, 0.08, bt) : bt < 0.11 ? 1 : 1 - Math.pow(clamp((bt - 0.11) / 0.19), 0.7), asleep);
    for (let s = 0; s < 2; s++) { const c = CH.blink + s, op = clamp(w[c] * 0.55, 0, 0.6), v = clamp(lerp(op, 1, b), 0, 1); w[c] = v; w[CH.lidUp + s] *= (1 - b) * awake; w[CH.squint + s] += b * 0.12; w[CH.browLow + s] += b * 0.05 * awake; }
    if (asleep > 0.001) for (let c = 0; c < NCH; c++) if (c !== CH.blink && c !== CH.blink + 1) w[c] *= awake; add(CH.jaw, asleep * 0.07);
    for (let c = 0; c < NCH; c++) w[c] *= side[c]; w[CH.blink] = Math.min(1, w[CH.blink]); w[CH.blink + 1] = Math.min(1, w[CH.blink + 1]);
    // Lips must really meet on m, b and p
    if (seal > 0) { w[CH.jaw] *= open * 0.94 + 0.06; for (const c of [CH.lowerDown, CH.funnel, CH.lipUp, CH.lipUp + 1]) w[c] *= open; w[CH.press] += seal * 0.3; }
    w[CH.jaw] = clamp(w[CH.jaw], -0.01, 1);
    // Head
    const tr = mood.tremble * 0.006 * live, rate = 7; hint.nod = near(hint.nod, (mood.nod + S * 0.075 + 0.012 * energy * wob(time * 3.1 + ph) + 0.01 * wob(time * 0.6 + ph)) * awake, rate, dt) + tr * Math.sin(time * 37); hint.turn = near(hint.turn, (mood.turn * look.lean + energy * 0.035 * wob(time * 1.9 + ph) + 0.015 * wob(time * 0.43)) * awake, rate, dt) + tr * Math.sin(time * 31 + 1); hint.tilt = near(hint.tilt, (mood.tilt * look.lean + energy * 0.03 * wob(time * 1.3 + 4 + ph) + 0.012 * wob(time * 0.37 + 2)) * awake, 5, dt);
    skin.blush = mood.blush; skin.redEyes = mood.red; skin.pale = Math.max(mood.pale, asleep * 0.4); skin.tears = mood.tears; skin.pupil = near(skin.pupil, mood.pupil + 0.04 * wob(time * 0.8), 3, dt);
  };

  const model: FaceModel & { stress: number } = {
    first, last, hint, eyes, stress: 0, skin, anchors: { eyeL: h.put(L.ex, L.ey, L.ez), eyeR: h.put(-L.ex, L.ey, L.ez), tail, top },
    setEmotion(e, seconds) { from.set(emo); goal.fill(0); write(FEEL[e], goal, look.expr); if (e === 'warm' || e === 'relieved') { goal[CH.smile] *= 1 + 0.22 * look.crooked; goal[CH.smile + 1] *= 1 - 0.22 * look.crooked; } emotion = e; to = { ...calm, ...MOOD[e] }; span = Math.max(0.001, seconds * 1.25); age = seconds > 0 ? 0 : 9; beatIn = Math.min(beatIn, 1.5 + seconds); if (seconds <= 0) { emo.set(goal); from.set(goal); Object.assign(mood, to); } else if (e === 'shock' || e === 'afraid') blinkIn = Math.max(blinkIn, 1.4); },
    setTalking(on) { talking = on; if (!on) { said = silence; sayT = 0; } },
    speak(text, seconds) { talking = false; said = speech(text, seconds, rand); sayT = 0; },
    setGaze(yaw, pitch) { gYaw = yaw; gPitch = pitch; }, setAsleep(on) { asleepTo = on ? 1 : 0; }, setStrain(v) { strainTo = v; },
    update(dt, _t, lod, pos, nor) {
      // Far away the face only needs a rough update a few times per second.
      idle += dt; tick++; if (lod === 2 ? idle < 0.12 : lod === 1 && idle < 0.028) return false; think(Math.min(0.12, idle)); idle = 0;
      let change = 0; for (let c = 0; c < NCH; c++) change = Math.max(change, Math.abs(w[c] - done[c])); if (change < (lod === 0 ? 0.0015 : lod === 1 ? 0.01 : 0.06)) return false; done.set(w);
      pos.set(rest, first * 3);
      for (let c = 0; c < NCH; c++) { const v = w[c]; if (v < 0.004 && v > -0.004) continue; const I = chIdx[c], D = chD[c]; for (let j = 0, d = 0; j < I.length; j++, d += 3) { const a = (first + I[j]) * 3; pos[a] += D[d] * v; pos[a + 1] += D[d + 1] * v; pos[a + 2] += D[d + 2] * v; } }
      for (let j = 0, e = 0; j < lidIdx.length; j++, e += 4) { const a = (first + lidIdx[j]) * 3, x = pos[a] - lidEye[e], y = pos[a + 1] - lidEye[e + 1], z = pos[a + 2] - lidEye[e + 2], r2 = x * x + y * y + z * z, r = lidEye[e + 3]; if (r2 < r * r && z > 0) { const s = r / Math.sqrt(r2 || 1); pos[a] = lidEye[e] + x * s; pos[a + 1] = lidEye[e + 1] + y * s; pos[a + 2] = lidEye[e + 2] + z * s; } }
      if (lod === 0 || (lod === 1 && tick % 2 === 0)) { normals(pos, nor, tri, 0, tri.length, first, last); join(nor, twins); }
      return true;
    },
  };
  return model;
};
