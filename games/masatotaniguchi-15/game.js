'use strict';
(()=>{
const $=x=>document.querySelector(x),$$=x=>Array.from(document.querySelectorAll(x)),P=People,S=Sim,T=Theatres;
const root=$('#battle'),lobby=$('#lobby'),modal=$('#pop'),pretty=n=>n.toLocaleString('ja-JP'),deep=o=>JSON.parse(JSON.stringify(o));
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('osaka1615.4.'+k))??f}catch{return f}};
let saveOK=true;
function write(k,v){try{localStorage.setItem('osaka1615.4.'+k,JSON.stringify(v))}catch{saveOK=false}}
const glyphs={
 sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 quiet:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6l-6 6',
 menu:'M3 6h18M3 12h18M3 18h18',
 close:'M5 5l14 14M19 5 5 19',plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
 archive:'M5 4h14v16H5ZM7 2v4M7 18v4M17 2v4M17 18v4m-7-10h4m-4-4h4m-4 8h4',
 flag:'M5 22V3m0 2q4-3 8-1t8-1v11q-3 3-8 1t-8 1',
 replay:'M6 6a9 9 0 1 1-2 10M5 2v6h6M12 7v6l3 1',
 helmet:'M3 4q3 6 9 6t9-6M5 13q0-5 7-7 7 2 7 7l3 5-7-1-3 4-3-4-7 1 3-5ZM4 14h16',
 record:'M4 4h16v16H4zM9 4v16m3-12h5m-5 4h5m-5 4h3',
 fan:'M12 20 2 8Q12-2 22 8L12 20ZM6 13q6-5 12 0M12 20V4M12 20 7 5m5 15 5-15',
 plan:'M3 4h4v4H3zM10 6h11M3 11h4v4H3zM10 13h11M3 20h18',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6',
 shield:'M4 4l8-2 8 2v8q-1 6-8 10-7-4-8-10zM12 2v20',
 rest:'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9ZM17 10h2a3 3 0 0 1 0 6h-2M8 6q2-1 0-4m5 4q2-1 0-4',
 sprint:'m6 18 6-14 6 14-6-4zM9 21l3-2 3 2',
 history:'M5 21h14V5H5Zm3-19v5m8-5v5M8 11h8M8 15h8',
 network:'M3 17h5v5H3zM16 3h5v5h-5zM3 3h5v5H3zM8 5h8M5 8v9m3 2h10m0-11v11',
 full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',
 home:'M2 11 12 3l10 8M5 9v12h14V9m-9 12v-7h4v7'
};
const icon=k=>`<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`;
const mon=c=>`<svg class="mon" aria-hidden="true" viewBox="0 0 100 100"><use href="#${c?'aoi':'kiri'}"/></svg>`;
function face(i){if(i===24)return '<span class="face loyal" aria-hidden="true"></span>';let x=i;return `<span class="face ${x>15?'aux':''}" aria-hidden="true" style="background-position:${(x%4)*100/3}% ${x<16?Math.floor(x/4)*100/3:Math.floor((x-16)/4)*100}%"></span>`}
const btn=(act,label,cls='',extra='')=>`<button type="button" data-a="${act}" class="${cls}" ${extra}>${label}</button>`;
const ib=(act,k,label,cl='')=>btn(act,icon(k),'icon '+cl,`aria-label="${label}" title="${label}"`);
const act=(a,n,k,cl='')=>btn(a,icon(k)+n,cl);
const opName={idle:'待機',march:'進軍',rush:'強襲',guard:'固守',rest:'休養'};
const faces=(ids)=>ids.map(i=>face(i)).join('');
let st=null,prev=null,cache=read('save',null),prefs=read('prefs',{audio:false,speed:1}),record=read('record',{}),sel=0,dest=null,formation=null,mode='',armed=false,forecast=false,zoom=false,busy=false,timer,opts={},popName='',scrolled=false,checkpoint=null,seq=0;
const unit=()=>S.get(st,sel),field=()=>S.map(st),mine=()=>S.live(st,st.side);
const audioBtn=()=>ib('audio',prefs.audio?'sound':'quiet',prefs.audio?'音を消す':'音を出す','audio');
let ac=null,music=0,tick=0;
function tone(freq,duration=.12,gain=.04,delay=0,to=0,shape='sine'){
 if(!ac||!prefs.audio||document.hidden)return;
 const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
 o.frequency.value=freq;o.type=shape;o.connect(g);g.connect(ac.destination);
 if(to)o.frequency.exponentialRampToValueAtTime(to,t+duration);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.start(t);o.stop(t+duration+.02)
}
function drum(d=0){tone(134,.75,.23,d,43);tone(267,.17,.06,d,50,'triangle');tone(1880,.055,.016,d,230)}
function sfx(kind='click'){
 if(!prefs.audio)return;
 try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{return}
 if(!music)music=setInterval(()=>{
  if(document.hidden||!prefs.audio)return;
  let n=[220,293.66,329.63,0,440,392,293.66,0,196,220,293.66,392,329.63,293.66,220,0][tick%16];
  if(n){tone(n,1.6,.023,0,n*.995,'triangle');tone(n*2,.9,.012,.04)}
  if(tick%4===0)tone(110,3.2,.04,0,109);
  if(st&&!st.end&&tick%2===0)tone(87,.6,.08,0,39);tick++
 },770);
 if(kind==='drum'){drum();drum(.25);drum(.4)}
 else if(kind==='win')[220,293.66,440,587.33].forEach((n,i)=>tone(n,1.7,.09,i*.21));
 else if(kind==='set'){tone(440,.3);tone(658,.35,.04,.1)}
 else tone(680,.075,.03,0,310,'triangle')
}
function tell(msg){clearTimeout(timer);$('#toast').textContent=msg;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,2400)}
function close(){modal.close();popName=''}
function pop(id,title,html,cls='',forced=false){
 popName=id;modal.className=cls;modal.dataset.forced=forced?'1':'';
 modal.innerHTML=`<div class="popwrap"><header class="pophead"><h2 id="popheading"><i></i>${title}</h2>${forced?'':ib('close','close','閉じる')}</header><div class="popbody">${html}</div></div>`;
 if(!modal.open)modal.showModal();$('.popbody').scrollTop=0;
}
function save(){
 cache={st,prev,checkpoint};write('save',cache)
}
function title(){
 close();seq++;busy=false;st=null;root.hidden=true;lobby.hidden=false;document.body.classList.remove('playing');
 $('.titletools').innerHTML='<a href="index.html" style="background:#091016ed;padding:10px">立体合戦へ</a>'+audioBtn()+(document.fullscreenEnabled?ib('full','full','全画面の切替'):'');
 const saved=cache?.st;
 $('#mainmenu').innerHTML=(saved?btn('resume',icon('replay')+'続きから<small>'+T[saved.stage].sub+'・'+(saved.end?'戦果':'第'+saved.turn+'手')+'</small>','obi prime'):'')+
 btn('new',icon('fan')+'軍記を始める','obi '+(saved?'':'prime'))+
 btn('single',icon('flag')+'合戦を選ぶ','obi');
 $('#links').innerHTML=act('guide','遊び方','book')+act('gallery','武将録','helmet')+act('history','史実と記録','archive');
 $('.hub').hidden=!location.pathname.includes('/games/');
 if(!$('.sparks').childElementCount)for(let i=0;i<32;i++){
  let x=document.createElement('i');x.style.cssText=`left:${Math.random()*100}%;bottom:${Math.random()*45}%;animation-delay:-${Math.random()*10}s;animation-duration:${5+Math.random()*7}s`;$('.sparks').append(x)
 }
}
function pick(campaign,keep=false){
 if(!keep)opts={campaign,stage:campaign?0:2,side:0,difficulty:1};
 const {stage,side,difficulty}=opts,t=T[stage];
 const choices=(field,list,sel,cls='')=>`<div class="switch ${cls}">${list.map((x,i)=>btn('choose:'+field+':'+i,x,i===sel?'on':'','aria-pressed="'+(i===sel)+'"')).join('')}</div>`;
 pop('pick',campaign?'軍記を始める':'合戦を選ぶ',`
 <div class="pick">
 ${campaign?`<div class="chapterpath">${T.map((z,i)=>`<span style="--back:url(map${i}.webp)"><small>${z.date}　${z.sub}</small><b>${z.title.replace('の戦い','')}</b></span>`).join('')}</div>
 <p>五月六日の二つの戦場を指揮し、七日の決戦へ。前二戦を落としても、最後に勝てば天下の行方が変わる。</p>`:choices('stage',T.map((z,i)=>`<span style="--back:url(map${i}.webp)"><small>${z.date}　全${z.limit}手</small>${z.title.replace('の戦い','')}</span>`),stage,'stagepick')+'<p>'+t.story+'</p>'}
 <h3>陣営</h3>
 ${choices('side',[0,1].map((c)=>`<span class="faction camp${c}">${face(c?8:0)}<b>${mon(c)}${House[c]}方</b></span>`),side,'sidepick')}
 <p>${t.advice[side]}</p>
 <h3>難易度</h3>
 ${choices('difficulty',Level,difficulty)}
 <p class="fine">${['采配が一つ増加。敵の詳細が常に見え、伝令が即達する。','朝霧と補給切れで伝令が遅れる。待ったは一戦に一度。','敵の采配と兵数が増え、要地の奪い合いが激しくなる。待ったなし。'][difficulty]}</p>
 ${cache?'<p class="warn">出陣すると、前の中断記録を上書きします。</p>':''}
 ${btn('start',mon(side)+(campaign?'道明寺へ出陣':t.title.replace('の戦い','')+'へ出陣'),'gold fullbtn')}
 </div>`,'setup')
}
function entry(s,fromSave=false){
 st=s;close();root.hidden=false;lobby.hidden=true;document.body.classList.add('playing');
 resetTarget();zoom=forecast=false;sel=mine()[0]?.id;armed=!!st.plans[sel]?.skill;$('#scrollmap').scrollTo(0,0);scrolled=true;
 if(!fromSave){prev=null;checkpoint=deep(st);save()}
 render();
 if(st.end)results();
 else if(st.turn===field().event&&!st.decided)council();
 else if(!fromSave){
  sfx('drum');
  if(st.campaign&&st.stage>0||!read('trained',false))brief();
 }
}
function brief(){
 const t=field(),s=st;
 let more='';
 if(s.campaign&&s.stage===2){
  const survivors=s.units.filter(u=>[1,3,4,13,14].includes(u.id));
  more=`<h3>前日の戦いから</h3><p>${s.past.map(b=>House[b.winner]+'方が'+T[b.stage].sub+'で勝利').join('、')}。勝ち側は一勝につき戦功2と士気5を得た。${survivors.length?survivors.map(u=>P[u.id].name).join('・')+'が後詰として参戦する。':'後詰に回せる予備隊はなかった。'}</p>`
 }
 pop('brief',t.title,`<div class="scene" style="--back:url(map${s.stage}.webp)"><b>慶長二十年　${t.date}</b></div>
 <p>${t.story}</p>${more}
 <h3>${House[s.side]}方の軍議</h3><p>${t.advice[s.side]}</p>
 <p class="note">金の要地は一つにつき毎手、戦功が1点。敵本陣を二手続けて確保すれば、その場で勝利。</p>
 <p class="fine">部隊を選び、地図上の行き先をタップして「進軍」。最後に「手を進める」で両軍が一斉に動きます。</p>${btn('begin','采配を執る','gold fullbtn')}`)
}
function council(){
 const o=field().choices[st.side],i=st.stage===0?[0,10]:st.stage===1?[3,14]:[5,8];
 pop('council','軍議　'+field().date+' '+S.when(st),`<div class="question">${face(i[st.side])}<div><h3>${o[0]}</h3><p>${o[1]}</p></div></div>${o.slice(2).map(([a,b,e,id],j)=>{
 let u=S.get(st,id);
 if(e==='men'&&u?.out)b='該当の部隊が壊滅。最も兵の少ない部隊に800を送り、疲労を20軽減。';
 if(e==='sortie'&&u?.out)b='家康隊または残存部隊を1,600増員。全軍の士気が10上がる。本陣の守備補正を失う。';
 return btn('event:'+j,'<b>'+a+'</b><span>'+b+'</span>','option')
 }).join('')}`,'council',true)
}
function guide(){
 pop('guide','合戦指南',`<div class="guide"><h3>まず一手、動かしてみる</h3>
 <ol><li>下の部隊列か地図上の自軍を選びます。自軍の色は豊臣が朱、徳川が藍です。</li><li>行きたい地点を選び「進軍」を押します。隣の味方と合流するときは先に「進軍」を押してから味方を選びます。</li><li>残りの采配でほかの部隊にも命令。最後に「手を進める」を押すと、両軍が同時に動きます。</li></ol>
 <h3>二つの勝ち筋</h3>
 <p>金の菱印が付いた要地を通過すると自領になります。離れても奪われるまで毎手1点。敵部隊を壊滅させると3点。刻限の戦功が高い側が勝ち、同点は豊臣方の守り勝ちです。</p>
 <p>敵本陣の支配が二手続けば即勝利。敵の全部隊を退けても勝利します。両本陣が同時に陥落したときは戦功で決着します。</p>
 <h3>命令と伝令</h3>
 <dl><dt>進軍</dt><dd>一手に一地点ずつ。遠くを選ぶと交戦か到着まで自動で進みます。経路を変えるなら途中の地点を指定。</dd>
 <dt>強襲</dt><dd>隣接地一つに限り戦力が32%上昇。疲労が重く兵の損失も32%増加。</dd>
 <dt>固守</dt><dd>その場で戦力が25%上昇。損失は15%軽減。交戦しなければ疲労が12回復。</dd>
 <dt>休養</dt><dd>交戦しなければ疲労を35、士気を21回復。負傷兵も最大250人、寺町と本陣は500人復帰。交戦時は戦力が43%低下。</dd>
 <dt>陣形</dt><dd>魚鱗は進攻、方円は守備、鶴翼は連携を得意とします。陣形を選んで軍令を出すと、その陣形が次の手にも残ります。</dd>
 <dt>固有策</dt><dd>一将一戦一度。軍令と同時に発動。命令を撤回すると未使用に戻ります。</dd></dl>
 <p>一部隊につき采配一つ。確定前なら変更も撤回もできます。指示のない部隊は待機し、進軍中・伝令中の部隊は前の命令を引き継ぎます。伝令中の新たな指示は前の指示を上書きします。</p>
 <h3>戦場の読み方</h3>
 <p>同じ地点へ複数方向から入ると戦力が24%上昇。隣で待機・固守する味方も一隊につき10%支援します（最大20%）。一地点の三隊以上は混雑で13%低下。進軍先の優劣は、敵がその場に留まると仮定した目安です。戦力は毎回最大9%揺れます。</p>
 <p>「補給」で、本陣と自領だけでつながる道を表示。孤立すると戦力が19%低下、士気が毎手9減り、休養できません。孤立中、または霧の中で本陣から二地点以上離れると、新しい命令は一手遅れます。次の手は再指示せず待てば届きます。</p>
 <p>敵の兵数は味方から二地点先まで（朝霧は一地点）。敗れた部隊は後退。退路がなくなるか、士気が尽きるか、残兵が定員の二割を切ると壊滅します。</p>
 <h3>軍記の引き継ぎ</h3>
 <p>初日二戦は同時刻の別戦線。決戦の同じ武将には損失と疲労の一部が残り、壊滅した隊は戻りません。後藤・木村・長宗我部・井伊・藤堂高虎は半数以上の兵を残せば援軍になります。前日の勝利ごとに戦功2・士気5が加わります。</p>
 <p class="fine">進行はこの端末のブラウザに自動保存。地図の拡大中は指でスクロールできます。PCでは空白キーで手を進め、左右キーで部隊を切り替えられます。</p></div>${btn('close','指南を閉じる','ghost fullbtn')}`)
}
function gallery(id=0){
 const a=P[id];
 pop('gallery','武将録　全'+P.length+'将',`<div class="character camp${a.side}">${face(id)}<div><small>${House[a.side]}方　統率 ${a.rate}</small><h3>${a.name}</h3><p>${a.bio}</p></div></div><div class="note"><b>${a.skill}</b>　${Arts[a.art]}</div>
 ${House.map((n,i)=>'<h3>'+n+'方</h3><div class="faces">'+P.filter(v=>v.side===i).map(v=>btn('gallery:'+v.id,face(v.id)+'<span>'+v.short+'</span>',v.id===id?'on':'')).join('')+'</div>').join('')}`,'gallery')
}
function history(){
 pop('history','史実と記録',`<h3>戦績</h3><table><thead><tr><th>戦場</th><th>豊臣方 勝／戦</th><th>徳川方 勝／戦</th></tr></thead><tbody>${['道明寺','八尾・若江','天王寺・岡山','軍記通算'].map((x,i)=>'<tr><td>'+x+'</td>'+House.map((_,c)=>{let r=record[i+'-'+c]||[0,0];return '<td>'+r.join(' ／ ')+'</td>'}).join('')+'</tr>').join('')}</tbody></table>
 <h3>慶長二十年の大坂</h3><p>冬の陣の講和で濠が埋められた大坂城。翌年五月、豊臣方は城外で徳川勢を迎えた。軍の行く手には、古墳群や川のほか、人々の暮らす村や寺町があった。</p>
 ${T.map(t=>'<h3>'+t.date+'　'+t.title+'</h3><p>'+t.history+'</p>').join('')}
 <div class="note">日付は旧暦。主要な人物・地名・戦線を史実に取り、道と陣所を簡略化しました。数値、時刻、霧の影響、会話、軍議、戦果の引き継ぎと分岐はゲーム用の創作です。兵数は参戦した全兵力ではなく、指揮下の一部を表します。地図・肖像は創作画です。</div>
 <h3>参照した資料</h3>
 <div class="references">${[
 ['藤井寺市観光協会「大坂夏の陣・道明寺合戦」','https://www.fujiidera-kanko.info/volunteer/modelkosu14.html'],
 ['藤井寺市観光協会「小松山の戦い」','https://www.fujiidera-kanko.info/volunteer/modelkosu15.html'],
 ['八尾市「大坂夏の陣と木村重成の墓」','https://www.city.yao.osaka.jp/bunka_sports_event/bunka_geijutsu_reikishi/1011330/1011406/1011409/1011415/1011419.html'],
 ['福井市立郷土歴史博物館「大坂夏の陣図屏風に見る徳川方・豊臣方諸将の布陣と戦い」','https://www.history.museum.city.fukui.fukui.jp/tenji/kaisetsusheets/98.pdf#page=2'],
 ['大阪市「大阪夏の陣越前兵首取状」','https://www.city.osaka.lg.jp/kyoiku/cmsfiles/contents/0000674/674603/8.pdf']
 ].map(([x,l])=>`<a href="${l}" target="_blank" rel="noopener noreferrer">${x}</a>`).join('')}</div>`)
}

function resetTarget(){dest=null;armed=false;mode='';formation=null}
function formNow(){return formation??st.plans[sel]?.form??unit()?.form??0}
function troops(f,n=3000){
 const group=[[[0,0,5],[2,6,5],[0,12,5],[2,18,5]],[[18,0,1],[13,6,2],[9,12,3],[5,18,4],[0,24,5]],[[0,0,5],[0,6,5],[0,12,5],[0,18,5],[0,24,5]],[[0,0,1],[36,0,1],[4,6,1],[32,6,1],[8,12,3],[13,18,2],[17,24,1]]][f];
 let str='',k=0;
 for(const [x,y,count] of group)for(let j=0;j<count;j++){
  if(n<2000&&j%2===1&&count>=3||f===2&&j>0&&j<count-1&&y!==0&&y!==24)continue;
  const a=x+j*9,b=y+(k++%3)*.4;
  str+='<g transform="translate('+a+' '+b+')"><ellipse cy="2.5" rx="3.8" ry="1.6" fill="#30251988"/><path d="M-3 2l1-6h4l1 6Z" fill="var(--tone)" stroke="#2b1d11" stroke-width=".8"/><path d="M-3-4L0-7 3-4Z" fill="#29282a" stroke="#ffe8ae" stroke-width=".55"/>'+(k%5===1?'<path d="M2 0v-14" stroke="#30261a"/><path d="M2-14l6 1v8l-6-1Z" fill="var(--tone)" stroke="#f5d797" stroke-width=".6"/>':'')+'</g>'
 }
 return '<svg class="troops" viewBox="-4 -15 51 44" aria-hidden="true">'+str+'</svg>'
}
function forms(){
 const u=unit();
 pop('forms',P[u.id].name+'　陣形',`<p class="fine">${st.plans[sel]?'選んだ陣形で、予約済みの軍令を更新します。':'次に出す軍令と同時に陣形が変わり、以後も維持します。'} 陣形の変更に追加の采配はかかりません。</p>${Forms.map(([label,tag,desc],i)=>btn('form:'+i,troops(i)+'<span><b>'+label+'　'+tag+'</b><small>'+desc+'</small></span>','formpick camp'+u.c+(i===formNow()?' on':''))).join('')}`)
}

function selected(id,center=false){
 sel=id;resetTarget();armed=!!st.plans[sel]?.skill;scrolled=true;render();
 if(zoom&&center)centerPoint(unit().p)
}
function centerPoint(p){
 let a=$('#scrollmap'),b=$('#board'),[l,x,y]=field().nodes[p];
 a.scrollTo({left:b.clientWidth*x/100-a.clientWidth/2,top:b.clientHeight*y/100-a.clientHeight/2,behavior:'smooth'})
}
function message(u){let a=st.plans[u.id]||u.wait||u.cmd;if(!a)return '待機';
 return (a.skill?'策・':'')+(st.plans[u.id]?S.delay(st,u)&&!(a.skill&&P[u.id].art==='haste')?'遅延・':'':u.wait?'伝令中・':'続行・')+opName[a.type]+(a.to===u.p?'':'　'+field().nodes[a.to][0])
}
function header(){
 const s=st,t=field();
 $('#head').innerHTML=`<div class="headTitle">${ib('brief','flag','勝利条件と戦場の情報')}<div><small>${t.date}　${S.when(s)}　${S.fog(s)?'朝霧':s.stage===2?'晴天':'薄曇り'}</small><b>${t.title}</b></div></div>
 <button class="score" data-a="status" aria-label="両軍の戦況と勝利条件">${[0,1].map(c=>`<span class="camp${c} ${s.side===c?'us':''}">${mon(c)}<span>${House[c]}方<small>${s.side===c?'自軍':'敵軍'}</small></span><b>${s.score[c]}</b></span>`).join(`<span class="turn">戦功<small>第${s.turn}手 / ${t.limit}手</small></span>`)}</button>
 <div class="tools">${audioBtn()}${ib('guide','help','合戦指南')}${ib('menu','menu','軍議メニュー')}</div>`;
}
const dot=(x,y)=>`left:${x}%;top:${y}%`,pt=p=>dot(...field().nodes[p].slice(1,3));
const roadCoord=p=>{let [,x,y]=field().nodes[p];return x*10+','+y*7};
function draw(){
 const t=field(),s=st,u=unit(),sup=S.supply(s,s.side),board=$('#board');
 const aimed=dest!==null,order=mode==='march'||mode==='rush',loss=liveLost(s);
 board.className=(zoom?'zoom ':'')+(S.fog(s)?'mist ':'')+(forecast?'supply ':'')+'map'+s.stage;
 board.style.setProperty('--field',`url('map${s.stage}.webp')`);
 const lines=t.edges.map(([a,b])=>{
  const linked=sup.includes(a)&&sup.includes(b),own=s.own[a]===s.own[b]?s.own[a]:-1;
  let cl=forecast?(linked?'linked':'faint'):own===-1?'':('way'+own);
  return `<path class="road ${cl}" d="M${roadCoord(a)}L${roadCoord(b)}"/>`
 }).join('');
 let paths='';
 for(const v of mine()){
  let directed=aimed&&u===v,cmd=directed?{to:dest}:s.plans[v.id]||v.wait||v.cmd;
  if(!cmd||cmd.to===v.p)continue;
  let points=[v.p,...S.path(s,v,cmd.to)].map(roadCoord).join(' ');
  paths+=`<polyline points="${points}" class="marchline ${directed?'preview':''}"/>`;
 }
 $('#roads').innerHTML=`<svg preserveAspectRatio="none" width="100%" height="100%" viewBox="0 0 1000 700"><g class="shadowline">${lines}</g><g class="fineLine">${lines}</g>${paths}</svg>`;
 $('#spots').innerHTML=t.nodes.map(([loc,x,y,terrain],i)=>{
  const a=S.here(s,i),camp=s.own[i],home=t.base.includes(i),key=t.key.includes(i),on=u?.p===i,target=dest===i,vis=S.sight(s,i);
  const who=on?u:a[0],own=camp===s.side,n=a.reduce((n,v)=>n+v.n,0);
  const choice=u&&t.adj[u.p].includes(i);
  const classes=['post','camp'+camp,home?'base':'',key?'key':'',on?'selected':'',target?'target':'',choice&&!aimed?'adjacent':'',forecast&&own&&!sup.includes(i)?'cut':'',order&&(!on&&(mode!=='rush'||choice))?'valid':''];
  let mark=home?mon(t.base.indexOf(i)):key?'◆':'',banner=who?`<span class="platoon">${troops(vis?(who.form||0):0,vis?n:2000)}</span><span class="banner">${face(who.id)}<span><b class="${P[who.id].short.length>3?'long':''}">${P[who.id].short}</b><strong>${vis?pretty(n):'？？'}</strong></span>${a.length>1?'<i class="count">'+a.length+'</i>':''}${a.some(v=>s.plans[v.id])?'<i class="given"></i>':''}</span>`:'';
  if(!who)banner=`<span class="marker">${home?mark:key?'◆':''}</span>`;
  const accessible=loc+' '+terrain+(key?' 要地':'')+(camp!==-1?' '+House[camp]+'方':'')+(who?' '+a.map(v=>P[v.id].name).join(' ')+(vis?' '+n+'人':' 兵数不明'):'');
  return btn('point:'+i,`${banner}<span class="place">${key?'<i>◆</i>':''}${home&&!loc.includes('本陣')?'<i>本陣</i>':''}${loc}</span>`,classes.join(' '),`style="${dot(x,y)}" aria-label="${accessible}" title="${accessible}"`)
 }).join('');
 $('#maptools').innerHTML=btn('supply',icon('network')+(forecast?'補給表示中':'補給'),forecast?'on':'')+ib('zoom',zoom?'minus':'plus',zoom?'地図を縮小':'地図を拡大');
 let last=s.feed.filter(e=>e.t===s.turn-1),item=last.find(x=>x.kind==='loss')||last.find(x=>x.kind==='fight')||last.find(x=>x.kind==='major')||last.at(-1);
 let hint=loss||((s.turn===1&&!Object.keys(s.plans).length)?'金の三要地を確保。部隊を選び、行き先を指定。':item?.msg||s.feed.at(-1)?.msg);
 if(forecast)hint='金の道は補給あり。孤立すると回復不可、戦力も低下。';
 if(order&&!aimed)hint=mode==='rush'?'強襲先を選択。隣の地点に限ります。':'進軍先を選択。味方の地点にも合流できます。';
 $('#news').innerHTML=btn('reports',`<b>${icon('record')}戦報</b><span>${hint}</span><small>${last.length?last.length+'件':'詳細'}</small>`,loss?'alarm':'');
}
function liveLost(s){return s.siege[1-s.side]?'本陣陥落。今の手で奪還しないと敗北！':s.siege[s.side]?'敵本陣を確保。もう一手守れば勝利。':''}
function roster(){
 const s=st,r=$('#roster'),x=r.scrollLeft,t=field();
 r.innerHTML=s.units.filter(u=>u.c===s.side&&!u.out&&u.eta<=t.limit).map(u=>{
  const wait=u.eta>s.turn;
  return btn('select:'+u.id,face(u.id)+'<span><b>'+P[u.id].short+'</b><small>'+(wait?'第'+u.eta+'手':message(u).split('　')[0])+'</small></span>',
   'rosterunit camp'+u.c+(u.id===sel?' on':'')+(wait?' future':'')+(s.plans[u.id]?' issued':''),'aria-label="'+P[u.id].name+' '+(wait?'第'+u.eta+'手に着陣':message(u))+'"')
 }).join('')+ib('status','plan','軍勢一覧');
 r.scrollLeft=x;
 let a=$('.rosterunit.on');if(a&&scrolled){
   if(a.offsetLeft<r.scrollLeft||a.offsetLeft+a.offsetWidth>r.scrollLeft+r.clientWidth)
   r.scrollLeft=a.offsetLeft-r.clientWidth/2+a.offsetWidth/2;
   scrolled=false
 }
}
const bar=(title,n,cls)=>`<span class="bar ${cls}">${title}<strong>${n}</strong><i><i style="width:${n}%"></i></i></span>`;
const fmt=(v)=>v>0?'+'+v:v;
function command(){
 const s=st,u=unit(),t=field(),box=$('#command'),slots=S.cp(s),left=slots-Object.keys(s.plans).length;
 const info=`<b class="seals">采配 <em>${left}</em><small> / ${slots}</small></b>`;
 $('#send').innerHTML=btn('resolve',icon('fan')+'手を進める'+info,'gold sendbtn',busy?'disabled':'');
 if(!u){box.innerHTML='<h3>援軍を待つ</h3><p>手を進めると後続が到着します。</p>';return}
 const a=P[u.id],cmd=s.plans[u.id],latency=S.delay(s,u)&&!(armed&&a.art==='haste'),sup=S.supply(s,u.c).includes(u.p);
 const location=t.nodes[u.p],target=dest!==null;
 const can=!u.used&&(left>0||cmd);
 let part=`<div class="cmhead"><b>${mon(s.side)}${House[s.side]}方の軍令</b>${btn('status','戦況','mini')}</div>
 <div class="captain camp${u.c}">${btn('detail:'+u.id,face(u.id),'hero','aria-label="'+a.name+'の情報"')}
 <div class="caption"><small>${location[0]}　${sup?location[3]:'補給切れ'}</small><b>${a.name}</b><span><strong>${pretty(u.n)}</strong> 兵　<span>統率 ${a.rate}</span></span></div></div>
 <div class="bars">${bar('士気',u.m,'heart')}${bar('疲労',u.f,'fatigue')}</div>
 <div class="formation">${btn('forms',troops(formNow())+'<span>陣形　<b>'+Forms[formNow()][0]+'</b></span><small>'+Forms[formNow()][1]+'</small>','camp'+u.c)}${btn('supply',icon('network')+'補給','fieldSupply'+(forecast?' on':''))}${ib('zoom',zoom?'minus':'plus',zoom?'地図を縮小':'地図を拡大','inlinezoom')}</div>`;
 let skill=btn('arm',`<b>${armed?'発動予約':u.used?'使用済':'固有策'}</b><span>${a.skill}</span>`,'art '+(armed?'on':''),(!can?'disabled':'')+' aria-pressed="'+armed+'"');
 let notice=`<div class="notice">${cmd?'命令済　'+message(u):u.wait?'伝令中。再指示せず進めると実行':u.cmd?'進軍中　'+t.nodes[u.cmd.to][0]+'まで':formation!==null?'陣形を決めました。軍令を選択':latency?'伝令が一手遅れます':left?'行き先か、下の軍令を選択':'采配なし。手を進めてください'}${cmd?btn('undoPlan','撤回','mini'):''}</div>`;
 if(target){
   const p=dest,point=t.nodes[p],path=S.path(s,u,p),people=S.here(s,p),view=S.sight(s,p);
   const rating=path.length===1?S.outlook(s,u,p,{type:mode==='rush'?'rush':'march',skill:armed,form:formNow()}):'最短'+path.length+'手';
   part+=`<div class="targetinfo"><div><b>${point[0]}</b>　${point[3]}　守備${fmt(S.def(s,p))}%</div>
   <div>${people.length?people.map(v=>P[v.id].short+(view?' '+pretty(v.n):' ？？')).join('・'):'駐留なし'}　<em>${rating}</em></div>
   <small>${latency?'伝令遅延 ＋1手　':''}${t.key.includes(p)?'要地・毎手1点　':''}${path.length===1?Land[point[3]][2]:path.map(x=>t.nodes[x][0]).join('・')}</small></div>`;
   part+=`<div class="destbtn">${ib('cancel','close','行き先を取り消す')}${btn('issue:march','進軍',mode==='rush'?'ghost':'gold')}${btn('issue:rush','強襲',mode==='rush'?'gold':'ghost',path.length>1?'disabled':'')}</div>`;
 }else {
  part+=notice;
  part+=`<div class="actiongrid">${[['march','flag'],['rush','sprint'],['guard','shield'],['rest','rest']].map(([a,k])=>act('order:'+a,opName[a],k,mode===a||cmd?.type===a?'on':'')).join('')}</div>`;
 }
 part+=`<div class="skillbox">${skill}<span>${u.used?'この戦では使用済み':Arts[a.art]}</span></div>`;
 if(!target)part+=`<div class="traits">${location[3]}　守備 ${fmt(S.def(s,u.p))}%　／　負傷 ${u.w} 人</div>`;
 box.innerHTML=part
}
function render(){header();roster();draw();command()}
function point(p){
 let u=unit(),a=S.here(st,p);
 if(!u)return status();
 if(p===u.p){
  if(mode||dest!==null){resetTarget();armed=!!st.plans[sel]?.skill;render();return}
  if(a.length>1)return selected(a[(a.indexOf(u)+1)%a.length].id);
  return detail(u.id)
 }
 if(a.length&&a[0].c===st.side&&!mode)return selected(a[0].id);
 if(mode==='rush'&&!field().adj[u.p].includes(p))return tell('強襲は隣り合う地点だけに命令できます');
 dest=p;render()
}
function issue(type){
 const u=unit(),target=['guard','rest'].includes(type)?u.p:dest;
 if(!S.plan(st,u,type,target,armed,formNow()))return tell('采配を使い切りました。命令を撤回すると変更できます。');
 resetTarget();armed=st.plans[sel].skill;
 const delay=S.delay(st,u)&&!(armed&&P[u.id].art==='haste');
 save();sfx('set');render();tell(P[u.id].short+'隊　'+message(u)+(delay?'（次の手に到達）':''))
}
function statsLine(u,known=true){
 return `<div class="line camp${u.c}">${face(u.id)}<div><b>${P[u.id].name}</b><small>${u.out?'戦線離脱':u.eta>st.turn?'第'+u.eta+'手　着陣予定':field().nodes[u.p][0]+'　'+(u.c===st.side?message(u):'')}</small></div><span>${!known?'兵数不明':u.out?'壊滅':pretty(u.n)+' 兵<small>士気 '+u.m+'　疲労 '+u.f+'</small>'}</span></div>`
}
function detail(id){
 let u=S.get(st,id),a=P[id],l=field().nodes[u.p],known=u.c===st.side||S.sight(st,u.p);
 pop('detail','部隊詳細',statsLine(u,known)+`<p>${a.bio}</p><h3>統率 ${a.rate}　${a.skill}${u.used?'（使用済み）':''}</h3><p>${Arts[a.art]}</p><h3>${l[0]}　${l[3]}</h3><p>${Land[l[3]][2]} 守備補正 ${fmt(S.def(st,u.p))}%。</p>${known?'<div class="note">'+Forms[u.form][0]+'　／　負傷兵 '+u.w+'　／　勝ち戦 '+u.frags+'回</div>':''}${mine().includes(u)?btn('select:'+id,'この部隊を指揮','gold fullbtn'):btn('status','軍勢一覧','ghost fullbtn')}`)
}
function status(){
 const s=st,t=field();
 pop('status','戦況と軍勢',`<p>全${t.limit}手。要地ごとに毎手1点、敵隊壊滅で3点。同点は豊臣方が勝利。敵本陣を二手続けて確保すれば即決着。</p>
 <div class="keylist">${t.key.map(i=>btn('inspect:'+i,'<b>'+t.nodes[i][0]+'</b><span>'+(s.own[i]<0?'中立':House[s.own[i]]+'方')+'</span>','camp'+s.own[i])).join('')}</div>
 ${liveLost(s)?'<p class="warn">'+liveLost(s)+'</p>':''}
 ${[s.side,1-s.side].map(c=>`<h3>${House[c]}方　戦功${s.score[c]}　${c===s.side?pretty(S.count(s,c))+'兵':S.live(s,c).length+'隊'}</h3>
 ${s.units.filter(v=>v.c===c&&v.eta<=t.limit).map(v=>btn('detail:'+v.id,statsLine(v,v.c===s.side||v.eta<=s.turn&&S.sight(s,v.p)),'listbtn')).join('')}`).join('')}
 <p class="fine">兵数は現在戦える兵の数です。着陣前の援軍は合計に含みません。</p>`)
}
function reports(){
 const h=st.history.at(-1);
 const comparison=h&&h.events.length?'<h3>直前の戦力比較</h3>'+h.events.map(e=>`<div class="report"><b>${field().nodes[e.p][0]}</b>　豊臣 ${e.power[0]} ／ 徳川 ${e.power[1]}<br>損失　豊臣 ${e.loss[0]} ／ 徳川 ${e.loss[1]}</div>`).join(''):'';
 let f=st.feed.slice().reverse(),view='',i=null;
 for(const x of f){
  if(x.t!==i){i=x.t;view+='<h3>第'+i+'手　'+S.when(st,i)+'</h3>'}
  view+='<div class="report '+x.kind+'">'+x.msg+'</div>'
 }
 pop('reports','戦報　'+field().sub,comparison+view)
}
function menu(){
 pop('menu','軍議メニュー',`<div class="menuitems"><p>${field().date}　${field().title}　／　${Level[st.difficulty]}</p>
 ${act('status','戦況と軍勢','plan')}${act('reports','戦報を読む','record')}
 ${act('guide','合戦指南','book')}${act('brief','勝利条件と戦場','flag')}
 ${btn('speed',icon('sprint')+'進行速度　'+(prefs.speed===1?'通常':'速い'))}
 ${btn('undo',icon('replay')+'一手戻す　'+(st.difficulty===2?'名将は不可':st.undone?'使用済み':'一戦一度'),'',!prev||st.undone||st.difficulty===2?'disabled':'')}
 ${btn('retry','この戦いをやり直す','ghost')}
 ${btn('home',icon('home')+'表題に戻る','gold')}<small>${saveOK?'このブラウザに自動保存しています。':'保存できません。ブラウザの設定をご確認ください。'}</small></div>`,'narrow')
}
function tally(){
 if(!st.end||st.recorded)return;
 const i=st.stage,won=st.end.winner===st.side;
 const put=k=>{let a=record[k+'-'+st.side]||[0,0];a[1]++;if(won)a[0]++;record[k+'-'+st.side]=a};
 put(i);if(st.campaign&&i===2)put(3);
 st.recorded=true;write('record',record);save()
}
function results(){
 tally();
 const s=st,t=field(),v=s.end.winner===s.side,more=s.campaign&&s.stage<2;
 const eligible=s.end.survivors.filter(u=>[1,3,4,13,14].includes(u.id)&&!u.out&&u.ratio>=.5);
 let note=more?'決戦への予備勢　'+(eligible.length?eligible.map(u=>P[u.id].name).join('、'):'なし')+'。'+House[s.end.winner]+'方が決戦で戦功2、士気5を得る。':s.stage===2?(s.end.winner===0?'城南に豊臣の旗が残った。城から再び和議の使者が出る。大坂の命運をつなぐ、もう一つの結末。':'城南の陣を徳川が制した。夕暮れ、諸将の旗は大坂城へ向かい、戦国の世は幕を下ろそうとしていた。'):t.story;
 const ace=s.units.filter(u=>u.c===s.side&&u.eta<=s.turn).sort((a,b)=>b.frags-a.frags||b.n-a.n)[0];
 pop('results',t.title+'　戦果',`<div class="outcome camp${s.end.winner}" style="--back:url(map${s.stage}.webp)">${mon(s.end.winner)}<div><b>${House[s.end.winner]}方の勝利</b><span>${v?'勝戦':'敗戦'}　／　第${s.turn}手</span></div></div>
 <div class="outscore"><b>豊臣 ${s.score[0]}</b><span>戦功</span><b>徳川 ${s.score[1]}</b></div><p>${s.end.reason}。</p>
 <div class="note">${note}</div>
 ${s.campaign&&s.stage===2?'<h3>軍記　全三戦</h3>'+[...s.past,s.end].map(b=>'<div class="past">'+T[b.stage].title+'　'+House[b.winner]+'方勝利　'+b.score.join(' 対 ')+'</div>').join(''):''}
 <h3>自軍の功労者</h3>${statsLine(ace)}<p>${ace.frags}回の交戦に勝利。残存兵 ${pretty(S.count(s,s.side))}、戦線離脱 ${s.units.filter(u=>u.c===s.side&&u.out).length}隊。</p>
 <h3>史実との照合</h3><p>${t.history}</p>
 <div class="resultbuttons">${btn('review','戦いを振り返る','ghost')}${btn('repeat','再戦','ghost')}${btn('home','表題へ','ghost')}</div>
 ${more?btn('next','次の戦場　'+T[s.stage+1].title,'gold fullbtn'):btn('new','新たな軍記を始める','gold fullbtn')}`,'results',true);
}
function review(i=st.history.length-1){
 const h=st.history[i],t=field();
 const bits=t.nodes.map(([n,x,y],p)=>{
  const v=h.positions.filter(r=>r[1]===p);
  return `<span class="memory camp${h.own[p]}" style="${dot(x,y)}">${t.key.includes(p)?'◆':''}${v.length?v.map(x=>P[x[0]].short).join('・'):n}</span>`
 }).join('');
 pop('review','戦いの推移　全'+st.history.length+'手',`<div class="replay" style="--back:url(map${st.stage}.webp)">${bits}</div>
 <div class="reviews">${btn('review:'+(i-1),'前の手','ghost',i?'':'disabled')}<b>第${i+1}手　${h.score.join(' 対 ')}</b>${btn('review:'+(i+1),'次の手','ghost',i===st.history.length-1?'disabled':'')}</div>
 <p class="fine">戦力は士気・疲労・地形・支援などを加えた交戦時の比較値です。</p>
 ${h.events.map(e=>`<div class="report"><b>${t.nodes[e.p][0]}　${House[e.win]}方が勝利</b><br>戦力　豊臣 ${e.power[0]} ／ 徳川 ${e.power[1]}<br>損失　豊臣 ${e.loss[0]} ／ 徳川 ${e.loss[1]}　${e.bonus.join('・')}</div>`).join('')||'<p>この手での交戦はありません。</p>'}
 ${btn('results','戦果に戻る','gold fullbtn')}`,'wide',true)
}
function animate(res,old,k){
 const fx=$('#effects'),board=$('#board'),t=field(),time=matchMedia('(prefers-reduced-motion: reduce)').matches?50:prefs.speed===2?360:1080;
 board.style.setProperty('--time',time+'ms');
 let ani='';
 for(const m of res.moving){
  if(m.p===m.q&&!m.skill)continue;
  let [,x,y]=t.nodes[m.p],[,a,b]=t.nodes[m.q];
  ani+=`<span class="moving camp${P[m.id].side}" style="${dot(x,y)};--x:${a}%;--y:${b}%">${troops(S.get(st,m.id).form||0)}${m.skill?P[m.id].skill:P[m.id].short}</span>`
 }
 for(const e of res.events)ani+=`<span class="impact camp${e.win}" style="${pt(e.p)}"><b>${House[e.win]}優勢</b><span>−${e.loss[0]} ／ −${e.loss[1]}</span></span>`;
 fx.innerHTML=ani;
 if(res.events.length)setTimeout(()=>{if(k===seq)drum()},time*.46);
 setTimeout(()=>{
  if(k!==seq)return;
  fx.innerHTML='';busy=false;root.removeAttribute('inert');root.classList.remove('resolving');
  if(!mine().some(v=>v.id===sel)){sel=mine()[0]?.id;scrolled=true}
  render();
  if(st.end){if(st.end.winner===st.side)sfx('win');results();return}
  if(st.turn===t.event&&!st.decided){council();return}
  const join=res.notes.filter(x=>x.kind==='join'),lost=res.notes.filter(x=>x.kind==='loss');
  if(lost.length||join.length)tell((lost[0]||join[0]).msg);
  else if(res.events.length)tell(res.events.length+'か所で交戦　戦功　豊臣 ＋'+res.delta[0]+'　徳川 ＋'+res.delta[1]);
 },time);
}
function commit(force){
 if(busy||st.end)return;
 if(!force&&(!Object.keys(st.plans).length||mode||dest!==null||(armed||formation!==null)&&!st.plans[sel])){
  pop('check','軍令の確認',`<p>${mode||dest!==null||(armed||formation!==null)&&!st.plans[sel]?'選択中で確定していない軍令は破棄されます。':'新しい軍令はありません。進軍中と伝令中の部隊以外は待機します。'}このまま手を進めますか。</p><div class="pair">${btn('close','命令に戻る','ghost')}${btn('force','手を進める','gold')}</div>`,'narrow');return
 }
 close();busy=true;sfx('drum');let old=deep(st);prev=st.undone||st.difficulty===2?null:old;
 let res=S.step(st);if(!res){busy=false;council();return}
 root.setAttribute('inert','');root.classList.add('resolving');resetTarget();save();animate(res,old,++seq)
}
function handle(action){
 let [op,a,b]=action.split(':'),n=Number(a);
 if(busy)return;
 if(op!=='audio'&&op!=='resolve')sfx();
 switch(op){
 case 'close': if(popName==='brief')write('trained',true);close();break;
 case 'audio':
  prefs.audio=!prefs.audio;write('prefs',prefs);sfx('set');
  $$('.audio').forEach(e=>e.outerHTML=audioBtn());break;
 case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>tell('全画面に対応していません'));break;
 case 'home':title();break;
 case 'guide':guide();break;
 case 'gallery':gallery(n||0);break;
 case 'history':history();break;
 case 'new':pick(true);break;
 case 'single':pick(false);break;
 case 'choose':opts[a]=Number(b);pick(opts.campaign,true);break;
 case 'resume':prev=cache.prev;checkpoint=cache.checkpoint;entry(cache.st,true);break;
 case 'start':entry(S.start(opts));break;
 case 'brief':brief();break;
 case 'begin':write('trained',true);close();break;
 case 'menu':menu();break;
 case 'status':status();break;
 case 'reports':reports();break;
 case 'detail':detail(n);break;
 case 'retry':pop('retry','再戦の確認','<p>この戦場の初めからやり直します。前の戦場の結果は残ります。</p>'+btn('repeat','再戦する','gold fullbtn'),'narrow');break;
 case 'repeat':{let c=deep(checkpoint);c.seed=Date.now()>>>0;entry(c);break}
 case 'speed':prefs.speed=prefs.speed===1?2:1;write('prefs',prefs);menu();break;
 case 'supply':forecast=!forecast;draw();command();break;
 case 'forms':forms();break;
 case 'form':formation=n;if(st.plans[sel]){st.plans[sel].form=formation;save()}close();command();break;
 case 'zoom':zoom=!zoom;draw();if(zoom)centerPoint(dest??unit()?.p??field().base[st.side]);command();break;
 case 'undo':if(prev&&!st.undone&&st.difficulty!==2){st=prev;st.undone=true;prev=null;close();selected(mine()[0]?.id);save();tell('一手戻しました。命令を再検討できます。')}break;
 case 'select':close();if(mine().some(v=>v.id===n))selected(n,true);else detail(n);break;
 case 'inspect':close();if(zoom)centerPoint(n);point(n);break;
 case 'point':point(n);break;
 case 'arm':armed=!armed;if(st.plans[sel]){st.plans[sel].skill=armed;save();roster()}else if(armed)tell('次にこの隊の軍令を選ぶと同時に発動します');command();break;
 case 'order':if(a==='guard'||a==='rest')issue(a);else{mode=mode===a?'':a;dest=null;render()}break;
 case 'issue':issue(a);break;
 case 'cancel':resetTarget();armed=!!st.plans[sel]?.skill;render();break;
 case 'undoPlan':delete st.plans[sel];resetTarget();save();render();break;
 case 'resolve':commit(false);break;
 case 'force':commit(true);break;
 case 'event':S.event(st,n);close();save();render();sfx('set');break;
 case 'next':entry(S.start({stage:st.stage+1,campaign:true,side:st.side,difficulty:st.difficulty,past:[...st.past,st.end]}));break;
 case 'results':results();break;
 case 'review':review(a===undefined?undefined:n);break
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)handle(b.dataset.a)});
modal.addEventListener('cancel',e=>{if(modal.dataset.forced==='1')e.preventDefault()});
modal.addEventListener('click',e=>{if(e.target===modal&&modal.dataset.forced!=='1')close()});
document.addEventListener('keydown',e=>{
 if(!st||modal.open||busy||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'){e.preventDefault();commit(false)}
 if(e.code==='Escape'){if(mode||dest!==null)handle('cancel');else menu()}
 if(['ArrowLeft','ArrowRight'].includes(e.code)&&mine().length){e.preventDefault();let a=mine(),i=a.indexOf(unit());selected(a[(i+(e.code==='ArrowRight'?1:-1)+a.length)%a.length].id,true)}
});
title()
})();
