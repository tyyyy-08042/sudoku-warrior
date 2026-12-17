// 先抽结果，再生成图案；调试值只消费一次。
const Slot = {
  c:Config.slot,
  lines:{
    777:'骷髅张大了嘴。金币涌了出来。它笑得停不下来。',
    coin:'叮叮当当。今天运气不错。',
    heart:'转轮里滴出了红色的东西。是热的。',
    bomb:'它把别人输掉的东西给了你。',
    skull:'三张脸一起转过来，看着你。',
    pair:'差一点。总是差一点。',
    none:'手臂松开了拉杆。它好像也很失望。'
  },
  // 两个事件都按百分比顺序抽取。
  roll(odds,forced) {
    if(Object.hasOwn(odds,forced)) return forced;
    let n=Math.random()*100;
    return Object.keys(odds).find(k=>(n-=odds[k])<0);
  },
  weapon() {
    return Skills.sample(Object.values(Config.weapons.drops),1)[0];
  },
  // 先抽三个不同符号，再按需要替换成一对。
  reels(id) {
    if(!['pair','none'].includes(id)) return [id,id,id];
    const a=Skills.sample(Object.keys(this.c.odds).slice(0,5),3);
    if(id==='pair') {
      const i=Math.floor(Math.random()*3);
      a[i]=a[(i+1)%3];
    }
    return a;
  },
  // 记录本台次数，奖励入包后才恢复操作。
  show(done,saved) {
    const c=this.c, d=WitchArt.panel('老虎机','荒野里立着一台老虎机，没有插电，却亮着灯。它的拉杆，是一条手臂。');
    let pulls=saved?.pulls||0, closed=false;
    const state=saved?.state||{faces:['coin','777','heart']};
    let message=saved?.message;
    const store=()=>Save.step('slot',{state,pulls,message});
    d.paint=t=>this.draw(d.ctx,state,t);
    const leave=()=>{ if(!closed){ closed=true; d.close(); done(); } };
    const buttons=()=>{
      store();
      d.clear();
      if(!state.kick && pulls<c.pulls) d.button('拉一下',pull,pulls?c.price+' 金币':'第一次免费',pulls>0 && Game.gold<c.price);
      if(!pulls && !state.kick) d.button('踹它一脚',()=>{
        state.kick=true;
        Game.gold+=c.kick;
        Story.change(-c.sanity);
        message=['它吐出几枚硬币。然后，它哭了。','金币 +'+c.kick+' · 理智 −'+c.sanity];
        d.say(...message);
        buttons();
      });
      d.button('走开',leave);
    };
    // 离开时立即完成已付费的抽奖，不能撤销。
    const pull=async(pending)=>{
      if (!pending?.id) pending=null;
      d.clear();
      if(!pending && pulls++) Game.gold-=c.price;
      ShopArt.wallet();
      const id=pending?.id||this.roll(c.odds,this.forced);
      const weapon=pending?.weapon||(id==='bomb'?this.weapon():null);
      this.forced=null;
      if (!pending) state.faces=this.reels(id);
      Save.step('spin',{pulls,state,id,weapon});
      state.stop=c.stop.slice();
      if(state.faces[0]==='777' && state.faces[1]==='777') state.stop[2]+=c.suspense;
      d.say('','');
      let exit=false;
      d.button('走开',()=>{exit=true;d.skip?.();});
      if (!pending) {
        Sound.fx('拉杆');
        let stopped=0;
        await d.animate(state.stop[2],(_,ms)=>{
          state.spin=ms;
          Sound.fx('转轮');
          while(ms>=state.stop[stopped]) Sound.fx(['停一','停二','停三'][stopped++]);
        });
        if(id==='pair') Sound.fx('泄气');
        if(id==='coin') Sound.fx('金币');
      }
      state.spin=null;
      const gold=c.prizes[id]||0;
      if(id==='777' && !exit && !pending) {
        state.jackpot=true;
        Sound.fx('狂笑'); Sound.cue('头奖');
        await this.shower(d,gold);
        state.jackpot=false;
      }
      Game.gold+=gold;
      let detail=gold?'金币 +'+gold:'', item;
      if(id==='heart') {
        if(Game.hp===Game.maxHp) item='heal';
        else {
          detail='回血 +'+Math.min(c.heal,Game.maxHp-Game.hp);
          Game.hp=Math.min(Game.maxHp,Game.hp+c.heal);
        }
      }
      if(id==='skull') { Story.change(-c.sanity); detail+=' · 理智 −'+c.sanity; }
      if(id==='bomb') item=weapon;
      d.clear();
      message=[this.lines[id],item?Config.items.types[item].name:detail];
      d.say(...message);
      if(item) {
        d.el.close();
        Items.exchange(()=>{
          if(exit) return leave();
          d.el.showModal();
          buttons();
        },Config.items.types[item],pulls===1);
      } else if(exit) leave();
      else buttons();
    };
    if (saved?.id) return pull(saved);
    if (message) d.say(...message);
    buttons();
  },

  // 骨架、活手柄与逐个停下的滚筒。
  draw(c,s,t) {
    const {path,oval,at}=WitchArt.pen(c), gold='#ecb42c', black='#211f1b';
    const laugh=s.jackpot?Math.sin(t/40)*5:0;
    const coin=(x,y)=>{oval(x,y,17,18,gold);oval(x,y,12,13);path('M'+x+' '+(y-7)+'v14',3);};
    const skull=(x,y,k)=>at(x,y,k,()=>{
      path('M-35 12C-70 -61 65 -65 35 10L28 19L26 35Q0 49 -28 34L-29 19Z',4,'#fffdf5');
      for(const i of [-17,17]) oval(i,-5,10,12,black);
      path('M-4 10L0 3L4 10Z',2,black);
      if(s.jackpot) oval(0,25,21,13+laugh,black);
      else path(s.kick?'M-21 30Q0 13 21 30':'M-29 16Q0 36 29 16M-12 24V35M0 26V39M13 24V35',3);
    });
    path('M166 268L181 75Q310 38 437 77L451 267Z',5,'#f6f3e8');
    for(let i=0;i<4;i++) at(310,85+i*39,1,()=>{
      for(const sign of [-1,1]) at(0,0,1,()=>{
        c.scale(sign,1);
        path('M0 0Q175 -28 149 46Q145 53 138 44Q156 -9 0 14Z',3,'#fffdf5');
      });
    });
    skull(310,47+laugh,1);
    for(let i=0;i<9;i++) {
      if(s.jackpot) at(182+i*32,249,1,()=>path('M-14 0H14M0 -15V15M-11 -11L11 11M11 -11L-11 11',2),laugh*.12);
      oval(182+i*32,249,9,9,s.jackpot?'#fff':i===Math.floor(t/270)%9?'#fffdf5':'#99968d');
    }
    at(451,201,1,()=>{
      c.rotate(s.spin!=null?1.3*Math.max(0,1-s.spin/480):0);
      path('M0 8Q56 18 62 -4L70 -79Q94 -108 83 -119L74 -105Q80 -146 68 -143L61 -112Q59 -154 49 -140L50 -110Q35 -138 31 -124L44 -94L54 -78L39 -12L0 -16Z',4,'#fffdf5');
      path('M49 -91L66 -87M48 -2L55 -8',2);
    });
    s.faces.forEach((id,i)=>at(222+i*88,168,1,()=>{
      path('M-42 -53L41 -51L42 51L-42 54Z',4,'#fffdf5');
      c.clip(new Path2D('M-40 -50H40V50H-40Z'));
      const left=s.spin==null?0:Math.max(0,s.stop[i]-s.spin);
      const shift=left/85, icons=Object.keys(this.c.odds);
      for(let j=-1;j<=1;j++) at(0,(j-shift%1)*94,1,()=>{
        const face=left>85 || j?icons[(Math.floor(shift)+j+6+i)%5]:id;
        if(face==='777') {c.fillStyle='#c12822';c.font='bold 78px Georgia';c.fillText('7',-20,24);}
        if(face==='coin') at(0,0,1.55,()=>coin(0,0));
        if(face==='skull') skull(0,0,.73);
        if(face==='heart') path('M0 28C-63 -21 -18 -44 0 -19C18 -44 62 -22 0 28Z',4,black);
        if(face==='bomb') {oval(0,6,23,23,black);path('M0 -17Q0 -38 19 -30M24 -34L28 -40M29 -29H36',4);path('M-15 5L-11 -4',4,null,'white');}
      });
    }));
    if(s.kick) {coin(237,291);coin(354,288);oval(281,75+Math.floor(t/12)%37,3,6,black);}
    WitchArt.traveler(c,85,266,1.2,Game.story);
  },

  // 单画布复用金币精灵，最后一段只滚动显示，账面只在外层加一次。
  async shower(d,gold) {
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    canvas.className='rainCoins';
    canvas.width=innerWidth;canvas.height=innerHeight;
    d.el.append(canvas);
    const sprite=document.createElement('canvas'), g=sprite.getContext('2d');
    sprite.width=sprite.height=40;
    g.lineWidth=3;g.strokeStyle='#513510';
    const pen=WitchArt.pen(g);
    pen.oval(20,20,18,18,'#f6c533');pen.oval(20,20,13,13);pen.path('M20 12V28',4);
    const wallet=document.getElementById('gold'), to=wallet.getBoundingClientRect(), from=d.canvas.getBoundingClientRect();
    const x=from.left+from.width/2,y=from.top+from.height*.26;
    const coins=Array.from({length:this.c.coins},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
    d.el.onclick=()=>d.skip?.();
    d.canvas.animate({translate:['-2px 1px','3px -2px','0px']},{duration:90,iterations:12});
    document.querySelector('main').animate({translate:['-3px','3px','0px']},{duration:100,iterations:12});
    await d.animate(this.c.shower,(u,ms)=>{
      ctx.clearRect(0,0,innerWidth,innerHeight);
      for(const [a,b,h,r] of coins) {
        const t=(u-a*.27)*2.6;
        if(t<0) continue;
        const fly=Math.min(1,Math.max(0,(u-.69-b*.05)/.26))**2;
        const px=x+(b*innerWidth-x)*Math.min(1,t);
        const py=t<1?y+(innerHeight-y-22)*t-4*t*(1-t)*(h+.35)*innerHeight:
          innerHeight-22-r*90-Math.abs(Math.sin((t-1)*7))*innerHeight*.37*h*Math.exp(1-t);
        const size=(27+r*26)*(1-fly*.75), w=size*(.2+.8*Math.abs(Math.cos(ms/103+a*8)));
        ctx.drawImage(sprite,px+(to.left+12-px)*fly-w/2,py+(to.top+12-py)*fly-size/2,w,size);
      }
      wallet.lastChild.textContent=Game.gold+Math.round(gold*Math.max(0,(u-.74)/.26));
    });
    d.el.onclick=null;
    canvas.remove();
  }
};
