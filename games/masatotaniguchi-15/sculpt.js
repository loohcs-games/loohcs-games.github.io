'use strict';
// Coordinates are metres, +Y is up, +Z is the front of a figure.
// Parts rotate about named pivots. The same meshes and motion curves are exported to glTF.
const Atelier=(()=>{
const TAU=Math.PI*2,S=Math.sin,C=Math.cos;
const gold=0xffc449,brass=0xc28026,dark=0x242126,ink=0x19181c,white=0xffedc3,leather=0x693723;
const tint=(c,k)=>(Math.min(255,(c>>16)*k)<<16)|(Math.min(255,((c>>8)&255)*k)<<8)|Math.min(255,(c&255)*k);
class Sculpt{
 constructor(){this.parts=[];this.part('root')}
 part(name,x=0,y=0,z=0){
   this.p={name,o:[x,y,z],v:[],f:[],c:[]};this.parts.push(this.p);this.table=new Map();return this;
 }
 point(a){
   const p=this.p,x=a[0]-p.o[0],y=a[1]-p.o[1],z=a[2]-p.o[2],key=[x,y,z].map(n=>Math.round(n*1e4)).join('/');
   if(this.table.has(key))return this.table.get(key);
   const id=p.v.length/3;p.v.push(x,y,z);this.table.set(key,id);return id;
 }
 tri(a,b,c,col){
   const x=this.point(a),y=this.point(b),z=this.point(c);if(x===y||x===z||y===z)return;
   this.p.f.push(x,y,z);this.p.c.push(col);
 }
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}
 // Stack of elliptic sections, [height, width radius, depth radius, centre x, centre z, color].
 rings(rows,color,n=8,cap=true){
   let prev;
   for(let i=0;i<rows.length;i++){
     const [y,w,d,x=0,z=0,c=color]=rows[i],ring=[];
     for(let j=0;j<n;j++){const a=(j+.5)*TAU/n;ring.push([x+S(a)*w,y,z+C(a)*d])}
     if(prev)for(let j=0;j<n;j++){const k=(j+1)%n;this.quad(prev[j],prev[k],ring[k],ring[j],c)}
     if(cap&&(i===0||i===rows.length-1))for(let j=1;j<n-1;j++)this.tri(ring[0],ring[i?j:j+1],ring[i?j+1:j],c);
     prev=ring;
   }
 }
 oval(x,y,z,rx,ry,rz,col,n=7,steps=4){
   const rows=[];
   for(let j=0;j<=steps;j++){const a=Math.PI*j/steps;rows.push([y-C(a)*ry,rx*S(a),rz*S(a),x,z])}
   this.rings(rows,col,n,false)
 }
 box(x,y,z,w,h,d,col,top=1,dx=0,dz=0){
   this.rings([[y-h/2,w*.707107,d*.707107,x,z],[y+h/2,w*top*.707107,d*top*.707107,x+dx,z+dz]],col,4);
 }
 rod(a,b,w,d,col,n=5,cap=true){
   let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],len=Math.hypot(x,y,z)||1;x/=len;y/=len;z/=len;
   const m=Math.hypot(x,z),u=m?[z/m,0,-x/m]:[1,0,0],v=[y*u[2],z*u[0]-x*u[2],-y*u[0]];
   let prev,first;
   for(let j=0;j<=n;j++){
      const co=C(j*TAU/n),si=S(j*TAU/n),h=u.map((a,k)=>a*co+v[k]*si);
      const pair=[a.map((a,k)=>a+w*h[k]),b.map((b,k)=>b+d*h[k])];
      if(prev){
       this.quad(prev[0],pair[0],pair[1],prev[1],col);
       if(cap&&j>=2&&j<n){this.tri(first[0],pair[0],prev[0],col);this.tri(first[1],prev[1],pair[1],col)}
      }else first=pair;
      prev=pair
   }
 }
 make(){
   return this.parts.filter(p=>p.f.length).map(p=>{
     p.v=new Float32Array(p.v);p.f=new Uint32Array(p.f);p.c=new Uint32Array(p.c);
     const normals=p.normals=new Float32Array(p.f.length);
     for(let j=0;j<p.f.length;j+=3){
       let a=p.f[j]*3,b=p.f[j+1]*3,c=p.f[j+2]*3,v=p.v;
       let u=v[b]-v[a],h=v[b+1]-v[a+1],k=v[b+2]-v[a+2],q=v[c]-v[a],r=v[c+1]-v[a+1],s=v[c+2]-v[a+2];
       const x=h*s-k*r,y=k*q-u*s,z=u*r-h*q,l=Math.sqrt(x*x+y*y+z*z)||1;normals[j]=x/l;normals[j+1]=y/l;normals[j+2]=z/l;
     }
     return p
   });
 }
}
const profiles=[
 ['akazonae','真田の赤備え',0xbf2d1b,0x621612,0x743518,0xef3322,'antler'],
 ['aoi','葵の大将',0x223756,0x172232,0x312321,0x22599a,'fern'],
 ['moon','奥州の騎将',0x1e3346,0x1b1d27,0xd6c0a2,0x103460,'moon'],
 ['wakagiri','若武者',0xe29134,0x852615,0x432820,0xbf2513,'wing'],
 ['oni','井伊の先鋒',0xac2b1d,0x601f1d,0x864025,0x0c5199,'horn'],
 ['kiri','桐の旗頭',0x913734,0x45202d,0xe2d9c3,0xac2519,'plume'],
 ['red','大坂方の足軽',0xa42c19,0x482320,0,0xcf3220],
 ['blue','東軍の足軽',0x1f5281,0x162c46,0,0x1566ad],
 ['banner-red','大坂方の旗手',0x962b19,0x422427,0,0xce3019],
 ['banner-blue','東軍の旗手',0x214979,0x182c43,0,0x174f95],
 ['osaka','大坂城天守']
];
const kind=id=>id===0?0:id===10?2:id===13?4:[8,9,11,12,14,15,20,21,22,23,24].includes(id)?1:[1,3,6,7,16,17].includes(id)?3:5;
function emblem(m,x,y,z,size,col,six=false,detail=true){
 const dot=(a,b,r)=>m.rod([a,b,z-.006],[a,b,z+.006],r,r,col,detail?7:4);
 if(six){for(const a of [-1,0,1])for(const b of [-1,1])dot(x+size*a*.665,y+b*size*.34,size*.29)}
 else{for(let k=0;k<3;k++){let a=TAU*k/3;dot(x+size*.46*S(a),y+size*.46*C(a),size*.416)}
 if(detail)dot(x,y,size*.22)}
}
function nobori(m,x,h,z,col,six,hi,base=.3,w=.56){
 m.rod([x,base,z],[x,h+.07,z],.024,.019,leather,4);
 m.rod([x-.05,h,z],[x+w+.05,h,z],.019,.019,gold,4);
 const b=h-w*2.52;
 for(let i=0;i<3;i++){
  const l=x+w*i/3,r=l+w/3,dl=z+S(i*1.7)*.057,dr=z+S((i+1)*1.7)*.057;
  m.quad([l,b,dl],[r,b-.024*i,dr],[r,h,dr],[l,h,dl],tint(col,1-.065*i));
 }
 if(hi){
  for(const a of [-1,1])emblem(m,x+w*.50,h-w*.66,z+a*.065,w*.381,white,six,false);
  m.box(x+w*.48,h-w*2.3,z,w*.9,.055,.15,white);
 }else m.box(x+w*.5,h-w*.65,z,w*.53,w*.29,.13,white)
}
function horse(m,coat,col,hi){
 const hiCoat=tint(coat,1.18),mane=tint(coat,.42),n=hi?10:6;
 m.part('back');
 m.rings([[.88,.21,.65,0,-.02],[1.08,.38,.99,0,.01],[1.37,.403,1.015,0,.01,hiCoat],[1.57,.27,.74,0,-.04],[1.61,.07,.48,0,-.02]],coat,n);
 if(hi){
  for(let j of [-1,1]){
   m.oval(j*.209,1.24,-.624,.228,.37,.37,coat,8,5);
   m.oval(j*.20,1.25,.64,.21,.31,.305,hiCoat,7,4);
   m.box(j*.398,1.271,-.16,.042,.52,.9,col,.86);
   m.box(j*.424,1.045,-.16,.019,.063,.9,gold);
   m.box(j*.426,1.15,-.155,.019,.053,.89,dark);
   m.rod([j*.32,1.5,-.86],[j*.425,1.265,-.544],.035,.033,brass);
   for(let r=0;r<5;r++)m.box(j*.427,1.012,-.52+r*.178,.046,.12,.05,gold,.58);
   m.rod([j*.4,1.41,.38],[j*.32,1.105,.83],.039,.039,dark);
   m.rod([j*.32,1.105,.83],[0,1.135,1.02],.039,.045,col);
  }
 }
 m.box(0,1.551,-.09,.79,.137,1.06,col,.83);
 m.box(0,1.636,-.08,.57,.176,.75,0x492922,.77);
 m.part('neck',0,1.42,.69);
 m.rings([[1.17,.265,.37,0,.659],[1.58,.306,.366,0,.812],[1.953,.212,.292,0,1.003],[2.257,.19,.24,0,1.119]],coat,n);
 m.rings([[1.70,.104,.13,0,1.62],[1.82,.155,.234,0,1.558],[2.012,.186,.295,0,1.386,coat],[2.24,.22,.262,0,1.24,hiCoat],[2.311,.131,.138,0,1.16]],mane,n);
 m.rod([0,1.615,.485],[0,2.258,.959],.115,.152,mane,6);
 for(const s of [-1,1]){
  m.rod([s*.126,2.233,1.105],[s*.175,2.53,1.088],.078,.005,coat,5);
  m.oval(.177*s,2.096,1.401,.038,.045,.045,ink,5,2);
  m.rod([s*.196,2.208,1.17],[s*.155,1.835,1.6],.03,.019,dark,4);
  if(hi){
   m.rod([s*.208,2.217,1.2],[s*.196,2.139,1.375],.019,.022,gold);
   m.oval(.198*s,2.158,1.325,.035,.045,.059,gold,5,3);
   m.rod([s*.13,1.847,1.661],[s*.28,1.96,.322],.014,.013,dark,4);
   m.rod([s*.23,1.87,.744],[s*.21,2.257,1.01],.043,.02,mane,5);
   m.oval(.091*s,1.82,1.734,.035,.027,.039,ink,5,2)
  }
 }
 if(hi){
  for(let i=0;i<7;i++)m.rod([0,2.31-i*.085,.99-i*.061],[0,2.18-i*.09,.565-i*.055],.097,.008,mane,5);
  m.rings([[1.823,.16,.234,0,1.541],[1.874,.163,.25,0,1.522]],dark,8);
  m.rod([0,2.31,1.248],[0,1.919,1.75],.052,.019,white,4);
 }
 m.part('tail',0,1.438,-.918);
 m.rings([[.52,.077,.066,.036,-1.483],[.785,.119,.094,0,-1.349],[1.212,.108,.115,0,-1.169],[1.534,.057,.08,0,-.79]],mane,hi?7:4);
 for(const a of [-1,1])for(const i of [-1,1]){
   const x=.229*i,z=.651*a,k=z-.115;
   m.part('thigh'+(a===1?'F':'B')+(i===1?'R':'L'),x,1.231,z);
   m.rod([x,1.25,z],[x,.716,k],a<0?.196:.133,.087,coat,n-1);
   m.part('shin'+(a===1?'F':'B')+(i===1?'R':'L'),x,.716,k);
   const l=a>0?.657:-.67;
   m.rod([x,.773,k],[x,.251,l],.095,.052,tint(coat,.79),n-1);
   m.rod([x,.31,l],[x,.109,l+.026],.06,.072,hi?white:mane,5);
   m.box(x,.075,l+.071,.147,.142,.242,ink,.73,0,-.052);
 }
}

function helm(m,y,type,col,hi){
 const n=hi?10:6;
 m.rings([[y-.084,.315,.305,0,-.058],[y+.129,.235,.207,0,-.047]],tint(col,.77),n);
 m.oval(0,y+.134,0,.236,.222,.246,col,n,hi?6:3);
 m.rings([[y+.064,.322,.337,0,.021],[y+.115,.221,.253]],dark,n);
 m.rod([0,y+.143,.275],[0,y+.143,.302],.097,.097,gold,n);
 if(hi){
  for(let i=0;i<3;i++)m.rings([[y-.091+i*.053,.321-.023*i,.304-.021*i,0,-.056],[y-.078+.053*i,.321-.023*i,.305-.021*i,0,-.056]],i?dark:gold,n,false);
  m.oval(0,y+.345,0,.067,.05,.067,brass);
  for(const i of [-1,1]){
    m.box(i*.233,y+.125,.151,.125,.12,.1,col,.86,.04*i,-.045);
    m.rod([i*.28,y+.15,.193],[i*.14,y+.174,.22],.016,.022,gold,4);
  }
 }
 for(const i of [-1,1]){
  const a=(x,h,z)=>[i*x,y+h,z],piece=(p,q,w,d,c=gold)=>m.rod(a(...p),a(...q),w,d,c,hi?6:4);
  if(type==='antler'){
    piece([.185,.186,.034],[.362,.388,0],.054,.042,brass);
    piece([.362,.388,0],[.431,.693,-.152],.045,.026);
    piece([.431,.693,-.152],[.374,.853,-.19],.028,0);
    piece([.366,.4,0],[.53,.583,.15],.03,.001);
    piece([.409,.566,-.08],[.593,.733,-.01],.032,.002);
    if(hi)piece([.394,.537,-.07],[.296,.72,.013],.025,.001);
  }else if(type==='moon'){
    piece([0,.188,.215],[.345,.284,.211],.078,.051);
    piece([.345,.284,.211],[.656,i===1?.615:.503,.152],.052,.001);
  }else if(type==='fern'||type==='plume'){
    const paint=type==='fern'?gold:white;
    piece([.04,.184,.229],[.376,.639,.15],.044,.006,paint);
    for(let j=0;j<(hi?9:4);j++){
     const t=j/(hi?9:4);
     piece([.04+.305*t,.185+.411*t,.222-.076*t],[.287+.185*t,.256+.413*t,.118],.032,.003,paint);
     if(hi)piece([.04+.305*t,.185+.411*t,.222-.076*t],[.075+.266*t,.464+.296*t,.112],.031,.001,paint)
    }
  }else{
    piece([.083,.176,.191],[.305,.326,.162],.073,.062);
    piece([.305,.326,.162],[type==='wing'?.648:.42,type==='wing'?.694:.853,.03],.071,.002);
  }
 }
}
function model(index,detail=2){
 const m=new Sculpt(),[,label,suit,shade,coat,banner,type]=profiles[index],hero=index<6,hi=detail===2,lo=detail===0,flag=index>7;
 if(index===10)return castle(m);
 const j=hero?.785:0,y=1.636+j,n=hi?9:lo?4:6;
 if(hero)horse(m,coat,suit,hi);
 m.part('body',0,.92+j,0);
 if(!hero){
   for(let i of [-1,1]){
     const x=i*.129;
     m.part('foot'+(i>0?'R':'L'),x,.84,.02);
     if(lo){m.box(x,.428,0,.177,.824,.18,dark,.86);continue}
     m.rod([x,.857,0],[x,.459,.049],.144,.093,shade,5);
     m.rod([x,.502,.05],[x,.112,-.04],.098,.067,dark,5);
     m.box(x,.078,.052,.149,.135,.288,ink,.81,0,-.055);
     if(hi){
       m.box(x,.33,.1,.123,.3,.069,suit,1.16,0,.036);
       for(let h of [.154,.425])m.box(x,h,.035,.145,.037,.206,brass);
     }
   }
   m.part('body',0,.92,0)
 }
 const width=hero?.324:.255;
 m.rings([[.831+j,width*.73,.162],[1.11+j,width*.92,.207],[1.361+j,width,.196],[1.464+j,.168,.138]],suit,n);
 m.rings([[.677+j,width*1.30,.29],[.998+j,width*.854,.183]],shade,n);
 if(!lo){
   m.rings([[.925+j,width,.206],[1.024+j,width*.93,.214]],dark,n,false);
   m.oval(0,j+1.536,.012,.119,.203,.13,0xaa6845,6,3);
   for(let i of [-1,1]){
    if(hero){
     m.rod([i*.13,j+.934,-.06],[i*.424,j+.724,.241],.15,.125,shade,n);
     m.rod([i*.424,j+.755,.227],[i*.469,j+.332,.137],.124,.088,dark,n);
     m.box(i*.464,j+.317,.211,.176,.174,.329,dark,.77,0,-.066);
     m.box(i*.457,j+.224,.24,.181,.055,.253,brass);
     m.rod([i*.274,j+1,-.011],[i*.486,j+.794,.035],.151,.155,suit,5);
     if(hi)for(let k=0;k<4;k++)m.box(i*.457,j+.428+k*.081,.237,.147,.059,.086,suit);
    }
    m.box(i*(width+.053),j+1.303,0,.17,.36,.388,suit,.91,-.063*i,.01);
    if(hi||hero){
     for(let k of [0,1,2,3]){
      m.box(i*(width+.088-k*.014),j+1.14+.086*k,-.003,.143,.029,.39,k?shade:gold);
     }
     m.rod([i*.213,j+1.35,.134],[i*.13,j+.982,.172],.021,.021,brass,4);
    }
   }
   m.rings([[y-.167,.126,.15,0,.032],[y-.083,.174,.183,0,.056],[y+.114,.182,.168,0,.053]],0xbf8059,n);
   m.rings([[y-.173,.142,.165,0,.045],[y+.012,.185,.185,0,.068]],dark,n);
   m.box(0,y+.051,.229,.292,.057,.05,ink);
   if(hi){
     m.rod([0,y+.024,.208],[0,y-.031,.295],.038,.011,brass,4);
     for(const i of [-1,1]){
      m.box(i*.068,y+.043,.254,.061,.016,.01,white);
      m.box(i*.07,y+.043,.258,.019,.021,.01,ink);
      m.rod([0,y-.107,.222],[i*.123,y-.101,.203],.013,.008,brass,4);
     }
     for(let k=0;k<6;k++){
      m.rings([[j+1.038+k*.059,width*.981,.21],[j+1.052+k*.059,width*.981,.211]],k%3===0?brass:shade,8,false);
     }
     m.box(0,j+.966,.216,.134,.094,.039,gold);
     for(let i of [-1,-.5,0,.5,1])m.box(i*.11,j+.804,.219,.091,.234,.041,suit,1,-i*.04,-.063);
   }
   if(hero){
    helm(m,y,type,suit,hi);
    m.box(0,1.131+j,-.218,.793,.724,.086,shade,.65,0,.066);
    m.box(0,.824+j,-.256,.775,.041,.046,gold,.98);
    emblem(m,0,1.166+j,-.27,.216,gold,index===0,hi);
    if(hi)emblem(m,0,1.234+j,.222,.119,gold,index===0,true);
   }
 }
 if(!hero){
   m.rings([[y+.009,.326,.326],[y+.046,.309,.309,0,0,suit],[y+.223,.015,.015]],dark,n);
   if(lo)m.box(0,y-.103,0,.281,.303,.29,0xa67150);
   if(hi)m.rings([[y+.017,.332,.332],[y+.04,.326,.326]],brass,n,false);
 }
 for(const i of [-1,1]){
  const right=i===1,x=(width+.038)*i,el=x*1.08,fy=j+(right?1.158:1.135),fz=hero?.522:.386;
  m.part(right?'right':'left',x,j+1.341,.02);
  if(!lo){
   m.rod([x,j+1.343,.035],[el,j+1.064,.14],.12,.078,shade,5);
   m.rod([el,j+1.064,.14],[x,fy,fz],.084,.06,dark,5);
   m.oval(x,fy,fz,.092,.083,.088,ink,5,3);
   if(hi)m.rod([x,fy-.012,fz-.092],[x,fy-.002,fz-.052],.081,.078,brass);
  }else m.rod([x,j+1.351,.015],[x,fy,fz],.1,.071,suit,4,false);
  if(right&&hero){
   m.rod([x,fy-.16,.44],[x,fy+.131,.611],.038,.041,dark,5);
   m.rod([x,fy+.102,.603],[x,fy+.129,.618],.086,.083,gold,7);
   m.rod([x,fy+.129,.618],[x,fy+.963,1.45],.049,.013,0xe1e8e7,4,false)
  }else if(right&&!flag){
   m.rod([x,.478,-.416],[x,2.093,1.513],.033,.022,0x5d3219,lo?3:4,false);
   m.rod([x,2.093,1.513],[x,2.321,1.79],.057,.003,0xc6d2d1,4,false)
  }
 }
 if(flag){m.part('standard',-.25,.83,-.307);nobori(m,-.29,3.036,-.318,banner,index===8,hi,.69,.571)}
 return m.make()
}
function roof(m,x,y,z,w,d,height,color){
 const e=(a,b,h)=>[x+a*w,h+y,z+b*d];
 for(let i of [-1,1]){
  for(let k of [-1,1]){
    const a=e(0,i,.04*height),b=e(k,i,.31*height),c=e(k*.57,0,height),q=e(0,0,height);
    m.quad(a,b,c,q,color);m.tri(b,c,e(k,0,.025*height),tint(color,.78));
    m.rod(a,b,.067,.076,0xa5a293,4);
    m.rod(e(i,0,.025*height),e(i,k,.31*height),.064,.067,0x91979a,4);
  }
 }
 m.rod(e(-.645,0,height),e(.645,0,height),.17,.17,dark,5)
}
function castle(m){
 m.box(0,2.1,0,19.5,4.2,16,0x696866,.795);
 for(let f=0;f<5;f++){
   const y=4.2+f*3.34,w=14-f*1.64,d=w*.84;
   m.box(0,y+1.379,0,w,2.78,d,f===4?0x23252a:0x353334);
   m.box(0,y+.54,0,w+.104,1.05,d+.104,0xe8dcc0);
   m.box(0,y+1.17,0,w+.17,.113,d+.16,gold);
   for(const i of [-1,1]){
     for(let j=-3;j<=3;j++){
       m.box(w*j*.135,y+1.94,d*.505*i,.436,1.12,.117,f===4?gold:0x14171d);
       m.box(w*.505*i,y+1.94,d*j*.135,.117,1.12,.436,f===4?gold:0x14171d);
     }
     for(const a of [-1,1])m.box(a*(w*.49),y+1.3,d*.49*i,.266,2.6,.26,0x98632b)
   }
   roof(m,0,y+2.39,0,.5*w+1.74,d*.5+1.45,2.66,0x2b494c);
   if(f<4)for(let i of [-1,1]){
     const z=d*.5*i;
     m.tri([-w*.235,y+2.82,z],[w*.235,y+2.82,z],[0,y+4.97,z],0xffefcd);
     for(let k of [-1,1])m.rod([0,y+4.96,z],[k*w*.255,y+2.782,z],.174,.208,brass);
   }
 }
 for(let i of [-1,1]){
  m.rod([i*3,22.57,0],[i*3.46,23.65,0],.354,.12,gold);m.rod([i*3.46,23.65,0],[i*3,24.39,0],.155,.042,gold)
 }
 return m.make()
}

// Pose: X,Y,Z rotation followed by the pivot's offset. Lower legs inherit the upper joint.
function pose(p,t,walk=0,strike=0,hero=false){
 const name=p.name,k=walk,run=S(t)*k,beat=Math.cos(2*t)*k;
 const right=name.endsWith('R')?1:-1,fore=name.includes('F')?1:-1;
 let x=0,y=0,z=0,dx=0,dy=hero?.043*beat:-.038*beat,dz=0;
 const swing=Math.sin(strike*Math.PI);
 if(name.startsWith('thigh')||name.startsWith('shin')){
    const a=t+(right===1?Math.PI:0)+(fore===1?0:2.22);
    x=.59*S(a)*k;dy=.043*beat;
    if(name.startsWith('shin')){
      const off=.115,len=.515;
      dz=off*(1-C(x))-len*S(x);dy+=len*(1-C(x))+off*S(x);
      x+=fore*k*Math.max(0,C(a))*.74;
    }
 }else if(name==='tail'){x=-.17-.21*k+.082*S(t);z=run*.16+.071*S(t*.38)}
 else if(name==='neck')x=.054*beat+.04*S(t*.49);
 else if(name.startsWith('foot')){x=.57*run*right;dy=.016+.04*Math.abs(run)}
 else if(name==='right'){
   x=hero?.107*k-.08*run:.21*run+.068;
   x+=swing*(strike<.29?-1.05:Math.min(.98,(strike-.4)*4.2));y=swing*(1.12-2.38*strike);
   z=-swing*.57
 }else if(name==='left')x=-.134*run-.11*swing;
 else if(name==='body'){z=.041*run;y=.21*swing*(.46-strike)}
 else if(name==='standard')z=.052*run+.022*S(t*.82);
 return [x,y,z,dx,dy,dz];
}
return {model,profiles,pose,Sculpt,tint,kind,roof,nobori};
})();
if(typeof module!=='undefined')module.exports=Atelier;
