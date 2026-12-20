const Events = (() => {
  const cfg = Config.events;

  // 比较实际结算前后数值，避免满血、上限封顶时多报奖励。
  function changes(before, result) {
    const details = result.detail ? [result.detail] : [];
    const boost = result.boost;
    if (boost) {
      const capped = Game[boost.stat] === before[boost.stat];
      details.push('获得：' + boost.name + (capped ? '（已达上限）' : ''));
    }
    for (const [key,label] of Object.entries({maxHp:'血量上限', sword:'剑伤害', bonus:'每关时间', baseCrit:'暴击率', hp:'血量'})) {
      const diff = Game[key] - before[key];
      if (!diff || boost?.stat === key || result.shared && ["maxHp","hp"].includes(key)) continue;
      if (key === 'hp' && diff > 0) details.push('恢复 ' + diff + ' 点血量');
      else if (key === 'baseCrit') details.push('暴击率 +' + Math.round(diff*100) + '%');
      else details.push(label + (diff>0?' +':' −') +
        Math.abs(diff) + (key === 'bonus' ? ' 秒' : ''));
    }
    const penalty = Game.story.penalty - before.penalty;
    if (penalty) details.push('下一关时间 ' + (penalty > 0 ? '+' : '−') + Math.abs(penalty) + ' 秒');
    if (result.delta) details.push('理智 ' + (result.delta > 0 ? '+' : '−') + Math.abs(result.delta));
    if (result.lost) details.push('失去：' + result.lost);
    if (result.rewards?.length) details.push('获得：' + result.rewards.map(item => item.name).join('、'));
    return details.join(' · ');
  }

  // 事件只提供内容与效果，弹窗统一处理选择、结果和后续流程。
  function show({ title, description, draw, options, resultMs = cfg.resultMs }, done) {
    const dialog = document.createElement('dialog');
    dialog.className = 'road';
    dialog.innerHTML = '<h2></h2><canvas width="160" height="160"></canvas><p></p><div></div>';
    dialog.querySelector('h2').textContent = title;
    const caption = dialog.querySelector('p');
    caption.textContent = description;
    draw(dialog.querySelector('canvas'));
    if(Game.story.hand || Game.story.foot || Game.story.eye || Game.story.shadow){
      const traveler=document.createElement('canvas');
      traveler.width=160;traveler.height=160;
      traveler.style.display='inline-block';
      dialog.querySelector('canvas').style.display='inline-block';
      caption.before(traveler);
      WitchArt.traveler(traveler.getContext('2d'),77,145,1.25,Game.story);
    }
    const buttons = dialog.querySelector('div');
    let resolved = false, timer;
    // 点击与定时器只允许一个进入下一步。
    function advance() {
      if (!dialog.open) return;
      clearTimeout(timer);
      dialog.close();
      dialog.remove();
      done();
    }
    for (const option of options) {
      const button = document.createElement('button');
      button.textContent = option.label;
      const small = document.createElement('small');
      small.textContent = option.hint;
      button.append(small);
      button.disabled = !!option.disabled;
      button.onclick = async event => {
        event.stopPropagation();
        if (resolved) return;
        resolved = true;
        buttons.replaceChildren();
        const { maxHp, sword, bonus, baseCrit, hp, story } = Game;
        const before = { maxHp, sword, bonus, baseCrit, hp, penalty: story.penalty };
        Save.choice(options.indexOf(option));
        const result = await option.effect(dialog.querySelector('canvas'));
        Save.step('result',{gift:result?.gift,items:result?.rewards?.map(x=>x.id)||[], princess:Save.data?.stage==='drop' && Game.spec.boss});
        UI.rebuildHearts();
        if (!result) return advance();
        caption.textContent = result.text || result;
        if (result.text) buttons.textContent = changes(before, result);
        dialog.onclick = advance;
        timer = setTimeout(advance, resultMs);
      };
      buttons.append(button);
    }
    dialog.oncancel = event => event.preventDefault();
    document.body.append(dialog);
    dialog.showModal();
  }

  // 按钮只暗示理智方向，结果行再显示实际数值。
  function hint(benefit, delta) {
    return [benefit, delta > 0 ? '想起一些事' : delta < 0 ? '忘掉一些事' : ''].filter(Boolean).join(' · ');
  }

  // 普通掉落和重复装备共用拆解奖励。
  function drop(done, roll=Gear.roll()) {
    if (!roll.item) return Save.collect([Items.advanced().id],done,Game.spec.boss);
    Save.step('drop',roll);
    return show(gear(roll),done);
  }

  function gear({slot,item}) {
    const current = Game.gear[slot];
    const unit = { head: '顶', weapon: '把', shield: '面' }[slot];
    const describe = piece => piece.name + '（' + Gear.effect(piece) + '）';
    const duplicate = current === item;
    const dismantle = { label: '拆掉它', hint: '下一关时间 +' + cfg.nextSeconds + ' 秒', effect() {
      Game.story.penalty += cfg.nextSeconds;
      return { text: '拆掉了' + item.name };
    } };
    return {
      title: '路边发现了一' + unit + item.name + '！',
      draw: canvas => GearArt.icon(canvas, slot, item),
      description: duplicate ? '已经有了' :
        '当前：' + (current ? describe(current) : '无') + ' → ' + describe(item),
      options: duplicate ? [dismantle] : [
        { label: '装上', hint: Gear.effect(item), effect() {
          Gear.equip(slot, item);
          GearArt.refresh();
          return '装上了' + item.name + '：' + Gear.effect(item);
        } },
        dismantle
      ]
    };
  }

  // 用弯曲的蒸汽线、骨头和排线画鸡腿。
  function drumstick(canvas) {
    const ctx = canvas.getContext('2d');
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1c1b18';
    ctx.stroke(new Path2D('M48 96 L26 114 C7 108 5 135 22 132 C19 149 46 147 40 129 L61 107 ' +
      'M45 91 C64 71 58 50 91 43 C132 32 159 82 125 104 C104 119 86 100 65 114 Q48 112 45 91 Z'));
    ctx.lineWidth = 3;
    ctx.stroke(new Path2D('M76 69 Q85 53 102 55 M96 101 L109 87 M109 100 L120 89 M54 88 L66 102 ' +
      'M76 34 C66 24 84 18 76 10 M99 29 C89 19 104 16 99 5 M120 32 Q112 25 122 16'));
  }

  // 即使满血也允许吃掉，按实际恢复量反馈。
  function food(rewards) {
    return {
      title: '一只还冒着热气的鸡腿', draw: drumstick,
      description: '吃掉可以恢复 ' + cfg.heal + ' 点血量。',
      options: [
        { label: '吃掉', hint: '回 ' + cfg.heal + ' 血' +
          (Game.story.princess === '救了' ? '，公主回 ' + Config.story.princessHeal + ' 血' : ''), effect() {
          const gain = Math.min(cfg.heal, Game.maxHp - Game.hp);
          Hearts.full(); Game.hp += gain;
          const pink = Princess.heal();
          if (pink) return '恢复了 ' + gain + ' 点血量，公主恢复了 ' + pink + ' 点血量';
          return gain ? '恢复了 ' + gain + ' 点血量' : '已经吃饱了';
        } },
        { label: '打包带走', hint: Config.items.types.heal.name, effect() {
          rewards.push(Config.items.types.heal);
          return { text: '打包带走了鸡腿', rewards };
        } }
      ]
    };
  }

  // Boss 掉落优先，调试事件只替换普通关的随机抽取。
  function afterReward(done) {
    const room=Game.spec.room;
    if(room?.item || room?.magic)return Dungeon.reward(done);
    // 地牢补给位于机关奖励和原有事件之间。存档恢复时不再重复开店。
    if (Shop.limited && !Game.story.robbed && !Game.spec.supplied && !Game.spec.rule && !Game.spec.witch && !Game.spec.robbery) {
      Game.spec.supplied=true;
      return Shop.open(()=>afterReward(done));
    }
    done=Lake.after(done);
    if (Game.spec.rule || Game.spec.final) return done();
    // 旧存档可能仍把阿比或照片安排在新商店位置。
    const levels=Game.route.levels;
    if (Shop.c.levels.includes(Game.level) && levels[Game.level]) {
      levels[Game.level+1]=levels[Game.level];
      delete levels[Game.level];
    }
    const key = levels[Game.level];
    const proceed = () => key ? StoryEvents.show(key, done) : done();
    if (!Game.spec.boss && Shop.due()) return Shop.open(done);
    if (Magic.skipped) return proceed();
    if (Game.spec.boss && Config.builds.rewards.includes(Game.level) && !Game.spec.witch && !Game.spec.robbery)
      return Builds.offer(false,()=>drop(proceed));
    if (Game.spec.boss) return drop(proceed);
    if(Game.forcedEvent==='lake') return Lake.show(done);
    if (Object.values(Game.route.levels).includes(Game.forcedEvent)) {
      return StoryEvents.show(Game.forcedEvent, done, true);
    }
    if (key || Game.level===Config.lake.level) return proceed();
    const id = RandomEvents.pick() || 'gear';
    Game.route.events.push(id);
    return random(id,done);
  }

  function random(id,done,wall) {
    if (id === 'gear') return drop(done);
    if (id === 'food') {
      Save.step('random',{id});
      const rewards = [];
      return show(food(rewards), () => Save.collect(rewards.map(x=>x.id),done));
    }
    RandomEvents.show(id, done, wall);
  }

  return { random, drop, afterReward, show, hint };
})();
