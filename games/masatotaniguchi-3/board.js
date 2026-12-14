// All comparisons use the current local pool and the same monthly budget.
function adEstimate(b,i,f,ch){
 const spend=gradeAd(b,i)*(1-shares(b,i))
 const other=f.total-f.pull,base=f.natural,scale=f.factor
 const visits=p=>f.pool*clamp(p*scale/(other+p*scale)/.55,.008,.98)
 const incremental=Array.from({length:8},(_,k)=>{
  const a=sum(flight(b,i,k+1,ch,spend)),off=sum(flight(b,i,k+1,ch,0))
  return visits(base+a)-visits(base+off)
 })
 return {weeks:incremental,total:sum(incremental),spend}
}
function adBars(v,max){
 return '<span class="barSeries" aria-hidden="true">'+v.map(n=>'<i style="height:'+Math.max(5,n*100/Math.max(.01,max))+'%;opacity:'+(n?.95:.12)+'"></i>').join('')+'</span>'
}
function currentDraft(id){
 const b={...school(id)}
 splitAd(b,grades.map(i=>val('ad'+i)));b.outlets=grades.map(i=>val('media'+i))
 return b
}
function compareMedia(id,i){
 const b=currentDraft(id),f=stats(b).funnel[i],ch=b.outlets[i]
 const choices=media.map((_,k)=>adEstimate(b,i,f,k)),max=Math.max(...choices.flatMap(t=>t.weeks))
 dialog.innerHTML='<h2>'+gradeName(i)+'の媒体比較</h2>'+hint('通常募集 月'+cash(choices[0].spend)+'。新しく出す広告で今後8週に増える体験予約の目安です。各棒が1週分。')+
 choices.map((v,k)=>btn(row('<b>'+media[k].name+'</b>',mediaWindow(k))+'<div class="histo">'+adBars(v.weeks,max)+'<b>＋'+v.total.toFixed(1)+'組</b></div><small>'+mediaPitch[k]+'</small>','pickChannel('+[id,i,k]+')','mediumPick '+(k===ch?'chosen':''))).join('')+
 hint('現在の需要と価格を固定した試算です。入塾数は、面談・月謝・他校の動きでも変わります。')+btn('変更せずに戻る','dialog.close()','ghost')
 dialog.showModal()
}
function pickChannel(id,i,k){dialog.close();$('#media'+i).value=k;reach(id)}
function adCard(b,i){
 const id=b.id,grade=gradeName(i)
 return group(row('<b style="color:'+gradeColor[i]+'">'+grade+' ・ '+b.kids[i]+'人</b>',numberAdjust('ad'+i,grade+'の広告費',gradeAd(b,i),.5,0,80,'reach('+id+')'))+
 '<input type="hidden" id="media'+i+'" value="'+gradeChannel(b,i)+'">'+btn('<span id="target'+i+'"></span><b>比較・変更</b>','compareMedia('+[id,i]+')','channelLink')+
 '<div id="timing'+i+'"></div>')
}
function gradeWatch(b){
 const f=april([b])
 return kpi(['月謝合計',cash(f.total)],['高3の売上比',pct(f.now[2]/(f.total||1))],['進級後',cash(f.future)])+
 group('<h3>卒業まであと'+(52-fiscal().k)+'週間</h3>'+table(['学年','現在','月謝売上','4月の在籍'],grades.map(i=>[gradeName(i),b.kids[i]+'人',cash(f.now[i]),'約'+round(f.keep[i])+'人']))+row('進級後の月謝売上の差',sg(f.future-f.total),tone(f.future-f.total))+hint('高3全員の卒業と高1・2の継続率を織り込み、新規入塾ゼロで試算。高3に予算を集中すると、春に月謝収入が落ち込むことがあります。'))+
 link('この駅のシェア','競合との比較','go(district,'+b.id+')','hat')
}
function campaignResults(b){
 const data=channelReport(b),past=(b.adHistory||[]).slice(-13)
 const unknown=past.flatMap(t=>t.data).filter(v=>v.ch==null)
 if(unknown.length)data.push({cost:sum(unknown,v=>v.spend),visits:sum(unknown,v=>v.paid||0),joins:sum(unknown,v=>v.admit||0)})
 const spent=sum(data,r=>r.cost),short=sum(past,v=>sum(v.data,t=>t.short||0))
 return '<h3>直近'+past.length+'週の広告費</h3>'+kpi(['通常募集',cash(spent)],['短期講座',cash(short)],['合計',cash(spent+short)])+
 table(['通常募集','広告費','体験','入塾','獲得単価'],data.map((r,i)=>[media[i]?.name||'媒体不明',cash(r.cost),r.visits+'組',r.joins+'人',r.joins?cash(r.cost/r.joins):'—']))+
 hint('体験と入塾は来校のきっかけになった広告に集計。過去の広告からも来校があるので、出稿した週と結果が出る週はずれます。'+(unknown.length?'旧版に媒体の記録がない出稿は「媒体不明」に含めました。':'') )+
 table(['学年','広告費','体験','入塾','獲得単価'],grades.map(i=>{
   const s=past.map(v=>v.data[i]),cost=sum(s,d=>d.spend),n=sum(s,d=>d.admit)
   return [gradeName(i),cash(cost),sum(s,d=>d.paid)+'組',n+'人',n?cash(cost/n):'—']
  }))+
 link('短期講座の収支','講座別','go(products,2)','lab')+link('校舎の損益計算書','PL','go(accounts,'+b.id+')','bank')
}
function marketing(id=firstSchool(),tab=0){
 const b=school(id)
 if(!b)return firstMsg('集客','ad')
 const sub=tabs(['広告配分','媒体実績','卒業予測'],tab,i=>'again('+[id,i]+')')
 let html=schoolTabs(id)+sub
 if(!tab)html+=(g.climate?.until>g.week?hint(g.climate.title+'　'+gradeName(g.climate.grade)+'需要 '+pct(g.climate.effect)+'（あと'+(g.climate.until-g.week)+'週）'):'')+
 (b.pitch?link(localSchool(id)+'の公募','募集条件','go(tender,'+id+')','hat'):'')+
 '<div id="adShare"></div>'+grades.map(i=>adCard(b,i)).join('')+
 hint('反応は通常募集の予測。現在の需要を固定した8週分です。広告費を手動で決めると、この校舎の広告は委任から外れます。')
 else html+=tab===1?campaignResults(b):gradeWatch(b)
 sheet(place(id)+'校の集客',html,tab?'':'<div id="reach"></div>'+action('この広告予算に決定','reach('+id+',true)'),'ad')
 if(!tab)reach(id)
}
function reach(id,write=false){
 const b=currentDraft(id),x=stats(b)
 const short=sum(grades,i=>gradeAd(b,i)*shares(b,i))
 $('#adShare').innerHTML=group(row('通常募集　'+cash(b.ad-short)+' / 月','短期講座　'+cash(short)+' / 月')+hint('月の予算はひとつ。短期講座の募集に回した分だけ通常募集が減ります。'))
 $('#reach').innerHTML='<div class="bottomline">広告月額 <b>'+cash(b.ad)+'</b> 卒業まで <b>'+(52-fiscal().k)+'週</b></div>'
 for(const i of grades){
  const ch=b.outlets[i],r=adEstimate(b,i,x.funnel[i],ch),p=promoAt(b.id,i)
  $('#target'+i).textContent=media[ch].name+'　'+mediaWindow(ch)
  $('#timing'+i).innerHTML=hint(mediaPitch[ch])+
   (p?row('短期 '+media[p.channels[0]].name+'に'+pct(p.share),'通常 月'+cash(r.spend)):'')+
   (b.build?hint('工事中の反応は開校時の予約に繰り越します。'):row('新規出稿による予約増 / 8週','約'+r.total.toFixed(1)+'組'))+
   (g.market[id].some(t=>campaigning(t,i))?tag(gradeName(i)+'の広告競争が激化','warn'):'')
 }
 if(write){Object.assign(school(id),{ad:b.ad,split:b.split,outlets:b.outlets,lockAds:true});done('広告予算を保存しました',marketing,id)}
}

function movementPanel(b,compact=false){
 if(!b||b.build||b.fc||!b.weeks)return ''
 const x=stats(b),next=grades.map(i=>({i,...transferRisk(b,i,x)})).sort((a,b)=>b.rate-a.rate)[0]
 const recent=(b.moves||[]).filter(t=>t.w>g.week-13)
 if(compact)return next.rate>=.03?link(gradeName(next.i)+'に転塾の兆し',next.why,'go(district,'+b.id+')','people'):''
 if(!recent.length&&next.rate<.015)return ''
 return group(row('直近13週の転塾',sum(recent,t=>t.n)+'人','neg')+
 (next.rate>=.015?hint(gradeName(next.i)+'が'+brands[next.r.id]+'を検討中。理由は'+next.why+'。運営で「在校生指導」を選ぶと転塾を抑えられます。'):'')+
 recent.slice(0,3).map(t=>row(gradeName(t.i)+' '+t.n+'人　'+brands[t.who],t.why)).join('')+
 link('指導の優先順位を調整する',priority[weeklyFocus(b)],'go(branch,'+b.id+',3)'))
}
function rivalFocus(r){
 return group(row('定員',rivalCap(r)+'人'+(r.annex?'　増床済み':''))+breakdown({kids:rollClass(r)})+
 (r.push?.until>g.week?row(gradeName(r.push.grade)+'に広告を増額','月＋'+cash(r.push.extra)+'・残り'+(r.push.until-g.week)+'週','neg'):'')+
 (r.schoolDeal?.until>g.week?row('高校の受託授業',gradeName(r.schoolDeal.grade)+'・残り'+(r.schoolDeal.until-g.week)+'週'):'')+
 (r.until?row('賃料 ／ 更新まで',cash(r.rent)+' ／ '+(r.until-g.week)+'週'):''))
}
function dealLinks(){
 const q=mandate()
 return (q?link(brands[q.i]+'の買収交渉',q.stage===1?'回答まで'+(q.due-g.week)+'週':'進行中','go(stock,'+q.i+')','clock'):'')+
 offices().prices.map((p,i)=>p.integration&&p.integration.stage!==2?link(p.name+'の統合',p.integration.stage?'進行中':'方針を決定','go(stock,'+i+')','firm'):'').join('')
}
function stock(i){
 const p=offices().prices[i],q=mandate(),d=diligence(i)
 const holdingsInfo=group(row('株式1%の価格',cash(p.quote))+spark(p.history)+row('時価総額',cash(100*p.quote))+row('当社持分',p.stake+'%')+(p.stake?row('保有分の評価損益',sg(p.stake*p.quote-(p.basis??p.stake*p.quote))):'')+row('手元資金',cash(p.buffer))+row('主力学年',gradeName(profiles[i][3]))+hint(profiles[i][1]))
 const snapshot=kpi(['校舎',p.sites+'校'],['在籍',p.n+'人'],['月益',sg(p.profit),tone(p.profit)])
 const controls=p.owned?integrationPanel(i):q?.i===i?negotiationPanel(q):
 group(row('今週の売買枠',tradeRoom(p)+'% / 10%')+
 [1,10].map(n=>'<div class="pair">'+btn(n+'% 売却','placeTrade('+[i,-n]+')','ghost',p.stake<n||tradeRoom(p)<n)+action(n+'% 購入','placeTrade('+[i,n]+')',tradeRoom(p)<n||p.stake+n>49||g.cash<tradePrice(p,n))+'</div>').join('')+hint('手数料1.5%。一度に多く買うと翌週以降の株価が上がりやすくなります。市場で取得できる上限は49%です。'))+
 group(row('完全子会社化','本社 ＋ 持分20%以上')+hint('相手の回答まで2週。回答期限は3週。合意後の決済までさらに2週かかります。')+action('買収条件を試算','go(offerDesk,'+i+')'))
 const rows=holdings(i).sort((a,b)=>a.net-b.net)
 sheet(p.name,snapshot+controls+holdingsInfo+
 group(row('平均月益（最大52週）',sg(d.trailing))+row('赤字校 ／ 自社と同じ駅',d.troubled+'校 ／ '+d.shared+'校')+row('次の13週に契約更新',d.spread+'校')+row('卒業予定の高3',d.senior+'人'))+
 '<h3>校舎別の月益</h3>'+group(rows.map(h=>link(place(h.id)+'校　'+h.r.n+'人',sg(h.net),'go(rival,'+[h.id,i]+')')).join('')||hint('営業中の校舎なし')),'','bank')
}
function placeTrade(i,n){
 const cost=tradePrice(offices().prices[i],n)
 confirmIt(brands[i]+'の株式',row(n>0?'手数料込の支払':'手数料控除後の入金',cash(Math.abs(cost)))+row('売買後の現金',cash(g.cash-cost)), 'if(trade('+[i,n]+'))update()',Math.abs(n)+'%'+(n>0?'購入':'売却'))
}
function offerDesk(i){
 const p=offices().prices[i],d=diligence(i)
 if(p.owned||mandate()?.i===i)return stock(i)
 sheet('買収条件の検討',group(row(logoBox(i,p.name),p.sites+'校')+row('既に保有',p.stake+'%')+row('買い取る株式',(100-p.stake)+'%')+row('1%あたりの時価',cash(p.quote))+
 slider('時価への上乗せ率','premium',30,5,100,5,'previewBid('+i+')','%')+hint('収益力と先方の余裕資金から、希望は時価＋'+Math.max(0,d.vote-6)+'〜'+(d.vote+10)+'%と推定。先方の希望を12ポイント超下回ると交渉を断られます。対抗馬の提示が当社を24%超上回る場合も失注します。'))+
 '<div id="priceCard"></div>'+
 group(row('赤字の校舎',d.troubled+'校')+row('重複する商圏',d.shared+'駅')+row('統合の管理能力',d.capacity+'校分')+row('独立運営時の追加退塾リスク',pct(d.stress))+
 hint('統合費は契約移管・赤字校対応・物件更新を含みます。決済時にも残高を審査します。運営・人事役員がいれば統合時の負荷を軽くできます。')),'<div id="submitPrice"></div>','bank')
 previewBid(i)
}
function previewBid(i){
 const amount=val('premium'),q=evaluateBid(i,amount),remain=q.remain-q.expense
 const years=q.trailing>0?(q.funds+q.expense+q.fee)/(q.trailing*12):Infinity
 $('#priceCard').innerHTML=group(row('1%あたりの提示',cash(q.price))+row('買付預託金',cash(q.funds))+row('調査費（返金なし）',cash(q.fee))+row('統合費の見込',cash(q.expense))+row('必要な運転資金',cash(q.reserved))+
 row('決済後の現金見込',sg(remain),tone(remain-q.reserved))+row('今回の投資回収目安',Number.isFinite(years)?years.toFixed(1)+'年':'赤字のため算定不可')+hint('これまでの平均月益が続くと仮定。既に保有する株の取得費と統合後の退塾は含みません。'))
 $('#submitPrice').innerHTML=(q.reason?hint(q.reason):'')+action('買収を提案する','if(propose('+[i,amount]+'))done("買付資金を預託しました",stock,'+i+')',!!q.reason)
}
function negotiationPanel(q){
 const d=diligence(q.i),extra=Math.max(0,Math.ceil((q.ask||q.price)*(100-q.stake))-q.funds)
 return group(row(tag(['相手の審議中','最終回答待ち','決済待ち'][q.stage]),'残り '+(q.due-g.week)+'週')+row('1%あたりの提示額',cash(q.price))+row('預託済み',cash(q.funds))+
 (q.stage===1?(q.alternate>=0?row(brands[q.alternate]+'の提示',cash(q.counter)):'')+row('合意条件 / 1%',cash(q.ask))+row('追加の預託',cash(extra))+row('統合費・運転資金',cash(d.reserved+d.expense))+
 hint('合意後は撤回できません。2週後の決済までに資金が不足した場合や株価が提示額を6%超えて上昇した場合は不成立です。')+action(g.cash>=extra+d.reserved+d.expense?'合意して決済へ':'追加資金が不足','if(reviseBid())update()',g.cash<extra+d.reserved+d.expense):hint(q.stage===2?'決済まで運転資金を確保してください。':'相手の回答を待っています。買付期間中は株式売買を停止します。'))+
 (q.stage!==2?btn('交渉を打ち切る','withdrawBid('+q.i+')','ghost'):''))
}
function withdrawBid(i){
 const q=mandate()
 if(!q||q.i!==i||q.stage===2)return
 confirmIt('買収を取り下げますか',hint('預託金'+cash(q.funds)+'を回収します。調査費'+cash(q.fee)+'は戻りません。8週間は再提案できません。'),'abandon("当社が撤回しました。");update()','撤回する')
}
function integrationPanel(i){
 const p=offices().prices[i],t=p.integration
 if(!t)return hint('完全子会社。損益は全社PLに合算します。')
 if(!t.stage)return '<h3>統合方針を選択　残り'+(t.due-g.week)+'週</h3>'+hint('統合期は13週。追加退塾のリスクと、その後の毎月の損益が変わります。期限を過ぎると独立運営を選びます。')+
 policies.map((name,k)=>{
  const x=policyTerms(i,k)
  return group(row('<b>'+name+'</b>','一時費用 '+cash(x.cost))+row('追加退塾の見込',pct(x.risk))+row('統合後の月益変化',sg(x.net),tone(x.net))+action('この方針で進める','if(adoptPolicy('+[i,k]+'))update()',x.cost>0&&g.cash<x.cost))
 }).join('')
 return group(row(policies[t.policy],t.stage===2?'統合完了':'あと'+(t.until-g.week)+'週')+row('統合に伴う追加退塾',t.lost+'人')+row('統合後の月益変化',sg(t.net))+link('子会社損益','全社PL','go(accounts)'))
}


function roomLink(){
 if(!offices().office)return g.schools.length>=2?hint('本社を設立すると「経営会議」で学校法人からの公募に参加できます。'):''
 const a=boardBook()
 return link('経営会議',a.open.length?'公募 '+a.open.length+'件':a.active.length?'受託中 '+a.active.length+'件':'事業別の採算','go(directorRoom)','firm')
}
function directorRoom(){
 if(!offices().office)return hq()
 const a=boardBook(),list=g.schools.map(b=>({b,x:stats(b)}))
 const sorted=list.sort((a,b)=>a.x.margin-b.x.margin)
 const alert=sorted.filter(t=>t.x.margin<0)
 const senior=april(g.schools)
 sheet('経営会議',decisionButton()+dealLinks()+tradeDoor()+investmentLink()+
 kpi(['直営月益',sg(sum(list,t=>t.x.margin))],['FC月益',sg(fcSummary().net)],['子会社月益',sg(subProfit())])+
 hint('通常授業の見込。高校受託、短期講座、追加指導、本社共通費は含みません。')+
 '<h3>学校法人からの公募</h3>'+
 (a.open.length?group(a.open.map(o=>link(o.name,(o.bid?'提出済み':'上限'+cash(o.max))+'・'+(o.due-g.week)+'週','go(tenderDesk,'+o.id+')')).join('')):hint(regions.some((_,r)=>localTeams(r).length>=2)?'次の公募まで約'+Math.max(1,a.next-g.week)+'週。':'同じ都市圏で直営2校が開校すると、高校の授業を一括で受託できます。'))+
 a.active.map(t=>group(row('<b>'+t.name+'</b>',tag('あと'+(t.end-g.week)+'週'))+row(subjects[t.topic].name+'・'+gradeName(t.grade),delivery[t.k])+row('累計入金 ／ 直接費',cash(t.receipts)+' ／ '+cash(t.spent))+
 row('評価 ／ 成果条件',(g.week===t.start?'—':(t.points/(g.week-t.start)).toFixed(1))+' ／ '+t.target+'点')+row('最終週の成果報酬',cash(t.fee*.35))+
 t.sites.map(id=>school(id)?link(place(id)+'校の負荷','週＋'+t.load+'時間','go(branch,'+id+',3)'):row(place(id)+'校','担当校がありません','neg')).join('')+
 (t.k===2?'':btn('専任チームに切り替える','reinforce('+t.id+')','ghost',g.cash<t.size*8)))).join('')+
 '<h3>直営校の採算　赤字 '+alert.length+'校</h3>'+group(row('進級後の月謝差',sg(senior.future-senior.total),tone(senior.future-senior.total))+
 sorted.map(({b,x})=>link(place(b.id)+'校　'+count(b)+'人',sg(x.margin)+'/月','go(branch,'+b.id+',2)')).join(''))+
 group(link('運営を役員に任せる','本社','go(hq)','firm')+link('直営校を加盟店に移管','FC','go(fcHome)','hat')+link('競合・株式・買収','市場','go(market)','bank'))+
 (a.history.length?'<h3>高校受託の記録</h3>'+a.history.map(t=>group(row(t.name,sg(t.net),tone(t.net))+row(stamp(t.week),t.result)+hint(t.detail))).join(''):''),'','firm')
}
function reinforce(id){
 const t=boardBook().active.find(v=>v.id===id)
 if(!t)return
 confirmIt('専任講師を手配',row('一時費用',cash(t.size*8))+row('週の原価',cash(t.per)+' から '+cash(3.6*t.size))+hint('各校の負荷は週1.5時間まで下がります。残り期間の授業評価に反映されます。'),'if(outsource('+id+'))update()','手配する')
}
function tenderDesk(id){
 const o=boardBook().open.find(v=>v.id===id)
 if(!o)return directorRoom()
 const teams=localTeams(o.region).sort((a,b)=>stats(b).quality-stats(a).quality)
 const desc=group(row(regions[o.region].name+'・'+gradeName(o.grade),subjects[o.topic].name)+row('見積上限 ／ 期間',cash(o.max)+' ／ '+o.duration+'週')+row('必要な直営校',o.size+'校')+row('競合',o.rival<0?'なし':brands[o.rival])+row('審査まで',o.due-g.week+'週')+hint('契約額の65%は毎週分割で入金。授業評価の平均が'+o.target+'点以上なら最終週に35%を追加で受け取れます。'))
 if(o.bid)return sheet(o.name,desc+group(row('提出済みの見積',cash(o.bid.fee))+row('自社の審査点',o.bid.score+'点')+hint(o.bid.sites.map(place).join('・')+'校が担当。'+delivery[o.bid.k]+'で提案済みです。')),'','firm')
 const buttons=teams.map((b,k)=>'<label class="check"><input type="checkbox" class="assignment" value="'+b.id+'" '+(k<o.size?'checked':'')+' onchange="estimateContract('+id+')">'+place(b.id)+'校　品質'+round(stats(b).quality)+'・疲労'+round(b.fatigue)+'</label>').join('')
 sheet(o.name,desc+group(slider('見積総額','proposal',round(o.max*.85),Math.floor(o.max*.6),o.max,1,'estimateContract('+id+')')+
 opt('人員配置','staffing',delivery,1,'estimateContract('+id+')')+buttons)+
 '<div id="offerMath"></div>'+hint('値下げ、担当校の指導品質、評判、同じ学年・科目の開発済み教材が選考に影響。提案費は落選しても戻りません。担当校を閉じるかFCに移すと、担当分の評価がゼロになります。'),'<div id="fileQuote"></div>','firm')
 estimateContract(id)
}
function estimateContract(id,write=false){
 const o=boardBook().open.find(v=>v.id===id)
 const ids=[...document.querySelectorAll('.assignment:checked')].map(e=>+e.value),k=val('staffing'),fee=val('proposal')
 if(write){if(fileBid(id,ids,fee,k))done('提案書を提出しました',directorRoom);else toast('条件を確認してください');return}
 const q=bidTerms(o,ids,fee,k),bad=q.net-fee*.35
 $('#offerMath').innerHTML=group(row('提案費 ／ 受託後の週原価',cash(q.prep)+' ／ '+cash(q.per))+
 row('担当校の負荷','各校 週＋'+q.load+'時間')+row('成果達成時の直接損益',sg(q.net),tone(q.net))+row('未達時の直接損益',sg(bad),tone(bad))+
 hint(q.lesson?'対象科目の教材あり。審査点＋10、授業評価＋5。':'対象科目の教材なし。担当校の講師が疲れると既存の授業にも影響します。'))
 $('#fileQuote').innerHTML=action(q.valid?'審査見込 '+q.score+'点で提案する':ids.length!==o.size?o.size+'校を選択してください':'資金不足','estimateContract('+id+',true)',!q.valid)
}

