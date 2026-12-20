const Relics = {
  c: Config.relics,

  // 每局重新建立两个集合，区分持有和曾经持有。
  reset(params) {
    document.getElementById('relics').replaceChildren();
    this.buttons = {};
    Game.relics = new Set();
    this.history = new Set();
    this.fixed = Number(params?.get('dice'));
    for (const id of (params?.get('relic') || '').split(',')) {
      if (Object.hasOwn(this.c.types,id)) this.add(id);
    }
  },

  boosted(id){return Game.relics.has(id) && !!Game.route?.boosts?.includes(id);},
  get uses(){return this.c.uses+Number(this.boosted('pencil'));},
  get rubs(){return 1+Number(this.boosted('eraser'))-Number(this.erased||0);},

  // 新遗物立即加入装备栏。
  add(id) {
    Game.relics.add(id);
    Sound.fx('开启遗物');
    this.history.add(id);
  },

  // 每关重置次数，说明卡关闭后才开始计算面具时间。
  start() {
    this.used = this.erased = this.mask = false;
    this.count = 0;
    this.buttons = {};
    const row = document.getElementById('relics');
    row.replaceChildren();
    for (const id of Game.relics) {
      const [name,,effect,key] = this.c.types[id];
      const icon = document.createElement(key ? 'button' : 'span');
      icon.innerHTML = ShopArt.icon(id)+(key || '')+(this.boosted(id)?'★':'');
      icon.dataset.relic = id;
      Tips.set(icon,name,effect);
      if (key) {
        icon.onclick = ()=>this.use(id);
        this.buttons[id] = icon;
      }
      row.append(icon);
    }
  },

  // 面具使用与怀表相同的战斗时钟。
  freeze() {
    if (!Game.relics.has('mask')) return;
    this.mask = true;
    Magic.pause = {start:performance.now(),wall:Date.now()};
    Magic.watch = Magic.pause.wall + this.c.maskMs;
    Anim.interrupt();
    Magic.clock();
  },

  // 普通道具、魔法和有效输入共用解冻入口。
  wake() {
    if (this.mask) Magic.resume(this.c.maskMs);
  },

  // 按钮和快捷键共享使用条件。
  can(id) {
    if (Game.status !== 'playing' || !Game.relics.has(id)) return false;
    if (id === 'dice') return !this.used;
    return this.count < this.uses && Game.hp > this.c.cost && Mobs.candidates().length > 0;
  },

  // 受伤、烧格和锁链变化后同步可用状态。
  refresh() {
    for (const b of document.querySelectorAll('#relics [data-relic]')) {
      const id=b.dataset.relic, [name,,effect,key]=this.c.types[id];
      if (key) b.disabled = !this.can(id);
      const left = id==='dice' ? Number(!this.used) : this.uses-this.count;
      const reason = Game.status!=='playing' ? '战斗时可用' : !left ? '本关已用完' :
        Game.hp<=this.c.cost ? '血量不足' : '没有可填空格';
      Tips.set(b,name,this.boosted(id)?effect+' · ★ '+Config.shop.boosts[id]:effect,key ? (b.disabled ? reason : '按 '+key+' 使用 · 剩余 '+left+' 次') :
        Builds.school(id) ? Builds.progress(id,b) : id==='eraser' ? (this.rubs<=0 ? '本关已用完' : '本关剩余 '+this.rubs+' 次') : '');
    }
  },

  // 在反击和连续计数判定之前擦除，避免延迟回调覆盖新输入。
  erase(i,digit) {
    if (!Game.relics.has('eraser') || this.rubs<=0) return false;
    this.erased = Number(this.erased)+1;
    ShopArt.erase(document.getElementById('board').children[i],digit);
    return true;
  },

  // 每填一格重新计算下一步的基础解法。
  use(id) {
    if (!this.can(id)) return;
    Weapons.cancel();
    Game.tick();
    if (Game.status !== 'playing') return UI.refresh();
    if (!this.can(id)) return;
    this.wake();
    if (id === 'dice') return this.roll();
    this.count++;
    Game.spec.hurt = true;
    Game.hp -= this.c.cost;
    for (let n=0;n<this.c.cells && Game.status==='playing';n++) {
      const move = Skills.sample(Mobs.candidates(),1)[0];
      if (!move) break;
      UI.fill(move.i,move.digit,true,n>0);
    }
    if (Combo.pending && Game.status==='playing') Weapons.ultimate();
  },

  // 调试固定点数只接受合法整数。
  face() {
    return Number.isInteger(this.fixed) && this.fixed>=1 && this.fixed<=this.c.sides ?
      this.fixed : 1+Math.floor(Math.random()*this.c.sides);
  },

  // 掷骰期间禁止重复输入，已有的怀表继续按真实时间倒计时。
  roll() {
    this.used = true;
    const face=this.face();
    const value=face===1 && this.boosted('dice')?3:face;
    Game.status = 'rolling';
    Sound.fx('骰子');
    this.value=value;
    if (!Magic.pause) Magic.pause = {start:performance.now(),wall:Date.now()};
    Anim.interrupt();
    Items.refresh();
    Save.battle();
    ShopArt.roll(value,()=>{
      if (!Magic.watch) Magic.resume(this.c.rollMs);
      Game.status = 'playing';
      this.resolve(value);
      UI.refresh();
    });
  },

  // 临时剑伤害独立于永久强化上限。
  resolve(value) {
    const c = this.c, spec = Game.spec;
    if (value === 1 || value === 3) {
      const seconds = value === 1 ? -c.loss : c.gain;
      Anim.pushBack();
      Game.deadline += seconds*1000;
      Items.floatTime(seconds);
    }
    if (value === 4) {
      Hearts.full(); Game.hp = Math.min(Game.maxHp,Game.hp+c.heal);
      Game.shielded += c.shield;
    }
    if (value === 5) spec.enchanted = c.sword;
    if (value === 6) {
      Achievements.unlock('命运之六');
      BattleLog.damage('relic',spec.boss?Math.min(Game.monsterHp,Math.ceil(spec.initial*c.fraction)):Game.monsterHp);
      Game.monsterHp = spec.boss ? Math.max(0,Game.monsterHp-Math.ceil(spec.initial*c.fraction)) : 0;
      Game.checkVictory();
    }
    ShopArt.notice(['','怪物偷笑了一声。','骰子滚进了桌底。','时间 +'+c.gain+' 秒',
      '回血 +'+c.heal+' · 护盾 +'+c.shield,'本关剑伤害 +'+c.sword,spec.boss?'重击！':'秒杀！'][value],'dice');
    Game.tick();
  }
};
