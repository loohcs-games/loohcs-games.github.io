const roleTitle=['新規入塾','追加販売','進級支援']
function purpose(p){return roleTitle[p.role||0]}
function roleHint(p){
 return ['外部生の入口。受講後、満足度と面談の有無に応じて通常コースに入塾します。','対象学年の在校生だけに販売。売上を伸ばせますが、同分野を同じ生徒に何度も売ることはできません。','在校生の継続を優先。無料でも実施でき、受講割合と評価に応じて退塾・更新辞退を抑えます。'][p.role||0]
}
function planCampaign(pid=0,prior=0,site=null){
 if(!g.schools.length)return empty()
 if(!pid)return marketing()
 const p=specBy(pid),old=runBy(prior),b=school(site)||school(old?.site)||school(sel)||g.schools[0]
 plan={unified:true,pid,grade:p.grade,price:p.role===2?0:round(config(p).fair*2)/2,angle:p.grade===2?1:0,offer:0,weeks:3,share:.5,channels:[0],budget:0}
 if(old)for(const key of ['angle','offer','price','weeks','share'])if(old[key]!=null)plan[key]=old[key]
 targets=[b.id]
 modal(purpose(p)+'の実施条件',`${printCover(p,true)}<p>${roleHint(p)}</p><div id="adTarget"></div>
 <label class="slider">${pair('1人あたりの受講料','<span id="courseFee"></span>')}<input aria-label="受講料" type="range" min="${p.role===2?0:.5}" max="20" step="0.5" value="${plan.price}" oninput="plan.price=+this.value;calculatePlan()"></label>
 <div id="productTerms"></div><div id="forecast"></div>${btn('商品一覧へ','shortStudio()','light')}`)
 renderPlan()
}
function renderPlan(){
 const p=specBy(plan.pid),test=!reviewed(p).length
 $('#adTarget').innerHTML=`<div class="stack"><div class="between"><h3>${test?'試験開講する1校':'実施する校舎'}</h3>${!test&&g.schools.length>1?'<button class="pos" onclick="chooseAll()">対象校を全選択</button>':''}</div><div class="campusPick">${g.schools.map(b=>labBtn(`<b>${areas[b.id].name}校</b><small>${gradeName(p.grade)}在籍 ${b.kids[p.grade]}人</small><small>${p.role?'未受講 '+Math.max(0,b.kids[p.grade]-(b.bought?.[p.topic+'-'+p.grade]||0))+'人':media[gradeChannel(b,p.grade)].name+' 月'+money(gradeAd(b,p.grade))}</small>`,"adjustPlan('site',"+b.id+")",targets.includes(b.id))).join('')}</div></div>`
 $('#productTerms').innerHTML=p.role?'':`<div class="stack"><h3>${gradeName(p.grade)}の広告を講座へ振り分ける</h3><div class="picks">${[0,.5,1].map(v=>labBtn(v===0?'自然流入のみ':v*100+'%',"adjustPlan('share',"+v+")",plan.share===v)).join('')}</div><small>残りは通常募集に使用します。予算の上乗せはありません。媒体は募集開始時の設定を使います。</small>${choiceRow('告知内容',messages,'angle')}${choiceRow('特典',offers,'offer')}${choiceRow('募集期間',['2週','3週','4週'],'weeks',2)}<small>無料体験は相談1名に2,800円。早割は受講料を15%引きにします。</small></div>`
 calculatePlan()
}
function chooseAll(){targets=g.schools.filter(b=>eligible(plan,b)).map(b=>b.id);renderPlan()}
function calculatePlan(){
 const p=specBy(plan.pid),cfg=config(p),rows=targets.map(id=>makeRun(plan,id))
 $('#courseFee').textContent=money(plan.price)
 let block=!targets.length?'校舎を選択してください':!reviewed(p).length&&growth().runs.some(r=>r.pid===p.id&&!r.done)?'試験開講中です':rows.some(r=>r.end>g.week+52-fiscal().k||r.grade===2&&r.end===g.week+52-fiscal().k)?'年度内に終了できる時期に実施してください':p.role&&targets.some(id=>school(id).kids[p.grade]<=(school(id).bought?.[p.topic+'-'+p.grade]||0))?'この学年に未受講の在校生がいません':targets.some(id=>!eligible(plan,school(id)))?'同じ学年で実施中か校舎の実施枠が満杯です。友人紹介は在校生が必要です。':''
 const ad=sum(rows,r=>r.budget),cost=ad+rows.length*cfg.fixed,unit=plan.price*(plan.offer===2?.85:1)-cfg.unit
 const seats=sum(rows,r=>p.role?Math.min(r.seats,Math.max(0,school(r.site).kids[p.grade]-(school(r.site).bought?.[p.topic+'-'+p.grade]||0))):r.seats)
 $('#forecast').innerHTML=`<div class="stack">${rows.length?info(pair('終了まで（最長）',Math.max(...rows.map(r=>r.end-g.week))+'週')+pair('対象定員',seats+'人')+pair('配分する広告費の見込',money(ad))+pair('講師費',money(cost-ad))+pair('損益分岐点',unit>0?Math.ceil(cost/unit)+'人':'受講料だけでは回収不可')+pair('全員受講時の講座利益',sign(seats*unit-cost))):''}
 <small>開発費と体験費は別。講師費・教材費・受講料は講座終了時に精算。${p.role?'在校生への案内は広告費ゼロ。':'予算の変更に応じて実際の配分額も変わります。'}</small>
 ${block?'<div class="caution">'+block+'</div>':''}${btn(targets.length+(p.role?'校で実施する':'校で募集開始'),'publishPlan()','',!!block)}</div>`
}
function insideOutcome(r,p){
 modal(areas[r.site].name+'校の実施状況',`${printCover(p,true)}
 ${facts(['対象',r.inquiries+'人'],['受講',r.buyers+'人'],['評価',r.review?r.review+'/100':'—'])}
 ${r.done?`<div class="board"><small>${purpose(p)} ／ 講座単体の損益</small><h2>${sign(r.delta)}</h2>${pair('受講料収入',money(r.sales))}${pair('講師費・教材費',money(r.expense))}</div>${p.role===2?info('この学年の更新辞退率を最大'+fmt(100*r.benefit)+'ポイント引き下げます。進級時に効果が終了します。'):''}`:info('終了まであと'+remaining(r)+'週')}
 ${btn('商品別の採算と改訂','showBook('+p.id+')')}${btn('校舎別PL','pl(0,null,'+r.site+')','light')}`)
}
