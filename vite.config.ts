import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser only runs this site's own code and only talks to its own database, even if something hostile got into the page.
const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:", "media-src blob:", "font-src 'self'",
  "connect-src 'self' https://bucbkcqgsazuvujamvga.supabase.co", "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');

/** Adds the security policy to the built page and ships the license texts of everything bundled into the app. */
const publish = {
  name: 'flexiq-publish',
  apply: 'build' as const,
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' as const },
    { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' as const },
  ],
  generateBundle(this: { emitFile: (f: { type: 'asset'; fileName: string; source: string }) => void }) {
    const source = ['@fontsource-variable/archivo', 'react', 'react-dom', 'scheduler']
      .map(p => `${'='.repeat(70)}\n${p}\n${'='.repeat(70)}\n\n${readFileSync(`node_modules/${p}/LICENSE`, 'utf8').trim()}\n`).join('\n\n');
    const fig = `${'='.repeat(70)}\nthree.js 0.160 (exercise figures)\n${'='.repeat(70)}\n\n${readFileSync('public/fig/three-LICENSE.txt', 'utf8').trim()}\n\n\n${readFileSync('public/fig/BODY-LICENSE.txt', 'utf8').trim()}\n`;
    const list = `${'='.repeat(70)}\nFree Exercise DB (exercise names, muscle and equipment only; its instructions and photos are not used)\nhttps://github.com/yuhonas/free-exercise-db\n${'='.repeat(70)}\n\nReleased into the public domain under The Unlicense.\n`;
    this.emitFile({ type: 'asset', fileName: 'third-party-licenses.txt', source: `${source}\n\n${fig}\n\n${list}` });
  },
};

// base './' keeps every path relative, so the same build works on GitHub Pages
// (served from a sub-folder) and inside a Claude artifact.
export default defineConfig({
  base: './',
  plugins: [react(), publish],
  build: { outDir: 'calisthenics-coach', emptyOutDir: true },
  test: { environment: 'node' },
} as never);
