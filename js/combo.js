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
    if (this.count) this.broken = { count:this.count, start:performance.now() };
    this.count = 0;
  },

  // 抽取时只看仍然可写的格子。
  bolts() {
    this.pending = false;
    return Skills.sample(Skills.empty(), this.c.bolts);
  }
};
