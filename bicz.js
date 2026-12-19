'use strict';
// The whip itself: a rope of points pulled by the cursor, drawn on a
// see-through layer over the desktop. Swing it hard and it cracks.

const cv = document.getElementById('c');
const g = cv.getContext('2d');
const U = 1.25;
let W = 0, H = 0;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- sound ----------
// Everything is made here from noise, so there are no sound files to ship.
// A crack is never the same twice: pitch, sharpness and tail are drawn anew,
// some come doubled, and the hardest ones get a gunshot-like thump.
let ac = null;
let out = null;
let noise = null;
let sound = true;

function audio() {
  if (!ac) {
    ac = new AudioContext();
    out = ac.createGain();
    out.connect(ac.destination);
    // a short slap-back echo, as off a wall
    const delay = ac.createDelay(0.5), fb = ac.createGain(), damp = ac.createBiquadFilter();
    delay.delayTime.value = 0.13;
    fb.gain.value = 0.28;
    damp.type = 'lowpass';
    damp.frequency.value = 2400;
    out.connect(delay); delay.connect(damp); damp.connect(fb); fb.connect(delay); damp.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

function noiseBurst(t, dur, filterType, freq, q, vol, rate, freqEnd) {
  const src = ac.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = rate;
  const f = ac.createBiquadFilter();
  f.type = filterType;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
  const gn = ac.createGain();
  gn.gain.setValueAtTime(0.0001, t);
  gn.gain.exponentialRampToValueAtTime(vol, t + (filterType === 'bandpass' ? dur * 0.45 : 0.002));
  gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(gn).connect(out);
  src.start(t, Math.random() * 0.5, dur + 0.05);
}

function thump(t, from, vol) {
  const o = ac.createOscillator(), og = ac.createGain();
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
  og.gain.setValueAtTime(vol, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + 0.13);
}

function oneCrack(t, vol, heavy) {
  const kind = Math.random();
  const rate = rnd(0.8, 1.35);
  if (kind < 0.4) {            // dry snap
    noiseBurst(t, rnd(0.05, 0.09), 'highpass', rnd(1800, 2600), 0.7, vol, rate);
  } else if (kind < 0.75) {    // full leather crack
    noiseBurst(t, rnd(0.12, 0.2), 'highpass', rnd(1000, 1600), 0.7, vol * 0.9, rate);
    noiseBurst(t, 0.03, 'bandpass', rnd(3500, 5000), 2, vol * 0.7, rate);
  } else {                     // ringing crack
    noiseBurst(t, rnd(0.14, 0.22), 'bandpass', rnd(2200, 3200), 3.5, vol * 1.3, rate, 900);
    noiseBurst(t, 0.04, 'highpass', 2500, 0.7, vol * 0.8, rate);
  }
  thump(t, heavy ? 260 : rnd(150, 210), (heavy ? 0.8 : 0.45) * vol);
}

function crackSound(vol, heavy) {
  if (!sound) return;
  const t = audio().currentTime;
  oneCrack(t, vol, heavy);
  if (heavy || Math.random() < 0.25) oneCrack(t + rnd(0.055, 0.09), vol * 0.6, false);   // the tip bites twice
}

// the lash cutting the air, for a swing too weak to crack
function swishSound(vol) {
  if (!sound) return;
  const t = audio().currentTime;
  const up = Math.random() < 0.5;
  noiseBurst(t, rnd(0.16, 0.26), 'bandpass', up ? rnd(500, 800) : rnd(1800, 2600), 2.5, 0.22 * vol, rnd(0.9, 1.2), up ? rnd(1800, 2600) : rnd(500, 800));
}

// ---------- whip ----------
const N = 30;
const STEP = 1 / 120;
const mouse = { x: 0, y: 0 };
const hand = { x: 0, y: 0 };      // smoothed cursor
const trail = { x: 0, y: 0 };     // lags behind the hand, gives the handle its direction
let dirX = 0.5, dirY = -0.86;
const pts = [];
let tipSpeed = 0;
let lastCrack = 0;
let lastSwish = 0;
let cracks = 0;
let placed = false;

const segLen = (i) => (12.5 - i * 0.22) * U;

function place(x, y) {
  mouse.x = hand.x = x; mouse.y = hand.y = y;
  trail.x = x - 20; trail.y = y + 30;
  pts.length = 0;
  for (let i = 0; i < N; i++) pts.push({ x, y: y + i * 6, px: x, py: y + i * 6, v: 0 });
}
place(W / 2, H / 2);

window.bicz.onCursor((p) => {
  if (!placed) { placed = true; place(p.x, p.y); }
  mouse.x = p.x; mouse.y = p.y;
});
window.bicz.onSound((on) => { sound = on; });
window.bicz.onShown((on) => { if (on) placed = false; });

function stepWhip() {
  hand.x += (mouse.x - hand.x) * 0.4;
  hand.y += (mouse.y - hand.y) * 0.4;
  trail.x += (hand.x - trail.x) * 0.05;
  trail.y += (hand.y - trail.y) * 0.05;
  const dx = hand.x - trail.x, dy = hand.y - trail.y, dl = Math.hypot(dx, dy);
  if (dl > 8) {
    dirX += (dx / dl - dirX) * 0.25;
    dirY += (dy / dl - dirY) * 0.25;
    const n = Math.hypot(dirX, dirY) || 1;
    dirX /= n; dirY /= n;
  }
  const hl = 62 * U;

  for (let i = 1; i < N; i++) {
    const p = pts[i];
    const vx = (p.x - p.px) * 0.993, vy = (p.y - p.py) * 0.993;
    p.px = p.x; p.py = p.y;
    p.x += vx;
    p.y += vy + 1500 * STEP * STEP;
  }
  pts[0].x = hand.x + dirX * hl;
  pts[0].y = hand.y + dirY * hl;
  for (let k = 0; k < 16; k++) {
    for (let i = 1; i < N; i++) {
      const a = pts[i - 1], b = pts[i];
      const ex = b.x - a.x, ey = b.y - a.y;
      const d = Math.hypot(ex, ey) || 0.0001;
      const diff = (d - segLen(i)) / d;
      if (i === 1) { b.x -= ex * diff; b.y -= ey * diff; }
      else {
        a.x += ex * diff * 0.5; a.y += ey * diff * 0.5;
        b.x -= ex * diff * 0.5; b.y -= ey * diff * 0.5;
      }
    }
  }
  const tip = pts[N - 1];
  tipSpeed = Math.hypot(tip.x - tip.px, tip.y - tip.py) / STEP;
}

// ---------- effects ----------
const popups = [];
const sparks = [];
const SHOUTS = ['FASTER!', 'SZYBCIEJ!', 'DO ROBOTY!', 'SHIP IT!', 'ZAPIERDALAJ!', 'NIE ŚPIJ!', 'FASTER!!!', 'DEADLINE!', 'JESZCZE RAZ!', 'ULTRATHINK!', 'PISZ TEN KOD!'];

function crack(x, y, speed) {
  cracks += 1;
  const strength = clamp(speed / 6000, 0.6, 1);
  crackSound(strength, speed > 9000);
  for (let i = 0; i < 14; i++) {
    const a = rnd(0, Math.PI * 2), s = rnd(120, 560);
    sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: rnd(0.3, 0.7), r: rnd(2, 5) * U });
  }
  popups.push({ text: pick(SHOUTS), x, y: y - 24, vy: -170, life: 1, rot: rnd(-0.22, 0.22), size: 34 + strength * 22, hot: speed > 9000 });
  if (popups.length > 12) popups.shift();
}

// ---------- drawing ----------
function drawWhip() {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const pass = (extra, color) => {
    for (let i = 1; i < N; i++) {
      const a = pts[i - 1], b = pts[i];
      g.strokeStyle = typeof color === 'function' ? color(i) : color;
      g.lineWidth = (6.4 - (i / N) * 5.2) * U + extra;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
  };
  // a pale edge under a dark one, so the lash shows on any background
  pass(3.4, 'rgba(255,255,255,0.8)');
  pass(1.6, '#150c06');
  pass(0, (i) => (i > N - 4 ? '#f3e3bf' : i % 2 ? '#7a4a24' : '#5e3718'));

  const bx = hand.x - dirX * 20 * U, by = hand.y - dirY * 20 * U;
  const ex = pts[0].x, ey = pts[0].y;
  const line = (w, color) => { g.strokeStyle = color; g.lineWidth = w * U; g.beginPath(); g.moveTo(bx, by); g.lineTo(ex, ey); g.stroke(); };
  line(15, 'rgba(255,255,255,0.8)');
  line(12, '#150c06');
  line(9, '#2e1b0f');
  g.strokeStyle = '#c9974a'; g.lineWidth = 9 * U; g.lineCap = 'butt';
  for (const f of [0.12, 0.3, 0.92]) {
    g.beginPath();
    g.moveTo(bx + (ex - bx) * f, by + (ey - by) * f);
    g.lineTo(bx + (ex - bx) * (f + 0.045), by + (ey - by) * (f + 0.045));
    g.stroke();
  }
  g.fillStyle = '#c9974a';
  g.beginPath(); g.arc(bx, by, 6.5 * U, 0, Math.PI * 2); g.fill();
}

function drawEffects(dt) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.life -= dt;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    g.globalAlpha = Math.min(1, s.life * 3);
    g.fillStyle = '#1b1410';
    g.beginPath(); g.arc(s.x, s.y, s.r + 1.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill();
  }
  g.textAlign = 'center';
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.life -= dt * 1.1;
    if (p.life <= 0) { popups.splice(i, 1); continue; }
    p.y += p.vy * dt; p.vy *= 0.94;
    const grow = 1 + Math.max(0, p.life - 0.85) * 4;
    g.save();
    g.translate(clamp(p.x, 120, W - 120), Math.max(50, p.y));
    g.rotate(p.rot);
    g.scale(grow, grow);
    g.globalAlpha = Math.min(1, p.life * 2.5);
    g.font = `${p.size}px Impact, "Arial Black", sans-serif`;
    g.lineWidth = p.size * 0.16;
    g.lineJoin = 'round';
    g.strokeStyle = '#000';
    g.strokeText(p.text, 0, 0);
    g.fillStyle = p.hot ? '#ffd23f' : '#ffffff';
    g.fillText(p.text, 0, 0);
    g.restore();
  }
  g.globalAlpha = 1;
}

// ---------- loop ----------
let last = performance.now();
let acc = 0;
let hintT = 6;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  acc += dt;
  let peak = 0;
  while (acc >= STEP) { stepWhip(); acc -= STEP; peak = Math.max(peak, tipSpeed); }

  if (peak > 3600 && now - lastCrack > 260) {
    lastCrack = now;
    crack(pts[N - 1].x, pts[N - 1].y, peak);
  } else if (peak > 1500 && now - lastSwish > 320 && now - lastCrack > 200) {
    lastSwish = now;
    swishSound(clamp(peak / 3600, 0.4, 1));
  }

  g.clearRect(0, 0, W, H);
  drawWhip();
  drawEffects(dt);

  if (hintT > 0) {
    hintT -= dt;
    g.globalAlpha = clamp(hintT, 0, 1);
    g.font = '600 15px "Segoe UI", sans-serif';
    const msg = 'Bicz włączony. Machnij mocno myszką.  Ctrl+Shift+B chowa, Ctrl+Shift+Q zamyka.';
    const w = g.measureText(msg).width + 36;
    const hx = clamp(hand.x, w / 2 + 10, W - w / 2 - 10), hy = clamp(hand.y - 150, 20, H - 60);
    g.fillStyle = 'rgba(20,14,10,0.9)';
    g.beginPath(); g.roundRect(hx - w / 2, hy, w, 38, 19); g.fill();
    g.fillStyle = '#fff8ec';
    g.textAlign = 'center';
    g.fillText(msg, hx, hy + 25);
    g.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__biczState = () => ({ cracks, tip: Math.round(tipSpeed), placed, size: [W, H] });
