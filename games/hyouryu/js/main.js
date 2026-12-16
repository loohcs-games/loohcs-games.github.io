/* 進行、操作、画面の文字、地図 */
(function(){'use strict';
const $=i=>document.getElementById(i),V=SIM.V,Q=new URLSearchParams(location.search),qn=(k,d)=>Q.has(k)&&Q.get(k)!==''&&isFinite(+Q.get(k))?+Q.get(k):d;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,smooth=t=>{t=clamp(t);return t*t*(3-2*t)},ease=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10)},lerp=(a,b,t)=>a+(b-a)*t;
const nf=n=>Math.round(n).toLocaleString('ja-JP'),SPD=Math.max(.05,qn('speed',1)),T_GO=6.6,KEY='sennen-v1';
const DEBUG=['seed','test','out','planet','auto','speed','world','sight','at','years'].some(k=>Q.has(k));
const store={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}},set(o){if(DEBUG)return;try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}};

/* ---- 系の場所。目録に同じ星があれば、その星にぴったり合わせる ---- */
function placeSystems(){const P=REN.ST.pos,n=REN.ST.n;for(const y of SYS){if(y.ly===0){y.pos=[0,0,0];continue}const g=SIM.galactic(y.ra,y.de);y.pos=g.map(x=>x*y.ly);if(y.neb||y.view)continue;
  let best=-1,bd=1;for(let i=0;i<n;i++){const x=P[i*3],yy=P[i*3+1],z=P[i*3+2],l=Math.hypot(x,yy,z);if(l<.1||Math.abs(l-y.ly)>y.ly*.12+.3)continue;const a=1-(x*g[0]+yy*g[1]+z*g[2])/l;if(a<3e-6&&a<bd){bd=a;best=i}}
  if(best>=0){y.star=best;y.pos=[P[best*3],P[best*3+1],P[best*3+2]]}}}
const sysOf=id=>SYS.find(s=>s.id===id);

/* ---- 星座 ---- */
let CON=[];
function prepCon(){const P=REN.ST.pos,at=i=>[P[i*3],P[i*3+1],P[i*3+2]];CON=STARS.con.map(([id,ja,la,ls])=>{const k=id.slice(0,3),ids=[...new Set(ls.flat())];const pts=ids.map(at),c=V.norm(pts.reduce((s,p)=>V.add(s,V.norm(p)),[0,0,0]));
  let bi=ids[0],bm=99,mn=1e9,mx=0;for(const i of ids){const d=V.len(at(i)),m=REN.ST.dat[i*4+3]+5*Math.log10(d/32.6156);if(m<bm){bm=m;bi=i}mn=Math.min(mn,d);mx=Math.max(mx,d)}
  const seg=[];for(const l of ls)for(let i=1;i<l.length;i++)if(l[i]!==l[i-1])seg.push([l[i-1],l[i]]);
  const a0=seg.map(([a,b])=>Math.acos(clamp(V.dot(V.norm(at(a)),V.norm(at(b))),-1,1)));return{id:k,ja,la,ids,seg,a0,c,bright:bi,bm,mn,mx}})}
function conWarp(c,cam){const P=REN.ST.pos;let s=0;c.seg.forEach(([a,b],i)=>{const u=V.norm([P[a*3]-cam[0],P[a*3+1]-cam[1],P[a*3+2]-cam[2]]),v=V.norm([P[b*3]-cam[0],P[b*3+1]-cam[1],P[b*3+2]-cam[2]]);s+=Math.abs(Math.acos(clamp(V.dot(u,v),-1,1))-c.a0[i])});return s/c.a0.reduce((x,y)=>x+y,0)}

/* ---- 状態 ---- */
let S,mode='title',prevMode='',T=0,yaw=0,pit=0,vy=0,vp=0,keys={},a=0,b=1,job=null,mix=0,move=null,wp=null,local=null,old=null,con=qn('con',1)>0,hidden=false,sel=-1,mapSel=0,mapDark=0,fake=0,outObjs=[],sn=null,info=null,infoKey='',world=null,fade=1,fadeTo=0,fadeSp=.4,cam=[0,0,0],queued=false,rec,meetAt=0,qScale=1,ftAcc=0,ftN=0,yrShow=0,lineI=0,starCubeA=0,visitSys=null,mapRot=.6,dead=false,endT=0;
const cu={q:[.86,.28,.38,.18],w:[.05,.07,.02],gap:.012,gv:0,pulse:0};
function basis(){const c=Math.cos(pit),F=[c*Math.cos(yaw),c*Math.sin(yaw),Math.sin(pit)],R=V.norm(V.cross(F,[0,0,1])),U=V.cross(R,F);return{F,R,U}}
function lookAt(d){d=V.norm(d);yaw=Math.atan2(d[1],d[0]);pit=Math.asin(clamp(d[2],-.98,.98))}
const M31=SIM.galactic(10.6847,41.2687),LMC=SIM.galactic(80.894,-69.756),SMC=SIM.galactic(13.187,-72.829);
function objsAt(p){const L=[{dir:M31,size:.036,kind:6,seed:.9,br:.5,w:.1},{dir:LMC,size:.075,kind:7,seed:3.1,br:.8,w:.08},{dir:SMC,size:.036,kind:7,seed:8.4,br:.7,w:.03}];
  const add=(pos,nr,kind,seed,br)=>{const d=V.sub(pos,p),l=V.len(d);if(l>nr*.7&&nr/l>.004)L.push({dir:V.norm(d),size:nr/l,kind,seed,br:br*smooth((l/nr-.7)/.6),w:nr/l+(nr/l>.1?1:0)})};
  for(const y of SYS){if(y.neb)add(y.pos,y.nr,y.neb,y.ly%17,.9);if(y.id==='pleiades')add(y.pos,9,4,2.2,.5)}
  for(const o of outObjs)add(o.pos,o.nr,o.kind,o.seed,1);
  if(S&&S.betelSeen)add(sysOf('betel').pos,Math.min(45,7*Math.sqrt(Math.max(60,S.years-S.betelAt)/1000)),5,4.4,.9);
  return L.sort((x,y)=>y.w-x.w)}

/* ---- 近くの天体 ---- */
function newLocal(sc,o={}){const{F,R,U}=basis(),D=o.D||6,n=V.norm(V.add(V.add(V.mix([0,0,0],U,Math.cos(o.tilt||.36)),F,-Math.sin(o.tilt||.36)),R,o.roll||.12));
  return{sc,n,e1:V.norm(V.cross(n,F)),e2:null,base:V.add(V.add(V.mix([0,0,0],F,D),R,(o.sx==null?.25:o.sx)*D),U,(o.sy==null?.10:o.sy)*D),D,off:[0,0,0],al:0,bodies:[],lights:[],orbits:[...new Set((sc.b||[]).filter(x=>x.k==='pl'&&x.o>0&&!x.noline).map(x=>x.o))],in0:T,away:0,dir:F,F0:F,R0:R,U0:U}}
function tickLocal(L){if(!L)return;L.e2=L.e2||V.cross(L.n,L.e1);const t=T;L.bodies=(L.sc.b||[]).map(x=>{const an=x.ph+(x.p>1?t*6.2832/x.p:0);let p=x.at?V.add(V.add(V.mix([0,0,0],L.R0,x.at[0]),L.U0,x.at[1]),L.F0,x.at[2]):V.add(V.mix([0,0,0],L.e1,Math.cos(an)*x.o),L.e2,Math.sin(an)*x.o);return Object.assign({},x,{p})});
  L.lights=L.bodies.filter(x=>x.k==='star').sort((x,y)=>y.r-x.r).slice(0,2).map((x,i)=>({p:x.p,col:REN.bbCol(x.T).map(c=>c*(x.lum||(i?1.0:2.3)))}));
  if(L.sc.light)L.lights.unshift({p:V.add(V.add(V.mix([0,0,0],L.R0,L.sc.light.at[0]),L.U0,L.sc.light.at[1]),L.F0,L.sc.light.at[2]),col:L.sc.light.col});
  if(L.sc.bh)L.sc.bh.p=L.sc.bh.at?V.add(V.add(V.mix([0,0,0],L.R0,L.sc.bh.at[0]),L.U0,L.sc.bh.at[1]),L.F0,L.sc.bh.at[2]):[0,0,0];
  const q=clamp((T-L.in0)/(L.dur||5)),m=1+(L.far||45)*Math.pow(1-ease(q*.5+.5)*1,2.2)*4*(1-q);let off=V.mix([0,0,0],L.base,m);L.al=smooth((T-L.in0)/1.4);
  if(L.away>0){const s=L.D*.22*(Math.exp(L.away*7)-1);off=V.add(off,L.dir,-s);L.al*=1-smooth((L.away-.62)/.3)}L.off=off}
const pl=(pal,r,x)=>Object.assign({k:'pl',pal,r,o:0,p:1,ph:0},x),st=(T_,r,x)=>Object.assign({k:'star',T:T_,r,o:0,p:1,ph:0},x);
function planetScene(i,seed){const p=PLANETS[i],r=SIM.rng(seed+3),side=r()<.5?-1:1,sc={b:[pl(p.pal,1.75,{ring:p.ring?1:0,seed:(seed%3000)/100,ax:null})]};
  const sunAt=[-side*(7+2*r()),1.2+1.8*r(),1.5+6.5*r()*r()];
  if(p.bh){sc.bh={r:.62,disk:.9,at:[-side*6.2,1.5,9]};sc.light={at:[-side*9,2,3],col:[1.9,1.15,.6]}}
  else if(p.two){sc.b.push(st(4100,.62,{at:sunAt,lum:1.7}),st(9500,.2,{at:[sunAt[0]+side*2.6,sunAt[1]+1.1,sunAt[2]+1],lum:1.1}))}
  else if(p.red)sc.b.push(st(2900,1.5,{at:[sunAt[0],sunAt[1],sunAt[2]],lum:2,boil:.6}));
  else if(p.cl){sc.b.push(st(5200,.10,{at:sunAt,lum:1.5}))}else sc.b.push(st([6200,5200,6000,5600,0,0,7200,0,0,5400][i]||5800,.34,{at:sunAt}));
  return{sc,side}}
function sightScene(k,seed){const r=SIM.rng(seed+5),s=r()<.5?-1:1;switch(SIGHTS[k].id){
  case'bh':return{sc:{bh:{r:.5,disk:1},b:[]},D:9,tilt:.12+.12*r(),sx:.18*s,sy:.14,roll:.25*s};
  case'giant':return{sc:{b:[st(3250,2.3,{boil:1}),st(8800,.1,{o:5.5,p:500,ph:r()*6})]},D:9,sx:.28*s,sy:.14};
  case'binary':return{sc:{b:[st(15000,.82,{o:.66,p:22,ph:0}),st(9200,.62,{o:.84,p:22,ph:Math.PI})],d:{a:2.6,b:6,c:[.55,.6,.85],s:.3}},D:8,sx:.2*s,sy:.14};
  case'rogue':return{sc:{b:[pl('rogue',1.5,{seed:r()*30})],light:{at:[-s*8,4,6],col:[.5,.6,.9]}},D:6.2,sx:.3*s,sy:.16};
  case'gas':return{sc:{b:[pl('gas',1.75,{ring:1,seed:r()*30}),st(5900,.22,{at:[-s*8,2.4,7]}),pl('ice',.10,{at:[-s*3.4,.2,-.6]}),pl('rock',.07,{at:[s*2.2,1.8,2]})]},D:8.2,tilt:.22,sx:.22*s,sy:.14,roll:.45*s};
  case'pulsar':return{sc:{b:[{k:'pulsar',T:30000,r:.1,o:0,p:1,ph:0}]},D:7,sx:.16*s,sy:.14}}return null}
const outerR=sc=>Math.max(1.2,...(sc.b||[]).map(x=>x.o+x.r),sc.d?sc.d.b*.8:0);

/* ---- 文字 ---- */
const on=(id,v)=>$(id).classList.toggle('on',v);let sayT=0;
function say(t,sec=5.5){$('say').textContent=t;on('say',true);sayT=T+sec}
function setInfo(key,kind,name,ps,fs){if(infoKey===key)return;infoKey=key;const e=$('info');if(!key){e.classList.remove('on');return}
  const put=()=>{if(infoKey!==key)return;e.children[0].textContent=kind;e.children[1].textContent=name;const d=e.children[2];d.textContent='';for(const x of ps){const p=document.createElement('p');p.textContent=x;d.append(p)}for(const x of fs||[]){const p=document.createElement('p');p.className='f';p.textContent=x;d.append(p)}e.classList.add('on')};
  if(e.classList.contains('on')){e.classList.remove('on');setTimeout(put,500)}else put()}
const lyTxt=d=>d<.2?'すぐそば':d<20?d.toFixed(1)+'光年':nf(d)+'光年';
function labels(){$('kC').firstElementChild.textContent=con?'星座の線を消す':'星座の線を出す';$('kM').firstElementChild.textContent=SND.muted?'音を出す':'音を消す'}

/* ---- 流れ ---- */
function fresh(seed){S=SIM.create(seed!=null?seed:(Math.random()*1e9)|0);T=0;cam=[0,0,0];mix=0;move=wp=null;old=null;outObjs=[];sn=null;fake=0;mapDark=0;yrShow=0;world=null;endT=0;visitSys='sol';queued=false;REN.setExtra(null);starCubeA=0;info=null;setInfo('');
  lookAt(V.norm(V.add(sysOf('betel').pos.map(x=>x/498),sysOf('rigel').pos.map(x=>x/863),.9)));vy=vp=0;local=newLocal(sysOf('sol').sc,{D:8.6,tilt:.30,sx:.22,sy:.13});local.in0=-9;
  rec=SIM.skyAt(S,cam);a=0;b=1;job=REN.bakeJob(a,rec,objsAt(cam));while(!REN.bakeStep(job,96));job=null;REN.bakeStars(a,cam,{fake:0});SND.reset()}
function toTitle(){fresh(Q.has('seed')?qn('seed',1):null);setHide(false);local=null;yaw=.42;pit=.10;sayT=0;mode='title';for(const i of['hud','meet','how','big','abo','end','say'])on(i,false);on('title',true);fade=1;fadeTo=0;fadeSp=.35}
function begin(){const sd=S.seed,q=cu.q,w=cu.w;fresh(sd);cu.q=q;cu.w=w;fade=1;fadeTo=0;fadeSp=.4;mode='drift';on('title',false);on('how',false);on('hud',true);on('low',true);SND.start();say('太陽系。ここから、離れていく。',6);labels()}
function go(){if(mode==='travel'){if(move&&move.q>.72)queued=true;return}if(mode!=='drift'||wp)return;const{F}=basis();const y0=S.years,ev=SIM.drift(S,F);if(!ev)return;
  mode='travel';on('low',false);visitSys=null;setInfo('');const sg=ev.sight,id=sg?SIGHTS[sg.kind].id:'';rec=SIM.skyAt(S,S.pos,sg);const{R,U}=basis();let ex=null;
  if(id==='globular'){const p=V.add(V.add(V.add(S.pos,F,190),R,(sg.seed%2?1:-1)*38),U,22);ex={kind:'globular',pos:p,size:110,n:9000,seed:sg.seed}}
  if(id==='nursery'){const p=V.add(V.add(S.pos,F,70),U,8);ex={kind:'nursery',pos:p,size:22,n:260,seed:sg.seed};outObjs.push({pos:p,nr:44,kind:1,seed:sg.seed%90/7})}
  if(id==='remnant'){outObjs.push({pos:V.add(V.add(V.add(S.pos,F,90),R,(sg.seed%2?1:-1)*14),U,14),nr:36,kind:5,seed:sg.seed%90/7})}
  if(ev.planet&&PLANETS[ev.planet.kind].cl)ex={kind:'globular',pos:V.add(V.add(V.add(S.pos,F,95),R,-30),U,20),size:95,n:9000,seed:ev.planet.seed};
  if(ex)REN.setExtra(ex);if(ev.planet)REN.prepWorld(ev.planet.kind);
  if(local){old=local;old.dir=F;local=null}
  job=REN.bakeJob(b,rec,objsAt(S.pos));move={ev,t:0,q:0,y0,mixT:-1,dur:T_GO*(ev.planet?1.1:1),said:false,F};SND.setMood(SIM.isOut(S)?1:0,rec.dark);SND.swell(move.dur)}
function arrive(){const ev=move.ev,sg=ev.sight;move=null;old=null;cam=S.pos.slice();mix=0;[a,b]=[b,a];REN.bakeStars(a,cam,{fake,boost:boost()});
  if(ev.planet){queued=false;const p=planetScene(ev.planet.kind,ev.planet.seed);mode='meet';local=newLocal(p.sc,{D:6.6,sx:.30*p.side,sy:.16,tilt:.42,roll:.42*p.side});local.dur=7;local.far=60;sel=-1;meetAt=T+4.2;SND.meet();return}
  mode='drift';on('low',true);
  if(sg){const g=SIGHTS[sg.kind],s=sightScene(sg.kind,sg.seed);if(s){local=newLocal(s.sc,s);local.dur=6}setInfo('g'+sg.key,'地図に無いもの',g.n,[g.t]);visitSys='*';if(g.id==='bh'||g.id==='dark')SND.deep()}
  else if(ev.near){say(`${ev.near.sys.n}のそばを、${lyTxt(ev.near.d)}で通り過ぎた。`)}
  else if(!ev.crossedOut&&S.jumps%2===0||SIM.isOut(S)&&!ev.crossedOut&&S.jumps%2){const L=SIM.isOut(S)?LINES.u:LINES.k;say(L[(lineI++*5+S.seed)%L.length])}
  if(ev.crossedIn)say('地図の中に、もどってきた。');if(queued){queued=false;go()}}
function boost(){const y=sysOf('betel');if(y.star==null)return null;if(sn)return[y.star,sn.b,0];if(S.betelSeen)return[y.star,-30,0];return null}
function snCheck(y){if(S.betelSeen||sn)return;const d=V.len(V.sub(sysOf('betel').pos,cam));if(y>S.betelAt+d&&d<6000){sn={t:0,b:0,d};S.betelSeen=true;say(`ベテルギウスが、爆発した。　光がここに届くまで、${nf(d)}年かかっている。`,8);SND.deep()}}

function openMap(){if(mode!=='drift')return;setHide(false);mode='map';on('big',true);on('hud',false);buildList()}
function closeMap(){mode='drift';on('big',false);on('hud',true)}
let items=[];
function buildList(){const out=SIM.isOut(S),L=$('list');L.textContent='';items=out?[{blind:1,n:'行き先を決めずにワープ',ly:null},{sys:SYS[0],n:'太陽系へもどる',ly:V.len(S.pos)}]:SYS.map(y=>({sys:y,n:y.n,ly:V.len(V.sub(y.pos,S.pos))})).sort((x,y)=>x.sys.ly-y.sys.ly);
  $('bt').textContent=out?'地図は、ここまで':'地図　― 太陽から1,600光年';items.forEach((it,i)=>{const e=document.createElement('button');e.textContent=it.n;const s=document.createElement('i');s.textContent=it.ly==null?'':lyTxt(it.ly);e.append(s);if(it.sys&&S.visited[it.sys.id]&&!out)e.className='been';e.onclick=()=>{e.blur();pick(i)};e.onfocus=()=>{if(mapSel!==i)pick(i)};e.ondblclick=()=>doWarp();L.append(e)});
  mapSel=out?0:Math.min(items.length-1,items.findIndex(x=>!S.visited[x.sys.id])>=0?items.findIndex(x=>!S.visited[x.sys.id]):0);pick(mapSel)}
function pick(i){mapSel=(i+items.length)%items.length;[...$('list').children].forEach((e,k)=>{e.classList.toggle('sel',k===mapSel);if(k===mapSel)e.scrollIntoView({block:'nearest'})});const it=items[mapSel],c=$('card');const ps=it.blind?['数百光年を跳ぶ。どこに出るかは、分からない。時計は進まない。']:SIM.isOut(S)?['ここまで来た距離を、ひと跳びで帰る。']:it.sys.t;
  c.children[0].textContent=it.sys&&!SIM.isOut(S)?it.sys.kind+(it.sys.ly?`　太陽から ${lyTxt(it.sys.ly)}`:''):'';c.children[1].textContent=it.n;c.children[2].textContent='';for(const t of ps){const p=document.createElement('p');p.textContent=t;c.children[2].append(p)}
  $('wGo').disabled=!!(it.sys&&it.sys.id===visitSys)}
function doWarp(){const it=items[mapSel];if(mode!=='map'||!it||it.sys&&it.sys.id===visitSys)return;const{F}=basis();let r;
  if(it.blind)r=SIM.warpBlind(S);else{const y=it.sys;r=SIM.warpTo(S,y,y.view?V.add(V.add(V.add(y.pos,F,-y.view),basis().R,-.20*y.view),basis().U,-.12*y.view):V.add(y.pos,F,-.006))}if(!r)return;
  closeMap();mode='warp';on('low',false);setInfo('');visitSys=null;rec=SIM.skyAt(S,S.pos);REN.setExtra(null);old=local;local=null;job=REN.bakeJob(b,rec,objsAt(S.pos));wp={t:0,g:0,r,ready:false,F};SND.setMood(SIM.isOut(S)?1:0,0);SND.warp(5.2)}
function warpEnd(){const r=wp.r;wp=null;mode='drift';old=null;cam=S.pos.slice();[a,b]=[b,a];mix=0;fake=SIM.isOut(S)?1:0;on('low',true);
  if(r.sys){const y=r.sys;visitSys=y.id;let sc=y.sc,t=y.t,k=y.kind;if(y.id==='betel'&&S.years>S.betelAt){S.betelSeen=true;sc={b:[{k:'pulsar',T:30000,r:.1,o:0,p:1,ph:0}]};t=['ここにあった赤い星は、もう無い。','爆発のあとに、まわる芯だけが残っている。'];k='超新星のあと（この物語の中のこと）'}
    if(sc){const o=outerR(sc);local=newLocal(sc,{D:Math.max(5,o*1.35+2.2,Math.max(0,...(sc.b||[]).map(x=>x.k==='star'?x.r:0))*4.3),tilt:y.id==='bpic'?.07:y.id==='vega'?.9:y.id==='algol'?.06:.34,sx:.2,sy:.12,roll:.16})}
    setInfo('s'+y.id,k+(y.ly?`　太陽から ${lyTxt(y.ly)}`:''),y.n,t)}else say('どこかに、出た。')}
function choose(i){if(mode!=='meet'||T<meetAt)return;if(i===0){SIM.land(S);SND.land(PLANETS[S.landed.kind].id);mode='landing';on('meet',false);on('hud',false);on('say',false);fadeTo=1;fadeSp=.36;old=local;local=null;old.dir=V.norm(old.off);old.sink=1;world={i:S.landed.kind,seed:S.landed.seed,t:0};setInfo('')}
  else{SIM.passBy(S);mode='drift';on('meet',false);on('low',true);on('hud',true);visitSys='*';say(S.passed.length>1?`これで、${S.passed.length}つの星を見送った。`:'星は、うしろへ離れていく。')}}
function startEnd(){mode='end';endT=0;fadeTo=0;fadeSp=.16;old=local=null;const p=PLANETS[world.i],A=$('end').children[0],Z=$('end').children[1];$('end').classList.toggle('sumi',p.id==='hashira');$('end').classList.toggle('semi',p.id==='koori'||p.id==='suna');A.classList.add('o0');Z.classList.add('o0');A.children[1].textContent=nf(S.years)+'年';
  const d=V.len(S.pos),k=S.years/5000;A.children[2].textContent='';for(const x of p.end.concat(['']))A.children[2].append(x,document.createElement('br'));const r=store.get(),L=new Set(r.landed||[]);L.add(p.id);r.landed=[...L];store.set(r);
  Z.children[0].textContent=`${p.n}　太陽から ${nf(d)}光年`+(k>=1.5?`　人が文字を使いはじめてからの、およそ${k<10?k.toFixed(k<3?1:0):nf(k)}倍の時間`:'')+(L.size>1?`　これまでに降りた星 ${L.size}／10`:'');on('end',true)}

/* ---- 立方体 ---- */
function qmul(p,q){return[p[0]*q[0]-p[1]*q[1]-p[2]*q[2]-p[3]*q[3],p[0]*q[1]+p[1]*q[0]+p[2]*q[3]-p[3]*q[2],p[0]*q[2]-p[1]*q[3]+p[2]*q[0]+p[3]*q[1],p[0]*q[3]+p[1]*q[2]-p[2]*q[1]+p[3]*q[0]]}
function qmat(q){const[w,x,y,z]=q;return[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]}
const CP=[0,-.42,6],CSZ=.36;
function cubeHit(x,y){const[px,py]=REN.proj(1),nx=x/innerWidth*2-1,ny=1-y/innerHeight*2;const d=V.norm([nx/px,ny/py,1]),t=V.dot(CP,d),q=V.sub(CP,V.mix([0,0,0],d,t));return V.len(q)<CSZ*1.9?[-q[0]/CSZ,-q[1]/CSZ]:null}
function spin(h){let dx=h?h[0]:Math.random()*2-1,dy=h?h[1]:Math.random()*1.2-.6;if(Math.hypot(dx,dy)<.25){dx=.7;dy=.25}const l=Math.hypot(dx,dy),k=1.9;cu.w[0]+=dy/l*-k;cu.w[1]+=dx/l*k;cu.w[2]+=(Math.random()-.5)*.5;cu.gv+=.55;cu.pulse=Math.min(1,cu.pulse+.8);SND.cube()}
function tickCube(dt){const s=Math.hypot(...cu.w),rest=.085;if(s>1e-6){const k=Math.exp(-dt*.75),ns=Math.min(6,rest+(s-rest)*k);cu.w=cu.w.map(x=>x/s*ns);const h=ns*dt/2,sn_=Math.sin(h)/ns;const dq=[Math.cos(h),cu.w[0]*sn_,cu.w[1]*sn_,cu.w[2]*sn_];let q=qmul(dq,cu.q);const l=Math.hypot(...q);cu.q=q.map(x=>x/l)}
  const tg=.012+(mode==='travel'?.05*Math.sin(clamp(move?move.q:0)*Math.PI):0)+(mode==='warp'?.16*smooth(wp?wp.g*3:0):0);cu.gv+=(-(cu.gap-tg)*9-cu.gv*3.4)*dt;cu.gap=Math.max(.004,cu.gap+cu.gv*dt);cu.pulse*=Math.exp(-dt*.9)}

/* ---- 重ね描き（星座・しるし） ---- */
const ov=$('ov'),ox=ov.getContext('2d'),mn=$('mini').firstElementChild,mx=mn.getContext('2d'),bg=$('bigc'),bx=bg.getContext('2d');let conK=null,conA=0,curCon=null,conHold=0;
function fit(c,w,h){const d=Math.min(devicePixelRatio||1,2),W=Math.round(w*d),H=Math.round(h*d);if(c.width!==W||c.height!==H){c.width=W;c.height=H}return d}
function overlay(dt,B){const w=innerWidth,h=innerHeight,d=fit(ov,w,h);ox.setTransform(d,0,0,d,0,0);ox.clearRect(0,0,w,h);const out=V.len(cam)>SIM.R_MAP,play=['drift','travel','map'].includes(mode);const tg=con&&play&&!out?1-smooth((V.len(cam)-420)/380):0;conA+=(tg-conA)*Math.min(1,dt*1.6);
  const[px,py]=REN.proj(1),P=REN.ST.pos;const pr=(x,y,z)=>{x-=cam[0];y-=cam[1];z-=cam[2];const zz=x*B.F[0]+y*B.F[1]+z*B.F[2],l=Math.hypot(x,y,z);if(zz<l*.06||l<.05)return null;return[(1+(x*B.R[0]+y*B.R[1]+z*B.R[2])/zz*px)*w/2,(1-(x*B.U[0]+y*B.U[1]+z*B.U[2])/zz*py)*h/2,l,zz/l]};
  if(conA>.01){let best=null,bd=.86;if(!conK||V.len(V.sub(conK,cam))>2){conK=cam.slice();for(const c of CON)c.wa=conWarp(c,cam)}ox.lineWidth=1;const[ccx,ccy]=[w/2,h/2];
    for(const c of CON){let n=0,sx=0,sy=0,path=[];for(const[i,j]of c.seg){const p=pr(P[i*3],P[i*3+1],P[i*3+2]),q=pr(P[j*3],P[j*3+1],P[j*3+2]);if(!p||!q)continue;const L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L>w*1.4||L<3)continue;sx+=p[0]+q[0];sy+=p[1]+q[1];n+=2;const g=Math.min(6,L*.3),ux=(q[0]-p[0])/L,uy=(q[1]-p[1])/L;path.push(p[0]+ux*g,p[1]+uy*g,q[0]-ux*g,q[1]-uy*g)}
      if(!n)continue;sx/=n;sy/=n;const wq=c.wa,vis=1-smooth((wq-.38)/.45);if(vis<.02)continue;const hot=c===curCon;ox.strokeStyle=`rgba(150,185,240,${(hot?.55:.22)*conA*vis})`;ox.beginPath();for(let i=0;i<path.length;i+=4){ox.moveTo(path[i],path[i+1]);ox.lineTo(path[i+2],path[i+3])}ox.stroke();
      if(sx>0&&sx<w&&sy>0&&sy<h){ox.fillStyle=`rgba(180,205,245,${(hot?.95:.45)*conA*vis})`;ox.font=`${hot?14:12}px "Hiragino Mincho ProN","Yu Mincho",serif`;ox.textAlign='center';ox.fillText(c.ja,sx,sy);const dc=1-Math.hypot(sx-ccx,(sy-ccy)*1.2)/Math.min(w,h)*.5;if(dc>bd-.28&&dc>(best?best.dc:.55))best={c,dc}}}
    conHold+=dt;if(best&&best.c!==curCon&&conHold>.8){curCon=best.c;conHold=0}if(!best&&conHold>1.2)curCon=null;
    // 名のある系のしるし
    const used=[];ox.font='11px "Hiragino Sans",sans-serif';ox.textAlign='left';for(const y of SYS){const p=pr(...y.pos);if(!p||p[2]<(y.view?y.view*1.3:.3)||V.len(cam)>250&&p[2]>420&&y.ly>0||p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue;const al=conA*(p[2]<250?.75:.45);ox.strokeStyle=`rgba(255,214,150,${al})`;ox.beginPath();ox.arc(p[0],p[1],6,0,7);ox.stroke();if(used.some(u=>Math.abs(u[0]-p[0])<130&&Math.abs(u[1]-p[1])<15))continue;used.push(p);ox.fillStyle=`rgba(255,224,176,${al})`;ox.fillText(`${y.id==='betel'&&S.betelSeen&&!sn?'ベテルギウスのあと':y.n.replace(/（.*/,'')}  ${lyTxt(p[2])}`,p[0]+10,p[1]+4)}}
  if(out&&play){const p=pr(0,0,0);if(p&&p[0]>0&&p[0]<w&&p[1]>0&&p[1]<h){ox.strokeStyle='rgba(255,214,150,.5)';ox.beginPath();ox.arc(p[0],p[1],7,0,7);ox.stroke();ox.fillStyle='rgba(255,224,176,.6)';ox.font='11px "Hiragino Sans",sans-serif';ox.textAlign='left';ox.fillText(`太陽の方　${nf(V.len(cam))}光年`,p[0]+12,p[1]+4)}}
  if(mode==='drift'){if(visitSys&&visitSys!=='*'){if(!infoKey){const y=sysOf(visitSys);setInfo('s'+y.id,y.kind+(y.ly?`　太陽から ${lyTxt(y.ly)}`:''),y.n,y.t)}else if(infoKey[0]==='c')setInfo('')}
    else if(visitSys!=='*'){if(con&&!out&&curCon&&(conHold>.35)){const c=curCon,nm=STARS.names[c.bright],dv=conWarp(c,cam);setInfo('c'+c.id+c.ja,'星座',c.ja,[CONLORE[c.id]||`学名 ${c.la}。`],[`いちばん明るい星${STARJA[nm]?'は'+STARJA[nm]:''}まで、地球から${lyTxt(V.len([P[c.bright*3],P[c.bright*3+1],P[c.bright*3+2]]))}。`,`線で結んだ星は、${nf(c.mn)}〜${nf(c.mx)}光年に散らばっている。`].concat(dv>.4?['ここからは、もう地球で見た形ではない。']:dv>.1?['形が、すこしくずれて見える。']:[]))}else if((!curCon||!con||out)&&infoKey)setInfo('')}}}
let bigPts=[];
function drawMap(c,x,w,h,big){const d=fit(c,w,h);x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const D=mapDark,dist=V.len(cam),Rv=Math.max(1750,lerp(1750,dist*1.22,D)),cx=big?w*(w>700?.54:.5):w/2,cy=big?h*(w>700?.5:.3):h/2,rad=(big?Math.min(w>700?w*.30:w*.44,h*(w>700?.44:.25)):w*.47),k=rad/Rv,ca=Math.cos(mapRot),sa=Math.sin(mapRot),ti=.52,ct=Math.cos(ti),st_=Math.sin(ti);
  const pj=p=>{const u=p[0]*ca-p[1]*sa,v=p[0]*sa+p[1]*ca;return[cx+u*k,cy-(v*st_+p[2]*ct)*k]};const R=SIM.R_MAP*k,li=1-.78*D;bigPts=big?[]:bigPts;
  let g=x.createRadialGradient(cx,cy,0,cx,cy,rad);g.addColorStop(0,`rgba(28,48,92,${.42*li})`);g.addColorStop(.93,`rgba(12,24,52,${.40*li})`);g.addColorStop(1,'rgba(0,0,0,0)');if(D>.01&&!big){x.fillStyle=`rgba(0,0,0,${.72*D})`;x.beginPath();x.arc(cx,cy,rad,0,7);x.fill()}
  g=x.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,`rgba(34,58,108,${.5*li})`);g.addColorStop(1,`rgba(14,28,60,${.34*li})`);x.fillStyle=g;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();x.lineWidth=1;x.strokeStyle=`rgba(150,185,240,${.55*li})`;x.stroke();
  for(const r of[500,1000,1600]){x.strokeStyle=`rgba(150,185,240,${(r===1600?.28:.16)*li})`;x.beginPath();x.ellipse(cx,cy,r*k,r*k*st_,0,0,7);x.stroke();if(big&&D<.5){x.fillStyle=`rgba(150,185,240,.5)`;x.font='10px sans-serif';x.textAlign='center';x.fillText(nf(r)+'光年',cx,cy+r*k*st_+12)}}
  const si=li*(D>.5?.4:1);if(D<.98)for(const y of SYS){const p=pj(y.pos),sl=big&&items[mapSel]&&items[mapSel].sys===y,q=pj([y.pos[0],y.pos[1],0]);const al=(1-D);x.strokeStyle=`rgba(150,185,240,${.16*al})`;x.beginPath();x.moveTo(...p);x.lineTo(...q);x.stroke();x.fillStyle=`rgba(255,224,176,${(S.visited[y.id]?1:.72)*al})`;x.beginPath();x.arc(p[0],p[1],big?(sl?4.5:2.6):1.25,0,7);x.fill();if(big){bigPts.push([p[0],p[1],y]);if(sl||y.ly>560||y.ly===0){x.fillStyle=`rgba(225,232,250,${(sl?1:.5)*al})`;x.font=`${sl?14:11}px "Hiragino Sans",sans-serif`;x.textAlign='left';if(sl){x.strokeStyle='rgba(255,255,255,.8)';x.beginPath();x.arc(p[0],p[1],9,0,7);x.stroke()}if(!(y.ly===0&&!sl&&mapSel<14))x.fillText(y.n.replace(/（.*/,''),p[0]+(sl?14:7),p[1]+4)}}}
  if(D>.02){x.fillStyle=`rgba(255,224,176,${.7*D})`;x.beginPath();x.arc(cx,cy,1.6,0,7);x.fill()}
  x.strokeStyle=`rgba(225,235,255,${lerp(.30,.55,D)})`;x.beginPath();S.trail.forEach((p,i)=>{const q=pj(move&&i===S.trail.length-1?cam:p);if(i&&!S.warpAt.includes(i))x.lineTo(...q);else x.moveTo(...q)});x.stroke();
  for(const q of S.passed){const p=pj(q.pos);x.strokeStyle='rgba(160,215,255,.9)';x.beginPath();x.arc(p[0],p[1],big?4:2.5,0,7);x.stroke();if(big){x.fillStyle='rgba(180,220,255,.8)';x.font='11px sans-serif';x.textAlign='left';x.fillText('通り過ぎた星',p[0]+8,p[1]+4)}}
  const me=pj(cam),F=basis().F,e=pj(V.add(cam,F,Rv*.16));x.strokeStyle='rgba(255,255,255,.75)';x.beginPath();x.moveTo(...me);x.lineTo(...e);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(me[0],me[1],big?3.6:2.4,0,7);x.fill();
  if(big){x.font='12px "Hiragino Sans",sans-serif';x.fillStyle='rgba(255,255,255,.9)';x.textAlign='right';x.fillText('いま ここ',me[0]-9,me[1]-7)}
  if(D>.1){x.textAlign='center';x.fillStyle=`rgba(190,205,235,${.62*D})`;x.font=`${big?17:12}px "Hiragino Mincho ProN","Yu Mincho",serif`;x.fillText('未知の領域',cx,big?cy-rad-10:15)}}

/* ---- 毎こま ---- */
function step(dt){T+=dt;tickCube(dt);const kx=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0),ky=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);
  if(['drift','travel'].includes(mode)&&!dragging){vy+=kx*dt*1.5;vp+=ky*dt*1.2}const fr=Math.exp(-dt*(dragging?14:2.4));vy*=fr;vp*=fr;yaw+=vy*dt+(mode==='title'?.006*dt:.0012*dt);pit=clamp(pit+vp*dt,-1.35,1.35);
  fade+=Math.sign(fadeTo-fade)*Math.min(Math.abs(fadeTo-fade),fadeSp*dt);if(sayT&&T>sayT){sayT=0;on('say',false)}
  if(mode!=='map')mapRot+=dt*.012;const tg=V.len(cam)>SIM.R_MAP?1:0;mapDark+=(tg-mapDark)*Math.min(1,dt*.9);
  if(sn){sn.t+=dt;sn.b=sn.t<.8?15*smooth(sn.t/.8):15-18*smooth((sn.t-.8)/7);if(sn.t>8)sn=null}
  if(move){const m=move;m.t+=dt;if(job){if(REN.bakeStep(job,SPD>3?24:3))job=null}if(!job&&m.mixT<0)m.mixT=m.t;m.q=clamp(m.t/m.dur);const e=ease(m.q);cam=V.mix(m.ev.from,m.ev.to,e);yrShow=m.y0+m.ev.years*e;if(m.mixT>=0)mix=smooth((m.t-m.mixT)/Math.max(.8,m.dur-m.mixT-.2));
    const d=V.len(cam);fake=smooth((d-SIM.R_MAP+160)/200)*(1-rec.dark*mix);snCheck(yrShow);if(old)old.away=m.q;
    if(m.ev.crossedOut&&!m.said&&d>SIM.R_MAP){m.said=true;say(LINES.e,7);SND.deep()}
    if(m.q>=1&&!job&&mix>=1){yrShow=S.years;arrive()}}
  if(wp){const w=wp;w.t+=dt;if(job){if(REN.bakeStep(job,SPD>3?24:3)){job=null;REN.bakeStars(b,S.pos,{fake:SIM.isOut(S)?1:0,boost:boost()});w.ready=true;w.t0=w.t}}starCubeA=smooth(w.t/.6);if(old)old.al2=1-smooth(w.t/.8);if(w.ready){w.g=clamp((w.t-w.t0)/5.2)}if(w.g>=1)warpEnd()}
  else{const bhOn=[local,old].some(L=>L&&L.sc.bh&&L.al>.02&&L.away<.6);starCubeA=clamp(starCubeA+(bhOn?dt*2.2:-dt*1.6))}
  tickLocal(local);tickLocal(old);if(old&&old.al2!=null)old.al*=old.al2;
  if(old&&old.sink){old.sinkT=(old.sinkT||0)+dt;const k=1-.82*ease(old.sinkT/3.2);old.off=V.mix([0,0,0],old.base,k);old.al=1}
  if(mode==='meet'&&T>meetAt&&!$('meet').classList.contains('on')&&local){$('meet').children[0].textContent=PLANETS[S.found.kind].far;on('meet',true);mark()}
  if(mode==='landing'&&fade>=1&&(REN.worldReady(world.i)||T>1e9))startEnd();
  if(mode==='end'){world.t+=dt;endT+=dt;if(endT>6)$('end').children[0].classList.remove('o0');if(endT>13)$('end').children[1].classList.remove('o0')}}
function mark(){$('mL').classList.toggle('sel',sel===0);$('mP').classList.toggle('sel',sel===1)}
function wormR(){if(!wp||!wp.ready)return 0;const g=wp.g;return g<.42?.34*smooth(g/.42)+.02*g:.348*Math.pow(90,Math.pow((g-.42)/.58,1.7))}
function cubeState(B){let ld=[-.5,.65,-.35],lc=[.55,.62,.8];const L=local&&local.al>.3?local:old;if(L&&L.lights.length&&L.al>.05){const p=V.sub(V.add(L.off,L.lights[0].p),V.mix([0,0,0],B.F,CP[2]));ld=[V.dot(p,B.R),V.dot(p,B.U),V.dot(p,B.F)];const k=L.al;lc=V.mix(lc,L.lights[0].col.map(x=>Math.min(1.6,x*.5)),k)}
  else if(L&&L.sc.bh&&L.sc.bh.disk){const p=L.off;ld=[V.dot(p,B.R),V.dot(p,B.U),V.dot(p,B.F)-CP[2]];lc=[1.1,.8,.5]}
  const bob=Math.sin(T*.23)*.035;const ws=wp?1-smooth((wp.g-.5)/.3)*.0:1;return{p:[CP[0]+Math.sin(T*.17)*.03,CP[1]+bob,CP[2]],sz:CSZ*ws,rot:qmat(cu.q),gap:cu.gap,pulse:cu.pulse,al:1,ld,lc}}
function draw(dt){const B=basis();if(world&&(mode==='end')){REN.world(world.i,{wt:world.t,seed:world.seed,t:T,fade,ex:1.1,bloom:.22,vig:.55});ov.style.opacity=0;return}
  ov.style.opacity=1;const L=local&&old?(local.al>old.al?local:old):local||old;let snE=0;if(sn)snE=Math.max(0,1-sn.t/3)*Math.min(1,sn.t*2);
  REN.frame({cam,...B,t:T,a,b,mix:wp?0:mix,starAl:1-starCubeA,starCube:starCubeA,worm:wormR(),wormDir:wp?wp.F:B.F,fake:wp?(wp.wasFake??=fake):fake,local:L&&L.al>.002?L:null,cube:cubeState(B),boost:boost(),fade,ex:1.25*(1+snE*.5)});
  overlay(dt,B);if($('hud').classList.contains('on')&&!hidden)drawMap(mn,mx,mn.clientWidth||190,mn.clientHeight||190,false);if(mode==='map')drawMap(bg,bx,innerWidth,innerHeight,true);
  $('yr').textContent=nf(yrShow)+'年';{const o=V.len(cam)<=SIM.R_MAP,d=V.dot(cam,B.F),c=V.dot(cam,cam)-SIM.R_MAP**2;$('ex').textContent=o?`この向きで、地図の外まで ${nf(-d+Math.sqrt(Math.max(0,d*d-c)))}光年`:''}$('ds').textContent=(d=>d<.2?'太陽系':`太陽から ${lyTxt(d)}`+(d>SIM.R_MAP?'　地図の外':''))(V.len(cam))}
let last=0;function loop(n){if(dead)return;requestAnimationFrame(loop);const raw=(n-last)/1000;last=n;if(raw>1||raw<=0)return;const dt=Math.min(.05,raw)*SPD;
  if(document.visibilityState==='visible'){ftAcc+=raw;ftN++;if(ftN>=90){const ms=ftAcc/ftN*1000;if(ms>27&&qScale>.42){qScale=Math.max(.42,qScale*.82);REN.resize(qScale)}ftAcc=ftN=0}}
  try{if(auto)autoPlay();step(dt);draw(dt)}catch(e){dead=true;console.error(e.stack||e);fail('うまく動かなくなりました。ページを読みこみ直してください。')}}
function fail(t){$('err').hidden=false;$('err').textContent=t}

/* ---- 操作 ---- */
let dragging=false,dx0=0,dy0=0,moved=0;const cv=$('c');
cv.addEventListener('pointerdown',e=>{if(mode==='end'&&hidden){setHide(false);return}dx0=e.clientX;dy0=e.clientY;moved=0;dragging=true;cv.setPointerCapture(e.pointerId);cv.classList.add('grab')});
cv.addEventListener('pointermove',e=>{if(!dragging){cv.classList.toggle('cube',!!cubeHit(e.clientX,e.clientY)&&mode!=='end');return}const x=e.clientX-dx0,y=e.clientY-dy0;dx0=e.clientX;dy0=e.clientY;moved+=Math.abs(x)+Math.abs(y);if(moved>4&&['drift','travel','meet'].includes(mode)){const[,py]=REN.proj(1),k=2/py/innerHeight;yaw+=x*k;pit=clamp(pit+y*k,-1.35,1.35);vy=x*k*18;vp=y*k*18}});
const up=e=>{if(!dragging)return;dragging=false;cv.classList.remove('grab');if(e.type==='pointerup'&&moved<=6){const h=cubeHit(e.clientX,e.clientY);if(h&&mode!=='end')spin(h)}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
function setHide(v){hidden=v;$('ui').classList.toggle('hide',v);ov.style.visibility=v?'hidden':''}
function mute(){SND.start();SND.mute(!SND.muted);labels()}
const enter=()=>{if(mode==='title'){mode='how';on('title',false);on('how',true);SND.start()}else if(mode==='how')begin();else if(mode==='about')closeAbout();else if(mode==='map')doWarp();else if(mode==='meet'){if(sel>=0)choose(sel)}else if(mode==='end'){if(endT>13)toTitle()}else go()};
function about(){prevMode=mode;mode='about';on('title',false);on('abo',true)}function closeAbout(){mode='title';on('abo',false);on('title',true)}
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key,ae=document.activeElement;if(ae&&/^(BUTTON|A)$/.test(ae.tagName)){if(k==='Enter'||k===' ')return;if(/^Arrow/.test(k))ae.blur()}if(/^Arrow/.test(k)||k===' '||k==='Enter')e.preventDefault();keys[k]=true;
  if(k==='h'||k==='H'){if(['drift','travel','end','meet','warp'].includes(mode)&&!e.repeat)setHide(!hidden);return}if(k==='m'||k==='M'){if(!e.repeat)mute();return}
  if(hidden&&mode==='meet')setHide(false);
  if(k==='Enter'||k===' '||k==='z'||k==='Z'){if(e.repeat&&!['drift','travel'].includes(mode))return;enter();return}if(e.repeat&&!/^Arrow/.test(k))return;
  if(mode==='map'){if(k==='ArrowDown'||k==='ArrowRight')pick(mapSel+1);if(k==='ArrowUp'||k==='ArrowLeft')pick(mapSel-1);if(k==='Escape'||k==='w'||k==='W')closeMap();return}
  if(mode==='meet'&&T>meetAt){if(k==='ArrowLeft')sel=0;if(k==='ArrowRight')sel=1;mark()}
  if(k==='Escape'){if(mode==='about')closeAbout();else if(mode==='how')toTitle();return}
  if(k==='x'||k==='X'){if(['drift','travel','meet','title','warp'].includes(mode))spin()}if(k==='w'||k==='W')openMap();if((k==='c'||k==='C')&&['drift','travel'].includes(mode)){con=!con;labels()}});
addEventListener('keyup',e=>{keys[e.key]=false});addEventListener('blur',()=>{keys={};dragging=false});addEventListener('resize',()=>REN.resize(qScale));
const tap=(id,f)=>$(id).addEventListener('click',e=>{e.currentTarget.blur();f()});
tap('tGo',enter);tap('hGo',enter);tap('go',go);tap('mL',()=>choose(0));tap('mP',()=>choose(1));tap('kW',openMap);tap('kX',()=>spin());tap('kC',()=>{con=!con;labels()});tap('kH',()=>setHide(true));tap('kM',mute);tap('bx',closeMap);tap('wGo',doWarp);tap('again',()=>{if(endT>13)toTitle()});tap('about',about);tap('aX',closeAbout);$('mini').addEventListener('click',openMap);
document.addEventListener('pointerdown',e=>{if(hidden&&e.target===cv&&mode!=='end'&&!cubeHit(e.clientX,e.clientY))setHide(false)},true);
bg.addEventListener('click',e=>{let b_=null,bd=20;for(const[x,y,s]of bigPts){const d=Math.hypot(x-e.clientX,y-e.clientY);if(d<bd){bd=d;b_=s}}if(b_){const i=items.findIndex(x=>x.sys===b_);if(i>=0)pick(i)}});

/* ---- 確認用の自動操作 ---- */
let auto=Q.has('auto'),autoT=0;function autoPlay(){if(T<autoT)return;autoT=T+1.2;if(['title','how'].includes(mode)&&T>1)enter();else if(mode==='drift')go();else if(mode==='meet'&&T>meetAt+1)choose(S.passed.length<qn('pass',0)?1:0)}

/* ---- 起動 ---- */
function boot(){const dpr=Math.min(devicePixelRatio||1,2);qScale=qn('scale',dpr>1.5?.75:1);if(!REN.init(cv,{cube:qn('cube',Math.min(innerWidth,innerHeight)<600?512:1024),keep:Q.has('test')||Q.has('keep')})){fail('このブラウザでは WebGL2 が使えないため、動きません。Chrome か Edge か Safari の新しい版で開いてください。');return false}
  REN.onLost=()=>{dead=true;fail('画面の描画が止まりました。ページを読みこみ直してください。')};REN.resize(qScale);placeSystems();prepCon();if(/\/games\/[^/]+\//.test(location.pathname))$('back').hidden=false;labels();toTitle();
  if(Q.has('mute')){SND.mute(true);labels()}
  if(Q.has('world')){world={i:qn('world',0),seed:qn('seed',123),t:qn('wt',8)};S.years=qn('years',27412);S.pos=[2400,800,120];S.landed={kind:world.i,seed:1};on('title',false);REN.prepWorld(world.i);startEnd();fade=0;if(Q.has('bare'))on('end',false)}
  else if(Q.has('howto')){enter()}
  else if(['at','out','planet','sight','years','drift'].some(k=>Q.has(k))){begin();fade=0;on('say',false);if(Q.has('years'))S.years=yrShow=qn('years',0);if(Q.has('at')){const y=sysOf(Q.get('at'));openMap();mapSel=items.findIndex(x=>x.sys===y);doWarp();wp.t=9;while(!REN.bakeStep(job,96));job=null;REN.bakeStars(b,S.pos,{fake:0});warpEnd();starCubeA=0;if(local)local.in0=T-9}
    if(Q.has('out')||Q.has('planet')||Q.has('sight')){const d=qn('out',2300),u=V.norm([.6,-.7,.25]);S.pos=cam=V.mix([0,0,0],u,d);S.trail.push(cam.slice());S.outAt=0;fake=1;mapDark=1;local=null;visitSys=null;lookAt(V.norm([.5,-.8,.16]));S.seed=qn('seed',7);let sg=null;if(Q.has('sight')){sg={kind:qn('sight',0),seed:qn('seed',7),key:'t'}}
      const real=SIM.cellAt;if(Q.has('planet')||sg){const F=basis().F;S.phase='drift';S.years=12000;const ev={from:cam.slice(),to:V.add(cam,F,100),years:1000,f:1,planet:null,sight:sg};S.pos=ev.to;if(Q.has('planet')){S.found={kind:qn('planet',0),key:'t',seed:qn('seed',7),pos:ev.to};S.phase='meet';ev.planet=S.found}const D0=SIM.drift;SIM.drift=()=>ev;S.phase=S.found?'meet':'drift';const ph=S.phase;S.phase='drift';go();SIM.drift=D0;S.phase=ph;while(!REN.bakeStep(job,96));job=null;mix=1;arrive();if(local)local.in0=T-9;meetAt=T}
      else{rec=SIM.skyAt(S,cam);job=REN.bakeJob(a,rec,objsAt(cam));while(!REN.bakeStep(job,96));job=null;REN.bakeStars(a,cam,{fake:1})}}
    if(Q.has('yaw'))yaw=qn('yaw',0);if(Q.has('pit'))pit=qn('pit',0)}
  return true}
window.GAME={get S(){return S},get mode(){return mode},get T(){return T},get years(){return yrShow},get cam(){return cam},get local(){return local},get fake(){return fake},get yaw(){return yaw},set yaw(v){yaw=v},set pit(v){pit=v},get cu(){return cu},get mix(){return mix},get CON(){return CON},get qScale(){return qScale},get con(){return con},step,draw,go,choose,enter,openMap,closeMap,pick,doWarp,spin,toTitle,fresh,lookAt,conWarp,placeSystems,objsAt,basis,cubeHit,setSel(i){sel=i},stop(){dead=true}};
if(boot()&&!Q.has('test'))requestAnimationFrame(n=>{last=n;loop(n)});
})();
