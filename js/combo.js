// 只有剑击推进计数，闪电和羽毛笔另走固定伤害。
const Combo = {
  c: Config.combo,

  // 调试值只用于首战。
  start() {
    const n = Game.debugRun && !Game.comboSeeded && Number(new URLSearchParams(location.search).get('combo'));
    this.count = Number.isInteger(n) && n > 0 ? n % this.c.limit : 0;
    Game.comboSeeded = true;
    this.pending = false;
    this.broken = null;
    this.until = 0;
  },

  // 与技能共用关卡时钟，怀表、武器演出和暂停都不会消耗状态。
  get left() { return this.until ? Math.max(0,this.until-Magic.now()) : 0; },
  energize() { this.until=Magic.now()+Config.surge.duration; },
  boost() {
    if (!this.left) return 1;
    if (typeof CriticalArt!=='undefined') CriticalArt.strike();
    return Config.surge.multiplier;
  },

  // 第十刀先取得倍率，再清零并排入闪电。
  hit() {
    const n = ++this.count;
    if (n === this.c.limit) {
      this.count = 0;
      this.pending = true;
    }
    return n >= this.c.flame ? this.c.multiplier : 1;
  },

  // 保留断开前的笔画供碎裂动画使用。
  break() {
    if(Game.spec?.build)Game.spec.build.run=0;
    if (this.count) this.broken = { count:this.count, start:performance.now() };
    this.count = 0;
  },

  // 实际命中后再统计，提前击杀时不会把未落下的雷算进去。
  landed() {
    const f=Weapons.volley;
    if (Game.boltShown || !f) return;
    f.landed=(f.landed || 0)+1;
    if (Game.monsterHp>0 && Game.remaining && f.queue[0]?.bolt) return;
    Game.boltShown=true;
    Tips.learn(WeaponArt.heroAnchor || document.getElementById('battle'),'十连击！雷电替你填了 '+f.landed+' 格');
  },

  // 抽取时只看仍然可写的格子。
  bolts() {
    this.pending = false;
    return Skills.sample(Skills.empty(), this.c.bolts);
  }
};
