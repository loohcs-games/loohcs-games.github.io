// Franchisees operate and pay their own leases, payroll and marketing.
function partners(){return g.partners||[]}
function partner(id){return partners().find(b=>b.id===id)}
function networkSchool(id){return school(id)||partner(id)}
function fcCapacity(){return [0,2,5][offices().office]+(managed(0)?2:0)}
function fcStrain(extra=0){return Math.min(24,Math.max(0,partners().length+extra-fcCapacity())*6)}
function fcCost(b){return b.fc.plus?12:4}
function fcIncome(b){return sum(b.bills)*b.fc.rate/100}
function fcSummary(){
 const list=partners(),royalty=sum(list,fcIncome),support=sum(list,fcCost)+(list.length?10:0)
 return {royalty,support,net:royalty-support,n:sum(list,count)}
}
function applicants(){
 const batch=Math.floor(g.week/8)
 return [0,1,2].map(i=>{
  const key=batch*3+i,t=candidate(48331+key*93929)
  const skill=i===0?89+(t.skill%9):i===1?65+t.skill%14:75+t.skill%10
  const sales=i===0?58+t.sales%15:i===1?86+t.sales%12:73+t.sales%15
  return {key,name:['松岡','三浦','黒田','小川','木村','浜田','原田','横山','星野','奥田','高木','石田'][key%12]+' '+['優','智也','佳奈','拓海','玲','里奈','翔太','浩介','あかり','慧','香織'][key%11],skill,sales,pay:28,cap:[20,25,15][i],fund:[540,580,760][i]+(t.sales%10)*10,type:['元進学塾講師','営業所長出身','地元企業の経営者'][i]}
 }).filter(t=>!g.signed?.includes(t.key))
}
function fcSites(r){
 return areas.filter(a=>a.region===r&&selectable(estate(a.id,false))&&!lotsOf(a.id).some(l=>l.bid||l.hold))
}
function fcPlan(base,id,key,rate=20,plus=false){
 const model=school(base),owner=applicants().find(t=>t.key===key),transfer=base===id
 if(!offices().office||!model?.proven||!owner||![10,15,20,25].includes(rate)||!areas[id]||g.loss)return
 if(transfer?(g.schools.length<2||activeAt(id).length):!fcSites(areas[id].region).some(a=>a.id===id))return
 const b=transfer?structuredClone(model):branchPlan(id,{...model,big:false},owner)
 if(transfer){
  b.team.splice(Math.max(0,b.team.findIndex(t=>t.founder)),1,owner)
  delete b.chief;delete b.pitch;delete b.booking;delete b.feeder;delete b.admissions;delete b.pitchWork;b.promo=0;b.adHistory=[];b.lessons=[];b.session=null;b.guests=[];b.path=[]
 }
 const sale=transfer?round(baseListing(id,b.big).cost*.4+Math.min(150,sum(b.bills))):0
 const capital=owner.fund-(transfer?sale:b.cost)
 b.fc={owner,rate,plus,capital,age:0,term:0,earned:0,fees:0,history:[],since:g.week}
 b.ad=count(b)>=stats(b).cap*.88?0:count(b)>=stats(b).cap*.72?5:16
 const x=stats(b),fee=fcIncome(b),support=fcCost(b)+(partners().length?0:10)
 const before=transfer?stats(model).margin:0
 const adjustment=transfer?admin()-admin(g.schools.length-1)-sum(g.schools.filter(v=>v.id!==id),v=>count(v)*(materials(v,g.schools.length-1)-materials(v))):0
 const need=Math.ceil(x.fixed/Math.max(.1,x.typical*(1-rate/100)-x.unit))
 const block=rate>owner.cap?'希望料率を超えています':capital<60?'加盟者の運転資金が不足':g.cash<24?'本部の研修資金が不足':''
 return {b,owner,x,fee,capital,sale,transfer,support,need,before,delta:fee-support-before+adjustment,block}
}
function fcSign(...args){
 const p=fcPlan(...args)
 if(!p||p.block)return false
 const {b,owner,sale,transfer}=p
 if(transfer){
  recordDisposal(school(b.id),0);delete b.carry
  if(school(b.id).team.some(t=>t.founder))g.founder=true
  g.schools=g.schools.filter(v=>v.id!==b.id)
  journal('fcSale',sale);g.cash+=sale;g.pendingCosts=(g.pendingCosts||0)-sale
 }else clearSite(b)
 ;(g.partners??=[]).push(b);(g.signed??=[]).push(owner.key)
 charge(24,areas[b.id].name+'校をFC'+(transfer?'へ移管。譲渡収入 '+sale+'万円':'で開校')+'。初期研修費','fcSupport')
 return true
}
function fcWeek(){
 for(const b of partners()){
  const f=b.fc,z=stats(b)
  b.ad=z.n/z.cap>=.88?0:z.n/z.cap>=.72?5:f.capital<60?8:16
  const x=stats(b)
  b.left=0
  b.kids=b.kids.map((n,i)=>{
    const l=bin(n,attrition(b,i,x));b.left+=l
    b.bills[i]=n?(n-l)*b.bills[i]/n:0
    return n-l
  })
  intake(b,x);b.weeks++;const session=teach(b,stats(b));b.fatigue=clamp(x.nextFatigue+session.impact-(f.plus?3:0),0,100)
  const y=stats(b),fee=fcIncome(b)*portion(),profit=y.margin*portion()-fee+session.net
  f.capital+=profit;f.term+=profit;f.fees+=fee;f.earned+=profit;f.age++
  f.history.push(profit);if(f.history.length>13)f.history.shift()
 }
}
function settlePartners(k){
 for(const b of [...partners()]){
  const f=b.fc,x=stats(b),recent=sum(f.history)
  if(f.age%13===0&&x.n>=6){
   const shift=x.quality<58?-3:x.quality>=78?1:0
   g.rep=clamp(g.rep+shift,1,100)
   if(shift<0)note(areas[b.id].name+'FC校に指導への苦情。評判−3。')
  }
  if(k===51){
   b.kids=[0,...b.kids.slice(0,2).map((n,i)=>n-bin(n,renewalRisk(b,i,x)))]
   nextClass(b);b.bills=b.kids.map((n,i)=>n*feeFor(b,i));b.loyal=[0,0,0];b.fatigue=Math.max(0,b.fatigue-20)
  }
  const review=f.age%52===0
  const exit=f.capital<0||review&&f.term<0&&recent<0
  if(exit){
   g.partners=partners().filter(v=>v!==b)
   g.rep=clamp(g.rep-4,1,100)
   const l=estate(b.id,b.big);l.cool=g.week+4
   noticeLot(l,(f.capital<0?'加盟者の資金が尽き':'年間と直近13週が赤字で更新を辞退し')+'、FC校が撤退。評判−4。',true)
   continue
  }
  if(review){
   note(areas[b.id].name+'FC校が52週の契約を更新。加盟者の年間利益 '+round(f.term)+'万円。')
   f.term=0
  }
  const risk=f.capital<60&&recent<0||f.age%52>=44&&f.term<0&&recent<0
  if(risk&&!f.warn)noticeLot(estate(b.id,b.big),'FC校の撤退リスク。契約と経営支援を確認してください。',true)
  f.warn=risk
 }
}
function fcAid(id,act){
 const b=partner(id)
 if(!b||g.loss)return false
 const f=b.fc
 if(act===0)f.plus=!f.plus
 else if(act===1&&f.rate>10)f.rate-=5
 else if(act===2&&g.cash>=50){
  charge(50,areas[id].name+'FC校に運転資金を支援','fcSupport');f.capital+=50
 }else return false
 return true
}
