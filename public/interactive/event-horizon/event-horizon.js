{
'use strict'
/* ---------- content ---------- */
// older deleted lines, still circling in the outer disc
const LOST = ['draft_final_v7_real_final', 'sorry for the late reply', 'gym on monday', 'unsent, do not open', 'new year new me', 'passwords.txt', 'we should catch up soon', 'untitled folder 12', 'ideas for a podcast', 'per my last email', 'todo: write a todo', 'screenshot 2,481 of 9,000']
const HOLD = 3.4                                  // seconds of holding until the page is gone
const REWIND = 3.2                                // seconds of holding until it is whole again

const $ = s => document.querySelector(s), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = k => { k = clamp(k); return k * k * (3 - 2 * k) }
const host = $('#horizon'), cv = $('#c'), btn = $('#hold'), label = $('#label'), TAU = Math.PI * 2, CALM = matchMedia('(prefers-reduced-motion:reduce)').matches
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
if (!gl) label.style.whiteSpace = 'normal', label.textContent = 'This piece needs WebGL 2, which this browser has turned off.'; else {
const HDR = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float')
const small = Math.min(host.clientWidth, host.clientHeight) < 560, DISC = small ? 20000 : 38000, BLAST = small ? 22000 : 48000, STARS = small ? 900 : 2200

/* ---------- light bending ----------
   Rays around a black hole of radius 1 obey u'' = -u + 1.5u². Integrate them once and store, for a point at distance r and angle a
   from the viewer, how far from the centre its light arrives. Every character in the disc is placed with this table,
   which is why the far side of the disc stands up over the hole and a second thin image hugs its edge. */
const TW = 96, TH = 256, table = new Float32Array(TW * TH), uOf = i => lerp(1 / 60, 1 / 1.6, i / (TW - 1))
{
  const bs = []; for (let i = 0; i < 150; i++) bs.push(.02 + 2.578 * (1 - Math.pow(1 - i / 150, 1.8))); for (let i = 0; i <= 330; i++) bs.push(2.5981 + 1e-4 * Math.pow(9e5, i / 330))
  const M = bs.map(b => { const a = new Float32Array(TH), sub = 5, h = TAU / (TH - 1) / sub; let u = 0, v = 1 / b, st = 0; const f = u => -u + 1.5 * u * u
    for (let j = 1; j < TH; j++){ for (let s = 0; s < sub && !st; s++){ const k1 = f(u), k2 = f(u + h * v / 2), k3 = f(u + h * v / 2 + h * h * k1 / 4), k4 = f(u + h * v + h * h * k2 / 2); u += h * v + h * h * (k1 + k2 + k3) / 6; v += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6; if (u > 1) st = 1; else if (u < 0) st = 2 } a[j] = st === 1 ? 9 : st === 2 ? 0 : u } return a })
  for (let j = 0; j < TH; j++){ let n = 0; for (let i = TW - 1; i >= 0; i--){ const u = uOf(i); while (n < bs.length - 1 && M[n][j] >= u) n++; let b = bs[n]; if (n && M[n - 1][j] < 8) b = lerp(bs[n - 1], bs[n], (M[n - 1][j] - u) / (M[n - 1][j] - M[n][j] || 1)); table[j * TW + i] = j ? b * u : 0 } }
}
const bend = (r, a) => { const x = clamp((1 / r - 1 / 60) / (1 / 1.6 - 1 / 60)) * (TW - 1), y = clamp(a / TAU) * (TH - 1), i = Math.min(TW - 2, x | 0), j = Math.min(TH - 2, y | 0), fx = x - i, fy = y - j, T = (p, q) => table[q * TW + p]; return r * lerp(lerp(T(i, j), T(i + 1, j), fx), lerp(T(i, j + 1), T(i + 1, j + 1), fx), fy) }

/* ---------- shaders ---------- */
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
`, COMMON = `
uniform vec2 uRes; uniform vec2 uC; uniform float uU, uEl, uRoll, uT, uDpr; uniform sampler2D uTab; uniform float uK;
out vec2 vUv; out vec3 vCol; flat out float vLod;
const float PI = 3.14159265, TAU = 6.2831853;
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float bend(float r, float a){ float x = clamp((1. / r - 1. / 60.) / (1. / 1.6 - 1. / 60.), 0., 1.) * ${TW - 1}., y = clamp(a / TAU, 0., 1.) * ${TH - 1}.; ivec2 i = ivec2(min(x, ${TW - 2}.), min(y, ${TH - 2}.)); vec2 f = vec2(x, y) - vec2(i);
  return r * mix(mix(texelFetch(uTab, i, 0).r, texelFetch(uTab, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(uTab, i + ivec2(0, 1), 0).r, texelFetch(uTab, i + ivec2(1, 1), 0).r, f.x), f.y); }
vec3 world(float r, float p, float h){ float s = sin(uEl), c = cos(uEl); return vec3(r * cos(p), -r * sin(p) * s + h * c, r * sin(p) * c + h * s); }   // x right, y up, z to the viewer
uniform vec4 uCalm; uniform float uCalmK;
float calm(vec2 p){ vec2 d = abs(p - uCalm.xy) - uCalm.zw; return mix(1., smoothstep(-6., 26., max(d.x, d.y) / uDpr), uCalmK); }
vec2 roll(vec2 v){ float c = cos(uRoll), s = sin(uRoll); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
vec3 heat(float t){ // 0 ash, 1 blue-white
  vec3 c = mix(vec3(.10, .035, .02), vec3(.62, .17, .05), smoothstep(0., .3, t)); c = mix(c, vec3(1., .40, .11), smoothstep(.25, .55, t)); c = mix(c, vec3(1., .67, .32), smoothstep(.5, .80, t)); return mix(c, vec3(.86, .90, 1.), smoothstep(.84, 1.05, t)); }
void glyph(vec2 at, float px, float ang, vec2 st, float ch){
  vec2 q = vec2[4](vec2(-1, -1), vec2(1, -1), vec2(-1, 1), vec2(1, 1))[gl_VertexID]; vec2 o = q * .727 * px * st; float c = cos(ang), s = sin(ang); vec2 p = at + vec2(o.x * c - o.y * s, o.x * s + o.y * c);
  gl_Position = vec4(p / uRes * 2., 0., 1.); float i = ch - 32.; vUv = (vec2(mod(i, 16.), floor(i / 16.)) + .5 + vec2(q.x, -q.y) * .5) / vec2(16., 8.); }
void hide(){ gl_Position = vec4(9., 9., 0., 1.); vUv = vec2(0.); vCol = vec3(0.); vLod = 0.; }
`
const FS = HEAD + `in vec2 vUv; in vec3 vCol; flat in float vLod; uniform sampler2D uAtlas; out vec4 o; void main(){ float a = texture(uAtlas, vUv, vLod).r; o = vec4(vCol * a, 1.); }`

const VS_DISC = HEAD + `layout(location=0) in vec4 a; layout(location=1) in vec4 b;` + COMMON + `
uniform float uSpin, uCrush, uLife, uSec, uGain;
vec3 place(float r, float p, float h, out vec2 im){ vec3 P = world(r, p, h); float R = length(P), ang = acos(clamp(P.z / R, -1., 1.)); vec2 d = normalize(P.xy + vec2(1e-5, 0.)); im = uSec > .5 ? -d * bend(R, TAU - ang) : d * bend(R, ang); return P; }
void main(){
  float r0 = a.x, seed = a.w, spin = uSpin * 2.7 / pow(r0, 1.5), p = a.y + spin;
  float breathe = 1. + .012 * sin(uT * 1.3 + b.z * 40.), r = 2.25 + (r0 - 2.25) * breathe * (1. - .16 * uK); r = mix(r, .9, uCrush * smoothstep(1.35, .2, r0 / 26. + (1. - uCrush)));
  if (r < 1.65){ hide(); return; }
  float twist = uK * uK * 1.6 * smoothstep(20., 3., r0) + uCrush * 5. / sqrt(r0); p += twist;
  vec2 im, im2; vec3 P = place(r, p, a.z, im); place(r, p + .03, a.z, im2);
  vec2 s = roll(im) * uU, s2 = roll(im2) * uU, dir = s2 - s; float ang = atan(dir.y, dir.x), sq = clamp(length(dir) / (.03 * r * uU), .32, 1.25);
  // hot blue-white rim, gold, orange, then cold silver wisps
  float x = r0; vec3 col = heat(.80 - smoothstep(3., 13., x) * .56 - (h11(seed * 91.) - .5) * .16); col = mix(vec3(.70, .76, 1.), col, smoothstep(2.9, 3.7, x)); float cold = smoothstep(12., 17., x); col = mix(col, vec3(.42, .46, .56), cold);
  float I = smoothstep(2.35, 3.3, x) * (.20 + .62 * exp(-(x - 3.) * .26)) * smoothstep(26., 15., x); if (x < 3.4) I *= .55;
  I *= mix(.35, 1.9, b.w * b.w);                                           // some strands burn, some smoulder
  I *= .62 + .38 * sin(p * 3. - uSpin * .4 + b.z * 60.) + .25 * step(.985, h11(floor(uT * 7.) + seed * 977.)) * 4.;
  float beam = 1. + .42 * -cos(p) * cos(uEl); I *= beam * beam;             // the side turning towards you is brighter
  float near = P.z / 26., px = (b.y * (1. + near * .55)) * uDpr * sqrt(uU / uDpr / 38.);
  if (uSec > .5){ I *= .42 * smoothstep(16., 4., x); col = mix(col, vec3(.80, .86, 1.), .55); px *= .72; }
  I *= 1. + uK * .55 + uCrush * 1.1; I *= uLife > .999 ? 1. : smoothstep(0., .25, uLife * 1.25 - x / 26.);
  I *= uGain; vLod = clamp(near * 1.6 - .7, -.6, 1.4); I *= mix(.22, 1., calm(uC + s)); vCol = col * I; if (I < .006){ hide(); return; }
  glyph(uC + s, px, ang, vec2(sq, 1.), b.x);
}`

const VS_STAR = HEAD + `layout(location=0) in vec4 a; layout(location=1) in vec4 b;` + COMMON + `
uniform vec2 uLook; uniform float uShock;
void main(){
  vec2 q = a.xy * uRes * .62 + uLook * (12. + a.z * 60.) * uDpr - uC, w = normalize(q + 1e-4); float e = 2.75 * uU, d = length(q); float im = (d + sqrt(d * d + 4. * e * e)) * .5; if (d < e * .25){ hide(); return; }
  float mag = clamp(im / max(d, 1.), 1., 2.4), tw = .6 + .4 * sin(uT * (1. + a.w * 3.) + a.w * 80.), push = uShock > 0. ? exp(-pow((im / uU - uShock) / 2.2, 2.)) : 0.;
  vCol = mix(vec3(.75, .82, 1.), vec3(1., .82, .62), step(.72, a.w)) * (.10 + pow(b.y, 7.) * .8) * tw * mag * (1. + push * 6.); vLod = 0.;
  vCol *= calm(uC + w * im);
  glyph(uC + w * (im + push * uU * .9), (6. + pow(b.y, 6.) * 5.) * uDpr, atan(w.y, w.x) + PI * .5, vec2(1. + (mag - 1.) * 1.6, 1.), b.x);
}`

const VS_LETTER = HEAD + `layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; flat out float vSans;` + COMMON + `void main(){ vCol = b.rgb; vLod = -.5; vSans = c.z; glyph(a.xy, a.z, a.w, c.xy, b.a); }`

/* the eruption: a ragged ring in the disc plane, a shell around it, two jets, and slow embers. All of it has depth; some of it flies past you. */
const VS_BLAST = HEAD + `layout(location=0) in vec4 a; layout(location=1) in vec4 b;` + COMMON + `
uniform float uB, uFloat, uV; uniform vec2 uMouse;
vec3 fly(float t){
  float k = a.w; vec3 P;
  if (k < .42){                                                               // ragged ring, thrown out along the disc in threads
    float id = floor(a.x * 260.), ph = (id + .5 + (a.z - .5) * .5) / 260. * TAU, q = h11(id * 3.17 + 5.), fing = .62 + .26 * q + .16 * sin(ph * 5. + 1.) * sin(ph * 3.), lag = pow(a.y, 1.7);
    float v = 27. * fing * (1. - lag * (.35 + .45 * h11(id + 9.))), tr = v * (1. - exp(-1.05 * t)) / 1.05, w = ph + (1.1 - lag * .5) * (1. - exp(-1.2 * t)); P = world(1.4 + tr, w, (h11(id + 40.) - .5) * tr * .16 + (b.z - .5) * tr * .03); }
  else if (k < .80){                                                          // shell of comets, each with a tail
    float id = floor(a.x * 420.), z = h11(id * 1.7) * 2. - 1., q = sqrt(1. - z * z), ph = h11(id * 5.3 + 2.) * TAU; vec3 d = vec3(q * cos(ph), z, q * sin(ph)), n = vec3(a.z, b.z, h11(b.w * 99.)) - .5;
    float lag = pow(a.y, 1.5), v = (9. + 13. * pow(h11(id + 71.), 1.6)) * (1. - lag * .72); d = normalize(d + n * (.03 + lag * .10)); P = d * (1.1 + v * (1. - exp(-1.15 * t)) / 1.15); }
  else if (k < .90){ float sg = a.z < .5 ? 1. : -1., v = 40. * pow(a.y, .7), hh = 1. + v * (1. - exp(-1.1 * t)) / 1.1, w = floor(a.x * 3.) / 3. * TAU + hh * .42 - t * 2.4 + (b.z - .5) * .7; P = world((.25 + hh * .07) * (.75 + .4 * h11(b.w * 55.)), w, sg * hh); }
  else { float ph = a.x * TAU, z = a.y * 2. - 1., q = sqrt(1. - z * z); P = vec3(q * cos(ph), z, q * sin(ph)) * (1.5 + (2. + 6. * b.z) * (1. - exp(-.7 * t)) / .7); }
  float sat = smoothstep(.2, 3.4, t), g = min(t, 1.5) * .30 + sat * 1.5; P += g * vec3(sin(P.y * .55 + a.x * 9. + uT * .21 + t * .4), sin(P.z * .5 + a.y * 9. - uT * .17 - t * .3), sin(P.x * .5 + a.z * 9. + uT * .19 + t * .3));   // turbulence
  P += sat * 1.3 * vec3(sin(uT * (.10 + .16 * b.z) + a.x * 50.), sin(uT * (.09 + .15 * a.z) + a.y * 50.), sin(uT * (.08 + .14 * b.w) + a.z * 50.));   // each one wanders on its own
  float an = sat * .75 * sin(uFloat * .06) * (.7 + .5 * b.z), c = cos(an), s = sin(an); P.xz = vec2(P.x * c - P.z * s, P.x * s + P.z * c); return P; }
// winding back: take the point where it floats, read it in the plane of the disc, flatten it and let it orbit inwards. Near the hole it turns faster, so arms form.
vec3 wind(vec3 P, float v, float aim, out float r, out float arm){
  float S_ = sin(uEl), C_ = cos(uEl), u = P.x, w = -P.y * S_ + P.z * C_, n = P.y * C_ + P.z * S_, r0 = length(vec2(u, w)), p = atan(w, u), e = v * v * (3. - 2. * v);
  r = mix(r0, aim, pow(e, .85)); p += 1.1 * v * v + 7.5 * pow(v, 1.7) * (.55 + 2.6 / (1. + r * .42)) + .34 * sin(2. * p + 1.) * e; arm = pow(.5 + .5 * cos(2. * p + 5.5 * log(r)), 2.2); return world(r, p, n * pow(1. - e, 1.6) * (1. - .5 * e)); }
vec3 seen(vec3 P, float v){ float R = length(P); vec2 q = normalize(P.xy + 1e-5) * bend(max(R, 1.62), acos(clamp(P.z / R, -1., 1.))); return vec3(roll(q) * uU, 1. + P.z / 30.); }
vec3 proj(vec3 P){ float D = 27., z = D - P.z; if (z < 1.2) return vec3(0., 0., -1.); float f = D / z; vec2 q = P.xy * f; if (P.z < 0.){ float d = length(q) + 1e-4, e2 = min(-P.z, 14.) * .62; q *= (d + sqrt(d * d + 4. * e2)) * .5 / d; } return vec3(roll(q) * uU, f); }
void main(){
  float t = uB - a.z * .10; if (t <= 0.){ hide(); return; }
  float v = clamp(uV * 1.32 - .32 * fract(a.x * 7.13 + a.y * 3.7), 0., 1.), rr = 99., arm = 0., aim = b.z < .5 ? 1.2 : 3. + 10. * a.z * a.z; vec3 P0 = fly(t), s, s0;
  if (v > 0.){ float r2, a2; vec3 A = wind(P0, v, aim, rr, arm), B = wind(P0, max(0., v - .012), aim, r2, a2); float m = smoothstep(.10, .55, v); s = proj(A); s0 = proj(B); if (s.z < 0. || s0.z < 0.){ if (m < .5){ hide(); return; } s = seen(A, v); s0 = seen(B, v); } else { s = mix(s, seen(A, v), m); s0 = mix(s0, seen(B, v), m); } if (rr < 1.66 || v > .995){ hide(); return; } }
  else { s = proj(P0); s0 = proj(fly(max(0., t - .035))); } if (s.z < 0. || s0.z < 0.){ hide(); return; }
  if (abs(s.x + uC.x) > uRes.x * .56 || abs(s.y + uC.y) > uRes.y * .56){ hide(); return; }
  vec2 d = s.xy - s0.xy; float sp = length(d) / uDpr, near = s.z;
  float tail = pow(a.y, 1.5) * step(a.w, .8), hot = clamp(.24 + .42 * a.z * a.z + .80 * exp(-t * .55) - tail * .34 * exp(-t * .5) + .20 * (h11(b.w * 77.) - .4), 0., 1.); vec3 col = heat(hot * .95 + .03); col = mix(col, vec3(.50, .55, .68), smoothstep(1.2, 3.4, t) * step(.74, b.z));
  float I = (.46 + .74 * exp(-t * .9)) * (.10 + .90 * smoothstep(0., 1.1, t)) * (1. - tail * .40) * (.45 + 1.1 * b.w * b.w), fl = mix(h11(floor(uT * 12.) + b.w * 733.), .5 + .5 * sin(uT * (.5 + 1.6 * b.w) + a.x * 90.), smoothstep(.8, 2.4, t)); I *= .6 + .7 * fl; if (b.w > .965) I *= 3.2; if (a.w > .8 && a.w < .9) I *= .6;
  float blur = clamp((near - 1.7) * .9, 0., 3.4); I *= mix(1., .20, clamp(blur / 3., 0., 1.));                                                          // out of focus when close
  if (v > 0.){ hot = clamp(hot * .8 + v * .10 + .34 * smoothstep(13., 3., rr) * v, 0., .80); col = mix(col, heat(hot), smoothstep(0., .5, v)); I *= mix(1., (.10 + 1.25 * arm) * mix(.34, 1., smoothstep(2., 13., rr)), smoothstep(.10, .45, v)) * (1. - smoothstep(.78, 1., v)); }
  vec2 away = s.xy - uMouse; float rad = 110. * uDpr, m = exp(-dot(away, away) / (rad * rad)) * smoothstep(1., 3., t) * (1. - smoothstep(0., .3, v)); s.xy += normalize(away + 1e-3) * m * rad * .85; I *= 1. + m * 1.4;   // the cursor parts the cloud
  float px = b.y * pow(near, 1.1) * uDpr * sqrt(uU / uDpr / 38.); px = min(px, 92. * uDpr);
  float tumble = a.x * 40. + min(t, 3.) * (a.y - .5) * 5. + uT * (b.z - .5) * .5 * smoothstep(1., 3., t), along = atan(d.y, d.x), fast = max(smoothstep(3., 12., sp), smoothstep(.05, .3, v) * smoothstep(.4, 1.5, sp));
  vCol = col * I; vLod = blur; glyph(uC + s.xy, px, fast > .3 ? along : tumble, vec2(1. + min(sp * .05, 1.6) * fast, 1.), b.x);
}`

const VS_Q = HEAD + `out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`
const FS_BLUR = HEAD + `in vec2 uv; uniform sampler2D uTex; uniform vec2 uD; out vec4 o; void main(){ vec3 c = texture(uTex, uv).rgb * .227; c += (texture(uTex, uv + uD * 1.385).rgb + texture(uTex, uv - uD * 1.385).rgb) * .316; c += (texture(uTex, uv + uD * 3.231).rgb + texture(uTex, uv - uD * 3.231).rgb) * .0703; o = vec4(min(c, vec3(40.)), 1.); }`
const FS_OUT = HEAD + `in vec2 uv; uniform sampler2D uTex, uB1, uB2; uniform vec2 uRes, uC; uniform float uShock, uAmp, uFlash, uU, uHole; out vec4 o;
void main(){ vec2 p = (uv - .5) * uRes - uC; float d = length(p) / uU, w = uShock > 0. ? (d - uShock) / 1.5 : 9., bump = exp(-w * w) * uAmp; vec2 k = normalize(p + 1e-4) * bump * uU / uRes;
  vec3 c = vec3(texture(uTex, uv - k * .8).r, texture(uTex, uv - k).g, texture(uTex, uv - k * 1.2).b);
  vec3 g = texture(uB1, uv).rgb * .34 + texture(uB2, uv).rgb * .40; c += g * smoothstep(1.9, 2.75, d + (1. - uHole) * 9.) + g * .04;
  c += vec3(1., .66, .40) * uFlash * (1.8 * exp(-d * d * .16) + .42 * exp(-d * .20)); c += vec3(1., .62, .34) * pow(bump, 3.) * .02;
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 1.12)) + vec3(.008, .008, .011), 1.); }`

const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++){ const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type] }
  return { p, use(o){ gl.useProgram(p); for (const k in o){ const q = u[k]; if (!q) continue; q[1] === gl.FLOAT_VEC4 ? gl.uniform4f(q[0], ...o[k]) : q[1] === gl.FLOAT_VEC2 ? gl.uniform2f(q[0], o[k][0], o[k][1]) : q[1] === gl.SAMPLER_2D ? gl.uniform1i(q[0], o[k]) : gl.uniform1f(q[0], o[k]) } } } }
const FS_LETTER = HEAD + `in vec2 vUv; in vec3 vCol; flat in float vLod, vSans; uniform sampler2D uAtlas, uSans; out vec4 o; void main(){ float a = vSans > .5 ? texture(uSans, vUv, -.4).r : texture(uAtlas, vUv, vLod).r; o = vec4(vCol * a, 1.); }`
const pDisc = prog(VS_DISC, FS), pStar = prog(VS_STAR, FS), pLetter = prog(VS_LETTER, FS_LETTER), pBlast = prog(VS_BLAST, FS), pBlur = prog(VS_Q, FS_BLUR), pOut = prog(VS_Q, FS_OUT)

/* ---------- particles ---------- */
const mesh = (data, per, dyn) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); for (let i = 0; i < per; i++){ gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, per * 16, i * 16); gl.vertexAttribDivisor(i, 1) } return { v, b } }
let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, code = s => s.charCodeAt(0), any = s => code(s[R() * s.length | 0])
const disc = new Float32Array(DISC * 8)
for (let n = 0; n < DISC;){                       // strands: characters on one orbit, following each other like a line of text
  const q = R(), r = q < .07 ? 2.45 + R() * .8 : q < .80 ? 3 + Math.pow(R(), 1.45) * 11 : 11 + R() * 14, word = r > 8.5 && R() < .42, s = word ? LOST[R() * LOST.length | 0].replace(/ /g, ' ') + ' ' : '', len = word ? s.length : 6 + R() * (r < 7 ? 46 : 26) | 0, size = r < 3.3 ? 6.5 : r < 6 ? 8 + R() * 2 : word ? 10.5 + R() * 2 : 8 + R() * 3.5
  const p0 = R() * TAU, h = (R() + R() - 1) * .055 * r, bright = R(), id = R(), step = size * .62 / (38 * r), set = r < 3.4 ? '-=~' : r < 5 ? '=#%&8@$=~-' : r < 9 ? '=~-+*:-~=' : '-~.:-\'~'
  for (let i = 0; i < len && n < DISC; i++){ const c = word ? code(s[i]) : any(set); if (c === 32) continue; disc.set([r + (word ? 0 : (R() - .5) * .05), p0 + i * step, h, R(), c, size, id, bright], n++ * 8) }
}
const mDisc = mesh(disc, 2)
const stars = new Float32Array(STARS * 8); for (let i = 0; i < STARS; i++) stars.set([R() * 2 - 1, R() * 2 - 1, R(), R(), any('...··.\'`,.+*'.replace(/·/g, '.')), R(), 0, 0], i * 8); const mStar = mesh(stars, 2)
const bits = $('#page').textContent.replace(/[^!-~]/g, ''), blast = new Float32Array(BLAST * 8); for (let i = 0; i < BLAST; i++){ const k = R(); blast.set([R(), R(), R(), k, R() < .34 ? any(bits) : any(k < .42 ? '-=~+*:.#' : '.:*+\'`,-x%o'), 5.5 + Math.pow(R(), 3) * 9, R(), R()], i * 8) } const mBlast = mesh(blast, 2)
const GHOST = 5, MAXL = 900 * GHOST, lbuf = new Float32Array(MAXL * 12), mLetter = mesh(lbuf, 3, true)

/* ---------- textures ---------- */
const tex = (unit, make, f = gl.LINEAR, m = f) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); make(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t }
tex(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, TW, TH, 0, gl.RED, gl.FLOAT, table), gl.NEAREST)
const sheet = (unit, cell, font, base) => tex(unit, () => { const c = document.createElement('canvas'); c.width = cell * 16; c.height = cell * 8; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = font; g.textAlign = 'center'; for (let i = 0; i < 96; i++) g.fillText(i === 95 ? '’' : String.fromCharCode(32 + i), (i % 16 + .5) * cell, ((i / 16 | 0) + .5) * cell + base); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D) }, gl.LINEAR, gl.LINEAR_MIPMAP_LINEAR)
const atlas = () => { sheet(0, 96, '600 66px "Geist Mono",ui-monospace,Menlo,monospace', 22); sheet(7, 192, '400 132px Geist,system-ui,sans-serif', 44) }
let Q = 1, W = 0, H = 0, w = 0, h = 0, D = 1, T = {}
const target = (unit, tw, th) => { const old = T[unit]; if (old){ gl.deleteTexture(old.t); gl.deleteFramebuffer(old.f) } const t = tex(unit, () => HDR ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, tw, th, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); T[unit] = { t, f, w: tw, h: th } }

/* ---------- layout ---------- */
let calm = [0, 0, 0, 0], letters = [], U0 = 38, cy0 = 0
function size(){
  const d = Math.min(small ? 2 : 1.75, devicePixelRatio || 1) * (Q < .7 ? .75 : 1); if (host.clientWidth === w && host.clientHeight === h && d === D && W) return
  w = host.clientWidth; h = host.clientHeight; D = d; W = cv.width = Math.round(w * D); H = cv.height = Math.round(h * D); target(2, W, H); target(3, W >> 2, H >> 2); target(4, W >> 2, H >> 2); target(5, W >> 4, H >> 4); target(6, W >> 4, H >> 4)
  U0 = Math.min(w * .064, h * .041); cy0 = -h * (w < 720 ? .205 : .215); collect()
  const q = U0 * 3.1 * 2; btn.style.width = btn.style.height = q + 'px'; btn.style.left = w / 2 - q / 2 + 'px'; btn.style.top = h / 2 - cy0 - q / 2 + 'px'
}

/* ---------- the page as matter ----------
   Text is split into characters and every solid shape (logo, menu, buttons) into a grid of glyphs. Each piece knows where it belongs,
   so the real page stays real HTML until the moment a piece lets go, and takes over again when it is back in place. */
const page = $('#page'), solids = [...page.querySelectorAll('[data-el]')], fades = [...page.querySelectorAll('[data-fade]')]
for (const el of page.querySelectorAll('[data-t]')){ const say = el.innerText.replace(/\s+/g, ' ').trim(); const walk = n => { for (const c of [...n.childNodes]) if (c.nodeType === 3){ const f = document.createDocumentFragment(); for (const word of c.data.split(/(\s+)/)){ if (!word) continue; if (/^\s+$/.test(word)){ f.append(' '); continue } const b = document.createElement('span'); b.className = 'w'; for (const ch of word){ const s = document.createElement('span'); s.dataset.c = ''; s.textContent = ch; b.append(s) } f.append(b) } c.replaceWith(f) } else if (c.nodeType === 1) walk(c) }
  walk(el); if (el.matches('a')) el.setAttribute('aria-label', say); else { const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.append(...el.childNodes); const r = document.createElement('span'); r.className = 'sr'; r.textContent = say; el.append(r, s) } }
const chars = [...page.querySelectorAll('[data-c]')]
const inside = { btn: (x, y, W, H) => { const r = H / 2, q = Math.max(0, Math.abs(x) - (W / 2 - r)); return Math.hypot(q, y) < r - 2 }, pill: (x, y, W, H) => inside.btn(x, y, W, H),
  logo: (x, y, W) => { const u = (x / W + .5) * 100, v = (y / W + .5) * 100; return u < 32 ? v < 29.5 + u * .6 || v > 77.4 - u * .72 : u > 36 && (v < 48.4 - (u - 36) * .32 && v > 48.4 - (u - 36) * 1.47 || v > 54.6 + (u - 36) * .27 && v < 54.6 + (u - 36) * 1.34) } }
function collect(){
  const O = host.getBoundingClientRect(), box = el => { const r = el.getBoundingClientRect(); return { left: r.left - O.left, top: r.top - O.top, width: r.width, height: r.height } }
  letters = []; const H1 = page.querySelector('h1')
  for (const el of chars){ el.style.visibility = ''; const r = box(el), cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), ch = el.textContent, head = H1.contains(el), g = head ? lerp(1, .80, clamp((r.left - w / 2) / (fs * 5.2) + .35)) : 0
    if (head) el.style.color = `rgb(${g * 255 | 0},${g * 255 | 0},${g * 255 | 0})`
    letters.push({ el, c: ch === '’' ? 127 : ch.charCodeAt(0), sans: 1, x: r.left + r.width / 2 - w / 2, y: h / 2 - (r.top + (r.height - fs * 1.3) / 2 + fs * (1.005 - .333)), fs, col: head ? g : parseInt(cs.color.slice(4)) / 255, big: head ? 1.5 : 1 }) }
  for (const el of solids){ const r = box(el), kind = el.dataset.el, W = r.width, H = r.height, gx = kind === 'logo' ? 4.6 : 7, gy = kind === 'logo' ? 5.4 : 8.5, X = r.left + W / 2 - w / 2, Y = h / 2 - r.top - H / 2; el.kids = []
    for (let y = -Math.floor(H / 2 / gy) * gy; y <= H / 2; y += gy) for (let x = -Math.floor(W / 2 / gx) * gx; x <= W / 2; x += gx) if (inside[kind](x, y, W, H)){ const o = { c: any(kind === 'pill' ? '-=:+~' : '#@%&8$=0'), sans: 0, x: X + x, y: Y - y, fs: kind === 'logo' ? 8 : 11, col: kind === 'pill' ? .20 : kind === 'logo' ? .8 : lerp(1, .8, clamp(x / W * 2)), big: 1, solid: el }; letters.push(o); el.kids.push(o) } }
  { const t = letters.filter(o => o.el && o.el.closest('.hero')), l = Math.min(...t.map(o => o.x)) - 14, r = Math.max(...t.map(o => o.x)) + 14, top = Math.max(...t.map(o => o.y + o.fs * .7)), bot = Math.min(...t.map(o => o.y - o.fs * .8)); calm = [(l + r) / 2 * D, (top + bot) / 2 * D, (r - l) / 2 * D, (top - bot) / 2 * D] }
  const ds = letters.map(o => Math.hypot(o.x, o.y - cy0)), a = Math.min(...ds), b = Math.max(...ds)
  letters.forEach((o, i) => { o.s = R(); o.d = (ds[i] - a) / (b - a); o.r = 9 + 5 * o.d + o.s * 2; o.a = Math.PI * 1.5 + clamp(o.x / (w * .5), -1, 1) * 1.1; const t = R() * TAU, m = Math.sqrt(R()); o.fx = Math.cos(t) * m * w * .47; o.fy = Math.sin(t) * m * h * .45; o.fz = .8 + R() * (o.big > 1 ? 1.1 : .7); o.gone = false })
}

/* ---------- state ---------- */
const S = { t: 0, mode: 'live', k: 0, kv: 0, crush: 0, b: 0, life: 1, ghost: 0, v: 0, fl: 0, spin: 40, rate: 1, el: .30, roll: .40, zoom: 1, cy: 0, flash: 0, shake: 0, lx: 0, ly: 0, mx: 0, my: 0, px: -9e3, py: -9e3, over: false, holding: false, fresh: true }
const FAR = 4
const say = s => { if (label.textContent !== s) label.textContent = s }, mode = m => { S.mode = m; const g = m === 'gone'; btn.classList.toggle('all', g); page.inert = m !== 'live'; btn.setAttribute('aria-label', g ? 'Hold to bring the page back' : 'Hold the black hole to pull the page in'); say(g ? 'Hold to bring it back' : 'Hold the black hole') }
const press = () => { S.holding = true }, let_go = () => { S.holding = false }
btn.addEventListener('pointerdown', e => { if (e.button) return; btn.setPointerCapture(e.pointerId); press() }); for (const n of ['pointerup', 'pointercancel', 'blur']) btn.addEventListener(n, let_go)
btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat){ e.preventDefault(); press() } }); btn.addEventListener('keyup', let_go); btn.addEventListener('contextmenu', e => e.preventDefault())
host.addEventListener('pointermove', e => { const O = host.getBoundingClientRect(), X = e.clientX - O.left, Y = e.clientY - O.top; S.mx = X / w * 2 - 1; S.my = Y / h * 2 - 1; const x = X - w / 2, y = h / 2 - Y; if (S.px < -5e3){ S.px = x; S.py = y } S.tx = x; S.ty = y; S.over = Math.hypot(x, y - cy0) < U0 * 4 }); host.addEventListener('pointerleave', () => { S.mx = S.my = 0; S.over = false; S.px = S.py = S.tx = S.ty = -9e3 })

function step(dt){
  S.t += dt; const ease = r => 1 - Math.exp(-dt * r)
  if (S.mode === 'live'){
    if (S.holding){ S.kv = 0; S.k = Math.min(1, S.k + dt / HOLD); if (S.k >= 1) mode('crush') } else { S.kv += (-15 * S.k - 7 * S.kv) * dt; S.k = Math.max(0, S.k + S.kv * dt) }
    S.life = 1; S.crush = Math.max(0, S.crush - dt * 3)
  } else if (S.mode === 'crush'){ S.crush += dt / .62; if (S.crush >= 1){ S.crush = 1; S.b = 0; S.flash = S.shake = 1; S.holding = false; mode('gone') } }
  else if (S.mode === 'gone'){                                                     // it floats for as long as you leave it; holding runs time backwards
    S.k = Math.max(0, S.k - dt * 1.2); S.crush = 0; S.fl += dt
    S.b += dt * clamp((FAR - S.b) * 1.2)
    if (S.holding){ S.v = Math.min(1, S.v + dt / REWIND * (.55 + .9 * smooth(S.v * 3))); if (S.v >= 1){ S.v = 0; S.b = 0; S.holding = false; S.k = 1; S.crush = 0; S.shake = .3; mode('return') } } else S.v = Math.max(0, S.v - dt * (.25 + S.v * .9))
    S.life = S.mode === 'gone' ? clamp((S.v - .30) / .66) : 1
  } else if (S.mode === 'return'){ S.crush = Math.max(0, S.crush - dt / .7); S.life = 1; S.k -= dt * (.15 + .33 * smooth((1 - S.k) * 5)); if (S.k <= 0){ S.k = 0; S.kv = 0; S.fl = 0; mode('live') } }
  const k = S.k, gone = S.mode === 'gone', near = S.over && !gone ? 1 : 0, back = gone && S.holding ? 1 : 0, V = smooth(S.v)
  S.ghost += ((gone && S.b > .8 ? (.5 + back * .8) * (1 - S.life) : 0) - S.ghost) * ease(1.6)
  S.rate += ((gone ? .7 + back * 5 : 1 + near * .5 + k * k * 5 + S.crush * 9) - S.rate) * ease(3); S.spin += dt * S.rate
  S.lx += (S.mx - S.lx) * ease(3); S.ly += (S.my - S.ly) * ease(3); if (S.px > -5e3){ S.px += (S.tx - S.px) * ease(7); S.py += (S.ty - S.py) * ease(7) }
  const el = gone ? lerp(.62, .83, V) : .29 + near * .04 + .54 * smooth(k * 1.05) + .025 * Math.sin(S.t * .3)
  S.el += (clamp(el + S.ly * .10, .03, 1.2) - S.el) * ease(gone ? 1.2 : 3.2); S.roll += (.38 + .08 * smooth(k) - S.lx * .10 + .02 * Math.sin(S.t * .23) - S.roll) * ease(3)
  S.zoom += ((gone ? lerp(.92, 1.26, V) : 1 + near * .03 + .26 * smooth(k) - S.crush * .12) - S.zoom) * ease(gone ? 3 : 4)
  S.cy += ((gone ? smooth((S.b - .3) / 2.4) * -cy0 * .95 * (1 - V) : 0) - S.cy) * ease(gone ? 2.2 : 5)      // the camera drifts to the middle of the cloud
  S.flash *= Math.exp(-dt * 4.2); S.shake *= Math.exp(-dt * 3.4)
  const busy = S.mode === 'crush' || S.mode === 'return' || S.holding || k > .02, op = busy ? '0' : '1'; if (label.style.opacity !== op) label.style.opacity = op
}

/* ---------- draw ---------- */
function orbit(o, k, U){                                                          // a letter's place on its way in, seen through the same bent light
  const r = Math.max(1.62, o.r * Math.pow(1 - k, .8) + 1.55), p = o.a + 9.5 * Math.pow(k, 1.7) + k * 1.2, s = Math.sin(S.el), c = Math.cos(S.el), x = r * Math.cos(p), Y = -r * Math.sin(p) * s, z = r * Math.sin(p) * c, d = Math.hypot(x, Y) + 1e-5, b = bend(r, Math.acos(clamp(z / r, -1, 1))), X = x / d * b, Q = Y / d * b, cr = Math.cos(S.roll), sr = Math.sin(S.roll)
  return [(X * cr - Q * sr) * U, (X * sr + Q * cr) * U, r, z]
}
function draw(){
  const U = U0 * S.zoom, sh = S.shake * 9 + (S.mode === 'live' ? S.k ** 3 * 2.2 : S.mode === 'crush' ? 3 : S.mode === 'gone' && S.holding ? 1.6 * S.v ** 3 : 0), cx = Math.sin(S.t * 71) * sh, cy = cy0 + S.cy + Math.cos(S.t * 83) * sh
  const wave = S.mode === 'gone' && S.b < 2.4 ? 1.5 + 27 * (1 - Math.exp(-1.15 * S.b)) : 0
  const base = { uRes: [W, H], uC: [cx * D, cy * D], uU: U * D, uEl: S.el, uRoll: S.roll, uT: S.t, uDpr: D, uTab: 1, uAtlas: 0, uK: smooth(Math.max(S.k, S.v)), uCalm: calm, uCalmK: S.mode === 'gone' || S.mode === 'crush' ? 0 : 1 - smooth(S.k * 2.5) }
  // letters
  let n = 0; const put = (o, x, y, size, rot, I, hot, sx, sy) => { lbuf.set([x * D, y * D, size * D, rot, I, I * lerp(1, .70, hot), I * lerp(1, .40, hot), o.c, sx, sy, o.sans, 0], n++ * 12) }
  const alive = S.mode !== 'gone', tremble = S.mode === 'live' && S.k > 0 ? S.k * 2.4 : 0
  for (const o of letters){ let out = true
    if (alive) for (let g = 0; g < GHOST; g++){
      const q = clamp(S.k * 1.74 - o.d * .60 - o.s * .10 - .02 - g * .011 * clamp(S.k * 5)); if (q <= 0){ if (!g) out = false; break } if (q >= .995) continue
      const m = smooth(q * 2.1), [ox, oy, r, z] = orbit(o, q, U), [ox2, oy2] = orbit(o, Math.min(.999, q + .012), U)
      let dir = Math.atan2(oy2 - oy, ox2 - ox); dir -= Math.round(dir / TAU) * TAU
      const speed = Math.hypot(ox2 - ox, oy2 - oy), hot = smooth(q * 1.5), fade = (g ? .42 * (1 - g / GHOST) * smooth(q * 12) : 1) * (1 - smooth((q - .93) / .06)), to = (11 + (o.big - 1) * 9 + clamp(z / 26 + .3, 0, .6) * 6) * (o.solid ? .8 : 1)
      put(o, lerp(o.x, cx + ox, m), lerp(o.y, cy + oy, m), lerp(o.fs, to, m), dir * m, lerp(1.15 * o.col, (2 * hot + .7) * (.45 + .55 * o.col), m) * fade, hot, 1 + m * clamp(speed / 26, 0, 1.5), 1 - m * .15)
    } else if (!o.solid || o.s < .25){                                              // afterwards the page's own letters hang among the debris
      const e = 1 - Math.exp(-1.25 * Math.max(0, S.b - o.s * .15)), T = S.t, a = 1 - Math.exp(-S.b * 1.5), dx = Math.sin(T * (.16 + o.s * .14) + o.s * 40) * 26 * a, dy = Math.sin(T * (.13 + o.s * .17) + o.s * 90) * 22 * a, sw = (1 - e) * 2.2, x0 = o.fx * e, y0 = o.fy * e - cy0 * 0, c = Math.cos(sw), s = Math.sin(sw)
      let x = cx * 1 + x0 * c - y0 * s + dx + S.lx * -18 * o.fz, y = cy + x0 * s + y0 * c + dy + S.ly * 14 * o.fz; const ax = x - S.px, ay = y - S.py, f = Math.exp(-(ax * ax + ay * ay) / 16900) * a, al = Math.hypot(ax, ay) + 1; x += ax / al * f * 95; y += ay / al * f * 95
      let size = (o.big > 1 ? o.fs * .62 : 14) * o.fz * (.35 + .65 * e); const vi = clamp(S.v * 1.25 - o.s * .25)
      if (vi > 0){ if (vi > .985){ o.off = true; if (o.el && !o.gone){ o.gone = true; o.el.style.visibility = 'hidden' } continue }
        for (let g = 0; g < 4; g++){ const q = Math.max(0, vi - g * .012), m = smooth(q * 2.4), [ox, oy] = orbit(o, q, U), [ox2, oy2] = orbit(o, Math.min(.999, q + .012), U), hot = smooth(q * 1.4), dir = Math.atan2(oy2 - oy, ox2 - ox); put(o, lerp(x, cx + ox, m), lerp(y, cy + oy, m), lerp(size, o.big > 1 ? 20 : 12, m), dir * m, (.75 + 1.5 * hot) * (.3 + .7 * o.col) * (g ? .4 * (1 - g / 4) * m : 1) * (1 - smooth((vi - .92) / .06)), lerp(o.s > .55 ? .5 : .08, .8, hot), 1 + m * .5, 1) }
        o.off = true; if (o.el && !o.gone){ o.gone = true; o.el.style.visibility = 'hidden' } continue }
      put(o, x, y, size, Math.sin(T * (.12 + o.s * .1) + o.s * 60) * (.5 + o.s) * a + (1 - e) * 6, (.75 + 1.3 * (1 - e)) * (.3 + .7 * o.col), lerp(.85, o.s > .55 ? .5 : .08, e), 1, 1)
    }
    if (o.el && o.gone !== out){ o.gone = out; o.el.style.visibility = out ? 'hidden' : '' } o.off = out }
  // solid shapes hand over to their glyphs just as the first of them lets go
  for (const el of solids){ let f = 1; if (!alive) f = 0; else { let lead = 9; for (const o of el.kids) lead = Math.min(lead, o.d * .60 + o.s * .10 + .02); f = 1 - smooth((S.k * 1.74 - lead + .05) / .06) * smooth(S.k * 25); if (f < 1) for (const o of el.kids) if (!o.off) put(o, o.x, o.y, o.fs, 0, 1.15 * o.col * (1 - f), 0, 1, 1) } if (el.f !== f){ el.f = f; el.style.opacity = f; const b = el.parentNode.querySelector('[data-fade]'); if (b) b.style.opacity = f } }
  const shk = tremble ? `translate(${(Math.sin(S.t * 61) * tremble).toFixed(2)}px,${(Math.cos(S.t * 73) * tremble).toFixed(2)}px)` : ''; if (page.style.transform !== shk) page.style.transform = shk
  gl.bindFramebuffer(gl.FRAMEBUFFER, T[2].f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE)
  const go = (p, m, u, c) => { p.use({ ...base, ...u }); gl.bindVertexArray(m.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c) }
  go(pStar, mStar, { uLook: [-S.lx, S.ly], uShock: wave }, STARS)
  if (S.life > .01 && S.crush < 1){ const u = { uSpin: S.spin, uCrush: S.crush, uLife: S.life, uGain: 1 }; go(pDisc, mDisc, { ...u, uSec: 1 }, DISC * .5 * Q | 0); go(pDisc, mDisc, { ...u, uSec: 0 }, DISC * Q | 0) }
  if (S.ghost > .01) go(pDisc, mDisc, { uSpin: S.spin, uCrush: 0, uLife: 1, uGain: S.ghost, uSec: 1 }, DISC * .5 * Q | 0)     // a faint ring marks where the hole still is
  if (S.b > 0) go(pBlast, mBlast, { uB: S.b, uFloat: S.fl, uV: S.v, uMouse: [(S.px - cx) * D, (S.py - cy) * D] }, BLAST * Q | 0)
  if (n){ gl.bindBuffer(gl.ARRAY_BUFFER, mLetter.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, lbuf, 0, n * 12); go(pLetter, mLetter, { uSans: 7 }, n) }
  // glow
  gl.disable(gl.BLEND); const pass = (from, to, x, y) => { const t = T[to]; gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); pBlur.use({ uTex: from, uD: [x / t.w, y / t.h] }); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  pass(2, 3, 1, 0); pass(3, 4, 0, 1); pass(4, 3, 1.6, 0); pass(3, 4, 0, 1.6); pass(4, 5, 1, 0); pass(5, 6, 0, 1); pass(6, 5, 2, 0); pass(5, 6, 0, 2)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); pOut.use({ ...base, uTex: 2, uB1: 4, uB2: 6, uShock: wave, uAmp: 1.4 * Math.exp(-S.b * 1.3) * smooth(S.b / .35), uFlash: S.flash * .8, uHole: S.b > 0 && S.b < 1.2 ? 1 - S.b / 1.2 > .5 ? 0 : 1 : 1 }); gl.drawArrays(gl.TRIANGLES, 0, 3)
}
Promise.all([document.fonts.load('600 66px "Geist Mono"'), document.fonts.load('400 64px Geist'), document.fonts.load('700 20px Geist')]).catch(() => 0).then(() => { atlas(); size(); let prev = performance.now(), slow = 0; 
  let seen = true; new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting }).observe(host)      // rests while scrolled out of view
  const tick = now => { const raw = now - prev, dt = Math.min(1 / 30, raw / 1000); prev = now; if (raw < 200){ slow = slow * .96 + raw * .04; if (slow > 25 && Q > .4){ Q -= .15; slow = 12 } }   // too heavy for this machine: fewer characters
    if (dt > 0 && seen){ size(); step(dt); draw() } requestAnimationFrame(tick) }; requestAnimationFrame(tick) })
}
}
