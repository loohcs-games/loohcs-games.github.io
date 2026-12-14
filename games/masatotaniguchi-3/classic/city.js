// Orthographic city in block coordinates
const city=document.querySelector('#city'),life=document.querySelector('#life'),scene=document.querySelector('#scene')
let ctx=city.getContext('2d'),seed=8, rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)]
let X=148,Y=76,origin=[0,0],scale=1
function at(u,v,h=0){return [origin[0]+X*(u-v)*scale,origin[1]+(Y*(u+v)-h)*scale]}
function poly(pts,c,line,width=1){
 ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(c){ctx.closePath();ctx.fillStyle=c;ctx.fill()}if(line){ctx.lineWidth=width*scale;ctx.strokeStyle=line;ctx.stroke()}}
function rect(u,v,w,d,h,c){poly([at(u,v,h),at(u+w,v,h),at(u+w,v+d,h),at(u,v+d,h)],c)}
function face(u,v,w,d,z,h,c){poly([at(u,v,z),at(u+w,v+d,z),at(u+w,v+d,z+h),at(u,v,z+h)],c)}
function box(u,v,w,d,z,h,roof,left,right){
 face(u,v+d,w,0,z,h,left);face(u+w,v,0,d,z,h,right);rect(u,v,w,d,z+h,roof)}
function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r*scale,0,Math.PI*2);ctx.fill()}
function tree(u,v,k=1,z=0){
 let [x,y]=at(u,v,z),r=k*(5+rand()*4),pal=pick([['#44876d','#68ac72','#9bcb70'],['#377e72','#5da575','#8cc87d'],['#5d9566','#91bf65','#b9d875'],['#45876e','#62a96d','#91c865']])
 dot(x-r*.6*scale,y,r*.9,'#38685e44');face(u,v,.011,0,z,r*1.7,'#765c49');y-=r*1.55*scale
 dot(x,y,r,pal[0]);dot(x+r*.18*scale,y-r*.2*scale,r*.87,pal[1]);dot(x+r*.34*scale,y-r*.5*scale,r*.53,pal[2])}
const paints=[['#fff9e7','#c2c1b7','#f0e6d3'],['#e9f0ef','#99b2bf','#d8dedf'],['#fffdf3','#acbbc2','#f5f3e9'],['#efd9c2','#c48e78','#ebbaa1'],['#c8dae0','#7999ad','#a6c4cf'],['#fff2dd','#c1ae96','#e9d2ac']]
function building(u,v,w,d,h,hero=false){
 let [top,l,r]=hero?paints[2]:pick(paints), glass=hero||rand()<.32, balcony=!glass&&rand()<.38,base=hero?14:10
 poly([at(u,v),at(u+w,v),at(u+w-.004*h,v+d+.001*h),at(u-.004*h,v+d+.001*h),at(u-.004*h,v+.001*h)],'#314e6e32')
 box(u,v,w,d,0,h,top,l,r)
 let floor=hero?17:11,n=Math.max(1,Math.floor((h-base)/floor)), tint=pick([['#47647d','#7196ac'],['#527786','#88b5bc'],['#56718c','#85a9c7']])
 for(let j=0;j<n;j++){
 let z=base+j*(h-base)/n, wh=(h-base)/n*(glass?.75:.52)
 if(glass||balcony){
 face(u+.01,v+d,w-.02,0,z,wh,tint[0]);face(u+w,v+.01,0,d-.02,z,wh,tint[1])
 for(let t=.035;t<w-.02;t+=.052)face(u+t,v+d,.006,0,z,wh,'#d2e9ed83')
 for(let t=.035;t<d-.02;t+=.052)face(u+w,v+t,0,.006,z,wh,'#f0fcff99')
 if(balcony){face(u,v+d,w,0,z,wh*.48,l);face(u+w,v,0,d,z,wh*.48,r)}
 }else{
 for(let t=.022;t<w-.04;t+=.066)face(u+t,v+d,.038,0,z,wh,tint[0])
 for(let t=.022;t<d-.04;t+=.066)face(u+w,v+t,0,.038,z,wh,tint[1])}}
 face(u+.015,v+d,w-.03,0,0,base*.72,'#425b6c');face(u+w,v+.015,0,d-.03,0,base*.72,'#658395')
 let sign=hero?'#078f81':pick(['#fff9ec','#dde7e7','#5199b3','#dc7155','#fdab50','#35a28f','#c3cfd1'])
 face(u,v+d,w,0,base*.65,base*.34,sign);face(u+w,v,0,d,base*.65,base*.34,sign)
 rect(u+.015,v+.015,w-.03,d-.03,h,'#93a5ae');rect(u+.025,v+.016,w-.044,d-.042,h,'#d0d9d8')
 if(w>.2){box(u+.04,v+.036,.09,.084,h,7,top,l,r)
 for(let t=.04;t<w-.09;t+=.08)box(u+t,v+d-.099,.054,.05,h,2.8,'#f7f5e9','#96a6b0','#b1bdbe')}
 if(hero){
 face(u+w,v+.02,0,d-.04,h-4,15,'#0b4754')
 let [x,y]=at(u+w,v+d-.045,h-1)
 ctx.save();ctx.translate(x,y);ctx.transform(scale,-Y/X*scale,0,scale,0,0);ctx.fillStyle='#f7fffa';ctx.font='bold 10px Arial';ctx.fillText('Academy',0,0);ctx.restore()}
}
function tower(u,v){
 let c='#df5939',white='#fff9e8'
 for(let s of [-1,1])for(let t of [-1,1]){
 for(let i=0;i<8;i++){let w=.22*(1-i/8)**2+.018,w1=.22*(1-(i+1)/8)**2+.018
 let a=at(u+s*w,v+t*w,i*22),b=at(u+s*w1,v+t*w1,(i+1)*22)
 poly([a,b],null,i===3||i===6?white:c,5-i*.37)
 poly([a,at(u-s*w1,v+t*w1,(i+1)*22),b,at(u+s*w,v-t*w,i*22)],null,c,1.6)}}
 for(let [z,w] of [[94,.115],[163,.055]]){box(u-w,v-w,w*2,w*2,z,10,white,c,c);box(u-w,v-w,w*2,w*2,z+3,5,'#f5d5ac','#435367','#557787')}
 for(let i=0;i<7;i++)poly([at(u,v,176+i*8),at(u,v,184+i*8)],null,i%2?white:c,4-i*.42)
}
function park(i,j){
 rect(i-.43,j-.43,.86,.86,0,'#91c77e')
 rect(i-.43,j-.039,.86,.078,0,'#f2e1ba');rect(i-.039,j-.43,.078,.86,0,'#f2e1ba')
 for(let a=0;a<29;a++){let u=rand()*.78-.39,v=rand()*.78-.39;if(Math.abs(u)>.07&&Math.abs(v)>.07)tree(i+u,j+v,1.33)}}
function drawCity(){
 let ratio=Math.min(1.5,devicePixelRatio||1,3900/Math.max(scene.clientWidth,scene.clientHeight)),w=scene.clientWidth,h=scene.clientHeight
 city.width=w*ratio;city.height=h*ratio;life.width=city.width;life.height=city.height
 ctx=city.getContext('2d');ctx.scale(ratio,ratio);origin=[w/2,h/2+36*scale];seed=132
 ctx.fillStyle='#85959c';ctx.fillRect(0,0,w,h)
 const canal=2,rail=-2.5
 for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){
 if(j===canal)continue
 for(let t=-.44;t<.48;t+=.18){rect(i+t,j-.503,.085,.006,0,'#f9f4dc');rect(i-.503,j+t,.006,.085,0,'#f9f4dc')}
 rect(i-.45,j-.45,.9,.9,0,'#d9d9ce')
 if(i%2===0||j%3===0)for(let t=-.55;t<-.45;t+=.022){
 rect(i+t,j-.445,.011,.07,0,'#f5f6ed');rect(i-.445,j+t,.07,.011,0,'#f5f6ed')}
 }
 rect(-11,1.53,23,.94,0,'#6dbaca');rect(-11,1.56,23,.88,0,['#66b0bd','#489da8','#5aadc5'][region])
 for(let i=0;i<650;i++)rect(-9+rand()*18,1.57+rand()*.85,.02+rand()*.16,.008,0,pick(['#c5f2ef88','#50a6c048','#9ce1ea']))
 for(let v of [1.55,2.29]){box(-11,v,23,.16,0,6,'#a7cd80','#9ba5aa','#bbc3c3');rect(-11,v+.06,23,.035,6,'#ede0c3');for(let u=-8;u<8;u+=.146)tree(u,v+.085,1.1,6)}
 for(let i=-8;i<9;i+=2){
 box(i-.62,1.48,.24,1.04,0,7,'#dee2dd','#a2aaaf','#8f9faa')
 rect(i-.58,1.48,.16,1.04,7,'#98a6ad')
 for(let v=1.5;v<2.5;v+=.12)rect(i-.504,v,.008,.064,7,'white')
 for(let t of [-.12,.107])box(i-.5+t,1.48,.013,1.04,7,4,'white','#97a5ae','#deebe4')}
 seed=998
 for(let n=-23;n<=23;n++)for(let i=-14;i<=14;i++){
 let j=n-i,[x,y]=at(i,j);if(j===canal||x<-330*scale||x>w+330*scale||y<-180*scale||y>h+380*scale)continue
 seed=(i+12)*78601+(j+13)*99173+region*98781;rand();rand()
 if(landmarkBlock(i,j))continue
 if((i===1&&j===-1)||rand()<[.095,.09,.17][region]){park(i,j);if(i===1&&j===-1)landmark(i,j);continue}
 let suburb=i+j>2||i-j<-2
 for(let k=0;k<4;k++){
 let a=i-.395+(k%2)*.409,b=j-.396+Math.floor(k/2)*.41
 let small=rand()<(suburb?.7:.22)
 if(small){
 building(a,b,.166,.31,22+rand()*18);building(a+.20,b+.04,.16,.314,22+rand()*20)
 }else{
 let tall=rand()<[.22,.15,.07][region]&&!suburb
 building(a,b,.28+rand()*.089,.28+rand()*.089,30+rand()*(suburb?24:48)+(tall?78:0))}
 }
 for(let t=-.37;t<.41;t+=.15){if(rand()>.23)tree(i+t,j+.417);if(rand()>.25)tree(i+.417,j+t)}
 if(i===-3){for(let t=-.45;t<.55;t+=.5)box(-2.55,j+t,.095,.068,0,24,'#ccc','#85939d','#bfc6c4')}
 }
 // Elevated commuter line
 box(rail-.1,-14,.2,28,24,6,'#848e93','#737f83','#c9d5d7')
 for(let t of [-.072,-.028,.028,.072])rect(rail+t,-14,.008,28,30,'#e3ddd1')
 animateCity(performance.now(),true)
}
let lastFrame=0
function animateCity(time,once=false){
 if(!once)requestAnimationFrame(t=>animateCity(t))
 if(!city.width||!once&&time-lastFrame<56)return
 lastFrame=time
 let old=ctx;ctx=life.getContext('2d');let s=life.width/scene.clientWidth;ctx.setTransform(s,0,0,s,0,0);ctx.clearRect(0,0,scene.clientWidth,scene.clientHeight)
 for(let d of [1,-1]){
 let v=((time/2750+(d>0?0:7))%15-7.5)*d
 for(let k=0;k<6;k++){
 let a=-2.5+d*.052-.04,b=v+k*.38
 box(a,b,.082,.362,30,12,'#faf8ec','#c0c9c7','#ebf1e9');face(a+.082,b,0,.362,31,3,d===1?'#188b83':'#eb9040')
 for(let j=0;j<6;j++)face(a+.082,b+.012+j*.059,0,.042,35,5,'#41627c')
 box(a+.016,b+.107,.05,.13,42,2,'#c4ccce','#9ba7a9','#a5b4b2')}}
 for(let k=0;k<3;k++){
 let u=(time/5300+k*4)%12-6,v=1.78+.13*k
 box(u,v,.32,.093,0,4,'#f9f9ed','#4b8393','#fdf9e9')
 box(u+.045,v+.012,.205,.067,4,6,'#fffbee','#365967','#577480')
 rect(u+.054,v+.023,.09,.046,10,'#c46d4a')
 for(let j=0;j<5;j++)rect(u-.04*j,v+.045-.008*j,.03,.014*j,0,'#ffffff66')
 }
 ctx=old
}
const sceneOnce=window.matchMedia('(prefers-reduced-motion: reduce)').matches
if(!sceneOnce)requestAnimationFrame(t=>animateCity(t))
function artwork(el,id,large){
 let old=ctx,o=origin,s=scale;ctx=el.getContext('2d');seed=7488+id;scale=2;origin=[328,190]
 let sky=ctx.createLinearGradient(0,0,0,260);sky.addColorStop(0,'#95d8f4');sky.addColorStop(1,'#f7fcf2')
 ctx.fillStyle=sky;ctx.fillRect(0,0,660,260)
 for(let i=0;i<40;i++){ctx.fillStyle=pick(['#b2cfdc','#d5e5e8','#c1dbe1']);ctx.fillRect(rand()*660,50+rand()*125,32+rand()*58,220)}
 rect(-1,-1,2,2,0,'#b6c6ca');box(-.48,-.48,.96,.96,0,4,'#e6dfce','#b7bfc1','#a8b8be')
 building(-.32,-.32,.61,.64,large?81:61,true)
 for(let [i,j] of [[-.4,.26],[-.26,.4],[.4,-.31],[.42,-.12],[.06,.42]])tree(i,j,1.65)
 ctx=old;origin=o;scale=s
}
