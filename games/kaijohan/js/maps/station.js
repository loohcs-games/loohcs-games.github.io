/* 霧見駅 — ホームの長射線、車内の狭路、線路をまたぐ歩道。 */
(function(root){
  'use strict'; const K=root.KJ || require('../data.js'); K.mapLayouts=K.mapLayouts || {};
  K.mapLayouts.station=function(){
    const bounds={minX:-24,maxX:24,minZ:-32,maxZ:32},boxes=[],ramps=[];
    const areas=[
      {id:'forecourt',name:'駅前広場',x:0,z:26,w:48,d:12,color:0x8d96a5},
      {id:'ticket',name:'改札口',x:-16,z:15,w:16,d:10,color:0xa4a1a0,indoor:true},
      {id:'platform1',name:'一番ホーム',x:-16,z:1,w:16,d:18,color:0x9facae},
      {id:'train',name:'停車車両',x:0,z:0,w:7,d:45,color:0x759c9c,indoor:true},
      {id:'bridge',name:'連絡歩道橋',x:0,z:4,w:36,d:5,color:0x8eacb4},
      {id:'platform2',name:'二番ホーム',x:16,z:8,w:16,d:24,color:0x91a6af},
      {id:'a',name:'A 待合室',x:-16,z:-13,w:16,d:12,color:0xd4b477,indoor:true},
      {id:'b',name:'B 貨物ホーム',x:16,z:-13,w:16,d:14,color:0x7bb6bf},
      {id:'back',name:'駅員通路',x:0,z:-26,w:48,d:12,color:0x8a9da5}
    ];
    areas.unshift(areas.splice(areas.findIndex(a=>a.id==='bridge'),1)[0]);
    const box=(x,z,w,d,h,kind='wall',y=0,extra={})=>{const a=areas.find(a=>Math.abs(a.x-x)<=a.w/2&&Math.abs(a.z-z)<=a.d/2)||areas[0];boxes.push({id:boxes.length,x,z,w,d,h,kind,y,solid:true,thin:kind==='panel'||kind==='wood',area:a.id,color:a.color,...extra});};
    box(-24.5,0,1,65,6);box(24.5,0,1,65,6);box(0,-32.5,50,1,6);box(0,32.5,50,1,6);
    // 車両は外壁を分けて、前後と左右の扉を実際に通れるようにする。
    for(const z of [-14,16]){
      for(const x of [-3,3]){box(x,z-4,.6,6,3,'train');box(x,z+4,.6,6,3,'train');}
      box(0,z,6.6,14,.25,'roof',3.1,{radar:false});
      box(-1.8,z-3,.8,2,.85,'bench',0,{tier:'low'});box(1.8,z+3,.8,2,.85,'bench',0,{tier:'low'});
    }
    // 改札と駅舎。両出発地点の直接の射線を遮る。
    box(-15,20,11,1,3.6);box(13,19,12,1,3.2,'wall');box(0,24,10,1,3,'counter');
    box(-21,14,2,3,2.7,'vending');box(-11,12,3,1,1.1,'counter',0,{tier:'high'});
    box(-23,15,1,10,4);box(-16,15,14,10,.2,'roof',4,{radar:false});
    // 長射線に、小さな退避場所。ホームそのものは長く開ける。
    for(const x of [-21,21])for(const z of [-19,-1,13])box(x,z,.8,.8,3.4,'pillar');
    box(-19,4,3,1,1,'bench',0,{tier:'high'});box(20,8,3,1,1,'bench',0,{tier:'high'});box(10,-1,2,2,2.5,'vending');
    box(-10,-3,2,3,2.5,'vending');
    // 1.2m高の線路横断歩道。両端の勾配は20cm/1m。車内道は側面の扉から合流。
    box(0,4,20,4,1.2,'platform');
    for(const sign of [-1,1]){
      const ramp={id:'bridge-'+sign,x:sign*13,z:4,w:6,d:4,h:1.2,axis:'x',direction:-sign,y:0};ramps.push(ramp);
      for(let i=0;i<6;i++)box(sign*(15.5-i),4,1,4,(i+1)*.2,'step',0,{rampId:ramp.id});
    }
    // Aは待合室の三つの扉。Bは貨物側の三方向開口。
    for(const z of [-7,-21]){box(-22,z,4,1,3.5);box(-11,z,6,1,3.5);}
    box(-16,-14,16,14,.25,'roof',4,{radar:false});
    box(-18,-15,3,1.5,1.3,'counter',0,{tier:'high'});box(-22,-17,2,3,2.5,'vending');
    box(-9,-15,1,4,3.5);box(-12,-18,2,1,1,'bench',0,{tier:'high'});
    box(12,-15,3,3,2.4,'container');box(21,-16,3,2,1.1,'wood',0,{tier:'high'});box(20,-8,2,2,2.5,'container');
    box(8,-18,1,6,3);box(22,-22,4,1,3);box(11,-22,6,1,3);
    box(0,-25,8,1,3,'wall');
    const sites=[{id:'A',name:'A 待合室',x:-16,z:-11,r:3.7,indoor:true,area:'a',color:0xd4b477},{id:'B',name:'B 貨物ホーム',x:16,z:-11,r:3.7,indoor:false,area:'b',color:0x7bb6bf}];
    const spawns={attack:{x:0,z:28},defend:{x:0,z:-28}};
    const entrances=[[-17,-7,'A','待合室南扉'],[-8,-10,'A','車両側扉'],[-17,-21,'A','待合室裏扉'],[16,-6,'B','ホーム正面'],[8,-10,'B','線路連絡口'],[16,-22,'B','貨物裏口']].map((v,i)=>({id:'entry'+i,x:v[0],z:v[1],site:v[2],name:v[3],tag:'入口'}));
    const tactical=[[-20,-10,'A','見張り'],[-14,-15,'A','隠れ'],[-20,-19,'A','隠れ'],[-12,-11,'A','見張り'],[16,-16,'B','隠れ'],[22,-12,'B','隠れ'],[10,-11,'B','見張り'],[18,-20,'B','見張り'],[-6,-14,'mid','見張り'],[6,-14,'mid','隠れ'],[-18,0,'A','集合'],[-6,0,'A','集合'],[18,3,'B','集合'],[6,0,'B','集合'],[-16,-10,'A','設置'],[16,-10,'B','設置'],[-18,10,'A','入口'],[18,14,'B','入口']].map((v,i)=>({id:'t'+i,x:v[0],z:v[1],site:v[2],tag:v[3]}));
    const decorations=[{kind:'rail',x:0,z:0,w:8,d:61},{kind:'clock',x:-22,z:14,y:3.2},{kind:'sign',x:-22,z:-7,y:3,text:'待合室 A'},{kind:'sign',x:22,z:-6,y:3,text:'貨物 B'},{kind:'farcity'}];
    return {name:'霧見駅',bounds,boxes,ramps,areas,decorations,entrances,tactical,sites,spawns};
  };
})(globalThis);
