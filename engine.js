// «من الصفر» — المرحلة 4، عصرين مختلفين على الخريطة الحقيقية. منطق نقي، وكل أرقام التوازن في B.
(function (root) {
const GRID = typeof module !== 'undefined' ? require('./grid.js') : globalThis.GRID;
const B = {
  W: GRID.W, H: GRID.H,
  GOODS: ['dates','wool','clay','syrup','sadu','pottery','incense','perfume'], OLD: 6,   // أول 6 بضائع من العصر الأول
  NAMES: { dates:'تمر', wool:'صوف', clay:'طين', syrup:'دبس', sadu:'سدو', pottery:'فخار', incense:'لبان', perfume:'عطر' },
  BASE: { dates:2, wool:3, clay:2, syrup:9, sadu:13, pottery:8, incense:12, perfume:30 },
  CAP: 40, AUTO_LOT: 3, AUTO_PRICE: 0.7, HOLD_LOSS: 2,   // HOLD_LOSS: كم ينزل عدّاد الفوز كل ثانية إذا راحت الصدارة
  BUILD: {
    road:     { name:'طريق', cost:5 },
    farm:     { name:'نخل', cost:40, on:'oasis', out:'dates', rate:0.5, workers:2 },
    pasture:  { name:'مرعى', cost:50, on:'grass', out:'wool', rate:0.35, workers:2 },
    pit:      { name:'محفر طين', cost:40, on:'clay', out:'clay', rate:0.45, workers:2 },
    press:    { name:'معصرة دبس', cost:80, on:'sand', in:'dates', need:2.5, out:'syrup', rate:0.17, workers:3 },
    loom:     { name:'بيت سدو', cost:110, on:'sand', in:'wool', need:3, out:'sadu', rate:0.135, workers:3 },
    kiln:     { name:'فرن فخار', cost:80, on:'sand', in:'clay', need:2, out:'pottery', rate:0.18, workers:3 },
    house:    { name:'بيت', cost:30, on:'sand', pop:4 },
    well:     { name:'بئر', cost:70, on:'sand' },    // النخل القريب ينتج أكثر ويتحمل الجفاف
    souq:     { name:'سوق', cost:150, on:'sand' },   // البيع ينزّل السعر أقل
    // عصر القوافل
    khan:     { name:'خان', cost:250, on:'sand', workers:3, era:2 },     // كل خان يشغّل قافلة وحدة
    port:     { name:'ميناء', cost:200, shore:true, workers:3, era:2 },   // على الساحل. كل ميناء يشغّل سفينة وحدة
    attar:    { name:'بيت العطور', cost:260, on:'sand', in:'incense', need:1, out:'perfume', rate:0.1, workers:4, era:2 },
  },
  // القافلة تحمل اللي تطلبه المدينة، وترجع بذهب ولبان. الأبعد يدفع أكثر، وبدون حراسة ممكن تنهب
  CAR: { load:12, every:90, base:1.5, far:0.02, incense:5, farIncense:0.12, wait:16, pace:0.9, guard:60, risk:0.3, want:['sadu','dates','pottery','wool','syrup'] },
  // السفينة بقافلتين: تشيل أكثر ورحلتها السالمة تنحسب بثنتين (trust)، بس رحلتها أطول والعاصفة تغرّق نص الحمولة. الرياح لها موسم: وقتين هادي ووقت هايج
  SHIP: { load:20, trust:2, wait:30, pace:0.55, far:0.026, incense:8, farIncense:0.13, storm:0.1, rough:0.55 }, WIND: { every:60, rough:2 }, HARBOR: 14,
  INLAND: { pace:0.85, risk:0.5 },   // المنطقة اللي ما هي على البحر: قوافلها أسرع وأأمن
  PALACE: [700, 1300, 2200], PALACE_WIN: 2, PALACE_TRADE: 0.08, PALACE_ROOM: 6, PALACE_MOOD: 5,   // توسعة العاصمة
  START_GOLD: 260, START_POP: 6,
  FOOD_PER_POP: 0.02,          // تمر بالثانية لكل ساكن
  DIST_LOSS: 0.04, MIN_EFF: 0.4,
  SELL_LOT: 10,
  DROP_PER_UNIT: 0.012,        // كل وحدة مباعة تنزل السعر
  RECOVER: 0.008,              // رجوع السعر كل ثانية
  MIN_PRICE: 0.35, MAX_PRICE: 1.8,
  ERA: { gold:1100, pop:22, sadu:12, pottery:12, syrup:12 }, ERA_PICK: 2,   // يكفي أي بضاعتين من الثلاث
  // عهد المدينة: أول دولة توصل لها قوافل سالمة بهذا العدد تكسبه لحالها. وجمع العهود طريق ثاني للفوز بدل تكبير العاصمة
  PACT: { trips:2, win:3 }, PACT_LOVE: 1.4,   // PACT_LOVE: قد ايش المنافس يفضّل مدينة عهدها فاضي
  GIFT: 1.2,                   // طريق القوافل: زيادة على كل بيعة لأول من يدخل
  SHARE_HOLD: 60, TRADE_MEMORY: 0.995,
  // حسب عدد الدول: [نسبة الفوز، أقل نسبة بعد ما تنزل، نزول السعر مع كل وحدة]
  FIELD: { 2:[0.55, 0.505, 1], 5:[0.34, 0.215, 0.5] },
  LEVEL: { easy:{ name:'سهل', slow:4.5 }, normal:{ name:'عادي', slow:1.35 }, hard:{ name:'صعب', slow:1 } },   // بطء المنافسين
  LATE_DISCOUNT: 0.1,          // كل دولة سبقتك للعصر ترخّصه عليك (المتأخر يتعلم أسرع)
  // طبائع المنافسين: every كل كم ثانية يتصرف، floor أقل سعر يبيع عليه، offer بعد كم ثانية يخطف الطلبية
  TYPE: {
    trader:  { name:'التاجر',  about:'يبيع بسرعة ويخطف الطلبيات. لا تتأخر عليها', every:6, floor:0.6, offer:22, homes:28, plan:[['farm',2],['pit',1],['pasture',1],['kiln',1],['loom',1],['press',1],['farm',3],['pasture',2],['pit',2],['souq',1],['kiln',2]] },
    builder: { name:'البنّاء', about:'بطيء بالبداية ومدينته تكبر. خطير إذا طوّلت الجولة', every:9, floor:0.8, offer:45, homes:30, plan:[['farm',2],['pit',1],['pasture',1],['kiln',1],['loom',1],['press',1],['well',1],['farm',3],['pit',2],['pasture',2],['souq',1],['kiln',2],['farm',4],['loom',2]] },
    racer:   { name:'المستعجل', about:'يركض للعصر الجاي عشان الهدية. اسبقه', every:5, floor:0.55, offer:35, homes:24, plan:[['farm',2],['pit',1],['kiln',1],['pasture',1],['loom',1],['press',1],['farm',3],['pasture',2],['pit',2]] },
    careful: { name:'الحذر',   about:'يستعد للأزمات وما يبيع إلا على سعر زين', every:6, floor:0.75, offer:40, pays:true, homes:30, plan:[['farm',2],['pit',1],['pasture',1],['kiln',1],['loom',1],['press',1],['well',1],['farm',3],['pasture',2],['souq',1],['pit',2],['loom',2],['kiln',2]] },
  },
  WELL_NEAR: 3, WELL_BONUS: 0.25, SOUQ_DROP: 0.7,
  // السكان: يجون إذا فيه مكان ورضا، ويمشون إذا زعلوا
  GROW_EVERY: 4, GROW_MIN: 45, LEAVE_AT: 22, WANT: { pottery:14, sadu:14, syrup:12 }, WANT_USE: 0.0011, MOOD_BASE: 48, MOOD_HUNGER: 45, MOOD_SPEED: 0.35,
  EVENT_FIRST: 80, EVENT_EVERY: 85, EVENT_TIME: 35,
  // بعد هذا الوقت تنزل نسبة الفوز شوي شوي عشان ما تتعلق اللعبة على تعادل
  EASE_AFTER: 480, EASE_PER_MIN: 0.018,
  // ميزة كل منطقة: مضاعف إنتاج مبنى، أو trade على كل بيعة
  REGION: {
    najd:  { name:'نجد',        good:{ pasture:1.4, loom:1.2 },  about:'مراعي واسعة: صوف وسدو أكثر', pact:{ text:'صوف وسدو أكثر بالربع', good:{ pasture:1.25, loom:1.25 } } },
    nile:  { name:'وادي النيل', coast:true, good:{ farm:1.3 },    about:'أرض خصبة: تمر أكثر', pact:{ text:'تمر ودبس أكثر بالربع', good:{ farm:1.25, press:1.25 } } },
    iraq:  { name:'الرافدين',   good:{ pit:1.3 },      about:'طين النهرين: طين أكثر للفخار', pact:{ text:'طين وفخار أكثر بالربع', good:{ pit:1.25, kiln:1.25 } } },
    coast: { name:'الحجاز', coast:true,     good:{}, trade:1.2,             about:'ملتقى القوافل: سعر بيع أعلى', pact:{ text:'قوافلك تدفع أكثر بالخمس', pay:1.2 } },
    yemen: { name:'اليمن', coast:true,      good:{ farm:1.2, press:1.3 },    about:'مدرجات زراعية: دبس أكثر', pact:{ text:'كل قافلة ترجع بـ5 لبان زيادة', incense:5 } },
    sham:  { name:'الشام', coast:true,      good:{ loom:1.15, kiln:1.1 },   about:'صنّاع مهرة: ورش أسرع', pact:{ text:'العطر أكثر بالنص', good:{ attar:1.5 } } },
    oman:  { name:'عُمان', coast:true,      good:{}, trade:1.1, about:'ميناء بحري: سعر بيع أعلى', pact:{ text:'قوافلك أسرع بالربع', pace:0.75 } },
  },
};

function rng(s) { s.seed = (s.seed * 1664525 + 1013904223) >>> 0; return s.seed / 4294967296; }
const at = (s, x, y) => s.map[y * B.W + x];
const near = (x, y) => [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([a,b]) => a>=0 && b>=0 && a<B.W && b<B.H);

const LAND = { '.':'sand', '~':'sea', '^':'mountain', o:'oasis', g:'grass', c:'clay' };
const blocked = c => c.land === 'mountain' || c.land === 'sea';
const makeMap = () => GRID.land.flatMap(r => [...r].map(ch => ({ land: LAND[ch], b:null, owner:null })));

const nation = () => ({ gold:B.START_GOLD, pop:B.START_POP, store:Object.fromEntries(B.GOODS.map(g => [g, g==='dates'?10:0])),
  region:null, capital:null, room:B.START_POP, happy:55, fx:{}, lost:[], era:1, palace:0, cars:[], khans:0, ports:[], trust:{}, gift:false, trade:0, hunger:false,
  stat:{ hunger:0, idle:0, offers:0, eraAt:0, sold:{} } });
const all = s => ['me', ...s.rivals];
const nameOf = (s, who) => who === 'me' ? 'أنت' : B.REGION[s[who].region].name;

// فهرس: وش يملك كل واحد، بدل ما ندوّر الخريطة كلها كل ثانية
const INDEX = new WeakMap();
function own(s, who) { let m = INDEX.get(s); if (!m) { m = {}; s.map.forEach((c, i) => { if (c.b) (m[c.owner] ??= new Set()).add(i); }); INDEX.set(s, m); } return m[who] ??= new Set(); }
function put(s, i, b, who) { const c = s.map[i]; if (c.owner) own(s, c.owner).delete(i); c.b = b; c.owner = b ? who : null; if (b) own(s, who).add(i); }
const count = (s, who, t) => { let k = 0; for (const i of own(s, who)) if (s.map[i].b === t) k++; return k; };

function create(seed, rivals = 4, level = 'normal') {
  const s = { level, seed: seed >>> 0 || 1, t:0, me:nation(), rivals:Array.from({ length:rivals }, (_, i) => 'r' + (i+1)), price:Object.fromEntries(B.GOODS.map(g => [g,1])),
    offer:null, event:null, news:[], hold:{}, winner:null, firstEra:null, pacts:{} };
  for (const r of s.rivals) s[r] = nation();
  s.map = makeMap();
  return s;
}

const say = (s, text) => { s.news.unshift(text); s.news.length = Math.min(s.news.length, 6); };

// تبدا من منطقة، والمنافسين ياخذون الباقي بطبائع مختلفة
function settle(s, who, region) {
  const p = GRID.start[region];
  if (!p || s[who].capital || at(s, ...p).b) return false;
  put(s, p[1]*B.W+p[0], 'capital', who); s[who].capital = p; s[who].region = region;
  if (who === 'me') {
    const rest = Object.keys(GRID.start).filter(k => k !== region), types = Object.keys(B.TYPE), take = l => l.splice(Math.floor(rng(s) * l.length), 1)[0];
    for (const r of s.rivals) { s[r].type = take(types); settle(s, r, take(rest)); }
  }
  return true;
}

// المسافة بالطريق من العاصمة. المبنى يشتغل إذا لمس طريقك أو عاصمتك.
function distances(s, who) {
  const d = new Map(), cap = s[who].capital; if (!cap) return d;
  const q = [[cap[0], cap[1], 0]]; d.set(cap[1]*B.W+cap[0], 0);
  while (q.length) {
    const [x, y, k] = q.shift();
    for (const [a, b] of near(x, y)) {
      const i = b*B.W+a, c = s.map[i];
      if (d.has(i) || c.owner !== who || !c.b) continue;
      // المبنى يوصّل لطريق بعده، بس ما يوصّل لمبنى لاصق فيه
      if (c.b !== 'road' && !['road','capital'].includes(at(s, x, y).b)) continue;
      d.set(i, k+1);
      q.push([a, b, k+1]);
    }
  }
  return d;
}

// البحر: الأحمر والخليج وبحر العرب متصلين. المتوسط توصله بالأحمر جمال تعبر برزخ السويس (gap). البرك الصغيرة ما تنحسب
const wet = i => LAND[GRID.land[Math.floor(i/B.W)][i%B.W]] === 'sea';
const ring = i => [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].flatMap(([a, b]) => { const x = i%B.W + a, y = Math.floor(i/B.W) + b; return x < 0 || y < 0 || x >= B.W || y >= B.H || (a && b && !(wet(i + a) && wet(i + b*B.W))) ? [] : [y*B.W + x]; });
let seas = null; const routes = {};
function seaMap() { if (seas) return seas; const id = {}, big = [];   // id: رقم البحر لكل خانة. harbor: أقرب ماي لكل مدينة في كل بحر
  for (let i = 0; i < B.W*B.H; i++) { if (!wet(i) || i in id) continue; const q = [i]; id[i] = i; for (const j of q) for (const v of ring(j)) if (wet(v) && !(v in id)) { id[v] = i; q.push(v); } if (q.length > 200) big.push(i); }
  let gap = [], best = 99; const edge = big.map(b => Object.keys(id).filter(i => id[i] === b).map(Number)), main = edge.sort((a, b) => b.length - a.length); const cross = {};
  for (const a of main[1]) for (const b of main[0]) { const d = Math.hypot(a%B.W - b%B.W, Math.floor(a/B.W) - Math.floor(b/B.W)); if (d < best) { best = d; gap = [a, b]; } }
  cross[gap[0]] = gap[1]; cross[gap[1]] = gap[0]; for (const i in id) if (big.includes(id[i])) id[i] = big[0];   // بحر واحد بعد البرزخ
  const harbor = {}; for (const [r, [x, y]] of Object.entries(GRID.start)) { harbor[r] = {}; const far = {}; for (const i in id) { const d = Math.hypot(i%B.W - x, Math.floor(i/B.W) - y); if (big.includes(id[i]) && d <= B.HARBOR && d < (far[id[i]] ?? 99)) { far[id[i]] = d; harbor[r][id[i]] = +i; } } }
  return seas = { id, big, harbor, cross }; }
const shore = i => near(i%B.W, Math.floor(i/B.W)).map(([a, b]) => b*B.W + a).find(j => wet(j) && seaMap().big.includes(seaMap().id[j]));
// طريق السفينة: خانات البحر من الميناء للمدينة، أو null إذا ما يوصلها هالبحر
function seaPath(port, to) { const key = port + to; if (key in routes) return routes[key]; const from = shore(port), end = from === undefined ? undefined : seaMap().harbor[to][seaMap().id[from]]; if (end === undefined) return routes[key] = null;
  const prev = new Map([[from, -1]]), q = [from]; for (const j of q) { if (j === end) break; const c = seaMap().cross[j]; for (const v of c === undefined ? ring(j) : [...ring(j), c]) if (wet(v) && !prev.has(v)) { prev.set(v, j); q.push(v); } }
  const path = []; for (let j = end; j >= 0; j = prev.get(j)) { const n = path[0]; if (n !== undefined && !near(j%B.W, Math.floor(j/B.W)).concat(ring(j).map(v => [v%B.W, Math.floor(v/B.W)])).some(([a, b]) => b*B.W + a === n)) { const x = j%B.W, y = Math.floor(j/B.W), X = n%B.W, Y = Math.floor(n/B.W), k = Math.max(Math.abs(X-x), Math.abs(Y-y)); for (let u = k-1; u > 0; u--) path.unshift(Math.round(y + (Y-y)*u/k)*B.W + Math.round(x + (X-x)*u/k)); } path.unshift(j); } return routes[key] = path; }
const seaLeg = (s, who, to) => (s[who].ports || []).map(p => [p, seaPath(p, to)]).filter(q => q[1]).sort((a, b) => a[1].length - b[1].length)[0];
const rough = t => Math.floor(t / B.WIND.every) % (B.WIND.rough + 1) === B.WIND.rough, windLeft = s => { let k = B.WIND.every - s.t % B.WIND.every; while (rough(s.t + k) === rough(s.t)) k += B.WIND.every; return k; };
function canBuild(s, who, type, x, y) {
  const c = at(s, x, y), n = s[who], def = B.BUILD[type];
  if (!n.capital) return 'اختر مكان عاصمتك';
  if (def.era > n.era) return def.name + ' يفتح في عصر القوافل';
  if (c.b) return 'المكان مشغول';
  if (blocked(c)) return c.land === 'sea' ? 'بحر' : 'جبل';
  if (def.shore && !shore(y*B.W+x)) return def.name + ' ما ينبني إلا على ساحل البحر';
  if (def.on && c.land !== def.on) return def.name + ' ما ينبني هنا';
  if (n.gold < def.cost) return 'الذهب ما يكفي';
  if (!near(x, y).some(([a,b]) => { const o = at(s,a,b); return o.owner === who && (type === 'road' ? o.b : ['road','capital'].includes(o.b)); })) return type === 'road' ? 'لازم يكون جنب شي تملكه' : 'لازم يكون جنب طريق أو العاصمة';
  return null;
}
function build(s, who, type, x, y) {
  const err = canBuild(s, who, type, x, y); if (err) return err;
  put(s, y*B.W+x, type, who); s[who].gold -= B.BUILD[type].cost;
  if (B.BUILD[type].pop) s[who].room += B.BUILD[type].pop;
  return null;
}
function remove(s, x, y) {
  const c = at(s, x, y); if (c.owner !== 'me' || c.b === 'capital' || !c.b) return false;
  if (B.BUILD[c.b].pop) { s.me.room -= B.BUILD[c.b].pop; s.me.pop = Math.min(s.me.pop, s.me.room); }
  s.me.gold += Math.floor(B.BUILD[c.b].cost / 2); put(s, y*B.W+x, null); return true;
}

const bonus = (s, who) => (s[who].gift ? B.GIFT : 1) * (B.REGION[s[who].region].trade || 1) * (1 + B.PALACE_TRADE * s[who].palace);
const field = s => B.FIELD[s.rivals.length + 1];
function sell(s, who, good, qty = B.SELL_LOT) {
  const n = s[who], q = Math.min(qty, Math.floor(n.store[good])); if (q <= 0) return 0;
  let gain = 0; const up = bonus(s, who), drop = B.DROP_PER_UNIT * field(s)[2] * (count(s, who, 'souq') ? B.SOUQ_DROP : 1);
  for (let i = 0; i < q; i++) {
    gain += B.BASE[good] * s.price[good] * up;
    s.price[good] = Math.max(B.MIN_PRICE, s.price[good] - drop);
  }
  n.store[good] -= q; n.gold += gain; n.trade += gain; n.stat.sold[good] = (n.stat.sold[good] || 0) + gain;
  return gain;
}
function takeOffer(s, who = 'me') {
  const o = s.offer, n = s[who]; if (!o || n.store[o.good] < o.qty) return false;
  n.store[o.good] -= o.qty; n.gold += o.pay; n.trade += o.pay; n.stat.offers++; n.stat.sold[o.good] = (n.stat.sold[o.good] || 0) + o.pay; s.offer = null; say(s, who === 'me' ? 'سلّمت الطلبية' : nameOf(s, who) + ' خطف الطلبية'); return true;
}

// وش يحتاج العصر الجاي: ينقص الذهب إذا فيه دول سبقتك
function eraNeed(s, who) { const before = all(s).filter(w => w !== who && s[w].era > 1).length; return { ...B.ERA, gold: Math.round(B.ERA.gold * (1 - B.LATE_DISCOUNT * before) / 10) * 10 }; }
// البضاعة الناقصة تطلع بس إذا ما كملت أي بضاعتين
const eraGoods = (s, who) => Object.keys(B.ERA).filter(k => k in s[who].store && s[who].store[k] >= B.ERA[k]);
function eraMissing(s, who) {
  const n = s[who], enough = eraGoods(s, who).length >= B.ERA_PICK;
  return Object.entries(eraNeed(s, who)).filter(([k, v]) => k in n.store ? !enough && n.store[k] < v : n[k] < v).map(([k]) => k);
}
function advance(s, who) {
  const n = s[who]; if (n.era > 1 || eraMissing(s, who).length) return false;
  n.gold -= eraNeed(s, who).gold; for (const k of eraGoods(s, who).sort((a, b) => n.store[b] - n.store[a]).slice(0, B.ERA_PICK)) n.store[k] -= B.ERA[k];
  n.era = 2; n.stat.eraAt = s.t;
  if (!s.firstEra) { s.firstEra = who; n.gift = true; say(s, who==='me' ? 'أنت أول من دخل عصر القوافل! هديتك: طريق القوافل (+20٪)' : nameOf(s, who) + ' سبق لعصر القوافل وأخذ الهدية'); }
  else say(s, who==='me' ? 'دخلت عصر القوافل' : nameOf(s, who) + ' دخل عصر القوافل');
  return true;
}

// عهود المدن
const pactsOf = (s, who) => Object.keys(s.pacts).filter(r => s.pacts[r] === who);
const pactSum = (s, who, k, start, f) => pactsOf(s, who).reduce((a, r) => B.REGION[r].pact[k] ? f(a, B.REGION[r].pact[k]) : a, start);
const canWin = (s, who) => s[who].era > 1 && (s[who].palace >= B.PALACE_WIN || pactsOf(s, who).length >= B.PACT.win);
function trust(s, who, r, k = 1) { // وصلت قافلة سالمة
  if (s.pacts[r]) return; const n = s[who]; n.trust[r] = Math.min(B.PACT.trips, (n.trust[r] || 0) + k); if (n.trust[r] < B.PACT.trips) return;
  s.pacts[r] = who; say(s, who === 'me' ? `كسبت عهد ${B.REGION[r].name}: ${B.REGION[r].pact.text}` : `${nameOf(s, who)} كسب عهد ${B.REGION[r].name}`);
}

// القوافل: كل مدينة تطلب بضاعة، والطلب يتغير كل دقيقة ونص
const wants = (s, region) => B.CAR.want[(Object.keys(B.REGION).indexOf(region) + Math.floor(s.t / B.CAR.every)) % B.CAR.want.length];
function trip(s, who, to, sea) {
  if (sea) { const n = s[who], S = B.SHIP, leg = seaLeg(s, who, to); if (!leg) return null; const far = leg[1].length, good = wants(s, to), time = Math.round((S.wait + far * S.pace) * pactSum(s, who, 'pace', 1, (a, v) => a * v));
    return { to, good, sea:true, port:leg[0], qty:S.load, pay: Math.round(S.load * B.BASE[good] * (B.CAR.base + far * S.far) * bonus(s, who) * pactSum(s, who, 'pay', 1, (a, v) => a * v)), incense: Math.round(S.incense + far * S.farIncense) + pactSum(s, who, 'incense', 0, (a, v) => a + v), time, risk: rough(s.t + Math.floor(time / 2)) ? S.rough : S.storm }; }
  const n = s[who], C = B.CAR, [a, b] = [GRID.start[n.region], GRID.start[to]], far = Math.hypot(a[0]-b[0], a[1]-b[1]), good = wants(s, to);
  return { to, good, qty: C.load, pay: Math.round(C.load * B.BASE[good] * (C.base + far * C.far) * bonus(s, who) * pactSum(s, who, 'pay', 1, (a, v) => a * v)), incense: Math.round(C.incense + far * C.farIncense) + pactSum(s, who, 'incense', 0, (a, v) => a + v), time: Math.round((C.wait + far * C.pace) * (B.REGION[n.region].coast ? 1 : B.INLAND.pace) * pactSum(s, who, 'pace', 1, (a, v) => a * v)) };
}
function sendWhy(s, who, to, guard, sea) {
  const n = s[who], q = trip(s, who, to, sea);
  if (sea) { if (n.era < 2 || !count(s, who, 'port')) return 'ابنِ ميناء أول'; if (!q) return n.ports.length ? 'البحر ما يوصل لها' : 'الميناء ناقص عمال'; if (n.cars.filter(c => c.sea).length >= n.ports.length) return 'كل السفن مسافرة. ابنِ ميناء ثاني'; if (n.cars.some(c => c.to === to)) return 'عندك رحلة رايحة لها'; return n.store[q.good] < q.qty ? `ناقصك ${B.NAMES[q.good]}` : null; }
  if (n.era < 2 || !count(s, who, 'khan')) return 'ابنِ خان أول';
  if (n.cars.filter(c => !c.sea).length >= n.khans) return n.khans ? 'كل القوافل مسافرة. ابنِ خان ثاني' : 'الخان ناقص عمال';
  if (n.cars.some(c => c.to === to)) return 'عندك قافلة رايحة لها';
  if (n.store[q.good] < q.qty) return `ناقصك ${B.NAMES[q.good]}`;
  if (guard && n.gold < B.CAR.guard) return 'الذهب ما يكفي للحراسة';
  return null;
}
function send(s, who, to, guard, sea) {
  if (sea) guard = false;
  const err = sendWhy(s, who, to, guard, sea); if (err) return err;
  const n = s[who], q = trip(s, who, to, sea); n.store[q.good] -= q.qty; if (guard) n.gold -= B.CAR.guard;
  n.cars.push({ ...q, guard: !!guard, from: s.t }); return null;
}
function caravans(s, who) {
  const n = s[who];
  for (const c of n.cars) {
    const age = s.t - c.from;
    if (c.sea && age === Math.floor(c.time / 2) && rng(s) < c.risk) { c.robbed = true; c.pay = Math.round(c.pay / 2); c.incense = Math.floor(c.incense / 2); if (who === 'me') say(s, 'العاصفة غرّقت نص حمولة سفينة ' + B.REGION[c.to].name); }
    if (!c.sea && age === Math.floor(c.time / 2) && !c.guard && rng(s) < B.CAR.risk * (B.REGION[n.region].coast ? 1 : B.INLAND.risk)) { c.robbed = true; c.pay = Math.round(c.pay / 2); c.incense = Math.floor(c.incense / 2); if (who === 'me') say(s, 'قطاع طرق نهبوا نص قافلة ' + B.REGION[c.to].name); }
    if (age < c.time) continue;
    c.done = true; n.gold += c.pay; n.trade += c.pay; n.stat.cars = (n.stat.cars || 0) + 1; n.stat.carGold = (n.stat.carGold || 0) + c.pay;
    n.store.incense = Math.min(B.CAP, n.store.incense + c.incense);
    if (who === 'me') say(s, `رجعت ${c.sea ? 'سفينة' : 'قافلة'} ${B.REGION[c.to].name}: ${c.pay} ذهب و${c.incense} لبان`);
    if (!c.robbed) trust(s, who, c.to, c.sea ? B.SHIP.trust : 1);
  }
  n.cars = n.cars.filter(c => !c.done);
}
// أفضل رحلة تقدر عليها، والمدينة اللي عهدها فاضي أغلى
function autoSend(s, who) {
  const worth = q => q.pay * (1 - (q.risk || 0) * .5) / q.time * (s.pacts[q.to] ? 1 : B.PACT_LOVE + (s[who].trust[q.to] || 0) * .5 + (q.sea ? .7 : 0));
  const best = Object.keys(B.REGION).filter(r => r !== s[who].region).flatMap(r => [false, true].filter(sea => !sendWhy(s, who, r, false, sea)).map(sea => trip(s, who, r, sea))).filter(q => !(q.risk > .3 && s[who].type !== 'racer')).sort((a, b) => worth(b) - worth(a))[0];
  if (best) send(s, who, best.to, s[who].gold > 300 && s[who].type !== 'racer', best.sea);
}
function palace(s, who) {
  const n = s[who], cost = B.PALACE[n.palace]; if (n.era < 2 || !cost || n.gold < cost) return false;
  n.gold -= cost; n.palace++; n.room += B.PALACE_ROOM; say(s, who === 'me' ? 'كبرت عاصمتك!' : nameOf(s, who) + ' كبّر عاصمته'); return true;
}

function produce(s, who) {
  const n = s[who], d = distances(s, who), good = B.REGION[n.region].good;
  n.state = {}; n.khans = 0; n.ports = [];                // حالة كل مبنى: workers أو input أو full
  let free = n.pop;
  const eff = (n.hunger ? 0.5 : 1) * (0.75 + n.happy / 200);
  const wells = [...d.keys()].filter(i => s.map[i].b === 'well');
  const pact = t => pactSum(s, who, 'good', 1, (a, v) => a * (v[t] || 1));
  const boost = i => { const def = s.map[i].b; if (def === 'farm') { const w = wells.some(j => Math.abs(i%B.W - j%B.W) <= B.WELL_NEAR && Math.abs(Math.floor(i/B.W) - Math.floor(j/B.W)) <= B.WELL_NEAR); return (w ? 1 + B.WELL_BONUS : 1) * (n.fx.drought > s.t ? (w ? 0.75 : 0.35) : 1); } return B.BUILD[def].in && n.fx.master > s.t ? 1.35 : 1; };
  const cells = [...d.entries()].sort((a, b) => a[1] - b[1]);
  for (const [i, dist] of cells) {
    const def = B.BUILD[s.map[i].b]; if (!def?.workers) continue;
    if (free < def.workers) { n.state[i] = 'workers'; continue; }
    if (!def.out) { free -= def.workers; s.map[i].b === 'port' ? n.ports.push(i) : n.khans++; continue; }
    let q = def.rate * (good[s.map[i].b] || 1) * pact(s.map[i].b) * boost(i) * eff * Math.max(B.MIN_EFF, 1 - B.DIST_LOSS * (dist - 1));
    q = Math.min(q, B.CAP - n.store[def.out]);
    if (q <= 0) { n.state[i] = 'full'; continue; }
    if (def.in) q = Math.min(q, n.store[def.in] / def.need);
    if (q <= 0.001) { n.state[i] = 'input'; continue; }
    free -= def.workers;
    n.store[def.out] += q; if (def.in) n.store[def.in] -= q * def.need;
  }
  const food = n.pop * B.FOOD_PER_POP;
  n.hunger = n.store.dates < food; if (n.hunger) n.stat.hunger++; if (Object.values(n.state).includes('workers')) n.stat.idle++;
  n.store.dates = Math.max(0, n.store.dates - food);
  let mood = B.MOOD_BASE - (n.hunger ? B.MOOD_HUNGER : 0) + (n.fx.party > s.t ? 20 : 0) + n.palace * B.PALACE_MOOD;
  for (const [g, v] of Object.entries(B.WANT)) if (n.store[g] >= 1) { mood += v; n.store[g] -= n.pop * B.WANT_USE; }
  n.happy += Math.sign(mood - n.happy) * Math.min(B.MOOD_SPEED, Math.abs(mood - n.happy));
  if (s.t % B.GROW_EVERY === 0) { if (n.pop < n.room && n.happy >= B.GROW_MIN) n.pop++; else if (n.happy < B.LEAVE_AT && n.pop > 4) n.pop--; }
}

// أقصر طريق من شبكة الدولة إلى خانة مناسبة. يبني خطوة وحدة.
function autoPlace(s, who, type) {
  const def = B.BUILD[type], net = distances(s, who), mine = i => net.has(i), hub = i => !s.map[i].b || ['road','capital'].includes(s.map[i].b);
  const prev = new Map(), q = [];
  // يبدا من الطرق، ثم من ورا المباني إذا تسكّرت المدينة
  const all = [...net.keys()]; for (const i of [...all.filter(hub), ...all.filter(i => !hub(i))]) { prev.set(i, -1); q.push(i); }
  while (q.length) {
    const i = q.shift();
    for (const [a, b] of near(i % B.W, Math.floor(i / B.W))) {
      const j = b*B.W+a, c = s.map[j];
      if (prev.has(j) || c.b || blocked(c)) continue;
      prev.set(j, i);
      if ((def.shore ? shore(j) !== undefined : c.land === def.on) && hub(i)) {
        const path = []; for (let k = i; k >= 0 && !mine(k); k = prev.get(k)) path.unshift(k);
        const step = path.length ? path[0] : j, t = path.length ? 'road' : type;
        return !build(s, who, t, step % B.W, Math.floor(step / B.W)) || s[who].gold < B.BUILD[t].cost;
      }
      q.push(j);
    }
  }
  return false;
}
const ERA2 = [['khan',1],['attar',1],['khan',2],['khan',3]], ERA2_SEA = [['khan',1],['port',1],['attar',1],['khan',2],['port',2]];
const PLAN = [['farm',2],['pit',1],['pasture',1],['kiln',1],['loom',1],['press',1],['well',1],['farm',3],['pasture',2],['souq',1],['pit',2]];
const jobsOf = (s, who) => { let k = 0; for (const i of own(s, who)) k += B.BUILD[s.map[i].b]?.workers || 0; return k; };
function autoBuild(s, who, type = B.TYPE[s[who].type]) {
  const n = s[who], have = t => count(s, who, t), jobs = jobsOf(s, who);
  n.lost = n.lost.filter(i => !s.map[i].b);          // يرجع الطرق اللي طمرتها العاصفة
  for (const i of n.lost) if (!build(s, who, 'road', i % B.W, Math.floor(i / B.W))) return true;
  if (jobs > n.room) return autoPlace(s, who, 'house');
  for (const [t, k] of type?.plan || PLAN)
    if (have(t) < k && autoPlace(s, who, t)) return true;
  if (n.era > 1) for (const [t, k] of B.REGION[n.region].coast ? ERA2_SEA : ERA2)
    if (have(t) < k && n.gold > B.BUILD[t].cost && autoPlace(s, who, t)) return true;
  return n.room < (type?.homes || B.ERA.pop + 4) + (n.era > 1 ? 16 : 0) && autoPlace(s, who, 'house');
}

// الأزمات والفرص: كل وحدة قرار من خيارين، وإذا سكتّ يصير الخيار الثاني
// العاصفة ما تلمس الطرق اللاصقة بالعاصمة، عشان ما تنقطع المدينة كلها
const roadsOf = (s, who) => { const [X, Y] = s[who].capital; return [...own(s, who)].sort((a, b) => a - b).flatMap(i => s.map[i].b === 'road' && Math.abs(i%B.W - X) + Math.abs(Math.floor(i/B.W) - Y) > 1 ? [i] : []); };
const EVENTS = {
  drought: { name:'جفاف', text:'المطر انقطع. النخل بينتج الثلث لمدة دقيقة، والقريب من بئر يتحمل أكثر.', yes:'جب موية', no:'نصبر', cost:90, bad:(s, n) => { n.fx.drought = s.t + 60; } },
  storm:   { name:'عاصفة رملية', text:'الرمل بيطمر من طرقك، والمباني اللي وراها بتنقطع.', yes:'احمِ الطرق', no:'أصلحها بنفسي', cost:60, ok:(s, who) => roadsOf(s, who).length >= 6, bad:(s, n, who) => { const r = roadsOf(s, who); n.lost = []; for (let k = 0; k < 3 && r.length; k++) { const i = r.splice(Math.floor(rng(s) * r.length), 1)[0]; put(s, i, null); n.lost.push(i); } } },
  locust:  { name:'جراد', text:'الجراد وصل لمخزن التمر، وبياكل ثلثينه.', yes:'اطردوه بالدخان', no:'نخليه', cost:50, ok:(s, who) => s[who].store.dates > 12, bad:(s, n) => { n.store.dates /= 3; } },
  sick:    { name:'مرض', text:'المرض انتشر بين الناس، وبتخسر 4 من السكان.', yes:'جب أطباء', no:'يعدّي لحاله', cost:100, ok:(s, who) => s[who].pop >= 12, bad:(s, n) => { n.pop -= 4; n.happy -= 10; } },
  guests:  { name:'ضيوف', text:'قافلة تعبانة تطلب 10 تمر. إكرامهم يرفع رضا الناس.', yes:'أكرمهم', no:'اعتذر لهم', give:['dates', 10], good:(s, n) => { n.happy = Math.min(100, n.happy + 18); }, bad:(s, n) => { n.happy -= 8; } },
  wedding: { name:'عرس كبير', text:'أهل المدينة يبون 6 دبس لعرس. الفرح يرفع الرضا دقيقة ونص.', yes:'على حسابي', no:'ما أقدر', give:['syrup', 6], ok:(s, who) => count(s, who, 'press') > 0, good:(s, n) => { n.fx.party = s.t + 90; }, bad:(s, n) => { n.happy -= 6; } },
  master:  { name:'صانع مشهور', text:'صانع ماهر يعرض يدرّب ورشك: إنتاجها يزيد الثلث لمدة دقيقة ونص.', yes:'وظّفه', no:'مو الحين', cost:120, ok:(s, who) => count(s, who, 'press') + count(s, who, 'loom') + count(s, who, 'kiln') > 0, good:(s, n) => { n.fx.master = s.t + 90; } },
  bargain: { name:'بضاعة رخيصة', text:'تاجر مستعجل يبيع 15 صوف و15 طين بنص السعر.', yes:'اشترِ', no:'ما أحتاج', cost:38, good:(s, n) => { for (const g of ['wool','clay']) n.store[g] = Math.min(B.CAP, n.store[g] + 15); } },
};
const eventCost = (s, e) => e.cost ? Math.round(e.cost * (1 + Math.min(2, s.t / 600)) / 5) * 5 : 0;
const canPay = (s, who, id) => { const e = EVENTS[id], n = s[who]; return e.give ? n.store[e.give[0]] >= e.give[1] : n.gold >= eventCost(s, e); };
function pickEvent(s, who, not) { const l = Object.keys(EVENTS).filter(k => k !== not && (!EVENTS[k].ok || EVENTS[k].ok(s, who))); return l[Math.floor(rng(s) * l.length)]; }
function resolve(s, who, id, yes) {
  const e = EVENTS[id], n = s[who];
  if (yes && !canPay(s, who, id)) return false;
  if (yes) { if (e.give) n.store[e.give[0]] -= e.give[1]; else n.gold -= eventCost(s, e); e.good?.(s, n, who); } else e.bad?.(s, n, who);
  if (who === 'me') { s.event = null; say(s, e.name + ': ' + (yes ? e.yes : e.no)); }
  return true;
}
const autoEvent = (s, who, id) => { const e = EVENTS[id]; resolve(s, who, id, canPay(s, who, id) && (e.give ? s[who].store[e.give[0]] > e.give[1] * 1.5 : s[who].gold > eventCost(s, e) * (B.TYPE[s[who].type]?.pays ? 1 : 2))); };

// المنافسين: نفس قواعدك وأسعارك، وكل واحد بطبعه
function aiTurn(s, who) {
  const n = s[who], type = B.TYPE[n.type];
  autoBuild(s, who);
  for (const g of B.GOODS) {
    const keep = eraKeep(s, who, g) || (['dates','wool','clay'].includes(g) ? 12 : 0);
    if (n.store[g] - keep >= 6 && (s.price[g] > type.floor || n.store[g] > 30)) sell(s, who, g, Math.floor(Math.min(10, n.store[g] - keep)));
  }
  advance(s, who); later(s, who);
}
// قرارات عصر القوافل: قافلة، وبعدها العاصمة إذا فاض الذهب
function later(s, who) { if (s[who].era < 2) return; autoSend(s, who); if (s[who].gold > B.PALACE[s[who].palace] * 1.25) palace(s, who); }

const holdNeed = s => s.t > 1200 ? B.SHARE_HOLD / 2 : B.SHARE_HOLD;   // بعد 20 دقيقة يكفي نص المدة
const winShare = s => Math.max(field(s)[1], field(s)[0] - Math.max(0, s.t - B.EASE_AFTER) / 60 * B.EASE_PER_MIN);

// بيع تلقائي: لكل بضاعة كم تخلي عندك. ما يلمس بضاعة العصر الجاي، وما يبيع بسعر طايح إلا إذا قرّب المخزن يمتلي
const eraKeep = (s, who, g) => s[who].era > 1 || !(g in B.ERA) ? 0 : eraGoods(s, who).filter(k => k !== g).length >= B.ERA_PICK ? 0 : B.ERA[g];
function autoSell(s, who) {
  const n = s[who]; for (const g in n.auto || {}) {
    const extra = Math.floor(n.store[g] - Math.max(n.auto[g], eraKeep(s, who, g)));
    if (extra >= B.AUTO_LOT && (s.price[g] >= B.AUTO_PRICE || n.store[g] > B.CAP - 5)) sell(s, who, g, B.AUTO_LOT);
  }
}

function tick(s) {
  if (s.winner || !s.me.capital) return;
  s.t++;
  for (const w of all(s)) { produce(s, w); caravans(s, w); }
  autoSell(s, 'me');
  for (const g of B.GOODS) s.price[g] += Math.sign(1 - s.price[g]) * Math.min(B.RECOVER, Math.abs(1 - s.price[g]));
  s.rivals.forEach((r, i) => { if ((s.t + i) % Math.round(B.TYPE[s[r].type].every * B.LEVEL[s.level].slow) === 0) aiTurn(s, r); });
  if (s.t % 75 === 0) {
    const g = B.GOODS[Math.floor(rng(s) * (s.me.era > 1 ? B.GOODS.length : B.OLD))];
    if (rng(s) < 0.5) { s.price[g] = B.MAX_PRICE; say(s, 'موسم: سعر ' + B.NAMES[g] + ' ارتفع'); }
    else { s.price[g] = B.MIN_PRICE; say(s, 'السوق غرق: سعر ' + B.NAMES[g] + ' طاح'); }
  }
  if (s.event && s.t >= s.event.until) resolve(s, 'me', s.event.id, false);
  if (s.t >= B.EVENT_FIRST && (s.t - B.EVENT_FIRST) % B.EVENT_EVERY === 0) {
    const id = pickEvent(s, 'me', s.lastEvent); s.lastEvent = id; s.event = { id, until: s.t + B.EVENT_TIME };
    for (const r of s.rivals) autoEvent(s, r, pickEvent(s, r));
  }
  for (const r of s.rivals) if (s.offer && 60 - (s.offer.until - s.t) >= B.TYPE[s[r].type].offer) takeOffer(s, r);   // تأخرت؟ يخطفونها
  if (s.offer && s.t > s.offer.until) s.offer = null;
  if (!s.offer && s.t % 100 === 50) {
    const g = ['dates','syrup','sadu','pottery','wool'][Math.floor(rng(s)*5)];
    const qty = ['dates','wool'].includes(g) ? 20 : 8;
    s.offer = { good:g, qty, pay: Math.round(qty * B.BASE[g] * 2.2), until: s.t + 60 };
  }
  for (const w of all(s)) s[w].trade *= B.TRADE_MEMORY;
  const total = all(s).reduce((a, w) => a + s[w].trade, 0), top = ranking(s)[0].who;
  for (const who of all(s)) {
    const ok = canWin(s, who) && who === top && total > 100 && s[who].trade / total >= winShare(s);
    s.hold[who] = ok ? (s.hold[who] || 0) + 1 : Math.max(0, (s.hold[who] || 0) - B.HOLD_LOSS);
    if (s.hold[who] >= holdNeed(s)) { s.winner = who; say(s, who==='me' ? 'سيطرت على التجارة. فزت!' : nameOf(s, who) + ' سيطر على التجارة'); break; }
  }
}

function ranking(s) { const total = all(s).reduce((a, w) => a + s[w].trade, 0); return all(s).map(who => ({ who, share: total > 1 ? s[who].trade / total : 1 / all(s).length })).sort((a, b) => b.share - a.share); }
// ليش خسرت: أوضح ثلاث أسباب من أرقام الجولة نفسها
function why(s) {
  const w = s.winner, a = s.me, b = s[w], out = [], min = t => t >= 60 ? Math.round(t / 60) + ' دقيقة' : t + ' ثانية'; if (!w || w === 'me') return out;
  if (a.era > 1 && !canWin(s, 'me')) out.push(`ما كبّرت عاصمتك مرتين ولا كسبت ${B.PACT.win} عهود، وبدون واحد منهم ما تقدر تفوز`);
  if (a.era === 1) out.push(`ما دخلت عصر القوافل، و${nameOf(s, w)} دخله في الدقيقة ${Math.ceil(b.stat.eraAt / 60)}`);
  else if (a.stat.eraAt - b.stat.eraAt > 25) out.push(`${nameOf(s, w)} سبقك للعصر بـ ${min(a.stat.eraAt - b.stat.eraAt)}`);
  if (b.gift) out.push('أخذ الهدية: 20٪ زيادة على كل بيعة');
  if (a.stat.hunger > 30) out.push(`الجوع نزّل إنتاجك للنص ${min(a.stat.hunger)}. ابنِ نخل أكثر`);
  if (a.stat.idle > 90) out.push(`مباني عندك وقفت بدون عمال ${min(a.stat.idle)}. ابنِ بيوت أبكر`);
  const diff = B.GOODS.map(g => [g, (b.stat.sold[g] || 0) - (a.stat.sold[g] || 0)]).sort((p, q) => q[1] - p[1])[0];
  if (diff[1] > 150) out.push(`باع ${B.NAMES[diff[0]]} أكثر منك بـ ${Math.round(diff[1])} ذهب`);
  if ((b.stat.carGold || 0) - (a.stat.carGold || 0) > 300) out.push(`قوافله جابت ${Math.round(b.stat.carGold)} ذهب، وقوافلك ${Math.round(a.stat.carGold || 0)}`);
  if (b.stat.offers - a.stat.offers >= 2) out.push(`خطف ${b.stat.offers} طلبيات وأنت أخذت ${a.stat.offers}`);
  return out.slice(0, 3);
}

// أقصر طريق من شبكتك إلى خانة: يرجع الخانات الناقصة، أو null
function roadTo(s, who, x, y) {
  const goal = y*B.W+x, prev = new Map(), q = [];
  if (s.map[goal].b || blocked(s.map[goal])) return null;
  for (const i of distances(s, who).keys()) { prev.set(i, -1); q.push(i); }
  while (q.length) {
    const i = q.shift();
    if (i === goal) { const path = []; for (let k = i; prev.get(k) !== -1; k = prev.get(k)) path.unshift(k); return path; }
    for (const [a, b] of near(i % B.W, Math.floor(i / B.W))) { const j = b*B.W+a; if (prev.has(j) || s.map[j].b || blocked(s.map[j])) continue; prev.set(j, i); q.push(j); }
  }
  return null;
}
// الحفظ: المباني فقط، والأرض ثابتة
const pack = s => JSON.stringify({ ...s, map: s.map.flatMap((c, i) => c.b ? [[i, c.b, c.owner]] : []) });
function unpack(text) { const s = JSON.parse(text.replaceAll('"ai"', '"r1"')), m = makeMap();   // قبل المرحلة 3 كان المنافس واحد اسمه ai
  s.pacts ??= {}; s.rivals ??= ['r1']; s.level ??= 'normal'; for (const [i, b, o] of s.map) { m[i].b = b; m[i].owner = o; } s.map = m;
  for (const w of all(s)) { const n = s[w]; if (w !== 'me') n.type ??= 'trader'; n.stat ??= { hunger:0, idle:0, offers:0, eraAt:0, sold:{} }; if (n.room === undefined) { n.room = B.START_POP + 4 * m.filter(c => c.owner === w && c.b === 'house').length; n.happy = 55; n.fx = {}; n.lost = []; } }   // لعبة محفوظة من المرحلة 1
  for (const g of B.GOODS) { s.price[g] ??= 1; for (const w of all(s)) s[w].store[g] ??= 0; }   // قبل المرحلة 4
  for (const w of all(s)) { const n = s[w]; n.palace ??= 0; n.trust ??= {}; n.cars ??= []; n.khans ??= 0; n.ports ??= []; }
  return s; }

const api = { B, create, settle, build, canBuild, remove, sell, takeOffer, advance, eraMissing, eraNeed, ranking, why, holdNeed, autoSell, eraKeep, eraGoods, pactsOf, canWin, bonus, wants, trip, seaPath, shore, rough, windLeft, send, sendWhy, autoSend, palace, later, all, nameOf, count, jobsOf, distances, tick, autoBuild, winShare, roadTo, pack, unpack, EVENTS, eventCost, canPay, resolve, autoEvent };
if (typeof module !== 'undefined') module.exports = api; else root.Game = api;
})(this);
