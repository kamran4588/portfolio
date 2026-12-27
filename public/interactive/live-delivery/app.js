// Live delivery — product-grade rebuild. No libraries, no build step.
// Everything that moves is driven from one clock (update → draw), so the screen can also be filmed frame by frame (?demo&record).
(() => {
'use strict'

/* ============================== config ============================== */
const TRIP = 36                 // seconds for the whole trip in the live screen
const P0 = 0.12                 // where the trip starts (food still being prepared)
const ETA_MIN = 16              // minutes at the start of the trip
let SHEET_TOP = 580             // collapsed sheet top (measured from the layout below)
let EXP = -380                  // how far the sheet travels up when expanded (measured)
const ACCENT = '#2f6bff'
const ROUTE = 'M60 470 H138 Q150 470 150 458 V352 Q150 340 162 340 H268 Q280 340 280 328 V212 Q280 200 292 200 H328 Q340 200 340 188 V130'
const STAGES = [                // progress p where each stage ends
  { t: 'Order confirmed', s: 'Burger Lab accepted your order', w: '7:21 PM', end: 0 },
  { t: 'Preparing', s: 'Fresh off the grill', w: '7:24 PM', end: 0.2 },
  { t: 'Picked up', s: 'Arjun has your order', w: '7:31 PM', end: 0.9 },
  { t: 'Arriving', s: 'Meet at the gate', w: '7:42 PM', end: 1 },
]
const STATUS = [
  ['Burger Lab', ' is preparing your order'],
  ['Arjun', ' is on the way to you'],
  ['Arjun', ' is arriving, meet at the gate'],
  ['Arjun', ' left it at your door · enjoy'],
]

/* ============================== helpers ============================== */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
const easeOut = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3)
const bump = (t, dur) => { const k = t / dur; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI) }
const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }   // deterministic noise

const ICON = {
  back: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#121212" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>',
  more: '<svg width="16" height="16" viewBox="0 0 16 16" fill="#121212"><circle cx="3.5" cy="8" r="1.3"/><circle cx="8" cy="8" r="1.3"/><circle cx="12.5" cy="8" r="1.3"/></svg>',
  phone: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M5.6 2.5H3.7c-.6 0-1.1.5-1 1.1.5 5.1 4.6 9.2 9.7 9.7.6.1 1.1-.4 1.1-1v-1.9l-2.6-1-1.3 1.3c-1.6-.8-2.9-2.1-3.7-3.7L7.2 5.7l-1-2.6z"/></svg>',
  chat: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M2.8 4.2c0-.8.6-1.4 1.4-1.4h7.6c.8 0 1.4.6 1.4 1.4v5.4c0 .8-.6 1.4-1.4 1.4H7.2L4.4 13v-2H4.2c-.8 0-1.4-.6-1.4-1.4z"/></svg>',
  clock: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#121212" stroke-width="1.3" stroke-linecap="round"><circle cx="6" cy="6" r="4.6"/><path d="M6 3.6V6l1.6 1"/></svg>',
  tick: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.4 6.5 11.3 12.5 4.9"/></svg>',
  flame: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M8 14c2.6 0 4.3-1.8 4.3-4.2 0-2.6-2-4-2.7-6.3-.9 1.2-1.3 2.2-1.3 3.2C7.6 5.8 6.5 4.6 6.5 2.5 4.6 4 3.7 6.3 3.7 9.8 3.7 12.2 5.4 14 8 14z"/></svg>',
  bag: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M3.4 5.5h9.2l-.7 7.6a1 1 0 0 1-1 .9H5.1a1 1 0 0 1-1-.9z"/><path d="M5.8 5.5V4.6a2.2 2.2 0 0 1 4.4 0v.9"/></svg>',
  house: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M2.8 7.2 8 2.9l5.2 4.3v5.7a.9.9 0 0 1-.9.9H3.7a.9.9 0 0 1-.9-.9z"/><path d="M6.5 13.8V10h3v3.8"/></svg>',
  check: '<svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.2 5.2 4.2 7.2 7.8 3"/></svg>',
  chev: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 2.8 7.7 6 4.5 9.2"/></svg>',
}

/* ============================== map ============================== */
function mapSVG(){
  const xs = [0, 60, 150, 280, 340, 390], ys = [0, 130, 200, 340, 470, 600, 700]
  const mainY = [200, 340], mainX = [150]
  let blocks = ''
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++){
    const x0 = xs[i] + (i ? 9 : 0), x1 = xs[i + 1] - (i < xs.length - 2 ? 9 : 0), y0 = ys[j] + (j ? 9 : 0), y1 = ys[j + 1] - 9
    if (x1 - x0 < 16 || y1 - y0 < 16) continue
    if (i === 2 && j === 2){   // park
      blocks += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="10" fill="#e1ece4"/>`
      blocks += `<text x="${(x0 + x1) / 2}" y="${(y0 + y1) / 2 + 3}" text-anchor="middle" font-size="8" letter-spacing="1.2" fill="#9db0a3" font-family="Inter,sans-serif" font-weight="500">CUBBON PARK</text>`
      continue
    }
    const split = rnd(i * 7 + j) > .45 && y1 - y0 > 60
    if (split){ const m = lerp(y0, y1, .35 + rnd(i + j * 3) * .3)
      blocks += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${m - y0 - 4}" rx="7" fill="#e5e8ec"/><rect x="${x0}" y="${m + 4}" width="${x1 - x0}" height="${y1 - m - 4}" rx="7" fill="#e5e8ec"/>` }
    else blocks += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="7" fill="#e5e8ec"/>`
  }
  const road = (d, w) => `<path d="${d}" stroke="#ffffff" stroke-width="${w}" fill="none"/>`
  const roads = ys.slice(1, -1).map(y => road(`M0 ${y}H390`, mainY.includes(y) ? 13 : 8)).join('') + xs.slice(1, -1).map(x => road(`M${x} 0V700`, mainX.includes(x) ? 13 : 8)).join('')
  const labels = `<text x="215" y="342.6" text-anchor="middle" font-size="7.5" letter-spacing="1.4" fill="#b3b8c0" font-family="Inter,sans-serif" font-weight="500">100 FEET RD</text>
    <text transform="translate(282.6 270) rotate(-90)" text-anchor="middle" font-size="7.5" letter-spacing="1.4" fill="#b3b8c0" font-family="Inter,sans-serif" font-weight="500">CMH ROAD</text>`
  return `<svg width="390" height="700" viewBox="0 0 390 700">
    <rect width="390" height="700" fill="#eef0f3"/>${blocks}${roads}${labels}
    <path id="rDots" d="${ROUTE}" fill="none" stroke="#a9aeb6" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0 6.5"/>
    <path id="rLine" d="${ROUTE}" fill="none" stroke="${ACCENT}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <g id="rings" fill="none" stroke="${ACCENT}"></g>
    <circle cx="60" cy="470" r="9" fill="#fff"/><circle cx="60" cy="470" r="4.5" fill="#121212"/>
    <g transform="translate(340 130)"><circle r="11" fill="#121212"/><path d="M-4.2 0.6 0-3.4 4.2 0.6V4.4H-4.2Z" fill="#fff"/></g>
    <g id="cour"><circle id="cPing" r="10" fill="${ACCENT}" opacity=".3"/><circle r="12" fill="${ACCENT}" opacity=".16"/><circle r="7.5" fill="${ACCENT}" stroke="#fff" stroke-width="3"/></g>
  </svg>`
}

/* ============================== build the screen ============================== */
const phone = $('#phone')
phone.innerHTML = `
  <div class="map" id="map">${mapSVG()}
    <div class="pin-label muted" style="left:76px;top:459px">Burger Lab</div>
    <div class="pin-label" style="left:324px;top:119px;transform:translateX(-100%)">Home</div>
    <div class="eta-tag tn" id="etaTag">15 min</div>
  </div>
  <div class="top-fade"></div>
  <div class="sbar"><b class="tn">9:41</b>
    <svg width="68" height="12" viewBox="0 0 68 12" fill="#121212"><rect x="0" y="7" width="3" height="5" rx="1"/><rect x="5" y="5" width="3" height="7" rx="1"/><rect x="10" y="2.5" width="3" height="9.5" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/>
      <path d="M30 3.2a8.4 8.4 0 0 1 11.6 0l-1.3 1.3a6.6 6.6 0 0 0-9 0zm2.6 2.6a4.7 4.7 0 0 1 6.4 0l-1.3 1.3a2.9 2.9 0 0 0-3.8 0zm3.2 3.6 1.4-1.4 1.4 1.4-1.4 1.4z"/>
      <rect x="45.5" y=".5" width="20" height="11" rx="3.2" fill="none" stroke="#121212" opacity=".4"/><rect x="47.5" y="2.5" width="14" height="7" rx="1.6"/><rect x="66.5" y="4" width="1.5" height="4" rx=".6" opacity=".4"/></svg></div>
  <div class="top">
    <button class="circle-btn" aria-label="Back">${ICON.back}</button>
    <div class="top-pill"><span class="live"></span>Order #2412</div>
    <button class="circle-btn" aria-label="More">${ICON.more}</button>
  </div>
  <div class="toast" id="toast"><i></i><span id="toastText"></span></div>
  <div class="sheet" id="sheet">
    <div class="grab" id="grab"><i></i></div>
    <div class="body" id="body">
      <div class="head">
        <div class="eta-row">
          <div><div class="lbl" id="lbl">Arriving in</div>
            <div class="eta tn"><span class="num" id="num"><span id="nA"></span><span id="nB"></span></span><span class="unit" id="unit">min</span></div></div>
          <div class="time-pill tn">${ICON.clock}<span id="tp">7:42 PM</span></div>
        </div>
        <div class="status" id="status"><b></b><span></span></div>
        <div class="segs" id="segs">${'<i><b></b></i>'.repeat(4)}</div>
      </div>
      <div class="card rider" id="riderCard">
        <div class="av">AM</div>
        <div class="who"><div class="nm">Arjun Mehta</div><div class="meta tn"><span class="star">★</span> 4.9 · KA05 2412</div></div>
        <button class="rbtn" id="chat" aria-label="Message">${ICON.chat}</button>
        <button class="rbtn call" id="call" aria-label="Call">${ICON.phone}</button>
      </div>
      <div class="band"></div>
      <section class="sec tl-sec">
        <div class="sec-title"><span>Order timeline</span><a href="#" id="help">Help</a></div>
        <div class="box">
          <div class="box-head">Placed at <b class="tn">7:21 PM</b> · Burger Lab</div>
          <div class="tl" id="tl">${STAGES.map((s, i) => `<div class="tl-row"><span class="ti ${['green', 'orange', 'blue', 'red'][i]}">${[ICON.tick, ICON.flame, ICON.bag, ICON.house][i]}</span><span class="t"><b>${s.t}</b><small>${s.s}</small></span><span class="w tn">${s.w}</span></div>`).join('')}</div>
        </div>
      </section>
      <div class="band"></div>
      <section class="sec order-sec">
        <div class="sec-title"><span>Order summary</span><span class="muted">2 items</span></div>
        <div class="line"><span>Classic smash burger</span><span class="tn">₹289</span></div>
        <div class="line"><span>Truffle fries</span><span class="tn">₹149</span></div>
        <div class="line"><span>Delivery fee</span><span class="tn">₹48</span></div>
        <div class="line total"><span>Total paid <i>· UPI</i></span><span class="tn">₹486</span></div>
      </section>
    </div>
  </div>
  <div class="bottom-fade" id="bfade"></div>
  <i class="home-ind"></i>`

const map = $('#map'), rLine = $('#rLine'), cour = $('#cour'), cPing = $('#cPing'), rings = $('#rings'), etaTag = $('#etaTag')
const sheet = $('#sheet'), body = $('#body'), lbl = $('#lbl'), numEl = $('#num'), nA = $('#nA'), nB = $('#nB'), unit = $('#unit'), tp = $('#tp')
const statusB = $('#status b'), statusS = $('#status span'), segs = [...$('#segs').children], tlRows = [...$('#tl').children]
const extra = [$('.band'), $('.tl-sec'), $$('.band')[1], $('.order-sec')], toast = $('#toast'), toastText = $('#toastText'), callBtn = $('#call'), chatBtn = $('#chat')
const L = rLine.getTotalLength()
rLine.style.strokeDasharray = L
// sheet stops: collapsed shows the header + rider card, expanded shows everything
{
  const H = 844, top0 = $('#riderCard').offsetTop + $('#riderCard').offsetHeight, last = $('.order-sec').offsetTop + $('.order-sec').offsetHeight
  SHEET_TOP = H - (top0 + 40); sheet.style.top = SHEET_TOP + 'px'
  EXP = Math.max(-(SHEET_TOP - 124), -(last + 40 - (H - SHEET_TOP)))   // never past the top bar; the rest scrolls off
}
for (let i = 0; i < 3; i++){ const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', 340); c.setAttribute('cy', 130); rings.appendChild(c) }

/* ============================== state ============================== */
const S = {
  now: 0, p: P0, deliveredAt: -1, resetAt: -9,
  off: 0, vel: 0, target: 0, dragging: false,
  shown: '', rollFrom: '', rollAt: -9,
  stage: 0, statusAt: -9, statusFrom: ['', ''],
  doneAt: STAGES.map(() => -9), wasDone: STAGES.map(() => false),
  toastAt: -9, toastMsg: '', press: new Map(),
}
const stageOf = p => p >= 1 ? 3 : p >= 0.9 ? 2 : p >= 0.2 ? 1 : 0

/* ============================== actions ============================== */
function showToast(msg){ S.toastMsg = msg; S.toastAt = S.now; toastText.textContent = msg }
function pressed(el){ S.press.set(el, S.now) }
function call(){ pressed(callBtn); showToast('Calling Arjun…') }
function chat(){ pressed(chatBtn); showToast('Sent: “I’m at the gate”') }
function resetTrip(){ S.resetAt = S.now }
function setSheet(to){ S.target = to }

/* ============================== simulation ============================== */
function update(dt){
  S.now += dt
  // reset dip: fade the live parts out, restart the trip in the middle, fade back in
  const rk = (S.now - S.resetAt) / 0.6
  if (rk >= 0.5 && S.deliveredAt >= 0 && rk < 1){ S.p = P0; S.deliveredAt = -1; S.wasDone = STAGES.map((s, i) => i === 0); S.stage = stageOf(P0); S.statusAt = -9; S.shown = ''; }
  if (S.p >= 1 && S.deliveredAt < 0) S.deliveredAt = S.now
  // sheet spring (slightly bouncy), unless a finger holds it
  if (!S.dragging){
    const k = 190, c = 2 * Math.sqrt(k) * 0.78
    for (let i = 0, n = Math.ceil(dt / (1 / 240)); i < n; i++){ const h = dt / n; S.vel += (-k * (S.off - S.target) - c * S.vel) * h; S.off += S.vel * h }
  }
}

/* ============================== drawing ============================== */
function scramble(str, k, seed){
  if (k >= 1) return str
  const G = 'abcdefghijklmnopqrstuvwxyz'
  let out = ''
  for (let i = 0; i < str.length; i++){
    const ch = str[i], reveal = k * (str.length + 6) - i
    if (ch === ' ' || reveal > 6) out += ch
    else if (reveal > 0) out += G[Math.floor(rnd(seed + i * 13 + Math.floor(S.now * 24)) * 26)]
    else out += ''
  }
  return out
}

function draw(){
  const p = S.p, q = clamp((p - 0.2) / 0.8, 0, 1), delivered = S.deliveredAt >= 0
  const dip = bump(S.now - S.resetAt, 0.6)

  // map: route + courier + parallax as the sheet opens
  const open = clamp(S.off / EXP, 0, 1.15)
  map.style.transform = `translateY(${(-open * 84).toFixed(2)}px)`
  rLine.style.strokeDashoffset = L * (1 - q)
  const pt = rLine.getPointAtLength(L * q)
  cour.setAttribute('transform', `translate(${pt.x.toFixed(2)} ${pt.y.toFixed(2)})`)
  const pk = (S.now % 1.75) / 1.75
  cPing.setAttribute('r', 8 + 16 * easeOut(pk)); cPing.setAttribute('opacity', (0.32 * (1 - pk)).toFixed(3))
  const mins = Math.max(1, Math.ceil((1 - p) * ETA_MIN))
  etaTag.textContent = delivered ? 'Delivered' : p < 0.2 ? 'Picking up' : `${mins} min`
  etaTag.style.left = pt.x + 'px'; etaTag.style.top = (pt.y - 17) + 'px'
  etaTag.style.opacity = (1 - dip).toFixed(3); cour.style.opacity = rLine.style.opacity = (1 - dip).toFixed(3)
  ;[...rings.children].forEach((c, i) => {   // arrival: three soft rings from home
    const k = delivered ? (S.now - S.deliveredAt - i * 0.22) / 1.3 : -1
    c.setAttribute('r', k > 0 && k < 1 ? 11 + 46 * easeOut(k) : 0)
    c.setAttribute('stroke-width', 1.5); c.setAttribute('opacity', k > 0 && k < 1 ? (0.55 * (1 - k)).toFixed(3) : 0)
  })

  // sheet
  const off = S.off
  sheet.style.transform = `translateY(${off.toFixed(2)}px)`
  sheet.classList.toggle('dragging', S.dragging)
  body.style.opacity = (1 - dip * 0.9).toFixed(3)
  $('#bfade').style.opacity = clamp(open, 0, 1).toFixed(3)
  extra.forEach((el, i) => { const k = clamp(open * 2.2 - Math.floor(i / 2) * 0.25, 0, 1); el.style.opacity = k.toFixed(3); el.style.transform = `translateY(${((1 - k) * 10).toFixed(2)}px)` })

  // big ETA: digits roll up when they change
  const txt = delivered ? 'Delivered' : String(mins)
  if (txt !== S.shown){ S.rollFrom = S.shown; S.shown = txt; S.rollAt = S.shown && S.rollFrom ? S.now : -9 }
  const rk = clamp((S.now - S.rollAt) / 0.42, 0, 1), e = easeOut(rk)
  nA.textContent = S.shown; nB.textContent = S.rollFrom
  nA.style.transform = `translateY(${((1 - e) * 100).toFixed(1)}%)`; nA.style.opacity = rk < 1 ? e.toFixed(3) : 1
  nB.style.transform = `translateY(${(-e * 100).toFixed(1)}%)`; nB.style.opacity = rk < 1 ? (1 - e).toFixed(3) : 0
  numEl.style.width = Math.max(nA.offsetWidth, rk < 1 ? lerp(nB.offsetWidth, nA.offsetWidth, e) : 0) + 'px'
  unit.style.display = delivered ? 'none' : ''
  lbl.textContent = delivered ? 'Order #2412' : 'Arriving in'
  tp.textContent = delivered ? '7:41 PM' : '7:42 PM'

  // status line: scrambles into the new message when the stage changes
  const st = stageOf(p)
  if (st !== S.stage){ S.stage = st; S.statusAt = S.now }
  const sk = clamp((S.now - S.statusAt) / 0.55, 0, 1)
  statusB.textContent = scramble(STATUS[st][0], sk, st * 31); statusS.textContent = scramble(STATUS[st][1], sk, st * 31 + 7)

  // progress segments
  segs.forEach((g, i) => {
    const a = i === 0 ? -1 : STAGES[i - 1].end, b = STAGES[i].end
    const f = i === 0 ? 1 : clamp((p - a) / (b - a), 0, 1)
    g.firstChild.style.width = (f * 100).toFixed(2) + '%'
    g.classList.toggle('cur', !delivered && f > 0 && f < 1)
  })

  // timeline
  tlRows.forEach((r, i) => {
    const done = i === 0 || (i === 3 ? delivered : p >= STAGES[i].end), now = !done && (i === 0 || p >= STAGES[i - 1].end)
    if (done && !S.wasDone[i]) S.doneAt[i] = S.now
    S.wasDone[i] = done
    r.classList.toggle('done', done); r.classList.toggle('now', now)
    const pk2 = bump(S.now - S.doneAt[i], 0.45)
    r.firstChild.style.transform = `scale(${(1 + pk2 * 0.18).toFixed(3)})`
    r.classList.toggle('pending', !done && !now)
    if (i === 3){ r.children[1].firstChild.textContent = delivered ? 'Delivered' : 'Arriving'; r.children[1].lastChild.textContent = delivered ? 'Left at your door' : 'Meet at the gate'; r.children[2].textContent = delivered ? '7:41 PM' : '7:42 PM' }
  })

  // toast
  const tk = S.now - S.toastAt, tin = easeOut(tk / 0.35), tout = clamp((tk - 1.7) / 0.3, 0, 1)
  const ta = tk < 0 || tk > 2 ? 0 : tin * (1 - tout)
  toast.style.opacity = ta.toFixed(3); toast.style.transform = `translate(-50%,${((1 - tin) * -14 - tout * 8).toFixed(2)}px) scale(${(0.96 + 0.04 * tin).toFixed(3)})`

  // button press
  for (const [el, t0] of S.press) el.style.transform = `scale(${(1 - 0.1 * bump(S.now - t0, 0.22)).toFixed(3)})`
}

/* ============================== input (live screen) ============================== */
let dragInfo = null
sheet.addEventListener('pointerdown', e => {
  if (e.target.closest('button,a')) return
  sheet.setPointerCapture(e.pointerId)
  dragInfo = { y0: e.clientY, off0: S.off, y: e.clientY, t: performance.now(), v: 0, moved: false }
  S.dragging = true; S.vel = 0
})
sheet.addEventListener('pointermove', e => {
  if (!dragInfo) return
  const now = performance.now(), dt = Math.max(1, now - dragInfo.t) / 1000, sc = scale()
  const dy = (e.clientY - dragInfo.y0) / sc
  if (Math.abs(dy) > 3) dragInfo.moved = true
  let o = dragInfo.off0 + dy
  if (o > 0) o = o * 0.25; if (o < EXP) o = EXP + (o - EXP) * 0.25          // rubber band past the ends
  dragInfo.v = 0.6 * ((e.clientY - dragInfo.y) / sc / dt) + 0.4 * dragInfo.v; dragInfo.y = e.clientY; dragInfo.t = now
  S.off = o
})
const endDrag = () => {
  if (!dragInfo) return
  const d = dragInfo; dragInfo = null; S.dragging = false
  if (!d.moved){ setSheet(S.target === 0 ? EXP : 0); return }               // a tap toggles
  const v = performance.now() - d.t > 90 ? 0 : d.v
  setSheet(S.off + v * 0.18 < EXP / 2 ? EXP : 0); S.vel = v
}
sheet.addEventListener('pointerup', endDrag); sheet.addEventListener('pointercancel', endDrag)
callBtn.addEventListener('click', call); chatBtn.addEventListener('click', chat)
$('#help').addEventListener('click', e => { e.preventDefault(); showToast('Help is on its way') })
addEventListener('keydown', e => { if (e.key === 'ArrowUp') setSheet(EXP); if (e.key === 'ArrowDown') setSheet(0); if (e.key === 'g' || e.key === 'G') phone.classList.toggle('grid') })
if (new URLSearchParams(location.search).has('grid')) phone.classList.add('grid')

/* ============================== fit the phone to the window ============================== */
let SC = 1
function fit(){ SC = Math.min(1, (innerHeight - 64) / 864, (innerWidth - 40) / 410); phone.style.transform = `scale(${SC})`; phone.style.margin = `${-844 * (1 - SC) / 2}px ${-390 * (1 - SC) / 2}px` }   // margins shrink the layout box to the scaled size so the grid keeps it centred
const scale = () => SC
addEventListener('resize', fit); fit()

/* ============================== demo / recording ============================== */
const cursor = $('#cursor')
const CUR = {
  arrow: '<path d="M5 3l13.5 10.2-5.9.7 3.3 6.4-2.6 1.3-3.3-6.5-4.9 4.1z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/>',
  point: '<path d="M9.4 12.6V4.4a1.4 1.4 0 0 1 2.8 0v6.3-1.6a1.3 1.3 0 0 1 2.6 0v1.8-1.1a1.3 1.3 0 0 1 2.6 0v1.4-.5a1.3 1.3 0 0 1 2.6 0v4.6c0 3.5-2.4 6.2-5.8 6.2H13c-2 0-3.2-.9-4.3-2.3l-2.9-4a1.4 1.4 0 0 1 2.2-1.7z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>',
  grab: '<path d="M8.2 11.2V6.3a1.3 1.3 0 0 1 2.6 0v4.2-5.6a1.3 1.3 0 0 1 2.6 0v5.6-4.6a1.3 1.3 0 0 1 2.6 0v5.4-3.2a1.3 1.3 0 0 1 2.6 0v6.3c0 3.6-2.4 6.3-5.8 6.3h-.9c-2 0-3.3-.9-4.4-2.4l-2.9-4.1a1.4 1.4 0 0 1 2.2-1.6z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>',
  grabbing: '<path d="M8.3 10.6c0-.9.6-1.5 1.4-1.5.7 0 1.3.6 1.3 1.4v-.8a1.3 1.3 0 0 1 2.6 0v.6-.2a1.3 1.3 0 0 1 2.6 0v.7a1.3 1.3 0 0 1 2.6 0v3.6c0 3.4-2.4 5.9-5.8 5.9h-.9c-2.1 0-3.4-1-4.4-2.5l-1.3-2.3c-.5-.9-.1-1.9.9-2.1l1-.2z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/>',
}
const HOT = { arrow: [5, 3], point: [10.8, 4.5], grab: [13, 11], grabbing: [13, 12] }
function setCursor(kind, x, y, press){
  if (cursor.dataset.k !== kind){ cursor.innerHTML = CUR[kind]; cursor.dataset.k = kind }
  const [hx, hy] = HOT[kind]
  cursor.style.transformOrigin = `${hx}px ${hy}px`
  cursor.style.transform = `translate(${(x - hx).toFixed(1)}px,${(y - hy).toFixed(1)}px) scale(${1 - 0.12 * press})`
}
const toPage = (x, y) => { const r = phone.getBoundingClientRect(); return [r.left + x * SC, r.top + y * SC] }
const mix2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]

function demoScript(){
  const PERIOD = 14
  const REST = [470, 760], GRAB = [195, SHEET_TOP + 14]
  const cr = callBtn.getBoundingClientRect(), sr = sheet.getBoundingClientRect()
  const callLocal = [(cr.left - sr.left + cr.width / 2) / SC, (cr.top - sr.top + cr.height / 2) / SC]   // relative to the sheet
  const callAt = () => [callLocal[0], SHEET_TOP + EXP + callLocal[1]], GRAB_UP = [195, SHEET_TOP + EXP + 14]
  let flags = {}
  return {
    PERIOD,
    reset(){ S.p = P0; S.deliveredAt = -1; S.off = 0; S.vel = 0; S.target = 0; S.dragging = false; flags = {} },
    at(t){
      // trip progress
      S.p = t < 0.5 ? P0 : t < 10 ? P0 + (1 - P0) * ease((t - 0.5) / 9.5) : t < 13.2 ? 1 : P0
      if (t >= 12.9 && !flags.reset){ flags.reset = true; resetTrip() }
      if (t >= 13.2 && !flags.r2){ flags.r2 = true; S.deliveredAt = -1; S.p = P0 }
      // cursor + gestures
      let pos = REST, kind = 'arrow', press = 0
      if (t < 1.2) pos = REST
      else if (t < 1.95){ pos = mix2(REST, GRAB, ease((t - 1.2) / 0.75)); kind = t > 1.7 ? 'grab' : 'arrow' }
      else if (t < 2.7){
        const k = ease(clamp((t - 2.05) / 0.6, 0, 1)); S.dragging = t >= 2.05; if (S.dragging) S.off = EXP * k
        pos = [GRAB[0], GRAB[1] + EXP * k]; kind = t >= 2.05 ? 'grabbing' : 'grab'; press = t >= 2.05 ? 1 : 0
      } else if (t < 3.5){
        if (!flags.rel1){ flags.rel1 = true; S.dragging = false; S.target = EXP; S.vel = -260 }
        pos = GRAB_UP; kind = 'grab'
      } else if (t < 4.3){ pos = mix2(GRAB_UP, callAt(), ease((t - 3.5) / 0.8)); kind = t > 4.0 ? 'point' : 'arrow' }
      else if (t < 6.4){ pos = callAt(); kind = 'point'; press = t > 4.35 && t < 4.55 ? 1 : 0; if (t > 4.45 && !flags.call){ flags.call = true; call() } }
      else if (t < 7.2){ pos = mix2(callAt(), GRAB_UP, ease((t - 6.4) / 0.8)); kind = t > 6.9 ? 'grab' : 'point' }
      else if (t < 7.95){
        const k = ease(clamp((t - 7.3) / 0.6, 0, 1)); S.dragging = t >= 7.3; if (S.dragging) S.off = EXP * (1 - k)
        pos = [GRAB[0], GRAB[1] + EXP * (1 - k)]; kind = t >= 7.3 ? 'grabbing' : 'grab'; press = t >= 7.3 ? 1 : 0
      } else {
        if (!flags.rel2){ flags.rel2 = true; S.dragging = false; S.target = 0; S.vel = 260 }
        pos = mix2(GRAB, REST, ease(clamp((t - 8.3) / 1.2, 0, 1))); kind = t < 8.6 ? 'grab' : 'arrow'
      }
      return { pos: toPage(...pos), kind, press }
    },
  }
}

const params = new URLSearchParams(location.search)
if (params.has('demo')){
  document.body.classList.add('demo')
  const demo = demoScript(); demo.reset()
  const SUB = 1 / 120; let ph = 0, c
  window.__frame = dt => {
    let left = dt
    while (left > 1e-7){ const h = Math.min(SUB, left); ph += h; if (ph >= demo.PERIOD - 1e-9){ ph -= demo.PERIOD; demo.reset() } c = demo.at(ph); update(h); left -= h }
    draw(); setCursor(c.kind, c.pos[0], c.pos[1], c.press)
  }
  if (!params.has('record')){ let prev = performance.now(); const tick = now => { window.__frame(Math.min(0.05, (now - prev) / 1000)); prev = now; requestAnimationFrame(tick) }; requestAnimationFrame(tick) }
  window.__ready = true
} else {
  let prev = performance.now()
  const tick = now => {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now
    if (S.deliveredAt < 0) S.p = Math.min(1, S.p + dt / TRIP)
    else if (S.now - S.deliveredAt > 3.6 && S.now - S.resetAt > 1) resetTrip()
    update(dt); draw(); requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
})()
