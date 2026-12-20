const Gear = {
  slots: ['head', 'weapon', 'shield'],

  // 清空上一局的装备和调试效果，只在首次开始时读取参数。
  reset(params) {
    Game.gear = { head: null, weapon: null, shield: null };
    Game.healthBonus = 0;
    const levels = {...Config.story.levels};
    for (const [id,pool] of Object.entries(Config.randomEvents.storyPools)) levels[Skills.sample([...pool],1)[0]]=id;
    Game.route = {balanceVersion:1, levels, events:[], early:[], last:null, previous:{}};
    if (!Game.debugRun) try {
      const prev=JSON.parse(Config.storage.getItem('warrior-previous'));
      if (Array.isArray(prev?.events) && Array.isArray(prev.early)) Game.route.previous=prev;
    } catch {}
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
    if(item) Sound.fx('穿装备');
    Game.gear[slot] = item;
    Achievements.equipped();
    if (slot === 'head') this.updateHealth();
  },

  // 只有手填剑击抽取暴击。
  strike(factor) {
    const sword = Game.gear.weapon;
    Game.critical = !!factor && (Game.spec.firstCrit || Math.random() < this.totalCrit());
    if (Game.critical) Achievements.critical();
    if (factor) Game.spec.firstCrit = false;
    const damage = (Game.sword + (Game.spec.enchanted || 0)) * (sword?.power || 1) * factor * (Game.critical ? sword?.multiple || Config.crit.multiple : 1);
    const echo=Game.critical && Game.relics.has('necklace') && Number(Game.spec.echoed||0)<1+Number(Relics.boosted('necklace'));
    if(echo) Game.spec.echoed=Number(Game.spec.echoed||0)+1;
    Game.damage = Math.min(Game.monsterHp, Math.round(Robbery.damage(damage)*(echo?Config.wolf.echo:1)*100)/100);
    Game.monsterHp = Math.round((Game.monsterHp-Game.damage)*100)/100;
  },

  totalCrit() {
    return Game.baseCrit + (Game.gear.weapon?.rate || 0);
  },

  detail(item) {
    return item?.rate ? '现在总暴击率 '+Math.round(this.totalCrit()*100)+'%\n两把剑不叠加，只算手上这把' : '';
  },

  // 事件与悬停文字共用同一份数值。
  effect(item) {
    if (item.power) return '剑伤害 ×'+item.power+'，暴击率 +'+Math.round(item.rate*100)+'%，暴击伤害 ×'+item.multiple;
    if (item.hp) return '血量上限 +' + item.hp;
    if (item.layers) return '每关开局护盾补至 ' + item.layers + ' 层';
    return '换上后 暴击率 +' + Math.round(item.rate * 100) + '%，暴击伤害 ×' +
      (item.multiple || Config.crit.multiple);
  },

  // 湖中金剑不进入商店和普通掉落，烈焰剑仍算常规满级。
  full(k) {
    const list=Config.gear[k];
    return list.indexOf(Game.gear[k])>=Math.min(list.length,Config.gear.weights[0].length)-1;
  },
  roll() {
    const route=Game.route, cfg=Config.gear;
    const weights=cfg.weights[Config.chapter(Game.level)-1];
    const pool=this.slots.filter(k=>!this.full(k));
    const slots=pool.filter(k=>k!==route.last);
    // 没有同时满足升级和部位限制的候选时，走高级道具补偿。
    if (!slots.length) return {};
    const draw=()=>{
      const slot=Skills.sample([...slots],1)[0];
      const start=cfg[slot].indexOf(Game.gear[slot])+1;
      let n=Math.random()*weights.slice(start).reduce((a,b)=>a+b,0);
      const i=weights.findIndex((w,j)=>j>=start && (n-=w)<0);
      return {slot,item:this.lookup(slot,i<0?weights.length:i+1)};
    };
    let drop=draw();
    if (route.previous.early?.includes(drop.item.name) && Math.random()<Config.randomEvents.reroll) drop=draw();
    route.last=drop.slot;
    if (Game.level<=Config.chapterSize) route.early.push(drop.item.name);
    return drop;
  }
};
