const Skills = {
  burns: new Map(),
  locks: new Map(),

  // 只从可操作的空格中挑选，武器和键盘共用。
  open(i) {
    return (!Game.spec.room || !Dungeon.blocked(i)) && (!Game.spec.queen || !this.locks.has(Game.answer[i])) && Game.board[i] === 0 && !this.burns.has(i);
  },

  // 保留原棋盘下标。
  empty() {
    return Game.board.flatMap((_, i) => this.open(i) ? [i] : []);
  },

  // 从临时候选池无放回抽取。
  sample(pool, count) {
    const result = [];
    while (pool.length && result.length < count) {
      result.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    return result;
  },

  // 初始化技能池和血量阶段。
  start() {
    this.queue = [];
    this.waves = [];
    this.names = [];
    this.stolen = this.cast = this.charge = null;
    this.trails = [];
    this.breaks = [];
    this.burns.clear();
    this.locks.clear();
    const { spec, level, debugRun, slots } = Game;
    if (spec.witch) return Witch.start();
    if (spec.robbery) return Robbery.start();
    if (!spec.boss || spec.rule) return;
    const c = Config.skills;
    const param = debugRun && new URLSearchParams(location.search).get('skills');
    const forced = [...new Set((param || '').split(','))].filter(id => Object.hasOwn(c.names, id));
    if (spec.final && !forced.length) {
      this.names = [...new Set(c.finale.flatMap(w => w.cast))];
      this.waves = c.finale.slice();
    } else {
      const pool = Object.keys(c.names).filter(id => id !== 'steal' || slots.some(Boolean));
      const count = level % Config.chapterSize ? c.normalCount : c.bigCount;
      this.names = forced.length ? forced.filter(id => pool.includes(id)) : this.sample(pool, count);
      if (forced.length > this.names.length) {
        this.names.push(...this.sample(pool.filter(id => !this.names.includes(id)), forced.length - this.names.length));
      }
      this.queue.push(...this.names);
      if (level !== Config.boss.interval) this.waves.push({ hp: c.repeatAt, cast: this.names.filter(id => id !== 'steal') });
    }
    this.intro = performance.now() + Config.anim.entryMs + Config.anim.shakeMs;
    this.ready = this.intro + c.titleMs;
    this.checkHp();
  },

  // 剑伤害可能一次跨过多个阶段，每个阶段只入队一次。
  checkHp() {
    while (this.waves.length && Game.monsterHp <= Game.spec.initial * this.waves[0].hp) {
      this.queue.push(...this.waves.shift().cast);
    }
  },

  // 以出手瞬间的棋盘和背包为准，蓄力期间仍可使用道具。
  release(id, now) {
    const c = Config.skills, n = Game.spec.size;
    let targets;
    if (id === 'fire') {
      targets = this.sample(this.empty(), c.fireCount[n]);
      targets.sort((a, b) => a % n - b % n || a - b);
    } else if (id === 'chain') {
      const needed = new Set(Game.answer.filter((d, i) => !Game.board[i] && !this.locks.has(d)));
      targets = this.sample([...needed], c.chainCount[n]);
      for (const d of targets) this.locks.set(d, now + c.chainMs);
    } else {
      targets = this.sample(Game.slots.flatMap((item, i) => item ? [i] : []), 1);
      if (targets.length) {
        const index = targets[0];
        this.stolen = { index, item: Game.slots[index] };
        Game.slots[index] = null;
        if (Weapons.aim?.slot === index) Weapons.cancel();
      }
    }
    if (targets.length) {
      Sound.fx(({fire:'喷火',chain:'锁链',steal:'偷窃'})[id]);
      const duration = id === 'fire' ? c.launchMs + c.sweepMs + c.retractMs :
        id === 'steal' ? c.stealMs : c.castMs;
      this.cast = { id, targets, start: now, duration, next: 0 };
      if (id === 'fire') this.trails.push(this.cast);
    }
    UI.syncSkills();
  },

  // 收招后才允许下一次蓄力。归还动画与倒地共用进度。
  frame(s) {
    const c = Config.skills, now = s.now;
    if (Game.status !== 'playing') {
      if (this.stolen && s.defeat > 0) {
        // 即使调长归还时间，也要在倒地结束时完成，避免卡住奖励窗口。
        const duration = Math.min(Config.anim.fallMs, c.returnMs);
        s.returning = Math.min(1, s.defeat * Config.anim.fallMs / duration);
        if (s.returning === 1) {
          s.returning = 0;
          Game.slots[this.stolen.index] = this.stolen.item;
          this.stolen = null;
          Items.refresh();
        }
      }
      return;
    }
    if(Game.spec.queen){
      s.bound=this.locks.size>0;
      this.breaks=this.breaks.filter(b=>now-b.end<c.snapMs);
      if(s.bound || this.breaks.length) s.titleAge=Infinity;
      return;
    }
    if (!this.names.length && !this.burns.size) return;
    let changed = false;
    for (const effects of [this.burns, this.locks]) {
      for (const [key, end] of effects) {
        if (now < end) continue;
        if (effects === this.locks) this.breaks.push({ key, end });
        if (effects===this.burns && Mobs.id==='bomb' && typeof Feedback!=='undefined') Feedback.smoke(key);
        effects.delete(key);
        changed = true;
      }
    }
    this.breaks = this.breaks.filter(b => now - b.end < c.snapMs);
    this.trails = this.trails.filter(f => now < f.start + c.launchMs + c.sweepMs + c.fireMs);
    s.bound = this.locks.size > 0;
    if (changed) UI.syncSkills();
    if (!this.names.length || now < this.intro) return;
    s.titleAge = now - this.intro;
    if (Weapons.stunned || Magic.wall() >= Game.deadline) return;
    if (!Magic.watch && !this.charge && this.queue.length && now >= this.ready) {
      const id = this.queue.shift();
      if (id !== 'steal' || Game.slots.some(Boolean)) this.charge = { id, start: now };
    }
    if (this.charge) {
      const t = (now - this.charge.start) / c.chargeMs;
      if (t < 1) {
        s.charging = true;
        if (this.charge.id === 'fire') {
          s.kindling = t;
          s.mouth += (c.gape - s.mouth) * t;
        }
        s.tilt = c.lean * Math.sin(t * Math.PI / 2);
      } else {
        this.release(this.charge.id, now);
        this.charge = null;
        this.ready = now + (this.cast?.duration || c.castMs) + c.gapMs;
        Save.battle();
      }
    }
    if (!this.cast) return;
    const f = this.cast, age = now - f.start;
    const t = age / f.duration;
    if (f.id === 'fire') {
      // 掉帧时补齐经过的目标，每格按实际抵达时刻独立计时。
      const step = c.sweepMs / Math.max(1, f.targets.length - 1);
      while (f.next < f.targets.length && age >= c.launchMs + step * f.next) {
        const end = f.start + c.launchMs + step * f.next + c.fireMs;
        const i = f.targets[f.next++];
        if (this.open(i) && end > now) {
          this.burns.set(i, end);
          UI.syncSkills();
        }
      }
      const close = Math.min(1, Math.max(0, (f.duration - age) / c.retractMs));
      s.mouth = c.gape * close;
      s.tilt = (c.lean - (c.lean + c.lunge) * Math.min(1, age / c.launchMs)) * close;
    } else {
      if (f.id === 'steal' && t >= c.grabAt && !this.stolen.grabbed) {
        this.stolen.grabbed = true;
        Items.refresh();
      }
      if (!s.swing || s.correct) s.reach = -c.reach * Math.sin(Math.PI * Math.min(t, 1));
    }
    if (f.id === 'chain' && t < c.wrapAt && this.locks.size === f.targets.length) s.binding = true;
    if (t >= 1) this.cast = null;
    else {
      s.cast = f;
      s.phase = t;
    }
  },

  // 胜负确定后立即解除限制，只保留待归还的道具。
  finish(status) {
    this.names = [];
    this.queue = [];
    this.waves = [];
    this.trails = [];
    this.breaks = [];
    this.burns.clear();
    this.locks.clear();
    this.charge = this.cast = null;
    if (status === 'lost') this.stolen = null;
    // 伸手途中获胜时只保留一个归还图标。
    else if (this.stolen) this.stolen.grabbed = true;
    UI.syncSkills();
    SkillArt.clear();
  }
};
