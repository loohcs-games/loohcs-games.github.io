const routines=['通常','集客','体験','在校生'],values=['月謝','指導力','講座']
function leaders(){return [...g.schools,...partners()].filter(b=>competition(b).lead)}
function linksInfo(id){
 const list=champions(id)
 if(!list.length)return ''
 return info('近隣の首位校　'+list.map(b=>areas[b.id].name).join('・')+'<br>開校後13週は問い合わせ ＋'+Math.min(48,24*list.length)+'%分')
}
function liveSchool(){
 return school(sel)||school(g.follow)||g.schools[0]
}
function nextAim(b,x,r){
 const k=b.before
 if(k&&!k.proven&&b.proven)return ['分校を開けます','4週連続の黒字を達成','replicate('+b.id+')',1]
 if(k&&!k.lead&&r.lead)return ['駅の首位を獲得','近隣の候補地を見る','territory()',1]
 if(x.n>=x.cap)return ['満席 '+x.n+'人',x.cap<b.cap?'講師を増やす':'分校の候補を探す',x.cap<b.cap?'staff('+b.id+')':'locations()',1]
 if(b.fatigue>55)return ['疲労 '+round(b.fatigue)+'/100','講師の配置を見直す','staff('+b.id+')',1-b.fatigue/100]
 if(x.margin<=0)return ['黒字まで約'+Math.max(1,x.breakEven-x.n)+'人','在籍 '+x.n+' / '+x.cap+'人','pulseInfo('+b.id+')',x.n/Math.max(1,x.breakEven)]
 if(!b.proven)return ['黒字 '+(b.streak||0)+' / 4週','達成で分校のモデルに','growthPlan()',(b.streak||0)/4]
 if(r.lead||!r.top)return ['駅内 '+r.rank+'位',r.top?'2位と'+(x.n-r.top.n)+'人差':'近隣の出店を検討','territory()',1]
 return ['駅内 '+r.rank+'位',brands[r.near.id]+'まであと'+r.gap+'人','territory()',x.n/(r.near.n+1)]
}
function guestLine(b,x){
 const q=b.guests||[],open=Math.max(0,x.cap-x.n)
 if(!open)return '満席。新規の受け入れは空席次第です'
 if(!q.length)return '問合せ見込 '+fmt(x.leads)+'件　／　入塾見込 '+fmt(x.expected)+'人'
 const byGrade=grades.map(i=>q.filter(v=>v.i===i).length)
 const likely=sum(q,v=>convertChance(b,v,x))
 return '体験 '+q.length+'組　'+byGrade.map((n,i)=>n?gradeName(i)+'×'+n:'').filter(Boolean).join(' ')+'　入塾見込 '+fmt(Math.min(open,likely))+'人'
}
function pulseFloat(){
 const b=liveSchool()
 if(!b)return ''
 if(allBranches().length>1)return `<section class="weekCard folded"><button onclick="operations()"><strong>${brandName()}　${allBranches().length}校</strong><small>直営の追加粗利 ${sign(sum(g.schools,b=>b.session?.net||0))}</small></button><button class="operate" onclick="operations()">全校</button></section>`
 const h=b.path?.at(-1),r=competition(b),x=stats(b)
 return `<section class="weekCard folded"><button onclick="selectArea(${b.id})"><span><strong>${areas[b.id].name}校</strong>　${h?'入塾 '+h.joined+'　退塾 '+h.left:'在籍 '+x.n+'人'}</span><small>${b.guests?.length?'体験予約 '+b.guests.length+'組　':r.lead?'在籍首位　':'駅内 '+r.rank+'位　'}月間利益 ${sign(x.margin)}</small></button><button class="operate" onclick="selectArea(${b.id})">方針</button></section>`
}
function branchPulse(b){
 const x=stats(b),r=competition(b),h=b.path?.at(-1),id=b.id
 const [goal,more,action,fraction]=nextAim(b,x,r)
 const move=h?.visits?'体験 '+h.visits+'組中'+h.wins+'組入塾':h?'問合せ '+h.leads+'件':b.weeks?'在籍 '+x.n+'人':'開校準備完了'
 const status=h?'入塾 '+h.joined+'　退塾 '+h.left:b.weeks?'次週から集計':'初週の見込み'
 const mode=weeklyFocus(b),focus=mode===1?'問合せ＋65%・疲労増':mode===2?b.guests?.length?'体験の成約率上昇・疲労増':'体験予約なし':mode===3?'退塾抑制・自然流入減':'今週の重点'
 const fee=courses[b.course].fee,locked=managed(0)&&!b.manual
 const interest=values.map((name,i)=>[name,(b.guests||[]).filter(v=>v.reason===i).length]).sort((a,b)=>b[1]-a[1])[0]
 return `<div class="pulse">
 <div class="pTitle"><button onclick="selectArea(${id})">${areas[id].name}校</button>${g.schools.length>1?`<button class="cycle" onclick="switchBranch(${id})" aria-label="次の直営校">切替</button>`:''}<button class="pMoney" onclick="pl(0,null,${id})">月 ${sign(x.margin)}</button><button class="operate" onclick="manage(${id})">運営</button></div>
 <button class="pRecap" onclick="pulseInfo(${id})"><b>${status}</b><span>${move}</span></button>
 <button class="lessonLink" onclick="lessonDesk(${id})"><b>授業　${x.n?'習熟 '+round(learnAvg(b)):method(b).name}</b><span>${b.session?sessionNames[b.session.t]+' '+b.session.n+'人　'+sign(b.session.net):'追加指導を設定'} ›</span></button>
 <button class="aim" onclick="${action}"><span>${goal}</span><span>${more}</span><i><em style="width:${clamp(fraction*100,0,100)}%"></em></i></button>
 <button class="appointment" onclick="pulseInfo(${id})">${guestLine(b,x)}</button>
 <div class="priorities">${routines.map((label,i)=>`<button aria-pressed="${mode===i}" onclick="setRoutine(${id},${i})">${label}</button>`).join('')}</div>
 <div class="feeStrip"><small>${mode?focus:interest[1]?interest[0]+'重視 '+interest[1]+'組':focus}</small>
 ${locked?`<button onclick="manage(${id})">月謝はCOOに委任中</button>`:`<button aria-label="基準月謝を下げる" onclick="adjustFee(${id},-.5)" ${b.fee<=fee-1.5?'disabled':''}>−</button><button class="basePrice" onclick="pulseInfo(${id})">月謝 ${fmt(b.fee)}万</button><button aria-label="基準月謝を上げる" onclick="adjustFee(${id},.5)" ${b.fee>=fee+3?'disabled':''}>＋</button>`}</div>
 <div class="deskActions"><button onclick="marketing(0,${id})">広告配分</button><button onclick="pulseInfo(${id})">体験・実績</button><button onclick="territory()">駅内 ${r.rank}位</button></div>
 </div>`
}
function switchBranch(id){
 const next=g.schools[(g.schools.findIndex(b=>b.id===id)+1)%g.schools.length]
 selectArea(next.id)
}
function setRoutine(id,i){
 const b=school(id)
 if(!b||g.loss)return
 b.priority=i;b.autoClass=false;g.follow=id;render()
}
function adjustFee(id,amt){
 const b=school(id)
 if(!b||g.loss||managed(0)&&!b.manual)return
 const f=courses[b.course].fee
 b.fee=clamp(b.fee+amt,f-1.5,f+3);g.follow=id;render()
}
function pulseInfo(id){
 const b=school(id)
 if(!b)return
 const x=stats(b),list=b.guests||[],results=b.decisions||[],history=b.path||[],last=history.at(-1)
 modal(areas[id].name+'校の募集と実績',`<div class="board"><small>次の週　${stamp(g.week)}</small><h2>体験予約 ${list.length}組</h2>
 ${pair('空席',Math.max(0,x.cap-x.n)+'人') }${pair('新規の問合せ見込',fmt(x.leads)+'件')}${pair('月謝の基準（高2）',money(b.fee))}</div>
 ${list.length?table(['学年','重視','比較先','入塾見込'],list.map(v=>[gradeName(v.i),values[v.reason],rivalFor(b,v)?brands[v.rid]:'自校のみ',x.cap>x.n?round(convertChance(b,v,x)*100)+'%':'満席'])):info('入塾を即決しなかった家庭の一部が翌週の体験を予約します。')}
 <small>表示は空席がある場合の確率です。月謝は新規・進級時に適用。価格を重視する家庭は競合との料金差に、講座を重視する家庭は開発済みの対象学年商品に反応します。</small>
 <small>新規の月謝　${priceList(b)}</small><h3>校舎の重点　${routines[weeklyFocus(b)]}</h3>
 <small>変更するまで継続。集客は問合せが65%増えますが、疲労と退塾リスクが上昇。体験は予約客の入塾率と講師の負担が上がります。在校生を優先すると、自然流入が30%減り、疲労と退塾を抑えます。</small>
 ${pair('月間売上',money(x.rev))}${facts(['講師の疲労',round(b.fatigue)+'/100'],['指導品質',round(x.quality)+'/100'],['通常の在籍',x.n+'人'])}
 ${last?`<h3>直近の週　${stamp(last.w-1)}</h3>${pair('月間利益見込の変化',sign(x.margin-b.before.margin))}${results.length?table(['学年','重視','結果'],results.map(v=>[gradeName(v.grade),values[v.reason],v.won?'<b class="pos">自社に入塾</b>':(v.full?'満席・':'')+(v.rid==null?'見送り':brands[v.rid])])):''}
 <h3>週間実績</h3>${history.length>1?chart(history.map(h=>h.n),v=>v+'人'):''}
 ${table(['週','重点','月謝','入塾','在籍','月利益'],history.slice().reverse().map(h=>[h.w,routines[h.priority],fmt(h.fee),h.joined,h.n,fmt(h.margin)]))}<small>週は創業からの経過週。月謝は高2の基準額、月利益は週末時点の通常授業による月間見込。単位は万円です。</small>`:''}
 ${siblingPlot(b)}${btn('学年別の集客','marketing(0,'+id+')','light')}${btn('校舎に戻る','selectArea('+id+')')}`)
}
function territory(){
 const branches=[...g.schools,...partners()]
 const rows=branches.map(b=>({b,r:competition(b)})).sort((a,b)=>a.r.rank-b.r.rank)
 const leads=leaders(),lots=areas.filter(a=>champions(a.id).length&&lotsOf(a.id).some(selectable))
 modal('駅ごとの勢力図',`<div class="board"><small>${brandName()}　／　直営・FC</small><h2>在籍首位　${leads.length}駅</h2>${pair('出店済み',branches.length+' / '+areas.length+'駅') }${pair('全校の在籍',sum(branches,count)+'人')}</div>
 <small>駅の在籍数で競合全社を上回ると、近隣校に紹介が入ります。首位校1校につき問合せ＋12%分、2校まで。開校から13週は効果が倍。首位を失うと紹介も止まります。子会社は競合から除きます。</small>
 ${rows.map(({b,r})=>`<button class="card" onclick="selectArea(${b.id})"><div class="between"><b>${areas[b.id].name}${b.fc?' FC':''}校　${count(b)}人</b><span class="pill">${r.lead?'首位':r.rank+'位'}</span></div>
 ${r.near?pair(brands[r.near.id]+'　'+r.near.n+'人',r.lead?'リード '+(count(b)-r.near.n)+'人':'抜くまで '+r.gap+'人'):'<small>競合なし</small>'}
 <div class="bar"><div style="width:${count(b)/Math.max(1,count(b),r.top?.n||0)*100}%"></div></div>
 <small>${r.lead?'紹介先　'+areas.filter(a=>nearby(b.id,a.id)).map(a=>a.name).join('・'):champions(b.id).length?'近隣首位校から紹介あり':'受け持ち上限 '+stats(b).cap+'人'}</small></button>`).join('')}
 ${lots.length?'<h3>紹介を受けられる空き物件</h3>'+lots.map(a=>{const l=lotsOf(a.id).filter(selectable)[0];return pattern(a.name+'　＋'+Math.min(48,champions(a.id).length*24)+'%分','家賃 '+money(listings(a.id,l.big).rent),'openPlot('+a.id+','+l.big+')')}).join(''):''}
 ${btn('全国シェアを見る','rivalHub()','light')}${btn('物件を探す','locations()')}`)
}
function showNetwork(){
 const box=$('#markers')
 const branches=[...g.schools,...partners()].filter(b=>areas[b.id].region===region)
 if(!branches.length||layer===1||layer===3)return
 const lines=[]
 for(const b of branches){
  const a=areas[b.id],p=box.querySelector('[onclick="selectArea('+b.id+')"]')
  if(!p)continue
  p.dataset.campus=b.id;p.classList.add('mine')
  if(competition(b).lead){
   p.classList.add('leader')
   p.querySelector('i').innerHTML=I('trophy')
  }
  for(const other of champions(b.id)){
   const o=areas[other.id],[x,y]=at(a.u,a.v,15),[u,v]=at(o.u,o.v,15)
   const h=Math.min(y,v)-Math.abs(x-u)*.25-15
   lines.push(`<path d="M${u} ${v} Q${(x+u)/2} ${h} ${x} ${y}" />`)
  }
 }
 if(lines.length)box.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" class="routes">${lines.join('')}</svg>`)
}
function showFigures(done,cash){
 if(!sceneOnce){
  for(const p of document.querySelectorAll('[data-campus]')){
   const b=school(+p.dataset.campus)
   if(!b)continue
   const add=sum((b.path||[]).slice(-done),h=>h.joined)
   if(add)p.insertAdjacentHTML('beforeend','<em class="additions">＋'+add+'人</em>')
  }
 }
 const b=liveSchool(),x=stats(b),k=b.before
 if(!k)return
 const h=b.path?.at(-1)
 let beat=!k.proven&&b.proven?'分校の開設が可能に':!k.lead&&competition(b).lead?'駅の首位を獲得':k.margin<=0&&x.margin>0?'月間黒字に転換':k.margin>0&&x.margin<=0?'月間赤字に転落':k.n<x.cap&&x.n===x.cap?'満席になりました':h?.visits?h.wins+'組が体験から入塾':''
 const msg=beat?areas[b.id].name+'　'+beat:done+'週の現金増減　'+sign(g.cash-cash)
 $('#toasts').replaceChildren()
 const t=document.createElement('div');t.className='toast flash';t.textContent=msg;$('#toasts').append(t)
 setTimeout(()=>t.remove(),1950)
}
