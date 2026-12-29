// واجهة «من الصفر» على الخريطة الحقيقية
const G = window.Game, B = G.B, C = GRID.C, MW = 3732, MH = 3336, $ = id => document.getElementById(id);
const COL = { me:'#1f5f8f', r1:'#a8281c', r2:'#4c7a2c', r3:'#6f3d86', r4:'#c07a10' }, title = w => w === 'me' ? 'أنت' : `${B.TYPE[s[w].type].name} (${B.REGION[s[w].region].name})`;
let level = 'easy';
const KEY = 'fromzero1', RS = 4, reg = k => k === 'oman' ? 'coast' : k;
const LANDS = { sand:'رمل', oasis:'واحة', grass:'مرعى', clay:'طين' }, LOADC = { dates:'#8a4a22', wool:'#f0e4c8', clay:'#b5653d', syrup:'#5a2a12', sadu:'#a8392a', pottery:'#2f6d7a', incense:'#e6d3a0', perfume:'#6f3d86', glass:'#35b3c4', paper:'#fdf8ea', pearl:'#fff6ec' };
const c = $('c'), g = c.getContext('2d'), img = new Image(), wideShort = () => innerHeight < 500 && innerWidth > innerHeight, small = () => innerWidth <= 820 || wideShort(), mini = () => document.body.classList.contains('mini'), HOME = () => small() ? 1.2 : 1.6;   // wideShort: جوال بالعرض
const GOAL = `هدفك: ادخل عصر القوافل، واجمع ألقاب أكثر من المنافسين. الألقاب ${Object.keys(B.TITLES).length}`   // HOME تكبير المدينة: المباني لازم تبين كبيرة على الجوال
let s, tool = null, picked = null, paused = false, speed = 1, D = 1, z = 1, cx = MW/2, cy = MH/2, fly = null, note = '', noteT = 0, hover = -1, roads = [], valid = null, dirty = true, atMenu = false, demo = false;
const center = i => [(i % B.W + .5) * C, (Math.floor(i / B.W) + .5) * C], idx = ([x, y]) => y * B.W + x;
const load = () => { try { const t = localStorage.getItem(KEY); return t ? G.unpack(t) : null; } catch { return null; } };
let saveBad = false;   // نبّه مرة وحدة إذا الحفظ ما يشتغل (وضع خاص أو المساحة مليانة)
const save = () => { if (demo || !s.me.capital) return; try { localStorage.setItem(KEY, G.pack(s)); saveBad = false; } catch { if (!saveBad) { saveBad = true; setTimeout(() => { say('لعبتك ما تنحفظ على هذا الجهاز. إذا سكّرت الصفحة بتبدأ من جديد'); noteT += 5000; }); } } };
// لحظة الانتقال: موجة تطلع من العاصمة، واللي وصلته تحوّل. waveR نصف قطرها على الخريطة
let trans = null, waveR = 0;
const fromCap = i => { const [a, b] = center(i), [x, y] = center(idx(s.me.capital)); return Math.hypot(a-x, b-y); };
const look = (who, i) => { const e = s[who].era - (trans && who === 'me' && (i === undefined || fromCap(i) >= waveR) ? 1 : 0); return e > 1 ? e : s[who].pop >= 14 ? 1 : 0; };   // الشكل يكبر قبل ما يتغير العصر
const say = t => { note = t || ''; noteT = performance.now() + 4500; };

// رسومات تنحفظ مرة وحدة
const SP = {};
function sprite(key, w, h, ox, oy, f) { if (!SP[key]) { const o = document.createElement('canvas'); o.width = w*RS; o.height = h*RS; const x = o.getContext('2d'); x.scale(RS, RS); x.translate(ox, oy); f(x); SP[key] = { o, w, h, ox, oy }; } return SP[key]; }
// مودلات ثلاثية الأبعاد (look/models.js): لكل المناطق (بادئة بالاسم). إذا ما تحمّلت الصورة يرجع للرسم العادي
const PRE = { najd:'', yemen:'y', iraq:'iraq_', nile:'nile_', sham:'sham_', oman:'oman_', coast:'hejaz_' }, own = (r, n) => MODELS[PRE[r]+n] ? PRE[r]+n : n;   // اللي ما له نسخة خاصة ياخذ نسخة نجد
// كل مودل ملف لحاله، وينزل أول ما نحتاجه (want): منطقتك أول، ومناطق المنافسين إذا رحت لها
let open = 0;
const want = q => q.job || (open++, q.job = (async () => { const im = new Image(); im.src = q.src; try { await im.decode(); } catch { q.bad = true; return; } finally { if (!--open) document.body.dataset.all = 1; } const mk = f => { const o = document.createElement('canvas'); o.width = Math.ceil(im.width*f); o.height = Math.ceil(im.height*f); const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, o.width, o.height); return o; }; q.o = mk(1); q.half = mk(.5); q.q4 = mk(.25); })());
const NONE = { o:null }, model = (n, m) => { const q = MODELS[n]; if (!q || q.bad) return null; if (!q.o) { want(q); delete document.body.dataset.all; return NONE; } const k = 'm'+n; return SP[k] || (SP[k] = { o:q.o, half:q.half, q4:q.q4, w:q.w/m, h:q.h/m, ox:q.ox/m, oy:q.oy/m }); };
// قبل أول رسمة: الأرض والخيام والمتحركات. بعدها مباني منطقتك كلها بالخلفية
const BASE = ['oasis0','oasis1','grass0','grass1','clay0','clay1','stones0','stones1','stones2','bush0','bush1','acacia','cap0'];
const loadModels = list => Promise.all(list.map(want));
const prefetch = r => { const P = PRE[r], L = Object.keys(MODELS).filter(n => P ? n.startsWith(P) && (P !== 'y' || n[0] === 'y') : !/^y|_/.test(n)); return loadModels([...L.filter(n => !/2|[a-z]3$/.test(n)), 'house0', 'farm1', 'pasture1', 'pit1', 'well1', 'lamp0'].map(n => MODELS[n] || MODELS[own(r, n)])).then(() => loadModels([...L.filter(n => !/[a-z]3$/.test(n)), 'farm2', 'pasture2', 'pit2', 'well2', 'port2', 'pearl2'].map(n => MODELS[n]))).then(() => loadModels([...L.filter(n => /[a-z]3$/.test(n)), 'glass3', 'paper3', 'wisdom3'].map(n => MODELS[n]))); };
const put = (p, x, y, m) => p.o && g.drawImage(p.half ? (z*D*m*p.w < p.q4.width ? p.q4 : z*D*m*p.w < p.half.width ? p.half : p.o) : p.o, x - p.ox*m, y - p.oy*m, p.w*m, p.h*m);
const age = (t, e) => { if (t !== 'house') e = Math.max(MODELS[t+1] ? 1 : MODELS[t+2] ? 2 : 3, e); return MODELS[t+e] ? e : 2; };   // اللي ما له شكل بعصر العلوم يبقى على شكل القوافل
const bldModel = (t, r, e) => model(own(r, t + age(t, e)), 1.45);
const bld = (t, r, e) => r in PRE && bldModel(t, r, e) || sprite('b'+t+r+e, 44, 40, 20, 24, h => drawBuilding(h, t, r, e));
const cap = (r, e, l = 0) => r in PRE && model(own(r, e === 2 ? 'cap2'+l : 'cap'+e), [1.5, 1.4, 1.12, 1.12][e]) || sprite('c'+r+e+l, 128, 112, 62, 78, h => { if (e > 1 && l) drawPalace(h, reg(r), l); drawTown(h, reg(r), Math.min(e, 2)); });
// جمل أو سفينة: الاتجاه من الحركة، والخطوة من الوقت، والحمل يتلون بلون البضاعة
const TINT = {};
function tinted(col) { if (TINT[col]) return TINT[col]; const L = ACTORS.load.o, M = ACTORS.mask.o, mk = () => { const o = document.createElement('canvas'); o.width = L.width; o.height = L.height; return o; }, a = mk(), b = mk(), x = a.getContext('2d'), y = b.getContext('2d');
  x.drawImage(L, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, a.width, a.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(M, 0, 0); y.drawImage(L, 0, 0); y.drawImage(a, 0, 0); return TINT[col] = b; }
function actor(kind, x, y, dx, dy, t, u, col) { const q = ACTORS[kind]; if (!q.o || !ACTORS.load.o || !ACTORS.mask.o) return false; const o = col ? tinted(col) : q.o, d = Math.round(Math.atan2(dy, dx)/(Math.PI/4)) & 7, k = Math.floor(t*9) % q.n, m = u/q.px; g.drawImage(o, k*q.s, d*q.s, q.s, q.s, x - q.ox*m, y - q.oy*m, q.s*m, q.s*m); return true; }
const mark = (l, i) => model(l + i%2, 1.45) || sprite('l'+l+i, 34, 32, 16, 19, h => landMark(h, l, i));

const minZ = () => Math.max(innerWidth/MW, innerHeight/MH);
function clamp() { z = Math.max(minZ(), Math.min(2.6, z)); const w = innerWidth/2/z, h = innerHeight/2/z; cx = Math.max(w, Math.min(MW-w, cx)); const low = !s?.me.capital && !atMenu ? $('pick').offsetHeight*.8/z : 0; cy = Math.max(h, Math.min(MH-h+low, cy)); }   // low: تحت الخريطة مغطى بالبطاقات، فاليمن وعُمان يطلعون فوقها
// الدقة: دقة الشاشة كاملة (لين 3x). إذا الجهاز ما لحق ننزّل الأرض أول ثم الكل، ونرجع نرفع إذا ارتاح
// أيقونات الجوال: نفس الرسمة للأزرار وللعلامات فوق المباني
const ICO = { flag:'M5 21V4h13l-3 4.5 3 4.5H5', gold:'M12 3a9 9 0 1 0 .01 0M12 8l4 4-4 4-4-4z', people:'M9 4a3.5 3.5 0 1 0 .01 0M2.5 20c0-4 3-6.500 6.500-6.500s6.500 2.500 6.500 6.500M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14c2.200.8 3.500 3 3.500 6', mood:'M12 3a9 9 0 1 0 .01 0M8.500 10v.01M15.500 10v.01M8 14.500c2 2.500 6 2.500 8 0', sad:'M12 3a9 9 0 1 0 .01 0M8.500 10v.01M15.500 10v.01M8 16.500c2-2.500 6-2.500 8 0', rank:'M4 18h16l1.500-11-5.500 4-4-7-4 7L2.500 7z', build:'M13.500 6.500l4 4M4 20l9.500-9.500M11 4l9 9 1.500-3.500L14.500 2.500z', shop:'M4.500 11v9h15v-9M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M10 20v-5h4v5', pause:'M8 5v14M16 5v14', play:'M7 4l13 8-13 8z', tip:'M9.500 18h5M10.500 21h3M12 3a6 6 0 0 1 4 10.500c-.8.8-1 1.500-1 2H9c0-.5-.2-1.200-1-2A6 6 0 0 1 12 3', more:'M5 12h.01M12 12h.01M19 12h.01', done:'M6 6l12 12M18 6L6 18', anchor:'M12 8v13M12 3a2.500 2.500 0 1 0 .01 0M8 11h8M4 14c.5 4 4 7 8 7s7.500-3 8-7', sun:'M12 8a4 4 0 1 0 .01 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5', back:'M9 5l7 7-7 7', done2:'M12 4v11M7 11l5 5 5-5M5 20h14', wait:'M6 3h12M6 21h12M7 3c0 5 10 7 10 18M17 3c0 5-10 7-10 18' };
const ico = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${k === 'more' ? ' style="stroke-width:4"' : ''}><path d="${ICO[k]}"/></svg>`;
let ease = 0; const EASE = [[1, 1], [.75, 1], [.6, .8], [.5, .67]];
function size() { document.body.classList.toggle('mini', small()); const d = Math.min(3, devicePixelRatio||1), [a, b] = EASE[ease]; D = Math.max(1, d*b); c.width = Math.round(innerWidth*D); c.height = Math.round(innerHeight*D); Ground.size(Math.round(innerWidth*Math.max(1, d*a)), Math.round(innerHeight*Math.max(1, d*a))); clamp(); }
let fT = 0, fN = 0, fSum = 0, was = 0, lock = false, busy = 0, idle = 0, good = 0, tries = 0;
function pace(ms) { const d = ms - fT; fT = ms; if (!open) idle = ms; else if (ms - idle < 12000) busy = ms + 2500;   // وقت التحميل ما ينحسب: الجهاز مشغول مو بطيء. وإذا طوّل (نت ضعيف) نرجع نقيس
  if (ms < busy) { fN = fSum = was = good = 0; return; }
  if (lock || d > 1500 || d <= 0) return; fSum += Math.min(d, 250); if (++fN < 45) return; const a = fSum/fN, took = fSum; fN = fSum = 0;   // تعليقة وحدة ما تنزّل الدقة
  if (was && a > was*.88) { ease--; lock = true; size(); return; }   // التنزيل ما فاد (مثل وضع توفير البطارية): رجّع الدقة
  was = 0; if (a > 27 && ease < 3) { was = a; ease++; good = 0; size(); }
  else if (!ease || a > 19) good = 0; else if (tries < 2 && (good += took) >= 6000) { good = 0; tries++; ease--; size(); } }   // مرتاح 6 ثواني ورا بعض: نرفع الدقة، ومرتين بالكثير عشان ما تتذبذب
function flyTo(x, y, zz) { fly = { a:[cx,cy,z], b:[x,y,zz], t:performance.now() }; }
const goHome = () => { const [x, y] = center(idx(s.me.capital)); flyTo(x, y + 20, HOME()); };
const toCell = (px, py) => { const x = Math.floor((cx + (px - innerWidth/2)/z)/C), y = Math.floor((cy + (py - innerHeight/2)/z)/C); return x < 0 || y < 0 || x >= B.W || y >= B.H ? -1 : y*B.W + x; };

function recompute() { // بعد أي تغيير بالمباني
  dirty = false; dirtyN++; roads = [];
  for (const who of G.all(s)) { if (!s[who].capital) continue;
    const d = G.distances(s, who), up = i => { let best = i; for (const j of [i+1, i-1, i+B.W, i-B.W]) if (d.has(j) && d.get(j) < d.get(best) && Math.abs(j%B.W - i%B.W) < 2) best = j; return best; };
    for (const [i] of d) { const def = B.BUILD[s.map[i].b]; if (!def?.out) continue; const path = [i]; let k = i; while (d.get(k) > 0 && path.length < 99) { const n = up(k); if (n === k) break; path.push(k = n); } if (path.length > 1) roads.push({ who, good:def.out, path }); } }
  valid = null;
  if (tool && tool !== 'x' && s.me.capital) { valid = []; const [X, Y] = s.me.capital; const gold = s.me.gold; s.me.gold = 1e9; for (let y = Math.max(0, Y-24); y < Math.min(B.H, Y+25); y++) for (let x = Math.max(0, X-24); x < Math.min(B.W, X+25); x++) if (!G.canBuild(s, 'me', tool, x, y)) valid.push(y*B.W+x); s.me.gold = gold; }
}

function drawRoads(x0, x1, y0, y1, paved) { // ترابي، وبعد عصر القوافل مرصوف
  for (const [col, w, dash] of paved ? [['rgba(44,28,18,.8)', 17], ['#a8967c', 14], ['#e6dac0', 10], ['rgba(120,98,70,.75)', 9, [1.2, 6.8]]] : [['rgba(70,38,14,.55)', 15], ['#e3c58e', 11.5], ['#cda86c', 5]]) { g.setLineDash(dash || []); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y*B.W+x, a = s.map[i]; if (a.b !== 'road' || (look(a.owner, i) > 1) !== paved) continue; const [px, py] = center(i); g.moveTo(px, py); g.lineTo(px + .1, py);
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { if (x+dx < 0 || x+dx >= B.W || y+dy < 0 || y+dy >= B.H) continue; const o = s.map[i + dx + dy*B.W]; if (o.b && o.owner === a.owner) { const k = o.b === 'road' ? .5 : .72; g.moveTo(px, py); g.lineTo(px + dx*C*k, py + dy*C*k); } } }
    if (dash) g.lineCap = 'butt'; g.stroke(); g.setLineDash([]); }
}
// نفس الطرق لكن للأرض الجديدة: تنرسم في ground.js، وهنا بس نقول له وين الطرق والمباني
function groundRoads() {
  const key = [s.me.region, G.all(s).map(w => s[w].era + '' + (s[w].pop >= 14)), trans ? Math.round(waveR/24) : -1, dirtyN].join(); if (key === gKey) return; gKey = key; const L = [];
  s.map.forEach((a, i) => { if (!a.b) return; const x = i % B.W, y = Math.floor(i/B.W); if (a.b !== 'road') { L.push({ x, y, kind: a.b === 'capital' ? 'cap' : a.b === 'farm' || a.b === 'pasture' ? 'farm' : 'bld' }); return; }
    const dirs = []; for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { if (x+dx < 0 || x+dx >= B.W || y+dy < 0 || y+dy >= B.H) continue; const o = s.map[i + dx + dy*B.W]; if (o.b && o.owner === a.owner) dirs.push([dx, dy, o.b === 'road' ? .5 : .78]); }
    L.push({ x, y, kind:'road', paved: look(a.owner, i) > 1, dirs }); });
  Ground.roads(L, key);
}
let tipKey = '', tipT = 0, gKey = '', dirtyN = 0;
// صخور وشجيرات متفرقة تملأ الفراغ: مكانها ثابت من رقم الخانة، وتختفي إذا انبنى عليها
// خانة على الساحل: نزيح اللي عليها لجهة اليابسة عشان ما يطلع فوق الماي
const INL = {}, inland = i => INL[i] || (INL[i] = [[1, 0], [-1, 0], [0, 1], [0, -1]].reduce((o, [dx, dy]) => s.map[i + dx + dy*B.W]?.land === 'sea' ? [o[0] - dx*17, o[1] - dy*13] : o, [0, 0]));
const SCAT = { sand:['stones0','stones2','bush0','bush0','stones1'], grass:['bush1','bush1','acacia','stones1'], clay:['stones1','stones0'], oasis:['bush1','stones2'] };
function scatter(x0, x1, y0, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y*B.W+x, a = s.map[i], L = SCAT[a.land]; if (!L || a.b) continue;
  for (let k = 0; k < 2; k++) { const h = Math.imul(i*2 + k + 1, 2654435761) >>> 0, u = (h >>> 4) % 100; if (u > (a.land === 'sand' ? 30 : 22)) continue; const n = L[(h >>> 11) % L.length], p = model(n, 1); if (!p) continue; const [px, py] = center(i), [ox, oy] = inland(i), m = .55 + (h >>> 14) % 60/100; put(p, px + ox + ((h >>> 20) % 41 - 20), py + oy + ((h >>> 25) % 37 - 18), n === 'acacia' ? m*.9 + .3 : m); } } }
function label(t, x, y, px, col = '#4a1c0c') { if (atMenu) return; g.font = px + 'px Rakkas,Tajawal,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(250,234,200,.9)'; g.lineWidth = px*.2; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
const P2 = {};
function badge(x, y, t, col, k) { if (atMenu) return; if (k && mini()) { g.fillStyle = col; g.strokeStyle = '#fff3d6'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.stroke(); g.save(); g.translate(x - 6.6, y - 6.6); g.scale(.55, .55); g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; g.stroke(P2[k] ??= new Path2D(ICO[k])); g.restore(); return; } g.font = '700 11px Tajawal,Tahoma'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(t).width + 11; g.fillStyle = col; g.strokeStyle = '#fff3d6'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x - w/2, y - 8.5, w, 17, 8.5); g.fill(); g.stroke(); g.fillStyle = '#fff3d6'; g.fillText(t, x, y + .5); }

// علم قماش يرفرف: ثنيات فاتحة وغامقة بدل الحد الأسود
function flag(x, y, col, t) { const H = 30, W = 21, h = 12.5, y0 = y - H; g.lineCap = 'round'; g.strokeStyle = 'rgba(40,22,10,.9)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y0 - 1); g.stroke(); g.strokeStyle = 'rgba(214,160,92,.9)'; g.lineWidth = .7; g.beginPath(); g.moveTo(x - .35, y); g.lineTo(x - .35, y0 - 1); g.stroke();
  const f = u => Math.sin(t*3.4 - u*4.6)*2.3*u; g.beginPath(); g.moveTo(x, y0); for (let k = 1; k <= 8; k++) g.lineTo(x + W*k/8, y0 + f(k/8)); for (let k = 8; k >= 0; k--) g.lineTo(x + W*k/8, y0 + h + f(k/8)*1.15); g.closePath(); g.fillStyle = col; g.fill();
  const q = g.createLinearGradient(x, 0, x + W, 0); for (let k = 0; k <= 8; k++) { const v = Math.cos(t*3.4 - k/8*4.6)*(.25 + k/16); q.addColorStop(k/8, v > 0 ? `rgba(255,240,205,${v*.62})` : `rgba(20,8,0,${-v*.68})`); } g.fillStyle = q; g.fill(); g.fillStyle = '#e8bf62'; g.beginPath(); g.arc(x, y0 - 2, 1.7, 0, 7); g.fill(); }

function frame(ms) {
  const t = ms/1000; pace(ms); if (trans) wave(ms);
  if (fly) { const k = Math.min(1, (ms - fly.t)/1100), e = k*k*(3-2*k); [cx, cy, z] = fly.a.map((v, i) => v + (fly.b[i]-v)*e); if (k === 1) fly = null; clamp(); }
  if (atMenu && !fly && !calm()) { cx = menuAt[0] + Math.sin(t*.13)*16; cy = menuAt[1] + Math.sin(t*.09)*7; clamp(); }
  if (dirty) recompute();
  g.setTransform(z*D, 0, 0, z*D, (innerWidth/2 - cx*z)*D, (innerHeight/2 - cy*z)*D); g.imageSmoothingQuality = 'high';
  const gl = Ground.ok, own = s.me.capital;
  if (gl) { groundRoads(); Ground.draw({ cx, cy, k:z*$('ground').width/innerWidth, t:calm() ? 0 : t, era:own ? s.me.era : 0, cine:!!trans, wave:waveR, cap:own && center(idx(own)) }); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.restore(); }
  else if (img.naturalWidth) g.drawImage(img, 0, 0, MW, MH); else { g.fillStyle = '#cfa871'; g.fillRect(0, 0, MW, MH); }
  const wx = innerWidth/2/z, wy = innerHeight/2/z, x0 = Math.max(0, Math.floor((cx-wx)/C)-1), x1 = Math.min(B.W-1, Math.ceil((cx+wx)/C)+1), y0 = Math.max(0, Math.floor((cy-wy)/C)-1), y1 = Math.min(B.H-1, Math.ceil((cy+wy)/C)+1);
  // عصر الممالك مغبّر، وعصر القوافل ألوانه صافية
  if (!gl && s.me.capital && (s.me.era === 1 || trans && s.me.era === 2)) { g.fillStyle = 'rgba(226,204,166,.3)'; g.beginPath(); g.rect(cx-wx, cy-wy, wx*2, wy*2); if (trans && waveR) { const [a, b] = center(idx(s.me.capital)); g.arc(a, b, waveR, 0, 7, true); } g.fill('evenodd'); }
  const near = z > .5, close = z > .8; if (close) scatter(x0, x1, y0, y1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y*B.W+x, a = s.map[i]; if (a.b || !LANDS[a.land] || a.land === 'sand' || (!close && a.land !== 'oasis')) continue; const [px, py] = center(i), h = i*2654435761 >>> 0; const [ox, oy] = inland(i); put(mark(a.land, i*7%5), px + ox + h%17 - 8, py + oy + (h >>> 8)%13 - 6, 1.3 + (h >>> 16)%30/100); }
  if (spot) { const a = (performance.now() - spot.t)/1000; if ((spot.plan ? tool !== 'road' : a > 14) || s.map[spot.i].b && tool) spot = null; else { const [x, y] = center(spot.i), r = 30 + (calm() ? 0 : 5*Math.sin(t*5)); for (const [c, w] of [['rgba(60,24,8,.7)', 8], ['#ffe08a', 4.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } } }   // حلقة «وينه؟»
  if (valid && near) { const a = .5 + .2*Math.sin(t*4); for (const i of valid) { const [px, py] = center(i); g.fillStyle = `rgba(255,246,205,${a*.55})`; g.strokeStyle = `rgba(110,50,20,${a+.2})`; g.lineWidth = 1.8; g.beginPath(); g.roundRect(px-C/2+3, py-C/2+3, C-6, C-6, 7); g.fill(); g.stroke(); } }
  if (!gl) { drawRoads(x0, x1, y0, y1, false); drawRoads(x0, x1, y0, y1, true); } routes();
  for (const i of s.me.lost || []) if (!s.map[i].b) { const [px, py] = center(i); g.fillStyle = `rgba(214,170,104,${.6 + .2*Math.sin(t*5)})`; g.strokeStyle = '#b02a18'; g.lineWidth = 2.5; g.setLineDash([6, 5]); g.beginPath(); g.roundRect(px-C/2+5, py-C/2+5, C-10, C-10, 8); g.fill(); g.stroke(); g.setLineDash([]); }
  if (hover >= 0 && tool && near && !s.map[hover].b) { const [px, py] = center(hover), bad = tool !== 'x' && G.canBuild(s, 'me', tool, hover%B.W, Math.floor(hover/B.W)); if (tool !== 'x' && tool !== 'road') { g.globalAlpha = bad ? .35 : .75; put(bld(tool, s.me.region, look('me')), px, py, 1.45); g.globalAlpha = 1; } g.strokeStyle = bad ? '#b02a18' : '#3f7a2c'; g.lineWidth = 3; g.strokeRect(px-C/2+2, py-C/2+2, C-4, C-4); }
  // قوافل: من كل مبنى إلى العاصمة
  const items = [];
  if (near) roads.forEach((r, n) => { const L = r.path.length-1, v = ((t*(paused ? 0 : .45)*Math.min(2, speed) + n*1.7) % (L*2+2)); const back = v > L+1; if (v > L && !back) return; const q = Math.min(L-.001, Math.max(0, back ? L*2+2-v : v)), i = Math.floor(q), a = center(r.path[i]), b = center(r.path[i+1]), f = q-i, dx = (b[0]-a[0])*(back ? -1 : 1), dy = (b[1]-a[1])*(back ? -1 : 1);
    items.push([a[1]+(b[1]-a[1])*f + 3, () => { if (actor('camel', a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f+4, dx, dy, paused ? 0 : t+n, 9.5, back ? null : LOADC[r.good])) return; g.save(); g.translate(a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f+4); g.scale(dx < 0 ? -1.5 : 1.5, 1.5); camel(g, t+n, back ? null : LOADC[r.good]); g.restore(); }]); });
  // المزارع: يوصّل التمر على رجوله من النخل للعاصمة ويرجع. خطوته من المسافة، فقدمه ما تزلق
  if (close) roads.forEach((r, n) => { if (r.good !== 'dates') return; const L = r.path.length-1, w = L*C, v = ((t*(paused ? 0 : 8)*Math.min(2, speed) + n*61) % (w*2)); if (L < 1) return; const back = v > w, q = Math.min(L-.001, (back ? w*2-v : v)/C), i = Math.floor(q), a = center(r.path[i]), b = center(r.path[i+1]), f = q-i, e = back ? -1 : 1, dx = (b[0]-a[0])*e, dy = (b[1]-a[1])*e, x = a[0]+(b[0]-a[0])*f - dy/C*5, y = a[1]+(b[1]-a[1])*f + dx/C*5 + 2; items.push([y, () => actor('farmer', x, y, dx, dy, v/9.24*ACTORS.farmer.n/9, 7)]); });
  trains(items, t);
  const dist = near && s.me.capital ? G.distances(s, 'me') : null;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y*B.W+x, a = s.map[i]; if (!a.b) continue; const [px, py] = center(i), who = a.owner, r = s[who].region, e = look(who, i);
    if (a.b === 'road') { if (e > 1 && close && (x*2 + y*3) % 5 === 0) items.push([py+4, () => { const p = model('lamp0', 1); if (p) put(p, px+11, py-5, 1); }]); continue; }
    const pop = trans && who === 'me' && waveR > fromCap(i) ? 1 + .35*Math.exp(-(waveR - fromCap(i))/70) : 1;   // يقفز وقت ما توصله الموجة
    if (a.b === 'capital') items.push([py+12, () => { const l = trans && who === 'me' && s.me.era === 2 ? 0 : Math.min(3, s[who].palace), p = cap(r, e, l), m = [1.5, 1.4, 1.12, 1.12][e] + (p.half ? 0 : l*.04); put(p, px, py, m*pop); if (p.half) flag(px - [12, 10, 51, 55][e], py - [15, 26, 13, 13][e], COL[who], t); else flag(px + 4 - (l ? 62 : 0), py - [16, 24, 28, 28][e] + (l ? 14 : 0), COL[who], t); }]);
    else items.push([py+8, () => { const w = B.BUILD[a.b].shore ? center(G.shore(i)) : [px, py]; if (a.b === 'pearl' && close) divers(i, w, t, !G.rough(s.t)); put(bld(a.b, r, e), px + (w[0]-px)*.3, py + (w[1]-py)*.3, 1.45*pop);   // الميناء قريب من الموج
      if (a.b === 'kiln' || (a.b === 'house' && i%3 === 0)) for (let k = 0; k < 3; k++) { const v = (t*.3 + k/3 + i*.13) % 1; g.fillStyle = `rgba(240,230,212,${.4*(1-v)})`; g.beginPath(); g.arc(px - (a.b === 'kiln' && e > 1 && r in PRE ? 8 : 0) + Math.sin(v*6+i)*3 + v*6, py - 21 - v*24, 2 + v*5, 0, 7); g.fill(); }
      if (who === 'me' && dist && !trans) { if (!dist.has(i)) badge(px, py-27, 'مقطوع', '#b02a18', 'done'); else { const st = s.me.state?.[i]; if (st) badge(px, py-27, { workers:'ناقص عمال', input:'ينتظر ' + B.NAMES[B.BUILD[a.b].in], full:'مليان، بع', sea:'البحر هايج' }[st], { workers:'#a35a0c', input:'#6d4a26', full:'#2f6d3a', sea:'#1f5f78' }[st], { workers:'people', input:'wait', full:'gold', sea:'anchor' }[st]); } } }]); }
  items.sort((a, b) => a[0]-b[0]).forEach(q => q[1]()); drawShine();
  // أسماء المناطق، وقبل البداية تطلع كل المدن للاختيار
  const u = Math.max(.75, Math.min(1.9, .62/z));
  for (const [k, p] of Object.entries(GRID.start)) { const [px, py] = center(idx(p)), taken = s.map[idx(p)].b === 'capital';
    if (!s.me.capital) { const on = picked === k && step === 'where', m = u*(on ? 2.5 + .1*Math.sin(t*4) : 1.7); if (on) { g.fillStyle = 'rgba(255,240,190,.55)'; g.beginPath(); g.ellipse(px, py, 95*u, 55*u, 0, 0, 7); g.fill(); g.strokeStyle = '#7a2e17'; g.lineWidth = 3*u; g.stroke(); } put(cap(k, on ? 2 : 0), px, py, on ? m*.72 : m); if (step === 'where') label(B.REGION[k].name, px, py + (on ? 74 : 36)*u, (on ? 44 : 32)*u); }
    else if (!taken) { if (near && !s.map[idx(p)].b) put(cap(k, 1), px, py, 1.2); if (!near || z < .9) label(B.REGION[k].name, px, py + (near ? 40 : 0), 30*u, 'rgba(74,28,12,.75)'); }
    else if (s.me.region !== k || z < .9) { const w = s.map[idx(p)].owner; label(w === 'me' ? B.REGION[k].name : mini() ? B.TYPE[s[w].type].name : title(w), px, py + (z > .9 ? 44 : 60*u), z > .9 ? 22 : (mini() ? 26 : 34)*u, COL[w]); } }
  if (s.me.capital) for (const [r, w] of Object.entries(s.pacts)) { const [px, py] = center(idx(GRID.start[r])), m = Math.max(1, .8/z), q = (ms - (seals[r] || -9e9))/1600; if (q < 1 && !calm()) for (const k of [0, .25]) { const v = q - k; if (v <= 0) continue; g.strokeStyle = `rgba(255,214,110,${1 - v})`; g.lineWidth = 5*m*(1 - v) + 1; g.beginPath(); g.ellipse(px, py, 120*m*v, 72*m*v, 0, 0, 7); g.stroke(); }
    g.save(); g.translate(px + 40*m, py + 6*m); g.scale(1.25*m, 1.25*m); g.fillStyle = 'rgba(40,20,8,.3)'; g.beginPath(); g.ellipse(2, 1, 8, 3, 0, 0, 7); g.fill(); flag(0, 0, COL[w], t); g.fillStyle = '#ffe9ae'; g.strokeStyle = 'rgba(60,24,8,.7)'; g.lineWidth = .8; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI/2 + k*Math.PI/5, l = k % 2 ? 1.9 : 4.3; g.lineTo(10 + Math.cos(a)*l, -23.5 + Math.sin(a)*l); } g.closePath(); g.stroke(); g.fill(); g.restore(); }
  if (!gl) for (let i = 0; i < 5; i++) { const x = ((i*911 + t*9) % (MW+900)) - 450, y = (i*777+300) % MH; g.save(); g.translate(x, y); g.scale(1, .5); const r = g.createRadialGradient(0, 0, 10, 0, 0, 330); r.addColorStop(0, 'rgba(30,20,20,.14)'); r.addColorStop(1, 'rgba(30,20,20,0)'); g.fillStyle = r; g.fillRect(-330, -330, 660, 660); g.restore(); }
  if (trans && waveR) glow(t);
  const h = s.me.capital && !trans ? hint() : '', hk = h.replace(/\d+/g, ''); if (hk !== tipKey) { tipKey = hk; tipT = ms + 6000; } const hid = mini() && ms > tipT; $('tip').classList.toggle('new', hid && !!h);
  const m = trans ? '' : ms < noteT ? note : hid ? (paused && s.me.capital && !atMenu && mini() ? 'اللعبة واقفة، اضغط ▶' : '') : h; if ($('msg').textContent !== m) $('msg').textContent = m; $('msg').classList.toggle('note', !trans && ms < noteT);
  requestAnimationFrame(frame);
}

// ---- الانتقال بين العصور ----
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function startWave() {
  const [x, y] = center(idx(s.me.capital)); tool = null; $('side').classList.remove('open'); waveR = 0;
  trans = { t: performance.now(), half: false }; document.body.classList.add('cine'); $('cine').innerHTML = `<span>انتهى ${B.ERA_NAMES[s.me.era - 1]}</span>`; flyTo(x, y + 10, HOME()); SND.play('era', 1, 0, calm() ? 2.4 : 0);   // الضربة الكبيرة عند 2.6 ث مع اسم العصر
}
function wave(ms) {
  const k = (ms - trans.t)/1000, max = Math.hypot(innerWidth, innerHeight)/z*.62;
  waveR = k < 1.6 ? 0 : Math.pow(Math.min(1, (k - 1.6)/3), 1.5)*max;
  if (k > 2.6 && !trans.half) { trans.half = true; document.body.classList.add('era' + s.me.era); $('cine').innerHTML = `<b>${B.ERA_NAMES[s.me.era]}</b><span>${s.me.era > 2 ? 'حوالي سنة 800 للميلاد' : 'حوالي سنة 1000 قبل الميلاد'}</span>`; }
  if (k > 6 || (calm() && k > 1)) endWave();
}
function endWave() {
  if (performance.now() - trans.t < 5900) SND.stop('era'); trans = null; dirty = true; document.body.classList.remove('cine'); document.body.classList.add('era' + s.me.era); const e3 = s.me.era > 2;
  if (e3) dialog(B.ERA_NAMES[3], (s.me.freeSci ? 'أنت أول من دخله! هديتك: أول علم ببلاش، اختره من لوحة السوق.' : G.nameOf(s, s.firstEra3) + ' سبقك وأخذ الهدية، بس العلم اللي سبقك له أحد أرخص عليك.') + '\n\nمعمل الزجاج: من رمل الصحراء، أغلى بضاعة تصنعها.\nمعمل الورق: من نخلك.\nبيت الحكمة: ياكل ورق ويطلّع علم.\nوبالعلم تكتشف ستة علوم، وكل علم ميزة تبقى معك. أنت تختار بأيها تبدا.\nوإذا قلّ التمر، مدينتك تشتري أكلها بالذهب بدل المجاعة.', 'يلا', () => {}, 'شوف مدينتك');
  else dialog('عصر القوافل', (s.me.gift ? 'أنت أول من دخله! هديتك: 20٪ زيادة على كل بيعة.' : G.nameOf(s, s.firstEra) + ' سبقك وأخذ الهدية، بس السباق ما خلص.') + '\n\nالخان: قوافل تبيع وترجع بلبان.' + (B.REGION[s.me.region].coast ? '\nالميناء: كل سفينة بقافلتين.\nالمغاص: لؤلؤ، أغلى بضاعة.' : '\nقوافلك أسرع وأأمن، لأن مدينتك داخل البر.') + '\nبيت العطور: عطر غالي من اللبان.' + `\nالعهود: أول من يوصّل ${B.PACT.trips === 2 ? 'قافلتين سالمتين' : B.PACT.trips + ' قوافل سالمة'} لمدينة يكسب عهدها وميزتها.\nعشان تفوز: اجمع ألقاب أكثر من المنافسين.`, 'يلا', () => {}, 'شوف مدينتك');
  const d = document.createElement('div'); d.className = 'pics'; for (const k of e3 ? ['glass','paper','wisdom'] : B.REGION[s.me.region].coast ? ['khan','port','pearl','attar'] : ['khan','attar']) { const o = document.createElement('canvas'); o.width = o.height = 200; const h = o.getContext('2d'); if (!icon(h, k, s.me.era, 200, 200)) { h.translate(94, 122); h.scale(4.6, 4.6); drawBuilding(h, k, reg(s.me.region), 2); } d.append(o); } $('dlg').insertBefore(d, $('dlg').children[1]);
  ui(); $('tools').scrollLeft = 0;
}
function glow(t) { const [x, y] = center(idx(s.me.capital)), w = 90, r = g.createRadialGradient(x, y, Math.max(0, waveR-w), x, y, waveR+w*.4); r.addColorStop(0, 'rgba(255,214,110,0)'); r.addColorStop(.7, 'rgba(255,220,130,.6)'); r.addColorStop(.8, 'rgba(255,250,220,.95)'); r.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = r; g.beginPath(); g.arc(x, y, waveR+w*.4, 0, 7); g.fill();
  for (let i = 0; i < 70; i++) { const a = i*2.4 + t*.25, q = waveR - 12 - (i*37 % 130), v = 1.5 + i%3; if (q < 0) continue; g.fillStyle = i % 3 ? 'rgba(255,226,140,.9)' : 'rgba(255,255,240,.95)'; g.beginPath(); g.arc(x + Math.cos(a)*q, y + Math.sin(a)*q - (i*13 % 30), v, 0, 7); g.fill(); } }

// ---- قوافل بين المدن ----
const legs = (who, c) => { const a = center(idx(s[who].capital)), b = center(idx(GRID.start[c.to])), m = [(a[0]+b[0])/2 + (b[1]-a[1])*.12, (a[1]+b[1])/2 - (b[0]-a[0])*.12]; return q => { const u = 1-q; return [u*u*a[0] + 2*u*q*m[0] + q*q*b[0], u*u*a[1] + 2*u*q*m[1] + q*q*b[1]]; }; };
// السفينة تمشي على خانات البحر من الميناء، والخط ملسّم عشان ما يتكسر
const lanes = {}, lane = c => lanes[c.port + c.to] ??= (() => { const P = [c.port, ...(G.seaPath(c.port, c.to) || [])].map(center), n = P.length - 1, W = 3; return P.map((p, k) => { const w = Math.min(W, k, n - k), q = P.slice(k - w, k + w + 1); return [q.reduce((a, v) => a + v[0], 0)/q.length, q.reduce((a, v) => a + v[1], 0)/q.length]; }); })();
const sail = c => { const L = lane(c), n = L.length - 1; return q => { const k = Math.max(0, Math.min(n, q*n)), i = Math.min(n - 1, Math.floor(k)), f = k - i; return [L[i][0] + (L[i+1][0] - L[i][0])*f, L[i][1] + (L[i+1][1] - L[i][1])*f]; }; }, way = (who, c) => c.sea ? sail(c) : legs(who, c);
function routes() { for (const c of s.me.cars) { const at = way('me', c), N = c.sea ? 60 : 24; g.strokeStyle = c.sea ? 'rgba(255,248,222,.85)' : 'rgba(122,46,23,.75)'; g.lineWidth = Math.max(3, 2.2/z); g.lineCap = 'round'; g.setLineDash([2, Math.max(12, 9/z)]); g.beginPath(); for (let k = 0; k <= N; k++) g.lineTo(...at(k/N)); g.stroke(); g.setLineDash([]); } }
function trains(items, t) { const m = Math.max(1.7, 1.15/z);
  for (const who of G.all(s)) for (const c of s[who].cars) { const at = way(who, c), p = Math.min(1, (s.t + (paused ? 0 : acc/4) - c.from)/c.time), back = p > .5, pos = q => back ? 2 - q*2 : q*2;
    for (let k = 0; k < (who === 'me' ? 4 : 2); k++) { const q = pos(p), P = at(q), Q = at(Math.max(0, Math.min(1, q + (back ? -.02 : .02)))), dx = Q[0]-P[0], dy = Q[1]-P[1], L = Math.hypot(dx, dy) || 1, x = P[0] - dx/L*k*15*m, y = P[1] - dy/L*k*15*m, i = Math.floor(y/C)*B.W + Math.floor(x/C), sea = c.sea ? s.map[i]?.land === 'sea' || q < .06 || q > .97 : s.map[i]?.land === 'sea'; if (sea && (c.sea ? k : k % 2)) continue; const M = c.sea ? 1.35 : 1;   // الأسطول سفينة وحدة كبيرة، وتصير جمال وهي تعبر برزخ السويس
      items.push([y+6, () => { const top = () => { if (!k) flag(x + (dx < 0 ? -4 : 4), y - 9*m, COL[who], t); }; if (sea ? actor('dhow', x, y + Math.sin(t*1.6+k)*1.2, dx, dy, 0, 6.4*m*M) : actor('camel', x, y, dx, dy, paused ? 0 : t+k*.7, 6.3*m, back ? LOADC.incense : LOADC[c.good])) return top(); g.save(); g.translate(x, y); g.scale(dx < 0 ? -m : m, m); if (sea) { g.scale(1.1*M, 1.1*M); dhow(g, t+k); } else camel(g, t+k*.7, back ? LOADC.incense : LOADC[c.good]); g.restore(); top(); }]); } } }

// قارب الغوص قدام المغاص، والغواصين حوله: ينزلون ويطلعون، وحلقات الموج مكانهم
function divers(i, [x, y], t, calmSea) { const [px, py] = center(i), dx = x - px, dy = y - py, X = x + dx*.45, Y = y + dy*.45 + 4;
  if (calmSea) for (let k = 0; k < 3; k++) { const v = calm() || paused ? .2 + k*.25 : (t*.16 + k/3 + i*.07) % 1, a = k*2.1 + i, ox = X + Math.cos(a)*24, oy = Y + 7 + Math.sin(a)*9; g.strokeStyle = `rgba(255,255,255,${.6*(1 - v)})`; g.lineWidth = 1.3; g.beginPath(); g.ellipse(ox, oy, 3 + v*9, 1.6 + v*4.6, 0, 0, 7); g.stroke(); if (v < .4) { g.fillStyle = '#7a4a2a'; g.beginPath(); g.arc(ox, oy - 2, 2.3, 0, 7); g.fill(); g.fillStyle = '#f4ead6'; g.beginPath(); g.arc(ox, oy - 3.2, 1.9, Math.PI, 0); g.fill(); } }
  actor('dhow', X, Y + (paused ? 0 : Math.sin(t*(calmSea ? 1.4 : 3.6) + i)*(calmSea ? 1 : 2.4)), dy ? 1 : 0, dy ? .2 : 1, 0, 6.6); }
// دانة جديدة: لمعة فوق المغاص ورسالة
let danaSeen = null, shine = null;
function watchDana() { const k = s.me.stat.dana || 0; if (danaSeen?.s === s && k > danaSeen.k) { shine = { i:s.me.stat.danaAt, t:performance.now() }; say(`دانة! لؤلؤة نادرة، +${Math.round(B.DANA.gold*G.bonus(s, 'me'))} ذهب`); SND.play('palace'); } danaSeen = { s, k }; }
function drawShine() { if (!shine) return; const a = (performance.now() - shine.t)/2600; if (a > 1) { shine = null; return; } const [x, y] = center(shine.i), Y = y - 22 - a*26, R = 10 + 8*Math.sin(Math.min(1, a*3)*Math.PI/2); g.save(); g.globalAlpha = Math.min(1, (1 - a)*2); g.strokeStyle = '#ffe9a8'; g.lineWidth = 2.4; for (let k = 0; k < 8; k++) { const b = k*Math.PI/4 + (calm() ? 0 : a*1.5); g.beginPath(); g.moveTo(x + Math.cos(b)*(R + 4), Y + Math.sin(b)*(R + 4)); g.lineTo(x + Math.cos(b)*(R + 13), Y + Math.sin(b)*(R + 13)); g.stroke(); } const q = g.createRadialGradient(x - R*.35, Y - R*.4, 1, x, Y, R); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#f5e6e4'); q.addColorStop(1, '#bfa6b4'); g.fillStyle = q; g.beginPath(); g.arc(x, Y, R, 0, 7); g.fill(); g.restore(); }

function hint() { // الخطوة الجاية
  const n = s.me, has = t => s.map.some(q => q.owner === 'me' && q.b === t), jobs = s.map.reduce((a, q) => a + (q.owner === 'me' && B.BUILD[q.b]?.workers || 0), 0);
  if (n.hunger) return 'مجاعة! التمر خلص والإنتاج نزل للنص. ابنِ نخل زيادة';
  if (!has('farm')) return spot?.plan === 'farm' ? 'اضغط على الحلقة: ينمد الطريق وينبني أول نخل' : 'ابدأ بالنخل: اضغط على أقرب واحة، والطريق يوصلها لحاله';
  if (n.lost.some(i => !s.map[i].b)) return 'العاصفة طمرت طرق. اضغط على الخانات الحمراء وترجع (5 ذهب للوحدة)';
  if (n.happy < 35 && (has('kiln') || has('loom') || has('press'))) return 'الناس زعلانين والإنتاج يقل. خل عندك تمر وفخار وسدو ودبس';
  if (jobs > n.pop) return n.pop < n.room ? `مبانيك تحتاج ${jobs} عامل وعندك ${n.pop}. فيه ناس جايين` : `مبانيك تحتاج ${jobs} عامل وعندك ${n.pop}. ابنِ بيت`;
  if (!has('pasture') && !has('pit')) return 'وصّل طريق لمرعى أو طين، وابنِ عليه';
  if (!has('kiln') && !has('loom') && !has('press')) return 'حوّل الخام لبضاعة أغلى: فرن فخار أو بيت سدو أو معصرة';
  if (n.era > 1) { const last = r => who => !s.pacts[r] && r !== s[who].region && (s[who].trust[r] || 0) === B.PACT.trips - 1, go = Object.keys(B.REGION).find(r => last(r)('me') && !n.cars.some(c => c.to === r)); if (go) { const rv = s.rivals.find(last(go)); return `باقي لك ${B.PACT.trips > 1 ? 'قافلة وحدة' : 'رحلة'} وتكسب عهد ${B.REGION[go].name}${rv ? `. و${title(rv)} مثلك، اسبقه!` : ''}`; } }
  if (n.era < 3 && !G.eraMissing(s, 'me').length) return `جاهز! ادخل ${B.ERA_NAMES[n.era + 1]} من لوحة السوق`;
  if (!has('well') && n.gold > 150 && s.t < 420) return 'البئر يزيد النخل القريب منه ويحميه من الجفاف';
  if (!has('souq') && n.gold > 260) return 'السوق يخلي أسعارك تنزل أبطأ لما تبيع';
  if (n.era > 1 && !has('khan')) return 'ابنِ خان جنب الطريق، ومنه ترسل قوافل للمدن الثانية';
  if (B.BUILD[tool]?.shore && valid && !valid.length) return `مد طريق لساحل البحر أول، وبعدها ابنِ ${B.BUILD[tool].name} جنبه`;
  if (n.era > 1 && !has('attar')) return 'ابنِ بيت العطور: يحوّل لبان القوافل لعطر غالي';
  if (n.era > 1 && !has('port') && B.REGION[n.region].coast && n.gold >= G.costOf(n, 'port')) return 'مدينتك على البحر! ابنِ ميناء على الساحل، وكل سفينة تنحسب بقافلتين';
  if (n.era > 1 && !has('pearl') && B.REGION[n.region].coast && n.gold >= G.costOf(n, 'pearl')) return 'بحرك فيه لؤلؤ! ابنِ مغاص على الساحل، وبع اللؤلؤ أغلى من العطر';
  if (n.era > 2) { if (Object.keys(B.SCI).some(id => !G.sciWhy(s, 'me', id))) return 'تقدر تكتشف علم جديد، من لوحة السوق'; for (const [k, t] of [['paper', 'ابنِ معمل ورق: من نخلك، وبيت الحكمة يحتاجه'], ['wisdom', 'ابنِ بيت الحكمة: ياكل ورق ويطلّع علم'], ['glass', 'ابنِ معمل زجاج: من رمل الصحراء، وأغلى بضاعة تصنعها']]) if (!has(k)) return t; }
  if (n.era > 1 && !G.saving(s, 'me') && n.gold >= G.palaceCost(n)) return 'عندك ذهب يكفي تكبّر عاصمتك، من لوحة السوق';
  { const d = G.ranking(s)[0].who; if (d !== 'me' && s.hold[d] > 15) return `${title(d)} قرّب يفوز! بع أكثر عشان تنزل حصته`; }
  if (n.era === 2 && n.palace >= B.ERA3.palace - 1) return 'لعصر العلوم باقي لك: ' + G.eraMissing(s, 'me').filter(k => !(k in n.store)).map(k => `${Math.ceil(G.eraNeed(s, 'me')[k] - n[k])} ${ERAW[k][0]}`).concat(G.eraGoods(s, 'me').length < B.ERA_PICK ? ['بضاعتين من سدو وفخار وعطر'] : []).join('، ');
  if (n.buys) return `تمرك ما يكفي ناسك، والمدينة تشتري أكل بـ ${Math.ceil(n.buys*60)} ذهب في الدقيقة. ابنِ نخل أكثر`;
  if (n.era === 1) { const need = G.eraNeed(s, 'me'), g = need.gold - Math.floor(n.gold), p = need.pop - n.pop, k = B.ERA_PICK - G.eraGoods(s, 'me').length; return 'للعصر الجديد باقي لك: ' + [g > 0 && `${g} ذهب`, p > 0 && `${p} سكان`, k > 0 && `${B.ERA.pottery} من ${k > 1 ? 'بضاعتين' : 'بضاعة ثانية'} (فخار أو سدو أو دبس)`].filter(Boolean).join('، '); }
  return '';
}
// «وينه؟»: يطير بك لأقرب أرض فيها الخام، أو يختار لك المبنى الناقص
let spot = null;
function find(good) { const of = g => Object.entries(B.BUILD).find(q => q[1].out === g), [work, d] = of(good), car = d.in === 'incense', [raw, r] = car ? ['khan', B.BUILD.khan] : of(d.in), [X, Y] = s.me.capital, far = i => Math.abs(i%B.W - X) + Math.abs(Math.floor(i/B.W) - Y);
  $('side').classList.remove('open'); $('dlg').hidden = true; noteT = 0; const can = t => s.map.map((q, i) => i).filter(i => far(i) < 25 && !G.canBuild(s, 'me', t, i%B.W, Math.floor(i/B.W))).sort((a, b) => far(a) - far(b))[0], gold = s.me.gold; s.me.gold = 1e9; let i, say1 = 'ما لقيت مكان قريب، وسّع طريقك', plan = '';
  if (!G.count(s, 'me', raw) && !(car && G.count(s, 'me', 'port'))) { i = can(raw); if (i !== undefined) { tool = raw; say1 = car ? `العطر من لبان، واللبان يرجع مع القوافل. ابنِ خان هنا` : `هنا ${LANDS[r.on]}. اضغط عليه وينبني ${r.name}، وبعدها تحتاج ${d.name}`; }
    else { const q = s.map.map((q, i) => i).filter(i => s.map[i].land === r.on && !s.map[i].b).sort((a, b) => far(a) - far(b)).slice(0, 14).map(i => [G.roadTo(s, 'me', i%B.W, Math.floor(i/B.W)), i]).filter(q => q[0]).sort((a, b) => a[0].length - b[0].length)[0]; if (q) { i = q[1]; plan = raw; tool = 'road'; say1 = `اضغط على الحلقة: ينمد الطريق لل${LANDS[r.on]} وينبني ${r.name} (${(q[0].length - 1)*G.costOf(s.me, 'road') + G.costOf(s.me, raw)} ذهب)`; } } }
  else if (!G.count(s, 'me', work)) { i = can(work); tool = work; say1 = `${car ? 'اللبان يرجع مع قوافلك' : 'عندك ' + B.NAMES[d.in]}. الحين ابنِ ${d.name} جنب الطريق`; }
  else { i = s.map.findIndex(q => q.owner === 'me' && q.b === work); tool = null; say1 = car && s.me.store.incense < 1 ? 'خلص اللبان. أرسل قوافل من لوحة السوق، ترجع لك بلبان' : `${d.name} يطلّع ${B.NAMES[good]}. اصبر عليه ولا تبيعه، أو ابنِ واحد ثاني`; }
  s.me.gold = gold; if (i !== undefined) { spot = { i, plan, auto:true, t:performance.now() }; const [x, y] = center(i); flyTo(x, y, Math.max(1.1, HOME())); } roading = false; dirty = true; ui(); say(say1); }
// تقدمك للهدف: ذهب وسكان وبضاعتين، وبعد العصر أقرب طريق للفوز
const ERAW = { gold:['ذهب', 'بع بضاعتك'], pop:['سكان', 'ابنِ بيوت'], palace:['توسعة للعاصمة', 'كبّر عاصمتك'] };
// الطريق للعصر الجاي: نفس اللوحة لكل عصر
function eraRoad(n, ready) { const need = G.eraNeed(s, 'me'), got = G.eraGoods(s, 'me').length, first = n.era === 1 ? s.firstEra : s.firstEra3;
  const go = `<button id="adv" class="${ready ? 'go' : ''}" ${ready ? '' : 'disabled'}>ادخل العصر</button> ${first ? G.nameOf(s, first) + ' أخذ الهدية، بس العصر صار أرخص عليك' : 'الأول ياخذ هدية'}`;   // جاهز؟ الزر فوق عشان يبين على أصغر شاشة
  return `<h3>الطريق ل${B.ERA_NAMES[n.era + 1]}</h3>${ready ? go : ''}${ready || n.era > 1 ? '' : `<div class="goal">${GOAL}</div>`}<div>${n.era === 1 ? 'ذهب وسكان' : 'ذهب وسكان وعاصمة كبيرة'}، و<b>أي بضاعتين</b> من الثلاث، مو كلها (${got}/${B.ERA_PICK})</div>${Object.entries(need).map(([k, v]) => { const good = k in n.store, h = good ? n.store[k] : n[k], open = !(good && got >= B.ERA_PICK); return `<div class="need"><span>${good ? B.NAMES[k] : k === 'palace' ? 'العاصمة' : ERAW[k][0]}${h < v && open ? `<small>${good ? 'من ' + Object.values(B.BUILD).find(d => d.out === k).name : ERAW[k][1]}</small>` : ''}</span><span class="bar ${h >= v ? 'ok' : ''}"><i style="width:${Math.min(100, h/v*100)}%"></i></span><span>${Math.floor(h)}/${v}</span>${h < v && good && open ? `<button data-find="${k}">وينه؟</button>` : ''}</div>`; }).join('')}${ready ? '' : go}`; }
function sciPanel(n) { const L = Object.keys(B.SCI); return `<h3 style="margin-top:8px">العلوم ${n.sci.length}/${L.length}</h3>${n.sci.length < L.length ? `<div>${n.freeSci ? 'هديتك: اختر أول علم ببلاش' : `عندك <b>${Math.floor(n.lore)}</b> علم. ${G.count(s, 'me', 'wisdom') ? 'بيت الحكمة يزيده من الورق' : 'ابنِ بيت الحكمة عشان يزيد'}`}</div>` : ''}` + L.map(id => { const d = B.SCI[id], has = n.sci.includes(id), q = G.sciCost(s, 'me', id), why = G.sciWhy(s, 'me', id); return `<div class="sci ${has ? 'up' : ''}"><div><b>${has ? '★ ' : ''}${d.name}</b><small>${d.text}</small></div>${has ? '' : `<button data-sci="${id}" class="${why ? '' : 'go'}" ${why ? 'disabled' : ''}>${n.freeSci ? 'ببلاش' : `${q.lore} علم<br>${q.gold} ذهب`}</button>`}</div>`; }).join(''); }
function goal(n) { if (n.era < B.ERAS) { const need = G.eraNeed(s, 'me'), L = Object.keys(need).filter(k => !(k in n.store)); return [L.filter(k => n[k] >= need[k]).length + Math.min(B.ERA_PICK, G.eraGoods(s, 'me').length), L.length + B.ERA_PICK]; }
  return [G.titlesOf(s, 'me').length, Object.keys(B.TITLES).length]; }

const rows = {}, autoAll = () => B.GOODS.every(g => g in (s.me.auto || {}));
function ui() { icons(); watchPacts(); watchDana(); SND.watch(s, look('me'), !!trans, paused || atMenu, speed);
  const n = s.me, on = !!n.capital && !atMenu; $('menu').hidden = !atMenu; document.body.classList.toggle('title', atMenu); document.body.classList.toggle('picking', !n.capital && !atMenu); if (atMenu) document.body.classList.remove('build', 'menu', 'ranks', 'tooling'); for (const k of ['top','side','news','tools','ctl','rank']) $(k).hidden = !on; $('pick').hidden = on || atMenu; if (!trans) for (const e of [2, 3]) document.body.classList.toggle('era' + e, !!n.capital && n.era >= e); if (!on) return;
  const rank = G.ranking(s), top = rank[0].who, share = rank.find(r => r.who === 'me').share, win = G.winShare(s), ready = n.era < B.ERAS && !G.eraMissing(s, 'me').length, danger = s.hold[top] > 0 && top !== 'me' ? top : null;
  html('rank', rank.map(({ who, share }, i) => `<button data-n="${who}" class="${who === 'me' ? 'mine' : ''}"><i style="background:${COL[who]}"></i><span>${i+1}. ${who === 'me' ? 'أنت' : B.TYPE[s[who].type].name}${mini() ? `<small> ${s[who].pop} سكان</small>` : ''}</span><b>${Math.round(share*100)}٪${G.titlesOf(s, who).length ? ' ★' + G.titlesOf(s, who).length : ''}</b></button>`).join(''));
  if (mini()) html('top', `<span aria-label="ذهب">${ico('gold')}<b>${Math.floor(n.gold)}</b></span><span aria-label="سكان">${ico('people')}<b>${n.pop}/${n.room}</b></span><span aria-label="رضا">${ico(n.happy < 35 ? 'sad' : 'mood')}<b class="${n.happy < 35 ? 'dn' : ''}">${Math.round(n.happy)}</b></span><span aria-label="ترتيبك وحصتك">${ico('rank')}<b class="${danger ? 'dn' : ''}">${Math.round(share*100)}٪</b></span>`);
  else html('top', `<span>ذهب <b>${Math.floor(n.gold)}</b></span><span>سكان <b>${n.pop}/${n.room}</b></span><span>رضا <b class="${n.happy < 35 ? 'dn' : ''}">${Math.round(n.happy)}</b></span><span>حصتك <b>${Math.round(share*100)}٪</b></span><span><b>${Math.floor(s.t/60)}:${String(s.t%60).padStart(2,'0')}</b></span>`);
  for (const k of B.GOODS) { const p = s.price[k], r = rows[k], v = B.BASE[k]*p*G.bonus(s, 'me'); r.i.style.width = n.store[k]/B.CAP*100 + '%'; r.p.textContent = v.toFixed(1) + (p > 1.1 ? ' ▲' : p < .8 ? ' ▼' : ''); r.p.className = p > 1.1 ? 'up' : p < .8 ? 'dn' : ''; r.b.textContent = warned === k && Date.now() - warnedAt < 4000 ? 'متأكد؟' : 'بع ' + Math.min(10, Math.floor(n.store[k])); r.b.disabled = n.store[k] < 1; r.d.hidden = n.era === 1 && B.GOODS.indexOf(k) >= B.OLD || n.era < 3 && (k === 'glass' || k === 'paper') || k === 'pearl' && n.store.pearl < .01 && !G.count(s, 'me', 'pearl'); const a = n.auto?.[k]; r.a.textContent = a === undefined ? 'يدوي' : 'خلّ ' + Math.max(a, G.eraKeep(s, 'me', k)); r.a.classList.toggle('on', a !== undefined); }
  $('jump').hidden = n.era === 1; $('autoall').classList.toggle('on', autoAll()); $('autoall').textContent = autoAll() ? '✓ بيع تلقائي للكل' : 'بيع تلقائي للكل';
  const o = s.offer, first = Math.min(...s.rivals.map(r => B.TYPE[s[r].type].offer)); html('offer', o ? `<h3>تاجر يطلب</h3>${o.qty} ${B.NAMES[o.good]} بـ ${o.pay} ذهب، باقي ${Math.max(0, o.until-s.t)}ث${o.until-s.t > 60-first ? `، وبعد ${o.until-s.t-60+first}ث يقدر يخطفها منافس` : '، والمنافسين يقدرون يخطفونها الحين'}<br><button id="take" ${n.store[o.good] < o.qty ? 'disabled' : ''}>سلّم الطلبية</button>` : '<h3>الطلبيات</h3>ما فيه طلبية الحين');
  $('shop').classList.toggle('go',  !!o || ready || (n.era > 1 && (n.gold >= G.palaceCost(n) || Object.keys(B.REGION).some(r => r !== n.region && (!G.sendWhy(s, 'me', r) || !G.sendWhy(s, 'me', r, false, true)))))); html('shop', ico('shop') + `<span>${ready ? 'ادخل العصر!' : 'السوق'}</span>`); if (ready !== $('era').classList.contains('first')) { $('era').classList.toggle('first', ready); $('side').scrollTop = 0; }
  $('era').classList.toggle('sec', n.era > 1); $('cars').hidden = n.era === 1; if (n.era > 1) html('cars', carsPanel(n));
  const showEv = !!s.event && $('dlg').hidden; $('ev').hidden = !showEv; if (showEv) { const e = G.EVENTS[s.event.id], pr = e.give ? `${e.give[1]} ${B.NAMES[e.give[0]]}` : `${G.eventCost(s, e)} ذهب`; html('ev', `<h3>${e.name}</h3><p>${e.text}${e.bad && e.cost && G.fx(s.me, 'crisis') < 1 ? ' معك رشيد: الضرر والتكلفة النص.' : ''}</p><button class="go" id="evy" ${G.canPay(s, 'me', s.event.id) ? '' : 'disabled'}>${e.yes} (${pr})</button> <button id="evn">${e.no}</button>`); $('evt').hidden = false; $('evt').firstChild.style.width = (s.event.until - s.t)/B.EVENT_TIME*100 + '%'; } else $('evt').hidden = true;
  const low = small() && !wideShort() && showEv ? $('evwrap').getBoundingClientRect().bottom + 10 : 0, side = $('side').style; side.top = low ? low + 'px' : ''; side.maxHeight = low ? `calc(100% - ${low + 64}px)` : '';   // البطاقة ما تغطي السوق
  if (n.era === 1) html('era', eraRoad(n, ready));
  else { const cost = G.palaceCost(n), can = n.gold >= cost, hn = G.holdNeed(s); html('era', (ready ? eraRoad(n, true) : '') + `<h3>عاصمتك ${'★'.repeat(Math.min(3, n.palace))}${'☆'.repeat(Math.max(0, 3 - n.palace))}${n.palace > 3 ? ' ' + n.palace : ''}</h3><button id="palace" class="${can && !G.saving(s, 'me') ? 'go' : ''}" ${can ? '' : 'disabled'}>كبّرها (${cost} ذهب)</button> أسعار أعلى وسكان زيادة${n.palace < 3 ? ' ورضا أكثر' : ''}` + (n.era > 2 ? sciPanel(n) : ready ? '' : '<div id="road3">' + eraRoad(n, false) + '</div>')
    + (s.titles.trade ? '' : `<h3 style="margin-top:8px">لقب سيد التجارة</h3>${G.canWin(s, 'me') ? '' : `كبّر عاصمتك مرتين (${Math.min(n.palace, B.PALACE_WIN)}/${B.PALACE_WIN})، أو اكسب عهود (${G.pactsOf(s, 'me').length}/${B.PACT.win}). وبعدها `}كن الأول وامسك ${Math.ceil(win*100)}٪ من التجارة لمدة ${hn} ثانية. حصتك ${Math.round(share*100)}٪<div class="bar"><i style="width:${(s.hold.me||0)/hn*100}%"></i></div>${danger ? `<span class="dn">انتبه: ${title(danger)} باقي ${hn - s.hold[danger]}ث ويروح لقب التجارة</span>` : ''}`)); }
  $('titles').hidden = n.era === 1; if (n.era > 1) html('titles', titlesPanel());
  html('news', s.news.slice(0, 4).map(x => '• ' + x).join('<br>') || 'الأخبار تطلع هنا');
  html('pause', ico(paused ? 'play' : 'pause') + `<span>${paused ? 'كمّل' : 'وقّف'}</span>`); $('pause').setAttribute('aria-label', paused ? 'كمّل' : 'وقّف'); $('pause').classList.toggle('on', paused && mini()); html('speed', `<span>السرعة ×${speed}</span>`);
  { const [a, b] = goal(n); $('goal').hidden = !on; html('goal', `${ico('flag')}<b>${a}/${b}</b><i style="width:${a/b*100}%"></i>`); $('goal').setAttribute('aria-label', `${n.era < B.ERAS ? 'الطريق للعصر الجديد' : 'ألقابك'}: ${a} من ${b}`); $('goal').classList.toggle('ok', a === b); }
  html('bld', ico('build') + `<span>${tool ? (B.BUILD[tool]?.name || 'هدم') : 'ابنِ'}</span>`); html('done', ico('done')); html('tip', ico('tip')); html('more', ico('more')); const L = document.body.classList; $('bld').classList.toggle('on', !!tool || L.contains('build')); $('more').classList.toggle('on', L.contains('menu')); L.toggle('tooling', !!tool); L.toggle('play', on);
  document.querySelectorAll('#tools button').forEach(b => { b.classList.toggle('on', b.dataset.tool === tool); const d = B.BUILD[b.dataset.tool]; b.hidden = d?.era > n.era; b.style.opacity = d && G.costOf(n, b.dataset.tool) > n.gold ? .55 : 1; const m = d && b.querySelector('small'), c = d && G.costOf(n, b.dataset.tool) + '<i> ذهب</i>'; if (m && m.innerHTML !== c) m.innerHTML = c; });
watchLord();
}
function carsPanel(n) { // كل مدينة وطلبها: زر للقافلة وزر للسفينة
  const out = n.cars.filter(c => c.sea).length, free = n.khans - n.cars.length + out, ships = n.ports.length - out, khan = G.count(s, 'me', 'khan'), port = G.count(s, 'me', 'port'), W = G.windLeft(s), wild = G.rough(s.t);
  if (!khan && !port) return '<h3>القوافل</h3>ابنِ خان جنب الطريق عشان ترسل قوافل.' + (B.REGION[n.region].coast ? ' أو ميناء على الساحل عشان ترسل سفن.' : '');
  const btn = (r, q, sea) => { const err = G.sendWhy(s, 'me', r, guard, sea), has = Math.floor(n.store[q.good]); return `<button data-send="${r}" data-by="${sea ? 'sea' : 'land'}" class="${err ? '' : 'go'}" ${err ? 'disabled' : ''}>${has < q.qty ? `عندك ${has}` : sea ? 'أبحر' : 'أرسل'}</button>`; };
  const line = (r, q, sea) => q ? `<div class="way"><span>${port ? (sea ? 'بالبحر: ' : 'بالبر: ') : 'تبي '}${q.qty} ${B.NAMES[q.good]}<br><small>${q.pay} ذهب و${q.incense} لبان، ${q.time}ث${sea && q.risk > .3 ? ' <span class="dn">عاصفة!</span>' : ''}</small></span>${btn(r, q, sea)}</div>` : '';
  return `<h3>${port ? 'القوافل والسفن' : 'القوافل'}</h3>` + (khan ? `<div class="crow"><span>${free > 0 ? `${free} قافلة جاهزة` : n.khans ? 'القوافل مسافرة' : 'الخان ناقص عمال'}</span><button id="guard" class="${guard ? 'on' : ''}">حراسة ${B.CAR.guard} ذهب: ${guard ? 'نعم' : 'لا'}</button></div>` : '')
    + (port ? `<div class="crow"><span>${ships > 0 ? `${ships} سفينة جاهزة` : n.ports.length ? 'السفن مسافرة' : 'الميناء ناقص عمال'}</span><span class="${wild ? 'dn' : 'up'}">${wild ? 'البحر هايج، يهدأ' : 'البحر هادي، يهيج'} بعد ${W}ث</span></div>` : '')
    + `<small>أول من يوصّل ${B.PACT.trips === 2 ? 'قافلتين سالمتين' : B.PACT.trips + ' قوافل سالمة'} لمدينة يكسب عهدها.${port ? ' السفينة السالمة بقافلتين.' : ''} المنهوبة ما تنحسب.</small>`
    + Object.keys(B.REGION).filter(r => r !== n.region).map(r => { const c = n.cars.find(c => c.to === r);
    return `<div class="city"><b>${B.REGION[r].name}</b> ${c ? `<br>${c.robbed ? (c.sea ? 'ضربتها العاصفة! ' : 'انتهبت! ') : ''}${c.sea ? 'السفينة' : 'القافلة'} ترجع بعد ${Math.max(0, c.from + c.time - s.t)}ث` : (khan ? line(r, G.trip(s, 'me', r), false) : '') + (port ? line(r, G.trip(s, 'me', r, true), true) : '')}${c ? '<br>' : ''}${pactLine(n, r)}</div>`; }).join(''); }
function pactLine(n, r) { const w = s.pacts[r], P = B.REGION[r].pact.text; const left = Math.ceil(((s.pactEnd[r] ?? s.t) - s.t)/60); if (w === 'me') return `<small class="up">★ عهدك: ${P}، باقي له ${left}د</small>`; if (w) return `<small>عهدها مع ${title(w)}، ينتهي بعد ${left}د</small>`;
  const k = n.trust[r] || 0, rv = s.rivals.filter(q => (s[q].trust[r] || 0) > k && s[q].region !== r)[0]; return `<small>العهد ${'●'.repeat(k)}${'○'.repeat(B.PACT.trips - k)} ${P}${rv ? ` <span class="dn">${title(rv)} قدامك</span>` : ''}</small>`; }
// لوحة الألقاب: الباقية أول وأقربها لك فوق، وكم وصلت أنت وأقرب منافس. والمأخوذة تحت بسطر
function titlesPanel() { const ids = Object.keys(B.TITLES), left = ids.filter(id => !s.titles[id]), num = Math.floor, at = (w, id) => G.score(s, w, id) / G.titleNeed(s, id, w);
  const row = id => { const T = B.TITLES[id], need = G.titleNeed(s, id, 'me'), me = G.score(s, 'me', id), rv = s.rivals.map(r => [at(r, id)*need, r]).sort((a, b) => b[0] - a[0])[0], pc = q => Math.min(100, q/need*100); return `<div class="ttl"><div><b>${T.name}</b> <span>${id === 'trade' ? '' : `${num(me)}/${num(need)}`}</span></div><small>${T.text}${rv[0] > me ? `. <span class="dn">${B.TYPE[s[rv[1]].type].name} قدامك ${Math.floor(pc(rv[0]))}٪</span>` : ''}</small><div class="bar two"><i style="width:${pc(me)}%"></i>${rv[0] > 0 ? `<u style="inset-inline-start:${pc(rv[0])}%;background:${COL[rv[1]]}"></u>` : ''}</div></div>`; };
  return `<h3>الألقاب ${ids.length - left.length}/${ids.length}</h3><small>${s.winner ? `خلصت الألقاب، والفائز ${title(s.winner)}. مدينتك مستمرة على كيفك` : 'كل لقب ياخذه أول من يوصل له. إذا خلصت كلها يفوز صاحب أكثر ألقاب. وكل لقب معك يصعّب الجاي بـ10٪'}</small><div class="pod">${G.podium(s).map(q => `<span style="border-color:${COL[q.who]}">${face(q.who)}${q.who === 'me' ? 'أنت' : B.TYPE[s[q.who].type].name} <b>${q.n}</b></span>`).join('')}</div>`
    + left.sort((a, b) => at('me', b) - at('me', a)).map(row).join('') + ids.filter(id => s.titles[id]).map(id => { const w = s.titles[id]; return `<div class="got ${w === 'me' ? 'up' : ''}"><span>${w === 'me' ? '★ ' : ''}${B.TITLES[id].name}</span><span>${w === 'me' ? 'لك' : B.TYPE[s[w].type].name}</span></div>`; }).join(''); }
// لقب انكسب: سطر صغير وصوت. وإذا خلصت كلها رسالة الفائز، والمدينة تكمّل
let lordSeen = null;
function watchLord() { const L = s.lastTitle, k = L ? L.id : ''; if (lordSeen?.s !== s) { lordSeen = { s, k, w:s.winner }; return; }
  if (k !== lordSeen.k) { lordSeen.k = k; const T = B.TITLES[L.id].name; if (!atMenu && !L.id.startsWith('era')) { say(L.who === 'me' ? `كسبت لقب «${T}»! ألقابك الحين ${G.titlesOf(s, 'me').length}` : `${B.TYPE[s[L.who].type].name} ${G.did(s, L.who, 'كسب')} لقب «${T}»`); SND.play(L.who === 'me' ? 'palace' : 'rival'); } }
  if (s.winner !== lordSeen.w) { lordSeen.w = s.winner; if (s.winner && !atMenu) { const P = G.podium(s), mine = P.find(q => q.who === 'me').n; dialog(s.winner === 'me' ? 'صرت سيد الدول!' : G.did(s, s.winner, 'فاز') + ' ' + title(s.winner), (s.winner === 'me' ? `جمعت ${mine} من ${Object.keys(B.TITLES).length} لقب في ${Math.round(s.t/60)} دقيقة، أكثر من كل المنافسين.` : `${title(s.winner)}: ${P[0].n} ألقاب، وأنت ${mine}.`) + '\n\n' + P.map((q, i) => `${i+1}. ${q.who === 'me' ? 'أنت' : title(q.who)}: ${q.n}`).join('\n') + '\n\nتقدر تكمّل مدينتك على كيفك، أو تبدأ دولة جديدة من القائمة.', 'كمّل مدينتي', () => {}); } } }
// عهد جديد: ختم ذهبي على المدينة، ورسالة إذا هو لك أو كنت قريب منه
let pactSeen = null; const seals = {};
function watchPacts() { const now = Object.keys(s.pacts).join(); if (pactSeen === null || pactSeen.s !== s) { pactSeen = { s, now }; return; } if (now === pactSeen.now) return;
  for (const r of Object.keys(s.pacts)) { if (pactSeen.now.split(',').includes(r)) continue; const w = s.pacts[r]; seals[r] = performance.now(); if (w === 'me') { say(`كسبت عهد ${B.REGION[r].name}! ${B.REGION[r].pact.text}`); SND.play('palace'); } else if (s.me.era > 1) { SND.play('rival'); say(`${title(w)} كسب عهد ${B.REGION[r].name}${s.me.trust[r] ? ' قبلك' : ''}`); } }
  pactSeen = { s, now }; }
let guard = true;
// اللوحة ما تنبني من جديد وإصبعك على زر فيها، وإلا تضيع الضغطة. تتحدث أول ما ترفعه
let held = null, heldT = 0; const free = () => { clearTimeout(heldT); held = null; };
document.addEventListener('pointerdown', e => { clearTimeout(heldT); held = e.target.closest?.('button'); }, true); document.addEventListener('pointerup', () => { clearTimeout(heldT); heldT = setTimeout(free, 350); }, true); document.addEventListener('pointercancel', free, true); document.addEventListener('click', free, true);
const last = {}; function html(id, h) { if (last[id] !== h && !(held && $(id).contains(held))) { last[id] = h; $(id).innerHTML = h; } }
function dialog(h, p, yes, f, no) { const d = $('dlg'); d.hidden = false; $('ev').hidden = $('evt').hidden = true; d.innerHTML = `<h2></h2><p></p><button class="go" id="yes"></button> <button id="no"></button>`; d.children[0].textContent = h; d.children[1].textContent = p; $('yes').textContent = yes; $('no').textContent = no || 'شوف الخريطة'; $('yes').onclick = () => { d.hidden = true; f(); }; $('no').onclick = () => { d.hidden = true; }; }
function restart() { s = G.create(Date.now(), 4, level); tool = null; picked = null; atMenu = demo = false; dirty = true; intro(); ui(); }
// اختيار المنطقة: بطاقة لكل منطقة تنسحب يمين ويسار، والخريطة تطير معها
// وجوه الشخصيات، وشاشة البداية خطوتين: مين أنت، ثم وين
const FACES = { trader:'look/m/face_trader.webp', builder:'look/m/face_builder.webp', racer:'look/m/face_racer.webp', careful:'look/m/face_careful.webp', kind:'look/m/face_kind.webp' };
const HEADS = { trader:'look/m/head_trader.webp', builder:'look/m/head_builder.webp', racer:'look/m/head_racer.webp', careful:'look/m/head_careful.webp', kind:'look/m/head_kind.webp' };
const face = w => HEADS[s[w].type] ? `<img class="face" src="${HEADS[s[w].type]}" alt="">` : '';
let hero = 'trader', step = 'who'; const keyOf = c => c.dataset.w || c.dataset.r, options = () => step === 'who' ? Object.keys(B.TYPE) : Object.keys(B.REGION), chosen = () => step === 'who' ? hero : picked;
const capPic = k => { const m = MODELS[own(k, 'cap22')] || MODELS[own(k, 'cap2')]; return m ? m.src : ''; };
let cardT = 0, prefT = 0, swiping = false;   // swiping: السحب باليد بس يختار، مو حركة البطاقة بعد الضغط
function intro(to = 'who') { step = to; const el = $('pick'), who = step === 'who'; el.classList.toggle('who', who); el.innerHTML = `<button id="back" aria-label="رجوع">${ico('back')}</button><h1>${who ? 'مين تبي تكون؟' : 'وين تأسس دولتك؟'}</h1><div id="cards">${who ? Object.entries(B.TYPE).map(([k, c]) => `<button data-w="${k}"><img src="${FACES[k]}" alt="" draggable="false"><span><b>${c.name}</b><small>${c.job}</small><em class="plus">${c.up}</em><em class="minus">${c.down}</em></span></button>`).join('') : Object.entries(B.REGION).map(([k, r]) => `<button data-r="${k}"><img src="${capPic(k)}" alt="" draggable="false"><span><b>${r.name}</b><small>${r.about}</small><em class="${r.coast ? 'sea' : ''}">${ico(r.coast ? 'anchor' : 'sun')}${r.coast ? 'على البحر: سفن' : 'داخل البر: قوافل أسرع وأأمن'}</em></span></button>`).join('')}</div><div class="end"><button class="go" id="${who ? 'next' : 'start'}"></button>${who ? '' : '<button id="lvl"></button>'}</div>`;
  $('cards').onpointerdown = $('cards').onwheel = () => { swiping = true; }; $('cards').onscroll = () => { clearTimeout(cardT); if (!swiping) return; cardT = setTimeout(() => { const box = $('cards')?.getBoundingClientRect(); if (!box?.width || $('cards').scrollWidth <= $('cards').clientWidth + 2) return; const mid = box.x + box.width/2, near = [...$('cards').children].map(c => { const q = c.getBoundingClientRect(); return [Math.abs(q.x + q.width/2 - mid), keyOf(c)]; }).sort((a, b) => a[0] - b[0])[0][1]; if (near !== chosen()) choose(near, true); }, 130); };
  picked ??= 'najd'; pickPaint(); requestAnimationFrame(() => { if ($('pick').hidden) return; cardTo('auto'); if (step === 'who') return; const [x, y, q] = pickAt(); if (atMenu) return; fly = null; [cx, cy, z] = [x, y, q*.8]; clamp(); flyTo(x, y, q); }); }
function pickPaint() { for (const c of $('cards').children) { const on = keyOf(c) === chosen(); c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); } if (step === 'who') { $('next').textContent = `العب بشخصية ${B.TYPE[hero].name}`; return; } $('start').textContent = `أسس دولتك في ${B.REGION[picked].name}`; $('lvl').innerHTML = `<small>المنافسين</small>${B.LEVEL[level].name}`; }
function cardTo(behavior) { const box = $('cards'), c = box.querySelector('.on'), a = box.getBoundingClientRect(), q = c.getBoundingClientRect(); box.scrollBy({ left:q.x + q.width/2 - a.x - a.width/2, behavior:calm() ? 'auto' : behavior }); }
function pickAt() { const [x, y] = center(idx(GRID.start[picked])), q = small() ? .55 : .72; return [x, y + ($('pick').offsetHeight/2 - (wideShort() ? 6 : 26))/q, q]; }
// القائمة الرئيسية: اللعبة واقفة ومدينتك ورا. ما عندك لعبة؟ تطلع مدينة عرض تنبني لحالها وما تنحفظ
let page = 'main', pageT = 0, menuAt = [0, 0], inst = null;
const HOW = [['build', 'اضغط <b>ابنِ</b>، وابدأ بالطريق: اسحبه من عاصمتك لأقرب واحة'], ['wait', 'ابنِ مزارع وورش جنب الطريق. الورشة تاخذ البضاعة الخام وتطلّع أغلى منها'], ['people', 'ابنِ بيوت وآبار، لأن كل ورشة تحتاج سكان يشتغلون'], ['shop', 'بع من <b>السوق</b> إذا طلع السعر ▲، واصبر إذا نزل ▼'], ['flag', `العصر الجديد يبي ${B.ERA.gold} ذهب و${B.ERA.pop} ساكن و${B.ERA.pottery} من بضاعتين (فخار أو سدو أو دبس). العلم فوق يوريك كم باقي`], ['rank', `بعد عصر القوافل، اجمع الألقاب قبل المنافسين. إذا خلصت الـ${Object.keys(B.TITLES).length} يفوز صاحب أكثرها، وتقدر تكمّل مدينتك بعدها`]];
const app = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone, canInst = () => isSecureContext && location.protocol !== 'file:' && !app() && (inst || matchMedia('(pointer:coarse)').matches);
function demoGame() { const d = G.create(7922, 4, 'easy'), m = d.me; G.settle(d, 'me', 'najd'); while (d.t < 620 && !d.winner) { G.tick(d); if (d.t % 9) continue; G.autoBuild(d, 'me', { plan:B.TYPE.builder.plan, homes:30 }); for (const g of B.GOODS) if (m.store[g] - (G.eraKeep(d, 'me', g) || (['dates','wool','clay'].includes(g) ? 12 : 0)) >= 6) G.sell(d, 'me', g, 8); G.advance(d, 'me'); } m.palace = 3; d.event = d.offer = null; return d; }
function openMenu() { save(); tool = null; roading = false; if (!s.me.capital || demo) { const old = load(); demo = !old?.me.capital; s = demo ? demoGame() : old; } picked = null; atMenu = true; fly = null; dirty = true; $('side').classList.remove('open'); menuPlace(); ui(); menuPage('main'); }
function menuPlace() { const [x, y] = center(idx(s.me.capital)), wide = innerWidth > innerHeight; z = small() ? .85 : 1.15; menuAt = [cx, cy] = wide ? [x + innerWidth*.23/z, y - 6] : [x, y + innerHeight*.03/z]; clamp(); }
function menuPage(p) { page = p; pageT = performance.now(); const el = $('menu'), old = !demo; el.className = p === 'main' ? '' : 'page'; const back = '<nav><button class="big" data-m="main">رجوع</button></nav>', b = (m, i, t, id = '') => `<button data-m="${m}"${id}>${ico(i)}${t}</button>`;
  el.innerHTML = p === 'how' ? `<h1>كيف ألعب؟</h1><ol>${HOW.map(([i, t]) => `<li>${ico(i)}<span>${t}</span></li>`).join('')}</ol>${back}`
  : p === 'inst' ? `<h1>ثبّت اللعبة</h1><ol>${['<b>آيفون:</b> افتحها في سفاري، ثم زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية»', '<b>أندرويد:</b> افتحها في كروم، ثم النقاط الثلاث، ثم «تثبيت التطبيق»', 'ما نفع؟ انسخ الرابط وافتحه في المتصفح نفسه، مو من داخل تطبيق ثاني'].map((t, i) => `<li>${ico(['shop','more','tip'][i])}<span>${t}</span></li>`).join('')}</ol>${back}`
  : `<header><h1>من الصفر</h1><p class="sub">من خيمة إلى دولة</p></header><nav>${old ? `<button class="big" data-m="go">كمّل<small>${s.me.type ? B.TYPE[s.me.type].name + ' في ' : ''}${B.REGION[s.me.region].name}، السكان ${s.me.pop}، الذهب ${Math.floor(s.me.gold)}</small></button>` : '<button class="big" data-m="new" id="fresh">ابدأ دولتك</button>'}${old ? b('new', 'build', 'لعبة جديدة', ' id="fresh"') : ''}${b('how', 'tip', 'كيف ألعب؟')}${canInst() ? b('inst', 'done2', 'ثبّت اللعبة') : ''}</nav>`;
  if (matchMedia('(hover:hover)').matches) el.querySelector('.big').focus({ preventScroll:true }); }
$('menu').addEventListener('click', e => { const m = e.target.closest('button')?.dataset.m; if (!m || performance.now() - pageT < 400) return;   // الضغطة المزدوجة ما تعدّي شاشة
  if (m === 'go') { atMenu = false; dirty = true; goHome(); ui(); } else if (m === 'new') restart(); else if (m === 'inst' && inst) { inst.prompt(); inst.userChoice.finally(() => { inst = null; menuPage('main'); }); } else menuPage(m); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst = e; if (atMenu && page === 'main') menuPage('main'); }); addEventListener('appinstalled', () => { inst = null; if (atMenu) menuPage('main'); });
function choose(k, swiped) { if (!swiped) { swiping = false; clearTimeout(cardT); } if (step === 'who') { hero = k; SND.play('pick', 2 ** ([0, 3, 5, 7, 10][options().indexOf(k)]/12)); pickPaint(); if (!swiped) cardTo('smooth'); return; } picked = k; clearTimeout(prefT); prefT = setTimeout(() => prefetch(k), swiped ? 700 : 0); SND.play('pick', 2 ** ([0, 3, 5, 7, 10, 12, 15][Object.keys(B.REGION).indexOf(k)]/12)); pickPaint(); if (!swiped) cardTo('smooth'); flyTo(...pickAt()); }

// كل أرض خام ومبناها، وأبعد مسافة نمد لها طريق لحالنا
const RAW = { oasis:'farm', grass:'pasture', clay:'pit' }, NEAR = 14, roadCost = (p, b) => (p.length - 1)*G.costOf(s.me, 'road') + G.costOf(s.me, b);
function withRoad(i, b) { const x = i % B.W, y = Math.floor(i / B.W), p = G.wayTo(s, 'me', x, y), cost = p && roadCost(p, b);
  if (!p) { say('ما يوصل طريق لهنا'); SND.play('no'); return false; } if (cost > s.me.gold) { say(`يكلف ${cost} ذهب مع طريقه وعندك ${Math.floor(s.me.gold)}. بع بضاعة وارجع`); SND.play('nogold'); return false; }
  for (const j of p.slice(0, -1)) G.build(s, 'me', 'road', j % B.W, Math.floor(j / B.W)); const err = G.build(s, 'me', b, x, y); if (err) { say(err); return false; } SND.built(b); say(`تم بناء ${B.BUILD[b].name}`); return true; }
// أول الدولة: حلقة على أقرب واحة، وضغطة وحدة تمد الطريق وتبني النخل
function firstRing() { const L = s.map.map((c, i) => i).filter(i => s.map[i].land === 'oasis' && !s.map[i].b).map(i => [Math.hypot(i%B.W - s.me.capital[0], Math.floor(i/B.W) - s.me.capital[1]), i]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(q => [G.wayTo(s, 'me', q[1]%B.W, Math.floor(q[1]/B.W)), q[1]]).filter(q => q[0]).sort((a, b) => a[0].length - b[0].length)[0]; if (L) { spot = { i:L[1], plan:'farm', auto:true, t:performance.now() }; tool = 'road'; } }
function act(i, dragging) {
  if (i < 0) return; const x = i % B.W, y = Math.floor(i / B.W), a = s.map[i];
  if (!s.me.capital) { if (step === 'who') return; const k = Object.keys(GRID.start).find(k => Math.hypot(GRID.start[k][0]-x, GRID.start[k][1]-y) < 4); if (k) choose(k); return; }
  if (!a.b && s.me.lost.includes(i) && (!tool || tool === 'road')) { const err = G.build(s, 'me', 'road', x, y); say(err || 'رجع الطريق'); err ? SND.refuse(err) : SND.built('road'); dirty = true; save(); ui(); return; }
  // الحلقة طلعت لحالها؟ الضغط برّاها يلغيها وما يصرف شي
  if (spot?.auto && tool === 'road' && spot.i !== i) { if (dragging) spot.auto = false; else { tool = spot = null; dirty = true; } }
  const raw = !a.b && RAW[a.land], ring = p => { spot = { i, plan:raw, auto:!tool, t:performance.now() }; tool = 'road'; dirty = true; ui(); say(`${LANDS[a.land]}! اضغط على الحلقة وينبني ${B.BUILD[raw].name} (${roadCost(p, raw)} ذهب)`); };
  if (!tool && !dragging && raw) { const p = G.wayTo(s, 'me', x, y); if (p && p.length <= NEAR) { SND.play('tap'); return ring(p); } }   // ضغطت على خام بدون ما تختار شي؟ نجهّزه لك
  if (!tool || (a.b && tool !== 'x')) { ui(); if (!dragging && a.b) { SND.play('tap'); tool && a.owner === 'me' ? say('هنا مبني. اضغط على أرض فاضية') : info(i); } return; }
  if (tool === 'x') { const ok = G.remove(s, x, y); say(ok ? 'انهدم ورجع لك نص الثمن' : 'ما فيه شي لك تهدمه هنا'); SND.play(ok ? 'crumble' : 'no'); }
  else if (spot?.plan && spot.i === i && tool === 'road' && !dragging) { if (withRoad(i, spot.plan)) tool = spot = null; }
  else if (tool === 'road' && raw) {   // الطريق يوقف قبل الخام بخانة، عشان ما يمسحه
    const p = G.wayTo(s, 'me', x, y); if (dragging && p?.length !== 1) return; if (!p) { say('ما يوصل طريق لهنا'); SND.play('no'); } else if (p.length*G.costOf(s.me, 'road') > s.me.gold) { say('الذهب ما يكفي'); SND.play('nogold'); } else { const q = p.slice(0, -1); for (const j of q) G.build(s, 'me', 'road', j % B.W, Math.floor(j / B.W)); if (q.length) SND.built('road', q.length); if (spot?.i !== i) { ring(p.slice(-1)); } } }
  else if (B.BUILD[tool]?.on === a.land && !B.BUILD[tool].shore && !dragging && s.me.era >= (B.BUILD[tool].era || 1) && G.canBuild(s, 'me', tool, x, y) && (G.wayTo(s, 'me', x, y) || []).length > 1 && G.wayTo(s, 'me', x, y).length <= NEAR) withRoad(i, tool);   // بعيد عن الطريق؟ يوصله لحاله
  else if (tool === 'road' && !dragging) { const p = G.roadTo(s, 'me', x, y); if (!p) { say('ما يوصل طريق لهنا'); SND.play('no'); } else if (p.length*G.costOf(s.me, 'road') > s.me.gold) { say(`الطريق يكلف ${p.length*G.costOf(s.me, 'road')} والذهب ما يكفي`); SND.play('nogold'); } else { SND.built('road', p.length); for (const j of p) G.build(s, 'me', 'road', j % B.W, Math.floor(j / B.W)); if (p.length > 1) say(`انبنى طريق من ${p.length} خانات`); } }
  else if (tool === 'road' && dragging && a.land === 'sand' && G.canBuild(s, 'me', 'road', x, y)) {   // السحب مر فوق خام؟ الطريق يلف حوله ويكمل
    const p = G.roadTo(s, 'me', x, y); if (p && p.length <= 5 && p.every(j => s.map[j].land === 'sand') && p.length*G.costOf(s.me, 'road') <= s.me.gold) { for (const j of p) G.build(s, 'me', 'road', j % B.W, Math.floor(j / B.W)); SND.built('road'); } }
  else { const err = G.build(s, 'me', tool, x, y); if (!err) SND.built(tool); else if (!dragging) SND.refuse(err); if (err && !dragging) say(err + (B.BUILD[tool].on && a.land !== B.BUILD[tool].on ? '، يحتاج ' + LANDS[B.BUILD[tool].on] : '')); }
  dirty = true; save(); ui();
}
function info(i) { const a = s.map[i], r = B.REGION[s[a.owner].region].name; if (a.owner !== 'me') return say(title(a.owner) + ': ' + B.TYPE[s[a.owner].type].about); if (a.b === 'capital') return say('عاصمتك في ' + r); if (a.b === 'road') return; const d = B.BUILD[a.b], st = s.me.state?.[i], far = G.distances(s, 'me').get(i);
  say(d.name + ': ' + (far === undefined ? 'مقطوع عن عاصمتك، وصّله بطريق' : a.b === 'well' ? 'النخل حوله لمسافة 3 خانات ينتج أكثر' : a.b === 'souq' ? 'أسعارك تنزل أبطأ لما تبيع' : a.b === 'port' && !st ? 'يشغّل سفينة وحدة بقافلتين. أرسلها من لوحة السوق' : a.b === 'khan' && !st ? 'يشغّل قافلة وحدة. أرسلها من لوحة السوق' : d.pop ? `يوسع لـ${d.pop} سكان` : st === 'workers' ? `واقف، يحتاج ${d.workers} عمال. البيت يوسع لـ${B.BUILD.house.pop} سكان` : st === 'sea' ? `الغواصين ما ينزلون والبحر هايج. يهدأ بعد ${G.windLeft(s)}ث` : a.b === 'pearl' && !st ? 'الغواصين يطلعون لؤلؤ، ومرات تطلع لهم دانة تسوى ذهب كثير' : st === 'input' ? 'ينتظر ' + B.NAMES[d.in] : st === 'full' ? 'المخزن مليان، بع ' + B.NAMES[d.out] : `ينتج ${B.NAMES[d.out]}، يبعد ${far} خانات`)); }

// زر الرجوع في الجوال: يسكّر اللي مفتوح أول، وبعدها القائمة، وبعدها يطلع
let armed = false; const arm = () => { if (!armed) { armed = true; history.pushState(1, ''); } };
document.addEventListener('click', arm, true);
$('side').addEventListener('scroll', () => { const d = $('side').getBoundingClientRect().top + 90; let on = null, y = -1e9; for (const b of $('jump').children) { const q = ($(b.dataset.jump).closest('section') || $(b.dataset.jump)).getBoundingClientRect(); if (q.height && q.top <= d && q.top > y) { y = q.top; on = b; } } for (const b of $('jump').children) b.classList.toggle('on', b === (on || $('jump').firstChild)); });
addEventListener('popstate', () => { armed = false; const L = document.body.classList, open = ['build','menu','ranks'].some(k => L.contains(k));
  if (atMenu && page === 'main') return void history.back(); if (atMenu) menuPage('main'); else if (trans) { /* المشهد يكمل */ } else if (!$('dlg').hidden) $('no').click(); else if ($('side').classList.contains('open') || open || tool) { $('side').classList.remove('open'); L.remove('build', 'menu', 'ranks'); tool = null; dirty = true; ui(); } else if (!s.me.capital && step === 'where') intro('who'); else openMenu(); arm(); });
const pts = new Map(); let start = null, roading = false, moved = false;
c.onpointerdown = e => { document.body.classList.remove('build', 'menu', 'ranks'); if (trans) { if (trans.half) endWave(); return; } c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); fly = null; if (pts.size > 1) { roading = false; moved = true; return; } start = [e.clientX, e.clientY]; moved = false; const i = toCell(...start); roading = tool === 'road' && i >= 0 && s.map[i].owner === 'me'; };
c.onpointermove = e => { hover = e.pointerType === 'mouse' ? toCell(e.clientX, e.clientY) : -1; const p = pts.get(e.pointerId); if (!p) return; const n = [e.clientX, e.clientY];
  if (pts.size === 2) { const o = [...pts].find(([i]) => i !== e.pointerId)[1], d = q => Math.hypot(q[0]-o[0], q[1]-o[1]); zoom(d(n)/Math.max(1, d(p)), (n[0]+o[0])/2, (n[1]+o[1])/2); }
  else { if (!moved && Math.hypot(n[0]-start[0], n[1]-start[1]) > 8) moved = true;
    if (roading) { const k = Math.max(1, Math.ceil(Math.hypot(n[0]-p[0], n[1]-p[1])/(C*z)*3)); for (let j = 1; j <= k; j++) { const i = toCell(p[0]+(n[0]-p[0])*j/k, p[1]+(n[1]-p[1])*j/k); if (i >= 0 && !s.map[i].b) act(i, true); } }
    else if (moved) { cx -= (n[0]-p[0])/z; cy -= (n[1]-p[1])/z; clamp(); } }
  pts.set(e.pointerId, n); };
c.onpointerup = e => { if (pts.size === 1 && !moved) act(toCell(e.clientX, e.clientY)); pts.delete(e.pointerId); roading = false; }; c.onpointercancel = e => { pts.delete(e.pointerId); roading = false; }; c.onpointerleave = () => hover = -1;
function zoom(k, x, y) { const a = cx + (x-innerWidth/2)/z, b = cy + (y-innerHeight/2)/z; z = Math.max(minZ(), Math.min(2.6, z*k)); cx = a - (x-innerWidth/2)/z; cy = b - (y-innerHeight/2)/z; clamp(); }
c.addEventListener('wheel', e => { e.preventDefault(); fly = null; zoom(Math.exp(-e.deltaY*.0012), e.clientX, e.clientY); }, { passive:false });
addEventListener('resize', () => { size(); if (atMenu) menuPlace(); });
addEventListener('keydown', e => { if (!$('dlg').hidden) { if (e.key === 'Escape') $('no').click(); return; }
  if (atMenu) { const L = [...$('menu').querySelectorAll('button')], i = L.indexOf(document.activeElement), d = { ArrowDown:1, ArrowLeft:1, ArrowUp:-1, ArrowRight:-1 }[e.key]; if (d) { e.preventDefault(); L[(i + d + L.length) % L.length].focus(); } if (e.key === 'Escape') page === 'main' ? $('menu').querySelector('[data-m=go]')?.click() : menuPage('main'); return; }
  if (!s.me.capital) { const R = options(), d = { ArrowLeft:1, ArrowRight:-1 }[e.key]; if (d) { e.preventDefault(); choose(R[(R.indexOf(chosen()) + d + R.length) % R.length]); } if (e.key === 'Escape') step === 'where' ? intro('who') : openMenu(); return; } if (e.key === 'Escape') { tool = null; dirty = true; ui(); } });
document.addEventListener('click', e => { if (e.target.closest('#top') && mini()) { document.body.classList.toggle('ranks'); document.body.classList.remove('build', 'menu'); $('side').classList.remove('open'); return; } const b = e.target.closest('button'); if (!b || b.closest('#dlg,#menu')) return;
  { const L = document.body.classList, o = { bld:'build', more:'menu' }[b.id]; for (const k of ['build','menu','ranks']) if (k !== o && !(k === 'menu' && b.id === 'speed')) L.remove(k); if (o) L.toggle(o); if (b.id === 'bld' || b.id === 'more') $('side').classList.remove('open'); if (b.id === 'done') { tool = null; dirty = true; } if (b.id === 'tip') { noteT = 0; tipT = performance.now() + 7000; if (!hint()) say('كل شي تمام. بع بضاعتك وكبّر مدينتك'); } }
  if (b.dataset.tool) { const auto = spot?.auto && tool === 'road'; if (auto) spot = null; tool = tool === b.dataset.tool && !auto ? null : b.dataset.tool; const d = B.BUILD[tool]; if (d) say(tool === 'road' ? 'اسحب من عاصمتك أو طريقك، أو اضغط على مكان ويوصله لحاله' : `${d.name}: ينبني على ${d.shore ? 'ساحل البحر' : LANDS[d.on]} جنب الطريق${tool === 'well' ? '، قريب من النخل' : ''}`); dirty = true; }
  if (b.dataset.sell) { // قريب من العصر؟ ما نبيع اللي يحتاجه إلا بضغطة ثانية
    const g = b.dataset.sell, keep = s.me.gold > (G.eraNeed(s, 'me').gold || 0) * .6 ? G.eraKeep(s, 'me', g) : 0, extra = Math.floor(s.me.store[g] - keep), sure = keep && warned === g && Date.now() - warnedAt < 4000;
    if (keep && extra < 1 && !sure) { warned = g; warnedAt = Date.now(); setTimeout(ui, 4100); say(`تحتاج ${keep} ${B.NAMES[g]} ${s.me.era > 2 ? 'لبيت الحكمة' : 'ل' + B.ERA_NAMES[s.me.era + 1]}. اضغط مرة ثانية إذا تبي تبيعها`); SND.play('no'); }
    else { const q = G.sell(s, 'me', g, sure ? B.SELL_LOT : Math.min(B.SELL_LOT, extra)); warned = null; if (q) { say(`بعت بـ ${Math.round(q)} ذهب`); SND.play('sell'); } }
  }
  if (b.dataset.jump) { const q = $(b.dataset.jump), d = $('side'); d.scrollTop += (q.closest('section') || q).getBoundingClientRect().top - d.getBoundingClientRect().top - $('jump').offsetHeight - 8; return; }
  if (b.id === 'autoall') { const on = !autoAll(); if (on) { s.me.autoWas = s.me.auto; s.me.auto = Object.fromEntries(B.GOODS.map(g => [g, s.me.auto?.[g] ?? 10])); } else { s.me.auto = s.me.autoWas || {}; s.me.autoWas = null; } say(on ? 'كل بضاعة: يخلّي لك 10 ويبيع الباقي لحاله إذا السعر زين' : 'رجع البيع مثل ما كان'); }
  if (b.dataset.auto) { const g = b.dataset.auto, a = s.me.auto ??= {}, next = [undefined, 10, 20, 30, 0], v = next[(next.indexOf(a[g]) + 1) % next.length]; if (v === undefined) delete a[g]; else a[g] = v;
    say(v === undefined ? `${B.NAMES[g]}: تبيعه بنفسك` : `${B.NAMES[g]}: يخلّي لك ${Math.max(v, G.eraKeep(s, 'me', g))} ويبيع الباقي لحاله إذا السعر زين`); }
  if (b.dataset.r || b.dataset.w) choose(keyOf(b)); if (b.id === 'next') { SND.play('tap'); intro('where'); return; }
  if (b.id === 'lvl') { const L = Object.keys(B.LEVEL); level = L[(L.indexOf(level) + 1) % L.length]; pickPaint(); }
  if (b.dataset.n) { const w = b.dataset.n; if (w === 'me') goHome(); else { const [x, y] = center(idx(s[w].capital)); flyTo(x, y, HOME()*.85); say(`${title(w)}: ${B.TYPE[s[w].type].about}${G.pactsOf(s, w).length ? `. العهود: ${G.pactsOf(s, w).map(r => B.REGION[r].name).join('، ')}` : ''}. السكان ${s[w].pop}`); } }
  if (b.id === 'start') { const found = () => { s.level = level; G.settle(s, 'me', picked, hero); goHome(); noteT = 0; firstRing(); dirty = true; save(); ui(); }, old = load();
    if (old?.me.capital) dialog('تبدأ من جديد؟', `تنمسح دولتك في ${B.REGION[old.me.region].name}.`, 'امسح وابدأ', found, 'رجوع'); else found(); }
  if (b.id === 'back' && step === 'where') { intro('who'); return; } if (b.id === 'back' || b.id === 'main') { openMenu(); return; }
  if (b.id === 'evy' && s.event) G.resolve(s, 'me', s.event.id, true); if (b.id === 'evn' && s.event) G.resolve(s, 'me', s.event.id, false); if (b.id === 'evy' || b.id === 'evn') { dirty = true; say(s.news[0]); }
  if (b.id === 'take') G.takeOffer(s);
  if (b.id === 'adv') { if (G.advance(s, 'me')) startWave(); }
  if (b.dataset.sci && G.study(s, 'me', b.dataset.sci)) { SND.play('palace'); say(s.news[0]); dirty = true; ui(); }
  if (b.id === 'palace' && G.palace(s, 'me')) { goHome(); $('side').classList.remove('open'); say(s.me.palace <= 3 ? 'كبرت عاصمتك! شوفها' : 'كبرت عاصمتك! أسعارك أعلى وسكانك أكثر'); }
  if (b.id === 'guard') guard = !guard;
  if (b.dataset.find) return find(b.dataset.find);
  if (b.dataset.send) { const r = b.dataset.send, sea = b.dataset.by === 'sea', err = G.send(s, 'me', r, guard, sea); say(err || `${sea ? 'أبحرت السفينة' : 'طلعت القافلة'} إلى ${B.REGION[r].name}`); }
  if (b.id === 'pause') paused = !paused; if (b.id === 'speed') speed = speed === 4 ? 1 : speed*2; if (b.id === 'home') goHome(); if (b.id === 'goal') { ui(); $('side').classList.add('open'); const q = $('road3') || $(s.me.era > 2 ? 'titles' : 'era'); $('side').scrollTop += q.getBoundingClientRect().top - $('side').getBoundingClientRect().top - 8; } if (b.id === 'shop') { $('side').classList.toggle('open'); $('side').scrollTop = 0; }
  save(); ui(); });

let warned = null, warnedAt = 0;
// صورة المبنى في الشريط: مودل إذا المنطقة لها مودلات، وإلا رسم
const icon = (h, k, e, w, H) => { const p = s.me.region in PRE && bldModel(k, s.me.region, e); if (!p) return false; if (!p.o) return true; const m = Math.min(w/p.w, H/p.h); h.imageSmoothingQuality = 'high'; h.drawImage(p.half, (w - p.w*m)/2, (H - p.h*m)/2, p.w*m, p.h*m); return true; };
let iconKey = '';
function icons() { const key = [s.me.region, s.me.era, look('me'), Object.values(MODELS).filter(q => q.o).length].join(); if (key === iconKey) return; iconKey = key;
  for (const b of document.querySelectorAll('[data-tool]')) { const k = b.dataset.tool; if (k === 'road' || k === 'x') continue; const o = b.querySelector('canvas'), h = o.getContext('2d'); h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, o.width, o.height); if (icon(h, k, look('me'), o.width, o.height)) continue; h.scale(2, 2); h.translate(47, 50); h.scale(2.6, 2.6); drawBuilding(h, k, 'najd', B.BUILD[k].era || 1); } }
function build() { // عناصر ثابتة
  $('jump').innerHTML = [['market','البيع'],['era','العاصمة'],['cars','القوافل'],['titles','الألقاب']].map(([id, n]) => `<button data-jump="${id}">${n}</button>`).join('');
  for (const k of B.GOODS) { const d = document.createElement('div'); d.className = 'm'; d.innerHTML = `<span>${B.NAMES[k]}</span><span class="bar"><i></i></span><span></span><button data-sell="${k}"></button><button data-auto="${k}" aria-label="بيع تلقائي ${B.NAMES[k]}"></button>`; $('market').append(d); rows[k] = { d, i:d.querySelector('i'), p:d.children[2], b:d.children[3], a:d.children[4] }; }
  for (const [k, d] of [...Object.entries(B.BUILD).sort((a, b) => (b[1].era || 0) - (a[1].era || 0)), ['x', { name:'هدم' }]]) { const b = document.createElement('button'); b.dataset.tool = k; const o = document.createElement('canvas'); o.width = 200; o.height = 160; const h = o.getContext('2d'); h.scale(2, 2); h.translate(47, 50); h.scale(2.6, 2.6);
    if (k === 'road') { for (const [col, w, dy = 0, dash = []] of [['rgba(70,40,16,.22)', 12, .8], ['rgba(70,40,16,.35)', 9.6, .5], ['#c39c64', 8], ['#ecd3a2', 6.8, -.2], ['rgba(150,108,62,.55)', .8, -1.7], ['rgba(150,108,62,.55)', .8, 1.5], ['rgba(120,84,48,.6)', 7.6, 0, [.7, 3.1]], ['#ecd3a2', 6.2, -.1], ['rgba(150,108,62,.5)', .9, -1.5], ['rgba(150,108,62,.5)', .9, 1.4]]) { h.strokeStyle = col; h.lineWidth = w; h.setLineDash(dash); h.beginPath(); h.moveTo(-15, 7 + dy); h.bezierCurveTo(-3, 6 + dy, 0, -9 + dy, 16, -9 + dy); h.stroke(); } h.setLineDash([]); } else if (k === 'x') { h.strokeStyle = '#a8281c'; h.lineWidth = 4.5; h.lineCap = 'round'; h.beginPath(); h.moveTo(-8, -10); h.lineTo(8, 5); h.moveTo(8, -10); h.lineTo(-8, 5); h.stroke(); } else drawBuilding(h, k, 'najd', d.era || 1); if (d.era) b.classList.add('new');
    b.append(o, d.name); const m = document.createElement('small'); m.innerHTML = d.cost ? d.cost + '<i> ذهب</i>' : 'يرجع النص'; b.append(m); $('tools').append(b); }
}
s = load() || G.create(Date.now(), 4, level); build(); size(); if (s.me.capital) { [cx, cy] = center(idx(s.me.capital)); z = HOME(); clamp(); } else intro(location.hash === '#play' ? 'where' : 'who'); location.hash === '#play' ? ui() : openMenu();   // #play للاختبارات: يدخل اختيار المنطقة على طول، بأول شخصية
let acc = 0, n5 = 0, lastNews; setInterval(() => { if (!document.body.dataset.ready || paused || atMenu || trans || !$('dlg').hidden || document.hidden || !s.me.capital) return; acc += speed; let n = 0; while (acc >= 4) { G.tick(s); acc -= 4; n++; } if (n) { if (s.t % 3 < n || s.news[0] !== lastNews) { dirty = true; lastNews = s.news[0]; } if (++n5 % 5 === 0) save(); ui(); } }, 250);
// صور الأرض: إذا WebGL ما اشتغل نرجع للخريطة الخفيفة
const wait = ms => new Promise(r => setTimeout(r, ms)), pic = async src => { const im = new Image(); im.src = src; await im.decode(); return im; };
const ground = async () => { try { const [map, coast, land, near] = await Promise.all(['look/map.jpg', 'look/coast.webp', 'look/land.webp', 'look/ground.webp'].map(pic)); if (Ground.start($('ground'), { map, coast, land, ground:near })) { $('ground').hidden = false; return true; } } catch {} img.src = 'look/map-lite.jpg'; $('ground').hidden = true; try { await img.decode(); return true; } catch { return false; } };
// الجوال يسحب ذاكرة الرسم إذا طلعت من اللعبة أو امتلأت، فتختفي الأرض والمباني: نحط الخريطة الخفيفة على طول، ونرجّع كل الصور
let reviving = false, lostAt = 0; const probe = document.createElement('canvas'); probe.width = probe.height = 300;
const mark1 = () => { const x = probe.getContext('2d'); x.fillStyle = '#f00'; x.fillRect(0, 0, 300, 300); }, blank = () => probe.getContext('2d').getImageData(150, 150, 1, 1).data[3] === 0;
async function revive() { if (reviving || !document.body.dataset.ready) return; reviving = true; lostAt = 0;
  try { if (!Ground.ok) { await ground(); size(); } const L = [...Object.values(MODELS), ...Object.values(ACTORS)].filter(q => q.o); for (const q of L) q.job = null; await loadModels(L); for (const o of [SP, TINT]) for (const k in o) delete o[k]; mark1(); gKey = iconKey = ''; dirty = true; icons(); ui(); } finally { reviving = false; } }
function keep() { const q = $('ground'); q.addEventListener('webglcontextlost', () => { lostAt = performance.now(); if (!img.src) img.src = 'look/map-lite.jpg'; }); q.addEventListener('webglcontextrestored', revive); }
keep(); mark1(); c.addEventListener('contextrestored', revive);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => { if (blank()) revive(); }, 300); });
setInterval(() => { if (document.hidden || !lostAt || reviving || performance.now() - lostAt < 2000) return; const a = $('ground'), b = a.cloneNode(); a.replaceWith(b); keep(); revive(); }, 1000);   // ما رجعت لحالها؟ لوحة جديدة
Promise.all([ground(), loadModels([...BASE.map(n => MODELS[n]), ...Object.values(ACTORS).filter(q => q !== ACTORS.farmer)]), !demo && s.me.region && s.me.capital && prefetch(s.me.region), Promise.race([wait(4000), Promise.allSettled(['30px Rakkas','700 16px Tajawal'].map(f => document.fonts.load(f, 'نجد 12')))])]).then(([ok]) => { if (ok) $('load').style.display = 'none'; else $('load').textContent = 'صورة الخريطة ما تحمّلت'; size(); icons(); document.body.dataset.ready = 1; if (atMenu) menuPage(page); want(ACTORS.farmer); requestAnimationFrame(frame); setInterval(icons, 400); });
