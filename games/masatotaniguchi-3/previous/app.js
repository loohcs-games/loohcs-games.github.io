const key='academy-board-01',pane=$('#pane'),dialog=$('#dialog')
function create(mode='manager'){const s=expand(start(mode));s.corp.autoEvents=true;s.corp.name='青葉アカデミー';s.saved=[];return s}
let g
try{g=JSON.parse(localStorage.getItem(key))}catch{}
if(!g?.corp)g=create()
cityNo=g.city??0
const fmt=n=>Number(n.toFixed(1)).toLocaleString('ja-JP'),cash=n=>fmt(n)+'万',sg=n=>(n>.049?'+':'')+cash(n),pct=n=>round(n*100)+'%',tone=n=>n<0?'neg':'pos',place=i=>areas[i].name,all=()=>[...g.schools,...partners()],totalKids=()=>sum(all(),count),openSites=()=>g.schools.filter(b=>!b.build)
const paths={
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17M15 5v17',
 estate:'M3 20V8l9-5 9 5v12H3z M8 20v-7h8v7M12 7v3M10.5 8.5h3',
 school:'M3 21V4h12v17H3 M15 10h6v11h-6M7 8h1m3 0h1M7 12h1m3 0h1M8 21v-5h2v5',
 lab:'M3 4q5-2 9 2 4-4 9-2v15q-5-2-9 2-4-4-9-2z M12 6v15',
 ad:'M3 10h4l13-6v16L7 14H3zM7 14l3 7H6l-2-7M7 10v4',
 bank:'M3 21h18M4 17v-6h3v6H4M11 17V3h3v14h-3M18 17V7h3v10h-3',
 firm:'M3 7h18v14H3z M8 7V3h8v4 M3 12l9 3 9-3 M12 14v3',more:'M3 6h18M3 12h18M3 18h18',next:'M7 4l10 8-10 8z',fast:'M3 5l8 7-8 7zM13 5l8 7-8 7z',
 city:'M12 22s8-8 8-13a8 8 0 10-16 0c0 5 8 13 8 13z M15 9a3 3 0 11-6 0 3 3 0 116 0',
 close:'M6 6l12 12M6 18L18 6',back:'M15 5l-7 7 7 7',plus:'M4 12h16M12 4v16',minus:'M4 12h16',target:'M20 12a8 8 0 11-16 0 8 8 0 1116 0M12 2v5m0 10v5M2 12h5m10 0h5',stack:'M2 8l10-5 10 5-10 5zM2 13l10 5 10-5M2 18l10 5 10-5',down:'M6 9l6 6 6-6',news:'M3 4h18v16H3zM7 8h4v4H7zM14 8h3m-3 4h3M7 16h10',star:'M12 2l3 6.5L22 10l-5 5 1 7-6-3-6 3 1-7-5-5 7-1.5z'}
const ico=(p,s=21)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" fill="${p==='next'||p==='fast'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[p]}"/></svg>`
const btn=(title,fn,klass='',off=false,aria='')=>`<button class="${klass}" onclick="${fn.replaceAll('"','&quot;')}" ${off?'disabled':''} ${aria?'aria-label="'+aria+'"':''}>${title}</button>`
const action=(t,f,off=false)=>btn(t,f,'action',off)
const iconBtn=(i,f,t)=>btn(ico(i),f,'icon',false,t)
const row=(t,v,c='')=>`<div class="line"><span>${t}</span><b class="${c}">${v}</b></div>`
const hint=t=>`<p>${t}</p>`
const tag=(t,c='')=>`<span class="tag ${c}">${t}</span>`
const link=(t,v,f,ic='')=>btn(`${ic?ico(ic,20):''}<span>${t}</span><b>${v}</b><i></i>`,f,'link')
const group=html=>`<div class="group">${html}</div>`
const kpi=(...a)=>`<div class="metrics">${a.map(([t,n,c])=>`<div><small>${t}</small><b class="${c||''}">${n}</b></div>`).join('')}</div>`
const tabs=(a,k,fn)=>`<div class="tabs">${a.map((n,i)=>btn(n,fn(i),i===k?'sel':'')).join('')}</div>`
const opt=(lab,id,list,k,change='')=>`<label class="field"><span>${lab}</span><select id="${id}" onchange="${change}">${list.map((t,i)=>`<option value="${i}" ${k===i?'selected':''}>${t}</option>`).join('')}</select></label>`
const slider=(name,id,n,lo,hi,step,fn,unit='万')=>`<label class="range">${row(name,'<output>'+fmt(n)+unit+'</output>')}<input type="range" aria-label="${name}" id="${id}" min="${lo}" max="${hi}" value="${n}" step="${step}" oninput="this.previousElementSibling.querySelector('output').value=fmt(+this.value)+'${unit}';${fn}"></label>`
const table=(head,rows)=>`<table><thead><tr>${head.map(n=>'<th>'+n+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table>`
const spark=(data,col='#1467dd')=>{
 if(data.length<2)return ''
 const min=Math.min(...data),max=Math.max(...data),p=data.map((n,i)=>i*320/(data.length-1)+','+(64-(n-min)/Math.max(.1,max-min)*58)).join(' ')
 return `<svg class="spark" viewBox="0 0 320 70" preserveAspectRatio="none"><polygon points="0,70 ${p} 320,70" fill="${col}14"/><polyline points="${p}" fill="none" stroke="${col}" stroke-width="2.3" stroke-linejoin="round"/></svg>`
}
let chain=[],currentPage=null,flash,timeout
function toast(t){clearTimeout(timeout);$('#toast').textContent=t;$('#toast').classList.add('show');timeout=setTimeout(()=>$('#toast').classList.remove('show'),2200)}
function save(){g.city=cityNo;try{localStorage.setItem(key,JSON.stringify(g))}catch{toast('保存できません。ブラウザの空き容量を確認してください')}}
function go(fn,...args){
 if(currentPage)chain.push({...currentPage,scroll:$('.content')?.scrollTop||0})
 currentPage={fn,args};fn(...args)
}
function root(fn,...args){chain=[];currentPage=null;go(fn,...args)}
function again(...args){currentPage.args=args;currentPage.fn(...args)}
function refresh(){if(currentPage)currentPage.fn(...currentPage.args)}
function prev(){
 if(!chain.length)return hidePanel()
 currentPage=chain.pop();refresh();$('.content').scrollTop=currentPage.scroll
}
function hidePanel(){chain=[];currentPage=null;pane.hidden=true;document.body.classList.remove('panel');nav()}
function sheet(title,html,foot='',section=''){
 pane.hidden=false;document.body.classList.add('panel')
 pane.innerHTML=`<div class="title">${chain.length?iconBtn('back','prev()','戻る'):''}<h2>${title}</h2>${iconBtn('close','hidePanel()','閉じる')}</div><div class="content">${html}</div>${foot?'<footer>'+foot+'</footer>':''}`
 nav(section)
}
function confirmIt(title,body,f,ok='実行する'){
 dialog.innerHTML=`<h2>${title}</h2>${body}<div class="pair">${btn('キャンセル','dialog.close()','ghost')}${action(ok,'dialog.close();'+f)}</div>`
 dialog.showModal()
}
function done(t,fn,...args){flash='';paint();if(fn)root(fn,...args);else hidePanel();if(t)toast(t)}
function update(){const top=$('.content').scrollTop;paint();refresh();$('.content').scrollTop=top}
function nav(active=''){
 const links=[['map','地図','hidePanel()'],['school','校舎','root(network)'],['lab','商品','root(products)'],['ad','集客','root(marketing)'],['bank','財務','root(accounts)'],['firm','会社','root(company)']]
 $('#nav').innerHTML=links.map(([i,n,f])=>btn(ico(i,23)+n,f,active===i||!active&&i==='map'?'sel':'')).join('')
}
function paint(){
 const d=fiscal(),started=g.schools.length>0
 $('#head').innerHTML=`${btn('<span class="logo"><i></i><i></i><i></i></span><div><b>'+brandName()+'</b><small>'+regions[cityNo].name+'　'+totalKids()+'人</small></div>','root(settings)','brand')}
 ${btn('<small>手元資金</small><b>'+cash(g.cash)+'</b>','root(accounts)','balance')}
 ${btn('<div><small>'+d.y+'年　第'+d.num+'週</small><b>'+d.m+'月 ・ '+(g.loss?'終了':'翌週')+'</b></div>'+ico('next',18),g.loss?'root(settings)':'tick(1)','time')}
 ${iconBtn('fast','root(speed)','まとめて進める')}`
 $('#controls').innerHTML=`<div class="chips">${btn(ico('city',18)+['東京','大阪','福岡'][cityNo]+ico('down',15),'root(cities)','chip') }${btn(ico('stack',18)+['物件','生徒数','競合','自社'][lens]+ico('down',15),'root(layers)','chip') }</div><div class="zoom">${iconBtn('plus','scaleBy(1.24)','拡大')}${iconBtn('minus','scaleBy(.81)','縮小')}${iconBtn('target','centerCity()','全域を表示')}</div>`
 const r=g.records.at(-1),alert=flash||g.events[0]?.[1],profit=totals().profit
 $('#ticker').innerHTML=!started?btn(ico('estate',24)+'<div><strong>最初の物件を探す</strong><small>地図の家賃をタップして開校費を試算</small></div><b>一覧</b>','root(properties)'):btn(ico('news',24)+`<div><strong>${g.loss?'資金ショート':g.cash<0?'資金不足　銀行で調達':r?'前週　入塾 '+r.joined+'人　退塾 '+r.left+'人':'開校準備中'}　<span class="${tone(profit)}">月 ${sg(profit)}</span></strong><small>${alert||'経営週報を開く'}</small></div><b>週報</b>`,g.cash<0?'root(bank)':'root(report)')
 pins();nav();save()
}
function pins(){
 $('#points').innerHTML=areas.filter(a=>a.region===cityNo).map(a=>{
  const id=a.id,b=networkSchool(id),[x,y]=point(id),l=estate(id,preferred(id)),open=lotsOf(id).filter(selectable),rivals=g.market[id].filter(v=>!offices().prices[v.id].owned),leader=rivals.slice().sort((x,y)=>y.n-x.n)[0]
  if(lens===3&&!b)return ''
  let status='',strong='',cl=''
  if(lens===2){cl='red';strong=leader?brands[leader.id]:'競合なし';status=rivals.length+'社'}
  else if(lens===1){strong=b?count(b)+' / '+(count(b)+sum(g.market[id],v=>v.n))+'人':sum(g.market[id],v=>v.n)+'人'}
  else if(b){
   cl=b.fc?'fc':'own';strong=b.build?'工事 '+b.build+'週':sg(b.fc?fcIncome(b)-fcCost(b):stats(b).margin)
   status=b.fc?'FC':count(b)+'名'
  }else if(l.bid||l.hold){strong=l.bid?'入札中':'確保済';cl='own'}
  else if(!open.length){strong='満室';cl='closed'}
  else{
   strong=fmt(Math.min(...open.map(p=>listings(id,p.big).rent)))+'万'+(open.length>1?'〜':'')
   if(l.offer){cl='bid';status='競合'}
  }
  return `<button class="pin ${cl}" data-x="${x}" data-y="${y}" onclick="locate(${id})"><span>${status?'<em>'+status+'</em>':''}${strong}</span><b>${place(id)}${g.saved.includes(id)?' ★':''}</b></button>`
 }).join('');renderMap()
}
function locate(id){
 focusPoint(id);const b=networkSchool(id)
 if(lens===2)return root(competitionPage,id)
 if(b)return root(b.fc?franchisePage:branch,id)
 root(property,id,availableLot(id))
}
function availableLot(id){
 const ls=lotsOf(id)
 return (ls.find(l=>l.bid||l.hold)||ls.filter(selectable).sort((a,b)=>listings(id,a.big).rent-listings(id,b.big).rent)[0]||ls[0]).big
}
function cities(){
 sheet('都市を移動',regions.map((r,i)=>group(link(r.name,(i===cityNo?'現在地　':'')+all().filter(b=>areas[b.id].region===i).length+'校','moveCity('+i+')','city')+row('地域需要指数',fmt(offices().index[i]))+row('給与水準',pct(r.cost))+row('募集中の物件',lotsIn(i).length+'件'))).join(''))
}
function moveCity(i){cityNo=i;lens=0;centerCity();done('')}
function layers(){sheet('地図の表示',group(['物件の月額賃料・自校の月益','在籍数（自社 / 地域全体）','生徒数首位の競合','自社校のみ'].map((t,i)=>link(t,i===lens?'選択中':'','lens='+i+';done(\'\')')).join(''))+hint('地図はドラッグで移動、ピンチで拡大できます。地名と位置関係はゲーム用の模式図です。')+link('物件を比較','一覧','go(properties)','estate'))}
function tick(n){
 if(!g.schools.length)return root(properties)
 if(g.loss)return root(settings)
 hidePanel();flash=''
 let t,start=g.week,prev=g.cash
 for(let j=0;j<n;j++){
  t=advance()
  const finished=g.schools.find(b=>b.weeks===0&&b.build===0)
  if(t||finished)break
 }
 const closing=g.records.slice(start)
 flash=g.landMail[0]?.text||(g.events[0]?.[0]>=start?g.events[0][1]:'今週の売上 '+cash(sum(closing,r=>r.rev))+'　現金増減 '+sg(g.cash-prev))
 paint()
 if(g.loss)return root(settings)
 if(g.cash<0)return root(bank)
 if(g.week%52===0||g.landMail.length||t==='designed'||t==='launch')return root(report)
 toast((g.week-start)+'週経過　入塾 '+sum(closing,r=>r.joined)+'名　現金 '+sg(g.cash-prev))
}
function speed(){sheet('時間を進める',hint('決算、工事・開発の完了、入札の重要通知、資金不足で自動停止します。')+[1,4,13,52].map(n=>action(n+'週進める','tick('+n+')',g.loss)).join('')+link('経営週報','詳細','go(report)'))}
function report(){
 const r=g.records.at(-1),a=g.reports[0]
 sheet('経営週報',(g.events[0]?.[0]>=g.week-1?group('<h3>今週の動き</h3>'+hint(g.events[0][1])):'')+(r?'<h3>'+stamp(r.week)+'</h3>'+kpi(['売上',cash(r.rev)],['損益',sg(r.profit),tone(r.profit)],['現金増減',sg(r.delta)])+group(row('新規入塾 ／ 退塾',r.joined+'人 ／ '+r.left+'人')+row('直営の在籍',r.n+'人')+row('前週の追加指導料',cash(r.lessonIncome||0))) :'')+
 (a?group('<h3>'+a.year+'年春の決算</h3>'+row('第一志望合格',a.pass+' / '+a.grads+'人')+row('更新辞退',a.churn+'人')+row('年間税引前利益',sg(a.profit))):'')+
 (g.climate?.until>g.week?hint(g.climate.title+'　'+gradeName(g.climate.grade)+'需要 '+pct(g.climate.effect)+' ・ 残り'+(g.climate.until-g.week)+'週'):'')+
 (g.landMail||[]).map(l=>link(l.text,'地図','jump('+l.id+')')).join('')+link('経営中の校舎',all().length+'校','go(network)','school')+link('授業・商品開発','確認','go(products,'+(growth().newCount?1:0)+')','lab')+link('予約・入札','物件一覧','go(properties)','estate')+
 '<h3>新着情報</h3>'+group(g.events.slice(g.events[0]?.[0]>=g.week-1?1:0,24).map(([w,t])=>`<article><small>${stamp(w)}</small>${t}</article>`).join('')||hint('まだ通知はありません。')))
}

const term=(l)=>l.bid||l.hold?statusLot(l):occupant(l)?'入居中':l.offer?brands[l.offer.i]+'・残り'+(l.offer.due-g.week)+'週':'空室'
function properties(sort=0,c=0,big=false){
 const list=areas.filter(a=>a.region===cityNo&&!networkSchool(a.id)).map(a=>{
 const l=estate(a.id,big),d=previewSchool(a.id,big,c,courses[c].fee,12,g.founder?founder:hiring()[0]),x=stats(d)
 return {l,d,x,a}
 }).filter(v=>available(v.l)&&(sort!==2||g.saved.includes(v.a.id))&&(sort!==3||v.l.bid||v.l.offer||v.l.hold))
 list.sort((u,v)=>sort===1?v.x.expected-u.x.expected:u.d.rent-v.d.rent)
 sheet(regions[cityNo].name+'の物件',tabs(['賃料順','入塾見込','保存済み','入札・確保'],sort,i=>'again('+[i,c,big]+')')+
 tabs(['標準','駅前大型'],+big,i=>'again('+[sort,c,!!i]+')')+tabs(courses.map(c=>c.name),c,i=>'again('+[sort,i,big]+')')+
 hint('同じ授業・講師、広告月12万で比較。損益分岐は通常授業で固定費を賄う人数。')+
 (list.map(({l,d,x,a})=>btn(`<div class="line"><b>${g.saved.includes(a.id)?'★ ':''}${a.name}　${tag(term(l),l.offer?'warn':'')}</b><strong>月 ${cash(d.rent)}</strong></div>${kpi(['開校費',cash(d.cost+(g.founder?0:15))],['損益分岐',x.breakEven+'人'],['初週入塾',fmt(x.expected)+'人'])}`,'showLot('+[a.id,big,c]+')','property')).join('')||hint('該当する物件がありません。ほかの条件で探せます。'))+link('都市を移動',regions[cityNo].name,'go(cities)','city'))
}
function showLot(id,big,c){focusPoint(id);go(property,id,big,c)}
let draft
function property(id,big=false,c=0){
 const a=areas[id],l=estate(id,big),d=previewSchool(id,big,c,courses[c].fee,12,g.founder?founder:hiring()[0]),tenant=occupant(l),offer=l.offer
 const status=tenant?'次回更新まで'+(tenant.until-g.week)+'週':term(l)
 const more=lotsOf(id).some(o=>o!==l&&(o.bid||o.hold))
 const info=tabs(lotsOf(id).map(v=>(v.big?'駅前大型':'標準')+(v.offer?' ・ 競合あり':occupant(v)?' ・ 入居中':'')),+big,i=>'again('+[id,!!i,c]+')')+
 group(`<div class="line">${tag(status,offer?'warn':'')}${btn(ico('star',18)+(g.saved.includes(id)?' 保存済み':' 保存'),'bookmark('+id+')','minor')}</div><div class="hero">月 ${cash(d.rent)}円 <small> 駅歩${d.walk}分</small></div>`+
 kpi(['物件定員',d.cap+'人'],['週間通学者',fmt(footfall(id,big))+'人'],['支出水準',a.income>=92?'高':a.income>=80?'中':'低']))+
 link('周辺の競合',g.market[id].length+'校','go(competitionPage,'+id+')','school')
 const watch=btn(l.watch?'通知を解除':'この物件の動きを通知','estate('+[id,big]+').watch=!estate('+[id,big]+').watch;update()','ghost')
 if(tenant||more||l.bid)return sheet(a.name+'駅',info+hint(tenant?brands[tenant.id]+'が営業中。次の契約更新で退去する可能性があります。':more?'別区画を確保・入札中です。':('希望賃料 '+cash(l.bid.rent)+'。落選時は保証金返却。'))+watch+link('物件を比較','一覧','go(properties)'))
 draft=d;d.fit=0
 const base=baseListing(id,big).rent
 sheet(a.name+'駅',info+(offer?group('<h3>競合と交渉中</h3>'+hint('表示賃料なら即決。入札では相手より高い賃料で落札。保証金は'+cash(base)+'、契約時に充当し落選時は返却。')+(g.schools.length?slider('希望月額','bid',base+1,base+1,d.rent-1,1,'')+btn('この賃料で入札','reserve('+[id,big,true]+')','ghost',g.cash<base):hint('創業時は即決契約のみ。'))):'')+
 '<h3>開校シミュレーション</h3>'+group(
 opt('通常授業','course',courses.map(c=>c.name),c,'changeCourse()')+
 opt('授業設計','method',venture().models.map(m=>m.name+(m.ready>g.week?'（開発中）':'')),0,'changeCourse()')+
 opt('内装','fit',finishings.map(a=>a[0]+' ＋'+cash(a[1])),0,'quote()')+
 (g.founder?row('担当講師','創業者 ・ 月給'+cash(24*regions[a.region].cost)):opt('責任者','teacher',hiring().map(t=>t.name+' 指導'+t.skill+' 営業'+t.sales),0,'quote()'))+
 slider('高2の基準月謝','fee',d.fee,2,10,.1,'quote()')+slider('月額広告費','ad',12,0,50,1,'quote()'))+
 '<div id="estimate"></div>'+(!l.hold&&g.schools.length?btn('4週間確保　予約金 '+cash(base),'reserve('+[id,big,false]+')','ghost',g.cash<base):'')+
 (offices().office&&steady().length&&!big&&!offer&&!l.hold?link('FC校を出店','加盟契約','go(fcContract,'+id+')'):'')+watch+link('他の駅と比較','物件一覧','go(properties)'),
 '<div id="sign"></div>')
 quote()
}
function bookmark(id){g.saved=g.saved.includes(id)?g.saved.filter(v=>v!==id):[...g.saved,id];save();pins();const el=$('.minor');el.innerHTML=ico('star',18)+(g.saved.includes(id)?' 保存済み':' 保存')}
function reserve(id,big,bid){
 if(holdPlot(estate(id,big),bid?+$('#bid').value:0,bid))done(bid?'入札しました':'4週間確保しました')
}
const val=id=>+$('#'+id).value
function changeCourse(){
 const c=courses[val('course')],p=venture().models[val('method')]
 $('#fee').value=round(c.fee*planMath(p).price*10)/10
 $('#fee').previousElementSibling.querySelector('output').value=cash(val('fee'));quote()
}
function quote(){
 const b=draft
 b.course=val('course');b.methodId=val('method');b.fit=val('fit');b.fee=val('fee');b.ad=val('ad')
 b.cost=listings(b.id,b.big).cost+finishings[b.fit][1]
 if(!g.founder)b.team=[hiring()[val('teacher')]]
 const x=stats(b),z=nextSite(b),expense=g.cash-z.cash,n=b.big?3:2
 const maxProfit=x.cap*(x.typical-x.unit)-x.fixed
 $('#estimate').innerHTML=group(row('開校費・採用費',cash(expense))+row('契約後の現金',cash(z.cash),tone(z.cash))+row('月間固定費',cash(x.fixed))+row('損益分岐 ／ 担当上限',x.breakEven+' ／ '+x.cap+'人',x.breakEven>x.cap?'neg':'')+row('開校初週の入塾見込',fmt(x.expected)+'人')+row('満員時の通常月益',sg(maxProfit),tone(maxProfit))+row('近隣の自社校による需要減',pct(overlap(b))))+
 hint('工事中の'+n+'週も家賃・人件費・広告費が発生。開校後の月謝目安は'+cash(x.target)+'。講師1人の担当は'+seats(b)+'人です。')
 $('#sign').innerHTML='<div class="bottomline"><span>損益分岐 <b class="'+(x.breakEven>x.cap?'neg':'')+'">'+x.breakEven+'人</b> ／ '+x.cap+'人</span><span>残金 <b>'+cash(z.cash)+'</b></span></div>'+action(z.cash<0?'資金が不足':method(b).ready>g.week?'開発中の設計です':cash(expense)+'で契約　'+n+'週後に開校','signSchool()',z.cash<0||method(b).ready>g.week||g.loss)
}
function signSchool(){quote();if(g.cash>=draft.cost+(draft.team[0].founder?0:15)&&openSchool(draft)){lens=0;done(place(draft.id)+'校の工事開始。右上で翌週へ')}else toast('契約できません')}
function competitionPage(id){
 let list=g.market[id].slice().sort((a,b)=>b.n-a.n)
 sheet(place(id)+'の競合',list.map(r=>group(link(brands[r.id],profiles[r.id][0],'go(stock,'+r.id+')')+row('在籍 '+r.n+'人','月謝 '+cash(r.fee))+hint(profiles[r.id][1]))).join('')+link('各社のシェア','市場','go(market)'))
}
function network(){
 const branches=all(),f=totals()
 sheet('校舎',kpi(['直営',g.schools.length+'校'],['FC',partners().length+'校'],['在籍',totalKids()+'人'])+
 (branches.length?branches.map(b=>{const x=stats(b),m=b.fc?fcIncome(b)-fcCost(b):x.margin
 return btn(`<div class="line"><b>${place(b.id)}校　${tag(b.build?'工事 '+b.build+'週':b.fc?'FC':courses[b.course].name)}</b><strong class="${tone(m)}">月 ${sg(m)}</strong></div>
 <div class="meter"><i style="width:${pct(x.n/x.cap)}"></i></div>${row(x.n+' / '+x.cap+'人',x.n<x.breakEven?'黒字まで約'+(x.breakEven-x.n)+'人':'品質 '+round(x.quality))}`,'go('+(b.fc?'franchisePage':'branch')+','+b.id+')','property')}).join(''):hint('物件を選ぶと、その場で開校費と必要な生徒数を試算できます。'))+
 (branches.length?hint('通常授業の月間見込み。FCは本部へのロイヤリティから個別支援費を引いた額です。'):'')+
 link('加盟契約とFC収支',partners().length+'校','go(fcHome)')+link('全校の講師',sum(g.schools,b=>b.team.length)+'人','go(staff)'),
 action('物件を比較して出店','go(properties)'),'school')
}
function schoolTabs(id,fn){return `<div class="scroll">${g.schools.map(b=>btn(place(b.id),'again('+b.id+')',b.id===id?'sel':'')).join('')}</div>`}
function branch(id){
 const b=school(id),x=stats(b),r=competition(b),f=april([b])
 const managedBy=managed(0)&&!b.manual
 sheet(place(id)+'校',group(row(method(b).name,b.build?'開校まで '+b.build+'週':r.peers.length?'地域 '+r.rank+'位':'競合なし')+kpi(['在籍',x.n+'人'],['月謝売上',cash(x.rev)],['通常月益',sg(x.margin),tone(x.margin)])+spark(b.history)+row('損益分岐 ／ 定員',x.breakEven+' ／ '+x.cap+'人')+row('指導品質 ／ 疲労',round(x.quality)+' ／ '+round(b.fatigue))+
 row('卒業・更新後の月謝増減',sg(f.future-f.total),tone(f.future-f.total)))+
 group(link('料金・サービス',cash(b.fee)+'/月','go(pricing,'+id+')','lab')+link('広告と学年構成',cash(b.ad)+'/月','go(marketing,'+id+')','ad')+link('講師・給与',b.team.length+'人','go(staff,'+id+')','school')+link('損益計算書','PL','go(accounts,'+id+')','bank'))+
 group(link('周辺の競合',r.peers.length+'校','go(competitionPage,'+id+')')+link('授業設計の変更','商品一覧','go(products)')+link('運営の委任',managedBy?'本社':b.manager?'校舎長':'自分','go(delegatePage,'+id+')')+
 (offices().office&&b.proven&&g.schools.length>1?link('FCに転換','契約条件','go(fcContract,'+id+','+id+')'):'')+
 link('地図で表示',regions[areas[id].region].name,'jump('+id+')'))+
 (b.proven?hint('4週黒字を達成。姉妹校への紹介とFCのモデルに利用できます。'):hint('通常授業の連続黒字 '+(b.streak||0)+' / 4週で姉妹校への紹介を開始。'))+
 btn('閉校する','shut('+id+')','minor neg',g.schools.length<2||!!activeAt(id).length||g.cash<b.rent),'','school')
}
function jump(id){hidePanel();cityNo=areas[id].region;lens=0;const [x,y]=point(id);cam.x=x;cam.y=y;paint()}
function shut(id){confirmIt('閉校の確認',hint(place(id)+'校の生徒は退塾し、講師は退職。原状回復費 '+cash(school(id).rent)+'、評判 −5。'),'shutNow('+id+')','閉校する')}
function shutNow(id){const b=school(id);if(b.team.some(t=>t.founder))g.founder=true;charge(b.rent,place(id)+'校を閉校','setup',id);g.schools=g.schools.filter(v=>v!==b);g.rep=Math.max(1,g.rep-5);done('閉校しました',network)}
function pricing(id){
 const b=school(id)
 sheet('料金・サービス',group('<h3>'+place(id)+'校</h3>'+slider('新規の基準月謝','tuition',b.fee,2,10,.1,'pricePreview('+id+')')+opt('追加指導','service',sessionNames,sessionType(b),'pricePreview('+id+')'))+'<div id="price"></div>'+hint('月謝変更は新規入塾と進級時から。追加指導は希望者に毎週販売。受講料と原価は実績PLに計上します。')+hint('保存すると、料金と追加指導は手動管理になります。'),action('料金を保存','pricePreview('+id+',true)'),'school')
 pricePreview(id)
}
function pricePreview(id,write=false){
 let b={...school(id),fee:val('tuition'),service:val('service')},x=stats(b),s=sessionPlan(b,x)
 $('#price').innerHTML=group(kpi(...grades.map(i=>[gradeName(i),cash(feeFor(b,i))]))+row('新規の月謝目安',cash(x.target))+row('今週の入塾見込',fmt(x.expected)+'人')+row('追加指導料 ／ 人',fmt(s.fee*10000)+'円')+row('追加指導の見込粗利 ／ 週',cash(s.expected*(s.fee-s.cost))))
 if(write){Object.assign(school(id),{fee:b.fee,service:b.service,manual:true,autoClass:false});done('料金を保存しました',branch,id)}
}
function delegatePage(id){
 const b=school(id)
 sheet('運営の委任',hint('校舎長は広告費・授業の重点・追加指導を調整。COOは月謝も調整します。')+opt('担当','boss',['自分','校舎長（月7万）',...(managed(0)?['本社COO']:[])],managed(0)&&!b.manual?2:+!!b.manager)+hint('「自分」「校舎長」を選んだ校舎は本社の採用・運営委任対象から外れます。'),action('適用','const k=val(\'boss\');Object.assign(school('+id+'),{manual:k!==2,manager:k===1,lockAds:false,autoClass:!!k,priority:0});done(\'変更しました\',branch,'+id+')'),'school')
}

function firstSchool(){return g.schools[0]?.id}
function firstMsg(title,section){sheet(title,hint('直営校の開設後に利用できます。'),action('物件を比較する','go(properties)'),section)}
function staff(id=firstSchool()){
 if(id==null)return firstMsg('講師と給与','school')
 const b=school(id),x=stats(b),a=areas[id]
 const detail=(t,employed)=>row(t.name,'月 '+cash(t.pay*regions[a.region].cost*(1+(b.benefits||0)*.08)))+hint('指導 '+t.skill+'　営業 '+t.sales+(employed&&t.founder?'　創業者':''))
 sheet('講師と給与',schoolTabs(id)+kpi(['在籍 / 定員',x.n+' / '+x.cap],['人件費',cash(x.pay)],['疲労',round(b.fatigue)])+
 '<h3>在籍講師</h3>'+b.team.map((t,i)=>group(detail(t,true)+link('配置を変更','異動・退職','go(transfer,'+id+','+i+')'))).join('')+
 group('<h3>待遇方針</h3>'+tabs(['標準','＋8%','＋16%'],b.benefits||0,k=>'school('+id+').benefits='+k+';update()')+hint('上乗せ8%ごとに品質＋2、週の疲労増を1.65軽減。変更は即時適用。'))+
 '<h3>採用候補　'+(4-g.week%4)+'週後に更新</h3>'+hiring().map((t,i)=>group(detail(t,false)+btn('採用する　紹介料15万','hire('+id+','+i+')','ghost',b.team.length>=6||g.cash<15))).join(''),'','school')
}
function hire(id,i){
 let b=school(id),t=hiring()[i],v=stats({...b,team:[...b.team,t]})
 confirmIt(t.name+'を採用',row('採用後の担当上限',v.cap+'人')+row('採用後の通常月益',sg(v.margin))+hint('採用時に紹介料15万を支払います。'),'joinTeam('+id+','+i+')','採用する')
}
function joinTeam(id,i){const t=hiring()[i];school(id).team.push(t);accept(school(id),t);charge(15,t.name+'を採用','hr',id);done('採用しました',staff,id)}
function transfer(id,i){
 const b=school(id),t=b.team[i],ok=b.team.length>1&&count(b)<=(b.team.length-1)*seats(b)
 sheet(t.name,ok?group(g.schools.filter(v=>v!==b&&v.team.length<6).map(v=>link(place(v.id)+'に異動','無料','reassign('+[id,i,v.id]+')')).join('')):hint('残る講師の受け持ち上限が在籍人数を下回るため、先に増員してください。'),btn('退職手当 '+cash(t.pay)+'で契約終了','reassign('+[id,i,-1]+')','ghost neg',!ok||t.founder||g.cash<t.pay),'school')
}
function reassign(id,i,to){
 const t=school(id).team.splice(i,1)[0]
 if(to===-1)charge(t.pay,t.name+'退職','hr',id);else school(to).team.push(t)
 done('配置を更新しました',staff,id)
}
function marketing(id=firstSchool()){
 if(id==null)return firstMsg('集客','ad')
 const b=school(id),f=april([b]),history=(b.adHistory||[]).slice(-13)
 sheet('集客',schoolTabs(id)+kpi(['月謝売上',cash(f.total)],['高3依存度',pct(f.now[2]/(f.total||1))],['進級後予測',cash(f.future)])+
 '<div id="reach"></div>'+grades.map(i=>group(slider(gradeName(i)+'　'+b.kids[i]+'名 ・ 月謝'+fmt(feeFor(b,i))+'万','ad'+i,gradeAd(b,i),0,45,.1,'reach('+id+')')+opt('媒体','media'+i,media.map(m=>m.name),gradeChannel(b,i),'reach('+id+')')+'<small id="target'+i+'"></small>')).join('')+
 hint('広告はこの月額だけ。短期講座に割り振った分は通常募集から差し引きます。手動保存で広告予算の委任が解除されます。')+
 '<h3>直近13週の通常募集</h3>'+table(['学年','広告費','広告経由入塾','獲得単価'],grades.map(i=>{let a=history.map(z=>z.data[i]),cost=sum(a,t=>t.spend),n=sum(a,t=>t.admit);return [gradeName(i),cash(cost),n+'人',n?cash(cost/n):'—']}))+
 hint('進級後予測は現生徒の高3卒業と継続確率を加味した月謝総額です。'),action('広告設定を保存','reach('+id+',true)'),'ad')
 reach(id)
}
function reach(id,write=false){
 const b=structuredClone(school(id))
 splitAd(b,grades.map(i=>val('ad'+i)));b.outlets=grades.map(i=>val('media'+i))
 const x=stats(b)
 $('#reach').innerHTML=group(row('広告の月額合計',cash(b.ad))+row(b.build?'開校時の問い合わせ見込':'今週の問い合わせ見込',fmt(x.leads)+'件')+row('通常月益見込',sg(x.margin),tone(x.margin)))
 grades.forEach(i=>$('#target'+i).textContent=media[b.outlets[i]].desc+' ・ 週 '+fmt(x.funnel[i].leads)+'件見込'+(shares(b,i)?' ・ 短期講座に'+pct(shares(b,i)):'' ))
 if(write){Object.assign(school(id),{ad:b.ad,split:b.split,outlets:b.outlets,lockAds:true});done('広告予算を保存しました')}
}
function products(tab=0){
 const m=venture().models,lab=growth(),busy=m.find(p=>p.ready>g.week),run=lab.catalog.find(p=>p.ready>g.week)
 const pending=tab?run:busy
 sheet('商品開発',tabs(['通常授業','短期講座','開講実績'],tab,k=>'again('+k+')')+
 (tab===0?hint('通常授業は月謝制。指導内容を開発して直営・FCで共有します。')+m.map((p,i)=>btn(`<div class="line"><b>${p.name}</b>${tag(p.ready>g.week?'開発中':all().filter(b=>method(b)===p).length+'校')}</div><div class="mix">${p.mix.map((v,i)=>'<i style="width:'+v*20+'%;background:'+['#316fe3','#11a68d','#ef9c48'][i]+'"></i>').join('')}</div><small>${mixName(p)}　${p.grade<0?'全学年':gradeName(p.grade)+'重点'}</small>${row('合格 ／ 卒業',(p.passed||0)+' / '+(p.grads||0)+'人')}`,'go(planPage,'+i+')','property')).join(''):
 tab===1?hint('外部募集で入塾につなげるか、在校生向けに販売。1校の試験開講後に全校展開できます。')+lab.catalog.map(p=>group(link(p.name,p.ready>g.week?'あと'+(p.ready-g.week)+'週':'開講設定','go(sell,'+p.id+')','lab')+row(gradeName(p.grade)+' ・ '+subjects[p.topic].name,formats[p.format].name))).join(''):
 lab.runs.map(r=>group(row(nameOf(specBy(r.pid)),place(r.site))+row(r.done?'講座利益':'終了まで',r.done?sg(r.delta):remaining(r)+'週')+row('受講 ／ 入塾',r.buyers+' ／ '+r.joined+'人')+row('売上 ／ 費用',cash(r.sales)+' ／ '+cash(r.expense+r.spent)))).join('')||hint('短期講座の募集開始後、実績が表示されます。')),
 tab===2?'':action(pending?'開発完了まで '+(pending.ready-g.week)+'週':g.schools.length?tab?'短期講座を企画':'通常授業を設計':'開校して開発を始める',!g.schools.length?'go(properties)':tab?'go(courseBuilder)':'go(designer)',!!pending),'lab')
}
const mixName=p=>'対面 '+p.mix[0]+'　個別 '+p.mix[1]+'　映像 '+p.mix[2]
function planPage(i){
 const p=venture().models[i]
 sheet(p.name,hint(mixName(p)+' ／ '+(p.tools.map(k=>toolKit[k]).join('・')||'基本教材'))+hint('1校あたり12万で導入。既存の月謝を維持し、黒字実績は再集計します。')+
 all().map(b=>{
 const before=stats(b),after=stats({...b,methodId:i})
 return group('<h3>'+place(b.id)+(b.fc?' FC':'')+'校</h3>'+table(['','現在','導入後'],[['担当上限',before.cap,after.cap],['指導品質',round(before.quality),round(after.quality)],['月謝目安',cash(before.target),cash(after.target)],['通常月益',sg(before.margin),sg(after.margin)]])+btn(method(b)===p?'導入済み':after.cap<after.n?'定員不足':'この校舎に導入','rollout(networkSchool('+b.id+'),'+i+');update()','ghost',p.ready>g.week||after.cap<after.n||method(b)===p||g.cash<12))
 }).join(''),'','lab')
}
const titleInput='<input type="text" id="product" placeholder="商品名を入力" maxlength="18">'
function designer(){
 sheet('通常授業を設計',titleInput+opt('重点学年','grade',['均等','高1','高2','高3'],0,'modelPreview()')+
 group(slider('個別指導','one',1,0,5,1,'modelPreview(1)','コマ')+slider('映像演習','video',1,0,5,1,'modelPreview(2)','コマ')+hint('週5コマの残りは対面授業です。個別は単価と講師への依存度、映像は定員と固定費が増えます。'))+
 checks(toolKit.map((t,i)=>t+' ・ '+['講師の力量差を緩和','指導品質を向上','担当上限を拡大'][i]),'modelPreview()')+'<div id="effect"></div>','<div id="launch"></div>','lab')
 modelPreview()
}
const checks=(a,f)=>group(a.map((s,i)=>`<label class="check"><input type="checkbox" class="extra" value="${i}" onchange="${f}">${s}</label>`).join(''))
const mods=()=>[...pane.querySelectorAll('.extra:checked')].map(n=>+n.value)
function modelPreview(ch=0,write=false){
 if(val('one')+val('video')>5){
 const t=$(ch===1?'#video':'#one');t.value=5-val(ch===1?'one':'video');t.previousElementSibling.querySelector('output').value=t.value+'コマ'
 }
 const h=val('one'),v=val('video'),p={name:allowedName($('#product').value)||'授業プラン '+(venture().models.length+1),mix:[5-h-v,h,v],grade:val('grade')-1,tools:mods()},q=designQuote(p),z=planMath(p)
 $('#effect').innerHTML=group(row('配分',mixName(p))+row('月謝の倍率',pct(z.price))+row('担当上限の倍率',pct(z.capacity))+row('固定費の増加',cash(z.fixed)+'/月'))
 $('#launch').innerHTML=action('開発　'+q.time+'週間 ・ '+cash(q.cost),'modelPreview(0,true)',g.cash<q.cost)
 if(write&&research(p))done('開発を開始しました',products)
}
function courseBuilder(){
 sheet('短期講座を企画',titleInput+group(opt('分野','topic',subjects.map(p=>p.name),0,'specPreview()')+opt('対象','age',grades.map(gradeName),2,'specPreview()')+opt('目的','purpose',['外部募集','在校生販売','進級継続'],0,'specPreview()')+opt('形式','format',formats.map(f=>f.name),0,'specPreview()')+slider('授業期間','weeks',2,1,5,1,'specPreview()','週'))+checks(extras.map(v=>v[0]+' ＋'+v[1]+'万'),'specPreview()')+'<div id="effect"></div>','<div id="launch"></div>','lab')
 specPreview()
}
function specPreview(write=false){
 const topic=val('topic'),p={topic,name:allowedName($('#product').value)||subjects[topic].sample,grade:val('age'),role:val('purpose'),blocks:val('weeks'),mods:mods(),format:val('format'),rev:1},q=config(p)
 $('#effect').innerHTML=(p.role===2&&p.grade===2?hint('高3は卒業のため、進級継続の対象にはできません。'):'')+hint(subjects[topic].copy)+group(row('基準受講料',cash(q.fair))+row('定員',q.seats+'人')+row('開講原価',cash(q.fixed)+' ＋ '+cash(q.unit)+'/人'))
 $('#launch').innerHTML=action('開発　'+q.time+'週間 ・ '+cash(q.dev),'specPreview(true)',g.cash<q.dev||p.role===2&&p.grade===2)
 if(write&&develop(p))done('開発を開始しました',products,1)
}
function sell(id){
 const p=specBy(id),q=config(p)
 if(p.ready>g.week)return sheet(p.name,hint('あと'+(p.ready-g.week)+'週で開発が完了します。'))
 sheet('開講設定',group('<h3>'+p.name+'</h3>'+row(gradeName(p.grade),p.role?'在校生向け':'外部募集')+slider('受講料','unit',round(q.fair*10)/10,.5,30,.1,'sellPreview('+id+')')+(!p.role?slider('募集期間','span',3,1,8,1,'sellPreview('+id+')','週')+slider('対象学年の広告配分','share',50,0,100,5,'sellPreview('+id+')','%')+opt('募集方法','offer',offers,0,'sellPreview('+id+')'):''))+'<div id="list"></div>','<div id="launch"></div>','lab')
 sellPreview(id)
}
function sellPreview(id,write=false){
 const p=specBy(id),plan={pid:id,unified:true,weeks:p.role?1:val('span'),price:val('unit'),share:p.role?0:val('share')/100,offer:p.role?0:val('offer'),angle:1,budget:0,channels:[0]}
 const valid=g.schools.filter(b=>eligible(plan,b)),pilot=growth().runs.some(r=>r.pid===id&&r.done)
 if(write){const ids=mods();if(launch(plan,ids))done('募集を開始しました',products,2);else toast('試験開講は1校のみです');return}
 $('#list').innerHTML=valid.length?'<h3>開講校 '+(pilot?'（複数選択可）':'（初回は1校）')+'</h3>'+group(valid.map((b,i)=>`<label class="check"><input type="${pilot?'checkbox':'radio'}" class="extra" name="launchSite" value="${b.id}" ${i===0?'checked':''}>${place(b.id)}校　広告 約${cash(makeRun(plan,b.id).budget)}</label>`).join('')):hint('開講できる校舎がありません。工事・同学年の募集・対象生徒・年度末までの期間を確認してください。')
 $('#launch').innerHTML=action('開講を決定','sellPreview('+id+',true)',!valid.length)
}

const lineItems=[['fee0','高1 月謝'],['fee1','高2 月謝'],['fee2','高3 月謝'],['course','新規向け講座'],['option','在校生向け講座'],['lessons','追加指導料'],['royalty','FCロイヤリティ'],['discount','初月割引（控除）'],['sales','売上高',1],['books','教材費'],['tutorCost','追加指導原価'],['direct','講座原価・体験費'],['gross','売上総利益',1],['salary','校舎人件費'],['rent','校舎家賃'],['ad','広告宣伝費'],['ops','校舎運営費'],['hr','採用・人事費'],['dev','商品・教材開発費'],['office','本社家賃'],['executive','役員報酬'],['central','事務・教材維持費'],['other','その他の運営費'],['fcSupport','FC運営・支援費'],['op','営業利益',1],['fcSale','直営校の譲渡収入'],['subs','子会社損益'],['interest','支払利息'],['setup','開閉校・設立費等'],['profit','税引前損益',1]]

const monthText=m=>(2026+Math.floor((m+3)/12))+'年'+((m+3)%12+1)+'月'
function accounts(id=-1,mode=0,m=-1){
 const db=billMonths(),c=offices(),last=period(),cur=m<0?last:m,ms=Array.from({length:last+1},(_,i)=>last-i)
 const d=rollup([cur],id),q=rollup([cur-1],id),y=rollup(ms.filter(v=>v<=cur&&Math.floor(v/12)===Math.floor(cur/12)),id)
 const dep=sum(g.plots,l=>l.hold?.paid||l.bid?.paid||0),asset=g.cash+dep+quoted()
 let body=tabs(['損益 PL','資産 BS','資金繰り'],mode,i=>'again('+[id,i,m]+')')
 if(mode===0)body+=group(opt('集計対象','scope',['全社',...g.schools.map(b=>place(b.id)+'校')],1+g.schools.findIndex(b=>b.id===id),'again([-1,...g.schools.map(b=>b.id)][+this.value],0,'+m+')')+opt('会計月','month',ms.map(monthText),last-cur,'again('+id+',0,'+last+'-this.value)'))+
 kpi(['売上',cash(d.sales)],['営業利益',sg(d.op),tone(d.op)],['税引前',sg(d.profit),tone(d.profit)])+
 hint('単位は万円。'+(db[cur]?.weeks||0)+'週分と当月の臨時費用を計上。年度は4月始まり。'+(id>=0?'本社共通費は全社に計上。':''))+
 table(['費目','当月','前月','年度累計'],lineItems.filter(([k,n,h])=>h||d[k]||q[k]||y[k]||['salary','rent','ad'].includes(k)).map(([k,n,h])=>[n,...[d,q,y].map(o=>fmt(o[k]||0))].map(x=>h?'<strong>'+x+'</strong>':x)))
 else if(mode===1)body+=group(row('現預金',cash(g.cash))+row('契約保証金・予約金',cash(dep))+row('保有株式の評価額',cash(quoted()))+row('資産合計',cash(asset))+row('借入金',cash(g.debt))+row('純資産',cash(asset-g.debt),tone(asset-g.debt)))+hint('全社の簡易貸借対照表。開校費は契約時に全額費用処理。保有株式は子会社を含め時価評価。')
 else body+=group(row('直近の週末残高',cash(c.last))+row('今週の取引',sg(g.cash-c.last))+row('現在の残高',cash(g.cash))+spark([...c.flows.slice(-26).map(f=>f.cash),g.cash]))+hint('全社・万円。その他は借入、設備投資、週中の支払いなど。')+table(['週','利益','返済','その他','残高'],c.flows.slice().reverse().map(f=>[(f.week+1)+'週',fmt(f.profit),fmt(-f.repay),fmt(f.extra),fmt(f.cash)]))
 sheet('財務',body,group(link('銀行・借入',cash(g.debt),'go(bank)')+link('株式市場・上場','取引','go(market)')),'bank')
}
function bank(){
 const cap=credit()-g.debt
 sheet('銀行',kpi(['手元資金',cash(g.cash)],['借入残高',cash(g.debt)],['融資枠',cash(credit())])+group(row('利息 ／ 月',cash(totals().interest))+row('元金返済 ／ 週',cash(principal())))+hint('直近13週の現金増減がプラスなら直営校数に応じて枠が広がります。')+
 [50,100,200].map(n=>action(cash(n)+'借りる','borrow('+n+')',cap<n)).join('')+
 (g.debt?btn(cash(Math.min(100,g.debt))+'繰上返済','borrow(-Math.min(100,g.debt))','ghost',g.cash<Math.min(100,g.debt)):'')+
 (g.cash<0&&g.crisis&&!venture().rescue?action('緊急融資 200万　保証料24万','bridge();update()'):'')+link('資金繰り','週次','go(accounts,-1,2)'),'','bank')
}
function borrow(n){g.debt+=n;charge(-n,n>0?'借入':'繰上返済',null);update()}
function company(){
 const c=offices()
 sheet(brandName(),kpi(['企業価値',cash(value())],['評判',fmt(g.rep)],['月間見込',sg(totals().profit),tone(totals().profit)])+
 group(link('本社と役員',c.office?regions[c.base].name:'未設立','go(hq)','firm')+link('フランチャイズ',partners().length+'校','go(fcHome)','school')+link('市場シェア・買収',c.issued?'上場済':'未上場','go(market)','bank'))+
 group(link('経営目標',Object.keys(venture().awards).length+' / 4','go(goals)','star')+link('経営週報','履歴','go(report)','news')+link('物件を探す',regions[cityNo].name,'go(properties)','estate')+link('社名・ゲーム設定','','go(settings)','more')),'','firm')
}
function hq(){
 const c=offices(),fee=c.office?160:90,n=sum(c.exec),full=n>=c.office*2,tier=Math.min(2,c.office+1),delta=savings(g.schools.length,tier)-savings(g.schools.length,c.office)-officeRent(tier)+officeRent()
 sheet('本社と役員',group(row(c.office?regions[c.base].name+'本社':'本社未設立','家賃 '+cash(officeRent())+'/月')+row('直営校 ／ 黒字実績',g.schools.length+'校 ／ '+steady().length+'校')+row('役員',n+' / '+c.office*2+'名'))+
 (hqReady()?c.office===2?'':group(hint('契約費 '+cash(fee)+'、家賃 月'+cash(officeRent(tier))+'。役員枠は'+tier*2+'名。')+row('管理費削減と賃料による月益増減',sg(delta),tone(delta))+regions.map((r,i)=>g.schools.some(b=>areas[b.id].region===i)||c.base===i?action(r.name+'に'+(c.office?'増床':'本社を設立'),'rentHQ('+i+');update()',g.cash<fee):'').join('')):hint('直営3校のうち2校で通常授業の4週連続黒字を達成すると、本社を借りられます。'))+
 (managed(0)?opt('出店後の方針','style',['利益優先','標準','集客優先'],c.style,'offices().style=+this.value;save()'):'')+
 departments.map(([d,title,name,pay,cost,t],i)=>group(row(d,title+'　'+name)+hint(t)+row('月額報酬',cash(pay))+btn(managed(i)?'退任':'就任費 '+cash(cost)+'で採用','director('+i+')','ghost',!managed(i)&&(full||g.cash<cost)))).join(''),'','firm')
}
function director(i){if(!managed(i))charge(departments[i][4],departments[i][1]+'就任','hr');offices().exec[i]=1-offices().exec[i];update()}
function market(){
 const c=offices(),n=sum(c.prices,p=>p.n)+totalKids(),our=totalKids()+sum(c.prices,p=>p.owned?p.n:0)
 const list=c.prices.map((p,i)=>({...p,i})).sort((a,b)=>b.n-a.n)
 sheet('株式市場',group(row('自社グループの在籍シェア',pct(our/n))+row('企業価値',cash(value()))+row('創業者持分',100-c.issued+'%')+(c.issued?tag('上場済'):hint('創業52週、直営3校以上、本社あり、月間見込が黒字で上場可能。')+action('25%を新株発行　＋'+cash(round(value()/3*.94)),'raiseCash();update()',!c.office||g.schools.length<3||totals().profit<=0||g.week<52)))+
 '<h3>競合企業　シェア ／ 保有比率</h3>'+group(list.map(p=>link(p.name,pct(p.n/n)+' ／ '+(p.owned?'子会社':p.stake+'%'),'go(stock,'+p.i+')')).join('')),'','bank')
}
function stock(i){
 const p=offices().prices[i],cost=bidCost(p)
 sheet(p.name,kpi(['校舎',p.sites+'校'],['在籍',p.n+'人'],['月益',sg(p.profit)])+group(row('株式1%の価格',cash(p.quote))+spark(p.history)+row('当社持分',p.stake+'%')+hint(profiles[i][1]))+(p.owned?hint('完全子会社。子会社損益は全社PLで確認できます。'):hint('売買手数料1.5%。本社を設立して30%以上取得すると、残りの株式を買い取れます。')+[1,10].map(n=>'<div class="pair">'+btn(n+'% 売却','trade('+[i,-n]+');update()','ghost',p.stake<n)+action(n+'% 購入','trade('+[i,n]+');update()',p.stake+n>49||g.cash<p.quote*n*1.015)+'</div>').join('')+action(cash(cost)+'で買収','takeOver('+i+');update()',!offices().office||p.stake<30||g.cash<cost)),'','bank')
}


function fcHome(){
 const x=fcSummary(),sites=fcSites(cityNo)
 sheet('フランチャイズ',kpi(['ロイヤリティ',cash(x.royalty)],['支援費',cash(x.support)],['月益',sg(x.net),tone(x.net)])+
 group(row('支援中 ／ 支援上限',partners().length+' ／ '+fcCapacity()+'校')+partners().map(b=>link(place(b.id)+'校',b.fc.owner.name,'go(franchisePage,'+b.id+')')).join(''))+
 (!offices().office?link('本社設立が必要です','条件','go(hq)'):!steady().length?hint('4週黒字のモデル校が必要です。'):!applicants().length?hint('加盟希望者は'+(8-g.week%8)+'週後に更新します。'):'<h3>新規出店　'+regions[cityNo].name+'</h3>'+group(sites.map(a=>link(a.name,'家賃 '+cash(listings(a.id,false).rent),'go(fcContract,'+a.id+')')).join('')||hint('空き物件はありません。'))) +hint('既存校を移管する場合は校舎から「FCに転換」を選びます。加盟者が家賃・人件費・広告費を負担します。'),'','firm')
}
function franchisePage(id){
 const b=partner(id),f=b.fc
 sheet(place(id)+' FC校',group(row(f.owner.name,count(b)+'人')+row('加盟店の運転資金',cash(f.capital))+row('加盟店の月益見込',sg(stats(b).margin-fcIncome(b)))+row('ロイヤリティ '+f.rate+'%',cash(fcIncome(b)))+row('本部支援費',cash(fcCost(b))))+
 btn(f.plus?'通常支援に戻す':'支援を強化　月12万','fcAid('+id+',0);update()','ghost')+btn('料率を5ポイント下げる','fcAid('+id+',1);update()','ghost',f.rate<=10)+btn('運転資金50万を支援','fcAid('+id+',2);update()','ghost',g.cash<50)+link('FC全体の収支','','go(fcHome)'),'','firm')
}
function fcContract(id,base=steady()[0]?.id,k=applicants()[0]?.key,rate=20,plus=false){
 const a=applicants(),t=steady(),transfer=id===base,p=fcPlan(base,id,k,rate,plus)
 if(!p)return sheet('加盟契約',hint('現在は契約できません。講座の開催状況、物件と加盟希望者を確認してください。')+link('加盟状況','','go(fcHome)'))
 const args=[id,base,k,rate,plus],re=(i,f)=>'again('+args.map((v,j)=>i===j?f:v)+')'
 sheet(place(id)+' FC契約',group((transfer?row('移管収入',cash(p.sale)):opt('モデル校','ref',t.map(b=>place(b.id)),t.findIndex(b=>b.id===base),re(1,'steady()[+this.value].id')))+
 opt('加盟希望者','owner',a.map(v=>v.name),a.findIndex(v=>v.key===k),re(2,'applicants()[+this.value].key'))+row(p.owner.type,'上限 '+p.owner.cap+'%')+row('指導 ／ 営業',p.owner.skill+' ／ '+p.owner.sales)+
 opt('ロイヤリティ','rate',['10%','15%','20%','25%'],rate/5-2,re(3,'10+5*this.value'))+opt('支援','support',['通常','強化'],+plus,re(4,'!!+this.value')))+
 group(row('加盟者の残資金',cash(p.capital))+row('加盟店の損益分岐',p.need+'人')+row('本部の月間支援費増',cash(p.support))+row('本部の月益増減見込',sg(p.delta),tone(p.delta)))+hint(p.block||'加盟時に本部が研修費24万を負担。初回は共通支援費が月10万かかります。'),action(transfer?'直営校を移管':'加盟契約を締結','if(fcSign('+args+'))done("契約完了",fcHome)',!!p.block),'firm')
}
function settings(){
 sheet('ゲーム設定',(g.loss?'<h3>資金ショートで経営終了</h3>':'')+group(row('Academy Inc.',hard()?'激戦':'標準')+row(stamp(g.week),g.week+'週経過')+'<input id="companyName" type="text" maxlength="20" value="'+brandName()+'">'+btn('社名を変更','offices().name=allowedName(document.getElementById("companyName").value)||brandName();done("社名を変更しました")','ghost'))+
 hint('このブラウザに自動保存します。地図の家賃から1校目を選び、右上の「翌週」で時間を進めます。毎年3月末に高3が卒業します。地価や需要はゲーム用の仮定です。')+
 '<h3>新しく始める</h3>'+btn('標準　1,000万円','restart(0)','ghost')+btn('激戦　750万円','restart(1)','ghost')+
 '<h3>旧版を開く</h3>'+group('<a class="link" href="../tokyo/index.html">東京塾物語<i></i></a><a class="link" href="../classic/index.html">旧版 Academy Inc.<i></i></a>')+hint('それぞれのセーブデータは独立しています。'),'','firm')
}
function restart(n){confirmIt('新しく始めますか？',hint('この版の現在のプレイデータを上書きします。旧版には影響しません。'),'newGame('+n+')','最初から')}
function newGame(n){g=create(n?'expert':'manager');cityNo=lens=0;flash='';centerCity();done('創業しました')}
document.addEventListener('click',e=>{if(g.loss&&!dialog.open&&!(currentPage?.fn===settings&&pane.contains(e.target))&&e.target.closest('button')){e.stopPropagation();root(settings)}},true)
new ResizeObserver(()=>renderMap()).observe(map)
centerCity();paint();requestAnimationFrame(animate)

function goals(){
 sheet('経営目標',hint('達成の判定は4週ごと。各目標の条件を同時に満たすと、達成時期が記録されます。')+pathsToGrow.map((title,i)=>group(row('<strong>'+title+'</strong>',tag(venture().awards[i]?venture().awards[i]+'週で達成':'挑戦中'))+ownerTargets(i).items.map(([label,n,t,unit])=>row(label,fmt(n)+' / '+t+unit,n>=t?'pos':'')).join(''))).join(''),'','firm')
}
