// One household, one destination. This week's visitors already know which schools
// they are considering. The same private draw is kept through edits and saves.
const familyNames='佐藤 鈴木 田中 森 林 今井 小西 高田 池田 藤原 加藤 前田 中村 遠藤 坂本 岡本 木村 清水 井口 川上 吉田 本田 石井 近藤 中川 小林 佐々木 高橋 山本 和田 橋本 大久保 井上 中島 阿部 横山 豊田 大塚 小川 石田 三浦 秋山 岩井 中野 福田 上野 小原 斎藤 伊藤 田村 武田'.split(' ')
const wishes=[
 ['推薦で何を書けるか、今から知りたいです','部活動の経験をどう書けばいいですか','志望理由書の最初の一行で止まっています'],
 ['英検は部活を続けながら取れますか','次の試験で準2級から2級に上げたいです','出願までにあと一度しか受けられません'],
 ['自分で研究テーマを決められなくて','調査した結果をどうまとめればいいですか','探究の成果を面接で伝えたいんです'],
 ['感想文と小論文の違いから教えてほしい','答案のどこを直せば点が伸びますか','志望校の過去問を見てほしいです'],
 ['高校に入って数学が急に難しくて','評定を落とすと、推薦が厳しいんです','最後の定期試験で評定を上げたいです'],
 ['今から受験を意識した勉強をしたいです','模試の時間が足りなくていつも焦ります','本番形式であと何点伸びるか知りたいです']
]
function railNeighbours(id){
 const all=new Set()
 for(const line of railLines[areas[id].region]){
  const k=line.indexOf(id)
  if(k<0)continue
  for(const i of [k-1,k+1])if(line[i]!=null)all.add(line[i])
 }
 return [...all]
}
function weightedIndex(weights){
 const total=sum(weights)
 let r=Math.random()*total
 if(!total)return -1
 return weights.findIndex(t=>(r-=t)<0)
}
function localInterest(id,i){
 const type=districts[id]
 const boost=({繁華:[1.55,1,1,1.3,.7,1],住宅:[.72,1.2,.8,.85,1.92,1],文教:[1.03,1,.94,1.16,.66,1.85],文化:[1.08,.96,2.1,1.2,.76,.82],都心:[1.3,.85,.7,1.33,.82,1.55],港町:[1.2,1.95,1,1,1,1]})[type]
 return subjects.map((s,k)=>s.fit[i]**2*boost[k]*(s.months.includes(fiscal().m)?1.75:.7))
}
function rivalFee(r,i){return Math.round(r.fee*[.76,1,1.46][i]*100)/100}
function readyFor(topic,i){
 return growth().catalog.find(p=>p.ready<=g.week&&p.topic===topic&&p.grade===i)
}
function visitPlan(b){
 if(b.pitchWork?.w===g.week)return b.pitchWork
 return null
}
function delegated(b){return !!b.chief||managed(0)&&!b.manual&&!interim(b)}
function scheduleGuests(b){
 if(b.build||b.fc||b.booking?.w===g.week)return
 const x=stats(b),rr=g.market[b.id],next=railNeighbours(b.id)
 const q=b.booking={w:g.week,visitors:[0,0,0],guests:[],other:[0,0,0]}
 const roster=familyNames.slice(),origin=next.length?next[(Math.floor(g.week/10)+b.id)%next.length]:b.id
 for(let i of grades){
  const f=x.funnel[i],tastes=localInterest(b.id,i)
  const n=randN(f.pool*(.66+Math.random()*.68))
  const raw=f.pull/f.total,visitRate=clamp(raw/.55,.008,.98)
  q.visitors[i]=n
  for(let j=0;j<n;j++){
   if(Math.random()>visitRate){q.other[i]++;continue}
   const topic=weightedIndex(tastes),r=rr[weightedIndex(f.alternatives.map((v,k)=>v*(freeTopic({topic},rr[k])?4:1)))]
   const home=next.length&&Math.random()<.5?Math.random()<.67?origin:next[Math.floor(Math.random()*next.length)]:b.id
   const name=roster.splice(Math.floor(Math.random()*roster.length),1)[0]||'匿名'
   const intent=weightedIndex([districts[b.id]==='住宅'?1.8:1,1.1,1.6,i===2?1.35:.68])
   const max=round(x.target*[.76,1,1.46][i]*(intent===0?.83+Math.random()*.31:.98+Math.random()*.33)*10)/10
   const paid=Math.random()<f.fraction
   q.guests.push({name,i,home,topic,intent,max,rid:r?.id??-1,paid,media:paid?weightedIndex(f.powers):-1,draw:Math.random(),base:raw/visitRate})
  }
 }
 if(b.newTrials){addReferralGuests(b,b.newTrials);delete b.newTrials}
}
function kindOfWork(b){
 const manual=visitPlan(b)
 if(manual)return manual
 const guests=b.booking?.guests||[]
 if(!delegated(b)||!guests.length||b.fatigue>=56||b.autoVisit===false)return null
 const style=b.chief?.style??offices().style
 const groups=subjects.map((_,i)=>guests.filter(t=>t.topic===i).length)
 if(Math.max(...groups)>=2&&style!==0)return {topic:groups.indexOf(Math.max(...groups)),auto:true}
 const priority=guests.map(t=>style===0?t.i*2+t.max/10:style===1?3-t.i:t.intent===1?2:1)
 return {guest:priority.indexOf(Math.max(...priority)),auto:true}
}
function choice(b,t,x,k,act){
 const rr=g.market[b.id].find(r=>r.id===t.rid),fee=feeFor(b,t.i)
 const target=x.target*[.76,1,1.46][t.i]
 const cost=fee/t.max,look=rr?rivalFee(rr,t.i):target
 const plan=method(b),grade=teachingFit(b,t.i),strength=rr&&profiles[rr.id][3]===t.i
 const own=subjects[t.topic].course===b.course
 const module=readyFor(t.topic,t.i)
 const weight=[
  clamp((1-cost)*(t.intent===0?1.06:.52),-.44,.13)+clamp((look-fee)/target*.12,-.07,.07),
  clamp((x.quality-74)*.004+(plan.mix[1]*.015)+(sessionType(b)===3?.055:0)-(x.n/x.cap>.84?.085:0),-.21,.13),
  (own?.077:-.034)+(grade-1)*.32+(module?.067:0),
  clamp((g.rep-38)*.0023+(b.grad?b.pass/b.grad-.55:0)*.19+(b.proven?.027:0),-.16,.18)
 ]
 const competitive=rr?(campaigning(rr,t.i)?.064:0)+(strength?.046:0)+((rr.fame-63)*.001)+(freeTopic(t,rr)?.29:0):-.045
 const commute=t.home!==b.id&&!b.big?.054:0
 const score=t.base-.053+(t.paid?trustLift[t.media]||0:0)+sum(weight)+weight[t.intent]*.75+clamp((x.sales-70)*.0025,-.07,.075)-competitive-commute
 const matched=act?.topic===t.topic,one=act?.guest===k
 const effect=(matched?.25+(module?.165:0)+(freeTopic(t,rr)?.135:0):one?.39+(t.intent===1?.11:0):0)*(act?.auto ? (b.chief ? .8 : talent(0)/94) : 1)
 const standard=clamp(score,.045,.94),odds=clamp(score+effect,.045,.978)
 return {odds,standard,weight,one,matched,fee,look,rr,module,competitive,commute}
}
function decisionReason(t,c,won,full,variant){
 if(full)return '席が埋まっていて、入れませんでした'
 if(won&&t.draw>=c.standard){
  if(c.one)return ['面談で週ごとの計画を立ててもらえました','個別に相談できて、苦手なところがわかりました','親も一緒に話せたのが決め手です'][t.i]
  if(c.module)return '「'+c.module.name+'」を体験できたのが決め手です'
  if(variant>=2)return ['先生の実演で、書き出しの方針が見えてきました','長文をどう読み進めるかイメージできました','最初の仮説の立て方が分かりました','書いた文章をその場で読んでくれました','試験範囲に合わせた解説がよかったです','問題を解く順番を教えてもらえました'][t.topic]
  return [['部活の経験から書く材料が見つかりました','何を志望理由にするか見えてきました'],['英検と部活を両立できそうと思いました','体験で英検の苦手な問題を解けました'],['身近な題材から研究を始められそうです','体験で調査の進め方が分かりました'],['先生が答案を直す過程を見せてくれました','小論文で根拠を示すコツがつかめました'],['試験までにどこを復習すべきか分かりました','学校の教材で教えてもらえて安心です'],['時間の使い方を実際に練習できました','模試の復習に手応えがありました']][t.topic][variant%2]
 }
 const key=c.weight.map((n,i)=>n*(t.intent===i?1.75:1)),v=won?Math.max(...key):Math.min(...key)
 if(!won&&freeTopic(t,c.rr)&&t.draw-c.odds<.29)return subjects[t.topic].name+'の無料講座が決め手でした'
 if(!won&&c.rr&&c.fee>t.max&&c.look>c.fee)return '費用以外の条件にも引かれて他校を選びました'
 if(!won&&c.fee>t.max)return '月謝が予算を超えてしまいました'
 if(!won&&c.commute>0&&c.commute>-v&&t.draw-c.odds<.14)return '部活のあと、ここまで通うのが大変です'
 if(!won&&c.competitive>-v&&c.rr&&profiles[c.rr.id][3]===t.i)return gradeName(t.i)+'向けの指導が先方の強みでした'
 if(!won&&v>=-.02)return 'もう一方の教室の雰囲気が合いました'
 if(won&&v<=.018)return '体験で先生と話しやすかったです'
 const index=key.indexOf(v)
 if(index===2&&won){
  const lines=[
   ['書き出しで悩んでいたので、ここなら進められそうです','自分の経験と学びたいことをつなげられそうでした'],
   ['英検の面接に向けて、実際に英語を話す練習がしたいです','英検の苦手な長文を、ここで克服したいと思いました'],
   ['探究のテーマを一緒に考えてもらえそうでした','調べたことをどう発表するか、相談できるのが決め手でした'],
   ['小論文で自分の意見を組み立てる練習をしたいです','文章のどこを直せばいいか、具体的に聞けそうでした'],
   ['学校の成績を上げるため、次のテストまで続けてみます','定期試験で点を落とすところを相談できそうでした'],
   ['共通テストの時間配分を練習したいです','本番形式の問題に慣れたいので、ここで頑張ります']
  ]
  return lines[t.topic][Math.floor(t.draw*100)%2]
 }
 return (won?['月謝が予算に収まりました','質問しやすい授業が魅力でした',subjects[t.topic].name+'の指導が希望に合いました','先輩の合格実績で決めました']:['費用の折り合いがつきませんでした','もう少し個別に見てほしいです',subjects[t.topic].name+'をもっと深く学べるところにします','先輩の合格実績をもっと知りたかったです'])[index]
}
function workFatigue(a){return !a?0:a.guest!=null?4:7}
function decideGuests(b){
 scheduleGuests(b)
 const x=stats(b),q=b.booking,a=kindOfWork(b),rr=g.market[b.id]
 const d={w:g.week,visitors:q.visitors.slice(),ours:[0,0,0],lost:[0,0,0],full:0,other:0,results:rr.map(r=>({id:r.id,n:[0,0,0]}))}
 b.joined=0;b.leads=q.guests.length;b.decisions=[]
 b.sources=grades.map(i=>({spend:x.funnel[i].cash*portion(),leads:0,paid:0,joins:0,admit:0,ch:gradeChannel(b,i)}))
 function outside(i,r){
   if(r&&rivalJoin(r,i)){d.results.find(j=>j.id===r.id).n[i]++;d.lost[i]++;return r.id}
   d.other++;return -1
 }
 for(const [k,t] of q.guests.entries()){
  const i=t.i,s=b.sources[i],c=choice(b,t,x,k,a),full=count(b)>=x.cap
  s.leads++;if(t.paid)s.paid++
  const won=!full&&t.draw<c.odds
  let winner=-1
  if(t.paid&&t.media>=0){
   s.attributed??={}
   const channel=s.attributed[t.media]??={visits:0,joins:0,fees:0}
   channel.visits++
   if(won){channel.joins++;channel.fees+=c.fee}
  }
  if(won){
   contract(b,i,1);s.joins++;if(t.paid)s.admit++;d.ours[i]++
  }else{
   if(full&&t.draw<c.odds)d.full++
   winner=outside(i,c.rr)
  }
  const changed=won&&t.draw>=c.standard
  b.decisions.push({name:t.name,via:t.paid?t.media:-1,referred:t.referred,home:t.home,i,topic:t.topic,rid:t.rid,winner,won,changed,fee:c.fee,reason:decisionReason(t,c,won,full&&t.draw<c.odds,b.decisions.filter(d=>d.topic===t.topic&&d.changed).length)})
 }
 for(let i of grades){
   const f=x.funnel[i]
   for(let j=0;j<q.other[i];j++)outside(i,rr[weightedIndex([...f.alternatives,f.wait])])
 }
 b.admissions={w:g.week,mode:a?.auto?companyRole(b):a?'創業者':'通常',result:b.decisions,topic:a?.topic,guest:a?.guest}
 b.comments=[...b.decisions.map(t=>({...t,w:g.week})),...(b.comments||[])].slice(0,24)
 b.lastDraw=d;(b.duels??=[]).unshift(d);b.duels.length=Math.min(13,b.duels.length);g.street[b.id]=d
 b.wear=workFatigue(a)
 for(const t of b.decisions){
  if(!t.won||!t.changed)continue
  b.loyal??=[0,0,0]
  b.loyal[t.i]=Math.min(.2,b.loyal[t.i]+.032)
 }
 delete b.pitchWork
}
function tenders(w){
 const eligible=[]
 for(let b of g.schools){
  if(b.build||b.pitch||!competition(b).top||b.alliance?.until>w||b.nextInvite>w||b.weeks<2)continue
  b.localTrust=Math.min(22,(b.localTrust||0)+sum(b.decisions||[],t=>t.won?1:0)+Math.max(0,stats(b).quality-70)*.018)
  if(b.localTrust>=7&&Math.random()<.07+.013*b.localTrust)eligible.push(b)
 }
 if(!eligible.length)return
 const b=eligible.sort((a,b)=>b.localTrust-a.localTrust)[0]
 pitch(b.id);b.localTrust=0;b.nextInvite=w+10+Math.floor(Math.random()*9)
}

// A commuter can introduce new families at the station they travel from.
// These are new referrals. They don't change the records of past enrolments.
function leadAt(id){return g.introductions?.target===id?g.introductions:null}
function fieldVisitCost(l){return 5+l.list.length}
function reactToLeads(){
 const w=g.week,l=g.introductions
 for(const b of g.schools){
  if(b.build)continue
  const ledger=b.feeder??=[]
  for(const d of b.decisions||[]){
   if(d.referred||!d.won||d.home===b.id||networkSchool(d.home))continue
   ledger.push({w,home:d.home,i:d.i,topic:d.topic,name:d.name,changed:d.changed})
  }
  b.feeder=ledger.filter(d=>d.w>w-18).slice(-36)
 }
 if(l){
  const src=school(l.source),b=networkSchool(l.target),loc=areas[l.target].name
  if(b&&!b.build){
   if(b.fc)settleReferralFC(l,b)
   else{
    b.newTrials={...l,local:true}
    post(loc+'校に紹介の'+l.list.length+'組が来校','近隣校の保護者からの紹介です。今週の体験授業に参加します。','trials',[b.id],true,'profit')
   }
   delete g.introductions
  }else if(l.until<=w||!src){
   const candidates=g.market[l.target].filter(r=>!offices().prices[r.id].owned)
   let n=0
   for(const t of l.list){
    const rival=candidates[weightedIndex(candidates.map(r=>competitorPower(r,t.i)))]
    if(rival&&Math.random()<.67&&rivalJoin(rival,t.i)){n++}
   }
   post(loc+'の紹介期限が終了',n?'検討中の'+l.list.length+'組のうち'+n+'組は地元の競合に入塾しました。':'保護者が見学を見送りました。','district',[l.target],false,'red')
   delete g.introductions
  }
  return
 }
 if(w<(g.nextIntro||0)||fiscal().k>=43)return
 const options=[]
 for(const b of g.schools)for(const target of railNeighbours(b.id)){
   if(b.build||networkSchool(target)||!lotsOf(target).some(available))continue
   const cluster=b.feeder?.filter(d=>d.home===target&&d.w>(g.visited?.[target]||0))||[]
   if(cluster.length>=3){
     const warmth=clamp(.05+Math.max(0,stats(b).quality-60)*.003+.04*(cluster.length-3)+.052*cluster.filter(d=>d.changed).length,.05,.68)
     if(Math.random()<warmth)options.push({b,target,cluster})
   }
 }
 if(!options.length)return
 const {b,target,cluster}=options.sort((a,b)=>b.cluster.length-a.cluster.length)[0]
 const list=[]
 const countNew=cluster.length+2+Math.floor(Math.random()*3)
 for(let i=0;i<Math.min(9,countNew);i++){
  const t=cluster[i%cluster.length]
  list.push({i:t.i===2&&fiscal().k>25?1:t.i,topic:t.topic})
 }
 const first=cluster.at(-1)
 g.introductions={source:b.id,target,w,until:w+8,list,advocate:first.name,base:cluster.length}
 g.nextIntro=w+8+Math.floor(Math.random()*9)
 ;(g.visited??={})[target]=w
 // Rivals can decide to bid on these premises before our enrolment window closes.
 const availableSite=lotsOf(target).find(t=>selectable(t)&&!t.hold&&!t.offer)
 if(availableSite&&Math.random()<.72){
  const firm=offices().prices.map((p,i)=>({p,i})).filter(({p,i})=>(i<5||p.sites<(i===5?4:6))&&!p.owned&&p.buffer>areas[target].rent*5+160&&p.profit>0&&!g.market[target].some(t=>t.id===i)&&!g.plots.some(l=>l.offer?.i===i)).sort((a,b)=>siteWeight(b.i,areas[target],availableSite)-siteWeight(a.i,areas[target],availableSite))[0]
  if(firm)offerLot(availableSite,firm.i,w+3,hard())
 }
 post(areas[target].name+'から'+list.length+'組の紹介',areas[b.id].name+'校の'+first.name+'さんが、地元の保護者に紹介してくれました。新しい教室か出張体験会を希望しています。','invites',[target],true,'profit')
}
function settleReferralFC(l,b){
 let n=0
 for(const t of l.list)if(count(b)<stats(b).cap&&Math.random()<clamp(.58+(stats(b).quality-70)*.009,.2,.88)){contract(b,t.i,1);n++}
 post(areas[b.id].name+'の加盟校に紹介',l.list.length+'組を加盟店に引き継いで、'+n+'人が入塾。翌週からロイヤリティを計上します。','district',[b.id],true,'profit')
}
function holdSession(id){
 const l=leadAt(id)
 if(!l||networkSchool(id)||g.cash<fieldVisitCost(l))return false
 const b=school(l.source)
 if(!b||!b.booking||b.build)return false
 charge(fieldVisitCost(l),areas[id].name+'で出張体験会','ad',b.id)
 b.fatigue=clamp(b.fatigue+8,0,100)
 addReferralGuests(b,l)
 delete g.introductions
 return true
}
function addReferralGuests(b,l){
 const q=b.booking,rr=g.market[b.id],x=stats(b)
 const availableNames=familyNames.filter(n=>n!==l.advocate&&!q.guests.some(t=>t.name===n))
 for(const {topic,i} of l.list){
   const r=rr[weightedIndex(x.funnel[i].alternatives)]
   q.visitors[i]++
   q.guests.push({name:availableNames.splice(Math.floor(Math.random()*availableNames.length),1)[0]||'匿名',i,home:l.target,topic,intent:2,max:round(x.target*[.76,1,1.46][i]*(.97+Math.random()*.27)*10)/10,rid:r?.id??-1,paid:false,media:2,draw:Math.random(),base:l.local?.86:.51,referred:true})
 }
}

// Competitors spend their own expansion fund to win back a segment that
// repeatedly chose the player's school. Their offer is local and time-limited.
function promotion(b){
 return g.market[b.id].find(r=>r.special?.until>g.week&&!offices().prices[r.id].owned)
}
function counterOffer(b,w){
 const people=b.decisions||[]
 for(const r of g.market[b.id]){
   const p=offices().prices[r.id]
   if(p.owned)continue
   r.missed=(r.missed||[]).filter(o=>o.w>w-8)
   for(const t of people)if(t.won&&t.rid===r.id)r.missed.push({topic:t.topic,w})
   if(r.missed.length<3||b.counterAfter>w||r.special?.until>w||p.buffer<52||promotion(b))continue
   const seen=subjects.map((_,i)=>r.missed.filter(m=>m.topic===i).length)
   const topic=seen.indexOf(Math.max(...seen)),lost=r.missed.length
   if(seen[topic]<2)continue
   const cost=10+areas[b.id].rent*.2
   p.buffer-=cost
   r.special={topic,until:w+6};r.missed=[];b.counterAfter=w+9+Math.floor(Math.random()*7)
   p.move=areas[b.id].name+'で'+subjects[topic].name+'講座を無料開放'
   post(brands[r.id]+'が'+subjects[topic].name+'講座を無料に',areas[b.id].name+'校との比較で'+lost+'人を逃し、6週限定の対抗策です。同じ科目を希望する家庭が先方に傾きます。','trials',[b.id],false,'red')
 }
}
function freeTopic(t,r){
 return !!r&&r.special?.until>g.week&&r.special.topic===t.topic&&!offices().prices[r.id].owned
}
