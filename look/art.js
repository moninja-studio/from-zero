// رسم المدن والقوافل والسفن بالكود، بحبر ولون، والضوء من الشمال الغربي مثل الخريطة.
const INK = '#35220f';
const shadeCol = (hex, k) => { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.max(0, Math.min(255, Math.round((n >> s & 255) * k))).toString(16).padStart(2, '0')).join(''); };
function poly(g, pts, fill, lw = .7) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); } }
function shadow(g, x, y, w, h) { g.fillStyle = 'rgba(45,25,8,.30)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w + h * .75, y + h * .28); g.lineTo(x + h * .6, y + h * .28); g.closePath(); g.fill(); }
// صندوق مائل: وجه، وجنب مظلل، وسطح
function box(g, x, y, w, h, col, o = {}) {
  const d = o.d ?? w * .42, dy = d * .5;
  shadow(g, x, y, w + d, h);
  const f = g.createLinearGradient(0, y - h, 0, y); f.addColorStop(0, shadeCol(col, 1.06)); f.addColorStop(1, shadeCol(col, .88));
  poly(g, [[x + w, y], [x + w + d, y - dy], [x + w + d, y - dy - h], [x + w, y - h]], shadeCol(col, .62));
  poly(g, [[x, y - h], [x + d, y - h - dy], [x + w + d, y - h - dy], [x + w, y - h]], shadeCol(col, 1.16));
  poly(g, [[x, y], [x + w, y], [x + w, y - h], [x, y - h]], f);
  if (o.crown) { const n = Math.max(3, Math.round(w / 2.6)), s = w / n; for (let i = 0; i < n; i++) poly(g, [[x + i * s, y - h + .2], [x + (i + 1) * s, y - h + .2], [x + (i + .5) * s, y - h - s * .95]], o.crown, .45); }
  if (o.tri) { g.fillStyle = 'rgba(60,34,14,.75)'; const n = Math.max(2, Math.round(w / 4)); for (let i = 0; i < n; i++) { const cx = x + (i + .5) * w / n, cy = y - h * .72; g.beginPath(); g.moveTo(cx - .8, cy + .7); g.lineTo(cx + .8, cy + .7); g.lineTo(cx, cy - .9); g.fill(); } }
  if (o.door) { const dw = Math.min(3, w * .3), dh = h * .48; poly(g, [[x + w * .5 - dw / 2, y], [x + w * .5 + dw / 2, y], [x + w * .5 + dw / 2, y - dh], [x + w * .5 - dw / 2, y - dh]], o.door, .45); }
  if (o.win) { g.fillStyle = o.win; for (let r = 0; r < (o.rows || 1); r++) for (let i = 0; i < 2; i++) g.fillRect(x + w * (.2 + i * .42), y - h * .82 + r * 4, w * .17, 2); }
}
function palm(g, x, y, s = 1) {
  g.fillStyle = 'rgba(45,25,8,.28)'; g.beginPath(); g.ellipse(x + 4 * s, y + .6 * s, 4.5 * s, 1.4 * s, .15, 0, 7); g.fill();
  g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 1.2 * s, y - 5 * s, x + .4 * s, y - 10 * s); g.stroke();
  g.strokeStyle = '#8a5c32'; g.lineWidth = 1.2 * s; g.stroke();
  const X = x + .4 * s, Y = y - 10 * s;
  for (const [a, c] of [[-2.95, '#3f5b26'], [-.2, '#33501f'], [-2.45, '#54752f'], [-.7, '#48692a'], [-1.9, '#6b8c3b'], [-1.2, '#5d7f34'], [.35, '#33501f'], [2.8, '#3f5b26']]) {
    const ex = X + Math.cos(a) * 6 * s, ey = Y + Math.sin(a) * 4.4 * s + 2.4 * s, mx = X + Math.cos(a) * 3.6 * s, my = Y + Math.sin(a) * 5.2 * s - .8 * s;
    g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(mx, my - 1.1 * s, ex, ey); g.quadraticCurveTo(mx, my + 1.4 * s, X, Y); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(35,34,14,.7)'; g.lineWidth = .35 * s; g.stroke();
  }
  g.fillStyle = '#b5672a'; g.beginPath(); g.arc(X - .9 * s, Y + 1 * s, .8 * s, 0, 7); g.arc(X + 1 * s, Y + 1.1 * s, .8 * s, 0, 7); g.fill();
}
function tent(g, x, y, s, col = '#3a2a22', band = '#c8a26a') {
  shadow(g, x - 9 * s, y, 18 * s, 6 * s);
  poly(g, [[x + 3 * s, y], [x + 12 * s, y - 3 * s], [x + 5 * s, y - 9 * s]], shadeCol(col, .7), .6 * s);
  poly(g, [[x - 10 * s, y], [x + 3 * s, y], [x + 5 * s, y - 9 * s], [x - 5 * s, y - 8 * s]], col, .6 * s);
  g.strokeStyle = band; g.lineWidth = 1 * s; g.beginPath(); g.moveTo(x - 8 * s, y - 3 * s); g.lineTo(x + 3.5 * s, y - 3.4 * s); g.stroke(); g.lineWidth = .5 * s; g.beginPath(); g.moveTo(x - 6.6 * s, y - 5.4 * s); g.lineTo(x + 4.2 * s, y - 6 * s); g.stroke();
  poly(g, [[x - 5 * s, y], [x - 1 * s, y], [x - 2.6 * s, y - 5 * s]], '#e2b777', .4 * s);
}
function fire(g, x, y) { g.fillStyle = 'rgba(255,170,60,.35)'; g.beginPath(); g.arc(x, y - 1, 4.5, 0, 7); g.fill(); g.fillStyle = '#e8702a'; g.beginPath(); g.moveTo(x - 1.4, y); g.quadraticCurveTo(x - 1.4, y - 2.4, x, y - 4.2); g.quadraticCurveTo(x + 1.6, y - 2, x + 1.4, y); g.fill(); g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(x, y - .9, .8, 0, 7); g.fill(); }
function wall(g, x, y, w, h, col, crown) { box(g, x, y, w, h, col, { d: 2.4, crown }); }
function tower(g, x, y, w, h, col, crown) { shadow(g, x, y, w, h); const f = g.createLinearGradient(x, 0, x + w, 0); f.addColorStop(0, shadeCol(col, 1.12)); f.addColorStop(.45, col); f.addColorStop(1, shadeCol(col, .58)); poly(g, [[x, y], [x + w, y], [x + w * .86, y - h], [x + w * .14, y - h]], f); const s = w * .72 / 3; for (let i = 0; i < 3; i++) poly(g, [[x + w * .14 + i * s, y - h + .2], [x + w * .14 + (i + 1) * s, y - h + .2], [x + w * .14 + (i + .5) * s, y - h - s]], crown, .4); g.fillStyle = 'rgba(50,28,10,.8)'; g.fillRect(x + w * .42, y - h * .7, w * .16, 2.2); }
const awning = (g, x, y, c) => { poly(g, [[x, y - 3], [x + 7, y - 3], [x + 8.4, y - .8], [x + 1, y - .8]], c, .4); g.strokeStyle = INK; g.lineWidth = .5; g.beginPath(); g.moveTo(x + 1.2, y - 1); g.lineTo(x + 1.2, y + 1.6); g.moveTo(x + 8.2, y - 1); g.lineTo(x + 8.2, y + 1.6); g.stroke(); };
const STYLE = {
  najd:  { mud: '#c98f57', crown: '#f1e2c2', door: '#6b3f1e', trim: true },
  nile:  { mud: '#cfa468', crown: '#e9d5a4', door: '#2f6d6a' },
  iraq:  { mud: '#bd8450', crown: '#4d8f92', door: '#2b5b78' },
  coast: { mud: '#e6d8bb', crown: '#fbf4e2', door: '#3b6f63' },
  yemen: { mud: '#a96d42', crown: '#f6ead2', door: '#54331b', tall: true },
  sham:  { mud: '#d8c39a', crown: '#efe2c4', door: '#7a4a28' },
};
// era: 0 البداية، 1 الممالك القديمة، 2 القوافل
function drawTown(g, kind, era) {
  const k = STYLE[kind], H = (x, y, w, h, o = {}) => box(g, x, y, w, h, shadeCol(k.mud, o.c || 1), { crown: era > 0 && (k.trim || o.crown) ? k.crown : null, tri: k.trim, door: o.nodoor ? null : k.door, win: k.tall ? '#f6ead2' : o.win, rows: k.tall ? 3 : 1, ...o });
  const t = k.tall ? 1.75 : 1;
  if (era === 0) { palm(g, -17, -6, .85); tent(g, 6, -7, .8, '#54382a'); tent(g, -4, 4, 1); palm(g, 17, 3, 1); palm(g, 21, 6, .75); fire(g, 9, 6); return; }
  if (era === 1) {
    palm(g, -23, -8, .95); H(-13, -9, 9, 8 * t, { c: .95 }); H(2, -10, 10, 9 * t);
    if (kind === 'iraq') { box(g, -9, -1, 24, 5, k.mud, { d: 8 }); box(g, -5, -7, 15, 5, k.mud, { d: 6 }); box(g, -1, -12.6, 7, 5, '#5f9aa0', { d: 3.4, door: INK }); }
    else if (kind === 'nile') { shadow(g, 6, 2, 22, 14); poly(g, [[7, 3], [21, 3], [16, -17]], '#e6c88c', .7); poly(g, [[21, 3], [31, -2], [16, -17]], '#a07a48', .7); H(-12, 2, 10, 8, { win: '#6b3f1e' }); }
    else H(-7, 1, 13, 11 * t, { c: 1.04 });
    H(-21, 6, 9, 7 * t); H(7, 9, 9, 7 * t, { c: .97 }); palm(g, 24, 9, 1.05); palm(g, -10, 11, .9); palm(g, 27, 5, .7); return;
  }
  // مدينة مسوّرة
  palm(g, -36, -8, 1); palm(g, 38, -10, .95);
  wall(g, -27, -13, 56, 7, shadeCol(k.mud, .93), k.crown); tower(g, -31, -11, 8, 16, k.mud, k.crown); tower(g, 27, -12, 8, 16, k.mud, k.crown);
  H(-21, -5, 10, 11 * t, { c: .96 }); H(-6, -8, 12, 14 * t, { c: 1.03, win: k.door }); H(12, -5, 10, 10 * t);
  if (kind === 'iraq') { box(g, -9, 3, 21, 6, k.mud, { d: 7 }); box(g, -5, -4, 13, 6, k.mud, { d: 5 }); box(g, -2, -10.5, 7, 6, '#4d8f92', { d: 3, door: INK, crown: '#e7c665' }); }
  else if (kind === 'nile') { box(g, -9, 3, 19, 12, '#dcb878', { d: 6, crown: k.crown }); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#a8472b' : '#2f6d6a'; g.fillRect(-7.6 + i * 3.7, -8, 1.9, 10); } }
  else { H(-9, 3, 18, 16 * t, { c: 1.08, win: k.door }); tower(g, 9, 2, 7, 24, shadeCol(k.mud, 1.05), k.crown); }
  H(-24, 5, 10, 9 * t); H(16, 5, 9, 8 * t, { c: .94 }); palm(g, -11, 7, .75);
  awning(g, -7, 9, '#b23a2a'); awning(g, 3, 10, '#2f6d7a'); awning(g, -16, 11, '#d49a35');
  wall(g, -31, 17, 25, 7.5, k.mud, k.crown); wall(g, 7, 17, 25, 7.5, k.mud, k.crown);
  tower(g, -36, 18, 9, 17, shadeCol(k.mud, 1.04), k.crown); tower(g, 30, 18, 9, 17, shadeCol(k.mud, 1.04), k.crown); tower(g, -9, 18, 7, 13, k.mud, k.crown); tower(g, 4, 18, 7, 13, k.mud, k.crown);
  poly(g, [[-2, 17.4], [4, 17.4], [4, 11], [1, 8.6], [-2, 11]], k.door, .5);
  palm(g, -41, 16, 1.1); palm(g, 45, 17, 1.1); palm(g, -28, 24, .9); palm(g, 25, 25, .95); palm(g, 49, 12, .8);
}
function camel(g, t, load) {
  g.fillStyle = 'rgba(45,25,8,.28)'; g.beginPath(); g.ellipse(2, .4, 6, 1.3, 0, 0, 7); g.fill();
  g.lineCap = 'round'; for (const [x, p] of [[-3.4, 0], [-2.2, 3.1], [2, 1.6], [3.2, 4.7]]) { const a = Math.sin(t * 5 + p) * 1.1; g.strokeStyle = INK; g.lineWidth = 1.25; g.beginPath(); g.moveTo(x, -4.5); g.lineTo(x + a * .4, -2.3); g.lineTo(x + a, 0); g.stroke(); g.strokeStyle = '#b98149'; g.lineWidth = .7; g.stroke(); }
  g.beginPath(); g.moveTo(-5, -5); g.bezierCurveTo(-5.4, -7.6, -3, -7.4, -1.6, -8.2); g.bezierCurveTo(-.6, -10.6, .8, -10.4, 1.6, -8); g.bezierCurveTo(3, -7.4, 4, -7.2, 4.8, -6.4); g.bezierCurveTo(6.2, -6.4, 6.4, -9, 6.6, -10.6); g.lineTo(9, -10.7); g.bezierCurveTo(9.6, -10, 9.2, -9.4, 8, -9.4); g.bezierCurveTo(7.8, -6.6, 7, -4.2, 4.4, -4); g.lineTo(-4, -3.8); g.closePath(); g.fillStyle = '#d3a062'; g.fill(); g.strokeStyle = INK; g.lineWidth = .6; g.stroke();
  if (load) { poly(g, [[-3, -8.4], [2.8, -8.4], [3.2, -4.6], [-3.4, -4.6]], load, .5); g.strokeStyle = '#f2dcae'; g.lineWidth = .5; g.beginPath(); g.moveTo(-3.2, -6.6); g.lineTo(3, -6.6); g.stroke(); }
}
function dhow(g, t) {
  g.rotate(Math.sin(t * 1.4) * .05); g.strokeStyle = 'rgba(225,242,230,.6)'; g.lineWidth = .7; g.beginPath(); g.moveTo(-9, 1.6); g.quadraticCurveTo(-14, 2.6, -19, 2); g.moveTo(-8, 2.8); g.quadraticCurveTo(-13, 4, -17, 4); g.stroke();
  poly(g, [[-8.6, -3.4], [-7, 1.4], [-2, 2.6], [5, 2], [11, -3.4], [5, -1.4], [-4, -1.4]], '#7c4a26', .6); g.strokeStyle = '#d9a866'; g.lineWidth = .6; g.beginPath(); g.moveTo(-7.6, -1.4); g.quadraticCurveTo(0, .8, 9, -2.2); g.stroke();
  g.strokeStyle = INK; g.lineWidth = .9; g.beginPath(); g.moveTo(-.4, -1.4); g.lineTo(.4, -15); g.stroke();
  g.beginPath(); g.moveTo(-5.6, -17.4); g.quadraticCurveTo(4, -13, 9.4, -4); g.quadraticCurveTo(1, -2.4, -6, -3.4); g.quadraticCurveTo(-2.2, -9, -5.6, -17.4); const f = g.createLinearGradient(-6, 0, 9, 0); f.addColorStop(0, '#fbf1d9'); f.addColorStop(1, '#d2b684'); g.fillStyle = f; g.fill(); g.strokeStyle = INK; g.lineWidth = .6; g.stroke();
}
function tree(g, x, y, s = 1) { g.fillStyle = 'rgba(40,25,8,.3)'; g.beginPath(); g.ellipse(x + 3 * s, y + .4 * s, 5 * s, 1.6 * s, 0, 0, 7); g.fill(); g.fillStyle = '#5a3a1e'; g.fillRect(x - .6 * s, y - 3 * s, 1.2 * s, 3 * s); for (const [a, b, r, c] of [[0, -5, 4, '#35502a'], [-1.6, -5.4, 2.9, '#4b6d34'], [-1.2, -6.8, 2, '#6c8d45']]) { g.fillStyle = c; g.beginPath(); g.arc(x + a * s, y + b * s, r * s, 0, 7); g.fill(); if (r === 4) { g.strokeStyle = 'rgba(30,28,10,.8)'; g.lineWidth = .6 * s; g.stroke(); } } }
function field(g, seed) { const c = ['#8f9f45', '#b9a24a', '#6f8a3c', '#a5a848'], row = (x, y, col) => { poly(g, [[x, y], [x + 9, y - 1.4], [x + 11, y + 4], [x + 1.6, y + 5.6]], col, .4); g.strokeStyle = 'rgba(50,55,15,.45)'; g.lineWidth = .4; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + i * 1.9, y - i * .3); g.lineTo(x + 1.6 + i * 1.9, y + 5.6 - i * .32); g.stroke(); } }; row(-11, -3, c[seed % 4]); row(-1.6, -4.6, c[(seed + 1) % 4]); if (seed % 3) row(-9, 3, c[(seed + 2) % 4]); }
function bush(g) { g.fillStyle = 'rgba(45,25,8,.22)'; g.beginPath(); g.ellipse(1.4, .3, 3, .8, 0, 0, 7); g.fill(); g.lineCap = 'round'; for (const [a, c] of [[-2.6, '#6f6a32'], [-2.1, '#8a8040'], [-1.57, '#777238'], [-1, '#8a8040'], [-.5, '#645f2c']]) { g.strokeStyle = c; g.lineWidth = .7; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 3, Math.sin(a) * 2.8); g.stroke(); } }
function rock(g) { shadow(g, -4, 0, 7, 3); poly(g, [[-4, 0], [-3, -2.8], [-.6, -4.2], [1.2, -2], [1.6, 0]], '#c39a68', .5); poly(g, [[-.6, -4.2], [1.2, -2], [1.6, 0], [3.8, -.4], [2.8, -2.6]], '#80593a', .5); }
