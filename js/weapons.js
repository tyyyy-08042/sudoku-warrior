const Weapons = {
  c: Config.weapons,
  seen: new Set(),

  // 调试参数只装入背包道具，不允许装入永久强化。
  debug(params) {
    const raw = params.get('items');
    const ids = raw === '1' ? Object.values(this.c.drops) : (raw || '').split(',');
    ids.slice(0,Game.slots.length).forEach((id,i)=>{
      if (Object.hasOwn(Config.items.types,id) || Config.items.advanced[id]?.base) Game.slots[i]=id;
    });
  },

  // 反弹盾可以带到下一关，新局清空。
  start() {
    this.aim = this.volley = null;
    TouchUI.end();
    this.until = this.fangs = this.heals = 0;
    WeaponArt.reset();
  },

  get stunned() { return Magic.now() < this.until; },

  // 只在成功入包时提示，替换取消不会记为已获得。
  learned(id,i) {
    const item = Config.items.types[id] || Config.items.advanced[id];
    if (Game.level<Config.feedback.dropsFrom) return;
    if (TouchUI.learn(i)) return;
    if (!item.weapon || this.seen.has(id)) return;
    this.seen.add(id);
    Tips.learn(document.getElementById('slots').children[i],item,Config.items.keys[i]);
  },

  // 在胜利快照前抽一次。归还动画尚未结束时，被偷的格子也算占用。
  rollDrop() {
    const {spec,level,slots}=Game, c=Config.rewards;
    if (level<Config.feedback.dropsFrom) { Game.misses=0; return; }
    if (spec.boss || spec.rule || spec.robbery || spec.witch || Magic.skipped ||
        spec.weaponPaid || spec.weaponReward!==undefined) return;
    const free=slots.filter((id,i)=>!id && Skills.stolen?.index!==i).length;
    const hard=Config.mode==='hard', pity=hard?Config.hard.pity:c.pity;
    const rate=(hard?Config.hard.drop:1)*c.rates[Config.chapter(level)-1]*(free===1?c.lastSlotFactor:1);
    const hit=free>0 && (Game.misses>=pity || Math.random()<rate);
    spec.weaponReward=hit ? (this.c.drops[Mobs.id] || 'bomb') : null;
    Game.misses=hit ? 0 : Math.min(pity,Game.misses+1);
  },

  async drop(done) {
    const id=Game.spec.weaponReward;
    const index=Game.slots.findIndex((item,i)=>!item && Skills.stolen?.index!==i);
    if (Game.level<Config.feedback.dropsFrom || !id || index<0) return;
    await WeaponArt.fly(id,index);
    BattleLog.gain();
    Game.slots[index]=id;
    Items.refresh();
    this.learned(id,index);
    done();
  },

  // 反弹盾不能重复架起。直接使用的道具无需棋盘目标。
  usable(id) {
    if (id==='reflect') return !this.reflect;
    return id==='steal' || id==='fang' || Skills.empty().length>0;
  },

  // 直接使用的武器立即生效，瞄准只预留原下标。
  use(slot,id) {
    const c=this.c;
    if (['reflect','fang','steal'].includes(id)) {
      BattleLog.use(id);
      Game.slots[slot]=null;
      if (id==='reflect') this.reflect=true;
      if (id==='fang') {
        this.fangs=c.fangHits;
        this.heals=c.healHits;
      }
      if (id==='steal') this.steal();
      WeaponArt.cast(id);
      return UI.refresh();
    }
    const kind=Config.items.advanced[id]?.base || id;
    const i=Skills.empty()[0];
    const digit=1+Array.from({length:Game.spec.size},(_,d)=>this.targets({kind:'aim',digit:d+1}).length>0).indexOf(true);
    this.aim={slot,id,kind,i,digit,column:false};
    WeaponArt.cursor(id);
    TouchUI.begin(this.aim);
    UI.syncSkills();
  },

  // 取消未落地的攻击，已经偷走的物品仍按原规则归还。
  steal() {
    Sound.fx('妙手');
    const seconds=this.c.stealSeconds;
    const now=Magic.now(), previous=Math.max(now,this.until);
    this.until=now+seconds*1000;
    if(Game.spec.witch) Witch.suspend(now,previous);
    if (Mobs.active) Mobs.end();
    Mobs.effect=Mobs.shield=null;
    if (Skills.cast?.id==='chain') for (const d of Skills.cast.targets) Skills.locks.delete(d);
    if (Skills.cast?.id==='steal' && Skills.stolen) Skills.stolen.grabbed=true;
    Skills.charge=Skills.cast=null;
    Skills.trails=[];
    SkillArt.clear();
    Anim.pushBack();
    Game.deadline+=seconds*1000;
    Game.seconds+=seconds;
    Items.floatTime(seconds);
    UI.syncSkills();
  },

  // 先抵挡再判胜，不经过公主分伤或装备盾。
  bounce() {
    Sound.fx('反弹盾');
    Hearts.block();
    this.reflect=false;
    const damage=Math.max(this.c.minimum,Math.ceil(Game.spec.initial*this.c.reflectRate));
    Game.damage=Math.min(damage,Game.monsterHp);
    BattleLog.damage('item',Game.damage);
    Game.monsterHp-=Game.damage;
    Anim.interrupt();
    WeaponArt.impact(Game.damage,true);
    Game.checkVictory();
    WeaponArt.total(Game.damage);
  },

  // 治疗次数独立消耗，满血也算一次。
  bite() {
    if (!this.fangs) return 1;
    this.fangs--;
    if (this.heals) {
      this.heals--;
      Sound.fx('獠牙');
      Hearts.full();
      Game.hp=Math.min(Game.maxHp,Game.hp+1);
    }
    WeaponArt.drain();
    return this.c.fangFactor;
  },

  // 预览与发射共用同一份边界、烧格和数量判定。
  targets(a) {
    const {kind,id,i,column,digit}=a, n=Game.spec.size, empty=Skills.empty();
    if (kind==='aim') return empty.filter(j=>Game.answer[j]===digit);
    if (kind==='bomb') return empty.filter(j=>Sudoku.box(j,Game.spec)===Sudoku.box(i,Game.spec));
    const row=empty.filter(j=>Math.floor(j/n)===Math.floor(i/n)).slice(0,this.c.arrowLimit);
    const col=empty.filter(j=>j%n===i%n).slice(0,this.c.arrowLimit);
    if (id!=='arrow2') return column ? col : row;
    return [...new Set(row.flatMap((j,k)=>[j,col[k]]).concat(col).filter(Number.isInteger))];
  },

  // 第一枚准星失效时允许重新选择。
  preview() {
    const a=this.aim;
    if (!a || (a.touch && !a.selected)) return;
    if (a.first && !this.targets({...a,digit:a.first}).length) a.first=null;
    // 准星只标出已经写在棋盘上的数字，不能提前泄露空格答案。
    const aiming=a.kind==='aim';
    const shown=d=>Game.board.flatMap((v,j)=>d && v===d ? [j] : []);
    const held=a.first ? shown(a.first) : [];
    const ready=a.digit!==a.first && this.targets(a).length;
    const cells=!ready ? [] : aiming ? shown(a.digit) : this.targets(a);
    WeaponArt.preview(a,cells,held);
    if (a.touch) TouchUI.update(a);
  },

  // 指针靠近格子的左右边选行，上下边选列。
  point(i,event,fire=false) {
    const a=this.aim;
    if (!a || Game.status!=='playing') return;
    a.i=i;
    if (a.kind==='aim') a.digit=Game.board[i];
    if (a.id==='arrow') {
      const r=event.currentTarget.getBoundingClientRect();
      a.column=Math.abs((event.clientY-r.y)/r.height-.5)>Math.abs((event.clientX-r.x)/r.width-.5);
    }
    this.preview();
    if (fire) this.fire();
  },

  // 数字键和按钮也可选中锁链下的数字。
  number(d,fire=false) {
    if (this.aim?.kind!=='aim' || Game.status!=='playing') return;
    this.aim.digit=d;
    this.preview();
    if (fire) this.fire();
  },

  // 方向键在数字或棋盘上循环，回车确认当前高亮范围。
  key(e) {
    const a=this.aim, n=Game.spec.size, k=e.key;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat && (k==='Escape' || k.toUpperCase()===Config.items.keys[a.slot])) return this.cancel();
    if (!e.repeat && k==='Enter') return this.fire();
    if (!e.repeat && /^[1-9]$/.test(k)) return this.number(+k,true);
    if (!k.startsWith('Arrow')) return;
    const delta=k==='ArrowUp'||k==='ArrowLeft' ? -1 : 1;
    if (a.kind==='aim') {
      for (let j=0;j<n;j++) {
        a.digit=(a.digit-1+delta+n)%n+1;
        if (a.first!==a.digit && this.targets(a).length) break;
      }
    } else {
      const x=a.i%n, y=Math.floor(a.i/n);
      a.column=k==='ArrowLeft'||k==='ArrowRight';
      a.i=a.column ? y*n+(x+n+delta)%n : (y+n+delta)%n*n+x;
    }
    this.preview();
  },

  // 取消时不动背包。
  cancel() {
    if (!this.aim) return;
    this.aim=null;
    WeaponArt.clear();
    TouchUI.end();
    UI.syncSkills();
  },

  // 点击时重新核验计时和目标。只剩一种数字时双重准星直接发射。
  fire() {
    Game.tick();
    const a=this.aim;
    if (Game.status!=='playing') return UI.refresh();
    if (!a || Game.slots[a.slot]!==a.id) return this.cancel();
    const cells=this.targets(a);
    if (!cells.length || a.first===a.digit) return;
    if (a.id==='aim2' && !a.first) {
      const other=Skills.empty().find(i=>Game.answer[i]!==a.digit);
      if (other!==undefined) {
        a.first=a.digit;
        return this.number(Game.answer[other]);
      }
    }
    if (a.first && !this.targets({...a,digit:a.first}).length) return this.preview();
    if (a.first) cells.unshift(...this.targets({...a,digit:a.first}));
    BattleLog.use(a.id);
    Game.slots[a.slot]=null;
    this.cancel();
    this.begin(a,cells);
  },

  // 在战斗时钟上暂停，已有怀表则在收招时平移怀表截止点。
  begin(a,cells) {
    Sound.fx(({bolt:'闪电大招',bomb:'炸弹',arrow:'穿云箭',aim:'锁定'})[a.kind]);
    const start=performance.now(), wall=Date.now();
    const f=this.volley={a,start,wall,watch:!!Magic.watch,total:0,next:start+this.c.windupMs,
      queue:cells.map(i=>({i,bolt:a.kind==='bolt'})),jump:a.id==='bomb2'};
    if (!Magic.pause) Magic.pause={start,wall};
    Game.status='weapon';
    Guide.clear();
    Anim.interrupt();
    if (a.kind==='bolt') WeaponArt.impact(Game.damage);
    if (a.kind==='bolt') this.critical(f,cells);
    else WeaponArt.launch(a,cells);
    UI.refresh();
  },

  // 手填触发的大招单独起手，武器中的大招插队结算。
  ultimate() {
    const cells=Combo.bolts();
    if (cells.length) this.begin({kind:'bolt'},cells);
  },

  // 第一宫打完再抽第二宫，避免跳进已经被闪电填满的宫。
  jump(f) {
    f.jump=false;
    const boxes=new Map();
    for (const i of Skills.empty()) boxes.set(Sudoku.box(i,Game.spec),i);
    boxes.delete(Sudoku.box(f.a.i,Game.spec));
    if (!boxes.size) return;
    const [i]=Skills.sample([...boxes.values()],1);
    const a={...f.a,i,from:f.a.i}, cells=this.targets(a);
    WeaponArt.launch(a,cells);
    f.queue=cells.map(i=>({i}));
    f.next+=this.c.windupMs;
  },

  // 单独延长武器动画上限，避免暴击挤压后续填格。
  critical(f,cells) {
    const c=Config.surge, desktop=!Config.phone.matches;
    const ms=desktop ? c.charge+c.burst+c.after : Config.feedback.critical;
    f.extra=(f.extra||0)+ms;
    f.cue={cells,desktop,ms,damage:Game.damage,at:performance.now()-f.start};
    f.next=Math.max(f.next,performance.now()+this.c.windupMs)+ms;
    if(Game.spec.chordCue){
      f.cue.chord=Game.spec.chordCue;
      delete Game.spec.chordCue;
      if(Resonance.effect)Resonance.effect.shared=true;
    }
    if (desktop) CriticalArt.begin();
    else Feedback.critical();
  },

  // 使用相对时间，暂停及读档仍沿用武器的时钟。
  advance(now) {
    const f=this.volley;
    if (!f) return;
    if (f.cue) {
      const age=now-f.start-f.cue.at, ms=f.cue.ms ?? Config.feedback.critical;
      if (age<ms) return;
      Game.startedAt+=ms;
      if (f.cue.desktop) {
        Combo.energize();
        CriticalArt.end();
      } else Feedback.finish();
      WeaponArt.launch({kind:'bolt'},f.cue.cells);
      delete f.cue;
    }
    const end=f.start+this.c.maxMs+(f.extra||0);
    while (f.queue.length && now>=Math.min(end,f.next)) {
      const {i,bolt}=f.queue.shift();
      if (Skills.open(i)) {
        Game.resolve(i,null,bolt?'bolt':'weapon');
        WeaponArt.write(i,bolt);
        WeaponArt.impact(Game.damage);
        f.total+=Game.damage;
        if (Game.status!=='weapon') break;
        // 两宫或双重准星叠加闪电时均匀压缩间隔，不把尾部命中挤在同一帧。
        const reserved=f.jump ? Game.spec.size : 0;
        const left=f.queue.length+reserved;
        const casts=Math.floor((Combo.count+left)/Combo.c.limit)+Number(Combo.pending);
        const budget=end-f.next-(Number(f.jump)+casts)*this.c.windupMs;
        f.next+=Math.min(this.c.stepMs,Math.max(0,budget)/Math.max(1,left+casts*Combo.c.bolts));
        if (Combo.pending) {
          const cells=Combo.bolts();
          if (cells.length) {
            Sound.fx('闪电大招');
            this.critical(f,cells);
            f.queue.unshift(...cells.map(i=>({i,bolt:true})));
            if (f.cue) { UI.refresh(); return; }
            f.next+=this.c.windupMs;
          }
        }
        UI.refresh();
      }
      if (!f.queue.length && f.jump) this.jump(f);
    }
    if (Game.status==='weapon' && f.queue.length) return;
    this.volley=null;
    WeaponArt.total(f.total);
    if (Game.status==='weapon') {
      if (f.watch) {
        // 与介绍页一致，单独补回武器动画，避免怀表结束时被时停上限截掉。
        const dt=performance.now()-f.start, wall=Date.now()-f.wall;
        Magic.offset+=dt;
        Magic.pause.start+=dt;
        Magic.pause.wall+=wall;
        Magic.watch+=wall;
        Game.deadline+=wall;
      }
      else Magic.resume();
      Game.status='playing';
    }
    UI.refresh();
  }
};

document.addEventListener('contextmenu',e=>{
  if (Weapons.aim && !Weapons.aim.touch) {
    e.preventDefault();
    Weapons.cancel();
  }
});
