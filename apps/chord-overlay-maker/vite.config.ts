/// <reference types='vitest' />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import wasm from 'vite-plugin-wasm';
import topLevelAwait from 'vite-plugin-top-level-await';
import { viteCommonjs } from '@originjs/vite-plugin-commonjs';

export default defineConfig(() => ({
  root: __dirname,
  cacheDir: '../../node_modules/.vite/apps/chord-overlay-maker',
  server: {
    port: 4200,
    host: 'localhost',
    // Configure MIME type for WASM files
    headers: {
      'Cross-Origin-Embedder-Policy': 'credentialless',
      'Cross-Origin-Opener-Policy': 'same-origin'
    }
  },
  preview: {
    port: 4300,
    host: 'localhost',
  },
  plugins: [
    react(), 
    nxViteTsPaths(), 
    wasm(), 
    topLevelAwait(),
    viteCommonjs()
  ],
  assetsInclude: ['**/*.wasm'],
  // Enable worker support for chord detection with WASM
  worker: {
    format: 'es' as const,
    plugins: () => [
      wasm(), 
      topLevelAwait(),
      // Required for kissfft-wasm in workers
      viteCommonjs()
    ],
    rollupOptions: {
      external: [],
      output: {
        // Ensure external dependencies are bundled for workers
        inlineDynamicImports: false,
      }
    }
  },
  // Vite optimization configuration
  optimizeDeps: {
    exclude: ['kissfft-wasm'], // Prevent esbuild from pre-bundling WASM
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
      // Let Vite handle WASM files automatically
    },
    // Copy WASM files from node_modules
    copyPublicDir: true,
    // Ensure WASM files are treated as assets
    assetsInlineLimit: 0,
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
