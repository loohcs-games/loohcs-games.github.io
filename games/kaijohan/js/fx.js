(function (K) {
  'use strict';
  const T = window.THREE, P = K.presentation;
  class Effects {
    constructor(scene) {
      this.scene = scene; this.particles = Array.from({ length: 640 }, () => ({ life: 0 })); this.cursor = 0;
      this.traces = Array.from({ length: 96 }, () => ({ life: 0 })); this.traceCursor = 0;
      this.positions = new Float32Array(640 * 3); this.colors = new Float32Array(640 * 3);
      this.geometry = new T.BufferGeometry(); this.geometry.setAttribute('position', new T.BufferAttribute(this.positions, 3)); this.geometry.setAttribute('color', new T.BufferAttribute(this.colors, 3));
      const spark = P.canvasTexture((c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.2, '#fff'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, w, h); }, 32, 32);
      this.points = new T.Points(this.geometry, new T.PointsMaterial({ map: spark, size: .12, transparent: true, vertexColors: true, depthWrite: false, blending: T.AdditiveBlending })); this.points.frustumCulled = false; scene.add(this.points);
      this.linesGeometry = new T.BufferGeometry(); this.linePositions = new Float32Array(96 * 6); this.linesGeometry.setAttribute('position', new T.BufferAttribute(this.linePositions, 3)); this.lines = new T.LineSegments(this.linesGeometry, new T.LineBasicMaterial({ color: 0xffce8d, transparent: true, opacity: .6, depthWrite: false })); this.lines.frustumCulled = false; scene.add(this.lines);
      this.dummy = new T.Object3D(); this.markCursor = 0; this.markCount = 0;
      const markTexture = P.canvasTexture((c, w, h) => {
        c.translate(w / 2, h / 2); c.fillStyle = '#222931'; c.beginPath();
        for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, r = i % 2 ? 7 : 12 + (i % 3) * 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill();
        c.fillStyle = '#0e1720'; c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#c2c6bd'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 7, .3, 2.8); c.stroke();
      }, 32, 32);
      this.marks = new T.InstancedMesh(new T.PlaneGeometry(.15, .15), new T.MeshBasicMaterial({ map: markTexture, transparent: true, alphaTest: .06, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 72); this.marks.count = 0; this.marks.frustumCulled = false; scene.add(this.marks);
      // combat.js owns growth and fade in r. This shell uses exactly segment's
      // horizontal r and vertically weighted (.7) radius, with no oversized lobes.
      const cloudMap = P.canvasTexture((c, w, h) => {
        c.fillStyle = '#a7b4b9'; c.fillRect(0, 0, w, h); const random = K.rng(722);
        for (let i = 0; i < 80; i++) { const x = random() * w, y = random() * h, r = 8 + random() * 36, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? '#edf0eb66' : '#465a6d44'); g.addColorStop(1, '#a7b4b900'); c.fillStyle = g; c.fillRect(x-r, y-r, r*2, r*2); }
      }, 128, 128);
      this.smokes = new T.InstancedMesh(new T.SphereGeometry(1, 24, 16), new T.MeshLambertMaterial({ map: cloudMap, color: 0xc0c9cc, side: T.DoubleSide }), 32); this.smokes.count = 0; this.smokes.frustumCulled = false; scene.add(this.smokes);
      this.cases = Array.from({ length: 48 }, () => ({ life: 0 })); this.caseCursor = 0; this.caseMesh = new T.InstancedMesh(new T.BoxGeometry(.028, .026, .07), new T.MeshLambertMaterial({ color: 0xbd9d59 }), 48); this.caseMesh.frustumCulled = false; scene.add(this.caseMesh);
      this.projectiles = new T.InstancedMesh(new T.SphereGeometry(.105, 8, 6), new T.MeshLambertMaterial({ color: 0xa7b8a9 }), 32); this.projectiles.frustumCulled = false; scene.add(this.projectiles);
      const flashGeometry = new T.OctahedronGeometry(.14), flashMaterial = new T.MeshBasicMaterial({ color: 0xffe6a3, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false });
      this.flashes = Array.from({ length: 10 }, () => { const mesh = new T.Mesh(flashGeometry, flashMaterial); mesh.scale.set(.65, .65, 1.8); mesh.visible = false; scene.add(mesh); return { mesh, life: 0 }; });
      this.lights = Array.from({ length: 1 }, () => { const light = new T.PointLight(0xffc383, 0, 6); scene.add(light); return { light, life: 0 }; });
      this.shake = 0; this.insideSmoke = 0; 
      this.dropMaterial = new T.MeshLambertMaterial({ color: 0x647c83 });
      this.drops = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), this.dropMaterial, 96); this.drops.frustumCulled = false; scene.add(this.drops);
      this.debris = Array.from({ length: 96 }, () => ({ life: 0 })); this.debrisCursor = 0;
      this.debrisMesh = new T.InstancedMesh(new T.TetrahedronGeometry(1), new T.MeshLambertMaterial({ color: 0xffffff }), 96); this.debrisMesh.count = 0; this.debrisMesh.frustumCulled = false; scene.add(this.debrisMesh);
      this.rings = Array.from({ length: 8 }, () => ({ life: 0 })); this.ringCursor = 0;
      this.ringMesh = new T.InstancedMesh(new T.RingGeometry(.89, 1, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), 8); this.ringMesh.count = 0; this.ringMesh.frustumCulled = false; scene.add(this.ringMesh);
      this.puffs = Array.from({ length: 64 }, () => ({ life: 0 })); this.puffCursor = 0;
      this.respawns=Array.from({length:10},()=>({life:0}));this.respawnCursor=0;this.deathDust=new Map();
      this.respawnMesh=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,16,1,true),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),10);this.respawnMesh.count=0;this.respawnMesh.frustumCulled=false;scene.add(this.respawnMesh);
      this.puffGeometry = new T.BufferGeometry(); this.puffPositions = new Float32Array(192); this.puffSizes = new Float32Array(64); this.puffAlphas = new Float32Array(64);this.puffColors=new Float32Array(192);
      this.puffGeometry.setAttribute('position', new T.BufferAttribute(this.puffPositions, 3)); this.puffGeometry.setAttribute('puffSize', new T.BufferAttribute(this.puffSizes, 1)); this.puffGeometry.setAttribute('puffAlpha', new T.BufferAttribute(this.puffAlphas, 1));this.puffGeometry.setAttribute('puffColor',new T.BufferAttribute(this.puffColors,3));
      this.puffPoints = new T.Points(this.puffGeometry, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { cloud: { value: spark } }, vertexShader: 'attribute float puffSize; attribute float puffAlpha; attribute vec3 puffColor;varying vec3 tint;varying float alpha; void main(){tint=puffColor;vec4 p=modelViewMatrix*vec4(position,1.);alpha=puffAlpha;gl_PointSize=clamp(puffSize*500./max(1.,-p.z),1.,160.);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D cloud;varying float alpha;varying vec3 tint;void main(){float a=texture2D(cloud,gl_PointCoord).a;gl_FragColor=vec4(tint,a*alpha);}' })); this.puffPoints.frustumCulled = false; scene.add(this.puffPoints);
      this.ambientGeometry = new T.BufferGeometry(); this.ambientPositions = new Float32Array(144 * 3); this.ambientGeometry.setAttribute('position', new T.BufferAttribute(this.ambientPositions, 3));
      this.ambient = new T.Points(this.ambientGeometry, new T.PointsMaterial({ map: spark, color: 0xc8e2ed, size: .035, transparent: true, opacity: .26, depthWrite: false })); this.ambient.frustumCulled = false; scene.add(this.ambient);
      this.flutter = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }), 24); this.flutter.count = 0; this.flutter.frustumCulled = false; scene.add(this.flutter);
      this.setTheme(K.map.theme || 'harbor'); this.setQuality(false); this.clear();

    }
    setTheme(theme) {
      this.theme = ['harbor', 'station', 'garden', 'blocks'].includes(theme) ? theme : 'harbor'; this.ambientTime = 0;
      const random = K.rng(5917); this.motes = Array.from({ length: 144 }, () => ({ x: random() * 48 - 24, y: random() * 8 + .2, z: random() * 48 - 24, phase: random() * Math.PI * 2 }));
      this.ambient.material.color.setHex(this.theme === 'blocks' ? 0xe7e3d7 : this.theme === 'garden' ? 0xffefc1 : this.theme === 'station' ? 0xc0d9ed : 0xa1c7d9);
      this.ambient.material.size = this.theme === 'harbor' ? .025 : this.theme==='blocks'?.022:.04;this.ambient.material.opacity=this.theme==='blocks'?.12:.26;
    }
    setQuality(low) { this.lowQuality = !!low; this.ambient.visible = !low; this.flutter.visible = !low; }
    puff(x, y, z, count, size, color, duration) {
      for (let i = 0; i < count; i++) Object.assign(this.puffs[this.puffCursor++ % this.puffs.length], { x: x + (Math.random()-.5)*.25, y, z: z + (Math.random()-.5)*.25, life: duration || 1.2 + Math.random()*.6, initial: duration || 1.8, size: size || .5, color:color||[.38,.45,.49], drift: Math.random()-.5 });
    }
    ring(x, y, z, radius, color, duration) { Object.assign(this.rings[this.ringCursor++ % this.rings.length], { x, y, z, radius, color, life:duration||.55, initial:duration||.55 }); }
    chip(at, material) {
      const wood = material === 'wood', color = wood ? 0xb28c57 : material === 'metal' ? 0x91a9ad : 0xb6b4a5;
      for (let i = 0; i < (this.lowQuality ? 2 : 5); i++) Object.assign(this.debris[this.debrisCursor++ % this.debris.length], { x: at.x, y: at.y, z: at.z, vx: (Math.random()-.5)*2.4, vy: .5+Math.random()*2.5, vz: (Math.random()-.5)*2.4, life: .55+Math.random()*.6, angle: Math.random()*6, color, size: wood ? .035 : .024 });
    }
    burst(x, y, z, count, color, speed) {
      for (let i = 0; i < count; i++) { const p = this.particles[this.cursor++ % this.particles.length], v = speed || 4; Object.assign(p, { x, y, z, vx: (Math.random() - .5) * v, vy: Math.random() * v * .8, vz: (Math.random() - .5) * v, life: .25 + Math.random() * .55, color }); }
    }
    pulse(at, intensity, duration, color) { const f = this.lights.reduce((a, b) => a.life < b.life ? a : b); f.life = duration; f.initial = duration; f.power = intensity; f.light.position.set(at.x, at.y || 1, at.z); f.light.color.setHex(color || 0xffbe79); }
    event(e, m, watched) {
      if (e.type === 'round') { this.clear(); return; }
      const p = e.actor != null ? m.players[e.actor] : null;
      if (e.type === 'shot' && e.from && e.to) {
        if ((K.weapons[e.weapon] || {}).slot === 3) return;
        const t = this.traces[this.traceCursor++ % this.traces.length]; Object.assign(t, { from: e.from, to: e.to, life: .05 });
        let material = e.material || e.impactKind;
        if (!material && e.impact === 'wall') { const box = K.map.boxes.find(b => Math.abs(e.to.x-b.x)<=b.w/2+.025 && Math.abs(e.to.z-b.z)<=b.d/2+.025 && e.to.y >= (b.y || 0)-.025 && e.to.y <= (b.y || 0)+b.h+.025); material = K.map.material ? K.map.material(box) : box && box.kind; }
        material = ['wood', 'panel', 'crate'].includes(material) ? 'wood' : ['metal', 'container', 'train', 'fence', 'drum', 'lamp', 'vending'].includes(material) ? 'metal' : 'concrete';
        if (e.impact) {
          const metal = material === 'metal'; if (metal || e.impact === 'robot') this.burst(e.to.x,e.to.y,e.to.z, e.impact === 'robot' ? 10 : 7, e.impact === 'robot' ? [.25,.8,1] : [1,.67,.24], 4);
          if (e.impact === 'wall') { this.chip(e.to,material); if (!metal) this.puff(e.to.x,e.to.y,e.to.z,2,.22); }
        }
        if (e.impact === 'wall' && e.normal) {
          const n = e.normal;
          if (Math.hypot(n.x,n.y,n.z) > .5) {
            this.dummy.position.set(e.to.x+n.x*.012,e.to.y+n.y*.012,e.to.z+n.z*.012); this.dummy.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(n.x,n.y,n.z));
            this.dummy.scale.set(material === 'wood' ? .7 : 1, material === 'wood' ? 1.6 : 1, 1); this.dummy.updateMatrix(); const index = this.markCursor++ % 72;
            this.marks.setMatrixAt(index,this.dummy.matrix); this.marks.setColorAt(index,new T.Color(material === 'wood' ? 0xe3b77e : material === 'metal' ? 0xb0cbd1 : 0xe4dfca)); this.marks.count = this.markCount = Math.min(72,this.markCount+1); this.marks.instanceMatrix.needsUpdate = true; this.marks.instanceColor.needsUpdate = true;
          }
        }
        if (!e.pellet && p) {
          const s = Math.sin(p.yaw), c = Math.cos(p.yaw), casing = this.cases[this.caseCursor++ % this.cases.length]; Object.assign(casing, { x: p.x + c * .22, y: e.from.y - .15, z: p.z + s * .22, vx: c * 2 + s * .5, vy: 2.1, vz: s * 2 - c * .5, life: 1.5, angle: Math.random() * 6 });
          const f = this.flashes[p.id % this.flashes.length]; f.life = .05; f.mesh.position.set(p.x + s * .7 + c * .2, e.from.y - .25, p.z - c * .7 + s * .2); f.mesh.rotation.set(0,-p.yaw,Math.random()*3); f.mesh.visible = p.id !== watched;
          this.pulse(f.mesh.position, 1.1, .055);
        }
      } else if (e.type === 'hit') { this.burst(e.x, e.y, e.z, e.part === 'head' ? 16 : 7, [.25, .78, 1]); if(e.target===watched)this.shake=Math.max(this.shake,.018); }
      else if (e.type === 'blastHit') { const a = m.players[e.target]; if (a) this.burst(a.x, a.y + 1, a.z, 45, [.4, .85, 1], 7); }
      else if (e.type === 'kill') { const a = m.players[e.target]; if (a) { this.burst(a.x, a.y + 1.1, a.z, 32, [.4, .8, 1], 5); this.puff(a.x,a.y+.6,a.z,6,.45); } }
      else if ((e.type==='jump'||e.type==='land')&&p) {
        const x=Number.isFinite(e.x)?e.x:p.x,y=Number.isFinite(e.y)?e.y:p.y||0,z=Number.isFinite(e.z)?e.z:p.z;
        const support=K.map.boxes.find(b=>Math.abs((b.y||0)+b.h-y)<.09&&Math.abs(x-b.x)<=b.w/2+.05&&Math.abs(z-b.z)<=b.d/2+.05),material=support&&support.kind==='crate'?'wood':support&&K.map.material?K.map.material(support):support&&support.kind;
        const strength=e.type==='land'?K.clamp((Number(e.speed)||0)/7,.25,1.25):e.kind==='crouch'?1:.55;
        if(this.theme==='harbor'&&y<.08&&P.isWet&&P.isWet({x,y,z})){this.burst(x,y+.04,z,Math.ceil(strength*7),[.4,.62,.7],.8);this.ring(x,y+.025,z,.35*strength,0x91c4d1);}
        else this.puff(x,y+.04,z,Math.ceil(strength*(this.lowQuality?2:4)),.11+strength*.1,['wood','panel','crate'].includes(material)?[.48,.39,.27]:this.theme==='garden'?[.46,.44,.34]:[.48,.48,.44],.27+strength*.12);
      }
      else if(e.type==='respawn'){
        const a=p||e,at={x:Number.isFinite(e.x)?e.x:a.x,y:Number.isFinite(e.y)?e.y:a.y||0,z:Number.isFinite(e.z)?e.z:a.z};
        if(Number.isFinite(at.x)&&Number.isFinite(at.z)){Object.assign(this.respawns[this.respawnCursor++%10],at,{life:.4});this.ring(at.x,at.y+.025,at.z,.7,0xdafaff,.4);this.burst(at.x,at.y+.05,at.z,this.lowQuality?10:22,[.7,.91,1],1.7);this.deathDust.delete(e.actor);}
      }
      else if(e.type==='shield'){
        const a=m.players.find(p=>p.id===e.target),x=Number.isFinite(e.x)?e.x:a&&a.x,y=Number.isFinite(e.y)?e.y:a&&(a.y||0)+.9,z=Number.isFinite(e.z)?e.z:a&&a.z;
        if(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z))this.burst(x,y,z,this.lowQuality?5:12,[.8,.96,1],3);
      }
      else if (e.type === 'step' && p) { if (this.theme === 'harbor' && (P.isWet ? P.isWet(p) : false)) { this.burst(p.x,p.y+.04,p.z,4,[.4,.62,.7],.7); this.ring(p.x,p.y+.025,p.z,.23,0x91c4d1); } else if (p.id !== watched) this.puff(p.x,p.y+.05,p.z,1,.14); }
      else if (e.type === 'grenade' && e.kind !== 'smoke') { this.burst(e.x, e.y, e.z, e.kind === 'flash' ? 45 : 90, e.kind === 'flash' ? [1, 1, 1] : [1, .48, .13], 9); this.pulse(e, 5, .3, e.kind === 'flash' ? 0xffffff : 0xffa343); this.ring(e.x,Math.max(.025,e.y || .025),e.z,e.kind === 'flash' ? 2 : 3.8,e.kind === 'flash' ? 0xdfefff : 0xffb76c); if(e.kind !== 'flash') this.puff(e.x,e.y,e.z,12,1.3); const listener = m.players[watched]; if (listener) this.shake = Math.max(this.shake, .12 / (1 + K.dist(listener, e) * .12)); }
      else if (e.type === 'explode') { this.burst(e.x, 1, e.z, 240, [.3, .8, 1], 20); this.pulse(e, 12, .8, 0x80e1ff); this.shake = .3; this.ring(e.x,.04,e.z,9,0x8deaff); this.puff(e.x,1,e.z,20,2); }
    }
    clear() {
      for (const list of [this.particles,this.traces,this.cases,this.debris,this.rings,this.puffs,this.respawns]) list.forEach(p => { p.life = 0; });
      this.deathDust.clear();this.markCount = this.markCursor = 0; this.shake = this.insideSmoke = 0;
      for (const mesh of [this.marks,this.smokes,this.projectiles,this.drops,this.caseMesh,this.debrisMesh,this.ringMesh,this.flutter,this.respawnMesh]) mesh.count = 0;
      for (const geometry of [this.geometry,this.linesGeometry,this.puffGeometry,this.ambientGeometry]) geometry.setDrawRange(0,0);
      this.lights.forEach(f => { f.life = 0; f.light.intensity = 0; }); this.flashes.forEach(f => { f.life = 0; f.mesh.visible = false; });
    }
    render(m, p, dt) {
      // A short particle release matches the corpse's DM dissolve, once per death.
      if(m&&m.mode==='dm')for(const a of m.players){
        if(a.alive){this.deathDust.delete(a.id);continue;}
        const age=m.time-a.deathTime;if(age>=.55&&age<1&&this.deathDust.get(a.id)!==a.deathTime){this.deathDust.set(a.id,a.deathTime);this.burst(a.x,(a.y||0)+.25,a.z,this.lowQuality?8:16,[.55,.8,.9],1.4);}
      }
      let count = 0;
      for(const a of this.respawns)if(a.life>0){a.life=Math.max(0,a.life-dt);const age=1-a.life/.4,h=.3+1.7*Math.min(1,age*3),radius=.28+age*.16;this.dummy.position.set(a.x,a.y+h*.5,a.z);this.dummy.rotation.set(0,0,0);this.dummy.scale.set(radius,h,radius);this.dummy.updateMatrix();this.respawnMesh.setMatrixAt(count,this.dummy.matrix);this.respawnMesh.setColorAt(count++,new T.Color(0xc9f4ff).multiplyScalar(Math.min(1,a.life/.14)));}
      this.respawnMesh.count=count;this.respawnMesh.instanceMatrix.needsUpdate=true;if(this.respawnMesh.instanceColor)this.respawnMesh.instanceColor.needsUpdate=true;
      count = 0;
      for (const a of this.particles) if (a.life > 0) {
        a.life -= dt; a.vy -= dt * 8; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
        if (a.y < .03) { a.y = .03; a.vy = Math.abs(a.vy) * .25; a.vx *= .9; a.vz *= .9; }
        const at = count * 3; this.positions[at] = a.x; this.positions[at + 1] = a.y; this.positions[at + 2] = a.z; const fade = Math.max(0, Math.min(1, a.life * 4)); this.colors[at] = a.color[0] * fade; this.colors[at + 1] = a.color[1] * fade; this.colors[at + 2] = a.color[2] * fade; count++;
      }
      this.geometry.setDrawRange(0, count); this.geometry.attributes.position.needsUpdate = this.geometry.attributes.color.needsUpdate = true;
      count = 0;
      for (const t of this.traces) if (t.life > 0) { t.life -= dt; this.linePositions.set([t.from.x, t.from.y, t.from.z, t.to.x, t.to.y, t.to.z], count++ * 6); }
      this.linesGeometry.setDrawRange(0, count * 2); this.linesGeometry.attributes.position.needsUpdate = true;
      count = 0;
      for (const a of this.cases) if (a.life > 0) { a.life -= dt; a.vy -= dt * 9; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; if (a.y < .035) { a.y = .035; a.vy *= -.25; a.vx *= .8; a.vz *= .8; } else a.angle += dt * 15; this.dummy.position.set(a.x, a.y, a.z); this.dummy.rotation.set(a.angle, a.angle * .7, 0); this.dummy.scale.setScalar(1); this.dummy.updateMatrix(); this.caseMesh.setMatrixAt(count++, this.dummy.matrix); }
      this.caseMesh.count = count; this.caseMesh.instanceMatrix.needsUpdate = true;
      for (const f of this.flashes) { f.life -= dt; if (f.life <= 0) f.mesh.visible = false; }
      for (const f of this.lights) { f.life = Math.max(0, f.life - dt); f.light.intensity = f.life > 0 ? f.power * f.life / f.initial : 0; }
      this.shake *= Math.exp(-dt * 5); this.insideSmoke = 0;
      const smokes = m ? m.smokes || [] : []; this.smokes.count = Math.min(32,smokes.length);
      for (let i = 0; i < this.smokes.count; i++) {
        const cloud = smokes[i], radius = Math.max(0, Number.isFinite(cloud.r) ? cloud.r : 4.2), y = cloud.y || 1.7;
        this.dummy.position.set(cloud.x,y,cloud.z); this.dummy.rotation.set(0,0,0); this.dummy.scale.set(radius,radius/.7,radius); this.dummy.updateMatrix(); this.smokes.setMatrixAt(i,this.dummy.matrix);
        const eyeDistance = p ? Math.hypot(p.x-cloud.x,p.z-cloud.z,((p.y || 0)+(p.crouch?1.04:1.58)-y)*.7) : Infinity;
        if(eyeDistance < radius) this.insideSmoke = Math.max(this.insideSmoke,K.clamp((radius-eyeDistance)/.16,0,1));
      }
      this.smokes.instanceMatrix.needsUpdate = true;
      this.renderDetail(p, dt);
      const grenades = m ? m.grenades || [] : []; this.projectiles.count = Math.min(32, grenades.length);
      for (let i = 0; i < this.projectiles.count; i++) { const g = grenades[i]; this.dummy.position.set(g.x, g.y, g.z); this.dummy.rotation.set(m.time * 9, i, 0); this.dummy.scale.setScalar(1); this.dummy.updateMatrix(); this.projectiles.setMatrixAt(i, this.dummy.matrix); } this.projectiles.instanceMatrix.needsUpdate = true;
      count = 0;
      for (const d of (m ? m.drops || [] : []).slice(0, 24)) { const w = K.weapons[d.gear && d.gear.id] || {}, len = w.slot === 2 ? .36 : .72;
        for (const part of [[0, .1, 0, len, .1, .13], [len * .5, .1, 0, .25, .04, .04], [-.12, .1, .1, .1, .07, .18]]) { this.dummy.position.set(d.x + part[0], (d.y || 0) + part[1], d.z + part[2]); this.dummy.rotation.set(0, 0, 0); this.dummy.scale.set(part[3], part[4], part[5]); this.dummy.updateMatrix(); this.drops.setMatrixAt(count++, this.dummy.matrix); }
      }
      this.drops.count = count; this.drops.instanceMatrix.needsUpdate = true;
    }
    renderDetail(p, dt) {
      let count = 0;
      for (const a of this.debris) if (a.life > 0) {
        a.life -= dt; a.vy -= dt*8; a.x += a.vx*dt; a.y += a.vy*dt; a.z += a.vz*dt; a.angle += dt*9;
        if(a.y < .025){a.y=.025;a.vy=Math.abs(a.vy)*.2;}
        this.dummy.position.set(a.x,a.y,a.z); this.dummy.rotation.set(a.angle,a.angle*.7,0); this.dummy.scale.setScalar(a.size*K.clamp(a.life*5,0,1)); this.dummy.updateMatrix(); this.debrisMesh.setMatrixAt(count,this.dummy.matrix); this.debrisMesh.setColorAt(count++,new T.Color(a.color));
      }
      this.debrisMesh.count=count; this.debrisMesh.instanceMatrix.needsUpdate=true; if(this.debrisMesh.instanceColor)this.debrisMesh.instanceColor.needsUpdate=true;
      count=0;
      for(const a of this.rings) if(a.life>0){a.life-=dt;const age=1-a.life/a.initial,r=a.radius*Math.max(.02,age);this.dummy.position.set(a.x,a.y,a.z);this.dummy.rotation.set(-Math.PI/2,0,0);this.dummy.scale.setScalar(r);this.dummy.updateMatrix();this.ringMesh.setMatrixAt(count,this.dummy.matrix);const color=new T.Color(a.color).multiplyScalar(Math.max(0,1-age));this.ringMesh.setColorAt(count++,color);}
      this.ringMesh.count=count;this.ringMesh.instanceMatrix.needsUpdate=true;if(this.ringMesh.instanceColor)this.ringMesh.instanceColor.needsUpdate=true;
      count=0;
      for(const a of this.puffs) if(a.life>0){a.life-=dt;a.y+=dt*.32;a.x+=a.drift*dt*.25;this.puffPositions.set([a.x,a.y,a.z],count*3);this.puffColors.set(a.color,count*3);this.puffSizes[count]=a.size*(1+(a.initial-a.life)*.7);this.puffAlphas[count]=Math.max(0,a.life/a.initial)*.3;count++;}
      this.puffGeometry.setDrawRange(0,count); for(const attr of Object.values(this.puffGeometry.attributes))attr.needsUpdate=true;
      this.ambientTime+=dt; const t=this.ambientTime,b=P.bounds(),cx=p?p.x:(b.minX+b.maxX)/2,cz=p?p.z:(b.minZ+b.maxZ)/2;
      const wrap = n => ((n+24)%48+48)%48-24;
      for(let i=0;i<this.motes.length;i++){const a=this.motes[i],rain=this.theme==='harbor';this.ambientPositions.set([cx+wrap(a.x-cx+t*(rain?.2:.04)),rain?((a.y-t*1.5)%8+8)%8:a.y+Math.sin(t*.3+a.phase)*.3,cz+wrap(a.z-cz)],i*3);}
      this.ambientGeometry.setDrawRange(0,this.lowQuality?0:this.theme==='blocks'?72:144);this.ambientGeometry.attributes.position.needsUpdate=true;
      this.flutter.count=this.lowQuality||this.theme==='harbor'||this.theme==='blocks'?0:24;
      for(let i=0;i<this.flutter.count;i++){const a=this.motes[Math.floor(i/2)],wing=i%2?1:-1,flap=Math.sin(t*(this.theme==='station'?19:12)+a.phase),x=cx+wrap(a.x-cx+Math.sin(t*.3+a.phase)),z=cz+wrap(a.z-cz+Math.cos(t*.4+a.phase));this.dummy.position.set(x+wing*.025,1.1+a.y*.35+Math.sin(t*.6+a.phase)*.3,z);this.dummy.rotation.set(Math.PI/2,wing*flap*.9,a.phase);this.dummy.scale.set(.075,.055,1);this.dummy.updateMatrix();this.flutter.setMatrixAt(i,this.dummy.matrix);this.flutter.setColorAt(i,new T.Color(this.theme==='station'?0xc4cbad:i%6<2?0xf6c25e:i%6<4?0xe8eee6:0x85baca));}
      this.flutter.instanceMatrix.needsUpdate=true;if(this.flutter.instanceColor)this.flutter.instanceColor.needsUpdate=true;
    }

  }
  K.Effects = Effects;
})(window.KJ);
