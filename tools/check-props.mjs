// Does anything go through a hand, a face or a body? Measures every person with every thing they can hold.
// node tools/check-props.mjs  (dev server on 5299). Fails when something is more than LIMIT mm inside, or floats away from the hand.
import { chromium } from 'playwright-core';
const LIMIT = 7, FLOAT = 12, b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--mute-audio'] }), p = await b.newPage(); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await p.goto('http://localhost:5299/face-dev.html?mode=one'); await p.waitForTimeout(600);
const rows = await p.evaluate(async () => {
  const T = await import('/node_modules/.vite/deps/three.js'), H = await import('/src/three/human.ts'), D = await import('/src/three/human/body.ts'), C = await import('/src/story/catalog.ts'), BN = await import('/src/three/human/bones.ts'), out = [], { DX, DY, PROP, NBP } = D, { B, BONES } = BN;
  const R = [[-DX, DY, 0], [-DY, -DX, 0], [0, 0, 1]], L = [[DX, DY, 0], [DY, -DX, 0], [0, 0, 1]], I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], CASES = [['phone', 'phone', R, false], ['phone', 'phone', R, true], ['radio', 'radio', R, false], ['write', 'pad', L, false], ['carry', 'box', I, false]];
  for (const id of Object.keys(C.NAMES)) for (const [pose, prop, ax, ear] of CASES) {
    const h = H.createHuman(id, 'medium'); h.setPose(pose, 0); if (ear) h.setTalking(true); h.setEmotion('neutral', 0); h.update(0.5, 1); for (let i = 0; i < 12; i++) h.update(0.1, 1.1 + i * 0.1);
    const g = h.root.children[0].geometry, P = g.getAttribute('position').array, si = g.getAttribute('skinIndex').array, sw = g.getAttribute('skinWeight').array, M = h.motion.mat, pb = PROP[prop], n = P.length / 3, body = []; for (let i = 0; i < n && body.length < 96; i++) if (si[i * 4] === pb && sw[i * 4]) body.push(i);
    const c = [0, 1, 2].map((a) => { let lo = 9, hi = -9; for (const i of body) { const d = P[i * 3] * ax[a][0] + P[i * 3 + 1] * ax[a][1] + P[i * 3 + 2] * ax[a][2]; lo = Math.min(lo, d); hi = Math.max(hi, d); } return [(lo + hi) / 2, (hi - lo) / 2]; });
    const inv = new T.Matrix4().fromArray(M, pb * 16).invert(), v = new T.Vector3(); let deep = 0, bone = '', near = 9, count = 0;
    for (let i = 0; i < n; i++) { if (si[i * 4] >= BONES.length && sw[i * 4]) continue; let x = 0, y = 0, z = 0, w = 0; for (let k = 0; k < 4; k++) { const q = sw[i * 4 + k] / 255; if (!q) continue; const o = si[i * 4 + k] * 16; x += q * (M[o] * P[i * 3] + M[o + 4] * P[i * 3 + 1] + M[o + 8] * P[i * 3 + 2] + M[o + 12]); y += q * (M[o + 1] * P[i * 3] + M[o + 5] * P[i * 3 + 1] + M[o + 9] * P[i * 3 + 2] + M[o + 13]); z += q * (M[o + 2] * P[i * 3] + M[o + 6] * P[i * 3 + 1] + M[o + 10] * P[i * 3 + 2] + M[o + 14]); w += q; } if (!w) continue;
      v.set(x, y, z).applyMatrix4(inv); const d = ax.map((a, k) => c[k][1] - Math.abs(v.x * a[0] + v.y * a[1] + v.z * a[2] - c[k][0])), m = Math.min(...d); let name = BONES[si[i * 4]]; if (m > 0.003) count++; if (m > deep) { deep = m; bone = name; } if (/hand|f\d|thA/.test(name)) near = Math.min(near, Math.hypot(...d.map((q) => Math.max(0, -q)))); }
    out.push({ id, what: pose + (ear ? ' (ear)' : ''), deep: Math.round(deep * 1000), bone, near: Math.round(near * 1000), count }); h.dispose();
  }
  return out;
});
await b.close(); const bad = rows.filter((r) => r.deep > LIMIT || r.near > FLOAT), by = {}; for (const r of rows) { const o = (by[r.what] ??= { people: 0, bad: 0, worst: 0, who: '', bone: '' }); o.people++; if (bad.includes(r)) o.bad++; if (r.deep > o.worst) Object.assign(o, { worst: r.deep, who: r.id, bone: r.bone }); }
console.table(by); for (const r of bad.slice(0, 30)) console.log(`  X ${r.id} ${r.what}: ${r.deep} mm inside (${r.bone}, ${r.count} points), hand ${r.near} mm away`); console.log(bad.length ? `${bad.length} problems` : 'ok: nothing goes through anything'); process.exit(bad.length ? 1 : 0);
