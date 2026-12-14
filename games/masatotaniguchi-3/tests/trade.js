const assert=require('node:assert/strict')
let seed=43
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
let g=boot();inheritNetwork();setupExchange()
const init=JSON.stringify(g),rng=seed
function reset(){g=JSON.parse(init);seed=rng}
function balance(){
 const q=rollup(Object.keys(billMonths()))
 const diff=g.cash-g.debt+escrowSchools()+goodwill()+bookAssets()-mortgages()-4300-q.profit
 assert(Math.abs(diff)<.0001,'weekly equity vs P&L mismatch: '+g.week+' '+diff)
 assert(g.schools.every(b=>Number.isFinite(stats(b).margin)&&count(b)<=b.cap))
 assert(g.market.every(v=>v.length===new Set(v.map(r=>r.id)).size&&v.every(r=>r.n>=0&&Number.isFinite(r.n))))
 for(const b of g.schools)assert(!occupant(estate(b.id,b.big)))
}
function play(n){
 for(let i=0;i<n;i++){advance();balance();g=JSON.parse(JSON.stringify(g))}
}
assert.equal(g.schools.length,8)
assert(saleAt(0));assert.equal(saleAt(0).price,2210)
assert.equal(coverage().temp.length,0)
assert.equal(decisions().length,2)
const saleNo=saleAt(0).no
assert(!counterSchool(saleNo,35))
assert(counterSchool(saleNo,30));assert(!acceptSchool(saleNo));play(1)
assert(!saleAt(0)&&school(0))
reset()
assert(counterSchool(saleNo,15));play(1)
assert.equal(saleAt(0).price,2542)
assert(!counterSchool(saleNo,5))
const cash=g.cash
assert(acceptSchool(saleNo));assert(!acceptSchool(saleNo))
assert.equal(g.cash,cash+2542);assert.equal(g.schools.length,7)
assert.equal(occupant(estate(0,false)).id,3);assert(!school(0))
balance()
assert(buyBuilding(4,25));assert(buyClub(0));balance()
play(13)
console.log('Offer, counter, sale, rival transfer and reinvestment passed.')
reset()
play(2);assert.equal(coverage().temp.length,6)
let first=coverage().temp[0];assert(prioritySite(first));assert(!interim(school(first)))
assert.equal(coverage().temp.length,6)
play(2);assert(!saleAt(0));assert(school(0))
reset()
let q=desk().auctions.find(t=>t.other>=0&&t.price<1000&&t.competing>t.price)
assert(q)
const code=q.no,id=q.id,side=q.other
assert(inspectSchool(code));assert(!inspectSchool(code));assert(placeSchoolBid(code,q.price,0));assert(!placeSchoolBid(code,q.price,1));balance()
assert(!holdPlot(estate(id,!q.big),100,false))
play(4)
assert(!school(id));assert.equal(escrowSchools(),0)
assert.equal(occupant(estate(id,q.big)).id,side)
assert(!goodwill())
reset()
q=auctionAt(id)
assert(placeSchoolBid(code,2*q.price,1));balance()
const original=q.price*2
play(4);assert(school(id));assert.equal(school(id).carry.price,original)
assert.equal(goodwill(),original);assert.equal(escrowSchools(),0)
assert.equal(school(id).carry.kept,count(school(id)))
assert(!g.market[id].some(t=>t.id===q.from))
play(52);assert(Math.abs(goodwill()-.8*original)<.0001)
assert(Math.abs(rollup(Object.keys(billMonths()),id).amort-.2*original)<.001)
console.log('Bid escrow, fee, rival bid, full refund, student transfer, twelve months amortization passed.')
const b=school(id)
recordDisposal(b,0);g.schools=g.schools.filter(t=>t!==b)
assert.equal(goodwill(),0);balance()
reset()
const firstStop=skipToDecision(13)
assert(firstStop.reason.includes('慰留'));assert.equal(g.week,1)
reset()
let stops=0
for(let i=0;i<208;i++)if(advance())stops++
const signature=JSON.stringify(g)
reset()
let streamlined=0
while(g.week<208){skipToDecision(Math.min(52,208-g.week));streamlined++}
assert.equal(JSON.stringify(g)===signature,true)
assert(streamlined<stops)
console.log('Identical save at week 208. Stops:',stops,'vs',streamlined)

