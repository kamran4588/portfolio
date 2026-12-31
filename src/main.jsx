import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import './styles/fonts.css'                      // shared by both designs, so text never reloads its font
import './components/DesignSwitch/DesignSwitch.css'   // here, not in the component: both designs use it
import DesignSwitch from './components/DesignSwitch/DesignSwitch'
import { startDesign, rememberDesign, registerDesigns } from './lib/design'
import { loader } from './lib/loader'

/* =========================================================
   TWO DESIGNS, ONE SITE
   Each design is a complete app with its own styles. Only the one
   being looked at is downloaded; the other is fetched when the pointer
   reaches the switch. Their styles would clash, so the hidden design's
   are switched off.
   ========================================================= */
const LOAD = {
  professional: () => import('./professional.jsx'),
  creative: () => import('./creative/index.jsx'),
}
const root = createRoot(document.getElementById('root'))
const apps = {}, styles = {}, loading = {}
let current = null

const isSheet = (el) => el.matches?.('style, link[rel="stylesheet"]')
const styleTags = () => [...document.head.children].filter(isSheet)
const addSheet = (href) => new Promise((done, fail) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href, onload: done, onerror: fail })
  document.head.append(link)
})

const retry = {}                                 // stylesheets to fetch again after a failed load
async function fetchDesign(id) {
  const before = new Set(styleTags())
  const added = () => styleTags().filter((el) => !before.has(el))
  // styles that arrive while another design is showing start switched off, so they can't touch it
  const quiet = new MutationObserver((list) => {
    for (const m of list) for (const el of m.addedNodes) if (isSheet(el)) el.media = 'not all'
  })
  if (current) quiet.observe(document.head, { childList: true })
  try {
    await Promise.all((retry[id] || []).map(addSheet))
    const mod = await LOAD[id]()
    styles[id] = added()
    apps[id] = mod.default
  } catch (err) {
    // connection dropped halfway. The browser won't ask for these files again by itself,
    // so take out what did arrive and keep the addresses for the next try
    const links = added().filter((el) => el.tagName === 'LINK')
    retry[id] = [...new Set([...(retry[id] || []), ...links.map((el) => el.href)])]
    links.forEach((el) => el.remove())
    throw err
  } finally {
    quiet.disconnect()
  }
}
const load = (id) => {
  if (apps[id]) return Promise.resolve()
  loading[id] ||= fetchDesign(id).finally(() => { delete loading[id] })
  return loading[id]
}

function show(id) {
  for (const k in styles) for (const el of styles[k]) el.media = k === id ? 'all' : 'not all'
  const App = apps[id]
  // a new key starts the design from the beginning, so its own 0 → 100 loader plays every time
  flushSync(() => root.render(<StrictMode><App key={id} /></StrictMode>))
  loader.rendered()                                // the page is in place: the loader now counts its pictures
  current = id
}

// the page on screen dissolves into the other design's loader. If that design's files still have to come over a
// slow connection, its loader shows up first and counts them
async function change(id) {
  const back = current
  try {
    const files = load(id)
    const slow = !apps[id] && await Promise.race([files.then(() => false), new Promise((r) => setTimeout(r, 250, true))])
    if (slow) loader.start(id, { code: true, over: true })
    await files
    if (slow) { show(id); rememberDesign(id); return true }
    const swap = () => { loader.start(id); show(id); window.scrollTo({ top: 0, behavior: 'instant' }) }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (document.startViewTransition && !still) {
      const t = document.startViewTransition(swap)
      t.ready.catch(() => {})                      // skipped (e.g. tab in the background): the swap itself still happens
      await t.updateCallbackDone
      await t.finished
    } else swap()
    rememberDesign(id)
    return true
  } catch (err) {
    console.error('[design] could not load', id, err)
    loader.cancel()
    loader.use(back)
    return false                                   // e.g. offline: stay on the design that works
  }
}

const first = startDesign()
const holder = document.body.appendChild(document.createElement('div'))
registerDesigns(change, (id) => load(id).catch(() => {}))
createRoot(holder).render(<DesignSwitch />)
load(first).then(() => show(first), (err) => { console.error(err); loader.fail() })
