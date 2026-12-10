import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/**
 * Build dedicado ao content script.
 *
 * Content scripts do Manifest V3 não são módulos ES: o arquivo injetado não pode
 * conter `import`. Este build gera um único arquivo autossuficiente
 * (inlineDynamicImports) em dist/content/outlook-content.js, sem tocar no resto
 * do dist (emptyOutDir: false).
 */
const root = process.cwd();

export default defineConfig({
  resolve: {
    alias: { '@': resolve(root, 'src') },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    modulePreload: { polyfill: false },
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        'content/outlook-content': resolve(root, 'src/content/outlook-content.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'assets/content-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
        inlineDynamicImports: true,
        format: 'iife',
      },
    },
  },
});
