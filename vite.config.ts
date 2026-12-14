import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages serve o site em /brecha-72h/
  base: '/brecha-72h/',
  build: {
    outDir: 'dist',
    // A7 (auditoria 14/12/2026): sem sourcemap em produção — o mapa
    // completo no Pages aumenta a superfície de leitura automatizada
    // sem benefício ao jogador (o código-fonte já é público no repo).
    sourcemap: false,
  },
});
