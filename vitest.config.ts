import { defineConfig } from 'vitest/config';

// Elevação onda 6 (16/12/2026): coverage com threshold ratchet.
// Medido statements/branches/functions/lines 96,0/89,3/96,9/97,7 em src/engine/**;
// thresholds logo abaixo do medido, meta >=90/85 em subida registrada.
export default defineConfig({
  test: {
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary'],
      include: ['src/engine/**'],
      exclude: ['**/*.test.*', '**/__tests__/**'],
      thresholds: { statements: 93, branches: 86, functions: 93, lines: 94 },
    },
  },
});
