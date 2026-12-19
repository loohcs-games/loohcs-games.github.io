// areas.js — ひだまり坂：新エリア（お城の遺跡・森と谷・港の倉庫街・洞くつ）と、村の家のバリエーション
// index.html の本体より先に読み込む。中の関数は本体の途中から呼ばれる（本体の関数・定数を使う）。

const CASTLE={x:106,z:-45,H:31.5,R:18};
const CAVE={F:25.5,lx:-142,lz:-77,rooms:[
  {x0:-132,x1:-118.5,z0:-75,z1:-70,h:4.6},
  {x0:-150,x1:-132,z0:-88,z1:-60,h:9},
  {x0:-146,x1:-141,z0:-60,z1:-52,h:4.4},
  {x0:-151,x1:-135,z0:-52,z1:-39,h:9.5}]};
const HARBOR={Q:-1.2,x0:31,x1:56,z0:-96,z1:-61};
const VAL={x0:-75,x1:74};
function valZ(x){ return 142+6*Math.sin(x*0.05)+2.5*Math.sin(x*0.13+1); }
function valF(x){ return 12.5+(x+60)*0.02; }
function rectD(x,z,r){ const dx=Math.max(r.x0-x,0,x-r.x1), dz=Math.max(r.z0-z,0,z-r.z1); return Math.hypot(dx,dz); }
const AREA_RESERVE=[[CASTLE.x,CASTLE.z,42],[-136,-64,34],[44,-82,26]];
const AREA_SPOTS=[], AREA_ITEMS=[], AREA_FLAMES=[], VILLAGE_GARDENS=[], AREA_FLAGS=[];
const AREA_NPCS=[
  {x:74,z:-52,c:{shirt:'#c8503a',pants:'#3b4a6b',hat:'#f0c040'},line:'丘の上のお城の遺跡、大広間には王さまの玉座が残ってるんだって。城壁の上も歩けるよ！'},
  {x:29,z:-64,c:{shirt:'#2f6f8f',pants:'#4a3328',hat:'#e0a030'},line:'港の倉庫街へようこそ！ 貨物船にも乗れるし、クレーンのてっぺんは見晴らしがいいぞ。'},
  {x:-30,z:117,c:{shirt:'#5a9e6f',pants:'#6e4a2e',hat:'#3f6f3a'},line:'森の奥の谷には丸太の橋がかかってるよ。大きな木の上のツリーハウスにも登ってみて！'},
  {x:-113,z:-66,c:{shirt:'#8a7a6a',pants:'#3a3430',hat:'#e2553a'},line:'あの岩山の洞くつ、奥に光る石と宝箱があるらしい…。中は暗いけど、ランタンが灯るから大丈夫。'}];

// ---------------------------------------------------------------- terrain hooks
function areaTerrain(x,z,h){
  const C=CASTLE, dc=Math.max(Math.abs(x-C.x),Math.abs(z-C.z));
  if(dc<40){ h+=(C.H-h)*ss(39,27,dc); if(dc>19&&dc<27) h-=3.6*Math.min(ss(19.3,21,dc),ss(26.7,25,dc)); }
  if(x>-165&&x<-105&&z>-100&&z<-30){ let d=1e9; for(const r of CAVE.rooms) d=Math.min(d,rectD(x,z,r));
    if(d<6){ h+=(CAVE.F-h)*ss(6,2.2,d); const e=Math.hypot((x-CAVE.lx)/5,(z-CAVE.lz)/6.5); if(e<1.3) h-=1.6*ss(1.25,0.75,e); } }
  if(x>VAL.x0-12&&x<VAL.x1+12&&z>110&&z<178){ const zc=valZ(x), F=valF(x), dz=Math.abs(z-zc), fade=ss(VAL.x0-12,VAL.x0,x)*ss(VAL.x1+12,VAL.x1,x);
    const cut=F+Math.max(0,dz-4)*1.8; if(cut<h) h+=(cut-h)*fade; }
  if(x>26&&x<58&&z>-64&&z<-50){ const k=ss(-50,-60,z)*ss(26,31,x)*ss(57,54,x); h+=(HARBOR.Q-h)*k; }
  return h;
}
function areaBlock(x,z){ return x>VAL.x0-12&&x<VAL.x1+12&&z>110&&z<178&&Math.abs(z-valZ(x))<6.5; }
function areaColor(x,z,h,ny){
  const C=CASTLE, dc=Math.max(Math.abs(x-C.x),Math.abs(z-C.z));
  if(dc<19.3&&ny>0.8) return dc<15.6?(((Math.floor(x/2.2)+Math.floor(z/2.2))&1)?'#d6cbb2':'#cbbfa3'):'#c2b69a';
  if(dc>=19.3&&dc<27&&h<C.H-1.2) return h<C.H-3?'#5f8a5a':'#7e9a62';
  if(x>-155&&x<-116&&z>-94&&z<-35){ for(const r of CAVE.rooms) if(rectD(x,z,r)<0.6) return rand()<0.5?'#5e564c':'#6a6155'; }
  if(x>VAL.x0-12&&x<VAL.x1+12&&z>110&&z<178){ const dz=Math.abs(z-valZ(x));
    if(dz<4.6&&ny>0.8) return rand()<0.5?'#b5ab95':'#a39985';
    if(ny>0.8&&x>-56&&x<60&&z<166) return rand()<0.5?'#79a04c':'#6a9444'; }
  return null;
}
function areaName(x,z){
  const C=CASTLE; if(Math.max(Math.abs(x-C.x),Math.abs(z-C.z))<30) return 'ひだまり城あと';
  if(x>-158&&x<-112&&z>-96&&z<-32) return 'ほたる石の洞くつ';
  if(x>30&&x<60&&z>-112&&z<-60) return 'みなと倉庫街';
  if(x>-62&&x<62&&z>112&&z<170){ if(Math.abs(z-valZ(x))<12) return 'せせらぎの谷'; if(z>116) return 'こもれびの森'; }
  return null;
}
function areaMap(c,k){
  const X=v=>(v-X0)*k, Z=v=>(v-Z0)*k;
  c.strokeStyle='#6fc0d8'; c.lineWidth=Math.max(2,6*k); c.beginPath();
  for(let x=VAL.x0;x<=VAL.x1;x+=2){ const zz=valZ(x); if(x===VAL.x0) c.moveTo(X(x),Z(zz)); else c.lineTo(X(x),Z(zz)); } c.stroke();
  const C=CASTLE; c.lineWidth=Math.max(1.5,5*k); c.strokeRect(X(C.x-23),Z(C.z-23),46*k,46*k);
  c.fillStyle='#7d7568'; for(const r of CAVE.rooms) c.fillRect(X(r.x0-2),Z(r.z0-2),(r.x1-r.x0+4)*k,(r.z1-r.z0+4)*k);
  c.fillStyle='#2b2620'; c.beginPath(); c.arc(X(-119),Z(-72.5),2.5,0,7); c.fill();
}
function makeSlateTex(){
  const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d');
  x.fillStyle='#3e4754'; x.fillRect(0,0,128,128);
  for(let r=0;r<5;r++)for(let k=-1;k<6;k++){ const px=k*26+(r%2)*13, py=r*26;
    const g=x.createLinearGradient(0,py,0,py+26); g.addColorStop(0,'#8a97a8'); g.addColorStop(0.8,'#66738a'); g.addColorStop(1,'#4c5668');
    x.fillStyle=g; x.fillRect(px+1.5,py,23,25); }
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t;
}

// ---------------------------------------------------------------- small helpers
function aB(x,y,z,sx,sy,sz,col,ry,bucket){ addStatic(BOX,M(x,y,z,ry||0,0,0,sx,sy,sz),col,bucket||'plain'); }
function aSol(x0,x1,y0,y1,z0,z1,ex){ const s={minX:x0,maxX:x1,minZ:z0,maxZ:z1,base:y0,wallTop:y1,roof:null,o:0,cx:(x0+x1)/2,cz:(z0+z1)/2}; if(ex) Object.assign(s,ex); solids.push(s); return s; }
function aBox(x0,x1,y0,y1,z0,z1,col,solid,ex,bucket,ao){ addStatic(BOX,M((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,0,0,0,x1-x0,y1-y0,z1-z0),col,bucket||'plain',ao||0); return solid?aSol(x0,x1,y0,y1,z0,z1,ex):null; }
const aCyl=(r0,r1,h,n)=>new THREE.CylinderGeometry(r0,r1,h,n||10);
const aIco=new THREE.IcosahedronGeometry(1,1), aIco0=new THREE.IcosahedronGeometry(1,0);
function aFlame(x,y,z,lamp){ AREA_FLAMES.push([x,y,z]); if(lamp!==false) LAMPS.push([x,y,z]); }
function aTorch(x,y,z){ aB(x,y-0.35,z,0.14,0.7,0.14,'#4a3428'); addStatic(aCyl(0.17,0.1,0.22,8),M(x,y+0.05,z),'#3a3a40'); aFlame(x,y+0.35,z); }
const ROCKC=['#9c9282','#8a8172','#a89e8c','#7d7568'];
function aFence(ax,az,bx2,bz,col){ const L=Math.hypot(bx2-ax,bz-az), n=Math.max(1,Math.round(L/1.6)), ry=Math.atan2(bz-az,bx2-ax);
  for(let i=0;i<=n;i++){ const x=ax+(bx2-ax)*i/n, z=az+(bz-az)*i/n; aB(x,gh(x,z)+0.45,z,0.14,0.95,0.14,col||'#8a6440'); }
  for(let i=0;i<n;i++){ const x=ax+(bx2-ax)*(i+0.5)/n, z=az+(bz-az)*(i+0.5)/n, y=gh(x,z); for(const yy of [0.4,0.75]) aB(x,y+yy,z,L/n,0.08,0.06,col||'#a8774a',-ry); } }
function aKnight(x,y,z,ry){
  const L=(u,v)=>[x+Math.cos(ry)*u+Math.sin(ry)*v, z-Math.sin(ry)*u+Math.cos(ry)*v], steel='#b8bec8', dk='#7d8692';
  aB(x,y+0.25,z,1.3,0.5,1.3,'#cfc3a8',ry);
  for(const s of [-1,1]){ const [a,b]=L(s*0.2,0); aB(a,y+1.0,b,0.26,1.0,0.3,dk,ry); }
  aB(x,y+1.95,z,0.78,0.95,0.46,steel,ry); aB(x,y+1.5,z,0.82,0.16,0.5,dk,ry);
  for(const s of [-1,1]){ const [a,b]=L(s*0.52,0); addStatic(new THREE.SphereGeometry(0.22,8,6),M(a,y+2.35,b),steel); aB(a,y+1.85,b,0.2,0.7,0.22,steel,ry); }
  addStatic(new THREE.SphereGeometry(0.27,10,8),M(x,y+2.72,z),steel); { const [a,b]=L(0,0.22); aB(a,y+2.7,b,0.36,0.08,0.06,'#2a2a30',ry); }
  addStatic(new THREE.ConeGeometry(0.1,0.5,6),M(x,y+3.15,z),'#c8302a');
  { const [a,b]=L(0,0.42); aB(a,y+1.55,b,0.08,1.9,0.08,'#dfe4ea',ry); aB(a,y+2.25,b,0.42,0.08,0.1,'#d9a636',ry); }
  { const [a,b]=L(-0.55,0.3); aB(a,y+1.8,b,0.12,0.9,0.7,'#2f5f9f',ry); aB(a,y+1.8,b,0.13,0.25,0.25,'#f0c040',ry); }
  aSol(x-0.65,x+0.65,y-0.5,y+3.2,z-0.65,z+0.65);
}
function aFlag(x,y,z,col,ry){
  addStatic(aCyl(0.06,0.06,3,6),M(x,y+1.5,z),'#5a4a3a'); addStatic(new THREE.SphereGeometry(0.12,6,5),M(x,y+3.05,z),'#f0c040');
  const g=new THREE.PlaneGeometry(2.2,1.2,10,1); g.translate(1.1,0,0);
  const m=new THREE.Mesh(g,new THREE.MeshToonMaterial({color:col,gradientMap:grad,side:THREE.DoubleSide}));
  m.position.set(x,y+2.4,z); m.rotation.y=ry||0; m.castShadow=true; scene.add(m);
  AREA_FLAGS.push({m,base:g.attributes.position.array.slice(),ph:rand()*6});
}
function aTreeStatic(x,z,s,cols){ const y=gh(x,z);
  addStatic(aCyl(0.18*s,0.28*s,2.4*s,7),M(x,y+1.2*s,z),'#7a5236');
  for(let i=0;i<3;i++) addStatic(aIco0,M(x+R(-0.7,0.7)*s,y+(2.6+R(0,0.8))*s,z+R(-0.7,0.7)*s,R(0,6),0,0,s*R(1.0,1.4),s*R(0.9,1.2),s*R(1.0,1.4)),pick(cols||['#7fb24f','#93bf58','#6aa24a']));
  aSol(x-0.25*s,x+0.25*s,y-0.5,y+2.2*s,z-0.25*s,z+0.25*s); }
function aBench(x,z,ry){ const y=gh(x,z), L=(u,v)=>[x+Math.cos(ry)*u+Math.sin(ry)*v, z-Math.sin(ry)*u+Math.cos(ry)*v];
  aB(x,y+0.45,z,1.8,0.08,0.5,'#b88a5a',ry); { const [a,b]=L(0,-0.22); aB(a,y+0.75,b,1.8,0.5,0.08,'#b88a5a',ry); }
  for(const s of [-0.75,0.75]){ const [a,b]=L(s,0); aB(a,y+0.22,b,0.08,0.44,0.42,'#3a3a40',ry); } }
function aLampPost(x,z){ const y=gh(x,z); addStatic(aCyl(0.07,0.11,3.4,6),M(x,y+1.7,z),'#3a3a40'); aB(x,y+3.45,z,0.34,0.42,0.34,'#fff3c4'); addStatic(new THREE.ConeGeometry(0.3,0.22,4),M(x,y+3.78,z,Math.PI/4),'#3a3a40'); LAMPS.push([x,y+3.45,z]); }

// ---------------------------------------------------------------- house variety (used by the village loop)
function houseStyle(){ const r=rand(); return r<0.22?'slate':r<0.38?'stone':r<0.53?'timber':r<0.66?'balcony':'tile'; }
function styleOpt(st){ const o={};
  if(st==='slate'||(st==='stone'&&rand()<0.5)||(st==='timber'&&rand()<0.35)) o.slate=true;
  if(st==='stone') o.wall=pick(['#d8ccb2','#cfc2a6','#e0d6c0','#c9bba0']);
  if(st==='timber') o.wall=pick(['#f4ecdc','#efe3c8','#f6f0e4']);
  return o; }
function houseTower(lower,sopt){
  const ts=R(2.8,3.4), sx=rand()<0.5?-1:1, sz=rand()<0.5?-1:1;
  const tx=lower.cx+sx*(lower.w/2-ts/2-0.15), tz=lower.cz+sz*(lower.d/2-ts/2-0.15), b=lower.wallTop, top=b+R(4.2,6.4), wc=lower.wc||'#f3e6cb';
  addStatic(BOX,M(tx,(b+top)/2,tz,0,0,0,ts,top-b,ts),wc,'plain',0.25);
  aB(tx,top-0.08,tz,ts+0.24,0.2,ts+0.24,'#f7efe0');
  addStatic(new THREE.ConeGeometry(ts*0.8,2.4,4),M(tx,top+1.2,tz,Math.PI/4),sopt.slate?'#ffffff':'#ffe2cc',sopt.slate?'slate':'roof');
  const sh=pick(SHUT); for(let f=0;f<4;f++) if(rand()<0.8) placeWin(tx,tz,ts,ts,f,0,(b+top)/2+0.3,sh);
  aSol(tx-ts/2,tx+ts/2,b-0.1,top,tz-ts/2,tz+ts/2,{roof:{axis:'x',rh:2.4,sl:2.4/(ts/2)},o:0.25});
}
function decorHouse(s,st,doorFace,gY){
  const {cx,cz,w,d,wallTop}=s, H=wallTop-gY;
  if(st==='stone'){
    aB(cx,gY+0.25,cz,w+0.16,0.6,d+0.16,'#b9aa8c');
    for(const qx of [-1,1])for(const qz of [-1,1]){ let k=0; for(let y=gY+0.85;y<wallTop-0.3;y+=0.62,k++){ const big=k%2;
      aB(cx+qx*(w/2-(big?0.3:0.18)+0.04),y,cz+qz*(d/2-(big?0.18:0.3)+0.04),big?0.68:0.44,0.3,big?0.44:0.68,'#bcae90'); } }
  } else if(st==='timber'){
    const dk='#5a3e2b';
    for(const qx of [-1,1])for(const qz of [-1,1]) aB(cx+qx*(w/2+0.02),gY+H/2,cz+qz*(d/2+0.02),0.24,H,0.24,dk);
    const bands=[wallTop-0.3]; if(H>4.2) bands.push(gY+2.85);
    for(const y of bands){ aB(cx,y,cz+d/2+0.04,w,0.18,0.08,dk); aB(cx,y,cz-d/2-0.04,w,0.18,0.08,dk); aB(cx+w/2+0.04,y,cz,0.08,0.18,d,dk); aB(cx-w/2-0.04,y,cz,0.08,0.18,d,dk); }
    for(let f=0;f<4;f++){ if(f===doorFace) continue; const yb=gY+1.25;
      for(const e of [-1,1]){ const L=(f<2?w:d)/2-0.7, rot=e*0.75;
        if(f<2) addStatic(BOX,M(cx+e*L,yb,cz+(f===0?1:-1)*(d/2+0.05),0,0,rot,0.14,2.2,0.08),dk);
        else addStatic(BOX,M(cx+(f===2?1:-1)*(w/2+0.05),yb,cz+e*L,0,rot,0,0.08,2.2,0.14),dk); } }
  } else if(st==='balcony'&&H>=5.2){
    const f=rand()<0.5?0:1, Lf=w, bw=Math.min(3.2,Lf-1.4), y=gY+3.0, out=f===0?1:-1, zf=cz+out*d/2, zc=zf+out*0.55;
    aB(cx,y-0.09,zc,bw,0.18,1.1,'#f2e8d6'); for(const e of [-1,1]) aB(cx+e*(bw/2-0.3),y-0.35,zf+out*0.3,0.18,0.35,0.6,'#e3d6bd');
    const rz=zf+out*1.05; aB(cx,y+0.98,rz,bw,0.07,0.07,'#3a3a40');
    for(let u=-bw/2+0.15;u<=bw/2;u+=0.3) aB(cx+u,y+0.5,rz,0.04,0.95,0.04,'#3a3a40');
    for(const e of [-1,1]){ aB(cx+e*bw/2,y+0.98,zf+out*0.52,0.07,0.07,1.05,'#3a3a40'); aB(cx+e*bw/2,y+0.5,zf+out*0.52,0.04,0.95,0.04,'#3a3a40'); }
    aB(cx,y+1.1,zf+out*0.03,1.0,2.1,0.1,pick(['#2f6f8f','#5a9e6f','#7a4f33']));
    for(let i=0;i<4;i++){ const u=-bw/2+0.4+i*(bw-0.8)/3; addStatic(new THREE.IcosahedronGeometry(0.22,0),M(cx+u,y+1.12,rz),pick(['#e2553a','#ff8fb0','#f0b72f','#b66bd8'])); }
    aSol(cx-bw/2,cx+bw/2,y-0.25,y,Math.min(zf,zf+out*1.1),Math.max(zf,zf+out*1.1));
  }
}

// ---------------------------------------------------------------- village pocket gardens
function buildGardens(){
  VILLAGE_GARDENS.forEach(([x,z],i)=>{
    const kind=['garden','plaza','orchard','play'][i%4], y=gh(x,z);
    if(kind==='garden'){
      aB(x,y-0.05,z,7,0.3,6,'#8fc068');
      for(const [ax,az,bx2,bz] of [[x-3.6,z-3.1,x+3.6,z-3.1],[x-3.6,z+3.1,x+3.6,z+3.1]]) for(let u=0;u<=1;u+=1/9){ const hx=ax+(bx2-ax)*u; if(Math.abs(hx-x)<0.9) continue; addStatic(aIco0,M(hx,gh(hx,az)+0.4,az,R(0,6),0,0,0.6,0.5,0.5),pick(['#5e9e4a','#4f8a3c'])); }
      aTreeStatic(x+R(-1,1),z+R(-0.8,0.8),R(1.0,1.3));
      aBench(x-2.4,z+1.8,0); aBench(x+2.4,z-1.8,Math.PI);
      for(const s of [-1,1]){ const fx=x+s*2.4, fz=z+s*1.0; aB(fx,y+0.15,fz,1.6,0.3,0.9,'#8a5a3c');
        for(let k=0;k<7;k++) addStatic(aIco0,M(fx+R(-0.65,0.65),y+0.42,fz+R(-0.3,0.3),0,0,0,0.16,0.16,0.16),pick(['#e2553a','#f0b72f','#ff8fb0','#b66bd8','#f6efe0'])); }
    } else if(kind==='plaza'){
      aB(x,y-0.02,z,7.2,0.2,6.2,'#ddd2bd'); for(let k=0;k<10;k++) aB(x+R(-3.2,3.2),y+0.085,z+R(-2.7,2.7),R(0.5,1),0.02,R(0.5,1),'#cdbfa5');
      addStatic(aCyl(1.2,1.3,0.6,16),M(x,y+0.3,z),STONE); addStatic(aCyl(1.05,1.05,0.06,16),M(x,y+0.56,z),'#6fc6dc');
      addStatic(aCyl(0.18,0.25,1.4,8),M(x,y+0.9,z),STONE2); addStatic(new THREE.SphereGeometry(0.25,8,6),M(x,y+1.7,z),'#6fc6dc');
      aSol(x-1.25,x+1.25,y-0.5,y+0.6,z-1.25,z+1.25);
      for(const [tx,tz,c] of [[x-2.6,z-1.7,'#e2553a'],[x+2.6,z+1.7,'#2fa7b8']]){ const ty=gh(tx,tz);
        addStatic(aCyl(0.45,0.45,0.05,12),M(tx,ty+0.72,tz),'#f6efe0'); addStatic(aCyl(0.05,0.05,2.2,6),M(tx,ty+1.1,tz),'#5a4a3a');
        addStatic(new THREE.ConeGeometry(1.3,0.6,8),M(tx,ty+2.3,tz),c); for(const a of [0,2.1,4.2]) aB(tx+Math.cos(a)*0.8,ty+0.42,tz+Math.sin(a)*0.8,0.35,0.06,0.35,'#b88a5a'); }
      aLampPost(x+3,z-2.6); aBench(x-2.8,z+2.2,0);
    } else if(kind==='orchard'){
      aB(x,y-0.05,z,7,0.3,6,'#9cc46e');
      for(const [ox,oz] of [[-2.2,-1.6],[2.2,-1.2],[0,1.8]]){ const tx=x+ox, tz=z+oz; aTreeStatic(tx,tz,0.85,['#6aa24a','#7fb24f']);
        for(let k=0;k<6;k++) addStatic(new THREE.SphereGeometry(0.1,6,4),M(tx+R(-0.9,0.9),gh(tx,tz)+R(2.0,3.0),tz+R(-0.9,0.9)),pick(['#e2553a','#f08a2a','#f0c040'])); }
      aB(x+2.4,y+0.4,z+1.6,0.9,0.8,0.7,'#a8774a'); for(let k=0;k<5;k++) addStatic(new THREE.SphereGeometry(0.12,6,4),M(x+2.4+R(-0.3,0.3),y+0.85,z+1.6+R(-0.2,0.2)),'#e2553a');
      aBench(x-2.6,z+2.4,0);
    } else {
      aB(x,y-0.05,z,7,0.3,6,'#a8cf7c');
      const sx=x-1.2; for(const e of [-1,1]){ addStatic(BOX,M(sx+e*1.4,y+1.2,z-1.6,0,0,e*0.12,0.14,2.5,0.14),'#c8503a'); addStatic(BOX,M(sx+e*1.4,y+1.2,z-0.4,0,0,e*0.12,0.14,2.5,0.14),'#c8503a'); }
      aB(sx,y+2.42,z-1.0,3.2,0.14,1.4,'#2f6f8f');
      for(const e of [-0.6,0.6]){ aB(sx+e,y+1.5,z-1.0,0.03,1.8,0.03,'#3a3a40'); aB(sx+e,y+0.55,z-1.0,0.5,0.06,0.3,'#f0b72f'); }
      addStatic(BOX,M(x+2.2,y+0.9,z+1.0,0,0,0.6,0.7,2.6,0.08),'#2fa7b8'); aB(x+2.9,y+1.0,z+1.0,0.5,2.0,0.6,'#f0b72f'); aSol(x+2.6,x+3.2,y-0.3,y+1.9,z+0.7,z+1.3);
      aB(x-2.0,y+0.12,z+1.8,2,0.24,1.6,'#c9a77a'); aB(x-2.0,y+0.2,z+1.8,1.7,0.1,1.3,'#efe0b4');
      aBench(x+0.6,z+2.6,0);
    }
  });
}

// ---------------------------------------------------------------- hamlets outside the village
function buildHamlets(){
  const defs=[
    [96,4,7,6,4.2,2],[106,14,8,6,5.6,3],[94,20,6,6,3.8,1],[110,0,6,5,4.0,3],
    [28,68,7,6,4.0,2],[44,70,6,6,3.8,3],[30,82,7,5,4.6,2],[42,83,6,6,4.2,3],
    [-115,2,7,6,4.0,2],[-101,0,6,6,4.2,3],[-112,16,7,6,4.6,1],[-100,15,6,5,3.8,3]];
  for(const [cx,cz,w,d,H,doorFace] of defs){
    const st=houseStyle(), so=styleOpt(st);
    const s=addHouse(cx,cz,w,d,st==='balcony'?Math.max(H,5.4):H,{doorFace,open:true,...so});
    const h=OPEN_HOUSES[OPEN_HOUSES.length-1]; furnish(h); decorHouse(s,st,doorFace,h.groundY);
  }
  for(const [wx,wz,fx0,fz0,fx1,fz1] of [[101,9,88,26,116,26],[36,76,24,90,48,90],[-107,8,-120,24,-96,24]]){
    const y=gh(wx,wz);
    addStatic(aCyl(1.0,1.1,0.9,14),M(wx,y+0.45,wz),STONE); addStatic(aCyl(0.85,0.85,0.05,14),M(wx,y+0.8,wz),'#3d6f86');
    for(const e of [-0.9,0.9]) aB(wx+e,y+1.4,wz,0.12,1.9,0.12,'#7a5236');
    addStatic(new THREE.ConeGeometry(1.5,0.9,4),M(wx,y+2.7,wz,Math.PI/4),'#ffffff','slate');
    aSol(wx-1.05,wx+1.05,y-0.5,y+0.9,wz-1.05,wz+1.05);
    aFence(fx0,fz0,fx1,fz1); aLampPost(wx+2.5,wz+2.2);
    for(let k=0;k<3;k++){ const hx=fx0+R(2,fx1-fx0-2), hz=fz0-R(2,4), hy=gh(hx,hz);
      addStatic(aCyl(0.75,0.75,1.1,12),M(hx,hy+0.55,hz,0,0,Math.PI/2),'#e3c46a'); aSol(hx-0.6,hx+0.6,hy-0.3,hy+1.1,hz-0.75,hz+0.75); }
  }
}

// ---------------------------------------------------------------- 🏰 castle ruins
function buildCastle(){
  const C=CASTLE, cx=C.x, cz=C.z, H=C.H, Rr=C.R, T=2.4, top=H+8.5;
  const WALLC='#ddd1b8', DARK='#bfb196', SV=['#d3c6ab','#e3d9c3','#cbbd9f','#d8ccb2'];
  const segs=[
    {x0:cx-Rr,x1:cx+Rr,z0:cz+Rr-T,z1:cz+Rr,n:[0,1]},
    {x0:cx-Rr,x1:cx+3,z0:cz-Rr,z1:cz-Rr+T,n:[0,-1]},{x0:cx+9,x1:cx+Rr,z0:cz-Rr,z1:cz-Rr+T,n:[0,-1]},
    {x0:cx+Rr-T,x1:cx+Rr,z0:cz-Rr+T,z1:cz+Rr-T,n:[1,0]},
    {x0:cx-Rr,x1:cx-Rr+T,z0:cz+2.6,z1:cz+Rr-T,n:[-1,0]},{x0:cx-Rr,x1:cx-Rr+T,z0:cz-Rr+T,z1:cz-2.6,n:[-1,0]}];
  for(const s of segs){
    aBox(s.x0,s.x1,H-2.5,top,s.z0,s.z1,WALLC,true,{o:0.001},'plain',0.18);
    const alongX=s.n[1]!==0, L=alongX?s.x1-s.x0:s.z1-s.z0, a0=alongX?s.x0:s.z0;
    const outC=alongX?(s.n[1]>0?s.z1:s.z0):(s.n[0]>0?s.x1:s.x0), inC=alongX?(s.n[1]>0?s.z0:s.z1):(s.n[0]>0?s.x0:s.x1), nn=alongX?s.n[1]:s.n[0];
    const P=(a,c,y,sa,sy,sc,col)=>alongX?aB(a,y,c,sa,sy,sc,col):aB(c,y,a,sc,sy,sa,col);
    P(a0+L/2,outC+nn*0.2,H+0.5,L,1.4,0.4,DARK); P(a0+L/2,outC+nn*0.08,top-0.6,L,0.25,0.16,DARK);
    for(let i=0;i<L/1.3;i++) P(a0+R(0.8,L-0.8),outC+nn*0.03,R(H+1.6,top-1.2),R(0.9,1.8),R(0.45,0.65),0.08,pick(SV));
    for(let i=0;i<L/2.2;i++) P(a0+R(0.8,L-0.8),inC-nn*0.03,R(H+0.6,top-1.2),R(0.9,1.8),R(0.45,0.65),0.08,pick(SV));
    for(let a=a0+3;a<a0+L-2;a+=6) P(a,outC+nn*0.03,H+4.5,0.28,1.3,0.08,'#3a3430');
    for(let a=a0+0.9;a<a0+L-0.5;a+=1.9){ const c=outC-nn*0.35;
      if(alongX){ aB(a,top+0.5,c,1.0,1.0,0.7,WALLC); aSol(a-0.5,a+0.5,top,top+1.0,c-0.35,c+0.35); }
      else { aB(c,top+0.5,a,0.7,1.0,1.0,WALLC); aSol(c-0.35,c+0.35,top,top+1.0,a-0.5,a+0.5); } }
  }
  // corner towers
  for(const [tx,tz,kind] of [[cx-Rr,cz-Rr,'ruin'],[cx-Rr,cz+Rr,'open'],[cx+Rr,cz-Rr,'roof'],[cx+Rr,cz+Rr,'roof']]){
    const r=4.2, tt=kind==='ruin'?H+10:H+15, b=H-4.5;
    addStatic(aCyl(r,r+0.35,tt-b,16),M(tx,(tt+b)/2,tz),WALLC,'plain',0.25);
    addStatic(aCyl(r+0.3,r+0.3,0.5,16),M(tx,H+0.5,tz),DARK);
    const s=aSol(tx-3.6,tx+3.6,b,tt,tz-3.6,tz+3.6,{o:0.001});
    for(let k=0;k<6;k++){ const a=k/6*Math.PI*2+0.3; for(const yy of [H+4,H+9]) if(yy<tt-1.5) aB(tx+Math.cos(a)*(r+0.02),yy,tz+Math.sin(a)*(r+0.02),0.3,1.3,0.3,'#3a3430',-a-Math.PI/2); }
    if(kind==='roof'){
      addStatic(aCyl(r+0.5,r+0.4,0.7,16),M(tx,tt-0.2,tz),DARK);
      addStatic(new THREE.ConeGeometry(r+0.9,7.5,16),M(tx,tt+3.75,tz),'#ffffff','slate');
      s.roof={axis:'x',rh:7.5,sl:7.5/(r+0.9)}; s.o=0.6; s.ridgeTop=tt+7.5;
      aFlag(tx,tt+7.2,tz,tz>cz?'#c8302a':'#2f5f9f');
      AREA_SPOTS.push([tx-4.6,H+0.2,tz,0]);
    } else if(kind==='open'){
      addStatic(aCyl(r+0.5,r+0.4,0.7,16),M(tx,tt-0.2,tz),DARK);
      for(let k=0;k<12;k++){ const a=k/12*Math.PI*2, mx=tx+Math.cos(a)*(r-0.2), mz=tz+Math.sin(a)*(r-0.2);
        aB(mx,tt+0.55,mz,1.1,1.1,0.6,WALLC,-a-Math.PI/2); aSol(mx-0.45,mx+0.45,tt,tt+1.1,mz-0.45,mz+0.45); }
      aFlag(tx,tt,tz,'#f0c040'); aTorch(tx+1.5,tt+1.2,tz); AREA_SPOTS.push([tx+1.2,tt,tz-1.2,2]); AREA_ITEMS.push([2,tx-1.2,tt+0.6,tz+1.2]);
    } else {
      for(let k=0;k<9;k++){ const a=k/9*Math.PI*2, hh=R(0.4,3.2); aB(tx+Math.cos(a)*(r-0.6),tt+hh/2,tz+Math.sin(a)*(r-0.6),1.7,hh,1.2,WALLC,-a-Math.PI/2); }
      for(let k=0;k<7;k++){ const a=R(0,6.28), d=R(5,8), x=tx+Math.cos(a)*d, z=tz+Math.sin(a)*d; if(Math.max(Math.abs(x-cx),Math.abs(z-cz))<Rr) continue;
        addStatic(BOX,M(x,gh(x,z)+0.3,z,R(0,3),R(-0.3,0.3),R(-0.3,0.3),R(0.7,1.4),R(0.5,0.9),R(0.7,1.3)),pick(SV)); }
      AREA_SPOTS.push([tx,tt,tz,1]);
    }
  }
  // gatehouse (west)
  const gx0=cx-Rr-1.4, gx1=cx-Rr+3.0, gt=H+12.5;
  for(const e of [-1,1]){ const z0=e>0?cz+2.6:cz-7.0, z1=e>0?cz+7.0:cz-2.6;
    aBox(gx0,gx1,H-3,gt,z0,z1,WALLC,true,{o:0.001},'plain',0.22);
    aB((gx0+gx1)/2,gt-0.3,(z0+z1)/2,gx1-gx0+0.3,0.3,z1-z0+0.3,DARK);
    for(const [mx,mz] of [[gx0+0.4,z0+0.5],[gx0+0.4,z1-0.5],[gx1-0.4,z0+0.5],[gx1-0.4,z1-0.5],[gx0+0.4,(z0+z1)/2]]){ aB(mx,gt+0.5,mz,0.8,1.0,0.8,WALLC); aSol(mx-0.4,mx+0.4,gt,gt+1,mz-0.4,mz+0.4); }
    aB(gx0-0.06,H+7.2,(z0+z1)/2,0.06,4.2,1.5,'#b8302a'); aB(gx0-0.1,H+7.8,(z0+z1)/2,0.05,0.7,0.7,'#f0c040',Math.PI/4);
    aB(gx0-0.08,H+5.05,(z0+z1)/2,0.05,0.12,1.5,'#f0c040');
    aTorch(gx0-0.35,H+4.2,cz+e*3.3);
    for(let yy=H+3;yy<gt-1;yy+=3.5) aB(gx0-0.02,yy,(z0+z1)/2,0.06,1.2,0.28,'#3a3430');
  }
  aFlag(gx0+1,gt+1,cz+4.8,'#c8302a'); aFlag(gx0+1,gt+1,cz-4.8,'#2f5f9f');
  aBox(cx-Rr-0.6,cx-Rr+T,H+6,top,cz-2.6,cz+2.6,WALLC,true,{o:0.001});
  { const g=new THREE.TorusGeometry(2.55,0.32,6,18,Math.PI); addStatic(g,M(cx-Rr-0.62,H+3.45,cz,Math.PI/2),DARK);
    for(const e of [-1,1]) aB(cx-Rr-0.62,H+1.7,cz+e*2.55,0.4,3.5,0.5,DARK);
    for(let z=cz-2.3;z<=cz+2.3;z+=0.46){ aB(cx-Rr+1.2,H+5.3,z,0.1,1.4,0.1,'#3a3a40'); addStatic(new THREE.ConeGeometry(0.08,0.3,4),M(cx-Rr+1.2,H+4.45,z,0,Math.PI),'#3a3a40'); }
    aB(cx-Rr+1.2,H+5.6,cz,0.1,0.1,4.8,'#3a3a40'); }
  // drawbridge over the moat
  aBox(cx-Rr-10,cx-Rr,H-0.6,H+0.25,cz-2.4,cz+2.4,'#8a6440',true);
  for(let x=cx-Rr-9.8;x<cx-Rr;x+=0.6) aB(x,H+0.26,cz,0.05,0.02,4.8,'#5e4330');
  for(const e of [-1,1]){ aB(cx-Rr-10,H-1.8,cz+e*2.2,0.4,3.6,0.4,'#6e4a2e'); }
  { const cp=[]; for(const e of [-1,1]) cp.push(cx-Rr-1.4,H+7,cz+e*2.3, cx-Rr-9.5,H+0.3,cz+e*2.3);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(cp,3)); scene.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#3a3a40'}))); }
  for(let x=75.5;x<cx-Rr-10;x+=1.3) aB(x,gh(x,cz)+0.04,cz+R(-0.2,0.2),1.1,0.12,3.4,pick(SV));
  for(const e of [-1,1]) aLampPost(cx-Rr-11,cz+e*3.4);
  // moat water
  { const wm=new THREE.MeshPhongMaterial({color:'#5fa8b8',shininess:80,specular:'#e6f6ff',transparent:true,opacity:0.82}), y=H-2.9;
    for(const [x0,x1,z0,z1] of [[cx-26,cx+26,cz+20,cz+26],[cx-26,cx+26,cz-26,cz-20],[cx-26,cx-20,cz-20,cz+20],[cx+20,cx+26,cz-20,cz+20]]){
      const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),wm); m.rotation.x=-Math.PI/2; m.position.set((x0+x1)/2,y,(z0+z1)/2); m.receiveShadow=true; scene.add(m); } }
  // stairs to the wall walk
  for(let i=0;i<17;i++){ const x0=cx-13.8+i*0.75; aBox(x0,x0+0.75,H-0.5,H+0.5*(i+1),cz+Rr-T-2,cz+Rr-T,i%2?'#d3c6ab':'#cbbd9f',true); }
  for(let i=0;i<17;i++){ const x1=cx+1-i*0.75; aBox(x1-0.75,x1,H-0.5,H+0.5*(i+1),cz-Rr+T,cz-Rr+T+2,i%2?'#d3c6ab':'#cbbd9f',true); }
  // breach rubble (south wall)
  for(const xe of [cx+3,cx+9]) for(let k=0;k<3;k++){ const hh=R(0.6,2.4); aB(xe+(xe<cx+5?-1:1)*R(0.3,1.6),top+hh/2,cz-Rr+T/2,R(0.8,1.4),hh,T*0.9,WALLC); }
  for(let k=0;k<12;k++){ const x=cx+R(2.5,9.5), z=cz-Rr+R(-4,5), s=R(0.6,1.5), y=gh(x,z);
    addStatic(BOX,M(x,y+s*0.35,z,R(0,3),R(-0.4,0.4),R(-0.4,0.4),s*1.3,s*0.8,s),pick(SV)); if(s>1.1) aSol(x-s*0.6,x+s*0.6,y-0.5,y+s*0.7,z-s*0.5,z+s*0.5); }
  // wall-walk torches
  for(const [x,z] of [[cx-8,cz+Rr-T+0.3],[cx+8,cz+Rr-T+0.3],[cx-8,cz-Rr+T-0.3],[cx+14,cz-Rr+T-0.3],[cx+Rr-T+0.3,cz-8],[cx+Rr-T+0.3,cz+8]]) aTorch(x,top+0.9,z);
  AREA_SPOTS.push([cx,top,cz+Rr-1.2,1],[cx+Rr-1.2,top,cz,1],[cx-6,top,cz-Rr+1.2,1],[gx0+2.2,gt,cz+4.8,1],[cx-8,H,cz+1,0],[cx-4,H,cz-6,0]);
  AREA_ITEMS.push([2,cx+Rr-1.2,top+0.6,cz+5]);

  // ---- the keep / great hall
  const kx0=cx-2, kx1=cx+13.6, kz0=cz-10, kz1=cz+10, KT=0.8, KH=13, kc='#e6dcc6';
  const kw=(x0,x1,y0,y1,z0,z1)=>aBox(x0,x1,y0,y1,z0,z1,kc,true,{o:0.001},'plain',0.15);
  kw(kx0,kx0+KT,H-1,H+KH,kz0,cz-1.6); kw(kx0,kx0+KT,H-1,H+KH,cz+1.6,kz1); kw(kx0,kx0+KT,H+4.8,H+KH,cz-1.6,cz+1.6);
  kw(kx1-KT,kx1,H-1,H+KH,kz0,kz1); kw(kx0,kx1,H-1,H+KH,kz0,kz0+KT); kw(kx0,kx1,H-1,H+KH,kz1-KT,kz1);
  aBox(kx0+KT,kx1-KT,H+12,H+KH,kz0+KT,kz1-KT,'#7a5a3e',true,{o:0.001});
  aB((kx0+kx1)/2,H+0.6,cz,kx1-kx0+0.3,1.2,kz1-kz0+0.3,DARK);
  for(let i=0;i<20;i++){ const f=Math.floor(rand()*4), t=R(0.1,0.9), y=R(H+1.6,H+12);
    if(f<2) aB(kx0+t*(kx1-kx0),y,f?kz0-0.03:kz1+0.03,R(1,1.8),R(0.45,0.6),0.08,pick(SV)); else aB(f===2?kx1+0.03:kx0-0.03,y,kz0+t*(kz1-kz0),0.08,R(0.45,0.6),R(1,1.8),pick(SV)); }
  for(let x=kx0+0.5;x<kx1;x+=1.6) for(const zz of [kz0+0.35,kz1-0.35]){ aB(x,H+KH+0.5,zz,0.9,1.0,0.6,kc); aSol(x-0.45,x+0.45,H+KH,H+KH+1,zz-0.3,zz+0.3); }
  for(let z=kz0+1.4;z<kz1-0.5;z+=1.6) for(const xx of [kx0+0.35,kx1-0.35]){ aB(xx,H+KH+0.5,z,0.6,1.0,0.9,kc); aSol(xx-0.3,xx+0.3,H+KH,H+KH+1,z-0.45,z+0.45); }
  { const tx=kx1-1.9, tz=kz1-1.9, b=H+KH, t2=b+6;
    addStatic(aCyl(1.8,1.9,6,12),M(tx,b+3,tz),kc); addStatic(new THREE.ConeGeometry(2.3,4.5,12),M(tx,t2+2.25,tz),'#ffffff','slate');
    const s=aSol(tx-1.5,tx+1.5,b,t2,tz-1.5,tz+1.5,{o:0.3,roof:{axis:'x',rh:4.5,sl:4.5/2.3}}); s.ridgeTop=t2+4.5;
    aFlag(tx,t2+4.2,tz,'#f0c040'); aB(tx-1.85,b+3.2,tz,0.06,1.2,0.4,'#3a3430'); }
  // keep door
  { const g=new THREE.TorusGeometry(1.6,0.28,6,16,Math.PI); addStatic(g,M(kx0-0.05,H+3.2,cz,Math.PI/2),DARK);
    for(const e of [-1,1]){ aB(kx0-0.05,H+1.6,cz+e*1.6,0.4,3.2,0.45,DARK); addStatic(BOX,M(kx0+KT+0.7,H+2.2,cz+e*1.95,e*0.9,0,0,1.5,4.4,0.1),'#6e3f24'); }
    aB(kx0-0.06,H+5.6,cz,0.06,0.9,2.4,'#b8302a'); aB(kx0-0.1,H+5.6,cz,0.05,0.5,0.5,'#f0c040',Math.PI/4);
    aKnight(kx0-1.5,H,cz-3.4,-Math.PI/2); aKnight(kx0-1.5,H,cz+3.4,-Math.PI/2); aTorch(kx0-0.3,H+3.3,cz-2.4); aTorch(kx0-0.3,H+3.3,cz+2.4);
    for(const e of [-1,1]){ aB(kx0-1.3,H+0.2,cz+e*7,1.2,0.4,4.5,'#8a5a3c'); for(let k=0;k<10;k++) addStatic(aIco0,M(kx0-1.3+R(-0.45,0.45),H+0.55,cz+e*7+R(-2,2),0,0,0,0.2,0.2,0.2),pick(['#e2553a','#f0b72f','#b66bd8','#f6efe0'])); } }
  // stained glass helper
  const GLASS=['#4f8fe8','#e84f5f','#f0c040','#4fd08a','#b06ae8'];
  const glass=(x,z,y0,y1,axisX,face)=>{ const n=4, h=(y1-y0)/n;
    for(let i=0;i<n;i++)for(let j=0;j<2;j++){ const c=GLASS[Math.floor(rand()*GLASS.length)], y=y0+h*(i+0.5), u=(j-0.5)*0.6;
      if(axisX) aB(x+u,y,z,0.56,h-0.06,0.05,c,0,'glow'); else aB(x,y,z+u,0.05,h-0.06,0.56,c,0,'glow'); }
    if(axisX) aB(x,y1+0.12,z,0.8,0.24,0.05,GLASS[0],0,'glow'); else aB(x,y1+0.12,z,0.05,0.24,0.8,GLASS[0],0,'glow'); };
  for(const x of [kx0+3,kx0+6.6,kx0+10.2,kx0+13.4]){ glass(x,kz1+0.04,H+1.3,H+4.4,true); glass(x,kz1-KT-0.04,H+1.3,H+4.4,true); aB(x,H+1.15,kz1+0.12,1.5,0.2,0.25,DARK); }
  for(const x of [kx0+4,kx0+8,kx0+12]) for(const [z1,z2] of [[kz1+0.04,kz1-KT-0.04],[kz0-0.04,kz0+KT+0.04]]){ glass(x,z1,H+7,H+10.2,true); glass(x,z2,H+7,H+10.2,true); }
  for(const [xx,ry] of [[kx1+0.04,Math.PI/2],[kx1-KT-0.04,-Math.PI/2]]){
    addStatic(new THREE.CircleGeometry(1.9,16),M(xx,H+9,cz,ry),'#4f8fe8','glow');
    for(let k=0;k<8;k++){ const a=k/8*Math.PI*2; addStatic(new THREE.CircleGeometry(0.5,8),M(xx+(ry>0?0.01:-0.01),H+9+Math.sin(a)*1.15,cz+Math.cos(a)*1.15,ry),GLASS[1+k%4],'glow'); }
    addStatic(new THREE.CircleGeometry(0.45,10),M(xx+(ry>0?0.02:-0.02),H+9,cz,ry),'#f0c040','glow'); }
  // interior
  const ix0=kx0+KT, ix1=kx1-KT, iz0=kz0+KT, iz1=kz1-KT;
  aB((ix0+ix1)/2,H+0.03,cz,ix1-ix0,0.06,iz1-iz0,'#d8cbb0');
  for(let x=ix0;x<ix1-0.1;x+=2) for(let z=iz0;z<iz1-0.1;z+=2) if(((x-ix0)/2+(z-iz0)/2)%2<1) aB(x+1,H+0.065,z+1,1.96,0.02,1.96,'#b9aa8c');
  const xd0=ix1-4.6;
  aB((ix0+xd0)/2,H+0.09,cz,xd0-ix0,0.04,2.6,'#a8242a'); for(const e of [-1,1]) aB((ix0+xd0)/2,H+0.1,cz+e*1.15,xd0-ix0,0.04,0.18,'#f0c040');
  for(let i=0;i<3;i++) aBox(xd0+i*0.6,ix1-0.1,H,H+0.3*(i+1),cz-3.2+i*0.5,cz+3.2-i*0.5,i===2?'#a8242a':'#cfc3a8',true);
  { const tx=ix1-1.4, ty=H+0.9;
    aB(tx,ty+0.3,cz,1.3,0.5,1.4,'#d9a636'); aB(tx-0.05,ty+0.6,cz,1.1,0.18,1.2,'#b8242a');
    aB(tx+0.55,ty+1.9,cz,0.3,3.2,1.6,'#d9a636'); aB(tx+0.4,ty+1.8,cz,0.06,2.6,1.2,'#b8242a');
    for(const e of [-1,1]){ aB(tx,ty+0.9,cz+e*0.75,1.2,0.14,0.16,'#d9a636'); addStatic(new THREE.SphereGeometry(0.18,8,6),M(tx+0.55,ty+3.6,cz+e*0.7),'#f0c040'); }
    for(let k=0;k<5;k++) addStatic(new THREE.ConeGeometry(0.12,0.4,4),M(tx+0.55,ty+3.6,cz-0.5+k*0.25),'#f0c040');
    aSol(tx-0.7,tx+0.8,H,ty+0.55,cz-0.8,cz+0.8);
    // tapestry with a crown
    aB(ix1-0.03,H+3,cz,0.05,4.2,4,'#7a1c24'); aB(ix1-0.05,H+3,cz,0.04,3.8,3.6,'#a8242a');
    aB(ix1-0.07,H+3.6,cz,0.04,0.4,1.6,'#f0c040'); for(const u of [-0.7,0,0.7]) addStatic(new THREE.ConeGeometry(0.2,0.6,4),M(ix1-0.07,H+4.05,cz+u),'#f0c040'); }
  for(const px of [kx0+4,kx0+7.4,kx0+10.8]) for(const e of [-1,1]){ const pz=cz+e*4.4;
    addStatic(aCyl(0.45,0.5,11.4,12),M(px,H+5.9,pz),'#ece4d2'); aB(px,H+0.3,pz,1.1,0.6,1.1,DARK); aB(px,H+11.7,pz,1.1,0.5,1.1,DARK);
    aSol(px-0.5,px+0.5,H-0.5,H+12,pz-0.5,pz+0.5); }
  for(let x=ix0+1.2;x<ix1;x+=2.5) aB(x,H+11.75,cz,0.35,0.4,iz1-iz0,'#5e4330');
  // gallery (U-shape) + stairs
  const G=H+5.5, gx=ix0+7.4;
  aBox(gx,ix1,G-0.35,G,iz0,iz0+2.4,'#9a6a40',true); aBox(gx,ix1,G-0.35,G,iz1-2.4,iz1,'#9a6a40',true); aBox(ix1-2.4,ix1,G-0.35,G,iz0+2.4,iz1-2.4,'#9a6a40',true);
  for(let i=0;i<11;i++){ const x0=gx-11*0.62+i*0.62; aBox(x0,x0+0.62,H-0.2,H+0.5*(i+1),iz0,iz0+2.4,i%2?'#b88a5a':'#a8774a',true); }
  const rail=(x0,x1,z0,z1)=>{ aBox(x0,x1,G+0.9,G+1.02,z0,z1,'#5e4330',false); aSol(x0,x1,G,G+1.0,z0,z1);
    const L=Math.max(x1-x0,z1-z0); for(let u=0.2;u<L;u+=0.5){ if(x1-x0>z1-z0) aB(x0+u,G+0.45,(z0+z1)/2,0.07,0.9,0.07,'#d9a636'); else aB((x0+x1)/2,G+0.45,z0+u,0.07,0.9,0.07,'#d9a636'); } };
  rail(gx,ix1-2.4,iz0+2.32,iz0+2.48); rail(gx,ix1-2.4,iz1-2.48,iz1-2.32); rail(ix1-2.48,ix1-2.32,iz0+2.4,iz1-2.4);
  for(let x=gx+1;x<ix1;x+=2.2) for(const zz of [iz0+1.2,iz1-1.2]) aB(x,G-0.7,zz,0.25,0.7,2.3,'#7a5236');
  // banners, sconces, chandeliers, knights
  for(const x of [kx0+2,kx0+6,kx0+10,kx0+14]) for(const [zz,c] of [[iz1-0.04,'#2f5f9f'],[iz0+0.04,'#b8302a']]){
    aB(x,H+9.2,zz,1.1,3.6,0.04,c); aB(x,H+9.6,zz+(zz>cz?-0.03:0.03),0.45,0.45,0.03,'#f0c040',Math.PI/4); aB(x,H+11.05,zz,1.3,0.1,0.1,'#5e4330'); }
  for(const x of [kx0+2.2,kx0+9]) for(const zz of [iz0+0.3,iz1-0.3]) aTorch(x,H+3.3,zz);
  for(const chx of [kx0+5.6,kx0+9.4]){ const cy=H+8.4;
    addStatic(new THREE.TorusGeometry(1.25,0.08,6,24),M(chx,cy,cz,0,Math.PI/2),'#d9a636'); addStatic(new THREE.TorusGeometry(0.6,0.06,6,16),M(chx,cy+0.5,cz,0,Math.PI/2),'#d9a636');
    addStatic(aCyl(0.04,0.04,H+12-cy,4),M(chx,(cy+H+12)/2,cz),'#3a3a40');
    for(let k=0;k<8;k++){ const a=k/8*Math.PI*2, x=chx+Math.cos(a)*1.25, z=cz+Math.sin(a)*1.25; addStatic(aCyl(0.05,0.05,0.3,5),M(x,cy+0.2,z),'#f6efe0'); aFlame(x,cy+0.45,z,k%2===0); }
  }
  aKnight(kx0+8.6,H,cz-2.3,0); aKnight(kx0+8.6,H,cz+2.3,Math.PI);
  OPEN_HOUSES.push({cx:(ix0+ix1)/2,cz,w:ix1-ix0,d:iz1-iz0,groundY:H,wallTop:H+12,kind:'hall',lamp:{x:kx0+7.5,y:H+7,z:cz},spot:[kx0+3,cz+4.2],table:{x:ix1-1.4,y:H+1.45,z:cz}});
  AREA_SPOTS.push([ix1-1.2,G,cz+6,1],[(kx0+kx1)/2,H+KH,cz,2]); AREA_ITEMS.push([2,ix1-1.2,G+0.6,cz-6]);
  // courtyard
  { const wx=cx-7, wz=cz-8, y=H;
    addStatic(aCyl(1.3,1.4,1.0,16),M(wx,y+0.5,wz),'#cdbb98'); addStatic(aCyl(1.1,1.1,0.05,16),M(wx,y+0.85,wz),'#2f5f6f');
    for(const e of [-1.1,1.1]) aB(wx+e,y+1.6,wz,0.15,2.2,0.15,'#6e4a2e'); aB(wx,y+2.7,wz,2.6,0.12,0.12,'#6e4a2e');
    addStatic(new THREE.ConeGeometry(1.9,1.1,4),M(wx,y+3.25,wz,Math.PI/4),'#ffffff','slate'); aSol(wx-1.35,wx+1.35,y-0.5,y+1.0,wz-1.35,wz+1.35); }
  aTreeStatic(cx-11,cz+8.5,1.7,['#5e9e4a','#6aa24a','#4f8a3c']);
  for(const [x,z,hh] of [[cx-12,cz-10,3.2],[cx-10,cz-11.5,1.4],[cx-13.5,cz-8.5,2.2]]){ addStatic(aCyl(0.5,0.55,hh,12),M(x,H+hh/2,z),'#ece4d2'); aB(x,H+0.2,z,1.2,0.4,1.2,DARK); aSol(x-0.55,x+0.55,H-0.5,H+hh,z-0.55,z+0.55); }
  addStatic(aCyl(0.5,0.5,3,12),M(cx-9,H+0.5,cz-6.8,0.4,0,Math.PI/2),'#ece4d2');
  for(const [x,z] of [[cx-4,cz+11],[cx-1,cz+11]]){ addStatic(aCyl(0.1,0.1,1.6,6),M(x,H+0.8,z),'#7a5236'); aB(x,H+1.3,z,0.5,0.7,0.35,'#d9c08a'); aB(x,H+1.3,z,1.4,0.12,0.12,'#7a5236'); addStatic(new THREE.SphereGeometry(0.22,8,6),M(x,H+1.85,z),'#d9c08a'); }
  for(let k=0;k<6;k++){ const x=cx-14.8+R(-0.4,0.4), z=cz+(k<3?1:-1)*(4+k%3*1.2); addStatic(aCyl(0.38,0.38,0.9,10),M(x,H+0.45,z),'#8a5a3c'); aSol(x-0.4,x+0.4,H-0.3,H+0.9,z-0.4,z+0.4); }
  aB(cx-14.9,H+1.0,cz-8.5,0.3,2.0,2.2,'#7a5236'); for(let k=0;k<4;k++) aB(cx-14.7,H+1.2,cz-9.3+k*0.5,0.06,1.9,0.06,'#b8bec8');
  for(let k=0;k<10;k++){ const s=segs[Math.floor(rand()*segs.length)], alongX=s.n[1]!==0, a=alongX?R(s.x0+1,s.x1-1):R(s.z0+1,s.z1-1), y=R(H+0.5,H+6);
    const oc=alongX?(s.n[1]>0?s.z1:s.z0):(s.n[0]>0?s.x1:s.x0), nn=(alongX?s.n[1]:s.n[0])*0.15;
    for(let i=0;i<10;i++){ const da=R(-1.4,1.4), dy=R(-1.8,1.8)-Math.abs(da)*0.3; const gx2=alongX?a+da:oc+nn, gz2=alongX?oc+nn:a+da;
      addStatic(aIco0,M(gx2,y+dy,gz2,R(0,6),0,0,0.45,0.4,0.45),pick(['#4f8a3c','#5e9e4a','#6aa24a'])); } }
  // signpost
  { const x=76.5, z=cz-5, y=gh(x,z); aB(x,y+1,z,0.14,2,0.14,'#6e4a2e'); aB(x+0.5,y+1.8,z,1.4,0.45,0.08,'#c8a070'); aB(x+0.5,y+1.8,z+0.05,0.3,0.25,0.02,'#b8302a'); }
}

// ---------------------------------------------------------------- 🏭 harbor warehouse district
function aContainer(x0,z0,alongX,y0,col,solid=true){
  const L=6.1,W=2.45,Hc=2.6, x1=alongX?x0+L:x0+W, z1=alongX?z0+W:z0+L;
  aBox(x0,x1,y0,y0+Hc,z0,z1,col,solid,{o:0.001});
  const dk=new THREE.Color(col).multiplyScalar(0.78).getStyle(), lt=new THREE.Color(col).lerp(new THREE.Color('#ffffff'),0.15).getStyle();
  for(let t=0.3;t<L-0.2;t+=0.42){ if(alongX){ aB(x0+t,y0+Hc/2,z0-0.03,0.12,Hc-0.25,0.06,dk); aB(x0+t,y0+Hc/2,z1+0.03,0.12,Hc-0.25,0.06,dk); }
    else { aB(x0-0.03,y0+Hc/2,z0+t,0.06,Hc-0.25,0.12,dk); aB(x1+0.03,y0+Hc/2,z0+t,0.06,Hc-0.25,0.12,dk); } }
  if(alongX){ aB((x0+x1)/2,y0+Hc+0.02,(z0+z1)/2,L-0.1,0.04,W-0.1,lt); for(const e of [0.6,1.85]) aB(x1+0.04,y0+Hc/2,z0+e,0.06,Hc-0.3,0.08,'#5a5f6a'); }
  else { aB((x0+x1)/2,y0+Hc+0.02,(z0+z1)/2,W-0.1,0.04,L-0.1,lt); for(const e of [0.6,1.85]) aB(x0+e,y0+Hc/2,z1+0.04,0.08,Hc-0.3,0.06,'#5a5f6a'); }
}
function aShed(x0,x1,z0,z1,h,wallCol,kind){
  const Q=HARBOR.Q, T=0.3, dw=Math.min(6,(x1-x0)-3), dh=5, mx=(x0+x1)/2, wt=Q+h;
  const ws=(a0,a1,b0,b1,y0,y1)=>aBox(a0,a1,y0,y1,b0,b1,wallCol,true,{o:0.001},'plain',0.2);
  ws(x0,mx-dw/2,z0,z0+T,Q,wt); ws(mx+dw/2,x1,z0,z0+T,Q,wt); ws(mx-dw/2,mx+dw/2,z0,z0+T,Q+dh,wt);
  ws(x0,x1,z1-T,z1,Q,wt); ws(x0,x0+T,z0,z1,Q,wt); ws(x1-T,x1,z0,z1,Q,wt);
  const dk=new THREE.Color(wallCol).multiplyScalar(0.85).getStyle();
  for(let x=x0+0.25;x<x1;x+=0.5){ aB(x,(Q+wt)/2,z1+0.03,0.1,h,0.05,dk); if(x<mx-dw/2||x>mx+dw/2) aB(x,(Q+wt)/2,z0-0.03,0.1,h,0.05,dk); else aB(x,(Q+dh+wt)/2,z0-0.03,0.1,wt-Q-dh,0.05,dk); }
  for(let z=z0+0.25;z<z1;z+=0.5){ aB(x0-0.03,(Q+wt)/2,z,0.05,h,0.1,dk); aB(x1+0.03,(Q+wt)/2,z,0.05,h,0.1,dk); }
  const S=z1-z0, rh=S*0.22, g=gableGeom(x1-x0,S,rh,0.4);
  addStatic(g.roof,M(mx,wt,(z0+z1)/2),'#6f8a8f'); addStatic(g.gable,M(mx,wt,(z0+z1)/2),wallCol);
  aSol(x0,x1,wt-0.05,wt,z0,z1,{roof:{axis:'x',rh,sl:g.sl},o:0.4,cx:mx,cz:(z0+z1)/2,ridgeTop:wt+rh});
  aB(mx,Q+dh+0.8,z0-0.08,dw*0.7,1.0,0.08,kind===1?'#c8503a':'#2f6f8f'); aB(mx,Q+dh+0.8,z0-0.12,0.6,0.6,0.02,'#f6efe0');
  aB(mx,Q+0.02,(z0+z1)/2,x1-x0-0.6,0.04,S-0.6,'#a59f92');
  // interior: crate stacks and a rack
  for(let i=0;i<5;i++){ const cx=R(x0+1.2,x1-1.2), cz=R(z1-4,z1-1.2), n=1+Math.floor(rand()*3);
    if(solids.some(o=>!o.wall&&cx>o.minX-0.9&&cx<o.maxX+0.9&&cz>o.minZ-0.9&&cz<o.maxZ+0.9&&o.wallTop<wt-1)) continue;
    for(let k=0;k<n;k++) aB(cx,Q+0.55+k*1.1,cz,1.1,1.1,1.1,pick(['#a8774a','#b88a5a','#93683f']),R(-0.2,0.2));
    aSol(cx-0.6,cx+0.6,Q-0.2,Q+n*1.1,cz-0.6,cz+0.6); }
  for(const e of [-1,1]){ const rx=e<0?x0+0.9:x1-0.9; for(const y of [Q+0.1,Q+1.6,Q+3.1]) aB(rx,y,(z0+z1)/2,1.0,0.1,S-3.5,'#3f6f8f');
    for(const zz of [z0+1.75,z1-1.75]) aB(rx,Q+1.9,zz,0.1,3.8,0.1,'#3f6f8f');
    for(let k=0;k<6;k++) aB(rx,Q+0.45+Math.floor(k/2)*1.5,R(z0+2.3,z1-2.3),0.7,0.6,0.7,pick(['#c8a070','#a8774a','#e0c090']));
    aSol(rx-0.55,rx+0.55,Q-0.2,Q+3.2,z0+1.7,z1-1.7); }
  OPEN_HOUSES.push({cx:mx,cz:(z0+z1)/2,w:x1-x0-2*T,d:S-2*T,groundY:Q,wallTop:wt,kind:'warehouse',lamp:{x:mx,y:wt-1.2,z:(z0+z1)/2},spot:[mx,z1-3]});
  addStatic(new THREE.ConeGeometry(0.4,0.3,10),M(mx,wt-0.4,(z0+z1)/2),'#3a3a40');
}
function buildHarbor(){
  const {Q,x0,x1,z0,z1}=HARBOR, D=SEA+3.6;
  aBox(x0,x1,SEA-5,Q,z0,z1,'#b9b2a2',true,{o:0.001});
  aB((x0+x1)/2,Q-1.6,z0-0.04,x1-x0,2.8,0.1,'#8f887a'); aB(x0-0.04,Q-1.6,(z0+z1)/2,0.1,2.8,z1-z0,'#8f887a');
  aB((x0+x1)/2,Q+0.12,z0+0.2,x1-x0,0.25,0.4,'#e0d8c6');
  for(let x=x0+1;x<x1-1;x+=3) aB(x+0.75,Q+0.015,-89.5,1.5,0.02,0.18,'#f0c040');
  for(let z=z0+1;z<-76;z+=3) aB(45.5,Q+0.015,z+0.75,0.18,0.02,1.5,'#f0c040');
  for(let x=x0+2;x<x1;x+=4){ addStatic(aCyl(0.28,0.32,0.6,10),M(x,Q+0.3,z0+0.7),'#3a3a40'); addStatic(aCyl(0.36,0.36,0.12,10),M(x,Q+0.62,z0+0.7),'#3a3a40'); aSol(x-0.3,x+0.3,Q-0.3,Q+0.6,z0+0.4,z0+1.0);
    addStatic(new THREE.TorusGeometry(0.45,0.16,6,12),M(x+2,Q-1.0,z0-0.2),'#2a2a2e'); }
  aShed(32,45,-74,-62,7,'#d9d4c8',1); aShed(46.5,55.5,-74,-62,6,'#a7c4c8',2);
  // containers
  const CC=['#c8503a','#2f6f8f','#3f8f5a','#e0a030','#d9d4c8','#7a4f9a','#2fa7b8'];
  aContainer(32.5,-78.6,true,Q,CC[0]); aContainer(32.5,-78.6,true,Q+2.6,CC[1]);
  aContainer(39.6,-78.6,true,Q,CC[2]);
  aContainer(49.5,-78.6,true,Q,CC[3]); aContainer(49.5,-78.6,true,Q+2.6,CC[4]); aContainer(49.5,-78.6,true,Q+5.2,CC[5]);
  aContainer(32.5,-84.6,true,Q,CC[6]); aContainer(38.8,-84.6,true,Q,CC[0]); aContainer(38.8,-84.6,true,Q+2.6,CC[2]);
  aContainer(46.2,-88.2,false,Q,CC[1]); aContainer(46.2,-88.2,false,Q+2.6,CC[3]);
  aContainer(49.8,-84.8,true,Q,CC[4]);
  // gantry crane
  { const Y='#e8b030';
    for(const [lx,lz] of [[36,-95],[44,-95],[36,-90],[44,-90]]){ aBox(lx-0.45,lx+0.45,Q,Q+15,lz-0.45,lz+0.45,Y,true,{o:0.001}); }
    for(const lz of [-95,-90]){ aB(40,Q+15,lz,8.9,0.7,0.7,Y); aB(40,Q+7,lz,8,0.4,0.4,Y); }
    for(const lx of [36,44]) aB(lx,Q+15,-92.5,0.7,0.7,5.9,Y);
    for(const lx of [36,44]) for(const e of [-1,1]) addStatic(BOX,M(lx,Q+3.8,-92.5,0,e*0.95,0,0.25,7,0.25),Y);
    aBox(35.4,44.6,Q+15.3,Q+18,-96,-89,'#d9d4c8',true,{o:0.001}); aB(40,Q+16.8,-89-0.04,6,0.9,0.06,'#34505c');
    aBox(39.3,40.7,Q+16.2,Q+17,-112,-96,Y,true); for(let z=-111;z<-96;z+=1.6) addStatic(BOX,M(40,Q+16.6,z,0,0,0.9,0.1,1.2,0.1),'#c8902a');
    const tz=-105.5; aB(40,Q+15.8,tz,1.6,0.6,1.6,'#3a3a40');
    const lp=[39.6,Q+15.5,tz, 39.6,7.9,tz, 40.4,Q+15.5,tz, 40.4,7.9,tz, 40,Q+18,-92.5, 40,Q+17,-112];
    const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3)); scene.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#2a2a2e'})));
    aContainer(36.95,tz-1.22,true,5.3,'#c8503a');
    AREA_SPOTS.push([40,Q+17,-104,2],[40,Q+18,-92.5,1]); AREA_ITEMS.push([2,40,Q+17.6,-110]); }
  // cargo ship
  { const hz0=-106.5, hz1=-99.5, hx0=32, hx1=56;
    aBox(hx0,hx1,SEA-3,D,hz0,hz1,'#2a3a55',true,{o:0.001});
    aB((hx0+hx1)/2,SEA-1.2,(hz0+hz1)/2,hx1-hx0+0.08,3.6,hz1-hz0+0.08,'#b8402e');
    aB((hx0+hx1)/2,D-0.5,(hz0+hz1)/2,hx1-hx0+0.1,0.25,hz1-hz0+0.1,'#f6f0e4');
    const sh=new THREE.Shape(); sh.moveTo(0,-3.5); sh.lineTo(4.2,0); sh.lineTo(0,3.5); sh.closePath();
    const bow=new THREE.ExtrudeGeometry(sh,{depth:D-(SEA-3),bevelEnabled:false}); bow.rotateX(-Math.PI/2);
    addStatic(bow,M(hx1,SEA-3,(hz0+hz1)/2),'#2a3a55'); aSol(hx1,hx1+2.4,SEA-3,D,-104.6,-101.4);
    aB((hx0+hx1)/2,D+0.02,(hz0+hz1)/2,hx1-hx0-0.3,0.04,hz1-hz0-0.3,'#7a8f7a');
    for(const [a0,a1] of [[hx0,49.5],[51.5,hx1]]){ aBox(a0,a1,D,D+0.9,hz1-0.15,hz1,'#e9e4d8',true); }
    aBox(hx0,hx1,D,D+0.9,hz0,hz0+0.15,'#e9e4d8',true); aBox(hx0,hx0+0.15,D,D+0.9,hz0,hz1,'#e9e4d8',true);
    aBox(33,39,D,D+6.5,-105.8,-100.2,'#f4f1ea',true,{o:0.001});
    for(const zz of [-105.84,-100.16]) aB(36,D+5.2,zz,5.4,0.8,0.04,'#2c3e50'); aB(39.04,D+5.2,-103,0.04,0.8,5,'#2c3e50');
    for(const zz of [-105.84,-100.16]) for(const yy of [D+1.6,D+3.4]) for(let x=33.8;x<39;x+=1.3) aB(x,yy,zz,0.6,0.6,0.04,'#34505c');
    addStatic(aCyl(1.1,1.2,4,14),M(35.4,D+8.5,-103),'#c8402e'); addStatic(aCyl(1.12,1.12,0.8,14),M(35.4,D+10.1,-103),'#2a2a2e'); aSol(34.4,36.4,D+6.5,D+10.5,-104,-102);
    addStatic(aCyl(0.08,0.08,4,6),M(37.6,D+8.5,-103),'#3a3a40'); aB(37.6,D+10.2,-103,0.1,0.1,1.6,'#3a3a40');
    addStatic(aCyl(0.1,0.12,7,6),M(54,D+3.5,-103),'#e9e4d8'); aFlag(54,D+6.6,-103,'#2fa7b8',Math.PI);
    for(const zz of [-105.86,-100.14]) addStatic(new THREE.TorusGeometry(0.32,0.09,6,12),M(37,D+2.5,zz),'#e2553a');
    aContainer(41,-104.2,true,D,'#c8503a'); aContainer(47.5,-104.2,true,D,'#2fa7b8'); aContainer(47.5,-104.2,true,D+2.6,'#e0a030');
    for(const [za,za2,yt] of [[-99.6,-98.4,D+0.25],[-98.4,-97.2,(Q+D)/2],[-97.2,z0,Q-0.1]]) aBox(49.6,51.4,yt-0.25,yt,za,za2,'#8a6440',true);
    const rp=[]; for(const x of [49.6,51.4]) rp.push(x,D+1.2,-99.6, x,Q+0.9,z0);
    for(const [bx2,bz2,tx,tz2] of [[34,-95.3,33,-99.5],[54,-95.3,55,-99.5]]) rp.push(bx2,Q+0.5,bz2, tx,D+0.5,tz2);
    const rg=new THREE.BufferGeometry(); rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3)); scene.add(new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:'#6e4a2e'})));
    AREA_SPOTS.push([44,D,-102,1],[36,D+6.5,-103,2]); AREA_ITEMS.push([0,52,D+0.5,-101]); }
  // yard props
  { const fx=47.6, fz=-80.4; aB(fx,Q+0.7,fz,1.2,0.9,2,'#e0a030'); aB(fx,Q+1.5,fz+0.3,1.1,0.8,1.0,'#34505c'); aB(fx,Q+1.6,fz-1.1,1.2,2.6,0.15,'#3a3a40');
    for(const e of [-0.35,0.35]) aB(fx+e,Q+0.12,fz-1.7,0.12,0.06,1.2,'#5a5f6a'); aSol(fx-0.6,fx+0.6,Q-0.2,Q+1.2,fz-1.2,fz+1.0); }
  for(let k=0;k<6;k++){ const x=R(33,55), z=R(-88.5,-86.5); if(solids.some(o=>x>o.minX-0.6&&x<o.maxX+0.6&&z>o.minZ-0.6&&z<o.maxZ+0.6&&o.wallTop>Q+0.3)) continue;
    addStatic(aCyl(0.32,0.32,0.95,10),M(x,Q+0.47,z),pick(['#2f6f8f','#c8503a','#3f8f5a'])); aSol(x-0.33,x+0.33,Q-0.2,Q+0.95,z-0.33,z+0.33); }
  for(let k=0;k<5;k++){ const x=R(33,44), z=R(-75.6,-74.6); aB(x,Q+0.08,z,1.2,0.16,1.0,'#b88a5a'); }
  aBox(52.5,55.5,Q,Q+2.8,-90.5,-87.6,'#f4f1ea',true,{o:0.001}); aB(54,Q+2.95,-89,3.4,0.25,3.3,'#2f6f8f'); aB(52.46,Q+1.7,-89,0.04,0.8,1.8,'#34505c');
  aFlag(55.5,Q+3,-87.4,'#e2553a');
  for(const [x,z] of [[31.6,-75.5],[55.4,-75.5],[45.8,-63.2],[31.6,-90]]) aLampPost(x,z);
  AREA_SPOTS.push([35.5,Q+5.2,-77.4,1],[52.5,Q+7.8,-77.4,2],[43,Q,-80.5,0],[34,Q,-87.5,0]);
}

// ---------------------------------------------------------------- ⛏ cave
let CAVE_CHEST=null;
function buildCave(){
  const F=CAVE.F, rooms=CAVE.rooms, GX0=-154, GX1=-118, GZ0=-93, GZ1=-36, NXc=GX1-GX0, NZc=GZ1-GZ0;
  const openR=[], wallH=[];
  for(let j=0;j<NZc;j++){ openR.push([]); wallH.push([]); for(let i=0;i<NXc;i++){ const x=GX0+i+0.5, z=GZ0+j+0.5; openR[j].push(rooms.find(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1)||null); wallH[j].push(0); } }
  for(let j=0;j<NZc;j++)for(let i=0;i<NXc;i++){ if(openR[j][i]) continue; let m=0;
    for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){ const r=openR[j+dj]&&openR[j+dj][i+di]; if(r&&r.h>m) m=r.h; } wallH[j][i]=m; }
  const RK=['#4a433b','#544c43','#3f3933'];
  for(let j=0;j<NZc;j++){ let i=0; while(i<NXc){ const hh=wallH[j][i]; if(!hh){ i++; continue; } let k=i; while(k<NXc&&wallH[j][k]===hh) k++;
      aBox(GX0+i,GX0+k,F-1.5,F+hh+1.6,GZ0+j,GZ0+j+1,pick(RK),true,{o:0.001}); i=k; } }
  for(const r of rooms) aBox(r.x0,r.x1,F+r.h,F+r.h+1.6,r.z0,r.z1,'#3a342e',true,{o:0.001});
  // inner rock bumps, stalactites, stalagmites
  for(let j=1;j<NZc-1;j++)for(let i=1;i<NXc-1;i++){ const r=openR[j][i]; if(!r) continue;
    const nearWall=!openR[j][i+1]||!openR[j][i-1]||!openR[j+1][i]||!openR[j-1][i];
    const x=GX0+i+0.5, z=GZ0+j+0.5;
    if(nearWall&&rand()<0.35){ let ox=0,oz=0; if(!openR[j][i+1]) ox=1; else if(!openR[j][i-1]) ox=-1; else if(!openR[j+1][i]) oz=1; else oz=-1;
      const s=R(0.8,1.6); addStatic(aIco0,M(x+ox*0.9,F+R(0.3,r.h-0.8),z+oz*0.9,R(0,6),R(0,1),0,s,s*R(0.8,1.4),s),pick(['#5e564c','#4f4840','#675e52'])); }
    if(rand()<0.06){ const L=R(0.6,2.2); addStatic(new THREE.ConeGeometry(R(0.15,0.4),L,6),M(x,F+r.h-L/2+0.05,z,0,Math.PI),pick(['#7a7064','#6a6155'])); }
    if(nearWall&&rand()<0.05&&Math.hypot((x-CAVE.lx)/5,(z-CAVE.lz)/6.5)>1.35){ const L=R(0.6,1.8), rr=R(0.25,0.5); addStatic(new THREE.ConeGeometry(rr,L,6),M(x,F+L/2,z),'#7a7064'); aSol(x-rr*0.7,x+rr*0.7,F-0.5,F+L*0.6,z-rr*0.7,z+rr*0.7); }
  }
  // exterior crag
  const isW=(i,j)=>j>=0&&j<NZc&&i>=0&&i<NXc&&(wallH[j][i]>0||openR[j][i]);
  for(let j=0;j<NZc;j++)for(let i=0;i<NXc;i++){ const hh=wallH[j][i]; if(!hh) continue; const x=GX0+i+0.5, z=GZ0+j+0.5;
    let ox=0,oz=0; if(!isW(i+1,j)) ox=1; else if(!isW(i-1,j)) ox=-1; else if(!isW(i,j+1)) oz=1; else if(!isW(i,j-1)) oz=-1;
    if((ox||oz)&&rand()<0.3&&!(x>-124&&Math.abs(z+72.5)<6.5)){ const s=R(2.2,3.8); addStatic(aIco,M(x+ox*1.0,F+R(1.5,hh),z+oz*1.0,R(0,6),R(-0.3,0.3),0,s,s*R(1.1,1.8),s),pick(ROCKC),'plain',0.25); }
    if(rand()<0.07){ const s=R(2,3.4); addStatic(aIco,M(x,F+hh+1.6+R(0,0.4),z,R(0,6),0,0,s,s*R(0.4,0.8),s),pick(ROCKC));
      if(rand()<0.5) addStatic(aIco0,M(x+R(-1,1),F+hh+1.6+s*0.6,z+R(-1,1),0,0,0,0.9,0.6,0.9),pick(['#6aa24a','#5e9e4a'])); }
  }
  for(const r of rooms) for(let k=0;k<(r.x1-r.x0)*(r.z1-r.z0)/18;k++){ const x=R(r.x0,r.x1), z=R(r.z0,r.z1), s=R(2,3.5);
    addStatic(aIco,M(x,F+r.h+1.6+R(0,0.3),z,R(0,6),0,0,s,s*R(0.3,0.7),s),pick(ROCKC)); if(rand()<0.3) addStatic(aIco0,M(x,F+r.h+1.6+s*0.5,z,0,0,0,1,0.6,1),'#6aa24a'); }
  addStatic(aIco,M(-118.3,F+6.6,-72.5,0,0,0,2.6,2.1,5.2),ROCKC[0]); addStatic(aIco,M(-118.6,F+3.5,-77.6,0,0,0,2.2,3.5,2.0),ROCKC[1]); addStatic(aIco,M(-118.6,F+3.5,-67.4,0,0,0,2.2,3.5,2.0),ROCKC[3]);
  // entrance: rails, minecart, timber frames, lanterns, sign
  for(const e of [-0.5,0.5]) aB(-125.5,F+0.08,-72.5+e,13,0.08,0.08,'#6a6a70');
  for(let x=-131.5;x<-119.5;x+=0.8) aB(x,F+0.04,-72.5,0.25,0.06,1.4,'#5e4330');
  aB(-127,F+0.75,-72.5,1.8,1.0,1.2,'#6e4a2e'); aB(-127,F+1.28,-72.5,1.6,0.1,1.0,'#3a342e');
  for(let k=0;k<5;k++) addStatic(aIco0,M(-127+R(-0.6,0.6),F+1.4,-72.5+R(-0.4,0.4),0,0,0,0.25,0.2,0.25),'#7fe8ff','glow');
  for(const a of [-0.6,0.6]) for(const b of [-0.45,0.45]) addStatic(aCyl(0.2,0.2,0.1,10),M(-127+a,F+0.22,-72.5+b,0,Math.PI/2),'#3a3a40');
  aSol(-128,-126,F-0.3,F+1.3,-73.2,-71.8);
  for(const x of [-121,-125,-129]){ for(const e of [-1,1]) aB(x,F+2.2,-72.5+e*2.3,0.3,4.4,0.3,'#5e4330'); aB(x,F+4.4,-72.5,0.32,0.32,4.9,'#5e4330'); aFlame(x+0.4,F+3.7,-72.5,false); }
  for(const z of [-58,-54.5]){ for(const e of [-1,1]) aB(-143.5+e*2.3,F+2.1,z,0.3,4.2,0.3,'#5e4330'); aB(-143.5,F+4.2,z,4.9,0.32,0.32,'#5e4330'); aFlame(-143.5,F+3.5,z+0.3,false); }
  { const x=-116.6, z=-77.2, y=gh(x,z); aB(x,y+1,z,0.14,2,0.14,'#6e4a2e'); aB(x,y+1.8,z,0.08,0.5,1.5,'#c8a070',0); aB(x-0.05,y+1.8,z,0.02,0.25,0.25,'#3a3430'); aFlame(-118,F+4.0,-69.8); }
  // underground lake
  { const m=new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshPhongMaterial({color:'#2a86b0',emissive:'#0c4a70',shininess:90,specular:'#bfe9ff',transparent:true,opacity:0.86}));
    m.rotation.x=-Math.PI/2; m.scale.set(6.6,8.6,1); m.position.set(CAVE.lx,F-0.45,CAVE.lz); scene.add(m);
    for(const [x,z] of [[-142,-70],[-140.6,-72.2],[-142.4,-74.6]]){ addStatic(aIco0,M(x,F-0.6,z,R(0,3),0,0,0.9,0.5,0.9),'#5e564c'); aSol(x-0.7,x+0.7,F-2,F-0.25,z-0.7,z+0.7); } }
  // glowing mushrooms + crystals
  const mush=(x,z,s)=>{ const y=gh(x,z); addStatic(aCyl(0.05*s,0.07*s,0.35*s,5),M(x,y+0.17*s,z),'#e8f0e8'); addStatic(new THREE.SphereGeometry(0.2*s,8,4,0,Math.PI*2,0,Math.PI/2),M(x,y+0.33*s,z),pick(['#5fe8d8','#7fc8ff','#a0ffb0']),'glow'); };
  for(let k=0;k<60;k++){ const r=pick(rooms), x=R(r.x0+0.4,r.x1-0.4), z=R(r.z0+0.4,r.z1-0.4); if(Math.hypot((x-CAVE.lx)/5,(z-CAVE.lz)/6.5)<1.3) continue;
    const near=x-r.x0<1.4||r.x1-x<1.4||z-r.z0<1.4||r.z1-z<1.4; if(!near&&rand()<0.8) continue; for(let q=0;q<3;q++) mush(x+R(-0.4,0.4),z+R(-0.4,0.4),R(0.7,1.6)); }
  const CR=['#7fe8ff','#b48cff','#ff8fd8','#8fffcf'];
  const crystal=(x,y,z,s,col,down)=>{ const n=3+Math.floor(rand()*4); for(let q=0;q<n;q++) addStatic(aIco0,M(x+R(-0.3,0.3)*s,y+(down?-0.5:0.5)*s,z+R(-0.3,0.3)*s,R(0,6),R(-0.45,0.45),R(-0.45,0.45),0.22*s,R(0.8,1.5)*s,0.22*s),col,'glow'); };
  { const r=rooms[3];
    for(let k=0;k<26;k++){ const side=Math.floor(rand()*5), col=pick(CR); let x,z,y=F,down=false;
      if(side===0){ x=r.x0+0.4; z=R(r.z0+1,r.z1-1); } else if(side===1){ x=r.x1-0.4; z=R(r.z0+1,r.z1-1); } else if(side===2){ z=r.z0+0.4; x=R(r.x0+1,r.x1-1); } else if(side===3){ z=r.z1-0.4; x=R(r.x0+1,r.x1-1); }
      else { x=R(r.x0+1,r.x1-1); z=R(r.z0+1,r.z1-1); y=F+r.h; down=true; }
      if(!down&&rand()<0.4) y=F+R(1,r.h-2); crystal(x,y,z,R(0.9,2.0),col,down); }
    for(const [x,z] of [[-140,-46],[-145,-42.5],[-139,-49.5]]){ crystal(x,F,z,2.6,pick(CR)); aSol(x-0.5,x+0.5,F-0.5,F+2.5,z-0.5,z+0.5); }
    // treasure chest
    const cx=-148.4, cz=-45.5; aB(cx,F+0.25,cz,1.8,0.5,2.4,'#5e564c');
    aB(cx,F+0.95,cz,1.0,0.9,1.6,'#8a5a3c'); for(const e of [-0.55,0,0.55]) aB(cx,F+0.95,cz+e,1.04,0.94,0.12,'#d9a636');
    addStatic(BOX,M(cx-0.55,F+1.75,cz,0,0,0.55,0.12,0.9,1.6),'#8a5a3c'); addStatic(BOX,M(cx-0.5,F+1.75,cz,0,0,0.55,0.14,0.94,0.14),'#d9a636');
    for(let k=0;k<14;k++) addStatic(new THREE.CylinderGeometry(0.11,0.11,0.03,8),M(cx+R(-0.35,0.35),F+1.42+R(0,0.12),cz+R(-0.6,0.6),0,R(-0.5,0.5),R(-0.5,0.5)),'#ffd84a','glow');
    for(let k=0;k<10;k++) addStatic(new THREE.CylinderGeometry(0.11,0.11,0.03,8),M(cx+R(0.6,1.4),F+0.52,cz+R(-1,1),0,R(-0.3,0.3)),'#ffd84a','glow');
    aSol(cx-0.55,cx+0.55,F-0.3,F+1.4,cz-0.85,cz+0.85);
    CAVE_CHEST={x:cx,z:cz,done:false};
    AREA_SPOTS.push([cx+1.4,F,cz+1.4,3],[-143,F,-45,1]); AREA_ITEMS.push([2,cx+1.6,F+0.6,cz-1.4],[2,-136.5,F+0.6,-40.5]); }
  AREA_SPOTS.push([-134,F,-64,1],[-148,F,-62,0]);
  for(const r of rooms) OPEN_HOUSES.push({cx:(r.x0+r.x1)/2,cz:(r.z0+r.z1)/2,w:r.x1-r.x0,d:r.z1-r.z0,groundY:F-1.2,wallTop:F+r.h,kind:'cave'});
}

// ---------------------------------------------------------------- 🌲 valley (early: solids & water)
let RIVER_TEX=null;
function bridgeEnds(x){ const zc=valZ(x); const rim=s=>{ let z=zc+s*4.5; for(let i=0;i<30;i++){ const h0=gh(x,z), h1=gh(x,z+s); if(h1-h0<0.3&&Math.abs(z-zc)>6) break; z+=s; } return z+s*1.2; }; return [rim(-1),rim(1)]; }
function buildValley(){
  // river
  { const tex=waterTex.clone(); tex.needsUpdate=true; tex.wrapS=tex.wrapT=THREE.RepeatWrapping; RIVER_TEX=tex;
    const pos=[],uv=[]; let v=0, prev=null;
    for(let x=VAL.x0-12;x<=VAL.x1+12;x+=1){ const zc=valZ(x), y=valF(x)+0.45, row=[[x,y,zc-3.9],[x,y,zc+3.9]];
      if(prev){ const v0=v; v+=Math.hypot(1,zc-prev.zc)/5; const a=prev.row, b=row;
        pos.push(...a[0],...a[1],...b[1],...a[0],...b[1],...b[0]); uv.push(0,v0,1,v0,1,v,0,v0,1,v,0,v); }
      prev={row,zc}; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshPhongMaterial({color:'#4aa0c8',map:tex,transparent:true,opacity:0.9,shininess:80,specular:'#ffffff',side:THREE.DoubleSide})); m.receiveShadow=true; scene.add(m); }
  // log bridge
  { const x=-15, [za,zb]=bridgeEnds(x), ha=gh(x,za), hb=gh(x,zb), n=Math.ceil(zb-za);
    for(let i=0;i<n;i++){ const t=(i+0.5)/n, z=za+(zb-za)*t, y=ha+(hb-ha)*t+0.3; aSol(x-1.3,x+1.3,y-0.5,y,z-0.5,z+0.5); }
    for(let z=za;z<zb;z+=0.45){ const t=(z-za)/(zb-za), y=ha+(hb-ha)*t+0.3; addStatic(aCyl(0.16,0.16,2.8,6),M(x,y-0.12,z+0.2,0,0,Math.PI/2),pick(['#9a6a40','#8a5a3c','#a8774a'])); }
    const posts=[]; for(let z=za;z<=zb+0.01;z+=(zb-za)/6) posts.push(z);
    for(const e of [-1,1]){ for(const z of posts){ const t=(z-za)/(zb-za), y=ha+(hb-ha)*t+0.3; addStatic(aCyl(0.1,0.12,1.3,6),M(x+e*1.3,y+0.6,z),'#6e4a2e'); }
      const dz=zb-za, dy=hb-ha, L=Math.hypot(dz,dy); addStatic(aCyl(0.08,0.08,L,6),M(x+e*1.3,(ha+hb)/2+1.3,(za+zb)/2,0,Math.atan2(dz,dy)),'#7a5236'); }
    for(const t of [0.33,0.67]){ const z=za+(zb-za)*t, y=ha+(hb-ha)*t+0.3, fl=gh(x,z);
      for(const e of [-1,1]){ addStatic(aCyl(0.2,0.24,y-fl+1,7),M(x+e*1.1,(y+fl)/2-0.5,z),'#6e4a2e'); aSol(x+e*1.1-0.22,x+e*1.1+0.22,fl-1,y-0.55,z-0.22,z+0.22); }
      addStatic(BOX,M(x,(y+fl)/2,z,0,0,Math.atan2(y-fl,2.2),0.14,Math.hypot(y-fl,2.2),0.14),'#7a5236'); }
    AREA_SPOTS.push([x,ha+(hb-ha)*0.5+0.3,(za+zb)/2,1]); }
  // fallen giant tree
  { const x=36, [za,zb]=bridgeEnds(x), ha=gh(x,za)+0.55, hb=gh(x,zb)+0.55, n=Math.ceil(zb-za);
    const dz=zb-za, dy=hb-ha, L=Math.hypot(dz,dy);
    addStatic(aCyl(0.85,0.95,L+1.5,12),M(x,(ha+hb)/2,(za+zb)/2,0,Math.atan2(dz,dy)),'#6e4a2e');
    for(let i=0;i<n;i++){ const t=(i+0.5)/n, z=za+dz*t, y=ha+dy*t+0.8; aSol(x-0.75,x+0.75,y-0.6,y,z-0.5,z+0.5);
      if(rand()<0.4) addStatic(aIco0,M(x+R(-0.3,0.3),y+0.05,z,R(0,6),0,0,0.5,0.18,0.6),pick(['#6aa24a','#5e9e4a'])); }
    for(let k=0;k<9;k++) addStatic(aIco0,M(x+R(-1.6,1.6),ha+R(-0.5,1.6),za-0.6+R(-0.6,0.4),R(0,6),0,0,R(0.5,1),R(0.4,0.9),R(0.3,0.6)),'#6e4a2e');
    for(let k=0;k<3;k++){ const t=R(0.2,0.8), z=za+dz*t, y=ha+dy*t; addStatic(aCyl(0.12,0.2,1.6,6),M(x+(k%2?1:-1)*0.9,y+0.5,z,0,0,(k%2?-1:1)*0.9),'#6e4a2e'); }
    AREA_ITEMS.push([1,x,ha+dy*0.5+1.4,(za+zb)/2]); }
  // stepping stones
  { const x=-40, zc=valZ(x), F=valF(x); for(let z=zc-3.6;z<=zc+3.7;z+=1.45){ const xx=x+R(-0.3,0.3); addStatic(aIco0,M(xx,F+0.45,z,R(0,3),0,0,0.75,0.4,0.7),pick(['#bfb6a0','#a89f8a'])); aSol(xx-0.55,xx+0.55,F-1,F+0.75,z-0.55,z+0.55); } }
  // river rocks & reeds
  for(let k=0;k<70;k++){ const x=R(VAL.x0+6,VAL.x1-6), zc=valZ(x), z=zc+(rand()<0.5?-1:1)*R(3.4,6.5), y=gh(x,z), s=R(0.4,1.4);
    if(Math.abs(x+15)<3||Math.abs(x-36)<3) continue;
    if(rand()<0.6){ addStatic(aIco0,M(x,y+s*0.2,z,R(0,6),0,0,s*1.3,s*0.7,s),pick(['#bfb6a0','#a89f8a','#9a917e'])); if(s>1.1) aSol(x-s*0.8,x+s*0.8,y-0.5,y+s*0.6,z-s*0.7,z+s*0.7); }
    else for(let q=0;q<5;q++) addStatic(new THREE.ConeGeometry(0.06,R(0.8,1.4),4),M(x+R(-0.4,0.4),y+0.5,z+R(-0.4,0.4),0,R(-0.2,0.2),R(-0.2,0.2)),pick(['#6a9444','#7fa850'])); }
  // treehouse
  { const tx=14, tz=126, g=gh(tx,tz), PF=g+8.6;
    addStatic(aCyl(0.95,1.35,16,12),M(tx,g+8,tz),'#6e4a2e'); aSol(tx-0.9,tx+0.9,g-1,g+16,tz-0.9,tz+0.9);
    for(let k=0;k<5;k++){ const a=k/5*6.28; addStatic(aIco0,M(tx+Math.cos(a)*1.4,g+0.2,tz+Math.sin(a)*1.4,a,0,0,0.9,0.5,0.5),'#5e4330'); }
    aB(tx,PF-0.15,tz,6.4,0.3,6.4,'#a8774a'); aSol(tx-3.2,tx+3.2,PF-0.45,PF,tz-3.2,tz+3.2);
    for(let x=tx-3.1;x<tx+3.2;x+=0.45) aB(x,PF+0.005,tz,0.05,0.01,6.3,'#8a6440');
    const rl=(x0,x1,z0,z1)=>{ aB((x0+x1)/2,PF+0.95,(z0+z1)/2,x1-x0,0.1,z1-z0,'#7a5236'); aSol(x0,x1,PF,PF+1.0,z0,z1);
      const L=Math.max(x1-x0,z1-z0); for(let u=0;u<=L;u+=0.7){ if(x1-x0>z1-z0) aB(x0+u,PF+0.5,(z0+z1)/2,0.09,0.95,0.09,'#7a5236'); else aB((x0+x1)/2,PF+0.5,z0+u,0.09,0.95,0.09,'#7a5236'); } };
    rl(tx-3.2,tx+3.2,tz-3.2,tz-3.05); rl(tx-3.2,tx+3.2,tz+3.05,tz+3.2); rl(tx-3.2,tx-3.05,tz-3.2,tz+3.2); rl(tx+3.05,tx+3.2,tz-3.2,tz-1.1); rl(tx+3.05,tx+3.2,tz+1.1,tz+3.2);
    for(let y=g+0.5;y<PF;y+=0.45) aB(tx+1.25,y,tz,0.12,0.08,0.8,'#8a6440'); for(const e of [-0.4,0.4]) aB(tx+1.25,(g+PF)/2,tz+e,0.08,PF-g,0.08,'#7a5236');
    aBox(tx-3.1,tx-2.8,PF,PF+2.6,tz-3,tz+3,'#9a6a40',true); aB(tx-2.0,PF+2.75,tz,2.6,0.2,6.6,'#c8643b'); aSol(tx-3.2,tx-0.8,PF+2.55,PF+2.85,tz-3.3,tz+3.3);
    for(const e of [-2.8,2.8]) aB(tx-1.0,PF+1.35,tz+e,0.14,2.7,0.14,'#7a5236');
    aB(tx+2.6,PF+1.4,tz+2.6,0.08,0.8,0.08,'#3a3a40'); aFlame(tx+2.6,PF+1.9,tz+2.6);
    for(let k=0;k<9;k++){ const a=R(0,6.28), r=R(0.5,3.2); addStatic(aIco0,M(tx+Math.cos(a)*r,g+R(12.5,17.5),tz+Math.sin(a)*r,R(0,6),0,0,R(2.2,3.6),R(1.8,2.8),R(2.2,3.6)),pick(['#4f7f3c','#5b8b42','#6aa24a'])); }
    for(let k=0;k<4;k++){ const a=k*1.57+0.5; addStatic(aCyl(0.15,0.3,4,6),M(tx+Math.cos(a)*1.6,g+12,tz+Math.sin(a)*1.6,0,Math.sin(a)*0.9,-Math.cos(a)*0.9),'#6e4a2e'); }
    AREA_SPOTS.push([tx-1.5,PF,tz-1.5,2]); AREA_ITEMS.push([2,tx+1.5,PF+0.6,tz-2]); }
  // woodcutter's cabin
  { const s=addHouse(-44,120,7,6,3.6,{doorFace:2,open:true,wall:'#a8774a'}); const h=OPEN_HOUSES[OPEN_HOUSES.length-1]; h.kind='home'; furnish(h); decorHouse(s,'timber',2,h.groundY);
    for(let r=0;r<3;r++)for(let k=0;k<5-r;k++) addStatic(aCyl(0.22,0.22,1.6,8),M(-48.6,h.groundY+0.25+r*0.4,117.8+k*0.46+r*0.23,0,Math.PI/2),pick(['#9a6a40','#8a5a3c']));
    aSol(-49.4,-47.8,h.groundY-0.5,h.groundY+1.2,117.4,120.2);
    const sx=-40, sz=117; addStatic(aCyl(0.5,0.55,0.7,10),M(sx,gh(sx,sz)+0.35,sz),'#9a6a40'); addStatic(BOX,M(sx+0.1,gh(sx,sz)+0.95,sz,0,0,0.4,0.08,0.7,0.08),'#7a5236'); }
  // stumps and fallen logs in the woods
  for(let k=0;k<26;k++){ const x=R(-52,56), z=R(118,163); if(Math.abs(z-valZ(x))<9||Math.hypot(x-14,z-126)<6||Math.hypot(x+44,z-120)<7||Math.hypot(x-TW.x,z-TW.z)<15) continue;
    const y=gh(x,z); if(Math.abs(gh(x+1.5,z)-y)>1) continue;
    if(k%2){ addStatic(aCyl(0.4,0.5,0.6,9),M(x,y+0.3,z),'#8a5a3c'); addStatic(aCyl(0.38,0.38,0.02,9),M(x,y+0.61,z),'#d9b98a'); aSol(x-0.4,x+0.4,y-0.3,y+0.6,z-0.4,z+0.4); }
    else { const L=R(3,5); addStatic(aCyl(0.35,0.4,L,9),M(x,y+0.3,z,0,0,Math.PI/2),'#7a5236'); aSol(x-L/2,x+L/2,y-0.3,y+0.65,z-0.38,z+0.38);
      for(let q=0;q<3;q++) addStatic(aIco0,M(x+R(-L/2,L/2),y+0.6,z,0,0,0,0.35,0.15,0.35),'#6aa24a'); } }
  for(let k=0;k<40;k++){ const x=R(-52,56), z=R(118,163), y=gh(x,z); if(Math.abs(z-valZ(x))<5) continue;
    for(let q=0;q<3;q++){ const s=R(0.5,1.2), mx=x+R(-0.5,0.5), mz=z+R(-0.5,0.5), my=gh(mx,mz); addStatic(aCyl(0.04*s,0.06*s,0.3*s,5),M(mx,my+0.15*s,mz),'#f0e8d8'); addStatic(new THREE.SphereGeometry(0.16*s,8,4,0,Math.PI*2,0,Math.PI/2),M(mx,my+0.28*s,mz),pick(['#d9452b','#e86a3a','#c8a070'])); } }
}

// ---------------------------------------------------------------- main entry points
function buildAreas(){
  buckets.glow=[];
  buildGardens(); buildHamlets(); buildCastle(); buildHarbor(); buildCave(); buildValley();
  if(buckets.glow.length){ const m=new THREE.Mesh(mergeList(buckets.glow),new THREE.MeshBasicMaterial({vertexColors:true})); scene.add(m); }
  // flames
  const n=AREA_FLAMES.length, p=new Float32Array(n*3); AREA_FLAMES.forEach((f,i)=>{ p[i*3]=f[0]; p[i*3+1]=f[1]; p[i*3+2]=f[2]; });
  const fg=new THREE.BufferGeometry(); fg.setAttribute('position',new THREE.BufferAttribute(p,3));
  const tex=softTex();
  const fm=new THREE.PointsMaterial({map:tex,color:'#ff9a3a',size:1.1,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const fm2=new THREE.PointsMaterial({map:tex,color:'#fff0b0',size:0.45,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  scene.add(new THREE.Points(fg,fm),new THREE.Points(fg,fm2));
  // lights for the cave
  const lantern=new THREE.PointLight('#ffc070',0,18,1.4); scene.add(lantern);
  const crys=new THREE.PointLight('#9fdcff',0,24,1.4); crys.position.set(-143,CAVE.F+5,-45.5); scene.add(crys);
  let dim=0, treasT=0;
  animators.push((dt,T)=>{
    fm.size=1.05+Math.sin(T*13)*0.08+Math.sin(T*7.3)*0.06; fm2.size=0.45+Math.sin(T*11)*0.05;
    const inC=!!(INSIDE&&INSIDE.kind==='cave'); dim+=((inC?1:0)-dim)*Math.min(1,dt*3);
    if(dim>0.002){ hemi.intensity*=1-0.68*dim; sun.intensity*=1-0.93*dim; }
    lantern.intensity=dim*2.1*(0.93+0.07*Math.sin(T*9)*Math.sin(T*5.3)); lantern.position.set(P.x+Math.sin(P.heading)*0.4,P.y+1.9,P.z+Math.cos(P.heading)*0.4);
    crys.intensity=dim*1.7*(0.85+0.15*Math.sin(T*1.7));
    if(RIVER_TEX) RIVER_TEX.offset.y-=dt*0.35;
    if((T*30|0)%2===0) for(const f of AREA_FLAGS){ if(f.m.position.distanceToSquared(camera.position)>14400){ continue; } const pa=f.m.geometry.attributes.position, b=f.base; for(let i=0;i<pa.count;i++){ const x=b[i*3]; pa.setZ(i,Math.sin(T*4+f.ph-x*1.8)*0.16*x); } pa.needsUpdate=true; }
    if(CAVE_CHEST&&started&&!BATTLE.on&&!CAVE_CHEST.done&&Math.hypot(P.x-CAVE_CHEST.x,P.z-CAVE_CHEST.z)<2.6&&Math.abs(P.y-CAVE.F)<2.5){
      CAVE_CHEST.done=true; let got=0;
      try{ if(!localStorage.getItem('hidamari_treasure')){ localStorage.setItem('hidamari_treasure','1'); localStorage.setItem('hidamari_coins',+(localStorage.getItem('hidamari_coins')||0)+100); got=100; } }catch(e){}
      showBanner(got?'宝物を見つけた！ +100コイン':'宝箱はもう空っぽ…（また来てね）','ほたる石の洞くつ'); chime(2); }
  });
}
function buildAreasLate(){
  // deep forest trees
  const pines=[], broads=[], cnt=isTouch?150:270;
  for(let i=0;i<5000&&pines.length+broads.length<cnt;i++){
    const x=R(-54,57), z=R(115,163), y=gh(x,z);
    if(Math.abs(z-valZ(x))<6.5) continue;
    if(Math.abs(gh(x+1.5,z)-y)>1.3||Math.abs(gh(x,z+1.5)-y)>1.3) continue;
    if(Math.hypot(x-TW.x,z-TW.z)<15||Math.hypot(x-FF.x,z-FF.z)<FF.r+3||Math.hypot(x-BAL.x,z-BAL.z)<9) continue;
    if(roadD(x,z)<3) continue;
    if(solids.some(o=>x>o.minX-2.2&&x<o.maxX+2.2&&z>o.minZ-2.2&&z<o.maxZ+2.2)) continue;
    if(treeCol.some(t=>Math.abs(t.x-x)<2.4&&Math.abs(t.z-z)<2.4)) continue;
    const t={x,z,y,s:R(0.9,1.6)}; const isP=rand()<0.58; (isP?pines:broads).push(t); treeCol.push({x,z,y,s:t.s*1.25,k:isP?'pine':'broad',vs:t.s});
  }
  const merge=list=>{ let n=0; const gs=list.map(g=>{ const q=g.index?g.toNonIndexed():g; n+=q.attributes.position.count; return q; });
    const p=new Float32Array(n*3), nn=new Float32Array(n*3); let o=0; for(const q of gs){ p.set(q.attributes.position.array,o*3); nn.set(q.attributes.normal.array,o*3); o+=q.attributes.position.count; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setAttribute('normal',new THREE.BufferAttribute(nn,3)); return g; };
  const tr=(g,y)=>{ g.translate(0,y,0); return g; };
  const pineG=merge([tr(new THREE.ConeGeometry(1.9,3.2,8),3.4),tr(new THREE.ConeGeometry(1.5,2.8,8),5.1),tr(new THREE.ConeGeometry(1.0,2.4,8),6.7)]);
  const broadG=merge([tr(new THREE.IcosahedronGeometry(2.0,0),5.2),new THREE.IcosahedronGeometry(1.6,0).translate(1.2,4.4,0.6),new THREE.IcosahedronGeometry(1.5,0).translate(-1,4.6,-0.8)]);
  const trunkG=tr(new THREE.CylinderGeometry(0.22,0.36,4.4,7),2.2);
  const lm=new THREE.MeshToonMaterial({color:'#ffffff',gradientMap:grad,flatShading:true});
  lm.onBeforeCompile=sh=>{ sh.uniforms.uTime=windU; sh.vertexShader='uniform float uTime;\n'+sh.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat wph=instanceMatrix[3].x*0.21+instanceMatrix[3].z*0.17;\nfloat wk=max(0.0,position.y-2.0);\ntransformed.x+=sin(uTime*1.4+wph)*0.035*wk;\ntransformed.z+=cos(uTime*1.1+wph)*0.03*wk;\n#endif'); };
  const all=pines.concat(broads), c=new THREE.Color();
  const trunks=new THREE.InstancedMesh(trunkG,new THREE.MeshToonMaterial({color:'#6e4a2e',gradientMap:grad}),all.length);
  const pm=new THREE.InstancedMesh(pineG,lm,Math.max(1,pines.length)), bm=new THREE.InstancedMesh(broadG,lm,Math.max(1,broads.length));
  all.forEach((t,i)=>trunks.setMatrixAt(i,M(t.x,t.y-0.2,t.z,0,0,0,t.s,t.s,t.s)));
  pines.forEach((t,i)=>{ pm.setMatrixAt(i,M(t.x,t.y-0.2,t.z,R(0,6),0,0,t.s,t.s*R(1.0,1.3),t.s)); pm.setColorAt(i,c.set(pick(['#3f6f35','#4a7a3a','#355f30','#46733a']))); });
  broads.forEach((t,i)=>{ bm.setMatrixAt(i,M(t.x,t.y-0.2,t.z,R(0,6),0,0,t.s*R(1,1.2),t.s,t.s*R(1,1.2))); bm.setColorAt(i,c.set(pick(['#5e9e4a','#6aa24a','#4f8a3c','#7aa84e']))); });
  pm.count=pines.length; bm.count=broads.length;
  for(const im of [trunks,pm,bm]){ im.castShadow=true; im.receiveShadow=true; scene.add(im); }
  // ferns
  { const fx=[]; for(let i=0;i<3000&&fx.length<(isTouch?160:340);i++){ const x=R(-54,57), z=R(115,164), y=gh(x,z); if(Math.abs(z-valZ(x))<4.8) continue; if(Math.abs(gh(x+1,z)-y)>0.9) continue; fx.push([x,y,z]); }
    const fg=new THREE.ConeGeometry(0.8,0.7,6); fg.translate(0,0.25,0);
    const fm=new THREE.InstancedMesh(fg,new THREE.MeshToonMaterial({color:'#ffffff',gradientMap:grad,flatShading:true}),fx.length);
    fx.forEach(([x,y,z],i)=>{ const s=R(0.6,1.3); fm.setMatrixAt(i,M(x,y,z,R(0,6),0,0,s*1.3,s*R(0.5,0.9),s*1.3)); fm.setColorAt(i,c.set(pick(['#5f9a44','#6aa24a','#4f8a3c','#7aaf52']))); });
    fm.receiveShadow=true; scene.add(fm); }
  // light shafts
  { const cv=document.createElement('canvas'); cv.width=32; cv.height=128; const x=cv.getContext('2d'); const g=x.createLinearGradient(0,0,0,128); g.addColorStop(0,'rgba(255,245,200,0.0)'); g.addColorStop(0.35,'rgba(255,245,200,0.9)'); g.addColorStop(1,'rgba(255,245,200,0)'); x.fillStyle=g; x.fillRect(0,0,32,128);
    const h=x.createLinearGradient(0,0,32,0); h.addColorStop(0,'rgba(0,0,0,1)'); h.addColorStop(0.5,'rgba(0,0,0,0)'); h.addColorStop(1,'rgba(0,0,0,1)'); x.globalCompositeOperation='destination-out'; x.fillStyle=h; x.fillRect(0,0,32,128);
    const t=new THREE.CanvasTexture(cv), shafts=[];
    for(let k=0;k<9;k++){ const sx=R(-45,50), sz=R(118,162); if(Math.abs(sz-valZ(sx))<6) continue;
      const m=new THREE.Mesh(new THREE.PlaneGeometry(2.6,15),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0.2,side:THREE.DoubleSide,fog:false}));
      m.position.set(sx,gh(sx,sz)+6.5,sz); m.rotation.z=0.25; scene.add(m); shafts.push(m); }
    const ff=new Float32Array(80*3), fs=[]; for(let i=0;i<80;i++){ fs.push({x:R(-50,54),z:R(118,162),ph:R(0,6),sp:R(0.2,0.6)}); }
    const fgm=new THREE.BufferGeometry(); fgm.setAttribute('position',new THREE.BufferAttribute(ff,3));
    const flies2=new THREE.Points(fgm,new THREE.PointsMaterial({map:softTex(),color:'#d8ff8a',size:0.6,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));
    flies2.frustumCulled=false; scene.add(flies2);
    animators.push((dt,T)=>{ const day=clamp(sun.intensity,0,1), near=P.z>100&&P.x>-70&&P.x<75;
      for(const m of shafts){ m.visible=near; if(near){ m.rotation.y=Math.atan2(camera.position.x-m.position.x,camera.position.z-m.position.z); m.material.opacity=0.16*day*(0.8+0.2*Math.sin(T*0.6+m.position.x)); } }
      const g=lampGlow.material.opacity; flies2.material.opacity=g*0.9; flies2.visible=near&&g>0.02;
      if(flies2.visible){ const pa=fgm.attributes.position; fs.forEach((q,i)=>{ const t=T*q.sp+q.ph, x=q.x+Math.sin(t*1.3)*2.5, z=q.z+Math.cos(t)*2.5; pa.setXYZ(i,x,gh(x,z)+0.9+Math.sin(t*2.7)*0.6,z); }); pa.needsUpdate=true; } });
  }
}
