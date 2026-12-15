'use strict';
// ===== アムルの隊商 本体 =====
const $=s=>document.querySelector(s);
const SAVE_KEY='amurru-caravan-save-v1';
const pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let S=null;                         // セーブされる状態
const G={ modal:false, last:0, borrowers:null, modalHandler:null, tasks:[], running:false, dlg:null, actors:[], fol:[], pl:null, town:null, keys:{} };
const SKILL_NAME={ neg:'交渉', nav:'道案内', war:'武勇', scr:'読み書き' };

// ---------- 表示用 ----------
function fmtN(v){ return String(Math.round(v*10)/10); }
function fmtS(v){ const neg=v<0; v=Math.abs(v); let s;
  if(v>=60){ const mi=Math.floor(v/60), r=v-mi*60; s=mi+'ミナ'+(r>=0.05?' '+fmtN(r)+'シェケル':''); } else s=fmtN(v)+'シェケル';
  return (neg?'−':'')+s; }
function fmtP(v){ return v<1? v.toFixed(2) : v.toFixed(1); }
function dateOf(day){ const y=START_YEAR-Math.floor(day/360), r=day%360; return { y, m:Math.floor(r/30), d:r%30+1 }; }
function dateStr(day){ const d=dateOf(day); return `前${d.y}年 ${MONTHS[d.m]}月${d.d}日`; }
function monthNow(){ return Math.floor((S.day%360)/30); }
function isWinter(){ return monthNow()>=8; }
function log(t){ S.log.unshift(`<b>${dateStr(S.day)}</b> ${t}`); if(S.log.length>250) S.log.pop(); }
function toast(t){ const d=document.createElement('div'); d.innerHTML=t; $('#toast').appendChild(d); setTimeout(()=>d.remove(),3300); }
function cityName(id){ return CITIES[id].name; }

// ---------- 新しいゲーム ----------
function newState(originId,name){
  const O=ORIGINS[originId];
  const s={ v:1, day:0, origin:originId, name, gender:O.gender, age:O.age, silver:O.silver, donkeys:O.donkeys, drivers:O.drivers, guards:O.guards,
    prov:O.prov, cargo:{}, cost:{}, loc:O.start, travel:null, skills:{...O.skills}, xp:{neg:0,nav:0,war:0,scr:0},
    rep:{}, known:{}, mk:{}, effects:[], newsIdx:0, ruined:{}, debts:[], loans:[], log:[], blessing:0, seen:{}, visited:{},
    stats:{ profit:0, trips:0, days:0, bestDeal:0 }, rumors:[] };
  CITY_IDS.forEach(c=>{ s.rep[c]=10; s.mk[c]={}; GOOD_IDS.forEach(g=>{ s.mk[c][g]=eqStockRaw(c,g,s)*(0.75+Math.random()*0.5); }); });
  s.rep[O.start]=40;
  if(originId==='mari') s.rep.mari=60;
  if(originId==='assyria'){ s.rep.assur=50; s.rep.kanesh=40; }
  if(originId==='naditu') s.rep.sippar=65;
  if(originId==='amurru'){ s.rep.terqa=45; s.rep.mari=25; }
  if(O.debt) s.debts.push({ to:O.debt.to, amount:O.debt.amount, due:O.debt.days, who:O.debt.who, paid:0, late:0 });
  return s;
}

// ---------- 市場 ----------
function eqStockRaw(c,g,s){ const m=CITIES[c].m[g]; let f=clamp(2.6-1.6*m,0.4,2.0); if(s&&s.ruined&&s.ruined[c]) f*=0.3; return GOODS[g].vol*f; }
function eqStock(c,g){ return eqStockRaw(c,g,S); }
function seasonMul(c,g){ const mo=monthNow(), sc=CITIES[c].scene; let k=1;
  const meso=['meso','mari','river','north','assur'].includes(sc);
  if(g==='barley' && meso){ if(mo<=1) k*=0.75; else if(mo<=3) k*=0.9; else if(mo>=9) k*=1.2; }
  if(g==='wool' && mo<=2) k*=0.85;
  if(g==='dates' && meso && (mo===6||mo===7)) k*=0.8;
  if(g==='wine' && (sc==='syria'||sc==='coast') && mo>=5 && mo<=7) k*=0.8;
  if(CITIES[c].scene==='anatolia' && isWinter() && (g==='tin'||g==='textile')) k*=1.12; // 冬は隊商が来ない
  return k; }
function effectMul(c,g){ let k=1; for(const e of S.effects) if(e.kind==='demand'&&e.city===c&&e.g===g) k*=e.mul; return k; }
function unitPrice(c,g){
  const C=CITIES[c]; let m=C.m[g]; if(S.ruined[c]) m=1+(m-1)*0.4;
  const eq=eqStock(c,g), st=Math.max(1,S.mk[c][g]);
  return GOODS[g].base*m*seasonMul(c,g)*effectMul(c,g)*clamp(Math.pow(eq/st,0.5),0.55,2.3);
}
function repBonus(c){ return (S.rep[c]||0)/100*0.03; }
function buyMul(c){ return 1.08-0.012*S.skills.neg-repBonus(c); }
function sellMul(c){ return 0.92+0.012*S.skills.neg+repBonus(c); }
function buyPrice(c,g){ return unitPrice(c,g)*buyMul(c); }
function sellPrice(c,g){ return unitPrice(c,g)*sellMul(c); }
function marketDay(){
  for(const c of CITY_IDS) for(const g of GOOD_IDS){
    const eq=eqStock(c,g), st=S.mk[c][g];
    S.mk[c][g]=Math.max(1, st+(eq-st)*0.035+(Math.random()-0.5)*eq*0.04);
  }
  // ときどき品不足・だぶつきが起きる（酒場のうわさの種）
  if(Math.random()<0.03){
    const c=pick(CITY_IDS), g=pick(GOOD_IDS), up=Math.random()<0.55, mul=up?1.35+Math.random()*0.35:0.65+Math.random()*0.15, dur=30+Math.floor(Math.random()*40);
    S.effects.push({ kind:'demand', city:c, g, mul, until:S.day+dur });
    S.rumors.unshift({ c, g, up, until:S.day+dur }); if(S.rumors.length>12) S.rumors.pop();
  }
}
function recordKnown(c, noise=0){
  const p={}; GOOD_IDS.forEach(g=>p[g]=unitPrice(c,g)*(1+(Math.random()-0.5)*2*noise));
  S.known[c]={ day:S.day, p, exact:noise===0 };
}

// ---------- 荷と隊 ----------
function persons(){ return 1+S.drivers+S.guards+(S.family?companions().length:0); }
function cargoKg(){ let k=0; for(const g in S.cargo) k+=S.cargo[g]*GOODS[g].kg; return k+S.prov*0.5; }
function capacity(){ return S.donkeys*65+15; }
function freeKg(){ return capacity()-cargoKg(); }
function loadRatio(){ return clamp(cargoKg()/capacity(),0,1.5); }
function needDrivers(){ return Math.max(0,Math.ceil((S.donkeys-2)/3)); }
function power(){ return 3+S.guards*2.2+S.drivers*0.6+S.skills.war*1.2+(S.family?companions().reduce((a,m)=>a+1.5+m.skills.war*0.5,0):0); }
function provPerDay(type,mode){ let k=persons()+S.donkeys*0.5;
  if(mode==='sea'||mode==='boat') return k*0.8;
  if(type==='desert') k*=S.origin==='amurru'?1.1:1.5;
  if((type==='desert'||type==='land') && monthNow()>=3 && monthNow()<=5) k*=1.15;
  return k; }
function provPrice(c){ return Math.max(0.02, unitPrice(c,'barley')*0.12); }
function wagesPerDay(){ return S.drivers*0.07+S.guards*0.15; }
function cargoValueBase(){ let v=0; for(const g in S.cargo) v+=S.cargo[g]*GOODS[g].base; return v; }
function addCargo(g,n,price){ const have=S.cargo[g]||0; S.cost[g]=((S.cost[g]||0)*have+price*n)/(have+n); S.cargo[g]=have+n; }
function removeCargo(g,n){ S.cargo[g]=(S.cargo[g]||0)-n; if(S.cargo[g]<=0){ delete S.cargo[g]; delete S.cost[g]; } }
function cargoText(obj){ return Object.keys(obj).filter(g=>obj[g]>0).map(g=>`${GOODS[g].name}${obj[g]}${GOODS[g].unit}`).join('、'); }
function loseCargoFrac(f){
  const lost={}; for(const g of Object.keys(S.cargo)){ let n=Math.round(S.cargo[g]*f*(0.7+Math.random()*0.6)); if(n===0&&S.cargo[g]>0&&Math.random()<f*2) n=1; n=Math.min(n,S.cargo[g]); if(n>0){ lost[g]=n; removeCargo(g,n); } }
  const t=cargoText(lost); if(t) log('荷を失った：'+t); return t? `${t}を失った。` : 'さいわい、失う荷はなかった。';
}
function dropExcess(){ const lost={}; let guard=0;
  while(cargoKg()>capacity() && guard++<500){
    const gs=Object.keys(S.cargo); if(!gs.length){ S.prov=Math.max(0,Math.floor((capacity())*2)); break; }
    gs.sort((a,b)=>GOODS[a].base/GOODS[a].kg-GOODS[b].base/GOODS[b].kg); const g=gs[0];
    removeCargo(g,1); lost[g]=(lost[g]||0)+1;
  }
  const t=cargoText(lost); return t?` 積みきれない${t}を置いていった。`:''; }
function loseDonkeys(n){ n=Math.min(n,S.donkeys); if(n<=0) return ''; S.donkeys-=n; log(`ロバを${n}頭失った`); return `ロバを${n}頭失った。`+dropExcess(); }
function addRep(c,n){ S.rep[c]=clamp((S.rep[c]||0)+n,0,100); }
function payOrGoods(a){ if(S.silver>=a){ S.silver-=a; return; } const rest=a-S.silver; S.silver=0; let v=0; const lost={};
  for(const g of Object.keys(S.cargo)){ while(v<rest && S.cargo[g]>0){ v+=GOODS[g].base; lost[g]=(lost[g]||0)+1; removeCargo(g,1); } }
  if(Object.keys(lost).length) log('銀が足りず品物で払った：'+cargoText(lost)); }
function gainXP(sk,n){ S.xp[sk]+=n; const need=S.skills[sk]*4+2; if(S.skills[sk]<5 && S.xp[sk]>=need){ S.xp[sk]-=need; S.skills[sk]++; toast(`「${SKILL_NAME[sk]}」の力が ${S.skills[sk]} に上がった！`); log(`${SKILL_NAME[sk]}が${S.skills[sk]}に上がった`); } }
function warActive(){ return S.effects.some(e=>e.kind==='danger'&&e.mul>=1.5); }
function dangerAt(c){ let k=1; for(const e of S.effects) if(e.kind==='danger'&&e.city===c) k=Math.max(k,e.mul); return k; }

// うわさ：知らない町の相場を知る
function rumorReveal(k){
  const cand=CITY_IDS.filter(c=>c!==S.loc);
  cand.sort((a,b)=>(S.known[a]?S.known[a].day:-999)-(S.known[b]?S.known[b].day:-999));
  const out=[]; for(let i=0;i<k && cand.length;i++){ const idx=Math.floor(Math.random()*Math.min(5,cand.length)); const c=cand.splice(idx,1)[0];
    recordKnown(c, Math.max(0,(5-S.skills.scr))*0.04); out.push(cityName(c)); }
  return `（${out.join('・')}の相場がわかった。相場表で見られる）`;
}
function bestTip(){
  // 持っている荷を一番高く売れそうな町、またはいちばん儲かる組み合わせ
  const gs=Object.keys(S.cargo);
  if(gs.length){ const g=pick(gs); let best=null; CITY_IDS.forEach(c=>{ const p=unitPrice(c,g); if(!best||p>best.p) best={c,p}; });
    return `「${GOODS[g].name}は……${cityName(best.c)}にて、最も喜ばれるであろう」`; }
  let best=null; for(let i=0;i<30;i++){ const g=pick(GOOD_IDS), a=pick(CITY_IDS), b=pick(CITY_IDS); const r=unitPrice(b,g)/unitPrice(a,g); if(!best||r>best.r) best={g,a,b,r}; }
  return `「${cityName(best.a)}の${GOODS[best.g].name}が、${cityName(best.b)}で金に変わる、と肝臓は告げておる」`;
}

// ---------- 道さがし ----------
function findRoute(a,b){ return ROUTES.find(r=>(r.a===a&&r.b===b)||(r.a===b&&r.b===a)); }
function neighbors(c){ return ROUTES.filter(r=>r.a===c||r.b===c).map(r=>({ c:r.a===c?r.b:r.a, r })); }
function shortestPath(from,to){
  const dist={}, prev={}, Q=new Set(CITY_IDS); CITY_IDS.forEach(c=>dist[c]=Infinity); dist[from]=0;
  while(Q.size){ let u=null; Q.forEach(c=>{ if(u===null||dist[c]<dist[u]) u=c; }); Q.delete(u); if(u===to) break;
    for(const {c,r} of neighbors(u)){ const w=r.d+(r.t==='sea'?2:0); if(dist[u]+w<dist[c]){ dist[c]=dist[u]+w; prev[c]=u; } } }
  const path=[to]; while(path[0]!==from){ const p=prev[path[0]]; if(!p) return null; path.unshift(p); } return path;
}
function legMode(r,from,boat){ return r.t==='sea'?'sea':(r.t==='river'&&r.a===from&&boat)?'boat':'land'; }
function legDays(r,mode){ let d=r.d;
  if(mode==='boat') d=Math.ceil(d*0.5);
  if(mode==='land'){ if(S.drivers<needDrivers()) d*=1.3; if(r.t==='mountain'&&isWinter()) d*=1.4; if(r.t==='desert'&&S.origin==='amurru') d*=0.85; if(loadRatio()>0.9) d*=1.1; }
  return Math.max(1,Math.round(d)); }
function legFee(r,mode){ if(mode==='sea') return 3+cargoKg()*0.02+S.donkeys*1; if(mode==='boat') return 0.5+cargoKg()*0.0012*r.d; return 0; }
function tollRate(c){ let r=CITIES[c].toll; if(S.ruined[c]) r=0.01; if(S.origin==='mari'&&c==='mari') r*=0.4; if(S.origin==='assyria'&&(c==='assur'||c==='kanesh')) r*=0.7; r*=1-(S.rep[c]||0)/250; return r; }
function dangerWord(d){ return d<1.15?'<span class="good">低い</span>':d<1.5?'ふつう':d<2?'<span class="bad">高い</span>':'<span class="bad">とても高い（戦争中）</span>'; }
// ---------- 時の流れ ----------
function worldDay(){
  S.day++; S.stats.days++;
  marketDay();
  S.effects=S.effects.filter(e=>!e.until||e.until>S.day);
  if(S.blessing>0) S.blessing--;
  royalDaily();
  if(S.day%30===0){ monthlyFamily(); housesMonthly(); }
  if(S.day%360===0) housesYearly();
  if(S.day%360===0){ S.age++; toast(`新しい年 ${dateOf(S.day).y}年 が来た。${S.name}は${S.age}歳になった。`); log(`新年。${S.age}歳になった`); }
  // 史実
  while(S.newsIdx<NEWS.length && S.day>=NEWS[S.newsIdx].day){ applyNews(NEWS[S.newsIdx]); S.newsIdx++; }
  // 借金
  for(const d of S.debts){ if(d.paid>=d.amount) continue; if(S.day===d.due) dueEvent(d); }
  // 貸し付け（ナディートゥ）
  for(const L of S.loans){ if(!L.done && S.day>=L.due){ L.done=true; settleLoan(L); } }
}
function applyNews(n){
  const e=n.effect;
  if(e){
    if(e.ruin){ S.ruined[e.ruin]=true; }
    if(e.danger) for(const c in e.danger) S.effects.push({ kind:'danger', city:c, mul:e.danger[c], until:S.day+(e.dur||200) });
    if(e.demand) for(const c in e.demand) for(const g in e.demand[c]) S.effects.push({ kind:'demand', city:c, g, mul:e.demand[c][g], until:S.day+(e.dur||200) });
  }
  log('【知らせ】'+n.title);
  enqueue(async()=>{ await dialog('知らせ ― '+n.title, n.text); });
}
function dueEvent(d){
  enqueue(async()=>{
    const left=d.amount-d.paid;
    await dialog('返済の期限', `${d.who}への返済期限が来た。まだ${fmtS(left)}が残っている。\n期限は1年延ばしてもらえるが、残りに2割の利子がつき、${cityName(d.to)}での信用が大きく下がる……。`);
    d.amount=d.paid+left*1.2; d.due=S.day+360; d.late++; addRep(d.to,-25); log(`${d.who}への返済が遅れた。残り${fmtS(d.amount-d.paid)}`); updateHUD();
  });
}
function settleLoan(L){
  if(Math.random()>L.risk){ const back=L.amount*(1+L.rate); S.silver+=back; S.stats.profit+=back-L.amount; log(`${L.name}が借りた銀を利子つきで返した（${fmtS(back)}）`); toast(`${L.name}から返済 ${fmtS(back)}`); }
  else { const back=L.amount*0.35; S.silver+=back; log(`${L.name}は返せなかった。家財を差し押さえて${fmtS(back)}だけ取り戻した`); toast(`${L.name}が返済できず…（${fmtS(back)}だけ回収）`); }
}

// ---------- 町での行動 ----------
function buy(g,n){ const c=S.loc; let k=0, spent=0;
  while(k<n){ const p=buyPrice(c,g); if(S.silver<p){ if(!k) toast('銀が足りない'); break; } if(freeKg()<GOODS[g].kg){ if(!k) toast('ロバにもう積めない'); break; } if(S.mk[c][g]<=2){ if(!k) toast('品切れだ'); break; }
    S.silver-=p; spent+=p; S.mk[c][g]-=1; addCargo(g,1,p); k++; }
  if(k){ addRep(c,Math.min(3,spent/40)); log(`${cityName(c)}で${GOODS[g].name}を${k}${GOODS[g].unit}買った（${fmtS(spent)}）`); }
  return k; }
function sell(g,n){ const c=S.loc; let k=0, got=0; const cost=S.cost[g]||0;
  while(k<n && (S.cargo[g]||0)>0){ const p=sellPrice(c,g); S.silver+=p; got+=p; S.mk[c][g]+=1; removeCargo(g,1); k++; }
  if(k){ const prof=got-cost*k; S.stats.profit+=prof; if(prof>S.stats.bestDeal) S.stats.bestDeal=prof; addRep(c,Math.min(3,got/40));
    gainXP('neg', got>=30?1:0);
    log(`${cityName(c)}で${GOODS[g].name}を${k}${GOODS[g].unit}売った（${fmtS(got)}、もうけ ${fmtS(prof)}）`);
    toast(`${GOODS[g].name}を${k}${GOODS[g].unit}売った：${fmtS(got)}（${prof>=0?'もうけ':'損'} ${fmtS(Math.abs(prof))}）`); }
  return k; }
function maxBuy(g){ const c=S.loc, p=buyPrice(c,g); return Math.max(0,Math.min(Math.floor(S.silver/(p*1.06)), Math.floor(freeKg()/GOODS[g].kg), Math.floor(S.mk[c][g]-2))); }
function buyProv(n){ n=Math.ceil(n); const p=provPrice(S.loc); let k=0; while(k<n && S.silver>=p && freeKg()>=0.5){ S.silver-=p; S.prov+=1; k++; } return k; }
function restDays(n){ for(let i=0;i<n;i++){ const cost=persons()*0.08+wagesPerDay(); if(S.silver>=cost) S.silver-=cost; else S.silver=0; worldDay(); } recordKnown(S.loc); }

// ---------- 窓 ----------
function openModal(html,handler){ G.modal=true; G.modalHandler=handler; const box=$('#modalBox'); box.innerHTML=html; box.scrollTop=0; $('#modal').classList.remove('hidden'); }
function closeModal(){ $('#modal').classList.add('hidden'); G.modal=false; G.modalHandler=null; updateHUD(); }
$('#modalBox').addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(!b||!G.modalHandler) return; G.modalHandler(b.dataset.a,b.dataset,b); });

// ---------- 市場 ----------
function openMarket(){
  if(!S.seen.market){ S.seen.market=true; openModal(`<h3>市場のしくみ</h3>
    <p>この時代には硬貨がありません。<b>銀を天びんで量って</b>支払います。重さの単位は<b>シェケル</b>（約8グラム）、60シェケルで<b>1ミナ</b>です。</p>
    <p>町ごとに、よくとれる品は安く、欲しがられる品は高く売れます。安い町で買い、高い町へ運んで売るのが商人の仕事です。</p>
    <p>「知っている いちばん高い売り先」は、これまで行った町や、うわさで聞いた相場から出しています。古い情報ほど当てになりません。</p>
    <div class="choices"><button class="btn" data-a="ok">わかった</button></div>`,()=>{ closeModal(); openMarket(); }); return; }
  const c=S.loc;
  const draw=()=>{
    const box=$('#modalBox'), sc=box.scrollTop;
    let rows='';
    for(const g of GOOD_IDS){
      const G0=GOODS[g], bp=buyPrice(c,g), sp=sellPrice(c,g), have=S.cargo[g]||0, cost=S.cost[g];
      const ratio=unitPrice(c,g)/G0.base; const cls=ratio<0.85?'cheap':ratio>1.2?'dear':'';
      const eq=eqStock(c,g), st=S.mk[c][g];
      // ほかの町
      let best=null; for(const k in S.known){ if(k===c) continue; const p=S.known[k].p[g]*0.95; if(!best||p>best.p) best={c:k,p,age:S.day-S.known[k].day}; }
      const bestTxt=best?`<span class="${best.p>bp*1.1?'cheap':best.p<bp?'dear':''}">${cityName(best.c)} ${fmtP(best.p)}</span><br><span class="muted">${best.age}日前</span>`:'<span class="muted">—</span>';
      rows+=`<tr><td class="l"><b>${G0.name}</b><br><span class="muted">1${G0.unit}・${G0.kg>=1?G0.kg+'kg':Math.round(G0.kg*1000)+'g'}</span></td>
        <td class="${cls}">${fmtP(bp)}</td><td class="${cls}">${fmtP(sp)}</td>
        <td><span class="pbar"><i style="width:${clamp(st/eq/2,0,1)*100}%"></i></span><br><span class="muted">${st/eq<0.5?'品うす':st/eq>1.4?'だぶつき':'ふつう'}</span></td>
        <td>${have}${have?`<br><span class="muted">平均${fmtP(cost)}</span>`:''}</td>
        <td>${bestTxt}</td>
        <td><div class="qty-btns"><button class="btn small" data-a="b" data-g="${g}" data-n="1">1</button><button class="btn small" data-a="b" data-g="${g}" data-n="10">10</button><button class="btn small" data-a="b" data-g="${g}" data-n="max">最大</button></div></td>
        <td><div class="qty-btns"><button class="btn small light" data-a="s" data-g="${g}" data-n="1" ${have?'':'disabled'}>1</button><button class="btn small light" data-a="s" data-g="${g}" data-n="10" ${have?'':'disabled'}>10</button><button class="btn small light" data-a="s" data-g="${g}" data-n="all" ${have?'':'disabled'}>全部</button></div></td></tr>`;
    }
    box.innerHTML=`<h3>${cityName(c)}の市場</h3>
      <div class="mk-head"><span>銀 <b>${fmtS(S.silver)}</b></span><span>荷 ${Math.round(cargoKg())}/${capacity()}kg（あと${Math.max(0,Math.floor(freeKg()))}kg）</span>
      <span class="muted">値段は1単位あたりのシェケル（銀の重さ）。緑＝ここでは安い、赤＝ここでは高い</span></div>
      <table class="mk"><tr><th>品物</th><th>買値</th><th>売値</th><th>在庫</th><th>手持ち</th><th>知っている<br>いちばん高い売り先</th><th>買う</th><th>売る</th></tr>${rows}</table>
      <p class="muted">たくさん買うと値が上がり、たくさん売ると値が下がる。「交渉」の力と町での信用が高いほど、買値と売値の差が小さくなる。</p>
      <div class="choices"><button class="btn" data-a="close">市場を出る</button></div>`;
    box.scrollTop=sc; renderTop();
  };
  openModal('',(a,d)=>{
    if(a==='close'){ closeModal(); return; }
    if(a==='b'){ const n=d.n==='max'?maxBuy(d.g):+d.n; if(n>0) buy(d.g,n); else toast('これ以上買えない'); draw(); }
    if(a==='s'){ const n=d.n==='all'?(S.cargo[d.g]||0):+d.n; sell(d.g,n); draw(); }
  });
  draw();

}

// ---------- 隊商のしたく ----------
function openPrep(){
  const c=S.loc, dp=CITIES[c].donkey*(1+(Math.random()*0)), ds=dp*0.7;
  const draw=()=>{
    const nd=needDrivers(), per=persons()+S.donkeys*0.5, pp=provPrice(c);
    $('#modalBox').innerHTML=`<h3>隊商のしたく（${cityName(c)}）</h3>
      <div class="mk-head"><span>銀 <b>${fmtS(S.silver)}</b></span><span>荷 ${Math.round(cargoKg())}/${capacity()}kg</span></div>
      <div class="box"><h4>ロバ　${S.donkeys}頭</h4>1頭で約65kgの荷を運べる。<div class="row" style="justify-content:flex-start">
        <button class="btn small" data-a="dbuy" ${S.silver>=dp?'':'disabled'}>1頭買う（${fmtS(dp)}）</button>
        <button class="btn small light" data-a="dsell" ${S.donkeys>0?'':'disabled'}>1頭売る（${fmtS(ds)}）</button></div></div>
      <div class="box"><h4>ロバ引き　${S.drivers}人 <span class="muted">（ロバ${S.donkeys}頭なら${nd}人ほしい。足りないと旅が遅くなる）</span></h4>
        雇うとき前金1シェケル、日当0.07シェケル。<div class="row" style="justify-content:flex-start">
        <button class="btn small" data-a="hd" ${S.silver>=1&&S.drivers<12?'':'disabled'}>1人雇う</button>
        <button class="btn small light" data-a="fd" ${S.drivers>0?'':'disabled'}>1人やめてもらう</button></div></div>
      <div class="box"><h4>護衛　${S.guards}人</h4>略奪者やライオンに強くなる。前金2シェケル、日当0.15シェケル。<div class="row" style="justify-content:flex-start">
        <button class="btn small" data-a="hg" ${S.silver>=2&&S.guards<12?'':'disabled'}>1人雇う</button>
        <button class="btn small light" data-a="fg" ${S.guards>0?'':'disabled'}>1人やめてもらう</button></div></div>
      <div class="box"><h4>糧食　${Math.floor(S.prov)}（いまの隊で約${Math.floor(S.prov/per)}日分）</h4>
        人とロバの食べ物と水。1日に約${fmtN(per)}使う（砂漠では多く、船では少なく）。1つ ${fmtP(pp)}シェケル、重さ0.5kg。
        <div class="row" style="justify-content:flex-start">
        <button class="btn small" data-a="p10">10日分</button><button class="btn small" data-a="p30">30日分</button>
        ${S.target&&S.target!==c?`<button class="btn small" data-a="pplan">${cityName(S.target)}までの分</button>`:''}
        <button class="btn small light" data-a="psell" ${S.prov>=10?'':'disabled'}>10日分売る</button></div></div>
      <div class="choices"><button class="btn" data-a="close">したくを終える</button></div>`;
    renderTop();
  };
  openModal('',a=>{
    const per=persons()+S.donkeys*0.5;
    if(a==='close'){ closeModal(); return; }
    if(a==='dbuy'&&S.silver>=dp){ S.silver-=dp; S.donkeys++; log(`ロバを1頭買った（${fmtS(dp)}）`); }
    if(a==='dsell'&&S.donkeys>0){ S.donkeys--; S.silver+=ds; const t=dropExcess(); if(t) toast(t); }
    if(a==='hd'&&S.silver>=1){ S.silver-=1; S.drivers++; }
    if(a==='fd'&&S.drivers>0) S.drivers--;
    if(a==='hg'&&S.silver>=2){ S.silver-=2; S.guards++; }
    if(a==='fg'&&S.guards>0) S.guards--;
    if(a==='p10') buyProv(per*10);
    if(a==='p30') buyProv(per*30);
    if(a==='pplan'){ const [ax,ay]=cityTile(c),[bx,by]=cityTile(S.target); const days=Math.hypot(bx-ax,by-ay)*0.26+2; buyProv(Math.max(0,days*per*1.15-S.prov)); }
    if(a==='psell'){ const n=Math.min(S.prov,Math.ceil(per*10)); S.prov-=n; S.silver+=n*provPrice(c)*0.6; }
    draw();
  });
  draw();
}

// ---------- 酒場 ----------
const TAVERN_TALK = [
  'ビールの壺にストローをさしながら、酒場の女主人が言う。「この町じゃ、借りた銀は年に2割の利子をつけて返すのが決まりさ」',
  '「カネシュへの峠は、冬になると雪でふさがる。アッシリアの連中は秋までに戻ってくるよ」',
  '「マリの王様は、ハツォルやカトナにまで錫を送っているそうだ。錫はどこでも欲しがられる」',
  '「ウガリットの杉材をバビロンまで運べば大もうけだって？　重くてロバが泣くよ」',
  '「ストゥ人の略奪者は、砂漠の道によく出る。護衛をけちると泣きをみるぞ」',
  '「ディルムンへは、ウルから船で行く。銅が山ほどあるらしい」',
  '「エラムのスーサには、東の山から錫が来る。西よりずっと安いそうだ」',
  '「春、ニサヌ月には大麦がとれて安くなる。冬には高くなるぞ」',
  '「アッシュルの商人は、黒いロバに錫と織物を積んでカネシュへ行く。向こうでは倍の値で売れるとか」',
];
function openTavern(){
  const fee=0.5;
  const draw=(msg)=>{ $('#modalBox').innerHTML=`<h3>${cityName(S.loc)}の酒場</h3><p>${msg||pick(TAVERN_TALK)}</p>
    <div class="choices">
      <button class="btn" data-a="rumor" ${S.silver>=fee?'':'disabled'}>旅人にビールをおごって、相場のうわさを聞く（${fee}シェケル）</button>
      <button class="btn" data-a="news" ${S.silver>=0.3?'':'disabled'}>品不足・だぶつきの話を聞く（0.3シェケル）</button>
      <button class="btn light" data-a="close">酒場を出る</button></div>`; renderTop(); };
  openModal('',a=>{
    if(a==='close'){ closeModal(); return; }
    if(a==='rumor'){ S.silver-=fee; draw('旅の商人がビールを飲みほして話しはじめた。'+rumorReveal(2)); }
    if(a==='news'){ S.silver-=0.3; const r=S.rumors.filter(x=>x.until>S.day);
      if(!r.length) draw('「いまは、どこも落ち着いているねえ」'); else { const x=pick(r); draw(`「${cityName(x.c)}じゃ、いま${GOODS[x.g].name}が${x.up?'足りなくて値上がりしている':'だぶついて値下がりしている'}らしいよ」`); } }
  });
  draw();
}

// ---------- 神殿 ----------
function openTemple(){
  const c=S.loc, god=CITIES[c].temple||'町の神々';
  const draw=(msg)=>{ $('#modalBox').innerHTML=`<h3>神殿（${god}）</h3>
    <p>${msg||'香の煙がたちこめる。神官たちが祈りをささげている。供え物をすれば、旅の災難から守ってもらえるかもしれない。'}</p>
    ${S.blessing>0?`<p class="good">いまの加護：あと${S.blessing}日</p>`:''}
    <div class="choices">
      <button class="btn" data-a="o1" ${S.silver>=1?'':'disabled'}>なつめやしと油を供える（1シェケル）― 加護10日</button>
      <button class="btn" data-a="o5" ${S.silver>=5?'':'disabled'}>子羊を供える（5シェケル）― 加護40日</button>
      <button class="btn" data-a="o20" ${S.silver>=20?'':'disabled'}>銀の器を奉納する（20シェケル）― 加護120日、町での信用も上がる</button>
      ${S.origin==='naditu'&&c==='sippar'?'<button class="btn" data-a="pray">シャマシュに祈る（ナディートゥは無料）― 加護30日</button>':''}
      <button class="btn light" data-a="close">神殿を出る</button></div>`; renderTop(); };
  openModal('',a=>{
    if(a==='close'){ closeModal(); return; }
    const o={o1:[1,10],o5:[5,40],o20:[20,120]}[a];
    if(o){ S.silver-=o[0]; S.blessing=Math.max(S.blessing,o[1]); if(a==='o20') addRep(c,8); log(`${god}に供え物をした`); draw('神官が祈りの言葉をとなえた。「神々があなたの道を照らしますように」'); }
    if(a==='pray'){ S.blessing=Math.max(S.blessing,30); draw('太陽神シャマシュは正義と旅人の守り神。あなたの祈りは聞きとどけられた。'); }
  });
  draw();
}

// ---------- 宿 ----------
function openInn(){
  const draw=(msg)=>{ $('#modalBox').innerHTML=`<h3>宿</h3><p>${msg||'日干しれんがの宿。中庭でロバが休んでいる。'}</p>
    <p class="muted">休むと日がたち、相場が変わる。宿代は1人1日0.08シェケル、それに給金がかかる。</p>
    <div class="choices">
      <button class="btn" data-a="r5">5日休む</button>
      <button class="btn" data-a="r15">15日休む</button>
      ${S.silver<15?'<button class="btn" data-a="work">日雇いの荷運びをする（10日で銀3シェケル）</button>':''}
      <button class="btn" data-a="save">ここまでを保存する</button>
      <button class="btn light" data-a="close">宿を出る</button></div>`; renderTop(); };
  openModal('',a=>{
    if(a==='close'){ closeModal(); return; }
    if(a==='r5'||a==='r15'){ const n=a==='r5'?5:15; restDays(n); draw(`${n}日休んだ。いまは${dateStr(S.day)}。`); }
    if(a==='work'){ for(let i=0;i<10;i++) worldDay(); S.silver+=3; recordKnown(S.loc); draw('10日間、港の荷運びをして銀3シェケルをかせいだ。'); }
    if(a==='save'){ save(); draw('粘土板に、これまでのことを書きとめた（保存しました）。'); }
  });
  draw();
}

// ---------- 借金の返済 ----------
function openDebt(){
  const d=S.debts.find(x=>x.to===S.loc&&x.paid<x.amount); if(!d) return;
  const draw=()=>{ const left=d.amount-d.paid; $('#modalBox').innerHTML=`<h3>借金の返済</h3><p>${d.who}への借り：残り<b>${fmtS(left)}</b>（期限 ${dateStr(d.due)}）</p>
    <div class="choices">
      ${[10,50].map(n=>`<button class="btn" data-a="p${n}" ${S.silver>=n&&left>=n?'':'disabled'}>${n}シェケル返す</button>`).join('')}
      <button class="btn go" data-a="all" ${S.silver>=left?'':'disabled'}>全部返す（${fmtS(left)}）</button>
      <button class="btn light" data-a="close">もどる</button></div>`; renderTop(); };
  openModal('',a=>{
    if(a==='close'){ closeModal(); return; }
    const left=d.amount-d.paid; let n=a==='all'?left:+a.slice(1); n=Math.min(n,left,S.silver); S.silver-=n; d.paid+=n;
    if(d.paid>=d.amount-0.01){ d.paid=d.amount; addRep(d.to,15); log(`${d.who}への借金を返しきった！`);
      openModal(`<h3>返済完了！</h3><p>${d.who}への借金をすべて返した。粘土板の借用証は割られ、${cityName(d.to)}でのあなたの名は大いに上がった。</p><div class="choices"><button class="btn" data-a="ok">やった！</button></div>`,()=>closeModal()); return; }
    draw();
  });
  draw();
}

// ---------- 金貸し（ナディートゥ） ----------
const BORROWER_NAMES=['ウトゥ・シャマシュ','イリ・イッディナム','ヌール・アヤ','シン・マギル','ワラド・シン','アウィル・イリ','ベーレシュヌ','リビト・イシュタル','イブニ・アムル','タリブム'];
const BORROWER_JOBS=['大麦畑の小作人','パン屋','織物職人','ロバ引き','香油売り','船乗り','若い商人','れんが職人'];
function openLend(){
  if(!G.borrowers) G.borrowers=[0,1,2].map(()=>{ const risk=[0.05,0.12,0.25][Math.floor(Math.random()*3)]; return { name:pick(BORROWER_NAMES), job:pick(BORROWER_JOBS), amount:[10,20,30,50,80][Math.floor(Math.random()*5)], term:Math.random()<0.5?180:360, risk }; });
  const draw=(msg)=>{
    const act=S.loans.filter(L=>!L.done);
    $('#modalBox').innerHTML=`<h3>僧院（ガグム）での金貸し</h3>
      <p>${msg||'ナディートゥは自分の持参金を貸して利子を得ることができた。銀の利子は年2割と決まっている。'}</p>
      <div class="box"><h4>借りたい人</h4>${G.borrowers.map((b,i)=>b.taken?'':`<div class="kv" style="margin:4px 0"><span>${b.name}（${b.job}）<br><span class="muted">${fmtS(b.amount)}を${b.term}日 ／ 信用：${b.risk<0.1?'<span class="good">高い</span>':b.risk<0.2?'ふつう':'<span class="bad">あやしい</span>'}</span></span>
        <button class="btn small" data-a="lend" data-i="${i}" ${S.silver>=b.amount?'':'disabled'}>貸す（利子 ${fmtS(b.amount*0.2*b.term/360)}）</button></div>`).join('')||'今日はもういない'}</div>
      <div class="box"><h4>貸している銀</h4>${act.length?act.map(L=>`<div>${L.name}：${fmtS(L.amount)}（返済 ${dateStr(L.due)}）</div>`).join(''):'なし'}</div>
      <p class="muted">返済の日が来ると、旅の途中でも僧院に銀が届く。返せない人もいる。</p>
      <div class="choices"><button class="btn light" data-a="close">もどる</button></div>`; renderTop(); };
  openModal('',(a,d)=>{
    if(a==='close'){ closeModal(); return; }
    if(a==='lend'){ const b=G.borrowers[+d.i]; if(S.silver<b.amount) return; S.silver-=b.amount; b.taken=true;
      S.loans.push({ name:b.name, amount:b.amount, due:S.day+b.term, rate:0.2*b.term/360, risk:b.risk, done:false });
      log(`${b.name}に${fmtS(b.amount)}を貸した`); gainXP('scr',1); draw(`粘土板に契約を書き、証人ふたりの前で${b.name}に銀を量って渡した。`); }
  });
  draw();
}

function openPrices(){
  const cs=CITY_IDS.filter(c=>S.known[c]);
  let h=`<h3>相場表（知っている値段）</h3><p class="muted">行った町と、うわさで聞いた町の相場（1単位あたりのシェケル、仲値）。日がたつほど当てにならない。<span class="cheap">緑</span>＝安い、<span class="dear">赤</span>＝高い。</p>
    <div style="overflow-x:auto"><table class="mk"><tr><th>町</th><th>いつ</th>${GOOD_IDS.map(g=>`<th>${GOODS[g].name}<br><span style="font-size:11px">/${GOODS[g].unit}</span></th>`).join('')}</tr>`;
  for(const c of cs){ const K=S.known[c];
    h+=`<tr><td class="l"><b>${cityName(c)}</b>${c===S.loc?'（いま）':''}</td><td>${S.day-K.day===0?'今日':(S.day-K.day)+'日前'}${K.exact?'':'<br><span class="muted">うわさ</span>'}</td>`+
      GOOD_IDS.map(g=>{ const r=K.p[g]/GOODS[g].base; return `<td class="${r<0.85?'cheap':r>1.2?'dear':''}">${fmtP(K.p[g])}</td>`; }).join('')+'</tr>'; }
  h+=`</table></div>${cs.length<3?'<p>まだ知っている町が少ない。旅をしたり、酒場でうわさを聞いたりしよう。</p>':''}<div class="choices"><button class="btn" data-a="close">閉じる</button></div>`;
  openModal(h,()=>closeModal());
}
function assets(){ let v=S.silver+S.donkeys*18; for(const g in S.cargo) v+=S.cargo[g]*GOODS[g].base; for(const d of S.debts) v-=d.amount-d.paid; for(const L of S.loans) if(!L.done) v+=L.amount; return v+(S.houses?houseValue():0); }
function openStatus(){
  const O=ORIGINS[S.origin];
  const reps=CITY_IDS.filter(c=>S.rep[c]>12).sort((a,b)=>S.rep[b]-S.rep[a]).slice(0,6).map(c=>`${cityName(c)} ${Math.round(S.rep[c])}`).join('、');
  openModal(`<h3>${S.name}</h3><p>${O.name}・${S.gender==='f'?'女性':'男性'}・${S.age}歳</p>
    <div class="box"><h4>力</h4>${Object.keys(SKILL_NAME).map(k=>`<div class="kv"><span>${SKILL_NAME[k]}</span><span>${'●'.repeat(S.skills[k])}${'○'.repeat(5-S.skills[k])}</span></div>`).join('')}
    <div class="muted">旅のできごとや取引で経験を積むと上がる。</div></div>
    <div class="box"><h4>財産</h4><div class="kv"><span>銀</span><span>${fmtS(S.silver)}</span></div><div class="kv"><span>財産の合計（借金を引いた見積もり）</span><b>${fmtS(assets())}</b></div>
    <div class="kv"><span>これまでのもうけ</span><span>${fmtS(S.stats.profit)}</span></div><div class="kv"><span>旅の回数</span><span>${S.stats.trips}回</span></div></div>
    <div class="box"><h4>信用のある町</h4>${reps||'まだない'}</div>
    <div class="box"><h4>とくい</h4>${O.perk}</div>
    <div class="box"><h4>一族</h4>${S.family.house}　${S.family.gen}代目${S.family.spouse?`・${S.gender==='f'?'夫':'妻'} ${S.family.spouse.name}`:''}・子ども${liveKids().length}人${companions().length?`（旅の仲間 ${companions().map(m=>m.name).join('、')}）`:''}</div>
    <div class="choices"><button class="btn" data-a="close">閉じる</button></div>`,()=>closeModal());
}
function openLog(){ openModal(`<h3>粘土板の記録</h3><div class="loglist" style="max-height:60vh">${S.log.map(x=>`<div>${x}</div>`).join('')}</div><div class="choices"><button class="btn" data-a="close">閉じる</button></div>`,()=>closeModal()); }
function openGlossary(){ openModal(`<h3>用語</h3>${GLOSSARY.map(([k,v])=>`<div class="box"><h4>${k}</h4>${v}</div>`).join('')}
  <div class="box"><h4>品物の単位</h4>${GOOD_IDS.map(g=>`<div>${GOODS[g].name}：1${GOODS[g].unit} … ${GOODS[g].note}</div>`).join('')}</div>
  <div class="choices"><button class="btn" data-a="close">閉じる</button></div>`,()=>closeModal()); }

// ===================================================================
// ここから下：RPG風の画面（歩く・町・会話）
// ===================================================================
function isWinterNow(){ return S && isWinter(); }
function addDelay(d){ if(d>0) passDays(d); }
function passDays(n){ for(let i=0;i<n;i++){ worldDay(); dailyNeeds(S.voyage?S.voyage.mode:'land', curEvType()); } }
const VW=320, VH=240, SCALE=3;
const scr=$('#screen'), sctx=scr.getContext('2d');
const view=mkCv(VW,VH), vctx=view.getContext('2d');
const DIRV=[[0,1],[-1,0],[1,0],[0,-1]]; // 下 左 右 上

// ---------- 会話の窓 ----------
function stripTags(t){ return String(t).replace(/<[^>]+>/g,''); }
function dialog(name,text,choices){ return new Promise(res=>{ G.dlg={ name, text:stripTags(text), choices:choices||null, shown:0, sel:0, res }; renderDlg(); }); }
function renderDlg(){
  const el=$('#dlg'), D=G.dlg; if(!D){ el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const full=D.shown>=D.text.length;
  let h=(D.name?`<div class="name">${D.name}</div>`:'')+`<div class="txt">${D.text.slice(0,Math.floor(D.shown))}</div>`;
  if(full && D.choices) h+=`<div class="ch">${D.choices.map((c,i)=>`<div data-i="${i}" class="${i===D.sel?'sel':''}">${typeof c==='string'?c:c.label+(c.hint?`<small>― ${c.hint}</small>`:'')}</div>`).join('')}</div>`;
  if(full && !D.choices) h+=`<div class="more">▼</div>`;
  el.innerHTML=h;
}
function dlgConfirm(i){
  const D=G.dlg; if(!D) return;
  if(D.shown<D.text.length){ D.shown=D.text.length; renderDlg(); return; }
  if(D.choices){ const k=i!=null?i:D.sel; G.dlg=null; renderDlg(); D.res(k); }
  else { G.dlg=null; renderDlg(); D.res(); }
}
$('#dlg').addEventListener('click',e=>{ const c=e.target.closest('[data-i]'); dlgConfirm(c?+c.dataset.i:null); });

// 順番に処理する仕事（できごと・知らせ）
function enqueue(fn){ G.tasks.push(fn); if(!G.running) runTasks(); }
async function runTasks(){ G.running=true; while(G.tasks.length){ const f=G.tasks.shift(); try{ await f(); }catch(e){ console.error(e); } } G.running=false; G.actors=[]; updateHUD(); }
function busy(){ return !!(G.dlg||G.modal||G.running); }

// ---------- 状態の切りかえ ----------
function curEvType(){ if(S.voyage) return S.voyage.mode==='sea'?'sea':'river'; if(S.loc) return 'land'; return T_EVTYPE[tAt(G.pl.x,G.pl.y)]; }
function nearestCity(x,y){ let b=null,bd=1e9; for(const id of CITY_IDS){ const [cx,cy]=cityTile(id); const d=(cx-x)**2+(cy-y)**2; if(d<bd){ bd=d; b=id; } } return b; }

function dailyNeeds(mode,type){
  const need=provPerDay(type==='desert'?'desert':'land',mode);
  if(S.prov>=need){ S.prov-=need; S.hunger=0; }
  else { S.prov=0; S.hunger=(S.hunger||0)+1; if(S.hunger===1){ toast('糧食が尽きた！'); log('糧食が尽きた'); }
    if(Math.random()<0.3){ if(S.donkeys>0&&Math.random()<0.6){ toast('飢えと渇きでロバが倒れた…'); loseDonkeys(1); } else if(S.drivers+S.guards>0){ if(S.guards>0) S.guards--; else S.drivers--; toast('飢えに耐えかねて、ひとりが隊を去った'); log('飢えでひとりが去った'); } } }
  const w=wagesPerDay();
  if(w>0){ if(S.silver>=w) S.silver-=w; else { if(S.guards>0) S.guards--; else if(S.drivers>0) S.drivers--; toast('給金が払えず、ひとりが去った'); log('給金が払えず、ひとりが去った'); } }
  if(S.escort>0) S.escort--;
}
function fieldDay(){
  worldDay(); dailyNeeds(S.voyage?S.voyage.mode:'land', curEvType()); S.stats.days++; companionGrow();
  maybeEvent(); royalField();
}
function maybeEvent(){
  let x,y,mode='land',type;
  if(S.voyage){ mode=S.voyage.mode; type=mode==='sea'?'sea':'river'; const near=S.voyage.to; x=cityTile(near)[0]; y=cityTile(near)[1]; }
  else { x=G.pl.x; y=G.pl.y; type=T_EVTYPE[tAt(x,y)]; }
  const nc=nearestCity(x,y);
  const danger=dangerAt(nc)*(S.escort>0?0.5:1);
  let p=0.07+(danger-1)*0.03; if(mode==='boat') p*=0.5; if(mode==='land'){ if(roadAt(x,y)) p*=0.85; else p*=1.25; } if(S.ties&&S.ties.nomad) p*=0.85;
  if(Math.random()>p) return;
  const dest=S.target&&S.target!==nc?S.target:nc;
  const c={ type, mode, danger, month:monthNow(), dest };
  const bm=(S.blessing>0?0.5:1)*(S.origin==='naditu'?0.85:1);
  const list=EVENTS.map(e=>({ e, w:Math.max(0,e.w(c))*(e.bad?bm:1) })).filter(q=>q.w>0);
  let tot=list.reduce((a,q)=>a+q.w,0); if(!tot) return; let k=Math.random()*tot;
  for(const q of list){ k-=q.w; if(k<=0){ showEvent(q.e,c); return; } }
}
const EVENT_ACTORS={ raiders:['bandit','bandit','bandit'], lion:['@lion'], nomads:['@tent','nomad'], caravan:['merchant','@donkey'], official:['official','soldier'],
  pilgrim:['priest'], omen:['seer'], trader:['merchant','@donkey'], thief:['bandit'], army:['soldier','soldier','soldier','soldier'], stray:['@donkey'], sick:[], tablet:[] };
function showEvent(e,c){
  enqueue(async()=>{
    const ev=e.run(c); const ch=ev.choices.filter(q=>q.show===undefined||q.show);
    // 登場する者を画面に出す
    if(!S.voyage){ const acts=EVENT_ACTORS[e.id]||[]; const [dx,dy]=DIRV[G.pl.dir];
      const mid=(acts.length-1)/2; G.actors=acts.map((a,i)=>({ kind:a, x:G.pl.x+dx*3+(dy?Math.round(i-mid):0), y:G.pl.y+dy*3+(dx?Math.round(i-mid):0), dir:[3,2,1,0][G.pl.dir] })); }
    const idx=await dialog(ev.title, ev.text, ch.map(q=>({label:q.label,hint:q.hint})));
    const res=ch[idx].act(); log(ev.title+'：'+stripTags(res));
    updateHUD();
    await dialog(ev.title, res);
    G.actors=[];
  });
}

// ---------- 世界（フィールド） ----------
function placeOnWorld(x,y,dir=0){ G.pl={ x,y,px:x*TS,py:y*TS,dir,moving:false,t:0,fx:x,fy:y }; resetFollowers(); }
function resetFollowers(){ G.fol=[]; const n=followerCount(); for(let i=0;i<n;i++) G.fol.push({ x:G.pl.x,y:G.pl.y,px:G.pl.px,py:G.pl.py,fx:G.pl.x,fy:G.pl.y,dir:G.pl.dir }); }
function followerKinds(){ const k=[]; if(S.family) for(const m of companions().slice(0,2)) k.push(memberLook(m)); for(let i=0;i<Math.min(4,S.donkeys);i++) k.push('@d'+i); for(let i=0;i<Math.min(2,S.guards);i++) k.push('guard'); if(S.drivers>0) k.splice(Math.min(2,k.length),0,'driver'); return k; }
function followerCount(){ return S.pos.mode==='world'? followerKinds().length : 0; }
function exitTown(){
  const id=S.loc, [cx,cy]=cityTile(id);
  let spot=null;
  for(let r=2;r<8&&!spot;r++) for(const [dx,dy] of [[0,r],[1,r],[-1,r],[r,0],[-r,0],[0,-r],[r,r],[-r,r]]){ const x=cx+dx,y=cy+dy; if(tAt(x,y)!==T.sea && !cityAtTile(x,y)){ spot=[x,y]; break; } }
  S.loc=null; S.pos={ mode:'world' }; G.town=null; placeOnWorld(spot[0],spot[1],0); S.lastCity=id; save(); updateHUD();
}
function enterCity(id){
  const v=cargoValueBase(), tax=+(v*tollRate(id)).toFixed(1);
  if(tax>0.05) payOrGoods(tax);
  recordKnown(id); S.visited[id]=true; addRep(id,1);
  S.loc=id; S.voyage=null; S.pos={ mode:'town' }; enterTownMap(id);
  log(`${cityName(id)}に着いた${tax>0.05?`（通行税 ${fmtS(tax)}）`:''}`);
  G.borrowers=null; save(); updateHUD();
  enqueue(async()=>{ await dialog('', `${cityName(id)}${S.ruined[id]?'（廃墟）':''}に着いた。${tax>0.05?`\n門の役人に通行税 ${fmtS(tax)} を払った。`:''}`); });
}
function walkable(x,y){ return tAt(x,y)!==T.sea; }
function stepCost(x,y){
  const t=tAt(x,y); let c=roadAt(x,y)? (t===T.river?0.25:0.2) : T_COST[t];
  if(S.drivers<needDrivers()) c*=1.3;
  if((t===T.mount||t===T.snow) && isWinter()) c*=1.4;
  if((t===T.desert||t===T.stony) && S.origin==='amurru') c*=0.85;
  if(loadRatio()>0.9) c*=1.1;
  return c; }
function tryMove(dir){
  const P=G.pl; P.dir=dir; const [dx,dy]=DIRV[dir], nx=P.x+dx, ny=P.y+dy;
  if(S.pos.mode==='world'){
    if(!walkable(nx,ny)) return false;
    if(cargoKg()>capacity()){ if(!G.warnHeavy){ G.warnHeavy=true; toast('荷が重すぎて進めない！　メニューの「持ち物」で荷を見直そう'); setTimeout(()=>G.warnHeavy=false,2500); } return false; }
  } else { if(!townWalkable(nx,ny)) return false; }
  // 後ろの者がついてくる
  for(let i=G.fol.length-1;i>=0;i--){ const f=G.fol[i], lead=i===0?P:G.fol[i-1]; f.fx=f.x; f.fy=f.y; const tx=lead.x, ty=lead.y; if(tx!==f.x||ty!==f.y){ f.dir= tx>f.x?2:tx<f.x?1:ty>f.y?0:3; } f.x=tx; f.y=ty; }
  P.fx=P.x; P.fy=P.y; P.x=nx; P.y=ny; P.moving=true; P.t=0;
  return true;
}
function onStepDone(){
  const P=G.pl;
  if(S.pos.mode==='world'){
    S.dayFrac=(S.dayFrac||0)+stepCost(P.x,P.y);
    while(S.dayFrac>=1){ S.dayFrac-=1; fieldDay(); }
    const c=cityAtTile(P.x,P.y); if(c){ enterCity(c); return; }
    const st=siteAtTile(P.x,P.y); if(st){ G.keys={}; enqueue(()=>visitSite(st)); }
    if(followerCount()!==G.fol.length) resetFollowers();
  } else {
    if(G.town.grid[P.y][P.x]==='G'){ if(G.town.palace){ leavePalace(); return; } exitTown(); return; }
  }
  updateHUD();
}

// ---------- 船の旅 ----------
function voyageOptions(id){
  const out=[];
  for(const r of ROUTES){ if(r.t==='sea'&&(r.a===id||r.b===id)) out.push({ to:r.a===id?r.b:r.a, mode:'sea', r, days:r.d });
    if(r.t==='river'&&r.a===id) out.push({ to:r.b, mode:'boat', r, days:Math.ceil(r.d*0.5) }); }
  return out.map(o=>({ ...o, fee:legFee(o.r,o.mode) }));
}
function startVoyage(o){
  S.silver-=o.fee; log(`${cityName(S.loc)}から${o.mode==='sea'?'船':'川舟'}で${cityName(o.to)}へ（${fmtS(o.fee)}）`);
  S.voyage={ from:S.loc, to:o.to, mode:o.mode, days:o.days, done:0, t:0 }; S.loc=null; S.pos={ mode:'voyage' }; G.town=null; S.stats.trips++; save(); updateHUD();
}
function voyagePath(V){
  if(G.voyPathFor===V) return G.voyPath;
  const [ax,ay]=cityTile(V.from), [bx,by]=cityTile(V.to), want=V.mode==='sea'?T.sea:T.river, W=WORLD;
  const ok=(x,y)=>{ const t=tAt(x,y), c=cityAtTile(x,y); return t===want || (V.mode==='sea'&&t===T.river) || c===V.from || c===V.to; };
  const prev=new Map(), q=[[ax,ay]]; prev.set(ay*W.w+ax,-1); let found=false;
  while(q.length){ const [x,y]=q.shift(); if(Math.abs(x-bx)<=1&&Math.abs(y-by)<=1){ prev.set('end',y*W.w+x); found=true; break; }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){ const nx=x+dx, ny=y+dy, k=ny*W.w+nx; if(prev.has(k)||!ok(nx,ny)) continue; prev.set(k,y*W.w+x); q.push([nx,ny]); } }
  let path=[[ax,ay],[bx,by]];
  if(found){ path=[[bx,by]]; let k=prev.get('end'); while(k!==-1&&k!==undefined){ path.unshift([k%W.w,(k/W.w)|0]); k=prev.get(k); } }
  G.voyPathFor=V; G.voyPath=path; return path;
}
function voyagePos(V){ const P=voyagePath(V), f=Math.min(1,(V.done+V.t)/V.days)*(P.length-1), i=Math.min(P.length-2,Math.floor(f)), r=f-i;
  return [(P[i][0]+(P[i+1][0]-P[i][0])*r)*TS,(P[i][1]+(P[i+1][1]-P[i][1])*r)*TS]; }
function voyageTick(dt){
  const V=S.voyage; V.t+=dt*(G.keys.shift?2:1)*1.1;
  while(V.t>=1 && S.voyage && !busy()){ V.t-=1; V.done++; fieldDay(); if(V.done>=V.days){ const to=V.to; S.voyage=null; enterCity(to); return; } }
}

// ---------- 町 ----------
const TOWN_TEMPLATE=[
'########################',
'#HHHH,,,TTTTTTTT,,,HHHH#',
'#HHHH,,,TTTTTTTT,,,HHHH#',
'#HDHH,,,TTTTTTTT,,,HHDH#',
'#,,,,,,,TTTTDTTT,,,,,,,#',
'#,P,,,,,,,,,.,,,,,,,P,,#',
'#HHHH,,...........,HHHH#',
'#HHHH,,.MM..MM....,HHHH#',
'#HHDH,,...........,HDHH#',
'#,,,,,,..MM...W...,,,,,#',
'#,P,,,,...........,,,P,#',
'#FFFFF,,,,,.,,,,,,HHHHH#',
'#F,,,F,,,,,.,,,,,,HHHHH#',
'#F,,,F,P,,,.,,,,P,HHDHH#',
'#F,,,,,,,,,.,,,,,,,,,,,#',
'#,,,,,,,,,,.,,,,,,,~~~,#',
'#,,,,,,,,,,.,,,,,,,~~~,#',
'###########G############'];
const FOLK_LINES=[
  '「この町では、銀は天びんで量って払うんだ。重りをごまかす商人には気をつけな」',
  '「ハンムラビ王って知ってるかい？　バビロンの王さまさ。まだ若いが、なかなかのやり手らしい」',
  '「大麦の取り入れが終わると、どの町も少しにぎやかになるね」',
  '「アムルの人たちは、もとは羊を連れて草原を渡ってきたんだよ。いまじゃ王さまもアムル人さ」',
  '「粘土板の手紙は、粘土の封筒に入れて送るんだ。封を割らなきゃ読めないから、ごまかせないのさ」',
  '「砂漠の道では水が命だよ。糧食は多めに持っていきな」',
  '「借りた銀は年に2割、大麦なら3割3分の利子。これは昔からの決まりだ」',
  '「神殿の書記は、星や羊の肝臓で神々の考えを読むんだってさ」',
  '「道をはずれて近道しようとすると、迷ったり、悪いやつに出会ったりするもんだ」',
];
function enterTownMap(id){
  const C=CITIES[id], pal=townPalOf(C.scene), boats=voyageOptions(id).length>0, ruined=!!S.ruined[id];
  const K=townKindOf(id), SP=K.spots, src=K.grid||TOWN_TEMPLATE;
  const grid=src.map(r=>r.split('')), w=grid[0].length, h=grid.length;
  if(!K.grid&&!boats) for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(grid[y][x]==='~') grid[y][x]=',';
  if(ruined){ const r=rnd32(5); for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){ const ch=grid[y][x]; if((ch==='H'||ch==='T')&&r()<0.35) grid[y][x]='R'; } }
  HOUSE_SPOT=SP.house; PALACE_GATE=SP.palace;
  const npcs=[];
  const add=(x,y,look,role,label,dir=0)=>npcs.push({ x,y,px:x*TS,py:y*TS,fx:x,fy:y,look,role,label,dir,moving:false,t:0 });
  const at=(k,look,role,label)=>{ const p=SP[k]; add(p[0],p[1],look,role,label,p[2]||0); };
  SP.market.forEach(m=>add(m[0],m[1],'merchant','market',m[3]||null,m[2]||0));
  if(!ruined){
    at('prep','trader','prep','隊商の親方'); at('tavern','tavern','tavern','酒場'); at('inn','inn','inn','宿'); at('temple','priest','temple','神殿');
    const debt=S.debts.find(d=>d.to===id&&d.paid<d.amount);
    if(S.origin==='naditu'&&id==='sippar') at('lend','lender','lend','僧院');
    else if(debt) at('lend','lender','debt','金貸し');
    else at('lend','folk2','folk',null);
    at('seer','seer','seer','占い師'); at('official','official','official'); at('match','folk2','match','仲人');
  } else { at('prep','trader','prep','隊商の親方'); at('inn','inn','inn','宿'); }
  if(boats) at('boat','boatman','boat','船着き場');
  famInit(); houseNpc(id,add); royalInit(); if(kingOf(id)) add(PALACE_GATE[0],PALACE_GATE[1],'guard','palace','王宮');
  if(S.family.home===id){ const F=S.family, spots=SP.family; let i=0;
    if(F.spouse) { const [x,y]=spots[i++]; add(x,y,F.spouse.look||'folk2','spouse',F.spouse.name); }
    for(const m of F.members){ if(m.out||m.inCaravan||m.agentAt||i>=spots.length) continue; const [x,y]=spots[i++]; add(x,y,memberLook(m),'kin',m.name); npcs[npcs.length-1].mid=m.id; } }
  const r=rnd32(id.length*31+S.day%7);
  const nw=ruined?1:(K===TOWN_KINDS.capital?7:4);
  for(let i=0;i<nw;i++){ let x,y,k=0; do{ x=1+((r()*(w-2))|0); y=4+((r()*(h-6))|0); k++; }while(k<80&&((grid[y][x]!==','&&grid[y][x]!=='.')||npcs.some(n=>n.x===x&&n.y===y))); add(x,y,pick(['folk1','folk2','folk3','child']),'folk',null,(r()*4)|0); npcs[npcs.length-1].wander=true; }
  G.town={ id, grid, pal, npcs, w, h, zig:SP.zig, pen:SP.pen, gate:SP.gate, ship:boats?SP.ship:null, kind:K.name };
  const [sx,sy]=SP.spawn;
  G.pl={ x:sx,y:sy,px:sx*TS,py:sy*TS,dir:3,moving:false,t:0,fx:sx,fy:sy }; G.fol=[];
}
function townWalkable(x,y){ const Tn=G.town; if(x<0||y<0||x>=Tn.w||y>=Tn.h) return false; const ch=Tn.grid[y][x]; if(!(ch===','||ch==='.'||ch==='G'||ch==='B')) return false;
  if(Tn.npcs.some(n=>n.x===x&&n.y===y)) return false; return true; }
function npcAt(x,y){ return G.town&&G.town.npcs.find(n=>n.x===x&&n.y===y); }
function talk(){
  if(busy()) return;
  const P=G.pl, [dx,dy]=DIRV[P.dir];
  if(S.pos.mode!=='town') return;
  let n=npcAt(P.x+dx,P.y+dy);
  if(!n){ const ch=G.town.grid[P.y+dy]&&G.town.grid[P.y+dy][P.x+dx]; if(ch==='M') n=npcAt(P.x+dx*2,P.y+dy*2); }
  if(!n) return;
  n.dir=[3,2,1,0][P.dir];
  enqueue(()=>npcTalk(n));
}
const ROLE_NAME={ palace:'王宮の門番', king:'王', court:'王宮の書記', guardx:'兵', estate:'家の売り手', house:'商館', match:'仲人の老女', spouse:'家族', kin:'家族', market:'市場の商人', prep:'隊商の親方', tavern:'酒場の女主人', inn:'宿の主人', temple:'神官', boat:'船頭', lend:'僧院の書記', debt:'金貸し', seer:'占い師（バールー）', official:'王の役人', folk:'町の人' };
async function npcTalk(n){
  const id=S.loc, nm=ROLE_NAME[n.role];
  switch(n.role){
    case 'market': { const k=await dialog(nm,`いらっしゃい！ ${cityName(id)}の市場へようこそ。${S.ruined[id]?'……と言っても、見てのとおりのありさまだがね。':'何をお求めで？'}`,['売り買いする','相場の話を聞く','やめる']);
      if(k===0) openMarket(); else if(k===1){ const rs=S.rumors.filter(x=>x.until>S.day&&x.c===id); await dialog(nm, rs.length?`いま${cityName(id)}では、${rs.map(x=>GOODS[x.g].name+(x.up?'が品うすで値上がり中':'がだぶついて値下がり中')).join('、')}だよ。`:'いまは落ち着いたもんだ。よくとれる品は安く、遠くから来る品は高い。それだけさ。'); } break; }
    case 'prep': { const k=await dialog(nm,'ロバ、ロバ引き、護衛、それに糧食。旅のしたくなら任せておきな。',['したくをする','やめる']); if(k===0) openPrep(); break; }
    case 'tavern': openTavern(); break;
    case 'inn': openInn(); break;
    case 'temple': openTemple(); break;
    case 'lend': { const k=await dialog(nm,'シャマシュの僧院へようこそ。',['金貸しをする','養女を迎える','やめる']); if(k===0) openLend(); if(k===1) await adoptTalk(); break; }
    case 'match': await matchmakerTalk(); break;
    case 'estate': await estateTalk(); break;
    case 'palace': await palaceGateTalk(); break;
    case 'king': await kingTalk(n); break;
    case 'court': await dialog(nm, pick(['王の前では、まず深く頭をさげるのだ。','王の依頼を果たし続ければ、御用商人に取り立てられることもある。','御用商人になれば、この町の通行税は払わずにすむ。うらやましいことだ。'])); break;
    case 'guardx': await dialog('兵', '……。'); break;
    case 'house': await houseTalk(n); break;
    case 'spouse': case 'kin': await familyTalk(n); break;
    case 'debt': { await dialog(nm,'おや、借りた銀を返しに来たのかい？'); openDebt(); break; }
    case 'seer': { const k=await dialog(nm,'羊の肝臓に、神々の考えが書いてある。銀2シェケルで、商いの吉凶を読んでしんぜよう。',[{label:'占ってもらう（2シェケル）'},'やめる']);
      if(k===0){ if(S.silver<2){ await dialog(nm,'銀が足りぬようじゃな。'); break; } S.silver-=2; updateHUD(); await dialog(nm,'……ふむ。'+stripTags(bestTip())); } break; }
    case 'boat': { const opts=voyageOptions(id);
      const k=await dialog(nm, opts.some(o=>o.mode==='sea')?'海へ出るなら、わしの船に乗りな。ロバも積んでやるよ。':'川を下るなら舟が速いぞ。歩くより何倍も早く着く。', [...opts.map(o=>({label:`${cityName(o.to)}へ（約${o.days}日・${fmtS(o.fee)}）`})),'やめる']);
      if(k<opts.length){ const o=opts[k]; if(S.silver<o.fee){ await dialog(nm,'銀が足りないね。'); break; } if(cargoKg()>capacity()+200){ await dialog(nm,'そんなに積んだら沈んじまう！'); break; }
        await dialog(nm,`よし、${cityName(o.to)}へ出発だ！`); startVoyage(o); } break; }
    case 'official': { if(await royalOfficial()) break; const C=CITIES[id]; await dialog(nm, C.king?`ここは${C.king}王の治める町だ。通行税はきちんと払ってもらうぞ。`:`この町の通行税は、荷の値打ちの${Math.round(tollRate(id)*1000)/10}%だ。信用のある商人なら少しまけてやる。`); break; }
    default: { const lines=[...FOLK_LINES, `「${CITIES[id].desc}」……って、よそから来た人はみんな言うね`];
      const news=NEWS.slice(0,S.newsIdx); if(news.length) lines.push(`「聞いたかい？　${news[news.length-1].title}……世の中どうなるんだろうね」`);
      await dialog(nm, pick(lines)); }
  }
}

// ---------- 入力 ----------
G.keys={};
const KEYMAP={ ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right' };
addEventListener('keydown',e=>{
  if(!S||$('#game').classList.contains('hidden')) return;
  if(e.target.tagName==='INPUT') return;
  const k=KEYMAP[e.code];
  if(G.modal){ if(e.code==='Escape'||e.code==='KeyX'){ const b=$('#modalBox [data-a=close]'); if(b) b.click(); else if(G.modalEsc) G.modalEsc(); } return; }
  if(G.dlg){ const D=G.dlg;
    if(k==='up'&&D.choices){ D.sel=(D.sel+D.choices.length-1)%D.choices.length; renderDlg(); }
    if(k==='down'&&D.choices){ D.sel=(D.sel+1)%D.choices.length; renderDlg(); }
    if(['KeyZ','Enter','Space'].includes(e.code)) dlgConfirm();
    e.preventDefault(); return; }
  if(k){ G.keys[k]=true; e.preventDefault(); }
  if(e.code==='ShiftLeft'||e.code==='ShiftRight') G.keys.shift=true;
  if(['KeyZ','Enter','Space'].includes(e.code)){ talk(); e.preventDefault(); }
  if(e.code==='KeyX'||e.code==='Escape') openMenu();
  if(e.code==='KeyM') openMapWin();
});
addEventListener('keyup',e=>{ const k=KEYMAP[e.code]; if(k) G.keys[k]=false; if(e.code.startsWith('Shift')) G.keys.shift=false; });
addEventListener('blur',()=>{ G.keys={}; });
document.querySelectorAll('#pad button').forEach(b=>{
  const k=b.dataset.k;
  b.addEventListener('pointerdown',e=>{ e.preventDefault(); if(k==='ok'){ if(G.dlg) dlgConfirm(); else talk(); } else if(k==='menu'){ if(!busy()) openMenu(); } else { if(G.dlg&&G.dlg.choices&&(k==='up'||k==='down')){ const D=G.dlg; D.sel=(D.sel+(k==='up'?D.choices.length-1:1))%D.choices.length; renderDlg(); } else G.keys[k]=true; } });
  b.addEventListener('pointerup',()=>{ if(KEYMAP_REV[k]) G.keys[k]=false; }); b.addEventListener('pointerleave',()=>{ if(KEYMAP_REV[k]) G.keys[k]=false; });
});
const KEYMAP_REV={up:1,down:1,left:1,right:1};
$('#screen').addEventListener('click',()=>{ if(G.dlg) dlgConfirm(); });

// ---------- 動き ----------
function updateMove(dt){
  if(!S||busy()) return;
  if(S.pos.mode==='voyage'){ voyageTick(dt); return; }
  const P=G.pl; if(!P) return;
  const dur=(G.keys.shift?0.085:0.16)*(S.pos.mode==='town'?0.9:1);
  if(P.moving){
    P.t+=dt/dur; const f=Math.min(1,P.t);
    P.px=(P.fx+(P.x-P.fx)*f)*TS; P.py=(P.fy+(P.y-P.fy)*f)*TS;
    for(const o of G.fol){ o.px=(o.fx+(o.x-o.fx)*f)*TS; o.py=(o.fy+(o.y-o.fy)*f)*TS; }
    if(P.t>=1){ P.moving=false; P.px=P.x*TS; P.py=P.y*TS; for(const o of G.fol){ o.fx=o.x; o.fy=o.y; o.px=o.x*TS; o.py=o.y*TS; } onStepDone(); }
  }
  if(!P.moving && !busy()){
    const d=G.keys.down?0:G.keys.left?1:G.keys.right?2:G.keys.up?3:-1;
    if(d>=0){ if(!tryMove(d)){ /* 向きだけ変える */ } }
  }
  // 町の人がうろうろ
  if(G.town) for(const n of G.town.npcs){
    if(n.moving){ n.t+=dt/0.3; const f=Math.min(1,n.t); n.px=(n.fx+(n.x-n.fx)*f)*TS; n.py=(n.fy+(n.y-n.fy)*f)*TS; if(n.t>=1){ n.moving=false; n.fx=n.x; n.fy=n.y; } }
    else if(n.wander && Math.random()<dt*0.5){ const d=(Math.random()*4)|0, [dx,dy]=DIRV[d]; n.dir=d; const nx=n.x+dx, ny=n.y+dy;
      if(townWalkable(nx,ny) && !(G.pl.x===nx&&G.pl.y===ny) && ny>=5){ n.fx=n.x; n.fy=n.y; n.x=nx; n.y=ny; n.moving=true; n.t=0; } }
  }
}

// ---------- 描画 ----------
function walkFrame(o,moving){ return moving? (Math.floor((o.px+o.py)/8)%2) : 2; }
function drawSprite(kind,dir,frame,x,y){
  if(kind.startsWith('@d')) vctx.drawImage(getDonkey(dir,frame===2?0:frame,+kind.slice(2)),x,y);
  else if(kind==='@donkey') vctx.drawImage(getDonkey(dir,0,-1),x,y);
  else if(kind==='@lion') vctx.drawImage(getLion(Math.floor(performance.now()/300)%2),x,y);
  else if(kind==='@tent') vctx.drawImage(getTent(),x-8,y-4);
  else vctx.drawImage(getPerson(kind,dir,frame),x,y);
}
function heroLook(){ return heroLookFor(); }
function render(){
  const tnow=performance.now()/1000;
  vctx.imageSmoothingEnabled=false;
  let camX, camY, labels=[];
  if(S.pos.mode==='voyage'){
    const V=S.voyage, [wx,wy]=voyagePos(V);
    camX=wx-VW/2+8; camY=wy-VH/2+8;
    drawWorld(camX,camY,tnow,labels,[{ y:wy+16, draw:()=>vctx.drawImage(getBoat(),Math.round(wx-8-camX),Math.round(wy-8-camY+Math.sin(tnow*3))) }]);
  } else if(S.pos.mode==='world'){
    const P=G.pl; camX=P.px-VW/2+8; camY=P.py-VH/2+8;
    const objs=[];
    const ms=P.moving;
    objs.push({ y:P.py+16, draw:()=>drawSprite(heroLook(),P.dir,walkFrame(P,ms),Math.round(P.px-camX),Math.round(P.py-camY)) });
    const kinds=followerKinds();
    G.fol.forEach((o,i)=>{ if(o.x===P.x&&o.y===P.y&&!ms) return; objs.push({ y:o.py+16-0.01*i, draw:()=>drawSprite(kinds[i]||'@d0',o.dir,ms?walkFrame(o,true):2,Math.round(o.px-camX),Math.round(o.py-camY)) }); });
    for(const a of (G.actors||[])) objs.push({ y:a.y*TS+16, draw:()=>drawSprite(a.kind,a.dir,Math.floor(tnow*3)%2,a.x*TS-camX,a.y*TS-camY) });
    drawWorld(camX,camY,tnow,labels,objs);
  } else {
    drawTown(tnow,labels);
  }
  sctx.imageSmoothingEnabled=false;
  sctx.drawImage(view,0,0,VW*SCALE,VH*SCALE);
  // 名札（くっきり描く）
  sctx.font='bold 15px "Hiragino Kaku Gothic ProN",sans-serif'; sctx.textAlign='center';
  for(const L of labels){ const x=L.x*SCALE, y=L.y*SCALE; sctx.lineWidth=4; sctx.strokeStyle='rgba(10,10,40,.95)'; sctx.strokeText(L.t,x,y); sctx.fillStyle=L.c||'#fff'; sctx.fillText(L.t,x,y); }
  sctx.textAlign='left';
  if(S.pos.mode==='world'&&isWinter()){ sctx.fillStyle='rgba(200,220,255,.08)'; sctx.fillRect(0,0,scr.width,scr.height); }
}
function drawWorld(camX,camY,tnow,labels,objs){
  camX=Math.round(camX); camY=Math.round(camY);
  const x0=Math.floor(camX/TS)-1, y0=Math.floor(camY/TS)-1, x1=x0+VW/TS+3, y1=y0+VH/TS+3;
  const wf=Math.floor(tnow*2)%4;
  for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++){
    const t=tAt(x,y), sx=x*TS-camX, sy=y*TS-camY, h=hash2(x,y);
    let img;
    if(t===T.sea||t===T.river){ img=roadAt(x,y)&&t===T.river?TILE.bridge:TILE[t][wf]; }
    else if(roadAt(x,y) && t!==T.mount && t!==T.snow){ img=TILE.road[(h*2)|0]; }
    else { const v=TILE[t]; img=v[(h*v.length)|0]; }
    vctx.drawImage(img,sx,sy);
    if(t===T.sea||t===T.river){ // 岸の泡
      vctx.fillStyle='#d8e8ff';
      if(tAt(x,y-1)>1) vctx.fillRect(sx,sy,16,1); if(tAt(x,y+1)>1) vctx.fillRect(sx,sy+15,16,1);
      if(tAt(x-1,y)>1) vctx.fillRect(sx,sy,1,16); if(tAt(x+1,y)>1) vctx.fillRect(sx+15,sy,1,16);
    } else if(roadAt(x,y) && (t===T.mount||t===T.snow)){ vctx.fillStyle='#b08a50'; vctx.fillRect(sx+5,sy+11,6,5); }
    if(!roadAt(x,y) && !cityAtTile(x,y)){
      if((t===T.green||t===T.coast)&&h>0.955) vctx.drawImage(TILE.bush,sx,sy);
      if((t===T.green||t===T.alluv)&&h<0.035) objs.push({ y:sy+camY+16, draw:()=>vctx.drawImage(TILE.palm,sx,sy-16) });
      if(t===T.coast&&h<0.03) objs.push({ y:sy+camY+16, draw:()=>vctx.drawImage(TILE.olive,sx,sy-16) });
      if((t===T.desert||t===T.stony||t===T.plat)&&h>0.975) vctx.drawImage(TILE.rock,sx,sy);
      if(t===T.marsh&&h>0.6) vctx.drawImage(TILE.reed,sx,sy);
    }
  }
  // 町
  for(const id of CITY_IDS){ const [cx,cy]=cityTile(id); const sx=(cx-1)*TS-camX, sy=(cy-1)*TS-camY;
    if(sx<-60||sy<-60||sx>VW+20||sy>VH+20) continue;
    objs.push({ y:(cy+2)*TS, draw:()=>{ vctx.drawImage(cityCv(id),sx,sy); if(S.ruined[id]){ vctx.fillStyle='rgba(30,20,10,.45)'; vctx.fillRect(sx,sy,48,48); } } });
    labels.push({ x:sx+24, y:sy-3, t:cityName(id)+(S.ruined[id]?'（廃墟）':''), c:S.target===id?'#ffe060':'#fff' }); }
  drawSites(camX,camY,labels,objs);
  objs.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
}
function drawTown(tnow,labels){
  const Tn=G.town, P=G.pl, pal=Tn.pal;
  let camX=Math.round(Math.max(0,Math.min(Tn.w*TS-VW,P.px-VW/2+8))), camY=Math.round(Math.max(0,Math.min(Tn.h*TS-VH,P.py-VH/2+8)));
  vctx.fillStyle='#000'; vctx.fillRect(0,0,VW,VH);
  const fam=ch=>ch==='H'||ch==='D'?'H':ch;
  const objs=[];
  for(let y=0;y<Tn.h;y++) for(let x=0;x<Tn.w;x++){
    const ch=Tn.grid[y][x], below=y+1<Tn.h? fam(Tn.grid[y+1][x])!==fam(ch) : true;
    const sx=x*TS-camX, sy=y*TS-camY; if(sx<-16||sy<-16||sx>VW||sy>VH+32) continue;
    vctx.drawImage(townTile(pal,ch,below,x*7+y*13),sx,sy);
    if(ch==='P'){ const tr=pal.tr==='palm'?TILE.palm:pal.tr==='olive'?TILE.olive:TILE.tree; objs.push({ y:(y+1)*TS, draw:()=>vctx.drawImage(tr,sx,sy-16) }); }
  }
  if(Tn.palace) drawPalaceDeco(camX,camY,objs);
  // ジッグラト（メソポタミアの町）
  const sc=CITIES[Tn.id].scene;
  if(!Tn.palace && Tn.zig && ['meso','mari','river','north','assur','elam'].includes(sc) && !S.ruined[Tn.id]){
    const bx=Tn.zig[0]*TS-camX, by=Tn.zig[1]*TS-camY;
    const tier=(x,y,w,h,c1,c2)=>{ vctx.fillStyle=c1; vctx.fillRect(bx+x,by+y,w,h); vctx.fillStyle=c2; vctx.fillRect(bx+x,by+y+h-4,w,4); for(let i=x;i<x+w;i+=6){ vctx.fillRect(bx+i,by+y+h-10,1,6);} };
    tier(0,22,128,42,'#c89058','#8a5a2a'); tier(14,8,100,20,'#d8a066','#9a6a34'); tier(30,-6,68,18,'#e8b878','#a87a40');
    vctx.fillStyle='#3a6ac0'; vctx.fillRect(bx+48,by-14,32,10); vctx.fillStyle='#f0e0b0'; vctx.fillRect(bx+48,by-16,32,3);
    vctx.fillStyle='#a87040'; vctx.fillRect(bx+58,by-4,12,68); vctx.fillStyle='#c08850'; for(let i=0;i<68;i+=4) vctx.fillRect(bx+58,by-4+i,12,1);
    vctx.fillStyle='#2a1a0c'; vctx.fillRect(bx+60,by+50,8,14);
  }
  if(Tn.ship){ const [bx,by]=Tn.ship; objs.push({ y:(by+1)*TS, draw:()=>vctx.drawImage(getBoat(),bx*TS-camX,by*TS-camY-6+Math.round(Math.sin(tnow*2)*1.5)) }); }
  // 人
  objs.push({ y:P.py+16, draw:()=>drawSprite(heroLook(),P.dir,walkFrame(P,P.moving),Math.round(P.px-camX),Math.round(P.py-camY)) });
  for(const n of Tn.npcs){ objs.push({ y:n.py+16, draw:()=>drawSprite(n.look,n.dir,n.moving?walkFrame(n,true):2,Math.round(n.px-camX),Math.round(n.py-camY)) });
    if(n.label) labels.push({ x:n.px-camX+8, y:n.py-camY-2, t:n.label, c:'#ffe9a0' }); }
  // ロバ小屋のロバ
  if(!Tn.palace) for(let i=0;i<Math.min(3,S.donkeys);i++){ const [x,y]=Tn.pen[i]; objs.push({ y:(y+1)*TS-1, draw:()=>drawSprite('@d'+i,i%2?1:2,2,x*TS-camX,y*TS-camY) }); }
  objs.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
  labels.push({ x:(Tn.palace?11:Tn.gate[0])*TS-camX+8, y:(Tn.h-1)*TS-camY-2, t:Tn.palace?'王宮を出る':'町の外へ', c:'#c8d0ff' });
}

// ---------- 情報の窓（左上） ----------
const DIR8=['東','南東','南','南西','西','北西','北','北東'];
function updateHUD(){
  if(!S) return;
  const d=dateOf(S.day), per=persons()+S.donkeys*0.5;
  const kg=cargoKg(), cap=capacity(), nd=needDrivers();
  $('#hud').innerHTML=`前${d.y}年 ${MONTHS[d.m]}月${d.d}日（${SEASON_OF(d.m)}）<br>
    <span class="silver">銀 ${fmtS(S.silver)}</span>　糧食 ${Math.floor(S.prov)}<span class="${S.prov<per*3?'warn':''}">（${Math.floor(S.prov/per)}日分）</span><br>
    ロバ${S.donkeys}・ロバ引き${S.drivers}${S.drivers<nd?'<span class="warn">（不足）</span>':''}・護衛${S.guards}　荷 <span class="${kg>cap?'warn':''}">${Math.round(kg)}/${cap}kg</span>
    ${S.blessing>0?`<br><span style="color:#b8ffb8">神々の加護 あと${S.blessing}日</span>`:''}`;
  const tg=$('#target');
  if(S.target && S.pos.mode==='world'){
    const [tx,ty]=cityTile(S.target), dx=tx-G.pl.x, dy=ty-G.pl.y, dist=Math.hypot(dx,dy);
    const a=Math.round(Math.atan2(dy,dx)/(Math.PI/4)); const dir=DIR8[(a+8)%8];
    tg.innerHTML=`目的地：${cityName(S.target)}<br>${dist<2?'すぐそこ':`${dir}へ　約${Math.max(1,Math.round(dist*0.24))}日`}`; tg.classList.remove('hidden');
  } else if(S.pos.mode==='voyage'){ tg.innerHTML=`${S.voyage.mode==='sea'?'船':'川舟'}で${cityName(S.voyage.to)}へ<br>あと${S.voyage.days-S.voyage.done}日`; tg.classList.remove('hidden'); }
  else tg.classList.add('hidden');
}
function renderAll(){ updateHUD(); }
function renderTop(){ updateHUD(); }

// ---------- 地図の窓 ----------
function openMapWin(){
  if(busy()) return;
  openModal(`<h3>地図</h3><p class="muted">町をクリックすると「目的地」になり、左上に方角と日数が出ます。道（茶色の線）を歩くと速く、安全です。</p>
    <canvas class="mapcv" id="mapcv" width="900" height="720"></canvas>
    <div class="choices"><button class="btn" data-a="clear">目的地を消す</button><button class="btn" data-a="close">閉じる</button></div>`, a=>{
      if(a==='close'){ cancelAnimationFrame(G.mapAnim); closeModal(); }
      if(a==='clear'){ S.target=null; }
    });
  const cv=$('#mapcv');
  const pos=()=>{ if(S.pos.mode==='world') return [G.pl.x,G.pl.y]; if(S.loc) return cityTile(S.loc); if(S.voyage){ const [ax,ay]=cityTile(S.voyage.from),[bx,by]=cityTile(S.voyage.to),f=S.voyage.done/S.voyage.days; return [ax+(bx-ax)*f,ay+(by-ay)*f]; } return [0,0]; };
  const loop=()=>{ if(!$('#mapcv')) return; const [px,py]=pos(); drawOverview(cv,{ px,py, target:S.target, known:S.known }); G.mapAnim=requestAnimationFrame(loop); };
  loop();
  cv.addEventListener('click',e=>{ const r=cv.getBoundingClientRect(); const x=(e.clientX-r.left)/r.width*MAP.w, y=(e.clientY-r.top)/r.height*MAP.h;
    let best=null,bd=6; for(const id of CITY_IDS){ const [cx,cy]=cityTile(id); const d=Math.hypot(cx-x,cy-y); if(d<bd){ bd=d; best=id; } }
    if(best){ S.target=best; toast(`目的地を${cityName(best)}にした`); updateHUD(); } });
}

// ---------- 持ち物 ----------
function openItems(){
  const draw=()=>{ const cg=Object.keys(S.cargo);
    $('#modalBox').innerHTML=`<h3>持ち物</h3><div class="mk-head"><span>銀 ${fmtS(S.silver)}</span><span>荷 ${Math.round(cargoKg())}/${capacity()}kg</span></div>
    <table class="mk"><tr><th>品物</th><th>数</th><th>重さ</th><th>平均の買値</th><th></th></tr>
    ${cg.map(g=>`<tr><td class="l">${GOODS[g].name}</td><td>${S.cargo[g]}${GOODS[g].unit}</td><td>${Math.round(S.cargo[g]*GOODS[g].kg)}kg</td><td>${fmtP(S.cost[g]||0)}</td><td><button class="btn small light" data-a="drop" data-g="${g}">1つ捨てる</button></td></tr>`).join('')||'<tr><td colspan="5">積み荷はない</td></tr>'}
    <tr><td class="l">糧食</td><td>${Math.floor(S.prov)}</td><td>${Math.round(S.prov*0.5)}kg</td><td>—</td><td><button class="btn small light" data-a="dropp">10捨てる</button></td></tr></table>
    <div class="choices"><button class="btn" data-a="close">閉じる</button></div>`; updateHUD(); };
  openModal('',(a,d)=>{ if(a==='close') closeModal(); if(a==='drop'){ removeCargo(d.g,1); draw(); } if(a==='dropp'){ S.prov=Math.max(0,S.prov-10); draw(); } });
  draw();
}


// ---------- メニュー ----------
function openMenu(){
  if(busy()) return;
  openModal(`<h3>メニュー</h3><div class="choices">
    <button class="btn" data-a="items">持ち物</button>
    <button class="btn" data-a="map">地図（M）</button>
    <button class="btn" data-a="prices">相場表</button>
    <button class="btn" data-a="status">主人公</button>
    <button class="btn" data-a="log">粘土板の記録</button>
    <button class="btn" data-a="family">一族</button>
    <button class="btn" data-a="letters">手紙</button>
    <button class="btn" data-a="royal">王宮</button>
    <button class="btn" data-a="sound">音の設定</button>
    <button class="btn" data-a="glossary">用語</button>
    <button class="btn" data-a="save">保存する</button>
    <button class="btn light" data-a="title">タイトルにもどる（保存してから）</button>
    <button class="btn light" data-a="close">とじる（X）</button></div>`, a=>{
      if(a==='close'){ closeModal(); return; }
      if(a==='save'){ save(); toast('粘土板に書きとめた（保存しました）'); closeModal(); return; }
      if(a==='title'){ save(); closeModal(); showTitle(); return; }
      closeModal();
      ({ items:openItems, map:openMapWin, prices:openPrices, status:openStatus, log:openLog, glossary:openGlossary, family:openFamily, letters:openLetters, royal:openRoyal, sound:openSound })[a]();
    });
}

// ---------- セーブ ----------
function save(){ if(!S) return; if(S.pos&&S.pos.mode==='world'&&G.pl){ S.pos.x=G.pl.x; S.pos.y=G.pl.y; S.pos.dir=G.pl.dir; } try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){} }
function loadSave(){ try{ const t=localStorage.getItem(SAVE_KEY); const s=t?JSON.parse(t):null; return s&&s.pos?s:null; }catch(e){ return null; } }

// ---------- 画面の大きさ ----------
function fit(){ const W=innerWidth, H=innerHeight-24; const k=Math.max(1,Math.min(W/VW, H/VH)); const w=Math.floor(VW*k), h=Math.floor(VH*k);
  scr.style.width=w+'px'; scr.style.height=h+'px'; $('#wrap').style.setProperty('--u',(k)+'px'); }
addEventListener('resize',fit);

// ---------- メインループ ----------
function frame(ts){
  const dt=Math.min(0.05,(ts-(G.last||ts))/1000); G.last=ts; auTick();
  if(S && !$('#game').classList.contains('hidden')){
    if(G.dlg && G.dlg.shown<G.dlg.text.length){ G.dlg.shown+=dt*45; renderDlg(); dlgBlip(); }
    updateMove(dt);
    render();
    if(S.pos.mode==='voyage' && Math.floor(ts/400)!==G.lastHud){ G.lastHud=Math.floor(ts/400); updateHUD(); }
  }
  requestAnimationFrame(frame);
}

// ---------- タイトル ----------
const TITLE_HTML=document.querySelector('.title-box').innerHTML;
function showTitle(){
  document.querySelector('.title-box').innerHTML=TITLE_HTML;
  $('#game').classList.add('hidden'); $('#title').classList.remove('hidden');
  const sv=loadSave();
  $('#titleBtns').innerHTML=(sv?`<button class="btn" id="tContinue">続きから（${sv.name}・${dateStr(sv.day)}）</button>`:'')+`<button class="btn" id="tNew">はじめから</button>`;
  if(sv) $('#tContinue').onclick=()=>{ S=sv; migrate(); startGame(false); };
  $('#tNew').onclick=chooseOrigin;
}
function migrate(){ famInit(); houseInit(); royalInit(); S.seen=S.seen||{}; S.rumors=S.rumors||[]; S.loans=S.loans||[]; S.escort=S.escort||0; S.dayFrac=S.dayFrac||0; }
function chooseOrigin(){
  let sel=null;
  const box=document.querySelector('.title-box');
  box.innerHTML=`<h2 style="margin:0 0 4px;color:#ffe9a0">出自をえらぶ</h2><div class="muted">前1780年。バビロンにはハンムラビ王、マリには北の大王シャムシ・アダドの子が君臨している。</div>
    <div class="origin-grid">${Object.keys(ORIGINS).map(k=>{ const O=ORIGINS[k]; return `<div class="origin-card" data-o="${k}"><canvas width="16" height="16" data-look="${k==='naditu'?'lender':k}"></canvas><div><h3>${O.name}</h3><p>${O.desc}</p><p class="perk">とくい：${O.perk}</p>
      <p class="skills">はじめ：${CITIES[O.start].name}・銀${O.silver}・ロバ${O.donkeys}頭 ／ ${Object.keys(SKILL_NAME).map(s=>SKILL_NAME[s]+O.skills[s]).join(' ')}</p></div></div>`; }).join('')}</div>
    <div class="row"><label>名前 <input type="text" id="pname" maxlength="14"></label><button class="btn go" id="pstart" disabled>この人生で始める</button><button class="btn light" id="pback">もどる</button></div>`;
  box.querySelectorAll('canvas[data-look]').forEach(c=>{ c.getContext('2d').drawImage(getPerson(c.dataset.look,0,2),0,0); });
  box.querySelectorAll('.origin-card').forEach(el=>el.onclick=()=>{ box.querySelectorAll('.origin-card').forEach(x=>x.classList.remove('sel')); el.classList.add('sel'); sel=el.dataset.o; $('#pname').value=ORIGINS[sel].defName; $('#pstart').disabled=false; });
  $('#pback').onclick=showTitle;
  $('#pstart').onclick=()=>{ if(!sel) return; const nm=$('#pname').value.trim()||ORIGINS[sel].defName; S=newState(sel,nm); famInit(); houseInit(); royalInit(); S.pos={ mode:'town' }; S.escort=0; S.dayFrac=0; recordKnown(S.loc); S.visited[S.loc]=true;
    log(`${nm}、${CITIES[S.loc].name}にて商いをはじめる`); startGame(true); };
}
function startGame(isNew){
  $('#title').classList.add('hidden'); $('#game').classList.remove('hidden'); fit();
  G.tasks=[]; G.running=false; G.dlg=null; G.actors=[]; G.keys={};
  if(S.pos.mode==='town') enterTownMap(S.loc);
  else if(S.pos.mode==='world') placeOnWorld(S.pos.x,S.pos.y,S.pos.dir||0);
  updateHUD();
  if(isNew){
    const O=ORIGINS[S.origin];
    enqueue(async()=>{
      await dialog('', `前${START_YEAR}年、${CITIES[S.loc].name}。\n${O.desc}`);
      if(S.origin==='naditu') await dialog('アマト・シャマシュ', `弟のブル・シャマシュ、あなたに隊商を任せます。旅先から粘土板の手紙で知らせてちょうだい。`);
      await dialog('', `目標：${O.goal}`);
      await tutAsk();
    });
    save();
  }
}

// ---------- 起動 ----------
addEventListener("DOMContentLoaded",()=>{ buildWorld(); buildTiles(); buildSites(); showTitle(); fit(); requestAnimationFrame(frame); });
