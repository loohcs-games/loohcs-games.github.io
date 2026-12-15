// ===== 音楽と効果音（すべてその場で合成） =====
const AU_KEY='amurru-audio';
const AU={ ctx:null, bgm:null, sfxG:null, vol:{ bgm:0.5, sfx:0.6 }, cur:null, want:null, step:0, next:0, lastBlip:0 };
try{ Object.assign(AU.vol, JSON.parse(localStorage.getItem(AU_KEY)||'{}')); }catch(e){}
const mtof=m=>440*Math.pow(2,(m-69)/12);
const SCALES={ hijaz:[0,1,4,5,7,8,10], phrygian:[0,1,3,5,7,8,10], dorian:[0,2,3,5,7,9,10], penta:[0,2,3,7,8], aeolian:[0,2,3,5,7,8,10] };
// 曲：音階・主音・速さ・旋律の楽器・太鼓の型（D=低い打音 t=高い打音）
const TRACKS={
  title:  { scale:'hijaz',   root:62, bpm:76,  lead:'flute', drum:'D.......t.......', seed:11, density:0.55, drone:true },
  town:   { scale:'dorian',  root:62, bpm:100, lead:'lyre',  drum:'D..t..t.D..t.t..', seed:23, density:0.7,  drone:false },
  field:  { scale:'phrygian',root:64, bpm:84,  lead:'flute', drum:'D.......D...t...', seed:37, density:0.5,  drone:true },
  voyage: { scale:'penta',   root:60, bpm:70,  lead:'lyre',  drum:'................', seed:41, density:0.45, drone:true, arp:true },
  palace: { scale:'hijaz',   root:60, bpm:66,  lead:'flute', drum:'D.......D.......', seed:53, density:0.5,  drone:true, lyre2:true },
  battle: { scale:'hijaz',   root:64, bpm:138, lead:'lyre',  drum:'D.tDt.t.D.tDttDt', seed:67, density:0.85, drone:true },
};
function auInit(){
  if(AU.ctx){ if(AU.ctx.state==='suspended') AU.ctx.resume(); return; }
  const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
  AU.ctx=new AC(); AU.bgm=AU.ctx.createGain(); AU.sfxG=AU.ctx.createGain();
  AU.bgm.connect(AU.ctx.destination); AU.sfxG.connect(AU.ctx.destination); auApplyVol();
  AU.noise=AU.ctx.createBuffer(1,AU.ctx.sampleRate*0.5,AU.ctx.sampleRate); const d=AU.noise.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  setInterval(auSchedule,90);
}
function auApplyVol(){ if(!AU.ctx) return; AU.bgm.gain.value=AU.vol.bgm*0.35; AU.sfxG.gain.value=AU.vol.sfx*0.5; }
function auSetVol(k,v){ AU.vol[k]=+v; auApplyVol(); try{ localStorage.setItem(AU_KEY,JSON.stringify(AU.vol)); }catch(e){} }
addEventListener('keydown',auInit); addEventListener('pointerdown',auInit);

// ---- 楽器 ----
function env(g,t,a,peak,dec){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+dec); }
function lyre(out,t,f,dur,v){ const c=AU.ctx, g=c.createGain(), lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(f*6,t); lp.frequency.exponentialRampToValueAtTime(f*1.5,t+dur);
  for(const [type,mul,det] of [['triangle',1,0],['sawtooth',1,7],['sine',2,0]]){ const o=c.createOscillator(); o.type=type; o.frequency.value=f*mul; o.detune.value=det; const og=c.createGain(); og.gain.value=type==='sawtooth'?0.25:type==='sine'?0.15:0.6; o.connect(og); og.connect(lp); o.start(t); o.stop(t+dur*1.6+0.05); }
  lp.connect(g); g.connect(out); env(g,t,0.004,v,dur*1.5); }
function flute(out,t,f,dur,v){ const c=AU.ctx, o=c.createOscillator(), g=c.createGain(), lfo=c.createOscillator(), lg=c.createGain();
  o.type='sine'; o.frequency.value=f; lfo.frequency.value=5.2; lg.gain.value=f*0.006; lfo.connect(lg); lg.connect(o.frequency);
  const o2=c.createOscillator(); o2.type='triangle'; o2.frequency.value=f*2; const g2=c.createGain(); g2.gain.value=0.12; o2.connect(g2); g2.connect(g);
  o.connect(g); g.connect(out); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+0.06); g.gain.setValueAtTime(v*0.85,t+Math.max(0.07,dur-0.08)); g.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.12);
  for(const x of [o,o2,lfo]){ x.start(t); x.stop(t+dur+0.15); }
  // 息の音
  const n=c.createBufferSource(); n.buffer=AU.noise; const bp=c.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=f*2; bp.Q.value=2; const ng=c.createGain(); n.connect(bp); bp.connect(ng); ng.connect(out); env(ng,t,0.02,v*0.08,0.12); n.start(t); n.stop(t+0.2); }
function drone(out,t,f,dur,v){ const c=AU.ctx, g=c.createGain(), lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=f*3;
  for(const m of [1,1.5]){ const o=c.createOscillator(); o.type='sawtooth'; o.frequency.value=f*m; o.detune.value=m===1?-4:3; o.connect(lp); o.start(t); o.stop(t+dur+0.3); }
  lp.connect(g); g.connect(out); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+0.4); g.gain.setValueAtTime(v,t+dur-0.2); g.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.25); }
function drum(out,t,kind,v){ const c=AU.ctx;
  if(kind==='D'){ const o=c.createOscillator(), g=c.createGain(); o.type='sine'; o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(55,t+0.18); o.connect(g); g.connect(out); env(g,t,0.003,v,0.25); o.start(t); o.stop(t+0.3); }
  const n=c.createBufferSource(); n.buffer=AU.noise; const f=c.createBiquadFilter(); f.type='bandpass'; f.frequency.value=kind==='D'?400:2200; f.Q.value=kind==='D'?1:3; const g=c.createGain();
  n.connect(f); f.connect(g); g.connect(out); env(g,t,0.002,kind==='D'?v*0.4:v*0.5,kind==='D'?0.08:0.05); n.start(t); n.stop(t+0.15); }

// ---- 旋律をつくる（決まった種から） ----
function rng(seed){ let s=seed>>>0||1; return ()=>{ s^=s<<13; s^=s>>>17; s^=s<<5; return (s>>>0)/4294967296; }; }
function makeMelody(T){
  if(T.mel) return T.mel; const r=rng(T.seed), sc=SCALES[T.scale], half=[]; let deg=0;
  for(let i=0;i<32;i++){ const strong=i%4===0;
    if(r()<(strong?0.95:T.density)){ deg+=Math.round((r()-0.5)*4); deg=Math.max(-2,Math.min(9,deg)); if(i%16===15) deg=0; half.push(deg); } else half.push(null); }
  const mel=[...half, ...half.map((d,i)=>d===null?null:(i>=24? (i===31?0:d+(r()<0.4?1:0)) : d))];
  mel[63]=0; T.mel=mel; return mel; }
function degToMidi(T,d){ const sc=SCALES[T.scale], n=sc.length, o=Math.floor(d/n), k=((d%n)+n)%n; return T.root+o*12+sc[k]; }

// ---- 鳴らす予定を組む ----
function auSchedule(){
  if(!AU.ctx||AU.ctx.state!=='running') return;
  const c=AU.ctx;
  if(AU.want!==AU.cur){ AU.cur=AU.want; AU.step=0; AU.next=c.currentTime+0.15; }
  const T=TRACKS[AU.cur]; if(!T||AU.vol.bgm<=0) return;
  const sp=60/T.bpm/2, mel=makeMelody(T);
  while(AU.next<c.currentTime+0.35){
    const t=AU.next, i=AU.step%64, d=mel[i];
    if(d!==null){ const f=mtof(degToMidi(T,d)); let len=1; while(len<4&&mel[(i+len)%64]===null) len++;
      if(T.lead==='flute') flute(AU.bgm,t,f,sp*len*0.95,0.22); else lyre(AU.bgm,t,f,sp*Math.min(len,2),0.28);
      if(T.lyre2&&i%4===0) lyre(AU.bgm,t,f/2,sp*2,0.14); }
    if(T.arp&&i%2===0){ const a=[0,2,4,2][(i/2)%4]; lyre(AU.bgm,t,mtof(degToMidi(T,a)-12),sp*2,0.12); }
    const dk=T.drum[i%16]; if(dk!=='.') drum(AU.bgm,t,dk,0.5);
    if(T.drone&&i%16===0) drone(AU.bgm,t,mtof(T.root-24),sp*16,0.07);
    AU.step++; AU.next+=sp;
  }
}
function auContext(){
  if(!S||$('#game').classList.contains('hidden')) return 'title';
  if(G.actors&&G.actors.length) return 'battle';
  if(S.pos.mode==='voyage') return 'voyage';
  if(G.town&&G.town.palace) return 'palace';
  return S.pos.mode==='town'?'town':'field';
}
function auTick(){ AU.want=auContext(); }

// ---- 効果音 ----
function sfx(k){
  if(!AU.ctx||AU.ctx.state!=='running'||AU.vol.sfx<=0) return; const c=AU.ctx, t=c.currentTime+0.01, o=AU.sfxG;
  const tone=(f,tt,d,v,type='square')=>{ const x=c.createOscillator(), g=c.createGain(); x.type=type; x.frequency.value=f; x.connect(g); g.connect(o); env(g,tt,0.003,v,d); x.start(tt); x.stop(tt+d+0.05); };
  switch(k){
    case 'blip': tone(1046,t,0.025,0.05); break;
    case 'ok': lyre(o,t,mtof(74),0.12,0.35); lyre(o,t+0.07,mtof(81),0.18,0.35); break;
    case 'open': lyre(o,t,mtof(69),0.1,0.3); lyre(o,t+0.05,mtof(76),0.15,0.3); break;
    case 'cancel': lyre(o,t,mtof(72),0.1,0.3); lyre(o,t+0.06,mtof(65),0.16,0.3); break;
    case 'coin': tone(1760,t,0.06,0.12,'triangle'); tone(2349,t+0.06,0.18,0.12,'triangle'); break;
    case 'door': drum(o,t,'D',0.8); drum(o,t+0.12,'t',0.4); break;
    case 'alarm': for(let i=0;i<4;i++) drum(o,t+i*0.09,'D',0.7); tone(220,t,0.4,0.06,'sawtooth'); break;
    case 'good': [0,4,7,12].forEach((m,i)=>lyre(o,t+i*0.09,mtof(67+m),0.3,0.3)); break;
  }
}

// ---- つなぐ ----
const _dlgConfirm=dlgConfirm; dlgConfirm=function(i){ sfx('ok'); return _dlgConfirm(i); };
const _openModal=openModal; openModal=function(h,f){ if(!G.modal) sfx('open'); return _openModal(h,f); };
const _closeModal=closeModal; closeModal=function(){ if(G.modal) sfx('cancel'); return _closeModal(); };
const _buy=buy; buy=function(...a){ const r=_buy(...a); sfx('coin'); return r; };
const _sell=sell; sell=function(...a){ const r=_sell(...a); sfx('coin'); return r; };
const _enterCity=enterCity; enterCity=function(id){ sfx('door'); return _enterCity(id); };
const _showEvent=showEvent; showEvent=function(e,c){ if(e.bad) sfx('alarm'); return _showEvent(e,c); };
function dlgBlip(){ if(!G.dlg) return; const n=Math.floor(G.dlg.shown/3); if(n!==AU.lastBlip&&G.dlg.shown<G.dlg.text.length){ AU.lastBlip=n; sfx('blip'); } }

// 音の設定の窓
function openSound(){
  openModal(`<h3>音の設定</h3>
    <div class="box"><div class="kv"><span>曲の大きさ</span><span><input type="range" min="0" max="1" step="0.05" value="${AU.vol.bgm}" oninput="auSetVol('bgm',this.value)"></span></div>
    <div class="kv"><span>効果音の大きさ</span><span><input type="range" min="0" max="1" step="0.05" value="${AU.vol.sfx}" oninput="auSetVol('sfx',this.value)" onchange="sfx('coin')"></span></div></div>
    <p class="muted">いちばん左にすると音が消えます。曲は町・荒野・船・王宮・争いの場面で変わります。竪琴・笛・太鼓の音は、すべてその場で作っています。</p>
    <div class="choices"><button class="btn" data-a="close">閉じる</button></div>`,()=>closeModal());
}
