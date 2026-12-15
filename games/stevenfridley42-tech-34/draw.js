// ===== 世界の地形（タイルの種類）と全体地図 =====
// 世界は 300×240 マス。1マス ≒ 約6km
const MAP = { lon0:33.5, lon1:52, lat0:25.5, lat1:39.5, w:300, h:240 };
function proj(lon, lat){ return [ (lon-MAP.lon0)/(MAP.lon1-MAP.lon0)*MAP.w, (MAP.lat1-lat)/(MAP.lat1-MAP.lat0)*MAP.h ]; }
function cityTile(id){ const c=CITIES[id]; const p=proj(c.lon,c.lat); return [Math.round(p[0]),Math.round(p[1])]; }

function hash2(x,y){ let h=(x*374761393 + y*668265263)|0; h=Math.imul(h^(h>>>13),1274126177); h^=h>>>16; return (h>>>0)/4294967296; }

const RIV = {
  euph:[[39.4,39.0],[38.6,38.1],[38.2,37.0],[38.1,36.0],[38.9,35.95],[40.0,35.3],[40.57,34.92],[40.89,34.55],[41.9,34.4],[42.8,33.85],[43.8,33.3],[44.25,33.06],[44.42,32.54],[45.2,31.85],[45.85,31.3],[46.1,30.96],[47.0,30.6],[47.7,30.25]],
  tigr:[[40.0,38.2],[41.2,37.5],[42.3,37.0],[43.0,36.3],[43.26,35.46],[43.75,34.6],[44.3,33.6],[44.5,33.2],[45.2,32.5],[46.3,31.7],[47.2,30.9],[47.7,30.25]],
  khab:[[40.0,37.0],[40.75,36.55],[40.7,35.7],[40.55,35.0]],
  diya:[[45.6,34.6],[45.1,34.0],[44.73,33.48],[44.45,33.3]],
  oron:[[36.35,34.3],[36.6,35.0],[36.5,35.7],[36.3,36.1],[35.95,36.1]],
  bali:[[39.0,36.9],[39.1,36.3],[39.0,35.95]],
};
function distSeg(px,py,ax,ay,bx,by){ const k=0.84; px*=k; ax*=k; bx*=k;
  const dx=bx-ax, dy=by-ay; let t=((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1); t=Math.max(0,Math.min(1,t));
  const x=ax+t*dx-px, y=ay+t*dy-py; return Math.sqrt(x*x+y*y); }
function distPoly(lon,lat,poly){ let m=99; for(let i=0;i<poly.length-1;i++){ const d=distSeg(lon,lat,poly[i][0],poly[i][1],poly[i+1][0],poly[i+1][1]); if(d<m)m=d; } return m; }
function interp(tab, x){ if(x<=tab[0][0]) return tab[0][1]; for(let i=0;i<tab.length-1;i++){ if(x<=tab[i+1][0]){ const t=(x-tab[i][0])/(tab[i+1][0]-tab[i][0]); return tab[i][1]+t*(tab[i+1][1]-tab[i][1]); } } return tab[tab.length-1][1]; }
function inPoly(x,y,poly){ let c=false; for(let i=0,j=poly.length-1;i<poly.length;j=i++){ const [xi,yi]=poly[i],[xj,yj]=poly[j]; if(((yi>y)!==(yj>y)) && (x<(xj-xi)*(y-yi)/(yj-yi)+xi)) c=!c; } return c; }
const GULF=[[47.6,30.3],[48.6,30.05],[49.5,29.7],[50.4,29.0],[51.0,28.3],[51.8,27.6],[52.2,27.2],[52.2,25.0],[50.9,25.0],[50.2,25.9],[49.6,26.7],[48.8,27.5],[48.3,28.5],[47.8,29.4]];
const MEDCOAST=[[30,34.2],[31.5,34.5],[32.5,34.85],[33.5,35.15],[34.5,35.85],[35.2,35.88],[35.6,35.75],[36.0,35.85],[36.5,36.1],[36.75,36.05]];
const ZAGROS=[[42.0,37.3],[44.5,36.0],[45.8,34.6],[47.3,33.3],[48.6,32.5],[50.0,31.0],[52.5,29.6]];

function isSea(lon,lat){
  if(inPoly(lon,lat,GULF)){
    if(((lon-50.55)/0.2)**2+((lat-26.05)/0.32)**2<1) return false; // ディルムン
    if(((lon-51.25)/0.38)**2+((lat-25.3)/0.75)**2<1) return false;  // カタル半島
    return true;
  }
  if(((lon-33.4)/1.15)**2+((lat-35.15)/0.38)**2<1) return false; // キプロス
  if(lat<36.75){ if(lon<interp(MEDCOAST,lat)) return true; }
  else if(lat<36.85 && lon<35.3) return true;
  return false;
}

// 種類の番号
const T = { sea:0, river:1, mount:2, snow:3, plat:4, anat:5, marsh:6, green:7, alluv:8, coast:9, steppe:10, stony:11, desert:12 };
const T_NAME = Object.keys(T);
const T_COLOR = ['#2f5fb0','#3d76c8','#8a6c48','#e8e2d4','#a88c5c','#9aa060','#5f8a55','#5aa848','#94b04e','#6aa84c','#b3ac60','#c8aa72','#dcc088'];
// 1マス歩くのにかかる日数（道の上はもっと速い）
const T_COST = [99, 0.8, 0.6, 0.7, 0.32, 0.3, 0.5, 0.28, 0.28, 0.28, 0.28, 0.32, 0.36];
// できごとの種類（events.js の type）
const T_EVTYPE = ['sea','river','mountain','mountain','land','land','river','river','land','land','land','desert','desert'];

function terrainType(lon,lat,x,y){
  const nb=hash2(x>>2,y>>2), nc=hash2(x>>3,(y>>3)+99), n=hash2(x,y);
  if(isSea(lon,lat)) return T.sea;
  const dE=distPoly(lon,lat,RIV.euph), dT=distPoly(lon,lat,RIV.tigr);
  const dS=Math.min(distPoly(lon,lat,RIV.khab),distPoly(lon,lat,RIV.diya),distPoly(lon,lat,RIV.oron),distPoly(lon,lat,RIV.bali));
  if(Math.min(dE,dT)<0.034 || dS<0.022) return T.river;
  const dR=Math.min(dE,dT,dS*1.6);
  const zl = lon>=41.5 ? interp(ZAGROS,lon) : 99;
  const taurus = lat>37.05+(nc-0.5)*0.25 && lat<38.3+(nb-0.5)*0.3 && lon<41.8;
  const armen = lon>=41.8 && lon<44.5 && lat>37.35+(nc-0.5)*0.2;
  const zag = lat>zl+(nc-0.5)*0.2 && lat<zl+1.7;
  const leb = lon>35.95 && lon<36.55 && lat>33.25 && lat<34.6;
  const amanus = lon>36.0 && lon<36.6 && lat>36.3 && lat<37.1;
  if(taurus||armen||zag||leb||amanus){
    if((taurus||armen) && n>0.8 && lat>37.6) return T.snow;
    return T.mount;
  }
  if(lat>=zl+1.7) return T.plat;
  if(lat>38.3) return T.anat;
  if(lon>46.4 && lon<47.8 && lat>30.2 && lat<31.3 && dR<0.7) return T.marsh;
  if(dR<0.2) return T.green;
  if(lat<34.0 && lon>43.6 && lon<47.9 && dE<0.8 && dT<0.9) return T.alluv;
  if(lon<36.9 && lat<36.7) return T.coast;
  const stepLat = 35.6 + (nb-0.5)*0.5;
  if(lat>stepLat || (lon>43.2 && lat>34.4)) return T.steppe;
  if(lon<38.2 && lat>33.6) return T.stony;
  return T.desert;
}

const WORLD = { w:MAP.w, h:MAP.h, t:null, road:null, city:null, cityAt:{} };
let OVERVIEW=null;
function buildWorld(){
  const W=WORLD; W.t=new Uint8Array(W.w*W.h); W.road=new Uint8Array(W.w*W.h); W.city=new Array(W.w*W.h).fill(null);
  for(let y=0;y<W.h;y++) for(let x=0;x<W.w;x++){
    const lon=MAP.lon0+(x+0.5)/W.w*(MAP.lon1-MAP.lon0), lat=MAP.lat1-(y+0.5)/W.h*(MAP.lat1-MAP.lat0);
    W.t[y*W.w+x]=terrainType(lon,lat,x,y);
  }
  // 道
  for(const r of ROUTES){ if(r.t==='sea') continue;
    const [ax,ay]=cityTile(r.a), [bx,by]=cityTile(r.b);
    let x=ax,y=ay; const dx=Math.abs(bx-ax), dy=-Math.abs(by-ay), sx=ax<bx?1:-1, sy=ay<by?1:-1; let err=dx+dy;
    for(let k=0;k<2000;k++){ const i=y*W.w+x;
      if(W.t[i]===T.river){ // 川の上には道をつけず、となりの岸につける
        let moved=false; for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){ const j=(y+oy)*W.w+(x+ox); if(W.t[j]!==T.river&&W.t[j]!==T.sea){ W.road[j]=1; moved=true; break; } }
        if(!moved) W.road[i]=1;
      } else if(W.t[i]!==T.sea) W.road[i]=1;
      if(x===bx&&y===by) break; const e2=2*err; if(e2>=dy){ err+=dy; x+=sx; } else if(e2<=dx){ err+=dx; y+=sy; } else { err+=dy; x+=sx; } }
  }
  // 道が川をまたぐところは橋に
  for(let y=1;y<W.h-1;y++) for(let x=1;x<W.w-1;x++){ const i=y*W.w+x; if(W.t[i]!==T.river||W.road[i]) continue;
    if((W.road[i-1]&&W.road[i+1]&&W.t[i-1]!==T.river&&W.t[i+1]!==T.river)||(W.road[i-W.w]&&W.road[i+W.w]&&W.t[i-W.w]!==T.river&&W.t[i+W.w]!==T.river)) W.road[i]=1; }
  // 町（3×3マス）
  for(const id of CITY_IDS){ const [cx,cy]=cityTile(id); for(let y=cy-1;y<=cy+1;y++) for(let x=cx-1;x<=cx+1;x++){ const i=y*W.w+x; W.city[i]=id; if(W.t[i]===T.sea) W.t[i]=T.coast; } }
  // 全体地図の絵
  const cv=document.createElement('canvas'); cv.width=W.w; cv.height=W.h; const c=cv.getContext('2d'); const img=c.createImageData(W.w,W.h);
  const rgb=T_COLOR.map(h=>[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]);
  for(let i=0;i<W.w*W.h;i++){ let [r,g,b]=rgb[W.t[i]]; const n=hash2(i%W.w,(i/W.w)|0); const k=(n<0.15?-14:n>0.9?10:0); if(W.road[i]){ r=150;g=110;b=60; }
    img.data[i*4]=r+k; img.data[i*4+1]=g+k; img.data[i*4+2]=b+k; img.data[i*4+3]=255; }
  c.putImageData(img,0,0);
  for(const id of CITY_IDS){ const [x,y]=cityTile(id); c.fillStyle='#2b1a0c'; c.fillRect(x-2,y-2,5,5); c.fillStyle='#f0d8a0'; c.fillRect(x-1,y-1,3,3); }
  OVERVIEW=cv;
}
function tAt(x,y){ if(x<0||y<0||x>=WORLD.w||y>=WORLD.h) return T.sea; return WORLD.t[y*WORLD.w+x]; }
function roadAt(x,y){ if(x<0||y<0||x>=WORLD.w||y>=WORLD.h) return 0; return WORLD.road[y*WORLD.w+x]; }
function cityAtTile(x,y){ if(x<0||y<0||x>=WORLD.w||y>=WORLD.h) return null; return WORLD.city[y*WORLD.w+x]; }

// 全体地図（メニューの「地図」）
function drawOverview(cv, opts){
  const c=cv.getContext('2d'), sc=cv.width/MAP.w; c.imageSmoothingEnabled=false;
  c.drawImage(OVERVIEW,0,0,cv.width,cv.height);
  c.font='bold 13px "Hiragino Kaku Gothic ProN",sans-serif';
  for(const id of CITY_IDS){ const [x,y]=cityTile(id); const X=x*sc, Y=y*sc;
    if(opts.target===id){ c.strokeStyle='#ffe060'; c.lineWidth=3; c.beginPath(); c.arc(X,Y,11,0,7); c.stroke(); }
    c.lineWidth=3; c.strokeStyle='rgba(20,10,0,.9)'; c.strokeText(CITIES[id].name,X+7,Y-5); c.fillStyle=opts.known&&opts.known[id]?'#fff6d8':'#d8c8a8'; c.fillText(CITIES[id].name,X+7,Y-5); }
  if(opts.px!=null){ const X=opts.px*sc, Y=opts.py*sc, r=6+Math.sin(performance.now()/200)*2;
    c.fillStyle='#ff3a2a'; c.beginPath(); c.arc(X,Y,r,0,7); c.fill(); c.strokeStyle='#fff'; c.lineWidth=2; c.stroke(); }
  c.fillStyle='rgba(255,255,255,.75)'; c.font='italic 14px serif'; c.fillText('上の海',30*sc/2.6,300*sc/2.6); c.fillText('下の海',640*sc/2.6,590*sc/2.6);
}
