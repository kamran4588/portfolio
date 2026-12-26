// Inbox Rewind · Clock Scrubber — UI layer. The logic lives in ./lib/clockScrubber.js (unchanged, fully tested).
import { createClockScrubber, seedInbox, inboxAt, timeLabel } from './lib/clockScrubber.js'

const NOW = 9 * 60 + 41               // "current" time of the product demo
const R = 74, C = 78                  // clock radius and centre (SVG units)
const ROW_H = 64, ROWS = 3            // inbox rows shown
const TAU = Math.PI * 2
const $ = id => document.getElementById(id)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
const NS = 'http://www.w3.org/2000/svg'
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e }

const core = createClockScrubber({ startT: NOW })
const messages = seedInbox()

/* ============================== clock face ============================== */
const svg = $('csClock')
const defs = el('defs', {}, svg)
const g = el('radialGradient', { id: 'csFace', cx: '38%', cy: '30%', r: '75%' }, defs)
el('stop', { offset: '0%', 'stop-color': '#ffffff' }, g); el('stop', { offset: '70%', 'stop-color': '#fbfbfb' }, g); el('stop', { offset: '100%', 'stop-color': '#f1f1f1' }, g)
const f = el('filter', { id: 'csShadow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs)
el('feDropShadow', { dx: 0, dy: 2, stdDeviation: 2.4, 'flood-color': '#000', 'flood-opacity': .08 }, f)
el('circle', { cx: C, cy: C, r: R, fill: 'url(#csFace)', stroke: '#e6e6e6', 'stroke-width': 1, filter: 'url(#csShadow)' }, svg)
el('circle', { cx: C, cy: C, r: R - 9, fill: 'none', stroke: '#f2f2f2', 'stroke-width': 1 }, svg)
const ticks = []
for (let i = 0; i < 60; i++){
  const a = i / 60 * TAU, hour = i % 5 === 0, r0 = R - 5, r1 = hour ? R - 11 : R - 8
  ticks.push(el('line', { x1: C + Math.sin(a) * r0, y1: C - Math.cos(a) * r0, x2: C + Math.sin(a) * r1, y2: C - Math.cos(a) * r1,
    stroke: hour ? '#a3a3a3' : '#dcdcdc', 'stroke-width': hour ? 1.6 : 1, 'stroke-linecap': 'round' }, svg))
}
for (const [n, i] of [[12, 0], [3, 15], [6, 30], [9, 45]]){
  const a = i / 60 * TAU, r = R - 21
  const t = el('text', { x: C + Math.sin(a) * r, y: C - Math.cos(a) * r + 3.4, 'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 500, fill: '#b9b9b9', 'font-family': 'Inter, sans-serif' }, svg)
  t.textContent = n
}
const grabRing = el('circle', { r: 11, fill: '#000', opacity: 0 }, svg)
const hourHand = el('line', { x1: C, y1: C, stroke: '#111', 'stroke-width': 4.2, 'stroke-linecap': 'round' }, svg)
const minHand = el('line', { x1: C, y1: C, stroke: '#111', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg)
const tail = el('line', { x1: C, y1: C, stroke: '#111', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg)
const hub = el('circle', { cx: C, cy: C, r: 3.4, fill: '#111' }, svg)
el('circle', { cx: C, cy: C, r: 1.2, fill: '#fff' }, svg)

/* ============================== day bar + inbox rows ============================== */
const bar = $('csBar'); const segs = Array.from({ length: 48 }, () => { const i = document.createElement('i'); bar.appendChild(i); return i })
const list = $('csList'), empty = $('csEmpty')
const rows = new Map()   // id → { node, y, op, target, state }
messages.forEach(m => {
  const node = document.createElement('div'); node.className = 'cs-row'; node.style.opacity = 0
  node.innerHTML = `<span class="cs-av">${m.from[0]}</span><div class="cs-txt"><div class="cs-l1"><span class="cs-from">${m.from}</span><span class="cs-when"><span class="new"></span><span class="w"></span></span></div><div class="cs-msg">${m.text}</div></div>`
  list.appendChild(node); rows.set(m.id, { node, y: -ROW_H, op: 0, vis: false, newDot: node.querySelector('.new'), when: node.querySelector('.w') })
})

/* ============================== state ============================== */
let hover = null                    // 'hour' | 'minute' | null (pointer over a hand zone)
let tween = null                    // back-to-now animation
const flash = new Array(12).fill(-9)
const pill = $('csPill'), iconDots = [...$('csIcon').children]
let pillMode = ''
let clockTime = 0                   // seconds, our own clock (real or recorded)

function backToNow(){
  if (core.state.dragging) return
  tween = { from: core.t, to: NOW, t0: clockTime, dur: 0.6 + Math.min(0.8, Math.abs(core.t - NOW) / 600) }
}
pill.addEventListener('click', () => { if (pill.classList.contains('btn')) backToNow() })

/* ============================== pointer on the clock ============================== */
function local(e){ const r = svg.getBoundingClientRect(); return { dx: (e.clientX - r.left) / r.width * 156 - C, dy: (e.clientY - r.top) / r.height * 156 - C } }
function zoneAt(dx, dy){ const r = Math.hypot(dx, dy); if (r < core.cfg.deadZone * R || r > R + 4) return null; return r < core.cfg.hourZone * R ? 'hour' : 'minute' }
let lastMove = 0
svg.addEventListener('pointerdown', e => {
  const p = local(e); if (!zoneAt(p.dx, p.dy)) return
  svg.setPointerCapture(e.pointerId); tween = null; core.press(p.dx, p.dy, R); svg.classList.add('grabbing'); lastMove = performance.now()
})
svg.addEventListener('pointermove', e => {
  const p = local(e)
  if (core.state.dragging){ const now = performance.now(); core.drag(p.dx, p.dy, Math.max(1, now - lastMove) / 1000); lastMove = now }
  else hover = zoneAt(p.dx, p.dy)
})
const up = () => { if (core.state.dragging){ core.release(); svg.classList.remove('grabbing') } }
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up)
svg.addEventListener('pointerleave', () => { hover = null })
svg.addEventListener('keydown', e => {
  const step = e.shiftKey ? 60 : 5
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp'){ core.t = core.t + step; e.preventDefault() }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown'){ core.t = core.t - step; e.preventDefault() }
  if (e.key === 'Home'){ backToNow(); e.preventDefault() }
})

/* ============================== simulation + drawing ============================== */
function simulate(dt){
  clockTime += dt
  if (tween){
    const k = clamp((clockTime - tween.t0) / tween.dur, 0, 1), before = core.t
    core.t = tween.from + (tween.to - tween.from) * ease(k)
    const h0 = Math.floor(before / 60), h1 = Math.floor(core.t / 60); if (h0 !== h1) flash[((h1 % 12) + 12) % 12] = clockTime
    if (k >= 1) tween = null
  }
  for (const e of core.step(dt)) if (e.type === 'tick') flash[((e.hour % 12) + 12) % 12] = clockTime
}

const P = (a, r) => [C + Math.sin(a) * r, C - Math.cos(a) * r]
function draw(dt){
  const s = core.state, t = s.t
  // hands
  const [hx, hy] = P(s.hourAngle, R * 0.44), [mx, my] = P(s.minuteAngle, R * 0.72), [tx, ty] = P(s.minuteAngle + Math.PI, R * 0.12)
  hourHand.setAttribute('x2', hx); hourHand.setAttribute('y2', hy)
  minHand.setAttribute('x2', mx); minHand.setAttribute('y2', my); tail.setAttribute('x2', tx); tail.setAttribute('y2', ty)
  const active = s.dragging ? s.hand : hover
  hourHand.setAttribute('stroke', active === 'minute' ? '#c9c9c9' : '#111')
  minHand.setAttribute('stroke', active === 'hour' ? '#c9c9c9' : '#111'); tail.setAttribute('stroke', active === 'hour' ? '#c9c9c9' : '#111')
  const ringOn = active ? (s.dragging ? 0.06 : 0.035) : 0
  const [gx, gy] = active === 'hour' ? P(s.hourAngle, R * 0.38) : P(s.minuteAngle, R * 0.6)
  grabRing.setAttribute('cx', gx); grabRing.setAttribute('cy', gy)
  grabRing.setAttribute('opacity', +grabRing.getAttribute('opacity') + (ringOn - +grabRing.getAttribute('opacity')) * (1 - Math.exp(-dt * 14)))
  grabRing.setAttribute('r', active === 'hour' ? 13 : 11)
  // hour ticks flash as the day passes them
  for (let h = 0; h < 12; h++){
    const k = clamp(1 - (clockTime - flash[h]) / 0.5, 0, 1), tk = ticks[h * 5]
    tk.setAttribute('stroke', k > 0 ? `rgb(${163 - 146 * k},${163 - 146 * k},${163 - 146 * k})` : '#a3a3a3')
    tk.setAttribute('stroke-width', 1.6 + k * 0.9)
  }
  hub.setAttribute('r', 3.4 + (s.dragging ? 0.6 : 0))

  // readout
  const inbox = inboxAt(messages, t)
  $('csTime').textContent = timeLabel(t)
  const fresh = inbox.filter(m => m.fresh).length
  $('csCount').innerHTML = inbox.length ? `<b>${inbox.length}</b> message${inbox.length > 1 ? 's' : ''}${fresh ? ` · ${fresh} new` : ''}` : 'Inbox empty'
  $('csTotal').innerHTML = `${inbox.length} <span>/ ${messages.length}</span>`
  const k = t / 30
  segs.forEach((sg, i) => { sg.style.background = i < Math.floor(k) ? '#1a1a1a' : i === Math.floor(k) && k < 48 ? '#bdbdbd' : '' })

  // pill
  const moving = s.dragging || s.moving || !!tween, atNow = Math.abs(t - NOW) < 0.5
  const mode = moving ? 'scrub' : atNow ? 'live' : 'back'
  if (mode !== pillMode){
    pillMode = mode; pill.classList.toggle('btn', mode === 'back')
    pill.innerHTML = mode === 'scrub' ? 'Scrubbing…' : mode === 'live' ? '<span class="dot"></span>Live'
      : '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5A4 4 0 1 1 2 7"/><path d="M2.5 1.8v2.7h2.7"/></svg>Back to now'
  }
  iconDots.forEach((d, i) => { d.style.opacity = moving ? (0.25 + 0.75 * Math.max(0, Math.sin(clockTime * 9 - i * 0.9))).toFixed(2) : [0, 2, 4, 6, 8].includes(i) ? '0.9' : '0.18' })

  // inbox rows: newest on top, slide in / fade out, settle into place
  const shown = inbox.slice(0, ROWS), ids = new Set(shown.map(m => m.id))
  const a = 1 - Math.exp(-dt * 16)
  rows.forEach((r, id) => {
    const i = shown.findIndex(m => m.id === id)
    if (i >= 0){
      if (!r.vis){ r.vis = true; r.y = -ROW_H * 0.6; r.op = 0 }
      const m = shown[i]; r.when.textContent = m.fresh ? m.ago : m.time; r.newDot.style.display = m.fresh ? '' : 'none'
      r.y += (i * ROW_H - r.y) * a; r.op += (1 - r.op) * a
    } else {
      if (r.vis && !ids.has(id)){ r.vis = false }
      r.op += (0 - r.op) * (1 - Math.exp(-dt * 22))
      if (r.op < 0.01) { r.op = 0 }
    }
    r.node.style.transform = `translateY(${r.y.toFixed(2)}px)`; r.node.style.opacity = r.op.toFixed(3)
    r.node.style.zIndex = r.vis ? 2 : 1
  })
  empty.style.opacity = inbox.length ? 0 : 1
}

/* ============================== recorded preview ============================== */
// ?demo  → plays a scripted 10 s loop with a drawn cursor (used for the GIF / MP4)
const cursorSvg = $('csCursor')
const CURSORS = {
  arrow: '<path d="M5 3l13.5 10.2-5.9.7 3.3 6.4-2.6 1.3-3.3-6.5-4.9 4.1z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>',
  grab: '<path d="M8.2 11.2V6.3a1.3 1.3 0 0 1 2.6 0v4.2-5.6a1.3 1.3 0 0 1 2.6 0v5.6-4.6a1.3 1.3 0 0 1 2.6 0v5.4-3.2a1.3 1.3 0 0 1 2.6 0v6.3c0 3.6-2.4 6.3-5.8 6.3h-.9c-2 0-3.3-.9-4.4-2.4l-2.9-4.1a1.4 1.4 0 0 1 2.2-1.6z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>',
  grabbing: '<path d="M8.3 10.6c0-.9.6-1.5 1.4-1.5.7 0 1.3.6 1.3 1.4v-.8a1.3 1.3 0 0 1 2.6 0v.6-.2a1.3 1.3 0 0 1 2.6 0v.7a1.3 1.3 0 0 1 2.6 0v3.6c0 3.4-2.4 5.9-5.8 5.9h-.9c-2.1 0-3.4-1-4.4-2.5l-1.3-2.3c-.5-.9-.1-1.9.9-2.1l1-.2z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>',
  point: '<path d="M9.4 12.6V4.4a1.4 1.4 0 0 1 2.8 0v6.3-1.6a1.3 1.3 0 0 1 2.6 0v1.8-1.1a1.3 1.3 0 0 1 2.6 0v1.4-.5a1.3 1.3 0 0 1 2.6 0v4.6c0 3.5-2.4 6.2-5.8 6.2H13c-2 0-3.2-.9-4.3-2.3l-2.9-4a1.4 1.4 0 0 1 2.2-1.7z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>',
}
const HOTSPOT = { arrow: [5, 3], grab: [13, 11], grabbing: [13, 12], point: [10.8, 4.5] }
function setCursor(kind, x, y, press = 0){
  if (cursorSvg.dataset.kind !== kind){ cursorSvg.innerHTML = CURSORS[kind]; cursorSvg.dataset.kind = kind }
  const [hx, hy] = HOTSPOT[kind], s = 1 - 0.12 * press
  cursorSvg.style.transform = `translate(${x - hx}px,${y - hy}px) scale(${s})`; cursorSvg.style.transformOrigin = `${hx}px ${hy}px`
}
function clockToPage(dx, dy){ const r = svg.getBoundingClientRect(); return [r.left + (C + dx) / 156 * r.width, r.top + (C + dy) / 156 * r.height] }
function createDemo(){
  const PERIOD = 10, rest = () => { const r = svg.getBoundingClientRect(); return [r.right + 130, r.bottom + 170] }
  const tip = (min, rr = 0.62) => { const a = ((min % 60) + 60) % 60 / 60 * TAU; return [Math.sin(a) * R * rr, -Math.cos(a) * R * rr] }
  let grabbed = false, released = false, clicked = false, relPos = null, lastT = 0
  const lerp2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  const drive = goal => { const steps = Math.max(1, Math.ceil(Math.abs(goal - core.t) / 18)); for (let i = 0; i < steps; i++){ const n = core.t + (goal - core.t) / (steps - i); const [dx, dy] = tip(n); core.drag(dx, dy, (1 / 60) / steps) } }
  return {
    PERIOD,
    reset(){ core.t = NOW; tween = null; grabbed = released = clicked = false; relPos = null },
    // advance the script to time ph (seconds in loop); returns the cursor
    step(ph){
      const pillR = pill.getBoundingClientRect(), pillPos = [pillR.left + pillR.width * 0.42, pillR.top + pillR.height * 0.55]
      let cur = rest(), kind = 'arrow', press = 0
      const startTip = clockToPage(...tip(NOW))
      if (ph < 1.0){ cur = lerp2(rest(), startTip, ease(clamp(ph / 0.9, 0, 1))); kind = ph > 0.75 ? 'grab' : 'arrow' }
      else if (ph < 5.4){
        if (!grabbed){ grabbed = true; core.press(...tip(core.t), R) }
        let goal = NOW
        if (ph < 1.1) goal = NOW
        else if (ph < 3.0) goal = NOW + (430 - NOW) * ease((ph - 1.1) / 1.9)
        else if (ph < 3.25) goal = 430
        else { const k = (ph - 3.25) / 2.15; goal = 430 + (905 - 430) * Math.pow(k, 1.55) }
        drive(goal); cur = clockToPage(...tip(core.t)); kind = 'grabbing'; press = 1
      } else if (ph < 7.0){
        if (!released){ released = true; core.release(); relPos = clockToPage(...tip(core.t)) }
        cur = relPos; kind = 'grab'
      } else if (ph < 8.0){
        cur = lerp2(relPos, pillPos, ease(clamp((ph - 7.0) / 0.75, 0, 1))); kind = ph > 7.45 ? 'point' : 'arrow'
        if (ph > 7.8 && !clicked){ clicked = true; backToNow() }
        press = ph > 7.72 && ph < 7.92 ? 1 : 0
      } else { cur = lerp2(pillPos, rest(), ease(clamp((ph - 8.6) / 1.3, 0, 1))); kind = ph < 8.75 ? 'point' : 'arrow' }
      return { x: cur[0], y: cur[1], kind, press }
    },
  }
}

const params = new URLSearchParams(location.search)
if (params.has('demo')){
  document.body.classList.add('demo')
  const demo = createDemo(); demo.reset()
  const SUB = 1 / 60; let ph = 0
  // deterministic stepping for recording: window.__frame(dt) advances by dt seconds and redraws
  window.__frame = (dt) => {
    let left = dt, c
    while (left > 1e-6){ const h = Math.min(SUB, left); ph += h; if (ph >= demo.PERIOD){ ph -= demo.PERIOD; demo.reset() } c = demo.step(ph); simulate(h); left -= h }
    draw(dt); setCursor(c.kind, c.x, c.y, c.press)
  }
  if (!params.has('record')){ let prev = performance.now(); const loop = now => { window.__frame(Math.min(0.05, (now - prev) / 1000)); prev = now; requestAnimationFrame(loop) }; requestAnimationFrame(loop) }
  window.__ready = true
} else {
  let prev = performance.now()
  const loop = now => { const dt = Math.min(0.05, (now - prev) / 1000); prev = now; simulate(dt); draw(dt); requestAnimationFrame(loop) }
  requestAnimationFrame(loop)
}
