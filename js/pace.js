// 只保存相对局内时钟的起点。旧档无法区分已手填的格子，从继续时开始采样。
const Pace = {
  restore(data) {
    const g=data.game;
    g.pace ??= {...Config.pace.initial};
    g.boltShown ??= false;
    g.spec.manual ??= 0;
    g.spec.startElapsed ??= data.elapsed;
  },

  // 等棋盘可用再开始计时，读档时保留此前的用时。
  ready() {
    Game.spec.startElapsed=Date.now()-Game.startedAt;
  }
};
