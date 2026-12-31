// الأرض على كرت الشاشة (WebGL): يابس وبحر وأنهار وطرق وأرض المدن، كل نقطة تنحسب بدقة الشاشة الكاملة.
// ui.js يرسم المباني والناس على لوحة شفافة فوقها. إذا الجهاز ما يدعم WebGL يرجع Ground.ok = false ويرسم ui.js خريطة خفيفة وطرق عادية.
// الصور من look/make: map.jpg اليابس، coast.webp بُعد كل نقطة عن حد الماي، land.webp خصوبة/صخر/كثبان وعمق البحر، ground.webp أربع خامات قريبة.
const Ground = (() => {
  const MW = 3732, MH = 3336, C = 48, W = 77, H = 69, Q = 3, RW = W*C/Q, RH = H*C/Q;   // خريطة الطرق: نقطة لكل 3 بكسل
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 res,cam;uniform float px,t,wave;uniform vec2 cap;uniform float era,cine;
uniform sampler2D map,coast,land,deep,sand,rock,grass,pave,road,noise;
const vec2 M=vec2(${MW}.,${MH}.),R=vec2(${W*C}.,${H*C}.);
// الضجيج محسوب مرة وحدة في صورة (noise)، أخف بكثير من حسابه لكل نقطة
float vn(vec2 p){return texture2D(noise,p/32.).a;}
float fb(vec2 p){return texture2D(noise,p/32.).r;}
// تكبير ناعم بدون مربعات (كاتمل-روم بخمس قراءات)
vec3 smap(vec2 u){vec2 q=u*M-.5,f=fract(q),i=floor(q)+.5;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
 vec2 a=(i-1.)/M,b=(i+w2/w12)/M,c=(i+2.)/M;vec4 r=vec4(texture2D(map,vec2(b.x,a.y)).rgb,1.)*w12.x*w0.y+vec4(texture2D(map,vec2(a.x,b.y)).rgb,1.)*w0.x*w12.y+vec4(texture2D(map,b).rgb,1.)*w12.x*w12.y+vec4(texture2D(map,vec2(c.x,b.y)).rgb,1.)*w3.x*w12.y+vec4(texture2D(map,vec2(b.x,c.y)).rgb,1.)*w12.x*w3.y;return r.rgb/r.a;}
// خامة بمقياسين: الثاني يطلع لما تقرّب، عشان ما تصير مغبّشة
float tx(sampler2D s,vec2 m,float k){float a=texture2D(s,m/k).r-.5,b=texture2D(s,(m.yx*vec2(1.,-1.)+37.)/(k*.41)).r-.5;return a+b*.55*smoothstep(1.,.22,px);}
vec3 lay(vec3 c,float d){return clamp(c*(1.+d),0.,1.);}
void main(){
 vec2 s=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),m=cam+(s-res*.5)*px;vec2 u=m/M;
 float near=smoothstep(2.2,.7,px);                       // التفاصيل تختفي بالتدريج لما تبعد
 vec3 L=texture2D(land,u).rgb;float cs=(texture2D(coast,u).r-.502)*21.25;
 float n1=fb(m*.045),n2=vn(m*.21);float co=cs+(n1-.5)*2.2*near+(n2-.5)*.9*near;
 float aa=max(px*.75,.12);float dryk=smoothstep(-aa,aa,co);
 vec3 col;
 // ---- يابس
 // ---- أرض المدن والطرق: r ترابي، g مرصوف، b أرض مدعوسة حول المباني. الطريق فوق النهر جسر
 vec4 T=texture2D(road,(m+(vec2(vn(m*.13),vn(m*.13+50.))-.5)*3.4*near)/R);float hd=(T.r-.5)*30.+(n2-.5)*1.3*near,hp=(T.g-.5)*30.,over=dryk;   // البُعد عن حافة الطريق بالبكسل، موجب داخله
 float br=smoothstep(-.6,.8,max(hd,hp)),shd=smoothstep(-5.5,-.5,max(hd,hp))*(1.-br);dryk=max(dryk,br);
 vec3 g=vec3(0.);if(dryk>0.){
 g=smap(u);
 float dS=tx(sand,m,150.),dR=tx(rock,m,128.),dG=tx(grass,m,92.);
 float fert=smoothstep(.12,.55,L.r+(n1-.5)*.28*near),rk=smoothstep(.16,.62,L.g+(n1-.5)*.3)*(1.-fert);
 float lum=dot(g,vec3(.3,.55,.15));
 float rp=smoothstep(.36,.66,fb(m*.013+20.));                // تموّج الرمل بقع، مو في كل مكان
 float d=mix(mix(dS*(.16+rp*.24+L.b*.5),dR*.62,rk),dG*.95,fert)*near;
 g=lay(g,d);g=mix(g,g*vec3(1.05,1.,.93),clamp(d*2.,0.,1.)*.5);
 g*=1.+(fb(m*.011+4.)-.5)*.16;                              // تبقّع واسع يكسر التكرار
 float wear=smoothstep(.18,.85,T.b+(n1-.5)*.42);
 vec3 earth=mix(vec3(.86,.70,.49),vec3(.76,.58,.39),n1)*(1.+tx(rock,m,90.)*.22*near);earth*=.86+.3*lum;
 g=mix(g,earth,wear*.72);
 float e1=max(px,.5);
 if(T.r>.02){float in1=smoothstep(-1.6,1.2,hd);float tr=exp(-pow((hd-3.4)/.95,2.));   // أثر الجمال والعجلات
  vec3 rc=mix(vec3(.97,.85,.64),vec3(.91,.76,.54),n1)*(1.+tx(rock,m+60.,60.)*.20*near);rc*=1.-tr*.20;rc=mix(rc*.90,rc,smoothstep(.4,2.6,hd));
  float rim=exp(-pow((hd+.6)/1.3,2.));float st=smoothstep(.56,.64,vn(m*.55))*rim*near;
  g=mix(g,g*vec3(.58,.52,.48),smoothstep(-4.8,-.2,hd)*(1.-in1)*.80);g=mix(g,rc,in1*.97);g=mix(g,mix(vec3(.55,.43,.31),vec3(.76,.64,.48),n2)*(1.+dR*.8),st*.9);}
 if(T.g>.02){float in2=smoothstep(-e1*.6,e1*.6,hp);
  float dP=tx(pave,m,74.);vec3 pc=mix(vec3(.80,.73,.61),vec3(.70,.62,.50),fb(m*.05+9.))*(1.+dP*.95*near);
  vec3 kb=vec3(.88,.82,.70)*(1.+(vn(m*.33)-.5)*.22+dR*.3*near);float kerb=smoothstep(2.3-e1,2.3,hp)*-1.+1.;
  float jt=smoothstep(.80,.97,abs(fract((m.x+m.y)*.115)*2.-1.))*near;kb*=1.-jt*.38;
  vec2 q=vec2(1.6);float sh=clamp((texture2D(road,(m-q)/R).g-.5)*30.+1.2,0.,3.)/3.;                    // ظل الرصيف على الرمل من جهة الشمس
  g=mix(g,g*vec3(.60,.55,.52),sh*(1.-in2)*.85);
  pc=mix(pc,pc*.80,smoothstep(4.2,2.3,hp)*.6);g=mix(g,mix(pc,kb,kerb),in2);}
 // ---- ساحل: رمل مبلول، وظل خفيف
 float wetk=smoothstep(3.4,.2,co);g=mix(g,g*vec3(.70,.66,.60),wetk*.62*(1.-br));
 if(over<1.){float ed=smoothstep(2.4,.6,max(hd,hp));g=mix(g,mix(vec3(.60,.47,.33),vec3(.74,.61,.44),step(.5,fract((m.x+m.y)*.16)))*(1.+dR*.5*near),ed*br*(1.-over));}   // حافة الجسر
 }
 col=g;
 // ---- ماي
 if(dryk<1.){
  float dp=texture2D(deep,u).r,dd=clamp(-co/9.,0.,1.);
  float w1=tx(sand,vec2(m.x*.9+t*3.1,m.y*1.7-t*1.7)+n1*14.,120.),w2=texture2D(rock,(m*vec2(1.,1.9)+vec2(-t*2.3,t*1.9))/210.).r-.5;
  vec3 wc=mix(vec3(.36,.66,.62),vec3(.13,.45,.52),smoothstep(0.,.75,dd));wc=mix(wc,vec3(.045,.235,.36),smoothstep(.04,.95,dp));wc=mix(wc,vec3(.17,.43,.44),L.r*.55);
  float rip=(w1*.6+w2*.5);wc*=1.+rip*(.30+.10*near);
  float sp=pow(clamp(w1+w2+.33,0.,1.),7.)*2.6;wc+=vec3(1.,.95,.82)*sp*.32*smoothstep(3.,.6,px);
  float sea=1.-smoothstep(.10,.5,L.r);                         // الموج على البحر بس، مو الأنهار
  float ph=fract(co*.16+t*.10+n1*.6),fm=smoothstep(.80,.97,ph)*smoothstep(-13.,-1.,co)*smoothstep(.2,-.8,co);fm*=.45+.75*n2;
  wc=mix(wc,vec3(.95,.97,.92),clamp(fm*.62*sea,0.,1.));wc=mix(wc,vec3(.94,.96,.90),smoothstep(-1.3,-.1,co)*.55*(.4+.6*n2)*mix(.4,1.,sea));
  wc*=1.-shd*.5;col=mix(wc,g,dryk);}
 // ---- العصور: الممالك مغبّر ودافي، والقوافل صافي. الموجة تكشف العصر الجديد
 float far=smoothstep(wave-30.,wave+30.,distance(m,cap)),dust=era==1.?1.:0.,lush=era>2.5?1.:0.;if(cine>.5&&era<3.5){if(era>2.5)lush=1.-far;else dust=far;}
 if(lush>0.){                                                 // العلوم: خضرة حول العاصمة، ورمل أفتح، وألوان أغنى
  float v=smoothstep(.34,.60,fb(m*.030+7.)+(n2-.5)*.22*near)*smoothstep(330.,70.,distance(m,cap)+(n1-.5)*70.)*smoothstep(1.,7.,co)*(1.-br)*lush;
  vec3 gr=mix(vec3(.46,.60,.25),vec3(.36,.52,.20),n1)*(1.+tx(grass,m,70.)*1.1*near)*(1.-shd*.3);col=mix(col,gr,v*.82);
  float y0=dot(col,vec3(.35,.5,.15));col=mix(col,mix(vec3(y0),col,1.14)*vec3(1.015,1.02,1.03)+vec3(.012,.014,.02),lush);
  float lit=smoothstep(3.2,6.,hp)*T.g;col=mix(col,vec3(.93,.88,.78)*(1.+tx(pave,m,74.)*.7*near),lit*lush*.75);}   // طرق رخام
 if(T.a>.02&&T.g>.02){float hs=smoothstep(2.0,3.6,hp)*T.a;vec3 as=vec3(.255,.262,.285)*(1.+tx(rock,m,48.)*.5*near);col=mix(col,as,hs*.94);}   // عصر القطارات: زفت غامق بين رصيفين
 float gy=dot(col,vec3(.35,.5,.15));col=mix(col,mix(vec3(gy),col,.72)*vec3(1.05,.99,.90)+vec3(.035,.022,.0),dust*.75);
 // ---- ظل غيوم يمشي
 float cl=smoothstep(.50,.78,fb(m*.0021+vec2(t*.0042,t*.0018)));col*=1.-cl*.17*vec3(1.,.9,.72);
 col=mix(col,col*col*(3.-2.*col),.22);                        // تباين خفيف
 gl_FragColor=vec4(col,1.);
}`;
  let gl, U = {}, cv, field, key = '', texR, own = 0, last = '', rest = 0;
  const G0 = { ok:false, frames:0 };
  const pot = (im, y, n) => { const o = document.createElement('canvas'); o.width = o.height = n; o.getContext('2d').drawImage(im, 0, y, n, n, 0, 0, n, n); return o; };
  const part = (im, y, w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(im, 0, y, w, h, 0, 0, w, h); return o; };
  function tex(unit, name, src, o = {}) {
    const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); const f = o.gray ? gl.LUMINANCE : gl.RGB;
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, src);
    const v2 = gl instanceof (window.WebGL2RenderingContext || Object), mip = o.wrap || (o.mip && v2);
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, o.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(own, name), unit); return x;
  }
  // canvas اللوحة، pics: { map, coast, land, ground } صور محمّلة
  G0.start = (canvas, pics) => {
    try {
      cv = canvas; const opt = { alpha:false, antialias:false, depth:false, stencil:false, powerPreference:'high-performance' }; gl = cv.getContext('webgl2', opt) || cv.getContext('webgl', opt); if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) return false; gl.getError(); key = last = '';
      const pr = own = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, src); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); }
      gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      for (const n of ['res','cam','px','t','wave','cap','era','cine']) U[n] = gl.getUniformLocation(pr, n);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const q = pics.land, w = q.width, h = q.height/2; tex(0, 'map', pics.map, { mip:1 }); tex(1, 'coast', pics.coast, { gray:1, mip:1 }); tex(2, 'land', part(q, 0, w, h)); tex(3, 'deep', part(q, h, w, h), { gray:1 });
      ['sand','rock','grass','pave'].forEach((n, i) => tex(4+i, n, pot(pics.ground, i*512, 512), { gray:1, wrap:1 }));
      const N = 256, na = new Uint8Array(N*N*4), rnd = Array.from({ length:4 }, (_, k) => { let h = 77 + k*991; return Float32Array.from({ length:16384 }, () => (h = Math.imul(h ^ h >>> 15, 2246822519) + 1013904223 | 0, (h >>> 8)/16777216)); });
      const val = (r, L, x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x-i, v = y-j; u = u*u*(3-2*u); v = v*v*(3-2*v); const q = (a, b) => r[(b % L)*L + a % L]; return (q(i, j)*(1-u) + q(i+1, j)*u)*(1-v) + (q(i, j+1)*(1-u) + q(i+1, j+1)*u)*v; };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x/8, b = y/8, i = (y*N+x)*4, f = val(rnd[0], 32, a, b)*.55 + val(rnd[1], 64, a*2, b*2)*.3 + val(rnd[2], 128, a*4, b*4)*.15; na[i] = na[i+1] = na[i+2] = f*255; na[i+3] = val(rnd[3], 32, a, b)*255; }
      tex(9, 'noise', null); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, na); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.REPEAT);
      field = new Uint8Array(RW*RH*4); texR = tex(8, 'road', null); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, RW, RH, 0, gl.RGBA, gl.UNSIGNED_BYTE, field);
      if (gl.getError()) throw Error('webgl'); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G0.ok = false; });
      return G0.ok = true;
    } catch (e) { console.warn('Ground:', e.message); return G0.ok = false; }
  };
  // الطرق وأرض المدن من حالة اللعبة. cells: [{x, y, kind:'road'|'bld'|'cap'|'farm', paved, dirs:[[dx,dy,length]]}]
  const seg = (px, py, x, y) => { const L = x*x + y*y || 1, u = Math.max(0, Math.min(1, (px*x + py*y)/L)); return Math.hypot(px - x*u, py - y*u); };
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a-b), 0)/k; return Math.min(a, b) - h*h*k*.25; };
  G0.roads = (cells, k) => {
    if (!G0.ok || k === key) return; key = k; field.fill(0);
    for (const c of cells) {
      const X = (c.x+.5)*C, Y = (c.y+.5)*C, r = c.kind === 'cap' ? 104 : c.kind === 'road' ? 44 : 46, x0 = Math.max(0, Math.floor((X-r)/Q)), x1 = Math.min(RW-1, Math.ceil((X+r)/Q)), y0 = Math.max(0, Math.floor((Y-r)/Q)), y1 = Math.min(RH-1, Math.ceil((Y+r)/Q));
      if (c.kind !== 'road') { const rx = c.kind === 'cap' ? 92 : 38, ry = c.kind === 'cap' ? 62 : 27, oy = c.kind === 'cap' ? 6 : 4, a = c.kind === 'farm' ? .35 : 1; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d = Math.hypot(((x+.5)*Q-X)/rx, ((y+.5)*Q-Y-oy)/ry), v = Math.max(0, Math.min(1, (1.12-d)/.62))*a*255, i = (y*RW+x)*4+2; if (v > field[i]) field[i] = v; } continue; }
      // نصف عرض الطريق 6.2، والقيمة .5 على الحافة بالضبط
      const rich = c.rich ? 255 : 0, hw = c.paved ? 6.6 : 6.0, ch = c.paved ? 1 : 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const a = (x+.5)*Q - X, b = (y+.5)*Q - Y; let d = c.dirs.length ? 99 : Math.hypot(a, b); for (const [dx, dy, l] of c.dirs) d = smin(d, seg(a, b, dx*C*l, dy*C*l), 5);
        const v = Math.max(0, Math.min(255, (.5 + (hw - d)/30)*255)), i = (y*RW+x)*4; if (v > field[i+ch]) field[i+ch] = v; if (rich && v > 90) field[i+3] = 255; const w = Math.max(0, Math.min(1, (17-d)/11))*150; if (w > field[i+2]) field[i+2] = w; }
    }
    gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, texR); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RW, RH, gl.RGBA, gl.UNSIGNED_BYTE, field);
  };
  G0.size = (w, h) => { if (cv && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } };
  // cx, cy بالخريطة، k = بكسل شاشة لكل بكسل خريطة
  G0.draw = o => { const now = [o.cx, o.cy, o.k, cv.width, key, o.wave].join(); if (now === last && ++rest % 3) return; last = now;   // الكاميرا واقفة: الموج يكفيه ثلث الإطارات
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.cam, o.cx, o.cy); gl.uniform1f(U.px, 1/o.k); gl.uniform1f(U.t, o.t % 3600); gl.uniform1f(U.era, o.era); gl.uniform1f(U.cine, o.cine ? 1 : 0); gl.uniform1f(U.wave, o.wave || 0); gl.uniform2f(U.cap, ...(o.cap || [0, 0])); gl.drawArrays(gl.TRIANGLES, 0, 3); G0.frames++; };
  return G0;
})();
