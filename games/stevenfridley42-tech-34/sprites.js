// ===== ドット絵（タイルと人物） =====
const TS=16;
function mkCv(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }
function pxr(c){ return (x,y,w,h,col)=>{ c.fillStyle=col; c.fillRect(x,y,w,h); }; }
function outlineCv(cv,col='#1a1008'){
  const c=cv.getContext('2d'), w=cv.width, h=cv.height, d=c.getImageData(0,0,w,h), a=d.data, mark=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const i=(y*w+x)*4; if(a[i+3]) continue;
    if((x>0&&a[i-4+3])||(x<w-1&&a[i+4+3])||(y>0&&a[i-w*4+3])||(y<h-1&&a[i+w*4+3])) mark.push(x,y); }
  c.fillStyle=col; for(let k=0;k<mark.length;k+=2) c.fillRect(mark[k],mark[k+1],1,1); return cv; }
function flipCv(cv){ const o=mkCv(cv.width,cv.height), c=o.getContext('2d'); c.translate(cv.width,0); c.scale(-1,1); c.drawImage(cv,0,0); return o; }
function rnd32(seed){ let s=seed>>>0||1; return ()=>{ s^=s<<13; s^=s>>>17; s^=s<<5; return (s>>>0)/4294967296; }; }

// ---------- 地面のタイル ----------
const TILE={};
function speckle(p,r,col,n,w=1,h=1){ for(let i=0;i<n;i++) p((r()*16)|0,(r()*16)|0,w,h,col); }
function makeGround(base,dots,seed,kind){
  const cv=mkCv(16,16), c=cv.getContext('2d'), p=pxr(c), r=rnd32(seed);
  p(0,0,16,16,base);
  if(kind==='grass'){ for(let i=0;i<7;i++){ const x=(r()*14)|0, y=(r()*13)|0; p(x,y+1,1,2,dots[0]); p(x+1,y,1,2,dots[0]); } speckle(p,r,dots[1],4); }
  else if(kind==='sand'){ for(let i=0;i<5;i++){ const x=(r()*13)|0, y=(r()*15)|0; p(x,y,3,1,dots[0]); } speckle(p,r,dots[1],5); }
  else if(kind==='crack'){ for(let i=0;i<4;i++){ let x=(r()*16)|0, y=(r()*16)|0; for(let k=0;k<4;k++){ p(x,y,1,1,dots[0]); x+=r()<0.5?1:0; y+=1; } } speckle(p,r,dots[1],5); }
  else if(kind==='stone'){ for(let i=0;i<5;i++){ const x=(r()*14)|0, y=(r()*14)|0; p(x,y,2,2,dots[0]); p(x,y,1,1,dots[1]); } }
  else if(kind==='field'){ for(let y=2;y<16;y+=4) p(0,y,16,1,dots[0]); speckle(p,r,dots[1],6); }
  else if(kind==='marsh'){ speckle(p,r,dots[0],8,2,1); for(let i=0;i<4;i++){ const x=(r()*15)|0,y=(r()*12)|0; p(x,y,1,4,dots[1]); } }
  return cv; }
function makeWater(f,light){
  const cv=mkCv(16,16), c=cv.getContext('2d'), p=pxr(c);
  p(0,0,16,16,light?'#3f78d8':'#2f5cc0');
  const wave=light?'#78a8f0':'#5a88e0', dk=light?'#2f62c0':'#2448a8';
  // うろこ模様の波
  for(const [ox,oy] of [[0,2],[8,6],[0,10],[8,14]]){ const x=(ox+f*4)%16;
    for(const dx of [0,16,-16]){ p(x+dx+1,oy,5,1,wave); p(x+dx,oy+1,1,1,wave); p(x+dx+6,oy+1,1,1,wave); p(x+dx+1,oy+1,5,1,dk); } }
  return cv; }
function makeMountain(snow,seed){
  const cv=makeGround('#a88c5c',['#8a7048','#c0a878'],seed,'stone'), c=cv.getContext('2d'), p=pxr(c);
  for(let k=0;k<7;k++){ p(7-k,2+k,1+k,1,'#d0b080'); p(8,2+k,1+k,1,'#7a5a34'); }
  p(1,9,7,1,'#d0b080'); p(8,9,8,1,'#7a5a34'); p(0,10,16,1,'#5a4024');
  if(snow){ p(6,2,3,1,'#ffffff'); p(5,3,4,1,'#ffffff'); p(8,3,2,1,'#e0e0f0'); p(5,4,2,1,'#ffffff'); }
  // 輪郭
  for(let k=0;k<8;k++){ p(7-k,1+k,1,1,'#3a2614'); p(8+k,1+k,1,1,'#3a2614'); }
  return cv; }
function makeRoad(base,seed){
  const cv=mkCv(16,16), c=cv.getContext('2d'), p=pxr(c), r=rnd32(seed);
  p(0,0,16,16,base); speckle(p,r,'#a07840',6); speckle(p,r,'#e0c090',4); return cv; }
function makeBridge(){ const cv=mkCv(16,16), p=pxr(cv.getContext('2d')); p(0,0,16,16,'#2f5cc0'); p(2,0,12,16,'#a87840'); for(let y=1;y<16;y+=3) p(2,y,12,1,'#6a4a24'); p(2,0,1,16,'#5a3a1a'); p(13,0,1,16,'#5a3a1a'); return cv; }
function makeBush(){ const cv=mkCv(16,16), p=pxr(cv.getContext('2d')); p(3,5,10,8,'#2f7a2a'); p(5,3,6,2,'#2f7a2a'); p(4,4,3,2,'#4ea040'); p(9,6,2,2,'#4ea040'); p(3,11,10,2,'#1f5a1c'); return outlineCv(cv,'#123a10'); }
function makePalm(){ const cv=mkCv(16,32), p=pxr(cv.getContext('2d'));
  for(let y=12;y<30;y++) p(7+(y<18?1:0),y,2,1,y%3?'#8a5a2a':'#6a4020');
  const L=[[0,10,6,2],[2,8,5,2],[9,8,5,2],[10,10,6,2],[4,6,8,3],[1,12,3,2],[12,12,3,2],[6,4,4,2]]; L.forEach(l=>p(...l,'#3f8a2a')); p(5,7,6,2,'#5aa83a'); p(7,10,3,2,'#7a4a1a');
  return outlineCv(cv,'#143a10'); }
function makeTree(col='#3f7a2a'){ const cv=mkCv(16,32), p=pxr(cv.getContext('2d')); p(7,20,2,10,'#6a4020'); p(2,8,12,12,col); p(4,5,8,3,col); p(4,9,4,3,'#6aa84a'); p(3,18,10,2,'#2a5a1a'); return outlineCv(cv,'#143a10'); }
function makeRock(){ const cv=mkCv(16,16), p=pxr(cv.getContext('2d')); p(4,8,8,5,'#8a7a6a'); p(5,7,5,1,'#a89888'); p(5,8,3,2,'#b8a898'); p(4,12,8,1,'#5a4a3a'); return outlineCv(cv,'#2a2018'); }
function makeReed(){ const cv=mkCv(16,16), p=pxr(cv.getContext('2d')); for(const x of [3,6,9,12]){ p(x,4,1,10,'#7a9a3a'); p(x,3,1,2,'#a07a3a'); } return cv; }

function buildTiles(){
  const V=(base,dots,kind,n=4)=>Array.from({length:n},(_,i)=>makeGround(base,dots,1000+i*77+base.length,kind));
  TILE[T.river]=[makeWater(0,true),makeWater(1,true),makeWater(2,true),makeWater(3,true)];
  TILE[T.sea]=[makeWater(0,false),makeWater(1,false),makeWater(2,false),makeWater(3,false)];
  TILE[T.mount]=[makeMountain(false,11),makeMountain(false,12),makeMountain(false,13)];
  TILE[T.snow]=[makeMountain(true,21),makeMountain(true,22)];
  TILE[T.plat]=V('#b09460',['#94784a','#c8ac78'],'stone');
  TILE[T.anat]=V('#9aa860',['#7f8f48','#b8c078'],'grass');
  TILE[T.marsh]=V('#5a9a5a',['#3f78b8','#2f6a2a'],'marsh');
  TILE[T.green]=V('#58b848',['#3f9636','#78d060'],'grass');
  TILE[T.alluv]=V('#8cb84c',['#6e9a38','#a8d060'],'field');
  TILE[T.coast]=V('#62b04c',['#46923a','#80c868'],'grass');
  TILE[T.steppe]=V('#b8b464',['#98944c','#d0c880'],'grass');
  TILE[T.stony]=V('#cca870',['#a08458','#e0c898'],'stone');
  TILE[T.desert]=V('#dcb878',['#b08850','#ecd098'],'crack');
  TILE.road=[makeRoad('#c89c5c',1),makeRoad('#c89c5c',2)];
  TILE.bridge=makeBridge();
  TILE.bush=makeBush(); TILE.palm=makePalm(); TILE.tree=makeTree(); TILE.rock=makeRock(); TILE.reed=makeReed(); TILE.olive=makeTree('#6a8a4a');
}

// ---------- 人物 ----------
const LOOKS = {
  amurru:  { skin:'#c88a58', hat:'#ece0c0', ht:'cloth', hair:'#3a2414', robe:'#a05a2a', robe2:'#e0b060', beard:true },
  mari:    { skin:'#d09a68', hat:'#6a3a8a', ht:'cap',   hair:'#2a1a10', robe:'#3a62b0', robe2:'#f0d060', beard:true },
  assyria: { skin:'#c89060', hat:'#2a1a10', ht:'hair',  hair:'#2a1a10', robe:'#b8382a', robe2:'#f0c050', beard:true },
  amurru_f: { skin:'#c88a58', hat:'#e0c8a0', ht:'veil', hair:'#3a2414', robe:'#a05a2a', robe2:'#e0b060', beard:false },
  mari_f:   { skin:'#d09a68', hat:'#6a3a8a', ht:'veil', hair:'#2a1a10', robe:'#3a62b0', robe2:'#f0d060', beard:false },
  assyria_f:{ skin:'#c89060', hat:'#b8382a', ht:'veil', hair:'#2a1a10', robe:'#b8382a', robe2:'#f0c050', beard:false },
  guide:   { skin:'#c08a58', hat:'#e8dcc0', ht:'cloth', hair:'#e0e0e0', robe:'#5a6a9a', robe2:'#e0c060', beard:true },
  king:    { skin:'#c89060', hat:'#f0c850', ht:'crown', hair:'#1a1008', robe:'#7a2a8a', robe2:'#f0c850', beard:true },
  agent:   { skin:'#d0a070', hat:'#4a2a14', ht:'hair',  hair:'#4a2a14', robe:'#3a8a5a', robe2:'#f0e8c8', beard:false },
  merchant:{ skin:'#c89060', hat:'#d07a20', ht:'cap',   hair:'#2a1a10', robe:'#d08a30', robe2:'#6a3a1a', beard:true },
  priest:  { skin:'#d0a070', hat:'#d0a070', ht:'bald',  hair:'#2a1a10', robe:'#f4f0e4', robe2:'#c8a040', beard:false },
  tavern:  { skin:'#d8a878', hat:'#c03a3a', ht:'veil',  hair:'#2a1a10', robe:'#c84a4a', robe2:'#f0d0a0', beard:false },
  inn:     { skin:'#c89060', hat:'#5a3a1a', ht:'hair',  hair:'#5a3a1a', robe:'#7a6a3a', robe2:'#e0d0a0', beard:true },
  trader:  { skin:'#b87a48', hat:'#e8d8b0', ht:'cloth', hair:'#2a1a10', robe:'#6a4a2a', robe2:'#c0a060', beard:true },
  boatman: { skin:'#b87a48', hat:'#3a3a3a', ht:'hair',  hair:'#3a3a3a', robe:'#4a7ab0', robe2:'#e0e0e0', beard:false },
  lender:  { skin:'#d8a878', hat:'#3a5ab0', ht:'veil',  hair:'#2a1a10', robe:'#2a4a90', robe2:'#e8d070', beard:false },
  official:{ skin:'#c89060', hat:'#e8c860', ht:'cap',   hair:'#1a1008', robe:'#ece4d0', robe2:'#b03030', beard:true },
  folk1:   { skin:'#c89060', hat:'#2a1a10', ht:'hair',  hair:'#2a1a10', robe:'#d8c8a0', robe2:'#8a6a3a', beard:true },
  folk2:   { skin:'#d8a878', hat:'#8a4aa0', ht:'veil',  hair:'#2a1a10', robe:'#a85aa8', robe2:'#f0e0a0', beard:false },
  folk3:   { skin:'#b87a48', hat:'#ece0c0', ht:'cloth', hair:'#2a1a10', robe:'#5a8a3a', robe2:'#d0c080', beard:false },
  child:   { skin:'#d8a878', hat:'#2a1a10', ht:'hair',  hair:'#2a1a10', robe:'#e0d8c0', robe2:'#c08040', beard:false, small:true },
  bandit:  { skin:'#a86a40', hat:'#4a3a2a', ht:'cloth', hair:'#1a1008', robe:'#3a3430', robe2:'#8a2a1a', beard:true, spear:true },
  soldier: { skin:'#c89060', hat:'#c8a040', ht:'helmet',hair:'#1a1008', robe:'#8a3a2a', robe2:'#c8a040', beard:true, spear:true },
  guard:   { skin:'#c08050', hat:'#8a7a5a', ht:'helmet',hair:'#1a1008', robe:'#5a6a8a', robe2:'#c8b080', beard:true, spear:true },
  nomad:   { skin:'#b87a48', hat:'#2a2a2a', ht:'cloth', hair:'#1a1008', robe:'#6a4a30', robe2:'#d8c8a0', beard:true },
  seer:    { skin:'#d0a070', hat:'#e8e8e8', ht:'hair',  hair:'#e8e8e8', robe:'#4a3a7a', robe2:'#d0b040', beard:true },
  driver:  { skin:'#b87a48', hat:'#d8c8a0', ht:'cloth', hair:'#2a1a10', robe:'#8a7050', robe2:'#d8c8a0', beard:false },
};
const SPR={};
function personCv(look,dir,f){ // dir 0下 1左 2右 3上、f 0/1歩く 2立つ
  if(dir===2) return flipCv(personCv(look,1,f));
  const cv=mkCv(16,16), p=pxr(cv.getContext('2d')), L=look, dk='#3a2414';
  const sm=L.small?2:0;
  const Y=(y)=>y+sm;
  if(dir===0||dir===3){
    // 足
    if(f===2){ p(5,14,2,2,dk); p(9,14,2,2,dk); }
    else if(f===0){ p(5,14,2,2,dk); p(9,14,2,1,dk); } else { p(5,14,2,1,dk); p(9,14,2,2,dk); }
    // 体
    p(4,Y(8),8,6-sm,L.robe); p(4,Y(10),8,1,L.robe2); p(4,13,8,1,L.robe2);
    const sw=f===0?1:f===1?-1:0;
    p(3,Y(8)+(sw>0?0:1),1,4,L.robe); p(12,Y(8)+(sw<0?0:1),1,4,L.robe); p(3,Y(12)+(sw>0?0:1),1,1,L.skin); p(12,Y(12)+(sw<0?0:1),1,1,L.skin);
    // 頭
    if(dir===0){
      p(4,Y(1),8,7,L.skin); p(4,Y(3),1,4,L.hair); p(11,Y(3),1,4,L.hair);
      p(6,Y(5),1,1,'#1a1008'); p(9,Y(5),1,1,'#1a1008');
      if(L.beard){ p(5,Y(6),6,2,L.hair); p(6,Y(8),4,1,L.hair); }
    } else { p(4,Y(1),8,7,L.hair); }
    hatFront(p,L,Y,dir===3);
    if(L.spear){ p(13,0,1,14,'#6a4a2a'); p(13,0,1,2,'#dcdcdc'); }
  } else {
    if(f===2){ p(6,14,2,2,dk); p(8,14,2,2,dk); } else if(f===0){ p(5,14,2,2,dk); p(9,14,2,2,dk); } else { p(7,14,2,2,dk); }
    p(5,Y(8),6,6-sm,L.robe); p(5,Y(10),6,1,L.robe2); p(5,13,6,1,L.robe2);
    const ax=f===0?5:f===1?8:7; p(ax,Y(8),2,4,L.robe2); p(ax,Y(12),2,1,L.skin);
    p(4,Y(1),7,7,L.skin); p(9,Y(2),2,5,L.hair); p(5,Y(4),1,1,'#1a1008');
    if(L.beard){ p(4,Y(6),4,2,L.hair); }
    hatSide(p,L,Y);
    if(L.spear){ p(3,0,1,14,'#6a4a2a'); p(3,0,1,2,'#dcdcdc'); }
  }
  return outlineCv(cv);
}
function hatFront(p,L,Y,back){
  const h=L.hat;
  if(L.ht==='cloth'){ p(3,Y(1),10,3,h); p(3,Y(4),1,5,h); p(12,Y(4),1,5,h); if(back){ p(4,Y(4),8,4,h); p(4,Y(3),8,1,'#8a2a1a'); p(5,Y(5),6,1,'#0002'); p(4,Y(8),8,1,L.robe2); } else p(4,Y(3),8,1,'#8a2a1a'); }
  else if(L.ht==='veil'){ p(3,Y(1),10,3,h); p(3,Y(4),2,6,h); p(11,Y(4),2,6,h); if(back) p(4,Y(4),8,6,h); }
  else if(L.ht==='cap'){ p(4,Y(0),8,3,h); p(4,Y(2),8,1,L.robe2); }
  else if(L.ht==='helmet'){ p(4,Y(0),8,3,h); p(3,Y(2),10,1,h); p(7,Y(-1),2,1,h); }
  else if(L.ht==='crown'){ p(4,Y(0),8,3,h); p(4,Y(-1),1,1,h); p(7,Y(-1),2,1,h); p(11,Y(-1),1,1,h); p(4,Y(2),8,1,'#c83a2a'); if(back) p(4,Y(3),8,4,L.hair); }
  else if(L.ht==='bald'){ p(4,Y(1),8,2,L.skin); p(6,Y(1),2,1,'#f0d0b0'); }
  else { p(4,Y(1),8,2,L.hair); }
}
function hatSide(p,L,Y){
  const h=L.hat;
  if(L.ht==='cloth'){ p(4,Y(1),8,3,h); p(9,Y(3),3,6,h); p(4,Y(3),5,1,'#8a2a1a'); }
  else if(L.ht==='veil'){ p(4,Y(1),8,3,h); p(8,Y(3),4,7,h); }
  else if(L.ht==='cap'){ p(4,Y(0),7,3,h); p(4,Y(2),7,1,L.robe2); }
  else if(L.ht==='helmet'){ p(4,Y(0),7,3,h); p(3,Y(2),9,1,h); }
  else if(L.ht==='crown'){ p(4,Y(0),7,3,h); p(5,Y(-1),1,1,h); p(9,Y(-1),1,1,h); p(4,Y(2),7,1,'#c83a2a'); p(9,Y(3),3,4,L.hair); }
  else if(L.ht==='bald'){ p(4,Y(1),7,2,L.skin); }
  else { p(4,Y(1),7,2,L.hair); p(9,Y(1),2,6,L.hair); }
}
function getPerson(name,dir,f){ const k=name+dir+f; if(!SPR[k]) SPR[k]=personCv(LOOKS[name]||LOOKS.folk1,dir,f); return SPR[k]; }

// ロバ
function donkeyCv(dir,f,pack){
  if(dir===2) return flipCv(donkeyCv(1,f,pack));
  const cv=mkCv(16,16), p=pxr(cv.getContext('2d')), b='#8a7868', lt='#c8bcae', dk='#3a2c22';
  if(dir===1){
    const lg=f===1?1:0;
    p(5+lg,12,1,4,dk); p(7-lg,12,1,4,dk); p(10+lg,12,1,4,dk); p(12-lg,12,1,4,dk);
    p(4,7,10,5,b); p(5,11,8,1,lt); p(14,8,1,3,dk);
    p(2,5,3,4,b); p(0,7,3,3,b); p(0,8,2,2,lt); p(2,2,1,3,b); p(4,2,1,3,b); p(2,6,1,1,dk); p(3,4,2,1,'#5a4a3a');
    if(pack){ p(6,5,7,4,pack); p(6,7,7,1,'#e0c070'); p(9,5,1,4,'#5a3a1a'); }
  } else if(dir===0){
    const lg=f===1?1:0;
    p(5,12+lg,1,4-lg,dk); p(10,12+(1-lg),1,4-(1-lg),dk);
    if(pack){ p(2,7,3,5,pack); p(11,7,3,5,pack); }
    p(4,7,8,6,b); p(6,3,4,7,b); p(6,8,4,3,lt); p(5,0,1,4,b); p(10,0,1,4,b); p(6,5,1,1,dk); p(9,5,1,1,dk); p(7,9,1,1,dk); p(8,9,1,1,dk);
  } else {
    const lg=f===1?1:0;
    p(5,12+lg,1,4-lg,dk); p(10,12+(1-lg),1,4-(1-lg),dk);
    p(4,5,8,8,b); p(5,1,1,4,b); p(10,1,1,4,b); p(6,3,4,2,b); p(7,12,2,3,dk);
    if(pack){ p(3,5,10,5,pack); p(3,7,10,1,'#e0c070'); }
  }
  return outlineCv(cv);
}
const PACKS=['#b0462c','#3a6ab0','#c89a30','#4a8a4a','#8a4aa0'];
function getDonkey(dir,f,i){ const pk=i<0?null:PACKS[i%PACKS.length]; const k='d'+dir+f+pk; if(!SPR[k]) SPR[k]=donkeyCv(dir,f,pk); return SPR[k]; }
function getLion(f){ const k='lion'+f; if(SPR[k]) return SPR[k];
  const cv=mkCv(16,16), p=pxr(cv.getContext('2d')), b='#d8a850', m='#8a4a1a', dk='#3a2014';
  p(5,12,1,3,b); p(12,12,1,3,b); p(7+f,12,1,3,b); p(10-f,12,1,3,b);
  p(4,7,10,5,b); p(13,6,2,1,b); p(15,5,1,2,m); p(0,4,6,7,m); p(1,6,4,4,b); p(1,7,1,1,dk); p(1,9,2,1,dk);
  return SPR[k]=outlineCv(cv); }
function getTent(){ if(SPR.tent) return SPR.tent; const cv=mkCv(32,20), p=pxr(cv.getContext('2d'));
  p(2,6,28,12,'#2a2420'); p(4,4,24,3,'#3a3430'); for(let x=4;x<28;x+=4) p(x,6,1,12,'#4a4440'); p(13,10,6,8,'#120e0c'); p(1,17,30,1,'#6a5a40');
  return SPR.tent=outlineCv(cv); }
function getBoat(){ if(SPR.boat) return SPR.boat; const cv=mkCv(32,24), p=pxr(cv.getContext('2d'));
  p(2,16,28,4,'#8a5a2a'); p(4,20,24,2,'#5a3a1a'); p(0,14,4,3,'#8a5a2a'); p(28,14,4,3,'#8a5a2a'); p(15,2,2,14,'#5a3a1a'); p(8,3,7,11,'#f0e8d0'); p(17,3,7,11,'#e0d4b8');
  return SPR.boat=outlineCv(cv); }

// ---------- 地図の上の町 ----------
const CITY_STYLE = {
  meso:{wall:'#c89a60',top:'#e0b878',dark:'#8a6030',roof:'#d8b080'}, mari:{wall:'#c89a60',top:'#e8c088',dark:'#8a6030',roof:'#e0b888'},
  river:{wall:'#c09060',top:'#d8b080',dark:'#7a5830',roof:'#d0a878'}, north:{wall:'#b89060',top:'#d0a878',dark:'#7a5830',roof:'#c8a070'},
  assur:{wall:'#b88a58',top:'#d0a070',dark:'#6a4a28',roof:'#c89868'}, elam:{wall:'#b08a68',top:'#c8a888',dark:'#6a5038',roof:'#c0a080'},
  syria:{wall:'#a8a090',top:'#c8c0b0',dark:'#686050',roof:'#b85a3a'}, coast:{wall:'#d8d0c0',top:'#f0ece0',dark:'#8a8478',roof:'#c86a4a'},
  island:{wall:'#d8c8a0',top:'#ece0c0',dark:'#8a7a58',roof:'#e0d0a8'}, anatolia:{wall:'#a88a60',top:'#c0a070',dark:'#5a4020',roof:'#7a4a2a'},
};
function cityCv(id){ const k='city'+id; if(SPR[k]) return SPR[k];
  const C=CITIES[id], st=CITY_STYLE[C.scene]||CITY_STYLE.meso, cv=mkCv(48,48), p=pxr(cv.getContext('2d'));
  // 城壁
  p(3,10,42,34,st.wall); p(3,10,42,3,st.top); p(3,41,42,3,st.dark);
  for(let x=3;x<45;x+=4) p(x,8,2,2,st.top);
  p(1,8,6,36,st.top); p(41,8,6,36,st.top); p(1,40,6,4,st.dark); p(41,40,6,4,st.dark);
  p(20,34,8,10,'#2a1a0c'); p(19,32,10,2,st.top);
  // 中の家
  for(const [x,y] of [[9,16],[30,16],[9,26],[31,26]]){ p(x,y,8,6,st.roof); p(x,y+6,8,2,st.dark); p(x+3,y+6,2,2,'#2a1a0c'); }
  const meso=['meso','mari','river','north','assur','elam'].includes(C.scene);
  if(meso && (C.big||C.zig||C.temple)){ p(17,14,14,4,'#c08850'); p(19,9,10,5,'#d09a60'); p(21,4,6,5,'#e0b070'); p(22,2,4,2,'#4a7ac8'); p(23,9,2,9,'#8a5a30'); }
  else { p(18,13,12,10,st.top); p(18,11,12,3,st.roof); for(let x=19;x<30;x+=3) p(x,16,1,6,st.dark); }
  if(C.port){ p(0,44,48,4,'#2f5cc0'); }
  return SPR[k]=outlineCv(cv,'#2a1808'); }

// ---------- 町の中のタイル ----------
const TOWN_PAL = {
  meso:{g:'#d8b878',g2:'#c0a060',p:'#c89a68',p2:'#a87a48',w:'#c08a50',wt:'#dcb078',wd:'#8a5a2a',h:'#d8b080',hf:'#b07a48',tr:'palm'},
  syria:{g:'#90b858',g2:'#78a048',p:'#b8b0a0',p2:'#908878',w:'#a09888',wt:'#c8c0b0',wd:'#686050',h:'#b85a3a',hf:'#a8a090',tr:'olive'},
  coast:{g:'#88b860',g2:'#70a048',p:'#d8d0c0',p2:'#b0a898',w:'#d0c8b8',wt:'#f0ece0',wd:'#8a8478',h:'#c86a4a',hf:'#e0d8c8',tr:'olive'},
  island:{g:'#e0cc90',g2:'#c8b478',p:'#d8d0c0',p2:'#b0a898',w:'#d0c8b8',wt:'#f0ece0',wd:'#8a8478',h:'#d8b880',hf:'#e0d8c8',tr:'palm'},
  anatolia:{g:'#8ab060',g2:'#709848',p:'#a89878',p2:'#887858',w:'#9a7a50',wt:'#b89868',wd:'#5a4020',h:'#7a4a2a',hf:'#a88a60',tr:'tree'},
};
function townPalOf(scene){ return scene==='island'?TOWN_PAL.island: scene==='syria'?TOWN_PAL.syria: scene==='coast'?TOWN_PAL.coast: scene==='anatolia'?TOWN_PAL.anatolia: TOWN_PAL.meso; }
function townTile(pal,ch,below,seed){
  const key='tt'+pal.g+ch+(below?1:0)+(seed%3); if(SPR[key]) return SPR[key];
  const cv=mkCv(16,16), c=cv.getContext('2d'), p=pxr(c), r=rnd32(seed+7);
  const ground=()=>{ p(0,0,16,16,pal.g); speckle(p,r,pal.g2,6); };
  switch(ch){
    case ',': case 'G': ground(); if(ch==='G'){ p(0,0,16,2,pal.wd); } break;
    case '.': p(0,0,16,16,pal.p); for(let y=0;y<16;y+=4){ p(0,y,16,1,pal.p2); for(let x=(y/4%2)*4;x<16;x+=8) p(x,y,1,4,pal.p2); } break;
    case '#': if(below){ p(0,0,16,16,pal.w); for(let y=3;y<16;y+=4) p(0,y,16,1,pal.wd); for(let y=0;y<16;y+=4) for(let x=((y/4)%2)*4;x<16;x+=8) p(x,y,1,3,pal.wd); }
              else { p(0,0,16,16,pal.wt); p(0,0,16,1,'#fff3'); p(2,2,4,4,pal.w); p(10,10,4,4,pal.w); } break;
    case 'H': case 'T': { const roof=ch==='T'?'#e8d098':pal.h; if(below){ p(0,0,16,16,pal.hf); for(let y=4;y<16;y+=5) p(0,y,16,1,pal.wd); if(ch==='T'){ p(0,2,16,2,'#3a6ac0'); } }
              else { p(0,0,16,16,roof); p(0,15,16,1,'#0002'); speckle(p,r,'#0001',5,2,1); } break; }
    case 'D': p(0,0,16,16,pal.hf); for(let y=4;y<16;y+=5) p(0,y,16,1,pal.wd); p(4,4,8,12,'#2a1a0c'); p(3,3,10,1,pal.wd); break;
    case 'M': ground(); p(1,2,14,4,'#c83a2a'); for(let x=1;x<15;x+=4) p(x,2,2,4,'#f0e8d0'); p(1,6,14,8,'#9a6a3a'); p(1,6,14,2,'#c89a5a'); p(2,8,3,2,'#e0c040'); p(7,8,3,2,'#6aa040'); p(11,8,3,2,'#c06030'); break;
    case 'W': ground(); p(3,3,10,10,'#8a8070'); p(5,5,6,6,'#2f5cc0'); p(5,5,6,1,'#1a3a80'); break;
    case 'F': ground(); p(0,6,16,2,'#8a5a2a'); p(0,11,16,2,'#8a5a2a'); p(2,4,2,11,'#6a4020'); p(12,4,2,11,'#6a4020'); break;
    case '~': p(0,0,16,16,'#3f78d8'); p(2,4,6,1,'#78a8f0'); p(9,10,5,1,'#78a8f0'); break;
    case 'P': ground(); break;
    case 'B': p(0,0,16,16,'#3f78d8'); p(0,2,16,12,'#a8783a'); for(let y=2;y<14;y+=3) p(0,y,16,1,'#7a5020'); p(1,13,2,3,'#5a3a1a'); p(13,13,2,3,'#5a3a1a'); break;
    case 'K': ground(); p(1,4,14,11,'#8a8070'); p(2,3,9,3,'#a8a090'); p(3,8,4,3,'#6a6050'); p(9,10,5,4,'#6a6050'); p(1,14,14,2,'#0003'); break;
    case 'R': ground(); p(3,8,5,4,'#7a6a5a'); p(9,5,4,3,'#6a5a4a'); p(6,12,6,2,'#3a2a1a'); break; // がれき
    default: ground();
  }
  return SPR[key]=cv; }
