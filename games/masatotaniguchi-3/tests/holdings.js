const assert=require('node:assert/strict')
let seed=717
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
let g=boot()
assert.equal(areas.length,108);assert.equal(regions.length,12)
assert.equal(g.market.length,108);assert.equal(g.plots.length,216)
assert.equal(assets().league.length,12)
for(const a of areas){
 const b=previewSchool(a.id,false,0,3.5,12,founder)
 assert(Number.isFinite(stats(b).expected))
 assert(zone(a.id).length===2&&districts[a.id]&&localSchool(a.id))
 assert(railLines[a.region].some(line=>line.includes(a.id)))
 assert(Number.isFinite(buildingFlow(propertyTerms(a.id,25)).cash))
}
for(const [i] of regions.entries()){
 const z=cityHealth(i)
 assert(z.demand>0&&z.rent>0&&z.wage>0&&z.spaces&&z.rivals)
 assert(nextMatch(i).other.r!==i)
}
const pairs=new Set()
for(let j=0;j<22;j++){
 const v=matchups(j)
 assert.equal(new Set(v.flat()).size,12)
 for(const m of v)pairs.add(m.join('/'))
}
assert.equal(pairs.size,132)
const initial=100000
const check=()=>{
 const v=rollup(Object.keys(billMonths()))
 const diff=g.cash+bookAssets()-mortgages()-g.debt+sum(g.plots,l=>l.hold?.paid||l.bid?.paid||0)-initial-v.profit
 assert(Math.abs(diff)<.0001,'profit vs equity diff '+diff+' at week '+g.week)
}
function next(n){for(let j=0;j<n;j++){advance();check();g=JSON.parse(JSON.stringify(g))}}
assert(!buyBuilding(4,25));assert(!buyClub(2))
g.cash=initial
for(const id of [4,40])assert(openSchool(previewSchool(id,false,0,3.5,12,g.founder?founder:hiring()[0])))
const oldRent=school(4).rent,margin=stats(school(4)).margin
assert(buyBuilding(4,25));assert(!buyBuilding(4,50))
assert.equal(schoolRent(school(4)),0)
assert.equal(buildingFlow(freehold(4)).saved,oldRent)
assert(Math.abs(stats(school(4)).margin-margin-oldRent)<.001)
assert(buyBuilding(37,100));assert.equal(freehold(37).loan,0)
assert(buildingFlow(freehold(37)).income>0)
assert(repairBuilding(4));assert(!repairBuilding(4))
const initialLoan=mortgages(),x=stats(school(4)).expected,y=stats(school(40)).expected
assert(buyClub(0));assert(!buyClub(1))
assert(stats(school(4)).expected>x&&stats(school(40)).expected===y)
check()
next(47)
assert(mortgages()<initialLoan)
assert.equal(assets().champions.length,1)
for(const t of rankings()){
 assert.equal(t.l+t.w,22);assert.equal(t.last.filter(z=>z.host).length,11)
}
const pl=rollup(Object.keys(billMonths()))
for(const k of ['rental','gate','mortgage','facility','sports','sponsor'])assert(pl[k]>0,k)
assert(sellClub());assert(!buyClub(1))
assert(sellBuilding(4));assert(!buyBuilding(4,25));assert.equal(schoolRent(school(4)),oldRent)
assert(sellBuilding(37));check()
next(13)
assert(buyClub(1));assert(buyBuilding(4,50))
next(2)
console.log('12 markets, 108 stations, 132 unique game fixtures, season, property and club accounting passed at week',g.week)
g=boot();ensurePeople()
g.cash=12000
let person=teamPool(0)[0]
assert(!signExecutive(0,person.k,person.want,0,1,26))
Object.assign(offices(),{office:2,base:0,hqSite:4})
for(let i=0;i<4;i++){
 const v=teamPool(i)[0]
 assert(!signExecutive(i,v.k,10,0,0,52))
 assert(signExecutive(i,v.k,v.want,0,1,i===0?26:52))
 assert.equal(talent(i),v.skill)
}
assert.equal(ownership().outstanding,1200)
assert(!signExecutive(0,-1,officer(0).pay,0,0,52))
const p=offices().prices[0]
p.buffer=1200
officer(1).request={rid:0,pay:60,due:2}
officer(2).request={rid:1,pay:55,due:2}
assert(signExecutive(2,-1,55,0,0,26));assert(!officer(2).request)
g.week=1;executiveWeek();assert(nextRequest())
g.week=2;executiveWeek()
assert(!managed(1)&&managed(2)&&p.hire.until===28)
assert.equal(ownership().outstanding,900)
assert.equal(ensurePeople().grants[1].state,'lost')
g.week=26;settleOptions();assert.equal(ensurePeople().grants[0].state,'vested')
assert(separate(0,true));assert.equal(ownership().outstanding,900)
offices().issued=25
g.cash=1;settleOptions();assert.equal(ownership().exercised,0)
g.cash=1e6;settleOptions();assert(g.cash>1e6);assert.equal(ownership().exercised,300)
assert(ownership().share<.75);assert.equal(ownership().units,40300)
g.week=209;settleOptions();assert.equal(ownership().outstanding,0)
assert.equal(ensurePeople().grants[3].state,'expired')
console.log('Officer recruitment, counteroffer, rival transfer, 26-week vest, under-water options, exercise and expiry passed')
g=boot();g.cash=50000
Object.assign(offices(),{office:2,base:0,hqSite:4})
for(let i=0;i<4;i++){
 const v=teamPool(i)[0]
 assert(signExecutive(i,v.k,v.want,0,0,52))
}
for(let i=0;i<156&&!nextRequest();i++)advance()
assert(nextRequest());const requested=nextRequest()
console.log('First unforced departure request in week',g.week,requested.a.request.reason)
advance();advance();assert(!managed(requested.i))


g=boot();inheritNetwork()
assert.equal(g.cash,4300);assert.equal(totals().n,296)
for(const b of g.schools){
 assert(!occupant(estate(b.id,b.big)))
 assert(stats(b).cap>=count(b));scheduleGuests(b)
}
const takeover=JSON.stringify(g)
assert(!signExecutive(0,-1,40,0,0,52))
assert(signExecutive(0,-1,40,0,1,52))
assert.equal(ownership().outstanding,300)
assert(buyClub(0));assert.equal(g.cash,1193);assert(!buyBuilding(4,25))
advance();advance();assert(managed(0))
g=JSON.parse(takeover)
assert(buyBuilding(4,25))
assert.equal(g.cash,652);assert(!buyClub(0))
advance();advance();assert(!managed(0))
assert.equal(offices().prices[1].hire.name,'桐谷 由紀')
console.log('Succession case: two opening investments and both decisions tested')
g=JSON.parse(takeover)
g.week=31;delete g.corp.invest;delete g.corp.people;delete g.nationalLeases
g.corp.index.length=3;g.market.length=36;g.plots.length=72
const money=g.cash
extendNation(g);ensurePeople();assets()
assert.equal(g.cash,money)
assert.equal(g.corp.index.length,12);assert.equal(g.market.length,108);assert.equal(g.plots.length,216)
assert.equal(officer(0).pay,32);assert.equal(officer(2).pay,26)
assert(assets().league.every(v=>v.w+v.l===14))
assert.equal(g.schools.length,8)
const snapshot=JSON.stringify(g)
extendNation(g);ensurePeople();assets()
assert.equal(JSON.stringify(g),snapshot)
console.log('Week 31 save migration backfills 14 rounds with no cash or school changes')
