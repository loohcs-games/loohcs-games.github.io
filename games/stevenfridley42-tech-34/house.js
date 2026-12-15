// ===== 商館（町の家・倉庫・代理人・粘土板の手紙） =====
let HOUSE_SPOT=[20,14]; // 家の前（右下の家の戸口）
function houseInit(){ if(!S.houses) S.houses={}; if(!S.letters) S.letters=[]; }
function housePrice(c){ return CITIES[c].big?180:70; }
function houseUpkeep(c){ return CITIES[c].big?3:1; }
function stockKg(H){ let k=0; for(const g in H.stock) k+=H.stock[g]*GOODS[g].kg; return k; }
function stockText(H){ return cargoText(H.stock)||'なし'; }
function agentMember(A){ return A&&A.kind==='kin'?S.family.members.find(m=>m.id===A.mid):null; }
function agentNeg(A){ const m=agentMember(A); return m?m.skills.neg:A.neg; }
function houseValue(){ houseInit(); let v=0; for(const c in S.houses){ const H=S.houses[c]; v+=housePrice(c)*0.8+H.silver; for(const g in H.stock) v+=H.stock[g]*GOODS[g].base; } return v; }

function sendLetter(c,from,text){
  S.letters.unshift({ day:S.day, city:c, from, text, read:false }); if(S.letters.length>60) S.letters.length=60;
  if(S.loc!==c) toast(`${cityName(c)}から粘土板の手紙が届いた（メニュー「手紙」）`);
}

// 毎月：代理人が働く
function housesMonthly(){
  houseInit();
  for(const c in S.houses){
    const H=S.houses[c], A=H.agent; if(!A) continue;
    const nm=A.name;
    // 給金
    if(A.kind==='hire'){ if(H.silver>=A.wage){ H.silver-=A.wage; A.unpaid=0; } else { A.unpaid=(A.unpaid||0)+1;
      if(A.unpaid>=2){ H.agent=null; sendLetter(c,nm,`給金が2か月も払われないので、やめさせていただきます。`); log(`${cityName(c)}の代理人${nm}がやめた（給金未払い）`); continue; } } }
    if(!H.order) continue;
    const g=H.order.g, G_=GOODS[g], neg=agentNeg(A), honest=A.kind==='kin'?1:A.honest;
    if(S.ruined[c]){ sendLetter(c,nm,`町が荒れはて、市場が開いておりません。`); continue; }
    if(H.order.mode==='buy'){
      const p=unitPrice(c,g)*(1.08-0.012*neg);
      const n=Math.max(0,Math.min(Math.floor(H.silver*0.6/p), Math.floor(S.mk[c][g]-2), Math.ceil(G_.vol*0.25)));
      if(n<=0){ sendLetter(c,nm, H.silver<p?`銀が足りず、${G_.name}を買えません。銀を送ってください。`:`市場に${G_.name}がほとんどありません。`); continue; }
      const cost=n*p, skim=cost*(1-honest)*0.35;
      H.silver=Math.max(0,H.silver-cost-skim); H.skim=(H.skim||0)+skim; S.mk[c][g]-=n;
      H.cost[g]=((H.cost[g]||0)*(H.stock[g]||0)+cost*1)/((H.stock[g]||0)+n); H.stock[g]=(H.stock[g]||0)+n;
      const said=(cost+skim)/n;
      sendLetter(c,nm,`ご主人さまへ。${G_.name}を${n}${G_.unit}、1${G_.unit}あたり${said.toFixed(2)}シェケルで買い入れました。倉庫の銀は残り${fmtS(H.silver)}です。`);
    } else {
      const have=H.stock[g]||0;
      if(have<=0){ sendLetter(c,nm,`倉庫の${G_.name}はすべて売りさばきました。次のご指示を。`); H.order=null; continue; }
      const p=unitPrice(c,g)*(0.92+0.012*neg);
      const n=Math.min(have, Math.ceil(G_.vol*0.3));
      const got=n*p, skim=got*(1-honest)*0.35;
      H.stock[g]-=n; if(H.stock[g]<=0){ delete H.stock[g]; delete H.cost[g]; }
      H.silver+=got-skim; H.skim=(H.skim||0)+skim; S.mk[c][g]+=n; S.stats.profit+=(got-skim)-(H.cost[g]||p)*0;
      sendLetter(c,nm,`ご主人さまへ。${G_.name}を${n}${G_.unit}、1${G_.unit}あたり${((got-skim)/n).toFixed(2)}シェケルで売りました。倉庫の銀は${fmtS(H.silver)}になりました。`);
    }
    // 家族の代理人は交渉の腕が育つ
    const m=agentMember(A); if(m && m.skills.neg<5 && Math.random()<0.04){ m.skills.neg++; toast(`${m.name}の「交渉」が ${m.skills.neg} に上がった`); }
  }
}
function housesYearly(){
  houseInit();
  for(const c in S.houses){ const H=S.houses[c], u=houseUpkeep(c);
    if(H.silver>=u) H.silver-=u; else if(S.silver>=u) S.silver-=u; else { H.silver=0; } }
}

// 町の家の前の人
function houseNpc(id,add){
  houseInit();
  const H=S.houses[id], [x,y]=HOUSE_SPOT;
  if(!H){ if(!S.ruined[id]) add(x,y,'official','estate','家の売り手'); return; }
  const A=H.agent, m=agentMember(A);
  add(x,y, A?(m?memberLook(m):A.look):'folk1', 'house', 'わが商館');
}

async function estateTalk(){
  const id=S.loc, p=housePrice(id), nm='家の売り手';
  const k=await dialog(nm,`この家が空いておりますよ。倉庫つきで、荷も銀も置いておける。代理人を住まわせれば、あなたが旅に出ているあいだも商いができます。\nお値段は ${fmtS(p)}。それに毎年 ${houseUpkeep(id)}シェケルの手入れ代がかかります。`,['家を買う','家のことを聞く','やめる']);
  if(k===1){ await dialog(nm,'家を買う契約は、証人の前で粘土板に書きます。家には「この品を買い集めよ」「売りさばけ」と指示できる代理人を置けます。代理人からは毎月、粘土板の手紙で知らせが届きますよ。ただし……雇い人の中には、帳簿をごまかす者もいますがね。'); return; }
  if(k!==0) return;
  if(S.silver<p){ await dialog(nm,`銀が足りませんな。${fmtS(p)}ご用意ください。`); return; }
  S.silver-=p; S.houses[id]={ silver:0, stock:{}, cost:{}, agent:null, order:null, skim:0, since:S.day };
  addRep(id,5); log(`${cityName(id)}に家（商館）を買った（${fmtS(p)}）`);
  await dialog('', `証人たちの前で、粘土板に売買の契約が書かれた。\n${cityName(id)}に${S.family.house}の商館ができた！`);
  enterTownMap(id); placeNear(HOUSE_SPOT);
  save(); updateHUD();
}

function hireCandidates(){
  const L=[]; for(let i=0;i<3;i++){ const honest=Math.random()<0.6?0.85+Math.random()*0.15:0.3+Math.random()*0.4;
    const neg=1+((Math.random()*4)|0);
    const rep = honest>0.8 ? pick(['まじめだと評判','前の主人の推薦状あり','口数が少ない']) : pick(['口がうまい','前の主人の推薦状あり','身なりがよすぎる','口数が少ない']);
    L.push({ kind:'hire', name:pick(NAMES_M), neg, honest, wage:+(0.5+neg*0.3).toFixed(1), look:pick(['folk1','folk3','merchant','trader']), rep }); }
  return L;
}

// 商館の窓
function openHouse(view){
  const id=S.loc, H=S.houses[id], A=H.agent, m=agentMember(A);
  const kids=liveKids().filter(k=>memberAge(k)>=15&&!k.agentAt&&!k.inCaravan);
  let body='';
  if(view==='hire'){
    if(!G.hireList||G.hireList.city!==id) G.hireList={ city:id, list:hireCandidates() };
    body=`<div class="box"><h4>代理人を選ぶ</h4>
      ${G.hireList.list.map((c,i)=>`<div class="kv"><span>${c.name}（雇い人）　交渉${c.neg}　<span class="muted">${c.rep}</span></span><span>月給 ${c.wage}シェケル <button class="btn small" data-a="dohire" data-i="${i}">雇う</button></span></div>`).join('')}
      ${kids.map(k=>`<div class="kv"><span>${k.name}（家族・${memberAge(k)}歳）　交渉${k.skills.neg}　<span class="muted">身内はごまかさない</span></span><span>給金なし <button class="btn small" data-a="dokin" data-i="${k.id}">任せる</button></span></div>`).join('')}
      </div><p class="muted">雇い人の正直さは、見ただけではわからない。評判はあてになることもならないこともある。</p>
      <div class="choices"><button class="btn light" data-a="back">もどる</button></div>`;
  } else if(view==='order'){
    body=`<div class="box"><h4>指示を出す（粘土板に書いて渡す）</h4>
      <table class="mk"><tr><th class="l">品</th><th>いまの相場</th><th>倉庫</th><th></th></tr>
      ${GOOD_IDS.map(g=>`<tr><td class="l">${GOODS[g].name}</td><td>${unitPrice(id,g).toFixed(2)}</td><td>${H.stock[g]||0}${GOODS[g].unit}</td>
        <td><button class="btn small" data-a="obuy" data-g="${g}">買い集めよ</button> <button class="btn small" data-a="osell" data-g="${g}" ${(H.stock[g]||0)?'':'disabled'}>売りさばけ</button></td></tr>`).join('')}</table></div>
      <p class="muted">代理人は毎月、倉庫の銀や荷を使って少しずつ売り買いし、手紙で知らせてくる。値段は代理人まかせ（交渉の腕しだい）。</p>
      <div class="choices"><button class="btn" data-a="ostop">指示をとりやめる</button><button class="btn light" data-a="back">もどる</button></div>`;
  } else {
    const cg=Object.keys(S.cargo), sg=Object.keys(H.stock);
    body=`<div class="box"><div class="kv"><span>倉庫の銀</span><span class="silver">${fmtS(H.silver)}</span></div>
      <div class="kv"><span>倉庫の荷</span><span>${stockText(H)}</span></div>
      <div class="kv"><span>手元の銀</span><span>${fmtS(S.silver)}</span></div></div>
      <div class="box"><h4>代理人</h4>${A?`${A.name}（${m?'家族':'雇い人'}・交渉${agentNeg(A)}${A.kind==='hire'?`・月給${A.wage}シェケル`:''}）<br>いまの指示：${H.order?`${GOODS[H.order.g].name}を${H.order.mode==='buy'?'買い集めよ':'売りさばけ'}`:'なし'}`:'いない'}</div>
      <div class="box"><h4>銀を預ける・引き出す</h4>
        <button class="btn small" data-a="dep" data-n="10">10預ける</button> <button class="btn small" data-a="dep" data-n="60">1ミナ預ける</button> <button class="btn small" data-a="dep" data-n="all">ぜんぶ預ける</button>
        <button class="btn small" data-a="wd" data-n="10">10引き出す</button> <button class="btn small" data-a="wd" data-n="60">1ミナ引き出す</button> <button class="btn small" data-a="wd" data-n="all">ぜんぶ引き出す</button></div>
      <div class="box"><h4>荷を倉庫へ置く</h4>${cg.length?cg.map(g=>`<button class="btn small" data-a="put" data-g="${g}">${GOODS[g].name}${S.cargo[g]}${GOODS[g].unit}</button>`).join(' '):'<span class="muted">荷がない</span>'}</div>
      <div class="box"><h4>倉庫から荷を出す（積めるだけ）</h4>${sg.length?sg.map(g=>`<button class="btn small" data-a="take" data-g="${g}">${GOODS[g].name}${H.stock[g]}${GOODS[g].unit}</button>`).join(' '):'<span class="muted">倉庫は空</span>'}</div>
      <div class="choices">
        ${A?`<button class="btn" data-a="order">指示を出す</button><button class="btn" data-a="audit">帳簿を調べる</button><button class="btn warn" data-a="fire">代理人をやめさせる</button>`:`<button class="btn" data-a="hire">代理人を置く</button>`}
        <button class="btn light" data-a="close">閉じる</button></div>`;
  }
  openModal(`<h3>${cityName(id)}の商館</h3>${body}`,(a,d)=>{
    if(a==='close'){ closeModal(); save(); return; }
    if(a==='back'){ openHouse(); return; }
    if(a==='hire'||a==='order'){ openHouse(a); return; }
    if(a==='dep'){ const n=d.n==='all'?S.silver:Math.min(S.silver,+d.n); S.silver-=n; H.silver+=n; }
    if(a==='wd'){ const n=d.n==='all'?H.silver:Math.min(H.silver,+d.n); H.silver-=n; S.silver+=n; }
    if(a==='put'){ const g=d.g, n=S.cargo[g]; H.cost[g]=((H.cost[g]||0)*(H.stock[g]||0)+(S.cost[g]||0)*n)/((H.stock[g]||0)+n); H.stock[g]=(H.stock[g]||0)+n; removeCargo(g,n); }
    if(a==='take'){ const g=d.g, n=Math.min(H.stock[g], Math.floor(freeKg()/GOODS[g].kg)); if(n<=0){ toast('もう積めない'); return; }
      addCargo(g,n,H.cost[g]||unitPrice(id,g)); H.stock[g]-=n; if(H.stock[g]<=0){ delete H.stock[g]; delete H.cost[g]; } }
    if(a==='dohire'){ const c=G.hireList.list[+d.i]; H.agent={ ...c }; H.skim=0; G.hireList=null; log(`${cityName(id)}の代理人に${c.name}を雇った`); enterTownMap(id); }
    if(a==='dokin'){ const k=S.family.members.find(x=>x.id===+d.i); k.agentAt=id; k.inCaravan=false; H.agent={ kind:'kin', mid:k.id, name:k.name, honest:1 }; log(`${cityName(id)}の商館を${k.name}に任せた`); enterTownMap(id); }
    if(a==='fire'){ if(m) m.agentAt=null; log(`${cityName(id)}の代理人${A.name}をやめさせた`); H.agent=null; H.order=null; enterTownMap(id); }
    if(a==='obuy'||a==='osell'){ H.order={ g:d.g, mode:a==='obuy'?'buy':'sell' }; toast(`「${GOODS[d.g].name}を${a==='obuy'?'買い集めよ':'売りさばけ'}」と粘土板に書いて渡した`); }
    if(a==='ostop'){ H.order=null; }
    if(a==='audit'){ closeModal(); enqueue(()=>auditHouse(id)); return; }
    updateHUD(); openHouse(a==='obuy'||a==='osell'||a==='ostop'?'order':undefined);
  });
}
async function auditHouse(id){
  const H=S.houses[id], A=H.agent; if(!A) return;
  await dialog('', `${A.name}の帳簿の粘土板を、一枚ずつ読みあわせた……`);
  const skim=H.skim||0;
  if(skim<1){ await dialog('', 'おかしなところは見つからなかった。'); H.skim=0; return; }
  const p=0.3+0.15*S.skills.scr;
  if(Math.random()<p){
    const back=Math.round(skim*0.5*10)/10; H.silver+=back;
    log(`${cityName(id)}の代理人${A.name}のごまかしを見つけた（約${fmtS(skim)}）`);
    await dialog(A.name, 'そ、それは……数え違いでございます……！');
    await dialog('', `帳簿と倉庫の銀が合わない！　${A.name}はおよそ${fmtS(skim)}をくすねていた。\n町の裁きで${fmtS(back)}を取りもどし、${A.name}を追い出した。`);
    H.agent=null; H.order=null; H.skim=0; enterTownMap(id);
  } else {
    await dialog('', 'おかしなところは見つからなかった。……たぶん。\n（読み書きの力が高いほど、ごまかしを見つけやすい）');
  }
  gainXP('scr',1); save();
}

async function houseTalk(n){
  const id=S.loc, H=S.houses[id], A=H.agent;
  if(A){ const unread=S.letters.filter(l=>l.city===id&&!l.read); unread.forEach(l=>l.read=true);
    await dialog(A.name, H.order?`おかえりなさいませ。ご指示どおり、${GOODS[H.order.g].name}を${H.order.mode==='buy'?'買い集めて':'売りさばいて'}おります。`:'おかえりなさいませ。ご指示をお待ちしておりました。'); }
  openHouse();
}

// 手紙の窓
function openLetters(){
  houseInit(); S.letters.forEach(l=>l.read=true);
  openModal(`<h3>粘土板の手紙</h3><div class="loglist">${S.letters.map(l=>`<div><span class="muted">${dateStr(l.day)}　${cityName(l.city)}の${l.from}より</span><br>${l.text}</div>`).join('')||'まだ手紙はない。町に家を買って代理人を置くと、毎月手紙が届く。'}</div>
    <div class="box"><h4>商館の一覧</h4>${Object.keys(S.houses).map(c=>{ const H=S.houses[c]; return `<div class="kv"><span>${cityName(c)}　代理人：${H.agent?H.agent.name:'なし'}${H.order?`（${GOODS[H.order.g].name}を${H.order.mode==='buy'?'買い集め':'売りさばき'}中）`:''}</span><span>銀 ${fmtS(H.silver)}・${stockText(H)}</span></div>`; }).join('')||'<span class="muted">まだない</span>'}</div>
    <div class="choices"><button class="btn" data-a="close">閉じる</button></div>`,()=>closeModal());
}

// 人の前のあいている所に主人公を置く
function placeNear(p){ for(const [dx,dy,d] of [[0,1,3],[-1,0,2],[1,0,1],[0,-1,0]]){ const x=p[0]+dx, y=p[1]+dy; if(townWalkable(x,y)){ Object.assign(G.pl,{ x,y,px:x*TS,py:y*TS,fx:x,fy:y,dir:d }); return; } } }
