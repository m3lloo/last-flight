// Temporary test stand for the aircraft. Deleted when the sky set is finished.
import { defineSet } from '../kit';
import { buildPlane } from '../props/plane';
const p = new URLSearchParams(location.search);
export default defineSet({
  id: '_plane', surface: 'concrete',
  moods: { day: { ch: { main: 1, accent: 1, sun: 1 }, ambient: ['#9fb2c8', '#57544c', 0.5], fog: ['#9aa6b0', 60, 260], exposure: 1, sky: { top: '#4a6a92', mid: '#8fa9bf', horizon: '#c9cfd0' } }, night: { ch: { main: 1, accent: 1, sun: 0.12 }, ambient: ['#5c7391', '#1d1a18', 0.12], fog: ['#0d1218', 40, 260], exposure: 1.1, sky: { top: '#02040a', mid: '#0a1424', horizon: '#1c2a3c', stars: 1 } } },
  build(b) { b.far = 300; b.probe(0, 6, 22); b.sun([-0.5, -0.7, -0.35], '#fff0d8', 1.5); b.box(0, -0.2, 0, 90, 0.2, 90, '#4a4d4f', { grain: 'asphalt', solid: false }); buildPlane(b, { door: !!p.get('door'), lights: !!p.get('lights'), gear: !p.get('air'), engineDamage: !!p.get('bad'), snow: !!p.get('snow') }); },
});
