/* 宇宙の側のシェーダ。色はすべて線形、明るさは HDR。地上は worlds.js */
(function(){'use strict';
const H=`#version 300 es
precision highp float;precision highp int;precision highp samplerCube;precision highp sampler2D;
float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float sq(float x){return x*x;}
`;
const NOISE=`
float h13(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 RM=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p,int n){float a=.5,s=0.,w=0.;for(int i=0;i<9;i++){if(i>=n)break;s+=a*vn(p);w+=a;a*=.5;p=RM*p*2.03+7.1;}return s/w;}
float ridge(vec3 p,int n){float a=.5,s=0.,w=0.;for(int i=0;i<9;i++){if(i>=n)break;float v=1.-abs(vn(p)*2.-1.);s+=a*v*v;w+=a;a*=.52;p=RM*p*2.07+3.7;}return s/w;}
`;
const S={};
S.fullVS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

/* ---- 空を立方体の面に焼く ---- */
S.skyFS=H+`uniform vec3 uS,uT,uM;uniform float uSize;uniform vec3 uPos;uniform vec3 uPal[3];uniform vec4 uP;/*neb,dens,seed,milky*/uniform float uDark,uKnown;
uniform vec4 uObj[6];uniform vec4 uObk[6];uniform int uNo;out vec4 o;`+NOISE+`
vec3 milky(vec3 d){
  float l=atan(d.y,d.x),b=asin(clamp(d.z,-1.,1.)),al=abs(l);
  float c=exp(-al*al/.62);                                 // 銀河の中心の方
  vec3 w=vec3(fbm(d*2.4+11.,5),fbm(d*2.4+31.,5),fbm(d*2.4+51.,5))-.5;
  float bb=b+w.x*.07;
  float thin=exp(-pow(abs(bb)/mix(.060,.105,c),1.35)),thick=exp(-abs(bb)/mix(.17,.25,c));
  float bulge=exp(-sqrt(al*al/.050+bb*bb/.0125)*1.15);
  float var=.55+.9*ss(.30,.72,fbm(d*6.+w*1.2+3.,7));
  float band=(thin*(.42+1.0*c)+thick*(.12+.34*c))*var+bulge*1.15;
  // ちり：引きのばした雲を重ね、中央の筋から枝を出す
  vec3 q=vec3(d.xy,d.z*2.1);
  float n1=fbm(q*4.6+w*2.6+vec3(4.2,1.,9.),8),n2=fbm(q*11.+w*3.4+vec3(1.,6.,2.),7);
  float mid=exp(-pow(abs(bb+.018+.05*w.y)/mix(.045,.085,c),1.7)),wide=exp(-abs(bb)/.13);
  float od=mid*ss(.33,.70,n1*.72+n2*.28)*3.6+wide*ss(.50,.76,n1*.5+n2*.5)*2.6;
  vec3 col=mix(vec3(.56,.66,.95),vec3(1.,.80,.58),clamp(c*.95+bulge*.5,0.,1.));
  vec3 L=col*band*.125*exp(-od*vec3(.80,1.08,1.42));
  float g=vn(d*330.)*vn(d*210.+5.)+.6*vn(d*620.)*vn(d*480.);L*=.62+1.05*g;
  float hii=ss(.66,.84,fbm(d*15.+40.,6))*exp(-bb*bb/.004);L+=vec3(.15,.026,.044)*hii*(.35+.8*c)*exp(-od*.5);
  return L;}
vec3 nebula(vec3 d){
  vec3 p=d*1.55+uP.z*.137+uPos*.00055;
  vec3 w=vec3(fbm(p+1.7,5),fbm(p+9.2,5),fbm(p+5.4,5))-.5;
  float n=fbm(p*1.25+w*2.3,8),m=fbm(p*.8-w*1.6+20.,5),f=ridge(p*1.9+w*1.4+8.,7);
  float de=ss(uP.y,uP.y+.40,n);de*=de;
  float big=ss(.34,.66,m);
  vec3 c=mix(uPal[0],uPal[1],ss(.36,.64,fbm(p*1.1-w*1.9+31.,5)));
  vec3 L=c*de*(.35+1.5*big)*(.55+1.3*f*f)+uPal[2]*big*.55;
  L+=c*pow(max(f-.45,0.),2.)*big*1.0;                        // 細い糸
  float ab=ss(.46,.70,fbm(p*2.1+w*2.8+50.,7));
  return L*mix(1.,.16,ab);}
vec3 objs(vec3 d,inout float ext){vec3 L=vec3(0.);
  for(int i=0;i<6;i++){if(i>=uNo)break;vec3 c=uObj[i].xyz;float a=uObj[i].w,kd=uObk[i].x,sd=uObk[i].y,br=uObk[i].z;
    float z=dot(d,c);if(z<.02)continue;vec3 u=normalize(cross(c,abs(c.z)<.9?vec3(0,0,1):vec3(1,0,0))),v=cross(u,c);
    vec2 q=vec2(dot(d,u),dot(d,v))/z/a;float r=length(q);if(r>3.2)continue;
    if(kd<1.5){ // オリオン大星雲のような散光星雲
      vec3 p=vec3(q*1.15,sd);vec3 w=vec3(fbm(p*1.4,5),fbm(p*1.4+7.,5),0.)-.5;
      float n=fbm(p*1.9+w*2.4,8),f=ridge(p*2.4+w*1.8,7),e=length(q*vec2(1.,1.25)+w.xy*1.1);
      float body=ss(1.5,.1,e)*ss(.24,.72,n+.25*(1.-e));
      float bay=ss(.50,.66,fbm(p*2.7+w*2.+3.,6))*ss(.12,.5,length(q-vec2(.22,.25)));
      float core=exp(-dot(q,q)*11.);
      vec3 col=mix(vec3(.80,.21,.25),vec3(.30,.50,.80),ss(.45,.85,fbm(p*1.1+w+13.,5)));
      vec3 g=col*body*(.25+1.5*f*f)*.75+vec3(.85,.88,.78)*core*(.15+1.0*n*n)*.62+vec3(.70,.25,.32)*exp(-e*e*2.6)*.16;
      L+=g*mix(1.,.10,bay)*br;
    }else if(kd<2.5){ // らせん星雲
      float th=atan(q.y,q.x);vec3 p=vec3(q*2.,sd);float n=fbm(p*1.5,6);float rr=r*(1.+.10*sin(th*2.+1.)+.16*(n-.5));
      float ring=exp(-sq((rr-.80)/.17)),outer=exp(-sq((rr-1.06)/.20)),in1=ss(.95,.15,rr);
      float ray=fbm(vec3(cos(th)*9.,sin(th)*9.,r*2.2+sd),5);float kn=ss(.45,.8,ray);
      float fi=ridge(p*2.6+vec3(n),7);L+=(vec3(.10,.26,.31)*in1*.26*(.5+n)+vec3(.46,.33,.22)*ring*.34*(.25+kn*.8+fi*.7)+vec3(.55,.15,.12)*outer*.36*(.15+kn*.9+fi*.6)+vec3(.35,.07,.07)*exp(-rr*rr*.7)*.10*n*fi)*br;
      L+=vec3(.8,.9,1.)*exp(-r*r*9000.)*6.;
    }else if(kd<3.5){ // 亜鈴状星雲
      vec3 p=vec3(q*1.7,sd);float n=fbm(p*1.6,7),f=ridge(p*2.,6);q.x+=.22*(n-.5);q.y+=.20*(f-.5);float lobes=exp(-pow(abs(q.x)/(.36+.62*abs(q.y)),2.2))*ss(1.02,.72,r+.2*(n-.5));
      float halo=ss(1.35,.5,r);float rim=exp(-sq((abs(q.y)-.80+.2*q.x*q.x)/.10))*ss(1.,.6,abs(q.x));
      lobes*=ss(.16,.62,n*.7+f*.45);L+=(vec3(.17,.36,.36)*lobes*(.15+.9*f)*.62+vec3(.58,.19,.16)*rim*(.1+1.1*f*f)*.62+vec3(.12,.20,.32)*halo*.34*n*(.4+f))*br;L+=vec3(.8,.9,1.)*exp(-r*r*7000.)*5.;
    }else if(kd<4.5){ // 反射星雲（青いもや）
      vec3 p=vec3(q*1.6,sd);vec3 w=vec3(fbm(p*1.2,5),fbm(p*1.2+4.,5),fbm(p*1.2+8.,4))-.5;
      float n=fbm(p*1.5+w*1.8,8),st=ridge(vec3(q.x*1.6+q.y*.9,q.y*3.2-q.x*1.4,sd)+w*2.6,7);float e=length(q+w.xy*1.3);
      L+=mix(vec3(.10,.20,.52),vec3(.30,.46,.85),n)*ss(1.35,.0,e)*ss(.30,.72,n)*(.30+.9*st*n)*.50*br;
    }else if(kd<5.5){ // 超新星残骸
      vec3 p=vec3(q*1.4,sd);vec3 w=vec3(fbm(p*1.7,5),fbm(p*1.7+3.,5),0.)-.5;float f=ridge(p*3.6+w*4.2,9);float rr=r+.42*w.x+.16*(fbm(p*5.+2.,5)-.5);
      float sh=ss(1.12,.88,rr)*(.18+ss(.45,.95,rr)),fil=pow(ss(.42,.95,f),2.);
      vec3 col=mix(vec3(.26,.48,.60),vec3(.80,.30,.20),ss(.36,.64,fbm(p*1.3+9.,4)));
      L+=(col*fil*sh*.95+col*sh*.045*(.4+1.2*f)+vec3(.22,.30,.60)*ss(.8,.0,rr)*.10*(.4+f))*br;
    }else if(kd<6.5){ // 遠い銀河（傾いた円盤）
      float ca=cos(sd),sa=sin(sd);vec2 e=mat2(ca,sa,-sa,ca)*q;e.y*=3.6;float rr=length(e);float sp=.6+.6*fbm(vec3(e*3.,sd),5);float an=atan(e.y,e.x);
      L+=(vec3(.60,.68,.95)*exp(-rr*2.6)*sp*(.75+.25*sin(an*2.-log(rr+.05)*5.))*.5+vec3(1.,.84,.62)*exp(-rr*rr*55.)*1.1)*br;
    }else{ // マゼラン雲のような、もやの銀河
      float n=fbm(vec3(q*2.4,sd),7);L+=vec3(.62,.70,.95)*exp(-r*r*2.2)*ss(.28,.75,n)*.22*br+vec3(.8,.22,.35)*ss(.68,.8,fbm(vec3(q*5.,sd+3.),4))*exp(-r*r*3.)*.10*br;}
  }return L;}
void main(){vec2 st=gl_FragCoord.xy/uSize*2.-1.;vec3 d=normalize(uM+uS*st.x+uT*st.y);
  vec3 L=milky(d)*uP.w;float ext=1.;
  vec3 n=uP.x>.005?nebula(d)*uP.x:vec3(0.);
  L=L*(1.-.35*clamp(uP.x*.6,0.,1.))+n;
  float far=0.;L+=vec3(.0016,.0019,.0032);
  if(uDark>.01){float k=fbm(d*2.1+uP.z*.31,6);float w=uDark*ss(.18,.50,k+.14);L*=1.-w;L+=vec3(.0040,.0028,.0024)*w*fbm(d*5.+3.,5);}
  L+=objs(d,ext);
  L*=1.+(h12(gl_FragCoord.xy+uP.z)-.5)*.05;
  o=vec4(max(L,0.),1.);}`;

/* ---- 星 ---- */
S.starVS=H+`layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;/*rgb,M*/
uniform vec3 uCam,uR,uU,uF;uniform vec2 uProj;/*f/aspect,f*/uniform float uPx,uGain,uL,uRmap,uNear,uOut;uniform vec3 uBoost;/*番号, 倍率*/uniform float uAl;
out vec3 vC;out float vI,vS;
void main(){vec3 p=aP-uCam;float a=uAl;
  if(uL>0.){p=mod(aP*uL-uCam+uL*.5,uL)-uL*.5;float dd=length(p);a*=ss(uL*.5,uL*.36,dd);vec3 w=p+uBoost;/*外ではここに位置*/a*=ss(uRmap-20.,uRmap+160.,length(w));}
  float d=max(length(p),1e-4);a*=ss(uNear*.4,uNear,d);
  float m=aC.a+5.*log(d/32.6156)/2.302585;
  if(uL<=0.&&uBoost.y!=0.&&float(gl_VertexID)==uBoost.x)m-=uBoost.y;
  float fl=pow(10.,-.4*(m-5.2))*uGain;
  float I=pow(fl,.74)*.50*a;
  vec3 v=vec3(dot(p,uR),dot(p,uU),dot(p,uF));
  if(v.z<=1e-5||I<.006){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vC=vec3(0.);vI=0.;vS=1.;return;}
  float s=clamp(1.0+.60*log2(1.+I*1.7),1.0,6.5);               // 明るい星ほど、すこし太る
  vS=s*uPx;vI=min(I,2800.)/(.55+.45*s*s);vC=aC.rgb;
  gl_Position=vec4(v.x*uProj.x,v.y*uProj.y,0.,v.z);gl_PointSize=min(vS*7.+2.,220.);}`;
S.starFS=H+`in vec3 vC;in float vI,vS;out vec4 o;void main(){vec2 q=(gl_PointCoord-.5)*(min(vS*7.+2.,220.));float r=length(q)/vS;
  float e=min(vS*7.+2.,220.)*.5/vS;float g=exp(-r*r*2.4)+.030/(1.+r*r*1.8)*ss(e,e*.5,r);
  vec3 c=mix(vC,vec3(1.),.45*exp(-r*r*5.)*min(1.,vI*.4));o=vec4(c*g*vI*1.5,0.);}`;

/* ---- 背景（空＋ワープの穴＋ブラックホール） ---- */
S.bgFS=H+`uniform vec2 uRes;uniform vec3 uR,uU,uF;uniform vec2 uProj;uniform samplerCube uA,uB,uSA,uSB;uniform float uMix,uStarA,uStarB,uWr,uTime,uShift;uniform vec3 uWd;
uniform vec4 uBH;/*位置（世界の向き）, rs*/uniform vec4 uBd;/*円盤の内, 外, 明るさ, 出現*/uniform vec3 uBn;out vec4 o;`+NOISE+`
vec3 skyA(vec3 d){vec3 c=mix(textureLod(uA,d,0.).rgb,textureLod(uB,d,0.).rgb,uMix);return c+textureLod(uSA,d,0.).rgb*uStarA;}
vec3 worm(vec3 d){if(uWr<=.0005)return skyA(d);
  float c=clamp(dot(d,uWd),-1.,1.),th=acos(c);vec3 t=d-uWd*c;float tl=length(t);t=tl>1e-5?t/tl:uR;
  if(th>=uWr){float q=uWr*uWr/th*.92;float a=th-q*1.2;vec3 s=uWd*cos(a)+t*sin(a);float rim=exp(-(th-uWr)/(uWr*.035+.002));return skyA(s)*(1.+rim*.8)+vec3(.35,.5,.8)*rim*.05;}
  float r=th/uWr;float a=th*(1.+.55*r*r)+pow(r,14.)*4.2;vec3 s=uWd*cos(a)+t*sin(a);
  vec3 L=textureLod(uB,s,0.).rgb+textureLod(uSB,s,0.).rgb*uStarB;float rim=pow(r,40.);return L*(1.-.5*pow(r,9.))+vec3(.45,.6,.9)*rim*.10;}
vec3 disk(vec3 p,vec3 rd){float r=length(p)/uBH.w;float x=(r-uBd.x)/(uBd.y-uBd.x);if(x<0.||x>1.)return vec3(0.);
  vec3 ax=normalize(cross(uBn,abs(uBn.y)<.9?vec3(0,1,0):vec3(1,0,0))),ay=cross(uBn,ax);float an=atan(dot(p,ay),dot(p,ax));
  float w=uTime*2.2/pow(r,1.5);
  float s1=0.;for(int k=0;k<2;k++){float ph=fract(uTime*.02+float(k)*.5);float a2=an-ph*50.*2.2/pow(r,1.5);float wt=1.-abs(ph*2.-1.);
    s1+=wt*(fbm(vec3(cos(a2)*2.2,sin(a2)*2.2,r*2.6+float(k)*9.),5)*.6+fbm(vec3(cos(a2)*.9,sin(a2)*.9,r*8.+float(k)*5.),4)*.6);}
  float den=ss(0.,.05,x)*pow(1.-x,1.4)*(.25+1.5*ss(.30,.85,s1));
  vec3 vel=normalize(cross(uBn,p));float dop=1.+.30*dot(vel,-rd);
  vec3 col=mix(vec3(1.,.86,.66),vec3(1.,.42,.14),ss(0.,.9,x));
  return col*den*(3.2/(1.+r*.22))*dop*dop*dop*uBd.z;}
void main(){vec2 p=(gl_FragCoord.xy/uRes*2.-1.)/uProj;vec3 rd=normalize(uR*p.x+uU*p.y+uF);vec3 L;
  if(uBH.w>0.){float rs=uBH.w;vec3 C=uBH.xyz;float tc=dot(C,rd);float b=length(C-rd*tc)/rs;
    if(b>40.||tc<0.){vec3 d=rd;if(tc>0.){vec3 n=normalize(C-rd*tc);d=normalize(rd+n*2./b*1.*ss(90.,40.,b));}L=worm(d);}
    else{float R0=40.;float far=max(tc-R0*rs,0.);vec3 x=(rd*far-C)/rs,v=rd;vec3 hh=cross(x,v);float h2=dot(hh,hh);L=vec3(0.);float tr=1.;bool eat=false;float pd=dot(x,uBn);
      for(int i=0;i<150;i++){float r2=dot(x,x),r=sqrt(r2);if(r<1.){eat=true;break;}if(r>R0+2.&&dot(x,v)>0.)break;
        float dt=clamp((r-.9)*.16,.03,2.4);vec3 a=-1.5*h2*x/(r2*r2*r);v+=a*dt;vec3 xn=x+v*dt;float nd=dot(xn,uBn);
        if(pd*nd<0.&&uBd.z>0.){vec3 hp=mix(x,xn,pd/(pd-nd));float r3=length(hp);if(r3<uBd.y){vec3 e=disk(hp*rs,normalize(v));L+=tr*e;tr*=exp(-dot(e,vec3(.33))*.9);}}
        pd=nd;x=xn;}
      if(!eat)L+=tr*worm(normalize(v));}
    L=mix(worm(rd),L,uBd.w);
  }else L=worm(rd);
  o=vec4(L,1.);}`;

/* ---- 近くの天体 ---- */
S.bodyVS=H+`uniform vec3 uC;uniform float uExt;uniform vec2 uProj;out vec3 vD;/* uC は視点座標（右, 上, 奥） */
void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec3 n=normalize(uC);vec3 u=normalize(cross(n,vec3(0.,1.,.001))),w=cross(u,n);vec3 p=uC+(u*q.x+w*q.y)*uExt;vD=p;gl_Position=vec4(p.x*uProj.x,p.y*uProj.y,0.,p.z);}`;
S.starBodyFS=H+`in vec3 vD;uniform vec3 uC,uCol;uniform float uRad,uTime,uSeed,uBoil,uA,uHot,uExt;out vec4 o;`+NOISE+`
void main(){vec3 rd=normalize(vD);float tc=dot(uC,rd);float b=length(uC-rd*tc)/uRad;float h=1.-b*b;vec3 L=vec3(0.);float al=0.;
  if(h>0.){vec3 n=normalize((rd*(tc-sqrt(h)*uRad)-uC)/uRad);float mu=sqrt(h);float t=uTime*.02;
    float f=mix(13.,4.,uBoil);vec3 q=n+uSeed;float g=fbm(q*f+vec3(0.,t*3.,0.),5),g2=fbm(q*f*.32-vec3(t,0.,t),4),sp=ss(.66,.80,fbm(q*2.3+vec3(t*.4),5));
    float s=mix(.72+.55*g,.16+1.15*g*g*1.6+.45*g2,uBoil)*(1.-sp*.55);
    vec3 c=uCol*s;c=mix(c*c*1.1,c,mu);float limb=.38+.62*pow(mu,.7);L=c*limb*mix(1.6,.80,uBoil)+uCol*uCol*pow(1.-mu,3.)*.25;al=ss(0.,.02,h);L*=al;}
  float g=max(b-1.,0.);float e=uExt/uRad;float fade=ss(e,e*.35,b);
  vec3 N=normalize(uC-rd*tc+1e-5);float st=.75+.5*fbm(N*3.+uSeed+vec3(0.,0.,uTime*.02),4);
  float cor=(1.-al)*(exp(-g*4.2)*.62*st+exp(-g*1.1)*.11+.022/(1.+g*g*1.5))*mix(1.,.62,uBoil)*fade;
  L+=mix(uCol,vec3(1.),.12)*cor;L+=uHot*uCol*fade*.9*exp(-g*.35)*(1.-al);
  o=vec4(L*uA,al*uA);}`;
S.planetFS=H+`in vec3 vD;uniform vec3 uC,uCa,uCb,uCc,uAt,uL0,uL1,uK0,uK1,uAx;uniform vec4 uM;/*型, 雲, 細かさ, 種*/uniform vec4 uRing;/*内, 外, 濃さ, 大気の厚み*/uniform float uRad,uTime,uA;out vec4 o;`+NOISE+`
vec3 ax,ay;
vec3 loc(vec3 n,float sp){float a=uTime*sp+uM.w;float x=dot(n,ax),y=dot(n,ay),z=dot(n,uAx);float c=cos(a),s=sin(a);return vec3(x*c-y*s,x*s+y*c,z);}
vec3 surf(vec3 n,out float gl,out float bump){vec3 p=loc(n,.012);vec3 s=vec3(uM.w);gl=0.;float f=uM.z;vec3 c;bump=0.;
  if(uM.x<.5){ // 岩
    float h=fbm(p*f+s,8),k=ridge(p*f*1.7+s,6),big=fbm(p*f*.45+s+4.,4);c=mix(uCa,uCb,ss(.32,.68,h));c=mix(c,uCc,ss(.50,.78,big)*.8);c*=.55+.75*k;bump=h;
  }else if(uM.x<1.5){ // 帯のあるガス
    vec3 w=vec3(fbm(p*vec3(3.,3.,9.)+s,5))-.5;float la=p.z+w.x*.045*f;float bd=fbm(vec3(la*f*5.,s.x,0.),5),t2=fbm(vec3(p.xy*2.4,la*16.)+s,6);
    c=mix(uCa,uCb,ss(.34,.64,bd));c=mix(c,uCc,ss(.50,.72,fbm(vec3(la*f*11.,s.x+9.,0.),4))*.7);c*=.75+.5*t2;
    vec3 sp=p-normalize(vec3(.8,-.5,-.36));float o2=length(sp*vec3(1.,1.,2.));c=mix(c,uCc*1.15,ss(.22,.12,o2)*.6);
  }else{ // 海と雲
    float h=fbm(p*f+s,8);float land=ss(.56,.60,h);float ice=ss(.80,.90,abs(p.z)+.14*(h-.5));c=mix(uCa*(.6+.8*fbm(p*f*.6+s+2.,4)),uCb*(.5+.9*h),land);c=mix(c,vec3(.8),ice);gl=(1.-land)*(1.-ice);bump=land*h;}
  if(uM.y>.001){vec3 q=loc(n,.017);vec3 w=vec3(fbm(q*3.+s,5),fbm(q*3.+s+5.,5),fbm(q*3.+s+9.,5))-.5;float cl=fbm(q*vec3(2.6,2.6,4.2)+w*1.9+s+30.,7);cl=ss(.62-.34*uM.y,.86-.28*uM.y,cl);c=mix(c,vec3(.82,.84,.86),cl*min(1.,uM.y*1.6));gl*=1.-cl;}
  return c;}
float ringD(float r,float fw){float x=(r-uRing.x)/(uRing.y-uRing.x);fw/=uRing.y-uRing.x;if(x<0.||x>1.)return 0.;float a=mix(fbm(vec3(x*34.,uM.w,1.),5),.5,ss(.01,.05,fw)),b=fbm(vec3(x*9.,uM.w,5.),3);float gap=mix(ss(.0,.025,abs(x-.62)),1.,ss(.01,.05,fw));return clamp(ss(.22,.62,a)*(.35+1.1*b),0.,1.)*gap*ss(0.,.05,x)*ss(1.,.95,x)*uRing.z;}
float shRing(vec3 P,vec3 l){if(uRing.z<=0.)return 1.;float dn=dot(l,uAx);if(abs(dn)<1e-4)return 1.;float t=-dot(P,uAx)/dn;if(t<0.)return 1.;return 1.-.75*ringD(length(P+l*t),0.);}
vec3 lit(vec3 n,vec3 P,vec3 al,float gl,vec3 rd,vec3 lp,vec3 lc){vec3 l=normalize(lp-uC);float d=dot(n,l);float df=ss(-.06,.9,d)*max(d+.06,0.)/1.06;vec3 h=normalize(l-rd);
  return al*lc*df*shRing(P,l)+lc*gl*pow(max(dot(n,h),0.),90.)*.9*step(0.,d)*vec3(1.,.95,.85);}
void main(){vec3 rd=normalize(vD);ax=normalize(cross(uAx,abs(uAx.y)<.9?vec3(0,1,0):vec3(1,0,0)));ay=cross(uAx,ax);
  float tc=dot(uC,rd);vec3 off=uC-rd*tc;float b=length(off)/uRad;float h=1.-b*b;vec3 L=vec3(0.);float al=0.,ts=1e9;
  float px=length(fwidth(off))/uRad;
  if(h>0.){ts=tc-sqrt(h)*uRad;vec3 P=(rd*ts-uC)/uRad,n=normalize(P);float gl,bp,g2,b2;vec3 c=surf(n,gl,bp);
    if(uM.x<.5||uM.x>1.5){vec3 t1=normalize(cross(n,vec3(.31,.9,.2))),t2=cross(n,t1);float e=.012;vec3 p0=loc(n,.012),s=vec3(uM.w);float f=uM.z;float k=uM.x<.5?.9:.35*step(.01,bp);
      float ha=fbm(loc(normalize(n+t1*e),.012)*f+s,7),hb=fbm(loc(normalize(n+t2*e),.012)*f+s,7),h0=fbm(p0*f+s,7);n=normalize(n-k*.10*((ha-h0)*t1+(hb-h0)*t2)/e);}
    L=lit(n,P,c,gl,rd,uL0,uK0)+lit(n,P,c,gl,rd,uL1,uK1);float mu=sqrt(h);
    vec3 N=normalize(P);float d0=ss(-.25,.45,dot(N,normalize(uL0-uC)));L+=uAt*pow(1.-mu,2.6)*uRing.w*d0*dot(uK0,vec3(.4));L+=c*.006*vec3(.7,.85,1.2);
    al=clamp(h/(2.*max(px,1e-4)),0.,1.);L*=al;}
  // 大気のふち
  if(uRing.w>0.&&b>=.985){float g=(b-1.)/(.035*uRing.w+.004);vec3 N=normalize(-off);vec3 l0=normalize(uL0-uC);float d0=ss(-.35,.5,dot(N,l0));float bk=1.+2.2*pow(max(dot(rd,l0),0.),5.);L+=(1.-al)*uAt*exp(-max(g,0.))*.75*d0*bk*min(uRing.w,1.)*dot(uK0,vec3(.33));}
  if(uRing.z>0.){float dn=dot(rd,uAx);if(abs(dn)>1e-4){float t=dot(uC,uAx)/dn;if(t>0.){vec3 P=(rd*t-uC)/uRad;float D=ringD(length(P),px*.25/max(abs(dn),.02));vec3 l=normalize(uL0-uC);float tl=-dot(P,l);float bb=length(P+l*tl);float sh=tl<0.?1.:ss(.97,1.03,bb);sh=dot(P,l)>0.?1.:ss(.97,1.04,length(P-l*dot(P,l)));
     float fw=.55+.9*pow(max(dot(rd,l),0.),3.);vec3 rc=mix(uCb,vec3(.8,.76,.7),.6)*uK0*.42*fw*sh+.002;if(t<ts){L=mix(L,rc,D*.9);al=al+(1.-al)*D*.9;}else{L+=(1.-al)*rc*D*.9;al=al+(1.-al)*D*.9;}}}}
  o=vec4(L*uA,al*uA);}`;
/* 円盤と軌道の線 */
S.planeFS=H+`uniform vec2 uRes,uProj;uniform vec3 uC,uN,uCol,uLc;uniform vec4 uD;/*内,外,濃さ,ずれ*/uniform float uO[9];uniform int uNb;uniform vec4 uSp[9];uniform float uA,uTime,uLine;out vec4 o;`+NOISE+`
void main(){vec2 p=(gl_FragCoord.xy/uRes*2.-1.)/uProj;vec3 rd=normalize(vec3(p,1.));float dn=dot(rd,uN);float t=dot(uC,uN)/(abs(dn)<1e-4?1e-4:dn);float fw=fwidth(length(rd*t-uC))+1e-5;if(abs(dn)<1e-4||t<=0.)discard;
  for(int i=0;i<9;i++){if(i>=uNb)break;float tc=dot(uSp[i].xyz,rd);float b=length(uSp[i].xyz-rd*tc);if(b<uSp[i].w&&tc<t)discard;}
  vec3 P=rd*t-uC;vec3 ax=normalize(cross(uN,abs(uN.z)<.9?vec3(0,0,1):vec3(1,0,0)));vec3 ay=cross(uN,ax);vec2 q=vec2(dot(P,ax),dot(P,ay));vec3 L=vec3(0.);
  float r=length(q);
  for(int i=0;i<9;i++){if(i>=uNb)break;if(uO[i]>0.)L+=vec3(.30,.42,.62)*.10*uLine*ss(1.3,.2,abs(r-uO[i])/fw)/(1.+fw*14.);}
  if(uD.z>0.){vec2 e=q-vec2(uD.w*uD.x,0.);float rr=length(e),x=(rr-uD.x)/(uD.y-uD.x);if(x>-.2&&x<1.2){float an=atan(e.y,e.x)+uTime*.05/pow(max(rr,.3),1.5);
    float n=fbm(vec3(cos(an)*3.,sin(an)*3.,rr*7.),5),g=fbm(vec3(cos(an)*26.,sin(an)*26.,rr*24.),3);float gap=mix(1.,ss(.0,.06,abs(x-.36)),.7);
    float den=ss(0.,.12,x)*ss(1.,.5,x)*(.30+1.1*n)*(.7+.6*g)*gap;float fwd=.6+1.2*pow(max(dot(rd,normalize(uC)),0.),4.);
    L+=uCol*uLc*den*uD.z*fwd*.62/(1.+rr*rr*.06)*min(1.6,.35/max(abs(dn),.12));}}
  o=vec4(L*uA,0.);}`;
S.pulsarFS=H+`uniform vec2 uRes,uProj;uniform vec3 uC;uniform float uTime,uA;out vec4 o;`+NOISE+`
void main(){vec2 p=(gl_FragCoord.xy/uRes*2.-1.)/uProj;vec3 rd=normalize(vec3(p,1.));vec3 L=vec3(0.);float dC=length(uC);vec3 spin=normalize(vec3(.25,1.,.2));
  vec3 e1=normalize(cross(spin,vec3(0,0,1))),e2=cross(spin,e1);float a=uTime*1.15;vec3 B=normalize(spin*.62+(e1*cos(a)+e2*sin(a))*.78);
  for(int s=0;s<2;s++){vec3 b=s==0?B:-B;float bd=dot(b,rd),cd=dot(uC,rd),cb=dot(uC,b);float dnm=1.-bd*bd+1e-4;float u=max((bd*cd-cb)/dnm,0.);u=min(u,60.);vec3 P=uC+b*u;float tt=max(dot(P,rd),0.);float d=length(P-rd*tt);float w=.02+u*.085;
    float g=exp(-d*d/(w*w))*(.10/(w*2.2+.04));g*=exp(-u*.16);L+=vec3(.55,.72,1.)*g*(1.+6.*pow(max(-bd,0.),24.));}
  float tc=dot(uC,rd),b=length(uC-rd*tc);L+=vec3(.8,.9,1.)*(exp(-b*b*900.)*9.+.012/(b*b+.004)*.10);
  float f=ridge(vec3((rd*tc-uC)*1.1)+vec3(0.,0.,3.),6);L+=vec3(.20,.22,.55)*exp(-b*.75)*(.02+.12*f*f);
  o=vec4(L*uA,0.);}`;

/* ---- 立方体 ---- */
S.cubeFS=H+`in vec3 vD;uniform vec3 uC,uR,uU,uF,uLd,uLc;uniform mat3 uRot;uniform float uSz,uGap,uTime,uPulse,uA;uniform samplerCube uA0,uB0,uSA;uniform float uMix;uniform vec3 uGlow;out vec4 o;`+NOISE+`
vec3 W(vec3 v){return uR*v.x+uU*v.y+uF*v.z;}
float bx(vec3 p,float b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float map(vec3 p){float s=.6667+uGap;vec3 c=clamp(floor(p/s+.5),-1.,1.);return bx(p-c*s,.3245,.016);}
vec3 env(vec3 d,float l){vec3 w=W(d);return mix(textureLod(uA0,w,l).rgb,textureLod(uB0,w,l).rgb,uMix)*3.0+textureLod(uSA,w,l).rgb*1.0;}
void main(){vec3 rd0=normalize(vD);vec3 ro=(-uC)/uSz*uRot,rd=rd0*uRot; // 行ベクトル×回転＝逆回転
  float ext=1.+uGap*1.5;float b=dot(ro,rd),c=dot(ro,ro)-3.2*ext*ext,h=b*b-c;if(h<0.)discard;h=sqrt(h);float t=max(-b-h,0.),tm=-b+h;float gl=0.,md=1e9;bool hit=false;vec3 p=ro;
  for(int i=0;i<72;i++){p=ro+rd*t;float d=map(p);md=min(md,d/t);gl+=exp(-dot(p,p)*9.)*.012;if(d<.0012){hit=true;break;}t+=d*.94;if(t>tm)break;}
  vec3 warm=uGlow;
  if(!hit){float cv=0.;vec3 q=ro+rd*(-b);float core=exp(-dot(q,q)*5.)*(.12+uPulse)*ss(0.,.3,uGap+uPulse*.2);float a=ss(.0035,.0,md)*0.;o=vec4(warm*core*.6*uA,a);return;}
  vec2 e=vec2(.0015,0.);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
  vec3 N=uRot*n;vec3 R=reflect(rd0,N);float fr=.045+.955*pow(1.-max(dot(-rd0,N),0.),5.);
  float s=.6667+uGap;vec3 cc=clamp(floor(p/s+.5),-1.,1.);vec3 lq=abs(p-cc*s);float m1=max(lq.x,max(lq.y,lq.z)),m3=min(lq.x,min(lq.y,lq.z)),m2=lq.x+lq.y+lq.z-m1-m3;
  float edge=ss(.295,.322,m2);float id=h13(cc+3.);
  float far=max(abs(p.x),max(abs(p.y),abs(p.z)));float inner=ss(.98+uGap,.55,far);          // すき間の奥
  float df=max(dot(N,uLd),0.);vec3 hv=normalize(uLd-rd0);float sp=pow(max(dot(N,hv),0.),120.)*1.6+pow(max(dot(N,hv),0.),14.)*.10;
  vec3 L=env(R,1.5+id)*(.30+fr)*mix(1.,.6,id);
  L+=uLc*(df*vec3(.016,.018,.022)+sp);
  L+=mix(vec3(.10,.13,.18),uLc*.12,.4)*edge*(.10+.5*df);
  L*=1.-.85*inner;
  L+=warm*(inner*(.22+.9*uPulse)*exp(-dot(p,p)*1.1)+gl*(.5+2.*uPulse));
  o=vec4(L*uA,uA);}`;

S.blurFS=H+`uniform sampler2D uTx;uniform vec2 uPxl;uniform float uUp;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*uPxl;vec2 d=uPxl*(uUp>.5?1.:.5)*.5;
 if(uUp>.5){vec2 s=uPxl*1.;o=vec4((texture(uTx,u).rgb*4.+(texture(uTx,u+vec2(s.x,0)).rgb+texture(uTx,u-vec2(s.x,0)).rgb+texture(uTx,u+vec2(0,s.y)).rgb+texture(uTx,u-vec2(0,s.y)).rgb)*2.+texture(uTx,u+s).rgb+texture(uTx,u-s).rgb+texture(uTx,u+vec2(s.x,-s.y)).rgb+texture(uTx,u+vec2(-s.x,s.y)).rgb)/16.,1.);return;}
 vec2 s=uPxl*.75;vec3 a=texture(uTx,u).rgb*2.+texture(uTx,u+s).rgb+texture(uTx,u-s).rgb+texture(uTx,u+vec2(s.x,-s.y)).rgb+texture(uTx,u+vec2(-s.x,s.y)).rgb;o=vec4(min(a/6.,vec3(40.)),1.);}`;
S.postFS=H+`uniform sampler2D uTx,uBl[5];uniform vec2 uRes;uniform float uEx,uBloom,uFade,uSeedT,uVig;uniform vec3 uFadeCol;out vec4 o;`+NOISE+`
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=gl_FragCoord.xy/uRes;vec3 c=texture(uTx,u).rgb;
  vec3 b=texture(uBl[0],u).rgb*.30+texture(uBl[1],u).rgb*.26+texture(uBl[2],u).rgb*.20+texture(uBl[3],u).rgb*.14+texture(uBl[4],u).rgb*.10;
  c=mix(c,b,uBloom)+b*uBloom*.55;c*=uEx;vec2 q=u-.5;c*=1.-uVig*dot(q,q)*1.25;c=aces(c);c=pow(c,vec3(1./2.2));
  c=mix(c,uFadeCol,uFade);c+=(h12(gl_FragCoord.xy+fract(uSeedT)*917.)+h12(gl_FragCoord.yx+fract(uSeedT)*331.)-1.)/255.*1.4;o=vec4(c,1.);}`;
window.SH=S;
})();
