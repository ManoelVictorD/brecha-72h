import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serve o site em /brecha-72h/
  base: '/brecha-72h/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
