// صوت «من الصفر»: سياق واحد، مخلط واحد، كتم واحد. الملفات نفسها في ../look/sounds.js (تتولد من look/make/sounds.py)
// ui.js ينادي: SND.play / built / refuse للحركات، وSND.watch كل تحديث وهو يكتشف الأحداث من تغيّر الحالة.
// الصوت زينة: أي خطأ هنا ينبلع واللعبة تكمّل. وما ينخلق شي قبل أول لمسة.
const SND = (() => {
  const Ctx = window.AudioContext || window.webkitAudioContext, KEY = 'fromzero-sound', MAX = 10, now = () => performance.now();
  const safe = f => (...a) => { try { return f(...a); } catch {} };
  const BUILT = { road:'road', farm:'soil', pasture:'soil', pit:'soil', house:'clay', kiln:'clay', well:'well' }, BAD = ['drought','storm','locust','sick','thief','fire','flood'], VARY = { road:3, sale:3 };   // غيرها خشب
  let on = true; try { on = localStorage.getItem(KEY) !== '0'; } catch {}
  const LEVEL = { music:[0, .4, 1], fx:[0, .4, 1] }, want = { music:2, fx:2 }, knob = {}, loud = () => on && !!(want.music || want.fx);   // الإعدادات: 0 مقفل، 1 واطي، 2 عالي
  let x = null, master, duckG, musicG, wokeAt = 0, lastAny = -1e9, played = false;
  const buf = {}, busy = {}, last = {}, turn = {}, voices = [], heard = [];

  // ---- التجهيز ----
  function create() {
    x = new Ctx();   // كل الملفات تنفك على تردد الجهاز نفسه: تحويل التردد وقت التشغيل يخشّن الصوت
    const gain = (v, to) => { const g = x.createGain(); g.gain.value = v; g.connect(to); return g; }, lim = x.createDynamicsCompressor();
    lim.threshold.value = -4; lim.knee.value = 3; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .25;   // للزحمة بس، ما يلمس الصوت العادي
    lim.connect(gain(.85, x.destination)); master = gain(1, lim); duckG = gain(1, master); knob.fx = gain(LEVEL.fx[want.fx], master); knob.music = gain(LEVEL.music[want.music], duckG); musicG = gain(1, knob.music);
    loadAll(); accents();
  }
  function load(n) { // يفك ملف واحد. الصفحة المعزولة تمنع fetch، فنفك base64 هنا
    if (buf[n]) return Promise.resolve(buf[n]);
    return busy[n] ??= new Promise((ok, no) => { const r = atob(SOUNDS.files[n]), b = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); const p = x.decodeAudioData(b.buffer, ok, no); p?.catch?.(no); })
      .then(b => { if (!(n in SOUNDS.loops)) { const d = b.getChannelData(0); let pk = 0, i = 0; for (let k = 0; k < d.length; k += 3) pk = Math.max(pk, Math.abs(d[k])); while (i < d.length && Math.abs(d[i]) < pk*.02) i++; b.skip = Math.max(0, i/b.sampleRate - .002); }   // نقص سكوت البداية اللي يزيده MP3
        return buf[n] = b; }).finally(() => { delete busy[n]; });
  }
  async function loadAll() { for (const n of Object.keys(SOUNDS.fx)) { try { await load(n); } catch {} await new Promise(r => setTimeout(r, 12)); } }   // واحد واحد عشان ما تعلّق اللعبة

  // ---- المؤثرات ----
  const play = safe((name, rate = 1, wait = 0, skip = 0) => {
    played = true; if (!on || !x || document.hidden) return;
    const t = now(), first = VARY[name] ? name + 1 : name, [vol, gap, prio, duck] = SOUNDS.fx[first];
    if (x.state !== 'running' && t - wokeAt > 1000) return;                       // نايم: ما نكدّس أصوات تنفجر لما يصحى
    if (!wait && t - (last[name] ?? -1e9) < gap) return; if (!prio && t - lastAny < 700) return;
    last[name] = t; if (prio > 1) lastAny = t;
    const n = VARY[name] ? name + (turn[name] = (turn[name] || 0) % VARY[name] + 1) : name; if (n !== first || VARY[name]) rate *= .96 + Math.random()*.08;
    const go = safe(() => {
      if (voices.length >= MAX) { let k = 0; for (let i = 1; i < voices.length; i++) if (voices[i].prio < voices[k].prio) k = i; if (voices[k].prio > prio) return; voices[k].src.stop(); voices.splice(k, 1); }
      const src = x.createBufferSource(), g = x.createGain(), v = { src, g, prio, name }; src.buffer = buf[n]; src.playbackRate.value = rate; g.gain.value = vol; src.connect(g); g.connect(knob.fx);
      src.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); g.disconnect(); }; src.start(x.currentTime + wait, buf[n].skip + skip); voices.push(v);
      heard.push(name); if (heard.length > 60) heard.shift(); if (duck) { const c = x.currentTime; duckG.gain.cancelScheduledValues(c); duckG.gain.setTargetAtTime(.3, c, .05); duckG.gain.setTargetAtTime(1, c + duck, .5); }
    });
    if (buf[n]) go(); else load(n).then(() => { if (now() - t < 450) go(); }, () => {});     // أول لمسة: ننتظر الفك شوي، وإذا تأخر ينترك
  });
  const stop = safe((name, sec = .6) => { for (const v of voices) if (v.name === name) { v.g.gain.setTargetAtTime(0, x.currentTime, sec/4); v.src.stop(x.currentTime + sec); } });
  const built = (type, cells = 1) => { for (let k = 0; k < Math.min(4, cells); k++) play(BUILT[type] || 'wood', 1, k*.075); };   // طريق طويل بضغطة = 4 دقات بالكثير
  const refuse = err => play(/ذهب/.test(err) ? 'nogold' : 'no');

  // ---- الموسيقى والخلفية: تتبع المرحلة ----
  const SCENE = { pick:null, 0:'m0', 1:'m1', 2:'m2', 3:'m3', cine:null, end0:null, end2:null };   // بدون ريح ولا همهمة: ضجيج الخلفية يوسّخ كل صوت فوقه
  let scene = null, quiet = false; const lane = { music:{} };
  const setLane = safe((l, out, n, vol, delay, fadeIn) => { // يبدّل الحلقة: القديمة تذوب، والجديدة تبدأ من أولها
    if (l.n === n) { if (l.g) l.g.gain.setTargetAtTime(vol, x.currentTime, .4); l.vol = vol; return; }
    if (l.src) { l.g.gain.cancelScheduledValues(x.currentTime); l.g.gain.setTargetAtTime(0, x.currentTime, .35); l.src.stop(x.currentTime + 2); if (l.n[0] === 'm') delete buf[l.n]; }
    l.n = n; l.vol = vol; l.src = l.g = null; if (!n) return; const at = x.currentTime + delay;
    load(n).then(safe(b => { if (l.n !== n || l.src) return; const src = x.createBufferSource(), g = x.createGain(), t = Math.max(x.currentTime, at), P = SOUNDS.pad; src.buffer = b; src.loop = true; src.loopStart = P; src.loopEnd = P + SOUNDS.loops[n][0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(l.vol, t + fadeIn); src.connect(g); g.connect(out); src.start(t, P); l.src = src; l.g = g; }), () => { l.n = null; });
  });
  const setScene = safe((k, delay = 0) => { scene = k; if (!x) return; const m = SCENE[k]; setLane(lane.music, musicG, m, m ? SOUNDS.loops[m][1] : 0, delay, .05); musicG.gain.setTargetAtTime(quiet ? .4 : 1, x.currentTime, .15); });
  function accents() { setTimeout(() => { if (!quiet && (scene > 0 && scene < 4) && x.state === 'running') play(scene === 1 ? 'bird' : 'bells', .9 + Math.random()*.2); accents(); }, 12000 + Math.random()*18000); }   // طير أو أجراس بعيدة

  // ---- الأحداث: نقارن الحالة بآخر مرة ----
  let was = null, grown = false; const ran = new Map();   // ورش اشتغلت
  function look(s, paused, speed) { const n = s.me; return { s, t:s.t, cap:!!n.capital, pop:n.pop, trade:n.trade, cars:n.cars.length, back:n.stat.cars || 0, robbed:n.cars.filter(c => c.robbed).length, offers:n.stat.offers, offer:!!s.offer, event:s.event?.id, palace:n.palace, first:s.firstEra, first3:s.firstEra3, first4:s.firstEra4, winner:s.winner, hunger:n.hunger, paused, speed,
    ready: !!n.capital && n.era < Game.B.ERAS && !Game.eraMissing(s, 'me').length, danger: !!n.capital && Object.keys(s.hold).some(w => w !== 'me' && s.hold[w] > 15) }; }
  function shops(s, quietly) { // ورشة وصلت واشتغلت لأول مرة، أو رجعت بعد قطع
    const d = Game.distances(s, 'me'), st = s.me.state || {}; let hit = false;
    for (const i of ran.keys()) if (!d.has(i) || !s.map[i].b) ran.delete(i);
    for (const i of d.keys()) { const b = s.map[i].b; if (!Game.B.BUILD[b]?.in || ran.get(i) === 1) continue; if (quietly) ran.set(i, 1); else if (!ran.has(i)) ran.set(i, -s.t); else if (s.t > -ran.get(i) && !st[i]) { ran.set(i, 1); hit = true; } }
    return hit; }
  const watch = safe((s, stage, moving, paused, speed) => {
    const a = was, b = was = look(s, paused, speed); let sting = 0;
    if (!a || a.s !== s) { ran.clear(); grown = b.cap && (b.pop >= 14 || s.me.era > 1); if (b.cap) shops(s, true); }      // لعبة جديدة أو محفوظة: ناخذ صورة بدون أصوات
    else if (b.cap && !a.cap) { play('found'); sting = 2.1; }
    else if (b.cap) {
      if (b.winner && b.winner !== a.winner) play(b.winner === 'me' ? 'win' : 'lose');
      if (a.event && a.event !== b.event) { const e = Game.EVENTS[a.event], bad = BAD.includes(a.event); play(s.news.find(q => q.startsWith(e.name + ':')) === e.name + ': ' + e.yes ? 'solved' : bad ? 'harm' : 'pass'); }
      if (b.event && a.event !== b.event) play(BAD.includes(b.event) ? 'crisis' : 'chance');
      if (b.back > a.back) play('back'); else if (b.robbed > a.robbed) play('robbed'); else if (b.cars > a.cars) play('go');
      if (b.offers > a.offers) play('deal'); else if (b.offer && !a.offer) play('offer');
      if (b.palace > a.palace) play('palace');
      if ((b.first && !a.first && b.first !== 'me' || b.first3 && !a.first3 && b.first3 !== 'me' || b.first4 && !a.first4 && b.first4 !== 'me')) play('rival');
      if (b.danger && !a.danger) play('danger');
      if (b.hunger && !a.hunger) play('hunger');
      if (b.ready && !a.ready) play('ready');
      if (!grown && stage === 1) { grown = true; play('village'); sting = 1.9; } else if (b.pop > a.pop) play('people');
      if (b.t !== a.t && shops(s)) play('work');
      if (b.trade > a.trade) play('sale');
      if (b.paused !== a.paused) play(b.paused ? 'pause' : 'resume'); if (b.speed !== a.speed) play('speed', 1 + Math.log2(b.speed)*.19);
    }
    if (stage === 0 && scene === 1 && b.pop > 10) stage = 1;                       // السكان يطلعون وينزلون حول 14: ما نقلّب الموسيقى
    const k = !b.cap ? 'pick' : moving ? 'cine' : stage; if (k !== scene || quiet !== paused) { quiet = paused; setScene(k, sting); }
  });

  // ---- الصحيان والنوم والزر ----
  const wake = safe(skip => { if (!on || !Ctx || document.hidden || skip !== true && document.body.classList.contains('intro')) return;   /* الانترو له صوته */ if (!x) { create(); wokeAt = now(); if (scene !== null) setScene(scene); } if (x.state !== 'running') { wokeAt = now(); x.resume()?.catch?.(() => {}); } });
  const sleep = safe(() => { if (x) x.suspend()?.catch?.(() => {}); });
  for (const e of ['pointerup','touchend','click','keydown']) addEventListener(e, wake, { capture:true, passive:true });      // تبقى دايم: آيفون يوقف الصوت بعد مكالمة وما يرجع إلا بلمسة
  document.addEventListener('visibilitychange', () => document.hidden ? sleep() : x && wake()); addEventListener('pagehide', sleep);
  addEventListener('click', () => { played = false; }, true); addEventListener('click', e => { if (!played && e.target.closest?.('button')) play('tap'); });   // زر ما له صوت خاص
  const btn = document.getElementById('snd'), paint = () => { btn.classList.toggle('off', !loud()); btn.setAttribute('aria-pressed', loud()); btn.setAttribute('aria-label', loud() ? 'الصوت شغّال، اضغط للكتم' : 'الصوت مكتوم، اضغط للتشغيل'); };
  if (!Ctx) btn.hidden = true; paint();
  const turn1 = (k, v) => { want[k] = v; if (x) knob[k].gain.setTargetAtTime(LEVEL[k][v], x.currentTime, .05); }, flip = safe(to => { on = to; paint(); try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} if (on) { wake(); master.gain.setTargetAtTime(1, x.currentTime, .03); } else if (x) { played = true; master.gain.setTargetAtTime(0, x.currentTime, .03); setTimeout(() => { if (!on) sleep(); }, 250); } });
  // الكل مكتوم واختار صوت واحد؟ يشتغل هو بس، والثاني يبقى مقفل مثل ما يشوفه اللاعب
  const set = (k, v) => { if (!on && v) { turn1(k === 'fx' ? 'music' : 'fx', 0); turn1(k, v); flip(true); } else turn1(k, v); paint(); }, init = L => { for (const k in want) turn1(k, L[k]); paint(); };
  btn.addEventListener('click', () => { const to = !loud(); if (to && !want.music && !want.fx) for (const k in want) turn1(k, 2); flip(to); dispatchEvent(new Event('sound')); });
  return { set, init, levels: () => ({ ...want }), shown: k => on ? want[k] : 0, gains: () => x && ({ music:+knob.music.gain.value.toFixed(2), fx:+knob.fx.gain.value.toFixed(2) }), wake, play, stop, built, refuse, watch, heard, state: () => ({ on, ctx:x?.state, scene, music:lane.music.n, playing:!!lane.music.src, voices:voices.length, loaded:Object.keys(buf).length }) };
})();
