const gradeTitles=['高1','高2','高3'],themes=['#264c4d','#2c5084','#764133','#4c416e','#135a70','#973e4c']
const labBtn=(txt,act,active=false,dis=false)=>`<button class="pick ${active?'hot':''}" aria-pressed="${active}" onclick="${act}" ${dis?'disabled':''}>${txt}</button>`
function printCover(p,small=false){
 const c=themes[p.topic],mark=['文','Aa','?','論','Σ','α'][p.topic]
 return `<div class="coverArt ${small?'smallBook':''}" style="--book:${c}"><div><small>${gradeTitles[p.grade]}　${purpose(p)}　/　第${p.rev}版</small><h3>${p.name}</h3><span>${formats[p.format].name} ・ ${p.blocks}週間</span></div><i>${mark}</i></div>`
}
const reviewed=p=>growth().runs.filter(r=>r.pid===p.id&&r.done)
const channelTitle=i=>i===-1?'自然流入':media[i].name
const busySlot=()=>growth().catalog.find(p=>p.ready>g.week)
function showBook(id){
 const p=specBy(id),cfg=config(p),tested=reviewed(p),pilot=!tested.length&&growth().runs.find(r=>r.pid===id&&!r.done),stage=p.ready>g.week?'開発中':tested.length?'展開可能':pilot?'試験開講中':'試験開講待ち'
 const results=growth().runs.filter(r=>r.pid===id)
 const margin=sum(tested,r=>r.delta)-p.dev
 modal('講座の詳細',`${printCover(p)}
 <div class="between"><h3>${stage}</h3><span class="pill">${p.mods.length?p.mods.map(i=>extras[i][0]).join('・'):'標準教材'}</span></div>
 ${p.ready>g.week?`${info('完成まであと'+(p.ready-g.week)+'週。次の週へ進むと、開発が進みます。')}<div class="bar"><div style="width:${100*(g.week-p.start)/(p.ready-p.start)}%"></div></div>`:pilot?btn('試験開講の経過を見る','outcome('+pilot.id+')'):btn(tested.length?'募集・他校へ展開':'1校で試験開講','planCampaign('+id+')')}
 ${facts(['開発費',money(p.dev)],['標準定員',cfg.seats+'人'],['推奨受講料',money(cfg.fair)])}
 ${pair('開講ごとの講師費',money(cfg.fixed))}${pair('受講者1人の教材・指導費',money(cfg.unit))}
 ${tested.length?`<div class="board"><small>完了 ${tested.length}回の累計講座利益・開発費控除後</small><h2>${sign(margin)}</h2>${pair('累計受講',sum(tested,r=>r.buyers)+'人')}${p.role?'':pair('通常入塾',sum(tested,r=>r.joined)+'人')}</div>`:''}
 ${results.map(runRow).join('')}
 ${btn('この講座を改訂する','makeCourse('+id+')','light',!!busySlot()||p.ready>g.week)}${btn('商品一覧へ','shortStudio()','outline')}`)
}
function shortStudio(){
 const lab=growth(),busy=busySlot()
 modal('商品開発',`<div class="tabs"><button onclick="studio()">通常授業</button><button class="sel">短期講座</button></div><div class="between"><h3>短期講座</h3><small>${lab.catalog.length}商品</small></div>${busy?info('「'+busy.name+'」を開発中。あと'+(busy.ready-g.week)+'週です。'):btn('新しい講座を企画','makeCourse()')}
 ${!lab.catalog.length?`<p>最初の1校で試し、受講者の反応と採算を見てから展開しましょう。外部募集、在校生への追加販売、進級支援を選べます。</p><div class="bookGrid">${subjects.map((s,i)=>`<button onclick="makeCourse(0,${i})">${printCover(sample(i),true)}</button>`).join('')}</div>`:lab.catalog.map(p=>`<button class="bookRow" onclick="showBook(${p.id})">${printCover(p,true)}<span class="between"><b>${p.ready>g.week?'開発中':reviewed(p).length?'全校に展開可能':lab.runs.some(r=>r.pid===p.id)?'試験開講中':'試験開講へ'}</b><small>累計受講 ${sum(reviewed(p),r=>r.buyers)}人</small></span></button>`).join('')}
 ${pattern('マーケティング','募集・実績','marketing()')}${pattern('全校共通教材','教材の改訂','education()')}`)
}
function sample(topic=0){
 return {role:0,name:subjects[topic].sample,topic,grade:[2,1,0,2,0,2][topic],format:0,blocks:2,mods:[[0],[3],[1],[0],[3],[3]][topic],rev:1,parent:0}
}
let prototypeCourse,plan,targets=[]
function makeCourse(parent=0,topic=0){
 const base=specBy(parent)
 prototypeCourse=base?{...base,rev:base.rev+1,mods:[...base.mods],parent}:sample(topic)
 const p=prototypeCourse;p.role??=0
 modal(parent?'改訂版の企画':'新規講座の企画',`<div id="labCover">${printCover(p,true)}</div>
 <label class="stack"><b>講座名</b><input class="textField" id="courseTitle" maxlength="20" value="${p.name}" oninput="prototypeCourse.name=allowedName(this.value);refreshCourse()"></label>
 ${!parent?'<div id="topicPick"></div>':''}<div id="formPick"></div><div id="estimated"></div>
 ${!g.schools.length?btn('物件を選んで開校する','locations()','light'):''}${btn('商品一覧へ','shortStudio()','light')}`)
 refreshCourse()
}
function setSpec(key,i){
 let p=prototypeCourse
 if(key==='topic'){
  const named=p.name!==subjects[p.topic].sample,old=p.name
  p=prototypeCourse=sample(i);if(named)p.name=old
  $('#courseTitle').value=p.name
 }else if(key==='mods'){
  if(p.mods.includes(i))p.mods=p.mods.filter(j=>j!==i)
  else p.mods.push(i)
 }else p[key]=i
 if(p.role===2&&p.grade===2){if(key==='grade')p.role=1;else p.grade=1}
 refreshCourse()
}
function options(items,active,field,offset=0){
 return `<div class="picks">${items.map((t,i)=>labBtn(t,`setSpec('${field}',${i+offset})`,i+offset===active)).join('')}</div>`
}
function refreshCourse(){
 let p=prototypeCourse,k=config(p)
 $('#labCover').innerHTML=printCover(p,true)
 if($('#topicPick'))$('#topicPick').innerHTML=options(subjects.map(s=>s.name),p.topic,'topic')
 $('#formPick').innerHTML=`<div class="stack"><p>${subjects[p.topic].copy}</p><h3>対象学年と商品の目的</h3>${options(gradeTitles,p.grade,'grade')}${options(roleTitle,p.role,'role')}<small>${roleHint(p)} 進級支援は高1・高2が対象です。</small>${pair('対象の在校生',sum(g.schools,b=>b.kids[p.grade])+'人')}<h3>授業設計</h3>${options(formats.map(v=>v.name),p.format,'format')}${options(['1週間','2週間','3週間'],p.blocks,'blocks',1)}
 <h3>講座に追加する内容</h3><div class="modList">${extras.map(([name,cost,unit,,desc],i)=>labBtn(`<div class="between"><b>${p.mods.includes(i)?'✓ ':''}${name}</b><small>開発 ＋${money(cost)}　原価 ＋${fmt(unit*1e4)}円</small></div><small>${desc}</small>`,`setSpec('mods',${i})`,p.mods.includes(i))).join('')}</div></div>`
 let block=!p.name?'講座名を入力してください':!g.schools.length?'最初の校舎が必要です':busySlot()?'別の講座を開発中です':k.dev>g.cash?'資金が不足しています':''
 $('#estimated').innerHTML=`<div class="stack">${info(pair('開発費・期間',money(k.dev)+' ／ '+k.time+'週')+pair('標準定員・推奨受講料',k.seats+'人 ／ '+money(k.fair))+pair('開講ごとの講師費',money(k.fixed))+pair('受講者1人の原価',fmt(k.unit*1e4)+'円')+pair('完成時の需要',demandText(topical(p,g.week+k.time))))}${p.parent||managed(3)?'<small>開発費合計には改訂やCTOによる割引を反映済みです。</small>':''}${btn(block||money(k.dev)+'で開発を開始','startProduct()','',!!block)}</div>`
}
function startProduct(){
 const p=develop(prototypeCourse)
 if(!p)return
 closeD();render();toast('「'+p.name+'」の開発を開始。'+(p.ready-g.week)+'週後に完成します。')
}
function demandText(rate){return rate>=1.24?'旺盛':rate>=.94?'好調':rate>=.67?'標準':'低調'}
function runRow(r){
 const p=specBy(r.pid),state=r.done?'終了':g.week<r.start+r.weeks?'募集中':g.week<r.teach?'反響待ち':'授業中'
 return `<button class="card smallRun" onclick="outcome(${r.id})"><div class="between"><b>${nameOf(p)}</b><span class="pill">${state}${r.done?'':'・残り'+remaining(r)+'週'}</span></div><div class="between"><small>${areas[r.site].name}校　${gradeTitles[r.grade]}　${r.internal?purpose(p):r.channels.map(channelTitle).join('・')}</small><b>${r.internal?r.buyers+'人受講':r.joined+'人入塾'}</b></div></button>`
}
function adjustPlan(field,v){
 const p=specBy(plan.pid)
 if(field==='site'){
  if(targets.includes(v))targets=targets.filter(x=>x!==v)
  else if(!p||reviewed(p).length)targets.push(v)
  else targets=[v]
 }else plan[field]=v
 renderPlan()
}
function choiceRow(label,items,field,offset=0){
 return `<div class="stack"><h3>${label}</h3><div class="picks">${items.map((name,i)=>labBtn(name,`adjustPlan('${field}',${i+offset})`,plan[field]===i+offset)).join('')}</div></div>`
}
function publishPlan(){
 if(!launch(plan,targets))return
 closeD();render();toast(targets.length+'校で募集を開始。集客画面から経過を確認できます。')
}

function channelSummary(runs){
 const rows=[]
 for(const i of [...media.keys(),-1]){
  const a=runs.flatMap(r=>r.ledger.filter(l=>l.ch===i))
  if(!a.length)continue
  const n=sum(a,l=>l.joined),cost=sum(a,l=>l.spent),cnt=sum(a,l=>l.inquiries)
  const margin=sum(a,l=>l.sales+(l.first||0)-l.expense-l.spent)
  rows.push([channelTitle(i),fmt(cost),cnt,n,n?fmt(cost/n):'—',fmt(margin)])
 }
 return `<div class="stack"><h3>媒体別の成果</h3>${table(['媒体','費用','問合せ','入塾','単価','貢献額'],rows)}<small>金額は万円。単価は広告費 ÷ 入塾者数。貢献額は講座売上と入塾者の初月粗利見込から広告費・教材費・特典費を引いた額で、講師費と開発費を含みません。</small></div>`
}
function outcome(id){
 let r=runBy(id),p=specBy(r.pid),phase=r.done?'終了':g.week<r.start+r.weeks?'募集中':g.week<r.teach?'反響待ち':'授業中'
 if(r.internal)return insideOutcome(r,p)
 let text=''
 if(r.done){
  if(r.missed)text+='定員のために受け入れられなかった申込が'+r.missed+'件あります。'
  if(r.inquiries===0)text+='募集時期と学年を変えるか、対象に合う媒体で再募集してみましょう。'
  else if(r.visits/r.inquiries<.45)text+='問い合わせからの来校が弱く、体験授業や友人紹介を試す余地があります。'
  else if(r.buyers/Math.max(1,r.visits)<.35&&!r.missed)text+='相談からの申込が低調でした。価格や特典を見直せます。'
  if(p&&r.review&&r.review<65)text+='受講者の評価が低めです。講師の疲労と授業内容を見直しましょう。'
  if(p&&r.delta>0&&r.review>=75)text+='講座単体で黒字となり、評価も良好です。他校で試す候補です。'
 }
 const funnel=[['問い合わせ',r.inquiries],['相談・体験',r.visits],...(p?[['受講申込',r.buyers]]:[]),['通常入塾',r.joined]]
 modal(areas[r.site].name+'校の募集実績',`${p?printCover(p,true):'<h3>通常コース　'+gradeTitles[r.grade]+'</h3>'}
 <div class="between"><span class="pill">${phase}${r.done?'':'　残り'+remaining(r)+'週'}</span><small>${stamp(r.start)}開始</small></div>
 <div class="stack">${funnel.map(([label,n])=>`<div>${pair(label,n+'人')}<div class="bar"><div style="width:${100*n/Math.max(1,r.inquiries)}%"></div></div></div>`).join('')}</div>
 ${p?pair('受講者評価',r.done&&r.buyers?r.review+' / 100':'—'):''}
 ${text?info(text):''}
 <div class="card">${pair('広告費の消化',money(r.spent)+' / '+money(r.budget))}${pair('特典・教材・講師費',money(r.expense))}${p?pair('受講料収入',money(r.sales)):''}${r.done&&p?pair('講座利益（開発費を除く）',sign(r.delta),color(r.delta)):''}${pair('入塾者の初月粗利見込',money(r.first||0))}${r.done?pair('初月粗利を含めた採算',sign(r.delta+(r.first||0)),color(r.delta+(r.first||0))):''}<small>入塾者の初月粗利は通常月謝から教材費を引いた参考値。実際の月謝は在籍期間に応じて週ごとに収入へ計上します。</small></div>
 ${channelSummary([r])}
 ${table(['媒体','問合せ','相談',p?'受講':'申込','入塾'],r.ledger.map(l=>[channelTitle(l.ch),l.inquiries,l.visits,l.buyers,l.joined]))}
 <small>${messages[r.angle]} ／ ${offers[r.offer]} ／ 広告${r.weeks}週</small>
 ${r.done?btn(p?'再募集・他校に展開':'学年別の予算を設定','planCampaign('+r.pid+','+r.id+')'):''}
 ${p?btn('講座別の採算・改訂','showBook('+p.id+')','light'):''}
 ${btn('集客へ','marketing('+(r.done?2:1)+','+r.site+')','outline')}`)
}
function labNews(){
 return growth().notice.slice(0,5).map(n=>pattern(n.text,'確認',(n.kind==='run'?'outcome':'showBook')+'('+n.id+')')).join('')
}
function labMail(){
 let n=growth().newCount
 modal('事業部からの報告',`<p>今週、${n}件の進捗がありました。週報からも確認できます。</p>${growth().notice.slice(0,n).map(t=>btn(t.text,(t.kind==='run'?'outcome':'showBook')+'('+t.id+')','light')).join('')}${btn('街に戻る','closeD()')}`)
}

