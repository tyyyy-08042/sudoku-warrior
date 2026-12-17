const Gear = {
  slots: ['head', 'weapon', 'shield'],

  // 清空上一局的装备和调试效果，只在首次开始时读取参数。
  reset(params) {
    Game.gear = { head: null, weapon: null, shield: null };
    Game.healthBonus = 0;
    Game.baseCrit = Config.crit.rate;
    Game.forcedEvent = params?.get('event');
    const rate = params?.get('crit');
    if (rate && Number(rate) >= 0 && Number(rate) <= 100) Game.baseCrit = Number(rate) / 100;
    for (const token of (params?.get('gear') || '').split(',')) {
      const match = /^(head|weapon|shield)([123])$/.exec(token);
      if (match) this.equip(match[1], this.lookup(match[1], Number(match[2])));
    }
  },

  // 超出盾的等级时取最高级。
  lookup(slot, level) {
    const list = Config.gear[slot];
    return list[Math.min(level, list.length) - 1];
  },

  // 永久强化独立保存，换盔时只补实际增加的上限。
  updateHealth() {
    const old = Game.maxHp;
    const total = Config.maxHp + Game.story.pinkBonus + Game.healthBonus + (Game.gear.head?.hp || 0) - Game.story.healthCost;
    Game.maxHp = Math.max(1, Math.min(Game.story.healthCeiling, total) - Game.story.princessMax);
    Game.hp = Math.min(Game.maxHp, Game.hp + Math.max(0, Game.maxHp - old));
  },

  // 盾的补充留到进入下一关时执行。
  equip(slot, item) {
    Game.gear[slot] = item;
    Achievements.equipped();
    if (slot === 'head') this.updateHealth();
  },

  // 每次命中都重新抽取，包含武器连续填入的每一格。
  strike(factor) {
    const sword = Game.gear.weapon;
    Game.critical = !!factor && (Game.spec.firstCrit || Math.random() < Game.baseCrit + (sword?.rate || 0));
    if (Game.critical) Achievements.critical();
    if (factor) Game.spec.firstCrit = false;
    const damage = (Game.sword + (Game.spec.enchanted || 0)) * factor * (Game.critical ? sword?.multiple || Config.crit.multiple : 1);
    Game.damage = Math.min(Game.monsterHp, Robbery.damage(damage));
    Game.monsterHp -= Game.damage;
  },

  // 事件与悬停文字共用同一份数值。
  effect(item) {
    if (item.hp) return '血量上限 +' + item.hp;
    if (item.layers) return '每关开局护盾补至 ' + item.layers + ' 层';
    return '暴击率 +' + Math.round(item.rate * 100) + '%' +
      (item.multiple ? '，暴击伤害 ×' + item.multiple : '');
  },

  // 先随机部位，再按所在章节的权重抽取装备等级。
  roll() {
    const slot = this.slots[Math.floor(Math.random() * this.slots.length)];
    const cfg = Config.gear;
    const weights = cfg.weights[Config.chapter(Game.level) - 1];
    let roll = Math.random();
    const level = weights.findIndex(weight => (roll -= weight) < 0) + 1;
    return { slot, item: this.lookup(slot, level || weights.length) };
  }
};
