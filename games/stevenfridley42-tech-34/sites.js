// ===== 道中の場所（村・オアシス・遺跡・遊牧民の野営地） =====
const SITE_TYPE_NAME={ village:'村', oasis:'オアシス', ruin:'遺跡', camp:'遊牧民の野営地' };
const VILLAGE_NAMES=['ディルバト','キドゥ','ナフラ','ブル・エル','ハナト','ザルハ','イトゥル','シャフナ','ドゥル・ヤフドゥン','カルハ','ラピクム','アブ・シャン','ハルハル','スフム','ヤブリヤ','マルダマン','ラサム','ティルカ'];
const FIXED_SITES=[
  { type:'oasis', name:'タドモルの泉', lon:38.27, lat:34.55 },
  { type:'ruin', name:'エリドゥの廃墟', lon:46.02, lat:30.82 },
  { type:'ruin', name:'アッカドの都のあと', lon:44.05, lat:33.35 },
  { type:'ruin', name:'ナガルの廃墟', lon:41.06, lat:36.55 },
  { type:'ruin', name:'砂に埋もれた砦', lon:39.6, lat:34.0 },
  { type:'oasis', name:'砂漠の井戸', lon:41.8, lat:33.5 },
];
function siteOk(x,y){ const t=tAt(x,y); if(t===T.sea||t===T.river||t===T.mount||t===T.snow) return false; if(cityAtTile(x,y)) return false;
  for(let dy=-3;dy<=3;dy++) for(let dx=-3;dx<=3;dx++) if(cityAtTile(x+dx,y+dy)) return false;
  return !WORLD.sites.some(q=>Math.abs(q.x-x)+Math.abs(q.y-y)<9); }
function findSiteSpot(x0,y0,preferNearRoad){
  for(let r=0;r<6;r++) for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++){ if(Math.max(Math.abs(dx),Math.abs(dy))!==r) continue;
    const x=x0+dx, y=y0+dy; if(!siteOk(x,y)) continue; if(preferNearRoad&&roadAt(x,y)) continue;
    if(preferNearRoad){ let near=false; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) if(roadAt(x+a,y+b)) near=true; if(!near&&r<4) continue; }
    return [x,y]; }
  return null; }
function buildSites(){
  WORLD.sites=[]; WORLD.siteAt=new Map(); let vi=0;
  const put=(type,name,x,y)=>{ const s={ id:'s'+WORLD.sites.length, type, name, x, y }; WORLD.sites.push(s); WORLD.siteAt.set(y*WORLD.w+x,s); };
  for(const f of FIXED_SITES){ const p=proj(f.lon,f.lat), sp=findSiteSpot(Math.round(p[0]),Math.round(p[1]),false); if(sp) put(f.type,f.name,sp[0],sp[1]); }
  for(const r of ROUTES){ if(r.t==='sea') continue;
    const [ax,ay]=cityTile(r.a), [bx,by]=cityTile(r.b);
    const ts=r.d>=10?[0.33,0.67]:[0.5];
    for(const t of ts){ const sp=findSiteSpot(Math.round(ax+(bx-ax)*t),Math.round(ay+(by-ay)*t),true); if(!sp) continue;
      const tt=tAt(sp[0],sp[1]);
      const type=(tt===T.desert||tt===T.stony)?'oasis':(tt===T.steppe||tt===T.plat)?'camp':'village';
      const name=type==='village'?VILLAGE_NAMES[(vi++)%VILLAGE_NAMES.length]+'村':type==='oasis'?'道ばたの井戸':'遊牧民の野営地';
      put(type,name,sp[0],sp[1]); }
  }
}
function siteAtTile(x,y){ return WORLD.siteAt&&WORLD.siteAt.get(y*WORLD.w+x); }

// 絵
function siteCv(type){ const k='site_'+type; if(SPR[k]) return SPR[k];
  const cv=mkCv(32,32), c=cv.getContext('2d'), p=pxr(c);
  if(type==='village'){ const hut=(x,y)=>{ p(x,y+5,12,9,'#c8985a'); p(x-1,y+3,14,3,'#e0b878'); p(x+4,y+9,4,5,'#3a2414'); p(x,y+13,12,1,'#8a5a2a'); };
    hut(2,8); hut(17,12); p(14,26,4,4,'#8a8070'); p(15,27,2,2,'#2f5cc0'); for(let i=0;i<5;i++) p(3+i*5,28,3,2,'#6aa040'); }
  if(type==='oasis'){ p(6,18,20,10,'#2f5cc0'); p(8,17,16,1,'#78a8f0'); p(7,19,4,1,'#78a8f0'); p(4,27,24,2,'#6aa040'); c.drawImage(TILE.palm,1,2); c.drawImage(TILE.palm,17,0); }
  if(type==='ruin'){ const col=(x,h)=>{ p(x,28-h,4,h,'#b8a888'); p(x,28-h,4,1,'#e0d4b8'); p(x+3,28-h,1,h,'#8a7a5a'); };
    col(3,16); col(11,9); col(22,13); p(14,24,7,4,'#a89878'); p(0,28,32,2,'#8a7a5a'); p(6,25,4,3,'#9a8a6a'); p(25,26,5,2,'#9a8a6a'); }
  if(type==='camp'){ c.drawImage(getTent(),0,10); p(26,24,4,4,'#e8e0d0'); p(22,26,4,3,'#e8e0d0'); p(27,23,2,1,'#2a2a2a'); }
  return SPR[k]=outlineCv(cv); }
function drawSites(camX,camY,labels,objs){
  if(!WORLD.sites) return;
  for(const s of WORLD.sites){ const sx=s.x*TS-camX-8, sy=s.y*TS-camY-16; if(sx<-40||sy<-40||sx>VW+8||sy>VH+8) continue;
    objs.push({ y:(s.y+1)*TS, draw:()=>vctx.drawImage(siteCv(s.type),sx,sy) });
    labels.push({ x:sx+16, y:sy-1, t:s.name, c:'#e8dcc0' }); }
}

// ---------- 立ち寄る ----------
function siteState(s){ if(!S.sites) S.sites={}; return S.sites[s.id]||(S.sites[s.id]={}); }
function eventCtx(){ const nc=nearestCity(G.pl.x,G.pl.y); return { type:T_EVTYPE[tAt(G.pl.x,G.pl.y)], mode:'land', danger:dangerAt(nc), month:monthNow(), dest:S.target||nc }; }
function runEventById(id){ const e=EVENTS.find(x=>x.id===id); if(e) showEvent(e,eventCtx()); }
async function visitSite(s){
  const st=siteState(s), nc=nearestCity(s.x,s.y);
  if(s.type==='village'){
    const pp=+(provPrice(nc)*1.3).toFixed(3), n=Math.max(5,Math.round(provPerDay('land','land')*10));
    const k=await dialog(`${s.name}の長老`, pick([`旅のお方、${s.name}へようこそ。小さな村だが、大麦とナツメヤシならあるよ。`,'こんな村に隊商とはめずらしい。ゆっくりしていきなされ。','畑の水路の手入れで、みな忙しくてな。用があるなら言いなされ。']),
      [{ label:`糧食を買う（${n}・約10日分）`, hint:`${fmtS(pp*n)}。町より少し高い` },{ label:'村人の話を聞く' },{ label:'旅を続ける' }]);
    if(k===0){ if(S.silver<pp*n){ await dialog('','銀が足りない。'); return; } if(freeKg()<n*0.5){ await dialog('','荷がいっぱいで積めない。'); return; }
      S.silver-=pp*n; S.prov+=n; await dialog('',`糧食を${n}買った。`); updateHUD(); }
    if(k===1){ if(st.rumor&&S.day-st.rumor<30){ await dialog('村人','この前話したことのほかは、とくに何も聞いてないねえ。'); return; }
      st.rumor=S.day; await dialog('村人', pick(['このあいだ通った商人が、町の相場の話をしていったよ。','川の向こうの町じゃ、品物が足りなくて困っているとか。'])+'\n'+rumorReveal(1)); }
    return;
  }
  if(s.type==='oasis'){
    const k=await dialog(s.name, 'ヤシの木かげに、冷たい水がわいている。人もロバも、ほっとひと息ついた。',
      [{ label:'水をくみ、ナツメヤシを摘む', hint: st.pick&&S.day-st.pick<30?'もう摘んだばかり':'糧食が少し増える' },{ label:'ほかの隊商と話す' },{ label:'旅を続ける' }]);
    if(k===0){ if(st.pick&&S.day-st.pick<30){ await dialog('','実はまだ熟していない。'); return; }
      st.pick=S.day; const g=Math.round(persons()*3+S.donkeys); S.prov+=g; await dialog('',`水を満たし、ナツメヤシを摘んだ。糧食が${g}増えた。`); updateHUD();
      if(Math.random()<0.18) runEventById('nomads'); }
    if(k===1){ if(st.rumor&&S.day-st.rumor<30){ await dialog('','いまは泉にだれもいない。'); return; }
      st.rumor=S.day; await dialog('ほかの隊商の商人', '泉で会ったのも何かの縁だ。こっちで聞いた相場を教えよう。\n'+rumorReveal(2)); }
    return;
  }
  if(s.type==='ruin'){
    const k=await dialog(s.name, pick(['くずれた日干しれんがの壁が、砂の中から突き出している。むかしはここにも大きな町があったのだろう。','風の音だけがする。古い神殿の土台らしい石が、ぽつりぽつりと並んでいる。']),
      [{ label:'中を調べる', hint: st.dig&&S.day-st.dig<360?'もう調べた（1年はなにも出ない）':'1日かかる。何が出るかはわからない' },{ label:'旅を続ける' }]);
    if(k!==0) return;
    if(st.dig&&S.day-st.dig<360){ await dialog('','前に調べたところだ。めぼしいものは残っていない。'); return; }
    st.dig=S.day; passDays(1);
    const r=Math.random();
    if(r<0.28){ const v=8+Math.round(Math.random()*22); S.silver+=v; log(`${s.name}で銀${v}シェケルを見つけた`); await dialog('',`くずれた壁のすきまに、銀の輪がいくつも埋まっていた！\n銀${v}シェケルを手に入れた。`); }
    else if(r<0.42){ const v=5+Math.round(Math.random()*12); addCargo('lapis',v,0); log(`${s.name}でラピスラズリ${v}シェケルを見つけた`); await dialog('',`砂の中に、青い石のかけらが光っている。\nラピスラズリを${v}シェケル分手に入れた。`); }
    else if(r<0.62){ gainXP('scr',2); log(`${s.name}で古い粘土板を見つけた`);
      await dialog('', pick(['古い粘土板が出てきた。むかしの王が「四方世界の王」を名のり、遠くの国々と商いをしたと書いてある。','古い粘土板が出てきた。大麦と銀の取り引きの記録だ。何百年も前の商人も、同じように天びんで銀を量っていたらしい。'])+'\n（読み書きの力が少し育った）');
      await dialog('', '裏には、遠くの町の品の名と値段が書いてある。\n'+rumorReveal(1)); }
    else if(r<0.8){ await dialog('','物音がした。ここは盗賊のねぐらだったのだ！'); runEventById('raiders'); }
    else { await dialog('','一日じゅう掘ったが、出てきたのは割れた土器のかけらだけだった。'); }
    updateHUD(); return;
  }
  if(s.type==='camp'){
    const friend=S.origin==='amurru'||(S.ties&&S.ties.nomad), wp=+(unitPrice(nc,'wool')*(friend?0.5:0.6)).toFixed(2);
    const k=await dialog('族長', friend?'おお、同じ草原の血をひく者か！　さあ、ミルクを飲んでいけ。':'見ない顔だな。羊の毛なら売ってやれるぞ。',
      [{ label:'羊毛を買う', hint:`1束 ${wp}シェケル（町より安い）` },{ label:'大麦やナツメヤシを売る', hint:'草原では穀物が喜ばれる（町の4割増し）' },{ label:'道案内を雇う', hint:`${friend?2:4}シェケル。しばらく略奪者に狙われにくい` },{ label:'旅を続ける' }]);
    if(k===0){ const n=Math.min(10,Math.floor(S.silver/wp),Math.floor(freeKg()/GOODS.wool.kg)); if(n<=0){ await dialog('','銀か、積む場所が足りない。'); return; }
      S.silver-=wp*n; addCargo('wool',n,wp); await dialog('',`羊毛を${n}束買った（${fmtS(wp*n)}）。`); }
    if(k===1){ let got=0; for(const g of ['barley','dates']){ const n=S.cargo[g]||0; if(n){ const p=unitPrice(nc,g)*1.4; got+=n*p; S.stats.profit+=n*(p-(S.cost[g]||0)); removeCargo(g,n); } }
      if(!got){ await dialog('族長','大麦もナツメヤシも持っていないではないか。'); return; } S.silver+=got; await dialog('',`穀物を売って、銀${fmtS(got)}を受けとった。`); }
    if(k===2){ const c=friend?2:4; if(S.silver<c){ await dialog('','銀が足りない。'); return; } S.silver-=c; S.escort=Math.max(S.escort||0,15); await dialog('族長','わしの甥をつけてやろう。どの谷にだれがいるか、あいつはよく知っておる。\n（15日のあいだ、略奪者に狙われにくくなった）'); }
    updateHUD(); return;
  }
}
