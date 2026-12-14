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
