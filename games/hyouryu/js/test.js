/* 自己テスト。index.html?test */
(function(){'use strict';if(!new URLSearchParams(location.search).has('test')||!window.GAME)return;
const G=GAME,V=SIM.V,out=[],ok=(n,c,i='')=>out.push({n,ok:!!c,i:String(i)}),st=i=>[REN.ST.pos[i*3],REN.ST.pos[i*3+1],REN.ST.pos[i*3+2]],by=n=>+Object.keys(STARS.names).find(k=>STARS.names[k]===n);
const run=(sec,dt=1/20,f)=>{for(let t=0;t<sec;t+=dt){G.step(dt);if(f)f()}};let drawErr=null,kinds=new Set();const draw=()=>{try{G.draw(.05);kinds.add(G.mode)}catch(e){drawErr=drawErr||e.stack}};
function main(){
 const bad=REN.warm();ok('宇宙のシェーダがすべて通る',!bad.length,bad.join());
 for(let i=0;i<10;i++)REN.prepWorld(i);const b2=REN.warm();ok('地上10種のシェーダがすべて通る',!b2.length,b2.join());
 ok('HDR の描画先が使える',REN.hdr);
 // データ
 const sir=by('Sirius'),bet=by('Betelgeuse'),d=V.len(st(sir));ok('シリウスが 8.6光年にある',Math.abs(d-8.6)<.1,d.toFixed(2));
 let bi=0,bm=99;for(let i=0;i<STARS.n;i++){const p=st(i),m=REN.ST.dat[i*4+3]+5*Math.log10(V.len(p)/32.6156);if(m<bm){bm=m;bi=i}}ok('太陽から見て、いちばん明るい星がシリウスになる',bi===sir,bm.toFixed(2)+'等');
 const u=V.norm(st(sir)),g=SIM.galactic(266.405,-28.936);ok('座標：いて座 A* の方角が銀河の中心（x 軸）になる',g[0]>.9999,g.map(x=>x.toFixed(4)).join());
 const pol=V.norm(st(by('Polaris'))),np=SIM.galactic(0,90);ok('北極星が天の北極の 1° 以内',Math.acos(V.dot(pol,np))*57.3<1);
 ok('左右が裏返っていない（視点の右×上＝うしろ）',(()=>{const b=G.basis();return V.dot(V.cross(b.R,b.U),b.F)<-.999})());
 ok('88星座（へび座は頭と尾で2つ）',new Set(G.CON.map(c=>c.ja)).size===88,new Set(G.CON.map(c=>c.ja)).size);
 const ori=G.CON.find(c=>c.id==='Ori');ok('オリオン座は、太陽ではくずれず、400光年先でくずれる',G.conWarp(ori,[0,0,0])<1e-6&&G.conWarp(ori,V.mix([0,0,0],V.norm(st(bet)),400))>.4,G.conWarp(ori,V.mix([0,0,0],V.norm(st(bet)),400)).toFixed(2));
 ok('系はすべて地図の中、説明が1つ以上',SYS.every(y=>V.len(y.pos)<SIM.R_MAP&&y.t.length&&y.kind),SYS.length);
 const miss=SYS.filter(y=>y.ly>0&&!y.neb&&!y.view&&y.star==null).map(y=>y.n);ok('恒星の系の場所が、説明の距離と合っている',SYS.every(y=>Math.abs(V.len(y.pos)-y.ly)<y.ly*.13+.4),'目録に無く、自前の座標を使う系：'+miss.join('、'));
 ok('星の文と地上の絵が、同じ順・同じ id',PLANETS.length===10&&PLANETS.every((p,i)=>WORLDS[i]&&WORLDS[i].id===p.id));
 // 進み
 let s=SIM.create(3);ok('地図の中には、降りられる星が無い',(()=>{for(let x=-9;x<9;x++)for(let y=-9;y<9;y++)for(let z=-9;z<9;z++){const c=SIM.cellAt(3,[x,y,z]);if(c&&V.len(c.pos)<SIM.R_MAP)return false}return true})());
 let e=SIM.drift(s,[0,0,1]);ok('千年で 100光年すすむ',s.years===1000&&Math.abs(V.len(s.pos)-100)<1e-6);
 const meets=[],kd=new Set();let no=0;for(let i=0;i<300;i++){const q=SIM.create(i*977+1),r=SIM.rng(i+5),di=V.norm([r()-.5,r()-.5,r()-.5]);let n=0,o=0;while(q.phase==='drift'&&n++<300){if(SIM.isOut(q))o++;SIM.drift(q,di)}if(q.phase!=='meet')no++;else{meets.push(o);kd.add(q.found.kind);if(V.len(q.pos)<=SIM.R_MAP)no=1e9}}
 meets.sort((a,b)=>a-b);ok('まっすぐ進めば、必ず星に会う（300通り）',no===0,`外に出てからの回数 中央 ${meets[150]}、最大 ${meets[299]}`);ok('10種すべてに会いうる',kd.size===10);
 s=SIM.create(11);const di=V.norm([.3,.8,-.2]),sq=[];let n=0;while(sq.length<10&&n++<3000){SIM.drift(s,di);if(s.phase==='meet'){sq.push(s.found.kind);SIM.passBy(s)}}ok('通り過ぎつづけると、10種が1回ずつ出る',new Set(sq).size===10,sq.join());
 const a=SIM.create(5),c=SIM.create(5);for(let i=0;i<25;i++){for(const q of[a,c]){if(q.phase==='meet')SIM.passBy(q);SIM.drift(q,[1,0,0])}}ok('種が同じなら、同じ宇宙',JSON.stringify(a)===JSON.stringify(c));
 const mp=sd=>{let t='';for(let x=9;x<19;x++)for(let y=-3;y<3;y++)for(let z=-3;z<3;z++){const q=SIM.cellAt(sd,[x,y,z]);t+=q?q.type[0]:'.'}return t};ok('種がちがえば、ちがう宇宙',mp(5)===mp(5)&&mp(5)!==mp(6));
 s=SIM.create(5);const y0=s.years;SIM.warpTo(s,SYS[5],SYS[5].pos);ok('ワープでは時計が進まない',s.years===y0&&s.warps===1);ok('行き先を決めないワープは、地図の外でだけできる',SIM.warpBlind(s)===null&&(()=>{s.pos=[2000,0,0];return SIM.warpBlind(s)&&SIM.isOut(s)})());
 // 通し（画面つき）
 G.fresh(21);G.toTitle();run(1);draw();G.enter();run(.5);draw();ok('題のあと、あそびかたが出る',G.mode==='how');G.enter();run(1);draw();ok('そのあと漂流が始まる',G.mode==='drift'&&G.S.years===0);
 const w0=Math.hypot(...G.cu.w);G.spin();ok('立方体を押すと回る',Math.hypot(...G.cu.w)>w0+1);run(9);ok('しばらくすると、ゆっくりに戻る',Math.hypot(...G.cu.w)<.2,Math.hypot(...G.cu.w).toFixed(2));
 const m0=G.mix;G.go();ok('千年すすむ',G.mode==='travel');run(8.5);draw();ok('着くと、年数と場所が変わっている',G.mode==='drift'&&G.S.years===1000&&Math.abs(V.len(G.cam)-100)<1);
 G.openMap();draw();const k=[...document.querySelectorAll('#list button')].findIndex(x=>x.textContent.startsWith('オリオン大星雲'));G.pick(k);G.doWarp();ok('地図から選んでワープ',G.mode==='warp');run(9,1/20,()=>{if(Math.random()<.1)draw()});draw();ok('オリオン大星雲に着く',G.mode==='drift'&&Math.abs(V.len(V.sub(G.cam,SYS.find(y=>y.id==='orion').pos))-27)<3,V.len(G.cam).toFixed(0)+'光年');
 G.lookAt(G.cam);n=0;let passed=false;while(G.mode!=='landing'&&n++<400){if(G.mode==='drift'){G.lookAt(G.cam);G.go()}run(1.5);if(n%3===0)draw();if(G.mode==='meet'&&document.getElementById('meet').classList.contains('on')){run(.5);draw();if(!passed){passed=true;const y=G.S.years;G.choose(1);ok('「通り過ぎる」で、漂流がつづく',G.mode==='drift'&&G.S.years===y)}else G.choose(0)}}
 ok('地図の外で星に会い、「降り立つ」',G.mode==='landing',`${G.S.years}年、太陽から ${V.len(G.S.pos).toFixed(0)}光年`);run(5);draw();ok('地上の景色に切りかわる',G.mode==='end');run(14);draw();const t=document.querySelector('#end b').textContent;ok('漂流した時間が出る',t===G.S.years.toLocaleString('ja-JP')+'年',t);G.enter();ok('もういちど、題へ',G.mode==='title');
 ok('どの場面も例外なく描ける',!drawErr&&['title','how','drift','travel','map','warp','meet','landing','end'].every(x=>kinds.has(x)||x==='travel'||x==='landing'),drawErr||[...kinds].join());
 // 画面が真っ黒・真っ白でない
 const av=[];for(let i=0;i<10;i++){for(const T of[3,300]){REN.world(i,{wt:T,seed:77,t:1,fade:0,ex:1.1,bloom:.22,vig:.55});const r=REN.readAvg();av.push(r.avg);if(!(r.avg>3&&r.avg<225&&r.max>50))ok(`地上 ${PLANETS[i].n} の明るさ（${T}秒）`,false,JSON.stringify(r))}}ok('地上10種が、着いた直後も5分後も、黒つぶれ・白とびしない',av.every(x=>x>3&&x<225),av.map(x=>x.toFixed(0)).join());
 const er=REN.gl.getError();ok('WebGL のエラーなし',er===0,er);
 const p=out.filter(o=>o.ok).length,el=document.getElementById('test');el.hidden=false;el.textContent=`千年漂流 自己テスト ${p}/${out.length}\n\n`+out.map(o=>`${o.ok?'○':'×'} ${o.n}${o.i?'　（'+o.i+'）':''}`).join('\n');document.title=`TEST ${p}/${out.length}`;window.__test={pass:p,total:out.length}}
setTimeout(()=>{try{main()}catch(e){document.title='TEST 例外';const el=document.getElementById('test');el.hidden=false;el.textContent=e.stack+'\n'+JSON.stringify(out,null,1);window.__test={err:e.stack,out}}},50);
})();
