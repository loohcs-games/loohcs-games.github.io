const assert=require("node:assert/strict")
let seed=5329;Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
let g=boot(),initial=150000,stockCost=0
const check=()=>{
 const v=rollup(Object.keys(billMonths()))
 const diff=g.cash+stockCost+liquidHold()+sum(g.plots,l=>l.hold?.paid||l.bid?.paid||0)-initial-v.profit
 assert(Math.abs(diff)<.001,'diff '+diff+' week '+g.week)
 assert(g.corp.prices.every(p=>Number.isFinite(p.profit)&&Number.isFinite(p.quote)&&Number.isFinite(p.buffer)))
 for(const b of g.schools)if(b.adHistory?.length&&b.weeks)for(const s of b.adHistory.at(-1).data)assert(s.spend>=0)
}
function next(n){for(let j=0;j<n;j++){advance();check();g=JSON.parse(JSON.stringify(g))}}
g.cash=initial
for(const id of [4,0,6,8])assert(openSchool(previewSchool(id,false,0,3.5,12,g.founder?founder:hiring().sort((a,b)=>b.skill-a.skill)[0])))
let b=school(4); b.outlets=[5,3,0];b.split=[.32,.3,.38]
next(2)
assert.equal(sum(stats(school(4)).funnel[0].powers),0)
assert(sum(stats(school(4)).funnel[2].powers)>0)
school(4).outlets=[1,1,0];next(1)
assert(stats(school(4)).funnel[0].powers[5]>0)
assert.equal(stats(school(4)).funnel[0].powers[1],0)
next(1)
assert(stats(school(4)).funnel[0].powers[1]>0)
for(const b of g.schools.slice(1)){const t=headList(b.id)[1];if(t)assert(appoint(b.id,t.key,t.wage))}
while(!hqReady()&&g.week<50)next(1)
assert(rentHQ(0));assert(!propose(5,25));next(1)
let o=boardBook().open[0];assert(o);let ids=localTeams(0).slice(0,o.size).map(s=>s.id)
assert(!fileBid(o.id,[4],o.max,0))
assert(fileBid(o.id,ids,Math.ceil(o.max*.61),0));assert(!fileBid(o.id,ids,o.max,0))

const i=5
for(let j=0;j<2;j++){stockCost+=tradePrice(offices().prices[i],10);assert(trade(i,10));assert(!trade(i,1));next(1)}
const preOffer=JSON.stringify(g)
assert(propose(i,5))
mandate().need=33
next(2)
assert(!mandate()&&!offices().prices[i].owned)
assert(offices().prices[i].pause>g.week)
g=JSON.parse(preOffer)
assert(propose(i,45));assert(!propose(i,5));assert(!trade(i,-1));check()
next(2)
assert(mandate().stage===1);let snap=JSON.stringify(g);let escrow=liquidHold(),cash0=g.cash
next(3);assert(!mandate());assert(!offices().prices[i].owned);assert(!propose(i,5))
g=JSON.parse(snap);abandon("test");assert(Math.abs(g.cash-cash0-escrow)<.0001);check()
g=JSON.parse(snap);assert(reviseBid());next(1);stockCost+=liquidHold();next(1)
assert(offices().prices[i].owned);assert(!mandate());assert(adoptPolicy(i,1));assert(!adoptPolicy(i,2))


assert(boardBook().active.length===1)
let wonContract=JSON.stringify(g)
let rng=seed
boardBook().active[0].target=101
next(16)
assert(Math.abs(rollup(Object.keys(billMonths())).contractRev-o.bid.fee*.65)<.001)
g=JSON.parse(wonContract);seed=rng
assert(outsource(o.id));next(16)
assert(offices().prices[i].integration.stage===2)
assert(rollup(Object.keys(billMonths())).contractRev>0)
assert(boardBook().history.some(t=>t.name===o.name))
next(51)
assert(!g.loss)
const b0=school(4)
assert(Math.abs(sum(channelReport(b0),v=>v.cost)-sum(b0.adHistory.slice(-13),e=>sum(e.data,s=>s.spend)))<.0001)
const company=offices().prices[i]
const lot=offices().prices[0]
stockCost+=tradePrice(lot,1)
assert(trade(0,1));next(1)
stockCost-=lot.basis
assert(trade(0,-1));next(1)
assert.notEqual(rollup(Object.keys(billMonths())).stockGain,0)
console.log('Passed. Weeks',g.week,'acquired',company.name,'integration losses',company.integration.lost,'contract result',boardBook().history.find(v=>v.name===o.name)?.result)

