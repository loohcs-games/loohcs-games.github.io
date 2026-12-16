'use strict';
class Orchestra{
  constructor(settings){
    this.settings=settings;this.buffers=new Map();this.previewNo=0;this.voices=[];
    this.sounds=['drum','wood','mie','tick','call','clap'];
  }
  async open(){
    if(!this.c){
      const A=window.AudioContext||window.webkitAudioContext;
      if(!A)throw new Error('AudioContext unavailable');
      const c=this.c=new A({latencyHint:'interactive'});
      this.master=c.createGain();this.master.connect(c.destination);
      this.tune=c.createGain();this.tune.connect(this.master);
      this.fx=c.createGain();this.fx.connect(this.master);
      this.mix();
      const src=c.createBufferSource();src.buffer=c.createBuffer(1,1,c.sampleRate);src.connect(this.fx);src.start();
    }
    if(this.c.state!=='running')await this.c.resume();
  }
  mix(){
    if(!this.c)return;
    const s=this.settings,t=this.c.currentTime;
    this.master.gain.setTargetAtTime(s.muted?0:.79,t,.008);
    this.tune.gain.setTargetAtTime(s.music*.0083,t,.012);
    this.fx.gain.setTargetAtTime(s.effects*.0064,t,.012);
  }
  get now(){return this.c?.currentTime||0}
  get delay(){
    const c=this.c;
    return Math.min(.28,(c?.baseLatency||0)+(c?.outputLatency||0));
  }
  async buffer(key){
    const bank=this.buffers;
    if(bank.has(key))return bank.get(key);
    const ext=this.sounds.includes(key)?'wav':'mp3';
    const promise=(async()=>{
      // Each local script carries the original audio bytes. This also works from a file URL.
      const bytes=await new Promise((resolve,reject)=>{
        const asset=document.createElement('script');
        asset.src=key+'.'+ext+'.js';
        asset.playBytes=data=>{
          try{
            const raw=atob(data),buf=new Uint8Array(raw.length);
            for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i);
            resolve(buf.buffer);
          }catch(err){reject(err)}
          finally{asset.remove()}
        };
        asset.onerror=()=>{asset.remove();reject(new Error('audio '+key))};
        document.head.appendChild(asset);
      });
      return new Promise((resolve,reject)=>this.c.decodeAudioData(bytes,resolve,reject));
    })();
    bank.set(key,promise);
    try{
      const b=await promise;
      if(this.sounds.includes(key))this[key+'Buffer']=b;
      const songs=Array.from(bank.keys()).filter(k=>!this.sounds.includes(k));
      while(songs.length>2)bank.delete(songs.shift());
      return b;
    }catch(e){bank.delete(key);throw e}
  }
  async prepare(song){
    await this.open();
    const [b]=await Promise.all([this.buffer(song),...this.sounds.map(k=>this.buffer(k))]);
    return b;
  }
  voice(buffer,dest,when,gain=1,rate=1){
    const c=this.c,node=c.createBufferSource(),f=c.createGain();
    f.gain.value=gain;node.buffer=buffer;node.playbackRate.value=rate;
    node.connect(f);f.connect(dest);const v={node,f,when};
    node.onended=()=>{node.disconnect();f.disconnect();this.voices=this.voices.filter(s=>s!==v)};
    return v;
  }
  shot(key,gain=1,delay=0,rate=1){
    const b=this[key+'Buffer'];if(!b||this.settings.muted)return;
    const t=this.now+delay,v=this.voice(b,this.fx,t,gain,rate);this.voices.push(v);
    v.node.start(t);
  }
  async call(key='call'){
    try{await this.open();await this.buffer(key);this.shot(key,.72)}catch{}
  }
  fade(v,d=.044){
    if(!v)return;
    const t=this.now,f=v.f.gain;
    f.cancelScheduledValues(t);f.setValueAtTime(f.value,t);f.linearRampToValueAtTime(0,t+d);
    try{v.node.stop(t+d+.003)}catch{}
  }
  cut(){
    this.fade(this.song,.019);this.song=null;
    for(const v of this.voices)this.fade(v,.014);
    this.voices.length=0;
  }
  stopPreview(){
    this.previewNo++;
    this.fade(this.sample,.085);this.sample=null;
  }
  async preview(i,ended){
    this.stopPreview();
    const key=this.previewNo;
    await this.open();
    const b=await this.buffer(Pieces[i].id);
    if(key!==this.previewNo)return;
    const t=this.now,v=this.sample=this.voice(b,this.tune,t,0);
    v.f.gain.linearRampToValueAtTime(.87,t+.12);
    v.f.gain.setValueAtTime(.87,t+8.8);
    v.f.gain.linearRampToValueAtTime(0,t+10);
    v.node.addEventListener('ended',()=>{if(key===this.previewNo)ended()});
    v.node.start(t,i===4?Pieces[i].cues[2][0]:0,10);
  }
  start(buffer,cursor,lead,count,interval){
    this.cut();
    const now=this.now;
    this.latency=this.delay;
    this.zero=now+lead-cursor;
    const resume=Math.max(0,cursor-lead+.055);
    const at=this.zero+resume;
    const v=this.song=this.voice(buffer,this.tune,at,1);
    if(cursor>0){
      v.f.gain.setValueAtTime(.055,at);
      v.f.gain.linearRampToValueAtTime(.68,now+lead-.08);
      v.f.gain.linearRampToValueAtTime(1,now+lead);
    }
    v.node.start(at,resume);
    for(let j=0;j<count;j++)this.shot('tick',.58,lead-(count-j)*interval,j===0?1.1:.91);
  }
  pos(){return this.now-this.zero-this.latency-this.settings.offset/1000}
}
