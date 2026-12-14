function mapBadge(id){
 const group=lotsOf(id),held=group.find(l=>l.hold),bid=group.find(l=>l.bid),race=group.find(l=>l.offer)
 if(held)return ['確保 '+(held.hold.until-g.week)+'週','#286e87','star']
 if(bid)return ['入札中','#286e87','time']
 if(race)return ['残'+(race.offer.due-g.week)+'週','#bf5427','time']
 if(group.every(occupant))return ['満室','#893f3c','rival']
 if(group.some(l=>l.watch))return ['注目','#856619','star']
 return [group.some(occupant)?'空1':'','#956c30','plus']
}
function lotColor(l){
 return l.hold||l.bid?'secured':l.offer?'battle':occupant(l)?'taken':'free'
}
function lotSummary(l){
 return `<span class="leaseFlag ${lotColor(l)}">${statusLot(l)}</span>`
}
function marketIntro(){
 return '地図の橙色は競合が入札中の駅です。通常は先着順、競合がいる物件は即決か入札で確保します。直営・FCを合わせて1駅1校までです。'
}
function openPlot(id,big){
 if(partner(id))return fcDetail(id)
 selectArea(id);large=!!big;expanded=true;detail();moveMap()
 $('#detail').scrollTop=0
}
function watchLot(id,big,fromBoard=false){
 const l=estate(id,big)
 l.watch=!l.watch;render()
 if(fromBoard)locations(filterLots)
 else if(D.open)lotAction(id,big)
 toast(l.watch?'入札や空室の変化があれば通知します':'通知を解除しました')
}
let filterLots=0,orderLots=0
function sortLots(i){orderLots=i;locations(filterLots)}
function locations(filter=0){
 filterLots=filter
 const all=g.plots.filter(l=>!networkSchool(l.id)&&(filter===3||areas[l.id].region===region))
 const listingsNow=all.filter(l=>filter===0?available(l):filter===1?l.offer:filter===2?occupant(l):l.hold||l.watch||l.bid)
 const order=l=>orderLots===1?-footfall(l.id,l.big):orderLots===2?listings(l.id,l.big).rent:l.hold?l.hold.until-10000:l.offer?l.offer.due:occupant(l)?.until??10000
 listingsNow.sort((a,b)=>order(a)-order(b)||footfall(b.id,b.big)-footfall(a.id,a.big))
 modal(filter===3?'全国の注目物件':regions[region].name+'の物件',`<div class="stack">${tabs(['募集中','入札','入居済','注目'],filter,'locations')}${tabs(['期限順','通学者順','家賃順'],orderLots,'sortLots')}</div>
 <small>${filter===3?'入札・予約中の物件と通知を設定した物件を全都市から表示します。':filter===2?'競合の契約満了後に再募集されます。好調な校舎は一度だけ26週延長します。':marketIntro()}</small>
 ${listingsNow.map(l=>{
  const a=areas[l.id],q=listings(l.id,l.big),t=occupant(l),o=l.offer
  return `<div class="listing ${lotColor(l)}"><button class="lotlink" onclick="openPlot(${l.id},${l.big})">
  <div class="between"><b>${a.name}駅　${unitLabel(l.big)}</b>${lotSummary(l)}</div>
  <div class="between"><span>${o?'即決 ':''}月${money(q.rent)}</span><span>通学 ${fmt(footfall(l.id,l.big))}人/週</span></div>
  <small>徒歩${q.walk}分　競合${g.market[l.id].length}校　${o?brands[o.i]+'と競合':t?'契約残り'+(t.until-g.week)+'週':'開校費 '+money(q.cost)+'〜'}</small></button>
  <button class="watchBtn" aria-pressed="${!!l.watch}" aria-label="${address(l)}の通知" onclick="watchLot(${l.id},${l.big},true)">${l.watch?'★':'☆'}</button></div>`
 }).join('')||info('該当する物件はありません。') }
 ${btn('ほかの都市を見る','cities()','light')}${btn('物件競争のルール','lotRules()','outline')}`)
}
function lotRules(){
 modal('物件競争のルール',`<h3>どの駅で開校するか</h3><p>${marketIntro()} 通学者が多いほど問い合わせの機会が増えます。同じ駅で競合が開校すると新規の問い合わせが分散します。</p>
 <h3>先着契約と予約</h3><p>物件を選んで開校すれば、その場で賃貸契約が成立します。2校目からは基準賃料1か月分で4週間の予約も可能。競合が入札した物件は即決賃料が適用されます。</p>
 <h3>賃料入札</h3><p>競合の提示額は締切まで非公開です。相手を上回れば提示した月額賃料で4週間確保できます。同額は先に申し込んだ競合が優先。落選時は保証金を全額返金します。入札後は変更できません。</p>
 <h3>開校の期限</h3><p>予約金・落札時の保証金は開校費に充当されます。開校しないまま4週進むと失効し、返金されません。自社の契約は閉校まで継続します。</p>${btn('物件を探す','locations()')}`)
}
function lotDetails(l){
 const q=listings(l.id,l.big),r=occupant(l),o=l.offer,base=baseListing(l.id,l.big)
 const other=estate(l.id,!l.big),busy=other.bid||other.hold
 const key=l.id+','+l.big
 return `<div class="lotInfo">
 <div class="between">${lotSummary(l)}<button class="watchLink" onclick="watchLot(${key})">${l.watch?'★ 通知中':'☆ 変化を通知'}</button></div>
 ${pair('週間通学者数',fmt(footfall(l.id,l.big))+'人')}
 ${pair(o?'即決の月額賃料':'月額賃料',money(q.rent))}
 ${r?pair('契約満了まで',(r.until-g.week)+'週')+'<small>契約終了後に再募集。'+(r.renewed?'延長済みです。':'好調なら26週延長されます。')+'</small>':`${pair('教室定員',q.cap+'人')}${pair(l.hold?'予約金控除後の開校費':'開校費用',money(q.cost))}`}
 ${o?`<div class="auctionNote">${brands[o.i]}が入札中<br>${l.bid?'自社の提示は月'+money(l.bid.rent)+'。締切後に結果を通知します。':'基準賃料は月'+money(base.rent)+'。即決すると割増賃料が閉校まで続きます。'}</div>`:''}
 ${l.hold?'<small>予約金'+money(l.hold.paid)+'を支払済み。期限を過ぎると失効します。</small>':''}</div>
 ${r?btn('入居企業の情報','company('+r.id+')','light'):busy?info('同じ駅の別の区画を入札・予約中です。'):l.bid?btn('入札内容を見る','lotAction('+key+')','light'):`${btn(o?'即決賃料で開校準備':'開校の準備をする','prepare()')}${g.schools.length&&!l.hold?btn(o?'賃料を入札・物件を予約':'4週間だけ予約する','lotAction('+key+')','light'):o&&!g.schools.length?'<small>創業時は即決で契約できます。予約と賃料入札は2校目からです。</small>':''}`}
 ${offices().office&&!l.big&&!busy&&!l.hold&&selectable(l)&&steady().length?btn('FCでの出店を検討','fcOffer('+steady()[0].id+','+l.id+')','light'):''}
 ${btn('他の物件と比較','locations()','outline')}`
}
function lotAction(id,big){
 let l=estate(id,big),o=l.offer,price=listings(id,big).rent,base=baseListing(id,big).rent,key=id+','+big
 if(!available(l)||l.hold)return openPlot(id,big)
 modal(address(l),`<div class="board">${lotSummary(l)}<h2>月${money(l.bid?.rent||price)}</h2><small>${l.bid?'自社の提示賃料':o?'即決で確保する場合の家賃':'契約時の家賃'}</small>${pair(l.bid?'支払済み保証金':'今支払う予約金・保証金',money(base))}</div>
 ${o?`<h3>${brands[o.i]}との賃料入札</h3><p>相手は月${base}〜${price-1}万円の範囲で入札中です。相手の賃料を上回ると落札します。同額では競合が優先されます。</p>`:''}
 ${!l.bid&&o?`<label class="slider">${pair('提示する月額賃料','<span id="myPrice"></span>')}<input type="range" aria-label="提示する月額賃料" id="rentBid" min="${base+1}" max="${price-1}" step="1" value="${Math.floor((base+price)/2)}" oninput="bidPreview(${key})"></label><div id="bidDelta"></div>`:''}
 <small>${l.bid?'入札済みです。':'予約または入札すると、今すぐ基準家賃1か月分を支払います。'}落選時は全額返金。予約・落札後は4週間以内の開校で開校費に充当し、期限切れは返金なし。入札は変更できません。</small>
 ${!l.bid?`${o?btn('保証金を払って入札する','placeBid('+key+',true)','',g.cash<base):''}${btn('月'+price+'万円で4週間確保','placeBid('+key+',false)',o?'light':'',g.cash<base)}${g.cash<base?info('手元資金が不足しています。'):''}`:''}
 ${btn('物件に戻る','closeD()','outline')}`)
 if(!l.bid&&o)bidPreview(id,big)
}
function bidPreview(id,big){
 const v=+$('#rentBid').value,q=baseListing(id,big),o=estate(id,big).offer
 $('#myPrice').textContent=money(v)
 $('#bidDelta').innerHTML=info(pair('落札時の残り開校費',money(q.cost+5*(v-q.rent)-q.rent)+'〜')+pair('即決より安い年間家賃',money((o.max-v)*12))+pair('落札確率',round(100*(v-q.rent)/(o.max-q.rent))+'%'))
}
function placeBid(id,big,bid){
 const l=estate(id,big)
 if(!holdPlot(l,bid?+$('#rentBid').value:0,bid))return
 closeD();render();toast(bid?'入札しました。締切時に結果をお知らせします。':'物件を4週間確保しました。')
}
function propertyUpdates(items){
 return items.map(t=>btn(t.text,'openPlot('+t.id+','+t.big+')','light')).join('')
}
function landReport(){
 modal('物件の動き',propertyUpdates(g.landMail)+btn('注目物件の一覧','locations(3)')+btn('地図に戻る','closeD()','light'))
}

function siblingPlot(b){
 const l=estate(b.id,!b.big)
 return '<div class="lotInfo">'+pair('同じ駅の'+unitLabel(l.big),lotSummary(l))+(l.offer?'<small>'+brands[l.offer.i]+'が入札。開校すると問い合わせが分散します。</small>':'')+'</div>'
}
