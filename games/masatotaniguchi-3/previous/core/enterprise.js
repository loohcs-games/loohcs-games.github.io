// Regional economies and holding company
const regions=[{name:'首都圏',title:'TOKYO',cost:1,reach:1},{name:'大阪圏',title:'OSAKA',cost:.94,reach:.96},{name:'福岡圏',title:'FUKUOKA',cost:.87,reach:.88}]
const places=[[-2,0],[-1,-1],[-1,-3],[-1,1],[0,0],[2,-1],[0,3],[1,1],[2,0],[3,1],[-3,1],[-3,-3],[0,-4],[1,-3],[-1,3],[3,-1]]
areas.forEach((a,i)=>{a.region=0;[a.u,a.v]=places[i]})
for(const [r,rows] of [
 [1,[['西宮北口',24,81,92,3],['難波',32,91,78,4],['京橋',21,77,73,3],['天王寺',27,89,82,3],['梅田',39,98,90,4],['本町',26,75,87,3],['千里中央',21,64,91,2],['高槻',19,70,80,2],['江坂',20,71,83,2],['堺東',16,65,71,2]]],
 [2,[['西新',18,74,88,3],['薬院',21,71,89,2],['千早',14,63,79,1],['大橋',17,70,81,2],['天神',29,94,84,4],['博多',26,90,80,4],['姪浜',13,61,77,2],['六本松',19,72,87,3],['香椎',16,64,78,2],['春日原',12,59,75,1]]]
])rows.forEach(([name,rent,demand,income,rivals],i)=>{
 const [u,v]=places[i];areas.push({name,rent,demand,income,rivals,region:r,id:areas.length,u,v})
})
const ink=['#147662','#2a5b9c','#923945','#ba6027','#705798']
brands.push('学舎プラス','桜丘ゼミ')
const ticker=['TOU','MSZ','SEI','MIR','SGK','GAK','SKR']
const departments=[
 ['校舎運営部','COO','桐谷 由紀',32,44,'校舎ごとに広告予算と新規月謝を毎週調整します。'],
 ['人事部','CHRO','村上 晃',24,34,'講師が疲弊する前に、増員しても黒字の校舎へ採用します。'],
 ['経理部','CFO','工藤 葵',26,38,'手元資金が減ると借り入れ、余剰資金で繰上返済します。'],
 ['開発部','CTO','佐野 理',28,39,'オンライン教材の開発と面談予約の自動化により、全校の入塾率と指導品質が上がります。']
]
const finishings=[['標準教室',0,0,0,1],['個別ブース',46,3,5,1.04],['自習ラウンジ',92,6,3,1.17]]
function expand(gm){
 if(gm.corp){
  if(gm.corp.office&&gm.corp.base==null)gm.corp.base=gm.schools.length?areas[gm.schools[0].id].region:0
  return prepareLots(gm)
 }
 const prices=brands.map((name,i)=>({name,history:[],stake:0,owned:false,quote:0,profit:0,buffer:180+i*36,trend:0}))
 for(;gm.market.length<areas.length;){
  const i=gm.market.length,a=areas[i]
  gm.market.push(Array.from({length:a.rivals},(_,j)=>({id:(j+i)%5,n:round(a.demand*(.45+.065*j)),fee:3.7+j*.32})))
 }
 ;[3,7,19,28].forEach((id,i)=>gm.market[id].push({id:5+i%2,n:36+6*i,fee:4.7}))
 gm.corp={name:'青葉教育',color:0,office:0,exec:[0,0,0,0],style:1,issued:0,prices,index:[100,100,100],projects:[],flows:[],last:gm.cash}
 for(let i=0;i<prices.length;i++)markFirm(gm,i,true)
 return prepareLots(gm)
}
function offices(){return g.corp}
function managed(i){return offices().exec[i]===1}

function officeRent(tier=offices().office){return [0,12,28][tier]}
function salaries(){return departments.reduce((s,d,i)=>s+(offices().exec[i]?d[3]:0),0)}
function officeCost(){return officeRent()+salaries()}
function admin(n=g.schools.length,tier=offices().office){
 return Math.max(0,n-[1,5,12][tier])*(hard()?6:4)
}
function bulk(n=g.schools.length){return n>=6?.20:n>=4?.15:n>=2?.08:0}
function materials(b,n=g.schools.length){return courses[b.course].cost*(1-bulk(n))}
function shared(tier=offices().office){return [0,2,4][tier]}
function savings(n=g.schools.length,tier=offices().office){
 return n*shared(tier)+admin(n,0)-admin(n,tier)
}
function steady(){return g.schools.filter(b=>b.proven)}
function hqReady(){return offices().office>0||g.schools.length>=3&&steady().length>=2}
function locationHQ(r){return !!offices().office&&r===(offices().base??0)}
function rentHQ(r){
 const c=offices(),fee=c.office?160:90
 if(!hqReady()||c.office>=2||g.cash<fee||!regions[r]||!g.schools.some(b=>areas[b.id].region===r)&&c.base!==r)return false
 charge(fee,c.office?'本社を増床':'本社を設立','setup')
 c.office++;c.base=r;return true
}
function referrals(b){
 const r=areas[b.id].region
 const peers=g.schools.filter(x=>x.id!==b.id&&x.proven)
 return Math.min(.25,sum(peers,x=>areas[x.id].region===r?.075:.025))+Math.min(.24,champions(b.id).length*.12)
}
function recordBranch(b){
 const x=stats(b)
 b.streak=x.margin>0?(b.streak||0)+1:0
 if(b.streak>=4&&!b.proven){
  const was=hqReady()
  b.proven=true
  note(areas[b.id].name+'校が4週連続で黒字化。姉妹校への紹介が始まりました。')
  if(!was&&hqReady())note('本社の設立条件を達成。「会社」で契約後の採算を確認できます。')
 }
}

function subProfit(){return sum(offices().prices,p=>p.owned?p.profit:0)}
function quoted(){return sum(offices().prices,p=>p.quote*p.stake)}
function value(){
 let f=totals()
 return Math.max(50,g.cash-g.debt+quoted()+g.schools.length*100+Math.max(0,f.profit-subProfit())*16+f.n*1.8)
}
function brandName(){return offices().name.replace(/[<>&"']/g,'')}
function markFirm(gm,i,first=false){
 const p=gm.corp.prices[i];let n=0,sites=0,profit=0,rev=0
 gm.market.forEach((list,j)=>{
  let branch=list.find(r=>r.id===i)
  if(!branch)return
  let a=areas[j];sites++;n+=branch.n;rev+=branch.n*branch.fee
  profit+=(branch.fee-1.46)*branch.n-(branch.rent??a.rent)-41-19*Math.ceil(branch.n/38)
 })
 p.profit=profit*.64-8;p.rev=rev;p.n=n;p.sites=sites
 const v=Math.max(80,p.buffer+sites*78+n*1.15+Math.max(0,p.profit)*10)
 const old=p.quote
 p.quote=Math.max(.1,round((first?v/100:old*.74+v/100*.26*(.81+Math.random()*.38))*10)/10)
 p.trend=old?(p.quote/old-1)*100:0
 p.history.push(p.quote);if(p.history.length>52)p.history.shift()
}
function portfolioTick(){

 const c=offices()
 if(g.week%4===3)c.index=c.index.map(x=>clamp(x*.85+15+Math.random()*9-4.5,82,118))
 c.prices.forEach((p,i)=>{
  if(!p.owned){
   p.buffer=clamp(p.buffer+p.profit*12/52,0,300+120*p.sites)
  }
  markFirm(g,i)
 })
}
function delegate(){
 const c=offices()
 if(managed(2)){
  if(g.cash<120&&g.debt+100<=credit()){g.debt+=100;charge(-100,'CFOが運転資金を調達')}
  else if(g.cash>500&&g.debt>0){let pay=Math.min(g.debt,100);g.debt-=pay;charge(pay,'CFOが借入を繰上返済',null)}
 }
 for(let b of g.schools){
  let x=stats(b),r=x.n/x.cap,base=courses[b.course]
  if((managed(0)&&!b.manual)||b.manager){
   assignDuties(b,x)
   let old=b.ad,price=b.fee
   let style=managed(0)&&!b.manual?c.style:1
   if(!b.lockAds)b.ad=r>.89?0:r>.72?5:r>.54?12:style===0?12:style===2&&seasonAt()>1.2?42:24
   if(!b.lockAds&&g.cash<130)b.ad=Math.min(5,b.ad)
   if(managed(0)&&!b.manual&&g.week%4===0){
    let target=round(x.target*(style===0?2.08:style===2?1.78:1.97))/2
    b.fee=clamp(target,base.fee-1.5,base.fee+3)
   }
   if(price!==b.fee||old!==b.ad)note(areas[b.id].name+'校の'+(managed(0)&&!b.manual?'COO':'校舎長')+'が月謝'+b.fee+'万円、広告月'+b.ad+'万円に設定。')
  }
  if(managed(1)&&!b.manual&&b.fatigue>14&&r>.72&&x.cap<b.cap&&b.team.length<6&&g.cash>220){
   let t=hiring().filter(t=>t.skill>=75&&t.pay+10<x.margin).sort((a,b)=>b.skill-a.skill)[0]
   if(t){b.team.push(t);accept(b,t);charge(15,'人事部が'+areas[b.id].name+'校に'+t.name+'を採用','hr',b.id)}
  }
 }
}
function cashbook(profit,repay){
 let c=offices(),last=c.last,extra=g.cash-last-profit+repay
 c.flows.push({week:g.week,profit,repay,extra,cash:g.cash,start:last})
 if(c.flows.length>104)c.flows.shift()
 c.last=g.cash
}
function bidCost(p){return Math.ceil((100-p.stake)*p.quote*1.28+p.quote*8)}
function trade(i,amount){
 const p=offices().prices[i]
 if(p.owned||amount+p.stake>49||amount+p.stake<0)return false
 let cost=p.quote*amount*(amount>0?1.015:.985)
 if(cost>0&&g.cash<cost)return false
 p.stake+=amount;charge(cost,p.name+'株を'+Math.abs(amount)+'%'+(amount>0?'取得':'売却'),null);return true
}
function takeOver(i){
 let p=offices().prices[i],cost=bidCost(p)
 if(p.owned||p.stake<30||!offices().office||g.cash<cost)return false
 charge(cost,p.name+'を完全子会社化',null);p.stake=100;p.owned=true;return true
}
function raiseCash(){
 let c=offices();if(c.issued||!c.office||g.schools.length<3||totals().profit<=0||g.week<52)return false
 let amount=round(value()/3*.94);c.issued=25;charge(-amount,'取引所に上場し、新株25%を発行');return true
}

