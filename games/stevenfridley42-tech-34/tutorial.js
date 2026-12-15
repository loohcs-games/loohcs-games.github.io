// ===== チュートリアル：案内役といっしょに初めての商い ＋ はじめて出会うしくみの説明 =====
const GUIDE='老商人アビ・ラバ';
const TUT_STEPS=['market','buy','prep','map','gate','walk','sell'];

// どの町へ何を運ぶか（もうかる組み合わせを選ぶ）
function tutPlan(){
  const from=S.loc; let best=null;
  for(const c of CITY_IDS){ if(c===from||S.ruined[c]) continue; const path=shortestPath(from,c); if(!path) continue;
    let d=0, sea=false; for(let i=0;i<path.length-1;i++){ const r=findRoute(path[i],path[i+1]); d+=r.d; if(r.t==='sea') sea=true; }
    if(sea||d>10) continue;
    for(const g of GOOD_IDS){ const bp=buyPrice(from,g), sp=unitPrice(c,g)*0.95; if(sp/bp<1.05) continue;
      const n=Math.min(Math.floor(S.silver*0.6/bp), Math.floor((capacity()-cargoKg()-20)/GOODS[g].kg)); if(n<1) continue;
      const score=(sp-bp)*n/(d+6); if(!best||score>best.score) best={ to:c, g, n, d, score, via:path.length>2?path.slice(1,-1):[] }; } }
  if(!best){ const nb=neighbors(from).find(x=>x.r.t!=='sea'); best={ to:nb.c, g:'textile', n:1, d:nb.r.d, via:[] }; }
  return best;
}
function tutText(){
  const T=S.tut; if(!T) return ''; const g=GOODS[T.g], to=cityName(T.to);
  switch(T.step){
    case 'market': return '市場の商人（▼）に話しかけよう';
    case 'buy': return `市場で${g.name}を買おう（${T.n}${g.unit}くらい）`;
    case 'prep': return '隊商の親方（▼）に話しかけ、したくを見よう';
    case 'map': return `M キーで地図を開き、${to}をクリック`;
    case 'gate': return '町の下の門（▼）から外へ出よう';
    case 'walk': return `茶色の道をたどって${to}へ（右上に方角と日数）`;
    case 'sell': return `${to}の市場（▼）で${g.name}を売ろう`;
  }
  return '';
}
async function tutSay(step){
  const T=S.tut, g=GOODS[T.g], to=cityName(T.to), from=cityName(T.from);
  const L={
    market:[`いいか、商いはまず市場からだ。この町の市場の商人に話しかけてみろ。\n（▼のついた人の前で Z キー）`],
    buy:[`市場の表を見てみろ。緑の字が「この町では安い品」だ。\n${from}の${g.name}は、${to}へ運べば高く売れる。${T.via&&T.via.length?`（途中で${T.via.map(cityName).join('・')}を通る）`:''}`,
         `${g.name}を${T.n}${g.unit}ほど買うといい。全部の銀を使うなよ、旅には糧食や通行税もいる。\n買ったら「閉じる」で市場を出ろ。`],
    prep:[`よし、荷ができたな。次は旅のしたくだ。\n隊商の親方に話しかけてみろ。ロバ、ロバ引き、護衛、それに糧食がそろう。`,
         `${to}までは歩いて${T.d}日ほど。糧食はその倍あれば安心だ。\nいまの糧食で足りなければ、親方のところで買っておけ。`],
    map:[`したくができたら、どこへ行くかを決める。\nM キーで地図を開いて、${to}の町をクリックしろ。そこが「目的地」になる。`],
    gate:[`目的地を決めたら、画面の右上を見ろ。行く方角と日数が出ておるだろう。\nさあ、町の下の門から外へ出るぞ。`],
    walk:[`ここからは矢印キーで自分で歩く。茶色い道の上は速くて安全だ。\n道をはずれると遅くなるし、盗賊やけものにも出会いやすい。`,
          `歩いた分だけ日がたち、糧食が減っていく。左上の「糧食（何日分）」をよく見ておけ。\nShift キーを押しながらだと走れる。${T.via&&T.via.length?`途中の町に入ったら、また門から出て旅を続けろ。`:''}さあ、${to}へ！`],
    sell:[`着いたな、${to}だ！　町に入るときに通行税を取られたのに気づいたか？\nでは市場へ行って、${g.name}を売ってみろ。`],
  };
  for(const t of L[step]||[]) await dialog(GUIDE,t);
}
async function tutAsk(){
  const k=await dialog(GUIDE, `おや、新しい商人だな。わしはアビ・ラバ。隊商を率いて四十年になる。\nはじめての商いなら、わしがいっしょについていって教えてやろうか？`,
    [{ label:'案内してもらう（おすすめ）', hint:'市場で買う→したく→地図→旅→となりの町で売る、までいっしょに' },{ label:'ひとりでやってみる', hint:'案内を飛ばす。しくみは初めて出会ったときに短く説明される' }]);
  if(k===0){ const p=tutPlan(); S.tut={ step:'market', from:S.loc, to:p.to, g:p.g, n:p.n, d:p.d, via:p.via, flags:{} };
    if(G.town) tutAddGuide(); await tutSay('market'); }
  else { S.tut=null; S.seen.tutSkipped=true;
    await dialog('案内','町の人に向かって Z キー（または Enter）で話しかけられる。メニューは X キー、地図は M キー。\n市場で安く買い、ほかの町で高く売るのが商人の仕事だ。');
    await dialog('案内','旅に出るときは、町の下の門から外へ。地図で町をクリックすると目的地になる。\n茶色の道を歩くと速くて安全。歩いた分だけ日がたち、糧食が減っていく。'); }
  updateHUD(); save();
}
// 案内役を町に立たせる
function tutAddGuide(){ if(!S.tut||!G.town||G.town.palace) return; if(G.town.npcs.some(n=>n.role==='guide')) return;
  const P=G.pl; for(const [dx,dy] of [[-1,0],[1,0],[-1,-1],[1,-1],[0,-1]]){ const x=P.x+dx, y=P.y+dy; if(townWalkable(x,y)){ G.town.npcs.push({ x,y,px:x*TS,py:y*TS,fx:x,fy:y,look:'guide',role:'guide',label:'アビ・ラバ',dir:0,moving:false,t:0 }); return; } } }
function tutAdvance(next){ S.tut.step=next; updateHUD(); enqueue(()=>tutSay(next)); save(); }
function tutTick(){
  const T=S&&S.tut; if(!T||G.modal||busy()) return;
  const have=S.cargo[T.g]||0;
  switch(T.step){
    case 'buy': if(have>0) tutAdvance('prep'); break;
    case 'prep': if(T.flags.prep) tutAdvance('map'); break;
    case 'map': if(S.target===T.to) tutAdvance(S.pos.mode==='town'?'gate':'walk'); break;
    case 'gate': if(S.pos.mode==='world') tutAdvance('walk'); break;
    case 'walk': if(S.pos.mode==='town'&&S.loc===T.to){ if(have>0) tutAdvance('sell'); else tutFinish(false); }
                 else if(have===0&&S.pos.mode==='town') tutFinish(false); break;
    case 'sell': if(have===0) tutFinish(true); break;
  }
}
function tutFinish(ok){
  const T=S.tut; S.tut=null; G.town&&(G.town.npcs=G.town.npcs.filter(n=>n.role!=='guide')); resetFollowers&&S.pos.mode==='world'&&resetFollowers();
  enqueue(async()=>{
    if(ok) await dialog(GUIDE, `見事だ！　はじめの商いだ、もうけが小さくても気にするな。　安く買って、運んで、高く売る。これが商いのすべてだ。\n天びんの皿に銀がのる音は、いいものだろう？`);
    else await dialog(GUIDE, 'ふむ、わしの言ったとおりではないが……それもまた商人の道だ。');
    await dialog(GUIDE, 'あとは自分の目で相場を見て、もうかる道を見つけるのだ。\n・メニュー（X キー）の「相場表」には、知っている町の値段が出る。古い情報ほど当てにならん。\n・酒場のうわさや占い師も、相場を知る手がかりになる。');
    await dialog(GUIDE, 'それから、商人の家は一代では終わらん。\n町の「仲人」に相談して家族をもち、子を育てよ。銀がたまったら町に家を買って、代理人に商いを任せることもできる。');
    await dialog(GUIDE, '信用が上がれば、大きな都の王宮にも入れる。王の頼みごとを果たせば、御用商人に取り立てられることもあるぞ。\nでは、達者でな。神々のご加護を！');
    log('アビ・ラバの案内を終えた'); updateHUD(); save();
  });
}
// 矢印の行き先（町の中）
function tutTownTarget(){
  const T=S.tut, Tn=G.town; if(!T||!Tn||Tn.palace) return null;
  const npc=r=>{ const n=Tn.npcs.find(x=>x.role===r); return n?[n.x,n.y]:null; };
  if(T.step==='market'||T.step==='buy'||(T.step==='sell'&&S.loc===T.to)) return npc('market');
  if(T.step==='prep') return npc('prep');
  if(T.step==='gate') return Tn.gate;
  if(T.step==='walk'&&S.loc!==T.to) return Tn.gate;
  return null;
}

// ---------- 初めて出会うしくみの説明 ----------
const FIRST_TIPS={
  prep:['隊商の親方','ロバが多いほど荷を運べる（1頭約65kg）。ロバが3頭をこえたらロバ引きを雇おう。足りないと旅が遅くなる。\n護衛は盗賊やライオンに強くなるが、毎日給金がかかる。'],
  tavern:['酒場','酒場では、旅人のうわさ話から遠くの町の相場がわかることがある。'],
  inn:['宿','宿では何日か休める。休んでいるあいだも日はたち、相場が変わっていく。'],
  temple:['神殿','供え物をすると、しばらくのあいだ旅の災難にあいにくくなる（左上に「加護」と出る）。'],
  seer:['占い師','銀を払うと、品をどこで売ればよいか占ってくれる。当たるかどうかは神々しだい。'],
  boat:['船着き場','川を下る舟や、海をわたる船に乗れる。歩くより何倍も速いが、川を上る舟はない。'],
  official:['役人','町に入るとき、荷の値打ちに応じて通行税を取られる。その町で信用が高いほど安くなる。'],
  match:['仲人','結婚すると子どもが生まれ、一族が続いていく。相手の家柄で、信用や子の得意なことが変わる。\n当主は年を取るといつか亡くなる。そのとき子の中から跡継ぎを選ぶ。跡継ぎがいなければ一族は絶える。'],
  estate:['家の売り手','町に家（商館）を買うと、倉庫に銀や荷を置いておける。\n代理人を置けば、旅に出ているあいだもその町で売り買いを続けてくれる。'],
  house:['商館','代理人に「買い集めよ」「売りさばけ」と指示すると、毎月少しずつ売り買いして、粘土板の手紙で知らせてくる（メニューの「手紙」）。\n雇い人の中には帳簿をごまかす者もいる。ときどき「帳簿を調べる」とよい。'],
  palace:['王宮','大きな都には王宮がある。その町で信用が30以上あれば中に入れる。'],
  king:['王','王の頼みごと（依頼）を引き受けて果たすと、ほうびと「王の覚え」がもらえる。\n依頼を3つ以上果たし、王の覚えが40をこえると「御用商人」になれる。御用商人はその町の通行税がかからない。'],
  lend:['僧院','ナディートゥは、僧院から銀を貸して利子をとることができる。'],
  debt:['金貸し','借りた銀は期日までに返そう。返せないと信用を失う。'],
  spouse:['家族','15歳になった子は、旅に連れていったり、ほかの家と縁組をしたりできる。家族はメニューの「一族」で見られる。'],
};
const SITE_TIPS={
  village:'道ばたの村では、糧食を少し買ったり、うわさを聞いたりできる。',
  oasis:'オアシスや井戸では、ナツメヤシを摘んで糧食を増やせる（ひと月に1度）。',
  ruin:'遺跡を調べると、銀や青い石、古い粘土板が見つかることがある。ただし盗賊のねぐらのこともある（1年に1度）。',
  camp:'遊牧民の野営地では、羊毛が安く買え、大麦やナツメヤシが高く売れる。道案内も雇える。',
};
async function firstTip(key,title,text){ if(S.seen['ft_'+key]) return; S.seen['ft_'+key]=true; await dialog('案内 ― '+title, text); }

// ---------- つなぐ ----------
const _npcTalkT=npcTalk; npcTalk=async function(n){
  if(n.role==='market'&&S.tut&&S.tut.step==='market'){ S.tut.step='buy'; S.tut.flags.market=true; updateHUD(); await tutSay('buy'); }
  if(n.role==='guide'){ await dialog(GUIDE, tutText()?`いまやることは……${tutText()}、だ。`:'達者でな。'); return; }
  const tip=FIRST_TIPS[n.role]; if(tip&&!(S.tut&&n.role==='prep')) await firstTip(n.role,tip[0],tip[1]);
  return _npcTalkT(n);
};

const _openPrepT=openPrep; openPrep=function(){ const r=_openPrepT(); if(S.tut&&S.tut.step==='prep') S.tut.flags.prep=true; return r; };
function tutTipText(){ const T=S.tut, g=GOODS[T.g], per=persons()+S.donkeys*0.5;
  if(T.step==='buy') return `<b>${g.name}</b>の行の「買う」ボタンで買おう（${T.n}${g.unit}くらい）。緑の字はこの町で安い品、赤い字は高い品。<br>買い終わったら下の「閉じる」で市場を出る。`;
  if(T.step==='sell') return `<b>${g.name}</b>の行の「売る」→「全部」で売ろう。買った値段より高く売れれば、もうけになる。`;
  if(T.step==='prep') return `${cityName(T.to)}までは約${T.d}日。糧食はいま約${Math.floor(S.prov/per)}日分。<b>${T.d*2}日分</b>以上あると安心だ。足りなければ「10日分」で買い足そう。<br>終わったら「したくを終える」。`;
  if(T.step==='map') return `地図の<b>${cityName(T.to)}</b>をクリックしよう。`;
  return tutText(); }
function tutTip(){ const t=S.tut&&tutTipText(); if(!t||!G.modal) return; const box=$('#modalBox'); if(box.querySelector('.tuttip')) return;
  const d=document.createElement('div'); d.className='box tuttip'; d.innerHTML=`<h4>アビ・ラバ</h4>${t}`; box.insertBefore(d,box.children[1]||null); }
new MutationObserver(()=>{ if(S&&S.tut&&G.modal) tutTip(); }).observe(document.getElementById('modalBox'),{ childList:true });
const _visitSiteT=visitSite; visitSite=async function(s){ await firstTip('site_'+s.type, SITE_TYPE_NAME[s.type], SITE_TIPS[s.type]); return _visitSiteT(s); };
const _showEventT=showEvent; showEvent=function(e,c){
  if(e.bad&&!S.seen.ft_event){ enqueue(()=>firstTip('event','道中のできごと','旅をしていると、盗賊やけもの、嵐などに出会う。\n選択肢の横の「見込み」をよく見て選ぼう。護衛の数や、主人公の得意なことで見込みが変わる。')); }
  return _showEventT(e,c); };
const _exitTownT=exitTown; exitTown=function(){ const r=_exitTownT(); if(!S.tut&&S.seen.tutSkipped&&!S.seen.ft_field) enqueue(()=>firstTip('field','荒野','歩いた分だけ日がたち、糧食が減る。茶色の道は速くて安全。\n左上の「糧食（何日分）」が少なくなったら、村やオアシスに寄るか、町へ急ごう。')); return r; };
const _sendLetterT=sendLetter; sendLetter=function(c,f,t){ _sendLetterT(c,f,t); if(!S.seen.ft_letter) enqueue(()=>firstTip('letter','粘土板の手紙','代理人からの手紙は、メニュー（X キー）の「手紙」で読める。')); };
const _followerKindsT=followerKinds; followerKinds=function(){ const k=_followerKindsT(); if(S&&S.tut) k.unshift('guide'); return k; };
const _enterTownMapT=enterTownMap; enterTownMap=function(id){ const r=_enterTownMapT(id); tutAddGuide(); return r; };
const _drawTownT=drawTown; drawTown=function(tnow,labels){ const r=_drawTownT(tnow,labels); const p=tutTownTarget();
  if(p){ const Tn=G.town, P=G.pl, camX=Math.round(Math.max(0,Math.min(Tn.w*TS-VW,P.px-VW/2+8))), camY=Math.round(Math.max(0,Math.min(Tn.h*TS-VH,P.py-VH/2+8)));
    labels.push({ x:p[0]*TS-camX+8, y:p[1]*TS-camY-9+Math.round(Math.sin(tnow*6)*2), t:'▼', c:'#ffe060' }); } return r; };
const _drawSitesT=drawSites; drawSites=function(camX,camY,labels,objs){ _drawSitesT(camX,camY,labels,objs);
  if(S.tut&&S.tut.step==='walk'){ const [cx,cy]=cityTile(S.tut.to); labels.push({ x:cx*TS-camX+8, y:(cy-1)*TS-camY-14+Math.round(Math.sin(performance.now()/160)*2), t:'▼', c:'#ffe060' }); } };
const _updateHUDT=updateHUD; updateHUD=function(){ _updateHUDT(); const el=$('#tut'); if(!el) return; const t=S&&S.tut?tutText():''; el.classList.toggle('hidden',!t); if(t) el.innerHTML=`<span class="tl">やること</span>${t}`; };
const _auTickT=auTick; auTick=function(){ _auTickT(); if(S&&!$('#game').classList.contains('hidden')) tutTick(); };
