'use strict';
const Rhythm=(()=>{
 const titles=['桜の花道','狐火道中','龍神荒波','紅蓮獅子','百花繚乱','お稽古'];
 const levels=['やさしい','ふつう','むずかしい'];
 const acts=['第一幕','第二幕','第三幕','第四幕','千秋楽','稽古場'];
 const forms=['極','良','可','外れ'];
 const pass=700000;
 const windows=[[.076,.129,.192],[.057,.105,.154],[.042,.081,.122]];
 const point=[1,.75,.4,0];
 const grade=score=>score>=999999?'神業':score>=950000?'大入り':score>=850000?'大喝采':score>=pass?'喝采':score>=550000?'あと一歩':'修業中';
 const rank=score=>score>=999999?'極':score>=950000?'秀':score>=850000?'優':score>=pass?'良':'稽';
 function chart(i,level){
   const data=Pieces[i],notes=[],beats=[];
   for(const [start,art,bpm,patterns] of data.cues){
     const line=patterns[level],unit=30/bpm;
     for(let j=0;j<line.length;j++){
       const t=start+j*unit;
       if(!(j%2)) beats.push({t,bpm,main:j%8===0});
       const ch=line[j];
       if(ch==='.'||ch==='-')continue;
       let k=j;while(line[k+1]==='-') k++;
       for(const lane of ch==='+'?[0,1]:[ch==='m'?2:ch==='o'?0:1]){
         notes.push({t,end:t+(k-j)*unit,lane,weight:lane===2?3:k!==j?2:1,done:false,held:null});
       }
     }
   }
   return {data,notes,beats,level,total:notes.reduce((s,n)=>s+n.weight,0),mies:notes.filter(n=>n.lane===2)};
 }
 class Run{
   constructor(i,level,feedback=()=>{}){
     Object.assign(this,chart(i,level));
     this.i=i;this.windows=windows[level];this.feedback=feedback;
     this.combo=0;this.max=0;this.got=0;this.count=[0,0,0,0];this.score=0;
     this.mie=0;this.extra=0;this.errors=[];this.active=new Map();this.first=0;this.t=-9;
   }
   finish(n,g,diff=0){
     if(n.done)return;
     n.done=true;
     if(n.held!==null)this.active.delete(n.held);
     n.held=null;
     this.got+=n.weight*point[g];
     this.count[g]++;
     this.recount();
     this.combo=g===3?0:this.combo+1;this.max=Math.max(this.combo,this.max);
     if(g<3){
       if(n.lane===2)this.mie++;
       this.errors.push(diff);
     }
     this.feedback(n,g,diff);
   }
   recount(){
     this.score=Math.round(1000000*this.got/this.total);
   }
   advance(t){
     this.t=t;
     for(let j=this.first;j<this.notes.length;j++){
       const n=this.notes[j]; if(n.t>t)break;
       if(n.done)continue;
       if(n.held!==null){
         if(t>=n.end)this.finish(n,n.judge,n.diff);
       }else if(t>n.t+this.windows[2])this.finish(n,3);
     }
     while(this.notes[this.first]?.done)this.first++;
   }
   tap(lane,t,id){
     this.advance(t);
     if(this.active.has(id))return null;
     let n,dist=Infinity;
     for(let j=this.first;j<this.notes.length;j++){
       const a=this.notes[j];
       if(a.t>t+this.windows[2])break;
       if(a.done||a.held!==null||(a.lane!==lane&&a.lane!==2))continue;
       const dt=Math.abs(a.t-t);
       if(dt<dist&&dt<=this.windows[2]){n=a;dist=dt}
     }
     if(!n){
       const inPlay=t>=-this.windows[2]&&t<=this.notes.at(-1).t+this.windows[2];
       if(this.i!==5&&inPlay){
         this.combo=0;this.extra++;this.got=Math.max(0,this.got-.5);this.recount();
         this.feedback({lane,t,end:t},4,0);
       }
       return null;
     }
     const diff=t-n.t,g=this.windows.findIndex(w=>dist<=w);
     if(n.end>n.t){
       n.held=id;n.judge=g;n.diff=diff;
       this.active.set(id,n);this.feedback(n,-1,diff);
     }else this.finish(n,g,diff);
     return n;
   }
   release(t,id){
     const n=this.active.get(id);
     if(n)this.finish(n,t>=n.end-Math.min(this.windows[2],.115)?n.judge:3,n.diff);
   }
   report(){
     const offsets=this.errors.slice().sort((a,b)=>a-b);
     return {score:this.score,rank:rank(this.score),grade:grade(this.score),combo:this.max,hits:this.count.slice(),
       clear:this.score>=pass,extra:this.extra,full:this.max===this.notes.length&&!this.extra,mie:this.mie,mies:this.mies.length,
       bias:Math.round((offsets[Math.floor(offsets.length/2)]||0)*1000)};
   }
 }
 function save(records,i,l,r){
   if(i===5)return records;
   const k=i+'-'+l,prev=records[k]||{score:0,combo:0,plays:0};
   records[k]={score:Math.max(prev.score,r.score),combo:Math.max(prev.combo,r.combo),
     full:!!(r.full||prev.full),mie:!!(prev.mie||r.mie===r.mies),plays:prev.plays+1};
   return records;
 }
 function merge(records,other){
   // Another tab can change its settings while this one is still on stage.
   for(const [key,r] of Object.entries(other||{})){
     if(!/^[0-4]-[0-2]$/.test(key)||!r)continue;
     const a=records[key]||{};
     records[key]={score:Math.max(a.score||0,r.score||0),combo:Math.max(a.combo||0,r.combo||0),
       full:!!(a.full||r.full),mie:!!(a.mie||r.mie),plays:Math.max(a.plays||0,r.plays||0)};
   }
   return records;
 }
 const cleared=(records,i)=>levels.some((_,l)=>records[i+'-'+l]?.score>=pass);
 const count=records=>[0,1,2,3].filter(i=>cleared(records,i)).length;
 return {titles,levels,acts,forms,grade,rank,pass,windows,Run,save,merge,cleared,count,chart};
})();
