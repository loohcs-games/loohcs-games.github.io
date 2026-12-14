// All prices in ten-thousands of yen. Each fiscal year has 52 weeks.
const areas=[
 ['吉祥寺',-2.1,.12,32,82,93,3],['新宿',-1.26,-.87,46,98,80,5],['池袋',-.63,-2.36,37,90,76,4],
 ['下北沢',-1.1,1.12,23,64,81,2],['渋谷',0,0,43,100,92,5],['三田',1.44,-.96,35,72,99,3],
 ['青葉台',.17,2.85,17,58,89,1],['自由が丘',1.07,1.18,30,75,97,3],['武蔵小杉',2.54,.45,27,87,82,3],
 ['横浜',3.42,1.55,40,96,85,4],['立川',-3.12,1.19,21,74,69,2],['大宮',-2.86,-2.56,25,88,75,3],
 ['上野',.23,-3.58,27,77,73,2],['東京',1.74,-2.68,52,94,98,4],['町田',-.93,3.66,19,70,72,2],['川崎',3.31,-.76,22,78,70,2]
].map(([name,u,v,rent,demand,income,rivals],id)=>({name,u,v,rent,demand,income,rivals,id}))
const courses=[{name:'集団授業',fee:3.5,cap:52,rate:1.12,cost:.34},{name:'個別指導',fee:5.5,cap:29,rate:.97,cost:.55},{name:'総合型選抜',fee:6.5,cap:28,rate:.8,cost:.77}]
const brands=['東央予備校','明進ゼミ','青藍学院','未来個別','志学館']
const sum=(a,f=x=>x)=>a.reduce((n,x)=>n+f(x),0),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),round=Math.round
const names=['佐伯 健太','大森 美月','田中 晴也','井上 由衣','加藤 直人','坂本 隆','安藤 玲奈','藤原 葵','松原 圭','佐藤 翔','森 結衣','山田 凛','山口 優','吉田 望','伊藤 歩','林 拓実','宮本 杏','高橋 誠','朝倉 史','神田 稔','中野 俊','内田 和','岡本 誠司','鈴木 理沙','遠藤 泉','西川 遼','北村 健','中村 剛','早川 司','竹内 文']
function candidate(n){
 const rng=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
 let skill=round(52+44*rng()),sales=round(44+50*rng())
 return {name:names[Math.floor(rng()*names.length)],skill,sales,pay:round((skill*.65+sales*.35)*.57-8),founder:false}}
function start(mode="manager"){
 return {mode,origin:0,verdict:null,week:0,cash:mode==="expert"?750:1000,debt:0,founder:true,schools:[],records:[],reports:[],events:[],hired:[],rep:24,won:0,level:0,
 market:areas.map(a=>Array.from({length:a.rivals},(_,i)=>({id:(i+a.id)%5,n:round(a.demand*(.43+.09*i)),fee:3.5+(i%3)*.6}))),loss:false,choice:null}}
function baseListing(id,big){
 let a=areas[id],rent=big?round(a.rent*1.62):a.rent,cap=big?108:54
 return {id,big,rent,cap,cost:rent*5+(big?234:128),walk:big?2+id%2:5+id%3}}
function count(b){return sum(b.kids)}
function school(id){return g.schools.find(b=>b.id===id)}
function hard(){return g.mode==='expert'}
function initRules(state,mode){
 state.mode=mode;state.won=0;state.origin=state.week;state.verdict=null
 for(let b of state.schools){
  b.bills=b.kids.map(n=>n*b.fee);b.fatigue=0;b.focus=0;b.promo=0;b.lastCampaign=-13;b.lastChange=-13
 }
 return state
}
function seasonAt(week=g.week){
 return [0,.78,.88,1.83,1.66,.96,.74,1.46,.85,.94,.68,.45,.72][fiscal(week).m]
}
function credit(){
 const recent=g.records.slice(-13)
 return (hard()?100:200)+(recent.length===13&&sum(recent,r=>r.delta)>0?Math.min(400,100*g.schools.length):0)
}
function principal(){return Math.min(g.debt,Math.ceil(g.debt/200)*2)}
function stats(b){
 const n=count(b),c=courses[b.course],a=areas[b.id],m=b.team.length
 const cap=Math.min(b.cap,m*seats(b)),ratio=n/Math.max(cap,1),skill=sum(b.team,t=>t.skill)/m,sales=sum(b.team,t=>t.sales)/m
 const design=planMath(method(b),skill),learned=learnAvg(b)-60
 const fit=finishings[b.fit||0],region=regions[a.region]
 const extra=loadOn(b),nSites=g.schools.length+Number(!school(b.id)),unit=(b.fc?c.cost:materials(b,nSites))+design.fee,network=referrals(b)
 const pressure=Math.max(0,ratio-.70),quality=clamp(skill+design.quality+(b.fc?((b.fc.plus?10:0)-fcStrain(partner(b.id)?0:1)):0)+4-extra*.55+fit[3]+(managed(3)?4:0)-9*ratio-36*pressure+g.level*3-b.fatigue*.23,5,99)
 const pay=sum(b.team,t=>t.pay)*region.cost,overhead=design.fixed+fit[2]+(b.manager?7:0)+(b.big?21:12)+(hard()?6:0)-(b.fc?0:shared())
 const fixed=b.rent+pay+overhead+b.ad,rev=sum(b.bills),cost=fixed+n*unit,margin=rev-cost
 const comp=g.market[b.id],strength=sum(comp,x=>Math.max(x.unit!=null?30:0,x.n)/60*4/x.fee*(x.unit===true?1.4:x.unit===false?1.2:1))
 const target=c.fee*design.price*(.46+a.income/178+(g.rep-30)*.0023+(quality-70)*.0021)*(hard()?.965:1)
 const premium=Math.max(0,b.fee/target-1),paid=n?rev/n:b.fee,excess=Math.max(0,paid/target-1)
 const conversion=clamp((.084+(managed(3)?.043:0)+sales*.0032+quality*.0014+g.rep*.001)*Math.pow(target/b.fee,1.23)*Math.exp(-premium*2.45),.012,.82)
 const frontage=footfall(b.id,b.big)/(a.demand*112)
 const pool=a.demand*(b.big?1.26:1)*[.95,.65,.51][b.course]*(1+g.rep*.003)
 const saturation=clamp(1-n/pool,.06,1),campaign=b.promo>0
 const lossRate=clamp(.005-learned*.00011+(78-quality)*.00022+pressure*.025+(campaign&&b.focus===2?-.004:0),.001,.11)
 const base=design.reach*(1-overlap(b))*(1+learned*.005)*(1+network*(b.weeks<13?2:1))*region.reach*offices().index[a.region]/100*fit[4]*(a.demand/80)**.86*c.rate*frontage*(1+strength*.15)**-1*saturation*(hard()?.88:1)*(campaign?[1,1.32,.86][b.focus]:1)
 const pipeline=funnel(b,base*(weeklyFocus(b)===1?1.65:1)*seasonAt()*(b.weeks<4?1.3:1),conversion,n)
 const inquiries=sum(pipeline,t=>t.leads),leads=inquiries
 const expected=Math.min(Math.max(0,cap-n),sum(pipeline,t=>t.expected))
 const typical=sum(pipeline,(v,i)=>v.expected*feeFor(b,i))/Math.max(.00001,sum(pipeline,v=>v.expected))||b.fee
 const net=expected-lossRate*n
 const nextFatigue=clamp(b.fatigue+([0,8,Math.min(14,(b.guests?.length||0)*5),-4][weeklyFocus(b)])+extra*.46+clamp((ratio-.69)*16,-6,5)-(campaign&&b.focus===2?6:0),0,100)
 const breakEven=Math.max(0,n+Math.ceil((-margin-.000001)/Math.max(.1,typical-unit)))
 return {n,typical,funnel:pipeline,unit,network,cap,quality,sales,pay,overhead,rev,fixed,cost,margin,leads,conversion,premium,breakEven,expected,net,lossRate,target,paid,pressure,nextFatigue,pool,inquiries}
}
function totals(){
 const all=g.schools.map(stats),rev=sum(all,x=>x.rev),expense=sum(all,x=>x.cost),hq=officeCost()+g.level*9+admin(),interest=g.debt*(hard()?.009:.006)
 return {n:sum(all,x=>x.n),rev,expense,hq,interest,profit:rev-expense-hq-interest+subProfit()+fcSummary().net}}
function goals(){
 const f=totals(),months=sum(g.records.slice(-52),r=>r.profit??r.delta),elapsed=g.week-g.origin
 return {elapsed,months,items:[
 ['直営＋FC校',g.schools.length+partners().length,hard()?6:5,'校'],['全校の在籍',f.n+fcSummary().n,hard()?185:150,'人'],
 ['年間利益',months,hard()?1100:750,'万円'],['評判',g.rep,hard()?65:55,' / 100'],
 ['手元資金 − 借入',g.cash-g.debt,hard()?500:300,'万円']]}
}
function changeCost(b){
 let now=school(b.id)
 return now&&now.course!==b.course?30+count(b)*1.5:0
}
function previewSchool(id,big,course,fee,ad,teacher){
 return {...listings(id,big),team:[{...teacher}],kids:[0,0,0],bills:[0,0,0],fatigue:0,promo:0,lastCampaign:-13,lastChange:-13,focus:0,course,fee,ad,leads:0,joined:0,left:0,weeks:0,history:[],grad:0,pass:0}}
const founder={name:'創業者（あなた）',skill:78,sales:75,pay:24,founder:true}
function hiring(){
 let group=Math.floor(g.week/4),out=[],used=g.schools.flatMap(b=>b.team.map(t=>t.name))
 for(let i=0;i<300&&out.length<5;i++){let t=candidate((group+1)*4812+i*88333);if(!used.includes(t.name)&&!g.hired.includes(t.name)){used.push(t.name);out.push(t)}}
 if(!out.length)out.push({name:'講師 '+(g.hired.length+1),skill:77,sales:74,pay:36})
 return out}
function fiscal(w=g.week){let y=2026+Math.floor(w/52),k=w%52,m=Math.floor(k*12/52),num=k-Math.ceil(m*52/12)+1;return {y:y+(m>=9?1:0),m:(m+3)%12+1,num,k}}
function stamp(w){let d=fiscal(w);return d.y+'年'+d.m+'月 第'+d.num+'週'}
function note(s){g.events.unshift([g.week,s]);g.events.length=Math.min(g.events.length,100)}
function charge(n,s,key='other',site=null){
 if(key&&n>0){journal(key,n,site);g.pendingCosts=(g.pendingCosts||0)+n}
 g.cash-=n;note(s+'（'+(n<0?'+':'−')+Math.abs(n).toLocaleString('ja-JP',{maximumFractionDigits:1})+'万円）')}
function accept(b,t){if(t.founder)g.founder=false;else g.hired.push(t.name)}
function openSchool(b){
 if(!canSign(b))return false
 const deposit=estate(b.id,b.big).hold?.paid||0
 if(deposit){journal('setup',deposit,b.id);g.pendingCosts=(g.pendingCosts||0)+deposit}
 clearSite(b)
 let t=b.team[0];accept(b,t);g.schools.push(b);openDay(b)
 charge(b.cost+(t.founder?0:15),areas[b.id].name+'校を開校','setup',b.id);return true
}
function bin(n,p){let v=0;for(let i=0;i<n;i++)if(Math.random()<p)v++;return v}
function randN(n){return Math.floor(n)+(Math.random()<n%1?1:0)}
const decisions=[
 ['地元高校からの依頼','高校と進路セミナーを共催しますか。','共催する',32,4],
 ['教材の改訂','入試傾向に合わせて教材を作り直しますか。','改訂する',65,0],
 ['卒業生との交流会','交流会を開催しますか。','開催する',20,2]]
function advance(){
 if(g.loss||g.choice||!g.schools.length)return
 delegate()
 const {k}=fiscal(),lab=growth()
 lab.newCount=0
 const lines=[];let added={income:0,expense:0,spend:0}
 let leads=0,joined=0,left=0,grads=0,pass=0
 for(let b of g.schools){
  weekStart(b)
  const x=stats(b)
  b.left=0
  b.kids=b.kids.map((n,i)=>{
   let l=bin(n,attrition(b,i,x));b.left+=l
   b.bills[i]=n?(n-l)*b.bills[i]/n:0
   return n-l
  })
  intake(b,x)
  const result=runCampaigns(b,x),session=teach(b,stats(b))
  result.session=session;result.income+=session.rev;result.expense+=session.cost;lines.push({b,result})
  for(const field of ['income','expense','spend'])added[field]+=result[field]
  b.weeks++;b.history.push(count(b));if(b.history.length>52)b.history.shift()
  if(b.fatigue<45&&x.nextFatigue>=45)note(areas[b.id].name+'校で講師の疲労が蓄積。指導品質に影響しています。')
  b.fatigue=clamp(x.nextFatigue+session.impact,0,100);recordBranch(b)
  if(b.promo>0)b.promo--
  leads+=b.leads;joined+=b.joined;left+=b.left
 }
 fcWeek()
 const f=totals(),running=f.profit*portion()+added.income-added.expense-added.spend,repay=principal(),delta=running-repay
 let profit=running-closeBooks(f,lines)
 g.expired=0;marketWeek();profit-=g.expired
 g.cash+=delta;g.debt-=repay
 let churn=0
 if(k===51){
  for(let b of g.schools){
   let x=stats(b);b.grad=b.kids[2];b.pass=bin(b.grad,clamp((.28*x.quality+.72*mastery(b,2)-16)/100,.07,.91))
   grads+=b.grad;pass+=b.pass;recordGraduates(b)
   b.kids=[0,...b.kids.slice(0,2).map((n,i)=>{
    let lost=bin(n,renewalRisk(b,i,x))
    churn+=lost;return n-lost
   })]
   nextClass(b);b.loyal=[0,0,0];b.bought={};b.bills=b.kids.map((n,i)=>n*feeFor(b,i));b.fatigue=Math.max(0,b.fatigue-20)
  }
  if(grads>0)g.rep=clamp(g.rep+round((pass/grads-.47)*47*Math.min(1,grads/10)),1,100)
  g.reports.unshift({year:fiscal().y,grads,pass,rep:g.rep,churn,profit:sum(g.records.slice(-51),r=>r.profit??r.delta)+profit})
  note('年度末に'+grads+'人が卒業、'+churn+'人が更新を見送り。第一志望に'+pass+'人合格。')
 }
 portfolioTick()
 cashbook(running,repay)
 g.records.push({week:g.week,leads,joined,left,churn,grads,delta:delta+g.refunds,refund:g.refunds,repay,profit,n:totals().n,cash:g.cash,lessonIncome:sum(lines,l=>l.result.session.rev),lessonCost:sum(lines,l=>l.result.session.cost),extra:added,rev:(f.rev+fcSummary().royalty)*portion()+added.income})
 settlePartners(k)
 g.week++
 nextMilestones()
 if(g.week%4===0){
  g.hired=[]
  g.market.forEach((list,i)=>{
   let b=networkSchool(i),a=areas[i]
   for(let r of list){
    const pool=(a.demand*(1.76+.115*Math.min(5,list.length-1))-(b?count(b)*1.12:0))/(list.length+1)
    const target=Math.min(r.unit===true?98:r.unit===false?51:64,pool*(3.5/r.fee)**.55*(r.unit===true?1.12:1))
    r.n=Math.max(5,round((r.n*.70+target*.30+(Math.random()-.5)*6)*(k===51?.58+(r.id%3)*.07:1)))
   }
  })
  const q=sum(g.schools,b=>stats(b).quality*count(b))/Math.max(1,totals().n)
  if(totals().n>=8)g.rep=clamp(g.rep+(q>78?1:q<56?-3:q<66?-1:0),1,100)
 }
 for(const b of g.schools)weekFinish(b)
 const news=ventureWeek(),crisis=crisisWeek()
 if(crisis)return crisis
 if(news)return 'designed'
 if(k===51)return 'annual'
 if(!lab.newCount&&!g.landMail.length&&seasonEvent())return 'choice'
 if(lab.newCount)return 'launch'
 if(g.landMail.length)return 'estate'
}
