
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: true,

    // Only run unit tests inside src
    include: ['src/**/*.{test,spec}.{js,jsx}'],

    // Never run Playwright tests through Vitest
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],

    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/test/**'],
    },
  },
});
