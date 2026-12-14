// Trial lessons can be followed directly through the following week's decisions.
const toYen=n=>Math.round(n*10000).toLocaleString('ja-JP')+'円'
function planSummary(b,a=kindOfWork(b)){
 if(!a)return '通常の体験授業'
 const name=a.guest!=null?b.booking.guests[a.guest].name+'さんと面談':subjects[a.topic].name+'の特別授業'
 return (a.auto?'委任中　':'')+name
}
function trialSignal(n){return n>.77?'前向き':n>.50?'検討中':n>.3?'迷いあり':'慎重'}
function assignWork(id,guest,topic){
 const b=school(id)
 if(!b?.booking||g.week!==b.booking.w)return
 if(guest>=0&&!b.booking.guests[guest])return
 const old=g.schools.find(s=>s.id!==id&&visitPlan(s))
 if(old)return confirmIt('今週の予定を変更',hint(place(old.id)+'校の「'+planSummary(old)+'」を取り消して、'+place(id)+'校を担当しますか。'), 'delete school('+old.id+').pitchWork;assignWork('+[id,guest,topic]+')','担当を変更')
 const set=visitPlan(b)
 if(set&&(guest>=0&&set.guest===guest||topic>=0&&set.topic===topic))delete b.pitchWork
 else b.pitchWork={w:g.week,...(guest>=0?{guest}:{topic})}
 chime(4);update()
}
function admissionStart(b){
 const q=b.booking?.guests||[],a=kindOfWork(b)
 return btn(ico('people',23)+'<div><b>今週の体験　'+q.length+'組</b><small>'+(q.length?planSummary(b,a):'先週の入塾結果と問い合わせ')+'</small></div><b>'+(a?'変更':'見る')+'</b>','go(trials,'+b.id+')','tryLink')
}
function peopleGrid(b,guests,x,a){
 const left=x.cap-x.n
 return guests.map((t,i)=>{
  const c=choice(b,t,x,i,a),r=c.rr,n=guests.filter(g=>g.topic===t.topic).length
  const label=c.one?'個別面談':c.matched?'特別授業':'',memo=t.intent===0?'月'+toYen(t.max)+'まで':t.intent===1?'質問する時間がほしい':t.intent===2?subjects[t.topic].name+'を重視':'合格実績を重視'
  return `<div class="visitor ${label?'priority':''}">
   <div class="line"><div>${person(t.name+'さん')}</div>${tag(gradeName(t.i))}<small>${place(t.home)}${t.referred?'・紹介':'から'}</small><b class="${c.odds>.7?'pos':c.odds<.35?'neg':''}">${left<=0?'満席':trialSignal(c.odds)}</b></div>
   <small>${t.paid?media[t.media].name:t.referred?'保護者の紹介':'自然流入'}</small><div class="quote">${wishes[t.topic][t.i]}</div>
   <div class="opposition">${r?logoBox(r.id,brands[r.id]):'独学と比較'}<span>${r?(freeTopic(t,r)?'<b class="neg">無料講座あり</b>　':'')+'月'+toYen(c.look):''}</span></div>
   <div class="opposition"><span>${memo}</span><b class="${c.fee>t.max?'neg':''}">自校 ${toYen(c.fee)}</b></div>
   ${c.module?'<small class="pos">自社教材「'+c.module.name+'」が使えます</small>':''}
   <div class="pair efforts">
    ${btn(c.one&&!a.auto?'面談を取り消す':c.one?'面談を委任中':'この家庭と面談','assignWork('+[b.id,i,-1]+')',c.one?'on':'',left<=0&&!c.one)}
    ${btn(c.matched&&!a.auto?'授業を取り消す':subjects[t.topic].name+' '+n+'組','assignWork('+[b.id,-1,t.topic]+')',c.matched?'on':'',left<=0&&!c.matched)}
   </div></div>`
 }).join('')
}
function outcomeDetail(b){
 const a=b.admissions
 if(!a)return group(hint('体験に来た家庭が、次の週に入塾先を決めます。'))
 const v=a.result,won=v.filter(t=>t.won),gained=won.filter(t=>t.changed),sales=sum(won,t=>t.fee)
 return '<div class="settled"><small>'+stamp(a.w)+'の体験結果　担当 '+a.mode+'</small><b>'+v.length+'組のうち '+won.length+'人が入塾</b><div>新規の契約月謝　'+toYen(sales)+'</div>'+(gained.length?'<strong>特別対応が '+gained.length+'人の決め手に</strong>':'')+'</div>'+
 v.slice().sort((a,b)=>b.changed-a.changed).map(t=>
 '<div class="visitor">'+row('<b>'+t.name+'さん</b>　'+gradeName(t.i)+'・'+subjects[t.topic].name,t.won?'入塾　'+toYen(t.fee):t.winner===-1?'見送り':brands[t.winner]+'へ',t.won?'pos':'neg')+
 (t.via>=0?tag(media[t.via].name):'')+'<div class="quote">'+t.reason+'</div>'+
 (t.changed?tag('特別対応が決め手'):t.won?'':btn(t.winner===-1?'集客を見直す':brands[t.winner]+'を調べる',t.winner===-1?'go(marketing,'+b.id+')':'go(rival,'+[b.id,t.winner]+')','micro'))+'</div>'
 ).join('')+hint('通常授業の新規契約。PLには週ごとに月謝を按分して計上します。')+
 group(link('校舎別の損益','PL','go(accounts,'+b.id+')','bank')+link('駅のシェア','競合比較','go(district,'+b.id+')','map'))
}
function trials(id,tab=0){
 const b=school(id)
 if(!b||b.build)return network()
 const x=stats(b),v=b.booking?.guests||[],a=kindOfWork(b),last=b.admissions?.result||[],won=last.filter(t=>t.won)
 const remaining=x.cap-x.n
 const more=g.journal.find(t=>t.w===g.week&&t.hot&&!(t.page==='invites'&&!leadAt(t.args[0]))&&!(t.page==='tender'&&school(t.args[0])?.pitch?.entered!=null)&&!['opening','school'].includes(t.kind)&&t.page!=='trials')
 let html=tabs(['今週の体験 '+v.length+'組','先週の結果'+(last.length?' '+won.length+' / '+last.length:'')],tab,i=>'again('+[id,i]+')')
 if(more&&!(more.page==='lotNews'&&b.weeks===0))html+=link(ico('mail',17)+' '+more.title,'確認','openStory('+g.journal.indexOf(more)+')')
 if(!tab){
  const rivalOffer=promotion(b)
  if(rivalOffer){
   const s=rivalOffer.special
   html+=btn('<b>'+brands[rivalOffer.id]+'が'+subjects[s.topic].name+'講座を無料に</b><small>あと'+(s.until-g.week)+'週。こちらも同じ科目の体験授業で対抗できます。</small>','go(rival,'+[b.id,rivalOffer.id]+')','counter')
  }
  if(g.introductions?.source===id&&more?.page!=='invites')html+=inviteLink(g.introductions)
  if(!remaining)html+=group(row('満席です','在籍 '+x.n+'人')+link('講師の増員','担当枠を確認','go(staff,'+id+')')+link('新しい校舎を探す','物件比較','go(properties)'))
  else if(v.length){
   const topics=subjects.map((s,k)=>({k,title:s.name,n:v.filter(q=>q.topic===k).length})).filter(t=>t.n).sort((a,b)=>b.n-a.n)
   html+='<div class="trialOptions"><div class="line"><b>特別授業を開く</b><small>'+ (delegated(b)&&b.autoVisit!==false?'校舎で委任中':'創業者は全校で週1コマ')+'</small></div><div class="topics">'+topics.map(o=>btn('<span>'+o.title+'</span><b>'+o.n+'組</b>','assignWork('+[id,-1,o.k]+')',a?.topic===o.k?'chosen':'')).join('')+'</div><div class="visitTip">同じテーマの全員に教えるか、下の名簿から1組に絞って面談できます。</div></div>'
  }
  else html+=group(hint('今週の体験予約はありません。広告の配分や月謝を見直せます。')+link('学年別の募集','見直す','go(marketing,'+id+')','ad'))
  html+=peopleGrid(b,v,x,a)
  html+=group(link('学年別の月謝','変更','go(pricing,'+id+')','cash')+link('短期講座の開発','教材をつくる','go(products,1)','lab')+link('校舎長への委任',companyRole(b),'go(leadership,'+id+')','firm'))
  html+=hint('個別面談は担当講師の疲労＋4。特別授業は＋7で、同じ学年とテーマの教材が完成済みなら効果が上がります。通常の体験授業のままでも募集は続きます。')
 }else html+=outcomeDetail(b)
 const preview=v.map((t,i)=>choice(b,t,x,i,a).odds)
 const summary='<div class="visitPlan">'+row(planSummary(b,a),'空席 '+remaining+'人')+
 '<small>入塾見込 '+fmt(Math.min(remaining,sum(preview)))+'人　講師疲労 '+round(b.fatigue)+(a?' （今回 ＋'+workFatigue(a)+'）':'')+'</small></div>'
 sheet(place(id)+'校の体験授業',html,tab?action('今週の予約を見る','again('+id+',0)'):summary+action('翌週へ進んで結果を見る','tick(1)'),'school')
}
function ownerBrief(b){
 const a=b.admissions,visitors=b.booking?.guests||[],p=kindOfWork(b)
 const won=a?.result.filter(t=>t.won)||[],decisive=a?.result.find(t=>t.changed),lost=a?.result.find(t=>!t.won&&t.winner!==-1)
 const v=visitors.find(t=>t.intent===2)||visitors[0]
 let body=p?planSummary(b,p):v?gradeName(v.i)+' '+v.name+'さん「'+wishes[v.topic][v.i]+'」':'集客の見直しと先週の結果'
 if(!v&&(decisive||lost))body=decisive?decisive.name+'さんが特別対応で入塾':lost.name+'さんは'+brands[lost.winner]+'へ'
 const history=a?'前週入塾 '+won.length+'人':place(b.id)+'校 開校'
 return {title:history+'　体験予約 '+visitors.length+'組',body}
}
function inviteLink(l){
 const placeText=place(l.target)+'の紹介 '+l.list.length+'組'
 return link(placeText,'残り'+(l.until-g.week)+'週','go(invites,'+l.target+')','people')
}
function inviteMap(id){visit(id);root(invites,id)}
function invites(target){
 const l=leadAt(target)
 if(!l)return district(target)
 const from=school(l.source),b=networkSchool(target),expense=fieldVisitCost(l)
 const lots=lotsOf(target)
 const a=grades.map(i=>l.list.filter(t=>t.i===i).length)
 const families=subjects.map((s,i)=>[s.name,l.list.filter(t=>t.topic===i).length]).filter(t=>t[1]).sort((a,b)=>b[1]-a[1])
 sheet(place(target)+'の保護者から紹介', '<div class="settled"><small>'+place(l.source)+'校の'+l.advocate+'さんから</small><b>'+place(target)+'で体験希望 '+l.list.length+'組</b><div>あと'+(l.until-g.week)+'週　'+a.map((n,i)=>gradeName(i)+' '+n+'組').join('　')+'</div></div>'+
 group(hint('直近18週で'+place(target)+'から'+place(l.source)+'校に'+l.base+'人が入塾。口コミで、地元の保護者から新しく見学の希望が届きました。')+families.map(([s,n])=>row(s,n+'組')).join(''))+
 (b?group(row(place(target)+'校',b.build?'開校まで'+b.build+'週':'開校済み')+hint(b.build>l.until-g.week?'工事が間に合わず、紹介を受けられません。':'期限までに開校すれば、全組が地元の校舎を体験します。')):
 '<h3>地元で受け入れる</h3>'+hint('8週の期限内に開校すると体験予約が入ります。通学が近い分、出張時より入塾しやすくなります。')+
 group(lots.map(o=>link(unitLabel(o.big)+'　'+(o.hold?'予約済み':o.offer?brands[o.offer.i]+'が入札中':occupant(o)?'入居中':'募集'),cash(listings(target,o.big).rent)+'/月','scout('+[target,o.big,from?.course||0]+')')).join('')+link('駅前の様子','街を見る','visit('+target+')','map'))+
 '<h3>出張体験会を開く</h3>'+group(row(place(l.source)+'校の講師を派遣','疲労 ＋8')+hint('今週の体験に'+l.list.length+'組を追加。入塾後は'+place(l.source)+'校に通います。費用は同校の広告費に計上。入塾の保証はありません。')+
 action('出張体験会　'+cash(expense),'fieldWork('+target+')',!from||g.cash<expense||!from?.booking||count(from)>=stats(from).cap)))+
 hint('どちらも選ばずに期限を過ぎると、ほかの塾が生徒を集める可能性があります。'),link('手元資金 '+cash(g.cash),'資金繰りを見る','go(accounts,-1,2)','bank'))
}
function fieldWork(id){
 const l=leadAt(id)
 if(!l)return
 confirmIt(place(id)+'に出張',hint(cash(fieldVisitCost(l))+'を支払い、'+l.list.length+'組全員を'+place(l.source)+'校の今週の体験に加えます。新校舎への紹介は終了します。'),'if(holdSession('+id+')){visit('+l.source+');root(trials,'+l.source+')}','体験会を開催')
}

