const lotName=(id,big)=>place(id)+(big?'駅前タワー':districts[id]==='文化'?'劇場通り':'商店街ビル')+(big?' 4F':' 2F')
const human=n=>n+'人',rivalName=r=>brands[r.id]
const pendingAt=id=>lotsOf(id).find(l=>l.hold||l.bid)
const logoBox=(k,text)=>`<span class="mark"><i style="background:${corpColors[k]||colour()}">${firstChar(text)}</i>${text}</span>`
const salaryName=b=>companyRole(b)
function properties(sort=0,big=false,c=0){
 let data=areas.filter(a=>a.region===cityNo&&!networkSchool(a.id)).map(a=>{
  const l=estate(a.id,big),b=previewSchool(a.id,big,c,courses[c].fee,12,g.founder?founder:hiring()[0])
  return {a,l,b,x:stats(b)}
 }).filter(({a,l})=>available(l)&&(sort!==2||l.offer||l.hold)&&(sort!==3||g.saved.includes(a.id)))
 data.sort((x,y)=>sort===1?y.x.expected-x.x.expected:schoolRent(x.b)-schoolRent(y.b))
 sheet('物件を探す',cityPicker(cityNo,'switchListings(+this.value,'+[sort,big,c]+')')+tabs(['商店街','駅前大型'],+big,i=>'again('+[sort,!!i,c]+')')+tabs(['家賃順','需要順','入札・予約','お気に入り'],sort,i=>'again('+[i,big,c]+')')+
 opt('試算する授業','classType',courses.map(v=>v.name),c,'again('+[sort,big]+',+this.value)')+
 (data.map(({a,l,b,x})=>btn(row('<b>'+a.name+'</b>　'+tag(l.offer?statusLot(l):l.hold?'確保中':districts[a.id],l.offer?'warn':''),'月 '+cash(schoolRent(b)))+kpi(['初期費用',cash(b.cost+(g.founder?0:15))],['損益分岐',x.breakEven+'人'],['週の通学者',fmt(footfall(a.id,big))+'人']),'scout('+[a.id,big,c]+')','card')).join('')||hint('該当する物件がありません。'))+hint('標準月謝・広告月12万・現時点の需要で試算。入札中は即決時の家賃。'),btn('路線図から選ぶ','routes()','ghost'))
}
function switchListings(i,sort,big,c){visible=hub[i];resetView();paint();again(sort,big,c)}
function scout(id,big,c){visible=id;resetView();paint();go(property,id,big,c)}

function property(id,big=false,c=0){
 const a=areas[id],l=estate(id,big),d=listings(id,big),o=l.offer,v=occupant(l),hold=pendingAt(id),base=baseListing(id,big).rent
 const price=d.rent,fav=g.saved.includes(id),other=networkSchool(id)||auctionAt(id)?.bid||hold&&hold!==l
 const tabsTop=tabs(lotsOf(id).map(t=>t.big?'駅前タワー':'商店街'),+big,i=>'again('+[id,!!i,c]+')')
 const brief='<div class="deal">'+row(tag(statusLot(l),o?'warn':''),btn(ico('star',18)+(fav?' 保存済み':' 保存'),'favorite('+id+')','micro'))+
 '<div class="rent"><b>'+cash(!big&&freehold(id)&&!v?0:price)+'円</b><small> / 月　'+stationLabel(id)+'から徒歩'+d.walk+'分</small></div>'+
 kpi(['物件定員',d.cap+'人'],['通学者 / 週',fmt(footfall(id,big))+'人'],['初期費用',cash(d.cost+(g.founder?0:15))])+'</div>'
 let options='',foot=''
 if(other||v||l.bid){
  options=group(hint(v?rivalName(v)+'が営業中。更新まで'+Math.max(0,v.until-g.week)+'週。':l.bid?'月'+cash(l.bid.rent)+'で入札済み。結果は'+(o.due-g.week)+'週後です。':'この駅では別の区画を利用中です。')+(v?link('競合の教室を見る',rivalName(v),'go(rival,'+[id,v.id]+')'):''))
  foot=l.bid?action('入札結果まで進める','tick('+(o.due-g.week)+')'):action('街を見に行く','visit('+id+')')
 }else{
  if(o)options=group(row(logoBox(o.i,brands[o.i]+' が入札中'),'残り'+(o.due-g.week)+'週','neg')+
   hint('即決なら月'+cash(price)+'で契約。入札では相手より高い賃料を提示した場合に限り、契約できます。')+
   slider('入札する月額賃料','offerRent',Math.ceil((base+price)/2),base+1,price-1,1,'')+
   btn('保証金 '+cash(base)+'で入札する','reserve('+[id,big,true]+')','ghost',g.cash<base)+
   hint('落選時は全額返金。落札後は4週間確保し、契約時に保証金を充当します。')+link('相手の資金と戦略','','go(stock,'+o.i+')','chart'))
  else if(!l.hold)options=group(link('4週間だけ確保する','予約金 '+cash(base),'reserve('+[id,big,false]+')','clock')+hint('予約金は契約時に充当されます。期限を過ぎると返金されません。'))
  if(offices().office&&steady().length&&!big&&!l.hold&&!o)options+=link('FCで開校','加盟条件','go(fcContract,'+id+')')
  foot=action(o?'即決で開校プランを作る':'この物件で開校プランを作る','go(designSite,'+[id,big,c]+')')
 }
 const intro=tradeLinkAt(id)+group(hint(localText[districts[id]])+(!big?buildingLink(id):'')+link('商圏と競合',g.market[id].length+'社','go(district,'+id+')','hat'))
 sheet(lotName(id,big),tabsTop+brief+(leadAt(id)?inviteLink(leadAt(id)):'')+(o?options+intro:intro+options)+group(link('空き・退去の通知',l.watch?'通知中':'オフ','estate('+[id,big]+').watch=!estate('+[id,big]+').watch;update()','bell')+link('他の駅と比較','物件一覧','go(properties)','route')),foot,'property')
 watchBuilding(id,big)
}

function favorite(id){g.saved=g.saved.includes(id)?g.saved.filter(i=>i!==id):[...g.saved,id];update()}
function reserve(id,big,bid){
 if(g.cash<baseListing(id,big).rent)return toast('手元資金が不足しています')
 const lot=estate(id,big),amount=bid?val('offerRent'):0
 if(holdPlot(lot,amount,bid)){
  chime(4);post(bid?'入札を受け付けました':'物件を確保しました',lotName(id,big)+'　'+(bid?'結果は'+(lot.offer.due-g.week)+'週後。':'契約期限は4週間後。'),'lotNews',[id,big])
  done(bid?'入札しました。翌週で進行':'4週間確保しました')
 }
}

let draft
function radioCards(id,list,value,fn){
 return '<input id="'+id+'" type="hidden" value="'+value+'"><div class="options">'+list.map(([t,v,ic],i)=>btn(ico(ic,24)+'<b>'+t+'</b><small>'+v+'</small>',"selectCard(this,'"+id+"',"+i+");"+fn,i===value?'chosen':'')).join('')+'</div>'
}
function selectCard(el,id,i){
 $('#'+id).value=i
 for(const x of el.parentNode.children)x.classList.toggle('chosen',x===el)
}
function numberAdjust(id,title,n,step,min,max,fn){
 return '<div class="adjust">'+btn(ico('minus',18),"adjust('"+id+"',-"+step+");"+fn,'',false,title+'を下げる')+'<input id="'+id+'" type="hidden" min="'+min+'" max="'+max+'" value="'+n+'"><b id="value'+id+'">'+toYen(n)+'</b>'+btn(ico('plus',18),"adjust('"+id+"',"+step+");"+fn,'',false,title+'を上げる')+'</div>'
}
function adjust(id,d){
 const el=$('#'+id)
 el.value=clamp(Math.round((val(id)+d)*100)/100,+el.min,+el.max)
 $('#value'+id).textContent=toYen(+el.value)
}
function designSite(id,big,c=0,clone=-1){
 let b=previewSchool(id,big,c,courses[c].fee,12,g.founder?founder:hiring()[0])
 if(clone>=0&&school(clone))b=branchPlan(id,{...school(clone),big},b.team[0])
 const old=currentPage.blueprint
 if(old&&old.clone===clone)b=structuredClone(old.b)
 draft=b
 const other=g.schools.filter(v=>!v.build)
 const copy=other.length?group(opt('設定を複製','copy',['新規',...other.map(v=>place(v.id)+'校')],1+other.findIndex(v=>v.id===clone),'delete currentPage.blueprint;again('+[id,big,c]+',['+[-1,...other.map(v=>v.id)]+'][+this.value])')):''
 const coursesUI=radioCards('course',[['集団授業','集客重視','people'],['個別指導','低学年に強い','lab'],['総合型選抜','高単価','hat']],b.course,'quote(true)')
 const fitUI=radioCards('fit',finishings.map((t,i)=>[t[0],i?'＋'+cash(t[1]):'追加なし',['school','door','star'][i]]),b.fit||0,'quote(false,true)')
 sheet('開校プラン',copy+'<div class="roomPreview">'+room+'<span>'+lotName(id,big)+'</span></div>'+fitUI+'<small id="features"></small><h3>指導スタイル</h3>'+coursesUI+
 group(opt('授業設計','method',venture().models.map(v=>v.name+(v.ready>g.week?' 開発中':'')),b.methodId||0,'quote(true,true)')+
 (g.founder?row('担当講師','創業者本人'):opt('担当講師','teacher',hiring().map(v=>v.name+' ・ 指導'+v.skill+' ・ 営業'+v.sales),Math.max(0,hiring().findIndex(v=>v.name===b.team[0].name)),'quote()'))+
 row('高2の基準月謝',numberAdjust('fee','基準月謝',b.fee,.1,1,17,'quote()'))+
 slider('広告予算 / 月','ad',b.ad,0,Math.max(60,b.ad),.5,'quote()'))+'<div id="estimate"></div>'+link('銀行で融資を受ける','融資枠 '+cash(Math.max(0,credit()-g.debt)),'go(bank)','tower'),'<div id="book"></div>','design')
 quote(false,true)
}
function quote(changed=false,redraw=false){
 const b=draft
 b.course=val('course');b.fit=val('fit');b.methodId=val('method')
 if(changed){
  $('#fee').value=round(courses[b.course].fee*planMath(method(b)).price*10)/10
  $('#valuefee').textContent=toYen(val('fee'))
 }
 b.fee=val('fee');b.ad=val('ad');b.cost=listings(b.id,b.big).cost+finishings[b.fit][1]
 if(!g.founder)b.team=[hiring()[val('teacher')]]
 currentPage.blueprint={b:structuredClone(b),clone:currentPage.args[3]??-1}
 const x=stats(b),z=nextSite(b),exp=g.cash-z.cash,wait=b.big?3:2
 if(redraw)classroom(b)
 $('#features').textContent=['標準的な机と黒板。管理費の上乗せはありません。','個別ブースで指導品質＋5。維持費は月3万円。','自習ラウンジで集客力＋17%、指導品質＋3。維持費は月6万円。'][b.fit]
 $('#estimate').innerHTML=group(row('月の固定費',cash(x.fixed)+'円')+row('家賃 ／ 給与 ／ 運営費',cash(schoolRent(b))+' ／ '+cash(x.pay)+' ／ '+cash(x.overhead))+
 row('工事期間の固定費',cash(sum(Array.from({length:wait},(_,j)=>portion(g.week+j)))*x.fixed))+
 row('高1 ／ 高2 ／ 高3',priceList(b).replace(/高[123] /g,''))+
 (g.schools.length?row('姉妹校との商圏の重複',pct(overlap(b))):'')+
 hint('工事中も家賃・給与・広告費がかかります。学年別の月謝と広告は着工後も変更できます。')+
 (x.cap<x.breakEven?hint('今の講師数では満員でも赤字の見込みです。'):''))
 $('#book').innerHTML='<div class="bottomline"><span>黒字目安 <b class="'+(x.breakEven>x.cap?'neg':'')+'">'+x.breakEven+' / '+x.cap+'人</b></span><span>契約後 <b>'+cash(z.cash)+'</b></span></div>'+action(z.cash<0?'資金が不足':method(b).ready>g.week?'開発中の授業です':cash(exp)+'で契約　'+wait+'週後に開校','commitSite()',z.cash<0||method(b).ready>g.week||g.loss)
}

function commitSite(){
 quote()
 if(!openSchool(draft))return toast('契約条件を確認してください')
 visible=draft.id;resetView();chime(3)
 post(place(visible)+'校の着工',draft.build+'週後に開校。開校前に広告配分や授業を調整できます。','branch',[visible])
 done('着工しました　右上の「翌週」で進行')
}
function district(id=visible){
 const b=networkSchool(id),x=b&&stats(b),n=population(id),rivals=g.market[id].slice().sort((a,b)=>b.n-a.n)
 const d=g.street[id],total=(b?count(b):0)+sum(rivals,r=>r.n)
 const members=[...rivals.map(r=>({n:r.n,key:r.id,name:brands[r.id]})),...(b?[{n:count(b),key:-1,name:brandName()}]:[])].sort((a,b)=>b.n-a.n)
 const trial=d?table(['直近の入塾','高1','高2','高3'],[[brandName(),...d.ours],...d.results.map(r=>[brands[r.id],...r.n]),['検討した家庭',...d.visitors]]):hint('翌週から入塾した人数が分かります。')
 const past=b?.duels||[],lost=sum(past,p=>p.full)
 sheet(stationLabel(id)+'の商圏',tradeLinkAt(id)+group(row(localSchool(id),districts[id]+'エリア')+hint(localText[districts[id]])+kpi(...grades.map(i=>[gradeName(i)+'の需要',fmt(n[i])+'人']))+hint('今週この駅で塾を探す家庭の見込み。')+
 (g.boom?.id===id&&g.boom.until>g.week?tag('一時移転　需要増 あと'+(g.boom.until-g.week)+'週','warn'):''))+
 (b?.pitch?link('高校の進路講座','あと'+(b.pitch.until-g.week)+'週','go(tender,'+id+')','hat'):'')+
 '<h3>駅別シェア　全'+total+'人</h3>'+group('<div class="meter">'+members.map(o=>'<i style="width:'+o.n/(total||1)*100+'%;background:'+(corpColors[o.key]||colour())+'"></i>').join('')+'</div>'+members.map(o=>link(logoBox(o.key,o.name),o.n+'人　'+pct(o.n/(total||1)),o.key<0?b.fc?'go(franchisePage,'+id+')':'go(branch,'+id+')':'go(rival,'+[id,o.key]+')')).join(''))+
 rivals.filter(r=>r.push?.until>g.week||r.schoolDeal?.until>g.week).map(r=>link(brands[r.id],r.push?.until>g.week?gradeName(r.push.grade)+'に広告増額':'高校受託中','go(rival,'+[id,r.id]+')')).join('')+movementPanel(b)+trial+(d?hint('通常授業のみ。検討を見送った家庭が'+d.other+'組。'):'')+
 (b?group(row('直近'+past.length+'週、満席による失注',lost+'組')+row('他社を選んだ家庭',sum(past,v=>sum(v.lost))+'組')+row('直近の自社入塾',sum(d?.ours||[])+'人')+hint(x.premium>.08?'世帯の支出水準に対し月謝が高めです。':x.n/x.cap>.87?'定員が近づいています。増員か料金改定の検討を。':ownerLoad(b)?'複数校の掛け持ちで入塾対応に遅れが出ています。':'自社と競合の月謝、広告、学年との相性が選択を左右します。')):''),
 b?action(b.fc?'加盟店を見る':'集客方針を決める',b.fc?'go(franchisePage,'+id+')':'go(marketing,'+id+')'):action(place(id)+'の街を見る','visit('+id+')'))
}
function rival(id,i){
 const r=g.market[id].find(v=>v.id===i),co=offices().prices[i]
 if(!r)return stock(i)
 const last=g.street[id]?.results.find(o=>o.id===i)
 sheet(brands[i]+'　'+place(id)+'校',tradeLinkAt(id,i)+group(row(logoBox(i,profiles[i][0]),co.owned?'子会社':gradeName(profiles[i][3])+'に注力')+hint(profiles[i][1])+
 kpi(['在籍',r.n+'人'],['基準月謝',cash(r.fee)],['広告月額',cash(r.ad)])+spark(r.history,corpColors[i])+hint('在籍生徒の推移　最大26週')+row('講座開発',(co.tier||0)+'回')+row('直近の入塾',last?sum(last.n)+'人':'—')+
 (r.deal?.until>g.week?tag('進路講座を受託中','warn'):'')+(r.special?.until>g.week&&!co.owned?tag(subjects[r.special.topic].name+'無料講座　残り'+(r.special.until-g.week)+'週','warn'):''))+
 rivalFocus(r)+group(row('運営資金',cash(co.buffer))+row('全国の校舎数',co.sites+'校')+hint(co.move||'直近の発表はありません。')+link('株価・買収','企業情報','go(stock,'+i+')','bank'))+
 link(place(id)+'の商圏','シェアを見る','go(district,'+id+')'),networkSchool(id)?action('自社の戦略を見直す',school(id)?'go(branch,'+id+')':'go(franchisePage,'+id+')'):action('この駅の物件を見る','go(property,'+[id,preferred(id)]+')'))
}


function person(name){
 const j=[...name].reduce((v,c)=>v+c.charCodeAt(0),0)
 const coat=corpColors[j%7],hair=['#443434','#223546','#795338','#383542'][j%4]
 return `<span class="person"><svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" rx="14" fill="${coat}23"/><path d="M9 25V17A13 13 0 0 1 35 17V${j%2?32:22}H9" fill="${hair}"/><path d="M4 44Q5 30 22 30T40 44" fill="${coat}"/><path d="m15 30 7 12 7-12" fill="white"/><rect x="18" y="25" width="8" height="9" rx="3" fill="#e8a579"/><ellipse cx="22" cy="19" rx="11" ry="12" fill="#ffcca2"/><path d="M10 19Q9 4 22 4T34 18L${j%2?16:24} 11Q16 18 10 19" fill="${hair}"/><path d="M17 19v1m10-1v1" stroke="#142c3d" stroke-linecap="round" stroke-width="2"/><path d="M20 25q2 2 4 0" stroke="#a65d49" fill="none" stroke-linecap="round"/>${j%3?'':'<g fill="none" stroke="#253f55"><circle cx="17" cy="20" r="4"/><circle cx="27" cy="20" r="4"/><path d="M21 20h2"/></g>'}</svg>${name}</span>`
}
function classroom(b){
 const c=$('#interior')?.getContext('2d')
 if(!c)return
 c.setTransform(1.65,0,0,1.65,392,252)
 const {box,plane,dot,rect,line,face,text,walker}=brush(c)
 c.fillStyle='#e3efe8';c.fillRect(-300,-180,600,360)
 const floor=b.fit===2?['#d8af7f','#a67054','#8c644a']:['#f6ddae','#d4ab7d','#b19172']
 box(-.62,-.62,1.24,1.24,10,floor,-10)
 for(let i=1;i<16;i++)plane(-.62+i*.0775,-.62,.005,1.24,.1,'#80524320')
 box(-.62,-.62,1.24,.035,60,white)
 box(-.62,-.62,.035,1.24,60,['#fffcf4','#97bcb9','#bbd6d2'])
 for(let i=0;i<4;i++)face(-.62,-.55+i*.262,.035,.225,53,true,L=>{rect(0,0,L,37,'#fff');rect(2,2,L-4,31,'#84cee2');rect(2,22,L-4,11,'#84ba7c');rect(L/2,1,2,34,'#fff')})
 face(-.43,-.62,.92,.036,52,false,L=>{rect(0,0,L,36,'#b5885c');rect(2,2,L-4,32,'#20655a');text(brandName(),L/2,14,'#fffced',12,L-6);text(method(b).name,L/2,26,'#f9d278',9,L-10)})
 box(-.24,-.39,.32,.11,16,peach)
 walker(...iso(.12,-.42),7,0,2.8)
 let idx=0
 for(let r=0;r<4;r++)for(let j=0;j<5;j++){
  let u=-.5+j*.21,v=-.22+r*.21
  const head=iso(u+.075,v+.127,13)
  box(u+.035,v+.08,.08,.075,9,steel)
  if(idx++<Math.ceil(20*count(b)/stats(b).cap)){
   dot(head[0],head[1]-6,6.8,['#304d79','#42688b','#646d84'][idx%3],1.25)
   dot(head[0],head[1]-14,5.8,'#fac29b')
   dot(head[0],head[1]-16,6.7,['#3d3943','#5e4136','#2c3745'][idx%3])
  }
  box(u,v,.154,.09,11,slate);box(u-.006,v-.005,.166,.1,2,white,11)
  if(b.fit===1)box(u,v,.009,.099,14,steel,13)
  if(b.fit===2)box(u+.036,v,.09,.013,9,night,13)
  else plane(u+.04,v+.02,.076,.056,13.3,'#a2c2d5')
 }
 box(.45,.44,.105,.114,15,stonePot())
 function stonePot(){return ['#7e5543','#d08365','#a7583f']}
 for(let i=0;i<6;i++)dot(Math.sin(i)*6,48-i*3,6,i%2?'#65a556':'#2c8a65',1.5)
}
const room='<canvas width="784" height="430" id="interior" aria-label="在籍率に合わせた教室の様子"></canvas>'
const priority=['通常運営','体験授業','入塾相談','在校生指導']
function network(){
 const branches=all().slice().sort((a,b)=>(b.id===visible)-(a.id===visible))
 const solo=coverage().owner.length
 sheet('校舎',kpi(['直営',g.schools.length+'校'],['FC',partners().length+'校'],['生徒数',totalKids()+'人'])+
 tradeDoor()+capacityNotice()+(g.introductions?inviteLink(g.introductions):'')+(solo>1&&!coverage().temp.length?group(hint('現在'+solo+'校をご自身で担当。面談の遅れと指導品質の低下が起きています。')+link('校舎長を採用','候補者を見る','go(leadership,'+g.schools.find(b=>!b.chief&&(!managed(0)||b.manual)).id+')','people')):'')+
 (branches.map(b=>{
 const x=stats(b),n=b.fc?fcIncome(b)-fcCost(b):x.margin
 return btn(row('<b>'+place(b.id)+'校</b> '+tag(b.fc?'FC':b.build?'工事中':companyRole(b)),'月 '+sg(n),tone(n))+'<div class="meter"><i style="width:'+pct(x.n/x.cap)+'"></i></div>'+row(x.n+' / '+x.cap+'人',b.build?'あと'+b.build+'週':x.breakEven>x.n?'黒字まで '+(x.breakEven-x.n)+'人':courses[b.course].name),'go('+(b.fc?'franchisePage':'branch')+','+b.id+')','card')
 }).join('')||group(hint('駅前の金色の募集看板から、最初の教室を開きましょう。競合が交渉中の物件は入札にも参加できます。')))+
 link('フランチャイズ',partners().length+'校','go(fcHome)','school')+link('本社・役員',offices().office?'設立済':'設立条件','go(hq)','firm'),action('新しい物件を探す','go(properties)'),'school')
}
function schoolTabs(id){return '<div class="scroll">'+g.schools.map(b=>btn(place(b.id),'again('+b.id+')',b.id===id?'sel':'')).join('')+'</div>'}

const gradeColor=['#25837a','#3369ab','#c25e39']
function breakdown(b){
 return '<div class="mixbar">'+grades.map(i=>'<i style="width:'+100*b.kids[i]/Math.max(1,count(b))+'%;background:'+gradeColor[i]+'"></i>').join('')+'</div><div class="mixline">'+grades.map(i=>'<b style="color:'+gradeColor[i]+'">'+gradeName(i)+'　'+b.kids[i]+'人</b>').join('')+'</div>'
}
function branch(id,tab=0){
 const b=school(id)
 if(!b)return network()
 const x=stats(b),r=competition(b),f=april([b]),n=b.path||[]
 const basics=kpi(['在籍 / 定員',x.n+' / '+x.cap],['月謝売上',cash(x.rev)],['通常月益',sg(x.margin),tone(x.margin)])
 let body=tabs(['教室','生徒の声','業績','運営'],tab,k=>'again('+[id,k]+')')
 if(!tab){
  const quick=[['coin','月謝','pricing'],['ad','集客','marketing'],['people','講師','staff'],['lab','講座','products']]
  body+='<div class="roomPreview">'+room+'<span>'+(b.build?'工事中　あと'+b.build+'週':method(b).name)+'</span></div>'+
  '<div class="options quick">'+quick.map(([ic,s,fn])=>btn(ico(ic,23)+'<b>'+s+'</b>','go('+fn+(fn==='products'?'':','+id)+')')).join('')+'</div>'+
  tradeLinkAt(id)+carryingValue(b)+movementPanel(b,true)+group(basics+breakdown(b)+row('この駅での順位',r.rank+'位 / '+(r.peers.length+1)+'校')+link('商圏の変化',r.lead?'首位':r.near?brands[r.near.id]+'まで'+r.gap+'人':'商圏調査','go(district,'+id+')','chart'))+
  (consultingLoad(b)?link('高校の授業を受託中','指導負荷を確認','go(directorRoom)','firm'):'')+
  (b.pitch?link(localSchool(id)+'と連携','あと'+(b.pitch.until-g.week)+'週','go(tender,'+id+')','hat'):'')+
  (b.build?hint('予約は開校から。開校直後の4週は新規校の注目が高まります。'):group(link('体験授業の予約',b.booking?.guests?.length+'組','go(trials,'+id+')','people')+link('校舎長と委任',companyRole(b),'go(leadership,'+id+')','firm')))+
  (!b.big?buildingLink(id):'')+link('この街に移動',stationLabel(id),'visit('+id+')','route')
 }
 if(tab===1){
  const past=(b.comments||[...(b.decisions||[])]).slice(0,24),won=past.filter(t=>t.won).length
  body+=past.length?group(kpi(['直近の体験',past.length+'件'],['入塾',won+'人'],['入塾率',pct(won/past.length)])+link('体験授業を確認する','','go(trials,'+id+')','people'))+
  past.map(t=>group(row(person(t.name+'さん'),tag(t.won?'入塾':t.winner>=0?brands[t.winner]:'見送り',t.won?'':'warn'))+
    '<small>'+gradeName(t.i)+' ・ '+subjects[t.topic].name+'　'+stamp(t.w??b.admissions.w)+'</small><div class="quote">「'+t.reason+'」</div>')).join(''):group(hint('体験授業のあと、入塾した家庭と他の塾を選んだ家庭から感想が届きます。'))
 }
 if(tab===2)body+=basics+group('<h3>在籍の推移</h3>'+spark(b.history,colour())+breakdown(b)+row('黒字化の目安',x.breakEven+'人')+row('教材費・人件費等',cash(x.cost)+'/月')+row('春の卒業・進級後の月謝差',sg(f.future-f.total),tone(f.future-f.total))+row('合格実績',b.pass+' / '+b.grad+'人')+link('校舎の損益計算書','PL','go(accounts,'+id+')','bank')+hint(b.proven?'4週黒字達成。姉妹校を紹介しています。':'連続黒字 '+(b.streak||0)+' / 4週で周辺の校舎に生徒を紹介。'))+
 table(['週','入塾','退塾','在籍','月益見込'],n.slice().reverse().map(t=>[t.w,t.joined,t.left,t.n,sg(t.margin)]))

 if(tab===3)body+=group(row('運営責任者',companyRole(b))+link('採用と権限を管理','委任','go(leadership,'+id+')')+row('講師疲労',round(b.fatigue)+'/100')+row('指導品質',round(x.quality)+'/100'))+
 '<h3>何に力を入れるか</h3>'+group(priority.map((p,i)=>link(p,weeklyFocus(b)===i?'選択中':'','school('+id+').priority='+i+';school('+id+').autoClass=false;update()')).join(''))+
 hint('体験授業は集客、入塾相談は成約、在校生指導は継続率を重視。集客や相談に力を入れると講師が疲れます。選択は変更するまで有効です。')+
 (offices().office&&b.proven&&g.schools.length>1?link('加盟店へ譲渡','契約条件','go(fcContract,'+[id,id]+')'):'')+btn('閉校する','shut('+id+')','ghost neg',g.schools.length<2||!!activeAt(id).length||g.cash<b.rent)
 sheet(place(id)+'校',body,'','school')
 if(!tab)classroom(b)
}

function pricing(id){
 const b=school(id)
 sheet(place(id)+'校の月謝',grades.map(i=>{
 const last=b.adHistory?.at(-1)?.data?.[i]
 return '<div class="rate" style="--grade:'+gradeColor[i]+'"><div class="badge">'+gradeName(i)+'</div><section>'+
 row('在籍 '+b.kids[i]+'人','前週の入塾 '+(last?.joins||0)+'人')+numberAdjust('fee'+i,gradeName(i)+'の月謝',feeFor(b,i),.1,1,17,'ratePreview('+id+')')+
 '<div class="line" id="unit'+i+'"></div></section></div>'
 }).join('')+group(opt('追加サービス','service',sessionNames,sessionType(b),'ratePreview('+id+')'))+'<div id="newRate"></div>'+hint('月謝は新規契約・年度更新から適用。追加サービスは毎週希望者へ販売します。保存後は月謝と追加指導を自分で管理します。'),'<div id="resultRate"></div>'+action('この月謝で募集する','ratePreview('+id+',true)'),'school')
 ratePreview(id)
}
function ratePreview(id,write=false){
 const b=school(id),fee=val('fee1'),factors=grades.map(i=>val('fee'+i)/fee),service=val('service')
 const d={...b,fee,factors,service},x=stats(d),s=sessionPlan(d,x),q=april([d])
 for(const i of grades){
  const price=val('fee'+i),unit=price-x.unit
  $('#unit'+i).innerHTML='<small>教材・非常勤費を引いた粗利</small><b>'+toYen(unit)+'　'+pct(unit/price)+'</b>'
 }
 $('#newRate').innerHTML=group(row('追加サービスの単価',toYen(s.fee))+row('追加サービスの週粗利',cash(s.expected*(s.fee-s.cost)))+row('現生徒の進級後の月謝合計',cash(q.future)))
 $('#resultRate').innerHTML='<div class="bottomline">現在の固定費 <b>'+cash(x.fixed)+'</b> 黒字目安 <b>'+x.breakEven+'人</b></div>'
 if(write){Object.assign(b,{fee,factors,service,lockFee:true,autoClass:false});done('次の入塾から新料金で募集します',branch,id)}
}

function leadership(id){
 const b=school(id),m=b.chief
 let html=schoolTabs(id)+group(row('運営責任者',companyRole(b))+row('掛け持ちによる集客減',pct(Math.min(.54,.16*ownerLoad(b))))+hint('校舎長には料金・集客・現場運営を任せられます。校舎長は授業を担当しません。'))
 if(m){
  html+=group(row(person(m.name),'月給'+cash(m.salary))+row('契約期限','あと'+(m.renew-g.week)+'週')+
  (m.ask?action('月給'+cash(m.ask)+'で1年更新','renew('+id+')'):'')+opt('経営方針','strat',strategyNames,m.style,'school('+id+').chief.style=+this.value;save()'))
 }
 if(interim(b))html+=coveragePrompt(b)
 if(managed(0)&&!m)html+=group(opt('担当','operator',['自分','本社運営部'],+(!b.manual),'school('+id+').manual=!+this.value;update()'))
 if(m||managed(0)&&!b.manual&&!interim(b)){
  html+=group(opt('広告費と媒体','lock',['自分で設定','委任'],+!b.lockAds,'school('+id+').lockAds=!+this.value;save()')+
  slider('ひと月の広告上限','limit',b.capAd??30,0,60,1,'school('+id+').capAd=+this.value;save()')+
  opt('月謝の改定','lockFee',['自分で設定','委任'],+!b.lockFee,'school('+id+').lockFee=!+this.value;save()')+
  opt('運営方針と追加指導','lockOps',['自分で設定','委任'],+(b.autoClass!==false),'school('+id+').autoClass=!!+this.value;save()'))
 }
 if(m||managed(0)&&!b.manual&&!interim(b))html+=group(opt('体験授業の特別対応','visits',['通常のみ','委任'],+(b.autoVisit!==false),'school('+id+').autoVisit=!!+this.value;save()')+hint('委任中は校舎ごとに週1コマを使い、疲労が高い週は休みます。'))
 if(m)html+=group('<h3>校舎長の報告</h3>'+m.reports.map(t=>'<article><small>'+stamp(t.w)+'</small>'+t.decision+'</article>').join('')+(m.reports.length?'':hint('運営方針が変わると報告が届きます。')))+btn('校舎長を解任','removeHead('+id+')','ghost neg')
 else html+='<h3>校舎長候補　'+(8-g.week%8)+'週後に更新</h3>'+headList(id).map(t=>group(row(person(t.name),strategyNames[t.style])+row('指導 '+t.skill+'　営業 '+t.sales,'月給'+cash(t.wage))+hint(['広告を節約し、空席が少なければ値上げ。','低学年の集客と継続指導。学年が替わる時期に強い。','体験授業を増やし、値下げと広告で新規入塾を狙う。'][t.style])+btn('契約条件を見る','go(headOffer,'+[id,t.key]+')','ghost'))).join('')
 sheet(place(id)+'校の責任者',html,'','school')
}
function renew(id){const h=school(id).chief;h.renew+=52;h.salary=h.ask;delete h.ask;update()}
function removeHead(id){confirmIt('校舎長の解任',hint('次週からご自身で運営を引き継ぎます。'),'delete school('+id+').chief;school('+id+').priority=0;update()','解任')}
function headOffer(id,key){
 const t=headList(id).find(a=>a.key===key),b=school(id)
 sheet(t.name+'と契約',group(row('雇用期間','52週')+row('採用費',cash(26))+row('月給',cash(t.wage))+row('現状のままの月益',sg(stats(b).margin+interimPay(b)-t.wage))+hint('契約更新の相談は残り4週で届きます。就任後の方針は'+strategyNames[t.style]+'。初期設定では月謝、集客と現場運営を任せます。')),action('採用して委任する','if(appoint('+[id,key,t.wage]+'))done("校舎長が就任しました",leadership,'+id+')',g.cash<26),'school')
}
function tender(id){
 const b=school(id),p=b.pitch
 if(!p)return district(id)
 sheet(localSchool(id)+'の公募',group(row(gradeName(p.i)+'の進路講座','締切まで'+(p.until-g.week)+'週')+hint('8週間、学校で自社の進路講座を開き、'+gradeName(p.i)+'への接点を増やせます。競合は'+brands[p.rid]+'。同学年の完成済み短期講座があれば有利です。'))+
 (p.entered!=null?hint(p.entered?'提案済み。選考結果をお待ちください。':'見送りました。'):[1,2].map(k=>group(row(k===1?'通常の講師派遣':'模擬授業を追加','採択見込 '+pct(bidChance(b,k)))+row('準備に伴う疲労','＋'+(k===1?4:11))+action(cash(p.price*k)+'で提案','acceptPitch('+[id,k]+');done("提案しました")',g.cash<p.price*k))).join('')+btn('見送る','acceptPitch('+id+',0);done("今回は見送りました")','ghost'))+hint('採否にかかわらず準備費は今月の広告費に計上します。'))
}


function cover(p,i){
 const colors=['#9c3c3a','#225379','#246253','#44395c','#996528','#21798f']
 return '<div class="cover" style="--ink:'+colors[i%6]+'"><small>'+(p.grade>=0?gradeName(p.grade):'全学年')+'</small><b>'+p.name.slice(0,8)+'</b><i>'+logo()+'</i></div>'
}
function products(tab=0){
 const m=venture().models,lab=growth(),busy=m.find(v=>v.ready>g.week),run=lab.catalog.find(p=>p.ready>g.week)
 const pending=tab?run:busy
 let html=tabs(['通常授業','短期講座','開講成績'],tab,i=>'again('+i+')')
 if(!tab)html+=hint('授業の配分や講師研修を設計し、自社と加盟店で展開します。')+m.map((p,i)=>btn(cover(p,i+1)+'<div><b>'+p.name+'</b>'+row('合格 '+(p.passed||0)+' / '+(p.grads||0)+'人',p.ready>g.week?'開発中':all().filter(b=>method(b)===p).length+'校')+'<small>'+mixName(p)+'</small></div>','go(planPage,'+i+')','card book')).join('')
 if(tab===1)html+=group(hint('最初は1校で試験開講。満足度72以上・黒字で定員の45%以上（最大6人）を集めると13週にわたり口コミが広がります。'))+
 (lab.catalog.map(p=>btn(cover(p,p.topic)+'<div><b>'+p.name+'</b>'+row(gradeName(p.grade)+' ・ '+formats[p.format].name,p.ready>g.week?'あと'+(p.ready-g.week)+'週':'開講へ')+hint('受講 '+(p.tickets||0)+'人　入塾 '+(p.regular||0)+'人　ヒット '+(p.hits||0)+'回')+'</div>','go(sell,'+p.id+')','card book')).join('')||'<h3>企画のヒント</h3>'+subjects.map((t,i)=>btn(cover({name:t.name,grade:-1},i)+'<div><b>'+t.name+'</b> '+(t.months.includes(fiscal().m)?tag('今月は需要増'):'')+hint(t.copy)+'</div>','go(courseBuilder,'+i+')','card book')).join(''))
 if(tab===2)html+=lab.runs.map(r=>group(row('<b>'+nameOf(specBy(r.pid))+'</b>',place(r.site)+'校')+row(r.done?'講座利益':'終了まで',r.done?sg(r.delta):remaining(r)+'週')+row('受講 ／ 入塾',r.buyers+' ／ '+r.joined+'人')+row('売上 ／ 費用',cash(r.sales)+' ／ '+cash(r.expense+r.spent))+
 (r.done?row('満足度 '+r.review,r.hit?tag('ヒット','warn'):'')+link('再開講・多校展開','','go(sell,'+r.pid+')'):'')+hint('費用は広告配賦込み。開発費を除く。'))).join('')||hint('試験開講の結果がここに届きます。')
 sheet('商品開発',html,tab===2?'':action(pending?'開発完了まで '+(pending.ready-g.week)+'週':g.schools.length?tab?'短期講座を企画':'通常授業を設計':'最初の物件を選ぶ',!g.schools.length?'go(properties)':tab?'go(courseBuilder)':'go(designer)',!!pending),'lab')
}
function company(){
 const n=offices().prices.reduce((t,p)=>t+p.n,totalKids())
 const solo=coverage().owner
 sheet(brandName(),'<div class="company">'+logo()+'<div><small>'+(successionMode?'就任 ':'創業 ')+(Math.floor(g.week/52)+1)+'年目　'+(offices().issued?'上場':'非上場')+'</small><strong>'+brandName()+'</strong></div></div>'+
 kpi(['企業価値',cash(value())],['在籍シェア',pct((totalKids()+sum(offices().prices,p=>p.owned?p.n:0))/Math.max(1,n))],['評判',round(g.rep)+'/100'])+
 decisionButton()+
 roomLink()+group(tradeDoor()+link('勢力図','学年別シェア','routes(cityNo,1)','map')+link('全国の商圏','12都市圏・108駅','go(cityGuide)','route')+investmentLink())+group(row('創業者が直接管理',solo.length+'校')+row('校舎長に委任',allSupervisors().length+'校')+row('運営部に委任',coverage().office.length+'校')+link('運営担当・代行費用',coverage().temp.length?'代行 '+coverage().temp.length+'校':'担当一覧','go(coverageRoom)','people')+
 link('本社・役員',offices().office?stationLabel(offices().hqSite):'設立条件','go(hq)','firm')+link('フランチャイズ',partners().length+'校','go(fcHome)','school')+link('競合・株式・買収','市場','go(market)','bank'))+
 group(link('経営目標',Object.keys(venture().awards).length+' / '+pathsToGrow.length,'go(goals)','star')+link('年度決算',g.reports.length+'期','go(annual)','lab')+link('物件を探す','一覧','go(properties)','key')+link('会社名と設定','','go(settings)','more'))+careerSwitch(),'','firm')
}
function settings(){
 sheet('会社名と設定',(g.loss?group('<h3>資金ショート</h3>'+row('経営期間',g.week+'週')+row('手元資金',cash(g.cash))+hint('決済猶予4週間で不足分を解消できず、営業終了。')):'')+
 group(row('Academy Inc.',hard()?'激戦':'標準')+'<input id="companyName" aria-label="会社名" type="text" maxlength="16" value="'+brandName()+'">'+
 '<div class="paints">'+shades.map((col,i)=>btn('<i style="background:'+col+'">'+(offices().color===i?'✓':'')+'</i>','setBrand('+i+')','',false,'コーポレートカラー '+(i+1))).join('')+'</div>'+action('社名を確定','setBrand(offices().color);done("看板を更新しました")'))+
 group(link('効果音',g.mute?'オフ':'オン','g.mute=!g.mute;update();chime(4)',g.mute?'silent':'volume'))+group('<h3>遊び方</h3>'+hint('街の募集看板から出店。駅名を押すと沿線図で他の街に移動できます。開校したら体験予約から面談や授業を選べます。校舎長がいれば委任も可能。右上の日付で翌週へ。二重の三角で早送り。毎年3月末に高3が卒業します。右上のメニューから社名や看板を変更できます。')+hint('駅名から勢力図を開くと、各駅の首位を学年ごとに確認できます。早送りは決裁まで進めるときと、速報を追うときで使い分けます。')+hint('会社から全国の商圏と投資先を比較できます。本社設立後は役員を採用できます。退任の相談を受けたら2週以内に回答しましょう。')+hint('このブラウザに自動保存します。地形、人物、企業、高校名、需要・金額はゲーム用に設定した架空のものです。'))+
 careerSwitch()+(successionMode?btn('8校の引き継ぎをやり直す','resetSuccession()','ghost'):'<h3>新しい会社を始める</h3>'+btn('標準　資本金1,000万','restart(0)','ghost')+btn('激戦　資本金750万','restart(1)','ghost'))+
 group('<a class="link" href="../../">← ゲーム一覧にもどる</a>')+
 group('<a class="link" href="./previous/index.html">前の版で遊ぶ</a><a class="link" href="./tokyo/index.html">東京塾物語</a><a class="link" href="./classic/index.html">初期版</a>')+hint('各版のセーブデータは別々です。'),'','firm')
}
function setBrand(i){offices().name=allowedName($('#companyName').value)||brandName();offices().color=i;update()}
function resetSuccession(){
 confirmIt('引き継ぎをやり直しますか？',hint('引き継ぎシナリオの進行をリセットします。通常の会社の記録は残ります。'),'g=boot();inheritNetwork();setupExchange();visible=4;resetView();dismissMap();g.schools.forEach(b=>scheduleGuests(b));done("",handover)','やり直す')
}
function restart(n){confirmIt('最初から始めますか？',hint('この版の経営記録を上書きします。前の版のセーブは残ります。'),'newGame('+n+')','創業する')}
function newGame(n){g=boot(n?'expert':'manager');ensurePeople();assets();setupExchange();visible=4;resetView();dismissMap();done('創業しました')}
document.addEventListener('click',e=>{if(g.loss&&!dialog.open&&!(currentPage?.fn===settings&&pane.contains(e.target))&&e.target.closest('button')){e.stopPropagation();root(settings)}},true)
document.addEventListener('keydown',e=>{if(dialog.open||e.target.matches('input,select,button'))return;if(e.key==='Escape'){if(!atlas.hidden){dismissMap();nav()}else prev()}if(e.code==='Space'&&pane.hidden){e.preventDefault();tick(1)}})
if(!g.loss)for(const b of g.schools)scheduleGuests(b)
resetView();paint()
if(successionMode&&g.week===0&&officer(0)?.request&&!buildings().length&&assets().team<0)root(handover)
new ResizeObserver(()=>{layoutStreet();if(focusLot)watchBuilding(focusLot.id,focusLot.big)}).observe(stage)
requestAnimationFrame(frames)

let grab=null
pane.addEventListener('pointerdown',e=>{
 if(!e.target.closest('.title')||e.target.closest('button')||sw>810)return
 grab=e.clientY;pane.setPointerCapture(e.pointerId)
})
pane.addEventListener('pointermove',e=>{if(grab!=null)pane.style.transform='translateY('+Math.max(0,e.clientY-grab)+'px)'})
pane.addEventListener('pointerup',e=>{
 if(grab!=null&&e.clientY-grab>75)hidePanel()
 pane.style.transform='';grab=null
})
pane.addEventListener('pointercancel',()=>{pane.style.transform='';grab=null})
