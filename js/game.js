const Game = {
  story: Story.fresh(),
  status: 'start',
  get gold(){ return this.coinsHeld ?? 0; },
  set gold(value){
    const log=this.route?.report;
    if(log && !log.closed && !Save.loading){
      const delta=value-this.gold;
      if(delta>0) log.income+=delta;
      else log.spent-=delta;
    }
    this.coinsHeld=value;
  },
  best: 0,
  fastest: null,
  fastestKey: 'sudoku-warrior-fastest-v3',
  recordKey: 'sudoku-warrior-best-v3',

  // 禁用本地存储时，仍可在本页面内记分。
  readBest() {
    try {
      const value = Number(Config.storage.getItem(this.recordKey));
      if (Number.isSafeInteger(value) && value > this.best) this.best = Math.min(value, Config.lastLevel);
      const time = Config.storage.getItem(this.fastestKey);
      const seconds = Number(time);
      if (time && Number.isSafeInteger(seconds) && seconds >= 0 &&
          (this.fastest === null || seconds < this.fastest)) this.fastest = seconds;
    } catch {}
  },

  // 调试开局整局跳过，阵亡后重新开始恢复正常记分。
  record(level) {
    this.readBest();
    if (this.debugRun || level <= this.best) return;
    this.best = level;
    this.newBest = true;
    try { Config.storage.setItem(this.recordKey, String(level)); } catch {}
  },
  // 最后一刀命中时锁定总用时，选道具和过关动画期间不暂停。
  complete() {
    this.elapsed = Math.max(0, Math.floor((Date.now() - this.startedAt) / 1000));
    this.readBest();
    this.newBest = !this.debugRun && (this.fastest === null || this.elapsed < this.fastest);
    if (!this.newBest) return;
    this.fastest = this.elapsed;
    try { Config.storage.setItem(this.fastestKey, String(this.elapsed)); } catch {}
  },

  slots: Array(Config.items.slots).fill(null),
  shielded: 0,
  sword: Config.sword,

  // 本局强化独立于道具栏，阵亡后清除。
  resetBoosts() {
    this.maxHp = Config.maxHp;
    this.baseCrit = Config.crit.rate;
    this.sword = Config.sword;
    this.bonus = this.shielded = 0;
  },

  // 所有剑强化都经过同一处转换，预览与结算共用。
  reward(item) {
    return item.stat === 'sword' && this.sword >= Config.swordCap ? Config.items.advanced.clock : item;
  },

  // 上限已满时仍可获得回血效果。
  upgrade(item) {
    const { stat, amount } = this.reward(item);
    if (stat !== 'maxHp') this[stat] += amount;
    else {
      const capped = this.maxHp + this.story.princessMax === Config.challenge.hpCap;
      this.healthBonus += amount;
      this.story.healthCeiling = Math.min(Config.challenge.hpCap, this.story.healthCeiling + amount);
      Gear.updateHealth();
      if (capped) this.hp = Math.min(this.maxHp, this.hp + amount);
    }
  },

  // 新局重置血量，正常过关只更新题目和截止时间。
  start(level = Config.firstLevel, hp = Config.maxHp, rule, starter) {
    if (this.status !== 'won') {
      const params = new URLSearchParams(location.search);
      this.debugRun = Save.debug; // 调试页重开也隔离存档。
      Achievements.reset();
      Magic.item = null;
      Magic.debug = this.debugRun && params.get('magic');
      Mobs.begin(this.debugRun ? params : null);
      Diary.begin(this.debugRun && params.get('diary') === 'reset');
      this.startedAt = Date.now();
      this.newBest = false;
      this.misses = 0;
      this.pace = {...Config.pace.initial};
      this.boltShown = false;
      this.slots = Array(Config.items.slots).fill(null);
      if (this.debugRun) Weapons.debug(params);
      Weapons.seen.clear();
      Weapons.reflect = this.comboSeeded = false;
      this.resetBoosts();
      this.lostGear = null;
      this.hp = hp;
      this.story = Story.fresh();
      Shop.reset(this.debugRun ? params : null);
      Gear.reset(this.debugRun ? params : null);
      if(starter)Relics.add(starter);
      BattleLog.reset();
      if (this.debugRun) Story.debug(params);
      Witch.reset(this.debugRun ? params : null);
      hp = this.hp;
      const sword = Number(params.get('sword'));
      if (this.debugRun && Number.isSafeInteger(sword) && sword > 0) this.sword = Math.min(sword, Config.swordCap);
    }
    const spec = Witch.pending ? Witch.spec(level) : Robbery.pending ? Robbery.spec(level) : Config.difficulty(level, rule);
    if (!spec.rule && !spec.robbery && !spec.witch && level>this.story.eyeUntil) this.story.eye=false;
    const time = this.debugRun && Number(new URLSearchParams(location.search).get('time'));
    const puzzle = spec.queen ? Queen.puzzle(spec) : Sudoku.create(spec);
    this.monsterHp = spec.initial;
    spec.seconds = Number.isSafeInteger(time) && time > 0 ? time : spec.duration() + this.bonus;
    if (this.story.penalty) {
      spec.penalty = this.story.penalty;
      spec.seconds += spec.penalty;
      if (spec.penalty < 0) spec.seconds = Math.max(Config.randomEvents.minSeconds, spec.seconds);
      this.story.penalty = 0;
    }
    if (!rule) this.record(level);
    Object.assign(this, puzzle, {
      level, hp, spec, frozenPull: null, status: 'playing', seconds: spec.seconds,
      deadline: Date.now() + spec.seconds * 1000
    });
    spec.startElapsed = Date.now()-this.startedAt;
    spec.manual = 0;
    this.shielded = Math.max(this.shielded, this.gear.shield?.layers || 0) + this.story.nextShield;
    spec.firstCrit = this.story.nextCrit;
    this.story.nextCrit = false;
    this.story.nextShield = 0;
    BattleLog.begin();
    Magic.start();
    Combo.start();
    Weapons.start();
    Relics.start();
    Skills.start();
    Dungeon.start();
    Mobs.start();
    Guide.start();
  },

  // 每帧读取截止时间，加时后站位也能回退。结算时固定在最后的位置。
  getPullProgress() {
    if (this.status === 'learning') return 0;
    if (this.frozenPull !== null) return this.frozenPull;
    const left = (this.deadline - Magic.wall()) / (this.spec.seconds * 1000);
    return Math.max(0, Math.min(1, 1 - left));
  },

  // 按实际经过的时间计算，避免切换标签页后计时变慢。
  tick() {
    if (this.status !== 'playing') return;
    Magic.tick();
    if(this.spec.room?.pending)return Dungeon.reveal(this.spec.room);
    this.seconds = Math.max(0, Math.ceil((this.deadline - Magic.wall()) / 1000));
    if (!this.seconds) this.finish('lost');
    else {
      if (!Magic.pause) {
        if(this.spec.room)Dungeon.tick();
        if(this.status!=='playing')return;
        Mobs.tick();
        if (this.spec.witch) Witch.tick();
        else if (this.spec.robbery) Robbery.tick();
      }
      Guide.tick();
    }
  },

  // 总用时已扣除介绍、暂停和离线时间，怀表不会暂停它。
  recordPace() {
    const {rule,robbery,witch,manual,startElapsed}=this.spec, c=Config.pace;
    if (rule || robbery || witch || Magic.skipped || manual<c.minimum) return;
    const seconds=(Date.now()-this.startedAt-startElapsed)/1000;
    const sample=Math.min(seconds/(manual*c.perCell[this.level-1]),c.cap*c.ratio());
    this.pace={used:this.pace.used*c.keep+sample,ref:this.pace.ref*c.keep+1};
  },

  // 宫盾先于装备盾消耗，返回受击前层数供破盾动画使用。
  spendShield() {
    this.spec.boxGuard=false;
    return this.shielded--;
  },

  // 保存胜负确定时的吸引进度。
  finish(status) {
    Weapons.cancel();
    if (this.spec.voluntary) Magic.item=null;
    if (status === 'lost' && Magic.item === 'phoenix') return Magic.revive();
    if(this.spec.boxGuard)this.spendShield();
    if (this.spec.witch) Witch.clear();
    Magic.resume();
    if (status === 'lost') Magic.item = null;
    this.frozenPull = this.getPullProgress();
    if (status==='lost') this.pace={...Config.pace.initial};
    else this.recordPace();
    Combo.until=0;
    this.status = status;
    if(status!=='lost'){ Sound.fx('倒下'); Sound.fx('过关'); }
    else if(!this.seconds && !this.spec.voluntary) Sound.fx('被吃掉 + 打嗝');
    Guide.clear();
    Mobs.clear();
    Skills.finish(status);
    if (status === 'cleared') {
      this.complete();
      Endings.capture();
    }
    if (status !== 'lost') Achievements.win();
    if (status==='won') Weapons.rollDrop();
    BattleLog.finish(status);
    Save.finish(status);
    if (status === 'lost') {
      // 阵亡后只有倒地和吐剑动画继续使用旧外观。
      Shop.reset();
      this.lostGear = this.gear;
      this.gear = { head: null, weapon: null, shield: null };
      this.resetBoosts();
    }
  },

  // 只数已确认的答案，错误闪烁不会完成数字。
  completed(digit) {
    return this.board.filter(d => d === digit).length === this.spec.size;
  },

  // 仅接受空格的合法输入，返回本次填写是否正确。
  enter(i, digit, beforeBonus, hint = false) {
    if (this.status !== 'playing' || this.completed(digit)) return;
    this.tick();
    if (this.status !== 'playing' || !Skills.open(i) || (!hint && Skills.locks.has(digit)) ||
        !(digit >= 1 && digit <= this.spec.size)) return;
    Relics.wake();
    if (this.answer[i] !== digit) {
      Combo.until=0;
      const penalty=this.spec.room?Dungeon.wrong(i):1;
      if (Relics.erase(i,digit)) return;
      if (Weapons.reflect) return Weapons.bounce();
      Combo.break();
      Sound.fx('填错');
      Mobs.miss();
      this.hitPrincess = Princess.counter(penalty);
      if (this.hitPrincess) return false;
      if (this.shielded) this.spendShield();
      else {
        this.spec.hurt = true;
        this.hp = Math.max(0, this.hp - penalty*(this.spec.witch && Witch.cursed() ? Config.witch.double : this.spec.rule === 'rage' ? Config.challenge.rage : Config.wrongDamage));
        if (!this.hp) this.finish('lost');
      }
      return false;
    }
    if (!hint) {
      this.spec.manual++;
      if(this.spec.manual===1 && Relics.boosted('mask'))this.shielded++;
    }
    this.resolve(i, beforeBonus, hint?'hint':'manual');
    return true;
  },

  // 武器也逐格走同一套打断、装备和阶段判定，只有手填和铅笔加时。
  resolve(i, beforeBonus, source = 'manual') {
    if(source==='manual')delete this.spec.chordCue;
    const digit = this.answer[i];
    const hit = Mobs.hit(i, digit);
    if (this.spec.witch) hit.factor *= Witch.correct(i);
    Guide.clear();
    this.board[i] = digit;
    // 在地牢吐回旧数字之前取快照，只奖励这次手填本身。
    const chord=source==='manual' ? Resonance.read(i,this.board,this.spec) : null;
    const power=this.spec.room?Dungeon.fill(i):1;
    hit.factor*=power;
    const cap = Magic.wall() + this.spec.seconds * 1000;
    const bonus = (Config.mode==='hard' ? 0 : Config.correctSeconds[Number(this.level > Config.chapterSize)]) + hit.seconds;
    if (bonus && (source === 'manual' || source === 'hint') && this.seconds < this.spec.seconds && this.deadline < cap) {
      beforeBonus?.(bonus);
      this.deadline = Math.min(cap, this.deadline + bonus * 1000);
      this.seconds = Math.ceil((this.deadline - Magic.wall()) / 1000);
    }
    this.remaining--;
    if (source!=='manual') {
      // 机关和特殊战斗照常响应，自动填格不继承剑击加成。
      const base=source==='bolt'?Config.battle.bolt:Config.battle.weapon;
      this.damage = Math.min(this.monsterHp, Robbery.damage(base) * (this.spec.witch ? hit.factor : hit.factor ? power : 0));
      this.critical = false;
      this.monsterHp -= this.damage;
      if (source==='bolt') Combo.landed();
    } else Gear.strike(hit.factor * Combo.hit() * Weapons.bite() * Combo.boost());
    if(chord) Resonance.resolve(chord,hit.factor);
    if(source==='manual')Builds.hit(i,digit,chord,hit.factor);
    BattleLog.fill(source,this.damage);
    if(this.spec.pack) Pack.hit(digit);
    if(source!=='bolt') Sound.fx('填对',Combo.count || Config.combo.limit);
    if(this.completed(digit)) Sound.fx('数字填完');
    if(this.damage) Sound.fx(this.critical?'暴击':'怪物受击');
    this.checkVictory();
  },

  // 两条胜利路线共用同一阶段进度，避免清盘流错过 Boss 后半段。
  battleRatio() {
    const hp=this.monsterHp/this.spec.initial;
    return this.spec.boss && !this.spec.rule && !this.spec.witch && !this.spec.robbery ?
      Math.min(hp,this.remaining/this.spec.holes) : hp;
  },

  checkVictory() {
    if(this.spec.room && !Dungeon.settle())return;
    if(this.spec.pack) Pack.hit();
    if (this.monsterHp <= 0 || !this.remaining) this.finish(this.spec.final ? 'cleared' : 'won');
    else {
      Skills.checkHp();
      Mobs.checkHp();
    }
  }
};
