let region=0,layer=0
const venues=[
 {u:1,v:0,name:'本社',sym:'campus',color:'#413d62',fn:'headquarters()',kind:'hq'},
 {u:0,v:-1,name:'銀行',sym:'bank',color:'#255b81',fn:'bank()',kind:'bank'},
 {u:-1,v:0,name:'取引所',sym:'graph',color:'#136555',fn:'market()',kind:'exchange'},
 {u:0,v:1,name:'競合',sym:'rival',color:'#953f2f',fn:'rivalHub()',kind:'rival'}
]
function landmark(u,v){
 if(region===0)return tower(u,v)
 if(region===1){
  for(let i=0;i<5;i++){
   let w=.29-i*.042,z=i*27
   box(u-w,v-w,w*2,w*2,z,21,'#f7efe0','#b2b7b5','#faefe1')
   for(let j=-w+.03;j<w-.02;j+=.062){
    face(u+j,v+w,.032,0,z+4,11,'#395369');face(u+w,v+j,0,.032,z+4,11,'#57727f')}
   let a=w+.065
   box(u-a,v-a,a*2,a*2,z+21,3,'#2c7871','#164e4b','#32706b')
   for(let s of [-1,1])poly([at(u-a,v+s*a,z+24),at(u+a,v+s*a,z+24),at(u,v+s*a*.5,z+44)],s<0?'#436759':'#368679')
   poly([at(u+a,v-a,z+24),at(u+a,v+a,z+24),at(u,v,z+48)],'#62a49a')
   for(let s of [-1,1])dot(...at(u+s*a,v+a,z+25),2.4,'#ebbd5a')
  }
 }else{
  let p=at(u,v,84)
  for(let k of [-1,1])poly([at(u+k*.2,v,0),p],null,'#5b6d82',7)
  for(let k=0;k<22;k++){
   let pt=n=>[p[0]+Math.cos(n*Math.PI/11)*69*scale,p[1]+Math.sin(n*Math.PI/11)*69*scale]
   poly([p,pt(k)],null,'#f4eece',1.5);poly([pt(k),pt(k+1)],null,'#c2624c',4)
   dot(...pt(k),5,k%2?'#e67949':'#faf6db')
  }dot(...p,9,'#974943')
 }
}
function letters(u,v,h,label,s=9,color='#fff'){
 let [x,y]=at(u,v,h)
 ctx.save();ctx.translate(x,y);ctx.transform(scale,-Y/X*scale,0,scale,0,0);ctx.fillStyle=color;ctx.font='700 '+s+'px Georgia';ctx.fillText(label,0,0);ctx.restore()
}
function landmarkBlock(i,j){
 const v=venues.find(a=>a.u===i&&a.v===j),a=areas.find(a=>a.region===region&&a.u===i&&a.v===j)
 if(v?.kind==='hq'&&!locationHQ(region))return false
 if(!v&&!a)return false
 const k=v?.kind,b=a&&networkSchool(a.id),color=v?v.color:b?ink[offices().color] :lotsOf(a.id).every(occupant)?'#94453b':'#a17340'
 rect(i-.41,j-.41,.82,.82,0,'#ece5d7')
 for(let u=-.4;u<.42;u+=.09){rect(i+u,j-.4,.005,.8,0,'#d6d2c6');rect(i-.4,j+u,.8,.005,0,'#d6d2c6')}
 // Foreground shadows tie the interactive buildings to their blocks
 poly([at(i-.29,j-.29),at(i+.29,j+.29),at(i-.41,j+.36),at(i-.46,j-.22)],'#34445035')
 if(k==='bank'||k==='exchange'){
  let beige=k==='bank',l=beige?'#a99c85':'#829394',r=beige?'#fff0d9':'#dbe0d5',roof='#fff6e9'
  for(let t=0;t<4;t++)box(i-.36+t*.01,j-.36+t*.01,.72-t*.02,.72-t*.02,t*2,2,roof,l,r)
  box(i-.27,j-.28,.51,.52,8,48,roof,'#5c6369','#738597')
  for(let t=-.28;t<.3;t+=.11){
   for(let [u,w] of [[i+.266,j+t],[i+t,j+.266]]){
    box(u,w,.056,.056,8,6,roof,l,r);box(u+.008,w+.008,.04,.04,14,34,roof,l,r);box(u,w,.056,.056,48,8,roof,l,r)
   }
  }
  box(i-.34,j-.34,.68,.68,56,12,roof,l,r)
  letters(i+.34,j+.2,58,beige?'BANK':'EXCHANGE',10,'#3f4c59')
  for(let d=0;d<8;d++)box(i-.33+d*.027,j-.33+d*.027,.66-d*.054,.66-d*.054,68+d*2,2,beige?'#758882':'#537784','#445762','#738987')
  if(!beige){box(i-.11,j-.11,.22,.22,84,28,'#dee5da','#9eaea9','#e4ebdf');dot(...at(i+.11,j+.01,97),10,'#344a52');dot(...at(i+.11,j+.01,97),8,'#fffae8');poly([at(i+.11,j+.01,103),at(i+.11,j+.01,97),at(i+.11,j-.02,94)],null,'#1d3948',1.3)}
 }else if(v){
  let height=k==='hq'?[75,117,166][offices().office]:84
  box(i-.33,j-.33,.66,.66,0,18,'#faf5e8','#637783','#a0b1b3')
  for(let f=0;f<height;f+=11){
   box(i-.258,j-.258,.516,.516,18+f,10,'#ccd7d8',k==='hq'?'#2b485c':'#885952',k==='hq'?'#638da3':'#ba8d75')
   box(i-.27,j-.27,.54,.54,28+f,1,'#d8e8e9','#768d91','#d1e1dd')
  }
  for(let u=-.25;u<.26;u+=.087){
   face(i+.259,j+u,0,.01,18,height+3,'#c3d3d6');face(i+u,j+.259,.01,0,18,height+3,'#839a9f')
  }
  box(i-.28,j-.28,.56,.56,height+20,13,'#edf1ee','#384b5d',color)
  letters(i+.28,j+.20,height+22,k==='hq'?(offices().office?'ACADEMY':'OFFICE'):'HOLDINGS',10)
  box(i-.14,j-.14,.21,.22,height+33,10,'#f0f0dc','#83949a','#c6cfd1')
  poly([at(i,j,height+42),at(i,j,height+65)],null,'#5f6a74',1.5)
  dot(...at(i,j,height+65),2,'#d63938')
 }else{
  const height=b?(b.big?84:61):44+8*(a.id%3)
  building(i-.32,j-.32,.53,.55,height,false)
  box(i-.334,j-.336,.56,.58,height,12,'#f1eee3','#415d63',color)
  letters(i+.226,j+.137,height+2,b?'ACADEMY':lotsOf(a.id).every(occupant)?'LEASED':'FOR LEASE',9)
  if(b){rect(i-.3,j-.3,.45,.46,height+12,'#78ad88');box(i-.262,j-.28,.18,.17,height+12,8,'#f8f5eb','#9eadb1','#dce2e2')}
  for(let t=0;t<5;t++)rect(i+.25+t*.027,j-.03,.018,.24,.5,'#fffdf8')
 }
 for(let t of [-.33,-.15,.05,.32]){tree(i+t,j+.39,1.45);tree(i+.39,j+t,1.34)}
 return true
}
// A cutaway of the premises, with desks, classroom furniture and a city-facing window
function room(el,type='office',style=0){
 const old=ctx,o=origin,s=scale;ctx=el.getContext('2d');scale=1.72;origin=[450,263];seed=731
 let color=type==='office'?'#294c58':['#416375','#41645b','#85513b'][style]
 let shade=ctx.createLinearGradient(0,0,0,415);shade.addColorStop(0,'#c4d7dc');shade.addColorStop(1,'#f2eee3');ctx.fillStyle=shade;ctx.fillRect(0,0,900,415)
 box(-.55,-.55,1.1,1.1,0,6,'#d4ad7e','#957854','#a78d70')
 for(let z=-.55;z<.54;z+=.055)rect(-.55,z,1.1,.051,6,pick(['#dfbd91','#e1c59f','#e6c9a5']))
 box(-.55,-.55,1.1,.024,6,60,'#fffdf9','#e5e0d7','#fff9e5')
 box(-.55,-.55,.024,1.1,6,60,'#fffdf9','#b8b8aa',color)
 for(let t=-.48;t<.44;t+=.166){
  face(t,-.526,.146,0,16,44,'#7fa3b8');face(t+.008,-.526,.126,0,23,35,'#cbe9ef')
  face(t+.01,-.526,.068,0,16,12+rand()*18,'#9fc2d0');face(t+.085,-.526,.053,0,16,12+rand()*8,'#aed0d7')
 }
 face(-.525,-.29,0,.56,23,33,'#f6f0d9');face(-.524,-.27,0,.52,25,29,'#243f42')
 letters(-.524,.19,35,type==='office'?'DIRECTORS':'ACADEMY',10)
 const desk=(x,y,w,d)=>{
  for(let a of [0,w-.012])for(let b of [0,d-.012])box(x+a,y+b,.012,.012,6,14,'#4f6570','#3c4d50','#587277')
  box(x,y,w,d,20,3,'#faf0d3','#aa805c','#cfab81')
  box(x+.022,y+.02,.062,.084,23,1,'#fff','#ddd','#ccc')
 }
 function chair(x,y){
  box(x,y,.082,.082,6,9,'#344550','#45596a','#5d6972');box(x+.07,y,.015,.082,15,10,'#596976','#354756',color)
 }
 if(type==='office'){
  rect(-.3,-.32,.72,.7,6,'#888f89')
  desk(-.15,-.28,.3,.56)
  for(let t of [-.23,-.04,.15]){chair(.2,t);chair(-.29,t);box(.02,t,.05,.073,23,2,'#f6fff8','#aaa','#ddd')}
 }else{
  for(let x of [-.28,0,.28])for(let y of [-.32,-.06,.2]){
   desk(x,y,.118,.18);chair(x+.134,y+.041)
   if(style===1)box(x,y,.125,.012,23,11,'#eee','#a29a88','#d2bc96')
  }
 }
 for(let [x,y] of [[.425,-.42],[-.417,.406],[.425,.405]]){
 box(x-.034,y-.034,.07,.07,6,12,'#deddd5','#808880','#fffcf2');tree(x,y,1.5,18)}
 ctx=old;origin=o;scale=s
}

