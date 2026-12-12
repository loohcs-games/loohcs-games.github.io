'use strict';
// =====================================================================
//  縄文ムラ物語  —  2D ドット絵・斜め見下ろし 村づくり＋狩りゲーム
// =====================================================================

// ---------- util ----------
const $ = id => document.getElementById(id);
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rnd=(a,b)=>a+Math.random()*(b-a);
const ri=(a,b)=>Math.floor(rnd(a,b+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
function makeNoise(rng){const p=new Float32Array(65536);for(let i=0;i<65536;i++)p[i]=rng();
  return (x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;const g=(a,b)=>p[((b&255)<<8)|(a&255)];
    const s=t=>t*t*(3-2*t);const u=s(xf),v=s(yf);const a=g(xi,yi),b=g(xi+1,yi),c=g(xi,yi+1),d=g(xi+1,yi+1);
    return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;};}
const fbm=(n,x,y)=>n(x,y)*0.5+n(x*2,y*2)*0.3+n(x*4,y*4)*0.2;

// ---------- constants ----------
const N=64, TW=32, TH=16;
const T={GRASS:0,WATER:1,SAND:2,CLAY:3,DIRT:4,PADDY:5};
const SEASONS=['春','夏','秋','冬'];
const DAY_LEN=90, DPS=4;           // 1日=90秒, 1季節=4日
const VILLAGE_R=15;
const RES={meat:'肉',fish:'魚',shell:'貝',nuts:'木の実',rice:'米',wood:'木',stone:'石',clay:'粘土',hide:'毛皮',pottery:'土器',bronze:'青銅',dotaku:'銅鐸',obsidian:'黒曜石',jade:'ヒスイ',dogu:'土偶'};
const FOODS=['meat','fish','shell','nuts','rice'];
const BLD={
  house :{name:'竪穴住居',era:0,cost:{wood:20,hide:3},desc:'住める人数 +4'},
  pit   :{name:'貯蔵穴',era:0,cost:{wood:8,stone:8},desc:'食料の上限 +30・肉や魚が腐りにくくなる'},
  kiln  :{name:'土器づくり場',era:0,cost:{wood:12,stone:10},desc:'毎朝、粘土2＋木1で土器を焼く(最大2個)。調べると今すぐ1個焼ける'},
  circle:{name:'環状列石',era:0,cost:{stone:40,pottery:5},desc:'祈りの場。弥生へ進む条件のひとつ'},
  tower :{name:'物見櫓',era:0,cost:{wood:25,stone:8},desc:'近づく猪・熊・敵を弓で射る'},
  paddy :{name:'水田',era:1,cost:{wood:3},desc:'水辺3マス以内に。春夏に植え、3日で実る(米10)'},
  kura  :{name:'高床倉庫',era:1,cost:{wood:30,stone:10},desc:'食料の上限 +80'},
  fence :{name:'柵',era:1,cost:{wood:4},desc:'敵や獣を通さない（自分と村人は通れる）'},
  trade :{name:'交易の浜',era:1,cost:{wood:15,pottery:5},desc:'砂浜に。毎朝 土器2か毛皮2を青銅1と交換'},
  forge :{name:'青銅工房',era:1,cost:{wood:15,stone:15},desc:'毎朝 青銅3＋木3で銅鐸を1つつくる'},
};
const TOOLS={
  bow   :{name:'弓矢',era:0,cost:{wood:5,stone:3},desc:'Fキーで矢を放つ'},
  axe   :{name:'石斧',era:0,cost:{wood:3,stone:5},desc:'木を切ると2倍とれる'},
  basket:{name:'大きな籠',era:0,cost:{wood:8,hide:2},desc:'持てる量 30 → 60'},
  canoe :{name:'丸木舟',era:0,cost:{wood:25},desc:'川や海の上を進める'},
  obs   :{name:'黒曜石の槍',era:0,cost:{obsidian:3,wood:2},desc:'攻撃力+1（矢も強くなる）'},
  torch :{name:'松明',era:0,cost:{wood:4,hide:1},desc:'洞窟でコウモリに襲われにくい・夜も明るい'},
  sword :{name:'青銅の剣',era:1,cost:{bronze:2},desc:'攻撃力が2倍'},
};
const JOBS={
  gather:{name:'採集',desc:'木の実・山菜・貝'},
  wood:{name:'木こり',desc:'木を切る'},
  fish:{name:'漁',desc:'魚をとる'},
  hunt:{name:'狩り',desc:'肉と毛皮'},
  clay:{name:'粘土掘り',desc:'土器の材料'},
  stone:{name:'石切り',desc:'岩から石'},
  farm:{name:'稲作',desc:'水田の田植え・稲刈り',era:1},
};
const ANIM={
  rabbit:{name:'ウサギ',hp:1,walk:0.8,run:4.0,fear:4,flee:true,meat:1,hide:1,w:0.3},
  deer:{name:'シカ',hp:3,walk:1.0,run:3.6,fear:5,flee:true,meat:4,hide:2,w:0.4},
  boar:{name:'イノシシ',hp:5,walk:0.9,charge:3.5,dmg:2,meat:5,hide:1,w:0.4},
  bear:{name:'クマ',hp:12,walk:0.8,charge:3.0,dmg:3,aggro:5,meat:8,hide:3,w:0.5},
  raider:{name:'他のムラの者',hp:3,walk:1.7,dmg:1,w:0.35},
  wolf:{name:'オオカミ',hp:3,walk:1.2,charge:3.7,dmg:1,aggro:5,meat:2,hide:2,w:0.35},
  nushi:{name:'山のヌシ',hp:40,walk:0.9,charge:5.5,dmg:2,meat:30,hide:8,boss:true},
  akame:{name:'赤目の大熊',hp:55,walk:0.9,charge:2.6,dmg:3,meat:30,hide:10,boss:true},
};
const TRAITS={
  hard:{name:'働き者',d:'仕事が速い',speed:1.4},
  lazy:{name:'のんびり屋',d:'仕事がゆっくり。でも元気',speed:0.75,mood:1},
  strong:{name:'力持ち',d:'一度に多く運ぶ',yield:1},
  glutton:{name:'食いしん坊',d:'2人分食べる',eat:2},
  hunter:{name:'狩りの名手',d:'狩りがよく成功する',hunt:0.35},
  singer:{name:'歌い手',d:'ムラの元気が毎日上がる',mood:2},
  clever:{name:'器用',d:'いると土器場が1個多く焼く',kiln:1},
  brave:{name:'勇敢',d:'敵が来ると戦う',brave:1},
};
const NAMES=['カヤ','ソラ','イワ','ナギ','ホムラ','ツチ','ミオ','タキ','ハル','コマ','ユラ','シシ','アケ','ヨモ','クリ','サザ','トビ','ウミ','ヒナ','モリ','カガ','スズ','オト','ニギ','マツ','アユ','ヤマ','フキ','セリ','キジ','ホシ','ツバキ','アワ','ヒエ','クマ','イサ','ノノ','ワカ','エナ','トキ'];
const RANKS=[{n:'小さなムラ',p:0},{n:'ムラ',p:5},{n:'大きなムラ',p:10},{n:'栄えるムラ',p:16},{n:'クニのはじまり',p:22}];

// ---------- canvas ----------
const cv=$('c'), ctx=cv.getContext('2d');
const lcv=document.createElement('canvas'), lctx=lcv.getContext('2d');
let W=480,H=270,SCALE=2;
function resize(){
  SCALE=Math.max(2,Math.floor(Math.min(innerWidth/440,innerHeight/260)));
  W=Math.ceil(innerWidth/SCALE);H=Math.ceil(innerHeight/SCALE);
  cv.width=lcv.width=W;cv.height=lcv.height=H;
  cv.style.width=W*SCALE+'px';cv.style.height=H*SCALE+'px';
  ctx.imageSmoothingEnabled=false;
}
addEventListener('resize',resize);resize();

// ---------- sprite helpers ----------
function mk(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');fn(g,w,h);return c;}
function rgb(c,f=1){return `rgb(${clamp(c[0]*f|0,0,255)},${clamp(c[1]*f|0,0,255)},${clamp(c[2]*f|0,0,255)})`;}
function P(g,x,y,c){g.fillStyle=c;g.fillRect(x|0,y|0,1,1);}
function lineP(g,x0,y0,x1,y1,c){x0|=0;y0|=0;x1|=0;y1|=0;const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;
  for(let n=0;n<200;n++){P(g,x0,y0,c);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx;}if(e2<=dx){e+=dx;y0+=sy;}}}
function ell(g,cx,cy,rx,ry,c){for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++)if((x*x)/(rx*rx||1)+(y*y)/(ry*ry||1)<=1){const col=typeof c==='function'?c(x,y):c;if(col)P(g,cx+x,cy+y,col);}}
function fromArr(arr,pal){const h=arr.length,w=arr[0].length;return mk(w,h,g=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const ch=arr[y][x];if(ch!=='.'&&pal[ch])P(g,x,y,pal[ch]);}});}
function flip(c){return mk(c.width,c.height,g=>{g.translate(c.width,0);g.scale(-1,1);g.drawImage(c,0,0);});}
const SH='rgba(0,0,0,0.28)';

// ---------- tiles ----------
const GRASS_C=[[116,176,78],[76,152,60],[158,148,70],[232,238,246]];
function tileGen(fn,seed){const r=mulberry(seed);return mk(32,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<32;x++){
  const m=Math.abs(x+0.5-16)/16+Math.abs(y+0.5-8)/8;if(m>1.07)continue;const c=fn(x,y,r,m);if(c)P(g,x,y,c);}});}
let TILES=[];
function buildTiles(){
  TILES=[];
  for(let s=0;s<4;s++){
    const G=GRASS_C[s],o={grass:[],sand:[],clay:[],dirt:[],water:[],paddy:[]};
    for(let v=0;v<3;v++){
      o.grass.push(tileGen((x,y,r)=>{const q=r();
        if(s===3){if(q<0.06)return rgb([150,172,150]);return rgb(G,0.95+r()*0.06);}
        if(s===2&&q<0.04)return rgb([206,120,56]);
        if(s===0&&q<0.015)return rgb([250,236,120]);
        if(q<0.06)return rgb(G,0.78);if(q<0.1)return rgb(G,1.15);return rgb(G,0.94+r()*0.1+(v-1)*0.02);},s*10+v));
      o.sand.push(tileGen((x,y,r)=>{const q=r();if(s===3&&q<0.25)return rgb([240,240,240]);if(q<0.05)return rgb([180,150,110]);if(q<0.02)return rgb([250,250,250]);return rgb([224,204,146],0.95+r()*0.08);},s*10+v+100));
      o.clay.push(tileGen((x,y,r)=>{const q=r();if(s===3&&q<0.3)return rgb([236,236,240]);if(q<0.1)return rgb([140,92,70]);return rgb([176,118,88],0.93+r()*0.1);},s*10+v+200));
      o.dirt.push(tileGen((x,y,r)=>{const q=r();if(s===3&&q<0.45)return rgb([226,226,232]);if(q<0.08)return rgb([110,80,56]);if(q<0.03)return rgb([160,150,140]);return rgb([146,108,72],0.93+r()*0.1);},s*10+v+300));
    }
    const WB=s===3?[78,118,158]:[52,112,178];
    for(let f=0;f<4;f++)o.water.push(tileGen((x,y,r)=>{if(((x+y*3+f*4)%19)<1.3&&r()<0.8)return rgb([158,206,242]);return rgb(WB,0.95+r()*0.08);},s*10+f+400));
    for(let st=0;st<5;st++)o.paddy.push(tileGen((x,y,r,m)=>{
      if(m>0.84)return s===3?rgb([220,220,226]):rgb([128,96,62],0.95+r()*0.1);
      const sprout=(x%4===1)&&(y%2===0);
      if(st===4&&(sprout||r()<0.35))return rgb([226,190,72],0.9+r()*0.2);
      if(st>0&&sprout&&r()<0.4+st*0.2)return rgb(st===3?[70,150,50]:[110,190,80],0.9+r()*0.2);
      if(st===3&&r()<0.4)return rgb([80,160,60]);
      if(s===3)return rgb([160,180,196]);
      return rgb([98,128,132],0.95+r()*0.08);},s*10+st+500));
    TILES.push(o);
  }
}
const OUTLINE=mk(32,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<32;x++){const m=Math.abs(x+0.5-16)/16+Math.abs(y+0.5-8)/8;if(m<=1&&m>0.86)P(g,x,y,'#fff');}});

// ---------- object sprites ----------
const SPR={};
function spr(key,fn){if(!SPR[key])SPR[key]=fn();return SPR[key];}
// returns {c, ax, ay} anchor = tile center position inside sprite
function treeSpr(kind,s,v){return spr(`t_${kind}_${s}_${v}`,()=>{
  const r=mulberry(v*131+kind.length*17+s*7+1);
  const c=mk(34,46,g=>{
    ell(g,17,41,9,3,SH);
    const trunk=[110,74,44];
    for(let y=24;y<42;y++)for(let x=15;x<=18;x++)P(g,x,y,rgb(trunk,x===15?1.2:x===18?0.75:1));
    if(kind==='pine'){
      const C=[38,104,62];
      for(let k=0;k<4;k++){const top=3+k*7,hgt=12;for(let y=0;y<hgt;y++){const hw=Math.floor((y+2)*(0.55+k*0.12));
        for(let x=-hw;x<=hw;x++){let f=x<0?1.15:0.85;if(r()<0.15)f*=0.85;let col=rgb(C,f);
          if(s===3&&y<3&&r()<0.85)col=rgb([240,244,250]);P(g,17+x,top+y,col);}}}
      return;}
    if(s===3){ // 冬：葉が落ちる
      const B=[96,70,48];
      lineP(g,17,26,17,8,rgb(B));lineP(g,17,20,9,10,rgb(B));lineP(g,17,18,26,8,rgb(B));lineP(g,17,14,12,5,rgb(B));lineP(g,17,13,22,4,rgb(B));
      lineP(g,12,15,7,13,rgb(B));lineP(g,22,13,28,13,rgb(B));
      for(let i=0;i<14;i++)P(g,8+r()*20,5+r()*8,'#eef2f8');return;}
    let C;
    if(kind==='chest')C=[[150,200,96],[70,138,54],[196,160,62]][s];
    else C=[[134,196,96],[62,140,60],[206,112,52]][s];
    if(kind==='tree'&&s===2&&v===1)C=[220,170,60];
    const blobs=[[17,15,10],[10,20,7],[24,20,7],[17,8,7],[12,11,6],[22,11,6]];
    for(const[bx,by,br]of blobs)ell(g,bx,by,br,br,(x,y)=>{const l=(x+y)/br;let f=l<-0.7?1.22:l<0.2?1:0.78;if(r()<0.12)f*=0.88;return rgb(C,f);});
    if(kind==='tree'&&s===0&&v===0)for(let i=0;i<40;i++)P(g,8+r()*18,4+r()*20,'#f7c6d8');
    if(kind==='chest'&&s===0)for(let i=0;i<20;i++)P(g,8+r()*18,4+r()*20,'#f4ecb0');
    if(kind==='chest'&&s===2)for(let i=0;i<16;i++){const x=8+r()*18,y=6+r()*18;P(g,x,y,'#8a5a24');P(g,x+1,y,'#6b8a28');}
  });
  return {c,ax:17,ay:40};});}
const stumpSpr=()=>spr('stump',()=>({c:mk(14,10,g=>{ell(g,7,7,6,2,SH);for(let y=2;y<8;y++)for(let x=3;x<11;x++)P(g,x,y,rgb([120,80,48],x<5?1.2:1));ell(g,7,2,4,1,'#d8b47a');}),ax:7,ay:7}));
function bushSpr(s,full){return spr(`b_${s}_${full}`,()=>{const r=mulberry(s*5+(full?1:0)+77);
  const C=[[110,180,80],[70,148,64],[150,130,64],[140,120,96]][s];
  const c=mk(20,16,g=>{ell(g,10,13,8,2,SH);ell(g,10,9,8,5,(x,y)=>{let f=(x+y)<-3?1.2:(x+y)>3?0.8:1;if(r()<0.15)f*=0.85;return rgb(C,f);});
    if(full&&s===1)for(let i=0;i<9;i++)P(g,4+r()*12,6+r()*6,'#d8303a');
    if(full&&s===2)for(let i=0;i<9;i++)P(g,4+r()*12,6+r()*6,'#5a2a6a');
    if(full&&s===0)for(let i=0;i<7;i++)P(g,4+r()*12,5+r()*6,'#e8f080');
    if(s===3)for(let i=0;i<14;i++)P(g,3+r()*14,4+r()*3,'#f0f4fa');});
  return{c,ax:10,ay:12};});}
function rockSpr(s,v){return spr(`r_${s}_${v}`,()=>{const r=mulberry(v*9+3);const c=mk(22,16,g=>{ell(g,11,13,9,2,SH);
  ell(g,11,9,8+v,6,(x,y)=>{const l=(x+y*1.5)/8;let f=l<-0.5?1.25:l<0.4?1:0.72;if(r()<0.1)f*=0.85;return rgb([132,130,124],f);});
  if(s===3)ell(g,10,5,5,2,'#f0f4fa');});return{c,ax:11,ay:12};});}
function houseSpr(s,era){return spr(`h_${s}_${era}`,()=>{const r=mulberry(11+s);const c=mk(42,36,g=>{
  ell(g,21,30,18,5,SH);ell(g,21,29,16,4,rgb([118,88,58]));
  const straw=era?[204,170,100]:[190,152,86];
  for(let y=3;y<=29;y++){const hw=Math.round((y-3)/26*15);for(let x=-hw;x<=hw;x++){const u=hw?x/hw:0;
    let f=1.12-(u+1)*0.18;if((Math.floor((u+1)*7+0.5))%2===0)f*=0.88;if(y===12||y===20)f*=0.72;if(r()<0.1)f*=0.9;
    let col=rgb(straw,f);if(s===3&&y<16&&r()<0.85)col=rgb([238,242,248],f>1?1:0.92);P(g,21+x,y,col);}}
  for(let y=20;y<=29;y++)for(let x=-3;x<=3;x++){if(y===20&&Math.abs(x)>1)continue;P(g,21+x,y,'#2a1c12');}
  P(g,21,3,'#3a2a1a');P(g,20,4,'#3a2a1a');P(g,22,4,'#3a2a1a');
  if(era){lineP(g,15,6,21,1,'#6b4a2a');lineP(g,27,6,21,1,'#6b4a2a');}
  });return{c,ax:21,ay:29};});}
function kuraSpr(s){return spr(`k_${s}`,()=>{const r=mulberry(5);const c=mk(38,50,g=>{
  ell(g,19,45,15,4,SH);const wd=[150,104,62];
  for(const px of[8,14,24,30])for(let y=30;y<46;y++)P(g,px,y-(px===14||px===24?2:0),rgb(wd,px<19?1.1:0.8));
  for(const px of[8,30])ell(g,px,33,2,1,'#5a4030');
  for(let x=5;x<=33;x++){P(g,x,29,rgb(wd,0.7));P(g,x,30,rgb(wd,0.6));}
  for(let y=17;y<29;y++)for(let x=7;x<=31;x++){let f=x<19?1.1:0.82;if(x%3===0)f*=0.8;P(g,x,y,rgb(wd,f));}
  for(let y=18;y<26;y++)for(let x=17;x<=21;x++)P(g,x,y,'#3a2616');
  for(let y=2;y<18;y++){const hw=6+Math.round(y*0.85);for(let x=-hw;x<=hw;x++){let f=x<0?1.12:0.85;if(r()<0.12)f*=0.85;if(y===2)f*=0.7;
    let col=rgb([196,160,92],f);if(s===3&&r()<0.8)col=rgb([236,240,246],f>1?1:0.9);P(g,19+x,y,col);}}
  lineP(g,22,44,26,30,'#6b4a2a');lineP(g,24,44,28,30,'#6b4a2a');for(let y=32;y<44;y+=3)lineP(g,22+(44-y)*0.28,y,24+(44-y)*0.28,y,'#6b4a2a');
  });return{c,ax:19,ay:44};});}
const pitSpr=s=>spr('pit'+s,()=>({c:mk(26,16,g=>{ell(g,13,9,11,5,rgb([118,86,58]));ell(g,13,9,8,3,'#1e140c');
  for(let x=5;x<=14;x++)for(let y=6;y<=11;y++)if(((x-13)**2)/80+((y-9)**2)/12<=1)P(g,x,y,rgb([150,106,64],x%3?1:0.8));
  if(s===3)ell(g,18,6,3,1,'#eef2f8');}),ax:13,ay:9}));
const kilnSpr=()=>spr('kiln',()=>({c:mk(36,26,g=>{ell(g,16,19,13,5,SH);
  for(let a=0;a<12;a++){const x=16+Math.cos(a/12*6.28)*10,y=18+Math.sin(a/12*6.28)*4;ell(g,x,y,2,1,(xx,yy)=>rgb([140,136,128],yy<0?1.2:0.85));}
  ell(g,16,18,7,2,'#3a2a22');
  const pot=(px,py)=>{for(let y=0;y<9;y++){const hw=y<2?4:3-(y>6?1:0);for(let x=-hw;x<=hw;x++)P(g,px+x,py+y,rgb([170,110,70],x<0?1.15:0.85));}
    lineP(g,px-3,py+4,px+3,py+4,'#7a4a2a');P(g,px-4,py-1,'#a06a40');P(g,px+4,py-1,'#a06a40');P(g,px-2,py-1,'#a06a40');};
  pot(30,9);pot(26,13);}),ax:16,ay:18}));
const circleSpr=s=>spr('circ'+s,()=>({c:mk(44,30,g=>{const st=(x,y,h)=>{for(let yy=0;yy<h;yy++)for(let xx=0;xx<3;xx++)P(g,x+xx,y-yy,rgb([150,146,138],xx===0?1.25:xx===2?0.75:1));if(s===3){P(g,x,y-h,'#f0f4fa');P(g,x+1,y-h,'#f0f4fa');}};
  ell(g,22,20,18,7,'rgba(0,0,0,0.12)');const pts=[];for(let a=0;a<12;a++)pts.push([22+Math.cos(a/12*6.28)*16,20+Math.sin(a/12*6.28)*6]);
  pts.sort((a,b)=>a[1]-b[1]);for(const[x,y]of pts){if(y<20)st(x-1,y,5);}
  for(let yy=0;yy<14;yy++)for(let xx=0;xx<4;xx++)P(g,20+xx,20-yy,rgb([160,150,140],xx<2?1.2:0.8));
  for(const[x,y]of pts){if(y>=20)st(x-1,y,5);}}),ax:22,ay:20}));
const towerSpr=s=>spr('tower'+s,()=>({c:mk(32,60,g=>{ell(g,16,55,11,3,SH);const wd=[140,96,58];
  for(const px of[7,24])for(let y=18;y<56;y++)P(g,px+(y>40?0:0),y,rgb(wd,px<16?1.1:0.8));
  for(const px of[11,20])for(let y=18;y<53;y++)P(g,px,y,rgb(wd,0.7));
  for(let y=24;y<52;y+=9){lineP(g,7,y,24,y+8,rgb(wd,0.75));lineP(g,24,y,7,y+8,rgb(wd,0.75));}
  for(let y=16;y<20;y++)for(let x=4;x<=27;x++)P(g,x,y,rgb(wd,x%3?1:0.75));
  for(let y=6;y<16;y++)for(const px of[5,26])P(g,px,y,rgb(wd,0.8));
  for(let y=0;y<7;y++){const hw=4+y*2;for(let x=-hw;x<=hw;x++)P(g,16+x,y,s===3&&y<4?'#eef2f8':rgb([190,150,84],x<0?1.1:0.85));}}),ax:16,ay:55}));
const fenceSpr=s=>spr('fence'+s,()=>({c:mk(32,24,g=>{for(let i=0;i<10;i++){const x=2+i*3,y=10+Math.abs(i-4.5)*0.9;
  for(let yy=0;yy<10;yy++)P(g,x,y+yy-4,rgb([132,92,54],yy<1?1.3:1));P(g,x,y-5,'#d8b47a');if(s===3)P(g,x,y-5,'#f0f4fa');}
  lineP(g,2,13,30,13,'#5a3c22');lineP(g,2,10,30,10,'#5a3c22');}),ax:16,ay:15}));
const tradeSpr=s=>spr('trade'+s,()=>({c:mk(44,32,g=>{ell(g,22,26,18,4,SH);
  for(let y=0;y<5;y++)for(let x=-14+y;x<=-2-y+14;x++){}
  // 丸木舟
  for(let x=4;x<=26;x++){const d=Math.min(x-4,26-x);const h=d>2?3:2;for(let y=0;y<h;y++)P(g,x,26-y+ (d<2?-1:0),rgb([120,80,46],y===h-1?1.25:0.9));}
  // 小屋
  for(let y=6;y<22;y++){const hw=Math.round((y-6)*0.7)+2;for(let x=-hw;x<=hw;x++)P(g,32+x,y,s===3&&y<12?'#eef2f8':rgb([190,150,84],x<0?1.1:0.85));}
  for(let y=16;y<22;y++)for(let x=-2;x<=2;x++)P(g,32+x,y,'#2a1c12');
  ell(g,38,22,2,3,rgb([170,110,70]));ell(g,41,23,2,2,rgb([90,160,150]));}),ax:22,ay:24}));
const forgeSpr=s=>spr('forge'+s,()=>({c:mk(40,38,g=>{ell(g,20,33,16,4,SH);
  for(let y=6;y<32;y++){const hw=Math.round((y-6)*0.55)+2;for(let x=-hw;x<=hw;x++){let col=rgb([180,142,80],x<0?1.1:0.85);if(s===3&&y<16)col='#eef2f8';P(g,14+x,y,col);}}
  for(let y=24;y<32;y++)for(let x=-2;x<=2;x++)P(g,14+x,y,'#2a1c12');
  for(let y=16;y<33;y++){const hw=y<20?2:4;for(let x=-hw;x<=hw;x++)P(g,30+x,y,rgb([166,112,80],x<0?1.15:0.8));}
  ell(g,30,29,2,1,'#ffb040');}),ax:20,ay:32}));
const hearthSpr=()=>spr('hearth',()=>({c:mk(24,14,g=>{for(let a=0;a<10;a++){const x=12+Math.cos(a/10*6.28)*8,y=7+Math.sin(a/10*6.28)*3;ell(g,x,y,2,1,(xx,yy)=>rgb([150,144,134],yy<0?1.2:0.8));}
  ell(g,12,7,5,1,'#2a2018');}),ax:12,ay:7}));

const caveSpr=s=>spr('cave'+s,()=>({c:mk(44,34,g=>{const r=mulberry(4);ell(g,22,28,20,5,SH);
  ell(g,22,20,19,12,(x,y)=>{const l=(x+y*1.4)/14;let f=l<-0.5?1.2:l<0.4?1:0.7;if(r()<0.12)f*=0.85;return (s===3&&y<-6)?'#eef2f8':rgb([120,116,108],f);});
  ell(g,22,24,7,7,(x,y)=>y>=-6?'#0c0806':null);for(let x=16;x<=28;x++)P(g,x,30,'#0c0806');}),ax:22,ay:29}));
const bigtreeSpr=s=>spr('big'+s,()=>{const r=mulberry(77);const C=s===3?[60,110,70]:s===2?[190,120,50]:[50,128,60];
  const c=mk(64,80,g=>{ell(g,32,74,20,5,SH);for(let y=40;y<75;y++){const hw=5+Math.max(0,y-66);for(let x=-hw;x<=hw;x++)P(g,32+x,y,rgb([100,70,44],x<-2?1.2:x>2?0.75:1));}
    for(const[bx,by,br]of[[32,30,20],[18,38,12],[46,38,12],[32,14,13],[20,20,11],[44,20,11]])
      ell(g,bx,by,br,br-2,(x,y)=>{const l=(x+y)/br;let f=l<-0.7?1.22:l<0.2?1:0.78;if(r()<0.12)f*=0.88;let col=rgb(C,f);if(s===3&&y<-br*0.4&&r()<0.8)col='#eef2f8';return col;});
    for(let a=0;a<8;a++)ell(g,32+Math.cos(a/8*6.28)*14,74+Math.sin(a/8*6.28)*4,1,1,'#9a968e');});return{c,ax:32,ay:74};});
const springSpr=s=>spr('spr'+s,()=>({c:mk(30,16,g=>{ell(g,15,8,13,6,'#8a8a84');ell(g,15,8,11,5,(x,y)=>rgb(s===3?[150,190,220]:[90,170,220],y<0?1.15:0.95));P(g,11,6,'#fff');P(g,18,9,'#fff');}),ax:15,ay:8}));
const whaleSpr=()=>spr('whale',()=>({c:mk(48,20,g=>{ell(g,22,14,20,4,SH);ell(g,22,11,18,6,(x,y)=>rgb([70,80,96],y<-1?1.25:y>3?0.75:1));
  for(let y=0;y<8;y++)for(let x=0;x<4;x++)if(x<=y/2)P(g,40+x,6+y,rgb([70,80,96]));ell(g,10,9,1,1,'#111');lineP(g,6,13,16,14,'#c8c8c8');}),ax:22,ay:14}));
const poleSpr=v=>spr('pole'+v,()=>({c:mk(10,30,g=>{ell(g,5,27,4,1,SH);for(let y=2;y<28;y++)for(let x=3;x<7;x++)P(g,x,y,rgb([150,104,60],x<5?1.15:0.8));
  const fc=v?'#c84030':'#2a1c12';P(g,4,6,fc);P(g,6,6,fc);lineP(g,4,9,6,9,fc);P(g,4,15,fc);P(g,6,15,fc);lineP(g,3,18,6,18,fc);lineP(g,2,2,7,2,'#d8b47a');}),ax:5,ay:27}));
const lairSpr=s=>spr('lair'+s,()=>({c:mk(30,14,g=>{const r=mulberry(9);for(let i=0;i<30;i++){const x=4+r()*22,y=3+r()*8;lineP(g,x,y,x+r()*5-2,y+r()*3-1,r()<0.3?'#e8e0d0':'#6b4a2a');}
  if(s===3)for(let i=0;i<10;i++)P(g,4+r()*22,3+r()*6,'#f0f4fa');}),ax:15,ay:8}));
const digSpr=()=>spr('dig',()=>({c:mk(12,6,g=>{ell(g,6,3,5,2,'#7a5a3a');ell(g,6,2,3,1,'#9a7a50');}),ax:6,ay:3}));

function objSprite(o,s){
  switch(o.t){
    case'cave':return caveSpr(s);
    case'bigtree':return bigtreeSpr(s);
    case'spring':return springSpr(s);
    case'whale':return whaleSpr();
    case'pole':return poleSpr(o.v||0);
    case'lair':return lairSpr(s);
    case'dig':return digSpr();
    case'tree':case'pine':case'chest':return treeSpr(o.t,s,o.v||0);
    case'stump':return stumpSpr();
    case'bush':return bushSpr(s,o.hp>0);
    case'rock':return rockSpr(s,o.v||0);
    case'house':return houseSpr(s,S.era);
    case'kura':return kuraSpr(s);
    case'pit':return pitSpr(s);
    case'kiln':return kilnSpr();
    case'circle':return circleSpr(s);
    case'tower':return towerSpr(s);
    case'fence':return fenceSpr(s);
    case'trade':return tradeSpr(s);
    case'forge':return forgeSpr(s);
    case'hearth':return hearthSpr();
  }
}

// ---------- character sprites ----------
const HUM_TOP=[
"....HHHH....",
"...HHHHHH...",
"..RRRRRRRR..",
"..HSSSSSSH..",
"..SSESSESS..",
"...SSSSSS...",
"....SSSS....",
"..CCCCCCCC..",
".SCCACCACCS.",
".SCCCAACCCS.",
".S.CCCCCC.S.",
"...CCCCCC...",
"...CACACAC..",
];
const HUM_FEM={3:".HHSSSSSSHH.",4:".HSSESSESSH.",5:".HHSSSSSSHH.",6:".H..SSSS..H."};
const LEGS=[["....L..L....","....L..L....","...FF..FF..."],["...L....L...","...L....L...","..FF....FF.."],[".....LL.....",".....LL.....","....FFFF...."]];
function humanSet(pal,fem){
  const pl=Object.assign({},pal);if(!pl.R)pl.R=pl.H;
  const frames=LEGS.map(lg=>{const top=HUM_TOP.map((row,i)=>fem&&HUM_FEM[i]?HUM_FEM[i]:row);return fromArr(top.concat(lg),pl);});
  return{r:frames,l:frames.map(flip)};
}
const SKIN=['#e0aa78','#d49a68','#c88c5c'];
const LOOKS={};
function look(key){
  if(LOOKS[key])return LOOKS[key];
  let set;
  if(key==='player')set=humanSet({H:'#2a1e16',R:'#c8402c',S:'#e0aa78',E:'#1a1010',C:'#8a5e36',A:'#d8b47a',L:'#c88c5c',F:'#4a3220'},false);
  else if(key==='elder')set=humanSet({H:'#e8e8e0',R:'#c8402c',S:'#d49a68',E:'#1a1010',C:'#6a4a8a',A:'#e8c060',L:'#c08458',F:'#4a3220'},false);
  else if(key==='child')set=humanSet({H:'#3a2a1c',S:'#e8b080',E:'#1a1010',C:'#a07040',A:'#e0c890',L:'#e8b080',F:'#4a3220'},true);
  else if(key==='raider')set=humanSet({H:'#1a1410',R:'#202020',S:'#c88c5c',E:'#ff3020',C:'#5a3c3c',A:'#b02a2a',L:'#a87048',F:'#2a1a10'},false);
  else{const[era,v]=key.split('_').slice(1).map(Number);const r=mulberry(v*13+era*7+3);
    const hair=pick(['#2a1e16','#3a2a1c','#1e1612']);const sk=SKIN[v%3];
    const C=era?pick(['#e4d8b4','#d8cca4','#e8e0c8']):pick(['#8a5e36','#7a5430','#a07040','#6e5034']);
    const A=era?pick(['#a03828','#3a5a8a','#6a4a2a']):pick(['#d8b47a','#c09060','#e0c890']);
    set=humanSet({H:hair,S:sk,E:'#1a1010',C,A,L:sk,F:'#4a3220',R:v%4===0?'#3a6a8a':hair},v%2===1);}
  return LOOKS[key]=set;
}
const ANIM_ART={
  deer:[["............b.b.","............b.b.","............bb..","...........DDD..","...........DDDe.","..........DD....","..DDDDDDDDDD....",".DDdDDdDDDD.....",".DDDDDDDDDD.....","..D.D...D.D.....","..D.D...D.D.....","..k.k...k.k....."],
        ["............b.b.","............b.b.","............bb..","...........DDD..","...........DDDe.","..........DD....","..DDDDDDDDDD....",".DDdDDdDDDD.....",".DDDDDDDDDD.....","...DD...DD......","..D..D.D..D.....",".k....kk...k...."]],
  boar:[["..............","....BBBBBBB...","..BBBBBBBBBBB.",".BBBbBBBBBBBBn",".BBBBBBBBBBBw.","..BBBBBBBBBB..","..B.B...B.B...","..k.k...k.k..."],
        ["..............","....BBBBBBB...","..BBBBBBBBBBB.",".BBBbBBBBBBBBn",".BBBBBBBBBBBw.","..BBBBBBBBBB..","...BB...BB....","..k..k.k..k..."]],
  rabbit:[[".....ee.",".....ee.","..WWWWW.",".WWWWWWk",".WWWWWW.","..W..W.."],[".....ee.","....ee..","..WWWWW.",".WWWWWWk",".WWWWWW.",".W....W."]],
  bear:[["..............KK..","...KKKKKKKKKKKKKK.","..KKKKKKKKKKKKKKKn",".KKKKKKKKKKKKKKKK.",".KKKKKKKKKKKKKKK..",".KKKKKKKKKKKKKK...","..KKKKKKKKKKKKK...","..KKK.....KKK.....","..KKK.....KKK.....","..kk......kk......"],
        ["..............KK..","...KKKKKKKKKKKKKK.","..KKKKKKKKKKKKKKKn",".KKKKKKKKKKKKKKKK.",".KKKKKKKKKKKKKKK..",".KKKKKKKKKKKKKK...","..KKKKKKKKKKKKK...","...KKK...KKK......","...KKK...KKK......","...kk.....kk......"]],
};
const ANIM_PAL={
  deer:{D:'#a06a3a',d:'#f0e0c0',e:'#1a1010',b:'#d8c8a0',k:'#3a2618'},
  boar:{B:'#5a4434',b:'#2a1a12',n:'#c89a8a',w:'#f0f0e0',k:'#2a1a12'},
  rabbit:{W:'#c8b8a0',e:'#b8a890',k:'#3a1a1a'},
  rabbitW:{W:'#f4f4f4',e:'#e8e0e0',k:'#d03030'},
  bear:{K:'#3a2a20',n:'#8a6a50',k:'#1a120c'},
  wolf:{G:'#8a8a90',g:'#d0d0d4',e:'#ffd040',k:'#2a2a2a'},
  nushi:{B:'#b8b0a4',b:'#6a6058',n:'#d8a8a0',w:'#fffff0',k:'#3a3028'},
  akame:{K:'#241a16',n:'#ff2a1a',k:'#0a0806'},
};
ANIM_ART.wolf=[["...........gg.","...........GG.","..........GGGe","G.GGGGGGGGGGG.",".GGGGGGGGGGk..",".GggggGGGGG...","..G.G...G.G...","..k.k...k.k..."],
               ["...........gg.","...........GG.","..........GGGe","G.GGGGGGGGGGG.",".GGGGGGGGGGk..",".GggggGGGGG...","...GG...GG....","..k..k.k..k..."]];
ANIM_ART.nushi=ANIM_ART.boar;ANIM_ART.akame=ANIM_ART.bear;
function animSet(kind,winter){const key=kind+(winter&&kind==='rabbit'?'W':'');return spr('a_'+key,()=>{const fr=ANIM_ART[kind].map(a=>fromArr(a,ANIM_PAL[key]));return{r:fr,l:fr.map(flip)};});}
// 長老の顔（会話ウィンドウ用）
const FACES={
  elder:["....WWWWWW....","...WWWWWWWW...","..WWWWWWWWWW..","..RRRRRRRRRR..","..WSSSSSSSSW..",".WSSSSSSSSSSW.",".WSEESSSSEESW.",".WSSSSSSSSSSW.",".WSSSSnnSSSSW.","..WWWWWWWWWW..","..WWWWmmWWWW..","...WWWWWWWW...","....WWWWWW....","...CCCCCCCC..."],
  vil:["....HHHHHH....","...HHHHHHHH...","..HHHHHHHHHH..","..HHSSSSSSHH..",".HHSSSSSSSSHH.",".HSSSSSSSSSSH.",".HSEESSSSEESH.",".HSSSSSSSSSSH.",".HSSSSnnSSSSH.","..SSSSSSSSSS..","..SSSSmmSSSS..","...SSSSSSSS...","....SSSSSS....","...CCCCCCCC..."],
};

// ---------- state ----------
let S=null, ents=[], parts=[], texts=[], flakes=[];
let mode='title', buildSel=null, buildTab='b';
let time=0, hudT=0, mmT=0, spawnT=0, towerT={}, hitStop=0, shake=0, fogT=0, bubbleT=5, walkHeat={};
const keys={};
const mouse={x:0,y:0,on:false};
const cam={x:0,y:0};

function season(){return Math.floor((S.day-1)/DPS)%4;}
function year(){return Math.floor((S.day-1)/(DPS*4))+1;}
function isNight(){return S.t>0.8||S.t<0.03;}
function idx(i,j){return j*N+i;}
function inMap(i,j){return i>=0&&j>=0&&i<N&&j<N;}
function tileAt(i,j){return inMap(i,j)?S.tiles[idx(i,j)]:-1;}
function objAt(i,j){return inMap(i,j)?S.objs[idx(i,j)]:null;}
function proj(x,y){return{x:(x-y)*TW/2,y:(x+y)*TH/2};}
function unproj(sx,sy){const a=sy/(TH/2),b=sx/(TW/2);return{x:(a+b)/2,y:(a-b)/2};}
function foodTotal(){return FOODS.reduce((s,k)=>s+S.stock[k],0);}
function count(t){let n=0;for(const o of S.objs)if(o&&o.t===t)n++;return n;}
function foodCap(){return 30+count('pit')*30+count('kura')*80+Math.min(40,S.stock.pottery*2);}
function houseCap(){return count('house')*4;}
function villagers(){return ents.filter(e=>e.kind==='vil');}
function invTotal(){let n=0;for(const k in S.player.inv)n+=S.player.inv[k];return n;}
function invCap(){return S.player.tools.basket?60:30;}
function canAfford(cost){for(const k in cost)if((S.stock[k]||0)<cost[k])return false;return true;}
function pay(cost){for(const k in cost)S.stock[k]-=cost[k];}
function costStr(cost){return Object.entries(cost).map(([k,v])=>`<span class="${(S.stock[k]||0)>=v?'ok':'ng'}">${RES[k]}${v}</span>`).join(' ');}

// ---------- map gen ----------
function genMap(seed){
  const rng=mulberry(seed),n1=makeNoise(rng),n2=makeNoise(rng),n3=makeNoise(rng);
  const tiles=new Array(N*N).fill(0),objs=new Array(N*N).fill(null);
  const riverOff=rng()*10;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=y*N+x,e=fbm(n1,x/14,y/14),m=fbm(n2,x/10+50,y/10+50);
    const coast=x-(N-13)+(n3(y/6,3)-0.5)*8;
    let t=T.GRASS;
    if(coast>2)t=T.WATER;else if(coast>-1)t=T.SAND;
    const ry=21+Math.sin(x*0.17+riverOff)*3.5+(n3(x/8,9)-0.5)*4;
    const rw=1.1+x/N*0.8;
    if(Math.abs(y-ry)<rw&&coast<=2)t=T.WATER;
    else if(Math.abs(y-ry)<rw+1.8&&t===T.GRASS&&n3(x/3,y/3)>0.5)t=T.CLAY;
    if(e<0.29&&t===T.GRASS)t=T.WATER;
    tiles[i]=t;
    if(t===T.GRASS){const r=rng();
      if(m>0.54&&r<0.6)objs[i]={t:rng()<0.22?'chest':(rng()<0.3?'pine':'tree'),hp:4,v:Math.floor(rng()*3),nut:3};
      else if(m>0.46&&r<0.1)objs[i]={t:'bush',hp:3};
      else if(e>0.6&&r<0.22)objs[i]={t:'rock',hp:6,v:Math.floor(rng()*3)};
      else if(r<0.025)objs[i]={t:'tree',hp:4,v:Math.floor(rng()*3),nut:3};
      else if(r<0.035)objs[i]={t:'bush',hp:3};
    }else if(t===T.SAND&&rng()<0.02)objs[i]={t:'rock',hp:6,v:0};
  }
  // ムラの場所を探す
  let best=null,bs=-1;
  for(let y=26;y<46;y++)for(let x=14;x<42;x++){let sc=0;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const t=tiles[(y+dy)*N+x+dx];if(t===T.GRASS)sc++;}
    sc-=Math.abs(x-30)*0.15+Math.abs(y-32)*0.15;if(sc>bs){bs=sc;best={x,y};}}
  const h=best;
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const i=(h.y+dy)*N+h.x+dx;
    if(tiles[i]===T.WATER)tiles[i]=T.GRASS;objs[i]=null;if(dx*dx+dy*dy<=5)tiles[i]=T.DIRT;}
  objs[h.y*N+h.x]={t:'hearth'};
  objs[(h.y-2)*N+h.x-2]={t:'house'};
  return{tiles,objs,hearth:h};
}

// ---------- new / save / load ----------
function newGame(){
  const seed=(Math.random()*1e9)|0,m=genMap(seed);
  S={seed,tiles:m.tiles,objs:m.objs,paddy:{},hearth:m.hearth,era:0,day:1,t:0.06,
    stock:{meat:3,fish:2,shell:0,nuts:6,rice:0,wood:6,stone:2,clay:0,hide:1,pottery:0,bronze:0,dotaku:0},
    player:{x:m.hearth.x+0.5,y:m.hearth.y+2.5,hp:10,maxhp:10,inv:{},fx:1,fy:0,tools:{}},
    raidsWon:0,riceTotal:0,nextRaid:0,ended:false,stats:{hunted:0}};
  ensureFields();
  placeLandmarks();
  ents=[];
  const jobs=['gather','wood','fish'];
  for(let i=0;i<3;i++)addVillager(jobs[i]);
  revealAround(S.hearth.x,S.hearth.y,9);
  startPlay();
  msg('縄文時代。森と海のほとりに、小さなムラがある。');
  tutStart();
}
function ensureFields(){
  const d={mood:60,cnt:{},seen:null,landmarks:[],caves:{},quest:null,questWait:0,tut:-1,rank:0,festSeason:-1,sick:0,bossDone:{},usedNames:[],lastEvent:0,
    festival:0,questsDone:[],questReady:false,tutBase:{},tutTalked:false,lostChild:null};
  for(const k in d)if(S[k]===undefined)S[k]=d[k];
  for(const k of Object.keys(RES))if(S.stock[k]===undefined)S.stock[k]=0;
  if(!S.seen)S.seen=new Array(N*N).fill(0);
}
function newName(){
  const free=NAMES.filter(n=>!S.usedNames.includes(n));
  let n=free.length?pick(free):pick(NAMES)+pick(['ノ','マル','ヒコ','メ']);S.usedNames.push(n);return n;
}
function addVillager(job,x,y,extra){
  const h=S.hearth;const v=ri(0,999);
  const jobsOk=Object.keys(JOBS).filter(k=>(JOBS[k].era||0)<=S.era);
  const e=Object.assign({kind:'vil',x:x??h.x+0.5+rnd(-1.5,1.5),y:y??h.y+0.5+rnd(-1.5,1.5),job,st:'idle',timer:rnd(0,2),v,walk:0,fx:1,fy:0,
    name:newName(),trait:pick(Object.keys(TRAITS)),fav:pick(jobsOk),born:S.day},extra||{});
  ents.push(e);return e;
}
function spawnElder(){const h=S.hearth;ents.push({kind:'elder',x:h.x+1.6,y:h.y+0.6,st:'idle',timer:0,walk:0,fx:-1,fy:0,name:'長老オサ'});}
function save(){
  if(!S||S.tutorial)return;
  const vil=villagers().map(e=>({x:e.x,y:e.y,job:e.job,v:e.v,name:e.name,trait:e.trait,fav:e.fav,born:e.born}));
  try{localStorage.setItem('jomon-mura-save',JSON.stringify({S,vil}));}catch(e){}
}
function load(){
  let d;try{d=JSON.parse(localStorage.getItem('jomon-mura-save'));}catch(e){}
  if(!d)return false;
  S=d.S;ents=[];ensureFields();
  if(!S.landmarks.length)placeLandmarks();
  for(const v of d.vil)ents.push({kind:'vil',x:v.x,y:v.y,job:v.job,v:v.v,st:'idle',timer:0,walk:0,fx:1,fy:0,
    name:v.name||newName(),trait:v.trait||pick(Object.keys(TRAITS)),fav:v.fav||'gather',born:v.born||1});
  S.player.hp=S.player.maxhp;
  startPlay();msg(`${year()}年目 ${SEASONS[season()]}。つづきから。`);
  if(S.tut>=0)showTut();
  return true;
}
function startPlay(){mode='play';$('title').style.display='none';buildTiles();spawnElder();updateHUD();audioInit();}

// ---------- messages / floats ----------
function msg(t){const d=document.createElement('div');d.textContent=t;$('log').appendChild(d);
  setTimeout(()=>d.style.opacity=0,5000);setTimeout(()=>d.remove(),6000);
  while($('log').children.length>4)$('log').firstChild.remove();}
function float(txt,x,y,c='#fff'){texts.push({txt,x,y,z:0,c,life:1.3});}
function pfloat(txt,c){float(txt,S.player.x,S.player.y,c);}

// ---------- collision ----------
const SMALL={tree:1,pine:1,chest:1,rock:1,hearth:1,pole:1};
const BLOCK={tree:1,pine:1,chest:1,rock:1,house:1,kura:1,kiln:1,tower:1,trade:1,forge:1,hearth:1,fence:1,cave:1,bigtree:1,pole:1};
function blocked(x,y,who){
  const i=Math.floor(x),j=Math.floor(y);if(!inMap(i,j))return true;
  const t=S.tiles[j*N+i];
  if(t===T.WATER){if(who==='player'&&S.player.tools.canoe)return false;if(who==='swim')return false;return true;}
  const o=S.objs[j*N+i];if(!o||!BLOCK[o.t])return false;
  if(o.t==='fence')return !(who==='player'||who==='vil');
  if(who==='raider'||who==='swim')return false;
  if(SMALL[o.t]){const fx=x-i-0.5,fy=y-j-0.5;return Math.abs(fx)<0.3&&Math.abs(fy)<0.3;}
  return true;
}
function blockedR(x,y,who,r){return blocked(x-r,y-r,who)||blocked(x+r,y-r,who)||blocked(x-r,y+r,who)||blocked(x+r,y+r,who);}
function moveEnt(e,dx,dy,who,r=0.22){let hit=false;
  if(!blockedR(e.x+dx,e.y,who,r))e.x+=dx;else hit=true;
  if(!blockedR(e.x,e.y+dy,who,r))e.y+=dy;else hit=true;
  return hit;}

// ---------- input ----------
const KEYMAP={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
addEventListener('keydown',e=>{
  if(KEYMAP[e.code]){keys[KEYMAP[e.code]]=true;e.preventDefault();}
  if(mode==='title')return;
  if(e.code==='Escape'){closeMenus();buildSel=null;return;}
  if(mode==='modal'){if((e.code==='Enter'||e.code==='Space')&&$('modalBox').querySelectorAll('button').length===1){$('modalBox').querySelector('button').click();e.preventDefault();}return;}
  if(e.code==='KeyM'){musicOn=!musicOn;msg(musicOn?'音楽 ON':'音楽 OFF');}
  if(e.code==='Enter'&&talkNext){const f=talkNext;talkNext=null;f();return;}
  if(e.code==='KeyB'){toggleMenu('build');}
  else if(e.code==='KeyV'){toggleMenu('jobs');}
  else if(e.code==='KeyH'){showHelp();}
  if(mode!=='play')return;
  if(e.code==='Space'){e.preventDefault();doAction();}
  if(e.code==='KeyF')shoot();
});
addEventListener('keyup',e=>{if(KEYMAP[e.code])keys[KEYMAP[e.code]]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
cv.addEventListener('mousemove',e=>{mouse.x=e.clientX/SCALE;mouse.y=e.clientY/SCALE;mouse.on=true;});
cv.addEventListener('contextmenu',e=>{e.preventDefault();buildSel=null;});
cv.addEventListener('mousedown',e=>{
  if(mode!=='play')return;
  if(e.button===2){buildSel=null;return;}
  const w=mouseWorld();
  if(buildSel){placeBuilding(Math.floor(w.x),Math.floor(w.y));return;}
  const p=S.player,dx=w.x-p.x,dy=w.y-p.y,l=Math.hypot(dx,dy);
  if(l>0.01){p.fx=dx/l;p.fy=dy/l;}
  doAction();
});
function mouseWorld(){return unproj(mouse.x+cam.x,mouse.y+cam.y);}

// ---------- player actions ----------
function give(res,n){
  const p=S.player;const room=invCap()-invTotal();
  if(room<=0){pfloat('持ちきれない！','#ff9a7a');msg('籠がいっぱいだ。炉のそばに戻って蓄えに入れよう。');return 0;}
  n=Math.min(n,room);p.inv[res]=(p.inv[res]||0)+n;pfloat(`+${n} ${RES[res]}`,FOODS.includes(res)?'#ffe08a':'#cfe8ff');
  S.cnt['got_'+res]=(S.cnt['got_'+res]||0)+n;if(FOODS.includes(res))S.cnt.got_food=(S.cnt.got_food||0)+n;
  sfx('pick');return n;
}
function cntAdd(k,n=1){S.cnt[k]=(S.cnt[k]||0)+n;}
function playerDmg(){const p=S.player;return (1+(p.tools.obs?1:0))*(p.tools.sword?2:1);}
function frontPoint(){const p=S.player;return{x:p.x+p.fx*0.85,y:p.y+p.fy*0.85};}
function hostileOrPrey(e){return e.kind!=='vil'&&e.kind!=='arrow'&&e.hp>0;}
function doAction(){
  const p=S.player;if(p.cd>0)return;p.cd=0.33;p.swing=0.2;
  const a=frontPoint();
  let best=null,bd=1.25;
  for(const e of ents)if(hostileOrPrey(e)){const d=dist(a.x,a.y,e.x,e.y);if(d<bd){bd=d;best=e;}}
  if(best){hitEnt(best,playerDmg(),'player');sfx('hit');return;}
  // 話しかける
  let tk=null;bd=1.3;
  for(const e of ents)if(e.kind==='vil'||e.kind==='elder'||e.kind==='child'){const d=dist(a.x,a.y,e.x,e.y);if(d<bd){bd=d;tk=e;}}
  if(tk){talkTo(tk);return;}
  sfx('swing');
  interactTile(Math.floor(a.x),Math.floor(a.y));
}
function interactTile(i,j){
  if(!inMap(i,j))return;
  const k=idx(i,j),o=S.objs[k],t=S.tiles[k],se=season(),p=S.player;
  if(o){
    o.shake=time;
    switch(o.t){
      case'cave':enterCave(k);return;
      case'bigtree':pfloat('大いなる木。神さまが宿るという','#a0f0a0');return;
      case'spring':if(p.hp<p.maxhp){p.hp=p.maxhp;pfloat('泉の水で元気になった！','#9cf');sfx('heal');}else pfloat('澄んだ泉だ','#9cf');return;
      case'whale':if(give('meat',5)){o.hp--;sfx('chop');if(o.hp<=0){S.objs[k]=null;msg('鯨をすべて切り分けた！');}}return;
      case'lair':pfloat('獣の骨が散らばっている…','#ddd');return;
      case'dig':{S.objs[k]=null;sfx('dig');const r=Math.random();
        if(r<0.08){S.stock.dogu++;S.mood=Math.min(100,S.mood+10);msg('土の中から土偶が出てきた！ ムラのみんなが喜んでいる（蓄えに入れた）');burst(i+0.5,j+0.5,'#fd6');}
        else if(r<0.3){give('jade',1);msg('ヒスイを見つけた！ 美しい緑の石だ');}
        else if(r<0.75)give('obsidian',ri(1,2));
        else give('stone',2);
        cntAdd('dig');return;}
      case'pole':pfloat('ムラの守り柱','#d8b47a');return;
      case'tree':case'pine':case'chest':
        if(o.t==='chest'&&se===2&&o.nut>0){o.nut--;give('nuts',3);return;}
        if(give('wood',p.tools.axe?2:1)){o.hp--;sfx('chop');if(o.hp<=0){S.objs[k]={t:'stump',grow:0,was:o.t,v:o.v};pfloat('木が倒れた','#d8c090');}}
        return;
      case'bush':
        if(se===3){pfloat('冬は実がない','#bbb');return;}
        if(o.hp<=0){pfloat('もう採りつくした','#bbb');return;}
        if(give('nuts',se===0?1:2))o.hp--;return;
      case'rock':if(give('stone',1)){o.hp--;if(o.hp<=0)S.objs[k]=null;}return;
      case'kiln':
        if(S.stock.clay>=2&&S.stock.wood>=1){S.stock.clay-=2;S.stock.wood--;S.stock.pottery++;cntAdd('pottery');pfloat('土器を焼いた！ +1','#ffb070');sfx('build');checkEra();}
        else pfloat('蓄えに粘土2・木1が必要','#ff9a7a');return;
      case'stump':pfloat('切り株。いつか生えてくる','#bbb');return;
      case'hearth':case'circle':askFestival();return;
      default:pfloat(BLD[o.t]?BLD[o.t].name:'','#ddd');return;
    }
  }
  if(t===T.PADDY){const st=S.paddy[k]||0;
    if(st===4){if(give('rice',10)){S.paddy[k]=0;S.riceTotal+=10;pfloat('稲刈り！','#ffe08a');}}
    else if(st===0){if(se<=1){S.paddy[k]=1;pfloat('田植えをした','#a0e080');}else pfloat('田植えは春か夏','#bbb');}
    else pfloat('すくすく育っている','#a0e080');return;}
  if(t===T.WATER){if(p.tools.canoe&&S.tiles[idx(Math.floor(p.x),Math.floor(p.y))]===T.WATER){}
    if(Math.random()<(se===3?0.3:0.5))give('fish',1);else pfloat('逃げられた…','#9cc8ff');return;}
  if(t===T.SAND){if(Math.random()<0.55)give('shell',1);else pfloat('…','#ddd');return;}
  if(t===T.CLAY){if(se===3&&Math.random()<0.5){pfloat('土が凍っている','#bbb');return;}give('clay',1);return;}
}
function shoot(){
  const p=S.player;if(!p.tools.bow){pfloat('弓矢がない(Bで作れる)','#bbb');return;}
  if(p.cd>0)return;p.cd=0.45;
  ents.push({kind:'arrow',x:p.x+p.fx*0.3,y:p.y+p.fy*0.3,vx:p.fx*11,vy:p.fy*11,life:0.75,owner:'player',hp:0,dmg:p.tools.obs?2:1});
  sfx('arrow');
}
function hitEnt(e,dmg,src){
  const isBoss=ANIM[e.kind]&&ANIM[e.kind].boss;
  if(isBoss&&e.st==='tired')dmg*=2;
  e.hp-=dmg;e.hurt=0.25;hitStop=0.05;
  const p=S.player;const dx=e.x-p.x,dy=e.y-p.y,l=Math.hypot(dx,dy)||1;
  if(src==='player'&&!isBoss)moveEnt(e,dx/l*0.3,dy/l*0.3,e.kind==='raider'?'raider':'animal');
  float(`-${dmg}`,e.x,e.y,'#ff8080');
  if(isBoss){if(!e.awake){e.awake=true;msg(`${ANIM[e.kind].name}が目を覚ました！`);}}
  else if(e.kind==='boar'||e.kind==='bear'||e.kind==='wolf')e.st='charge';
  if(e.kind==='deer'||e.kind==='rabbit')e.st='flee';
  if(e.hp<=0)killEnt(e,src);
}
function killEnt(e,src){
  e.dead=true;
  if(e.kind==='raider'){
    S.raid&&(S.raid.killed++);
    if(e.loot){for(const k in e.loot)S.stock[k]+=e.loot[k];msg('奪われた食料を取り返した！');}
    else msg('敵をしりぞけた！');
    burst(e.x,e.y,'#ccc');return;}
  const a=ANIM[e.kind];if(!a)return;
  burst(e.x,e.y,'#a33');
  S.stats.hunted++;cntAdd('hunt');sfx('kill');
  if(a.boss){
    S.bossDone[e.kind]=true;cntAdd('boss');cntAdd('boss_'+e.kind);S.mood=Math.min(100,S.mood+25);shake=8;
    S.stock.meat+=a.meat;S.stock.hide+=a.hide;S.stock.jade+=2;clampFood();
    showModal(`<h1 style="font-size:26px">${a.name}をたおした！</h1><p>森が静まりかえった。<br>ムラの者たちは、あなたを<b>勇者</b>とたたえた。</p>
      <p class="small">肉${a.meat}・毛皮${a.hide}・ヒスイ2 が村の蓄えに届けられた。ムラの元気 +25</p><button onclick="closeModal()">うおー！</button>`);
    sfx('fanfare');return;}
  if(src==='player'){give('meat',a.meat);if(a.hide)setTimeout(()=>give('hide',a.hide),250);msg(`${a.name}をしとめた！`);}
  else{S.stock.meat+=a.meat;S.stock.hide+=a.hide||0;clampFood();msg(`物見櫓が${a.name}をしとめた`);}
}
function hurtPlayer(d){
  const p=S.player;if(p.hurtT>0)return;
  p.hp-=d;p.hurtT=0.8;pfloat(`-${d}`,'#ff5050');shake=Math.max(shake,3+d);sfx('hurt');
  if(p.hp<=0){
    p.inv={};p.hp=p.maxhp;p.x=S.hearth.x+0.5;p.y=S.hearth.y+1.8;
    S.mood=Math.max(0,S.mood-8);msg('力尽きた…。仲間に運ばれ、ムラで目を覚ました。(持ち物を失い、ムラの元気も下がった)');
  }
}
function burst(x,y,c){for(let i=0;i<10;i++)parts.push({x,y,z:4,vx:rnd(-1.5,1.5),vy:rnd(-1.5,1.5),vz:rnd(10,30),life:0.6,c});}

// ---------- building ----------
function canPlace(key,i,j){
  if(!inMap(i,j))return'範囲外';
  const h=S.hearth;if(dist(i,j,h.x,h.y)>VILLAGE_R)return'ムラから遠すぎる';
  const k=idx(i,j),t=S.tiles[k];
  if(S.objs[k])return'何かがある';
  if(key==='trade'){if(t!==T.SAND)return'砂浜に建てる';}
  else if(t!==T.GRASS&&t!==T.DIRT)return'ここには建てられない';
  if(key==='paddy'){let ok=false;for(let dy=-3;dy<=3&&!ok;dy++)for(let dx=-3;dx<=3;dx++)if(tileAt(i+dx,j+dy)===T.WATER){ok=true;break;}if(!ok)return'水辺から遠い';}
  const p=S.player;if(key!=='paddy'&&Math.floor(p.x)===i&&Math.floor(p.y)===j)return'自分が立っている';
  for(const e of ents)if(e.kind!=='vil'&&e.kind!=='arrow'&&Math.floor(e.x)===i&&Math.floor(e.y)===j)return'誰かがいる';
  return null;
}
function placeBuilding(i,j){
  const b=BLD[buildSel];if(!canAfford(b.cost)){msg('材料が足りない');buildSel=null;return;}
  const why=canPlace(buildSel,i,j);if(why){pfloat(why,'#ff9a7a');return;}
  pay(b.cost);
  const k=idx(i,j);
  if(buildSel==='paddy'){S.tiles[k]=T.PADDY;S.paddy[k]=0;}
  else S.objs[k]={t:buildSel,hp:buildSel==='fence'?6:undefined};
  burst(i+0.5,j+0.5,'#d8c090');sfx('build');cntAdd('build_'+buildSel);
  msg(`${b.name}を建てた！`);
  if(!(buildSel==='fence'||buildSel==='paddy')||!canAfford(b.cost))buildSel=null;
  checkEra();updateHUD();
}

// ---------- villagers ----------
function nearestTarget(e,test,maxR=VILLAGE_R+3){
  const h=S.hearth;let best=null,bd=1e9;
  const taken=new Set(villagers().filter(v=>v!==e&&v.tk!=null).map(v=>v.tk));
  for(let j=Math.max(0,h.y-maxR);j<=Math.min(N-1,h.y+maxR);j++)for(let i=Math.max(0,h.x-maxR);i<=Math.min(N-1,h.x+maxR);i++){
    const k=idx(i,j);if(taken.has(k))continue;if(!test(i,j,k))continue;
    const d=dist(i+0.5,j+0.5,e.x,e.y)+Math.random()*3;if(d<bd){bd=d;best={i,j,k};}}
  return best;
}
function adjWater(i,j){for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(tileAt(i+a,j+b)===T.WATER)return true;return false;}
function findWork(e){
  const se=season(),O=(i,j)=>objAt(i,j);
  let job=e.job;
  if(job==='farm'){
    const t=nearestTarget(e,(i,j,k)=>S.tiles[k]===T.PADDY&&((S.paddy[k]===0&&se<=1)||S.paddy[k]===4));
    if(t)return{...t,act:'farm'};job='gather';}
  if(job==='wood'){const t=nearestTarget(e,(i,j)=>{const o=O(i,j);return o&&(o.t==='tree'||o.t==='pine'||(o.t==='chest'&&se!==2));});if(t)return{...t,act:'wood'};}
  if(job==='stone'){const t=nearestTarget(e,(i,j)=>{const o=O(i,j);return o&&o.t==='rock';},VILLAGE_R+8);if(t)return{...t,act:'stone'};job='gather';}
  if(job==='clay'){const t=nearestTarget(e,(i,j,k)=>S.tiles[k]===T.CLAY&&!S.objs[k],VILLAGE_R+8);if(t&&se!==3)return{...t,act:'clay'};job='gather';}
  if(job==='fish'){const t=nearestTarget(e,(i,j,k)=>(S.tiles[k]===T.GRASS||S.tiles[k]===T.SAND)&&!S.objs[k]&&adjWater(i,j),VILLAGE_R+8);if(t)return{...t,act:'fish'};}
  if(job==='hunt'){const h=S.hearth;const a=rnd(0,6.28);const i=clamp(Math.floor(h.x+Math.cos(a)*13),1,N-2),j=clamp(Math.floor(h.y+Math.sin(a)*13),1,N-2);
    if(S.tiles[idx(i,j)]!==T.WATER)return{i,j,k:null,act:'hunt'};return null;}
  if(job==='gather'){
    if(se!==3){const t=nearestTarget(e,(i,j)=>{const o=O(i,j);return o&&((o.t==='bush'&&o.hp>0)||(o.t==='chest'&&se===2&&o.nut>0));});if(t)return{...t,act:'gather'};}
    const t=nearestTarget(e,(i,j,k)=>S.tiles[k]===T.SAND&&!S.objs[k],VILLAGE_R+10);if(t)return{...t,act:'shell'};}
  return null;
}
function doWork(e){
  const w=e.work,se=season();const o=w.k!=null?S.objs[w.k]:null;
  switch(w.act){
    case'wood':if(o&&(o.t==='tree'||o.t==='pine'||o.t==='chest')){o.hp--;o.shake=time;if(o.hp<=0)S.objs[w.k]={t:'stump',grow:0,was:o.t,v:o.v};return{wood:1};}return null;
    case'stone':if(o&&o.t==='rock'){o.hp--;if(o.hp<=0)S.objs[w.k]=null;return{stone:2};}return null;
    case'clay':return{clay:2};
    case'fish':return Math.random()<(se===3?0.4:0.65)?{fish:1}:null;
    case'shell':return Math.random()<0.7?{shell:1}:null;
    case'gather':if(o&&o.t==='bush'&&o.hp>0){o.hp--;return{nuts:1};}if(o&&o.t==='chest'&&o.nut>0){o.nut--;return{nuts:2};}return null;
    case'hunt':return Math.random()<(se===3?0.2:0.4)+(TRAITS[e.trait].hunt||0)?{meat:3,hide:1}:null;
    case'farm':{const st=S.paddy[w.k];if(st===0&&se<=1){S.paddy[w.k]=1;return null;}if(st===4){S.paddy[w.k]=0;S.riceTotal+=10;return{rice:10};}return null;}
  }
  return null;
}
function walkTo(e,tx,ty,sp,dt){const dx=tx-e.x,dy=ty-e.y,l=Math.hypot(dx,dy);if(l<0.15)return true;
  const s=Math.min(l,sp*dt);e.x+=dx/l*s;e.y+=dy/l*s;e.fx=dx/l;e.fy=dy/l;e.walk+=dt;return false;}
function vilSpeed(e){const t=TRAITS[e.trait]||{};let s=(t.speed||1)*(0.7+S.mood/100*0.6);if(e.fav===e.job)s*=1.3;if(S.sick>0)s*=0.6;return s;}
function updateVil(e,dt){
  const h=S.hearth;e.timer-=dt;
  // 祭り
  if(S.festival>0){e.tk=null;const vs=villagers();const n=vs.indexOf(e);const ang=n/vs.length*6.28+time*0.6,r=2.6+(n%2)*0.9;
    if(e.st!=='dance'){e.st='dance';}
    walkTo(e,h.x+0.5+Math.cos(ang)*r,h.y+0.5+Math.sin(ang)*r,2.5,dt);e.walk+=dt;return;}
  if(e.st==='dance'){e.st='idle';e.timer=0;}
  // 勇敢な村人は敵と戦う
  if(TRAITS[e.trait].brave&&S.raid){let tg=null,bd=7;for(const r of ents)if(r.kind==='raider'){const d=dist(e.x,e.y,r.x,r.y);if(d<bd){bd=d;tg=r;}}
    if(tg){e.st='fight';e.tk=null;if(bd>0.8)walkTo(e,tg.x,tg.y,2.2,dt);else{e.swing=0.2;if(e.timer<=0){e.timer=1.2;hitEnt(tg,1,'vil');}}return;}}
  if(e.st==='fight'){e.st='idle';}
  // 道ができる
  if(e.walk>0){const k=idx(Math.floor(e.x),Math.floor(e.y));walkHeat[k]=(walkHeat[k]||0)+dt;
    if(walkHeat[k]>25&&S.tiles[k]===T.GRASS&&!S.objs[k]&&dist(e.x,e.y,h.x,h.y)<VILLAGE_R){S.tiles[k]=T.DIRT;walkHeat[k]=0;}}
  if(isNight()&&e.st!=='home'&&e.st!=='back'){e.st=e.carry?'back':'home';e.tk=null;e.hx=h.x+0.5+rnd(-2.5,2.5);e.hy=h.y+0.5+rnd(-2.5,2.5);}
  if(S.raid&&e.st==='go'){e.st='back';e.tk=null;}
  if((e.st==='go'||e.st==='work')&&ents.some(w=>(w.kind==='wolf'||w.kind==='bear')&&dist(w.x,w.y,e.x,e.y)<3.5)){e.st='back';e.tk=null;e.carry=null;e.fleeing=true;e.bubble={txt:'にげろ！',t:2};}
  switch(e.st){
    case'idle':e.walk=0;
      if(e.timer>0)break;
      if(S.raid){e.timer=2;break;}
      e.work=findWork(e);
      if(e.work){e.st='go';e.tk=e.work.k;const ang=Math.atan2(e.y-(e.work.j+0.5),e.x-(e.work.i+0.5));
        const off=e.work.act==='wood'||e.work.act==='stone'||e.work.act==='gather'?0.55:0;
        e.tx=e.work.i+0.5+Math.cos(ang)*off;e.ty=e.work.j+0.5+Math.sin(ang)*off;}
      else{e.timer=rnd(2,4);e.st='wander';e.tx=h.x+0.5+rnd(-3,3);e.ty=h.y+0.5+rnd(-3,3);}
      break;
    case'wander':if(walkTo(e,e.tx,e.ty,1.0,dt)){e.st='idle';e.walk=0;}break;
    case'go':if(walkTo(e,e.tx,e.ty,1.8,dt)){e.st='work';e.timer=(e.work.act==='hunt'?6:3)/vilSpeed(e);e.walk=0;}break;
    case'work':e.swing=(time*3%1)<0.3?0.2:0;if(e.timer<=0){e.carry=doWork(e);
        const yb=TRAITS[e.trait].yield||0;if(e.carry&&yb)for(const k in e.carry)e.carry[k]+=yb;e.st='back';e.tk=null;e.hx=h.x+0.5+rnd(-1.2,1.2);e.hy=h.y+0.5+rnd(-1.2,1.2);}break;
    case'back':if(walkTo(e,e.hx??h.x+0.5,e.hy??h.y+1.5,e.fleeing?2.6:1.8,dt)){e.fleeing=false;
        if(e.carry){for(const k in e.carry)S.stock[k]+=e.carry[k];clampFood();e.carry=null;}
        e.st=isNight()?'home':'idle';e.timer=rnd(0.5,1.5);e.walk=0;}break;
    case'home':if(!isNight()){e.st='idle';break;}
      if(walkTo(e,e.hx??h.x,e.hy??h.y,1.2,dt)){e.walk=0;}break;
  }
}
function clampFood(){let over=foodTotal()-foodCap();if(over<=0)return;
  for(const k of FOODS){const d=Math.min(over,S.stock[k]);S.stock[k]-=d;over-=d;if(over<=0)break;}}

// ---------- animals ----------
function updateAnimal(e,dt){
  const a=ANIM[e.kind],p=S.player,d=dist(e.x,e.y,p.x,p.y);
  e.timer=(e.timer||0)-dt;e.atk=(e.atk||0)-dt;
  let vx=0,vy=0,sp=0;
  // オオカミは村の外にいる村人をねらう
  if(e.kind==='wolf'&&e.st!=='charge'&&!((e.fed=(e.fed||0)-dt)>0)){const h=S.hearth;let v=null,bd=7;
    for(const o of ents)if(o.kind==='vil'&&!o.dead&&dist(o.x,o.y,h.x,h.y)>6){const dd=dist(e.x,e.y,o.x,o.y);if(dd<bd){bd=dd;v=o;}}
    if(v){const dx=v.x-e.x,dy=v.y-e.y;moveEnt(e,dx/bd*a.charge*0.75*dt,dy/bd*a.charge*0.75*dt,'animal',0.2);e.fx=dx;e.fy=dy;e.walk+=dt;
      if(bd<0.55){v.dead=true;S.mood=Math.max(0,S.mood-10);msg(`${v.name}がオオカミに襲われた…！`);sfx('hurt');burst(v.x,v.y,'#a33');e.fed=40;}return;}}
  if(a.aggro&&d<a.aggro&&e.st!=='charge'){e.st='charge';msg(`${a.name}が襲ってきた！`);}
  if(e.st==='charge'){
    if(d>10){e.st='wander';}
    else{vx=(p.x-e.x)/d;vy=(p.y-e.y)/d;sp=a.charge;
      if(d<0.75&&e.atk<=0){hurtPlayer(a.dmg);e.atk=1.1;const kx=(p.x-e.x)/d,ky=(p.y-e.y)/d;moveEnt(p,kx*0.5,ky*0.5,'player');}}
  }else if(a.flee&&(d<a.fear||e.st==='flee')){
    if(d>a.fear*2)e.st='wander';else e.st='flee';
    vx=(e.x-p.x)/d;vy=(e.y-p.y)/d;sp=a.run;
    if(e.timer<=0){e.timer=0.4;e.jit=rnd(-0.6,0.6);}const c=Math.cos(e.jit||0),s=Math.sin(e.jit||0);[vx,vy]=[vx*c-vy*s,vx*s+vy*c];
  }else{
    if(e.timer<=0){e.timer=rnd(1,3);if(Math.random()<0.4){e.dx=0;e.dy=0;}else{const g=rnd(0,6.28);e.dx=Math.cos(g);e.dy=Math.sin(g);}}
    vx=e.dx||0;vy=e.dy||0;sp=a.walk;
    const h=S.hearth,dh=dist(e.x,e.y,h.x,h.y);if(dh<9){vx=(e.x-h.x)/dh;vy=(e.y-h.y)/dh;}
  }
  if(sp){const hit=moveEnt(e,vx*sp*dt,vy*sp*dt,'animal',0.2);e.walk+=dt;if(Math.abs(vx)>0.05||Math.abs(vy)>0.05){e.fx=vx;e.fy=vy;}if(hit&&e.st!=='charge')e.timer=0;}
  else e.walk=0;
}
function spawnAnimals(){
  const se=season();const want={rabbit:5,deer:5,boar:4,bear:se===3?0:2,wolf:se===3?4:se===2?2:0};
  if(se===3){want.deer=3;want.boar=2;}
  const have={};for(const e of ents)have[e.kind]=(have[e.kind]||0)+1;
  // ヌシたちは巣にいる
  for(const L of S.landmarks){if(L.boss&&!S.bossDone[L.boss]&&!have[L.boss]&&!(L.boss==='akame'&&se===3)&&dist(L.x,L.y,S.player.x,S.player.y)>8){
    const a=ANIM[L.boss];ents.push({kind:L.boss,x:L.x+0.5,y:L.y+0.5,hp:a.hp,maxhp:a.hp,st:'sleep',walk:0,fx:1,fy:0,home:{x:L.x+0.5,y:L.y+0.5},timer:0});}}
  for(const k in want){if((have[k]||0)>=want[k])continue;
    for(let tries=0;tries<30;tries++){const i=ri(1,N-2),j=ri(1,N-2);const t=tileAt(i,j);if(t!==T.GRASS)continue;
      const o=objAt(i,j);if(o&&BLOCK[o.t])continue;
      if(dist(i,j,S.hearth.x,S.hearth.y)<14||dist(i,j,S.player.x,S.player.y)<10)continue;
      ents.push({kind:k,x:i+0.5,y:j+0.5,hp:ANIM[k].hp,maxhp:ANIM[k].hp,st:'wander',walk:0,fx:1,fy:0});break;}}
}

// ---------- raiders ----------
function startRaid(){
  const n=Math.min(9,3+S.raidsWon);S.raid={n,killed:0,escaped:0};
  const h=S.hearth;let spawned=0;
  for(let tries=0;tries<200&&spawned<n;tries++){
    const side=Math.random()<0.5;const i=side?1:ri(4,N-16),j=side?ri(h.y-4,N-2):N-2;
    if(tileAt(i,j)===T.WATER)continue;
    ents.push({kind:'raider',x:i+0.5+rnd(-0.3,0.3),y:j+0.5,hp:4,maxhp:4,st:'go',home:{x:i+0.5,y:j+0.5},walk:0,fx:1,fy:0,stuck:0});spawned++;}
  S.raid.n=spawned;
  msg('⚠ 他のムラの者たちが攻めてきた！ 食料を守れ！');
}
function updateRaider(e,dt){
  const p=S.player,h=S.hearth;e.atk=(e.atk||0)-dt;
  let tx,ty;
  const dp=dist(e.x,e.y,p.x,p.y);
  if(e.st==='flee'){tx=e.home.x;ty=e.home.y;
    if(dist(e.x,e.y,tx,ty)<0.6){e.dead=true;S.raid.escaped++;msg('敵は食料を持ち去った…');return;}}
  else if(dp<2.5){tx=p.x;ty=p.y;if(dp<0.8&&e.atk<=0){hurtPlayer(1);e.atk=1.2;}}
  else{tx=h.x+0.5;ty=h.y+0.5;
    if(dist(e.x,e.y,tx,ty)<1.6){const tot=foodTotal();const loot={};let take=Math.floor(tot*0.2);
      for(const k of FOODS){const d=Math.min(take,S.stock[k]);if(d>0){S.stock[k]-=d;loot[k]=d;take-=d;}}
      e.loot=loot;e.st='flee';msg('食料を奪われた！ 逃げる敵を追え！');}}
  const dx=tx-e.x,dy=ty-e.y,l=Math.hypot(dx,dy)||1;
  const sp=ANIM.raider.walk*(e.st==='flee'?1.1:1)*dt;
  // 柵の判定
  const ni=Math.floor(e.x+dx/l*0.45),nj=Math.floor(e.y+dy/l*0.45);const o=objAt(ni,nj);
  if(o&&o.t==='fence'){e.walk=0;if(e.atk<=0){o.hp--;o.shake=time;e.atk=1;float('ガッ',ni+0.5,nj+0.5,'#ddd');if(o.hp<=0){S.objs[idx(ni,nj)]=null;msg('柵が壊された！');}}return;}
  const hit=moveEnt(e,dx/l*sp,dy/l*sp,e.stuck>2?'swim':'raider');
  if(hit)e.stuck+=dt;else e.stuck=Math.max(0,e.stuck-dt);
  e.fx=dx/l;e.fy=dy/l;e.walk+=dt;
}
function endRaidCheck(){
  if(!S.raid)return;if(ents.some(e=>e.kind==='raider'))return;
  const r=S.raid;S.raid=null;
  if(r.escaped===0){S.raidsWon++;msg(`襲撃を撃退した！（撃退 ${S.raidsWon} 回）`);checkEra();}
  else msg('襲撃は終わった…。柵や物見櫓で守りを固めよう。');
  S.nextRaid=S.day+ri(3,5);
}

// ---------- towers / arrows ----------
function updateTowers(dt){
  for(let k=0;k<N*N;k++){const o=S.objs[k];if(!o||o.t!=='tower')continue;
    towerT[k]=(towerT[k]||0)-dt;if(towerT[k]>0)continue;
    const x=k%N+0.5,y=Math.floor(k/N)+0.5;let best=null,bd=6.5;
    for(const e of ents)if(e.kind==='raider'||e.kind==='bear'||e.kind==='wolf'||(e.kind==='boar'&&e.st==='charge')){const d=dist(x,y,e.x,e.y);if(d<bd){bd=d;best=e;}}
    if(best){towerT[k]=1.4;const dx=best.x-x,dy=best.y-y,l=Math.hypot(dx,dy);
      ents.push({kind:'arrow',x,y,z:30,vx:dx/l*9,vy:dy/l*9,life:l/9+0.2,owner:'tower',hp:0});}}
}
function updateArrow(e,dt){
  e.x+=e.vx*dt;e.y+=e.vy*dt;e.life-=dt;if(e.z)e.z=Math.max(4,e.z-dt*40);
  if(e.life<=0){e.dead=true;return;}
  const i=Math.floor(e.x),j=Math.floor(e.y);const o=objAt(i,j);
  if(e.owner==='player'&&o&&(o.t==='tree'||o.t==='pine'||o.t==='chest'||o.t==='rock')&&Math.abs(e.x-i-0.5)<0.3&&Math.abs(e.y-j-0.5)<0.3){e.dead=true;return;}
  for(const t of ents){if(t.dead||!hostileOrPrey(t))continue;
    if(e.owner==='tower'&&!(t.kind==='raider'||t.kind==='bear'||t.kind==='boar'||t.kind==='wolf'))continue;
    if(dist(e.x,e.y,t.x,t.y)<(ANIM[t.kind]&&ANIM[t.kind].boss?1.0:0.5)){hitEnt(t,e.dmg||1,e.owner);e.dead=true;return;}}
}

// ---------- day cycle ----------
function newDay(){
  const prevSe=season();
  S.day++;
  const se=season(),h=S.hearth;
  if(se!==prevSe){
    msg(`${year()}年目の${SEASONS[se]}が来た。`+(se===3?'冬は実りがない。蓄えが頼りだ。':se===2?'実りの秋。栗がたくさん採れる。':''));
    for(const o of S.objs){if(!o)continue;if(o.t==='bush')o.hp=3;if(o.t==='chest')o.nut=3;}
    if(se===3)for(const k in S.paddy){if(S.paddy[k]>0&&S.paddy[k]<4){S.paddy[k]=0;}}
  }
  // 食事
  const vs=villagers();let need=vs.reduce((s,v)=>s+(TRAITS[v.trait].eat||1),0);if(se===3)need=Math.ceil(need*1.5);
  const variety=FOODS.filter(k=>S.stock[k]>=1).length;
  for(const k of FOODS){const d=Math.min(need,S.stock[k]);S.stock[k]-=d;need-=d;}
  // ムラの元気
  let dm=0;
  if(need>0)dm-=15;else if(variety>=3)dm+=3;
  dm-=1;if(se===3)dm-=3;
  for(const v of vs)dm+=TRAITS[v.trait].mood||0;
  if(S.festival===0&&S.festSeason!==S.day)dm+=0;
  S.mood=clamp(S.mood+dm,0,100);
  if(S.sick>0)S.sick--;
  {const rate=Math.max(0.05,0.3-count('pit')*0.06-count('kura')*0.1-Math.min(10,S.stock.pottery)*0.01);let lost=0;
   for(const k of ['meat','fish','shell']){const d=Math.floor(S.stock[k]*rate);S.stock[k]-=d;lost+=d;}
   if(lost>=3)msg(`肉や魚が${lost}個腐ってしまった…（貯蔵穴・土器で防げる）`);}
  if(need>0&&vs.length>0){const v=pick(vs);v.dead=true;msg(`食べ物が足りず、${v.name}がムラを去った…`);S.mood=Math.max(0,S.mood-10);}
  else if(S.mood<15&&vs.length>2&&Math.random()<0.5){const v=pick(vs);v.dead=true;msg(`ムラに元気がない…。${v.name}が出ていってしまった。`);}
  else if(vs.length<houseCap()&&foodTotal()>=vs.length*3+6&&S.mood>=40){
    const jobsCount={};for(const v of vs)jobsCount[v.job]=(jobsCount[v.job]||0)+1;
    let job='gather';
    if(S.era>=1){let pd=0;for(const k in S.paddy)pd++;if(pd>(jobsCount.farm||0)*3)job='farm';}
    const nb=addVillager(job);
    if(vs.length>=2&&Math.random()<0.7){const a=pick(vs),b=pick(vs.filter(x=>x!==a));msg(`${a.name}と${b.name}に子が生まれた！ 名は「${nb.name}」（${TRAITS[nb.trait].name}）`);}
    else msg(`旅の者「${nb.name}」（${TRAITS[nb.trait].name}）がムラに住みついた！`);
    sfx('levelup');
  }else if(vs.length>=houseCap()&&foodTotal()>=vs.length*3+6&&!S.warnHouse){S.warnHouse=true;msg('食料は足りている。竪穴住居を増やせば仲間が増えそうだ。');}
  // 稲の生長
  if(se!==3)for(const k in S.paddy){if(S.paddy[k]>=1&&S.paddy[k]<4)S.paddy[k]++;}
  // 切り株→木
  for(let k=0;k<N*N;k++){const o=S.objs[k];if(o&&o.t==='stump'){o.grow++;if(o.grow>=12)S.objs[k]={t:o.was||'tree',hp:4,v:o.v||0,nut:0};}}
  // 生産
  const clever=villagers().filter(v=>TRAITS[v.trait].kiln).length;
  for(const o of S.objs){if(!o)continue;
    if(o.t==='kiln')for(let n=0;n<2+Math.min(2,clever);n++){if(S.stock.clay>=2&&S.stock.wood>=1){S.stock.clay-=2;S.stock.wood--;S.stock.pottery++;cntAdd('pottery');}}
    if(o.t==='trade'){if(S.stock.pottery>=2){S.stock.pottery-=2;S.stock.bronze++;}else if(S.stock.hide>=2){S.stock.hide-=2;S.stock.bronze++;}}
    if(o.t==='forge'&&S.stock.bronze>=3&&S.stock.wood>=3){S.stock.bronze-=3;S.stock.wood-=3;S.stock.dotaku++;msg('青銅工房で銅鐸ができた！');}
  }
  clampFood();
  // 襲撃
  if(S.era>=1&&!S.raid&&S.nextRaid&&S.day>=S.nextRaid)setTimeout(()=>{if(S.raid==null&&mode!=='title')startRaid();},rnd(8000,20000));
  // 掘れる場所
  let digs=0;for(const o of S.objs)if(o&&o.t==='dig')digs++;
  for(let n=digs;n<7;n++)for(let tries=0;tries<40;tries++){const i=ri(2,N-3),j=ri(2,N-3),k=idx(i,j);
    if(S.tiles[k]===T.GRASS&&!S.objs[k]&&dist(i,j,h.x,h.y)>10){S.objs[k]={t:'dig'};break;}}
  checkRank();
  questTick();
  if(S.day>3&&S.tut<0&&Math.random()<0.35)setTimeout(randomEvent,rnd(3000,9000));
  if(se===2&&(S.day-1)%DPS===0&&S.festSeason!==Math.floor((S.day-1)/DPS))msg('実りの秋だ。炉か環状列石で「祭り」を開こう！');
  checkEra();
  save();
}

// ---------- era ----------
function goals(){
  const vs=villagers().length;
  if(S.era===0)return[
    ['人口 10人',vs,10],['竪穴住居 3軒',count('house'),3],['土器 15個(蓄え)',S.stock.pottery,15],['環状列石 1つ',count('circle'),1]];
  return[
    ['人口 25人',vs,25],['高床倉庫 2棟',count('kura'),2],['米の収穫 200',S.riceTotal,200],['銅鐸 3つ',S.stock.dotaku,3],['襲撃の撃退 4回',S.raidsWon,4]];
}
function checkEra(){
  if(!S||mode==='title')return;
  const g=goals();const done=g.every(([_,a,b])=>a>=b);
  if(!done)return;
  if(S.era===0){
    S.era=1;S.nextRaid=S.day+4;
    for(const k in SPR)if(k.startsWith('h_'))delete SPR[k];
    for(const v of villagers())if(v.job==='gather'&&Math.random()<0.5)v.job='farm';
    showModal(`<h1>弥生時代</h1><p>ある日、海の向こうから舟がやってきた。<br>見知らぬ人々は、黄金色の穂――<b>稲</b>――と、<br>青く光る<b>金属</b>をたずさえていた。</p>
      <p>ムラは田をひらき、米をたくわえるようになった。<br>だが、たくわえは争いも呼ぶ…。</p>
      <p class="small">新しく「水田」「高床倉庫」「柵」「交易の浜」「青銅工房」「青銅の剣」「稲作」が使えるようになった。<br>水田は水辺の近くに。春か夏に田植えをしよう。</p><button onclick="closeModal()">すすむ</button>`);
  }else if(S.era===1&&!S.ended){
    S.ended=true;
    showModal(`<h1>クニの誕生</h1><p>米は倉にあふれ、銅鐸の音が田に響く。<br>まわりのムラも、このムラの長を頼るようになった。</p>
      <p>小さなムラは、ひとつの<b>「クニ」</b>になった。</p>
      <p class="small">${year()}年目・人口 ${villagers().length}人・狩った獣 ${S.stats.hunted}頭・米の収穫 ${S.riceTotal}</p>
      <p class="small">このまま遊び続けることもできます。</p><button onclick="closeModal()">つづける</button>`);
  }
  updateHUD();
}

// ---------- menus ----------
function closeMenus(){$('build').style.display='none';$('jobs').style.display='none';if(mode==='menu')mode='play';}
function toggleMenu(id){
  if(mode!=='play'&&mode!=='menu')return;
  const el=$(id),open=el.style.display==='block';closeMenus();
  if(!open){el.style.display='block';mode='menu';buildSel=null;if(id==='build')renderBuild();else renderJobs();}
}
$('closeB').onclick=closeMenus;$('closeJ').onclick=closeMenus;
$('tabB').onclick=()=>{buildTab='b';renderBuild();};$('tabT').onclick=()=>{buildTab='t';renderBuild();};
function iconFor(key){
  const c=document.createElement('canvas');c.width=48;c.height=48;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  let sp=null;const s=season();
  if(BLD[key]){if(key==='paddy'){g.drawImage(TILES[s].paddy[3],8,16);return c;}sp=objSprite({t:key},s);}
  if(sp){const sc=Math.min(1,44/sp.c.width,44/sp.c.height);g.drawImage(sp.c,24-sp.c.width*sc/2,44-sp.c.height*sc,sp.c.width*sc,sp.c.height*sc);}
  else{g.fillStyle='#d8b47a';g.font='22px DotGothic16';g.textAlign='center';g.fillText({bow:'弓',axe:'斧',basket:'籠',canoe:'舟',sword:'剣'}[key],24,32);}
  return c;
}
function renderBuild(){
  $('tabB').classList.toggle('on',buildTab==='b');$('tabT').classList.toggle('on',buildTab==='t');
  const L=$('buildList');L.innerHTML='';
  const src=buildTab==='b'?BLD:TOOLS;
  for(const key in src){const b=src[key];
    const row=document.createElement('div');row.className='item';
    const locked=b.era>S.era,owned=buildTab==='t'&&S.player.tools[key];
    row.appendChild(iconFor(key));
    const info=document.createElement('div');info.className='grow';
    info.innerHTML=locked?`<div class="nm">？？？</div><div class="ds">弥生時代になると解放</div>`:
      `<div class="nm">${b.name}${buildTab==='b'&&count(key)?` <span class="small">(${count(key)})</span>`:''}</div><div class="ds">${b.desc}</div><div class="cs">${costStr(b.cost)}</div>`;
    row.appendChild(info);
    const bt=document.createElement('button');
    bt.textContent=owned?'持っている':buildTab==='b'?'建てる':'つくる';
    bt.disabled=locked||owned||!canAfford(b.cost);
    bt.onclick=()=>{
      if(buildTab==='b'){buildSel=key;closeMenus();msg(`${b.name}：建てる場所をクリック（右クリック/Escでやめる）`);}
      else{pay(b.cost);S.player.tools[key]=true;msg(`${b.name}をつくった！ ${b.desc}`);renderBuild();updateHUD();}
    };
    row.appendChild(bt);L.appendChild(row);}
}
function renderJobs(){
  cntAdd('openJobs');
  const L=$('jobList');L.innerHTML='';const vs=villagers();
  const cnt={};for(const v of vs)cnt[v.job]=(cnt[v.job]||0)+1;
  const head=document.createElement('div');head.className='small';
  head.innerHTML=`村人 ${vs.length}人　ムラの元気 ${moodFace()} ${S.mood}<br>${Object.keys(JOBS).filter(k=>(JOBS[k].era||0)<=S.era).map(k=>`${JOBS[k].name}${cnt[k]||0}`).join('　')}<br>★＝その人の好きな仕事（はかどる）。話しかけると本音が聞けるかも。`;
  L.appendChild(head);
  for(const v of vs){const t=TRAITS[v.trait];
    const row=document.createElement('div');row.className='item';
    const face=faceCanvas('vil',v);face.style.width='32px';face.style.height='32px';row.appendChild(face);
    const info=document.createElement('div');info.className='grow';
    info.innerHTML=`<div class="nm">${v.name} <span class="small">${t.name}（${t.d}）</span></div><div class="ds">好きな仕事：${S.cnt['know_'+v.name]?'★'+JOBS[v.fav].name:'？？？'}</div>`;
    row.appendChild(info);
    const sel=document.createElement('select');sel.style.cssText='font-family:inherit;font-size:14px;background:#4a3520;color:var(--txt);border:2px solid var(--line)';
    for(const k in JOBS){if((JOBS[k].era||0)>S.era)continue;const op=document.createElement('option');op.value=k;op.textContent=(S.cnt['know_'+v.name]&&v.fav===k?'★':'')+JOBS[k].name;if(v.job===k)op.selected=true;sel.appendChild(op);}
    sel.onchange=()=>{v.job=sel.value;v.st='idle';v.tk=null;v.timer=0;renderJobs();};
    row.appendChild(sel);L.appendChild(row);}
}
function showModal(html){$('modalBox').innerHTML=html;$('modal').style.display='flex';mode='modal';}
function closeModal(){$('modal').style.display='none';if(mode==='modal')mode='play';}
window.closeModal=closeModal;
function showHelp(){
  if(mode!=='play')return;
  showModal(`<h1 style="font-size:24px">遊び方</h1><p style="text-align:left;font-size:14px">
  ・<b>移動</b> WASD／矢印キー　<b>採る・狩る</b> Space か 地面をクリック<br>
  ・木→木材、岩→石、川辺の赤い土→粘土、水辺→魚、砂浜→貝、茂み・栗の木→木の実<br>
  ・獣は叩いて狩る。<b>イノシシ</b>は反撃、<b>クマ</b>は自分から襲ってくる。<br>
  ・集めた物は<b>炉（ムラの中心の火）</b>に近づくと蓄えに入る。<br>
  ・<b>B</b>：建物と道具をつくる　<b>V</b>：村人の仕事をわりふる<br>
  ・毎朝、村人は1人1つ食べ物を食べる。食料に余裕があり、住居に空きがあると人が増える。<br>
  ・冬は実りがない。秋までに蓄えよう。<br>
  ・<b>村人や長老に話しかける</b>と、好きな仕事や頼みごとがわかる。<b>ムラの元気</b>が高いと仕事がはかどり、人も増える。<br>
  ・<b>炉か環状列石</b>で Space：祭り（季節に一度、元気が大きく上がる）<br>
  ・霧の向こうには<b>洞窟・巨木・泉・ヌシの巣</b>がある。キラキラ光る地面は掘れる。<br>
  ・<b>ヌシ</b>は突進や一撃のあと息切れする。そこを狙うと2倍のダメージ！<br>
  ・右上の目標をすべて満たすと次の時代へ。</p><button onclick="closeModal()">とじる</button>`);
}
$('btnNew').onclick=()=>{if(localStorage.getItem('jomon-mura-save')&&!confirm('セーブデータを上書きして はじめから遊びますか？'))return;newGame();};
$('btnCont').onclick=()=>{if(!load())alert('セーブデータがありません');};
if(!localStorage.getItem('jomon-mura-save'))$('btnCont').disabled=true;
addEventListener('beforeunload',()=>{if(mode!=='title')save();});

// ---------- HUD ----------
function updateHUD(){
  if(!S)return;
  const p=S.player,vs=villagers().length;
  $('eraName').textContent=S.era?'弥生時代':'縄文時代';
  const tt=S.t<0.06?'夜明け':S.t<0.35?'朝':S.t<0.62?'昼':S.t<0.8?'夕方':'夜';
  $('dateTxt').textContent=`${year()}年目　${SEASONS[season()]}　${((S.day-1)%DPS)+1}日目　${tt}`;
  $('hearts').textContent='♥'.repeat(Math.max(0,p.hp))+'♡'.repeat(Math.max(0,p.maxhp-p.hp));
  $('popTxt').innerHTML=`${RANKS[S.rank].n}　人口 ${vs}/${houseCap()}　元気 ${moodFace()}${S.mood}${S.sick>0?' <span style="color:var(--ng)">風邪</span>':''}`;
  const ft=foodTotal(),fc=foodCap();
  $('foodTxt').innerHTML=`食料 <span style="color:${ft<vs*2?'var(--ng)':'inherit'}">${ft}</span>/${fc}`;
  const inv=Object.entries(p.inv).filter(([k,v])=>v>0).map(([k,v])=>`${RES[k]}${v}`).join(' ');
  $('bagTxt').textContent=`手持ち ${invTotal()}/${invCap()}　${inv}`;
  const keysShown=['meat','fish','shell','nuts'].concat(S.era?['rice']:[]).concat(['wood','stone','clay','hide','pottery','obsidian','jade','dogu']).concat(S.era?['bronze','dotaku']:[]);
  $('res').innerHTML=keysShown.map(k=>`<span>${RES[k]} <b>${S.stock[k]}</b></span>`).join('');
  const g=goals();
  $('goalH').textContent=S.ended?'クニの長として':S.era?'目標：クニをつくる':'目標：弥生時代へ';
  $('goalList').innerHTML=g.map(([n,a,b])=>`<div class="g ${a>=b?'ok':''}">${a>=b?'✔':'・'} ${n}　${Math.min(a,b)}/${b}</div>`).join('')+(S.raid?`<div class="g" style="color:var(--ng)">⚠ 襲撃中！ 残り${ents.filter(e=>e.kind==='raider').length}人</div>`:'')
    +questHTML();
}
function moodFace(){return S.mood>=80?'😆':S.mood>=55?'🙂':S.mood>=30?'😐':'😢';}
const mm=$('mm'),mmx=mm.getContext('2d');
function drawMinimap(){
  const img=mmx.createImageData(N,N);const se=season();
  const C={[T.GRASS]:se===3?[220,226,232]:[90,150,70],[T.WATER]:[50,100,170],[T.SAND]:[220,200,140],[T.CLAY]:[170,110,80],[T.DIRT]:[140,104,70],[T.PADDY]:[120,170,110]};
  for(let k=0;k<N*N;k++){let c=C[S.tiles[k]];const o=S.objs[k];
    if(o){if(o.t==='tree'||o.t==='chest'||o.t==='pine')c=se===3?[150,150,140]:[40,100,50];else if(o.t==='rock')c=[130,130,130];else if(BLD[o.t]||o.t==='hearth')c=[255,200,90];
      else if(o.t==='cave')c=[60,40,30];else if(o.t==='bigtree')c=[120,255,120];else if(o.t==='spring')c=[120,220,255];else if(o.t==='lair')c=[220,40,40];else if(o.t==='whale')c=[255,255,255];}
    if(!S.seen[k])c=[12,10,8];
    img.data.set([c[0],c[1],c[2],255],k*4);}
  mmx.putImageData(img,0,0);
  for(const e of ents)if(e.kind==='child'){mmx.fillStyle='#ff0';mmx.fillRect(e.x-1,e.y-1,2,2);}
  const tg=tutTarget();if(tg&&Math.floor(time*2)%2){mmx.fillStyle='#ff0';mmx.fillRect(tg.x-1,tg.y-1,3,3);}
  // 斜めに表示するため回転描画はせず、プレイヤー位置を表示
  for(const e of ents){if(e.kind==='raider'){mmx.fillStyle='#f33';mmx.fillRect(e.x-1,e.y-1,2,2);}}
  mmx.fillStyle='#fff';mmx.fillRect(S.player.x-1,S.player.y-1,2,2);
}
// ミニマップを斜め見下ろし画面と同じ向きにする
mm.style.transform='scale(0.7,0.35) rotate(45deg)';

// ---------- update ----------
function update(dt){
  time+=dt;
  if(mode!=='play'&&mode!=='menu')return;
  if(mode==='menu')dt*=0; // メニュー中は時間停止
  if(dt===0)return;
  if(hitStop>0){hitStop-=dt;return;}
  shake=Math.max(0,shake-dt*20);
  const p=S.player;
  S.t+=dt/DAY_LEN;if(S.t>=1){S.t-=1;newDay();}
  if(S.festival>0){S.festival-=dt;if(Math.random()<dt*20)parts.push({x:S.hearth.x+0.5+rnd(-0.3,0.3),y:S.hearth.y+0.5,z:6,vx:rnd(-0.5,0.5),vy:rnd(-0.5,0.5),vz:rnd(30,60),life:1,c:pick(['#ffd040','#ff8030','#fff0a0'])});
    if(S.festival<=0){S.festival=0;msg('祭りが終わった。みんな満ち足りた顔をしている。');}}
  fogT-=dt;if(fogT<=0){fogT=0.25;revealAround(p.x,p.y,7);checkLandmarks();}
  tutCheck();
  bubbleT-=dt;if(bubbleT<=0){bubbleT=rnd(5,9);randomBubble();}
  // player
  let mx=0,my=0;
  if(keys.up){mx-=1;my-=1;}if(keys.down){mx+=1;my+=1;}if(keys.left){mx-=1;my+=1;}if(keys.right){mx+=1;my-=1;}
  if(mx||my){const l=Math.hypot(mx,my);mx/=l;my/=l;p.fx=mx;p.fy=my;
    const onW=S.tiles[idx(Math.floor(p.x),Math.floor(p.y))]===T.WATER;
    moveEnt(p,mx*(onW?2.4:3.1)*dt,my*(onW?2.4:3.1)*dt,'player');p.walk=(p.walk||0)+dt;}
  else p.walk=0;
  p.cd=(p.cd||0)-dt;p.hurtT=(p.hurtT||0)-dt;p.swing=Math.max(0,(p.swing||0)-dt);
  const dh=dist(p.x,p.y,S.hearth.x+0.5,S.hearth.y+0.5);
  if(dh<2.8&&invTotal()>0){const got=[];for(const k in p.inv){if(p.inv[k]>0){S.stock[k]+=p.inv[k];got.push(`${RES[k]}${p.inv[k]}`);}}
    p.inv={};clampFood();msg(`蓄えに入れた：${got.join(' ')}`);cntAdd('deposit');sfx('build');checkEra();}
  p.regen=(p.regen||0)+dt;if(p.regen>(dh<5?6:25)){p.regen=0;if(p.hp<p.maxhp)p.hp++;}
  // ents
  for(const e of ents){if(e.dead)continue;e.hurt=Math.max(0,(e.hurt||0)-dt);e.swing=Math.max(0,(e.swing||0)-dt);
    if(e.bubble){e.bubble.t-=dt;if(e.bubble.t<=0)e.bubble=null;}
    if(e.kind==='vil')updateVil(e,dt);else if(e.kind==='arrow')updateArrow(e,dt);else if(e.kind==='raider')updateRaider(e,dt);
    else if(e.kind==='elder')updateElder(e,dt);else if(e.kind==='child')updateChild(e,dt);
    else if(ANIM[e.kind]&&ANIM[e.kind].boss)updateBoss(e,dt);else updateAnimal(e,dt);}
  ents=ents.filter(e=>!e.dead);
  endRaidCheck();
  updateTowers(dt);
  spawnT-=dt;if(spawnT<=0){spawnT=3;spawnAnimals();}
  // particles
  for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vz-=60*dt;if(q.z<0){q.z=0;q.vz*=-0.3;}q.life-=dt;}
  parts=parts.filter(q=>q.life>0);
  for(const t of texts){t.z+=dt*18;t.life-=dt;}texts=texts.filter(t=>t.life>0);
  // smoke
  if(Math.random()<dt*2){for(let k=0;k<N*N;k++){const o=S.objs[k];if(o&&(o.t==='house'||o.t==='hearth')&&Math.random()<0.15)
    parts.push({x:k%N+0.5,y:Math.floor(k/N)+0.5,z:o.t==='house'?28:8,vx:0.1,vy:-0.1,vz:12,life:2.5,c:'rgba(220,220,220,0.5)',smoke:1});}}
  hudT-=dt;if(hudT<=0){hudT=0.25;updateHUD();}
  mmT-=dt;if(mmT<=0){mmT=0.5;drawMinimap();}
}

// ---------- render ----------
function darkness(){const t=S.t;if(t<0.06)return(0.06-t)/0.06*0.6;if(t<0.7)return 0;if(t<0.8)return(t-0.7)/0.1*0.62;return 0.62;}
function drawFire(x,y,sc=1){
  for(let n=0;n<10*sc;n++){const a=Math.random(),h=Math.random()*7*sc;
    ctx.fillStyle=h>4*sc?'#ffe070':h>2*sc?'#ff9a30':'#e04a20';
    ctx.fillRect(Math.round(x+(Math.random()-0.5)*6*sc*(1-h/(8*sc))),Math.round(y-h),1,1+(a<0.3?1:0));}
}
function drawHumanEnt(e,lookKey){
  const L=look(lookKey);const sx=Math.round((e.x-e.y)*16-cam.x),sy=Math.round((e.x+e.y)*8-cam.y);
  const left=(e.fx-e.fy)<0;
  const fr=e.walk>0?(Math.floor(e.walk*7)%2)+1:0;
  const img=(left?L.l:L.r)[fr];
  ctx.fillStyle=SH;ctx.fillRect(sx-4,sy-1,8,2);
  // 舟
  if(e===S.player&&S.tiles[idx(Math.floor(e.x),Math.floor(e.y))]===T.WATER){ctx.fillStyle='#7a5030';ctx.fillRect(sx-9,sy-3,18,3);ctx.fillStyle='#a07040';ctx.fillRect(sx-8,sy-4,16,1);}
  if(e.hurt>0&&Math.floor(time*20)%2)return;
  const bob=e.st==='dance'?Math.round(Math.abs(Math.sin(time*8+e.v))*3):0;
  if(lookKey==='child')ctx.drawImage(img,sx-4,sy-12,9,12);
  else ctx.drawImage(img,sx-6,sy-16-bob);
  if(lookKey==='elder'){ctx.fillStyle='#8a6a40';const d=(e.fx-e.fy)<0?-1:1;ctx.fillRect(sx+d*6,sy-15,1,15);ctx.fillStyle='#e0c060';ctx.fillRect(sx+d*6-1,sy-16,3,2);
    if(S.tut>=0||S.questReady){ctx.fillStyle='#ffe040';const yy=sy-26+Math.round(Math.sin(time*5)*2);ctx.fillRect(sx-1,yy,3,6);ctx.fillRect(sx-1,yy+8,3,2);}}
  // 武器
  const dir=left?-1:1;
  if(lookKey==='player'||lookKey==='raider'){
    const sw=e.swing>0?1:0;ctx.fillStyle=lookKey==='raider'?'#8a8a90':'#8a6a40';
    if(sw){for(let i=0;i<9;i++)ctx.fillRect(sx+dir*(3+i),sy-9,1,1);ctx.fillStyle=S.player.tools.sword&&lookKey==='player'?'#6ad0c0':'#ccc';ctx.fillRect(sx+dir*12,sy-10,1,3);}
    else{for(let i=0;i<12;i++)ctx.fillRect(sx+dir*5,sy-4-i,1,1);ctx.fillStyle=S.player.tools.sword&&lookKey==='player'?'#6ad0c0':'#ccc';ctx.fillRect(sx+dir*5,sy-17,1,2);}
  }else if(e.st==='work'){ctx.fillStyle='#8a6a40';const up=(time*3%1)<0.5;ctx.fillRect(sx+dir*6,sy-(up?14:8),1,6);}
  if(e.carry){ctx.fillStyle='#b08040';ctx.fillRect(sx-3,sy-19,6,3);}
  if(e.loot){ctx.fillStyle='#e8d090';ctx.fillRect(sx-3,sy-20,6,4);}
}
function drawAnimal(e){
  const A=animSet(e.kind,season()===3);const sx=Math.round((e.x-e.y)*16-cam.x),sy=Math.round((e.x+e.y)*8-cam.y);
  const left=(e.fx-e.fy)<0;const fr=e.walk>0?Math.floor(e.walk*8)%2:0;const img=(left?A.l:A.r)[fr];
  ctx.fillStyle=SH;ctx.fillRect(sx-img.width/2+1,sy-1,img.width-2,2);
  if(e.hurt>0&&Math.floor(time*20)%2)return;
  ctx.drawImage(img,Math.round(sx-img.width/2),sy-img.height);
  if(e.hp<e.maxhp){ctx.fillStyle='#000';ctx.fillRect(sx-6,sy-img.height-4,12,2);ctx.fillStyle='#e44';ctx.fillRect(sx-6,sy-img.height-4,Math.round(12*e.hp/e.maxhp),2);}
  if(e.st==='charge'){ctx.fillStyle='#f44';ctx.fillRect(sx,sy-img.height-8,1,3);ctx.fillRect(sx,sy-img.height-4,1,1);}
}
function render(){
  const p=S.player,se=season();
  const ps=proj(p.x,p.y);cam.x=Math.round(ps.x-W/2+rnd(-shake,shake));cam.y=Math.round(ps.y-H/2-8+rnd(-shake,shake)*0.6);
  ctx.fillStyle=se===3?'#2a3a4a':'#163050';ctx.fillRect(0,0,W,H);
  const TS=TILES[se],wf=Math.floor(time*2.5);
  const list=[];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const sx=(i-j)*16-cam.x,sy=(i+j)*8-cam.y;
    if(sx<-50||sx>W+50||sy<-80||sy>H+70)continue;
    const k=j*N+i,t=S.tiles[k],v=(i*7+j*13)%3;
    let img;
    switch(t){case T.WATER:img=TS.water[(wf+i*3+j*5)%4];break;case T.SAND:img=TS.sand[v];break;case T.CLAY:img=TS.clay[v];break;
      case T.DIRT:img=TS.dirt[v];break;case T.PADDY:img=TS.paddy[S.paddy[k]||0];break;default:img=TS.grass[v];}
    if(!S.seen[k]){if(sy>-20&&sy<H+4)ctx.drawImage(FOG,sx-16,sy);continue;}
    if(sy>-20&&sy<H+4)ctx.drawImage(img,sx-16,sy);
    const o=S.objs[k];if(o)list.push({d:i+j+1,o,sx,sy:sy+8,i,j});
  }
  // 調べる対象のハイライト
  if(mode==='play'&&!buildSel){const a=frontPoint();const i=Math.floor(a.x),j=Math.floor(a.y);
    if(inMap(i,j)){const t=S.tiles[idx(i,j)],o=S.objs[idx(i,j)];
      if(o||t===T.WATER||t===T.SAND||t===T.CLAY||t===T.PADDY){ctx.globalAlpha=0.35+0.2*Math.sin(time*6);ctx.drawImage(OUTLINE,(i-j)*16-cam.x-16,(i+j)*8-cam.y);ctx.globalAlpha=1;}}}
  for(const e of ents){const k=idx(clamp(Math.floor(e.x),0,N-1),clamp(Math.floor(e.y),0,N-1));if(S.seen[k])list.push({d:e.x+e.y,e});}
  list.push({d:p.x+p.y,e:p,pl:true});
  list.sort((a,b)=>a.d-b.d);
  for(const it of list){
    if(it.o){const o=it.o,s=objSprite(o,se);if(!s)continue;
      let ox=0;if(o.shake&&time-o.shake<0.25)ox=Math.round(Math.sin((time-o.shake)*60)*1.5);
      ctx.drawImage(s.c,it.sx-s.ax+ox,it.sy-s.ay);
      if(o.t==='hearth')drawFire(it.sx,it.sy-1,1.2+S.rank*0.25+(S.festival>0?1.5:0));
      if(o.t==='dig'){const tw=Math.sin(time*5+it.i*3+it.j);if(tw>0.3){ctx.fillStyle='#fff8c0';ctx.fillRect(it.sx,it.sy-4,1,1);ctx.fillRect(it.sx-1,it.sy-3,3,1);ctx.fillRect(it.sx,it.sy-2,1,1);}
        if(tw>0.8){ctx.fillStyle='#fff';ctx.fillRect(it.sx-2,it.sy-3,5,1);ctx.fillRect(it.sx,it.sy-5,1,5);}}
      if(o.t==='kiln'&&S.t<0.8)drawFire(it.sx-it.sx%1,it.sy-1,0.8);
      if(o.t==='forge'&&Math.random()<0.5){ctx.fillStyle='#ffb040';ctx.fillRect(it.sx+10,it.sy-4,1,1);}
      if(o.t==='fence'&&o.hp<6){ctx.fillStyle='#000';ctx.fillRect(it.sx-6,it.sy-16,12,2);ctx.fillStyle='#da4';ctx.fillRect(it.sx-6,it.sy-16,o.hp*2,2);}
    }else if(it.pl)drawHumanEnt(p,'player');
    else{const e=it.e;
      if(e.kind==='vil')drawHumanEnt(e,`v_${S.era}_${e.v%12}`);
      else if(e.kind==='elder')drawHumanEnt(e,'elder');
      else if(e.kind==='child')drawHumanEnt(e,'child');
      else if(ANIM[e.kind]&&ANIM[e.kind].boss)drawBoss(e);
      else if(e.kind==='raider')drawHumanEnt(e,'raider');
      else if(e.kind==='arrow'){const sx=(e.x-e.y)*16-cam.x,sy=(e.x+e.y)*8-cam.y-(e.z||8);const ax=(e.vx-e.vy)*16,ay=(e.vx+e.vy)*8,l=Math.hypot(ax,ay);
        ctx.fillStyle='#e8d8b0';for(let n=0;n<6;n++)ctx.fillRect(Math.round(sx-ax/l*n),Math.round(sy-ay/l*n),1,1);ctx.fillStyle='#ccc';ctx.fillRect(Math.round(sx),Math.round(sy),1,1);}
      else drawAnimal(e);}
  }
  // particles
  for(const q of parts){const sx=(q.x-q.y)*16-cam.x,sy=(q.x+q.y)*8-cam.y-q.z;ctx.fillStyle=q.c;ctx.globalAlpha=q.smoke?Math.min(1,q.life/2.5)*0.6:1;ctx.fillRect(Math.round(sx),Math.round(sy),q.smoke?2:1,q.smoke?2:1);}
  ctx.globalAlpha=1;
  // 建設プレビュー
  if(buildSel&&mouse.on){const w=mouseWorld(),i=Math.floor(w.x),j=Math.floor(w.y);
    if(inMap(i,j)){const why=canPlace(buildSel,i,j);const sx=(i-j)*16-cam.x,sy=(i+j)*8-cam.y;
      ctx.globalAlpha=0.55;
      if(buildSel==='paddy')ctx.drawImage(TS.paddy[0],sx-16,sy);else{const s=objSprite({t:buildSel,hp:6},se);ctx.drawImage(s.c,sx-s.ax,sy+8-s.ay);}
      ctx.globalAlpha=0.8;ctx.filter=why?'hue-rotate(-60deg) saturate(5)':'none';
      const oc=mk(32,16,g=>{g.drawImage(OUTLINE,0,0);g.globalCompositeOperation='source-in';g.fillStyle=why?'#f44':'#6f6';g.fillRect(0,0,32,16);});
      ctx.filter='none';ctx.drawImage(oc,sx-16,sy);ctx.globalAlpha=1;
      // ムラの範囲
    }}
  // 夜
  const dk=darkness();
  if(dk>0.01){
    lctx.globalCompositeOperation='source-over';lctx.clearRect(0,0,W,H);lctx.fillStyle=`rgba(8,12,40,${dk})`;lctx.fillRect(0,0,W,H);
    lctx.globalCompositeOperation='destination-out';
    const light=(x,y,r)=>{const sx=(x-y)*16-cam.x,sy=(x+y)*8-cam.y;if(sx<-r||sx>W+r||sy<-r||sy>H+r)return;
      const g=lctx.createRadialGradient(sx,sy,0,sx,sy,r);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(0.5,'rgba(0,0,0,0.7)');g.addColorStop(1,'rgba(0,0,0,0)');lctx.fillStyle=g;lctx.beginPath();lctx.arc(sx,sy,r,0,7);lctx.fill();};
    const fl=1+Math.sin(time*13)*0.04;
    for(let k=0;k<N*N;k++){const o=S.objs[k];if(!o)continue;const x=k%N+0.5,y=Math.floor(k/N)+0.5;
      if(o.t==='hearth')light(x,y,80*fl);else if(o.t==='kiln'||o.t==='forge')light(x,y,36*fl);else if(o.t==='house')light(x,y,20);else if(o.t==='tower')light(x,y,30);}
    light(p.x,p.y,(p.tools.torch?64:34)*fl);
    ctx.drawImage(lcv,0,0);
  }
  if(S.t>0.62&&S.t<0.8){ctx.fillStyle=`rgba(255,120,40,${0.1*Math.sin((S.t-0.62)/0.18*Math.PI)})`;ctx.fillRect(0,0,W,H);}
  // 天気
  drawWeather(se);
  // 文字
  ctx.font='10px DotGothic16, monospace';ctx.textAlign='center';
  for(const t of texts){const sx=Math.round((t.x-t.y)*16-cam.x),sy=Math.round((t.x+t.y)*8-cam.y-20-t.z);
    ctx.globalAlpha=Math.min(1,t.life*2);ctx.fillStyle='#000';ctx.fillText(t.txt,sx+1,sy+1);ctx.fillStyle=t.c;ctx.fillText(t.txt,sx,sy);}
  ctx.globalAlpha=1;
  // 吹き出し
  for(const e of ents){if(!e.bubble)continue;const sx=Math.round((e.x-e.y)*16-cam.x),sy=Math.round((e.x+e.y)*8-cam.y-24);
    const w=Math.ceil(ctx.measureText(e.bubble.txt).width)+6;ctx.fillStyle='rgba(255,250,235,0.92)';ctx.fillRect(sx-w/2,sy-11,w,13);
    ctx.fillRect(sx-1,sy+2,3,2);ctx.fillStyle='#3a2a1a';ctx.fillText(e.bubble.txt,sx,sy-1);}
  // チュートリアルの矢印
  const tg=tutTarget();
  if(tg){const sx=(tg.x-tg.y)*16-cam.x,sy=(tg.x+tg.y)*8-cam.y-26+Math.sin(time*6)*3;
    ctx.fillStyle='#ffe040';
    if(sx>8&&sx<W-8&&sy>8&&sy<H-8){for(let r=0;r<6;r++)ctx.fillRect(Math.round(sx-5+r),Math.round(sy+r),11-r*2,1);ctx.fillRect(Math.round(sx-2),Math.round(sy-6),5,6);}
    else{const cx=W/2,cy=H/2,a=Math.atan2(sy-cy,sx-cx);const ex=cx+Math.cos(a)*(Math.min(W,H)/2-24),ey=cy+Math.sin(a)*(Math.min(W,H)/2-24);
      ctx.save();ctx.translate(Math.round(ex),Math.round(ey));ctx.rotate(a);for(let r=0;r<7;r++)ctx.fillRect(r,-7+r,1,15-r*2);ctx.fillRect(-8,-2,8,5);ctx.restore();}}
  if(S.festival>0){ctx.fillStyle=`rgba(255,180,60,${0.06+0.04*Math.sin(time*8)})`;ctx.fillRect(0,0,W,H);}
}
const FOG=mk(32,16,g=>{const r=mulberry(3);for(let y=0;y<16;y++)for(let x=0;x<32;x++){const m=Math.abs(x+0.5-16)/16+Math.abs(y+0.5-8)/8;if(m<=1.07)P(g,x,y,rgb([20,18,26],0.8+r()*0.4));}});
function drawBoss(e){
  const A=animSet(e.kind,false);const sx=Math.round((e.x-e.y)*16-cam.x),sy=Math.round((e.x+e.y)*8-cam.y);
  const left=(e.fx-e.fy)<0;const fr=e.walk>0?Math.floor(e.walk*6)%2:0;const img=(left?A.l:A.r)[fr];
  const w=img.width*2,h=img.height*2;
  ctx.fillStyle=SH;ctx.fillRect(sx-w/2+3,sy-2,w-6,4);
  let ox=0;if(e.st==='tele')ox=Math.round(Math.sin(time*60)*1.5);
  if(!(e.hurt>0&&Math.floor(time*20)%2))ctx.drawImage(img,Math.round(sx-w/2)+ox,sy-h,w,h);
  if(e.st==='sleep'){ctx.fillStyle='#fff';ctx.font='10px DotGothic16, monospace';ctx.textAlign='center';ctx.fillText('Zz',sx+10,sy-h-2-Math.sin(time*2)*2);}
  if(e.st==='tele'){ctx.fillStyle='#f33';ctx.fillRect(sx-1,sy-h-14,3,8);ctx.fillRect(sx-1,sy-h-4,3,2);}
  if(e.st==='tired'){ctx.fillStyle='#9cf';ctx.font='10px DotGothic16, monospace';ctx.textAlign='center';ctx.fillText('ハァハァ',sx,sy-h-3);}
  if(e.awake){const bw=40;ctx.fillStyle='#000';ctx.fillRect(sx-bw/2,sy-h-8,bw,3);ctx.fillStyle='#e33';ctx.fillRect(sx-bw/2,sy-h-8,Math.round(bw*e.hp/e.maxhp),3);}
}
function drawWeather(se){
  const want=se===3?90:se===2?18:se===0?18:0;
  while(flakes.length<want)flakes.push({x:Math.random()*W,y:Math.random()*H,s:rnd(0.5,1.5),ph:Math.random()*6});
  if(flakes.length>want)flakes.length=want;
  const col=se===3?'#f4f8ff':se===2?'#d8782c':'#f8c8d8';
  for(const f of flakes){f.y+=f.s*(se===3?0.5:0.35);f.x+=Math.sin(time*1.5+f.ph)*0.3;if(f.y>H){f.y=-2;f.x=Math.random()*W;}
    ctx.fillStyle=col;ctx.fillRect(Math.round(f.x),Math.round(f.y),se===3&&f.s>1.2?2:1,se===2?2:1);}
}

// =====================================================================
//  探検：霧・名所・洞窟
// =====================================================================
function revealAround(x,y,r){for(let j=Math.max(0,Math.floor(y-r));j<=Math.min(N-1,y+r);j++)for(let i=Math.max(0,Math.floor(x-r));i<=Math.min(N-1,x+r);i++)
  if(dist(i+0.5,j+0.5,x,y)<=r)S.seen[j*N+i]=1;}
function findSpot(test,tries=800){for(let n=0;n<tries;n++){const i=ri(3,N-4),j=ri(3,N-4);if(test(i,j))return{i,j};}return null;}
function placeLandmarks(){
  const L=S.landmarks=[];const h=S.hearth;
  const put=(kind,name,objT,minD,extra)=>{
    const s=findSpot((i,j)=>tileAt(i,j)===T.GRASS&&dist(i,j,h.x,h.y)>=minD&&L.every(l=>dist(l.x,l.y,i,j)>9));if(!s)return;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const k=idx(s.i+dx,s.j+dy);if(S.tiles[k]===T.GRASS)S.objs[k]=null;}
    S.objs[idx(s.i,s.j)]={t:objT};L.push(Object.assign({kind,name,x:s.i,y:s.j,found:false},extra||{}));};
  put('cave','岩屋の洞窟','cave',13);
  put('cave','奥山の洞窟','cave',22);
  put('bigtree','森の巨木','bigtree',16);
  put('spring','いやしの泉','spring',11);
  put('nushi','山のヌシの巣','lair',20,{boss:'nushi'});
  put('akame','赤目の大熊の巣','lair',25,{boss:'akame'});
}
function checkLandmarks(){
  const p=S.player;
  for(const L of S.landmarks){if(L.found||dist(L.x+0.5,L.y+0.5,p.x,p.y)>5.5)continue;
    L.found=true;cntAdd('found_'+L.kind);cntAdd('found');sfx('event');
    const txt={cave:'暗い洞窟の入口だ。Spaceで中へ入れる。',bigtree:'天までとどく巨木…神さまが宿っているようだ。ムラの元気 +15',
      spring:'すんだ泉。ここで水を飲むと体力が回復する。',nushi:'巨大なイノシシの足跡…ここは山のヌシの縄張りだ！',akame:'木に深い爪あと…赤目の大熊の巣だ。気をつけろ！'}[L.kind];
    if(L.kind==='bigtree')S.mood=Math.min(100,S.mood+15);
    showTalk('elder','発見！',`【${L.name}】${txt}`,null,5);}
}
// --- 洞窟（選択式の探検） ---
let cave=null;
function enterCave(k){
  const c=S.caves[k]||(S.caves[k]={done:0,cool:0,paint:false});
  if(c.cool>S.day){pfloat(`奥は崩れている…(あと${c.cool-S.day}日)`,'#bbb');return;}
  cave={k,d:0};sfx('event');
  caveShow('洞窟の入口','ひんやりした風が吹いてくる。中は真っ暗だ…'+(S.player.tools.torch?'<br>松明に火をつけた。':'<br><span class="small">（松明があると安全に進める）</span>'),[['中へ入る',caveNext],['やめる',caveExit]]);
}
function caveShow(title,text,btns){
  $('modalBox').innerHTML=`<h1 style="font-size:24px">${title}</h1><p>${text}</p><p class="small">体力 ${'♥'.repeat(Math.max(0,S.player.hp))}　深さ ${cave?cave.d:0}/4　手持ち ${invTotal()}/${invCap()}</p><div id="cvb"></div>`;
  const B=$('cvb');btns.forEach(([l,f])=>{const b=document.createElement('button');b.textContent=l;b.onclick=f;B.appendChild(b);});
  $('modal').style.display='flex';mode='modal';
}
function caveHurt(n){const p=S.player;if(p.tools.obs)n=Math.max(1,n-1);p.hp-=n;sfx('hurt');
  if(p.hp<=0){p.hp=1;caveShow('気を失った…','気がつくと洞窟の外に倒れていた。持ち物はばらまいてしまった…',[['外へ',()=>{S.player.inv={};caveExit();}]]);return true;}return false;}
const AFTER=()=>[['さらに奥へ',caveNext],['外へ出る',caveExit]];
function caveNext(){
  cave.d++;S.t=Math.min(0.999,S.t+0.04);const p=S.player,c=S.caves[cave.k];
  if(cave.d>=4){
    const first=!c.done;c.done++;c.cool=S.day+6;cntAdd('cave');
    const loot=first?{jade:2,dogu:1}:{obsidian:3,jade:Math.random()<0.4?1:0};
    let t='';for(const k in loot)if(loot[k]){S.stock[k]+=loot[k];t+=`${RES[k]}${loot[k]} `;}
    if(first)S.mood=Math.min(100,S.mood+10);
    sfx('fanfare');
    caveShow('最奥の間',`奥には、昔の人が祀った石の祭壇があった。<br>そっと手を合わせ、供えられていた宝を持ち帰ることにした。<br><b>${t}</b>（蓄えに入れた）`,[['外へ出る',caveExit]]);return;}
  const evs=['treasure','treasure','bats','pool','bear','fork'];if(!c.paint)evs.push('paint','paint');
  const ev=pick(evs);
  if(ev==='treasure'){caveShow('黒く光る壁','壁に黒くつややかな石が埋まっている。',[['掘る',()=>{const j=Math.random()<0.25;give(j?'jade':'obsidian',j?1:ri(2,3));sfx('dig');
      caveShow('掘り出した！',j?'なんと、緑に光るヒスイだ！':'鋭く割れる黒曜石だ。良い矢じりになる。',AFTER());}],['外へ出る',caveExit]]);}
  else if(ev==='bats'){if(p.tools.torch&&Math.random()<0.75)caveShow('コウモリの群れ！','バサバサッ！ 松明の火におどろいて、コウモリは逃げていった。',AFTER());
    else{if(caveHurt(1))return;caveShow('コウモリの群れ！','バサバサッ！ 顔をひっかかれた。(体力-1)',AFTER());}}
  else if(ev==='pool'){p.hp=Math.min(p.maxhp,p.hp+3);sfx('heal');caveShow('地底の泉','冷たい水をひと口。体が軽くなった。(体力+3)',AFTER());}
  else if(ev==='paint'){c.paint=true;S.mood=Math.min(100,S.mood+8);caveShow('壁の絵','壁いっぱいに、シカと人の絵が描かれている。ずっと昔の人たちも、ここで生きていたのだ…<br>(ムラに話すと、みんな目をかがやかせた。元気+8)',AFTER());}
  else if(ev==='fork'){const side=()=>{if(Math.random()<0.55){give('obsidian',2);caveShow('当たり！','せまい道の先に黒曜石が転がっていた。',AFTER());}else{if(caveHurt(1))return;caveShow('はずれ…','足をすべらせて転んだ。(体力-1)',AFTER());}};
    caveShow('分かれ道','道が左右に分かれている。',[['左へ',side],['右へ',side]]);}
  else if(ev==='bear'){caveShow('暗がりの影','グルルル…。冬ごもりのクマだ！',[
    ['戦う',()=>{const dmg=p.tools.sword?1:p.tools.obs?2:3;if(caveHurt(dmg))return;give('meat',6);give('hide',2);cntAdd('hunt');sfx('kill');caveShow('クマをたおした！',`激しい戦いだった。(体力-${dmg})`,AFTER());}],
    ['そっと引き返す',caveExit],
    ['横をすり抜ける',()=>{if(Math.random()<0.5)caveShow('すり抜けた！','息をころして、クマの横を通りぬけた。',AFTER());else{if(caveHurt(2))return;caveShow('見つかった！','爪で一撃くらった！ なんとか逃げた。(体力-2)',AFTER());}}]]);}
}
function caveExit(){cave=null;closeModal();updateHUD();}

// =====================================================================
//  会話・長老・村人
// =====================================================================
let talkNext=null,talkTimer=null;
function faceCanvas(kind,e){
  const pal=kind==='elder'?{W:'#e8e8e0',R:'#c8402c',S:'#d49a68',E:'#1a1010',n:'#b07850',m:'#8a4a3a',C:'#6a4a8a'}:
    {H:['#2a1e16','#3a2a1c','#1e1612'][(e?e.v:0)%3],S:SKIN[(e?e.v:0)%3],E:'#1a1010',n:'#b07850',m:'#a05040',C:S&&S.era?'#e4d8b4':'#8a5e36'};
  const c=fromArr(FACES[kind==='elder'?'elder':'vil'],pal);c.style.imageRendering='pixelated';return c;
}
function showTalk(kind,name,text,btns,auto,e){
  const T=$('talk');T.style.display='flex';
  const F=$('talkFace');F.innerHTML='';const fc=faceCanvas(kind,e);fc.style.width='56px';fc.style.height='56px';F.appendChild(fc);
  $('talkName').textContent=name;$('talkText').innerHTML=text;
  const B=$('talkBtns');B.innerHTML='';talkNext=null;
  (btns||[]).forEach(([l,f],i)=>{const b=document.createElement('button');b.textContent=l;b.onclick=()=>{f();};B.appendChild(b);if(i===0)talkNext=f;});
  clearTimeout(talkTimer);
  if(auto)talkTimer=setTimeout(()=>{hideTalk();},auto*1000);
  sfx('talk');
}
function hideTalk(){$('talk').style.display='none';talkNext=null;if(S&&S.tut>=0)showTut();}
function vilLine(e){
  const t=TRAITS[e.trait],L=[],se=season();
  if(foodTotal()<villagers().length*2)L.push('おなかすいたなぁ…。食べ物、足りてる？','蓄えが少ないよ。冬までにためておかないと…');
  if(se===3)L.push('寒いねぇ。火のそばがいちばんだよ');
  if(se===2)L.push('栗がいっぱい落ちてる季節だね！');
  if(e.job===e.fav)L.push(`${JOBS[e.job].name}の仕事、大好き！ はかどるよ`);
  else L.push(`本当は${JOBS[e.fav].name}がしたいんだけどなぁ…`,`${JOBS[e.fav].name}なら、だれにも負けないのに…`);
  L.push({hard:'働くのって気持ちいい！',lazy:'ふあぁ…。今日もいい日だねぇ',strong:'重い物はまかせて！',glutton:'肉…肉が食べたい…',hunter:'森の獣の足あと、ぜんぶわかるよ',
    singer:'♪ 森の神さま 海の神さま〜。この歌、好き？',clever:'土器の縄目、きれいにつけるコツがあるんだ',brave:'敵が来たら、オレが戦う！'}[e.trait]);
  if(S.mood>=80)L.push('このムラに生まれてよかった！');
  if(S.mood<30)L.push('なんだか元気が出ないな…。祭りでもあればなぁ');
  if(!S.bossDone.nushi)L.push('山のヌシの話、知ってる？ 突進したあと、息切れしてるときが狙い目なんだって');
  if(!S.landmarks.find(l=>l.kind==='bigtree'&&l.found))L.push('森のどこかに、神さまの宿る巨木があるらしいよ');
  if(S.era===1)L.push('となりのムラが、うちの米をねらってるって…');
  return pick(L);
}
const BUB=[['よいしょ','いい天気','♪〜','ふう','腹へった'],['あついね','♪〜','ふう','いい天気'],['栗うまい','♪〜','実りの秋だ','よいしょ'],['寒い…','さむさむ','火にあたりたい','♪〜']];
function randomBubble(){
  const vs=ents.filter(e=>(e.kind==='vil'||e.kind==='child')&&!e.bubble&&dist(e.x,e.y,S.player.x,S.player.y)<9);if(!vs.length)return;
  const e=pick(vs);let t=pick(BUB[season()]);
  if(e.kind==='child')t='たすけて…';
  else if(S.festival>0)t=pick(['ワッショイ！','♪〜','たのしい！']);
  else if(S.raid)t=pick(['敵だ！','こわい…']);
  else if(foodTotal()<villagers().length)t='おなかすいた…';
  else if(e.st==='work')t=pick(['よいしょ','がんばるぞ',e.job===e.fav?'たのしい！':'ふう…']);
  e.bubble={txt:t,t:3};
}
function talkTo(e){
  const p=S.player;e.fx=p.x-e.x;e.fy=p.y-e.y;
  if(e.kind==='child'){e.dead=true;S.lostChild=null;S.mood=Math.min(100,S.mood+15);cntAdd('child');sfx('levelup');
    showTalk('vil','迷子の子ども','ありがとう！ こわかったよぉ…。ムラへ帰るね！<br><span class="small">（ムラの元気 +15）</span>',null,4,e);return;}
  if(e.kind==='elder'){elderTalk();return;}
  S.cnt['know_'+e.name]=1;
  const t=TRAITS[e.trait];
  showTalk('vil',`${e.name}（${t.name}・${JOBS[e.job].name}）`,`「${vilLine(e)}」`,null,4,e);
}
function elderTalk(){
  if(S.tut>=0){if(S.tut===TUT.length-1)S.tutTalked=true;else showTut();return;}
  if(S.questReady&&S.quest){const q=QUESTS.find(q=>q.id===S.quest.id);let g='';
    for(const k in q.gift){S.stock[k]+=q.gift[k];g+=`${RES[k]}${q.gift[k]} `;}
    S.mood=Math.min(100,S.mood+10);S.questsDone.push(q.id);S.quest=null;S.questReady=false;S.questWait=S.day+1;cntAdd('quest');sfx('fanfare');
    showTalk('elder','長老オサ',`よくやってくれた！ おぬしはムラの誇りじゃ。<br>礼じゃ、受け取ってくれ。<b>${g||''}</b> ムラの元気+10`,null,6);clampFood();return;}
  if(S.quest){const q=QUESTS.find(q=>q.id===S.quest.id);showTalk('elder','長老オサ',`${q.t}<br><span class="small">（${questProg()}）</span>`,null,6);return;}
  showTalk('elder','長老オサ',pick(['冬は長い。秋のうちに、栗や干し肉をたくわえるのじゃ','村人と話してみよ。好きな仕事をまかせると、よく働くぞ','光る地面を掘ってみよ。昔の人の宝が眠っておる',
    '祭りはムラの元気のもとじゃ。季節に一度は開くとよい','霧の向こうには、まだ見ぬ場所が広がっておる','ムラの元気がなくなると、人は去ってゆく…'])+'<br><span class="small">（次の頼みは明日じゃ）</span>',null,5);
}
function updateElder(e,dt){
  const h=S.hearth,p=S.player;e.timer-=dt;
  if(dist(e.x,e.y,p.x,p.y)<2.5){e.walk=0;e.fx=p.x-e.x;e.fy=p.y-e.y;return;}
  if(e.timer<=0){e.timer=rnd(3,6);e.tx=h.x+0.5+rnd(-2.2,2.2);e.ty=h.y+0.5+rnd(-2.2,2.2);}
  if(e.tx!=null&&walkTo(e,e.tx,e.ty,0.6,dt))e.walk=0;
}
function updateChild(e,dt){e.timer=(e.timer||0)-dt;if(e.timer<=0){e.timer=rnd(1,3);e.tx=e.x+rnd(-1,1);e.ty=e.y+rnd(-1,1);}
  if(!blocked(e.tx,e.ty,'animal'))walkTo(e,e.tx,e.ty,0.5,dt);else e.timer=0;}

// =====================================================================
//  チュートリアル
// =====================================================================
const TUT=[
  {t:'おお、目を覚ましたか。わしはこのムラの長老、オサじゃ。<br>まずは歩いてみい。<b>WASD</b> か <b>矢印キー</b>じゃ。',c:()=>S.tutPos&&dist(S.player.x,S.player.y,S.tutPos.x,S.tutPos.y)>3},
  {t:'よし。ムラには木が要る。木の前に立って <b>Space</b>（または木をクリック）で切るのじゃ。<b>木を3つ</b>集めてみい。',c:()=>td('got_wood')>=3,g:()=>nearestObj(o=>o.t==='tree'||o.t==='pine'||o.t==='chest')},
  {t:'次は食べ物じゃ。茂みや栗の木から<b>木の実</b>がとれる。砂浜の<b>貝</b>や水辺の<b>魚</b>でもよい。<b>食べ物を3つ</b>集めてみい。',c:()=>td('got_food')>=3,g:()=>nearestObj(o=>o.t==='bush'&&o.hp>0)},
  {t:'集めた物は、ムラの真ん中の<b>炉</b>に近づくと蓄えに入るぞ。戻ってくるのじゃ。',c:()=>td('deposit')>=1,g:()=>({x:S.hearth.x+0.5,y:S.hearth.y+0.5})},
  {t:'腕だめしじゃ。<b>ウサギかシカを狩って</b>みい。近づいて Space で槍を突け。逃げ足が速いから回りこむのがコツじゃ。<br>（近くにウサギを放っておいたぞ）',c:()=>td('hunt')>=1,
    s:()=>{for(let n=0;n<2;n++){const a=rnd(0,6.28);const x=S.player.x+Math.cos(a)*5,y=S.player.y+Math.sin(a)*5;if(!blocked(x,y,'animal'))ents.push({kind:'rabbit',x,y,hp:1,maxhp:1,st:'wander',walk:0,fx:1,fy:0});}},
    g:()=>{let b=null,bd=1e9;for(const e of ents)if(e.kind==='rabbit'||e.kind==='deer'){const d=dist(e.x,e.y,S.player.x,S.player.y);if(d<bd){bd=d;b=e;}}return b?{x:b.x,y:b.y}:null;}},
  {t:'見事じゃ！ 持ち帰ったら、<b>B</b> を押して<b>竪穴住居</b>を建てるのじゃ。家が増えれば仲間も増える。<br>（木を少し分けてやろう。毛皮も要るぞ）',c:()=>td('build_house')>=1,
    s:()=>{S.stock.wood=Math.max(S.stock.wood,20);S.stock.hide=Math.max(S.stock.hide,3);},g:()=>({x:S.hearth.x+0.5,y:S.hearth.y+0.5})},
  {t:'よい家じゃ。<b>V</b> を押すと村人の仕事を決められる。村人に話しかけると、好きな仕事を教えてくれるぞ。好きな仕事はよくはかどる。',c:()=>td('openJobs')>=1},
  {t:'最後に、<b>わしに話しかけて</b>くれ（近くで Space）。頼みごとがあるのじゃ。<br><span class="small">困ったら H で遊び方を見られる。M で音楽を切りかえ。</span>',c:()=>S.tutTalked,g:()=>{const e=ents.find(e=>e.kind==='elder');return e?{x:e.x,y:e.y}:null;}},
];
function td(k){return (S.cnt[k]||0)-(S.tutBase[k]||0);}
function nearestObj(test){const p=S.player;let b=null,bd=1e9;for(let k=0;k<N*N;k++){const o=S.objs[k];if(!o||!S.seen[k]||!test(o))continue;const x=k%N+0.5,y=Math.floor(k/N)+0.5,d=dist(x,y,p.x,p.y);if(d<bd){bd=d;b={x,y};}}return b;}
function tutStart(){S.tut=0;S.tutBase={...S.cnt};S.tutPos={x:S.player.x,y:S.player.y};showTut();}
function showTut(){if(S.tut<0)return;showTalk('elder',`長老オサ　（${S.tut+1}/${TUT.length}）`,TUT[S.tut].t,[['スキップ',()=>{if(confirm('チュートリアルを終わりますか？'))tutEnd(true);}]]);talkNext=null;}
function tutTarget(){if(!S||S.tut<0||mode==='title')return null;const s=TUT[S.tut];return s.g?s.g():null;}
let tutCD=0;
function tutCheck(){
  if(S.tut<0)return;
  if(TUT[S.tut].c()){
    S.tut++;sfx('levelup');
    if(S.tut>=TUT.length){tutEnd(false);return;}
    S.tutBase={...S.cnt};S.tutPos={x:S.player.x,y:S.player.y};
    if(TUT[S.tut].s)TUT[S.tut].s();
    showTut();}
}
function tutEnd(skipped){S.tut=-1;hideTalk();
  if(!skipped)showTalk('elder','長老オサ','これで一人前じゃ！ さて頼みというのは…。<br>このムラを大きくしてほしい。そして、いつか<b>海の向こうの新しい暮らし</b>を迎えるのじゃ。<br><span class="small">右上の目標と、長老の頼みを目指そう。</span>',null,8);
  S.questWait=S.day;questTick();save();}

// =====================================================================
//  長老の頼み（クエスト）
// =====================================================================
const QUESTS=[
  {id:'hunt3',t:'獣を3頭狩ってきておくれ。肉と毛皮は皆の宝じゃ',k:'hunt',n:3,gift:{hide:3,obsidian:1}},
  {id:'fish',t:'魚を10匹とってきておくれ',k:'got_fish',n:10,gift:{pottery:2}},
  {id:'house',t:'家が足りん。竪穴住居をもう1軒建ててくれ',k:'build_house',n:1,gift:{wood:10,hide:2}},
  {id:'dig',t:'光る地面を3か所掘ってみい。昔の人の宝が眠っておる',k:'dig',n:3,gift:{dogu:1}},
  {id:'bigtree',t:'森のどこかに、神の宿る巨木があるという。見つけてきておくれ',k:'found_bigtree',n:1,once:1,gift:{obsidian:3}},
  {id:'spring',t:'どこかに傷をいやす泉があるそうじゃ。探してみい',k:'found_spring',n:1,once:1,gift:{hide:3}},
  {id:'cave',t:'洞窟の一番奥まで探検してきておくれ。松明を持っていくとよい',k:'cave',n:1,gift:{jade:1,hide:2}},
  {id:'pot5',t:'土器を5つ焼いてくれんか。土器があれば食べ物を多くたくわえられる',k:'pottery',n:5,gift:{jade:1}},
  {id:'fest',t:'みなが疲れておる。祭りを開いてやってくれ（炉か環状列石で Space）',k:'festival',n:1,gift:{nuts:10}},
  {id:'nushi',t:'山のヌシが暴れておる。たおしてくれ！ 突進のあと、息切れしたところを狙うのじゃ',k:'boss_nushi',n:1,once:1,gift:{obsidian:5,jade:1}},
  {id:'akame',t:'赤目の大熊…あれは恐ろしい。だが今のおぬしなら…。腕を振り上げたら、すぐ離れるのじゃ',k:'boss_akame',n:1,once:1,gift:{jade:3},req:()=>S.bossDone.nushi},
  {id:'rice',t:'米を30収穫するのじゃ',k:'rice',n:30,era:1,gift:{bronze:2}},
  {id:'raid',t:'襲ってくる者どもを追い払え',k:'raid',n:1,era:1,gift:{bronze:2}},
  {id:'kura',t:'高床倉庫を建てて、米をネズミから守るのじゃ',k:'build_kura',n:1,era:1,once:1,gift:{bronze:1}},
];
function qval(k){return k==='rice'?S.riceTotal:k==='raid'?S.raidsWon:(S.cnt[k]||0);}
function questTick(){
  if(S.tut>=0||S.quest||S.day<S.questWait)return;
  const ok=QUESTS.filter(q=>(q.era||0)<=S.era&&!(q.once&&S.questsDone.includes(q.id))&&(!q.req||q.req())&&!(q.k.startsWith('found_')&&qval(q.k)>0)&&!(q.k.startsWith('boss_')&&S.bossDone[q.k.slice(5)]));
  const fresh=ok.filter(q=>!S.questsDone.includes(q.id));const q=pick(fresh.length?fresh:ok);if(!q)return;
  S.quest={id:q.id,base:qval(q.k)};S.questReady=false;
  msg(`長老の頼み：${q.t}`);
}
function questProg(){const q=QUESTS.find(q=>q.id===S.quest.id);return `${Math.min(q.n,qval(q.k)-S.quest.base)}/${q.n}`;}
function questCheck(){if(!S.quest||S.questReady)return;const q=QUESTS.find(q=>q.id===S.quest.id);
  if(qval(q.k)-S.quest.base>=q.n){S.questReady=true;msg('長老の頼みを果たした！ 長老に報告しよう');sfx('event');}}
function questHTML(){
  questCheck();
  if(S.tut>=0)return`<div class="g" style="margin-top:6px;color:var(--gold)">チュートリアル中 ${S.tut+1}/${TUT.length}</div>`;
  if(!S.quest)return'';const q=QUESTS.find(q=>q.id===S.quest.id);
  return `<h3 style="margin-top:8px">長老の頼み</h3><div class="g ${S.questReady?'ok':''}">${q.t.split('。')[0]}<br>${S.questReady?'✔ 長老に報告しよう':questProg()}</div>`;
}

// =====================================================================
//  祭り・ムラの格
// =====================================================================
function askFestival(){
  if(S.festival>0){pfloat('祭りの最中だ！','#ffd070');return;}
  const si=Math.floor((S.day-1)/DPS);
  if(S.festSeason===si){pfloat('祭りは季節に一度だけ','#ddd');return;}
  if(foodTotal()<15){pfloat('祭りには食料15が要る','#ff9a7a');return;}
  showTalk('elder','長老オサ',`祭りを開くかの？ <b>食料15</b>を皆でいただき、夜まで踊るのじゃ。<br>ムラの元気が大きく上がるぞ。${count('circle')?'（環状列石があるので、さらに上がる）':''}`,
    [['祭りを開く！',()=>{startFestival();hideTalk();}],['やめておく',hideTalk]]);
}
function startFestival(){
  let need=15;for(const k of FOODS){const d=Math.min(need,S.stock[k]);S.stock[k]-=d;need-=d;}
  S.festival=25;S.festSeason=Math.floor((S.day-1)/DPS);S.mood=Math.min(100,S.mood+25+(count('circle')?10:0));cntAdd('festival');
  msg('祭りがはじまった！ 太鼓の音がひびく！');sfx('fanfare');
}
function checkRank(){
  const pop=villagers().length;let r=0;RANKS.forEach((R,i)=>{if(pop>=R.p)r=i;});
  if(r<=S.rank)return;
  S.rank=r;S.mood=Math.min(100,S.mood+10);sfx('fanfare');
  msg(`ムラが「${RANKS[r].n}」になった！ 広場が広がった`);
  const h=S.hearth,rad=2+r;
  for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){if(dx*dx+dy*dy>rad*rad+1)continue;const k=idx(h.x+dx,h.y+dy);if(S.tiles[k]===T.GRASS&&!S.objs[k])S.tiles[k]=T.DIRT;}
  for(let n=0;n<4;n++){const a=n/4*6.28+0.4+r*0.3;const i=Math.round(h.x+Math.cos(a)*(rad+1)),j=Math.round(h.y+Math.sin(a)*(rad+1));const k=idx(i,j);
    if((S.tiles[k]===T.GRASS||S.tiles[k]===T.DIRT)&&!S.objs[k])S.objs[k]={t:'pole',v:(n+r)%2};}
}

// =====================================================================
//  ランダムイベント
// =====================================================================
function spawnNear(kind,n,minD,maxD){const h=S.hearth;let made=0;
  for(let t=0;t<200&&made<n;t++){const a=rnd(0,6.28),d=rnd(minD,maxD);const x=h.x+0.5+Math.cos(a)*d,y=h.y+0.5+Math.sin(a)*d;
    if(!inMap(Math.floor(x),Math.floor(y))||blocked(x,y,'animal'))continue;
    const A=ANIM[kind];ents.push({kind,x,y,hp:A?A.hp:0,maxhp:A?A.hp:0,st:'wander',walk:0,fx:1,fy:0,timer:0});made++;}return made;}
const EVENTS=[
  {id:'harvest',w:3,c:se=>se===2,f:()=>{for(const o of S.objs){if(!o)continue;if(o.t==='bush')o.hp=5;if(o.t==='chest')o.nut=6;}eventMsg('大豊作！','今年の秋は実りが多い。栗も木の実も、いつもの倍とれるぞ！');}},
  {id:'flood',w:2,c:se=>se===1,f:()=>{let hit=0;for(const k in S.paddy){const i=k%N,j=Math.floor(k/N);if(adjWater(i,j)&&S.paddy[k]>0){S.paddy[k]=0;hit++;}}
    S.stock.fish+=8;clampFood();eventMsg('長雨','何日も雨が続き、川があふれた。'+(hit?`水田が${hit}枚流されてしまった…`:'')+'川から魚がたくさん流れてきた。(魚+8)');}},
  {id:'quake',w:1,c:()=>true,f:()=>{const lost=Math.floor(S.stock.pottery*0.3);S.stock.pottery-=lost;shake=12;S.mood=Math.max(0,S.mood-5);sfx('roar');
    eventMsg('地震！','ゴゴゴゴ…！ 大地がゆれた。'+(lost?`土器が${lost}個割れてしまった…`:'さいわい被害は少なかった。'));}},
  {id:'cold',w:2,c:se=>se===3,f:()=>{S.sick=2;eventMsg('風邪がはやる','寒さで風邪がはやっている。2日ほど、皆の仕事がにぶりそうだ…');}},
  {id:'stranger',w:3,c:()=>true,f:()=>{const tr=pick(Object.keys(TRAITS));const room=villagers().length<houseCap();
    showModal(`<h1 style="font-size:24px">旅の者</h1><p>ぼろぼろの毛皮をまとった者がムラに来た。<br>「遠いムラから来た。ここに住まわせてくれないか」</p><p class="small">特徴：${TRAITS[tr].name}（${TRAITS[tr].d}）${room?'':'<br>※住む家に空きがない'}</p>
      <button id="evA" ${room?'':'disabled'}>受け入れる</button><button id="evB">ことわる</button>`);
    $('evA').onclick=()=>{const v=addVillager('gather',null,null,{trait:tr});msg(`${v.name}がムラの仲間になった！`);S.mood=Math.min(100,S.mood+5);closeModal();};
    $('evB').onclick=()=>{msg('旅の者は、さびしそうに去っていった。');closeModal();};}},
  {id:'merchant',w:2,c:()=>true,f:()=>{
    const all=[[{hide:4},{obsidian:3}],[{pottery:3},{jade:1}],[{jade:1},{bronze:3}],[{meat:10},{hide:4}],[{shell:10},{pottery:2}],[{wood:15},{obsidian:2}],[{jade:2},{dogu:1}]];
    const offers=all.sort(()=>Math.random()-0.5).slice(0,3);
    const f=o=>Object.entries(o).map(([k,v])=>`${RES[k]}${v}`).join(' ');
    showModal(`<h1 style="font-size:24px">${S.era?'渡来の商人':'海の向こうの舟'}</h1><p>見なれぬ舟が浜に着いた。<br>「品物を取りかえないか？」</p><div id="trd"></div><button id="evB">さようなら</button>`);
    offers.forEach(([give_,get])=>{const b=document.createElement('button');b.innerHTML=`${f(give_)} → ${f(get)}`;b.disabled=!canAfford(give_);
      b.onclick=()=>{if(!canAfford(give_))return;pay(give_);for(const k in get)S.stock[k]+=get[k];sfx('build');msg(`交換した：${f(get)}`);b.disabled=true;updateHUD();};$('trd').appendChild(b);});
    $('evB').onclick=closeModal;}},
  {id:'whale',w:2,c:()=>true,f:()=>{const s=findSpot((i,j)=>tileAt(i,j)===T.SAND&&!objAt(i,j)&&adjWater(i,j));if(!s)return;
    S.objs[idx(s.i,s.j)]={t:'whale',hp:5};revealAround(s.i,s.j,2);eventMsg('鯨だ！','浜に鯨が打ち上げられた！ 大量の肉が手に入るぞ。（ミニマップの白い点）');}},
  {id:'deer',w:2,c:se=>se!==3,f:()=>{spawnNear('deer',5,9,13);eventMsg('シカの群れ','ムラの近くにシカの群れがやってきた。狩りのチャンスだ！');}},
  {id:'wolves',w:2,c:se=>se>=2,f:()=>{spawnNear('wolf',3,11,14);eventMsg('遠吠え','アオーン…。オオカミの群れがムラの近くをうろついている。気をつけろ！');}},
  {id:'star',w:2,c:()=>true,f:()=>{S.mood=Math.min(100,S.mood+10);eventMsg('流れ星','夜空を大きな流れ星がよこぎった。皆で願いごとをした。(元気+10)');}},
  {id:'lost',w:2,c:()=>!S.lostChild,f:()=>{if(spawnNear('child',1,11,15)){S.lostChild={day:S.day};eventMsg('迷子！','子どもが森で迷子になってしまった！ 探しに行こう。（ミニマップの黄色い点）');}}},
];
function eventMsg(title,text){sfx('event');showTalk('elder',`できごと：${title}`,text,null,8);msg(`【${title}】`);}
function randomEvent(){
  if(mode!=='play'||!S)return;
  if(S.lostChild&&S.day-S.lostChild.day>=2){ents.forEach(e=>{if(e.kind==='child')e.dead=true;});S.lostChild=null;S.mood=Math.max(0,S.mood-10);msg('迷子は自分で帰ってきたが、皆をとても心配させた…(元気-10)');}
  const se=season();const ok=EVENTS.filter(e=>e.c(se));let tot=ok.reduce((s,e)=>s+e.w,0),r=Math.random()*tot;
  for(const e of ok){r-=e.w;if(r<=0){e.f();break;}}
}

// =====================================================================
//  ヌシ（ボス）
// =====================================================================
function updateBoss(e,dt){
  const a=ANIM[e.kind],p=S.player,d=dist(e.x,e.y,p.x,p.y)||0.01;
  e.timer-=dt;e.atk=(e.atk||0)-dt;
  if(e.st==='sleep'){e.walk=0;if(d<4||e.awake){e.st='idle';e.awake=true;e.timer=1;shake=5;sfx('roar');msg(`${a.name}が目を覚ました！`);}return;}
  if(d>13||p.hp<=0){ // 見失う → 巣へ帰って眠る
    if(walkTo(e,e.home.x,e.home.y,a.walk,dt)){e.st='sleep';e.awake=false;e.hp=e.maxhp;}return;}
  const hitP=(dmg,kb)=>{if(d<(e.kind==='akame'?2.0:1.2)&&e.atk<=0){hurtPlayer(dmg);e.atk=0.8;moveEnt(p,(p.x-e.x)/d*kb,(p.y-e.y)/d*kb,'player');}};
  if(e.kind==='nushi'){
    switch(e.st){
      case'idle':e.fx=p.x-e.x;e.fy=p.y-e.y;moveEnt(e,(p.x-e.x)/d*a.walk*dt,(p.y-e.y)/d*a.walk*dt,'raider',0.4);e.walk+=dt;
        if(e.timer<=0){e.st='tele';e.timer=0.9;}break;
      case'tele':e.walk=0;e.fx=p.x-e.x;e.fy=p.y-e.y;if(e.timer<=0){e.st='charge';e.cx=(p.x-e.x)/d;e.cy=(p.y-e.y)/d;e.timer=1.2;sfx('roar');}break;
      case'charge':{const nx=e.x+e.cx*a.charge*dt,ny=e.y+e.cy*a.charge*dt;const k=idx(clamp(Math.floor(nx),0,N-1),clamp(Math.floor(ny),0,N-1)),o=S.objs[k];
        if(o&&(o.t==='tree'||o.t==='pine'||o.t==='chest')){S.objs[k]={t:'stump',grow:0,was:o.t,v:o.v};shake=6;sfx('chop');}
        if(blocked(nx,ny,'raider')||(o&&(o.t==='rock'||BLD[o.t]))){e.st='tired';e.timer=2.6;shake=6;burst(e.x,e.y,'#ccc');break;}
        e.x=nx;e.y=ny;e.walk+=dt*2;hitP(a.dmg,1.4);if(e.timer<=0){e.st='tired';e.timer=2.2;}break;}
      case'tired':e.walk=0;if(e.timer<=0){e.st='idle';e.timer=rnd(1.2,2.2);}break;
    }
  }else{ // 赤目の大熊
    switch(e.st){
      case'idle':e.fx=p.x-e.x;e.fy=p.y-e.y;if(d>1.4){moveEnt(e,(p.x-e.x)/d*a.charge*dt,(p.y-e.y)/d*a.charge*dt,'raider',0.4);e.walk+=dt;}else e.walk=0;
        if(d<2.2&&e.timer<=0){e.st='tele';e.timer=0.75;}break;
      case'tele':e.walk=0;if(e.timer<=0){shake=7;sfx('roar');burst(e.x,e.y,'#a86');hitP(a.dmg,1.8);e.st='tired';e.timer=1.5;}break;
      case'tired':e.walk=0;if(e.timer<=0){e.st='idle';e.timer=rnd(0.6,1.4);}break;
    }
  }
}

// =====================================================================
//  音（効果音・BGM）
// =====================================================================
let AC=null,master=null,musicOn=true,nextNote=0,noteIdx=0,melPos=4;
function audioInit(){if(AC)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=0.45;master.connect(AC.destination);}catch(e){AC=null;}}
['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{audioInit();if(AC&&AC.state==='suspended')AC.resume();}));
function tone(f,dur,type='square',vol=0.12,slide=0,when=0){if(!AC)return;const t=AC.currentTime+when;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+dur);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+0.05);}
let NB=null;
function noise(dur,vol=0.2,freq=1000,when=0,type='lowpass'){if(!AC)return;if(!NB){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const t=AC.currentTime+when,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=NB;f.type=type;f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+0.05);}
const SFX={
  chop:()=>{noise(0.08,0.35,900);tone(150,0.08,'square',0.06,-60);},swing:()=>noise(0.06,0.05,3000,0,'highpass'),
  hit:()=>{tone(240,0.1,'square',0.1,-160);noise(0.06,0.2,1500);},pick:()=>{tone(880,0.05,'sine',0.08);tone(1320,0.07,'sine',0.06,0,0.05);},
  build:()=>{tone(392,0.1,'triangle',0.12);tone(523,0.16,'triangle',0.12,0,0.09);},hurt:()=>tone(170,0.25,'sawtooth',0.12,-100),
  kill:()=>{tone(330,0.1,'square',0.08);tone(220,0.2,'square',0.08,0,0.08);},levelup:()=>[523,659,784,1047].forEach((f,i)=>tone(f,0.14,'triangle',0.1,0,i*0.08)),
  fanfare:()=>[392,523,659,784,659,784,1047].forEach((f,i)=>tone(f,0.22,'square',0.06,0,i*0.12)),dig:()=>{noise(0.12,0.3,500);tone(700,0.12,'sine',0.07,400,0.1);},
  arrow:()=>noise(0.15,0.12,2500,0,'bandpass'),heal:()=>[660,880,1100].forEach((f,i)=>tone(f,0.12,'sine',0.08,0,i*0.07)),
  roar:()=>{tone(95,0.6,'sawtooth',0.16,-45);noise(0.5,0.18,300);},event:()=>[440,554,659].forEach((f,i)=>tone(f,0.2,'triangle',0.09,0,i*0.12)),
  talk:()=>tone(600+Math.random()*200,0.04,'square',0.04),
};
function sfx(n){if(!AC)return;try{SFX[n]&&SFX[n]();}catch(e){}}
const SCALE_YO=[293.7,329.6,392,440,493.9,587.3,659.3,784,880];
function music(){
  if(!AC||!musicOn||!S||mode==='title')return;
  const now=AC.currentTime;if(nextNote<now)nextNote=now+0.05;
  const fest=S.festival>0,night=isNight(),se=season();
  const beat=fest?0.24:se===3?0.6:0.48;
  while(nextNote<now+0.3){
    const b=noteIdx%8;
    if(fest){tone(b%2?110:70,0.18,'sine',0.22,-30,nextNote-now);if(b%2)noise(0.05,0.06,6000,nextNote-now,'highpass');}
    else if(!night&&b%4===0)tone(75,0.25,'sine',0.13,-20,nextNote-now);
    if(Math.random()<(night?0.3:fest?0.85:0.62)){melPos=clamp(melPos+pick([-2,-1,-1,0,1,1,2]),0,SCALE_YO.length-1);
      const f=SCALE_YO[melPos]*(night?0.5:1);tone(f,beat*(Math.random()<0.3?1.8:0.9),'triangle',night?0.035:0.05,0,nextNote-now);}
    nextNote+=beat;noteIdx++;}
}
setInterval(music,100);

// ---------- title background ----------
let last=performance.now();
function loop(now){
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(S){update(dt);render();}
  else{time+=dt;}
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
