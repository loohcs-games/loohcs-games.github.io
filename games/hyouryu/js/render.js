/* WebGL2 の描画。何を描くかは main.js が毎こま渡す */
(function(){'use strict';
const V=SIM.V,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
function bbCol(T){ // 黒体の色（線形、いちばん明るい成分を1に）。見分けやすいよう、少しだけ濃くする
  const t=T/100;let r,g,b;r=t<=66?255:329.7*Math.pow(t-60,-.1332);g=t<=66?99.47*Math.log(t)-161.12:288.12*Math.pow(t-60,-.0755);b=t>=66?255:t<=19?0:138.52*Math.log(t-10)-305.04;
  const c=[r,g,b].map(x=>Math.pow(clamp(x/255,.0,1),2.2)),m=Math.max(...c);const l=(c[0]+c[1]+c[2])/3/m;return c.map(x=>clamp(l+(x/m-l)*(T<4000?1.22:.9),.012,1.2))}
const bv2T=bv=>4600*(1/(.92*bv+1.7)+1/(.92*bv+.62));
const FACES=[[[0,0,-1],[0,-1,0],[1,0,0]],[[0,0,1],[0,-1,0],[-1,0,0]],[[1,0,0],[0,0,1],[0,1,0]],[[1,0,0],[0,0,-1],[0,-1,0]],[[1,0,0],[0,-1,0],[0,0,1]],[[-1,0,0],[0,-1,0],[0,0,-1]]];
// 惑星の見た目 [型, a, b, c, 大気, 雲, 細かさ, 大気の厚み]
const P=(t,a,b,c,at,cl,f,th)=>({t,a,b,c,at,cl,f,th});
const PL={rock:P(0,[.16,.14,.12],[.30,.26,.22],[.10,.08,.07],[.3,.3,.3],0,2.4,0),venus:P(1,[.62,.48,.26],[.78,.66,.42],[.50,.36,.18],[.9,.75,.4],0,.6,.8),earth:P(2,[.012,.045,.12],[.10,.14,.05],[.3,.3,.3],[.25,.5,1.2],.55,1.6,1),mars:P(0,[.34,.13,.06],[.46,.22,.11],[.16,.07,.04],[.6,.35,.2],0,2.2,.3),
 jup:P(1,[.52,.38,.26],[.72,.62,.50],[.46,.22,.12],[.5,.45,.4],0,1.1,.4),sat:P(1,[.60,.48,.28],[.74,.64,.44],[.50,.38,.22],[.6,.5,.35],0,.8,.4),ura:P(1,[.28,.52,.58],[.36,.60,.64],[.30,.54,.6],[.3,.6,.7],0,.3,.6),nep:P(1,[.05,.14,.46],[.09,.22,.60],[.16,.32,.7],[.2,.4,1.],0,.6,.6),
 ice:P(0,[.46,.52,.58],[.68,.74,.80],[.26,.36,.46],[.4,.6,.8],0,2.8,.25),hot:P(1,[.42,.16,.07],[.66,.30,.12],[.22,.07,.04],[.9,.4,.2],0,1.3,.9),blue:P(1,[.02,.08,.40],[.05,.16,.62],[.30,.42,.72],[.2,.4,1.2],.12,.9,1),
 sea:P(2,[.010,.055,.085],[.04,.06,.05],[.2,.2,.2],[.30,.62,.95],.85,.75,1.1),frost:P(0,[.50,.55,.60],[.74,.78,.82],[.30,.37,.45],[.6,.75,.9],.85,1.6,1),sand:P(0,[.42,.27,.14],[.58,.42,.25],[.22,.13,.08],[.9,.72,.5],.18,1.9,.8),dusk:P(0,[.20,.18,.19],[.34,.29,.27],[.11,.10,.12],[.7,.55,.6],.35,1.7,.9),
 dark:P(2,[.006,.010,.014],[.05,.045,.04],[.1,.1,.1],[.75,.48,.28],.30,1.5,.7),amber:P(0,[.40,.22,.11],[.56,.34,.18],[.24,.12,.08],[1.,.6,.4],.12,1.5,.8),salt:P(0,[.60,.60,.62],[.78,.77,.78],[.42,.45,.52],[.6,.7,.95],.06,1.0,.7),ember:P(0,[.10,.07,.07],[.20,.12,.10],[.05,.04,.05],[1.,.35,.2],.45,2.0,1),
 snow:P(0,[.58,.64,.72],[.78,.82,.88],[.36,.43,.54],[.5,.7,1.1],.40,2.1,.9),mist:P(1,[.62,.56,.44],[.76,.72,.62],[.46,.42,.36],[1.,.85,.6],.75,.7,1.3),rogue:P(0,[.05,.05,.06],[.10,.10,.12],[.03,.03,.04],[.2,.25,.35],0,2.2,.15),gas:P(1,[.44,.30,.24],[.66,.52,.40],[.26,.18,.20],[.7,.55,.5],0,1.2,.6)};
let gl,cv,W=0,HH=0,SC=1,prog={},dbg=null,fb={},vaoE,sky=[],cubeN=1024,tris=0,hdr=true,rw=0,rh=0,lost=false;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
function mk(vs,fs){const p=gl.createProgram(),a=sh(gl.VERTEX_SHADER,vs),b=sh(gl.FRAGMENT_SHADER,fs);gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);return{p,a,b,u:null,ok:null}}
function fin(o,name){if(o.ok!=null)return o.ok;o.ok=gl.getProgramParameter(o.p,gl.LINK_STATUS);if(!o.ok&&!gl.isContextLost())console.error('shader '+name+': '+(gl.getShaderInfoLog(o.a)||'')+(gl.getShaderInfoLog(o.b)||'')+(gl.getProgramInfoLog(o.p)||''));
  o.u={};if(o.ok){const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i),k=a.name.replace('[0]','');o.u[k]=gl.getUniformLocation(o.p,a.name)}}return o.ok}
let cur;function use(n){cur=prog[n];fin(cur,n);gl.useProgram(cur.p);return cur.ok}
const f1=(n,x)=>gl.uniform1f(cur.u[n]||null,x),i1=(n,x)=>gl.uniform1i(cur.u[n]||null,x),v2=(n,x,y)=>gl.uniform2f(cur.u[n]||null,x,y),v3=(n,a)=>gl.uniform3f(cur.u[n]||null,a[0],a[1],a[2]),v4=(n,a,b,c,d)=>gl.uniform4f(cur.u[n]||null,a,b,c,d);
function tex(unit,t,kind){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(kind||gl.TEXTURE_2D,t)}
function rt(w,h){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,hdr?gl.RGBA16F:gl.RGBA8,w,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
function cube(n){const t=gl.createTexture(),lv=Math.floor(Math.log2(n))+1;gl.bindTexture(gl.TEXTURE_CUBE_MAP,t);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,lv,hdr?gl.RGBA16F:gl.RGBA8,n,n);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const f=[];for(let i=0;i<6;i++){const b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,t,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);f.push(b)}return{t,f,n}}

/* 星のデータ */
const ST={n:0,pos:null,dat:null};
function decode(){const bin=atob(STARS.b64),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);const dv=new DataView(u.buffer),n=STARS.n;ST.n=n;ST.pos=new Float32Array(n*3);ST.dat=new Float32Array(n*4);ST.raw=dv;
  for(let i=0;i<n;i++){const o=i*10,x=dv.getInt16(o,true),y=dv.getInt16(o+2,true),z=dv.getInt16(o+4,true),l=Math.hypot(x,y,z),d=Math.pow(2,dv.getUint16(o+6,true)/4096)-1;ST.pos.set([x/l*d,y/l*d,z/l*d],i*3);const c=bbCol(clamp(bv2T(dv.getUint8(o+9)/100-.5),2300,30000));ST.dat.set([c[0],c[1],c[2],dv.getUint8(o+8)/8-12],i*4)}}
function starVao(pos,dat){const v=gl.createVertexArray();gl.bindVertexArray(v);const a=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,a);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,dat,gl.STATIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null);return{v,a,b,n:pos.length/3}}
const FL=1000;let vReal,vFake,extra=null;
function fakeStars(){const n=46000,p=new Float32Array(n*3),d=new Float32Array(n*4),r=SIM.rng(4242);for(let i=0;i<n;i++){p.set([r(),r(),r()],i*3);const u=r();let M=2.5+Math.log10(r()+1e-6)/.48;let T=u<.18?3200+900*r():u<.45?4300+1400*r():u<.78?6000+2500*r():9000+12000*r();if(M<-1)T=r()<.4?3500+500*r():11000+9000*r();const c=bbCol(T);d.set([c[0],c[1],c[2],M],i*4)}return starVao(p,d)}
function setExtra(o){if(extra){gl.deleteVertexArray(extra.v);gl.deleteBuffer(extra.a);gl.deleteBuffer(extra.b);extra=null}if(!o)return;const r=SIM.rng(o.seed||1),n=o.n,p=new Float32Array(n*3),d=new Float32Array(n*4);
  for(let i=0;i<n;i++){const z=r()*2-1,a=r()*6.2832,q=Math.sqrt(1-z*z),u=r();const ra=o.kind==='globular'?o.size*.21*Math.sqrt(Math.max(0,1/Math.pow(1-u*.972,2/3*1.15)-1))*.36:o.size*Math.pow(u,.6);p.set([o.pos[0]+ra*q*Math.cos(a),o.pos[1]+ra*q*Math.sin(a),o.pos[2]+ra*z],i*3);
    let M,T;if(o.kind==='globular'){M=5.4-5.4*Math.pow(r(),4.2);T=M<1?(r()<.82?4000+900*r():9500):5600+1200*r()}else{M=3-8*Math.pow(r(),2.2);T=9000+16000*r()}const c=bbCol(T);d.set([c[0],c[1],c[2],M],i*4)}
  extra=starVao(p,d)}

function init(canvas,q){cv=canvas;gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!(q&&q.keep)});if(!gl)return false;
  hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('KHR_parallel_shader_compile');cubeN=q&&q.cube||1024;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;if(R.onLost)R.onLost()});
  const D=[['sky',SH.fullVS,SH.skyFS],['star',SH.starVS,SH.starFS],['bg',SH.fullVS,SH.bgFS],['sun',SH.bodyVS,SH.starBodyFS],['pl',SH.bodyVS,SH.planetFS],['plane',SH.fullVS,SH.planeFS],['pul',SH.fullVS,SH.pulsarFS],['cube',SH.bodyVS,SH.cubeFS],['blur',SH.fullVS,SH.blurFS],['post',SH.fullVS,SH.postFS]];
  for(const[n,a,b]of D)prog[n]=mk(a,b);
  vaoE=gl.createVertexArray();decode();vReal=starVao(ST.pos,ST.dat);vFake=fakeStars();
  for(let i=0;i<2;i++)sky.push({neb:cube(cubeN),st:cube(cubeN)});return true}
let locked=0;
function resize(scale){const dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(2,Math.round(innerWidth*dpr)),h=Math.max(2,Math.round(innerHeight*dpr));if(scale)SC=scale;
  const a=Math.max(2,Math.round(w*SC)),b=Math.max(2,Math.round(h*SC));if(a===rw&&b===rh)return;cv.width=W=a;cv.height=HH=b;rw=a;rh=b;for(const k in fb){gl.deleteTexture(fb[k].t);gl.deleteFramebuffer(fb[k].f)}fb={};fb.m=rt(a,b);let x=a,y=b;for(let i=0;i<5;i++){x=Math.max(2,x>>1);y=Math.max(2,y>>1);fb['d'+i]=rt(x,y)}for(let i=0;i<4;i++)fb['u'+i]=rt(fb['d'+i].w,fb['d'+i].h)}
const full=()=>{gl.bindVertexArray(vaoE);gl.drawArrays(gl.TRIANGLES,0,3)},quad=()=>{gl.bindVertexArray(vaoE);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};

/* 空を焼く（少しずつ）。job={slot, rec, objs, i} */
function bakeJob(slot,rec,objs){return{slot,rec,objs:objs.slice(0,6),i:0,done:false}}
function bakeStep(j,n){if(j.done||!use('sky')){j.done=true;return true}gl.disable(gl.BLEND);const N=cubeN,T=4,ts=N/T,r=j.rec;
  v3('uPos',r.pos);gl.uniform3fv(cur.u.uPal||null,r.pal.flat());v4('uP',r.neb,r.dens,r.seed,r.milky);f1('uDark',r.dark);f1('uKnown',r.known);f1('uSize',N);i1('uNo',j.objs.length);
  if(j.objs.length){gl.uniform4fv(cur.u.uObj,j.objs.flatMap(o=>[...o.dir,o.size]));gl.uniform4fv(cur.u.uObk,j.objs.flatMap(o=>[o.kind,o.seed,o.br,0]))}
  gl.viewport(0,0,N,N);gl.enable(gl.SCISSOR_TEST);for(let k=0;k<n&&j.i<6*T*T;k++,j.i++){const f=j.i/(T*T)|0,t=j.i%(T*T),F=FACES[f];gl.bindFramebuffer(gl.FRAMEBUFFER,sky[j.slot].neb.f[f]);gl.scissor((t%T)*ts,(t/T|0)*ts,ts,ts);v3('uS',F[0]);v3('uT',F[1]);v3('uM',F[2]);full()}
  gl.disable(gl.SCISSOR_TEST);if(j.i>=6*T*T){tex(7,sky[j.slot].neb.t,gl.TEXTURE_CUBE_MAP);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);j.done=true}return j.done}
function starsDraw(o){ // o:{cam,R,U,F,px,py,pxs,gain,near,out,boost,al}
  use('star');gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);v3('uCam',o.cam);v3('uR',o.R);v3('uU',o.U);v3('uF',o.F);v2('uProj',o.px,o.py);f1('uPx',o.pxs);f1('uRmap',SIM.R_MAP);f1('uNear',o.near||.02);f1('uAl',o.al);f1('uL',0);f1('uGain',o.gain);v3('uBoost',o.boost||[-1,0,0]);
  gl.bindVertexArray(vReal.v);gl.drawArrays(gl.POINTS,0,vReal.n);
  if(extra){gl.bindVertexArray(extra.v);v3('uBoost',[-1,0,0]);f1('uGain',o.gain);gl.drawArrays(gl.POINTS,0,extra.n)}
  if(o.fake>0.01){f1('uL',FL);v3('uBoost',o.cam);v3('uCam',o.cam.map(x=>((x%FL)+FL)%FL));f1('uGain',o.gain);f1('uAl',o.al*o.fake);gl.bindVertexArray(vFake.v);gl.drawArrays(gl.POINTS,0,vFake.n)}
  gl.disable(gl.BLEND)}
function bakeStars(slot,cam,o){const c=sky[slot].st;for(let f=0;f<6;f++){const F=FACES[f];gl.bindFramebuffer(gl.FRAMEBUFFER,c.f[f]);gl.viewport(0,0,c.n,c.n);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);starsDraw({cam,R:F[0],U:F[1],F:F[2],px:1,py:1,pxs:cubeN/1024*.78,gain:.75,al:1,near:.02,fake:o.fake,boost:o.boost})}tex(7,c.t,gl.TEXTURE_CUBE_MAP);gl.generateMipmap(gl.TEXTURE_CUBE_MAP)}

function proj(fov){const a=rw/rh,k=1/Math.tan(fov/2);const py=a<1?k*Math.max(.62,Math.pow(a,.42)):k;return[py/a,py]}
/* 1こま */
function frame(s){if(lost)return;const[px,py]=proj(s.fov||1.0),cam=s.cam,Rv=s.R,U=s.U,F=s.F,vw=w=>[V.dot(w,Rv),V.dot(w,U),V.dot(w,F)];
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb.m.f);gl.viewport(0,0,rw,rh);gl.disable(gl.BLEND);
  const L=s.local;let bh=null;if(L&&L.sc.bh&&L.al>0)bh=L.sc.bh;
  const cubeStars=s.worm>0||bh?1:0,sA=s.starCube||0;
  if(use('bg')){tex(0,sky[s.a].neb.t,gl.TEXTURE_CUBE_MAP);tex(1,sky[s.b].neb.t,gl.TEXTURE_CUBE_MAP);tex(2,sky[s.a].st.t,gl.TEXTURE_CUBE_MAP);tex(3,sky[s.b].st.t,gl.TEXTURE_CUBE_MAP);i1('uA',0);i1('uB',1);i1('uSA',2);i1('uSB',3);
    v2('uRes',rw,rh);v3('uR',Rv);v3('uU',U);v3('uF',F);v2('uProj',px,py);f1('uMix',s.mix||0);f1('uStarA',sA);f1('uStarB',1);f1('uWr',s.worm||0);v3('uWd',s.wormDir||F);f1('uTime',s.t);
    if(bh){const c=V.add(L.off,bh.p||[0,0,0]);v4('uBH',c[0],c[1],c[2],bh.r);v4('uBd',2.6,11,bh.disk||0,L.al);v3('uBn',V.norm(L.n))}else{v4('uBH',0,0,0,0);v4('uBd',0,1,0,0)}full()}
  const dprs=Math.max(.8,rh/ (innerHeight||800));
  if(s.starAl>0.003)starsDraw({cam,R:Rv,U,F,px,py,pxs:dprs*.92,gain:s.gain||1,al:s.starAl,near:s.near||.02,fake:s.fake,boost:s.boost});
  gl.enable(gl.BLEND);
  if(L&&L.al>.002){const n=vw(L.n),sc=L.sc,bs=L.bodies.map(b=>({b,c:vw(V.add(L.off,b.p))})).sort((x,y)=>y.c[2]-x.c[2]);const ls=L.lights.map(l=>({c:vw(V.add(L.off,l.p)),k:l.col})),z=[0,0,0];while(ls.length<2)ls.push({c:[0,0,1],k:z});
    if((sc.d||L.orbits.length)&&use('plane')){gl.blendFunc(gl.ONE,gl.ONE);v2('uRes',rw,rh);v2('uProj',px,py);v3('uC',vw(L.off));v3('uN',n);v3('uCol',sc.d?sc.d.c:z);v3('uLc',ls[0].k.map(x=>Math.min(x,1.2)));v4('uD',sc.d?sc.d.a:0,sc.d?sc.d.b:1,sc.d?sc.d.s:0,sc.d&&sc.d.e||0);const O=new Float32Array(9),SP=new Float32Array(36);L.orbits.slice(0,9).forEach((x,i)=>O[i]=x);bs.slice(0,9).forEach((x,i)=>SP.set([...x.c,x.b.r],i*4));gl.uniform1fv(cur.u.uO,O);gl.uniform4fv(cur.u.uSp,SP);i1('uNb',9);f1('uA',L.al);f1('uLine',s.lines==null?1:s.lines);f1('uTime',s.t);full()}
    for(const{b,c}of bs){const ds=Math.hypot(...c);if(c[2]<-b.r*2)continue;gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      if(b.k==='star'){use('sun');const ex=b.r*(b.hot?22:8.5);v3('uC',c);f1('uExt',ex);v2('uProj',px,py);v3('uCol',bbCol(b.T).map(x=>b.hot?x*1.6:Math.pow(x,b.T<4600?1.55:1.15)));f1('uRad',b.r);f1('uTime',s.t);f1('uSeed',b.r*31.7+1);f1('uBoil',b.boil||0);f1('uHot',b.hot?1:0);f1('uA',L.al);quad()}
      else if(b.k==='pl'){const q=PL[b.pal]||PL.rock;use('pl');const rg=b.ring?2.5:1.28;const e=b.r*rg*(ds>b.r*1.05?ds/Math.sqrt(Math.max(ds*ds-b.r*b.r,.02*ds*ds)):4);v3('uC',c);f1('uExt',e);v2('uProj',px,py);v3('uCa',q.a);v3('uCb',q.b);v3('uCc',q.c);v3('uAt',q.at);v3('uL0',ls[0].c);v3('uL1',ls[1].c);v3('uK0',ls[0].k);v3('uK1',ls[1].k);v3('uAx',V.norm(vw(b.ax||L.n)));v4('uM',q.t,q.cl,q.f,(b.seed||b.r*57.3)%31);v4('uRing',1.35,2.4,b.ring?b.ring*.95:0,q.th);f1('uRad',b.r);f1('uTime',s.t);f1('uA',L.al);quad()}
      else if(b.k==='pulsar'){use('pul');gl.blendFunc(gl.ONE,gl.ONE);v2('uRes',rw,rh);v2('uProj',px,py);v3('uC',c);f1('uTime',s.t);f1('uA',L.al);full()}}}
  const C=s.cube;if(C&&C.al>.002&&use('cube')){gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);tex(0,sky[s.a].neb.t,gl.TEXTURE_CUBE_MAP);tex(1,sky[s.b].neb.t,gl.TEXTURE_CUBE_MAP);tex(2,sky[s.a].st.t,gl.TEXTURE_CUBE_MAP);i1('uA0',0);i1('uB0',1);i1('uSA',2);f1('uMix',s.worm>0?0:s.mix||0);v3('uC',C.p);f1('uExt',C.sz*2.15);v2('uProj',px,py);v3('uR',Rv);v3('uU',U);v3('uF',F);gl.uniformMatrix3fv(cur.u.uRot||null,false,C.rot);f1('uSz',C.sz);f1('uGap',C.gap);f1('uPulse',C.pulse);f1('uTime',s.t);f1('uA',C.al);v3('uLd',V.norm(C.ld));v3('uLc',C.lc);v3('uGlow',[1.,.62,.30]);quad()}
  gl.disable(gl.BLEND);post(s)}
function post(s){use('blur');i1('uTx',0);let src=fb.m;f1('uUp',0);for(let i=0;i<5;i++){const d=fb['d'+i];gl.bindFramebuffer(gl.FRAMEBUFFER,d.f);gl.viewport(0,0,d.w,d.h);tex(0,src.t);v2('uPxl',1/d.w,1/d.h);full();src=d}
  f1('uUp',1);const bl=[];bl[4]=fb.d4;for(let i=3;i>=0;i--){const d=fb['u'+i];gl.bindFramebuffer(gl.FRAMEBUFFER,d.f);gl.viewport(0,0,d.w,d.h);tex(0,fb['d'+i].t);v2('uPxl',1/d.w,1/d.h);full();bl[i]=d}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,rw,rh);use('post');tex(0,fb.m.t);i1('uTx',0);for(let i=0;i<5;i++)tex(1+i,bl[i].t);gl.uniform1iv(cur.u.uBl,[1,2,3,4,5]);v2('uRes',rw,rh);f1('uEx',s.ex==null?1.25:s.ex);f1('uBloom',s.bloom==null?.30:s.bloom);f1('uFade',s.fade||0);v3('uFadeCol',s.fadeCol||[0,0,0]);f1('uSeedT',s.t*.37);f1('uVig',s.vig==null?.75:s.vig);full()}
/* 地上 */
const wp={};
function prepWorld(i){const w=window.WORLDS&&WORLDS[i];if(!w)return;if(!wp[i]){prog['w'+i]=wp[i]=mk(SH.fullVS,`#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes;uniform float uT,uSeed;out vec4 outColor;
${WORLD_COMMON}
${w.frag}
void main(){outColor=vec4(min(max(world((gl_FragCoord.xy-.5*uRes)/uRes.y),0.),60.),1.);}`)}}
function worldReady(i){const e=gl.getExtension('KHR_parallel_shader_compile');return!wp[i]||!e||gl.getProgramParameter(wp[i].p,e.COMPLETION_STATUS_KHR)}
function world(i,s){if(lost)return;prepWorld(i);gl.bindFramebuffer(gl.FRAMEBUFFER,fb.m.f);gl.viewport(0,0,rw,rh);gl.disable(gl.BLEND);if(use('w'+i)){v2('uRes',rw,rh);f1('uT',s.wt);f1('uSeed',s.seed%1000);full()}post(s)}
function warm(){for(const n in prog)fin(prog[n],n);return Object.keys(prog).filter(n=>!prog[n].ok)}
function readAvg(){gl.bindFramebuffer(gl.FRAMEBUFFER,null);const w=rw,h=rh,b=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);let s=0,m=0,hi=0;for(let i=0;i<b.length;i+=16){const v=(b[i]+b[i+1]+b[i+2])/3;s+=v;m=Math.max(m,v);if(v>40)hi++}return{avg:s/(b.length/16),max:m,hi:hi/(b.length/16)}}
const R=window.REN={init,resize,frame,bakeJob,bakeStep,bakeStars,setExtra,proj,world,prepWorld,worldReady,warm,readAvg,ST,bbCol,PL,decode,get gl(){return gl},get size(){return[rw,rh]},get scale(){return SC},get lost(){return lost},get hdr(){return hdr}};
})();
