/* チームデスマッチの審判と再出撃。爆破の作戦・経済は呼ばない。 */
(function(root){
  'use strict';
  const K=root.KJ || require('./data.js');
  if(typeof require!=='undefined')require('./match.js');
  const {perceive,fight,navigate,utility}=K.bots;
  const aliveTeam=(m,p)=>m.players.filter(a=>a.alive&&a.team===p.team);
  const look=(p,at,dt,rate)=>{p.yaw=K.angle(p.yaw+K.clamp(K.angle(Math.atan2(at.x-p.x,-(at.z-p.z))-p.yaw)*Math.min(1,dt*(rate||6)),-p.skill.turn*dt,p.skill.turn*dt));};
  // デスマッチは装置の作戦へ入らず、知覚と射撃・経路だけ共用する。
  function dmTick(m,p,dt){
    if(!p.alive)return;
    if(p.y>=1.2){
      p.dmHighAt=p.dmHighAt??m.time;
      // 一つの射角を使ったら3〜5秒で下へ移る。交戦中も同じ射撃で援護しながら降りる。
      if((m.time-p.dmHighAt>=3+p.id%3||p.hp<40&&m.time-p.hurtAt<2)&&!p.dmLeaveHigh){p.dmLeaveHigh=true;p.dmAdvance=null;p.dmAdvanceUntil=0;p.dmGoalUntil=0;}
    }else {if(p.dmLeaveHigh)p.dmHighCooldown=m.time+10;p.dmHighAt=null;p.dmLeaveHigh=false;}
    if(K.bots.jump&&K.bots.jump(m,p,dt))return;
    const oldYaw=p.yaw;
    p.interacting=false;p.moveIntent=false;p.walk=false;K.map.stance(p,false);
    if(m.time>=p.scanAt){p.visible=perceive(m,p);p.scanAt=m.time+.12;}
    let enemy=p.visible;
    if(enemy&&(!enemy.alive||p.flash>.75||!K.map.sight(p,enemy,m.smokes))){enemy=null;p.visible=null;}
    if(enemy&&!p.dmSeen){p.dmSeen=true;if(p.spawnedAt>0)m.emit('firstSight',{actor:p.id,since:m.time-p.spawnedAt});}
    if(!p.dmAnchor||K.dist(p,p.dmAnchor)>3){p.dmAnchor={x:p.x,z:p.z};p.dmMoveAt=m.time;p.dmRelocating=false;p.dmRetreatGoal=false;}
    if(m.time-p.dmMoveAt>K.rules.dm.relocateAfter)p.dmRelocating=true;
    const relocate=!!p.dmRelocating||!!p.dmLeaveHigh;
    const nearSpawn=K.map.spawns.points.some(s=>K.dist(s,p)<K.rules.dm.spawnNoCamp);
    if((nearSpawn||relocate||p.y<1.2)&&(!p.dmAdvance||K.dist(p,p.dmAdvance)<.8&&Math.abs(p.y-p.dmAdvance.y)<.31||m.time>(p.dmAdvanceUntil||0))){
      const highNodes=K.map.nodes.filter(n=>n.y>=1.2&&n.links.length>=2);
      const options=(p.hp>60&&aliveTeam(m,p).some(a=>a.id!==p.id&&K.dist(a,p)<13)&&(p.id%5+Math.floor(m.elapsed/30))%10<(p.skill.tactics?1:0)&&!p.dmLeaveHigh&&m.time>=(p.dmHighCooldown||0)?highNodes:K.map.nodes.filter(n=>n.y<1.2&&K.dist(n,{x:0,z:0})<14&&K.dist(n,p)>8));
      p.dmAdvance=options[(p.id%5*7+Math.floor(m.random()*options.length))%options.length];p.dmAdvanceUntil=m.time+10;
    }
    if(p.dmLeaveHigh){
      if(!p.dmDescent){
        p.dmDescent=K.map.nodes.filter(n=>n.y===0&&K.dist(n,p)>1&&K.dist(n,p)<9&&K.map.walkLine(p,n,.34)).sort((a,b)=>K.dist(a,p)-K.dist(b,p))[0];
      }
      if(p.dmDescent){p.dmAdvance=p.dmDescent;p.dmGoal=p.dmDescent;p.dmGoalUntil=m.time+2;p.dmRetreatGoal=true;}
    }else {p.dmDescent=null;if(!nearSpawn&&!relocate&&p.y>=1.2)p.dmAdvance=null;}
    // 実際に見えた高台の敵には、下から正面へ寄らず横の階段口へ回る。
    if(enemy&&p.skill.tactics&&enemy.y-p.y>1.1&&p.hp<65){
      if(!p.dmFlank||m.time>p.dmFlankUntil||K.dist(p,p.dmFlank)<.8){
        const dx=p.x-enemy.x,dz=p.z-enemy.z,len=Math.max(1,Math.hypot(dx,dz)),sign=p.id%2?1:-1;
        const at={x:enemy.x-dz/len*sign*8,z:enemy.z+dx/len*sign*8};
        p.dmFlank=K.map.nodes.filter(n=>n.y<1.2&&n.links.length>=2&&K.dist(n,p)>3).sort((a,b)=>K.dist(a,at)-K.dist(b,at))[0];p.dmFlankUntil=m.time+4;
      }
      p.dmAdvance=p.dmFlank;
    }

    if(enemy&&(!relocate||p.dmLeaveHigh)&&!(p.y>=1.2&&p.hp<40&&m.time-p.hurtAt<2)){
      fight(m,p,enemy,dt);
      // 露出した射撃姿勢を固定しない。視認済みの相手を見ながら横へ出る。
      if(!p.moving&&!p.reloadEnd&&!(p.edge&&p.edgeMode==='hide')){
        p.dmStillAt=p.dmStillAt??m.time;
        if(m.time-p.dmStillAt>.25){
          const yaw=Math.atan2(enemy.x-p.x,-(enemy.z-p.z)),side=Math.sin(m.time*1.4+p.id%5)>0?1:-1;
          for(const sign of [side,-side]){const at={x:p.x+Math.cos(yaw)*sign,z:p.z+Math.sin(yaw)*sign,y:p.y};if(K.map.walkLine(p,at,.34)){K.map.drive(p,Math.cos(yaw)*sign,Math.sin(yaw)*sign,2,dt);break;}}
        }
      }else p.dmStillAt=null;
      if(p.skill.tactics&&p.reloadEnd&&p.memory)utility(m,p,p.memory,'clear');
    }else{
      p.scope=0;p.edge=null;p.openCover=null;p.dmStillAt=null;
      if(p.gear[p.weapon].ammo<K.weapons[p.weapon].mag*.45)K.combat.reload(m,p);
      const recent=p.memory&&m.time-p.memory.time<4?p.memory:null;
      const death=m.deathHistory.filter(d=>d.team===p.team&&m.time-d.time<3).sort((a,b)=>K.dist(p,a)-K.dist(p,b))[0];
      if(!p.dmGoal||m.time>p.dmGoalUntil||K.dist(p,p.dmGoal)<.6&&Math.abs(p.y-p.dmGoal.y)<.31||relocate&&!p.dmRetreatGoal){
        const allies=aliveTeam(m,p).filter(a=>a.id!==p.id),group=p.id%5<2?0:1;
        const buddy=allies.find(a=>(a.id%5<2?0:1)===group&&a.id<p.id&&a.dmGoal);
        const high=!p.dmLeaveHigh&&m.time>=(p.dmHighCooldown||0)&&p.hp>60&&allies.some(a=>K.dist(a,p)<13)&&m.random()<(p.skill.tactics>0?.12:.10);
        let nodes=K.map.nodes.filter(n=>n.links.length>=2&&K.dist(n,p)>5&&K.dist(n,p)<24&&(!relocate||K.dist(n,p.dmAnchor)>6));
        if(high&&nodes.some(n=>n.y>=1.2))nodes=nodes.filter(n=>n.y>=1.2);
        else nodes=nodes.filter(n=>n.y<1.2);
        if(!p.skill.tactics&&K.map.easyNodeIds)nodes=nodes.filter(n=>K.map.easyNodeIds.has(n.id));
        const info=recent||death;
        const order=p.order&&m.time<p.order.until?(p.order.kind==='follow'&&m.players[0].alive?m.players[0]:p.order):null;
        const goal=info||order||buddy?.dmGoal;
        if(goal)nodes.sort((a,b)=>K.dist(a,goal)-K.dist(b,goal));
        else nodes.sort((a,b)=>{
          // 二体組と三体組は異なる輪と向きを好む。目的地に敵の非公開位置は使わない。
          const t=m.time/11+group*Math.PI*2/3+(p.team?Math.PI:0),radius=group===0?7:Math.floor(m.time/18)%2?12:16;
          const at={x:Math.cos(t)*radius,z:Math.sin(t)*radius};return K.dist(a,at)-K.dist(b,at);
        });
        if(nearSpawn&&p.dmAdvance)nodes=[p.dmAdvance];
        p.dmGoal=nodes[Math.floor(m.random()*Math.min(5,nodes.length))]||K.map.nearest(p);
        p.dmGoalUntil=m.time+6+m.random()*4;if(relocate)p.dmRetreatGoal=true;
      }
      p.state=m.time<p.protectedUntil?'復活、遮蔽へ':p.y>=1.2&&p.hp<40?'高台から退く':p.dmGoal.y>=1.2?'仲間と高台へ':recent?'音と報告へ回る':death?'倒れた仲間を援護':'組で別の道を回る';
      if(m.time-p.spawnedAt<3)p.walk=true;
      navigate(m,p,p.dmGoal,dt,4.4,!!enemy);
      const focus=enemy||recent||p.preaim;
      if(focus){look(p,focus,dt,p.skill.turn);const pitch=Math.atan2((focus.y||0)+1.1-p.y-(p.crouch?1.04:1.58),Math.max(.1,K.dist(p,focus)));p.pitch+=(pitch-p.pitch)*Math.min(1,dt*3);}
      else p.pitch*=Math.max(0,1-dt*3);
    }
    p.yaw=K.angle(oldYaw+K.clamp(K.angle(p.yaw-oldYaw),-p.skill.turn*dt,p.skill.turn*dt));
  }
  K.bots.dmTick=dmTick;
  class Deathmatch {
    constructor(options){
      this.options=Object.assign({seed:Date.now(),difficulty:'normal',watch:false},options);
      K.setMap('blocks');this.mode='dm';this.random=K.rng(this.options.seed);
      this.startingEnds=this.random()<.5?['attack','defend']:['defend','attack'];
      this.dmTarget=K.clamp(Math.floor(+this.options.target||K.rules.dm.target),1,1000);
      this.duration=K.clamp(+this.options.time||K.rules.dm.time,1,3600);
      this.time=0;this.elapsed=0;this.phase='countdown';this.phaseTime=K.rules.dm.countdown;
      this.scores=[0,0];this.events=[];this.killLog=[];this.radioLog=[];this.noises=[];this.spotted=[{},{}];this.signals=[[],[]];this.players=[];
      this.grenades=[];this.smokes=[];this.drops=[];this.history=[];this.device={carrier:null,planted:false,x:0,y:0,z:0,time:0};
      // 知覚・射撃に必要な共通インターフェース。装置・ラウンド作戦は使用しない。
      this.knowledge=[0,1].map(()=>({deaths:[],holds:[],sites:[0,0]}));
      this.spawnHistory=[];this.deathHistory=[];this.announcements=[];this.announceUntil=0;this.milestones=new Set();this.overtime=false;this.mvp=null;
      for(let id=0;id<10;id++){
        const p={id,team:id<5?0:1,side:id<5?'defend':'attack',bot:id!==0||this.options.watch,name:id===0&&!this.options.watch?'あなた':['コハク','ナギ','スイ','ハル','セツ','トワ','アオ','リン','カナメ','ユイ'][id],skill:K.levels[this.options.difficulty]||K.levels.normal,kills:0,deaths:0,assists:0,streak:0,bestStreak:0,headshots:0,damageDealt:0,shots:0,money:0,plants:0,defuses:0,mvps:0,loadout:{primary:'tide',pistol:'comet'}};
        this.players.push(p);
      }
      for(const p of this.players){
        const base=K.map.spawns[this.startingEnds[p.team]],opponent=K.map.spawns[this.startingEnds[1-p.team]];
        const yaw=base.yaw??Math.atan2(opponent.x-base.x,-(opponent.z-base.z));
        const candidates=K.map.nodes.filter(n=>n.y===0&&K.dist(n,base)<7).sort((a,b)=>K.dist(a,base)-K.dist(b,base));
        const at=candidates.find(n=>!this.players.some(q=>q.alive&&K.dist(q,n)<1.4))||base;
        this.respawn(p,{...at,yaw},true);
      }
    }
    emit(type,data){return K.Match.prototype.emit.call(this,type,data);}
    sound(p,kind,radius,at){return K.Match.prototype.sound.call(this,p,kind,radius,at);}
    radio(p,message){if(this.time<this.announceUntil)return;return K.Match.prototype.radio.call(this,p,message);}
    teamSide(team){return team===0?'defend':'attack';}
    playerInput(p,input,dt){
      input=input||{};
      if(p.awaitFireRelease){const released=!input.fire&&!input.firePressed;input={...input,fire:false,firePressed:false,throwRelease:false};if(released)p.awaitFireRelease=false;}
      return K.Match.prototype.playerInput.call(this,p,input,dt);
    }
    dropDevice(){return false;}
    command(kind){for(const p of this.players)if(p.team===0&&p.bot)p.order={kind,x:this.players[0].x,z:this.players[0].z,until:this.time+8};}
    announce(text,kind,priority=0){
      if(this.announcements.some(a=>a.text===text))return;
      this.announcements.push({text,kind,priority,at:this.time});this.announcements.sort((a,b)=>b.priority-a.priority);this.announcements=this.announcements.slice(0,4);
    }
    flushAnnouncements(){
      if(this.time<this.announceUntil)return;
      this.announcements=this.announcements.filter(a=>this.time-a.at<6);
      const a=this.announcements.shift();if(!a)return;
      this.announceUntil=this.time+K.rules.dm.notice;this.emit('announce',{text:a.text,kind:a.kind,duration:K.rules.dm.notice});
      this.radioLog.push({team:0,name:'演習管制',message:a.text,time:this.time});this.radioLog=this.radioLog.slice(-8);
    }
    equipLoadout(p){
      p.gear={baton:K.combat.fresh('baton')};
      for(const id of Object.values(p.loadout))p.gear[id]=K.combat.fresh(id);
      p.weapon=p.loadout.primary;p.previous=p.loadout.pistol;p.armor=100;p.helmet=true;p.kit=false;
      p.grenades={burst:1,flash:1,smoke:0};p.selectedGrenade='flash';
    }
    selectLoadout(p,id){
      const w=K.weapons[id];if(!w||![1,2].includes(w.slot)||this.phase==='ended')return false;
      p.loadout[w.slot===1?'primary':'pistol']=id;
      // 人の自由選択を優先し、狙撃担当のbotは同じ班の人に役を譲る。
      if(id==='beacon'&&!p.bot)for(const ally of this.players)if(ally.bot&&ally.team===p.team&&ally.loadout.primary==='beacon'){
        ally.loadout.primary='tide';if(ally.gear.beacon){delete ally.gear.beacon;ally.gear.tide=K.combat.fresh('tide');if(ally.weapon==='beacon')K.combat.equip(ally,'tide');}
      }
      if(p.alive&&(this.time<p.protectedUntil||this.phase==='countdown')){
        for(const key of Object.keys(p.gear))if(K.weapons[key].slot===w.slot)delete p.gear[key];
        p.gear[id]=K.combat.fresh(id);K.combat.equip(p,id);
      }
      this.emit('loadout',{actor:p.id,weapon:id});return true;
    }
    chooseSpawn(p){
      const enemies=this.players.filter(e=>e.alive&&e.team!==p.team),allies=this.players.filter(e=>e.alive&&e.team===p.team);
      const ranked=K.map.spawns.points.map((at,index)=>{
        const distance=enemies.length?Math.min(...enemies.map(e=>K.map.routeLength(e,at))):25;
        const visible=enemies.some(e=>K.map.bodyVisible(e,at,false));
        const used=this.spawnHistory.some(s=>this.time-s.time<K.rules.dm.spawnReuse&&s.index===index);
        const death=this.deathHistory.some(s=>this.time-s.time<K.rules.dm.deathAvoidTime&&K.dist(s,at)<K.rules.dm.deathAvoidRadius);
        const crowded=allies.some(a=>K.dist(a,at)<1.3);
        const friend=allies.length?Math.min(...allies.map(a=>K.dist(a,at))):20;
        // 出口直後の射線も評価し、復活ポケットだけが安全な場所を避ける。
        const exit=K.map.path(at,{x:0,y:0,z:0}).slice(1,5);
        const exposedExit=exit.reduce((sum,q,i)=>sum+(enemies.some(e=>K.map.bodyVisible(e,q,false))?(4-i)*3:0),0);
        const score=30+(distance>=K.rules.dm.spawnIdealMin&&distance<=K.rules.dm.spawnIdealMax?8:0)-Math.abs(distance-K.rules.dm.spawnIdealMax)*1.8+(friend>2&&friend<12?5:0)-Math.max(0,10-K.dist(p,at))*1.8-exposedExit;
        return {at,index,distance,visible,safe:distance>=K.rules.dm.spawnMinRoute&&!visible&&!used&&!death&&!crowded,score};
      });
      const safe=ranked.filter(s=>s.safe).sort((a,b)=>b.score-a.score).slice(0,3);
      const chosen=safe.length?safe[Math.floor(this.random()*safe.length)]:ranked.sort((a,b)=>b.distance-a.distance)[0];
      this.spawnHistory.push({index:chosen.index,time:this.time});this.spawnHistory=this.spawnHistory.filter(s=>this.time-s.time<K.rules.dm.spawnReuse);
      this.emit('spawnChoice',{actor:p.id,index:chosen.index,visible:chosen.visible,fallback:!safe.length,distance:chosen.distance});return chosen.at;
    }
    respawn(p,at,initial=false){
      at=at||this.chooseSpawn(p);
      if(p.bot){
        const slot=p.id%5,choices=slot===0?['tide','reed']:slot===1?['ember','swift']:slot===2?['reed','hail']:slot===3&&p.skill.tactics>0?['beacon','tide']:['swift','ember'];
        p.loadout={primary:choices[Math.floor(this.random()*choices.length)],pistol:slot%2?'comet':'ripple'};
        if(p.loadout.primary==='beacon'&&this.players.some(a=>a.id!==p.id&&a.team===p.team&&(a.loadout.primary==='beacon'||a.gear?.beacon)))p.loadout.primary='tide';
      }
      // 生前の追跡対象・経路・照準・入力ラッチを持ち越さない。
      Object.assign(p,{x:at.x,y:at.y||0,z:at.z,yaw:at.yaw||0,pitch:0,vx:0,vz:0,vy:0,grounded:true,crouch:false,walk:false,moving:false,speed:0,hp:100,alive:true,streak:0,scope:0,flash:0,cooldown:0,switchEnd:0,reloadEnd:0,recoil:0,recoilYaw:0,chain:0,lastShot:-10,hurtAt:-10,interact:0,interacting:false,clock:this.time,footstepAt:0,scanAt:this.time+this.random()*.12,aimAt:0,aimError:0,aimVertical:0,readyAt:0,burstAt:0,burstLeft:4,heardAt:this.time,radioAt:-10,grenadeAt:this.time+5,stuckFor:0,memory:null,lastSound:null,visible:null,target:null,route:null,routeGoal:null,goal:null,edge:null,edgeAt:0,edgeMode:'peek',edgeUntil:0,openCover:null,preaim:null,preaimAt:0,clearAt:0,clearUntil:0,navCheckAt:0,recoveryGoal:null,navProbe:null,trade:null,peekCount:0,peekStoppedAt:0,visualTrackId:null,visualTrackTime:-Infinity,aimPoint:null,triggerHeld:false,grenadePrimed:false,contributors:{},damageHistory:[],roundKills:0,roundDamage:0,moveIntent:false,driveIntent:false,protectedUntil:initial?0:this.time+K.rules.dm.protection,spawnedAt:this.time,respawnAt:null,killer:null,deathWeapon:null,navJump:null,jumpAvoid:{},dmHighAt:null,dmLeaveHigh:false,dmHighCooldown:0,dmDescent:null,dmGoal:null,dmGoalUntil:0,dmAdvance:null,dmAdvanceUntil:0,dmFlank:null,dmFlankUntil:0,dmStillAt:null,dmSeen:false,order:null,dmRelocating:false,dmRetreatGoal:false,awaitFireRelease:!initial,dmAnchor:null,dmMoveAt:this.time,landedAt:-Infinity,landing:null,state:initial?'秒読み':'復活、遮蔽へ'});
      // やさしいは床→腰箱だけ。階段は歩いて上がり、階段への跳躍近道も使わない。
      if(p.skill===K.levels.easy)for(const edge of K.map.jumpEdges.values()){
        const waist=edge.kind==='normal'&&edge.from.y===0&&Math.abs(edge.to.y-.9)<.01&&K.map.boxes.some(b=>b.kind==='crate'&&b.tier==='low'&&b.y===0&&Math.abs(b.h-.9)<.01&&Math.abs(edge.to.x-b.x)<=b.w/2&&Math.abs(edge.to.z-b.z)<=b.d/2);
        if(!waist)p.jumpAvoid[edge.id]=Infinity;
      }
      this.equipLoadout(p);if(!initial)this.emit('respawn',{actor:p.id,x:p.x,y:p.y,z:p.z});
    }
    killed(target,source,weapon,part){
      if(!target.alive||this.phase!=='live')return;
      target.hp=0;target.alive=false;target.deaths++;target.deathTime=this.time;target.killer=source?.id??null;target.deathWeapon=weapon;target.respawnAt=this.time+K.rules.dm.respawn;target.scope=0;target.grenadePrimed=false;target.streak=0;
      this.deathHistory.push({x:target.x,y:target.y,z:target.z,time:this.time,team:target.team});this.deathHistory=this.deathHistory.filter(d=>this.time-d.time<K.rules.dm.deathAvoidTime);
      if(source&&source.team!==target.team){
        const before=this.scores[0]-this.scores[1];source.kills++;if(source.alive){source.streak++;source.bestStreak=Math.max(source.bestStreak,source.streak);}if(part==='head')source.headshots++;
        if(source.alive){source.hp=Math.min(100,source.hp+K.rules.dm.heal);for(const g of Object.values(source.gear))g.reserve=K.weapons[g.id].mag*4;}
        const helps={};for(const h of target.damageHistory||[])if(this.time-h.time<=K.rules.dm.assistWindow)helps[h.id]=(helps[h.id]||0)+h.damage;
        for(const [id,damage] of Object.entries(helps)){const a=this.players[+id];if(a&&a.id!==source.id&&a.team===source.team&&damage>=K.rules.dm.assistDamage)a.assists++;}
        this.scores[source.team]++;
        const name=source.team===0?'青':'橙',lead=this.scores[0]-this.scores[1];
        if(this.scores[0]+this.scores[1]===1)this.announce(name+'の先制','first',4);
        if(source.alive&&K.rules.dm.streaks.includes(source.streak))this.announce(source.name+'、'+source.streak+'連続撃破','streak',3);
        if(lead===0&&Math.max(...this.scores)>1)this.announce('同点','tie');
        else if(before!==0&&Math.sign(before)!==Math.sign(lead))this.announce(name+'が逆転','lead',1);
        else if(before===0&&this.lastLeader!=null&&this.lastLeader!==source.team)this.announce(name+'が逆転','lead',1);
        if(lead!==0)this.lastLeader=lead>0?0:1;
        const remaining=this.dmTarget-this.scores[source.team],key=source.team+':'+remaining;
        if(K.rules.dm.remaining.includes(remaining)&&!this.milestones.has(key)){this.milestones.add(key);this.announce(name+'、あと'+remaining+'点','remaining',5);}
        this.emit('kill',{actor:source.id,target:target.id,weapon,part,actorY:source.y,targetY:target.y});
        if(this.scores[source.team]>=this.dmTarget||this.overtime)this.finish(source.team,this.overtime?'延長の決着':'目標点');
      }
    }
    finish(winner,reason){
      if(this.phase==='ended')return;this.phase='ended';this.winner=winner;
      const ranked=this.players.slice().sort((a,b)=>b.kills-a.kills||b.assists-a.assists||a.deaths-b.deaths||b.bestStreak-a.bestStreak||a.id-b.id);
      this.mvp=ranked[0].id;this.result={winner,reason,duration:this.elapsed,mvp:this.mvp};this.history.push(this.result);this.emit('matchEnd',this.result);
    }
    step(dt,input){
      if(this.phase==='ended')return;
      this.time+=dt;this.phaseTime-=dt;this.flushAnnouncements();this.noises=this.noises.filter(s=>this.time-s.time<3);
      if(this.phase==='countdown'){if(this.phaseTime<=0){this.phase='live';this.phaseTime=this.duration;this.announce('演習開始、'+this.dmTarget+'点先取','start',4);}return;}
      this.elapsed+=dt;
      if(!this.overtime&&this.phaseTime<=0){if(this.scores[0]!==this.scores[1]){this.finish(this.scores[0]>this.scores[1]?0:1,'時間切れ');return;}this.overtime=true;this.announce('延長、次の1点で決着','overtime',10);}
      if(this.phaseTime<=K.rules.dm.minute&&!this.minuteNotified&&!this.overtime){this.minuteNotified=true;this.announce('残り1分','minute',4);}
      this.phaseTime=Math.max(0,this.phaseTime);
      // 処理の先手を毎ステップ交代し、青だけが常に先に撃つ偏りを避ける。
      this.tickIndex=((this.tickIndex||0)+1)%10;
      for(let i=0;i<10;i++){
        const p=this.players[(i+this.tickIndex)%10];
        if(!p.alive){if(this.time>=p.respawnAt)this.respawn(p);else continue;}
        p.verticalDone=false;p.driveIntent=false;K.combat.update(this,p,dt);
        if(p.bot)K.bots.dmTick(this,p,dt);else{this.playerInput(p,input,dt);if(this.time>=p.scanAt){p.visible=K.bots.perceive(this,p);p.scanAt=this.time+.12;}}
        if(!p.verticalDone)K.map.move(p,0,0,dt);
        if(p.landing){this.emit('land',{actor:p.id,...p.landing});p.landing=null;}
        if(p.moving&&!p.walk&&!p.crouch&&p.grounded&&this.time>p.footstepAt){this.sound(p,'step',13);this.emit('step',{actor:p.id,x:p.x,z:p.z,material:K.map.materialAt(p)});p.footstepAt=this.time+.38;}
        if(this.phase==='ended')return;
      }
      for(let pass=0;pass<2;pass++)for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){
        const a=this.players[i],b=this.players[j],d=K.dist(a,b);if(!a.alive||!b.alive||Math.abs(a.y-b.y)>1||d>=.64)continue;
        const dx=d>.001?(a.x-b.x)/d:1,dz=d>.001?(a.z-b.z)/d:0,push=(.642-d)*.52;
        K.map.move(a,dx*push,dz*push,0);K.map.move(b,-dx*push,-dz*push,0);
      }
      K.combat.projectiles(this,dt);
    }
  }
  K.Deathmatch=Deathmatch;if(typeof module!=='undefined')module.exports=Deathmatch;
})(globalThis);
