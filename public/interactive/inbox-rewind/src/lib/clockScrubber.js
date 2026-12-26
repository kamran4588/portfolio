// Inbox Rewind · Clock Scrubber — pure JS core (no DOM). Drag the hands of an analogue clock to scrub an inbox through the day.
export const DEFAULTS = { minT: 0, maxT: 1440, startT: 9 * 60 + 41, snap: true, snapPull: 0.28, snapWindow: 14, friction: 2.6, minFling: 18, hourZone: 0.52, deadZone: 0.12 }
const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const wrapPi = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a }

export function angleOf(dx, dy) { return (Math.atan2(dx, -dy) + TAU) % TAU }          // 0 at 12 o'clock, clockwise
export function handAngles(t) { return { minute: ((t % 60 + 60) % 60) / 60 * TAU, hour: ((t % 720 + 720) % 720) / 720 * TAU } }
export function timeLabel(t, h24 = false) {
  t = Math.round(clamp(t, 0, 1440)); let h = Math.floor(t / 60) % 24, m = t % 60
  if (t >= 1440) { h = 24; m = 0 }
  if (h24) return String(h % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0')
  const ap = h % 24 >= 12 ? 'PM' : 'AM', hh = h % 12 === 0 ? 12 : h % 12
  return hh + ':' + String(m).padStart(2, '0') + ' ' + ap
}
export function agoLabel(mins) {
  mins = Math.max(0, Math.round(mins))
  if (mins < 1) return 'now'
  if (mins < 60) return mins + 'm ago'
  return Math.floor(mins / 60) + 'h ago'
}

// a fixed, believable day of messages (minutes since midnight)
export function seedInbox() {
  const m = (h, mi) => h * 60 + mi
  return [
    ['Maya', 'Moving standup to 10?', m(7, 12)], ['Bank', 'Your statement is ready', m(7, 48)],
    ['Dev', 'PR #214 merged', m(8, 30)], ['Mum', 'Did you eat breakfast?', m(8, 55)],
    ['Calendar', 'Design review at 11:00', m(9, 5)], ['Ravi', 'Can you resend the file?', m(9, 38)],
    ['Figma', 'Sam commented on Day 31', m(10, 20)], ['Zoya', 'Lunch at 1?', m(11, 40)],
    ['Courier', 'Package out for delivery', m(12, 25)], ['Dev', 'Build failed on main', m(13, 50)],
    ['Maya', 'Slides look great', m(14, 35)], ['Gym', 'Class starts in 30 min', m(16, 30)],
    ['Ravi', 'Thanks, got it', m(17, 15)], ['Mum', 'Call me tonight', m(19, 5)],
    ['Netflix', 'New episode available', m(21, 0)],
  ].map(([from, text, ts], i) => ({ id: 'm' + i, from, text, ts }))
}
// what the inbox looked like at time t: only messages that had arrived, newest first
export function inboxAt(messages, t, { fresh = 30 } = {}) {
  return messages.filter(x => x.ts <= t).sort((a, b) => b.ts - a.ts)
    .map(x => ({ ...x, time: timeLabel(x.ts), ago: agoLabel(t - x.ts), fresh: t - x.ts <= fresh }))
}

export function createClockScrubber(cfg = {}) {
  const c = { ...DEFAULTS, ...cfg }
  let t = clamp(c.startT, c.minT, c.maxT), dragging = false, hand = null, last = 0, v = 0, lastDragT = 0, fling = false, snapping = false
  let snapWin = 14, events = [], prevHour = Math.floor(t / 60)
  const clampT = x => clamp(x, c.minT, c.maxT)
  const emitHour = () => { const h = Math.floor(t / 60); if (h !== prevHour) { events.push({ type: 'tick', hour: h, dir: h > prevHour ? 1 : -1 }); prevHour = h } }
  const nearestHour = () => Math.round(t / 60) * 60

  return {
    cfg: c,
    get t() { return t }, set t(x) { t = clampT(+x || 0); prevHour = Math.floor(t / 60) },
    // pointer coords are relative to the clock centre (dx right, dy down); R is the clock radius
    press(dx, dy, R) {
      const r = Math.hypot(dx, dy)
      if (r < c.deadZone * R) return null
      hand = r < c.hourZone * R ? 'hour' : 'minute'
      dragging = true; fling = false; snapping = false; v = 0; last = angleOf(dx, dy); lastDragT = 0
      return hand
    },
    drag(dx, dy, dt = 1 / 60) {
      if (!dragging) return t
      const a = angleOf(dx, dy), d = wrapPi(a - last); last = a
      const dm = d / TAU * (hand === 'hour' ? 720 : 60)
      const before = t; t = clampT(t + dm); emitHour()
      const inst = (t - before) / Math.max(dt, 1e-3)
      v = v * 0.6 + inst * 0.4
      return t
    },
    release() {
      if (!dragging) return
      dragging = false
      if (Math.abs(v) > c.minFling) fling = true
      else { v = 0; snapping = c.snap; snapWin = c.snapWindow }
    },
    // advance inertia / snapping; returns events since last call
    step(dt) {
      dt = clamp(dt || 0, 0, 0.05)
      if (!dragging) {
        if (fling) {
          const before = t; t = clampT(t + v * dt); emitHour()
          v *= Math.exp(-c.friction * dt)
          if (t === c.minT || t === c.maxT) v = 0
          if (Math.abs(v) < 6) { fling = false; v = 0; snapping = c.snap; snapWin = 30 }
          void before
        } else if (snapping) {
          const target = clampT(nearestHour()), d = target - t
          if (Math.abs(d) > snapWin) { snapping = false }
          else {
            t += d * (1 - Math.exp(-dt * 10)); emitHour()
            if (Math.abs(target - t) < 0.15) { t = target; prevHour = Math.floor(t / 60); snapping = false; events.push({ type: 'snap', t }) }
          }
        }
      }
      const ev = events; events = []; return ev
    },
    get state() {
      const a = handAngles(t)
      return { t, label: timeLabel(t), minuteAngle: a.minute, hourAngle: a.hour, dragging, hand, moving: fling || snapping, velocity: v }
    },
  }
}

// scripted preview: grab the minute hand, scrub back, forward, let go with a fling, snap, loop
export function createClockScrubberDemo({ period = 8, R = 100 } = {}) {
  const core = createClockScrubber({ startT: 9 * 60 + 41 })
  let time = 0, cycle = -1, ang = 0, grabbed = false, released = false
  // target total minutes the demo wants (path of keyframes over the phase)
  const keys = [[0, 581], [0.18, 581], [0.45, 7 * 60 + 10], [0.72, 15 * 60 + 8], [0.8, 15 * 60 + 8]]
  const want = ph => { for (let i = 1; i < keys.length; i++) if (ph <= keys[i][0]) { const [p0, v0] = keys[i - 1], [p1, v1] = keys[i], k = (ph - p0) / (p1 - p0); const e = k * k * (3 - 2 * k); return v0 + (v1 - v0) * e } return keys[keys.length - 1][1] }
  return {
    core,
    // pointer position for the visual cursor (relative to the clock centre)
    pointer: { x: 0, y: -R * 0.8, down: false },
    update(dt) {
      time += dt; const ph = (time % period) / period, cy = Math.floor(time / period)
      let ev = []
      if (cy !== cycle) { cycle = cy; core.t = 581; grabbed = false; released = false }
      if (ph >= 0.1 && ph < 0.8) {
        if (!grabbed) { grabbed = true; const a = core.state.minuteAngle; core.press(Math.sin(a) * R * 0.8, -Math.cos(a) * R * 0.8, R) }
        // drive the minute hand so that total minutes follow the script
        const goal = want(ph), a0 = core.state.minuteAngle
        const dm = goal - core.t, steps = Math.max(1, Math.ceil(Math.abs(dm) / 20))
        for (let i = 0; i < steps; i++) { const next = (core.t + (goal - core.t) / (steps - i)); const a = ((next % 60 + 60) % 60) / 60 * TAU; core.drag(Math.sin(a) * R * 0.8, -Math.cos(a) * R * 0.8, dt / steps); if (i === steps - 1) break }
        void a0
        this.pointer = { x: Math.sin(core.state.minuteAngle) * R * 0.8, y: -Math.cos(core.state.minuteAngle) * R * 0.8, down: true }
      } else if (grabbed && !released) { released = true; core.release(); this.pointer.down = false }
      ev = core.step(dt)
      return ev
    },
  }
}
