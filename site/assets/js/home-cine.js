/* GILDMIND home: the cinematic stage.
   Six painted scenes, each with a depth map. One full-screen WebGL pass draws the current scene with depth parallax (mouse +
   slow dolly), and while you scroll between chapters it rushes the camera forward and dissolves into the next scene through
   blocks with a short chromatic split. Gold dust, a moving aurora shimmer in the sky, grain and a vignette sit on top.
   Without WebGL (or with reduced motion) the scenes simply swap as backgrounds. */
(() => {
  'use strict';
  const D = document, W = window;
  const $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
  const CFG = W.GILDMIND || {};
  const REDUCE = W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 6;
  // literal paths so build.py stamps each with ?v=<hash> (scene 1 then matches the <link rel=preload> in index.html: one download, not two)
  const SC = [['/assets/img/scene-01.webp?v=5814779408', '/assets/img/scene-01-d.webp?v=d4fc7f482b'], ['/assets/img/scene-02.webp?v=1487114e35', '/assets/img/scene-02-d.webp?v=1eccc69972'], ['/assets/img/scene-03.webp?v=3d45a2a780', '/assets/img/scene-03-d.webp?v=333c1960c9'],
    ['/assets/img/scene-04.webp?v=34146285a3', '/assets/img/scene-04-d.webp?v=15e900ae29'], ['/assets/img/scene-05.webp?v=d2223042ab', '/assets/img/scene-05-d.webp?v=ed436b6b03'], ['/assets/img/scene-06.webp?v=a5888fd870', '/assets/img/scene-06-d.webp?v=ec063bd765']].map(([img, dep]) => ({ img, dep }));
  const FOC = [[0.64, 0.46], [0.4, 0.4], [0.42, 0.46], [0.4, 0.5], [0.41, 0.42], [0.5, 0.42]];
  const ZB = [1.03, 1.12, 1.1, 1.12, 1.1, 1.06];   // base zoom per scene (room to pan the subject to the right of the text)   // focal points (portrait crops + dolly target)
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const body = D.body, cine = $('[data-cine]'), chs = $$('.ch'), side = $$('[data-side] button');
  const bar = $('[data-progress]'), canvas = $('[data-gl]'), fb = $('[data-fallback]');

  /* ---------- loader ---------- */
  const imgs = [];
  function load() {
    const dots = $('[data-loader-dots]'), pct = $('[data-loader-pct]'), txt = $('[data-loader-t]');
    for (let i = 0; i < 13; i++) dots.appendChild(D.createElement('i'));
    const list = SC.flatMap((s) => [s.img, s.dep]);
    let done = 0; const t0 = performance.now();
    const step = () => {
      const p = Math.round((done / list.length) * 100); pct.textContent = p + '%';
      $$('i', dots).forEach((d, k) => d.classList.toggle('on', k < Math.round((done / list.length) * 13)));
    };
    return Promise.all(list.map((u, k) => new Promise((res) => {
      const im = new Image(); im.decoding = 'async';
      im.onload = im.onerror = () => { done++; step(); res(); };
      im.src = u; imgs[k] = im;
    }))).then(() => new Promise((res) => {
      txt.textContent = '100% loaded · ready to explore';
      setTimeout(res, Math.max(350, 900 - (performance.now() - t0)));
    }));
  }

  /* ---------- scroll → chapter ---------- */
  let total = 1;
  const measure = () => { total = Math.max(1, cine.offsetHeight - innerHeight); };
  const f = () => clamp(-cine.getBoundingClientRect().top / total, 0, 1) * N;   // 0..6
  function chapterTop(k) { return cine.offsetTop + (k / N) * total + 2; }
  function go(y) { if (W.lenis) W.lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: REDUCE ? 'auto' : 'smooth' }); }
  side.forEach((b) => b.addEventListener('click', () => go(chapterTop(+b.dataset.go))));
  $('[data-next]').addEventListener('click', () => {
    const k = Math.floor(f() + 0.4) + 1;
    if (k < N) go(chapterTop(k)); else go($('#assay').getBoundingClientRect().top + scrollY - 80);
  });

  /* chapter text: one shown at a time, in when settled, out while the camera moves */
  let shown = -1;
  const GLYPH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·';
  function scramble(el) {
    if (!el || REDUCE) return;
    const final = el.dataset.final || (el.dataset.final = el.textContent);
    const t0 = performance.now(), dur = 520;
    const tick = () => {
      const k = clamp((performance.now() - t0) / dur, 0, 1), n = Math.floor(final.length * k);
      el.textContent = final.slice(0, n) + [...final.slice(n)].map((c) => (c === ' ' ? ' ' : GLYPH[(Math.random() * GLYPH.length) | 0])).join('');
      if (k < 1) requestAnimationFrame(tick); else el.textContent = final;
    };
    tick();
  }
  function show(k) {
    if (k === shown) return;
    const old = chs[shown];
    if (old) { old.classList.add('is-out'); old.classList.remove('is-in'); const o = old; setTimeout(() => { if (shown !== +o.dataset.ch) o.classList.remove('is-on', 'is-out'); }, 460); }
    shown = k;
    const el = chs[k]; if (!el) return;
    el.classList.remove('is-out'); el.classList.add('is-on');
    requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('is-in'); scramble($('[data-scramble]', el)); }));
  }

  let lastI = -1, past = false;
  function onScroll() {
    const v = f(), i = Math.min(N - 1, Math.floor(v)), p = v - i;
    const want = p < 0.56 || i === N - 1 ? i : -1;
    if (ready) show(want);
    const nav = want >= 0 ? want : p > 0.8 ? Math.min(N - 1, i + 1) : i;
    if (nav !== lastI) { side.forEach((b, k) => b.classList.toggle('is-on', k === nav)); lastI = nav; }
    if (bar) bar.style.transform = `scaleX(${(v / N).toFixed(4)})`;
    const isPast = cine.getBoundingClientRect().bottom < innerHeight * 0.55;
    if (isPast !== past) { past = isPast; body.classList.toggle('is-past', past); }
    st.i = i; st.p = p; st.v = v; st.moved = performance.now();
    if (!gl) fallback(i, p);
  }

  /* ---------- WebGL stage ---------- */
  const st = { i: 0, p: 0, v: 0, mx: 0, my: 0, tx: 0, ty: 0, moved: 0 };
  let gl = null, prog = null, U = {}, tex = [], ready = false, dpr = 1, raf = 0, frame = 0;
  const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D uA,uDA,uB,uDB;
uniform vec2 uRes,uFA,uFB,uM;
uniform float uT,uZA,uZB,uPA,uPB,uTime,uImg,uBlk;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec2 cover(vec2 uv,vec2 foc,float z){float sr=uRes.x/uRes.y;vec2 s=sr>uImg?vec2(1.,uImg/sr):vec2(sr/uImg,1.);s/=z;vec2 o=clamp(foc-s*.5,vec2(0.),1.-s);return o+uv*s;}
vec3 scene(sampler2D T,sampler2D Dp,vec2 uv,vec2 foc,float z,float push,float k){
  vec2 b=cover(uv,foc,z);float d=texture2D(Dp,b).r;
  vec2 par=uM*.011+vec2(sin(uTime*.13),cos(uTime*.11))*.0035;
  vec2 q=b-par*d-(b-foc)*push*d*d;
  vec2 o=vec2(k,0.);
  return vec3(texture2D(T,clamp(q+o,.001,.999)).r,texture2D(T,clamp(q,.001,.999)).g,texture2D(T,clamp(q-o,.001,.999)).b);
}
float depthAt(sampler2D Dp,vec2 uv,vec2 foc,float z){return texture2D(Dp,cover(uv,foc,z)).r;}
vec3 dust(vec2 uv){
  vec3 a=vec3(0.);float asp=uRes.x/uRes.y;
  for(int l=0;l<3;l++){
    float fl=float(l),sc=14.+fl*11.;
    vec2 p=uv*vec2(sc*asp,sc);p.y-=uTime*(.06+.05*fl);p.x+=sin(uTime*.17+fl*2.)*.5+uM.x*(.3+fl*.25);
    vec2 c=floor(p),g=fract(p)-.5;float h=h21(c+fl*17.);
    if(h>.9){vec2 o=vec2(h21(c+3.1),h21(c+7.7))-.5;float dd=length(g-o*.6);float tw=.55+.45*sin(uTime*(1.2+h*2.)+h*40.);
      a+=vec3(1.,.8,.38)*smoothstep(.06+.03*fl,0.,dd)*tw*(.35+fl*.3);}
  }
  return a;
}
void main(){
  vec2 uv=vUv;float t=uT;float s=sin(t*3.14159);
  float row=floor(uv.y*46.);float gl=step(.82,h21(vec2(row,floor(uTime*14.))))*s*.018;
  vec2 u2=uv+vec2(gl*(h21(vec2(row,3.))-.5)*2.,0.);
  float k=.0006+.0042*s;
  vec3 A=scene(uA,uDA,u2,uFA,uZA,uPA,k);
  vec3 col=A;float dA=depthAt(uDA,uv,uFA,uZA);
  if(t>0.){
    vec3 B=scene(uB,uDB,u2,uFB,uZB,uPB,k);
    vec2 cell=floor(uv*uRes/uBlk);float r=h21(cell)*.82+.18*(1.-uv.y);
    float tt=t*1.1;float m=smoothstep(r-.035,r+.035,tt);
    col=mix(A,B,m);dA=mix(dA,depthAt(uDB,uv,uFB,uZB),m);
    float edge=1.-smoothstep(0.,.07,abs(tt-r));
    col=mix(col,vec3(.008,.025,.022),edge*.92*step(.001,t)*step(t,.999));
    col+=vec3(.25,1.,.45)*edge*.05;
  }
  float sky=(1.-smoothstep(.06,.32,dA))*smoothstep(.38,.8,uv.y);
  float n=vn(vec2(uv.x*2.6+uTime*.045,uv.y*1.4-uTime*.018))*.65+vn(vec2(uv.x*6.+uTime*.09,uv.y*3.))*.35;
  col+=col*sky*(n-.42)*.9*vec3(.75,1.15,.8);
  col+=dust(uv)*(.55+.45*(1.-dA));
  float asp=uRes.x/uRes.y;float vg=smoothstep(1.15,.32,length((uv-vec2(.55,.5))*vec2(asp*.62,1.)));
  col*=mix(.6,1.,vg);
  col=pow(col,vec3(1.04));
  col+=(h21(uv*uRes+fract(uTime*7.)*91.)-.5)*.032;
  gl_FragColor=vec4(col,1.);
}`;
  function initGL() {
    if (REDUCE) return false;
    try { gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    if (!gl) return false;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    try {
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { console.warn('stage shader', e); gl = null; return false; }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['uA', 'uDA', 'uB', 'uDB', 'uRes', 'uFA', 'uFB', 'uM', 'uT', 'uZA', 'uZB', 'uPA', 'uPB', 'uTime', 'uImg', 'uBlk'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform1i(U.uA, 0); gl.uniform1i(U.uDA, 1); gl.uniform1i(U.uB, 2); gl.uniform1i(U.uDB, 3);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    tex = imgs.map((im) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); } catch (e) { /* image failed: leaves black */ }
      return t;
    });
    const im0 = imgs[0]; gl.uniform1f(U.uImg, im0 && im0.naturalWidth ? im0.naturalWidth / im0.naturalHeight : 1920 / 1088);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); gl = null; body.classList.remove('has-gl'); fallback(st.i, st.p); }, { once: true });
    body.classList.add('has-gl');
    return true;
  }
  let qScale = 1, slow = 0, lastT = 0;   // adaptive quality: a slow GPU gets a smaller canvas (the art is soft anyway)
  function size() {
    const small = innerWidth < 720, weak = (navigator.hardwareConcurrency || 4) <= 4;
    dpr = Math.min(W.devicePixelRatio || 1, small ? 1.5 : weak ? 1 : 1.35) * qScale;
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    if (gl) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform1f(U.uBlk, (small ? 34 : 58) * dpr); }
    measure();
  }
  const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  function draw(now) {
    raf = requestAnimationFrame(draw);
    if (!gl || D.hidden) return;
    const idle = now - st.moved > 2500; frame++;
    if (past && frame % 4) return;            // behind the sections: a slow, cheap frame rate
    if (idle && frame % 2) return;            // nothing moving: half rate
    if (lastT && !past && !idle) { const dt = now - lastT; slow = dt > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && qScale > 0.55) { qScale *= 0.8; slow = 0; size(); } }
    lastT = now;
    st.mx += (st.tx - st.mx) * 0.06; st.my += (st.ty - st.my) * 0.06;
    const i = st.i, p = st.p, nxt = Math.min(N - 1, i + 1);
    const t = i < N - 1 ? sstep(0.6, 0.97, p) : 0;
    const settle = sstep(0, 0.6, p);
    bind(0, tex[i * 2]); bind(1, tex[i * 2 + 1]); bind(2, tex[nxt * 2]); bind(3, tex[nxt * 2 + 1]);
    gl.uniform2f(U.uFA, FOC[i][0], 1 - FOC[i][1]); gl.uniform2f(U.uFB, FOC[nxt][0], 1 - FOC[nxt][1]);
    gl.uniform2f(U.uM, st.mx, st.my);
    gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uZA, ZB[i] + 0.05 * settle + 0.34 * t * t); gl.uniform1f(U.uPA, 0.05 * settle + 0.6 * t * t);
    gl.uniform1f(U.uZB, ZB[nxt] + 0.2 * (1 - t) * (1 - t)); gl.uniform1f(U.uPB, 0.32 * (1 - t) * (1 - t));
    gl.uniform1f(U.uTime, now / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  let fbI = -1;
  function fallback(i, p) {
    const k = p > 0.8 && i < N - 1 ? i + 1 : i; if (k === fbI) return; fbI = k;
    fb.style.backgroundImage = `url(${SC[k].img})`; fb.style.setProperty('--fx', FOC[k][0] * 100 + '%');
  }

  addEventListener('pointermove', (e) => { st.tx = (e.clientX / innerWidth) * 2 - 1; st.ty = (e.clientY / innerHeight) * 2 - 1; st.moved = performance.now(); }, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { size(); onScroll(); });

  /* ---------- live data: block, CA dots, radar ---------- */
  $$('[data-dots]').forEach((d) => { for (let k = 0; k < 14; k++) { const i = D.createElement('i'); i.style.setProperty('--i', k); d.appendChild(i); } });
  const RPC = (CFG.rpc && CFG.rpc.length ? CFG.rpc : ['https://robinhood-rpc.publicnode.com', 'https://robinhood.drpc.org']);
  async function rpc(method, params = []) {
    for (const u of RPC) {
      try {
        const r = await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
        const j = await r.json(); if (j && j.result) return j.result;
      } catch (e) { /* next */ }
    }
    return null;
  }
  async function block() {
    if (!D.hidden && (st.v < 1.2 || !ready)) {
      const b = await rpc('eth_blockNumber');
      if (b) $$('[data-block]').forEach((el) => { el.textContent = '#' + parseInt(b, 16).toLocaleString('en-US'); });
    }
    setTimeout(block, 6000);
  }

  const money = (v) => (v == null || !isFinite(v) ? '–' : '$' + (v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : v.toFixed(0)));
  const age = (s) => { if (!s) return '–'; const d = Math.max(0, Date.now() / 1000 - s); return d < 60 ? Math.floor(d) + 's' : d < 3600 ? Math.floor(d / 60) + 'm' : d < 86400 ? Math.floor(d / 3600) + 'h' : Math.floor(d / 86400) + 'd'; };
  // coin art: ipfs via the gateway, https only (http = mixed content, blocked by CSP), never gmgn.ai (CORP same-origin)
  const art = (u) => (!u ? '' : u.startsWith('ipfs://') ? 'https://dbk-vercel.vercel.app/api/ipfs/content/' + u.slice(7).replace(/^ipfs\//, '') : /^https:\/\/[^\s"'<>]+$/i.test(u) && !/^https:\/\/([a-z0-9-]+\.)?gmgn\.ai\//i.test(u) ? u : '');
  const norm = (c) => ({
    ca: c.ca || c.address || '', sym: (c.symbol || '?').toUpperCase(), name: c.name || '', art: art(c.art || c.artwork || c.image || ''),
    at: c.createdAt || 0, prog: c.graduated || c.stage === 'migrated' || c.stage === 'graduated' || c.graduatedAt ? 1 : c.progress != null ? c.progress : c.raisedEth != null && c.thresholdEth ? c.raisedEth / c.thresholdEth : 0,
    mc: c.marketCapUsd, vol: c.volumeUsd, trades: c.trades != null ? c.trades : c.tradeCount,
    raised: c.raisedEth != null ? c.raisedEth : c.raisedQuote, th: c.thresholdEth != null ? c.thresholdEth : c.thresholdQuote,
    q: (c.quote && c.quote.symbol) || c.quoteSymbol || 'ETH',
  });
  let launches = [], pick = '';
  async function radar() {
    try {
      const r = await fetch('/api/pons/radar', { cache: 'no-store' });
      if (r.ok) { const d = await r.json(); const items = (d.items || d.launches || []).map(norm).filter((c) => /^0x[0-9a-fA-F]{40}$/.test(c.ca)); if (items.length) launches = items; }
    } catch (e) { /* keep the last list */ }
    paintRadar();
    setTimeout(radar, 30000);
  }
  function paintRadar() {
    const mini = $('[data-mini-radar]');
    if (mini) mini.innerHTML = launches.length ? launches.slice(0, 5).map((c) => `<div class="g-row"><a href="/app#xray/${c.ca}">$${esc(c.sym)}<small>${Math.round(c.prog * 100)}%</small></a><b>${age(c.at)} ago</b></div>`).join('') : '<div class="g-row">Reading Pons<b>…</b></div>';
    const list = $('[data-rx-list]'); if (!list) return;
    if (!launches.length) { list.innerHTML = '<li class="rx__empty">Pons is not answering right now. The full radar is at /radar.</li>'; return; }
    if (!launches.some((c) => c.ca === pick)) pick = launches[0].ca;
    list.innerHTML = launches.slice(0, 8).map((c) => `<li><button type="button" data-ca-pick="${c.ca}" class="${c.ca === pick ? 'is-on' : ''}">${c.art ? `<img src="${esc(c.art)}" alt="" loading="lazy">` : '<i class="rx__ph"></i>'}<span><b>$${esc(c.sym)}</b><small>${esc(c.name.slice(0, 28))}</small></span><span class="rx__r">${money(c.mc)}<small>${age(c.at)} ago</small></span></button></li>`).join('');
    $('[data-rx-age]').textContent = 'newest ' + age(launches[0].at) + ' ago';
    card();
  }
  function card() {
    const c = launches.find((x) => x.ca === pick); if (!c) return;
    const set = (k, v) => { const el = $(`[data-rx-${k}]`); if (el) el.textContent = v; };
    set('sym', '$' + c.sym); set('name', c.name || '$' + c.sym); set('ca', c.ca);
    const p = clamp(c.prog * 100, 0, 100); set('pct', p >= 100 ? 'Graduated' : p.toFixed(p < 1 ? 2 : 1) + '%');
    $('[data-rx-bar]').style.width = Math.max(p, 0.6) + '%';
    set('th', c.th ? `${(c.raised || 0).toFixed(3)} of ${(+c.th).toLocaleString('en-US', { maximumFractionDigits: 3 })} ${c.q} raised on the curve` : '');
    set('mc', money(c.mc)); set('vol', money(c.vol)); set('tr', c.trades != null ? (+c.trades).toLocaleString('en-US') : '–'); set('age2', age(c.at) + ' ago');
    const a = $('[data-rx-art]'); if (c.art) { a.src = c.art; a.hidden = false; a.onerror = () => { a.hidden = true; }; } else a.hidden = true;
    $('[data-rx-go]').href = '/app#xray/' + c.ca;
  }
  D.addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && t.closest('.rx__ol')) { const i = D.createElement('i'); i.className = 'rx__ph'; t.replaceWith(i); } }, true);   // no inline handlers (CSP)
  D.addEventListener('click', (e) => { const b = e.target.closest('[data-ca-pick]'); if (!b) return; pick = b.dataset.caPick; $$('[data-ca-pick]').forEach((x) => x.classList.toggle('is-on', x === b)); card(); });

  /* evidence meter + keys */
  function evidence() {
    const li = $$('[data-ev] li'), m = $('[data-ev-meter]'), k = $('[data-ev-keys]'); if (!m) return;
    if (CFG.links && CFG.links.github) { const g = $('[data-gh]'); if (g) { g.dataset.s = 'ok'; const b = $('[data-gh-badge]'); b.className = 'g-badge g-badge--ok'; b.textContent = '✓ Verified'; } }
    m.innerHTML = li.map((l) => `<i class="${l.dataset.s}"></i>`).join('');
    const n = (s) => li.filter((l) => l.dataset.s === s).length;
    k.innerHTML = `<span><b>✓ ${n('ok')}</b>verified</span><span><b>● ${n('live')}</b>live</span><span><b>◌ ${n('soon')}</b>at launch / soon</span><span><b>✕ ${n('never')}</b>never</span>`;
  }

  /* section reveals */
  function reveals() {
    const els = $$('.hs__head, .rx, .ev__meter, .ev li, .ti__s, .ti__card, .faq__list details, .end__txt, .end__art');
    els.forEach((el) => el.setAttribute('data-rv', ''));
    if (REDUCE || !('IntersectionObserver' in W)) { els.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el, k) => { el.style.transitionDelay = (k % 4) * 60 + 'ms'; io.observe(el); });
  }

  /* ---------- start ---------- */
  measure(); onScroll(); evidence(); reveals(); block(); radar();
  load().then(() => {
    if (initGL()) { size(); raf = requestAnimationFrame(draw); } else { measure(); fallback(st.i, st.p); }
    ready = true; body.classList.remove('is-loading'); $('[data-loader]').classList.add('is-done');
    onScroll(); show(shown < 0 ? Math.max(0, chs.findIndex((c, k) => k === Math.min(N - 1, Math.floor(f())))) : shown);
    setTimeout(() => { const l = $('[data-loader]'); if (l) l.remove(); }, 900);
  });
  D.addEventListener('visibilitychange', () => { if (!D.hidden) st.moved = performance.now(); });
})();
