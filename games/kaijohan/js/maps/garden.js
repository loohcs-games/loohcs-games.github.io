/* 白砂温室 — 東西に進む配置。温室・段状花壇・噴水の三つの経路。 */
(function(root){
  'use strict';const K=root.KJ || require('../data.js');K.mapLayouts=K.mapLayouts || {};
  K.mapLayouts.garden=function(){
    const boxes=[],ramps=[],areas=[
      {id:'entry',name:'植物園入口',x:0,z:26,w:48,d:12,color:0xd2c7a1},
      {id:'greenhouse',name:'中央温室',x:0,z:4,w:17,d:30,color:0xa1bc96,indoor:true},
      {id:'terrace',name:'段々花壇',x:-17,z:4,w:14,d:30,color:0xb8bd87},
      {id:'fountain',name:'噴水広場',x:17,z:10,w:14,d:20,color:0xc1d7cf},
      {id:'a',name:'A 栽培室',x:-15,z:-12,w:18,d:15,color:0xd3bd79,indoor:true},
      {id:'b',name:'B 管理棟',x:15,z:-12,w:18,d:15,color:0x85b8ae,indoor:true},
      {id:'back',name:'管理裏道',x:0,z:-25,w:48,d:14,color:0xb2c0a0}
    ];
    const box=(x,z,w,d,h,kind='wall',y=0,extra={})=>{const a=areas.find(a=>Math.abs(a.x-x)<=a.w/2&&Math.abs(a.z-z)<=a.d/2)||areas[0];boxes.push({id:boxes.length,x,z,w,d,h,kind,y,solid:true,thin:kind==='panel'||kind==='wood',area:a.id,color:a.color,...extra});};
    box(-24.5,0,1,65,5);box(24.5,0,1,65,5);box(0,-32.5,50,1,5);box(0,32.5,50,1,5);
    box(0,22,10,1,3,'glasswall');box(-16,20,10,1,2.8,'planter');box(18,20,8,1,2.8,'wall');
    // 温室のガラスも視線と弾を遮る。側面に複数の扉。
    for(const x of [-8,8])for(const [z,d] of [[14,10],[0,10],[-12,6]])box(x,z,.6,d,3.6,'glasswall');
    box(0,4,16,30,.22,'roof',4,{radar:false});
    for(const [x,z] of [[-4,12],[3,7],[-3,1],[4,-5]]){box(x,z,4,2,1.15,'planter');box(x,z,3.7,1.7,.2,'wood',1.15,{tier:'high'});}
    for(const z of [-9,9])box(0,z,.6,.6,3.9,'pillar');
    // 西の花壇は連続した20cmの段で1.2mまで登れる。上でも裏でも進める。
    box(-17,0,8,12,1.2,'platform');
    for(const sign of [-1,1]){
      const ramp={id:'terrace-'+sign,x:-17,z:sign*9,w:8,d:6,h:1.2,axis:'z',direction:-sign,y:0};ramps.push(ramp);
      for(let i=0;i<6;i++)box(-17,sign*(11.5-i),8,1,.2*(i+1),'step',0,{rampId:ramp.id});
    }
    box(-19,0,3,3,1.1,'planter',1.2,{tier:'high'});box(-14,3,1.5,2,1.1,'planter',1.2,{tier:'high'});
    // 噴水の縁は低い実箱。広場は開けるがベンチと管理小屋で射線を切れる。
    box(17,10,5,5,.65,'planter');box(22,3,2,3,1,'bench',0,{tier:'high'});box(11,14,2,2,2.4,'vending');
    box(12,0,4,2,2.5,'wall');box(21,-2,4,1,1.2,'planter',0,{tier:'high'});
    for(const sign of [-1,1]){
      const x=sign*15;
      box(x,-20,18,1,3.5);box(sign*22,-5,4,1,3.5,sign<0?'glasswall':'wall');box(sign*9,-5,2,1,3.5);
      box(x,-12,18,15,.2,'roof',4,{radar:false});
      box(sign*18,-13,3,2,1.3,sign<0?'planter':'counter',0,{tier:'high'});
      box(sign*21,-17,2,2,2.6,sign<0?'pillar':'vending');
      box(sign*10,-17,2,2,1.1,'wood',0,{tier:'high'});
    }
    // 裏扉のため背面壁を三分割。
    for(let i=boxes.length-1;i>=0;i--)if(boxes[i].z===-20&&boxes[i].w===18)boxes.splice(i,1);
    for(const sign of [-1,1]){box(sign*21,-20,6,1,3.5);box(sign*9,-20,6,1,3.5);}
    box(0,-17,5,3,2.8,'wall');
    const sites=[{id:'A',name:'A 栽培室',x:-15,z:-10,r:3.8,indoor:true,area:'a',color:0xd3bd79},{id:'B',name:'B 管理棟',x:15,z:-10,r:3.8,indoor:true,area:'b',color:0x85b8ae}];
    const spawns={attack:{x:0,z:28},defend:{x:0,z:-28}};
    const entrances=[[-11,-5,'A','花壇入口'],[-6,-9,'A','温室連絡扉'],[-15,-20,'A','栽培室裏扉'],[16,-5,'B','噴水側入口'],[6,-9,'B','作業通路'],[15,-20,'B','管理棟裏扉']].map((v,i)=>({id:'entry'+i,x:v[0],z:v[1],site:v[2],name:v[3],tag:'入口'}));
    const tactical=[[-22.5,-9,'A','見張り'],[-14,-14,'A','隠れ'],[-18,-17,'A','隠れ'],[-10,-10,'A','見張り'],[20,-9,'B','見張り'],[14,-14,'B','隠れ'],[18,-17,'B','隠れ'],[10,-10,'B','見張り'],[-4,-10,'mid','見張り'],[4,-12,'mid','隠れ'],[-17,14,'A','集合'],[-5,-3,'A','集合'],[18,4,'B','集合'],[4,0,'B','集合'],[-12,-10,'A','設置'],[14,-8,'B','設置'],[-14,0,'A','見張り'],[-22,6,'A','入口'],[22,16,'B','入口'],[0,18,'mid','入口']].map((v,i)=>({id:'t'+i,x:v[0],z:v[1],site:v[2],tag:v[3],y:i===16?1.2:0}));
    const decorations=[{kind:'fountain',x:17,z:10,r:2.3},{kind:'tree',x:-22,z:22,y:0,scale:1.1},{kind:'tree',x:22,z:-25,y:0,scale:1},{kind:'bush',x:-19,z:0,y:2.3,scale:1.2},{kind:'bush',x:-4,z:12,y:1.35,scale:.8},{kind:'sign',x:-22,z:-5,y:3,text:'栽培室 A'},{kind:'sign',x:22,z:-5,y:3,text:'管理棟 B'},{kind:'farhills'}];
    // x=-z, z=x: 攻めは西、守りは東。データだけ回転し、共通処理は向きを仮定しない。
    const turn=p=>{const x=p.x;p.x=-p.z;p.z=x;if(p.w!=null){const w=p.w;p.w=p.d;p.d=w;}if(p.axis)p.axis=p.axis==='x'?'z':'x',p.direction*=-1;};
    for(const p of [...boxes,...ramps,...areas,...sites,...Object.values(spawns),...entrances,...tactical,...decorations.filter(d=>d.x!=null)])turn(p);
    boxes.forEach((b,i)=>b.id=i);
    return {name:'白砂温室',bounds:{minX:-32,maxX:32,minZ:-24,maxZ:24},boxes,ramps,areas,decorations,entrances,tactical,sites,spawns};
  };
})(globalThis);
