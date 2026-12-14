// Commercial properties and a national basketball competition. Money in 万円.
const clubTitles=['コメッツ','スパークス','セイルズ','ポラリス','アローズ','オービッツ','ミスト','パイロッツ','ライズ','ピークス','スワンズ','タイド']
const clubMarks=['CO','SP','SA','PO','AR','OR','MI','PI','RI','PE','SW','TI']
function assets(){
 const c=offices()
 if(c.invest)return c.invest
 c.invest={buildings:[],sold:{},team:-1,deal:null,champions:[],
 league:cityNames.map((name,r)=>({r,name:name+clubTitles[r],color:cityTint[r],title:clubMarks[r],
 talent:52+(r*21+5)%28,fans:48+(r*17+9)%33,arena:450+(r*31%6)*60,
 w:0,l:0,diff:0,ticket:2400,budget:[1,0,1,2,0,1,2,1,0,1,0,1][r],youth:false,last:[]}))}
 // Complete elapsed fixtures in the current season when an old save is opened.
 const k=fiscal().k
 for(let i=4;i<k&&i<=46;i+=2)sportsWeek(i,g.week-k+i+1)
 return c.invest
}
function buildings(){return offices().invest?.buildings||[]}
function freehold(id){return buildings().find(v=>v.id===id)}
function schoolRent(b){return !b.big&&!b.fc&&freehold(b.id)?0:b.rent}
function mortgages(){return sum(buildings(),t=>t.loan)}
function bookAssets(){return sum(buildings(),t=>t.cost)+(offices().invest?.deal?.cost||0)}
function investmentEquity(){
 const a=offices().invest
 if(!a)return 0
 return sum(a.buildings,v=>buildingPrice(v.id)-v.loan)+(a.team>=0?clubValue(a.league[a.team]):0)
}
function buildingPrice(id){
 const a=areas[id],t=freehold(id),cycle=offices().index[a.region]
 const multiplier=1+(cycle-100)*.004+Math.sin((g.week+id*7)/36)*.032
 return round(a.rent*(235+a.demand*.67)*multiplier*(1-.012*(2-(t?.let??initialLet(id)))-Math.max(0,70-(t?.condition??80))*.001))
}
function anchor(id){
 const b=networkSchool(id),r=occupant(estate(id,false))
 if(b&&!b.big)return {own:!b.fc,name:b.fc?'FC加盟校':'自社校',rent:b.rent}
 if(r)return {own:false,name:brands[r.id],rent:r.rent}
 return {own:false,name:'募集区画',rent:0}
}
function initialLet(id){return 1+Number((id*7+Math.floor(g.week/13))%4!==0)}
function propertyTerms(id,down){
 const cost=buildingPrice(id),fee=Math.ceil(cost*.028),loan=Math.floor(cost*(100-down)/100)
 const rate=round((2.8+Math.max(0,100-offices().index[areas[id].region])*.03+(hard()?.65:0)-talent(2)*.006)*100)/100
 const letCount=initialLet(id)
 return {id,cost,fee,loan,rate,paid:cost-loan+fee,installment:loan/180,let:letCount,condition:72+id%23,tariff:100,born:g.week,net:0,history:[]}
}
function buildingFlow(t){
 const a=areas[t.id],user=anchor(t.id),market=a.rent
 const income=t.let*market*.84*t.tariff/100+(user.own?0:user.rent)
 const saved=user.own?user.rent:0
 const ops=a.rent*(.39+.004*(100-t.condition))
 const interest=t.loan*t.rate/1200,repay=Math.min(t.loan,t.installment)
 return {income,saved,ops,interest,repay,net:income-ops-interest,cash:income-ops-interest-repay+saved}
}
function buyBuilding(id,down){
 if(!areas[id]||g.loss||freehold(id)||![25,50,100].includes(down)||assets().sold[id]>g.week)return false
 const t=propertyTerms(id,down)
 if(t.paid>g.cash)return false
 charge(t.cost-t.loan,areas[id].name+'のビル取得自己資金',null)
 charge(t.fee,'取得諸費用','other');buildings().push(t);return true
}
function repairBuilding(id){
 const t=freehold(id),cost=areas[id].rent*2
 if(!t||t.condition>85||g.cash<cost||g.loss)return false
 t.condition=100;charge(cost,areas[id].name+'ビルを修繕','facility')
 return true
}
function sellAsset(cash,cost,loan,name){
 if(g.loss||cash-loan+g.cash<0)return false
 charge(loan-cash,name+'の売却・残債精算',null)
 journal('assetGain',cash-cost);g.pendingCosts=(g.pendingCosts||0)+cost-cash
 return true
}
function sellBuilding(id){
 const t=freehold(id);if(!t)return false
 if(!sellAsset(Math.floor(buildingPrice(id)*.97),t.cost,t.loan,areas[id].name+'ビル'))return false
 const a=assets();a.buildings=a.buildings.filter(v=>v!==t);a.sold[id]=g.week+13;return true
}
function rentWeek(t,flow){
 const m=portion(),income=flow.income*m,ops=flow.ops*m,interest=flow.interest*m,repay=Math.min(t.loan,t.installment*m)
 t.loan=Math.max(0,t.loan-repay)
 if(t.loan<.00001)t.loan=0
 const profit=income-ops-interest
 journal('rental',income);journal('facility',ops);journal('mortgage',interest)
 t.net+=profit
 t.history.push(profit);if(t.history.length>26)t.history.shift()
 if(period(g.week+1)!==period()){
  const was=t.let
  t.condition=Math.max(0,t.condition-1.2)
  const price=t.tariff-offices().index[areas[t.id].region]
  const vacate=clamp(.036+price*.006+Math.max(0,70-t.condition)*.003,.01,.55)
  const fill=clamp(.26-price*.009-(80-t.condition)*.002,.015,.64)
  t.let+=bin(2-was,fill)-bin(was,vacate)
  if(t.let!==was)post(areas[t.id].name+'ビル・'+(t.let>was?'入居決定':'退去通知'),'上階の入居は'+t.let+' / 2区画。募集賃料は相場の'+t.tariff+'%。','buildingDesk',[t.id],!t.let,'estate',g.week+1)
  if(t.condition<60&&t.condition>=58.8)post(areas[t.id].name+'ビルの修繕時期','建物の劣化で退去リスクが上がっています。','buildingDesk',[t.id],true,'estate',g.week+1)
 }
 return {profit,income,repay}
}
const squadCost=[31,48,76],squadLabel=['育成中心','バランス','即戦力補強']
function clubReach(r){
 const a=offices().invest
 if(!a||a.team!==r)return 0
 const t=a.league[r]
 return .02+t.fans/800+(t.youth?.055:0)
}
function clubValue(t){
 const appeal=areas[hub[t.r]].demand
 const current=t.w+t.l,form=(t.w+Math.max(0,t.diff)*.0315)+(t.previous||0)*(1-current/22)
 return round(520+13*t.talent+18*t.fans+7*appeal+19*form)
}
function rankings(){
 return assets().league.slice().sort((a,b)=>b.w-a.w||b.diff-a.diff||a.r-b.r)
}
function buyClub(r){
 const a=assets(),t=a.league[r]
 if(!t||a.team>=0||g.loss||a.ban>g.week)return false
 const cost=clubValue(t),fee=Math.ceil(cost*.04)
 if(g.cash<cost+fee)return false
 charge(cost,t.name+'の経営権取得',null);charge(fee,'リーグ加入・移管費','other')
 a.team=r;a.deal={cost,from:g.week,net:0,record:[],crowd:0}
 return true
}
function sellClub(){
 const a=assets(),t=a.league[a.team]
 if(!t||!sellAsset(Math.floor(clubValue(t)*.94),a.deal.cost,0,t.name))return false
 t.budget=1;t.ticket=2400;t.youth=false
 a.team=-1;a.deal=null;a.ban=g.week+13;return true
}
function matchups(j){
 const ring=[0,...Array.from({length:11},(_,i)=>1+(i+j)%11)]
 return Array.from({length:6},(_,i)=>((j>=11)!==!!((j%11+i)%2))?[ring[11-i],ring[i]]:[ring[i],ring[11-i]])
}
function gameWeek(k=fiscal().k){return k>=4&&k<=46&&k%2===0?(k-4)/2:-1}
function nextMatch(r){
 for(let j=0;j<=52;j++){
  const n=gameWeek((fiscal().k+j)%52)
  if(n<0)continue
  const pair=matchups(n).find(v=>v.includes(r))
  return {home:pair[0]===r,other:assets().league[pair[0]===r?pair[1]:pair[0]],wait:j}
 }
}
function clubBudget(t){
 const payroll=squadCost[t.budget]+(t.youth?5:0)+8
 const sponsor=5+t.fans*.103+t.w*.13
 const crowd=Math.min(t.arena,round(t.arena*clamp(t.fans/100+.07-(t.ticket-2300)*.00019,.15,1)))
 return {payroll,sponsor,crowd,gate:crowd*t.ticket/10000}
}
function sportsWeek(k=fiscal().k,w=g.week+1){
 const a=assets(),team=a.league[a.team],n=gameWeek(k)
 const budget=team&&clubBudget(team)
 let gate=0,sponsor=team?budget.sponsor*portion():0,spend=team?budget.payroll*portion():0
 if(n>=0){
  for(const [hi,vi] of matchups(n)){
   const home=a.league[hi],away=a.league[vi],cash=clubBudget(home)
   const crowd=clamp(round(cash.crowd*(.79+Math.random()*.42)),0,home.arena)
   const score=t=>round(48+t.talent*.32+[-5,0,7][t.budget]+Math.random()*22)
   const h=score(home)+3,v=score(away)+(Math.random()<.2?3:0),hs=h===v?h+2:h
   for(const t of [home,away]){
    const host=t===home,other=host?away:home,diff=host?hs-v:v-hs
    t.diff+=diff;t[diff>0?'w':'l']++
    t.fans=clamp(t.fans+(diff>0?1.65:-1.64)+(t.youth?.54:0)-(host?Math.max(0,t.ticket-2700)/1100:0),24,98)
    const result={w,host,r:other.r,for:host?hs:v,against:host?v:hs,crowd}
    t.last.unshift(result);t.last.length=Math.min(22,t.last.length)
    if(t===team){
     if(host){gate=crowd*t.ticket/10000;a.deal.crowd+=crowd}
     post(t.name+' '+result.for+' – '+result.against+' '+other.name,(host?'ホーム':'アウェー')+'戦。観客'+crowd+'人。今季'+t.w+'勝'+t.l+'敗。','clubPage',[t.r],false,'firm',w)
    }
   }
  }
  if(n===21){
   const table=rankings()
   a.champions.unshift({w,name:table[0].name,owned:table[0]===team});a.champions.length=Math.min(15,a.champions.length)
   if(team){
    const rank=table.indexOf(team)+1,prize=[140,80,45][rank-1]||0
    sponsor+=prize
    post('リーグ最終順位は'+rank+'位',team.name+'は'+team.w+'勝'+team.l+'敗。賞金'+prize+'万円。','clubPage',[team.r],true,prize?'profit':'firm',w)
   }
  }
 }
 if(team){
  journal('gate',gate);journal('sponsor',sponsor);journal('sports',spend)
  const net=gate+sponsor-spend
  a.deal.net+=net;a.deal.record.push(net);if(a.deal.record.length>52)a.deal.record.shift()
 }
 if(k===51)for(const t of a.league){
  t.talent=clamp(round(t.talent*.81+11+(t.youth?7:0)+[0,2,3][t.budget]+Math.random()*5-2),40,90)
  if(t!==team)t.budget=t.w<9?2:t.w>15?0:1
  t.previous=t.w+Math.max(0,t.diff)*.0315
  t.w=0;t.l=0;t.diff=0;t.last=[]
 }
 return {profit:gate+sponsor-spend,sales:gate+sponsor}
}
function assetWeek(){
 const result=sportsWeek()
 let repay=0
 for(const t of buildings()){
  const v=rentWeek(t,buildingFlow(t));repay+=v.repay;result.profit+=v.profit;result.sales+=v.income
 }
 return {...result,repay}
}

