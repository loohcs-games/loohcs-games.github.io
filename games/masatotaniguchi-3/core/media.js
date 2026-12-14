// Response curves start with the next unbooked week. Each row sums to one.
// An old placement can still produce visits after its budget has been cut.
const responseCurves=[
 [1], [0,.40,.25,.16,.11,.08], [1],
 [0,0,.66,.34], [0,.16,.16,.16,.16,.14,.12,.10], [0,0,.27,.25,.21,.16,.11]
]
const mediaPitch=[
 '高3の比較層をすぐに獲得。競合が広告を増やすと同じ額で届く人数が減る。',
 '高1・2の認知を広げる。予約は増えやすいが、入塾までの歩留まりは低い。',
 '在校生経由で保護者に届く。紹介は決まりやすいが、在籍ゼロなら効果なし。',
 '進路相談から高1・2を集める。文教地区や高校との契約があると有利。',
 '駅利用者への反復掲示。大型物件と好相性。出稿終了後も反応が残る。',
 '模擬授業を配信。高2向け。対象学年の映像教材や映像を使う指導と好相性。'
]
const trustLift=[.035,-.105,.13,.082,-.023,.043]
function mediaWindow(ch){
 const c=responseCurves[ch],first=c.findIndex(Boolean)+1
 return (first===c.length?'翌週':first+'〜'+c.length+'週後')+'に予約'
}
function mediaScale(b,i,ch){
 const m=media[ch],n=count(b),rr=g.market[b.id]
 const compet=sum(rr,r=>r.ad*(r.push?.grade===i&&r.push.until>g.week?1.8:profiles[r.id][3]===i?1:.42))
 const film=method(b).mix[2]>0||growth().catalog.some(p=>p.grade===i&&p.mods.includes(2)&&p.ready<=g.week)
 const factors=[1.48/(1+compet/61),1.32,clamp(n/22,0,1.35),
   (districts[b.id]==='文教'?1.3:.99)*(b.alliance?.grade===i&&b.alliance.until>g.week?1.23:1),
   b.big?1.55:.78,film?1.52:.83]
 return factors[ch]*m.ages[i]
}
function responseStrength(b,i,ch,spend){
 if(!spend)return 0
 const knees=[6.4,3.4,2.6,5.2,7,4.8]
 return 1.25*mediaScale(b,i,ch)*(spend/(knees[ch]+spend))**.83
}
function placement(b,i){
 const ch=gradeChannel(b,i),spend=gradeAd(b,i)*(1-shares(b,i))
 return {ch,spend,power:responseStrength(b,i,ch,spend)}
}
function flight(b,i,offset=0,ch=gradeChannel(b,i),spend=gradeAd(b,i)*(1-shares(b,i))){
 const powers=[0,0,0,0,0,0]
 if(!b.air&&offset===0||b.fc){
  powers[ch]=responseStrength(b,i,ch,spend)
 }else{
  for(let j=0;j<8;j++){
   const past=j<offset?null:b.air?.[j-offset]?.[i]
   const channel=j<offset?ch:past?.ch,curve=responseCurves[channel]
   const weight=past?.pre&&b.weeks+offset===0?sum(curve.slice(0,j+1)):curve?.[j]
   if(weight)powers[channel]+=weight*(j<offset?responseStrength(b,i,ch,spend):past.power)
  }
 }
 return powers
}
function logAds(b){
 const rows=grades.map(i=>({...placement(b,i),pre:!b.weeks}))
 b.air??=[]
 b.air.unshift(rows);b.air.length=Math.min(8,b.air.length)
 for(let i of grades){
  const z=b.sources[i]
  z.ch=rows[i].ch
  z.spend=rows[i].spend*portion()
  z.short=gradeAd(b,i)*shares(b,i)*portion()
 }
}
function channelReport(b){
 const report=media.map(()=>({cost:0,visits:0,joins:0,fees:0}))
 for(const {data} of (b.adHistory||[]).slice(-13)){
  for(const s of data){
   if(s.ch!=null){
    const row=report[s.ch];row.cost+=s.spend
    if(!s.attributed){row.visits+=s.paid||0;row.joins+=s.admit||0}
   }
   for(const [ch,j] of Object.entries(s.attributed||{})){
    const r=report[ch];r.visits+=j.visits;r.joins+=j.joins;r.fees+=j.fees
   }
  }
 }
 return report
}
