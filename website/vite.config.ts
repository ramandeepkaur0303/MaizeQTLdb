import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { cpSync } from 'node:fs'

// public/ is copied here instead of by Vite, because data/qtl.csv is served packed (scripts/pack_qtl.mjs)
let outDir = 'dist'
const copyPublic: Plugin = {
  name: 'copy-public',
  apply: 'build',
  configResolved(c) { outDir = c.build.outDir },
  closeBundle() { cpSync('public', outDir, { recursive: true, filter: (f) => !f.endsWith('data/qtl.csv') }) },
}

// For GitHub Pages project sites, set base to '/<repo-name>/'.
// Override at build time with: VITE_BASE=/your-repo/ npm run build
export default defineConfig({
  plugins: [react(), copyPublic],
  build: { copyPublicDir: false },
  base: process.env.VITE_BASE ?? '/',
  // Cache-busting tag for public/data fetches (src/lib/dataUrl.ts): the commit
  // on CI, the build time locally.
  define: {
    __DATA_VERSION__: JSON.stringify((process.env.GITHUB_SHA ?? Date.now().toString(36)).slice(0, 10)),
  },
})
