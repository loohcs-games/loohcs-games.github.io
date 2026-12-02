/* 訓練隊員の知覚・経路・戦術。見えていない敵の座標は判断に使わない。 */
(function (root) {
  'use strict';
  const K = root.KJ || require('./data.js');
  const look = (p, at, dt, rate) => { p.yaw = K.angle(p.yaw + K.clamp(K.angle(Math.atan2(at.x-p.x,-(at.z-p.z))-p.yaw)*Math.min(1,dt*(rate || 6)),-p.skill.turn*dt,p.skill.turn*dt)); };
  const aliveTeam = (m,p) => m.players.filter(a=>a.alive&&a.team===p.team);
  const toward = (a,b,d) => {const len=Math.max(.01,K.dist(a,b));return {x:a.x+(b.x-a.x)*d/len,z:a.z+(b.z-a.z)*d/len};};
  const entries = site => K.map.entrances.filter(e=>e.site===site);
  const advanced = p => p.skill.tactics>0;
  function preaim(m,p,target,dt){
    if(m.time>p.preaimAt){
      p.preaimAt=m.time+.45;
      const reports=Object.values(m.spotted[p.team]).filter(s=>m.time-s.time<4);
      const known=p.memory&&m.time-p.memory.time<4?p.memory:reports.sort((a,b)=>K.dist(a,p)-K.dist(b,p))[0];
      const learned=advanced(p)?m.knowledge[p.team].holds.concat(m.knowledge[p.team].deaths.map(d=>({...d,weight:d.weight*.5}))):[];
      const candidates=known?[known]:learned.concat(K.map.tactical.filter(t=>t.tag==='見張り'||t.tag==='隠れ'));
      let score=Infinity;p.preaim=null;
      for(const at of candidates){const d=K.dist(p,at);if(d<2||d>22)continue;
        const dot=(at.x-p.x)*(target.x-p.x)+(at.z-p.z)*(target.z-p.z);if(dot<0&&!known)continue;
        const v=d-(at.weight||0)*2-(known?15:0);if(v<score){score=v;p.preaim=at;}}
    }
    if(p.preaim){look(p,p.preaim,dt,p.skill.turn);p.walk=p.walk||!!(p.memory&&m.time-p.memory.time<3&&K.dist(p,p.memory)<14);}
    return p.preaim;
  }
  function coordinate(m,p){
    if(m.teamThinkAt&&m.time<m.teamThinkAt[p.team])return;
    m.teamThinkAt=m.teamThinkAt||[0,0];m.teamThinkAt[p.team]=m.time+.45;
    const allies=aliveTeam(m,p),d=m.device,team=p.team;
    if(p.side==='attack'&&!d.planted){
      if(!m.plan.team){
        const es=entries(K.map.sites[m.plan.site].id).slice().sort((a,b)=>K.map.routeLength(K.map.spawns.attack,a)-K.map.routeLength(K.map.spawns.attack,b));
        m.plan.team={site:m.plan.site,entries:es,go:null,created:m.time,casualties:allies.length,flanker:advanced(p)&&(m.plan.kind==='feint'||m.random()<.5)?allies.find(a=>a.id!==d.carrier&&a.bot)?.id:null};
      }
      const t=m.plan.team;
      if(advanced(p)&&!t.switched&&m.players.filter(a=>a.team===team&&!a.alive&&K.dist(a,K.map.sites[t.site])<23).length>=2&&m.phaseTime>33&&d.carrier!==null){
        t.switched=true;m.plan.site=1-m.plan.site;t.site=m.plan.site;t.go=null;t.created=m.time;
        t.entries=entries(K.map.sites[t.site].id).slice().sort((a,b)=>K.map.routeLength(m.players[d.carrier],a)-K.map.routeLength(m.players[d.carrier],b));
        for(const a of allies){a.entryPassed=false;a.stageReady=false;a.plantGoal=null;a.route=null;}
        m.radio(p,'入口が危険、反対側へ回る');
      }
      const ready=allies.filter(a=>a.stageReady).length,contact=allies.some(a=>a.memory&&m.time-a.memory.time<2);
      // 時刻表ではなく集合の成立で出る。孤立時だけ待ち時間に上限を置く。
      if(t.go===null&&(ready>=Math.min(advanced(p)?3:2,allies.length)||ready>=2&&contact||m.time-t.created>10||m.phaseTime<24)){
        t.go=m.time+(p.skill.tactics===2?.8:advanced(p)?1.1:2);m.radio(p,'そろった、別々の入口から入ろう');
      }
    }
    if(p.side==='defend'&&!d.planted){
      const reports=Object.values(m.spotted[team]).filter(s=>m.time-s.time<5);
      const sounds=allies.filter(a=>a.memory&&a.memory.heard&&m.time-a.memory.time<3).map(a=>a.memory);
      const scores=K.map.sites.map(site=>reports.reduce((n,r)=>n+Math.max(0,1-K.dist(r,site)/22)*(r.device?3:1),0)+sounds.reduce((n,r)=>n+Math.max(0,1-K.dist(r,site)/18)*.55,0));
      const index=scores[1]>scores[0]?1:0;
      if(scores[index]>.9){
        const site=K.map.sites[index],opposite=K.map.sites[1-index];
        const anchor=allies.slice().sort((a,b)=>K.dist(a,opposite)-K.dist(b,opposite))[0];
        const rotating=allies.filter(a=>a.id!==anchor.id).map(a=>({a,travel:K.map.routeLength(a,site)/4.5})).sort((a,b)=>a.travel-b.travel);
        m.defense.support={site:site.id,until:m.time+6,ids:rotating.slice(0,advanced(p)?4:3).map(v=>v.a.id)};
      }
    }
  }
  function stop(p) { p.moving=false;p.speed=0;p.vx=0;p.vz=0;p.goal=null;p.moveIntent=false;p.navProbe=null; }
  // 始めた跳躍は着地まで一つの動作として実行する。途中の敵発見で踏切を取り消さない。
  function jump(m,p,dt){
    const state=p.navJump;if(!state||m.mode!=='dm')return false;
    const edge=state.edge;
    p.state=edge.gap?'上の道を跳び渡る':edge.kind==='crouch'?'しゃがみ跳びで箱へ':'箱へ跳ぶ';
    p.walk=false;p.scope=0;p.stuckFor=0;p.navProbe=null;
    const finish=ok=>{
      if(!ok){p.jumpAvoid=p.jumpAvoid||{};p.jumpAvoid[edge.id]=m.time+10;}
      {
        p.jumpAttempts=(p.jumpAttempts||0)+1;
        if(ok)p.jumpLandings=(p.jumpLandings||0)+1;else p.jumpFailures=(p.jumpFailures||0)+1;
        m.emit('jumpResult',{actor:p.id,edge:edge.id,ok,kind:edge.kind,fromY:edge.from.y,toY:edge.to.y,gap:edge.gap,launched:state.launched});
      }
      p.navJump=null;p.route=null;p.routeTime=0;p.navCheckAt=0;
    };
    if(!state.started){
      const distance=K.dist(p,edge.from),yaw=Math.atan2(edge.to.x-edge.from.x,-(edge.to.z-edge.from.z));
      look(p,edge.to,dt,p.skill.turn);K.map.stance(p,edge.kind==='crouch');
      p.moveIntent=distance>.05;
      K.map.drive(p,distance>.025?(edge.from.x-p.x)/distance:0,distance>.025?(edge.from.z-p.z)/distance:0,Math.min(2.8,distance*6),dt);
      if(distance<.05&&Math.hypot(p.vx,p.vz)<.12&&Math.abs(K.angle(yaw-p.yaw))<.18&&p.grounded&&m.time-(p.landedAt??-Infinity)>=K.rules.crouchJumpRecovery){
        state.started=m.time;state.time=0;state.launched=false;
      }else if(m.time-state.created>1.5)finish(false);
      return true;
    }
    p.moveIntent=true;look(p,edge.to,dt,p.skill.turn);
    const wasLaunched=state.launched,ok=K.map.jumpStep(p,edge,state,dt);
    if(!wasLaunched&&state.launched){m.emit('jump',{actor:p.id,kind:edge.kind,x:p.x,y:p.y,z:p.z});}
    if(ok)finish(true);else if(m.time-state.started>=1.5)finish(false);
    return true;
  }
  function navigate(m,p,goal,dt,speed,aim) {
    if(m.mode==='dm'&&jump(m,p,dt))return;
    // 不正な目標を近傍の歩行可能点に直す。装置には別途LOS付き接近点を使う。
    let safe=goal;
    if(p.recoveryGoal){if(K.dist(p,p.recoveryGoal)<.25||m.time>p.recoveryUntil){p.recoveryGoal=null;p.route=null;}else {safe=p.recoveryGoal;p.state='狭い所を抜ける';}}
    if(!K.map.free(safe.x,safe.z,safe.y || 0,.32,1.8))safe=K.map.nearest(safe);
    K.map.stance(p,!!safe.crouch&&K.dist(p,safe)<.6);
    p.moveIntent=true;
    p.goal={x:safe.x,z:safe.z};
    if(!p.route||!p.routeGoal||K.dist(safe,p.routeGoal)>1.6||m.time>p.routeTime) {
      p.route=K.map.path(p,safe,m.mode==='dm'?{easy:!advanced(p),avoid:Object.keys(p.jumpAvoid||{}).filter(id=>p.jumpAvoid[id]>m.time)}:undefined).slice();p.routeGoal={x:safe.x,z:safe.z};p.routeTime=m.time+3;
    }
    while(p.route.length&&K.dist(p,p.route[0])<.45&&Math.abs(p.y-p.route[0].y)<.31){
      const edge=m.mode==='dm'&&p.route[1]&&K.map.jumpEdges.get(p.route[0].id+':'+p.route[1].id);
      if(edge){p.navJump={edge,created:m.time,started:0,time:0,launched:false};m.emit('jumpStart',{actor:p.id,edge:edge.id,kind:edge.kind,fromY:edge.from.y,toY:edge.to.y,gap:edge.gap,phase:'prepare'});jump(m,p,dt);return;}
      p.route.shift();
    }
    // 最大三点までショートカット。箱の隅を切らず、実カプセル幅で検査。
    if(m.time>p.navCheckAt){p.navCheckAt=m.time+.18;for(let i=Math.min(3,p.route.length-1);i>0;i--)if(!(m.mode==='dm'&&p.route.slice(0,i).some((n,j)=>K.map.jumpEdges.has(n.id+':'+p.route[j+1].id)))&&K.map.walkLine(p,p.route[i],.38)){p.route.splice(0,i);break;}}
    let target=p.route[0] || safe;
    if(K.dist(p,safe)<2.8&&K.map.walkLine(p,safe,.36))target=safe;
    if(p.recoveryGoal&&K.map.walkLine(p,safe,K.rules.radius))target=safe;
    const d=K.dist(p,target);
    if(d<.12){stop(p);return;}
    const dx=(target.x-p.x)/d,dz=(target.z-p.z)/d;
    if(!aim){if(!preaim(m,p,target,dt))look(p,target,dt,5);}
    let multiplier=1;
    const next=p.route[1];
    if(next&&d<1.6) {
      const bend=Math.abs(K.angle(Math.atan2(next.x-target.x,-(next.z-target.z))-Math.atan2(dx,-dz)));
      if(bend>.7){multiplier=.8;p.clearing=true;if(!aim){look(p,p.preaim||next,dt,p.skill.turn);p.state='角を確かめる';if(advanced(p)&&m.time>p.clearAt){p.clearUntil=m.time+.2;p.clearAt=m.time+1.8;}}}
    }
    if(!aim&&m.time<(p.clearUntil||0)){p.walk=true;p.state='角を確かめる';multiplier*=.55;}
    speed*=K.weapons[p.weapon].speed*(p.crouch?.48:p.walk?.64:1)*(p.flash>1?.65:1);
    // 一人幅では後続が待ち、先頭は進む。真横にいる味方は分離処理へ。
    for(const a of m.players)if(a.alive&&a.id!==p.id&&a.team===p.team) {
      const ax=a.x-p.x,az=a.z-p.z,along=ax*dx+az*dz,lateral=Math.abs(ax*dz-az*dx);
      if(along>.1&&along<.95&&lateral<.48&&a.id<p.id)multiplier=Math.min(multiplier,.35);
    }
    const x=p.x,z=p.z;
    K.map.drive(p,dx,dz,Math.min(speed*multiplier,d/Math.max(.035,dt)),dt);
    p.stuckFor=K.dist(p,{x,z})<.008?(p.stuckFor || 0)+dt:0;
    if(!p.navProbe||K.dist(p,p.navProbe)>.18)p.navProbe={x:p.x,z:p.z,time:m.time};
    if(p.stuckFor>.65||m.time-p.navProbe.time>.85){
      p.route=null;p.routeTime=0;
      if(!p.recoveryGoal){
        let best=null,score=Infinity;
        for(const radius of [.7,1.4,2.4])for(let i=0;i<12;i++){
          const angle=i*Math.PI/6,at={x:p.x+Math.cos(angle)*radius,z:p.z+Math.sin(angle)*radius,y:p.y};
          if(!K.map.free(at.x,at.z,at.y,.34,1.8)||!K.map.walkLine(p,at,K.rules.radius))continue;
          const n=K.map.nearest(at,true);if(!K.map.walkLine(at,n,.315))continue;
          const value=radius+K.dist(at,n)+K.dist(n,safe)*.1;
          if(value<score){score=value;best=at;}
        }
        if(best){p.recoveryGoal=best;p.recoveryUntil=m.time+2;p.navProbe=null;}
      }
    }

    if(p.stuckFor>1.6) {
      const side=p.id%2?1:-1;K.map.move(p,-dz*.7*dt*side,dx*.7*dt*side,0);
      p.stuckFor=1;
    }
  }
  function perceive(m,p) {
    let best=null,priority=Infinity;
    for(const e of m.players)if(e.alive&&e.team!==p.team) {
      const d=K.dist(p,e),angle=Math.abs(K.angle(Math.atan2(e.x-p.x,-(e.z-p.z))-p.yaw));
      if(d>40||angle>(d<2.3?Math.PI:1.08)||p.flash>.75||!K.map.sight(p,e,m.smokes))continue;
      const familiar=advanced(p)&&p.visualTrackId===e.id&&m.time-p.visualTrackTime<2;
      const score=d*(e.interact>0?.55:1)*(p.target===e.id||familiar?.8:1);
      if(score<priority){best=e;priority=score;}
    }
    if(best) {
      const old=p.memory;
      p.memory={x:best.x,y:best.y,z:best.z,time:m.time,heard:false,id:best.id};
      m.spotted[p.team][best.id]={x:best.x,y:best.y,z:best.z,time:m.time,device:m.device.carrier===best.id};
      if(p.target!==best.id) {
        const returning=advanced(p)&&p.visualTrackId===best.id&&m.time-p.visualTrackTime<2;
        if(!returning){
          p.readyAt=m.time+Math.max(.28,p.skill.reaction*(.9+m.random()*.25));p.openingShot=true;p.burstLeft=p.skill.burst;
          p.engageUntil=m.time+1.4+m.random()*2.3;
        }
        // 視認できた同じ相手を短い遮蔽の後で再捕捉。未消化の初回反応は残す。
        p.target=best.id;p.aimAt=0;
      }
      if(advanced(p)){p.visualTrackId=best.id;p.visualTrackTime=m.time;}
      if(m.time-p.radioAt>8&&(!old||old.id!==best.id||m.time-old.time>2)) {m.radio(p,K.map.location(best)+' に敵、援護を');p.radioAt=m.time;}
    } else p.target=null;
    for(let i=m.noises.length-1;i>=0;i--) {
      const s=m.noises[i];if(s.team===p.team||s.time<=p.heardAt)continue;
      const distance=K.dist(p,s),occluded=!K.map.sight(p,s,[]),radius=s.radius*(occluded?.68:1);
      if(distance>radius)continue;
      if(s.kind==='device'){if(!p.defuseHeard||m.time-p.defuseHeard.time>2)p.heardReady=m.time+p.skill.reaction;p.defuseHeard={x:s.x,z:s.z,time:s.time};}
      if(!best) {
        // 音から得るのは発生時の概略位置。壁越しの追尾はしない。
        const error=s.kind==='device'?0:Math.min(2,distance*.06);
        p.memory={x:s.x+(m.random()-.5)*error,z:s.z+(m.random()-.5)*error,time:s.time,heard:true,kind:s.kind};
      }
      p.lastSound={x:s.x,z:s.z,time:s.time};p.heardAt=s.time;break;
    }
    if(!best&&advanced(p)){
      const report=(m.signals[p.team]||[]).filter(s=>m.time-s.time<3&&s.reporter!==p.id&&K.dist(p,s.at)<17).sort((a,b)=>b.time-a.time)[0];
      if(report){p.trade={...report};if(!p.memory||report.time>p.memory.time)p.memory={...report};}
      const shared=Object.values(m.spotted[p.team]).filter(s=>m.time-s.time<3&&K.dist(p,s)<24).sort((a,b)=>b.time-a.time)[0];
      if(shared&&(!p.memory||shared.time>p.memory.time))p.memory={...shared,heard:false,shared:true};
    }
    return best;
  }
  function clearShot(m,p,e) {
    const yaw=Math.atan2(e.x-p.x,-(e.z-p.z)),d=K.dist(p,e);
    return !m.players.some(a=> {
      if(!a.alive||a.id===p.id||a.team!==p.team)return false;
      const dx=a.x-p.x,dz=a.z-p.z,along=dx*Math.sin(yaw)-dz*Math.cos(yaw);
      return along>.1&&along<d&&Math.abs(dx*Math.cos(yaw)+dz*Math.sin(yaw))<.43;
    });
  }
  function utility(m,p,at,purpose) {
    if(m.time<p.grenadeAt||p.reloadEnd||p.interact>0)return false;
    const d=K.dist(p,at);if(d<5||d>24||Math.abs(K.angle(Math.atan2(at.x-p.x,-(at.z-p.z))-p.yaw))>.55)return false;
    const allies=aliveTeam(m,p);
    let type=purpose==='screen'&&p.grenades.smoke?'smoke':purpose==='clear'&&p.grenades.flash?'flash':p.grenades.burst?'burst':null;
    if(!type)return false;
    if(type==='flash'&&allies.some(a=>a.id!==p.id&&K.dist(a,at)<7&&K.map.sight(a,at,[])))return false;
    // 同じ投射速度・重力から着地点を見積もる。近距離の煙を頭越しに飛ばしすぎない。
    const flight=K.clamp((d-(type==='smoke'?1.5:0))/11,.35,1.35),vy=5*flight+((at.y||0)+.12-(p.y+1.4))/flight;
    const yaw=p.yaw,pitch=p.pitch;p.yaw=Math.atan2(at.x-p.x,-(at.z-p.z));p.pitch=Math.asin(K.clamp((vy-4)/6,-.98,.98));
    const ok=K.combat.throwGrenade(m,p,type);p.yaw=yaw;p.pitch=pitch;
    if(ok){p.grenadeAt=m.time+12+m.random()*7;m.radio(p,type==='smoke'?'煙で射線を切る':type==='flash'?'閃光、顔をそらして':'破裂球を投げる');}
    return ok;
  }
  function fight(m,p,e,dt) {
    p.state='交戦';p.interact=0;p.goal=null;p.walk=false;
    const d=K.dist(p,e),w=K.weapons[p.weapon],a=p.gear[p.weapon];
    // 射撃原点と照準計算で同じ姿勢を使う。先に姿勢を決める。
    K.map.stance(p,false);
    if(w.scope)p.scope=d>24?2:d>7?1:0;
    if(m.time>=p.aimAt) {
      // 敵の位置は視認した瞬間だけ採取。更新間隔と追従速度は難易度で変える。
      p.aimPoint={x:e.x,y:e.y+(e.crouch?.82:1.13),z:e.z};
      if(m.random()<p.skill.head&&d<20&&!p.openingShot)p.aimPoint.y=e.y+(e.crouch?1.10:1.60);
      p.aimError=(m.random()-.5)*p.skill.error*2; if(p.openingShot)p.aimError+=(p.id%2?1:-1)*.018;p.aimVertical=(m.random()-.5)*p.skill.error;
      p.aimAt=m.time+p.skill.tracking;
    }
    const aim=p.aimPoint || e,yaw=Math.atan2(aim.x-p.x,-(aim.z-p.z));
    p.yaw=K.angle(p.yaw+K.clamp(K.angle(yaw+p.aimError-(p.recoilYaw || 0)*.8-p.yaw)*Math.min(1,dt*p.skill.turn),-p.skill.turn*dt,p.skill.turn*dt));
    if(!a.ammo && !a.reserve) {
      const spare=Object.keys(p.gear).find(id=>id!==p.weapon&&id!=='baton'&&p.gear[id].ammo>0);
      if(spare){K.combat.equip(p,spare);return;}
      K.combat.equip(p,'baton');return;
    }
    if(!a.ammo || a.ammo<w.mag*.16&&d>15)K.combat.reload(m,p);
    // 遮蔽の隠れる点と縁を往復。探索は最大でも約1秒に1回。
    if(m.time>=p.edgeAt){
      p.edgeAt=m.time+(p.skill.tactics===2?.8:1.15);
      if(!p.edge||K.dist(p,p.edge.peek)>3.5||K.map.bodyVisible(e,p.edge.hide,true)){
        const edge=K.map.combatCover(p,e,advanced(p)?10:6);
        p.edge=edge;
        if(edge){p.edgeMode='peek';p.edgeUntil=m.time+1.4;}
      }
      if(!p.edge)p.openCover=K.map.cover(p,e,8);
    }
    if(m.mode==='dm'&&p.y>=1.2&&p.hp>=40){p.edge=null;p.openCover=null;}
    if(p.edge&&(p.reloadEnd||m.time-p.hurtAt<.4&&p.hp<40)){p.edgeMode='hide';p.edgeUntil=Math.max(p.edgeUntil,m.time+.55);}
    if(!clearShot(m,p,e)) {
      p.state='射線をあける';K.map.stance(p,false);
      let side=p.id%2?1:-1;const open=s=>K.map.walkLine(p,{x:p.x+Math.cos(yaw)*s*.8,z:p.z+Math.sin(yaw)*s*.8,y:p.y},K.rules.radius);
      if(!open(side))side=-side;if(open(side))K.map.drive(p,Math.cos(yaw)*side,Math.sin(yaw)*side,2.4,dt);else{stop(p);p.state='仲間の射線を待つ';}return;
    }
    if(p.weapon==='baton'&&d>1.7){navigate(m,p,e,dt,5.5,true);return;}
    if(m.mode==='dm'&&p.dmAdvance){
      p.state='撃ちながら高低差を取る';navigate(m,p,p.dmAdvance,dt,4.4,true);
    }else if(p.edge&&d>5){
      if(p.edgeMode==='hide'&&m.time>p.edgeUntil&&!p.reloadEnd){p.edgeMode='peek';p.edgeUntil=m.time+1.4;}
      if(p.edgeMode==='peek'&&K.dist(p,p.edge.peek)<.18){
        if(!p.peekStoppedAt)p.peekStoppedAt=m.time;
        if(m.time-p.peekStoppedAt>2.5){p.edgeMode='hide';p.edgeUntil=m.time+p.skill.pause+.35;p.peekStoppedAt=0;}
      }else p.peekStoppedAt=0;
      const at=p.edgeMode==='hide'?p.edge.hide:p.edge.peek;
      p.state=p.edgeMode==='hide'?'遮蔽へ引く':'遮蔽の縁から交戦';
      if(K.dist(p,at)>.14)navigate(m,p,at,dt,4.6,true);else {stop(p);K.map.stance(p,p.edgeMode==='hide');}
    }else if(p.openCover&&K.dist(p,p.openCover)>.5&&d>8){
      p.state='撃ちながら遮蔽へ';navigate(m,p,p.openCover,dt,4.7,true);
    }else if(d<10){
      let side=Math.sin(m.time*2+p.id)>0?1:-1;p.state='横へ動いて交戦';
      const open=s=>K.map.walkLine(p,{x:p.x+Math.cos(yaw)*s*.7,z:p.z+Math.sin(yaw)*s*.7,y:p.y},K.rules.radius);
      if(!open(side))side=-side;if(open(side))K.map.drive(p,Math.cos(yaw)*side,Math.sin(yaw)*side,1.8,dt);else stop(p);
    }else {stop(p);K.map.stance(p,d>15&&p.hp>35);}
    // 発射時の実際の姿勢と眼高を使う。
    const pitch=Math.atan2((aim.y || 1.1)-(p.y+(p.crouch?1.04:1.58)),Math.max(.1,d));
    p.pitch+=(pitch+p.aimVertical-p.recoil*.9-p.pitch)*Math.min(1,dt*p.skill.turn);
    if(!(p.edge&&p.edgeMode==='hide')&&m.time>=p.readyAt&&m.time>=p.burstAt&&p.flash<.75&&Math.abs(K.angle(yaw-p.yaw))<.16) {
      if(K.combat.shoot(m,p)) {
        p.openingShot=false; p.burstLeft--;
        if(p.burstLeft<=0) {p.burstLeft=d>23?2:d>9?p.skill.burst:7;p.burstAt=m.time+(d>23?p.skill.pause*1.4:p.skill.pause);if(p.edge&&d>5)p.peekCount++;if(p.edge&&d>5&&(advanced(p)||d<12||p.peekCount%2===0)){p.edgeMode='hide';p.edgeUntil=m.time+p.skill.pause+.35;if(advanced(p)&&p.peekCount%3===0){const next=K.map.combatCover(p,e,7,p.edge.peek);if(next)p.edge=next;}}}
      }
    }
    if(advanced(p)&&d>12&&p.reloadEnd)utility(m,p,p.memory,'screen');
  }
  function watchAngle(m,p,goal,aim) {
    if(m.time<(p.watchAt||0))return p.watchAim||aim;
    p.watchAt=m.time+1.2+m.random()*1.8;
    const es=entries(K.map.siteAt(goal)?.id||K.map.sites.slice().sort((a,b)=>K.dist(a,goal)-K.dist(b,goal))[0].id);
    const allies=aliveTeam(m,p).filter(a=>a.id!==p.id&&K.dist(a,p)<18);
    const covered=at=>allies.filter(t=>Math.abs(K.angle(Math.atan2(at.x-t.x,-(at.z-t.z))-t.yaw))<.45&&K.map.sight(t,at,m.smokes)).length;
    const uncovered=es.slice().sort((a,b)=>covered(a)-covered(b));
    p.watchCycle=((p.watchCycle||0)+1)%3;
    p.watchAim=p.watchCycle===0?(aim||es[0]):p.watchCycle===1?(uncovered[0]||aim):((p.lastSound&&m.time-p.lastSound.time<p.skill.memory?p.lastSound:null)||es[(p.id+1)%es.length]||aim);
    return p.watchAim;
  }
  function holdGuard(m,p,goal,aim,dt,state) {
    if(!p.guardPhase){p.guardPhase='hide';p.guardUntil=Infinity;}
    const sheltered=K.map.waitMargin(p.guardEdge.hide,p.side)===0;
    const noisy=p.lastSound&&m.time-p.lastSound.time<3&&K.dist(p,p.lastSound)<14;
    if(p.guardPhase==='hide'&&sheltered&&noisy&&m.time>=p.guardUntil)p.guardUntil=m.time+.3;
    if(m.time>=p.guardUntil){p.guardPhase=p.guardPhase==='hide'?'peek':'hide';p.guardUntil=Infinity;}
    const peeking=p.guardPhase==='peek',at=peeking?p.guardEdge.peek:{...p.guardEdge.hide,crouch:true};
    p.state=peeking?'角から入口を確認':'遮蔽で見張る';
    const recent=p.memory&&m.time-p.memory.time<3?p.memory:null;
    const focus=recent||(!peeking&&sheltered?watchAngle(m,p,goal,aim):aim);
    p.walk=sheltered&&!recent;
    if(K.dist(p,at)>.14){
      const watching=focus&&K.dist(p,at)<7;
      if(watching)look(p,focus,dt,p.skill.turn);
      navigate(m,p,at,dt,3.8,!!watching);
    }else{
      stop(p);K.map.stance(p,!peeking);
      if(p.guardUntil===Infinity)p.guardUntil=m.time+(peeking?.25+m.random()*.20:K.map.waitMargin(p.guardEdge.hide,p.side)===0?2+m.random()*2:.2+m.random()*.15);
      look(p,focus||K.map.spawns.attack,dt,recent?6:3);
    }
  }
  function hold(m,p,goal,aim,dt,state) {
    const recent=p.memory&&m.time-p.memory.time<3?p.memory:null;
    const noisy=recent&&recent.heard&&K.dist(p,recent)<14;
    const objective=m.device.planted&&(p.side==='attack'||state==='解除役を援護')?m.device:null;
    if(p.waitDevice!==objective){p.waitDevice=objective;p.waitGoal=null;}
    if(!p.waitBase||K.dist(p.waitBase,goal)>2){
      p.waitBase={x:goal.x,y:goal.y||0,z:goal.z};p.waitGoal=null;
    }
    const choose=()=>{
      const reserved=aliveTeam(m,p).filter(a=>a.id!==p.id&&a.waitGoal).map(a=>a.waitGoal);
      p.waitGoal=K.map.safeHold(goal,p.side,p.waitGoal,reserved,aim,objective);p.waitCycles=0;
      p.waitPhase='hide';p.waitUntil=Infinity;p.waitPeeking=false;
    };
    const rest=()=>{
      p.waitPhase='rest';p.waitPeeking=false;
      p.waitUntil=m.time+(p.waitGoal.sheltered?(recent?1.1+m.random()*.6:p.side==='defend'?1.4+m.random()*1.8:2+m.random()*3):0);
    };
    if(!p.waitGoal)choose();
    const peek=p.waitGoal.peek||goal;
    if(p.waitPhase==='rest'&&m.time>=p.waitUntil){
      if(noisy&&p.waitGoal.sheltered)p.waitUntil=m.time+.5;
      else if(!recent&&p.waitCycles>=3||!p.waitGoal.sheltered)choose();
      else if(K.dist(p.waitGoal,peek)>1&&K.dist(p.waitGoal,peek)<9){p.waitPhase='peek';p.waitPeeking=true;p.waitUntil=Infinity;}
      else if(!recent)choose();
      else p.waitUntil=m.time+.5;
    }
    if(p.waitPhase==='peek'&&m.time>=p.waitUntil){p.waitPhase='return';p.waitPeeking=false;p.waitCycles=(p.waitCycles||0)+1;}
    const at=p.waitPhase==='peek'?peek:p.waitGoal;
    p.state=state;
    const focus=recent||(p.waitPeeking?aim:watchAngle(m,p,goal,aim));
    p.walk=true;
    if(K.dist(p,at)>.18){
      if(focus)look(p,focus,dt,p.skill.turn);
      navigate(m,p,at,dt,4.2,!!focus);
    } else {
      stop(p);K.map.stance(p,!!at.crouch);
      if(p.waitPhase==='hide'||p.waitPhase==='return')rest();
      else if(p.waitPhase==='peek'&&p.waitUntil===Infinity)p.waitUntil=m.time+.22+m.random()*.13;
      if(focus)look(p,focus,dt,recent?6:3);
    }
  }
  function plantPoint(m,p) {
    const site=K.map.sites[m.plan.site];
    // 入口から最も近い安全な設置位置。箱の内側へ経路を引かない。
    if(p.plantGoal&&p.plantSite===site.id)return p.plantGoal;
    const candidates=K.map.nodes.filter(n=>K.dist(n,site)<site.r-.5&&n.y<.4);
    let best=candidates[0] || K.map.nearest(site),score=Infinity;
    for(const n of candidates) {
      const exposed=K.map.entrances.filter(e=>e.site===site.id&&K.map.sight(e,n,[])).length;
      const value=K.dist(p,n)+exposed*2;
      if(value<score){score=value;best=n;}
    }
    p.plantGoal=best;p.plantSite=site.id;return best;
  }
  function approachDevice(p,d) {
    if(K.map.free(d.x,d.z,d.y || 0,.36,1.8))return d;
    return K.map.nodes.filter(n=>K.dist(n,d)<2.1&&K.map.sight(n,{x:d.x,y:(d.y || 0)-.85,z:d.z},[])).sort((a,b)=>K.dist(p,a)-K.dist(p,b))[0] || K.map.nearest(d);
  }
  function postPosition(m,p) {
    if(p.postPlant)return p.postPlant;
    const d=m.device,es=entries(d.site),entry=es[p.id%es.length];p.postWatch=entry;
    const reserved=aliveTeam(m,p).filter(a=>a.id!==p.id&&a.postPlant).map(a=>a.postPlant);
    let options=K.map.postCover(d,entry,reserved);
    if(!options.length)for(const e of es)options=options.concat(K.map.postCover(d,e,reserved));
    options.sort((a,b)=>(K.dist(p,a.hide)+Math.abs(K.dist(a.peek,d)-7))-(K.dist(p,b.hide)+Math.abs(K.dist(b.peek,d)-7)));
    p.postEdge=options[0]||null;
    if(p.postEdge){p.postPlant=p.postEdge.hide;return p.postPlant;}
    // 最後の手段でも中央へ戻らず、入口の射線を遮る地点を選ぶ。
    const cover=K.map.cover(p,entry,14);p.postPlant=cover||K.map.nearest(toward(d,K.map.spawns.attack,8));return p.postPlant;
  }
  function defend(m,p,dt) {
    const d=m.device,allies=aliveTeam(m,p),slot=p.id%5;
    if(d.planted){
      if(m.time>(p.feasibilityAt||0)){p.travelToDevice=K.map.routeLength(p,d)/4.3;p.feasibilityAt=m.time+1.5;}
      const need=p.kit?K.rules.kit:K.rules.defuse;
      if(p.saving||d.time<need+(p.travelToDevice||0)-1.1&&p.interact===0){
        if(!p.saving)m.radio(p,'間に合わない、装備を持ち帰る');p.saving=true;p.state='装備を守る';if(K.dist(p,K.map.spawns.defend)<5)hold(m,p,K.map.spawns.defend,p.memory,dt,'装備を守る');else navigate(m,p,K.map.spawns.defend,dt,4.7);return;
      }
      if(d.defuser!==null&&m.players[d.defuser].alive)d.assigned=d.defuser;
      if(d.assigned==null||!m.players[d.assigned].alive||m.players[d.assigned].saving){
        d.assigned=allies.filter(a=>!a.saving&&(a.bot||a.interact>0)).sort((a,b)=>(K.map.routeLength(a,d)/4.3+(a.kit?4:7))-(K.map.routeLength(b,d)/4.3+(b.kit?4:7)))[0]?.id;
      }
      if(advanced(p)&&!p.retakeReady){
        if(!p.retakeRally){
          const entry=entries(d.site).slice().sort((a,b)=>K.map.routeLength(p,a)-K.map.routeLength(p,b))[0];
          p.retakeRally=K.map.nearest(toward(entry,K.map.spawns.defend,3));
        }
        const near=K.dist(p,p.retakeRally)<2.2||K.dist(p,d)<7;
        const partner=allies.some(a=>a.id!==p.id&&!a.saving&&K.dist(a,p)<6&&K.dist(a,d)<17);
        if(allies.length>1&&d.time>need+(p.travelToDevice||0)+4){
          if(!near){p.state='取り返しの集合へ';navigate(m,p,p.retakeRally,dt,4.8);return;}
          if(!p.retakeUntil)p.retakeUntil=m.time+2.2;
          if(!partner&&m.time<p.retakeUntil){hold(m,p,p.retakeRally,p.memory||d,dt,'取り返しの集合');return;}
        }
        p.retakeReady=true;
      }
      if(d.assigned===p.id){
        if(K.dist(p,d)<2.1&&K.map.sight(p,{x:d.x,z:d.z,y:(d.y||0)-.85},[])&&m.time-p.hurtAt>.65){
          stop(p);p.state='解除';p.interacting=true;
          p.yaw=Math.atan2(d.x-p.x,-(d.z-p.z));p.pitch=Math.atan2((d.y||0)+.25-p.y-(p.crouch?1.04:1.58),Math.max(.001,K.dist(p,d)));
          if(!p.interact&&m.time>(p.workRadioAt||0)){m.radio(p,'解除する、援護を');p.workRadioAt=m.time+5;}return;
        }
        p.state='煙で解除へ';navigate(m,p,approachDevice(p,d),dt,4.8);if(K.dist(p,d)<15)utility(m,p,d,'screen');
      }else{
        const threats=Object.values(m.spotted[p.team]).filter(s=>m.time-s.time<4).sort((a,b)=>K.dist(p,a)-K.dist(p,b));
        const at=K.map.tactical.filter(t=>t.site===d.site&&t.tag==='見張り')[slot%2];
        hold(m,p,at||K.map.nearest(toward(d,K.map.spawns.attack,3)),threats[0]||d,dt,'解除役を援護');
      }
      return;
    }
    const assigned=(slot+m.defense.rotation)%5;
    let site=assigned===4?'mid':assigned%2?'B':'A';
    if(assigned===4){
      const history=m.knowledge[p.team].sites;
      // 相手が繰り返した設置先を、次のラウンドの中央担当に伝える。
      if(advanced(p)&&Math.max(...history)>=2)site=K.map.sites[history[1]>history[0]?1:0].id;
    }
    const support=m.defense.support;
    if(support&&m.time<support.until&&support.ids.includes(p.id))site=support.site;
    const positions=K.map.tactical.filter(t=>t.site===site&&['見張り','隠れ'].includes(t.tag));
    const supportSlot=support&&site===support.site?support.ids.indexOf(p.id):-1;
    let home=positions[((supportSlot>=0?supportSlot:Math.floor(assigned/2))+m.defense.depth)%positions.length];
    const es=site==='mid'?K.map.sites:entries(site).slice().sort((a,b)=>K.dist(a,K.map.spawns.attack)-K.dist(b,K.map.spawns.attack));
    let aim=p.trade&&m.time-p.trade.time<3?p.trade:p.memory&&m.time-p.memory.time<p.skill.memory?p.memory:es[Math.floor(assigned/2)%2]||es[0];
    let state=support&&site===support.site?'報告へ寄る':'角を見張る';
    if(advanced(p)&&assigned===4&&m.defense.depth===1&&m.defense.rotation===4&&m.elapsed<16){
      const siteIndex=m.knowledge[p.team].sites[1]>m.knowledge[p.team].sites[0]?1:0;
      home=K.map.tactical.find(t=>t.site===K.map.sites[siteIndex].id&&t.tag==='集合');state='前で情報を取る';
    }
    if(p.trade&&m.time-p.trade.time<3&&K.dist(p,p.trade.at||p.trade)<12&&K.dist(p,p.trade)<22){
      if(m.time>(p.tradeCoverAt||0)){p.tradeCoverAt=m.time+1;p.tradeCover=K.map.combatCover(p,p.trade,7);}
      if(p.tradeCover)home=p.tradeCover.peek;state='味方を援護';
    }
    if(site==='mid'&&home&&!p.memory)aim=toward(home,K.map.spawns.attack,18);
    // チームで20秒情報が途絶えたら、一人だけ入口の手前を偵察する。
    const quiet=allies.every(a=>m.time-a.heardAt>20)&&Object.values(m.spotted[p.team]).every(s=>m.time-s.time>20);
    if(quiet&&m.elapsed>20){
      if(!m.defense.probe||m.time>m.defense.probe.until){
        const candidates=allies.filter(a=>a.bot).sort((a,b)=>a.id-b.id);
        const previous=m.defense.probe?.id;
        const scout=candidates.find(a=>a.id>previous)||candidates[0];
        if(scout)m.defense.probe={id:scout.id,until:m.time+8+m.random()*5};
      }
      if(m.defense.probe?.id===p.id){
        home=K.map.nearest(toward(es[0],K.map.spawns.attack,2));state='静かな入口を偵察';
      }
    }
    if(home&&['角を見張る','報告へ寄る'].includes(state)){
      const noisy=p.lastSound&&m.time-p.lastSound.time<3&&K.dist(p,p.lastSound)<14;
      const homeSafe=p.guardEdge&&p.guardPhase==='hide'&&K.dist(p,p.guardEdge.hide)<.2;
      if((p.guardHome!==home||m.time>(p.guardRefresh||0))&&(!p.guardEdge||!noisy&&(p.guardHome!==home||homeSafe))){
        p.guardHome=home;p.guardRefresh=m.time+6+m.random()*5;
        const reserved=allies.filter(a=>a.id!==p.id&&a.guardEdge).map(a=>a.guardEdge.hide);
        const previous=p.guardEdge;
        p.guardEdge=K.map.combatCover({...home,side:p.side},aim,8,previous&&previous.peek,reserved);
        if(!p.guardEdge)p.guardEdge=K.map.combatCover({...home,side:p.side},aim,8,null,reserved);
        if(p.guardEdge!==previous){p.guardPhase='hide';p.guardUntil=Infinity;}
      }
      if(p.guardEdge){
        home=p.guardPhase==='peek'?p.guardEdge.peek:p.guardEdge.hide;
        state=p.guardPhase==='peek'?'角から入口を確認':'遮蔽で見張る';
      }
    }
    const anchored=p.guardEdge&&(home===p.guardEdge.peek||home===p.guardEdge.hide);
    (anchored?holdGuard:hold)(m,p,home||K.map.nearest(K.map.sites[0]),aim,dt,state);
  }
  function attack(m,p,dt) {
    const d=m.device,allies=aliveTeam(m,p),slot=p.id%5;
    if(d.planted) {
      if(d.time<3.5 && (!p.defuseHeard || m.time-p.defuseHeard.time>1.4)) {
        p.state='起爆から退避';
        // 退避完了後は残り最大3.5秒、その遮蔽・距離を保つ。通常の待機で装置側へ戻さない。
        if(K.dist(p,d)>12.5 || !K.map.sight(p,{x:d.x,y:d.y || 0,z:d.z},[])){stop(p);return;}
        if(!p.escapeGoal) {
          const exits=K.map.nodes.filter(n=>K.dist(n,d)>13&&K.dist(n,p)<14);
          const shortlist=exits.sort((a,b)=>K.dist(p,a)-K.dist(p,b)).slice(0,6).map(n=>({n,length:K.map.routeLength(p,n)})).sort((a,b)=>a.length-b.length);
          p.escapeGoal=shortlist.length?shortlist[0].n:K.map.spawns.attack;
        }
        navigate(m,p,p.escapeGoal,dt,5.1);return;
      }
      const goal=postPosition(m,p);
      if(p.defuseHeard&&m.time-p.defuseHeard.time<2.5) {
        p.state='解除を阻止';
        const heard=p.defuseHeard;
        if(!K.map.sight(p,{x:heard.x,z:heard.z,y:d.y || 0},[]))navigate(m,p,p.waitDevice===d&&p.waitGoal?.peek?p.waitGoal.peek:p.postEdge?p.postEdge.peek:approachDevice(p,d),dt,4.5);
        else {
          stop(p);look(p,heard,dt,p.skill.turn);
          const pitch=Math.atan2((d.y || 0)+1.0-(p.y+(p.crouch?1.04:1.58)),Math.max(.1,K.dist(p,heard)));
          p.pitch+=(pitch-p.recoil*.85-p.pitch)*Math.min(1,dt*p.skill.turn);
          // 解除音の発生点へ短く牽制。煙の向こうのロボット座標は参照しない。
          const yaw=Math.atan2(heard.x-p.x,-(heard.z-p.z));
          if(m.time>(p.heardReady || 0)&&m.time>p.burstAt&&Math.abs(K.angle(yaw-p.yaw))<.12&&clearShot(m,p,heard)) {
            if(K.combat.shoot(m,p)&&--p.burstLeft<=0){p.burstLeft=3;p.burstAt=m.time+.55;}
          }
        }
      } else {
        hold(m,p,goal,p.postWatch||d,dt,'遮蔽で装置を守る');
      }
      return;
    }
    if(d.carrier===null) {
      // 壁の向こうへの直線距離で毎フレーム選ぶと、二人が担当を譲り合って往復してしまう。
      // 実際の経路長で一人を選び、回収か停止まで担当を保つ。
      if(d.retriever==null||!m.players[d.retriever].alive||m.players[d.retriever].side!=='attack'){
        const candidates=allies.filter(a=>a.bot).map(a=>({a,length:K.map.routeLength(a,approachDevice(a,d))})).sort((a,b)=>a.length-b.length||a.a.id-b.a.id);
        d.retriever=candidates.length?candidates[0].a.id:null;
      }
      if(d.retriever===p.id){p.state='装置を回収';navigate(m,p,approachDevice(p,d),dt,4.7);return;}
    }
    const carrier=d.carrier===null?null:m.players[d.carrier];
    if(carrier&&!carrier.bot&&p.id!==carrier.id) {
      const at=K.map.nearest(toward(carrier,K.map.spawns.attack,2.5+slot*.4));hold(m,p,at,toward(carrier,K.map.spawns.defend,8),dt,'装置を護衛');return;
    }
    if(p.order&&m.time<p.order.until&&d.carrier!==p.id) {
      const leader=m.players[0];
      if(p.order.kind==='hold'||leader.alive) {
        const at=p.order.kind==='follow'?K.map.nearest(toward(leader,K.map.spawns[p.side],2+slot*.4)):K.map.nearest(p.order);
        hold(m,p,at,{x:leader.x+Math.sin(leader.yaw)*8,z:leader.z-Math.cos(leader.yaw)*8},dt,p.order.kind==='follow'?'同行':'指示の場所を守る');return;
      }
    }
    const team=m.plan.team,site=K.map.sites[m.plan.site];
    const es=team.entries;
    const flanking=team.flanker===p.id;
    const entry=es[flanking?Math.min(2,es.length-1):p.id===d.carrier?0:slot%2];
    if(p.stageEntry!==entry){p.stageEntry=entry;p.stageGoal=K.map.nearest(toward(entry,K.map.spawns.attack,5+(slot%2)));}
    const staging=p.stageGoal;
    if(team.go===null||m.time<team.go+(flanking?3:0)+(advanced(p)?0:slot*.65)){
      p.stageReady=K.dist(p,staging)<6;
      p.walk=K.dist(p,staging)<7;
      hold(m,p,staging,p.memory||entry,dt,flanking&&m.plan.kind==='feint'?'別口で陽動':flanking?'別の道で機を待つ':'入口で仲間を待つ');
      if(flanking&&m.plan.kind==='feint'){if(p.moving)p.walk=false;utility(m,p,entry,'clear');}
      if(advanced(p)&&team.go!==null&&team.go-m.time<1.2){
        const learned=m.knowledge[p.team].holds.filter(h=>K.dist(h,site)<16).sort((a,b)=>b.weight-a.weight)[0];
        utility(m,p,learned||entry,slot%2?'clear':'screen');
      }
      return;
    }
    if(!p.entryPassed){
      if(K.dist(p,entry)<2)p.entryPassed=true;
      else {p.state=flanking?'別口から裏へ':'仲間と突入';navigate(m,p,entry,dt,4.8);return;}
    }
    if(d.carrier===p.id){
      const at=plantPoint(m,p);
      if(K.dist(p,at)<.7&&K.map.siteAt(p)&&!p.reloadEnd){stop(p);p.interacting=true;p.state='設置';return;}
      p.state='設置場所へ';navigate(m,p,at,dt,4.8);return;
    }
    const guards=K.map.tactical.filter(t=>t.site===site.id&&['隠れ','見張り'].includes(t.tag));
    const goal=guards[(slot+1)%guards.length]||K.map.nearest(site);
    const threat=p.memory&&m.time-p.memory.time<4?p.memory:es[(slot+1)%es.length];
    hold(m,p,goal,threat,dt,flanking?'裏から援護':'設置役の射線を守る');
  }

  function think(m,p,dt) {
    if(!p.alive)return;
    p.interacting=false;p.clearing=false;p.walk=false;p.moveIntent=false;coordinate(m,p);K.map.stance(p,p.crouch);
    const human=m.players.find(a=>!a.bot&&a.alive&&a.team===p.team);
    if(human&&!p.interact&&K.dist(p,human)<2.5&&K.map.sight(p,human,[])){
      const dx=p.x-human.x,dz=p.z-human.z,along=dx*Math.sin(human.yaw)-dz*Math.cos(human.yaw),cross=dx*Math.cos(human.yaw)+dz*Math.sin(human.yaw);
      if(along>0&&along<2.2&&Math.abs(cross)<.65&&(human.moving||m.time-human.lastShot<.5)){
        const side=cross<0?-1:1, sx=Math.cos(human.yaw),sz=Math.sin(human.yaw);
        const direction=K.map.walkLine(p,{x:p.x+sx*side*.8,z:p.z+sz*side*.8,y:p.y},.33)?side:-side;
        p.state='道を譲る';K.map.drive(p,sx*direction,sz*direction,3.4,dt);return;
      }
    }
    if(m.time>=p.scanAt) {p.visible=perceive(m,p);p.scanAt=m.time+.12;}
    let enemy=p.visible;
    if(enemy&&(!enemy.alive||p.flash>.75||!K.map.sight(p,enemy,m.smokes))){enemy=null;p.visible=null;}
    // 運搬役は前進を続ける。他の役は近い交戦の角を短く再確認する。
    if(!enemy&&p.edge&&p.memory&&m.time-p.memory.time<3.5&&!p.interact&&!m.device.planted&&m.device.carrier!==p.id){
      hold(m,p,p.edge.hide,p.memory,dt,'遮蔽で立て直す');
      return;
    }
    const device=m.device;
    const escorted=aliveTeam(m,p).some(a=>a.id!==p.id&&K.dist(a,p)<9);
    if(enemy&&device.carrier===p.id&&K.map.siteAt(p)&&K.dist(p,enemy)>6&&escorted&&m.time-p.hurtAt>.7)enemy=null;
    // 残り僅かな解除は続行するが、被弾は必ず中断（interactはdamageでリセット）。
    if(enemy&&!(p.side==='defend'&&device.planted&&p.interact>(p.kit?3.2:6.2)&&m.time-p.hurtAt>.65)) {
      fight(m,p,enemy,dt);return;
    }
    p.moving=false;p.goal=null;p.pitch*=Math.max(0,1-dt*5);p.scope=0;
    if(p.gear[p.weapon].ammo<K.weapons[p.weapon].mag*.4&&(!device.planted||p.side==='attack'||K.dist(p,device)>9))K.combat.reload(m,p);
    if(p.order&&m.time<p.order.until&&p.side==='defend'&&!device.planted) {
      const leader=m.players[0],at=p.order.kind==='follow'&&leader.alive?K.map.nearest(toward(leader,K.map.spawns[p.side],2+p.id%3)):K.map.nearest(p.order);
      hold(m,p,at,p.memory,dt,p.order.kind==='follow'?'同行':'指示の場所を守る');return;
    }
    if(p.side==='attack')attack(m,p,dt);else defend(m,p,dt);
    if(p.flash>1){p.state='閃光を避ける';p.walk=true;}
    // 無駄な自動追跡はしない。記憶の場所を確認したら失効する。
    if(p.memory&&m.time-p.memory.time>p.skill.memory)p.memory=null;
    if(p.memory&&m.time-p.memory.time<2.5&&!p.interacting)look(p,p.memory,dt,5);
  }
  function tick(m,p,dt){const yaw=p.yaw;think(m,p,dt);p.yaw=K.angle(yaw+K.clamp(K.angle(p.yaw-yaw),-p.skill.turn*dt,p.skill.turn*dt));}
  K.bots={tick,navigate,jump,perceive,fight,utility,plantPoint,postPosition};
  if(typeof module!=='undefined')module.exports=K.bots;
})(typeof globalThis!=='undefined'?globalThis:window);
