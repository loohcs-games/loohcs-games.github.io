// Town enrolment is cleared once per week. A prospective family can sign only one regular course.
const schoolsAround=['井の頭','新都心','立教通り','北沢','青南','港南','桜台','緑が丘','多摩川','みなと','立南','氷川','上野山','丸の内','南町田','大師','武庫','浪速','城東','夕陽丘','堂島','船場','千里','高槻南','江坂','仁徳','百道','高宮','香椎浜','筑紫','舞鶴','住吉','愛宕','城南','東陵','春日']
const districts=['文教','繁華','繁華','文化','繁華','文教','住宅','文教','住宅','港町','住宅','繁華','文化','都心','住宅','繁華','文教','繁華','住宅','文教','都心','都心','住宅','住宅','繁華','文化','文教','文化','港町','住宅','繁華','都心','港町','文教','港町','住宅']
const localMix={文教:[.92,1,1.21],住宅:[1.42,1.1,.76],文化:[1.17,1.2,.86],都心:[.70,1,1.38],繁華:[.80,1,1.28],港町:[1,1.21,1]}
const localText={文教:'難関大志望が多く、合格実績を重視。',住宅:'定期試験対策を探す高1が多く、月謝に敏感。',文化:'高1・高2が多く、探究や個別指導が人気。',都心:'広域から高3が通う。合格実績と駅からの距離が決め手。',繁華:'乗り換え客と高3が多い。駅前の大型校は看板効果が高い。',港町:'高2の進路相談と英語への関心が高い。'}
const shades=['#086b65','#295ac5','#a43654','#d45a26','#7546b8','#0c7799']
const corpColors=['#247195','#ed8935','#6951ac','#c44966','#679148','#168e94','#bd4c2c']
const cityNames=['東京','大阪','福岡'],hub=[4,20,30]
const routePoints=[
 [[24,37],[50,34],[49,18],[34,51],[54,51],[77,55],[13,80],[39,67],[56,73],[64,90],[7,28],[30,7],[71,17],[80,35],[16,63],[82,74]],
 [[12,31],[47,65],[82,46],[66,79],[47,40],[47,53],[29,9],[79,16],[39,24],[36,90]],
 [[22,42],[46,62],[80,21],[63,76],[46,42],[68,50],[9,25],[24,65],[58,15],[86,87]]]
const railLines=[
 [[10,0,1,13],[11,2,1,4,7,6],[14,3,4,5,13,12,2],[4,8,9,15,5]],
 [[16,20,18,23],[22,24,20,21,17,25],[18,19,17]],
 [[32,26,30,31,28,34],[33,27,30,34],[27,29,35,31]]]
function zone(id){return routePoints[areas[id].region][id-cityStart[areas[id].region]]}
const firstChar=s=>[...s][0],localSchool=id=>schoolsAround[id]+'高校'
function boot(mode='manager'){
 const s=expand(start(mode))
 s.corp.name='青葉アカデミー';s.corp.autoEvents=true
 s.city=0;s.here=4;s.saved=[];s.briefs=[];s.journal=[];s.nextFair=4;s.focus={};s.first={};s.street=[];s.offers=[];s.cup=[];s.activeWeek=0
 s.market.forEach((v,id)=>{
  const entries=v.filter(r=>r.unit!=null||r.id>=5)
  for(let r of v)if(!entries.includes(r)&&entries.length<Math.min(3,areas[id].rivals))entries.push(r)
  s.market[id]=entries.map((r,j)=>{
    r.n=round(areas[id].demand*(.35+.16*Math.random())+j*3)
    r.fee=profiles[r.id][2];r.fame=54+round(Math.random()*26);r.ad=10;r.idea=0;r.history=[]
    return r
  })
 })
 s.corp.prices.forEach((p,i)=>{p.buffer=420+70*i;p.history=[];markFirm(s,i,true)})
 return extendNation(s)
}
function colour(){return shades[offices().color]}
function companyRole(b){return b.fc?'加盟店':b.chief?b.chief.name:interim(b)?'代行中':managed(0)&&!b.manual?'運営部':'自分'}
function ownerLoad(b){
 if(offices().exchange)return interim(b)?4:b.fc||b.chief||managed(0)&&!b.manual?0:Number(coverage().owner.length>1)
 if(b.fc||b.chief||managed(0)&&!b.manual)return 0
 return Math.max(0,g.schools.filter(v=>v.id!==b.id&&!v.chief&&(!managed(0)||v.manual)).length)
}
function post(title,body,page='report',args=[],hot=false,kind='news',w=g.week){
 g.journal.unshift({title,body,page,args,hot,kind,w});if(g.journal.length>130)g.journal.length=130
 if(hot)g.stop=true
}
function population(id){
 const a=areas[id],k=fiscal().k,boost=localMix[districts[id]]
 const term=k<13?[1.45,1.05,1.23]:k<27?[.81,1.09,1.42]:k<38?[1.05,1.24,.67]:k<44?[1.12,1.52,.20]:[1.48,1.69,.04]
 const enrolled=sum(g.market[id],r=>r.n)+(networkSchool(id)?count(networkSchool(id)):0)
 const vacant=clamp(1-(enrolled/a.demand-1.65)*.17,.68,1.04)
 const weekly=vacant*a.demand*.044*seasonAt()*offices().index[a.region]/100*(g.boom?.id===id&&g.boom.until>g.week?1.52:1)
 return grades.map(i=>weekly*boost[i]*[.27,.34,.39][i]*term[i]*(g.climate?.until>g.week&&g.climate.grade===i?g.climate.effect:1))
}
function buzz(b,i){return sum((b.hits||[]).filter(h=>h.until>g.week&&h.grade===i),h=>h.power)}
function competitorPower(r,i){
 const profile=profiles[r.id],t=offices().prices[r.id].tier||0
 const saturation=r.n>=rivalCap(r)?0:clamp(1-.72*r.n/rivalCap(r),.22,1)
 const exec=offices().prices[r.id].hire
 const strength=(exec?.until>g.week?1+exec.skill/500:1)*(.59+r.fame/160+Math.sqrt(r.ad/97))*(campaigning(r,i)?1.48:1)*(r.schoolDeal?.until>g.week&&r.schoolDeal.grade===i?1.37:1)*(hard()?1.14:1)
 return saturation*strength*(r.unit?1.26:1)*(profile[3]===i?1.42+t*.17:.84)*clamp((profile[2]/r.fee)**2,.55,1.7)*(r.deal?.grade===i&&r.deal.until>g.week?2:1)*(r.launch>g.week?1.2:1)
}
function division(b,cap,exposure,appeal,quality){
 const pool=population(b.id),peers=g.market[b.id],n=count(b),local=districts[b.id],mgr=b.chief
 const modifier=(b.course===2?[.43,.82,1.27]:b.course===1?[1.22,1.11,.9]:[1.12,1,.94])
 const capacity=clamp(1-n/(b.course===0?75:b.course===1?48:38),.12,1)
 const reach=(b.big?['繁華','都心'].includes(local)?1.53:1.35:1)*capacity
 const story=(g.rep+49)/85*(1+reputationLift(b))*(1+Math.min(.34,n*.008))
 return grades.map(i=>{
  const alternatives=peers.map(r=>competitorPower(r,i))
  const cash=gradeAd(b,i)*(1-shares(b,i)),powers=flight(b,i),paidPower=sum(powers)
  const organic=.59*story+contractBoost(b,i)+(b.alliance?.grade===i&&b.alliance.until>g.week?1.62:0)+Math.min(1.35,buzz(b,i))
  const highPaid=feeFor(b,i)/(b.fee*[.76,1,1.46][i])
  const value=clamp(highPaid**(local==='住宅'?-3.7:-2.65),.14,2.2)
  const fit=teachingFit(b,i)*modifier[i]*(b.course===1&&local==='文化'?1.2:1)*(b.course===2&&local==='文教'?1.21:1)
  const launch=b.weeks<4?1.34:1
  const factor=launch*value*fit*exposure*appeal*reach*(mgr?1+(mgr.sales-60)/185:1)
  const pull=(organic+paidPower)*factor
  const wait=.35+Math.max(0,3-peers.length)*.18
  const total=pull+sum(alternatives)+wait
  const expected=pool[i]*pull/total
  const leads=expected/clamp(.29+quality/510+Math.min(0,1-highPaid)*.16,.15,.74)
  const fraction=paidPower/(organic+paidPower)
  return {powers,factor,natural:organic,pull,wait,alternatives,total,pool:pool[i],fraction,leads,organic:leads*(1-fraction),paid:leads*fraction,cash,expected}
 })
}
function shareWeek(id,b){
 const rivals=g.market[id],n=population(id),x=b&&stats(b)
 const dist={w:g.week,visitors:[0,0,0],ours:[0,0,0],lost:[0,0,0],full:0,other:0,results:rivals.map(r=>({id:r.id,n:[0,0,0]}))}
 if(b){b.joined=0;b.leads=0;b.sources=grades.map(i=>({spend:x.funnel[i].cash*portion(),leads:0,paid:0,joins:0,admit:0,ch:gradeChannel(b,i)}))}
 for(let i of grades){
  const f=x?.funnel[i],powers=f?.alternatives||rivals.map(r=>competitorPower(r,i)),pull=f?.pull||0
  const customers=randN(n[i]*(.66+Math.random()*.68))
  dist.visitors[i]=customers
  const src=b?.sources[i]
  for(let j=0;j<customers;j++){
   let roll=Math.random()*(f?.total||sum(powers)+.35)
   const paid=f&&Math.random()<f.fraction
   if(roll<pull&&count(b)<x.cap){
    contract(b,i,1);src.joins++;src.leads++;if(paid){src.paid++;src.admit++}
    dist.ours[i]++;continue
   }
   if(roll<pull){dist.full++;roll=pull+Math.random()*(sum(powers)+.35)}
   if(b&&Math.random()<clamp((f.leads-f.expected)/Math.max(.01,f.pool-f.expected),.04,.92)){src.leads++;if(paid)src.paid++}
   roll-=pull
   let winner=powers.findIndex(p=>(roll-=p)<0)
   if(winner<0){dist.other++;continue}
   let r=rivals[winner]
   if(!rivalJoin(r,i)){dist.other++;continue}
   dist.results[winner].n[i]++;dist.lost[i]++
  }
  if(b)b.leads+=src.leads
 }
 if(b){b.lastDraw=dist;(b.duels??=[]).unshift(dist);b.duels.length=Math.min(13,b.duels.length)}
 g.street[id]=dist
}
function runTown(){
 const endYear=fiscal().k===51
 for(let a of areas){
  const b=networkSchool(a.id)
  if(!b||b.build)shareWeek(a.id,null)
  for(let r of g.market[a.id]){
   rivalTerm(r,endYear)
  }
 }
}
function repute(b,r,p){
 const boom=r.review>=72&&r.buyers>=Math.min(6,r.seats*.45)&&r.delta>0
 p.sessions=(p.sessions||0)+1;p.profit=(p.profit||0)+r.delta
 p.tickets=(p.tickets||0)+r.buyers;p.regular=(p.regular||0)+r.joined
 if(boom){
  r.hit=true;p.hits=(p.hits||0)+1
  ;(b.hits??=[]).push({pid:p.id,grade:r.grade,until:g.week+14,power:.76})
  post('「'+p.name+'」が評判に',areas[b.id].name+'で受講'+r.buyers+'人、満足度'+r.review+'。13週間、'+gradeName(r.grade)+'の通常募集にも口コミが波及。','sell',[p.id],true,'lab',g.week+1)
 }else post(p.name+'の最終日',r.buyers+'人が受講し、'+r.joined+'人が入塾。講座損益は'+round(r.delta*10)/10+'万円。','products',[2],true,'lab',g.week+1)
}


const strategyNames=['利益重視','進級重視','拡大重視']
function headList(id){
 const block=Math.floor(g.week/8)
 return [0,1,2].map(i=>{
  const key=(block*3+i+id*7)%names.length,t=candidate(772121*key+29986)
  return {key,name:names[key],style:i,sales:i===2?92:t.sales,skill:i===1?94:t.skill,wage:[14,20,19][i]+key%5}
 }).filter(t=>!allSupervisors().some(v=>v.name===t.name)&&!g.schools.some(b=>b.team.some(v=>v.name===t.name)))
}
function allSupervisors(){return g.schools.filter(v=>v.chief).map(v=>v.chief)}
function appoint(id,key,salary){
 const b=school(id),a=headList(id).find(t=>t.key===key)
 if(!b||!a||g.cash<26||salary<a.wage||b.chief)return false
 charge(26,a.name+'を校舎長に登用','hr',id)
 b.chief={...a,salary,begin:g.week,reports:[],renew:g.week+52}
 b.capAd=30;b.lockAds=false;b.autoClass=true;b.manual=true;b.lockFee=false
 post(a.name+'が校舎長に就任',areas[id].name+'の運営方針は'+strategyNames[a.style]+'。広告の上限・月謝改定の権限はいつでも変更できます。','leadership',[id])
 return true
}
function boardMeeting(){
 const c=offices()
 if(managed(2)){
  if(g.cash<120&&g.debt+100<=credit()){g.debt+=100;charge(-100,'CFOが運転資金を調達',null)}
  else if(g.cash>520&&g.debt>0){let pay=Math.min(g.debt,100);g.debt-=pay;charge(pay,'CFOが繰上返済',null)}
 }
 for(const b of g.schools){
  if(b.build)continue
  const x=stats(b),r=x.n/x.cap,boss=b.chief,office=managed(0)&&!b.manual&&!interim(b)
  if(boss||office){
   const style=boss?.style??c.style
   const before=[b.ad,b.fee,b.priority||0]
   if(!b.lockAds){
    const budget=r>.94?0:r>.76?5:r>.57?[6,12,17][style]:[13,20,28][style]
    b.ad=Math.min(g.cash<140?5:b.capAd??32,budget)
    const spring=fiscal().k>=26
    b.split=style===1?[.43,.44,.13]:spring?[.33,.53,.14]:style===0?[.14,.28,.58]:[.25,.35,.40]
    b.outlets=style===1?[1,3,0]:[1,5,0]
   }
   if(!b.lockFee&&g.week%4===0)b.fee=clamp(round(x.target*(r>.86?1.08:[1.02,.975,.91][style])*10)/10,2,10)
   if(b.autoClass!==false){
    b.priority=b.fatigue>25||r>.78?3:style===2&&b.fatigue<18&&r<.5?1:style===1?3:0
    b.service=b.fatigue>38?0:style===1?2:r<.75&&b.kids[2]>6?3:1
   }
   if(boss&&(b.ad!==before[0]||b.fee!==before[1]||b.priority!==before[2])){
    boss.reports.unshift({w:g.week,decision:(r>.76?'定員が近いため':b.fatigue>25?'疲労対策で':strategyNames[style]+'で')+'月謝'+b.fee+'万、広告'+round(b.ad)+'万に調整'})
    boss.reports.length=Math.min(12,boss.reports.length)
   }
  }
  if(managed(1)&&b.fatigue>14&&r>.72&&x.cap<b.cap&&b.team.length<6&&g.cash>220){
   const t=hiring().filter(t=>t.skill>=75&&t.pay+10<x.margin).sort((a,b)=>b.skill-a.skill)[0]
   if(t){b.team.push(t);accept(b,t);charge(15,'人事部が'+areas[b.id].name+'校に'+t.name+'を採用','hr',b.id)}
  }
 }
}
function pitch(id){
 const b=school(id),a=areas[id],vs=competition(b).top
 if(!vs||b.build||b.alliance?.until>g.week||b.pitch)return
 let i=fiscal().k>=30?g.week%2:Math.floor(Math.random()*3),price=8+Math.round(a.rent*.18)
 b.pitch={i,price,rid:vs.id,until:g.week+2}
 post(localSchool(id)+'が進路講座を公募',gradeName(i)+'向けの8週間。'+brands[vs.id]+'も参加を表明。予算と講師の余力はありますか。','tender',[id],true,'ad')
}
function acceptPitch(id,k){
 const b=school(id),p=b?.pitch
 if(!p||p.entered!=null||p.until<=g.week)return
 const cost=p.price*(k===2?2:1)
 if(k&&g.cash<cost)return
 if(k)charge(cost,localSchool(id)+' 進路講座の準備費','ad',id)
 p.entered=k;p.skill=stats(b).quality;p.strength=bidChance(b,k)
 if(k)b.fatigue=clamp(b.fatigue+(k===1?4:11),0,100)
}
function bidChance(b,k){
 const fit=growth().catalog.some(p=>p.grade===b.pitch.i&&p.ready<=g.week)
 return k?clamp(.41+(stats(b).quality-68)*.008+(fit?.19:0)+(k===2?.25:0)+(g.rep-30)*.003,.12,.95):0
}
function streetClose(){
 const w=g.week
 if(w>=g.nextFair){
  const options=seasons.filter((o,i)=>o[0]!==g.climate?.title&&(i!==5||fiscal().k>28))
  const [title,story,grade,effect]=options[Math.floor(Math.random()*options.length)]
  g.climate={title,story,grade,effect,until:w+5}
  post(title,story+' '+gradeName(grade)+'の需要が5週間、平常時の'+round(effect*100)+'%に。','marketing',[],false,'ad')
  g.nextFair=w+9+Math.floor(Math.random()*7)
 }
 if(w%13===5){
  let r=g.schools.length?areas[g.schools[Math.floor(Math.random()*g.schools.length)].id].region:g.city
  let a=areas.filter(t=>t.region===r&&!networkSchool(t.id)&&lotsOf(t.id).some(selectable))
  if(a.length){
   let id=a[Math.floor(a.length*Math.random())].id;g.boom={id,until:w+14}
   post(areas[id].name+'で臨時の入塾需要',localSchool(id)+'が新校舎の工事で移転。14週間、駅周辺の需要が52%増。','visit',[id],false,'map')
  }
 }
 tenders(w)
 for(const b of g.schools){
  const id=b.id,x=stats(b),name=areas[id].name+'校',head=b.chief
  if(b.weeks===0&&!b.build)post(name+'、本日開校',courses[b.course].name+'で最初の生徒を迎えます。月の固定費は'+round(x.fixed)+'万円。黒字化の目安は'+x.breakEven+'人。','branch',[id],true,'opening')
  if(b.weeks===1)post(name+'の最初の一週間',b.joined+'人が入塾。'+(sum(b.lastDraw.lost)?'他社に決めた家庭は'+sum(b.lastDraw.lost)+'組。':'')+'駅の入塾動向が届きました。','district',[id],true,'school')
  if(!b.earned&&x.margin>0&&b.weeks>0){
   b.earned=w;post(name+'が初の月間黒字見込み',count(b)+'人の月謝で固定費と変動費をまかえるようになりました。次の候補駅で同じ授業を試せます。','branch',[id],true,'profit')
  }
  if(b.streak===4&&!b.before.proven)post(name+'が4週連続で黒字に','系列校への紹介が始まります。'+(hqReady()&&!offices().office?'本社を開設できます。':''),hqReady()?'hq':'properties',[],true,'profit')
  const c=competition(b)
  if(!b.before.lead&&c.lead)post(areas[id].name+'で在籍首位に',brands[c.top.id]+'を抜きました。周辺の教室にも紹介が増えます。','district',[id],true,'profit')
  if(b.before.lead&&!c.lead&&c.top)post(brands[c.top.id]+'が首位を奪取',areas[id].name+'で首位まであと'+c.gap+'人。','district',[id],false,'red')
  if(b.pitch&&b.pitch.until<=w){
   const p=b.pitch,r=g.market[id].find(t=>t.id===p.rid),won=p.entered&&Math.random()<(p.strength||0)
   if(won)b.alliance={grade:p.i,until:w+8}
   else if(r)r.deal={grade:p.i,until:w+8}
   post(localSchool(id)+'の選考結果',won?'採択されました。8週間、'+gradeName(p.i)+'の募集で優位に立ちます。':r?brands[r.id]+'が獲得。8週間、'+gradeName(p.i)+'の募集で優位に。':'契約は見送りになりました。','district',[id],true,won?'profit':'red')
   delete b.pitch
  }
  if(head&&w>=head.renew-4&&!head.ask){
    head.ask=head.salary+(x.margin>35?3:1)
    if(managed(1)&&head.ask<=head.wage+6&&x.margin>10){head.salary=head.ask;head.renew+=52;delete head.ask;note('人事部が'+head.name+'と契約を更新')}
    else post(head.name+'から契約更新の相談',name+'の校舎長。希望月給は'+head.ask+'万円。期限まで4週。','leadership',[id],true,'firm')
  }
  if(head&&w>=head.renew){delete b.chief;b.priority=0;b.manual=!managed(0);post(head.name+'が退職',name+'の運営を引き継いでください。','leadership',[id],true,'red')}
  b.hits=(b.hits||[]).filter(h=>h.until>w)
 }
 reactToLeads()
 for(const school of g.schools){
  if(!school.build&&school.weeks>0)counterOffer(school,w)
  scheduleGuests(school)
 }
 for(const l of g.landMail){
   const won=l.text.includes('週間確保'),lost=l.text.includes('入札保証金を返金')
   post(won?address(l)+'を落札！':lost?address(l)+'で競り負け':areas[l.id].name+'の物件速報',l.text.split('　').at(-1).replace('落札！ ',''),'lotNews',[l.id,l.big],true,won?'profit':lost?'red':'estate')
 }
 if(w%52===0&&g.schools.length){
   const a=g.reports[0]
   post('新年度の経営会議',a.grads+'人卒業、志望校合格 '+a.pass+'人、更新辞退 '+a.churn+'人。前期利益は'+round(a.profit)+'万円。','annual',[],true,'profit')
 }
 if(w%52===42&&g.schools.length){
   const a=april(g.schools)
   post('卒業まであと10週','現在の月謝売上 '+round(a.total)+'万。新規の入塾がなければ進級後は約'+round(a.future)+'万円です。','marketing',[],true,'ad')
 }
 const p=venture().models.find(v=>v.ready===w),q=growth().catalog.find(v=>v.ready===w)
 if(p)post('「'+p.name+'」が完成','教室ごとに導入費と担当上限を確認できます。','planPage',[venture().models.indexOf(p)],true,'lab')
 if(q)post('「'+q.name+'」の教材が完成','最初は1校で試験開講。価格と広告配分を決めましょう。','sell',[q.id],true,'lab')
 for(const [i,n] of Object.entries(venture().awards))if(n===w)post('経営目標を達成',pathsToGrow[i]+'を達成しました。','goals',[],true,'profit')
}

