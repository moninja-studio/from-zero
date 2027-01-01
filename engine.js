// «من الصفر» — المرحلة 4، عصرين مختلفين على الخريطة الحقيقية. منطق نقي، وكل أرقام التوازن في B.
(function (root) {
const GRID = typeof module !== 'undefined' ? require('./grid.js') : globalThis.GRID;
const B = {
  W: GRID.W, H: GRID.H,
  GOODS: ['dates','wool','clay','syrup','sadu','pottery','incense','perfume','pearl','glass','paper','oil','cloth'], OLD: 6, OPEN: [0, 6, 9, 11, 13],   // أول 6 بضائع من العصر الأول، وOPEN: كم بضاعة تنعرف في كل عصر
  NAMES: { lore:'علم', dates:'تمر', wool:'صوف', clay:'طين', syrup:'دبس', sadu:'سجاد', pottery:'فخار', incense:'بخور', perfume:'عطر', pearl:'لؤلؤ', glass:'زجاج', paper:'ورق', oil:'نفط', cloth:'قماش' },
  BASE: { dates:2, wool:3, clay:2, syrup:9, sadu:13, pottery:8, incense:12, perfume:30, pearl:42, glass:58, paper:34, oil:46, cloth:74 },
  CAP: 40, AUTO_LOT: 3, AUTO_PRICE: 0.7, HOLD_LOSS: 2,   // HOLD_LOSS: كم ينزل عدّاد الفوز كل ثانية إذا راحت الصدارة
  BUILD: {
    road:     { name:'طريق', cost:5 },
    farm:     { name:'نخل', cost:40, on:'oasis', out:'dates', rate:0.5, workers:2, big:'مزرعة نخل كبيرة' },
    pasture:  { name:'مرعى', cost:50, on:'grass', out:'wool', rate:0.35, workers:2, big:'مرعى كبير' },
    pit:      { name:'حفرة طين', cost:40, on:'clay', out:'clay', rate:0.45, workers:2, big:'حفرة طين كبيرة' },
    press:    { name:'معصرة دبس', cost:80, on:'sand', in:'dates', need:2.5, out:'syrup', rate:0.17, workers:3, big:'معصرة دبس كبيرة' },
    loom:     { name:'معمل سجاد', cost:110, on:'sand', in:'wool', need:3, out:'sadu', rate:0.135, workers:3, big:'معمل سجاد كبير' },
    kiln:     { name:'فرن فخار', cost:80, on:'sand', in:'clay', need:2, out:'pottery', rate:0.18, workers:3, big:'فرن فخار كبير' },
    house:    { name:'بيت', cost:30, on:'sand', pop:4, big:'بيت كبير' },
    well:     { name:'بئر', cost:70, on:'sand' },    // النخل القريب ينتج أكثر ويتحمل الجفاف
    souq:     { name:'سوق', cost:150, on:'sand' },   // البيع ينزّل السعر أقل
    // عصر القوافل
    khan:     { name:'محطة قوافل', cost:250, on:'sand', workers:3, era:2 },     // كل خان يشغّل قافلة وحدة
    port:     { name:'ميناء', cost:200, shore:true, workers:3, era:2 },   // على الساحل. كل ميناء يشغّل سفينة وحدة
    pearl:    { name:'بيت الغواصين', cost:260, shore:true, out:'pearl', rate:0.06, workers:4, big:'بيت غواصين كبير', era:2 },   // على الساحل. الغواصين يوقفون والبحر هايج
    attar:    { name:'معمل العطور', cost:260, on:'sand', in:'incense', need:1, out:'perfume', rate:0.1, workers:4, big:'معمل عطور كبير', era:2 },
    // عصر العلوم: الزجاج من رمل الصحراء، والورق من ليف النخل، وبيت الحكمة ياكل ورق ويطلّع علم
    glass:    { name:'معمل زجاج', cost:900, on:'sand', out:'glass', rate:0.08, workers:5, big:'معمل زجاج كبير', era:3 },
    paper:    { name:'معمل ورق', cost:700, on:'sand', in:'dates', need:2, out:'paper', rate:0.12, workers:4, big:'معمل ورق كبير', era:3 },
    wisdom:   { name:'بيت العلم', cost:1500, on:'sand', in:'paper', need:1, out:'lore', rate:0.05, workers:6, big:'بيت علم كبير', era:3 },
    // عصر القطارات: كل محطة تشغّل قطار واحد، والكهرباء تاكل نفط وتسرّع المصانع، والقماش من صوف المراعي
    rail:     { name:'محطة قطار', cost:6000, on:'sand', workers:5, era:4 },
    oil:      { name:'بير نفط', cost:3500, on:'sand', out:'oil', rate:0.1, workers:4, big:'بير نفط كبير', era:4 },
    power:    { name:'محطة كهرباء', cost:7000, on:'sand', in:'oil', workers:5, era:4 },
    mill:     { name:'مصنع قماش', cost:5000, on:'sand', in:'wool', need:2.5, out:'cloth', rate:0.12, workers:6, big:'مصنع قماش كبير', era:4 },
  },
  // الدمج: size مباني قريبة (near خانات، حتى لو بينها طريق) من نفس النوع تصير مبنى واحد كبير على خانة وحدة، بإنتاجها وعمالها وسكانها، وزيادة bonus
  MERGE: { size:3, bonus:1.05, near:2 },
  // القافلة تحمل اللي تطلبه المدينة، وترجع بذهب ولبان. الأبعد يدفع أكثر، وبدون حراسة ممكن تنهب
  CAR: { load:12, every:90, base:1.5, far:0.02, incense:5, farIncense:0.12, wait:16, pace:0.9, guard:60, risk:0.3, want:['sadu','dates','pottery','wool','syrup'] },
  // السفينة بقافلتين: تشيل أكثر ورحلتها السالمة تنحسب بثنتين (trust)، بس رحلتها أطول والعاصفة تغرّق نص الحمولة. الرياح لها موسم: وقتين هادي ووقت هايج
  SHIP: { load:20, trust:2, wait:30, pace:0.55, far:0.026, incense:8, farIncense:0.13, storm:0.1, rough:0.55 }, WIND: { every:60, rough:2 }, HARBOR: 14,
  // القطار: يشيل أكثر وأسرع من القافلة، وما يوقفه حرامي ولا عاصفة، وله طلباته (want). trust كم رحلة تنحسب للاتفاق
  RAIL: { load:24, trust:2, wait:14, pace:0.4, base:1.4, far:0.012, incense:4, want:['cloth','glass','paper','oil','perfume'] },
  POWER: { use:0.03, feeds:15, craft:1.25, mood:6 },   // كل محطة كهرباء: كم نفط بالثانية، وكم مصنع تكفي، وزيادة إنتاجها، ورضا الناس بالنور
  DANA: { odds:0.08, gold:220 },   // الدانة: لؤلؤة نادرة تطلع بالحظ مع كل لؤلؤة، وتنباع على طول
  // تجار يقودون القوافل. half سعر البضاعة اللي ما يبونها، sand عاصفة توقف القافلة، guardFrom ربح تجي معه الحراسة مختارة، keep ذهب يبقيه المنافس. pace الوقت، load الحمولة، pay الربح، rob احتمال السرقة، calm ما توقفه العاصفة. كل قائمة: مستوى 1 و2 و3
  CREW: { cost:150, trips:3, half:0.5, guardFrom:180, sand:{ chance:0.2, stop:0.3 }, keep:500, who:{
    salem:  { name:'سالم', she:false, story:'قطع الصحراء 40 مرة وما ضاعت له قافلة', up:'أسرع من غيره', down:'يشيل أقل', pace:[.75,.7,.65], load:[.75,.75,.75] },
    munira: { name:'منيرة', she:true, story:'تعرف كل بير ماء في الطريق', up:'تشيل أكثر', down:'تتأخر', pace:[1.2,1.2,1.2], load:[4/3,1.45,1.6] },
    turki:  { name:'تركي', she:false, story:'وقف لحاله على باب المدينة وما تراجع', up:'يحمي من الحرامية، والعاصفة ما توقفه', down:'ياخذ جزء من الربح', pay:[.9,.95,1], rob:[1/3,1/6,0], calm:true } } },
  INLAND: { pace:0.85, risk:0.5 },   // المنطقة اللي ما هي على البحر: قوافلها أسرع وأأمن
  PALACE: [700, 1300, 2200], PALACE_WIN: 2, PALACE_TRADE: 0.08, PALACE_ROOM: 6, PALACE_MOOD: 5, PALACE_GROW: 1.45, PALACE_MORE: 0.03,   // توسعة العاصمة
  START_GOLD: 260, START_POP: 6,
  // مهام أول الدولة بالترتيب، وكل وحدة هديتها ذهب. ساكنين: كم ساكن للمهمة السابعة
  STEPS: [['farm', 15], ['raw', 15], ['sell', 20], ['house', 20], ['work', 30], ['craft', 40], ['people', 40], ['second', 80]], STEP_POP: 12,
  FOOD_KEEP: 8,                // المعصرة ومعمل الورق ما يلمسون آخر 8 تمر، حق الناس
  FOOD_PER_POP: 0.02,          // تمر بالثانية لكل ساكن
  IMPORT: 2,                   // من عصر العلوم: إذا قلّ التمر المدينة تشتري أكلها، وهذا سعر الوحدة بالذهب
  DIST_LOSS: 0.04, MIN_EFF: 0.4,
  SELL_LOT: 10,
  DROP_PER_UNIT: 0.012,        // كل وحدة مباعة تنزل السعر
  RECOVER: 0.008,              // رجوع السعر كل ثانية
  MIN_PRICE: 0.35, MAX_PRICE: 1.8,
  ERA: { gold:1100, pop:22, sadu:12, pottery:12, syrup:12 }, ERA_PICK: 2,   // يكفي أي بضاعتين من الثلاث
  ERA3: { gold:9000, pop:60, palace:4, sadu:20, pottery:20, perfume:15 },
  ERA4: { gold:45000, pop:100, palace:8, glass:25, paper:25, perfume:25 }, ERAS: 4, ERA_NAMES: ['', 'عصر الممالك', 'عصر القوافل', 'عصر العلوم', 'عصر القطارات'],
  // العلوم: تختار ترتيبها، وكل علم أغلى من اللي قبله (LORE علم، وSCI_GOLD ذهب). اللي سبقك له منافس أرخص عليك (SPREAD)، والأول في العصر ياخذ أول علم هدية
  LORE: [10, 18, 30, 46, 66, 90], SCI_GOLD: [1500, 3500, 7000, 12000, 19000, 28000], SPREAD: 0.7,
  SCI: {
    saqiya:   { name:'سقاية الزرع',      text:'نخلك ومراعيك تنتج أكثر بالثلث', field:1.33 },
    astro:    { name:'البوصلة',    text:'قوافلك وسفنك أسرع بـ20٪', pace:0.8 },
    loom:     { name:'آلات جديدة', text:'ورشك تنتج أكثر بـ25٪', craft:1.25 },
    hospital: { name:'المستشفى',  text:'ناسك أرضى، والأزمات أخف', mood:8, crisis:0.6 },
    mint:     { name:'مصنع العملات',     text:'تبيع أغلى بـ10٪', sell:1.1 },
    map:      { name:'خريطة العالم', text:'رحلاتك تدفع أكثر بـ20٪', pay:1.2 },
  },
  // عهد المدينة: أول دولة توصل لها قوافل سالمة بهذا العدد تكسبه لحالها. وجمع العهود طريق ثاني للفوز بدل تكبير العاصمة
  PACT: { trips:2, win:3, last:600 }, PACT_LOVE: 1.4,   // PACT_LOVE: قد ايش المنافس يفضّل مدينة عهدها فاضي
  GIFT: 1.2,                   // طريق القوافل: زيادة على كل بيعة لأول من يدخل
  TITLE_LEAD: 0.1,              // كل لقب معك يرفع شرط ألقابك الجاية بالعُشر، عشان السباق ما ينحسم بدري
  FARM_LOW: 12, FARM_POP: 6,   // إذا نزل التمر عن هذا، المنافس يبني نخل لحد نخلة لكل كذا ساكن
  AI_GROW: 6, AI_LATE: 1200, TITLE_GOLD: 100, JOY: 75, TITLE_EASE: { after:5400, every:60, by:0.01, min:0.3 },   // هدية كل لقب، والرضا اللي ينحسب للقب «محبوب الناس»
  // الألقاب: كل لقب ياخذه أول من يوصل للرقم، وما ينتقل. إذا خلصت كلها يفوز صاحب أكثر ألقاب
  // التحديات: كل واحد لعبة قصيرة لحالها. at: ثواني 3 نجوم ثم نجمتين، وend آخر وقت (نجمة). dear: سعر البناء
  TRIAL: {
    save:   { who:'latifa',  name:'حصالة لطيفة',   text:'اجمع 1500 ذهب عندك بنفس الوقت', region:'nile', type:'trader', level:'normal', need:1500, at:[540, 690], end:900 },
    trips:  { who:'latifa',  name:'قوافل لطيفة',   text:'خل 8 قوافل أو سفن ترجع سالمة', region:'coast', type:'trader', level:'normal', era:2, gold:900, need:8, at:[620, 780], end:1080 },
    tidy:   { who:'majed',   name:'مدينة مرتبة',   text:'ادمج مبانيك لين يصير عندك 4 مباني كبيرة', region:'iraq', type:'builder', level:'normal', need:4, at:[430, 640], end:1000 },
    dear:   { who:'majed',   name:'البناء الغالي', text:'سعر البناء أغلى بالنص. وصّل سكانك 40', region:'najd', type:'builder', level:'normal', dear:1.5, need:40, at:[530, 750], end:1080 },
    happy:  { who:'noura',   name:'الناس مبسوطة',  text:'خل رضا الناس 75 أو أكثر 4 دقايق', region:'yemen', type:'kind', level:'normal', joy:75, need:240, at:[500, 620], end:900 },
    word:   { who:'noura',   name:'كلمتك وعد',     text:'سلّم 5 طلبيات قبل ما يخطفونها المنافسين', region:'sham', type:'kind', level:'normal', need:5, at:[580, 780], end:1080 },
    first:  { who:'jawhara', name:'قبل الكل',      text:'ادخل عصر القوافل قبل كل المنافسين', region:'iraq', type:'trader', level:'normal', hard:true, need:1, at:[490, 600], end:1500 },
    market: { who:'jawhara', name:'ملكة السوق',    text:'خل حصتك من السوق 33٪ أو أكثر', region:'najd', type:'trader', level:'normal', from:240, need:33, at:[360, 660], end:1080 },
  },
  // الكؤوس: بعد ما تخلص الألقاب، سباق كل كم دقيقة بينك وبين المنافسين. lead: كل كأس معك يصعّب الجاي
  CUP: { rest:60, long:300, gift:500, lead:0.1, kinds:{ sell:{ name:'كأس البيع', text:'بع أكثر من الكل', unit:'ذهب' }, cars:{ name:'كأس القوافل', text:'رجّع قوافل وسفن أكثر من الكل', unit:'رحلة' }, pop:{ name:'كأس السكان', text:'زد سكانك أكثر من الكل', unit:'ساكن' }, gold:{ name:'كأس الذهب', text:'زد ذهبك أكثر من الكل', unit:'ذهب' } } },
  TITLES: {
    era:     { name:'رائد القوافل',  text:'أول من يدخل عصر القوافل', need:1 },
    era3:    { name:'رائد العلوم',   text:'أول من يدخل عصر العلوم', need:1 },
    era4:    { name:'رائد القطارات', text:'أول من يدخل عصر القطارات', need:1 },
    trade:   { name:'سيد التجارة',   text:'كن الأول في التجارة', need:1 },
    pacts:   { name:'صاحب الاتفاقات',   text:'اتفاقات معك بنفس الوقت', need:3 },
    town:    { name:'صاحب المدينة الكبيرة',   text:'سكان', need:90 },
    land:    { name:'سيد القوافل',   text:'قوافل رجعت سالمة', need:56 },
    sea:     { name:'سيد البحر',     text:'سفن رجعت سالمة', need:26 },
    offers:  { name:'صاحب الوعد',   text:'طلبيات سلمتها', need:19 },
    syrup:   { name:'سيد الدبس',     text:'ذهب من بيع الدبس', need:24000 },
    pottery: { name:'سيد الفخار',    text:'ذهب من بيع الفخار', need:24000 },
    sadu:    { name:'سيد السجاد',     text:'ذهب من بيع السجاد', need:38000 },
    perfume: { name:'سيد العطور',    text:'ذهب من بيع العطر', need:42000 },
    pearl:   { name:'سيد اللؤلؤ',    text:'ذهب من بيع اللؤلؤ', need:11000 },
    glass:   { name:'سيد الزجاج',    text:'ذهب من بيع الزجاج', need:45000 },
    paper:   { name:'سيد الورق',     text:'ذهب من بيع الورق', need:20000 },
    science: { name:'سيد العلوم',   text:'علوم اكتشفتها', need:6, fix:true },
    rail:    { name:'سيد القطارات',  text:'قطارات رجعت', need:30 },
    oil:     { name:'سيد النفط',     text:'ذهب من بيع النفط', need:25000 },
    cloth:   { name:'سيد القماش',    text:'ذهب من بيع القماش', need:45000 },
    joy:     { name:'محبوب الناس',   text:'دقايق والناس راضين', need:15 },
    palace:  { name:'العاصمة العظيمة', text:'توسعات العاصمة', need:13 },
    gold:    { name:'سيد الذهب',     text:'ذهب عندك بنفس الوقت', need:80000 },
  },
  SHARE_HOLD: 60, TRADE_MEMORY: 0.995,
  // حسب عدد الدول: [نسبة الفوز، أقل نسبة بعد ما تنزل، نزول السعر مع كل وحدة]
  FIELD: { 2:[0.55, 0.505, 1], 5:[0.34, 0.215, 0.5] },
  LEVEL: { easy:{ name:'سهل', slow:4.5 }, normal:{ name:'عادي', slow:1.6 }, hard:{ name:'صعب', slow:1 } },   // بطء المنافسين
  LATE_DISCOUNT: 0.1,          // كل دولة سبقتك للعصر ترخّصه عليك (المتأخر يتعلم أسرع)
  // الشخصيات: تختار وحدة والأربع الباقين منافسينك. fx تنطبق على اللاعب وعلى المنافس: sell سعر البيع، build سعر البناء، mood الرضا،
  // pace وقت الرحلة، risk خطر الطريق، crisis ضرر الأزمة، gold ذهب البداية، grow سرعة زيادة السكان، eat أكل التمر. she للأسماء المؤنثة
  // السرعات (every) موزونة: كل واحد من الخمسة يفوز تقريبًا بنفس العدد. love مبنى يزيد منه أكثر من غيره
  // طبايعهم كمنافسين: every كل كم ثانية يتصرف، floor أقل سعر يبيع عليه، offer بعد كم ثانية يخطف الطلبية
  TYPE: {
    trader:  { name:'غانم', job:'التاجر', up:'يبيع أغلى بـ15٪', down:'ناسه أقل رضا', fx:{ sell:1.15, mood:-14 }, about:'يخطف الطلبيات بسرعة، وناسه أقل رضا', love:['loom',3], every:7, floor:0.6, offer:22, homes:28, plan:[['farm',2],['pit',1],['pasture',1],['kiln',1],['loom',1],['press',1],['farm',3],['pasture',2],['pit',2],['souq',1],['kiln',2]] },
    builder: { name:'سعد', job:'البنّاء', up:'يبني أرخص بـ20٪', down:'يبيع أرخص بـ10٪', fx:{ build:0.8, sell:0.9 }, about:'مدينته تكبر مع الوقت، ويبيع أرخص', love:['souq',2], every:7, floor:0.8, offer:45, homes:30, plan:[['farm',2],['pit',1],['pasture',1],['kiln',1],['loom',1],['press',1],['well',1],['farm',3],['pit',2],['pasture',2],['souq',1],['kiln',2],['farm',4],['loom',2]] },
    racer:   { name:'مسفر', job:'الرحّال', up:'قوافله وسفنه أسرع بـ25٪', down:'خطر الطريق عليه أكثر بالنص', fx:{ pace:0.75, risk:1.5 }, about:'يستعجل على العصر الجديد وعلى الاتفاقات، وينسرق كثير', love:['khan',3], every:8, floor:0.55, offer:35, homes:24, plan:[['farm',2],['pit',1],['kiln',1],['pasture',1],['loom',1],['press',1],['farm',3],['pasture',2],['pit',2]] },
    careful: { name:'رشيد', job:'الحكيم', up:'الأزمات تضره وتكلفه النص', down:'يبدا بذهب أقل بـ10٪', fx:{ crisis:0.5, gold:0.9 }, about:'ما تهزه الأزمات، وما يبيع إلا على سعر زين', love:['well',3], every:6, floor:0.75, offer:40, pays:true, homes:30, plan:[['farm',2],['pit',1],['pasture',1],['kiln',1],['loom',1],['press',1],['well',1],['farm',3],['pasture',2],['souq',1],['pit',2],['loom',2],['kiln',2]] },
    kind:    { name:'مزنة', she:true, job:'الكريمة', up:'ناسها أرضى ويزيدون أسرع', down:'ناسها ياكلون تمر أكثر بـ25٪', fx:{ mood:8, grow:0.75, eat:1.25 }, about:'الناس يحبونها ومدينتها تزيد بسرعة، وتحتاج تمر كثير', love:['farm',6], every:6, floor:0.7, offer:38, homes:30, plan:[['farm',2],['pit',1],['pasture',1],['kiln',1],['loom',1],['press',1],['well',1],['farm',3],['pasture',2],['souq',1],['pit',2],['loom',2],['kiln',2]] },
  },
  // العائلة الحاكمة: مع كل عصر جديد يستلم وريث نفس المدينة. ياخذ ميزة من الحاكم وصفة عشوائية، ومرات موهبة أو عيب
  HEIR: {
    talent:0.08, flaw:0.15,                              // احتمال الموهبة النادرة، واحتمال العيب
    from:{ trader:'sell', builder:'build', racer:'pace', careful:'crisis', kind:'mood' },   // ميزة كل شخصية، وتنتقل بنفس قوتها من TYPE
    TRAIT: {                                             // good الصفة العادية، star الموهبة، bad العيب. المفتاح نفسه هو المؤثر في fx
      sell:   { good:1.03, star:1.12, bad:0.95, up:'يبيع أغلى',       down:'يبيع أرخص' },
      build:  { good:0.92, star:0.75, bad:1.12, up:'يبني أرخص',       down:'يبني أغلى' },
      pace:   { good:0.94, star:0.78, bad:1.1,  up:'قوافله أسرع',     down:'قوافله أبطأ' },
      risk:   { good:0.7,  star:0.2,  bad:1.5,  up:'طريقه آمن',       down:'طريقه خطر' },
      crisis: { good:0.75, star:0.35, bad:1.35, up:'الأزمات أخف',     down:'الأزمات أقوى' },
      craft:  { good:1.05, star:1.18, bad:0.93, up:'ورشه تنتج أكثر',  down:'ورشه تنتج أقل' },
      field:  { good:1.06, star:1.22, bad:0.9,  up:'أرضه تنتج أكثر',  down:'أرضه تنتج أقل' },
      mood:   { good:5,    star:12,   bad:-8,   up:'ناسه أرضى',       down:'ناسه أقل رضا' },
    },
    NAMES: { m:['فهد','نايف','تركي','ماجد','بندر','خالد','عبدالله','فيصل','سلطان','مشعل','راكان','طلال'], f:['نورة','هيا','موضي','لولوة','سارة','وضحى','منيرة','العنود','حصة','الجوهرة','ريم','دلال'] },
    DEBT: { fee:1.25, max:900, cut:0.1, small:25 },      // الدين: تسدد زيادة الربع، ومن كل بيعة عُشرها. ما تستلف فوق max، وأقل من small ما يورث
    // الزواج: cost المهر حسب العصر، last مدة العهد (العادي 600)، power قوته على العهد العادي، trips رحلات صلح المدينة اللي تزعل، swap كم ثانية بين تبديل الدور، star وbad احتمال المهارة المخفية
    WED: { match:3, cost:{ 2:1200, 3:3500, 4:12000 }, last:1200, power:1.5, trips:3, swap:120, star:0.15, bad:0.25 },
    ROLE: { sell:'السوق', build:'البناء', pace:'القوافل', risk:'الطريق', crisis:'الأزمات', craft:'الورش', field:'المزارع', mood:'الناس' },
    MEMO: { trips:3, pay:1.15 },                         // وريث المنافس يتذكر: كم رحلة سالمة لمدينته في عهد أبوه تخليه صاحبك، وكم يزيد دفعه. والزعلان يبقى زعله
    UPSET: { trips:2, pay:0.75, worth:120 },             // المدينة الزعلانة والعهد المهمل: كم رحلة سالمة تصلحها، وكم تدفع الزعلانة، ووزن الرحلة لما نختار المشكلة الأكبر
  },
  WELL_NEAR: 3, WELL_BONUS: 0.25, SOUQ_DROP: 0.7,
  // السكان: يجون إذا فيه مكان ورضا، ويمشون إذا زعلوا
  GROW_EVERY: 4, GROW_MIN: 45, LEAVE_AT: 22, WANT: { pottery:14, sadu:14, syrup:12 }, WANT_USE: 0.0011, MOOD_BASE: 48, MOOD_HUNGER: 45, MOOD_SPEED: 0.35,
  EVENT_FIRST: 80, EVENT_EVERY: 85, EVENT_TIME: 35,
  // بعد هذا الوقت تنزل نسبة الفوز شوي شوي عشان ما تتعلق اللعبة على تعادل
  EASE_AFTER: 480, EASE_PER_MIN: 0.018,
  // تحركات المنافسين: كل واحد حسب شخصيته. first أول وحدة، وevery كل كم ثانية
  MOVE: { first:200, every:140 },
  // ميزة كل منطقة: مضاعف إنتاج مبنى، أو trade على كل بيعة. وonly ميزة ما هي عند غيرها: load حمولة القافلة، wet ما يجيها جفاف، cost سعر مبانيها، offer دفع الطلبيات، incense بخور الرحلات، storm خطر العاصفة
  REGION: {
    najd:  { name:'نجد',        good:{ pasture:1.4, loom:1.2 },  about:'مراعي واسعة: صوف وسجاد أكثر', only:'قوافلك تشيل أكثر بالثلث', load:4/3, pact:{ text:'صوف وسجاد أكثر بـ25٪', good:{ pasture:1.25, loom:1.25 } } },
    nile:  { name:'مصر', coast:true, good:{ farm:1.3 },    about:'أرض خصبة: تمر أكثر', only:'النيل يحمي نخلك من الجفاف', wet:true, pact:{ text:'تمر ودبس أكثر بـ25٪', good:{ farm:1.25, press:1.25 } } },
    iraq:  { name:'العراق',   good:{ pit:1.3 },      about:'أرض الأنهار: طين أكثر للفخار', only:'النخل وحفر الطين بنص السعر', cost:{ farm:.5, pit:.5 }, pact:{ text:'طين وفخار أكثر بـ25٪', good:{ pit:1.25, kiln:1.25 } } },
    coast: { name:'الحجاز', coast:true,     good:{}, trade:1.2,             about:'تجمع القوافل: سعر بيع أعلى', only:'الطلبيات تدفع لك أكثر بالثلث', offer:4/3, pact:{ text:'قوافلك تدفع أكثر بـ20٪', pay:1.2 } },
    yemen: { name:'اليمن', coast:true,      good:{ farm:1.2, press:1.3 },    about:'مزارع على الجبال: دبس أكثر', only:'رحلاتك ترجع ببخور أكثر بالنص', incense:1.5, pact:{ text:'كل قافلة ترجع بـ5 بخور زيادة', incense:5 } },
    sham:  { name:'الشام', coast:true,      good:{ loom:1.15, kiln:1.1 },   about:'صنّاع ماهرين: ورش أسرع', only:'المصانع أرخص بالربع', cost:{ press:.75, loom:.75, kiln:.75, attar:.75, glass:.75, paper:.75 }, pact:{ text:'العطر أكثر بالنص', good:{ attar:1.5 } } },
    oman:  { name:'عُمان', coast:true,      good:{}, trade:1.1, about:'ميناء بحري: سعر بيع أعلى', only:'الميناء بنص السعر، والعواصف عليك أخف', cost:{ port:.5 }, storm:.5, pact:{ text:'قوافلك أسرع بـ25٪', pace:0.75 } },
  },
};

function rng(s) { s.seed = (s.seed * 1664525 + 1013904223) >>> 0; return s.seed / 4294967296; }
const at = (s, x, y) => s.map[y * B.W + x];
const near = (x, y) => [[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([a,b]) => a>=0 && b>=0 && a<B.W && b<B.H);

const LAND = { '.':'sand', '~':'sea', '^':'mountain', o:'oasis', g:'grass', c:'clay' };
const blocked = c => c.land === 'mountain' || c.land === 'sea';
const makeMap = () => GRID.land.flatMap(r => [...r].map(ch => ({ land: LAND[ch], b:null, owner:null })));

const nation = () => ({ gold:B.START_GOLD, pop:B.START_POP, store:Object.fromEntries(B.GOODS.map(g => [g, g==='dates'?10:0])),
  region:null, capital:null, room:B.START_POP, happy:55, fx:{}, lost:[], era:1, palace:0, crew:{}, cars:[], khans:0, rails:0, lit:0, ports:[], trust:{}, sci:[], lore:0, debt:0, upset:{}, cold:{}, sent:{}, heir:null, kin:null, kind:{}, pal:{}, mate:null, match:null, wed:{}, feud:{}, tree:[], deeds:[], first:null, gift:false, trade:0, hunger:false,
  stat:{ hunger:0, idle:0, offers:0, eraAt:0, sold:{} } });
const all = s => ['me', ...s.rivals];
const nameOf = (s, who) => who === 'me' ? 'أنت' : (s[who].heir || B.TYPE[s[who].type]).name;
const isShe = n => !!(n.heir || B.TYPE[n.type])?.she;

// فهرس: وش يملك كل واحد، بدل ما ندوّر الخريطة كلها كل ثانية
const INDEX = new WeakMap();
function own(s, who) { let m = INDEX.get(s); if (!m) { m = {}; s.map.forEach((c, i) => { if (c.b) (m[c.owner] ??= new Set()).add(i); }); INDEX.set(s, m); } return m[who] ??= new Set(); }
function put(s, i, b, who) { const c = s.map[i]; if (c.owner) own(s, c.owner).delete(i); c.b = b; c.big = false; c.owner = b ? who : null; if (b) own(s, who).add(i); }
const units = c => c.big ? B.MERGE.size : 1;   // المبنى الكبير ينحسب بثلاثة في كل شي
const count = (s, who, t) => { let k = 0; for (const i of own(s, who)) if (s.map[i].b === t) k += units(s.map[i]); return k; };
// مين يندمج مع هذا المبنى: أقرب اثنين من نفس نوعه. الأول هو الخانة اللي يبقى عليها الكبير (لازم يوصلها طريق)
function mergeWith(s, who, i, net) { const c = s.map[i]; if (!c.b || c.owner !== who || c.big || !B.BUILD[c.b]?.big) return null; const M = B.MERGE, X = i % B.W, Y = Math.floor(i / B.W), F = []; for (let b = Math.max(0, Y - M.near); b <= Math.min(B.H - 1, Y + M.near); b++) for (let a = Math.max(0, X - M.near); a <= Math.min(B.W - 1, X + M.near); a++) { const j = b*B.W+a, o = s.map[j]; if (j !== i && o.b === c.b && o.owner === who && !o.big) F.push([Math.hypot(a - X, b - Y), j]); } const L = [i, ...F.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, M.size - 1).map(q => q[1])]; if (L.length < B.MERGE.size) return null; net ??= distances(s, who); const at = L.find(j => net.has(j)) ?? i; return [at, ...L.filter(j => j !== at)]; }
function merge(s, who, i, net) { const L = mergeWith(s, who, i, net); if (!L) return null; for (const j of L.slice(1)) put(s, j, null); s.map[L[0]].big = true; return L; }
// «ادمج مدينتك كلها»: يبدأ من الأقرب للعاصمة، فالكبير يبقى في أقرب خانة. يرجّع المجموعات، أول خانة في كل وحدة مكان الكبير
function mergeAll(s, who) { const net = distances(s, who), far = i => net.get(i) ?? 1e9, out = []; for (const i of [...own(s, who)].sort((a, b) => far(a) - far(b) || a - b)) { const L = merge(s, who, i, net); if (L) out.push(L); } return out; }
// كم مجموعة جاهزة للدمج، بدون ما يلمس المدينة
function mergeCount(s, who) { const net = new Map(), used = new Set(); let n = 0; for (const i of own(s, who)) { if (used.has(i)) continue; const L = mergeWith(s, who, i, net); if (L && !L.some(j => used.has(j))) { L.forEach(j => used.add(j)); n++; } } return n; }
function autoMerge(s, who) { let net; for (const i of [...own(s, who)]) { const c = s.map[i]; if (c.b && !c.big && B.BUILD[c.b]?.big) merge(s, who, i, net ??= distances(s, who)); } }

function create(seed, rivals = 4, level = 'normal') {
  const s = { level, seed: seed >>> 0 || 1, t:0, me:nation(), rivals:Array.from({ length:rivals }, (_, i) => 'r' + (i+1)), price:Object.fromEntries(B.GOODS.map(g => [g,1])),
    offer:null, event:null, news:[], hold:{}, winner:null, firstEra:null, firstEra3:null, firstEra4:null, pacts:{}, pactEnd:{}, titles:{} };
  for (const r of s.rivals) s[r] = nation();
  s.map = makeMap();
  return s;
}

const say = (s, text) => { s.news.unshift(text); s.news.length = Math.min(s.news.length, 6); };

// تبدا من منطقة، والمنافسين ياخذون الباقي بطبائع مختلفة
// ميزة الشخصية وسلبيتها. اللي بدون شخصية (لعبة محفوظة قديمة) ما يتغير عليه شي
const fx = (n, k, none = 1) => { let v = (n.heir ? n.heir.fx : B.TYPE[n.type]?.fx)?.[k] ?? none; const m = n.mate && mateFx(n.mate)[k]; if (m !== undefined && m !== null) v = none ? v * m : v + m; for (const id of n.sci || []) { const q = B.SCI[id][k]; if (q !== undefined) v = none ? v * q : v + q; } return v; };   // ومعها العلوم اللي اكتشفها
const costOf = (n, t) => t === 'rail' && n.freeRail ? 0 : Math.round(B.BUILD[t].cost * (n.dear || 1) * fx(n, 'build') * (B.REGION[n.region]?.cost?.[t] || 1));
// فعل الشخصية: خطف أو خطفت
const did = (s, who, verb) => verb + (isShe(s[who]) ? 'ت' : '');
function settle(s, who, region, type) {
  const p = GRID.start[region];
  if (!p || s[who].capital || at(s, ...p).b) return false;
  put(s, p[1]*B.W+p[0], 'capital', who); s[who].capital = p; s[who].region = region;
  if (type) s[who].type = type; s[who].gold = Math.round(s[who].gold * fx(s[who], 'gold'));
  if (who === 'me') {
    s.me.step = 0;
    const rest = Object.keys(GRID.start).filter(k => k !== region), types = Object.keys(B.TYPE).filter(k => k !== type), take = l => l.splice(Math.floor(rng(s) * l.length), 1)[0];
    for (const r of s.rivals) { settle(s, r, take(rest), take(types)); }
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
  if (def.era > n.era) return `${def.name} يفتح في ${B.ERA_NAMES[def.era]}`;
  if (c.b) return 'المكان مشغول';
  if (blocked(c)) return c.land === 'sea' ? 'بحر' : 'جبل';
  if (def.shore && !shore(y*B.W+x)) return def.name + ' ما ينبني إلا على ساحل البحر';
  if (def.on && c.land !== def.on) return def.name + ' ما ينبني هنا';
  if (n.gold < costOf(n, type)) return 'الذهب ما يكفي';
  if (!near(x, y).some(([a,b]) => { const o = at(s,a,b); return o.owner === who && (type === 'road' ? o.b : ['road','capital'].includes(o.b)); })) return type === 'road' ? 'لازم يكون جنب شي تملكه' : 'لازم يكون جنب طريق أو العاصمة';
  return null;
}
function build(s, who, type, x, y) {
  const err = canBuild(s, who, type, x, y); if (err) return err;
  put(s, y*B.W+x, type, who); s[who].gold -= costOf(s[who], type); if (type === 'rail') s[who].freeRail = false;
  if (B.BUILD[type].pop) s[who].room += B.BUILD[type].pop;
  return null;
}
function remove(s, x, y) {
  const c = at(s, x, y); if (c.owner !== 'me' || c.b === 'capital' || !c.b) return false;
  if (B.BUILD[c.b].pop) { s.me.room -= B.BUILD[c.b].pop * units(c); s.me.pop = Math.min(s.me.pop, s.me.room); }
  s.me.gold += Math.floor(costOf(s.me, c.b) * units(c) / 2); put(s, y*B.W+x, null); return true;
}

const bonus = (s, who) => fx(s[who], 'sell') * (s[who].gift ? B.GIFT : 1) * (s[who].fx.visit > s.t ? 1.25 : 1) * (B.REGION[s[who].region].trade || 1) * (1 + B.PALACE_TRADE * Math.min(3, s[who].palace) + B.PALACE_MORE * Math.max(0, s[who].palace - 3));
// سعر التوسعة الجاية: أول ثلاث من الجدول، وبعدها تغلى بدون نهاية
const palaceCost = n => B.PALACE[n.palace] ?? Math.round(B.PALACE.at(-1) * B.PALACE_GROW ** (n.palace - B.PALACE.length + 1) / 100) * 100;
const field = s => B.FIELD[s.rivals.length + 1];
// ---- العائلة الحاكمة ----
// الدين: عُشر كل بيعة يروح له، ويرجّع كم انخصم
function payBack(s, who, gain) { const n = s[who], q = Math.min(n.debt || 0, gain * B.HEIR.DEBT.cut); if (q > 0) { n.debt -= q; if (n.debt < .5) { n.debt = 0; if (who === 'me') say(s, 'رجّعت السلف كله'); } } return Math.max(0, q); }
function payDebt(s) { const n = s.me; if (!n.debt || n.gold < n.debt) return false; n.gold -= n.debt; n.debt = 0; say(s, 'رجّعت السلف كله'); return true; }
const canBorrow = (s, id) => { const c = eventCost(s, EVENTS[id]); return c > 0 && !canPay(s, 'me', id) && s.me.debt + c * B.HEIR.DEBT.fee <= B.HEIR.DEBT.max; };
// رحلة سالمة: تصالح المدينة الزعلانة أو العهد المهمل. ترجع true إذا انحسبت للصلح مو للعهد
function mend(s, n, r) { for (const [k, t] of [['upset', 'رضت عليك'], ['cold', 'رجعت تثق فيك']]) if (n[k][r]) { if (!--n[k][r]) { delete n[k][r]; if (k === 'upset') delete n.feud[r]; say(s, `${B.REGION[r].name} ${t}`); } return k === 'cold'; } return false; }
// أكبر مشكلة على الحاكم الحين: دين، أو عهد مهمل، أو مدينة زعلانة
function trouble(n) { const U = B.HEIR.UPSET, L = []; if (n.debt >= B.HEIR.DEBT.small) L.push({ k:'debt', size:n.debt }); for (const k of ['cold', 'upset']) for (const r in n[k]) L.push({ k, r, size:n[k][r] * U.worth }); return L.sort((a, b) => b.size - a.size)[0] || null; }
const traitVal = t => t.lv === 'base' ? null : B.HEIR.TRAIT[t.k][t.lv];
// التسليم: سلسلة عشوائية لحالها من نفس المولّد، عشان ما تغيّر الأزمات والمواسم
// الشريك: يمسك مهارة وحدة (role)، وعيبه إذا فيه عيب يشتغل دايم
const mateFx = m => { const f = {}; for (const t of m.skills) if (t.k === m.role || t.lv === 'bad') f[t.k] = traitVal(t); return f; };
// كل اسم له وجه ثابت من 3 وجوه للرجال و3 للنساء، فما نحتاج نحفظه
const lookOf = q => Math.max(0, B.HEIR.NAMES[q.she ? 'f' : 'm'].indexOf(q.name)) % 3;
const usedNames = s => all(s).flatMap(w => [s[w].heir?.name, s[w].kin?.name, s[w].mate?.name, B.TYPE[s[w].type]?.name, ...(s[w].match || []).map(q => q.name), ...(s[w].tree || []).map(q => q.name)]);
// المرشحين للزواج، من بذرة اللعبة بدون ما نغيّرها. وكل واحد معه المدينة اللي بتزعل
function suitors(s) {
  const n = s.me, H = B.HEIR, r = { seed:(s.seed ^ Math.imul(n.era + 40, 2654435761)) >>> 0 || 1 }, pick = l => l[Math.floor(rng(r) * l.length)], she = !isShe(n), used = usedNames(s), out = []; rng(r); rng(r);
  const lands = Object.keys(B.REGION).filter(x => x !== n.region), homes = s.rivals.map(w => s[w].region);
  while (out.length < H.WED.match) { const to = pick(lands.filter(x => !out.some(q => q.r === x))), free = H.NAMES[she ? 'f' : 'm'].filter(x => !used.includes(x)), fresh = free.filter(x => !out.some(q => lookOf(q) === lookOf({ name:x, she }))), name = pick(fresh.length ? fresh : free), skills = [];   // ثلاث مرشحين بثلاث وجوه
    used.push(name);
    for (let i = 0; i < 3; i++) { const luck = rng(r); skills.push({ k:pick(Object.keys(H.TRAIT).filter(k => !skills.some(t => t.k === k))), lv:i < 2 ? 'good' : luck < H.WED.star ? 'star' : luck < H.WED.star + H.WED.bad ? 'bad' : 'good' }); }
    const foes = homes.filter(x => x !== to); out.push({ r:to, name, she, skills, angry:pick(foes.length ? foes : lands.filter(x => x !== to)) }); }
  return out;
}
const wedCost = s => B.HEIR.WED.cost[s.me.era];
function wedWhy(s, i) { const n = s.me, q = n.match?.[i]; if (!q || n.mate) return 'ما فيه زواج الحين'; const w = s.pacts[q.r]; if (w && w !== 'me') return `اتفاقها مع ${nameOf(s, w)}`; if (n.upset[q.r] || n.cold[q.r]) return 'زعلانة منك'; if (!w && !n.trust[q.r]) return 'وصّل لها قافلة سالمة'; return n.gold < wedCost(s) ? 'الذهب ما يكفي' : null; }
function wed(s, i) {
  if (wedWhy(s, i)) return false; const n = s.me, W = B.HEIR.WED, q = n.match[i], foe = s.rivals.find(w => s[w].region === q.angry); n.gold -= wedCost(s); n.match = null; n.mate = { ...q, role:q.skills[0].k, swap:0 };
  s.pacts[q.r] = 'me'; s.pactEnd[q.r] = s.t + W.last; n.wed[q.r] = s.t; n.upset[q.angry] = W.trips; if (foe) n.feud[q.angry] = foe; say(s, `تزوجت ${q.name} من ${B.REGION[q.r].name}، و${B.REGION[q.angry].name} زعلت`); return true;
}
function setRole(s, k) { const m = s.me.mate; if (!m || m.role === k || s.t < m.swap || !m.skills.some(t => t.k === k && t.lv !== 'bad')) return false; m.role = k; m.swap = s.t + B.HEIR.WED.swap; return true; }
// أهم إنجاز للحاكم: آخر لقب كسبه، وإلا كم وصل السكان
const deed = n => n.deeds.length ? { id:n.deeds[n.deeds.length - 1], more:n.deeds.length - 1 } : { pop:n.pop };
// ولد أو بنت من الحاكم والشريك. salt يفرّق بين الأخوان، وnot الأخ اللي قبله عشان ما يطلعون نسخة
function bear(s, who, salt = 0, not) {
  const n = s[who], mate = n.mate, H = B.HEIR, keys = Object.keys(H.TRAIT), r = { seed:(s.seed ^ Math.imul(n.era + 10 * (s.rivals?.indexOf(who) + 1 || 0) + salt, 2654435761)) >>> 0 || 1 }, pick = l => l[Math.floor(rng(r) * l.length)]; rng(r); rng(r);
  const base = H.from[n.type], old = n.heir ? n.heir.traits.filter(t => t.lv !== 'bad') : base ? [{ k:base, lv:'base' }] : [], from = old.length ? { ...pick(old) } : { k:pick(keys), lv:'good' }; if (from.lv === 'star') from.lv = 'good';   // الموهبة تنورث كصفة عادية
  const traits = [{ ...from, from:true }], rest = () => keys.filter(k => !traits.some(t => t.k === k)), luck = rng(r);
  const his = mate ? mate.skills.filter(t => t.lv !== 'bad' && t.k !== from.k).map(t => t.k) : [];   // من الشريك مهارة، وبدون زواج صفة عشوائية
  traits.push({ k:pick(his.length ? his : rest()), lv:luck < H.talent ? 'star' : 'good', ...(his.length && { mate:true }) }); if (luck >= H.talent && luck < H.talent + H.flaw) traits.push({ k:pick(rest()), lv:'bad' });
  const fxs = {}; for (const t of traits) if (t.lv === 'base') { const T = B.TYPE[n.type].fx; fxs[t.k] = T[t.k]; if (t.k === 'mood' && T.grow) fxs.grow = T.grow; } else fxs[t.k] = traitVal(t);
  const used = s.rivals ? usedNames(s) : [], she = rng(r) < .5, name = pick(H.NAMES[she ? 'f' : 'm'].filter(x => x !== (n.heir || B.TYPE[n.type])?.name && x !== not?.name && !used.includes(x))), kid = { name, she, traits, fx:fxs }, sig = q => q.traits.filter(t => t.lv !== 'bad').map(t => t.k).sort().join();
  return not && salt < 2000 && (sig(kid) === sig(not) || she === not.she && lookOf(kid) === lookOf(not)) ? bear(s, who, salt + 100, not) : kid;
}
function handover(s, who = 'me') {
  const n = s[who], mine = who === 'me', mate = n.mate, H = B.HEIR, kid = bear(s, who), kin = mine && mate ? bear(s, who, 100, kid) : null, { name, she } = kid, prev = n.heir ? { name:n.heir.name, she:n.heir.she } : { type:n.type, name:B.TYPE[n.type]?.name, she:!!B.TYPE[n.type]?.she };
  if (mate) prev.mate = { name:mate.name, she:mate.she };
  const p = trouble(n); if (mine && n.tree) { n.tree.push({ ...prev, era:n.era - 1, deed:deed(n), woe:p && { k:p.k, r:p.r } }); n.deeds = []; }
  const foes = Object.fromEntries(Object.keys(n.feud || {}).filter(q => n.upset[q]).map(q => [q, n.upset[q]]));   // العداوة تنورث حتى لو ما هي أكبر مشكلة
  if (p?.k !== 'debt') n.debt = 0; n.upset = { ...foes, ...(p?.k === 'upset' && { [p.r]:n.upset[p.r] }) }; n.cold = p?.k === 'cold' ? { [p.r]:n.cold[p.r] } : {};   // يورث مشكلة وحدة بس
  n.kin = kin; n.heir = { ...kid, gen:(n.heir?.gen || 1) + 1, prev, woe:p && { k:p.k, r:p.r, size:Math.round(p.size) }, at:s.t }; n.mate = null; if (mine) n.match = s.rivals ? suitors(s) : null;
  else say(s, `${name} ${did(s, who, 'استلم')} الحكم بعد ${prev.name}`);
  if (s.rivals) for (const w of all(s)) if (w !== who) remember(s, who, w, prev);
}
// الوريث الجديد يتذكر كيف عاملت أبوه أو أمه: رحلات سالمة = صاحب يدفع أكثر، وزعل = يبدأ من جديد. نفس القاعدة للكل
function remember(s, who, w, prev) {
  const n = s[w], r = s[who].region, H = B.HEIR, name = s[who].heir.name, old = prev.she ? 'أمه' : 'أبوه', his = isShe(s[who]) ? old.slice(0, -1) + 'ها' : old, trips = n.kind[r] || 0; let text; delete n.kind[r]; delete n.pal[r];
  if (n.upset[r]) { const war = n.feud[r] === who; n.upset[r] = war ? H.WED.trips : H.UPSET.trips; text = war ? `${name} ${did(s, who, 'ورث')} العداوة معك` : `${name} ما ${isShe(s[who]) ? 'نست' : 'نسى'} زعل ${his} منك`; }
  else if (trips >= H.MEMO.trips) { n.pal[r] = true; text = `${name} ما ${isShe(s[who]) ? 'نست' : 'نسى'} قوافلك أيام ${his}، ${isShe(s[who]) ? 'وتدفع' : 'ويدفع'} لك أكثر`; }
  if (w === 'me' && text) { s.move = { who, text, at:s.t }; say(s, text); }
}
// تختار مين يستلم من عيالك: 0 الأول و1 الثاني. لين تختار، الأول ماسك
function choose(s, i) { const n = s.me, k = n.kin; if (!k) return false; n.kin = null; if (i) { n.heir = { ...n.heir, ...k }; n.match = suitors(s); } return true; }
function sell(s, who, good, qty = B.SELL_LOT) {
  const n = s[who], q = Math.min(qty, Math.floor(n.store[good])); if (q <= 0) return 0;
  let gain = 0; const up = bonus(s, who), drop = B.DROP_PER_UNIT * field(s)[2] * (count(s, who, 'souq') ? B.SOUQ_DROP : 1);
  for (let i = 0; i < q; i++) {
    gain += B.BASE[good] * s.price[good] * up;
    s.price[good] = Math.max(B.MIN_PRICE, s.price[good] - drop);
  }
  n.store[good] -= q; n.gold += gain - payBack(s, who, gain); n.trade += gain; n.stat.sold[good] = (n.stat.sold[good] || 0) + gain;
  return gain;
}
const offerPay = (s, who = 'me') => s.offer ? Math.round(s.offer.pay * (B.REGION[s[who].region]?.offer || 1)) : 0;
function takeOffer(s, who = 'me') {
  const o = s.offer, n = s[who]; if (!o || n.store[o.good] < o.qty) return false;
  const pay = offerPay(s, who); n.store[o.good] -= o.qty; n.gold += pay; n.trade += pay; n.stat.offers++; n.stat.sold[o.good] = (n.stat.sold[o.good] || 0) + pay; s.offer = null; say(s, who === 'me' ? 'سلّمت الطلبية' : nameOf(s, who) + ' ' + did(s, who, 'خطف') + ' الطلبية'); return true;
}

// وش يحتاج العصر الجاي: ينقص الذهب إذا فيه دول سبقتك
const eraOf = n => n.era === 1 ? B.ERA : n.era === 2 ? B.ERA3 : n.era === 3 ? B.ERA4 : {};
function eraNeed(s, who) { const E = eraOf(s[who]), before = all(s).filter(w => w !== who && s[w].era > s[who].era).length; return E.gold ? { ...E, gold: Math.round(E.gold * (1 - B.LATE_DISCOUNT * before) / 10) * 10 } : {}; }
// البضاعة الناقصة تطلع بس إذا ما كملت أي بضاعتين
const eraGoods = (s, who) => { const E = eraOf(s[who]); return Object.keys(E).filter(k => k in s[who].store && s[who].store[k] >= E[k]); };
function eraMissing(s, who) {
  const n = s[who], enough = eraGoods(s, who).length >= B.ERA_PICK;
  return Object.entries(eraNeed(s, who)).filter(([k, v]) => k in n.store ? !enough && n.store[k] < v : n[k] < v).map(([k]) => k);
}
function advance(s, who) {
  const n = s[who]; if (n.era >= B.ERAS || eraMissing(s, who).length) return false; const E = eraOf(n);
  n.gold -= eraNeed(s, who).gold; for (const k of eraGoods(s, who).sort((a, b) => n.store[b] - n.store[a]).slice(0, B.ERA_PICK)) n.store[k] -= E[k];
  if (n.era === 3) { n.era = 4; n.stat.era4At = s.t; const won = !s.firstEra4; if (won) { s.firstEra4 = who; n.freeRail = true; if (who === 'me') n.deeds.push('era4'); }
    if (who === 'me') handover(s); say(s, who === 'me' ? won ? 'أنت أول من دخل عصر القطارات! هديتك: أول محطة قطار ببلاش' : 'دخلت عصر القطارات' : `${nameOf(s, who)} ${won ? did(s, who, 'سبق') + ' لعصر القطارات وأخذ الهدية' : did(s, who, 'دخل') + ' عصر القطارات'}`);
    if (who !== 'me') handover(s, who); return true; }
  if (n.era === 2) { n.era = 3; n.stat.era3At = s.t; if (who === 'me') { if (!s.firstEra3) n.deeds.push('era3'); handover(s); }
    if (!s.firstEra3) { s.firstEra3 = who; n.freeSci = true; say(s, who === 'me' ? 'أنت أول من دخل عصر العلوم! هديتك: أول علم ببلاش' : `${nameOf(s, who)} ${did(s, who, 'سبق')} لعصر العلوم وأخذ الهدية`); }
    else say(s, who === 'me' ? 'دخلت عصر العلوم' : `${nameOf(s, who)} ${did(s, who, 'دخل')} عصر العلوم`);
    if (who !== 'me') handover(s, who); return true; }
  n.era = 2; n.stat.eraAt = s.t; if (who === 'me') { if (!s.firstEra) n.deeds.push('era'); handover(s); }
  if (!s.firstEra) { s.firstEra = who; n.gift = true; say(s, who==='me' ? 'أنت أول من دخل عصر القوافل! هديتك: طريق القوافل (+20٪)' : nameOf(s, who) + ' ' + did(s, who, 'سبق') + ' لعصر القوافل وأخذ الهدية'); }
  else say(s, who==='me' ? 'دخلت عصر القوافل' : `${nameOf(s, who)} ${did(s, who, 'دخل')} عصر القوافل`);
  if (who !== 'me') handover(s, who); return true;
}

// العلوم: كم يكلف العلم الجاي، وليش ما تقدر، والاكتشاف
const sciCost = (s, who, id) => { const n = s[who], k = Math.min(n.sci.length, B.LORE.length - 1); if (n.freeSci) return { lore:0, gold:0 }; const q = all(s).some(w => w !== who && s[w].sci.includes(id)) ? B.SPREAD : 1; return { lore: Math.round(B.LORE[k] * q), gold: Math.round(B.SCI_GOLD[k] * q / 100) * 100 }; };
function sciWhy(s, who, id) { const n = s[who], c = sciCost(s, who, id); if (n.era < 3) return 'يفتح في عصر العلوم'; if (n.sci.includes(id)) return 'اكتشفته'; if (n.lore < c.lore) return `ناقصك علم: ${Math.floor(n.lore)}/${c.lore}`; return n.gold < c.gold ? 'الذهب ما يكفي' : null; }
function study(s, who, id) { const n = s[who]; if (sciWhy(s, who, id)) return false; const c = sciCost(s, who, id); n.lore -= c.lore; n.gold -= c.gold; n.freeSci = false; n.sci.push(id); say(s, who === 'me' ? `اكتشفت ${B.SCI[id].name}: ${B.SCI[id].text}` : `${nameOf(s, who)} ${did(s, who, 'اكتشف')} ${B.SCI[id].name}`); return true; }
function autoStudy(s, who) { const L = Object.keys(B.SCI), k = Math.max(0, Object.keys(B.TYPE).indexOf(s[who].type)); for (let i = 0; i < L.length; i++) if (study(s, who, L[(i + k) % L.length])) return true; return false; }   // كل شخصية تبدا بعلم

// عهود المدن
const pactsOf = (s, who) => Object.keys(s.pacts).filter(r => s.pacts[r] === who);
const pactSum = (s, who, k, start, f) => pactsOf(s, who).reduce((a, r) => { const v = B.REGION[r].pact[k]; return v ? f(a, who === 'me' && s.me.wed[r] !== undefined ? strong(v) : v) : a; }, start);
// عهد الزواج أقوى: الزيادة نفسها مضروبة في power
const strong = v => { const p = B.HEIR.WED.power; return typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, strong(x)])) : v > 2 ? Math.round(v * p) : 1 + (v - 1) * p; };
const canWin = (s, who) => s[who].era > 1 && (s[who].palace >= B.PALACE_WIN || pactsOf(s, who).length >= B.PACT.win);
const likes = (n, r) => n.upset[r] ? B.HEIR.UPSET.pay : n.pal?.[r] ? B.HEIR.MEMO.pay : 1;   // الزعلان يدفع أقل، وصاحبك أكثر
function trust(s, who, r, k = 1) { // وصلت قافلة سالمة
  if (s.pacts[r]) return; const n = s[who]; n.trust[r] = Math.min(B.PACT.trips, (n.trust[r] || 0) + k); if (n.trust[r] < B.PACT.trips) return;
  s.pacts[r] = who; s.pactEnd[r] = s.t + B.PACT.last; say(s, who === 'me' ? `صار لك اتفاق مع ${B.REGION[r].name}: ${B.REGION[r].pact.text}` : `${B.REGION[r].name}: صار اتفاقها مع ${nameOf(s, who)}`);
}

// كم وصلت الدولة في كل لقب
const sold = g => (s, n) => n.stat.sold[g] || 0;
const SCORE = { era:(s, n, who) => s.firstEra === who ? 1 : 0, era3:(s, n, who) => s.firstEra3 === who ? 1 : 0, science:(s, n) => n.sci.length, era4:(s, n, who) => s.firstEra4 === who ? 1 : 0, glass:sold('glass'), paper:sold('paper'), oil:sold('oil'), cloth:sold('cloth'), rail:(s, n) => n.stat.rail || 0, trade:(s, n, who) => (s.hold[who] || 0) / holdNeed(s) * .99, pacts:(s, n, who) => pactsOf(s, who).length, town:(s, n) => n.pop, land:(s, n) => n.stat.land || 0, sea:(s, n) => n.stat.sea || 0, offers:(s, n) => n.stat.offers, syrup:sold('syrup'), pottery:sold('pottery'), sadu:sold('sadu'), perfume:sold('perfume'), pearl:sold('pearl'), joy:(s, n) => (n.stat.joy || 0) / 60, palace:(s, n) => n.palace, gold:(s, n) => n.gold };
// بعد ساعة ونص تخف شروط الألقاب الباقية شوي شوي، عشان ما يعلق لقب للأبد
const titleNeed = (s, id, who) => { const E = B.TITLE_EASE, T = B.TITLES[id], q = T.need; return q <= 3 ? q : Math.ceil(q * Math.max(E.min, 1 - Math.max(0, s.t - E.after) / E.every * E.by) * (1 + (who && !T.fix ? titlesOf(s, who).length * B.TITLE_LEAD : 0))); };
const score = (s, who, id) => s.titles[id] === who ? titleNeed(s, id) : SCORE[id](s, s[who], who), titlesOf = (s, who) => Object.keys(s.titles).filter(k => s.titles[k] === who);
function grant(s, id, who) { s.titles[id] = who; s.lastTitle = { id, who, t:s.t }; s[who].gold += B.TITLE_GOLD; if (who === 'me' && !id.startsWith('era')) s.me.deeds.push(id); say(s, who === 'me' ? `كسبت لقب «${B.TITLES[id].name}»! +${B.TITLE_GOLD} ذهب` : `${nameOf(s, who)} ${did(s, who, 'كسب')} لقب «${B.TITLES[id].name}»`); }
// الترتيب بعدد الألقاب، والتعادل ينحسم بالعاصمة الأكبر ثم بالتجارة
const podium = s => all(s).map(who => ({ who, n:titlesOf(s, who).length })).sort((a, b) => b.n - a.n || s[b.who].palace - s[a.who].palace || s[b.who].trade - s[a.who].trade);
function award(s) { for (const w of all(s)) if (s[w].era > 1 && s[w].happy >= B.JOY) s[w].stat.joy = (s[w].stat.joy || 0) + 1;
  for (const id in B.TITLES) { if (s.titles[id]) continue; const top = all(s).map(w => [score(s, w, id) / titleNeed(s, id, w), w]).sort((a, b) => b[0] - a[0])[0]; if (top[0] >= 1) grant(s, id, top[1]); }
  if (!s.winner && Object.keys(B.TITLES).every(id => s.titles[id])) { s.winner = podium(s)[0].who; say(s, s.winner === 'me' ? 'خلصت الألقاب وأنت صاحب أكثرها. فزت!' : `خلصت الألقاب، و${nameOf(s, s.winner)} صاحب أكثرها`); } }

// التحديات. نفس اللعبة ونفس المنافسين، بس هدف واحد ووقت
function startTrial(id, seed) { const T = B.TRIAL[id], s = create(seed, 4, T.level), n = s.me; settle(s, 'me', T.region, T.type); n.step = B.STEPS.length; if (T.era) { n.era = T.era; n.gold = T.gold; } if (T.dear) n.dear = T.dear; s.trial = { id, joy:0, end:null, stars:0 }; return s; }
const TRIED = { save:(s, n) => n.gold, trips:(s, n) => (n.stat.land || 0) + (n.stat.sea || 0) + (n.stat.rail || 0), tidy:s => [...own(s, 'me')].filter(i => s.map[i].big).length, dear:(s, n) => n.pop, happy:s => s.trial.joy, word:(s, n) => n.stat.offers, first:s => +(s.firstEra === 'me'), market:s => s.t < B.TRIAL.market.from ? 0 : ranking(s).find(q => q.who === 'me').share * 100 };
const trialNow = s => Math.min(B.TRIAL[s.trial.id].need, TRIED[s.trial.id](s, s.me)), trialStars = s => { const T = B.TRIAL[s.trial.id]; return s.t <= T.at[0] ? 3 : s.t <= T.at[1] ? 2 : s.t <= T.end ? 1 : 0; };
function tryOut(s) { const Q = s.trial; if (!Q || Q.end) return; const T = B.TRIAL[Q.id]; if (T.joy && s.me.happy >= T.joy) Q.joy++; if (trialNow(s) >= T.need) { Q.stars = trialStars(s); Q.end = s.t; } if (!Q.end && (s.t >= T.end || Q.id === 'first' && s.firstEra)) Q.end = s.t; }
// الكؤوس
const CUPPED = { sell:n => Object.values(n.stat.sold).reduce((a, b) => a + b, 0), cars:n => (n.stat.land || 0) + (n.stat.sea || 0) + (n.stat.rail || 0), pop:n => n.pop, gold:n => n.gold };
const cupRaw = (s, who) => Math.max(0, CUPPED[s.cup.id](s[who]) - s.cup.base[who]), cupNow = (s, who) => cupRaw(s, who) / (1 + (s.cups[who] || 0) * B.CUP.lead), cupRank = s => all(s).map(who => ({ who, n:cupNow(s, who) })).sort((a, b) => b.n - a.n);
function cupTick(s) { if (!s.winner || s.trial) return; const C = B.CUP, K = Object.keys(C.kinds); s.cups ??= {}; s.cupAt ??= s.t + C.rest;
  if (s.cup && s.t >= s.cup.until) { const [a] = cupRank(s), id = s.cup.id, who = a.n > 0 ? a.who : null; if (who) { s.cups[who] = (s.cups[who] || 0) + 1; s[who].gold += C.gift; } s.lastCup = { id, who, t:s.t }; s.cup = null; s.cupAt = s.t + C.rest; say(s, who ? `${nameOf(s, who)} ${who === 'me' ? 'كسبت' : did(s, who, 'كسب')} ${C.kinds[id].name}! +${C.gift} ذهب` : `${C.kinds[id].name}: ما كسبه أحد`); }
  if (!s.cup && s.t >= s.cupAt) { const L = K.filter(k => k !== s.lastCup?.id), id = L[Math.floor(rng(s) * L.length)]; s.cup = { id, base:Object.fromEntries(all(s).map(w => [w, CUPPED[id](s[w])])), until:s.t + C.long }; say(s, `${C.kinds[id].name}: ${C.kinds[id].text}`); } }

// العهد له مدة، وبعدها المدينة تختار من جديد والكل يبدا من الصفر معها
function renewPacts(s) { for (const r of Object.keys(s.pacts)) { s.pactEnd[r] ??= s.t + B.PACT.last; if (s.t < s.pactEnd[r]) continue; const who = s.pacts[r]; if (who === 'me' && (s.me.sent[r] ?? -1) < (s.me.wed[r] ?? s.pactEnd[r] - B.PACT.last)) { s.me.cold[r] = B.HEIR.UPSET.trips; say(s, `${B.REGION[r].name} زعلت: ما أرسلت لها شي طول الاتفاق`); } delete s.pacts[r]; delete s.pactEnd[r]; delete s.me.wed[r]; for (const w of all(s)) s[w].trust[r] = 0; say(s, `انتهى ${who === 'me' ? 'اتفاقك' : 'اتفاق ' + nameOf(s, who)} مع ${B.REGION[r].name}. أول من يوصّل لها ياخذه`); } }

// القوافل: كل مدينة تطلب بضاعة، والطلب يتغير كل دقيقة ونص
const wants = (s, region, L = B.CAR.want) => L[(Object.keys(B.REGION).indexOf(region) + Math.floor(s.t / B.CAR.every)) % L.length];
// مستوى التاجر (من 0)، وأثره. مع التاجر الرحلة نفسها بأرقامه
const crewAt = (n, k) => Math.min(2, Math.floor((n.crew[k] || 0) / B.CREW.trips)), lead = (n, k, f) => k ? B.CREW.who[k][f]?.[crewAt(n, k)] ?? 1 : 1;
function hire(s, who, k) { const n = s[who]; if (!B.CREW.who[k] || k in n.crew || n.gold < B.CREW.cost) return false; n.gold -= B.CREW.cost; n.crew[k] = 0; return true; }
const paceOf = (s, who) => fx(s[who], 'pace') * (s[who].fx.stars > s.t ? .7 : 1) * pactSum(s, who, 'pace', 1, (a, v) => a * v);   // سرعة كل الرحلات
function trip(s, who, to, sea, by = {}) {
  if (sea) { const n = s[who], S = B.SHIP, leg = seaLeg(s, who, to); if (!leg) return null; const far = leg[1].length, good = wants(s, to), time = Math.round((S.wait + far * S.pace) * paceOf(s, who));
    return { to, good, sea:true, port:leg[0], qty:S.load, pay: Math.round(likes(n, to) * S.load * B.BASE[good] * (B.CAR.base + far * S.far) * bonus(s, who) * fx(n, 'pay') * pactSum(s, who, 'pay', 1, (a, v) => a * v)), incense: Math.round((S.incense + far * S.farIncense) * (B.REGION[n.region].incense || 1)) + pactSum(s, who, 'incense', 0, (a, v) => a + v), time, risk: Math.min(.85, (rough(s.t + Math.floor(time / 2)) ? S.rough : S.storm) * fx(n, 'risk') * (B.REGION[n.region].storm || 1)) }; }
  if (by.rail) { const n = s[who], R = B.RAIL, [a, b] = [GRID.start[n.region], GRID.start[to]], far = Math.hypot(a[0]-b[0], a[1]-b[1]), good = wants(s, to, R.want), load = Math.round(R.load * (B.REGION[n.region].load || 1));
    return { to, good, rail:true, rob:0, qty:load, pay: Math.round(likes(n, to) * load * B.BASE[good] * (R.base + far * R.far) * bonus(s, who) * fx(n, 'pay') * pactSum(s, who, 'pay', 1, (a, v) => a * v)), incense: Math.round(R.incense * (B.REGION[n.region].incense || 1)) + pactSum(s, who, 'incense', 0, (a, v) => a + v), time: Math.round((R.wait + far * R.pace) * paceOf(s, who)) }; }
  const n = s[who], C = B.CAR, [a, b] = [GRID.start[n.region], GRID.start[to]], far = Math.hypot(a[0]-b[0], a[1]-b[1]), want = wants(s, to), good = by.good || want, k = by.lead;
  const Q = B.REGION[n.region], load = Math.round(C.load * (Q.load || 1) * lead(n, k, 'load'));
  return { to, good, lead: k, extra: good !== want, rob: C.risk * fx(n, 'risk') * (Q.coast ? 1 : B.INLAND.risk) * lead(n, k, 'rob'), qty: load, pay: Math.round(likes(n, to) * (good === want ? 1 : B.CREW.half) * lead(n, k, 'pay') * load * B.BASE[good] * (C.base + far * C.far) * bonus(s, who) * fx(n, 'pay') * pactSum(s, who, 'pay', 1, (a, v) => a * v)), incense: Math.round((C.incense + far * C.farIncense) * (Q.incense || 1) * lead(n, k, 'load')) + pactSum(s, who, 'incense', 0, (a, v) => a + v), time: Math.round((C.wait + far * C.pace) * lead(n, k, 'pace') * (B.REGION[n.region].coast ? 1 : B.INLAND.pace) * paceOf(s, who)) };
}
function sendWhy(s, who, to, guard, sea, by = {}) {
  const n = s[who], q = trip(s, who, to, sea, by);
  if (sea) { if (n.era < 2 || !count(s, who, 'port')) return 'ابنِ ميناء أول'; if (!q) return n.ports.length ? 'البحر ما يوصل لها' : 'الميناء ناقص عمال'; if (n.cars.filter(c => c.sea).length >= n.ports.length) return 'كل السفن مسافرة. ابنِ ميناء ثاني'; if (n.cars.some(c => c.to === to)) return 'عندك رحلة رايحة لها'; return n.store[q.good] < q.qty ? `ناقصك ${B.NAMES[q.good]}` : null; }
  if (by.rail) { if (n.era < 4 || !count(s, who, 'rail')) return 'ابنِ محطة قطار أول'; if (n.cars.filter(c => c.rail).length >= n.rails) return n.rails ? 'كل القطارات مسافرة. ابنِ محطة ثانية' : 'محطة القطار ناقصها عمال'; if (n.cars.some(c => c.to === to)) return 'عندك رحلة رايحة لها'; return n.store[q.good] < q.qty ? `ناقصك ${B.NAMES[q.good]}` : null; }
  if (n.era < 2 || !count(s, who, 'khan')) return 'ابنِ محطة قوافل أول';
  if (n.cars.filter(c => !c.sea && !c.rail).length >= n.khans) return n.khans ? 'كل القوافل مسافرة. ابنِ محطة قوافل ثانية' : 'محطة القوافل ناقصها عمال';
  if (n.cars.some(c => c.to === to)) return 'عندك قافلة رايحة لها';
  if (by.lead && !(by.lead in n.crew)) return `وظّف ${B.CREW.who[by.lead].name} أول`;
  if (by.lead && n.cars.some(c => c.lead === by.lead)) return `${B.CREW.who[by.lead].name} ${B.CREW.who[by.lead].she ? 'مسافرة' : 'مسافر'}`;
  if (n.store[q.good] < q.qty) return `ناقصك ${B.NAMES[q.good]}`;
  if (guard && n.gold < B.CAR.guard) return 'الذهب ما يكفي للحراسة';
  return null;
}
function send(s, who, to, guard, sea, by = {}) {
  if (sea || by.rail) guard = false;
  const err = sendWhy(s, who, to, guard, sea, by); if (err) return err;
  const n = s[who], q = trip(s, who, to, sea, by); n.store[q.good] -= q.qty; if (guard) n.gold -= B.CAR.guard;
  n.cars.push({ ...q, guard: !!guard, from: s.t }); n.sent[to] = s.t; if (by.rail) (n.lines ??= {})[to] = 1; return null;
}
function caravans(s, who) {
  const n = s[who];
  for (const c of n.cars) {
    const age = s.t - c.from;
    if (c.sea && age === Math.floor(c.time / 2) && rng(s) < c.risk) { c.robbed = true; c.pay = Math.round(c.pay / 2); c.incense = Math.floor(c.incense / 2); if (who === 'me') say(s, 'العاصفة غرّقت نص حمولة سفينة ' + B.REGION[c.to].name); }
    if (!c.sea && !c.rail && age === Math.floor(c.time / 2) && !c.guard && rng(s) < (c.rob ?? B.CAR.risk * fx(n, 'risk') * (B.REGION[n.region].coast ? 1 : B.INLAND.risk))) { c.robbed = true; c.pay = Math.round(c.pay / 2); c.incense = Math.floor(c.incense / 2); if (who === 'me') { n.upset[c.to] = B.HEIR.UPSET.trips; say(s, `حرامية سرقوا نص قافلة ${B.REGION[c.to].name}، وزعلت لأنها بدون حراسة`); } }
    if (!c.sea && !c.rail && age === Math.floor(c.time / 2) && !B.CREW.who[c.lead]?.calm && rng(s) < B.CREW.sand.chance) { c.late = Math.max(1, Math.round(c.time * B.CREW.sand.stop)); if (who === 'me') say(s, `عاصفة رمل وقّفت قافلة ${B.REGION[c.to].name} ${c.late} ثانية`); }
    if (age < c.time + (c.late || 0)) continue;
    c.done = true; n.gold += c.pay - payBack(s, who, c.pay); n.trade += c.pay; n.stat.cars = (n.stat.cars || 0) + 1; n.stat.carGold = (n.stat.carGold || 0) + c.pay;
    if (c.rail) n.stat.sold[c.good] = (n.stat.sold[c.good] || 0) + c.pay;   // القطار يبيع بالجملة، فينحسب للألقاب
    n.store.incense = Math.min(B.CAP, n.store.incense + c.incense);
    if (who === 'me') say(s, `${c.rail ? 'رجع قطار' : c.sea ? 'رجعت سفينة' : 'رجعت قافلة'} ${B.REGION[c.to].name}: ${c.pay} ذهب و${c.incense} بخور`);
    if (!c.robbed) { const k = c.rail ? 'rail' : c.sea ? 'sea' : 'land'; n.stat[k] = (n.stat[k] || 0) + 1; n.kind[c.to] = (n.kind[c.to] || 0) + 1; }
    if (!c.robbed && c.lead in n.crew) { const l = crewAt(n, c.lead); n.crew[c.lead]++; if (who === 'me' && crewAt(n, c.lead) > l) { const q = B.CREW.who[c.lead]; say(s, `${q.name} ${q.she ? 'صارت' : 'صار'} أقوى: مستوى ${l + 2}`); } }
    if (!c.robbed && !c.extra && !(who === 'me' && mend(s, n, c.to))) trust(s, who, c.to, c.sea ? B.SHIP.trust : c.rail ? B.RAIL.trust : 1);
  }
  n.cars = n.cars.filter(c => !c.done);
}
// أفضل رحلة تقدر عليها، والمدينة اللي عهدها فاضي أغلى
// وش تسوى الرحلة لكل ثانية: ربحها وبخورها ناقص سعر البضاعة، وخطر السرقة والعاصفة والحراسة
function tripWorth(s, who, q, guard) { const n = s[who], C = B.CREW, rob = q.sea ? q.risk : guard ? 0 : q.rob, time = q.time * (q.sea || q.rail || C.who[q.lead]?.calm ? 1 : 1 + C.sand.chance * C.sand.stop), gain = q.pay + q.incense * B.BASE.incense * .5; return (gain * (1 - rob * .5) - q.qty * B.BASE[q.good] * .5 - (guard ? B.CAR.guard : 0)) / time * (s.pacts[q.to] || q.extra ? 1 : (B.PACT_LOVE + (n.trust[q.to] || 0) * .5 + (q.sea || q.rail ? .7 : 0)) * (1 - rob * .5)) * (n.eye === q.to && !s.pacts[q.to] ? 2 : 1); }
function autoSend(s, who) {
  const n = s[who], bold = n.type === 'racer', W = Object.keys(B.CREW.who), hireAt = B.CREW.cost + B.CREW.keep, canHire = n.gold >= hireAt && !saving(s, who), leads = [undefined, ...W.filter(k => k in n.crew ? !n.cars.some(c => c.lead === k) : canHire)];
  const why = (r, sea, by) => { const k = by.lead, fresh = k && !(k in n.crew); if (fresh) n.crew[k] = 0; const e = sendWhy(s, who, r, false, sea, by), q = e ? null : trip(s, who, r, sea, by); if (fresh) delete n.crew[k]; return q && { ...q, fresh }; };
  const look = goods => Object.keys(B.REGION).filter(r => r !== n.region).flatMap(r => [why(r, true, {}), why(r, false, { rail:true }), ...goods.flatMap(good => leads.map(k => why(r, false, { good, lead:k })))]).filter(q => q && !(q.risk > .3 && !bold) && n.store[q.good] - q.qty >= eraKeep(s, who, q.good)).map(q => { const g = !q.sea && !q.rail && !bold && n.gold - (q.fresh ? B.CREW.cost : 0) > 300 && tripWorth(s, who, q, true) > tripWorth(s, who, q, false); return { ...q, g, v:tripWorth(s, who, q, g) }; }).sort((a, b) => b.v - a.v)[0];
  const best = look([undefined]) || (who === 'me' && look(B.CAR.want)); if (!best) return;   // المطلوب أول، واللاعب الآلي بس يرسل غيره بنص السعر: لو أرسلها المنافسين يصير العادي أصعب
  if (best.fresh) hire(s, who, best.lead); send(s, who, best.to, best.g, best.sea, best.sea ? {} : { good:best.good, lead:best.lead, rail:best.rail });
}
function palace(s, who) {
  const n = s[who], cost = palaceCost(n); if (n.era < 2 || n.gold < cost) return false;
  n.gold -= cost; n.palace++; n.room += B.PALACE_ROOM; say(s, who === 'me' ? 'كبرت عاصمتك!' : nameOf(s, who) + (isShe(s[who]) ? ' كبّرت عاصمتها' : ' كبّر عاصمته')); return true;
}

const shopOf = def => def.in && def.out;   // مصنع: ياخذ بضاعة ويطلّع بضاعة
function produce(s, who) {
  const n = s[who], d = distances(s, who), good = B.REGION[n.region].good;
  n.state = {}; n.khans = 0; n.rails = 0; n.ports = []; let lit = 0, shops = 0;                // حالة كل مبنى: workers أو input أو full
  const power = 1 + (B.POWER.craft - 1) * (n.lit || 0);   // نور أمس: الكهرباء تنحسب للثانية الجاية
  let free = n.pop; const meal = n.pop * B.FOOD_PER_POP * fx(n, 'eat'), craft = fx(n, 'craft'), field = fx(n, 'field');
  const eff = (n.hunger ? 0.5 : 1) * (0.75 + n.happy / 200);
  const wells = [...d.keys()].filter(i => s.map[i].b === 'well');
  const pact = t => pactSum(s, who, 'good', 1, (a, v) => a * (v[t] || 1));
  const on = (k, v) => n.fx[k] > s.t ? v : 1;   // أثر الأحداث المؤقتة
  const boost = i => { const def = s.map[i].b; if (def === 'farm') { const w = wells.some(j => Math.abs(i%B.W - j%B.W) <= B.WELL_NEAR && Math.abs(Math.floor(i/B.W) - Math.floor(j/B.W)) <= B.WELL_NEAR); return (w ? 1 + B.WELL_BONUS : 1) * (n.fx.drought > s.t ? (w ? 0.75 : 0.35) : 1) * on('rain', 1.5) * on('silt', 1.5) * on('harvest', 1.5) * on('flood', .4); } if (def === 'pasture') return on('rain', 1.5) * on('spring', 2); return B.BUILD[def].in ? on('master', 1.35) * on('fire', .3) * (def === 'press' ? on('harvest', 1.5) : 1) : 1; };
  const eat = n.store.dates < B.FOOD_KEEP, cells = [...d.entries()].sort((a, b) => eat && (s.map[b[0]].b === 'farm') - (s.map[a[0]].b === 'farm') || (n.first ? (s.map[b[0]].b === n.first) - (s.map[a[0]].b === n.first) : 0) || a[1] - b[1]);   // التمر قليل؟ النخل ياخذ عماله أول، وبعده النوع اللي اختاره اللاعب (first)
  for (const [i, dist] of cells) {
    const def = B.BUILD[s.map[i].b]; if (!def?.workers) continue;
    const k = Math.min(units(s.map[i]), Math.floor(free / def.workers)), big = s.map[i].big; if (!k) { n.state[i] = 'workers'; continue; }   // الكبير ناقصه عمال؟ يشتغل باللي عنده
    if (s.map[i].b === 'power') { free -= def.workers; if (n.store.oil < B.POWER.use) n.state[i] = 'input'; else { n.store.oil -= B.POWER.use; lit += B.POWER.feeds; } continue; }
    if (!def.out) { free -= def.workers; s.map[i].b === 'port' ? n.ports.push(i) : s.map[i].b === 'rail' ? n.rails++ : n.khans++; continue; }
    if (shopOf(def)) shops += k;
    if (s.map[i].b === 'pearl' && rough(s.t)) { n.state[i] = 'sea'; continue; }
    let q = def.rate * k * (big ? B.MERGE.bonus : 1) * (good[s.map[i].b] || 1) * pact(s.map[i].b) * (shopOf(def) ? craft * power : def.on === 'oasis' || def.on === 'grass' ? field : 1) * boost(i) * eff * Math.max(B.MIN_EFF, 1 - B.DIST_LOSS * (dist - 1));
    q = Math.min(q, def.out === 'lore' ? q : B.CAP - n.store[def.out]);
    if (q <= 0.001) { n.state[i] = 'full'; continue; }   // باقي شعرة ويمتلي = مليان
    if (def.in) q = Math.min(q, Math.max(0, n.store[def.in] - (def.in === 'dates' ? Math.min(B.FOOD_KEEP, meal * B.FOOD_KEEP) : 0)) / def.need);   // أكل الناس قبل الورش
    if (q <= 0.001) { n.state[i] = 'input'; continue; }
    free -= def.workers * k; if (k < units(s.map[i])) n.state[i] = 'workers';
    if (def.out === 'pearl' && Math.floor(n.store.pearl + q) > Math.floor(n.store.pearl) && rng(s) < B.DANA.odds) { const v = Math.round(B.DANA.gold * bonus(s, who)); n.gold += v; n.trade += v; n.stat.dana = (n.stat.dana || 0) + 1; n.stat.danaAt = i; if (who === 'me') say(s, `الغواصين لقوا لؤلؤة كبيرة نادرة! +${v} ذهب`); }
    if (def.out === 'lore') n.lore += q; else n.store[def.out] += q; if (def.in) n.store[def.in] = Math.max(0, n.store[def.in] - q * def.need);
  }
  n.lit = lit ? Math.min(1, lit / Math.max(1, shops)) : 0;   // نسبة المصانع اللي وصلتها الكهرباء
  const food = meal;
  const lack = (food - n.store.dates) * B.IMPORT; n.buys = n.era > 2 && lack > 0 && n.gold >= lack ? lack : 0; if (n.buys) { n.gold -= lack; n.store.dates = food; }
  n.hunger = n.store.dates < food; if (n.hunger) n.stat.hunger++; if (Object.values(n.state).includes('workers')) n.stat.idle++;
  n.store.dates = Math.max(0, n.store.dates - food);
  let mood = B.MOOD_BASE + fx(n, 'mood', 0) - (n.hunger ? B.MOOD_HUNGER : 0) + (n.fx.party > s.t ? 20 : 0) + (n.lit ? B.POWER.mood : 0) + Math.min(3, n.palace) * B.PALACE_MOOD;
  for (const [g, v] of Object.entries(B.WANT)) if (n.store[g] >= 1) { mood += v; n.store[g] = Math.max(0, n.store[g] - n.pop * B.WANT_USE); }
  mood = Math.max(0, Math.min(100, mood)); n.happy = Math.max(0, Math.min(100, n.happy + Math.sign(mood - n.happy) * Math.min(B.MOOD_SPEED, Math.abs(mood - n.happy))));
  if (s.t % Math.round(B.GROW_EVERY * fx(n, 'grow')) === 0) { if (n.pop < n.room && n.happy >= B.GROW_MIN) n.pop++; else if (n.happy < B.LEAVE_AT && n.pop > 4) n.pop--; }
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
        return !build(s, who, t, step % B.W, Math.floor(step / B.W)) || s[who].gold < costOf(s[who], t);
      }
      q.push(j);
    }
  }
  return false;
}
const GROW = [['farm',2],['well',1],['loom',1],['kiln',1],['press',1],['pasture',1],['pit',1],['attar',1]];   // العدد بعد ثالث توسعة، ويزيد واحد مع كل توسعة
const ERA2 = [['khan',1],['attar',1],['khan',2],['khan',3]], ERA2_SEA = [['khan',1],['port',1],['attar',1],['pearl',1],['khan',2],['port',2]];
const ERA3 = [['paper',1],['wisdom',1],['glass',1],['paper',2],['glass',2],['glass',3]];
const ERA4 = [['rail',1],['oil',1],['mill',1],['power',1],['pasture',4],['mill',2],['oil',2],['rail',2],['power',2],['oil',3]];
const PLAN = [['farm',2],['pit',1],['pasture',1],['kiln',1],['loom',1],['press',1],['well',1],['farm',3],['pasture',2],['souq',1],['pit',2]];
const jobsOf = (s, who) => { let k = 0; for (const i of own(s, who)) k += (B.BUILD[s.map[i].b]?.workers || 0) * units(s.map[i]); return k; };
function autoBuild(s, who, type = B.TYPE[s[who].type]) {
  const n = s[who], have = t => count(s, who, t), jobs = jobsOf(s, who);
  autoMerge(s, who); n.lost = n.lost.filter(i => !s.map[i].b);          // يرجع الطرق اللي طمرتها العاصفة
  for (const i of n.lost) if (!build(s, who, 'road', i % B.W, Math.floor(i / B.W))) return true;
  if (jobs > n.room) return autoPlace(s, who, 'house');
  if (n.store.dates < B.FARM_LOW && have('farm') && !(n.fx.drought > s.t) && have('farm') < Math.ceil(n.pop / B.FARM_POP) && autoPlace(s, who, 'farm')) return true;   // التمر قرّب يخلص؟ النخل قبل أي شي
  for (const [t, k] of type?.plan || PLAN)
    if (have(t) < k && autoPlace(s, who, t)) return true;
  if (n.era > 1) for (const [t, k] of B.REGION[n.region].coast ? ERA2_SEA : ERA2)
    if (have(t) < k && n.gold > costOf(n, t) && autoPlace(s, who, t)) return true;
  if (n.era > 1 && type?.love && have(type.love[0]) < type.love[1] && n.gold > costOf(n, type.love[0]) * 1.5 && autoPlace(s, who, type.love[0])) return true;   // المبنى اللي يحبه كل واحد
  if (n.era > 2) for (const [t, k] of ERA3) if (have(t) < k && n.gold > costOf(n, t) && autoPlace(s, who, t)) return true;
  if (n.era > 3) for (const [t, k] of ERA4) if (have(t) < k && (n.gold > costOf(n, t) || t === 'rail' && n.freeRail) && autoPlace(s, who, t)) return true;
  // المدينة تكبر مع كل توسعة للعاصمة، عشان المنافس ما يوقف بنص اللعبة
  const k = who !== 'me' && s.t < B.AI_LATE ? 0 : Math.min(B.AI_GROW, n.palace - 2); if (k > 0) for (const [t, m] of GROW) if (have(t) < m + k && n.gold > costOf(n, t) * 2 && autoPlace(s, who, t)) return true;
  return n.room < (type?.homes || B.ERA.pop + 4) + (n.era > 1 ? 16 : 0) + (n.era > 2 ? 24 : 0) + (n.era > 3 ? 30 : 0) + Math.max(0, k) * 12 && autoPlace(s, who, 'house');
}

// الأزمات والفرص: كل وحدة قرار من خيارين، وإذا سكتّ يصير الخيار الثاني
// العاصفة ما تلمس الطرق اللاصقة بالعاصمة، عشان ما تنقطع المدينة كلها
const roadsOf = (s, who) => { const [X, Y] = s[who].capital; return [...own(s, who)].sort((a, b) => a - b).flatMap(i => s.map[i].b === 'road' && Math.abs(i%B.W - X) + Math.abs(Math.floor(i/B.W) - Y) > 1 ? [i] : []); };
const works = (s, who) => count(s, who, 'press') + count(s, who, 'loom') + count(s, who, 'kiln') > 0;
const EVENTS = {
  drought: { name:'جفاف', ok:(s, who) => !B.REGION[s[who].region].wet, text:'المطر انقطع. النخل بينتج الثلث لمدة دقيقة، والقريب من بئر يتحمل أكثر.', yes:'جب موية', no:'نصبر', cost:90, bad:(s, n) => { n.fx.drought = s.t + 60 * fx(n, 'crisis'); } },
  storm:   { name:'عاصفة رملية', text:'الرمل بيغطي بعض طرقك، والمباني اللي عليها بتوقف.', yes:'احمِ الطرق', no:'أصلحها بنفسي', cost:60, ok:(s, who) => roadsOf(s, who).length >= 6, bad:(s, n, who) => { const r = roadsOf(s, who); n.lost = n.lost.filter(i => !s.map[i].b); for (let k = 0; k < Math.ceil(3 * fx(n, 'crisis')) && r.length; k++) { const i = r.splice(Math.floor(rng(s) * r.length), 1)[0]; put(s, i, null); n.lost.push(i); } } },
  locust:  { name:'جراد', text:'الجراد وصل لمخزن التمر، وبياكل ثلثينه.', yes:'اطردوه بالدخان', no:'نخليه', cost:50, ok:(s, who) => s[who].store.dates > 12, bad:(s, n) => { n.store.dates *= 1 - 2 / 3 * fx(n, 'crisis'); } },
  sick:    { name:'مرض', text:'المرض انتشر بين الناس، وبتخسر 4 من السكان.', yes:'خل سارة تعالجهم', no:'يعدّي لحاله', cost:100, ok:(s, who) => s[who].pop >= 12, bad:(s, n) => { n.pop -= Math.round(4 * fx(n, 'crisis')); n.happy -= 10 * fx(n, 'crisis'); } },
  guests:  { name:'ضيوف', text:'قافلة تعبانة تطلب 10 تمر. إكرامهم يرفع رضا الناس.', yes:'أكرمهم', no:'اعتذر لهم', give:['dates', 10], good:(s, n) => { n.happy = Math.min(100, n.happy + 18); }, bad:(s, n) => { n.happy -= 8; } },
  wedding: { name:'عرس كبير', text:'أهل المدينة يبون 6 دبس لعرس. الفرح يرفع الرضا دقيقة ونص.', yes:'على حسابي', no:'ما أقدر', give:['syrup', 6], ok:(s, who) => count(s, who, 'press') > 0, good:(s, n) => { n.fx.party = s.t + 90; }, bad:(s, n) => { n.happy -= 6; } },
  master:  { name:'صانع مشهور', text:'ماجد صانع ماهر، ويعرض يدرّب ورشك: إنتاجها يزيد الثلث لمدة دقيقة ونص.', yes:'وظّفه', no:'مو الحين', cost:120, ok:(s, who) => count(s, who, 'press') + count(s, who, 'loom') + count(s, who, 'kiln') > 0, good:(s, n) => { n.fx.master = s.t + 90; } },
  bargain: { name:'بضاعة رخيصة', text:'ريم عندها 15 صوف و15 طين زيادة، وتبيعها لك بنص السعر.', yes:'اشترِ', no:'ما أحتاج', cost:38, good:(s, n) => { for (const g of ['wool','clay']) n.store[g] = Math.min(B.CAP, n.store[g] + 15); } },
  rain:    { name:'مطر كثير', text:'جاك مطر كثير. جهّز الأرض، وينتج نخلك ومراعيك أكثر بالنص لمدة دقيقة ونص.', yes:'جهّز الأرض', no:'مو الحين', cost:45, ok:(s, who) => count(s, who, 'farm') + count(s, who, 'pasture') > 1, good:(s, n) => { n.fx.rain = s.t + 90; } },
  poet:    { name:'الشاعرة هيا', text:'هيا تبي تمدح مدينتك قدام الناس، ويرتفع رضاهم.', yes:'أكرمها', no:'اعتذر لها', cost:60, good:(s, n) => { n.happy = Math.min(100, n.happy + 15); } },
  movers:  { name:'عوائل جديدة', text:'3 ناس يبون يسكنون عندك. يحتاجون 8 تمر لين يستقرون.', yes:'حياهم الله', no:'ما عندي مكان', give:['dates', 8], ok:(s, who) => s[who].room - s[who].pop >= 3, good:(s, n) => { n.pop += Math.min(3, n.room - n.pop); } },
  race:    { name:'سباق هجن', text:'سباق هجن كبير. إذا جهّزت هجنك زين، ممكن تفوز بجائزة أكبر من اللي دفعته.', yes:'شارك', no:'ما أشارك', cost:60, good:(s, n, who) => { const won = rng(s) < .55, v = Math.round(eventCost(s, EVENTS.race, who) * 2.5); if (won) n.gold += v; else n.happy = Math.min(100, n.happy + 4); return won ? `هجنك فازت! الجائزة ${v} ذهب` : 'ما فازت هجنك، بس الناس انبسطوا'; } },
  thief:   { name:'حرامي', text:'حرامي يدور حول مخزن الذهب، وبياخذ منه شوي.', yes:'حط حراس', no:'ما أهتم', cost:45, ok:(s, who) => s[who].gold > 200, bad:(s, n) => { const v = Math.round(Math.min(600, n.gold * .15) * fx(n, 'crisis')); n.gold -= v; return `الحرامي أخذ ${v} ذهب`; } },
  fire:    { name:'حريق', text:'النار قريبة من مصانعك. إذا وصلتها يقل إنتاجها كثير لمدة 45 ثانية.', yes:'طفّوها', no:'تنطفي لحالها', cost:70, ok:works, bad:(s, n) => { n.fx.fire = s.t + 45 * fx(n, 'crisis'); } },
  rich:    { name:'لولوة تبي عطر', text:'لولوة تبي 3 عطر، وتدفع فيها الضعف.', yes:'بع لها', no:'مو الحين', give:['perfume', 3], ok:(s, who) => count(s, who, 'attar') > 0, good:(s, n) => { const v = 6 * B.BASE.perfume; n.gold += v; n.trade += v; n.stat.sold.perfume = (n.stat.sold.perfume || 0) + v; return `دفع لك ${v} ذهب`; } },
  books:   { name:'كتب قديمة', text:'ناصر عنده كتب قديمة، تزيد علمك 4.', yes:'اشترِها', no:'ما أحتاج', cost:200, ok:(s, who) => s[who].era > 2 && s[who].sci.length < Object.keys(B.SCI).length, good:(s, n) => { n.lore += 4; } },
  stars:   { name:'نجوم دانة', text:'دانة تعرف النجوم، وتدل رحلاتك على أقصر طريق: كل اللي ترسله دقيقتين يرجع أسرع بالثلث.', yes:'خلها تدلهم', no:'مو الحين', cost:250, ok:(s, who) => s[who].era > 2, good:(s, n) => { n.fx.stars = s.t + 120; } },
  bulbs:   { name:'اختراع ناصر', text:'ناصر سوّى آلة جديدة تسرّع المصانع. يبي ذهب عشان يركّبها، ويزيد إنتاجها الثلث لمدة دقيقة ونص.', yes:'ركّبها', no:'مو الحين', cost:700, ok:(s, who) => s[who].era > 3 && works(s, who), good:(s, n) => { n.fx.master = s.t + 90; } },
  // حدث لكل منطقة، ما يجي لغيرها
  spring:  { at:'najd', name:'ربيع نجد', text:'البر أخضر هالسنة. جب رعيان، وينتج مرعاك الضعف لمدة دقيقة ونص.', yes:'جب رعيان', no:'مو الحين', cost:50, ok:(s, who) => count(s, who, 'pasture') > 0, good:(s, n) => { n.fx.spring = s.t + 90; } },
  flood:   { at:'nile', name:'فيضان النيل', text:'النيل ارتفع. مع السد ينتج نخلك أكثر بالنص، وبدونه يغرق ويقل إنتاجه 45 ثانية.', yes:'ابنِ سد', no:'خله', cost:70, ok:(s, who) => count(s, who, 'farm') > 0, good:(s, n) => { n.fx.silt = s.t + 90; }, bad:(s, n) => { n.fx.flood = s.t + 45 * fx(n, 'crisis'); } },
  river:   { at:'iraq', name:'طين النهر', text:'النهر جاب طين كثير. العمال يجمعون لك 20 طين.', yes:'اجمعوه', no:'خلوه', cost:20, good:(s, n) => { n.store.clay = Math.min(B.CAP, n.store.clay + 20); } },
  visit:   { at:'coast', name:'موسم الزوار', text:'زوار كثير وصلوا الحجاز. جهّز لهم سكن، وتبيع أغلى بالربع لمدة دقيقة ونص.', yes:'جهّز لهم', no:'ما أقدر', cost:80, good:(s, n) => { n.fx.visit = s.t + 90; } },
  harvest: { at:'yemen', name:'موسم الحصاد', text:'مزارع الجبل مليانة. عمال زيادة يخلون نخلك ومعاصرك تنتج أكثر بالنص لمدة دقيقة ونص.', yes:'جب عمال', no:'مو الحين', cost:55, ok:(s, who) => count(s, who, 'farm') > 0, good:(s, n) => { n.fx.harvest = s.t + 90; } },
  fair:    { at:'sham', name:'سوق الشام الكبير', text:'تجار من كل مكان. افتح محل، ويرتفع سعر السجاد والفخار.', yes:'افتح محل', no:'مو الحين', cost:60, good:(s, n) => { s.price.sadu = s.price.pottery = B.MAX_PRICE; } },
  lost:    { at:'oman', name:'سفينة ضايعة', text:'سفينة خربانة وصلت ساحلك. إذا صلّحتها، يعطيك بحّارتها 10 من بضاعتهم.', yes:'صلّحها', no:'اعتذر لهم', cost:50, good:(s, n) => { const g = ['sadu','pottery','syrup'][Math.floor(rng(s) * 3)]; n.store[g] = Math.min(B.CAP, n.store[g] + 10); return `البحّارة عطوك 10 ${B.NAMES[g]}`; } },
};
for (const e of Object.values(EVENTS)) if (e.at) { const ok = e.ok; e.ok = (s, who) => s[who].region === e.at && (!ok || ok(s, who)); }
const eventCost = (s, e, who = 'me') => e.cost ? Math.round(e.cost * (e.bad ? fx(s[who], 'crisis') : 1) * (1 + Math.min(2, s.t / 600)) / 5) * 5 : 0;
const canPay = (s, who, id) => { const e = EVENTS[id], n = s[who]; return e.give ? n.store[e.give[0]] >= e.give[1] : n.gold >= eventCost(s, e, who); };
function pickEvent(s, who, not = []) { const all = Object.keys(EVENTS).filter(k => !EVENTS[k].ok || EVENTS[k].ok(s, who)), fresh = all.filter(k => !not.includes(k)), l = (fresh.length ? fresh : all.filter(k => k !== not.at(-1))).flatMap(k => EVENTS[k].at ? [k, k] : [k]); return l[Math.floor(rng(s) * l.length)]; }   // مدينة ما فيها شي؟ يتكرر القديم بدل ما يخلص الكلام
function resolve(s, who, id, yes) {
  const e = EVENTS[id], n = s[who]; let end;
  if (yes === 'debt') { if (who !== 'me' || !canBorrow(s, id)) return false; const c = eventCost(s, e); n.gold += c; n.debt += Math.round(c * B.HEIR.DEBT.fee); }   // المبلغ يدخل ويطلع على طول
  if (yes && !canPay(s, who, id)) return false;
  if (yes) { if (e.give) n.store[e.give[0]] -= e.give[1]; else n.gold -= eventCost(s, e, who); end = e.good?.(s, n, who); } else end = e.bad?.(s, n, who);
  if (who === 'me') { s.event = null; say(s, e.name + ': ' + (yes ? e.yes : e.no)); if (typeof end === 'string') say(s, end); }
  return true;
}
const autoEvent = (s, who, id) => { const e = EVENTS[id]; resolve(s, who, id, canPay(s, who, id) && (e.give ? s[who].store[e.give[0]] > e.give[1] * 1.5 : s[who].gold > eventCost(s, e, who) * (B.TYPE[s[who].type]?.pays ? 1 : 2))); };

// تحركات المنافسين: وحدة كل شوي، حسب الشخصية، والكلام يقول لك وش تسوي. ترجع null إذا ما تنفع الحين
const lift = (s, L, v) => { for (const g of L) s.price[g] = Math.max(s.price[g], v); };
const MOVES = {
  trader:  (s, w, name) => { const g = B.GOODS.filter(g => !['dates','wool','clay'].includes(g) && s.me.stat.sold[g] > 0 && s.price[g] > .75).sort((a, b) => s.me.stat.sold[b] - s.me.stat.sold[a])[0]; if (!g) return null; s.price[g] = Math.max(B.MIN_PRICE, s.price[g] - .4); return `${name} ${did(s, w, 'باع')} ${B.NAMES[g]} كثير ونزل سعره. بع بضاعة ثانية لين يرجع`; },
  builder: (s, w, name) => { s[w].gold += 60; for (let k = 0; k < 2; k++) autoPlace(s, w, 'house'); lift(s, ['clay','pottery'], 1.5); return `${name} ${did(s, w, 'بنى')} بيوت جديدة، فارتفع سعر الطين والفخار. بع اللي عندك`.replace('بنىت', 'بنت'); },
  racer:   (s, w, name) => { if (s[w].era < 2) return null; const r = Object.keys(B.REGION).filter(r => r !== s[w].region && r !== s.me.region && !s.pacts[r])[0]; if (!r) return null; s[w].eye = r; return `${name} ${did(s, w, 'استعجل')} على اتفاق مع ${B.REGION[r].name}. أرسل لها قبله`.replace('قبله', isShe(s[w]) ? 'قبلها' : 'قبله'); },
  careful: (s, w, name) => { const L = ['syrup','sadu','pottery', ...(s.me.era > 1 ? ['perfume'] : [])].filter(g => s.price[g] < 1.4); if (!L.length) return null; const g = L[Math.floor(rng(s) * L.length)]; lift(s, [g], 1.55); return `${name} ${did(s, w, 'خزّن')} ${B.NAMES[g]} وما ${isShe(s[w]) ? 'تبيعه' : 'يبيعه'}، فارتفع سعره. فرصتك تبيع`; },
  kind:    (s, w, name) => { const n = s[w], go = s.me.happy < 50 && s.me.pop > 8 ? 2 : 0; n.happy = Math.min(100, n.happy + 10); s.me.pop -= go; n.pop = Math.min(n.room, n.pop + go); return `${name} ${did(s, w, 'سوّى')} عزيمة كبيرة، `.replace('سوّىت', 'سوّت') + (go ? `و${go} من ناسك راحوا ${isShe(n) ? 'لها' : 'له'}. الرضا عندك قليل` : 'بس ناسك راضين وما راحوا'); },
};
function rivalMove(s) { const L = s.rivals.filter(w => s[w].capital && MOVES[s[w].type] && w !== s.move?.who); while (L.length) { const w = L.splice(Math.floor(rng(s) * L.length), 1)[0], text = MOVES[s[w].type](s, w, nameOf(s, w)); if (text) { s.move = { who:w, text, at:s.t }; say(s, text); return; } } }

// المنافسين: نفس قواعدك وأسعارك، وكل واحد بطبعه
function aiTurn(s, who) {
  const n = s[who], type = B.TYPE[n.type];
  autoBuild(s, who);
  for (const g of B.GOODS) {
    const keep = eraKeep(s, who, g) || (n.rails && B.RAIL.want.includes(g) ? Math.round(B.RAIL.load * (B.REGION[n.region].load || 1)) : g === 'oil' && count(s, who, 'power') ? 6 : 0) || (s.t > B.AI_LATE && n.ports.length && B.CAR.want.includes(g) ? B.SHIP.load : ['dates','wool','clay'].includes(g) ? 12 : 0);
    if (n.store[g] - keep >= 6 && (s.price[g] > type.floor || n.store[g] > 30)) sell(s, who, g, Math.floor(Math.min(10, n.store[g] - keep)));
  }
  advance(s, who); later(s, who);
}
// قرارات عصر القوافل: قافلة، وبعدها العاصمة إذا فاض الذهب
// قرّب من عصر العلوم؟ يحوش له بدل ما يكبّر العاصمة
const saving = (s, who) => s[who].era > 1 && s[who].era < B.ERAS && s[who].palace >= eraOf(s[who]).palace && eraMissing(s, who).length > 0;
function later(s, who) { if (s[who].era < 2) return; autoSend(s, who); if (s[who].era > 2) autoStudy(s, who); if (saving(s, who)) return; if (s[who].gold > palaceCost(s[who]) * 1.25) palace(s, who); }

const holdNeed = s => s.t > 1200 ? B.SHARE_HOLD / 2 : B.SHARE_HOLD;   // بعد 20 دقيقة يكفي نص المدة
const winShare = s => Math.max(field(s)[1], field(s)[0] - Math.max(0, s.t - B.EASE_AFTER) / 60 * B.EASE_PER_MIN);

// بيع تلقائي: لكل بضاعة كم تخلي عندك. ما يلمس بضاعة العصر الجاي، وما يبيع بسعر طايح إلا إذا قرّب المخزن يمتلي
const eraKeep = (s, who, g) => { const n = s[who], E = eraOf(n), book = g === 'paper' && count(s, who, 'wisdom') && n.sci.length < Object.keys(B.SCI).length ? 12 : 0; return !(g in E) || (n.era > 1 && n.palace < E.palace - 1) || eraGoods(s, who).filter(k => k !== g).length >= B.ERA_PICK ? book : Math.max(book, E[g]); };   // والورق لبيت الحكمة
function autoSell(s, who) {
  const n = s[who]; for (const g in n.auto || {}) {
    const extra = Math.floor(n.store[g] - Math.max(n.auto[g], eraKeep(s, who, g)));
    if (extra >= B.AUTO_LOT && (s.price[g] >= B.AUTO_PRICE || n.store[g] > B.CAP - 5)) sell(s, who, g, B.AUTO_LOT);
  }
}

// مهام أول الدولة: وحدة كل مرة، واللي سويتها قبل دورها تنحسب لك وتاخذ هديتها
const RAWS = ['pasture', 'pit'], WORKS = ['press', 'loom', 'kiln'], CRAFTS = ['syrup', 'sadu', 'pottery'];
const STEP = { farm:(s, n) => count(s, 'me', 'farm'), raw:s => RAWS.some(b => count(s, 'me', b)), sell:(s, n) => n.trade > 0, house:s => count(s, 'me', 'house'), work:s => WORKS.some(b => count(s, 'me', b)), craft:(s, n) => CRAFTS.some(g => n.stat.sold[g] > 0), people:(s, n) => n.pop >= B.STEP_POP, second:s => WORKS.filter(b => count(s, 'me', b)).length > 1 };
const stepOf = s => s.me.capital && s.me.era === 1 ? B.STEPS[s.me.step]?.[0] : undefined;
function steps(s) { let q, gift = 0; while ((q = stepOf(s)) && STEP[q](s, s.me)) { gift += B.STEPS[s.me.step][1]; s.me.step++; } if (gift) { for (const w of all(s)) s[w].gold += gift; s.me.stepGift = gift; /* المنافسين ياخذون مثلها، فالصعوبة ما تتغير */ say(s, `خلصت مهمة، وهديتك ${gift} ذهب`); } return gift; }
function tick(s) {
  if (!s.me.capital) return;
  s.t++;
  for (const w of all(s)) { produce(s, w); caravans(s, w); }
  autoSell(s, 'me'); steps(s); renewPacts(s);
  for (const g of B.GOODS) s.price[g] += Math.sign(1 - s.price[g]) * Math.min(B.RECOVER, Math.abs(1 - s.price[g]));
  s.rivals.forEach((r, i) => { if ((s.t + i) % Math.round(B.TYPE[s[r].type].every * B.LEVEL[s.level].slow) === 0) aiTurn(s, r); });
  if (s.t % 75 === 0) {
    const g = B.GOODS[Math.floor(rng(s) * B.OPEN[s.me.era])];
    if (rng(s) < 0.5) { s.price[g] = B.MAX_PRICE; say(s, 'زاد الطلب: سعر ' + B.NAMES[g] + ' ارتفع'); }
    else { s.price[g] = B.MIN_PRICE; say(s, 'كثر البيع: سعر ' + B.NAMES[g] + ' نزل'); }
  }
  if (s.event && s.t >= s.event.until) resolve(s, 'me', s.event.id, false);
  if (s.t >= B.EVENT_FIRST && (s.t - B.EVENT_FIRST) % B.EVENT_EVERY === 0) {
    const id = pickEvent(s, 'me', s.lately ??= []); s.lately = [...s.lately, id].slice(-5);   // آخر خمسة ما تتكرر
    s.event = { id, until: s.t + B.EVENT_TIME };
    for (const r of s.rivals) autoEvent(s, r, pickEvent(s, r));
  }
  if (s.t >= B.MOVE.first && (s.t - B.MOVE.first) % B.MOVE.every === 0) rivalMove(s);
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
    if (s.titles.trade) break;
    const ok = canWin(s, who) && who === top && total > 100 && s[who].trade / total >= winShare(s);
    s.hold[who] = ok ? (s.hold[who] || 0) + 1 : Math.max(0, (s.hold[who] || 0) - B.HOLD_LOSS);
    if (s.hold[who] >= holdNeed(s)) { grant(s, 'trade', who); s.hold = {}; break; }
  }
  award(s); tryOut(s); cupTick(s); for (const w of all(s)) s[w].happy = Math.max(0, Math.min(100, s[w].happy));
}

function ranking(s) { const total = all(s).reduce((a, w) => a + s[w].trade, 0); return all(s).map(who => ({ who, share: total > 1 ? s[who].trade / total : 1 / all(s).length })).sort((a, b) => b.share - a.share); }
// ليش خسرت: أوضح ثلاث أسباب من أرقام الجولة نفسها
function why(s, w = s.titles.trade) {
  const  a = s.me, b = s[w], out = [], min = t => t >= 60 ? Math.round(t / 60) + ' دقيقة' : t + ' ثانية'; if (!w || w === 'me') return out;
  if (a.era > 1 && !canWin(s, 'me')) out.push(`ما كبّرت عاصمتك مرتين ولا صار لك ${B.PACT.win} اتفاقات، وبدون واحد منهم ما تقدر تفوز`);
  if (a.era === 1) out.push(`ما دخلت عصر القوافل، و${nameOf(s, w)} ${did(s, w, 'دخل')}ه في الدقيقة ${Math.ceil(b.stat.eraAt / 60)}`);
  else if (a.stat.eraAt - b.stat.eraAt > 25) out.push(`${nameOf(s, w)} ${did(s, w, 'سبق')}ك للعصر بـ ${min(a.stat.eraAt - b.stat.eraAt)}`);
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
// الطريق يلف حول الواحات والمراعي والطين عشان ما يمسحها، وإذا ما فيه درب ثاني يمر عليها
const roadTo = (s, who, x, y) => pathTo(s, who, x, y, true) || pathTo(s, who, x, y, false);
// لمبنى: لازم آخر خانة قبله طريق أو العاصمة، مو مبنى لاصق فيه
const wayTo = (s, who, x, y) => pathTo(s, who, x, y, true, true) || pathTo(s, who, x, y, false, true) || [roadTo(s, who, x, y)].find(p => p?.length > 1) || null;
function pathTo(s, who, x, y, clean, hub) {
  const goal = y*B.W+x, prev = new Map(), q = [];
  if (s.map[goal].b || blocked(s.map[goal])) return null;
  for (const i of distances(s, who).keys()) if (!hub || ['road','capital'].includes(s.map[i].b)) { prev.set(i, -1); q.push(i); }
  while (q.length) {
    const i = q.shift();
    if (i === goal) { const path = []; for (let k = i; prev.get(k) !== -1; k = prev.get(k)) path.unshift(k); return path; }
    for (const [a, b] of near(i % B.W, Math.floor(i / B.W))) { const j = b*B.W+a; if (prev.has(j) || s.map[j].b || blocked(s.map[j]) || clean && j !== goal && s.map[j].land !== 'sand') continue; prev.set(j, i); q.push(j); }
  }
  return null;
}
// الحفظ: المباني فقط، والأرض ثابتة
const pack = s => JSON.stringify({ ...s, map: s.map.flatMap((c, i) => c.b ? [c.big ? [i, c.b, c.owner, 1] : [i, c.b, c.owner]] : []) });
function unpack(text) { const s = JSON.parse(text.replaceAll('"ai"', '"r1"')), m = makeMap();   // قبل المرحلة 3 كان المنافس واحد اسمه ai
  s.pacts ??= {}; s.rivals ??= ['r1']; s.level ??= 'normal'; for (const [i, b, o, g] of s.map) { m[i].b = b; m[i].owner = o; m[i].big = !!g; } s.map = m;
  for (const w of all(s)) { const n = s[w]; if (w !== 'me') n.type ??= 'trader'; n.stat ??= { hunger:0, idle:0, offers:0, eraAt:0, sold:{} }; if (n.room === undefined) { n.room = B.START_POP + 4 * m.filter(c => c.owner === w && c.b === 'house').length; n.happy = 55; n.fx = {}; n.lost = []; } }   // لعبة محفوظة من المرحلة 1
  for (const g of B.GOODS) { s.price[g] ??= 1; for (const w of all(s)) s[w].store[g] ??= 0; }   // قبل المرحلة 4
  for (const w of all(s)) { const n = s[w]; n.palace ??= 0; n.trust ??= {}; n.crew ??= {}; n.cars ??= []; n.khans ??= 0; n.rails ??= 0; n.lit ??= 0; n.ports ??= []; n.sci ??= []; n.lore ??= 0; n.debt ??= 0; n.upset ??= {}; n.cold ??= {}; n.sent ??= {}; n.heir ??= null; n.kin ??= null; n.kind ??= {}; n.pal ??= {}; n.wed ??= {}; n.feud ??= {}; n.deeds ??= []; n.mate ??= null; n.first ??= null; n.pop = Math.round(n.pop); n.room = Math.round(n.room); for (const g in n.store) n.store[g] = Math.max(0, n.store[g]); n.lost = (n.lost || []).filter(i => m[i].land !== 'sea'); }   // آخر سطر: (والرمل على خانة صارت بحر ينشال) يصلّح كسور السكان والمخزون السالب في الحفظ القديم
  s.firstEra3 ??= null; s.firstEra4 ??= null;
  s.pactEnd ??= {}; for (const r in s.pacts) if (s.pacts[r] === 'me') s.me.sent[r] ??= s.t;   // عهد من قبل التحديث: ما نعرف رحلاته، فما نحسبه مهمل
  s.me.step ??= B.STEPS.length;   // لعبة من قبل المهام: ما نرجّعه للبداية
  const me = s.me, h = me.heir; if (!me.tree) { me.tree = []; if (h?.gen > 2) me.tree.push({ type:me.type, name:B.TYPE[me.type]?.name, she:!!B.TYPE[me.type]?.she, era:1 }); if (h) me.tree.push({ ...h.prev, era:h.gen - 1, woe:h.woe }); }   // قبل شجرة العائلة
  if (me.era > 1 && !me.match && !me.mate) me.match = suitors(s);
  if (!s.titles) { s.titles = {}; if (s.winner) { s.titles.trade = s.winner; s.winner = null; } if (s.firstEra) s.titles.era = s.firstEra; }   // قبل الألقاب كان أول سيد تجارة ينهي اللعبة
  return s; }

const api = { choose, startTrial, trialNow, trialStars, cupRaw, cupNow, cupRank, units, mergeWith, merge, mergeAll, mergeCount, autoMerge, hire, crewAt, tripWorth, offerPay, rivalMove, MOVES, stepOf, steps, eraOf, sciCost, sciWhy, study, autoStudy, saving, fx, costOf, did, B, create, settle, build, canBuild, remove, sell, takeOffer, advance, eraMissing, eraNeed, ranking, why, holdNeed, autoSell, eraKeep, eraGoods, pactsOf, canWin, palaceCost, score, titleNeed, titlesOf, podium, bonus, wants, trip, seaPath, shore, rough, windLeft, send, sendWhy, autoSend, palace, later, all, nameOf, count, jobsOf, distances, tick, autoBuild, winShare, roadTo, wayTo, pack, unpack, EVENTS, eventCost, canPay, resolve, autoEvent, handover, payDebt, canBorrow, trouble, isShe, wed, wedWhy, wedCost, setRole, deed, pactSum, lookOf };
if (typeof module !== 'undefined') module.exports = api; else root.Game = api;
})(this);
