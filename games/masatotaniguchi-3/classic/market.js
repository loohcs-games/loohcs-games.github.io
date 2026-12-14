function refreshCapital(fn){render();fn()}
function pattern(label,t,a){
 return `<button class="assetRow" onclick="${a}"><span>${label}</span><b>${t}</b></button>`
}
function spark(vals){
 const min=Math.min(...vals),max=Math.max(...vals)
 return `<svg class="spark" viewBox="0 0 120 38" preserveAspectRatio="none"><polyline points="${(vals.length<2?[...vals,...vals]:vals).map((v,i)=>[i*120/Math.max(1,vals.length-1),32-(v-min)*26/Math.max(.1,max-min)]).map(v=>v.join(',')).join(' ')}" fill="none" stroke="${vals[0]<=vals.at(-1)?'#047a64':'#c55741'}" stroke-width="2"/></svg>`
}
function market(){
 const c=offices()
 modal('株式取引所',`<div class="board"><small>上場株式と子会社の評価額</small><h2>${money(quoted())}</h2>${pair('買付余力',money(g.cash))}</div>${pattern(brandName(),c.issued?'上場済・持分75%':'新規上場を検討','listing()')}<div class="quotes">${c.prices.map((p,i)=>`<button class="quote" onclick="company(${i})"><div><b>${p.name}</b><small>${ticker[i]}　${p.owned?'子会社':'持分 '+p.stake+'%'}</small></div>${spark(p.history)}<div>${money(p.quote)}<small class="${color(p.trend)}">${p.trend>0?'+':''}${fmt(p.trend)}%</small></div></button>`).join('')}</div><small>価格は発行済株式の1%あたり。毎週、各社の生徒数と利益、取引の需給に応じて変動します。</small>`)
}
function company(i){
 let p=offices().prices[i],cost=bidCost(p)
 let positions=areas.flatMap(a=>g.market[a.id].filter(r=>r.id===i).map(r=>[a,r]))
 modal(p.name,`<div class="board"><small>${ticker[i]}　${p.owned?'完全子会社':'株式1%あたり'}</small><div class="between"><h2>${money(p.quote)}</h2>${spark(p.history)}</div>${pair('時価総額',money(p.quote*100))}</div>${facts(['校舎',p.sites+'校'],['生徒',p.n+'人'],['月間損益',sign(p.profit)])}${info(profiles[i][0]+' ・ '+profiles[i][1]+'<br>'+gradeName(profiles[i][3])+'向け商品 Lv.'+(p.tier||0)+(p.move?'<br>直近の動き　'+p.move:''))}${p.owned?info('損益を毎週グループに計上しています。校舎の運営は傘下の会社に任せます。'):`${pair('保有率',p.stake+'%')}${pair('買付余力',money(g.cash))}<div class="row">${btn('買い注文','order('+i+',1)','',p.stake>=49||g.cash<p.quote*1.015)}${btn('売り注文','order('+i+',-1)','light',!p.stake)}</div><div class="card"><h3>完全買収</h3>${pair('残りの株式と統合費用',money(cost))}<p>本社を開き、30%以上の株式を取得すると交渉できます。残りの株式は市場価格の28%増し。別途、時価総額の8%を統合費用として支払います。</p>${btn('買収の条件を確認','buyout('+i+')','outline',p.stake<30||!offices().office||g.cash<cost)}</div>`}${btn('銘柄一覧','market()','light')}<h3>展開エリア</h3>${table(['駅','月謝','生徒数'],positions.map(([a,r])=>[`<button class="pos" onclick="selectArea(${a.id})">${a.name}</button>`,money(r.fee),r.n+'人']))}`)
}
function order(i,dir,qty=1){
 let p=offices().prices[i],max=dir===1?Math.min(49-p.stake,Math.floor(g.cash/(p.quote*1.015))):p.stake
 if(max<1)return company(i)
 const total=qty*p.quote*(dir===1?1.015:.985)
 modal(p.name+'の株式'+(dir===1?'取得':'売却'),`${pair('現在の保有率',p.stake+'%')}${pair('取引数量',qty+'%')}<input type="range" aria-label="取引数量" min="1" max="${max}" value="${qty}" onchange="order(${i},${dir},+this.value)"><div class="row">${[...new Set([1,Math.min(10,max),max])].map(n=>btn(n+'%','order('+i+','+dir+','+n+')',qty===n?'':'light')).join('')}</div>${info(pair('約定後の保有率',(p.stake+dir*qty)+'%')+pair('約定後の手元資金',money(g.cash-total*dir)))}<small>売買手数料1.5%を含みます。市場で保有できる上限は49%です。</small>${btn(money(total)+'で'+(dir===1?'取得':'売却'),'trade('+i+','+dir*qty+');render();company('+i+')')}${btn('戻る','company('+i+')','light')}`)
}
function buyout(i){
 const p=offices().prices[i]
 modal('買収契約',`<h3>${p.name}の全株式を取得</h3><p>子会社の損失も自社が負担します。買収後の株式売却はできません。校舎数と在籍生徒の目標には直営校だけを算入します。</p>${info(pair('買収後の手元資金',money(g.cash-bidCost(p)))+pair('買収後の月間利益',sign(totals().profit+p.profit)))}${btn(money(bidCost(p))+'で完全買収','takeOver('+i+');render();company('+i+')')}${btn('戻る','company('+i+')','light')}`)
}
function listing(){
 let v=value(),c=offices(),eligible=c.office&&g.week>=52&&totals().profit>0&&g.schools.length>=3
 modal(brandName()+'の上場',`${info(pair('企業評価額',money(v))+pair('創業者持分',(100-c.issued)+'%')+pair('創業者の持分評価額',money(v*(1-c.issued/100))))}${c.issued?'<p>上場済みです。調達資金は新規出店や他社株の取得に使えます。</p>':`<p>株式の25%を外部投資家に割り当てます。上場手数料6%を差し引いた資金を会社が受け取ります。創業者持分は75%になります。</p>${pair('創業から52週',g.week>=52?'達成':g.week+'週')}${pair('直営3校以上',g.schools.length+'校')}${pair('オフィス契約',c.office?'契約済':'未契約')}${pair('月間利益が黒字',sign(totals().profit))}${btn('上場して'+money(round(v/3*.94))+'を調達','raiseCash();render();listing()','',!eligible)}`}${btn('取引所に戻る','market()','light')}`)
}
function rivalHub(){
 let firms=offices().prices.map((p,i)=>({...p,i})).filter(p=>!p.owned)
 firms.push({name:brandName(),i:-1,n:totals().n+fcSummary().n+sum(offices().prices,p=>p.owned?p.n:0),sites:g.schools.length+partners().length+sum(offices().prices,p=>p.owned?p.sites:0)})
 let total=sum(firms,p=>p.n)
 modal('教育各社の勢力図',`<p>全国3エリアの在籍生徒数で比較。FC加盟校と子会社は本部に合算します。</p>${firms.sort((a,b)=>b.n-a.n).map((p,j)=>`<button class="card ${p.i===-1?'selected':''}" onclick="${p.i===-1?'headquarters()':'company('+p.i+')'}"><div class="between"><b>${j+1}　${p.name}</b><span>${fmt(p.n/Math.max(1,total)*100)}%</span></div><div class="bar"><div style="width:${p.n/Math.max(1,total)*100}%"></div></div><small>${p.sites}校　${fmt(p.n)}人　${p.i>=0?profiles[p.i][0]:'自社'}</small></button>`).join('')}`)
}
function bank(){
 const c=offices(),liquid=quoted(),f=totals(),total=g.cash+liquid,flows=c.flows.slice(-13),extra=sum(flows,v=>v.extra)+g.cash-c.last
 modal('みなと中央銀行',`<div class="board"><small>普通預金　${brandName()}</small><h2>${money(g.cash)}</h2>${pair('借入残高',money(g.debt))}</div>${btn('融資・返済と月次見込','finance()')}${btn('損益計算書（PL）','pl()','light')}<div class="card"><h3>簡易貸借対照表</h3>${pair('現預金',money(g.cash))}${pair('保有株式・子会社',money(liquid))}${pair('資産合計',money(total))}<div class="divider"></div>${pair('金融負債',money(g.debt))}${pair('純資産',money(total-g.debt))}<small>保有株式は時価評価。校舎・備品・本社の初期費用は支出時に全額費用として扱います。</small></div><div class="card"><h3>資金繰り <small>直近13週まで</small></h3>${pair('期首現金',money(flows[0]?.start??c.last))}${pair('通常収支',sign(sum(flows,v=>v.profit)))}${pair('定期返済',sign(-sum(flows,v=>v.repay)))}${pair('投資・調達・その他',sign(extra))}${pair('現在の現金',money(g.cash))}</div>${btn('取引所へ','market()','light')}`)
}
function roomView(type,style=0){room($('#room'),type,style)}
const panorama='<canvas width="900" height="415" id="room"></canvas>'
function headquarters(){
 if(!offices().office)return growthPlan()
 const c=offices(),n=c.exec.filter(Boolean).length
 modal(brandName()+' 本社',`${panorama}${pattern('全校の運営','追加指導・習熟度','operations()')}${pattern('経営と成長',stageTitle(),'growthPlan()')}${pair(regions[c.base??0].name+'・本社家賃','月 '+money(officeRent()))}${pair('役員報酬','月 '+money(salaries()))}${facts(['企業評価額',money(value())],['直営校',g.schools.length+'校'],['役員',n+'人'])}${fcLink()}${pattern('商品開発','授業と短期講座','studio()')}${pattern('マーケティング','募集・効果測定','marketing()')}${pattern('社名・ブランドカラー','変更','identity()')}<div class="between"><h3>${c.office===1?'小規模オフィス':'本社フロア'}　${n} / ${c.office*2}席</h3><small>月${money(officeCost())}</small></div>${departments.map(([dept,role,name,pay,fee,desc],i)=>`<button class="card" onclick="officer(${i})"><div class="between"><b>${dept}　${role}</b><span class="pill">${c.exec[i]===1?'委任中':c.exec[i]?'一時停止':'採用する'}</span></div><small>${name}　月${money(pay)}</small><p>${desc}</p></button>`).join('')}${c.office===1?btn('本社フロアに移転','lease()','light'):''}${pattern('教材開発・合格実績','教育事業部','education()')}${pattern('資本政策',c.issued?'上場済':'上場準備','listing()')}${pattern('合同説明会',c.autoEvents?'講師に委任中':'都度判断','offices().autoEvents=!offices().autoEvents;save();headquarters()')}`)
 roomView('office')
}
function officer(i){
 const [dept,role,name,pay,fee,desc]=departments[i],c=offices(),status=c.exec[i],full=c.exec.filter(Boolean).length>=c.office*2
 modal(role+'・'+dept,`<h2>${name}</h2><p>${desc}</p>${pair('月額報酬',money(pay))}${!status?pair('人材紹介料',money(fee)):''}${i===0?tabs(['採算優先','標準','成長優先'],c.style,'strategy')+'<small>採算優先では月謝を高めに、成長優先では広告を増やし月謝を低めに設定します。</small>':''}${status?`${btn(status===1?'委任を一時停止':'委任を再開','offices().exec['+i+']='+ (status===1?2:1)+';render();officer('+i+')')}<small>一時停止中も報酬は発生します。</small>${btn('退任手当 '+money(pay)+'で解任','charge('+pay+',\'役員退任手当\',\'hr\');offices().exec['+i+']=0;render();headquarters()','danger',g.cash<pay)}`:btn(full?'本社の空席がありません':'採用して委任する','charge('+fee+',\'役員採用\',\'hr\');offices().exec['+i+']=1;render();headquarters()','',g.cash<fee||full)}${btn('本社に戻る','headquarters()','light')}`)
}
function strategy(i){offices().style=i;save();officer(0)}
function identity(){
 modal('会社情報',`<label class="stack">会社名<input maxlength="16" id="companyName" value="${brandName()}" autocomplete="off"></label><h3>ブランドカラー</h3><div class="row">${ink.map((v,i)=>`<button aria-label="ブランド色${i+1}" class="swatch" style="background:${v}" onclick="setBrand(${i})">${offices().color===i?'✓':''}</button>`).join('')}</div>${btn('保存して戻る','setBrand(offices().color);headquarters()')}`)
}
function setBrand(i){let c=offices();c.name=$('#companyName').value.trim().replace(/[<>&"']/g,'')||'青葉教育';c.color=i;render();drawCity();identity()}

