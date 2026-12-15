'use strict';
const catalog=[
 ['sangoku','群雄三国志','国取り戦略','#ffab62','天下は十二の城に分かれた。三人の君主から一人を選び、30季以内に全城を制圧しよう。','自分の城を選び、隣の城に出陣。毎季2回まで命令できる。開墾で収入を増やし、徴兵で前線を支えよう。',null,[['曹操','魏軍は毎季の金収入が3多い。'],['劉備','蜀軍は徴兵で兵を2多く集める。'],['孫権','呉軍は出陣時に戦力が2上がる。']]],
 ['fox','天空特急フォクス','横スクロール射撃','#6ce8ff','三つの発電区を好きな順で攻略。ボスの技を手に入れ、次のボスの弱点を突こう。','左右に移動、空中でもう一度跳べる。連射で自動射撃を切替。ため撃ちは長押しして離す。画面タップか下キーでスライド。星で弾数が回復。',['lr','跳ぶ','連射','ため撃ち','切替'],[['風の工場','旋風が手に入る。弱点は火球。'],['溶鉱炉','火球が手に入る。弱点は氷柱。'],['極光基地','氷柱が手に入る。弱点は旋風。']]],
 ['leaf','まてまてポコ！','追いかけ捕獲','#a9f581','森から逃げ出したポコは8匹。草むらに隠れている子も探し出し、100秒以内に全員を連れ帰ろう。','探知を長押しして忍び足。背後から近づき、白い扇の中に入ったら網を振ろう。木の実で誘えば狙いやすい。金色は網を2回。',['stick','網','急走','木の実','探知']],
 ['isle','島守りの巨人','島づくり','#5aebcb','島を歩く巨人になって三つの村を育てよう。150秒で記念塔が3基建てばお祭りだ。','島をタップして移動。村の周囲8マスに木のない平地4マスと森1マスを10秒間保とう。木を運んで移植できる。嵐の姿では十字に地形が変わる。',['stick','隆起','沈下','運ぶ','嵐の姿']],
 ['gem','宝竜と五色の石','連鎖パズル','#e7a2ff','仲間の中からリーダーを選び、連鎖の魔法で封印の塔の竜を3体倒そう。','石を指で動かし始めたら5秒間、上下左右に入れ替え放題。縦か横に3個以上並べると攻撃。桃色は回復。仲間の技を使い、階ごとに強化しよう。PCは矢印で移動、Zで持つ・離す。',null,[['炎獣','赤を消すと攻撃が2倍。技で緑を赤に変換。'],['水精','2連鎖で次の被害を半減。技で操作時間を延長。'],['樹神','3色で攻撃が3倍。技で回復と防御。']]],
 ['duel','ネオン拳闘祭','対戦格闘','#ff8c9d','雨の屋上でライバルと一騎打ち。相手の構えを読んで二本先取を狙おう。','上でジャンプ、下＋強で足払い、密着して前＋弱で投げ。弱が当たったら強で追撃。後ろで防御、斜め下で下段防御。気力50で気弾が奥義に変化。',['stick','弱','強','防御','気弾'],[['リン','軽快な足運びと速い連撃が得意。'],['シオン','リーチの長さと重い一撃が武器。']]],
 ['storm','百鬼一閃','大軍アクション','#ff9064','味方の本陣を守りつつ、北と南の砦を制圧しよう。結界を解き、180秒以内に東の大鬼将を倒せ。','斬撃を長押しして連撃、途中で強を押すと技が変わる。赤い予告は回避で抜ける。気力100で奥義。砦を奪うと味方が増える。',['stick','斬撃','回避','奥義','強']],
 ['glide','そらいろルル','浮遊アクション','#ffb0cf','モモンガのルルが雲の庭を大冒険。敵や精霊の力を使って三つの星の門を開き、雲の番人に挑もう。','空中で繰り返し跳ぶと浮遊。長押しで敵を吸い、星にして吐くか、飲んで能力を得よう。精霊を吸っても変身。門の近くで同じ色の力を放つ。',['lr','跳ぶ','吸う','放つ','のむ']],
 ['crab','まきこみビーチ','転がしアクション','#ffd75d','小さなヤドカリの引っ越し大作戦。貝殻から車、家までくっつけて、120秒で直径10mの大玉を作ろう。','上で前進、左右で旋回。ブレーキをかけながら小回り、反転で引き返せる。大きな物に激突すると集めた物が落ちる。上空視点なら倒した方向に進む。',['stick','加速','ブレーキ','上空','反転']],
 ['express','夜行列車の密室','推理ミステリー','#f8cb7e','夜行列車「銀灯号」で起きた三つの事件。現場を調べ、乗客の証言に潜む嘘を見破ろう。','光る印を調べて証拠を収集。乗客に証拠を見せて新しい証言を引き出そう。3人の話を聞いて、嘘をついた人物・矛盾の証拠・真相を推理する。',null,[['消えた宝石','食堂車から、展示中の青い宝石が消えた。'],['届かない手紙','鍵をかけた郵便車で、手紙がすり替わった。'],['最後の放送','停電の最中、車内放送が乗客を惑わせた。']]]
].map(([id,title,genre,color,story,how,controls,options],i)=>({id,title,genre,color,story,how,controls,options,i}))
const classic={...catalog[0],id:'conquest'};
if(!records.combatEdition){
 if(records.sangoku)records.conquest=records.sangoku;
 delete records.sangoku;records.combatEdition=2;remember()
}
catalog[0]={...catalog[0],title:'三国志 疾風戦陣',genre:'横スクロール格闘',story:'五人の武将から一人を選び、霞の峠から月下の城楼まで敵陣を駆け抜けよう。',how:'上下で列を合わせて連撃。密着で投げ。下から左右どちらかに倒して攻撃すると固有技。「馬」の箱を壊して騎乗。気力50で奥義。',controls:['stick','攻撃','跳ぶ','投げ','奥義'],options:typeof generals==="undefined"?[]:generals};
const trophy='<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d="M3 1h10v1h3v5h-1v1h-2V7h1V4h-1v3h-1v2h-2v1H9v3h3v2H4v-2h3v-3H6V9H4V7H3V4H2v3h1v1H1V7H0V2h3z"/></svg>';
function cover(g){let i=g.i<6?g.i:g.i-6,n=g.i<6?3:2;return '--accent:'+g.color+';--sheet:url(carts'+(n===3?1:2)+'.webp);--size:'+n*100+'%;--x:'+(i%n)*100/(n-1)+'%;--y:'+floor(i/n)*100+'%'}
function audioUI(){document.querySelectorAll('.audio').forEach(b=>{
 b.setAttribute('aria-label',sound?'音を消す':'音を出す');b.setAttribute('aria-pressed',sound);
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path fill="currentColor" stroke="none" d="M2 9h4l6-5v16l-6-5H2z"/>'+(sound?'<path d="M15 8q4 4 0 8M18 5q7 7 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>')+'</svg>';
 b.onclick=()=>{records.sound=sound=!sound;remember();wake();tone(620,.15,840);audioUI()}
})}
function launch(){
 resetInput();wake();tone(460,.14,780);mode='play';clock=musicStep=beat=shake=elapsed=hitStop=0;fx=[];lastHud='';hint('');menu([]);
 let tall=selected.id==='gem';
 screenEl.width=tall?600:800;screenEl.height=tall?700:480;c.imageSmoothingEnabled=false;
 room.className=tall?'tall':selected.controls?'active':'board';
 $('#play').hidden=false;$('#pause').hidden=false;$('#modal').hidden=true;
 controls(selected.controls);game=factories[selected.id](variant);window.scrollTo(0,0)
}
function present(status='ready',msg='',score=0,best=false){
 mode=status;resetInput();const g=selected,id=g.id,won=status==='won',lost=status==='lost',paused=status==='paused',ended=won||lost,r=records[id]||{};
 room.className='';$('#pause').hidden=$('#play').hidden=true;$('#modal').hidden=false;
 let head=won?'クリア！':lost?'ゲームオーバー':paused?'一時停止':g.title;
 let top=ended?g.title:paused?g.title:g.genre;
 let options=!paused&&g.options?'<div class="choice">'+g.options.map(([n],i)=>'<button data-v="'+i+'">'+(r.wins?.includes(i)?'★ ':'')+n+'</button>').join('')+'</div><div id="option"></div>':'';
 $('#modal').innerHTML='<div class="cabinet"><div class="boxart"></div><div class="copy"><span class="genre">'+top+'</span><h2>'+head+'</h2><p>'+(msg||g.story)+'</p><div class="how">'+(ended?('スコア '+score.toLocaleString('ja-JP')+'　'+(best?'自己ベスト！':'ベスト '+(r.best||0).toLocaleString('ja-JP'))):(g.how+(g.controls?'<span class="keyboardHelp">\nPCは矢印キーかWASDで移動。'+g.controls.slice(1).map((n,i)=>'ZXCV'[i]+' '+n).join('、')+'。</span>':'')))+'</div>'+options+'<button class="primary playbtn" id="start">'+(paused?'つづける':ended?'もう一度遊ぶ':'ゲームスタート')+'</button>'+(paused?'<button class="secondary" id="retry">最初からやり直す</button>':ended?'<button id="manual" class="secondary">遊び方を見る</button>':r.plays?'<span class="small">ベスト '+r.best+'　'+r.plays+'回プレイ</span>':'')+'</div></div>';
 room.dataset.id=id;
 if(id==='sangoku'&&!paused){
  document.querySelectorAll('[data-v]').forEach((b,i)=>{let a=document.createElement('span');a.className='face';a.style.backgroundPosition=i*25+'% 0%';b.prepend(a)});
  let old=document.createElement('a');old.href='#conquest';old.className='small';old.textContent='旧版「群雄三国志」で国取りを遊ぶ';$('.copy').append(old)
 }
 if(options){
  function choose(i){variant=i;document.querySelectorAll('[data-v]').forEach(b=>{b.classList.toggle('on',Number(b.dataset.v)===i);b.setAttribute('aria-pressed',Number(b.dataset.v)===i)});setText('#option',g.options[i][1])}
  document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{tone();choose(+b.dataset.v)});choose(variant)
 }
 $('#start').onclick=paused?resume:launch;
 if(paused)$('#retry').onclick=()=>present();
 if(ended)$('#manual').onclick=()=>present();
 window.scrollTo(0,0)
}
function resume(){mode='play';room.className=selected.id==='gem'?'tall':selected.controls?'active':'board';$('#play').hidden=$('#pause').hidden=false;$('#modal').hidden=true;prev=performance.now();wake();game?.resume?.()}
function pause(){if(mode==='play'){game?.cancel?.();if(mode==='play')present('paused')}else if(mode==='paused')resume()}
$('#pause').onclick=pause;
// Each standalone game also has a link to the collection in the first folder.
const entry=document.documentElement.dataset.game;
const entryName=location.protocol==='file:'?'index.html':'';
function gameLink(g){return g.id===entry?'#'+g.id:'../masatotaniguchi-'+(4+g.i)+'/'+entryName}
$('.leave').href=entry==='sangoku'?'#arcade':'../masatotaniguchi-4/'+entryName+'#arcade';
function route(){
 game=null;resetInput();fx=[];if($('#medals').open)$('#medals').close();variant=0;
 selected=entry==='sangoku'&&location.hash==='#conquest'?classic:entry==='sangoku'&&location.hash==='#arcade'?null:catalog.find(g=>g.id===entry);
 room.hidden=!selected;$('#home').hidden=!!selected;
 document.title=(selected?selected.title+' | ':'')+'十番街アーケード';
 if(selected){setText('#title',selected.title);room.style.cssText=cover(selected);present();return}
 mode='home';
 $('.progress').innerHTML=trophy+'クリア <strong>'+catalog.filter(g=>records[g.id]?.cleared).length+'/10</strong>';
 $('#shelf').innerHTML=catalog.map(g=>'<a class="cart" style="'+cover(g)+'" href="'+gameLink(g)+'"><span class="art"></span><span class="label"><span class="genre">'+g.genre+'</span><b>'+g.title+'</b></span>'+(records[g.id]?.cleared?'<span class="won" aria-label="クリア済み">'+trophy+'</span>':'')+'</a>').join('');
 skyline();window.scrollTo(0,0)
}
let pointerId=null;
function pointer(e,phase){
 if(mode!=='play'||!game?.pointer)return;
 if(phase==='start'){if(pointerId!==null)return;screenEl.setPointerCapture(pointerId=e.pointerId)}
 if(pointerId!==e.pointerId)return;
 e.preventDefault();let r=screenEl.getBoundingClientRect();
 game.pointer((e.clientX-r.left)/r.width*screenEl.width,(e.clientY-r.top)/r.height*screenEl.height,phase);
 if(phase==='end')pointerId=null
}
screenEl.onpointerdown=e=>pointer(e,'start');screenEl.onpointermove=e=>pointer(e,'move');screenEl.onpointerup=screenEl.onpointercancel=e=>pointer(e,'end');screenEl.onlostpointercapture=e=>{if(pointerId===e.pointerId)pointerId=null};screenEl.oncontextmenu=e=>e.preventDefault();
addEventListener('keydown',e=>{
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)pause();return}
 if(mode==='home'&&!$('#medals').open&&e.code.startsWith('Arrow')){
  let arr=[...document.querySelectorAll('.cart')],i=arr.indexOf(document.activeElement),n=getComputedStyle($('#shelf')).gridTemplateColumns.split(' ').length;
  let next=i<0?0:clamp(i+({ArrowDown:n,ArrowUp:-n,ArrowLeft:-1,ArrowRight:1})[e.code],0,9);e.preventDefault();arr[next].focus();return
 }
 if(mode!=='play'||!game)return;
 let k=keymap[e.code];if(k&&(selected.controls||game.key)){e.preventDefault();if(!e.repeat){pressed[k]=true;game.key?.(k)}keys[k]=true}
});
addEventListener('keyup',e=>keys[keymap[e.code]]=false);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()});addEventListener('blur',()=>{if(mode==='play'&&(selected.controls||selected.id==='gem'))pause();resetInput()});
addEventListener('hashchange',route);addEventListener('resize',()=>{if(mode==='home')skyline()});
$('.progress').onclick=()=>{
 const count=catalog.filter(g=>records[g.id]?.cleared).length;
 let list=$('#awardsList');
 list.innerHTML='<div class="prize">'+trophy+(count===10?'全10本クリア！　十番街の達人':count+' / 10 本クリア')+'</div>'+catalog.map(g=>{
  let r=records[g.id]||{},parts=g.options?g.options.map(([n],i)=>(r.wins?.includes(i)?'★':'☆')+n).join('　'):'';
  return '<a href="'+gameLink(g)+'" style="'+cover(g)+'"><span class="medal '+(r.cleared?'earned':'')+'">'+trophy+'</span><span>'+g.title+(parts?'<small>'+parts+'</small>':'')+'</span><span class="grow"></span><small>'+(r.plays?'最高 '+r.best+' 点':'未プレイ')+'</small></a>'
 }).join('');
 $('#medals').showModal()
};
addEventListener('pageshow',e=>{
 if(!e.persisted)return;
 try{records=JSON.parse(localStorage.getItem(saveKey))||records}catch{}
 sound=records.sound===true;audioUI();
 if(mode==='home'||mode==='ready')route()
});
audioUI();logo();route();requestAnimationFrame(frame);
