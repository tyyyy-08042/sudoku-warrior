const Robbery = {
  c: Config.shop,

  // 确认后保留本次货架和离店回调，复用同关号开一场额外战斗。
  confirm() {
    ShopArt.say('你确定？上一个这么做的人，现在站在这儿卖东西。');
    ShopArt.ask('你确定？上一个这么做的人，现在站在这儿卖东西。\n理智 −'+this.c.sanity+' · 不再有商店 · 打输就是阵亡',
      [['抢走一切',()=>{
        ShopArt.hide();
        this.pending = true;
        UI.begin(Game.level,Game.hp);
      }]]);
  },

  // 商店按章节独立配置空格与每次命中秒数。
  spec(level) {
    this.pending = false;
    const c = this.c, holes = c.holes[Config.chapter(level)-1];
    const initial = Math.ceil(holes*c.ratio);
    const rate = c.rates[Config.chapter(level)-1];
    const seconds = Config.scaleTime(initial*rate*c.duration,level,true);
    return {...Config.stages.at(-1),holes,initial,seconds,boss:true,robbery:true,
      duration:()=>seconds};
  },

  // 调试直达时补建商店，正常抢劫沿用已经买过的状态。
  start() {
    if (!Shop.stock) {
      Shop.prepare(Game.level);
      Shop.done = ()=>UI.start(Math.min(Config.lastLevel,Game.level+1),Game.hp);
    }
    this.pool = ['heal','chain','smash'];
    if (Shop.stock.some(g=>g.id==='dice' && !g.sold)) this.pool.push('dice');
    this.last = null;
    this.due = Magic.now()+this.c.interval;
    this.weakUntil = 0;
    Skills.names = ['chain'];
    Skills.intro = 0;
  },

  // 削弱只作用于剑击，先算完暴击再减半。
  damage(value) {
    return Game.spec.robbery && Magic.now()<this.weakUntil ? Math.ceil(value*this.c.half) : value;
  },

  // 使用与锁链相同的预警绘制。
  pose(s) {
    const left = this.due-s.now;
    if (!Weapons.stunned && left <= this.c.warning && Game.status === 'playing') {
      s.charging = true;
      s.tilt = Config.skills.lean*Math.min(1,1-left/this.c.warning);
    }
  },

  // 上次使用的商品排除一轮。
  tick() {
    const now = Magic.now();
    if (Weapons.stunned || now < this.due) return;
    this.due = now+this.c.interval;
    const id = this.last = Skills.sample(this.pool.filter(v=>v!==this.last),1)[0];
    if (id === 'chain') Skills.release('chain',now);
    if (id === 'heal') this.heal();
    if (id === 'smash') Mobs.deduct(this.c.smash,this.c.floor);
    if (id === 'dice') this.dice(Relics.face());
    else ShopArt.notice({heal:'商人喝下药水',chain:'锁链',smash:'商人砸碎了沙漏'}[id],
      {heal:'heal',smash:'time'}[id]);
  },

  // 回血不超过开局血量。
  heal() {
    Game.monsterHp = Math.min(Game.spec.initial,Game.monsterHp+this.c.heal);
  },

  // 点数六只伤勇士，优先消耗一层护盾。
  dice(n) {
    const c = this.c;
    if (n === 1) {
      Game.monsterHp = Math.max(0,Game.monsterHp-c.self);
      Game.checkVictory();
    }
    if (n === 3) {
      Mobs.deduct(c.steal,0);
      if (!Game.seconds) Game.finish('lost');
    }
    if (n === 4) this.heal();
    if (n === 5) this.weakUntil = Magic.now()+c.weakenMs;
    if (n === 6 && (Game.shielded || Game.hp>1)) {
      Game.hitPrincess = false;
      const shield = Game.shielded;
      if (shield) Game.shielded--;
      else Game.hp -= Math.max(1,Math.floor(Game.hp*c.half));
      Anim.strike(false,shield);
      UI.refresh();
    }
    ShopArt.notice('商人掷出 '+n+' · '+['','商人 −'+c.self+' 血','什么都没有','时间 −'+c.steal+' 秒',
      '商人回 '+c.heal+' 血',c.weakenMs/1000+' 秒内攻击减半','夺取生命'][n],'dice');
  },

  // 只在获胜后记录抢劫，不触发普通 Boss 奖励。
  win() {
    Game.story.robbed = true;
    Story.change(-this.c.sanity);
    Game.gold += this.c.loot;
    Shop.free = true;
    Save.step('shop');
    ShopArt.reveal(()=>ShopArt.render('斗篷滑落下来。里面是你自己的脸。'));
  }
};
