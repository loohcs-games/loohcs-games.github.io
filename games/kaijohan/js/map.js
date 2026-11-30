/* 共通の地形、移動、視線、経路。描画に依存しない。 */
(function(root){
  'use strict';
  const K=root.KJ || require('./data.js');
  if(typeof module!=='undefined')for(const id of ['harbor','station','garden'])require('./maps/'+id+'.js');
  const instances={};
  K.setMap=function(id){
    if(!K.mapLayouts[id])throw new Error('未知のマップ: '+id);
    if(instances[id])return K.map=instances[id];
    const data=K.mapLayouts[id](),{boxes,ramps,areas,decorations,entrances,tactical,sites,spawns,bounds}=data;
    function areaAt(p){return areas.find(a=>Math.abs(p.x-a.x)<=a.w/2&&Math.abs(p.z-a.z)<=a.d/2) || areas.reduce((a,b)=>K.dist(p,a)<K.dist(p,b)?a:b);}
  // 水平の空間索引。移動・経路の短い検査で全箱を毎回調べない。
  const cells=new Map(),cellSize=4;
  for(const b of boxes)for(let x=Math.floor((b.x-b.w/2-1)/cellSize);x<=Math.floor((b.x+b.w/2+1)/cellSize);x++)for(let z=Math.floor((b.z-b.d/2-1)/cellSize);z<=Math.floor((b.z+b.d/2+1)/cellSize);z++){
    const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(b);
  }
  const local=(x,z)=>cells.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize)) || [];
  function overlaps(x, z, r, b) {
    const dx = x - K.clamp(x, b.x - b.w / 2, b.x + b.w / 2), dz = z - K.clamp(z, b.z - b.d / 2, b.z + b.d / 2);
    return dx * dx + dz * dz < r * r - 1e-9;
  }
  function free(x, z, y, r, height) {
    return !local(x,z).some(b => b.solid !== false && y < b.y + b.h - .0001 && y + height > b.y + .0001 && overlaps(x, z, r, b));
  }
  function floor(x, z, maxY, radius) {
    let y = 0; const r = radius == null ? K.rules.radius : radius;
    for (const b of local(x,z)) if (b.solid !== false && b.y + b.h <= maxY + .001 && overlaps(x, z, Math.max(.01, r + .0001), b)) y = Math.max(y, b.y + b.h);
    return y;
  }
  function stance(p, crouch) {
    p.crouch = !!crouch || !free(p.x, p.z, p.y, K.rules.radius, K.rules.height);
    p.height = p.crouch ? 1.22 : K.rules.height;
  }
  // 円柱の水平断面を使い、最大12cmの小刻み移動で薄い板のすり抜けを防ぐ。
  // 二軸とも衝突した角では最近点法線に沿って接線方向へ滑らせる。
  function move(p, dx, dz, dt) {
    if (dt > 0) p.verticalDone = true;
    const r = K.rules.radius, h = p.crouch ? 1.22 : K.rules.height;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12));
    for (let i = 0; i < n; i++) {
      let mx = dx / n, mz = dz / n;
      const tryMove = (sx, sz) => {
        const x = p.x + sx, z = p.z + sz;
        const step = p.grounded ? floor(x, z, p.y + .305) : p.y;
        const y = Math.max(p.y, step);
        if (!free(x, z, y, r, h)) return false;
        if (y > p.y && !free(p.x, p.z, y, r, h)) return false;
        p.x = x; p.z = z; p.y = y; return true;
      };
      if (tryMove(mx, mz)) continue;
      for (const b of local(p.x,p.z)) {
        if (p.y >= b.y + b.h - .001 || p.y + h <= b.y || !overlaps(p.x + mx, p.z + mz, r, b)) continue;
        const qx = K.clamp(p.x, b.x - b.w / 2, b.x + b.w / 2), qz = K.clamp(p.z, b.z - b.d / 2, b.z + b.d / 2);
        const len = Math.hypot(p.x - qx, p.z - qz);
        if (len > .00001) { const nx = (p.x - qx) / len, nz = (p.z - qz) / len, into = mx * nx + mz * nz; if (into < 0) { mx -= into * nx; mz -= into * nz; } }
      }
      if (!tryMove(mx, mz)) { tryMove(dx / n, 0); tryMove(0, dz / n); }
    }
    if (dt <= 0) return;
    const steps = Math.max(1, Math.ceil(dt / .0167)), delta = dt / steps;
    for (let i = 0; i < steps; i++) {
      p.vy = (p.vy || 0) - 18 * delta;
      let next = p.y + p.vy * delta;
      if (p.vy > 0 && !free(p.x, p.z, next, r, h)) {
        let ceiling = Infinity;
        for (const b of boxes) if (overlaps(p.x,p.z,r,b) && b.y >= p.y + h - .001) ceiling = Math.min(ceiling, b.y - h);
        next = Math.min(next, ceiling); p.vy = 0;
      }
      const ground = floor(p.x, p.z, p.y + .005);
      if (next <= ground) { p.y = ground; p.vy = 0; p.grounded = true; }
      else { p.y = next; p.grounded = false; }
    }
  }
  function drive(p, dx, dz, speed, dt) {
    const len = Math.hypot(dx, dz);p.driveIntent=len>.01; if (len > 1) { dx /= len; dz /= len; }
    const accel = p.grounded ? (len > .01 ? 13 : 18) : 3;
    const t = 1 - Math.exp(-accel * dt);
    p.vx = (p.vx || 0) + (dx * speed - (p.vx || 0)) * t;
    p.vz = (p.vz || 0) + (dz * speed - (p.vz || 0)) * t;
    if (len < .01 && Math.hypot(p.vx, p.vz) < .035) p.vx = p.vz = 0;
    const x = p.x, z = p.z;
    move(p, p.vx * dt, p.vz * dt, dt);
    p.speed = Math.hypot(p.x - x, p.z - z) / dt; p.moving = p.speed > .12;
  }
  function rayBox(o, d, b, max) {
    let near = 0, far = max, normal = { x: 0, y: 0, z: 0 };
    for (const a of ['x', 'y', 'z']) {
      const lo = a === 'y' ? b.y : b[a] - (a === 'x' ? b.w : b.d) / 2, hi = a === 'y' ? b.y + b.h : b[a] + (a === 'x' ? b.w : b.d) / 2;
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo || o[a] > hi) return null; continue; }
      let t1 = (lo - o[a]) / d[a], t2 = (hi - o[a]) / d[a]; const sign = t1 < t2 ? -1 : 1;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      if (t1 >= near) { near = t1; normal = { x: 0, y: 0, z: 0 }; normal[a] = sign; }
      far = Math.min(far, t2); if (near > far) return null;
    }
    return far >= 0 && near <= max ? { t: Math.max(0, near), exit: far, normal, box: b } : null;
  }
  function ray(o, d, max) { return boxes.filter(b => b.solid !== false).map(b => rayBox(o, d, b, max)).filter(Boolean).sort((a,b) => a.t-b.t); }
  function segment(a, b, smokes) {
    const len = Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z); if (len < .001) return true;
    const d = { x:(b.x-a.x)/len,y:(b.y-a.y)/len,z:(b.z-a.z)/len };
    if (boxes.some(w => w.solid !== false && rayBox(a,d,w,len-.001))) return false;
    for (const s of smokes || []) {
      const t = K.clamp((s.x-a.x)*d.x+((s.y || 1.7)-a.y)*d.y+(s.z-a.z)*d.z,0,len);
      if (Math.hypot(a.x+d.x*t-s.x,(a.y+d.y*t-(s.y || 1.7))*.7,a.z+d.z*t-s.z) < s.r) return false;
    }
    return true;
  }
  function sight(a,b,smokes) { return segment({x:a.x,y:(a.y || 0)+(a.crouch?1.04:1.58),z:a.z},{x:b.x,y:(b.y || 0)+(b.crouch?.83:1.1),z:b.z},smokes); }
  function walkLine(a,b,radius) {
    const n = Math.max(1,Math.ceil(K.dist(a,b)/.24)); let y = a.y || 0;
    for(let i=0;i<=n;i++) { const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n; y=floor(x,z,y+.305,radius || .38); if(!free(x,z,y,radius || .38,1.8)) return false; }
    return true;
  }
  const nodes=[], grid=new Map(), spacing=2;
  for(let z=bounds.minZ+2;z<=bounds.maxZ-2;z+=spacing) for(let x=bounds.minX+2;x<=bounds.maxX-2;x+=spacing) {
    const elevated=boxes.some(b=>(b.kind==='step'||b.kind==='platform')&&overlaps(x,z,.42,b)); const y=elevated?floor(x,z,1.25,.42):0; if(!free(x,z,y,.43,1.8)) continue;
    const near=tactical.concat(entrances).slice().sort((a,b)=>K.dist({x,z},a)-K.dist({x,z},b))[0];
    const n={id:nodes.length,x,y,z,links:[],area:areaAt({x,z}).id,tag:K.dist({x,z},near)<3?near.tag:'通路'}; nodes.push(n);grid.set(x+','+z,n);
  }
  for(const n of nodes) for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,2],[2,-2],[-2,-2]]) {
    const q=grid.get((n.x+dx)+','+(n.z+dz)); if(q && walkLine(n,q,.43) && Math.abs(q.y-n.y)<.61) n.links.push(q.id);
  }
  const nearestCache=new Map();
  function nearest(p,connected) {
    const key=!connected?p.x+','+p.z+','+(p.y||0):null;
    if(key&&nearestCache.has(key))return nearestCache.get(key);
    const ranked=nodes.map(n=>({n,d:(p.x-n.x)**2+(p.z-n.z)**2+Math.abs((p.y||0)-n.y)})).sort((a,b)=>a.d-b.d);
    if(!connected){if(nearestCache.size>2048)nearestCache.clear();nearestCache.set(key,ranked[0].n);return ranked[0].n;}
    for(const candidate of ranked)if(walkLine(p,candidate.n,K.rules.radius-.005))return candidate.n;
    return ranked[0].n;
  }
  const cache=new Map();
  function path(a,b) {
    const start=nearest(a,true),end=nearest(b,true),key=start.id+':'+end.id;
    if(cache.has(key)) return cache.get(key).map(i=>nodes[i]);
    const open=[start.id],from=new Map(),g=new Map([[start.id,0]]),f=new Map([[start.id,K.dist(start,end)]]),closed=new Set();
    while(open.length) {
      let bi=0;for(let i=1;i<open.length;i++)if(f.get(open[i])<f.get(open[bi]))bi=i;
      const cur=open.splice(bi,1)[0];
      if(cur===end.id) {const route=[cur];let c=cur;while(from.has(c)){c=from.get(c);route.unshift(c);}if(cache.size>6000)cache.clear();cache.set(key,route);return route.map(i=>nodes[i]);}
      closed.add(cur);
      for(const id of nodes[cur].links) {if(closed.has(id))continue;const cost=g.get(cur)+K.dist(nodes[cur],nodes[id]);if(cost<(g.get(id)??Infinity)){from.set(id,cur);g.set(id,cost);f.set(id,cost+K.dist(nodes[id],end));if(!open.includes(id))open.push(id);}}
    }
    return [start];
  }
  function routeLength(a,b) {const r=path(a,b);let d=K.dist(a,r[0]);for(let i=1;i<r.length;i++)d+=K.dist(r[i-1],r[i]);return d+K.dist(r[r.length-1],b);}
  function cover(p, threat, maxDistance) {
    let best=null,score=Infinity;
    for(const n of nodes) {const d=K.dist(p,n);if(d<1.2||d>(maxDistance || 8)||sight(threat,n,[]))continue;const v=d+(n.tag==='隠れ'?-1:0);if(v<score && walkLine(p,n)){score=v;best=n;}}
    return best;
  }
  const edges=[];
  for(const b of boxes){
    if(b.solid===false||b.h<1.1||b.y>1.3||b.kind==='roof'||b.w>24||b.d>35)continue;
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const corner={x:b.x+sx*(b.w/2+.65),z:b.z+sz*(b.d/2+.65)};
      const y=floor(corner.x,corner.z,1.3);
      if(!free(corner.x,corner.z,y,.37,1.8))continue;
      corner.y=y;
      for(const inset of [.65,1.5,2.5])for(const hide of [{x:corner.x,z:b.z+sz*Math.max(0,b.d/2-inset)},{x:b.x+sx*Math.max(0,b.w/2-inset),z:corner.z}]){
        hide.y=floor(hide.x,hide.z,1.3);hide.crouch=b.y+b.h<hide.y+1.65;
        if(free(hide.x,hide.z,hide.y,.37,1.8)&&walkLine(hide,corner,.37))edges.push({hide,peek:corner});
      }
    }
  }
  function combatCover(p,threat,maxDistance,avoid,reserved){
    let best=null,score=Infinity;
    for(const edge of edges){
      if((reserved||[]).some(at=>K.dist(at,edge.hide)<1.8))continue;
      const dist=K.dist(p,edge.hide);if(dist>(maxDistance || 9)||avoid&&K.dist(avoid,edge.peek)<1)continue;
      if(bodyVisible(threat,edge.hide,true)||!sight(edge.peek,threat,[]))continue;
      const value=dist+K.dist(edge.hide,edge.peek)*.5;
      if(value<score&&walkLine(p,edge.hide,.35)){best=edge;score=value;}
    }
    if(best&&p.side&&waitMargin(best.hide,p.side)>0){
      // のぞく角は保ち、その同じ箱の少し奥で頭・肩まで隠れる。
      const safer=edges.filter(e=>e.peek===best.peek&&waitMargin(e.hide,p.side)===0&&!bodyVisible(threat,e.hide,true)&&!(reserved||[]).some(at=>K.dist(at,e.hide)<1.8)&&walkLine(p,e.hide,.35));
      safer.sort((a,b)=>K.dist(a.hide,a.peek)-K.dist(b.hide,b.peek));
      if(safer.length)best=safer[0];
    }
    return best;
  }
  function postCover(device,entry,reserved){
    return edges.filter(e=>K.dist(e.hide,device)>2.5&&K.dist(e.peek,device)>3&&K.dist(e.peek,device)<15&&
      !sight(entry,e.hide,[])&&sight(e.peek,{...device,y:(device.y||0)-.6},[])&&
      !(reserved||[]).some(p=>K.dist(p,e.hide)<2.5));
  }
  // 待機の遮蔽は胸だけでなく頭と肩も隠れること。現在の敵座標は使わない。
  function bodyVisible(observer,at,crouch) {
    const eye={x:observer.x,y:(observer.y||0)+1.58,z:observer.z};
    const d=Math.max(.01,K.dist(observer,at)),sx=(at.z-observer.z)/d*.23,sz=-(at.x-observer.x)/d*.23;
    return [[0,0,crouch?1.16:1.72],[0,0,crouch?.83:1.1],[sx,sz,crouch?.92:1.3],[-sx,-sz,crouch?.92:1.3]].some(([x,z,h])=>segment(eye,{x:at.x+x,y:(at.y||0)+h,z:at.z+z},[]));
  }
  const waitApproaches={};
  for(const side of ['attack','defend']){
    const spawn=spawns[side==='attack'?'defend':'attack'];
    const portals=entrances.filter(e=>{const site=sites.find(s=>s.id===e.site);return (e.x-site.x)*(spawn.x-site.x)+(e.z-site.z)*(spawn.z-site.z)>=0;});
    const roadIds=new Set();
    for(const e of portals)for(const n of path(spawn,e))if(!sites.some(s=>s.area===n.area))roadIds.add(n.id);
    waitApproaches[side]={spawn,portals:entrances.concat(tactical.filter(t=>['入口','集合'].includes(t.tag))),roads:[...roadIds].map(i=>nodes[i])};
  }
  const waitVisibility=new Map();
  function waitExposure(at,side){
    const key=side+':'+at.x+','+at.z+','+(at.y||0);
    if(waitVisibility.has(key))return waitVisibility.get(key);
    const {spawn,portals,roads}=waitApproaches[side];
    const forward=t=>(t.x-at.x)*(spawn.x-at.x)+(t.z-at.z)*(spawn.z-at.z)>=0;
    const threats=[spawn,...portals.filter(t=>K.dist(t,at)>=3&&K.dist(t,at)<=35&&forward(t)),...roads.filter(t=>K.dist(t,at)>=5&&K.dist(t,at)<=26&&forward(t))];
    const count=threats.some(t=>bodyVisible(t,at,true))?1:0;waitVisibility.set(key,count);return count;
  }
  const waitMargins=new Map();
  function waitMargin(at,side){
    const key=side+':'+at.x+','+at.z+','+(at.y||0);
    if(!waitMargins.has(key)){
      let value=waitExposure(at,side);
      for(let i=0;i<16&&value===0;i++)value=Math.max(value,waitExposure({...at,x:at.x+Math.cos(i*Math.PI/8)*.23,z:at.z+Math.sin(i*Math.PI/8)*.23},side));
      waitMargins.set(key,value);
    }
    return waitMargins.get(key);
  }
  const waitPoints=[...new Map(edges.map(e=>({...e.hide,crouch:true,peek:e.peek})).concat(nodes.map(n=>({...n,crouch:true}))).map(n=>[n.x+','+n.z+','+n.y,n])).values()];
  const waitPeekPoints=[...new Map(edges.map(e=>[e.peek.x+','+e.peek.z+','+e.peek.y,e.peek])).values()];
  for(const at of waitPoints)at.peeks=waitPeekPoints.filter(q=>K.dist(q,at)>1&&K.dist(q,at)<5&&walkLine(at,q,.35)).sort((a,b)=>K.dist(a,at)-K.dist(b,at));
  // 初回liveフレームに隠れ場所探索を集中させない。地形構築時に済ませる。
  for(const side of ['attack','defend'])for(const at of waitPoints)waitMargin(at,side);
  const waitCache=new Map();
  function safeHold(goal,side,avoid,reserved,aim,objective) {
    const key=[side,goal.x,goal.y||0,goal.z,aim?.x,aim?.y||0,aim?.z,objective?.x,objective?.y||0,objective?.z].join(':');
    let options=waitCache.get(key);
    if(!options){
      options=waitPoints.filter(n=>K.dist(n,goal)<9).map(n=>{
        let peek=n.peek;
        if(aim&&(!peek||!sight(peek,aim,[])||objective&&!sight(peek,{...objective,y:(objective.y||0)-.6},[]))){
          peek=n.peeks.find(at=>sight(at,aim,[])&&(!objective||sight(at,{...objective,y:(objective.y||0)-.6},[])));
          // 装置と入口が壁を挟むときは、装置への射線を優先する。
          if(!peek&&objective)peek=n.peeks.find(at=>sight(at,{...objective,y:(objective.y||0)-.6},[]));
        }
        return {n:{...n,peek},exposure:waitMargin(n,side)};
      });
      if(objective)options=options.filter(v=>K.dist(v.n,objective)>2.5&&v.n.peek&&sight(v.n.peek,{...objective,y:(objective.y||0)-.6},[]));
      options.sort((a,b)=>a.exposure-b.exposure||(K.dist(a.n,goal)-(a.n.peek?8:0))-(K.dist(b.n,goal)-(b.n.peek?8:0)));
      if(waitCache.size>2048)waitCache.clear();
      waitCache.set(key,options);
    }
    const available=options.filter(v=>(!avoid||K.dist(v.n,avoid)>1.4)&&!(reserved||[]).some(a=>K.dist(a,v.n)<1.2));
    // 移動できる候補だけ。単に壁の反対側の点を選ばない。
    const reachable=v=>walkLine(goal,v.n,.35)||routeLength(goal,v.n)<12;
    const best=available.find(v=>v.exposure===0&&reachable(v))||options.find(v=>v.exposure===0&&!(reserved||[]).some(a=>K.dist(a,v.n)<1.2)&&reachable(v))||available.find(reachable);
    if(best)return {...best.n,crouch:best.exposure===0,sheltered:best.exposure===0};
    const fallback=free(goal.x,goal.z,goal.y||0,.37,1.8)?{x:goal.x,y:goal.y||0,z:goal.z}:nearest(goal);
    const sheltered=waitMargin(fallback,side)===0;
    return {...fallback,crouch:sheltered,sheltered};
  }
  function material(box) { return box?({wood:'wood',panel:'wood',bench:'wood',counter:'wood',container:'metal',fence:'metal',drum:'metal',lamp:'metal',train:'metal',vending:'metal',pillar:'concrete',planter:'concrete',glasswall:'concrete'}[box.kind]||'concrete'):'concrete'; }
  function materialAt(p) { const b=boxes.find(b=>Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2&&Math.abs((p.y || 0)-(b.y+b.h))<.05);return material(b); }

    return K.map=instances[id]=Object.assign(data,{id,theme:id,nodes,bodyVisible,safeHold,waitExposure,waitMargin,combatCover,postCover,material,materialAt,free,floor,move,drive,stance,ray,rayBox,sight,segment,path,nearest,walkLine,routeLength,cover,areaAt,
      siteAt:p=>sites.find(s=>K.dist(p,s)<s.r && (p.y || 0)<1.6),location:p=>areaAt(p).name});
  };
  K.setMap('harbor');
  if(typeof module!=='undefined')module.exports=K.map;
})(globalThis);
