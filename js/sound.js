class Band {
  constructor(ctx,bus,active,limit=Config.sound.voices) {
    this.limit=limit;
    this.ctx = ctx;
    this.active = active;
    this.sources = new Map();
    this.out = ctx.createGain();
    this.out.gain.value = .68;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 5;
    this.out.connect(comp).connect(bus);
    // 短回声模拟石头地牢。
    const echo = ctx.createDelay(1), back = ctx.createGain(), tone = ctx.createBiquadFilter();
    echo.delayTime.value = .19;
    back.gain.value = .33;
    tone.frequency.value = 1500;
    this.back = back; this.wet = ctx.createGain();
    this.wet.gain.value = .3;
    this.wet.connect(echo).connect(tone).connect(back).connect(echo);
    this.tail=ctx.createGain();
    tone.connect(this.tail).connect(this.out);
    const n = ctx.sampleRate, buf = this.noiseBuf = ctx.createBuffer(1,n,n), d = buf.getChannelData(0);
    for (let i=0;i<n;i++) d[i] = Math.random()*2-1;
    this.shift = this.drift = 0;
  }
  flush(t) {
    this.back.gain.cancelScheduledValues(t);
    this.back.gain.setValueAtTime(0,t);
    this.tail.gain.cancelScheduledValues(t);
    this.tail.gain.setTargetAtTime(0,t,.009);
    this.tail.gain.setTargetAtTime(1,t+.19,.015);
  }
  track(source,g,t,end) {
    if (this.active && this.active.size >= this.limit) return false;
    this.active?.add(source);
    this.sources.set(source,{g,t,end});
    source.onended=()=>{
      this.active?.delete(source);
      this.sources.delete(source);
      source.disconnect();
      g.disconnect();
    };
    return true;
  }
  stop(slow=false) {
    Foley.stop(this);
    const now=this.ctx.currentTime;
    for (const [s,{g,t,end}] of this.sources) {
      if(end<=now) continue;
      const duration=slow && t<=now ? .36 : .035;
      if(s.detune && slow) s.detune.linearRampToValueAtTime(-1800,now+duration);
      if(t>now){ s.stop(now); continue; }
      if(g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(now);
      else g.gain.cancelScheduledValues(now);
      g.gain.setTargetAtTime(0,now,duration/5);
      s.stop(now+duration);
    }
  }
  hz(m) { return 440*2**((m+this.shift-69)/12); }
  // 共用的振荡器外壳：起音、衰减、可选滤波和颤音。
  tone(t,m,len,{wave='triangle',vol=.2,attack=.005,release=.06,cut=0,detune=0,vib=0,decay=false,wet=false,slide=0}={}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    if(!this.track(o,g,t,t+len+release+.1)) return;
    o.type = wave;
    o.frequency.setValueAtTime(this.hz(m),t);
    if (slide) o.frequency.exponentialRampToValueAtTime(this.hz(m+slide),t+len);
    // 理智低时每个音都跑偏一点，像磁带受潮。
    const drift = this.mad ? Math.sin(t*1.7)*38+(Math.random()-.5)*46 : Math.sin(t*.9)*5;
    const pitch=detune+(this.clean?0:drift)+this.drift*(Math.random()-.5);
    o.detune.value=pitch;
    if(this.starting){
      o.detune.setValueAtTime(pitch-1200,t);
      o.detune.linearRampToValueAtTime(pitch,t+.26);
    }
    if (vib || this.mad) {
      const l = c.createOscillator(), a = c.createGain();
      l.frequency.value = this.mad ? 4.1 : 5.6;
      a.gain.value = vib+(this.mad?22:0);
      l.connect(a).connect(o.detune);
      l.start(t); l.stop(t+len+release+.1);
    }
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+attack);
    if (decay) g.gain.exponentialRampToValueAtTime(.0001,t+len+release);
    else {
      g.gain.setValueAtTime(vol,t+Math.max(attack,len));
      g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(attack,len)+release);
    }
    let node = o;
    if (cut) {
      const f = c.createBiquadFilter();
      f.frequency.value = cut;
      f.Q.value = 2;
      o.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(this.out);
    if (wet) g.connect(this.wet);
    o.start(t); o.stop(t+Math.max(attack,len)+release+.1);
  }
  noise(t,len,{vol=.2,type='highpass',freq=5000,to=0,q=1}={}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    if(!this.track(s,g,t,t+len+.02)) return;
    s.buffer = this.noiseBuf;
    s.loop = true;
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq,t);
    if (to) f.frequency.exponentialRampToValueAtTime(to,t+len);
    g.gain.setValueAtTime(vol,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+len);
    s.connect(f).connect(g).connect(this.out);
    s.start(t,Math.random()*.5); s.stop(t+len+.02);
  }
  // 乐器
  tuba(t,m,len,vol=.34) { this.tone(t,m,len,{vol,cut:420,wave:'sawtooth',attack:.02,release:.09}); this.tone(t,m,len,{vol:vol*.7,attack:.015}); }
  organ(t,ms,len,vol=.05) { for (const m of ms) for (const d of [-9,8]) this.tone(t,m,len,{wave:'sawtooth',vol,cut:1700,detune:d,attack:.015}); }
  reed(t,m,len,vol=.1) { this.tone(t,m,len*.92,{wave:'square',vol,cut:1900,vib:14,attack:.03,wet:true}); this.tone(t,m-12,len*.92,{wave:'sawtooth',vol:vol*.35,cut:900,attack:.03}); }
  bell(t,m,vol=.16,len=1.1) { this.tone(t,m,len,{wave:'sine',vol,decay:true,attack:.002,wet:true}); this.tone(t,m+24,len*.35,{wave:'sine',vol:vol*.35,decay:true,attack:.001}); }
  bone(t,m,vol=.26) { this.tone(t,m,.13,{vol,decay:true,attack:.001,wet:true}); this.tone(t,m+19,.05,{wave:'sine',vol:vol*.5,decay:true,attack:.001}); this.noise(t,.018,{vol:vol*.5,type:'bandpass',freq:2600}); }
  kick(t,vol=.75) { this.tone(t,52,.2,{wave:'sine',vol,slide:-26,decay:true,attack:.001}); }
  snare(t,vol=.18) { this.noise(t,.13,{vol,type:'bandpass',freq:1900,q:.7}); this.tone(t,55,.07,{vol:vol*.8,slide:-7,decay:true}); }
  hat(t,vol=.06,len=.045) { this.noise(t,len,{vol,freq:7800}); }
}

const Sound = (() => {
  const c=Config.sound, key='warrior-sound', list=new URLSearchParams(location.search).get('sound')==='list';
  const variations={
    '理智很低':['第二章',{sanity:1}], '轻微走音':['第二章',{sanity:4}],
    '理智清明':['第一章',{sanity:10}], '时间紧迫':['第二章',{speed:c.rush}],
    '最终魔王·低血量':['最终魔王',{octave:true}]
  };
  for(const chapter of ['第一章','第三章']){
    for(const label of ['理智很低','轻微走音','理智清明','时间紧迫'])
      variations[chapter+'·'+label]=[chapter,variations[label][1]];
  }
  const prefs={music:c.music,effects:c.effects,mute:false};
  try {
    const saved=JSON.parse(Config.storage.getItem(key));
    for(const k of ['music','effects']) if(saved?.[k]>=0 && saved[k]<=1) prefs[k]=Number(saved[k]);
    prefs.mute=!!saved?.mute;
  } catch {}
  let ctx,mix,track,next,index,resume,override,preview='',beat,hand=0,lastShot,letters,closed;
  const recent=new Map(), active=new Set();
  const safe=fn=>(...args)=>{try{return fn(...args);}catch{}};
  const ramp=(param,value,t,time=c.fade)=>param.setTargetAtTime(value,t,time/4);
  function mixer(context,live){
    const master=context.createGain(), filter=context.createBiquadFilter(), level=context.createGain();
    const music=context.createGain(), effects=context.createGain(), limit=context.createWaveShaper();
    limit.curve=Float32Array.from({length:4097},(_,i)=>.93*Math.tanh((i-2048)/1900));
    music.connect(filter).connect(level).connect(master);
    effects.connect(master);
    master.connect(limit).connect(context.destination);
    filter.frequency.value=19000;
    music.gain.value=.52; effects.gain.value=.88;
    return {master,filter,level,music,effects,score:ChapterAudio.player(context,music),band:new Orchestra(context,music,live && new Set()),fx:new Band(context,effects,live)};
  }
  function volume(){
    if(!mix) return;
    const t=ctx.currentTime;
    ramp(mix.master.gain,prefs.mute?0:1,t,.04);
    ramp(mix.music.gain,prefs.music*.52,t,.06);
    ramp(mix.effects.gain,prefs.effects*.88,t,.06);
  }
  const fx=safe((id,n)=>{
    if(!ctx || document.hidden || !id || (!list && override?.name==='静默' && id!=='钟响')) return;
    const t=ctx.currentTime;
    if(!list && t-recent.get(id)<c.repeat) return;
    recent.set(id,t);
    if(id==='惊叫'){
      mix.fx.tone(t,76,.32,{vol:.14,slide:7,attack:.04,vib:8,wet:true});
      mix.fx.tone(t+.24,83,.35,{vol:.1,slide:-17,decay:true,wet:true});
    } else if(id==='柴火'){
      mix.fx.noise(t,.15,{type:'lowpass',freq:620,vol:.065});
      mix.fx.noise(t+.05,.025,{type:'bandpass',freq:1250+Math.random()*1300,vol:.08});
    } else if(id==='狼嚎'){
      mix.fx.tone(t,55,.55,{wave:'sine',vol:.27,slide:11,attack:.18,wet:true});
      mix.fx.tone(t+.44,66,1.12,{wave:'sine',vol:.23,slide:-8,attack:.12,wet:true});
    } else if(id==='写字') {
      mix.fx.noise(t,.075,{type:'bandpass',freq:3400,to:1800,vol:.045});
      mix.fx.noise(t+.055,.06,{type:'bandpass',freq:2100,to:3700,vol:.026});
    } else Sfx.play(mix.fx,id,t+.01,n);
  });
  function ending(){
    const shot=Endings.shot, {branch,index:i}=shot;
    if(shot!==lastShot){
      lastShot=shot; letters=0; closed=false;
      if(!branch && i===2) fx('大门');
      if(branch===1 && i<3) return;
      if(branch===1 && i===6) fx('走音');
      if(branch===3 && i===2) fx('公主说谢谢');
    }
    if(branch===2 && i===2 && !closed && performance.now()-Endings.start>=Config.pull.close*Config.pull.eatMs){
      closed=true;
      mix.fx.stop();
      fx('被吃掉 + 打嗝');
    }
    if(branch===1 && i<3 || branch===2 && i>=2) return;
    const length=Endings.caption.textContent.length;
    if(length>=letters+3){ letters=length; fx('打字'); }
  }
  function gameSounds(t){
    if(document.querySelector('#cinema')) ending();
    if(Game.status!=='playing' || Magic.lesson || Magic.watch) return;
    if(beat!==Game.seconds){
      beat=Game.seconds;
      if(beat>0 && beat<=Config.feedback.danger) fx('心跳',1.1-beat*.075);
    }
    if(Game.spec.witch && !Game.spec.pack && !Game.spec.queen && !Weapons.stunned){
      const left=(Witch.due-Magic.now())/Witch.c.reach;
      if(left<1 && t>=hand){ fx('黏液'); hand=t+.1+.4*Math.max(0,left); }
    }
  }
  // 只记录已经听到的小节，排在未来的小节不算。
  const positions=new Map();
  let scheduled=[];
  function resetMusic(){
    mix?.score.reset();
    positions.clear();
    scheduled=[];
    resume=null;
    override=null;
    track=undefined;
  }
  function change(name,t){
    if(name===track) return;
    if(!list && Music.chapters.includes(track)){
      const heard=scheduled.filter(entry=>entry.t<=t).at(-1);
      if(heard) positions.set(track,(Math.floor(heard.i/8)+1)*8);
    }
    scheduled=[];
    const id=Music.songId(name);
    if(id && !ChapterAudio.chapter(name)) Songs.prepare(mix.band,id);
    t=ctx.currentTime;
    const slow=name==='时停'||name==='阵亡';
    if(name==='时停' || name==='头奖') resume={track,index};
    mix.band.stop(slow);
    // 切断上一场的延迟回路，避免静默镜头漏出回声。
    mix.band.flush(t);
    if(name==='商店' && !list) fx('商店开门');
    if(track==='时停'){
      mix.target=null;
      mix.level.gain.setValueAtTime(0,t);
      mix.band.starting=true;
    }
    index=resume?.track===name?resume.index:positions.get(name)??Music.first(name);
    if(name!=='时停' && name!=='头奖') resume=null;
    track=name;
    next=t+(slow?.34:.04);
    if(override && !override.until) override.until=next+override.duration;
  }
  const pump=safe(()=>{
    if(!mix || document.hidden) return;
    const t=ctx.currentTime;
    if(override && (t>=override.until || Game.status==='lost' || document.querySelector('#cinema'))) override=null;
    const classic=document.body.classList.contains('classic');
    if(!list && !classic) gameSounds(t);
    if(override && override.name!=='静默' && (Magic.watch || document.querySelector('#shop') || Game.spec?.robbery || Game.spec?.witch)) override=null;
    const [song,options]=variations[preview]||[preview,{}];
    // 经典模式沿用封面曲和播放进度，进出棋盘时不重新起拍。
    const name=classic?'封面':list?song:override?.name??Music.scene();
    change(name,t);
    const battle=!list && [...Music.chapters,'Boss','挑战关','抢劫商人','女巫战','最终魔王'].includes(name) && !document.querySelector('#cinema');
    const dim=!list && !override && !Endings.active && (Magic.lesson || Game.status==='learning' || Game.status==='story' ||
      battle && (Game.status==='won'||document.querySelector('dialog[open],.story-screen')));
    const gain=dim?.34:name==='照片'?.55:1;
    if(mix.target!==gain){
      mix.target=gain;
      ramp(mix.filter.frequency,dim?680:19000,t);
      ramp(mix.level.gain,gain,t);
    }
    if(!name || name==='静默'){mix.score.play(name,{},t);return;}
    const ratio=battle && Game.spec?Game.seconds/Game.spec.seconds:1;
    const warn=Config.feedback.warn;
    const pressure=battle && Game.spec ? Math.min(1,Math.max(0,(warn+1-Game.seconds)/(warn-2))) : 0;
    const speed=1+(c.rush-1)*Math.max(pressure,1-ratio/c.lowTime);
    const state=list?options:battle?{speed,pressure,sanity:Game.story.sanity,octave:name==='最终魔王' && Game.monsterHp<Game.spec.initial/3}:{};
    if(mix.score.play(name,state,t,list)) return;
    if(next<t) next=t+.01;
    while(next<t+c.ahead && index<(Music.limits[name]??Infinity)){
      scheduled.push({t:next,i:index});
      if(scheduled.length>3) scheduled.shift();
      next+=Music.bar(mix.band,name,index++,next,state);
      mix.band.starting=false;
    }
  });
  const cue=safe(name=>{
    const duration=({八音盒:15,拆掉它:7.5,照片:12*60/c.tempo.照片,头奖:c.jackpot,静默:Infinity})[name];
    override=name?{name,duration}:null;
    if(!name) resume=null;
    if(name==='静默'){ mix?.fx.stop(); mix?.fx.flush(ctx.currentTime); }
    pump();
  });
  const wake=safe(()=>{
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio) return;
      ctx=new Audio();
      mix=mixer(ctx,active);
      Foley.prepare(ctx);
      mix.master.gain.value=prefs.mute?0:1;
      volume();
      setInterval(pump,c.poll);
      pump();
    }
    if(ctx.state!=='running' && !document.hidden) ctx.resume().catch(()=>{});
  });
  async function render(name,seconds=3){
    const offline=new OfflineAudioContext(1,Math.ceil(44100*seconds),44100);
    const m=mixer(offline);
    for(const key of [name].flat()){
      const [id,options]=variations[key]||[key,{}];
      if(ChapterAudio.chapter(id)){
        const pack=await ChapterAudio.prepare(offline,ChapterAudio.chapter(id));
        m.score.play(id,options,0,true,pack);
      } else if(Music.names.includes(id)){
        let t=0,i=Music.first(id);
        while(t<seconds && i<(Music.limits[id]??Infinity)) t+=Music.bar(m.band,id,i++,t,options);
      } else { await Foley.prepare(offline); Sfx.play(m.fx,id,0); }
    }
    const data=(await offline.startRendering()).getChannelData(0);
    let peak=0,sum=0;
    for(const x of data){ peak=Math.max(peak,Math.abs(x)); sum+=x*x; }
    const rms=Math.sqrt(sum/data.length);
    return {peak,rms,loudness:rms,db:20*Math.log10(rms||1e-9)};
  }
  // 近雷是 CC BY 授权，必须让玩家看得到作者，不能删。
  const thanks='音效素材：Kenney、OpenGameArt。雷声：<a target="_blank" rel="noopener" href="https://opengameart.org/content/thunder-very-close-rain-01">Thunder, Very Close, Rain, 01</a> — InspectorJ (www.jshaw.co.uk)，<a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>，有剪辑和音量调整。手写字体：改自霞鹜文楷，SIL OFL 1.1'+
    (/iPhone|iPad/.test(navigator.userAgent)?'<br><b>没有声音？看看手机是不是开了静音。</b>':'');
  function controls(){
    const panel=document.createElement('div');
    panel.id='soundPanel'; panel.hidden=true;
    panel.innerHTML='<label>音乐 <input type="range" max="100"></label><label>音效 <input type="range" max="100"></label><small>'+thanks+'</small><button>静音</button>';
    document.body.append(panel);
    const buttons=[];
    function update(persist=true){
      volume();
      panel.lastChild.textContent=prefs.mute?'恢复声音':'静音';
      for(const b of buttons) b.classList.toggle('muted',prefs.mute);
      if(persist && !Object.hasOwn(Config.classic.holes,new URLSearchParams(location.search).get("classic"))) try{Config.storage.setItem(key,JSON.stringify(prefs));}catch{}
    }
    panel.querySelectorAll('input').forEach((slider,i)=>{
      const k=i?'effects':'music';
      slider.value=Math.round(prefs[k]*100);
      slider.oninput=()=>{ prefs[k]=slider.value/100; update(); };
      if(i) slider.onchange=()=>fx('按钮');
    });
    panel.lastChild.onclick=()=>{ prefs.mute=!prefs.mute; update(); };
    for(const parent of [document.querySelector('#intro'),document.querySelector('#play header strong')]){
      const b=document.createElement('button');
      b.className='speaker'; b.ariaLabel='声音设置';
      b.innerHTML='<svg width="25" height="24" viewBox="0 0 26 24"><path d="M3 9L8 8L14 3L13 21L8 16L3 16Z M17 8Q21 12 17 16M21 5Q27 12 21 19"/><path d="M3 22L23 2"/></svg>';
      buttons.push(b);
      if(parent.id) parent.prepend(b); else parent.insertBefore(b,document.querySelector('#sanity'));
      b.onclick=()=>{
        const r=b.getBoundingClientRect();
        panel.style.left=Math.max(4,Math.min(innerWidth-240,r.right-210))+'px';
        panel.style.top=r.bottom+5+'px';
        panel.hidden=!panel.hidden;
        b.blur();
      };
    }
    update(false);
    document.addEventListener('keydown',e=>{
      if(e.key.toLowerCase()==='m' && !e.ctrlKey && !e.metaKey && !e.altKey){
        if(!e.repeat) panel.lastChild.click();
        e.stopImmediatePropagation();
      } else if(e.target.closest?.('#soundPanel,.speaker') && ['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))
        e.stopImmediatePropagation();
    },true);
    document.addEventListener('pointerdown',e=>{if(!e.target.closest('#soundPanel,.speaker')) panel.hidden=true;},true);
  }
  function library(){
    const el=document.createElement('section');
    el.id='soundList';
    document.body.append(el);
    el.append(document.querySelector('#intro .speaker'));
    function button(label,fn){
      const b=document.createElement('button');
      b.textContent=label; b.onclick=()=>{ wake(); fn(); };
      el.append(b);
    }
    function stop(){ preview=''; mix?.fx.stop(); pump(); }
    let combo=0;
    button('停止播放',()=>{ combo=0; stop(); });
    for(const [title,names] of [['音乐',[...Music.names,...Object.keys(variations)]],['音效',Sfx.names]]){
      const h=document.createElement('h2'); h.textContent=title; el.append(h);
      for(const id of names) button(id,()=>{
        stop();
        if(title==='音乐'){ preview=id; pump(); }
        else {
          if(id!=='填对') combo=0;
          fx(id,id==='填对'?combo++%10+1:undefined);
        }
      });
    }
    const credit=document.createElement('p');
    credit.innerHTML=thanks;
    el.append(credit);
  }
  safe(()=>{
    for(const event of ['pointerdown','keydown','click']) document.addEventListener(event,wake,true);
    document.addEventListener('visibilitychange',safe(()=>{
      if(ctx) (document.hidden?ctx.suspend():ctx.resume()).catch(()=>{});
    }));
    controls();
    if(list){ library(); return; }
    document.addEventListener('click',e=>{if(!document.body.classList.contains('classic') && e.target.closest?.('button')) fx('按钮');},true);
    new MutationObserver(records=>{
      if(records.some(r=>r.target.matches('dialog[open]'))) fx('弹窗');
    }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  })();
  return {fx,cue,render,resetMusic,get track(){return track;},get active(){return active.size+(mix?.band.sources.size||0)+(mix?.score.count||0);}};
})();
