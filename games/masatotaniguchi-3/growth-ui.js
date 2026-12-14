const percent2=n=>(n*100).toFixed(2)+'%'
const cityPicker=(r,fn)=>'<div class="metroChoice">'+opt('都市圏','regions',cityNames,r,fn)+'</div>'
function cityGuide(r=cityNo,sort=0){
 const cities=[3,10,4,0,9,5,6,1,7,8,2,11],health=regions.map((_,i)=>cityHealth(i))
 if(sort)cities.sort((a,b)=>sort===1?health[b].demand-health[a].demand:sort===2?health[a].rent-health[b].rent:health[a].rivals-health[b].rivals)
 sheet('全国の商圏',tabs(['地域順','需要順','家賃順','競合順'],sort,i=>'again('+[r,i]+')')+hint('12都市圏・108駅。需要は今週塾を探す家庭の推計、賃料は商店街ビルの平均月額です。人件費は東京を100とした指数。')+
 '<div class="regionsList">'+cities.map(i=>{
  const z=health[i]
  return btn('<div class="cityTitle" style="--hue:'+cityTint[i]+'"><i>'+regions[i].title[0]+'</i><span>'+cityNames[i]+'<small>'+regions[i].title+'</small></span><strong>'+(z.n?'自社 '+z.n+'校':'空き '+z.spaces+'件')+'</strong></div>'+
   kpi(['週の需要',fmt(z.demand)+'組'],['月額賃料',cash(z.rent)],['人件費',z.wage],['他社校',z.rivals+'校']),'routes('+i+')','card'+(i===r?' current':''))
 }).join('')+'</div>',btn('今いる街に戻る','hidePanel()','ghost'),'map')
}
function officerImpact(i,a){
 const skill=a.skill,z=roleEffect(i,skill)
 return ['運営部は最大'+(3+Math.floor(skill/16)+(managed(1)?2:0))+'校を管理。委任した体験対応の効果は手動の'+round(skill/94*100)+'%。買収統合の管理枠＋'+z+'校。','講師の疲労を週'+fmt(skill/55)+'軽減。管理職の負担を緩和。','運転資金の融資枠＋'+cash(z*8)+'、借入利息を'+z+'%軽減。','指導品質＋'+z+'。短期講座の開発費を約'+round(skill*.26)+'%軽減。'][i]
}
function officerCards(){
 const c=offices(),h=ensurePeople()
 return '<h3>経営チーム　月額 '+cash(salaries())+'</h3>'+group(departments.map(([d,title],i)=>{
  const a=officer(i)
  return link('<small>'+title+'　'+d+'</small><br>'+(a?a.name:'候補者を見る'),a?a.request?tag('要返答','warn'):cash(a.pay)+' / 月':tag('空席'),'go(executives,'+i+')')
 }).join('')+link('株主構成・ストックオプション','持分 '+percent2(ownership().share),'go(capTable)','chart'))+
 (h.moves.length?'<h3>異動履歴</h3>'+group(h.moves.slice(0,6).map(t=>row('<small>'+stamp(t.w)+'</small><br>'+t.name,t.reason)).join('')):'')
}
function executives(i){
 const a=officer(i),d=departments[i],c=offices(),list=teamPool(i)
 let html=tabs(departments.map(t=>t[1]),i,j=>'again('+j+')')+hint(d[5])
 if(!a)html+=(!list.length?hint('現在は候補者がいません。次の紹介をお待ちください。'):'')+(!c.office?link('本社の設立が必要です','条件','go(hq)'):sum(c.exec)>=c.office*2?link('役員枠が埋まっています','本社','go(hq)'):'')+
 '<h3>候補者　'+(8-g.week%8)+'週後に更新</h3>'+list.map(t=>group(row(person(t.name),tag('能力 '+t.skill))+row('重視する条件',preferences[t.temper])+row('希望月給 ／ 採用費',cash(t.want)+' ／ '+cash(t.fee))+hint(officerImpact(i,t))+btn('報酬を提案','go(composePay,'+[i,t.k]+')','ghost',!c.office||sum(c.exec)>=c.office*2))).join('')
 else{
  const state=conditions(i),q=a.request
  html+=group(row(person(a.name),tag('能力 '+a.skill))+row('月額報酬 ／ 在任',cash(a.pay)+' ／ '+(g.week-a.from)+'週')+
   (q?'<div class="alertBox">'+tag('返答期限まで'+(q.due-g.week)+'週','warn')+hint(q.reason)+row('慰留の希望額','月 '+cash(q.pay))+'</div>':'')+
   row('満足度',round(a.care)+' / 100',a.care<50?'neg':'pos')+'<div class="meter"><i style="width:'+a.care+'%;background:'+(a.care<50?'#c45237':'#0d8373')+'"></i></div>'+
   hint(state.reason)+(state.covered?row('一時金・SOの評価分','月 '+cash(state.covered)+'相当'):'')+row('重視する条件',preferences[a.temper])+row('未確定のSO',state.unvested+'株')+hint(officerImpact(i,a)))+
   action(q?'慰留条件を提示':'給与・SOを見直す','go(composePay,'+i+',-1)')+
   btn(q?'退任を受け入れる':'解任の手続き','exitCheck('+i+')','ghost',!q&&g.cash<a.pay)
 }
 sheet(d[1]+'　'+d[0],html+link('権利確定と持分','株主構成','go(capTable)','chart'),'','firm')
}
function exitCheck(i){
 const a=officer(i),q=a.request
 confirmIt(a.name+'の'+(q?'退任':'解任'),hint((q?'転職先の競争力が26週間上がる場合があります。':'補償金は月給1か月分の'+cash(a.pay)+'。')+'委任業務は停止し、未確定のSOは失効します。'),'if(separate('+[i,!q]+'))done("役員が退任しました",hq)','確定する')
}
function composePay(i,k){
 const a=k<0?officer(i):teamPool(i).find(t=>t.k===k)
 if(!a)return executives(i)
 const target=a.request?.pay??(k===-1?conditions(i).pay:a.want),calc='payMath('+[i,k]+')'
 sheet(k===-1?'報酬の再交渉':departments[i][1]+'の採用',group(row(person(a.name),tag(preferences[a.temper]))+row('希望額','月 '+cash(target))+hint(['固定給が大切です。将来の株だけでは生活できません。','会社と一緒に成長したい。株式を持てる条件を重視します。','目の届く範囲で働きたい。担当が増えすぎると長くは続けられません。'][a.temper]))+
 group(slider('固定給 ／ 月','fixedPay',target,10,Math.min(150,Math.max(target+24,65)),1,calc)+slider('契約一時金','bonusPay',0,0,160,5,calc))+
 group(slider('ストックオプション（SO）','optionsPay',0,0,3,.25,calc,'%')+opt('権利確定','vesting',['26週後','52週後','104週後'],1,calc)+hint('現在の発行済株数に対する割合。確定前に退任すると失効。上場後に株価が行使価格を超えると新株を発行します。'))+
 '<div id="payInfo"></div>','<div id="payAction"></div>','firm')
 payMath(i,k)
}
function payMath(i,k,write=false){
 const args=[i,k,val('fixedPay'),val('bonusPay'),val('optionsPay'),[26,52,104][val('vesting')]]
 const z=dealTerms(...args)
 if(write){
  if(signExecutive(...args))done('契約しました',executives,i)
  else toast(z.block||'条件を再確認してください')
  return
 }
 $('#optionsPay').previousElementSibling.querySelector('output').value=val('optionsPay')+'%'
 const price=toYen(z.basis)
 $('#payInfo').innerHTML=group(row('採用費と一時金',cash(z.cost))+row('今後12か月の固定給',cash(args[2]*12))+row('新規SO ／ 行使価格',z.shares+'株 ／ '+price)+row('全権利行使後の創業者持分',percent2(z.share))+hint('一時金・SOの本人評価は月'+cash(z.credit)+'相当。実際の価値は行使時の株価次第です。'))
 $('#payAction').innerHTML=(z.block?hint(z.block):row('本人の回答',tag('条件に合意')))+action(k<0?'この条件で更新':'この条件で採用','payMath('+[i,k]+',true)',!!z.block)
}
function capTable(){
 const s=ownership(),h=ensurePeople()
 const states={lost:'退任で失効',expired:'期限切れ',vesting:'未確定',vested:'権利確定',exercised:'行使済み'}
 sheet('株主構成・SO',group(row('創業者持分',percent2(s.share))+row('一般株主',percent2(s.publicUnits/s.units))+row('役員・元役員',percent2(s.exercised/s.units))+
 '<div class="meter" style="background:#cb7b3b"><i style="background:#16786b;width:'+pct(s.share)+'"></i><i style="background:#3d78ac;width:'+pct(s.publicUnits/s.units)+'"></i></div>'+
 row('発行済株数',fmt(s.units)+'株')+row('1株の評価額',toYen(value()/s.units))+row('全SO行使後の創業者持分',percent2(s.diluted))+row('追加で付与できる枠',fmt(6000-s.exercised-s.outstanding)+'株'))+
 hint('権利確定後は退任しても3年間の行使期限まで有効です。行使代金は会社に入り、既存株主の持分は下がります。将来の上場分は試算に含みません。')+
 (h.grants.length?h.grants.slice().reverse().map(t=>group(row(t.name,tag(states[t.state]))+row('付与株数 ／ 行使価格',t.units+'株 ／ '+toYen(t.strike))+row('権利確定日',stamp(t.vest))+row('行使期限',stamp(t.expires))+(t.done!=null?row('行使時の払込額',cash(t.units*t.strike)):'') )).join(''):hint('まだSOを付与していません。'))+
 link('本社・役員','','go(hq)','firm')+link('株式市場・上場',offices().issued?'上場済み':'非上場','go(market)','bank'),'','bank')
}

function investmentLink(){
 const a=assets()
 return link('不動産・スポーツ',a.team<0?buildings().length+'棟 ／ クラブ取得':buildings().length+'棟 ／ 1クラブ','go(investments)','tower')
}
function clubBadge(t){
 return '<span class="clubBadge" style="--team:'+t.color+'">'+t.title+'</span>'
}
function standings(){
 const a=assets()
 return '<h3>全国バスケットボールリーグ</h3><div class="leagueTable">'+
 '<div><span>順位</span><span>クラブ</span><span>勝</span><span>敗</span><span>得失点</span></div>'+
 rankings().map((t,i)=>btn('<span>'+(t.w+t.l?i+1:'–')+'</span><span>'+clubBadge(t)+t.name+'</span><b>'+t.w+'</b><b>'+t.l+'</b><b>'+(t.diff>0?'+':'')+t.diff+'</b>','go(clubPage,'+t.r+')',t.r===a.team?'myTeam':'')).join('')+'</div>'+
 hint('各都市に1クラブ。全22試合、ホームとアウェーで各1回ずつ対戦。勝数、得失点差の順で順位を決めます。上位3チームに140万、80万、45万円の賞金。')+
 (a.champions.length?group(a.champions.slice(0,4).map(t=>row(stamp(t.w)+' 優勝',t.name)).join('')):'')
}
function investments(tab=0,r=cityNo){
 const a=assets(),t=a.league[a.team],items=buildings()
 let body=tabs(['保有資産','ビル売買','バスケ'],tab,i=>'again('+[i,r]+')')
 if(!tab){
  const rent=sum(items,v=>buildingFlow(v).cash)
  body+=group(row('保有資産の時価総額',cash(investmentEquity()+mortgages()))+row('不動産ローン残高',cash(mortgages()))+row('借入差引後の価値',cash(investmentEquity()))+link('決算を確認','PL・BS','go(accounts)','bank'))+
  '<h3>賃貸ビル　'+items.length+'棟</h3>'+
  (items.length?group(row('月の資金増減見込',sg(rent),tone(rent))+items.map(v=>link(place(v.id)+'商店街ビル',sg(buildingFlow(v).cash)+'/月','go(buildingDesk,'+v.id+')')).join('')):hint('自校の入るビルを買えば家賃を節約できます。空室の多い物件は返済に注意。'))+
  btn('売りビルを探す','again(1,'+r+')','ghost')+
  '<h3>スポーツ事業</h3>'+(t?group(link(t.name,t.w+'勝'+t.l+'敗','go(clubPage,'+t.r+')','flag')+row('買収後の累計損益',sg(a.deal.net),tone(a.deal.net))+matchLine(t)):hint('クラブを保有すると地元で塾の認知が高まります。チケット収入はホーム開催時のみです。'))+
  btn('リーグ順位・クラブ買収','again(2,'+r+')','ghost')
 }else if(tab===1){
  const opts=areas.filter(v=>v.region===r).sort((x,y)=>Number(anchor(y.id).own)-Number(anchor(x.id).own)||buildingPrice(x.id)-buildingPrice(y.id))
  body+=cityPicker(r,'again(1,+this.value)')+hint('商店街のビルを1棟で売買します。月の資金増減は頭金25%で購入し、今の入居が続いた場合。保有中は現在の返済条件で表示。')+
  opts.map(v=>{
   const id=v.id,held=freehold(id),t=held||propertyTerms(id,25),z=buildingFlow(t),p=anchor(id)
   return btn(row('<b>'+place(id)+'</b>　'+tag(held?'保有中':p.name),cash(buildingPrice(id)))+kpi(['上階の入居',t.let+' / 2'],[held?'借入残高':'取得資金',cash(held?t.loan:t.paid)],['月の増減',sg(z.cash),tone(z.cash)]),'go(buildingDesk,'+id+')','card')
  }).join('')
 }else body+=(t?link('保有クラブ',t.name,'go(clubPage,'+t.r+')','flag'):hint('クラブ名から価格と収支を確認できます。リーグの規定で保有は1社1クラブです。'))+standings()
 sheet('不動産・スポーツ',body,'','firm')
}
function buildingLink(id){
 return link('ビルを一棟で見る',freehold(id)?'自社物件':cash(buildingPrice(id)),'go(buildingDesk,'+id+')','tower')
}
function buildingDesk(id,down=25){
 const held=freehold(id),t=held||propertyTerms(id,down),v=areas[id],a=anchor(id),wait=assets().sold[id]-g.week
 const price=buildingPrice(id),z=buildingFlow(t),sell=Math.floor(price*.97)-t.loan,repair=v.rent*2
 const icon='<svg viewBox="0 0 102 86" width="100" aria-hidden="true"><path fill="#315660" d="M6 84V18L68 5l27 12v67Z"/><path fill="#fbdfb6" d="M6 84V18L68 5v79Z"/><path fill="#bc8b69" d="M6 70h62v14H6z"/>'+[0,1,2].map(i=>'<path fill="'+((i<2?t.let>i:a.rent)?'#287987':'#b4ac9b')+'" d="M14 '+(25+i*16)+'l44 -5v10l-44 4z"/><path fill="#73969d" d="M74 '+(20+i*17)+'l15 4v9l-15 -4z"/>').join('')+'<path stroke="#fff6df" stroke-width="6" d="M3 70h66"/><path stroke="#e89769" stroke-width="6" stroke-dasharray="6" d="M3 70h66"/></svg>'
 let body='<div class="buildingFace">'+icon+'<div><small>'+cityNames[v.region]+' ・ '+districts[id]+'</small><strong>'+cash(price)+'円</strong><small>'+(held?'自社物件 ・ 簿価 '+cash(t.cost):'一棟売り ・ 評価額')+'</small></div></div>'+
 group(row('校舎区画',a.name+(a.rent?'　月 '+cash(a.rent):''))+row('上階の入居 ／ 建物状態',t.let+' / 2区画　'+round(t.condition)+'%')+(!a.rent?hint('上階2区画とは別に、校舎区画は出店手続きが必要です。購入後も競合の入札があります。'):''))
 if(!held)body+='<h3>購入条件</h3>'+tabs(['頭金25%','頭金50%','現金一括'],[25,50,100].indexOf(down),i=>'again('+[id,[25,50,100][i]]+')')+
 group(row('自己資金 ／ 諸費用',cash(price-t.loan)+' ／ '+cash(t.fee))+row('購入後の現金',cash(g.cash-t.paid),tone(g.cash-t.paid)))
 body+=group((t.loan?row('借入残高 ／ 年利',cash(t.loan)+' ／ '+t.rate+'%')+row('元金均等返済',Math.ceil(t.loan/t.installment-1e-6)+'か月'):'')+
 row('賃料収入 ／ 維持費',cash(z.income)+' ／ '+cash(z.ops))+row('利息 ／ 元金返済',cash(z.interest)+' ／ '+cash(z.repay))+row('月の賃貸損益',sg(z.net),tone(z.net))+
 (z.saved?row('校舎で浮く家賃',sg(z.saved),'pos'):'')+row('月の資金増減見込',sg(z.cash),tone(z.cash)))+
 hint('家賃の節約分は直営校の利益に反映します。毎月末に空室と建物の状態が変わります。元金返済は費用に含めません。')
 if(held)body+=group(slider('上階賃料 ／ 基準比','tariff',t.tariff,75,135,5,'tariffPreview('+id+')','%')+'<div id="rentalCalc"></div>'+
 btn('賃料を変更','freehold('+id+').tariff=val("tariff");update();toast("賃料を変更しました")','ghost')+
 hint('高い賃料や劣化は退去の原因になります。建物状態85%以下で修繕可能。')+
 btn('修繕する　'+cash(repair),'if(repairBuilding('+id+')){update();toast("修繕を完了しました")}','ghost',g.cash<repair||t.condition>85))+
 group(row('累計賃貸損益（修繕前）',sg(t.net),tone(t.net))+spark(t.history,'#20776a')+link('売却の見積もり','手取り '+cash(sell),'assetExit('+id+')'))
 sheet(place(id)+'商店街ビル',body,held?'':(wait>0?hint('再取得まであと'+wait+'週'):g.cash<t.paid?hint('現金が'+cash(t.paid-g.cash)+'不足しています。'):'')+
 action(cash(t.paid)+'円で取得する','if(buyBuilding('+[id,down]+'))done("ビルを購入しました",buildingDesk,'+id+')',wait>0||g.cash<t.paid),'firm')
 if(held)tariffPreview(id)
}
function tariffPreview(id){
 const t={...freehold(id),tariff:val('tariff')},z=buildingFlow(t),index=offices().index[areas[id].region]
 $('#rentalCalc').innerHTML=row('地域相場 ／ 変更後の月の増減',fmt(index)+'% ／ '+sg(z.cash),tone(z.cash))
}
function assetExit(id){
 const a=assets(),club=id===-1,t=club?a.league[a.team]:freehold(id)
 const price=club?clubValue(t):buildingPrice(id),amount=Math.floor(price*(club?.94:.97)),net=amount-(club?0:t.loan)
 confirmIt('売却の確認',row('時価 ／ 売却費用',cash(price)+' ／ '+cash(price-amount))+row('売却損益',sg(amount-(club?a.deal.cost:t.cost)))+row('精算後の手取り',cash(net))+hint((club?'地元での集客効果がなくなり、13週はクラブを取得できません。':'ローンを完済。自校の賃料は再発生し、13週は同じビルを購入できません。')),'if('+(club?'sellClub()':'sellBuilding('+id+')')+')done("売却しました",investments);else toast("残債の精算に必要な資金が不足しています")','売却する')
}
function matchLine(t){
 const m=nextMatch(t.r)
 return row((m.wait===0?'今週':m.wait+'週後')+'・'+(m.home?'ホーム':'アウェー'),'対 '+m.other.name)
}
function clubPage(r){
 const a=assets(),t=a.league[r],own=a.team===r,price=clubValue(t),cost=price+Math.ceil(price*.04),v=clubBudget(t),wait=a.ban-g.week
 const guard=own?Math.max(0,(a.deal.locked||0)-g.week):0
 const court='<svg viewBox="0 0 200 130" aria-hidden="true" fill="none" stroke="white" stroke-width="2"><path d="M2 2h196v126H2zM100 2v126M2 42h38v46H2m196 0h-38V42h38M2 14h16a51 51 0 0 1 0 102H2m196 0h-16a51 51 0 0 1 0-102h16"/><circle cx="100" cy="65" r="19"/><circle cx="40" cy="65" r="14"/><circle cx="160" cy="65" r="14"/></svg>'
 const top='<div class="clubFace" style="--team:'+t.color+'">'+court+clubBadge(t)+'<div><small>'+(own?'保有クラブ':regions[r].title)+'　／　'+t.arena+'席</small><strong>'+t.name+'</strong><small>'+(t.w+t.l?rankings().indexOf(t)+1+'位 ・ ':'開幕前 ・ ')+t.w+'勝 '+t.l+'敗</small></div></div>'
 const body=top+group(row('経営権の評価額',cash(price))+kpi(['戦力',t.talent],['人気',round(t.fans)],['地元の集客力','＋'+pct(.02+t.fans/800+(t.youth?.055:0))])+matchLine(t)+
 (own?row('取得後の損益 ／ 動員',sg(a.deal.net)+' ／ '+fmt(a.deal.crowd)+'人',tone(a.deal.net))+(!guard?row('現在の編成',squadLabel[t.budget]+(t.youth?'・育成あり':'')):row('育成スクール',t.youth?'運営中':'なし')):hint('買収後は'+cityNames[r]+'の校舎の集客力が上がります。入塾数は競合との比較で決まります。')))+
 (own?'<h3>クラブ運営</h3>'+group(slider('ホーム観戦料','ticket',t.ticket,1200,4800,100,'budgetPreview('+r+')','円')+
 (guard?row('選手編成',squadLabel[t.budget]+'・残り'+guard+'週')+hint('次の契約更新まで編成と下部組織は固定です。'):
 opt('選手編成','squad',squadLabel,t.budget,'budgetPreview('+r+')')+opt('下部組織','youth',['設置しない','育成スクールを開く'],+t.youth,'budgetPreview('+r+')')+
 hint('編成・下部組織を変えると13週間は固定。育成スクールは月5万円で人気と集客を高め、年度末の戦力を底上げします。'))+
 '<div id="budgetCalc"></div>'+action('運営方針を決定','budgetPreview('+r+',true)')):group(row('現在の編成',squadLabel[t.budget])+budgetText(t)+row('リーグ加入・移管費',cash(cost-price))+row('購入後の現金',cash(g.cash-cost),tone(g.cash-cost))))+
 (t.last.length?'<h3>今季の試合</h3>'+group(t.last.map(j=>row((j.host?'ホーム':'遠征')+'　'+a.league[j.r].name,j.for+' – '+j.against,j.for>j.against?'pos':'neg')).join('')):'')+
 btn('リーグ順位を見る','root(investments,2,'+r+')','ghost')+(own?link('売却の見積もり','手取り '+cash(Math.floor(price*.94)),'assetExit(-1)'):'')
 const blocked=a.team>=0?'保有クラブの売却が必要です。':wait>0?'再取得まであと'+wait+'週':g.cash<cost?'現金が'+cash(cost-g.cash)+'不足しています。':''
 sheet(t.name,body,own?'':(blocked?hint(blocked):'')+action(cash(cost)+'円で買収','if(buyClub('+r+'))done("経営権を取得しました",clubPage,'+r+')',!!blocked),'firm')
 if(own)budgetPreview(r)
}
function budgetText(t){
 const b=clubBudget(t),net=b.gate*11+(b.sponsor-b.payroll)*12
 return row('観戦料 ／ 予想動員',fmt(t.ticket)+'円 ／ '+b.crowd+'人')+row('ホーム1試合の入場料収入',cash(b.gate))+
 row('月のスポンサー収入',cash(b.sponsor))+row('月の選手費・運営費',cash(b.payroll))+row('通年の損益目安',sg(net),tone(net))+
 hint('年11回の主催試合を開催した場合の概算です。人気と観戦料で動員数が変わります。賞金・移管費は含みません。')
}
function budgetPreview(r,apply=false){
 const a=assets(),t=a.league[r]
 if(a.team!==r)return
 const ticket=val('ticket'),open=!(a.deal.locked>g.week),budget=open?val('squad'):t.budget,youth=open?!!val('youth'):t.youth
 if(apply){
  if(t.budget!==budget||t.youth!==youth)a.deal.locked=g.week+13
  Object.assign(t,{ticket,budget,youth})
  update();toast('運営方針を更新しました');return
 }
 $('#budgetCalc').innerHTML=budgetText({...t,ticket,budget,youth})
}

function careerSwitch(){
 return successionMode?link('通常の会社へ戻る','別セーブ','location.href="./index.html"','route'):
 link('8校を引き継ぐ','別セーブ','location.href="?mode=succession"','firm')
}
function handover(){
 const p=propertyTerms(4,25),t=assets().league[0],fee=clubValue(t)+Math.ceil(clubValue(t)*.04)
 sheet('社長交代　4月第1週',group(row('青葉進学社',tag('引き継ぎシナリオ'))+kpi(['直営','8校'],['在籍',totals().n+'人'],['現預金',cash(g.cash)])+
 hint('東京と大阪の8校を引き継ぎました。過去の決算は含みません。経営の記録は創業モードと別に保存します。'))+
 '<h3>最初の決裁</h3>'+group(row('COO 桐谷 由紀',tag('期限まで2週','warn'))+
 hint('8校の月謝と集客を任せている桐谷に、明進ゼミが月46万円を提示。現在の固定給は月34万円。退任後は自分で2校を担当し、ほか6校は臨時の運営代行に回ります。')+action('桐谷と話す','go(executives,0)'))+
 (saleAt(0)?'<h3>競合からの買収提案</h3>'+group(tradeLinkAt(0)+hint('譲渡すれば投資に回せる現金が増えます。来月からの収益と駅前のシェアは買い手に移ります。')):'')+
 '<h3>今期の投資案</h3>'+group(hint('渋谷校のビルを買うか、地元のバスケクラブを買収するか。両方を手持ちの現金で買うことはできません。投資を見送ることもできます。')+
 link('渋谷の自社ビル化','頭金・費用 '+cash(p.paid),'go(buildingDesk,4)','tower')+
 link(t.name,'移管費込 '+cash(fee),'go(clubPage,0)','flag'))+careerSwitch(),btn('街へ','hidePanel()','ghost'),'firm')
}
