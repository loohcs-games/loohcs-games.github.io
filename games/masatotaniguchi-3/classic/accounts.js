const lineItems=[['fee0','高1 月謝'],['fee1','高2 月謝'],['fee2','高3 月謝'],['course','新規向け講座'],['option','在校生向け講座'],['lessons','追加指導料'],['royalty','FCロイヤリティ'],['discount','初月割引（控除）'],['sales','売上高',1],['books','教材費'],['tutorCost','追加指導原価'],['direct','講座原価・体験費'],['gross','売上総利益',1],['salary','校舎人件費'],['rent','校舎家賃'],['ad','広告宣伝費'],['ops','校舎運営費'],['hr','採用・人事費'],['dev','商品・教材開発費'],['office','本社家賃'],['executive','役員報酬'],['central','事務・教材維持費'],['other','その他の運営費'],['fcSupport','FC運営・支援費'],['op','営業利益',1],['fcSale','直営校の譲渡収入'],['subs','子会社損益'],['interest','支払利息'],['setup','開閉校・設立費等'],['profit','税引前損益',1]]
function monthName(p,yearOnly=false){
 const y=2026+Math.floor(p/12)
 return yearOnly?y+'年度':(y+(p%12>=9?1:0))+'年'+((p+3)%12+1)+'月'
}
function gradeTable(list){
 const a=april(list),ratio=a.total?a.now[2]/a.total:0
 return `<div class="stack"><div class="between"><h3>学年別の月謝売上</h3><b>高3比率 ${round(ratio*100)}%</b></div>
 <div class="mixBar">${grades.map(i=>`<i class="g${i}" style="width:${100*a.now[i]/(a.total||1)}%"></i>`).join('')}</div>
 ${table(['学年','人数','平均月謝','現在','進級後'],grades.map(i=>['<b class="grade g'+i+'">'+gradeName(i)+'</b>',a.kids[i]+'人',a.kids[i]?fmt(a.now[i]/a.kids[i]):'—',fmt(a.now[i]),fmt(a.v[i])]).concat([['合計',sum(a.kids)+'人','',fmt(a.total),fmt(a.future)]]))}
 ${pair('卒業でなくなる月謝',money(a.now[2]))}${pair('進級・更新後の月謝増減',sign(a.future-a.total),color(a.future-a.total))}
 <small>単位は万円。現在の在籍者だけで進級した場合の試算です。高3は卒業し、高1・高2は更新確率と進級後の新料金を反映。今後の入塾や年度途中の退塾は含みません。</small></div>`
}
function pl(mode=0,m=null,id=-1){
 const db=billMonths(),first=period(g.books.start),last=Math.max(first,period(Math.max(0,g.week-1)),...Object.keys(db).map(Number))
 if(m===null)m=last
 m=clamp(m,first,last)
 const annual=mode===1,cur=annual?Math.floor(m/12)*12:m,n=annual?12:1
 const months=Array.from({length:n},(_,i)=>cur+i),prior=months.map(v=>v-n)
 const a=rollup(months,id),b=rollup(prior,id),has=prior.some(x=>db[x])
 const ids=[...new Set([...g.schools.map(v=>v.id),...Object.values(db).flatMap(v=>Object.keys(v.sites).map(Number))])]
 const label=monthName(m,annual)
 const list=id<0?g.schools:g.schools.filter(s=>s.id===id),elapsed=sum(months,x=>db[x]?.weeks||0)
 const head=id===-1?'全社':areas[id].name+'校'
 const rows=lineItems.filter(([k])=>id<0||!['royalty','fcSupport','fcSale','subs','interest','office','executive','central','dev'].includes(k))
 modal('損益計算書（PL）',`<div class="row"><select class="pickSelect" aria-label="集計対象" onchange="pl(${mode},${m},+this.value)">${[-1,...ids].map(v=>`<option value="${v}" ${id===v?'selected':''}>${v<0?'全社':areas[v].name+'校'}</option>`).join('')}</select>
 <div class="picks">${['月別','年度別'].map((t,i)=>labBtn(t,'pl('+i+','+m+','+id+')',mode===i)).join('')}</div></div>
 <div class="between period">${labBtn(annual?'前年度':'前月','pl('+mode+','+(cur-1)+','+id+')',false,cur<=first)}<h3>${label}</h3>${labBtn(annual?'翌年度':'翌月','pl('+mode+','+(cur+n)+','+id+')',false,cur+n>last)}</div>
 <div class="board"><small>${head}　実績 ${elapsed}週分 ／ ${id<0?'税引前損益':'校舎損益'}</small><h2>${sign(a.profit)}</h2>${pair('売上高',money(a.sales))}${pair('営業利益率',a.sales>0?fmt(a.op/a.sales*100)+'%':'—')}</div>
 ${tuitionTrend(id,annual?Math.min(last,cur+11):cur,first)}
 ${elapsed===0?info('週を進めると授業料と毎週の費用が反映されます。支払済みの一時費用はすぐに計上します。'):''}
 <table class="statement"><thead><tr><th>単位　万円</th><th>${annual?'当年度':'当月'}</th><th>${annual?'前年度':'前月'}</th></tr></thead><tbody>${rows.map(([k,l,t])=>`<tr class="${t?'total':''}"><td>${id>=0&&k==='profit'?'校舎損益':l}</td><td class="${(a[k]||0)<0?'neg':''}">${fmt(a[k]||0)}</td><td>${has?fmt(b[k]||0):'—'}</td></tr>`).join('')}</tbody></table>
 <small>${stamp(g.books.start)}から集計。${has?'比較対象は'+sum(prior,x=>db[x]?.weeks||0)+'週分。':''} 開校・設立費は一括計上。給与は固定費として販管費に含めます。${id>=0?'全社共通費は各校に配賦しません。':''}借入・元本返済・出資・株の売買は損益から除外します。</small>
 ${id<0&&(partners().length||a.royalty||a.fcSupport)?pattern('FC本部の収支',sign((a.royalty||0)-(a.fcSupport||0)),'franchises()'):''}
 ${list.length?'<h3>直営校の在籍と次の春</h3>'+gradeTable(list):''}
 ${btn('資金繰り・融資','bank()','light')}${btn('広告の予算配分','marketing()','outline')}`)
}
function marketing(tab=0,id=school(sel)?.id??g.schools[0]?.id){
 if(!g.schools.length)return empty()
 const b=school(id)||g.schools[0],runs=growth().runs.filter(r=>r.site===b.id),live=runs.filter(r=>!r.done)
 const history=(b.adHistory||[]).slice(-13)
 const results=grades.map(i=>{
  const data=history.map(d=>d.data[i]),cost=sum(data,r=>r.spend),n=sum(data,r=>r.admit)
  return [gradeName(i),fmt(cost),sum(data,r=>r.paid),n,n?fmt(cost/n):'—']
 })
 const draftMix=grades.map(i=>round(gradeAd(b,i)*10)/10)
 const largest=draftMix.indexOf(Math.max(...draftMix));draftMix[largest]=round((draftMix[largest]+b.ad-sum(draftMix))*10)/10
 modal('集客と広告',`<select aria-label="広告の対象校" class="pickSelect" onchange="marketing(${tab},+this.value)">${g.schools.map(v=>`<option value="${v.id}" ${v===b?'selected':''}>${areas[v.id].name}校</option>`).join('')}</select>
 <div class="picks">${['学年別予算','講座の募集','実績'].map((t,i)=>labBtn(t,'marketing('+i+','+b.id+')',tab===i)).join('')}</div>
 ${tab===0?`<div class="board"><small>${areas[b.id].name}校　月間広告費の合計</small><h2 id="adSum"></h2><div class="mixBar" id="adMix"></div></div>
 ${g.climate&&g.climate.until>g.week?info(g.climate.title+'　'+gradeName(g.climate.grade)+'の問合せ '+signPct(g.climate.effect)+'（残り'+(g.climate.until-g.week)+'週）'):''}<small>学年ごとに月額と媒体を設定します。変更するまで毎月継続。0円にすると、その学年は自然流入だけになります。</small>
 ${pair('合格実績による自然流入増','+'+round(reputationLift(b)*100)+'%')}${grades.map(i=>`<div class="budgetRow"><div class="between"><b class="grade g${i}">${gradeName(i)}</b><small>月謝 ${fmt(feeFor(b,i)*1e4)}円</small><b id="amount${i}"></b></div><small>授業設計 ${signPct(teachingFit(b,i))}　競合の重点学年対策 ${signPct(rivalFactor(b,i))}</small>
 <input type="range" min="0" max="42" step="0.1" aria-label="${gradeName(i)}の月間広告費" value="${draftMix[i]}" id="ad${i}" oninput="previewAds(${b.id})">
 <select class="pickSelect" id="out${i}" aria-label="${gradeName(i)}の媒体" onchange="previewAds(${b.id})">${media.map((m,j)=>`<option value="${j}" ${gradeChannel(b,i)===j?'selected':''}>${m.name}　${m.desc}</option>`).join('')}</select>
 <small id="effect${i}"></small></div>`).join('')}
 <div id="adImpact"></div>${activeAt(b.id).some(r=>!r.unified)?info('旧版で契約した広告は終了まで別途精算します。'):''}
 ${managed(0)&&!b.manual||b.manager?`<label><input id="autoAd" type="checkbox" ${b.lockAds?'':'checked'}> 校舎長・COOに総額を任せる（配分比率は維持）</label>`:''}
 ${btn('この校舎の広告設定を保存','applyAds('+b.id+')')}${gradeTable([b])}`:tab===1?`<p>外部生を募集する講座は、対象学年の月間予算から広告費を振り分けます。在校生向けの商品は広告費がかかりません。</p>${live.map(runRow).join('')}${growth().catalog.filter(p=>p.ready<=g.week).map(p=>`<button class="bookRow" onclick="planCampaign(${p.id},0,${b.id})">${printCover(p,true)}<div class="between">${purpose(p)}<b>募集条件を決める</b></div></button>`).join('')}${btn('商品開発へ','shortStudio()')}`:`<h3>通常コースの広告　直近${history.length}週</h3>${table(['学年','広告費','問合せ','入塾','獲得単価'],results)}<small>金額は万円。広告経由の通常入塾のみを集計。自然流入、説明会、短期講座を除きます。</small>${gradeTable([b])}${btn('校舎別PLを見る','pl(0,null,'+b.id+')','light')}<h3>講座・過去の募集</h3>${runs.map(runRow).join('')||'<small>募集実績はまだありません。</small>'}`}`)
 if(!tab)previewAds(b.id)
}
function adInput(id){
 const b=structuredClone(school(id))
 splitAd(b,grades.map(i=>+$('#ad'+i).value));b.outlets=grades.map(i=>+$('#out'+i).value)
 if($('#autoAd'))b.lockAds=!$('#autoAd').checked
 return b
}
function previewAds(id){
 const b=adInput(id),x=stats(b)
 $('#adSum').textContent=money(b.ad)
 $('#adMix').innerHTML=grades.map(i=>`<i class="g${i}" style="width:${100*gradeMix(b)[i]}%"></i>`).join('')
 for(const i of grades){
  const r=promoAt(b,i)
  $('#amount'+i).textContent=money(gradeAd(b,i))
  $('#effect'+i).textContent=(r?'うち月'+money(gradeAd(b,i)*r.share)+'相当を「'+nameOf(specBy(r.pid))+'」に配分。':'')+'通常入塾の見込 '+fmt(x.funnel[i].expected)+'人 / 週（自然流入込み・定員前）'
 }
 $('#adImpact').innerHTML=info(pair('現状の人数での校舎月間利益',sign(x.margin))+pair('通常入塾見込（空席まで）',fmt(x.expected)+'人 / 週'))
}
function applyAds(id){
 const b=adInput(id);Object.assign(school(id),b)
 render();marketing(2,id);toast(areas[id].name+'校の月間広告費を'+money(b.ad)+'に設定しました。')
}

function tuitionTrend(id,end,first){
 const rows=[]
 for(let m=Math.max(first,end-11);m<=end;m++){
  const data=rollup([m],id)
  const fees=grades.map(i=>data['fee'+i]||0)
  rows.push({m,fees,total:sum(fees)})
 }
 if(rows.length<2||!rows.some(r=>r.total))return ''
 const peak=Math.max(1,...rows.map(t=>t.total))
 return `<div class="stack"><div class="between"><b>月謝売上の推移</b><small>最高 ${money(peak)}</small></div><div class="trend">${rows.map(r=>`<button aria-label="${monthName(r.m)} 月謝${money(r.total)}" onclick="pl(0,${r.m},${id})"><span>${grades.map(i=>`<i class="g${i}" style="height:${r.fees[i]*100/peak}%"></i>`).join('')}</span><small>${(r.m+3)%12+1}</small></button>`).join('')}</div><div class="between"><small>${grades.map(i=>'<b class="grade g'+i+'">'+gradeName(i)+'</b>').join(' ')}</small><small>月をタップして明細へ</small></div></div>`
}
