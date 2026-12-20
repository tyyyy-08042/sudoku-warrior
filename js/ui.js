const UI = (() => {
  // 简化按编号查找页面元素的操作。
  const get = id => document.getElementById(id);
  const dialog = document.querySelector('dialog');
  const cells = get('board').children;
  let selected = -1;
  let timer;

  // 分钟可超过两位，秒数始终补齐两位。
  function formatTime(seconds) {
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  // 事件和商店保留原有心形，开局和换关直接同步。
  function rebuildHearts(reset = false) {
    updateHearts(reset);
  }

  // 统一比较两次刷新之间的血量与上限。
  function updateHearts(reset = false) {
    Hearts.sync(get('hearts'), reset);
  }

  function refresh(clockOnly=false,displayOnly=false) {
    if (Weapons.aim?.touch && Game.status!=='playing') Weapons.cancel();
    if (!clockOnly) Save.battle();
    get('pause').hidden=!Save.inBattle();
    const { level, seconds, status } = Game;
    ShopArt.wallet();
    get('level').textContent = `第 ${Config.chapter(level)} 章 · ${level}/${Config.lastLevel}` +
      (Game.spec.boss ? '' : ' · ' + (Mobs.id ? Config.mobs.types[Mobs.id][1] : '热身'));
    get('boss').hidden = !Game.spec.boss;
    Feedback.clock();
    get('time').textContent = formatTime(seconds);
    get('boss').querySelector('b').textContent = Game.spec.pack ? '狼群' : Game.spec.queen ? '暗黑女王' : Game.spec.witch ? '女巫' : Game.spec.robbery ? '商人' : Game.spec.rule ?
      '挑战 ' + Config.challenge.rules[Game.spec.rule][0] : Game.spec.final ? '魔王' : 'Boss';
    get('boosts').textContent = [
      Game.sword > Config.sword && '剑×' + Game.sword,
      Game.healthBonus && '血量上限 +' + Game.healthBonus,
      Game.bonus && '时间'+(Game.bonus>0?'+':'') + Game.bonus + '秒'
    ].filter(Boolean).join(' · ');
    Magic.clock();
    updateHearts();
    syncKeys();
    Items.refresh();
    if (displayOnly || status === 'weapon' || status === 'playing' || status === 'learning' || status === 'magic' || status === 'rolling') return;
    clearInterval(timer);
    if (Magic.skipped) return get('continue').click();
    Anim.finish(() => Shop.reward(showResult));
  }

  // 在最后一帧之后显示结算按钮。
  function showResult(cards) {
    if (Game.status === 'cleared') return Endings.play();
    const { level, status } = Game;
    if (status === 'lost') Story.resetAfterLoss();
    const won = status === 'won';
    dialog.querySelector('h2').textContent = won ? '第 ' + level + ' 关通过！' : '勇士阵亡';
    dialog.querySelector('p').textContent = won ? '' : (Game.seconds ? '' : '勇士被怪物吃掉了…… ') + '你闯到了第 ' + level + ' 关';
    get('continue').textContent = won ? '放弃剩余奖励' : '重新开始';
    dialog.classList.toggle('reward', won);
    get('resultBest').textContent = won ? '' : bestText();
    get('record').hidden = won || !Game.newBest;
    if (Game.spec.rule) {
      if (won) dialog.querySelector('h2').textContent = '挑战成功！';
      else dialog.querySelector('p').textContent = '挑战失败…… 你闯到了第 ' + level + ' 关';
    }
    if (Game.spec.voluntary) dialog.querySelector('h2').textContent='你选择了死亡';
    else if (!won && Game.spec.witch && !Game.spec.pack && !Game.spec.queen) dialog.querySelector('p').textContent='你变成了她锅里的汤。';
    if (!won && Game.spec.robbery) dialog.querySelector('p').textContent = '你倒在了商人的脚边。';
    dialog.querySelector("h2").textContent += " · " + Config.modes[Config.mode][0];
    dialog.querySelector('[data-report]')?.remove();
    if (won) {
      Items.offer(cards);
      dialog.show();
    } else {
      BattleLog.attach(dialog);
      dialog.showModal();
      if (Game.newBest) get('record').animate(
        { transform: ['scale(.5)', 'translateY(-8px) scale(1.2)', 'scale(1)', 'translateY(-4px)', 'scale(1)'] },
        Config.recordMs);
    }
  }

  // 调试局可能还没有任何正式纪录。
  function bestText() {
    if (Game.fastest !== null) return '已通关 · 最快 ' + formatTime(Game.fastest);
    return Game.best ? '最高纪录：第 ' + Game.best + ' 关' : '';
  }

  // 重复点击数字取消选择，空格仍保留输入焦点。
  function select(index) {
    if (Game.status !== 'playing' || !cells[index] || Skills.burns.has(index)) return;
    selected = selected === index && Game.board[index] ? -1 : index;
    Sound.fx('选格');
    highlight();
  }

  // 只比较棋盘上已有的数字，忽略临时闪红的错误输入。
  function highlight() {
    const index = selected, digit = Game.board[index];
    Resonance.preview(cells,index);
    const n = Game.spec.size;
    Array.from(cells).forEach((cell, i) => {
      cell.classList.toggle('selected', i === index);
      cell.classList.toggle('same', !Game.story.eye && !!digit && Game.board[i] === digit);
      cell.classList.toggle('peer', index >= 0 && (Math.floor(i / n) === Math.floor(index / n) ||
        i % n === index % n || Sudoku.box(i, Game.spec) === Sudoku.box(index, Game.spec)));
    });
  }

  // 新输入可以立即覆盖红字，取消旧回调以免擦掉正确数字。
  function fill(index, digit, hint = false, follow = false) {
    const cell = cells[index];
    if (!cell || Game.status !== 'playing' || !Skills.open(index)) return;
    const protectedBefore = Game.shielded;
    const correct = Game.enter(index, digit, seconds => {
      Anim.pushBack();
      Items.floatTime(seconds, true);
    }, hint);
    if (correct !== undefined) {
      if (Game.status !== 'magic') Anim.strike(correct, !correct && protectedBefore, follow);
      clearTimeout(cell.flashTimer);
      cell.classList.remove('error');
      cell.textContent = digit;
      if (!correct) {
        cell.classList.add('error');
        cell.flashTimer = setTimeout(() => {
          cell.textContent = '';
          cell.classList.remove('error');
        }, Config.flashMs);
      } else {
        highlight();
        if (hint) cell.animate([{ color: '#1681ce' }, {}], Config.flashMs);
      }
    }
    if (correct && Combo.pending && Game.status==='playing') {
      if (!hint || follow) Weapons.ultimate();
    }
    refresh();
  }

  // 方向键跳过已锁定的格子，行列边缘停止。
  function onKey(event) {
    if (get('rest').open || document.querySelector('.buildPick[open]')) return;
    if (event.key==='Escape' && !event.repeat && Save.inBattle()) {
      event.preventDefault();
      return Save.pause();
    }
    if (Shop.puzzle) {
      if (!event.repeat && /^[1-9]$/.test(event.key)) Shop.answer(+event.key);
      return;
    }
    if (Endings.active || document.querySelector('#journal[open],.archive[open]') || event.target.closest?.('#library')) return;
    if (event.target.closest?.('#modes')) return;
    if (event.target===get('restart') || (event.target===get('pause') && event.key==='Enter')) return;
    if (Game.status === 'start' && event.key === 'Enter' && !event.repeat) {
      event.preventDefault();
      return get("start").click();
    }
    if (Game.status !== 'playing') return;
    if (Weapons.aim) return Weapons.key(event);
    if (!event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
      if (event.key.toUpperCase() === 'H') return Help.open();
      if (event.key.toUpperCase() === 'D') return Relics.use('dice');
      if (event.key.toUpperCase() === 'F') return Relics.use('pencil');
    }
    if (event.key.toUpperCase() === 'T' && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) return Magic.use();
    const slot = Config.items.keys.indexOf(event.key.toUpperCase());
    if (slot >= 0 && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) Items.use(slot);
    const moves = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    if (/^[1-9]$/.test(event.key) && !event.repeat && !Game.completed(+event.key)) fill(selected, +event.key);
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    if (selected < 0) return select(Skills.empty()[0]);
    const [dr, dc] = moves[event.key];
    const n = Game.spec.size;
    let row = Math.floor(selected / n), col = selected % n;
    while (true) {
      row += dr;
      col += dc;
      if (row < 0 || row >= n || col < 0 || col >= n) return;
      const i = row * n + col;
      if (Skills.open(i)) return select(i);
    }
  }

  // 按当前尺寸重建棋盘、宫线和数字按钮。
  function start(level, hp, rule) {
    if (Game.status === 'story') return;
    if (Game.status==='won' && !rule && level>Game.level) Save.step('chapter',level);
    if(Game.status!=='won') Sound.resetMusic();
    Story.before(level, rule, () => {
      if(!level && !rule && !Save.debug)return Builds.offer(true,id=>begin(level,hp,rule,false,id));
      begin(level,hp,rule);
    });
  }

  // 章节卡结束后才启动倒计时。
  function stop() {
    clearInterval(timer);
    Feedback.clear();
    Anim.cover();
  }

  function begin(level, hp, rule, restoring=false, starter) {
    stop();
    document.querySelector('.shopNote')?.remove();
    if (!restoring) {
      Game.start(level, hp, rule, starter);
      Story.enter();
    } else Story.paint();
    if (Game.spec.penalty) Items.floatTime(Game.spec.penalty);
    rebuildHearts(true);
    GearArt.refresh();
    selected = -1;
    get('intro').hidden = true;
    get('play').hidden = false;
    const { size, rows, cols } = Game.spec;
    get('board').classList.toggle('large', size === 9);
    Anim.enter(Game.spec.initial);
    get('play').style.setProperty('--n', size);
    get('board').replaceChildren();
    get('keys').replaceChildren();
    Game.board.forEach((digit, i) => {
      const cell = document.createElement('div');
      const r = Math.floor(i / size), c = i % size;
      cell.className = digit ? 'cell given' : 'cell';
      if (r) cell.style.borderTop = r % rows ? '1px solid #89877e' : '3px solid';
      if (c) cell.style.borderLeft = c % cols ? '1px solid #89877e' : '3px solid';
      if (digit) cell.textContent = digit;
      cell.onpointermove = e => { if (!TouchUI.finger(e)) Weapons.point(i,e); };
      cell.onclick = e => Weapons.aim ? Weapons.point(i,e,true) : select(i);
      get('board').append(cell);
    });
    for (let d = 1; d <= size; d++) {
      const key = document.createElement('button');
      key.textContent = d;
      key.onpointerenter = e => { if (!TouchUI.finger(e)) Weapons.number(d); };
      key.onclick = () => {
        key.blur();
        if (Weapons.aim) return Weapons.number(d,true);
        fill(selected, d);
      };
      get('keys').append(key);
    }
    if (!restoring) Pace.ready();
    const won=Game.status==='won';
    refresh(false,won);
    if (won) return;
    get('help').hidden = !!(Game.spec.robbery || Game.spec.witch && !Demo.extra(Game.spec));
    if (Witch.direct) return Witch.openDirect();
    if (!restoring || restoring==='learning') {
      Help.open(true);
      if (Game.status === 'playing') Relics.freeze();
    }
    Save.battle();
    if (document.hidden) Save.pause();
    timer = setInterval(() => {
      if (Magic.lesson) return;
      if (Date.now()-Save.last>=Config.saveMs) Save.battle();
      const before = Game.seconds;
      Game.tick();
      if (before !== Game.seconds || Game.status === 'won' || Game.status === 'lost') refresh(true);
      else Magic.clock();
    }, Config.tickMs);
  }

  // 规则只抽一次，接受时沿用门前预告的结果。
  function gate(saved) {
    const rules = Config.challenge.rules;
    const keys = Object.keys(rules);
    const rule = saved || keys[Math.floor(Math.random() * keys.length)];
    Save.step('gate',rule);
    dialog.classList.remove('reward');
    dialog.querySelector('h2').textContent = '接受挑战吗？';
    dialog.querySelector('p').textContent = '规则：' + rules[rule].join(' —— ');
    get('resultBest').textContent = '成功：高级奖励三选一 / 失败：勇士阵亡';
    get('continue').innerHTML = '不了，继续前进<small>回 ' + Config.events.smallHeal + ' 血</small>';
    get('accept').hidden = false;
    get('accept').onclick = () => {
      dialog.close();
      get('accept').hidden = true;
      start(Game.level, Game.hp, rule);
    };
    dialog.showModal();
  }

  // 绑定只需注册一次的页面事件。
  function init() {
    Help.init();
    Diary.init();
    Game.readBest();
    get('best').textContent = bestText();
    Anim.init(get('cover'), get('battle'));
    dialog.oncancel = event => event.preventDefault();
    Items.init(refresh);
    get('continue').onclick = () => {
      const button=get('continue');
      if (button.dataset.cash) {
        ShopArt.cashOut(Number(button.dataset.cash));
        delete button.dataset.cash;
      }
      get('swapMagic')?.remove();
      Items.close();
      if (Magic.rewardPending) return Magic.offer(dialog);
      dialog.close();
      if (!get('accept').hidden) {
        Hearts.full(); Game.hp = Math.min(Game.maxHp, Game.hp + Config.events.smallHeal);
        get('accept').hidden = true;
      }
      else if (Game.status === 'won' && !Game.spec.rule && !Game.spec.final) {
        return Events.afterReward(() => {
          if (Game.level % Config.chapterSize === 0) gate();
          else start(Game.level + 1, Game.hp);
        });
      }
      if (Game.status === 'won') start(Math.min(Config.lastLevel, Game.level + 1), Game.hp);
      else start();
    };
    document.addEventListener('keydown', onKey);
  }

  // 永久完成标记和临时锁链分别维护。
  function syncKeys() {
    Array.from(get('keys').children).forEach((key,i) => {
      const done = Game.completed(i+1);
      key.classList.toggle('done',done);
      key.disabled = done || (Weapons.aim?.kind==='aim' ?
        !Weapons.targets({...Weapons.aim,digit:i+1}).length : Skills.locks.has(i+1));
      Tips.set(key,done ? '这个数字已经填完了' : '');
    });
  }

  // 火焰命中当前格时，连同行列高亮一起清除。
  function syncSkills() {
    if (Skills.burns.has(selected)) {
      selected = -1;
      highlight();
    }
    Array.from(cells).forEach((cell, i) => cell.classList.toggle('burnt', Skills.burns.has(i)));
    syncKeys();
    Weapons.preview();
    Items.refresh();
  }

  return { stop, gate, showResult, bestText, formatTime, begin, fill, refresh, highlight, init, start, syncSkills, rebuildHearts };
})();
