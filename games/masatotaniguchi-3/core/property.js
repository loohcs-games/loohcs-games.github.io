// A station has two exclusive leases. Existing neighbourhood schools can also operate off-market.
function lotsOf(id){return [estate(id,false),estate(id,true)]}
function unitLabel(big){return big?'駅前大型':'標準'}
function address(l){return areas[l.id].name+'駅・'+unitLabel(l.big)}
function footfall(id,big){
 const a=areas[id]
 return round(a.demand*112*(big?1.43:1)*(.92+((id*7+(big?5:0))%17)*.01))
}
function prepareLots(gm){
 if(gm.plots)return gm
 gm.plots=areas.flatMap(a=>[false,true].map(big=>({id:a.id,big})))
 gm.bulletins=[]
 const existing=gm.schools.length||gm.week
 if(!existing){
  for(let [id,k] of [[2,1],[5,1],[10,0],[13,0],[13,1],[15,0],[17,1],[19,0],[19,1],[23,1],[27,1],[31,0],[31,1],[34,0]]){
   let tenant=gm.market[id].find(r=>r.unit==null)
   if(tenant)Object.assign(tenant,{unit:!!k,rent:baseListing(id,!!k).rent,until:gm.week+8+(id*7+k*19)%48})
  }
 }
 for(let [id,k,i,delay] of [[4,1,6,2],[1,0,5,3],[8,1,3,6],[20,0,5,5],[30,1,6,4],[26,0,4,6]]){
  if(gm.schools.some(b=>b.id===id&&!!b.big===!!k)||gm.market[id].some(r=>r.unit===!!k||r.id===i)||gm.corp.prices[i].owned)continue
  offerLot(gm.plots[id*2+k],i,gm.week+delay,gm.mode==='expert')
 }
 return gm
}
function estate(id,big){return prepareLots(g).plots[2*id+Number(!!big)]}
function occupant(l){return g.market[l.id].find(r=>r.unit===l.big)}
function mine(l){return networkSchool(l.id)&&!!networkSchool(l.id).big===l.big}
function available(l){return !networkSchool(l.id)&&!auctionAt(l.id)?.bid&&!occupant(l)}
function selectable(l){return available(l)&&!l.bid}
function lotsIn(r){return g.plots.filter(l=>areas[l.id].region===r&&available(l))}
function offerLot(l,i,due,expert){
 const rent=baseListing(l.id,l.big).rent
 const increment=Math.max(3,Math.ceil(rent*((expert?.27:.17)+(areas[l.id].demand>=86?.09:0))))
 const max=rent+increment
 l.offer={i,due,max,price:rent+Math.floor(Math.sqrt(Math.random())*increment)}
}
function listings(id,big){
 const l=estate(id,big),base=baseListing(id,big),tenant=occupant(l)
 const rent=tenant?.rent||l.hold?.rent||l.offer?.max||base.rent
 return {...base,rent,cost:base.cost+(rent-base.rent)*5-(l.hold?.paid||0)}
}
function preferred(id){
 const options=lotsOf(id)
 return (options.find(l=>l.hold||l.bid)||options.find(l=>l.offer)||options.find(available)||options[0]).big
}
function statusLot(l){
 const r=occupant(l)
 if(mine(l))return partner(l.id)?'FC加盟校':'直営校'
 if(r)return brands[r.id]+'が入居中'
 if(l.hold)return '確保中・あと'+(l.hold.until-g.week)+'週'
 if(l.offer)return (l.bid?'入札済':'競合入札')+'・あと'+(l.offer.due-g.week)+'週'
 return '募集中'
}
function noticeLot(l,msg,important=false){
 const text=address(l)+'　'+msg
 g.bulletins.unshift({id:l.id,big:l.big,week:g.week+1,text})
 g.bulletins.length=Math.min(40,g.bulletins.length)
 note(text)
 if(important||l.watch){
  g.landMail.push({id:l.id,big:l.big,text})
 }
}
function holdPlot(l,price,bidding){
 if(!selectable(l)||l.hold||lotsOf(l.id).some(v=>v.hold||v.bid)||g.loss)return false
 const rent=listings(l.id,l.big).rent,base=baseListing(l.id,l.big).rent
 if(bidding&&(!l.offer||!Number.isInteger(price)||price<=base||price>=rent))return false
 if(g.cash<base)return false
 charge(base,address(l)+(bidding?' 入札保証金':' 物件予約金'),null)
 if(bidding)l.bid={rent:price,paid:base}
 else{l.hold={rent,paid:base,until:g.week+4};delete l.offer}
 return true
}
function clearSite(b){
 for(let l of lotsOf(b.id)){
  if(l.big===!!b.big){delete l.offer;delete l.hold;delete l.watch}
 }
}
function canSign(b){
 let l=estate(b.id,b.big)
 return selectable(l)&&!lotsOf(b.id).some(v=>v.big!==l.big&&(v.bid||v.hold))&&b.rent===listings(b.id,b.big).rent
}
function rivalOpens(l,o,w){
 const p=offices().prices[o.i]
 const cost=o.price*4+(l.big?172:120)
 g.market[l.id].push({id:o.i,n:l.big?8:5,fame:56,ad:22,launch:w+5,history:[],fee:profiles[o.i][2],unit:l.big,rent:o.price,until:w+52+(o.i%4)*6})
 p.buffer=Math.max(0,p.buffer-cost)
 noticeLot(l,brands[o.i]+'が月'+o.price+'万円で契約。'+(l.bid?'入札保証金を返金しました。':''),!!l.bid||!!networkSchool(l.id))
}
function marketWeek(){
 const w=g.week+1,book=prepareLots(g).plots
 g.landMail=[];g.refunds=0
 for(let l of book){
  const r=occupant(l)
  if(r){
   if(w>=r.until){
    const ask=Math.ceil(r.rent*(networkSchool(l.id)?1.07:1.025))
    if(rivalPL(r,l.id).net>ask-r.rent||r.n>rivalCap(r)*.53&&offices().prices[r.id].buffer>240){
     r.rent=ask;r.until=w+52
     if(l.watch)noticeLot(l,brands[r.id]+'が月'+ask+'万円で52週延長しました。')
    }else{
     g.market[l.id]=g.market[l.id].filter(t=>t!==r)
     noticeLot(l,brands[r.id]+'が契約満了で退去。再募集開始。')
     l.cool=w+3
    }
   }
   continue
  }
  if(mine(l))continue
  if(l.hold){
   if(l.hold.until<=w){
    journal('setup',l.hold.paid);g.expired=(g.expired||0)+l.hold.paid;delete l.hold;noticeLot(l,'予約失効。予約金は戻りません。',true)
   }else if(l.hold.until===w+1)noticeLot(l,'確保期限まで残り1週。開校をお忘れなく。',true)
   continue
  }
  const o=l.offer
  if(!o)continue
  if(o.due>w){
   if(o.due===w+1&&!l.bid&&l.watch)noticeLot(l,brands[o.i]+'の入札締切まで残り1週。',true)
   continue
  }
  const pulled=offices().prices[o.i].buffer<o.price*4+(l.big?172:120)||offices().prices[o.i].owned||g.market[l.id].some(t=>t.id===o.i)
  if(l.bid&&(pulled||l.bid.rent>o.price)){
   l.hold={...l.bid,until:w+4}
   noticeLot(l,(pulled?'競合が撤退。':'落札！ 競合の提示は月'+o.price+'万円。')+'月'+l.bid.rent+'万円で4週間確保。',true)
  }else{
   if(l.bid){g.cash+=l.bid.paid;g.refunds+=l.bid.paid}
   if(!pulled)rivalOpens(l,o,w)
   else noticeLot(l,brands[o.i]+'が入札を取り下げました。')
  }
  delete l.offer;delete l.bid
 }
 if(!hard()&&w%2!==0&&w%3!==0)return
 // Competitors rank unclaimed sites by local foot traffic, projected rent, rivalry and their cash.
 const candidates=[]
 const sector=(hard()?w:Math.floor(w/2)+Math.floor(w/3)-Math.floor(w/6))%regions.length
 for(const l of book){
  if(areas[l.id].region!==sector||mine(l)||occupant(l)||l.hold||l.offer||w<l.cool)continue
  let a=areas[l.id],rent=baseListing(l.id,l.big).rent
  for(let [i,p] of offices().prices.entries()){
   if(i>=5&&p.sites>=(i===5?4:6)||p.owned||p.profit<=0||p.buffer<rent*5+(l.big?172:120)||g.market[l.id].some(t=>t.id===i)||book.some(v=>v.offer?.i===i))continue
   let reach=footfall(l.id,l.big)*offices().index[a.region]/100
   let score=(networkSchool(l.id)?1.24:1)*siteWeight(i,a,l)*reach/(44+rent*1.14)/(1+g.market[l.id].length*.15)*(1+((i+l.id)%4)*.035)*(.82+Math.random()*.36)
   candidates.push({l,i,score})
  }
 }
 const choice=candidates.sort((a,b)=>b.score-a.score)[0]
 if(choice){
  const {l,i}=choice
  offerLot(l,i,w+(hard()?3:5),hard())
  noticeLot(l,brands[i]+'が入札。締切まで'+(l.offer.due-w)+'週。',!!networkSchool(l.id))
 }
}

