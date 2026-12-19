'use strict';
// =====================================================================
//  ひだまり坂 バトルモード (phase 1: CPU battle royale)
//  depends on globals from index.html (scene, P, solids, gh, groundAt …)
// =====================================================================
(()=>{
const B=BATTLE;
const $=id=>document.getElementById(id);
const RR=(a,b)=>a+Math.random()*(b-a);
const RP=a=>a[Math.floor(Math.random()*a.length)];
const r2=v=>Math.round(v*100)/100;
// ---- network (PeerJS, host-authoritative) ----
const GAME_VER='2026-12-08e';
// STUN + free public TURN relay (used only when a direct connection is blocked)
const PEER_OPTS={debug:0,config:{iceServers:[
  {urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},
  {urls:'turn:openrelay.metered.ca:80',username:'openrelayproject',credential:'openrelayproject'},
  {urls:'turn:openrelay.metered.ca:443',username:'openrelayproject',credential:'openrelayproject'},
  {urls:'turn:openrelay.metered.ca:443?transport=tcp',username:'openrelayproject',credential:'openrelayproject'}]}};
// ---- fallback relay over a public MQTT broker (WebSocket), for networks that block peer-to-peer ----
const RELAY={c:null,ready:false,slow:false,conns:new Set(),wait:[],subs:new Map(),urls:['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt']};
const FORCE_RELAY=/[?&]relay=1/.test(location.search);
const relayBase=code=>'hidamari-zaka/v2/'+code;
function relayConnect(cb){
  if(typeof mqtt==='undefined'){ cb(false); return; }
  if(RELAY.ready){ cb(true); return; }
  RELAY.wait.push(cb); if(RELAY.c) return;
  const tryUrl=i=>{
    if(i>=RELAY.urls.length){ const w=RELAY.wait; RELAY.wait=[]; RELAY.c=null; w.forEach(f=>f(false)); return; }
    let done=false; const c=mqtt.connect(RELAY.urls[i],{clientId:'hz'+Math.random().toString(36).slice(2,12),clean:true,connectTimeout:7000,reconnectPeriod:0,keepalive:20});
    RELAY.c=c;
    c.on('connect',()=>{ done=true; RELAY.ready=true; RELAY.slow=RELAY.urls[i].includes('emqx'); c.options.reconnectPeriod=2000; for(const t of RELAY.subs.keys()) c.subscribe(t,{qos:1}); const w=RELAY.wait; RELAY.wait=[]; w.forEach(f=>f(true)); });
    c.on('message',(topic,buf)=>{ const h=RELAY.subs.get(topic); if(!h) return; let m; try{ m=JSON.parse(buf.toString()); }catch(e){ return; } h(m); });
    c.on('error',()=>{});
    c.on('close',()=>{ if(!done){ try{ c.end(true); }catch(e){} tryUrl(i+1); } else RELAY.ready=false; });
  };
  tryUrl(0);
}
function relaySub(topic,h){ RELAY.subs.set(topic,h); if(RELAY.ready) RELAY.c.subscribe(topic,{qos:1}); }
// transport over the public MQTT broker
const mqttTp=code=>({ ready:()=>RELAY.ready, slow:()=>RELAY.slow, pub:(to,o,q)=>RELAY.c.publish(relayBase(code)+'/'+to,JSON.stringify(o),{qos:q}) });
// ---- our own relay server (Cloudflare Workers): one WebSocket per player, messages addressed with "to"
const SRV_URL=(()=>{ const m=location.search.match(/[?&]srv=([^&]+)/); return m?decodeURIComponent(m[1]):'wss://hidamari-relay.hidamari-zaka.workers.dev'; })();
const SRV_ONLY=/[?&]srvonly=1/.test(location.search);
function srvOpen(code,id,onEnv,onOpen,onFail){
  const s={ws:null,open:false,closed:false,ready(){ return this.open; },slow(){ return false; },
    pub(to,o){ if(this.open) this.ws.send(JSON.stringify(Object.assign({to},o))); }, close(){ this.closed=true; try{ this.ws.close(); }catch(e){} } };
  let everOpen=false;
  const conn=()=>{ let ws; try{ ws=new WebSocket(SRV_URL.replace(/\/$/,'')+'/room/'+code+'?id='+id); }catch(e){ if(onFail) onFail(); return; }
    s.ws=ws;
    ws.onopen=()=>{ s.open=true; if(!everOpen){ everOpen=true; if(onOpen) onOpen(); } };
    ws.onmessage=e=>{ let m; try{ m=JSON.parse(e.data); }catch(err){ return; } onEnv(m); };
    ws.onclose=()=>{ s.open=false; if(s.closed) return; if(!everOpen){ if(onFail) onFail(); return; } setTimeout(conn,1500); };
    ws.onerror=()=>{}; };
  conn(); return s;
}
class RelayConn{
  constructor(from,to,tp){ this.from=from; this.to=to; this.tp=tp; this.open=true; this.relay=true; this.h={}; this.last=performance.now(); this.lastFlush=0; this.q=[]; this.imp=false; RELAY.conns.add(this); }
  on(ev,f){ (this.h[ev]=this.h[ev]||[]).push(f); }
  emit(ev,a){ (this.h[ev]||[]).forEach(f=>f(a)); }
  // messages are bundled and sent together a few times per second (fewer, bigger messages = faster and safer on public servers)
  send(m){ if(!this.open) return; this.q.push(m); if(!(m.t==='st'||m.t==='snap'||m.t==='ping'||m.t==='shot')) this.imp=true; if(this.q.length>300) this.q=this.q.filter(x=>x.t!=='snap'&&x.t!=='st'&&x.t!=='shot'); }
  flush(){ if(!this.q.length||!this.tp.ready()) return; const now=performance.now(); if(this.tp.slow()&&now-this.lastFlush<105) return; this.lastFlush=now; const b=this.q, imp=this.imp; this.q=[]; this.imp=false;
    let ls=-1, lt=-1; b.forEach((m,i)=>{ if(m.t==='snap') ls=i; else if(m.t==='st') lt=i; });
    const out=b.filter((m,i)=>!((m.t==='snap'&&i!==ls)||(m.t==='st'&&i!==lt)||(m.t==='ping'&&b.length>1)));
    this.tp.pub(this.to,{f:this.from,b:out},imp?1:0); }
  close(){ if(!this.open) return; this.flush(); this.open=false; RELAY.conns.delete(this); try{ if(this.tp.ready()) this.tp.pub(this.to,{f:this.from,bye:1},1); }catch(e){} this.emit('close'); }
}
const envMsgs=env=>env.b||(env.m?[env.m]:[]);
(function relayFlushLoop(){ setTimeout(relayFlushLoop,50); for(const c of RELAY.conns) c.flush(); })();
setInterval(()=>{ const now=performance.now();
  if(NET.mode==='host'&&NET.relayConns) for(const [k,c] of NET.relayConns){ if(!c.open){ NET.relayConns.delete(k); continue; } c.send({t:'ping'}); if(now-c.last>12000){ c.open=false; NET.relayConns.delete(k); c.emit('close'); } }
  if(NET.mode==='client'&&NET.conn&&NET.conn.relay&&NET.conn.open){ NET.conn.send({t:'ping'}); if(now-NET.conn.last>12000){ NET.conn.open=false; NET.conn.emit('close'); } }
},3000);
const NET={mode:'solo',peer:null,conns:new Map(),conn:null,myId:'h',code:'',lobby:[]};
const hostSim=()=>NET.mode!=='client';
function send(m){ if(NET.mode==='client'&&NET.conn&&NET.conn.open) NET.conn.send(m); }
function bcast(m,except){ if(NET.mode!=='host') return; for(const [id,c] of NET.conns) if(id!==except&&c.open) c.send(m); }
let netLive=false, netT=0, winDone=false, NF=16, lootSeq=0;

// ------------------------------------------------------------ UI
const css=`
#bStart{background:#7a4bd6!important;box-shadow:0 5px 0 #4f2c99!important;margin-left:8px}
#bui{display:none}#bui.on{display:block}
#bTop{position:fixed;top:12px;left:50%;transform:translateX(-50%);display:flex;gap:14px;color:#fff;font-weight:bold;font-size:16px;background:rgba(28,30,40,.55);padding:6px 14px;border-radius:10px;pointer-events:none;white-space:nowrap}
#bStorm{color:#d9b8ff}
#bFeed{position:fixed;left:14px;top:36%;color:#fff;font-size:13px;font-weight:bold;pointer-events:none;display:flex;flex-direction:column;gap:4px}
#bFeed div{background:rgba(28,30,40,.55);padding:3px 9px;border-radius:6px}
#bPrompt{position:fixed;left:50%;top:63%;transform:translateX(-50%);color:#fff;font-weight:bold;background:rgba(28,30,40,.6);padding:6px 14px;border-radius:8px;display:none;pointer-events:none;white-space:nowrap}
#bBottom{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none}
#bBars{display:flex;flex-direction:column;gap:3px;width:280px}
.bbar{position:relative;height:14px;background:rgba(0,0,0,.45);border-radius:4px;overflow:hidden}
.bbar .fill{height:100%;transition:width .15s}.bhp{background:#5fd35f}.bsh{background:#4aa3ff}
.bbar span{position:absolute;right:6px;top:0;font-size:11px;line-height:14px;color:#fff;font-weight:bold}
#bSlots{display:flex;gap:5px;pointer-events:auto}
.slot{width:64px;height:50px;border-radius:7px;background:rgba(28,30,40,.62);border:3px solid rgba(255,255,255,.15);color:#fff;font-size:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.25;transition:transform .1s}
.slot.cur{transform:translateY(-6px);box-shadow:0 0 0 2px #fff}
.slot b{font-size:13px}
#bAmmo{color:#fff;font-weight:bold;font-size:18px;text-shadow:0 1px 3px #000;min-height:22px}
#bHit{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);color:#fff;font-size:26px;font-weight:bold;opacity:0;pointer-events:none;text-shadow:0 0 3px #000}
#bScope{position:fixed;inset:0;pointer-events:none;display:none;background:radial-gradient(circle at center,transparent 0,transparent 31vmin,rgba(0,0,0,.92) 32vmin)}
#bScope:before{content:"";position:absolute;left:50%;top:18%;bottom:18%;width:2px;margin-left:-1px;background:#111}
#bScope:after{content:"";position:absolute;top:50%;left:30%;right:30%;height:2px;margin-top:-1px;background:#111}
#bStormTint{position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle,rgba(120,50,220,.12),rgba(90,30,190,.55));opacity:0;transition:opacity .4s}
#bDmg{position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 140px rgba(220,30,30,.9);opacity:0;transition:opacity .35s}
.dnum{position:fixed;font-weight:bold;font-size:19px;text-shadow:0 2px 3px #000;pointer-events:none;transform:translate(-50%,-50%);transition:margin-top .7s,opacity .7s}
#bInfo{position:fixed;left:50%;top:auto;bottom:24%;transform:translateX(-50%);color:#fff;font-size:22px;font-weight:bold;text-shadow:0 2px 8px rgba(0,0,0,.6);pointer-events:none;text-align:center;white-space:nowrap}
#bHeal{position:fixed;left:50%;top:56%;transform:translateX(-50%);width:160px;height:8px;background:rgba(0,0,0,.4);border-radius:4px;display:none;overflow:hidden}
#bHeal div{height:100%;background:#7fe07f;width:0}
#bResult{position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(20,15,30,.55);color:#fff;gap:8px;text-align:center}
#bResult .rk{font-size:58px;font-weight:bold;letter-spacing:.1em;text-shadow:0 4px 18px rgba(0,0,0,.5)}
#bResult button{font:inherit;font-size:18px;font-weight:bold;padding:10px 34px;border:0;border-radius:24px;background:#e0663a;color:#fff;box-shadow:0 4px 0 #a8431f;cursor:pointer;margin:4px}
#bSpecBar{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);display:none;align-items:center;gap:10px;background:rgba(28,30,40,.7);color:#fff;font-weight:bold;padding:8px 12px;border-radius:14px;z-index:8}
#bSpecBar button{font:inherit;font-weight:bold;font-size:15px;border:0;border-radius:10px;padding:7px 13px;background:rgba(255,255,255,.2);color:#fff;cursor:pointer}
#bSpecName{min-width:150px;text-align:center}
#bTouch{display:none}.isTouch #bui.on #bTouch{display:block}
#tFire{right:22px;bottom:200px;width:86px;height:86px;background:rgba(224,70,60,.45)}
#tAim{right:120px;bottom:150px;width:62px;height:62px;font-size:12px}
#tReload{right:196px;bottom:96px;width:56px;height:56px;font-size:11px}
#tPick{right:120px;bottom:236px;width:56px;height:56px;font-size:12px}
#lobby{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(30,20,40,.45);z-index:20}
#lobby .card{background:#fffaf0;color:#4a3a2a;border-radius:18px;padding:22px 26px;width:min(380px,92vw);box-shadow:0 10px 40px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:10px;text-align:center}
#lobby h2{margin:0 0 4px;font-size:24px;letter-spacing:.15em}
#lobby input{font:inherit;font-size:17px;padding:9px 12px;border:2px solid #e0cfb4;border-radius:10px;text-align:center;outline:none}
#lobby input:focus{border-color:#e0663a}
#lobby button{font:inherit;font-size:16px;font-weight:bold;padding:10px 14px;border:0;border-radius:12px;background:#e0663a;color:#fff;box-shadow:0 4px 0 #a8431f;cursor:pointer}
#lobby button.purple{background:#7a4bd6;box-shadow:0 4px 0 #4f2c99}
#lobby button.gray{background:#b8ab98;box-shadow:0 4px 0 #8a7f70}
#lobby .row{display:flex;gap:8px}#lobby .row>*{flex:1}
#lCodeShow{font-size:40px;letter-spacing:.25em;color:#7a4bd6;font-weight:bold;user-select:all;-webkit-user-select:all}
#lList{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;min-height:30px}
#lList span{background:#f1e4cf;padding:4px 10px;border-radius:14px;font-size:14px}
#lMsg{font-size:13px;color:#b8453a;min-height:18px}
#lobby .dbtn{padding:5px 10px;border-radius:12px;background:#f1e4cf;cursor:pointer;font-weight:bold}
#lobby .dbtn.on{background:#e0663a;color:#fff}
.hpb{position:fixed;width:50px;height:7px;transform:translate(-50%,-100%);background:rgba(0,0,0,.55);border-radius:4px;overflow:hidden;pointer-events:none;display:none}
.hpb i{position:absolute;left:0;top:0;bottom:0;background:#5fd35f}.hpb b{position:absolute;top:0;bottom:0;background:#4aa3ff}
.ntag{position:fixed;transform:translate(-50%,-100%);color:#fff;font-size:12px;font-weight:bold;background:rgba(122,75,214,.75);padding:2px 8px;border-radius:8px;pointer-events:none;display:none;white-space:nowrap}
#cross.battle{width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:transparent;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.4)}
.isTouch #bBottom{bottom:6px}.isTouch #bBars{width:200px}.isTouch .slot{width:50px;height:42px;font-size:9px}
.isTouch #bTop{font-size:13px;top:auto;bottom:118px}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
const ui=document.createElement('div'); ui.id='bui'; ui.innerHTML=`
<div id="bTop"><span id="bAlive"></span><span id="bKills"></span><span id="bStorm"></span></div>
<div id="bFeed"></div><div id="bPrompt"></div><div id="bInfo"></div>
<div id="bBottom"><div id="bAmmo"></div><div id="bBars"><div class="bbar"><div id="bSh" class="fill bsh"></div><span id="bShT"></span></div><div class="bbar"><div id="bHp" class="fill bhp"></div><span id="bHpT"></span></div></div><div id="bSlots"></div></div>
<div id="bHit">✕</div><div id="bScope"></div><div id="bStormTint"></div><div id="bDmg"></div><div id="bHeal"><div></div></div>
<div id="bResult"><div class="rk" id="bRank"></div><div id="bRes2"></div><div id="bWin" style="font-size:18px;font-weight:bold"></div><div><button id="bSpec" style="background:#2fa7b8;box-shadow:0 4px 0 #1f7480">👀 観戦する</button><button id="bAgain">もう一度</button><button id="bBack">さんぽに戻る</button></div><div id="bWait" style="font-size:14px;opacity:.9"></div></div>
<div id="bSpecBar"><button id="bSpecPrev">◀</button><span id="bSpecName"></span><button id="bSpecNext">▶</button><button id="bSpecRes">結果</button></div>
<div id="bTouch"><div class="tbtn" id="tFire">撃つ</div><div class="tbtn" id="tAim">ねらう</div><div class="tbtn" id="tReload">リロード</div><div class="tbtn" id="tPick">拾う</div></div>`;
document.body.appendChild(ui);
const lob=document.createElement('div'); lob.id='lobby'; lob.innerHTML=`<div class="card">
<h2>バトル</h2>
<input id="lName" maxlength="8" placeholder="なまえ">
<div id="lMenu" style="display:flex;flex-direction:column;gap:10px">
  <div id="lDiff" style="font-size:14px;display:flex;gap:6px;align-items:center;justify-content:center">CPUの強さ <span class="dbtn" data-d="easy">かんたん</span><span class="dbtn" data-d="normal">ふつう</span><span class="dbtn" data-d="hard">むずかしい</span></div>
  <div id="lSize" style="font-size:14px;display:flex;gap:6px;align-items:center;justify-content:center">人数 <span class="dbtn" data-n="16">16人</span><span class="dbtn" data-n="24">24人</span><span class="dbtn" data-n="32">32人</span></div>
  <button id="lSolo">🤖 CPUとたたかう</button>
  <button id="lHost" class="purple">🏠 部屋をつくる（友達と）</button>
  <div class="row"><input id="lCode" maxlength="4" placeholder="部屋コード" style="text-transform:uppercase"><button id="lJoin" class="purple">入る</button></div>
</div>
<div id="lRoom" style="display:none;flex-direction:column;gap:8px">
  <div id="lRoomTitle">部屋コード</div><div id="lCodeShow">····</div>
  <div style="font-size:13px;opacity:.8" id="lHint">このコードを友達に教えてね</div>
  <div id="lList"></div>
  <label id="lBotsL" style="font-size:14px"><input type="checkbox" id="lBots" checked style="width:auto"> 空いた枠をCPUでうめる</label>
  <button id="lInvite" class="gray">🔗 招待リンクをコピー</button>
  <button id="lGo">▶ スタート</button>
</div>
<div id="lMsg"></div>
<button id="lClose" class="gray">もどる</button></div>`;
document.body.appendChild(lob);
if(location.search.includes('battle')){ const b=$('bStart'); b.style.transform='scale(1.12)'; }

// ------------------------------------------------------------ data
const RAR=[{n:'コモン',c:'#b9b9b9',m:1},{n:'レア',c:'#4aa3ff',m:1.1},{n:'エピック',c:'#b36bff',m:1.2},{n:'レジェンド',c:'#ffb52e',m:1.32}];
const WP={
  pistol: {name:'ピストル',dmg:24,rate:0.22,mag:12,reload:1.2,spread:0.012,pellets:1,range:220,auto:false,len:0.36,pref:18},
  smg:    {name:'サブマシンガン',dmg:13,rate:0.075,mag:28,reload:1.7,spread:0.034,pellets:1,range:170,auto:true,len:0.55,pref:10},
  rifle:  {name:'アサルトライフル',dmg:19,rate:0.12,mag:30,reload:2.0,spread:0.02,pellets:1,range:300,auto:true,len:0.8,pref:25},
  shotgun:{name:'ショットガン',dmg:10,rate:0.85,mag:5,reload:2.6,spread:0.085,pellets:9,range:70,auto:false,len:0.75,pref:6},
  sniper: {name:'スナイパー',dmg:100,rate:1.3,mag:1,reload:2.1,spread:0.002,pellets:1,range:500,auto:false,len:1.1,pref:70,scope:true},
};
const WTYPES=['pistol','smg','rifle','shotgun','sniper'], WWEIGHT=[30,20,25,17,8], RWEIGHT=[50,30,15,5];
const HEALS={bandage:{name:'ほうたい',hp:20,max:75,time:2.2,col:'#f4f0e6'},potion:{name:'シールド',sh:50,time:2,col:'#4aa3ff'},medkit:{name:'救急キット',hp:100,max:100,time:6,col:'#e2553a'}};
function wpick(ws){ const s=ws.reduce((a,b)=>a+b,0); let r=Math.random()*s; for(let i=0;i<ws.length;i++){ if((r-=ws[i])<0) return i; } return 0; }
function rndGun(minR=0){ const type=WTYPES[wpick(WWEIGHT)]; return {kind:'gun',type,rar:Math.max(minR,wpick(RWEIGHT)),ammo:WP[type].mag}; }
function rndHeal(){ const type=RP(['bandage','bandage','potion','potion','medkit']); return {kind:'heal',type,count:type==='bandage'?5:(type==='potion'?2:1)}; }
const iname=it=>it.kind==='gun'?WP[it.type].name:HEALS[it.type].name;
const icol=it=>it.kind==='gun'?RAR[it.rar].c:'#7fe07f';
const NAMES=['もちお','ポテト','くるみ','ソラ','ハル','コタロウ','ミント','ジロー','ナギ','ツバキ','レン','ユズ','カイ','モモ','タケル','アオイ','ゴマ','チャイ','ワサビ','キナコ','ルル','ダイフク','シオン','リク','ヒナタ','マロン','ポン太','ココア','ハヤテ','スズ','ノア','ミルク'];

// ------------------------------------------------------------ models
const gmc={}; const gm=c=>gmc[c]||(gmc[c]=new THREE.MeshToonMaterial({color:c,gradientMap:grad}));
const _mcache={}; const _share=o=>{ o.traverse(m=>{ if(m.geometry) m.geometry.userData.shared=true; }); return o; };
function makeGun(type,rar){ const k='g'+type+rar; const src=_mcache[k]||(_mcache[k]=_share(makeGun0(type,rar))); const c=src.clone(); const mi=src.children.indexOf(src.userData.muzzle); c.userData={muzzle:c.children[mi]}; return c; }
function makeHeal(type){ const k='h'+type; return (_mcache[k]||(_mcache[k]=_share(makeHeal0(type)))).clone(); }
function makeGun0(type,rar){
  const w=WP[type], g=new THREE.Group(), L=w.len;
  const add=(geo,c,x,y,z,rx=0)=>{ const m=new THREE.Mesh(geo,gm(c)); m.position.set(x,y,z); m.rotation.x=rx; m.castShadow=true; g.add(m); return m; };
  add(new THREE.BoxGeometry(0.09,0.13,L),'#3e434d',0,0,L/2-0.12);
  add(new THREE.BoxGeometry(0.07,0.17,0.08),'#2a2d33',0,-0.12,-0.02,0.25);
  add(new THREE.CylinderGeometry(0.026,0.026,L*0.45,6),'#24262b',0,0.02,L*0.7-0.12,Math.PI/2);
  add(new THREE.BoxGeometry(0.1,0.04,L*0.5),RAR[rar].c,0,0.07,L*0.4-0.12);
  if(type==='sniper'||type==='rifle') add(new THREE.CylinderGeometry(0.045,0.045,type==='sniper'?0.36:0.18,8),'#1d1f24',0,0.14,L*0.35,Math.PI/2);
  if(type!=='pistol') add(new THREE.BoxGeometry(0.07,0.12,0.26),type==='shotgun'?'#7a5236':'#3e434d',0,-0.02,-0.25);
  if(type==='shotgun') add(new THREE.BoxGeometry(0.1,0.08,0.2),'#7a5236',0,-0.05,L*0.6);
  if(type==='smg') add(new THREE.BoxGeometry(0.06,0.2,0.08),'#2a2d33',0,-0.14,L*0.35);
  const mz=new THREE.Object3D(); mz.position.set(0,0.02,L*0.92); g.add(mz); g.userData.muzzle=mz;
  return g;
}
function makeHeal0(type){
  const g=new THREE.Group(), c=HEALS[type].col;
  if(type==='bandage'){ const m=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.14,0.16,10),gm(c)); m.rotation.z=Math.PI/2; g.add(m); }
  else if(type==='potion'){ const m=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.13,0.3,10),gm(c)); g.add(m); const n=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,0.1,8),gm('#f4f0e6')); n.position.y=0.2; g.add(n); }
  else { const m=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.26,0.26),gm('#f4f0e6')); g.add(m); const a=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.08,0.06),gm(c)); a.position.z=0.12; g.add(a); const b=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.2,0.06),gm(c)); b.position.z=0.12; g.add(b); }
  return g;
}
const beamGeo=new THREE.CylinderGeometry(0.05,0.05,3.2,6,1,true); beamGeo.translate(0,1.6,0);
const beamMats={}; const beamMat=c=>beamMats[c]||(beamMats[c]=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0.5,depthWrite:false,blending:THREE.AdditiveBlending}));
function makeShip(){
  const g=new THREE.Group();
  const env=new THREE.Mesh(new THREE.SphereGeometry(1,28,16),gm('#e2553a')); env.scale.set(6,6,19); g.add(env);
  for(const z of [-9,0,9]){ const r=6*Math.sqrt(1-(z/19)**2)+0.06; const band=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1.6,28,1,true),new THREE.MeshToonMaterial({color:'#f6efe0',gradientMap:grad,side:THREE.DoubleSide})); band.rotation.x=Math.PI/2; band.position.z=z; g.add(band); }
  for(const [x,y] of [[0,5],[5,0],[-5,0]]){ const f=new THREE.Mesh(new THREE.BoxGeometry(x?4:0.4,x?0.4:4,4),gm('#f0b72f')); f.position.set(x*0.8,y*0.8,-17); g.add(f); }
  const gon=new THREE.Mesh(new THREE.BoxGeometry(4.5,2.4,10),gm('#8a5a3c')); gon.position.y=-7.6; g.add(gon);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(4.9,0.3,10.4),gm('#f6efe0')); roof.position.y=-6.25; g.add(roof);
  for(let i=-2;i<=2;i++) for(const s of [-1,1]){ const w=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.9,1.1),gm('#34505c')); w.position.set(s*2.27,-7.4,i*1.9); g.add(w); }
  const prop=new THREE.Group(); prop.position.set(0,-7.6,-5.6); g.add(prop);
  for(let i=0;i<3;i++){ const b=new THREE.Mesh(new THREE.BoxGeometry(0.4,3.2,0.12),gm('#5a4030')); b.rotation.z=i*Math.PI/1.5; prop.add(b); }
  g.userData.prop=prop;
  const rp=[]; for(const sx of [-1,1])for(const sz of [-4,4]) rp.push(sx*2.2,-6.3,sz, sx*3.5,-3.6,sz*1.3);
  const rg=new THREE.BufferGeometry(); rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3)); g.add(new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:'#3a2a20'})));
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return g;
}

// ------------------------------------------------------------ state
let fighters=[], me=null, loot=[], ship=null, storm=null, tGame=0, alive=0, ended=false, spots=[];
const fx=[]; // short-lived effects
const NFIGHT=16;
const DIFF={easy:{skill:0.55,react:1.9,pause:0.35},normal:{skill:1,react:1,pause:0},hard:{skill:1.45,react:0.6,pause:0}};
let NSIZE=24; try{ const n=+localStorage.getItem('hidamari_size'); if([16,24,32].includes(n)) NSIZE=n; }catch(e){}
let diff='normal'; try{ const d=localStorage.getItem('hidamari_diff'); if(DIFF[d]) diff=d; }catch(e){}
const byId=id=>fighters.find(f=>f.id===id);
function newFighter(isPlayer,name,ch){
  return {isPlayer,name,ch,hp:100,sh:0,alive:true,slots:[null,null,null,null,null],cur:0,cool:0,reloadT:0,healT:0,kills:0,
    x:0,y:0,z:0,vx:0,vz:0,vy:0,heading:0,grounded:false,climbing:false,gliding:false,swim:false,state:'ship',gun:null,
    think:0,target:null,goal:null,strafe:1,react:0,jumpAt:0,lastProg:0,progPos:null,deadT:0,canopy:null,
    id:'',kind:'',human:false,mode:'idle',hs:0,gl:false,pitch:0,ikey:'',nx:0,ny:0,nz:0,tag:null,placed:false,carId:-1,carH:0,carP:0,carR:0};
}

// ------------------------------------------------------------ world queries
function rayBoxSpan(ox,oy,oz,dx,dy,dz,x0,y0,z0,x1,y1,z1,maxT){
  let t0=0,t1=maxT;
  for(const [o,d,a,b] of [[ox,dx,x0,x1],[oy,dy,y0,y1],[oz,dz,z0,z1]]){
    if(Math.abs(d)<1e-9){ if(o<a||o>b) return null; continue; }
    let ta=(a-o)/d, tb=(b-o)/d; if(ta>tb){ const t=ta; ta=tb; tb=t; }
    if(ta>t0) t0=ta; if(tb<t1) t1=tb; if(t0>t1) return null;
  }
  return [t0,t1];
}
function rayBox(ox,oy,oz,dx,dy,dz,x0,y0,z0,x1,y1,z1,maxT){
  let t0=0,t1=maxT;
  const ax=[[ox,dx,x0,x1],[oy,dy,y0,y1],[oz,dz,z0,z1]];
  for(const [o,d,a,b] of ax){
    if(Math.abs(d)<1e-9){ if(o<a||o>b) return -1; continue; }
    let ta=(a-o)/d, tb=(b-o)/d; if(ta>tb){ const t=ta; ta=tb; tb=t; }
    if(ta>t0) t0=ta; if(tb<t1) t1=tb; if(t0>t1) return -1;
  }
  return t0;
}
function raySphere(ox,oy,oz,dx,dy,dz,cx,cy,cz,r){
  const lx=ox-cx,ly=oy-cy,lz=oz-cz, b=lx*dx+ly*dy+lz*dz, c=lx*lx+ly*ly+lz*lz-r*r, h=b*b-c;
  if(h<0) return -1; const t=-b-Math.sqrt(h); return t>=0?t:-1;
}
const TREE_SHAPES={round:{tr:0.2,th:1.9,c:[[2.5,1.12]]},cyp:{tr:0.2,th:1.2,c:[[1.6,0.68],[2.9,0.55],[4.1,0.36]]},
  pine:{tr:0.28,th:4.2,c:[[2.6,1.4],[4.5,1.05],[6.3,0.66]]},broad:{tr:0.3,th:4.2,c:[[5.1,1.75],[4.4,1.3]]}};
function rayTrunk(o,d,x,y,z,r,h){ // ray vs vertical cylinder
  const ox=o.x-x, oz=o.z-z, a=d.x*d.x+d.z*d.z; if(a<1e-8) return -1; const b=ox*d.x+oz*d.z, c=ox*ox+oz*oz-r*r, disc=b*b-a*c; if(disc<0) return -1;
  const t=(-b-Math.sqrt(disc))/a; if(t<0) return -1; const yy=o.y+d.y*t; return (yy>=y-0.3&&yy<=y+h)?t:-1; }
function rayWorld(o,d,maxT){
  let best=maxT;
  for(const s of solids){
    const t=rayBox(o.x,o.y,o.z,d.x,d.y,d.z,s.minX,s.base,s.minZ,s.maxX,s.wallTop,s.maxZ,best);
    if(t>=0&&t<best) best=t;
    if(s.roof&&s.ridgeTop>s.wallTop){ // sloped roof: march through its bounding box and test the real roof surface
      const e=rayBoxSpan(o.x,o.y,o.z,d.x,d.y,d.z,s.minX-s.o,s.wallTop,s.minZ-s.o,s.maxX+s.o,s.ridgeTop,s.maxZ+s.o,best);
      if(e) for(let u=e[0];u<=e[1];u+=0.2){ const x=o.x+d.x*u, y=o.y+d.y*u, z=o.z+d.z*u; if(y<solidTop(s,x,z)-0.02){ if(u<best) best=u; break; } }
    }
  }
  for(const tr of treeCol){ // shapes follow what is actually drawn: a thin trunk + the leafy crown
    const lx=tr.x-o.x, lz=tr.z-o.z; const along=lx*d.x+lz*d.z; if(along<-3||along>best+3) continue;
    const sh=TREE_SHAPES[tr.k]||TREE_SHAPES.round, sc=tr.vs||tr.s;
    let t=rayTrunk(o,d,tr.x,tr.y,tr.z,sh.tr*sc,sh.th*sc); if(t>=0&&t<best) best=t;
    for(const [hy,r] of sh.c){ t=raySphere(o.x,o.y,o.z,d.x,d.y,d.z,tr.x,tr.y+hy*sc,tr.z,r*sc); if(t>=0&&t<best) best=t; }
  }
  const step=1.2; let prevT=0;
  for(let t=step;t<best+step;t+=step){
    const tt=Math.min(t,best), x=o.x+d.x*tt, y=o.y+d.y*tt, z=o.z+d.z*tt;
    if(y<gh(x,z)){ let a=prevT,b=tt; for(let i=0;i<6;i++){ const m=(a+b)/2; if(o.y+d.y*m<gh(o.x+d.x*m,o.z+d.z*m)) b=m; else a=m; } best=a; break; }
    prevT=tt; if(tt>=best) break;
  }
  return best;
}
function rayFighters(o,d,maxT,skip,big){
  const hr=big?0.33:0.26, br=big?[[0.24,0.32],[0.6,0.46],[1.18,0.5]]:[[0.22,0.26],[0.55,0.36],[1.15,0.4]];
  let hit=null;
  for(const f of fighters){
    if(f===skip||!f.alive||f.state==='ship') continue;
    const fy=f.y, cr=f.mode==='crouch'||f.mode==='cwalk';
    const th=raySphere(o.x,o.y,o.z,d.x,d.y,d.z,f.x,fy+(cr?1.3:1.72),f.z,hr);
    if(th>=0&&th<maxT&&(!hit||th<hit.t)) hit={f,t:th,head:true};
    for(const [hy,r] of br){
      const t=raySphere(o.x,o.y,o.z,d.x,d.y,d.z,f.x,fy+(cr?hy*0.72:hy),f.z,r);
      if(t>=0&&t<maxT&&(!hit||t<hit.t)) hit={f,t,head:false};
    }
  }
  return hit;
}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function eye(f){ return V(f.x,f.y+((f.mode==='crouch'||f.mode==='cwalk')?1.0:1.5),f.z); }
function los(a,b){ const o=eye(a), t=V(b.x,b.y+((b.mode==='crouch'||b.mode==='cwalk')?0.85:1.2),b.z); const d=t.clone().sub(o); const L=d.length(); d.divideScalar(L); return rayWorld(o,d,L)>=L-0.6; }
function insideAny(x,z,pad){ return solids.some(o=>x>o.minX-pad&&x<o.maxX+pad&&z>o.minZ-pad&&z<o.maxZ+pad); }

// ------------------------------------------------------------ entity physics (bots)
function entCollide(e){
  let hit=null;
  for(const s of solids){
    if(e.y>=s.wallTop-STEP||e.y+1.6<=s.base) continue;
    if(e.x<s.minX-PR||e.x>s.maxX+PR||e.z<s.minZ-PR||e.z>s.maxZ+PR) continue;
    const cx=clamp(e.x,s.minX,s.maxX), cz=clamp(e.z,s.minZ,s.maxZ); let dx=e.x-cx, dz=e.z-cz; const d2=dx*dx+dz*dz;
    if(d2>1e-8){ if(d2>=PR*PR) continue; const d=Math.sqrt(d2); dx/=d; dz/=d; e.x=cx+dx*PR; e.z=cz+dz*PR; hit={nx:dx,nz:dz}; }
    else { const pen=[e.x-s.minX,s.maxX-e.x,e.z-s.minZ,s.maxZ-e.z]; const i=pen.indexOf(Math.min(...pen));
      if(i===0){e.x=s.minX-PR;hit={nx:-1,nz:0};} else if(i===1){e.x=s.maxX+PR;hit={nx:1,nz:0};} else if(i===2){e.z=s.minZ-PR;hit={nx:0,nz:-1};} else {e.z=s.maxZ+PR;hit={nx:0,nz:1};} }
  }
  for(const t of treeCol){ const dx=e.x-t.x, dz=e.z-t.z, r=0.35*t.s+PR; if(e.y>t.y+3) continue; const d2=dx*dx+dz*dz; if(d2<r*r&&d2>1e-6){ const d=Math.sqrt(d2); e.x=t.x+dx/d*r; e.z=t.z+dz/d*r; } }
  e.x=clamp(e.x,-185,185); e.z=clamp(e.z,-205,165);
  return hit;
}
function entPhys(e,dt,mx,mz,speed,jump){
  const acc=e.grounded?10:3;
  if(e.knockT>0){ e.knockT-=dt; mx=mz=0; jump=false; if(e.grounded&&e.knockT<0.45){ e.vx*=Math.max(0,1-dt*6); e.vz*=Math.max(0,1-dt*6); } }
  else { e.vx+=(mx*speed-e.vx)*Math.min(1,dt*acc); e.vz+=(mz*speed-e.vz)*Math.min(1,dt*acc); }
  const ox=e.x,oz=e.z; let nx=e.x+e.vx*dt, nz=e.z+e.vz*dt;
  if(e.grounded&&!e.swim){ const dh=gh(nx,nz)-gh(ox,oz), dist=Math.hypot(nx-ox,nz-oz);
    if(dist>1e-5){ const sl=dh/dist; if(sl>0.85){ const f=Math.max(0.35,1-(sl-0.85)*0.45); nx=ox+(nx-ox)*f; nz=oz+(nz-oz)*f; } } }
  e.x=nx; e.z=nz;
  const hit=entCollide(e), len=Math.hypot(mx,mz);
  const was=e.climbing;
  e.climbing=!!(hit&&len>0.15&&(mx*-hit.nx+mz*-hit.nz)>0.4&&!e.gliding); // can also climb out of the water (quay walls, ship hull)
  if(e.climbing){ e.vy=0; e.y+=3.4*dt; e.grounded=false; }
  else if(was&&!hit) e.vy=Math.max(e.vy,3.5);
  if(jump&&e.grounded){ e.vy=9.2; e.grounded=false; }
  const prevY=e.y;
  if(!e.climbing){ e.vy-=26*dt; if(e.gliding) e.vy=Math.max(e.vy,-2.6); e.vy=Math.max(e.vy,-40); e.y+=e.vy*dt; }
  const g=groundAt(e.x,e.z,Math.max(prevY,e.y)), water=SEA-1.15;
  e.swim=false;
  if(g<water&&e.y<=water){ e.y=water; e.vy=Math.max(0,e.vy); e.swim=true; e.gliding=false; }
  if(e.y<=g){ e.y=g; if(e.vy<0)e.vy=0; e.grounded=true; e.gliding=false; }
  else if(e.grounded&&!e.climbing&&e.vy<=0&&e.y-g<0.5){ e.y=g; e.vy=0; }
  else if(!e.swim) e.grounded=false;
}

// ------------------------------------------------------------ loot
function spawnLoot(it,x,y,z,id){
  const g=new THREE.Group(); const m=it.kind==='gun'?makeGun(it.type,it.rar):makeHeal(it.type);
  m.scale.setScalar(it.kind==='gun'?1.7:1.6); m.position.y=0.55; g.add(m);
  g.add(new THREE.Mesh(beamGeo,beamMat(icol(it))));
  g.position.set(x,y,z); scene.add(g);
  const L={id:id||++lootSeq,it,g,m,x,y,z,ph:Math.random()*6}; loot.push(L);
  if(NET.mode==='host'&&netLive) bcast({t:'loot+',id:L.id,it,x:r2(x),y:r2(y),z:r2(z)});
  return L;
}
function freeGeo(o){ o.traverse(m=>{ if(m.isMesh&&m.geometry&&!m.geometry.userData.shared) m.geometry.dispose(); }); }
function removeLoot(L){ scene.remove(L.g); const i=loot.indexOf(L); if(i>=0) loot.splice(i,1); if(NET.mode==='host'&&netLive) bcast({t:'loot-',id:L.id}); }
const lootById=id=>loot.find(L=>L.id===id);
function buildSpots(){
  spots=[];
  for(let i=0;i<400&&spots.length<70;i++){ const x=RR(-52,52), z=RR(-58,54); if(insideAny(x,z,0.9)) continue; spots.push({x,y:gh(x,z),z,minR:0}); }
  for(const s of solids){ if(!s.house||s.roof) continue;
    if(solids.some(o=>o!==s&&o.base>=s.wallTop-0.5&&s.cx>o.minX-0.6&&s.cx<o.maxX+0.6&&s.cz>o.minZ-0.6&&s.cz<o.maxZ+0.6)){
      const x=s.minX+0.8, z=s.minZ+0.8; if(!solids.some(o=>o!==s&&o.base>=s.wallTop-0.5&&x>o.minX-0.5&&x<o.maxX+0.5&&z>o.minZ-0.5&&z<o.maxZ+0.5)) spots.push({x,y:s.wallTop,z,minR:1});
    } else spots.push({x:s.cx,y:s.wallTop,z:s.cz,minR:1}); }
  for(const h of OPEN_HOUSES){ if(h.spot) spots.push({x:h.spot[0],y:h.groundY+0.06,z:h.spot[1],minR:1}); if(h.table) spots.push({x:h.table.x,y:h.table.y,z:h.table.z,minR:0}); }
  for(const [x,y,z,r] of [[TW.x+1,TW.top,TW.z,2],[WM.x+1,WM.y+12.5,WM.z,2],[LH.x,LH.top,LH.z+1.2,2],[ISLE.x,ISLE.top,ISLE.z,3],[BAL.x,BAL.top,BAL.z,3],[PIER.x,PIER.y,PIER.z1-3,1],[SPRING.x+2,SPRING.y+0.2,SPRING.z+5,1],[ISLE.x+2,gh(ISLE.x+2,ISLE.z+3),ISLE.z+3,1]])
    spots.push({x,y,z,minR:r});
  if(typeof AREA_SPOTS!=='undefined') for(const [x,y,z,r] of AREA_SPOTS) spots.push({x,y,z,minR:r||0});
  for(let i=0;i<900&&spots.length<170+NSIZE*4;i++){ const x=RR(-165,165), z=RR(-185,150), h=gh(x,z); if(h<SEA+1||inVillage(x,z)||insideAny(x,z,0.9)) continue; spots.push({x,y:h,z,minR:0}); }
}
function seedLoot(){
  for(const s of spots){
    spawnLoot(Math.random()<0.72?rndGun(s.minR):rndHeal(),s.x,s.y,s.z);
    if(s.minR>=2||Math.random()<0.18){ const a=Math.random()*6.28; const x=s.x+Math.cos(a)*1.4, z=s.z+Math.sin(a)*1.4; spawnLoot(rndHeal(),x,s.minR?s.y:gh(x,z),z); }
  }
}
function giveItem(f,it){ // returns true if taken
  if(it.kind==='heal'){ const same=f.slots.findIndex(s=>s&&s.kind==='heal'&&s.type===it.type); if(same>=0){ f.slots[same].count+=it.count; return true; } }
  const empty=f.slots.findIndex(s=>!s); if(empty<0) return false;
  f.slots[empty]=it; if(f.isPlayer) renderSlots(); if(!f.slots[f.cur]||(f.slots[f.cur].kind!=='gun'&&it.kind==='gun')){ f.cur=empty; equip(f); } return true;
}
function dropAll(f){
  f.slots.forEach((it,i)=>{ if(!it) return; const a=i/5*Math.PI*2; const x=f.x+Math.cos(a)*1.3, z=f.z+Math.sin(a)*1.3; spawnLoot(it,x,Math.max(groundAt(x,z,f.y+0.5),SEA),z); f.slots[i]=null; });
  if(Math.random()<0.7){ spawnLoot({kind:'heal',type:'potion',count:1},f.x,Math.max(groundAt(f.x,f.z,f.y+0.5),SEA),f.z); }
}

// ------------------------------------------------------------ equip / pose
function equip(f){
  if(f.gun){ f.gun.parent&&f.gun.parent.remove(f.gun); f.gun=null; }
  f.reloadT=0; f.healT=0;
  const it=f.slots[f.cur]; if(!it) { if(f.isPlayer) renderSlots(); return; }
  const m=it.kind==='gun'?makeGun(it.type,it.rar):makeHeal(it.type);
  m.rotation.x=Math.PI/2; m.position.set(0,-0.58,0.05); f.ch.arms[1].add(m); f.gun=m;
  if(f.isPlayer) renderSlots();
}
function holdPose(f,pitch){
  const A=f.ch.arms, it=f.slots[f.cur]; if(!it) { A[0].rotation.z=-0.12; return; }
  if(it.kind==='gun'){ A[1].rotation.x=-Math.PI/2+pitch*0.85; A[0].rotation.x=-1.3+pitch*0.85; A[0].rotation.z=0.55; }
  else { A[1].rotation.x=-0.9; A[0].rotation.z=-0.12; }
}

// ------------------------------------------------------------ combat
const tmp=new THREE.Vector3();
function jitter(d,s){ const r=V(d.x+(Math.random()*2-1)*s,d.y+(Math.random()*2-1)*s,d.z+(Math.random()*2-1)*s); return r.normalize(); }
function muzzleWorld(f){ if(f.gun&&f.gun.userData.muzzle){ f.ch.g.updateMatrixWorld(true); return f.gun.userData.muzzle.getWorldPosition(new THREE.Vector3()); } return eye(f); }
function fire(f,origin,dir,spreadMul){
  const it=f.slots[f.cur]; if(!it||it.kind!=='gun'||f.cool>0||f.reloadT>0) return false;
  const w=WP[it.type];
  if(it.ammo<=0){ startReload(f); return false; }
  it.ammo--; f.cool=w.rate;
  const mz=muzzleWorld(f), mul=RAR[it.rar].m, segs=[];
  for(let p=0;p<w.pellets;p++){
    const d=jitter(dir,w.spread*spreadMul);
    const wt=rayWorld(origin,d,w.range); let hf=rayFighters(origin,d,wt,f,f.isPlayer);
    if(!hf&&f.isPlayer&&OPTS.aimAssist) hf=nearMiss(origin,d,wt,f,it.type==='sniper'?1.0:0.75);
    const endT=hf?hf.t:wt, end=origin.clone().addScaledVector(d,endT);
    tracer(mz,end,f.isPlayer); segs.push([mz.x,mz.y,mz.z,end.x,end.y,end.z].map(r2));
    if(hf){
      let dmg=w.dmg*mul*(hf.head?(it.type==='sniper'?2:1.6):1);
      if(it.type==='shotgun') dmg*=clamp(1.35-hf.t/28,0.25,1.25);
      dmg=Math.max(1,Math.round(dmg));
      if(NET.mode==='client'){ send({t:'hit',id:hf.f.id,d:dmg,h:hf.head}); dmgNum(end,dmg,hf.head,hf.f.sh>0); hitMark(); hitSound(); hf.f.hpT=T+3; }
      else damage(hf.f,dmg,f,hf.head,end);
    } else if(wt<w.range) puff(end,'#d8cdb8',0.5);
  }
  flash(mz); gunSound(it.type,f); netShot(f,segs,it.type);
  if(f.isPlayer){ cam.pitch-=({sniper:0.03,shotgun:0.02,pistol:0.007}[it.type]||0.003); me.lastShot=T; renderAmmo(); }
  if(it.ammo<=0) startReload(f);
  return true;
}
function netShot(f,segs,w){ if(NET.mode==='host') bcast({t:'shot',by:f.id,w,s:segs}); else if(NET.mode==='client'&&f.isPlayer) send({t:'shot',w,s:segs}); }
function showShot(by,w,segs){ const f=byId(by); if(!f||f.isPlayer) return; for(const q of segs) tracer(V(q[0],q[1],q[2]),V(q[3],q[4],q[5]),false); if(segs[0]) flash(V(segs[0][0],segs[0][1],segs[0][2])); gunSound(w,f); }
// bullet magnetism: a shot that passes close to an enemy's chest counts as a body hit
function nearMiss(o,d,maxT,skip,rad){
  let best=null;
  for(const t of fighters){
    if(t===skip||!t.alive||t.state==='ship') continue;
    const cx=t.x-o.x, cy=t.y+1.0-o.y, cz=t.z-o.z, along=cx*d.x+cy*d.y+cz*d.z;
    if(along<=0||along>=maxT) continue;
    const px=cx-d.x*along, py=cy-d.y*along, pz=cz-d.z*along, dist=Math.hypot(px,py,pz);
    const r=rad*(1+along/120);
    if(dist<r&&(!best||along<best.t)) best={f:t,t:along,head:false};
  }
  return best;
}
function startReload(f){ const it=f.slots[f.cur]; if(!it||it.kind!=='gun'||f.reloadT>0||it.ammo>=WP[it.type].mag) return; f.reloadT=WP[it.type].reload; if(f.isPlayer) renderAmmo(); }
function damage(t,amount,att,head,at){
  if(!t.alive||ended&&t.isPlayer) return;
  let a=amount; const s=Math.min(t.sh,a); t.sh-=s; a-=s; t.hp-=a;
  if(att&&att.isPlayer){ dmgNum(at||V(t.x,t.y+1.8,t.z),amount,head,s>0&&a===0); hitMark(); hitSound(); t.hpT=T+3; }
  if(t.isPlayer){ dmgFlash(); renderBars(); }
  if(t.kind==='remote'){ const c=NET.conns.get(t.id); if(c&&c.open) c.send({t:'dmg'}); }
  if(!t.isPlayer&&att&&att!==t) { if(!t.target||Math.random()<0.6) t.target=att; t.react=Math.min(t.react,0.25); }
  if(t.hp<=0){ t.hp=0; kill(t,att); }
}
function dmgFlash(){ $('bDmg').style.opacity=1; setTimeout(()=>$('bDmg').style.opacity=0,180); }
function kill(t,att,why){
  t.alive=false; alive--; if(t.isPlayer) t.rank=alive+1;
  if(att&&att!==t) att.kills++;
  const txt=att&&att!==t?`${att.name} ➜ ${t.name}`:(why||`${t.name} は嵐にのまれた`);
  feed(txt,(att&&att.isPlayer)||t.isPlayer);
  if(t.kind!=='remote') dropAll(t);
  if(t.tag) t.tag.remove(); if(CARS.releaseBy) CARS.releaseBy(t.id);
  bcast({t:'kill',v:t.id,k:att&&att!==t?att.id:null,txt,rank:alive+1}); if(t.gun){ t.gun.parent&&t.gun.parent.remove(t.gun); t.gun=null; }
  if(t.canopy) t.canopy.visible=false;
  t.deadT=0;
  if(att&&att.isPlayer){ showToast('💥 '+t.name+' をたおした！'); renderTop(); }
  if(t.isPlayer){ setTimeout(()=>finish(false),1600); }
  checkWin();
  renderTop();
}
function checkWin(){ if(winDone||alive>1) return; winDone=true; const w=fighters.find(f=>f.alive); bcast({t:'end',w:w?w.id:null,n:w?w.name:''}); if(w&&w.isPlayer) setTimeout(()=>finish(true),900); onMatchEnd(w?w.name:'',w&&w.isPlayer); if(NET.mode==='host'&&!(w&&w.isPlayer)){ $('bAgain').style.display='inline-block'; $('bWait').textContent=''; } }

// ------------------------------------------------------------ effects
const lineMatP=new THREE.LineBasicMaterial({color:'#fff3b0',transparent:true}), lineMatB=new THREE.LineBasicMaterial({color:'#ffd0a0',transparent:true});
function tracer(a,b,mine){ const g=new THREE.BufferGeometry().setFromPoints([a,b]); const l=new THREE.Line(g,(mine?lineMatP:lineMatB).clone()); scene.add(l); fx.push({o:l,t:0,life:0.07,kind:'line'}); }
let softT=null; function soft(){ if(!softT){ const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);softT=new THREE.CanvasTexture(c);} return softT; }
function puff(p,col,s){ const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:soft(),color:col,transparent:true,depthWrite:false})); sp.position.copy(p); sp.scale.setScalar(s); scene.add(sp); fx.push({o:sp,t:0,life:0.35,kind:'puff',s}); }
function flash(p){ const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:soft(),color:'#ffd36a',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})); sp.position.copy(p); sp.scale.setScalar(0.9); scene.add(sp); fx.push({o:sp,t:0,life:0.05,kind:'flash'}); }
function updFx(dt){
  for(let i=fx.length-1;i>=0;i--){ const e=fx[i]; e.t+=dt; const k=e.t/e.life;
    if(k>=1){ scene.remove(e.o); e.o.geometry&&e.o.kind!=='x'&&e.o.geometry.dispose&&e.kind==='line'&&e.o.geometry.dispose(); e.o.material.dispose(); fx.splice(i,1); continue; }
    e.o.material.opacity=1-k; if(e.kind==='puff') e.o.scale.setScalar(e.s*(1+k*1.5)); }
}
function dmgNum(p,n,head,shield){
  tmp.copy(p).project(camera); if(tmp.z>1) return;
  const d=document.createElement('div'); d.className='dnum'; d.textContent=n; d.style.color=head?'#ffd23a':(shield?'#8fd0ff':'#ffffff');
  d.style.left=((tmp.x+1)/2*innerWidth+RR(-14,14))+'px'; d.style.top=((1-tmp.y)/2*innerHeight)+'px'; document.body.appendChild(d);
  requestAnimationFrame(()=>{ d.style.marginTop='-40px'; d.style.opacity=0; }); setTimeout(()=>d.remove(),750);
}
let hitT=null; function hitMark(){ const h=$('bHit'); h.style.opacity=1; clearTimeout(hitT); hitT=setTimeout(()=>h.style.opacity=0,120); }
function feed(txt,hl){ const d=document.createElement('div'); d.textContent=txt; if(hl) d.style.background='rgba(224,102,58,.75)'; $('bFeed').prepend(d); setTimeout(()=>d.remove(),6000); while($('bFeed').children.length>5) $('bFeed').lastChild.remove(); }

// sounds
let nbuf=null;
function noiseBuf(){ if(!nbuf&&actx){ nbuf=actx.createBuffer(1,actx.sampleRate*0.6,actx.sampleRate); const d=nbuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; } return nbuf; }
function gunSound(type,f){
  if(!actx) return; const dist=f.isPlayer?0:Math.hypot(f.x-P.x,f.z-P.z), vol=0.32/(1+dist*0.06); if(vol<0.008) return;
  const t=actx.currentTime, src=actx.createBufferSource(); src.buffer=noiseBuf();
  const lp=actx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=({pistol:2600,smg:3200,rifle:2300,shotgun:1300,sniper:1700}[type])*(dist>40?0.45:1);
  const g=actx.createGain(), dur=type==='sniper'?0.55:(type==='shotgun'?0.35:0.14);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur); src.connect(lp).connect(g).connect(actx.destination); src.start(t); src.stop(t+dur);
  const o=actx.createOscillator(), og=actx.createGain(); o.frequency.setValueAtTime(type==='sniper'?95:150,t); o.frequency.exponentialRampToValueAtTime(40,t+0.12);
  og.gain.setValueAtTime(vol*0.9,t); og.gain.exponentialRampToValueAtTime(0.001,t+0.16); o.connect(og).connect(actx.destination); o.start(t); o.stop(t+0.17);
}
function hitSound(){ if(!actx) return; const t=actx.currentTime,o=actx.createOscillator(),g=actx.createGain(); o.type='square'; o.frequency.value=1400; g.gain.setValueAtTime(0.05,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.06); o.connect(g).connect(actx.destination); o.start(t); o.stop(t+0.07); }

// ------------------------------------------------------------ storm
const SPH=[{wait:45,shrink:35,r:150,dps:1},{wait:35,shrink:30,r:85,dps:2},{wait:30,shrink:25,r:45,dps:5},{wait:20,shrink:20,r:20,dps:8},{wait:15,shrink:18,r:2,dps:10}];
let stormMesh=null;
function landPoint(cx,cz,maxR){ for(let i=0;i<60;i++){ const a=Math.random()*6.283, r=Math.sqrt(Math.random())*maxR, x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r; if(Math.abs(x)<160&&z>-180&&z<145&&gh(x,z)>SEA+1) return {x,z}; } return {x:cx,z:cz}; }
function initStorm(){
  storm={x:0,z:-20,r:300,i:0,stage:'pre',t:0,dps:1,next:null,from:null,tick:0};
  storm.next=nextCircle();
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,uniforms:{time:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float time;varying vec2 vUv;void main(){float s=sin(vUv.x*500.0+time*1.5)*0.5+0.5;float s2=sin(vUv.y*40.0-time*2.5+vUv.x*260.0)*0.5+0.5;float a=(0.16+0.16*s*s2)*(0.55+0.45*smoothstep(0.0,0.25,vUv.y));gl_FragColor=vec4(mix(vec3(0.42,0.2,0.85),vec3(0.8,0.6,1.0),s*s2),a);}'});
  stormMesh=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,96,1,true),mat); stormMesh.renderOrder=5; scene.add(stormMesh);
}
function nextCircle(){ const ph=SPH[storm.i]; if(!ph) return null; const p=landPoint(storm.x,storm.z,Math.max(0,storm.r-ph.r)*0.85); return {x:p.x,z:p.z,r:ph.r}; }
function updStorm(dt){
  const ph=SPH[storm.i]; storm.t+=dt;
  if(!hostSim()){}
  else if(storm.stage==='pre'){ if(storm.t>=25){ storm.stage='wait'; storm.t=0; } }
  else if(ph&&storm.stage==='wait'){ if(storm.t>=ph.wait){ storm.stage='shrink'; storm.t=0; storm.from={x:storm.x,z:storm.z,r:storm.r}; showBanner('嵐が せまってくる！','STORM'); } }
  else if(ph&&storm.stage==='shrink'){ const k=Math.min(1,storm.t/ph.shrink);
    storm.x=storm.from.x+(storm.next.x-storm.from.x)*k; storm.z=storm.from.z+(storm.next.z-storm.from.z)*k; storm.r=storm.from.r+(storm.next.r-storm.from.r)*k; storm.dps=ph.dps;
    if(k>=1){ storm.i++; storm.stage='wait'; storm.t=0; storm.next=nextCircle(); if(!storm.next) storm.stage='end'; } }
  stormMesh.position.set(storm.x,100,storm.z); stormMesh.scale.set(Math.max(storm.r,0.5),320,Math.max(storm.r,0.5)); stormMesh.material.uniforms.time.value=T;
  storm.tick+=dt;
  if(hostSim()&&storm.tick>=1){ storm.tick-=1;
    for(const f of fighters){ if(!f.alive||f.state==='ship') continue; if(Math.hypot(f.x-storm.x,f.z-storm.z)>storm.r) damage(f,storm.dps,null,false); } }
  const out=me.alive&&Math.hypot(P.x-storm.x,P.z-storm.z)>storm.r; $('bStormTint').style.opacity=out?1:0;
  let txt=''; const p2=SPH[storm.i];
  if(storm.stage==='pre') txt=`嵐まで ${Math.ceil(25-storm.t)}秒`;
  else if(storm.stage==='wait'&&p2) txt=`縮小まで ${Math.ceil(p2.wait-storm.t)}秒`;
  else if(storm.stage==='shrink') txt='⚠ 嵐が縮小中';
  else txt='最終エリア';
  $('bStorm').textContent='🌀 '+txt;
}

// ------------------------------------------------------------ ship / drop
let shipPath=null;
function initShip(){
  ship=makeShip(); scene.add(ship);
  const a=Math.random()*Math.PI*2, cx=RR(-30,30), cz=RR(-40,20), L=240;
  shipPath={sx:cx-Math.cos(a)*L, sz:cz-Math.sin(a)*L, ex:cx+Math.cos(a)*L, ez:cz+Math.sin(a)*L, y:110, dur:34, t:0};
  ship.rotation.y=Math.atan2(Math.cos(a),Math.sin(a));
}
function shipPos(){ const k=Math.min(1,shipPath.t/shipPath.dur); return {x:shipPath.sx+(shipPath.ex-shipPath.sx)*k, y:shipPath.y, z:shipPath.sz+(shipPath.ez-shipPath.sz)*k}; }
function jumpOut(f){
  const s=shipPos(); f.state='sky'; f.x=s.x+RR(-1.5,1.5); f.y=s.y-9; f.z=s.z+RR(-1.5,1.5); f.vx=f.vz=0; f.vy=0;
  if(f.isPlayer){ P.x=f.x; P.y=f.y; P.z=f.z; P.vx=P.vz=0; player.g.visible=!fpv; $('bInfo').textContent=''; whoosh(); }
  else { f.ch.g.visible=true; const sp=RP(spots.filter(s=>s.y<40)); f.drop={x:sp.x+RR(-3,3),z:sp.z+RR(-3,3)}; }
}

// ------------------------------------------------------------ bots
const HCOLS=[{shirt:'#46c2b0',pants:'#4a3328',hat:'#d9452b',bag:'#e8962f'},{shirt:'#f0b72f',pants:'#3b4a6b',hat:'#2f6f8f',bag:'#7a5236'},{shirt:'#b66bd8',pants:'#2b2b33',hat:'#f6f0e4',bag:'#e8962f'},{shirt:'#5aa9e6',pants:'#5a4a3a',hat:'#f0b72f',bag:'#5a9e6f'},{shirt:'#ff8fb0',pants:'#3b4a6b',hat:'#3a3a40',bag:'#e8962f'},{shirt:'#5a9e6f',pants:'#6e4a2e',hat:'#d9452b',bag:'#7a5236'},{shirt:'#e9c28f',pants:'#2b2b33',hat:'#7a4bd6',bag:'#e8962f'},{shirt:'#2f6f8f',pants:'#4a3328',hat:'#f0b72f',bag:'#5a9e6f'}];
function botDef(i){ return {id:'b'+i,name:NAMES[i%NAMES.length],human:false,col:{shirt:RP(['#e2553a','#46c2b0','#f0b72f','#5aa9e6','#b66bd8','#5a9e6f','#ff8fb0','#e9c28f','#2f6f8f']),pants:RP(['#4a3328','#3b4a6b','#5a4a3a','#2b2b33','#6e4a2e']),hat:RP(['#d9452b','#2f6f8f','#f6f0e4','#f0b72f','#5a9e6f','#3a3a40']),bag:RP(['#e8962f','#7a5236','#5a9e6f',null])}}; }
function recolorPlayer(col){
  const map={'46c2b0':col.shirt,'4a3328':col.pants,'d9452b':col.hat,'e8962f':col.bag};
  player.g.traverse(o=>{ if(o.isMesh&&o.material&&o.material.color&&!o.userData.orig){ o.userData.orig=o.material.color.getHexString(); } if(o.isMesh&&o.userData.orig&&map[o.userData.orig]) o.material.color.set(map[o.userData.orig]); });
}
function buildFighter(d){
  if(d.id===NET.myId){ const f=newFighter(true,d.name,player); f.id=d.id; f.kind='me'; f.human=true; if(d.col) recolorPlayer(d.col); return f; }
  const ch=makeChar(d.col); scene.add(ch.g); ch.g.visible=false;
  const f=newFighter(false,d.name,ch); f.id=d.id; f.human=!!d.human; f.kind=hostSim()?(d.human?'remote':'bot'):'puppet';
  glider.geometry.userData.shared=true; const can=new THREE.Mesh(glider.geometry,new THREE.MeshToonMaterial({color:d.col.shirt||'#e2553a',gradientMap:grad,side:THREE.DoubleSide}));
  can.rotation.x=-Math.PI/2; can.position.y=0.8; can.visible=false; ch.g.add(can); f.canopy=can;
  f.skill=RR(0.7,1.3)*DIFF[diff].skill; f.jumpAt=RR(0.12,0.92)*34;
  if(d.human){ const tag=document.createElement('div'); tag.className='ntag'; tag.textContent=d.name; document.body.appendChild(tag); f.tag=tag; }
  return f;
}
function itemKey(f){ if(f.kind==='remote'||f.kind==='puppet') return f.ikey; const it=f.slots[f.cur]; return it?(it.kind==='gun'?it.type+':'+it.rar:'h:'+it.type):''; }
function setItemKey(f,key){ key=key||''; if(f.ikey===key) return; f.ikey=key; f.slots=[null,null,null,null,null]; f.cur=0;
  if(key){ const [a,b]=key.split(':'); f.slots[0]=a==='h'?{kind:'heal',type:b,count:1}:{kind:'gun',type:a,rar:+b,ammo:99}; } equip(f); }
function netPos(f,x,y,z){
  const now=performance.now();
  if(f.snapT&&f.placed){ const dt=(now-f.snapT)/1000; if(dt>0.02&&dt<1){ const s=0.6; f.svx=(f.svx||0)*(1-s)+((x-f.nx)/dt)*s; f.svy=(f.svy||0)*(1-s)+((y-f.ny)/dt)*s; f.svz=(f.svz||0)*(1-s)+((z-f.nz)/dt)*s;
    if(Math.hypot(f.svx,f.svz)>40){ f.svx=f.svy=f.svz=0; } } }
  f.snapT=now; f.nx=x; f.ny=y; f.nz=z;
}
function puppetUpdate(f,dt){
  const ch=f.ch; if(f.tag) f.tag.style.display='none';
  if(!f.alive){ f.deadT+=dt; ch.g.rotation.x=Math.max(-Math.PI/2,ch.g.rotation.x-dt*4); if(f.canopy) f.canopy.visible=false; if(f.deadT>4&&ch.g.parent){ scene.remove(ch.g); freeGeo(ch.g); } return; }
  if(f.state==='ship'||!f.placed&&f.nx===0&&f.nz===0){ ch.g.visible=false; return; }
  ch.g.visible=true;
  if(!f.placed){ f.x=f.nx; f.y=f.ny; f.z=f.nz; f.placed=true; }
  const k=Math.min(1,dt*12);
  const ahead=f.snapT?Math.min(0.25,(performance.now()-f.snapT)/1000):0;
  const tx=f.nx+(f.svx||0)*ahead, ty=f.ny+(f.svy||0)*ahead, tz=f.nz+(f.svz||0)*ahead;
  if(Math.hypot(tx-f.x,tz-f.z)>10){ f.x=tx; f.y=ty; f.z=tz; } else { f.x+=(tx-f.x)*k; f.y+=(ty-f.y)*k; f.z+=(tz-f.z)*k; }
  if(f.carId>=0&&CARS.remoteDrive){ ch.g.visible=false; CARS.remoteDrive(f); return; }
  ch.g.position.set(f.x,f.y,f.z); ch.g.rotation.y=lerpAngle(ch.g.rotation.y,f.heading,k);
  f.canopy.visible=!!f.gl;
  animChar(ch,f.mode||'idle',f.hs||0,dt,T);
  if(f.state==='sky'&&!f.gl) ch.hip.rotation.x=1.1;
  if(f.mode==='idle'||f.mode==='walk'||f.mode==='air'||f.mode==='crouch'||f.mode==='cwalk') holdPose(f,f.pitch||0);
  if(f.tag){ tmp.set(f.x,f.y+2.35,f.z); const d=camera.position.distanceTo(tmp); tmp.project(camera);
    if(tmp.z<1&&d<140&&Math.abs(tmp.x)<1.05&&Math.abs(tmp.y)<1.05){ f.tag.style.display='block'; f.tag.style.left=((tmp.x+1)/2*innerWidth)+'px'; f.tag.style.top=((1-tmp.y)/2*innerHeight)+'px'; } }
}
function bestGunFor(f,dist){
  let best=-1,score=-1;
  f.slots.forEach((it,i)=>{ if(!it||it.kind!=='gun') return; const w=WP[it.type]; let s=(1+it.rar*0.15)*(1/(1+Math.abs(dist-w.pref)/w.pref)); if(it.ammo<=0) s*=0.5; if(s>score){score=s;best=i;} });
  return best;
}
function botThink(b){
  // target
  let best=null,bd=1e9;
  const hasGun=b.slots.some(s=>s&&s.kind==='gun');
  const range=hasGun?(b.slots.some(s=>s&&s.type==='sniper')?140:85):20;
  const cands=fighters.filter(f=>f!==b&&f.alive&&f.state==='play').map(f=>({f,d:Math.hypot(f.x-b.x,f.y-b.y,f.z-b.z)})).filter(c=>c.d<range).sort((a,c)=>a.d-c.d).slice(0,3);
  for(const c of cands){ if(los(b,c.f)){ best=c.f; bd=c.d; break; } }
  if(best!==b.target){ b.react=(0.35+Math.random()*0.5)/b.skill*DIFF[diff].react; }
  b.target=best;
  // goal
  b.goal=null;
  const inNext=storm.next?Math.hypot(b.x-storm.next.x,b.z-storm.next.z)<storm.next.r*0.85:true;
  const inCur=Math.hypot(b.x-storm.x,b.z-storm.z)<storm.r*0.85;
  if(!inCur||(!inNext&&storm.stage!=='pre'&&(storm.stage==='shrink'||storm.t>10))){ const c=storm.next||storm; b.goal={x:c.x+RR(-5,5),z:c.z+RR(-5,5)}; return; }
  const free=b.slots.some(s=>!s), wantGun=!hasGun||b.slots.filter(s=>s&&s.kind==='gun').length<2;
  if(free||wantGun){ let nl=null,nd=60; for(const L of loot){ if(L.it.kind==='heal'&&!free) continue; if(b.badLoot&&b.badLoot.has(L)) continue; const d=Math.hypot(L.x-b.x,L.z-b.z)+Math.abs(L.y-b.y)*2; if(d<nd&&Math.hypot(L.x-storm.x,L.z-storm.z)<storm.r){nd=d;nl=L;} } if(nl){ b.goal={x:nl.x,z:nl.z,loot:nl}; return; } }
  if(!b.wander||Math.hypot(b.wander.x-b.x,b.wander.z-b.z)<4||Math.random()<0.02){ const c=storm.next||storm; b.wander=landPoint(c.x,c.z,Math.max(5,(c.r||20)*0.6)); }
  b.goal=b.wander;
}
function botUpdate(b,dt){
  const ch=b.ch;
  if(!b.alive){ if(b.knockT>0){ b.knockT-=dt; b.vy-=26*dt; b.x+=b.vx*dt; b.z+=b.vz*dt; b.y=Math.max(groundAt(b.x,b.z,b.y),b.y+b.vy*dt); ch.g.position.set(b.x,b.y,b.z); }
    b.deadT+=dt; ch.g.rotation.x=Math.max(-Math.PI/2,ch.g.rotation.x-dt*4); if(b.deadT>4&&ch.g.parent){ scene.remove(ch.g); freeGeo(ch.g); } return; }
  if(b.state==='ship'){ if(shipPath.t>=b.jumpAt||shipPath.t>=shipPath.dur) jumpOut(b); return; }
  if(b.state==='sky'){
    const dx=b.drop.x-b.x, dz=b.drop.z-b.z, d=Math.hypot(dx,dz)||1, g=groundAt(b.x,b.z,b.y);
    const glide=b.y-g<28; b.canopy.visible=glide;
    const sp=glide?9:15; const mv=Math.min(sp*dt,d);
    b.x+=dx/d*mv; b.z+=dz/d*mv; b.y+=(glide?-3:-26)*dt; b.heading=Math.atan2(dx,dz);
    if(b.y<=g){ b.y=g; b.state='play'; b.canopy.visible=false; b.grounded=true; }
    ch.g.position.set(b.x,b.y,b.z); ch.g.rotation.y=b.heading; b.mode=glide?'glide':'air'; b.gl=glide; b.hs=0; animChar(ch,b.mode,0,dt,T); ch.hip.rotation.x=glide?0.15:1.1;
    return;
  }
  b.think-=dt; if(b.think<=0){ b.think=0.25+Math.random()*0.15; botThink(b); }
  b.cool=Math.max(0,b.cool-dt); b.react-=dt;
  // reload
  if(b.reloadT>0){ b.reloadT-=dt; if(b.reloadT<=0){ const it=b.slots[b.cur]; if(it&&it.kind==='gun') it.ammo=WP[it.type].mag; b.reloadT=0; } }
  let mx=0,mz=0,speed=5.2,jump=false;
  const t=b.target&&b.target.alive?b.target:null;
  if(t){
    const dx=t.x-b.x, dz=t.z-b.z, d=Math.hypot(dx,dz)||1;
    const gi=bestGunFor(b,d); if(gi>=0&&gi!==b.cur){ b.cur=gi; equip(b); }
    const it=b.slots[b.cur], pref=it&&it.kind==='gun'?WP[it.type].pref:3;
    const ux=dx/d, uz=dz/d; if(Math.random()<0.01) b.strafe*=-1;
    const app=d>pref*1.3?1:(d<pref*0.6?-0.7:0);
    mx=ux*app+(-uz)*b.strafe*0.8; mz=uz*app+ux*b.strafe*0.8; const l=Math.hypot(mx,mz)||1; mx/=l; mz/=l;
    if(Math.random()<0.006) jump=true;
    if(!(b.crouchT>0)&&Math.random()<0.005) b.crouchT=RR(1.2,3.5);
    if(b.crouchT>0){ b.crouchT-=dt; mx*=0.45; mz*=0.45; jump=false; }
    b.heading=Math.atan2(dx,dz);
    if(it&&it.kind==='gun'&&b.react<=0&&b.cool<=0){
      const o=eye(b), tgt=V(t.x+t.vx*0.06*d/30,t.y+((t.mode==='crouch'||t.mode==='cwalk')?0.8:1.15),t.z+t.vz*0.06*d/30), dir=tgt.sub(o).normalize();
      const err=(0.025+d*0.0009)/b.skill; const dj=jitter(dir,err);
      fire(b,o,dj,0.9);
      if(!WP[it.type].auto) b.cool+=RR(0.1,0.5); b.cool+=DIFF[diff].pause*RR(0.5,1.5);
    }
  } else if(b.goal){
    b.crouchT=0;
    let gx=b.goal.x, gz=b.goal.z;
    { // inside a house and the goal is outside → walk out through the door first
      const inR=(h,x,z,m)=>x>h.cx-h.w/2-m&&x<h.cx+h.w/2+m&&z>h.cz-h.d/2-m&&z<h.cz+h.d/2+m;
      const h=OPEN_HOUSES.find(h=>h.f!==undefined&&inR(h,b.x,b.z,0)&&b.y<h.wallTop-0.5&&b.y>h.groundY-0.9);
      if(h&&!inR(h,gx,gz,0)){ const fi=faceInfo(h.cx,h.cz,h.w,h.d,h.f,0); const ix=fi.x-fi.nx*1.3, iz=fi.z-fi.nz*1.3;
        if(b.exitH!==h){ b.exitH=h; b.exitStage=0; }
        if(b.exitStage===0&&Math.hypot(ix-b.x,iz-b.z)<0.9) b.exitStage=1;
        if(b.exitStage===0){ gx=ix; gz=iz; } else { gx=fi.x+fi.nx*2.5; gz=fi.z+fi.nz*2.5; } }
      else b.exitH=null; }
    const dx=gx-b.x, dz=gz-b.z, d=Math.hypot(dx,dz);
    if(d>0.8){ mx=dx/d; mz=dz/d; speed=d>25?7.5:5.2; b.heading=Math.atan2(dx,dz); }
    // heal when safe
    if(b.hp<60||b.sh<40){ const hi=b.slots.findIndex(s=>s&&s.kind==='heal'&&((s.type==='potion'&&b.sh<80)||(s.type!=='potion'&&b.hp<HEALS[s.type].max)));
      if(hi>=0){ if(b.cur!==hi){ b.cur=hi; equip(b); } b.healT+=dt; mx*=0.4; mz*=0.4; const it=b.slots[hi], h=HEALS[it.type];
        if(b.healT>=h.time){ applyHeal(b,it); b.healT=0; } } }
  }
  // loot we stand over but can't reach (on a roof above it, under a floor…) → give up on it
  if(!t&&b.goal&&b.goal.loot&&Math.hypot(b.goal.loot.x-b.x,b.goal.loot.z-b.z)<2&&Math.abs(b.goal.loot.y-b.y)>=1.8){ (b.badLoot||(b.badLoot=new Set())).add(b.goal.loot); b.goal=null; b.think=0; }
  // stuck detection
  b.lastProg+=dt; if(b.lastProg>2.5){ if(b.progPos&&Math.hypot(b.x-b.progPos.x,b.z-b.progPos.z)<1.2&&(mx||mz)){ jump=true; b.wander=null; b.strafe*=-1; b.stuckN=(b.stuckN||0)+1; if(b.goal&&b.goal.loot&&b.stuckN>=3){ (b.badLoot||(b.badLoot=new Set())).add(b.goal.loot); b.think=0; } } else b.stuckN=0; b.progPos={x:b.x,z:b.z}; b.lastProg=0; }
  entPhys(b,dt,mx,mz,speed,jump);
  // pickups
  for(let i=loot.length-1;i>=0;i--){ const L=loot[i]; if(Math.abs(L.x-b.x)<1.6&&Math.abs(L.z-b.z)<1.6&&Math.abs(L.y-b.y)<1.8){ if(giveItem(b,L.it)){ removeLoot(L); if(b.slots[b.cur]&&!b.gun) equip(b); } } }
  if(!b.slots[b.cur]){ const gi=b.slots.findIndex(s=>s&&s.kind==='gun'); if(gi>=0){ b.cur=gi; equip(b); } }
  ch.g.position.set(b.x,b.y,b.z); ch.g.rotation.y=lerpAngle(ch.g.rotation.y,b.heading,Math.min(1,dt*10));
  ch.g.rotation.x=b.knockT>0?-Math.sin(Math.min(1,(0.9-b.knockT)/0.9)*Math.PI)*1.3:0;
  const hs=Math.hypot(b.vx,b.vz);
  b.mode=b.climbing?'climb':(b.swim?'swim':(!b.grounded?'air':(b.crouchT>0&&t?(hs>0.4?'cwalk':'crouch'):(hs>0.4?'walk':'idle')))); b.hs=hs; b.gl=false;
  animChar(ch,b.mode,hs,dt,T);
  b.pitch=t?Math.atan2(-(t.y-b.y),Math.hypot(t.x-b.x,t.z-b.z))*0.6:0;
  if(!b.climbing&&!b.swim) holdPose(b,b.pitch);
}
function applyHeal(f,it){
  const h=HEALS[it.type]; if(NET.mode==='client'&&f.isPlayer) send({t:'heal',ty:it.type});
  if(h.sh) f.sh=Math.min(100,f.sh+h.sh); else f.hp=Math.min(h.max,f.hp+h.hp);
  it.count--; if(it.count<=0){ f.slots[f.cur]=null; equip(f); const gi=f.slots.findIndex(s=>s&&s.kind==='gun'); if(gi>=0){ f.cur=gi; equip(f); } }
  if(f.isPlayer){ renderBars(); renderSlots(); chime(3); }
}

// ------------------------------------------------------------ player input
let fireHeld=false, firePressed=false, aim=false;
let healHold=false;
ACT_HANDLERS.push((a,down)=>{
  if(!B.on||!me) return;
  if(a==='fire'){ fireHeld=down; if(down) firePressed=true; return; }
  if(a==='aim'){ if(OPTS.aimToggle){ if(down) aim=!aim; } else aim=down; return; }
  if(a==='heal'){
    if(down){ if(!me.alive||me.state!=='play'||CARS.driving) return; const i=bestHealSlot(); if(i<0){ showToast(me.slots.some(s=>s&&s.kind==='heal')?'いまは回復できない（もう満タン）':'回復アイテムを持っていないよ（➕を拾ってね）'); return; }
      if(i!==me.cur) switchSlot(i); healHold=true; fireHeld=true; firePressed=true; }
    else if(healHold){ healHold=false; fireHeld=false; }
    return;
  }
  if(!down||!me.alive) return;
  if(a==='pick') pickNearest(true);
  else if(a==='reload') startReload(me);
  else if(a.startsWith('slot')) switchSlot(+a.slice(4)-1);
  else if(a==='nextWep') cycleSlot(1);
  else if(a==='prevWep') cycleSlot(-1);
});
function bestHealSlot(){
  let best=-1,score=0;
  me.slots.forEach((s,i)=>{ if(!s||s.kind!=='heal') return; const h=HEALS[s.type]; let sc=0;
    if(h.sh){ if(me.sh<100) sc=me.hp>=60?3:1; }
    else if(me.hp<h.max) sc=me.hp<50?(s.type==='medkit'&&me.hp<40?5:4):2;
    if(sc>score){ score=sc; best=i; } });
  return best;
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
// wheel / trackpad: add up the scroll and switch one weapon at a time
let wheelAcc=0, wheelT=-1e9, wheelLast=-1e9;
canvas.addEventListener('wheel',e=>{ if(!B.on||!me||!me.alive) return;
  const now=performance.now(); if(now-wheelLast>300) wheelAcc=0; wheelLast=now;
  wheelAcc+=e.deltaY; if(Math.abs(wheelAcc)<45||now-wheelT<170) return;
  cycleSlot(wheelAcc>0?1:-1); wheelAcc=0; wheelT=now; },{passive:true});
function cycleSlot(dir){ for(let k=1;k<=5;k++){ const i=(me.cur+dir*k+50)%5; if(me.slots[i]){ switchSlot(i); return; } } }
function switchSlot(i){ if(i===me.cur) return; me.cur=i; equip(me); renderAmmo(); const it=me.slots[i]; if(it) showToast((it.kind==='gun'?'🔫 ':'➕ ')+iname(it)+(it.kind==='gun'?'（'+RAR[it.rar].n+'）':'')); }
const tb=(id,down,up)=>{ const el=$(id); el.addEventListener('touchstart',e=>{e.preventDefault();down();}); if(up) el.addEventListener('touchend',e=>{e.preventDefault();up();}); };
tb('tFire',()=>{fireHeld=true;firePressed=true;},()=>{fireHeld=false;});
tb('tAim',()=>{aim=!aim; $('tAim').style.background=aim?'rgba(224,102,58,.6)':'';});
tb('tReload',()=>me&&startReload(me));
tb('tPick',()=>pickNearest(true));
let nearLoot=null;
function pickNearest(force){
  if(!nearLoot) return; const L=nearLoot, it=L.it;
  if(NET.mode==='client'){ const free=me.slots.some(s=>!s)||(it.kind==='heal'&&me.slots.some(s=>s&&s.kind==='heal'&&s.type===it.type));
    if(L.pending&&T-L.pending<1.5) return; if(!free&&!force) return; L.pending=T; send({t:'pick',id:L.id,swap:!free}); return; }
  if(giveItem(me,it)){ removeLoot(L); chime(2); renderSlots(); renderAmmo(); return; }
  if(!force) return;
  const old=me.slots[me.cur]; me.slots[me.cur]=it; removeLoot(L);
  if(old) spawnLoot(old,P.x,Math.max(groundAt(P.x,P.z,P.y+0.5),SEA),P.z);
  equip(me); renderAmmo(); chime(2);
}

function dropMsg(it){ return {t:'drop',it,x:r2(P.x+RR(-0.8,0.8)),y:r2(Math.max(groundAt(P.x,P.z,P.y+0.5),SEA)),z:r2(P.z+RR(-0.8,0.8))}; }
function receiveItem(it,swap){
  if(swap){ const old=me.slots[me.cur]; me.slots[me.cur]=it; if(old) send(dropMsg(old)); equip(me); }
  else if(!giveItem(me,it)) send(dropMsg(it));
  chime(2); renderSlots(); renderAmmo();
}
// ------------------------------------------------------------ aim assist / enemy hp bars
const assistLos=new Map();
function aimAssist(dt,gun){
  if(!OPTS.aimAssist||!gun||!(aim||fireHeld)) return;
  const o=camera.position, fwd=new THREE.Vector3(); camera.getWorldDirection(fwd);
  const maxA=(aim?0.14:0.1), range=gun.type==='sniper'?220:(gun.type==='shotgun'?25:90);
  let best=null, bestA=maxA, bestV=null;
  for(const f of fighters){
    if(f===me||!f.alive||f.state!=='play') continue;
    const v=new THREE.Vector3(f.x,f.y+1.15,f.z).sub(o); const L=v.length(); if(L>range||L<1.5) continue; v.divideScalar(L);
    const a=Math.acos(clamp(v.dot(fwd),-1,1)); if(a>=bestA) continue;
    let c=assistLos.get(f); if(!c||T-c.t>0.25){ c={t:T,ok:los(me,f)}; assistLos.set(f,c); }
    if(!c.ok) continue; best=f; bestA=a; bestV=v;
  }
  if(!best) return;
  const k=Math.min(1,dt*(aim?7:4.5))*(1-bestA/maxA*0.4);
  cam.yaw=lerpAngle(cam.yaw,Math.atan2(-bestV.x,-bestV.z),k);
  cam.pitch+=(clamp(-Math.asin(bestV.y),-1.3,1.3)-cam.pitch)*k;
}
function updHpBars(){
  for(const f of fighters){
    if(f.isPlayer) continue;
    const show=f.alive&&f.hpT&&f.hpT>T&&f.state==='play';
    if(!show){ if(f.hpb) f.hpb.style.display='none'; continue; }
    if(!f.hpb){ f.hpb=document.createElement('div'); f.hpb.className='hpb'; f.hpb.innerHTML='<i></i><b></b>'; document.body.appendChild(f.hpb); }
    tmp.set(f.x,f.y+2.15,f.z).project(camera);
    if(tmp.z>1||Math.abs(tmp.x)>1.05||Math.abs(tmp.y)>1.05){ f.hpb.style.display='none'; continue; }
    f.hpb.style.display='block'; f.hpb.style.left=((tmp.x+1)/2*innerWidth)+'px'; f.hpb.style.top=((1-tmp.y)/2*innerHeight)+'px';
    const hp=clamp(f.hp,0,100), sh=clamp(f.sh,0,100);
    f.hpb.firstChild.style.width=hp/2+'%'; f.hpb.lastChild.style.left=hp/2+'%'; f.hpb.lastChild.style.width=sh/2+'%';
  }
}
// ------------------------------------------------------------ HUD
let lastTop='';
function renderTop(){ const s=`👤 残り ${alive}`, k=`💥 キル ${me?me.kills:0}`; if(s+k!==lastTop){ lastTop=s+k; $('bAlive').textContent=s; $('bKills').textContent=k; } }
function renderBars(){ $('bHp').style.width=me.hp+'%'; $('bSh').style.width=me.sh+'%'; $('bHpT').textContent=Math.ceil(me.hp); $('bShT').textContent=Math.ceil(me.sh); }
function renderSlots(){
  const el=$('bSlots'); el.innerHTML='';
  me.slots.forEach((it,i)=>{ const d=document.createElement('div'); d.className='slot'+(i===me.cur?' cur':'');
    if(it){ d.style.borderColor=icol(it); d.innerHTML=`<b>${it.kind==='gun'?['🔫','🔫','🔫','💥','🎯'][WTYPES.indexOf(it.type)]:'➕'}</b>${iname(it)}${it.kind==='heal'?' ×'+it.count:''}`; }
    else d.innerHTML=`<span style="opacity:.4">${i+1}</span>`;
    d.addEventListener('click',()=>switchSlot(i)); d.addEventListener('touchstart',e=>{e.preventDefault();switchSlot(i);});
    el.appendChild(d); });
}
function renderAmmo(){ const it=me.slots[me.cur]; let s='';
  if(it&&it.kind==='gun') s=me.reloadT>0?'リロード中…':`${it.ammo} / ${WP[it.type].mag}`;
  else if(it) s=isTouch?`${HEALS[it.type].name}：「撃つ」長押しで使う`:`${HEALS[it.type].name}：${kn('fire')} 長押し（または ${kn('heal')}）で使う`;
  $('bAmmo').textContent=s; }

// ------------------------------------------------------------ main hooks
B.pre=dt=>{
  if(!me) return false;
  if(!me.alive||ended){ jumpQ=false; if(!me.alive) player.g.rotation.x=Math.max(-Math.PI/2,player.g.rotation.x-dt*4); return true; }
  if(me.state==='ship'){
    const s=shipPos(); P.x=s.x; P.y=s.y-6; P.z=s.z; player.g.visible=false;
    if(jumpQ||shipPath.t>=shipPath.dur){ jumpQ=false; jumpOut(me); }
    return true;
  }
  if(me.state==='sky'){
    let ix=0,iz=0; if(held.forward) iz+=1; if(held.back) iz-=1; if(held.right) ix+=1; if(held.left) ix-=1;
    if(joy.id!==null){ ix+=joy.x; iz-=joy.y; }
    const fx=-Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),rx=Math.cos(cam.yaw),rz=-Math.sin(cam.yaw);
    const mx=fx*iz+rx*ix, mz=fz*iz+rz*ix;
    P.vx+=(mx*20-P.vx)*Math.min(1,dt*2); P.vz+=(mz*20-P.vz)*Math.min(1,dt*2);
    P.x=clamp(P.x+P.vx*dt,-185,185); P.z=clamp(P.z+P.vz*dt,-205,165); P.y-=(iz>0.5?34:26)*dt;
    const g=groundAt(P.x,P.z,P.y);
    if(P.y-g<30||jumpQ){ jumpQ=false; me.state='play'; P.gliding=true; P.vy=-2.3; P.heading=cam.yaw+Math.PI; P.grounded=false; whoosh(); }
    if(P.y<=g){ P.y=g; me.state='play'; }
    player.g.visible=!fpv; player.g.position.set(P.x,P.y,P.z); player.g.rotation.y=cam.yaw+Math.PI;
    animChar(player,'air',0,dt,T); player.hip.rotation.x=1.15;
    return true;
  }
  return false;
};
B.post=dt=>{
  if(!me) return;
  tGame+=dt;
  // ship
  if(ship){ shipPath.t+=dt; const s=shipPos(); ship.position.set(s.x,s.y,s.z); ship.userData.prop.rotation.z+=dt*12;
    if(shipPath.t>shipPath.dur+25){ scene.remove(ship); ship=null; } }
  if(storm) updStorm(dt);
  // sync player fighter
  me.x=P.x; me.y=P.y; me.z=P.z; me.vx=P.vx; me.vz=P.vz;
  const st=me.state, playing=st==='play'&&me.alive&&!ended;
  // camera rig
  const it=me.slots[me.cur], gun=it&&it.kind==='gun'?it:null;
  const scoped=playing&&aim&&gun&&gun.type==='sniper'&&me.reloadT<=0;
  B.scoped=scoped; $('bScope').style.display=scoped?'block':'none';
  if(scoped) player.g.visible=false; else if(st!=='ship'&&!CARS.driving) player.g.visible=!fpv;
  B.side=playing&&!CARS.driving?0.75:0; B.dist=CARS.driving?8.5:st==='ship'?36:(st==='sky'?9:(playing&&aim?2.6:4.4));
  const fov=scoped?14:(playing&&aim?46:62); if(Math.abs(camera.fov-fov)>0.05){ camera.fov+=(fov-camera.fov)*Math.min(1,dt*14); camera.updateProjectionMatrix(); }
  $('cross').style.display=playing&&!scoped?'block':'none';
  // crosshair turns red when it is on an enemy
  if(playing&&gun&&((B.crossT=(B.crossT||0)+1)%3===0)){
    const o=camera.position.clone(), d=new THREE.Vector3(); camera.getWorldDirection(d);
    const rng=WP[gun.type].range, ht=rayFighters(o,d,rng,me,true), on=ht&&rayWorld(o,d,ht.t)>=ht.t-0.3;
    $('cross').style.borderColor=on?'#ff5a4a':'#fff';
  }
  if(playing&&!CARS.driving){
    // heading & pose
    const holding=!!it&&!P.gliding&&!P.climbing&&!P.swim;
    if(holding){ P.heading=cam.yaw+Math.PI; player.g.rotation.y=P.heading; holdPose(me,cam.pitch); }
    me.cool=Math.max(0,me.cool-dt);
    if(me.reloadT>0){ me.reloadT-=dt; if(me.reloadT<=0){ me.reloadT=0; if(gun) gun.ammo=WP[gun.type].mag; } renderAmmo(); }
    if(gun&&!P.climbing&&(fireHeld&&(WP[gun.type].auto||firePressed))){
      const o=camera.position.clone(), d=new THREE.Vector3(); camera.getWorldDirection(d);
      const along=(P.x-o.x)*d.x+(P.y+1.4-o.y)*d.y+(P.z-o.z)*d.z; if(along>0) o.addScaledVector(d,along); if(insideSolid(o.x,o.y,o.z)) o.set(P.x,P.y+1.45,P.z);
      const moving=Math.hypot(P.vx,P.vz)>1;
      let sm=(aim?0.3:0.75)*(moving?1.15:1)*(P.grounded?1:1.4); if(T-(me.lastShot||-9)>0.45) sm*=0.25; if(P.crouch) sm*=0.6;
      if(gun.type==='sniper'&&!scoped) sm=35;
      fire(me,o,d,sm);
    }
    if(it&&it.kind==='heal'){
      if(fireHeld){ const h=HEALS[it.type];
        const useful=h.sh?me.sh<100:me.hp<h.max;
        if(!useful){ if(firePressed) showToast('いまは使えない'); }
        else { me.healT+=dt; $('bHeal').style.display='block'; $('bHeal').firstChild.style.width=(me.healT/h.time*100)+'%'; if(me.healT>=h.time){ me.healT=0; applyHeal(me,it); } } }
      else { me.healT=0; $('bHeal').style.display='none'; }
    } else $('bHeal').style.display='none';
    firePressed=false;
    // loot nearby
    nearLoot=null; let nd=2.3;
    for(const L of loot){ const d=Math.hypot(L.x-P.x,L.z-P.z); if(d<nd&&Math.abs(L.y-P.y)<2){ nd=d; nearLoot=L; } }
    if(nearLoot){
      const free=me.slots.some(s=>!s)||(nearLoot.it.kind==='heal'&&me.slots.some(s=>s&&s.kind==='heal'&&s.type===nearLoot.it.type));
      if(free) pickNearest(false);
      else { const L=nearLoot.it; $('bPrompt').style.display='block'; $('bPrompt').innerHTML=`${isTouch?'「拾う」':'['+kn('pick')+']'} 持ちかえる：<span style="color:${icol(L)}">${iname(L)}${L.kind==='gun'?'（'+RAR[L.rar].n+'）':''}</span>`; }
    }
    if(!nearLoot||me.slots.some(s=>!s)) $('bPrompt').style.display='none';
  } else { firePressed=false; $('bPrompt').style.display='none'; }
  // bots
  for(const f of fighters){ if(f.kind==='bot') botUpdate(f,dt); else if(f.kind==='remote'||f.kind==='puppet') puppetUpdate(f,dt); }
  // my state for the network
  me.heading=st==='play'?P.heading:cam.yaw+Math.PI; me.pitch=cam.pitch; me.gl=P.gliding; me.hs=Math.hypot(P.vx,P.vz);
  me.mode=st==='sky'?'air':(P.climbing?'climb':(P.swim?'swim':(P.gliding?'glide':(!P.grounded?'air':(P.crouch?(me.hs>0.4?'cwalk':'crouch'):(me.hs>0.4?'walk':'idle'))))));
  netT+=dt;
  if(netT>=1/15&&NET.mode!=='solo'){ netT=0;
    if(NET.mode==='host') sendSnaps();
    else if(me.alive) send({t:'st',x:r2(P.x),y:r2(P.y),z:r2(P.z),h:r2(me.heading),p:r2(me.pitch),m:me.mode,hs:r2(me.hs),ik:itemKey(me),gl:me.gl,s:me.state,c:CARS.myPose()}); }
  // loot spin
  if(playing&&!CARS.driving) aimAssist(dt,gun);
  updSpectate();
  updHpBars();
  { const cp=camera.position, far=B.scoped?160:75, f2=far*far; for(const L of loot){ const dx=L.x-cp.x, dz=L.z-cp.z, v=dx*dx+dz*dz<f2; if(L.g.visible!==v) L.g.visible=v; if(v){ L.m.rotation.y+=dt*1.5; L.m.position.y=0.55+Math.sin(T*2+L.ph)*0.08; } } }
  updFx(dt);
  renderTop();
  if(st==='ship') $('bInfo').innerHTML=`${isTouch?'「ジャンプ」':kn('jump')} で飛び降りる！<br><small>${Math.max(0,Math.ceil(shipPath.dur-shipPath.t))}秒後に強制降下</small>`;
};
B.map=()=>{
  if(!storm) return;
  const S=340, sc=S/150, m=(x,z)=>[S/2+(x-P.x)*sc,S/2+(z-P.z)*sc];
  const c=mapCtx; c.save();
  const [cx,cy]=m(storm.x,storm.z);
  c.fillStyle='rgba(120,50,220,0.4)'; c.beginPath(); c.rect(0,0,S,S); c.arc(cx,cy,Math.max(1,storm.r*sc),0,Math.PI*2,true); c.fill();
  c.strokeStyle='#fff'; c.lineWidth=3; c.beginPath(); c.arc(cx,cy,Math.max(1,storm.r*sc),0,Math.PI*2); c.stroke();
  if(storm.next&&storm.stage!=='pre'){ const [nx,ny]=m(storm.next.x,storm.next.z); c.setLineDash([8,6]); c.lineWidth=2; c.beginPath(); c.arc(nx,ny,storm.next.r*sc,0,Math.PI*2); c.stroke(); c.setLineDash([]); }
  if(ship&&me.state==='ship'){ const a=m(shipPath.sx,shipPath.sz), b=m(shipPath.ex,shipPath.ez), s=shipPos(), p=m(s.x,s.z);
    c.strokeStyle='rgba(255,255,255,.8)'; c.setLineDash([10,8]); c.lineWidth=3; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.setLineDash([]);
    c.fillStyle='#e2553a'; c.beginPath(); c.arc(p[0],p[1],8,0,7); c.fill(); }
  c.restore();
};

// ------------------------------------------------------------ begin / end
function beginCommon(){
  if(CARS.reset) CARS.reset();
  started=true; B.on=true; ended=false; winDone=false;
  $('title').style.display='none'; lob.style.display='none'; mapwrap.style.opacity=1; hud.style.display='none'; $('viewTag').style.display='none';
  ui.classList.add('on'); $('cross').classList.add('battle');
  initAudio(); if(!isTouch) lockPtr();
  for(const it of items){ if(it.alive){ it.alive=false; scene.remove(it.m); } }
  for(const n of npcs){ n.ch.g.visible=false; n.x=n.z=1e6; n.b.style.display='none'; }
}
function afterBegin(){
  me=fighters.find(f=>f.kind==='me'); me.state='ship'; alive=fighters.length; NF=fighters.length;
  P.gliding=false; P.vx=P.vz=P.vy=0;
  cam.pitch=0.42; cam.yaw=ship.rotation.y+Math.PI+0.5;
  renderSlots(); renderBars(); renderAmmo(); renderTop();
  showBanner('バトル スタート！',NET.mode==='solo'?'HIDAMARI ROYALE':'ONLINE · '+NF+'人');
}
function beginLocal(humans,withBots){ // solo or host
  beginCommon(); buildSpots(); seedLoot(); initShip(); initStorm();
  const defs=humans.slice(); if(withBots) for(let i=0;defs.length<NSIZE;i++) defs.push(botDef(i));
  fighters=defs.map(buildFighter);
  afterBegin();
  if(NET.mode==='host'){
    const msg={t:'start',fighters:defs,ship:shipPath,storm:{x:storm.x,z:storm.z,r:storm.r,next:storm.next},loot:[]};
    const all=loot.map(L=>[L.id,L.it,r2(L.x),r2(L.y),r2(L.z)]);
    for(const [id,c] of NET.conns) if(c.open){ c.send(Object.assign({you:id},msg)); for(let i=0;i<all.length;i+=40) c.send({t:'lootInit',l:all.slice(i,i+40)}); }
    netLive=true;
  }
}
function beginClient(m){
  NET.myId=m.you; beginCommon();
  initStorm(); Object.assign(storm,{x:m.storm.x,z:m.storm.z,r:m.storm.r,next:m.storm.next});
  shipPath=Object.assign({},m.ship,{t:0}); ship=makeShip(); scene.add(ship); ship.rotation.y=Math.atan2(shipPath.ex-shipPath.sx,shipPath.ez-shipPath.sz);
  for(const [id,it,x,y,z] of m.loot) spawnLoot(it,x,y,z,id);
  fighters=m.fighters.map(buildFighter);
  afterBegin();
}
function sendSnaps(){
  const f=fighters.map(f=>[f.id,r2(f.x),r2(f.y),r2(f.z),r2(f.heading),r2(f.pitch||0),f.mode||'idle',f.alive?1:0,itemKey(f),f.gl?1:0,f.state,r2(f.hs||0),...(f.kind==='me'?CARS.myPose():[f.carId,r2(f.carH),r2(f.carP),r2(f.carR)]),Math.ceil(f.hp),Math.ceil(f.sh)]);
  const s=[r2(storm.x),r2(storm.z),r2(storm.r),storm.stage,storm.i,r2(storm.t),storm.next?r2(storm.next.x):null,storm.next?r2(storm.next.z):0,storm.next?storm.next.r:0];
  for(const [id,c] of NET.conns){ if(!c.open) continue; const rf=byId(id); c.send({t:'snap',f,s,a:alive,y:rf?[Math.ceil(rf.hp),Math.ceil(rf.sh),rf.kills]:null}); }
}
function applySnap(m){
  if(!B.on) return;
  for(const a of m.f){ const f=byId(a[0]); if(!f||f===me) continue;
    netPos(f,a[1],a[2],a[3]); f.heading=a[4]; f.pitch=a[5]; f.mode=a[6]; setItemKey(f,a[8]); f.gl=!!a[9]; f.state=a[10]; f.hs=a[11]; f.carId=a[12]; f.carH=a[13]; f.carP=a[14]; f.carR=a[15]; if(a[16]!==undefined){ f.hp=a[16]; f.sh=a[17]; } }
  const s=m.s, prev=storm.stage;
  storm.x=s[0]; storm.z=s[1]; storm.r=s[2]; storm.stage=s[3]; storm.i=s[4]; storm.t=s[5]; storm.next=s[6]===null?null:{x:s[6],z:s[7],r:s[8]};
  if(prev!=='shrink'&&storm.stage==='shrink') showBanner('嵐が せまってくる！','STORM');
  alive=m.a;
  if(m.y&&me.alive){ const ch=me.hp!==m.y[0]||me.sh!==m.y[1]; me.hp=m.y[0]; me.sh=m.y[1]; me.kills=m.y[2]; if(ch) renderBars(); }
}
function onKillMsg(m){
  const v=byId(m.v), k=m.k?byId(m.k):null; if(!v||!v.alive) return;
  v.alive=false; v.deadT=0; if(v.gun){ v.gun.parent&&v.gun.parent.remove(v.gun); v.gun=null; } if(v.canopy) v.canopy.visible=false; if(v.tag) v.tag.remove(); if(CARS.releaseBy) CARS.releaseBy(v.id);
  feed(m.txt,k===me||v===me);
  if(k===me){ showToast('💥 '+v.name+' をたおした！'); }
  if(v===me){ me.rank=m.rank; for(const it of me.slots) if(it) send(dropMsg(it)); me.slots=[null,null,null,null,null]; equip(me); setTimeout(()=>finish(false),1600); }
  renderTop();
}
// host side
function onHostMsg(c,m){
  if(m.t==='hello'){
    if(m.v!==GAME_VER){ c.send({t:'old',v:GAME_VER}); setTimeout(()=>c.close(),1500); showToast('⚠ 古いバージョンの人が入ろうとしたよ（更新してもらってね）'); return; }
    if(NET.lobby.length>=8){ c.send({t:'full'}); return; }
    const id='c'+(++NET.cid); c.fid=id; NET.conns.set(id,c); NET.lobby.push({id,name:(m.name||'ゲスト').slice(0,8)});
    c.send({t:'welcome',id,playing:B.on}); lobbyUpdate(); chime(1); if(B.on) showToast('👋 '+NET.lobby[NET.lobby.length-1].name+' が部屋に入ったよ（次の試合から参加）'); return;
  }
  if(!B.on) return;
  const f=byId(c.fid);
  switch(m.t){
    case 'st': if(f&&f.alive){ netPos(f,m.x,m.y,m.z); f.heading=m.h; f.pitch=m.p; f.mode=m.m; f.hs=m.hs; f.gl=m.gl; f.state=m.s; setItemKey(f,m.ik); if(m.c){ [f.carId,f.carH,f.carP,f.carR]=m.c; } } break;
    case 'shot': showShot(c.fid,m.w,m.s); bcast({t:'shot',by:c.fid,w:m.w,s:m.s},c.fid); break;
    case 'hit': { const t=byId(m.id); if(f&&f.alive&&t) damage(t,Math.min(250,m.d|0),f,m.h); break; }
    case 'pick': { const L=lootById(m.id); if(!L||!f||!f.alive) break; const it=L.it; removeLoot(L); c.send({t:'give',it,swap:m.swap}); break; }
    case 'drop': spawnLoot(m.it,m.x,m.y,m.z); break;
    case 'carIn': case 'carOut': if(CARS.onNet) CARS.onNet(m,c.fid,c); break;
    case 'heal': if(f&&f.alive){ const h=HEALS[m.ty]; if(h){ if(h.sh) f.sh=Math.min(100,f.sh+h.sh); else f.hp=Math.min(h.max,f.hp+h.hp); } } break;
  }
}
function onHostLeave(c){
  if(!c.fid) return; NET.conns.delete(c.fid);
  NET.lobby=NET.lobby.filter(p=>p.id!==c.fid); lobbyUpdate();
  if(B.on){ const f=byId(c.fid); if(f&&f.alive) kill(f,null,`${f.name} は回線が切れた`); }
}
// client side
function onClientMsg(m){
  switch(m.t){
    case 'welcome': NET.myId=m.id; lmsg(''); $('lDiff').style.display='none'; $('lSize').style.display='none'; $('lMenu').style.display='none'; $('lRoom').style.display='flex'; $('lGo').style.display='none'; $('lBotsL').style.display='none'; $('lRoomTitle').textContent='部屋'; $('lHint').textContent=m.playing?'いま試合中だよ。次の試合から参加できるので待っててね…':'ホストがスタートするのを待っています…'; try{ localStorage.setItem('hidamari_lastroom',NET.code); }catch(e){} break;
    case 'lobby': $('lCodeShow').textContent=NET.code; renderList(m.players); break;
    case 'full': lmsg('その部屋は満員です'); break;
    case 'old': lmsg('ホストとゲームのバージョンがちがうよ。ページを再読み込み（⌘+Shift+R）してからもう一度入ってね'); break;
    case 'start': if(B.on) resetMatch(); lob.style.display='none'; beginClient(m); break;
    case 'lootInit': if(B.on) for(const [id,it,x,y,z] of m.l) if(!lootById(id)) spawnLoot(it,x,y,z,id); break;
    case 'snap': applySnap(m); break;
    case 'shot': if(B.on) showShot(m.by,m.w,m.s); break;
    case 'loot+': if(B.on&&!lootById(m.id)) spawnLoot(m.it,m.x,m.y,m.z,m.id); break;
    case 'loot-': { const L=lootById(m.id); if(L) removeLoot(L); break; }
    case 'give': receiveItem(m.it,m.swap); break;
    case 'dmg': dmgFlash(); break;
    case 'kill': onKillMsg(m); break;
    case 'carOk': case 'carDrv': case 'carOut': if(CARS.onNet) CARS.onNet(m,null,null); break;
    case 'end': winDone=true; if(m.w===NET.myId&&me&&me.alive) setTimeout(()=>finish(true),900); onMatchEnd(m.n,m.w===NET.myId); break;
  }
}
// ------------------------------------------------------------ lobby
const lmsg=t=>$('lMsg').textContent=t;
function myName(){ const n=($('lName').value||'').trim().slice(0,8)||'プレイヤー'; try{ localStorage.setItem('hidamari_name',n); }catch(e){} return n; }
try{ $('lName').value=localStorage.getItem('hidamari_name')||''; const lr=localStorage.getItem('hidamari_lastroom'); if(lr) $('lCode').value=lr; }catch(e){}
function renderList(ps){ $('lList').innerHTML=ps.map((p,i)=>`<span style="border:2px solid ${HCOLS[i%HCOLS.length].shirt}">${i===0?'👑 ':''}${p.name.replace(/[<>&]/g,'')}</span>`).join(''); }
function lobbyUpdate(){ const ps=[{id:'h',name:NET.hostName},...NET.lobby]; renderList(ps); bcast({t:'lobby',players:ps}); }
function genCode(){ const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s=''; for(let i=0;i<4;i++) s+=a[Math.floor(Math.random()*a.length)]; return s; }
function needPeer(){ if(typeof Peer==='undefined'){ lmsg('通信ライブラリが読み込めませんでした（ネット接続を確認してね）'); return false; } return true; }
function hostRoom(){
  if(typeof Peer==='undefined'&&typeof mqtt==='undefined'){ lmsg('通信ライブラリが読み込めませんでした（ネット接続を確認してね）'); return; } initAudio();
  NET.mode='host'; NET.myId='h'; NET.hostName=myName(); NET.cid=0; NET.lobby=[];
  if(!NET.code){ let sv=''; try{ sv=localStorage.getItem('hidamari_myroom')||''; }catch(e){} NET.code=/^[A-Z0-9]{4}$/.test(sv)?sv:genCode(); NET.tries=0; }
  lmsg('部屋をつくっています…'); NET.roomOpen=false;
  const openRoomUI=()=>{ if(NET.roomOpen) return; NET.roomOpen=true; lmsg(''); try{ localStorage.setItem('hidamari_myroom',NET.code); }catch(e){} $('lMenu').style.display='none'; $('lRoom').style.display='flex'; $('lCodeShow').textContent=NET.code; $('lHint').textContent='このコードを友達に教えてね（次からも同じコードだよ）'; lobbyUpdate(); };
  if(!NET.relayConns) NET.relayConns=new Map();
  const code=NET.code;
  const onRelayEnv=(env,tp)=>{ if(!env||!env.f||NET.mode!=='host'||NET.code!==code) return; let c=NET.relayConns.get(env.f);
      if(env.bye){ if(c){ c.open=false; NET.relayConns.delete(env.f); RELAY.conns.delete(c); c.emit('close'); } return; }
      const ms=envMsgs(env);
      if(!c){ if(!ms.some(m=>m.t==='hello')) return; c=new RelayConn('h',env.f,tp); NET.relayConns.set(env.f,c); c.on('data',m=>onHostMsg(c,m)); c.on('close',()=>onHostLeave(c)); }
      c.last=performance.now(); for(const m of ms) if(m.t!=='ping') c.emit('data',m); };
  if(SRV_URL){ if(NET.srvHost) NET.srvHost.close(); const sh=srvOpen(code,'h',env=>onRelayEnv(env,sh),()=>openRoomUI(),()=>{}); NET.srvHost=sh; }
  relayConnect(ok=>{ if(!ok) return; const tp=mqttTp(code);
    relaySub(relayBase(code)+'/h',env=>onRelayEnv(env,tp));
    setTimeout(()=>{ if(!NET.roomOpen&&NET.code===code) openRoomUI(); },5000); });
  if(typeof Peer==='undefined') return;
  const peer=new Peer('hidamari-zaka-'+NET.code,PEER_OPTS); NET.peer=peer;
  peer.on('open',openRoomUI);
  peer.on('error',e=>{ if(e.type==='unavailable-id'){ peer.destroy(); NET.tries=(NET.tries||0)+1; if(NET.tries<=3){ lmsg('前の部屋を準備中…（'+NET.tries+'/3）'); setTimeout(hostRoom,2500); } else { const old=NET.code; NET.code=genCode(); NET.tries=0; showToast('⚠ 前の部屋コード '+old+' が使えなかったので、新しいコードにしたよ'); hostRoom(); } } else lmsg('接続エラー: '+e.type); });
  peer.on('connection',c=>{ const tm=setTimeout(()=>{ if(!c.open) showToast('⚠ だれかが入ろうとしたけど、つながらなかった（ネットワークのせいかも）'); },15000); c.on('open',()=>clearTimeout(tm)); c.on('data',m=>onHostMsg(c,m)); c.on('close',()=>onHostLeave(c)); c.on('error',e=>console.warn('conn error',e)); });
}
function onClientClose(){
  if(B.on&&!ended){ ended=true; $('bRank').textContent='接続が切れました'; $('bRes2').textContent='ホストとの通信が切れちゃった'; $('bResult').style.display='flex'; if(document.exitPointerLock) document.exitPointerLock(); }
  else if(!B.on){ lmsg('部屋との接続が切れました'); $('lMenu').style.display='flex'; $('lRoom').style.display='none'; }
}
function joinRoom(){
  if(typeof Peer==='undefined'&&typeof mqtt==='undefined'){ lmsg('通信ライブラリが読み込めませんでした（ネット接続を確認してね）'); return; }
  const code=($('lCode').value||'').trim().toUpperCase(); if(code.length!==4){ lmsg('4文字の部屋コードを入れてね'); return; }
  initAudio(); const name=myName();
  try{ if(NET.conn) NET.conn.close(); }catch(e){} try{ if(NET.peer) NET.peer.destroy(); }catch(e){}
  NET.mode='client'; NET.code=code; NET.myId='?'; NET.conn=null; NET.joined=false; NET.relayStarted=false; NET.p2pMissing=false;
  clearTimeout(NET.joinT); clearTimeout(NET.relayT);
  const useConn=c=>{
    c.on('data',m=>{ if(m.t==='welcome'){ if(NET.joined&&NET.conn!==c){ try{ c.close(); }catch(e){} return; } NET.joined=true; NET.conn=c; clearTimeout(NET.joinT);
        if(c.relay) showToast('🛰 サーバー経由でつながったよ'); }
      if(NET.conn===c||m.t==='old'||m.t==='full') onClientMsg(m); });
    c.on('close',()=>{ if(NET.conn===c) onClientClose(); });
  };
  const startRelay=()=>{ if(NET.joined||NET.relayStarted||NET.code!==code) return; NET.relayStarted=true;
    lmsg('別の道（サーバー経由）でつないでいます…');
    relayConnect(ok=>{ if(NET.joined||NET.code!==code) return; if(!ok){ lmsg('サーバーにつながりませんでした…（ネット接続を確認してね）'); return; }
      const cid='r'+Math.random().toString(36).slice(2,9), c=new RelayConn(cid,'h',mqttTp(code));
      relaySub(relayBase(code)+'/'+cid,env=>{ if(!env) return; c.last=performance.now(); if(env.bye){ c.open=false; RELAY.conns.delete(c); c.emit('close'); return; } for(const m of envMsgs(env)) if(m.t!=='ping') c.emit('data',m); });
      useConn(c);
      let n=0; const hi=()=>{ if(NET.joined||!c.open||NET.code!==code||n++>5) return; c.send({t:'hello',name,v:GAME_VER}); setTimeout(hi,2500); }; setTimeout(hi,300);
    }); };
  const startSrv=()=>{ if(NET.joined||NET.srvStarted||NET.code!==code) return; NET.srvStarted=true;
    if(!SRV_URL||FORCE_RELAY){ startRelay(); return; }
    lmsg('専用サーバーでつないでいます…'); clearTimeout(NET.relayT);
    const cid='s'+Math.random().toString(36).slice(2,9); let c=null;
    const sock=srvOpen(code,cid,env=>{ if(!c) return; c.last=performance.now(); if(env.bye){ c.open=false; RELAY.conns.delete(c); c.emit('close'); return; } for(const m of envMsgs(env)) if(m.t!=='ping') c.emit('data',m); },
      ()=>{ c=new RelayConn(cid,'h',sock); useConn(c);
        let n=0; const hi=()=>{ if(NET.joined||!c.open||NET.code!==code||n++>4) return; c.send({t:'hello',name,v:GAME_VER}); setTimeout(hi,1500); }; setTimeout(hi,100);
        NET.relayT=setTimeout(()=>{ if(!NET.joined) startRelay(); },6000); },
      ()=>startRelay());
  };
  NET.srvStarted=false;
  if(SRV_ONLY){ startSrv(); }
  else if(typeof Peer!=='undefined'&&!FORCE_RELAY){
    lmsg('① サーバーにつないでいます…');
    const peer=new Peer(PEER_OPTS); NET.peer=peer;
    peer.on('open',()=>{ if(NET.joined) return; lmsg('② 部屋をさがしています…');
      const c=peer.connect('hidamari-zaka-'+code,{reliable:true}); useConn(c);
      c.on('open',()=>{ if(!NET.joined){ lmsg('③ 部屋に入っています…'); c.send({t:'hello',name,v:GAME_VER}); } }); });
    peer.on('error',e=>{ if(NET.joined) return; if(e.type==='peer-unavailable') NET.p2pMissing=true; startSrv(); });
    NET.relayT=setTimeout(startSrv,4500);
  } else startSrv();
  NET.joinT=setTimeout(()=>{ if(!NET.joined&&NET.code===code) lmsg(NET.p2pMissing?'その部屋が見つかりません（コードと、ホストが部屋を開いたままか確認してね。ホストも ⌘+Shift+R で最新版にしてね）':'つながらない…（ホストが部屋を開いたままか確認してね。ホストも ⌘+Shift+R で最新版にしてね）'); },22000);
}
$('lSolo').addEventListener('click',()=>{ NET.mode='solo'; NET.myId='h'; beginLocal([{id:'h',name:myName(),human:true,col:HCOLS[0]}],true); });
$('lHost').addEventListener('click',hostRoom);
$('lJoin').addEventListener('click',joinRoom);
$('lCode').addEventListener('keydown',e=>{ if(e.key==='Enter') joinRoom(); });
$('lGo').addEventListener('click',()=>{
  NET.withBots=$('lBots').checked;
  const humans=[{id:'h',name:NET.hostName,human:true,col:HCOLS[0]},...NET.lobby.map((p,i)=>({id:p.id,name:p.name,human:true,col:HCOLS[(i+1)%HCOLS.length]}))];
  if(!$('lBots').checked&&humans.length<2){ lmsg('ひとりのときはCPUをONにしてね'); return; }
  beginLocal(humans,$('lBots').checked);
});
$('lClose').addEventListener('click',()=>{ if(NET.peer){ NET.peer.destroy(); NET.peer=null; } NET.mode='solo'; NET.conns.clear(); NET.conn=null; lob.style.display='none'; $('lMenu').style.display='flex'; $('lRoom').style.display='none'; lmsg(''); });
// ---------------- spectate ----------------
const spec={on:false,i:0};
function specList(){ return fighters.filter(f=>f!==me&&f.alive&&f.state!=='ship').sort((a,b)=>(b.human?1:0)-(a.human?1:0)); }
function specTarget(){ const L=specList(); if(!L.length) return null; spec.i=((spec.i%L.length)+L.length)%L.length; return L[spec.i]; }
function startSpectate(){ if(!specList().length) return; spec.on=true; $('bBottom').style.visibility='hidden'; $('bResult').style.display='none'; $('bSpecBar').style.display='flex'; if(!isTouch) lockPtr(); }
function stopSpectate(){ spec.on=false; $('bSpecBar').style.display='none'; $('bBottom').style.visibility=''; }
function updSpectate(){
  if(!spec.on) return;
  const t=specTarget(); if(!t){ stopSpectate(); $('bResult').style.display='flex'; return; }
  P.x=t.x; P.y=t.y; P.z=t.z; B.side=0; B.dist=6.5;
  const nm='👀 '+t.name+(t.human?'':'（CPU）')+'　HP '+Math.ceil(t.hp); if($('bSpecName').textContent!==nm) $('bSpecName').textContent=nm;
}
$('bSpec').addEventListener('click',startSpectate);
$('bSpecPrev').addEventListener('click',()=>{ spec.i--; });
$('bSpecNext').addEventListener('click',()=>{ spec.i++; });
$('bSpecRes').addEventListener('click',()=>{ stopSpectate(); $('bResult').style.display='flex'; if(document.exitPointerLock) document.exitPointerLock(); });
ACT_HANDLERS.push((a,down)=>{ if(!spec.on||!down) return; if(a==='fire') spec.i++; else if(a==='aim') spec.i--; });
// ---------------- rematch in the same room ----------------
function resetMatch(){
  if(CARS.driving&&CARS.debug) CARS.debug.exit(true);
  for(const f of fighters){ if(f.hpb) f.hpb.remove(); if(f.tag) f.tag.remove();
    if(f.isPlayer){ if(f.gun){ f.gun.parent&&f.gun.parent.remove(f.gun); f.gun=null; } continue; }
    if(f.ch.g.parent) scene.remove(f.ch.g); freeGeo(f.ch.g); }
  for(const L of loot) scene.remove(L.g); loot=[];
  if(stormMesh){ scene.remove(stormMesh); stormMesh=null; } storm=null;
  if(ship){ scene.remove(ship); ship=null; }
  for(const e of fx) scene.remove(e.o); fx.length=0;
  player.g.rotation.x=0; P.vx=P.vz=P.vy=0; P.gliding=false; player.g.visible=!fpv;
  me=null; fighters=[]; alive=0; ended=false; winDone=false; netLive=false; nearLoot=null; tGame=0;
  aim=false; fireHeld=false; firePressed=false; healHold=false; stopSpectate(); assistLos.clear();
  for(const id of ['bResult']) $(id).style.display='none';
  $('bFeed').innerHTML=''; $('bInfo').innerHTML=''; $('bScope').style.display='none'; $('bStormTint').style.opacity=0; $('bWin').textContent=''; $('bWait').textContent='';
  camera.fov=62; camera.updateProjectionMatrix();
}
function rematch(){
  if(NET.mode==='client') return;
  resetMatch();
  if(NET.mode==='host'){
    const humans=[{id:'h',name:NET.hostName,human:true,col:HCOLS[0]},...NET.lobby.filter(p=>{ const c=NET.conns.get(p.id); return c&&c.open; }).map((p,i)=>({id:p.id,name:p.name,human:true,col:HCOLS[(i+1)%HCOLS.length]}))];
    beginLocal(humans,NET.withBots!==false||humans.length<2);
  } else beginLocal([{id:'h',name:myName(),human:true,col:HCOLS[0]}],true);
}
function onMatchEnd(wName,wIsMe){
  const t=wName?`🏆 ${wName} の優勝！`:'引き分け';
  if(!wIsMe) showBanner(t,'GAME SET');
  $('bWin').textContent=wIsMe?'':t;
  if(ended&&!wIsMe){ stopSpectate(); setTimeout(()=>{ if(!spec.on){ $('bResult').style.display='flex'; if(document.exitPointerLock) document.exitPointerLock(); } },1500); }
  $('bSpec').style.display='none';
}
function finish(win){
  if(ended) return; ended=true;
  const rank=win?1:(me.rank||alive+1);
  const coins=me.kills*15+Math.max(0,(NF-rank))*3+(win?60:0);
  let total=0; try{ total=+(localStorage.getItem('hidamari_coins')||0)+coins; localStorage.setItem('hidamari_coins',total); }catch(e){}
  $('bRank').textContent=win?'🏆 ビクトリー！':`#${rank} / ${NF}`;
  $('bRes2').innerHTML=`キル ${me.kills}　　🪙 +${coins} コイン（合計 ${total}）<br><small style="opacity:.8">コインはこれから追加するガチャで使えるようになるよ</small>`;
  $('bResult').style.display='flex'; if(document.exitPointerLock) document.exitPointerLock();
  $('bSpec').style.display=(!win&&!winDone&&specList().length)?'inline-block':'none';
  if(NET.mode==='client'){ $('bAgain').style.display='none'; $('bWait').textContent='次の試合はホストが始めるよ。部屋はそのまま！（待っている間は観戦できるよ）'; $('bBack').textContent='部屋を出る'; }
  else if(NET.mode==='host'){ $('bAgain').style.display='inline-block'; $('bAgain').textContent='🔁 同じ部屋でもう一度'; $('bBack').textContent='部屋を出る'; $('bWait').textContent=(win||winDone)?'':'まだ戦っている人がいるよ（終わるのを待つか、観戦してね）'; }
  else { $('bAgain').style.display='inline-block'; $('bAgain').textContent='もう一度'; $('bBack').textContent='さんぽに戻る'; }
  if(win) chime(2);
}
$('bStart').addEventListener('click',()=>{ lob.style.display='flex'; renderDiff(); });
function renderDiff(){ for(const b of document.querySelectorAll('#lDiff .dbtn')) b.classList.toggle('on',b.dataset.d===diff); }
for(const b of document.querySelectorAll('#lDiff .dbtn')) b.addEventListener('click',()=>{ diff=b.dataset.d; try{ localStorage.setItem('hidamari_diff',diff); }catch(e){} renderDiff(); });
renderDiff();
function renderSize(){ for(const b of document.querySelectorAll('#lSize .dbtn')) b.classList.toggle('on',+b.dataset.n===NSIZE); }
for(const b of document.querySelectorAll('#lSize .dbtn')) b.addEventListener('click',()=>{ NSIZE=+b.dataset.n; try{ localStorage.setItem('hidamari_size',NSIZE); }catch(e){} renderSize(); });
renderSize();
// ---- share links ----
const baseURL=()=>location.origin+location.pathname;
function copyText(t,label){
  const ok=()=>showToast('📋 '+label+'をコピーしました！LINEなどに貼ってね');
  const fallback=()=>{ const ta=document.createElement('textarea'); ta.value=t; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); let done=false; try{ done=document.execCommand('copy'); }catch(e){} ta.remove(); if(done) ok(); else prompt('このリンクをコピーしてね',t); };
  if(navigator.share&&isTouch){ navigator.share({title:'ひだまり坂',text:label==='招待リンク'?'ひだまり坂で対戦しよう！部屋コード '+NET.code:'ひだまり坂であそぼう！',url:t}).catch(()=>{}); return; }
  if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok,fallback); else fallback();
}
const shareBtn=document.createElement('button'); shareBtn.id='shareBtn'; shareBtn.textContent='🔗 このゲームのリンクをコピー';
shareBtn.style.cssText='margin-top:14px;font:inherit;font-size:15px;font-weight:bold;padding:9px 22px;border:0;border-radius:22px;background:rgba(255,255,255,.88);color:#7a4bd6;box-shadow:0 3px 0 rgba(0,0,0,.18);cursor:pointer';
shareBtn.addEventListener('click',()=>{ if(location.protocol==='file:'){ showToast('このファイルはあなたのパソコンの中だけにあるので、リンクでは共有できないよ'); return; } copyText(baseURL(),'ゲームのリンク'); });
$('title').insertBefore(shareBtn,$('help'));
$('lInvite').addEventListener('click',()=>{ if(!NET.code) return; if(location.protocol==='file:') copyText('ひだまり坂の部屋コード：'+NET.code,'部屋コード'); else copyText(baseURL()+'?room='+NET.code,'招待リンク'); });
// open the lobby directly from an invite link
{ const m=location.search.match(/[?&]room=([A-Za-z0-9]{4})/); if(m){ lob.style.display='flex'; $('lCode').value=m[1].toUpperCase(); lmsg('招待されました！なまえを入れて「入る」を押してね'); $('lJoin').style.boxShadow='0 0 0 3px #fff,0 4px 0 #4f2c99'; setTimeout(()=>$('lName').focus(),300); } }
$('bAgain').addEventListener('click',()=>{ if(NET.mode==='host'&&!winDone&&alive>0&&fighters.some(f=>f.alive&&f.human&&f!==me)){ if(!confirm('まだ戦っている友達がいるよ。今の試合を終わらせて、次の試合を始める？')) return; } rematch(); });
$('bBack').addEventListener('click',()=>{ if(NET.peer) NET.peer.destroy(); location.href=location.pathname; });
B.api={NET,send,bcast,me:()=>me,knock:(f,vx,vy,vz)=>{ if(f.kind!=='bot') return; f.vx=vx; f.vy=vy; f.vz=vz; f.y+=0.15; f.grounded=false; f.knockT=0.9; f.climbing=false; },fighters:()=>fighters,hit:(f,d)=>{ if(NET.mode==='client'){ send({t:'hit',id:f.id,d,h:false}); dmgNum(V(f.x,f.y+1.8,f.z),d,false,f.sh>0); hitMark(); hitSound(); } else damage(f,d,me,false); }};
B.debug={RELAY,NET,rayWorld,rayFighters,fighters:()=>fighters,me:()=>me,loot:()=>loot,storm:()=>storm,ship:()=>shipPath,finish};
})();
