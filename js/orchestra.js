const PLUCK = {
  sanxian:{damp:.42, keep:.9935, sec:.9, pick:.11, snap:.5},
  harp:   {damp:.5, keep:.9988, sec:2, pick:.38, snap:.04},
  bass:   {damp:.55, keep:.9975, sec:1.1, pick:.2, snap:.15}
};
class Orchestra extends Band {
  constructor(ctx,bus,active) {
    super(ctx,bus,active,Config.sound.musicVoices);
    this.strings = new Map();
    // 大厅混响
    const len = 2.6, ir = ctx.createBuffer(2,ctx.sampleRate*len,ctx.sampleRate);
    for (let ch=0;ch<2;ch++) { const d=ir.getChannelData(ch); let x=0;
      for (let i=0;i<d.length;i++) { x = x*.6+(Math.random()-.5)*.8; d[i] = x*Math.exp(-5.5*i/d.length); } }
    this.hallLength = len;
    this.hall = ctx.createGain(); this.hall.gain.value = .16;
    const rev = ctx.createConvolver();
    rev.buffer = ir;
    this.reverb = ctx.createGain();
    this.hall.connect(rev).connect(this.reverb).connect(this.out);
    const r = new Float32Array([0,1,.72,.3,.5,.12,.24,.05,.3]);
    this.pipes = ctx.createPeriodicWave(new Float32Array(r.length),r);
  }
  // 仅关掉大厅的返回声，待旧曲的脉冲响应完全结束后再打开。
  flush(t) {
    super.flush(t);
    if(!this.usedHall) return;
    this.usedHall=false;
    const gain=this.reverb.gain;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(0,t,.015);
    gain.setValueAtTime(0,t+.1);
    gain.setTargetAtTime(1,t+this.hallLength+.36,.04);
  }
  // 轻微走音沿用华尔兹的音分范围。
  offset() { return this.drift ? this.drift*(Math.random()-.5) : 0; }
  // 合成并缓存单个音高。
  sample(kind,m) {
    const key = kind+m;
    if (this.strings.has(key)) return this.strings.get(key);
    const p = PLUCK[kind], sr = this.ctx.sampleRate, total = Math.floor(sr*p.sec), f = 440*2**((m-69)/12);
    const D = sr/f, N = Math.floor(D-p.damp-.1), frac = D-p.damp-N, C = (1-frac)/(1+frac);
    const buf = this.ctx.createBuffer(1,total,sr), y = buf.getChannelData(0), ex = new Float32Array(N);
    let mean = 0, lp = 0;
    for (let i=0;i<N;i++) { lp += (Math.random()*2-1-lp)*({bass:.25,harp:.38}[kind]||.8); ex[i] = lp; mean += lp/N; }
    const pos = Math.max(1,Math.floor(N*p.pick));
    for (let i=0;i<N;i++) y[i] = ex[i]-mean-.9*(ex[(i-pos+N)%N]-mean);
    const keep = p.keep**Math.max(.25,220/f);
    let ax = 0, ay = 0;
    for (let i=N;i<total;i++) {
      const a = y[i-N], b = i-N-1>=0 ? y[i-N-1] : 0, x = keep*((1-p.damp)*a+p.damp*b);
      ay = C*x+ax-C*ay; ax = x; y[i] = ay;
    }
    let peak = 0;
    for (const v of y) peak = Math.max(peak,Math.abs(v));
    const fade = Math.floor(sr*.08);
    for (let i=0;i<total;i++) y[i] = y[i]/peak*Math.min(1,(total-i)/fade);
    this.strings.set(key,buf);
    return buf;
  }
  pluck(kind,t,m,len,vol,wet=.3) {
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), w = c.createGain();
    if(!this.track(s,g,t,t+len+.15)) return;
    s.buffer = this.sample(kind,m);
    s.detune.value = this.mad ? Math.sin(t*1.7)*38+(Math.random()-.5)*46 : this.clean?0:(Math.random()-.5)*6+this.offset();
    g.gain.setValueAtTime(vol,t);
    g.gain.setValueAtTime(vol,t+len);
    g.gain.exponentialRampToValueAtTime(.0001,t+len+.12);
    w.gain.value = wet;
    let node = s;
    if (kind==='sanxian') { const f = c.createBiquadFilter(); f.type='peaking'; f.frequency.value=950; f.gain.value=7; f.Q.value=1.1; s.connect(f); node = f; }
    node.connect(g).connect(this.out); g.connect(w).connect(this.hall);
    s.start(t); s.stop(t+len+.15);
    this.noise(t,.012,{vol:vol*PLUCK[kind].snap*.35,type:'bandpass',freq:2200});
  }
  // 三弦：长音用轮指，连续快速地弹同一个音
  sanxian(t,m,len,vol=.3) {
    if (len<.62) return this.pluck('sanxian',t,m,len,vol);
    const n = Math.round(len/.085);
    for (let i=0;i<n;i++) this.pluck('sanxian',t+i*len/n,m,len/n,vol*(i?.42+.22*Math.sin(Math.PI*i/n):1));
  }
  bass(t,m,len,vol=.5) { this.pluck('bass',t,m,len,vol,.04); this.tone(t,m,len*.8,{wave:'sine',vol:vol*.5,decay:true,attack:.004}); }
  // 竖琴：指肉拨弦，声音圆，余音留得长一点，但换和弦前要按住，免得糊在一起
  harp(t,m,len,vol=.2) { this.pluck('harp',t,m,len,vol,.55); }
  // 空灵鼓：基音、八度、十二度，余音很长
  drum(t,m,vol=.2) {
    const len = 1.9, wob = this.mad ? Math.sin(t*1.7)*38 : 0;
    for (const [k,v,l] of [[1,1,1],[2,.34,.6],[3,.1,.3]]) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(), w = c.createGain();
      if(!this.track(o,g,t,t+len*l+.02)) return;
      o.frequency.value = this.hz(m)*k; o.detune.value = wob+this.offset();
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol*v,t+.005);
      g.gain.exponentialRampToValueAtTime(.0001,t+len*l);
      w.gain.value = .85;
      o.connect(g).connect(this.out); g.connect(w).connect(this.hall);
      o.start(t); o.stop(t+len*l+.02);
    }
    this.noise(t,.03,{vol:vol*.25,type:'lowpass',freq:700});
  }
  // 弓弦：整句一口气拉完，换音时滑过去；二胡滑得多，小提琴滑得少
  bow(t,mel,q,{vol=.12,erhu=true,shift=0}={}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), w = c.createGain(), vib = c.createOscillator(), dep = c.createGain();
    o.type = 'sawtooth';
    const lo = c.createBiquadFilter(); lo.type='lowpass'; lo.frequency.value = erhu?3000:4600;
    const a = c.createBiquadFilter(); a.type='peaking'; a.frequency.value = erhu?1050:620; a.gain.value = erhu?9:4; a.Q.value = 1.4;
    const b = c.createBiquadFilter(); b.type='peaking'; b.frequency.value = erhu?2300:3000; b.gain.value = 6; b.Q.value = 1.8;
    const hp = c.createBiquadFilter(); hp.type='highpass'; hp.frequency.value = 240;
    vib.frequency.value = this.mad?4.1:5.7; dep.gain.value = 0;
    vib.connect(dep).connect(o.detune);
    g.gain.setValueAtTime(.0001,t);
    let x = t, last = 0;
    for (const [m0,len] of mel) {
      const L = len*q, end = x+L;
      if (m0) {
        o.detune.setValueAtTime(this.offset(),x);
        const f = this.hz(m0+shift), glide = erhu?Math.min(.075,L*.3):.012;
        if (last) { o.frequency.setValueAtTime(last,x); o.frequency.exponentialRampToValueAtTime(f,x+glide); }
        else { o.frequency.setValueAtTime(f*(erhu?.94:1),x); o.frequency.exponentialRampToValueAtTime(f,x+.07); g.gain.setValueAtTime(.0001,x); }
        g.gain.linearRampToValueAtTime(vol*(erhu?.8:1),x+Math.min(.05,L*.3));
        g.gain.linearRampToValueAtTime(vol,x+L*.55);
        g.gain.linearRampToValueAtTime(vol*(erhu?.62:.4),end-.005);
        dep.gain.setValueAtTime(this.mad?24:2,x);
        if (L>.35) dep.gain.linearRampToValueAtTime(this.mad?50:erhu?24:13,x+Math.min(L*.8,.4));
        last = f;
      } else { g.gain.linearRampToValueAtTime(.0001,x+.07); last = 0; }
      x = end;
    }
    g.gain.linearRampToValueAtTime(.0001,x+.09);
    w.gain.value = .6;
    o.connect(hp).connect(a).connect(b).connect(lo).connect(g).connect(this.out); g.connect(w).connect(this.hall);
    if(!this.track(o,g,t,x+.12)) return;
    if(this.track(vib,dep,t,x+.12)){ vib.start(t); vib.stop(x+.12); }
    o.start(t); o.stop(x+.12);
  }
  // 管风琴
  pipe(t,ms,len,vol=.05) {
    for (const m of [ms].flat()) for (const d of [-4,4]) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(), w = c.createGain();
      if(!this.track(o,g,t,t+len+.07)) return;
      o.setPeriodicWave(this.pipes); o.frequency.value = this.hz(m); o.detune.value = d+this.offset()+(this.mad?Math.sin(t*1.7)*38:0);
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.018);
      g.gain.setValueAtTime(vol,t+Math.max(.02,len-.02)); g.gain.linearRampToValueAtTime(0,t+len+.05);
      w.gain.value = .9; o.connect(g).connect(this.out); g.connect(w).connect(this.hall);
      o.start(t); o.stop(t+len+.07);
    }
  }
  shaker(t,vol=.05) { this.noise(t,.06,{vol,type:'bandpass',freq:6200,q:.8}); }
  clap(t,vol=.14) { for (const d of [0,.011,.023]) this.noise(t+d,d>.02?.13:.02,{vol,type:'bandpass',freq:1500,q:1.2}); }
  // 大皮鼓
  skin(t,vol=.5) { this.tone(t,45,.34,{wave:'sine',vol,slide:-13,decay:true,attack:.002}); this.noise(t,.05,{vol:vol*.3,type:'lowpass',freq:900}); }
}
