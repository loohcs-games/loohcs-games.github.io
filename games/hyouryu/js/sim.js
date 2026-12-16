/* 進みの仕組み。描画も時計も知らない。単位は光年、座標は銀河座標、太陽が原点 */
(function(){'use strict';
const R_MAP=1600,STEP=100,CELL=200,P_PLANET=.17,P_SIGHT=.42,YEARS=1000;
const V={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
function hash(...n){let h=2166136261;for(const x of n){h=Math.imul(h^(x|0),16777619);h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15}return h>>>0}
function rng(s){s=(s>>>0)||1;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const EQ=[[-0.0548755604,-0.8734370902,-0.4838350155],[0.4941094279,-0.4448296300,0.7469822445],[-0.8676661490,-0.1980763734,0.4559837762]];
function galactic(raDeg,deDeg){const a=raDeg*Math.PI/180,d=deDeg*Math.PI/180,v=[Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)];return EQ.map(r=>V.dot(r,v))}

/* 升の中身。種が同じなら、いつ通っても同じ */
function cellAt(seed,c){
  const center=c.map(i=>(i+.5)*CELL);
  if(V.len(center)<R_MAP+CELL)return null;          // 境のすぐ外には、何も置かない
  const r=rng(hash(seed,c[0],c[1],c[2],77)),x=r();
  const pos=c.map(i=>(i+.15+.7*r())*CELL),pick=r(),s2=(r()*1e9)|0;
  if(x<P_PLANET)return{type:'planet',pos,pick,seed:s2,key:c.join()};
  if(x<P_PLANET+P_SIGHT)return{type:'sight',pos,pick,seed:s2,key:c.join()};
  return null;
}
/* 線分が通る升を、通る順に */
function cellsOn(a,b){const out=[];let last='';const n=64;for(let i=0;i<=n;i++){const p=V.mix(a,b,i/n),c=p.map(x=>Math.floor(x/CELL)),k=c.join();if(k!==last){last=k;out.push({c,f:i/n})}}return out}

function create(seed){return{seed,pos:[0,0,0],years:0,dist:0,warps:0,jumps:0,trail:[[0,0,0]],warpAt:[],phase:'drift',found:null,met:{},metOrder:[],seen:{},visited:{sol:1},passed:[],outAt:null,landed:null,
  betelAt:5000+Math.floor(rng(hash(seed,9))()*95000)}}
const isOut=s=>V.len(s.pos)>R_MAP;

function planetKind(s,cell){if(s.met[cell.key]!=null)return s.met[cell.key];
  let left=PLANETS.map((_,i)=>i).filter(i=>!s.metOrder.includes(i));if(!left.length)left=PLANETS.map((_,i)=>i);
  const k=left[Math.min(left.length-1,Math.floor(cell.pick*left.length))];s.met[cell.key]=k;s.metOrder.push(k);return k}
function sightKind(s,cell){if(s.seen[cell.key]!=null)return s.seen[cell.key];
  const recent=Object.values(s.seen).slice(-5);let left=SIGHTS.map((_,i)=>i).filter(i=>!recent.includes(i));
  const k=left[Math.floor(cell.pick*left.length)%left.length];s.seen[cell.key]=k;return k}

/* 千年。dir へ 100光年。星に出会ったら、そこで止まる。戻り値に起きたことを入れる */
function drift(s,dir){
  if(s.phase!=='drift')return null;
  dir=V.norm(dir);const from=s.pos.slice(),to=V.add(from,dir,STEP),wasOut=isOut(s);
  const here=from.map(x=>Math.floor(x/CELL)).join();
  let f=1,found=null,sight=null;
  for(const q of cellsOn(from,to)){const cell=cellAt(s.seed,q.c);if(!cell)continue;
    if(q.f===0&&(here===s.lastCell))continue;       // いまいる升の物には、もう出会っている
    if(cell.type==='planet'){found=cell;f=Math.max(.08,Math.min(1,q.f+.12));break}
    if(!sight)sight=cell}
  const pos=V.add(from,dir,STEP*f),yrs=Math.round(YEARS*f);
  // 途中で近くを通った系（地図の中）
  let near=null;for(const y of SYS){if(!y.pos)continue;const t=Math.max(0,Math.min(1,V.dot(V.sub(y.pos,from),dir)/(STEP*f))),d=V.len(V.sub(y.pos,V.add(from,dir,STEP*f*t)));
    if(d<18&&V.len(V.sub(y.pos,from))>6&&(!near||d<near.d))near={sys:y,d}}
  s.pos=pos;s.years+=yrs;s.dist+=STEP*f;s.jumps++;s.trail.push(pos.slice());s.lastCell=pos.map(x=>Math.floor(x/CELL)).join();
  const out=isOut(s);if(out&&!wasOut&&s.outAt==null)s.outAt=s.years;
  const ev={from,to:pos,years:yrs,f,crossedOut:out&&!wasOut,crossedIn:!out&&wasOut,near,planet:null,sight:null};
  if(found){s.found={kind:planetKind(s,found),key:found.key,seed:found.seed,pos:found.pos};s.phase='meet';ev.planet=s.found}
  else if(sight)ev.sight={kind:sightKind(s,sight),key:sight.key,seed:sight.seed};
  return ev}
function passBy(s){if(s.phase!=='meet')return false;s.passed.push({kind:s.found.kind,pos:s.pos.slice(),key:s.found.key});s.found=null;s.phase='drift';return true}
function land(s){if(s.phase!=='meet')return false;s.landed=s.found;s.phase='landed';return true}
/* ワープ。時計は進まない。地図の中は行き先を選べる。外は選べない */
function warpTo(s,sys,eye){if(s.phase!=='drift'||!sys)return null;const from=s.pos.slice(),was=isOut(s);s.pos=eye.slice();s.warps++;s.warpAt.push(s.trail.length);s.trail.push(s.pos.slice());s.visited[sys.id]=1;s.lastCell='';return{from,to:s.pos,sys,crossedIn:was,crossedOut:false}}
function warpBlind(s){if(s.phase!=='drift'||!isOut(s))return null;const r=rng(hash(s.seed,s.warps,s.jumps,31)),from=s.pos.slice(),o=V.norm(from);
  const z=r()*2-1,a=r()*6.2832,q=Math.sqrt(1-z*z);let d=V.norm(V.add(o,[q*Math.cos(a),q*Math.sin(a),z],.9));
  s.pos=V.add(from,d,400+r()*700);if(V.len(s.pos)<R_MAP+250)s.pos=V.add([0,0,0],V.norm(s.pos),R_MAP+250);
  s.warps++;s.warpAt.push(s.trail.length);s.trail.push(s.pos.slice());s.lastCell='';return{from,to:s.pos,blind:true}}

/* 空のようす。場所だけで決まる。外では 500光年ほどの「地方」ごとに色が変わる */
const PAL=[ // 星雲の色 [主, 副, 影]（線形）
 [[.10,.16,.34],[.30,.12,.26],[.02,.03,.07]],[[.30,.10,.07],[.36,.22,.10],[.05,.02,.02]],[[.05,.22,.24],[.10,.10,.30],[.01,.04,.05]],[[.22,.15,.36],[.08,.18,.36],[.03,.02,.07]],
 [[.34,.24,.13],[.16,.10,.09],[.05,.03,.02]],[[.06,.12,.20],[.16,.22,.26],[.01,.02,.03]],[[.30,.08,.16],[.10,.14,.34],[.04,.01,.03]],[[.12,.22,.15],[.28,.22,.12],[.02,.03,.02]]];
function skyAt(s,pos,sight){
  const d=V.len(pos),o=Math.max(0,Math.min(1,(d-R_MAP)/60));
  if(d<=R_MAP)return{pal:PAL[0],neb:.10,dens:.42,seed:hash(s.seed,1)%997,milky:1,known:1,dark:0,pos};
  const g=pos.map(x=>Math.floor(x/420+.5)),r=rng(hash(s.seed,g[0],g[1],g[2],5));
  const sk={pal:PAL[Math.floor(r()*PAL.length)],neb:.22+.85*Math.pow(r(),1.6),dens:.36+r()*.26,seed:Math.floor(r()*997),milky:.35+.75*r(),known:0,dark:0,pos};
  const id=sight!=null?SIGHTS[sight.kind].id:'';
  if(id==='dark'){sk.dark=.93;sk.neb*=.5}if(id==='nursery'){sk.neb=1.7;sk.dens=.62;sk.pal=PAL[1+(sight.seed%3)*3%7]}if(id==='remnant')sk.neb=.5;
  return sk}
/* 星座ごとの、データから出せる事実 */
window.SIM={R_MAP,STEP,CELL,YEARS,V,hash,rng,galactic,cellAt,cellsOn,create,isOut,drift,passBy,land,warpTo,warpBlind,skyAt};
})();
