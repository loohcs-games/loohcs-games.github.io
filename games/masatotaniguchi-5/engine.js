'use strict';
const $=s=>document.querySelector(s), room=$('#room'),screenEl=$('#screen'), c=screenEl.getContext('2d'), factories={};
const PI=Math.PI, TAU=2*PI, {abs,sin,cos,atan2,hypot,min,max,floor,round,ceil,sqrt}=Math;
const clamp=(v,a,b)=>max(a,min(v,b)),rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[floor(Math.random()*a.length)],dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const saveKey='jubangai-arcade-1';let records={};
try{records=JSON.parse(localStorage.getItem(saveKey))||{}}catch{}
function remember(){try{localStorage.setItem(saveKey,JSON.stringify(records))}catch{}}
let game=null,selected=null,mode='home',variant=0,clock=0,fx=[],shake=0,hitStop=0;
let keys={},touches=new Map(),pressed={},pad={x:0,y:0};
function resetInput(){keys={};pressed={};touches.clear();pad={x:0,y:0};document.querySelectorAll('.held').forEach(el=>el.classList.remove('held'))}
const down=k=>!!(keys[k]||[...touches.values()].includes(k)),tap=k=>!!pressed[k];
function axis(){let x=+down('r')-down('l')+pad.x,y=+down('d')-down('u')+pad.y,n=max(1,hypot(x,y));return{x:x/n,y:y/n}}
const keymap={KeyW:'u',KeyA:'l',KeyS:'d',KeyD:'r',ArrowLeft:'l',ArrowUp:'u',ArrowRight:'r',ArrowDown:'d',KeyZ:'z',KeyX:'x',KeyC:'c',KeyV:'v',Space:'z'};
let ac,sound=records.sound===true,musicStep=0,beat=0;
function wake(){if(!sound)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}}
function tone(hz=520,duration=.1,end=hz,type='square',amp=.055,wait=0){
 if(!ac||!sound||!hz)return;
 let t=ac.currentTime+wait,o=ac.createOscillator(),g=ac.createGain();
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(max(1,end),t+duration);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+duration+.01)
}
function chord(win=true){(win?[392,494,587,784,988]:[330,311,247,185]).forEach((f,i)=>tone(f,.27,f,'triangle',.19,i*.095))}
function music(dt){
 if(!sound||!ac||((beat-=dt)>0))return;
 const i=selected.i,n=musicStep++%32,calm=[0,3,7,9].includes(i);
 beat=calm?.235:.155;const root=[110,130.81,146.83,98,123.47,110,123.47,146.83,130.81,110][i], scale=calm?[0,3,5,7,10,12,15]:[0,2,4,7,9,12,14];
 let p=[0,2,4,6,5,4,6,3,4,2,3,1,2,1,0,3];
 if(n%4===0){let f=root*2**([0,-5,-2,-7][floor(n/8)]/12);tone(f,beat*3,f,'triangle',.075)}
 if((n+i)%3!==0){let f=2*root*2**(scale[p[(n+i*3)%16]]/12);tone(f,beat*1.35,f,calm?'sine':'triangle',.037)}
}
const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))};
function circle(x,y,r,col,stroke='',w=2){if(r<=0)return;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}}
function ellipse(x,y,a,b,col){c.beginPath();c.ellipse(x,y,max(a,0),max(b,0),0,0,TAU);c.fillStyle=col;c.fill()}
function poly(points,col,stroke='',w=2){c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function line(x,y,X,Y,col,w=3){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function arc(x,y,r,a,b,col,w){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function label(str,x,y,size=24,col='white',align='center',outline='#13142c',maxWidth=795){
 c.font='900 '+size+'px system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';
 if(outline){c.strokeStyle=outline;c.lineWidth=max(3,size*.16);c.strokeText(str,x,y,maxWidth)}
 c.fillStyle=col;c.fillText(str,x,y,maxWidth)
}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function bar(x,y,w,h,val,fill='#7ef0b3',bg='#191534'){rect(x-2,y-2,w+4,h+4,bg);rect(x,y,w*clamp(val,0,1),h,fill);rect(x,y,w*clamp(val,0,1),h*.25,'#ffffff69')}
function star(x,y,r,col,n=5){poly(Array.from({length:n*2},(_,i)=>[x+sin(PI*i/n)*r*(i%2?.49:1),y-cos(PI*i/n)*r*(i%2?.49:1)]),col)}
function ring(x,y,r,col='#fff',t=.4){fx.push({x,y,r,col,t,max:t})}
function show(txt,x=400,y=90,col='#ffde6d',size=28,t=1){fx.push({txt,x,y,col,size,t,max:t})}
function burst(x,y,col='#ffe475',n=10,v=140){for(let i=0;i<n;i++){let a=rand(0,TAU),u=rand(.2,1)*v;fx.push({x,y,vx:cos(a)*u,vy:sin(a)*u,col,size:rand(3,9),t:rand(.15,.5),max:.5})}}
function impact(f=4,t=0){shake=max(shake,f);hitStop=max(hitStop,t)}
function updateFx(dt){
 shake=max(0,shake-33*dt);
 for(const f of fx){f.t-=dt;if(f.txt)f.y-=24*dt;else if(!f.r){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=300*dt}}
 fx=fx.filter(f=>f.t>0)
}
function paintFx(){for(const f of fx){c.globalAlpha=min(1,2*f.t/f.max);if(f.txt)label(f.txt,f.x,f.y,f.size,f.col);else if(f.r)arc(f.x,f.y,f.r*(1-f.t/f.max),0,TAU,f.col,5*f.t/f.max);else rect(f.x,f.y,f.size,f.size,f.col)}c.globalAlpha=1}
function setText(id,str){let el=$(id);if(el.textContent!==str)el.textContent=str}
function hint(str){setText('#hint',str)}
let lastHud='';
function hud(...parts){let s=parts.map((v,i)=>i===0?'<b>'+v+'</b>':'<span>'+v+'</span>').join('');if(s!==lastHud){$('#hud').innerHTML=s;lastHud=s}}
function menu(items,msg=''){
 const panel=$('#panel');panel.replaceChildren();
 if(msg){let div=document.createElement('div');div.className='line';div.textContent=msg;panel.append(div)}
 for(let [name,cb,hot=false,disabled=false] of items){
  let btn=document.createElement('button');btn.className=hot?'primary':'';btn.textContent=name;btn.disabled=disabled;
  btn.onclick=()=>{if(mode!=='play')return;tone(435,.06,610);cb()};panel.append(btn)
 }
}
function controls(def){
 const holder=$('#controls');holder.replaceChildren();if(!def)return;
 function make(parent,key,name,cls){
  let b=document.createElement('button');b.className=cls;b.innerHTML='<kbd>'+key.toUpperCase()+'</kbd>'+name;
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,key);pressed[key]=true;b.classList.add('held')};
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{touches.delete(e.pointerId);if(!down(key))b.classList.remove('held')};
  parent.append(b)
 }
 if(def[0]==='stick'){
  let b=document.createElement('div');b.className='stick';b.setAttribute('aria-label','移動パッド');holder.append(b);
  let id=null;b.onpointermove=e=>{if(e.pointerId!==id)return;let r=b.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,n=max(.22,hypot(x,y));pad={x:x/n,y:y/n};b.style.setProperty('--dx',pad.x*r.width*.24+'px');b.style.setProperty('--dy',pad.y*r.width*.24+'px')};
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(id=e.pointerId);b.onpointermove(e)};
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{if(id===e.pointerId){id=null;pad={x:0,y:0};b.removeAttribute('style')}}
 }else{
  let p=document.createElement('div');p.className='pad';holder.append(p);
  make(p,'l','◀','move');make(p,'r','▶','move');p.children[0].firstChild.textContent='A';p.children[1].firstChild.textContent='D'
 }
 let k=document.createElement('div');k.className='keys';holder.append(k);
 def.slice(1).forEach((name,i)=>make(k,'zxcv'[i],name,'act'+i))
}
function finish(win,score,message){
 if(mode!=='play')return;
 let id=selected.id,r=records[id]||{};score=max(0,floor(score));let best=score>(r.best||0);
 records[id]={best:max(score,r.best||0),cleared:r.cleared||win,plays:(r.plays||0)+1};
 if(win&&selected.options){records[id].wins=[...new Set([...(r.wins||[]),variant])]}else records[id].wins=r.wins||[];
 remember();resetInput();chord(win);present(win?'won':'lost',message,score,best)
}
let prev=0,elapsed=0;
function frame(ms){
 let t=min(.1,(ms-prev)*.001);prev=ms;
 if(mode==='play'&&game){
  elapsed+=t;
  while(elapsed>=1/60&&mode==='play'){
   elapsed-=1/60;if(hitStop>0){hitStop-=1/60;continue}
   clock+=1/60;updateFx(1/60);music(1/60);game.update?.(1/60);pressed={}
  }
  if(mode==='play'){c.save();if(shake)c.translate(rand(-shake,shake),rand(-shake,shake));game.draw();paintFx();c.restore()}
 }
 requestAnimationFrame(frame)
}

function actionLabel(i,txt){
 let el=$('#controls .act'+i);
 if(el?.lastChild&&el.lastChild.textContent!==txt)el.lastChild.textContent=txt
}

'use strict';
function logo(){
 let mark=$('#mark');
 let a=['M7 0h4v6h6v4h-6v7H7v-7H0V6h7z',
 'M1 1l15-1v2L10 3v2h2l1-2h3l-1 2h2v2h-4l4 2v2l-2-1v7H2v-7l-2 1V9l4-2H0V5h2L1 3h3l1 2h2V3H1zM5 11v1h2v-1zm5 0v1h2v-1zm-5 3v1h2v-1zm5 0v1h2v-1zM5 9h7l-2-2v1H7V7z',
 'M2 0h3L3 4 0 6V3zM3 5h2L4 8v9H1v-6H0V8zM7 0h3v2h2v2h-2v1h2v2H5V5h2V4H5V2h2zM7 8h3v1h2v2h-2v2l2-.4V15l-7 1v-3h2v-2H5V9h2zM13 1h4v3h-4zM13 5h4v3h-1v9h-5v-2h2z',
 'M0 1h17v5l-4 5H9l4-6H0z M6 6h4v4l-4 7H1l5-8z',
 'M1 6h15v4H1z','M4 0h4L7 3h10v4h-4v4l-5 6H3l6-7V7H5l-2 3h-4z',
 'M1 6h15v4H1z','M2 0h4v6l10 4v4L6 10v7H2zM10 0h2v4h-2zM14 0h2v4h-2z'];
 let paths=(fill,weight,y)=>a.map((d,i)=>'<path transform="translate('+(2+i*19)+' '+y+')" fill-rule="evenodd" fill="'+(fill||(i<3?'url(#gold)':'url(#ice)'))+'" stroke="'+(fill||'none')+'" stroke-width="'+weight+'" d="'+d+'"/>').join('');
 mark.innerHTML='<defs><linearGradient id="gold" x2="0%" y2="100%"><stop stop-color="#fff8ae"/><stop offset=".47" stop-color="#ffdb46"/><stop offset=".48" stop-color="#ffb328"/><stop offset="1" stop-color="#ff9726"/></linearGradient><linearGradient id="ice" x2="0%" y2="100%"><stop stop-color="#fff"/><stop offset=".55" stop-color="#fffdeb"/><stop offset=".56" stop-color="#95ecff"/><stop offset="1" stop-color="#78e7ff"/></linearGradient></defs>'+paths('#160c2a',3.2,6)+paths('#160c2a',3.2,2)+paths('#f44676',.45,5)+paths('#702668',.45,3.65)+paths('',0,2)
}
function skyline(){
 let el=$('#sky'),g=el.getContext('2d'),w=el.width=round(el.clientWidth/(el.clientWidth<660?2:3)),h=el.height=80,R=rng(66);
 let grad=g.createLinearGradient(0,0,0,h);['#100c30','#292065','#8f408f','#f6658c','#ffb274'].forEach((k,i)=>grad.addColorStop(i/4,k));
 const b=(x,y,s,v,col)=>{g.fillStyle=col;g.fillRect(floor(x),floor(y),floor(s),floor(v))};
 b(0,0,w,h,grad);
 for(let i=0;i<w*.38;i++){let x=R()*w,y=R()*46;b(x,y,1,1,'#ffdfce');if(i%11===0){b(x-1,y,3,1,'#ffcbe7');b(x,y-1,1,3,'#ffcbe7')}}
 for(let j=0;j<5;j++){let x=R()*w,y=R()*24;for(let i=0;i<12;i++)b(x+i*2,y-i,2,1,'rgba(189,194,255,'+(1-i/12)+')')}
 let sx=w*.846;for(let i=-14;i<=14;i++){let r=sqrt(207-i*i);if(i<2||i%3)b(sx-r,37+i,2*r,1,i<0?'#ffeb99':'#ffb06c')}
 for(let i=0;i<60;i++)b(R()*w,33+R()*25,5+R()*28,1+R()*3,'#fa92a34d');
 for(let j=0;j<3;j++){
  for(let x=-5;x<w;){let width=floor(6+R()*12),k=abs(x/w-.5)*2,y=floor(68+j*5-R()*(8+k*25)-k*12);
   if(j===2&&k>.8)y-=12;
   let color=['#6b377b','#342352','#181536'][j];b(x,y,width,80-y,color);b(x+2,y-2,width-5,2,color);
   if(R()>.56){b(x+3,y-9,1,10,color);b(x+3,y-10,1,1,'#ff7085')}
   for(let a=2;a<width-1;a+=3)for(let l=y+2;l<77;l+=4)if(R()>.6)b(x+a,l,1+round(R()),2,R()>.6?'#8d79e4':'#ffc07a');
   if(j&&k>.48&&R()>.3){let neon=R()>.5?'#fa6faf':'#45e6de';b(x-1,y+3,5,16,neon);b(x,y+4,3,14,color);for(let v=0;v<3;v++){b(x,y+5+v*4,3,1,neon);b(x+1,y+6+v*4,1,2,neon)}}
   x+=width+floor(R()*3)
  }
 }
 b(0,77,w,3,'#110e29')
}
const ink='#1a1833',palette={k:ink,w:'#fff7e6',g:'#72f0ce',l:'#b1ed76',b:'#4381b7',s:'#815574',r:'#ef515c',t:'#b0663e',o:'#ff993c',y:'#ffe471',m:'#ccdaf6',v:'#9558cc',p:'#ff9db9',a:'#774334',n:'#4d4867'};
const sprites={
 fox:['.k...k....','.kok.kok..','.kyoookk..','.koobbbbk.','.kogggbgk.','.kttttttk.','..kowkwkk.','..kwwwwk..','rrkrrrrkk.','.kkooooykk','wokobyyttk','.tkkbbkk..','..ktkkktk.'],
 lulu:['..kk...kk..','.kwpk.kpwk.','.kwpk.kpwk.','..kwwwwwk..','.kwwwywwwk.','.kwbwwwbwk.','kkwkwpwkwkk','kgmpwwwpmgk','.kggwwwggk.','..kkwwwkk..','..kwkkkwk..'],
 drone:['...r.r...','..kkkkk..','.knmmmnk.','knkkkkknk','kkrwwrrkk','knkkkkknk','.knmmmnk.','..kkykk..','...o.o...'],
 bear:['......lk...','...klklk...','....kgk....','.kk.kkk.kk.','kypkoookpyk','.kooyyyook.','.kakawakak.','.kwkwawkwk.','..kwwwowk..','..kooyookak','..ktwwotkko','...kk.kk...'],
 human:['....kkk....','...kyyyk...','..kyyyyok..','.kyyrrryyk.','kkkyyyyokkk','..ktwkwkk..','..ktwwwwk..','...krrrkk..','..kgbbbkgk.','..ktbybktk.','...kbbbk...','...kakak...'],
 mask:['k...k...k','ky.kyk.yk','kwkkkkkwk','kmwwwwwmk','kkrrkrrkk','.kmrwrmk.','..kkvkk..','.kknvnkk.','.kk.k.kk.'],
 gem:['...kk...','..kwyk..','.kyyyok.','kyyyootk','.kyoook.','..kotk..','...kk...'],
 tree:['....k....','...klk...','..kllgk..','.kllgggk.','..klggk..','.kglgggk.','klgggggbk','.kkkkkkk.','...ktk...','...kak...'],
 house:['....k....','...krk...','..krrrk..','.korrark.','krrrrrark','.kwwwwwk.','.kwbkwwk.','.kwbkwyk.','.kkkkkkk.'],
 crab:['.kk...kk.','kork.krok','krrkkkrrk','.kwwowwk.','..kkokk..','kkrooorkk','.krooork.','k.kkkkk.k']
};
const spriteCache=new Map();
function sprite(id,x,y,s=4,flip=1,colors={}){
 let rows=sprites[id],key=id+JSON.stringify(colors),img=spriteCache.get(key);
 if(!img){
  img=document.createElement('canvas');img.width=max(...rows.map(a=>a.length));img.height=rows.length;let ctx=img.getContext('2d');
  rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='.'){ctx.fillStyle=colors[v]||palette[v]||ink;ctx.fillRect(i,j,1,1)}}));spriteCache.set(key,img)
 }
 c.save();c.translate(round(x),round(y));c.scale(flip,1);c.drawImage(img,-round(img.width*s/2),-round(img.height*s/2),round(img.width*s),round(img.height*s));c.restore()
}
function mountains(y,offset,dye='#55466d',step=116){
 for(let i=-1;i<=ceil(800/step)+1;i++){let x=i*step-offset%step,k=i+floor(offset/step),h=44+34*sin(k*9);
 poly([[x-step,y],[x,y-h],[x+step,y]],dye);poly([[x,y-h],[x+step*.8,y],[x+step*.22,y]],'#1a143320')}
}
function clouds(dx,shade='#fffcf7db'){
 for(let i=0;i<11;i++){let x=((i*164-dx)%1060+1060)%1060-130,y=42+(i*83)%182;
 rect(x,y,108,9,shade);rect(x+15,y-10,65,10,shade);rect(x+33,y-18,30,8,shade)}
}
function town(y,offset,col,light,seed=99){
 let R=rng(seed);for(let i=-1;i<=17;i++){let x=i*52-offset%52,h=24+floor(117*R());rect(x,y-h,49,h,col);rect(x+6,y-h-6,29,6,col);if(R()>.65)rect(x+14,y-h-24,3,24,col);
 for(let j=8;j<h;j+=14)for(let k=6;k<45;k+=12)if(R()>.5)rect(x+k,y-h+j,6,6,light)}
}

'use strict';
function pointTo(x,y,col='#fff39b'){
 let dx=x-400,dy=y-240,k=max(abs(dx)/362,abs(dy)/204);
 if(k<1)return;
 c.save();c.translate(400+dx/k,240+dy/k);c.rotate(atan2(dy,dx));poly([[18,0],[-10,12],[-5,0],[-10,-12]],col,ink,3);c.restore()
}
function walk(p,dt,v,W,H){
 let a=axis();if(abs(a.x)+abs(a.y)>.1){p.dir=atan2(a.y,a.x);if(a.x)p.face=Math.sign(a.x)}
 p.x=clamp(p.x+a.x*v*dt,22,W-22);p.y=clamp(p.y+a.y*v*dt,24,H-24)
}
function ringLocal(x,y,r,col){arc(x,y,r,0,TAU,col,3)}
