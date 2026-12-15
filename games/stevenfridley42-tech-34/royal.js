// ===== 王と王宮（王の依頼・御用商人・史実の戦） =====
const PALACE_CITIES=['babylon','mari','aleppo','eshnunna','larsa'];
let PALACE_GATE=[17,5];
function royalInit(){ if(!S.royal) S.royal={ favor:{}, done:{}, title:{}, banned:{}, quest:null, met:{}, war:{} }; }
function favorOf(c){ return S.royal.favor[c]||0; }
function addFavor(c,n){ S.royal.favor[c]=clamp(favorOf(c)+n,-50,100); }

// その時の支配者
function kingOf(c){
  const d=S.day;
  if(!PALACE_CITIES.includes(c)||S.ruined[c]) return null;
  switch(c){
    case 'babylon': return d<30*360+150?{ name:'ハンムラビ王', who:'hammurabi' }:{ name:'サムス・イルナ王', who:'samsu' };
    case 'mari': return d<5*360+20?{ name:'ヤスマ・アッドゥ王', who:'yasmah' }:d<19*360+80?{ name:'ジムリ・リム王', who:'zimri' }:{ name:'バビロンの総督', who:'gov', gov:true };
    case 'aleppo': return d<15*360?{ name:'ヤリム・リム王', who:'yarim' }:{ name:'ハンムラビ王（ヤムハドの）', who:'yamhad2' };
    case 'eshnunna': return d<14*360+60?{ name:'イバル・ピ・エル王', who:'ibal' }:d<16*360+20?{ name:'エラムの将軍', who:'elam', gov:true }:d<25*360+90?{ name:'シリ・シン王', who:'silli' }:null;
    case 'larsa': return d<17*360+40?{ name:'リム・シン王', who:'rimsin' }:{ name:'バビロンの総督', who:'gov', gov:true };
  }
  return null;
}
const KING_WORDS={
  hammurabi:'わしはハンムラビ。強い者が弱い者をしいたげぬよう、国に正しい法を立てる王だ。商人よ、はかりをごまかすでないぞ。',
  samsu:'父ハンムラビの国を受けついだ、サムス・イルナである。南の町々が騒がしい。よく働く商人は重んじよう。',
  yasmah:'わしはヤスマ・アッドゥ。父シャムシ・アダドの命でマリを治めておる。……父上はいつもわしを叱ってばかりだがな。',
  zimri:'ジムリ・リムである。ユーフラテスを行き来する船と隊商こそが、マリの富だ。',
  yarim:'ヤムハドの大王、ヤリム・リムだ。二十人の王がわしに従っておる。西の杉も、北の銅も、ハラブを通る。',
  yamhad2:'ヤムハドの王である。父の代からの盟約を、わしは重んじる。',
  ibal:'エシュヌンナの王、イバル・ピ・エルだ。わが国の法は、バビロンのものより古いぞ。',
  elam:'エラムの王の命で、この町をあずかっておる。……逆らわぬ商人には用はない。',
  silli:'エシュヌンナの王、シリ・シンである。バビロンの王の目が、こちらを向いておる。',
  rimsin:'リム・シンである。南の地を、わしはもう何十年も治めてきた。',
  gov:'王の名代として、この町を治めておる。用件を申せ。',
};

// ---------- 王宮の門 ----------
async function palaceGateTalk(){
  royalInit(); const id=S.loc, K=kingOf(id), nm='王宮の門番';
  if(!K){ await dialog(nm,'王宮の門は閉ざされている。'); return; }
  const ban=S.royal.banned[id];
  if(ban&&ban>S.day){ await dialog(nm,`おまえは${K.name}にそむいた者として名が記されておる。通すわけにはいかん。（あと${ban-S.day}日）`); return; }
  const ok=(S.rep[id]||0)>=30 || favorOf(id)>=10 || S.royal.title[id] || (S.ties&&S.ties['palace_'+id]);
  if(!ok){ await dialog(nm,`ここは${K.name}の王宮だ。身元のわからぬ者は通せぬ。\n（この町で信用30以上になるか、王宮の役人の家と縁を結ぶと入れる。いまの信用 ${Math.round(S.rep[id]||0)}）`); return; }
  await dialog(nm, S.royal.title[id]?'これは御用商人どの。どうぞお通りください。':'よし、通れ。王の前では礼をつくせよ。');
  enterPalace(id);
}
function enterPalace(id){
  const rows=[
'########################',
'#HHHHHHHHHHHHHHHHHHHHHH#',
'#HHHHHHHHHHHHHHHHHHHHHH#',
'#......................#',
'#..H...H........H...H..#',
'#..H...H........H...H..#',
'#......................#',
'#......................#',
'#..H...H........H...H..#',
'#..H...H........H...H..#',
'#......................#',
'#......................#',
'#......................#',
'#......................#',
'###########G############'];
  const K=kingOf(id), npcs=[];
  const add=(x,y,look,role,label,dir=0)=>npcs.push({ x,y,px:x*TS,py:y*TS,fx:x,fy:y,look,role,label,dir,moving:false,t:0 });
  add(11,3,K.gov?'official':'king','king',K.name);
  add(9,4,'soldier','guardx',null); add(14,4,'soldier','guardx',null);
  add(15,7,'official','court','王宮の書記');
  add(5,12,'soldier','guardx',null); add(18,12,'soldier','guardx',null);
  G.town={ id, grid:rows.map(r=>r.split('')), pal:townPalOf(CITIES[id].scene), npcs, w:24, h:15, palace:true };
  G.pl={ x:11,y:13,px:11*TS,py:13*TS,dir:3,moving:false,t:0,fx:11,fy:13 }; G.fol=[];
  updateHUD();
}
function leavePalace(){ const id=G.town.id; enterTownMap(id); placeNear(PALACE_GATE); }
function drawPalaceDeco(camX,camY,objs){
  // 青い釉薬れんがの帯と金の飾り
  vctx.fillStyle='#2a4aa8'; vctx.fillRect(1*TS-camX,2*TS+4-camY,22*TS,6);
  vctx.fillStyle='#f0c850'; for(let x=1*TS+6;x<23*TS;x+=14) vctx.fillRect(x-camX,2*TS+6-camY,3,2);
  // じゅうたん
  vctx.fillStyle='#9a2a22'; vctx.fillRect(11*TS-camX,4*TS-camY,2*TS,11*TS);
  vctx.fillStyle='#e0b040'; vctx.fillRect(11*TS-camX,4*TS-camY,2,11*TS); vctx.fillRect(13*TS-2-camX,4*TS-camY,2,11*TS);
  // 玉座（王の後ろ）
  objs.push({ y:3*TS+15, draw:()=>{ const x=11*TS-camX-4, y=2*TS-camY+2;
    vctx.fillStyle='#8a5a1a'; vctx.fillRect(x,y,24,30); vctx.fillStyle='#f0c850'; vctx.fillRect(x+2,y+2,20,3); vctx.fillRect(x,y+26,24,4);
    vctx.fillStyle='#c83a2a'; vctx.fillRect(x+4,y+6,16,18); } });
  // たいまつ
  for(const tx of [2,21]){ const fx=tx*TS-camX+6, fy=3*TS-camY; vctx.fillStyle='#5a3a1a'; vctx.fillRect(fx,fy+4,4,10); vctx.fillStyle=(Math.floor(performance.now()/180)%2)?'#ffb030':'#ff7020'; vctx.fillRect(fx-1,fy,6,5); }
}

// ---------- 王と話す ----------
async function kingTalk(n){
  royalInit(); const id=S.loc, K=kingOf(id), nm=K.name, R=S.royal, Q=R.quest;
  if(!R.met[K.who+id]){ R.met[K.who+id]=true; await dialog(nm, KING_WORDS[K.who]||KING_WORDS.gov); }
  const opts=[];
  if(Q&&Q.city===id&&Q.type!=='letter') opts.push({ label:'ご依頼の品を納める', k:'turnin' });
  if(!Q) opts.push({ label:'お役に立てることはありますか', k:'ask' });
  if(R.title[id]) opts.push({ label:'王宮に品を納める（御用商人）', k:'trade' });
  opts.push({ label:'世のようすを聞く', k:'news' }, { label:'下がる', k:'no' });
  const k=await dialog(nm, R.title[id]?`わが御用商人、${S.name}か。よく来た。`:Q&&Q.city!==id?'他の王宮の仕事を受けておるそうだな。':'商人よ、何用か。', opts.map(o=>o.label));
  const ch=opts[k].k;
  if(ch==='news'){ const past=NEWS.slice(0,S.newsIdx); await dialog(nm, past.length?`${past[past.length-1].title}……。王たちの争いは、商人の道にもかかわる。気をつけてゆけ。`:'いまはまだ、国々は静かだ。だが、いつまで続くかな。'); return; }
  if(ch==='ask'){ await offerQuest(id,K); return; }
  if(ch==='turnin'){ await turnInQuest(id,K); return; }
  if(ch==='trade'){ openPalaceTrade(id); return; }
}
function questText(q){
  const g=q.g&&GOODS[q.g];
  if(q.type==='letter') return `密書を${cityName(q.target)}の役人に届ける（${dateStr(q.until)}まで）`;
  return `${g.name}を${q.n}${g.unit}、${cityName(q.city)}の王宮へ納める（${dateStr(q.until)}まで）`;
}
function makeQuest(id){
  const f=Math.max(0,favorOf(id)), warNear=S.effects.some(e=>e.kind==='danger'&&e.mul>=1.5);
  const types=['deliver','deliver','letter','rare']; if(warNear) types.push('supply','supply'); else types.push('supply');
  const t=pick(types), C=CITIES[id];
  if(t==='deliver'){ const cand=['textile','oil','wine','tin','copper','wool'].filter(g=>C.m[g]>=1); const g=pick(cand.length?cand:['textile','oil','wine']);
    const n=Math.max(2,Math.round((50+f)/(GOODS[g].base*C.m[g]))); return { type:'deliver', city:id, g, n, until:S.day+160, reward:Math.round(n*unitPrice(id,g)*1.5), favor:10,
      say:`${GOODS[g].name}が足りぬ。${n}${GOODS[g].unit}を集めて、${dateStr(S.day+160)}までに納めよ。` }; }
  if(t==='rare'){ const g=pick(['lapis','cedar']); const n=g==='lapis'?40+Math.round(f/2):5+Math.round(f/20);
    return { type:'rare', city:id, g, n, until:S.day+320, reward:Math.round(n*GOODS[g].base*2.4), favor:18,
      say: g==='lapis'?`神々の像を飾る青い石、ラピスラズリが${n}シェケル入り用だ。東の果ての石だが……ディルムンやスーサの方へ行けば手に入るやもしれぬ。`:`新しい宮殿の梁にする杉材を${n}本、ほしい。杉は西の山から来る。ハラブやウガリットの方であろう。` }; }
  if(t==='supply'){ const n=6+Math.round(f/10); return { type:'supply', city:id, g:'barley', n, until:S.day+100, reward:Math.round(20+n*2), favor:15,
      say:`兵たちの糧食が足りぬ。大麦を${n}袋、${dateStr(S.day+100)}までに運び入れよ。重い荷だ、ロバを多く連れてゆけ。` }; }
  // 密書
  const others=CITY_IDS.filter(c=>c!==id&&!S.ruined[c]&&c!=='dilmun');
  let tg=pick(others), path=shortestPath(id,tg); for(let i=0;i<8&&(!path||path.length<3);i++){ tg=pick(others); path=shortestPath(id,tg); }
  let dist=0; if(path) for(let i=0;i<path.length-1;i++) dist+=findRoute(path[i],path[i+1]).d;
  return { type:'letter', city:id, target:tg, until:S.day+Math.round(dist*2.6+30), reward:Math.round(12+dist*0.9), favor:12,
    say:`この粘土板を封じた。${cityName(tg)}の役人に、だれにも見せずに届けよ。${dateStr(S.day+Math.round(dist*2.6+30))}までにだ。途中で兵に調べられても、決して渡してはならぬ。` };
}
async function offerQuest(id,K){
  const q=makeQuest(id);
  const k=await dialog(K.name, q.say+`\n（ほうび ${fmtS(q.reward)}）`,['お引き受けします','今回はお断りします']);
  if(k!==0){ await dialog(K.name,'そうか。'); return; }
  S.royal.quest=q; log(`${K.name}の依頼：${questText(q)}`);
  await dialog('', `依頼を受けた：${questText(q)}\n（メニューの「王宮」でいつでも確かめられる）`); save();
}
async function turnInQuest(id,K){
  const q=S.royal.quest, g=GOODS[q.g], have=S.cargo[q.g]||0;
  if(have<q.n){ await dialog(K.name,`${g.name}は${q.n}${g.unit}と申したはずだ。いまは${have}${g.unit}しかないではないか。`); return; }
  removeCargo(q.g,q.n); await completeQuest(q,K.name);
}
async function completeQuest(q,from){
  const R=S.royal, c=q.city; R.quest=null; S.silver+=q.reward; addFavor(c,q.favor); addRep(c,8); R.done[c]=(R.done[c]||0)+1; S.stats.profit+=q.reward*0.3;
  log(`王の依頼を果たした（${fmtS(q.reward)}）`);
  await dialog(from, `よくやった。約束のほうび、銀${fmtS(q.reward)}をとらせる。`);
  if(!R.title[c] && favorOf(c)>=40 && R.done[c]>=3){
    R.title[c]=true; log(`${cityName(c)}の王宮の御用商人になった`);
    await dialog(kingOf(c)?kingOf(c).name:from, `${S.name}よ。そなたの働きはまことに見事であった。\n今日より、${S.family.house}を${cityName(c)}の王宮の「御用商人」とする。`);
    await dialog('', `${cityName(c)}の御用商人になった！\n・${cityName(c)}の通行税が免除される\n・王宮に品を高く納められる\n・王宮の門をいつでも通れる`);
  }
  save(); updateHUD();
}
async function royalOfficial(){
  royalInit(); const q=S.royal.quest, id=S.loc;
  if(!q||q.type!=='letter'||q.target!==id) return false;
  const nm='役人';
  await dialog(nm,`……${cityName(q.city)}の王宮の封印だな。たしかに受けとった。返事の粘土板と、預かっていたお礼の銀を渡そう。`);
  await completeQuest(q,nm); return true;
}
function failQuest(why){
  const q=S.royal.quest; if(!q) return; S.royal.quest=null; addFavor(q.city,-15); log(`王の依頼に失敗した（${why}）`);
  enqueue(async()=>{ await dialog(`${cityName(q.city)}の王宮の使い`, `${why}。王はたいそうご不満である。`); });
}
function royalDaily(){ royalInit(); const q=S.royal.quest; if(q&&S.day>q.until) failQuest(`「${questText(q)}」の期限が過ぎた`); }
function royalField(){
  const q=S.royal&&S.royal.quest; if(!q||q.type!=='letter'||S.pos.mode!=='world'||busy()||Math.random()>0.014) return;
  enqueue(async()=>{
    { const [dx,dy]=DIRV[G.pl.dir]; G.actors=[0,1].map(i=>({ kind:'soldier', x:G.pl.x+dx*3+(dy?i:0), y:G.pl.y+dy*3+(dx?i:0), dir:[3,2,1,0][G.pl.dir] })); }
    const pHide=clamp(0.35+0.12*S.skills.scr,0,0.9);
    const k=await dialog('見知らぬ国の兵', '止まれ！　荷をあらためる。妙な粘土板を持っていないだろうな？',
      [{ label:'粘土板を荷の底に隠す', hint:`見込み ${Math.round(pHide*100)}%（読み書き）` },{ label:'銀で見逃してもらう（8シェケル）' },{ label:'ロバを急がせて逃げる', hint:'見込み 50%' }]);
    let ok;
    if(k===0) ok=Math.random()<pHide;
    else if(k===1){ if(S.silver>=8){ S.silver-=8; ok=Math.random()<0.8; } else ok=false; }
    else ok=Math.random()<0.5;
    G.actors=[];
    if(ok) await dialog('', '兵たちは去っていった。密書は無事だ。');
    else { await dialog('', '密書を見つけられ、取り上げられてしまった……。'); failQuest('密書が敵の手にわたった'); }
    updateHUD();
  });
}

// ---------- 御用商人の取引 ----------
function openPalaceTrade(id){
  const gs=Object.keys(S.cargo);
  openModal(`<h3>${cityName(id)}の王宮に納める</h3><p class="muted">御用商人は、市場より2割高く王宮に品を納められる。</p>
    <table class="mk"><tr><th class="l">品</th><th>持っている</th><th>王宮の値</th><th></th></tr>
    ${gs.map(g=>`<tr><td class="l">${GOODS[g].name}</td><td>${S.cargo[g]}${GOODS[g].unit}</td><td>${(sellPrice(id,g)*1.2).toFixed(2)}</td><td><button class="btn small" data-a="one" data-g="${g}">1つ</button> <button class="btn small" data-a="all" data-g="${g}">ぜんぶ</button></td></tr>`).join('')||'<tr><td colspan="4">荷がない</td></tr>'}</table>
    <div class="choices"><button class="btn" data-a="close">閉じる</button></div>`,(a,d)=>{
      if(a==='close'){ closeModal(); return; }
      const g=d.g, n=a==='all'?S.cargo[g]:1, p=sellPrice(id,g)*1.2, cost=S.cost[g]||0, got=n*p;
      S.silver+=got; S.stats.profit+=got-cost*n; removeCargo(g,n); S.mk[id][g]+=n*0.5; if(got>=30) addFavor(id,1);
      toast(`${GOODS[g].name}を${n}${GOODS[g].unit}納め、銀${fmtS(got)}を受けとった`); updateHUD(); openPalaceTrade(id);
    });
}

// ---------- 王宮の窓（メニュー） ----------
function openRoyal(){
  royalInit(); const R=S.royal;
  openModal(`<h3>王宮とのかかわり</h3>
    <div class="box"><h4>いまの依頼</h4>${R.quest?`${questText(R.quest)}<br><span class="muted">あと${R.quest.until-S.day}日・ほうび ${fmtS(R.quest.reward)}</span>`:'なし（王宮で王に「お役に立てることは」と聞くと受けられる）'}</div>
    <div class="box"><h4>王たち</h4>${PALACE_CITIES.map(c=>{ const K=kingOf(c); return `<div class="kv"><span>${cityName(c)}：${K?K.name:'<span class="muted">王宮はもうない</span>'}${R.title[c]?' <span class="good">御用商人</span>':''}</span><span class="muted">王の覚え ${favorOf(c)}・果たした依頼 ${R.done[c]||0}${R.banned[c]>S.day?' <span class="bad">出入り禁止</span>':''}</span></div>`; }).join('')}</div>
    <p class="muted">王宮には、その町の信用が30以上あれば入れる。依頼を3つ以上果たし、王の覚えが40を超えると「御用商人」に取り立てられることがある。</p>
    <div class="choices"><button class="btn" data-a="close">閉じる</button></div>`,()=>closeModal());
}

// ---------- 史実の戦で味方を選ぶ ----------
const WARS=[
  { id:'elam', start:'エラム軍がバビロンに迫る', end:'ハンムラビ、エラム軍を追い払う', winC:'babylon', winK:'ハンムラビ王',
    a:{ label:'バビロンとマリの側につく', hint:'軍資金として銀30を出す', cost:30 },
    b:{ label:'エラムの側につく', hint:'エラムの将軍から前金50を受けとる', gain:50, city:'eshnunna' },
    text:'エラムの大軍がメソポタミアに攻めこんできた。バビロンからも、エラム軍からも、商人のもとへ使いが来た。「わが方に力を貸せ」と。' },
  { id:'larsa', start:'ハンムラビ、ラルサを包囲', end:'ラルサ陥落', winC:'babylon', winK:'ハンムラビ王', loseC:'larsa',
    a:{ label:'ハンムラビ王の側につく', hint:'包囲の兵の糧食代として銀40を出す', cost:40 },
    b:{ label:'リム・シン王の側につく', hint:'ラルサへ荷を運ぶ約束で前金60を受けとる', gain:60, city:'larsa' },
    text:'ハンムラビ王がラルサを囲んだ。ラルサのリム・シン王は、城の外の商人にひそかに助けを求めている。' },
  { id:'mari', start:'ハンムラビ、マリを従える', end:'マリの宮殿が焼かれる', winC:'babylon', winK:'ハンムラビ王', loseC:'mari',
    a:{ label:'ハンムラビ王の側につく', hint:'軍資金として銀40を出す', cost:40 },
    b:{ label:'ジムリ・リム王の側につく', hint:'マリの王から前金60を受けとる', gain:60, city:'mari' },
    text:'かつての友であったバビロンとマリが、ついに戦になった。マリのジムリ・リム王の使いと、バビロンの使いが、そろってやって来た。' },
];
function royalNews(n){
  royalInit();
  const ws=WARS.find(w=>w.start===n.title), we=WARS.find(w=>w.end===n.title);
  if(ws) enqueue(()=>warChoice(ws));
  if(we) enqueue(()=>warEnd(we));
}
async function warChoice(w){
  const k=await dialog('二つの陣営からの使い', w.text, [{ label:w.a.label, hint:w.a.hint },{ label:w.b.label, hint:w.b.hint },{ label:'どちらにも関わらない', hint:'何も起こらない' }]);
  if(k===0){ if(S.silver<w.a.cost){ await dialog('','銀が足りず、力を貸せなかった。'); S.royal.war[w.id]='none'; return; }
    S.silver-=w.a.cost; S.royal.war[w.id]='a'; log(`戦：${w.a.label}（銀${w.a.cost}）`); await dialog('',`${w.a.label}ことにした。銀${w.a.cost}を差し出した。`); }
  else if(k===1){ S.silver+=w.b.gain; S.royal.war[w.id]='b'; log(`戦：${w.b.label}（前金${w.b.gain}）`); await dialog('',`${w.b.label}ことにした。前金の銀${w.b.gain}を受けとった。……勝つのはどちらだろうか。`); }
  else { S.royal.war[w.id]='none'; await dialog('','商人は商人。王たちの争いには関わらないことにした。'); }
  updateHUD(); save();
}
async function warEnd(w){
  const side=S.royal.war[w.id]; if(!side||side==='none'){ await warHouseLoss(w,false); return; }
  if(side==='a'){
    const rw=w.a.cost*2; S.silver+=rw; addFavor(w.winC,25); addRep(w.winC,15);
    log(`戦に勝った側についた。ほうび銀${rw}`);
    await dialog(`${w.winK}の使い`, `戦は終わった。そなたの助けを、王はお忘れではない。ほうびとして銀${rw}をとらせる。\n（${cityName(w.winC)}の王の覚えと信用が大きく上がった）`);
    if(w.loseC){ const H=S.houses&&S.houses[w.loseC]; if(H){ let v=H.silver; for(const g in H.stock) v+=H.stock[g]*unitPrice(w.loseC,g)*0.8; v=Math.round(v);
      if(w.loseC==='mari'){ S.silver+=v; delete S.houses[w.loseC]; await dialog('', `王の兵の計らいで、マリの商館の荷と銀を先に運び出せた（銀${fmtS(v)}に換えた）。`); } } }
  } else {
    addFavor(w.winC,-30); addRep(w.winC,-25); S.royal.banned[w.winC]=S.day+720; if(S.royal.title[w.winC]){ delete S.royal.title[w.winC]; }
    log(`戦に負けた側についた`);
    await dialog(`${w.winK}の役人`, `${S.name}。おまえが敵に力を貸したことは、わかっておるぞ。\n${cityName(w.winC)}の王宮への出入りを禁ずる！`);
    await warHouseLoss(w,true);
  }
  updateHUD(); save();
}
async function warHouseLoss(w,punish){
  if(!w.loseC) return; const H=S.houses&&S.houses[w.loseC]; if(!H) return;
  if(punish){ delete S.houses[w.loseC]; log(`${cityName(w.loseC)}の商館を取り上げられた`); await dialog('', `${cityName(w.loseC)}の商館は、敵に通じた者の財産として取り上げられた……。`); return; }
  if(w.loseC==='mari'){ delete S.houses[w.loseC]; S.family.members.forEach(m=>{ if(m.agentAt==='mari') m.agentAt=null; }); log('マリの商館が戦で焼けた'); await dialog('', 'マリの町が焼かれ、商館も倉庫の荷とともに灰になってしまった……。'); }
}

// 通行税：御用商人は免除
const _tollRate=tollRate;
tollRate=function(c){ if(S&&S.royal&&S.royal.title[c]) return 0; return _tollRate(c); };
const _applyNews=applyNews;
applyNews=function(n){ _applyNews(n); royalNews(n); };
