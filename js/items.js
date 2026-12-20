const Items = (() => {
  const cfg = Config.items;
  const all = { ...cfg.types, ...cfg.advanced };
  const slots = document.getElementById('slots');
  const choices = document.getElementById('choices');
  const cancel = document.getElementById('cancel');
  const next = document.getElementById('continue');
  const prompt = document.querySelector('dialog p');
  let update, pending, busy = false;
  const paths = {
    sword: 'M12 31 L33 6 L43 4 L41 15 L18 36 Z M7 26 L23 41 M14 34 L5 43 M20 28 L36 11',
    heart: 'M24 42 C-16 15 14 -5 24 13 C36 -5 62 16 24 42 Z M17 23 L31 23 M24 16 L24 30',
    clock: 'M20 4 L29 4 M24 4 L24 10 M37 13 L41 9 M24 16 L24 27 L33 30 M24 10 C48 10 47 44 24 44 C1 44 1 10 24 10 Z',
    time: 'M10 6 Q25 5 38 6 L38 10 L10 10 Z M10 38 L38 38 L38 42 Q24 43 10 42 Z M14 10 C13 21 22 20 22 24 C22 28 13 28 14 38 M34 10 C35 20 26 21 26 24 C26 28 35 29 34 38 M18 16 Q24 18 30 16 L24 21 Z M18 36 L24 32 L30 36 M24 26 L24 28',
    heal: 'M18 11 L17 5 L31 5 L30 11 M16 11 L32 11 L32 15 L16 15 Z M19 15 L19 19 C0 29 10 43 24 43 C40 43 46 28 29 19 L29 15 M11 28 Q17 25 24 28 T37 28 M24 30 L24 38 M20 34 L28 34 M15 32 L16 35',
    ...WeaponArt.paths
  };

  // 卡片和背包共用略带倾斜的手绘图。
  function icon(id) {
    const base = all[id].base;
    const path = '<path d="' + paths[base || id] + '"/>';
    const border = '<path d="M2 4 L45 3 L46 46 L3 45 Z M5 7 L42 6 L43 43 L6 42 Z" stroke-width="1.6"/>';
    const star = '<path fill="#fffdf4" d="M40 -3 L43 4 L51 5 L45 10 L46 18 L39 14 L32 17 L34 9 L28 4 L36 4 Z"/>';
    return '<svg viewBox="0 0 48 48" aria-hidden="true">' +
      (base ? border + '<g transform="translate(5 6) scale(.77)">' + path + '</g>' + star : path) + '</svg>';
  }

  // 灰色状态与键盘使用共用同一判断。
  function usable(id) {
    if (Game.spec.rule === 'seal' && Game.status === 'playing') return false;
    if (all[id]?.weapon) return Weapons.usable(id);
    if (all[id]?.hp) return Game.hp < Game.maxHp;
    return !!id;
  }

  // 只更新变动的格子，避免计时刷新打断动画。
  function refresh() {
    Magic.refresh();
    Relics.refresh();
    const sealed = Game.spec.rule === 'seal' && Game.status === 'playing';
    slots.classList.toggle('sealed', sealed);
    slots.classList.toggle('expanded',Game.slots.length>cfg.slots);
    for(let i=cfg.slots;i<cfg.keys.length;i++)slots.children[i].hidden=i>=Game.slots.length;
    Game.slots.forEach((id, i) => {
      const button = slots.children[i];
      const stolen = Skills.stolen?.index === i;
      // 出手时已预留道具，爪子合拢时才撤下图标。
      if (stolen && !Skills.stolen.grabbed) id = Skills.stolen.item;
      button.classList.toggle('stolen', stolen && Skills.stolen.grabbed);
      const item = all[id];
      if (button.dataset.id !== (id || '')) {
        button.dataset.id = id || '';
        button.innerHTML = '<kbd>' + cfg.keys[i] + '</kbd>' +
          '<svg class="lock" viewBox="0 0 32 32"><path fill="#faf8ef" d="M9 14 Q8 -5 23 6 Q25 8 24 14 M5 13 L27 12 L28 28 L5 29 Z M16 19 L16 23"/></svg>' +
          (item ? icon(id) + '<span>' + item.name + '</span>' : '');
      }
      button.classList.toggle('unusable', !!id && !pending && !usable(id));
      const reason = stolen ? '已被偷走，打倒它后归还' : pending ? '点击替换' : sealed ? '封印中' :
        Game.status !== 'playing' ? '战斗时可用' : usable(id) ? '按 '+cfg.keys[i]+' 使用' :
        item?.hp ? '血量已满' : id==='reflect' ? '已举盾' : '没有可填空格';
      const shown = item || (stolen && all[Skills.stolen.item]);
      Tips.set(button,...(shown ? [shown.name,shown.description,reason] : []));
      button.disabled = stolen || busy || (!pending && (Game.status !== 'playing' || !usable(id)));
    });
  }

  // 先检查实际截止时间，避免在最后一次计时刷新前续命。
  function use(i) {
    if(i>=Game.slots.length)return;
    if (Weapons.aim) {
      if (Weapons.aim.slot===i) return Weapons.cancel();
      Weapons.cancel();
    }
    const id = Game.slots[i];
    if (Skills.stolen?.index === i || Game.status !== 'playing' || !usable(id)) return;
    Game.tick();
    if (Game.status !== 'playing') return update();
    Relics.wake();
    const item = all[id];
    if (item.weapon) return Weapons.use(i,id);
    BattleLog.use(Game.slots[i]);
    Game.slots[i] = null;
    const type = item.base || id;
    if (type === 'time') {
      Anim.pushBack();
      Game.deadline += item.seconds * 1000;
      Game.tick();
      floatTime(item.seconds);
    } else if (type === 'heal') {
      Game.hp = Math.min(Game.maxHp, Game.hp + item.hp);

    }
    update();
  }

  // 填对和沙漏共用飘字，填对时缩小并淡化。
  function floatTime(seconds, small = false) {
    const label = document.createElement('b');
    label.className = small ? 'bonus small' : 'bonus';
    if (seconds < 0) label.style.color = '#e28383';
    label.textContent = (seconds < 0 ? '−' : '+') + Math.abs(seconds) + (small ? '' : '秒');
    document.getElementById('time').after(label);
    label.animate([{ transform: 'translateY(22px)' }, { opacity: 0 }], cfg.floatMs)
      .onfinish = () => label.remove();
  }

  // 高级道具不包含永久强化。
  function advanced() {
    const pool = Object.values(cfg.advanced).filter(item => !item.stat);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // 普通三选一排除已展示的卡片。
  function draw(exclude = []) {
    if (Game.spec.rule) {
      const pool = Object.values(cfg.advanced).filter(item => Game.reward(item) === item);
      return pool[Math.floor(Math.random() * pool.length)];
    }
    const types = Object.values(cfg.types).filter(item=>!exclude.includes(item.id));
    let roll = Math.random() * types.reduce((sum, item) => sum + item.weight, 0);
    return types.find(item => (roll -= item.weight) < 0);
  }

  // 取消时保留原来的三张卡片。
  function choose(card = null) {
    pending = card;
    for (const option of choices.children) {
      option.disabled = !!card;
      option.classList.toggle('picked', option === card);
    }
    cancel.hidden = !card;
    slots.classList.toggle('replace', !!card);
    prompt.textContent = card ? '背包已满，点旧道具替换' : '';
    // 满包时可先喝一瓶旧药，再把新物品放进腾出的格子。
    if(card && Game.hp<Game.maxHp){
      const i=Game.slots.findIndex((id,j)=>all[id]?.hp && Skills.stolen?.index!==j);
      if(i>=0){
        const b=document.createElement('button'),id=Game.slots[i];
        b.textContent='喝掉'+all[id].name+'并收下';
        b.onclick=()=>{
          if(busy || pending!==card || Game.slots[i]!==id)return;
          BattleLog.use(id);
          Game.hp=Math.min(Game.maxHp,Game.hp+all[id].hp);
          UI.rebuildHearts();
          collect(card,i);
        };
        prompt.append(b);
      }
    }
    refresh();
  }

  // 弹窗仅在倒地结束后由界面调用。
  function offer(cards) {
    Magic.rewardPending = Game.spec.boss && !Game.spec.rule && !Game.spec.final;
    if (Magic.rewardPending) {
      if (Game.level===Config.boss.interval && !cards) return Magic.offer(next.closest('dialog'));
      next.textContent = Config.rewards.label(Config.rewards.ordinary);
      next.dataset.cash = Config.rewards.ordinary;
    }
    document.getElementById('picks').textContent = Magic.rewardPending ? '普通道具 · 下一轮为魔法道具' : '';
    choices.replaceChildren();
    for (let i = 0; i < cfg.choices; i++) {
      const item = cards ? all[cards[i]] : draw(Array.from(choices.children,b=>b.dataset.id));
      const card = document.createElement('button');
      card.dataset.id = item.id;
      Tips.set(card,item.name,item.description);
      card.innerHTML = icon(item.id) + item.name + '<small>' + item.description + '</small>';
      card.onclick = () => {
        if (item.stat) {
          Game.upgrade(item);
          return next.click();
        }
        const index = Game.slots.findIndex((id, i) => !id && Skills.stolen?.index !== i);
        if (index < 0) choose(card);
        else collect(card, index);
      };
      choices.append(card);
      card.animate({ transform: ['scale(.4)', 'scale(1.07)', 'scale(1)'], opacity: [0, 1, 1] },
        { duration: cfg.popMs, delay: i * cfg.staggerMs, fill: 'backwards' });
    }
    Save.step('cards',Array.from(choices.children,b=>b.dataset.id));
  }

  // 事件奖励也走原来的背包替换和飞入动画，取消即放弃道具。
  function exchange(done, item = draw(), gift = false) {
    const index = Game.slots.indexOf(null);
    if (index >= 0) {
      BattleLog.gain();
      Game.slots[index] = item.id;
      Sound.fx('拿到道具');
      refresh();
      Weapons.learned(item.id,index);
      return done(true);
    }
    const dialog = next.closest('dialog');
    dialog.classList.add('reward');
    dialog.querySelector('h2').textContent = item.name;
    const card = document.createElement('button');
    card.dataset.id = item.id;
    Tips.set(card,item.name,item.description);
    card.innerHTML = icon(item.id) + item.description;
    choices.append(card);
    cancel.textContent = gift ? Config.rewards.label(Config.rewards.gift) : '取消';
    next.hidden = true;
    choose(card);
    dialog.show();
    // 完成或取消后恢复三选一的按钮行为。
    exchangeDone = accepted => {
      exchangeDone = null;
      if (!accepted && gift) ShopArt.cashOut(Config.rewards.gift);
      cancel.textContent = '取消';
      next.hidden = false;
      dialog.close();
      close();
      done(accepted);
    };
  }

  let flight, exchangeDone;
  // 锁定选择，旧图淡出后把图标飞到指定格，落地再切关。
  async function collect(card, i) {
    if (busy || Skills.stolen?.index === i) return;
    busy = cancel.disabled = true;
    for (const option of choices.children) option.disabled = true;
    slots.classList.remove('replace');
    refresh();
    const target = slots.children[i];
    const source = card.querySelector('svg');
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const flying = source.cloneNode(true);
    flying.classList.add('flying');
    Object.assign(flying.style, { left: from.x + 'px', top: from.y + 'px', width: from.width + 'px' });
    document.body.append(flying);
    const replacing = !!Game.slots[i];
    BattleLog.gain();
    Game.slots[i] = card.dataset.id;
    Sound.fx('拿到道具');
    if (!exchangeDone) {
      delete next.dataset.cash;
      Save.step('picked',Magic.rewardPending);
    }
    const current = flight = { flying, target };
    source.style.visibility = 'hidden';
    if (replacing) {
      await target.animate({ opacity: [1, 0] }, { duration: cfg.fadeMs, fill: 'forwards' }).finished.catch(() => {});
      if (current !== flight) return;
    }
    const x = to.x + to.width / 2 - from.x - from.width / 2;
    const y = to.y + to.height / 2 - from.y - from.height / 2;
    await flying.animate([{ transform: 'none' }, { transform: 'translate(' + x + 'px,' + y + 'px) scale(.45)' }],
      { duration: cfg.flyMs, easing: 'ease-in-out' }).finished.catch(() => {});
    if (current !== flight) return;
    flight = null;
    flying.remove();
    target.getAnimations().forEach(animation => animation.cancel());
    busy = cancel.disabled = false;
    card.remove();
    choose();
    Weapons.learned(Game.slots[i],i);
    if (exchangeDone) return exchangeDone(true);
    next.click();
  }

  // 清理奖励状态，避免阵亡弹窗残留卡片。
  function close() {
    // 飞行中也可结束本轮，保留已经确定的选择。
    if (flight) {
      for (const el of [flight.target, flight.flying]) el.getAnimations().forEach(anim => anim.cancel());
      flight.flying.remove();
      flight = null;
      busy = cancel.disabled = false;
    }
    document.getElementById('picks').textContent = '';
    choices.replaceChildren();
    choose();
  }

  // 每格始终绑定固定下标，替换模式只接受点选。
  function init(refreshUI) {
    update = refreshUI;
    cancel.onclick = () => exchangeDone ? exchangeDone() : choose();
    slots.style.setProperty('--pulse', cfg.pulseMs + 'ms');
    for (let i = 0; i < cfg.keys.length; i++) {
      const button = document.createElement('button');
      button.onclick = () => pending ? collect(pending, i) : use(i);
      slots.append(button);
    }
    Magic.init(slots);
  }

  return { draw, advanced, exchange, icon, init, use, refresh, offer, close, floatTime };
})();
