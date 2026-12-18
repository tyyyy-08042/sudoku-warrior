const Witch = {
  c:Config.witch, key:'sudoku-warrior-witch-gift',
  lines:{
    candy:'甜吗？别问是用什么熬的。',
    gold:'她从自己嘴里拔下一颗金牙，拍在你手上。',
    bottle:'瓶子里的东西眨了眨眼。',
    hand:"咔嚓。她把你的左手扔进锅里。'剩下那只，会更有力气的。'",
    foot:"'你走得太快了。'她递给你一根木棍，和一袋金币。",
    eye:"'借我看看。'她把你的眼睛放进口袋。'过几天还你。'",
    shadow:'她把你的影子卷起来，夹在胳膊下面。你忽然觉得很轻。',
    death:"'哎呀。'她笑了，一颗牙都没有。'这一格，我等了很久。'"
  },
  // 直达事件保留关号，退出时按正常过关推进。
  boot(level) {
    const p=new URLSearchParams(location.search), id=p.get('event');
    if(p.get('queen')==='1') this.pending='queen';
    else if(p.get('witchfight')==='1') this.pending=true;
    else if(['slot','witch','werewolf'].includes(id)) this.direct=id;
    else if(p.get('gift')==='1') { UI.start(); return true; }
    else return false;
    UI.begin(level || (this.pending==='queen'?Config.lake.level:id==='slot'?1:this.c.first));
    return true;
  },
  openDirect() {
    const id=this.direct;
    this.direct=Game.forcedEvent=null;
    Game.status='won';
    Game.frozenPull=0;
    RandomEvents.show(id,()=>this.next());
  },
  next() { UI.start(Math.min(Config.lastLevel,Game.level+1),Game.hp); },

  // 片头只读，真正开局时才消费。调试礼物与正式存档隔离。
  hasGift() {
    if(new URLSearchParams(location.search).get('gift')==='1' && !this.used) return true;
    try { return Config.storage.getItem(this.key)==='1'; } catch { return false; }
  },
  reset(params) {
    Slot.forced=params?.get('slot');
    this.forced=params?.get('witch');
    this.done=null;
    if(params ? params.get('gift')==='1' : this.hasGift()) {
      if(!params) try { Config.storage.removeItem(this.key); } catch {}
      this.used=true;
      Game.gold+=this.c.gift;
      Game.slots[Math.max(0,Game.slots.indexOf(null))]=Slot.weapon();
    }
  },
  // 终点使用对应扇形的中心，避开边界。
  show(done,saved) {
    const d=WitchArt.panel('女巫的转盘',(Lake.fake()?'你身边那位……我们见过。':'')+'"来，转一下。"她的手指比你的剑还长。"放心，你身上多余的东西，还有很多。"');
    const state={angle:0};
    d.paint=t=>WitchArt.scene(d.ctx,state,t);
    const spin=async()=>{
      d.clear();
      const id=saved?.id||Slot.roll(this.c.odds,this.forced);
      const bottle=saved?.bottle||(id==='bottle'?Skills.sample(Object.keys(Config.relics.types).filter(k=>k!=='necklace'&&!Game.relics.has(k)),1)[0]:null);
      Save.step('wheel',{id,bottle});
      this.forced=null;
      const sector=WitchArt.sectors().find(v=>v.id===id);
      if (saved) state.angle=Math.PI*10-sector.mid;
      else {
        Sound.fx('嘎嘎');
        let tick=-1;
        await d.animate(this.c.spin,u=>{
          state.angle=(Math.PI*10-sector.mid)*(1-(1-u)**4);
          const n=Math.floor(state.angle*5);
          if(n!==tick) Sound.fx('转盘');
          tick=n;
        });
      }
      if(id==='death') return this.death(d,state,done,saved);
      const detail=this.apply(id,bottle);
      d.say(this.lines[id],detail);
      if(['hand','foot','eye','shadow'].includes(id)) {
        if(id==='hand'||id==='foot') Sound.fx('啪');
        state.cut=id;
        if (saved) state.fall=1;
        else await d.animate(this.c.limbMs,u=>state.fall=u);
      }
      if(id==='shadow') return this.magic(d,done);
      d.button('继续',()=>{d.close();done();});
    };
    if (saved) return spin();
    d.button('转一次',spin,'什么都可能发生');
    d.button('不转',()=>{
      Hearts.full();
      Game.hp=Math.min(Game.maxHp,Game.hp+this.c.heal);
      d.clear();
      Save.step('result',{items:[]});
      d.say('"真没意思。"她往你嘴里塞了一颗糖。糖是热的。','回 1 血');
      d.button('继续',()=>{d.close();done();});
    });
  },
  // 只动勇士的红心，永久强化走已有的封顶转换。
  apply(id,key) {
    const c=this.c,s=Game.story;
    if(id==='candy') {
      Game.upgrade(Config.items.advanced.heart);
      Game.hp=Game.maxHp;
      return '血量上限 '+Game.maxHp+' · 血量回满';
    }
    if(id==='gold'||id==='bottle') {
      if(id==='bottle') {
        if(key) { Relics.add(key);return Config.relics.types[key][0]; }
      }
      const n=id==='gold'?Math.max(c.goldMin,Math.min(c.goldMax,Game.gold)):c.fallback;
      Game.gold+=n;
      return '金币 +'+n;
    }
    s[id]=true;
    if(id==='shadow') { Story.change(-c.sanity); return '理智 −'+c.sanity; }
    const cost=Math.min(Game.hp-1,id==='eye'?c.eyeCost:c.cost);
    Game.hp-=cost;
    const loss=cost?'血量 −'+cost+' · ':'';
    if(id==='hand') {
      const item=Game.reward(Config.items.advanced.sword);
      Game.upgrade(item);
      return loss+item.name;
    }
    if(id==='foot') {
      Game.gold+=c.footGold;
      Game.bonus-=c.penalty;
      return loss+'金币 +'+c.footGold+' · 每关时间 −'+c.penalty+' 秒';
    }
    Game.baseCrit+=c.crit;
    s.eyeUntil=Game.level+c.levels;
    return loss+'暴击率 +20% · 接下来 3 关不高亮相同数字';
  },
  // 已有魔法时明确展示新旧物品，选择完毕再调用原事件回调。
  magic(d,done,id=Skills.sample(Object.keys(Config.magic.types),1)[0]) {
    const types=Config.magic.types;
    Save.step('witchMagic',id);
    const old=Magic.item;
    d.button(old?'换成'+types[id][0]:'收下'+types[id][0],()=>{
      Magic.item=id; d.close();done();
    },types[id][1]);
    if(old) d.button('放弃',()=>{d.close();done();},'保留'+types[old][0]);
  },
  // 黑格不可退出，取消死亡确认只回到二选一。
  async death(d,state,done,saved) {
    d.el.classList.add('blackWheel');
    d.say('');
    Sound.cue('静默'); Sound.fx('钟响');
    if (saved) state.zoom=1;
    else await d.animate(this.c.dark,()=>{});
    if (!saved) await d.animate(this.c.closeup,u=>state.zoom=u);
    const decide=()=>{
      d.clear();
      d.say(this.lines.death);
      d.button('和她决一死战',async()=>{
        d.clear();d.say('你拔出了剑。');
        await d.animate(this.c.closeup,()=>{});
        d.close();
        this.done=done;
        Sound.cue(null);
        this.pending=true;
        UI.begin(Game.level,Game.hp);
      });
      d.button('接受死亡',()=>{
        d.clear();d.say('你闭上了眼睛。','真的要死吗？');
        d.button('接受死亡',async()=>{
          d.clear();
          state.zoom=0;
          d.say("'乖孩子。'她往你的口袋里塞了点东西。'下一个你，会用得上的。'");
          if(!Game.debugRun) try {Config.storage.setItem(this.key,'1');} catch {}
          Game.spec.voluntary=true;
          Game.hp=0;
          Game.finish('lost');
          await d.animate(this.c.farewell,u=>state.sink=u);
          d.close();UI.showResult();
        });
        d.button('取消',decide);
      });
    };
    decide();
  },
  // 额外战斗复用 Boss 约束，不进入主线 Boss 奖励及成就。
  spec(level) {
    if(this.pending==='pack'){this.pending=false;return Pack.spec(level);}
    if(this.pending==='queen'){
      this.pending=false;
      const spec=Config.difficulty(Config.lake.boss);
      return {...spec,witch:true,queen:true,initial:Math.ceil(spec.initial*Config.lake.hp)};
    }
    this.pending=false;
    const [holes,ratio,time]=this.c.fights[Number(Config.chapter(level)>=3)];
    return {...Config.stages.at(-1),holes,initial:Math.ceil(holes*ratio),boss:true,witch:true,
      duration:()=>Config.scaleTime(time)};
  },
  start() {
    Skills.intro=0;
    this.clear();
    if(Game.spec.pack) return Pack.start();
    if(Game.spec.queen) return Queen.start();
    this.period=Config.mode==='easy'?this.c.easy:this.c.drain;
    this.due=Magic.now()+this.period;
    this.cast=Magic.now()+this.c.interval;
    this.turn=0;
    this.chewing=this.retreat=this.rim=null;
    WitchArt.attach();
  },
  clear() {
    this.pot=null;
    this.curse=this.fog=0;
    document.querySelectorAll('.brew,.witchFog,.shivering,.thorns').forEach(el=>el.classList.remove('brew','witchFog','shivering','thorns'));
    this.overlay?.remove();
    this.overlay=null;
  },
  cursed() { return this.curse>Magic.now(); },
  // 将冻结时长计入截止时间，重复使用只补新增的时间。
  suspend(now,previous) {
    if(Game.spec.pack || Game.spec.queen) return;
    const left=this.due-previous;
    if(previous===now && left<this.c.reach)
      this.retreat={start:now,amount:1-Math.max(0,left)/this.c.reach};
    this.due=Weapons.until+Math.max(0,left);
  },
  // 所有填格来源都重置掏心，只有目标格翻倍。
  correct(i) {
    if(Game.spec.pack) return 1;
    if(Game.spec.queen) return Queen.correct(Game.answer[i]);
    const now=Magic.now();
    if(!Weapons.stunned && this.due-now<this.c.reach) this.retreat={start:now,amount:1-(this.due-now)/this.c.reach};
    this.due=Math.max(now,Weapons.until)+this.period;
    if(this.pot?.i!==i) return 1;
    this.pot.el.classList.remove('brew');
    this.pot.el.animate({rotate:['0deg','120deg','0deg']},300);
    this.pot=null;
    return this.c.double;
  },
  // 反弹可能直接获胜。掏心可致死，毒锅留一血。
  hurt(drain) {
    if(Weapons.reflect) Weapons.bounce();
    else if(Game.shielded) {
      Game.hitPrincess=false;
      Anim.strike(false,Game.shielded--);
    }
    else {
      if(drain) Hearts.draining=true;
      Game.hp=Math.max(drain?0:1,Game.hp-1);
      if(!drain) document.getElementById('board').animate({translate:['-3px','3px','0px']},240);
      if(drain) {
        Game.monsterHp=Math.min(Game.spec.initial,Game.monsterHp+1);
        this.chewing=Magic.now();
        Sound.fx('咀嚼');
      }
      if(!Game.hp) Game.finish('lost');
    }
    if(Game.status==='playing') UI.refresh();
    Hearts.draining=false;
  },
  // 使用战斗时钟，时停、武器和复活动画不消耗技能时间。
  tick() {
    if(Game.spec.pack) return Pack.tick();
    if(Game.spec.queen) return Queen.tick();
    const now=Magic.now(), c=this.c, board=document.getElementById('board');
    while(!Weapons.stunned && now>=this.due) {
      this.due+=this.period;
      this.hurt(true);
      if(Game.status!=='playing') return;
    }
    if(this.pot && now>=this.pot.end) {
      const burst=document.createElement('span');
      burst.className='brewBurst';
      burst.textContent='✹';
      this.pot.el.append(burst);
      burst.animate({transform:['scale(.4)','scale(1.8)'],opacity:[1,0]},380).onfinish=()=>burst.remove();
      this.pot.el.classList.remove('brew');
      this.pot=null;
      this.hurt(false);
      if(Game.status!=='playing') return;
    }
    if(this.fog && now>=this.fog) {
      board.querySelectorAll('.witchFog').forEach(el=>el.classList.remove('witchFog'));
      this.fog=0;
    }
    board.classList.toggle('thorns',this.cursed());
    if(now<this.cast || Weapons.stunned) return;
    this.cast=now+c.interval;
    switch(this.turn++%3) {
      case 0: {
        const [move]=Skills.sample(Sudoku.findable(Game.board,Game.spec),1);
        if(!move) break;
        const el=board.children[move.i];
        el.classList.add('brew');
        this.pot={el,i:move.i,end:now+c.pot};
        break;
      }
      case 1: {
        const box=Math.floor(Math.random()*9);
        Array.from(board.children).forEach((el,i)=>{
          if(Sudoku.box(i,Game.spec)===box) el.classList.add('witchFog');
        });
        this.fog=now+c.effect;
        break;
      }
      case 2:
        this.curse=now+c.effect;
        board.classList.add('thorns');
    }
  },
  // 胜利动画只结算一次。
  win() {
    if(Game.spec.paid) return;
    Game.spec.paid=true;
    if(Game.spec.pack) return Pack.win(this.done||(()=>this.next()));
    if(Game.spec.queen) return Queen.win(this.done||(()=>this.next()));
    Game.gold+=this.c.loot;
    const d=WitchArt.panel('女巫的转盘',"'终于……轮到我休息了。'");
    const won={won:true};
    d.paint=t=>WitchArt.scene(d.ctx,won,t);
    d.say("'终于……轮到我休息了。'",'金币 +'+this.c.loot);
    const done=this.done;
    this.done=null;
    this.magic(d,done||(()=>this.next()));
  }
};
