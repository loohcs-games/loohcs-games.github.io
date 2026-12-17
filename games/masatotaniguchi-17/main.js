
'use strict';
const $=s=>document.querySelector(s),app=$('#app'),modal=$('#modal'),C=globalThis.CARDS,D=Duel;
const themes=[
 {name:'経済学',brief:'生産と革新',tag:'経済学',color:'#ff926c',hero:3,faces:[17,3,33],line:'シュンペーターの新結合でスマートフォンを生み出す。'},
 {name:'哲学',brief:'対話と止揚',tag:'哲学',color:'#75caff',hero:7,faces:[4,7,21],line:'テーゼとアンチテーゼを、ヘーゲルの弁証法で統合する。'},
 {name:'政治学',brief:'集中と分立',tag:'政治学',color:'#8de8a3',hero:10,faces:[11,10,26],line:'ホッブズに権力を集めるか、三権を分けて守るか。'},
 {name:'社会学',brief:'制度と再生産',tag:'社会学',color:'#d1a4ff',hero:15,faces:[14,15,28],line:'学校をフーコーとブルデュー、それぞれの視点で使う。'},
 {name:'マイデッキ',brief:'自由編成',tag:'混成',color:'#f3cf83',hero:5,faces:[0,3,15],line:'分野をまたいで自分だけの組み合わせを作る。'}
];
const tips={'速攻':'出したターンにすぐ攻撃できる。','守護':'相手は守護を持つ人物から攻撃する。','防壁':'最初のダメージを1回防ぐ。'};
const lessons=[
 {goal:'創造的破壊',who:3,ids:[17,18,3],what:'携帯電話とインターネットを置き、シュンペーターを召喚しよう。',result:'別々だった2枚の資料が「スマートフォン」1枚に変わりました。古い携帯電話が場から姿を消し、アプリを売る新しい市場が開きます。盤面に戻って「アプリストア」をシュンペーターに使うと、追加攻撃ができます。'},
 {goal:'止揚',who:7,ids:[20,21,7],what:'テーゼとアンチテーゼを置き、ヘーゲルを召喚しよう。',result:'ジンテーゼには両方の働きが残ります。次に出す人物は、味方の体力を増やす効果と相手の攻撃を弱める効果を同時に発動します。'},
 {goal:'三権分立',who:10,ids:[41,10],what:'「三権分立」で二つの権力を置き、モンテスキューを召喚しよう。',result:'行政・立法・司法が独立した3枚として並びました。互いを監視できる限り、敵の一撃で失うライフは最大2です。'},
 {goal:'文化的再生産',who:15,ids:[28,29,15],what:'学校と文化資本を置き、ブルデューを召喚しよう。',result:'家庭の文化が学校で評価され、有利さが次の世代に伝わります。盤面に戻って「ゴフマン」を出すと、学校の効果に加えて攻撃と体力が2ずつ上乗せされます。'}
];
const sources=d=>d.refs.map(r=>`<a target="_blank" rel="noopener noreferrer" href="https://www.figma.com/design/ccCOOfCY7w6i250TAwfYe1/Loohcs-Textbookリスト?node-id=${r.node}">${icon('book')}${r.subject}編 CC${nform(r.num)}「${r.chapter}」</a>`).join('');
const activeLesson=()=>g?.exercise!=null?lessons[g.exercise]:null;
const lessonDone=()=>activeLesson()&&g.links.some(ev=>ev.id===activeLesson().who);
function lessonNext(){
 const lesson=activeLesson();if(!lesson||lessonDone())return -1;
 const p=me();
 if(g.exercise===2&&D.three(p))return p.units.some(v=>v.id===10)?-1:10;
 return lesson.ids.find(id=>id===41?!p.grave.some(c=>c.id===41):id<16?!p.units.some(c=>c.id===id):!D.on(p,id))??-1;
}
function lessonStart(){
 if(choice>=4)return;
 closeModal();serial++;busy=false;select=null;swaps=[];lastPlay='';
 page='fight';viewer=0;stage='normal';g=D.practice(choice);header();
 g.players[0].theme=choice;g.players[1].theme=(choice+1)%4;g.players[1].name='練習相手';
 paint();beep('turn')
}
function lessonSummary(){
 const l=activeLesson(),d=C[l.who];
 openModal(`${title(l.goal+' 成立',d.name+'　/　コンボ練習')}<div class="lessonCards">${l.ids.map(id=>`<div>${thumb(id)}<b>${C[id].name}</b></div>`).join('<i>＋</i>')}</div>
 <p class="effect">${l.result}</p><div class="sourcebox"><strong>ガイドブックで読む</strong>${sources(d)}</div>
 <div class="playrow">${btn('close','盤面を見る','outline')}${btn('home','デッキ選択へ','gold')}</div>`,'lessonbox')
}
function readDesk(n){
 const c=[...me().desk,...them().desk].find(x=>x.uid===n);
 if(!c)return;
 if(!c.form)return detail(c.id);
 const d=C[c.form===1?3:7];
 const msg=c.form===1?'携帯電話とインターネットが新結合。「アプリストア」を使うと味方の攻撃回数が1回増える。':'テーゼとアンチテーゼが統合。次に出す味方の体力を1増やし、最も強い敵の攻撃を1下げる。';
 openModal(`${title(D.label(c),'資料　/　'+d.term)}<div class="formed">${thumb(c.form===1?33:37)}<p>${msg}</p></div><div class="sourcebox">${sources(d)}</div>`);
}
const icons={
 person:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2ZM9 13l3 4 3-4"/>',
 spell:'<path d="m11 3 2.3 7L20 12.5 13.3 15 11 22l-2.4-7L2 12.5 8.6 10ZM19 2v5m-2.5-2.5h5"/>',
 snare:'<path d="m2 4 10 17L22 4ZM7 10q5-5 10 0-5 5-10 0Z"/><circle cx="12" cy="10" r="1.3" fill="currentColor"/>',
 swords:'<path d="m3 3 4 1 13 13-3 3L4 7 3 3Zm18 0-4 1-4 4 3 3 4-4 1-4ZM8 13l-5 5 3 3 5-5m3 2 5-5M5 13l6 6"/>',
 deck:'<path d="M3 7 12 2l9 5-9 5L3 7Zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
 book:'<path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2Zm0 0v15"/>',
 audio:'<path d="M3 9h4l5-5v16l-5-5H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3Zm13 1 5 5m-5 0 5-5"/>',
 back:'<path d="m13 5-7 7 7 7M6 12h15"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
 settings:'<path d="M3 7h10m5 0h3M3 17h3m5 0h10"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
 check:'<path d="m4 12 5 5L20 6"/>',next:'<path d="m9 5 7 7-7 7"/>',
 atk:'<path fill="currentColor" stroke="none" d="m2 20 4-5-2-3 2-1 2 1L18 2h4v4L12 16l1 2-1 2-3-2-5 4Z"/>',
 hp:'<path fill="currentColor" stroke="none" d="M12 22 2 12C-3 3 7-1 12 6 17-1 27 3 22 12Z"/>',
 mana:'<path d="M12 2 21 12 12 22 3 12Z M12 2 8 12l4 10 4-10Zm-9 10h18"/>',
 log:'<path d="M4 5h16M4 12h16M4 19h16"/>',
 grave:'<path d="M3 21h18M6 20V9a6 6 0 0 1 12 0v11M10 10h4m-2-2v6"/>',
 edit:'<path d="M3 21 5 15 17 3 21 7 9 19Zm12-16 4 4"/>'
};
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
const read=(k,defaultValue)=>{try{return JSON.parse(localStorage.getItem('logos2-'+k))??defaultValue}catch{return defaultValue}};
function write(k,v){try{localStorage.setItem('logos2-'+k,JSON.stringify(v));return true}catch{return false}}
let custom=read('deck',null),choice=read('choice',0),opponent=-1,level=1,local=false,first=0,sound=read('sound',true);
let page='lobby',g=null,viewer=0,select=null,busy=false,serial=0,swaps=[];
let edit=[],filter=-1,kind='すべて',grade='all',audio,notifier;
if(!D.valid(custom))custom=null;
if(!Number.isInteger(choice)||!themes[choice]||(choice===4&&!custom))choice=0;
const listFor=i=>i===4?custom:D.preset(i);
const color=i=>`--tone:${themes[i].color};--h:${[9,211,145,277,42][i]}`;
// Subject selects the deck. Card frames and timing are shared across all subjects.
const kinds={
 '人物':{icon:'person',text:'召喚して攻撃する'},
 '資料':{icon:'book',text:'場に置いて組み合わせる'},
 '魔法':{icon:'spell',text:'その場で使い切る'},
 '罠':{icon:'snare',text:'伏せて相手の行動を待つ'}
};
const grades={N:'ノーマル',R:'レア',SR:'スーパーレア',UR:'ウルトラレア'};
const stars=r=>'★'.repeat(Object.keys(grades).indexOf(r)+1);
const gradeTag=r=>`<span class="grade" data-rank="${r}" title="${grades[r]}"><b>${r}</b><i aria-hidden="true">${stars(r)}</i></span>`;
const kindTag=k=>`<span class="kindTag" data-kind="${k}">${icon(kinds[k].icon)}${k}</span>`;
const svgArt=id=>`background-image:url(art/${id<16?'faces':id<32?'cases':'actions'}.webp);background-position:${(id%4)*100/3}% ${Math.floor(id%16/4)*100/3}%`;
const thumb=(id,extra='')=>`<span class="thumb ${extra}" style="${svgArt(id)}"></span>`;
const btn=(a,txt,cl='',n='',disabled=false)=>`<button class="${cl}" ${a==='rules'?'aria-label="遊び方"':a==='log'?'aria-label="対戦履歴"':''} data-a="${a}"  data-n="${n}" ${disabled?'disabled':''}>${txt}</button>`;
const round=(a,ic,label)=>`<button class="round" aria-label="${label}" title="${label}" data-a="${a}">${icon(ic)}</button>`;
const title=(txt,sub='')=>`<div class="dialogtitle"><div><small>${sub}</small><h2>${txt}</h2></div>${round('close','close','閉じる')}</div>`;
const magic=n=>`<i class="sigil ${n}"></i>`;
const nform=n=>String(n).padStart(2,'0');
function toast(txt){
 clearTimeout(notifier);const n=$('#notice');n.textContent=txt;n.className='on';
 notifier=setTimeout(()=>n.className='',2100);
}
function beep(name='click'){
 if(!sound)return;
 try{
   audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});
   let freqs=({click:[630],charge:[470,790,940],play:[246,369,493],summon:[196,293,392,587],attack:[196,86,48],trap:[650,510,240],turn:[392,523],win:[392,493,587,784,987],lose:[330,277,220,138]})[name]||[440];
   freqs.forEach((f,i)=>{
     const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+i*(name==='win'?.12:.056),len=name==='click'?.075:.28;
     o.type=name==='attack'?'triangle':'sine';o.frequency.value=f;v.gain.setValueAtTime(.0001,t);
     v.gain.exponentialRampToValueAtTime(.076,t+.009);v.gain.exponentialRampToValueAtTime(.0001,t+len);
     o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+len+.01);
   });
 }catch{}
}
function openModal(html,cls=''){
 modal.className=cls;modal.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function closeModal(){modal.close();modal.innerHTML=''}
const frame=`<svg class="orn" viewBox="0 0 200 290" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
<path d="M7 25 25 7H82L100 3l18 4h57l18 18v238l-18 20h-59l-16 4-16-4H25L7 263Z"/>
<path d="M4 60Q11 10 65 4M196 60Q189 10 135 4M4 230Q11 280 65 286M196 230Q189 280 135 286M8 193 20 180H75L100 177 125 180H180L192 193M8 221 20 213H180L192 221"/>
<path d="M194 8l-22 4 11 5 6 12ZM9 285l20-7-12-4-6-14ZM191 285l-20-7 12-4 6-14ZM100 173l-12 6 12 5 12-5ZM100 289l-12-6 12-4 12 4Z" fill="currentColor"/></svg>`;
function card(id,extra='',a='look',n=id,unit=null){
 const d=C[id],isUnit=id<16,power=unit?.atk??d.atk,health=unit?.hp??d.hp;
 const statsTag=d.refs[0].subject+'　CC'+nform(d.refs[0].num);
 const stats=isUnit?`<span class="value power">${icon('atk')}${power}</span><span class="value life">${icon('hp')}${health}</span>`:'';
 const status=unit?`${D.has(unit,'守護')?'<b>守護</b>':''}${unit.shield?'<b>防壁</b>':''}${unit.left>1?'<b>×2</b>':''}`:'';
 return `<button class="tcg ${extra} ${isUnit?'beast':'magic'}" data-kind="${d.type}" data-rank="${d.rarity}" data-a="${a}" data-n="${n}" aria-label="${d.name}　${d.cost}マナ　${d.type}　${grades[d.rarity]}${isUnit?'　攻撃'+power+' 体力'+health:''}">
 <span class="plate"><span class="painting" style="${svgArt(id)}"></span><span class="glaze"></span>${frame}
 ${gradeTag(d.rarity)}<span class="gem">${d.cost}</span>
 <span class="chapter">${statsTag}</span><span class="type">${icon(kinds[d.type].icon)}${d.type}</span><span class="cname" style="--len:${d.name.length}">${d.name}</span>
 <span class="keyterm">${d.term}</span><span class="crule">${d.skills.length?'<strong>'+d.skills.join('・')+'</strong> ':''}${d.rule}</span>
 ${stats}<span class="badges">${status}</span></span></button>`;
}
const cardback=()=>`<i class="backcard"><img src="art/logo.svg" alt=""></i>`;
function header(){
 const match=page==='fight',building=page==='editor';
 $('header').innerHTML=`<div class="top"><div class="identity"><img src="art/logo.svg" alt=""><div>Loohcs<span>LIBERAL ARTS</span></div><i></i>${match||building?'<b>'+(match?'LOGOS DUEL':'デッキ編成')+'</b>':'<a href="../../" aria-label="ゲーム一覧にもどる">'+icon('back')+'ゲーム一覧</a>'}</div>
 <nav>${match?btn('log',icon('log')+'<span>履歴</span>'):!building?btn('editor',icon('deck')+'デッキ編成'):''}
 ${btn('rules',icon('book')+'<span>遊び方</span>','rules')}${round('sound',sound?'audio':'mute',sound?'効果音をオフ':'効果音をオン')}${match?round('quit','close','対戦をやめる'):building?round('leave','close','戻る'):''}</nav></div>`;
 document.body.className=page;
}
function setCustom(){
 if(!custom)return;
 let ids=[...new Set(custom)].sort((a,b)=>(C[b].hp?C[b].cost+8:C[b].cost)-(C[a].hp?C[a].cost+8:C[a].cost));
 themes[4].hero=ids[0];themes[4].faces=[ids[1],ids[0],ids[2]];
}
const opts=(withCustom=true)=>themes.slice(0,custom&&withCustom?5:4).map((t,i)=>[i,t.name]);
function lobby(){
 serial++;g=null;select=null;busy=false;page='lobby';setCustom();header();
 const t=themes[choice];
 const deckBtn=(v,i)=>`<button data-a="choose" data-n="${i}" style="${color(i)}" class="starter ${i===choice?'chosen':''}" aria-pressed="${i===choice}">
 ${thumb(v.hero)}<span><small>${v.brief}</small><b>${v.name}</b></span>${i===choice?icon('check'):''}</button>`;
 app.innerHTML=`<div class="lobbyinner" style="${color(choice)}"><section class="intro">
 <div class="show">${magic('hero-ring')}<div class="halo"></div>${t.faces.map((id,i)=>card(id,'fan fan'+i)).join('')}</div>
 <div class="titleblock"><div class="kicker"><i></i> リベラルアーツガイドブック <i></i></div><h1>LOGOS<span>DUEL</span></h1><div class="kana">ロゴスデュエル</div></div>
 <div class="launch">
 <div class="matchline">${btn('settings',icon('settings')+(local?'ふたりで対戦':'CPU対戦')+'<i></i>'+(opponent<0?'ランダム':themes[opponent].name))}</div>
 ${btn('begin',icon('swords')+'デュエル開始','gold start')}</div>
 </section>
 <section class="courtyard"><div class="decktitle"><strong>デッキを選択</strong><span class="deckline">${t.line}</span></div>
 <div class="decklist">${themes.slice(0,custom?5:4).map(deckBtn).join('')}</div>
 <div class="menufoot">${choice<4?btn('trial',icon('book')+'「'+lessons[choice].goal+'」を試す','trialbtn'):'<span>自由編成</span>'}<i></i>${btn('deckview',icon('deck')+'デッキを見る')}</div></section></div>`;
}
function selectBox(id,items,sel,label=''){return `<select id="${id}" ${label?'aria-label="'+label+'"':''}>${items.map(([v,name])=>`<option value="${v}" ${v===sel?'selected':''}>${name}</option>`).join('')}</select>`}
function settings(){
 openModal(`${title('対戦設定','DUEL SETTINGS')}
 <div class="fields"><label>対戦モード${selectBox('mode',[[0,'CPU対戦'],[1,'ふたりで対戦（端末を交代）']],+local)}</label>
 <label>相手のデッキ${selectBox('enemy',[[-1,'ランダム'],...opts()],opponent)}</label>
 <label id="difficulty" ${local?'hidden':''}>CPUの強さ${selectBox('level',[[0,'練習'],[1,'本気']],level)}</label>
 <label>先攻${selectBox('first',[[0,'自分側'],[1,'相手側'],[-1,'ランダム']],first)}</label></div>
 ${btn('storeSettings','決定','gold wide')}`);
}
function deckview(){
 const ids=listFor(choice);
 openModal(`${title(themes[choice].name,'DECK LIST　/　24 CARDS')}<p class="muted">${themes[choice].line}</p>
 <div class="catalog">${[...new Set(ids)].map(id=>`<div>${card(id)}<b>×${ids.filter(j=>j===id).length}</b></div>`).join('')}</div>${btn('editor','このデッキを編集','outline wide')}`,'big');
}
function rules(){
 openModal(`${title('デュエルの遊び方','HOW TO PLAY')}
 <div class="guide">
 <div class="objective">相手のライフを <b>20</b> から <b>0</b> にすれば勝利。</div>
 <div class="kindGuide">${Object.entries(kinds).map(([k,t])=>`<div>${kindTag(k)}<span>${t.text}</span></div>`).join('')}</div>
 <details class="rankGuide"><summary>星とレア度の見方</summary>
 ${Object.entries(grades).map(([r,name])=>`<div>${gradeTag(r)}<b>${name}</b><span>${C.filter(d=>d.rarity===r).length}種</span></div>`).join('')}
 <p>各分野のコンボの主役がURです。レア度はゲーム内の演出で、攻撃力や引く確率は変わりません。全48種を最初から編成できます。</p></details>
 <h3>1　マナを増やす</h3><p>手札を選び「マナにする」を押すと、1ターンに1回、最大マナと残りマナが1増えます。上限は8。マナにしたカードは手札に戻りません。</p>
 <h3>2　人物と資料を組み合わせる</h3><p>左上が必要マナ。場には人物を3人、資料を3枚、罠を2枚置けます。人物だけが攻撃できます。資料は右側に残り、4枚目を置くときに入れ替える1枚を選びます。</p>
 <p>人物と資料はどちらから出しても、条件が揃えば組み合わせが発動します。「登場時」と書かれた効果は、カードを場に出したときだけ働きます。魔法は使い切りです。罠は条件を満たしたとき、古い方から1枚だけ自動で発動します。</p>
 <h3>3　光る味方で攻撃</h3><p>人物は原則、次の自分のターンから攻撃できます。味方を選び、相手の人物かライフをタップ。守護がいる間は守護から攻撃します。</p>
 <p>${icon('atk')} 攻撃力の分だけ互いにダメージを与え、${icon('hp')} 体力が0になると墓地へ。ダメージは次のターンにも残ります。直接攻撃では反撃を受けません。</p>
 <h3>4　ターンを終える</h3><p>自分のターンの始めにマナが全回復し、2枚引きます。最初だけ先攻は0枚、後攻は1枚。山札から引けなくなっても負けです。</p>
 <details><summary>能力と発動順</summary>${Object.entries(tips).map(([k,v])=>`<p><b>${k}</b>　${v}</p>`).join('')}<p>人物の登場時能力と資料の効果の後に、相手の罠が発動します。三権が揃うと、受ける直接攻撃は1回につき最大2です。マイデッキは人物を1枚以上含む24枚、同名は2枚までです。</p></details>
 <details><summary>カードと教材について</summary><p>Loohcs『リベラルアーツガイドブック』から人物・事例・概念を選びました。攻撃力や効果、組み合わせはゲーム用の解釈です。人物像と事例の挿絵はこのゲームのために生成したものです。各カードの出典リンクから教材の該当章を開けます。閲覧にはFigmaのアクセス権が必要な場合があります。</p></details></div>
 ${btn('close','閉じる','outline wide')}`,'guidebox');
}


let foe=1,stage='normal',pickFor=0,lastPlay='';
const me=()=>g.players[viewer],them=()=>g.players[1-viewer];
const legal=()=>D.options(g);
const canAct=()=>g&&g.win===null&&g.turn===viewer&&!busy&&stage==='normal';
function start(){
 closeModal();serial++;busy=false;select=null;swaps=[];lastPlay='';
 page='fight';viewer=0;stage='deal';header();
 foe=opponent<0?Math.floor(Math.random()*4):opponent;
 g=D.create(listFor(choice),listFor(foe),Math.random,first<0?Math.floor(Math.random()*2):first);
 g.players.forEach((p,i)=>{p.theme=i?foe:choice;if(local)p.name='プレイヤー'+(i+1)});
 g.log[0].msg=g.players[g.start].name+'が先攻';
 pickFor=0;if(local)curtain(0,'deal');else mulligan();
}
function curtain(target,next){
 closeModal();viewer=target;stage='privacy';select=null;busy=false;pickFor=next;
 app.innerHTML=`<section class="curtain">${magic('hero-ring')}<img src="art/logo.svg" alt=""><small>PLAYER　0${viewer+1}</small><h2>${me().name}に交代</h2>
 <p>${next==='deal'?'最初の手札を確認します。':'相手に手札を見せずに端末を渡してください。'}</p>
 ${btn('reveal','手札を表示する','gold')}</section>`;
}
function mulligan(){
 stage='deal';
 const p=me(),q=them();
 app.innerHTML=`<section class="deal">${magic('hero-ring')}
 <div class="pair"><div>${thumb(themes[p.theme].hero)}<span><small>${p.name}　${viewer===g.start?'先攻':'後攻'}</small><b>${themes[p.theme].name}</b></span></div><em>VS</em>
 <div><span><small>${q.name}　${viewer!==g.start?'先攻':'後攻'}</small><b>${themes[q.theme].name}</b></span>${thumb(themes[q.theme].hero)}</div></div>
 <h2>最初の手札</h2><p>交換したいカードを選んでください。交換は一度だけです。</p>
 <div class="spread">${p.hand.map(c=>`<div class="${swaps.includes(c.uid)?'replace':''}">${card(c.id,'','swap',c.uid)}
 ${swaps.includes(c.uid)?'<i>交換</i>':''}${btn('look','詳細','viewlink',c.id)}</div>`).join('')}</div>
 ${btn('deal',swaps.length?swaps.length+'枚交換して決定':'この手札で始める','gold')}<small class="tip">左上は必要なマナ。手札を1枚マナにすると、初手で2マナまで使えます。</small></section>`;
}
function accept(){
 D.swap(g,swaps,Math.random,viewer);swaps=[];
 if(local&&viewer===0)return curtain(1,'deal');
 if(local&&g.turn!==viewer)return curtain(g.turn,'normal');
 stage='normal';paint();beep('turn');maybeCPU();
}
function leader(p,enemy){
 const d=themes[p.theme],valid=enemy&&select?.ids.includes(-1);
 return `<div class="leader ${enemy?'other':'mine'}" style="${color(p.theme)}">
 <button data-a="face" data-n="${p.i}" data-hero="${p.i}" class="avatar ${valid?'target':''}" aria-label="${p.name}　ライフ${p.hp}${valid?'　直接攻撃対象':''}">${thumb(d.hero)}
 <span class="bar"><b>${p.name}</b><span><i style="width:${p.hp*5}%"></i></span></span>
 <strong>${icon('hp')}${p.hp}</strong></button>
 <div class="resources"><div class="points">${icon('mana')}<b>${p.mana}</b> / ${p.cap}</div><div class="diamonds">${Array.from({length:p.cap},(_,i)=>`<i class="${i<p.mana?'full':''}"></i>`).join('')}</div></div>
 ${enemy?`<div class="hiddenCards">${p.hand.slice(0,9).map(cardback).join('')}<b>×${p.hand.length}</b></div>`:`<button data-a="pool" class="chargeTip ${p.charged||p.cap>=8?'used':''}">${p.cap>=8?'マナ上限':p.charged?'チャージ済':'＋ マナにする'}</button>`}
 <div class="counts" aria-label="山札と墓地"><span title="山札">${icon('deck')}${p.deck.length}</span>${btn('grave',icon('grave')+p.grave.length,'grave',p.i)}</div></div>`;
}
function field(p,enemy){
 const trap=n=>{const t=p.traps[n];if(!t)return '<div class="trap-slot empty">罠</div>';
 return `<button data-a="${enemy?'unknown':'look'}" data-n="${enemy?-1:t.id}" class="trap-slot filled" aria-label="${enemy?'相手の伏せ札':C[t.id].name}">${enemy?cardback():thumb(t.id)}${!enemy?'<em>罠</em>':''}</button>`};
 const body=n=>{
   const c=p.units[n];if(!c)return `<div class="slot"><img src="art/logo.svg" alt=""></div>`;
   const ready=canAct()&&!enemy&&c.left&&c.atk>0,chosen=select?.uid===c.uid,valid=select?.ids.includes(c.uid);
   return `<div class="spot ${c.shield?'ward':''}">${card(c.id,'onfield '+(chosen?'selected':valid?'target':ready&&!select?'ready':!enemy&&!ready?'rest':'')+(D.has(c,'守護')?' blocker':''),'unit',c.uid,c)}
   ${ready&&!select?'<i class="canAttack">'+icon('atk')+'</i>':''}${!enemy&&c.newborn?'<em class="sleep">待機</em>':''}
   ${ready&&!select?btn('inspect','i','inspect',c.uid):''}</div>`;
 };
 const desk=[0,1,2].map(i=>{
   const c=p.desk[i];if(!c)return '<span class="blank">資料</span>';
   const valid=select?.ids.includes(c.uid);
   return btn('desk',thumb(c.form===1?33:c.form===2?37:c.id)+'<b>'+D.label(c)+'</b>','paper '+(c.form?'fusion ':'')+(valid?'target':''),c.uid)
 }).join('');
 return `<div class="field ${enemy?'enemy':'own'}">${trap(0)}${[0,1,2].map(body).join('')}<div class="desk">${desk}</div>${trap(1)}</div>`;
}
function prompt(){
 if(select)return select.text;
 if(activeLesson()){
   if(lessonDone()){
     if(g.exercise===0&&me().mana>=2&&me().hand.some(c=>c.id===33))return 'アプリストアで追加攻撃';
     if(g.exercise===3&&me().inherit&&me().mana>=2)return 'ゴフマンを出して引き継ごう';
     return activeLesson().goal+' 成立！'
   }
   const next=lessonNext(),can=me().hand.some(c=>c.id===next&&c.uid&&legal().some(a=>a.kind==='play'&&a.uid===c.uid));
   if(!can)return 'やり直して順番を確認';
   return '練習　「'+C[next].name+'」を'+(next<16?'召喚':next<32?'設置':'発動');
 }
 if(g.turn!==viewer)return lastPlay||'相手のターン';
 if(busy)return lastPlay||'あなたのターン';
 const p=me(),opts=legal();
 if(!p.charged&&p.cap<8&&p.hand.length&&!opts.some(a=>a.kind==='play'&&a.uid))return '手札を選んでマナを増やそう';
 if(opts.some(a=>a.kind==='attack'))return '光る味方を選んで攻撃';
 if(opts.some(a=>a.kind==='play'))return '手札からカードを使おう';
 return 'ターンを終了しよう';
}
function paint(){
 if(!g||stage!=='normal')return;
 const p=me(),q=them(),before=$('.hand')?.scrollLeft||0;
 const next=lessonNext();
 const playable=new Set(canAct()?legal().filter(a=>a.kind==='play').map(a=>a.uid):[]);
 app.innerHTML=`<div class="arena"><div class="tabletop">${magic('battle-ring')}
 ${leader(q,true)}${field(q,true)}
 <div class="axis"><span class="turn">TURN <b>${nform(g.round)}</b></span><strong>${prompt()}</strong>
 ${select?btn('cancel','やめる','outline passbtn'):activeLesson()?btn(lessonDone()?'home':'trial',lessonDone()?'練習終了':'やり直す','passbtn'):btn('pass',g.turn!==viewer?'相手のターン':'ターン終了','passbtn',0,!canAct())}</div>
 ${field(p,false)}${leader(p,false)}</div>
 <div class="handTray"><div class="hand" style="--cnt:${Math.max(1,p.hand.length)}">${p.hand.map(c=>card(c.id,'inhand '+(playable.has(c.uid)&&(!activeLesson()||lessonDone()||next===c.id)?'usable ':'')+(next===c.id?'hintcard ':'')+(select?.uid===c.uid?'selected':''),'hand',c.uid)).join('')||'<small>手札がありません</small>'}</div></div>
 </div>`;
 $('.hand').scrollLeft=before;
 if(activeLesson()&&$('.hintcard'))$('.hintcard').scrollIntoView({block:'nearest',inline:'nearest'});
}
function detail(id,obj=null,where='look'){
 const d=C[id],p=g&&me(),q=g&&them();
 const atHand=where==='hand'&&canAct(),ok=atHand&&!D.reason(p,q,obj);
 const isBoard=where==='unit';
 const cast=id<16?'召喚する':id<32?'資料を置く':d.type==='魔法'?'魔法を発動':'罠を伏せる';
 const canCharge=atHand&&!p.charged&&p.cap<8;
 let acts='';
 if(atHand)acts=`<div class="playrow">${btn('charge',icon('mana')+(p.cap>=8?'マナ上限':p.charged?'チャージ済':'マナにする'),'outline',obj.uid,!canCharge)}
 ${btn('play',cast+'　'+d.cost+icon('mana'),'gold',obj.uid,!ok)}</div>
 <p class="hint">${!ok?D.reason(p,q,obj)+'。':''}${canCharge?'マナにするとこのカードを手放し、最大マナと残りマナが1増えます。':''}</p>`;
 if(isBoard){
   const own=p.units.includes(obj);
   const skill=own&&canAct()&&obj.left&&obj.atk>0;
   acts=skill?btn('strike',icon('atk')+'攻撃する','gold wide',obj.uid):`<p class="hint">${own?(obj.newborn?'召喚したばかりです。次の自分のターンから攻撃できます。':obj.atk===0?'攻撃力が0です。':obj.left?'次の自分のターンを待ちます。':'このターンの攻撃を終えました。'):'相手の人物です。'}${obj.shield?' 防壁あり。':''}</p>`;
 }
 if(where==='editor')acts=`<div class="playrow">${btn('take','1枚抜く','outline',id,!edit.includes(id))}${btn('add','1枚入れる','gold',id,edit.length>=24||edit.filter(j=>j===id).length>=2)}</div>`;
 const short=d.skills.filter(k=>!d.rule.startsWith(tips[k]?.slice(0,5))).map(k=>`<p class="skill"><b>${k}</b>${tips[k]}</p>`).join('');
 openModal(`<div class="detail" data-kind="${d.type}">${round('close','close','閉じる')}
 ${card(id,'large','noop',id,isBoard?obj:null)}
 <section><div class="cardmeta">${kindTag(d.type)}${gradeTag(d.rarity)}<small>${d.refs[0].subject}編　CC${nform(d.refs[0].num)}</small></div><h2>${d.name}</h2>
 <div class="numbers">${icon('mana')}${d.cost} マナ ${id<16?`${icon('atk')}${isBoard?obj.atk:d.atk} 攻撃 ${icon('hp')}${isBoard?obj.hp:d.hp} 体力`:''}</div>
 <p class="effect"><b>${d.term}</b>${d.rule}</p>${short}${acts}
 <div class="sourcebox"><strong>ガイドブックの要点</strong><p>${d.note}</p>${sources(d)}</div>
 <div class="related"><span>関連札</span>${d.rel.map(x=>btn('related',C[x].name,'',x)).join('')}</div></section></div>`,'detailsheet');
}
function target(uid,action){
 if(!canAct())return;const candidates=legal().filter(o=>o.kind===action&&o.uid===uid);
 if(!candidates.length)return;
 closeModal();
 if(candidates[0].t==null)return run(candidates[0]);
 const c=[...me().hand,...me().units].find(x=>x.uid===uid);
 const text=action==='attack'?(them().units.some(u=>D.has(u,'守護'))?'守護を持つ敵を選ぶ':'敵か相手ライフを選ぶ'):
 c.id<32?'入れ替える資料を選ぶ':c.id===33?'強化する味方を選ぶ':'相手の人物を選ぶ';
 select={uid,action,ids:candidates.map(o=>o.t),text};paint();
}
function aim(n){
 if(!select||!canAct())return;
 if(!select.ids.includes(n)){if(n===select.uid){select=null;paint()}else toast(select.text);return}
 run({kind:select.action,uid:select.uid,t:n});
}
function getBox(el){
 if(!el)return;let r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};
}
function unitEl(uid){return document.querySelector('[data-a="unit"][data-n="'+uid+'"]')}
function drawFX(o,from,to){
 const over=$('#motion');over.innerHTML='';
 const aimed=o.kind==='attack';
 if(aimed&&from&&to){
   const a=document.createElement('div'),dx=to.x-from.x,dy=to.y-from.y;
   a.className='streak';a.style.cssText='left:'+from.x+'px;top:'+from.y+'px;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)';over.appendChild(a);
 }
 for(const e of g.events){

   if(['hit','heal','block'].includes(e.kind)){
     const spot=e.uid?unitEl(e.uid):$('[data-hero="'+e.i+'"]');
     let r=getBox(spot)||(e.uid===o.uid?from:to);
     if(!r)continue;
     let f=document.createElement('b');f.className='float '+e.kind;f.textContent=e.kind==='block'?'防壁':(e.kind==='hit'?'−':'+')+e.n;
     f.style.cssText='top:'+r.y+'px;left:'+r.x+'px';over.appendChild(f);
   }
 }
 const tr=g.events.find(e=>e.kind==='trap'),spell=g.events.find(e=>e.kind==='spell');
 const joint=g.events.find(e=>e.kind==='link');
 if(joint){
   over.insertAdjacentHTML('beforeend',`<div class="announced combo" data-kind="${C[joint.id].type}"><div><small>${C[joint.id].name}　／　${joint.title}</small><b>${joint.text}</b></div></div>`);
 }else if(tr||spell){
   const id=(tr||spell).id;
   over.insertAdjacentHTML('beforeend',`<div class="announced" data-kind="${C[id].type}">${thumb(id)}<div><small>${icon(kinds[C[id].type].icon)} ${tr?'罠発動':'魔法発動'}　${C[id].rarity}</small><b>${C[id].name}</b></div></div>`);
 }
 beep(tr?'trap':aimed?'attack':o.kind==='pass'?'turn':o.kind==='charge'?'charge':g.events.some(e=>e.kind==='summon')?'summon':'play');
}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?Math.min(ms,350):ms));
async function run(o){
 if(busy||!g||stage!=='normal'||g.win!==null)return;
 let token=serial;busy=true;select=null;closeModal();
 const opp=g.turn!==viewer,p=g.players[g.turn],q=g.players[1-g.turn],c=[...p.hand,...p.units].find(x=>x.uid===o.uid);
 const source=unitEl(o.uid),from=getBox(source),to=getBox(o.t===-1?$('[data-hero="'+q.i+'"]'):unitEl(o.t));
 if(!D.act(g,o)){busy=false;paint();return}
 if(o.kind==='pass')lastPlay='';
 else lastPlay=o.kind==='charge'?'マナをチャージ':o.kind==='attack'?C[c.id].name+'の攻撃':C[c.id].type==='罠'?'罠を伏せた':C[c.id].name;
 if(local&&o.kind==='pass'&&g.win===null){beep('turn');return curtain(g.turn,'normal')}
 paint();drawFX(o,from,to);
 const joint=g.events.some(e=>e.kind==='link'),big=g.events.some(e=>e.kind==='trap'||e.kind==='spell');
 await wait(joint?1400:big?1000:opp?535:o.kind==='attack'?295:185);
 if(token!==serial)return;
 busy=false;
 if(g.win!==null){finish();return}
 paint();
 if(activeLesson()&&lessonDone()&&!g.presented){g.presented=true;lessonSummary();return}
 maybeCPU();
}
async function maybeCPU(){
 if(!g||g.win!==null||local||g.turn===viewer||busy)return;
 const token=serial;
 await wait(455);if(token!==serial)return;
 while(modal.open){await wait(200);if(token!==serial)return}
 if(g&&g.turn!==viewer&&!busy)run(D.decide(g,level));
}
function linkList(){
 if(!g.links.length)return '';
 return '<div class="recap"><b>発動した組み合わせ</b>'+[...new Set(g.links.map(e=>e.id))].map(id=>btn('related',C[id].name+'　'+g.links.find(e=>e.id===id).title,'',id)).join('')+'</div>'
}
function record(){
 openModal(`${title('対戦履歴','DUEL LOG')}${linkList()}<div class="records">${[...g.log].reverse().map(l=>`<div><small>${nform(l.round)}　${g.players[l.p].name}</small><b>${l.msg}</b></div>`).join('')}</div>`,'history');
}
function zone(p,k){
 const isGrave=k==='grave',list=p[k];
 openModal(`${title(p.name+'の'+(isGrave?'墓地':'マナゾーン'),list.length+' CARDS')}<div class="catalog">${list.map(c=>`<div>${card(c.id)}</div>`).join('')}</div><p class="muted">${!list.length?'カードはありません。':''}${isGrave?'':'手札からマナにしたカードです。最大マナは能力でも増えます。'}</p>`,'big');
}
function finish(){
 const won=g.win===0,winner=g.players[g.win];stage='end';closeModal();
 beep(won||local?'win':'lose');
 app.innerHTML=`<section class="curtain end ${won||local?'won':''}">${magic('hero-ring')}${thumb(themes[winner.theme].hero)}
 <small>TURN ${nform(g.round)}　/　DUEL END</small><h2>${local?winner.name+'の勝利':won?'VICTORY':'DEFEAT'}</h2>
 <h3>${g.players[0].name}　${g.players[0].hp}　–　${g.players[1].hp}　${g.players[1].name}</h3>
 <p>${g.reason}</p>${linkList()}${btn('begin',icon('swords')+'もう一度対戦','gold')}${btn('home','デッキ選択に戻る','outline')}</section>`;
}


function build(reset=false){
 if(reset){closeModal();page='editor';edit=[...listFor(choice)];filter=-1;kind='すべて';grade='all';header()}
 let count=id=>edit.filter(i=>i===id).length;
 const ids=[...new Set(edit)].sort((a,b)=>C[a].cost-C[b].cost||a-b);
 const pool=C.filter(d=>(filter<0||d.color===filter)&&(kind==='すべて'||d.type===kind)&&(grade==='all'||grade===d.rarity)).sort((a,b)=>a.cost-b.cost||a.id-b.id);
 const keep=$('.library')?.scrollTop||0,deckTop=$('.deckside')?.scrollTop||0;
 app.innerHTML=`<section class="builder">
 <div class="tools"><div class="filters">${['全て','経済','哲学','政治','社会'].map((t,i)=>btn('filter',t,filter===i-1?'active':'',i-1)).join('')}
 </div>
 <div class="sorters">${selectBox('category',[['すべて','全種類'],...Object.keys(kinds).map(v=>[v,v])],kind,'カードの種類')}
 ${selectBox('rarity',[['all','全レア度'],...Object.keys(grades).map(v=>[v,v+'　'+stars(v)])],grade,'レア度')}
 <small aria-live="polite">${pool.length}種</small></div>
 <div class="fill"><span>人物1枚以上・同名2枚まで</span>${selectBox('base',[[-1,'デッキを読込'],...opts(),[5,'すべて外す']],-1,'デッキを読込')}</div></div>
 <div class="library">${pool.map(d=>`<div class="librarycard">${card(d.id,'','edetail')}
 <div>${btn('take','−','',d.id,!count(d.id))}<b>${count(d.id)} / 2</b>${btn('add','＋','',d.id,edit.length>=24||count(d.id)===2)}</div></div>`).join('')||'<div class="noCards"><p>この条件に合うカードはありません。</p>'+btn('clearFilters','絞り込みを解除','outline')+'</div>'}</div>
 <aside class="contents"><h3>マイデッキ <b>${edit.length} / 24</b></h3>
 <div class="deckside">${ids.map(id=>`<div data-kind="${C[id].type}">${thumb(id)}<b>${C[id].name}</b><span class="rankMini" data-rank="${C[id].rarity}">${C[id].rarity}</span><small>×${count(id)}</small>${btn('take','−','',id)}</div>`).join('')||'<p>カードを追加してください</p>'}</div>
 <div class="buildgo">${btn('fill','自動補充','outline','',edit.length===24)}${btn('save','保存して選択','gold','',!D.valid(edit))}</div></aside></section>`;
 $('.library').scrollTop=keep;$('.deckside').scrollTop=deckTop;
}
function shuffleIn(){
 const add=C.filter(d=>filter<0||d.color===filter).flatMap(d=>[d.id,d.id]);
 const remain=C.map(d=>d.id);if(edit.length<24&&!edit.some(id=>id<16))edit.push(add[0]);
 for(const id of [...add.sort(()=>Math.random()-.5),...remain]){
   if(edit.length===24)break;
   if(edit.filter(i=>i===id).length<2)edit.push(id);
 }
 build();
}
function askQuit(editor=false){
 if(stage==='end'&&!editor){lobby();return}
 openModal(`${title(editor?'編成を終了しますか？':'対戦を終了しますか？')}<p class="muted">${editor?'未保存の変更は失われます。':'現在の対戦は保存されません。'}</p><div class="playrow">${btn('close','続ける','outline')}${btn('home','終了する','gold')}</div>`);
}
function unit(uid){return [...me().units,...them().units].find(c=>c.uid===uid)}
function click(a,n){
 if(!['play','deal','begin','strike','charge','unit','face','pass'].includes(a))beep();
 switch(a){
 case 'sound': sound=!sound;write('sound',sound);if(sound)beep();header();return;
 case 'rules':return rules();
 case 'close':return closeModal();
 case 'home':closeModal();return lobby();
 case 'choose':choice=n;write('choice',choice);return lobby();
 case 'settings':return settings();
 case 'storeSettings':local=+$('#mode').value===1;opponent=+$('#enemy').value;level=+$('#level').value;first=+$('#first').value;closeModal();return lobby();
 case 'deckview':return deckview();
 case 'trial':return lessonStart();
 case 'desk':if(select)return aim(n);return readDesk(n);
 case 'related':return detail(n);

 case 'editor':return build(true);
 case 'leave':return JSON.stringify(edit)===JSON.stringify(listFor(choice))?lobby():askQuit(true);
 case 'take':if(edit.includes(n))edit.splice(edit.indexOf(n),1);closeModal();return build();
 case 'add':if(edit.length<24&&edit.filter(i=>i===n).length<2)edit.push(n);closeModal();return build();
 case 'filter':filter=n;build();$('.library').scrollTop=0;return;
 case 'clearFilters':filter=-1;kind='すべて';grade='all';build();$('.library').scrollTop=0;return;
 case 'fill':return shuffleIn();
 case 'save':if(!D.valid(edit))return;custom=[...edit];choice=4;write('choice',4);toast(write('deck',custom)?'マイデッキを保存しました':'この画面を閉じるまで使用できます');return lobby();
 case 'edetail':return detail(n,null,'editor');
 case 'look':return detail(n);
 case 'begin':return start();
 case 'quit':return activeLesson()?lobby():askQuit();
 case 'swap':swaps=swaps.includes(n)?swaps.filter(u=>u!==n):[...swaps,n];return mulligan();
 case 'deal':return accept();
 case 'reveal':stage=pickFor;return stage==='deal'?mulligan():paint();
 case 'log':if(g)return record();return;
 case 'grave':return zone(g.players[n],'grave');
 case 'pool':
   if(!canAct()||me().charged||me().cap===8)return zone(me(),'pool');
   if(!me().hand.length)return toast('手札がありません');
   openModal(`${title('マナにする手札を選択','MANA CHARGE')}<p class="muted">1枚を使い切り、最大マナと残りマナを1増やします。</p><div class="catalog">${me().hand.map(c=>`<div>${card(c.id,'','hand',c.uid)}</div>`).join('')}</div>`,'big');return;
 case 'hand':{
   const c=me().hand.find(v=>v.uid===n);if(!c)return;
   if(select){select=null;paint()}
   return detail(c.id,c,'hand')
 }
 case 'play':return target(n,'play');
 case 'strike':return target(n,'attack');
 case 'charge':if(canAct())return run({kind:'charge',uid:n});return;
 case 'face':
   if(select&&n!==viewer)return aim(-1);
   return toast(select?select.text:(n===viewer?'自分':'相手')+'のライフ　'+g.players[n].hp+' / 20');
 case 'unit':case 'inspect':{
   if(select&&a!=='inspect')return aim(n);
   const u=unit(n);if(!u)return;
   if(a==='unit'&&canAct()&&me().units.includes(u)&&u.left&&u.atk>0){beep();return target(n,'attack')}
   return detail(u.id,u,'unit')
 }
 case 'unknown':return toast('相手の伏せ札です。条件を満たすと発動します。');
 case 'cancel':select=null;paint();return;
 case 'pass':if(canAct())return run({kind:'pass'});return;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');
 if(!b||b.disabled||b.dataset.a==='noop')return;
 if(busy&&g?.turn===viewer&&!['sound','rules','quit','close','home','log'].includes(b.dataset.a))return;
 click(b.dataset.a,Number(b.dataset.n));
});
document.addEventListener('change',e=>{
 if(e.target.id==='mode')$('#difficulty').hidden=e.target.value==='1';
 if(e.target.id==='category'){kind=e.target.value;build();$('.library').scrollTop=0}
 if(e.target.id==='rarity'){grade=e.target.value;build();$('.library').scrollTop=0}
 if(e.target.id==='base'&&e.target.value!='-1'){edit=+e.target.value===5?[]:[...listFor(+e.target.value)];build()}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!modal.open&&select){select=null;paint()}
});
modal.addEventListener('click',e=>{
 if(e.target===modal){let b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeModal()}
});
$('#stars').innerHTML=Array.from({length:140},(_,i)=>`<i style="left:${(i*31.32)%100}%;top:${(i*i*7.762)%100}%;opacity:${.13+(i%8)*.075};width:${i%9?1:2}px;animation-delay:-${i%7}s"></i>`).join('');
lobby();
