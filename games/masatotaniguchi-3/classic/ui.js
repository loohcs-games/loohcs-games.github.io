const $=s=>document.querySelector(s), D=$('#dialog')
let saved=true,slot='manager',active=false,previous=null,g=start(),key=''
try{
 previous=JSON.parse(localStorage.getItem('academy-tokyo-1'))
 slot=localStorage.getItem('academy-active')||slot
 let stored=loadSlot(slot)
 if(stored){active=true;g=stored}
}catch{saved=false}
key='academy-tokyo-2-'+slot
g=expand(g)
region=areas[g.schools[0]?.id??4].region
let sel=null,large=false,expanded=false,zoom=1,pan=[0,0],draft,who,readAt=g.week
const paths={
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16',
 campus:'M5 21V4h10v17M3 21h18M15 9h4v12M9 8h2m-2 4h2m-2 4h2',
 users:'M15 21v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2M8.5 10a3.5 3.5 0 100-7 3.5 3.5 0 000 7M16 4q6 3 0 6m1 4q5 1 5 7',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 chart:'M4 20V11h3v9zM11 20V4h3v16zM18 20V8h3v12z',
 wallet:'M20 8H5a2 2 0 010-4h13v4M3 6v12a2 2 0 002 2h15V8m1 4h-6v4h6z',
 graph:'M3 18l7-7 4 4 7-9m-6 0h6v6',
 pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1116 0M15 10a3 3 0 11-6 0 3 3 0 116 0',
 target:'M20 12a8 8 0 11-16 0 8 8 0 1116 0 M12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 11-4 0 2 2 0 114 0',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',close:'M6 6l12 12M18 6L6 18',down:'M6 9l6 6 6-6',
 menu:'M4 6h16M4 12h16M4 18h16',play:'M5 3L20 12 5 21Z',
 news:'M6 4h15v14q0 3-3 3H5q-3 0-3-3V8h4v10q0 3-2 3m6-13h7m-7 4h7m-7 4h4',
 trophy:'M7 3h10v6a5 5 0 01-10 0ZM7 5H3q0 6 5 6m9-6h4q0 6-5 6m-4 3v6m-5 1h10',
 walk:'M14 4a1 1 0 110-2 1 1 0 110 2M6 12l1-4 5-2 3 5 4 1M12 7l-2 7 4 2 1 6M10 14l-2 4-4 2',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'
}
function I(n){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}"/></svg>`}
const logo='<svg viewBox="0 0 36 36"><path d="M1 7l14 6v18L1 24zM35 7l-14 6v18l14-7z"/><path d="M7 5l11-4 11 4-11 5z" fill="#c3fff0"/></svg>'
const fmt=n=>n.toLocaleString('ja-JP',{maximumFractionDigits:1}),money=n=>fmt(n)+'万円',sign=n=>(n>0?'+':'')+money(n),color=n=>n<0?'neg':'pos'
const btn=(txt,a,cl='',dis=false)=>`<button class="action ${cl}" onclick="${a}" ${dis?'disabled':''}>${txt}</button>`
const icon=(i,a,label)=>`<button class="iconbtn" aria-label="${label}" onclick="${a}">${I(i)}</button>`
const pair=(l,t,c='')=>`<div class="pair"><span>${l}</span><b class="${c}">${t}</b></div>`
const facts=(...arr)=>'<div class="facts">'+arr.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')+'</div>'
const tabs=(a,index,f)=>'<div class="tabs">'+a.map((x,i)=>`<button class="${i==index?'sel':''}" onclick="${f}(${i})">${x}</button>`).join('')+'</div>'
const table=(head,rows)=>`<table class="miniTable"><thead><tr>${head.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')}</tbody></table>`
const info=t=>'<div class="info">'+t+'</div>',mobile=()=>innerWidth<=760
function save(){try{localStorage.setItem(key,JSON.stringify(g));localStorage.setItem('academy-active',slot)}catch{saved=false}}
function toast(t){$('#toasts').replaceChildren();let el=document.createElement('div');el.className='toast';el.textContent=t;$('#toasts').append(el);setTimeout(()=>el.remove(),3100)}
function modal(title,html,lock=false){
 D.innerHTML=`<div class="between dialogHead"><h2>${title}</h2>${lock?'':icon('close','closeD()','閉じる')}</div><div class="content">${html}</div>`
 D.dataset.lock=lock?'1':'0';if(!D.open)D.showModal();D.scrollTop=0
}
D.oncancel=e=>{if(D.dataset.lock==='1')e.preventDefault()}
D.onclick=e=>{if(e.target===D&&D.dataset.lock!=='1'){let r=D.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeD()}}
function closeD(){D.close()}
Object.assign(paths,{
 product:'M12 3l9 5v9l-9 5-9-5V8zM3 8l9 5 9-5m-9 5v9M7.5 5.5l9 5',
 promo:'M3 10v5h4l13 4V5L7 10zM7 10v5m0 0 1 6h3l-1-5M20 10q4 2 0 4',
 bank:'M2 8L12 2l10 6v1H2z M5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
 rival:'M2 21V7h8v14m0-18h8v18m0-10h4v10M5 11h2m-2 4h2M13 7h2m-2 4h2m-2 4h2',
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 time:'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',
 brief:'M3 8h18v12H3z M8 8V4h8v4M3 12q9 5 18 0M12 13v3',
 fast:'M2 5l9 7-9 7z M12 5l9 7-9 7z'
})
function hud(){
 const c=offices(),f=totals(),d=fiscal()
 document.body.style.setProperty('--company',ink[c.color])
 $('#hud').innerHTML=`<button class="company" onclick="identity()">${logo}<span>${brandName()}<small>Academy Inc.</small></span></button><div class="kpis">${[['手元資金',g.cash,'万円','bank()'],['月利益予測',f.profit,'万円','pl()'],c.office?['企業評価額',value(),'万円','listing()']:['在籍生徒',f.n,'人','growthPlan()'],['直営校',g.schools.length,'校','schools()'],c.office?['直営生徒',f.n,'人','schools()']:['黒字達成',steady().length,'校','growthPlan()']].map(([l,n,u,a],i)=>`<button class="kpi" onclick="${a}"><div><small>${l}</small><b class="${i===1?(n<0?'red':'green'):''}">${i===1&&n>0?'+':''}${fmt(round(n))}<em>${u}</em></b></div></button>`).join('')}</div><button class="time" onclick="menu()"><b>${d.y}年${d.m}月</b><small>第${d.num}週</small></button><div class="timePlay"><button class="next" onclick="step()">${I('play')}次の週へ</button><button class="next speed" aria-label="進行速度" onclick="speed()">${I('down')}</button></div>${icon('menu','menu()','ゲームメニュー')}`
 $('#dock').innerHTML=[['map','都市','cities()'],['book','校舎','schools()'],['product','商品','studio()'],['promo','集客','marketing()'],['brief',c.office?'本社':'成長','headquarters()'],['chart','PL','pl()'],['graph','市場','market()'],['news','週報','report()']].map(([i,l,a],k)=>`<button class="nav" onclick="${a}">${I(i)}${l}${i==='news'&&g.week>readAt?'<i></i>':''}</button>`).join('')
 $('#overlay').innerHTML=`<div class="mapNav float"><button class="row" onclick="cities()">${I('pin')}${regions[region].name} ${I('down')}</button><button class="row" onclick="layers()">${I('layers')}${['全施設','空室','自社','競合'][layer]}</button><button class="row leaseButton" onclick="locations()">物件 ${lotsIn(region).filter(l=>l.offer).length?`<i>${lotsIn(region).filter(l=>l.offer).length}</i>`:''}</button></div><div class="zoom">${icon('plus','rescale(1.2)','拡大')}${icon('minus','rescale(.8333333)','縮小')}${icon('target','focusCity()','中心街')}</div>${sel===null&&g.schools.length?pulseFloat():sel===null?`<button class="headline" onclick="${g.schools.length?'report()':'locations()'}">${I(g.schools.length?'news':'campus')}<span>${g.schools.length?(g.events[0]?.[1]||'今週の経営ニュース'):'貸物件を探す'}<small>${g.schools.length?stamp(g.events[0]?.[0]??g.week):lotsIn(region).length+'件の募集区画'}</small></span></button>`:''}`
}
function speed(){modal('時間を進める',`<p>決算、合同説明会、講座開発・募集の完了、物件の重要通知、資金ショートの際は自動で停止します。</p>${[1,4,13].map(n=>btn(n+'週間進める','step('+n+')')).join('')}${btn('経営目標・難易度','menu()','light')}`)}
function cities(){
 modal('都市を移動',`${regions.map((r,i)=>{
 let rows=areas.filter(a=>a.region===i),owned=g.schools.concat(partners()).filter(b=>areas[b.id].region===i)
 return `<button class="card region region${i} ${region===i?'selected':''}" onclick="travel(${i})"><div class="between"><h2>${r.name}</h2><small>${r.title}</small></div><div class="between"><span>${owned.length}校・${sum(owned,count)}人</span><span>需要指数 ${round(offices().index[i])}</span></div><small>月額賃料 ${Math.min(...rows.map(a=>a.rent))}万円〜　給与水準 ${round(r.cost*100)}%</small></button>`
 }).join('')}${btn('この都市の物件一覧','locations()','light')}`)
}
function travel(i){region=i;layer=0;closeD();focusCity()}
function layers(){modal('地図の表示',`${['全施設','貸物件のみ',offices().office?'自社の校舎・本社':'自社の校舎','競合校の分布'].map((v,i)=>btn(v,'setLayer('+i+')',layer===i?'':'light')).join('')}${btn('物件一覧','locations()','outline')}`)}
function setLayer(i){layer=i;sel=null;closeD();detail();hud();moveMap();pins()}
function pins(){
 const items=areas.filter(a=>a.region===region).map(a=>{
 const [x,y]=at(a.u,a.v,networkSchool(a.id)?(networkSchool(a.id).big?98:74):54+8*(a.id%3)),b=networkSchool(a.id)
 if(layer===1&&(b||!lotsOf(a.id).some(available))||layer===2&&!b)return ''
 const list=g.market[a.id],best=list.slice().sort((a,b)=>b.n-a.n)[0],rival=layer===3
 if(rival&&!best)return ''
 const [state,shade,symbol]=mapBadge(a.id)
 const tag=rival?brands[best.id]:a.name,sub=rival?list.length+'社':b?(b.fc?'FC ':'')+count(b)+'人':state,sym=rival?'rival':b?'book':symbol
 const fg=rival?'#8d4a3e':b?ink[offices().color]:shade
 return `<button aria-label="${a.name} ${rival?'競合情報':b?b.fc?'FC加盟校':'校舎情報':'物件情報'}" class="spot ${a.id===sel?'active':''} ${b||rival||symbol!=='plus'?'prominent':''}" style="left:${x}px;top:${y}px;--fg:${fg}" onclick="${rival?'rivals':'selectArea'}(${a.id})"><i>${I(sym)}</i><span>${tag}${sub?' '+sub:''}</span></button>`
 })
 venues.forEach(v=>{
 if(v.kind==='hq'&&!locationHQ(region))return
 if(layer===1||layer===2&&v.kind!=='hq'||layer===3&&v.kind!=='rival')return
 const [x,y]=at(v.u,v.v,v.kind==='hq'?[113,117,124][offices().office]:v.kind==='exchange'?112:v.kind==='bank'?90:113)
 items.push(`<button class="spot prominent venue" style="left:${x}px;top:${y}px;--fg:${v.color}" onclick="${v.fn}"><i>${I(v.sym)}</i><span>${v.name}</span></button>`)
 })
 $('#markers').innerHTML=items.join('');showNetwork()
}
function fitPlan(i){
 let b=draft;b.fit=i;b.cost=listings(b.id,b.big).cost+finishings[i][1]
 edit()
}
function design(b,opening){
 const plan=finishings[b.fit||0]
 return `${panorama}${opening?tabs(finishings.map(x=>x[0]),b.fit||0,'fitPlan')+`<small>内装費 ＋${plan[1]}万円、維持費 月${plan[2]}万円<br>指導品質 ＋${plan[3]}　問い合わせ ＋${round((plan[4]-1)*100)}%</small>`:'<h3>'+plan[0]+'</h3>'}${opening?'':`<div class="card"><h3>運営の委任</h3><label><input type="checkbox" ${b.manager?'checked':''} onchange="draft.manager=this.checked;draft.lockAds=false;setEstimate()"> 校舎長に広告総額を任せる（月7万円）</label>${offices().office?`<label><input type="checkbox" ${b.manual?'checked':''} onchange="draft.manual=this.checked"> 本社の運営・採用の委任対象から外す</label><small>COOに委任中は本社の広告方針を優先します。変更後は運営方針を保存してください。</small>`:'<small>在籍率に合わせて毎週、広告費を自動調整します。</small>'}</div>`}`
}
function setEstimate(){$('#estimate').innerHTML=estimate()}

function mapSize(){
 if(!mobile()&&$('#draw'))artwork($('#draw'),sel,school(sel)?.big||large)
 let width=innerWidth
 let height=scene.parentElement.clientHeight
 scale=zoom*(mobile()?clamp(width/566,.62,.95):clamp(Math.min(width/850,height/556),.86,1.62))
 scene.style.width=Math.max(innerWidth+scale*1050,scale*2180)+'px';scene.style.height=Math.max(scene.parentElement.offsetHeight+scale*940,scale*1480)+'px'
 drawCity();moveMap();pins()
}
function moveMap(){
 const width=innerWidth,h=scene.parentElement.clientHeight,dx=sel===null||mobile()?0:$('#detail').offsetWidth+34,dy=mobile()?(sel!==null?$('#detail').offsetHeight+5:($('.weekCard')?.offsetHeight||0)):0
 let left=(width-dx-scene.clientWidth)/2+pan[0],top=(h-dy-scene.clientHeight)/2+pan[1]+(mobile()?23:-10)
 let ox=clamp(left,width-scene.clientWidth,0),oy=clamp(top,h-scene.clientHeight,0)
 pan[0]+=ox-left;pan[1]+=oy-top;scene.style.transform=`translate3d(${ox}px,${oy}px,0)`
}
let dragging=null,raf=0,touchStart=null
scene.onpointerdown=e=>{if(e.target.closest('.spot'))return;scene.setPointerCapture(e.pointerId);touchStart=[e.clientX,e.clientY];dragging=[e.clientX,e.clientY]}
scene.onpointermove=e=>{if(!dragging)return;pan[0]+=e.clientX-dragging[0];pan[1]+=e.clientY-dragging[1];dragging=[e.clientX,e.clientY];moveMap()}
scene.onlostpointercapture=scene.onpointercancel=()=>{dragging=null;touchStart=null}
scene.onpointerup=e=>{
 if(!dragging||!touchStart||Math.hypot(e.clientX-touchStart[0],e.clientY-touchStart[1])>6)return
 dragging=null;touchStart=null
 const box=scene.getBoundingClientRect(),px=e.clientX-box.left,py=e.clientY-box.top
 let hit=[...areas.filter(a=>a.region===region),...venues].sort((a,b)=>b.u+b.v-a.u-a.v).find(a=>{
  const v=a.kind,b=networkSchool(a.id)
  if(v==='hq'&&!locationHQ(region))return false
  if(layer===1&&(v||b||!lotsOf(a.id).some(available))||layer===2&&!b&&v!=='hq'||layer===3&&v&&v!=='rival')return false
  let [x,y]=at(a.u,a.v),dx=Math.abs(px-x)/scale,dy=(py-y)/scale
  let h=v?(v==='hq'?[112,152,200][offices().office]:104):b?(b.big?96:73):56+8*(a.id%3)
  return dx<82&&dy<42-dx*.51&&dy> -h-42+dx*.51
 })
 if(!hit)return
 if(hit.kind)return ({hq:headquarters,bank,exchange:market,rival:rivalHub})[hit.kind]()
 if(layer===3)rivals(hit.id);else selectArea(hit.id)
}
function rescale(f){let prev=zoom;zoom=clamp(zoom*f,mobile()?.92:.74,1.65);pan=pan.map(v=>v*zoom/prev);cancelAnimationFrame(raf);raf=requestAnimationFrame(mapSize)}
scene.onwheel=e=>{e.preventDefault();rescale(e.deltaY<0?1.09:1/1.09)}
window.onresize=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(mapSize)}
function focusCity(){zoom=1;pan=[0,0];sel=null;detail();hud();mapSize()}
function selectArea(id){
 if(partner(id))return fcDetail(id)
 closeD();if(areas[id].region!==region){region=areas[id].region;drawCity()}layer=0;sel=id;if(school(id))g.follow=id;large=preferred(id);expanded=false;detail();hud()
 let a=areas[id];pan=[-(a.u-a.v)*X*scale,-(a.u+a.v)*Y*scale];moveMap();pins()
}
function changeLot(v){large=!!v;detail();moveMap()}
function flip(){expanded=!expanded;detail();moveMap()}
function detail(){
 document.body.classList.toggle('wide',sel===null)
 const panel=$('#detail');if(sel===null){panel.innerHTML='';return}
 let a=areas[sel],b=school(sel),l=b||listings(sel,large),x=b?stats(b):null
 let close=icon('close','sel=null;detail();hud();moveMap();pins()','パネルを閉じる')
 let metrics=facts(['商圏人口',fmt(a.demand*320)+'人'],['教育支出',a.income>=92?'S':a.income>=80?'A':'B'],['競合校','<button class="pos" style="text-decoration:underline;text-underline-offset:3px" onclick="rivals(sel)">'+g.market[sel].length+'校</button>'])
 let content=b?`${facts(['在籍生徒',x.n+' / '+x.cap],['月間売上',money(x.rev)],['指導品質',round(x.quality)+'/100'])}<div class="numbers">${pair('指導形式',courses[b.course].name)}${pair('高2の基準月謝',money(b.fee))}${pair('講師',b.team.length+'人')}${health(b)}${pair('月間利益',sign(x.margin),color(x.margin))}</div>${btn('校舎を運営する','manage(sel)')}${btn('校舎のPL','pl(0,null,sel)','light')}${siblingPlot(b)}${btn('周辺の競合を見る','rivals(sel)','light')}`:
 `${metrics}${linksInfo(sel)}${tabs(lotsOf(sel).map(v=>unitLabel(v.big)+(occupant(v)?'・入居済':v.offer?'・入札':'')),+large,'changeLot')}${lotDetails(estate(sel,large))}`
 const plot=estate(sel,large)
 panel.className=expanded?'':'compact'
 panel.innerHTML=`<div class="cover"><canvas width="660" height="260" id="draw"></canvas><span class="ribbon">${b?'運営中':statusLot(plot)}</span>${close}</div><div class="mobileHead">${close}</div><div class="panel"><div class="between"><h2>${a.name}${b?'校':'駅'}</h2><span class="meta">${I('walk')}駅から徒歩${l.walk}分</span></div><div class="moreInfo">${content}</div>${!expanded?`<div class="mobileOnly"><div class="quick"><div><small>${b?'在籍生徒':plot.offer?'即決賃料':'月額賃料'}</small><b>${b?x.n+'人':money(l.rent)}</b></div><div><small>${b?'月間利益':occupant(plot)?'入居中':plot.offer?'入札締切':plot.hold?'残り期限':'開校費用'}</small><b>${b?sign(x.margin):occupant(plot)?'満室':plot.offer?(plot.offer.due-g.week)+'週':plot.hold?(plot.hold.until-g.week)+'週':money(l.cost)}</b></div>${btn(b?'校舎を運営':'物件を見る',b?'manage(sel)':'flip()')}</div></div>`:'<button class="mobileOnly muted" style="margin:10px auto 0" onclick="flip()">折りたたむ</button>'}</div>`
 if(b){
  const summary=panel.querySelector('.panel')
  summary.innerHTML=branchPulse(b)
  panel.classList.add('operating')
 }else panel.classList.remove('operating')
 if(!mobile())artwork($('#draw'),sel,l.big)
}
function render(){save();hud();detail();pins();moveMap()}
function rivals(id){
 modal(areas[id].name+'駅の競合',table(['塾名','立地','生徒数','月謝'],g.market[id].map(r=>[`<button class="pos" onclick="company(${r.id})">${brands[r.id]}</button>`,r.unit==null?'周辺':unitLabel(r.unit),r.n+'人',money(r.fee)]))+info('地域の競合が多く、競合の月謝が低いほど、問い合わせは減ります。競合校も生徒の増減に応じて規模を変えます。')+btn('地図に戻る','closeD()','light'))
}

function prepare(){
 if(sel===null||!selectable(estate(sel,large)))return locations()
 let t=g.founder?founder:hiring()[0]
 draft=previewSchool(sel,large,0,3.5,12,t);who=null;edit()
}
function manage(id){who=id;draft=structuredClone(school(id));edit()}
function setCourse(i){
 const c=courses[i]
 if(count(draft)>seats(draft,i)*draft.team.length)return
 draft.course=i;pickMethod(draft.methodId||0)
}
function teacher(i){draft.team=[hiring()[i]];edit()}
function slider(l,id,min,max,step,value){
 return `<label class="slider">${pair(l,'<span id="'+id+'Val">'+money(value)+'</span>')}<input aria-label="${l}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" oninput="setPrice('${id}',this.value)"></label>`
}
function setPrice(id,val){
 draft[id]=+val;if(id==='fee')$('#prices').textContent=priceList(draft);$('#'+id+'Val').textContent=money(draft[id]);$('#estimate').innerHTML=estimate()
}
function edit(){
 let b=draft,x=stats(b),opening=who===null,c= courses[b.course],cost=b.cost+(b.team[0].founder?0:15),t=b.team[0]
 let team=opening?g.founder?info('創業者が最初の講師を担当します。基本給24万円に地域別の給与水準を掛けた額が固定費に含まれます。'):`<h3>校舎長を採用 <small>紹介料 15万円</small></h3>${hiring().map((p,i)=>person(p,'teacher('+i+')',p.name===t.name)).join('')}`:facts(['生徒数',x.n+'人'],['講師',b.team.length+'人'],['指導品質',round(x.quality)+'/100'])
 let extra=opening?'':`${btn('学年別の広告設定','marketing(0,who)','light')}${btn('校舎のPL','pl(0,null,who)','outline')}${btn('講師の採用・異動','staff(who)','light')}${btn('周辺の競合を見る','rivals(who)','light')}${offices().office&&school(who)?.proven?btn('この校舎をFC化','fcOffer('+who+','+who+')','outline'):''}${btn('閉校について','closeSchool(who)','danger')}`
 modal(areas[b.id].name+'校の'+(opening?'開校準備':'運営'),`${opening?info(lotSummary(estate(b.id,b.big))+pair(unitLabel(b.big)+'・月額賃料',money(b.rent))+pair('週間通学者数',fmt(footfall(b.id,b.big))+'人')+(estate(b.id,b.big).offer?'<small>即決賃料で契約します。割増分は開校費にも反映されます。</small>':'')):''}${opening?methodSelect(b):pattern(method(b).name,'授業と追加指導','lessonDesk('+who+')')}${design(b,opening)}${team}${opening?'':info(health(b)+pair('在校生の平均月謝',x.n?money(x.paid):'—'))}<div class="stack"><h3>指導形式</h3>${tabs(courses.map(c=>c.name),b.course,'setCourse')}<small>講師1人あたり${seats(b)}人まで・教材費は生徒1人あたり月${fmt(x.unit*10000)}円</small></div><small>高2を基準に、高1は76%、高3は146%の月謝です。新規と次の進級から適用します。</small>${slider('高2の基準月謝','fee',c.fee-1.5,c.fee+3,.5,b.fee)}<small id="prices">${priceList(b)}</small>${opening?slider('開校時の月間広告費','ad',0,42,1,b.ad)+'<small>開校後は「集客」で学年ごとの配分と媒体を設定できます。</small>':pair('広告費（集客で設定）',money(b.ad))}<div id="estimate" class="info">${estimate()}</div>${btn(opening?(cost>g.cash?'開校資金が不足しています':money(cost)+'で開校する'):(changeCost(b)>g.cash?'切り替え資金が不足しています':'運営方針を保存'),'commit()', '',opening?cost>g.cash:changeCost(b)>g.cash)}${extra}`)
 roomView('school',b.fit||0);D.querySelectorAll('.stack .tabs button').forEach((el,i)=>el.disabled=x.n>seats(b,i)*b.team.length||(!opening&&g.week-school(who).lastChange<13&&i!==school(who).course))
}
function commit(){
 if(who===null){if(g.cash<draft.cost+(draft.team[0].founder?0:15))return;if(!openSchool(draft))return locations()}
 else {
  const fee=changeCost(draft)
  if(fee>g.cash)return
  if(fee){charge(fee,'指導形式の変更','setup',who);draft.lastChange=g.week}
  Object.assign(school(who),draft)
 }
 closeD();expanded=false;g.follow=draft.id;render();if(who===null)drawCity();toast(who===null?areas[draft.id].name+'校が開校。体験予約 '+(draft.guests?.length||0)+'組':'運営方針を更新しました')
}
function closeSchool(id){
 if(g.schools.length===1&&partners().length)return modal('FC本部の運営',info('教材開発・研修のために直営校を1校残してください。')+fcLink())
 if(g.schools.length===1&&g.plots.some(l=>l.bid))return modal('物件を確保中',info('入札結果の確定まで最後の校舎は営業を続けます。')+btn('注目物件','locations(3)'))
 let b=school(id)
 if(activeAt(id).length)return modal('募集・授業を実施中','<p>申込者への授業と募集が終了してから閉校できます。</p>'+activeAt(id).map(runRow).join(''))
 modal('閉校の確認',`<p>${areas[id].name}校の在籍生徒${count(b)}名は全員退塾し、講師も退職します。原状回復費として家賃1か月分がかかり、評判が5下がります。</p>${btn('運営を続ける','manage('+id+')','light')}${btn(money(b.rent)+'で閉校','removeSchool('+id+')','danger',g.cash<b.rent)}`)
}
function removeSchool(id){
 let b=school(id);if(b.team.some(t=>t.founder))g.founder=true
 charge(b.rent,areas[id].name+'校を閉校','setup',id);g.schools=g.schools.filter(x=>x!==b);g.rep=Math.max(1,g.rep-5);closeD();render();drawCity()
}
function empty(){
 modal('最初の校舎を開こう',`<p>地図で駅を選び、物件と指導形式を決めましょう。最初の校舎は創業者が授業を担当します。</p>${btn('物件を探す','locations()')}${sel!==null&&selectable(estate(sel,large))?btn(areas[sel].name+'校の開校準備','prepare()','light'):''}`)
}
function schools(){
 if(!g.schools.length)return empty()
 modal('校舎一覧',pattern('全校の運営','追加指導・習熟度','operations()')+fcLink()+(steady().length?btn('黒字校をもとに分校を開く','replicate()'):'')+g.schools.map(b=>{let x=stats(b);return `<div class="card"><div class="between"><b>${areas[b.id].name}校</b><span class="pill">${courses[b.course].name}</span></div>${pair('在籍生徒 / 受け持ち上限',x.n+' / '+x.cap+'人')}<div class="bar"><div style="width:${100*x.n/x.cap}%"></div></div>${pair('月間利益',sign(x.margin),color(x.margin))}${pair('講師数',b.team.length+'人')}${health(b)}<div class="row">${btn('地図で見る','selectArea('+b.id+')','light')}${btn('運営','manage('+b.id+')')}</div></div>`}).join('')+btn('新しい物件を探す','locations()','outline'))
}
function person(t,act,on=false,dis=false,r=region){return `<button class="card ${on?'selected':''}" onclick="${act}" ${dis?'disabled':''}><div class="between"><b>${t.name}</b><span>月給 ${money(t.pay*regions[r].cost)}</span></div><div class="mini">指導力 ${t.skill}　営業力 ${t.sales}</div></button>`}
function staff(id=school(sel)?.id??g.schools[0]?.id){
 if(!g.schools.length)return empty()
 let b=school(id),x=stats(b)
 modal('人事・採用',`<div class="row" style="flex-wrap:wrap">${g.schools.map(a=>`<button class="pill" ${a===b?'style="background:#027d70;color:white"':''} onclick="staff(${a.id})">${areas[a.id].name}校</button>`).join('')}</div>${info('在籍 '+x.n+'人 ／ 受け持ち上限 '+x.cap+'人 ／ 物件定員 '+b.cap+'人<br>指導力は合格・継続に、営業力は入塾率に影響します。')}<h3>在籍講師 <small>月額人件費 ${money(x.pay)}</small></h3>${b.team.map((t,k)=>person(t,'relocate('+id+','+k+')',false,false,areas[id].region)).join('')}<h3>採用候補 <small>あと${4-g.week%4}週で更新</small></h3><p>紹介料は1人15万円。採用するとすぐに月給が発生します。</p>${hiring().map((t,i)=>person(t,'hire('+id+','+i+')',false,g.cash<15||b.team.length>=6,areas[id].region)).join('')}${b.team.length>=6?info('1校につき講師は6名までです。'):''}`)
}
function hire(id,i){
 let t=hiring()[i],b=school(id)
 modal('採用の確認',`<p>${areas[id].name}校に${t.name}さんを迎えます。月給は${money(t.pay*regions[areas[id].region].cost)}、採用後の受け持ち上限は${Math.min(b.cap,(b.team.length+1)*seats(b))}人です。</p>${btn('15万円で採用','doHire('+id+','+i+')')}${btn('戻る','staff('+id+')','light')}`)
}
function doHire(id,i){let t=hiring()[i],b=school(id);if(g.cash<15)return;b.team.push(t);accept(b,t);charge(15,areas[id].name+'校で'+t.name+'を採用','hr',id);render();staff(id)}
function relocate(id,i){
 let b=school(id),t=b.team[i],can=b.team.length>1&&count(b)<=(b.team.length-1)*seats(b)
 modal(t.name,`${info(areas[id].name+'校　指導力 '+t.skill+'　営業力 '+t.sales+'<br>月給 '+money(t.pay*regions[areas[id].region].cost))}${can?g.schools.filter(a=>a!==b&&a.team.length<6).map(a=>btn(areas[a.id].name+'校へ異動','transfer('+id+','+i+','+a.id+')','light')).join('')+(t.founder?'':btn('雇用契約を終了する','transfer('+id+','+i+',null)','danger')):'<p>この講師を外すと生徒を受け持てなくなります。先に別の講師を採用してください。</p>'}${btn('人事に戻る','staff('+id+')','outline')}`)
}
function transfer(id,i,to){let t=school(id).team.splice(i,1)[0];if(to!==null)school(to).team.push(t);note(t.name+(to===null?'が退職': 'が'+areas[to].name+'校に異動'));render();staff(id)}
function education(){
 let cost=80+40*g.level
 modal('教育・教材開発',`${facts(['評判',g.rep+' / 100'],['教材レベル',g.level+' / 5'],['卒業生',sum(g.reports,r=>r.grads)+'人'])}<p>教材を改訂すると全校の指導品質が3上昇します。全校共通の教材維持費はレベルごとに9万円増えます。指導品質が高いと退塾者が減り、第一志望合格率が上がります。</p>${btn(g.level===5?'最高レベルに到達':money(cost)+'で教材を改訂','upgrade()','',g.level===5||g.cash<cost)}<h3>指導形式ごとの収容人数と標準月謝</h3>${table(['形式','講師1人あたり','標準月謝'],courses.map(c=>[c.name,c.cap+'人',money(c.fee)]))}<h3>学年構成</h3>${g.schools.length?table(['校舎','高1','高2','高3'],g.schools.map(b=>[areas[b.id].name,...b.kids])):'<small>開校後に表示されます。</small>'}<h3>第一志望合格実績</h3>${g.reports.length?table(['卒業年','卒業生','合格','合格率'],g.reports.map(r=>[r.year,r.grads,r.pass,r.grads?round(r.pass/r.grads*100)+'%':'—'])):'<p>3月の最終週に受験結果が届き、卒業生が退塾します。</p>'}`)
}
function upgrade(){charge(80+40*g.level,'教材を改訂','dev');g.level++;render();education()}
function chart(vals,label=money){
 if(vals.length<2)return ''
 let min=Math.min(...vals),max=Math.max(...vals)
 let p=vals.map((n,i)=>[i*400/(vals.length-1),80-(n-min)*72/Math.max(1,max-min)]).map(a=>a.join(',')).join(' ')
 return `<svg class="chart" viewBox="0 0 400 90" preserveAspectRatio="none"><polygon points="0,88 ${p} 400,88" fill="#def6ed" stroke="none"/><polyline points="${p}" stroke="#058574" stroke-width="3" fill="none"/></svg><div class="between"><small>最低 ${label(min)}</small><small>最高 ${label(max)}</small></div>`
}
function report(){
 readAt=g.week;hud()
 let r=g.records.at(-1)
 modal('経営週報',`${r?`<h3>${stamp(r.week)}</h3>${facts(['問い合わせ',r.leads+'件'],['入塾',r.joined+'人'],['退塾',r.left+'人'])}${pair('週次収支',sign(r.delta),color(r.delta))}${r.refund?pair('うち保証金返金',money(r.refund)):''}${pattern('追加指導の粗利',sign((r.lessonIncome||0)-(r.lessonCost||0)),'operations()')}${pattern('損益計算書','PL','pl()')}${pattern('商圏ごとの競争','首位 '+leaders().length+'駅','territory()')}${climatePanel()}${partners().length?fcLink():''}${pattern('経営と成長',stageTitle(),'growthPlan()')}${r.repay?pair('うち元本返済',money(r.repay)):''}${alerts()}${r.extra&&(r.extra.spend||r.extra.income||r.extra.expense)?info(pair('追加指導料 / 原価',fmt(r.lessonIncome||0)+' / '+money(r.lessonCost||0))+pair('短期講座の売上',money(r.extra.income-(r.lessonIncome||0)))+pair('短期講座の原価・募集費',money(r.extra.spend+r.extra.expense-(r.lessonCost||0)))):''}${labNews()}${g.bulletins.length?`<h3>物件の動き</h3>${propertyUpdates(g.bulletins.slice(0,3))}`:''}${table(['校舎','問合せ','入塾','退塾','在籍'],g.schools.map(b=>[areas[b.id].name,b.leads,b.joined,b.left,count(b)]))}${g.schools.filter(b=>count(b)>=stats(b).cap).map(b=>info(areas[b.id].name+'校は満員です。'+(stats(b).cap<b.cap?'講師を採用すると受け持ち上限が増えます。':'別の駅への出店を検討しましょう。'))).join('')}<h3>直近の収支</h3>${table(['週','生徒','売上','収支'],g.records.slice(-8).reverse().map(v=>{let d=fiscal(v.week);return [d.m+'月'+d.num+'週',v.n+'人',money(v.rev),sign(v.delta)]}))}`:'<p>最初の週を進めると、入退塾と収支が届きます。</p>'}<h3>経営ニュース</h3>${g.events.slice(0,20).map(([w,s])=>`<div class="news"><small>${stamp(w)}</small>${s}</div>`).join('')||'<small>まだニュースはありません。</small>'}`)
}
function step(n=1){
 if(!g.schools.length)return empty()
 closeD()
 let type,done=0,delta=0,joined=0,left=0,prior=g.cash
 for(let i=0;i<n;i++){
 type=advance();done++;let r=g.records.at(-1);joined+=r.joined;left+=r.left;delta+=r.delta;if(type)break
 }
 render();if(g.bulletins[0]?.week>g.week-done)drawCity()
 if(type){
  special(type)
  if(type!=='estate'&&g.landMail?.length&&D.open)D.querySelector('.content').insertAdjacentHTML('afterbegin',info(g.landMail.map(t=>t.text).join('<br>')))
  return
 }
 if(school(sel)||sel===null){showFigures(done,prior);return}
 toast((done>1?done+'週間　':'')+'入塾 '+joined+'人　退塾 '+left+'人　現金 '+sign(g.cash-prior))
}
function special(t){
 if(t==='designed')return modelDetail(venture().models.findIndex(p=>p.ready===g.week))
 if(t==='distress')return distress()
 if(t==='estate')return landReport()
 if(t==='launch')return labMail()
 if(t==='choice'){
 if(g.choice?.fair)return fairStart()
 let [title,desc,a,c,r]=decisions[g.choice.index]
 modal(title,`<p>${desc}</p>${info('費用 '+money(c)+'　'+(r?'評判 ＋'+r:'全講師の指導力 ＋3'))}${btn(a,'choose(true)','',g.cash<c)}${btn('今回は見送る','choose(false)','light')}`,true)
 }else if(t==='annual'){
 let r=g.reports[0]
 modal(r.year+'年 春の合格発表（直営）',`${facts(['卒業生',r.grads+'人'],['第一志望合格',r.pass+'人'],['評判',r.rep+'/100'])}${table(['校舎','卒業','合格','新年度在籍'],g.schools.map(b=>[areas[b.id].name,b.grad,b.pass,count(b)]))}<small>第一志望合格の実績は、高3の在籍延べ人数が年間で最多だった授業設計に蓄積されます。直営・FCの同じ設計に口コミが広がります。</small>${pair('更新を見送った生徒',r.churn+'人')}${pair('年間の税引前損益',sign(r.profit))}${pair('卒業後の月間利益',sign(totals().profit),color(totals().profit))}<p>新年度が始まりました。春は問い合わせが増えます。募集状況と講師の受け持ち上限を確認しましょう。</p>${btn('新年度へ','closeD()')}`)
 }else if(t==='loss')modal('資金ショート',`<p>4週間の決済猶予が終わり、資金不足を解消できませんでした。</p>${facts(['経営期間',g.week+'週'],['校舎',g.schools.length+'校'],['生徒',totals().n+'人'])}${pair('最終資金',money(g.cash),'neg')}${btn('新しく始める','resetGame()')}${btn('別の難易度を選ぶ','modes(true)','light')}`,true)
}
function choose(yes){
 let [title,desc,a,c,r]=decisions[g.choice.index];if(yes){charge(c,title);g.rep=Math.min(100,g.rep+r);if(!r)g.schools.forEach(b=>b.team.forEach(t=>t.skill=Math.min(100,t.skill+3)))}
 else note(title+'を見送りました。')
 g.choice=null;closeD();render()
}
const slotNames={manager:'経営者',expert:'激戦',legacy:'引き継ぎ'}
function loadSlot(id){
 try{return JSON.parse(localStorage.getItem('academy-tokyo-2-'+id))}catch{return null}
}
function switchMode(id){
 let next=loadSlot(id)
 if(!next)next=id==='legacy'?initRules(structuredClone(previous),'manager'):start(id)
 changeGame(next,id)
}
function changeGame(next,id){
 g=expand(next);region=areas[g.schools[0]?.id??4].region;layer=0;slot=id;key='academy-tokyo-2-'+id
 readAt=g.week;sel=g.schools[0]?.id??4;zoom=1;large=false;expanded=false;pan=[0,0]
 sel=null;closeD();render();mapSize()
 if(g.loss)special('loss');else if(g.crisis&&g.cash<0)distress();else if(g.choice)special('choice');else if(g.schools.length){selectArea(liveSchool().id);toast('経営を再開しました')}else toast('＋ の物件から最初の校舎を開きましょう')
}
function modes(first=false){
 const card=(id,txt)=>{
 const existing=loadSlot(id)
 return `<button class="card mode ${id===slot&&!first?'selected':''}" onclick="switchMode('${id}')"><div class="between"><b>${slotNames[id]}</b><span class="pill">${existing?stamp(existing.week):id==='legacy'?'旧版からコピー':id==='expert'?'750万円':'1,000万円'}</span></div><p>${txt}</p><strong>${existing?(existing.loss?'資金ショート・再挑戦':existing.schools.length+'校 ／ 手元 '+money(existing.cash)+' から再開'):id==='legacy'?'引き継いで続ける':'新しく始める'}</strong></button>`
 }
 modal('Academy Inc.',`<p>創業者ひとりの教室からスタート。4週連続の黒字を目指し、分校を出して教育会社を育てよう。授業を開発し、好きな経営目標に挑めます。期限はありません。</p>${card('manager','地域一番校から全国展開まで。募集の季節と校舎ごとの採算を見て出店を判断しましょう。')}${card('expert','物件の争奪戦が激化。問い合わせが減り、校舎運営費と金利が上がります。')}${(previous&&!previous.loss&&(previous.week||previous.schools.length))||loadSlot('legacy')?card('legacy','旧版のデータを残し、続きから「経営者」のルールで自由に経営できます。'):''}<small>各モードはこのブラウザに別々に保存されます。いつでもメニューから切り替えられます。</small>`,first)
}
function progress(result){
 const cleared=result.items.filter(([,v,t])=>v>=t).length
 return `<div class="card goal"><div class="between"><h3>${I('trophy')}　${pathsToGrow[venture().track]}</h3><span class="pill">${cleared} / 3</span></div>${result.items.map(([name,n,limit,unit])=>`<div>${pair(name,fmt(Math.floor((n+1e-9)*10)/10)+' / '+fmt(limit)+unit,n>=limit?'pos':'')}<div class="bar"><div style="width:${clamp(n/limit*100,0,100)}%"></div></div></div>`).join('')}<small>4週ごとに全条件を判定します。利益は開校費・譲渡収入を含む税引前損益です。</small></div>`
}
function menu(){
 modal('Academy Inc.',`${g.cash<0&&g.crisis?btn('資金繰りの危機','distress()','danger'):''}${ambitions()}${btn('経営と成長','growthPlan()','light')}${btn('銀行・資金繰り','bank()','light')}${btn('人事・採用','staff()','light')}${btn('4週間進める','step(4)','',!g.schools.length)}${btn('難易度・セーブ切替','modes()','outline')}${btn('経営のルール','guide()','light')}${btn('このモードをやり直す','confirmReset()','danger')}<small>${saved?'このブラウザに自動保存しています。':'保存が無効です。閉じると進行状況が消えます。'}<br>地図は3都市圏の模式図です。物件・商圏・経営数値は架空です。</small>`)
}
function guide(){
 modal('経営のルール',`<h3>募集と授業料</h3><p>3〜4月と夏期講習に需要が集中します。商圏が飽和すると広告の効果は弱まります。競合は自校の成長に対抗して値下げします。</p><p>月謝の変更は新規入塾者から適用します。年度末に在校生も新料金で更新します。大幅な値上げや指導品質の低下は更新辞退を招きます。指導形式の変更は13週に一度で、教材の切り替え費用も発生します。</p><h3>講師と合格実績</h3><p>受け持ち上限の約7割を超えると疲労が蓄積し、指導品質が下がります。講師を増やすか、広告を絞って負担を減らせます。合格率と指導品質によって塾の評判が変わります。</p><h3>資金と多校舎化</h3><p>創業時は校舎で事務を兼務します。2校目以降は1校につき事務外注費が月${hard()?6:4}万円。共同仕入れで教材が最大20%安くなります。4週連続で通常授業が黒字になると、分校に運営条件を引き継げます。達成校1校につき同じ都市圏の姉妹校の問い合わせは7.5%、他の都市圏では2.5%増え、最大25%です。開校後13週は紹介効果が倍になります。借入元本も毎週返済します。現金がマイナスになると4週間の決済猶予があります。特別融資は1回のみ。</p><h3>授業の設計と追加指導</h3><p>「商品」で対面・個別・映像の配分や重点学年を決定。近隣で同じ指導形式を採用すると募集が競合し、授業設計も同じなら影響が強まります。校舎の「授業」で追加指導を選択。稼働時間が長いと疲労が蓄積し、習熟度が伸び悩みます。月間利益の見込は通常授業が基準です。追加指導料と原価は毎週PLに計上します。</p><h3>短期講座と新規募集</h3><p>「商品」で短期講座を作り、開発が終わったら試験開講します。「集客」で学年別に広告費と媒体を指定します。外部募集講座は同じ学年の予算を分け合い、在校生向け商品の広告費はゼロです。1校で同時に2件まで。広告費と講師の疲労に注意しましょう。すべての校舎で募集や授業中の講座があっても、経営を続けられます。</p><h3>経営の拡大</h3><p>直営3校のうち2校で4週連続黒字を達成すると「成長」から本社を設立し、役員を雇用できます。本社家賃は月12万円、増床後は月28万円です。銀行で借り入れや財務を確認し、取引所で上場や他社株の購入、買収ができます。子会社の収支は毎週反映されます。上場条件は直営3校以上です。</p><h3>フランチャイズ</h3><p>本社設立後、黒字達成校をモデルに加盟者を選び、新規出店や直営校のFC化ができます。直営を1校残してください。加盟校は独立採算で、授業料の一部が本部の売上になります。</p>${btn('商圏と週間方針','territory()','light')}${btn('物件競争のルール','lotRules()','light')}${btn('地図へ','closeD()')}`)
}
function confirmReset(){modal('このモードをやり直しますか？','<p>「'+slotNames[slot]+'」の現在の進行状況を消去します。他のモードと旧版の記録は残ります。</p>'+btn('経営を続ける','closeD()','light')+btn('やり直す','resetGame()','danger'))}
function resetGame(){changeGame(slot==='legacy'&&previous?initRules(structuredClone(previous),'manager'):start(g.mode),slot)}
function finance(){
 const f=totals(),all=g.schools.map(stats),pay=sum(all,x=>x.pay),rent=sum(g.schools,b=>b.rent),ad=sum(g.schools,b=>b.ad)
 const due=principal(),net=f.profit*portion()-due-budgetDue(),limit=credit(),payoff=Math.min(100,g.debt)
 modal('財務・銀行',`${facts(['手元資金',money(g.cash)],['借入残高',money(g.debt)],['週次収支見込',sign(net)])}${net<0?info('今の収支では約'+Math.max(0,Math.floor(g.cash/(-net)))+'週分の運転資金が残っています。'):''}<div class="card"><h3>月次損益見込</h3>${pair('授業料収入',money(f.rev))}${pair('校舎家賃',money(rent))}${pair('人件費',money(pay))}${pair('広告宣伝費',money(ad))}${pair('教材・校舎運営費',money(f.expense-rent-pay-ad))}${pair('事務外注費',money(admin()))}${pair('教材維持費',money(g.level*9))}${pair('本社家賃',offices().office?money(officeRent()):'未契約（0円）')}${pair('役員報酬',money(salaries()))}${partners().length?pair('FCロイヤリティ',money(fcSummary().royalty))+pair('FC運営・支援費',money(fcSummary().support)):''}${pair('子会社の月間損益',sign(subProfit()))}${pair('支払利息',money(f.interest))}<div class="divider"></div>${pair('月間利益',sign(f.profit),color(f.profit))}</div>${g.records.length?'<h3>手元資金の推移 <small>直近52週</small></h3>'+chart(g.records.length===1?[hard()?750:1000,g.cash]:g.records.slice(-52).map(r=>r.cash)):''}<h3>銀行融資</h3>${info(pair('追加借入可能額',money(Math.max(0,Math.floor((limit-g.debt)/100)*100)))+pair('毎週の元本返済',money(due)))}<p>月利${hard()?'0.9':'0.6'}%。借入残高200万円ごとに週2万円を返済します。直近13週の返済後収支が黒字なら、融資枠は校舎数に応じて最大400万円増えます。</p><div class="row">${btn('100万円借入','loan(100)','',g.debt+100>limit)}${btn(payoff?money(payoff)+'返済':'繰上返済','loan(-'+payoff+')','light',!payoff||g.cash<payoff)}</div><small>月次見込は通常授業と固定費に基づきます。週次は月内の週数で按分し、元本返済を差し引きます。一時支出は別途精算します。</small>`)
}
function loan(n){
 if(n>0&&g.debt+n>credit()||g.debt+n<0||(n<0&&g.cash+n<0))return
 g.debt+=n;charge(-n,n>0?'銀行から借入':'元本を返済',null);render();finance()
}
function health(b){
 const x=stats(b)
 return `${pair('運営担当',managed(0)&&!b.manual?'COO':b.manager?'校舎長':'自分')}${activeAt(b.id).length?pair('短期講座・募集',activeAt(b.id).length+'件 実施中'):''}${pair('講師の疲労',round(b.fatigue)+' / 100 '+(x.nextFatigue>b.fatigue?'上昇中':x.nextFatigue<b.fatigue?'回復中':''),b.fatigue>=40?'neg':'')}${pair('高3の卒業予定',b.kids[2]+'人')}${pair('進級後の月利益（全員更新時）',sign(sum([0,1],i=>b.kids[i]*(feeFor(b,i+1)-x.unit))-x.fixed))}${b.promo?'<small>'+['','低学年体験講座','個別フォロー週間'][b.focus]+'　残り'+b.promo+'週</small>':''}`
}
function estimate(){
 let b=draft,x=stats(b),cost=b.cost+(b.team[0].founder?0:15),cc=changeCost(b)
 let margin=x.margin+(x.cap-x.n)*(x.typical-x.unit)
 let z=who===null?nextSite(b):null
 return `${pair('受け持ち上限',x.cap+'人（物件定員 '+b.cap+'人）')}${pair('校舎の損益分岐点',x.breakEven+'人',x.breakEven>x.cap?'neg':'pos')}${pair('月間固定費',money(x.fixed))}${z&&g.schools.length?pair('事務外注費の増加',money(z.load)+' / 月')+pair('既存校の教材費削減',money(z.gain)+' / 月')+pair('追加費用を賄う人数',z.need+'人',z.need>x.cap?'neg':'pos')+pair('紹介による問合せ増（13週）','+'+fmt(x.network*200)+'%'):''}${pair('入塾率の見込み',x.inquiries?round(sum(x.funnel,v=>v.expected)/x.inquiries*100)+'%':'—')}${overlap(b)?pair('近隣自校との競合','問合せ −'+round(overlap(b)*100)+'%'):''}${pair('今週の入塾 / 退塾予測',fmt(x.expected)+'人 / '+fmt(x.lossRate*x.n)+'人')}${pair('今の募集構成で満員時の利益',sign(margin),color(margin))}${who===null?pair('開校後の資金',money(g.cash-cost),color(g.cash-cost))+pair('開校直後の全社月間利益',sign(z.after),color(z.after))+(z.cash>=0&&isFinite(z.runway)?pair('入退塾なしでの資金余力',z.runway+'週',z.runway<13?'neg':''):''):pair('現在の人数での月間利益',sign(x.margin),color(x.margin))}${cc?pair('形式の切り替え費用',money(cc),'neg'):''}${x.premium>.20?'<small class="neg">地域の支出水準と評判に対して月謝が高く、入塾・更新に苦戦しそうです。</small>':''}${x.breakEven>x.cap?'<small class="neg">今の体制では満員でも赤字です。</small>':''}`
}
function alerts(){
 const issues=[]
 let f=totals(),net=f.profit*portion()-principal()
 if(g.cash<0)issues.push('資金不足。メニューから決済猶予を確認してください。');else if(net<0&&g.cash<-net*13)issues.push('運転資金は約'+Math.floor(g.cash/-net)+'週分です。財務で融資枠を確認してください。')
 for(let b of g.schools){
  let x=stats(b),prefix=areas[b.id].name+'校　'
  if(b.fatigue>40)issues.push(prefix+'講師の疲労 '+round(b.fatigue)+'/100。指導品質が落ちています。')
  if(x.breakEven>x.cap)issues.push(prefix+'満員でも赤字になる費用構成です。')
  if(fiscal().k>42&&b.kids[2]>0)issues.push(prefix+'卒業予定 '+b.kids[2]+'人。進級後は新料金で契約を更新します。')
  if(x.n===x.cap&&b.ad)issues.push(prefix+'満員のまま広告費を月'+money(b.ad)+'支払っています。')
 }
 return issues.map(s=>'<div class="caution">'+s+'</div>').join('')
}
hud();detail();mapSize();
if(!active)modes(true);else if(g.loss)special('loss');else if(g.crisis&&g.cash<0)distress();else if(g.choice)special('choice');else if(g.schools.length)selectArea(liveSchool().id)

