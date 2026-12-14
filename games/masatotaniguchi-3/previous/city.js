// Rotated city blocks. Cache geometry at display scale. Camera positions are world coordinates.
const $=s=>document.querySelector(s),map=$('#map'),canvas=$('#city'),layer=$('#traffic')
let cam={x:0,y:0,z:1},cityNo=0,lens=0,geometry,cached='',frame=0
const tracks=[],cars=[],stops=[
 [[-335,-36],[-72,-118],[145,-319],[-210,103],[15,36],[250,93],[-326,314],[-72,268],[156,340],[386,416],[-520,-163],[-306,-346],[367,-253],[309,-57],[-554,253],[440,203]],
 [[-378,-122],[5,152],[212,-16],[203,251],[0,-39],[-165,52],[-254,-269],[165,-244],[-88,-200],[-138,329]],
 [[-323,-95],[-93,125],[220,-235],[-33,314],[0,-33],[204,70],[-396,106],[-181,-44],[370,-84],[174,248]]
]
function point(id){const r=areas[id].region;return stops[r][id-[0,16,26][r]]}
function project(u,v,h=0){return [(u-v)*77,(u+v)*43-h]}
function makeGeometry(){
 let seed=4421+cityNo*2027
 const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},int=n=>Math.floor(r()*n)
 const list=[],ops=[],dw=2150,dh=1620
 const ctx=document.createElement('canvas'),scale=1.6
 geometry=ctx;ctx.width=dw*scale;ctx.height=dh*scale
 const c=ctx.getContext('2d');c.scale(scale,scale);c.translate(dw/2,dh/2)
 const poly=(pts,color)=>{c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=color;c.fill()}
 const line=(a,b,color,width,dash=[])=>{c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineWidth=width;c.strokeStyle=color;c.setLineDash(dash);c.stroke();c.setLineDash([])}
 const dot=(x,y,r,color,s=1)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,r*s,0,0,Math.PI*2);c.fill()}
 const land=(u,v,a,b,h,col)=>poly([project(u,v,h),project(u+a,v,h),project(u+a,v+b,h),project(u,v+b,h)],col)
 const block=(u,v,a,b,h,roof,left,right,base=0)=>{
 const A=project(u+a,v,h+base),B=project(u+a,v+b,h+base),C=project(u,v+b,h+base)
 const below=p=>[p[0],p[1]+h+.3]
 poly([C,B,below(B),below(C)],left);poly([B,A,below(A),below(B)],right)
 land(u,v,a,b,h+base,roof)
 }
 const tree=(u,v,size=1)=>{
  const [x,y]=project(u,v),d=(3+r()*3)*size
  dot(x+2,y,d*1.4,'#32585438',.49);line([x,y],[x,y-5],'#725e4a',1.5)
  dot(x,y-d,d,'#41946a',1.18);dot(x-1,y-d*1.5,d*.91,['#69bb74','#84c96b','#5fb87d','#94cd69'][int(4)],1.15)
  dot(x-d*.4,y-d*2,d*.52,'#cef39366')
 }
 const palette=[
 ['#fffdf4','#eddcc8','#c1b3a7'],['#fff7e9','#f2c79e','#c99a7b'],['#fdfeff','#d5e1ee','#a7b8c9'],['#f0fbff','#9cc7dc','#6694b1'],['#fcfdff','#e3e4da','#b1bcc3'],['#fffbf9','#e3ada0','#b88276']]
 const house=(u,v,a,b,h,kind)=>{
  const [roof,left,right]=palette[kind],glass=kind===3
  const p=project(u+a,v),q=project(u+a,v+b),t=project(u,v+b)
  poly([p,[p[0]+h*.55,p[1]+h*.21],[q[0]+h*.55,q[1]+h*.21],q,t],'#26475f24')
  block(u,v,a,b,h,roof,left,right)
  for(let y=4;y<h-1;y+=glass?4.6:6.3){
   for(let side=0;side<2;side++){
    const w=(side?b:a)*77,step=glass?w:5.6
    for(let i=1.6;i<w-2;i+=step){
     let d=side?1:-1,x=glass?w-3:Math.min(w-i-1,3.15)
     line([q[0]+d*i,q[1]-y-i*.558],[q[0]+d*(i+x),q[1]-y-(i+x)*.558],glass?(side?'#437d9e':'#639dbd'):(side?'#667f94':'#7c99aa'),glass?2.4:2.1)
    }
   }
  }
  if(glass){for(let k=4;k<a*77;k+=6)line([q[0]-k,q[1]-k*.558],[q[0]-k,q[1]-k*.558-h],'#f5ffff85',.9)}
  land(u+.025,v+.025,a-.05,b-.05,h,'#acbacc55')
  if(h>21)block(u+.05,v+.06,a*.38,b*.33,3.6,roof,'#d3dce2','#a8b3bc',h)
  if(h<22&&r()<.27)land(u,v,a,b,h,['#7399b8','#db8376','#659fa3'][int(3)])
  if(r()<.24)line([q[0]-1,q[1]-4],[t[0]+1,t[1]-3],['#e46750','#4686de','#0a988a'][int(3)],3)
 }
 c.fillStyle='#c7ced1';c.fillRect(-dw/2,-dh/2,dw,dh)
 tracks.length=0;cars.length=0
 const river=cityNo===0?1:cityNo===1?-2:3,rail=cityNo===0?-2:1
 for(let i=-20;i<21;i++)for(let dir=0;dir<2;dir++){
  const a=project(dir?i:-25,dir?-25:i),b=project(dir?i:25,dir?25:i)
  line(a,b,'#b6c1c8',12);line(a,b,'#f5f3e8',.68,[4,5])
 }
 for(let u=-19;u<20;u++)for(let v=-19;v<20;v++){
  const [x,y]=project(u+.5,v+.5)
  if(Math.abs(x)>dw/2+94||Math.abs(y)>dh/2+130)continue
  list.push({u,v,x,y})
 }
 list.sort((a,b)=>a.y-b.y)
 for(const {u,v,x,y} of list){
  land(u+.076,v+.076,.848,.848,0,'#faf9ef')
  land(u+.101,v+.101,.798,.798,0,'#dbdfd8')
  if(v===river){
   land(u,v+.11,1,.78,0,'#a0bbbf');land(u,v+.15,1,.7,0,'#6dc4da')
   for(let k=0;k<14;k++){const [X,Y]=project(u+r(),v+.2+r()*.58);line([X,Y],[X+4+r()*6,Y],'#b2e5e9',1)}
  }
  if((u+v)%3===0)for(const [a,b] of [[.02,.14],[.14,.02],[.86,.01],[.01,.86]]){
   for(let j=-2;j<=2;j++){
    const [x1,y1]=project(u+a+(a===.01||a===.02?0:j*.019),v+b+(b===.01||b===.02?0:j*.019))
    const [x2,y2]=project(u+a+(a===.01||a===.02?-.12:j*.019),v+b+(b===.01||b===.02?-.12:j*.019))
    line([x1,y1],[x2,y2],'#ffffffed',1.1)
   }
  }
 }
 for(let i=-16;i<=16;i+=2){
  const a=project(i,river-.1),b=project(i,river+1.1)
  line(a,b,'#8fa1ad',18);line(a,b,'#f4f0e6',15);line(a,b,'#acb8bf',11);line(a,b,'#fffbed',1,[5,4])
 }
 for(const {u,v,x,y} of list){
  if(v===river)continue
  const park=(u===1&&v===0)||(u===-2&&v===-1)||r()<.14
  if(park){
   land(u+.096,v+.096,.808,.808,0,'#a6d88d')
   line(project(u+.15,v+.45),project(u+.84,v+.45),'#f9e9cf',4)
   line(project(u+.51,v+.12),project(u+.51,v+.88),'#f9e9cf',4)
   for(let i=0;i<18;i++)tree(u+.13+r()*.73,v+.12+r()*.74,1.3)
   if(u===1&&v===0&&cityNo===0){
    for(const d of [-1,1]){
     const a=[x+d*19,y+5],b=[x+d*5,y-43],t=[x,y-102]
     line(a,b,'#de6145',5);line(b,t,'#d75e4b',4);line(b,t,'#fff2d5',4,[9,11])
     line([x-d*19,y+5],b,'#d65347',1.8)
    }
    for(let i=9;i<85;i+=7){let w=i<43?18-i*.3:7-i*.065;line([x-w,y-i],[x+w,y-i],'#e36544',1.7)}
    c.fillStyle='#c34932';c.fillRect(x-12,y-41,24,9);c.fillStyle='#f6f4df';c.fillRect(x-13,y-40,26,4)
    line([x,y-101],[x,y-124],'#dc5a49',2)
   }
  }else{
   const city=Math.exp(-((x/560)**2+(y/415)**2))
   for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){
    let high=city>.44&&r()<city*.26
    let h=high?38+r()*54:7+r()*13+city*r()*19
    house(u+.16+i*.375,v+.156+j*.38,.25+r()*.095,.26+r()*.081,h,high?3:[0,1,2,4,5][int(5)])
   }
   for(let i=0;i<4;i++)tree(u+.15+i*.21,v+.884)
   for(let i=0;i<3;i++)tree(u+.89,v+.22+i*.23,.79)
  }
  if(u===rail){
   const a=project(u+.02,v,10),b=project(u+.02,v+1,10)
   line(a,b,'#526978',13);line(a,b,'#ecede9',10);line(a,b,'#627b83',7);line(a,b,'#e0edea',4,[1,3])
  }
 }
 for(let i=-8;i<=8;i++)if(i!==rail){
  for(let j=0;j<3;j++)cars.push([i,r(),r()>.5?1:-1,['#fcf8e5','#275696','#dd5541','#f7b54b'][int(4)]])
 }
 tracks.push(rail)
}
function renderMap(){
 const box=map.getBoundingClientRect(),w=box.width,h=box.height,d=Math.min(devicePixelRatio||1,2)
 const lo=Math.max(w/2000,h/1480,.58)
 cam.z=clamp(cam.z,lo,Math.max(1.94,lo))
 const z=cam.z
 cam.x=clamp(cam.x,-1070+w/2/z,1070-w/2/z);cam.y=clamp(cam.y,-804+h/2/z,804-h/2/z)
 if(cached!==cityNo){cached=cityNo;makeGeometry()}
 for(let el of [canvas,layer])if(el.width!==round(w*d)||el.height!==round(h*d)){el.width=round(w*d);el.height=round(h*d)}
 const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0)
 c.drawImage(geometry,w/2-(cam.x+1075)*z,h/2-(cam.y+810)*z,2150*z,1620*z)
 $('#points').style.transform='translate('+(w/2-cam.x*z)+'px,'+(h/2-cam.y*z)+'px)'
 for(let k of $('#points').children){k.style.left=k.dataset.x*z+'px';k.style.top=k.dataset.y*z+'px'}
}
function animate(ms){
 requestAnimationFrame(animate)
 if(ms-frame<45||document.hidden||$('#dialog').open||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 frame=ms;const c=layer.getContext('2d'),d=Math.min(devicePixelRatio||1,2),z=cam.z
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,layer.width,layer.height)
 c.setTransform(d*z,0,0,d*z,layer.width/2-cam.x*d*z,layer.height/2-cam.y*d*z)
 function car(u,v,w,color,h=0){let [x,y]=project(u,v,h);c.save();c.translate(x,y);c.rotate(-.51);c.fillStyle='#42556977';c.fillRect(-w/2,-2,w,6);c.fillStyle=color;c.fillRect(-w/2,-3,w,5);c.fillStyle='#557f93';c.fillRect(-w/2+1,-2,w-2,2.3);c.restore()}
 for(const [u,t,v,col] of cars)car(u+.032*v,((ms*.000023+t)%1-.5)*27*v,7,col)
 for(let j=0;j<4;j++)car(tracks[0],((ms*.000042)%1-.5)*24+j*.285,24,'#f7b64c',11)
}
let fingers=new Map(),lastTouch=null,travel=0
function scaleBy(r,x=0,y=0){
 let before=cam.z;cam.z=clamp(before*r,.58,1.94)
 cam.x+=x*(1/before-1/cam.z);cam.y+=y*(1/before-1/cam.z);renderMap()
}
function centerCity(){cam={x:0,y:0,z:map.clientWidth<650?.77:Math.min(1.28,map.clientWidth/1300)};renderMap()}
function focusPoint(id){cityNo=areas[id].region;const [x,y]=point(id);cam.x=x;cam.y=y+(map.clientWidth<780?115:-8);if(map.clientWidth>=780)cam.x+=180/cam.z;renderMap()}
map.onpointerdown=e=>{if(!fingers.size)travel=0;fingers.set(e.pointerId,[e.clientX,e.clientY])}
map.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return
 const [x,y]=fingers.get(e.pointerId),dx=x-e.clientX,dy=y-e.clientY
 travel+=Math.hypot(dx,dy);fingers.set(e.pointerId,[e.clientX,e.clientY])
 if(travel>6)map.setPointerCapture(e.pointerId)
 if(fingers.size>1){
  const [[a,b],[c,d]]=[...fingers.values()],dist=Math.hypot(a-c,b-d)
  if(lastTouch)scaleBy(dist/lastTouch);lastTouch=dist
 }else{cam.x+=dx/cam.z;cam.y+=dy/cam.z;renderMap()}
}
map.onpointerup=map.onpointercancel=e=>{fingers.delete(e.pointerId);lastTouch=null}
map.addEventListener('click',e=>{if(travel>8&&e.detail){e.stopPropagation();return}if(!e.target.closest('button'))hidePanel()},true)
map.onwheel=e=>{e.preventDefault();let b=map.getBoundingClientRect();scaleBy(Math.exp(-e.deltaY*.0013),e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)}

