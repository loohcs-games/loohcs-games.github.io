// ===== 一族と世代交代 =====
const NAMES_M=['ブヌ・アムル','ヤフズル・エル','アビ・サマル','イリ・カブカブ','スム・ヤマム','ヤシュブ・アッドゥ','ナビ・シン','アウィル・ニヌルタ','ワラド・アムル','イブニ・アッドゥ','ベル・シュヌ','アッドゥ・ドゥリ','ヤリム・リム','アヒ・マラス','ヌール・シャマシュ','イシュメ・エラ'];
const NAMES_F=['アハトゥム','ベルトゥム','ナラムトゥム','シャット・アヤ','ラマシ','フシュトゥム','イルタニ','エリシュティ・アヤ','アマト・マムム','ヤドゥハ','ベーリ・ルタム','タリブトゥム','イニブシナ','キルム','アッドゥ・ドゥリ','シブトゥム'];
// 縁談の相手の家
const HOUSES={
  merchant:{ name:'商家', bp:[15,25], dow:[40,80], need:0,  bonus:{neg:1}, note:'町での信用が上がる。子は交渉が得意になる' },
  scribe:  { name:'書記の家', bp:[10,20], dow:[20,40], need:0, bonus:{scr:1}, note:'子は読み書きが得意になる' },
  palace:  { name:'王宮の役人の家', bp:[35,50], dow:[60,120], need:40, bonus:{scr:1,neg:1}, note:'町での信用が大きく上がり、王宮とのつながりができる（信用40以上）' },
  nomad:   { name:'遊牧民の族長の家', bp:[8,15], dow:[20,40], need:0, bonus:{war:1,nav:1}, note:'略奪者に狙われにくくなる。子は道案内と武勇が得意になる' },
  craft:   { name:'職人の家', bp:[4,8], dow:[8,20], need:0, bonus:{}, note:'結納金が安い' },
};
const rr=(a)=>a[0]+Math.floor(Math.random()*(a[1]-a[0]+1));

function famInit(){ if(!S.family) S.family={ spouse:null, members:[], home:null, house:S.name+'の家', gen:1 }; if(!S.lineage) S.lineage=[]; if(!S.ties) S.ties={}; if(S.nextId==null) S.nextId=1; }
function memberAge(m){ return Math.floor((S.day-m.born)/360); }
function liveKids(){ return S.family.members.filter(m=>!m.out); }
function companions(){ return S.family.members.filter(m=>!m.out&&!m.agentAt&&m.inCaravan&&memberAge(m)>=15); }
function memberLook(m){ if(m.look) return m.look; return m.gender==='f'?'folk2':'folk1'; }
function heroLookFor(){ if(S.origin==='naditu') return 'agent'; if(S.gender==='f') return S.origin+'_f'; return S.origin; }
function skillStr(sk){ return Object.keys(SKILL_NAME).map(k=>SKILL_NAME[k]+sk[k]).join(' '); }

// 毎月のできごと
function monthlyFamily(){
  famInit();
  const F=S.family;
  // 子が生まれる
  if(F.spouse && F.spouse.alive!==false){ const sa=Math.floor((S.day-F.spouse.born)/360); const n=F.members.filter(m=>m.parentGen===F.gen).length;
    if(sa<42 && n<6 && Math.random()<(n===0?0.06:0.035)) birth(); }
  // 15歳になった子
  for(const m of F.members){ if(!m.out && !m.grown && memberAge(m)>=15){ m.grown=true; const nm=m.name;
    enqueue(async()=>{ await dialog('一族', `${nm}が15歳になった。一人前として、旅に連れていったり、縁組を考えたりできる。\n（家族のいる町で話しかけよう）`); }); } }
  // 老い
  if(S.age>=50 && !S.seen['old'+F.gen]){ S.seen['old'+F.gen]=true; enqueue(async()=>{ await dialog(S.name, '近ごろ、長い旅がこたえるようになった……。\nそろそろ跡継ぎのことを考えねばならない。'); }); }
  if(S.age>=38 && liveKids().length===0 && !S.seen['noheir'+F.gen]){ S.seen['noheir'+F.gen]=true;
    enqueue(async()=>{ await dialog('', S.origin==='naditu'?`跡を継ぐ者がいない。シッパルの僧院で、養子を迎えることを考えよう。`:`跡を継ぐ子がいない。このままでは一族が絶えてしまう。\n町の「仲人」に縁談を相談しよう。`); }); }
  // 寿命
  const p = S.age<45 ? 0.0004 : (S.age-43)*0.0025;
  if(Math.random()<p) dieAndSucceed();
}
function makeChild(gender,adopted){
  const F=S.family, sp=F.spouse;
  const base={}; for(const k of Object.keys(SKILL_NAME)){ let v=Math.round((S.skills[k]+2)/2+(Math.random()-0.5)); if(sp&&HOUSES[sp.house]&&HOUSES[sp.house].bonus[k]) v+=HOUSES[sp.house].bonus[k]; base[k]=clamp(v,1,4); }
  const used=new Set([S.name,...S.family.members.map(m=>m.name)]); const pool=(gender==='f'?NAMES_F:NAMES_M).filter(n=>!used.has(n)); const name=pick(pool.length?pool:(gender==='f'?NAMES_F:NAMES_M));
  return { id:S.nextId++, name, gender, born:S.day, skills:base, out:false, inCaravan:false, grown:false, parentGen:F.gen, adopted:!!adopted, look:gender==='f'?pick(['folk2','tavern','lender']):pick(['folk1','folk3','driver']) };
}
function birth(){
  const g=Math.random()<0.5?'f':'m', c=makeChild(g); S.family.members.push(c);
  log(`${c.gender==='f'?'娘':'息子'}の${c.name}が生まれた`);
  const away=S.loc!==S.family.home;
  enqueue(async()=>{ await dialog(away?'粘土板の手紙':'一族', away?`${cityName(S.family.home)}の家から手紙が届いた。\n「${c.gender==='f'?'女の子':'男の子'}が生まれました。名を${c.name}としました。神々の恵みに感謝を」`:`${c.gender==='f'?'女の子':'男の子'}が生まれた！　名を${c.name}とした。`); });
}

// 死と跡継ぎ
function dieAndSucceed(){
  if(S.dying) return; S.dying=true;
  enqueue(async()=>{
    const F=S.family, old=S.name;
    await dialog('', `${old}は病に倒れ、${S.age}歳で神々のもとへ旅立った……。`);
    S.lineage.push({ name:old, gen:F.gen, gender:S.gender, age:S.age, until:S.day, profit:S.stats.profit, assets:assets() });
    log(`${old}が${S.age}歳で亡くなった`);
    const cands=liveKids();
    if(!cands.length){ await gameOverNoHeir(); return; }
    const k=await dialog('跡継ぎを選ぶ', `${F.house}を継ぐのはだれか。`, cands.map(m=>({ label:`${m.name}（${m.gender==='f'?'娘':'息子'}・${memberAge(m)}歳）`, hint:skillStr(m.skills) })));
    succeed(cands[k]);
    await dialog('', `${S.name}が${F.house}の${F.gen}代目となった。\n父祖の銀とロバと名声は、新しい当主に受け継がれた。`);
    S.dying=false; save(); updateHUD();
  });
}
function succeed(h){
  const F=S.family;
  S.name=h.name; S.gender=h.gender; S.age=memberAge(h); S.skills={...h.skills}; S.xp={neg:0,nav:0,war:0,scr:0};
  if(h.agentAt&&S.houses&&S.houses[h.agentAt]){ S.houses[h.agentAt].agent=null; S.houses[h.agentAt].order=null; }
  F.members=F.members.filter(m=>m!==h); F.gen++;
  F.spouse=h.spouse||null; if(F.spouse) F.spouse.alive=true;
  for(const c of Object.keys(S.rep)) S.rep[c]=Math.round(S.rep[c]*0.85);
  S.stats.profit=0;
  // 旅の途中なら、隊商は家に帰る
  if(S.pos.mode!=='town'){ const home=F.home||S.lastCity||ORIGINS[S.origin].start; S.voyage=null; S.loc=home; S.pos={mode:'town'}; enterTownMap(home); }
  else enterTownMap(S.loc);
}
async function gameOverNoHeir(){
  const F=S.family;
  await dialog('', `跡を継ぐ者はなく、${F.house}はここに絶えた。`);
  const total=S.lineage.reduce((a,l)=>a+Math.max(0,l.profit),0);
  await dialog('一族の物語', `${F.house}　${F.gen}代・${S.lineage.length}人の当主\n前${START_YEAR}年から前${dateOf(S.day).y}年まで\n生涯のもうけの合計 ${fmtS(total)}`);
  localStorage.removeItem(SAVE_KEY); S=null; showTitle();
}

// 縁談（仲人）
function matchCandidates(city,forGender){
  const list=[]; const keys=Object.keys(HOUSES);
  for(let i=0;i<3;i++){ const hk=keys[(Math.random()*keys.length)|0], H=HOUSES[hk]; if(list.some(c=>c.house===hk)) continue;
    list.push({ house:hk, name:forGender==='f'?pick(NAMES_F):pick(NAMES_M), gender:forGender, age:15+((Math.random()*8)|0), bp:rr(H.bp), dow:rr(H.dow), city }); }
  return list;
}
async function matchmakerTalk(){
  famInit(); const F=S.family, id=S.loc, nm='仲人の老女';
  const opts=[];
  if(S.origin!=='naditu' && !F.spouse && S.age>=16) opts.push({ label:`${S.name}の縁談を相談する`, k:'self' });
  const kids=liveKids().filter(m=>memberAge(m)>=15&&!m.spouse);
  if(kids.length) opts.push({ label:'子どもの縁組を相談する', k:'kid' });
  opts.push({ label:'話を聞く', k:'talk' }, { label:'やめる', k:'no' });
  const k=await dialog(nm, S.origin==='naditu'&&!kids.length?'ナディートゥさまは神さまの花嫁。縁談はお世話できませんよ。':'縁談なら、このばばにお任せ。よい家のお相手をさがしてあげよう。', opts.map(o=>o.label));
  const ch=opts[k].k;
  if(ch==='talk'){ await dialog(nm, '結婚するときは、婿の家から花嫁の家へ「結納金（テルハトゥム）」を贈るのさ。花嫁は「持参金（シェリクトゥム）」を持って嫁いでくる。それを粘土板の契約に書いておくんだよ。'); return; }
  if(ch==='no') return;
  if(ch==='self'){
    const forG=S.gender==='f'?'m':'f';
    if(!G.match||G.match.city!==id) G.match={ city:id, list:matchCandidates(id,forG) };
    const L=G.match.list;
    const j=await dialog(nm,'こんなお相手がいるよ。',[...L.map(c=>({ label:`${c.name}（${HOUSES[c.house].name}・${c.age}歳）`, hint:`結納金 ${c.bp}／持参金 ${c.dow}シェケル。${HOUSES[c.house].note}` })),'やめておく']);
    if(j>=L.length) return; const c=L[j], H=HOUSES[c.house];
    if((S.rep[id]||0)<H.need){ await dialog(nm,`${H.name}は、この町でもっと信用のある人でないと話にならないね（信用${H.need}以上）。`); return; }
    if(S.silver<c.bp){ await dialog(nm,`結納金の銀${c.bp}シェケルが足りないよ。`); return; }
    const ok=await dialog(nm,`${c.name}との縁談、まとめていいかい？\n結納金${c.bp}シェケルを贈り、持参金${c.dow}シェケルが入る。家族はこの${cityName(id)}に住むことになる。`,['お願いする','やめておく']);
    if(ok!==0) return;
    S.silver+=c.dow-c.bp; F.spouse={ name:c.name, gender:c.gender, house:c.house, city:id, born:S.day-c.age*360, alive:true, look:c.gender==='f'?'folk2':'folk1' };
    F.home=id; applyHouseTie(c.house,id); G.match=null;
    log(`${c.name}（${H.name}）と結婚した。家は${cityName(id)}`);
    await dialog('', `神殿で誓いを立て、書記が粘土板に婚姻の契約を書いた。\n${S.name}は${c.name}と夫婦になった！　家族は${cityName(id)}に住む。`);
    enterTownMap(id); G.pl.x=12; G.pl.y=12; G.pl.px=12*TS; G.pl.py=12*TS; save(); updateHUD(); return;
  }
  if(ch==='kid'){
    const a=await dialog(nm,'どの子の縁組だい？',[...kids.map(m=>`${m.name}（${m.gender==='f'?'娘':'息子'}・${memberAge(m)}歳）`),'やめておく']);
    if(a>=kids.length) return; const kid=kids[a];
    const L=matchCandidates(id,kid.gender==='f'?'m':'f');
    const j=await dialog(nm, kid.gender==='f'?`${kid.name}の嫁ぎ先だね。娘が嫁げば家を出るが、その家とのつながりができる。`:`${kid.name}の嫁さがしだね。お嫁さんは一族に入るよ。`,
      [...L.map(c=>({ label:`${c.name}（${HOUSES[c.house].name}）`, hint: kid.gender==='f'?`結納金 ${c.bp}を受けとり、持参金 ${Math.round(c.dow*0.6)}を持たせる。${HOUSES[c.house].note}`:`結納金 ${c.bp}を払い、持参金 ${c.dow}が入る` })),'やめておく']);
    if(j>=L.length) return; const c=L[j], H=HOUSES[c.house];
    if((S.rep[id]||0)<H.need){ await dialog(nm,`${H.name}とは、もっと信用がないとね（信用${H.need}以上）。`); return; }
    if(kid.gender==='f'){ const give=Math.round(c.dow*0.6); if(S.silver+c.bp<give){ await dialog(nm,'持参金が用意できないね。'); return; }
      S.silver+=c.bp-give; kid.out=true; kid.inCaravan=false; kid.marriedTo=`${cityName(id)}の${H.name}`;
      addRep(id,H.need?20:10); applyHouseTie(c.house,id);
      log(`娘の${kid.name}が${cityName(id)}の${H.name}に嫁いだ`);
      await dialog('', `${kid.name}は${cityName(id)}の${H.name}へ嫁いでいった。両家のつながりは、きっとこれからの商いの助けになるだろう。`);
    } else { if(S.silver<c.bp){ await dialog(nm,`結納金の銀${c.bp}シェケルが足りないよ。`); return; }
      S.silver+=c.dow-c.bp; kid.spouse={ name:c.name, gender:'f', house:c.house, city:id, born:S.day-c.age*360, alive:true, look:'folk2' };
      applyHouseTie(c.house,id); log(`息子の${kid.name}が${c.name}（${H.name}）を妻に迎えた`);
      await dialog('', `${kid.name}は${c.name}を妻に迎えた。一族がまたひとつ大きくなった。`); }
    save(); updateHUD();
  }
}
function applyHouseTie(hk,city){
  if(hk==='merchant') addRep(city,10);
  if(hk==='palace'){ addRep(city,20); S.ties['palace_'+city]=true; }
  if(hk==='nomad') S.ties.nomad=true;
  if(hk==='scribe') S.ties.scribe=true;
}

// 養子（ナディートゥ）
async function adoptTalk(){
  famInit(); const nm='僧院の書記';
  if(liveKids().length>=2){ await dialog(nm,'もう養女がおられますね。'); return; }
  const L=[ { who:'弟の娘', age:12, gift:5, sk:{neg:2,nav:2,war:1,scr:3} }, { who:'遠い親戚の娘', age:15, gift:12, sk:{neg:3,nav:2,war:2,scr:2} }, { who:'貧しい家の娘', age:9, gift:3, sk:{neg:2,nav:2,war:2,scr:2} } ];
  const k=await dialog(nm,'ナディートゥは、養女を迎えて老いの世話を頼み、財産を継がせるのがならわしです。どなたを迎えますか？',[...L.map(c=>({ label:`${c.who}（${c.age}歳）`, hint:`実家への贈り物 ${c.gift}シェケル` })),'やめておく']);
  if(k>=L.length) return; const c=L[k];
  if(S.silver<c.gift){ await dialog(nm,'贈り物の銀が足りません。'); return; }
  S.silver-=c.gift; const m=makeChild('f',true); m.born=S.day-c.age*360; m.skills={...c.sk}; m.grown=c.age>=15; m.look='lender'; S.family.members.push(m); S.family.home='sippar';
  log(`${c.who}の${m.name}を養女に迎えた`);
  await dialog('', `証人たちの前で、粘土板に養子縁組の契約が書かれた。\n「${m.name}は${S.name}の娘となり、${S.name}を養い、その財産を継ぐ」`);
  save();
}

// 家族と話す（家のある町）
async function familyTalk(n){
  const F=S.family;
  if(n.role==='spouse'){
    const k=await dialog(F.spouse.name, pick(['おかえりなさい。旅はどうでしたか？','子どもたちは元気にしていますよ。','次はどこへ行くのですか？　気をつけてね。']),['家族と過ごす（30日）','子どもを旅に連れていく／家に残す','やめる']);
    if(k===0){ restDays(30); await dialog('', `家族とゆっくり30日を過ごした。いまは${dateStr(S.day)}。`); updateHUD(); }
    if(k===1) await chooseCompanions();
    return;
  }
  const m=F.members.find(x=>x.id===n.mid); if(!m) return;
  const age=memberAge(m);
  if(age<15){ await dialog(m.name, pick(['大きくなったら、ロバをひいて旅に出たいな！','ねえ、遠い町のお話をして！','今日は粘土板に字を書く練習をしたよ。'])); return; }
  const k=await dialog(m.name, m.inCaravan?'次の旅もお供します。':'旅に出るなら、わたしも連れていってください。',[m.inCaravan?'家に残ってもらう':'旅に連れていく','やめる']);
  if(k===0){ m.inCaravan=!m.inCaravan; await dialog('', m.inCaravan?`${m.name}が隊商に加わった（強さが増し、旅で力が育つ）。`:`${m.name}は家に残る。`); }
}
async function chooseCompanions(){
  const ad=liveKids().filter(m=>memberAge(m)>=15&&!m.agentAt);
  if(!ad.length){ await dialog('','まだ旅に出られる年の子はいない（15歳から）。'); return; }
  const k=await dialog('','だれを？',[...ad.map(m=>`${m.name}（${memberAge(m)}歳）― いま${m.inCaravan?'旅の仲間':'家にいる'}`),'やめる']);
  if(k<ad.length){ ad[k].inCaravan=!ad[k].inCaravan; }
}

// 旅で子が育つ
function companionGrow(){ for(const m of companions()){ if(Math.random()<0.02){ const ks=Object.keys(SKILL_NAME), s=pick(ks); if(m.skills[s]<5){ m.skills[s]++; toast(`${m.name}の「${SKILL_NAME[s]}」が ${m.skills[s]} に上がった`); } } } }

// 一族の窓
function openFamily(){
  famInit(); const F=S.family;
  const mem=F.members.map(m=>`<div class="kv"><span>${m.name}（${m.parentGen<F.gen?(m.gender==='f'?'姉妹':'兄弟'):m.adopted?'養女':m.gender==='f'?'娘':'息子'}・${memberAge(m)}歳）${m.out?`<span class="muted"> ${m.marriedTo}へ嫁いだ</span>`:''}${m.spouse?`<span class="muted"> 妻 ${m.spouse.name}</span>`:''}</span><span class="muted">${m.agentAt?`<span class="good">${cityName(m.agentAt)}の商館</span> `:''}${m.inCaravan&&!m.out&&!m.agentAt?'<span class="good">旅の仲間</span> ':''}${skillStr(m.skills)}</span></div>`).join('')||'まだいない';
  const lin=S.lineage.map(l=>`<div class="kv"><span>${l.gen}代目 ${l.name}</span><span class="muted">${l.age}歳で没（前${dateOf(l.until).y}年）・財産 ${fmtS(l.assets)}</span></div>`).join('')||'<span class="muted">まだない</span>';
  openModal(`<h3>${F.house}（${F.gen}代目 ${S.name}）</h3>
    <div class="box"><h4>当主</h4>${S.name}（${S.age}歳）　${skillStr(S.skills)}</div>
    <div class="box"><h4>${S.gender==='f'?'夫':'妻'}</h4>${F.spouse?`${F.spouse.name}（${HOUSES[F.spouse.house].name}の出）・家は${cityName(F.home)}`:(S.origin==='naditu'?'ナディートゥは結婚しない。養女を迎えて跡を継がせる':'まだいない。町の「仲人」に相談しよう')}</div>
    <div class="box"><h4>子ども・きょうだい</h4>${mem}</div>
    <div class="box"><h4>歴代の当主</h4>${lin}</div>
    <p class="muted">子どもが生まれるのは結婚してから。15歳になると旅の仲間にしたり、縁組をしたりできる（家族のいる町で話しかける）。当主が亡くなると、子の中から跡継ぎを選ぶ。跡継ぎがいなければ一族は絶える。</p>
    <div class="choices"><button class="btn" data-a="close">閉じる</button></div>`,()=>closeModal());
}
