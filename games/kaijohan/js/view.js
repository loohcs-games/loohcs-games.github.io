(function (K) {
  'use strict';
  const T = window.THREE, P = K.presentation;
  class View {
    constructor(canvas) {
      this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); this.renderer.outputEncoding = T.sRGBEncoding; this.renderer.setClearColor(0x554957);
      this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.1;
      this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.scene = new T.Scene(); this.scene.fog = new T.Fog(0x65596b, 42, 145);
      this.camera = new T.PerspectiveCamera(78, 1, .06, 400); this.camera.rotation.order = 'YXZ';
      this.robots = new K.Robots(this.scene); this.fx = new K.Effects(this.scene); this.held = new K.HeldModel();
      this.setMap();
      this.device = new T.Group(); this.scene.add(this.device);
      const body = new T.Mesh(new T.BoxGeometry(.56, .22, .38), new T.MeshLambertMaterial({ color: 0x293c48 })); this.device.add(body);
      const band = new T.Mesh(new T.BoxGeometry(.42, .025, .25), new T.MeshBasicMaterial({ color: 0xffbb62 })); band.position.y = .12; this.device.add(band);
      const panel = new T.Mesh(new T.BoxGeometry(.2, .03, .16), new T.MeshBasicMaterial({ color: 0x193d43 })); panel.position.y = .14; this.device.add(panel);
      this.buildDeviceDetails();
      this.deviceLight = new T.PointLight(0xffae51, 0, 4); this.scene.add(this.deviceLight);
      this.hitUntil = -1; this.hitHead = false; this.lastWatched = null; this.eyeY = 1.58; this.fov = 78; this.time = 0; this.frameCalls = 0; this.shadowBaked = false; this.qualityAt = 8; this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5); this.resize();
    }
    setMap() {
      if(this.scenery)this.scenery.dispose();
      if(this.mapLights)P.dispose(this.mapLights);
      this.theme=P.theme(); this.atmosphere=P.themes[this.theme]; const a=this.atmosphere;
      this.renderer.setClearColor(a.fog); this.scene.fog=new T.Fog(a.fog,a.near,a.far);
      this.mapLights=new T.Group();this.scene.add(this.mapLights);
      this.mapLights.add(new T.HemisphereLight(a.sky,a.ground,a.ambient));
      const b=P.bounds(),cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,span=Math.max(b.maxX-b.minX,b.maxZ-b.minZ)*.68;
      const sun=this.sun=new T.DirectionalLight(a.sun,a.power);sun.position.set(cx+a.direction[0],a.direction[1],cz+a.direction[2]);sun.target.position.set(cx,0,cz);sun.castShadow=true;
      sun.shadow.mapSize.set(this.lowQuality?1024:2048,this.lowQuality?1024:2048);Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:240});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00035;sun.shadow.normalBias=.035;this.mapLights.add(sun,sun.target);
      this.scenery=new K.Scenery(this.scene);this.scenery.setQuality(!!this.lowQuality);
      if(this.fx){this.fx.clear();if(this.fx.setTheme)this.fx.setTheme(this.theme);if(this.fx.setQuality)this.fx.setQuality(!!this.lowQuality);}
      this.shadowBaked=false;this.renderer.shadowMap.autoUpdate=true;this.renderer.shadowMap.needsUpdate=true;
      this.lastWatched=null;this.deathCamera=null;this.eyeMotion=null;this.cameraPulse=null; if(this.held)this.held.reset();
      if(this.renderer.renderLists)this.renderer.renderLists.dispose();
    }
    setQuality(low) {
      if(this.lowQuality===low)return;this.lowQuality=low;this.scenery.setQuality(low);if(this.fx.setQuality)this.fx.setQuality(low);
      this.sun.shadow.mapSize.set(low?1024:2048,low?1024:2048);
      if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null;}
      this.shadowBaked=false;this.renderer.shadowMap.autoUpdate=true;this.renderer.shadowMap.needsUpdate=true;
    }
    buildDeviceDetails() {
      const metal=new T.MeshStandardMaterial({color:0x91a4a9,metalness:.6,roughness:.4}),wire=new T.MeshLambertMaterial({color:0x476b79});
      for(const x of [-.235,.235])for(const z of [-.145,.145]){const screw=new T.Mesh(new T.CylinderGeometry(.022,.022,.018,6),metal);screw.position.set(x,.119,z);this.device.add(screw);}
      for(const x of [-.2,.2]){const cable=new T.Mesh(new T.TorusGeometry(.055,.009,4,10,Math.PI),wire);cable.rotation.x=-Math.PI/2;cable.position.set(x,.13,0);this.device.add(cable);}
      this.deviceCanvas=document.createElement('canvas');this.deviceCanvas.width=128;this.deviceCanvas.height=64;
      this.deviceTexture=new T.CanvasTexture(this.deviceCanvas);this.deviceTexture.encoding=T.sRGBEncoding;
      const screen=new T.Mesh(new T.PlaneGeometry(.23,.115),new T.MeshBasicMaterial({map:this.deviceTexture}));screen.rotation.x=-Math.PI/2;screen.position.set(0,.165,0);this.device.add(screen);this.deviceSecond=null;
      this.vignetteScene=new T.Scene();this.vignetteCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
      const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{deathFade:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform float deathFade;varying vec2 vUv;void main(){vec2 p=vUv*2.-1.;float edge=smoothstep(.32,1.48,length(p));gl_FragColor=vec4(.025,.06,.09,min(.7,edge*.12+deathFade));}' });
      this.vignetteMaterial=mat;
      this.vignetteScene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
    }
    deviceDisplay(d) {
      const second=d.planted?Math.max(0,Math.ceil(d.time)):'--';if(second===this.deviceSecond)return;this.deviceSecond=second;
      const c=this.deviceCanvas.getContext('2d');c.fillStyle='#102d36';c.fillRect(0,0,128,64);c.fillStyle=typeof second==='number'&&second<8?'#ffc481':'#98edf0';c.font='bold 40px monospace';c.textAlign='center';c.fillText(String(second).padStart(2,'0'),64,43);c.font='9px monospace';c.fillText('TRAINING DEVICE',64,57);this.deviceTexture.needsUpdate=true;
    }
    reset() { this.fx.clear();this.hitUntil=-1;this.hitHead=false;this.lastWatched=null;this.eyeY=1.58;this.deathCamera=null;this.eyeMotion=null;this.cameraPulse=null;this.vignetteMaterial.uniforms.deathFade.value=0;this.held.reset();this.robots.units.forEach(u=>{u.stride=0;});if(this.robots.event)this.robots.event({type:'round'},{time:0}); }
    resize() { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    event(e, m, watched) {
      if(e.actor===watched&&['jump','land'].includes(e.type))this.cameraPulse={at:m.time,amount:e.type==='land'?Math.min(.05,Math.max(0,(e.speed||0)-2)*.008):e.kind==='crouch'?.04:.018};
      if(e.type==='respawn'&&e.actor===watched){this.lastWatched=null;this.eyeMotion=null;this.deathCamera=null;this.cameraPulse=null;this.held.reset();}
      this.fx.event(e, m, watched); if(this.robots.event)this.robots.event(e,m);
      if(e.type==='throw'&&e.actor===watched&&this.held.throw)this.held.throw();
      if (e.type === 'shot' && e.actor === watched && !e.pellet) this.held.shot(K.weapons[e.weapon] || {});
      if (e.type === 'hit' && e.actor === watched) { this.hitUntil = m.time + .16; this.hitHead = e.part === 'head'; }
      if (e.type === 'round') { this.hitUntil = -1; this.held.swap = 1; this.lastWatched = null; }
    }
    render(m, watched, dt, menu, selectedSlot) {
      this.time += dt;
      if(this.scenery.update)this.scenery.update(this.time,m);
      if (m && !menu && this.time > this.qualityAt && K.app) {
        this.qualityAt = this.time + 8; const fps = K.app.fps;
        if(fps<48)this.setQuality(true);else if(fps>59&&this.pixelRatio>=Math.min(1.2,window.devicePixelRatio||1))this.setQuality(false);
        const ratio = fps < 48 ? Math.max(.85, this.pixelRatio - .2) : fps > 59 ? Math.min(window.devicePixelRatio || 1, 1.5, this.pixelRatio + .1) : this.pixelRatio;
        if (Math.abs(ratio - this.pixelRatio) > .01) { this.pixelRatio = ratio; this.renderer.setPixelRatio(ratio); this.resize(); }
      }
      const p = m && m.players.find(a => a.id === watched), settings = K.app && K.app.settings || {};
      this.fx.render(m, p, dt); this.robots.update(m, watched, dt); if(m&&m.device&&m.mode!=='dm')this.deviceDisplay(m.device);
      if (p) {
        const dmDead=m.mode==='dm'&&!p.alive;
        const previous=this.eyeMotion,changed=this.lastWatched!==p.id||!previous||(previous.alive===false&&p.alive);
        if(p.grounded)this.cameraJumpKind='normal';
        else if(changed||previous.grounded){
          const fresh=Number.isFinite(p.jumpAt)&&m.time-p.jumpAt>=0&&m.time-p.jumpAt<(changed?1.6:.2);
          this.cameraJumpKind=p.crouch||fresh&&p.jumpKind==='crouch'?'crouch':'normal';
        }
        const compact=!!p.crouch,offset=compact?1.04:1.58;
        if(changed){this.stepLag=0;this.eyeOffset=offset;this.cameraPulse=null;this.deathCamera=null;}
        else {
          this.eyeOffset+=(offset-this.eyeOffset)*(1-Math.exp(-Math.min(dt,.1)*20));
          if(previous.grounded!==p.grounded&&(!this.cameraPulse||m.time-this.cameraPulse.at>.08))
            this.cameraPulse={at:m.time,amount:p.grounded?Math.min(.05,Math.max(0,-previous.vy-2)*.008):compact?.04:.018};
        }
        this.lastWatched=p.id;
        const age=this.cameraPulse?m.time-this.cameraPulse.at:1;
        const dip=age>=0&&age<.15?this.cameraPulse.amount*Math.sin(age/.15*Math.PI):0;
        // Track physical jump height exactly. Only the stance offset is smoothed, so a
        // rising crate edge cannot leave the eye lagging inside its collision surface.
        const stepDelta=previous?p.y-previous.y:0;
        this.stepLag=!changed&&p.grounded&&previous.grounded&&Math.abs(stepDelta)<=.305?K.clamp((this.stepLag||0)-stepDelta,-.22,.22)*Math.exp(-Math.min(dt,.1)*20):0;
        this.eyeY=p.y+this.eyeOffset-dip+this.stepLag;
        const ceiling=(K.map.boxes||[]).filter(b=>b.solid!==false&&b.y>p.y+.3&&Math.abs(p.x-b.x)<b.w/2+.07&&Math.abs(p.z-b.z)<b.d/2+.07).reduce((v,b)=>Math.min(v,b.y-.09),Infinity);
        this.eyeY=Math.min(this.eyeY,ceiling);
        const bob=p.alive&&p.moving&&p.grounded&&!p.scope?Math.sin(m.time*(p.walk?8:12))*.016:0,shake=p.alive?this.fx.shake:0;
        this.camera.position.set(p.x,this.eyeY+bob,p.z);
        this.camera.rotation.set((p.pitch||0)+(p.recoil||0)+Math.sin(this.time*71)*shake,-p.yaw-(p.recoilYaw||0)+Math.sin(this.time*91)*shake*.5,Math.sin(this.time*57)*shake*.2,'YXZ');
        if(dmDead){
          const start=Number.isFinite(p.deathTime)?p.deathTime:m.time;
          if(!this.deathCamera||this.deathCamera.id!==p.id||this.deathCamera.at!==start)this.deathCamera={id:p.id,at:start,x:p.x,z:p.z,y:this.eyeY,yaw:p.yaw,pitch:p.pitch||0};
          const c=this.deathCamera,elapsed=Math.max(0,m.time-start),duration=Math.max(.1,(Number.isFinite(p.respawnAt)?p.respawnAt:start+1)-start),t=K.clamp(elapsed/duration,0,1),ease=1-Math.pow(1-t,2);
          this.camera.position.set(c.x,c.y-.43*ease,c.z);
          const killer=m.players.find(a=>a.id===p.killer&&a.id!==p.id),blend=1-Math.exp(-elapsed*3);
          if(killer){const dx=killer.x-c.x,dz=killer.z-c.z,dy=killer.y+(killer.crouch?.8:1.25)-this.camera.position.y,target=Math.atan2(dx,-dz),delta=Math.atan2(Math.sin(target-c.yaw),Math.cos(target-c.yaw));
            this.camera.rotation.set(c.pitch+(Math.atan2(dy,Math.hypot(dx,dz))-c.pitch)*blend,-(c.yaw+delta*blend),0,'YXZ');}
          this.vignetteMaterial.uniforms.deathFade.value=.44*ease;
        }else{this.deathCamera=null;this.vignetteMaterial.uniforms.deathFade.value=0;}
        this.eyeMotion={alive:p.alive,grounded:p.grounded,vy:p.vy||0,y:p.y};
        const targetFov = p.scope === 2 ? 20 : p.scope === 1 ? 38 : Number(settings.fov) || 78; this.fov += (targetFov - this.fov) * Math.min(1, dt * 18); this.camera.fov = this.fov; this.camera.updateProjectionMatrix();
        const fog = this.fx.insideSmoke; this.scene.fog.near = this.atmosphere.near * (1 - fog) + .1 * fog; this.scene.fog.far = this.atmosphere.far * (1 - fog) + 2.5 * fog; this.scene.fog.color.setHex(fog > .2 ? 0x9ca5aa : this.atmosphere.fog);
        const d = m.device;
        if(d&&m.mode!=='dm'){const floor = typeof K.map.floor === 'function' ? K.map.floor(d.x, d.z, 1.5) : 0;
        this.device.visible = d.carrier == null; this.device.position.set(d.x, (Number.isFinite(d.y) ? d.y : floor) + .14, d.z);
        const frequency = 6 + 20 * (1-K.clamp(d.time / (K.rules.fuse||40),0,1));
        const pulse = d.planted ? Math.pow(Math.max(0, Math.sin(m.time * frequency)), 5) : .2;
        this.device.children[1].material.color.setHex(pulse > .4 ? 0xff704b : 0xe4b36b); this.deviceLight.position.copy(this.device.position); this.deviceLight.position.y += .3; this.deviceLight.intensity = this.device.visible ? pulse * 1.5 : 0;
        }else{this.device.visible=false;this.deviceLight.intensity=0;}
        const slot = p.id === 0 && !p.bot ? selectedSlot : (K.weapons[p.weapon] || {}).slot;
        this.held.update(p, m, dt, slot, menu, this.camera);if(!p.alive||menu)this.held.root.visible=false;
      } else {
        const b = this.scenery.bounds, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
        if(m&&m.device&&m.mode!=='dm'){const d=m.device;this.camera.position.set(d.x+7,11,d.z+9);this.camera.lookAt(d.x,d.y || 0,d.z);}
        else {this.camera.position.set(cx+(b.maxX-b.minX)*.36 + Math.sin(this.time * .04) * 2, Math.max(15,(b.maxZ-b.minZ)*.24), cz+(b.maxZ-b.minZ)*.41); this.camera.lookAt(cx - 4, 1, cz - 9);} this.camera.fov = 67; this.camera.updateProjectionMatrix();
        this.scene.fog.near = this.atmosphere.near; this.scene.fog.far = this.atmosphere.far; this.scene.fog.color.setHex(this.atmosphere.fog); this.vignetteMaterial.uniforms.deathFade.value=0;this.device.visible = !!(m&&m.device&&m.mode!=='dm'&&m.device.carrier==null); if(m&&m.device&&m.mode!=='dm')this.device.position.set(m.device.x,(m.device.y || 0)+.14,m.device.z); this.deviceLight.intensity = 0; this.held.root.visible = false;
      }
      if(menu)this.vignetteMaterial.uniforms.deathFade.value=0;
      if(this.scenery.setOverview)this.scenery.setOverview(menu||!p||this.camera.position.y>8.5);
      this.renderer.autoClear = true; this.renderer.render(this.scene, this.camera); this.frameCalls = this.renderer.info.render.calls; this.frameTriangles = this.renderer.info.render.triangles;
      // 静的地形の影だけを一度描く。ロボットの接地影はインスタンスで更新。
      if (!this.shadowBaked) { this.renderer.shadowMap.autoUpdate = false; this.shadowBaked = true; }
      if (this.held.root.visible) { this.renderer.autoClear = false; this.renderer.clearDepth(); this.renderer.render(this.held.scene, this.held.camera); this.frameCalls += this.renderer.info.render.calls; this.frameTriangles += this.renderer.info.render.triangles; }
      this.renderer.autoClear=false;this.renderer.render(this.vignetteScene,this.vignetteCamera);this.frameCalls+=this.renderer.info.render.calls;this.frameTriangles+=this.renderer.info.render.triangles;
    }
  }
  K.View = View;
})(window.KJ);
