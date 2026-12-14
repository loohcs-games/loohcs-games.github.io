// Owner dashboard, branch replication and separate office lease.
function nextSite(b){
 const n=g.schools.length
 const gain=sum(g.schools,s=>count(s)*(materials(s,n)-materials(s,n+1)))
 const load=admin(n+1)-admin(n)
 const x=stats(b),per=b.fee-x.unit
 const need=Math.max(0,Math.ceil((x.fixed+load-gain)/per))
 const after=totals().profit-x.fixed-load+gain
 const cash=g.cash-b.cost-(b.team[0].founder?0:15)
 const burn=principal()+budgetDue()-after*portion()
 return {gain,load,need,after,cash,runway:burn>0?Math.floor(cash/burn):Infinity}
}
function branchPlan(id,b,t){
 const d=previewSchool(id,b.big,b.course,b.fee,b.ad,t)
 d.methodId=b.methodId||0;d.factors=structuredClone(b.factors||[.76,1,1.46]);d.service=sessionType(b);d.split=structuredClone(gradeMix(b));d.outlets=grades.map(i=>gradeChannel(b,i));d.fit=b.fit||0;d.cost+=finishings[d.fit][1];return d
}
