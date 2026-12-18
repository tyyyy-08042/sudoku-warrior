const Lake = {
  fake(){return Game.story.princess==='救了' && Game.story.fake;},
  after(done){
    return ()=>Game.level===Config.lake.level && !Game.story.lake && !Game.spec.rule ? this.show(done) : done();
  },
  twins(done){
    const d=WitchArt.panel('公主','两个一模一样的公主都在喊：“带我走……求你了。”');
    const icon=document.createElement('canvas');
    icon.width=icon.height=160;
    StoryArt.icon(icon,'princess');
    d.paint=()=>d.ctx.drawImage(icon,160,0,320,320);
    for(const side of ['左边的','右边的']) d.button(side,()=>{
      Game.story.fake=Math.random()<Config.lake.fakeChance;
      d.close();
      StoryEvents.show('princess',done,true);
    });
  },
  mirror(canvas){
    const c=canvas.getContext('2d'), {path,oval}=WitchArt.pen(c);
    oval(80,70,60,66,'#ccc');
    oval(80,70,54,60,'#eee');
    path('M73 136L70 156H90L87 136Z',3,'white');
    oval(98,57,23,23,'white');
    path('M80 41L75 23L90 30L98 16L105 30L120 25L115 41Z',2,'white');
    for(const x of [89,106]) oval(x,53,5,7,'black');
    path('M76 57Q98 75 120 56Q99 91 76 57',1,'#111');
    oval(66,89,30,30,'white');
    path('M37 80L93 70M38 75L88 65M38 78L24 67L32 80L22 91L37 84M58 87V92M78 87V92',3);
    path('M57 15L72 42L64 54L76 65L71 101L90 129M71 101L48 103L39 113',1);
  },
  sword(){Gear.equip('weapon',Config.gear.weapon.at(-1));},
  show(done){
    const s=Game.story, c=Config.lake;
    Save.step('story',{key:'lake'});
    const d=WitchArt.panel('湖中仙子',"你的剑滑进了湖里。水面亮起，一位仙子捧着三把剑浮了上来：金的、银的，还有你那把旧的。'你掉的，是哪一把？'");
    const {at,path,oval}=WitchArt.pen(d.ctx);
    let split=0;
    d.paint=t=>{
      const g=d.ctx;
      g.fillStyle='#deded9';g.fillRect(0,188,640,132);
      for(let i=0;i<12;i++) at(39+i*49,222+i*37%85,.77,()=>{
        g.globalAlpha=.24;
        oval(0,0,14,14);
        path('M-13 -5L12 3M-8 -10L-16 -23L-8 -18L-4 -28L-2 -9M12 0L50 0L74 13M50 0L73 -8M26 0L41 -15M26 0L40 9',3);
      },Math.sin(i*12)*.5);
      for(let i=0;i<23;i++)at(i*113%605,190+i*41%115,1,()=>path('M0 0q20 3 43 0',1),0);
      at(320,192+Math.sin(t/590)*3,1.75,()=>{
        Queen.figure(g,split);
        for(const i of [-1,0,1])at(i*30,-13,1,()=>{
          path('M0 10V-5M-9 0H9M-4 -3V-45L0 -55L4 -45V-3Z',2,['#eaba36','#d5d8dd','#968376'][i+1]);
        },i*.75);
      });
      oval(320,194,107,5,'#efefec');
    };
    const choose=async id=>{
      d.clear();
      s.lake=id;
      if(id==='gold'){
        d.say('贪心的孩子。');
        await d.animate(c.transform,u=>split=u);
        d.close();
        Witch.done=done;
        Witch.pending='queen';
        return UI.begin(Game.level,Game.hp);
      }
      if(id==='old'){
        this.sword();
        const delta=Story.change(c.sanity);
        d.say('诚实的孩子。三把都给你。','湖中金剑 · 理智 +'+delta);
      }else if(Gear.full('weapon')){
        Game.gold+=c.silver;
        d.say('……也行吧。','金币 +'+c.silver);
      }else{
        Gear.equip('weapon',Config.gear.weapon[Config.gear.weapon.indexOf(Game.gear.weapon)+1]);
        d.say('……也行吧。',Game.gear.weapon.name);
      }
      Save.step('result',{items:[]});
      d.button('继续',()=>{d.close();done();});
    };
    ['旧的','银的','金的'].forEach((label,i)=>d.button(label,()=>choose(['old','silver','gold'][i])));
    if(s.princess==='救了') d.button('问问公主',()=>{
      s.asked=true;
      Save.step('story',{key:'lake'});
      d.say(this.fake()?'拿金的呀，金的多好看。':'说实话，拿你自己的那把剑。');
    });
  },
  wolf(done,saved){ Camp.show(done,saved); }
};

// 女王的计时与锁定列表放在本场 spec 内，读档时重建绘图用的 Map。
const Queen={
  c:Config.lake,
  puzzle(spec){
    // 即使没有任何偶数提示，连续推理奇数也足够解开全部初始锁。
    const quota=this.c.need*(this.c.even.length+1);
    for(;;){
      const p=Sudoku.create(spec);
      // 将空格较多的五组随机映射到奇数，预留一次回锁的解锁空间。
      const digits=Array.from({length:spec.size},(_,i)=>i+1);
      const counts=digits.map(()=>0);
      p.answer.forEach((d,i)=>{if(!p.board[i])counts[d-1]++;});
      const order=digits.slice().sort((a,b)=>counts[b-1]-counts[a-1]);
      const mapping=[...Skills.sample(digits.filter(d=>d%2),spec.size),...Skills.sample([...this.c.even],spec.size)];
      const rename=d=>d && mapping[order.indexOf(d)];
      p.answer=p.answer.map(rename);
      p.board=p.board.map(rename);
      const copy=p.board.slice();
      let n=0;
      while(n<quota){
        const moves=Sudoku.findable(copy,spec).filter(m=>m.digit%2);
        if(!moves.length) break;
        for(const m of moves) copy[m.i]=m.digit;
        n+=moves.length;
      }
      if(n>=quota && this.c.even.every(d=>p.answer.some((v,i)=>v===d&&!p.board[i]))) return p;
    }
  },
  start(){
    Game.spec.chains={locked:[...this.c.even],count:0,next:Magic.now()+this.c.period};
    this.restore();
    Sound.fx('锁链');
  },
  restore(){
    Skills.locks=new Map(Game.spec.chains.locked.map(d=>[d,Infinity]));
  },
  correct(d){
    const a=Game.spec.chains;
    if(d%2){
      if(a.locked.length && ++a.count>=this.c.need){
        a.count=0;
        const [key]=Skills.sample(a.locked,1);
        Skills.locks.delete(key);
        Skills.breaks.push({key,end:Magic.now()});
        Sound.fx('盾碎');
        UI.syncSkills();
      }
    }else if(a.target){
      a.target=null;
      Mobs.feedback('打断！');
    }
    return 1;
  },
  tick(){
    const a=Game.spec.chains, now=Magic.now();
    if(Weapons.stunned) return;
    if(a.target && now>=a.end){
      a.locked.push(a.target);
      Skills.locks.set(a.target,Infinity);
      a.target=null;
      Sound.fx('锁链');
      UI.syncSkills();
    }
    if(now<a.next || a.target) return;
    a.next=now+this.c.period;
    // 不把最后能解开的格子封死。
    const odds=Game.answer.filter((d,i)=>d%2&&!Game.board[i]).length;
    if(odds+a.count<(a.locked.length+1)*this.c.need)return;
    [a.target]=Skills.sample(this.c.even.filter(d=>!Skills.locks.has(d)&&!Game.completed(d)),1);
    a.end=now+this.c.warning;
  },
  win(done){
    Lake.sword();
    Game.gold+=this.c.prize;
    Witch.done=null;
    Save.step('result',{items:[]});
    const d=WitchArt.panel('暗黑女王','湖中金剑 · 金币 +'+this.c.prize);
    d.paint=()=>WitchArt.pen(d.ctx).at(25,14,2,()=>GearArt.blade(d.ctx,Game.gear.weapon,0,(p,w)=>WitchArt.pen(d.ctx).path(p,w)));
    d.button('继续',()=>{d.close();done();});
  },
  figure(c,u){
    const {path,oval,at}=WitchArt.pen(c), dark='#211f1b';
    path('M-23 -58Q-40 -17 -58 -4Q-20 2 0 -19Q29 1 57 -6Q33 -22 22 -60Z',2,u>.5?dark:'#ccc');
    path('M0 -56L-32 -2Q0 6 32 -2Z',3,u>.5?dark:'white');
    path('M-54 -46L-24 -25L0 -41L27 -25L52 -46',5);
    oval(0,-64,26,25,'#fffefa');
    path('M-20 -81L-27 -97L-10 -89L0 -105L10 -89L27 -97L20 -81Z',2,'#d8c184');
    for(const x of [-1,1]){
      oval(x*10,-65,2+u*5,3+u*4,dark);
      if(u)at(x*19,-78,u,()=>{
        c.scale(x,1);path('M-5 2Q24 -12 25 -37Q35 -6 5 9Z',2,dark);
      });
    }
    at(0,-55,1+u*2,()=>path('M-8 -1Q0 4 8 -1Q0 7 -8 -1',1,dark));
    if(u)path('M2 -80L-3 -71L4 -62L-2 -56',u*2);
  },
  draw(c,s){
    SkillArt.anchor(c,s,true);
    WitchArt.pen(c).at(390,121+Math.sin(s.now/360)*2,.94,()=>this.figure(c,1));
  },
  overlay(ctx,s,ink){
    const a=Game.spec.chains;
    if(a?.target && Game.status==='playing'){
      ctx.save();
      ctx.fillStyle='#b22725';ctx.font='bold 16px sans-serif';ctx.textAlign='center';
      ctx.fillText('即将锁住 '+a.target+' · '+Math.max(0,Math.ceil((a.end-s.now)/1000))+' 秒',235,24);
      ctx.fillText('填对任意偶数打断',235,45);
      ctx.restore();
    }
    if(Mobs.effect?.name==='打断！'){
      const t=(s.now-Mobs.effect.start)/Config.mobs.effectMs;
      if(t<1)MobArt.effects(ctx,{...s,t,fx:'打断！'},ink);
    }
  }
};
