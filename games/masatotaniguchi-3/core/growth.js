// Each launch owns its creative, recruitment funnel, and contribution ledger.
// Amounts are in 万円. Tuition from regular contracts stays on the school ledger.
const subjects=[
 {name:'志望理由書',sample:'志望理由書スタジオ',base:3.2,fit:[.48,.95,1.42],months:[3,4,5,6,7,8],copy:'出願前の高3に強い。早い時期は高2にも需要。',course:2},
 {name:'英検対策',sample:'英検突破ゼミ',base:2.8,fit:[1.16,1.22,.85],months:[1,4,5,8,9,12],copy:'試験前に需要が高まり、低学年から集めやすい。',course:1},
 {name:'探究',sample:'探究プロジェクト',base:3.6,fit:[1.36,1.1,.45],months:[3,4,7,8,10],copy:'春と夏に強い。学校との連携に向く。',course:2},
 {name:'小論文',sample:'論証と添削の教室',base:3.1,fit:[.6,1.12,1.3],months:[6,7,8,9,10,11],copy:'秋の選抜に向けた準備。添削との相性が良い。',course:2},
 {name:'定期試験',sample:'定期試験の得点設計',base:2.1,fit:[1.28,1.12,.65],months:[2,5,6,7,9,11],copy:'地元の高校生が中心。価格と通いやすさを重視。',course:0},
 {name:'共通テスト',sample:'共通テスト実戦演習',base:3.4,fit:[.34,1.06,1.45],months:[1,7,8,10,11,12],copy:'高3の秋冬が中心。年明けは高2の需要が伸びる。',course:0}
]
const formats=[
 {name:'教室講義',seats:18,mult:1,unit:.28,work:5,dev:0,fixed:8,merit:0},
 {name:'少人数演習',seats:10,mult:1.37,unit:.48,work:8,dev:5,fixed:10,merit:7},
 {name:'オンライン',seats:30,mult:.78,unit:.18,work:3,dev:13,fixed:6,merit:-4}
]
const extras=[
 ['添削指導',9,.47,7,'原稿に個別コメント。小論文・志望理由書で高評価。'],
 ['保護者面談',6,.23,3,'家庭との接点をつくり、通常コースへの入塾を後押し。'],
 ['映像教材',14,.12,5,'復習に活用。オンライン配信や動画広告とも好相性。'],
 ['模擬試験',8,.32,4,'得点を可視化。試験対策講座の評価を高める。']
]
const media=[
 {name:'検索広告',desc:'すぐに比較する受験生',lag:0,cost:1.72,trust:1.19,ages:[.72,1,1.4],angle:1},
 {name:'SNS広告',desc:'高1・高2の認知を広げる',lag:1,cost:.85,trust:.65,ages:[1.5,1.25,.62],angle:0},
 {name:'友人紹介',desc:'在校生が多いほど有利',lag:0,cost:1.27,trust:1.5,ages:[1,1.13,.94],angle:2},
 {name:'高校セミナー',desc:'高校との接点をつくる',lag:2,cost:1.23,trust:1.04,ages:[1.32,1.22,.82],angle:0},
 {name:'駅広告',desc:'駅近の校舎で地域に浸透',lag:1,cost:1.45,trust:.83,ages:[1.05,1.1,.94],angle:2},
 {name:'動画広告',desc:'授業の内容を伝える',lag:2,cost:1.02,trust:.81,ages:[1.05,1.33,.93],angle:1}
]
const messages=['学びの面白さ','合格・得点','講師の伴走'],offers=['通常募集','無料体験','早割15%']
function growth(s=g){
 if(!s.corp.lab)s.corp.lab={serial:1,catalog:[],runs:[],notice:[],last:0}
 return s.corp.lab
}
const specBy=id=>growth().catalog.find(p=>p.id===id)
const runBy=id=>growth().runs.find(p=>p.id===id)
const nameOf=p=>p?p.name:'通常コース'
const remaining=r=>Math.max(0,r.end-g.week)
const allowedName=t=>String(t).replace(/[<>&"'`]/g,'').trim().slice(0,20)
function config(p){
 const design=formats[p.format],mods=p.mods,base=subjects[p.topic],blocks=p.blocks
 const dev=round((12+design.dev+blocks*4+sum(mods,i=>extras[i][1]))*(p.parent?.54:1)*(1-talent(3)*.0026))
 const time=Math.max(1,2+Math.floor(mods.length/2)+(blocks>2?1:0)+(p.format===2?1:0)-(p.parent?1:0)-(managed(3)?1:0))
 const unit=design.unit*blocks+sum(mods,i=>extras[i][2])
 const fixed=round(design.fixed*blocks*.88)
 const fair=base.base*[.81,1,1.29][p.grade]*design.mult*(.52+.48*blocks)+sum(mods,i=>extras[i][2]*1.25)
 const quality=design.merit+sum(mods,i=>extras[i][3])+(mods.includes(0)&&[0,3].includes(p.topic)?6:0)+(mods.includes(3)&&[1,4,5].includes(p.topic)?6:0)+(mods.includes(2)&&p.format===2?5:0)+Math.min(8,(p.rev||1)*2-2)
 return {dev,time,unit,fixed,fair,quality,work:design.work+mods.length*1.4,seats:design.seats,weeks:blocks}
}
function develop(plan){
 const lab=growth(),cfg=config(plan),name=allowedName(plan.name)
 if(!name||g.cash<cfg.dev||lab.catalog.some(p=>p.ready>g.week)||!g.schools.length)return false
 const p={...plan,mods:[...plan.mods],name,id:lab.serial++,start:g.week,ready:g.week+cfg.time,dev:cfg.dev}
 charge(cfg.dev,'「'+name+'」の開発を開始','dev');lab.catalog.unshift(p);return p
}
const activeAt=id=>growth().runs.filter(r=>!r.done&&r.site===id)
function loadOn(b){
 return consultingLoad(b)+sum(activeAt(b.id),r=>r.pid&&g.week>=r.teach?config(specBy(r.pid)).work:1.1)
}
function topical(p,w=g.week){
 if(!p)return 1
 const m=fiscal(w).m,t=subjects[p.topic]
 return (t.months.includes(m)?1.22:.77)*t.fit[p.grade]*(p.grade===2&&m>=1&&m<=3?(p.topic===5&&m===1?1:.33):1)
}
function demand(p,b,when=g.week){
 let a=areas[b.id],fit=p?topical(p,when):seasonAt(when),local=offices().index[a.region]/100
 let match=p&&subjects[p.topic].course===b.course?1.13:1
 return fit*match*local*(.46+a.demand/152)*(hard()?.9:1)/(1+g.market[b.id].length*.065)
}
function traffic(ch,b,p,age,angle){
 const m=media[ch]
 let ref=ch===2?Math.min(1.42,count(b)/23):1
 let mult=ch===0?1.22/(1+g.market[b.id].length*.075):ch===3&&p?.topic===2?1.43:ch===4?(b.big?1.44:.86):ch===5&&p?.mods.includes(2)?1.43:1
 return ref*mult*m.ages[age]*(angle===m.angle?1.24:.91)
}
function makeRun(plan,id){
 plan=prepareCampaign(plan,id)
 let b=school(id),p=specBy(plan.pid),cfg=p&&config(p),lag=plan.unified&&!plan.share?0:Math.max(...plan.channels.map(i=>media[i].lag)),start=g.week
 const teach=start+plan.weeks+lag
 const ledger=plan.channels.map(ch=>({ch,inquiries:0,visits:0,buyers:0,joined:0,spent:0,sales:0,expense:0}))
 if(plan.internal)ledger[0].ch=-2
 if(p&&!plan.internal)ledger.push({ch:-1,inquiries:0,visits:0,buyers:0,joined:0,spent:0,sales:0,expense:0})
 if(plan.unified&&!plan.internal)plan.budget=gradeAd(b,p.grade)*plan.share*sum(Array.from({length:plan.weeks},(_,i)=>portion(g.week+i)))
 return {...plan,weights:{...plan.weights},channels:[...plan.channels],grade:p?p.grade:plan.grade,site:id,start,teach,end:teach+(cfg?.weeks||0),seats:cfg?(cfg.seats*(b.big?1.25:1)|0):0,ledger,spent:0,buyers:0,joined:0,visits:0,inquiries:0,sales:0,expense:0,missed:0,done:false,scores:[],review:0}
}
function eligible(plan,b){
 if(b)plan=prepareCampaign(plan,b.id)
 const p=specBy(plan.pid)
 if(!b||b.build||plan.pid&&(!p||p.ready>g.week)||!plan.channels.length)return false
 let ongoing=activeAt(b.id)
 if(plan.unified&&(makeRun(plan,b.id).end>g.week+52-fiscal().k||ongoing.some(r=>r.unified&&r.grade===plan.grade)))return false
 if(plan.internal&&!(b.kids[p.grade]>(b.bought?.[p.topic+'-'+p.grade]||0)))return false
 if((p?p.grade:plan.grade)===2&&makeRun(plan,b.id).end>=g.week+52-fiscal().k)return false
 return ongoing.length<2&&!ongoing.some(r=>r.pid===plan.pid)&&!((!plan.unified||plan.share>0)&&plan.channels.includes(2)&&count(b)===0)
}
function launch(plan,ids){
 const lab=growth(),p=specBy(plan.pid)
 if(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!eligible(plan,school(id)))||g.cash<plan.budget*ids.length)return false
 if(p&&(ids.length>1||lab.runs.some(r=>r.pid===p.id&&!r.done))&&!lab.runs.some(r=>r.pid===p.id&&r.done&&!r.cancelled))return false
 for(let id of ids){
  let r=makeRun(plan,id);r.id=lab.serial++;lab.runs.unshift(r)
 }
 note(nameOf(p)+'の募集を'+ids.length+'校で開始。')
 return true
}
function alertLab(text,kind,id){
 let lab=growth();lab.newCount=(lab.newCount||0)+1;note(text);lab.notice.unshift({text,kind,id});lab.notice.length=Math.min(12,lab.notice.length)
}
function joinRegular(b,r,line,n){
 const open=Math.max(0,stats(b).cap-count(b)),joined=Math.min(n,open)
 r.missed+=n-joined
 const grade=Math.min(2,r.grade+Number(Math.floor(g.week/52)>Math.floor(r.start/52)))
 b.kids[grade]+=joined;b.bills[grade]+=feeFor(b,grade)*joined;b.joined+=joined
 r.joined+=joined;line.joined+=joined
 const first=joined*(feeFor(b,grade)-materials(b))
 r.first=(r.first||0)+first;line.first=(line.first||0)+first
 return joined
}
function response(b,r,line,x,p,w,adBudget){
 const ch=line.ch,house=ch===-1,m=media[ch],cfg=p&&config(p)
 const match=house?1:traffic(ch,b,p,r.grade,r.angle)
 const old=sum(growth().runs,v=>v!==r&&v.site===r.site&&v.start>=w-12&&v.channels.includes(ch)?1:0)
 let attention=house?(2.3+count(b)*.046+(p?.hits?1:0)):adBudget*1.7/(m.cost*(1+.062*adBudget))*match/(1+.15*old)
 let desired=p?cfg.fair*(.55+areas[b.id].income/187+(x.quality-65)/420+cfg.quality/360):x.target
 const effective=p?r.price*(r.offer===2?.85:1):b.fee
 let pull=clamp((desired/effective)**1.65,.18,1.46)
 let reach=attention*demand(p,b,w)*(r.offer===1?1.24:1)*(1+g.rep*.003)*(.80+Math.random()*.40)
 let inquiries=randN(reach),visits=bin(inquiries,clamp((.44+x.sales*.0024+(r.offer===1?.12:0))*(house?1.12:m.trust**.55),.1,.98))
 let pct=p?(.49+(x.quality+cfg.quality-56)*.005)*pull:x.conversion*1.48*(r.grade===2&&fiscal().k>=39?.32:1)
 let buyers=bin(visits,clamp(pct*(house?1.05:m.trust**.52)*(r.offer===2&&!p?1.16:1),.02,.96))
 let cost=r.offer===1?visits*.28:0
 line.inquiries+=inquiries;r.inquiries+=inquiries;line.visits+=visits;r.visits+=visits
 b.leads+=inquiries
 if(p){
  const taken=Math.min(buyers,Math.max(0,r.seats-r.buyers));r.missed+=buyers-taken
  r.buyers+=taken;line.buyers+=taken
 }else{
  let joined=joinRegular(b,r,line,buyers)
  line.buyers+=joined;r.buyers+=joined
  if(r.offer===2)cost+=joined*feeFor(b,r.grade)*.15
 }
 line.expense+=cost;r.expense+=cost
}
function runCampaigns(b,x){
 let income=0,expense=0,spend=0,internal=0
 for(const r of activeAt(b.id)){
  let p=specBy(r.pid),cfg=p&&config(p),before=r.expense
  const week=g.week-r.start,total=sum(r.channels,i=>r.weights?.[i]||1)
  let lines=r.ledger.slice()
  if(lines.length>1){let shift=week%lines.length;lines=lines.slice(shift).concat(lines.slice(0,shift))}
  if(r.internal&&week===0)insideSales(b,r,p,x)
  if(!r.internal)for(const line of lines){
   let ch=line.ch,ad=r.budget/r.weeks*(r.weights?.[ch]||1)/total,offset=week-(ch===-1?0:media[ch].lag)
   if(r.unified&&ch>=0){
    r.history??=[]
    if(week<r.weeks){
     const cash=gradeAd(b,r.grade)*r.share*portion()
     r.history[week]=cash;line.spent+=cash;r.spent+=cash
    }
    ad=r.history[offset]||0
   }else if(ch>=0&&week<r.weeks){line.spent+=ad;r.spent+=ad;spend+=ad}
   if(offset>=0&&offset<r.weeks)response(b,r,line,x,p,g.week,ad)
  }
  if(p&&g.week>=r.teach)r.scores.push(x.quality)
  if(g.week+1>=r.end){
   if(p){
    let quality=sum(r.scores)/r.scores.length,ratio=r.buyers/r.seats
    r.review=r.buyers?round(clamp(quality*.79+cfg.quality+14-12*ratio-22*Math.max(0,r.price/cfg.fair-1)+Math.random()*8-4,15,99)):0
    let chance=clamp((r.review-30)*.005+(p.mods.includes(1)?.10:0)+(b.course===subjects[p.topic].course?.06:0)-x.premium*.36,.01,.64)
    for(const line of lines){
     line.sales=line.buyers*r.price*(r.offer===2?.85:1)
     line.expense+=cfg.unit*line.buyers
     r.sales+=line.sales
     if(!r.internal)joinRegular(b,r,line,bin(line.buyers,chance))
    }
    if(r.internal){internal+=r.sales;if(p.role===2)addRetention(b,r)}
    r.expense+=cfg.fixed+cfg.unit*r.buyers;income+=r.sales
    if(r.buyers>=4)g.rep=clamp(g.rep+(r.review>=80?1:r.review<52?-2:0),1,100)
   }
   if(r.unified)r.budget=r.spent
   r.done=true;r.delta=r.sales-r.expense-r.spent
   if(p)repute(b,r,p)
   alertLab(areas[b.id].name+'校・'+nameOf(p)+'　'+(p?'受講'+r.buyers+'人、':'')+(r.internal?'売上'+round(r.sales*10)/10+'万円':'入塾'+r.joined+'人'),'run',r.id)
  }
  expense+=r.expense-before
 }
 return {income,expense,spend,internal}
}
function nextMilestones(){
 const lab=growth()
 for(const p of lab.catalog)if(p.ready===g.week)alertLab('「'+p.name+'」の開発が完了。試験開講できます。','product',p.id)
}
function budgetDue(){
 return sum(growth().runs,r=>!r.unified&&!r.done&&g.week<r.start+r.weeks?r.budget/r.weeks:0)
}

