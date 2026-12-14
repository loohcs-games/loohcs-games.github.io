// One teaching plan can be used by many branches. Five blocks per syllabus.
const starterPlans=[
 {name:'対面ゼミ',mix:[5,0,0],grade:-1,tools:[]},
 {name:'少人数伴走',mix:[2,3,0],grade:2,tools:[]},
 {name:'映像＋演習',mix:[1,0,4],grade:0,tools:[]}
]
const toolKit=['共通指導案','講師研修','自動採点']
function venture(){return g.venture??={models:structuredClone(starterPlans),track:0,awards:{}}}
function method(b){return venture().models[b.methodId||0]||starterPlans[0]}
function planMath(p,skill=78){
 const [s,h,d]=p.mix,manual=p.tools.includes(0),coach=p.tools.includes(1),auto=p.tools.includes(2)
 const lift=(skill-78)*(h*.2-d*.14)
 const support=(manual?Math.max(0,82-skill)*.48+1:0)+(coach?4+1.1*h:0)
 return {capacity:1-.123*h+.156*d+(auto?.12:0),quality:lift+support+h*2.2-d*1.4,
   price:1+.102*h-.046*d,reach:1-.052*h+.084*d,
   fee:.048*h+.021*d+(coach?.10:0)-(auto?.08:0),fixed:d*2+(manual?2:0)+(coach?4:0)+(auto?5:0),
   hours:1+.13*h-.082*d-(auto?.14:0)}
}
function seats(b,course=b.course){return round(courses[course].cap*planMath(method(b)).capacity)}
function designQuote(p){
 const [s,h,d]=p.mix
 return {cost:20+h*5+d*8+sum(p.tools,t=>[35,48,74][t]),time:2+Math.ceil((h+d)/2)+p.tools.length*2}
}
function research(p){
 const lab=venture(),{cost,time}=designQuote(p)
 if(g.loss||g.cash<cost||lab.models.some(v=>v.ready>g.week)||sum(p.mix)!==5||p.mix.some(v=>v<0)||!p.name)return false
 charge(cost,'指導設計「'+p.name+'」を開発','dev')
 lab.models.push({...structuredClone(p),cost,ready:g.week+time})
 return true
}
function rollout(b,i){
 const p=venture().models[i]
 if(!b||!p||p.ready>g.week||g.loss||(b.methodId||0)===i||count(b)>stats({...b,methodId:i}).cap||g.cash<12)return false
 b.methodId=i;b.streak=0;b.proven=false
 charge(12,areas[b.id].name+'校に「'+p.name+'」を導入','dev')
 return true
}
function overlap(b){
 return Math.min(.39,sum([...g.schools,...partners()],s=>nearby(b.id,s.id)&&s.course===b.course?Math.min(1,count(s)/30)*(method(s).mix.join()===method(b).mix.join()&&method(s).grade===method(b).grade?.17:.065):0))
}
function mastery(b,i){return b.mastery?.[i]??55}
function learnAvg(b){return count(b)?sum(grades,i=>mastery(b,i)*b.kids[i])/count(b):55}
function teachingFit(b,i){
 const p=method(b)
 return p.grade===-1?1:p.grade===i?1.32:.89
}
const sessionPrices=[0,.18,.32,.52],sessionNames=['休止','演習','添削','個別相談']
function sessionType(b){return b.service??2}
function sessionPlan(b,x=stats(b)){
 const p=method(b),z=planMath(p),t=sessionType(b),k=fiscal().k,exam=k>=26&&k<46
 const fee=sessionPrices[t],cost=[0,.055,.12,.22][t]*(p.tools.includes(2)&&t!==3?.62:1)
 const room=Math.max(0,round(16*b.team.length*(1-b.fatigue/185)-x.n/x.cap*10*b.team.length-loadOn(b)*.42-(weeklyFocus(b)===2?2:0)))
 const hours=z.hours*[0,.32,.68,1.35][t],cap=t?Math.floor(room/hours):0
 const rates=grades.map(i=>t?clamp([[0,0,0],[.34,.32,.24],[.095,.19,.31],[.035,.085,.24]][t][i]*
  teachingFit(b,i)*(exam&&i===2?1.52:k>46&&i===2?.32:1)*(weeklyFocus(b)===3?1.28:1)*(x.quality/75)*areas[b.id].income/88,.01,.89):0)
 return {fee,cost,room,hours,cap,rates,expected:Math.min(cap,sum(grades,i=>rates[i]*b.kids[i]))}
}
function teach(b,x){
 const p=method(b),t=sessionType(b),z=sessionPlan(b,x)
 const wanted=grades.map(i=>bin(b.kids[i],z.rates[i])),served=[0,0,0]
 let spare=z.cap
 for(const i of [...grades].sort((a,c)=>Number(c===p.grade)-Number(a===p.grade)||c-a)){
  served[i]=Math.min(spare,wanted[i]);spare-=served[i]
 }
 const n=sum(served),hours=n*z.hours,miss=sum(wanted)-n
 b.mastery=grades.map(i=>{
  if(!b.kids[i])return 55
  const prior=mastery(b,i),follow=weeklyFocus(b)===3?4:0
  const goal=x.quality+follow+(teachingFit(b,i)-1)*25+(served[i]*[0,11,23,38][t]-(wanted[i]-served[i])*12)/b.kids[i]
  return clamp(prior+(goal-prior)*.083,20,99)
 })
 const masteryNow=learnAvg(b),net=n*(z.fee-z.cost)
 const impact=Math.max(0,hours-4*b.team.length)*.95/b.team.length+miss*.32
 const session={w:g.week,t,seniors:b.kids[2],model:b.methodId||0,n,served,miss,hours,rev:n*z.fee,cost:n*z.cost,net,impact,score:masteryNow,margin:x.margin*portion()+net}
 b.session=session
 ;(b.lessons??=[]).push(session)
 if(b.lessons.length>52)b.lessons.shift()
 return session
}
function nextClass(b){b.mastery=[55,mastery(b,0),mastery(b,1)]}
function crisisWeek(){
 if(g.cash>=0){
  if(g.crisis)note('資金不足を解消し、通常決済に戻りました。')
  g.crisis=0;return
 }
 if(!g.crisis)note('決済猶予が始まりました。4週以内に資金を確保してください。')
 g.crisis=(g.crisis||0)+1
 if(g.crisis>4){g.loss=true;note('決済期限までに不足分を調達できませんでした。');return 'loss'}
 return 'distress'
}
function bridge(){
 if(g.loss||g.cash>=0||!g.crisis||venture().rescue)return false
 venture().rescue=true;g.debt+=200;g.cash+=200
 charge(24,'特別融資200万円の保証料','other')
 return true
}
// Rivals choose properties and pricing with distinct priorities.
const profiles=[
 ['駅前大型','大きな駅で大型物件を優先',4.1,1],
 ['低価格','家賃を抑え、値下げで対抗',3.1,0],
 ['難関大対策','高所得の街で高3を獲得',5.3,2],
 ['個別相談','小型物件で体験客を獲得',4.8,1],
 ['地域密着','近隣に系列校を集中',3.8,0],
 ['映像授業','低コストで広域展開',3.3,1],
 ['推薦専門','高単価で高3を獲得',5.8,2]
]
function siteWeight(i,a,l){
 return [l.big?1.7:.82,40/a.rent,a.income**3/550000,l.big?.75:1.37,
  1+Math.min(1,sum(areas,q=>nearby(q.id,a.id)&&g.market[q.id].some(t=>t.id===i)?.34:0)),
  1.16,1+(a.income-75)*.034][i]
}
function rivalry(){
 for(let [i,p] of offices().prices.entries()){
  if(p.owned)continue
  const branches=g.market.flatMap((v,id)=>v.filter(r=>r.id===i).map(r=>({id,r})))
  if(!branches.length)continue
  if(g.week%13===0){
   const weak=branches.filter(({r})=>r.unit==null).sort((a,b)=>a.r.n-b.r.n)[0]
   if(p.profit<0&&p.buffer<110&&weak&&branches.length>1&&rivalPL(weak.r,weak.id).net<0){
    g.market[weak.id]=g.market[weak.id].filter(r=>r!==weak.r)
    p.move=areas[weak.id].name+'から撤退';note(brands[i]+'が不採算のため'+p.move)
    continue
   }
   if(p.buffer>285&&p.profit>0&&(p.tier||0)<3&&Math.random()<.35){
    p.tier=(p.tier||0)+1;p.buffer-=165;p.move=gradeName(profiles[i][3])+'向けの新講座を開発'
    note(brands[i]+'が'+p.move+'。同じ駅での募集競争が激化。')
   }
  }
  if(g.week%4===0)for(const {id,r} of branches){
   rivalryPlan(id,r,p)
   const b=networkSchool(id),goal=profiles[i][2],priceWar=b&&count(b)>r.n*.75&&[1,4,5].includes(i)
   const target=priceWar?Math.max(2.7,Math.min(goal-.3,b.fee-.25)):goal
   const before=r.fee
   r.fee=round((r.fee+clamp(target-r.fee,-.3,.2))*100)/100
   if(priceWar&&r.fee<before-.1){
    const headline=areas[id].name+'で'+brands[i]+'が値下げ'
    note(headline+'。基準月謝は'+r.fee+'万円。')
    if(!r.warned||g.week-r.warned>=12){
     post(headline,'基準月謝を'+before+'万円から'+r.fee+'万円に変更。今週の入塾先を確認できます。','district',[id],false,'red')
     r.warned=g.week
    }
   }
  }
 }
}
const pathsToGrow=['地域一番校','合格実績','全国展開','企業グループ','全国制覇','自社ビル経営','地域の名門クラブ']
function ownerTargets(track=venture().track){
 const all=[...g.schools,...partners()],r=g.reports[0],n=totals().n+fcSummary().n
 const profit=sum(g.records.slice(-52),v=>v.profit??v.delta)
 const footprint=new Set(all.map(b=>areas[b.id].region)).size,own=buildings(),a=assets()
 const set=[
 [['在籍首位の駅',all.filter(b=>competition(b).lead).length,2,'駅'],['評判',g.rep,60,''],['直近52週の利益',profit,450,'万円']],
 [['直近の直営卒業生',r?.grads||0,18,'人'],['第一志望合格率',r?.grads?r.pass/r.grads*100:0,72,'%'],['評判',g.rep,75,'']],
 [['進出都市圏',new Set(all.map(b=>areas[b.id].region)).size,3,''],['直営＋FC',all.length,9,'校'],['在籍',n,300,'人']],
 [['子会社',offices().prices.filter(p=>p.owned).length,2,'社'],['企業価値',value(),18000,'万円'],['直近52週の利益',profit,2000,'万円']],
 [['進出都市圏',footprint,12,''],['直営＋FC',all.length,25,'校'],['直近52週の利益',profit,3000,'万円']],
 [['保有棟数',own.length,5,'棟'],['入居中の直営校',own.filter(t=>anchor(t.id).own).length,3,'校'],['月の資金増減見込',sum(own,t=>buildingFlow(t).cash),70,'万円']],
 [['在任中の優勝回数（直近15季）',a.champions.filter(t=>t.owned).length,1,'回'],['ホーム累計観客',a.deal?.crowd||0,3000,'人'],['取得後のクラブ損益',a.deal?.net||0,100,'万円']]
 ]
 return {items:set[track]}
}
function ventureWeek(){
 rivalry()
 const v=venture()
 if(g.week%4===0)for(let i=0;i<pathsToGrow.length;i++){
  if(!v.awards[i]&&ownerTargets(i).items.every(([,n,t])=>n>=t)){
   v.awards[i]=g.week;note('経営目標「'+pathsToGrow[i]+'」を達成。')
  }
 }
 const ready=v.models.find(p=>p.ready===g.week)
 if(ready)note('「'+ready.name+'」の開発が完了。商品から導入できます。')
 return ready
}
// Credit results to the syllabus used over the final year, weighted by enrolled seniors.
function recordGraduates(b){
 if(!b.grad)return
 const weeks=(b.lessons||[]).filter(v=>v.w>g.week-52&&v.seniors)
 const most=venture().models.map((p,i)=>({p,n:sum(weeks,v=>v.model===i?v.seniors:0)})).sort((a,b)=>b.n-a.n)[0]
 const record=most.n?most.p:method(b)
 record.grads=(record.grads||0)+b.grad
 record.passed=(record.passed||0)+b.pass
 const r=areas[b.id].region
 record.local??=regions.map(()=>0)
 record.local[r]+=b.pass
}
function reputationLift(b){
 const p=method(b)
 if(!p.grads)return 0
 const local=p.local?.[areas[b.id].region]||0
 return Math.min(.4,(.002*p.passed+.009*local)*clamp(p.passed/p.grads*1.8,.45,1.35))
}
