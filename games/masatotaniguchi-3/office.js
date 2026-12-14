function shut(id){confirmIt('閉校の確認',hint(place(id)+'校の生徒は退塾し、講師は退職。原状回復費 '+cash(school(id).rent)+'、評判 −5。'),'shutNow('+id+')','閉校する')}
function shutNow(id){const b=school(id);recordDisposal(b,0);if(b.team.some(t=>t.founder))g.founder=true;charge(b.rent,place(id)+'校を閉校','setup',id);g.schools=g.schools.filter(v=>v!==b);g.rep=Math.max(1,g.rep-5);done('閉校しました',network)}
function firstSchool(){return school(visible)?.id??g.schools[0]?.id}
function firstMsg(title,section){sheet(title,hint('直営校の開設後に利用できます。'),action('物件を比較する','go(properties)'),section)}
function staff(id=firstSchool()){
 if(id==null)return firstMsg('講師と給与','school')
 const b=school(id),x=stats(b),a=areas[id]
 const detail=(t,employed)=>row(person(t.name),'月 '+cash(t.pay*regions[a.region].cost*(1+(b.benefits||0)*.08)))+hint('指導 '+t.skill+'　営業 '+t.sales+(employed&&t.founder?'　創業者':''))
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
const titleInput='<input type="text" id="product" placeholder="商品名を入力" maxlength="18">'
function designer(){
 sheet('通常授業を設計','<div id="blocks"></div>'+titleInput+opt('重点学年','grade',['均等','高1','高2','高3'],0,'modelPreview()')+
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
 $('#blocks').innerHTML='<div class="syllabus">'+p.mix.map((n,i)=>('<span style="background:'+['#165f86','#0d796b','#8458a0'][i]+'">'+ico(['people','lab','school'][i],22)+['対面','個別','映像'][i]+'</span>').repeat(n)).join('')+'</div>'
 $('#effect').innerHTML=group(row('配分',mixName(p))+row('月謝の倍率',pct(z.price))+row('担当上限の倍率',pct(z.capacity))+row('固定費の増加',cash(z.fixed)+'/月'))
 $('#launch').innerHTML=action('開発　'+q.time+'週間 ・ '+cash(q.cost),'modelPreview(0,true)',g.cash<q.cost)
 if(write&&research(p))done('開発を開始しました',products)
}

function courseBuilder(topic=0){
 const grade=subjects[topic].fit.indexOf(Math.max(...subjects[topic].fit))
 sheet('短期講座を企画','<div id="bookView"></div>'+titleInput.replace('id="product"','id="product" oninput="specPreview()"')+
 group(opt('分野','topic',subjects.map(p=>p.name),topic,'specPreview()')+radioCards('age',[['高1','早期入塾','lab'],['高2','進級の準備','people'],['高3','入試直前','hat']],grade,'specPreview()')+
 opt('目的','purpose',['外部募集','在校生販売','進級継続'],0,'specPreview()')+opt('形式','format',formats.map(f=>f.name),0,'specPreview()')+slider('授業期間','weeks',2,1,5,1,'specPreview()','週'))+
 '<h3>教材・サービス</h3>'+checks(extras.map(v=>v[0]+' ＋'+v[1]+'万'),'specPreview()')+
 '<div id="effect"></div>','<div id="launch"></div>','lab')
 specPreview()
}
function specPreview(write=false){
 const topic=val('topic'),p={topic,name:allowedName($('#product').value)||subjects[topic].sample,grade:val('age'),role:val('purpose'),blocks:val('weeks'),mods:mods(),format:val('format'),rev:1},q=config(p)
 const dates=Array.from({length:12},(_,j)=>{const m=(fiscal().m+j-1)%12+1;return '<i class="'+(subjects[topic].months.includes(m)?'peak':'')+'">'+m+'</i>'}).join('')
 $('#product').placeholder=subjects[topic].sample
 $('#bookView').innerHTML='<div class="card book">'+cover(p,topic)+'<div><b>'+p.name+'</b>'+hint(subjects[topic].copy)+'<div class="months">'+dates+'</div><small>月別需要　緑は繁忙期</small></div></div>'
 $('#effect').innerHTML=(p.role===2&&p.grade===2?hint('高3は卒業のため、進級継続の対象にはできません。'):'')+group(row('定員',q.seats+'人')+row('開講原価',cash(q.fixed)+' ＋ '+cash(q.unit)+'/人'))
 $('#launch').innerHTML='<div class="bottomline">標準受講料 <b>'+toYen(round(q.fair*10)/10)+'</b> 採算の目安 <b>'+(round(q.fair*10)/10<=q.unit?'原価割れ':Math.ceil(q.fixed/(round(q.fair*10)/10-q.unit))+'人')+'</b></div>'+action(p.role===2&&p.grade===2?'進級継続は高1・高2のみ':'開発　'+q.time+'週間 ・ '+cash(q.dev),'specPreview(true)',g.cash<q.dev||p.role===2&&p.grade===2)
 if(write&&develop(p))done('開発を開始しました',products,1)
}

function sell(id){
 const p=specBy(id),q=config(p)
 if(p.ready>g.week)return sheet(p.name,hint('あと'+(p.ready-g.week)+'週で開発が完了します。'))
 sheet('開講設定','<div class="card book">'+cover(p,p.topic)+'<div><b>'+p.name+'</b>'+row(gradeName(p.grade),p.role?'在校生向け':'外部募集')+'</div></div>'+group(row('受講料',numberAdjust('unit','受講料',round(q.fair*10)/10,.1,.5,30,'sellPreview('+id+')'))+(!p.role?slider('募集期間','span',3,1,8,1,'sellPreview('+id+')','週')+hint('この学年の広告予算から募集期間中だけ振り分けます。通常募集の枠がその分減ります。媒体は開始時に決まります。')+slider('短期講座に回す割合','share',50,0,100,5,'sellPreview('+id+')','%')+opt('募集方法','offer',offers,0,'sellPreview('+id+')'):''))+'<div id="list"></div>','<div id="launch"></div>','lab')
 sellPreview(id)
}
function sellPreview(id,write=false){
 const p=specBy(id),plan={pid:id,unified:true,weeks:p.role?1:val('span'),price:val('unit'),share:p.role?0:val('share')/100,offer:p.role?0:val('offer'),angle:1,budget:0,channels:[0]}
 const selected=mods()
 const valid=g.schools.filter(b=>eligible(plan,b)),pilot=growth().runs.some(r=>r.pid===id&&r.done)
 if(write){const ids=mods();if(!ids.length)return toast('開講する校舎を選んでください');if(launch(plan,ids))done('募集を開始しました',products,2);else toast('試験開講は1校のみです');return}
 $('#list').innerHTML=valid.length?'<h3>開講校 '+(pilot?'（複数選択可）':'（初回は1校）')+'</h3>'+group(valid.map((b,i)=>`<label class="check"><input type="${pilot?'checkbox':'radio'}" class="extra" name="launchSite" value="${b.id}" ${(selected.length?selected.includes(b.id):i===0)?'checked':''}>${place(b.id)}校　${p.role?'在校生のみ':media[gradeChannel(b,p.grade)].name+' 約'+cash(makeRun(plan,b.id).budget)}</label>`).join('')):hint('開講できる校舎がありません。工事・同学年の募集・対象生徒・年度末までの期間を確認してください。')
 const q=config(p),income=plan.price*(plan.offer===2?.85:1)-q.unit
 $('#launch').innerHTML='<div class="bottomline">受講者ごとの粗利 <b>'+toYen(income)+'</b> 固定費 <b>'+cash(q.fixed)+'</b></div>'+action('開講を決定','sellPreview('+id+',true)',!valid.length)
}

const lineItems=[['fee0','高1 月謝'],['fee1','高2 月謝'],['fee2','高3 月謝'],['course','新規向け講座'],['option','在校生向け講座'],['lessons','追加指導料'],['royalty','FCロイヤリティ'],['contractRev','高校受託売上'],['rental','テナント賃料'],['gate','チケット収入'],['sponsor','協賛金・賞金'],['discount','初月割引（控除）'],['sales','売上高',1],['books','教材費'],['assist','非常勤講師費'],['tutorCost','追加指導原価'],['direct','講座原価・体験費'],['deliveryCost','高校受託原価'],['facility','ビル管理・修繕費'],['sports','チーム運営費'],['gross','売上総利益',1],['salary','校舎人件費'],['rent','校舎家賃'],['ad','広告宣伝費'],['pitchCost','受託提案費'],['ops','校舎運営費'],['hr','採用・人事費'],['dev','商品・教材開発費'],['office','本社家賃'],['executive','役員報酬'],['central','事務・教材維持費'],['other','その他の運営費'],['fcSupport','FC運営・支援費'],['amort','校舎のれん償却'],['op','営業利益',1],['siteGain','校舎売却損益'],['fcSale','直営校の譲渡収入'],['stockGain','株式売却損益'],['maFee','買収・統合費'],['subs','子会社損益'],['assetGain','物件・チーム売却損益'],['mortgage','不動産借入利息'],['interest','支払利息'],['setup','開閉校・設立費等'],['profit','税引前損益',1]]

const monthText=m=>(2026+Math.floor((m+3)/12))+'年'+((m+3)%12+1)+'月'
function accounts(id=-1,mode=0,m=-1){
 const db=billMonths(),c=offices(),last=period(),cur=m<0?(last>0&&!db[last]?last-1:last):m,ms=Array.from({length:last+1},(_,i)=>last-i)
 const d=rollup([cur],id),q=rollup([cur-1],id),y=rollup(ms.filter(v=>v<=cur&&Math.floor(v/12)===Math.floor(cur/12)),id)
 const dep=sum(g.plots,l=>l.hold?.paid||l.bid?.paid||0),asset=g.cash+dep+quoted()+liquidHold()+escrowSchools()+goodwill()+bookAssets(),owed=g.debt+mortgages()
 let body=tabs(['損益 PL','資産 BS','資金繰り'],mode,i=>'again('+[id,i,m]+')')
 if(mode===0)body+=financeChart(last,cur,id)+group(opt('集計対象','scope',['全社',...g.schools.map(b=>place(b.id)+'校')],1+g.schools.findIndex(b=>b.id===id),'again([-1,...g.schools.map(b=>b.id)][+this.value],0,'+m+')')+opt('会計月','month',ms.map(monthText),last-cur,'again('+id+',0,'+last+'-this.value)'))+
 kpi(['売上',cash(d.sales)],['営業利益',sg(d.op),tone(d.op)],['税引前',sg(d.profit),tone(d.profit)])+
 hint('単位は万円。'+(db[cur]?.weeks||0)+'週分と選択月の臨時費用を計上。年度は4月始まり。'+(id>=0?'本社共通費は全社に計上。':''))+
 table(['費目','選択月','前月','年度累計'],lineItems.filter(([k,n,h])=>h||d[k]||q[k]||y[k]||['salary','rent','ad'].includes(k)).map(([k,n,h])=>[n,...[d,q,y].map(o=>fmt(o[k]||0))].map(x=>h?'<strong>'+x+'</strong>':x)))
 else if(mode===1)body+=group(row('現預金',cash(g.cash))+row('契約保証金・予約金',cash(dep))+row('株式買付預託金',cash(liquidHold()))+row('校舎買付預託金',cash(escrowSchools()))+row('校舎のれん残高',cash(goodwill()))+row('保有株式の評価額',cash(quoted()))+row('不動産・チームの取得原価',cash(bookAssets()))+row('資産合計',cash(asset))+row('運転資金借入',cash(g.debt))+row('不動産借入',cash(mortgages()))+row('純資産',cash(asset-owed),tone(asset-owed)))+hint('全社の簡易貸借対照表。開校費は契約時に全額費用処理。既存校の買付価格はのれんとして60か月で償却。保有株式は子会社を含め時価評価。売却時に手数料を含む取得原価との差額を損益計上。旧版の保有株は移行時の時価を原価とします。')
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
function market(){
 const c=offices(),n=sum(c.prices,p=>p.n)+totalKids(),our=totalKids()+sum(c.prices,p=>p.owned?p.n:0)
 const list=c.prices.map((p,i)=>({...p,i})).sort((a,b)=>b.n-a.n)
 sheet('株式市場',dealLinks()+tradeDoor()+group(row('自社グループの在籍シェア',pct(our/n))+row('企業価値',cash(value()))+link('創業者持分・SO',percent2(ownership().share),'go(capTable)')+(c.issued?tag('上場済'):hint('創業52週、直営3校以上、本社あり、月間見込が黒字で上場可能。')+action('25%を新株発行　＋'+cash(round(value()/3*.94)),'raiseCash();update()',!c.office||g.schools.length<3||totals().profit<=0||g.week<52)))+
 '<h3>競合企業　シェア ／ 保有比率</h3>'+group(list.map(p=>link(p.name,pct(p.n/n)+' ／ '+(p.owned?'子会社':p.stake+'%'),'go(stock,'+p.i+')')).join('')),'','bank')
}
function fcHome(){
 const x=fcSummary(),sites=fcSites(cityNo)
 sheet('フランチャイズ',kpi(['ロイヤリティ',cash(x.royalty)],['支援費',cash(x.support)],['月益',sg(x.net),tone(x.net)])+
 group(row('支援中 ／ 支援上限',partners().length+' ／ '+fcCapacity()+'校')+partners().map(b=>link(place(b.id)+'校',b.fc.owner.name,'go(franchisePage,'+b.id+')')).join(''))+
 (!offices().office?link('本社設立が必要です','条件','go(hq)'):!steady().length?hint('4週黒字のモデル校が必要です。'):!applicants().length?hint('加盟希望者は'+(8-g.week%8)+'週後に更新します。'):'<h3>新規出店　'+regions[cityNo].name+'</h3>'+group(sites.map(a=>link(a.name,'家賃 '+cash(listings(a.id,false).rent),'go(fcContract,'+a.id+')')).join('')||hint('空き物件はありません。'))) +hint('既存校を移管する場合は校舎から「FCに転換」を選びます。加盟者が家賃・人件費・広告費を負担します。'),'','firm')
}
function franchisePage(id){
 const b=partner(id),f=b.fc
 sheet(place(id)+' FC校',group(row(person(f.owner.name),count(b)+'人')+row('加盟店の運転資金',cash(f.capital))+row('加盟店の月益見込',sg(stats(b).margin-fcIncome(b)))+row('ロイヤリティ '+f.rate+'%',cash(fcIncome(b)))+row('本部支援費',cash(fcCost(b))))+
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
function goals(){
 sheet('経営目標',hint('達成の判定は4週ごと。各目標の条件を同時に満たすと、達成時期が記録されます。')+pathsToGrow.map((title,i)=>group(row('<strong>'+title+'</strong>',tag(venture().awards[i]?venture().awards[i]+'週で達成':'挑戦中'))+ownerTargets(i).items.map(([label,n,t,unit])=>row(label,fmt(n)+' / '+t+unit,n>=t?'pos':'')).join(''))).join(''),'','firm')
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
function hq(){
 const c=offices(),fee=c.office?160:90,n=sum(c.exec),full=n>=c.office*2,tier=Math.min(2,c.office+1),delta=savings(g.schools.length,tier)-savings(g.schools.length,c.office)-officeRent(tier)+officeRent()
 sheet('本社と役員',roomLink()+group(row(c.office?regions[c.base].name+'本社':'本社未設立','家賃 '+cash(officeRent())+'/月')+row('直営校 ／ 黒字実績',g.schools.length+'校 ／ '+steady().length+'校')+row('役員',n+' / '+c.office*2+'名'))+
 (hqReady()?c.office===2?'':group(hint('契約費 '+cash(fee)+'、家賃 月'+cash(officeRent(tier))+'。役員枠は'+tier*2+'名。')+row('管理費削減と賃料による月益増減',sg(delta),tone(delta))+regions.map((r,i)=>g.schools.some(b=>areas[b.id].region===i)||c.base===i?action(r.name+'に'+(c.office?'増床':'本社を設立'),'if(rentHQ('+i+')){visit(offices().hqSite);chime(1);toast("本社を開設しました");root(hq)}',g.cash<fee):'').join('')):hint('直営2校のうち1校で通常授業の4週連続黒字を達成すると、本社を借りられます。'))+
 (managed(0)?opt('出店後の方針','style',strategyNames,c.style,'offices().style=+this.value;save()'):'')+
 officerCards(),'','firm')
}

function financeChart(last,cur,id){
 if(last===0&&!billMonths()[0])return ''
 if(last>0&&!billMonths()[last]&&cur!==last)last--
 const data=Array.from({length:Math.min(last+1,12)},(_,i)=>{const m=Math.max(0,last-11)+i;return {m,...rollup([m],id)}})
 const high=Math.max(1,...data.map(d=>Math.max(d.sales,d.op))),low=Math.min(0,...data.map(d=>d.op)),span=high-low,axis=100*high/span
 const bar=(n)=>'<i class="'+(n<0?'deficit':'')+'" style="top:'+(axis-100*Math.max(0,n)/span)+'%;height:'+100*Math.abs(n)/span+'%"></i>'
 return group('<div class="legend"><i></i>売上高<i></i>営業利益<i></i>営業赤字</div><div class="plottable" style="--axis:'+axis+'%">'+data.map(d=>btn(bar(d.sales)+bar(d.op),'again('+[id,0,d.m]+')',d.m===cur?'active':'',false,monthText(d.m)+' 売上 '+cash(d.sales)+' 営業 '+sg(d.op))).join('')+'</div>'+(data.length===1?row(monthText(last),'単位　万円'):row(monthText(data[0].m),monthText(last))))
}
