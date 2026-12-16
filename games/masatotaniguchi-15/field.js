'use strict';
(()=>{
const $=x=>document.querySelector(x),$$=x=>Array.from(document.querySelectorAll(x)),P=People,T=Theatres;
const root=$('#field'),lobby=$('#lobby'),modal=$('#pop'),pretty=n=>n.toLocaleString('ja-JP'),deep=o=>JSON.parse(JSON.stringify(o));
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('osaka1615.3d.1.'+k))??f}catch{return f}};
let saveOK=true;
function write(k,v){try{localStorage.setItem('osaka1615.3d.1.'+k,JSON.stringify(v))}catch{saveOK=false}}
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
let st=null,cache=read('save',null),prefs=read('prefs',{audio:false,quality:'auto'}),record=read('record',{}),timer,opts={},popName='';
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
function close(){if(modal.open)modal.close();exhibit=null;last=0;popName=''}
function pop(id,title,html,cls='',forced=false){
 reset();popName=id;modal.className=cls;modal.dataset.forced=forced?'1':'';
 modal.innerHTML=`<div class="popwrap"><header class="pophead"><h2 id="popheading"><i></i>${title}</h2>${forced?'':ib('close','close','閉じる')}</header><div class="popbody">${html}</div></div>`;
 if(!modal.open)modal.showModal();$('.popbody').scrollTop=0;
}
function gallery(id=0){
 const a=P[id];
 pop('gallery','武将録　全'+P.length+'将',`<div class="character camp${a.side}">${face(id)}<div><small>${House[a.side]}方　統率 ${a.rate}</small><h3>${a.name}</h3><p>${a.bio}</p></div></div><div class="note"><b>${a.skill}</b>　${War.effects[a.art]}</div>
 ${House.map((n,i)=>'<h3>'+n+'方</h3><div class="faces">'+P.filter(v=>v.side===i).map(v=>btn('gallery:'+v.id,face(v.id)+'<span>'+v.short+'</span>',v.id===id?'on':'')).join('')+'</div>').join('')}`,'gallery')
}
function history(){
 pop('history','史実と記録',`<h3>戦績</h3><table><thead><tr><th>戦場</th><th>豊臣方 勝／戦</th><th>徳川方 勝／戦</th></tr></thead><tbody>${['道明寺','八尾・若江','天王寺・岡山','軍記通算'].map((x,i)=>'<tr><td>'+x+'</td>'+House.map((_,c)=>{let r=record[i+'-'+c]||[0,0];return '<td>'+r.join(' ／ ')+'</td>'}).join('')+'</tr>').join('')}</tbody></table>
 <h3>慶長二十年の大坂</h3><p>冬の陣の講和で濠が埋められた大坂城。翌年五月、豊臣方は城外で徳川勢を迎えた。軍の行く手には、古墳群や川のほか、人々の暮らす村や寺町があった。</p>
 ${T.map(t=>'<h3>'+t.date+'　'+t.title+'</h3><p>'+t.history+'</p>').join('')}
 <div class="note">日付は旧暦。主要な人物・地名・戦線を史実に取り、地形・兵力・衣装を簡略化しました。3Dモデルは役柄ごとに描いた創作です。時間、能力、軍議、戦果の分岐はゲーム用の設定です。</div>
 <h3>参照した資料</h3>
 <div class="references">${[
 ['藤井寺市観光協会「大坂夏の陣・道明寺合戦」','https://www.fujiidera-kanko.info/volunteer/modelkosu14.html'],
 ['藤井寺市観光協会「小松山の戦い」','https://www.fujiidera-kanko.info/volunteer/modelkosu15.html'],
 ['八尾市「大坂夏の陣と木村重成の墓」','https://www.city.yao.osaka.jp/bunka_sports_event/bunka_geijutsu_reikishi/1011330/1011406/1011409/1011415/1011419.html'],
 ['福井市立郷土歴史博物館「大坂夏の陣図屏風に見る徳川方・豊臣方諸将の布陣と戦い」','https://www.history.museum.city.fukui.fukui.jp/tenji/kaisetsusheets/98.pdf#page=2'],
 ['大阪市「大阪夏の陣越前兵首取状」','https://www.city.osaka.lg.jp/kyoiku/cmsfiles/contents/0000674/674603/8.pdf']
 ].map(([x,l])=>`<a href="${l}" target="_blank" rel="noopener noreferrer">${x}</a>`).join('')}</div>`)
}

function pick(campaign,keep=false){
 if(!keep)opts={campaign,stage:campaign?0:2,side:0,difficulty:1,id:null};
 const {stage,side,difficulty}=opts,t=T[stage];
 const ids=t.troops.filter(([id,,,delay])=>!delay&&P[id].side===side).map(a=>a[0]);
 if(!ids.includes(opts.id))opts.id=ids[0];
 const p=P[opts.id];
 const choices=(field,list,sel,cls='')=>`<div class="switch ${cls}">${list.map((x,i)=>btn('choose:'+field+':'+i,x,i===sel?'on':'','aria-pressed="'+(i===sel)+'"')).join('')}</div>`;
 pop('pick',campaign?'軍記を始める':'合戦を選ぶ',`
 <div class="pick">
 ${campaign?`<div class="chapterpath">${T.map((z,i)=>`<span style="--back:url(map${i}.webp)"><small>${z.date}　${z.sub}</small><b>${z.title.replace('の戦い','')}</b></span>`).join('')}</div>
 <p>三つの戦場を順番に駆ける。前二戦で勝つたび、以降の自軍武将の体力が6％増加。最後の決戦で天下が決まる。</p>`:choices('stage',T.map((z,i)=>`<span style="--back:url(map${i}.webp)"><small>${z.date}　${z.sub}</small>${z.title.replace('の戦い','')}</span>`),stage,'stagepick')+'<p>'+t.story+'</p>'}
 <h3>陣営</h3>
 ${choices('side',[0,1].map((c)=>`<span class="faction camp${c}">${face(c?8:0)}<b>${mon(c)}${House[c]}方</b></span>`),side,'sidepick')}
 <h3>操作武将</h3>
 <div class="faces initial">${ids.map(i=>btn('choose:id:'+i,face(i)+'<span>'+P[i].short+'</span>',opts.id===i?'on':'','aria-label="'+P[i].name+'"')).join('')}</div>
 <p class="fine"><b>${p.name}　${p.skill}</b>　${War.effects[p.art]}</p>
 <h3>難易度</h3>
 ${choices('difficulty',Level,difficulty)}
 <p class="fine">${['自軍武将の体力が高く、受けるダメージが少ない。','敵軍の武将をすべて倒すか、敵本陣を制圧すると勝利。','自軍武将の体力が低く、敵の攻撃も強くなる。'][difficulty]}</p>
 ${cache?'<p class="warn">出陣すると、前の中断記録を上書きします。</p>':''}
 ${btn('start',mon(side)+(campaign?'道明寺へ出陣':t.title.replace('の戦い','')+'へ出陣'),'gold fullbtn')}
 </div>`,'setup')
}

const W=War,clamp=War.clamp,pi=Math.PI,cos=Math.cos,sin=Math.sin;
const camera={sky:false,yaw:0,pitch:.187,x:0,z:0,alt:33},wire=$('#labels'),pen=wire.getContext('2d'),sun=$('#heaven').getContext('2d'),rad=$('#radar').getContext('2d');
const stick=$('#stick'),keys=new Set(),held=new Set(),labels=[];
let stickId,drag,joyX=0,joyZ=0,skill=false,dash=false,attack=false,world,r,scale=1;
let selected,last=0,acc=0,savedAt=0,exhibit=null,galleryView,turning=null,quality=1,slow=0,uiStep=-20;
let orderLabels='',lastId=-1,fxTick=-1;
const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
const selectedGroup=()=>st.army.find(g=>g.id===selected);
const phase=()=>st&&!st.end&&!modal.open&&!document.hidden;
const mobile=()=>matchMedia('(pointer:coarse)').matches;
const save=()=>{
 if(st&&!st.end){
   write('save',st);cache=deep(st);savedAt=st.step;
 }
};
function title(){
 close();reset();st=null;root.hidden=true;lobby.hidden=false;document.body.classList.remove('field-active');
 $('.titletools').innerHTML=audioBtn()+(document.fullscreenEnabled?ib('full','full','全画面の切替'):'');
 $('#mainmenu').innerHTML=(cache?btn('resume',icon('replay')+'続きから<small>'+T[cache.stage].sub+'・'+House[cache.side]+'</small>','obi prime'):'')+
 btn('quick',icon('helmet')+'真田隊で出陣','obi '+(cache?'':'prime'))+
 '<div class="twins">'+btn('single','合戦を選ぶ','obi')+btn('new','三戦の軍記','obi')+'</div>';
 $('#links').innerHTML=act('guide','遊び方','book')+act('models','立体図録','helmet')+act('history','史実と記録','archive');
 if(!$('.sparks').childElementCount)for(let i=0;i<32;i++){
  let x=document.createElement('i');x.style.cssText=`left:${Math.random()*100}%;bottom:${Math.random()*45}%;animation-delay:-${Math.random()*10}s;animation-duration:${5+Math.random()*7}s`;$('.sparks').append(x)
 }
}
function guide(){
 pop('guide','合戦の心得',`<div class="note">敵の武将を全員退けるか、敵本陣の旗の周囲で味方の人数が敵を上回る状態を保つと勝利。兵が4人以上いれば最短12秒。3分経過したら残存兵数で決着します。</div>
 <h3>馬上で戦う</h3>
 <dl><dt>移動</dt><dd>左のスティックを倒すか、地面をタップ。PCでは WASD または矢印キー。</dd>
 <dt>視点</dt><dd>画面を指でなぞって向きを変更。照準ボタンか R で正面に戻ります。画面端に敵将名が出たら、押すとその方向を向きます。</dd>
 <dt>攻撃</dt><dd>右の「攻撃」かスペースキーを長押し。移動を止めると近くの敵を自動で追います。</dd>
 <dt>突撃</dt><dd>「突撃」か E で走り抜けます。5秒ごとに使えます。自隊の足軽が5人以上すぐそばにいると武将の受けるダメージが減ります。</dd>
 <dt>奥義</dt><dd>「奥義」か Q で武将ごとの技を発動。再使用までの秒数はボタンに表示します。</dd></dl>
 <h3>上空から指揮する</h3>
 <p>「指揮」か C で視点切替。時間が4分の1の速さで進みます。部隊を選び、地面をタップするとその場所まで移動して守ります。画面をドラッグして遠くを見渡せます。</p>
 <p>「任せる」で自動行動、「集合」で操作武将に追従。「交代」で選んだ武将に乗り替えます。操作武将が敗走したときも、近くの味方が引き継ぎます。</p>
 <h3>戦場の違い</h3>
 <p>道明寺では川を渡るとき、八尾・若江では深田に入ったときに速度が落ちます。天王寺・岡山では城の南が決戦場。豊臣方は軍議で秀頼の出馬を選べます。</p>
 <p class="fine">兵力は推計値で、1体の足軽が複数の兵を表します。赤い旗が豊臣、青い旗が徳川です。右上の略図では自隊は金色で表示されます。</p>
 ${st?btn('pause','中断メニューに戻る','ghost fullbtn'):btn('gallery:0','武将録を見る','ghost fullbtn')+'<a class="classic" href="classic.html">旧版の盤上戦記を開く</a>'}`)
}
function pause(){
 if(!st||st.end||st.council)return;save();
 const hero=P[st.player];
 pop('pause','一時停止',`<div class="menuitems">
 <div class="character camp${st.side}">${face(st.player)}<div><small>${T[st.stage].title}　${Level[st.level]}　${House[st.side]}方</small><h3>${hero.name}　${hero.skill}</h3><p>${W.effects[hero.art]}</p></div></div>
 ${btn('close','戦場に戻る','gold')}
 ${act('guide','遊び方','book')}
 <div class="pair">${act('audio',prefs.audio?'音あり':'消音',prefs.audio?'sound':'quiet')+btn('quality','画質　'+({auto:'自動',small:'軽量',large:'精細'})[prefs.quality])}</div>
 ${act('again','この戦いをやり直す','replay')}
 ${act('home',saveOK?'保存して表題へ':'表題へ','home')}
 <small>${saveOK?'この端末に戦況を自動保存しました。':'端末に保存できません。この画面を閉じると記録が消えます。'}</small></div>`)
}
function council(){
 const heir=st.stage===2&&st.side===0;
 pop('council','軍議　'+T[st.stage].sub,`<div class="outcome camp${st.side}" style="--back:url(map${st.stage}.webp)">${mon(st.side)}<div><b>${heir?'金瓢の旗を立てるか':'次の一手を選べ'}</b><span>${House[st.side]}方　残存 ${pretty(W.count(st,st.side))} 人</span></div></div>
 <p>${heir?'大坂城より使者が到着。秀頼を戦場に迎えるか、前線の部隊を立て直すか。':['石川を挟んだ戦いは、後続の合流で新たな局面を迎えた。','八尾と若江から続けざまに戦況が届いた。','城を背にした大坂勢と、徳川勢の旗が入り乱れる。'][st.stage]}</p>
 ${btn('decide:1',heir?'秀頼出馬':'総攻め','gold fullbtn')}
 <p class="fine">${heir?'秀頼隊が自軍本陣に登場。指揮画面から秀頼に交代できます。':'全軍の速度が12秒、攻撃力が9秒上がります。'}</p>
 ${btn('decide:2','陣を立て直す','ghost fullbtn')}<p class="fine">戦場の味方の体力を19％回復。9秒間、受けるダメージが減ります。</p>`,'',true);
}
function summary(){
 const s=st,win=s.end.win,next=s.campaign&&s.stage<2;
 const add=k=>{let a=record[k+'-'+s.side]??=[0,0];a[0]+=Number(win);a[1]++};
 add(s.stage);if(s.campaign&&!next)add(3);
 write('record',record);write('save',null);cache=null;
 const journey=[...s.journey,s.end];
 pop('results',T[s.stage].title+'　戦果',`<div class="outcome camp${s.end.winner}" style="--back:url(map${s.stage}.webp)">${mon(s.end.winner)}<div><b>${win?'勝利':'敗北'}　${House[s.end.winner]}方</b><span>${s.end.reason}</span></div></div>
 <div class="stats3"><span><b>${clock(s.seconds)}</b>合戦時間</span><span><b>${s.kills}</b>撃破数</span><span><b>${s.lords}</b>武将撃破</span><span><b>${s.best}</b>最大連撃</span></div>
 <div class="pair">${House.map((a,i)=>'<p>'+a+'方　'+pretty(W.count(s,i))+'人</p>').join('')}</div>
 ${s.campaign?'<div class="note">'+journey.map((e,j)=>T[j].sub+' '+(e.win?'勝':'敗')).join('　')+'<br>'+(next?'次の戦場では自軍武将の体力が合計'+6*journey.filter(e=>e.win).length+'％増加。':s.end.winner===0?'大坂城を守り抜き、豊臣の旗は天下に残った。':'大坂の陣、終結。天下は徳川に帰した。')+'</div>':''}
 <h3>史実では</h3><p>${T[s.stage].history}</p>
 ${next?btn('next',T[s.stage+1].title+'へ','gold fullbtn'):''}
 <div class="pair">${btn('again','再戦',(next?'ghost':'gold')+' fullbtn')+btn('home','表題へ','ghost fullbtn')}</div>`,'',true);
 sfx(win?'win':'drum')
}
function modelBook(i=0){
 const [slug,name]=Atelier.profiles[i],castle=i===10;
 pop('models','立体図録　'+String(i+1).padStart(2,'0')+' / 11',`<div class="showcase">
 <div class="stand"><canvas id="exhibit" aria-label="${name}の3Dモデル"></canvas>
 ${btn('models:'+((i+10)%11),'‹','backmodel','aria-label="前の模型"')+btn('models:'+((i+1)%11),'›','nextmodel','aria-label="次の模型"')}
 <span>ドラッグで回転</span></div>
 <div class="modelText"><b>${name}</b><a href="${slug}.glb" download="${slug}.glb">GLBを保存 ↓</a></div>
 <div class="pair">${btn('rotate','回転を止める','ghost')+(!castle?btn('motion','動作　行進','ghost'):'')}</div>
 <a class="classic" download="osaka-1615-models.zip" href="osaka-1615-models.zip">全11点を一括保存（ZIP）</a><div class="mList">${Atelier.profiles.map((p,j)=>btn('models:'+j,p[1],i===j?'on':'')).join('')}</div>
 ${act('gallery:0','武将録を見る','helmet','ghost fullbtn')}</div>`,'wide');
 const canvas=$('#exhibit');
 if(!galleryView)galleryView=new Screen3D(canvas);
 else canvas.replaceWith(galleryView.canvas);
 const el=galleryView.canvas;el.setAttribute('aria-label',name+'の3Dモデル');
 exhibit={i,yaw:2.45,angle:.12,rotate:true,mode:1,t:0};
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);turning={x:e.clientX,y:e.clientY,id:e.pointerId};exhibit.rotate=false;rotateLabel()};
 el.onpointermove=e=>{if(!turning||turning.id!==e.pointerId)return;
  exhibit.yaw-=(e.clientX-turning.x)*.018;exhibit.angle=clamp(exhibit.angle+(e.clientY-turning.y)*.009,-.28,.96);turning.x=e.clientX;turning.y=e.clientY};
 el.onlostpointercapture=()=>turning=null;
}
function rotateLabel(){$('[data-a=rotate]').textContent=exhibit.rotate?'回転を止める':'自動回転'}
function exhibitFrame(delta){
 const v=galleryView,b=exhibit,i=b.i,castle=i===10;
 const k=Math.min(1.65,devicePixelRatio||1),w=v.canvas.clientWidth*k,h=v.canvas.clientHeight*k;
 if(!w||!h)return;
 v.resize(w,h);b.t+=delta;
 if(b.rotate)b.yaw+=delta*.39;
 const y=castle?11.52:i<6?1.66:i>7?1.53:1;
 const d=(castle?38:i<6?4.64:i>7?3.97:3.44)*Math.max(1,h/w*.93);
 v.start(0,y+d*sin(b.angle),-d*cos(b.angle),0,b.angle,1.04,260);
 v.mesh(Scenery.model(i),0,0,0,b.yaw,1,castle?null:{ride:i<6,t:b.t*(b.mode===1?7:1),speed:b.mode===1?.83:0,hit:b.mode===2?(b.t%1.3)/1.3:0});v.end()
}


function center(orient=true){
 const pl=W.leader(st);
 camera.x=pl.x;camera.z=pl.z;
 if(orient){camera.yaw=st.side*pi;camera.pitch=.187}
}
function mode(sky){
 reset();camera.sky=sky;
 $('#ride').hidden=sky;$('#commanding').hidden=!sky;
 $('#modeButton').innerHTML=sky?icon('helmet')+'馬上':icon('fan')+'指揮';
 $('#modeButton').title=sky?'馬上に戻る（C）':'上空から指揮（C）';
 selected=st.player;center(sky);orderLabels='';uiStep=-1;
 if(!sky){const g=W.leader(st);if(g.order!=='move'){g.order='free';g.to=null}}
 refresh()
}
function start(s){
 close();st=s;reset();sfx('drum');lastId=-1;fxTick=st.step-1;
 lobby.hidden=true;root.hidden=false;document.body.classList.add('field-active');
 if(!r)r=new Screen3D($('#army'));
 if(world?.stage!==s.stage)world=new Scenery.Scene(s.stage);
 camera.alt=36;center();mode(false);quality=prefs.quality==='small'?.72:1;
 $('#at').textContent=T[s.stage].title.replace('の戦い','');
 $('#tutorial').innerHTML=mobile()?'左で移動　右で攻撃　画面をなぞって視点変更':'WASD 移動　Space 攻撃　E 突撃　Q 奥義　C 指揮';
 $('#tutorial').hidden=s.seconds>8;
 acc=0;slow=0;last=0;size();paint();save();
 if(s.council)council()
}
function closestEnemy(){
 const a=W.leader(st);let target=null,range=Infinity;
 for(const b of st.army)if(W.live(b)&&b.side!==st.side){
   let d=(a.x-b.x)**2+(a.z-b.z)**2;
   if(d<range){range=d;target=b}
 }
 return target
}
function pointAt(b){const a=W.leader(st);return Math.atan2(b.x-a.x,b.z-a.z)}
function choose(i){
 if(!st.army.some(g=>g.id===i&&g.side===st.side&&W.live(g)))return;
 selected=i;const a=selectedGroup();camera.x=a.x;camera.z=a.z;orderLabels='';refresh()
}
function order(action,to){
 if(!W.command(st,selected,action,to))return;
 if(action==='player'){mode(false);center();return}
 orderLabels='';refresh();
}
function handle(a){
 const [key,b,c]=a.split(':');
 if(key!=='audio')sfx();
 switch(key){
  case 'audio':
   prefs.audio=!prefs.audio;write('prefs',prefs);if(prefs.audio)sfx('set');
   if(st)pause();else title();break;
  case 'quality':prefs.quality={auto:'small',small:'large',large:'auto'}[prefs.quality];
    write('prefs',prefs);quality=prefs.quality==='small'?.72:1;size();pause();break;
  case 'full':
   if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});
   else document.exitFullscreen?.();break;
  case 'close':close();break;
  case 'new':case 'single':pick(key==='new');break;
  case 'choose':{
    let y=$('.popbody').scrollTop;opts[b]=+c;pick(opts.campaign,true);$('.popbody').scrollTop=y;break
  }
  case 'quick':
   if(cache)pop('overwrite','新しく出陣',`<p>真田信繁で天王寺・岡山の戦いに出陣します。今の中断記録は上書きされます。</p><div class="pair">${btn('go','出陣する','gold')+btn('resume','続きから','ghost')}</div>`);
   else start(W.create());break;
  case 'go':start(W.create());break;
  case 'start':start(W.create(opts.stage,opts.side,opts.difficulty,opts.id,opts.campaign));break;
  case 'resume':if(cache)start(deep(cache));break;
  case 'again':start(W.create(st.stage,st.side,st.level,st.first,st.campaign,st.journey));break;
  case 'next':start(W.create(st.stage+1,st.side,st.level,null,true,[...st.journey,st.end]));break;
  case 'switch':mode(!camera.sky);break;
  case 'locate':center();break;
  case 'target':{
    const b=closestEnemy();
    if(b){camera.yaw=pointAt(b);camera.pitch=.187}
    break
  }
  case 'home':save();title();break;
  case 'pause':pause();break;
  case 'decide':W.council(st,+b);save();close();sfx('drum');break;
  case 'unit':choose(+b);break;
  case 'order':order(b);break;
  case 'far':case 'near':camera.alt=clamp(camera.alt+(key==='near'?-8:8),18,77);break;
  case 'guide':guide();break;
  case 'history':history();$('.popbody').insertAdjacentHTML('afterbegin',btn('gallery:0','武将録　全25将','ghost fullbtn')+'<a href="classic.html" class="classic">旧版の盤上戦記を開く</a>');break;
  case 'gallery':gallery(+b);break;
  case 'models':turning=null;modelBook(+b||0);break;
  case 'motion':exhibit.mode=(exhibit.mode+1)%3;$('[data-a=motion]').textContent='動作　'+['静止','行進','演武'][exhibit.mode];break;
  case 'rotate':exhibit.rotate=!exhibit.rotate;rotateLabel();break;
 }
}
function reset(){
 keys.clear();held.clear();stickId=drag=null;joyX=joyZ=0;dash=attack=skill=false;
 stick.style.setProperty('--x','0px');stick.style.setProperty('--y','0px');
 $('#attack').classList.remove('held')
}
function joystick(e){
 const b=stick.getBoundingClientRect(),dx=e.clientX-b.left-b.width*.5,dy=e.clientY-b.top-b.height*.5;
 const len=Math.max(Math.hypot(dx,dy),b.width*.325);
 joyX=dx/len;joyZ=-dy/len;
 stick.style.setProperty('--x',joyX*b.width*.324+'px');stick.style.setProperty('--y',-joyZ*b.width*.324+'px')
}
stick.onpointerdown=e=>{if(!phase()||stickId!=null)return;e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e)};
stick.onpointermove=e=>{if(stickId===e.pointerId)joystick(e)};
stick.onlostpointercapture=e=>{if(e.pointerId===stickId){
 stickId=null;joyX=joyZ=0;stick.style.setProperty('--x','0px');stick.style.setProperty('--y','0px');
}};
function trigger(key){
 if(key==='attack')attack=true;if(key==='skill')skill=true;if(key==='dash')dash=true;
}
for(const b of $$('[data-trigger]')){
 b.onpointerdown=e=>{
  e.preventDefault();if(!phase())return;
  const key=b.dataset.trigger;b.setPointerCapture(e.pointerId);
  if(key==='attack'){held.add(e.pointerId);b.classList.add('held')}
  trigger(key)
 };
 b.onlostpointercapture=e=>{held.delete(e.pointerId);if(!held.size)b.classList.remove('held')};
 b.onclick=e=>{if(e.detail===0)trigger(b.dataset.trigger)}
}
wire.onpointerdown=e=>{
 if(!phase()||drag)return;
 e.preventDefault();wire.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,m:0}
};
wire.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)+Math.abs(dy);
 if(camera.sky){
   const k=(st.side?-1:1)*camera.alt/wire.clientHeight;
   camera.x=clamp(camera.x-dx*k*1.3,-50,50);camera.z=clamp(camera.z+dy*k*1.51,-54,54)
 }else{
   camera.yaw-=dx*3.65/Math.max(425,wire.clientWidth);
   camera.pitch=clamp(camera.pitch-dy*1.18/wire.clientHeight,.073,.66)
 }
};
wire.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;
 const tap=drag.m<10;drag=null;
 if(!tap||!phase())return;
 const rect=wire.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
 if(camera.sky){
   const found=labels.find(a=>a.side===st.side&&Math.abs(a.x-x)<37&&Math.abs(a.y-y)<24);
   if(found){choose(found.id);return}
 }
 const b=world.ground(r,x*r.w/rect.width,y*r.h/rect.height);
 if(!b)return;
 if(camera.sky)order('move',b);else W.command(st,st.player,'move',b)
};
wire.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
wire.onwheel=e=>{if(camera.sky){e.preventDefault();camera.alt=clamp(camera.alt+Math.sign(e.deltaY)*5,18,77)}};
function input(){
 const active=(a,b)=>keys.has(a)||keys.has(b)?1:0;
 const x=joyX+active('KeyD','ArrowRight')-active('KeyA','ArrowLeft'),z=joyZ+active('KeyW','ArrowUp')-active('KeyS','ArrowDown');
 const yaw=camera.yaw,attackDown=attack||held.size>0||keys.has('Space');
 const ctl={sky:camera.sky,yaw,x:x*cos(yaw)+z*sin(yaw),z:z*cos(yaw)-x*sin(yaw),attack:attackDown,dash,skill};
 attack=dash=skill=false;
 return ctl
}
document.addEventListener('keydown',e=>{
 if(!phase()||e.metaKey||e.ctrlKey||e.altKey)return;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape','KeyC','KeyQ','KeyE','KeyR','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
   e.preventDefault();if(e.repeat)return;keys.add(e.code);
   if(e.code==='Escape')pause();
   if(e.code==='KeyC')mode(!camera.sky);
   if(e.code==='KeyR')center();
   if(e.code==='KeyQ')skill=true;
   if(e.code==='KeyE')dash=true;
   if(e.code==='Space')attack=true;
 }
});
document.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)handle(b.dataset.a)});
modal.addEventListener('cancel',e=>{e.preventDefault();if(modal.dataset.forced!=='1')close()});
modal.addEventListener('click',e=>{if(e.target===modal&&modal.dataset.forced!=='1')close()});
window.addEventListener('pagehide',save);
window.addEventListener('blur',reset);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&st&&!modal.open)pause()});
root.addEventListener('contextmenu',e=>e.preventDefault());

function size(){
 if(!st)return;
 const w=root.clientWidth,h=root.clientHeight;
 if(!w||!h)return;
 const k=Math.min(devicePixelRatio||1,r.gl?1.72:1.43,Math.sqrt((r.gl?1740000:705000)/(w*h)));
 r.resize(Math.max(1,w*k*quality),Math.max(1,h*k*quality));
 scale=Math.min(devicePixelRatio||1,2);
 for(const c of [wire,sun.canvas]){
   if(c.width!==Math.round(w*scale)||c.height!==Math.round(h*scale)){
     c.width=Math.round(w*scale);c.height=Math.round(h*scale);
   }
 }
 pen.setTransform(scale,0,0,scale,0,0);sun.setTransform(scale,0,0,scale,0,0)
}
window.addEventListener('resize',()=>{if(st){size();paint()}});
function refresh(){
 const g=W.leader(st),stage=st.stage;
 if(lastId!==g.id){
   lastId=g.id;
   $('#focusHero').innerHTML=`${face(g.id)}<div><b>${P[g.id].name}</b><i><b></b></i><small></small></div>`;
   $('#focusHero').className='camp'+st.side;
   selected=st.player;orderLabels='';
 }
 const text=(el,t)=>{if(el.textContent!==t)el.textContent=t};
 const bar=(el,k)=>{el.style.width=(k*100).toFixed(1)+'%'};
 text($('#clock'),clock(Math.ceil(W.limit-st.seconds)));
 let red=W.count(st,0),blue=W.count(st,1),sum=red+blue||1;
 text($('#rednum'),pretty(red));text($('#bluenum'),pretty(blue));
 bar($('#redbar'),red/sum*1.78>.999?1:red/sum*1.78);bar($('#bluebar'),Math.min(1,blue/sum*1.78));
 bar($('#focusHero i b'),g.hp/g.max);
 text($('#focusHero small'),g.hp>0?pretty(W.number(g))+' 人　'+Math.ceil(g.hp/g.max*100)+'%':'援軍待ち');
 const bearing=$('#targetBearing'),enemy=closestEnemy();
 const diff=enemy?pointAt(enemy)-camera.yaw:0;
 const offscreen=enemy&&cos(diff)<(root.clientWidth<root.clientHeight?.8:.53);
 bearing.hidden=!offscreen||camera.sky||!W.live(g);
 if(!bearing.hidden){
   const left=sin(diff)<0;bearing.classList.toggle('onLeft',left);
   const name=P[enemy.id].short;
   text(bearing,left?'‹ '+name:name+' ›');
   bearing.setAttribute('aria-label',name+'隊の方向を見る')
 }
 const streak=$('#streak');streak.hidden=st.combo<2||camera.sky;
 if(!streak.hidden)text(streak,st.combo+' 連撃');
 const siege=st.siege[st.side]>.1?st.side:st.siege[1-st.side]>.1?1-st.side:null;
 const event=st.events.at(-1),report=$('#reporter');
 let line=siege!=null?House[siege]+'本陣　制圧 '+Math.floor(st.siege[siege]/.12)+'％':event&&event.at+2.85>st.seconds?event.text:'';
 if(!line&&W.mud(stage,g.x,g.z))line=W.places[stage]+'　移動低下';
 if(!line&&st.seconds<3.35)line='敵将をすべて倒すか、敵本陣を制圧せよ';
 report.hidden=!line;if(line)text(report,line);
 $('#tutorial').hidden=st.seconds>8;
 for(const [id,v] of [['dash',g.rush],['skill',g.ability]]){
   const el=$('#'+id);el.classList.toggle('cooling',v>0);
   text(el.querySelector('small'),v>0?Math.ceil(v)+' 秒':id==='skill'?(mobile()?P[g.id].skill:'Q'):(mobile()?'疾走':'E'));
 }
 if(camera.sky){
   const alive=st.army.filter(a=>a.side===st.side&&W.live(a));
   if(!W.live(selectedGroup())&&alive.length)selected=alive[0].id;
   const sel=selectedGroup(),key=alive.map(a=>a.id).join('/')+'|'+selected+'|'+sel.order;
   if(key!==orderLabels){
    orderLabels=key;
    $('#units').innerHTML=alive.map(a=>btn('unit:'+a.id,face(a.id)+'<span>'+P[a.id].short+'</span><i><b></b></i>',selected===a.id?'chosen':'','data-id="'+a.id+'" aria-label="'+P[a.id].name+'隊"')).join('');
    $('#signals').innerHTML=btn('order:free','任せる')+btn('order:hold','待機')+btn('order:follow','集合','',selected===st.player?'disabled':'')+btn('order:player',selected===st.player?'馬上へ':'交代','join');
    text($('#directive'),P[selected].short+'隊・'+({hold:'守備中',follow:'合流中',free:'自動',move:'移動中'}[sel.order])+'　地面を押して移動');
   }
   for(const a of alive)bar($('[data-id="'+a.id+'"] i b'),a.hp/a.max)
 }
}


function heavens(w,h,yaw){
 if(camera.sky)return;
 const colors=Scenery.skyColors[st.stage],horizon=h*.5-r.f/r.h*h*r.sin/r.cos;
 const grad=sun.createLinearGradient(0,0,0,Math.max(50,horizon));
 grad.addColorStop(0,colors[0]);grad.addColorStop(.78,colors[1]);grad.addColorStop(1,colors[2]);
 sun.fillStyle=grad;sun.fillRect(0,0,w,h);
 const rad=h*.057,x=w*.5+Math.sin(-.66-yaw)*h*.77,y=horizon-h*.192;
 if(Math.cos(-.66-yaw)>.17){
   let glow=sun.createRadialGradient(x,y,rad*.3,x,y,rad*4);
   glow.addColorStop(0,'#fffdd5e6');glow.addColorStop(1,'#ffcc7300');
   sun.fillStyle=glow;sun.fillRect(x-rad*4,y-rad*4,rad*8,rad*8);
   sun.fillStyle='#ffffe1';sun.beginPath();sun.arc(x,y,rad,0,pi*2);sun.fill()
 }
 for(let j=0;j<35;j++){
   const angle=j*2.41-yaw;
   if(cos(angle)<.16)continue;
   const a=w*.5+Math.tan(angle)*h*.84,b=horizon-(.096+.198*(.5+.5*sin(j*12.4)))*h;
   const l=h*(.12+.127*cos(j*.61)**2);
   sun.fillStyle=j%2?'#fff7da45':'#fff9e25c';sun.beginPath();sun.ellipse(a,b,l,h*.004*(1+j%3),-.036,0,pi*2);sun.fill()
 }
}
function mini(){
 const c=rad;
 c.clearRect(0,0,228,228);c.save();c.translate(114,114);c.rotate(camera.sky?st.side*pi:camera.yaw);
 c.fillStyle='#130f0b35';c.fillRect(-70,-75,140,150);
 c.strokeStyle='#efd39a5e';c.lineWidth=1.35;c.strokeRect(-70,-75,140,150);
 if(st.stage===0){c.fillStyle='#88c9e284';c.fillRect(-69,-4,138,8)}
 for(let side of [0,1]){
   c.fillStyle=side?'#5cb1ff':'#ff7356';c.fillRect(-13,side?-69:59,26,10)
 }
 for(const a of st.army)if(W.live(a)){
   c.fillStyle=a.side?'#75caff':'#ff7c62';
   for(const m of a.men)if(m.hp)c.fillRect(m.x*1.375-1.35,-m.z*1.375-1.35,2.7,2.7);
   c.strokeStyle='#1b1922';c.beginPath();c.arc(a.x*1.375,-a.z*1.375,5.6,0,2*pi);c.fill();c.stroke()
 }
 const g=W.leader(st);c.translate(g.x*1.375,-g.z*1.375);c.rotate(-g.yaw);
 c.beginPath();c.moveTo(0,-11.5);c.lineTo(-9.5,8.5);c.lineTo(0,5.7);c.lineTo(9.5,8.5);c.closePath();
 c.fillStyle='#ffde67';c.strokeStyle='#392609';c.lineWidth=2;c.fill();c.stroke();c.restore()
}
function spot(x,z,lift=0){
 const pt=r.point(x,world.y(x,z)+lift,z);
 pt[0]*=wire.clientWidth/r.w;pt[1]*=wire.clientHeight/r.h;return pt;
}
function path3d(points){
 pen.beginPath();let n=0;
 for(const p of points){
   if(p[2]<=.6){n=0;continue}
   if(n++)pen.lineTo(p[0],p[1]);else pen.moveTo(p[0],p[1])
 }
 pen.stroke()
}
function circle(x,z,radius,color,weight=2,h=.1){
 const pts=[];pen.strokeStyle=color;pen.lineWidth=weight;
 for(let i=0;i<=40;i++)pts.push(spot(x+radius*sin(i*pi/20),z+radius*cos(i*pi/20),h));
 path3d(pts)
}
function signs(w,h){
 const sky=camera.sky,hero=W.leader(st),follow=sky?selectedGroup():hero;
 pen.save();pen.lineJoin='round';pen.textAlign='center';pen.textBaseline='middle';labels.length=0;
 const busy=[];
 for(const side of [0,1]){
  const a=W.base(side),pt=spot(a.x,a.z,8.25);
  if(sky||Math.hypot(hero.x-a.x,hero.z-a.z)<14)circle(a.x,a.z,9,side?'#73c5ffcf':'#ff8962cf',2);
  if(pt[2]<4||pt[1]<42||pt[1]>h*.76||pt[0]<32||pt[0]>w-32)continue;
  pen.font='bold 12px serif';pen.lineWidth=3;pen.strokeStyle='#161515c7';pen.fillStyle='#fff0bb';
  const word=side===st.side?'自軍本陣':'敵本陣';
  pen.strokeText(word,pt[0],pt[1]);pen.fillText(word,pt[0],pt[1])
 }
 if(follow.to&&Math.hypot(follow.x-follow.to.x,follow.z-follow.to.z)>1){
   const b=follow.to;
   circle(b.x,b.z,1.72+.28*sin(st.seconds*6),'#fff6bb',2);
   if(sky){
     pen.save();pen.strokeStyle='#ffeda2';pen.lineWidth=2.25;pen.setLineDash([7,6]);
     path3d([spot(follow.x,follow.z,.3),spot(b.x,b.z,.3)]);pen.restore()
   }
 }
 if(sky)circle(follow.x,follow.z,2.35,'#ffe794',3.5);
 const queue=[];
 for(const a of st.army)if(W.live(a)&&(a!==hero||sky)){
   const [x,y,d]=spot(a.x,a.z,a.ride?4.5:2);
   if(d<3||d>(sky?115:61)||y<6||y>h*.88||x<18||x>w-18)continue;
   if(!sky&&d<8)continue;
   queue.push({a,x,y,d})
 }
 queue.sort((a,b)=>(b.a===follow)-(a.a===follow)||a.d-b.d);
 const compact=w<600||h<460;
 for(const q of queue){
   const {a,d}=q,id=a.id;
   const name=P[id].short;
   const f=compact?12:sky?13:d<27?14:12,l=f*name.length+24;
   const x=clamp(q.x,l/2,w-l/2),y=clamp(q.y,40,h-38);
   if(busy.some(b=>Math.abs(b.x-x)<(b.l+l)/2+3&&Math.abs(b.y-y)<29))continue;
   if(w<500&&y<158&&(x>w-90||x<124)&&!sky)continue;
   busy.push({x,y,l});labels.push({id,x,y,side:a.side});
   const top=y-13;
   pen.fillStyle=a.side?'#102f54ed':'#70241af2';pen.strokeStyle=a===follow?'#fff2a2':'#f3d797b8';pen.lineWidth=a===follow?2.5:1;
   pen.fillRect(x-l*.5,top,l,24);pen.strokeRect(x-l*.5,top,l,24);
   pen.beginPath();pen.moveTo(x-4,top+24);pen.lineTo(x+4,top+24);pen.lineTo(x,top+29);pen.closePath();pen.fillStyle='#ffeabd';pen.fill();
   pen.fillStyle='#fffae9';pen.font='bold '+f+'px serif';pen.fillText(name,x,top+10);
   pen.fillStyle='#1d1515';pen.fillRect(x-l/2+2,top+19,l-4,3);
   pen.fillStyle=a.side?'#6dd1ff':'#ff8056';pen.fillRect(x-l/2+2,top+19,(l-4)*a.hp/a.max,3)
 }
 pen.restore()
}
function particles(w,h){
 const pl=W.leader(st),s=st;
 pen.save();pen.lineCap='round';
 for(const f of s.fx){
  const a=f.age/f.life;
  const [x,y,d]=spot(f.x,f.z,1.24);
  if(d<1||x<-.1*w||x>w*1.1||y<0||y>h)continue;
  const k=h*r.f/r.h/d;
  if(f.kind==='spark'){
    pen.globalAlpha=1-a*a;pen.lineWidth=Math.min(3,k*.071);
    for(let i=0;i<9;i++){
       const t=i*2.39+f.x,v=k*(.37+a)*(.75+.29*cos(i*71)),dx=cos(t)*v,dy=sin(t)*v;
       pen.strokeStyle=i%2?'#ffbb54':'#ffffcb';pen.beginPath();pen.moveTo(x+dx*.3,y+dy*.3);pen.lineTo(x+dx,y+dy);pen.stroke()
    }
  }else if(f.kind==='skill'||f.kind==='rush'){
    pen.globalAlpha=1-a;circle(f.x,f.z,.7+(f.kind==='skill'?7:3)*a,'#ffe578',Math.max(1,(1-a)*9),.34);
    circle(f.x,f.z,.37+(f.kind==='skill'?7:3)*a,'#fff8d6',1,.39)
  }else{
    pen.globalAlpha=(1-a)*.94;
    for(let j=0;j<3;j++){
      const out=[];
      for(let i=0;i<18;i++){
        const b=f.yaw-1.59+a*1.8+i*.108,v=2.76+j*.12;
        out.push(spot(f.x+sin(b)*v,f.z+cos(b)*v,1.75+.44*cos(i*.18)-j*.066))
      }
      pen.strokeStyle=['#ffad46','#fff9d9','#fff8c299'][j];pen.lineWidth=j===1?3.8:1.7;path3d(out);
    }
  }
 }
 if(!camera.sky){
   for(const a of st.army)if(W.live(a)&&a.speed>.45){
      for(let j=0;j<4;j++){
        const t=(j*.25+s.seconds*1.72)%1,off=1.3+2.73*t;
        const [x,y,d]=spot(a.x-sin(a.yaw)*off+.34*sin(j*9.4),a.z-cos(a.yaw)*off,.24+.52*t);if(d<3)continue;
        pen.globalAlpha=.26*(1-t);pen.fillStyle='#ffe7b0';
        pen.beginPath();pen.arc(x,y,(.16+t*.66)*h/d,0,pi*2);pen.fill()
      }
   }
   if(pl.flash>0||pl.hp/pl.max<.22){
     pen.globalAlpha=Math.max(pl.flash*.65,(.15+.085*sin(s.seconds*4)));
     const rad=pen.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.37,w*.5,h*.5,Math.hypot(w,h)*.58);
     rad.addColorStop(0,'#c01b0b00');rad.addColorStop(1,'#ad1000');
     pen.fillStyle=rad;pen.fillRect(0,0,w,h)
   }
 }
 pen.restore()
}
function paint(){
 const a=W.leader(st),cam=camera,sky=cam.sky,w=root.clientWidth,h=root.clientHeight,portrait=w<h;
 if(!w||!h)return;
 const yaw=sky?st.side*pi:cam.yaw,pitch=sky?.926:cam.pitch;
 const f=sky?(portrait?.67:.876):portrait?.735:.975;
 const dist=sky?cam.alt*.744:9.4,eye=sky?cam.alt:4.25+(pitch-.187)*8.15;
 const x=sky?cam.x:a.x,z=sky?cam.z:a.z;
 const lift=sky?0:world.y(x,z);
 const jolt=(!sky&&a.flash>.7?.046*sin(st.seconds*62):0);
 r.start(x-dist*sin(yaw),eye+lift+jolt,z-dist*cos(yaw),yaw,pitch,f,sky?204:183,Scenery.skyColors[st.stage][3]);
 heavens(w,h,yaw);world.paint(r);
 for(const g of st.army)if(!g.wait){
   world.actor(r,g,a===g,sky,quality);
   for(const m of g.men)world.actor(r,m,false,sky,quality)
 }
 r.end();pen.clearRect(0,0,w,h);particles(w,h);signs(w,h);mini()
}
function frame(now){
 requestAnimationFrame(frame);
 const delta=last?Math.min((now-last)*.001,.14):0;last=now;
 if(modal.open){
  if(popName==='models'&&exhibit)exhibitFrame(delta);
  return
 }
 if(!phase())return;
 const t0=performance.now();
 acc+=delta*(camera.sky?.25:1);
 while(acc>=W.dt&&!st.end&&!st.council){
    W.tick(st,input());acc-=W.dt;
 }
 if(prefs.audio&&st.step>fxTick){
   const recent=st.fx.find(f=>f.age<(st.step-fxTick)*W.dt&&['clash','swing','rush','skill'].includes(f.kind));
   if(recent){
      if(recent.kind==='skill')sfx('drum');
      else if(recent.kind==='clash'){tone(380,.18,.082,0,62,'triangle');tone(1156,.19,.032,0,284)}
      else tone(238,.22,.048,0,63,'triangle')
   }
   if(W.leader(st).speed>.3&&Math.floor(st.step/5)>Math.floor(fxTick/5))tone(128,.15,.04,0,38);
   fxTick=st.step
 }
 if(st.step-uiStep>=3||uiStep<0||st.end){refresh();uiStep=st.step}
 paint();
 if(st.end){summary();return}
 if(st.council){save();council();return}
 if(st.step-savedAt>=150)save();
 if(prefs.quality==='auto'&&quality>.675){
   const cost=performance.now()-t0;slow=cost>39?slow+1:Math.max(0,slow-1);
   if(slow>=8){quality*=.815;size();slow=0}
 }
}
title();requestAnimationFrame(frame);
})();
