function tradeDoor(){
 const d=desk()
 return link('校舎の売買',d.offers.length?tag('買収提案 '+d.offers.length+'件','warn'):'売出中 '+d.auctions.length+'校','go(tradeRoomPage)','school')
}
function tradeLinkAt(id,who){
 const s=saleAt(id),q=auctionAt(id)
 if(s&&who==null)return link(place(id)+'校に買収提案',s.pending?'回答待ち':cash(s.price),'go(saleRoom,'+[id,s.no]+')','flag')
 if(q&&(who==null||who===q.from))return link(place(id)+'校を'+(q.bid?'入札済み':'買い取る'),'あと'+(q.due-g.week)+'週','go(auctionRoom,'+[id,q.no]+')','flag')
 return ''
}
function carryingValue(b){
 if(!b.carry)return ''
 const v=b.carry
 return group(row(brands[v.from]+'から取得',cash(v.price))+row('移管時に継続',v.kept+' / '+v.original+'人')+row('のれん残高 ／ 月の償却費',cash(v.left)+' ／ '+cash(Math.min(v.left,v.price/60)))+hint('通常月益は償却前。償却費は校舎のPLに反映します。'))
}
function saleBadge(from,to,station,remaining){
 return '<div class="saleBanner"><small>'+cityNames[areas[station].region]+' ・ '+districts[station]+'　'+(remaining>0?'残り'+remaining+'週':'')+'</small><strong>'+place(station)+'校</strong><div><span>'+from+'</span> → <span>'+to+'</span></div></div>'
}
function tradeRoomPage(tab=0){
 const d=desk()
 let html=tabs(['売出中','届いた提案','取引履歴'],tab,i=>'again('+i+')')
 if(!tab)html+=(d.offers.length?group(d.offers.map(q=>tradeLinkAt(q.id)).join('')):'')+
 hint('営業中の教室を校舎単位で買い取れます。入札は一度だけ。落札した会社に、生徒と営業場所が移ります。')+
 (d.auctions.map(q=>{
  const r=bidTeacher(q)
  if(!r)return ''
  const y=rivalPL(r,q.id)
  return btn('<div class="tradeTop">'+logoBox(q.from,place(q.id)+'校')+tag(q.bid?'入札済み':'あと'+(q.due-g.week)+'週',q.bid?'':'warn')+'</div>'+
  row(cityNames[areas[q.id].region]+' ／ '+brands[q.from],q.other>=0?'他社も検討中':'単独交渉')+
  kpi(['最低価格',cash(q.price)],['在籍',r.n+'人'],['先方月益',sg(y.net),tone(y.net)])+breakdown(r),'go(auctionRoom,'+[q.id,q.no]+')','card')
 }).join('')||hint('現在の売出物件はありません。次回の更新は約'+Math.max(1,d.next-g.week)+'週後です。'))+
  group(row('買付預託金',cash(escrowSchools()))+row('のれん残高',cash(goodwill()))+link('財務諸表','PL・BS','go(accounts)','bank'))
 if(tab===1)html+=(d.offers.map(q=>group(row(logoBox(q.to,brands[q.to]),tag('あと'+(q.due-g.week)+'週','warn'))+tradeLinkAt(q.id))).join('')||hint('現在、他社からの買収提案はありません。'))+
 hint('直営2校以上で競合が打診します。返答しなければ現状を維持します。校舎ごとの譲渡と、会社全体の株式買収は別の取引です。')
 if(tab===2)html+=d.recent.map(t=>group('<small>'+stamp(t.w)+'</small><b>'+t.title+'</b>'+hint(t.detail)+link('現在の商圏',place(t.id),'go(district,'+t.id+')','city'))).join('')||hint('取引が決まると、競合どうしの売買もここに記録されます。')
 sheet('校舎の売買',html,btn('沿線の勢力図を見る','routes(cityNo,1)','ghost'),'firm')
}
function saleRoom(id,no){
 const q=saleAt(id),b=school(id)
 if(!q||!b||q.no!==no)return root(tradeRoomPage,2)
 const m=stats(b),future=april([b]),deny=canDispose(b)||(!firmCanPay(q)?'先方の余力が不足しています':count(b)<q.minimum?'在籍数が条件を下回りました':'')
 const profit=q.price-(b.carry?.left||0)
 const urgent=decisions().find(t=>t.important&&t.due<=g.week+1&&t.key!=='s'+q.no)
 const detail=saleBadge(brandName(),brands[q.to],id,q.due-g.week)+
 (q.revised?group(row('増額に合意',cash(q.price)+'円','pos')+hint('まだ譲渡は成立していません。期限までにお返事ください。')):'')+
 (urgent?link(urgent.title,'今週が期限','go('+urgent.fn+')','clock'):'')+
 group(row('買収提示額',cash(q.price)+'円')+row('売却後の現金',cash(g.cash+q.price))+row('売却損益',sg(profit),tone(profit))+
 row('現在の通常月益',sg(m.margin),tone(m.margin))+row('月益で換算',m.margin>0?fmt(q.price/m.margin)+'か月分':'現在赤字')+
 breakdown(b)+row('進級・卒業による月謝の増減',sg(future.future-future.total),tone(future.future-future.total)))+
 hint('校舎と生徒契約を競合へ移します。講師の給与と校舎の月謝収入は終了。建物の所有権は残ります。先方の資金不足か、在籍'+q.minimum+'人未満で提案は失効。'+(offices().hqSite===id?'本社は他校へ移転します。':''))+
 (q.pending?group(row('再提示した金額',cash(q.pending))+hint('翌週に先方の返事が届きます。')):q.revised?'':group('<h3>一度だけ価格を交渉</h3>'+slider('増額率','askMore',10,5,30,5,'raisePreview('+q.no+')','%')+'<div id="counterAmount"></div>'+hint('断られると現在の提案も失います。先方の回答は翌週です。')+btn('増額を打診する','if(counterSchool('+q.no+',val("askMore"))) {update();toast("返事は翌週です")}','ghost',!!deny)))+
 link(place(id)+'校の採算','校舎PL','go(accounts,'+id+')','bank')+
 (!q.pending?btn('売らずに断る','rejectCheck('+q.no+')','ghost'):'')
 sheet('校舎の譲渡交渉',detail,q.pending?action('翌週へ','tick(1)'):(deny?hint(deny):'')+action(cash(q.price)+'円で譲渡する','acceptCheck('+q.no+')',!!deny),'firm')
 if(!q.pending&&!q.revised)raisePreview(q.no)
}
function raisePreview(no){
 const q=desk().offers.find(v=>v.no===no)
 $('#counterAmount').innerHTML=row('再提示額',cash(Math.ceil(q.price*(100+val('askMore'))/100)))
}
function acceptCheck(no){
 const q=desk().offers.find(v=>v.no===no)
 confirmIt(place(q.id)+'校を譲渡しますか',hint('入金は'+cash(q.price)+'円。生徒の一部と営業場所が'+brands[q.to]+'へ移り、自社では運営できなくなります。'),'if(acceptSchool('+no+'))done("譲渡しました",tradeRoomPage,2);else toast("譲渡条件が変わりました")','譲渡する')
}
function rejectCheck(no){
 confirmIt('この提案を断りますか',hint('売却は成立せず、今の校舎を維持します。'),'rejectSchool('+no+');done("提案を断りました",tradeRoomPage,1)','断る')
}
function auctionRoom(id,no){
 const q=auctionAt(id)
 if(!q||q.no!==no||!bidTeacher(q))return root(tradeRoomPage,2)
 const r=bidTeacher(q),bid=q.bid,pl=rivalPL(r,id)
 const other=q.other>=0?brands[q.other]:'なし'
 const preview='priceSchool('+no+')'
 const html=saleBadge(brands[q.from],'最高額の入札者',id,q.due-g.week)+
 group(kpi(['最低価格',cash(q.price)],['現在の在籍',r.n+'人'],['先方月益',sg(pl.net),tone(pl.net)])+breakdown(r)+
 row('商業区画 ／ 月額賃料',unitLabel(q.big)+' ／ '+cash(r.rent))+row('買収を検討中の競合',other)+
 (q.survey?row('先方の講師の指導力',q.skill+' / 100')+(q.other>=0?row('対抗入札の調査額',cash(Math.floor(q.competing/50)*50)+'〜'+cash(Math.floor(q.competing/50)*50+49)):'')+hint('継続率の試算に保護者の回答を反映しました。資金不足などで競合が撤退する場合もあります。'):!bid?btn('講師・継続意向・対抗入札を調査　12万','if(inspectSchool('+q.no+'))update()','ghost',g.cash<12):''))+
 (bid?group(row('入札価格',cash(bid.price))+row('移行費',cash(bid.fees))+row('合計預託金',cash(bid.amount))+row('移行方針',bid.strategy?'講師を引き継ぐ':'自社講師へ交代')+hint('入札済みです。落札に失敗した場合、預託金を全額返還します。')):group(
 '<h3>取得後の指導体制</h3>'+opt('担当講師','inheritTutor',['自社講師に交代','現職講師を引き継ぐ'],1,preview)+
 slider('入札価格','bidCash',q.price, q.price,2*q.price,1,preview)+
 '<div id="siteEstimate"></div>')+hint('入札額と移行費を預託します。落札には対抗入札を上回る必要があります。調査費の返金はありません。既存生は当年度の月謝を維持。入札時から決済までに在籍数が変動します。'))+
 link('競合と通学需要を見る',place(id),'go(district,'+id+')','city')
 sheet('校舎を買い取る',html,bid?btn('売買一覧に戻る','root(tradeRoomPage)','ghost'):'<div id="sendSchoolBid"></div>','firm')
 if(!bid)priceSchool(no)
}
function priceSchool(no,submit=false){
 const q=desk().auctions.find(t=>t.no===no),plan=val('inheritTutor'),offer=val('bidCash')
 if(!q||q.bid)return
 if(submit){
  if(placeSchoolBid(no,offer,plan))done('入札を受け付けました',auctionRoom,q.id,no)
  else toast('入札条件をご確認ください')
  return
 }
 const {b,keep,fee}=carryOffer(q,plan),x=stats(b),combined=offer+fee
 const agency=coverage([...g.schools,b]).temp.includes(b.id)?agencyFee(b.id):0
 const margin=x.margin-agency-offer/60
 const before=april([b])
 const err=!g.schools.length?'最初の直営校を開設してください':networkSchool(q.id)||lotsOf(q.id).some(l=>l.bid||l.hold)?'同じ駅の契約があるため参加できません':offices().prices[q.from].owned?'自社の子会社が保有しています':g.cash<combined?'現金が'+cash(combined-g.cash)+'不足しています':''
 $('#siteEstimate').innerHTML=row('引き継ぎ見込',count(b)+'人 ／ '+pct(keep))+row('移行費 ／ 初月の人件費',cash(fee)+' ／ '+cash(x.pay+agency))+
 (agency?row('うち運営代行費',cash(agency)+' / 月','neg'):'')+
 row('のれん償却費（月額・5年）',cash(offer/60))+row('償却後の通常月益',sg(margin),tone(margin))+
 row('進級・卒業による月謝の増減',sg(before.future-before.total),tone(before.future-before.total))+row('入札後の手元資金',cash(g.cash-combined),tone(g.cash-combined))
 $('#sendSchoolBid').innerHTML=(err?hint(err):'')+action('合計 '+cash(combined)+'円を預託して入札','confirmSchoolBid('+no+')',!!err)
}
function confirmSchoolBid(no){
 confirmIt('入札内容の確認',row('買付価格',cash(val('bidCash')))+row('移行費',cash(carryOffer(desk().auctions.find(t=>t.no===no),val('inheritTutor')).fee))+row('担当講師',val('inheritTutor')?'引き継ぐ':'交代')+hint('入札後の変更・撤回はできません。落札できなければ預託金を返還します。'),'priceSchool('+no+',true)','入札を確定')
}
function coveragePrompt(b){
 return group(row('臨時の運営代行','月 '+cash(interimPay(b)),'neg')+hint('給与に代行費を含みます。優先すると別の校舎が代行に回ります。校舎長の採用でも解消できます。')+btn('この校舎を優先する','prioritySite('+b.id+');update()','ghost'))
}
function capacityNotice(){
 const v=coverage()
 if(!v.temp.length)return ''
 return group(row('運営代行 '+v.temp.length+'校','月 '+cash(sum(v.temp,i=>interimPay(school(i)))),'neg')+
 hint('自分で担当できるのは2校、運営部は'+managedSlots()+'校まで。代行中の校舎では集客と指導品質が下がります。')+
 link('優先する校舎を選ぶ','担当一覧','go(coverageRoom)','people'))
}
function coverageRoom(){
 const v=coverage()
 sheet('運営責任者',group(row('運営部',v.office.length+' / '+managedSlots()+'校')+row('自分で管理',v.owner.length+' / 2校')+row('校舎長に委任',allSupervisors().length+'校')+row('運営代行の費用','月 '+cash(sum(v.temp,i=>interimPay(school(i)))))+link('本社と役員','採用・報酬','go(hq)','firm'))+
 hint('代行費は人件費に計上。代行先を優先すると、担当枠がある校舎と入れ替わります。')+
 g.schools.filter(b=>!b.build).sort((a,b)=>Number(interim(b))-Number(interim(a))).map(b=>group(link(place(b.id)+'校',companyRole(b),'go(leadership,'+b.id+')','school')+row('在籍 ／ 通常月益',count(b)+'人 ／ '+sg(stats(b).margin))+
 (interim(b)?btn('月 '+cash(interimPay(b))+'の代行を外して優先','prioritySite('+b.id+');update()','ghost'):''))).join(''),'','firm')
}
function decisionButton(){
 const v=decisions()
 return v.length?link('決裁・募集期限',tag(v.length+'件　最短'+Math.min(...v.map(t=>t.due-g.week))+'週','warn'),'go(inbox)','clock'):''
}
function deadlineList(all=true){
 const v=decisions()
 const show=d=>group(d.map(t=>link('<b>'+t.title+'</b><br><small>'+t.text+'</small>',tag('あと'+(t.due-g.week)+'週',t.due<=g.week+1?'warn':''),'go('+t.fn+')')).join(''))
 const core=v.filter(t=>t.important),extra=v.filter(t=>!t.important)
 return (core.length?'<h3>要決裁</h3>'+show(core):hint('現在、必ず返答が必要な案件はありません。'))+
 (all&&extra.length?'<h3>募集・任意の提案</h3>'+show(extra):'')
}
function inbox(){
 sheet('決裁・募集期限',deadlineList()+capacityNotice()+tradeDoor()+link('通知の履歴','社長室','go(report)','mail'),btn('経営カレンダー','go(speed)','ghost'),'firm')
}
function quickTime(n,force=false){
 if(g.loss)return root(settings)
 const urgent=decisions().filter(t=>t.important&&t.due===g.week+1)
 if(urgent.length&&!force)return confirmIt('今週中の決裁が残っています',hint(urgent.map(t=>t.title).join('、')+'。進めると期限切れになります。'),'quickTime('+n+',true)','そのまま進む')
 const summary=skipToDecision(n)
 dismissMap();hidePanel();paint();chime(g.cash<0?2:0)
 if(g.loss)return root(settings)
 root(periodReview,summary)
}
function periodReview(s){
 const w=g.week-s.old
 const hot=g.journal.filter(t=>t.w>s.old&&t.hot)
 sheet(w+'週の経営報告',group(row(stamp(g.week),tag(s.reason,'warn'))+kpi(['期間損益',sg(s.profit),tone(s.profit)],['現金増減',sg(s.delta),tone(s.delta)])+
 row('入塾 ／ 退塾',s.joined+'人 ／ '+s.left+'人')+((s.grads+s.churn)?row('卒業 ／ 更新辞退',s.grads+'人 ／ '+s.churn+'人'):'')+row('現在の現金',cash(g.cash)))+
 (g.cash<0?link('銀行へ','資金不足','go(bank)','tower'):'')+(!(g.week%52)?link('年度決算','確認','go(annual)','bank'):'')+
 deadlineList(false)+decisionButton()+capacityNotice()+
 (hot.length?'<h3>主な動き</h3>'+group(hot.slice(0,5).map(t=>link(t.title,stamp(t.w).slice(5),'openStory('+g.journal.indexOf(t)+')')).join('')):'')+
 link('すべての通知','社長室','go(report)','mail'),btn('街に戻る','hidePanel()','ghost'),'firm')
}
function worldRank(id,grade){
 const n=Array(brands.length+1).fill(0)
 const b=networkSchool(id)
 if(b)n[0]=grade<0?count(b):b.kids[grade]
 for(const r of g.market[id])n[offices().prices[r.id].owned?0:r.id+1]+=grade<0?r.n:rollClass(r)[grade]
 const max=Math.max(...n),lead=n.indexOf(max)
 const tied=n.filter(v=>v===max).length>1
 const best=tied||!max?-1:lead
 const color=best<0?'#6b7984':best===0?colour():corpColors[best-1]
 return {id,n,best,max,tied,color}
}
// Clip each station's cell against perpendicular bisectors in the schematic route map.
function zoneCell(id,ids){
 const [x,y]=zone(id)
 let p=[[0,0],[100,0],[100,100],[0,100]]
 for(const k of ids){
  if(k===id)continue
  const [u,v]=zone(k),line=([a,b])=>(u-x)*(a-(x+u)/2)+(v-y)*(b-(y+v)/2)
  const next=[]
  p.forEach((q,i)=>{
   const t=p[(i+1)%p.length],f=line(q),s=line(t)
   if(f<=0)next.push(q)
   if((f<=0)!==(s<=0))next.push([q[0]+(t[0]-q[0])*f/(f-s),q[1]+(t[1]-q[1])*f/(f-s)])
  })
  p=next
 }
 return p.map(t=>t.map(v=>v.toFixed(2)).join(',')).join(' ')
}
function marketOverlay(r,grade,head,paths){
 const ids=areas.filter(a=>a.region===r).map(a=>a.id),z=ids.map(id=>worldRank(id,grade))
 const leaders=[brandName(),...brands].map((name,i)=>({name,i,n:sum(z,t=>t.n[i]),won:z.filter(t=>t.best===i).length})).sort((a,b)=>b.n-a.n)
 const total=sum(leaders,t=>t.n)||1,ours=leaders.find(t=>!t.i)
 const polygons=z.map(t=>'<polygon points="'+zoneCell(t.id,ids)+'" stroke="#fff" stroke-width=".5" fill="'+t.color+'" fill-opacity="'+(t.best===0?'.36':'.18')+'"/>').join('')
 const marks=z.map(t=>{
  const {id,color,best,max}=t,[x,y]=zone(id),q=auctionAt(id)||saleAt(id)
  const label=best<0?'同率':best===0?'自社':brands[best-1].slice(0,2)
  return '<button class="leadStation'+(best===0?' winning':'')+'" style="left:'+clamp(x,10,90)+'%;top:'+clamp(y,7,93)+'%;--leader:'+color+'" onclick="root(stationRace,'+[id,grade]+')"><b>'+place(id)+'</b><small>'+label+' '+max+'</small>'+(q?'<i>売</i>':'')+'</button>'
 }).join('')
 atlas.innerHTML=head+'<div class="mapGrades">'+tabs(['総合','高1','高2','高3'],grade+1,i=>'routes('+[r,1,i-1]+')')+
 '<div class="zoneStanding"><b>自社 '+ours.won+'駅首位</b><span>在籍 '+ours.n+'人 ・ シェア '+pct(ours.n/total)+'</span></div></div>'+
 '<div class="diagram dealsMap"><svg viewBox="0 0 100 100" preserveAspectRatio="none">'+polygons+'<g opacity=".52">'+paths+'</g></svg>'+marks+'</div>'+
 '<div class="mapGrades"><div class="zoneStanding"><b>'+cityNames[r]+'の首位　'+leaders[0].name+'</b><span>'+pct(leaders[0].n/total)+'</span></div>'+
 '<div class="zoneShare">'+leaders.map(v=>'<i style="width:'+v.n/total*100+'%;background:'+(v.i?corpColors[v.i-1]:colour())+'"></i>').join('')+'</div>'+
 '<div class="zoneCaption">色は各駅の在籍首位。数字は首位の人数。売は交渉中の駅。子会社・FCを含みます。</div></div>'
}
function stationRace(id,grade=-1){
 const t=worldRank(id,grade),r=areas[id].region,ours=t.n[0],b=networkSchool(id)
 const ranked=t.n.map((n,i)=>({n,i})).filter(v=>v.n||v.i===0).sort((a,b)=>b.n-a.n)
 const margin=ours-Math.max(...t.n.slice(1)),diff=margin>0?'2位に'+margin+'人差':'単独首位まであと'+(1-margin)+'人'
 sheet(stationLabel(id)+'の勢力図',tabs(['総合','高1','高2','高3'],grade+1,i=>'again('+[id,i-1]+')')+
 group(row('自社グループ',diff,margin>0?'pos':'')+ranked.map(({n,i})=>'<div>'+row(i?brands[i-1]:brandName(),n+'人　'+pct(n/(sum(t.n)||1)))+'<div class="meter"><i style="background:'+(i?corpColors[i-1]:colour())+';width:'+pct(n/Math.max(1,t.max))+'"></i></div></div>').join(''))+
 tradeLinkAt(id)+
 (b?group(link(b.fc?'加盟校を確認する':'月謝と採算を確認',place(id)+'校','go('+(b.fc?'franchisePage':'branch')+','+id+')','school')+
 (!b.fc?link('学年別の広告を配分','集客','go(marketing,'+id+')','ad'):'')):link('空き物件を見る',place(id),'go(property,'+[id,preferred(id)]+')','key'))+
 link('競合の動向・高校','商圏調査','go(district,'+id+')','hat')+link('この街に移動',stationLabel(id),'visit('+id+')','city'),btn('勢力図に戻る','routes('+[r,1,grade]+')','ghost'),'map')
}
