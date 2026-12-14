const storeKey='tokyo-juku-1',dialog=$('#sheet'),yen=n=>Number(n.toFixed(1)).toLocaleString('ja-JP')+'万',signed=n=>(n>0?'+':'')+yen(n),pct=n=>round(n*100)+'%',sumKids=l=>sum(l,b=>b.kids.length)
const stamp=w=>{const {year,m,k}=current(w);return year+'年'+m+'月 '+k+'週'}
const safe=s=>s.replace(/[<>&"'`]/g,'').trim().slice(0,15)
const btn=(txt,action='',cl='',off=false)=>`<button class="${cl}" onclick="${action.replaceAll('"','&quot;')}" ${off?'disabled':''}>${txt}</button>`
const big=(txt,action,off=false)=>btn(txt,action,'big',off)
const tag=(t,c='')=>`<span class="tag ${c}">${t}</span>`
const row=(a,b,c='')=>`<div class="between ${c}"><span>${a}</span><b>${b}</b></div>`
const go=(a,b,action)=>btn(`<span>${a}</span><b>${b}　›</b>`,action,'go')
const choose=(list,k,f)=>`<div class="select">${list.map((v,i)=>btn(v,f+'('+i+')',i===k?'on':'')).join('')}</div>`
const label=(i)=>`<i style="background:${hues[i]}" class="sign"></i>${home(i).name}`
const grade=p=>'高'+p.grade
const mini=(s)=>`<small>${s}</small>`
const card=s=>`<section class="box">${s}</section>`
const note=t=>`<p class="hint">${t}</p>`
const center=(title,content,back='',keep=false)=>{
 const top=keep?dialog.scrollTop:0
 dialog.innerHTML=`<div class="head">${back?btn('‹',back,'back'):''}<h2>${title}</h2>${btn('閉じる','exitSheet()','exit')}</div><div class="inside">${content}</div>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=top
}
function exitSheet(){dialog.close()}
dialog.onclick=e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)exitSheet()}}
let snackTimer
function pop(s){const box=$('#snack');box.textContent=s;box.className='show';clearTimeout(snackTimer);snackTimer=setTimeout(()=>box.className='',2600)}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(g))}catch{pop('保存領域が不足しています')}}
let selected=3,tab=0,form=0,fav=2,started=false,difficulty=false,corpName='あおば塾',lastSeason,hireId,composing
const icons=[
'M3 21V7l9-4 9 4v14H3M7 11h2m6 0h2M7 15h2m6 0h2m-6 6v-3h2v3',
'M3 4q6-2 9 2 3-4 9-2v15q-6-2-9 2-3-4-9-2zM12 6v15',
'M4 9h4l12-5v16L8 15H4zM8 15l2 6H6l-1-6M8 9v6',
'M4 19V7m5 12V4m5 15v-7m5 7V8M2 21h20',
'M3 6h18v15H3zM8 6V3h8v3M3 11l9 3 9-3M11 14v2h2v-2',
'M3 4h18v16H3zM7 8h5v4H7zM15 8h3m-3 4h3M7 16h11']
const icon=i=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[i]}"/></svg>`
function paint(){
 const {year,m,k}=current()
 if(g.found)save()
 $('#game').className=g.found?'live':'intro'
 $('#top').innerHTML=`<div class="brand"><div class="crest">塾</div><div><strong>${g.found?our().name:'東京塾物語'}</strong><small>${g.found?year+'年'+m+'月　第'+k+'週':'TOKYO  /  2027'}</small></div></div>
 ${g.found?`<div class="funds">${btn('手元資金<b>'+yen(our().cash)+'</b>','books()','stat') }${btn('月益見込<b class="'+(forecast()<0?'bad':'good')+'">'+signed(forecast())+'</b>','books()','stat') }${btn('在籍<b>'+sumKids(mine())+'名</b>','branches()','stat')}</div>`:'<span class="kicker">ACADEMY INC.　/　創業編</span>'}
 ${btn('☰','options()','hamb')}`
 $('#pins').innerHTML=town.map(a=>{
  const local=g.sites.filter(b=>b.i===a.id),own=local.filter(b=>!b.owner),order=g.offers.find(o=>o.i===a.id),active=selected===a.id
  const extra=g.found&&order&&(!own.length||order.rival)?(order.bid?'入札済':order.rival?'競合入札':'空き'):g.hot?.i===a.id&&g.hot.until>g.w?'募集期':''
  return `<button class="station ${active?'chosen':''} ${own.length?'ours':''}" style="left:${nodeX[Math.floor(a.id/3)][a.id%3]*100}%;top:${trainY[Math.floor(a.id/3)]*100}%" onclick="see(${a.id})">
  ${extra?`<em class="${order?.rival?'urgent':''}">${extra}</em>`:''}
  <span>${a.name}${own.length?' '+sumKids(own):''}</span>
  <div>${local.map(b=>`<i style="background:${hues[b.owner]}">${b.fc?'F':!b.owner?'自':brand(b)[0]}</i>`).join('')}${local.length<2?'<i class="empty">＋</i>':''}</div></button>`
 }).join('')+`<div class="key">${g.found?btn('沿線 '+(1+g.firms.filter((c,i)=>i&&c.active&&sumKids(g.sites.filter(b=>b.owner===i))>sumKids(mine())).length)+'位　›','ranking()','glass'):mini('駅をタップして創業地を選択')}</div>`
 $('#bar').innerHTML=g.found?['校舎','教務','集客','PL','経営','週報'].map((s,i)=>btn(icon(i)+s+((i===1&&g.run)||(i===5&&g.w&&g.read!==g.w)?'<i></i>':''),['branches()','courses()','ads()','books()','office()','weekly()'][i])).join(''):`<a href="../classic/index.html">旧版で遊ぶ</a>${btn('遊び方　›','rules()')}`
 if(!g.found)founding();else desk()
 if(m!==lastSeason){lastSeason=m;drawTown();if(quiet)rail(0)}
}
function see(i){
 selected=i
 if(!g.found)return paint()
 paint();district(i)
}
function founding(){
 const a=town[selected],lot=building(selected),cash=(difficulty?460:650)-lot.deposit
 $('#desk').innerHTML=`<div class="found"><div class="between"><h1>${a.name}で旗揚げ</h1>${btn(difficulty?'激戦 ▾':'標準 ▾','difficulty=!difficulty;founding()','chip')}</div>
 <p>あなたは講師兼塾長。教え子6人と小さな教室を借りる。</p>
 ${row(a.hs+' ・ '+majors[a.major]+'が人気','家賃 '+lot.rent+'万/月')}
 <div class="choices">${choose(majors,fav,'setMajor')}${choose(formats,form,'setForm')}</div>
 ${mini(['少人数で議論。固定費を抑えやすい。','高い月謝と指導効果。講師の増員が早く必要。','配信費は月7万。大型校で多くの生徒に教えられる。'][form])}
 ${row('高2月謝 '+yen(listPrice({form}))+' ／ 定員 '+Math.min(34,Math.floor(28/workload({form})))+'人','残金 '+cash+'万')}
 ${big('この街で開校する　−'+lot.deposit+'万','beginGame()')}</div>`
}
function setMajor(k){fav=k;founding()}
function setForm(k){form=k;founding()}
function beginGame(){
 const seed=g.seed;newWorld(seed,difficulty);const b=found(selected,fav,form,corpName)
 if(!b)return;started=true;tab=0;paint();pop('開校！ 今週は1件、塾長が直接動けます')
}
function district(i){
 const a=town[i],l=g.sites.filter(b=>b.i===i),o=g.offers.find(v=>v.i===i)
 center(a.name+'駅',`${card(row(a.hs,majors[a.major]+'が人気')+row('生徒の多さ',a.size>96?'大':a.size>76?'中':'小')+row('高2の予算目安',yen(a.budget*.048*1.095))+row('高校の受託先',home(g.schoolsWon[i])?.name||'未定')+row('校内での合格実績効果',our().alumni[i].toFixed(1)+'人分'))}
 <h3>駅のテナント　${l.length} / 2</h3>${l.map(b=>go(label(b.owner)+(b.fc?' FC':''),b.kids.length+'人 ・ '+yen(b.fee),b.owner?'ranking()':'branch('+b.id+')')).join('')}
 ${o?lotRow(o):note(l.length>=2?'満区画。撤退か企業買収で状況が変わります。':'貸し物件が出るまでお待ちください。')}
 ${go('全駅の空き物件','出店','lots()')}${go('この高校からの相談',g.calls.filter(p=>p.i===i).length+'人','inbox('+i+')')}`)
}
function callCard(p){
 const list=probabilities(p),r=list.find(v=>v.b.owner),us=list.find(v=>!v.b.owner),n=chance(p)
 return btn(`${face(p.id)}<div><b>${p.name}　${tag(grade(p))}</b><small>${universities[p.u]}志望 ・ ${r?'対 '+brand(r.b):'自習と比較'}</small></div><strong>${p.pitch?'面談予定':us?pct(n)+' ›':'圏外'}</strong>`,'family('+p.id+')','person')
}
function selectTab(i){tab=i;desk()}
function desk(){
 const left=efforts()-g.actions.length,last=g.records.at(-1),people=leads(),o=g.offers.filter(o=>!o.bid&&vacant(o.i,0)).sort((a,b)=>a.deadline-b.deadline)
 const prior=g.last?.find(r=>r.pitch)
 const b=direct().find(b=>b.i===selected)||direct()[0],n=b.kids.length
 const text=prior?prior.name+' → '+(prior.to<0?'入塾見送り':home(prior.to).name):last?'入塾 '+last.joined+'　退塾 '+last.quit+'　週損益 '+signed(last.profit):'塾長が直接動くと結果が変わります'
 const task=g.event?go(g.event[0],yen(g.event[2]),'eventView()'):''
 let content=[people.length?callCard(people[0])+go('相談者をすべて見る',people.length+'人','inbox()'):note('今週は面談候補なし。空席や広告を確認しましょう。')+go('学年別の集客','広告へ','ads()'),
 task+go(pt(b.i)+'校で特訓',b.coach===g.w?'実施済み':n+'人','teachView('+b.id+')')+(!task?go('全校の生徒を見る','名簿','roster()'):''),
 (o.length?lotRow(o[0]):note('出店できる物件はありません。'))+go('物件と入札結果','一覧','lots()')][tab]
 if(g.over)content=note('決済猶予が終了しました。')+go('経営の記録','終了','ending()')
 $('#desk').innerHTML=`<div class="recap">${btn(text+'　›','weekly()')}</div>
 <div class="cycle"><div class="between"><h2>今週の采配</h2>${tag('塾長の時間　'+left+' / '+efforts(),left?'gold':'')}</div>
 ${choose(['面談 '+people.length,'現場'+(g.event?' ●':''),'物件 '+o.length],tab,'selectTab')}
 <div class="queue">${content}</div></div>
 <div class="endturn">${g.arrears?btn('決済期限 あと'+(5-g.arrears)+'週　銀行へ ›','bank()','danger'):g.actions.length?mini(g.actions.join(' ／ ')):mini(g.run?'「'+g.run.name+'」完成まで '+(g.run.until-g.w)+'週':g.w?'未選択でも授業・募集は進みます':'面談する生徒をタップ')}
 <div class="buttons">${big(g.over?'経営結果を見る':'次の週へ　▶',g.over?'ending()':'step()') }${btn('▶▶','skipWeek()','fast',g.over)}</div></div>`
}
function step(n=1){
 exitSheet();let start=g.w
 for(let i=0;i<n&&!g.over;i++){
  advance()
  if(g.arrears||g.results.length||g.w%48===0||g.news.some(v=>v.w===g.w&&['開校','開発','入札'].includes(v.kind))||g.offers.some(o=>o.rival&&o.deadline===g.w+1&&!o.bid&&vacant(o.i,0)))break
 }
 tab=g.event&&!leads().length?1:0;paint()
 if(g.over)return ending()
 if(g.arrears)return bank()
 if(g.results.length||g.w%48===0)return results()
 const news=g.news.find(v=>v.w===g.w&&['開発','開校','入札'].includes(v.kind))
 if(news)return center(news.kind,note(news.t)+big('確認する',news.kind==='開発'?'courses()':'lots()'))
 const a=g.records.slice(start)
 pop('＋'+sum(a,r=>r.joined)+'人入塾　売上 '+yen(sum(a,r=>r.revenue))+'　'+(g.event?'新しい依頼あり':''))
}
function skipWeek(){center('時間を進める',note('面談と特訓は見送り、募集・授業・開発を進めます。入札の締切前や合格発表、資金不足で停止します。')+[4,12].map(n=>big(n+'週進める','step('+n+')')).join(''))}
function commit(msg='設定しました'){exitSheet();paint();if(msg)pop(msg)}
function inbox(i=-1){
 const a=i<0?leads():g.calls.filter(p=>p.i===i)
 center('今週の相談者　'+a.length+'人',note('1駅先までの塾を比較中。数字は自社への入塾見込みです。満席になると他校に流れます。')+a.map(callCard).join('')+go('次の週の募集に備える','広告','ads()'))
}
function family(id){
 const p=g.calls.find(p=>p.id===id),list=probabilities(p),b=list.find(v=>!v.b.owner)?.b,n=chance(p)
 center(p.name,`${personInfo(p)}${card(row('重視すること',traits[p.want])+row('月の予算',yen(p.budget))+row('希望',majors[p.spec]))}<h3>今週の選択肢</h3>
 ${list.map(v=>row(label(v.b.owner)+' '+pt(v.b.i),yen(tuition(v.b,p))+' ・ '+pct(v.prob))).join('')}${row('入塾しない',pct(1-sum(list,v=>v.prob)))}
 ${b&&!p.pitch?note('塾長が'+pt(b.i)+'校の面談を担当すると、自社への入塾見込みが '+pct(n)+' → '+pct(chance({...p,pitch:b.id}))+' に。') :''}
 ${big(p.pitch?'面談を予約済み':'時間を1つ使い面談する','pitch('+id+');commit("面談を設定しました")',!b||!!p.pitch||g.actions.length>=efforts())}`,'inbox()')
}
function eventView(){
 const a=g.event;center(a[0],note(a[1])+big('時間1つと'+yen(a[2])+'を使う','story();commit("依頼に対応しました")',our().cash<a[2]||g.actions.length>=efforts()))
}
function teachView(id){
 const b=school(id)
 center(pt(b.i)+'校で特訓',note('塾長が直接教え、全員の学力を0.74、信頼を4上乗せします。担当講師の疲労も3軽減。')+go('第一志望と合格見込み','名簿','roster('+id+')')+big('時間を1つ使い特訓する','coach('+id+');commit("特訓を予定しました")',b.coach===g.w||!b.kids.length||g.actions.length>=efforts()))
}
function personInfo(p){return `<div class="person plain">${face(p.id)}<div><b>${grade(p)} ・ ${town[p.i].hs}</b><small>${universities[p.u]}志望　学力 ${round(p.score)} / 目標 ${p.goal}</small></div></div>`}
function campusList(f,active,items=mine()){return `<div class="railTabs">${items.map(b=>btn(pt(b.i)+(b.fc?' FC':''),f+'('+b.id+')',b===active?'on':'')).join('')}</div>`}
function roster(id=mine()[0].id){
 const b=school(id),rows=b.kids.slice().sort((a,b)=>b.grade-a.grade||a.trust-b.trust)
 center('生徒名簿',campusList('roster',b)+note('総合型は11月末、それ以外は3月末に高3が卒業します。合格見込みは今の学力で受験した場合です。')+
 big('この校舎で特訓','teachView('+id+')')+rows.map(p=>card(row(p.name+'　'+grade(p),yen(p.bill)+'/月')+personInfo(p)+row('信頼 '+round(p.trust),majors[p.spec]+'　合格 '+pct(examOdds(p))))).join(''),'branch('+id+')')
}

function branches(){
 center('校舎',go('沿線の空きテナント','出店・FC','lots()')+mine().map(b=>btn(`<div class="between"><b>${pt(b.i)}校 ${tag(b.fc?'FC':'直営')}</b><b>${signed(b.fc?estimate(b).royalty-6:estimate(b).net)}/月 ›</b></div>
 <div class="track"><div style="width:${pct(b.kids.length/capacity(b))}"></div></div>${row(syllabus(b).name,b.kids.length+' / '+capacity(b)+'名') }`,'branch('+b.id+')','box')).join('')+mini('FC校は本部の月間取り分から支援費を控除した値。通常授業を基準に表示。'))
}
function teacherView(t){
 return `<div class="person plain">${face(t.id)}<div><b>${t.name}　${tag(majors[t.spec])}</b><small>指導 ${round(t.skill)}　営業 ${t.sales}　疲労 ${round(t.stress)}</small></div><b>${yen(t.salary)}</b></div>`
}
function branch(id){
 const b=school(id),x=estimate(b),p=syllabus(b)
 center(pt(b.i)+'校'+(b.fc?'・FC':''),campusList('branch',b)+card(row('通常授業の月益',signed(x.net))+row('在籍 ／ 損益分岐',b.kids.length+'人 ／ '+x.need+'人')+row('品質 ／ 定員',round(level(b))+' ／ '+capacity(b)+'人')+row('校舎賃料',yen(b.rent))+(b.fc?row('加盟者の現金',yen(b.fc.cash))+row('本部への月額支払',yen(x.royalty)):''))
 +go('生徒と進路','名簿','roster('+id+')')+go('担当教材',p.name,'courses()')+go('塾長の時間を使う','特訓','teachView('+id+')')
 +(!b.fc?`<h3>料金と運営</h3>${card(`<div class="between"><b>高2基準月謝</b><div class="adjust">${btn('−','changeFee('+id+',-.2)')}${yen(b.fee)}${btn('＋','changeFee('+id+',.2)')}</div></div>
 ${mini([1,2,3].map(grade=>'高'+grade+' '+yen(tuition(b,{grade}))).join('　')+'。新規と進級時に適用。')}`)}
 ${row('追加講習',b.manage||g.staff.includes(0)&&!b.local?'委任中':'自分で決定')}
 ${choose(['休止','演習 1.3万','個別 2.8万'],b.svc,'service')}${mini('希望者に随時販売。夏・冬と入試前に需要が増え、学力と講師の負担が上がります。')}
 ${go('予算と媒体を調整',yen(sum(b.ad))+'/月','ads('+id+')')}
 ${go('広告総額・講習の委任',b.manage||g.staff.includes(0)&&!b.local?'解除':'任せる','delegate('+id+')')}
 ${mini('校舎長の手当は月5万。本社に運営部があれば追加費用なし。')}
 <h3>講師陣</h3>${b.team.map(t=>teacherView(t)+(t.founder?'':btn('契約終了','releaseCheck('+id+','+t.id+')','link',b.team.length===1||b.kids.length>capacity({...b,team:b.team.slice(1)})))).join('')}
 ${big('講師を探す','recruit('+id+')',b.team.length>=4)}
 ${go('校舎別PL','実績','books('+id+')')}`:note('加盟者が人件費・家賃を負担。運転資金が尽きると離脱します。'))
 +btn('閉校を検討','shut('+id+')','link',!b.fc&&direct().length===1),'branches()',activeBranch===id)
 activeBranch=id
}
let activeBranch=null
function changeFee(id,x){let b=school(id);b.fee=clamp(round((b.fee+x)*10)/10,1.8,10);paint();branch(id)}
function service(i){const b=school(activeBranch);b.manage=false;b.local=true;b.svc=i;paint();branch(b.id)}
function delegate(id){
 const b=school(id),now=b.manage||g.staff.includes(0)&&!b.local
 b.manage=!now;b.local=now;b.keepAds=false;paint();branch(id)
}
function releaseCheck(id,t){
 center('契約の終了',note('退職手当15万円。講師を減らすと1人あたりの担当数が増えます。')+big('手当を支払い退職','releaseTeacher('+id+','+t+')',our().cash<15),'branch('+id+')')
}
function releaseTeacher(id,t){let b=school(id);b.team=b.team.filter(v=>v.id!==t);post('recruit',-15,b);paint();branch(id)}
function shut(id){let b=school(id);center('閉校の確認',note(b.kids.length+'人が退塾。評判 −4。'+(b.fc?'加盟契約を解除します。':'原状回復費 '+yen(b.rent)))+big('閉校する','closeSite(school('+id+'));commit()'),'branch('+id+')')}
function recruit(id){
 center('講師市場',note('得意分野が教材と一致すると指導力＋7。紹介料18万。候補は毎月入れ替わります。')+g.recruits.map(t=>card(teacherView(t)+big('採用する','appoint('+id+','+t.id+');paint();branch('+id+')',our().cash<18))).join(''),'branch('+id+')')
}
function lotRow(o){
 return go(pt(o.i)+(o.large?'・大型':'・標準')+'　'+(o.bid?'入札済':o.rival?home(o.rival).name:'空室'),(o.deadline-g.w)+'週','lease('+o.id+')')
}
function lots(){
 const available=g.offers.filter(o=>o.bid||vacant(o.i,0))
 center('物件市場',note('駅には2区画。自力出店は1社につき各駅1校。家賃の高い提案が勝ち、同額は先着の競合が優先。')+(available.map(lotRow).join('')||note('今週は空きなし。物件は2週おきに更新します。'))+go('本社とFCの条件','経営','office()')+g.news.filter(v=>['開校','入札','競合'].includes(v.kind)).slice(0,7).map(newsRow).join(''))
}
let leaseId
function lease(id){
 leaseId=id
 const o=g.offers.find(v=>v.id===id),a=town[o.i]
 center(a.name+'駅・'+(o.large?'大型':'標準'),card(row('月額家賃 ／ 定員',yen(o.rent)+' ／ '+o.capacity+'人')+row(a.hs,majors[a.major]+'が人気')+row('競合の提示額',o.rival?home(o.rival).name+'　'+o.rent+'〜'+(o.rent+11)+'万':'なし')+row('契約決定まで',o.deadline-g.w+'週'))+
 (o.bid?note('提示家賃 '+yen(o.bid.rent)+' ／ 確保済み '+yen(o.bid.fee)+'。落選時に返還。'):`
 <label>引き継ぐ直営校の教材・月謝・広告<select id="base" onchange="quoteLot()">${direct().map(b=>`<option value="${b.id}">${pt(b.i)}・${syllabus(b).name}</option>`).join('')}</select></label>
 <label>経営形態<select id="fr" onchange="quoteLot()"><option value="0">直営</option>${[.12,.18,.24].map(r=>`<option value="${r}" ${!franchiseOffer()?'disabled':''}>FC　月謝の${pct(r)}</option>`).join('')}</select></label>
 ${franchiseOffer()?'':mini('本社と、過去24週のうち4週以上黒字の直営校があればFC出店可能。')}
 <label id="pickstaff">責任者<select id="tid" onchange="quoteLot()">${g.recruits.map(t=>`<option value="${t.id}">${t.name}　指導${t.skill} ／ 月${t.salary}万</option>`).join('')}</select></label>
 <label>提示家賃<input type="range" id="rent" min="${o.rent}" max="${o.rent+(o.rival?12:0)}" value="${o.rent}" oninput="quoteLot()"></label>
 <div id="quote"></div>`),'lots()')
 if(!o.bid)quoteLot()
}
function quoteLot(){
 const o=g.offers.find(v=>v.id===leaseId),r=+$('#rent').value,f=+$('#fr').value,base=school(+$('#base').value),tid=+$('#tid').value
 const t=f?o.operator:g.recruits.find(t=>t.id===tid)
 $('#pickstaff').hidden=!!f
 if(!t){$('#quote').innerHTML=note('今月は候補者がいません。');return}
 const b={...base,i:o.i,capacity:o.capacity,rent:r,team:[t],kids:[],manage:false,fc:f?{rate:f}:null},cost=f?36:o.deposit+18+(r-o.rent)*4
 $('#quote').innerHTML=card(row('提示額 ／ 月',yen(r))+row('損益分岐の目安 ／ 上限',estimate(b).need+' ／ '+capacity(b)+'人')+row('初期費用',yen(cost))+row('入札後の現金',yen(our().cash-cost)))+
 (f?note(t.name+'が加盟。指導力'+t.skill+'。加盟者の開校後の資金360万円。本部は月6万円で支援。'):mini('開校費、家賃4か月分と紹介料を含む。'))+big('資金を確保して申し込む','bid('+[o.id,r,base.id,f,tid].join(',')+');commit("入札しました")',our().cash<cost)
}
const toolsText=['基本教材','指導マニュアル','自動採点','模試データ']
function courses(){
 center('教務・商品開発',(g.run?note('「'+g.run.name+'」完成まで'+(g.run.until-g.w)+'週'):big('新しい講座を設計','editor()'))+
 g.courses.filter(p=>!p.id||p.id>=4||mine().some(b=>b.course===p.id)).reverse().map(p=>btn(`<div class="between"><b>${p.name}</b>${tag(mine().filter(b=>b.course===p.id).length+'校で導入')}</div>
 <small>${p.grade?'高'+p.grade+'重点':'全学年'} ・ ${majors[p.spec]} ・ ${formats[p.form]}</small>
 ${row(toolsText[p.tool],'第一志望 '+p.wins+' / '+p.grads+'人 ›')}`,'install('+p.id+')','box')).join('')+go('第一志望合格者','発表を見る','results()')+note('新講座は全校共通で使用できます。卒業時の教材に実績がつき、同じ講座の募集で有利になります。'))
}
function editor(){
 composing={spec:2,form:0,grade:0,tool:0}
 center('新講座を設計',`<label>講座名<input id="title" maxlength="15" placeholder="例　社会探究ゼミ"></label><div id="design"></div>`,'courses()');preview()
}
function setSpec(i){composing.spec=i;preview()}
function setMethod(i){composing.form=i;preview()}
function setTarget(i){composing.grade=i;preview()}
function setTool(i){composing.tool=i;preview()}
function preview(){
 const p=composing
 $('#design').innerHTML=`<h3>進路</h3>${choose(majors,p.spec,'setSpec')}<h3>指導形態</h3>${choose(formats,p.form,'setMethod')}<h3>募集の重点</h3>${choose(['均等','高1','高2','高3'],p.grade,'setTarget')}
 ${mini('重点学年での人気が上がり、他学年では少し下がります。')}
 <h3>開発する教材</h3>${choose(toolsText,p.tool,'setTool')}
 ${note(['教科書を中心に指導。開発費を節約。','講師による指導力の差を縮めます。','担当上限が約15%増え、疲労の蓄積を軽減。','弱点を分析。授業品質を5上げます。'][p.tool])}
 ${card(row('講師1人の担当上限',Math.floor(28/workload(p))+'人')+row('月額教材費 ／ 人',round(material(p)*10000)+'円')+row('開発期間',duration(p)+'週'))}
 ${big(yen(costPlan(p))+'で開発','startDev()',our().cash<costPlan(p))}`
}
function startDev(){
 const p=composing;p.name=safe($('#title').value)||majors[p.spec]+formats[p.form]+' '+(g.courses.length-2)
 research(p);paint();courses()
}
function install(id){
 const p=g.courses[id]
 center(p.name,note('導入研修は1校12万。月謝は変更されません。'+(p.form===2?'配信設備は月7万。':''))+
 mine().map(b=>card('<b>'+pt(b.i)+(b.fc?' FC':'')+'校</b>'+row('指導品質',round(level(b))+' → '+round(level(b,p)))+row('定員',capacity(b)+' → '+capacity(b,p))+row('通常月益',yen(estimate(b).net)+' → '+yen(estimate(b,p).net))+big(b.course===id?'導入済み':b.kids.length>capacity(b,p)?'講師が不足':'導入する','applyPlan(school('+b.id+'),g.courses['+id+']);paint();install('+id+')',b.course===id||b.kids.length>capacity(b,p)||our().cash<12))).join(''),'courses()')
}

function ads(id=direct()[0].id){
 const b=school(id)
 center('募集と広告',campusList('ads',b,direct())+note('毎月の広告を学年別に設定します。紹介特典は合格者が増えるほど効果が上がります。沿線の広告が増えると塾を探す家庭も増えます。予算ゼロでも自然流入があります。')+
 b.ad.map((amt,i)=>card(row('高'+(i+1)+'　'+b.kids.filter(p=>p.grade===i+1).length+'名','<span id="amt'+i+'"></span>')+`<input aria-label="高${i+1}広告費" type="range" value="${amt}" id="amtIn${i}" min="0" max="24" oninput="adPreview(${id})">
 <select id="med${i}" onchange="adPreview(${id})">${mediaNames.map((m,j)=>`<option value="${j}" ${b.media[i]===j?'selected':''}>${m}　${['高1向け','高1・2向け','高3向け','実績重視'][j]}</option>`).join('')}</select>`)).join('')+'<div id="insight"></div>'+big('この配分で固定','setAds('+id+')')+mini('校舎長や本社への広告委任を停止します。')+go('今週の入塾見込み','面談へ','inbox()'))
 adPreview(id)
}
function adPreview(id,write=false){
 const b=school(id),ad=b.ad,media=b.media
 b.ad=[0,1,2].map(i=>+$('#amtIn'+i).value);b.media=b.ad.map((n,i)=>+$('#med'+i).value)
 b.ad.forEach((n,i)=>$('#amt'+i).textContent=yen(n)+'/月')
 const expected=sum(g.calls,p=>probabilities(p).find(v=>v.b===b)?.prob||0)
 $('#insight').innerHTML=card(row('月額合計',yen(sum(b.ad)))+row('今週の入塾見込',expected.toFixed(1)+'名')+row('高3卒業で失う月謝',yen(sum(b.kids.filter(p=>p.grade===3),p=>p.bill))))
 if(!write){b.ad=ad;b.media=media}
}
function setAds(id){adPreview(id,true);school(id).keepAds=true;commit('配分を保存しました')}
function totalsAt(index,m,span){
 const o={},r=[...g.records,{w:g.w,all:g.book,by:g.booked}]
 for(const v of r.filter(v=>Math.floor(v.w/span)===m)){
  const d=index<0?v.all:v.by[index]||{}
  for(const k in d)o[k]=(o[k]||0)+d[k]
 }
 return o
}
function books(id=-1,span=4,m=Math.floor((Object.keys(g.book).length?g.w:Math.max(0,g.w-1))/span)){
 const a=totalsAt(id,m,span),prev=totalsAt(id,m-1,span),max=Math.floor(g.w/span),d=current(m*span),link=n=>'books('+[id,span,n]+')'
 const ops=o=>ledgerNet(o)-(o.sale||0)-(o.interest||0)
 const tr=(s,n,k,cl='')=>`<tr class="${cl}"><td>${s}</td><td>${signed(n||0)}</td><td>${m?signed(k||0):'—'}</td></tr>`
 const make=k=>tr(categories[k],a[k],prev[k])
 center('損益計算書',`<div class="railTabs">${btn('全社','books(-1,'+span+','+m+')',id<0?'on':'')}${direct().map(b=>btn(pt(b.i),'books('+[b.id,span,m]+')',id===b.id?'on':'')).join('')}</div>
 <div class="select">${[4,48].map((s,i)=>btn(['月次','年度'][i],'books('+id+','+s+')',span===s?'on':'')).join('')}</div>
 <div class="between adjust">${btn('‹',link(m-1),'',m===0)}<b>${d.year}年${span===4?d.m+'月':'度'}</b>${btn('›',link(m+1),'',m>=max)}</div>
 <table><tr><th>単位　万円</th><th>実績</th><th>前${span===4?'月':'年度'}</th></tr>
 ${['fees','seminar','contract','royalty'].map(make).join('')}${tr('売上高',receipts(a),receipts(prev),'total')}
 ${['books','lecture'].map(make).join('')}${tr('売上総利益',receipts(a)+(a.books||0)+(a.lecture||0),receipts(prev)+(prev.books||0)+(prev.lecture||0),'total')}
 ${['salary','rent','ads','ops','office','support','rd','recruit','setup'].map(make).join('')}${tr('営業損益',ops(a),ops(prev),'total')}
 ${make('interest')}${make('sale')}${tr('税引前損益',ledgerNet(a),ledgerNet(prev),'total')}</table>
 ${mini('1か月4週。月の途中は累計実績です。開校費は一括費用、借入元本と入札の確保金は損益外。加盟者の月謝は連結に含めません。')}
 ${id<0?card(row('借入・元本返済の純額',signed(a.loan||0))+row('現在確保中の入札資金',yen(sum(g.offers,o=>o.bid?.fee||0)))+row('受託授業の月収',yen(schoolContracts()))+row('月益見込',signed(forecast()))+mini('見込みは現在の在籍と料金を基準に計算。追加講習や一時費用は別途。')):''}
 ${go('銀行と返済','資金繰り','bank()')}`)
}
function bank(){
 const limit=budget()+100*(direct().length-1)
 center('銀行', (g.arrears?note('現金不足。あと'+(5-g.arrears)+'週以内に解消してください。'):'' )+card(row('手元資金',yen(our().cash))+row('借入',yen(g.debt))+row('融資枠',yen(limit))+row('月利','0.7%'))+note('毎週、借入残高250万円ごとに元本を2万円返済。')+
 big('50万円借入','loan(50);checkBank()',g.debt+50>limit)+btn('繰上返済 '+yen(Math.min(50,g.debt)),'loan(-Math.min(50,g.debt));checkBank()','go',!g.debt||our().cash<Math.min(g.debt,50))+
 (g.arrears&&!g.bridge?big('緊急融資 150万円（保証料25万）','g.bridge=true;g.debt+=150;post("loan",150);post("interest",-25);checkBank()'.replaceAll('"',"'")):'')+go('損益計算書','PL','books()'))
}
function checkBank(){if(our().cash>=0)g.arrears=0;paint();bank()}
const jobs=['運営部','社長室','研修部'],wages=[32,28,35]
function office(){
 const n=g.hq,cost=n?120:85,open=n<2&&direct().length>=2&&our().cash>=cost
 center('経営',card(row('社名　'+our().name,'評判 '+round(our().prestige)) +row('直営 '+direct().length+'校','FC '+mine().filter(b=>b.fc).length+'校')+row('本社家賃',n?yen(rentOffice())+'/月':'未契約')+row('本社と事務費の総額',yen(central())+'/月'))+
 go('各社の勢力・企業買収','勢力図','ranking()')+go('物件・FC契約','出店','lots()')+go('資金調達','銀行','bank()')+
 '<h3>組織づくり</h3>'+note('本社がない間は2校目から月7万円ずつ事務を外注。本社は直営の運営費を各校月4万削減。直営5校まで事務を集約し、FC募集と買収が可能。')+(n===2?'':big(!n&&direct().length<2?'直営2校で本社を契約可能':(n?'増床　月42万':'本社設立　月18万')+' ／ 初期'+cost+'万','g.hq++;post(\'setup\',-'+cost+');paint();office()',!open))+
 (n?jobs.map((j,i)=>card(row(j,'月'+wages[i]+'万')+mini(['講習・広告を自動調整。校舎長手当が不要に。','塾長の時間を毎週1つ追加。','直営・FC全講師の疲労を毎週1.5軽減。'][i])+go('部門の運営',g.staff.includes(i)?'解散':'設置','toggleJob('+i+')'))).join('')+mini('本社1部門、増床後3部門まで。'):'')+go('社名・セーブ','設定','options()'))
}
function toggleJob(i){
 if(g.staff.includes(i))g.staff=g.staff.filter(v=>v!==i)
 else if(g.staff.length<(g.hq===1?1:3))g.staff.push(i)
 else return center('本社の空きなし',note('本社を増床するか、他の部門を解散してください。'),'office()')
 paint();office()
}
function ranking(){
 const rows=g.firms.map((c,i)=>({i,c,list:g.sites.filter(b=>b.owner===i)})).filter(v=>v.c.active).sort((a,b)=>sumKids(b.list)-sumKids(a.list))
 center('沿線の勢力図',note('現在の生徒数で順位が決まります。首位を維持するか、合格実績を追うか。終了期限はありません。')+
 rows.map(({i,c,list},j)=>card(row((j+1)+'位　'+label(i),sumKids(list)+'人 ／ '+list.length+'校')+'<div class="track"><div style="width:'+pct(sumKids(list)/Math.max(1,sumKids(g.sites)))+';background:'+hues[i]+'"></div></div>'+row('累計合格 '+c.awards+'人','評判 '+round(c.prestige))+mini(['自社', '一般選抜に強く、大きな駅を優先','低価格の映像授業。家賃の安い街へ','総合型に特化。所得の高い街へ'][i])+
 (i?go('買収を検討',yen(acquisition(i)),'deal('+i+')'):'') )).join('')+'<h3>高校別の受託争い</h3>'+note('年間の第一志望合格が単独最多で2名以上の塾が、翌年の進路授業を受託。1校ごとに月6万円と、校内の募集で優遇。右は自社と競合首位の合格者数。')+town.map(a=>go(a.hs+'　'+(home(g.schoolsWon[a.id])?.name||'契約なし'),'今年 '+g.race[a.id][0]+' 対 '+Math.max(...g.race[a.id].slice(1)),'district('+a.id+')')).join('')+mini('合格者1人につき効果が1増え、毎週0.5％減衰。後輩が同じ塾を選びやすくなります。'))
}
function deal(i){
 const a=g.sites.filter(b=>b.owner===i)
 center(home(i).name+'の買収',a.map(b=>row(pt(b.i)+'校',b.kids.length+'人 ／ 月益 '+signed(estimate(b).net))).join('')+note('事業譲渡として全校・講師と高校別の合格実績効果の70％を承継。取得額は当期の費用、相手の現預金は対象外。')+big(!g.hq?'本社の契約が必要':yen(acquisition(i))+'で買収する','acquire('+i+');commit("事業を引き継ぎました")',!g.hq||our().cash<acquisition(i)),'ranking()')
}
function newsRow(v){return card(tag(v.kind)+'　'+mini(stamp(v.w))+'<p>'+v.t+'</p>')}
function weekly(){
 g.read=g.w;save()
 const a=g.records.at(-1)
 center('沿線週報',(a?card('<b>'+stamp(a.w)+'</b>'+row('入塾 '+a.joined+' ／ 退塾 '+a.quit,'在籍 '+a.n+'人')+row('売上 '+yen(a.revenue),'損益 '+signed(a.profit)))+'<h3>相談者の進路</h3>'+g.last.map(v=>row((v.pitch?'★ ':'')+v.name+'　高'+v.grade,v.to<0?'見送り':label(v.to)+'・'+pt(v.at))).join(''):note('開校おめでとうございます。'))+
 go('入試の結果','合格発表','results()')+'<h3>業界ニュース</h3>'+g.news.slice(0,22).map(newsRow).join(''))
}
function results(){
 center('合格発表',(g.april&&g.w%48===0?note(g.april):'')+(g.year.length?g.year.map(y=>card('<h3>'+stamp(y.w)+'　'+y.rows.filter(p=>p.win).length+' / '+y.rows.length+'人合格</h3>'+y.rows.map(p=>row(pt(p.station)+'　'+p.name,universities[p.u]+' '+(p.win?'合格':'不合格'),p.win?'good':'')).join(''))).join('')+go('高校別の口コミ','勢力図','ranking()'):note('11月末と3月末に第一志望の合否が発表されます。')))
}
function ending(){center('決済期限を迎えました',note('創業から'+g.w+'週。累計'+our().awards+'名が第一志望に合格しました。')+go('経営の記録','PL','books()')+big('もう一度創業する','restart()'))}
function rules(){
 center('遊び方',note('沿線9駅、各駅2区画。駅をタップして街を選び、進路と授業形式を決めて開校します。')+
 '<h3>1週の流れ</h3>'+card('① 面談で生徒を誘うか、特訓で在校生を育てるか。塾長が直接動けるのは原則1件。広告や採用、開発に時間は使いません。')+card('② 次の週へ。生徒は地元と隣駅の全校から1校を選びます。入塾しない家庭もいます。週報で結果を確認。')+card('③ 教材や講師、混雑が授業の質を左右します。受け持ちが7割を超えると疲労が増えます。特訓・増員や講習の削減で調整。')+
 '<h3>季節と成長</h3>'+note('高3は高2の1.52倍、高1は0.73倍の月謝。高3は11月と3月の卒業で売上が落ちます。合格実績を高校と講座に蓄積し、後輩を呼び込みましょう。')+
 note('直営2校から本社を借りてFC化や企業買収へ。首位獲得後も経営できます。決済猶予4週で現金不足が解消できなければ終了。')+mini('街・学校・人物・経済数値は架空の設定です。1年48週、1か月4週。'))
}
function options(){
 center('東京塾物語',go('遊び方','経営の手引き','rules()')+'<label>社名<input id="corp" maxlength="15" value="'+(g.found?our().name:corpName)+'"></label>'+big('社名を決定','renameCompany()')+(g.found?btn('創業からやり直す','confirmNew()','go'):'')+
 '<a class="go" href="../classic/index.html">旧版 Academy Inc. で遊ぶ　›</a>'+mini('開校後はこのブラウザに自動保存します。旧版とは独立した記録です。'))
}
function renameCompany(){corpName=safe($('#corp').value)||'あおば塾';our().name=corpName;commit()}
function confirmNew(){center('創業からやり直す',note('新作の進行状況を消去します。旧版の記録は残ります。')+big('消去して創業へ','restart()'),'options()')}
function restart(){localStorage.removeItem(storeKey);exitSheet();newWorld(Date.now());tab=0;selected=3;paint()}
try{g=JSON.parse(localStorage.getItem(storeKey))}catch{}
if(!g?.found)newWorld(Date.now());else {selected=direct()[0].i;g.schoolsWon??=town.map(()=>-1);g.race??=town.map(()=>[0,0,0,0])}
paint();new ResizeObserver(()=>{drawTown();if(quiet)rail(0)}).observe($('#sky'));rail(0)

