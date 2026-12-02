/* 積木演習棟 — 開けた箱庭、普通跳びの山、しゃがみ近道、二本の空中横断路。 */
(function(root){
  'use strict';const K=root.KJ || require('../data.js');K.mapLayouts=K.mapLayouts || {};
  K.mapLayouts.blocks=function(){
    const boxes=[],ramps=[],areas=[
      {id:'tower',zone:'center',name:'中央やぐら',x:0,z:0,w:8,d:8,color:0xd1b98b},
      {id:'ne',zone:'north',name:'北東の箱山',x:9,z:-10,w:8,d:9,color:0xc7b38d},
      {id:'nw',zone:'north',name:'北西の箱山',x:-9,z:-10,w:8,d:9,color:0xc7b38d},
      {id:'se',zone:'south',name:'南東の箱山',x:9,z:10,w:8,d:9,color:0xc7b38d},
      {id:'sw',zone:'south',name:'南西の箱山',x:-9,z:10,w:8,d:9,color:0xc7b38d},
      {id:'east',zone:'east',name:'東の棚・通路',x:15,z:0,w:14,d:44,color:0xc2ac82},
      {id:'west',zone:'west',name:'西の棚・通路',x:-15,z:0,w:14,d:44,color:0xc2ac82},
      {id:'north',zone:'north',name:'北の階段・通路',x:0,z:-12,w:16,d:20,color:0xc4bb9b},
      {id:'south',zone:'south',name:'南の階段・搬入口',x:0,z:12,w:16,d:20,color:0xc4bb9b},
      {id:'outer',zone:'center',name:'中央回遊路',x:0,z:0,w:44,d:44,color:0xb8b3a0}
    ];
    const box=(x,z,w,d,h,kind='wall',y=0,extra={})=>{
      const a=areas.find(a=>Math.abs(x-a.x)<=a.w/2&&Math.abs(z-a.z)<=a.d/2)||areas.at(-1);
      boxes.push({id:boxes.length,x,z,w,d,h,kind,y,solid:true,thin:false,area:a.id,color:a.color,...extra});
    };
    const crate=(x,z,w,d,h,y=0,tier=null)=>box(x,z,w,d,h,'crate',y,{tier});
    box(-22.5,0,1,46,7);box(22.5,0,1,46,7);box(0,-22.5,44,1,7);box(0,22.5,44,1,7);
    const points=[];
    for(const axis of ['x','z'])for(const sign of [-1,1]){
      const place=(radial,tangent)=>axis==='x'?{x:radial*sign,z:tangent}:{x:tangent,z:radial*sign};
      for(const t of [-15,-5,5,15]){
        const q=place(18,t),s=place(16,t);
        points.push({...q,yaw:axis==='x'?(t<0?Math.PI:0):(t<0?Math.PI/2:-Math.PI/2)});
        box(s.x,s.z,axis==='x'?.3:7,axis==='x'?7:.3,5.6);
      }
      for(const t of [-10,0,10]){const q=place(19.3,t);box(q.x,q.z,axis==='x'?5.4:.3,axis==='x'?.3:5.4,5.6);}
    }
    for(const x of [-17.7,17.7])for(const z of [-17.7,17.7])box(x,z,2.6,2.6,5.6);
    // 中央台へは南北どちらからも上がれる。踏面1m、高さ30cm。
    box(0,0,7.6,7,2.4,'platform');
    for(const sign of [-1,1]){
      const id='tower-'+sign;ramps.push({id,x:0,z:sign*7,w:3,d:8,h:2.4,y:0,axis:'z',direction:-sign});
      for(let i=0;i<8;i++)box(0,sign*(i===7?3.75:10.5-i),3,i===7?.5:1,.3*(i+1),'step',0,{rampId:id});
    }
    // 短い透過可能な腰板。足場・木箱・白い遮蔽壁をkindで分ける。
    for(const z of [-3.3,3.3])for(const x of [-2.3,2.3])box(x,z,1.2,.12,1,'panel',2.4,{thin:true});
    for(const sign of [-1,1]){
      // やぐらへの胸箱近道（床からは普通跳びで届かない）。
      crate(sign*4.8,0,2,3,1.25,0,'high');
      // 東西の棚。南北の階段で誰でも上がれる。
      box(sign*12,0,3,7,1.25,'platform');
      for(const dir of [-1,1]){
        const id='shelf-'+sign+'-'+dir;ramps.push({id,x:sign*12,z:dir*6,w:4,d:5,h:1.25,y:0,axis:'z',direction:-dir});
        for(let i=0;i<5;i++)box(sign*12,dir*(8-i),4,1,.25*(i+1),'step',0,{rampId:id});
      }
      // 北・南の上道: 箱山 → 中継箱 → やぐら。隙間2m、上は露出。
      for(const z of [-2,2]){
        box(sign*12,z,3,2,2.4,'container');
        box(sign*6.8,z,2.4,2,2.4,'crate');
      }
      // 四つの大きい山。0.9 → 1.8 → 2.4の遠回りと胸箱の近道。
      for(const dir of [-1,1]){
        crate(sign*9,dir*10,6,7,2.4);
        crate(sign*5,dir*11,3,6,.9,0,null);
        crate(sign*5,dir*11,3,6,.9,.9,'low');
        crate(sign*2.5,dir*13,2,3,.9,0,'low');
        crate(sign*12.5,dir*11,1,2,1.25,0,'high');
      }
      // 外周へ出ると、立つ・しゃがむ・登るを選べる低い島が見える。
      for(const t of [-15,-5,5,15]){
        const high=Math.abs(t)===5;
        crate(sign*19,t+1.5,2,2,high?1.25:.9,0,high?'high':'low');
        crate(t+1.5,sign*19,2,2,high?1.25:.9,0,high?'high':'low');
      }
      crate(sign*11.5,sign*19,2,2,.9,0,'low');
      // 射線だけを切る薄い高壁。長い内側の回廊は作らない。
      for(const z of [-9,9])box(sign*7.5,z,4,.3,5.6);
      for(const z of [-5,5])box(sign*9.1,z,.3,4,5.6);
      box(sign*12,0,.3,1,5.6,'pillar');
      box(0,sign*14.5,1,.3,5.6,'pillar');
    }
    // 長い斜線を切る衝立は島の間に分散。床の見通しを保つ高窓の板も使う。
    for(const x of [-4,4])for(const z of [-8,8])box(x,z,.3,5,5.6);
    for(const z of [-14,14])box(0,z,5,.3,5.6);
    for(const x of [-12,12])for(const z of [-7.8,7.8])box(x,z,5,.3,3.2,'wall',2.4);
    // 復活の出口は床を開けたまま。上道から外周の端まで抜ける射線だけをまぐさで止める。
    for(const axis of ['x','z'])for(const sign of [-1,1])for(const t of [-10,0,10]){
      box(axis==='x'?sign*16:t,axis==='z'?sign*16:t,axis==='x'?.3:3,axis==='z'?.3:3,3.6,'wall',2);
    }
    // 高窓の衝立: 足元1.8mの通行を残し、箱上から箱上への28m超の斜線を切る。
    for(const x of [-9.5,9.5])box(x,0,.3,3,5.6);
    box(0,0,1.2,1.2,5.6,'pillar');
    for(const x of [-14.3,14.3])box(x,0,.3,2,5.6,'pillar');
    for(const sx of [-1,1])for(const sz of [-1,1]){
      box(sx*3,sz*5,.3,2,3.6,'wall',2);
      box(sx*4,sz*9,4,.3,3.6,'wall',2);
      box(sx*5,sz*4,5,.3,3.6,'wall',2);
      box(sx*15,sz*15,2,.3,5.6);
      box(sx*14,sz*12,3,.3,5.6);
      box(sx*2,sz*4.5,.3,1,3.6,'wall',2);
    }
    for(const z of [-12.5,12.5])box(0,z,.3,1,3.6,'wall',2);
    const tactical=[];
    const add=(x,z,y,tag)=>tactical.push({id:'t'+tactical.length,x,z,y,tag,site:'dm'});
    for(const sign of [-1,1]){
      for(const z of [-8,8])add(sign*3,z,0,'集合');
      for(const z of [-12.5,12.5])add(sign*14,z,0,'見張り');
      for(const z of [-2,2])add(sign*12,z,2.4,'見張り');
      for(const z of [-1,1])add(sign*1.8,z,2.4,'見張り');
      for(const z of [-14,14])add(sign*12,z,0,'集合');
      for(const z of [-11,11])add(sign*9,z,2.4,'見張り');
      for(const z of [-2,2])add(sign*6.8,z,2.4,'見張り');
    }
    const navigation=[];
    for(const sx of [-1,1])for(const sz of [-1,1])for(const x of [9.3,10.3])navigation.push({x:sx*x,z:sz*8.4,y:2.4});
    for(const sign of [-1,1])for(const t of [-11,-9,-1,1,9,11])navigation.push({x:sign*17,z:t,y:0},{x:t,z:sign*17,y:0});
    for(const sx of [-1,1])for(const sz of [-1,1])for(const z of [2.5,3.6,4.5])navigation.push({x:sx*8.5,z:sz*z,y:0});
    for(const sign of [-1,1])for(let t=-13;t<=13;t+=2){navigation.push({x:sign*15,z:t,y:0},{x:t,z:sign*15,y:0});}
    for(const sx of [-1,1])for(const sz of [-1,1]){
      for(const x of [6,7.5])navigation.push({x:sx*x,z:sz*15,y:0});
      navigation.push({x:sx*17,z:sz*11,y:0},{x:sx*11,z:sz*17,y:0});
    }
    const spawns={attack:{x:-19,z:-5,yaw:Math.PI/2},defend:{x:19,z:5,yaw:-Math.PI/2},points};
    const decorations=[{kind:'sign',x:-21.8,z:-5,y:3,text:'積木演習棟'},{kind:'sign',x:0,z:21.8,y:3,text:'搬入口'},{kind:'sign',x:0,z:-21.8,y:3,text:'02 北の通路'}];
    return {name:'積木演習棟',id:'blocks',theme:'blocks',mode:'dm',bounds:{minX:-22,maxX:22,minZ:-22,maxZ:22},boxes,ramps,areas,decorations,navigation,entrances:[],tactical,sites:[],spawns};
  };
})(globalThis);
