'use strict';
const Sim=(()=>{
 const map=s=>Theatres[s.stage], name=u=>People[u.id].name;
 const clamp=(n,min=0,max=100)=>Math.max(min,Math.min(max,n));
 const rnd=s=>((s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0)/4294967296);
 const live=(s,c)=>s.units.filter(u=>!u.out&&u.eta<=s.turn&&(c===undefined||u.c===c));
 const here=(s,p)=>live(s).filter(u=>u.p===p);
 const get=(s,id)=>s.units.find(u=>u.id===id);
 const count=(s,c)=>live(s,c).reduce((a,b)=>a+b.n,0);
 const fog=s=>!s.stage&&s.turn<=3;
 function supply(s,c){
  const t=map(s),b=t.base[c],q=s.own[b]===c?[b]:[];
  for(const x of q)for(const y of t.adj[x])if(s.own[y]===c&&!q.includes(y))q.push(y);
  return q;
 }
 function sight(s,p,c=s.side){
  if((s.difficulty===0&&c===s.side)||s.scout[c]>=s.turn||s.own[p]===c)return true;
  return live(s,c).some(u=>map(s).dist[u.p][p]<=(fog(s)?1:2));
 }
 function delay(s,u){
  if(s.fast[u.c]>=s.turn||s.difficulty===0&&u.c===s.side)return false;
  return !supply(s,u.c).includes(u.p)||(fog(s)&&map(s).dist[map(s).base[u.c]][u.p]>=2)
 }
 function cp(s,c=s.side){
  return 3+Number(s.stage===2)+Number(s.fast[c]>=s.turn)+Number(s.difficulty===0&&s.side===c||s.difficulty===2&&s.side!==c)
 }
 function when(s,k=s.turn){
  let m=map(s).start*60+(k-1)*map(s).minutes;
  return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')
 }
 function log(s,msg,kind='',pos=null){s.feed.push({msg,kind,pos,t:s.turn})}
 function start({side=0,stage=0,difficulty=1,campaign=false,past=[],seed=Date.now()>>>0}={}){
  const t=Theatres[stage],own=t.nodes.map((_,i)=>t.zones.findIndex(z=>z.includes(i)));
  const s={side,stage,difficulty,campaign,past,seed,turn:1,own,feed:[],units:[],score:[0,0],siege:[0,0],scout:[0,0],fast:[0,0],bare:[false,false],decided:false,plans:{},history:[],end:null};
  function add(id,p,n,eta=1,carry=null){
   const c=People[id].side;
   const old=carry||past.flatMap(b=>b.survivors).find(v=>v.id===id);
   if(old&&old.out){log(s,name(old)+'隊は先の戦で壊滅し、不参。','loss');return}
   if(old)n=Math.round(n*(.65+.35*old.ratio)/10)*10;
   const diff=difficulty===2?(campaign&&stage===2&&side===0?1:1.05):difficulty===0?.92:1;
   if(c!==side)n=Math.round(n*diff/10)*10;
   const moral=clamp(78+past.filter(b=>b.winner===c).length*5-(old?Math.round((1-old.ratio)*14):0));
   s.units.push({id,c,p,n,cap:n,m:moral,f:old?Math.round(old.f*.28):0,w:0,eta,form:0,out:false,used:false,cmd:null,wait:null,frags:0});
  }
  for(const a of t.troops)add(...a);
  if(stage===2&&campaign){
   for(const [id,p,qty,eta] of [[1,5,2400,2],[3,3,2300,3],[4,9,2500,4],[13,17,2300,5],[14,18,2300,5]]){
    const old=past.flatMap(x=>x.survivors).find(v=>v.id===id);
    if(old&&!old.out&&old.ratio>=.5)add(id,p,qty,eta,old);
   }
   if(past.length){for(const c of [0,1])s.score[c]=2*past.filter(b=>b.winner===c).length}
  }
  for(const u of live(s))s.own[u.p]=u.c;
  log(s,t.title+'、両軍布陣。'+(fog(s)?'朝霧の間、遠方への伝令は一手遅れる。':'金の印のある三つの要地を確保せよ。'),'major');
  return s;
 }
 function heal(u,n){const x=Math.min(u.w,n,u.cap-u.n);u.w-=x;u.n+=x}
 function event(s,k){
  if(s.end||s.turn!==map(s).event||s.decided||![0,1].includes(k))return false;
  const c=s.side,opt=map(s).choices[c][k+2],id=opt[3];let u=get(s,id);
  if(opt[2]==='men'&&(!u||u.out))u=live(s,c).sort((a,b)=>a.n-b.n)[0];
  switch(opt[2]){
   case 'early':u.eta=s.turn;u.f+=25;arrive(s,u);break;
   case 'heart':live(s,c).forEach(v=>v.m=clamp(v.m+15));break;
   case 'reveal':s.scout[c]=s.turn+2;break;
   case 'command':s.fast[c]=s.turn+2;break;
   case 'men':if(u){u.cap+=800;u.n+=800;u.f=clamp(u.f-20)}break;
   case 'aid':live(s,c).forEach(v=>heal(v,450));break;
   case 'sortie':s.bare[c]=true;
    if(c===0){u.eta=s.turn;arrive(s,u)}
    else{if(u.out)u=get(s,8);if(u.out)u=live(s,c)[0];if(u){u.n+=1600;u.cap+=1600}}
    live(s,c).forEach(v=>v.m=clamp(v.m+10));break;
  }
  log(s,'軍議「'+opt[0]+'」を採用。'+((opt[2]==='men'||opt[2]==='sortie')&&u?name(u)+'隊に合流。':''),'major');s.decided=true;return true
 }
 function arrive(s,u){
  let t=map(s),dest=u.p;
  if(s.own[dest]===1-u.c){
   const nearby=s.own.map((c,i)=>i).filter(i=>s.own[i]===u.c).sort((a,b)=>t.dist[dest][a]-t.dist[dest][b]);
   if(!nearby.length){u.out=true;log(s,name(u)+'隊は退路を失い、着陣できず。','loss');return}
   u.p=nearby[0]
  }
  s.own[u.p]=u.c;
  log(s,name(u)+'隊 '+u.n.toLocaleString('ja')+' が'+t.nodes[u.p][0]+'に着陣。','join',u.p)
 }
 // Shortest route, preferring uncontested posts. Each turn covers one road segment.
 function path(s,u,to){
  const t=map(s);let x=u.p,out=[];
  while(x!==to&&out.length<t.nodes.length){
   const next=t.adj[x].filter(y=>t.dist[y][to]<t.dist[x][to]);
   next.sort((a,b)=>(s.own[a]===1-u.c)-(s.own[b]===1-u.c)||Land[t.nodes[a][3]][1]-Land[t.nodes[b][3]][1]);
   if(!next.length)return [];
   x=next[0];out.push(x)
  }
  return out
 }
 function plan(s,u,type,to=u.p,skill=false,form=u.form){
  if(s.end||!live(s,s.side).includes(u)||(!s.plans[u.id]&&Object.keys(s.plans).length>=cp(s)))return false;
  if(!['march','rush','guard','rest'].includes(type)||!map(s).nodes[to])return false;
  if((type==='march'||type==='rush')&&to===u.p)return false;
  if(type==='rush'&&!map(s).adj[u.p].includes(to))return false;
  if((type==='guard'||type==='rest')&&to!==u.p)return false;
  if(skill&&u.used)return false;
  if(!Number.isInteger(form)||!Forms[form])return false;
  s.plans[u.id]={type,to,skill,form};return true;
 }
 const def=(s,p)=>{const b=map(s).base.indexOf(p);return b!==-1&&s.bare[b]?0:Land[map(s).nodes[p][3]][0]};
 function power(u){return Math.pow(u.n/1000,.79)*(People[u.id].rate/90)*(.48+.0064*u.m)*(1-.0049*u.f)}
 function formFactor(f,stationary,allies){return [1,stationary?.88:1.18,stationary?1.18:.85,allies?1.23:.85][f]||1}
 function mod(s,u,p,cmd,linked,allies=false){
  const settled=u.p===p,type=cmd?.type;
  let q=(settled?1+def(s,p)/100:1)*formFactor(cmd?.form??u.form,settled,allies);
  if(!linked)q*=.81;
  if(type==='rush')q*=1.32;
  if(type==='guard')q*=1.25;
  if(type==='rest')q*=.57;
  if(cmd?.skill)q*=({burst:1.6,wall:1.3,haste:1.3}[People[u.id].art]||1);
  return q
 }
 function outlook(s,u,p,cmd){
  const t=map(s),sup=supply(s,u.c),foes=here(s,p).filter(v=>v.c!==u.c);
  if(!sight(s,p))return '敵情不明';
  if(!foes.length)return t.adj[p].some(i=>here(s,i).some(v=>v.c!==u.c))?'敵と隣接':'交戦なし';
  const same=live(s,u.c).filter(v=>v!==u&&s.plans[v.id]&&path(s,v,s.plans[v.id].to)[0]===p&&(!delay(s,v)||s.plans[v.id].skill&&People[v.id].art==='haste'));
  let score=power(u)*mod(s,u,p,cmd,sup.includes(u.p),same.length>0||live(s,u.c).some(v=>v!==u&&t.adj[p].includes(v.p)&&!s.plans[v.id]))+same.reduce((a,b)=>a+power(b),0);
  if(same.some(v=>v.p!==u.p))score*=1.24;
  const ratio=score/(foes.reduce((a,v)=>a+power(v),0)*(1+def(s,p)/100));
  return ratio>=1.32?'優勢':ratio>.95?'拮抗':ratio>.69?'劣勢':'苦戦必至'
 }
 // The opponent evaluates the board without reading the player's plans.
 function ai(s,c){
  const t=map(s),me=live(s,c),foe=live(s,1-c),target=t.base[1-c],home=t.base[c],supplySet=supply(s,c),ops={},aims=[];
  const pressure=p=>foe.filter(v=>t.dist[v.p][p]<=1).reduce((a,v)=>a+power(v),0);
  const level=c===s.side?1:s.difficulty;
  const dist=(p,q)=>t.dist[p][q],danger=pressure(home)>0;
  for(const u of me){
   if(u.wait)continue;
   const loc=u.p,near=pressure(loc),key=t.key.includes(loc),defend=loc===home;
   let orders=[{type:'guard',to:loc,rank:(near?1.5:0)+(key?2.4:0)+(defend&&danger?5:0)+(loc===target?20:0)}];
   if(u.m<48||u.f>51||u.w>500)orders.push({type:'rest',to:loc,rank:(u.f/20+(90-u.m)/12+u.w/500)*(near?.44:1.35)});
   for(const p of t.adj[loc]){
    const hostile=s.own[p]===1-c,force=here(s,p),enemy=force.filter(b=>b.c!==c);
    const objectives=[...t.key.filter(x=>s.own[x]!==c),target];
    let gain=Math.max(...objectives.map(x=>(dist(loc,x)-dist(p,x))*(4.5/(1+dist(p,x)))*(x===target?.7:1)));
    let rank=1.1+gain+(hostile?1:0)+(s.own[p]===-1?.6:0);
    if(t.key.includes(p))rank+=hostile||s.own[p]===-1?4:pressure(p)?2:.25;
    if(p===target)rank+=10;
    if(p===home&&(s.siege[1-c]||danger))rank+=13;
    if(danger&&dist(loc,home)===2&&dist(p,home)===1)rank+=2.8;
    if(key&&!me.some(v=>v.id!==u.id&&v.p===loc)&&near)rank-=3;
    if(key&&t.key.filter(q=>s.own[q]===c).length>=2)rank-=2.5;
    if(defend&&danger)rank-=4; if(defend&&!danger&&!me.some(v=>v!==u&&v.p===home)&&foe.some(v=>dist(v.p,home)===2))rank-=3;
    if(dist(loc,home)===1&&s.siege[1-c]&&p===home)rank+=8;
    if(!supplySet.includes(loc)&&supplySet.includes(p))rank+=4;
    if(!supplySet.includes(loc)&&!supplySet.includes(p))rank-=1.4;
    if(enemy.length&&sight(s,p,c)){
     const ratio=power(u)/enemy.reduce((a,b)=>a+power(b),0);
     rank+=clamp((ratio-.92)*4,-4,2.5);
     if(level===2&&ratio<.56)rank-=1.5;
    }
    rank-=force.filter(v=>v.c===c).length*.85;
    orders.push({type:(enemy.length||pressure(p)>0&&t.key.includes(p))&&u.f<58&&rnd(s)<.4+level*.19?'rush':'march',to:p,rank});
   }
   for(const a of orders)a.rank+=rnd(s)*[4.2,2.8,1.9][level];
   orders.sort((a,b)=>b.rank-a.rank);aims.push({u,orders,priority:orders[0].rank+(near?1:0)+(loc===target?10:0)});
  }
  const taken={};
  for(const {u,orders} of aims.sort((a,b)=>b.priority-a.priority)){
   if(Object.keys(ops).length>=cp(s,c))break;
   const best=orders.find(a=>(taken[a.to]||0)<(pressure(a.to)||a.to===home?2:1))||orders[0];
   if(best.type==='guard'&&pressure(u.p)===0&&u.p!==target)continue;
   const skill=!u.used&&(pressure(best.to)>0||pressure(u.p)>0)&&rnd(s)<(.15+level*.1+s.turn*.021);
   const form=rnd(s)<[.12,.46,.74][level]?(best.type==='guard'?2:taken[best.to]?3:1):0;
   ops[u.id]={type:best.type,to:best.to,skill,form};taken[best.to]=(taken[best.to]||0)+1
  }
  return ops
 }
 function acts(s,u){
  const art=People[u.id].art,t=map(s);u.used=true;
  log(s,name(u)+'「'+People[u.id].skill+'」発動。','skill',u.p);
  if(art==='haste')u.f=clamp(u.f-25);
  if(art==='rally'){heal(u,800);u.m=clamp(u.m+20)}
  for(const v of live(s)){
   if(art==='aura'&&v.c===u.c)v.m=clamp(v.m+14);
   if(t.dist[u.p][v.p]>1)continue;
   if(art==='press'&&v.c!==u.c)v.m=clamp(v.m-18);
   if(art==='spirit'&&v.c===u.c)v.m=clamp(v.m+24);
   if(art==='vigor'&&v.c===u.c)v.f=clamp(v.f-30)
  }
 }
 function step(s){
  if(s.end||map(s).event===s.turn&&!s.decided)return false;
  const t=map(s),army=live(s),supplySets=[supply(s,0),supply(s,1)],orders={...ai(s,1-s.side),...s.plans};
  const intents=[],stops=[],events=[],old=s.own.slice(),scores=s.score.slice(),start=s.feed.length;
  for(const u of army){
   let op=orders[u.id]||u.wait||u.cmd||{type:'idle',to:u.p};
   if(orders[u.id]&&delay(s,u)&&!(op.skill&&People[u.id].art==='haste')){
    u.wait=op;op={type:'idle',to:u.p};
    log(s,name(u)+'に向かう伝令が遅れ、次の手に実行。','delay',u.p)
   }else u.wait=null;
   u.cmd=null;if(op.form!==undefined)u.form=op.form;
   if(op.skill&&!u.used)acts(s,u);
   const dest=path(s,u,op.to)[0]??u.p;
   intents.push({u,op,from:u.p,to:dest,linked:supplySets[u.c].includes(u.p)});
  }
  // Two columns crossing the same road meet instead of passing through each other.
  for(const a of intents)if(a.from!==a.to){
   const vs=intents.filter(b=>b.u.c!==a.u.c&&b.from===a.to&&b.to===a.from);
   if(vs.length){
    const home=old[a.to]===a.u.c||a.op.type!=='rush'&&vs[0].op.type==='rush';
    const {from,to}=home?a:vs[0];for(const b of intents)if(b.from===from&&b.to===to)b.to=b.from;
   }
  }
  const moving=intents.map(a=>({id:a.u.id,p:a.from,q:a.to,skill:a.op.skill}));
  const retreat=[],held=new Map();
  function route(u){if(u.out)return;u.out=true;u.cmd=u.wait=null;s.score[1-u.c]+=3;log(s,name(u)+'隊が戦列を離脱。'+House[1-u.c]+'に戦功三点。','loss',u.p)}
  for(let p=0;p<t.nodes.length;p++){
   const at=intents.filter(a=>a.to===p);
   if(!at.length)continue;
   const waves=[0,1].map(c=>at.filter(a=>a.u.c===c));
   const fight=waves.every(w=>w.length),point=t.nodes[p],terrain=Land[point[3]];
   let win=at[0].u.c;
   if(fight){
    const bonuses=[],charge=waves.map((wv,c)=>{
     let a=0;
     const support=intents.filter(x=>x.u.c===c&&x.from===x.to&&x.op.type!=='rest'&&t.adj[p].includes(x.to)).length;
     for(const x of wv){
      a+=power(x.u)*mod(s,x.u,p,x.op,x.linked,wv.length>1||!!support);
      if(x.u.form){
       const bonus=Math.round(100*(formFactor(x.u.form,x.u.p===p,wv.length>1||!!support)-1));
       bonuses.push(People[x.u.id].short+'の'+Forms[x.u.form][0]+(bonus>0?'+':'')+bonus+'%')
      }
     }
     if(wv.length>2)a*=.87;
     if(new Set(wv.filter(x=>x.from!==p).map(x=>x.from)).size>=2){a*=1.24;bonuses.push(House[c]+'挟撃')}
     const cover=support;
     if(cover){a*=1+Math.min(2,cover)*.1;bonuses.push(House[c]+'支援')}
     if(wv.some(x=>x.from===p)&&def(s,p)>0)bonuses.push(point[3]+'守備');
     return a*(.91+.18*rnd(s))
    });
    const settled=waves.findIndex(wv=>wv.some(a=>a.from===p));
    win=charge[0]>charge[1]?0:1;
    if(settled>=0&&charge[settled]*1.09>=charge[1-settled])win=settled;
    const loss=[0,0],details=[];
    for(const a of at){
     const {u,op}=a,c=u.c,ratio=charge[1-c]/charge[c],won=c===win;
     const intensity=clamp(ratio,.29,2.3),strong=op.type==='rush',wall=op.skill&&People[u.id].art==='wall';
     const dmg=Math.min(u.n,Math.max(10,Math.round(u.n*(.026+intensity*(won?.078:.115))*(strong?1.32:1)*(wall?.5:1)*(op.type==='guard'?.85:1)/10)*10));
     u.n-=dmg;loss[c]+=dmg;u.w+=Math.floor(dmg*.47/10)*10;
     u.m=clamp(u.m+(won?3:-13)-Math.round(7*intensity));
     u.f=clamp(u.f+11+(strong?12:0));
     if(won)u.frags++;
     details.push(People[u.id].short+' −'+dmg);
    }
    log(s,point[0]+'で'+House[win]+'方が競り勝つ。'+(bonuses.length?bonuses.join('・')+'。':'')+details.join(' ／ '),'fight',p);
    events.push({p,win,loss,bonus:bonuses,power:charge.map(x=>Math.round(x*100))});
   }
   for(const a of at){
    const {u,op}=a,moved=a.from!==p;
    if(moved)u.f=clamp(u.f+4+terrain[1]+(op.type==='rush'&&!fight?9:0));
    if(!a.linked){u.f=clamp(u.f+7);u.m=clamp(u.m-9);if(u.c===s.side)log(s,name(u)+'隊、補給が途絶え士気低下。','delay',a.from)}
    if(u.n<.2*u.cap||u.m<=0){route(u);continue}
    if(fight&&u.c!==win){retreat.push(a);continue}
    held.set(p,u.c);
    if(!fight&&!moved&&a.linked){
     const rest=op.type==='rest';
     u.m=clamp(u.m+(rest?21:op.type==='guard'?6:4));
     u.f=clamp(u.f-(rest?35:op.type==='guard'?12:8));
     if(rest)heal(u,['寺町','本陣'].includes(point[3])?500:250);
    }
    u.p=p;
    if(op.type==='march'&&p!==op.to&&!fight)u.cmd={type:'march',to:op.to,skill:false};
   }
  }
  for(const a of retreat){
   const u=a.u,c=u.c;
   const opts=[...new Set([a.from,...t.adj[a.to]])].filter(q=>q!==a.to&&held.get(q)!==1-c&&old[q]!==1-c);
   opts.sort((x,y)=>Number(y===a.from)-Number(x===a.from)||t.dist[x][t.base[c]]-t.dist[y][t.base[c]]);
   if(!opts.length){route(u);continue}
   u.p=opts[0];held.set(u.p,c);
   log(s,name(u)+'隊が'+t.nodes[u.p][0]+'へ退いた。','back',u.p);
  }
  for(const [p,c] of held){
   s.own[p]=c;
   if(old[p]!==c&&t.key.includes(p))log(s,House[c]+'方が要地「'+t.nodes[p][0]+'」を確保。','major',p)
  }
  for(const p of t.key)if(s.own[p]>=0)s.score[s.own[p]]++;
  for(const c of [0,1]){
   const base=t.base[1-c];s.siege[c]=s.own[base]===c?s.siege[c]+1:0;
   if(s.siege[c]===1)log(s,t.nodes[base][0]+'に'+House[c]+'の旗。次の手も保持すれば決着。','loss',base)
  }
  s.history.push({t:s.turn,own:s.own.slice(),score:s.score.slice(),positions:live(s).map(u=>[u.id,u.p,u.n]),events});
  s.plans={};
  let victory=-1,reason='';
  for(const c of [0,1]){
   if(s.siege[c]>=2&&s.siege[1-c]<2){victory=c;reason='敵本陣を二手にわたって確保';break}
   if(!s.units.some(u=>u.c===1-c&&!u.out&&u.eta<=t.limit)&&live(s,c).length){victory=c;reason='敵の全部隊が戦線を離脱';break}
  }
  if(victory<0&&(s.turn>=t.limit||Math.min(...s.siege)>=2||!live(s).length)){
   victory=Number(s.score[1]>s.score[0]);reason=(s.turn===t.limit?'刻限に到達。':'両軍の戦闘が終結。')+(s.score[0]===s.score[1]?'同点のため豊臣方が守り切った':'累計戦功で決着')
  }
  if(victory>=0){
   s.end={winner:victory,reason,score:s.score.slice(),stage:s.stage,survivors:s.units.filter(u=>u.eta<=t.limit).map(u=>({id:u.id,out:u.out,ratio:u.n/u.cap,f:u.f}))};
   log(s,House[victory]+'方、勝利。'+reason+'。','major');
  }else{
   s.turn++;for(const u of s.units)if(!u.out&&u.eta===s.turn)arrive(s,u);
   if(s.turn===4&&!s.stage)log(s,'霧が晴れた。見通しが二地点先まで広がる。','major')
  }
  return {moving,events,notes:s.feed.slice(start),delta:s.score.map((v,i)=>v-scores[i])}
 }
 return {map,live,get,here,count,supply,sight,delay,cp,fog,when,def,plan,step,ai,path,event,start,outlook}
})();
