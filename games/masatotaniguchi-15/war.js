'use strict';
// The real-time campaign runs at 30 fixed steps per second, independently of rendering.
const War=(()=>{
const sin=Math.sin,cos=Math.cos,PI=Math.PI,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dt=1/30,limit=180;
const layouts=[
 [[0,-9],[-18,-17],[21,-42],[0,-48],[-25,-44],[0,11],[-21,14],[21,42],[-12,48]],
 [[-11,-9],[15,-11],[0,-23],[28,-42],[-11,9],[15,10],[3,24],[-23,44]],
 [[0,-11],[-19,-10],[21,-13],[-7,-24],[10,-34],[0,-44],[0,35],[20,32],[-19,10],[0,11],[21,9],[-21,44]]
];
const effects={
 burst:'周囲の敵に大打撃。6秒間、自身の攻撃力が上昇。',
 wall:'8秒間、自隊が受けるダメージを大幅に軽減。',
 haste:'8秒間、自隊の移動速度が上がり、突撃が再使用可能に。',
 spirit:'周囲の味方の体力を25％回復し、ひるみを解除。',
 vigor:'周囲の味方の体力を15％回復し、6秒間、移動を加速。',
 aura:'全軍の体力を12％回復し、6秒間、攻撃力を強化。',
 press:'周囲の敵に衝撃を与え、3秒間足止め。',
 rally:'倒れた足軽を最大6人復帰させ、自隊を回復。'
};
const places=['石川の浅瀬','若江の深田','茶臼山の麓'];
const base=side=>({x:0,z:side?47:-47});
const creek=x=>1.7*sin(.15*x);
const ford=x=>Math.abs(x-Math.round(x/22)*22)<3.7;
function mud(stage,x,z){
 if(stage===0)return !ford(x)&&Math.abs(z-creek(x))<3.4;
 if(stage===1)return Math.abs(x)>4&&Math.abs(x)<34&&Math.abs(z)<19&&Math.abs(z%10)>1.6&&Math.abs(x%12)>1.5;
 return false;
}
function create(stage=2,side=0,level=1,id=null,campaign=false,journey=[]){
 const boost=journey.filter(v=>v.win).length;
 const s={stage,side,level,campaign,journey,seconds:0,step:0,player:id,army:[],decision:0,council:false,
   events:[],fx:[],siege:[0,0],kills:0,lords:0,combo:0,best:0,chain:0,end:null,seed:91+stage+level*7};
 Theatres[stage].troops.forEach(([id,node,n,turn=0],j)=>{
   const p=People[id],side=p.side,dir=side?-1:1,[x,z]=layouts[stage][j],yaw=side?PI:0;
   const wait=id===5?999:turn*5;
   const max=Math.round((360+p.rate*1.3+n/28)*(side===s.side?[1.26,1,.92][level]+.06*boost:1));
   const g={id,side,n,x,z,yaw,ride:true,hp:max,max,t:0,speed:0,hit:0,flash:0,fall:0,cd:0,stun:0,wait,
    ability:0,rush:0,dash:0,shield:0,haste:0,power:0,order:'free',to:null,men:[],row:j};
   const count=Math.round(n/160)+3;
   for(let k=0;k<count;k++){
     const col=k%7-3,row=(k/7)|0;
     const dx=col*1.77+(row%2-.5)*.66,dz=-1.76-row*1.86+.19*sin(k*61);
     const health=68+(p.rate-80)*.63;
     g.men.push({id,side,x:x+dx*dir,z:z+dz*dir,yaw,dx,dz,t:k*.82,speed:0,hit:0,flash:0,fall:0,
      hp:health,max:health,cd:k%5*.183,stun:0,flag:k%14===0||k===6})
   }
   s.army.push(g);
 });
 if(!s.army.some(g=>live(g)&&g.side===side&&g.id===id))s.player=s.army.find(g=>live(g)&&g.side===side).id;
 s.first=s.player;
 return s
}
function rng(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
const live=g=>g.hp>0&&g.wait===0;
const leader=s=>s.army.find(g=>g.id===s.player);
const number=g=>live(g)?Math.ceil(g.n*(.16*g.hp/g.max+.84*g.men.reduce((a,b)=>a+b.hp/b.max,0)/g.men.length)):0;
function count(s,side){let n=0;for(const g of s.army)if(g.side===side)n+=number(g);return n}
function announce(s,text){s.events.push({text,at:s.seconds});if(s.events.length>5)s.events.shift()}
function effect(s,a,kind,life=.35){
 s.fx.push({kind,x:a.x,z:a.z,side:a.side,yaw:a.yaw,age:0,life});
 if(s.fx.length>96)s.fx.shift();
}
function command(s,id,action,to){
 const g=s.army.find(g=>g.id===id);
 if(!g||g.side!==s.side||!live(g)||s.end)return false;
 if(action==='player'){
   s.player=g.id;g.order='free';g.to=null;
 }else{
   g.order=action;g.to=to?{x:clamp(to.x,-50,50),z:clamp(to.z,-52,52)}:null;
   if(action==='hold')g.to={x:g.x,z:g.z};
 }
 return true
}
// Contact queries use local cells. The simulation and save data never store live references to targets.
function cells(s){
 const grid=new Map();
 for(const g of s.army)if(live(g)){
    for(const a of [g,...g.men])if(a.hp>0){
     const key=Math.floor(a.x/6)+Math.floor(a.z/6)*64;
     if(!grid.has(key))grid.set(key,[]);grid.get(key).push(a)
    }
 }
 return grid;
}
function visit(grid,a,r,cb){
 const hi=Math.floor((a.z+r)/6),ri=Math.floor((a.x+r)/6);
 for(let z=Math.floor((a.z-r)/6);z<=hi;z++)for(let x=Math.floor((a.x-r)/6);x<=ri;x++){
  let cell=grid.get(z*64+x);if(!cell)continue;
  for(const b of cell){
   if(a===b||b.hp<=0)continue;
   const d=(a.x-b.x)**2+(a.z-b.z)**2;if(d<=r*r)cb(b,d);
  }
 }
}
function hurt(s,by,a,b,damage,force=0){
 const g=by[b.id];if(!live(g)||!b.hp)return;
 let k=(by[a.id].power>0?1.55:1)*(g.shield>0?.33:g.order==='hold'?.82:1);
 if(a.side!==s.side)k*=[.67,1,1.24][s.level];
 if(b.ride){
   k*=(b.id===s.player?.58:.83);
   // Retainers within reach can cover their commander. Outrunning them costs protection.
   if(g.cover>=5)k*=.69;
 }
 b.hp=Math.max(0,b.hp-k*damage);b.flash=1;
 if(force){
   const d=dist(a,b)||1;
   b.x=clamp(b.x+force*(b.x-a.x)/d,-51,51);b.z=clamp(b.z+force*(b.z-a.z)/d,-54,54);
   b.stun=Math.max(b.stun,b.ride?.09:.25)
 }
 if(a.id===s.player&&a.ride){
   s.chain=1.65;s.best=Math.max(s.best,++s.combo);
   if(!b.hp){s.kills++;if(b.ride)s.lords++}
 }
 if(!b.hp&&b.ride){
   announce(s,People[b.id].name+'隊、敗走！');
   for(const m of g.men)if(m.hp>0){
     m.hp=0;m.retreat=1.65+1.13*rng(s);m.yaw=(g.side?0:PI)+rng(s)*.6-.3;m.stun=0;m.hit=0;m.flash=0
   }
 }
 if(force||!b.hp||b.ride||rng(s)<.1)effect(s,b,'spark',.3);
}
function special(s,by,grid,g){
 if(!live(g)||g.ability>0)return;
 const p=People[g.id],type=p.art;
 g.ability=type==='rally'?24:17;effect(s,g,'skill',.87);
 if(g.id===s.player)announce(s,p.name+'　奥義「'+p.skill+'」');
 if(type==='burst'||type==='press'){
   visit(grid,g,type==='burst'?7:10,b=>{if(b.side!==g.side){
     hurt(s,by,g,b,type==='burst'?76:26,1.7);if(type==='press')b.stun=3
   }});
   if(type==='burst')g.power=6
 }else if(type==='wall')g.shield=8;
 else if(type==='haste'){g.haste=8;g.rush=0}
 else {
   for(const a of s.army)if(live(a)&&a.side===g.side&&(type==='aura'||(type==='rally'?g===a:dist(g,a)<18))){
     let restore=6;
     for(const b of [a,...a.men]){
       if(!b.hp){if(type==='rally'&&restore-->0){b.hp=b.max*.75;b.fall=0;b.x=g.x+b.dx;b.z=g.z+b.dz}continue}
       b.stun=0;b.hp=Math.min(b.max,b.hp+b.max*({spirit:.25,vigor:.15,rally:.2,aura:.12}[type]));
     }
     if(type==='vigor')a.haste=6;
     if(type==='aura')a.power=6;
   }
 }
}
function move(s,a,dx,dz,v){
 const d=Math.hypot(dx,dz),land=mud(s.stage,a.x,a.z)?.58:1;
 if(d>.05)a.yaw=Math.atan2(dx,dz);
 const x=Math.min(d,v*dt*land);
 if(d>.01){a.x+=dx/d*x;a.z+=dz/d*x}
 a.speed=Math.min(1,x/dt/(a.ride?4.2:3.1));
}
function tick(s,ctrl={}){
 if(s.end||s.council)return;
 s.step++;s.seconds=s.step*dt;
 if((s.chain-=dt)<=0)s.combo=0;
 for(const f of s.fx)f.age+=dt;s.fx=s.fx.filter(f=>f.age<f.life);
 if(s.seconds>=33&&!s.decision){s.council=true;return}
 const by=[];
 for(const g of s.army){
  by[g.id]=g;
  if(g.wait){
   if(g.wait<=s.seconds){g.wait=0;announce(s,People[g.id].name+'隊、戦場に到着')}
   else continue
  }
  g.cover=0;
  for(const m of g.men)if(m.hp>0&&(m.x-g.x)**2+(m.z-g.z)**2<43)g.cover++;
  for(const key of ['ability','rush','dash','haste','power','shield'])g[key]=Math.max(0,g[key]-dt);
  for(const a of [g,...g.men]){
   if(a.retreat>0){
     a.t+=dt*10.8;a.speed=1;a.x+=dt*sin(a.yaw)*5.2;a.z+=dt*cos(a.yaw)*5.2;
     a.retreat-=dt;if(a.retreat<=0||Math.abs(a.z)>54||Math.abs(a.x)>51){a.retreat=0;a.fall=1.55}
     continue
   }
   if(!a.hp){a.fall=Math.min(1.545,a.fall+dt*3.9);continue}
   a.cd=Math.max(0,a.cd-dt);a.stun=Math.max(0,a.stun-dt);
   a.flash=Math.max(0,a.flash-dt*6);a.t+=dt*(.96+a.speed*(a.ride?11.8:9.8));
   if(a.hit>0){a.hit+=dt*(a.ride?2.7:2);if(a.hit>=1)a.hit=0}
  }
 }
 const grid=cells(s),pl=leader(s);
 for(let c=0;c<s.army.length;c++){
  const g=s.army[(c+s.step)%s.army.length];if(!live(g))continue;
  const us=g.id===s.player,driven=us&&!ctrl.sky;
  let tx=base(1-g.side),near=Infinity,goal=tx;
  for(const a of s.army)if(live(a)&&a.side!==g.side){
    const d=dist(g,a);
    if(d<near){near=d;tx=a}
  }
  if(g.order==='free'){
   goal=tx;
   if(g.side!==s.side&&g.id===8&&s.seconds<22&&near>13)goal=g;
   if(s.siege[g.side]>0&&dist(g,base(g.side))<36&&near>6)goal=base(g.side);
   // One reserve per side heads home if its banner is under threat.
   if(s.siege[g.side]>2&&g.side!==s.side&&g.id===s.army.filter(p=>p.side===g.side&&live(p)).sort((a,b)=>dist(a,base(g.side))-dist(b,base(g.side)))[0]?.id)goal=base(g.side)
  }else if(g.order==='follow')goal=pl===g?tx:pl;
  else if(g.to)goal=g.to;
  const haste=g.haste>0?1.4:1;
  if(driven&&ctrl.skill)special(s,by,grid,g);
  if(!us&&g.hp<g.max*.82&&near<9&&g.ability===0&&s.step%29===g.row)special(s,by,grid,g);
  for(let j=-1;j<g.men.length;j++){
   if(!g.hp)break;
   const a=j<0?g:g.men[j];if(a.hp<=0)continue;
   const me=driven&&a===g;
   const reach=me?4.7:a.ride?3.18:2.16;
   let victim=null,best=Infinity,px=0,pz=0;
   visit(grid,a,me?7:a.ride?4.5:6.1,(b,d)=>{
     if(b.side!==a.side&&d<best&&by[b.id].hp>0){victim=b;best=d}
     let gap=(a.ride?.88:.41)+(b.ride?.88:.41);
     if(d<gap*gap){
       const f=(gap/Math.sqrt(d+.0001)-1)*(b.side===a.side?.18:.27);
       px+=(a.x-b.x)*f;pz+=(a.z-b.z)*f;
     }
   });
   const range=Math.sqrt(best);
   if(!me||!a.dash){
    a.x+=px*(me?.32:1);a.z+=pz*(me?.32:1)
   }
   a.speed=0;
   if(!a.stun){
    if(me){
     const x=ctrl.x||0,z=ctrl.z||0,d=Math.hypot(x,z);
     if(ctrl.dash&&!g.rush){
       g.rush=5;g.dash=.57;
       if(d>.05)g.yaw=Math.atan2(x,z);
       else if(victim)g.yaw=Math.atan2(victim.x-g.x,victim.z-g.z);
       else g.yaw=ctrl.yaw??g.yaw;
       g.cd=0;effect(s,g,'rush',.51)
     }
     if(g.dash)move(s,g,sin(g.yaw),cos(g.yaw),19);
     else if(d>.05){g.to=null;g.order='free';move(s,g,x,z,8.2*Math.min(1,d)*haste)}
     else if(ctrl.attack&&victim&&range>3.22)move(s,g,victim.x-g.x,victim.z-g.z,6*haste);
     else if(g.to&&dist(g,g.to)>.45)move(s,g,g.to.x-g.x,g.to.z-g.z,7.8*haste);
     else if(ctrl.attack&&victim)g.yaw=Math.atan2(victim.x-g.x,victim.z-g.z);
     if(!g.cd&&(ctrl.attack||g.dash)){
       g.hit=.02;g.cd=g.dash?.19:.414;
       let hits=0;
       visit(grid,g,g.dash?3.55:reach,(b,d2)=>{
         if(b.side===g.side)return;
         if(!g.dash&&d2>4&&(b.x-g.x)*sin(g.yaw)+(b.z-g.z)*cos(g.yaw)<-.28*Math.sqrt(d2))return;
         hurt(s,by,g,b,g.dash?48:32+(s.combo%3)*3,g.dash?1.5:.28);hits++;
       });
       effect(s,g,hits?'clash':'swing',.33)
     }
    }else{
     let dx,dz,v;
     if(a.ride){
       dx=goal.x-a.x;dz=goal.z-a.z;v=4.12;
       if(g.order==='move'&&Math.hypot(dx,dz)<.55)g.order='hold';
       if(g.order==='follow'&&Math.hypot(dx,dz)<6)v=0;
       if(g.order==='free'&&victim&&range<reach*.95)v=0
     }else{
       const sn=sin(g.yaw),cs=cos(g.yaw);
       dx=g.x+cs*a.dx+sn*a.dz-a.x;dz=g.z+cs*a.dz-sn*a.dx-a.z;
       v=dist(g,a)>11?7.33:4.95;
       if(victim&&dist(a,g)<13&&g.dash===0){
        dx=victim.x-a.x;dz=victim.z-a.z;v=range>1.45?4.6:0
       }
     }
     if(v>0&&dx*dx+dz*dz>.075)move(s,a,dx,dz,v*haste);
     else if(victim)a.yaw=Math.atan2(victim.x-a.x,victim.z-a.z);
     if(!a.cd&&victim&&range<reach){
       const factor=(People[g.id].rate/95)*(.9+.22*rng(s));
       a.hit=.02;a.cd=a.ride?.84:1.14+rng(s)*.69;
       hurt(s,by,a,victim,(a.ride?21:6.55)*factor);
     }
    }
   }
   a.x=clamp(a.x,-51,51);a.z=clamp(a.z,-54,54);
  }
 }
 for(let side=0;side<2;side++){
   const active=s.army.filter(g=>g.side===side&&live(g));
   if(!active.length&&!s.army.some(g=>g.side===side&&g.wait&&g.wait<limit)){
     finish(s,1-side,'敵軍総崩れ');return
   }
   if(side===s.side&&!live(pl)&&active.length){
     active.sort((a,b)=>dist(a,pl)-dist(b,pl));
     const next=active[0];command(s,next.id,'player');announce(s,People[next.id].name+'に操作交代')
   }
   const c=base(side);let allies=0,foes=0;
   for(const a of s.army)if(live(a)&&dist(a,c)<9){
     const n=1+a.men.filter(m=>m.hp&&dist(m,c)<10).length;
     if(a.side===side)allies+=n;else foes+=n
   }
   const was=s.siege[side];
   s.siege[side]=clamp(was+dt*(foes>allies?(foes>=4?1:.24):foes===0?-.9:0),0,12);
   if(was===0&&s.siege[side]>0)announce(s,House[side]+'本陣に敵勢！');
   if(s.siege[side]>=12){finish(s,1-side,House[side]+'本陣陥落');return}
 }
 if(s.seconds>=limit)finish(s,count(s,1)>count(s,0)?1:0,'刻限・残存兵数で決着')
}
function finish(s,winner,reason){
 s.end={win:winner===s.side,winner,reason:reason==='敵軍総崩れ'?House[1-winner]+'勢が総崩れ':reason};
}
function council(s,pick){
 if(!s.council)return;
 s.council=false;s.decision=pick;
 const heir=s.army.find(g=>g.id===5);
 if(pick===1&&heir&&!s.side){heir.wait=0;announce(s,'金瓢の旗、秀頼出馬！');return}
 for(const g of s.army)if(g.side===s.side){
    if(pick===1){if(g.wait&&g.wait<limit)g.wait=0;g.haste=12;g.power=9}
    else if(live(g)){
      g.shield=9;
      for(const b of [g,...g.men])if(b.hp>0)b.hp=Math.min(b.max,b.hp+.19*b.max);
    }
 }
 announce(s,pick===1?'全軍、前へ！':'陣を立て直した')
}
return {create,leader,live,count,number,command,tick,council,dt,limit,base,mud,creek,ford,effects,places,clamp};
})();
