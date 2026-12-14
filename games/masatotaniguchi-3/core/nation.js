// Fictional catchments. Coordinates are schematic commuter links, not real distances.
const cityStart=[0,16,26]
const cityTint=['#0b8967','#ce5039','#347bb1','#226ca0','#8657a4','#197e72','#b53e53','#386b9a','#9a573b','#367849','#a64376','#197993']
const catchments=[
 ['札幌','SAPPORO',.87,23,83,79,'琴似 円山公園 北24条 新札幌 札幌 大通 平岸 麻生','住文住繁都繁住住',0],
 ['仙台','SENDAI',.87,22,81,81,'泉中央 北仙台 川内 長町 仙台 青葉通一番町 旭ヶ丘 荒井','住住文繁都繁文住',1],
 ['名古屋','NAGOYA',.96,34,99,88,'金山 覚王山 本山 藤が丘 名古屋 栄 千種 八事','繁住文住都繁文文',2],
 ['京都','KYOTO',.94,29,88,85,'桂 二条 出町柳 山科 京都 烏丸 御池 北大路','住化文住都繁化文',0],
 ['神戸','KOBE',.92,27,85,86,'垂水 六甲道 岡本 住吉 三ノ宮 元町 新神戸 名谷','港文文住都港繁住',2],
 ['広島','HIROSHIMA',.88,23,82,80,'五日市 横川 白島 西広島 広島 本通 皆実町 大町','港住文住都繁文住',1],
 ['静岡','SHIZUOKA',.86,19,73,79,'焼津 草薙 清水 藤枝 静岡 新静岡 東静岡 安倍川','港文港住都繁住住',2],
 ['新潟','NIIGATA',.82,16,69,74,'内野 関屋 白山 新津 新潟 亀田 小針 豊栄','住文文住都繁住住',1],
 ['那覇','NAHA',.80,18,76,73,'小禄 首里 儀保 浦添前田 県庁前 おもろまち 旭橋 てだこ浦西','住文文住都繁港住',0]
]
// Local incumbents at the eight stations and which sites already have a lease.
const entryProfiles=[
 ['22213221',[1,3,5]], ['12213211',[2,5]], ['33323332',[0,1,2,3,5,6]],
 ['23223323',[1,2,5,7]], ['13213321',[0,1,3,5,6]], ['11213221',[1,5,6]],
 ['12113212',[2,3]], ['11112211',[5]], ['12212311',[1,5,7]]
]
const layouts=[
 [[14,49],[31,36],[50,16],[83,67],[52,40],[52,57],[38,79],[20,14]],
 [[23,13],[38,32],[14,57],[50,82],[53,49],[31,69],[66,19],[83,63]],
 [[40,82],[63,24],[82,19],[87,50],[20,48],[45,45],[65,44],[70,74]]
]
const tracks=[
 [[0,1,4,5,3],[7,2,4,6],[0,6,5]],
 [[0,1,4,3],[2,5,4,7],[1,6,4]],
 [[4,5,6,3],[0,5,1,2],[0,7,6,2]]
]
for(const [name,title,cost,rent,demand,income,stops,types,layout] of catchments){
 const r=regions.length,base=areas.length
 regions.push({name:name+'圏',title,cost,reach:demand/100})
 cityNames.push(name);cityStart.push(base);hub.push(base+4)
 routePoints.push(layouts[layout].map(([x,y])=>[r>=6&&r<=8?100-x:x,r>=9?100-y:y]))
 railLines.push(tracks[layout].map(v=>v.map(i=>i+base)))
 stops.split(' ').forEach((station,i)=>{
  const [x,y]=routePoints[r][i],id=areas.length
  const district=({都:'都心',文:'文教',化:'文化',住:'住宅',港:'港町',繁:'繁華'})[types[i]]
  const d=[.78,.79,.76,.7,1,.95,.82,.68][i]
  districts.push(district)
  schoolsAround.push(station+['西','北','中央','南','東','第一','丘','学園'][i])
  areas.push({name:station,id,region:r,rent:round(rent*(d**1.85)),demand:round(demand*d),
   income:income+[0,4,5,-5,2,0,1,-4][i],u:x/24,v:y/24,rivals:Number(entryProfiles[r-3][0][i])})
 })
}
function extendNation(s){
 // Retain contracts, plot indices, original company and any pending offers.
 const countBefore=s.market.length,firstLeases=!s.nationalLeases
 while(s.market.length<areas.length){
  const id=s.market.length,a=areas[id]
  s.market.push(Array.from({length:a.rivals},(_,j)=>{
   const i=(id+j)%5
   return {id:i,n:round(a.demand*(.39+.025*j)),fee:profiles[i][2],fame:54+(id*7+j*3)%25,ad:10,history:[]}
  }))
 }
 while(s.plots.length<areas.length*2){
  const n=s.plots.length
  s.plots.push({id:Math.floor(n/2),big:!!(n%2)})
 }
 if(!s.nationalLeases){
  for(let r=3;r<regions.length;r++){
   for(const off of entryProfiles[r-3][1]){
    const id=cityStart[r]+off,big=off===5||off===3&&r%2===1
    const l=s.plots[2*id+Number(big)]
    const t=s.market[id].find(v=>v.unit==null&&!s.corp.prices[v.id].owned)
    if(t&&!l.offer&&!l.bid&&!l.hold&&!s.schools.some(v=>v.id===id))
     Object.assign(t,{unit:big,rent:baseListing(id,big).rent,until:s.week+12+(id*3)%48})
   }
  }
  s.nationalLeases=true
 }
 while(s.corp.index.length<regions.length)s.corp.index.push(100)
 for(const model of s.venture?.models||[])if(model.local)while(model.local.length<regions.length)model.local.push(0)
 if(firstLeases||countBefore<areas.length){
  for(let i=0;i<s.corp.prices.length;i++)Object.assign(s.corp.prices[i],firmResults(s,i))
 }
 return s
}
function cityHealth(r){
 const a=areas.filter(t=>t.region===r),schools=a.map(t=>networkSchool(t.id)).filter(Boolean)
 return {n:schools.length,rent:round(sum(a,t=>t.rent)/a.length),spaces:lotsIn(r).length,
  rivals:sum(a,t=>g.market[t.id].length),demand:sum(a,t=>sum(population(t.id))),wage:round(regions[r].cost*100)}
}
function cityCycle(w){
 if(w%13!==0)return
 const r=Math.floor(Math.random()*regions.length),hot=Math.random()>.43
 offices().index[r]=clamp(offices().index[r]+(hot?12:-12),80,121)
 post(cityNames[r]+(hot?'で受験需要が拡大':'で通塾需要が低下'),'地域の需要指数が'+round(offices().index[r])+'に。空き物件と人件費を比較できます。','cityGuide',[r],false,'map')
}

