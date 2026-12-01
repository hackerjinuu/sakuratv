import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Unit/component tests (npm test). Next.js itself is not involved here:
// next/image and next/dynamic are replaced with simple stand-ins in tests/setup.js.
export default defineConfig({
  plugins: [react({ include: /\.(js|jsx)$/ })],
  // Pages and components keep JSX in .js files too.
  esbuild: { loader: 'jsx', include: /\.(js|jsx)$/, exclude: [] },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
  },
});
