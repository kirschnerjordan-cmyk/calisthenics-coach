import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' keeps every path relative, so the same build works on GitHub Pages
// (served from a sub-folder) and inside a Claude artifact.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'calisthenics-coach', emptyOutDir: true },
  test: { environment: 'node' },
} as never);
