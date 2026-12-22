import { defineConfig } from 'vitest/config';

export default defineConfig({
  // JSX dos componentes com o runtime automático (como no Vite do app).
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
    clearMocks: true,
  },
});
