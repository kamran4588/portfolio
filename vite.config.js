import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { copyFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import loader from './src/loader/plugin.js'

// Pages the site's own router handles (see src/App.jsx). Add new ones here too.
const PAGES = ['about', 'playground']

// Reloading /about or /playground on a static host used to give a 404, because there is no real
// file at that address — only index.html. After each build this copies index.html to
// about/index.html, playground/index.html and 404.html, so every host can open those pages
// directly (GitHub Pages, Netlify, Vercel, Cloudflare, any plain static server).
const pageEntries = () => {
  let outDir = 'dist'
  return {
    name: 'page-entries',
    apply: 'build',
    configResolved(c) { outDir = resolve(c.root, c.build.outDir) },
    closeBundle() {
      const index = resolve(outDir, 'index.html')
      for (const p of PAGES) {
        mkdirSync(resolve(outDir, p), { recursive: true })
        copyFileSync(index, resolve(outDir, p, 'index.html'))
      }
      copyFileSync(index, resolve(outDir, '404.html'))   // any other unknown address → the app (home)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), loader(), pageEntries()],
  appType: 'spa',   // dev / preview server: any page address serves the app (so reload works locally)
})
