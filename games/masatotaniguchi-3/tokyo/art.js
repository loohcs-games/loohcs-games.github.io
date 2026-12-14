// Hand-built pixel scenery, skyline and railway
const $=s=>document.querySelector(s)
const trainY=[.346,.627,.907],nodeX=[[.19,.505,.815],[.145,.46,.79],[.215,.526,.85]]
let W,H,prevFrame=0
function drawTown(){
 const box=$('#sky'),el=$('#town'),ctx=el.getContext('2d')
 W=el.width=$('#rail').width=Math.max(234,Math.floor(box.clientWidth/1.65))
 H=el.height=$('#rail').height=Math.max(186,Math.floor(box.clientHeight/1.65))
 let seed=297835
 const r=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
 const boxy=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
 const path=(c,ps)=>{ctx.fillStyle=c;ctx.beginPath();ps.forEach(([x,y])=>ctx.lineTo(x|0,y|0));ctx.closePath();ctx.fill()}
 const tone=current().m,summer=tone>=6&&tone<=8,fall=tone>=9&&tone<=11,winter=tone<=2||tone===12
 const sky=ctx.createLinearGradient(0,0,0,H*.29)
 ;[winter?['#6971ae','#ffaba2','#ffe59e']:fall?['#ad7daa','#ffae7c','#ffeab5']:summer?['#1d94ce','#81e1ea','#fff8c8']:['#4ba8de','#a7e2f3','#fff1cf']][0].forEach((c,i)=>sky.addColorStop(i*.49,c))
 boxy(0,0,W,H,sky)
 const sun=W*.78
 for(let y=-9;y<=9;y++){let dx=Math.sqrt(88-y*y)|0;boxy(sun-dx,H*.085+y,dx*2,1,'#fff6ce')}
 for(let i=0;i<W/18;i++){
  const x=r(W),y=r(H*.12)+3
  for(let j=0;j<5;j++)boxy(x+r(26)-8,y-r(3),r(22)+5,1+r(2),'#fffceb9c')
 }
 const fx=W*.32,fy=H*.068
 path('#7198bf',[[fx-H*.27,H*.236],[fx-6,fy],[fx+5,fy],[fx+H*.26,H*.235]])
 path('#aac9de',[[fx-4,fy],[fx+4,fy],[fx+H*.22,H*.22],[fx+H*.06,H*.18]])
 path('#fff8e8',[[fx-H*.1,fy+H*.06],[fx-6,fy],[fx+6,fy],[fx+H*.075,fy+H*.047],[fx+6,fy+5],[fx+8,fy+9],[fx,fy+4],[fx-10,fy+12],[fx-6,fy+6]])
 for(let j=0;j<2;j++)for(let x=-2;x<W;x+=3){
  let top=H*(.168+j*.036+.017*Math.sin(x/25+j)+.01*Math.cos(x/8))+r(2)
  boxy(x,top,3,H,j?'#648d9a':'#7fa6af')
 }
 const tower=Math.floor(W*.665),base=H*.248
 for(let i=0;i<H*.23;i++){
  let d=(i/(H*.23))**3*H*.043|0
  const c=Math.floor(i/5)%3?'#d75642':'#fff3ce'
  boxy(tower-d,base-H*.23+i,2,1,c);boxy(tower+d,base-H*.23+i,2,1,c)
  if(i%4===0)boxy(tower-d,base-H*.23+i,2*d+1,1,c)
 }
 boxy(tower-3,base-H*.12,8,3,'#b8493d');boxy(tower-5,base-H*.06,12,3,'#f8ebd0')
 function skyline(x,y,w,h,distant=false){
  const a=['#f1d8af','#89c1c1','#ffe7c2','#fff0ce','#d49c80','#94b4c5','#d7d9cf'],dark=['#b08169','#497e91','#bd9382','#acb4af','#9a6258','#587896','#8395a7']
  const t=r(a.length),side=Math.max(2,w*.21|0),left=distant?'#8cb2c6':a[t],right=distant?'#658ba9':dark[t]
  boxy(x,y-h,w,h,right);boxy(x,y-h,w-side,h,left);boxy(x-1,y-h,w+1,2,distant?'#c2d5d9':'#fff3d2')
  if(r(3)){boxy(x+2,y-h-3,w/3,3,right);boxy(x+3,y-h-3,2,2,left)}
  if(!r(4))boxy(x+w-3,y-h-8,1,8,right)
  for(let yy=y-h+4;yy<y-2;yy+=5){
   if(t===1||t===5)boxy(x+1,yy,w-side-2,3,'#537c94')
   for(let j=1;j<w-side-2;j+=4)boxy(x+j,yy,2,3,!r(6)?'#ffdd86':distant?'#6999b6':t===1||t===5?'#96d9dd':'#46657e')
  }
  if(!distant&&w>14){
   boxy(x,y-6,w-side,6,'#455267')
   boxy(x+3,y-5,4,5,'#c7dbdc')
   const tone=['#ef6b56','#f7bb53','#318f93','#2d618a'][r(4)]
   boxy(x-1,y-10,w-side+2,4,tone)
   for(let j=1;j<w-side-1;j+=3)boxy(x+j,y-9,2,2,'#ffefbd')
   if(!r(3)){
    boxy(x+w-3,y-h+3,4,13,tone);for(let j=0;j<3;j++)boxy(x+w-2,y-h+5+j*3,2,2,'#ffeaba')
   }
  }
 }
 for(let x=-2;x<W;){const w=5+r(9);skyline(x,H*.31,w,H*.055+r(H*.094),true);x+=w+r(3)}
 function tree(x,y){
  const blossom=!summer&&!fall&&!winter&&r(4)!==0
  const palette=blossom?['#b67386','#f2a4ae','#ffd3cd']:fall?['#934f47','#ed8650','#ffbd60']:winter?['#446d78','#5b908c','#d8e5dd']:['#27716c','#51a676','#a3cc75']
  boxy(x-1,y-8,2,9,'#88634e')
  for(let k=0;k<8;k++)boxy(x-5+r(7),y-9-r(5),5,7,palette[0])
  for(let k=0;k<8;k++)boxy(x-5+r(7),y-11-r(5),5,5,palette[1])
  for(let k=0;k<8;k++)boxy(x-5+r(8),y-12-r(5),3,2,palette[2])
 }
 for(let row=0;row<3;row++){
  const y=Math.floor(trainY[row]*H),top=row?Math.floor(trainY[row-1]*H)+5:H*.25|0
  if(row){
   boxy(0,top,W,y-top,'#8bbdac');boxy(0,top+1,W,8,'#627d8a')
   for(let x=0;x<W;x+=13)boxy(x,top+5,7,1,'#e2d5ad')
   for(let x=0;x<W;){const w=10+r(15);skyline(x,y-9,w,Math.max(10,(y-top-19)*.45+r((y-top-22)*.5)));x+=w+2}
  }
  for(let x=-3;x<W;){const w=11+r(16);skyline(x,y,w,row?11+r(Math.max(3,(y-top-24)*.62)):9+r(H*.06));x+=w+1+r(6)}
  for(let k=0;k<W/14;k++)tree(r(W),y+1)
  const color=['#d06439','#127873','#554f8f'][row]
  for(let x=5;x<W;x+=33){boxy(x,y-13,1,14,'#455369');boxy(x-2,y-13,6,1,'#455369')}
  boxy(0,y-12,W,1,'#31476766');boxy(0,y,W,6,'#304561');boxy(0,y+1,W,3,'#f1e7cd');boxy(0,y+2,W,2,color)
  for(let x=4;x<W;x+=25)boxy(x,y+4,5,5,'#536982')
 }
 boxy(0,H*.935,W,H,'#4f858d');boxy(0,H*.948,W,2,'#ffdaac')
 for(let j=0;j<110;j++)boxy(r(W),H*.96+r(H*.04),r(17),1,'#aed6c3')
 for(let x=0;x<W;x+=10)if(r(3))tree(x,H+8)
 for(const [a,b] of lines.filter(([a,b])=>b-a>=2)){
  const pos=i=>[nodeX[Math.floor(i/3)][i%3]*W,H*trainY[Math.floor(i/3)]-3]
  for(const [color,width] of [['#24394799',5],['#fdf3d3',3],['#5c7180',1]]){
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...pos(a));ctx.lineTo(...pos(b));ctx.stroke()
  }
 }
}
const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
function rail(time){
 if(!quiet)requestAnimationFrame(rail)
 if(!W||time-prevFrame<55&&!quiet||document.hidden||$('#sheet').open)return
 prevFrame=time
 const ctx=$('#rail').getContext('2d')
 ctx.clearRect(0,0,W,H)
 const pix=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x|0,y|0,w,h)}
 trainY.forEach((dy,j)=>{
  const y=dy*H-7,offset=(time*(.019+j*.006)+j*93)%(W+85)-84
  for(let i=0;i<3;i++){
   const x=(j===1?W-offset-80:offset)+i*26
   pix(x,y-1,25,8,'#344359');pix(x+1,y,23,6,'#fff4dc')
   for(let q=2;q<24;q+=4)pix(x+q,y+1,3,3,'#304e67')
   pix(x+1,y+4,23,2,['#e97d37','#2da998','#8a7acc'][j])
  }
 })
}
function face(id){
 const pix=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`
 const hair=['#392e38','#473d45','#222c42','#865342','#613932'][id%5],skin=['#ffc697','#ffdaaf','#e3a47e'][id%3]
 return `<svg class="face" viewBox="0 0 24 24" shape-rendering="crispEdges">${pix(0,0,24,24,['#f6cb80','#afd7c1','#bcd1ec','#fac2ae'][id%4])}${pix(5,5,14,id%2?15:9,hair)}${pix(7,3,10,3,hair)}${pix(4,8,16,4,hair)}${pix(5,11,14,3,skin)}${pix(7,8,10,9,skin)}${pix(9,16,6,2,skin)}${pix(7,7,3+id%5,3,hair)}${pix(14,7,3,2,hair)}${pix(8,11,2,2,hair)}${pix(14,11,2,2,hair)}${pix(11,15,2,1,'#a9554d')}${pix(6,19,12,5,'#24354b')}${pix(4,21,16,3,'#24354b')}${pix(10,18,4,6,'#fff')}${pix(11,20,2,4,'#b44744')}</svg>`
}
