function fcLink(){
 return pattern('FC展開・加盟校',!offices().office?'本社設立後':partners().length?partners().length+'校 ／ '+sign(fcSummary().net):'加盟者を探す','franchises()')
}
function franchises(){
 const list=partners(),s=fcSummary(),ready=offices().office&&steady().length
 const next=8-g.week%8
 modal('FC展開・加盟校',`<div class="board"><small>FC本部　／　月間利益見込</small><h2>${sign(s.net)}</h2>${pair('ロイヤリティ',money(s.royalty))}${pair('本部運営・支援費',money(s.support))}</div>
 ${facts(['加盟校',list.length+'校'],['FC生徒',s.n+'人'],['支援可能数',fcCapacity()+'校'])}
 ${fcStrain()?info('支援が追いつかず、全加盟校の指導品質 −'+fcStrain()+'。本社の増床やCOOへの委任で改善できます。'):''}
 ${list.map(b=>{
  const x=stats(b),f=b.fc,profit=x.margin-fcIncome(b)
  return `<button class="card" onclick="fcDetail(${b.id})"><div class="between"><b>${areas[b.id].name} FC校</b><span class="pill">${f.warn?'撤退リスク':f.rate+'%'}</span></div><small>${f.owner.name}　${x.n}人 ／ 更新まで${52-f.age%52}週</small>${pair('本部の月間収支',sign(fcIncome(b)-fcCost(b)))}${pair('加盟者の月間利益',sign(profit),color(profit))}</button>`
 }).join('')}
 ${ready?applicants().length?`${btn('新しい駅にFCを出す','fcBrowse()')}${btn('直営校をFC化する','fcBrowse(1)','light')}<small>加盟希望者 ${applicants().length}名　あと${next}週で候補が入れ替わります。</small>`:info('今期の候補者は全員契約済みです。次の応募まで残り'+next+'週。'):info('本社の設立と、4週連続黒字を達成した直営校が必要です。')+btn('経営と成長','growthPlan()','light')}
 <h3>本部と加盟者の分担</h3><p>加盟者は校舎を経営し、月謝売上の一部を本部に支払います。家賃・給与・広告費は加盟者が負担。教材の改訂と評判は全校共通です。短期講座は直営校限定です。</p>
 <small>本部は契約ごとに研修費24万円、加盟校があれば共通費を月10万円、さらに1校あたり月4万円または12万円を負担します。各校の収支表示は共通費を除きます。小規模本社は2校、増床後は5校、COO委任でさらに2校を支援できます。</small>
 ${btn('全社のPL','pl()','outline')}`)
}
function fcBrowse(t=0,r=region,base=steady()[0]?.id){
 if(!offices().office||!school(base)?.proven||!applicants().length)return franchises()
 modal('加盟校の出店計画',`${tabs(['新規出店','直営校をFC化'],t,'fcBrowse')}
 ${t?`<small>4週連続黒字を達成した校舎が対象です。直営は1校以上必要です。講座の募集・授業中は譲渡できません。</small>
 ${steady().map(b=>{const x=stats(b);return `<button class="card" onclick="fcOffer(${b.id},${b.id})" ${activeAt(b.id).length||g.schools.length<2?'disabled':''}><div class="between"><b>${areas[b.id].name}校</b><span>${activeAt(b.id).length?'講座実施中':x.n+'人'}</span></div>${pair('現在の月間利益',sign(x.margin),color(x.margin))}</button>`}).join('')}`:`
 <h3>運営モデル</h3><select class="pickSelect" aria-label="モデル校" onchange="fcBrowse(0,${r},+this.value)">${steady().map(b=>`<option value="${b.id}" ${b.id===base?'selected':''}>${areas[b.id].name}校　${courses[b.course].name} ／ ${money(b.fee)}</option>`).join('')}</select><small>授業形式・内装・月謝と広告の学年配分を引き継ぎます。広告の総額は加盟者が調整します。</small>
 ${tabs(regions.map(v=>v.name),r,'fcRegion').replaceAll('fcRegion(','fcBrowse(0,').replaceAll(')"',','+base+')"')}
 <small>標準物件が対象です。競合入札中は即決賃料で契約します。入札・予約済みの駅は対象外です。</small>
 ${fcSites(r).map(a=>{
 const l=estate(a.id,false),q=listings(a.id,false)
 return `<button class="card" onclick="fcOffer(${base},${a.id})"><div class="between"><b>${a.name}駅</b>${lotSummary(l)}</div>${pair('家賃 ／ 競合',money(q.rent)+' ／ '+g.market[a.id].length+'校')}<small>通学 ${fmt(footfall(a.id,false))}人 ／ 週　開校費 ${money(q.cost+finishings[school(base).fit||0][1])}</small></button>`
 }).join('')||info('空いている標準物件がありません。')}`}
 ${btn('FC本部に戻る','franchises()','light')}`)
}
function fcOffer(base,id,key=applicants()[0]?.key,rate=20,plus=false){
 const p=fcPlan(base,id,key,rate,plus)
 if(!p)return modal('FCの契約条件',info('本社と黒字達成校、未契約の候補者が必要です。直営校の譲渡にはほかに直営校が1校以上あり、対象校の短期講座を終了している必要があります。')+fcLink())
 const {owner,b,x,capital,fee,transfer,sale,delta,need,support,before,block}=p
 const call=(k=key,r=rate,h=plus)=>[base,id,k,r,h].join(',')
 const profit=x.margin-fee,example=Math.min(x.cap,30),sampleRev=example*b.fee*1.04
 const net=sampleRev*rate/100-support,margin=sampleRev*(1-rate/100)-x.fixed-example*x.unit
 modal(areas[id].name+'校の'+(transfer?'FC化':'FC出店'),`<div class="board"><small>${areas[base].name}校モデル　／　${courses[b.course].name}</small><h2>${transfer?'在籍'+x.n+'人の移管':'加盟者が開校'}</h2>${pair('契約時の本部資金の増減',sign(sale-24))}${pair('全社月間利益の増減',sign(delta))}</div>
 <h3>加盟希望者</h3>
 <select class="pickSelect" aria-label="加盟希望者" onchange="fcOffer(${base},${id},+this.value,${rate},${plus})">${applicants().map(o=>`<option value="${o.key}" ${o.key===key?'selected':''}>${o.name} ／ ${o.type}　上限${o.cap}%</option>`).join('')}</select>
 ${facts(['指導力',owner.skill],['営業力',owner.sales],['自己資金',money(owner.fund)])}
 <div class="stack"><h3>ロイヤリティ　<small>月謝売上の${rate}%</small></h3>
 <div class="picks">${[10,15,20,25].map(v=>labBtn(v+'%','fcOffer('+call(key,v)+')',rate===v,v>owner.cap)).join('')}</div></div>
 <div class="stack"><h3>本部の支援</h3><div class="picks">${[false,true].map(v=>labBtn(v?'巡回 月12万':'標準 月4万','fcOffer('+call(key,rate,v)+')',v===plus)).join('')}</div>
 <small>巡回で指導品質＋10、疲労を毎週3軽減。初めの1校から共通費が月10万円かかります。</small></div>
 ${fcStrain(1)?info('契約後は本部の支援能力を超え、全加盟校の指導品質 −'+fcStrain(1)+'。'):''}
 <div class="card"><h3>本部の採算</h3>${transfer?pair('譲渡代金',money(sale))+pair('現在の直営利益 ／ 月',sign(before)):''}${pair('初期研修費',money(24))}${pair('契約直後のロイヤリティ ／ 月',money(fee))}${pair('増える本部費用 ／ 月',money(support))}${pair('契約後の全社月間利益',sign(totals().profit+delta))}</div>
 <div class="card"><h3>加盟者の採算</h3>${pair('月額家賃',money(b.rent))}${pair(transfer?'校舎の取得費':'開校費',money(transfer?sale:b.cost))}${pair('残る運転資金',money(capital),color(capital-60))}${pair('月間固定費（家賃込み）',money(x.fixed))}${pair('月間利益見込',sign(profit),color(profit))}${pair('損益分岐の目安',need+'人 ／ 定員'+x.cap+'人',need>x.cap?'neg':'')}${pair('初週の入塾見込',fmt(x.expected)+'人')}</div>
 ${info('<b>在籍'+example+'人なら</b>'+pair('本部の月間収支',sign(net))+pair('加盟者の月間利益',sign(margin))+'<small>各学年がほぼ同人数、現在の固定費で試算。本部側は今回増える費用を控除。</small>')}
 <small>${transfer?'生徒・月謝契約を引き継ぎます。加盟者は創業者か講師1人と交代します。譲渡後は直営に戻せません。':'加盟者が家賃、開校費、広告費、給与を負担します。'}契約は52週ごとに自動審査。契約後は料率の引き下げと支援の変更ができます。</small>
 ${btn(block||(transfer?'譲渡してFC化する':'契約して開校する'),'fcCommit('+call()+')','',!!block)}
 ${btn('校舎を選び直す','fcBrowse('+Number(transfer)+','+areas[id].region+','+base+')','light')}`)
}
function fcCommit(...args){
 if(!fcSign(...args))return franchises()
 sel=null;render();drawCity();fcDetail(args[1])
}
function fcDetail(id){
 const b=partner(id)
 if(!b)return franchises()
 const f=b.fc,x=stats(b),fee=fcIncome(b),net=fee-fcCost(b),profit=x.margin-fee
 modal(areas[id].name+' FC校',`<div class="board"><small>${f.owner.name} ／ ${courses[b.course].name} ／ 契約${f.age}週</small><h2>本部 月${sign(net)}</h2>${pair('ロイヤリティ '+f.rate+'%',money(fee))}${pair('支援費（共通費別）',money(fcCost(b)))}${pair('累計ロイヤリティ',money(f.fees))}</div>
 ${facts(['在籍',x.n+' / '+x.cap],['指導品質',round(x.quality)],['更新まで',52-f.age%52+'週'])}
 ${f.warn?info('撤退リスクが高まっています。運転資金と直近の損益を確認してください。'):''}
 <div class="card"><h3>加盟者の月次損益見込</h3>${pattern(method(b).name,'追加指導と習熟度','lessonDesk('+id+')')}${pair('月謝売上',money(x.rev))}${pair('家賃・人件費',money(b.rent+x.pay))}${pair('教材・運営費',money(x.n*x.unit+x.overhead))}${pair('広告費',money(b.ad))}${pair('ロイヤリティ',money(fee))}${pair('月間利益',sign(profit),color(profit))}</div>
 <div class="card"><h3>契約更新の審査</h3>${pair('残り運転資金',money(f.capital))}${pair('今の契約期間の利益',sign(f.term),color(f.term))}${pair('直近'+f.history.length+'週の利益',sign(sum(f.history)),color(sum(f.history)))}
 <small>資金が尽きると撤退。52週ごとの更新時に年間と直近13週の両方が赤字でも撤退し、評判が4下がります。指導品質も13週ごとに評判に影響します。</small></div>
 <h3>本部の経営支援</h3><small>巡回で指導品質＋10、疲労を毎週3軽減。料率は引き下げのみ。資金支援は返済不要です。</small>
 ${btn(f.plus?'標準支援に戻す（月4万円）':'巡回支援に切り替える（月12万円）','fcHelp('+id+',0)','light')}
 ${f.rate>10?btn('料率を'+(f.rate-5)+'%に下げる','fcCheck('+id+',1)','outline'):''}
 ${btn('運転資金を50万円支援','fcCheck('+id+',2)','outline',g.cash<50)}
 ${gradeTable([b])}${btn('加盟校一覧へ','franchises()')}${btn('周辺の競合を見る','rivals('+id+')','light')}`)
}
function fcCheck(id,a){
 const b=partner(id)
 modal(areas[id].name+' FC校への支援',info(a===1?'料率を'+(b.fc.rate-5)+'%に引き下げます。現在の月謝売上なら本部収入は月'+money(sum(b.bills)*.05)+'減ります。元には戻せません。':'加盟者へ50万円を支給します。本部の残り資金は'+money(g.cash-50)+'です。返済はありません。')+btn('支援を実行','fcHelp('+id+','+a+')')+btn('戻る','fcDetail('+id+')','light'))
}
function fcHelp(id,a){fcAid(id,a);render();fcDetail(id)}
