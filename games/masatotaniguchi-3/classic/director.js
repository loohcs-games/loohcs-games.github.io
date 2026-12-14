const planLabels=['対面授業','個別伴走','映像演習']
const targetGrade=p=>p.grade<0?'全学年':gradeName(p.grade)+'重点'
const allBranches=()=>[...g.schools,...partners()]
function strip(p){
 return `<div class="mixBar">${p.mix.map((n,i)=>`<i class="g${i}" style="width:${n*20}%"></i>`).join('')}</div><small>${p.mix.map((n,i)=>planLabels[i]+' '+n).join('　')}　／　${targetGrade(p)}</small>`
}
function methodSelect(b){
 const p=method(b),x=stats(b)
 return `<div class="card"><h3>授業の設計</h3><div class="picks">${venture().models.map((m,i)=>m.ready>g.week?'':labBtn(m.name,'pickMethod('+i+')',m===p)).join('')}</div>
 ${strip(p)}
 ${pair('指導品質',round(x.quality)+' / 100')}${pair('高2の月謝目安',money(x.target))}
 <small>伴走は高単価で講師の力量に左右されます。映像は固定費がかかり、多人数を担当できます。選択すると新規月謝も調整されます。</small></div>`
}
function pickMethod(i){
 const top=D.scrollTop
 draft.methodId=i;const c=courses[draft.course].fee
 draft.fee=clamp(round(c*planMath(method(draft)).price*2)/2,c-1.5,c+3)
 edit();D.scrollTop=top
}
function studio(){
 const models=venture().models,busy=models.find(p=>p.ready>g.week)
 modal('商品開発',`<div class="tabs"><button class="sel">通常授業</button><button onclick="shortStudio()">短期講座</button></div>
 <div class="between"><h3>授業の設計</h3><small>直営・FC共通</small></div>
 ${busy?info(busy.name+' の完成まで '+(busy.ready-g.week)+'週'):btn('新しい授業を設計','builder()','',!g.schools.length)}
 <small>${g.schools.length?'開発費は初回のみ。1校で検証してから、他校や加盟校に展開できます。':'開校時に3つの基本設計から選べます。開校後は独自の授業を開発できます。'}</small>
 ${models.map((p,i)=>({p,i})).reverse().map(({p,i})=>{
 const list=allBranches().filter(b=>method(b)===p),history=allBranches().flatMap(b=>(b.lessons||[]).filter(v=>v.model===i&&v.w>=g.week-13))
 const net=sum(history,v=>v.margin)
 return `<button class="card" onclick="modelDetail(${i})"><div class="between"><b>${p.name}</b><span class="pill">${p.ready>g.week?'開発中':list.length?list.length+'校で使用':'導入する'} ›</span></div>
 ${strip(p)}${history.length?pair('週利益の平均（1校あたり）',sign(net/history.length)):''}
 <small>${p.tools.map(t=>toolKit[t]).join(' ・ ')||'基本教材'}</small></button>`
 }).join('')}
 <small>直近13週で集計。校舎の週利益は通常授業と追加指導の合計。FCはロイヤリティ控除前。短期講座、本社費用、開発・導入費を除きます。</small>
 ${btn('追加指導・校舎別の実績','operations()','light',!g.schools.length)}${btn('短期講座を企画・販売','shortStudio()','outline')}`)
}
let recipe
function builder(i=0){
 recipe=structuredClone(venture().models[i]);recipe.name=''
 modal('授業を設計',`<label class="stack"><b>授業名</b><input id="methodName" class="textField" maxlength="16" placeholder="例　探究と面接ゼミ" oninput="recipe.name=allowedName(this.value);adjustRecipe()"></label>
 <div id="composer" class="stack"></div>`);adjustRecipe()
}
function adjustRecipe(){
 const p=recipe,z=planMath(p),q=designQuote(p)
 const shift=(i,j)=>`recipe.mix[${i}]--;recipe.mix[${j}]++;adjustRecipe()`
 $('#composer').innerHTML=`<h3>週5コマの配分</h3>${strip(p)}
 ${[1,2].map(i=>`<div class="between"><b>${planLabels[i]}　${p.mix[i]}コマ</b><div class="picks">${labBtn('−',shift(i,0),false,!p.mix[i])}${labBtn('＋',shift(0,i),false,!p.mix[0])}</div></div>`).join('')}
 <small>残りは対面授業。個別伴走は月謝と指導力の影響が大きくなり、映像演習は多人数の指導に向きます。</small>
 <h3>重点学年</h3><div class="picks">${[-1,0,1,2].map(i=>labBtn(i<0?'均等':gradeName(i),'recipe.grade='+i+';adjustRecipe()',i===p.grade)).join('')}</div>
 <small>重点学年は問合せと追加受講の需要が32%増え、他学年は11%減ります。習熟度の伸びにも影響します。</small>
 <h3>教材・研修への投資</h3>
 ${toolKit.map((t,i)=>`<label><input type="checkbox" ${p.tools.includes(i)?'checked':''} onchange="recipe.tools=this.checked?[...recipe.tools,${i}]:recipe.tools.filter(v=>v!==${i});adjustRecipe()"> ${t}　<small>${['経験の浅い講師を補う','伴走の品質を高める','担当上限を増やし演習・添削を省力化'][i]}</small></label>`).join('')}
 <div class="info">${pair('集団授業の担当上限',round(z.capacity*52)+'人 / 講師')}
 ${pair('月謝目安の倍率',fmt(z.price*100)+'%')}
 ${pair('指導力60 / 90 の品質補正',fmt(planMath(p,60).quality)+' / '+fmt(planMath(p,90).quality))}
 ${pair('固定費の増加',money(z.fixed)+' / 月・校') }${pair('生徒1人あたり教材費の増減',fmt(z.fee*10000)+'円 / 月')}
 ${pair('開発期間・初期投資',q.time+'週 ・ '+money(q.cost))}</div>
 ${btn(!p.name?'授業名を入力してください':g.cash<q.cost?'開発資金が不足':'この設計で開発開始','beginPlan()','',!p.name||g.cash<q.cost)}
 ${btn('商品一覧','studio()','light')}`
}
function beginPlan(){if(research(recipe)){render();studio()}}
function modelDetail(i){
 const p=venture().models[i],busy=venture().models.some(m=>m.ready>g.week)
 modal(p.name,`${strip(p)}${p.grads?info(pair('直営の第一志望合格',p.passed+' / '+p.grads+'人')+pair('自然流入の増加率',regions.map((r,j)=>r.name+' +'+round(reputationLift({methodId:i,id:areas.find(a=>a.region===j).id})*100)+'%').join('　'))):'<small>直営校で第一志望合格者を出すと、同じ設計を使う直営・加盟校の自然流入が増えます。</small>'}${p.tools.length?info(p.tools.map(t=>toolKit[t]).join(' ・ ')):''}
 ${p.ready>g.week?info('あと'+(p.ready-g.week)+'週で完成'):`<h3>導入前後の比較</h3><small>在校生の契約月謝は進級まで維持。導入費は本部負担で各12万円。直営校は分校のモデルになるため再び4週の黒字が必要です。</small>
 ${allBranches().map(b=>{
 const same=method(b)===p,old=stats(b),x=stats({...b,methodId:i}),blocked=x.n>x.cap
 return `<div class="card"><div class="between"><b>${areas[b.id].name}${b.fc?' FC':''}校</b><span class="pill">${same?'導入済み':method(b).name}</span></div>
 ${pair('担当上限 / 在籍',old.cap+' → '+x.cap+' / '+x.n+'人') }${pair('指導品質',round(old.quality)+' → '+round(x.quality))}
 ${pair('月謝目安',fmt(old.target)+' → '+money(x.target))}${pair('通常授業の月利益',fmt(old.margin)+' → '+money(x.margin))}
 ${same?btn('受講実績と習熟度','lessonDesk('+b.id+')','light'):btn(blocked?'担当上限を超えます':g.cash<12?'資金が不足':'12万円でこの校舎に導入','deployPlan('+b.id+','+i+')','',blocked||g.cash<12)}</div>`
 }).join('')}`}
 ${btn('この設計をもとに開発','builder('+i+')','light',busy||!g.schools.length)}${btn('商品一覧','studio()','outline')}`)
}
function deployPlan(id,i){if(rollout(networkSchool(id),i)){render();modelDetail(i)}}

function operations(){
 const rows=allBranches(),pending=venture().models.find(p=>p.ready>g.week)
 modal('全校の運営',`<div class="board"><small>${stageTitle()}　／　通常授業の月間利益見込</small><h2>${sign(totals().profit)}</h2>
 ${pair('直営の前週追加粗利',sign(sum(g.schools,b=>b.session?.net||0)))}${pair('本社の家賃・役員報酬',money(officeCost()))}</div>
 ${pending?pattern(pending.name,'完成まで'+(pending.ready-g.week)+'週','studio()'):pattern('授業を開発・展開','商品一覧','studio()')}
 ${rows.map(b=>{
 const x=stats(b),s=b.session
 return `<button class="card" onclick="lessonDesk(${b.id})"><div class="between"><b>${areas[b.id].name}${b.fc?' FC':''}校　${x.n}人</b><span class="pill">${method(b).name} ›</span></div>
 ${pair('通常月利益'+(b.fc?'（料率控除後）':''),sign(x.margin-(b.fc?fcIncome(b):0)))}
 <small>習熟度 ${round(learnAvg(b))}　疲労 ${round(b.fatigue)}　${s?'前週受講 '+s.n+'人・未対応 '+s.miss+'人':'未実施'}</small>
 ${overlap(b)?pair('近隣自校との競合','問合せ −'+round(overlap(b)*100)+'%'):''}</button>`
 }).join('')}
 ${btn('分校と本社','growthPlan()','light')}${btn('競合とシェア','rivalHub()','light')}${btn('投資・買収','market()','outline')}`)
}
function lessonDesk(id){
 const b=networkSchool(id),x=stats(b),s=b.session,z=sessionPlan(b,x),t=sessionType(b),manager=!b.fc&&(b.manager||managed(0)&&!b.manual)
 modal(areas[id].name+'校・授業',`<div class="board"><small>${method(b).name}　／　${targetGrade(method(b))}</small><h2>習熟度 ${x.n?fmt(learnAvg(b)):'—'} <small>/ 100</small></h2>
 ${pair('合格実績による自然流入増','+'+round(reputationLift(b)*100)+'%')}${pair('指導品質',fmt(x.quality))}${pair('講師の疲労',fmt(b.fatigue))}</div>
 ${table(['学年','在籍','習熟度','前週の追加受講'],grades.map(i=>[gradeName(i),b.kids[i]+'人',b.kids[i]?fmt(mastery(b,i)):'—',s?s.served[i]+'人':'—']))}
 <small>入塾時は55。指導品質と追加受講で毎週変化し、進級時に持ち越します。習熟度は口コミ、退塾・更新、第一志望合格率に影響します。</small>
 <h3>今週の追加指導</h3>
 ${b.fc?info('加盟者が運営します。追加指導の収支は加盟者に帰属します。'):`<div class="picks">${sessionNames.map((name,i)=>labBtn(name,'setService('+id+','+i+')',t===i)).join('')}</div>
 <small>変更まで継続。演習は多人数向き、個別相談は受験直前の高3に人気。申込みが対応枠を超えると習熟度が伸びにくくなります。</small>`}
 ${manager?`<label><input type="checkbox" ${b.autoClass?'checked':''} onchange="school(${id}).autoClass=this.checked;render();lessonDesk(${id})"> 校舎の重点と追加指導を毎週委任</label>`:''}
 ${t?info(pair('1回の料金 / 原価',fmt(z.fee*10000)+' / '+fmt(z.cost*10000)+'円')+pair('受講見込 / 対応枠',fmt(z.expected)+' / '+z.cap+'人')+pair('見込粗利',money(z.expected*(z.fee-z.cost)))):''}
 ${s?`<h3>前週の${sessionNames[s.t]}</h3>${pair('受講 / 対応できなかった人数',s.n+' / '+s.miss+'人') }${pair('稼働時間',fmt(s.hours)+'時間') }${pair('売上 / 粗利',fmt(s.rev)+' / '+money(s.net))}
 ${b.lessons.length>1?chart(b.lessons.slice(-13).map(s=>s.score),fmt):''}<small>習熟度の推移（直近13週まで）</small>`:''}
 ${btn('授業を開発・切り替え','studio()')}${btn('全校の運営','operations()','light') }${!b.fc?btn('校舎の運営と委任','manage('+id+')','light'):''}`)
}
function setService(id,i){let b=school(id);b.service=i;b.autoClass=false;render();lessonDesk(id)}
function ambitions(){
 const v=venture(),i=v.track
 return `<div class="between"><h3>自分の経営目標</h3><small>期限なし ・ 変更自由</small></div><div class="picks">${pathsToGrow.map((n,j)=>labBtn((v.awards[j]?'✓ ':'')+n,'venture().track='+j+';save();menu()',j===i)).join('')}</div>
 ${v.awards[i]?info('創業'+v.awards[i]+'週目に達成'):''}${progress(ownerTargets())}`
}
function distress(){
 modal('資金繰りの危機',`<div class="board"><small>決済期限まで あと${5-g.crisis}週</small><h2>不足 ${money(-g.cash)}</h2>${pair('毎週の元本返済',money(principal()))}</div>
 <p>期限の週末までに現金をゼロ以上に戻してください。銀行融資や株式売却で資金を確保できます。</p>
 ${btn('銀行で借入枠を確認','finance()') }${btn('保有株式を売却','market()','light')}
 ${!venture().rescue?info('創業後1度だけ、通常の融資枠を超えて200万円を借りられます。保証料24万円を即時に支払い、返済条件は普通融資と同じです。')+btn('特別融資を受ける（手取り176万円）','bridge();render();closeD()','outline'):''}
 ${btn('経営に戻る','closeD()','light')}`)
}
