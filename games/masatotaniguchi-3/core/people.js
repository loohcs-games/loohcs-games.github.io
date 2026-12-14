// Executive employment, retention and the company's own share register.
// 30,000 founder shares. The IPO issues 10,000 public shares, then vested
// options can be exercised in the money. Grants are quoted in existing shares.
const officerNames=[
 ['桐谷 由紀','北原 翼','村瀬 玲','和泉 泰介','大井 紗季','本庄 優'],
 ['村上 晃','庄司 忍','清原 祐','小宮 澪','小池 栞','久保 楓'],
 ['工藤 葵','吉岡 理央','古川 恵','末吉 律','杉山 真琴','神谷 伊織'],
 ['佐野 理','相田 陸','日野 美和','梶 晴','早坂 透','武藤 杏']
]
const preferences=['安定収入','成長と株式','裁量と環境']
function ensurePeople(){
 const c=offices()
 if(!c.people)c.people={roster:[null,null,null,null],grants:[],moves:[],serial:0,departed:{},seed:Math.floor(Math.random()*1e6)}
 const data=c.people
 c.exec.forEach((e,i)=>{
  if(!e||data.roster[i])return
  const [dept,title,name,pay]=departments[i]
  data.roster[i]={name,pay,want:pay,skill:77,temper:0,care:72,serial:++data.serial,from:g.week,safe:g.week+8}
 })
 return data
}
function officer(i){return offices().people?.roster[i]||null}
function talent(i){return managed(i)?officer(i)?.skill??77:0}
function roleEffect(i,skill){
 const e=skill||0
 return [round(e/18),round(e/14),round(e*.25),round(e/18)][i]
}
function teamPool(i){
 const h=ensurePeople(),batch=Math.floor(g.week/8),d=departments[i]
 return officerNames[i].map((name,k)=>{
  const z=(h.seed+183*k+i*773+batch*461)%997
  const skill=60+((z*37+k*13)%39),temper=(i+k+batch)%3
  const want=round(d[3]+(skill-73)*.46+(temper===0?3:0))
  return {name,k,skill,temper,want,fee:d[4]+round((skill-72)*.52),order:(z*59)%47}
 }).filter(x=>!(h.departed[x.name]>g.week)&&!offices().prices.some(p=>p.hire?.name===x.name&&p.hire.until>g.week)).sort((a,b)=>a.order-b.order).slice(0,3)
}
function ownership(){
 const grants=offices().people?.grants||[],founder=30000,publicUnits=offices().issued?10000:0
 const exercised=sum(grants,t=>t.state==='exercised'?t.units:0),outstanding=sum(grants,t=>['vesting','vested'].includes(t.state)?t.units:0)
 const units=founder+publicUnits+exercised
 return {units,exercised,publicUnits,founder,outstanding,share:founder/units,diluted:founder/(units+outstanding)}
}
function grantCount(serial){
 return (offices().people?.grants||[]).filter(t=>t.serial===serial&&['vesting','vested'].includes(t.state))
}
function execWorkload(i){
 const c=offices()
 return [g.schools.filter(b=>!b.chief&&!b.manual).length+partners().length*.6,
  sum(g.schools,b=>b.team.length)+allSupervisors().length,
  g.schools.length+sum(c.prices,p=>p.owned?2:0)+(mandate()?4:0)+2*buildings().length,
  g.schools.length+growth().runs.filter(t=>!t.done).length*2+(c.board?.active.length||0)*2][i]
}
function conditions(i){
 const a=officer(i),work=execWorkload(i)
 const load=round(Math.max(0,work-(a.skill/10+(managed(1)?1:0))))
 const pay=round(a.want*(1+Math.min(.34,(g.week-a.from)/480)+Math.min(.32,work*.024)))
 const cash=g.cash<100||g.records.length>=8&&sum(g.records.slice(-8),v=>v.profit)<0
 const unvested=sum(grantCount(a.serial),t=>t.state==='vesting'?t.units:0)
 const lock=Math.min(19,unvested/30*(a.temper===1?1.15:.65))
 const retained=(a.benefits||[]).filter(x=>x.until>g.week)
 const covered=Math.min(pay*.35,sum(retained,x=>x.monthly))
 const gap=Math.max(0,pay-a.pay-covered)
 const target=clamp(77+Math.min(12,(a.pay+covered-pay)*2)-gap*(a.temper===0?2.8:1.4)-load*(a.temper===2?7:4)-(cash?14:0)+lock+(i!==1&&managed(1)?5:0),8,99)
 return {work,load,pay,target,cash,unvested,covered,reason:load?'担当範囲が広がりすぎています':gap>1?'仕事量に対して報酬が不足しています':cash?'業績の先行きに不安があります':'今の条件で仕事に集中できています'}
}
function dealTerms(i,k,salary,cash,pct,span){
 const h=ensurePeople(),existing=k===-1,who=existing?officer(i):teamPool(i).find(v=>v.k===k)
 if(!who)return {block:'候補者が変わりました'}
 const cap=ownership(),shares=round(cap.units*pct/100),basis=value()/cap.units
 const premium=existing?conditions(i):null
 const target=who.request?.pay??premium?.pay??who.want
 const credit=Math.min(target*.35,cash/12+Math.min(target*.28,(shares*basis)*(.08+[.12,.55,.3][who.temper])/(span/52+1)/12+Math.sqrt(pct)*[1.4,4.8,2.8][who.temper]))
 const received=salary+credit
 const cost=cash+(existing?0:who.fee)
 const min=round(target*[.88,.66,.75][who.temper])
 const block=g.loss?'営業終了':existing&&!who.request&&salary===who.pay&&!cash&&!shares?'現在と同じ契約です':!offices().office?'本社設立後に採用できます':!existing&&(managed(i)||sum(offices().exec)>=offices().office*2)?'役員枠がありません':
  !Number.isInteger(salary)||salary<10||salary>150||!Number.isInteger(cash)||cash<0||cash>200||![26,52,104].includes(span)||!(pct>=0&&pct<=3)?'提示条件を確認してください':
  g.cash<cost?'手元資金が不足しています':cap.exercised+cap.outstanding+shares>6000?'ストックオプション枠が不足しています':
  salary<min?'固定給の下限は月'+min+'万円です':received+.001<target?'本人の希望まで月換算であと'+Math.ceil(target-received)+'万円です':''
 return {block,who,cost,target,shares,basis,credit,received,share:cap.founder/(cap.units+cap.outstanding+shares),min}
}
function signExecutive(i,k,salary,cash,pct,span){
 const t=dealTerms(i,k,salary,cash,pct,span)
 if(t.block)return false
 const h=ensurePeople(),a=t.who,existing=k===-1
 if(!existing){
  Object.assign(a,{serial:++h.serial,from:g.week})
  offices().exec[i]=1;h.roster[i]=a
  charge(a.fee,a.name+'の採用費','hr')
 }
 if(cash)charge(cash,a.name+'へ契約一時金','executive')
 if(t.shares)h.grants.push({name:a.name,serial:a.serial,units:t.shares,strike:t.basis,at:g.week,vest:g.week+span,expires:g.week+span+156,state:'vesting'})
 a.benefits=(a.benefits||[]).filter(x=>x.until>g.week)
 const bonus=Math.min(t.credit,cash/12)
 if(bonus)a.benefits.push({monthly:bonus,until:g.week+52})
 if(t.credit>bonus)a.benefits.push({monthly:t.credit-bonus,until:g.week+span})
 const conceded=!existing||a.request||salary>a.pay||cash||t.shares
 a.pay=salary
 if(conceded){
  a.care=clamp(68+(t.received-t.target)*3+cash*.12,55,97)
  a.safe=g.week+(existing?10:4)
 }else a.care=Math.max(10,a.care-10)
 delete a.request
 note(a.name+'と'+departments[i][1]+'の契約を'+(existing?'更新':'締結')+'。固定給は月'+salary+'万円。')
 return true
}
function separate(i,dismiss=false){
 const a=officer(i)
 if(!a||g.loss||dismiss&&g.cash<a.pay)return false
 const h=ensurePeople(),t=a.request,p=t?.rid!=null?offices().prices[t.rid]:null
 if(dismiss)charge(a.pay,a.name+'の解任補償','executive')
 const joined=!dismiss&&p&&!p.owned&&p.buffer>=t.pay*2&&!(p.hire?.until>g.week)
 if(joined){
  p.hire={name:a.name,skill:a.skill,role:i,until:g.week+26,pay:t.pay}
  p.move=a.name+'を'+departments[i][1]+'に採用'
  p.buffer-=t.pay
 }
 const unvested=grantCount(a.serial).filter(o=>o.state==='vesting')
 unvested.forEach(t=>t.state='lost')
 h.roster[i]=null;offices().exec[i]=0
 h.departed[a.name]=g.week+26
 const reason=joined?p.name+'へ移籍':dismiss?'解任':'退任'
 h.moves.unshift({name:a.name,i,reason,w:g.week});h.moves.length=Math.min(18,h.moves.length)
 post(a.name+'が'+reason,['校舎運営を引き継いでください。','講師の自動採用が停止。','資金管理を引き継いでください。','新講座の開発支援が終了。'][i]+(unvested.length?'未確定の権利は失効。':''),'executives',[i],true,'red')
 return true
}
function settleOptions(){
 const h=ensurePeople()
 for(const t of h.grants){
  if(t.state==='vesting'&&g.week>=t.vest){
   t.state='vested'
   post(t.name+'の権利が確定',t.units+'株分。上場後、株価が行使価格を上回ると行使されます。','capTable',[],false,'firm')
  }
  if(t.state!=='vested')continue
  if(g.week>=t.expires){t.state='expired';continue}
  if(!offices().issued||value()/ownership().units<=t.strike)continue
  const amount=t.units*t.strike
  t.state='exercised';t.done=g.week
  charge(-amount,t.name+'が新株予約権を行使',null)
  post(t.name+'が権利行使',t.units+'株を発行。会社に'+round(amount)+'万円が入り、創業者の持分は'+(ownership().share*100).toFixed(2)+'%になりました。','capTable',[],true,'firm')
 }
}
function executiveWeek(){
 const h=ensurePeople()
 settleOptions()
 for(let i=0;i<4;i++){
  const a=officer(i);if(!a)continue
  if(a.request){
   if(g.week>=a.request.due)separate(i)
   else if(g.week===a.request.due-1)post(a.name+'の回答期限は今週','慰留するか退任を受け入れてください。','executives',[i],true,'red')
   continue
  }
  const z=conditions(i)
  a.care=clamp(a.care+(z.target-a.care)*.21+Math.random()*3-1.5,0,100)
  if(g.week<a.safe)continue
  const firms=offices().prices.map((p,rid)=>({p,rid})).filter(({p})=>!p.owned&&p.profit>0&&p.buffer>z.pay*4&&!(p.hire?.until>g.week))
  const chance=(hard()?.021:.012)*(a.skill/76)**2*(a.care>82?.42:1)*(z.unvested?.55:1)
  const raid=firms.length&&Math.random()<chance?firms[Math.floor(Math.random()*firms.length)]:null
  if(!raid&&a.care>40&&Math.random()>Math.max(0,65-a.care)*.0026)continue
  const pay=Math.max(a.pay+1,z.pay)+round((raid?4:1)+Math.random()*4)
  a.request={rid:raid?.rid,pay,due:g.week+2,reason:raid?raid.p.name+'から月'+pay+'万円の誘いがあります。':z.reason}
  post(departments[i][1]+'・'+a.name+'から退任の相談',a.request.reason+' 2週以内に返答してください。','executives',[i],true,'red')
 }
}
function nextRequest(){
 return offices().people?.roster.map((a,i)=>({a,i})).filter(t=>t.a?.request).sort((a,b)=>a.a.request.due-b.a.request.due)[0]
}


// Opening balance sheet for an optional, independently saved succession scenario.
// A takeover starts at the beginning of a fiscal year. No previous owner's income is booked.
function inheritNetwork(){
 const c=offices()
 Object.assign(g,{founder:false,succession:true,cash:4300,rep:62})
 Object.assign(c,{office:2,base:0,hqSite:4,name:'青葉進学社',style:1,exec:[1,0,1,0],last:g.cash})
 const gradesAtStart=[
  [4,[6,12,27]],[0,[11,14,18]],[6,[4,7,12]],[7,[7,11,21]],
  [9,[13,11,14]],[20,[8,11,23]],[16,[8,13,15]],[17,[5,9,16]]
 ]
 gradesAtStart.forEach(([id,kids],j)=>{
  const teacher={name:names[j],skill:85-(j*7)%14,sales:73+(j*11)%17,pay:30+j%5,founder:false}
  const b=previewSchool(id,false,0,3.5,10,teacher)
  clearSite(b)
  Object.assign(b,{air:[],born:-60-j*4,weeks:58+j*4,build:0,kids,factors:[.76,1,1.46],fatigue:7+j*2,capAd:22,proven:j!==2,streak:j===2?0:15})
  b.bills=kids.map((n,i)=>n*feeFor(b,i))
  b.history=[count(b)]
  g.schools.push(b)
 })
 ensurePeople();assets()
 const a=officer(0),p=c.prices[1]
 Object.assign(a,{skill:92,temper:1,from:-38,care:48,pay:34,want:32,request:{pay:46,rid:1,due:2,reason:p.name+'から月46万円の誘いが来ています。株式を含めて再交渉できます。'}})
 Object.assign(officer(2),{from:-26,skill:82,pay:33,want:26,care:77})
 post('運営責任者の桐谷から退任の相談',a.request.reason+' 2週以内に返答が必要です。','executives',[0],true,'red')
}
