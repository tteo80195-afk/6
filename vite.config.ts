import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// base './' – sukompiliuotas puslapis veikia iš bet kurio aplanko ar statinio serverio.
export default defineConfig({
  base: './',
  plugins: [preact()],
  build: { target: 'es2022', chunkSizeWarningLimit: 400 },
  worker: { format: 'es' },
});
