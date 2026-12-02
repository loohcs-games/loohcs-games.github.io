/* 描画専用。地形データを読むだけで、当たり判定や経路は変更しない。 */
(function (K) {
  'use strict';
  const T = window.THREE, P = K.presentation = {};
  P.palette = { amber: 0xf4b365, blue: 0x69d4ed, ink: 0x142534, steel: 0x344754, concrete: 0x8a8b87 };
  // r128 numeric colors are linear. Palette values are authored as display sRGB.
  P.linearColor = value => { const c=new T.Color(value); for(const k of ['r','g','b'])c[k]=c[k]<=.04045?c[k]/12.92:Math.pow((c[k]+.055)/1.055,2.4);return c; };
  P.category = w => {
    const c = w.category || w.type;
    if (['pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'melee'].includes(c)) return c;
    return w.slot === 3 ? 'melee' : w.slot === 2 ? 'pistol' : w.scope ? 'sniper' : w.pellets > 1 ? 'shotgun' : w.price < 2000 || w.damage < 27 ? 'smg' : 'rifle';
  };
  P.bounds = () => {
    const b = K.map.bounds;
    if (b && [b.minX, b.maxX, b.minZ, b.maxZ].every(Number.isFinite)) return b;
    const boxes = K.map.boxes;
    return { minX: Math.min(...boxes.map(b => b.x - b.w / 2)), maxX: Math.max(...boxes.map(b => b.x + b.w / 2)), minZ: Math.min(...boxes.map(b => b.z - b.d / 2)), maxZ: Math.max(...boxes.map(b => b.z + b.d / 2)) };
  };
  P.area = p => {
    if (typeof K.map.areaAt === 'function') { const a = K.map.areaAt(p); if (a) return typeof a === 'string' ? { name: a } : a; }
    const areas = Array.isArray(K.map.areas) ? K.map.areas : [];
    return areas.find(a => Math.abs(a.x - p.x) < a.w / 2 && Math.abs(a.z - p.z) < a.d / 2) || { name: K.map.location ? K.map.location(p) : '訓練場' };
  };
  // Navigation colors are independent of team colors and climb instructions.
  P.zones={north:'#526b57',east:'#716078',south:'#865c53',west:'#47566e',center:'#d9ddd8'};
  P.zoneAt = p => {
    if(p.zone && P.zones[p.zone])return p.zone;
    const b=P.bounds(),W=b.maxX-b.minX,D=b.maxZ-b.minZ;
    const areas=(K.map.areas||[]).filter(a=>a.w<W*.9||a.d<D*.9);
    const a=areas.find(a=>a.id===p.area)||areas.filter(a=>Math.abs(p.x-a.x)<=a.w/2&&Math.abs(p.z-a.z)<=a.d/2).sort((a,b)=>a.w*a.d-b.w*b.d)[0];
    if(a&&P.zones[a.zone])return a.zone;
    const q=a||p,dx=(q.x-(b.minX+b.maxX)/2)/(W/2),dz=(q.z-(b.minZ+b.maxZ)/2)/(D/2);
    return Math.max(Math.abs(dx),Math.abs(dz))<.2?'center':Math.abs(dx)>Math.abs(dz)?dx>0?'east':'west':dz<0?'north':'south';
  };
  P.accent = p => {
    const a = P.area(p), name = String(a.site || a.name || '');
    if (a.color != null) return a.color;
    const sites=K.map.sites||[]; const s = sites.find(s => name.indexOf(s.id) >= 0) || sites.find(s => K.dist(s, p) < (s.r || 3) + 6);
    return s ? s.id === 'A' ? P.palette.amber : P.palette.blue : 0xc9d9d9;
  };
  P.materialAt = p => {
    if(K.map.materialAt)return K.map.materialAt(p);
    const a = P.area(p); if (a.material) return a.material;
    const floor = K.map.boxes.find(b => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2 && Math.abs((p.y || 0) - (b.y + b.h)) < .25);
    return floor ? ['wood','crate'].includes(floor.kind) ? 'wood' : 'metal' : 'concrete';
  };
  P.canvasTexture = (draw, w, h) => {
    const c = document.createElement('canvas'); c.width = w || 256; c.height = h || 256; draw(c.getContext('2d'), c.width, c.height);
    const texture = new T.CanvasTexture(c); texture.encoding = T.sRGBEncoding; return texture;
  };
  P.label = (text, color, w, h, transparent) => {
    const texture = P.canvasTexture((c, W, H) => {
      if (!transparent) { c.fillStyle = '#142430'; c.fillRect(0, 0, W, H); }
      c.strokeStyle = color; c.lineWidth = 8; c.strokeRect(9, 9, W - 18, H - 18);
      c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 ' + (text.length < 3 ? 174 : 60) + 'px sans-serif';const measured=c.measureText(text).width;if(measured>W-36)c.font='900 '+Math.floor((text.length<3?174:60)*(W-36)/measured)+'px sans-serif'; c.fillText(text, W / 2, H / 2);
      if (text.length < 3) { c.font = '15px sans-serif'; c.fillText('訓練用装置 設置区画', W / 2, H - 30); }
    }, 512, 256);
    return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture, transparent: !!transparent, depthWrite: !transparent, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 }));
  };
  P.wetPatches = [];
  P.isWet = p => P.theme() === 'harbor' && (p.y || 0) < .08 && P.wetPatches.some(q => { const dx=(p.x-q.x)*q.sx,dz=(p.z-q.z)*q.sz,c=Math.cos(q.a),s=Math.sin(q.a);return Math.pow((dx*c+dz*s)/q.rx,2)+Math.pow((-dx*s+dz*c)/q.rz,2)<1; });
  P.theme = () => {
    const query = new URLSearchParams(window.location && window.location.search || '').get('theme');
    return ['harbor', 'station', 'garden', 'blocks'].includes(query) ? query : ['harbor', 'station', 'garden', 'blocks'].includes(K.map.theme) ? K.map.theme : 'harbor';
  };
  P.themes = {
    harbor: { sky: 0xa5bfdf, ground: 0x776451, ambient: .86, sun: 0xffbd80, power: 1.25, direction: [-55, 34, -65], fog: 0x8996aa, near: 44, far: 175 },
    station: { sky: 0x93b5dd, ground: 0x455065, ambient: .56, sun: 0x8da7ce, power: .26, direction: [35, 65, -40], fog: 0x192b43, near: 38, far: 150 },
    blocks: { sky: 0xe5edf0, ground: 0xa5a397, ambient: 1.12, sun: 0xf7fbff, power: .95, direction: [-18, 80, -12], fog: 0xe4e9e8, near: 1000, far: 2000 },
    garden: { sky: 0xd2ebff, ground: 0x8e9871, ambient: .9, sun: 0xfff1d5, power: 1.15, direction: [-35, 75, 25], fog: 0xc2d9dc, near: 55, far: 200 }
  };
  // Own every resource attached to this map root, including unused material variants.
  P.dispose = (root, extras) => {
    const geometries = new Set(), materials = new Set(extras || []), textures = new Set();
    root.traverse(o => { if (o.geometry) geometries.add(o.geometry); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => materials.add(m)); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); });
    materials.forEach(m => { Object.values(m).forEach(v => { if (v && v.isTexture) textures.add(v); }); if(m.uniforms) Object.values(m.uniforms).forEach(u => { if(u.value && u.value.isTexture) textures.add(u.value); }); m.dispose(); });
    geometries.forEach(g => g.dispose()); textures.forEach(t => t.dispose());
    if (root.parent) root.parent.remove(root);
  };
  class Scenery {
    constructor(scene) {
      this.parent = scene; this.scene = new T.Group(); scene.add(this.scene); this.theme = P.theme(); this.batches = new Map(); this.random = K.rng(202611); this.glows = []; this.owned = []; this.boxIndex = 0;
      this.isBlocks=K.map.id==='blocks'||K.map.theme==='blocks'; this.ceilings=[];this.tierMarks=[];
      this.materials = {}; this.makeMaterials(); this.detailMaterials();this.climbMaterials();if(this.isBlocks)this.blocksMaterials();
      for(const m of Object.values(this.materials)){if(m.color)m.color.copy(P.linearColor(m.color));if(m.emissive)m.emissive.copy(P.linearColor(m.emissive));}
      this.trainGroups = this.groupTrains(); this.build(); this.scene.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    }
    makeMaterials() {
      const texture = kind => P.canvasTexture((c, w, h) => {
        c.fillStyle = kind === 'floor' ? this.theme==='blocks'?'#b6bbb6':'#5b6263' : kind === 'wood' ? '#b49a6b' : kind === 'metal' ? '#a3acaa' : '#b9b8ac'; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 1800; i++) { const n = this.random(); c.fillStyle = n < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'; c.fillRect(this.random() * w, this.random() * h, 1 + this.random() * 3, 1); }
        if (kind === 'metal') {
          for (let x = 0; x < w; x += 24) { c.fillStyle = '#414e5340'; c.fillRect(x, 0, 6, h); c.fillStyle = '#f6f3dc44'; c.fillRect(x + 6, 0, 3, h); }
          c.fillStyle = '#3a4149'; for (let x = 12; x < w; x += 48) { c.fillRect(x, 8, 3, 3); c.fillRect(x, h - 10, 3, 3); }
        } else if (kind === 'wood') {
          for (let y = 0; y < h; y += 32) { c.fillStyle = '#332d2860'; c.fillRect(0, y, w, 2); for (let j = 0; j < 9; j++) { c.strokeStyle = '#50412c30'; c.beginPath(); c.moveTo(0, y + 4 + j * 3); c.bezierCurveTo(60, y + j * 3, 170, y + 12 + j * 2, w, y + j * 3); c.stroke(); } }
        } else {
          c.strokeStyle = '#172d3640'; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2);
          for (let i = 0; i < 9; i++) { const x = this.random() * w, y = this.random() * h; const g = c.createRadialGradient(x, y, 1, x, y, 30); g.addColorStop(0, '#1b29322b'); g.addColorStop(1, '#1b293200'); c.fillStyle = g; c.fillRect(x - 30, y - 30, 60, 60); }
          c.strokeStyle = '#30383b40'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 84); c.lineTo(80, 100); c.lineTo(110, 84); c.stroke();
        }
      });
      for (const kind of ['floor', 'wood', 'metal', 'concrete']) {
        const map = texture(kind); map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 4;
        this.materials[kind] = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: kind === 'metal' ? .045 : .022, roughness: kind === 'floor' && this.theme === 'harbor' ? .43 : .86, metalness: kind === 'metal' ? .32 : 0, color: kind === 'floor' ? this.theme === 'blocks' ? 0xf0f0e8 : this.theme === 'garden' ? 0xbcc1ae : this.theme === 'station' ? 0x7d8c98 : 0x6e8593 : 0xffffff });
      }
      for (const [key, color] of Object.entries({ trim: 0x243442, edge: 0xadb6ad, amber: 0xe4aa68, blue: 0x71bccb, skyline: 0x1a293d, dark: 0x303e4b })) this.materials[key] = new T.MeshLambertMaterial({ color });
      this.materials.light = new T.MeshBasicMaterial({ color: 0xffdc9a });
      this.materials.hazard = new T.MeshLambertMaterial({ map: P.canvasTexture((c, w, h) => { c.fillStyle = '#dfae62'; c.fillRect(0, 0, w, h); c.fillStyle = '#243340'; for (let x = -h; x < w + h; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 28, 0); c.lineTo(x + h + 28, h); c.lineTo(x + h, h); c.fill(); } }) });
    }
    detailMaterials() {
      this.materials.concrete.color.setHex(this.theme==='garden'?0xf2efdc:this.theme==='station'?0x9daeb8:0xe6ded0);
      this.materials.edge.color.setHex(this.theme==='garden'?0xe1e7db:0xaebdc2);
      const make = (kind, color, roughness) => {
        const map = P.canvasTexture((c, W, H) => {
          c.fillStyle = color; c.fillRect(0, 0, W, H);
          const rng = K.rng(kind === 'glass' ? 77 : 88);
          for(let i=0;i<900;i++){c.fillStyle=rng()<.5?'#ffffff12':'#17282518';c.fillRect(rng()*W,rng()*H,2+rng()*8,1+rng()*6);}
          if(kind==='glass'||kind==='roofglass') {
            // Opaque frosted panes: the collision wall never suggests a shoot-through window.
            for(let i=0;i<9;i++){c.fillStyle=i%2?'#537f702b':'#cce1d222';c.beginPath();c.ellipse(rng()*W,rng()*H,8+rng()*20,3+rng()*7,rng()*6,0,Math.PI*2);c.fill();}
            c.fillStyle='#f2f7d63a';c.fillRect(25,0,18,H);c.fillRect(50,0,4,H);
          } else { c.strokeStyle='#48585b80';c.lineWidth=2;for(let n=0;n<=W;n+=64){c.beginPath();c.moveTo(n,0);c.lineTo(n,H);c.moveTo(0,n);c.lineTo(W,n);c.stroke();} }
        },256,256); map.wrapS=map.wrapT=T.RepeatWrapping;
        this.materials[kind]=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.014,roughness,metalness:kind==='glass'?.12:0});
      };
      make('glass','#c2d9d7',.52); make('roofglass','#e2ece8',.6); make('tile',this.theme==='garden'?'#c5c6b4':'#7b8586',.78);
      this.materials.leaf = new T.MeshLambertMaterial({color:0x6c9955});
      this.materials.soil = new T.MeshLambertMaterial({color:0x574d3b});
      this.materials.flower = new T.MeshLambertMaterial({color:0xffffff});
      const waterMap=P.canvasTexture((c,W,H)=>{c.fillStyle='#187d8a';c.fillRect(0,0,W,H);const rng=K.rng(741);for(let i=0;i<60;i++){c.strokeStyle=i%3?'#65b7bb60':'#addbd77a';c.lineWidth=1+rng()*2;c.beginPath();c.ellipse(rng()*W,rng()*H,12+rng()*58,2+rng()*7,-.2,0,Math.PI*1.4);c.stroke();}},256,256);waterMap.wrapS=waterMap.wrapT=T.RepeatWrapping;
      this.materials.water = new T.MeshStandardMaterial({map:waterMap,bumpMap:waterMap,bumpScale:.045,color:0xffffff,roughness:.27,metalness:.16});
      this.materials.steel=new T.MeshStandardMaterial({color:0xb8c6cc,metalness:.42,roughness:.48});
      this.materials.trainLower=new T.MeshStandardMaterial({color:0x235c73,metalness:.25,roughness:.52});
      this.materials.railSteel=new T.MeshStandardMaterial({color:0x79848d,metalness:.72,roughness:.33});
      this.materials.sleeper=new T.MeshStandardMaterial({color:0x302a25,roughness:1});
      const ballast=P.canvasTexture((c,W,H)=>{c.fillStyle='#3e444a';c.fillRect(0,0,W,H);const rng=K.rng(181);for(let i=0;i<2000;i++){const x=rng()*W,y=rng()*H;c.fillStyle=['#262d32','#5c6162','#747572','#454b50'][i%4];c.beginPath();c.moveTo(x,y);c.lineTo(x+2+rng()*5,y-2);c.lineTo(x+5,y+3+rng()*4);c.lineTo(x-2,y+4);c.fill();}},256,256);ballast.wrapS=ballast.wrapT=T.RepeatWrapping;
      this.materials.ballast=new T.MeshStandardMaterial({map:ballast,bumpMap:ballast,bumpScale:.05,roughness:1});
      this.materials.waterJet=new T.MeshBasicMaterial({color:0x6cbdc9,transparent:true,opacity:.65,depthWrite:false});
      this.materials.roofglass.emissive=new T.Color(0xa2c2c6);this.materials.roofglass.emissiveIntensity=.2;
      this.materials.window = new T.MeshStandardMaterial({color:0x263e50,roughness:.27,metalness:.5});
      const atlas = P.canvasTexture((c,W,H) => {
        const labels=['TOHKAN / 物流','KR-2048','KT 7719','TK 0426','霧見  KIRIMI','１ ← 改札 → ２','白砂植物園','温室 / 栽培棟','点検済 26.11','高圧注意','消火器','避難口 →','時刻表 / 出発案内','０８  １２  ２４  ４８','栽培区画 / 03','HORTUS / 07','作業区画 04','立入注意','積載 2400 kg','← A     B →','飲料 / 冷たい飲み物','水  /  お茶','車両 / K-204','整備区画 / 02','搬入記録','02  08  14  20','SHIRASUNA','注意','TOHKAN / 31','KT 8831','研究区画','安全第一'];
        labels.forEach((t,i)=>{const x=i%4*256,y=Math.floor(i/4)*128; c.fillStyle=i===10?'#9c4b3a':i===4?'#e2e7d5':i>=20&&i<=21?'#cce6df':'#203944';c.fillRect(x+2,y+2,252,124);c.strokeStyle=i===4?'#499a8d':'#afc8bb';c.lineWidth=3;c.strokeRect(x+8,y+8,240,112);c.fillStyle=i===4?'#213b3f':'#e2e2c7';c.font='bold 21px sans-serif';c.textAlign='center';c.fillText(t,x+128,y+52);c.font='12px monospace';c.fillText('KJ  /  '+String(1000+i*173)+'  /  訓練用',x+128,y+80); if(i===12||i===24){for(let j=0;j<5;j++){c.fillStyle='#b4c2b6';c.fillRect(x+24,y+88+j*5,90+(j%3)*35,1);}}});
        // Product silhouettes, shelf price tags and a dark retrieval slot; no white emissive sheet.
        {const x=0,y=5*128;c.fillStyle='#153b46';c.fillRect(x+2,y+2,252,124);for(let row=0;row<3;row++)for(let col=0;col<6;col++){const xx=x+15+col*38,yy=y+8+row*34;c.fillStyle=['#e99b38','#4fb9b1','#d1d9aa','#bc645b'][col%4];c.fillRect(xx,yy+4,19,20);c.fillStyle='#e4dec4';c.fillRect(xx+4,yy,11,4);c.fillRect(xx-2,yy+25,23,7);c.fillStyle='#203e48';c.font='6px monospace';c.fillText('120',xx+10,yy+31);}c.fillStyle='#081821';c.fillRect(x+45,y+112,162,9);}
        {const x=0,y=3*128;c.fillStyle='#e3dfc8';c.fillRect(x+3,y+3,250,122);c.fillStyle='#153b46';c.font='bold 14px sans-serif';c.fillText('霧見駅　時刻表',x+128,y+23);for(let j=0;j<5;j++){c.font='11px monospace';c.fillText((18+j)+' | 04  16  32  48',x+128,y+42+j*16);}}
        {const x=256,y=3*128;c.fillStyle='#e2e5d7';c.fillRect(x+3,y+3,250,122);c.strokeStyle='#217d84';c.lineWidth=5;c.beginPath();c.moveTo(x+24,y+65);c.lineTo(x+230,y+65);c.stroke();for(let j=0;j<5;j++){c.fillStyle=j===2?'#d28430':'#1a5263';c.beginPath();c.arc(x+28+j*48,y+65,6,0,Math.PI*2);c.fill();c.font='10px sans-serif';c.fillText(['港口','白砂','霧見','東町','山麓'][j],x+28+j*48,y+90);}c.fillStyle='#183f4a';c.font='14px sans-serif';c.fillText('霧見線 / 各駅停車',x+128,y+28);}
      },1024,1024);
      this.materials.plate=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide});
      const serials=P.canvasTexture((c,W,H)=>{for(let i=0;i<64;i++){const x=i%8*128,y=Math.floor(i/8)*64;c.fillStyle='#273b42';c.fillRect(x+1,y+1,126,62);c.strokeStyle='#e3d9af';c.lineWidth=2;c.strokeRect(x+5,y+5,118,54);c.fillStyle='#e8e0bf';c.font='bold 19px monospace';c.textAlign='center';c.fillText('TK '+(1042+i*137),x+64,y+29);c.font='9px monospace';c.fillText('TOHKAN / '+String(i).padStart(2,'0'),x+64,y+47);}},1024,512);
      this.materials.serial=new T.MeshBasicMaterial({map:serials,side:T.DoubleSide});
      const stencil=P.canvasTexture((c,W,H)=>{c.textAlign='center';for(let i=0;i<16;i++){const x=i%4*64,y=Math.floor(i/4)*64;c.fillStyle='#ded3b7';c.font='bold 37px monospace';c.fillText(String(i+1).padStart(2,'0'),x+32,y+40);c.clearRect(x+18,y+8,2,37);c.clearRect(x+41,y+8,2,37);c.font='8px monospace';c.fillText('TOHKAN',x+32,y+54);}},256,256);
      this.materials.stencil=new T.MeshBasicMaterial({map:stencil,transparent:true,alphaTest:.1,depthWrite:false,side:T.DoubleSide});
      const glow=P.canvasTexture((c,W,H)=>{const g=c.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2);g.addColorStop(0,'#ffd5a36b');g.addColorStop(.13,'#bddfff35');g.addColorStop(.5,'#b8deff18');g.addColorStop(1,'#b8deff00');c.fillStyle=g;c.fillRect(0,0,W,H);},64,64);
      this.materials.halo=new T.SpriteMaterial({map:glow,color:this.theme==='harbor'?0xffd8a8:0xcdefff,transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false});
      this.materials.pool=new T.MeshBasicMaterial({map:glow,color:this.theme==='harbor'?0xffcf8b:0xb4dfff,transparent:true,opacity:this.theme==='station'?.13:.07,depthWrite:false,blending:T.AdditiveBlending});
      this.materials.pool.userData.lightPool=true;
      const ao=P.canvasTexture((c,W,H)=>{const g=c.createRadialGradient(W/2,H/2,3,W/2,H/2,W/2);g.addColorStop(0,'#10202975');g.addColorStop(.6,'#10202940');g.addColorStop(1,'#10202900');c.fillStyle=g;c.fillRect(0,0,W,H);},64,64);
      this.materials.contact=new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
      const concrete=this.materials.concrete.map.image.getContext('2d'), metal=this.materials.metal.map.image.getContext('2d');
      for(let i=0;i<42;i++){const x=this.random()*256,y=this.random()*256;concrete.fillStyle='#514a3622';concrete.fillRect(x,y,1+this.random()*7,10+this.random()*70);metal.fillStyle='#814e302b';metal.fillRect(x,0,1+this.random()*3,12+this.random()*80);}
      concrete.strokeStyle='#f0e8d555';concrete.strokeRect(3,3,250,250);concrete.fillStyle='#394144';for(let i=0;i<4;i++)concrete.fillRect(10+i%2*234,10+Math.floor(i/2)*234,3,3);
      // Numbers belong to individual props, never to a repeating wood texture.
    }
    climbMaterials() {
      // Two shared maps for every rim, including tier-tagged bomb props.
      for(const tier of ['low','high']){
        const color=tier==='low'?'#e9ef38':'#36dccb';
        const map=P.canvasTexture((c,W,H)=>{c.fillStyle=color;c.fillRect(0,0,W,H);c.strokeStyle='#344c49';c.lineWidth=9;
          if(tier==='low')for(let x=-H;x<W+H;x+=48){c.beginPath();c.moveTo(x,H);c.lineTo(x+H,0);c.stroke();}
          else for(let x=32;x<W;x+=64){c.beginPath();c.moveTo(x-14,48);c.lineTo(x,17);c.lineTo(x+14,48);c.stroke();}
        },256,64);map.wrapS=T.RepeatWrapping;
        this.materials['climb-'+tier]=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:this.isBlocks?.12:this.theme==='station'?.035:.07,roughness:.85});
      }
      const icons=P.canvasTexture((c,W,H)=>{
        for(let i=0;i<2;i++){const x=i*128;c.fillStyle='#685941';c.fillRect(x,0,128,128);c.strokeStyle='#e0d3ac';c.fillStyle='#e0d3ac';c.lineWidth=6;c.lineCap='round';
          c.beginPath();c.arc(x+48,i?49:30,9,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(x+48,i?61:43);c.lineTo(x+(i?58:48),i?78:70);c.lineTo(x+33,91);c.lineTo(x+52,101);c.moveTo(x+48,i?65:52);c.lineTo(x+72,54);c.moveTo(x+(i?58:48),i?78:70);c.lineTo(x+70,89);c.stroke();
          c.beginPath();c.moveTo(x+98,98);c.lineTo(x+98,28);c.moveTo(x+85,44);c.lineTo(x+98,28);c.lineTo(x+111,44);c.stroke();c.font='bold 12px sans-serif';c.textAlign='center';c.fillText(i?'しゃがみ＋ジャンプ':'ジャンプ',x+64,120);
        }
      },256,128);
      this.materials.climbIcon=new T.MeshBasicMaterial({map:icons,side:T.DoubleSide});
      if(this.isBlocks){
        const arrow=P.canvasTexture((c,W,H)=>{c.strokeStyle='#e1e5d6';c.lineWidth=9;c.beginPath();c.moveTo(W/2,H-8);c.lineTo(W/2,10);c.moveTo(10,34);c.lineTo(W/2,10);c.lineTo(W-10,34);c.stroke();},64,64);this.materials.rampArrow=new T.MeshBasicMaterial({map:arrow,transparent:true,depthWrite:false});
        this.materials.hallRoof=new T.MeshLambertMaterial({color:0xdedfd5,side:T.DoubleSide});
        this.materials.skylight=new T.MeshBasicMaterial({color:0xcfe6e8,side:T.DoubleSide});
        const beam=P.canvasTexture((c,W,H)=>{const g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#ffffff00');g.addColorStop(.45,'#f2f5e71a');g.addColorStop(.55,'#f2f5e71a');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,W,H);},64,64);
        this.materials.sunbeam=new T.MeshBasicMaterial({map:beam,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});this.materials.sunbeam.userData.lightPool=true;
      }
    }
    climbTier(b) {
      if(['wall','roof','fence','lamp','pillar','glasswall'].includes(b.kind))return null;
      if(Object.prototype.hasOwnProperty.call(b,'tier'))return ['low','high'].includes(b.tier)?b.tier:null;
      if(b.kind!=='crate')return null;
      const h=(b.y||0)>0?b.h:(b.y||0)+b.h;
      return Math.abs(h-.9)<=.06?'low':h>=1.15&&h<=1.3?'high':null;
    }
    climbEdges(b) {
      const tier=this.climbTier(b);if(!tier)return;
      const {x,z,w,d}=b,top=(b.y||0)+b.h,width=this.isBlocks&&b.kind==='crate'?.075:.035,key='climb-'+tier;
      this.tierMarks.push({index:this.boxIndex-1,tier,x,z,top,width,kind:b.kind});
      const strip=(length,h,xx,yy,zz,rot,flat)=>{
        const g=new T.PlaneGeometry(length,h);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(1,length/.3),uv.getY(i));
        if(flat)g.rotateX(-Math.PI/2);this.add(g,xx,yy,zz,key,rot);
      };
      for(const side of [-1,1]){
        strip(w,width,x,top+.01,z+side*(d/2-width/2),0,true);
        strip(d,width,x+side*(w/2-width/2),top+.01,z,Math.PI/2,true);
        // Side strips clear the shallow corner fittings without moving the collider.
        strip(w,width,x,top-width/2,z+side*(d/2+.027),side<0?Math.PI:0,false);
        strip(d,width,x+side*(w/2+.027),top-width/2,z,side*Math.PI/2,false);
        if(this.isBlocks&&b.kind==='crate'){
          const g=new T.PlaneGeometry(Math.min(.36,w*.5),Math.min(.36,b.h*.45)),uv=g.attributes.uv;
          for(let i=0;i<uv.count;i++)uv.setXY(i,((tier==='high'?1:0)+uv.getX(i))/2,uv.getY(i));
          this.add(g,x,top-.3,z+side*(d/2+.03),'climbIcon',side<0?Math.PI:0);
        }
      }
    }
    blocksMaterials() {
      const surface=(key,draw,metalness=0)=>{
        const map=P.canvasTexture(draw,256,256);map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
        this.materials[key]=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.012,roughness:.82,metalness});
      };
      surface('partition',(c,W,H)=>{
        c.fillStyle='#d9dedb';c.fillRect(0,0,W,H);
        const rng=K.rng(591);for(let i=0;i<450;i++){c.fillStyle=i%2?'#ffffff0c':'#46534c0d';c.fillRect(rng()*W,rng()*H,8+rng()*32,1+rng()*3);}
        c.strokeStyle='#8e9993';c.lineWidth=1;c.strokeRect(1,1,W-2,H-2);
        for(const x of [5,W-5])for(const y of [8,H-8]){c.fillStyle='#78857e';c.fillRect(x,y,2,2);}
      });
      surface('deck',(c,W,H)=>{
        c.fillStyle='#aeb7b5';c.fillRect(0,0,W,H);c.lineWidth=3;
        for(let y=8;y<H;y+=20)for(let x=8;x<W;x+=24){c.strokeStyle='#dce1dc';c.beginPath();c.moveTo(x,y);c.lineTo(x+6,y-5);c.stroke();c.strokeStyle='#687976';c.beginPath();c.moveTo(x+3,y+2);c.lineTo(x+9,y-3);c.stroke();}
      },.4);
      this.materials.scaffold=new T.MeshStandardMaterial({color:0x485654,roughness:.86,metalness:.35});
      this.materials.column=new T.MeshStandardMaterial({color:0x3c474b,roughness:.65,metalness:.55});
      this.materials.walkEdge=new T.MeshStandardMaterial({color:0xd4b954,roughness:.9});
      const hazard=P.canvasTexture((c,W,H)=>{c.fillStyle='#c8ac51';c.fillRect(0,0,W,H);c.strokeStyle='#303a3b';c.lineWidth=18;for(let x=-H;x<W+H;x+=40){c.beginPath();c.moveTo(x,H);c.lineTo(x+H,0);c.stroke();}},256,64);
      hazard.wrapS=T.RepeatWrapping;this.materials.columnHazard=new T.MeshStandardMaterial({map:hazard,roughness:.85});
      const stamps=P.canvasTexture((c,W,H)=>{const rng=K.rng(791);
        for(let i=0;i<64;i++){const x=i%8*128,y=Math.floor(i/8)*64;c.save();c.translate(x+64,y+32);c.rotate((i%3-1)*.045);c.fillStyle='#493a29';c.textAlign='center';c.font='bold 22px monospace';c.fillText(['TK','木箱','備品','演習'][i%4]+' '+(103+i*17),0,-2);c.font='11px sans-serif';c.fillText(['上積注意','持手 →','乾燥保管','検査済'][i%4],0,19);for(let k=0;k<8;k++)c.clearRect(-55+rng()*110,-23+rng()*45,2+rng()*5,1);c.restore();}
      },1024,512);this.materials.crateStamp=new T.MeshStandardMaterial({map:stamps,transparent:true,alphaTest:.1,depthWrite:false,roughness:1,side:T.DoubleSide});
      const thin=P.canvasTexture((c,W,H)=>{c.fillStyle='#4f4333';c.font='bold 40px sans-serif';c.textAlign='center';c.fillText('薄板',W/2,50);c.font='26px sans-serif';c.fillText('弾が通ります',W/2,96);},256,128);this.materials.thinPanel=new T.MeshStandardMaterial({map:thin,transparent:true,alphaTest:.1,depthWrite:false,roughness:1,side:T.DoubleSide});
      const wear=P.canvasTexture((c,W,H)=>{const rng=K.rng(451);for(let tile=0;tile<8;tile++){const x=tile%4*128,y=Math.floor(tile/4)*128;
        c.strokeStyle='#46514d55';c.lineWidth=2;for(let j=0;j<12;j++){let xx=x+10+rng()*90,yy=y+10+rng()*100;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+5+rng()*22,yy-2);c.stroke();}
        for(let j=0;j<3;j++){const xx=x+25+rng()*70,yy=y+25+rng()*70;c.fillStyle='#9ba39b';c.beginPath();c.arc(xx,yy,3,0,Math.PI*2);c.fill();c.fillStyle='#48534f';c.fillRect(xx-1,yy-1,2,2);}
      }},512,256);this.materials.wallWear=new T.MeshStandardMaterial({map:wear,transparent:true,depthWrite:false,roughness:1,side:T.DoubleSide});
    }
    blocksBoxDetails(b,i) {
      const {x,z,w,d,h}=b,y=b.y||0,along=w>=d,len=Math.max(w,d);
      const face=(u,v,ww,hh,key,side=1,tile=null)=>{
        const g=new T.PlaneGeometry(ww,hh),uv=g.attributes.uv;
        if(tile!==null)for(let j=0;j<uv.count;j++)uv.setXY(j,(tile%4+uv.getX(j))/4,(1-Math.floor(tile/4)+uv.getY(j))/2);
        this.add(g,x+(along?u:side*(w/2+.032)),y+v,z+(along?side*(d/2+.032):u),key,along?(side<0?Math.PI:0):side*Math.PI/2);
      };
      if(b.kind==='crate'){
        for(const side of [-1,1]){
          const g=new T.PlaneGeometry(Math.min(.8,w*.5),Math.min(.36,h*.35)),uv=g.attributes.uv,tile=(i*7+(side<0?19:0))%64;
          for(let j=0;j<uv.count;j++)uv.setXY(j,(tile%8+uv.getX(j))/8,(7-Math.floor(tile/8)+uv.getY(j))/8);
          this.add(g,x+w*((i%3-1)*.12),y+h*.43,z+side*(d/2+.028),'crateStamp',side<0?Math.PI:0);
          for(const xx of [-1,1])for(const v of [.11,h-.16])this.box(x+xx*(w/2-.07),y+v,z+side*(d/2+.012),.14,.12,.025,'railSteel');
        }
        // Packed layers have staggered panel joints, visible contact seams and continuous straps.
        // These are shallow face details, so the visible silhouette remains the solid collider.
        if(h>1.7){
          for(let yy=1.2;yy<h-.3;yy+=1.2){
            this.box(x,y+yy,z,w+.008,.045,d+.008,'trim');
            for(const side of [-1,1])this.box(x+(i%2?.14:-.14),y+yy+.12,z+side*(d/2+.01),w-.35,.12,.025,'wood',0xc5b294);
          }
          for(let layer=0;layer<Math.ceil(h/1.2);layer++){
            const base=layer*1.2,hh=Math.min(1.2,h-base),shift=(layer%2?.17:-.17);
            for(const side of [-1,1]){
              if(w>3)this.box(x+shift,y+base+hh/2,z+side*(d/2+.008),.025,hh,.018,'trim');
              if(d>3)this.box(x+side*(w/2+.008),y+base+hh/2,z+shift,.018,hh,.025,'trim');
            }
          }
          // A neutral iron rim outlines the upper route without inventing another jump tier.
          for(const side of [-1,1]){this.box(x,y+h+.006,z+side*(d/2-.017),w,.012,.035,'railSteel');this.box(x+side*(w/2-.017),y+h+.006,z,.035,.012,d,'railSteel');}
        }
      }else if(b.kind==='wall'){
        const n=Math.ceil(len/3);
        for(const side of [-1,1])for(let j=0;j<n;j++){
          const u=-len/2+(j+.5)*len/n,xx=x+(along?u:side*(w/2+.018)),zz=z+(along?side*(d/2+.018):u),zone=P.zoneAt({x:xx,z:zz,area:b.area});
          this.box(xx,y+h/2,zz,along?.035:.025,h,along?.025:.035,'edge');
          this.box(xx,y+h-.28,zz,along?len/n:.028,.32,along?.028:len/n,'edge',P.zones[zone]);
          face(u,Math.min(h*.45,1.6),Math.min(1.5,len/n-.1),Math.min(.7,h*.35),'wallWear',side,(i+j+(side<0?3:0))%8);
          // One small notice per wall at most, with varied content and size.
          if(j===Math.floor(n/2)&&i%3===0)this.plate(xx+(along?0:side*.035),y+Math.min(h-.75,2.5),zz+(along?side*.035:0),.48+(i%3)*.1,.24,[16,17,24,30,31,8][Math.floor(i/3)%6],along?(side<0?Math.PI:0):side*Math.PI/2);
        }
      }else if(b.kind==='pillar'){
        // A column through a platform gets its foot marking above the support, not buried below it.
        const foot=Math.max(y,...K.map.boxes.filter(q=>q!==b&&(q.y||0)+q.h<y+h-.6&&Math.abs(q.x-x)<(q.w+w)/2&&Math.abs(q.z-z)<(q.d+d)/2).map(q=>(q.y||0)+q.h));
        // Flanges on a closed steel core preserve the full collision footprint.
        for(const side of [-1,1]){
          this.box(x+side*(w/2-.045),y+h/2,z,.09,h,d+.025,'railSteel');
          const g=new T.PlaneGeometry(w,.45);this.add(g,x,foot+.38,z+side*(d/2+.028),'columnHazard',side<0?Math.PI:0);
          const q=new T.PlaneGeometry(d,.45);this.add(q,x+side*(w/2+.028),foot+.38,z,'columnHazard',side*Math.PI/2);
        }
      }else if(['wood','panel'].includes(b.kind)){
        // Thin sheets have battens on the back, exposed narrow edges and puncture/scuff marks.
        for(const u of [-len*.42,len*.42])this.box(x+(along?u:-.5*w-.012),y+h/2,z+(along?-.5*d-.012:u),along?.07:.025,h,along?.025:.07,'wood',0x8f7654);
        face(0,h*.52,Math.min(len*.7,.8),Math.min(h*.6,.65),'wallWear',1,i%8);
        if(len>1&&h>.8)face(0,h*.72,.62,.27,'thinPanel');
      }else if(['platform','step'].includes(b.kind)){
        // Closed kick panels, pipes and X braces: never an apparent open underpass.
        for(const side of [-1,1]){
          this.box(x,y+h-.12,z+side*(d/2+.014),w,.15,.028,'railSteel');
          this.box(x+side*(w/2+.014),y+h-.12,z,.028,.15,d,'railSteel');
          for(const axis of [0,1]){
            const span=axis?d:w,n=Math.max(1,Math.ceil(span/2.5));
            for(let j=0;j<=n;j++){
              const u=-span/2+.06+j*(span-.12)/n;
              this.box(x+(axis?side*(w/2+.015):u),y+h/2,z+(axis?u:side*(d/2+.015)),axis?.03:.075,h,axis?.075:.03,'railSteel');
            }
            if(h>.7)for(let j=0;j<n;j++)for(const slope of [-1,1]){
              const spanW=span/n-.16,spanH=h-.35,g=new T.BoxGeometry(Math.hypot(spanW,spanH),.045,.025);g.rotateZ(slope*Math.atan2(spanH,spanW));
              this.add(g,x+(axis?side*(w/2+.032):-span/2+(j+.5)*span/n),y+h/2,z+(axis?-span/2+(j+.5)*span/n:side*(d/2+.032)),'edge',axis?Math.PI/2:0);
            }
          }
          this.box(x,y+h+.009,z+side*(d/2-.025),w,.016,.05,'walkEdge');
          this.box(x+side*(w/2-.025),y+h+.009,z,.05,.016,d,'walkEdge');
        }
        this.box(x,y+h-.014,z,w,.036,d,'deck');
      }
    }
    setOverview(overview) { this.ceilings.forEach(o=>o.visible=!overview&&!(this.lowQuality&&o.material.userData.lightPool)); }
    blocksHall(b) {
      const W=b.maxX-b.minX,D=b.maxZ-b.minZ,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
      const roofY=Math.max(9.5,...K.map.boxes.filter(q=>q.kind!=='roof').map(q=>(q.y||0)+q.h+2.5));
      // Upper walls sit directly above boundary colliders, outside every walkable surface.
      for(const wall of K.map.boxes.filter(q=>q.kind==='wall'&&Math.max(q.w,q.d)>8&&
        (Math.abs(q.x-b.minX)<1||Math.abs(q.x-b.maxX)<1||Math.abs(q.z-b.minZ)<1||Math.abs(q.z-b.maxZ)<1))){
        const top=(wall.y||0)+wall.h;if(top<roofY)this.box(wall.x,(top+roofY)/2,wall.z,wall.w,roofY-top,wall.d,'edge');
      }
      this.overheadMode=true;
      // Alternating opaque panels and luminous skylights, independently hidden in the title view.
      for(let z=b.minZ;z<b.maxZ;z+=6){const span=Math.min(6,b.maxZ-z);
        this.horizontal(cx,roofY,z+span/2,W,span,'hallRoof');
        this.horizontal(cx,roofY-.035,z+span/2,W*.58,.95,'skylight');
        this.box(cx,roofY-.24,z,W,.36,.16,'railSteel');
        for(const side of [-1,1]){
          const x=cx+side*W*.29;this.box(x,roofY-.65,z+2,.08,.65,.08,'railSteel');
          this.add(new T.CylinderGeometry(.26,.42,.25,12),x,roofY-.95,z+2,'edge');
          this.horizontal(x,roofY-1.08,z+2,.6,.6,'skylight');
        }
        if(Math.round((z-b.minZ)/6)%2===0){const g=new T.PlaneGeometry(W*.35,2.6);g.rotateX(-.18);this.add(g,cx-1.2,roofY-1.7,z+span/2,'sunbeam');}
      }
      for(const side of [-1,1])this.box(cx+side*W*.29,roofY-.23,cz,.15,.25,D,'railSteel');
      this.overheadMode=false;
      // Two physical signs per area: one double-sided beam sign and one wall sign.
      // Wide canvas matches the physical panel, so Japanese glyphs are not squashed vertically.
      this.areaSigns=[];const occupied=[];
      (K.map.areas||[]).forEach((a,i)=>{
        const zone=P.zoneAt(a),color=P.zones[zone],width=Math.min(5.2,Math.max(3.4,a.w-.3)),height=1.15;
        const map=P.canvasTexture((c,W,H)=>{
          c.fillStyle=color;c.fillRect(0,0,W,H);c.strokeStyle=zone==='center'?'#67746e':'#dbe1d7';c.lineWidth=5;c.strokeRect(8,8,W-16,H-16);
          c.textAlign='center';c.textBaseline='middle';c.font='900 126px sans-serif';const measured=c.measureText(a.name).width;
          if(measured>W-72)c.font='900 '+Math.floor(126*(W-72)/measured)+'px sans-serif';
          if(zone==='center'){c.lineWidth=10;c.strokeStyle='#485650';c.strokeText(a.name,W/2,H/2);}
          c.fillStyle='#fafbf6';c.fillText(a.name,W/2,H/2);
        },1024,256);
        const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide}),geo=new T.PlaneGeometry(width,height);
        const place=(x,y,z,rot,kind)=>{const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.rotation.y=rot;mesh.userData.areaName=a.name;mesh.userData.zone=zone;mesh.userData.signKind=kind;this.scene.add(mesh);return mesh;};
        const y=6.3,z=a.z-a.d*.3,rot=zone==='east'||zone==='west'?Math.PI/2:0;
        const sx=Math.sin(rot),sz=Math.cos(rot);place(a.x+sx*.012,y,z+sz*.012,rot,'beam');place(a.x-sx*.012,y,z-sz*.012,rot+Math.PI,'beamBack');
        this.box(a.x,y+.65,z,rot?.1:width,.1,rot?width:.1,'railSteel');
        for(const side of [-1,1])this.box(a.x+(rot?0:side*width*.4),(y+.65+roofY)/2,z+(rot?side*width*.4:0),.025,roofY-y-.65,.025,'railSteel');
        const candidates=K.map.boxes.filter(q=>q.kind==='wall'&&q.h>=3&&Math.max(q.w,q.d)>=width+.2).slice().sort((p,q)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(q.x-a.x,q.z-a.z));
        let placed=false;
        for(const q of candidates){
          const along=q.w>=q.d,len=Math.max(q.w,q.d),side=(along?Math.sign(a.z-q.z):Math.sign(a.x-q.x))||1;
          const base=K.clamp(along?a.x-q.x:a.z-q.z,-len/2+width/2+.1,len/2-width/2-.1);
          for(const offset of [0,width+.2,-width-.2]){
            const u=base+offset;if(Math.abs(u)>len/2-width/2-.09)continue;
            if(occupied.some(v=>v.q===q&&v.side===side&&Math.abs(v.u-u)<width+.2))continue;
            const xx=q.x+(along?u:side*(q.w/2+.09)),zz=q.z+(along?side*(q.d/2+.09):u),yy=(q.y||0)+q.h-.95;
            place(xx,yy,zz,along?(side<0?Math.PI:0):side*Math.PI/2,'wall');occupied.push({q,side,u});placed=true;break;
          }
          if(placed)break;
        }
        this.areaSigns.push({name:a.name,zone,color,physicalSigns:placed?2:1});
      });
      // A shared atlas of training equipment is painted flat onto perimeter walls.
      // Targets, sandbags, cones and ladder must not become non-colliding cover.
      const props=P.canvasTexture((c,W,H)=>{
        c.fillStyle='#c3c3ad';c.fillRect(0,0,W,H);c.strokeStyle='#485650';c.lineWidth=5;
        for(let i=0;i<4;i++){const x=i*128;c.strokeRect(x+4,4,120,248);}
        c.fillStyle='#52605a';c.fillRect(39,60,50,77);c.fillRect(47,26,34,28);c.fillRect(22,70,13,65);c.fillRect(93,70,13,65);c.fillRect(41,142,17,64);c.fillRect(70,142,17,64);c.strokeStyle='#d8dbc7';c.beginPath();c.arc(64,92,18,0,Math.PI*2);c.stroke();
        c.strokeStyle='#536058';for(const x of [156,224]){c.beginPath();c.moveTo(x,32);c.lineTo(x,222);c.stroke();}for(let y=47;y<218;y+=24){c.beginPath();c.moveTo(156,y);c.lineTo(224,y);c.stroke();}
        c.fillStyle='#a35243';c.fillRect(293,75,45,100);c.fillStyle='#43534e';c.fillRect(304,57,23,16);c.strokeRect(311,34,31,21);c.beginPath();c.moveTo(331,64);c.lineTo(350,85);c.lineTo(350,138);c.stroke();c.font='bold 16px sans-serif';c.textAlign='center';c.fillText('消火器',320,208);
        c.fillStyle='#626b61';for(let j=0;j<3;j++)for(let i=0;i<2;i++){c.fillRect(399+i*43+(j%2?4:0),144+j*22,39,18);}c.fillStyle='#b8ad7f';c.beginPath();c.moveTo(418,127);c.lineTo(440,57);c.lineTo(462,127);c.fill();c.fillStyle='#e0dfca';c.fillRect(427,91,26,9);
      },512,256);this.materials.trainingProps=new T.MeshBasicMaterial({map:props,side:T.DoubleSide});
      const walls=K.map.boxes.filter(q=>q.kind==='wall'&&q.h>=3&&Math.max(q.w,q.d)>8);
      walls.forEach((q,i)=>{const along=q.w>=q.d,sign=along?Math.sign(cz-q.z)||1:Math.sign(cx-q.x)||1,len=Math.max(q.w,q.d);
        for(let j=0;j<Math.min(4,Math.floor(len/5));j++){const u=-len/2+3+j*5,g=new T.PlaneGeometry(.8,1.6),uv=g.attributes.uv;
          for(let k=0;k<uv.count;k++)uv.setXY(k,((i+j)%4+uv.getX(k))/4,uv.getY(k));
          const xx=q.x+(along?u:sign*(q.w/2+.04)),zz=q.z+(along?sign*(q.d/2+.04):u),rot=along?(sign<0?Math.PI:0):sign*Math.PI/2;
          this.add(g,xx,1.05,zz,'trainingProps',rot);
          const skin=(u,y,w,h,key,tint)=>{const part=new T.BoxGeometry(w,h,.025);this.add(part,xx+(along?u:sign*.022),y,zz+(along?sign*.022:u),key,rot,tint);};
          // Equipment is hung against solid perimeter walls: at most 8 cm of relief,
          // no free-standing false cover and no objects on climbable surfaces.
          if((i+j)%4===0){skin(0,1.18,.32,.48,'wood');skin(0,1.54,.22,.22,'edge');for(const side of [-1,1]){skin(side*.24,1.16,.08,.42,'wood');skin(side*.1,.73,.1,.36,'wood');}}
          if((i+j)%4===1){for(const side of [-1,1])skin(side*.24,1.05,.035,1.42,'railSteel');for(let y=.4;y<1.8;y+=.2)skin(0,y,.49,.03,'railSteel');}
          if((i+j)%4===2){const tank=new T.CylinderGeometry(.11,.11,.48,10);tank.scale(1,1,.35);this.add(tank,xx,1.05,zz,'flower',rot,0xa94636);skin(0,1.32,.09,.06,'trim');skin(.12,1.15,.025,.3,'trim');}
          if((i+j)%4===3){for(let row=0;row<3;row++)for(const side of [-1,1])skin(side*.18+(row%2?.035:0),.12+row*.12,.32,.1,'wood',0xc9c3a0);const cone=new T.ConeGeometry(.16,.42,8);cone.scale(1,1,.2);this.add(cone,xx,.6,zz,'edge',rot,0xb3a66a);}
        }
      });
      const board=P.label('積木演習棟  /  50点先取','#e0e7d7',7,1.1);board.position.set(cx,7.6,b.minZ+.6);board.userData.trainingBoard=true;this.scoreboard=board;this.scene.add(board);
      // Ramp arrows are flush with the actual step tops, pointing toward the higher end.
      for(const r of K.map.ramps||[]){
        const along=r.axis==='x',dir=r.direction||1,span=along?r.w:r.d,n=Math.max(1,Math.floor(span/1.2));
        for(let j=0;j<n;j++){const t=(j+.5)/n,u=(t-.5)*span,xx=r.x+(along?u:0),zz=r.z+(along?0:u),height=(r.y||0)+r.h*(dir>0?t:1-t);
          const step=K.map.boxes.filter(q=>q.kind==='step'&&Math.abs(xx-q.x)<q.w/2+.001&&Math.abs(zz-q.z)<q.d/2+.001).sort((a,b)=>(b.y||0)+b.h-(a.y||0)-a.h)[0];
          const yy=step?(step.y||0)+step.h:height;
          const g=new T.PlaneGeometry(.45,.55);g.rotateX(-Math.PI/2);this.add(g,xx,yy+.012,zz,'rampArrow',along?-dir*Math.PI/2:dir>0?Math.PI:0);
        }
      }
    }
    plate(x,y,z,w,h,index,rot) {
      const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,(index%4+uv.getX(i))/4,(7-Math.floor(index/4)+uv.getY(i))/8);
      this.add(geo,x,y,z,'plate',rot||0);
    }
    serial(x,y,z,w,h,index,rot) {
      const geo=new T.PlaneGeometry(w,h),uv=geo.attributes.uv,tile=index%64;
      for(let i=0;i<uv.count;i++)uv.setXY(i,(tile%8+uv.getX(i))/8,(7-Math.floor(tile/8)+uv.getY(i))/8);
      this.add(geo,x,y,z,'serial',rot||0);
    }
    horizontal(x,y,z,w,d,key,tint) {const g=new T.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);this.add(g,x,y,z,key,0,tint);}
    groupTrains() {
      // A carriage may consist of several solid side panels separated by real doors.
      // Prefer its shared roof; without one, join collinear panels across door-sized gaps.
      const groups=[],trains=K.map.boxes.filter(b=>b.kind==='train');
      for(const b of trains){
        const along=b.w>=b.d,u=along?b.x:b.z,v=along?b.z:b.x,len=along?b.w:b.d;
        const roof=K.map.boxes.find(r=>r.kind==='roof'&&r.y>=(b.y||0)+b.h-.1&&Math.abs(b.x-r.x)<=r.w/2+.1&&Math.abs(b.z-r.z)<=r.d/2+.1);
        let group=groups.find(g=>roof?g.roof===roof:!g.roof&&g.along===along&&Math.abs(g.v-v)<.1&&u-len/2<=g.max+2.5&&u+len/2>=g.min-2.5);
        if(!group){group={roof,along,v,min:u-len/2,max:u+len/2,boxes:[]};groups.push(group);}
        group.boxes.push(b);group.min=Math.min(group.min,u-len/2);group.max=Math.max(group.max,u+len/2);
      }
      for(const group of groups){
        const along=group.along;group.skins=[];
        for(const b of group.boxes.slice().sort((a,b)=>(along?a.x-b.x:a.z-b.z))){
          const u=along?b.x:b.z,len=along?b.w:b.d;
          const skin=group.skins.find(q=>Math.abs((along?q.z:q.x)-(along?b.z:b.x))<.001&&q.h===b.h&&q.y===b.y&&Math.abs((along?q.d:q.w)-(along?b.d:b.w))<.001&&Math.abs(q.hi-(u-len/2))<.002);
          if(skin){skin.members.push(b);skin.hi=u+len/2;if(along){skin.x=(skin.lo+skin.hi)/2;skin.w=skin.hi-skin.lo;}else{skin.z=(skin.lo+skin.hi)/2;skin.d=skin.hi-skin.lo;}}
          else group.skins.push({...b,lo:u-len/2,hi:u+len/2,members:[b]});
        }
      }
      return groups;
    }
    trainDetails(b) {
      const group=this.trainGroups.find(g=>g.boxes.includes(b)),skin=group.skins.find(q=>q.members.includes(b));
      if(skin.members[0]!==b)return; b=skin;
      const along=group.along,len=along?b.w:b.d,center=along?b.x:b.z,y=b.y||0,h=b.h;
      const lo=center-len/2,hi=center+len/2;
      const part=(u,v,w,hh,depth,key,side)=>this.box(b.x+(along?u-center:side*(b.w/2+depth*.5)),y+v,b.z+(along?side*(b.d/2+depth*.5):u-center),along?w:depth,hh,along?depth:w,key);
      for(const side of [-1,1]){
        part(center,.6,len,1.2,.018,'trainLower',side);
        part(center,1.22,len,.14,.028,'amber',side);
        part(center,h-.1,len,.12,.025,'edge',side);
        // Closed paired doors live on solid panels. Open doorway leaves stay on the jambs.
        const doors=[group.min+1,group.max-1].filter(u=>u-.56>=lo&&u+.56<=hi);
        for(const u of doors){part(u,1.4,1.13,2.76,.025,'trim',side);for(const hand of [-1,1]){
          part(u+hand*.27,1.4,.51,2.69,.04,'steel',side);part(u+hand*.27,2.05,.34,.67,.055,'window',side);
          part(u+hand*.07,1.1,.025,.27,.06,'dark',side);}}
        for(let u=group.min+2.35;u<group.max-1.8;u+=1.55){
          if(u-.59<lo+.06||u+.59>hi-.06||doors.some(q=>Math.abs(q-u)<1.18))continue;
          part(u,2.05,1.2,.88,.025,'trim',side);part(u,2.05,1.08,.76,.04,'window',side);
          part(u,2.39,1.04,.025,.047,'steel',side);
        }
        for(const u of [lo+.11,hi-.11]){part(u,1.45,.13,2.9,.04,'steel',side);part(u,2.05,.055,.7,.05,'window',side);}
        // Bogie frame and cylindrical wheels are inside the existing side-panel footprint.
        for(const u of [group.min+2.4,group.max-2.4])if(u-.8>=lo&&u+.8<=hi){
          part(u,.23,1.65,.38,.025,'trim',side);
          for(const axle of [-.53,.53]){const g=new T.CylinderGeometry(.25,.25,.055,12);g.rotateX(Math.PI/2);this.add(g,b.x+(along?u+axle-center:side*(b.w/2+.03)),y+.25,b.z+(along?side*(b.d/2+.03):u+axle-center),'dark',along?0:Math.PI/2);}
        }
        for(const end of [group.min,group.max])if(Math.abs(end-lo)<.01||Math.abs(end-hi)<.01){
          for(let j=0;j<4;j++)part(end+(end===group.min?1:-1)*(.04+j*.045),1.65,.028,2.25,.045,'trim',side);
        }
      }
      if(skin.members.includes(group.boxes[0])&&group.roof){const r=group.roof;
        for(const side of [-1,1]){const xx=r.x+(along?side*r.w*.25:0),zz=r.z+(along?0:side*r.d*.25);
          this.box(xx,r.y-.07,zz,along?1.6:.22,.06,along?.22:1.6,'light');
          this.box(xx,r.y-.025,zz,along?1.7:.3,.04,along?.3:1.7,'trim');this.lampGlow(xx,r.y-.12,zz);}
        for(const panel of group.boxes.filter(q=>(along?q.z:q.x)<(along?r.z:r.x))){
          this.plate(panel.x+(along?0:-panel.w/2-.03),y+2.84,panel.z+(along?-panel.d/2-.03:0),Math.min(1.25,len-.2),.2,22,along?Math.PI:-Math.PI/2);
        }
        // Door headers span only above head height, never close the traversable opening.
        for(const side of [-1,1])this.plate(r.x+(along?0:side*r.w/2),r.y-.1,r.z+(along?side*r.d/2:0),1.4,.2,4,along?(side<0?Math.PI:0):side*Math.PI/2);
      }
    }
    plants(b) {
      const {x,z,w,d,h}=b,y=b.y||0;
      const cap=K.map.boxes.filter(q=>q!==b&&q.y>=y+h-.01&&q.y<=y+h+.1&&Math.abs(q.x-x)<w/2&&Math.abs(q.z-z)<d/2&&q.w<=w+.1&&q.d<=d+.1);
      const top=Math.max(y+h,...cap.map(q=>q.y+q.h));
      this.box(x,top+.012,z,Math.max(.1,w-.18),.025,Math.max(.1,d-.18),'soil');
      for(let j=0;j<Math.min(32,Math.ceil(w*d*3));j++){
        const xx=x+(this.random()-.5)*(w-.4),zz=z+(this.random()-.5)*(d-.4);
        this.add(new T.ConeGeometry(.1,.23,5),xx,top+.12,zz,'leaf');
        this.add(new T.SphereGeometry(.065,5,3),xx,top+.26,zz,'flower',0,[0xf2ba36,0xc75280,0xe4e8dd,0x7064b8][j%4]);
      }
      // Broad leaves stay below the standing torso; tall foliage is reserved for overhead pots.
      for(const sign of [-1,1]){const xx=x+(w>d?sign*w*.28:0),zz=z+(w>d?0:sign*d*.28);
        this.add(new T.CylinderGeometry(.15,.11,.12,8),xx,top+.07,zz,'amber');
        for(let i=0;i<4;i++){const a=i*Math.PI*.5,g=new T.SphereGeometry(1,7,4);g.scale(.08,.018,.28);g.rotateX(-.05);g.rotateY(a);this.add(g,xx+Math.sin(a)*.12,top+.15,zz+Math.cos(a)*.12,'leaf',0,i%2?0x89b745:0x4f963b);}
      }
      const roof=K.map.boxes.find(r=>r.kind==='roof'&&r.y>top+1.3&&Math.abs(r.x-x)<r.w/2&&Math.abs(r.z-z)<r.d/2);
      if(roof&&roof.y-top>2.62&&Math.min(w,d)>1){const potY=roof.y-.3,chain=roof.y-potY-.12;
        this.add(new T.CylinderGeometry(.012,.012,chain,5),x,potY+.12+chain/2,z,'trim');
        this.add(new T.CylinderGeometry(.24,.16,.22,8),x,potY,z,'amber');
        for(let i=0;i<6;i++){const a=i*Math.PI/3,g=new T.SphereGeometry(1,7,4);g.scale(.12,.05,.34);g.rotateY(a);this.add(g,x+Math.sin(a)*.21,potY+.16,z+Math.cos(a)*.21,'leaf');
          for(let j=0;j<3;j++){const leaf=new T.SphereGeometry(.075,5,3);leaf.scale(.6,1.3,1);this.add(leaf,x+Math.sin(a)*.25,potY-.12-j*.1,z+Math.cos(a)*.25,'leaf');}}
      }
    }
    wallDetails(b,i) {
      const {x,z,w,h,d}=b,y=b.y||0,along=w>=d,len=Math.max(w,d);
      const random=K.rng(4201+Math.round(x*37+z*59+w*17+d*23));
      const part=(u,v,ww,hh,depth,key,side)=>this.box(x+(along?u:side*(w/2+depth*.5)),y+Math.min(v,h-hh/2-.015),z+(along?side*(d/2+depth*.5):u),along?ww:depth,hh,along?depth:ww,key);
      const face=(u,v,ww,hh,tile,side)=>this.plate(x+(along?u:side*(w/2+.065)),y+Math.min(v,h-hh/2-.015),z+(along?side*(d/2+.065):u),ww,hh,tile,along?(side<0?Math.PI:0):side*Math.PI/2);
      for(const side of [-1,1]){const n=Math.max(1,Math.ceil(len/4));
        for(let j=0;j<n;j++){const span=len/n,u=-len/2+span*(j+.5),choice=Math.floor(random()*4),ww=Math.min(1.7,span*.76);
          if(this.theme==='station'){
            part(u,1.9,ww+.12,1.12,.04,'trim',side);face(u,1.9,ww,1,choice===0?4:choice===1?12:choice===2?13:5,side);
            if(choice===3){part(u,1.17,ww,.055,.05,'amber',side);face(u,2.7,ww,.25,22,side);}
          }else if(this.theme==='garden'){
            if(choice<2){for(let a=-ww/2;a<=ww/2;a+=.23)part(u+a,1.9,.035,1.5,.045,'wood',side);for(const v of [1.3,1.9,2.5])part(u,v,ww,.035,.05,'wood',side);
              for(let k=0;k<9;k++){const g=new T.SphereGeometry(1,6,3);g.scale(.13,.06,.022);g.rotateZ(k*.7);this.add(g,x+(along?u+Math.sin(k)*ww*.3:side*(w/2+.057)),y+1.3+k*.13,z+(along?side*(d/2+.057):u+Math.sin(k)*ww*.3),'leaf',along?0:Math.PI/2);}
            }else{part(u,1.95,ww,1.12,.035,'edge',side);part(u,1.95,ww-.12,1,.05,'glass',side);part(u,1.95,.045,1.1,.06,'edge',side);face(u,1.15,ww*.8,.24,choice===2?14:26,side);}
          }else{
            if(choice===0){part(u,1.26,ww,2.35,.025,'sleeper',side);part(u,1.3,ww-.1,2.15,.04,'trainLower',side);face(u,1.95,ww*.75,.33,17,side);part(u+ww*.3,1.05,.12,.045,.06,'edge',side);}
            else if(choice===1){for(let k=0;k<3;k++)part(u+k*.13-.13,1.5,.055,2.7,.055,'railSteel',side);for(const v of [.55,1.5,2.55])part(u,v,.48,.045,.06,'trim',side);face(u+.55,1.9,.5,.4,9,side);}
            else if(choice===2){const g=new T.PlaneGeometry(Math.min(ww,1.1),1.1),uv=g.attributes.uv,tile=(i+j)%16;
              for(let v=0;v<uv.count;v++)uv.setXY(v,(tile%4+uv.getX(v))/4,(3-Math.floor(tile/4)+uv.getY(v))/4);
              this.add(g,x+(along?u:side*(w/2+.007)),y+1.9,z+(along?side*(d/2+.007):u),'stencil',along?(side<0?Math.PI:0):side*Math.PI/2);
              const ring=new T.TorusGeometry(.17,.035,6,12);this.add(ring,x+(along?u:side*(w/2+.045)),y+.66,z+(along?side*(d/2+.045):u),'railSteel',along?0:Math.PI/2);}
            else{part(u,2.05,ww,.66,.04,'trim',side);for(let k=0;k<7;k++)part(u,1.8+k*.075,ww-.12,.025,.06,'railSteel',side);face(u,1.15,.65,.3,24,side);}
          }
        }
      }
    }
    update(time,match) {
      const map=this.materials.water.map;map.offset.set(Math.sin(time*.23)*.018,time*.009);
      if(this.scoreboard){const scores=match&&match.mode==='dm'?match.scores:null,blueActor=match&&match.players.find(p=>p.side==='defend'),blueTeam=blueActor?blueActor.team:1,orangeTeam=1-blueTeam,key=scores?scores.join(':')+':'+match.dmTarget+':'+blueTeam:'title';
        if(key!==this.scoreboardKey){this.scoreboardKey=key;const texture=this.scoreboard.material.map,c=texture.image.getContext('2d');c.fillStyle='#263a3a';c.fillRect(0,0,512,256);c.fillStyle='#e4e9da';c.textAlign='center';c.font='bold 36px sans-serif';c.fillText('積木演習棟',256,60);c.font='bold 56px monospace';c.fillText(scores?String(scores[blueTeam]).padStart(2,'0')+' : '+String(scores[orangeTeam]).padStart(2,'0'):'訓練待機',256,150);c.font='bold 24px sans-serif';c.fillStyle='#91bdce';c.fillText('青',100,150);c.fillStyle='#d8b089';c.fillText('橙',412,150);c.fillStyle='#d4dbcf';c.fillText((match&&match.dmTarget||50)+'点先取 / デスマッチ',256,214);texture.needsUpdate=true;}
      }
    }
    lampGlow(x,y,z) {
      if(this.glows.length<14){const sprite=new T.Sprite(this.materials.halo);sprite.position.set(x,y,z);sprite.scale.set(.42,.42,1);this.scene.add(sprite);this.glows.push(sprite);}
      const floor=typeof K.map.floor==='function'?K.map.floor(x,z,y-.2):0;
      this.horizontal(x,(Number.isFinite(floor)?floor:0)+.034,z,5,5,'pool');
    }
    boxDetails(b,i) {
      const {x,z,w,h,d}=b,y=b.y||0,k=b.kind,along=w>=d,len=Math.max(w,d);
      // Fittings are shallow skins on solid faces; no new free-standing cover.
      const face=(u,v,width,height,tile,side=1)=>this.plate(x+(along?u:side*(w/2+.08)),y+v,z+(along?side*(d/2+.08):u),width,height,tile,along?(side<0?Math.PI:0):side*Math.PI/2);
      const part=(u,v,width,height,depth,key,side=1)=>this.box(x+(along?u:side*(w/2+depth*.25)),y+v,z+(along?side*(d/2+depth*.25):u),along?width:depth,height,along?depth:width,key);
      if(y<.1&&h>.4&&k!=='roof')this.horizontal(x,.014,z,w+.8,d+.8,'contact');
      if(this.isBlocks&&['crate','wall','pillar','platform','step','wood','panel'].includes(k)){this.blocksBoxDetails(b,i);
      } else if(k==='roof'&&this.theme==='garden'){
        for(let u=-w/2;u<=w/2;u+=2)this.box(x+u,y-.018,z,.065,.055,d,'edge');
        for(let v=-d/2;v<=d/2;v+=3)this.box(x,y-.018,z+v,w,.055,.065,'edge');
      } else if(k==='container'){
        for(const side of [-1,1]){
          this.serial(x+(along?-len*.18:side*(w/2+.024)),y+h*.68,z+(along?side*(d/2+.024):-len*.18),Math.min(1.5,len*.48),.48,i,along?(side<0?Math.PI:0):side*Math.PI/2);
          if(len>4)face(len*.26,h*.67,1.4,.4,0,side);
          for(const n of [-1,1]){part(n*len*.23,h*.45,.05,h*.78,.06,'edge',side);part(n*len*.23,h*.39,.24,.055,.07,'trim',side);}
          part(0,h*.49,.035,h-.12,.03,'trim',side);
          for(const u of [-len/2+.14,len/2-.14])for(const v of [.15,h-.15])part(u,v,.21,.19,.07,'edge',side);
          if(len>3)face(len*.3,.43,.52,.29,18,side);
        }
        // Cargo doors belong on the SHORT end, with four locking rods.
        const short=Math.min(w,d);
        for(const side of [-1,1]){
          const endX=x+(along?side*w/2:0),endZ=z+(along?0:side*d/2);
          const fitting=(u,v,ww,hh,depth,key)=>this.box(endX+(along?side*depth*.5:u),y+v,endZ+(along?u:side*depth*.5),along?depth:ww,hh,along?ww:depth,key);
          fitting(0,h*.5,short-.08,h-.12,.025,'steel');
          fitting(0,h*.5,.035,h-.12,.035,'trim');
          for(const u of [-.36,-.12,.12,.36]){fitting(u*short,h*.5,.045,h*.88,.055,'railSteel');fitting(u*short,h*.42,.16,.05,.065,'trim');}
          this.plate(endX+(along?side*.07:0),y+h*.75,endZ+(along?0:side*.07),Math.min(short*.7,.75),.29,18,along?side*Math.PI/2:side<0?Math.PI:0);
        }
      } else if(k==='wood'||k==='panel'){
        if(len>1)this.serial(x+(along?0:w/2+.024),y+h*.6,z+(along?d/2+.024:0),Math.min(len*.55,.8),Math.min(h*.34,.34),i,along?0:Math.PI/2);
      } else if(k==='train'){
        this.trainDetails(b);
      } else if(k==='glasswall'){
        for(const side of [-1,1]){part(0,.4,len,.8,.045,'concrete',side);for(let u=-len/2+.06;u<len/2;u+=1.35)part(u,h*.5,.06,h,.06,'edge',side);
          for(const v of [.8,h-.06])part(0,v,len,.07,.06,'edge',side);
          if(len>3)face(-len*.27,h*.72,1.1,.3,7,side);}
      } else if(k==='planter' && !(K.map.decorations||[]).some(q=>q.kind==='fountain'&&Math.abs(q.x-x)<w/2&&Math.abs(q.z-z)<d/2)){
        if(!this.isBlocks&&!b.tier)this.plants(b);
      } else if(k==='vending'){
        for(const side of [-1,1]){part(0,h*.53,len*.85,h*.83,.045,'trainLower',side);face(-len*.06,h*.61,len*.65,h*.61,20,side);
          part(0,h*.15,len*.55,.19,.065,'trim',side);part(len*.35,h*.55,.12,.25,.065,'dark',side);face(0,h*.94,len*.7,.18,21,side);}
        // The fascia is self-lit via the atlas. Only a small top indicator blooms.
        this.lampGlow(x,y+h-.1,z);
      } else if(k==='bench'){
        for(let u=-len/2+.15;u<len/2;u+=.2)part(u,h*.5,.025,h,.035,'trim');
        for(const u of [-len*.35,len*.35])part(u,h*.5,.05,h+.04,.04,'edge');
        if(this.theme==='station')for(const side of [-1,1])face(0,h*.76,Math.min(len*.7,1.2),.18,5,side);
      } else if(k==='counter'){
        this.box(x,y+h-.045,z,w+.035,.09,d+.035,'edge');
        if(this.theme==='garden'&&!b.tier){this.add(new T.CylinderGeometry(.09,.11,.14,8),x,y+h+.07,z,'blue');this.box(x+.12,y+h+.08,z,.15,.035,.035,'edge');}
        face(0,h*.55,Math.min(1.3,len*.7),.33,this.theme==='station'?5:14);
      } else if(k==='pillar'){
        this.box(x,y+.12,z,w+.04,.24,d+.04,'trim');if(h>2)face(0,h*.65,Math.min(.48,len*.8),.6,this.theme==='station'?4:26);
      } else if((k==='wall'||!k)&&h>2&&len>2){
        this.wallDetails(b,i);
      } else if(k==='step'||k==='platform'){
        this.box(x,y+h+.006,z-d/2+.07,w,.012,.11,this.theme==='station'?'amber':'edge');
      }
      if(this.theme==='station'&&k==='platform'){
        const longX=w>=d,long=longX?w:d,short=longX?d:w;
        for(const side of [-1,1]){
          this.box(x+(longX?0:side*(short/2-.25)),y+h+.008,z+(longX?side*(short/2-.25):0),longX?long:.28,.014,longX?.28:long,'amber');
          for(let q=-long/2+.12;q<long/2;q+=.22)for(const a of [-.07,.07])this.box(x+(longX?q:side*(short/2-.25)+a),y+h+.02,z+(longX?side*(short/2-.25)+a:q),.035,.02,.035,'edge');
        }
      }
    }
    floorDetails(b) {
      // One non-repeating map-space decal: scuffs, arrows and puddles do not tile.
      const W=b.maxX-b.minX,D=b.maxZ-b.minZ,rng=K.rng(934); P.wetPatches=[];
      const map=P.canvasTexture((c,w,h)=>{
        for(let i=0;i<190;i++){const x=rng()*w,y=rng()*h;c.strokeStyle='#0b192d14';c.lineWidth=1+rng()*3;c.beginPath();c.ellipse(x,y,16+rng()*100,8+rng()*30,rng()*6,0,Math.PI*.8);c.stroke();}
        if(this.theme==='harbor')for(let i=0;i<30;i++){c.fillStyle=i%2?'#b1c1d225':'#243e5a50';const px=rng()*w,pz=rng()*h,rx=7+rng()*24,rz=3+rng()*12,a=rng()*6;c.beginPath();c.ellipse(px,pz,rx,rz,a,0,Math.PI*2);c.fill();P.wetPatches.push({x:b.minX+px/w*W,z:b.minZ+pz/h*D,rx,rz,a,sx:w/W,sz:h/D});}
        if(this.theme==='harbor')for(const lamp of K.map.boxes.filter(q=>q.kind==='lamp'||q.kind==='roof')){
          const xx=(lamp.x-b.minX)/W*w,zz=(lamp.z-b.minZ)/D*h;
          for(let j=0;j<18;j++){c.fillStyle=j%2?'#f9ad5730':'#78c3df24';const width=(1-j/20)*12;c.fillRect(xx-width/2+(rng()-.5)*5,zz+j*3,width,1+rng()*2);}
        }
        if(this.theme==='station')this.trainGroups.forEach((group,index)=>{
          if(!group.roof)return;const roof=group.roof,along=group.along;
          for(const side of [-1,1]){const xx=(roof.x+(along?0:side*(roof.w/2+1.1))-b.minX)/W*w,zz=(roof.z+(along?side*(roof.d/2+1.1):0)-b.minZ)/D*h;
            c.save();c.translate(xx,zz);c.rotate(along?0:Math.PI/2);c.strokeStyle='#e8c364';c.fillStyle='#ebd893';c.lineWidth=2;c.strokeRect(-20,-12,40,24);c.font='bold 12px sans-serif';c.textAlign='center';c.fillText((index+1)+'号車',0,4);c.beginPath();c.moveTo(-14,18);c.lineTo(0,26);c.lineTo(14,18);c.stroke();c.restore();}
        });
        if(this.isBlocks){
          const px=x=>(x-b.minX)/W*w,pz=z=>(z-b.minZ)/D*h;
          (K.map.areas||[]).forEach((a,i)=>{c.strokeStyle=P.zones[P.zoneAt(a)];c.lineWidth=5;c.strokeRect(px(a.x-a.w/2)+7,pz(a.z-a.d/2)+7,a.w/W*w-14,a.d/D*h-14);});
          // Put the bold number and direction arrow on a free floor patch, not underneath the central prop.
          (K.map.areas||[]).forEach((a,i)=>{
            let spot=null;for(let dz=0;dz<a.d/2&&!spot;dz+=1)for(const side of [1,-1])for(let dx=0;dx<a.w/2;dx+=1){const x=a.x+dx,z=a.z+side*dz;if(!K.map.boxes.some(q=>q.y<.1&&Math.abs(x-q.x)<q.w/2+.65&&Math.abs(z-q.z)<q.d/2+.65)){spot={x,z};break;}}
            if(!spot)return;const x=px(spot.x),z=pz(spot.z),zone=P.zoneAt(a);c.save();c.translate(x,z);c.fillStyle=zone==='center'?'#59655f':P.zones[zone];c.font='bold 25px sans-serif';c.textAlign='center';c.fillText(String(i+1).padStart(2,'0'),0,7);c.strokeStyle=c.fillStyle;c.lineWidth=4;c.beginPath();c.moveTo(0,-12);c.lineTo(0,-32);c.moveTo(-8,-23);c.lineTo(0,-32);c.lineTo(8,-23);c.stroke();c.restore();
          });
          (K.map.spawns.points||[]).forEach((p,i)=>{const x=px(p.x),z=pz(p.z);c.strokeStyle='#dde2d9';c.lineWidth=1.4;c.strokeRect(x-9,z-9,18,18);c.fillStyle='#e9ece4';c.font='bold 9px monospace';c.textAlign='center';c.fillText(String(i+1).padStart(2,'0'),x,z+3);});
          // Hazard stripes stay on the floor along the perimeter, away from climb rims.
          c.strokeStyle='#707870';c.lineWidth=2;for(let x=12;x<w-12;x+=14){c.beginPath();c.moveTo(x,4);c.lineTo(x+6,11);c.moveTo(x,h-11);c.lineTo(x+6,h-4);c.stroke();}
        }
        if(this.theme==='garden')for(let i=0;i<400;i++){c.fillStyle=i%2?'#ece4b735':'#544d3420';c.fillRect(rng()*w,rng()*h,2,2);}
        for(const a of this.isBlocks?[]:K.map.areas||[]){const x=(a.x-b.minX)/W*w,y=(a.z-b.minZ)/D*h;c.save();c.translate(x,y);c.strokeStyle='#dfdfba85';c.fillStyle='#e0e4c191';c.lineWidth=2;c.beginPath();c.moveTo(0,13);c.lineTo(0,-13);c.moveTo(-5,-5);c.lineTo(0,-13);c.lineTo(5,-5);c.stroke();c.font='bold 13px monospace';c.textAlign='center';c.fillText((this.theme==='garden'?'区画 ':this.theme==='station'?'乗場 ':'')+String((K.map.areas.indexOf(a)+1)).padStart(2,'0'),0,29);c.restore();}
      },1024,1024);
      this.materials.roadMarks=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});this.horizontal((b.minX+b.maxX)/2,.026,(b.minZ+b.maxZ)/2,W,D,'roadMarks');
    }
    buildSky(cx,cz) {
      const t=this.theme==='station'?1:this.theme==='garden'||this.theme==='blocks'?2:0;
      const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{theme:{value:t}},vertexShader:'varying vec3 vRay; void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:`
        uniform float theme; varying vec3 vRay;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 d=normalize(vRay);float h=d.y;vec3 low=vec3(.72,.43,.34),high=vec3(.10,.17,.29);
          if(theme>.5){low=vec3(.035,.065,.11);high=vec3(.006,.015,.04);}if(theme>1.5){low=vec3(.78,.86,.83);high=vec3(.22,.51,.73);}
          vec3 c=mix(low,high,smoothstep(-.03,.8,h));vec2 p=d.xz/max(.18,h+.25)*2.;float n=noise(p*2.)*.57+noise(p*5.)*.28+noise(p*11.)*.15;
          float cloud=smoothstep(.47,.73,n)*smoothstep(.015,.19,h);vec3 cc=theme>1.5?vec3(.94,.95,.87):theme>.5?vec3(.085,.12,.18):vec3(.74,.62,.58);c=mix(c,cc,cloud*.65);
          if(theme>.5&&theme<1.5){vec2 stars=vec2(atan(d.x,d.z)*160.,h*240.);float star=step(.996,hash(floor(stars)))*pow(max(0.,1.-length(fract(stars)-.5)*2.),5.)*smoothstep(.08,.4,h);c+=star*(1.-cloud);}
          gl_FragColor=vec4(c,1.);}`});
      const sky=new T.Mesh(new T.SphereGeometry(235,32,20),material);sky.position.set(cx,0,cz);sky.frustumCulled=false;this.scene.add(sky);
      const sun=new T.Mesh(new T.SphereGeometry(t===1?3:5,20,12),new T.MeshBasicMaterial({color:t===1?0xe5edda:t===2?0xfff8db:0xffc58a,fog:false}));const direction=P.themes[this.theme].direction,scale=180/Math.hypot(...direction);sun.position.set(cx+direction[0]*scale,direction[1]*scale,cz+direction[2]*scale);this.scene.add(sun);
    }
    tree(x,y,z,scale) {
      this.add(new T.CylinderGeometry(.09*scale,.16*scale,2.8*scale,7),x,y+1.4*scale,z,'wood');
      for(let i=0;i<3;i++){const g=new T.IcosahedronGeometry((1-i*.14)*scale,0);g.scale(1,1.2,1);this.add(g,x+(i-1)*.3*scale,y+(2.5+i*.45)*scale,z,'leaf',i, i%2?0xb4c389:0x92b98e);}
    }
    decoration(d) {
      const b=this.bounds,far=d.kind==='farcity'||d.kind==='farhills',x=d.x==null?(far?b.minX-20:0):d.x,z=d.z==null?(far?b.minZ-50:0):d.z,y=d.y||0,s=d.scale||1;
      const outside=x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ;
      if(d.kind==='tree'||d.kind==='bush'){
        const support=K.map.boxes.find(a=>a.kind==='planter'&&Math.abs(a.x-x)<a.w/2&&Math.abs(a.z-z)<a.d/2);
        if(outside){if(d.kind==='tree')this.tree(x,y,z,s);else this.add(new T.IcosahedronGeometry(.6*s,0),x,y+.3*s,z,'leaf');}
        else if(support){if(d.kind==='tree')this.tree(x,Math.max(y,support.y+support.h),z,Math.min(s,.7));else this.add(new T.IcosahedronGeometry(.25,0),x,support.y+support.h,z,'leaf');}
        // Unsupported foliage never becomes fake cover beside a walkable lane.
        else if(d.kind==='tree'){const distances=[x-b.minX,b.maxX-x,z-b.minZ,b.maxZ-z],near=distances.indexOf(Math.min(...distances));this.tree(near===0?b.minX-4:near===1?b.maxX+4:x,y,near===2?b.minZ-4:near===3?b.maxZ+4:z,s);}
        else this.horizontal(x,y+.032,z,.35*s,.35*s,'contact');
      } else if(d.kind==='sign'&&this.isBlocks){const label=P.label(d.text||'積木演習棟','#dce5d7',2.8,.55);label.position.set(x,y,z);label.rotation.y=Math.abs(x)>Math.abs(z)?-Math.sign(x)*Math.PI/2:z>0?Math.PI:0;this.scene.add(label);
      } else if(d.kind==='sign'){this.plate(x,y,z,1.6,.42,this.theme==='station'?4:this.theme==='garden'?6:String(d.text||'').includes('A')?16:0,Math.abs(x)>8?Math.sign(x)*-Math.PI/2:0);}
      else if(d.kind==='clock'){
        const map=P.canvasTexture((c,W,H)=>{c.fillStyle='#d9dfcf';c.beginPath();c.arc(W/2,H/2,W*.47,0,Math.PI*2);c.fill();c.strokeStyle='#24414c';c.lineWidth=5;for(let i=0;i<12;i++){const a=i*Math.PI/6;c.beginPath();c.moveTo(W/2+Math.sin(a)*W*.35,H/2-Math.cos(a)*H*.35);c.lineTo(W/2+Math.sin(a)*W*.42,H/2-Math.cos(a)*H*.42);c.stroke();}c.lineWidth=7;c.beginPath();c.moveTo(W*.3,H*.38);c.lineTo(W/2,H/2);c.lineTo(W*.67,H*.25);c.stroke();},128,128);
        const mesh=new T.Mesh(new T.CircleGeometry(.48,24),new T.MeshBasicMaterial({map,side:T.DoubleSide}));mesh.position.set(x,y||3.2,z);this.scene.add(mesh);
      } else if(d.kind==='rail'){
        const along=(d.d||1)>=(d.w||1),length=along?d.d:d.w,width=along?d.w:d.d;
        this.box(x,.018,z,d.w||1.5,.035,d.d||1.5,'ballast');
        for(let q=-length/2;q<length/2;q+=.65){this.box(x+(along?0:q),.045,z+(along?q:0),along?Math.min(width,2.2):.23,.05,along?.23:Math.min(width,2.2),'sleeper');
          for(const side of [-1,1])this.box(x+(along?side*.72:q),.076,z+(along?q:side*.72),.19,.025,.19,'trim');}
        for(const side of [-1,1]){const xx=x+(along?side*.72:0),zz=z+(along?0:side*.72);
          this.box(xx,.085,zz,along?.055:length,.08,along?length:.055,'railSteel');this.box(xx,.132,zz,along?.095:length,.035,along?length:.095,'railSteel');}
        // Existing walkable surfaces stay at their collision height. A shallow coping defines the edge.
        for(const side of [-1,1]){const xx=x+(along?side*(width/2-.18):0),zz=z+(along?0:side*(width/2-.18));
          this.box(xx,.035,zz,along?.32:length,.07,along?length:.32,'concrete');
          this.box(xx,.074,zz,along?.05:length,.008,along?length:.05,'edge');
          const tx=xx+(along?side*.3:0),tz=zz+(along?0:side*.3);this.box(tx,.012,tz,along?.32:length,.024,along?length:.32,'amber');
          for(let q=-length/2;q<length/2;q+=.24)for(const n of [-.08,.08])this.box(tx+(along?n:q),.03,tz+(along?q:n),.035,.015,.035,'amber');}
      } else if(d.kind==='fountain'){
        const support=K.map.boxes.find(q=>q.kind==='planter'&&Math.abs(q.x-x)<q.w/2&&Math.abs(q.z-z)<q.d/2),fy=support?(support.y||0)+support.h:y;
        const r=Math.min(d.r||1.5,support?Math.min(support.w,support.d)*.47:1.5);
        const water=new T.CircleGeometry(r-.17,48);water.rotateX(-Math.PI/2);this.add(water,x,fy+.024,z,'water');
        // Coping is seated in the real basin box: only 4 cm above its collision top.
        const rim=new T.TorusGeometry(r-.07,.12,6,48);rim.rotateX(-Math.PI/2);rim.scale(1,.5,1);this.add(rim,x,fy-.02,z,'edge');
        for(let i=0;i<24;i++){const a=i*Math.PI/12;this.box(x+Math.cos(a)*(r-.07),fy+.042,z+Math.sin(a)*(r-.07),.035,.008,.1,'trim');}
        this.add(new T.CylinderGeometry(.09,.14,.24,10),x,fy+.12,z,'railSteel');
        this.add(new T.CylinderGeometry(.018,.055,.85,8),x,fy+.58,z,'waterJet');
        for(let j=0;j<8;j++){const a=j*Math.PI/4;for(let n=1;n<9;n++){const t=n/9;this.add(new T.SphereGeometry(.023,5,3),x+Math.cos(a)*t*.7,fy+.15+Math.sin(t*Math.PI)*.4,z+Math.sin(a)*t*.7,'waterJet');}}
        for(let i=0;i<12;i++){const a=i*Math.PI/6;this.horizontal(x+Math.cos(a)*(r+.45),.029,z+Math.sin(a)*(r+.45),.7,.6,'contact');}
      } else if(d.kind==='crane'&&outside){this.box(x,y+9,z,.65,18,.65,'amber');this.box(x+5,y+18,z,15,.45,.5,'amber');this.box(x+10,y+11,z,.045,14,.045,'trim');for(let j=0;j<6;j++)this.box(x,y+j*3,z,2,.15,1.6,'trim');}
      else if(d.kind==='farhills'&&outside){const geo=new T.ConeGeometry(18,18,7);geo.scale(1.8,1,1);this.add(geo,x,y+3,z,'leaf',0,0x688b87);}
      else if(d.kind==='farcity'&&outside){for(let i=0;i<5;i++)this.box(x+i*5,y+5+i%3*2,z,4,10+i%3*4,5,'skyline');}
    }
    themeDetails(b) {
      const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
      if(this.theme==='harbor'){
        this.horizontal(cx,-.22,b.minZ-38,170,45,'water');
        for(let i=0;i<36;i++)this.box(b.minX-45+this.random()*140,-.205,b.minZ-22-this.random()*40,1+this.random()*4,.01,.06,'edge');
        for(let j=0;j<4;j++){const x=b.minX-2,z=cz+j*2;this.box(x,.025,z,.48,.05,.48,'trim');this.add(new T.ConeGeometry(.18,.55,7),x,.3,z,'amber');this.add(new T.CylinderGeometry(.09,.12,.1,7),x,.32,z,'edge');}
        for(let j=0;j<3;j++){const x=b.maxX+3,z=cz+9+j*1.3;for(let k=0;k<5;k++)this.box(x-.5+k*.25,.13,z,.2,.08,1.1,'wood');for(const n of [-.4,.4])this.box(x+n,.065,z,.13,.1,1.1,'wood');}
        for(let i=0;i<6;i++){const x=b.maxX+2,z=b.minZ+4+i*9;this.add(new T.CylinderGeometry(.28,.32,.55,8),x,.275,z,'trim');this.box(x,.48,z,.9,.1,.2,'dark');}
      } else if(this.theme==='station'){
        for(let i=0;i<6;i++){const z=b.minZ+i*12;for(const x of [b.minX-3,b.maxX+3]){this.box(x,5,z,.15,10,.15,'edge');this.box(x,9.3,z,4,.12,.12,'dark');this.box(x,8.9,z,.04,.04,12,'trim');this.box(x,4.5,z+.06,.26,.65,.12,'dark');this.box(x,4.65,z+.14,.14,.14,.03,'light',i%2?0xe56952:0x86db9d);}}
        for(const a of (K.map.areas||[]).filter(a=>a.indoor)){
          const roof=K.map.boxes.find(q=>q.kind==='roof'&&Math.abs(q.x-a.x)<a.w/2&&Math.abs(q.z-a.z)<a.d/2);
          if(roof)this.plate(a.x,roof.y-.45,a.z,2.5,.5,4);
        }
      } else if(this.theme==='garden') {
        for(let i=0;i<18;i++){const x=b.minX-7+(i%9)*9,z=i<9?b.minZ-9:b.maxZ+9;this.tree(x,0,z,1.2+this.random()*.8);}
        for(let i=0;i<6;i++){const g=new T.ConeGeometry(22,20+i%3*7,7);g.scale(1.7,1,1);this.add(g,b.minX-40+i*24,2,b.minZ-65,'leaf',0,0x819e90);}
        // A distant greenhouse roof, outside gameplay bounds.
        for(let i=0;i<9;i++){const x=b.maxX+10+i*1.5;this.box(x,3,b.minZ-12,.08,6,12,'edge');this.box(x,6,b.minZ-12,.08,.08,12,'edge');}
      }
    }
    setQuality(low) {
      this.lowQuality=!!low;
      this.glows.forEach(o=>o.visible=!low);
      this.scene.traverse(o=>{if(o.material){const m=o.material;if(m.bumpMap||m.userData.savedBump){if(!m.userData.savedBump){m.userData.savedBump=m.bumpMap;m.userData.bumpScale=m.bumpScale;}const next=low?null:m.userData.savedBump;if(m.bumpMap!==next){m.bumpMap=next;m.needsUpdate=true;}m.bumpScale=low?0:m.userData.bumpScale;}if(m.userData.lightPool)o.visible=!low;}});
    }
    dispose() { P.dispose(this.scene,[...Object.values(this.materials),...this.owned]); this.glows.length=0; this.owned.length=0; this.batches.clear(); }
    add(geo, x, y, z, key, rot, tint) {
      const material = this.materials[key] || this.materials.concrete, name = (this.overheadMode?'ceiling:':'')+key;
      if (!this.batches.has(name)) { const mat = material.clone(); mat.vertexColors = true; this.owned.push(mat); this.batches.set(name, { material: mat, p: [], n: [], uv: [], colors: [] }); }
      const color = P.linearColor(tint == null ? 0xffffff : tint); const batch = this.batches.get(name), g = geo.index ? geo.toNonIndexed() : geo.clone();
      const matrix = new T.Matrix4().makeRotationY(rot || 0); matrix.setPosition(x, y, z); g.applyMatrix4(matrix);
      const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv && g.attributes.uv.array;
      for (let i = 0; i < p.length; i += 3) { batch.p.push(p[i], p[i + 1], p[i + 2]); batch.n.push(n[i], n[i + 1], n[i + 2]); batch.colors.push(color.r, color.g, color.b);
        if (['floor', 'wood', 'metal', 'concrete', 'glass', 'roofglass', 'ballast', 'tile', 'partition', 'deck'].includes(key)) batch.uv.push((Math.abs(n[i]) > .7 ? p[i + 2] : p[i]) / 3 + this.boxIndex * .137, (Math.abs(n[i + 1]) > .7 ? p[i + 2] : p[i + 1]) / 3 + this.boxIndex * .271);
        else batch.uv.push(uv ? uv[i / 3 * 2] : 0, uv ? uv[i / 3 * 2 + 1] : 0);
      }
      g.dispose(); geo.dispose();
    }
    box(x, y, z, w, h, d, key, tint) { this.add(new T.BoxGeometry(w, h, d), x, y, z, key, 0, tint); }
    build() {
      const scene = this.scene, b = this.bounds = P.bounds(), cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
      this.buildSky(cx, cz);
      const floor = new T.Mesh(new T.PlaneGeometry(b.maxX - b.minX + 55, b.maxZ - b.minZ + 55), this.materials.floor.clone());
      floor.material.map = this.materials.floor.map.clone(); floor.material.map.needsUpdate = true; floor.material.map.repeat.set((b.maxX - b.minX + 55) / 5, (b.maxZ - b.minZ + 55) / 5); floor.rotation.x = -Math.PI / 2; floor.position.set(cx, -.025, cz); floor.receiveShadow = true; scene.add(floor);
      this.floorDetails(b);
      for (const box of K.map.boxes) {
        this.boxIndex++; this.overheadMode=this.isBlocks&&box.kind==='roof'; this.boxDetails(box, this.boxIndex);this.climbEdges(box);
        const x = box.x, z = box.z, y = box.y || 0, h = box.h, w = box.w, d = box.d, kind = box.kind;
        const key = this.isBlocks&&kind==='wall'?'partition':this.isBlocks&&kind==='pillar'?'column':this.isBlocks&&['platform','step'].includes(kind)?'scaffold':kind === 'wood' || kind === 'crate' || kind === 'panel' || kind === 'bench' ? 'wood' : kind === 'train' ? 'steel' : kind === 'glasswall' ? 'glass' : kind === 'roof' && this.theme === 'garden' ? 'roofglass' : ['container', 'metal', 'drum', 'barrel', 'fence', 'vending', 'counter'].includes(kind) ? 'metal' : 'concrete';
        const tint = this.isBlocks&&kind==='container'?0x8b9990:this.isBlocks&&kind==='crate'?[0xe3c895,0xbe995f,0xd0b385][(this.boxIndex+Math.round(x*3+z*5)+3000)%3]:key === 'metal' ? (box.color || P.accent(box)) : undefined;
        // 外形は必ずロジックの箱と一致。意匠は表面だけに足す。
        if (kind === 'drum' || kind === 'barrel') {
          this.add(new T.CylinderGeometry(w * .5, w * .5, h, 12), x, y + h / 2, z, 'metal', 0, tint);
          for (const level of [.15, .8]) this.add(new T.CylinderGeometry(w * .51, w * .51, .055, 12), x, y + h * level, z, 'trim');
          this.box(x, y + .035, z, w, .07, d, 'trim'); continue;
        }
        if (kind === 'lamp') {
          this.box(x, y + h / 2, z, w, h, d, 'trim'); this.box(x, y + h, z, 1.1, .12, .55, 'dark'); this.box(x, y + h - .075, z, .85, .025, .4, 'light'); this.lampGlow(x, y + h - .12, z); continue;
        }
        if(kind==='roof'&&this.trainGroups.some(g=>g.roof===box)){
          // Two tiers replace the solid slab visually; its height/footprint remain the collider's.
          this.box(x,y+h*.2,z,w,h*.4,d,'trim');
          this.box(x,y+h*.7,z,Math.max(.1,w-.18),h*.6,Math.max(.1,d-.18),'steel');continue;
        }
        this.box(x, y + h / 2, z, w, h, d, key, tint);
        if (h > .35 && kind !== 'fence' && !(this.isBlocks&&['crate','panel','wood','pillar','step','platform'].includes(kind))) this.box(x, y + .12, z, w + .015, .22, d + .015, 'trim');
        if (kind === 'container') {
          this.box(x, y + h - (this.isBlocks?.056:.06), z, w + .035, .12, d + .035, 'edge');
          for (const xx of [-1, 1]) this.box(x + xx * (w / 2 - .08), y + h / 2, z, .13, h, d + .045, 'trim');
          // Serial / company plates are drawn from the shared atlas by boxDetails.
        } else if (key === 'wood'&&!(this.isBlocks&&['wood','panel'].includes(kind))) {
          for (const yy of this.isBlocks?[.1,h-.1]:[.16,h-.16]) this.box(x, y + yy, z, w + .025, this.isBlocks?.07:.15, d + .025, 'trim');
          for (const xx of [-.34, .34]) { if(this.isBlocks){const bx=x+w*xx+(this.boxIndex%3-1)*w*.035;this.box(bx,y+h/2,z,.065,h,d+.035,'railSteel');this.box(bx,y+h+.006,z,.065,.012,d,'railSteel');}else this.box(x+w*xx,y+h/2,z,.085,h,d+.035,'edge'); }
        } else if (h > 2 && key === 'concrete') {
          this.box(x, y + h - .12, z, w + .06, .24, d + .06, 'edge');
          this.box(x, y + .8, z, w + .025, .22, d + .025, 'edge', box.color || P.accent(box));
          if (Math.max(w, d) > 5) { const alongX = w > d; const xx = x + (alongX ? 0 : w / 2 + .08), zz = z + (alongX ? d / 2 + .08 : 0); this.box(xx, y + h - .55, zz, alongX ? 1.4 : .1, .075, alongX ? .1 : 1.4, 'light'); }
        }
      }
      this.overheadMode=false;
      if(this.isBlocks)this.blocksHall(b);
      for (const s of K.map.sites||[]) {
        const warm = s.id === 'A', r = s.r || 3.3, color = warm ? '#ffc178' : '#83dce9';
        for (const sign of [-1, 1]) { this.box(s.x + r * sign, .012, s.z, .08, .02, r * 2, warm ? 'amber' : 'blue'); this.box(s.x, .012, s.z + r * sign, r * 2, .02, .08, warm ? 'amber' : 'blue'); }
        const label = P.label(s.id, color, r * 1.4, r * .8, true); label.rotation.set(-Math.PI / 2,0,0); label.userData.siteFloor=s.id; label.position.set(s.x, .025 + (s.y || 0), s.z); scene.add(label);
        // 設置場所から最も近い高い壁の内側面を選ぶ。
        const wall = K.map.boxes.filter(a => a.h > 2.5 && a.y===0 && Math.max(a.w,a.d)>3).slice().sort((a, b) => K.dist(a, s) - K.dist(b, s))[0];
        if (wall) {
          const dx = s.x - wall.x, dz = s.z - wall.z, xface = Math.abs(dx) / wall.w > Math.abs(dz) / wall.d;
          const sign = P.label(s.id, color, 1.9, 1.35); sign.position.set(xface ? wall.x + Math.sign(dx) * (wall.w / 2 + .11) : wall.x, (wall.y || 0) + Math.min(wall.h - .8, 2.8), xface ? wall.z : wall.z + Math.sign(dz) * (wall.d / 2 + .11)); sign.userData.siteWall=s.id; sign.rotation.y = xface ? Math.sign(dx) * Math.PI / 2 : dz > 0 ? 0 : Math.PI; scene.add(sign);
          const name = P.label(s.name || (s.id + ' 設置区画'), color, 2.8, .48); name.position.copy(sign.position); name.position.y -= .98; name.rotation.copy(sign.rotation); scene.add(name);
        }
        // 南の進入口にも床文字を置く。上辺は北、下辺は攻めの出発口へ向ける。
        const entrance=K.map.entrances.find(e=>e.site===s.id&&e.id.endsWith('south'));
        if(entrance){
          const approach=P.label(s.id,color,2.2,1.4,true);approach.rotation.set(-Math.PI/2,0,0);approach.position.set(entrance.x,.028,entrance.z-1.5);approach.userData.siteApproach=s.id;scene.add(approach);
          const gate=K.map.boxes.filter(b=>b.y===0&&b.h>2.5&&b.w>2&&Math.abs(b.z-entrance.z)<1).sort((a,b)=>K.dist(a,entrance)-K.dist(b,entrance))[0];
          if(gate){const sign=P.label(s.id+' 進入口',color,Math.min(2.5,gate.w-.3),.75);sign.position.set(gate.x,2.2,gate.z+gate.d/2+.11);sign.userData.siteEntrance=s.id;scene.add(sign);}
        }
        const lamp = new T.PointLight(this.theme === 'station' ? 0xffd3a0 : warm ? 0xffa65a : 0x7bc9e5, this.theme === 'station' ? 2.6 : .8, 18, 1.5); lamp.position.set(s.x, s.indoor ? 3.9 : 4.7, s.z); scene.add(lamp);
      }
      for (const area of Array.isArray(K.map.areas) ? K.map.areas : []) {
        if (![area.x, area.z, area.w, area.d].every(Number.isFinite)) continue;
        // 塗装線だけなので通路を塞がない。区画データの色をそのまま使う。
        for (let z = area.z - area.d / 2 + .8; z < area.z + area.d / 2 - .5; z += 3) {
          for (const side of [-1, 1]) this.box(area.x + side * (area.w / 2 - .65), .006, z, .07, .012, 1.1, 'edge', this.isBlocks?P.zones[P.zoneAt(area)]:area.color || 0xabc5c6);
        }
        if (!this.isBlocks && area.indoor && area.id!=='train') {
          this.box(area.x, .005, area.z, area.w, .008, area.d, 'tile');
          const roof = K.map.boxes.find(b => b.kind === 'roof' && Math.abs(b.x - area.x) < area.w / 2 && Math.abs(b.z - area.z) < area.d / 2);
          if (roof) for (const side of [-1, 1]) { this.box(area.x + side * area.w * .27, roof.y - .13, area.z, .25, .08, 2.4, 'light'); this.box(area.x + side * area.w * .27, roof.y - .1, area.z, .36, .04, 2.6, 'trim'); this.lampGlow(area.x + side * area.w * .27, roof.y - .2, area.z); }
        }
      }
      const middle = new T.PointLight(this.theme==='station'?0xffd7a3:0xc8e7ef, this.theme==='station'?1.5:.7, 23, 1.6); middle.position.set(cx, 6, cz); scene.add(middle);
      for (const [side, s] of Object.entries(K.map.spawns||{})) {
        if(this.isBlocks||!['attack','defend'].includes(side)||!s||!Number.isFinite(s.x)||!Number.isFinite(s.z))continue;
        const label = P.label(side === 'attack' ? '設置班 出発口' : '解除班 出発口', side === 'attack' ? '#f6be80' : '#92dbeb', 4.8, 1.3, true); label.rotation.set(-Math.PI/2,0,side==='defend'?Math.PI:0); label.position.set(s.x, .03, s.z); scene.add(label);
        for (const n of [-1, 1]) this.box(s.x + n * 4.8, .01, s.z, .12, .025, 4.5, 'hazard');
      }
      // 遠景はすべて外接矩形の外。新しいマップにも衝突しない。
      if (!['garden','blocks'].includes(this.theme)) for (let i = 0; i < 16; i++) {
        const x = b.minX - 45 + i * 9, z = b.minZ - 24 - this.random() * 22, h = 5 + this.random() * 15;
        this.box(x, h / 2, z, 6 + this.random() * 5, h, 8, 'skyline');
        for (let j = 1; j < h - 1; j += 2.5) for (let k = -2; k <= 2; k += 2) if (this.random() > .45) this.box(x + k, j, z + 4.03, .6, .45, .04, 'light');
      }
      if (this.theme === 'harbor') for (const side of [-1, 1]) {
        const x = side < 0 ? b.minX - 12 : b.maxX + 16, z = cz - 14;
        this.box(x, 10, z, .75, 20, .75, 'dark'); this.box(x + side * 6, 20, z, 19, .65, .8, 'amber'); this.box(x + side * 12, 13, z, .09, 14, .09, 'trim');
        for (let i = 0; i < 5; i++) this.box(x, i * 3.4 + 2, z, 3, .2, 2.2, 'dark');
        this.box(x + side * 8, 1.6, cz + 18, 9, 3, 26, 'skyline'); this.box(x + side * 8, 4, cz + 24, 6, 3, 5, 'edge');
      }
      // フェンスとドラム缶は外周の外側だけに配置。
      const fenceTexture = P.canvasTexture((c, w, h) => { c.strokeStyle = '#bcc9c2'; c.lineWidth = 2; for (let x = -h; x < w + h; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke(); } }); fenceTexture.wrapS = fenceTexture.wrapT = T.RepeatWrapping; fenceTexture.repeat.set(2, 1);
      const fenceMat = this.materials.fence = new T.MeshLambertMaterial({ map: fenceTexture, transparent: true, alphaTest: .3, side: T.DoubleSide });
      if(this.theme!=='blocks')for (const x of [b.minX - .4, b.maxX + .4]) for (let z = b.minZ; z < b.maxZ; z += 6) { this.box(x, 4.5, z, .065, 3, .065, 'edge'); this.add(new T.PlaneGeometry(6, 2), x, 5, z + 3, 'fence', Math.PI / 2); }
      if(this.theme === 'harbor') for (let i = 0; i < 6; i++) { const x = b.maxX + 2 + i % 2 * 1.2, z = cz + i * 2; this.add(new T.CylinderGeometry(.48, .48, 1.15, 12), x, .58, z, 'metal', 0, i % 2 ? 0x507786 : 0xb88955); for (const y of [.2, .95]) this.add(new T.CylinderGeometry(.49, .49, .06, 12), x, y, z, 'trim'); }
      this.themeDetails(b);
      for (const decoration of K.map.decorations || []) if(!(this.isBlocks&&decoration.kind==='sign'))this.decoration(decoration);
      for (const [name,data] of this.batches) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(data.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(data.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(data.colors, 3)); g.computeBoundingSphere(); const mesh = new T.Mesh(g, data.material); mesh.castShadow = !data.material.transparent; mesh.receiveShadow = !data.material.transparent; mesh.userData.batch=name;if(name.startsWith('ceiling:')){mesh.castShadow=false;this.ceilings.push(mesh);}scene.add(mesh); }
      this.batches.clear();
    }
  }
  K.Scenery = Scenery;
})(window.KJ);
