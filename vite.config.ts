import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build is one self-contained HTML file, so the game opens with a double-click and needs no server.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  assetsInclude: ['**/*.bin'],
  server: { port: 5299, strictPort: true, hmr: false, watch: { ignored: ['**/PROGRESS.md', '**/tools/**', '**/shots/**'] } },
  build: { target: 'es2022', assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 20_000 },
});
