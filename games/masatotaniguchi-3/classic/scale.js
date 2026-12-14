// Owner dashboard, branch replication and separate office lease.
function nextSite(b){
 const n=g.schools.length
 const gain=sum(g.schools,s=>count(s)*(materials(s,n)-materials(s,n+1)))
 const load=admin(n+1)-admin(n)
 const x=stats(b),per=b.fee-x.unit
 const need=Math.max(0,Math.ceil((x.fixed+load-gain)/per))
 const after=totals().profit-x.fixed-load+gain
 const cash=g.cash-b.cost-(b.team[0].founder?0:15)
 const burn=principal()+budgetDue()-after*portion()
 return {gain,load,need,after,cash,runway:burn>0?Math.floor(cash/burn):Infinity}
}
function stageTitle(){
 const n=g.schools.length
 return offices().issued?'上場企業':offices().office?'本社と直営校':hqReady()?'本社設立の準備完了':n>1?'多校舎経営':steady().length?'分校の開設準備':n?'創業教室の黒字化':'創業準備'
}
function growthPlan(){
 const c=offices(),n=g.schools.length,stable=steady(),f=totals(),ready=hqReady()
 const best=g.schools.slice().sort((a,b)=>stats(b).margin-stats(a).margin)[0]
 const action=!n?btn('創業する街で物件を探す','locations()'):!stable.length?btn(areas[best.id].name+'校の運営を見直す','manage('+best.id+')'):ready&&!c.office?btn('本社の契約条件を比較','lease()'):btn('黒字校をもとに分校を開く','replicate()')
 const stages=[['創業',n>0],['黒字化',stable.length>0],['分校',n>=2],['本社',!!c.office],['上場',!!c.issued]]
 const next=stages.findIndex(s=>!s[1])
 const goal=!n?'最初は創業者が講師と経営を兼任。地域の家賃と生徒の集まりやすさを比較しましょう。':!stable.length?'通常授業で4週連続の黒字を達成すると、その校舎をモデルに分校を出せます。':!ready?'直営3校のうち2校で4週連続黒字を達成すると、本社を借りられます。':!c.office?'本社の設立は任意です。事務を集約する効果と新たな家賃を比較しましょう。':!c.issued?'創業52週、直営3校以上、月間黒字で上場できます。':'直営校の拡大や他社の買収でシェアを伸ばしましょう。'
 modal('経営と成長',`<div class="board journey"><small>${brandName()}　／　創業${g.week+1}週目</small><h2>${stageTitle()}</h2><div class="track">${stages.map(([l,done],i)=>`<div class="${done?'passed':i===next?'now':''}"><i>${done?'✓':''}</i>${l}</div>`).join('')}</div></div>
 <p>${goal}</p>${action}${n?pattern('全校の運営','授業と利益','operations()'):''}
 ${fcLink()}
 ${n?`<div class="stack"><h3>直営校ごとの採算</h3>${g.schools.map(b=>{
 const x=stats(b),short=Math.max(0,x.breakEven-x.n)
 return `<button class="card" onclick="manage(${b.id})"><div class="between"><b>${areas[b.id].name}校</b><b class="${color(x.margin)}">月 ${sign(x.margin)}</b></div><small>在籍 ${x.n}人 ・ 損益分岐 ${x.breakEven}人 ・ ${short?'あと'+short+'人':x.margin===0?'収支均衡':'黒字'}</small><div class="trail">${[0,1,2,3].map(i=>'<i class="'+(b.proven||b.streak>i?'ok':'')+'"></i>').join('')}</div><small>${b.proven?'4週黒字達成済み ・ 姉妹校に紹介中':'連続黒字 '+(b.streak||0)+' / 4週'}</small></button>`
 }).join('')}<small>通常授業の売上から校舎の費用を引いて判定。短期講座と臨時収支は含みません。達成した校舎は授業の再設計・閉校まで紹介と分校のモデルに使えます。</small></div>
 ${stable.length&&ready&&!c.office?btn('黒字校をもとに分校を開く','replicate()','light'):''}
 <div class="card"><h3>多校舎化の効果</h3>${pair('教材の共同仕入れ',round(bulk()*100)+'% 引き') }${pair('教材費の削減額','月 '+money(sum(g.schools,b=>count(b)*courses[b.course].cost*bulk())))}${pair('事務の集約による削減額','月 '+money(savings()))}${pair('事務の外注費','月 '+money(admin()))}${c.office?pair('本社家賃','月 '+money(officeRent())):''}<small>削減額は月間利益に反映済み。教材の割引は2校で8%、4校で15%、6校で20%です。</small></div>`:''}
 ${!c.office&&!n?'':!c.office?pattern('本社の設立',ready?'契約可能':n+' / 3校 ・ 黒字達成 '+stable.length+' / 2校','lease()'):btn('本社を管理','headquarters()','light')}
 ${pattern('社名・ブランドカラー','変更','identity()')}${n?pattern('教材の改訂・合格実績','教材 Lv.'+g.level,'education()')+pattern('月次損益見込',sign(f.profit),'finance()')+pattern('合同説明会',c.autoEvents?'講師に委任中':'都度判断','offices().autoEvents=!offices().autoEvents;save();growthPlan()'):''}${pattern('経営目標','達成状況','menu()')}`)
}
function replicate(base=steady()[0]?.id,r=region){
 const b=school(base)
 if(!b?.proven)return growthPlan()
 const t=g.founder?founder:hiring().sort((a,b)=>b.skill+b.sales-a.skill-a.sales)[0]
 const rows=areas.filter(a=>a.region===r&&selectable(estate(a.id,b.big))&&!lotsOf(a.id).some(v=>v.big!==b.big&&(v.hold||v.bid))).map(a=>{
   const d=branchPlan(a.id,b,t),x=stats(d),z=nextSite(d)
   return {a,d,x,z}
 }).sort((a,b)=>a.z.need/Math.max(.01,a.x.expected)-b.z.need/Math.max(.01,b.x.expected))
 modal('分校の開校計画',`<h3>モデルにする校舎</h3><div class="picks">${steady().map(v=>labBtn(areas[v.id].name+'校','replicate('+v.id+','+r+')',v===b)).join('')}</div>
 ${info(pair(courses[b.course].name+'・'+(b.big?'大型':'標準'),finishings[b.fit||0][0])+pair('基準月謝 ／ 広告費',money(b.fee)+' ／ '+money(b.ad)))}
 <small>物件規模・内装・授業形式・月謝・広告配分を引き継ぎます。${t.name}さん1名で試算。採用候補や条件は契約前に変更できます。</small>
 <h3>開校エリア</h3>${tabs(regions.map(a=>a.name),r,'vRegion').replaceAll('vRegion(','replicate('+base+',')}
 <small>追加費用を賄う人数に対して、初週の入塾見込が多い順。競合入札中は即決賃料で試算。入札や予約は「物件」から行えます。</small>
 ${rows.map(({a,d,x,z})=>`<button class="card" onclick="copyBranch(${base},${a.id})"><div class="between"><b>${a.name}駅</b><span class="pill">必要 ${z.need}人</span></div><small>${statusLot(estate(a.id,d.big))}　月${money(d.rent)}</small>${pair('初期費用',money(g.cash-z.cash))}${pair('初週入塾見込',fmt(x.expected)+'人')}${pair('紹介による問合せ増','+'+fmt(200*x.network)+'%')}<small class="${z.cash<0||z.need>x.cap?'neg':''}">${z.cash<0?'開校資金が不足':z.need>x.cap?'現在の条件では定員超過':'開校後の現金 '+money(z.cash)}</small></button>`).join('')||'<p>この地域には空き物件がありません。</p>'}
 ${btn('成長計画に戻る','growthPlan()','light')}`)

}
function branchPlan(id,b,t){
 const d=previewSchool(id,b.big,b.course,b.fee,b.ad,t)
 d.methodId=b.methodId||0;d.service=sessionType(b);d.split=structuredClone(gradeMix(b));d.outlets=grades.map(i=>gradeChannel(b,i));d.fit=b.fit||0;d.cost+=finishings[d.fit][1];return d
}
function copyBranch(base,id){
 const b=school(base)
 if(!b?.proven||!selectable(estate(id,b.big)))return
 const t=g.founder?founder:hiring().sort((a,b)=>b.skill+b.sales-a.skill-a.sales)[0]
 selectArea(id);large=b.big;who=null;draft=branchPlan(id,b,t);detail();edit()
}
function lease(r=offices().base??areas[g.schools[0]?.id]?.region??region){
 const c=offices(),tier=c.office+1,n=g.schools.length
 if(tier>2)return headquarters()
 const fee=c.office?160:90,rent=officeRent(tier),diff=rent-officeRent(),gain=savings(n,tier)-savings(),net=gain-diff
 const cities=[...new Set(g.schools.map(b=>areas[b.id].region))]
 modal(c.office?'本社の増床':'本社の設立',`${!hqReady()?info('直営3校以上、うち2校で通常授業の4週連続黒字が必要です。現在は直営'+n+'校、黒字達成'+steady().length+'校です。'):''}
 <h3>${tier===1?'小規模オフィス':'独立フロア'}</h3>
 ${tier===1&&cities.length?`<div class="picks">${cities.map(i=>labBtn(regions[i].name,'lease('+i+')',i===r)).join('')}</div>`:''}
 ${pair('契約一時金',money(fee))}${pair('本社家賃','月 '+money(rent))}${pair('役員の定員',tier*2+'人')}
 <div class="board"><small>契約による月間利益の変化</small><h2>${sign(net)}</h2>${pair('事務費の削減',sign(gain))}${pair('家賃の増加',sign(-diff))}${pair('契約後の月間利益',sign(totals().profit+net))}${pair('一時金の回収目安',net>0?Math.ceil(fee/net)+'か月':'現状では回収不可')}</div>
 <p>本社家賃は契約後から校舎の家賃と別に発生します。各校の事務費を毎月${shared(tier)}万円削減し、${tier===1?5:12}校までの事務外注費を解消します。役員の採用と報酬は別料金です。</p>
 ${btn(!hqReady()?'設立条件が未達です':g.cash<fee?'契約資金が不足しています':money(fee)+'で契約する','confirmLease('+r+')','',!hqReady()||g.cash<fee)}${btn('戻る','headquarters()','light')}`)
}
function confirmLease(r){
 if(!rentHQ(r))return
 travel(r);render();headquarters()
}

