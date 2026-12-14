// Competition. Rivals share the local pool, carry their own age mix through March,
// and pay for staff, premises, acquisition and any expansion from operating funds.
function rivalCap(r){return (r.unit?106:65)+(r.annex?18:0)}
function rollClass(r){
 if(!r.kids||sum(r.kids)!==r.n){
  const shares=[[.36,.35],[.25,.4],[.17,.28]][profiles[r.id][3]]
  const a=round(r.n*shares[0]),b=round(r.n*shares[1])
  r.kids=[a,b,r.n-a-b]
 }
 return r.kids
}
function rivalJoin(r,i){
 if(r.n>=rivalCap(r))return false
 rollClass(r)[i]++;r.n++
 return true
}
function rivalTerm(r,end){
 const kids=rollClass(r)
 for(const i of grades)kids[i]-=bin(kids[i],.005+Math.max(0,r.n/rivalCap(r)-.78)*.024)
 if(end)r.kids=[0,kids[0]-bin(kids[0],.12),kids[1]-bin(kids[1],.18)]
 r.n=sum(r.kids)
 r.history.push(r.n);if(r.history.length>26)r.history.shift()
 if(g.week%4===3)r.fame=clamp(r.fame+(r.n>=44?.55:-.54),34,94)
}
function rivalPL(r,id){
 const kids=rollClass(r),staff=Math.max(1,Math.ceil(r.n/46))
 const rev=sum(grades,i=>rivalFee(r,i)*kids[i])
 const unit=[.59,.45,.88,.92,.52,.39,.98][r.id]
 const overhead=(r.unit?26:16)+(r.annex?10:0)+[24,20,30,31,24,18,32][r.id]*staff*regions[areas[id].region].cost
 const expense=r.n*unit+(r.rent??areas[id].rent)+overhead+(r.ad??10)
 return {rev,net:rev-expense}
}
function campaigning(r,i){return r.push?.until>g.week&&r.push.grade===i}
function rivalryPlan(id,r,p){
 const b=networkSchool(id),w=g.week,capacity=rivalCap(r),style=profiles[r.id][3]
 const base=r.n>capacity*.93?3:r.n>capacity*.72?7:r.n>27?13:18
 const active=b&&!b.build&&count(b)>=5
 const budget=p.buffer>140&&p.profit>0?1:p.buffer>60?.73:.38
 if(r.n>capacity*.90&&!r.annex&&p.buffer>355&&p.profit>28){
  r.annex=true;p.buffer-=130;p.move=areas[id].name+'で増床し、定員を18人拡大'
  if(b)post(brands[r.id]+'が増床',p.move+'。次の募集から受け入れが増えます。','rival',[id,r.id],false,'red')
 }
 if(active&&budget>=.7&&r.n<rivalCap(r)*.96&&(!r.push||r.push.until+4<=w)){
  const wins=grades.map(i=>sum((b.duels||[]).slice(0,6),v=>v.ours[i]))
  const demand=population(id)
  const ranked=grades.map(i=>({i,score:demand[i]*(1+.26*wins[i])*(style===i?1.65:.85)})).sort((a,b)=>b.score-a.score)
  const grade=ranked[0].i,leader=competition(b).lead
  if(wins[grade]>=2||leader||r.n<20){
   const extra=round(([12,9,18,12,9,14,20][r.id]+(leader?5:0))*budget)
   r.push={grade,until:w+8,extra}
   p.move=areas[id].name+'で'+gradeName(grade)+'の広告を8週間増額'
   if((b.lastSignal??-9)+8<=w){
    b.lastSignal=w
    post(areas[id].name+'で'+brands[r.id]+'が対抗','直近6週で自校が獲得した'+gradeName(grade)+'は'+wins[grade]+'人。先方はこの学年に月'+extra+'万円を追加。検索広告の競争も強まります。','rival',[id,r.id],true,'red')
   }
  }
 }
 r.ad=round(base*budget)+(r.push?.until>w?r.push.extra:0)
}
function firmResults(gm,i){
 const p=gm.corp.prices[i]
 let n=0,sites=0,rev=0,profit=0
 gm.market.forEach((list,id)=>{
  const r=list.find(t=>t.id===i);if(!r)return
  const pl=rivalPL(r,id);sites++;n+=r.n;rev+=pl.rev;profit+=pl.net
 })
 const hq=sites?10+sites*5:0
 const realized=profit-hq+(p.synergy||0)-(p.hire?.until>gm.week?p.hire.pay:0)
 return {profit:realized,sites,n,rev}
}
function priceFirm(gm,i,first){
 const p=gm.corp.prices[i],v=firmResults(gm,i)
 Object.assign(p,v)
 if(first)p.earnings=[]
 const track=p.earnings??=[]
 track.push(v.profit);if(track.length>52)track.shift()
 const annual=12*sum(track)/track.length
 const old=p.quote
 const cap=Math.max(120,p.buffer+p.sites*94+p.n*1.1+Math.max(0,annual)*(2.7+.17*(p.tier||0)))
 const target=cap*(1+(p.pressure||0))
 p.quote=Math.max(.1,round((first?target/100:old*.76+target/100*.24*(.9+Math.random()*.2))*10)/10)
 p.pressure=(p.pressure||0)*.88
 p.trend=old?(p.quote/old-1)*100:0
 p.history.push(p.quote);if(p.history.length>52)p.history.shift()
}


// A listed block can be accumulated only gradually. An offer freezes that stake.
// Principal goes into escrow. Fees are expenses even if the offer fails.
function mandate(){return offices().offer}
function liquidHold(){return mandate()?.funds||0}
function tradeRoom(p){return Math.max(0,10-(p.tradeWeek===g.week?p.turnover:0))}
function tradePrice(p,n){return p.quote*n*(n>0?1.015:.985)}
function executeTrade(i,n){
 const p=offices().prices[i]
 if(g.loss||!p||p.owned||mandate()?.i===i||!Number.isInteger(n)||!n||Math.abs(n)>tradeRoom(p)||n+p.stake>49||n+p.stake<0)return false
 const cost=tradePrice(p,n)
 if(n>0&&cost>g.cash)return false
 if(p.tradeWeek!==g.week){p.tradeWeek=g.week;p.turnover=0}
 p.turnover+=Math.abs(n)
 // Keep an average acquisition cost. Legacy lots start at their last known quote.
 p.basis??=p.quote*p.stake
 if(n>0)p.basis+=cost
 else{
  const released=p.basis*(-n/p.stake),gain=-cost-released
  p.basis-=released
  journal('stockGain',gain)
  g.pendingCosts=(g.pendingCosts||0)-gain
 }
 p.stake+=n
 p.pressure=clamp((p.pressure||0)+n*.008,-.23,.47)
 charge(cost,p.name+'株 '+Math.abs(n)+'%を'+(n>0?'購入':'売却'),null)
 return true
}
function holdings(i){
 return g.market.flatMap((list,id)=>list.filter(r=>r.id===i).map(r=>({id,r,...rivalPL(r,id)})))
}
function diligence(i){
 const p=offices().prices[i],branches=holdings(i)
 const shared=branches.filter(h=>networkSchool(h.id)).length
 const loss=branches.filter(h=>h.net<0),troubled=loss.length
 const spread=branches.filter(h=>h.r.until&&h.r.until-g.week<=13).length
 const senior=sum(branches,h=>rollClass(h.r)[2])
 const capacity=2+offices().office*3+roleEffect(0,talent(0))+round(talent(1)/24)
 const excess=Math.max(0,p.sites-capacity)
 const stress=clamp(.035+.018*shared+.009*excess+.012*troubled+.01*spread,.035,.32)
 const expense=round(24+14*p.sites+sum(loss,h=>Math.max(0,-h.net))*.6+spread*16)
 const trailing=p.earnings?.length?sum(p.earnings)/p.earnings.length:p.profit
 const reserved=round(20+4*p.sites+Math.max(0,-trailing)*2)
 const vote=clamp(round(18+Math.max(0,trailing)/(p.sites||1)*.24+(p.tier||0)*3+Math.min(12,(p.buffer/(100+p.sites*55))*3)-p.stake*.24+(hard()?7:0)),14,66)
 return {shared,troubled,senior,spread,capacity,excess,stress,expense,trailing,reserved,vote}
}
function evaluateBid(i,premium){
 const p=offices().prices[i],d=diligence(i),price=round(p.quote*(1+premium/100)*100)/100
 const funds=Math.ceil((100-p.stake)*price),fee=round(24+p.sites*3+funds*(.016-talent(2)*.00009))
 const remain=g.cash-funds-fee,buffer=d.reserved+d.expense
 const reason=g.loss?'営業終了':p.owned?'子会社です':mandate()?'他の交渉が進行中':!offices().office?'本社の設立が必要です':!p.sites?'営業拠点なし':p.stake<20?'まず20%以上の株式を取得してください':p.pause>g.week?'再交渉まであと'+(p.pause-g.week)+'週':remain<buffer?'資金不足。買付後に統合準備金と運転資金が必要です':''
 return {...d,price,funds,fee,remain,buffer,reason}
}
function propose(i,premium){
 if(!Number.isInteger(premium)||premium<5||premium>100)return false
 const bid=evaluateBid(i,premium)
 if(bid.reason)return false
 const p=offices().prices[i]
 const candidates=offices().prices.map((v,j)=>({v,j})).filter(({v,j})=>!v.owned&&i!==j&&v.profit>0&&v.buffer+v.quote*26>p.quote*110)
 const other=candidates.sort((a,b)=>b.v.buffer-a.v.buffer)[0]
 const alternate=other&&Math.random()<.46?other.j:-1
 const need=bid.vote+round(Math.random()*16-6)
 const counter=alternate<0?0:p.quote*(1.25+.01*round(Math.random()*36))
 offices().offer={i,price:bid.price,funds:bid.funds,fee:bid.fee,base:p.quote,premium,due:g.week+2,stage:0,need,alternate,counter,stake:p.stake}
 charge(bid.fee,p.name+'の調査・契約準備費','maFee')
 charge(bid.funds,p.name+'株の買付資金を預託',null)
 return true
}
function abandon(reason,w=g.week){
 const q=mandate();if(!q)return
 const p=offices().prices[q.i]
 charge(-q.funds,p.name+'株の買付預託金を返還',null)
 p.pause=w+8
 delete offices().offer
 post(p.name+'との交渉を終了',reason+' 預託金は返還。調査費'+q.fee+'万円は費用に残ります。','stock',[q.i],true,'red',w)
}
function reviseBid(){
 const q=mandate()
 if(!q||q.stage!==1||q.due<=g.week)return false
 const price=Math.max(q.price,q.ask),funds=Math.ceil(price*(100-q.stake)),d=diligence(q.i)
 if(g.cash+q.funds<funds+d.reserved+d.expense)return false
 if(funds>q.funds)charge(funds-q.funds,'追加買付資金を預託',null)
 Object.assign(q,{price,funds,stage:2,due:g.week+2})
 return true
}
function negotiations(){
 const w=g.week+1,q=mandate();if(!q||q.due>w)return
 const p=offices().prices[q.i],d=diligence(q.i)
 if(q.stage===0){
  if(q.premium<q.need-12)return abandon('先方が提示額を過小と判断し、再交渉を拒否しました。',w)
  if(q.alternate>=0&&q.counter>q.price*1.24)return abandon(brands[q.alternate]+'の提示が当社を24%超上回り、先方は他社との優先交渉に入りました。',w)
  q.ask=Math.ceil(Math.max(q.base*(1+q.need/100),p.quote*1.11,q.counter*1.025)*100)/100
  q.stage=1;q.due=w+3
  const gap=Math.max(0,Math.ceil(q.ask*(100-q.stake))-q.funds)
  post(p.name+'から回答', (q.alternate>=0?brands[q.alternate]+'も買付を提案。':'')+(gap?'追加で'+gap+'万円を求めています。':'提示額で合意可能です。')+'3週以内に最終判断を。','stock',[q.i],true,'firm',w)
  return
 }
 if(q.stage===1)return abandon('最終回答の期限を過ぎました。',w)
 if(p.quote>q.price*1.06||!p.sites)return abandon('対象企業の状況が変わり、株主の同意を得られませんでした。',w)
 if(g.cash<d.expense+d.reserved)return abandon('統合費用と運転資金が足りず決済できません。',w)
 p.basis=(p.basis??q.stake*q.base)+q.funds
 p.owned=true;p.stake=100
 p.integration={since:w,due:w+4,stage:0,stress:d.stress,lost:0,amount:q.funds,base:d.expense}
 charge(d.expense,p.name+'の契約移管とシステム接続費','maFee')
 delete offices().offer
 post(p.name+'の買収成立','4週以内に統合方針を決めてください。未選択なら別ブランドで運営します。','stock',[q.i],true,'firm',w)
}
const policies=['独立運営','教材・本部を統合','現場の待遇を維持']
function policyTerms(i,k){
 const p=offices().prices[i],t=p.integration,d=diligence(i)
 if(!t)return null
 const cost=[0,23*p.sites,12*p.sites][k]
 const net=[-2*p.sites,5*p.sites+4*d.shared,-4*p.sites][k]
 const risk=clamp(t.stress*[1,1.85,.32][k],.01,.55)
 return {cost,net,risk}
}
function adoptPolicy(i,k){
 const p=offices().prices[i],t=p.integration
 if(!t||t.stage||!policies[k])return false
 const a=policyTerms(i,k)
 if(a.cost>0&&a.cost>g.cash)return false
 if(a.cost)charge(a.cost,p.name+'の'+policies[k],'maFee')
 Object.assign(t,{stage:1,policy:k,until:g.week+13,risk:a.risk,net:a.net})
 return true
}
function integrationWeek(){
 offices().prices.forEach((p,i)=>{
  const t=p.integration
  if(!t||t.stage===2)return
  if(!t.stage&&t.due<=g.week)adoptPolicy(i,0)
  if(t.stage!==1)return
  for(const {r} of holdings(i)){
   const kids=rollClass(r)
   for(let j of grades){
    const loss=bin(kids[j],1-(1-t.risk)**(1/13))
    kids[j]-=loss;r.n-=loss;t.lost+=loss
   }
  }
  if(g.week+1>=t.until){
   p.synergy=t.net;t.stage=2
   post(p.name+'の統合完了',policies[t.policy]+'で追加退塾は'+t.lost+'人。翌週から本部損益に月'+(t.net>0?'+':'')+t.net+'万円を反映します。','stock',[i],true,'firm',g.week+1)
  }
 })
}

// School group contracts compete for the same teachers as the private classes.
const delivery=['自社講師','外部講師と分担','専任チーム']
function boardBook(){
 return offices().board??={next:0,seq:0,open:[],active:[],history:[]}
}
function localTeams(region){
 return g.schools.filter(b=>!b.build&&areas[b.id].region===region)
}
function consultingLoad(b){
 if(b.fc)return 0
 return sum(offices().board?.active||[],v=>v.sites.includes(b.id)?v.load:0)
}
function contractBoost(b,i){
 return sum(offices().board?.active||[],v=>v.sites.includes(b.id)&&v.grade===i?.33:0)
}
function bidTerms(o,ids,fee,k){
 const teams=ids.map(school).filter(b=>b&&!b.build&&areas[b.id].region===o.region)
 const required=o.size,load=[10,5,1.5][k],per=round([.98,2.45,3.6][k]*required*10)/10
 const prep=required*[14,19,26][k],quality=sum(teams,b=>stats(b).quality)/Math.max(1,teams.length)
 const lesson=!!readyFor(o.topic,o.grade)
 const reputation=clamp((g.rep-35)/5,-6,12)
 const skill=quality*.62+reputation+(lesson?10:0)+(managed(3)?3:0)+[0,1,3][k]
 const score=round(skill+34*(1.64-fee/o.max))
 const valid=teams.length===required&&new Set(ids).size===required&&fee<=o.max&&fee>=Math.floor(o.max*.6)&&g.cash>=prep&&delivery[k]&&o.due>g.week
 return {load,per,prep,quality,lesson,score,valid,net:fee-per*o.duration-prep}
}
function fileBid(id,ids,fee,k){
 const o=boardBook().open.find(v=>v.id===id)
 if(!o||o.bid||!Number.isInteger(fee))return false
 const terms=bidTerms(o,ids,fee,k)
 if(!terms.valid)return false
 charge(terms.prep,o.name+'の提案・人員確保','pitchCost')
 o.bid={sites:ids.slice(),fee,k,...terms}
 return true
}
function outsource(id){
 const t=boardBook().active.find(v=>v.id===id)
 if(!t||t.k===2||g.cash<t.size*8)return false
 charge(t.size*8,t.name+'へ専任講師を増員','deliveryCost')
 t.spent+=t.size*8;t.k=2;t.load=1.5;t.per=round(3.6*t.size*10)/10
 return true
}
function askDistrict(){
 const a=boardBook(),w=g.week
 if(!offices().office||a.next>w||g.schools.length<2)return
 const options=regions.map((r,i)=>i).filter(i=>localTeams(i).length>=2)
 if(!options.length)return
 const count=Math.min(options.length,1+Number(g.schools.length>=7))
 for(let j=0;j<count;j++){
  const region=options[a.seq%options.length]
  const towns=localTeams(region),size=Math.min(towns.length,2+Math.floor(Math.random()*3))
  const grade=fiscal().k<22?weightedIndex([.23,.34,.43]):weightedIndex([.5,.43,.07])
  const topic=weightedIndex(subjects.map(s=>s.fit[grade]**3))
  const candidates=offices().prices.map((p,i)=>({i,score:p.owned||p.profit<=0?-1:Math.random()+(profiles[i][3]===grade?.7:0)+holdings(i).filter(v=>areas[v.id].region===region).length*.09})).sort((a,b)=>b.score-a.score)
  const rival=candidates[0].score<0?-1:candidates[0].i
  const name=schoolsAround[towns[Math.floor(Math.random()*towns.length)].id]+'学園グループ'
  const duration=16,max=round((7.1+Math.random()*2.5)*size*duration)
  const target=64+round(Math.random()*10)
  const o={id:++a.seq,name,topic,region,grade,size,duration,max,rival,target,due:w+4,rivalScore:rival<0?45:round(56+Math.random()*14+3*(offices().prices[rival].tier||0))}
  a.open.push(o)
  post(name+'の授業公募',gradeName(grade)+'の'+subjects[topic].name+'を'+size+'校で担当。上限'+max+'万円。4週以内に見積を提出できます。','tenderDesk',[o.id],true,'firm')
 }
 a.next=w+13
}
function settleBids(){
 const a=boardBook()
 for(const o of a.open.filter(v=>v.due<=g.week)){
  const q=o.bid,competitor=o.rival>=0&&!offices().prices[o.rival].owned?o.rival:-1
  const threshold=competitor<0?45:o.rivalScore
  const won=q&&q.score>=threshold&&q.sites.every(v=>school(v)&&!school(v).build)
  if(won){
   a.active.push({...o,...q,start:g.week,end:g.week+o.duration,points:0,spent:q.prep,receipts:0})
   post(o.name+'と契約',q.fee+'万円で受注。採点は自社'+q.score+'点、選定基準'+threshold+'点。毎週の指導品質で最終入金額が決まります。','directorRoom',[],true,'profit')
  }else{
   if(competitor>=0){
    const p=offices().prices[competitor]
    const sites=holdings(competitor).filter(h=>areas[h.id].region===o.region).sort((a,b)=>b.r.n-a.r.n).slice(0,o.size)
    for(let {r} of sites)r.schoolDeal={grade:o.grade,until:g.week+o.duration}
    p.buffer+=round(o.max*.26)
    p.move=o.name+'の進路授業を受託'
   }
   const lost=competitor<0?'受託先なし':brands[competitor]+'が受注'
   const msg=q?'自社'+q.score+'点、選定基準'+threshold+'点。提案費'+q.prep+'万円を計上。':'今回は提案を見送り。'
   a.history.unshift({name:o.name,week:g.week,result:lost,net:q?-q.prep:0,detail:msg})
   post(o.name+'は'+lost,msg+(competitor<0?'':' 先方は16週間、地元の'+gradeName(o.grade)+'募集に有利。'),'directorRoom',[],!!q,'red')
  }
 }
 a.open=a.open.filter(o=>o.due>g.week)
 a.history.length=Math.min(16,a.history.length)
}
function courseContracts(){
 const a=boardBook(),w=g.week
 let revenue=0,cost=0
 for(const t of a.active){
  const quality=sum(t.sites,id=>{
   const b=school(id)
   return b&&!b.build?clamp(stats(b).quality+(t.lesson?5:0)+[0,3,7][t.k],0,100):0
  })/t.size
  t.points+=quality
  const actual=t.points/(w-t.start+1)
  const last=w+1>=t.end,ok=actual>=t.target
  const pay=t.fee*(.65/t.duration+(last&&ok?.35:0))
  revenue+=pay;cost+=t.per;t.spent+=t.per;t.receipts+=pay
  if(!last&&w+1===t.start+8)post(t.name+'の中間評価','平均'+round(actual)+'点、基準'+t.target+'点。'+(ok?'現在は達成圏内です。':'専任講師を手配すると校舎の負荷を減らせます。'),'directorRoom',[],!ok,'firm',w+1)
  if(last){
   const delta=t.receipts-t.spent
   g.rep=clamp(g.rep+(ok?4:-5),1,100)
   const detail='平均'+actual.toFixed(1)+'点 ／ 基準'+t.target+'点。'+(ok?'成果報酬を獲得。評判＋4。':'成果報酬を逃しました。評判−5。')
   a.history.unshift({week:w+1,name:t.name,result:ok?'達成':'未達',net:delta,detail})
   post(t.name+'の授業終了',detail+' 直接損益'+round(delta)+'万円。','directorRoom',[],true,ok?'profit':'red',w+1)
  }
 }
 a.active=a.active.filter(t=>t.end>w+1)
 journal('contractRev',revenue);journal('deliveryCost',cost)
 return {revenue,cost}
}
function boardWeek(){
 const reply=mandate()
 if(reply?.stage===1&&reply.due===g.week+1)post(brands[reply.i]+'への回答は今週まで','期限を過ぎると預託金が返還され、交渉を打ち切ります。','stock',[reply.i],true,'red')
 if(offices().board)settleBids()
 askDistrict()
}


// A rival can recruit existing families only if it has spare seats and can fund
// the trial. These moves are separate from new applicants in the station ledger.
function transferRisk(b,i,x=stats(b)){
 const rivals=g.market[b.id].filter(r=>!offices().prices[r.id].owned&&r.n<rivalCap(r)&&offices().prices[r.id].buffer>36)
 let best={rate:0}
 if(!b.kids[i]||i===2&&fiscal().k>=38)return best
 const paid=b.bills[i]/b.kids[i],missed=(b.session?.miss||0)/Math.max(1,count(b))
 for(const r of rivals){
  const price=rivalFee(r,i),difference=clamp(1-price/paid,0,.5)
  const shortage=Math.max(0,72-x.quality)+Math.max(0,64-mastery(b,i))*.6
  const campaign=campaigning(r,i),fit=profiles[r.id][3]===i
  const issue=shortage*.0017+missed*.15+difference*.084
  const rate=clamp((issue+(campaign?.023:0)+(fit?.008:0)-.009)*(weeklyFocus(b)===3?.28:1)*(campaign?1.32:1)*(1-(b.loyal?.[i]||0)*3),0,.16)
  if(rate>best.rate)best={rate,r,price,why:difference>.16?'月謝の差':missed>.03?'追加指導の待ち時間':shortage>6?'指導への不満':campaign?'他校の体験募集':'他校の専門講座'}
 }
 return best
}
function transferWeek(b,x){
 if(!b.weeks||b.build||b.fc)return
 if((g.week+1)%4!==0)return
 for(let i of grades){
  const t=transferRisk(b,i,x)
  if(!t.rate)continue
  const {r}=t,p=offices().prices[r.id]
  const n=Math.min(rivalCap(r)-r.n,bin(b.kids[i],t.rate),Math.floor(p.buffer/1.5))
  if(!n)continue
  const cost=b.bills[i]/b.kids[i]*n
  b.bills[i]-=cost;b.kids[i]-=n;b.left+=n
  for(let j=0;j<n;j++)rivalJoin(r,i)
  p.buffer-=n*1.5
  const entry={w:g.week+1,n,i,who:r.id,why:t.why,cost}
  ;(b.moves??=[]).unshift(entry);b.moves.length=Math.min(12,b.moves.length)
  post(areas[b.id].name+'校の'+gradeName(i)+'が'+brands[r.id]+'へ',n+'人が'+t.why+'を理由に転塾。月謝の減少は'+(Math.round(cost*10)/10)+'万円。','district',[b.id],n>=3,'red',g.week+1)
 }
}
