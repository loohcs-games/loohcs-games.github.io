/* 千年漂流 — ground views. Classic script, no textures or dependencies.
 * All radiance is linear HDR. Exposure/bloom/transfer belong to the renderer.
 * Camera focal length: 1.25 screen heights. Motion is bounded even after 600s.
 */
(function () {
  'use strict';

  window.WORLD_COMMON = `
const float WPI = 3.14159265359;
float sat(float x) { return clamp(x, 0.0, 1.0); }
float sq(float x) { return x*x; }
vec3 unit(vec3 v) { return v*inversesqrt(max(dot(v,v), 1e-12)); }
mat2 turn(float a) { float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float h12(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
vec2 h22(vec2 p) { return vec2(h12(p),h12(p+vec2(39.7,17.1))); }
vec2 seed2() { return vec2(uSeed*.0713, uSeed*.1137); }
float wNoise(vec2 p) {
    vec2 i=floor(p), f=fract(p), v=f*f*(3.0-2.0*f);
    return mix(mix(h12(i),h12(i+vec2(1,0)),v.x),
               mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),v.x),v.y);
}
// Two octaves survive in the distance; two more only near the camera.
float fbm(vec2 p, float lod) {
    float v=.53333*wNoise(p);
    p=mat2(1.6,-1.2,1.2,1.6)*p+7.1;
    v+=.26667*wNoise(p);
    if(lod<.75) {
        p=mat2(1.6,-1.2,1.2,1.6)*p+7.1;
        v+=.13333*mix(wNoise(p),.5,smoothstep(.35,.75,lod));
        if(lod<.4) {
            p=mat2(1.6,-1.2,1.2,1.6)*p+7.1;
            v+=.06667*mix(wNoise(p),.5,smoothstep(.12,.4,lod));
        } else { v+=.033335; }
    } else { v+=.1; }
    return v;
}
float pixelW() { return 1.0/max(uRes.y,1.0); }
// Approximate projected ground footprint, including the grazing-angle stretch.
float groundPx(float t) { return pixelW()*t*(1.0+t*.22); }
float waveAA(float phase,float footprint) {
    return sin(phase)*(1.0-smoothstep(.55,2.8,footprint));
}
float detailNoise(vec2 p,float footprint) {
    return mix(wNoise(p),.5,smoothstep(.25,1.1,footprint));
}
// Cellular edges are shared by adjacent polygons, not contours of a noise field.
vec2 cells(vec2 p) {
    vec2 id=floor(p),f=fract(p);
    float first=10.0,second=10.0;
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++) {
        vec2 o=vec2(float(i),float(j));
        vec2 d=o+.16+.68*h22(id+o)-f;
        float r=dot(d,d);
        if(r<first) { second=first; first=r; }
        else second=min(second,r);
    }
    return vec2(sqrt(first),sqrt(second)-sqrt(first));
}
// Angular stones, shallow pits and grains, all integrated out before subpixel size.
vec3 groundDetail(vec3 base,vec2 p,float t,float strength) {
    float px=groundPx(t),nearV=1.0-smoothstep(.12,.65,px);
    vec2 g=turn(.71)*p*2.7+seed2(),id=floor(g),f=fract(g)-.5;
    vec2 off=(h22(id)-.5)*.72;
    vec2 d=turn(h12(id+17.0)*6.28)*(f-off);
    float r=max(abs(d.x)*.85+abs(d.y)*.5,abs(d.y));
    float size=.06+.12*h12(id+3.1),aa=max(.008,px*2.7);
    float pebble=(1.0-smoothstep(size-aa,size+aa,r))*step(.65,h12(id+7.3));
    float shade=(1.0-smoothstep(size,size+aa*2.0,length(d+vec2(.08,.04))))*nearV;
    float grain=detailNoise(p*39.0+seed2(),px*39.0)-.5;
    vec3 stone=base*(.42+1.0*sat(.5-d.x*3.0-d.y*2.0));
    return mix(base*(1.0+grain*.35*strength-shade*.22*strength),stone,pebble*nearV*strength);
}
// Linear interpolation intentionally keeps jagged geological ridge silhouettes.
float ridgeLine(float x,float key) {
    float id=floor(x),f=fract(x);
    return mix(h12(vec2(id,key)),h12(vec2(id+1.0,key)),f);
}
float edge(float d) { float a=pixelW(); return 1.0-smoothstep(-a,a,d); }
vec2 framing(vec2 uv) {
    // Under 0.003 screen heights of turn in a minute, never leaves portrait.
    uv.x+=.009*sin(uT*.004);
    return uv;
}
vec3 eye(float height) { return vec3(.06*sin(uT*.003),height,.22*sin(uT*.002)); }
vec3 ray(vec2 uv,float horizon) { return unit(vec3(uv.x,uv.y-horizon,1.25)); }
vec2 projected(vec3 rd) { return 1.25*rd.xy/max(rd.z,.05); }
vec3 haze(vec3 c,vec3 fog,float dist,float density) {
    return mix(c,fog,1.0-exp(-max(dist,0.0)*density));
}
vec3 skyBase(vec3 rd,vec3 zenith,vec3 horizon) {
    return mix(horizon,zenith,smoothstep(0.0,.65,max(rd.y,0.0)));
}
vec3 sunDisc(vec3 rd,vec3 light,float radius,vec3 energy) {
    float d=length(rd-light), aa=pixelW()*.8;
    return energy*(1.0-smoothstep(radius-aa,radius+aa,d));
}
// Perspective cloud sheet: optical depth, lit upper rim, darker thick interiors.
vec3 cloudSheet(vec3 c,vec3 rd,vec3 light,vec3 lit,float amount,float altitude) {
    if(rd.y<=.006) return c;
    vec2 p=rd.xz*(altitude/max(rd.y,.025));
    p+=seed2()+vec2(uT*.0009,0.0);
    float n=fbm(p,.28), nLight=fbm(p-light.xz*.15,.65);
    float optical=max(n-amount,0.0)*5.0;
    float opacity=(1.0-exp(-optical))*smoothstep(.006,.06,rd.y);
    vec3 body=lit*(.38+.65*sat((n-nLight)*5.0+.35));
    return mix(c,body,opacity);
}
// Stable pixel-integrated stars. Neighbour cells avoid seams at star boundaries.
vec3 starLayer(vec2 p,float scale,float abundance,float energy) {
    vec2 grid=p*scale, cell=floor(grid), f=fract(grid);
    float footprint=max(scale*pixelW(),.035);
    vec3 c=vec3(0);
    for(int j=-1;j<=1;j++) {
        for(int i=-1;i<=1;i++) {
            vec2 offset=vec2(float(i),float(j));
            vec2 id=cell+offset;
            float chance=h12(id+seed2());
            if(chance<abundance) {
                vec2 pt=.12+.76*h22(id+seed2()+24.7);
                float luminosity=pow(h12(id+11.3),5.0);
                float radius=mix(.014,.085,luminosity);
                float width=max(radius,footprint*.58);
                vec2 delta=f-offset-pt;
                float profile=exp(-dot(delta,delta)/(width*width));
                float flux=min(1.0,sq(radius/width));
                vec3 tint=mix(vec3(.59,.70,1.0),vec3(1.0,.78,.52),h12(id+6.7));
                c+=tint*(profile*flux*energy*(.18+luminosity*4.0));
            }
        }
    }
    return c;
}
vec3 stars(vec2 p,float strength) {
    return strength*(starLayer(p,145.0,.23,2.2)+starLayer(p+12.4,63.0,.10,3.4));
}
// Oriented, slightly tipped cube. Slab intersection, no marching or dynamic arrays.
mat3 cubeBasis() {
    float a=.43,b=.09;
    mat3 yaw=mat3(cos(a),0,-sin(a), 0,1,0, sin(a),0,cos(a));
    mat3 tip=mat3(cos(b),sin(b),0, -sin(b),cos(b),0, 0,0,1);
    return yaw*tip;
}
float boxHit(vec3 ro,vec3 rd,vec3 center,out vec3 normal) {
    mat3 basis=cubeBasis();
    vec3 p=transpose(basis)*(ro-center), d=transpose(basis)*rd;
    vec3 inv=vec3(d.x<0.0?-1.0:1.0,d.y<0.0?-1.0:1.0,d.z<0.0?-1.0:1.0)
             /max(abs(d),vec3(1e-7));
    vec3 a=(-vec3(.34)-p)*inv,b=(vec3(.34)-p)*inv;
    vec3 nearV=min(a,b),farV=max(a,b);
    float enter=max(nearV.x,max(nearV.y,nearV.z));
    float leave=min(farV.x,min(farV.y,farV.z));
    normal=vec3(0,1,0);
    if(leave<max(enter,0.0)) return 1e6;
    vec3 hit=p+d*max(enter,0.0), ah=abs(hit);
    vec3 n=vec3(0);
    if(ah.x>ah.y && ah.x>ah.z) n.x=sign(hit.x);
    else if(ah.y>ah.z) n.y=sign(hit.y);
    else n.z=sign(hit.z);
    normal=basis*n;
    return max(enter,0.0);
}
float cubeShadow(vec3 p,vec3 center,vec3 light) {
    vec3 n=vec3(0);
    return boxHit(p+light*.012,light,center,n)<1e5?.18:1.0;
}
vec3 cubePaint(vec3 rd,vec3 n,vec3 sky,vec3 ground,vec3 light) {
    vec3 refl=reflect(rd,n);
    float fresnel=.12+.66*pow(1.0-sat(dot(-rd,n)),5.0);
    vec3 environment=mix(ground,sky,smoothstep(-.15,.55,refl.y));
    float glint=pow(sat(dot(refl,light)),150.0);
    environment*=.46+.54*sat(dot(refl,unit(vec3(-.45,.65,.3)))*.5+.5);
    environment+=sky*.15*smoothstep(.15,.7,refl.y);
    return vec3(.0012,.0015,.002)+environment*fresnel+sky*.18*glint;
}
vec3 cubeTiles(vec3 col,vec3 hit,vec3 center,vec3 n,float t) {
    vec3 p=transpose(cubeBasis())*(hit-center),ln=abs(transpose(cubeBasis())*n);
    vec2 face=ln.x>.5?p.zy:(ln.y>.5?p.xz:p.xy);
    vec2 seam=abs(abs(face)-vec2(.34/3.0));
    float d=min(seam.x,seam.y),aa=max(.001,t*pixelW()*.35);
    float groove=1.0-smoothstep(.002-aa,.003+aa,d);
    float bevel=exp(-sq((d-.006)/max(.002,aa)));
    float rim=1.0-smoothstep(.33-aa,.34, max(abs(face.x),abs(face.y)));
    return (col*(1.0-.86*groove)+vec3(.025,.029,.033)*bevel)*(.72+.28*rim);
}
vec3 placeCube(vec3 col,vec3 ro,vec3 rd,float limit,vec3 center,
               vec3 sky,vec3 ground,vec3 light,float mirrorStrength) {
    vec3 n=vec3(0);
    float t=boxHit(ro,rd,center,n);
    if(t<limit) return cubeTiles(cubePaint(rd,n,sky,ground,light),ro+rd*t,center,n,t);
    if(mirrorStrength>0.0 && rd.y<-.0001) {
        vec3 reflectedEye=vec3(ro.x,-ro.y,ro.z);
        vec3 reflectedRay=vec3(rd.x,-rd.y,rd.z);
        float rt=boxHit(reflectedEye,reflectedRay,center,n);
        if(rt<1e5 && reflectedEye.y+reflectedRay.y*rt>=0.0) {
            vec3 rc=cubeTiles(cubePaint(reflectedRay,n,sky,ground,light),
                             reflectedEye+reflectedRay*rt,center,n,rt);
            col=mix(col,rc,mirrorStrength);
        }
    }
    return col;
}
// Analytic capillary-wave gradient; high frequencies fade before aliasing.
vec3 waterNormal(vec2 p,float distanceV,float calm) {
    float px=groundPx(distanceV);
    float a=p.x*2.3+p.y*1.1-uT*.12;
    float b=p.x*-.9+p.y*3.7+uT*.09;
    float c=p.x*7.1+p.y*2.8-uT*.17;
    vec2 slope=vec2(2.3,1.1)*waveAA(a+WPI*.5,px*2.6)*.007;
    slope+=vec2(-.9,3.7)*waveAA(b+WPI*.5,px*3.8)*.004;
    slope+=vec2(7.1,2.8)*waveAA(c+WPI*.5,px*7.6)*.002;
    slope+=vec2(.73,-.46)*waveAA(dot(p,vec2(.73,-.46))+uT*.045,px)*.024;
    slope+=vec2(17.0,9.0)*waveAA(dot(p,vec2(17,9))+wNoise(p*.8)*2.0-uT*.23,px*20.0)*.0008;
    return unit(vec3(-slope.x*calm,1.0,-slope.y*calm));
}
`;

  // Inserted after each world's heightAt definition. Max 84 steps + 5 refinements.
  // Height fields use coarse geometry; fine material texture never affects marching.
  const land = `
float landHit(vec3 ro,vec3 rd,float farV) {
    float t=rd.y<-.00001?max(.05,(ro.y-LAND_TOP)/(-rd.y)):.05;
    if(t>=farV) return farV;
    float previousT=t;
    for(int i=0;i<84;i++) {
        vec3 p=ro+rd*t;
        float gap=p.y-heightAt(p.xz,sat(t*.002));
        if(gap<max(.002,t*pixelW()*.25)) {
            float lo=previousT,hi=t;
            for(int k=0;k<5;k++) {
                float mid=.5*(lo+hi);
                vec3 q=ro+rd*mid;
                if(q.y>heightAt(q.xz,sat(mid*.002))) lo=mid; else hi=mid;
            }
            return .5*(lo+hi);
        }
        previousT=t;
        // A distance-growing floor reaches grazing surfaces within the budget;
        // Geometry-specific strides remain small at ridges; contact tolerance is
        // at most a quarter pixel, followed by five interval refinements.
        t+=max(.025+t*LAND_STEP,gap*LAND_GAIN);
        if(t>farV) break;
    }
    return farV;
}
vec3 landNormal(vec2 p,float dist) {
    float e=max(.018,dist*.00045),lod=sat(dist*.002);
    float h=heightAt(p,lod);
    return unit(vec3(h-heightAt(p+vec2(e,0),lod),e,
                     h-heightAt(p+vec2(0,e),lod)));
}
float landShade(vec3 p,vec3 light) {
    float visibility=1.0,t=.18;
    for(int i=0;i<9;i++) {
        vec3 q=p+light*t;
        float clearance=q.y-heightAt(q.xz,.6);
        visibility=min(visibility,sat(5.0*clearance/t));
        t=t*1.85+.25;
    }
    return .20+.80*visibility;
}
`;

  window.WORLDS = [
    { id: 'asase', name: '浅い海の星', frag: `
vec3 seaSky(vec3 rd) {
    vec3 light=unit(vec3(-.5,.15,.9));
    vec3 c=skyBase(rd,vec3(.065,.092,.12),vec3(.32,.365,.39));
    c=cloudSheet(c,rd,light,vec3(.33,.37,.40),.27,.43);
    c+=vec3(.14,.135,.12)*exp(-length(rd-light)*7.0);
    vec2 q=projected(rd);
    float x=q.x+.008*sin(uT*.0025);
    // One asymmetric convex water mass. Broad folds cast dark self-shadow;
    // isolated torn spindrift belongs only to the irregular summit.
    float crest=.17+.105*smoothstep(-.65,.65,x);
    crest+=.025*sin(x*3.7+1.1)+.019*(fbm(vec2(x*13.0,2.8)+seed2(),.2)-.5);
    float v=sat(q.y/max(crest,.03));
    vec2 body=vec2(x*7.0+v*.8,v*5.0)+seed2();
    float swell=fbm(body*.6,.45),shoulder=fbm(body*.6+vec2(-.13,.10),.45);
    float lightV=sat(.42+(swell-shoulder)*4.0);
    vec3 water=mix(vec3(.022,.052,.070),vec3(.12,.20,.23),lightV);
    water*=.48+.68*swell;
    water*=1.0-.44*smoothstep(.45,.68,fbm(body+vec2(1.8,-.6),.35));
    water+=vec3(.07,.11,.12)*pow(v,4.0);
    float curl=exp(-sq((v-.95)*27.0));
    water*=1.0-.38*exp(-sq((v-.86)*15.0));
    float torn=smoothstep(.46,.66,fbm(vec2(x*48.0,v*16.0)+seed2(),.2));
    water+=vec3(.23,.28,.28)*curl*torn;
    float run=sat((crest-q.y)/.11);
    float falling=fbm(vec2(x*94.0+run*1.8,run*3.0)+seed2(),.25);
    float source=smoothstep(.56,.70,wNoise(vec2(x*38.0,7.2)+seed2()));
    float foam=smoothstep(.53,.69,falling)*source*exp(-run*2.8)*smoothstep(.58,.94,v);
    water+=vec3(.34,.40,.41)*foam;
    water=mix(water,vec3(.30,.35,.38),.09+.29*pow(v,2.0));
    water=mix(water,vec3(.14,.20,.23),1.0-smoothstep(0.0,.045,q.y));
    water+=vec3(.012,.019,.022)*(fbm(body*4.0,.3)-.5)*(1.0-v);
    float mask=edge(q.y-crest);
    c=mix(c,water,mask);
    float spray=exp(-sq((q.y-crest-.003)/.009))*torn;
    c=mix(c,vec3(.32,.37,.39),spray*.27);
    return c;
}
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 ro=eye(2.7),rd=ray(uv,-.045),light=unit(vec3(-.5,.15,.9));
    vec3 c=rd.y<0.0?vec3(0):seaSky(rd),center=vec3(1.65,.29,22.0);
    float t=1e5;
    if(rd.y<-.0001) {
        t=min(-ro.y/rd.y,15000.0);
        vec3 p=ro+rd*t;
        // Isotropic, broken capillary patches replace the long sinusoidal lanes.
        float px=groundPx(t),e=.055;
        vec2 wp=p.xz*2.8+seed2()+vec2(uT*.035,-uT*.023);
        float h=detailNoise(wp,px*2.8);
        vec2 slope=vec2(h-detailNoise(wp+vec2(e,0),px*2.8),
                        h-detailNoise(wp+vec2(0,e),px*2.8))*.24;
        vec2 fine=vec2(detailNoise(wp*3.1,px*8.7)-.5,detailNoise(wp*3.1+19.4,px*8.7)-.5);
        vec3 n=unit(vec3(slope.x+fine.x*.018,1.0,slope.y+fine.y*.018));
        vec3 reflected=seaSky(reflect(rd,n));
        float fresnel=.16+.84*pow(1.0-sat(dot(-rd,n)),5.0);
        float sand=fbm(p.xz*.45+seed2(),sat(t*.02));
        vec3 bed=vec3(.10,.115,.113)*(.7+.45*sand);
        bed*=.96+.08*detailNoise(p.xz*5.0+seed2(),px*5.0);
        c=mix(bed,reflected,fresnel);
        c*=cubeShadow(p,center,light);
        c=haze(c,vec3(.14,.20,.23),t,.0012);
    }
    return placeCube(c,ro,rd,t,center,vec3(.32,.37,.40),vec3(.075,.10,.12),light,.65);
}` },

    { id: 'koori', name: '凍った雲の星', frag: `
float iceSplit(vec2 p) {
    vec2 q=turn(.24)*p;
    float phase=q.x*.31+1.4*wNoise(q*.09+seed2());
    return abs(sin(phase));
}
float heightAt(vec2 p,float lod) {
    vec2 q=p*.065+seed2();
    float folds=1.0-abs(sin(q.x*1.5+wNoise(q*.6)*2.5));
    float split=1.0-smoothstep(.025,.16,iceSplit(p));
    return .3+1.5*folds+.6*fbm(q*2.1,.45)-.85*split;
}
const float LAND_TOP=2.4;
const float LAND_STEP=.008;
const float LAND_GAIN=.42;
` + land + `
vec3 iceSky(vec3 rd) {
    vec2 q=projected(rd);
    vec3 c=skyBase(rd,vec3(.13,.18,.23),vec3(.48,.55,.58));
    // Distant serracs occupy the opening without a uniform white horizon strip.
    for(int i=0;i<3;i++) {
        float fi=float(i),x=q.x*8.0+fi*21.0+uSeed*.01;
        float tooth=1.0-abs(2.0*fract(x*.6)-1.0);
        float ridge=.035+(2.0-fi)*.022+.055*tooth*wNoise(vec2(floor(x*.6),fi+3.0));
        ridge+=.025*wNoise(vec2(x*3.0,fi));
        vec3 ice=mix(vec3(.32,.41,.47),vec3(.18,.29,.36),fi*.28);
        vec2 facet=vec2(x*3.8+q.y*9.0,q.y*47.0)+seed2();
        facet+=vec2(wNoise(facet*.7),wNoise(facet*.7+11.0))*.8;
        ice*=.82+.27*fbm(facet,.35);
        ice+=vec3(.025,.034,.038)*exp(-max(ridge-q.y,0.0)*95.0);
        c=mix(c,ice,edge(q.y-ridge));
    }
    // The ceiling has its own inverted glacier, with an irregular underside.
    float ceiling=.19+.025*sin(q.x*5.0)+.05*fbm(vec2(q.x*6.0,7.1)+seed2(),.3);
    float cover=smoothstep(ceiling-.008,ceiling+.008,q.y);
    vec2 sheet=vec2(q.x/max(q.y+.06,.06),1.0/max(q.y+.06,.06));
    float plates=fbm(sheet*2.7+seed2(),.2);
    float flutes=abs(sin(sheet.x*12.0+plates*4.0));
    vec3 roof=mix(vec3(.042,.064,.084),vec3(.19,.235,.26),plates);
    roof*=.75+.25*flutes;
    roof+=vec3(.095,.13,.15)*exp(-max(q.y-ceiling,0.0)*22.0);
    c=mix(c,roof,cover);
    float slit=exp(-sq((q.y-ceiling+.012)*45.0));
    c+=vec3(.22,.25,.26)*slit*(.55+.45*wNoise(vec2(q.x*17.0,3)));
    return c;
}
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 ro=eye(5.7),rd=ray(uv,-.08),light=unit(vec3(-.45,.18,.8));
    vec3 c=rd.y<0.0?vec3(.32,.41,.47):iceSky(rd);
    float t=rd.y<0.0?landHit(ro,rd,420.0):420.0;
    vec2 cp=vec2(-1.8,23.0);
    vec3 center=vec3(cp.x,heightAt(cp,.046)+.24,cp.y);
    if(t<420.0) {
        vec3 p=ro+rd*t,n=landNormal(p.xz,t);
        float tex=fbm(p.xz*2.0+seed2(),sat(t*.015));
        float fissure=1.0-smoothstep(.04,.21,iceSplit(p.xz));
        vec3 albedo=mix(vec3(.17,.27,.33),vec3(.58,.63,.65),smoothstep(.22,.65,n.y));
        albedo*=.83+.23*tex;
        albedo=mix(albedo,vec3(.018,.095,.16),fissure*.85);
        albedo=groundDetail(albedo,p.xz,t,.38);
        float frost=detailNoise(p.xz*21.0,groundPx(t)*21.0);
        albedo*=.93+.14*frost;
        float diffuse=sat(dot(n,light))*landShade(p,light)*cubeShadow(p,center,light);
        c=albedo*(vec3(.23,.30,.36)+vec3(.72,.75,.72)*diffuse);
        float inside=pow(sat(dot(-rd,light)),5.0)*(1.0-n.y);
        c+=vec3(.035,.15,.20)*inside;
        c+=vec3(.23,.28,.29)*pow(sat(dot(reflect(rd,n),light)),90.0)*(1.0-fissure);
        c=haze(c,vec3(.32,.41,.47),t,.0055);
    }
    return placeCube(c,ro,rd,t,center,vec3(.40,.48,.53),vec3(.11,.18,.22),light,0.0);
}` },

    { id: 'suna', name: '砂と岩の星', frag: `
float mesaMass(vec2 p,int i) {
    vec2 center=i==0?vec2(-56,145):(i==1?vec2(17,270):(i==2?vec2(103,185):vec2(-110,360)));
    vec2 size=i==0?vec2(30,34):(i==1?vec2(30,37):(i==2?vec2(43,47):vec2(55,52)));
    vec2 q=(p-center)/size;
    if(max(abs(q.x),abs(q.y))>1.22) return 0.0;
    float erode=.055*(fbm(p*.10+seed2()+float(i)*9.0,.5)-.5);
    float r=pow(pow(abs(q.x),4.0)+pow(abs(q.y),4.0),.25)+erode;
    float cap=1.0-smoothstep(.58,1.18,r);
    return cap*(i==0?20.0:(i==1?16.0:(i==2?38.0:32.0)));
}
float heightAt(vec2 p,float lod) {
    float dune=.32*sin(p.x*.065+p.y*.07)+.19*sin(p.x*.13-p.y*.035);
    float mesa=0.0;
    for(int i=0;i<4;i++) mesa=max(mesa,mesaMass(p,i));
    return dune+mesa;
}
// Empty-space bounds keep distant mesa feet reachable without a large
// minimum step that could jump across a grazing silhouette.
float mesaStride(vec3 p,vec3 rd,float gap,float distanceV) {
    float ahead=heightAt(p.xz+rd.xz*.5,.6);
    float slope=abs(ahead-(p.y-gap))*2.0;
    float nearStep=max(gap*.65,min(.06+distanceV*.015,
                       max(gap,0.0)/max(.16,max(-rd.y,0.0)+slope*2.0+.10)));
    float base=.32*sin(p.x*.065+p.z*.07)+.19*sin(p.x*.13-p.z*.035);
    float stride=max(p.y-base,0.0)/max(.02,max(-rd.y,0.0)+.09*length(rd.xz));
    for(int i=0;i<4;i++) {
        vec2 center=i==0?vec2(-56,145):(i==1?vec2(17,270):(i==2?vec2(103,185):vec2(-110,360)));
        vec2 size=i==0?vec2(30,34):(i==1?vec2(30,37):(i==2?vec2(43,47):vec2(55,52)));
        float top=i==0?20.0:(i==1?16.0:(i==2?38.0:32.0));
        if(p.y>top+.51 && rd.y>=0.0) continue;
        float boxDistance=length(max(abs(p.xz-center)-size*1.22,vec2(0)));
        float topDistance=max(p.y-top-.51,0.0)/max(-rd.y,.0001);
        stride=min(stride,max(max(boxDistance,topDistance),nearStep));
    }
    return max(.025,stride*.95);
}
const float LAND_TOP=39.6;
const float LAND_STEP=.022;
const float LAND_GAIN=.70;
` + land.replace('t+=max(.025+t*LAND_STEP,gap*LAND_GAIN);', 't+=mesaStride(p,rd,gap,t);')
        .replace('gap<max(.002,t*pixelW()*.25)', 'gap<max(.003,t*pixelW()*.5)') + `
vec3 desertLight() {
    float x=-min(.50,.5*uRes.x/max(uRes.y,1.0)-.035);
    return unit(vec3(x,.178,1.25));
}
float mesaShade(vec3 p,vec3 light) {
    float visibility=1.0,t=.35;
    for(int i=0;i<12;i++) {
        vec3 q=p+light*t;
        visibility=min(visibility,sat(7.0*(q.y-heightAt(q.xz,.6))/t));
        t=t*1.65+.7;
    }
    return .16+.84*visibility;
}
vec3 desertSky(vec3 rd) {
    vec3 light=desertLight();
    vec3 c=mix(vec3(.53,.43,.31),vec3(.24,.31,.37),smoothstep(0.0,.36,rd.y));
    c+=vec3(.43,.39,.30)*exp(-length(rd-light)*8.0);
    c+=vec3(.65,.58,.43)*exp(-length(rd-light)*34.0);
    c=cloudSheet(c,rd,light,vec3(.42,.40,.34),.58,.35);
    vec2 q=projected(rd);
    // Distant escarpments close the gaps between the nearer mesas, with much
    // lower contrast; the visible horizon is terrain, not a bright clear strip.
    for(int i=0;i<2;i++) {
        float fi=float(i),x=q.x*5.0+fi*19.0+uSeed*.01;
        float ridge=.025-fi*.012+.035*wNoise(vec2(x,fi+3.0));
        vec3 distant=vec3(.49,.415,.315)*(.96+.04*wNoise(vec2(x*3.0,q.y*17.0)));
        c=mix(c,distant,edge(q.y-ridge));
    }
    return c+sunDisc(rd,light,.026,vec3(12.0,11.5,10.2));
}
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 ro=eye(3.5),rd=ray(uv,.015),light=desertLight();
    vec3 c=rd.y<0.0?vec3(.47,.40,.31):desertSky(rd);
    float t=rd.y<.30?landHit(ro,rd,650.0):650.0;
    vec2 cp=vec2(1.65,22.0);
    vec3 center=vec3(cp.x,heightAt(cp,.044)+.23,cp.y);
    if(t<650.0) {
        vec3 p=ro+rd*t,n=landNormal(p.xz,t);
        float grain=detailNoise(p.xz*3.1+seed2(),groundPx(t)*3.1);
        vec2 wind=turn(.9)*p.xz;
        float ripplePhase=wind.y*6.0+fbm(wind*.35+seed2(),.35)*8.0;
        float ripples=waveAA(ripplePhase,groundPx(t)*10.0);
        n=unit(n+vec3(.025,0,.032)*ripples);
        float rock=1.0-smoothstep(.60,.94,n.y);
        float strata=.73+.40*detailNoise(vec2(p.y*1.6+wNoise(p.xz*.09)*.6,3.0),t*pixelW()*2.0);
        vec3 sand=groundDetail(vec3(.43,.30,.175)*(.84+.26*grain),p.xz,t,.85);
        vec3 stone=vec3(.20,.155,.115)*strata;
        float shadow=mesaShade(p,light)*cubeShadow(p,center,light);
        c=mix(sand,stone,rock)*(vec3(.13,.17,.21)+vec3(1.85,1.43,.90)*sat(dot(n,light))*shadow);
        c+=vec3(.042,.030,.018)*pow(sat(dot(n,unit(light-rd))),26.0)*(1.0-rock);
        // Low drifting dust, stretched along the ground, with no glitter particles.
        float dust=fbm(vec2(p.x*.13-uT*.012,p.z*.9)+seed2(),.65);
        c=mix(c,vec3(.39,.31,.22),.13*smoothstep(.4,.75,dust)*exp(-abs(p.y)*.15));
        float back=pow(sat(dot(rd,light)),18.0);
        float rim=pow(1.0-sat(dot(n,-rd)),4.0)*sat(n.y+.15)*max(shadow,.35);
        rim*=smoothstep(3.0,10.0,p.y)*(.30+.70*rock);
        c+=vec3(.38,.29,.17)*rim;
        c=haze(c,mix(vec3(.47,.40,.31),vec3(.78,.67,.48),back*.58),t,.0019);
        c+=vec3(.09,.073,.047)*back*(1.0-exp(-t*.006));
    }
    return placeCube(c,ro,rd,t,center,vec3(.53,.46,.35),vec3(.16,.10,.055),light,0.0);
}` },

    { id: 'wa', name: '輪の星', frag: `
float heightAt(vec2 p,float lod) {
    return .38*sin(p.x*.045+p.y*.027)+.25*fbm(p*.12+seed2(),.45);
}
const float LAND_TOP=.64;
const float LAND_STEP=.006;
const float LAND_GAIN=1.8;
` + land + `
vec3 ringSky(vec3 rd) {
    vec3 c=skyBase(rd,vec3(.035,.047,.086),vec3(.225,.17,.18));
    vec2 q=projected(rd);
    // An apparent ellipse fitted to both formats. Its highest outside edge is
    // 5% below the top, inside edge 17%; the central text band stays open.
    float span=max(.22,.47*uRes.x/max(uRes.y,1.0));
    float nx=q.x/span;
    float curve=mix(4.0,2.0,smoothstep(.65,1.4,uRes.x/max(uRes.y,1.0)));
    float arch=sqrt(max(0.0,1.0-pow(abs(nx),curve)));
    float outer=sqrt(pow(abs(nx),curve)+sq(q.y/.629));
    float inner=sqrt(pow(abs(nx),curve)+sq(q.y/.511));
    float gx=curve*pow(abs(nx),curve-1.0)/max(span,.01);
    float go=max(length(vec2(gx,2.0*q.y/sq(.629))),.001);
    float gi=max(length(vec2(gx,2.0*q.y/sq(.511))),.001);
    float band=edge((outer*outer-1.0)/go)*(1.0-edge((inner*inner-1.0)/gi));
    float thickness=.118*max(arch,.015);
    float radial=(q.y-.57*arch)/thickness+.5;
    float aa=pixelW()*(1.0+.57*gx/max(arch,.025))/thickness;
    float gaps=1.0-.94*exp(-sq((radial-.31)/max(.014,aa)))*min(1.0,.014/max(aa,.001));
    gaps*=1.0-.75*exp(-sq((radial-.72)/max(.009,aa)))*min(1.0,.009/max(aa,.001));
    float lines=.79+.09*waveAA(radial*115.0,aa*115.0)+.045*waveAA(radial*271.0,aa*271.0);
    vec3 material=mix(vec3(.38,.28,.19),vec3(.66,.53,.36),sat(radial));
    material*=.82+.24*detailNoise(vec2(radial*34.0,nx*2.0)+seed2(),aa*34.0);
    // The planet's round umbra removes ring coverage, revealing unmodified sky.
    float shadowY=.57*sqrt(1.0-pow(.47,curve));
    float shadowR=mix(.075,.12,smoothstep(.6,1.4,uRes.x/max(uRes.y,1.0)));
    float umbra=length(q-vec2(span*.47,shadowY));
    float lit=smoothstep(shadowR-.012,shadowR+.016,umbra);
    float atmosphere=smoothstep(-.004,.045,q.y);
    c=mix(c,material*lines,band*gaps*lit*atmosphere*.85);
    c+=stars(q,.13)*smoothstep(.02,.25,rd.y)*(1.0-band*gaps*lit);
    float hills=.004+.012*fbm(vec2(q.x*14.0,2.0)+seed2(),.5);
    c=mix(c,vec3(.145,.112,.125),edge(q.y-hills));
    return c;
}
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 ro=eye(2.7),rd=ray(uv,-.18),light=unit(vec3(-.50,.045,-.78));
    vec3 c=rd.y<0.0?vec3(.225,.17,.18):ringSky(rd);
    float t=rd.y<0.0?landHit(ro,rd,500.0):500.0;
    vec2 cp=vec2(-1.7,22.0);
    vec3 center=vec3(cp.x,heightAt(cp,.044)+.25,cp.y);
    if(t<500.0) {
        vec3 p=ro+rd*t,n=landNormal(p.xz,t);
        float grit=fbm(p.xz*1.7+seed2(),sat(t*.025));
        float seams=(1.0-smoothstep(.015,.07,cells(p.xz*.65+seed2()).y))*(1.0-smoothstep(.06,.4,groundPx(t)));
        vec3 albedo=vec3(.16,.135,.12)*(.7+.5*grit)*(1.0-.22*seams*exp(-t*.03));
        albedo=groundDetail(albedo,p.xz,t,1.0);
        c=albedo*(vec3(.30,.29,.40)+vec3(.72,.39,.22)*sat(dot(n,light))*cubeShadow(p,center,light));
        c=haze(c,vec3(.225,.17,.18),t,.004);
    }
    return placeCube(c,ro,rd,t,center,vec3(.27,.22,.28),vec3(.055,.04,.035),light,0.0);
}` },

    { id: 'yoru', name: '黒い太陽の星', frag: `
vec3 holeBackground(vec3 rd) {
    return skyBase(rd,vec3(.0008,.0013,.0028),vec3(.005,.007,.011))
        +starLayer(projected(rd),87.0,.10,1.8)+starLayer(projected(rd)+7.0,39.0,.06,3.0);
}
vec3 holeDisk(vec3 p,vec3 rd) {
    float r=length(p),x=(r-2.8)/6.2;
    if(x<0.0 || x>1.0) return vec3(0);
    vec3 bn=unit(vec3(-.208,.978,.05));
    vec3 ax=unit(cross(bn,vec3(0,0,1))),ay=cross(bn,ax);
    float angle=atan(dot(p,ay),dot(p,ax));
    float spin=.10*sin(uT*.012)/pow(max(r,1.0),1.5);
    vec2 orbit=vec2(cos(angle-spin),sin(angle-spin));
    float turb=fbm(orbit*3.2+vec2(r*1.8,r*.7)+seed2(),.45);
    float den=smoothstep(0.0,.10,x)*pow(max(1.0-x,0.0),1.4)*(.55+.9*turb);
    float dop=1.0+.3*dot(unit(cross(bn,p)),-rd);
    vec3 tint=mix(vec3(1.0,.85,.62),vec3(1.0,.39,.13),smoothstep(0.0,.9,x));
    return tint*den*(9.5/(1.0+r*.22))*dop*dop*dop;
}
vec3 holeSky(vec3 rd) {
    // Same Schwarzschild acceleration and disk-plane crossing as bgFS.
    // Distant stars stay screen-stable; only the emitting disk is ray-bent.
    // Units are Schwarzschild radii; the small angular region alone is traced.
    float offsetX=min(.54,.5*uRes.x/max(uRes.y,1.0)-.015);
    vec3 center=vec3(offsetX,.31,1.25)*22.0;
    float tc=dot(center,rd),b=length(center-rd*tc);
    if(b>11.5 || tc<0.0) return holeBackground(rd);
    vec3 x=rd*max(tc-16.0,0.0)-center,v=rd;
    vec3 hh=cross(x,v);float h2=dot(hh,hh);
    vec3 bn=unit(vec3(-.208,.978,.05)),radiance=vec3(0);
    float previous=dot(x,bn),transmission=1.0;
    bool eaten=false,escaped=false;
    for(int i=0;i<68;i++) {
        float r2=max(dot(x,x),.001),r=sqrt(r2);
        if(r<1.0) { eaten=true; break; }
        if(r>18.0 && dot(x,v)>0.0) { escaped=true; break; }
        float dt=clamp((r-.9)*.22,.045,1.8);
        vec3 acceleration=-1.5*h2*x/(r2*r2*r);
        v+=acceleration*dt;
        vec3 next=x+v*dt;
        float plane=dot(next,bn);
        if(previous*plane<0.0) {
            vec3 crossing=mix(x,next,previous/(previous-plane));
            vec3 emission=holeDisk(crossing,unit(v));
            radiance+=transmission*emission;
            transmission*=exp(-dot(emission,vec3(.3))*.9);
        }
        previous=plane;x=next;
    }
    if(!eaten && escaped) radiance+=transmission*holeBackground(rd)*smoothstep(3.0,4.4,b);
    return radiance;
}
float basaltHit(vec3 ro,vec3 rd,float limit,out vec3 color) {
    float startT=max(0.0,(ro.y-.85)/max(-rd.y,.0001));
    vec2 start=(ro+rd*startT).xz;
    vec2 cell=floor(start/7.0),direction=rd.xz;
    vec2 stepV=vec2(direction.x<0.0?-1.0:1.0,direction.y<0.0?-1.0:1.0);
    vec2 invDir=1.0/max(abs(direction),vec2(.00001));
    vec2 boundary=(cell+.5+.5*stepV)*7.0;
    vec2 nextT=(boundary-start)*stepV*invDir+startT;
    vec2 deltaT=7.0*invDir;
    float best=limit;color=vec3(0);
    for(int i=0;i<18;i++) {
        vec2 id=cell;
        float rnd=h12(id+seed2());
        if(rnd>.80) {
            vec2 pos=(id+.22+.56*h22(id+seed2()+3.0))*7.0;
            vec3 size=vec3(.35+rnd*.70,.28+rnd*.62,.45+rnd*.55);
            vec3 center=vec3(pos.x,-.10,pos.y);
            vec3 o=(ro-center)/size,d=rd/size;
            float a=dot(d,d),b=dot(o,d),disc=b*b-a*(dot(o,o)-1.0);
            if(disc>0.0) {
                float t=(-b-sqrt(disc))/a,leave=(-b+sqrt(disc))/a;
                vec3 cutNormal=vec3(0);
                // Oblique fracture planes clip the round bound into angular rock.
                for(int k=0;k<3;k++) {
                    float fk=float(k);
                    vec3 cn=k==0?vec3(.35,1.0,.15):(k==1?vec3(-.85,.45,.3):vec3(.2,.55,-1.0));
                    float den=dot(d,cn),level=.56+.12*h12(id+fk*13.0);
                    if(abs(den)>.00001) {
                        float cut=(level-dot(o,cn))/den;
                        if(den<0.0 && cut>t) { t=cut;cutNormal=cn; }
                        if(den>0.0) leave=min(leave,cut);
                    } else if(dot(o,cn)>level) leave=-1.0;
                }
                vec3 hit=ro+rd*t;
                if(t>0.0 && t<leave && t<best && hit.y>0.0) {
                    best=t;
                    vec3 n=dot(cutNormal,cutNormal)>.01?unit(cutNormal/size):unit((hit-center)/(size*size));
                    n=unit(n+(vec3(wNoise(hit.xz*5.0),0,wNoise(hit.xz*5.0+7.0))-.25)*.15);
                    float facets=.7+.3*wNoise(hit.xz*6.0+seed2());
                    color=vec3(.004,.006,.008)*facets;
                    color+=vec3(.022,.017,.011)*sat(dot(n,unit(vec3(min(.54,.5*uRes.x/max(uRes.y,1.0)-.015),.31,1.25))));
                    color+=vec3(.015,.018,.022)*pow(1.0-sat(dot(n,-rd)),4.0);
                }
            }
        }
            if(min(nextT.x,nextT.y)>best) break;
        if(nextT.x<nextT.y) { cell.x+=stepV.x;nextT.x+=deltaT.x; }
        else { cell.y+=stepV.y;nextT.y+=deltaT.y; }
    }
    return best;
}
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 ro=eye(2.7),rd=ray(uv,-.11),light=unit(vec3(min(.54,.5*uRes.x/max(uRes.y,1.0)-.015),.31,1.25));
    vec3 c=holeSky(rd),center=vec3(-1.7,.28,22.0);
    float t=1e5;
    if(rd.y<-.0001) {
        t=min(-ro.y/rd.y,12000.0);
        vec3 p=ro+rd*t,n=waterNormal(p.xz,t,.35);
        float fresnel=.035+.965*pow(1.0-sat(dot(-rd,n)),5.0);
        c=vec3(.004,.007,.010)+holeSky(reflect(rd,n))*fresnel;
        vec3 basalt=vec3(0);
        if(t<180.0) {
            float rockT=basaltHit(ro,rd,t,basalt);
            if(rockT<t) { c=basalt;t=rockT; }
        }
        c*=cubeShadow(p,center,light);
        c=haze(c,vec3(.005,.007,.011),t,.00065);
    }
    return placeCube(c,ro,rd,t,center,vec3(.16,.12,.09),vec3(.007,.009,.013),light,.8);
}` },

    { id: 'futatsu', name: '二つの夕日の星', frag: `
float dunePhase(vec2 p) {
    return p.y*.021+.11*sin(p.x*.095)+.025*wNoise(p*.04+seed2());
}
float foreRidge(vec2 p) {
    return p.y-(14.0+4.5*sin(p.x*.22)+p.x*.22);
}
float heightAt(vec2 p,float lod) {
    float f=fract(dunePhase(p)+.26);
    float distant=2.35*pow(min(f/.76,(1.0-f)/.24),1.25);
    float d=foreRidge(p);
    // A sinuous foreground knife-edge, with a long windward and short slip face.
    float foreground=2.8*pow(max(0.0,1.0-abs(d)/(d<0.0?9.0:18.0)),1.6);
    return max(distant,foreground)+.06*wNoise(p*.16+seed2());
}
const float LAND_TOP=2.87;
const float LAND_STEP=.014;
const float LAND_GAIN=1.1;
` + land + `
vec3 twinSky(vec3 rd) {
    vec3 warm=unit(vec3(min(.45,.5*uRes.x/max(uRes.y,1.0)-.075),.050,1.25));
    vec3 cool=unit(vec3(min(.68,.5*uRes.x/max(uRes.y,1.0)+.005),.086,1.25));
    vec3 c=skyBase(rd,vec3(.055,.067,.12),vec3(.45,.225,.12));
    c+=vec3(.21,.065,.016)*exp(-length(rd-warm)*5.0);
    c+=vec3(.025,.045,.075)*exp(-length(rd-cool)*12.0);
    c=cloudSheet(c,rd,warm,vec3(.32,.19,.15),.62,.46);
    c+=sunDisc(rd,warm,.042,vec3(7.0,2.9,.95));
    c+=sunDisc(rd,cool,.018,vec3(5.0,7.5,11.0));
    return c;
}
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 ro=eye(4.0),rd=ray(uv,-.02);
    vec3 warm=unit(vec3(min(.45,.5*uRes.x/max(uRes.y,1.0)-.075),.050,1.25));
    vec3 cool=unit(vec3(min(.68,.5*uRes.x/max(uRes.y,1.0)+.005),.086,1.25));
    float t=rd.y<0.0?landHit(ro,rd,550.0):550.0;
    vec3 c=rd.y<0.0?vec3(.39,.23,.18):twinSky(rd);
    vec2 cp=vec2(1.7,22.0);
    vec3 center=vec3(cp.x,heightAt(cp,.044)+.22,cp.y);
    if(t<550.0) {
        vec3 p=ro+rd*t,n=landNormal(p.xz,t);
        vec2 wind=turn(.37)*p.xz;
        float ripple=waveAA(wind.x*7.0+wNoise(p.xz*.35)*5.0,groundPx(t)*11.0);
        n=unit(n+vec3(.08,0,-.03)*ripple);
        float sw=landShade(p,warm)*cubeShadow(p,center,warm);
        float sc=landShade(p,cool)*cubeShadow(p,center,cool);
        vec3 albedo=groundDetail(vec3(.34,.24,.16)*(.88+.22*fbm(p.xz*2.0+seed2(),sat(t*.02))),p.xz,t,.55);
        float slip=1.0-smoothstep(.94,.997,n.y);
        c=albedo*(vec3(.09,.10,.15)+vec3(1.65,.69,.22)*sat(dot(n,warm))*sw
                    +vec3(.30,.48,.77)*(sat(dot(n,cool))*sc+.14*slip));
        float f=fract(dunePhase(p.xz)+.26);
        float crest=exp(-sq((f-.76)/max(.006,groundPx(t)*.025)));
        crest=max(crest,exp(-sq(foreRidge(p.xz)/max(.12,groundPx(t)))));
        c+=vec3(.16,.055,.010)*crest*(.4+.6*sw)*(1.0-smoothstep(100.0,240.0,t));
        c+=vec3(.004,.008,.015)*slip*(1.0-sw*.65);
        c*=1.0+.06*ripple;
        c=haze(c,vec3(.39,.23,.18),t,.004);
    }
    return placeCube(c,ro,rd,t,center,vec3(.43,.26,.23),vec3(.11,.065,.035),warm,0.0);
}` },

    { id: 'kagami', name: '塩の鏡の星', frag: `
// skyFS.milky's volume noise and wavelength-dependent dust extinction.
// Four bounded octaves (two for broad warping); unresolved grain is averaged.
float galHash(vec3 p) {
    p=fract(p*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
}
float galNoise(vec3 p) {
    vec3 i=floor(p),f=fract(p);
    f=f*f*f*(f*(f*6.0-15.0)+10.0);
    return mix(mix(mix(galHash(i),galHash(i+vec3(1,0,0)),f.x),
                   mix(galHash(i+vec3(0,1,0)),galHash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(galHash(i+vec3(0,0,1)),galHash(i+vec3(1,0,1)),f.x),
                   mix(galHash(i+vec3(0,1,1)),galHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float galFbm(vec3 p,float scale) {
    float a=scale<3.0?.66667:.53333,v=0.0,px=pixelW()*scale*1.8;
    for(int i=0;i<4;i++) {
        if(i>=2 && scale<3.0) break;
        if(px<1.2) v+=a*mix(galNoise(p),.5,smoothstep(.35,1.2,px));
        else v+=a*.5;
        p=mat3(0,.8,.6,-.8,.36,-.48,-.6,-.48,.64)*p*2.03+7.1;
        a*=.5;px*=2.03;
    }
    return v;
}
float galGrain(vec3 p,float scale) {
    float px=pixelW()*scale*1.8;
    if(px>=1.2) return .5;
    return mix(galNoise(p),.5,smoothstep(.35,1.2,px));
}
vec3 mirrorSky(vec3 rd) {
    vec2 q=projected(rd);
    // A broad, shallow arc crossing the left horizon at about 27 degrees.
    float bend=.28+.51*q.x-.055*q.x*q.x;
    vec3 d=unit(vec3(1.0,(q.x-.24)*1.35,(q.y-bend)*1.65));
    float l=atan(d.y,d.x),b=atan(d.z,length(d.xy)),al=abs(l);
    float core=exp(-al*al/.62);
    vec3 seed=vec3(seed2(),uSeed*.023);
    vec3 w=vec3(galFbm(d*2.4+11.0+seed,2.4),galFbm(d*2.4+31.0+seed,2.4),
                galFbm(d*2.4+51.0+seed,2.4))-.5;
    float bb=b+w.x*.07;
    float thin=exp(-pow(abs(bb)/mix(.060,.105,core),1.35));
    float thick=exp(-abs(bb)/mix(.17,.25,core));
    float bulge=exp(-sqrt(al*al/.050+bb*bb/.0125)*1.15);
    float variation=.55+.9*smoothstep(.30,.72,galFbm(d*6.0+w*1.2+3.0+seed,6.0));
    float band=(thin*(.42+core)+thick*(.12+.34*core))*variation+bulge*1.15;
    vec3 cloud=vec3(d.xy,d.z*2.1);
    float n1=galFbm(cloud*4.6+w*2.6+vec3(4.2,1,9)+seed,9.7);
    float n2=galFbm(cloud*11.0+w*3.4+vec3(1,6,2)+seed,23.1);
    float mid=exp(-pow(abs(bb+.018+.05*w.y)/mix(.045,.085,core),1.7));
    float wide=exp(-abs(bb)/.13);
    float od=mid*smoothstep(.33,.70,n1*.72+n2*.28)*3.6
            +wide*smoothstep(.50,.76,n1*.5+n2*.5)*2.6;
    vec3 tint=mix(vec3(.56,.66,.95),vec3(1,.80,.58),sat(core*.95+bulge*.5));
    vec3 milky=tint*band*.125*exp(-od*vec3(.80,1.08,1.42));
    float grain=galGrain(d*330.0,330.0)*galGrain(d*210.0+5.0,210.0)
                +.6*galGrain(d*620.0,620.0)*galGrain(d*480.0,480.0);
    milky*=.62+1.05*grain;
    float hii=smoothstep(.66,.84,galFbm(d*15.0+40.0+seed,15.0))*exp(-bb*bb/.004);
    milky+=vec3(.15,.026,.044)*hii*(.35+.8*core)*exp(-od*.5);
    vec3 c=vec3(.003,.005,.011)+milky;
    c+=stars(q,.64)*exp(-od*.65);
    c+=starLayer(q+31.7,265.0,.26*sat(band),1.5)*exp(-od);
    c+=vec3(.002,.004,.008)*exp(-abs(q.y)*95.0);
    float ridge=.001+.004*ridgeLine(q.x*27.0+uSeed*.01,7.0);
    c=mix(c,vec3(.0015,.0025,.004),edge(q.y-ridge));
    return c;
}
float mirrorRim(vec3 hit,vec3 center,vec3 n,float t) {
    vec3 p=transpose(cubeBasis())*(hit-center),ln=abs(transpose(cubeBasis())*n);
    vec2 face=ln.x>.5?p.zy:(ln.y>.5?p.xz:p.xy);
    float aa=max(.001,t*pixelW()*.35);
    return smoothstep(.323-aa,.338,max(abs(face.x),abs(face.y)));
}
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 ro=eye(.95),rd=ray(uv,0.0),light=unit(vec3(-.15,.45,1));
    vec3 c=mirrorSky(vec3(rd.x,abs(rd.y),rd.z)),center=vec3(1.7,.29,22.0);
    float t=1e5;
    if(rd.y<-.0001) {
        t=min(-ro.y/rd.y,20000.0);
        vec3 p=ro+rd*t;
        // Very low polygonal salt ridges, only in the nearest few metres.
        float nearV=1.0-smoothstep(9.0,22.0,t);
        float px=groundPx(t),boundary=cells(p.xz*.48+seed2()).y;
        float aa=max(.003,px*.48);
        float crust=1.0-smoothstep(.009,.009+aa,boundary);
        float rim=exp(-sq((boundary-.018)/max(.005,aa)));
        c=mix(c,vec3(.038,.048,.065),crust*nearV*.065);
        c+=vec3(.012,.016,.023)*rim*nearV*.08;
    }
    c+=vec3(.0015,.002,.003)*exp(-abs(rd.y)*320.0);
    c=placeCube(c,ro,rd,t,center,vec3(.22,.28,.39),vec3(.025,.035,.055),light,.97);
    vec3 n=vec3(0);
    float hit=boxHit(ro,rd,center,n);
    if(hit<t) c+=vec3(.09,.12,.17)*mirrorRim(ro+rd*hit,center,n,hit);
    else if(rd.y<-.0001) {
        vec3 re=vec3(ro.x,-ro.y,ro.z),rr=vec3(rd.x,-rd.y,rd.z);
        float rt=boxHit(re,rr,center,n);
        if(rt<1e5 && re.y+rr.y*rt>=0.0)
            c+=vec3(.09,.12,.17)*mirrorRim(re+rr*rt,center,n,rt)*.97;
    }
    return c;
}` },

    { id: 'tasogare', name: '永遠の夕暮れの星', frag: `
vec3 dwarfSky(vec2 uv) {
    vec3 c=mix(vec3(.20,.067,.035),vec3(.024,.011,.022),smoothstep(-.12,.52,uv.y));
    float offsetX=min(.42,.5*uRes.x/max(uRes.y,1.0)-.025);
    float mx=offsetX*9.0+uSeed*.013;
    float shoulder=-.09+.10*ridgeLine(mx,3.0)+.022*ridgeLine(mx*3.1,17.0);
    shoulder+=.014*ridgeLine(mx*8.7,27.0)+.007*ridgeLine(mx*19.3,8.0);
    vec2 p=(uv-vec2(offsetX,shoulder+.095))/.19;
    float r2=dot(p,p);
    if(r2<1.03) {
        float mu=sqrt(max(0.0,1.0-r2));
        vec2 surface=p*5.0+vec2(mu*2.0,0)+seed2();
        float granules=fbm(surface*5.0,.22);
        float spots=smoothstep(.57,.72,fbm(surface,.1));
        spots*=1.0-smoothstep(.55,.95,sqrt(max(r2,0.0)));
        float limb=.24+.76*pow(mu,.65);
        vec3 star=vec3(3.7,.78,.27)*limb*(.84+.18*granules)*(1.0-.83*spots);
        c=mix(c,star,edge((sqrt(max(r2,0.0))-1.0)*.19));
    }
    return c;
}
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 c=dwarfSky(uv);
    // Four angular ridges; mist lies horizontally in valleys instead of tracing
    // every summit (which made the original mountains look like rounded clouds).
    for(int i=0;i<4;i++) {
        float fi=float(i),x=uv.x*(9.0+fi*2.5)+fi*19.0+uSeed*.013;
        float ridge=-.09-fi*.047+.10*ridgeLine(x,fi+3.0);
        ridge+=.022*ridgeLine(x*3.1,fi+17.0)+.014*ridgeLine(x*8.7,fi+27.0);
        ridge+=.007*ridgeLine(x*19.3,fi+8.0);
        float slope=ridgeLine(x+.035,fi+3.0)-ridgeLine(x-.035,fi+3.0);
        vec3 mountain=mix(vec3(.105,.035,.028),vec3(.005,.004,.007),fi/3.0);
        float rockFace=fbm(vec2(x*1.7,uv.y*28.0)+seed2(),.4);
        mountain*=.66+.45*rockFace+.14*sat(.5+slope*5.0);
        float valley=-.12-fi*.048;
        float mist=exp(-sq((uv.y-valley)/.023))*(.65-.13*fi);
        mountain=mix(mountain,vec3(.17,.061,.042),mist);
        c=mix(c,mountain,edge(uv.y-ridge));
    }
    vec3 ro=eye(2.7),rd=ray(uv,-.12),light=unit(vec3(min(.42,.5*uRes.x/max(uRes.y,1.0)-.025),.20,1.25));
    vec3 center=vec3(1.7,.27,21.0);
    float t=1e5;
    if(rd.y<-.0001) {
        t=-ro.y/rd.y;
        vec3 p=ro+rd*t;
        float tex=fbm(p.xz*.8+seed2(),sat(t*.02));
        float cracks=cells(p.xz*.72+seed2()).y;
        float seam=(1.0-smoothstep(.008,.025+groundPx(t)*.3,cracks))*(1.0-smoothstep(.10,.45,groundPx(t)));
        vec3 ground=vec3(.018,.009,.011)*(.50+.9*tex)*(1.0-seam*.18);
        ground=groundDetail(ground,p.xz,t,1.0);
        vec3 n=unit(vec3((wNoise(p.xz*2.0)-.5)*.7,1.0,(wNoise(p.xz*2.0+4.0)-.5)*.7));
        ground+=vec3(.015,.0035,.0015)*pow(sat(dot(n,unit(light-rd))),18.0)*(1.0-seam);
        ground*=cubeShadow(p,center,light);
        c=mix(c,ground,1.0-smoothstep(26.0,52.0,t));
    }
    return placeCube(c,ro,rd,t,center,vec3(.28,.075,.04),vec3(.013,.008,.01),light,0.0);
}` },

    { id: 'seidan', name: '夜のない夜の星', frag: `
float heightAt(vec2 p,float lod) {
    vec2 q=turn(-.22)*p;
    float phase=q.x*.25+1.9*wNoise(q*.065+seed2());
    float ridge=pow(1.0-abs(sin(phase)),3.0);
    return .3*sin(p.x*.075+p.y*.04)+.32*wNoise(p*.045+seed2())+ridge*.13*(1.0-smoothstep(40.0,105.0,p.y));
}
const float LAND_TOP=.79;
const float LAND_STEP=.0065;
const float LAND_GAIN=2.2;
` + land + `
vec3 clusterSky(vec3 rd) {
    vec2 q=projected(rd),p=q-vec2(.105,.57);
    float r=length(p);
    float density=1.0/(1.0+sq(r/.26));
    float core=exp(-sq(r/.09));
    vec3 c=skyBase(rd,vec3(.0013,.0027,.006),vec3(.007,.013,.024));
    c+=vec3(.013,.021,.037)*density+vec3(.030,.028,.023)*core;
    c+=stars(q,.34);
    c+=starLayer(q+3.1,105.0,.56*density,6.0);
    c+=starLayer(q+17.9,230.0,.85*density,5.0);
    c+=starLayer(q+63.4,430.0,.95*density,3.2);
    c+=starLayer(q+81.2,670.0,.75*exp(-sq(r/.19)),2.5);
    for(int i=0;i<3;i++) {
        float fi=float(i),x=q.x*(7.0+fi*2.0)+fi*17.0+uSeed*.03;
        float ridge=.018+(2.0-fi)*.018+.048*ridgeLine(x,11.0+fi);
        ridge+=.014*ridgeLine(x*4.0,2.0+fi);
        vec3 snow=mix(vec3(.044,.054,.068),vec3(.027,.036,.047),fi*.4);
        snow*=.8+.3*ridgeLine(x+.08,11.0+fi);
        snow+=vec3(.012,.015,.018)*exp(-max(ridge-q.y,0.0)*200.0);
        c=mix(c,snow,edge(q.y-ridge));
    }
    return c;
}
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 ro=eye(2.7),rd=ray(uv,-.23),light=unit(vec3(.08,.5,1));
    vec3 c=rd.y<0.0?vec3(.039,.048,.062):clusterSky(rd);
    float t=rd.y<0.0?landHit(ro,rd,600.0):600.0;
    vec2 cp=vec2(-1.55,22.0);
    vec3 center=vec3(cp.x,heightAt(cp,.044)+.24,cp.y);
    if(t<600.0) {
        vec3 p=ro+rd*t,n=landNormal(p.xz,t);
        float sastrugi=waveAA(p.x*8.0+wNoise(p.xz*.35)*5.0,groundPx(t)*10.0);
        n=unit(n+vec3(.04,0,.01)*sastrugi);
        float snow=fbm(p.xz*3.0+seed2(),sat(t*.025));
        vec3 albedo=vec3(.64,.68,.72)*(.87+.19*snow);
        float shade=landShade(p,light)*cubeShadow(p,center,light);
        c=albedo*(vec3(.029,.036,.048)+vec3(.095,.108,.13)*sat(dot(n,light))*shade);
        c*=.88+.12*smoothstep(.0,.85,n.y);
        c+=vec3(.020,.025,.032)*pow(sat(dot(n,unit(light-rd))),36.0);
        vec2 cg=p.xz*3.0+seed2(),ci=floor(cg);
        vec2 cd=fract(cg)-(.18+.64*h22(ci+17.0));
        float cw=max(.035,groundPx(t)*2.1);
        float crystal=exp(-dot(cd,cd)/(cw*cw))*sq(.035/cw)*step(.91,h12(ci));
        c+=vec3(.85,.94,1.1)*crystal*(1.0-smoothstep(22.0,48.0,t))*shade;
        c=haze(c,vec3(.039,.048,.062),t,.004);
    }
    return placeCube(c,ro,rd,t,center,vec3(.17,.24,.35),vec3(.08,.12,.18),light,0.0);
}` },

    { id: 'hashira', name: '霧の柱の星', frag: `
vec3 world(vec2 uv) {
    uv=framing(uv);
    vec3 ro=eye(4.0),rd=ray(uv,-.09),light=unit(vec3(-.3,.2,1));
    vec3 c=skyBase(rd,vec3(.27,.32,.34),vec3(.66,.54,.38));
    c=cloudSheet(c,rd,light,vec3(.57,.53,.44),.58,.36);
    c+=vec3(.18,.13,.065)*exp(-length(rd-light)*8.0);
    // Four depth layers, three neighbouring towers per layer. Every tower is
    // a tapered solid with a crown, a lit cylindrical face and erosion strata.
    // Fixed depth ordering avoids per-pixel sorting and large 3D march budgets.
    for(int layer=0;layer<4;layer++) {
        float fl=float(layer),spacing=.15+fl*.13;
        float parallax=.0015*fl*sin(uT*.003);
        float shifted=uv.x+parallax;
        float cell=floor(shifted/spacing);
        for(int j=-1;j<=1;j++) {
            float id=cell+float(j);
            vec2 key=vec2(id,fl*17.0)+seed2();
            float rnd=h12(key);
            float cx=(id+.18+.64*rnd)*spacing;
            float top=.025+fl*.07+h12(key+9.0)*(.09+fl*.035);
            if(layer==3 && (id==-1.0 || id==0.0)) {
                top=.69+.16*rnd;
                cx=sign(id+.5)*min(.29,.32*uRes.x/max(uRes.y,1.0))+.015*(rnd-.5);
            }
            float base=-.15-fl*.055;
            float vertical=sat((uv.y-base)/max(top-base,.01));
            float width=(.013+fl*.010)*(.65+.6*h12(key+21.0));
            cx+=(vertical-.3)*(.035*(rnd-.5))*(1.0+fl*.4);
            width*=1.15-.40*vertical;
            float erosion=wNoise(vec2(uv.y*40.0+id*11.0,fl+uSeed*.02));
            width*=.80+.25*erosion;
            width*=1.0-.24*exp(-sq((vertical-(.30+.3*rnd))/.11));
            width*=1.0-.10*smoothstep(.57,.59,vertical);
            width+=.0025*(ridgeLine(uv.y*57.0+id*7.0,fl+8.0)-.5);
            float dx=(shifted-cx)/max(width,.001);
            float crown=top-.009*sq(dx)+.004*wNoise(vec2(dx*5.0+id*17.0,fl));
            float silhouette=edge(abs(shifted-cx)-width)*edge(uv.y-crown);
            silhouette*=smoothstep(base-.03,base+.055,uv.y);
            if(silhouette<=0.0) continue;
            float face=sqrt(max(0.0,1.0-min(dx*dx,1.0)));
            float diffuse=sat(-dx*.65+face*.43);
            float strata=.77+.26*fbm(vec2(uv.y*19.0+dx*.34,id*7.0+fl)+seed2(),.4);
            float groove=.73+.27*fbm(vec2(dx*7.0+uv.y*1.4+id*7.0,uv.y*8.0)+seed2(),.35);
            float crack=abs(dx-(rnd-.5)*.7-.10*wNoise(vec2(uv.y*23.0,id)));
            groove*=1.0-.48*(1.0-smoothstep(.012,.035,crack))*smoothstep(.3,.5,vertical);
            vec3 stone=vec3(.18,.155,.125)*strata*groove*(.35+.9*diffuse);
            float fog=sat(.83-fl*.18+(.30*(1.0-vertical)));
            stone=mix(stone,vec3(.54,.49,.40),fog);
            c=mix(c,stone,silhouette);
        }
    }
    // Perspective billows roll across the abyss; each crest has a lit shoulder
    // and an occluded trough, rather than a single blurred horizontal band.
    float fogTop=-.14+.018*fbm(vec2(uv.x*8.0,uT*.002)+seed2(),.3);
    float cloudMask=1.0-smoothstep(fogTop-.075,fogTop+.018,uv.y);
    vec2 cloudP=vec2(uv.x,max(-uv.y-.11,.005));
    cloudP=vec2(cloudP.x/max(cloudP.y,.035)*.65,log(max(cloudP.y,.035))*3.0);
    cloudP+=vec2(wNoise(cloudP*.6),wNoise(cloudP*.6+13.0))*1.3;
    cloudP+=seed2()+vec2(uT*.0007,0);
    float billows=fbm(cloudP,.3),shoulder=fbm(cloudP+vec2(-.10,.07),.4);
    float cloudLight=sat(.5+(billows-shoulder)*3.8);
    vec3 sea=mix(vec3(.24,.26,.26),vec3(.59,.56,.48),cloudLight)*(.60+.70*billows);
    c=mix(c,sea,cloudMask*.97);
    // Dark viewing ledge; the tiny cube is grounded above the cloud abyss.
    float shelf=-.32+.025*sin(uv.x*4.0)+.012*wNoise(vec2(uv.x*28.0,4.0)+seed2());
    float shelfMask=edge(uv.y-shelf);
    vec3 center=vec3(1.55,.26,21.0);
    float t=1e5;
    if(rd.y<-.0001) {
        float planeT=-ro.y/rd.y;
        vec3 p=ro+rd*planeT;
        float tex=fbm(p.xz*2.0+seed2(),.2);
        vec3 rock=groundDetail(vec3(.11,.095,.075)*(.55+.55*tex),p.xz,planeT,1.0);
        float joints=cells(p.xz*.55+seed2()).y;
        rock*=.65+.35*smoothstep(.012,.06+groundPx(planeT),joints);
        rock+=vec3(.040,.032,.020)*exp(-max(shelf-uv.y,0.0)*85.0);
        rock*=cubeShadow(p,center,light);
        c=mix(c,rock,shelfMask);
        if(shelfMask>.5) t=planeT;
    }
    return placeCube(c,ro,rd,t,center,vec3(.58,.52,.41),vec3(.055,.045,.032),light,0.0);
}` }
  ];
})();
