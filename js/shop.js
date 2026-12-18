const Shop = {
  c: Config.shop,
  greetings: ['你有钱，我有货。别问我的脸去哪了。','你还活着。真稀奇。','前面就是那扇门了。多买点吧。'],

  // 调试物品也要退出本局后续的货架。
  reset(params) {
    const gold = Number(params?.get('gold'));
    Game.gold = Number.isSafeInteger(gold) && gold > 0 ? gold : 0;
    Game.story.robbed = false;
    this.force = params?.get('shop') === '1';
    this.stock = this.done = null;
    Relics.reset(params);
  },

  // 固定商店替代随机事件，抢劫后不再触发。
  due() {
    return !Game.story.robbed && (this.force || this.c.levels.includes(Game.level));
  },

  // 怪物倒下时开始抛币，动画与结算都结束后才进入下一幕。
  drop() {
    const {spec,status} = Game;
    if (status === 'lost' || spec.rule || spec.robbery || spec.witch || spec.coins) return;
    const b = Number(spec.boss), c = this.c;
    // 兼容旧版胜利存档，首次补抽后马上保存。
    if (!b && !spec.weaponPaid && spec.weaponReward===undefined) {
      Weapons.rollDrop();
      Save.step('won');
    }
    const ratio = Math.min(1, Game.seconds / spec.seconds);
    const amount = c.gold[b] + (spec.weaponReward===null ? Config.rewards.missGold : 0) + Math.round(c.timeGold * ratio) +
      (b ? 0 : (spec.counters || 0) * c.counterGold) +
      (Game.relics.has('piggy') ? Config.relics.piggy[b] : 0);
    spec.coins = spec.coinsPaid || ShopArt.coins(amount);
    if (spec.weaponReward && !spec.weaponPaid) spec.weaponFlight=Weapons.drop(()=>{
      spec.weaponPaid=true;
      Save.step('won');
    });
  },

  // 商人和挑战关都不领常规金币。
  async reward(next) {
    const {spec,status} = Game;
    if (status === 'lost' || spec.rule) return next();
    if (spec.witch) return Witch.win();
    if (spec.robbery) return Robbery.win();
    this.drop();
    await spec.coins;
    if (spec.boss) next();
    else {
      const proceed=()=>document.getElementById('continue').click();
      await spec.weaponFlight;
      proceed();
    }
  },

  // 货架与背包使用同一份原价和说明。
  goods(kind,id,item) {
    const c = this.c;
    let name, effect, base, sell;
    if (kind === 'gear') {
      name = item.name;
      effect = Gear.effect(item);
      base = c.gear[Config.gear[id].indexOf(item)] ?? c.gear.at(-1);
    } else if (kind === 'relic') {
      [name,base,effect] = Config.relics.types[id];
    } else {
      const magic = kind === 'magic';
      item = Config.items.types[id] || Config.items.advanced[id];
      const tier = magic ? 2 : Number(!!item.base);
      [name,effect] = magic ? Config.magic.types[id] : [item.name,item.description];
      base = item?.weapon && !tier ? c.weaponPrice : c.prices[tier];
      sell = c.resale[tier];
    }
    return {kind,id,item,name,effect,base,sell:sell ?? Math.floor(base*c.half)};
  },

  // 抽取时就保存商品对象，刷新和抢劫不重抽。
  prepare(level) {
    const pick = pool => Skills.sample(pool,1)[0];
    let {slot,item} = Gear.roll();
    // 商店始终留一个装备位。没有常规候选时优先出售仍能升级的部位。
    if (!slot) {
      const upgrades=Gear.slots.filter(k=>!Gear.full(k));
      slot=pick(upgrades.length?upgrades:Gear.slots);
      item=Gear.lookup(slot,Config.gear.weights[0].length);
    }
    const ids = Object.keys(Config.relics.types).filter(id => id!=='necklace' &&
      !Relics.history.has(id) && (id !== 'piggy' || level === this.c.levels[0]));
    const ordinary=Skills.sample(Object.values(Config.weapons.drops),this.c.minWeapons);
    while (ordinary.length<this.c.count[0]) ordinary.push(Items.draw(ordinary).id);
    const advanced=Skills.sample(Object.values(Config.items.advanced).filter(i=>!i.stat),this.c.count[1]);
    this.stock = [
      ...ordinary.map(id=>this.goods('item',id)),
      ...advanced.map(i=>this.goods('item',i.id)),
      this.goods('gear',slot,item),
      this.goods('magic',pick(Object.keys(Config.magic.types)))
    ];
    // 三件都满级时只作陈列，不卖玩家已经有的。
    const rack=this.stock.find(g=>g.kind==='gear');
    rack.sold=Gear.full(rack.id);
    if (ids.length) this.stock.push(this.goods('relic',pick(ids)));
    this.free = false;
    this.percent = 100;
    this.pawned = [];
    this.line = this.greetings[Config.chapter(level)-1];
  },

  // 只列出可出售的四类物品。
  inventory() {
    return [
      ...Game.slots.map((id,index)=>id && {...this.goods('item',id),index}),
      Magic.item && this.goods('magic',Magic.item),
      ...Gear.slots.map(id=>Game.gear[id] && this.goods('gear',id,Game.gear[id])),
      ...Array.from(Game.relics,id=>this.goods('relic',id))
    ];
  },

  // 记录离店后原有的剧情或关卡入口。
  open(done) {
    this.done = done;
    this.prepare(Game.level);
    ShopArt.render();
  },

  // 先做整数乘法，避免浮点误差把整价多收一枚。
  price(g) {
    return this.free ? 0 : Math.ceil(g.base*this.percent/100);
  },

  // 替换取消时不付款，售出标记与付款同步。
  buy(g) {
    const cost = this.price(g);
    if (g.sold) return;
    if (cost > Game.gold) return ShopArt.render('回去多杀几个。');
    const commit = () => {
      if (g.sold) return;
      if (!this.free) Achievements.bought = true;
      Game.gold -= cost;
      g.sold = true;
      if (g.kind === 'gear') Gear.equip(g.id,g.item);
      if (g.kind === 'magic') Magic.item = g.id;
      if (g.kind === 'relic') Relics.add(g.id);
      ShopArt.render(this.free ? '' : '好眼光。');
    };
    if (g.kind === 'item') {
      ShopArt.hide();
      return Items.exchange(ok=>ok ? commit() : ShopArt.render(),g.item);
    }
    if (g.kind === 'relic') return commit();
    const old = this.inventory().find(v=>v?.kind === g.kind && (g.kind === 'magic' || g.id === v.id));
    const describe = v => v ? v.name+' · '+v.effect : '空';
    ShopArt.ask('当前：'+describe(old)+'\n换成：'+describe(g),[['确认',commit]]);
  },

  // 只删除选中的格子，卖掉遗物不抹去购买记录。
  sell(g) {
    if (this.free) return;
    ShopArt.ask(g.name+'\n卖 '+g.sell+' 金币？',[['确认',()=>{
      if (g.kind === 'item') Game.slots[g.index] = null;
      if (g.kind === 'gear') Gear.equip(g.id,null);
      if (g.kind === 'magic') Magic.item = null;
      if (g.kind === 'relic') Game.relics.delete(g.id);
      Game.gold += g.sell;
      ShopArt.render('这东西……我好像见过。');
    }]]);
  },

  // 沿用原商人的最低血量与上限扣减规则。
  pawn() {
    const c = this.c, story = Game.story;
    const labels = ['血量上限 −'+c.healthCost,'理智 −'+c.sanityCost];
    ShopArt.ask('典当',labels.map((label,i)=>[label+' 换 '+c.pawn[i]+' 金币',()=>{
      this.pawned[i] = true;
      if (i) Story.change(-c.sanityCost);
      else {
        story.healthCost += c.healthCost;
        story.healthCeiling -= c.healthCost;
        Gear.updateHealth();
      }
      Game.gold += c.pawn[i];
      ShopArt.render(i ? '这段记忆我很喜欢。' : '别怕，只疼一下。');
    },this.pawned[i] || (i ? story.sanity < c.sanityCost : Game.maxHp <= c.minHp)]));
  },

  // 每组保留一个仅该组能排除的数字。其余数字分给线索最少的组。
  clues(answer,spec,target) {
    const n = spec.size, groups = [[],[],[]];
    answer.forEach((d,i)=>{
      if (i === target) return;
      const row = Math.floor(i/n) === Math.floor(target/n), col = i%n === target%n;
      const box = Sudoku.box(i,spec) === Sudoku.box(target,spec);
      if (box && !row && !col) groups[2].push(i);
      if (!box && row) groups[0].push(i);
      if (!box && col) groups[1].push(i);
    });
    // 先用不在交叉处的格子保证每组都有独立线索。
    const pool = groups.flat();
    const order = Skills.sample(pool.slice(),pool.length);
    const digits = [...new Set(order.map(i=>answer[i]))];
    if (digits.length !== n-1) return null;
    const visible = answer.map(()=>0), counts = [0,0,0];
    // 回溯分配，优先保证每组都有独立贡献。
    function assign(k) {
      if (k===digits.length) return counts.every(count=>count>=Math.floor((n-1)/3));
      const choices = order.filter(i=>answer[i]===digits[k]);
      const group = i=>groups.findIndex(list=>list.includes(i));
      choices.sort((a,b)=>counts[group(a)]-counts[group(b)]);
      for (const i of choices) {
        counts[group(i)]++;
        visible[i] = answer[i];
        if (assign(k+1)) return true;
        visible[i] = 0;
        counts[group(i)]--;
      }
      return false;
    }
    if (!assign(0)) return null;
    // 同一个数可以在不同组重复出现，但每组要留一个只有它能排除的数。
    const reserved = groups.map(group=>answer[group.find(i=>visible[i])]);
    for (const group of groups) {
      const extra = group.filter(i=>!visible[i] && !reserved.includes(answer[i]));
      for (const i of Skills.sample(extra,1)) visible[i]=answer[i];
    }
    return visible;
  },

  // 只把选中的线索交给画面，目标格只有原答案一个候选数。
  bargain() {
    if (this.percent !== 100 || this.puzzle) return;
    const {answer,spec} = Game;
    const targets = Skills.sample(answer.map((_,i)=>i),answer.length);
    for (const target of targets) {
      const visible = this.clues(answer,spec,target);
      if (!visible) continue;
      this.puzzle = {target,digit:answer[target],end:Date.now()+this.c.bargainMs};
      Save.step('shop');
      return ShopArt.bargain(visible,spec,target);
    }
  },

  // 超过截止时间即算失败，后台标签页也不能补答。
  answer(digit) {
    if (!this.puzzle || digit > Game.spec.size) return;
    const ok = Date.now() < this.puzzle.end && digit === this.puzzle.digit;
    this.puzzle = null;
    this.percent = ok ? this.c.discount : this.c.markup;
    ShopArt.render(ok ? '啧。' : '涨价了。');
  },

  // 离店期间锁住所有交易。
  leave() {
    const done = this.done;
    this.done = null;
    const exit = () => {
      ShopArt.hide();
      this.stock = null;
      done();
    };
    if (this.free) return exit();
    ShopArt.say('下次见。如果还有下次。');
    ShopArt.panel.inert = true;
    setTimeout(exit,this.c.farewellMs);
  }
};
