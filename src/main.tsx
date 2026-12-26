import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import { applySettings, game, getUI } from './game/store';
import { stage } from './three/stage';

stage.mount(document.getElementById('stage')!);
applySettings();
// Lets the automatic player in tools/play.mjs drive the game.
if (new URLSearchParams(location.search).has('bot')) Object.assign(window, { __lf: { game, getUI, stage } });
createRoot(document.getElementById('root')!).render(<App />);
