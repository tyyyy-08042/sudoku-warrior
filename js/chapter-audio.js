// 章节原声按需加载。音频存放在同目录脚本里，双击 index.html 也能解码。
const ChapterAudio=(()=>{
  const cfg=Config.sound.score, data=new Map(), pending=new Map();
  const base=new URL('.',document.currentScript.src);
  const version=new URL(document.currentScript.src).search;
  const register=(id,meta,encoded)=>data.set(id,{meta,encoded});
  const chapter=(name='')=>name==='最终魔王'?3:['第一章','第二章','第三章'].findIndex(p=>name.startsWith(p))+1;

  // 同一章节只加载一次，网络失败时交回原有乐谱。
  function request(id){
    if(data.has(id)) return Promise.resolve(data.get(id));
    if(!pending.has(id)) pending.set(id,new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=new URL('score-'+id+'.js'+version,base);
      script.onload=()=>data.has(id)?resolve(data.get(id)):reject(Error('章节音频缺失'));
      script.onerror=reject;
      document.head.append(script);
    }));
    return pending.get(id);
  }

  // 文件首尾各有半秒相同的循环余量。对两份相关信号使用互补余弦窗，接缝不断音。
  async function prepare(ctx,id){
    const {meta,encoded}=await request(id);
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    const raw=await ctx.decodeAudioData(bytes.buffer);
    const rate=ctx.sampleRate, n=Math.round(meta.samples*rate/meta.rate);
    const pad=Math.round(rate*.5), blend=Math.round(rate*cfg.blend);
    const samples=raw.getChannelData(0);
    if(samples.length<n+pad+blend) throw Error('章节音频长度不足');
    const music=ctx.createBuffer(1,n,rate), y=music.getChannelData(0);
    y.set(samples.subarray(pad,pad+n));
    for(let j=0;j<blend;j++){
      const w=.5-.5*Math.cos(Math.PI*j/blend);
      y[j]=samples[pad+n+j]*(1-w)+y[j]*w;
    }
    return {music,meta};
  }

  // 鼓点和清明时的八音盒以整首的实际采样长度定位，不使用定时器叠拍。
  function layer(ctx,pack,kind){
    if(pack[kind]) return pack[kind];
    const {music,meta}=pack, n=music.length, rate=ctx.sampleRate;
    const count=kind==='drum'?1:8;
    const size=Math.round(n*count/meta.bars);
    const buf=ctx.createBuffer(1,size,rate), y=buf.getChannelData(0);
    for(let bar=0;bar<count;bar++){
      for(let k=0;k<meta.meter;k++){
        const offset=Math.round((bar+k/meta.meter)*size/count);
        const strong=k===0;
        // 幽影的重拍只留低音。理智清明时的应答移到弱拍，降低两个八度。
        const soft=meta.subdued;
        const bellBeat=soft ? k===1 : strong;
        if(kind==='bell' && (!bellBeat || bar%2)) continue;
        const f=kind==='bell'?440*2**(([86,89,93,89][bar/2]+meta.shift-(soft?24:0)-69)/12):0;
        for(let j=0;j<rate*(kind==='bell'?1.2:.26);j++){
          const t=j/rate, a=Math.min(1,t*(soft?22:240));
          const note=kind==='bell' ? .05*Math.sin(2*Math.PI*f*t)*Math.exp(-6*t) :
            (strong?.32:.13)*Math.sin(2*Math.PI*((strong?54:91)*t+2.6*(1-Math.exp(-40*t))))*Math.exp(-21*t);
          y[(offset+j)%size]+=a*note*(soft ? (kind==='bell'?.24:.28) : 1);
        }
      }
    }
    return pack[kind]=buf;
  }

  // 以短窗重叠相加升八度，保留原演奏的速度与乐句位置。
  function octave(ctx,pack){
    if(pack.high) return pack.high;
    const x=pack.music.getChannelData(0), n=x.length;
    const buf=ctx.createBuffer(1,n,ctx.sampleRate), y=buf.getChannelData(0);
    const hop=Math.round(ctx.sampleRate*.032);
    for(let j=0;j<n;j++){
      const k=j%hop, w=.5-.5*Math.cos(Math.PI*k/hop);
      y[j]=x[(j+k)%n]*w+x[(j+k+hop)%n]*(1-w);
    }
    return pack.high=buf;
  }

  // 每个混音器单独维护播放进度，试听不改动战斗。
  function player(ctx,bus){
    let live, wanted=0, ready, failed;
    const positions=new Map();
    function load(id){
      wanted=id;
      ready=failed=null;
      prepare(ctx,id).then(pack=>{
        if(wanted===id) ready=pack;
      }).catch(()=>{if(wanted===id) failed=true;});
    }
    // 各层同时开始、同时变速，保留原曲相位。
    function start(pack,id,t,offset){
      const master=ctx.createGain();
      master.connect(bus);
      master.gain.setValueAtTime(0,t);
      master.gain.linearRampToValueAtTime(cfg.gain,t+cfg.fade);
      const parts=[];
      function add(buffer,level,cycles=1){
        const source=ctx.createBufferSource(), amp=ctx.createGain();
        const factor=buffer.duration*cycles/pack.music.duration;
        source.buffer=buffer;
        source.loop=true;
        source.playbackRate.value=factor;
        amp.gain.value=level;
        source.connect(amp).connect(master);
        source.start(t,(offset*factor)%buffer.duration);
        parts.push({source,amp,factor,level});
      }
      add(pack.music,1);
      add(layer(ctx,pack,'drum'),0,pack.meta.bars);
      add(layer(ctx,pack,'bell'),0,pack.meta.bars/8);
      if(id===3) add(octave(ctx,pack),0);
      live={id,master,parts,offset,last:t,rate:1,duration:pack.music.duration};
    }
    // 记录实际播放位置，事件、商店、怀表结束后从这里接上。
    function remember(t){
      if(!live) return;
      live.offset=(live.offset+(t-live.last)*live.rate)%live.duration;
      live.last=t;
      positions.set(live.id,live.offset);
    }
    function stop(name,t=ctx.currentTime){
      if(!live) return;
      remember(t);
      const slow=name==='时停'||name==='阵亡';
      const fade=name==='静默'||!name? .035 : slow?.36:cfg.fade;
      const gain=live.master.gain;
      const value=gain.value;
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(value,t);
      gain.linearRampToValueAtTime(0,t+fade);
      for(const {source} of live.parts){
        if(slow) source.playbackRate.setTargetAtTime(.12,t,.13);
        source.stop(t+fade+.01);
      }
      live=null;
    }
    // 普通关和 Boss 共用同一份音轨，换状态只调各层增益。
    function play(name,state,t,preview=false,prepared){
      const id=chapter(name);
      if(!id){
        if(live) stop(name,t);
        return false;
      }
      if(prepared){wanted=id;ready=prepared;}
      else if(id!==wanted) load(id);
      if(failed){stop(name,t);return false;}
      if(!ready) return true;
      if(live?.id!==id){
        stop(name,t);
        start(ready,id,t,preview?0:positions.get(id)||0);
      }
      remember(t);
      const boss=name.endsWith('Boss')||name==='最终魔王';
      const cents=state.sanity<=2?42:state.sanity<=4?15:0;
      const rate=(state.speed||1)*(name==='最终魔王'?Config.sound.finalSpeed:1)*
        2**(cents*Math.sin(t*2.9)/1200);
      const levels=[1,boss?1:state.pressure||0,state.sanity>=9?1:0,state.octave?.5:0];
      live.parts.forEach(({source,amp,factor,level},i)=>{
        if(rate!==live.rate) source.playbackRate.setTargetAtTime(rate*factor,t,Config.feedback.fade/4000);
        if(level!==levels[i]){
          amp.gain.setTargetAtTime(levels[i],t,Config.feedback.fade/4000);
          live.parts[i].level=levels[i];
        }
      });
      live.rate=rate;
      return true;
    }
    function reset(){
      stop('重开');
      positions.clear();
    }
    return {play,reset,get count(){return live?.parts.length||0;}};
  }
  return {register,chapter,prepare,player};
})();
