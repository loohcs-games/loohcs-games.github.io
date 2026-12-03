'use strict';
// =====================================================================
//  ひだまり坂 くるま (cars) — works in さんぽ and バトル (incl. online)
//  depends on globals from index.html (scene, P, solids, gh, groundAt …)
// =====================================================================
(()=>{
const C=CARS;
const $=id=>document.getElementById(id);
const COLS=['#e2553a','#2fa7b8','#f0b72f','#f6efe0','#5a9e6f','#7a4bd6','#ff8fb0','#5aa9e6','#e88a55','#46c2b0'];
const SPAWNS=[[0,-36,0],[2,30,Math.PI],[-28,-66,1.2],[22,-60,-0.4],[-6,66,0.3],[40,96,2.2],[-34,122,1.0],[85,-5,0.6],[-92,-22,2.0],[100,40,-1.2],[60,130,-0.8],[-70,140,0.4]];
const HALF_L=2.0, HALF_W=0.95, R=1.45;

// ---------------------------------------------------------- UI
const st=document.createElement('style'); st.textContent=`
#carPrompt{position:fixed;left:50%;top:70%;transform:translateX(-50%);color:#fff;font-weight:bold;background:rgba(28,30,40,.6);padding:6px 14px;border-radius:8px;display:none;pointer-events:none;white-space:nowrap}
#carSpeed{position:fixed;right:200px;bottom:22px;color:#fff;font-weight:bold;font-size:26px;text-shadow:0 2px 6px rgba(0,0,0,.5);display:none;pointer-events:none}
#carSpeed small{font-size:13px;opacity:.85}
#tCar{right:200px;bottom:170px;width:62px;height:62px;font-size:12px;display:none;background:rgba(47,167,184,.55)}
.isTouch #carSpeed{right:auto;left:160px;bottom:40px;font-size:20px}`;
document.head.appendChild(st);
const ui=document.createElement('div'); ui.innerHTML=`<div id="carPrompt"></div><div id="carSpeed"></div><div class="tbtn" id="tCar">乗る</div>`;
document.body.appendChild(ui);

// ---------------------------------------------------------- model
const mc={}; const mm=c=>mc[c]||(mc[c]=new THREE.MeshToonMaterial({color:c,gradientMap:grad}));
const wheelGeo=new THREE.CylinderGeometry(0.38,0.38,0.32,14); wheelGeo.rotateZ(Math.PI/2);
const hubGeo=new THREE.CylinderGeometry(0.18,0.18,0.34,8); hubGeo.rotateZ(Math.PI/2);
function makeCar(col){
  const g=new THREE.Group(), body=new THREE.Group(); g.add(body);
  const add=(geo,c,x,y,z,par=body)=>{ const m=new THREE.Mesh(geo,mm(c)); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; par.add(m); return m; };
  add(new THREE.BoxGeometry(1.9,0.55,3.8),col,0,0.62,0);
  add(new THREE.BoxGeometry(1.92,0.12,3.82),'#f6efe0',0,0.82,0);
  add(new THREE.BoxGeometry(1.62,0.44,1.75),'#34505c',0,1.12,-0.3);
  add(new THREE.BoxGeometry(1.5,0.5,1.6),col,0,1.1,-0.3).scale.set(1,1,1);
  add(new THREE.BoxGeometry(1.7,0.13,1.85),col,0,1.4,-0.3);
  add(new THREE.BoxGeometry(1.64,0.36,0.08),'#34505c',0,1.12,0.6);
  add(new THREE.BoxGeometry(2.0,0.24,0.22),'#e8e2d6',0,0.48,1.95);
  add(new THREE.BoxGeometry(2.0,0.24,0.22),'#e8e2d6',0,0.48,-1.95);
  for(const s of [-1,1]){ add(new THREE.BoxGeometry(0.34,0.18,0.06),'#fff6c0',s*0.62,0.7,1.92); add(new THREE.BoxGeometry(0.3,0.16,0.06),'#d9263a',s*0.65,0.7,-1.92); }
  const wheels=[], fronts=[];
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    const piv=new THREE.Group(); piv.position.set(sx*0.95,0.38,sz*1.25); body.add(piv);
    const w=new THREE.Group(); piv.add(w); add(wheelGeo,'#2b2b33',0,0,0,w); add(hubGeo,'#d8d2c4',0,0,0,w);
    wheels.push(w); if(sz>0) fronts.push(piv);
  }
  return {g,body,wheels,fronts};
}

// ---------------------------------------------------------- spawn
function freeSpot(x,z){
  for(let r=0;r<30;r+=1.5) for(let a=0;a<6.28;a+=0.5){
    const px=x+Math.cos(a)*r, pz=z+Math.sin(a)*r, h=gh(px,pz);
    if(h<SEA+0.6) continue;
    if(Math.abs(gh(px+2,pz)-h)>1.1||Math.abs(gh(px,pz+2)-h)>1.1) continue;
    if(solids.some(o=>!o.car&&px>o.minX-2.4&&px<o.maxX+2.4&&pz>o.minZ-2.4&&pz<o.maxZ+2.4)) continue;
    if(treeCol.some(t=>Math.hypot(t.x-px,t.z-pz)<2.6)) continue;
    if(C.list.some(c=>Math.hypot(c.x-px,c.z-pz)<5)) continue;
    return [px,pz];
    if(r===0) break;
  }
  return [x,z];
}
SPAWNS.forEach(([x,z,h],i)=>{
  const [px,pz]=freeSpot(x,z), m=makeCar(COLS[i%COLS.length]); scene.add(m.g);
  const c={id:i,x:px,z:pz,y:gh(px,pz),h,v:0,vy:0,air:false,steer:0,pitch:0,roll:0,driver:null,m,spawn:[px,pz,h],hitCd:{},pending:false};
  c.solid={minX:0,maxX:0,minZ:0,maxZ:0,base:0,wallTop:0,roof:null,o:0,cx:0,cz:0,car:true}; solids.push(c.solid);
  C.list.push(c); tilt(c,1); place(c);
});
C.reset=()=>{ for(const c of C.list){ [c.x,c.z,c.h]=c.spawn; c.y=gh(c.x,c.z); c.v=0; c.vy=0; c.air=false; c.driver=null; tilt(c,1); place(c); } };

// ---------------------------------------------------------- helpers
const isNet=()=>BATTLE.on&&BATTLE.api&&BATTLE.api.NET.mode!=='solo';
const myId=()=>BATTLE.on&&BATTLE.api?BATTLE.api.NET.myId:'h';
function updSolid(c){
  const s=c.solid;
  if(C.driving===c){ s.minX=s.maxX=1e6; s.minZ=s.maxZ=1e6; return; }
  const ca=Math.abs(Math.cos(c.h)), sa=Math.abs(Math.sin(c.h));
  const hx=ca*HALF_W+sa*HALF_L*0.9, hz=sa*HALF_W+ca*HALF_L*0.9;
  s.minX=c.x-hx; s.maxX=c.x+hx; s.minZ=c.z-hz; s.maxZ=c.z+hz; s.base=c.y-0.3; s.wallTop=c.y+1.45; s.cx=c.x; s.cz=c.z;
}
function place(c){
  c.m.g.position.set(c.x,c.y,c.z); c.m.g.rotation.set(0,c.h,0); c.m.body.rotation.set(c.pitch,0,c.roll);
  c.m.fronts.forEach(p=>p.rotation.y=c.steer*0.45);
  updSolid(c);
}
function tilt(c,k){
  const fx=Math.sin(c.h), fz=Math.cos(c.h), rx=Math.cos(c.h), rz=-Math.sin(c.h), py=c.y+0.7;
  const hf=groundAt(c.x+fx*1.5,c.z+fz*1.5,py), hb=groundAt(c.x-fx*1.5,c.z-fz*1.5,py);
  const hr=groundAt(c.x+rx*0.9,c.z+rz*0.9,py), hl=groundAt(c.x-rx*0.9,c.z-rz*0.9,py);
  c.pitch+=(-Math.atan2(hf-hb,3.0)-c.pitch)*k; c.roll+=(Math.atan2(hr-hl,1.8)-c.roll)*k;
}
function carCollide(c){
  let hit=false;
  for(const s of solids){
    if(s===c.solid) continue; const top=s.roof?s.ridgeTop:s.wallTop;
    if(top<=c.y+0.7||s.base>=c.y+1.4) continue;
    if(c.x<s.minX-R||c.x>s.maxX+R||c.z<s.minZ-R||c.z>s.maxZ+R) continue;
    const cx=clamp(c.x,s.minX,s.maxX), cz=clamp(c.z,s.minZ,s.maxZ); let dx=c.x-cx, dz=c.z-cz, d=Math.hypot(dx,dz);
    if(d>=R) continue;
    if(d<1e-4){ dx=c.x-s.cx; dz=c.z-s.cz; d=Math.hypot(dx,dz)||1; }
    c.x=cx+dx/d*R; c.z=cz+dz/d*R; hit=true;
  }
  for(const t of treeCol){ if(c.y>t.y+2) continue; const dx=c.x-t.x, dz=c.z-t.z, r=0.35*t.s+1.2, d=Math.hypot(dx,dz); if(d<r&&d>1e-4){ c.x=t.x+dx/d*r; c.z=t.z+dz/d*r; hit=true; } }
  c.x=clamp(c.x,-183,183); c.z=clamp(c.z,-203,163);
  return hit;
}

// ---------------------------------------------------------- driving
function drive(c,dt,thr,steer,brake,boost){
  const maxF=boost?30:21;
  if(thr>0) c.v+=(c.v<0?28:13)*dt*thr;
  else if(thr<0) c.v-=(c.v>0?28:9)*dt*(-thr);
  else c.v*=Math.max(0,1-dt*0.9);
  if(brake) c.v*=Math.max(0,1-dt*3.5);
  if(!c.air){ const fx=Math.sin(c.h),fz=Math.cos(c.h); const sl=(groundAt(c.x+fx,c.z+fz,c.y+0.7)-groundAt(c.x-fx,c.z-fz,c.y+0.7))/2; c.v-=sl*10*dt; }
  c.v=clamp(c.v,-9,maxF);
  c.steer+=(steer-c.steer)*Math.min(1,dt*8);
  if(!c.air){ const sp=Math.abs(c.v); c.h+=c.steer*Math.sign(c.v)*Math.min(1,sp/5)*(2.1/(1+sp/22))*(brake?1.5:1)*dt; }
  const ox=c.x, oz=c.z;
  c.x+=Math.sin(c.h)*c.v*dt; c.z+=Math.cos(c.h)*c.v*dt;
  if(Math.max(gh(c.x,c.z),groundAt(c.x,c.z,c.y+0.7))<SEA-0.5){ c.x=ox; c.z=oz; c.v*=-0.2; }
  if(carCollide(c)&&Math.abs(c.v)>3){ if(Math.abs(c.v)>8) thud(); c.v*=-0.3; }
  const g=groundAt(c.x,c.z,c.y+0.7), pred=c.y+c.vy*dt;
  if(c.air){ c.vy-=26*dt; c.y+=c.vy*dt; if(c.y<=g){ if(c.vy<-9) thud(); c.y=g; c.vy=0; c.air=false; } }
  else if(g<pred-0.3&&Math.abs(c.v)>9){ c.air=true; c.vy-=26*dt; c.y=pred; }
  else { c.vy=clamp((g-c.y)/Math.max(dt,1e-3),-20,20); c.y=g; }
  if(!c.air) tilt(c,Math.min(1,dt*10));
  for(const w of c.m.wheels) w.rotation.x+=c.v*dt/0.38;
  place(c);
}
let lastLook=-10;
addEventListener('mousemove',e=>{ if(document.pointerLockElement||e.buttons||(OPTS.freeLook&&e.target===canvas&&(Math.abs(e.movementX)+Math.abs(e.movementY))>2)) lastLook=T; });
addEventListener('touchmove',()=>{ lastLook=T; });
let fQ=false;
ACT_HANDLERS.push((a,down)=>{ if(!down||!started) return; if(a==='car') fQ=true; else if(a==='horn'&&C.driving) horn(); });
$('tCar').addEventListener('touchstart',e=>{ e.preventDefault(); fQ=true; });
let prevDist=7.5;
function enter(c){
  C.driving=c; c.driver=myId(); c.v=0; c.pending=false; prevDist=cam.dist; cam.dist=8.5;
  player.g.visible=false; P.gliding=false; gliderHold.visible=false;
  showToast(isTouch?'🚗 スティックで運転・「降りる」で降りる':`🚗 ${kn('forward')}/${kn('back')}：アクセル・バック　${kn('left')}/${kn('right')}：ハンドル　${kn('jump')}：ブレーキ　${kn('run')}：ブースト　${kn('car')}：降りる`);
  engineOn();
}
function exit(silent){
  const c=C.driving; if(!c) return; C.driving=null; c.driver=null; c.v=0; c.steer=0;
  const rx=Math.cos(c.h), rz=-Math.sin(c.h);
  let best=null;
  for(const [sx,sy] of [[-1,0],[1,0],[0,1],[0,-1]]){
    const px=c.x+rx*sx*2.2+Math.sin(c.h)*sy*3, pz=c.z+rz*sx*2.2+Math.cos(c.h)*sy*3;
    const gy=groundAt(px,pz,c.y+1.5);
    if(!solids.some(o=>o!==c.solid&&px>o.minX-0.4&&px<o.maxX+0.4&&pz>o.minZ-0.4&&pz<o.maxZ+0.4&&gy<o.wallTop-0.6&&gy+1.6>o.base)){ best=[px,gy,pz]; break; }
  }
  if(!best) best=[c.x,c.y+1.5,c.z];
  place(c);
  P.x=best[0]; P.y=best[1]; P.z=best[2]; P.vx=P.vz=P.vy=0; P.grounded=false;
  player.g.visible=!fpv; cam.dist=prevDist; engineOff();
  if(isNet()){ const m={t:'carOut',id:c.id,x:r2(c.x),y:r2(c.y),z:r2(c.z),h:r2(c.h)};
    if(BATTLE.api.NET.mode==='client') BATTLE.api.send(m); else BATTLE.api.bcast(m); }
  $('carSpeed').style.display='none';
}
const r2=v=>Math.round(v*100)/100;
function tryEnter(c){
  if(c.driver) return;
  if(isNet()){ const A=BATTLE.api;
    if(A.NET.mode==='client'){ if(c.pending) return; c.pending=true; A.send({t:'carIn',id:c.id}); setTimeout(()=>c.pending=false,2000); return; }
    c.driver='h'; A.bcast({t:'carDrv',id:c.id,by:'h'});
  }
  enter(c);
}
function canUse(){
  if(!BATTLE.on) return true;
  const me=BATTLE.api&&BATTLE.api.me(); return !!(me&&me.alive&&me.state==='play');
}
C.pre=dt=>{
  const c=C.driving; if(!c) return false;
  if(!canUse()){ exit(true); return false; }
  let thr=0,steer=0;
  if(held.forward) thr+=1; if(held.back) thr-=1;
  if(held.right) steer-=1; if(held.left) steer+=1;
  if(held.camLeft||held.camRight||held.camUp||held.camDown) lastLook=T;
  if(joy.id!==null){ thr+=-joy.y; steer+=-joy.x; }
  thr=clamp(thr,-1,1); steer=clamp(steer,-1,1);
  const brake=!!held.jump||jumpQ; jumpQ=false;
  drive(c,dt,thr,steer,brake,held.run||runToggle);
  P.x=c.x; P.y=c.y+0.3; P.z=c.z; P.vx=Math.sin(c.h)*c.v; P.vz=Math.cos(c.h)*c.v; P.vy=0;
  P.grounded=true; P.gliding=false; P.climbing=false; P.swim=false; P.heading=c.h;
  player.g.visible=false;
  if(T-lastLook>1.2) cam.yaw=lerpAngle(cam.yaw,c.h+Math.PI,Math.min(1,dt*2.5));
  // run over
  if(BATTLE.on&&Math.abs(c.v)>7){ const A=BATTLE.api, me=A.me();
    for(const f of A.fighters()){ if(f===me||!f.alive||f.state!=='play') continue;
      if(Math.hypot(f.x-c.x,f.z-c.z)<1.9&&Math.abs(f.y-c.y)<1.6&&(c.hitCd[f.id]||0)<T){ c.hitCd[f.id]=T+1; A.hit(f,Math.round(Math.abs(c.v)*2.4)); c.v*=0.7; thud(); } } }
  engineUpd(c);
  $('carSpeed').style.display='block'; $('carSpeed').innerHTML=Math.round(Math.abs(c.v)*3.6)+' <small>km/h</small>';
  if(fQ){ fQ=false; exit(); }
  return true;
};
C.post=dt=>{
  const c0=C.driving;
  let near=null, nd=3.4;
  if(!c0&&canUse()&&!P.gliding){
    for(const c of C.list){ const d=Math.hypot(c.x-P.x,c.z-P.z); if(d<nd&&Math.abs(c.y-P.y)<2.2&&!c.driver){ nd=d; near=c; } }
  }
  if(near&&fQ){ fQ=false; tryEnter(near); near=null; }
  fQ=false;
  const pr=$('carPrompt');
  if(near){ pr.style.display='block'; pr.textContent=(isTouch?'「乗る」':'['+kn('car')+']')+' 車に乗る'; } else pr.style.display='none';
  const tc=$('tCar'); tc.style.display=isTouch&&(near||C.driving)?'flex':'none'; tc.textContent=C.driving?'降りる':'乗る';
  // idle cars settle (gravity after being left mid-air etc.)
  for(const c of C.list){ if(c===C.driving||c.remote) continue;
    const g=groundAt(c.x,c.z,c.y+0.7); if(c.y>g+0.02){ c.vy-=26*dt; c.y=Math.max(g,c.y+c.vy*dt); if(c.y===g) c.vy=0; tilt(c,0.2); place(c); } }
  for(const c of C.list) c.remote=false;
};
// remote drivers (called from battle.js puppetUpdate)
C.remoteDrive=f=>{
  const c=C.list[f.carId]; if(!c||c===C.driving) return;
  c.driver=f.id; c.remote=true;
  const dx=f.x-c.x, dz=f.z-c.z, sp=Math.hypot(dx,dz);
  c.x=f.x; c.y=f.y-0.3; c.z=f.z; c.h=lerpAngle(c.h,f.carH||0,0.35); c.pitch+=((f.carP||0)-c.pitch)*0.3; c.roll+=((f.carR||0)-c.roll)*0.3;
  for(const w of c.m.wheels) w.rotation.x+=sp/0.38;
  place(c);
};
C.myPose=()=>{ const c=C.driving; return c?[c.id,r2(c.h),r2(c.pitch),r2(c.roll)]:[-1,0,0,0]; };
C.releaseBy=id=>{ for(const c of C.list) if(c.driver===id&&c!==C.driving){ c.driver=null; if(BATTLE.api&&BATTLE.api.NET.mode==='host') BATTLE.api.bcast({t:'carOut',id:c.id,x:r2(c.x),y:r2(c.y),z:r2(c.z),h:r2(c.h)}); } };
C.onNet=(m,from,conn)=>{
  const c=C.list[m.id]; if(!c) return; const A=BATTLE.api;
  if(m.t==='carIn'&&A.NET.mode==='host'){ if(!c.driver){ c.driver=from; conn.send({t:'carOk',id:c.id}); A.bcast({t:'carDrv',id:c.id,by:from},from); } }
  else if(m.t==='carOk'){ if(canUse()&&!C.driving) enter(c); else A.send({t:'carOut',id:c.id,x:r2(c.x),y:r2(c.y),z:r2(c.z),h:r2(c.h)}); }
  else if(m.t==='carDrv'){ c.driver=m.by; }
  else if(m.t==='carOut'){ if(c===C.driving) return; c.driver=null; c.x=m.x; c.y=m.y; c.z=m.z; c.h=m.h; c.v=0; tilt(c,1); place(c); if(A.NET.mode==='host') A.bcast(m,from); }
};
C.map=()=>{
  const S=340, sc=S/150, ctx=mapCtx;
  for(const c of C.list){ const x=S/2+(c.x-P.x)*sc, y=S/2+(c.z-P.z)*sc; if(x<-10||y<-10||x>S+10||y>S+10) continue;
    ctx.save(); ctx.translate(x,y); ctx.rotate(-c.h); ctx.fillStyle=COLS[c.id%COLS.length]; ctx.strokeStyle='#fff'; ctx.lineWidth=2;
    ctx.fillRect(-5,-8,10,16); ctx.strokeRect(-5,-8,10,16); ctx.restore(); }
};

// ---------------------------------------------------------- sound
let eng=null;
function engineOn(){ if(!actx||eng) return; const o=actx.createOscillator(), o2=actx.createOscillator(), f=actx.createBiquadFilter(), g=actx.createGain();
  o.type='sawtooth'; o2.type='square'; o.frequency.value=45; o2.frequency.value=22.5; f.type='lowpass'; f.frequency.value=380; g.gain.value=0.0;
  o.connect(f); o2.connect(f); f.connect(g).connect(actx.destination); o.start(); o2.start(); eng={o,o2,f,g}; }
function engineUpd(c){ if(!eng) return; const s=Math.abs(c.v), t=actx.currentTime; eng.o.frequency.setTargetAtTime(42+s*5.5,t,0.08); eng.o2.frequency.setTargetAtTime(21+s*2.75,t,0.08); eng.f.frequency.setTargetAtTime(300+s*35,t,0.1); eng.g.gain.setTargetAtTime(0.035+s*0.0025,t,0.1); }
function engineOff(){ if(!eng) return; const e=eng; eng=null; e.g.gain.setTargetAtTime(0,actx.currentTime,0.08); setTimeout(()=>{ e.o.stop(); e.o2.stop(); },400); }
function thud(){ if(!actx) return; const t=actx.currentTime,o=actx.createOscillator(),g=actx.createGain(); o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(40,t+0.18); g.gain.setValueAtTime(0.2,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.22); o.connect(g).connect(actx.destination); o.start(t); o.stop(t+0.25); }
function horn(){ if(!actx) return; const t=actx.currentTime; for(const f of [392,494]){ const o=actx.createOscillator(),g=actx.createGain(); o.type='square'; o.frequency.value=f; g.gain.setValueAtTime(0.05,t); g.gain.setValueAtTime(0.05,t+0.35); g.gain.exponentialRampToValueAtTime(0.001,t+0.45); o.connect(g).connect(actx.destination); o.start(t); o.stop(t+0.5); } }
C.debug={drive,enter,exit,tryEnter};
})();
