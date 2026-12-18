// 营火：走调的八音盒轮唱小调版《两只老虎》，配送葬一样的低音。短句随机接龙，发条随机走完再上，循环时听不出接缝。
const CampMusic={
  effect(b,id,t,scale=1){
    if(id==='惊叫'){
      b.tone(t,76,.32,{vol:.14,slide:7,attack:.04,vib:8,wet:true});
      b.tone(t+.24,83,.35,{vol:.1,slide:-17,decay:true,wet:true});
    } else if(id==='柴火'){
      b.noise(t,.15,{type:'lowpass',freq:620,vol:.065});
      b.noise(t+.05,.025,{type:'bandpass',freq:1250+Math.random()*1300,vol:.08});
    } else if(id==='狼嚎'){
      b.tone(t,55,.55,{wave:'sine',vol:.27*scale,slide:11,attack:.18,wet:true});
      b.tone(t+.44,66,1.12,{wave:'sine',vol:.23*scale,slide:-8,attack:.12,wet:true});
    } else return false;
    return true;
  },

  // 《两只老虎》（法国传统民谣《雅克兄弟》）改成 D 小调，每小节四拍。
  tune:[
    [[74,1],[76,1],[77,1],[74,1]], [[74,1],[76,1],[77,1],[74,1]],
    [[77,1],[79,1],[81,2]], [[77,1],[79,1],[81,2]],
    [[81,.5],[82,.5],[81,.5],[79,.5],[77,1],[74,1]], [[81,.5],[82,.5],[81,.5],[79,.5],[77,1],[74,1]],
    [[74,1],[69,1],[74,2]], [[74,1],[69,1],[74,2]]
  ],

  // 每一轮随机决定几个八音盒轮唱、从第几小节加入、高低八度，所以每轮都不一样。
  round(second){
    const n=second ? 1+Math.floor(Math.random()*2) : 1+Math.floor(Math.random()*3);
    const voices=[0,2,4].slice(0,n).map((start,j)=>({start,shift:j? [-12,0,12][Math.floor(Math.random()*3)] : 0,skip:Math.random()<.3?2+Math.floor(Math.random()*5):-1}));
    return {voices,len:8+voices.at(-1).start,bar:0,wind:Math.random()<.4};
  },

  // 每次排一小节，返回这一小节的秒数。
  bar(b,i,t,q,theme,second){
    if(!i || !b.cm) b.cm={r:this.round(second),mode:'play'};
    const s=b.cm, base=second?20:9;
    if(s.mode==='pause'){
      s.mode='wind';
      this.fire(b,t,4*q);
      if(Math.random()<.35) this.effect(b,'狼嚎',t+q,.14);
      return 4*q;
    }
    if(s.mode==='wind'){
      for(let j=0;j<4;j++) b.noise(t+q*2.5+j*.11,.02,{type:'bandpass',freq:2600+j*200,vol:.05});
      this.fire(b,t,4*q);
      s.mode='play'; s.r=this.round(second);
      return 4*q;
    }
    const r=s.r, last=r.bar>=r.len-2, dying=r.wind && last, Q=q*(dying?1+(r.bar-r.len+3)*.12:1);
    // 每个八音盒弹自己那一小节的旋律
    for(const v of r.voices){
      const k=r.bar-v.start;
      if(k<0 || k>7 || k===v.skip) continue;
      let x=0;
      for(const [m,len] of this.tune[k]){
        if(m){
          const sag=dying ? -x*22 : 0;
          const drift=Math.sin((t+x)*1.1)*base+(Math.random()-.5)*base;
          this.box(b,t+x*Q,m+v.shift,v.shift<0?.33:.38,drift+sag);
        }
        x+=len;
      }
    }
    // 送葬鼓：低音 D、A 每拍交替，很轻
    for(let j=0;j<4;j++) b.tone(t+j*Q,j%2?45:50,Q*.9,{wave:'sine',vol:.24,decay:true,attack:.01,detune:(Math.random()-.5)*base});
    this.fire(b,t,4*Q);
    if(Math.random()<.03) this.effect(b,'狼嚎',t+q,.12);
    if(++r.bar>=r.len) s.mode=r.wind?'pause':'next';
    if(s.mode==='next'){ s.mode='play'; s.r=this.round(second); }
    return 4*Q;
  },

  // 八音盒：短促的金属音加一声齿轮的"嗒"。cents 是走音。
  box(b,t,m,vol,cents){
    b.tone(t,m,1.3,{wave:'sine',vol,decay:true,attack:.002,detune:cents,wet:true});
    b.tone(t,m+12,.45,{wave:'triangle',vol:vol*.22,decay:true,attack:.001,detune:cents*1.5});
    b.tone(t,m+31,.12,{wave:'sine',vol:vol*.18,decay:true,attack:.001,detune:cents});
    b.noise(t,.008,{type:'highpass',freq:7000,vol:vol*.5});
  },

  // 柴火噼啪声：随机间隔，接续到下一小节。
  fire(b,t,len){
    const [min,max]=Config.wolf.crackle;
    if(!(b.fireAt>=t-.05)) b.fireAt=t;
    while(b.fireAt<t+len){
      this.effect(b,'柴火',b.fireAt);
      b.fireAt+=min+Math.random()*(max-min);
    }
  }
};
