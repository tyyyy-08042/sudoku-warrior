/* Kenney 与 OpenGameArt 的音效。只接入音效通道。 */
const Foley=(()=>{
  const rooms=new WeakMap(), cache=new Map();
  function sample(c,key){
    if(!cache.has(key)){
      const bytes=Uint8Array.from(atob(FoleyData[key]),v=>v.charCodeAt(0));
      cache.set(key,c.decodeAudioData(bytes.buffer).then(buf=>{
        const d=buf.getChannelData(0), w=Math.round(buf.sampleRate*.04);
        let peak=.001,rms=.001;
        for(let i=0;i<d.length;i+=w){
          let power=0;
          for(let j=i;j<Math.min(d.length,i+w);j++){
            peak=Math.max(peak,Math.abs(d[j]));
            power+=d[j]*d[j];
          }
          rms=Math.max(rms,Math.sqrt(power/w));
        }
        return {buf,level:Math.min(.21/rms,.85/peak,7)};
      }).catch(()=>null));
    }
    return cache.get(key);
  }
  // 短反射保留按键的清晰度，长尾给大厅和法术。左右声道独立衰减。
  function room(b){
    if(rooms.has(b)) return rooms.get(b);
    const c=b.ctx;
    const spaces=[.32,1.85].map((len,k)=>{
      const ir=c.createBuffer(2,Math.ceil(c.sampleRate*len),c.sampleRate);
      for(let ch=0;ch<2;ch++){
        const data=ir.getChannelData(ch);
        let x=0;
        for(let i=Math.floor(c.sampleRate*(k?.023:.009));i<data.length;i++){
          x=x*.73+(Math.random()-.5)*.54;
          data[i]=x*Math.exp(-5*i/data.length);
        }
      }
      const rev=c.createConvolver(), wet=c.createGain();
      rev.buffer=ir;
      wet.gain.value=k?.85:.58;
      rev.connect(wet).connect(b.out);
      const input=c.createGain();
      input.connect(b.out);
      input.connect(rev);
      return {input,wet};
    });
    rooms.set(b,spaces);
    return spaces;
  }
  function stop(b){
    if(!rooms.has(b)) return;
    for(const {wet} of rooms.get(b)){
      wet.gain.setTargetAtTime(0,b.ctx.currentTime,.009);
      setTimeout(()=>wet.disconnect(),65);
    }
    rooms.delete(b);
    b.foleyEpoch=(b.foleyEpoch||0)+1;
  }
  const quick=new Set('选格 按钮 打字 转盘 转轮 填对 羽毛笔 心跳 黏液 冒泡 停一 停二 停三 锁定'.split(' '));
  // 各音效的音量倍数：常用小动作压低，原录音太短太轻的抬高，免得被 BGM 盖住。
  const quiet={选格:.28,打字:.19,转盘:1,转轮:1,按钮:.62,黏液:.66,填对:4,穿装备:2};
  const voices={窃笑:[215,3],嘎嘎:[285,4],狂笑:[118,8],汪:[176,2],倒下:[106,1],怪物受击:[134,1],喷火:[83,1]};
  // 声带的基频滑落，两个共振峰形成不同的喉音。
  function throat(b,t,id){
    const [pitch,count]=voices[id], c=b.ctx;
    for(let i=0;i<count;i++){
      const at=t+i*(id==='汪'?.22:.157)+Math.random()*.012;
      const len=id==='倒下'?.63:id==='喷火'?.84:.115;
      const o=c.createOscillator(),g=c.createGain();
      if(!b.track(o,g,at,at+len)) continue;
      o.type='sawtooth';
      const f=pitch*(1+Math.random()*.16);
      o.frequency.setValueAtTime(f*.73,at);
      o.frequency.exponentialRampToValueAtTime(f*1.32,at+.026);
      o.frequency.exponentialRampToValueAtTime(f*.52,at+len);
      for(const freq of [pitch*3.6, pitch*6.2]){
        const filter=c.createBiquadFilter();
        filter.type='bandpass'; filter.Q.value=3;
        filter.frequency.setValueAtTime(freq,at);
        filter.frequency.exponentialRampToValueAtTime(freq*.68,at+len);
        o.connect(filter).connect(g);
      }
      g.gain.setValueAtTime(0,at);
      g.gain.linearRampToValueAtTime(.44,at+.016);
      g.gain.exponentialRampToValueAtTime(.001,at+len);
      g.connect(b.out); o.start(at); o.stop(at+len);
      b.noise(at,len,{type:'bandpass',freq:1700,to:280,vol:.21});
    }
  }
  function detail(b,id,t){
    if(voices[id]) throat(b,t,id);
    if(['冒泡','黏液','吸血','咀嚼','被吃掉 + 打嗝'].includes(id)){
      const bites=id==='咀嚼'||id==='被吃掉 + 打嗝'?3:1;
      for(let j=0;j<bites;j++) for(let i=0;i<4;i++){
        const at=t+(id==='被吃掉 + 打嗝'?.5:0)+j*.27+i*.032+Math.random()*.018;
        b.tone(at,40+Math.random()*22,.048,{wave:'sine',attack:.009,slide:14+i*3,vol:.17/(1+i*.32),release:.024});
        b.noise(at,.072,{type:'bandpass',freq:750+i*330,to:270,vol:.24});
      }
    }
    if(['凤凰','开启遗物','翅膀','护盾','反弹盾','公主说谢谢'].includes(id)){
      for(const m of [50,57,65,69]){
        b.tone(t,m,.74,{attack:.2,release:.59,wave:'sawtooth',cut:790,vib:9,vol:.048});
        b.bell(t+(m-50)*.014,m+24,.08,1.25);
      }
    }
    if(['喷火','烧照片','凤凰','炸弹','引线','闪电大招'].includes(id)){
      const at=t+(id==='炸弹'?.36:id==='闪电大招'?.32:0);
      for(let i=0;i<10;i++){
        b.noise(at+i*.084,.36,{type:'bandpass',freq:300+Math.random()*1800,to:165,vol:id==='引线'?.09:.32});
        b.noise(at+i*.084+Math.random()*.07,.045,{freq:3900,vol:.11});
      }
    }
  }
  function play(b,id,t,n,base){
    const c=b.ctx,epoch=b.foleyEpoch,short=quick.has(id);
    const original=FoleyChoice[id]==='现版';
    const input=room(b)[short?0:1].input;
    if(original){
      const layer=Object.create(b);
      layer.out=c.createGain();
      layer.out.gain.value=(quiet[id]||1)*(voices[id]?.32:.68);
      layer.out.connect(input);
      base(layer,t,n);
      layer.out=input;
      detail(layer,id,t);
    }
    const gain=(quiet[id]||1)*(id==='心跳'?n??1:1);
    const parts=FoleyParts[id]||[];
    for(const [key,rate,delay,vol] of parts){
      sample(c,key).then(sound=>{
        if(!sound||epoch!==b.foleyEpoch||c.currentTime>t+delay+.18) return;
        const at=Math.max(t+delay,c.currentTime);
        const s=c.createBufferSource(),g=c.createGain();
        s.buffer=sound.buf;
        s.playbackRate.value=rate==='n'?2**([0,3,7,12,15,19,24,27,31,36][Math.min(9,(n||1)-1)]/24):rate*(original ? .98+Math.random()*.04 : 1);
        if(!b.track(s,g,at,at+s.buffer.duration/s.playbackRate.value)) return;
        const mix=original ? (parts.length>2?.68:.88) : (parts.length>1?.88:1.13);
        // 近雷已在试听页完成音量处理，直接播放，保留录音自身的混响。
        const direct=key==='closeThunder';
        g.gain.value=direct ? vol : gain*vol*sound.level*mix;
        s.connect(g).connect(direct ? b.out : input); s.start(at);
      });
    }
  }
  return {play,stop,prepare:c=>Promise.all(Object.keys(FoleyData).map(k=>sample(c,k)))};
})();
