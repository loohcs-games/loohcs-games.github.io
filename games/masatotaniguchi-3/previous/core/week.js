// Families compare two schools for a week. The decision draw is fixed at booking.
function competition(b){
 const peers=g.market[b.id].filter(r=>!offices().prices[r.id].owned).sort((a,b)=>b.n-a.n)
 const n=count(b),top=peers[0],ahead=peers.filter(r=>r.n>=n)
 return {peers,top,rank:ahead.length+1,lead:!!top&&n>top.n,gap:ahead.length?ahead.at(-1).n-n+1:0,near:ahead.at(-1)||top}
}
function nearby(a,b){
 const x=areas[a],y=areas[b]
 return a!==b&&x.region===y.region&&Math.hypot(x.u-y.u,x.v-y.v)<=2.25
}
function champions(id){
 return [...g.schools,...partners()].filter(b=>nearby(b.id,id)&&competition(b).lead)
}
function weeklyFocus(b){return b.fc?0:b.priority||0}
function invite(b,i,paid=false){
 const {peers}=competition(b)
 if(!peers.length)return
 const r=peers[Math.floor(Math.random()*peers.length)]
 ;(b.guests??=[]).push({i,paid,rid:r.id,fee:r.fee,reason:Math.floor(Math.random()*3),roll:Math.random()})
}
function openDay(b){
 if(b.fc||b.weeks||b.guests)return
 const mix=growthRates(b)
 for(let j=0;j<3+(b.big?2:0);j++){
  let r=Math.random()*sum(mix)
  invite(b,r<mix[0]?0:r<mix[0]+mix[1]?1:2)
 }
 b.previewOpening=true
}
function rivalFor(b,guest){
 return g.market[b.id].find(r=>r.id===guest.rid&&!offices().prices[r.id].owned)
}
function convertChance(b,guest,x=stats(b)){
 const i=guest.i,r=rivalFor(b,guest),t=guest.reason
 const price=clamp((r?.fee??guest.fee)/3.8-b.fee/(courses[b.course].fee*planMath(method(b)).price),-.7,.55)
 const fit=growth().catalog.some(p=>p.grade===i&&p.ready<=g.week)
 const coaching=weeklyFocus(b)===2
 const base=.33-(r?.id===3?.11:0)+price*(t===0?.91:.32)+(x.quality-72)*(t===1?.012:.004)+(x.sales-72)*.003
 return clamp((base+(g.rep-30)*.002+(coaching?(t===1?.31:.16):0)+(fit?(t===2?.30:.06):t===2?-.09:0)+(r?0:.14))*Math.exp(-1.85*x.premium),.02,.92)
}
function resolveVisits(b,x,log){
 const last=b.guests||[]
 b.decisions=last.map(v=>{
  const rival=rivalFor(b,v),full=count(b)>=x.cap,odds=convertChance(b,v,x),won=!full&&v.roll<odds
  if(won){
   contract(b,v.i,1)
   const line=log[v.i];line.joins++;if(v.paid)line.admit++
  }else if(rival)rival.n++
  return {grade:v.i,rid:rival?.id,won,full,odds,reason:v.reason}
 })
 b.guests=[]
 if(b.previewOpening)b.leads+=last.length
 b.previewOpening=false
}
function weekStart(b){
 const x=stats(b)
 b.before={n:x.n,margin:x.margin,rank:competition(b).rank,lead:competition(b).lead,rev:x.rev,streak:b.streak||0,fee:b.fee,priority:weeklyFocus(b),proven:!!b.proven}
}
function weekFinish(b){
 const x=stats(b),r=competition(b),k=b.before
 if(!k)return
 const wins=(b.decisions||[]).filter(o=>o.won).length
 const week={w:g.week,joined:b.joined,left:b.left,margin:x.margin,n:x.n,rev:x.rev,rank:r.rank,lead:r.lead,wins,visits:b.decisions?.length||0,leads:b.leads,fee:k.fee,priority:k.priority}
 ;(b.path??=[]).push(week)
 if(b.path.length>13)b.path.shift()
 const title=areas[b.id].name+'校'
 if(!k.lead&&r.lead)note(title+'が駅の在籍首位に。近隣校への紹介が増えます。')
 if(k.lead&&!r.lead&&r.top)note(title+'が'+brands[r.top.id]+'に首位を明け渡しました。')
 if(k.margin<=0&&x.margin>0&&!b.proven)note(title+'の通常授業が月間黒字に。4週の黒字で分校への紹介が始まります。')
}
