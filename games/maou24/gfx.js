// 描画の土台：描画先、光のにじみ、奥行きのぼけ、粒、ドット絵の板、その場で描く模様
(function () {
'use strict';
const T = THREE, G = window.GFX = {};
const q = new URLSearchParams(location.search);
const RGB = h => new T.Color(h).convertSRGBToLinear(); G.RGB = RGB;
G.init = function (canvas) {
  const ren = G.ren = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.outputEncoding = T.LinearEncoding; ren.autoClear = true;
  const opt = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat };
  const MS = ren.capabilities.isWebGL2 && T.WebGLMultisampleRenderTarget;
  G.rt = MS ? new T.WebGLMultisampleRenderTarget(4, 4, opt) : new T.WebGLRenderTarget(4, 4, opt); if (MS) G.rt.samples = 4;
  const o2 = Object.assign({}, opt, { depthBuffer: false });
  G.b1 = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, o2)); G.b2 = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, o2)); G.b3 = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, o2));
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (fs, u) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  G.mBlur = mat(`varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float th;
    vec3 g(vec2 p){vec3 c=min(texture2D(t,p).rgb,vec3(24.));float l=max(c.r,max(c.g,c.b));return th>0.?c*smoothstep(th,th+.9,l):c;}
    void main(){vec3 c=g(v)*.227;c+=(g(v+d*1.385)+g(v-d*1.385))*.316;c+=(g(v+d*3.231)+g(v-d*3.231))*.0703;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, d: { value: new T.Vector2() }, th: { value: 0 } });
  G.mOut = mat(`varying vec2 v;uniform sampler2D t,soft,g1,g2;uniform vec4 flash;uniform vec3 tint;uniform float focus,range,bloom,ab,sat,vig,time,fade;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 c=v-.5;vec3 s;
      if(ab>.0005){s=vec3(texture2D(t,v+c*ab).r,texture2D(t,v).g,texture2D(t,v-c*ab).b);}else s=texture2D(t,v).rgb;
      float k=smoothstep(range,range+.36,abs(v.y-focus));s=mix(s,texture2D(soft,v).rgb,k*.8);
      s+=(texture2D(g1,v).rgb*.65+texture2D(g2,v).rgb*.8)*bloom;s*=tint;
      float l=dot(s,vec3(.2126,.7152,.0722));s=max(mix(vec3(l),s,sat),0.);s*=1.-vig*dot(c,c)*1.7;
      s=pow(aces(s*.86),vec3(1./2.2));s=mix(s,flash.rgb,flash.a);s*=fade;
      s+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(s,1.);}`,
    { t: { value: null }, soft: { value: null }, g1: { value: null }, g2: { value: null }, flash: { value: new T.Vector4(1, 1, 1, 0) }, tint: { value: new T.Vector3(1, 1, 1) }, focus: { value: .48 }, range: { value: .2 }, bloom: { value: .8 }, ab: { value: 0 }, sat: { value: 1.08 }, vig: { value: .7 }, time: { value: 0 }, fade: { value: 1 } });
  G.fs = new T.Mesh(new T.PlaneGeometry(2, 2), G.mOut); G.fs.frustumCulled = false; G.fsS = new T.Scene(); G.fsS.add(G.fs); G.fsC = new T.Camera(); G.u = G.mOut.uniforms;
};
G.size = function (w, h) {
  const dpr = Math.min(devicePixelRatio || 1, G.low ? 1 : 1.5); G.ren.setPixelRatio(dpr); G.ren.setSize(w, h, false); const W = Math.floor(w * dpr), H = Math.floor(h * dpr); G.w = w; G.h = h;
  G.rt.setSize(W, H); for (const [b, k] of [[G.b1, 3], [G.b2, 4], [G.b3, 12]]) for (const t of b) t.setSize(Math.max(2, W / k | 0), Math.max(2, H / k | 0));
};
function pass(src, dst, dx, dy, th) { const u = G.mBlur.uniforms; u.t.value = src.texture; u.d.value.set(dx / dst.width, dy / dst.height); u.th.value = th || 0; G.fs.material = G.mBlur; G.ren.setRenderTarget(dst); G.ren.render(G.fsS, G.fsC); }
G.render = function (scene, cam) {
  const r = G.ren; r.setRenderTarget(G.rt); r.clear(); r.render(scene, cam);
  pass(G.rt, G.b1[1], 1, 0); pass(G.b1[1], G.b1[0], 0, 1); pass(G.b1[0], G.b1[1], 1.6, 0); pass(G.b1[1], G.b1[0], 0, 1.6);
  pass(G.rt, G.b2[1], 1, 0, 1.0); pass(G.b2[1], G.b2[0], 0, 1); pass(G.b2[0], G.b3[1], 1, 0); pass(G.b3[1], G.b3[0], 0, 1); pass(G.b3[0], G.b3[1], 2, 0); pass(G.b3[1], G.b3[0], 0, 2);
  const u = G.u; u.t.value = G.rt.texture; u.soft.value = G.b1[0].texture; u.g1.value = G.b2[0].texture; u.g2.value = G.b3[0].texture;
  G.fs.material = G.mOut; r.setRenderTarget(null); r.render(G.fsS, G.fsC);
};
// ---- その場で描く模様 ----
G.canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
G.tex = (w, h, f, rep) => { const t = new T.CanvasTexture(G.canvas(w, h, f)); t.encoding = T.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); } t.anisotropy = 4; return t; };
G.glow = G.tex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
G.stone = (a, b, n, seed) => G.tex(256, 256, (c) => { const r = CORE.rng(seed); c.fillStyle = a; c.fillRect(0, 0, 256, 256); const s = 256 / n; for (let y = 0; y < n; y++) for (let x = -1; x < n; x++) { const o = y % 2 ? s / 2 : 0, v = r(); c.fillStyle = v < .5 ? `rgba(255,255,255,${v * .16})` : `rgba(0,0,0,${(v - .5) * .3})`; c.fillRect(x * s + o, y * s, s, s); c.strokeStyle = b; c.lineWidth = 3; c.strokeRect(x * s + o, y * s, s, s); c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x * s + o + 3, y * s + s - 4); c.lineTo(x * s + o + 3, y * s + 3); c.lineTo(x * s + o + s - 4, y * s + 3); c.stroke(); } for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.1)'; const k = 1 + r() * 4; c.fillRect(r() * 256, r() * 256, k, k); } }, 1);
// ---- ドット絵の板 ----
const texes = {};
G.load = () => Promise.all(Object.keys(ART).map(k => new Promise(ok => { const im = new Image(); im.onload = () => { const t = new T.Texture(im); t.magFilter = T.NearestFilter; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.encoding = T.sRGBEncoding; t.needsUpdate = true; texes[k] = t; ok(); }; im.src = ART[k].img; })));
class Spr {
  // h は世界での高さ。こまごとの画素数の比で幅が決まる
  constructor(sheet, name, unit, o = {}) {
    this.sheet = ART[sheet]; this.unit = unit; const tx = texes[sheet];
    this.geo = new T.PlaneGeometry(1, 1); this.geo.translate(0, .5, 0);
    this.mat = new T.MeshBasicMaterial({ map: tx, alphaTest: .5, side: T.DoubleSide, fog: o.fog !== false });
    this.m = new T.Mesh(this.geo, this.mat); this.m.castShadow = o.shadow !== false; this.m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tx, alphaTest: .5, side: T.DoubleSide });
    this.flip = 1; this.sx = this.sy = 1; this.base = o.base || 1; this.set(name);
  }
  set(name) { if (name === this.name) return; this.name = name; const f = this.sheet.f[name], W = this.sheet.w, H = this.sheet.h, u = this.geo.attributes.uv, e = .02; const x0 = (f[0] + e) / W, x1 = (f[0] + f[2] - e) / W, y0 = 1 - (f[1] + f[3] - e) / H, y1 = 1 - (f[1] + e) / H; u.setXY(0, x0, y1); u.setXY(1, x1, y1); u.setXY(2, x0, y0); u.setXY(3, x1, y0); u.needsUpdate = true; this.pw = f[2]; this.ph = f[3]; this.ax = f[4]; }
  put(x, y, z) { const w = this.pw * this.unit * this.sx, off = (this.pw / 2 - this.ax) * this.unit * this.sx * this.flip; this.m.scale.set(w * this.flip, this.ph * this.unit * this.sy, 1); this.m.position.set(x + off, y, z); }
  tone(r, g, b) { this.mat.color.setRGB(r * this.base, g * this.base, b * this.base); }
  free() { this.geo.dispose(); this.mat.dispose(); this.m.customDepthMaterial.dispose(); if (this.m.parent) this.m.parent.remove(this.m); }
}
G.Spr = Spr;
// ---- 粒。1回の描画でまとめて出す ----
const vsP = `attribute vec4 a;attribute vec4 c;attribute float k;varying vec4 vc;varying float vk;varying float vr;uniform float px;void main(){vc=c;vk=k;vr=a.w;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(a.x*px/-p.z,0.,220.);}`;
const fsP = `varying vec4 vc;varying float vk;varying float vr;void main(){vec2 p=gl_PointCoord-.5;float s=sin(vr),o=cos(vr);p=mat2(o,-s,s,o)*p;float a;
 if(vk<.5){float d=length(p)*2.;a=pow(max(0.,1.-d),1.8);}
 else if(vk<1.5){p.y*=1.9+sin(vr*1.7)*.8;a=1.-smoothstep(.38,.46,length(p+vec2(0.,p.x*p.x)));}
 else if(vk<2.5){float d=min(abs(p.x),abs(p.y));a=max(0.,1.-length(p)*2.)*(.025/(d+.02))*.9;}
 else {a=step(max(abs(p.x),abs(p.y)),.32);}
 if(a<.02)discard;gl_FragColor=vec4(vc.rgb,vc.a*min(a,1.));}`;
class Parts {
  constructor(scene, n, add) {
    this.n = n; this.p = []; const g = this.g = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['a', 4], ['c', 4], ['k', 1]]) { const b = new T.BufferAttribute(new Float32Array(n * s), s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); }
    this.m = new T.Points(g, new T.ShaderMaterial({ vertexShader: vsP, fragmentShader: fsP, uniforms: { px: { value: 800 } }, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); this.m.frustumCulled = false; this.m.renderOrder = add ? 6 : 5; scene.add(this.m);
  }
  // k：0 光、1 花びら・葉、2 きらめき、3 四角
  add(o) { if (this.p.length >= this.n) this.p.shift(); o.t = 0; o.vx = o.vx || 0; o.vy = o.vy || 0; o.vz = o.vz || 0; o.g = o.g || 0; o.dr = o.dr || 0; o.sp = o.sp || 0; o.rot = o.rot || 0; o.a = o.a === undefined ? 1 : o.a; this.p.push(o); return o; }
  step(dt) {
    const P = this.p, pos = this.g.attributes.position.array, A = this.g.attributes.a.array, Cc = this.g.attributes.c.array, K = this.g.attributes.k.array; let j = 0;
    for (let i = 0; i < P.length; i++) { const o = P[i]; o.t += dt; if (o.t >= o.life) continue; P[j] = o; const e = Math.exp(-o.dr * dt); o.vx *= e; o.vy = o.vy * e - o.g * dt; o.vz *= e; o.x += o.vx * dt + (o.sw ? Math.sin(o.t * 2.4 + o.rot) * o.sw * dt : 0); o.y += o.vy * dt; o.z += o.vz * dt; o.rot += o.sp * dt; const q = o.t / o.life, f = Math.min(1, q * (o.fi || 12)) * Math.min(1, (1 - q) * (o.fo || 2.2));
      pos[j * 3] = o.x; pos[j * 3 + 1] = o.y; pos[j * 3 + 2] = o.z; A[j * 4] = o.s * (1 + (o.gr || 0) * q); A[j * 4 + 3] = o.rot; Cc[j * 4] = o.r; Cc[j * 4 + 1] = o.gg; Cc[j * 4 + 2] = o.b; Cc[j * 4 + 3] = o.a * f; K[j] = o.k || 0; j++; }
    P.length = j; this.g.setDrawRange(0, j); for (const k of ['position', 'a', 'c', 'k']) this.g.attributes[k].needsUpdate = true;
  }
}
G.Parts = Parts;
G.col = (hex, m = 1) => { const c = RGB(hex); return { r: c.r * m, gg: c.g * m, b: c.b * m }; };
G.low = q.has('low');
})();
