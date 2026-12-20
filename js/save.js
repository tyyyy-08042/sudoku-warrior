const Save = {
  debug: Config.simulateTouch || ['ferry','difficulty','level', 'time', 'combo', 'items', 'challenge', 'sword', 'skills', 'crit', 'gear', 'event', 'sanity', 'story', 'diary', 'mob', 'mobs', 'magic', 'gold', 'shop', 'rob', 'relic', 'dice', 'ending', 'achievement','slot','witch','witchfight','queen','gift'].some(key => new URLSearchParams(location.search).has(key)),
  key:'sudoku-warrior-run', version:'0.9.4', last:0,
  stages:'ferry battle won cards picked magic story random drop result shop gate chapter spin slot wheel witchMagic roomPrize build'.split(' '),

  // 只拷贝逻辑数据，不把画布、计时器、回调和动画写入进度。
  fields(obj,keys) {
    return Object.fromEntries(keys.split(' ').map(k=>[k,obj[k]]));
  },

  inBattle() {
    return ['playing','weapon','magic','rolling'].includes(Game.status);
  },

  // 校验整份快照，缺字段、损坏或旧版一律回到普通封面。
  checksum(s) {
    let n=0;
    for (let i=0;i<s.length;i++) n=(Math.imul(n,31)+s.charCodeAt(i))|0;
    return n;
  },
  read() {
    if (this.debug) return;
    try {
      const {data,check}=JSON.parse(Config.storage.getItem(this.key));
      if (data.version!==this.version || this.checksum(JSON.stringify(data))!==check) return;
      const g=data.game;
      if (!this.stages.includes(data.stage) || !Object.hasOwn(Config.modes,data.mode) ||
          !Number.isInteger(g.level) || g.level<1 || g.level>Config.lastLevel || !(g.hp>0) ||
          g.board.length!==g.spec.size**2 || g.answer.length!==g.board.length ||
          !g.route.levels || !g.story || !Array.isArray(g.slots) || ![Config.items.slots,Config.items.keys.length].includes(g.slots.length)) return;
      g.misses ??= 0;
      // 旧档的两级强化分别是 2 和 3，按原等级迁移。
      if (!g.route.balanceVersion) {
        g.sword=Math.min(Config.swordCap,Config.sword+(g.sword-1)*Config.items.advanced.sword.amount);
        g.route.balanceVersion=1;
      }
      Pace.restore(data);
      return data;
    } catch {}
  },

  // 过场动画只更新耗时，不能把半结算的状态混入上一份快照。
  flush() {
    if (!this.data || this.debug || Game.debugRun) return;
    const data=this.data;
    data.elapsed=Math.max(0,(Magic.lesson?.wall??Date.now())-Game.startedAt);
    try {
      Config.storage.setItem(this.key,JSON.stringify({data,check:this.checksum(JSON.stringify(data))}));
    } catch {}
  },
  remove() {
    this.data=null;
    document.getElementById('summary').hidden=document.getElementById('restart').hidden=true;
    document.getElementById('start').textContent='开始闯关';
    if (!this.debug && !Game.debugRun) try {Config.storage.removeItem(this.key);} catch {}
  },

  // 战斗时钟保留原坐标，刷新后用 offset 将所有技能对齐到同一时刻。
  step(stage,arg=null) {
    if (this.debug || Game.debugRun || this.loading || !Game.startedAt ||
        (stage!=='ferry' && ['lost','cleared','start'].includes(Game.status))) return;
    const f=this.fields, wall=Magic.lesson?.wall??Date.now(), now=Magic.lesson?.start??performance.now();
    const game=f(Game,'level misses pace boltShown hp maxHp healthBonus gold sword bonus baseCrit shielded story gear slots route newBest comboSeeded board answer remaining monsterHp seconds status frozenPull');
    const {coins,weaponFlight,...spec}=Game.spec;
    game.spec=spec;
    const skills=f(Skills,'names queue waves stolen intro ready');
    if (Skills.charge) skills.queue=[Skills.charge.id,...skills.queue];
    const shop=f(Shop,'stock free percent pawned line refreshes');
    if (Shop.puzzle) shop.percent=Shop.c.markup;
    const data={version:this.version,stage,arg,game,mode:Config.mode,
      clock:Magic.now(),left:Game.deadline-Magic.wall(),skills,shop,
      watch:Magic.watch?Math.max(0,Magic.watch-(Weapons.volley?.wall??wall)):0,
      magic:f(Magic,'item skipped cast'), volley:Weapons.volley, frame:now,
      combo:f(Combo,'count pending until'), weapons:f(Weapons,'reflect until fangs heals'),
      seen:[...Weapons.seen],relics:[...Game.relics],history:[...Relics.history],
      relic:f(Relics,'mask used erased count value'), stats:f(Achievements,'bought challenges'),
      roster:[...Mobs.roster], lessons:[...Mobs.seen],
      mob:f(Mobs,'id half lastShield bites steals cooldown due shield blocks'), active:!!Mobs.active,
      guide:{uses:Guide.uses,active:Guide.active,age:now-Guide.since},
      witch:f(Witch,'period due cast turn curse'),rob:f(Robbery,'pool due last weakUntil'),
      storyStart:StoryArt.started};
    this.data=JSON.parse(JSON.stringify(data,(key,value)=>key==='pen'?undefined:value));
    this.flush();
  },

  // 选中照片等长演出时记住按钮，演出结束后由结果步骤替换。
  choice(i) {
    if (!this.data?.arg || typeof this.data.arg!=='object') return;
    this.data.arg.choice=i;
    this.flush();
  },
  battle() {
    this.last=Date.now();
    if (this.inBattle() || (Game.status==='learning' && Magic.lesson)) this.step('battle');
  },
  finish(status) {
    if (status==='won') return this.step('won');
    if (Game.debugRun || this.debug) return;
    const {events,early}=Game.route;
    try {Config.storage.setItem('warrior-previous',JSON.stringify({events,early}));} catch {}
    this.remove();
  },

  // 道具逐件出队。背包满时，保留正在等待玩家处理的那一件。
  collect(items,done,princess=false,gift=true) {
    if (!items.length) return done();
    this.step('result',{items,princess,gift});
    const item=Config.items.types[items[0]]||Config.items.advanced[items[0]];
    Items.exchange(()=>this.collect(items.slice(1),done,princess,gift),item,gift);
  },

  // 重新建立配置对象引用、集合和战斗界面，避免重置本关已用次数。
  restore(d) {
    UI.stop();
    this.loading=true;
    Config.mode=d.mode;
    Object.assign(Game,d.game,{debugRun:false,startedAt:Date.now()-d.elapsed,deadline:Date.now()+d.left,relics:new Set(d.relics)});
    BattleLog.resume();
    const gear=(k,item)=>Config.gear[k].find(v=>v.name===item?.name)||null;
    for (const k of Gear.slots) Game.gear[k]=gear(k,Game.gear[k]);
    Object.assign(Shop,{refreshes:0},d.shop,{done:()=>Shop.limited?Events.afterReward(()=>this.next()):this.next()});
    for (const g of Shop.stock||[]) if (g.kind==='gear') g.item=gear(g.id,g.item);
    Object.assign(Achievements,d.stats);
    Relics.start();
    Object.assign(Relics,d.relic,{history:new Set(d.history)});
    // 特效数组由新关卡建立，读档时也要补上，否则逐帧绘制会中断。
    WeaponArt.reset();
    Princess.reset();
    Witch.clear();
    Object.assign(Weapons,d.weapons,{seen:new Set(d.seen),aim:null,volley:null});
    Object.assign(Combo,{until:0},d.combo);
    Object.assign(Mobs,d.mob,{roster:new Map(d.roster),seen:new Set(d.lessons)});
    Mobs.due??=Infinity;
    if (d.active) Mobs.end();
    Object.assign(Skills,d.skills,{trails:[],breaks:[],charge:null,cast:null});
    if (Skills.stolen) Skills.stolen.grabbed=true;
    Object.assign(Robbery,d.rob);
    Object.assign(Witch,d.witch);
    if(Game.spec.queen && d.stage==='battle') Queen.restore();
    else if (Game.spec.witch && !Game.spec.pack && d.stage==='battle') WitchArt.attach();
    StoryArt.started=d.storyStart;
    Object.assign(Guide,{uses:d.guide.uses,active:d.guide.active,since:performance.now()-d.guide.age});
    const now=performance.now(), wall=Date.now(), dt=now-d.frame;
    Object.assign(Magic,d.magic,{offset:now-d.clock,watch:null,pause:null});
    if (d.watch || ['weapon','magic'].includes(Game.status)) {
      Magic.pause={start:now,wall};
      if (d.watch) Magic.watch=wall+d.watch;
    } else Relics.mask=false;
    if (Game.status==='weapon') {
      const v=Weapons.volley=d.volley;
      v.start+=dt;
      v.next+=dt;
      v.wall=wall;
    }
    if (Magic.cast) Magic.cast.start+=dt;
    const status=Game.status;
    if (status==='learning'||status==='rolling') Game.status='playing';
    if (d.stage!=='battle') {
      Game.status='won';
      if (Skills.stolen) {
        Game.slots[Skills.stolen.index]=Skills.stolen.item;
        Skills.stolen=null;
      }
    }
    UI.begin(null,null,null,status);
    this.loading=false;
    if (d.stage==='battle') {
      if (status==='rolling') Relics.resolve(d.relic.value);
      Game.tick();
      UI.refresh();
    } else this.dispatch(d);
  },

  // 共享正常流程的出口，挑战完成后直接进下一章。
  next() {
    if (Game.level%Config.chapterSize===0 && !Game.spec.rule) return UI.gate();
    UI.start(Game.level+1,Game.hp);
  },
  dispatch({stage,arg}) {
    const next=Lake.after(()=>this.next()), key=Game.route.levels[Game.level];
    const proceed=()=>key?StoryEvents.show(key,next):next();
    const dialog=document.querySelector('dialog');
    const choice=arg?.choice;
    switch(stage) {
      case 'roomPrize': return Dungeon.reward(next);
      case 'won':
        if (Magic.skipped) return Events.afterReward(next);
        return Shop.reward(()=>UI.showResult());
      case 'cards': return UI.showResult(arg);
      case 'picked':
        if (!arg) return next();
        // 普通奖励已入包，继续下一轮。
      case 'magic':
        dialog.classList.add('reward');
        Magic.offer(dialog,stage==='magic'?arg:undefined);
        return dialog.show();
      case 'build': return Builds.offer(false,()=>Events.drop(proceed),arg);
      case 'drop':
        arg.item=Config.gear[arg.slot].find(item=>item.name===arg.item.name);
        Events.drop(Game.spec.boss?proceed:next,arg);
        break;
      case 'story': StoryEvents.show(arg.key,next); break;
      case 'random': Events.random(arg.id,next,arg.wall); break;
      case 'result': return this.collect(arg.items,arg.princess?proceed:next,arg.princess,arg.gift);
      case 'ferry': return Ferry.open(arg);
      case 'shop': return ShopArt.render();
      case 'gate': return UI.gate(arg);
      case 'chapter': return UI.start(arg,Game.hp);
      case 'spin': case 'slot': return Slot.show(next,arg);
      case 'wheel': return Witch.show(next,arg);
      case 'witchMagic': {
        const d=WitchArt.panel('女巫的转盘',Game.spec.witch?"'终于……轮到我休息了。'":Witch.lines.shadow);
        d.paint=t=>WitchArt.scene(d.ctx,{won:!!Game.spec.witch,angle:0},t);
        return Witch.magic(d,next,arg);
      }
    }
    if (choice!=null) document.querySelectorAll('.road[open] button')[choice]?.click();
  },

  // 复用介绍页冻结时钟，同时暂停仍在运行的骰子与界面动画。
  pause() {
    if (!this.inBattle() || Magic.lesson) return;
    Game.tick();
    if (!this.inBattle()) return UI.refresh();
    const clock=Magic.lesson={start:performance.now(),wall:Date.now()};
    this.battle();
    const animations=document.getAnimations().filter(a=>a.playState==='running');
    animations.forEach(a=>a.pause());
    this.panel(false,()=>{
      const dt=performance.now()-clock.start;
      if (Magic.cast) Magic.cast.start+=dt;
      if (Weapons.volley) {
        Weapons.volley.start+=dt;
        Weapons.volley.next+=dt;
        Weapons.volley.wall+=Date.now()-clock.wall;
      }
      Help.unfreeze(clock);
      animations.forEach(a=>{if(a.playState==='paused') a.play();});
    });
  },
  panel(ready,done) {
    const el=document.getElementById('rest');
    el.querySelector('h2').textContent=ready?'准备好了吗？':'已暂停';
    document.getElementById('home').hidden=ready;
    el.oncancel=e=>e.preventDefault();
    document.getElementById('resume').onclick=()=>{
      el.close();
      done();
    };
    BattleLog.attach(el,ready);
    el.showModal();
  },

  // 页面隐藏时只冻结战斗。选奖励期间继续累计游玩时间。
  init() {
    const get=id=>document.getElementById(id);
    const saved=this.read();
    if (saved) {
      const {level,hp,gold}=saved.game;
      get('start').textContent='继续闯关';
      get('summary').hidden=get('restart').hidden=false;
      get('summary').textContent='第 '+Config.chapter(level)+' 章 · '+level+'/'+Config.lastLevel+' · ♥'+hp+' · 金币 '+gold;
    }
    get('start').onclick=()=>{
      if (saved && get('restart').hidden===false) return this.panel(true,()=>this.restore(saved));
      UI.start();
    };
    get('restart').onclick=()=>{
      if (!confirm('现在的进度会丢失。')) return;
      this.remove();
      UI.start();
    };
    get('pause').onclick=()=>this.pause();
    get('home').onclick=()=>{
      this.flush();
      UI.stop();
      // 让浏览器销毁本局的所有异步动画、事件监听器与定时器。
      if (this.debug) location.replace(location.href.split('?')[0]);
      else location.reload();
    };
    const leave=()=>{
      if (this.inBattle() && !Magic.lesson) this.pause();
      this.flush();
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden) leave();});
    window.addEventListener('pagehide',leave);
  }
};
