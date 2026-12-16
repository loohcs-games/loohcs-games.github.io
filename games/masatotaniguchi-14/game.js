'use strict';
const $=sel=>document.querySelector(sel);
const sym=(id,cl='')=>`<svg class="sym ${cl}" aria-hidden="true"><use href="#${id}"/></svg>`;
const btn=(action,body,cls='',attrs='')=>`<button type="button" class="${cls}" data-do="${action}" ${attrs}>${body}</button>`;
const ico=(a,id,label)=>btn(a,sym(id),'round',`title="${label}" aria-label="${label}"`);
const primary=(a,label,id='fan')=>btn(a,`<span>${sym(id)}${label}</span>`,'primary');
const pretty=n=>n.toLocaleString('ja-JP');
const $house=$('#house'),$view=$('#view'),$modal=$('#dialog'),$stage=$('#stage');
const R=Rhythm,storeKey='hanamichi-za-1';
const faces=['sakura','fox','tide','lion','lion','sakura'];
const names=['花の精','白狐','龍神','紅獅子','総踊り'];
let saved={},canStore=true;
try{saved=JSON.parse(localStorage.getItem(storeKey)||'{}')||{}}catch{canStore=false}
const options=Object.assign({music:76,effects:83,offset:0,speed:1,muted:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches},saved.options||{});
const data=R.merge({},saved.data);
const sound=new Orchestra(options);
let current=[0,1,2,3,4].includes(saved.song)?saved.song:0,level=saved.level??0;
if(current===4&&R.count(data)!==4)current=0;
let mode='home',requestNo=0,playing=null,lastResult=null,modalName='',noteTimer,previewOn=false;
function syncRecords(){
 try{R.merge(data,JSON.parse(localStorage.getItem(storeKey)||'{}')?.data)}catch{}
}
window.addEventListener('storage',e=>{
 if(e.key!==storeKey)return;
 syncRecords();if(mode==='select')fillChoices();
});
function persist(){
 syncRecords();
 try{localStorage.setItem(storeKey,JSON.stringify({options,data,song:current,level}))}catch{canStore=false}
}
function flash(text){
  const el=$('#toast');el.textContent=text;el.classList.add('visible');clearTimeout(noteTimer);
  noteTimer=setTimeout(()=>el.classList.remove('visible'),2150);
}
function bg(name){
  $('#backdrop').className=name;
  $house.dataset.art=name;
}
function shell(screen,art){
  mode=screen;$house.className=screen;bg(art);
  $view.hidden=screen==='game';$stage.hidden=screen!=='game';
  if($modal.open)$modal.close();modalName='';
  $('#toast').classList.remove('visible');
  if(playing){playing.destroy();playing=null}
  sound.cut();stopPreview();
  requestNo++;
  if(!options.reduced){
    const c=$('#curtain');c.classList.remove('lift');void c.offsetWidth;c.classList.add('lift');
  }
  $view.scrollTop=0;
}
function toolbar(){
 return `<div class="tools">${ico('audio',options.muted?'mute':'sound',options.muted?'音を出す':'消音する')}${ico('settings','gear','設定')}</div>`;
}
function soundButton(){
 const b=$('[data-do=audio]');if(!b)return;
 b.setAttribute('aria-label',b.title=options.muted?'音を出す':'消音する');
 b.innerHTML=sym(options.muted?'mute':'sound');
}
function home(){
 shell('home','lion');
 $view.innerHTML=`<header><div class="houseName">${sym('mon')}花道座</div>${toolbar()}</header>
 <section class="titleBlock">
   <div class="overline"><i></i>歌舞伎リズムゲーム<i></i></div>
   <h1><img src="title.webp" alt="見得拍子" draggable="false"><span class="seal" aria-hidden="true">花道</span></h1>
   <div class="startActions">
   ${primary('choose','演目を選ぶ')}
   <div class="under">${btn('practice',sym('wood')+'お稽古')}<b></b>${btn('help',sym('book')+'遊び方')}</div>
   </div>
 </section>`;
}
const countClear=()=>R.count(data);
const timeStr=s=>Math.floor(Math.round(s)/60)+'分'+(Math.round(s)%60)+'秒';
const duration=s=>Math.round(s)>=60?timeStr(s):Math.round(s)+'秒';
function choose(){
 shell('select',faces[current]);
 $view.innerHTML=`<header>${btn('home',sym('home')+'表紙','nav')}${toolbar()}</header>
 <section class="selection">
 <div class="heading"><h1>演目を選ぶ</h1>${btn('help',sym('book')+'遊び方','plain')}</div>
 <div id="titles"></div>
 <div class="level" id="level"></div>
 <div id="best"></div>
 <div class="actionRow">${btn('listen',sym('music')+'試聴','edge')}${primary('start','開演')}</div>
 </section>`;
 fillChoices();
}
function fillChoices(){
 bg(faces[current]);
 const cnt=countClear();
 $('#titles').innerHTML=Pieces.slice(0,5).map((p,i)=>{
   const locked=i===4&&cnt<4,cleared=R.cleared(data,i),mark=data[i+'-'+level];
   const fix=locked?`四幕クリアで解放　${cnt}/4`:`<span>${i===4?'100–156':p.cues[0][2]} BPM</span>${duration(p.duration)}`;
   const tag=locked?sym('lock'):mark?.score>=R.pass?`<strong class="stamp">${mark.full?'全':R.rank(mark.score)}</strong>`:cleared?sym('mon'):'';
   return btn('song'+i,`<span class="act">${R.acts[i]}</span><b>${R.titles[i]}</b><small>${fix}</small><i>${tag}</i>`,
      'song '+(locked?'locked':'')+(i===current?' picked':''),`aria-pressed="${i===current}" aria-disabled="${locked}"`);
 }).join('');
 $('#level').innerHTML=R.levels.map((l,z)=>btn('level'+z,l,level===z?'active':'',`aria-pressed="${level===z}"`)).join('');
 const record=data[current+'-'+level];
 $('#best').innerHTML=`<span>${R.chart(current,level).notes.length} 打　見得 ${Pieces[current].cues.length}回</span><span>自己ベスト　<b>${record?pretty(record.score):'—'}</b></span>`;
}
function showListen(){
 const b=$('[data-do=listen]');
 if(b)b.innerHTML=previewOn?sym('stop')+'停止':sym('music')+'試聴';
}
function stopPreview(){sound.stopPreview();previewOn=false;showListen()}
function listen(){
 if(previewOn){stopPreview();return}
 if(options.muted){options.muted=false;soundButton();sound.mix();persist()}
 if(options.music===0){flash('設定で楽曲の音量を上げてください');return}
 previewOn=true;showListen();
 sound.preview(current,()=>{previewOn=false;showListen()}).catch(()=>{stopPreview();flash('試聴を読み込めませんでした')});
}
function pop(id,heading,body,closed=true){
 modalName=id;
 $modal.innerHTML=`<div class="modalHead"><h2 id="heading">${heading}</h2>${closed?ico('close','close','閉じる'):''}</div><div class="body">${body}</div>`;
 if(!$modal.open)$modal.showModal();
 $modal.scrollTop=0;
}
function closePop(){
 if(modalName==='loading'){requestNo++;sound.cut()}
 if(modalName==='pause'){resume();return}
 if(modalName==='calibrate'){endCal();settings();return}
 if(mode==='game'&&playing?.paused){pauseMenu();return}
 $modal.close();modalName='';
}
const legend=(c,icon,head,body)=>`<div class="legend"><i class="${c}">${sym(icon)}</i><div><b>${head}</b><p>${body}</p></div></div>`;
function help(){
 stopPreview();
 pop('help','遊び方',`<p class="lede">印が下の輪に重なる瞬間、左右の打ち場をタップ。キーボードでも演奏できます。</p>
 ${legend('red','drum','朱の丸は左　鼓','左半分をタップ。PCは F または D。')}
 ${legend('blue','wood','藍の菱は右　ツケ','右半分をタップ。PCは J または K。')}
 ${legend('yellow','fan','金の扇は見得','左右どちらか一度で決まります。得点は通常の3倍。')}
 <p>帯が続く印は、帯の端が輪に着くまで長押し。「むずかしい」では左右の同時打ちも登場します。</p>
 <p>本番で空打ちをするとコンボが途切れ、持ち点から通常の一打の半分を引きます。満点は100万点。70万点で幕をクリア。四幕を制覇すると千秋楽の幕が開きます。失敗しても最後まで演奏できます。</p>
 <details><summary>歌舞伎の音と見得について</summary>
 <p>役者がぐっと動きを止めて見せ場を作る「見得」。その動きに合わせ、板に木を打ちつけて響かせる音が「ツケ」です。幕切れに細かく刻んでから大きな一打で決める演出を、ゲームの金の扇に取り入れました。</p>
 <p>演目・役者絵・楽曲は本作のための創作です。音は三味線や笛、鼓、ツケをイメージして合成しました。</p>
 <p class="sources">日本芸術文化振興会「歌舞伎への誘い」<br>${[['performance5','見得'],['music9','ツケ'],['music3','鳴物']].map(([path,title])=>`<a href="https://www2.ntj.jac.go.jp/unesco/kabuki/jp/production/${path}.html" target="_blank" rel="noopener noreferrer">${title}</a>`).join('　')}</p></details>
 ${mode==='game'?btn('close','休憩に戻る','edge wide'):primary('practice','お稽古を始める','wood')}`);
}
function settings(){
 stopPreview();
 const range=(k,l,min,max,step,suffix)=>`<label class="setting"><span>${l}<output id="out${k}">${options[k]}${suffix}</output></span><input type="range" data-setting="${k}" min="${min}" max="${max}" step="${step}" value="${options[k]}"></label>`;
 const check=(k,l)=>`<label class="check">${l}<input type="checkbox" data-setting="${k}" ${options[k]?'checked':''}></label>`;
 pop('settings','演奏の設定',`${check('muted','消音')}${range('music','楽曲',0,100,1,'%')}${range('effects','打音・効果音',0,100,1,'%')}
 ${range('speed','印の落下速度',.7,1.6,.1,' 倍')}${range('offset','判定の調整',-250,350,5,' ms')}
 <p class="fine">打音が遅れがちなら＋へ、早ければ−へ。曲の速さは変わりません。</p>
 ${btn('calibrate','音に合わせて自動調整','edge wide')}<p class="fine" id="calNotice" hidden></p>
 ${check('reduced','光と花吹雪を控えめにする')}
 <p class="fine">${canStore?'記録と設定はこのブラウザに保存されます。':'このブラウザでは記録を保存できません。'}</p>
 ${btn('close',mode==='game'?'休憩に戻る':'決定','edge wide')}`);
}
let calibration=null;
function endCal(){if(calibration){clearTimeout(calibration.timer);calibration=null;sound.cut()}}
async function calibrationStart(){
 if(options.muted||!options.effects){const note=$('#calNotice');note.textContent='消音を解除し、打音・効果音を上げてください。';note.hidden=false;return}
 pop('calibrate','判定の自動調整',`<p>拍子木の音に合わせて、下の扇を8回たたいてください。キーボードではスペースキーです。</p>
 ${btn('pulse',sym('fan')+'<span id="calCount">0 / 8</span>','tapCal')}<p class="fine" id="instruction">最初の数拍を聴いてからどうぞ。</p>`);
 try{
  await sound.open();await sound.buffer('tick');
  if(modalName!=='calibrate')return;
  const cal=calibration={start:sound.now+.44+sound.delay,beat:.75,hits:[],last:-1};
  function schedule(){
    if(calibration!==cal)return;
    for(let k=0;k<8;k++)sound.shot('tick',.92,cal.next+k*cal.beat-sound.now);
    cal.next+=8*cal.beat;
    cal.timer=setTimeout(schedule,Math.max(0,(cal.next-sound.now-.62)*1000));
  }
  cal.next=cal.start-sound.delay;schedule();
 }catch{settings();flash('音を再生できませんでした')}
}
function pulse(){
 const c=calibration;
 if(!c)return;
 const dt=sound.now-c.start,num=Math.round(dt/c.beat);
 if(num<=c.last)return;
 c.last=num;c.hits.push((dt-num*c.beat)*1000);
 $('#calCount').textContent=c.hits.length+' / 8';
 $('.tapCal').animate([{background:'#994126'},{background:'#212127'}],{duration:180});
 if(c.hits.length===8){
   const sorted=c.hits.slice().sort((a,b)=>a-b);
   const ms=Math.max(-250,Math.min(350,5*Math.round((sorted[3]+sorted[4])/10)));
   endCal();
   $('#instruction').textContent='中央のタイミングに合わせて '+ms+' ms に調整しました。';
   options.offset=ms;persist();$('#calCount').textContent=ms+' ms';
   $('.tapCal').disabled=true;$('.body').insertAdjacentHTML('beforeend',btn('close','設定に戻る','edge wide'));
 }
}
async function begin(i,d){
 stopPreview();endCal();sound.cut();
 const own=++requestNo;
 pop('loading',R.titles[i],`<div class="loading">${sym('fan')}音合わせ中</div>`+btn('close','中止','edge wide'),false);
 try{
   const buffer=await sound.prepare(Pieces[i].id);
   if(own!==requestNo)return;
   shell('game',faces[i]);
   const match=playing=new Stage(i,d,buffer);
   match.start();
   if(document.hidden)pause();
 }catch(err){
   if(own!==requestNo&&mode!=='game')return;
   console.error(err);
   pop('error','開演できませんでした',`<p>音の読み込みに失敗しました。通信を確認してから、もう一度お試しください。</p>${primary('retryLoad','もう一度','again')}${btn('choose','演目に戻る','edge wide')}`,false);
   lastResult={i,d};
 }
}
function pause(){
 if(!playing||playing.paused||mode!=='game')return;
 playing.pause();pauseMenu();
}
function pauseMenu(){
 pop('pause','幕間',`<p class="pauseTitle">${R.titles[playing.i]}　${playing.i===5?'練習':R.levels[playing.d]}</p>
 ${primary('resume','演奏を続ける','play')}
 <div class="pair">${btn('restart',sym('again')+'やり直す','edge')}${btn('settings',sym('gear')+'設定','edge')}</div>
 <div class="pair">${btn('help',sym('book')+'遊び方','edge')}${btn('choose','演目に戻る','edge')}</div>`,false);
}
async function resume(){
 if(!playing)return;
 try{await sound.open();if(!playing||mode!=='game'||document.hidden)return;
 $modal.close();modalName='';playing.resume();
 }catch{flash('画面をタップして再開してください')}
}
function finish(i,d,result){
 syncRecords();lastResult={i,d,result};
 const practice=i===5,early=countClear(),prev=data[i+'-'+d]?.score||0;
 R.save(data,i,d,result);persist();
 shell('result',faces[i]);sound.shot('clap',result.clear?.67:.27);
 if(result.clear)sound.shot('call',.6,.32);
 const next=i===3&&countClear()<4?[0,1,2,3].find(j=>!R.cleared(data,j)):i+1;
 const message=practice?'本番の記録には残りません':!canStore?'記録はこの画面を閉じるまでです':early!==4&&countClear()===4?'千秋楽「百花繚乱」が開幕！':result.full?'全打成功！　お見事！':result.clear?'幕をクリアしました':'70万点で幕をクリア';
 const delta=result.bias>20?'やや遅め':result.bias< -20?'やや早め':'ぴったり';
 const info=practice?(result.mie?'見得が決まりました。本番に挑戦しましょう。':'金の扇は、輪に重なるまで待って一打。'):result.hits[3]===result.hits.reduce((a,b)=>a+b)?'印が輪に重なったらタップ。お稽古で試せます。':`打つタイミングは${delta}（${result.bias>0?'+':''}${result.bias} ms）`;
 $view.innerHTML=`<header>${btn('home',sym('home')+'表紙','nav')}${toolbar()}</header>
 <section class="results">
 <div class="overline"><i></i>${practice?'稽古の成果':'終演'}<i></i></div>
 <h1>${R.titles[i]} <small>${practice?'':R.levels[d]}</small></h1>
 <div class="total"><div><span>得点 ${!practice&&prev<result.score?'　自己ベスト更新':''}</span><b>${pretty(result.score)}</b></div><strong class="rank ${result.clear?'':'dim'}">${result.grade}</strong></div>
 <div class="verdict">${message}</div>
 <div class="hits">${R.forms.map((f,n)=>`<div><small>${f}</small><b>${result.hits[n]}</b></div>`).join('')}</div>
 <div class="more"><span>最大コンボ <b>${result.combo}</b></span><span>見得 <b>${result.mie} / ${result.mies}</b></span></div>
 <div class="timing">${result.extra?'空打ち '+result.extra+'回　':''}${info}</div>
 ${practice?primary('choose','演目を選ぶ'):result.clear&&i<4?primary('next',next===4?'千秋楽へ':'次の演目へ'):primary('retry','もう一度','again')}
 <div class="under">${practice||result.clear&&i<4?btn('retry',sym('again')+'もう一度'):btn('practice',sym('wood')+'お稽古')}<b></b>${btn(practice?'home':'choose',practice?'表紙に戻る':'演目を選ぶ')}</div>
 </section>`;
 lastResult.next=next;
}
function act(action){
 if(!action)return;
 if(action.startsWith('song')){
   const i=Number(action.at(-1));
   if(i===4&&countClear()<4){flash('難易度を問わず、各幕で70万点を取ると解放されます');return}
   const auto=previewOn;stopPreview();current=i;persist();fillChoices();
   if(auto)listen();else sound.call('wood');return;
 }
 if(action.startsWith('level')){level=Number(action.at(-1));persist();fillChoices();sound.call('drum');return}
 switch(action){
   case 'audio':options.muted=!options.muted;soundButton();sound.mix();persist();if(!options.muted)sound.call();else stopPreview();break;
   case 'home':home();break;
   case 'choose':choose();sound.call();break;
   case 'help':help();break;
   case 'settings':settings();break;
   case 'calibrate':calibrationStart();break;
   case 'close':closePop();break;
   case 'listen':listen();break;
   case 'practice':begin(5,0);break;
   case 'start':begin(current,level);break;
   case 'pause':pause();break;
   case 'resume':resume();break;
   case 'restart':begin(playing.i,playing.d);break;
   case 'retry':case 'retryLoad':begin(lastResult.i,lastResult.d);break;
   case 'next':current=lastResult.next;persist();choose();break;
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled)return;
 if(b.dataset.do==='pulse'){if(!e.detail)pulse();return}
 act(b.dataset.do);
});
document.addEventListener('pointerdown',e=>{if(e.target.closest('[data-do=pulse]')){e.preventDefault();pulse()}});
$modal.addEventListener('cancel',e=>{e.preventDefault();if(modalName!=='loading'&&modalName!=='error')closePop()});
$modal.addEventListener('input',e=>{
 const t=e.target,k=t.dataset.setting;if(!k)return;
 options[k]=t.type==='checkbox'?t.checked:Number(t.value);
 if(t.type!=='checkbox')$('#out'+k).textContent=options[k]+(k==='speed'?' 倍':k==='offset'?' ms':'%');
 document.body.classList.toggle('quiet',options.reduced);
 sound.mix();soundButton();persist();
});
$modal.addEventListener('change',e=>{if(e.target.dataset.setting==='effects')sound.call('drum')});
const keys={KeyF:0,KeyD:0,ArrowLeft:0,KeyJ:1,KeyK:1,ArrowRight:1};
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if($modal.open){
   if(modalName==='calibrate'&&e.code==='Space'&&calibration){e.preventDefault();if(!e.repeat)pulse()}
   else if(modalName==='pause'&&e.code==='Space'){e.preventDefault();if(!e.repeat)resume()}
   return;
 }
 if(mode!=='game'||!playing)return;
 if(e.code==='Escape'||e.code==='Space'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
 if(e.code in keys){e.preventDefault();if(!e.repeat)playing.input(keys[e.code],e.code)}
});
document.addEventListener('keyup',e=>{if(e.code in keys)playing?.release(e.code)});
const pads=$('#keys');
pads.addEventListener('pointerdown',e=>{
 if(!playing||e.button!==0)return;
 const which=e.target.closest('[data-pad]');if(!which)return;
 e.preventDefault();
 if(pads.setPointerCapture)try{pads.setPointerCapture(e.pointerId)}catch{}
 playing.input(Number(which.dataset.pad),e.pointerId);
});
for(const kind of ['pointerup','pointercancel','lostpointercapture'])pads.addEventListener(kind,e=>playing?.release(e.pointerId));
pads.addEventListener('click',e=>{if(e.detail===0&&playing&&e.target.closest('[data-pad]')){
 const a=+e.target.closest('[data-pad]').dataset.pad;playing.input(a,'a11y');playing.release('a11y')
}});
window.addEventListener('blur',()=>{pause();if(calibration)closePop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopPreview();pause();if(calibration)closePop()}});
window.addEventListener('pagehide',()=>{stopPreview();pause();sound.cut()});
window.addEventListener('resize',()=>playing?.resize());
document.body.classList.toggle('quiet',options.reduced);home();decorations();
