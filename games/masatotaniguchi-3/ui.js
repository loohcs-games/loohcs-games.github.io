const successionMode=new URLSearchParams(location.search).get('mode')==='succession'
const key=successionMode?'academy-succession-1':'academy-rail-1',pane=$('#pane'),dialog=$('#dialog'),atlas=$('#atlas')
let g
try{g=JSON.parse(localStorage.getItem(key))}catch{}
const newCareer=!g?.street
if(newCareer){
 g=boot()
 if(successionMode)inheritNetwork()
}
extendNation(g);ensurePeople();assets();setupExchange()
for(const p of g.corp.prices)p.basis??=p.stake*p.quote
let cityNo=g.city,visible=g.here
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
function toast(t,duration=2200){clearTimeout(timeout);$('#toast').textContent=t;$('#toast').classList.add('show');timeout=setTimeout(()=>$('#toast').classList.remove('show'),duration)}
function save(){g.city=cityNo;try{localStorage.setItem(key,JSON.stringify(g))}catch{toast('保存できません。ブラウザの空き容量を確認してください')}}
function go(fn,...args){
 $('#toast').classList.remove('show')
 if(currentPage)chain.push({...currentPage,scroll:$('.content')?.scrollTop||0})
 currentPage={fn,args};fn(...args);pane.animate([{opacity:.5,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:135})
}
function root(fn,...args){chain=[];currentPage=null;go(fn,...args)}
function again(...args){currentPage.args=args;currentPage.fn(...args)}
function refresh(){if(currentPage)currentPage.fn(...currentPage.args)}
function prev(){
 if(!chain.length)return hidePanel()
 currentPage=chain.pop();refresh();$('.content').scrollTop=currentPage.scroll
}
function hidePanel(){releaseCamera();chain=[];currentPage=null;pane.hidden=true;document.body.classList.remove('panel');nav()}
function sheet(title,html,foot='',section=''){
 if(focusLot&&currentPage?.fn!==property)releaseCamera()
 if(!atlas.hidden)dismissMap();pane.dataset.area=section;pane.hidden=false;document.body.classList.add('panel')
 pane.innerHTML=`<div class="title">${chain.length?iconBtn('back','prev()','戻る'):''}<h2>${title}</h2>${iconBtn('close','hidePanel()','閉じる')}</div><div class="content">${html}</div>${foot?'<footer>'+foot+'</footer>':''}`
 nav(section)
}
function confirmIt(title,body,f,ok='実行する'){
 dialog.innerHTML=`<h2>${title}</h2>${body}<div class="pair">${btn('キャンセル','dialog.close()','ghost')}${action(ok,'dialog.close();'+f)}</div>`
 dialog.showModal()
}
function done(t,fn,...args){flash='';paint();if(fn)root(fn,...args);else hidePanel();if(t)toast(t)}
function update(){const top=$('.content').scrollTop;paint();refresh();$('.content').scrollTop=top}

const val=id=>+$('#'+id).value,stationLabel=id=>place(id)+'駅',code=id=>'TOFSANIKHRUY'[areas[id].region]+String(id-cityStart[areas[id].region]+1).padStart(2,'0')
Object.assign(paths,{
 key:'M14 6a5 5 0 1 1-2 9l-3 3H6v3H2v-4l8-8a5 5 0 0 1 4-3M16 10h.1',
 route:'M8 3h8q3 0 3 3v9q0 3-3 3H8q-3 0-3-3V6q0-3 3-3M5 11h14M8 14h.2m7 0h.2M8 18l-3 3m11-3 3 3M9 6h6',
 hat:'M1 9l11-5 11 5-11 5L1 9M5 11v6q7 5 14 0v-6M22 10v7',
 door:'M3 21h18M6 21V4h12v17M14 13v1M6 4l6-2v19',
 volume:'M3 10v5h4l5 4V5L7 10H3M16 8q4 4 0 8m3-11q7 7 0 14',
 silent:'M3 10v5h4l5 4V5L7 10H3M16 10l5 5m0-5-5 5',
 mail:'M2 5h20v14H2zM2 6l10 8 10-8',
 people:'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 20q0-6 7-6t7 6M16 4q6 4 0 8m2 2q4 1 4 6',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 cash:'M2 5h20v14H2zM12 9a3 3 0 1 0 .1 6 3 3 0 0 0-.1-6M5 12h.1m13.9 0h.1',
 flag:'M5 22V3q6-3 10 0l5 1v10q-5 0-8-2t-7 0'
})
const logo=()=>`<svg viewBox="0 0 48 48" width="45" height="45" aria-hidden="true"><path fill="#ffcd66" d="M3 29 22 5l4 11-11 15z"/><path fill="#fbf9f2" d="m12 35 15-18 18-5-22 26z"/><path fill="#56d8ba" d="m26 38 7-9 11 12z"/></svg>`
let audioCtx
function chime(mode=0){
 if(g.mute)return
 try{
 audioCtx??=new(window.AudioContext||window.webkitAudioContext)()
 const a=audioCtx;if(a.state==='suspended')a.resume()
 const sequence=[[392,523],[523,659,784,1046],[349,294],[440,554,659],[587]]
 sequence[mode].forEach((f,i)=>{
  const o=a.createOscillator(),gain=a.createGain(),t=a.currentTime+.088*i
  o.frequency.value=f;o.type='sine';gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.08,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.4);o.connect(gain);gain.connect(a.destination);o.start(t);o.stop(t+.45)
 })
 }catch{}
}

Object.assign(paths,{calendar:'M3 5h18v16H3zM3 10h18M7 3v4m10-4v4M8 15h1m5 0h1',coin:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M8 7l4 6 4-6m-8 6h8m-8 3h8m-4-3v6',tower:'M2 20h20M3 8l9-5 9 5v2H3zM6 10v8m6-8v8m6-8v8',bell:'M4 17h16l-2-4V9a6 6 0 1 0-12 0v4zM10 20q2 3 4 0',info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5m0-9v.4',chart:'M3 20h18M6 16v-4m6 4V7m6 9V4',check:'M4 12l5 5L21 5'})
function nav(active=''){
 const first=!g.schools.length
 const opts=[['map','街','dismissMap();hidePanel()'],first?['key','物件','root(properties)']:['school','校舎','root(network)'],first?['hat','商圏','root(district,visible)']:['lab','講座','root(products)'],first?['tower','銀行','root(bank)']:['ad','集客','root(marketing)'],['bank','財務','root(accounts)'],['firm','会社','root(company)']]
 $('#dock').innerHTML=opts.map(([k,n,f])=>btn(ico(k,22)+'<span>'+n+'</span>',f,active===k||(!active&&k==='map'&&pane.hidden&&atlas.hidden)?'selected':'')).join('')
}
function paint(){
 g.here=visible;cityNo=g.city=areas[visible].region
 const id=visible,d=fiscal(),n=totalKids(),r=g.records.at(-1),read=g.journal.filter(v=>v.w>(g.read??-1)).length
 document.documentElement.style.setProperty('--brand',colour())
 $('#bar').innerHTML='<div class="account float">'+btn('<i>'+ico('hat',27)+'</i><span><small>'+brandName()+'</small><b>'+cashHeader()+'</b></span>','root(accounts)','balance')+
 (r?btn('<span><small>先週の損益</small><b class="'+tone(r.profit)+'">'+sg(r.profit)+'円</b></span>','root(report,1)','delta'):'')+'</div>'+
 btn('<i>'+ico('route')+'</i><span><small>'+cityNames[cityNo]+'・'+districts[id]+'エリア</small><b>'+stationLabel(id)+'</b></span>'+ico('down',17),'routes()','stationSign float')+
 '<div class="time float">'+btn('<span><small>'+d.y+'年 '+d.m+'月</small><b>第'+d.num+'週</b></span><i>'+ico('next',17)+'<b>'+(g.loss?'終了':'翌週')+'</b></i>','tick(1)','play',false,stamp(g.week)+'　翌週へ')+iconBtn('fast','root(speed)','早送り')+'</div>'
 $('#controls').innerHTML='<div class="letters">'+btn(ico('mail',22)+(read?'<sup>'+Math.min(99,read)+'</sup>':''),'root(report)','float icon',false,'社長室')+iconBtn('more','root(settings)','ゲーム設定')+'</div>'+
 '<div class="tools">'+btn(ico('stack'),'layers()','float icon '+(layer?'on':''),false,'地図の表示')+iconBtn('target','recenter()','駅に戻る')+'<div class="zooms float">'+iconBtn('plus','zoom(1.24)','拡大')+iconBtn('minus','zoom(.81)','縮小')+'</div></div>'
 const token=[cityNo,[0,1,1,0,2,0,0,0,0,0,3,3,0][d.m],brandName(),colour(),offices().hqSite,g.schools.map(s=>s.id+'-'+s.fit+'-'+Math.floor(count(s)/15))].join('|')
 if(token!==imageKey){imageKey=token;cache.clear()}
 labelMap=''
 layoutStreet();nav(currentPage&&pane.dataset.area||'');newsBar();save()
}
function recenter(){hidePanel();resetView();layoutStreet()}
function layers(){sheet('地図の表示',group(['すべての施設','物件と自社校だけ','競合の在籍人数','建物のみ'].map((a,i)=>link(a,i===layer?ico('check'):'','layer='+i+';labelMap="";hidePanel();layoutStreet()','stack')).join(''))+link('路線図','エリアを切り替える','routes()','route'))}
function pressSpot(p){
 if(!pane.hidden)hidePanel()
 if(p.id!==visible){visible=p.id;paint()}
 const {id,type,big,rid}=p
 if(type==='station')return routes()
 if(type==='lot')return root(property,id,big)
 if(type==='mine')return root(partner(id)?franchisePage:branch,id)
 if(type==='hq')return root(hq)
 if(type==='arena')return root(clubPage,areas[id].region)
 if(type==='bank')return root(bank)
 if(type==='rival'&&auctionAt(id)?.from===rid)return root(auctionRoom,id,auctionAt(id).no)
 if(type==='rival')return root(rival,id,rid)
 if(type==='high'&&school(id)?.pitch)return root(tender,id)
 root(district,id)
}
function pin(t,i){
 const {id,type,rid,big}=t,b=networkSchool(id),l=estate(id,big)
 let info='',k=type,icon='',name=''
 if(type==='lot'){
  name=l.hold?'確保中':l.bid?'入札済み':l.offer?'競合入札':'テナント募集'
  if(l.offer)k='bid'
  if(!big&&freehold(id)&&!l.hold&&!l.offer)name='自社ビル・募集'
  if(l.hold)k='mine'
  icon=ico(l.offer?'clock':'key',18)
  info=(l.offer?'残り'+(l.offer.due-g.week)+'週':'月 '+cash(listings(id,big).rent)+'円')
 }else if(type==='mine'){
  name=(!b.big&&freehold(id)?'自社ビル・':'')+(b.fc?'FC ':'')+place(id)+'校';info=b.build?'工事中・あと'+b.build+'週':count(b)+'人　'+sg(b.fc?fcIncome(b)-fcCost(b):stats(b).margin)+'/月';icon=ico('hat',20)
 }else if(type==='high'){name=localSchool(id);icon=ico('hat',17);if(b?.pitch)info='公募受付中'}
 else if(type==='rival'){
  const r=g.market[id].find(z=>z.id===rid)
  name=brands[rid];icon='<i style="background:'+corpColors[rid]+'">'+firstChar(name)+'</i>'
  if(auctionAt(id)?.from===rid)info='売出中・あと'+(auctionAt(id).due-g.week)+'週'
  else if(layer===2)info=r.n+'人'
  else if(r.special?.until>g.week)info='無料講座'
  else if(offices().prices[rid].owned)info='子会社'
 }else if(type==='arena'){
  const t=assets().league[areas[id].region]
  name=t.name;icon=ico('flag',16);info=t.w+'勝 '+t.l+'敗'
 }else if(type==='bank'){name='中央銀行';icon=ico('tower',16)}
 else if(type==='hq'){name='本社';icon=ico('firm',18)}
 else if(type==='station')name=stationLabel(id)
 if(type==='mine'&&saleAt(id))info='買収提案 '+cash(saleAt(id).price)
 if(t.id!==visible&&type==='lot')name=place(t.id)+'・'+(l.offer?'入札':'物件')
 return '<button class="spot '+k+'" data-spot="'+i+'" onclick="pressSpot(spots['+i+'])"><span>'+icon+'<b>'+name+'</b></span>'+(info?'<strong>'+info+'</strong>':'')+'</button>'
}
function markers(){
 const token=spots.map(p=>p.i+':'+p.j+':'+p.type).join(',')
 const host=$('#labels')
 if(token!==labelMap||!host.children.length){labelMap=token;host.innerHTML=spots.map(pin).join('')}
 const used=sw<=810?[[sw-64,sh-268,sw,sh-120],[0,0,sw,119],[0,sh-138,sw,sh]]:[[sw-75,sh-290,sw,sh],[sw-75,0,sw,202],[0,0,sw,86],[sw/2-272,sh-156,sw/2+272,sh]],rank={mine:1,lot:2,hq:3,arena:4,rival:4,bank:6,high:5,station:7,side:8}
 const list=Array.from(host.children).sort((a,b)=>rank[spots[+a.dataset.spot].type]-rank[spots[+b.dataset.spot].type])
 for(const el of list){
  const t=spots[+el.dataset.spot],main=['lot','mine','hq'].includes(t.type),x=round(midX+t.x*unit),y=round(midY+(t.y-t.h-(main?20:11))*unit),other=t.id!==visible
  let show=layer!==3&&!focusLot&&t.type!=='side'&&!(t.type==='station'&&!other)&&(!other||main||t.type==='station')&&(!layer||main||layer===2&&t.type==='rival')&&x>10&&x<sw-10&&y>78&&y<sh-96
  if(!main&&unit<.72&&t.type!=='station')show=false

  if(show){
   const w=el.w0??=el.offsetWidth||100,h=el.h0??=el.offsetHeight||38
   const xx=clamp(x,w/2+8,sw-w/2-8)
   const rect=[xx-w/2-4,y-h-6,xx+w/2+4,y+5]
   if(used.some(a=>rect[2]>a[0]&&rect[0]<a[2]&&rect[3]>a[1]&&rect[1]<a[3]))show=false
   if(show){used.push(rect);el.style.transform='translate3d('+round(xx)+'px,'+y+'px,0) translate(-50%,-100%)';el.style.setProperty('--offset',(x-xx)+'px')}
  }
  el.style.visibility=show?'visible':'hidden'
 }
}
function cashHeader(){
 const amount=Math.abs(g.cash)
 if(amount>=10000)return (g.cash<0?'−':'')+(amount/10000).toFixed(2)+'億円'
 return amount>=1000?cash(g.cash)+'円':toYen(g.cash)
}
function newsBar(){
 const due=decisions().find(t=>t.important||t.key.startsWith('s'))
 const id=visible,b=networkSchool(id),r=g.records.at(-1),lot=lotsOf(id).find(t=>t.bid||t.hold),msg=g.journal.find(e=>e.w===g.week&&e.kind==='opening')||g.journal.find(e=>e.w===g.week&&e.hot&&(e.page!=='saleRoom'||saleAt(e.args[0])?.no===e.args[1]&&!saleAt(e.args[0]).pending)&&(e.page!=='executives'||!e.title.includes('相談')&&!e.title.includes('回答期限')))
 let label='開業準備',title='街の募集看板から、最初の校舎を選ぼう',linkTo='root(properties)',icon='key'
 if(g.loss){label='営業終了';title='資金が尽きました';linkTo='root(settings)'}
 else if(g.cash<0){label='要対応';title='資金不足　猶予は残り'+(5-g.crisis)+'週';linkTo='root(bank)'}
 else if(due){label='残り'+(due.due-g.week)+'週';title=due.title;linkTo='root('+due.fn+')';icon='clock'}
 else if(lot){label=place(id);title=lot.bid?'入札結果まであと'+(lot.offer.due-g.week)+'週':'契約期限まであと'+(lot.hold.until-g.week)+'週';linkTo='root(property,'+[id,lot.big]+')'}
 else if(b?.build){label=place(id)+'校';title='開校まであと'+b.build+'週 ・ 先行広告を設定';linkTo='root(marketing,'+id+')';icon='clock'}
 else if(msg){label='速報';title=msg.title;linkTo='openStory('+g.journal.indexOf(msg)+')';icon='bell'}
 else if(g.schools.length&&r){label='先週';title='入塾 '+r.joined+'人　退塾 '+r.left+'人　損益 '+sg(r.profit);linkTo='root(report,1)';icon='chart'}
 else if(g.week){label=stationLabel(id);title='空き物件 '+lotsOf(id).filter(available).length+'件 ・ 沿線で探す'}
 $('#paper').innerHTML=btn(ico(icon,19)+'<b>'+label+'</b><span>'+title+'</span>',linkTo,'lead')
}

function dismissMap(){atlas.hidden=true;document.body.classList.remove('rail')}
function visit(id){
 visible=id;resetView();dismissMap();hidePanel();chime(0);paint()
}
function routes(r=cityNo,mode=0,grade=-1){
 if(!atlas.hidden&&r===cityNo&&atlas.dataset.zone==r&&arguments.length===0){dismissMap();nav();return}
 hidePanel();atlas.hidden=false;atlas.dataset.zone=r;document.body.classList.add('rail')
 nav('route')
 const a=areas.filter(v=>v.region===r),colors=['#ed7853','#327dbe','#09997e','#bd5894']
 const paths=railLines[r].map((s,i)=>`<polyline points="${s.map(id=>zone(id).join(',')).join(' ')}" stroke="${colors[i]}" fill="none" stroke-width="1.3" stroke-linejoin="round"/>`).join('')
 const head='<div class="railHeader">'+cityPicker(r,'routes(+this.value,'+[mode,grade]+')')+btn('全国比較','root(cityGuide,'+r+')','ghost')+iconBtn('close','dismissMap();nav()','街に戻る')+'</div>'+
 '<div class="mapGrades">'+tabs(['路線・物件','勢力図','校舎売買'],mode,i=>i===2?'root(tradeRoomPage)':'routes('+[r,i,grade]+')')+'</div>'
 if(mode)return marketOverlay(r,grade,head,paths)
 atlas.innerHTML=head+
 '<div class="diagram"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M5 100Q0 55 59 75T89 14L110 0V100" fill="#b4dfdf"/><path d="M10 -2Q10 51 60 52T96 110" fill="none" stroke="#b4dfdf" stroke-width="2"/>'+paths+'</svg>'+
 a.map(v=>{
  let i=v.id,b=networkSchool(i),[x,y]=zone(i),l=lotsOf(i).find(l=>l.offer||l.hold),rent=lotsOf(i).filter(available).map(l=>listings(i,l.big).rent)
  const value=b?(b.build?'工事中':(b.fc?'FC ':'')+count(b)+'名'):l?.bid?'入札中':l?.hold?'予約中':l?'残り'+(l.offer.due-g.week)+'週':rent.length?Math.min(...rent)+'万〜':'満室'
  return `<button class="stop ${b?'ours':l?'rush':''} ${i===visible?'here':''}" onclick="${leadAt(i)?'inviteMap':'visit'}(${i})" style="left:${x}%;top:${y}%"><i></i><b>${v.name}</b><small>${value}</small>${leadAt(i)?'<em>紹介 '+leadAt(i).list.length+'</em>':g.boom?.id===i&&g.boom.until>g.week?'<em>需要増</em>':''}</button>`
 }).join('')+'</div><div class="railFoot"><span>'+cityNames[r]+'　自社 '+all().filter(b=>areas[b.id].region===r).length+'校</span>'+btn('物件比較','formCity('+r+')','ghost')+'</div>'
}
function formCity(r){if(r!==cityNo)visit(hub[r]);else dismissMap();root(properties)}
function tick(n){
 if(g.loss)return root(settings)
 const stay=n===1&&[tradeRoomPage,auctionRoom,saleRoom,stationRace,inbox,coverageRoom,accounts,branch,products,rival,district,stock,directorRoom,executives,capTable,investments,buildingDesk,clubPage].includes(currentPage?.fn)?{fn:currentPage.fn,args:currentPage.args,top:$('.content')?.scrollTop||0}:null
 const desk=currentPage?.fn===trials&&n===1?currentPage.args[0]:null
 dismissMap();hidePanel()
 const old=g.week,prev=g.cash
 for(let i=0;i<n;i++){if(advance()||g.loss)break}
 const recent=g.records.slice(old),messages=g.journal.filter(v=>v.hot&&v.w===g.week)
 const opened=g.schools.find(v=>v.build===0&&v.weeks===0)
 if(opened){visible=opened.id;resetView();party=performance.now()+1800}
 messages.sort((a,b)=>Number(b.page==='stock')-Number(a.page==='stock'))
 if(opened)messages.sort((a,b)=>(b.kind==='opening')-(a.kind==='opening'))
 const big=opened||messages.some(v=>v.kind==='profit')
 chime(big?1:g.cash<0?2:messages.length?3:0)
 paint()
 if(!soft.matches)$('#bar .play span').animate([{opacity:.2,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:235})
 if(g.loss)return root(settings)
 if(g.cash<0)return root(bank)
 if(g.week===old+1&&!soft.matches&&networkSchool(visible)?.lastDraw?.w===g.week-1){
  const t=g.street[visible]
  for(const marker of $('#labels').children){
   const item=spots[+marker.dataset.spot],ours=item.type==='mine'
   if(item.id!==visible)continue; if(!ours&&item.type!=='rival')continue
   const n=ours?networkSchool(visible).joined:sum(t.results.find(o=>o.id===item.rid)?.n||[])
   if(!n)continue
   const chip=document.createElement('div');chip.className='justJoined'
   chip.textContent='+'+n+'人';marker.append(chip)
   setTimeout(()=>chip.remove(),2100)
  }
 }
 if(g.week%52===0&&g.schools.length)return root(annual)
 if(desk!=null&&school(desk))return root(trials,desk,1)
 if(stay?.fn===saleRoom)return root(saleRoom,...stay.args)
 if(stay?.fn===auctionRoom&&!auctionAt(stay.args[0]))return root(tradeRoomPage,2)
 if(stay&&!opened&&!messages.length){
  root(stay.fn,...stay.args)
  $('.content').scrollTop=stay.top
  return
 }
 if(g.schools.length||messages.length)toast((big?'★ ':'')+(messages.length?messages[0].title:(g.week-old)+'週　新入塾 '+sum(recent,r=>r.joined)+'人　現金 '+sg(g.cash-prev)),big?3100:1700)
 else toast(stamp(g.week))
}
function speed(){
 sheet('経営カレンダー',group(row(stamp(g.week),'卒業まで '+(52-fiscal().k)+'週')+decisionButton())+
 '<h3>次の決裁まで進める</h3>'+group(hint('通常の速報は後でまとめて確認。契約の期限、役員の退任相談、売買結果、資金不足、決算などで止まります。任意の公募や紹介は期限を過ぎることがあります。')+
 action('決裁まで早送り　最長13週','quickTime(13)',g.loss)+btn('決裁まで早送り　最長52週','quickTime(52)','ghost',g.loss))+
 '<h3>速報ごとに止める</h3><div class="pair">'+[1,4,13,52].map(n=>btn(n+'週','tick('+n+')','ghost',g.loss)).join('')+'</div>'+
 group(link('社長室','お知らせ','go(report)','mail')+link('決算記録',g.reports.length+'期','go(annual)','bank')))
}
function openStory(index){
 const n=g.journal[index];if(!n)return
 const [id]=n.args,b=networkSchool(id)
 const acts={saleRoom,tradeRoomPage,auctionRoom,coverageRoom,executives,capTable,investments,buildingDesk,clubPage,cityGuide,directorRoom,tenderDesk,rival,stock,trials,invites,lab:products,products,sell,planPage,goals,district,branch,tender,visit,leadership,marketing,properties,lotNews,annual,hq}
 if(['branch','tender','leadership','trials'].includes(n.page)&&(!b||b.fc))return visit(id)
 if(n.page==='visit'||n.page==='lotNews')return acts[n.page](...n.args)
 if(!acts[n.page])return root(report)
 go(acts[n.page],...n.args)
}
function lotNews(id,big){visit(id);const b=networkSchool(id);if(!b)root(property,id,big);else root(district,id)}
function report(tab=0){
 g.read=g.week;save();newsBar();$('.letters sup')?.remove()
 const r=g.records.at(-1)
 sheet('社長室',decisionButton()+tabs(['受信箱','経営週報','沿線ニュース'],tab,i=>'again('+i+')')+
 (tab===0?g.journal.slice(0,50).map((n,i)=>btn('<small>'+stamp(n.w)+'</small><b>'+n.title+'</b><span>'+n.body+'</span>','openStory('+i+')','story '+n.kind)).join('')||hint('出店情報・入札結果や、校舎長からの連絡が届きます。'):
 tab===1?(r?group(row(stamp(r.week),'直営 '+r.n+'名')+kpi(['売上',cash(r.rev)],['週損益',sg(r.profit),tone(r.profit)],['返済',cash(r.repay)])+row('入塾 / 退塾',r.joined+' / '+r.left+'人')+row('問い合わせ',r.leads+'件')+spark(g.records.slice(-26).map(v=>v.cash),'#087864')+hint('過去26週の現預金残高')+link('財務諸表','PL・BS','go(accounts)'))+g.schools.map(b=>group(link(place(b.id)+'校',stats(b).n+'人','go(branch,'+b.id+')')+row('今週の入塾',b.joined+'人')+row('通常月益',sg(stats(b).margin),tone(stats(b).margin)))).join(''):hint('週を進めると業績が届きます。')):
 group(g.events.slice(0,60).map(([w,t])=>'<article><small>'+stamp(w)+'</small>'+t+'</article>').join('')||hint('まだ記事はありません。'))),
 link('経営カレンダー','早送り','go(speed)','clock'))
}
function annual(){
 sheet('年度決算',g.reports.map(a=>group('<h3>'+a.year+'年3月期</h3>'+row('卒業生',a.grads+'人')+row('第一志望合格',a.pass+'人')+row('更新辞退',a.churn+'人')+row('直営と本部の税引前損益',sg(a.profit),tone(a.profit)))).join('')||hint('毎年3月末に高3が卒業し、高1・高2が進級します。'),action('新年度の生徒を集める','go(marketing)'))
}

