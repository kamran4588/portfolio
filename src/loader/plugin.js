import * as vite from 'vite'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { resolve } from 'node:path'

/* =========================================================
   Puts the loader (loader.js + loader.css) inside index.html, so it shows
   with the first bytes of any page. In the build it also gets the list of
   the site's files with their download sizes, so the count can be real,
   and the small main stylesheet goes inline too (as a separate file it
   would keep the screen white until it arrives).
   ========================================================= */
const FONT = 'fonts/Geist-Variable.woff2'
const DESIGNS = { professional: 'src/professional.jsx', creative: 'src/creative/index.jsx' }

export default function loaderPlugin() {
  let cfg
  const file = (name) => resolve(cfg.root, 'src/loader', name)
  const kb = (bytes) => Math.max(1, Math.round(bytes / 1024))

  // the files each design needs, with their size on the wire
  const listFiles = (bundle) => {
    const chunks = Object.values(bundle).filter((c) => c.type === 'chunk')
    const size = (name) => kb(gzipSync(bundle[name].code ?? bundle[name].source).length)
    const collect = (chunk, skip = new Set(), out = new Set()) => {
      if (!chunk || out.has(chunk.fileName) || skip.has(chunk.fileName)) return out
      out.add(chunk.fileName)
      for (const css of chunk.viteMetadata?.importedCss ?? []) if (!skip.has(css)) out.add(css)
      for (const name of chunk.imports) collect(bundle[name], skip, out)
      return out
    }
    const entry = collect(chunks.find((c) => c.isEntry))
    const row = (name) => [cfg.base + name, size(name)]
    const files = { base: [...entry].filter((n) => !n.endsWith('.css')).map(row) }
    const font = resolve(cfg.publicDir, FONT)
    if (existsSync(font)) files.base.push([cfg.base + FONT, kb(statSync(font).size)])
    for (const [id, src] of Object.entries(DESIGNS)) {
      const chunk = chunks.find((c) => c.facadeModuleId?.replace(/\\/g, '/').endsWith(src))
      files[id] = [...collect(chunk, entry)].map(row)
    }
    return files
  }

  return {
    name: 'portfolio-loader',
    configResolved(c) { cfg = c },
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const site = readFileSync(resolve(cfg.root, 'src/content/site.js'), 'utf8')
        const first = site.match(/\bdesign:\s*\{\s*default:\s*"(\w+)"/)?.[1] ?? 'professional'
        const digits = `data:font/woff2;base64,${readFileSync(file('digits.woff2')).toString('base64')}`
        const css = readFileSync(file('loader.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace('__DIGITS__', digits)
        let js = readFileSync(file('loader.js'), 'utf8')
          .replace('__FILES__', () => (bundle ? JSON.stringify(listFiles(bundle)) : 'null'))
          .replace('__FIRST__', () => JSON.stringify(first))
        if (bundle) {
          js = vite.minifySync?.('loader.js', js).code || js
          html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>\s*/g, (tag, href) => {
            const asset = Object.values(bundle).find((a) => a.type === 'asset' && href.endsWith(a.fileName))
            return asset ? `<style>${String(asset.source).replace(/url\((["']?)\.\.\//g, 'url($1./').trim()}</style>\n    ` : tag
          })
        }
        return {
          html,
          tags: [
            { tag: 'style', children: css, injectTo: 'head' },
            { tag: 'script', children: js, injectTo: 'body-prepend' },
          ],
        }
      },
    },
    // while working on the loader itself: reload the page on every save
    handleHotUpdate({ file: changed, server }) {
      if (!/\/src\/loader\/loader\.(js|css)$/.test(changed.replace(/\\/g, '/'))) return
      server.ws.send({ type: 'full-reload' })
      return []
    },
  }
}
