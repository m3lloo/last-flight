import { AMBIENCES, MUSIC, SFX, type AmbienceId, type MusicId } from '../story/catalog';
import { Bank } from './bank';
import { biquad, loudness } from './dsp';
import { Engine } from './engine';
import { DEFS } from './render';
const w = window as any; w.__ready = false;
const q = new URLSearchParams(location.search), out = document.getElementById('o')!;
export async function run(sec: number, setup: (e: Engine) => void, script?: (e: Engine, t: number) => void, vols = { master: 0.8, music: 0.7, sfx: 0.9, ambience: 0.8 }) {
  const ctx = new OfflineAudioContext(2, Math.round(sec * 44100), 44100), bank = new Bank(200e6), e = new Engine(ctx, bank); const idle = async () => { while (!bank.idle) await new Promise((r) => setTimeout(r, 4)); await 0; await 0; };
  e.setVolumes(vols, 0.01); setup(e); await idle(); const step = Math.ceil(0.12 * 44100 / 128) * 128 / 44100;
  for (let t = step; t < sec - 0.05; t += step) void ctx.suspend(t).then(async () => { try { script?.(e, t); await idle(); e.tick(); await idle(); } catch (x) { console.error(String((x as Error).stack)); } void ctx.resume(); });
  e.tick(); await idle(); const a = performance.now(), b = await ctx.startRendering(); return { b, ms: performance.now() - a };
}
function fftMag(x: Float32Array, at: number, n: number): Float32Array { const re = new Float32Array(n), im = new Float32Array(n); for (let i = 0; i < n; i++) re[i] = (x[at + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)); for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } } for (let l = 2; l <= n; l <<= 1) { const h = l >> 1; for (let k = 0; k < h; k++) { const c = Math.cos((-2 * Math.PI * k) / l), s = Math.sin((-2 * Math.PI * k) / l); for (let i = k; i < n; i += l) { const xr = re[i + h] * c - im[i + h] * s, xi = re[i + h] * s + im[i + h] * c; re[i + h] = re[i] - xr; im[i + h] = im[i] - xi; re[i] += xr; im[i] += xi; } } } const m = new Float32Array(n / 2); for (let i = 0; i < n / 2; i++) m[i] = Math.hypot(re[i], im[i]) / n * 4; return m; }
export function stats(name: string, chs: Float32Array[], sr: number, extra = '') {
  let pk = 0, bad = 0, jump = 0, jt = 0; for (const c of chs) for (let i = 1; i < c.length; i++) { const a = Math.abs(c[i]); if (!(a < 4)) bad++; if (a > pk) pk = a; const d = Math.abs(c[i] - c[i - 1]); if (d > jump) { jump = d; jt = i / sr; } }
  const l = loudness(chs, sr), sum = chs[0].map((v, i) => (v + (chs[1]?.[i] ?? v)) / 2), band = (lo: number, hi: number) => { const x = biquad(biquad(sum.slice(), sr, 'hp', lo), sr, 'lp', hi); let e = 0; for (const v of x) e += v * v; return (10 * Math.log10(e / x.length + 1e-12)).toFixed(0); };
  let ll = 0, rr = 0, lr = 0; if (chs[1]) for (let i = 0; i < chs[0].length; i += 3) { ll += chs[0][i] ** 2; rr += chs[1][i] ** 2; lr += chs[0][i] * chs[1][i]; }
  let hole = 0, h = 0; for (let i = 0; i < sum.length; i += 2205) { let e = 0; for (let j = 0; j < 2205; j++) e = Math.max(e, Math.abs(sum[i + j] ?? 0)); if (e < 0.0004) h += 0.05; else { hole = Math.max(hole, h); h = 0; } } hole = Math.max(hole, h);
  return `${name.padEnd(16)} avg ${l.avg.toFixed(1)} max ${l.max.toFixed(1)} peak ${pk.toFixed(2)} bad ${bad} jump ${jump.toFixed(2)}@${jt.toFixed(1)} quiet ${hole.toFixed(1)}s corr ${(lr / Math.sqrt(ll * rr + 1e-12)).toFixed(2)} bal ${(10 * Math.log10((ll + 1e-12) / (rr + 1e-12))).toFixed(1)} | sub<80 ${band(20, 80)} low ${band(80, 250)} mid ${band(250, 1000)} hi ${band(1000, 4000)} air ${band(4000, 14000)} ${extra}`;
}
export function draw(name: string, chs: Float32Array[], sr: number, W = 1260, H = 150) {
  const c = document.createElement('canvas'); c.width = W; c.height = H + 34; c.style.display = 'block'; out.append(c); const g = c.getContext('2d')!, x = chs[0].map((v, i) => (v + (chs[1]?.[i] ?? v)) / 2), n = 4096, img = g.createImageData(W, H);
  for (let px = 0; px < W; px++) { const at = Math.floor((px / W) * x.length) - n / 2, m = fftMag(x, at, n); for (let py = 0; py < H; py++) { const f = 32 * (14000 / 32) ** (1 - py / H), k = (f / sr) * n, v = k < 2 ? m[Math.round(k)] : Math.max(m[Math.floor(k)], m[Math.ceil(k)]), d = Math.max(0, Math.min(1, (20 * Math.log10(v + 1e-7) + 84) / 66)), i = (py * W + px) * 4; img.data[i] = 255 * Math.min(1, d * 1.8); img.data[i + 1] = 255 * Math.max(0, d * 1.7 - 0.55); img.data[i + 2] = 255 * Math.max(0, d < 0.5 ? d * 0.9 : d * 2 - 1); img.data[i + 3] = 255; } }
  g.putImageData(img, 0, 0); g.fillStyle = '#4cf'; for (let px = 0; px < W; px++) { let m = 0; const a = Math.floor((px / W) * x.length), b = Math.floor(((px + 1) / W) * x.length); for (let i = a; i < b; i++) m = Math.max(m, Math.abs(x[i])); g.fillRect(px, H + 17 - m * 17, 1, m * 34); }
  g.fillStyle = '#fff'; g.fillText(`${name}  ${(x.length / sr).toFixed(1)}s`, 4, 12);
}
const chans = (b: AudioBuffer) => Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
w.T = { run, stats, draw, chans, Bank, Engine, DEFS };
async function main() {
  const lines: string[] = [], sec = Number(q.get('s') ?? 40), list = (k: string, all: readonly string[]) => q.has(k) ? (q.get(k) === 'all' ? all.filter((x) => x !== 'none') : q.get(k)!.split(',')) : [];
  for (const id of list('m', MUSIC)) { const { b, ms } = await run(sec, (e) => { e.music.set(id as MusicId); if (q.has('t')) e.tension(Number(q.get('t'))); }); const c = chans(b); lines.push(stats(id, c, b.sampleRate, `cpu ${(ms / sec / 10).toFixed(1)}%`)); if (!q.has('nodraw')) draw(id, c, b.sampleRate); }
  for (const id of list('a', AMBIENCES)) { const { b, ms } = await run(sec, (e) => e.ambience(id as AmbienceId, 1)); const c = chans(b); lines.push(stats(id, c, b.sampleRate, `cpu ${(ms / sec / 10).toFixed(1)}%`)); if (!q.has('nodraw')) draw(id, c, b.sampleRate, 1260, 90); }
  const S = list('x', SFX); if (S.length) { const bank = new Bank(400e6); for (const id of S) { const { b } = await run(Math.min(15, DEFS[id].dur + 1.5), (e) => { void e.bank; }, ((done) => (e: Engine) => { if (!done) { done = true; for (let i = 0; i < 1; i++) e.sfx(id); } })(false)); const c = chans(b); lines.push(stats(id, c, b.sampleRate)); if (!q.has('nodraw')) draw(id, c, b.sampleRate, 1260, 60); } void bank; }
  w.__out = lines.join('\n'); w.__ready = true;
}
main().catch((e) => { w.__out = String(e.stack); w.__ready = true; });
