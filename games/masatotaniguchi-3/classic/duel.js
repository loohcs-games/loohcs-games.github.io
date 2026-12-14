const seasons=[
 ['推薦枠の拡大','指定校推薦の枠が増え、早めの評定対策を求める家庭が増えています。',0,1.46],
 ['近隣校が無料補習を開始','学校内で補習が受けられるようになり、外部の講座を選ぶ目が厳しくなりました。',1,.63],
 ['出願方式の変更','志望理由書の提出が必要になりました。保護者から個別相談の電話が続いています。',2,1.62],
 ['部活動の延長','練習時間が延びて、通塾を見送る家庭が出ています。',0,.65],
 ['模試の平均点が急落','進路面談をきっかけに、受験対策を前倒しする生徒が増えています。',1,1.53],
 ['年内入試の合格発表','進学先を早く決めた生徒が多く、受験直前講座の需要が減りました。',2,.48]
]
function seasonEvent(){
 if(g.nextFair==null)g.nextFair=g.week+3+Math.floor(Math.random()*4)
 if(g.week<g.nextFair)return false
 g.nextFair=g.week+7+Math.floor(Math.random()*8)
 const options=seasons.filter((e,j)=>e[0]!==g.climate?.title&&(e[2]!==2||fiscal().k<36)&&!(j===5&&fiscal().k<25))
 const [title,story,grade,effect]=options[Math.floor(Math.random()*options.length)]
 g.climate={title,story,grade,effect,until:g.week+5}
 note(title+'。'+gradeName(grade)+'の問い合わせが5週間変化。')
 const choices=g.schools.filter(b=>count(b)<stats(b).cap&&g.market[b.id].some(t=>!offices().prices[t.id].owned))
 if(!choices.length)return false
 const b=choices[Math.floor(Math.random()*choices.length)],rivals=g.market[b.id].filter(t=>!offices().prices[t.id].owned)
 const rival=rivals[Math.floor(Math.random()*rivals.length)]
 const crowd=Array.from({length:6},()=>{
   const i=Math.random()<.66?grade:Math.floor(Math.random()*(fiscal().k<36?3:2))
   return {i,want:Math.floor(Math.random()*3),roll:Math.random()}
 })
 g.choice={fair:true,crowd,site:b.id,rival:rival.id,fee:rival.fee,turn:0,won:0,lost:0,discount:0,quality:stats(b).quality,feedback:''}
 if(offices().autoEvents){autoFair();return false}
 return true
}
const worries=['保護者「初月の費用が気になります」','生徒「一人ずつ原稿を見てくれますか」','保護者「この学年向けの講座はありますか」']
function odds(d,lead,action){
 const b=school(d.site),x=stats(b),i=lead.i
 const ready=growth().catalog.some(p=>p.grade===i&&p.ready<=g.week)
 let diff=clamp((d.fee-courses[b.course].fee)/6,-.18,.12)
 return clamp(.34+diff+(x.quality-70)*.005+(x.sales-68)*.003+g.rep*.0017+Math.min(.10,gradeAd(b,i)*.008)-x.premium*.56+(ready?(lead.want===2?.21:.05):lead.want===2?-.09:0)+(action===1?(lead.want===0?.29:.10):action===2?(lead.want===1?.30:.12):0),.05,.94)
}
function decideFamily(action){
 const d=g.choice,b=school(d.site),lead=d.crowd[d.turn],i=lead.i,rival=g.market[b.id].find(r=>r.id===d.rival)
 if(count(b)>=stats(b).cap)action=3
 const accepted=action!==3&&lead.roll<odds(d,lead,action)
 if(action===1&&g.cash<feeFor(b,i)*.3)action=0
 if(action===2)b.fatigue=clamp(b.fatigue+6,0,100)
 if(accepted){
  contract(b,i,1);d.won++
  const cut=action===1?feeFor(b,i)*.3:0
  if(cut){charge(cut,'説明会の初月割引','discount',b.id);d.discount+=cut}
 }else{rival.n++;d.lost++}
 d.feedback=gradeName(i)+(accepted?'が入塾しました':action===3?'は競合へ（見送り）':'は'+brands[d.rival]+'を選びました')
 d.turn++
 if(d.turn===d.crowd.length){
  const gain=Math.sign(d.won-d.lost)
  const h=b.path?.at(-1)
  if(h&&h.w===g.week){
   h.fair=d.won;h.n=count(b);h.margin=stats(b).margin;h.joined+=d.won;h.rank=competition(b).rank;h.lead=competition(b).lead
  }
  g.rep=clamp(g.rep+gain,1,100)
  g.races??=[];g.races.unshift({...d,week:g.week});g.races.length=Math.min(40,g.races.length)
  note(areas[b.id].name+'校の合同説明会　自社 '+d.won+'人 ／ '+brands[d.rival]+' '+d.lost+'人')
  g.choice=null
 }
 return d
}
function autoFair(){
 while(g.choice?.fair)decideFamily(0)
}
let duelTimer=null
function fairStart(){
 const d=g.choice,b=school(d.site),c=g.climate
 if(d.turn)return fairRound(false)
 modal('合同説明会の招待',`<div class="board"><small>${areas[b.id].name}校　／　${gradeName(c.grade)}の問い合わせが5週間 ${signPct(c.effect)}</small><h2>${c.title}</h2></div>
 <p>${c.story}</p><div class="card"><h3>${b.team[0].founder?'説明会事務局からの連絡':b.team[0].name+'からの相談'}</h3><p>「会場に6組いらっしゃいます。${brands[d.rival]}も来ています。各ご家庭に合わせてご案内をお願いします。」</p>${pair('空席',stats(b).cap-count(b)+'人')}${pair('講師の疲労',round(b.fatigue)+'/100')}</div>
 <small>入塾者数で競い、勝てば評判＋1、負けると−1。割引は入塾時に精算し、個別相談は成否に関わらず疲労が増えます。</small>
 ${btn('ライブで接客する（1組6秒）','fairRound(true)')}${btn('時間制限なしで接客する','fairRound(false)','light')}${btn('通常料金で講師に任せる','finishAuto()','outline')}${btn('以後は講師に任せる','offices().autoEvents=true;finishAuto()','outline')}`,true)
}
function signPct(effect){return (effect>1?'+':'')+round((effect-1)*100)+'%'}
function finishAuto(){autoFair();fairResult(g.races[0])}
function fairRound(live){
 clearTimeout(duelTimer)
 const d=g.choice,b=school(d.site),lead=d.crowd[d.turn],full=count(b)>=stats(b).cap
 const ready=growth().catalog.some(p=>p.grade===lead.i&&p.ready<=g.week)
 const button=(i,name)=>btn(name+'　'+(full?'満席':round(100*odds(d,lead,i))+'%'),'actFair('+i+','+live+')',i?'light':'',full||i===1&&g.cash<feeFor(b,lead.i)*.3)
 modal('合同説明会　'+(d.turn+1)+' / 6',`<div class="board"><small>${brandName()}　対　${brands[d.rival]}</small><h2>${d.won} 人　対　${d.lost} 人</h2><small>${d.feedback||'6組の家庭が相談に来ています。'}</small></div>
 <div class="family"><b class="grade g${lead.i}">${gradeName(lead.i)}</b><h3>${worries[lead.want]}</h3><small>月謝 ${fmt(1e4*feeFor(b,lead.i))+'円'}　${ready?'対象商品あり':'対象商品なし'}　疲労 ${round(b.fatigue)}</small></div>
 ${live?'<div class="countdown"><i></i></div><small>6秒後に通常料金で案内します。</small>':'<small>数字は入塾確率。空席は残り'+(stats(b).cap-count(b))+'人です。</small>'}
 ${button(0,'通常料金で案内')}${button(1,'初月30%引き')}${button(2,'個別相談・疲労＋6')}${btn('今回は見送る','actFair(3,'+live+')','outline')}`,true)
 if(live)duelTimer=setTimeout(()=>actFair(0,true),6000)
}
function actFair(action,live){
 clearTimeout(duelTimer)
 const d=decideFamily(action);save()
 if(g.choice)return fairRound(live)
 fairResult(d)
}
function fairResult(d){
 render()
 modal('合同説明会の結果',`<div class="board"><small>${areas[d.site].name}校 ／ ${brands[d.rival]}と対戦</small><h2>${d.won} 対 ${d.lost}　${d.won>d.lost?'勝利':d.won===d.lost?'引き分け':'敗北'}</h2>${pair('初月割引',money(d.discount))}${pair('現在の評判',g.rep+'/100')}</div>
 ${gradeTable([school(d.site)])}${btn('経営に戻る','closeD()')}${btn('学年別の集客を見直す','marketing(0,'+d.site+')','light')}`)
}

function climatePanel(){
 const c=g.climate,r=g.races||[]
 return (c&&c.until>g.week?info(c.title+' ／ '+gradeName(c.grade)+'の問合せ '+signPct(c.effect)+'（あと'+(c.until-g.week)+'週）'):'')+(r.length?'<h3>合同説明会の戦績</h3>'+table(['校舎','対戦相手','自社','相手'],r.slice(0,4).map(d=>[areas[d.site].name,brands[d.rival],d.won,d.lost])):'')
}
