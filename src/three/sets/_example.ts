// A small example set that uses every part of the kit. Copy ideas from here. Not used in the game.
import { defineSet, type SetBuilder } from '../kit';

function lamp(b: SetBuilder, x: number, z: number): void {
  b.box(x, 3.5, z, 1.4, 0.06, 0.18, '#dfe6ea', { glow: 0.8, finish: 'satin', solid: false });
  b.light({ at: [x - 0.7, 3.45, z], to: [x + 0.7, 3.45, z], color: '#cfe0ff', power: 7, range: 8, halo: 1.6 });
}
export default defineSet({
  id: '_example', surface: 'tile',
  moods: {
    night: { ch: { main: 1, accent: 1 }, fx: { main: 'flicker' }, ambient: ['#5c7391', '#1d1a18', 0.16], fog: ['#0d1218', 8, 60], exposure: 1.1, dust: 0.6, key: 0.7, sky: { top: '#02040a', mid: '#0a1424', horizon: '#1c2a3c', stars: 1 } },
    dusk: { ch: { main: 0.5, sun: [1, '#ffb070'] }, ambient: ['#8a8fa0', '#3a2d22', 0.3], fog: ['#6b5240', 10, 80], exposure: 1.05, dust: 1, key: 0.4, sky: { top: '#36507a', mid: '#c98a5a', horizon: '#ffd9a0', glow: { dir: [0.3, 0.12, -1], color: '#fff1d0', size: 0.06, power: 1.6 } } },
  },
  build(b) {
    b.far = 160; b.probe(0, 1.8, 0); b.walk(-7, -4.5, 7, 4.5);
    b.box(0, -0.2, 0, 16, 0.2, 10, '#5d656c', { grain: 'tile', finish: 'gloss', solid: false, skip: 'b' });
    b.box(0, 3.6, 0, 16, 0.2, 10, '#2b3036', { grain: 'panel', occlude: true });
    b.box(-8, 0, 0, 0.3, 3.6, 10, '#767d84', { grain: 'plaster', solid: true }); b.box(8, 0, 0, 0.3, 3.6, 10, '#767d84', { grain: 'plaster', solid: true });
    for (let i = -7; i <= 7; i += 3.5) b.box(i, 0, -5, 0.25, 3.6, 0.25, '#22272c', { finish: 'metal', solid: true });
    for (let i = -5.25; i <= 5.25; i += 3.5) b.glass(i, 0.1, -5, 3.2, 3.4, 0.05);
    lamp(b, -4, 1); lamp(b, 0, 1); lamp(b, 4, 1);
    for (let i = 0; i < 4; i++) b.at(-3 + i * 0.7, 0, 1.2, 0, () => { b.box(0, 0.4, 0, 0.6, 0.08, 0.55, '#2d4a63', { grain: 'leather', bevel: 0.03, solid: false }); b.box(0, 0.5, 0.26, 0.6, 0.5, 0.08, '#2d4a63', { grain: 'leather', bevel: 0.03, solid: false, rotX: 0.15 }); b.cyl(0, 0, 0, 0.03, 0.4, '#888', { finish: 'chrome', solid: false }); });
    b.wall(-3.4, 0.9, -0.6, 1.6);
    b.sign('GATE 14', 3.5, 3, -4.8, 2.4, 0.55, { bg: '#e8b04a', fg: '#15181c', glow: 0.5 });
    b.paint(2, 0.011, 2, 1.6, 1.2, (c, w, h) => { c.fillStyle = 'rgba(20,14,10,.55)'; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.45, h * 0.35, 0.3, 0, 7); c.fill(); }, { rotX: -Math.PI / 2 });
    b.screen(-5, 2.2, 4.8, 1.8, 1.0, (c, w, h, t) => { c.fillStyle = '#0c2238'; c.fillRect(0, 0, w, h); c.fillStyle = '#d33'; c.fillRect(0, h * 0.75, w, h * 0.16); c.fillStyle = '#fff'; c.font = `700 ${h * 0.12}px sans-serif`; c.fillText('BREAKING NEWS', w * 0.04 + Math.sin(t) * 4, h * 0.87); }, { rotY: Math.PI });
    b.light({ at: [-5, 2.2, 4.3], color: '#5f8fd0', power: 2.5, range: 5, ch: 'accent' });
    b.sun([-0.35, -0.42, 1], '#ffc890', 3); b.shaft([4, 3.4, -5], [2.4, 0, 1], 2.6, 0.5, '#ffd9a8', 0.2, 'sun');
    b.key([3, 3.4, 3.5], [-1, 0.8, 0], '#ffe6c4', 1, 0.7);
    const door = b.mover(() => { b.box(0.5, 0, 0, 1, 2.2, 0.06, '#7a3b2e', { finish: 'satin', bevel: 0.01 }); b.sign('STAFF', 0.5, 1.6, 0.04, 0.5, 0.2, {}); }, [5, 0, 4.7]); door.rotation.y = 0; b.each((_d, t) => { door.rotation.y = -0.6 - Math.sin(t * 0.7) * 0.4 + Math.PI; });
    b.mark('center', [0, 0, 0], [0, 3]); b.mark('seat_a', [-2.3, 0, 1.2], [-2.3, -3], 0.48); b.view('wide', [6.5, 1.9, 4], [-2, 1.2, -2], 50); b.view('windows', [0, 1.5, 3.5], [0.5, 1.6, -5], 55); b.spot('tv', [-5, 2.2, 4.8], [-5, 3.2]);
  },
});
