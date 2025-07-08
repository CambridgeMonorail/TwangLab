/// <reference types='vitest' />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import wasm from 'vite-plugin-wasm';

export default defineConfig(() => ({
  root: __dirname,
  cacheDir: '../../node_modules/.vite/apps/chord-overlay-maker',
  server: {
    port: 4200,
    host: 'localhost',
  },
  preview: {
    port: 4300,
    host: 'localhost',
  },
  plugins: [react(), nxViteTsPaths(), wasm()],
  assetsInclude: ['**/*.wasm'],
  // Enable worker support for chord detection
  worker: {
    format: 'es',
    plugins: () => [nxViteTsPaths()],
  },
  // Vite optimization configuration
  optimizeDeps: {
    // No exclusions needed for chord detection (using custom implementation)
  },
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    target: 'esnext', // Support modern features including top-level await
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    rollupOptions: {
      // No external modules needed for chord detection
    },
  },
  test: {
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    setupFiles: ['./src/setup-tests.ts'],
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
}));
