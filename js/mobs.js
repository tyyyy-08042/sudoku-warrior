const Mobs = {
  key: 'sudoku-warrior-lessons-v1',

  // 新局只读取一次已读列表，调试局的变动仅在内存中生效。
  begin(params) {
    this.roster = new Map();
    const types = Object.keys(Config.mobs.types);
    for (const { levels, exclude } of Config.mobs.randomPools) {
      const pool = types.filter(id => !exclude.includes(id));
      const picks = Skills.sample(pool, levels.length);
      levels.forEach((level, i) => this.roster.set(level, picks[i]));
    }
    this.forced = params?.get('mob');
    this.seen = new Set();
    if (params?.get('mobs') !== 'reset') {
      try { this.seen = new Set(JSON.parse(Config.storage.getItem(this.key))); } catch {}
    }
  },

  // 固定首秀优先，其余关卡读取本局预抽的名单。
  start() {
    this.clear();
    this.id = null;
    const { spec, level } = Game, c = Config.mobs;
    if (spec.boss) return;
    const fresh = Object.keys(c.types).find(k => c.types[k][0] === level);
    this.id = fresh || this.roster.get(level) || null;
    if (!this.id) return;
    if (Object.hasOwn(c.types, this.forced)) this.id = this.forced;
    this.bowDue=null;
    this.half = false;
    this.lastShield = null;
    this.bites = this.steals = 0;
    this.cooldown = 0;
    this.due = Magic.now() + (Config.mode==='hard' ? Config.hard.firstMs : c.firstMs);
    if (this.id === 'shield') this.raise();
    if (this.id === 'bat') this.resetBite();
  },

  // 首章使用较温和的一组数值。
  get tier() { return Game.level <= Config.chapterSize ? 0 : 1; },

  // 保留物种供倒地、吞食动画使用。
  clear() {
    this.active = this.effect = this.shield = null;
    this.due = Infinity;
  },

  // 排除暂不可操作的目标。
  candidates() {
    return Sudoku.findable(Game.board, Game.spec)
      .filter(({i,digit}) => Skills.open(i) && !Skills.locks.has(digit));
  },

  // 新盾独立计算格挡奇偶。
  raise() {
    const moves = this.candidates();
    const other = moves.filter(m => m.digit !== this.lastShield);
    this.lastShield = this.shield = Skills.sample(other.length ? other : moves, 1)[0]?.digit;
    this.blocks = 0;
  },

  // 跨越半血只触发一次，正在追小偷时保留第二次机会。
  checkHp() {
    if (Weapons.stunned) return;
    if (this.shield && !Game.answer.some((d,i) => d === this.shield && Skills.open(i) && !Skills.locks.has(d))) {
      this.shield = null;
      this.feedback('碎盾');
    }
    if (this.half || Game.monsterHp > Game.spec.initial * Config.mobs.half) return;
    this.half = true;
    if (this.id === 'shield') this.raise();
    if (this.id === 'thief' && this.steals === 1 && !this.active) {
      this.due = Math.max(this.cooldown, Magic.now() + Config.mobs.windupMs);
    }
  },

  // 每次命中或吸血后重置下一口的时间。
  resetBite() {
    this.due = Magic.now() + Config.mobs.biteMs[Game.spec.size];
  },

  // 同一行列只抽一次，保留整条线的索引供边缘画箭。
  target() {
    const moves = this.candidates(), n = Game.spec.size;
    if (this.id !== 'archer') return Skills.sample(moves, 1).map(m => m.i);
    const lines = new Set();
    for (const {i} of moves) {
      lines.add(Math.floor(i/n));
      lines.add(n + i%n);
    }
    const pool = [...lines].map(k => Array.from({length:n}, (_,j) => k<n ? k*n+j : j*n+k-n))
      .filter(line => line.filter(i => Skills.open(i)).length >= Config.mobs.minLine);
    return Skills.sample(pool, 1)[0] || [];
  },

  // 扣时只改变截止时间，不进入玩家受伤流程。
  deduct(seconds, floor = Config.mobs.floor) {
    const now = Date.now(), left = Game.deadline - now;
    Anim.pushBack();
    Game.deadline -= Math.min(seconds * 1000, Math.max(0, left - floor * 1000));
    Game.seconds = Math.ceil((Game.deadline - now) / 1000);
    if (this.id==='bomb' && this.active && typeof Feedback!=='undefined') {
      Game.spec.soot=true;
      Feedback.blast(this.active.targets[0],Math.ceil(left/1000)-Game.seconds);
    } else Items.floatTime(-seconds);
  },

  // 输入和定时器共用结算，防止超时后仍能打断。
  tick() {
    if (!this.id || Weapons.stunned) return;
    const now = Magic.now(), c = Config.mobs;
    if (this.id === 'shield') return this.checkHp();
    if (this.active) {
      if (now >= this.active.end) this.expire();
      return;
    }
    if (this.id==='archer' && now>=this.due-c.windupMs && this.bowDue!==this.due) {
      this.bowDue=this.due;
      Sound.fx('拉弓');
    }
    if (now < this.due) return;
    if (this.id === 'bat') {
      this.bite();
      this.resetBite();
      return;
    }
    const thief = this.id === 'thief';
    if (thief && Game.deadline - Date.now() < c.minTime * 1000) {
      this.due = now + c.retryMs;
      return;
    }
    const targets = thief ? [] : this.target();
    if (!thief && !targets.length) {
      this.due = now + c.retryMs;
      return;
    }
    if (thief) {
      this.steals++;
      this.deduct(c.loot);
    }
    const duration = thief ? c.chaseMs : c.limitMs[Game.spec.size] * (Config.mode==='hard' ? Config.hard.reaction : 1);
    this.active = { targets, start: now, end: now + duration, duration, count: 0 };
    if (this.id!=='archer') Sound.fx(({imp:'瞄准',bomb:'引线',thief:'窃笑'})[this.id]);
    this.due = Infinity;
    Save.battle();
  },

  // 阿比优先挡下第一口，只有实际掉血才计入本关上限。
  bite() {
    Sound.fx('扑翅');
    const c = Config.mobs;
    Game.hitPrincess = false;
    if (Game.story.abby === '救了' && !Game.spec.guarded) {
      Game.spec.guarded = true;
      this.feedback('汪！');
    } else if (this.bites >= c.biteLimit[this.tier] || Game.hp <= c.heal) {
      this.deduct(c.bitePenalty);
      this.feedback('命中');
    } else if (Game.shielded) {
      Anim.strike(false,Game.spendShield());
    } else {
      this.bites++;
      Game.hp -= c.heal;
      Game.monsterHp = Math.min(Game.spec.initial,Game.monsterHp+c.heal);
      Anim.strike(false,0);
      this.feedback('吸血');
    }
    UI.refresh();
  },

  // 第二次偷窃需要半血且第一次追逐已结束。
  end() {
    this.active = null;
    this.cooldown = Magic.now() + Config.mobs.gapMs[this.tier] * (Config.mode==='hard' ? Config.hard.gap : 1);
    this.due = this.id !== 'thief' || (this.steals === 1 && this.half) ?
      this.cooldown : Infinity;
  },

  // 炸弹在相邻八格中抽取空格，复用喷火的禁用和修复流程。
  expire() {
    const c = Config.mobs, n = Game.spec.size;
    if (this.id === 'thief') this.feedback('藏起');
    else if (Game.story.abby === '救了' && !Game.spec.guarded) {
      Game.spec.guarded = true;
      this.feedback('汪！');
    }
    else {
      if (this.id === 'bomb') {
        const [t] = this.active.targets;
        const around = Skills.empty().filter(i => i !== t && Math.abs(i%n - t%n) <= 1 &&
          Math.abs(Math.floor(i/n) - Math.floor(t/n)) <= 1);
        for (const i of Skills.sample(around,c.burnCount)) Skills.burns.set(i, Magic.now()+c.burnMs);
        UI.syncSkills();
      }
      if (c.arrowHitsHp(this.id)) {
        const shield = Game.shielded ? Game.spendShield() : 0;
        if (!shield) {
          Game.spec.hurt = true;
          Game.hp = Math.max(0,Game.hp-c.arrowCost);
        }
        Anim.strike(false,shield);
        if (!Game.hp) return Game.finish('lost');
        UI.refresh();
      } else this.deduct(c.penalty[this.tier]);
      this.feedback('命中');
    }
    this.end();
  },

  // 填错只打断连续命中。
  miss() {
    if (this.active) this.active.count = 0;
  },

  // 在写入答案前判定，倍率随后与装备暴击相乘。
  hit(i, digit) {
    const c = Config.mobs, normal = { factor: 1, seconds: 0 };
    const thief = this.id === 'thief';
    if (this.id === 'bat') this.resetBite();
    if (this.shield) {
      if (this.shield !== digit) return ++this.blocks % 2 ? { ...normal, factor: 0 } : normal;
      this.shield = null;
      Sound.fx('盾碎');
    } else {
      if (!this.active || (thief ? ++this.active.count < c.streak : !this.active.targets.includes(i))) return normal;
    }
    this.feedback('打断！');
    this.end();
    return { factor: this.id === 'bomb' ? c.bombMultiplier : c.multiplier,
      seconds: c.reward + (thief ? c.loot : 0) };
  },

  // 收招后绘制短暂的命中或回收动画。
  feedback(name) {
    if (this.id==='archer' && name==='打断！') Sound.fx('啪');
    Sound.fx(({'汪！':'汪',碎盾:'盾碎',吸血:'吸血',藏起:'偷窃'})[name]);
    if (name === '打断！') Game.spec.counters = (Game.spec.counters || 0)+1;
    this.effect = { name, start: Magic.now(), targets: this.active?.targets };
  }
};
