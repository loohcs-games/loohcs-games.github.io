// The square, its railway and the buildings share one isometric coordinate system.
const $=s=>document.querySelector(s),stage=$('#stage'),ground=$('#ground'),motion=$('#motion')
const TAU=Math.PI*2,blockW=145,blockH=75
let view={x:0,y:0,z:1},imageKey='',spots=[],townArt,skyline,drawFrame=0,party=0
const iso=(u,v,h=0)=>[(u-v)*blockW,(u+v)*blockH-h]
function randomSource(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
function brush(c){
 function polygon(p,col){c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=col;c.fill()}
 function line(p,q,col,width=1,dash=[]){c.beginPath();c.moveTo(...p);c.lineTo(...q);c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])}
 function dot(x,y,r,col,aspect=1){c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,r*aspect,0,0,TAU);c.fill()}
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function plane(u,v,w,d,h,col){polygon([iso(u,v,h),iso(u+w,v,h),iso(u+w,v+d,h),iso(u,v+d,h)],col)}
 function box(u,v,w,d,h,colors,z=0){
  const [top,left,right]=colors
  const a=iso(u,v+d,h+z),b=iso(u+w,v+d,h+z),q=iso(u+w,v,h+z)
  const lo=([x,y])=>[x,y+h+.23]
  polygon([a,b,lo(b),lo(a)],left);polygon([b,q,lo(q),lo(b)],right);plane(u,v,w,d,h+z,top)
 }
 function face(u,v,w,d,z,side,fn){
  const p=side?iso(u+w,v+d,z):iso(u,v+d,z)
  c.save();c.transform(1,(side?-1:1)*blockH/blockW,0,1,...p)
  fn(blockW*(side?d:w));c.restore()
 }
 function text(s,x,y,col,size,maxWidth,font='bold'){
  c.fillStyle=col;c.textAlign='center';c.textBaseline='middle'
  c.font=font+' '+size+'px "Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif'
  c.fillText(s,x,y,maxWidth)
 }
 function walker(x,y,j,t=0,s=1,student=false){
  c.save();c.translate(x,y);c.scale(s,s)
  const hair=['#553933','#253d48','#3b3243','#87513e'][j%4],suit=student?'#283f60':['#eb7151','#ffffff','#204c62','#e7a946','#32837d','#6387aa','#f7dfce'][j%7]
  dot(2,0,3.7,'#15364440',.45)
  line([0,-4],[-1.1-t,0],'#354154',1.35);line([0,-4],[1+t,-.3],'#2f4055',1.4)
  rect(-2.3,-8.8,4.6,5.5,suit);rect(1.3,-7.5,2,4,'#7d5849');if(student)rect(-1,-8,1.3,2,'#ffefe5')
  dot(-.3,-10,2.3,'#ffd0a4');dot(.2,-11,2.45,hair,.75);rect(1,-11,1.5,2.2,hair)
  c.restore()
 }
 return {polygon,line,dot,rect,plane,box,face,text,walker}
}
const white=['#fffcf2','#ede7da','#acb9bd'],steel=['#c0d5d6','#839aab','#50677d'],night=['#477484','#2e475e','#142d46']
const shopNames=['KISSA','レコード','日々書店','BREAD','MORI','本と花','珈琲','TOKI','シネマ','雑貨','FINE','ホテル','ラーメン','寿 司','音楽室']
const slate=['#d7e3df','#91a39f','#667e8d'],peach=['#ffeed3','#ecac7d','#c67b60']

const clusters=[
 [[-2,0],[-1,-1],[-1,-2],[-1,0],[0,0],[1,-1],[0,2],[0,1],[1,1],[2,1],[-2,1],[-2,-2],[0,-2],[0,-1],[-1,2],[1,0]],
 [[-2,0],[1,1],[1,-1],[2,1],[0,0],[0,1],[-1,-1],[0,-1],[-1,0],[1,2]],
 [[-1,0],[0,1],[0,-1],[1,1],[0,0],[1,0],[-2,0],[-1,1],[1,-1],[2,1]]
]
for(let r=3;r<regions.length;r++)clusters.push([[-1,0],[-1,-1],[0,-1],[1,1],[0,0],[1,0],[0,1],[1,-1]])
const centers=areas.map(({region,id})=>{
 const [a,b]=clusters[region][id-cityStart[region]],u=5*a,v=5*b
 const [x,y]=iso(u,v)
 return {id,region,x,y,u,v}
})
const cache=new Map(),mod5=n=>((n+2)%5+5)%5-2
const soft=matchMedia('(prefers-reduced-motion: reduce)')
let unit=1,midX,midY,sw=0,sh=0,pixel=1,focusLot=null,animated=0,seasonKey=-1,visibleBlocks=[],labelMap='',layer=0,freeCamera,planeState='',movingDraw=[],worldLayer
function village(i,j){
 const du=mod5(i),dv=mod5(j),center=centers.find(t=>t.region===cityNo&&t.u===i-du&&t.v===j-dv)
 return [du,dv,center?.id]
}
function landmark(i,j){
 const [u,v,id]=village(i,j)
 if(v===2)return {type:'water'}
 if(id==null)return {type:'filler'}
 const b=networkSchool(id),r=g.market[id]
 if(u===-1&&v===-1)return {type:'station',id}
 if(u===0&&v===0)return {type:'plaza',id}
 if(u===-1&&v===0||u===0&&v===-1){
  const big=u===0,lot=estate(id,big),enemy=occupant(lot)
  return {id,big,type:mine(lot)?'mine':enemy?'rival':b?'side':'lot',rid:enemy?.id,h:big?109:62}
 }
 if(u===-2&&v===0)return {type:'high',id,h:40}
 if(u===-2&&v===-1&&offices().office&&offices().hqSite===id)return {type:'hq',id,h:128}
 if(u===0&&v===-2)return {type:'tower',id}
 if(u===1&&v===1&&hub[areas[id].region]===id)return {type:'arena',id,h:51}
 if(u===1&&v===-1)return {type:'bank',id,h:55}
 const k=[[0,1],[1,0],[-2,-2],[-1,1],[1,1],[2,1],[1,-2]].findIndex(t=>u===t[0]&&v===t[1])
 const team=k>=0&&r.filter(o=>o.unit==null)[k]
 return team?{type:'rival',id,rid:team.id,h:49+k*6}:{type:'filler',id}
}
const tileKey=(p,i,j)=>[p.type,p.type==='filler'?((i*31+j*13+5000)%19):p.id,p.big,p.rid,p.type==='mine'?networkSchool(p.id).build:'',p.h].join('|')
function renderBlock(i,j,tile){
 const {type,id=visible,rid,big}=tile,a=areas[id],no=a.region,d=districts[id],m=fiscal().m
 const b=networkSchool(id),hi=d==='繁華'||d==='都心',harbor=d==='港町'
 const bloom=m===4,autumn=m===10||m===11,winter=m===1||m===2
 const street=cityTint[no],stone=['#ffefd2','#f4d2ab','#b09790']
 const S=sw<650?1.55:1.9
 let R=randomSource((i*87117+j*41047+no*19177+1695217)),pick=l=>l[Math.floor(R()*l.length)]
 const top=type==='tower'?246:['mine','lot','hq','filler'].includes(type)?195:145
 const sheet=document.createElement('canvas')
 sheet.width=Math.ceil(314*S);sheet.height=Math.ceil((top+80)*S)
 const c=sheet.getContext('2d')
 c.scale(S,S);c.translate(157,top);c.lineJoin='round'
 const {polygon,line,dot,rect,plane,box,face,text,walker}=brush(c)

 function shadow(u,v,w,d,h){
  const a=iso(u+w,v),p=iso(u+w,v+d),q=iso(u,v+d),tip=([x,y])=>[x+h*.63,y+h*.18]
  polygon([a,tip(a),tip(p),tip(q),q],'#183f6133')
 }
 function tree(u,v,s=1){
  const [x,y]=iso(u,v),r=(7+R()*4)*s
  const flower=bloom&&R()<.35
  const colors=flower?['#c56780','#f496aa','#ffc5ca','#fff0da']:autumn?pick([['#ae4d34','#db672f','#ff9e39','#ffd457'],['#927032','#e4ac28','#ffce32','#fff090']]):pick([['#216354','#348452','#78b555','#b1db64'],['#216456','#308767','#50a76b','#95cf65'],['#417340','#80a83b','#a7c849','#d6dd77']])
  dot(x+5,y,r*1.55,'#17394f41',.42)
  rect(x-1.5,y-11*s,3,11*s,'#916752')
  dot(x,y-1.7*r,r,colors[0],1.2)
  for(let j=0;j<5;j++){const ang=j*TAU/5;dot(x+Math.sin(ang)*r*.55,y-r*1.95+Math.cos(ang)*r*.68,r*.56,colors[j>2?2:1],1.06)}
  dot(x-r*.21,y-r*2.4,r*.71,colors[2],1.1)
  dot(x-r*.46,y-r*2.75,r*.4,colors[3],.74)
  if(winter)dot(x,y-2.98*r,r*.58,'#fff',.6)
 }
 function awning(u,v,w,d,h,col){
  for(let i=0;i<10;i++)box(u+i*w/10,v+d,w/10+.001,.048,3,i%2?white:[col,col,'#a88471'],h)
 }
 function sign(u,v,w,d,h,col,name,side=0,size=14){
  face(u,v,w,d,h,side,len=>{
   rect(0,0,len,size+5,'#364556');rect(0,0,len,size+3,col)
   rect(1,1,len-2,1,'#ffffff7a')
   text(name,len/2,size*.5+2,'#fffef5',size-1,len-6,'900')
  })
 }
 function building(u,v,w,d,h,colors,type=0,name='',col='',flag=false){
  shadow(u,v,w,d,h)
  box(u,v,w,d,h,colors)
  const H=type===1?12:type===2?14:16
  const rows=Math.max(1,Math.floor((h-13)/H)),pitch=(h-10)/rows
  for(const j of [0,1])face(u,v,w,d,h,j,L=>{
   const glass=j?['#315172','#496c91','#4f7da3']:['#70a9c5','#96cfe0','#75b2ca']
   if(type===1){
    rect(1,2,L-2,h-2,glass[1])
    polygon([[2,4],[L*.54,4],[L*.26,h-5],[2,h-5]],'#b2f3fe33')
    for(let x=3;x<L;x+=6)rect(x,2,1,h-2,'#d3e8e58a')
   }
   for(let k=0;k<rows;k++){
    let y=4+k*pitch
    if(type===1){
     rect(0,y,L,2,'#203b535e');rect(0,y+2,L,1.15,'#c0ece988')
     if(R()>.67)rect(3,y+4,L*.46,2,'#fff7cf99')
    }else{
     const count=Math.max(2,round(L/(type===2?9:13)))
     const dx=(L-6)/count
     for(let z=0;z<count;z++){
      const x=3+dx*z,ww=dx-(type===2?1:3)
      rect(x,y,ww,pitch*.6,pick(glass));rect(x,y,ww,1.5,'#21445a91')
      rect(x,y+pitch*.6,ww,.9,'#ffffffab')
      if(ww>6)rect(x+ww*.54,y+1,.85,pitch*.58,'#fff7d394')
      if(R()<.2)rect(x+.8,y+2,ww-1.6,pitch*.32,'#ffe3a9bc')
     }
     if(type===2){rect(0,y+pitch*.67,L,1.7,'#fff8e6');rect(0,y+pitch*.67+1.7,L,1,'#2c4b692e')}
    }
   }
   rect(2,h-11,L-4,11,j?'#264055':'#416078');for(let x=4;x<L-3;x+=6)rect(x,h-10,1,10,'#b1cfd0')
   rect(1,h-1,L-2,1,'#c2c5bd')
  })
  box(u-.007,v-.007,w+.014,d+.014,2.7,white,h)
  plane(u+.023,v+.023,w-.046,d-.046,h+2.75,winter?'#f8fbff':'#d9ded5')
  box(u+.044,v+.045,w*.42,d*.35,6,white,h+3)
  for(let j=0;j<2;j++){
   box(u+w*.6,v+.055+j*d*.26,w*.18,d*.18,4,steel,h+3)
   dot(...iso(u+w*.69,v+.055+j*d*.26+d*.09,h+7.2),w*8,'#607988',.5)
  }
  if(name){
   sign(u,v,w,d,flag?h-3:21,col,name,0,flag?15:10)
   if(flag){
    sign(u,v,w,d,h-3,col,name,1,14)
    const xx=iso(u+w,v+d,h)
    rect(xx[0]-4,xx[1]+20,9,Math.min(34,h-21),col)
    ;[...name].slice(0,4).forEach((ch,i)=>text(ch,xx[0]+.5,xx[1]+25+7*i,'white',7,8))
    plane(u+w*.26,v+d*.4,w*.59,d*.44,h+3,col)
    const [x,y]=iso(u+w*.55,v+d*.62,h+3)
    c.save();c.translate(x,y);c.transform(.94,.48,-.94,.48,0,0);text(name.slice(0,2),0,0,'white',16,40,'900');c.restore()
   }
   if(w>.23)awning(u,v,w,d,flag?15:11,col)
  }
 }
 function garden(u,v,count){
  plane(u+.14,v+.14,.72,.72,0,'#9ac76d')
  plane(u+.46,v+.14,.08,.72,.2,'#fee9be')
  plane(u+.14,v+.46,.72,.08,.2,'#fee9be')
  for(let k=0;k<count;k++)tree(u+.15+R()*.68,v+.15+R()*.68,.9+R()*.71)
 }
 function station(u,v){
  const x=u+.148,y=v+.28
  shadow(x,y,.71,.48,41)
  box(x,y,.71,.48,36,white)
  for(let j of [0,1]){
   face(x,y,.71,.48,33,j,L=>{
    rect(2,0,L-4,32,'#2b4d65')
    for(let i=4;i<L-2;i+=7)rect(i,1,1.5,31,'#b1ced1')
    rect(0,10,L,2,street);rect(0,13,L,2,'white')
    if(!j){rect(4,14,L-8,18,'#fffdf8');text(a.name+'駅',L/2,23,'#21465a',14,L-15)}
   })
  }
  box(x-.02,y-.03,.75,.54,4,steel,36)
  for(let k=0;k<5;k++)box(x+.02+.134*k,y+.03,.112,.4,3,['#97b6bc','#63849a','#46718d'],40)
  box(x+.15,y+.16,.45,.07,22,white,42)
  sign(x+.15,y+.16,.45,.07,63,street,'駅  '+a.name,0,16)
  for(let i=0;i<14;i++)walker(...iso(x+.04+.62*R(),v+.797+.08*R()),i,0,.82,i%3===1)
 }
 function shrine(u,v){
  garden(u,v,9)
  const x=u+.29,y=v+.3
  box(x,y,.38,.38,29,['#fcdfc8','#cc5230','#a23425'])
  for(let i=0;i<5;i++)box(x-.06+i*.032,y-.06+i*.032,.5-.064*i,.5-.064*i,4,night,28+i*4)
  for(let i of [-1,1])box(u+.51+i*.12,v+.72,.026,.026,31,peach)
  box(u+.32,v+.71,.4,.044,3,['#ff8b55','#d1492e','#9f3021'],24)
  box(u+.29,v+.7,.46,.06,4,['#61423c','#c34022','#7c1d20'],31)
 }
 function spire(u,v){
  garden(u,v,11)
  const [x,y]=iso(u+.5,v+.5)
  for(let s of [-1,1]){
   let p=[x+37*s,y+1],q=[x+9*s,y-92],t=[x,y-174]
   line(p,q,'#bf3e27',8);line(p,q,'#fb7743',4);line(q,t,'#e15538',7);line(q,t,'#fff6dd',7,[16,14])
   line([x-34*s,y+2],q,'#cb3a26',3)
  }
  for(let i=14;i<92;i+=10){
   let dx=37-.31*i
   line([x-dx,y-i],[x+dx,y-i],'#c43f28',3)
   for(let s of [-1,1])line([x-s*dx,y-i],[x+s*(dx-3),y-i-10],'#ef6237',1.6)
  }
  rect(x-21,y-100,42,16,'#e45c33');rect(x-21,y-97,42,7,'#fffcde')
  rect(x-18,y-95,36,3,'#627786');rect(x-10,y-159,20,10,'#f0663c')
  line([x,y-174],[x,y-218],'#f44e28',5);line([x,y-174],[x,y-218],'#fff9e4',5,[7,7])
  dot(x,y-219,3,'red')
 }
 function castle(u,v){
  garden(u,v,5)
  for(let j=0;j<5;j++){
   const x=u+.19+j*.046,y=v+.19+j*.046,size=.62-j*.092
   box(x,y,size,size,22,white,26*j)
   for(let k=0;k<2;k++)face(x,y,size,size,26*j+15,k,L=>{for(let t=5;t<L-5;t+=8)rect(t,0,4,8,'#204556')})
   for(let k=0;k<3;k++)box(x-.06+k*.027,y-.06+k*.027,size+.12-k*.054,size+.12-k*.054,3,['#5ea399','#24645a','#235354'],26*j+20+3*k)
  }
  for(let k of [-1,1])dot(...iso(u+.5+k*.12,v+.5-k*.12,137),6,'#efbe44')
 }
 function wheel(u,v){
  const [x,y]=iso(u+.5,v+.5)
  garden(u,v,8)
  for(let k of [-1,1])line([x+33*k,y],[x,y-88],'#eef4eb',7)
  c.save();c.translate(x,y-87);c.transform(.85,.22,0,1,0,0)
  for(let i=0;i<24;i++){
   const p=t=>[69*Math.cos(t/24*TAU),69*Math.sin(t/24*TAU)]
   line([0,0],p(i),'#faeadc',1.7);line(p(i),p(i+1),'#dc5741',4)
   dot(...p(i),5,['#e74347','#f7b226','#297f9b'][i%3],1.3)
  }
  dot(0,0,10,'#fff3df');c.restore()
 }

 function site(u,v,item){
  const lot=['east','west'].includes(item),big=item==='east'
  const l=lot?estate(id,big):null,ours=lot&&mine(l),r=lot?occupant(l):item
  const HQ=item==='hq',empty=lot&&!r&&!ours
  let col=ours||HQ?colour():empty?'#d66d38':corpColors[r.id],name=ours||HQ?brandName():empty?'テナント募集':brands[r.id]
  let h=tile.h
  const x=u+.19,y=v+.19,q=lot?.62:.59
  if(ours&&b.build){
   h=round(h*(b.big?4-b.build:3-b.build)/(b.big?3:2))+6
   box(x,y,q,q,h,steel)
   for(let n=0;n<h;n+=13)box(x-.012,y-.012,q+.024,q+.024,1.9,white,n)
   for(let t=0;t<6;t++)for(const j of [0,1]){
    const X=x+(j?q:t*q/5),Y=y+(!j?q:t*q/5)
    box(X,Y,.009,.009,h+8,['#f4b142','#f4b142','#b98232'])
   }
   const [tx,ty]=iso(x+.12,y+.06,h+50)
   for(let i=-1;i<=1;i+=2){line([tx+i*4,ty],[tx+i*4,ty+55],'#faac29',3);line([tx+i*4,ty],[tx+i*4,ty+55],'#fff2df',3,[9,10])}
   line([tx-26,ty+7],[tx+78,ty-19],'#bd4e21',7)
   line([tx-26,ty+7],[tx+78,ty-19],'#ffb82a',4,[7,2]);line([tx+61,ty-14],[tx+61,ty+38],'#3c4a4d',1.7)
   rect(tx+57,ty+30,9,7,'#faaa23')
   sign(x,y,q,q,h-6,colour(),'開校準備中')
  }else{
   const color=ours?[white,[white[0],'#f8e1c0','#c18a67'],['#f5eee7','#d5e4df','#81a99e']][b.fit||0]:HQ?steel:empty?(big?white:peach):white
   building(x,y,q,q,h,color,ours?(b.fit||0):HQ?1:big?1:2,name,col,true)
   if(ours||HQ){
    const p=iso(x+.32,y+.21,h+5)
    line(p,[p[0],p[1]-39],'#f3f8eb',3)
    polygon([[p[0],p[1]-39],[p[0]+32,p[1]-34],[p[0]+24,p[1]-25],[p[0]+31,p[1]-16],[p[0],p[1]-21]],col)
    text(HQ?'本社':firstChar(name),p[0]+12,p[1]-27,'#fff',12,23)
    for(let j=0;j<(HQ?3:Math.min(14,1+3*Math.floor(count(b)/15)));j++)walker(...iso(u+.22+R()*.54,v+.84+.045*R()),j,0,.95,true)
   }
  }
  tree(u+.17,v+.82,1.2);tree(u+.85,v+.2,1.1)
  const [X,Y]=iso(u+.5,v+.5)
 }

 function gable(u,v,w,d,H){
  const col=pick([['#168883','#296077'],['#f18e5f','#ba5347'],['#6983ad','#495c85']])
  building(u,v,w,d,H,white,0)
  let p=iso(u-.025,v-.02,H+2),q=iso(u-.025,v+d+.02,H+2),r=iso(u+w+.025,v+d+.02,H+2),s=iso(u+w+.025,v-.02,H+2),l=iso(u+w/2,v-.02,H+22),m=iso(u+w/2,v+d+.02,H+22)
  polygon([q,r,m],'#ffefd9');polygon([p,l,m,q],col[0]);polygon([l,m,r,s],col[1])
  for(let k=0;k<8;k++){
   const a=k/8
   line([p[0]*(1-a)+q[0]*a,p[1]*(1-a)+q[1]*a],[l[0]*(1-a)+m[0]*a,l[1]*(1-a)+m[1]*a],'#ffffff4a',1.3)
  }
  line(q,m,col[0],3);line(m,r,col[1],3);line(l,m,'#ffffffb0',1.5)
 }
 function plaza(){
  plane(.135,.135,.73,.73,3,'#f6ebcc')
  for(let k=0;k<6;k++)plane(.14,.16+.13*k,.72,.012,3,'#e5d6b9')
  for(let j=0;j<2;j++){
   const u=.18+.58*j,v=.2
   box(u,v,.08,.6,4,white,3);plane(u,v,.08,.6,7,'#7db54f')
   for(let z=0;z<4;z++)tree(u+.035,v+.056+z*.16,1.04+R()*.25)
  }
  c.save();c.translate(0,75);dot(4,3,33,'#5f6c7952',.52);dot(0,0,30,'#b8beb8',.52);dot(0,-5,29,'#fffaf0',.52);dot(0,-5,25,'#43c4cf',.52)
  for(let j=0;j<12;j++)dot(Math.sin(j)*11,-6-R()*17,1.9,'#cef8ff',1.7)
  c.restore();box(.468,.468,.064,.064,24,steel)
  c.save();c.translate(0,75);if(id===4){
   dot(0,-29,6,'#447d70',1.35);dot(-2,-38,5,'#36695d')
   polygon([[-7,-39],[-6,-46],[-2,-41],[1,-46],[3,-38]],'#36695d')
   rect(-5,-30,3,6,'#245850');rect(1,-30,3,6,'#245850');dot(-7,-36,2,'#263d43')
  }else dot(0,-25,6,'#ffc354')
  c.restore();for(let j=0;j<13;j++)walker(...iso(.24+.45*R(),.65+.21*R()),j,0,1.07,j%2===1)
 }
 const u=-.5,v=-.5
 c.save();c.translate(0,-75)
 if(type!=='water'){
  box(.105,.105,.79,.79,3,['#f8edda','#a6a7a3','#7f969c'])
  plane(.148,.148,.704,.704,3.1,'#e4d7bf')
 }
 if(type==='station')station(0,0)
 else if(type==='water'){
  plane(0,.035,1,.93,0,'#49becc')
  plane(0,.06,1,.12,0,'#249eb5')
  plane(0,.84,1,.09,0,'#7bdae1')
  for(let k=0;k<38;k++){let [x,y]=iso(.05+.9*R(),.08+R()*.84);line([x,y],[x+R()*15,y],k%3?'#d4f8f16a':'#067b9938',1.5)}
  for(const h of [.045,.94])box(0,h,1,.03,5,white)
 }else if(type==='plaza')plaza()
 else if(type==='high'){
  building(.19,.19,.62,.32,39,stone,2,localSchool(id),'#335c7b',true)
  plane(.2,.56,.6,.28,4,'#eeb77d')
  for(let z of [0,.5,1])plane(.25+.49*z,.59,.01,.18,5,'#fff')
  for(let z of [.59,.77])plane(.25,z,.5,.012,5,'#fff')
  for(let k=0;k<5;k++)tree(.19+k*.16,.84)
 }else if(type==='tower'){
  if(id===1){
    building(.18,.18,.61,.61,95,slate,1,'新 宿','#315067')
    building(.235,.245,.24,.25,195,steel,1)
    building(.525,.525,.24,.25,195,steel,1)
  }else if(harbor||id===17)wheel(0,0)
  else if(no===0&&hi)spire(0,0)
  else if(no===1)castle(0,0)
  else if(no===2&&hi)building(.3,.3,.35,.35,180,steel,1,'FUKUOKA','#215d78')
  else if(no>=3&&id===hub[no]){
   if(no===6||no===11)castle(0,0)
   else if(no===7||no===8)wheel(0,0)
   else{
    building(.13,.14,.37,.54,93,slate,2)
    building(.46,.32,.39,.48,155+no*3,steel,1,regions[no].title,street)
    box(.54,.41,.24,.27,14,white,155+no*3)
   }
  }else shrine(0,0)
 }else if(type==='arena'){
  building(.08,.12,.8,.73,31,white,0,clubMarks[no]+'  ARENA',street,true)
  box(.1,.14,.75,.69,7,steel,31)
  box(.16,.2,.64,.57,7,white,38)
  for(let j=0;j<5;j++)box(.22,.22+.1*j,.5,.045,3,steel,45)
  tree(.12,.89,1.04);tree(.91,.74,1.02)
 }else if(type==='bank'){
  building(.2,.2,.6,.57,55,white,0,'中央銀行','#205794',true)
  for(let n=0;n<5;n++)box(.2+.14*n,.765,.038,.041,35,white)
  tree(.84,.24,1.33);tree(.175,.83,1.16)
 }else if(type!=='filler')site(0,0,type==='hq'?'hq':rid!=null?{id:rid}:big?'east':'west')
 else{
  const typeN=(i*31+j*13+5000)%19
  if(typeN%6===0){if(typeN===6)shrine(0,0);else garden(0,0,15)}
  else{
   if(hi&&typeN%3===1){
    const h=83+typeN*4
    building(.19,.185,.59,.61,h,steel,1,pick(shopNames),'#344365')
    if(typeN%2)sign(.19,.185,.59,.61,h-4,'#21679b','AO  CITY',0,14)
   }else{
    for(let [i,j] of [[0,0],[1,0],[0,1],[1,1]]){
     const h=(hi?27:18)+R()*(hi?48:28),x=.158+.356*i,y=.158+.35*j
     if((!hi||typeN%4===2)&&R()<.6)gable(x,y,.27,.275,h)
     else building(x,y,.267+R()*.053,.266+R()*.05,h,pick([white,white,peach,slate,stone]),pick([0,1,2]),R()<.76?pick(shopNames):'',pick(['#ee6048','#157c68','#3c6489','#d33e51','#e79e27']))
    }
   }
   for(let j=0;j<4;j++)tree(.16+.18*j,.865,1.14)
   for(let j=0;j<3;j++)tree(.87,.22+.21*j,.96)
  }
 }
 if(type!=='water'){
  for(let k=0;k<3;k++)walker(...iso(.2+R()*.58,.884),Math.floor(R()*9),0,.85)
  const [x,y]=iso(.884,.884)
  rect(x,y-24,1.6,23,'#425768');rect(x-3,y-26,8,4,'#253e57');rect(x-1,y-25,2,2,R()<.6?'#ff6255':'#6adc91')
 }
 c.restore()
 return {sheet,top,S}
}
function sprite(t){
 const {i,j,p}=t,key=tileKey(p,i,j)
 if(cache.has(key)){const a=cache.get(key);cache.delete(key);cache.set(key,a);return a}
 if(cache.size>85){const k=cache.keys().next().value;cache.get(k).sheet.width=1;cache.delete(k)}
 const art=renderBlock(i,j,p);cache.set(key,art);return art
}
function blocksInView(){
 const x=(sw/2-midX)/unit,y=(sh/2-midY)/unit
 let X=sw/2/unit+158,Y=sh/2/unit+260
 const left=Math.floor((x-X)/145),right=Math.ceil((x+X)/145)
 const out=[]
 for(let t=Math.floor((y-Y)/75);t<=Math.ceil((y+Y)/75);t++)for(let k=left;k<=right;k++){
  if((k+t)%2!==0)continue
  const i=(t+k)/2,j=(t-k)/2,[xx,yy]=iso(i+.5,j+.5)
  if(Math.abs(xx-x)>X||yy<y-sh/2/unit-92||yy>y+Y)continue
  out.push({i,j,x:xx,y:yy,p:landmark(i,j)})
 }
 return out
}
function resetView(){
 const a=centers[visible]
 view={x:a.x,y:a.y-22,z:1};focusLot=null;freeCamera=null;animated++
}
function pixelScale(){
 return Math.max(.75,Math.min(sw<700?sw/477:sw/936,sh/(sw<700?600:596),1.62))
}
function layoutStreet(){
 sw=stage.clientWidth;sh=stage.clientHeight;if(!sw||!sh)return
 pixel=Math.min(2,window.devicePixelRatio||1)
 for(let el of [ground,motion])if(el.width!==round(sw*pixel)||el.height!==round(sh*pixel)){el.width=round(sw*pixel);el.height=round(sh*pixel)}
 const options=centers.filter(p=>p.region===cityNo)
 unit=Math.max(.65,pixelScale()*view.z,sw/2120,sh/1640)
 const range=(v,n)=>[Math.min(...options.map(t=>t[v]))-n,Math.max(...options.map(t=>t[v]))+n]
 view.x=clamp(view.x,...range('x',460));view.y=clamp(view.y,...range('y',500))
 midX=sw/2-unit*view.x;midY=sh/2-unit*view.y
 visibleBlocks=blocksInView()
 const c=ground.getContext('2d')
 c.setTransform(unit*pixel,0,0,unit*pixel,midX*pixel,midY*pixel)
 const {rect,line,plane,dot}=brush(c)
 rect(-6000,-5000,12000,10000,'#afbbb9')
 for(let k=-26;k<27;k++){
  for(const dir of [false,true]){
   const a=dir?iso(k,-35):iso(-35,k),b=dir?iso(k,35):iso(35,k)
   line(a,b,'#8495a2',24)
   line(a,b,'#f7f2dc',1.1,[9,9])
  }
 }
 for(const t of visibleBlocks){
   const {i,j}=t
   if(mod5(j)===2)continue
   if((i+j)%2===0||mod5(i)===0)for(let k=0;k<4;k++)for(let p=-3;p<4;p++){
    const m=.023*p,n=k%2?.165:-.165
    if(k<2)plane(i+m,j+n-.035,.014,.07,0,'#fffaf1')
    else plane(i+n-.035,j+m,.07,.014,0,'#fffaf1')
   }
 }
 movingDraw=[];spots=[]
 for(const t of visibleBlocks){
  const {x,y,p,i,j}=t,art=sprite(t)
  c.drawImage(art.sheet,x-157,y-art.top,art.sheet.width/art.S,art.sheet.height/art.S)
  if(p.type==='water'){
   const a=iso(i,j-.04),b=iso(i,j+1.06)
   line(a,b,'#ffeed2',29);line(a,b,'#899aaa',21);line(a,b,'#fff9e5',1,[7,8])
  }
  if(mod5(j)===-2){
   let a=iso(i,j+1,13),b=iso(i+1,j+1,13)
   line(a,b,'#39495f',17);line(a,b,'#e3e0d3',12);line(a,b,'#6e7a7e',9);line(a,b,'#b6b1a4',7,[2,3])
   line(iso(i+.06,j+1),iso(i+.06,j+1,14),'#506678',6)
  }
  if(p.h||p.type==='station')spots.push({...p,x,y,h:p.h||46,i,j})
  if(p.type!=='water')movingDraw.push({...t,art})
 }
 markers()
 drawMoving(performance.now(),true)
}


function drawMoving(ms,force=false){
 if(!force&&(document.hidden||soft.matches||!atlas.hidden||ms-drawFrame<60||dialog.open))return
 drawFrame=ms
 const c=motion.getContext('2d')
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,motion.width,motion.height)
 c.setTransform(unit*pixel,0,0,unit*pixel,midX*pixel,midY*pixel)
 const {rect,walker,box,face,dot,line}=brush(c)
 for(const {i,j,x,y,art} of movingDraw){
  const f=(ms*.000053+Math.abs(i*19+j*17)*.374)%1
  if((i+j)%3!==0){
   const side=i%2===0,s=i%3===0?f:1-f
   const [a,b]=side?iso(i+s,j+.093):iso(i+.09,j+s)
   walker(a,b,Math.abs(i*7+j*3),Math.sin(ms*.011)*.97,.94,j%2===0)
   walker(a+5,b-1,Math.abs(i*7+j*3)+1,Math.cos(ms*.011)*.88,.91,j%2===0)
  }
  const t=(ms*.00021*(j%2===0?1:-1)+Math.abs(j*3)*.23+3000000)%3
  if(((i%3)+3)%3===Math.floor(t)&&mod5(j)!==-1){
   const p=t%1,sign=(j%2==0),u=i+p,v=j+(sign?.04:-.04)
   const shade=['#376c9a','#fdba39','#faf4e7','#f37754','#fdfcf1'][Math.abs(i+j)%5]
   box(u-.046,v-.03,.101,.06,6,[shade,shade,'#62758a'])
   box(u-.034,v-.025,.06,.05,5,[shade,'#34526b','#213f62'],6)
   for(let z of [-.03,.03])dot(...iso(u+z,v+.03),2,'#243b55')
  }
  // Remove the parts of actors that pass behind this block.
  if(art.sheet.width&&y-art.top<view.y+sh/2/unit){
   c.globalCompositeOperation='destination-out'
   c.drawImage(art.sheet,x-157,y-art.top,art.sheet.width/art.S,art.sheet.height/art.S)
   c.globalCompositeOperation='source-over'
  }
  if(mod5(j)===-2){
   const u=(ms*.00039+75+j*.61)%7-1.2
   for(let n=0;n<5;n++){
    let shift=u-n*.41,step=Math.floor(shift),k=shift-step
    if(((i-step)%7+7)%7!==0)continue
    const a=i+k,d=j+.954
    box(a,d,.398,.094,14,white,19)
    face(a,d,.398,.094,32,false,L=>{
     rect(0,8,L,2.4,cityTint[cityNo])
     for(let x=2;x<L-4;x+=7)rect(x,1,5,5,'#295477')
     rect(10,1,5,11,'#8c9da5');rect(40,1,5,11,'#8c9da5')
    })
   }
  }
 }
 if((fiscal().m===4||fiscal().m===1)&&!soft.matches)for(let i=0;i<70;i++){
  const a=(((i*179.8+ms*.029)%sw)-midX)/unit,b=(((i*387+ms*.042)%sh)-midY)/unit
  dot(a+Math.sin(ms*.001+i)*15,b,2,i%2&&fiscal().m===4?'#ffb9d4':'#fffdf5c4',.62)
 }
 if(ms<party)for(let i=0;i<140;i++){
  const t=1-(party-ms)/1800,b=g.schools.find(b=>b.weeks===0&&!b.build),p=centers[b?.id??visible]
  rect(p.x+(b?.big?1:-1)*145+Math.sin(i*391)*205*t,p.y-60-340*(i%31)/31*t+490*t*t,4,6,['#ffce1b','#fe6a67','#32c39b','#fffdf1'][i%4])
 }
}
function frames(ms){drawMoving(ms);requestAnimationFrame(frames)}
function camera(x,y,z,dur=310){
 const start={...view},t=performance.now(),serial=++animated
 function move(now){
  if(serial!==animated)return
  const r=soft.matches?1:clamp((now-t)/dur,0,1),f=1-(1-r)**3
  view={x:start.x+f*(x-start.x),y:start.y+f*(y-start.y),z:start.z+f*(z-start.z)}
  layoutStreet()
  if(r<1)requestAnimationFrame(move)
 }
 requestAnimationFrame(move)
}
function watchBuilding(id,big){
 const a=centers[id],x=a.x+(big?145:-145),y=a.y-(big?60:32)
 if(!freeCamera)freeCamera={...view}
 focusLot={id,big}
 const mobile=sw<=810,z=mobile?Math.min(1.78,(sh-pane.offsetHeight-56)/(pixelScale()*(big?208:157))):1.77,s=z*pixelScale()
 const area=mobile?Math.max(110,(sh-pane.offsetHeight-70)/2+70):sh*.51
 camera(x+(mobile?0:224/s),y+(sh/2-area)/s,z)
}
function releaseCamera(){
 focusLot=null
 if(freeCamera){const {x,y,z}=freeCamera;freeCamera=null;camera(x,y,z)}
}
function zoom(f,x=sw/2,y=sh/2){
 if(focusLot)return
 animated++
 const z=clamp(view.z*f,.52,2.65)
 const old=unit,after=Math.max(.65,pixelScale()*z,sw/2120,sh/1640)
 view.x+=(x-sw/2)*(1/old-1/after);view.y+=(y-sh/2)*(1/old-1/after);view.z=z
 layoutStreet()
}
const fingers=new Map()
let moved=0,pendingDraw=false
stage.onpointerdown=e=>{
 if(!fingers.size)moved=0
 if(focusLot)return
 animated++;fingers.set(e.pointerId,[e.clientX,e.clientY])
}
stage.onpointermove=e=>{
 const p=fingers.get(e.pointerId);if(!p)return
 const dx=e.clientX-p[0],dy=e.clientY-p[1]
 moved+=Math.hypot(dx,dy)
 if(moved>6&&stage.hasPointerCapture(e.pointerId)===false&&e.buttons)stage.setPointerCapture(e.pointerId)
 if(moved<5)return
 if(fingers.size===1){view.x-=dx/unit;view.y-=dy/unit}
 else{
  const q=[...fingers.values()].find(t=>t!==p)
  view.z=clamp(view.z*Math.hypot(e.clientX-q[0],e.clientY-q[1])/Math.max(1,Math.hypot(p[0]-q[0],p[1]-q[1])),.52,2.65)
 }
 fingers.set(e.pointerId,[e.clientX,e.clientY])
 if(!pendingDraw){pendingDraw=true;requestAnimationFrame(()=>{layoutStreet();pendingDraw=false})}
}
function nearest(){
 if(!pane.hidden)return
 const list=centers.filter(x=>x.region===cityNo)
 const dist=a=>Math.hypot(a.x-view.x,a.y-view.y)
 const near=list.sort((a,b)=>dist(a)-dist(b))[0]
 if(near.id!==visible){visible=near.id;paint()}
}
stage.onpointerup=stage.onpointercancel=e=>{fingers.delete(e.pointerId);if(!fingers.size&&moved>6)nearest()}
stage.addEventListener('click',e=>{
 if(moved>6&&e.detail){e.stopPropagation();return}
 if(e.target.closest('button'))return
 if(!pane.hidden){hidePanel();return}
 const x=(e.clientX-midX)/unit,y=(e.clientY-midY)/unit
 const t=spots.slice().reverse().find(s=>Math.abs(x-s.x)/99+Math.max(0,Math.abs(y-s.y+s.h/2)-s.h/2)/49<1)
 if(t)pressSpot(t)
},true)
stage.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY);nearest()}

