(function (K) {
  'use strict';
  const T = window.THREE, P = K.presentation;
  // r128 expects linear material/instance colors when the renderer outputs sRGB.
  const linear = hex => { const c = new T.Color(hex); for (const k of ['r','g','b']) c[k] = c[k] <= .04045 ? c[k] / 12.92 : Math.pow((c[k] + .055) / 1.055, 2.4); return c; };
  const paint = Object.fromEntries(Object.entries({device:0xffd453,white:0xb9d6dc,metal:0x627782,dark:0x283540,attack:0xed570b,defend:0x087fd7,attackGlow:0xffa921,defendGlow:0x39d9ff}).map(([key,hex])=>[key,linear(hex)]));
  const node = (parent, x, y, z) => { const n = new T.Group(); n.position.set(x, y, z); parent.add(n); return n; };
  // A clipped cube: six broad faces, twelve narrow bevels, eight triangular corners.
  // Shared by every armor plate and weapon part, without adding draw calls.
  function armorGeometry(bevel = .41) {
    const p = [], a = .5, b = bevel;
    const face = vertices => { for (let i = 1; i < vertices.length - 1; i++) { let v = [vertices[0], vertices[i], vertices[i + 1]]; const u = new T.Vector3().subVectors(new T.Vector3(...v[1]), new T.Vector3(...v[0])), w = new T.Vector3().subVectors(new T.Vector3(...v[2]), new T.Vector3(...v[0])); if (u.cross(w).dot(new T.Vector3(...v[0])) < 0) v = [v[0], v[2], v[1]]; for (const q of v) p.push(...q); } };
    for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) { const other = [0, 1, 2].filter(n => n !== axis); face([[-b,-b],[b,-b],[b,b],[-b,b]].map(v => { const q = [0,0,0]; q[axis] = sign*a; q[other[0]] = v[0]; q[other[1]] = v[1]; return q; })); }
    for (let axis = 0; axis < 3; axis++) for (const s of [-1,1]) for (const t of [-1,1]) { const other = [0,1,2].filter(n=>n!==axis); face([[-b,a,b],[b,a,b],[b,b,a],[-b,b,a]].map(v=>{const q=[0,0,0];q[axis]=v[0];q[other[0]]=v[1]*s;q[other[1]]=v[2]*t;return q;})); }
    for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) face([[a*x,b*y,b*z],[b*x,a*y,b*z],[b*x,b*y,a*z]]);
    const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g;
  }
  class Robots {
    constructor(scene) {
      this.scene = scene; this.units = []; this.parts = []; this.lights = []; this.joints = [];
      this.body = new T.InstancedMesh(armorGeometry(), new T.MeshPhongMaterial({ shininess: 18, specular: linear(0x39434b), emissive: 0x000000 }), 900);
      this.glow = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), 400);
      this.joint = new T.InstancedMesh(new T.CylinderGeometry(.5, .5, 1, 8), new T.MeshLambertMaterial({ color: linear(0x26313b) }), 200);
      this.shadow = new T.InstancedMesh(new T.PlaneGeometry(1.4, 1.4), new T.MeshBasicMaterial({ map: P.canvasTexture((c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 5, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false }), 10);
      for (const mesh of [this.body, this.glow, this.joint, this.shadow]) { mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(mesh); }
      for(const mesh of [this.body,this.glow,this.joint]){
        const alpha=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count || (mesh===this.body?900:mesh===this.glow?400:200)).fill(1),1);
        mesh.geometry.setAttribute('nearOpacity',alpha);
        mesh.material.onBeforeCompile=shader=>{
          shader.vertexShader='attribute float nearOpacity; varying float vNearOpacity;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvNearOpacity = nearOpacity;');
          shader.fragmentShader='varying float vNearOpacity;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat screenDoor = fract(dot(floor(gl_FragCoord.xy), vec2(0.754877666, 0.569840296))); if (screenDoor >= vNearOpacity) discard;');
        };
        if(mesh===this.body){const opacityShader=mesh.material.onBeforeCompile;mesh.material.onBeforeCompile=shader=>{opacityShader(shader);shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.12;');};}
        mesh.material.customProgramCacheKey=()=> mesh===this.body?'team-armor-linear-v3':'near-ally-v2';
      }
      // One shared translucent silhouette: team armor remains visible through protection.
      this.protection = new T.InstancedMesh(new T.SphereGeometry(1, 16, 12), new T.ShaderMaterial({
        transparent:true,depthWrite:false,uniforms:{time:{value:0}},
        vertexShader:`varying vec3 shieldNormal;varying vec3 shieldEye;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
  p=instanceMatrix*p;mat3 im=mat3(instanceMatrix);
  n/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]));n=im*n;
#endif
  vec4 v=modelViewMatrix*p;shieldNormal=normalize(normalMatrix*n);shieldEye=normalize(-v.xyz);gl_Position=projectionMatrix*v;
}`,
        fragmentShader:'uniform float time;varying vec3 shieldNormal;varying vec3 shieldEye;void main(){float edge=pow(1.-abs(dot(normalize(shieldNormal),normalize(shieldEye))),2.);float pulse=.82+.18*sin(time*8.);gl_FragColor=vec4(.88,.98,1.,(.025+.29*edge)*pulse);}'
      }),10);
      this.protection.count=0;this.protection.frustumCulled=false;this.protection.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(this.protection);
      this.dummy = new T.Object3D(); this.color = new T.Color();
      for (let id = 0; id < 10; id++) this.create(id);
    }
    part(parent, x, y, z, w, h, d, type, color) {
      const obj = node(parent, x, y, z); obj.scale.set(w, h, d); const entry = { obj, owner: this.owner, color: color || 'armor' };
      (type === 'glow' ? this.lights : type === 'joint' ? this.joints : this.parts).push(entry); return obj;
    }
    create(id) {
      this.owner = id;
      const root = new T.Group(), hips = node(root, 0, .86, 0), torso = node(hips, 0, 0, 0), head = node(torso, 0, .64, 0);
      this.part(torso, 0, .2, 0, .47, .49, .28, 'body'); this.part(torso, 0, .23, -.16, .39, .34, .055, 'body');
      this.part(torso, 0, .32, -.194, .29, .028, .015, 'glow'); this.part(torso, 0, .13, -.194, .09, .065, .015, 'glow');
      this.part(torso, 0, -.1, 0, .34, .15, .24, 'body', 'dark');
      this.part(head, 0, 0, 0, .31, .29, .29, 'body'); this.part(head, 0, .04, -.151, .29, .085, .018, 'glow');
      const crown = this.part(head, 0, .155, -.02, .24, .05, .23, 'body'); this.part(head, .17, .015, 0, .04, .16, .16, 'body');
      this.part(torso, 0, .49, 0, .12, .16, .12, 'joint');
      this.part(torso, 0, .18, .18, .25, .32, .1, 'body', 'dark');
      for (const xx of [-.08, .08]) { this.part(torso, xx, .2, .242, .025, .22, .018, 'glow'); this.part(torso, xx, .39, .17, .05, .06, .13, 'body', 'metal'); }
      for (const xx of [-.16, .16]) this.part(torso, xx, .24, -.19, .07, .21, .045, 'body', 'metal');
      const emblem = node(torso, 0, .23, -.205);
      for (const side of [-1, 1]) { const mark = this.part(emblem, side * .045, 0, 0, .025, .12, .014, 'glow', 'white'); mark.rotation.z = side * .65; }
      const legs = [], arms = [], shoulders = [];
      for (const side of [-1, 1]) {
        const leg = node(hips, side * .145, -.08, 0), knee = node(leg, 0, -.33, 0);
        this.part(leg, 0, -.16, 0, .17, .32, .19, 'body'); this.part(knee, 0, 0, 0, .17, .14, .18, 'joint', 'dark').rotation.z = Math.PI / 2;
        this.part(knee, 0, -.175, 0, .145, .28, .10, 'body'); this.part(knee, 0, -.13, -.09, .095, .18, .035, 'body');
        this.part(knee, 0, -.29, 0, .11, .1, .11, 'joint'); const foot=node(knee,0,-.33,0); this.part(foot, 0, 0, -.055, .19, .11, .31, 'body', 'dark'); this.part(foot, 0, .01, -.15, .16, .045, .1, 'body', 'metal'); this.part(knee, 0, -.16, -.115, .035, .11, .015, 'glow'); legs.push({ leg, knee, foot });
        const arm = node(torso, side * .3, .4, 0), elbow = node(torso, side * .3, .12, 0);
        const shoulder = this.part(arm, 0, -.04, 0, .23, .22, .25, 'body'); shoulders.push(shoulder); this.part(arm, 0, .045, 0, .15, .15, .15, 'joint').rotation.z = Math.PI / 2; this.part(arm, side * .105, -.04, 0, .018, .06, .18, 'glow');
        this.part(arm, 0, -.19, 0, .13, .22, .15, 'body'); this.part(elbow, 0, 0, 0, .145, .13, .15, 'joint').rotation.z = Math.PI / 2;
        this.part(elbow, 0, -.16, 0, .14, .28, .16, 'body'); this.part(elbow, 0, -.28, 0, .095, .08, .095, 'joint'); this.part(elbow, 0, -.33, -.015, .14, .09, .15, 'body', 'dark'); for (const finger of [-.045, 0, .045]) this.part(elbow, finger, -.34, -.087, .025, .045, .035, 'body', 'metal'); arms.push({ arm, elbow, side });
      }
      // Seven-segment shoulder identifier. Geometry remains in the common glow batch.
      const digits = ['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011'];
      String(id).padStart(2, '0').split('').forEach((digit, index, list) => {
        const segments = [[0,.055,.055,.012],[.027,.028,.012,.05],[.027,-.028,.012,.05],[0,-.055,.055,.012],[-.027,-.028,.012,.05],[-.027,.028,.012,.05],[0,0,.055,.012]];
        segments.forEach((seg, k) => { if(digits[Number(digit)][k] === '1') this.part(arms[0].arm, (index-(list.length-1)/2)*.075+seg[0], -.035+seg[1], -.133, seg[2], seg[3], .008, 'glow', 'white'); });
      });
      const weapon = node(torso, .06, .19, -.30);
      const receiver = this.part(weapon, 0, 0, -.04, .12, .14, .42, 'body', 'dark');
      const barrel = this.part(weapon, 0, .02, -.36, .045, .3, .045, 'joint'); barrel.rotation.x=Math.PI/2;
      const magazine = this.part(weapon, 0, -.14, -.05, .08, .19, .12, 'body', 'dark');
      const stock = this.part(weapon, 0, -.015, .24, .1, .1, .2, 'body', 'dark');
      const scope = this.part(weapon, 0, .13, -.1, .075, .075, .27, 'body', 'dark');
      const muzzle = this.part(weapon, 0, .02, -.52, .065, .06, .065, 'joint'); muzzle.rotation.x=Math.PI/2;
      const handguard = this.part(weapon, 0, -.035, -.28, .105, .1, .15, 'body');
      this.part(weapon, 0, .08, -.1, .04, .012, .18, 'body');
      this.part(weapon,0,-.12,.03,.075,.18,.09,'body','dark').rotation.x=-.3;
      const pack = node(torso, 0, .15, .24); this.part(pack, 0, 0, 0, .36, .4, .19, 'body', 'dark'); this.part(pack, 0, .04, .105, .26, .05, .025, 'glow', 'device');
      const u = { root, hips, torso, head, crown, shoulders, emblem, legs, arms, weapon, receiver, barrel, magazine, stock, scope, muzzle, handguard, pack, stride: 0, throwAt: -100, jumpAt:-100, landAt:-100, landSpeed:0, respawnAt:-100, lastGrounded:null, lastVy:0, jumpKind:'normal', lastX: null, lastZ: null, lastAlive: false }; this.units[id] = u;
    }
    // Two-bone reach in torso space. The elbows bend downward; both palms stay at the gun.
    reach(arm, target) {
      const shoulder = new T.Vector3(arm.side * .3, .4, 0), delta = new T.Vector3().subVectors(target, shoulder);
      const distance = Math.max(.06, Math.min(.60, delta.length())), axis = delta.normalize(), upper=.28, lower=.33;
      const along=(upper*upper-lower*lower+distance*distance)/(2*distance), height=Math.sqrt(Math.max(0,upper*upper-along*along));
      const bend=new T.Vector3(0,-1,.12); bend.addScaledVector(axis,-bend.dot(axis)).normalize();
      const elbow=shoulder.clone().addScaledVector(axis,along).addScaledVector(bend,height), wrist=shoulder.clone().addScaledVector(axis,distance);
      arm.arm.position.copy(shoulder); arm.arm.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),new T.Vector3().subVectors(elbow,shoulder).normalize());
      arm.elbow.position.copy(elbow);arm.elbow.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),new T.Vector3().subVectors(wrist,elbow).normalize());
    }
    event(e, m) {
      if(e.type==='round')this.units.forEach(u=>{u.lastX=u.lastZ=null;u.lastAlive=false;u.lastGrounded=null;u.throwAt=u.jumpAt=u.landAt=u.respawnAt=-100;u.stride=0;});
      const u=this.units[e.actor];if(!u)return;
      if(e.type==='throw')u.throwAt=m.time;
      if(e.type==='jump'){u.jumpAt=m.time;u.jumpKind=e.kind==='crouch'?'crouch':'normal';u.lastGrounded=false;}
      if(e.type==='land'){u.landAt=m.time;u.landSpeed=Math.max(0,Number(e.speed)||0);u.lastGrounded=true;}
      if(e.type==='respawn'){u.respawnAt=m.time;u.lastX=u.lastZ=null;u.lastGrounded=null;u.lastVy=0;u.jumpAt=u.landAt=-100;}
    }
    update(m, watched, dt) {
      const listener=m&&m.players.find(p=>p.id===watched);this.shadow.count=m?Math.min(10,m.players.length):0;this.protection.count=0;this.protection.material.uniforms.time.value=m?m.time:0;
      for (let i = 0; i < this.units.length; i++) {
        const u = this.units[i], a = m && m.players[i];
        if (!a) { u.root.scale.setScalar(0); u.root.updateMatrixWorld(true); continue; }
        const distance=listener?K.dist(a,listener):99;u.opacity=listener&&a.team===listener.team?K.clamp((distance-.5)/1.4,.08,1):1;
        const airborne=a.grounded===false;
        if(a.alive&&u.lastAlive){
          if(airborne&&u.lastGrounded===true){u.jumpAt=m.time;u.jumpKind=a.jumpKind&&Number.isFinite(a.jumpAt)&&m.time-a.jumpAt<.2?a.jumpKind:a.crouch?'crouch':'normal';}
          if(!airborne&&u.lastGrounded===false){u.landAt=m.time;u.landSpeed=Math.abs(Math.min(0,u.lastVy));}
        }
        if(airborne&&!u.lastAlive)u.jumpKind=a.crouch||a.jumpKind==='crouch'&&Number.isFinite(a.jumpAt)&&m.time-a.jumpAt<1.6?'crouch':'normal';
        const compact=!!a.crouch;
        const landAge=m.time-u.landAt, landing=a.alive&&landAge>=0&&landAge<.2?Math.sin(landAge/.2*Math.PI)*K.clamp(u.landSpeed/9,0,1):0;
        const deathAge=Math.max(0,m.time-(Number.isFinite(a.deathTime)?a.deathTime:m.time));
        const deathFade=!a.alive&&m.mode==='dm'?K.clamp((1-deathAge)/.45,0,1):1;
        u.opacity*=deathFade;u.assemble=a.alive?K.clamp((m.time-u.respawnAt)/.4,0,1):1;
        u.lastGrounded=!airborne;u.lastVy=Number(a.vy)||0;
        const visible = a.id !== watched&&deathFade>0, fall = a.alive ? 0 : K.clamp((m.time - (Number.isFinite(a.deathTime) ? a.deathTime : m.time)) / .65, 0, 1);
        u.root.position.set(a.x, (a.y || 0) + fall * .18, a.z); u.root.rotation.set(fall * Math.PI / 2, -a.yaw, fall * .18); u.root.scale.setScalar(visible ? 1 : 0);
        u.hips.position.y = .795 * (1 - fall) + .18 * fall;
        const travelled = u.lastX == null || !u.lastAlive ? 0 : Math.min(.5, Math.hypot(a.x-u.lastX,a.z-u.lastZ));
        u.lastX = a.x; u.lastZ = a.z; u.lastAlive = a.alive;
        // Phase follows real displacement, including strafing and slow movement.
        u.stride += a.alive && a.grounded ? travelled * (a.crouch ? 5 : 3) : 0;
        const gait = K.clamp(travelled / Math.max(dt,.001) / 4.5, 0, 1);
        const stride = a.alive && a.grounded ? Math.sin(u.stride) * (.23 + gait * .3) * Math.min(1,gait*4) : 0;

        u.crown.scale.set(a.side==='attack'?.14:.29,a.side==='attack'?.105:.045,.23);
        u.shoulders.forEach((s,j)=>{s.rotation.z=a.side==='attack'?(j?-.23:.23):0;s.scale.set(a.side==='attack'?.24:.21,.22,a.side==='attack'?.28:.24);});
        u.emblem.rotation.z = a.side==='attack' ? Math.PI : 0;
        u.torso.rotation.x = (compact ? .12 : 0) - (a.pitch || 0) * .35;
        const idle = a.alive ? Math.sin(m.time*1.8+i*.7) : 0;
        u.torso.position.y=idle*.006;u.torso.rotation.z = a.moving ? Math.sin(u.stride) * .035 : idle*.012;
        u.head.position.y = compact ? .435 : .64;
        u.head.rotation.x = (a.pitch || 0) * .65+idle*.012;u.head.rotation.y=a.alive&&!a.moving?Math.sin(m.time*.7+i)*.07:0;
        // Counter-rotate the ankle and solve hip height from the lowest sole.
        // p.y is the support surface, including crates; animation never adds a floor offset.
        let soleDepth=0;
        const fold=(compact?(airborne?1.1:.92):0)+landing*.30;
        u.legs.forEach((l,j)=>{
          l.leg.rotation.x=stride*(j?-1:1)-fold;
          l.knee.rotation.x=fold*2+Math.max(0,stride*(j?1:-1))*.7;
          l.foot.rotation.x=-l.leg.rotation.x-l.knee.rotation.x;
          soleDepth=Math.max(soleDepth,.08+.33*Math.cos(l.leg.rotation.x)+.33*Math.cos(l.leg.rotation.x+l.knee.rotation.x)+.055);
        });
        if(a.alive)u.hips.position.y=soleDepth;

        const shot = Math.max(0, 1 - (m.time - a.lastShot) / .13), reloading = a.reloadEnd > m.time, progress = reloading ? 1 - (a.reloadEnd - m.time) / ((K.weapons[a.weapon] || {}).reload || 2) : 0;
        const work = a.interact > 0, throwAge = m.time-u.throwAt, throwing = throwAge>=0&&throwAge<.5;
        const w = K.weapons[a.weapon] || {}, c = P.category(w);
        const long = ({pebble:.66,ripple:.8,comet:1,swift:.85,reed:1.05,hail:1.16,ember:1.13,tide:1.22,beacon:1.5,baton:.8})[a.weapon] || 1;
        u.weapon.scale.set(work || throwing || a.grenadePrimed ? 0 : c==='pistol'?.8:1, work || throwing || a.grenadePrimed ? 0 : 1, work || throwing || a.grenadePrimed ? 0 : long);
        u.receiver.scale.set(c==='melee'?.035:.12,c==='melee'?.035:.14,c==='melee'?.7:.42);
        u.barrel.scale.set(c==='melee'?0:.045,c==='sniper'?.5:.3,.045);
        u.barrel.position.z=c==='sniper'?-.45:-.36;
        u.muzzle.position.z=c==='sniper'?-.7:-.52;
        u.muzzle.scale.set(c==='melee'?0:.065,.06,.065);
        u.stock.scale.set(c==='pistol'||c==='melee'?0:.1,.1,a.weapon==='swift'?.12:.2);
        u.scope.scale.set(c==='sniper'?.075:c==='rifle'?.065:0,c==='sniper'?.075:.065,c==='sniper'?.27:.05);
        u.magazine.scale.set(c==='melee'?0:.08,c==='pistol'?.12:a.weapon==='hail'?.09:.23,a.weapon==='swift'?.07:.12);
        u.magazine.rotation.x=a.weapon==='ember'?.3:a.weapon==='reed'?-.18:0;
        u.magazine.position.y=-.14-(reloading?Math.sin(progress*Math.PI)*.16:0);
        u.handguard.scale.set(c==='pistol'||c==='melee'?0:.105,.1,a.weapon==='reed'?.26:.15);
        if(work)u.torso.rotation.x+=.3;
        const lowReady=m.phase==='buy' ? -.24 : 0;
        u.weapon.rotation.x = (a.pitch || 0) * .65 + lowReady + shot * .12; u.weapon.position.set(.06,.19+idle*.005,-.30+shot*.025);
        u.arms.forEach((arm,j)=>{
          const reloadWave=reloading?Math.sin(progress*Math.PI):0;
          const hand=new T.Vector3(j?.03:-.055,j?-.10:-.01,j?.03:-.14/long);
          hand.z*=long;const angle=u.weapon.rotation.x,hy=hand.y,hz=hand.z;hand.y=hy*Math.cos(angle)-hz*Math.sin(angle);hand.z=hy*Math.sin(angle)+hz*Math.cos(angle);hand.add(u.weapon.position);
          if(j===0&&reloading){hand.y-=reloadWave*.20;hand.z+=reloadWave*.15;}
          if(work)hand.set(arm.side*.16,.07+Math.sin(m.time*12+j*Math.PI)*.025,-.44);
          if(j===1&&(throwing||a.grenadePrimed))hand.set(.24,.6-(throwing?throwAge*1.1:0),throwing?-.1-throwAge:.1);
          this.reach(arm,hand);
        });
        u.pack.scale.setScalar(m.device&&m.device.carrier === a.id ? 1 : 0); u.root.updateMatrixWorld(true);
        this.dummy.position.set(a.x, (a.y || 0) + .02, a.z); this.dummy.rotation.set(-Math.PI / 2, 0, 0); this.dummy.scale.setScalar(visible ? deathFade : 0); this.dummy.updateMatrix(); this.shadow.setMatrixAt(i, this.dummy.matrix);
        if(visible&&a.alive&&a.protectedUntil>m.time){
          const height=compact?1.25:1.79;this.dummy.position.set(a.x,(a.y||0)+height*.5,a.z);this.dummy.rotation.set(0,0,0);this.dummy.scale.set(.47,height*.52,.47);this.dummy.updateMatrix();this.protection.setMatrixAt(this.protection.count++,this.dummy.matrix);
        }
      }
      for (const [items, mesh, glow] of [[this.parts, this.body, false], [this.lights, this.glow, true], [this.joints, this.joint, false]]) {
        mesh.count = items.length;
        items.forEach((e, index) => {
          mesh.setMatrixAt(index, e.obj.matrixWorld);
          const unit=this.units[e.owner],actor=m&&m.players[e.owner],height=actor?e.obj.matrixWorld.elements[13]-(actor.y||0):0;
          mesh.geometry.attributes.nearOpacity.array[index]=(unit.opacity==null?1:unit.opacity)*(unit.assemble<1?K.clamp((unit.assemble*2-height)/.18,0,1):1);
          if (mesh === this.joint) return;
          const p = m && m.players[e.owner];
          const side = p && p.side === 'attack'; this.color.copy(paint[e.color] || paint[glow ? side ? 'attackGlow' : 'defendGlow' : side ? 'attack' : 'defend']);
          if (p && !p.alive) this.color.multiplyScalar(.45); mesh.setColorAt(index, this.color);
        });
        mesh.geometry.attributes.nearOpacity.needsUpdate=true; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
      this.shadow.instanceMatrix.needsUpdate = true;this.protection.instanceMatrix.needsUpdate=true;
    }
  }
  class HeldModel {
    constructor() {
      this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(58, 1, .01, 8); this.root = new T.Group(); this.scene.add(this.root);
      this.scene.add(new T.HemisphereLight(0xd3e1f6, 0x32303a, .8)); const light = new T.DirectionalLight(0xe2edff, .7); light.position.set(-2, 4, 1); this.scene.add(light);
      this.flashLight = new T.PointLight(0xffb76b, 0, 2); this.flashLight.position.set(.2, -.15, -.9); this.scene.add(this.flashLight);
      this.materials = { body: new T.MeshPhongMaterial({ color: linear(0x35424c), shininess: 42, specular: linear(0x657987) }), dark: new T.MeshLambertMaterial({ color: linear(0x19242d) }), metal: new T.MeshPhongMaterial({ color: linear(0x697c87), shininess: 55, specular: linear(0x8195a3) }), grip: new T.MeshLambertMaterial({ color: linear(0x30383c) }), stripe: new T.MeshBasicMaterial({ color: linear(0x3ba7bd) }), glass: new T.MeshBasicMaterial({ color: linear(0x346674) }), arm: new T.MeshLambertMaterial({ color: linear(0x165488) }), flash: new T.MeshBasicMaterial({ color: 0xffbd6b, transparent: true, opacity: .65, depthWrite: false }) };
      this.partGeometry = armorGeometry(.34);
      this.models = {}; for(const [id,w]of Object.entries(K.weapons))this.models[id]=this.build(P.category(w),id);for(const cat of ['grenade','device'])this.models[cat]=this.build(cat,cat);
      for(const model of Object.values(this.models)) this.batch(model, Object.values(model.userData));
      this.arms = node(this.root, 0, 0, 0);
      // Tapered sleeves, oval palms, curled fingers and thumb form a gloved grip.
      this.glove(this.arms,.015,-.095,-.005,false);
      this.leftArm=node(this.arms,-.065,-.14,-.25);
      this.glove(this.leftArm,.025,.035,-.02,true);
      this.batch(this.arms, [this.leftArm]); this.batch(this.leftArm, []);
      this.throwAge = 10; this.gait = 0; this.lastX = null; this.lastZ = null;
      this.recoil = 0; this.shotAge = 10; this.swap = 1; this.lastKey = ''; this.swayX = 0; this.swayY = 0; this.yaw = 0; this.pitch = 0;
    }
    box(parent, x, y, z, w, h, d, material) { const mesh = new T.Mesh(this.partGeometry.clone().scale(w, h, d), this.materials[material]); mesh.position.set(x, y, z); parent.add(mesh); return mesh; }
    cylinder(parent, x, y, z, r, length, material) { const mesh = new T.Mesh(new T.CylinderGeometry(r, r, length, 10), this.materials[material]); mesh.rotation.x = Math.PI / 2; mesh.position.set(x, y, z); parent.add(mesh); return mesh; }
    glove(parent,x,y,z,support) {
      const sleeve=new T.Mesh(new T.CylinderGeometry(.037,.055,.16,10),this.materials.arm);sleeve.rotation.x=Math.PI/2;sleeve.position.set(x,y-.045,z+.105);parent.add(sleeve);
      const cuff=this.cylinder(parent,x,y-.025,z+.04,.043,.03,'grip');cuff.rotation.z=support?-.15:.1;
      const palm=new T.Mesh(new T.SphereGeometry(1,10,6),this.materials.dark);palm.scale.set(.042,.05,.055);palm.position.set(x,y,z);parent.add(palm);
      for(let i=0;i<4;i++){const finger=new T.Mesh(new T.SphereGeometry(1,8,5),this.materials.grip);finger.scale.set(.017,.014,.035);finger.position.set(x+.022,y+.027-i*.018,z-.021);finger.rotation.y=-.45;parent.add(finger);}
      const thumb=new T.Mesh(new T.SphereGeometry(1,8,5),this.materials.dark);thumb.scale.set(.018,.035,.023);thumb.position.set(x-.03,y+.012,z-.014);thumb.rotation.z=-.55;parent.add(thumb);
      this.box(parent,x,y+.012,z+.044,.046,.027,.008,'grip');
    }
    // Merge static pieces by material; moving slide, magazine and bolt stay separate.
    batch(parent, moving) {
      const buckets = new Map();
      for(const child of parent.children.slice()) {
        if(!child.isMesh || moving.includes(child)) continue;
        child.updateMatrix(); const geometry = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone(); geometry.applyMatrix4(child.matrix);
        if(!buckets.has(child.material)) buckets.set(child.material,{p:[],n:[],uv:[]});
        const b=buckets.get(child.material),pos=geometry.attributes.position,normal=geometry.attributes.normal,uv=geometry.attributes.uv;
        b.p.push(...pos.array);b.n.push(...normal.array);for(let i=0;i<pos.count;i++)b.uv.push(uv?uv.getX(i):0,uv?uv.getY(i):0);
        geometry.dispose();child.geometry.dispose();parent.remove(child);
      }
      for(const [material,b] of buckets) { const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.computeBoundingSphere();const mesh=new T.Mesh(g,material);mesh.updateMatrix();mesh.matrixAutoUpdate=false;parent.add(mesh); }
    }
    build(category,id) {
      const g = node(this.root, 0, 0, 0); g.visible = false;
      if (category === 'melee') { const baton = this.cylinder(g, .025, .08, -.12, .028, .6, 'dark'); baton.rotation.x = .3; this.box(g, .025, .26, -.18, .026, .22, .026, 'stripe'); this.cylinder(g, .025, -.08, -.07, .05, .04, 'metal'); return g; }
      if (category === 'grenade') { const sphere = new T.Mesh(new T.SphereGeometry(.085, 12, 8), this.materials.body); sphere.position.set(0, -.02, -.04); g.add(sphere); this.box(g, 0, .07, -.04, .04, .035, .05, 'metal'); this.box(g, .04, .02, -.04, .015, .12, .025, 'stripe'); return g; }
      if (category === 'device') { this.box(g, -.09, -.04, -.15, .3, .1, .22, 'body'); this.box(g, -.09, .015, -.17, .13, .01, .08, 'glass'); for (let i = 0; i < 4; i++) { this.box(g, -.19 + i * .06, .017, -.08, .023, .012, .025, 'stripe'); this.box(g,-.19+i*.06,.017,-.23,.018,.012,.022,'metal'); } for (const side of [-1,1]) { this.cylinder(g,-.09+side*.16,-.02,-.15,.018,.17,'metal'); this.box(g,-.09+side*.11,.022,-.17,.014,.012,.085,'stripe'); } return g; }
      const pistol = category === 'pistol', sniper = category === 'sniper', smg = category === 'smg', shotgun = category === 'shotgun', length = ({pebble:.2,ripple:.25,comet:.32,swift:.31,reed:.4,hail:.49,ember:.48,tide:.53,beacon:.65})[id] || .46;
      // 薄い上部、機関部、細い銃身を分けて輪郭と陰影を作る。
      this.box(g,0,-.015,-.1,pistol?.064:.084,pistol?.038:.072,length*.84,'body');
      g.userData.slide=this.box(g,0,.025,-.12,pistol?.068:.073,pistol?.038:.04,length,id==='comet'?'metal':'body');
      this.box(g,0,.048,-.12,.044,.012,length*.9,'body');
      if(pistol){for(let i=0;i<4;i++)this.box(g,.035,.026,-.045-i*.013,.003,.025,.005,'dark');
        this.box(g,0,-.062,-.1,.049,.008,.075,'metal');this.box(g,0,-.045,-.14,.049,.04,.008,'metal');}
      if(smg){this.cylinder(g,0,.006,-.32,.033,.15,'body');this.box(g,.043,.01,-.16,.006,.014,.1,'stripe');}
      if(category==='rifle'){this.cylinder(g,0,-.005,-.34,.04,.18,'grip');}
      const grip = this.box(g, 0, -.105, pistol ? -.04 : .015, .063, .16, .085, 'grip'); grip.rotation.x = -.36;
      if (!pistol) {
        // 細い肩当て。手前に大きな直方体を置かない。
        for(const side of [-1,1])this.box(g,side*.024,-.025,.13,.012,.018,smg?.12:.19,'metal');
        this.box(g,0,-.055,smg?.19:.23,.046,.1,.025,'dark');
      }
      const barrelEnd = -.12 - length / 2 - (sniper ? .25 : shotgun ? .2 : .09);
      this.cylinder(g, 0, .005, barrelEnd + .055, pistol ? .013 : .019, sniper ? .32 : shotgun ? .24 : .16, 'dark');
      this.cylinder(g, 0, .005, barrelEnd - .02, .025, .045, 'metal');
      this.cylinder(g,0,.005,barrelEnd-.044,.014,.003,'dark');
      this.box(g, 0, .06, -.12, .034, .018, length * .85, 'dark'); this.box(g, 0, .073, -.12 - length * .35, .012, .03, .025, 'metal');
      this.box(g, .048, .005, -.12, .012, .025, .09, 'metal'); this.box(g, -.048, .01, -.04, .01, .018, .06, 'stripe');
      const mag = this.box(g, 0, -.13, pistol ? -.04 : -.14, .055, pistol ? .1 : .2, .085, 'dark'); if (!pistol) mag.rotation.x = .12; g.userData.magazine = mag; g.userData.magY = mag.position.y;
      if (shotgun) { this.cylinder(g, 0, -.045, -.38, .018, .28, 'metal'); g.userData.pump=this.cylinder(g,0,-.025,-.34,.046,.18,'grip'); }
      if (!pistol) for (let i = 0; i < 5; i++) { this.box(g, .048, .025, -.21 - i * .031, .008, .018, .018, 'dark'); this.box(g, -.048, .025, -.21 - i * .031, .008, .018, .018, 'dark'); }
      if (sniper) { this.cylinder(g, 0, .12, -.15, .035, .23, 'dark'); this.cylinder(g, 0, .12, -.28, .047, .06, 'metal'); this.cylinder(g, 0, .12, -.312, .039, .005, 'glass'); this.box(g, 0, .075, -.1, .035, .08, .08, 'metal'); }
      else if (!pistol && !shotgun) { this.box(g, 0, .095, .01, .065, .07, .04, 'dark'); this.box(g, 0, .103, -.013, .039, .04, .005, 'glass'); }
      // Parts that distinguish all nine firearms, even before their colored stripe is read.
      if(id==='pebble') { this.box(g,0,-.052,-.19,.06,.04,.075,'body'); this.box(g,0,.064,-.045,.045,.02,.015,'metal'); }
      if(id==='ripple') { this.cylinder(g,0,.005,barrelEnd-.075,.024,.13,'dark'); for(const z of [-.23,-.26,-.29])this.cylinder(g,0,.005,z,.027,.008,'metal'); }
      if(id==='comet') { this.box(g,0,.048,-.2,.07,.035,.15,'metal'); for(let i=0;i<3;i++)this.box(g,0,.068,-.19-i*.025,.04,.006,.012,'dark'); this.box(g,0,-.185,-.04,.077,.022,.095,'metal'); }
      if(id==='swift') { this.box(g,0,-.115,-.28,.045,.15,.055,'grip'); for(const side of [-1,1])this.box(g,side*.03,-.005,.17,.015,.025,.16,'dark'); }
      if(id==='reed') { g.userData.magazine.position.set(0,.09,-.17); g.userData.magazine.scale.set(1.25,.22,3.4); g.userData.magY=.09; this.box(g,0,-.045,.09,.08,.115,.17,'body'); this.box(g,0,.056,-.35,.055,.065,.07,'body'); }
      if(id==='hail') { for(let i=0;i<4;i++){const shell=this.cylinder(g,-.056,-.015,-.04-i*.032,.012,.06,'stripe');shell.rotation.x=0;} this.box(g,0,-.052,.18,.065,.07,.16,'grip'); }
      if(id==='ember') { const bend=this.box(g.userData.magazine,0,-.095,.015,.055,.08,.085,'dark');bend.rotation.x=-.25; this.box(g,0,-.045,.17,.055,.075,.16,'grip'); }
      if(id==='tide') { for(const z of [-.16,-.025])this.box(g,0,.11,z,.025,.065,.025,'body');this.box(g,0,.145,-.09,.035,.018,.17,'body');this.box(g,0,-.042,.17,.06,.055,.13,'body'); }
      if(id==='beacon') { for(const side of [-1,1]){const leg=this.cylinder(g,side*.045,-.055,-.35,.009,.22,'metal');leg.rotation.z=side*.18;}this.box(g,0,-.07,.17,.06,.1,.17,'grip'); }
      // Rear notch, rail teeth, receiver bolts and an inset ejection port.
      for(const side of [-1,1])this.box(g,side*.022,.071,.005,.012,.026,.02,'metal');
      if(!pistol)for(let i=0;i<8;i++)this.box(g,0,.072,-.16-i*.026,.043,.009,.012,'metal');
      for(const z of [-.04,-.18]){ const pin=this.cylinder(g,-.047,-.01,z,.007,.008,'metal');pin.rotation.z=Math.PI/2;pin.rotation.x=0; }
      this.box(g,.045,.015,-.13,.004,.023,.065,'dark');
      const bolt=this.box(g,.051,.014,-.12,.014,.014,.04,'metal');g.userData.bolt=bolt;
      const stamp = new T.Mesh(new T.PlaneGeometry(.115,.027),new T.MeshBasicMaterial({map:P.canvasTexture((c,w,h)=>{c.fillStyle='#253b46';c.fillRect(0,0,w,h);c.fillStyle='#d3e6e5';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText(id.toUpperCase()+' / 訓練',w/2,28);c.fillStyle='#92adb8';c.fillRect(14,39,w-28,3);},256,64)}));
      stamp.rotation.y=-Math.PI/2;stamp.position.set(-.049,-.008,-.12);g.add(stamp);
      const flash = new T.Mesh(new T.ConeGeometry(.055, .18, 5), this.materials.flash); flash.rotation.x = -Math.PI / 2; flash.position.set(0, .005, barrelEnd - .12); g.add(flash); g.userData.flash = flash;
      return g;
    }
    reset() { this.throwAge=10;this.lastX=this.lastZ=null;this.gait=0;this.recoil=0;this.shotAge=10;this.swap=1;this.lastKey='';this.swayX=this.swayY=0;this.yaw=this.pitch=0;this.root.visible=false;this.flashLight.intensity=0; }
    throw() { this.throwAge=0; }
    shot(w) { this.recoil = Math.min(.15, this.recoil + (w.kick || .015) * 1.6); this.shotAge = 0; }
    update(p, m, dt, slot, menu, camera) {
      this.root.visible = !!p && p.alive && !p.scope && !menu; if (!p) return;
      const w = K.weapons[p.weapon] || {}, cat = p.interact>0 ? 'device' : slot === 4 ? 'grenade' : slot === 5 ? 'device' : P.category(w), key = p.weapon + ':' + cat;
      if (this.lastKey !== key) { this.swap = 1; this.lastKey = key; }
      this.swap = Math.max(0, this.swap - dt * 5); this.recoil *= Math.exp(-dt * 19); this.shotAge += dt; this.throwAge += dt;
      if(this.lastX!=null)this.gait+=Math.min(.5,Math.hypot(p.x-this.lastX,p.z-this.lastZ))*6;this.lastX=p.x;this.lastZ=p.z;
      const bob = p.moving && p.grounded ? Math.sin(this.gait) * .008 : Math.sin(m.time * 1.9) * .0018;
      const targetX = K.clamp(K.angle(p.yaw - this.yaw) * 1.3, -.035, .035), targetY = K.clamp((p.pitch - this.pitch) * .7, -.025, .025); this.yaw = p.yaw; this.pitch = p.pitch;
      this.swayX += (targetX - this.swayX) * Math.min(1, dt * 12); this.swayY += (targetY - this.swayY) * Math.min(1, dt * 12);
      const reload = p.reloadEnd > m.time ? K.clamp(1 - (p.reloadEnd - m.time) / (w.reload || 2), 0, 1) : 0, wave = Math.sin(reload * Math.PI);
      this.root.position.set(.29 + bob * .5 - this.swayX, -.235 + bob - wave * .065 - this.swap * .24 + (p.grenadePrimed?.045:0), -.74 + this.recoil * .3);
      this.root.rotation.set(-wave * .34 + this.recoil + this.swayY, wave * .22, wave * -.42 + bob * .7);
      if(this.throwAge<.45){const motion=Math.sin(this.throwAge/.45*Math.PI);this.root.position.y-=motion*.12;this.root.rotation.x-=motion*.7;}
      if(cat==='melee'&&this.shotAge<.35){const swing=Math.sin(this.shotAge/.35*Math.PI);this.root.rotation.z-=swing*.85;this.root.position.x-=swing*.12;}
      if(p.interact>0){this.root.position.y+=Math.sin(m.time*11)*.004;this.leftArm.rotation.z=Math.sin(m.time*12)*.12;}else this.leftArm.rotation.z=0;
      this.root.scale.setScalar(.9); this.leftArm.visible=cat!=='pistol'&&cat!=='melee'&&cat!=='grenade'; this.leftArm.position.y = -.14 - wave * .09; this.leftArm.rotation.x = wave * .55;
      this.materials.arm.color.copy(linear(p.side === 'attack' ? 0xc24c12 : 0x155f9a)); this.materials.stripe.color.copy(linear(({pebble:0x41b2c7,ripple:0x728fc2,comet:0xdca247,swift:0x6eab77,reed:0xbb8c50,hail:0xc58a40,ember:0xe16b3c,tide:0x369fad,beacon:0x899968,baton:0x65cbd5})[p.weapon] || 0x3ba7bd));
      for (const [c, model] of Object.entries(this.models)) { model.visible = c === (cat==='grenade'?'grenade':cat==='device'?'device':p.weapon); const data = model.userData; if(data.bolt)data.bolt.position.z=-.12+Math.max(0,1-this.shotAge/.12)*.055;if(data.slide)data.slide.position.z=-.12+(cat==='pistol'?Math.max(0,1-this.shotAge/.13)*.035:0);if(data.pump)data.pump.position.z=-.34+Math.max(0,Math.sin(Math.min(1,this.shotAge/.5)*Math.PI))*.065; if (data.flash) { data.flash.visible = this.shotAge < .045 && !reload; data.flash.rotation.z = m.time * 50; } if (data.magazine) { data.magazine.position.y = data.magY - Math.sin(reload * Math.PI) * .2; data.magazine.rotation.z = wave * -.3; } }
      this.flashLight.intensity = this.shotAge < .045 && this.root.visible ? 1.8 : 0;
      this.camera.aspect = camera.aspect; this.camera.updateProjectionMatrix();
    }
  }
  K.Robots = Robots; K.HeldModel = HeldModel;
})(window.KJ);
