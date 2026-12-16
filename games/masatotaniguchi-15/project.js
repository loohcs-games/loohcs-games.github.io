'use strict';
// Perspective projection, flat shading and depth testing. Both raster paths consume
// the same transformed triangle stream, including the animated articulated models.
const Screen3D=(()=>{
const sin=Math.sin,cos=Math.cos,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),near=.285;
function rot(x,y,z){
 const a=cos(x),b=cos(y),c=cos(z),i=sin(x),j=sin(y),k=sin(z);
 return [c*b,c*j*i-k*a,c*j*a+k*i,k*b,k*j*i+c*a,k*j*a-c*i,-j,b*i,b*a];
}
const ink=(r,g,b)=>0xff000000|(Math.min(255,b)<<16)|(Math.min(255,g)<<8)|Math.min(255,r);
class Screen{
 constructor(canvas,software=false){
   this.canvas=canvas;
   const gl=this.gl=!software&&canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:false,powerPreference:'high-performance'});
   if(gl){
     const pr=gl.createProgram();
     for(const [type,src] of [[gl.VERTEX_SHADER,'#version 300 es\nlayout(location=0) in vec3 p; layout(location=1) in vec4 shade; uniform vec2 scales; out vec4 tint;void main(){gl_Position=vec4(p.xy*scales+vec2(-1.,1.),1.-p.z*0.5,1.);tint=shade;}'],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec4 tint;out vec4 color;void main(){color=tint;}']]){
       const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(pr,sh)
     }
     gl.linkProgram(pr);gl.useProgram(pr);
     if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
     this.loc=gl.getUniformLocation(pr,'scales');
     gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
     gl.clearColor(0,0,0,0);this.batch=new Float32Array(12*65536);this.rgba=new Uint32Array(this.batch.buffer);
     gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,this.batch.byteLength,gl.DYNAMIC_DRAW);
     gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12);gl.enableVertexAttribArray(1)
   }else this.ctx=canvas.getContext('2d');
   this.tmp=new Float32Array(262144);this.n=0;
 }
 resize(w,h){
   w=Math.round(w);h=Math.round(h);
   if(w===this.w&&h===this.h)return;
   this.w=this.canvas.width=w;this.h=this.canvas.height=h;
   if(this.gl){
     const g=this.gl;g.viewport(0,0,w,h);g.uniform2f(this.loc,2/w,-2/h)
   }else{
     this.image=this.ctx.createImageData(w,h);
     this.pix=new Uint32Array(this.image.data.buffer);this.z=new Float32Array(w*h)
   }
 }
 start(x,y,z,dir,pitch,f=1,fog=130,mist=0xffedd2){
   this.x=x;this.y=y;this.zc=z;this.a=cos(dir);this.b=sin(dir);this.dir=dir;
   this.cos=cos(pitch);this.sin=sin(pitch);this.f=this.h*f;this.cx=this.w*.5;this.cy=this.h*.5;
   this.fog=1/fog;this.mr=mist>>16;this.mg=mist>>8&255;this.mb=mist&255;
   this.n=0;this.drawn=0;
   if(this.gl)this.gl.clear(16640);
   else {this.z.fill(0);this.pix.fill(0)}
 }
 point(x,y,z){
   x-=this.x;y-=this.y;z-=this.zc;
   const u=this.a*x-this.b*z,v=this.b*x+this.a*z,d=this.cos*v-this.sin*y;
   return [this.cx+u*this.f/d,this.cy-(v*this.sin+this.cos*y)*this.f/d,d]
 }
 ray(u,v){
   const a=(u-this.cx)/this.f,b=(this.cy-v)/this.f;
   const z=this.cos+this.sin*b;
   return [z*this.b+a*this.a,b*this.cos-this.sin,z*this.a-a*this.b]
 }
 visible(x,y,z,r){
   x-=this.x;y-=this.y;z-=this.zc;
   const q=this.b*x+this.a*z,d=this.cos*q-this.sin*y;
   return d>-r&&Math.abs(this.a*x-this.b*z)<this.cx/this.f*(d+r)+r&&Math.abs(this.cos*y+this.sin*q)<this.cy/this.f*(d+r)+r;
 }
 flush(){
   if(!this.n)return;
   const gl=this.gl;
   gl.bufferSubData(gl.ARRAY_BUFFER,0,this.batch,0,this.n);
   gl.drawArrays(gl.TRIANGLES,0,this.n>>2);this.n=0
 }
 end(){if(this.gl)this.flush();else this.ctx.putImageData(this.image,0,0)}
 // Project in camera space. Depth is reciprocal camera distance, affine in screen space.
 raster(x0,y0,w0,x1,y1,w1,x2,y2,w2,color){
   const w=this.w,h=this.h;
   if(x0<0&&x1<0&&x2<0||y0<0&&y1<0&&y2<0||x0>=w&&x1>=w&&x2>=w||y0>=h&&y1>=h&&y2>=h)return;
   const det=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
   if(Math.abs(det)<.11)return;
   this.drawn++;
   if(this.gl){
     const b=this.batch,u=this.rgba,i=this.n;
     b[i]=x0;b[i+1]=y0;b[i+2]=w0;u[i+3]=color;
     b[i+4]=x1;b[i+5]=y1;b[i+6]=w1;u[i+7]=color;
     b[i+8]=x2;b[i+9]=y2;b[i+10]=w2;u[i+11]=color;
     this.n+=12;if(this.n===b.length)this.flush();return
   }
   let x,y;
   const fx=((w1-w0)*(y2-y0)-(w2-w0)*(y1-y0))/det,fy=((x1-x0)*(w2-w0)-(x2-x0)*(w1-w0))/det,bias=w0-fx*x0-fy*y0;
   if(y0>y1){x=x0;x0=x1;x1=x;y=y0;y0=y1;y1=y}
   if(y0>y2){x=x0;x0=x2;x2=x;y=y0;y0=y2;y2=y}
   if(y1>y2){x=x1;x1=x2;x2=x;y=y1;y1=y2;y2=y}
   const p=this.pix,d=this.z,first=Math.max(0,Math.ceil(y0-.5)),last=Math.min(h,Math.ceil(y2-.5));
   const d1=y1===y0?0:(x1-x0)/(y1-y0),d2=(x2-x0)/(y2-y0),d3=y1===y2?0:(x2-x1)/(y2-y1);
   for(let j=first;j<last;j++){
     const yy=j+.5,left=x0+(yy-y0)*d2,right=yy<y1?x0+(yy-y0)*d1:x1+(yy-y1)*d3;
     const a=Math.max(0,Math.ceil(Math.min(left,right)-.5)),b=Math.min(w,Math.ceil(Math.max(left,right)-.5));
     let q=bias+fy*yy+fx*(a+.5);
     for(let k=j*w+a,n=j*w+b;k<n;k++,q+=fx)if(q>=d[k]){p[k]=color;d[k]=q}
   }
 }
 clipped(v,i,j,k,col){
   const points=[];let l=k;
   for(let d of [i,j,k]){
      if((v[l+2]<near)!==(v[d+2]<near)){
        const t=(near-v[l+2])/(v[d+2]-v[l+2]);
        points.push([this.cx+(v[l]+(v[d]-v[l])*t)*this.f/near,this.cy-(v[l+1]+(v[d+1]-v[l+1])*t)*this.f/near,1/near])
      }
      if(v[d+2]>=near)points.push([v[d+3],v[d+4],1/v[d+2]]);
      l=d;
   }
   for(let n=2;n<points.length;n++)this.raster(...points[0],...points[n-1],...points[n],col)
 }
 // The articulated pivot is local to the mesh, so all poses may also be played externally.
 mesh(parts,x,y,z,yaw=0,scale=1,state=null,lighting=1){
   const ca=cos(yaw),sa=sin(yaw),dx=x-this.x,dy=y-this.y,dz=z-this.zc,f=this.f;
   const a=this.a*ca+this.b*sa,b=this.a*sa-this.b*ca,up=this.cos,tilt=this.sin;
   const hx=this.a*dx-this.b*dz,hz=this.b*dx+this.a*dz;
   const fall=state?.fall||0,co=cos(fall),si=sin(fall);
   for(let pi=0;pi<parts.length;pi++){
     const p=parts[pi],v=p.v,idx=p.f,col=p.c,nt=p.normals,O=p.o;
     let tx=O[0],ty=O[1],tz=O[2],mat=null;
     if(state){
       const q=Atelier.pose(p,state.t,state.speed,state.hit,state.ride);
       if(q[0]||q[1]||q[2])mat=rot(q[0],q[1],q[2]);
       tx+=q[3];ty+=q[4];tz+=q[5]
     }
     if(v.length*2>this.tmp.length)this.tmp=new Float32Array(v.length*2);
     const out=this.tmp;
     for(let i=0,e=0;i<v.length;i+=3,e+=5){
       let xx=v[i],yy=v[i+1],zz=v[i+2];
       if(mat){
         let X=xx,Y=yy;
         xx=mat[0]*X+mat[1]*Y+mat[2]*zz;
         yy=mat[3]*X+mat[4]*Y+mat[5]*zz;
         zz=mat[6]*X+mat[7]*Y+mat[8]*zz;
       }
       xx+=tx;yy+=ty;zz+=tz;
       if(fall){const X=xx;xx=X*co-yy*si;yy=yy*co+X*si}
       const u=hx+scale*(xx*a+zz*b),l=dy+scale*yy,r=hz+scale*(zz*a-xx*b),t=up*l+tilt*r,d=up*r-tilt*l;
       out[e]=u;out[e+1]=t;out[e+2]=d;out[e+3]=this.cx+u*f/d;out[e+4]=this.cy-t*f/d;
     }
     const sunX=-.45*ca+.35*sa,sunZ=-.45*sa-.35*ca;
     for(let q=0,k=0;q<idx.length;q+=3,k++){
       const vi=idx[q]*5,vj=idx[q+1]*5,vk=idx[q+2]*5;
       const d=out[vi+2],e=out[vj+2],g=out[vk+2];
       if(d<near&&e<near&&g<near)continue;
       const c=col[k],z=Math.max(0,(d+e+g)*.333*this.fog-.056);
       const fog=Math.min(.978,z*z*.93),dark=state?.flash||0;
       const diffuse=nt[q]*sunX+nt[q+1]*.825+nt[q+2]*sunZ;
       const k1=lighting*(.843+.268*diffuse+.070*nt[q+1]);
       const shade=ink((c>>16)*(k1+.025)*(1-fog)+this.mr*fog+dark*115,((c>>8)&255)*k1*(1-fog)+this.mg*fog+dark*80,(c&255)*(.82*k1+.17)*(1-fog)+this.mb*fog+dark*40);
       if(d<near||e<near||g<near)this.clipped(out,vi,vj,vk,shade);
       else this.raster(out[vi+3],out[vi+4],1/d,out[vj+3],out[vj+4],1/e,out[vk+3],out[vk+4],1/g,shade);
     }
   }
 }
}
return Screen
})();
