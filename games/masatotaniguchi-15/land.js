'use strict';
const Scenery=(()=>{
const {Sculpt,tint,roof,nobori}=Atelier,{sin,cos,PI}=Math;
const models=[];
function model(i,d=2){return models[i*3+d]??=Atelier.model(i,d)}
function camp(side){
 const m=new Sculpt(),c=side?0x175593:0xc62919,w=0xf1d497;
 for(let i=-3;i<=3;i++){
   m.box(i*3.45,1.24,-5,3.46,2.77,.085,i%2?w:0xeee4c9);
   m.box(i*3.45,2.45,-5,3.46,.3,.123,c);
   m.box(i*3.45,1.32,-4.9,.8,.8,.1,c);
   m.box(i*3.45,1.32,-4.8,.46,.46,.1,w);
   m.rod([i*3.45-1.7,-.2,-5],[i*3.45-1.7,3,-5],.07,.07,0x57442c);
 }
 for(let s of [-1,1]){
   m.box(11.98*s,1.16,-1,.13,2.64,8,w);
   m.box(11.98*s,2.32,-1,.19,.27,8,c);
   for(let j of [-4,1.9])nobori(m,s*10,6.85,j,c,!side,true,0,1.16);
   nobori(m,s*4.4,5.28,2,c,!side,true,0,1);
   m.box(s*4,1.7,-3,.17,3.62,.17,0x563328);
 }
 roof(m,0,3.48,-2.6,6.7,3.24,1.91,0x443737);
 nobori(m,-.72,7.94,-1.15,c,!side,true,0,1.51);
 return m.make()
}
function pine(i){
 const m=new Sculpt(),h=4.9+(i%3)*1.5;
 m.rod([0,-.38,0],[0,h*.86,0],.33,.078,0x49302a,4);
 for(let j=0;j<3;j++){
  const y=h*(.25+j*.196),r=(.344-j*.057)*h,x=sin(i+j)*.24,z=cos(i+j)*.44;
  m.rings([[y,r,r*.88,x,z],[y+h*.376,.02,.02,x+.24,z-.08]],tint([0x283e33,0x3c543f,0x526943][j],.87+i*.075),6)
 }
 return m.make()
}
function village(i){
 const m=new Sculpt(),w=6+(i%3),d=4.5;
 m.box(0,1.36,0,w,3.6,d,i%2?0xd5b184:0xdfd0ac);
 m.box(0,.69,0,w+.11,1.77,d+.13,0x584333);
 for(let j of [-1,1]){
    for(let k=-2;k<=2;k++)m.box(w*k*.24,1.46,j*(d/2+.06),.13,3.3,.135,0x42342c);
    m.box(0,1.34,j*(d/2+.075),w*.41,2.75,.17,0x2e2620)
 }
 roof(m,0,2.82,0,w*.65,d*.72,2.44,i%2?0x55483c:0x344047);
 return m.make()
}
function shade(){
 const m=new Sculpt();
 for(let i=0;i<12;i++){
   const pt=j=>[.51*cos(j*PI/6)+.09,.038,.62*sin(j*PI/6)+.1];
   m.tri([0,.03,0],pt(i),pt(i+1),0x695132)
 }
 return m.make()
}
function height(stage,x,z){
 const k=.33*sin(.114*z+.025*x)+.28*cos(.162*x)*cos(.19*z)+.14*sin(.24*x+.25*z);
 if(stage===0){
   const d=Math.abs(z-War.creek(x));
   return Math.max(0,Math.min(1,(d-3)*.21))*(k+1.7*Math.exp(-.002*((x-16)**2+(z-12)**2)))-.24*Math.max(0,1-d*.16);
 }
 if(stage===1)return (Math.abs(z)<22?.14:.67)*k;
 return k+2.2*Math.exp(-.0029*((x+22)**2+(z+18)**2))+1.04*Math.exp(-.004*((x-22)**2+(z-25)**2));
}
const skyColors=[['#748d9e','#fac88e','#ffdeb3',0xf6dcc0],['#8a9eb4','#ffda9c','#f9e3be',0xffe7c8],['#689abb','#f5dbb2','#ffe5b3',0xffe3ba]];
class Scene{
 constructor(stage){
   this.stage=stage;this.parts=[];this.shade=shade();
   let seed=5142;
   const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   const add=(mesh,x,z,r,scale=1,a=0,y=this.y(x,z),lift=r*.36,range=230)=>this.parts.push({mesh,x,y,z,r,scale,a,lift,range});
   const edge=(x,z)=>[x,this.y(x,z),z];
   const ground=[0xb09b68,0x96964e,0xa8a259][stage],road=0xba925d;
   for(let x=-112;x<112;x+=16)for(let z=-112;z<112;z+=16){
    const m=new Sculpt(),brush=new Sculpt();
    for(let i=x;i<x+16;i+=2)for(let j=z;j<z+16;j+=2){
      const a=edge(i,j),b=edge(i,j+2),c=edge(i+2,j+2),d=edge(i+2,j);
      const X=i+1,Z=j+1,wet=War.mud(stage,X,Z);
      const rd=Math.abs(X-1.95*sin(Z*.17))<3.2||Math.abs(Z-X*.5+5*sin(.08*X))<2;
      const river=stage===0&&Math.abs(Z-War.creek(X))<3.65;
      const path=rd||Math.abs(Z)>41&&Math.abs(X)<12;
      let col=river?(War.ford(X)?0xbb9459:0x5c9b9e):wet?0x7b845f:path?road:ground;
      if(!river&&!path&&!wet&&Math.abs(X)>35)col=0x858c51;
      const n=rand(),k=tint(col,(.906+.067*n+.058*sin(X*.31+Z*.162)+.034*cos(Z*.6)));
      m.tri(a,b,c,k);m.tri(a,c,d,tint(k,.955+.09*rand()));
      if(Math.abs(i)>64||Math.abs(j)>64)continue;
      if(river){
         for(let l=0;l<2;l++){
          const xx=i+rand()*2,zz=j+rand()*2;
          brush.tri([xx-.44,this.y(xx-.44,zz)+.02,zz],[xx+.44,this.y(xx+.44,zz)+.02,zz],[xx,this.y(xx,zz)+.04,zz+.11],wet?0xb7dbcf:0x886340)
         }
      }else if(!path&&rand()<.76){
         for(let l=0;l<3;l++){
           const xx=i+rand()*1.76,zz=j+rand()*1.75,y=this.y(xx,zz)-.04;
           const u=tint(rand()<.5?0x8c8036:0xdbc065,.69+rand()*.36);
           for(let t=-1;t<=1;t++)brush.tri([xx-.085,y,zz],[xx+.11,y,zz+.08],[xx+.14+t*.22,y+.13+rand()*.31,zz+.13],u)
         }
      }else if(n<.58){
        brush.tri([i+.27,this.y(i+.27,j)+.03,j],[i+.82,this.y(i+.82,j)+.03,j],[i+.81,this.y(i+.81,j+.21)+.03,j+.21],tint(k,.7));
      }
    }
    add(m.make(),x+8,z+8,13,1,0,0,0);this.parts.at(-1).world=true;
    if(brush.p.f.length){add(brush.make(),x+8,z+8,13,1,0,0,0,41);this.parts.at(-1).world=true}
   }
   for(let i=0;i<57;i++){
     const t=i*2.4,r=117+rand()*32,x=r*sin(t),z=r*cos(t),h=10+rand()*23;
     const m=new Sculpt(),w=24+rand()*18;
     m.rings([[-7,w,w,0,0],[h*.63,w*.46,w*.38,3,-3],[h,.2,.2,-2,3]],tint(0x556779,.74+rand()*.45),6,false);
     add(m.make(),x,z,48,1,t,-3)
   }
   const trees=Array.from({length:5},(_,i)=>pine(i)),homes=[0,1,2].map(village);
   for(let i=0;i<370;i++){
     const t=i*.371,r=(62+rand()*36)/(Math.max(Math.abs(sin(t)),Math.abs(cos(t))));
     const x=sin(t)*r,z=cos(t)*r;
     if(Math.abs(x)<18&&Math.abs(z)<84)continue;
     add(trees[i%5],x,z,9,.6+rand()*.96,t)
   }
   for(let i=-5;i<=5;i++)for(let a of [-1,1]){
      const z=i*10, x=(57+rand()*5)*a;
      if(rand()<.44&&stage!==1)add(trees[(i+6)%5],x,z,9,1.32);
      else add(homes[(i+6)%3],x,z,9,1,1.57*a+rand()*.37)
   }
   for(let k of [-1,1]){
    add(camp(k===1?1:0),0,k*47,16,1,k===1?PI:0);
    for(let i=-3;i<=3;i++)if(i){
      add(homes[Math.abs(i)%3],i*9,k*66,9,1.2,.13*i);
      const m=new Sculpt();
      nobori(m,0,5.77,0,k===1?0x155096:0xc62a18,k===-1,true,-.23,.95);
      add(m.make(),i*13.3,k*55,7,1,.2)
    }
   }
   if(stage===2){
     add(model(10),-2,-79,39,1.34,.09,0);
     const wall=new Sculpt();
     wall.box(0,1.98,0,81,6.4,13.5,0x575451,.89);
     wall.box(0,5.96,0,70,1.88,2.5,0xd7cab2);
     wall.box(0,7,0,71,.5,3.43,0x304449);
     for(const i of [-28,28]){
       wall.box(i,8,0,9.1,5.5,7,0xefe2c6);
       roof(wall,i,10.4,0,5.6,4.7,3,0x24383c)
     }
     add(wall.make(),0,-73,43);
   }else if(stage===0){
     const gate=new Sculpt();
     for(const i of [-1,1])gate.box(i*4,4.3,0,.8,9.5,.8,0xb03923,.84);
     gate.box(0,8.7,0,13,.57,1.17,0x41332c);gate.box(0,7,0,11,.56,.56,0xbd4023);
     add(gate.make(),17,58,12,1.54);
   }else{
     for(const i of [-1,1])add(homes[0],i*24,57,14,1.81);
   }
 }
 y(x,z){return height(this.stage,x,z)}
 paint(r){
   for(const b of this.parts){
     if((r.x-b.x)**2+(r.zc-b.z)**2>b.range**2||!r.visible(b.x,b.y+b.lift,b.z,b.r))continue;
     if(b.world)r.mesh(b.mesh,0,0,0);
     else if(b.r!==16||(r.x-b.x)**2+(r.zc-b.z)**2>61||r.y>9)r.mesh(b.mesh,b.x,b.y,b.z,b.a,b.scale)
   }
 }
 actor(r,a,main,sky,quality=1){
   if(a.fall>=1.54)return;
   const x=a.x,z=a.z,y=this.y(x,z);
   if(!r.visible(x,y+1.6,z,2.45))return;
   const d=(x-r.x)*r.b+(z-r.zc)*r.a,range=Math.hypot(x-r.x,z-r.zc,y-r.y);
   if(!sky&&!main&&(d<1.25||d<8&&Math.abs((x-r.x)*r.a-(z-r.zc)*r.b)<1.2+d*.055))return;
   let detail=main?2:a.ride?1:range<6.6*quality?2:range<16*quality?1:0;
   const idx=a.ride?Atelier.kind(a.id):6+a.side+(a.flag?2:0);
   r.mesh(this.shade,x,y,z,a.yaw,a.ride?1.9:.95,null,this.stage===1?.78:.89);
   r.mesh(model(idx,detail),x,y,z,a.yaw,a.ride?1.113:1,a,a.shield>0?1.16:1);
 }
 ground(r,x,y){
   const v=r.ray(x,y);
   if(v[1]>-.025)return null;
   let t=-r.y/v[1];
   for(let i=0;i<4;i++)t=(this.y(r.x+v[0]*t,r.zc+v[2]*t)-r.y)/v[1];
   return {x:War.clamp(r.x+v[0]*t,-50,50),z:War.clamp(r.zc+v[2]*t,-52,52)}
 }
}
return {Scene,skyColors,model,height};
})();
