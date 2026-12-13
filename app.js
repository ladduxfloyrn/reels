/* Happy Birthday Floyrn — live reel. Timeline-driven canvas, synced to assets/audio/song.mp3 */
(() => {
'use strict';
const W = 720, H = 1280, END = 57.28;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
const audio = document.getElementById('song');
const IM = {};
const PINK = '#ff7aa8', DEEP = '#c2185b';

/* ---------- helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const eo = x => 1 - Math.pow(1 - clamp(x), 3);
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eb = x => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(i); i.src = s; });

function kickPulse(t) { const k = (((t - 0.06) % 0.8) + 0.8) % 0.8; return Math.exp(-k * 7); }

function cover(img, z, fx, fy, dx, dy, alpha) {
  if (!img || !img.naturalWidth) return;
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const s = Math.max(W / iw, H / ih) * z;
  let x = W / 2 + dx - fx * iw * s, y = H / 2 + dy - fy * ih * s;
  x = Math.min(0, Math.max(W - iw * s, x)); y = Math.min(0, Math.max(H - ih * s, y));
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.drawImage(img, x, y, iw * s, ih * s);
  ctx.globalAlpha = 1;
}

function blurOn(px) { try { ctx.filter = px > 0 ? `blur(${px}px)` : 'none'; } catch (e) {} }

/* text with per-word rise-in. o: fam, size, weight, color, glow, ls, delay, step, fit, italic */
function words(str, x, y, lt, o) {
  ctx.save();
  let size = o.size;
  const fam = o.fam || 'Montserrat';
  const setF = s => { ctx.font = `${o.italic ? 'italic ' : ''}${o.weight || 400} ${s}px ${fam}`; };
  if ('letterSpacing' in ctx) ctx.letterSpacing = (o.ls || 0) + 'px';
  setF(size);
  const sp = ctx.measureText(' ').width + (o.ls || 0);
  const parts = str.split(' ');
  let ws = parts.map(w => ctx.measureText(w).width);
  let total = ws.reduce((a, b) => a + b, 0) + sp * (parts.length - 1);
  if (o.fit && total > o.fit) { size *= o.fit / total; setF(size); ws = ws.map(w => w * o.fit / total); total = o.fit; }
  const spw = sp * (o.fit && total === o.fit ? size / o.size : 1);
  let cx = x - total / 2;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  parts.forEach((w, i) => {
    const a = eo((lt - (o.delay || 0) - i * (o.step || 0.12)) / 0.55);
    const out = o.out !== undefined ? clamp((o.out - lt) / 0.25) : 1;
    const al = a * out;
    if (al > 0.002) {
      ctx.globalAlpha = al;
      const yy = y + (1 - a) * (o.rise === undefined ? 46 : o.rise);
      if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.gblur || 26; }
      if (o.stroke) { ctx.lineWidth = o.sw || 6; ctx.strokeStyle = o.stroke; ctx.lineJoin = 'round'; ctx.strokeText(w, cx, yy); }
      ctx.fillStyle = o.color || '#fff';
      ctx.fillText(w, cx, yy);
    }
    cx += ws[i] + spw;
  });
  ctx.restore();
}

function star(x, y, r, a, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.18 : r; const an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function sparkles(t, n, seed, col = '#fff', rmax = 20, box = [0, 0, W, H]) {
  ctx.save(); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 12;
  for (let i = 0; i < n; i++) {
    const ph = hash(i + seed) * 6.28, sp = 1.5 + hash(i + seed + 7) * 2.5;
    const a = Math.max(0, Math.sin(t * sp + ph)); if (a < .05) continue;
    star(box[0] + hash(i * 3 + seed) * box[2], box[1] + hash(i * 5 + seed) * box[3], rmax * (0.3 + hash(i + seed + 3)) * a, a, t * .5 + ph);
  }
  ctx.restore();
}
function petal(x, y, s, rot, a, hue) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(-s, 0, s, 0);
  g.addColorStop(0, hue || '#ff9db9'); g.addColorStop(1, '#ffd5e1');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, s, s * .55, 0, 0, 6.283); ctx.fill(); ctx.restore();
}
function fallingPetals(t, n, seed, wind = 0, speed = 120) {
  for (let i = 0; i < n; i++) {
    const sz = 9 + hash(i + seed) * 14, v = speed * (0.5 + hash(i + seed + 1));
    const x0 = hash(i + seed + 2) * (W + 200) - 100;
    const y = ((hash(i + seed + 3) * (H + 200) + t * v) % (H + 200)) - 100;
    const x = (x0 + Math.sin(t * 1.3 + i) * 40 + t * wind) % (W + 200);
    petal(x < -50 ? x + W + 200 : x, y, sz, t * (1 + hash(i)) + i, 0.9, i % 3 ? '#ff8fb0' : '#ffc2d4');
  }
}

/* ---------- scenes ---------- */
const S = [];
function scene(s, e, draw, o = {}) { S.push(Object.assign({ s, e, draw }, o)); }

/* 1. bookshelf (0 – 2.93) */
function shelf(lt) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffd9e5'); g.addColorStop(1, '#ffb3cb');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const z = 1.18 - lt * 0.05;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
  const rows = 5, rh = H / rows;
  const cols = ['#e86a92', '#f7b2c6', '#fff0f4', '#c2527a', '#ffd1dc', '#b83b6b', '#f48fb1', '#fbe4ea', '#d8789a'];
  for (let r = 0; r < rows; r++) {
    let x = -40, i = 0;
    const base = r * rh + rh;
    while (x < W + 40) {
      const bw = 26 + hash(r * 50 + i) * 34, bh = rh * (0.55 + hash(r * 50 + i + 9) * 0.35);
      const c = cols[Math.floor(hash(r * 50 + i + 3) * cols.length)];
      ctx.fillStyle = c; ctx.fillRect(x, base - bh - 14, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + 4, base - bh - 6, bw - 8, 4);
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x + bw - 4, base - bh - 14, 4, bh);
      x += bw + 2; i++;
    }
    ctx.fillStyle = '#9a3a5f'; ctx.fillRect(-40, base - 14, W + 80, 14);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-40, base, W + 80, 10);
  }
  ctx.restore();
  const v = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 800);
  v.addColorStop(0, 'rgba(255,255,255,.25)'); v.addColorStop(1, 'rgba(120,20,60,.35)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
scene(0, 2.93, (lt, d, t) => {
  shelf(lt);
  words('Today the world…', W / 2, 560, lt, { fam: 'Chorus', italic: 1, size: 112, color: '#fff', glow: '#e0467c', delay: .35, step: .22, fit: 640, out: d });
  words('is a little brighter', W / 2, 690, lt, { fam: 'Chorus', italic: 1, size: 84, color: '#ffe3ee', glow: '#e0467c', delay: 1.3, step: .2, fit: 600, out: d });
  sparkles(t, 26, 1, '#fff', 18);
});

/* portrait helper: bg + (text behind) + subject */
function portrait(id, p, o) {
  const z = lerp(o.z0 || 1.05, o.z1 || 1.2, p);
  const dx = (o.dx || 0) * (p - .5) * 2, dy = (o.dy || 0) * (p - .5) * 2;
  const fx = o.fx ?? .5, fy = o.fy ?? .5;
  blurOn(o.blur ?? 5);
  cover(IM['b' + id], z, fx, fy, dx * .45, dy * .45);
  blurOn(0);
  if (o.tint) { ctx.fillStyle = o.tint; ctx.fillRect(0, 0, W, H); }
  if (o.between) o.between();
  cover(IM['c' + id] || IM['p' + id], z, fx, fy, dx, dy);
}

/* 2. hero (2.93 – 6.72) */
scene(2.93, 6.72, (lt, d, t) => {
  const p = lt / d;
  portrait(2, p, {
    z0: 1.08, z1: 1.28, fx: .5, fy: .42, dx: 30, dy: 10, tint: 'rgba(255,170,200,.18)',
    between: () => {
      words('HAPPY BIRTHDAY', W / 2, 250, lt, { fam: 'Montserrat', weight: 800, size: 92, ls: 6, color: '#fff', glow: 'rgba(255,60,130,.8)', delay: .2, step: .25, fit: 660, out: d });
    }
  });
  words('Floyrn', W / 2, 1010, lt, { fam: 'Chorus', italic: 1, size: 250, color: '#fff', glow: '#ff3d86', gblur: 36, delay: .9, step: .2, fit: 640, out: d });
  sparkles(t, 22, 5, '#fff', 22);
  fallingPetals(t, 14, 11, 20, 90);
}, { flash: .7 });

/* 3. mirror + CD (6.72 – 9.79) */
function bokehBG(t, c1, c2) {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 16; i++) {
    const x = hash(i) * W, y = (hash(i + 4) * H + t * 20 * (0.5 + hash(i + 7))) % H, r = 30 + hash(i + 9) * 70;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}
scene(6.72, 9.79, (lt, d, t) => {
  bokehBG(t, '#ff9fc0', '#ffd9e6');
  // mirror
  const open = eb(lt / .7);
  ctx.save(); ctx.translate(W / 2, 560 - clamp(lt - 1.5) * 30);
  const sx = Math.max(.02, Math.cos((1 - open) * 1.35)), r = 270;
  ctx.scale(sx, 1); ctx.rotate(-.12 + Math.sin(t * 1.5) * .02);
  const fr = ctx.createLinearGradient(-r, -r, r, r); fr.addColorStop(0, '#ffe9a8'); fr.addColorStop(.5, '#e8b04a'); fr.addColorStop(1, '#fff2c4');
  ctx.shadowColor = 'rgba(120,20,60,.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ctx.fillStyle = fr; ctx.beginPath(); ctx.arc(0, 0, r + 20, 0, 6.283); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.clip();
  const im = IM.p3; const s = (r * 2.2) / Math.min(im.naturalWidth, im.naturalHeight) * (1 + lt * .03);
  ctx.drawImage(im, -im.naturalWidth * s / 2, -im.naturalHeight * s / 2 - 20, im.naturalWidth * s, im.naturalHeight * s);
  const gl = ctx.createLinearGradient(-r, -r, r, r); gl.addColorStop(0, 'rgba(255,255,255,.45)'); gl.addColorStop(.4, 'rgba(255,255,255,0)'); gl.addColorStop(.8, 'rgba(255,255,255,.12)');
  ctx.fillStyle = gl; ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore(); ctx.restore();
  // CD
  const cp = eo((lt - 1.25) / .8);
  if (cp > 0) {
    ctx.save(); ctx.translate(lerp(W + 300, 450, cp), 960 + Math.sin(t * 2) * 8); ctx.rotate(t * 2.2);
    const R = 200;
    ctx.shadowColor = 'rgba(80,0,40,.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#eee'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill(); ctx.shadowColor = 'transparent';
    if (ctx.createConicGradient) {
      const cg = ctx.createConicGradient(0, 0, 0);
      ['#ff9ec7', '#fff3a8', '#9ef0d0', '#9ec8ff', '#d9a8ff', '#ff9ec7', '#fff3a8', '#9ef0d0', '#9ec8ff', '#d9a8ff', '#ff9ec7'].forEach((c, i, a) => cg.addColorStop(i / (a.length - 1), c));
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill();
    }
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R * .62, 0, 6.283); ctx.clip();
    const i5 = IM.p5, s5 = (R * 1.3) / Math.min(i5.naturalWidth, i5.naturalHeight);
    ctx.rotate(-t * 2.2); ctx.drawImage(i5, -i5.naturalWidth * s5 / 2, -i5.naturalHeight * s5 / 2, i5.naturalWidth * s5, i5.naturalHeight * s5); ctx.restore();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, R * .13, 0, 6.283); ctx.fill();
    ctx.restore();
  }
  sparkles(t, 24, 8, '#fff', 20);
}, { flash: .8 });

/* 4. letter (9.79 – 11.33) -> reveals veil */
let veilDraw;
scene(9.79, 11.33, (lt, d, t) => {
  veilDraw(0, 1.67, t);
  const c = lerp(1500, -450, eio((lt - .45) / .75));
  ctx.save();
  ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(W + 10, -10); // half-plane: x + 0.6*y < c
  ctx.lineTo(W + 10, H + 10); ctx.lineTo(-10, H + 10); ctx.closePath();
  ctx.clip();
  ctx.beginPath(); ctx.moveTo(-1000, -1000); ctx.lineTo(c + 600, -1000); ctx.lineTo(c - .6 * 1500, 1500); ctx.lineTo(-1000, 1500); ctx.closePath(); ctx.clip();
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fff8ee'); g.addColorStop(1, '#f6e3cf');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(214,120,150,.22)'; ctx.lineWidth = 2;
  for (let y = 250; y < H; y += 74) { ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(W - 60, y); ctx.stroke(); }
  words('you are', W / 2, 470, lt, { fam: 'Chorus', italic: 1, size: 120, color: '#a1264f', delay: .05, step: .15, fit: 520, rise: 22 });
  words('my favourite', W / 2, 640, lt, { fam: 'Chorus', italic: 1, size: 150, color: '#d6336c', delay: .2, step: .18, fit: 560, rise: 22 });
  ctx.restore();
  // fold shading
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  const px = c + 300 - .6 * 640;
  const fg = ctx.createLinearGradient(px - 30, 0, px + 90, 0);
  fg.addColorStop(0, 'rgba(60,0,20,.0)'); fg.addColorStop(.25, 'rgba(60,0,20,.28)'); fg.addColorStop(.5, 'rgba(255,255,255,.55)'); fg.addColorStop(1, 'rgba(255,255,255,0)');
  if (lt > .45 && lt < 1.3) { ctx.translate(0, 0); ctx.transform(1, 0, -.6, 1, 0, 0); ctx.translate(0, 0); ctx.fillStyle = fg; ctx.fillRect(c - 30 + .6 * 0, -200, 120, H + 400); }
  ctx.restore();
}, { flash: .35 });

/* 5. veil portrait (11.33 – 13.0) */
veilDraw = (lt, d, t) => {
  portrait(1, lt / d, {
    z0: 1.1, z1: 1.2, fx: .5, fy: .4, dx: 20, dy: 0,
    between: () => { }
  });
  const v = 1 - eo(lt / 1.0);
  if (v > .01) {
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, `rgba(255,255,255,${.85 * v})`); g.addColorStop(.5, `rgba(255,235,242,${.55 * v})`); g.addColorStop(1, `rgba(255,255,255,${.8 * v})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  words('my sunshine', W / 2, 1050, lt, { fam: 'Chorus', italic: 1, size: 170, color: '#fff', glow: '#ff3d86', delay: .5, step: .25, fit: 620, out: d });
  sparkles(t, 18, 21, '#fff', 20);
};
scene(11.33, 13.0, veilDraw);

/* 6. look-back (13 – 14.5) */
scene(13.0, 14.5, (lt, d, t) => {
  portrait(4, lt / d, {
    z0: 1.05, z1: 1.2, fx: .5, fy: .42, dx: -30, dy: 0, tint: 'rgba(255,190,210,.15)',
    between: () => words('favourite', W / 2, 330, lt, { fam: 'Montserrat', weight: 800, size: 130, ls: 4, color: 'rgba(255,255,255,.95)', delay: .05, step: .2, fit: 640, out: d })
  });
  words('person', W / 2, 1000, lt, { fam: 'Chorus', italic: 1, size: 200, color: '#fff', glow: '#ff3d86', delay: .45, step: .2, fit: 560, out: d });
  fallingPetals(t, 12, 31, -20, 140);
}, { flash: .5 });

/* 7. swoosh text (14.5 – 16.33) */
scene(14.5, 16.33, (lt, d, t) => {
  cover(IM.p3, 1.25 + lt * .05, .5, .45, Math.sin(t * 2) * 8, 0);
  ctx.fillStyle = 'rgba(255,110,160,.45)'; ctx.fillRect(0, 0, W, H);
  const w = eo(lt / .8);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * w * 1.05, H); ctx.clip();
  words('I love', W / 2, 520, 9, { fam: 'Chorus', italic: 1, size: 230, color: '#fff', glow: '#ff2d78', gblur: 40, fit: 620 });
  words('you', W / 2 + 40, 760, 9, { fam: 'Chorus', italic: 1, size: 300, color: '#fff', glow: '#ff2d78', gblur: 40, fit: 520 });
  ctx.restore();
  if (w < 1) {
    ctx.save(); const x = W * w * 1.05; const g = ctx.createLinearGradient(x - 120, 0, x, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.8)');
    ctx.fillStyle = g; ctx.fillRect(x - 120, 380, 120, 500); ctx.restore();
  }
  sparkles(t, 28, 41, '#fff', 24);
}, { flash: .8 });

/* 8. winged heart (16.33 – 19.3) */
function heartPath(s) {
  ctx.beginPath(); ctx.moveTo(0, s * .35);
  ctx.bezierCurveTo(-s * 1.1, -s * .25, -s * .62, -s * 1.0, 0, -s * .45);
  ctx.bezierCurveTo(s * .62, -s * 1.0, s * 1.1, -s * .25, 0, s * .35); ctx.closePath();
}
scene(16.33, 19.3, (lt, d, t) => {
  const g = ctx.createRadialGradient(W / 2, 620, 50, W / 2, 620, 900); g.addColorStop(0, '#fff0f5'); g.addColorStop(.5, '#ffb3cd'); g.addColorStop(1, '#ff7aa8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, 620); ctx.globalAlpha = .18;
  for (let i = 0; i < 14; i++) { ctx.rotate(.45 + 0.0); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(900, -60); ctx.lineTo(900, 60); ctx.fill(); }
  ctx.restore();
  const pop = eb(lt / .6), sc = pop * (1 + kickPulse(t) * .05) * 400;
  // wings
  const flap = Math.sin(t * 5) * .12;
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(W / 2 + side * 200 * pop, 600); ctx.scale(side, 1);
    for (let i = 0; i < 8; i++) {
      ctx.save(); ctx.rotate(-.1 - i * .17 + flap); ctx.globalAlpha = .95;
      const gg = ctx.createLinearGradient(0, 0, 330, 0); gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#ffd9e6');
      ctx.fillStyle = gg; ctx.shadowColor = 'rgba(214,42,106,.35)'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.ellipse(170 * pop, 0, (300 - i * 12) * pop, 30, 0, 0, 6.283); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }
  ctx.save(); ctx.translate(W / 2, 600); heartPath(sc);
  ctx.shadowColor = 'rgba(214,42,106,.6)'; ctx.shadowBlur = 40; ctx.fillStyle = '#ff4f89'; ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.save(); heartPath(sc * .93); ctx.clip();
  const im = IM.p3, s = (sc * 1.45) / Math.min(im.naturalWidth, im.naturalHeight);
  ctx.drawImage(im, -im.naturalWidth * s * .5, -im.naturalHeight * s * .5, im.naturalWidth * s, im.naturalHeight * s);
  const gl = ctx.createLinearGradient(-sc, -sc, sc, sc); gl.addColorStop(0, 'rgba(255,255,255,.4)'); gl.addColorStop(.35, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl; ctx.fillRect(-sc * 1.3, -sc * 1.3, sc * 2.6, sc * 2.6);
  ctx.restore(); ctx.restore();
  words('INSIDE & OUT', W / 2, 1060, lt, { fam: 'Montserrat', weight: 800, size: 74, ls: 10, color: '#fff', glow: '#d6286a', delay: .7, step: .2, fit: 640, out: d });
  sparkles(t, 30, 51, '#fff', 22);
  fallingPetals(t, 10, 61, 0, 100);
}, { flash: .8 });

/* 9. calendar (19.3 – 22.33) */
scene(19.3, 22.33, (lt, d, t) => {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ff8fb6'); g.addColorStop(1, '#ffc9dc');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  sparkles(t, 70, 71, '#fff', 14);
  const cx = W / 2, top = 250, cw = 540, ch = 640;
  const sh = n => {
    ctx.fillStyle = '#fff'; ctx.fillRect(cx - cw / 2, top, cw, ch);
    ctx.fillStyle = '#d62a52'; ctx.fillRect(cx - cw / 2, top, cw, 120);
    ctx.fillStyle = '#fff'; ctx.font = '700 54px Montserrat'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '12px';
    ctx.fillText('DECEMBER', cx, top + 62);
    ctx.fillStyle = '#3a1020'; ctx.font = '400 420px Anton'; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillText(String(n), cx, top + 400);
  };
  const pin = eb(lt / .6);
  ctx.save(); ctx.translate(cx, top + ch / 2); ctx.scale(pin, pin); ctx.rotate(-.03); ctx.translate(-cx, -(top + ch / 2));
  ctx.shadowColor = 'rgba(100,0,40,.4)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20;
  sh(30);
  ctx.shadowColor = 'transparent';
  const f = clamp((lt - 1.35) / .55);
  if (f < 1) {
    const sy = Math.max(0.001, Math.cos(f * Math.PI / 2));
    ctx.save(); ctx.translate(0, top); ctx.scale(1, sy); ctx.translate(0, -top);
    ctx.globalAlpha = 1 - f * .3; sh(29); ctx.restore();
    ctx.fillStyle = `rgba(60,0,20,${.25 * (1 - f)})`; ctx.fillRect(cx - cw / 2, top + ch * sy * 0, cw, 0);
  }
  // red circle
  const cp = clamp((lt - 2.0) / .7);
  if (cp > 0) {
    ctx.strokeStyle = '#e8173f'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(cx, top + 380, 230, 270, -.1, -1.2, -1.2 + 6.9 * eo(cp)); ctx.stroke();
  }
  ctx.restore();
  // polaroid
  const pp = eo((lt - .5) / .7);
  ctx.save(); ctx.translate(150, 1010 + (1 - pp) * 300); ctx.rotate(-.14);
  ctx.shadowColor = 'rgba(80,0,40,.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#fff'; ctx.fillRect(-120, -140, 240, 290); ctx.shadowColor = 'transparent';
  ctx.save(); ctx.beginPath(); ctx.rect(-104, -124, 208, 208); ctx.clip();
  const im = IM.p3, s = 230 / Math.min(im.naturalWidth, im.naturalHeight);
  ctx.drawImage(im, -im.naturalWidth * s / 2, -im.naturalHeight * s / 2 - 20, im.naturalWidth * s, im.naturalHeight * s); ctx.restore();
  ctx.restore();
  words('the best day', W / 2 + 90, 1050, lt, { fam: 'Chorus', italic: 1, size: 86, color: '#fff', glow: '#d62a6a', delay: .9, step: .2, fit: 400, out: d });
  words('of the year', W / 2 + 90, 1130, lt, { fam: 'Chorus', italic: 1, size: 86, color: '#fff', glow: '#d62a6a', delay: 1.3, step: .2, fit: 400, out: d });
}, { flash: .6 });

/* 10. light switch (22.33 – 24.07) */
scene(22.33, 24.07, (lt, d, t) => {
  const lit = eo((lt - .43) / .35);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `rgb(${lerp(18, 255, lit)},${lerp(10, 214, lit)},${lerp(24, 226, lit)})`);
  g.addColorStop(1, `rgb(${lerp(30, 255, lit)},${lerp(16, 183, lit)},${lerp(40, 205, lit)})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // frame
  ctx.save(); ctx.translate(W / 2, 400); ctx.rotate(-.02);
  ctx.fillStyle = `rgb(${lerp(40, 220, lit)},${lerp(25, 160, lit)},${lerp(30, 90, lit)})`; ctx.fillRect(-200, -250, 400, 500);
  ctx.save(); ctx.beginPath(); ctx.rect(-172, -222, 344, 444); ctx.clip();
  cover2(IM.p4, 344, 444, lit);
  ctx.restore(); ctx.restore();
  // plate
  ctx.save(); ctx.translate(W / 2, 960);
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 25; ctx.shadowOffsetY = 10;
  ctx.fillStyle = `rgb(${lerp(70, 250, lit)},${lerp(60, 244, lit)},${lerp(70, 240, lit)})`;
  ctx.beginPath(); ctx.roundRect(-110, -170, 220, 340, 28); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.fillStyle = `rgba(0,0,0,.25)`; ctx.beginPath(); ctx.roundRect(-34, -100, 68, 200, 24); ctx.fill();
  const flip = eo((lt - .38) / .12);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-30, lerp(-96, 20, flip), 60, 76, 18); ctx.fill();
  ctx.restore();
  if (lit < 1) { ctx.fillStyle = `rgba(0,0,0,${.3 * (1 - lit)})`; ctx.fillRect(0, 0, W, H); }
  words(lt < .43 ? 'and then…' : 'everything glows', W / 2, 1190, lt < .43 ? lt : lt - .43, { fam: 'Chorus', italic: 1, size: 90, color: lit > .5 ? '#c2185b' : '#ffd1e0', fit: 600, delay: 0 });
  if (lit > 0) sparkles(t, 16, 81, '#fff', 20);
}, { flash: .6 });
function cover2(img, w, h, lit) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight) * 1.15;
  ctx.globalAlpha = lerp(.35, 1, lit);
  ctx.drawImage(img, -img.naturalWidth * s / 2, -img.naturalHeight * s * .45, img.naturalWidth * s, img.naturalHeight * s);
  ctx.globalAlpha = 1;
}

/* 11. fan + petals (24.07 – 26.5) */
scene(24.07, 26.5, (lt, d, t) => {
  const g = ctx.createRadialGradient(W / 2, 640, 40, W / 2, 640, 900); g.addColorStop(0, '#fff4f7'); g.addColorStop(.6, '#ffd6e3'); g.addColorStop(1, '#ff9fbf');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const spd = 6 + lt * 7, ang = t * spd;
  ctx.save(); ctx.translate(W / 2, 640);
  for (let k = 5; k >= 0; k--) {
    ctx.save(); ctx.rotate(ang - k * .09);
    for (let b = 0; b < 4; b++) {
      ctx.rotate(Math.PI / 2);
      ctx.globalAlpha = k ? .1 : 1;
      const bg = ctx.createLinearGradient(0, 0, 330, 0); bg.addColorStop(0, '#f3d6a0'); bg.addColorStop(1, '#fff2d6');
      ctx.fillStyle = bg; ctx.shadowColor = 'rgba(100,20,60,.35)'; ctx.shadowBlur = k ? 0 : 20; ctx.shadowOffsetY = 8;
      ctx.beginPath(); ctx.roundRect(40, -62, 300, 124, 60); ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#e8b04a'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#fff2c4'; ctx.beginPath(); ctx.arc(-10, -10, 36, 0, 6.283); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 46; i++) {
    const life = 2.2, age = ((t + hash(i) * life) % life) / life;
    const a = hash(i + 9) * 6.283 + age * 2.2, r = 40 + age * age * 640;
    petal(W / 2 + Math.cos(a) * r, 640 + Math.sin(a) * r * 1.2, 8 + age * 18, a * 2 + t * 2, Math.min(1, (1 - age) * 2), i % 3 ? '#ff7fa6' : '#ffc2d4');
  }
  words('you make', W / 2, 190, lt, { fam: 'Chorus', italic: 1, size: 120, color: '#c2185b', glow: '#fff', delay: .1, step: .2, fit: 560, out: d });
  words('my world', W / 2, 1120, lt, { fam: 'Chorus', italic: 1, size: 160, color: '#c2185b', glow: '#fff', delay: .7, step: .2, fit: 560, out: d });
}, { flash: .5 });

/* 12. "Beautiful" behind subject (26.5 – 29.0) */
scene(26.5, 29.0, (lt, d, t) => {
  portrait(5, lt / d, {
    z0: 1.05, z1: 1.18, fx: .5, fy: .45, dx: 24, dy: 0, tint: 'rgba(235,225,255,.14)',
    between: () => {
      ctx.save(); ctx.globalAlpha = eo(lt / .6);
      words('Beautiful', W / 2, 560 - lt * 14, 9, { fam: 'Chorus', italic: 1, size: 260, color: '#fff', glow: 'rgba(255,90,150,.9)', gblur: 40, fit: 580 });
      ctx.restore();
    }
  });
  words("that's you", W / 2, 1120, lt, { fam: 'Montserrat', weight: 600, size: 44, ls: 14, color: '#fff', glow: '#d62a6a', delay: .8, fit: 520, out: d });
  const hz = ctx.createLinearGradient(0, 0, 0, H); hz.addColorStop(0, 'rgba(255,255,255,.12)'); hz.addColorStop(1, 'rgba(255,200,230,.12)');
  ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H);
  sparkles(t, 18, 91, '#fff', 18);
}, { flash: .6 });

/* 13. hair crop (29 – 32.3) */
scene(29.0, 32.3, (lt, d, t) => {
  const p = lt / d;
  cover(IM.p6, 2.3 + p * .25, .5, .3, lerp(60, -60, p), lerp(-20, 30, p));
  ctx.fillStyle = 'rgba(255,120,170,.18)'; ctx.fillRect(0, 0, W, H);
  const o = { fam: 'Chorus', italic: 1, color: '#fff', glow: '#ff2d78', fit: 640, out: d };
  words('softer,', W / 2, 400, lt, Object.assign({}, o, { size: 170, delay: .5, step: .2 }));
  words('sweeter,', W / 2, 700, lt - .8, Object.assign({}, o, { size: 170, delay: 0, out: d - .8 }));
  words('brighter', W / 2, 1000, lt - 1.6, Object.assign({}, o, { size: 170, delay: 0, out: d - 1.6 }));
  sparkles(t, 30, 101, '#fff', 22);
  const dip = clamp((lt - 2.9) / .45); if (dip > 0) { ctx.fillStyle = `rgba(0,0,0,${dip})`; ctx.fillRect(0, 0, W, H); }
}, { flash: 1.0 });

/* 14. close-up (32.3 – 35.6) */
scene(32.3, 35.6, (lt, d, t) => {
  const p = lt / d, fade = 1 - clamp(1 - lt / .5);
  cover(IM.p3, 1.0 + p * .22, .5, .45, 0, Math.sin(t * 1.5) * 6);
  const g = ctx.createLinearGradient(0, H * .55, 0, H); g.addColorStop(0, 'rgba(120,0,50,0)'); g.addColorStop(1, 'rgba(120,0,50,.6)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  words('more than words', W / 2, 1010, lt, { fam: 'Chorus', italic: 1, size: 140, color: '#fff', glow: '#ff2d78', delay: .4, step: .22, fit: 620, out: d });
  words('can ever say', W / 2, 1150, lt, { fam: 'Chorus', italic: 1, size: 120, color: '#ffd6e6', glow: '#ff2d78', delay: 1.2, step: .22, fit: 560, out: d });
  sparkles(t, 22, 111, '#fff', 18);
  if (fade < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fade})`; ctx.fillRect(0, 0, W, H); }
}, { flash: .3 });

/* 15. windswept (35.6 – 39.5) */
scene(35.6, 39.5, (lt, d, t) => {
  const p = lt / d;
  cover(IM.p6, 1.0 + p * .16, .5, .45, Math.sin(t * 7) * 3, Math.cos(t * 6) * 3);
  ctx.fillStyle = 'rgba(255,160,200,.12)'; ctx.fillRect(0, 0, W, H);
  fallingPetals(t, 30, 121, 260, 60);
  const g = ctx.createLinearGradient(0, H * .6, 0, H); g.addColorStop(0, 'rgba(90,0,50,0)'); g.addColorStop(1, 'rgba(90,0,50,.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  words('wherever you are', W / 2, 1040, lt, { fam: 'Chorus', italic: 1, size: 120, color: '#fff', glow: '#ff2d78', delay: .8, step: .2, fit: 640, out: d });
  words('is home', W / 2, 1170, lt, { fam: 'Chorus', italic: 1, size: 150, color: '#ffd6e6', glow: '#ff2d78', delay: 1.6, step: .2, fit: 400, out: d });
}, { flash: .6 });

/* 16. 3D gold letters (39.5 – 50.4) */
const LETTERS = [];
function layoutLetters() {
  const rows = [{ s: 'HAPPY', y: 450, fit: 640 }, { s: 'BIRTHDAY', y: 800, fit: 650 }];
  let idx = 0;
  rows.forEach(r => {
    ctx.save(); ctx.font = '200px Anton'; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    const gap = 8; const ws = [...r.s].map(c => ctx.measureText(c).width);
    const tot = ws.reduce((a, b) => a + b, 0) + gap * (r.s.length - 1);
    const sc = Math.min(1.7, r.fit / tot);
    const size = 200 * sc; let x = W / 2 - tot * sc / 2;
    [...r.s].forEach((c, i) => { LETTERS.push({ c, x: x + ws[i] * sc / 2, y: r.y, size, i: idx++ }); x += (ws[i] + gap) * sc; });
    ctx.restore();
  });
}
function drawLetter(L, t, lt) {
  const st = .8 * L.i, a = (lt - st) / .7; if (a <= 0) return;
  const pe = eb(a), al = clamp(a * 3);
  const depth = 22, ex = Math.sin(t * .8) * .9, ey = .9 + Math.cos(t * .6) * .15;
  ctx.save(); ctx.translate(L.x, L.y + Math.sin(t * 2 + L.i) * 5);
  const sc = lerp(3.2, 1, pe); ctx.scale(sc * Math.max(.05, Math.abs(Math.cos((1 - clamp(a)) * 1.3))), sc);
  ctx.globalAlpha = al;
  ctx.font = `${L.size}px Anton`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  for (let i = depth; i >= 1; i--) {
    const m = i / depth; ctx.fillStyle = `rgb(${Math.round(lerp(210, 110, m))},${Math.round(lerp(150, 64, m))},${Math.round(lerp(30, 8, m))})`;
    ctx.fillText(L.c, ex * i * .55, ey * i * .55);
  }
  const g = ctx.createLinearGradient(0, -L.size * .8, 0, L.size * .8);
  g.addColorStop(0, '#fff6c2'); g.addColorStop(.35, '#ffd566'); g.addColorStop(.55, '#f0a92a'); g.addColorStop(1, '#b8741a');
  ctx.shadowColor = 'rgba(255,200,100,.7)'; ctx.shadowBlur = 24 * (1 - clamp(a - 1));
  ctx.fillStyle = g; ctx.fillText(L.c, 0, 0); ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,230,.8)'; ctx.strokeText(L.c, 0, 0);
  ctx.restore();
}
scene(39.5, 50.4, (lt, d, t) => {
  const g = ctx.createRadialGradient(W / 2, 600, 80, W / 2, 640, 950); g.addColorStop(0, '#ffd2e0'); g.addColorStop(.6, '#ff8fb5'); g.addColorStop(1, '#a8265a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 18; i++) {
    const x = hash(i + 200) * W, y = (hash(i + 230) * H - t * 25 * (.4 + hash(i + 7)) + H * 3) % H, r = 40 + hash(i + 260) * 90;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(255,230,240,.4)'); rg.addColorStop(1, 'rgba(255,230,240,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
  ctx.save();
  const zoom = lerp(1.25, 1.0, eo(lt / 2.5)) + kickPulse(t) * .01; ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
  LETTERS.forEach(L => drawLetter(L, t, lt));
  ctx.restore();
  sparkles(t, 40, 131, '#fff6c8', 22);
  fallingPetals(t, 16, 141, 0, 70);
}, { flash: .5 });

/* 17. blackboard (50.4 – 57.28) */
scene(50.4, 57.28, (lt, d, t) => {
  ctx.fillStyle = '#6b3a1f'; ctx.fillRect(0, 0, W, H);
  const bg = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 900); bg.addColorStop(0, '#2f4a42'); bg.addColorStop(1, '#16251f');
  ctx.fillStyle = bg; ctx.fillRect(30, 90, W - 60, H - 180);
  ctx.save(); ctx.globalAlpha = .08;
  for (let i = 0; i < 90; i++) { ctx.fillStyle = '#fff'; ctx.fillRect(hash(i) * W, hash(i + 3) * H, 120 * hash(i + 5), 2); }
  ctx.restore();
  ctx.strokeStyle = '#3d2210'; ctx.lineWidth = 10; ctx.strokeRect(30, 90, W - 60, H - 180);
  const reveal = (y, h, st, du) => { ctx.save(); ctx.beginPath(); ctx.rect(30, y - h / 2, (W - 60) * eo((lt - st) / du), h); ctx.clip(); };
  ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.shadowColor = 'rgba(255,255,255,.5)'; ctx.shadowBlur = 5;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  reveal(450, 230, .3, 1.0); ctx.font = '800 82px Montserrat'; if ('letterSpacing' in ctx) ctx.letterSpacing = '6px'; ctx.fillText('HAPPY', W / 2, 400); ctx.fillText('BIRTHDAY', W / 2, 500); ctx.restore();
  reveal(700, 260, 1.4, 1.2); ctx.font = 'italic 230px Chorus'; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.fillStyle = '#ffd6e6'; ctx.shadowColor = '#ff7aa8'; ctx.shadowBlur = 14; ctx.fillText('Floyrn', W / 2, 700); ctx.restore();
  reveal(930, 100, 2.8, .9); ctx.font = '700 54px Montserrat'; if ('letterSpacing' in ctx) ctx.letterSpacing = '10px'; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillText('30 DECEMBER', W / 2, 930); ctx.restore();
  // chalk heart
  const hp = clamp((lt - 3.8) / 1.0);
  if (hp > 0) { ctx.save(); ctx.translate(W / 2, 1060); ctx.strokeStyle = '#ff9ec2'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([2000]); ctx.lineDashOffset = 2000 * (1 - eo(hp)); heartPath(50); ctx.stroke(); ctx.restore(); }
  words('with all my love', W / 2, 1170, lt, { fam: 'Chorus', italic: 1, size: 70, color: '#ffe3ee', delay: 4.4, fit: 480 });
  fallingPetals(t, 8, 151, 0, 60);
  const fo = clamp((lt - (d - 1.2)) / 1.2);
  if (fo > 0) { ctx.fillStyle = `rgba(255,232,240,${fo})`; ctx.fillRect(0, 0, W, H); }
});

/* planes */
const PLANES = [[6.3, 7.05], [14.15, 14.95]];
function plane(p) {
  const x = lerp(-120, W + 140, p), y = lerp(980, 260, eo(p)) + Math.sin(p * 9) * 30, a = -.5 + Math.sin(p * 9) * .15;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(3, 3);
  ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-30, -10); ctx.lineTo(34, 0); ctx.lineTo(-30, 10); ctx.lineTo(-18, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd6e2'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(34, 0); ctx.lineTo(-10, 14); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* ---------- post & render ---------- */
let vignette, noise;
function buildPost() {
  vignette = document.createElement('canvas'); vignette.width = 180; vignette.height = 320;
  const v = vignette.getContext('2d'); const g = v.createRadialGradient(90, 160, 60, 90, 160, 210);
  g.addColorStop(0, 'rgba(90,0,40,0)'); g.addColorStop(1, 'rgba(90,0,40,.45)'); v.fillStyle = g; v.fillRect(0, 0, 180, 320);
  noise = document.createElement('canvas'); noise.width = noise.height = 200;
  const n = noise.getContext('2d'), id = n.createImageData(200, 200);
  for (let i = 0; i < id.data.length; i += 4) { const x = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = x; id.data[i + 3] = 28; }
  n.putImageData(id, 0, 0);
}
const FLASHES = [[18.36, .35], [20.04, .3], [20.84, .4], [21.66, .3], [22.44, .3], [22.76, .9], [23.65, .4], [29.5, 1.0], [43.7, .5], [45.3, .5], [46.89, .5], [50.09, .5]];
let lastScene = null;

function render(t) {
  t = clamp(t, 0, END);
  const sc = S.find(s => t >= s.s && t < s.e) || S[S.length - 1];
  const lt = t - sc.s, d = sc.e - sc.s;
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  const punch = (t > 2.9 && t < 50.4) ? 1 + kickPulse(t) * .014 : 1;
  ctx.translate(W / 2, H / 2); ctx.scale(punch, punch); ctx.translate(-W / 2, -H / 2);
  sc.draw(lt, d, t);
  PLANES.forEach(([a, b]) => { if (t > a && t < b) plane((t - a) / (b - a)); });
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const lk = ctx.createRadialGradient(W * (.5 + .4 * Math.sin(t * .5)), 0, 20, W * .5, 200, 900);
  lk.addColorStop(0, `rgba(255,150,190,${.18 + kickPulse(t) * .1})`); lk.addColorStop(1, 'rgba(255,150,190,0)');
  ctx.fillStyle = lk; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.drawImage(vignette, 0, 0, W, H);
  ctx.globalAlpha = .55; ctx.drawImage(noise, -Math.random() * 200, -Math.random() * 200, 1200, 1500); ctx.globalAlpha = 1;
  let fl = 0;
  if (sc.flash && lt < .35) fl = Math.max(fl, sc.flash * (1 - lt / .35));
  FLASHES.forEach(([ft, fi]) => { const q = t - ft; if (q > 0 && q < .3) fl = Math.max(fl, fi * (1 - q / .3)); });
  if (fl > 0.01) { ctx.fillStyle = `rgba(255,255,255,${fl * .75})`; ctx.fillRect(0, 0, W, H); }
}

/* ---------- player ---------- */
let startedAt = 0, playing = false, endAt = 0;
function getT() {
  if (!playing) return 0;
  if (!audio.ended && !audio.paused) return audio.currentTime;
  if (audio.ended) return Math.min(END, audio.duration + (performance.now() - endAt) / 1000);
  return audio.currentTime;
}
function size() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const r = cv.getBoundingClientRect();
  const w = Math.round(Math.max(r.width, 300) * dpr), h = Math.round(w * 16 / 9);
  if (cv.width !== w) { cv.width = w; cv.height = h; }
}
function loop() {
  size();
  const t = getT();
  render(t);
  if (playing && t >= END - .01) { playing = false; document.getElementById('outro').classList.remove('hidden'); return; }
  requestAnimationFrame(loop);
}
audio.addEventListener('ended', () => { endAt = performance.now(); });

async function boot() {
  const names = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'c1', 'c2', 'c4', 'c5', 'c6', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'];
  await Promise.all([
    ...names.map(async n => { IM[n] = await load(`assets/img/${n}.webp`); }),
    document.fonts.load('200px Anton'), document.fonts.load('italic 100px Chorus'), document.fonts.load('800 80px Montserrat'), document.fonts.load('400 80px Montserrat'),
  ]);
  buildPost(); layoutLetters(); size(); render(0);
  const btn = document.getElementById('play');
  btn.disabled = false; btn.textContent = '▶ open your gift';
  const go = async () => {
    document.getElementById('intro').classList.add('hidden');
    document.getElementById('outro').classList.add('hidden');
    audio.currentTime = 0;
    try { await audio.play(); } catch (e) { }
    playing = true; requestAnimationFrame(loop);
  };
  btn.onclick = go;
  document.getElementById('replay').onclick = go;
  window.__seek = t => { size(); render(t); };
  window.__ready = true;
}
boot();
})();
