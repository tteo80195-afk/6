import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

// Kūrimo serveris ir testai. Galutinį dist/ gamina tools/build.mjs (8 atskiri puslapiai).
export default defineConfig({ base: './', plugins: [preact()], test: { include: ['tests/**/*.test.ts'] } });
