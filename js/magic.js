const Magic = {
  cfg: Config.magic,
  offset: 0,

  // 魔法格只在视觉上紧邻背包，普通道具仍只读写四格。
  init(slots) {
    const button = this.button = document.createElement('button');
    button.id = 'magic';
    button.onclick = () => this.use();
    slots.append(button);
    document.documentElement.style.setProperty('--glow', this.cfg.glow);
    document.documentElement.style.setProperty('--violet', this.cfg.ink);
  },

  // 新关重置战斗时钟。调试局每关补发一次。
  start() {
    this.offset = 0;
    this.skipped = this.rewardPending = false;
    this.cast = this.pause = this.watch = null;
    if (Object.hasOwn(this.cfg.types, this.debug)) this.item = this.debug;
  },

  // 返回手动使用的限制原因。
  reason() {
    if (this.item === 'phoenix') return '阵亡时自动使用';
    if (this.item === 'wings' && Game.spec.boss) return '这里飞不出去';
    if (Game.spec.rule === 'seal') return '封印中';
    return '';
  },

  // 悬停说明同时展示效果与限制。
  refresh() {
    const b = this.button, item = this.cfg.types[this.item];
    const reason = this.reason();
    b.disabled = Game.status !== 'playing' || !item;
    b.classList.toggle('unusable', !!item && (b.disabled || !!reason && this.item !== 'phoenix'));
    if (b.dataset.magic !== (this.item || '')) {
      b.dataset.magic = this.item || '';
      b.innerHTML = '<kbd>T</kbd>' + MagicArt.frame +
        (item ? MagicArt.icon(this.item) + '<span>' + item[0] + '</span>' : '');
    }
    Tips.set(b,...(item ? [...item,reason || (b.disabled ? '战斗时可用' : '按 T 使用')] : []));
  },

  // 独立的第二轮，换装确认不进入普通背包替换模式。
  offer(dialog, cards=Skills.sample(Object.keys(this.cfg.types), this.cfg.choices)) {
    Save.step('magic',cards);
    this.rewardPending = false;
    const choices = dialog.querySelector('#choices'), next = dialog.querySelector('#continue');
    dialog.querySelector('h2').textContent = '魔法道具';
    next.textContent = Config.rewards.label(Config.rewards.magic);
    next.dataset.cash = Config.rewards.magic;
    for (const id of cards) {
      const card = document.createElement('button');
      const [name, description] = this.cfg.types[id];
      card.dataset.id = id;
      Tips.set(card,name,description);
      card.innerHTML = MagicArt.icon(id) + name + '<small>' + description + '</small>';
      const take = () => {
        delete next.dataset.cash;
        BattleLog.gain();
        this.item = id;
        next.click();
      };
      card.onclick = () => {
        if (!this.item) return take();
        dialog.querySelector('h2').textContent = '要用它换掉 ' + this.cfg.types[this.item][0] + ' 吗？';
        choices.replaceChildren(card);
        card.disabled = true;
        const swap = document.createElement('button');
        swap.textContent = '换掉';
        swap.onclick = take;
        swap.id = 'swapMagic';
        next.before(swap);
        swap.focus();
      };
      choices.append(card);
    }
  },

  // 招式使用单调时钟，关卡截止时间使用墙钟，总用时始终读取真实时间。
  now() {
    return (this.pause?.start ?? this.lesson?.start ?? performance.now()) - this.offset;
  },
  // 暂停期间仍可在固定基准上加时。
  wall() {
    return this.pause?.wall ?? this.lesson?.wall ?? Date.now();
  },
  // 时停跨后台标签时只补回规定的时长。
  resume(limit = Infinity) {
    if (!this.pause) return;
    this.offset += Math.min(limit, performance.now() - this.pause.start);
    Game.deadline += Math.min(limit, Date.now() - this.pause.wall);
    Relics.mask = false;
    this.pause = this.watch = null;
    this.clock();
  },
  // 结束时立即恢复正常倒计时样式。
  tick() {
    if (!Weapons.volley && this.watch && (Date.now() >= this.watch || document.querySelector('dialog[open]'))) {
      this.resume(Relics.mask ? Config.relics.maskMs : this.cfg.watchMs);
    }
  },
  // 在原计时器下标注剩余时停秒数，不改变布局高度。
  clock() {
    const time = document.getElementById('time');
    const left = this.watch - (this.lesson?.wall ?? Weapons.volley?.wall ?? Date.now());
    document.getElementById('play').classList.toggle('stopped', !!this.watch);
    time.classList.toggle('masked',!!Relics.mask);
    const sec = Math.ceil(Math.max(0,left)/1000);
    if (this.watch) time.dataset.freeze = Relics.mask ? '面具 '+sec+'秒' :
      '时停 '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    else if (time.hasAttribute('data-freeze')) delete time.dataset.freeze;
    time.classList.toggle('warning', !!this.watch && !Relics.mask && left <= this.cfg.warningMs);
  },

  // 使用前先结算临界超时，避免同一件道具重复触发。
  use() {
    if (!this.item || Game.status !== 'playing') return;
    Game.tick();
    if (Game.status !== 'playing') return UI.refresh();
    const reason = this.reason();
    if (reason) return MagicArt.notice(reason);
    Relics.wake();
    Weapons.cancel();
    this.begin(this.item);
  },

  // 只有勇士的失败入口可以调用，超时复活保留血量。
  revive() {
    const eaten = !Game.seconds;
    this.begin('phoenix');
    this.cast.eaten = eaten;
    if (!eaten) Game.hp = Math.ceil(Game.maxHp * this.cfg.fraction);
    else {
      Game.deadline = this.wall() + Game.spec.seconds * this.cfg.fraction * 1000;
      Game.seconds = Math.ceil(Game.spec.seconds * this.cfg.fraction);
      if (Mobs.active) Mobs.end();
      Mobs.effect = null;
      if (Mobs.id === 'bat') Mobs.resetBite();
    }
    UI.refresh();
  },

  // 时停保留操作，其余演出期间锁定所有战斗输入。
  begin(id) {
    BattleLog.use(id);
    Sound.fx(({watch:'怀表',blade:'大刀',wings:'翅膀',phoenix:'凤凰'})[id]);
    if (Magic.pause) this.resume();
    this.item = null;
    this.pause = { start: performance.now(), wall: Date.now() };
    if (id === 'watch') this.watch = this.pause.wall + this.cfg.watchMs;
    else {
      Game.status = 'magic';
      const f = this.cast = { id, start: this.pause.start, t: 0 };
      if (id === 'quill') {
        const empty = Game.board.flatMap((d,i) => d || (Game.spec.room && Dungeon.blocked(i)) || (Game.spec.queen && !Skills.open(i)) ? [] : [i]);
        f.cells = Skills.sample(empty, Math.ceil(empty.length * this.cfg.fraction));
        f.next = 0;
        Guide.clear();
      }
    }
    Anim.interrupt();
    if (id !== 'phoenix') UI.refresh();
  },

  // 直接写入答案，不走剑、暴击、格挡和加时。只化解命中的目标。
  write(i) {
    if(Game.spec.room && (Game.board[i] || Dungeon.blocked(i)))return;
    Sound.fx('羽毛笔');
    Skills.burns.delete(i);
    Game.board[i] = Game.answer[i];
    Game.remaining--;
    const damage=Math.min(Game.monsterHp,this.cfg.damage * (Game.spec.room?Dungeon.fill(i):1) * (Game.spec.witch ? Witch.correct(i) : 1));
    Game.monsterHp-=damage;
    BattleLog.fill('quill',damage);
    if (Mobs.id === 'bat') Mobs.resetBite();
    if(Game.spec.pack) Pack.hit(Game.answer[i]);
    if (Mobs.active?.targets.includes(i) || Mobs.shield === Game.answer[i]) {
      Mobs.shield = null;
      Mobs.feedback('打断！');
      Mobs.end();
    }
    Save.battle();
    MagicArt.write(i);
    UI.syncSkills();
    UI.highlight();
  },

  // 按实际帧进度补写漏帧的数字，最后一帧统一检查胜负。
  advance(now) {
    const f = this.cast;
    if (!f) return;
    f.t = Math.min(1, Math.max(0, (now - f.start) / this.cfg.duration[f.id]));
    if (f.cells) {
      while (f.next < Math.floor(f.t * f.cells.length)) this.write(f.cells[f.next++]);
      MagicArt.pen(f);
    }
    if (f.id === 'blade' && !f.damage && f.t >= this.cfg.impact) {
      f.damage = Math.ceil(Game.spec.initial * this.cfg.fraction);
      BattleLog.damage('item',Math.min(Game.monsterHp,f.damage));
      Game.monsterHp = Math.max(0, Game.monsterHp - f.damage);
      if(Game.spec.pack) Pack.hit();
      Save.battle();
      MagicArt.shake();
    }
    if (f.t < 1) return;
    this.cast = null;
    this.resume();
    Game.status = 'playing';
    if (f.id === 'wings') {
      this.skipped = true;
      Game.finish('won');
    } else if (f.id === 'phoenix') {
      MagicArt.notice('凤凰羽毛化成了灰。');
      if(Game.spec.room)Game.checkVictory();
    }
    else Game.checkVictory();
    UI.refresh();
  }
};
