// Monthly prices in 万円. The 52 game weeks form 12 fiscal months.
const grades=[0,1,2],gradeName=i=>'高'+(i+1)
function period(w=g.week){return Math.floor(w/52)*12+Math.floor((w%52)*12/52)}
function portion(w=g.week){
 const m=period(w)%12
 return 1/(Math.ceil((m+1)*52/12)-Math.ceil(m*52/12))
}
function feeFor(b,i){return round(b.fee*(b.factors||[.76,1,1.46])[i]*100)/100}
function priceList(b){return grades.map(i=>gradeName(i)+' '+fmt(feeFor(b,i)*1e4)+'円').join('　')}
function gradeMix(b){return b.split||[.25,1/3,5/12]}
function gradeAd(b,i){return b.ad*gradeMix(b)[i]}
function gradeChannel(b,i){return (b.outlets||[1,3,0])[i]}
function splitAd(b,v){
 b.ad=sum(v);if(b.ad>0)b.split=v.map(n=>n/b.ad)
}
function promoAt(b,i){
 return activeAt(b.id).find(r=>r.unified&&!r.internal&&r.grade===i&&g.week<r.start+r.weeks)
}
function shares(b,i){
 const promo=promoAt(b,i)
 return promo?promo.share:0
}
function contract(b,i,n){
 if(n&&b.mastery)b.mastery[i]=(mastery(b,i)*b.kids[i]+55*n)/(b.kids[i]+n)
 b.kids[i]+=n;b.bills[i]+=n*feeFor(b,i);b.joined+=n
}
function intake(b,x){if(b.fc)shareWeek(b.id,b);else decideGuests(b)}
function attrition(b,i,x){
 const n=b.kids[i],actual=n?b.bills[i]/n:feeFor(b,i)
 const stress=Math.max(0,actual/(x.target*[.76,1,1.46][i])-1)
 return clamp(x.lossRate*(weeklyFocus(b)===3?.42:weeklyFocus(b)===1?1.38:1)*[1.12,1,.88][i]+stress*.058-(b.loyal?.[i]||0)*.033,.001,.11)
}
function renewalRisk(b,i,x){
 const n=b.kids[i],prior=n?b.bills[i]/n:feeFor(b,i)
 const increase=Math.max(0,feeFor(b,i+1)/prior-1)
 return clamp(.066-(mastery(b,i)-60)*.0025+increase*.23+x.premium*.6+(75-x.quality)*.003-(b.loyal?.[i]||0),.02,.92)
}
function april(list){
 const v=[0,0,0],now=[0,0,0],kids=[0,0,0],keep=[0,0,0]
 for(const b of list){
  const x=stats(b)
  grades.forEach(i=>{
   now[i]+=b.bills[i];kids[i]+=b.kids[i]
   if(i===2)return
   const carried=b.kids[i]*(1-renewalRisk(b,i,x))
   keep[i+1]+=carried;v[i+1]+=carried*feeFor(b,i+1)
  })
 }
 return {v,now,kids,keep,total:sum(now),future:sum(v)}
}
function billMonths(){
 if(!g.books)g.books={start:g.week,months:{}}
 return g.books.months
}
function journal(key,amount,site=null){
 if(!amount)return
 const db=billMonths(),m=period(),bucket=db[m]??={total:{},sites:{},weeks:0}
 const add=o=>o[key]=(o[key]||0)+amount
 add(bucket.total)
 if(site!=null)add(bucket.sites[site]??={})
}
function closeBooks(f,lines){
 const w=portion()
 for(const {b,result} of lines){
  const x=stats(b),id=b.id
  grades.forEach(i=>journal('fee'+i,b.bills[i]*w,id))
  journal('lessons',result.session.rev,id);journal('tutorCost',result.session.cost,id)
  journal('course',result.income-(result.internal||0)-result.session.rev,id)
  journal('option',result.internal||0,id)
  journal('direct',result.expense-result.session.cost,id)
  journal('books',(x.unit-x.assist)*x.n*w,id);journal('assist',x.assist*x.n*w,id)
  journal('ad',b.ad*w+result.spend,id)
  journal('salary',x.pay*w,id)
  journal('rent',schoolRent(b)*w,id);journal('ops',x.overhead*w,id)
  logAds(b)
  b.adHistory??=[]
  b.adHistory.push({week:g.week,data:b.sources});if(b.adHistory.length>52)b.adHistory.shift()
 }
 const fc=fcSummary();journal('royalty',fc.royalty*w);journal('fcSupport',fc.support*w)
 journal('office',officeRent()*w);journal('executive',salaries()*w);journal('central',(admin()+g.level*9)*w)
 journal('subs',subProfit()*w);journal('interest',f.interest*w)
 const month=billMonths()[period()]??={total:{},sites:{},weeks:0}
 month.weeks++
 const oneOff=g.pendingCosts||0;g.pendingCosts=0
 return oneOff
}
function ledger(o={}){
 const n=k=>o[k]||0
 let sales=sum(['fee0','fee1','fee2','course','option','lessons','royalty','contractRev','rental','gate','sponsor'],n)-n('discount')
 let gross=sales-n('facility')-n('sports')-n('deliveryCost')-n('books')-n('assist')-n('direct')-n('tutorCost')
 let op=gross-sum(['ad','salary','rent','ops','office','executive','central','amort','dev','hr','other','fcSupport','pitchCost'],n)
 return {sales,gross,op,profit:op+n('siteGain')+n('assetGain')-n('mortgage')+n('stockGain')-n('maFee')+n('fcSale')+n('subs')-n('interest')-n('setup')}
}
function rollup(months,site=-1){
 const a={},db=billMonths()
 for(let m of months){
  let row=site<0?db[m]?.total:db[m]?.sites[site]
  for(let [k,n] of Object.entries(row||{}))a[k]=(a[k]||0)+n
 }
 return {...a,...ledger(a)}
}
function prepareCampaign(plan,id){
 const p=specBy(plan.pid),b=school(id)
 if(!plan.unified||!p)return plan
 const inside=!!p.role
 const ch=inside?0:gradeChannel(b,p.grade)
 return {...plan,internal:inside,grade:p.grade,share:inside?0:plan.share,channels:[ch],weights:{[ch]:1},weeks:inside?1:plan.weeks,budget:0}
}
function insideSales(b,r,p,x){
 const k=config(p),i=p.grade,key=p.topic+'-'+i,covered=b.bought?.[key]||0
 const possible=Math.max(0,b.kids[i]-covered)
 const value=clamp((k.fair/Math.max(.25,r.price))**1.5,.1,1.6)
 const odds=clamp((.33+k.quality*.006+(x.quality-65)*.004)*value*topical(p)*[.85,1,1.3][i],.03,.95)
 const sales=Math.min(r.seats,bin(possible,odds))
 const l=r.ledger[0];r.inquiries=l.inquiries=possible;r.visits=l.visits=possible;r.buyers=l.buyers=sales
 b.bought??={};b.bought[key]=covered+sales
}
function addRetention(b,r){
 const i=r.grade
 b.loyal??=[0,0,0]
 const before=b.loyal[i]
 b.loyal[i]=Math.min(.20,before+Math.min(1,r.buyers/Math.max(1,b.kids[i]))*clamp((r.review-40)*.004,0,.22))
 r.benefit=b.loyal[i]-before
}

