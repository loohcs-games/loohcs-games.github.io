// Sales of operating classrooms use real tenancies and the same enrolment pools as the main game.
// No sale of the player's own branch can settle without explicit acceptance.
function desk(){
 return offices().exchange??={auctions:[],offers:[],recent:[],closed:{},serial:0,next:0,priority:[]}
}
function managedSlots(){return managed(0)?3+Math.floor(talent(0)/16)+(managed(1)?2:0):0}
function coverage(sites=g.schools){
 const ranks=offices().exchange?.priority||[]
 const sorted=sites.filter(b=>!b.chief&&!b.build).sort((a,b)=>ranks.indexOf(b.id)-ranks.indexOf(a.id))
 const office=sorted.filter(b=>!b.manual).slice(0,managedSlots()).map(b=>b.id)
 const manual=sorted.filter(b=>!office.includes(b.id)).map(b=>b.id)
 return {office,owner:manual.slice(0,2),temp:manual.slice(2)}
}
function interim(b){return !!offices().exchange&&!b.chief&&!b.fc&&!b.build&&coverage().temp.includes(b.id)}
function agencyFee(id){return round(20*regions[areas[id].region].cost)}
function interimPay(b){return interim(b)?agencyFee(b.id):0}
function prioritySite(id){
 const d=desk()
 if(!school(id)||!interim(school(id)))return false
 d.priority=d.priority.filter(k=>k!==id);d.priority.push(id)
 return true
}
function escrowSchools(){return sum(offices().exchange?.auctions||[],q=>q.bid?.amount||0)}
function goodwill(){return sum(g.schools,b=>b.carry?.left||0)}
function amortize(){
 let total=0
 for(const b of g.schools){
  const v=b.carry
  if(!v||v.left<=0)continue
  const spent=Math.min(v.left,v.price/60*portion())
  v.left=Math.max(0,v.left-spent)
  if(v.left<1e-6)v.left=0
  total+=spent;journal('amort',spent,b.id)
 }
 return total
}
function recordDisposal(b,amount){
 const gain=amount-(b.carry?.left||0)
 if(gain){
  journal('siteGain',gain,b.id)
  g.pendingCosts=(g.pendingCosts||0)-gain
 }
 if(offices().exchange){
  const d=desk()
  d.offers=d.offers.filter(t=>t.id!==b.id);d.priority=d.priority.filter(k=>k!==b.id)
  d.closed[b.id]=g.week+26
 }
 if(g.introductions?.source===b.id)delete g.introductions
 if(offices().hqSite===b.id){
  const other=g.schools.find(t=>t!==b&&areas[t.id].region===offices().base)||g.schools.find(t=>t!==b)
  if(other){offices().hqSite=other.id;offices().base=areas[other.id].region}
 }
}
function canDispose(b){
 if(!b||g.loss||b.fc||b.build)return '営業中の直営校が対象です'
 if(g.schools.length<=1)return '直営の最終校は譲渡できません'
 if(activeAt(b.id).length||b.pitch?.entered||consultingLoad(b)||boardBook().open.some(t=>t.bid?.sites.includes(b.id)))return '講座・高校契約を履行中です'
 if(b.weeks<8||desk().closed[b.id]>g.week)return '取得・開校直後の再譲渡はできません'
 return ''
}
function saleAt(id){return offices().exchange?.offers.find(v=>v.id===id)}
function auctionAt(id){return offices().exchange?.auctions.find(v=>v.id===id)}
function bidTeacher(q){return g.market[q.id].find(r=>r.id===q.from&&r.unit===q.big)}
function firmCanPay(q){
 const p=offices().prices[q.to]
 return p&&!p.owned&&p.buffer>=q.price&&!g.market[q.id].some(r=>r.id===q.to)&&!lotsOf(q.id).some(l=>l.offer?.i===q.to)
}
function counterparties(id){
 const a=areas[id]
 return offices().prices.map((p,i)=>({p,i,affinity:siteWeight(i,a,{big:!!school(id)?.big})}))
 .filter(({p,i})=>!p.owned&&p.profit>0&&p.buffer>140&&!g.market[id].some(v=>v.id===i)&&!lotsOf(id).some(l=>l.offer?.i===i))
}
function repriceSchools(indices){
 for(const i of new Set(indices))Object.assign(offices().prices[i],firmResults(g,i))
}
function recordTrade(q,title,detail,hot=false){
 const d=desk()
 d.recent.unshift({id:q.id,no:q.no,w:g.week,title,detail})
 d.recent.length=Math.min(30,d.recent.length)
 if(hot)post(title,detail,'tradeRoomPage',[2],true,'deal')
}
function saleQuote(b,initial=false){
 if(canDispose(b)||saleAt(b.id)||count(b)<7)return
 const x=stats(b),id=b.id
 const value=round(Math.max(68,b.rent*2+count(b)*4+Math.max(0,x.margin)*28+Math.max(0,april([b]).future-x.fixed)*3))
 let offers=counterparties(id).map(({p,i,affinity})=>{
  const power=clamp(.8+affinity*.125+(profiles[i][3]===b.kids.indexOf(Math.max(...b.kids))?.11:0),.77,1.27)
  const limit=Math.min(Math.floor(p.buffer*.84),round(value*power*(1+Math.random()*.24)))
  return {to:i,limit,price:Math.floor(limit*(.80+Math.random()*.14))}
 }).filter(o=>o.price>=value*.58).sort((a,b)=>b.price-a.price)
 if(initial){
  const p=offices().prices[3]
  p.buffer=Math.max(3550,p.buffer)
  offers=[{to:3,price:2210,limit:2600+Math.floor(Math.random()*135)}]
 }
 if(!offers.length)return
 const q={...offers[0],no:++desk().serial,id,open:g.week,due:g.week+4,minimum:Math.max(1,Math.floor(count(b)*.82))}
 desk().offers.push(q)
 post(brands[q.to]+'が'+areas[id].name+'校の買収を提案','提示は'+q.price+'万円。返答がなければ現状を維持します。','saleRoom',[id,q.no],true,'deal')
 return q
}
function rejectSchool(no,detail='提案を辞退しました。校舎は引き続き自社で運営します。',hot=false){
 const d=desk(),q=d.offers.find(q=>q.no===no)
 if(!q)return false
 d.offers=d.offers.filter(v=>v!==q);d.closed[q.id]=g.week+13
 recordTrade(q,areas[q.id].name+'校の交渉終了',detail,hot)
 return true
}
function counterSchool(no,rise){
 const q=desk().offers.find(v=>v.no===no)
 if(!q||q.revised||q.pending||q.due<=g.week||![5,10,15,20,25,30].includes(rise)||canDispose(school(q.id))||!firmCanPay(q))return false
 q.pending=Math.ceil(q.price*(100+rise)/100);q.reply=g.week+1
 q.due=Math.max(q.due,q.reply+2)
 return true
}
function acceptSchool(no){
 const q=desk().offers.find(v=>v.no===no),b=q&&school(q.id)
 if(!q||q.pending||q.due<=g.week||canDispose(b)||!firmCanPay(q)||count(b)<q.minimum)return false
 const p=offices().prices[q.to],profit=q.price-(b.carry?.left||0)
 const kids=b.kids.map(n=>bin(n,clamp(.88+g.rep*.00075-b.fatigue*.0015,.65,.97)))
 const r={id:q.to,kids,n:sum(kids),fame:clamp(45+g.rep*.4,48,87),ad:12,fee:profiles[q.to][2],unit:!!b.big,rent:b.rent,until:g.week+52,history:[]}
 if(r.n>rivalCap(r))r.annex=true
 p.buffer-=q.price
 g.market[b.id].push(r)
 recordDisposal(b,q.price)
 if(b.team.some(t=>t.founder))g.founder=true
 g.schools=g.schools.filter(t=>t!==b)
 charge(-q.price,areas[b.id].name+'校を'+p.name+'に譲渡',null)
 repriceSchools([q.to])
 recordTrade(q,areas[b.id].name+'校を'+p.name+'に譲渡','入金 '+q.price+'万円、売却損益 '+round(profit)+'万円。'+count(b)+'人のうち'+r.n+'人が先方で継続。',true)
 return true
}
function listingPrice(id,r){
 const v=rivalPL(r,id),z=rollClass(r),senior=z[2]/Math.max(1,r.n)
 const demand=clamp(1-senior*(fiscal().k>=30?.65:.32),.35,1)
 return Math.max(65,round((r.rent*2.1+r.n*3.6+Math.max(0,v.net)*16)*demand))
}
function inviteSchools(){
 const d=desk(),week=g.week
 const pool=[]
 for(const a of areas){
  const id=a.id
  if(networkSchool(id)||auctionAt(id)||d.closed[id]>week||lotsOf(id).some(l=>l.bid||l.hold))continue
  for(const r of g.market[id]){
   if(r.unit==null||r.until<week+6||r.n<5||offices().prices[r.id].owned)continue
   const price=listingPrice(id,r),net=rivalPL(r,id).net
   const score=(net<6?1.5:1)+(r.until<week+18?.6:0)+Math.random()*2
   pool.push({id,r,price,score,local:a.region===g.city,net})
  }
 }
 const picks=pool.sort((a,b)=>b.score-a.score)
 const choices=[picks.find(t=>t.local),picks.find(t=>!t.local&&t.net>6),...picks]
 let added=0
 for(const t of choices){
  if(!t||auctionAt(t.id))continue
  const {id,r,price}=t
  const buyers=counterparties(id).filter(t=>t.p.buffer>=price*1.18).map(z=>({...z,bid:Math.min(Math.floor(z.p.buffer*.92),round(price*(.95+Math.random()*.32+z.affinity*.08)))})).sort((a,b)=>b.bid-a.bid)
  const bidder=buyers[0],q={id,from:r.id,big:r.unit,no:++d.serial,open:week,due:week+4,price,other:bidder?.i??-1,competing:bidder?.bid||0,original:r.n,skill:68+Math.floor(Math.random()*23),loyalty:.80+Math.random()*.14,fee:r.fee,team:names[(id+r.id*5)%names.length].split(' ')[0]+'講師'}
  d.auctions.push(q)
  if(lotsOf(id).some(l=>l.watch)||g.saved.includes(id))post(areas[id].name+'校が売りに出ました',brands[r.id]+'が最低'+price+'万円で入札を開始。','auctionRoom',[id,q.no],true,'deal')
  if(++added===3)break
 }
 d.next=week+7+Math.floor(Math.random()*4)
}
function setupExchange(){
 if(offices().exchange)return
 const d=desk()
 if(g.succession&&g.week===0&&school(0)&&!g.market[0].some(r=>r.id===3))saleQuote(school(0),true)
 inviteSchools()
}
function carryOffer(q,strategy){
 const r=bidTeacher(q)
 if(!r)return
 const b=previewSchool(q.id,q.big,0,clamp(q.fee,2,7),12,{name:strategy?q.team:'新任講師',skill:strategy?q.skill:76,sales:strategy?78:70,pay:strategy?38:29,founder:false})
 const cap=q.big?108:54
 const keep=clamp((q.survey?q.loyalty:.87)-(strategy?0:.205)+clamp((g.rep-50)*.0009,-.04,.04),.44,.976)
 const kids=rollClass(r).map(n=>round(n*keep))
 while(sum(kids)>cap)kids[kids.indexOf(Math.max(...kids))]--
 Object.assign(b,{id:q.id,build:0,air:[],born:g.week,weeks:0,kids,bills:kids.map((n,i)=>n*rivalFee(r,i)),factors:[.76,1,1.46]})
 while(count(b)>b.team.length*seats(b))b.team.push({name:'専任講師 '+b.team.length,skill:74,sales:70,pay:30,founder:false})
 return {b,keep,fee:round(24+r.rent*.5)+(strategy?52:0)}
}
function inspectSchool(no){
 const q=desk().auctions.find(t=>t.no===no)
 if(!q||q.survey||q.bid||g.loss||g.cash<12||!bidTeacher(q))return false
 charge(12,areas[q.id].name+'校の買収調査','maFee')
 q.survey=true;return true
}
function placeSchoolBid(no,price,strategy){
 const q=desk().auctions.find(t=>t.no===no)
 if(!q||g.loss||q.bid||q.due<=g.week||!Number.isInteger(price)||price<q.price||price>q.price*2||![0,1].includes(strategy)||!g.schools.length||networkSchool(q.id)||!bidTeacher(q)||offices().prices[q.from].owned||lotsOf(q.id).some(t=>t.bid||t.hold))return false
 const fees=carryOffer(q,strategy).fee
 if(price+fees>g.cash)return false
 q.bid={strategy,price,amount:price+fees,fees}
 charge(q.bid.amount,areas[q.id].name+'校の買付代金・移行費を預託',null)
 return true
}
function bidRival(q){
 const competitor=offices().prices[q.other]
 return !!(competitor&&!competitor.owned&&competitor.buffer>=q.competing&&q.competing>=q.price&&!g.market[q.id].some(r=>r.id===q.other)&&!lotsOf(q.id).some(l=>l.offer?.i===q.other))
}
function finishSchoolAuction(q){
 const r=bidTeacher(q),p=offices().prices[q.from],a=areas[q.id],v=q.bid
 const valid=r&&!p.owned&&!networkSchool(q.id)&&!lotsOf(q.id).some(l=>l.hold||l.bid)
 const rival=valid&&bidRival(q),beat=rival?q.competing:0
 const win=valid&&v&&v.price>beat
 const logged=v||g.saved.includes(q.id)||lotsOf(q.id).some(l=>l.watch)
 let title=a.name+'校は売却見送り',detail=valid?'最低価格を満たす入札がありませんでした。':'物件または経営権の状況が変わり、入札は取り消されました。'
 if(win){
  const {b}=carryOffer(q,v.strategy)
  const retention=clamp(q.loyalty-(v.strategy?0:.205)+clamp((g.rep-50)*.0009,-.04,.04),.44,.976)
  b.kids=rollClass(r).map(n=>bin(n,retention))
  while(count(b)>b.cap)b.kids[b.kids.indexOf(Math.max(...b.kids))]--
  while(count(b)>b.team.length*seats(b))b.team.push({name:'専任講師 '+b.team.length,skill:74,sales:70,pay:30,founder:false})
  b.bills=b.kids.map((n,i)=>n*rivalFee(r,i))
  b.carry={left:v.price,price:v.price,original:r.n,kept:count(b),from:q.from,at:g.week}
  g.market[q.id]=g.market[q.id].filter(z=>z!==r)
  g.schools.push(b);clearSite(b)
  p.buffer+=v.price
  journal('maFee',v.fees,b.id);g.pendingCosts=(g.pendingCosts||0)+v.fees
  repriceSchools([q.from]);scheduleGuests(b)
  title=a.name+'校を落札'
  detail='落札額'+v.price+'万円、移行費'+v.fees+'万円。'+r.n+'人のうち'+count(b)+'人が継続。'+(rival?brands[q.other]+'の提示は'+beat+'万円。':'対抗入札なし。')
 }else{
  if(rival){
   const acquirer=offices().prices[q.other]
   acquirer.buffer-=beat;p.buffer+=beat
   r.id=q.other;r.kids=rollClass(r).map(n=>bin(n,.86));r.n=sum(r.kids)
   r.fee=profiles[r.id][2];r.until=g.week+52;r.ad=15;r.history=[]
   delete r.special;delete r.push;delete r.schoolDeal
   repriceSchools([q.from,q.other])
   title=acquirer.name+'が'+a.name+'校を落札'
   detail=brands[q.from]+'から'+beat+'万円で取得。'+r.n+'人が継続。'
  }
  if(v){charge(-v.amount,a.name+'校の預託金返還',null);detail+=' 預託金は全額返還。'}
 }
 desk().closed[q.id]=g.week+26
 recordTrade(q,title,detail,!!logged)
}
function exchangeWeek(){
 const d=desk(),w=g.week
 for(const q of [...d.offers]){
  const b=school(q.id)
  if(!b||!firmCanPay(q)||count(b)<q.minimum){rejectSchool(q.no,'在籍数または買い手の状況が変わり、先方が提案を取り下げました。',true);continue}
  if(q.reply===w&&q.pending){
   if(q.pending>q.limit||q.pending>offices().prices[q.to].buffer){rejectSchool(q.no,'提示した'+q.pending+'万円を先方が拒否。元の提示額も失効しました。',true);continue}
   q.price=q.pending;delete q.pending;q.revised=true
   post(brands[q.to]+'が増額に合意',areas[q.id].name+'校に'+q.price+'万円を提示。承諾するまで移管されません。','saleRoom',[q.id,q.no],true,'deal')
  }
  if(q.due<=w)rejectSchool(q.no,'回答期限を経過しました。校舎は残ります。')
 }
 for(const q of d.auctions.filter(t=>t.due<=w))finishSchoolAuction(q)
 d.auctions=d.auctions.filter(t=>t.due>w)
 if(d.next<=w)inviteSchools()
 if(!d.offers.length&&g.schools.length>1&&w%13===6){
  const choices=g.schools.filter(b=>!canDispose(b)).map(b=>({b,rank:Math.random()*50+count(b)+Math.max(0,stats(b).margin)*.35})).sort((a,b)=>b.rank-a.rank)
  for(const {b} of choices)if(saleQuote(b))break
 }
}
function decisions(){
 const list=[]
 function put(key,due,title,text,fn,important=true){
  if(due>g.week)list.push({key,due,title,text,fn,important})
 }
 offices().people?.roster.forEach((a,i)=>{
  if(a?.request)put('o'+i,a.request.due,a.name+'の慰留',departments[i][1]+'・希望月給'+a.request.pay+'万','executives,'+i)
 })
 for(const q of desk().offers)if(!q.pending)put('s'+q.no,q.due,areas[q.id].name+'校の売却',brands[q.to]+'が'+q.price+'万円を提示','saleRoom,'+[q.id,q.no],!!q.revised)
 for(const q of desk().auctions)if(!q.bid&&(g.saved.includes(q.id)||lotsOf(q.id).some(l=>l.watch)))put('a'+q.no,q.due,areas[q.id].name+'校の入札',brands[q.from]+'が売出中','auctionRoom,'+[q.id,q.no],false)
 const m=mandate()
 if(m?.stage===1)put('m',m.due,brands[m.i]+'への最終回答','交渉中の企業買収','stock,'+m.i)
 offices().prices.forEach((p,i)=>{
  if(p.integration?.stage===0)put('i'+i,p.integration.due,p.name+'の統合','期限後は独立運営','stock,'+i)
 })
 for(const l of g.plots){
  if(l.hold)put('h'+l.id,l.hold.until,areas[l.id].name+'の予約物件','契約しないと予約金が失効','property,'+[l.id,l.big])
  else if(l.offer&&!l.bid&&(l.watch||g.saved.includes(l.id)))put('b'+l.id+l.big,l.offer.due,address(l),'競合の物件入札','property,'+[l.id,l.big],false)
 }
 for(const b of g.schools){
  if(b.chief?.ask)put('c'+b.id,b.chief.renew,b.chief.name+'の契約更新',areas[b.id].name+'校の校舎長','leadership,'+b.id)
  if(b.pitch&&!b.pitch.entered)put('p'+b.id,b.pitch.until,localSchool(b.id)+'の公募',areas[b.id].name+'校・'+gradeName(b.pitch.i),'tender,'+b.id,false)
 }
 for(const v of offices().board?.open||[])if(!v.bid)put('g'+v.id,v.due,v.name,'複数校での授業受託','tenderDesk,'+v.id,false)
 const intro=g.introductions
 if(intro)put('r'+intro.target,intro.until,areas[intro.target].name+'の紹介',intro.list.length+'組からの体験希望','invites,'+intro.target,false)
 return list.sort((a,b)=>Number(b.important)-Number(a.important)||a.due-b.due)
}
function keyWeek(ids,old){
 if(g.loss||g.cash<0)return '資金不足'
 if(!(g.week%52))return '年度末'
 const decision=decisions().find(t=>t.important&&(t.due<=g.week+1||!ids.has(t.key)))
 if(decision)return decision.title
 if(g.schools.some(t=>!t.build&&!t.weeks))return '校舎の営業開始'
 if(g.landMail.length)return '物件・加盟校の変化'
 const news=g.journal.find(e=>e.w===g.week&&e.hot&&(['stock','saleRoom','capTable','executives','tradeRoomPage'].includes(e.page)||e.page==='products'&&e.kind==='lab'||e.page==='clubPage'||e.page==='hq'))
 if(news)return news.title
 if(g.records.length>=2&&g.records.at(-2).cash>=200&&g.cash<200)return '現金が200万円未満'
 if(g.week%52===42&&g.schools.some(b=>b.kids[2]))return '卒業まで10週'
 if(old<g.week&&g.week%13===0&&g.schools.length>1&&sum(g.records.slice(-13),r=>r.profit)<0)return '四半期赤字'
 return ''
}
function skipToDecision(n){
 const old=g.week,initial=g.cash,ids=new Set(decisions().map(t=>t.key))
 let reason=''
 for(let j=0;j<n&&!g.loss;j++){
  advance()
  reason=keyWeek(ids,old)
  if(reason)break
 }
 const recent=g.records.slice(old)
 return {old,reason:reason||'指定期間が終了',delta:g.cash-initial,profit:sum(recent,t=>t.profit),joined:sum(recent,t=>t.joined),left:sum(recent,t=>t.left),grads:sum(recent,t=>t.grads||0),churn:sum(recent,t=>t.churn||0)}
}
